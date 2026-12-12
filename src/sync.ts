// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Sync between the desktop app and the phone app (mobile/): bookmarks, highlights, where you are in each
// book, reading plans and their progress, and Recent. Shared by both, so they merge the same way.
//
// Each side turns what it keeps into items, one per thing that can change on its own: a bookmark, a
// highlight, a plan's settings, each day of a plan read. A ledger remembers each item's value as last seen
// and when it changed. An item is kept as removed (with when) only when it was deleted here on purpose, so
// a removal spreads too; one merely missing (a file not read, a folder changed) is unknown: its ledger
// entry stays as it was and nothing is sent for it. A sync sends the items, the Mac keeps the newer of
// each, and both take the result. Recent is a list merged by when each place was read.

import type { Plan, WebDevotional } from "./plans";
import { isPrayerKey, validPrayer } from "./prayer.ts";

/** One item as sent: its value, or that it was removed; and when that happened (ms since 1970). */
export interface Item {
  t: number;
  v?: unknown;
  del?: true;
}
export type Items = Record<string, Item>;

/** A place read lately: a Bible chapter (and verse) or a book's chapter. */
export interface Place {
  at: number;
  book?: number;
  chapter?: number;
  verse?: number;
  to?: number;
  bible?: string;
  module?: string;
  /** A book's chapter title, and the kind of book ("reference", "devotional"). */
  title?: string;
  kind?: string;
}

/** What a sync carries each way. */
export interface Payload {
  v: 1;
  /** From a phone: the computer's clock when they last synced (its serverNow then), and what the phone is
   *  called; for journal entries changed on both sides since then, which are both kept (keepBoth). */
  since?: number;
  from?: string;
  /** From a phone: the keys it changed since it last synced, by its own clock; for keepBoth, which
   *  doesn't compare the phone's clock with the computer's. */
  changed?: string[];
  /** From the computer: its clock when it merged (ms). The phone sends it back as `since`. */
  serverNow?: number;
  /** From the computer: how many items its merge changed on the phone (`sent`) and on the computer
   *  (`received`), for each side's "last sync" line. */
  stats?: { sent: number; received: number };
  /** Set by a side that syncs the journal. Journal items only go to a side that sets it: one without
   *  the journal would take every entry for removed on its next sync and delete them everywhere. */
  journal?: true;
  /** Set by a side that syncs the prayer list (src/prayer.ts). As with the journal, its items only go to
   *  a side that sets it, and a side only takes them from one that does. */
  prayer?: true;
  items: Items;
  recent: Place[];
}

/** What a side remembers between syncs: each item's value (as text) and when it last changed. */
export type Ledger = Record<string, { t: number; h?: string; del?: true }>;

/** JSON with object keys sorted, so the same value always reads the same. */
export function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v as object)
      .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(v);
}

/** A short fingerprint of a long text (cyrb53), so the ledger doesn't keep a copy of every journal entry. */
function hash(s: string): string {
  let h1 = 0xdeadbeef,
    h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + s.length.toString(36);
}

/** What the ledger keeps of a value to know it again: the value as text, or (a long one) its hash. Short
 *  values stay as they were, so ledgers written before this read the same. */
export function fingerprint(v: unknown): string {
  const s = stable(v);
  return s.length > 200 ? `#${hash(s)}` : s;
}

/** A removal is remembered this long, for a device that syncs rarely. */
const KEEP_REMOVED = 180 * 86_400_000;

/** The ledger brought up to date with what the side has now: a new or changed item is stamped `at`. Of
 *  the items gone, only those in `removed` (deleted here on purpose) are marked removed at `at`; any other
 *  is unknown, and its entry stays as it was. */
export function stamp(ledger: Ledger, now: Record<string, unknown>, removed: ReadonlySet<string> = new Set(), at = Date.now()): Ledger {
  const out: Ledger = {};
  for (const [k, v] of Object.entries(now)) {
    const h = fingerprint(v);
    const was = ledger[k];
    out[k] = was && !was.del && was.h === h ? was : { t: at, h };
  }
  for (const [k, was] of Object.entries(ledger)) {
    if (k in now) continue;
    if (was.del) {
      if (at - was.t < KEEP_REMOVED) out[k] = was;
    } else out[k] = removed.has(k) ? { t: at, del: true } : was;
  }
  return out;
}

/** What to send: each item's value, or that it was removed. An item the ledger knows but that isn't
 *  here now (unknown, not removed) isn't sent: the other side keeps its own. */
export function payload(ledger: Ledger, now: Record<string, unknown>, recent: Place[]): Payload {
  const items: Items = {};
  for (const [k, e] of Object.entries(ledger))
    if (e.del) items[k] = { t: e.t, del: true };
    else if (k in now) items[k] = { t: e.t, v: now[k] };
  return { v: 1, items, recent };
}

/** The keys in `before` that aren't in `after`: what a change made here removed. */
export function removedKeys(before: Record<string, unknown>, after: Record<string, unknown>, skip?: (k: string) => boolean): string[] {
  return Object.keys(before).filter((k) => !(k in after) && !skip?.(k));
}

/** Items with no time later than `max`: a device whose clock is ahead can't make its changes win for ever. */
export function clamp(items: Items, max: number): Items {
  const out: Items = {};
  for (const [k, e] of Object.entries(items)) out[k] = e.t > max ? { ...e, t: max } : e;
  return out;
}

/** Two sides' items: the newer of each. */
export function mergeItems(a: Items, b: Items): Items {
  const out: Items = { ...a };
  for (const [k, e] of Object.entries(b)) if (!out[k] || e.t > out[k].t) out[k] = e;
  return out;
}

const placeKey = (p: Place) => (p.module ? `d|${p.module}|${p.title}` : `v|${p.book}.${p.chapter}`);

/** How many places Recent keeps, on both apps. */
export const RECENT_MAX = 50;

/** Two Recent lists as one: once per chapter, the latest read first. */
export function mergeRecent(a: Place[], b: Place[], max = RECENT_MAX): Place[] {
  const by = new Map<string, Place>();
  for (const p of [...a, ...b]) {
    const k = placeKey(p);
    const was = by.get(k);
    if (!was || p.at > was.at) by.set(k, p);
  }
  return [...by.values()].sort((x, y) => y.at - x.at).slice(0, max);
}

export function merge(a: Payload, b: Payload): Payload {
  return { v: 1, items: mergeItems(a.items, b.items), recent: mergeRecent(a.recent, b.recent) };
}

// ---------- guards against a mistake spreading ----------
// A side that reads something as empty by mistake (a file it couldn't read, a store not loaded yet) would
// otherwise take every item in it for removed and spread that to every device. Both sides apply these.

/** The most items of one group a sync may remove, or one side may find gone before taking it for empty. */
export const SYNC_LIMIT = 10;

/** The group an item's removals are counted in: its kind (bm, hl, at, j, plan), a plan's days by plan. */
export function groupOf(k: string): string {
  if (k.startsWith("pd|")) return k.slice(0, k.indexOf("|", 3));
  return k.slice(0, k.indexOf("|"));
}
/** For "empty by mistake": plans and their days together, as a plan has few items of its own. */
const vanishGroup = (k: string) => (k.startsWith("pd|") || k.startsWith("plan|") ? "plans" : groupOf(k));

/** The groups that are empty here now although the ledger knew more than SYNC_LIMIT items in them:
 *  taken for unread or lost, not emptied on purpose. */
export function vanished(ledger: Ledger, now: Record<string, unknown>): Set<string> {
  const known = new Map<string, number>();
  for (const [k, e] of Object.entries(ledger)) if (!e.del) known.set(vanishGroup(k), (known.get(vanishGroup(k)) ?? 0) + 1);
  const here = new Set(Object.keys(now).map(vanishGroup));
  return new Set([...known].filter(([g, n]) => n > SYNC_LIMIT && !here.has(g)).map(([g]) => g));
}

/** The ledger with the given groups forgotten: nothing in them is then taken for removed, and the other
 *  side sends them back. */
export const forget = (ledger: Ledger, groups: Set<string>): Ledger =>
  groups.size ? Object.fromEntries(Object.entries(ledger).filter(([k]) => !groups.has(vanishGroup(k)))) : ledger;

/** The groups in which a sync's result would remove more than SYNC_LIMIT of the items here. A plan's days
 *  don't count when the plan itself goes too (a plan deleted). */
export function overRemoved(here: Record<string, unknown>, next: Record<string, unknown>): Set<string> {
  const n = new Map<string, number>();
  for (const k of Object.keys(here)) {
    if (k in next) continue;
    if (k.startsWith("pd|")) {
      const plan = `plan|${k.split("|")[1]}`;
      if (plan in here && !(plan in next)) continue;
    }
    // Nor a prayer category's points when the category goes too.
    if (k.startsWith("pp|")) {
      const cat = `pc|${(here[k] as { cat?: string } | undefined)?.cat}`;
      if (cat in here && !(cat in next)) continue;
    }
    n.set(groupOf(k), (n.get(groupOf(k)) ?? 0) + 1);
  }
  return new Set([...n].filter(([, c]) => c > SYNC_LIMIT).map(([g]) => g));
}

/** A sync's result with what's here kept for the given groups (their removals refused, additions kept). */
export function keepGroups(here: Record<string, unknown>, next: Record<string, unknown>, groups: Set<string>): Record<string, unknown> {
  if (!groups.size) return next;
  const out = { ...next };
  for (const [k, v] of Object.entries(here)) if (groups.has(groupOf(k)) && !(k in out)) out[k] = v;
  return out;
}

/** A sync's merged result with any mass removal refused: in each group where it would remove more than
 *  SYNC_LIMIT of what's here, what's here goes back in, stamped now, so it wins and syncs back to the other
 *  side too. Answers the groups refused. */
export function refuseMassRemoval(
  here: Record<string, unknown>,
  merged: Payload,
  at = Date.now(),
): { merged: Payload; refused: Set<string> } {
  const next = settle(merged).now;
  const refused = overRemoved(here, next);
  if (!refused.size) return { merged, refused };
  const items = { ...merged.items };
  for (const [k, v] of Object.entries(here)) if (refused.has(groupOf(k)) && !(k in next)) items[k] = { t: at, v };
  return { merged: { ...merged, items }, refused };
}

// ---------- the journal ----------

/** A journal entry as both sides keep it (the desktop's journal.rs Entry). */
export interface Entry {
  id: string;
  title: string;
  /** Local time, "2026-09-23T07:02". */
  created: string;
  updated: string;
  /** References as written, "John 3:1-8". */
  verses: string[];
  tags: string[];
  /** Markdown. */
  body: string;
}

export const entryKey = (id: string) => `j|${id}`;

/** The items without the journal's, for a side that doesn't sync it. */
/** The items without the prayer list's, for a side that doesn't sync it. */
export const withoutPrayer = (items: Items): Items => Object.fromEntries(Object.entries(items).filter(([k]) => !isPrayerKey(k)));

export const withoutJournal = (items: Items): Items => Object.fromEntries(Object.entries(items).filter(([k]) => !k.startsWith("j|")));

/** An entry's id for a copy: unique, and close to the desktop's own (state.tsx uid). */
const copyId = (id: string) => `${id}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** On the computer, before merging a phone's items with its own: a journal entry changed on both since
 *  they last synced is kept twice rather than one edit lost. Each side's "changed" is by its own clock:
 *  the phone lists the keys it changed (`changed`), and the computer's are those stamped after `since`
 *  (its own clock when they last synced, which the phone sends back). The computer's keeps its id and is
 *  stamped newest, so it wins everywhere; the phone's comes back as a new entry, "Title (from iPhone)". */
export function keepBoth(mine: Items, theirs: Payload): Items {
  const since = theirs.since ?? 0;
  const changed = new Set(theirs.changed ?? []);
  const out: Items = { ...theirs.items };
  for (const [k, e] of Object.entries(theirs.items)) {
    const m = mine[k];
    if (!k.startsWith("j|") || !m || m.del || e.del || m.t <= since || !changed.has(k)) continue;
    if (stable(m.v) === stable(e.v)) continue;
    const v = e.v as Entry;
    const id = copyId(v.id);
    out[entryKey(id)] = { t: e.t, v: { ...v, id, title: `${v.title || "Untitled"} (from ${theirs.from || "phone"})` } };
    // The computer's own wins: theirs is dropped and its own stamped newer than either.
    delete out[k];
    mine[k] = { ...m, t: Math.max(m.t, e.t) + 1 };
  }
  return out;
}

// ---------- what comes in is checked ----------
// Items from the other side are checked by kind before they're merged: one that isn't what its key says
// (a newer app's, a damaged file's) is dropped, with a line in the log, rather than kept or written out.

const isStr = (v: unknown): v is string => typeof v === "string";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const optNum = (v: unknown) => v === undefined || isNum(v);
const optStr = (v: unknown) => v === undefined || isStr(v);
const strs = (v: unknown) => Array.isArray(v) && v.every(isStr);
const COLOURS = new Set(["red", "orange", "yellow", "green", "teal", "blue", "purple", "grey"]);

/** Whether an item's value is what its key says it is. */
export function validValue(k: string, v: unknown): boolean {
  if (k.startsWith("bm|")) {
    if (!isObj(v) || !isStr(v.created)) return false;
    const ok =
      "module" in v
        ? isStr(v.module) && isStr(v.title) && isNum(v.para) && optStr(v.kind)
        : isNum(v.book) && isNum(v.chapter) && optNum(v.verse) && optNum(v.to) && isStr(v.bible);
    return ok && markKey(v as Mark) === k;
  }
  if (k.startsWith("hl|")) return isStr(v) && COLOURS.has(v);
  if (k.startsWith("at|")) return isStr(v);
  if (k.startsWith("plan|")) return isObj(v) && v.id === k.slice(5) && isStr(v.kind) && isStr(v.start);
  if (k.startsWith("pd|")) return isNum(v);
  if (k.startsWith("wd|"))
    return (
      isObj(v) &&
      v.id === k.slice(3) &&
      isStr(v.title) &&
      isStr(v.url) &&
      v.url.startsWith("https://") &&
      (v.window === undefined || v.window === true)
    );
  if (k.startsWith("ws|"))
    return (
      isObj(v) &&
      isStr(v.day) &&
      /^\d{4}-\d{2}-\d{2}$/.test(v.day) &&
      optStr(v.intro) &&
      Array.isArray(v.songs) &&
      v.songs.every((x) => isObj(x) && isStr(x.name) && isStr(x.artist) && optStr(x.why)) &&
      (v.closing === undefined ||
        (isObj(v.closing) &&
          [v.closing.b, v.closing.c, v.closing.v].every((n) => Number.isInteger(n) && (n as number) > 0) &&
          (v.closing.v2 === undefined || Number.isInteger(v.closing.v2)) &&
          isStr(v.closing.label) &&
          optStr(v.closing.why) &&
          optStr(v.closing.note)))
    );
  if (isPrayerKey(k)) return validPrayer(k, v);
  if (k.startsWith("j|"))
    return (
      isObj(v) &&
      v.id === k.slice(2) &&
      isStr(v.title) &&
      isStr(v.created) &&
      /^\d{4}-\d{2}-/.test(v.created) &&
      isStr(v.updated) &&
      isStr(v.body) &&
      strs(v.verses) &&
      strs(v.tags)
    );
  return false;
}

const validPlace = (p: unknown): p is Place =>
  isObj(p) &&
  isNum(p.at) &&
  optNum(p.book) &&
  optNum(p.chapter) &&
  optNum(p.verse) &&
  optNum(p.to) &&
  optStr(p.bible) &&
  optStr(p.module) &&
  optStr(p.title) &&
  optStr(p.kind);

/** A payload from the other side with anything malformed dropped, and why; null if it isn't one at all. */
export function checkPayload(p: unknown): { payload: Payload; dropped: string[] } | null {
  if (!isObj(p) || p.v !== 1 || !isObj(p.items) || !Array.isArray(p.recent)) return null;
  const dropped: string[] = [];
  const items: Items = {};
  for (const [k, e] of Object.entries(p.items)) {
    const ok = isObj(e) && isNum(e.t) && e.t >= 0 && (e.del === true ? e.v === undefined : e.del === undefined && validValue(k, e.v));
    if (ok) items[k] = e.del ? { t: e.t as number, del: true } : { t: e.t as number, v: e.v };
    else dropped.push(k);
  }
  const recent = p.recent.slice(0, 50).filter(validPlace);
  if (recent.length < Math.min(p.recent.length, 50)) dropped.push("recent");
  const out: Payload = { v: 1, items, recent };
  if (isNum(p.since)) out.since = p.since;
  if (isStr(p.from)) out.from = p.from.slice(0, 60);
  if (Array.isArray(p.changed)) out.changed = p.changed.filter(isStr);
  if (isNum(p.serverNow)) out.serverNow = p.serverNow;
  if (isObj(p.stats) && isNum(p.stats.sent) && isNum(p.stats.received)) out.stats = { sent: p.stats.sent, received: p.stats.received };
  if (p.journal === true) out.journal = true;
  if (p.prayer === true) out.prayer = true;
  return { payload: out, dropped };
}

/** After a sync: the values to keep (removed ones left out), and the ledger that matches them. */
export function settle(p: Payload): { now: Record<string, unknown>; ledger: Ledger } {
  const now: Record<string, unknown> = {};
  const ledger: Ledger = {};
  for (const [k, e] of Object.entries(p.items)) {
    if (e.del) ledger[k] = { t: e.t, del: true };
    else {
      now[k] = e.v;
      ledger[k] = { t: e.t, h: fingerprint(e.v) };
    }
  }
  return { now, ledger };
}

/** The items under a prefix ("bm|"), their keys without it. */
export function under(now: Record<string, unknown>, prefix: string): [string, unknown][] {
  return Object.entries(now)
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, v]) => [k.slice(prefix.length), v]);
}

// ---------- bookmarks ----------

/** A bookmark as both sides understand it: a verse (or verses) in a Bible, or a paragraph of a book
 *  (para 0: the whole chapter, which an older version opens at its top). */
export type Mark =
  | { book: number; chapter: number; verse?: number; to?: number; bible: string; created: string }
  | { module: string; title: string; para: number; kind?: string; created: string };

export const markKey = (m: Mark) =>
  "module" in m
    ? `bm|d|${m.module}|${m.title}|${m.para}`
    : `bm|v|${m.book}.${m.chapter}${m.verse ? `.${m.verse}` : ""}${m.to && m.to !== m.verse ? `-${m.to}` : ""}`;

// ---------- plans ----------

/** A plan as items: its settings (all but what's been read), and an item for each day read or skipped,
 *  date read and (Psalms, proverbs and others) date done, so ticks on two devices both count. */
export function planItems(p: Plan): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const id = p.id;
  if (p.kind === "sequence") {
    const { done, skipped, readDates, ...rest } = p;
    out[`plan|${id}`] = rest;
    for (const i of done) out[`pd|${id}|done|${i}`] = 1;
    for (const i of skipped) out[`pd|${id}|skip|${i}`] = 1;
    const n = new Map<string, number>();
    for (const d of readDates ?? []) n.set(d, (n.get(d) ?? 0) + 1);
    for (const [d, c] of n) out[`pd|${id}|read|${d}`] = c;
  } else {
    const { doneDates, ...rest } = p;
    out[`plan|${id}`] = rest;
    for (const d of doneDates) out[`pd|${id}|date|${d}`] = 1;
  }
  return out;
}

/** The devotional websites the user added (WebDevotional), one item each. */
export function webItems(ws: WebDevotional[]): Record<string, unknown> {
  return Object.fromEntries(ws.map((w) => [`wd|${w.id}`, { id: w.id, title: w.title, url: w.url, ...(w.window ? { window: true } : {}) }]));
}

/** A Worship step's songs for a day, as the computer's assistant chose them from its Music library: for a
 *  phone or tablet to play from Apple Music. Or, for a Closing verse step, the passage chosen (`closing`,
 *  with no songs). Keyed `<plan id>|<step id>`; only the computer writes them. */
export interface DayPicks {
  /** YYYY-MM-DD. */
  day: string;
  songs: { name: string; artist: string; why?: string }[];
  intro?: string;
  closing?: { b: number; c: number; v: number; v2?: number; label: string; why?: string; note?: string };
}

/** The day's worship picks, one item each. */
export const pickItems = (p: Record<string, DayPicks>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(p).map(([k, v]) => [`ws|${k}`, v]));

/** The worship picks back from their items. */
export const picksFrom = (now: Record<string, unknown>): Record<string, DayPicks> =>
  Object.fromEntries(under(now, "ws|")) as Record<string, DayPicks>;

/** The devotional websites back from their items: in the order they were here, new ones after. */
export function webFrom(now: Record<string, unknown>, was: WebDevotional[]): WebDevotional[] {
  const got = new Map(under(now, "wd|").map(([, v]) => [(v as WebDevotional).id, v as WebDevotional]));
  const kept = was.filter((w) => got.has(w.id)).map((w) => got.get(w.id)!);
  return [...kept, ...[...got.values()].filter((w) => !was.some((x) => x.id === w.id))];
}

/** The plans back from their items, in the order they were started. */
export function plansFrom(now: Record<string, unknown>): Plan[] {
  const plans: Plan[] = [];
  for (const [id, rest] of under(now, "plan|")) {
    const days = under(now, `pd|${id}|`);
    const of = (what: string) => days.filter(([k]) => k.startsWith(`${what}|`)).map(([k, v]) => [k.slice(what.length + 1), v] as const);
    const r = rest as Plan;
    if (r.kind === "sequence") {
      const readDates: string[] = [];
      for (const [d, c] of of("read").sort()) for (let i = 0; i < Number(c); i++) readDates.push(d);
      plans.push({
        ...r,
        done: of("done")
          .map(([i]) => Number(i))
          .sort((x, y) => x - y),
        skipped: of("skip")
          .map(([i]) => Number(i))
          .sort((x, y) => x - y),
        ...(readDates.length ? { readDates } : {}),
      });
    } else
      plans.push({
        ...r,
        doneDates: of("date")
          .map(([d]) => d)
          .sort(),
      });
  }
  return plans.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}
