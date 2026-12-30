// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// "Send my work": a pull request with a translator's changes to one language, made as the GitHub App from
// the work kept here. Sending again adds to the same one while it's open.

import { applyGuide, GUIDES, type GuideId, guideOf, guidePath, pieces } from "../src/guide.ts";
import { applyWords, entries, same } from "./changes.ts";
import type { Env, User } from "./index.ts";

type Entry = string | Record<string, string>;
interface Sent {
  tried: number;
  pr: number | null;
  state: "open" | "merged" | "closed" | null;
  /** The commit it was left at. */
  head: string | null;
  strings: number | null;
  opened: number | null;
  sent: number | null;
  /** When GitHub was last asked how it is. */
  asked: number | null;
}

const API = "https://api.github.com";
/** Between one sending and the next, and pull requests opened in a day by everyone. */
const WAIT = 60_000,
  A_DAY = 40;
const DAY = 86_400_000;

const b64 = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const part = (o: unknown) => b64(new TextEncoder().encode(JSON.stringify(o)));

/** Says it's the app, for a few minutes, signed with its key. */
async function appToken(env: Env, now: number): Promise<string> {
  const der = Uint8Array.from(atob(env.GITHUB_APP_KEY!.replace(/-----[^-]+-----|\s/g, "")), (c) => c.charCodeAt(0));
  const alg = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const key = await crypto.subtle.importKey("pkcs8", der, alg, false, ["sign"]);
  const s = Math.floor(now / 1000);
  const said = `${part({ alg: "RS256", typ: "JWT" })}.${part({ iat: s - 60, exp: s + 480, iss: env.GITHUB_CLIENT_ID })}`;
  return `${said}.${b64(await crypto.subtle.sign(alg.name, key, new TextEncoder().encode(said)))}`;
}

class GitHubError extends Error {
  status: number;
  constructor(status: number, what: string) {
    super(what);
    this.status = status;
  }
}
type Call = <T>(path: string, o?: { method?: string; body?: unknown; raw?: boolean }) => Promise<T>;
const caller =
  (token: string): Call =>
  async <T>(path: string, { method = "GET", body, raw }: { method?: string; body?: unknown; raw?: boolean } = {}) => {
    const r = await fetch(API + path, {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        "user-agent": "two-edged-sword-translate",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!r.ok) throw new GitHubError(r.status, `GitHub ${method} ${path}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    return (raw ? await r.text() : await r.json()) as T;
  };
/** GitHub, as the app on the one repository, able only to push and open pull requests. */
async function github(env: Env, now: number): Promise<Call> {
  const app = caller(await appToken(env, now));
  const { id } = await app<{ id: number }>(`/repos/${env.GITHUB_REPO}/installation`);
  const { token } = await app<{ token: string }>(`/app/installations/${id}/access_tokens`, {
    method: "POST",
    body: { repositories: [env.GITHUB_REPO.split("/")[1]], permissions: { contents: "write", pull_requests: "write" } },
  });
  return caller(token);
}

const last = (env: Env, user: User, lang: string) =>
  env.DB.prepare("SELECT tried, pr, state, head, strings, opened, sent, asked FROM sends WHERE user = ?1 AND lang = ?2")
    .bind(user.id, lang)
    .first<Sent>();

/** Asks GitHub whether the last one is still open. Once it's taken, what was sent is done with. */
async function look(gh: Call, env: Env, user: User, lang: string, was: Sent, now: number): Promise<Sent> {
  if (!was.pr || was.state !== "open") return was;
  const pr = await gh<{ state: string; merged_at: string | null }>(`/repos/${env.GITHUB_REPO}/pulls/${was.pr}`);
  const state = pr.merged_at ? "merged" : pr.state === "closed" ? "closed" : "open";
  await env.DB.batch([
    env.DB.prepare("UPDATE sends SET state = ?3, asked = ?4 WHERE user = ?1 AND lang = ?2").bind(user.id, lang, state, now),
    ...(state === "merged"
      ? [
          env.DB.prepare("UPDATE drafts SET merged = sent, sent = NULL WHERE user = ?1 AND lang = ?2 AND sent IS NOT NULL").bind(
            user.id,
            lang,
          ),
        ]
      : []),
  ]);
  return { ...was, state, asked: now };
}

const shown = (env: Env, s: Sent | null) =>
  s?.pr ? { url: `https://github.com/${env.GITHUB_REPO}/pull/${s.pr}`, state: s.state, strings: s.strings, sent: s.sent } : null;

/** How the last one is getting on. */
export async function sentSoFar(user: User, lang: string, env: Env, now: number) {
  let s = await last(env, user, lang);
  if (s?.state === "open" && now - (s.asked ?? 0) > WAIT)
    try {
      s = await look(await github(env, now), env, user, lang, s, now);
    } catch (e) {
      // As it was when last asked.
      console.error(e);
    }
  return shown(env, s);
}

/** A name as plain words in Markdown, calling on nobody. */
const plain = (s: string) => s.replace(/[@#]/g, "").replace(/[\\`*_{}[\]()<>|~!&]/g, "\\$&");
const count = (n: number, one: string) => `${n.toLocaleString("en")} ${one}${n === 1 ? "" : "s"}`;
const languageName = (lang: string) => (lang === "syc" ? "Syriac" : (new Intl.DisplayNames(["en"], { type: "language" }).of(lang) ?? lang));

export type Answer = { status: number; body: Record<string, unknown> };
const no = (status: number, error: string): Answer => ({ status, body: { error } });

export async function sendWork(user: User, lang: string, env: Env, now: number, home: string): Promise<Answer> {
  if (lang === "en") return no(404, "no such language");
  // Taken before anything is sent, so that two at once make one pull request.
  const mine = await env.DB.prepare(
    `INSERT INTO sends (user, lang, tried) VALUES (?1, ?2, ?3)
     ON CONFLICT (user, lang) DO UPDATE SET tried = excluded.tried WHERE tried < ?4 RETURNING tried`,
  )
    .bind(user.id, lang, now, now - WAIT)
    .first();
  if (!mine) return no(429, "often");
  let answer: Answer;
  try {
    answer = await make(user, lang, env, now, home);
  } catch (e) {
    console.error(e);
    answer = no(502, "github");
  }
  // Nothing went, so there's nothing to wait for.
  if (answer.status !== 200) await env.DB.prepare("UPDATE sends SET tried = 0 WHERE user = ?1 AND lang = ?2").bind(user.id, lang).run();
  return answer;
}

async function make(user: User, lang: string, env: Env, now: number, home: string): Promise<Answer> {
  const repo = `/repos/${env.GITHUB_REPO}`;
  const gh = await github(env, now);
  const before = await look(gh, env, user, lang, (await last(env, user, lang))!, now);
  const open = before.state === "open";
  if (!open) {
    const today = await env.DB.prepare("SELECT count(*) AS n FROM sends WHERE opened > ?1")
      .bind(now - DAY)
      .first<{ n: number }>();
    if (today!.n >= A_DAY) return no(429, "full");
  }

  const { results } = await env.DB.prepare("SELECT key, value, merged FROM drafts WHERE user = ?1 AND lang = ?2")
    .bind(user.id, lang)
    .all<{ key: string; value: string; merged: string | null }>();
  const words = new Map<string, Entry>();
  const help = new Map<GuideId, Record<string, string>>();
  let right = 0;
  for (const r of results) {
    const { edit, ok } = JSON.parse(r.value) as { edit?: Entry; ok?: Entry };
    if (edit === undefined) {
      if (ok !== undefined) right++;
      continue;
    }
    if (r.merged && same((JSON.parse(r.merged) as { edit?: Entry }).edit, edit)) continue;
    const g = guideOf(r.key);
    if (!g) words.set(r.key, edit);
    else help.set(g, { ...help.get(g), [r.key]: typeof edit === "string" ? edit : (edit.other ?? "") });
  }
  if (!words.size && !help.size) return no(409, "nothing");

  const branch = `translate/${lang}-${user.id}`;
  const main = (await gh<{ object: { sha: string } }>(`${repo}/git/ref/heads/main`)).object.sha;
  // Made again from main each time, unless someone has added to it since: then on top of theirs.
  let on = main;
  if (open) {
    const head = await gh<{ object: { sha: string } }>(`${repo}/git/ref/heads/${branch}`).then(
      (r) => r.object.sha,
      () => null,
    );
    if (head && head !== before.head) on = head;
  }
  const read = (path: string, at = on) => gh<string>(`${repo}/contents/${path}?ref=${at}`, { raw: true });

  const files: { path: string; content: string }[] = [];
  let strings = 0;
  const left: string[] = [];
  if (words.size) {
    const path = `src/lang/${lang}.ts`;
    const list = await gh<{ name: string }[]>(`${repo}/contents/src/lang/en?ref=${on}`);
    const [ts, ...english] = await Promise.all([
      read(path),
      ...list.filter((f) => f.name.endsWith(".ts")).map((f) => read(`src/lang/en/${f.name}`)),
    ]);
    const r = applyWords(ts, new Map(english.flatMap((t) => [...entries(t)])), words);
    if (r.changed.length) files.push({ path, content: r.text });
    strings += r.changed.length;
    left.push(...r.left);
  }
  for (const g of GUIDES) {
    const got = help.get(g);
    if (!got) continue;
    const path = guidePath(g, lang);
    try {
      const [english, md] = await Promise.all([read(guidePath(g)), read(path)]);
      const r = applyGuide(g, english, md, got);
      const was = pieces(md);
      const n = pieces(r.md).filter((p, i) => p.text !== was[i].text).length;
      if (n) files.push({ path, content: r.md });
      strings += n;
      left.push(...r.gone);
    } catch (e) {
      // GitHub not answering is no fault of the guide's.
      if (e instanceof GitHubError && e.status !== 404) throw e;
      console.error(path, e);
      left.push(...Object.keys(got));
    }
  }
  if (!files.length) return no(409, left.length ? "left" : "nothing");

  const name = user.name ?? user.login ?? "A translator";
  const language = languageName(lang);
  const title = `${language} translation: ${count(strings, "change")} by ${name.replace(/[@#]/g, "")}`;
  const base = await gh<{ tree: { sha: string } }>(`${repo}/git/commits/${on}`);
  const tree = await gh<{ sha: string }>(`${repo}/git/trees`, {
    method: "POST",
    body: { base_tree: base.tree.sha, tree: files.map((f) => ({ ...f, mode: "100644", type: "blob" })) },
  });
  const date = new Date(now).toISOString();
  const commit = await gh<{ sha: string }>(`${repo}/git/commits`, {
    method: "POST",
    body: {
      message: `${title}\n\nSent from the translation page.`,
      tree: tree.sha,
      parents: [on],
      // GitHub's own address for someone with an account there, so it counts as theirs; never an email address of theirs.
      author: { name, email: user.login ? `${user.github_id}+${user.login}@users.noreply.github.com` : NOBODY, date },
      committer: { name: "Two-edged Sword translation page", email: NOBODY, date },
    },
  });
  const move = () => gh(`${repo}/git/refs/heads/${branch}`, { method: "PATCH", body: { sha: commit.sha, force: true } });
  await gh(`${repo}/git/refs`, { method: "POST", body: { ref: `refs/heads/${branch}`, sha: commit.sha } }).catch((e: unknown) => {
    // It's there already.
    if (e instanceof GitHubError && e.status === 422) return move();
    throw e;
  });
  const body = [
    `${language} translations by ${user.login ? `[${plain(name)}](https://github.com/${user.login})` : `**${plain(name)}**`}, sent from the [translation page](${home}/?lang=${lang}).`,
    "",
    `- ${count(strings, "translation")} changed`,
    ...(right ? [`- ${count(right, "other")} read and found right`] : []),
    ...(left.length ? [`- ${count(left.length, "change")} left out, as the English has changed or the translation doesn’t fit it`] : []),
  ].join("\n");
  const pr = open
    ? (await gh(`${repo}/pulls/${before.pr}`, { method: "PATCH", body: { title, body } }), before.pr!)
    : (await gh<{ number: number }>(`${repo}/pulls`, { method: "POST", body: { title, body, head: branch, base: "main" } })).number;
  await env.DB.batch([
    env.DB.prepare(
      `UPDATE sends SET pr = ?3, state = 'open', head = ?4, strings = ?5, opened = ?6, sent = ?7, asked = ?7 WHERE user = ?1 AND lang = ?2`,
    ).bind(user.id, lang, pr, commit.sha, strings, open ? before.opened : now, now),
    // Only what hasn't been changed again meanwhile.
    env.DB.prepare(
      "UPDATE drafts SET sent = value WHERE user = ?1 AND lang = ?2 AND json_extract(value, '$.edit') IS NOT NULL AND changed <= ?3",
    ).bind(user.id, lang, now),
  ]);
  return { status: 200, body: { ...shown(env, { ...before, pr, state: "open", strings, sent: now }), left: left.length } };
}
/** For someone without a GitHub account: an address of ours that takes no mail. */
const NOBODY = "noreply@translate.davies.co.za";
