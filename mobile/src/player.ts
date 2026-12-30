// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Listen: reading a chapter aloud with iOS's own voices (plugins/tes-native), as the desktop's Listen
// does: verse by verse, the word being read marked, on into the next chapter, with a speed and a sleep
// timer. iOS reads the whole chapter it's given, so it carries on with the screen locked.

import { announcement, announces } from "../../src/passage";
import { addPluginListener, invoke } from "@tauri-apps/api/core";
import { useSyncExternalStore } from "react";
import { t } from "../../src/i18n";
import { stepChapter } from "../../src/bible";
import { fmtRefUI } from "../../src/booknames";
import { isLatin, LISTEN_SPEEDS, scriptOf, SLEEP_MINUTES, speakable, speechText, spokenChapter } from "../../src/spoken";
import { bibleSizes } from "../../src/sizes";
import { listNumbers, plainText } from "../../src/esword";
import { bookTitles, docHtml, docParas, isDevotional } from "./DocView";
import { entryParas, entrySpoken } from "../../src/entries";
import { journal } from "./journal";
import { api, save, saved, Verse } from "./api";

/** Settings › Listen: whether a journal entry read aloud goes on into the next (the desktop's continueEntry). */
export const continueEntry = () => saved("continueEntry", false);
/** ...and whether a chapter read aloud goes on into the next (the desktop's continueChapter). */
export const continueChapter = () => saved("continueChapter", true);

export type Sleep = "off" | "15" | "30" | "60" | "chapter";

export interface PlayerState {
  on: boolean;
  paused: boolean;
  bible: string;
  book: number;
  chapter: number;
  verse: number;
  /** The word being read: its offset and length in the verse's text. */
  at: number;
  len: number;
  speed: number;
  sleep: Sleep;
  /** Reading a book's chapter (a devotional's day) instead of the Bible; `verse` is then the paragraph.
   *  `web`: an online devotional's page (WebPage.tsx), its paragraphs as the page gave them. */
  doc?: { module: string; chapter: string; title: string; web?: boolean; id?: string };
  error?: string;
}

const IDLE: PlayerState = { on: false, paused: false, bible: "", book: 0, chapter: 0, verse: 0, at: -1, len: 0, speed: 1, sleep: "off" };
let state: PlayerState = { ...IDLE, speed: saved("listenSpeed", 1) };
const watchers = new Set<() => void>();
const set = (patch: Partial<PlayerState>) => {
  state = { ...state, ...patch };
  watchers.forEach((w) => w());
};
let sleepTimer: ReturnType<typeof setTimeout> | null = null;
/** When the sleep timer stops the reading (ms since the epoch), or null. The phone stops it then itself
 *  (speak's stopAt): the page sleeps with the screen locked, and its own timer with it. */
let sleepAt: number | null = null;
/** An "end" heard this long after it happened was heard on waking: the reading isn't carried on then. */
const STALE_MS = 15_000;

/** For each verse being read, each spoken character's place in the verse as the page shows it: the
 *  voice reports words in what it says ("Exodus 31 18"), the page marks them in what it shows. */
const pageAt = new Map<number, number[]>();

const call = (cmd: string, args: Record<string, unknown> = {}) => invoke(`plugin:tes-native|${cmd}`, args);

/** Whether a Bible is a Latin one (told by its name, as Latin looks like any text), asked once each. */
const latin = new Map<string, Promise<boolean>>();
const isLatinBible = (bible: string) => {
  if (!latin.has(bible))
    latin.set(
      bible,
      api
        .modules()
        .then((ms) => isLatin(ms.find((m) => m.id === bible)))
        .catch(() => false),
    );
  return latin.get(bible)!;
};
/** The language a verse is read in, as the desktop reads it (speech.tsx): Hebrew or Greek by its letters,
 *  Latin by the Bible's name; none (the English voice) otherwise. The phone uses its best voice for it,
 *  or the English one when it has none. */
const langOf = (text: string, la: boolean) => (la ? "la" : (scriptOf(text) ?? undefined));

/** A language the phone has no voice for, said once (see App's message), and whether one is there to download. */
export interface MissingVoice {
  lang: string;
  download: boolean;
}
const missingWatchers = new Set<(m: MissingVoice) => void>();
export const onMissingVoice = (f: (m: MissingVoice) => void) => {
  missingWatchers.add(f);
  return () => {
    missingWatchers.delete(f);
  };
};
/** The languages being read that the phone has no voice for, each said once on this phone: read in
 *  English, which sounds like a fault unless it's said why. */
async function checkVoices(items: { lang?: string }[]) {
  const told = saved<string[]>("voiceTold", []);
  for (const lang of new Set(items.map((i) => i.lang).filter((l): l is string => !!l && !told.includes(l)))) {
    const r = (await call("voice_for", { lang }).catch(() => null)) as { has: boolean; download: boolean } | null;
    if (!r || r.has) continue;
    save("voiceTold", [...saved<string[]>("voiceTold", []), lang]);
    missingWatchers.forEach((f) => f({ lang, download: r.download }));
  }
}

async function speakFrom(bible: string, book: number, chapter: number, verse: number, verses?: Verse[]) {
  const vs = verses ?? (await api.chapter(bible, book, chapter));
  // As the desktop reads (spoken.ts): the chapter announced, then each verse with its references said in
  // full and the words the voice gets wrong respelled.
  pageAt.clear();
  const la = await isLatinBible(bible);
  const verseItems = vs
    .filter((v) => v.v >= verse)
    .map((v) => {
      const { spoken, at } = speakable(speechText(v.text));
      pageAt.set(v.v, at);
      return { id: v.v, text: spoken, lang: langOf(spoken, la) };
    });
  if (!verseItems.length) return stop();
  const items = [{ id: 0, text: spokenChapter(book, chapter, verse) }, ...verseItems];
  void checkVoices(verseItems);
  set({ on: true, paused: false, doc: undefined, bible, book, chapter, verse, at: -1, len: 0, error: undefined });
  await call("speak", {
    items,
    rate: state.speed,
    title: fmtRefUI({ book, chapter }),
    voice: saved<string | null>("listenVoice", null),
    stopAt: sleepAt,
  }).catch((e) => {
    set({ ...IDLE, speed: state.speed, sleep: state.sleep, error: String(e) });
  });
}

/** What Quiet time does when what is being read comes to its end (QuietSession.tsx), instead of
 *  reading on: set with the reading, and dropped when it's stopped or something else is read. */
let then: (() => void) | null = null;
/** Stopped at its end, then on to what follows. */
const ended = () => {
  const t = then;
  stop();
  t?.();
};

/** One stretch of a plan's day as read: a chapter, from a verse, to a verse; `part` is which of the
 *  day's parts it belongs to. */
export interface PlanStretch {
  book: number;
  chapter: number;
  from: number;
  to?: number;
  part: number;
}

/** A day's reading being read: its stretches, and what to do as each part is finished. Its utterances'
 *  ids are (stretch + 1) * 1000 + verse, the stretch's announcement being verse 0. */
let plan: { stretches: PlanStretch[]; onPart: (part: number) => void; part: number } | null = null;

/** The whole day's reading handed to iOS at once, so it reads all of it with the screen locked. */
async function speakPlan(bible: string, stretches: PlanStretch[], onPart: (part: number) => void, title: string) {
  pageAt.clear();
  const la = await isLatinBible(bible);
  const items: { id: number; text: string; lang?: string }[] = [];
  for (let i = 0; i < stretches.length; i++) {
    const x = stretches[i];
    const vs = await api.chapter(bible, x.book, x.chapter).catch(() => [] as Verse[]);
    const base = (i + 1) * 1000;
    items.push({ id: base, text: spokenChapter(x.book, x.chapter, x.from) });
    for (const v of vs.filter((v) => v.v >= x.from && (!x.to || v.v <= x.to))) {
      const { spoken, at } = speakable(speechText(v.text));
      pageAt.set(base + v.v, at);
      items.push({ id: base + v.v, text: spoken, lang: langOf(spoken, la) });
    }
  }
  if (items.length <= 1) return ended();
  void checkVoices(items);
  plan = { stretches, onPart, part: stretches[0].part };
  const f = stretches[0];
  set({
    on: true,
    paused: false,
    doc: undefined,
    bible,
    book: f.book,
    chapter: f.chapter,
    verse: f.from,
    at: -1,
    len: 0,
    error: undefined,
  });
  await call("speak", { items, rate: state.speed, title, voice: saved<string | null>("listenVoice", null), stopAt: sleepAt }).catch((e) => {
    plan = null;
    set({ ...IDLE, speed: state.speed, sleep: state.sleep, error: String(e) });
  });
}

/** A book's chapter, paragraph by paragraph from `from`, announced by its name (a devotional by its title and day). */
/** An online devotional's page, from the paragraph tapped on (WebPage.tsx), announced by its name: its
 *  paragraphs as the page sent them, numbered from 1 as a book's are, so the page can mark each and its words as they're read. */
/** The page's paragraphs last read by speakWeb, to start again from where it was at a new speed. */
let webRead: { d: { module: string; title: string; id?: string }; paras: string[] } | null = null;
async function speakWeb(d: { module: string; title: string; id?: string }, paras: string[], from = 1) {
  pageAt.clear();
  webRead = { d, paras };
  const items = paras
    .map((p, i) => {
      const { spoken, at } = speakable(p);
      pageAt.set(i + 1, at);
      return { id: i + 1, text: spoken };
    })
    .filter((x) => x.id >= from && x.text.trim());
  // Nothing to read: on to what follows, if Quiet time is waiting for it.
  if (!items.length) return ended();
  set({
    on: true,
    paused: false,
    doc: { ...d, chapter: "", web: true },
    bible: "",
    book: 0,
    chapter: 0,
    verse: items[0].id,
    at: -1,
    len: 0,
    error: undefined,
  });
  await call("speak", {
    // Announced by name first, as the desktop does ("Our Daily Bread"), when read from the top.
    items: announces(from) ? [{ id: 0, text: d.title }, ...items] : items,
    rate: state.speed,
    title: d.title,
    voice: saved<string | null>("listenVoice", null),
    stopAt: sleepAt,
  }).catch((e) => set({ ...IDLE, speed: state.speed, sleep: state.sleep, error: String(e) }));
}

/** A book's chapter read from paragraph `from`, numbered as the page numbers it (the desktop's numbers,
 *  DocView docParas); from the top, a title paragraph left out is announced instead. */
async function speakDoc(d: { module: string; chapter: string; title: string }, from: number) {
  const html = await docHtml(d.module, d.chapter).catch(() => null);
  const paras = html ? docParas(html, d.chapter) : [];
  const first = paras[0]?.n ?? 1;
  pageAt.clear();
  const items = paras
    .map((p) => {
      // As a book's paragraph is said, and where each spoken character is in its text on the page.
      const { spoken, at } = speakable(plainText(p.html), [], false, listNumbers(p.html));
      pageAt.set(p.n, at);
      return { id: p.n, text: spoken };
    })
    .filter((x) => x.id >= from && x.text.trim());
  // Nothing to read: on to what follows, if Quiet time is waiting for it.
  if (!items.length) return ended();
  set({ on: true, paused: false, doc: d, bible: "", book: 0, chapter: 0, verse: items[0].id, at: -1, len: 0, error: undefined });
  const announce = announcement(d.chapter, isDevotional(d.module) ? d.title : undefined);
  await call("speak", {
    items: announces(from, first) ? [{ id: 0, text: announce }, ...items] : items,
    rate: state.speed,
    title: `${d.title} · ${d.chapter}`,
    voice: saved<string | null>("listenVoice", null),
    stopAt: sleepAt,
  }).catch((e) => set({ ...IDLE, speed: state.speed, sleep: state.sleep, error: String(e) }));
}

let listening = false;
function listen() {
  if (listening) return;
  listening = true;
  // Back from the lock screen after the sleep timer's end: stopped, whatever the page heard meanwhile.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.on && sleepAt !== null && Date.now() >= sleepAt) stop();
  });
  addPluginListener<{ kind: string; id?: number; at?: number; len?: number; t?: number }>("tes-native", "speech", (e) => {
    if (!state.on) return;
    // The phone stopped it at the sleep timer's end.
    if (e.kind === "slept") return stop();
    /** Not to be carried on from: the sleep timer is up, or the end was long ago (heard on waking). */
    const over = () => (sleepAt !== null && Date.now() >= sleepAt) || (e.t !== undefined && Date.now() - e.t > STALE_MS);
    // A day's reading: each stretch in turn, ticking off each part as the next begins, the day at the end.
    if (plan && e.id !== undefined && e.id >= 1000) {
      const x = plan.stretches[Math.floor(e.id / 1000) - 1];
      const v = e.id % 1000;
      if (!x) return;
      if (x.part !== plan.part && e.kind === "start") {
        plan.onPart(plan.part);
        plan.part = x.part;
      }
      if (e.kind === "start") set({ book: x.book, chapter: x.chapter, verse: v || x.from, at: -1, len: 0 });
      else if (e.kind === "word" && v)
        set({ book: x.book, chapter: x.chapter, verse: v, at: pageAt.get(e.id)?.[e.at!] ?? e.at!, len: e.len! });
      else if (e.kind === "end") {
        plan.onPart(plan.part);
        ended();
      }
      if (e.kind !== "paused" && e.kind !== "resumed") return;
    }
    if (e.id === 0) return; // the chapter's announcement
    if (e.kind === "start") set({ verse: e.id!, at: -1, len: 0 });
    else if (e.kind === "word") set({ verse: e.id!, at: pageAt.get(e.id!)?.[e.at!] ?? e.at!, len: e.len! });
    else if (e.kind === "paused") set({ paused: true });
    else if (e.kind === "resumed") set({ paused: false });
    else if (e.kind === "end" && state.doc) {
      // A book goes on to its next chapter; a devotional stops at the end of the day.
      const d = state.doc;
      // A journal entry goes on to the next one in the list, when Settings says so, as on the desktop
      // (speech.tsx); JournalEdit then shows that one.
      if (d.module === "journal" && !then && continueEntry() && state.sleep !== "chapter" && !over()) {
        const all = journal.get();
        for (let k = all.findIndex((x) => x.id === d.id) + 1; k > 0 && k < all.length; k++) {
          const paras = entryParas(all[k].body);
          if (!paras.length) continue;
          const e = all[k];
          setTimeout(() => state.on && speakWeb({ module: "journal", title: entrySpoken(e), id: e.id }, paras), 600);
          return;
        }
      }
      if (then || d.web) return ended();
      if (state.sleep === "chapter" || isDevotional(d.module) || !continueChapter() || over()) return stop();
      bookTitles(d.module).then((t) => {
        const next = t[t.indexOf(d.chapter) + 1];
        if (next) speakDoc({ ...d, chapter: next }, 1);
        else stop();
      });
    } else if (e.kind === "end") {
      // On into the next chapter, unless the sleep timer said to stop at the end of this one.
      // The Bible's own next chapter (Daniel 13 where it has one, the Apocrypha), as swiping and the desktop go.
      if (state.sleep === "chapter" || !continueChapter() || over()) return stop();
      const { bible, book, chapter } = state;
      bibleSizes(bible).then((sizes) => {
        if (!state.on || state.bible !== bible || state.book !== book || state.chapter !== chapter) return;
        const next = stepChapter(book, chapter, 1, sizes.size ? sizes : null);
        if (next) speakFrom(bible, next[0], next[1], 1);
        else stop();
      });
    }
  }).catch(() => {
    listening = false;
  });
}

export interface Voice {
  id: string;
  name: string;
  language: string;
  quality: "premium" | "enhanced" | "default";
}

/** The phone's English voices, best first. */
export const voices = () =>
  call("voices")
    .then((r) => (r as { voices: Voice[] }).voices)
    .catch(() => [] as Voice[]);

/** A sentence in a voice, to hear it before choosing it. */
export const sample = (voice: string | null) =>
  call("speak", {
    items: [{ id: -1, text: "In the beginning was the Word, and the Word was with God, and the Word was God." }],
    rate: state.speed,
    title: t("Sample"),
    voice,
  }).catch(() => {});

export const player = {
  get: () => state,
  play(bible: string, book: number, chapter: number, verse: number, verses?: Verse[]) {
    listen();
    plan = null;
    then = null;
    return speakFrom(bible, book, chapter, verse, verses);
  },
  /** `next`: Quiet time's, for when the day's reading of it ends. */
  playDoc(d: { module: string; chapter: string; title: string }, from = 1, next?: () => void) {
    listen();
    plan = null;
    then = next ?? null;
    return speakDoc(d, from);
  },
  /** An online devotional's paragraphs (WebPage.tsx); `next` as playDoc's. */
  playWeb(d: { module: string; title: string }, paras: string[], next?: () => void) {
    listen();
    plan = null;
    then = next ?? null;
    return speakWeb(d, paras);
  },
  /** A journal entry (JournalEdit.tsx), its title and then each paragraph, as the desktop reads one
   *  (entries.ts entryParas); it stops at the entry's end, as the desktop does unless told otherwise. */
  playJournal(e: { id: string; title: string }, paras: string[]) {
    listen();
    plan = null;
    then = null;
    return speakWeb({ module: "journal", title: e.title, id: e.id }, paras);
  },
  /** A plan's day, all of it, in `bible`; `onPart` as each part is finished; `next` as playDoc's. */
  playPlan(bible: string, stretches: PlanStretch[], onPart: (part: number) => void, title: string, next?: () => void) {
    listen();
    then = next ?? null;
    return speakPlan(bible, stretches, onPart, title);
  },
  pause() {
    set({ paused: true });
    call("speech_pause").catch(() => {});
  },
  resume() {
    set({ paused: false });
    call("speech_resume").catch(() => {});
  },
  stop,
  /** The next speed (spoken.ts LISTEN_SPEEDS); it takes effect from the next verse. */
  faster() {
    const speed = LISTEN_SPEEDS[(LISTEN_SPEEDS.indexOf(state.speed) + 1) % LISTEN_SPEEDS.length] ?? 1;
    save("listenSpeed", speed);
    set({ speed });
    // A day's reading keeps its pace until it's started again; a chapter or a book changes at once.
    if (state.on && !state.paused && !plan)
      if (state.doc?.web) {
        if (webRead) speakWeb(webRead.d, webRead.paras, state.verse);
      } else if (state.doc) speakDoc(state.doc, state.verse);
      else speakFrom(state.bible, state.book, state.chapter, state.verse);
  },
  /** The next sleep timer: off, 15, 30 or 60 minutes, or the end of the chapter. */
  sleeper() {
    const all: Sleep[] = ["off", ...SLEEP_MINUTES.map((m) => String(m) as Sleep), "chapter"];
    const sleep = all[(all.indexOf(state.sleep) + 1) % all.length];
    if (sleepTimer) clearTimeout(sleepTimer);
    const timed = sleep !== "off" && sleep !== "chapter";
    sleepTimer = timed ? setTimeout(stop, +sleep * 60_000) : null;
    sleepAt = timed ? Date.now() + +sleep * 60_000 : null;
    if (state.on) call("speech_sleep", { stopAt: sleepAt }).catch(() => {});
    set({ sleep });
  },
};

function stop() {
  plan = null;
  then = null;
  if (sleepTimer) clearTimeout(sleepTimer);
  sleepTimer = null;
  sleepAt = null;
  set({ ...IDLE, speed: state.speed });
  call("speech_stop").catch(() => {});
}

export function usePlayer() {
  return useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => watchers.delete(f);
    },
    () => state,
  );
}
