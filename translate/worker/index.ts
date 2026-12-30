// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The translation page's server, a Cloudflare Worker with a D1 database: signing in with GitHub, and
// keeping each translator's work. Everything else is a file (wrangler.jsonc). What's asked of GitHub is
// who someone is, nothing more: the token that says so is used once and not kept.

/** As much of Cloudflare's D1 as this uses. */
interface Statement {
  bind(...values: unknown[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface Env {
  DB: { prepare(sql: string): Statement; batch(all: Statement[]): Promise<unknown> };
  GITHUB_CLIENT_ID: string;
  /** Set with `wrangler secret put`. Without it nobody can sign in, and the page doesn't offer it. */
  GITHUB_CLIENT_SECRET?: string;
}
interface User {
  id: number;
  login: string;
  name: string | null;
}

const DAY = 86_400_000;
const SESSION_DAYS = 180;
/** The most of one request, one string's work, and all of one language's. The app and its help have some 3,000 strings. */
const MOST = { body: 1_000_000, key: 4_000, value: 20_000, rows: 1_000, kept: 8_000 };

const b64url = (b: Uint8Array) =>
  btoa(String.fromCharCode(...b))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const random = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
const sha256 = async (s: string) => b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers },
  });
const go = (to: string, cookies: string[]) => {
  const headers = new Headers({ location: to, "cache-control": "no-store", "referrer-policy": "no-referrer" });
  for (const c of cookies) headers.append("set-cookie", c);
  return new Response(null, { status: 302, headers });
};

/** Cookies only this site can set or read. A browser takes the prefix only over https, which `wrangler dev` isn't. */
const jar = (url: URL) => {
  const safe = url.protocol === "https:";
  const named = (name: string) => (safe ? `__Host-${name}` : name);
  return {
    set: (name: string, value: string, seconds: number) =>
      `${named(name)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${safe ? "; Secure" : ""}`,
    get: (request: Request, name: string) =>
      (request.headers.get("cookie") ?? "")
        .split(/; */)
        .find((c) => c.startsWith(`${named(name)}=`))
        ?.slice(named(name).length + 1),
  };
};

/** Where to go back to: a page of this site, never another. */
const backTo = (s: string | null) => (s && /^\/(\?[\w=&%.:+-]*)?$/.test(s) ? s : "/");
const failed = (back: string) => `${back}${back.includes("?") ? "&" : "?"}signin=failed`;

async function signIn(url: URL, env: Env): Promise<Response> {
  const back = backTo(url.searchParams.get("back"));
  if (!env.GITHUB_CLIENT_SECRET) return go(failed(back), []);
  const state = random();
  const verifier = random();
  const to = new URL("https://github.com/login/oauth/authorize");
  to.search = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: `${url.origin}/auth/github/callback`,
    state,
    code_challenge: await sha256(verifier),
    code_challenge_method: "S256",
  }).toString();
  return go(to.href, [jar(url).set("signin", `${state}.${verifier}.${encodeURIComponent(back)}`, 600)]);
}

async function signedIn(request: Request, url: URL, env: Env, now: number): Promise<Response> {
  const cookies = jar(url);
  const done = cookies.set("signin", "", 0);
  const [state, verifier, ...rest] = (cookies.get(request, "signin") ?? "").split(".");
  let back = "/";
  try {
    back = backTo(decodeURIComponent(rest.join(".")));
  } catch {
    // Not one of ours: the start page.
  }
  const code = url.searchParams.get("code");
  // Sent here by anything but the sign-in this browser started, or turned down at GitHub.
  if (!state || !code || url.searchParams.get("state") !== state) return go(failed(back), [done]);

  const agent = { accept: "application/json", "user-agent": "two-edged-sword-translate" };
  const answer = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { ...agent, "content-type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/auth/github/callback`,
      code_verifier: verifier,
    }),
  });
  const { access_token } = (await answer.json().catch(() => ({}))) as { access_token?: string };
  if (!access_token) return go(failed(back), [done]);
  const who = await fetch("https://api.github.com/user", { headers: { ...agent, authorization: `Bearer ${access_token}` } });
  const them = (await who.json().catch(() => ({}))) as { id?: number; login?: string; name?: string | null };
  if (!who.ok || typeof them.id !== "number" || typeof them.login !== "string") return go(failed(back), [done]);

  const user = await env.DB.prepare(
    `INSERT INTO users (github_id, login, name, created) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT (github_id) DO UPDATE SET login = excluded.login, name = excluded.name RETURNING id`,
  )
    .bind(them.id, them.login, them.name ?? null, now)
    .first<{ id: number }>();
  const token = random();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires < ?1").bind(now),
    env.DB.prepare("INSERT INTO sessions (hash, user, expires) VALUES (?1, ?2, ?3)").bind(
      await sha256(token),
      user!.id,
      now + SESSION_DAYS * DAY,
    ),
  ]);
  return go(back, [done, cookies.set("session", token, SESSION_DAYS * 86_400)]);
}

async function whoIs(request: Request, url: URL, env: Env, now: number): Promise<User | null> {
  const token = jar(url).get(request, "session");
  if (!token) return null;
  return env.DB.prepare(
    "SELECT users.id, users.login, users.name FROM sessions JOIN users ON users.id = sessions.user WHERE sessions.hash = ?1 AND sessions.expires > ?2",
  )
    .bind(await sha256(token), now)
    .first<User>();
}

/** A string's work as the page keeps it: a translation, or a plural's forms. */
const entry = (e: unknown) =>
  e === undefined ||
  typeof e === "string" ||
  (!!e && typeof e === "object" && !Array.isArray(e) && Object.values(e).every((f) => typeof f === "string"));

async function save(request: Request, user: User, lang: string, env: Env, now: number): Promise<Response> {
  const body = await request.text();
  if (body.length > MOST.body) return json({ error: "too much at once" }, 413);
  let rows: [string, { edit?: unknown; ok?: unknown } | null][];
  try {
    rows = Object.entries((JSON.parse(body) as { rows: Record<string, { edit?: unknown; ok?: unknown } | null> }).rows);
  } catch {
    return json({ error: "not understood" }, 400);
  }
  const set: { k: string; v: string }[] = [];
  const gone: string[] = [];
  for (const [k, row] of rows) {
    if (row === null) gone.push(k);
    else if (typeof row === "object" && entry(row.edit) && entry(row.ok))
      set.push({ k, v: JSON.stringify({ edit: row.edit, ok: row.ok }) });
    else return json({ error: "not understood" }, 400);
  }
  if (rows.length > MOST.rows || set.some(({ k, v }) => k.length > MOST.key || v.length > MOST.value))
    return json({ error: "too much at once" }, 413);
  const kept = await env.DB.prepare("SELECT count(*) AS n FROM drafts WHERE user = ?1 AND lang = ?2")
    .bind(user.id, lang)
    .first<{ n: number }>();
  if (kept!.n + set.length > MOST.kept + MOST.rows) return json({ error: "too much kept" }, 413);
  // One statement each way however many strings, as Cloudflare counts them.
  await env.DB.batch([
    env.DB.prepare("DELETE FROM drafts WHERE user = ?1 AND lang = ?2 AND key IN (SELECT value FROM json_each(?3))").bind(
      user.id,
      lang,
      JSON.stringify(gone),
    ),
    env.DB.prepare(
      `INSERT INTO drafts (user, lang, key, value, changed)
       SELECT ?1, ?2, json_extract(value, '$.k'), json_extract(value, '$.v'), ?4 FROM json_each(?3) WHERE true
       ON CONFLICT (user, lang, key) DO UPDATE SET value = excluded.value, changed = excluded.changed`,
    ).bind(user.id, lang, JSON.stringify(set), now),
  ]);
  return json({ saved: rows.length });
}

export async function handle(request: Request, env: Env, now = Date.now()): Promise<Response> {
  const url = new URL(request.url);
  const at = `${request.method} ${url.pathname}`;
  // A change is only ever asked for by the page itself: another site's can't be, even with the cookie.
  if (request.method !== "GET" && request.headers.get("origin") !== url.origin) return json({ error: "not from here" }, 403);
  if (at === "GET /auth/github") return signIn(url, env);
  if (at === "GET /auth/github/callback") return signedIn(request, url, env, now);

  const user = await whoIs(request, url, env, now);
  if (at === "GET /api/me") return json({ signIn: !!env.GITHUB_CLIENT_SECRET, user });
  if (!user) return json({ error: "not signed in" }, 401);
  const out = { "set-cookie": jar(url).set("session", "", 0) };
  if (at === "POST /api/signout") {
    await env.DB.prepare("DELETE FROM sessions WHERE hash = ?1")
      .bind(await sha256(jar(url).get(request, "session")!))
      .run();
    return json({}, 200, out);
  }
  if (at === "DELETE /api/me") {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM drafts WHERE user = ?1").bind(user.id),
      env.DB.prepare("DELETE FROM sessions WHERE user = ?1").bind(user.id),
      env.DB.prepare("DELETE FROM users WHERE id = ?1").bind(user.id),
    ]);
    return json({}, 200, out);
  }
  const lang = /^\/api\/drafts\/([a-z]{2,3}(?:-[A-Za-z]{2,4})?)$/.exec(url.pathname)?.[1];
  if (lang && request.method === "GET") {
    const { results } = await env.DB.prepare("SELECT key, value FROM drafts WHERE user = ?1 AND lang = ?2")
      .bind(user.id, lang)
      .all<{ key: string; value: string }>();
    return json({ rows: Object.fromEntries(results.map((r) => [r.key, JSON.parse(r.value) as unknown])) });
  }
  if (lang && request.method === "POST") return save(request, user, lang, env, now);
  return json({ error: "nothing here" }, 404);
}

export default {
  fetch: (request: Request, env: Env) =>
    handle(request, env).catch((e: unknown) => {
      console.error(e);
      return json({ error: "something went wrong" }, 500);
    }),
};
