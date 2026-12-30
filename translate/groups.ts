// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// "All strings" in groups, by the part of the app that says them, in the order it says them. Worked
// out from the code as the page is built (vite.config.ts), so a new string finds its own place.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface Group {
  name: string;
  keys: string[];
}
type Areas = [name: string, files: string][];

const DESKTOP: Areas = [
  ["Sidebar, windows and messages", "screens Shell App WindowControls closing state ui api"],
  ["Welcome", "Welcome"],
  ["Read", "Read ReadingColumn PassageToolbar ReaderTools BibleNotes find esword docref"],
  ["Study pane", "StudyPane study MapPlaces places ImageViewer"],
  ["Listening", "speech"],
  ["Compare", "Compare variances"],
  ["Search", "Search searching Palette"],
  ["Word study", "WordStudy WordLookup words"],
  ["Books and web pages", "DocReader WebPage"],
  ["Journal", "Journal JournalPickers JournalAsk entries"],
  ["Printing the journal", "JournalPrint journalDoc"],
  ["Quiet time", "QuietTime QuietSteps worship"],
  ["Songs, lyrics and pictures", "ChapterSongs SongsBrowser LyricsPage VisionsViewer"],
  ["Reading plans", "PlansScreen plans"],
  ["Prayer", "PrayerBoard"],
  ["Ask", "Ask"],
  ["Library", "Library modules"],
  ["Settings", "Settings syncStatus biblepref"],
  ["Menu bar window", "TrayWindow"],
  ["Help, About and updates", "Help guides About Update"],
  ["KJV History", "KjvHistory kjvSources"],
];
const PHONE: Areas = [
  ["Menu, Go to and messages", "App Menu More GoTo Picker platform clip"],
  ["Read", "Read DocView WebPage ImageViewer"],
  ["Study", "Study MapsTab WordSheet"],
  ["Listening", "MiniPlayer player"],
  ["Compare", "Compare"],
  ["Search", "Search searching"],
  ["Word study", "WordStudy words"],
  ["Dictionary", "Dictionary"],
  ["Journal", "JournalEdit journal"],
  ["Quiet time", "QuietSteps WorshipPage"],
  ["Reading plans and reminders", "Reminder plans"],
  ["Library", "Library"],
  ["Settings", "Settings"],
  ["Syncing", "SyncSettings phoneSync"],
  ["KJV History", "KjvHistory"],
];

/** Words that this many parts of the app say belong to none of them. */
const MANY = 3;
export const SHARED = "Used all over the app";
export const REST = "Everything else";

/** The strings in their groups. `dirs` are where the code is, the app's own first. */
export function groups(keys: string[], app: "desktop" | "mobile", root: string): Group[] {
  const dirs = app === "desktop" ? ["src"] : ["mobile/src", "src"];
  const code = new Map<string, string>();
  for (const dir of dirs)
    for (const f of readdirSync(join(root, dir))) {
      const name = /^([^.]+)\.tsx?$/.exec(f)?.[1];
      if (name && !code.has(name)) code.set(name, readFileSync(join(root, dir, f), "utf8"));
    }
  const areas = (app === "desktop" ? DESKTOP : PHONE).map(([name, files]) => ({
    name,
    text: files
      .split(" ")
      .map((f) => code.get(f) ?? "")
      .join("\n"),
    found: [] as { key: string; at: number }[],
  }));
  const shared: string[] = [];
  const rest: string[] = [];
  for (const key of keys) {
    // As Prettier writes it: in double quotes, or single ones round a double.
    const written = [JSON.stringify(key), `'${key.replace(/[\\']/g, "\\$&")}'`];
    const said = areas.flatMap((area) => {
      const at = written.map((w) => area.text.indexOf(w)).filter((i) => i >= 0);
      return at.length ? [{ area, at: Math.min(...at) }] : [];
    });
    if (!said.length) rest.push(key);
    else if (said.length >= MANY) shared.push(key);
    else said[0].area.found.push({ key, at: said[0].at });
  }
  return [
    { name: SHARED, keys: shared },
    ...areas.map(({ name, found }) => ({ name, keys: found.sort((a, b) => a.at - b.at).map((x) => x.key) })),
    { name: REST, keys: rest },
  ].filter((g) => g.keys.length);
}
