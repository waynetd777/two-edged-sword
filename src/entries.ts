// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Journal entries as both apps make, link, search and keep them (CLAUDE.md, Four places): a new entry,
// its id and times, a link added, the words a search looks through, and what's saved. Each app keeps
// the journal where it keeps it; and how both show them: the words, the dates, the list's months and
// preview, the tags to filter by and to offer, and where a link goes. Node-testable (tools/entries_test.ts).

import { parseRef, type Ref } from "./bible.ts";
import { docModule, parseDocLabel } from "./docref.ts";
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

// ---------- how both apps show them ----------

/** The journal's words, the same in both apps. */
export const JOURNAL_TEXT = {
  title: "Title",
  write: "Write here…",
  untitled: "Untitled",
  filter: "Filter entries, tags or verses",
  filterLabel: "Filter entries",
  noMatch: "Nothing matches.",
  linked: "Linked to",
  notLinked: "No verses linked",
  unlink: (link: string) => `Unlink ${link}`,
  removeTag: "Remove tag",
  allTags: "All",
  words: (n: number) => `${n} word${n === 1 ? "" : "s"}`,
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const p2 = (n: number) => String(n).padStart(2, "0");

// The dates are put together here rather than by the system, which words them a little differently
// from one device to the next ("Tuesday, 6 October" on some): the same entry reads the same everywhere.

/** An entry's date in a list, under its month's heading: "Sat 12 Dec". */
export const entryListDate = (created: string) => {
  const d = new Date(created);
  return isNaN(d.getTime()) ? created.slice(0, 10) : `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
};

/** An entry's date where there's no month over it (a search's results): "12 December 2026". */
export const entryDate = (created: string) => {
  const d = new Date(created);
  return isNaN(d.getTime()) ? created.slice(0, 10) : `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** The month an entry is listed under: "December 2026". */
export const entryMonth = (created: string) => {
  const d = new Date(created);
  return isNaN(d.getTime()) ? created.slice(0, 7) : `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/** An open entry's date: "Monday 6 October 2026 · 07:30". */
export const entryLongDate = (created: string) => {
  const d = new Date(created);
  if (isNaN(d.getTime())) return created;
  return `${DAYS[d.getDay()]} ${entryDate(created)} · ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};

/** Entries as a list shows them, in the order given, each run of a month under its heading. */
export function byMonth<E extends { created: string }>(entries: E[]): { month: string; entries: E[] }[] {
  const out: { month: string; entries: E[] }[] = [];
  for (const e of entries) {
    const month = entryMonth(e.created);
    const last = out[out.length - 1];
    if (last?.month === month) last.entries.push(e);
    else out.push({ month, entries: [e] });
  }
  return out;
}

/** The first words of an entry in a list, without its Markdown (`plain`: the text already worked out). */
export const entryPreview = (e: { body: string }, plain: string = mdPlain(e.body)) => plain.slice(0, 180);

/** How many words an entry's text has. */
export const entryWords = (body: string) => mdPlain(body).split(/\s+/).filter(Boolean).length;

/** How often each tag is used. */
export function tagCounts(entries: { tags: string[] }[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of entries) for (const t of e.tags) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
}

/** The tags a list is filtered by, most used first. */
export const tagsByUse = (counts: Map<string, number>) =>
  [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b));

/** What's typed as a tag, as tags are kept: no #, lower case, hyphens for spaces. */
export const tagOf = (q: string) => q.trim().replace(/^#/, "").toLowerCase().replace(/\s+/g, "-");

export type TagOption<C = string> = { tag: string; name?: string; colour?: C; add?: boolean };
/** Tags to offer for what has been typed: the highlight themes first, then the journal's own tags,
 *  most used first, leaving out those the entry has; and a new tag when nothing matches exactly. */
export function tagOptions<C = string>(
  q: string,
  themes: { tag: string; name: string; colour: C }[],
  counts: Map<string, number>,
  has: string[],
): TagOption<C>[] {
  const x = tagOf(q);
  const fits = (t: string, name = "") => !x || t.includes(x) || name.toLowerCase().includes(x.replace(/-/g, " "));
  const themed = themes
    .filter((t) => !has.includes(t.tag) && fits(t.tag, t.name))
    .map((t) => ({ tag: t.tag, name: t.name, colour: t.colour }));
  const own = [...counts.entries()]
    .filter(([t]) => !has.includes(t) && !themes.some((h) => h.tag === t) && fits(t))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => ({ tag }));
  const all: TagOption<C>[] = [...themed, ...own].slice(0, 12);
  if (x && !all.some((o) => o.tag === x) && !has.includes(x)) all.push({ tag: x, add: true });
  return all;
}

/** Where one of an entry's links goes: a passage of the Bible, or a book's chapter (at a paragraph,
 *  when it names one) among the modules there are; null when it's neither, or the book isn't here. */
export function linkTarget<M extends { id: string; kind: string; title: string }>(
  label: string,
  modules: M[],
): { ref: Ref } | { doc: { module: M; chapter: string; para?: number } } | null {
  const ref = parseRef(label);
  if (ref) return { ref };
  const d = parseDocLabel(label);
  const module = d && docModule(d, modules);
  return d && module ? { doc: { module, chapter: d.chapter, para: d.from } } : null;
}
