// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The phone app's screens. Each is what the phone has saved, the words of its own debug scenes
// (mobile/src/api.ts `scene`) that open something, and then what to press. A label to press is named in
// English: the frame puts the language's own there (phone.ts).

import closing from "../../tools/screenshots/closing-session.json";
import prayer from "../../tools/screenshots/prayer.json";
import { today, ymd } from "../../src/plans";

/** A selector to press, some words to press, something to scroll to, or a selector and what to type there. */
export type Step = string | { words: string } | { show: string } | { type: [string, string] };

export interface PhoneScene {
  /** Kept by the app under these names (mobile/src/api.ts `saved`), over the demo reader's. */
  saved?: Record<string, unknown>;
  words?: string;
  steps?: Step[];
  /** No journal entries. */
  noEntries?: boolean;
  /** Every built-in module on the phone or to download. */
  everyModule?: boolean;
  /** A search finds nothing. */
  noResults?: boolean;
  /** No computer answers on the Wi-Fi. */
  noComputer?: boolean;
}
export interface PhoneScreen {
  id: string;
  name: string;
  scene: PhoneScene;
}

const p = (id: string, name: string, words = "", scene: PhoneScene = {}): PhoneScreen => ({
  id: `phone-${id}`,
  name,
  scene: { words, ...scene },
});
const loc = (book: number, chapter: number, verse = 1) => ({ loc: { book, chapter }, verse });
const DAY = 86_400_000;
/** A day this many days ago, YYYY-MM-DD, by the app's reckoning of today. */
const ago = (days: number) => ymd(new Date(today().getTime() - days * DAY));

/** A plan of the New Testament, five days behind. */
const BEHIND = {
  id: "demo-nt",
  kind: "sequence",
  name: "New Testament in 90 days",
  start: ago(9),
  bible: "kjv",
  weekdaysOnly: false,
  days: Array.from({ length: 21 }, (_, i) => [{ b: 43, c: i + 1 }]),
  done: [0, 1, 2, 3],
  skipped: [],
  shift: 0,
  active: true,
};
/** Quiet time one step at a time, so each part of it opens at once. */
const quiet = (...steps: object[]) => ({
  plans: [
    {
      id: "demo-plan",
      kind: "ppo",
      name: "Psalm, Proverb and one more",
      active: true,
      bible: "kjv",
      start: ago(14),
      nextPsalm: 23,
      nextOther: [43, 3],
      otherFrom: "all",
      shortMonths: "last",
      doneDates: [],
      steps: steps.map((x, i) => ({ id: `s${i + 1}`, ...x })),
    },
  ],
});
const picks = (step: string, what: object) => ({ worshipPicks: { [`demo-plan|${step}`]: { day: ago(0), songs: [], ...what } } });
/** Songs the computer chose for a Worship step. */
const HYMNS = {
  ...quiet({ kind: "worship", songs: 2, style: "worship" }, { kind: "reading" }),
  ...picks("s1", {
    intro: "Two hymns of God’s grace and holiness, to begin the day with Him.",
    songs: [
      { name: "Amazing Grace", artist: "John Newton", why: "It gives thanks for the grace that saves and keeps us." },
      { name: "Holy, Holy, Holy", artist: "Reginald Heber", why: "It praises God, the blessed Trinity." },
    ],
  }),
};
const last = closing.steps.at(-1)!.picked!;
const BEGIN = ".actions .primary";

export const PHONE_GROUPS: { name: string; screens: PhoneScreen[] }[] = [
  {
    name: "Read",
    screens: [
      p("read", "A chapter", "", { saved: loc(43, 3, 16) }),
      p("menu", "The menu", "", { steps: [".menubtn"] }),
      p("menu-synced", "The menu, when syncing", "syncok", { steps: [".menubtn"] }),
      p("menu-trouble", "The menu, when sync isn’t right", "syncred", { steps: [".menubtn"] }),
      p("goto", "Go to a passage", "goto"),
      p("goto-chapter", "Go to a chapter", "goto", { steps: [".books .on"] }),
      p("goto-books", "Go to a book", "goto", { steps: [{ words: "Books" }] }),
      p("goto-saved", "Bookmarks and Recent", "goto,saved"),
      p("bibles", "Choosing a Bible", "", { saved: { layout: "paragraph" }, steps: [{ words: "KJV" }] }),
      p("highlight", "Highlighting", "", { saved: loc(43, 3, 16), steps: [".hlbar"] }),
      p("notes", "Journal entries on a verse", "", { saved: loc(43, 3, 3), steps: [".notebtn"] }),
      p("word", "A word looked up", "word", { saved: { ...loc(43, 3, 16), bible: "kjv+" } }),
      p("compare", "Compare", "compare", { saved: loc(43, 3, 16) }),
      p("compare-edit", "Choosing Bibles to compare", "compare", { saved: loc(43, 3, 16), steps: [{ words: "Edit" }] }),
      p("listen", "Listening", "", { saved: loc(43, 3, 16), steps: [".speak"] }),
      p("book-listen", "A book, listening", "", {
        saved: { doc: { module: "lawrence", chapter: "Conversations: First Conversation" }, docLayout: "paragraph" },
        steps: [".speak"],
      }),
      p("book", "A book", "", { saved: { doc: { module: "lawrence", chapter: "Conversations: First Conversation" } } }),
    ],
  },
  {
    name: "Study",
    screens: [
      p("study", "Commentary", "study", { saved: loc(43, 3, 16) }),
      p("study-picker", "Choosing a commentary", "study,picker", { saved: loc(43, 3, 16) }),
      p("study-xrefs", "Cross-references", "study,xrefs", { saved: loc(43, 3, 16) }),
      p("study-dictionary", "Dictionary", "study,dict", { saved: loc(43, 3) }),
      p("study-none", "A verse with no notes", "study", { saved: loc(8, 1) }),
      p("study-maps", "Maps", "study,maps", { saved: loc(43, 3, 16) }),
      p("study-map", "A map, full screen", "study,maps", { saved: loc(43, 3, 16), steps: [".ringed"] }),
    ],
  },
  {
    name: "Search and words",
    screens: [
      p("search", "Search", "search,q=shepherd"),
      p("search-new", "Search, before a search", "search"),
      p("search-none", "Search, with nothing found", "search,q=shepherd", { noResults: true, noEntries: true }),
      p("words", "Word Study, a Strong’s number", "study=G26"),
      p("words-english", "Word Study, an English word", "study=love"),
      p("dictionary", "The dictionaries", "study=love", { steps: [{ words: "Look up “{q}” in the dictionaries" }] }),
      p("dictionary-pick", "Choosing a dictionary", "study=love", {
        steps: [{ words: "Look up “{q}” in the dictionaries" }, ".sheet .pill"],
      }),
    ],
  },
  {
    name: "Library",
    screens: [
      p("library", "Commentaries", "library,group=commentaries", { everyModule: true }),
      p("library-bibles", "Bibles", "library,group=bibles", { everyModule: true }),
      p("library-dictionaries", "Dictionaries", "library,group=dictionaries", { everyModule: true }),
      p("library-books", "Books", "library,group=books", { everyModule: true }),
      p("library-about", "About a module", "library,group=commentaries", {
        everyModule: true,
        steps: [".infobtn"],
      }),
      p("library-remove", "Removing a module", "library,group=commentaries", { everyModule: true, steps: [".row .danger"] }),
      p("history-card", "KJV History, one Bible", "page=history", {
        everyModule: true,
        saved: { historyView: "after" },
        steps: [".ks-head"],
      }),
      p("history", "KJV History, before 1611", "page=history", { everyModule: true, saved: { historyView: "before" } }),
      p("history-after", "KJV History, after 1611", "page=history", { everyModule: true, saved: { historyView: "after" } }),
    ],
  },
  {
    name: "Journal",
    screens: [
      p("journal", "The journal", "page=journal"),
      p("journal-entry", "An entry", "page=journal,entry=demo-shepherd"),
      p("journal-edit", "Changing an entry", "page=journal,entry=demo-shepherd", { steps: [".jedit .done"] }),
      p("journal-new", "A new entry", "page=journal,newentry"),
      p("journal-empty", "With no entries", "page=journal", { noEntries: true }),
    ],
  },
  {
    name: "Quiet time and prayer",
    screens: [
      p("plans", "Quiet time", "page=plans"),
      p("plans-steps", "Changing the steps", "page=plans", { steps: [{ words: "Edit" }] }),
      p("plans-add", "Adding a step", "page=plans", { steps: [".qsteps-add"] }),
      p("plans-reading", "A Reading step", "page=plans", { steps: ['[data-step="s3"] .qstep-main'] }),
      p("plans-devotional", "A Devotional step", "page=plans", { steps: ['[data-step="s5"] .qstep-main'] }),
      p("plans-worship", "A Worship step", "page=plans", { steps: ['[data-step="s1"] .qstep-main'] }),
      p("plans-closing", "A Closing verse step", "page=plans", { steps: ['[data-step="s6"] .qstep-main'] }),
      p("plans-prayer", "A Prayer step", "page=plans", { steps: ['[data-step="s2"] .qstep-main'] }),
      p("plans-finished", "A plan finished", "page=plans", { saved: { plans: [{ ...BEHIND, done: BEHIND.days.map((_, i) => i) }] } }),
      p("plans-none", "With no plan", "page=plans", { saved: { plans: [] }, steps: [".linkbtn[aria-expanded]"] }),
      p("plans-behind", "Behind on a plan", "page=plans", { saved: { plans: [BEHIND] }, steps: [".card .chip"] }),
      p("plans-delete", "Deleting a plan", "page=plans", { steps: [".secondary.danger"] }),
      p("quiet-reading", "Reading in Quiet time", "page=plans", {
        saved: quiet({ kind: "reading" }, { kind: "prayer" }),
        steps: [BEGIN],
      }),
      p("quiet-worship", "Worship", "page=plans", { saved: HYMNS, steps: [BEGIN] }),
      p("quiet-song", "Worship, a hymn playing", "page=plans", { saved: HYMNS, steps: [BEGIN, { words: "Play songs" }] }),
      p("quiet-closing", "Closing verse", "page=plans", {
        saved: {
          ...quiet({ kind: "closing" }, { kind: "reading" }),
          ...picks("s1", { closing: { b: last.b, c: last.c, v: last.v, v2: last.v2, label: last.label, why: last.why } }),
        },
        steps: [BEGIN],
      }),
      p("quiet-still", "Be still", "page=plans", { saved: quiet({ kind: "still", minutes: 3 }, { kind: "reading" }), steps: [BEGIN] }),
      p("prayer", "Prayer list", "page=prayer", { saved: { prayer } }),
      p("prayer-through", "Praying through the list", "page=prayer", { saved: { prayer }, steps: [".pr-sp + .pr-btn"] }),
      p("prayer-answered", "Answered prayers", "page=prayer", { saved: { prayer }, steps: [".pr-seg button:last-child"] }),
      p("prayer-empty", "Prayer, with nothing on the list", "page=prayer", { saved: { prayer: { cats: [], points: [] } } }),
    ],
  },
  {
    name: "The app",
    screens: [
      p("settings", "Settings", "page=settings", { saved: { reminder: { on: true, time: "06:30" } } }),
      p("settings-voice", "Choosing a voice", "page=settings,voices"),
      p("sync", "Syncing with the computer", "page=settings,syncok"),
      p("sync-trouble", "Sync isn’t working", "page=settings,syncamber"),
      p("sync-again", "Pair again", "page=settings,syncred"),
      p("sync-code", "The pairing code", "page=settings", { steps: ["#sync .primary", { show: "#sync input" }] }),
      p("sync-none", "No computer found", "page=settings", { noComputer: true, steps: ["#sync .primary", { show: "#sync input" }] }),
      p("help", "Help", "page=help"),
    ],
  },
];
export const PHONE_SCREENS = PHONE_GROUPS.flatMap((g) => g.screens);
