// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The translation page's server (translate/worker), against a real SQLite and a pretend GitHub, and how the
// page's work and the server's are put together: node --experimental-strip-types tools/translate_worker_test.ts

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { changedKeys, merge, rowOf } from "../translate/src/drafts.ts";
import { type Env, handle } from "../translate/worker/index.ts";

const db = new DatabaseSync(":memory:");
db.exec("PRAGMA foreign_keys = ON");
db.exec(readFileSync("translate/migrations/0001_accounts.sql", "utf8"));
// Whoever was here before email came keeps their work and stays signed in.
db.exec("INSERT INTO users VALUES (5, 50, 'old', 'Old', 1); INSERT INTO sessions VALUES ('h', 5, 9); INSERT INTO drafts VALUES (5, 'af', 'k', '{}', 1)");
db.exec(readFileSync("translate/migrations/0002_email.sql", "utf8"));
assert.deepEqual(
  ["users", "sessions", "drafts"].map((t) => (db.prepare(`SELECT count(*) AS n FROM ${t}`).get() as { n: number }).n),
  [1, 1, 1],
);
db.exec("DELETE FROM users");
assert.deepEqual(
  ["sessions", "drafts"].map((t) => (db.prepare(`SELECT count(*) AS n FROM ${t}`).get() as { n: number }).n),
  [0, 0],
);
const prepare = (sql: string, args: SQLInputValue[] = []) => ({
  bind: (...a: unknown[]) => prepare(sql, a as SQLInputValue[]),
  first: async <T>() => (db.prepare(sql).get(...args) as T) ?? null,
  all: async <T>() => ({ results: db.prepare(sql).all(...args) as T[] }),
  run: async () => db.prepare(sql).run(...args),
});
const env: Env = {
  DB: { prepare, batch: async (all) => Promise.all(all.map((s) => s.run())) },
  GITHUB_CLIENT_ID: "id",
  GITHUB_CLIENT_SECRET: "secret",
  RESEND_API_KEY: "re_key",
  EMAIL_FROM: "Us <us@example.com>",
};
const HOME = "https://translate.example";
const count = (t: string) => (db.prepare(`SELECT count(*) AS n FROM ${t}`).get() as { n: number }).n;

let them = { id: 1, login: "anna", name: "Anna" as string | null };
let asked: Record<string, string> = {};
let mail: { to: string[]; text: string; html: string }[] = [];
let mailWorks = true;
globalThis.fetch = (async (to: string, init: RequestInit) => {
  if (to.endsWith("/siteverify")) return Response.json({ success: (JSON.parse(init.body as string) as { response: string }).response === "person" });
  if (to === "https://api.resend.com/emails") {
    if (!mailWorks) return Response.json({}, { status: 500 });
    mail.push(JSON.parse(init.body as string) as (typeof mail)[0]);
    return Response.json({ id: "1" });
  }
  if (to.endsWith("/access_token")) {
    asked = JSON.parse(init.body as string) as Record<string, string>;
    return Response.json(asked.code === "good" ? { access_token: "t" } : { error: "bad_verification_code" });
  }
  assert.equal(to, "https://api.github.com/user");
  return Response.json(them);
}) as typeof fetch;

const ask = (path: string, o: { method?: string; cookie?: string; origin?: string | null; body?: unknown } = {}, now?: number) => {
  const headers: Record<string, string> = o.cookie ? { cookie: o.cookie } : {};
  if (o.origin !== null) headers.origin = o.origin ?? HOME;
  return handle(new Request(HOME + path, { method: o.method, headers, body: o.body === undefined ? undefined : JSON.stringify(o.body) }), env, now);
};
const cookie = (r: Response, name: string) =>
  r.headers
    .getSetCookie()
    .find((c) => c.startsWith(`__Host-${name}=`))!
    .split(";")[0];
async function signIn(back = "/") {
  const start = await ask(`/auth/github?back=${encodeURIComponent(back)}`);
  const to = new URL(start.headers.get("location")!);
  return { start, to, state: to.searchParams.get("state")!, cookie: cookie(start, "signin") };
}

// Signing in: a state and a PKCE challenge, a cookie scripts can't read, and back to where it began.
const s = await signIn("/?lang=af&screen=read");
assert.equal(s.to.origin + s.to.pathname, "https://github.com/login/oauth/authorize");
assert.equal(s.to.searchParams.get("redirect_uri"), `${HOME}/auth/github/callback`);
assert.equal(s.to.searchParams.has("scope"), false);
let r = await ask(`/auth/github/callback?code=good&state=${s.state}`, { cookie: s.cookie });
assert.equal(r.headers.get("location"), "/?lang=af&screen=read");
assert.match(r.headers.getSetCookie().join("\n"), /__Host-session=.*HttpOnly; SameSite=Lax.*Secure/);
assert.ok(asked.code_verifier.length >= 43);
const anna = cookie(r, "session");
assert.deepEqual(await (await ask("/api/me", { cookie: anna })).json(), {
  signIn: { github: true, email: true, check: null },
  user: { id: 6, login: "anna", email: null, name: "Anna" },
});
assert.ok(!JSON.stringify(db.prepare("SELECT * FROM sessions").all()).includes(anna.split("=")[1]), "the cookie's value is kept");

// Not with another's state, no cookie, a code GitHub won't take, or to another site.
for (const [path, c] of [
  [`/auth/github/callback?code=good&state=other`, s.cookie],
  [`/auth/github/callback?code=good&state=${s.state}`, undefined],
  [`/auth/github/callback?code=bad&state=${s.state}`, s.cookie],
  [`/auth/github/callback?error=access_denied&state=${s.state}`, s.cookie],
] as const) {
  r = await ask(path, { cookie: c });
  assert.match(r.headers.get("location")!, /^\/.*signin=failed$/);
  assert.ok(!r.headers.getSetCookie().join().includes("session="));
}
for (const back of ["https://evil.example/", "//evil.example", "/\\evil.example", "/?a=1\r\nx: y"]) {
  const away = await signIn(back);
  r = await ask(`/auth/github/callback?code=good&state=${away.state}`, { cookie: away.cookie });
  assert.equal(r.headers.get("location"), "/");
}
assert.equal(count("users"), 1);

// Work is kept by person and language, a row for each string, and one can be taken back.
const post = (c: string, lang: string, rows: unknown, origin?: string | null) =>
  ask(`/api/drafts/${lang}`, { method: "POST", cookie: c, body: { rows }, origin });
const rowsOf = async (c: string, lang: string) =>
  ((await (await ask(`/api/drafts/${lang}`, { cookie: c })).json()) as { rows: Record<string, unknown> }).rows;
assert.equal((await post(anna, "af", { Read: { edit: "Lees" }, "{n} day": { edit: { one: "{n} dag", other: "{n} dae" }, ok: "x" } })).status, 200);
assert.equal((await post(anna, "af", { Read: { edit: "Lees", ok: "Lees" }, "It's “so”": { ok: "Dis “so”" } })).status, 200);
assert.deepEqual(await rowsOf(anna, "af"), {
  Read: { edit: "Lees", ok: "Lees" },
  "{n} day": { edit: { one: "{n} dag", other: "{n} dae" }, ok: "x" },
  "It's “so”": { ok: "Dis “so”" },
});
await post(anna, "af", { Read: null });
assert.equal("Read" in (await rowsOf(anna, "af")), false);
assert.deepEqual(await rowsOf(anna, "zh-Hans"), {});

// Not by another site, nobody, or in a shape the page doesn't send.
assert.equal((await post(anna, "af", {}, "https://evil.example")).status, 403);
assert.equal((await post(anna, "af", {}, null)).status, 403);
assert.equal((await post("", "af", {})).status, 401);
assert.equal((await post("__Host-session=made-up", "af", {})).status, 401);
for (const bad of [{ a: { edit: 1 } }, { a: "b" }, { a: { ok: ["x"] } }, null]) assert.equal((await post(anna, "af", bad)).status, 400);
assert.equal((await post(anna, "af", { a: { edit: "x".repeat(30_000) } })).status, 413);
assert.equal((await post(anna, "../af", {})).status, 404);

// Another translator sees none of it, and leaving takes all of theirs and nobody else's.
them = { id: 2, login: "ben", name: null };
const b = await signIn();
const ben = cookie(await ask(`/auth/github/callback?code=good&state=${b.state}`, { cookie: b.cookie }), "session");
assert.deepEqual(await rowsOf(ben, "af"), {});
await post(ben, "af", { Read: { ok: "Lees" } });
assert.equal((await ask("/api/me", { method: "DELETE", cookie: ben })).status, 200);
assert.deepEqual([count("users"), count("sessions"), count("drafts")], [1, 5, 2]);

// A session ends when it's signed out of, or in time.
assert.equal((await ask("/api/drafts/af", { cookie: anna }, Date.now() + 181 * 86_400_000)).status, 401);
await ask("/api/signout", { method: "POST", cookie: anna });
assert.equal((await ask("/api/drafts/af", { cookie: anna })).status, 401);
const bare = await handle(new Request(`${HOME}/api/me`), { ...env, GITHUB_CLIENT_SECRET: undefined, RESEND_API_KEY: undefined });
assert.deepEqual(((await bare.json()) as { signIn: unknown }).signIn, { github: false, email: false, check: null });

// By email: a link that opening doesn't use up, and that works once.
const T = 1_800_000_000_000;
const link = (email: unknown, now = T, o = {}) => ask("/auth/email", { method: "POST", body: { email, back: "/?lang=af" }, ...o }, now);
const confirm = (t: string, name: string, now = T, origin = HOME) =>
  handle(
    new Request(`${HOME}/auth/email/confirm`, { method: "POST", headers: { origin }, body: new URLSearchParams({ t, name }) }),
    env,
    now,
  );
const lastToken = () => /confirm\?t=([\w-]+)/.exec(mail.at(-1)!.text)![1];
assert.equal((await link(" Ruth@Example.com ")).status, 200);
assert.deepEqual(mail.at(-1)!.to, ["ruth@example.com"]);
const t1 = lastToken();
assert.ok(!JSON.stringify(db.prepare("SELECT * FROM links").all()).includes(t1), "the link itself is kept");
for (let i = 0; i < 2; i++) {
  r = await ask(`/auth/email/confirm?t=${t1}`, {}, T);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /ruth@example\.com/);
}
assert.equal((await confirm(t1, "Ruth", T, "https://evil.example")).status, 403);
assert.match((await confirm(t1, "  ")).headers.get("location")!, /confirm/);
r = await confirm(t1, " Ruth <b>\n\u202eM ");
assert.equal(r.headers.get("location"), "/?lang=af");
const ruth = cookie(r, "session");
const me = (await (await ask("/api/me", { cookie: ruth }, T)).json()) as { user: Record<string, unknown> };
assert.deepEqual([me.user.email, me.user.login, me.user.name], ["ruth@example.com", null, "Ruth b M"]);
assert.equal((await confirm(t1, "Ruth")).status, 410);
assert.equal((await ask(`/auth/email/confirm?t=${t1}`, {}, T)).status, 410);
// The same person again, on another computer, and too late.
await link("ruth@example.com", T + 1);
r = await ask(`/auth/email/confirm?t=${lastToken()}`, {}, T + 2);
assert.match(await r.text(), /value="Ruth b M"/);
assert.equal((await confirm(lastToken(), "Ruth", T + 31 * 60_000)).status, 410);
r = await confirm(lastToken(), "Ruth", T + 2);
assert.equal(((await (await ask("/api/me", { cookie: cookie(r, "session") }, T + 2)).json()) as { user: { id: number } }).user.id, me.user.id);

// Not to what isn't an address, from another site, or over and over.
for (const bad of ["", "a", "a@b", "a@b.c, d@e.f", "a@b.c\nBcc: d@e.f", "<a@b.c>", 5, null]) assert.equal((await link(bad)).status, 400, String(bad));
assert.equal((await link("x@example.com", T, { origin: "https://evil.example" })).status, 403);
assert.equal((await link("ruth@example.com", T + 3)).status, 200);
assert.equal((await link("ruth@example.com", T + 4)).status, 429);
assert.equal((await link("ruth@example.com", T + 700_000)).status, 200);
mailWorks = false;
assert.equal((await link("y@example.com", T + 5)).status, 502);
mailWorks = true;
let sent = 0;
for (let i = 0; i < 40; i++) if ((await link(`n${i}@example.com`, T + 6)).status === 200) sent++;
assert.equal(sent, 20, "25 a day from one place");
assert.equal((await link("later@example.com", T + 2 * 86_400_000)).status, 200);
assert.equal(count("links"), 1);
// With Turnstile on, only for an answer Cloudflare takes.
const checked = { ...env, TURNSTILE_SITE_KEY: "site", TURNSTILE_SECRET_KEY: "s" };
for (const [human, status] of [["person", 200], ["robot", 403], ["", 403], [undefined, 403]] as const) {
  mail = [];
  const q = { method: "POST", headers: { origin: HOME }, body: JSON.stringify({ email: "z@example.com", human }) };
  assert.equal((await handle(new Request(`${HOME}/auth/email`, q), checked, T + 4 * 86_400_000)).status, status);
  assert.equal(mail.length, status === 200 ? 1 : 0);
}
mail = [];
await ask("/api/me", { method: "DELETE", cookie: ruth }, T);
assert.equal((db.prepare("SELECT count(*) AS n FROM users WHERE email IS NOT NULL").get() as { n: number }).n, 0);

// The page's side: what's not been sent yet stays, and the rest is as the server has it.
const mine = { edits: { a: "1", b: "2" }, ok: { b: "2", c: "3" } };
assert.deepEqual(rowOf(mine, "b"), { edit: "2", ok: "2" });
assert.equal(rowOf(mine, "z"), null);
assert.deepEqual(merge(mine, { b: { edit: "two" }, d: { ok: "4" } }, new Set(["a"])), { edits: { a: "1", b: "two" }, ok: { d: "4" } });
// Undone here and not sent yet: the server's copy doesn't bring it back.
assert.deepEqual(merge({ edits: {}, ok: {} }, { a: { edit: "1" } }, new Set(["a"])), { edits: {}, ok: {} });
assert.deepEqual(changedKeys(mine, { edits: { a: "1", b: "3" }, ok: { b: "2" } }).sort(), ["b", "c"]);
console.log("translate worker: ok");
