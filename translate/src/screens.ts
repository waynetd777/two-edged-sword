// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The screens offered, each a scene for the app's own screenshot mode (src/scene.ts), which also
// keeps the app from saving anything. A selector or a text to click names its label in English: the
// frame puts the language's own there (frame.ts).

import askChat from "../../tools/screenshots/ask-chat.json";
import variances from "../../tools/screenshots/asv-variances.json";
import chapterSongs from "../../tools/screenshots/chapter-songs.json";
import closing from "../../tools/screenshots/closing-session.json";
import song from "../../tools/screenshots/lyrics-song.json";
import prayer from "../../tools/screenshots/prayer.json";
import worship from "../../tools/screenshots/worship-session.json";
import type { TrayState } from "../../src/api";

/** A scene of src/scene.ts's, and what the page's own stand-in for Rust (native.ts) makes of it. */
export interface Scene {
  settings: Record<string, unknown>;
  click?: string | string[];
  clickText?: string;
  type?: [string, string];
  entries?: unknown[];
  /** The app as a new user first opens it, with nothing saved. */
  firstStart?: boolean;
  /** No reading plan chosen yet. */
  noPlan?: boolean;
  /** Every built-in module listed, though most have nothing in them here. */
  everyModule?: boolean;
  /** The menu-bar window instead of the main one, showing this. */
  trayState?: TrayState;
  [k: string]: unknown;
}
export interface ScreenDef {
  id: string;
  name: string;
  scene: Scene;
  /** The window's width, when it isn't the main one. */
  width?: number;
}

const base = {
  favBibles: ["kjv", "asv", "ylt"],
  compare: ["kjv", "asv", "ylt"],
  studyTab: "commentary",
  studyW: 400,
  studyPane: false,
  bible: "kjv",
  offerGuide: false,
};
const PSALM = { book: 19, chapter: 23 };
const JOHN = { book: 43, chapter: 3, verse: 16 };
const ROMANS = { book: 45, chapter: 8, verse: 28 };

const s = (id: string, name: string, scene: Partial<Scene> = {}, settings: Record<string, unknown> = {}, width?: number): ScreenDef => ({
  id,
  name,
  scene: { ...scene, settings: { ...base, ...settings } },
  width,
});
const study = (tab: string) => ({ studyPane: true, studyTab: tab });
const MIN = 60_000;
const device = (id: string, name: string, over: object) => ({
  id,
  name,
  paired: -90 * 1440 * MIN,
  seen: -2 * MIN,
  red: false,
  ok: -2 * MIN,
  sent: 3,
  received: 1,
  err: "",
  errAt: 0,
  ...over,
});
const tray: TrayState = {
  today: "Psalm 15 · Proverbs 3 · John 3",
  done: false,
  reading: "Psalm 23",
  reminder: true,
  reminderTime: "06:30",
  plan: "Psalm, Proverb and one more",
  progress: null,
  pct: 0,
  streak: 8,
  best: 8,
  week: 7,
  behind: 1,
};

export const GROUPS: { name: string; screens: ScreenDef[] }[] = [
  {
    name: "Read",
    screens: [
      s("read", "A chapter", { loc: PSALM }),
      s("read-verse", "A verse chosen", { loc: JOHN }),
      s(
        "read-differences",
        "Differences from the KJV",
        { loc: { book: 51, chapter: 1, verse: 14 }, variances, scrollTo: '[data-v="12"]', click: '[data-v="14"] .gut button' },
        { bible: "asv" },
      ),
      s("read-word", "A word looked up", { loc: JOHN, clickText: "loved" }, { bible: "kjv+" }),
      s("read-listen", "Listening", { loc: JOHN, player: { bible: "kjv", book: 43, chapter: 3, verse: 16, count: 36, char: 12 } }),
      s("read-songs", "Songs for the chapter", {
        loc: ROMANS,
        chapterSongs,
        click: ['[aria-label="Songs for this chapter"]', ".popover .btn.primary"],
      }),
      s("read-palette", "Go to or search", {
        loc: PSALM,
        click: "button.field",
        type: ['input[aria-label="Reference, word or command"]', "john 3"],
      }),
      s("compare", "Compare", { screen: "compare", loc: JOHN }),
    ],
  },
  {
    name: "Study pane",
    screens: [
      s("read-study", "Commentary", { loc: { book: 62, chapter: 1 } }, study("commentary")),
      s(
        "study-dictionary",
        "Dictionary",
        { loc: PSALM, pending: { article: { module: "easton", topic: "Shepherd" } } },
        study("dictionary"),
      ),
      s("study-notes", "Notes", { loc: PSALM }, study("notes")),
      s("study-maps", "Maps", { loc: JOHN }, study("maps")),
      s("study-ask", "Ask, with an answer", { loc: ROMANS, chat: askChat, scrollTop: true }, study("ask")),
      s("study-ask-new", "Ask, before a question", { loc: ROMANS }, study("ask")),
      s("study-about", "About this Bible", { loc: PSALM }, study("about")),
    ],
  },
  {
    name: "Search and words",
    screens: [
      s("search", "Search", { search: "shepherd" }, {}, 1320),
      s("word", "Word Study, a Strong’s number", { word: "G26" }),
      s("word-english", "Word Study, an English word", { word: "love" }),
    ],
  },
  {
    name: "Books and library",
    screens: [
      s("book", "A book", { doc: { module: "lawrence", title: "Conversations: First Conversation" }, selectPara: 2 }),
      s("devotional", "A devotional", { doc: { module: "sme", title: "January 2", kind: "devotional" } }),
      s("library", "Library", { screen: "library", everyModule: true }),
      s("history", "KJV History, before 1611", { screen: "history", everyModule: true }, { historyView: "before" }),
      s("history-after", "KJV History, after 1611", { screen: "history", everyModule: true }, { historyView: "after" }),
    ],
  },
  {
    name: "Journal",
    screens: [
      s("journal", "An entry", { screen: "journal", journal: "demo-shepherd" }),
      s("journal-empty", "With no entries", { screen: "journal", entries: [] }),
      s("journal-ask", "Ask about an entry", { screen: "journal", journal: "demo-shepherd", click: "[role=toolbar] > button:last-child" }),
      s("journal-print", "Print", { screen: "journal", journal: "demo-romans-8", click: '[aria-label="Print"]' }),
    ],
  },
  {
    name: "Quiet time and prayer",
    screens: [
      s("plans", "Quiet time", { screen: "plans", prayer }),
      s("plans-none", "Quiet time, with no plan", { screen: "plans", noPlan: true }),
      s("plans-choose", "Choosing a plan", { screen: "plans", noPlan: true, clickText: "Choose a plan…" }),
      s("plans-make", "Making a plan", { screen: "plans", noPlan: true, clickText: "Make a plan…" }),
      s("worship", "Worship", { loc: { book: 19, chapter: 59 }, session: worship }),
      s("closing", "Closing verse", { loc: { book: 19, chapter: 59 }, session: closing }),
      s("lyrics", "Lyrics", { song: { ...song, art: undefined } }, { songVerseBible: "kjv" }),
      s("prayer", "Prayer list", { screen: "prayer", prayer }),
      s("prayer-through", "Praying through the list", { screen: "prayer", prayer, click: ".pr-sp + .pr-btn" }),
      s("prayer-answered", "Answered prayers", { screen: "prayer", prayer, click: ".pr-seg button:last-child" }),
      s("prayer-empty", "Prayer, with nothing on the list", { screen: "prayer" }),
    ],
  },
  {
    name: "The app",
    screens: [
      s("settings", "Settings", {
        screen: "settings",
        syncDevices: [device("p1", "iPhone", {}), device("p2", "iPad", { ok: -3 * 1440 * MIN, err: "timed out", errAt: -60 * MIN })],
      }),
      s("welcome", "Welcome", { firstStart: true }, { offerGuide: true }),
      s("help", "Help", { loc: PSALM, help: true }),
      s("update", "An update", {
        loc: PSALM,
        update: { offer: { name: "Two-edged Sword", version: "2.0.0", current: "1.0.0", notes: null, date: null } },
      }),
      s("update-progress", "An update downloading", {
        loc: PSALM,
        update: {
          offer: { name: "Two-edged Sword", version: "2.0.0", current: "1.0.0" },
          progress: { stage: "downloading", got: 41e6, total: 98e6 },
        },
      }),
      s("tray", "Menu-bar window", { trayState: tray }, {}, 480),
      s("tray-done", "Menu-bar window, reading done", { trayState: { ...tray, done: true, behind: 0 } }, {}, 480),
    ],
  },
];
export const SCREENS = GROUPS.flatMap((g) => g.screens);
