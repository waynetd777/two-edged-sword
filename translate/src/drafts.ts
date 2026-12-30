// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A translator's work, kept in this browser: one record per language. The page writes it and the
// frames read it as they start. Someone signed in has records of their own, which account.ts also keeps
// online: what hasn't been sent there yet is noted beside them.

import type { Dict, Entry, Lang } from "../../src/i18n";

export interface Draft {
  /** Changed translations, by their English. */
  edits: Record<string, Entry>;
  /** Strings read and found right, each with the translation that was read, so a later change to it asks again. */
  ok: Record<string, Entry>;
}
/** One string's work, as the server has it. */
export interface Row {
  edit?: Entry;
  ok?: Entry;
}

const USER = "tes-translate-user";
/** Who's signed in, by their number on the server. */
export const owner = (): string | null => localStorage.getItem(USER);
export const setOwner = (id: string | null) => (id === null ? localStorage.removeItem(USER) : localStorage.setItem(USER, id));

const key = (l: string, who = owner()) => (who ? `tes-translate:${who}:${l}` : `tes-translate:${l}`);
const unsentKey = (l: string, who: string) => `tes-translate-unsent:${who}:${l}`;

export function loadDraft(l: Lang, who = owner()): Draft {
  try {
    const d = JSON.parse(localStorage.getItem(key(l, who)) ?? "null") as Partial<Draft> | null;
    return { edits: d?.edits ?? {}, ok: d?.ok ?? {} };
  } catch {
    return { edits: {}, ok: {} };
  }
}

/** False when the browser wouldn't keep it (private browsing, or full). */
export function saveDraft(l: Lang, d: Draft): boolean {
  try {
    const who = owner();
    if (who) setUnsent(l, who, new Set([...unsent(l, who), ...changedKeys(loadDraft(l), d)]));
    localStorage.setItem(key(l), JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}
/** Keeps what the server has, which needs no sending back. */
export function takeDraft(l: Lang, d: Draft) {
  localStorage.setItem(key(l), JSON.stringify(d));
}

export function unsent(l: string, who: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(unsentKey(l, who)) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
export function setUnsent(l: string, who: string, keys: Set<string>) {
  if (keys.size) localStorage.setItem(unsentKey(l, who), JSON.stringify([...keys]));
  else localStorage.removeItem(unsentKey(l, who));
}
const langsOf = (start: string) =>
  Object.keys(localStorage)
    .filter((k) => k.startsWith(start) && !k.slice(start.length).includes(":"))
    .map((k) => k.slice(start.length) as Lang);
/** The languages with work still to send. */
export const unsentLangs = (who: string): Lang[] => langsOf(`tes-translate-unsent:${who}:`);

/** Work done before signing in becomes the person's own, to be sent. Where they had some already, this is the newer. */
export function adopt(who: string) {
  for (const l of langsOf("tes-translate:")) {
    const d = loadDraft(l, null);
    const had = loadDraft(l, who);
    const keys = changedKeys({ edits: {}, ok: {} }, d);
    const rows = Object.fromEntries(keys.map((k) => [k, rowOf(d, k)!]));
    const kept = new Set(changedKeys({ edits: {}, ok: {} }, had).filter((k) => !(k in rows)));
    setUnsent(l, who, new Set([...unsent(l, who), ...keys]));
    localStorage.setItem(key(l, who), JSON.stringify(merge(had, rows, kept)));
    localStorage.removeItem(key(l, null));
  }
}
/** Takes a person's work off this browser. It stays online. */
export function forget(who: string) {
  for (const l of langsOf(`tes-translate:${who}:`)) localStorage.removeItem(key(l, who));
  for (const l of unsentLangs(who)) localStorage.removeItem(unsentKey(l, who));
}

export const rowOf = (d: Draft, k: string): Row | null =>
  d.edits[k] === undefined && d.ok[k] === undefined ? null : { edit: d.edits[k], ok: d.ok[k] };
/** The strings whose work differs. */
export const changedKeys = (a: Draft, b: Draft): string[] =>
  [...new Set([a, b].flatMap((d) => [...Object.keys(d.edits), ...Object.keys(d.ok)]))].filter(
    (k) => JSON.stringify(rowOf(a, k)) !== JSON.stringify(rowOf(b, k)),
  );
/** The server's work, but this browser's own for the strings in `keep`. */
export function merge(mine: Draft, rows: Record<string, Row>, keep: Set<string>): Draft {
  const d: Draft = { edits: {}, ok: {} };
  for (const k of new Set([...Object.keys(rows), ...keep])) {
    const row = keep.has(k) ? rowOf(mine, k) : rows[k];
    if (row?.edit !== undefined) d.edits[k] = row.edit;
    if (row?.ok !== undefined) d.ok[k] = row.ok;
  }
  return d;
}

export const same = (a: Entry | undefined, b: Entry | undefined) => JSON.stringify(a) === JSON.stringify(b);

export type Status = "todo" | "same" | "changed" | "ok";
/** todo: not read yet; same: still in English; changed: the translator's own; ok: read and right. */
export function status(k: string, d: Draft, dict: Dict, en: Dict): Status {
  const e = dict[k];
  if (d.ok[k] !== undefined && same(d.ok[k], d.edits[k] ?? e)) return "ok";
  if (d.edits[k] !== undefined) return "changed";
  return e === undefined || same(e, en[k]) ? "same" : "todo";
}
