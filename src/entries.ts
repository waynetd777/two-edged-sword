// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Journal entries as both apps make, link, search and keep them (CLAUDE.md, Four places): a new entry,
// its id and times, a link added, the words a search looks through, and what's saved. Each app keeps
// the journal where it keeps it. Node-testable (tools/entries_test.ts).

import { speechBlocks } from "./dom.ts";
import { mdPlain, mdToHtml } from "./md.ts";
import type { Entry } from "./sync.ts";

/** An id, as every app makes them: the time and five random letters. */
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Local time to the minute, as entries keep it: "2026-09-23T07:02". */
export function nowLocal(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** What a new entry starts with: the passages it's on, and perhaps a title, text and tags. */
export interface EntryStart {
  verses?: string[];
  title?: string;
  body?: string;
  tags?: string[];
}

/** A new entry, not yet kept (see `toKeep`). */
export function newEntry(start: EntryStart = {}, now = nowLocal()): Entry {
  return {
    id: uid(),
    title: start.title ?? "",
    created: now,
    updated: now,
    verses: start.verses ?? [],
    tags: start.tags ?? [],
    body: start.body ?? "",
  };
}

/** A list of links (or tags) with one more, unless it's there already. */
export const withLink = (list: string[], label: string) => (list.includes(label) ? list : [...list, label]);

/** The words a journal search looks through: the title, the tags (as #tag), the links and the text
 *  without its Markdown, lower case. */
export const entryHay = (e: Entry) =>
  (e.title + " " + e.tags.map((t) => "#" + t).join(" ") + " " + e.verses.join(" ") + " " + mdPlain(e.body)).toLowerCase();

/** Whether an entry matches what's typed in a journal search (anything, when it's blank). */
export function entryMatches(e: Entry, q: string, hay = entryHay) {
  const f = q.trim().toLowerCase();
  return !f || hay(e).includes(f);
}

/** An entry as it's saved, or null when nothing is written in it yet (no title, no text): its title
 *  trimmed, "Untitled" when it has none. */
export function toKeep(e: Entry): Entry | null {
  if (!e.title.trim() && !e.body.trim()) return null;
  return { ...e, title: e.title.trim() || "Untitled" };
}

/** An entry's paragraphs as Listen reads them, in plain text: its blocks as the page shows them
 *  (dom.ts speechBlocks), after its title. Desktop (speech.tsx) and phone (player.ts) alike. */
export function entryParas(body: string): string[] {
  const d = document.createElement("div");
  d.innerHTML = mdToHtml(body);
  return speechBlocks(d).map((b) => b.textContent || "");
}

/** What an entry is announced as when it's read aloud. */
export const entrySpoken = (e: { title: string }) => e.title || "Untitled entry";
