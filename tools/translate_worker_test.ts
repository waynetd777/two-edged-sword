// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The translation page's server (translate/worker), against a real SQLite and a pretend GitHub, and how the
// page's work and the server's are put together: node --experimental-strip-types tools/translate_worker_test.ts

import assert from "node:assert/strict";
import { createHash, generateKeyPairSync, verify } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { format } from "prettier";
import { changedKeys, merge, rowOf } from "../translate/src/drafts.ts";
import { names, pieces } from "../translate/src/guide.ts";
import { entries, rewritten } from "../translate/worker/changes.ts";
import { type Env, handle } from "../translate/worker/index.ts";
import { LANGUAGES } from "../translate/worker/languages.ts";

const db = new DatabaseSync(":memory:");
db.exec("PRAGMA foreign_keys = ON");
db.exec(readFileSync("translate/migrations/0001_accounts.sql", "utf8"));
// Whoever was here before email came keeps their work and stays signed in.
db.exec("INSERT INTO users VALUES (5, 50, 'old', 'Old', 1); INSERT INTO sessions VALUES ('h', 5, 9); INSERT INTO drafts VALUES (5, 'af', 'k', '{}', 1)");
db.exec(readFileSync("translate/migrations/0002_email.sql", "utf8"));
db.exec(readFileSync("translate/migrations/0003_send.sql", "utf8"));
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
  GITHUB_REPO: "us/app",
};
const HOME = "https://translate.example";
const count = (t: string) => (db.prepare(`SELECT count(*) AS n FROM ${t}`).get() as { n: number }).n;

let them = { id: 1, login: "anna", name: "Anna" as string | null };
let asked: Record<string, string> = {};
/** A GitHub with one repository: this one's files, and what's pushed to it. */
const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const repo = { main: "m1", refs: {} as Record<string, string>, commits: {} as Record<string, Record<string, unknown>>, trees: {} as Record<string, { path: string; content: string }[]>, prs: [] as Record<string, unknown>[], files: {} as Record<string, Record<string, string>>, down: false };
let made = 0;
const hub = (path: string, init: RequestInit = {}): Response => {
  const body = init.body ? (JSON.parse(init.body as string) as Record<string, never>) : {};
  const auth = (init.headers as Record<string, string>).authorization;
  if (repo.down) return Response.json({}, { status: 500 });
  if (path.endsWith("/installation") || path.endsWith("/access_tokens")) {
    const [h, p, sig] = auth.slice(7).split(".");
    assert.ok(verify("sha256", Buffer.from(`${h}.${p}`), keys.publicKey, Buffer.from(sig, "base64url")), "signed by the app");
    return Response.json(path.endsWith("/installation") ? { id: 9 } : { token: "inst" });
  }
  assert.equal(auth, "Bearer inst");
  const at = `${init.method ?? "GET"} ${path.replace("/repos/us/app/", "")}`;
  const ref = /git\/refs?\/heads\/([^ ]+)$/.exec(at)?.[1];
  if (at.startsWith("GET git/ref/")) {
    const sha = ref === "main" ? repo.main : repo.refs[ref!];
    return sha ? Response.json({ object: { sha } }) : Response.json({}, { status: 404 });
  }
  const file = /^GET contents\/([^?]+)\?ref=(\w+)$/.exec(at);
  if (file) {
    if (file[1] === "src/lang/en") return Response.json(readdirSync(file[1]).map((name) => ({ name })));
    const own = repo.files[file[2]]?.[file[1]];
    if (own === undefined && !existsSync(file[1])) return Response.json({}, { status: 404 });
    return new Response(own ?? readFileSync(file[1], "utf8"));
  }
  if (at.startsWith("GET git/commits/")) return Response.json({ tree: { sha: "t0" } });
  const sha = `s${++made}`;
  if (at === "POST git/trees") {
    repo.trees[sha] = body.tree;
    return Response.json({ sha });
  }
  if (at === "POST git/commits") {
    repo.commits[sha] = body;
    repo.files[sha] = { ...repo.files[(body.parents as string[])[0]], ...Object.fromEntries(repo.trees[body.tree].map((f) => [f.path, f.content])) };
    return Response.json({ sha });
  }
  if (at === "POST git/refs") {
    const name = (body.ref as string).replace("refs/heads/", "");
    if (repo.refs[name]) return Response.json({}, { status: 422 });
    repo.refs[name] = body.sha;
    return Response.json({});
  }
  if (ref && at.startsWith("PATCH")) {
    assert.notEqual(ref, "main");
    repo.refs[ref] = body.sha;
    return Response.json({});
  }
  if (at === "POST pulls") {
    repo.prs.push({ ...(body as object), number: repo.prs.length + 1, state: "open", merged_at: null });
    return Response.json(repo.prs.at(-1));
  }
  const pr = repo.prs[Number(/pulls\/(\d+)$/.exec(at)![1]) - 1];
  return Response.json(Object.assign(pr, body));
};

let mail: { to: string[]; text: string; html: string }[] = [];
let mailWorks = true;
globalThis.fetch = (async (to: string, init: RequestInit) => {
  if (to.startsWith("https://api.github.com/") && !to.endsWith("/user")) return hub(to.slice(22), init);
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
  signIn: { github: true, email: true, send: false, check: null },
  user: { id: 6, github_id: 1, login: "anna", email: null, name: "Anna" },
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
// Only the app's own languages, and only so much in all.
for (const lang of ["en", "xx", "aaa", "af-ZZ", "AF"]) assert.equal((await post(anna, lang, { Read: { ok: "x" } })).status, 404, lang);
assert.deepEqual(
  [...LANGUAGES].sort(),
  readdirSync(new URL("../src/lang/", import.meta.url))
    .filter((f) => f.endsWith(".ts") && !/^(en|index)\.ts$/.test(f))
    .map((f) => f.slice(0, -3))
    .sort(),
  "translate/worker/languages.ts isn't src/lang/'s languages",
);
{
  const me = (db.prepare("SELECT id FROM users").get() as { id: number }).id;
  db.prepare("INSERT INTO drafts (user, lang, key, value, changed) VALUES (?, 'de', 'big', ?, 0)").run(me, "x".repeat(30_000_000));
  assert.equal((await post(anna, "fr", { Read: { ok: "Lire" } })).status, 413);
  assert.equal((await post(anna, "de", { big: null })).status, 200);
  assert.equal((await post(anna, "fr", { Read: { ok: "Lire" } })).status, 200);
  assert.equal((await post(anna, "fr", { Read: null })).status, 200);
}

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
assert.deepEqual(((await bare.json()) as { signIn: unknown }).signIn, { github: false, email: false, send: false, check: null });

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
assert.equal((db.prepare("SELECT count(*) AS n FROM links WHERE email = 'ruth@example.com'").get() as { n: number }).n, 0);

// Sending work in.
{
  const sender = { ...env, GITHUB_APP_KEY: keys.privateKey.export({ type: "pkcs8", format: "pem" }) as string };
  const N = T + 10 * 86_400_000;
  const af = (await import("../src/lang/af.ts")).default as Record<string, unknown>;
  db.exec(`INSERT INTO users (id, email, name, created) VALUES (70, 'r@example.com', 'Ruth @all [x](y)', 1), (71, 's@example.com', 'Sam', 1)`);
  for (const [id, tok] of [[70, "ruthtok"], [71, "samtok"]] as const)
    db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(createHash("sha256").update(tok).digest("base64url"), id, N * 2);
  const as = (path: string, tok: string, now: number, method = "GET", body?: unknown) =>
    handle(new Request(HOME + path, { method, headers: { origin: HOME, cookie: `__Host-session=${tok}` }, ...(body ? { body: JSON.stringify(body) } : {}) }), sender, now);
  const keep = async (rows: unknown, now: number, tok = "ruthtok") => assert.equal((await as("/api/drafts/af", tok, now, "POST", { rows })).status, 200);
  const send = async (now: number, tok = "ruthtok") => {
    const r = await as("/api/send/af", tok, now, "POST");
    return { status: r.status, ...((await r.json()) as { error?: string; url?: string; strings?: number; left?: number }) };
  };
  const branch = "translate/af-70";
  const inBranch = (path = "src/lang/af.ts") => repo.files[repo.refs[branch]]?.[path];
  const M = 60_001;

  assert.equal((await send(N)).error, "nothing");
  await keep({ Read: { ok: af.Read } }, N);
  assert.equal((await send(N)).error, "nothing", "only read, not changed");
  // A change to a word and one to a plural, one the same as the app's, one whose English has gone, and one that lost its name.
  const nasty = 'Vergelyk"; process.exit(1); // \\ \'\n\u2028';
  const plural = Object.keys(af).find((k) => typeof af[k] === "object")!;
  const forms = { ...(af[plural] as Record<string, string>) };
  forms.one = `${forms.one}!`;
  const holed = Object.keys(af).find((k) => typeof af[k] === "string" && /\{name\}/.test(k))!;
  await keep({ Compare: { edit: nasty }, [plural]: { edit: forms }, Search: { edit: af.Search }, "Long gone": { edit: "x" }, [holed]: { edit: "x" } }, N);
  repo.down = true;
  assert.equal((await send(N)).error, "github");
  repo.down = false;
  const r1 = await send(N);
  assert.deepEqual([r1.status, r1.strings, r1.left, r1.url], [200, 2, 2, "https://github.com/us/app/pull/1"]);
  const was = readFileSync("src/lang/af.ts", "utf8").split("\n");
  assert.ok(inBranch().split("\n").filter((l) => !was.includes(l)).length <= 8, "the rest is as it was");
  const got = entries(inBranch());
  assert.deepEqual([got.size, got.get("Compare")!.value, got.get(plural)!.value], [Object.keys(af).length, nasty, forms]);
  assert.equal((await format(inBranch(), { parser: "typescript", printWidth: 140 })) === inBranch(), true, "as prettier has it");
  const pr = repo.prs[0] as { title: string; body: string; base: string };
  assert.equal(pr.base, "main");
  assert.equal(pr.title, "Afrikaans translation: 2 changes by Ruth all [x](y)");
  assert.ok(!pr.body.includes("@") && pr.body.includes("**Ruth all \\[x\\]\\(y\\)**") && !pr.body.includes("example.com"), pr.body);
  assert.ok(!JSON.stringify(repo.commits).includes("r@example.com"), "no email address");
  // Again: at once is too soon; later it's the same one, made afresh.
  assert.equal((await send(N + 5)).error, "often");
  await keep({ Compare: { edit: "Vergelyk nou" }, [plural]: null }, N + 10);
  assert.equal((await send(N + M)).url, r1.url);
  assert.equal(entries(inBranch()).get("Compare")!.value, "Vergelyk nou");
  assert.deepEqual(entries(inBranch()).get(plural)!.value, af[plural], "taken back");
  assert.deepEqual(repo.commits[repo.refs[branch]].parents, ["m1"]);
  // Someone fixes something in it: kept.
  repo.files.fix = { "src/lang/af.ts": inBranch().replace("Vergelyk nou", "Vergelyk dit") };
  repo.refs[branch] = "fix";
  const guide = "docs/af/reading.md";
  const [enG, afG] = [pieces(readFileSync("docs/reading.md", "utf8")), pieces(readFileSync(guide, "utf8"))];
  const n = enG.findIndex((p) => p.kind === "h2");
  await keep({ Compare: null, [names("reading", enG)[n]]: { edit: "Nuwe opskrif" } }, N + M + 1);
  assert.equal((await send(N + 2 * M)).status, 200);
  assert.equal(entries(inBranch()).get("Compare")!.value, "Vergelyk dit");
  assert.deepEqual(repo.commits[repo.refs[branch]].parents, ["fix"]);
  assert.equal(pieces(inBranch(guide))[n].text, "Nuwe opskrif");
  assert.equal(pieces(inBranch(guide)).length, afG.length);
  // Taken: it's done with, even where the app says something else later. Then a new one.
  Object.assign(repo.prs[0], { state: "closed", merged_at: "now" });
  const last = (await (await as("/api/send/af", "ruthtok", N + 4 * M)).json()) as { last: { state: string } };
  assert.equal(last.last.state, "merged");
  await keep({ [holed]: null, "Long gone": null }, N + 4 * M);
  assert.equal((await send(N + 5 * M)).error, "nothing");
  await keep({ Compare: { edit: "Vergelyk weer" } }, N + 5 * M);
  assert.equal((await send(N + 6 * M)).url, "https://github.com/us/app/pull/2");
  assert.equal(inBranch(guide), undefined, "not what was taken");
  // Another's is their own; and two at once are one.
  await keep({ Compare: { edit: "Sam s'n" } }, N, "samtok");
  const two = await Promise.all([send(N + 7 * M, "samtok"), send(N + 7 * M, "samtok")]);
  assert.deepEqual(two.map((x) => x.status).sort(), [200, 429]);
  assert.equal(repo.prs.length, 3);
  assert.equal((await handle(new Request(`${HOME}/api/send/af`, { method: "POST", headers: { origin: HOME } }), sender, N)).status, 401);
  assert.equal((await as("/api/send/en", "samtok", N, "POST")).status, 404);
  assert.equal((await handle(new Request(`${HOME}/api/me`), sender, N)).status, 200);
  // Every language's file comes out as it went in.
  for (const f of readdirSync("src/lang"))
    if (f.endsWith(".ts") && !/^(en|index)\.ts$/.test(f)) {
      const ts = readFileSync(`src/lang/${f}`, "utf8");
      const real = ((await import(`../src/lang/${f}`)) as { default: object }).default;
      assert.deepEqual(Object.fromEntries([...entries(rewritten(ts))].map(([k, e]) => [k, e.value])), real, f);
    }
}

// The page's side: what's not been sent yet stays, and the rest is as the server has it.
const mine = { edits: { a: "1", b: "2" }, ok: { b: "2", c: "3" } };
assert.deepEqual(rowOf(mine, "b"), { edit: "2", ok: "2" });
assert.equal(rowOf(mine, "z"), null);
assert.deepEqual(merge(mine, { b: { edit: "two" }, d: { ok: "4" } }, new Set(["a"])), { edits: { a: "1", b: "two" }, ok: { d: "4" } });
// Undone here and not sent yet: the server's copy doesn't bring it back.
assert.deepEqual(merge({ edits: {}, ok: {} }, { a: { edit: "1" } }, new Set(["a"])), { edits: {}, ok: {} });
assert.deepEqual(changedKeys(mine, { edits: { a: "1", b: "3" }, ok: { b: "2" } }).sort(), ["b", "c"]);
console.log("translate worker: ok");
