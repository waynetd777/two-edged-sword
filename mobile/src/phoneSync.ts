// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Sync with the desktop app on the same Wi-Fi (src/sync.ts merges; the desktop's sync.rs answers):
// bookmarks, highlights, reading plans, Recent and the chapter last read in each book. The computer is
// found over Bonjour (the tes-native plugin's discover), paired once with the code its Settings shows,
// and synced with at start, on coming forward, every five minutes while open, a few seconds after a
// change here, and from Settings.

import { deviceName } from "./platform";
import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  checkPayload,
  clamp,
  entryKey,
  Ledger,
  Mark as SyncMark,
  markKey,
  merge,
  Payload,
  payload,
  pickItems,
  picksFrom,
  Place,
  planItems,
  plansFrom,
  settle,
  forget,
  refuseMassRemoval,
  removedKeys,
  stamp,
  under,
  vanished,
  webFrom,
  webItems,
  withoutJournal,
  withoutPrayer,
  type Items,
} from "../../src/sync";
import { save, saved, scene, type Module } from "./api";
import { ago, DAY, lastLine, type Level } from "../../src/syncStatus";
import { bookmarks, Mark, syncMark } from "./bookmarks";
import { highlights, HlColor } from "./highlights";
import { Entry, journal } from "./journal";
import { plansStore } from "./plansStore";
import { prayerStore } from "./prayerStore";
import { webStore } from "./webStore";
import { worshipStore } from "./worshipStore";
import { isPrayerKey, prayerFrom, prayerItems } from "../../src/prayer";

/** The computer paired with: its name (as announced), where it was last found, and this device's id
 *  there and the key agreed when it paired. A pairing made before sync was encrypted has neither. */
export interface Paired {
  name: string;
  host: string;
  port: number;
  id: string;
  key: string;
}

interface Found {
  name: string;
  host: string;
  port: number;
}

export interface SyncState {
  paired: Paired | null;
  /** When it last synced (ms), or why it couldn't. */
  last: number;
  error: string | null;
  busy: boolean;
  /** It must be paired again: paired before sync was encrypted, or forgotten by the computer. */
  needsPairing: boolean;
  /** How the last sync that worked went: what it changed here and on the computer. */
  sent: number;
  received: number;
  /** Syncs that have failed in a row, when the last one did, and whether its failure needs the user
   *  (the computer couldn't save its journal, this phone's sync records can't be read). */
  fails: number;
  errAt: number;
  red: boolean;
  /** When it was paired, for a pairing that has never synced. */
  pairedAt: number;
  /** Something of the person's couldn't be saved here: the app's storage is full. */
  storageFull: boolean;
}

const pairedNow = saved<Paired | null>("syncPaired", null);
const oldPairing = !!pairedNow && (!pairedNow.id || !pairedNow.key);
const lastFail = saved<{ error: string; at: number; red: boolean } | null>("syncFail", null);
let state: SyncState = {
  paired: pairedNow,
  last: saved("syncLast", 0),
  error: lastFail?.error ?? null,
  busy: false,
  needsPairing: oldPairing,
  ...saved("syncStats", { sent: 0, received: 0 }),
  fails: saved("syncFails", 0),
  errAt: lastFail?.at ?? 0,
  red: lastFail?.red ?? false,
  pairedAt: saved("syncPairedAt", 0),
  storageFull: false,
};
// The person's own things not kept (api.ts save): sync's status shows it until a sync is kept again.
window.addEventListener("tes-save-failed", () => set({ storageFull: true }));
const watchers = new Set<() => void>();
const set = (s: Partial<SyncState>) => {
  state = { ...state, ...s };
  watchers.forEach((w) => w());
};
/** A Sync now button that shows its tap: a sync over Wi-Fi is too quick to see otherwise, so it says
 *  Syncing… for a moment at least, then how it went. `sync` starts one; `label` is the button's wording. */
export function useSyncTap() {
  const [tap, setTap] = useState<"" | "going" | "done" | "failed">("");
  const s = useSync();
  // A sync that follows by itself (changes made meanwhile go next) isn't shown over how the tap went.
  const going = tap === "going" || (s.busy && tap === "");
  const sync = async () => {
    if (tap === "going") return;
    setTap("going");
    const shown = new Promise((r) => window.setTimeout(r, 700));
    await syncNow().catch(() => {});
    await shown;
    setTap(state.error ? "failed" : "done");
    window.setTimeout(() => setTap(""), 2500);
  };
  const label = going ? "Syncing…" : tap === "done" ? "Synced ✓" : tap === "failed" ? "Couldn't sync" : "Sync now";
  return { sync, going, label };
}
export function useSync() {
  return useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => watchers.delete(f);
    },
    () => state,
  );
}

// ---------- what the phone keeps, as items ----------

const DOC_AT = "tes.docAt.";

function docAtNow(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(DOC_AT)) out[k.slice(DOC_AT.length)] = JSON.parse(localStorage.getItem(k) ?? '""');
    }
  } catch {
    // Storage unavailable: nothing to sync.
  }
  return out;
}

/** A book's title, for a bookmark or place that came from the desktop (which doesn't send it). */
const bookTitle = (module: string) => saved<Module[]>("modules", []).find((x) => x.id === module)?.title ?? module;

const fromSync = (m: SyncMark): Mark =>
  "module" in m
    ? {
        doc: {
          module: m.module,
          chapter: m.title,
          title: bookTitle(m.module),
          ...(m.para > 0 ? { para: m.para } : {}),
          ...(m.kind ? { kind: m.kind } : {}),
        },
        at: m.created,
      }
    : { ref: { book: m.book, chapter: m.chapter, verse: m.verse ?? 0, ...(m.to ? { to: m.to } : {}) }, bible: m.bible, at: m.created };

function itemsNow(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const m of bookmarks.list()) {
    const s = syncMark(m);
    out[markKey(s)] = s;
  }
  for (const [k, c] of Object.entries(highlights.get())) out[`hl|${k}`] = c;
  for (const [m, t] of Object.entries(docAtNow())) out[`at|${m}`] = t;
  for (const p of plansStore.get()) Object.assign(out, planItems(p));
  for (const e of journal.get()) out[entryKey(e.id)] = e;
  Object.assign(out, prayerItems(prayerStore.get()));
  Object.assign(out, webItems(webStore.get().sites));
  // Kept and sent back as they came, or they'd be taken for removed here.
  Object.assign(out, pickItems(worshipStore.get()));
  return out;
}

const placesNow = (): Place[] =>
  bookmarks.recent().map((m) =>
    m.doc
      ? { at: Date.parse(m.at) || 0, module: m.doc.module, title: m.doc.chapter, ...(m.doc.kind ? { kind: m.doc.kind } : {}) }
      : {
          at: Date.parse(m.at) || 0,
          book: m.ref!.book,
          chapter: m.ref!.chapter,
          ...(m.ref!.verse ? { verse: m.ref!.verse } : {}),
          ...(m.ref!.to ? { to: m.ref!.to } : {}),
          ...(m.bible ? { bible: m.bible } : {}),
        },
  );

const fromPlace = (p: Place): Mark =>
  p.module
    ? {
        doc: { module: p.module, chapter: p.title ?? "", title: bookTitle(p.module), ...(p.kind ? { kind: p.kind } : {}) },
        at: new Date(p.at).toISOString(),
      }
    : {
        ref: { book: p.book ?? 1, chapter: p.chapter ?? 1, verse: p.verse ?? 1, ...(p.to ? { to: p.to } : {}) },
        ...(p.bible ? { bible: p.bible } : {}),
        at: new Date(p.at).toISOString(),
      };

// ---------- the ledger: when each thing last changed here ----------

/** The ledger as saved: undefined when there's none yet (never synced), null when it couldn't be read
 *  (then nothing syncs, rather than start afresh over it). */
function readLedger(): Ledger | null | undefined {
  try {
    const text = localStorage.getItem("tes.syncLedger");
    if (text === null) return undefined;
    const l = JSON.parse(text) as unknown;
    return l && typeof l === "object" && !Array.isArray(l) ? (l as Ledger) : null;
  } catch {
    return null;
  }
}
const read = readLedger();
let ledger: Ledger | null = read === undefined ? {} : read;
/** Never synced: what's here is stamped as of long ago, so the computer's values win the first sync. */
let fresh = read === undefined;
if (read === null) invoke("log", { msg: "sync: the ledger couldn't be read; not syncing" }).catch(() => {});
/** What was here at the last look: something gone since was removed here on purpose (a sync's own
 *  changes are put in place with `applying` set, and reset it). Only those are synced as removed. */
let seen: Record<string, unknown> | null = null;
const removedHere = new Set<string>();
/** Set while a sync's journal is being written: the ledger isn't saved until it is. */
let holding = false;

/** Notes what's been removed here since the last look. */
function look() {
  const now = itemsNow();
  if (seen) for (const k of removedKeys(seen, now)) removedHere.add(k);
  seen = now;
  return now;
}

/** Notes what changed here since last time, and when. Not before the journal has been read: its
 *  entries would be taken for new. */
function note() {
  const now = look();
  if (!journal.loaded() || !ledger) return;
  // Something empty here that wasn't (a store reset, the journal's file lost) isn't taken for removed:
  // it's forgotten, and the computer sends it back.
  ledger = fresh ? stamp({}, now, new Set(), 0) : stamp(forget(ledger, vanished(ledger, now)), now, removedHere);
  fresh = false;
  removedHere.clear();
  if (!holding) save("syncLedger", ledger);
}
let soon: number | undefined;
/** Set while a sync's result is being put in place: that isn't a change made here. */
let applying = false;
/** A change here: noted now, and synced a few seconds later (so a run of ticks goes as one). */
function changed() {
  if (applying) return;
  note();
  window.clearTimeout(soon);
  soon = window.setTimeout(() => syncNow().catch(() => {}), 4000);
}

/** Starts watching for changes, and syncs now; again whenever the app comes forward. */
export function startSync() {
  scene.then(sceneStatus);
  look();
  journal.load().then(note, () => {});
  bookmarks.subscribe(changed);
  highlights.subscribe(changed);
  plansStore.subscribe(changed);
  prayerStore.subscribe(changed);
  webStore.subscribe(changed);
  // The journal being read from its file isn't a change made here: it's noted (above), not synced again.
  let journalRead = journal.loaded();
  journal.subscribe(() => {
    const was = journalRead;
    journalRead = journal.loaded();
    if (was) changed();
  });
  window.addEventListener("tes-docat", changed);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && syncNow().catch(() => {}));
  // While it's open, every five minutes too, for changes made on the computer.
  window.setInterval(() => document.visibilityState === "visible" && syncNow().catch(() => {}), 5 * 60_000);
  syncNow().catch(() => {});
}

// ---------- the computer ----------

/** Computers on this Wi-Fi with the app open, found over Bonjour for a few seconds. */
const discoverOnce = () =>
  invoke<Found[] | { list: Found[] }>("plugin:tes-native|discover")
    .then((r) => (Array.isArray(r) ? r : (r?.list ?? [])))
    .catch(() => [] as Found[]);
/** Looked for twice if need be: the first search can be lost to the "local network" permission prompt. */
export const discover = async () => {
  const f = await discoverOnce();
  return f.length ? f : discoverOnce();
};

const url = (f: { host: string; port: number }) => `http://${f.host.includes(":") ? `[${f.host}]` : f.host}:${f.port}`;

/** A network error in plain words: the computer couldn't be reached (its own errors are already plain). */
export function plain(e: unknown, f: { host: string }): string {
  const m = String(e).replace(/^Error: /, "");
  if (/os error|Connection|connect|timed out|Network|dns|resolve/i.test(m))
    return `Couldn't reach the computer at ${f.host}. Check that Two-edged Sword is open on it and that both are on the same Wi-Fi.`;
  return m;
}

export const PAIR_AGAIN = "Sync is now encrypted, so this device needs to be paired with the computer again: tap Pair again.";
const FORGOTTEN = "The computer no longer knows this device. Tap Pair again.";

/** Pairs with a computer found, with the code its Settings shows: a key is agreed with it, and kept. */
export async function pair(f: Found, code: string, deviceName: string) {
  const r = await invoke<{ id: string; key: string; name: string }>("sync_pair", {
    url: url(f),
    code: code.trim(),
    name: deviceName,
  }).catch((e) => {
    throw new Error(plain(e, f));
  });
  // The computer's own name (as Bonjour announces it), so it can be found again by name even when it was
  // paired by its address.
  const paired: Paired = { name: r.name || f.name, host: f.host, port: f.port, id: r.id, key: r.key };
  save("syncPaired", paired);
  // A new pairing starts afresh: the computer's clock and this one's as of the last sync.
  save("syncSince", 0);
  save("syncSentAt", 0);
  save("syncPairedAt", Date.now());
  save("syncFails", 0);
  save("syncFail", null);
  set({ paired, error: null, needsPairing: false, fails: 0, red: false, errAt: 0, pairedAt: Date.now() });
  await syncNow();
}

export function unpair() {
  save("syncPaired", null);
  save("syncJournal", false);
  save("syncLast", 0);
  save("syncFails", 0);
  save("syncFail", null);
  set({ paired: null, last: 0, error: null, needsPairing: false, fails: 0, red: false, errAt: 0 });
}

let running: Promise<void> | null = null;
/** Asked for while one was under way: one more after it. */
let again = false;
/** One sync with the paired computer; found again (by name) if it has moved on the network. */
export function syncNow(): Promise<void> {
  if (!state.paired || sceneOnly) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = run().finally(() => {
    running = null;
    if (again) {
      again = false;
      window.setTimeout(() => syncNow().catch(() => {}), 500);
    }
  });
  return running;
}

/** Each request's counter, higher every time (the computer refuses one it has seen). */
function nextCtr() {
  const n = Math.max(Date.now(), saved("syncCtr", 0) + 1);
  save("syncCtr", n);
  return n;
}

/** An encrypted request to the paired computer at `at`; answers its reply, checked and decrypted. */
const call = <T>(at: Paired, path: "/hello" | "/sync", body: unknown) =>
  invoke<T>("sync_call", { url: url(at), id: at.id, key: at.key, ctr: nextCtr(), path, body });

/** The computer paired with, looked for again: one found over Bonjour (by its name first) that proves it
 *  has this pairing's key, before anything else is sent to it. */
async function findAgain(p: Paired): Promise<Paired | null> {
  const found = await discover();
  for (const f of [...found.filter((x) => x.name === p.name), ...found.filter((x) => x.name !== p.name)]) {
    const at = { ...p, host: f.host, port: f.port };
    try {
      await call(at, "/hello", {});
      return at;
    } catch (e) {
      // The one paired with, which has forgotten this device: said as such.
      if (f.name === p.name && String(e).includes("not paired")) throw e;
      // Otherwise not the one paired with, or not answering.
    }
  }
  return null;
}

async function run() {
  const p = state.paired;
  if (!p) return;
  if (!p.id || !p.key) {
    set({ error: PAIR_AGAIN, needsPairing: true });
    return;
  }
  if (!ledger) {
    failed("This device's sync records couldn't be read, so nothing was synced.", true);
    return;
  }
  set({ busy: true });
  const fullBefore = state.storageFull;
  set({ storageFull: false });
  try {
    await journal.load().catch(() => {
      throw new Error("The journal couldn't be read, so nothing was synced.");
    });
    note();
    if (!ledger) throw new Error("This device's sync records couldn't be read, so nothing was synced.");
    const sentAt = Date.now();
    // The journal only goes to a computer that has said it syncs it (an older one would delete it).
    const all = payload(ledger, itemsNow(), placesNow());
    const withJ = saved("syncJournal", false);
    // So too the prayer list, once the computer has said it syncs it.
    const withP = saved("syncPrayer", false);
    // Changed here since the last sync, by this phone's own clock: for entries changed on both sides.
    const lastSent = saved("syncSentAt", 0);
    const changedHere = withJ ? Object.keys(all.items).filter((k) => k.startsWith("j|") && all.items[k].t > lastSent) : [];
    const mine: Payload = {
      ...all,
      items: (withP ? (x: Items) => x : withoutPrayer)(withJ ? all.items : withoutJournal(all.items)),
      since: saved("syncSince", 0),
      changed: changedHere,
      from: deviceName(),
      journal: true,
      prayer: true,
    };
    let reply: unknown;
    try {
      reply = await call(p, "/sync", mine);
    } catch (e) {
      if (String(e).includes("not paired")) throw e;
      // Not where it was: looked for again, and only used once it has shown it's the one paired with.
      const moved = await findAgain(p);
      if (!moved) throw new Error(`${p.name} isn't on this Wi-Fi, or Two-edged Sword isn't open on it.`, { cause: e });
      reply = await call(moved, "/sync", mine);
      save("syncPaired", moved);
      set({ paired: moved });
    }
    const checked = checkPayload(reply);
    if (!checked) throw new Error("The computer's answer couldn't be read.");
    if (checked.dropped.length) invoke("log", { msg: `sync: dropped ${checked.dropped.length} malformed items` }).catch(() => {});
    const merged = checked.payload;
    // The computer's clock may be ahead: nothing it sent is later than when this sync began here.
    const theirs: Payload = {
      ...merged,
      items: clamp(merged.items, sentAt),
      recent: merged.recent.map((x) => (x.at > sentAt ? { ...x, at: sentAt } : x)),
    };
    // The journal is only taken from the reply when this sync sent it too: otherwise the reply has the
    // computer's entries and not this phone's, and they'd be lost.
    const late = await apply(merge(mine, theirs), !!merged.journal && withJ, !!merged.prayer && withP, sentAt);
    save("syncSince", merged.serverNow ?? 0);
    save("syncSentAt", sentAt);
    const last = Date.now();
    save("syncLast", last);
    // The computer counts from its side: what it sent is what this phone received.
    const stats = { sent: merged.stats?.received ?? 0, received: merged.stats?.sent ?? 0 };
    save("syncStats", stats);
    save("syncFails", 0);
    save("syncFail", null);
    set({ last, error: null, busy: false, needsPairing: false, ...stats, fails: 0, red: false, errAt: 0 });
    // Changes made while it was under way go next.
    if (late) {
      window.clearTimeout(soon);
      soon = window.setTimeout(() => syncNow().catch(() => {}), 4000);
    }
    // The computer syncs the journal: from now on it goes too, starting straight away.
    if (merged.journal && !withJ) {
      save("syncJournal", true);
      window.setTimeout(() => syncNow().catch(() => {}), 500);
    }
    if (merged.prayer && !withP) {
      save("syncPrayer", true);
      window.setTimeout(() => syncNow().catch(() => {}), 500);
    }
  } catch (e) {
    // The computer marks a failure that needs the user with "!" (its journal couldn't be saved).
    const raw = String(e).replace(/^Error: /, "");
    const msg = raw.replace(/^!/, "");
    const forgotten = msg.includes("not paired");
    const red = raw.startsWith("!") || /^(The journal couldn't be|This device's sync records)/.test(msg);
    set({ needsPairing: forgotten });
    failed(forgotten ? FORGOTTEN : plain(msg, p), red || forgotten);
  } finally {
    // Full before, and nothing kept failing since: still full (a sync that worked has said otherwise).
    if (fullBefore && state.error) set({ storageFull: true });
  }
}

/** A sync that failed, noted for the status (phoneLevel) and the Sync settings line. */
function failed(error: string, red: boolean) {
  const at = Date.now();
  const fails = state.fails + 1;
  save("syncFails", fails);
  save("syncFail", { error, at, red });
  set({ busy: false, error, fails, errAt: at, red });
}

/** How sync is going, for the dot on ☰ and the line at the foot of the menu (Menu.tsx): nothing to show
 *  when all is well, or nothing is paired; amber when syncs have failed a few times and none has worked
 *  for over a day (a computer that's only off for a while isn't a problem); red when it needs the user. */
export function phoneLevel(s: SyncState, now = Date.now()): Level {
  if (!s.paired) return "ok";
  if (s.needsPairing || s.storageFull || (s.red && s.errAt >= s.last) || journal.error()) return "red";
  if (s.fails >= 3 && now - Math.max(s.last, s.pairedAt) > DAY) return "amber";
  return "ok";
}

/** The problem, in words, when phoneLevel isn't "ok". */
export function phoneProblem(s: SyncState): string {
  if (s.needsPairing) return s.error ?? PAIR_AGAIN;
  if (s.storageFull) return "Your latest changes couldn't be kept: the app's storage on this device is full.";
  if (s.red && s.error) return s.error;
  const j = journal.error();
  if (j) return j;
  const name = s.paired?.name ?? "the computer";
  const since = s.last ? `Last synced with ${name} ${ago(s.last)}.` : `Not synced with ${name} since it was paired.`;
  return `${since} ${s.error ?? ""}`.trim();
}

/** phoneLevel, kept up to date: with sync's state, the journal's errors, and the clock (for "over a day"). */
export function useSyncLevel(): Level {
  const s = useSync();
  const [, tick] = useState(0);
  useEffect(() => {
    const un = journal.subscribe(() => tick((n) => n + 1));
    const t = window.setInterval(() => tick((n) => n + 1), 10 * 60_000);
    return () => {
      un();
      window.clearInterval(t);
    };
  }, []);
  return phoneLevel(s);
}

/** Debug: a sync status shown without pairing, for screenshots (syncok, syncamber, syncred). Nothing is
 *  saved, and nothing syncs while it shows. */
let sceneOnly = false;
function sceneStatus(sc: string[]) {
  const kind = sc.find((x) => ["syncok", "syncamber", "syncred"].includes(x));
  if (!kind) return;
  sceneOnly = true;
  const paired: Paired = { name: "MacBook Pro", host: "192.168.1.20", port: 47615, id: "scene", key: "" };
  const now = Date.now();
  if (kind === "syncok") set({ paired, last: now - 2 * 60_000, sent: 1, received: 3, error: null, fails: 0, needsPairing: false });
  if (kind === "syncamber")
    set({
      paired,
      last: now - 3 * DAY,
      sent: 0,
      received: 2,
      fails: 6,
      errAt: now - 5 * 60_000,
      red: false,
      needsPairing: false,
      error: plain("Connection refused", paired),
    });
  if (kind === "syncred") set({ paired, last: now - DAY, fails: 1, errAt: now - 60_000, needsPairing: true, error: PAIR_AGAIN });
}

/** The last sync as a line for Sync settings (syncStatus.ts's lastLine). */
export const syncLine = (s: SyncState, now = Date.now()) =>
  lastLine({ ok: s.last, sent: s.sent, received: s.received, err: s.error ?? "", errAt: s.errAt }, now);

/** The merged result, kept here: each store replaced, and the ledger matched to it so nothing is
 *  taken for a change. What changed here while the sync was under way is kept over it, and synced next
 *  time. The journal is written before the ledger is kept: if it can't be, the ledger stays as it was.
 *  Answers whether anything changed here meanwhile. */
async function apply(m0: Payload, withJournal: boolean, withPrayer: boolean, sentAt: number): Promise<boolean> {
  /** Kinds this sync didn't carry both ways: left as they are here, ledger and all. */
  const left = (k: string) => (!withJournal && k.startsWith("j|")) || (!withPrayer && isPrayerKey(k));
  note();
  const before = ledger ?? {};
  // Changed here since the request went: what's here now wins.
  const nowHere = itemsNow();
  const late = Object.entries(before).filter(([k, e]) => e.t > sentAt && !left(k));
  const items = { ...m0.items };
  for (const [k, e] of late) items[k] = e.del ? { t: e.t, del: true } : k in nowHere ? { t: e.t, v: nowHere[k] } : items[k];
  // A result that would remove many of one kind here (the computer lost them) is refused: they're kept,
  // and sync back to it.
  const here = Object.fromEntries(Object.entries(nowHere).filter(([k]) => !left(k)));
  const { merged: m, refused } = refuseMassRemoval(here, { ...m0, items });
  if (refused.size) invoke("log", { msg: `sync: would remove many ${[...refused].join(", ")}; kept` }).catch(() => {});
  const done = settle({ ...m, items: Object.fromEntries(Object.entries(m.items).filter(([k]) => !left(k))) });
  // Without the journal (or the prayer list), its ledger entries stay as they were here.
  const next = { ...done.ledger, ...Object.fromEntries(Object.entries(before).filter(([k]) => left(k))) };
  const marks = under(done.now, "bm|")
    .map(([, v]) => fromSync(v as SyncMark))
    .sort((a, b) => b.at.localeCompare(a.at));
  // Not a book with no chapter: an online devotional read aloud, once taken for a book here.
  const recent = m.recent
    .filter((p) => !p.module || p.title)
    .slice(0, 30)
    .map(fromPlace);
  let written: Promise<void> = Promise.resolve();
  applying = true;
  try {
    bookmarks.replace(marks, recent);
    highlights.replace(Object.fromEntries(under(done.now, "hl|")) as Record<string, HlColor>);
    const at = Object.fromEntries(under(done.now, "at|")) as Record<string, string>;
    for (const k of Object.keys(docAtNow())) if (!(k in at)) localStorage.removeItem(DOC_AT + k);
    for (const [k, t] of Object.entries(at)) save(`docAt.${k}`, t);
    plansStore.set(() => plansFrom(done.now));
    const sites = webStore.get().sites;
    webStore.setSites(() => webFrom(done.now, sites));
    worshipStore.set(picksFrom(done.now));
    // Only from a sync that carried the journal both ways; otherwise what's here stays as it is.
    if (withJournal) written = journal.replace(under(done.now, "j|").map(([, v]) => v as Entry));
    if (withPrayer) {
      const was = prayerStore.get();
      prayerStore.set(() => prayerFrom(done.now, was));
    }
  } finally {
    applying = false;
  }
  seen = itemsNow();
  ledger = next;
  holding = true;
  try {
    await written;
  } catch (e) {
    // Not on disk: the ledger stays as it was, so this sync's changes aren't taken for done.
    ledger = before;
    throw new Error(`The journal couldn't be saved, so the sync wasn't finished: ${String(e).replace(/^Error: /, "")}`, { cause: e });
  } finally {
    holding = false;
  }
  // What changed here while the journal was written, noted on top; and the ledger kept.
  note();
  save("syncLedger", ledger);
  return late.length > 0 || Object.values(ledger ?? {}).some((e) => e.t > sentAt);
}
