// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Search as the desktop and the phone both do it: what's asked and what comes back (search.rs), the
// ways of matching and the ranges offered, the words marked in a result, the journal's matches, and
// the wording of the counts. Each app lays the results out its own way. Node-testable
// (tools/searching_test.ts).

import { createElement, Fragment, type ReactNode } from "react";
import { SECTIONS, type Ref } from "./bible.ts";
import { mdPlain } from "./md.ts";

export type SearchMode = "phrase" | "all" | "any";

export interface SearchQuery {
  text: string;
  mode: SearchMode;
  wholeWords: boolean;
  bible: string;
  bookFrom: number;
  bookTo: number;
  strongsBible?: string | null;
}
export interface VerseMatch {
  book: number;
  chapter: number;
  verse: number;
  text: string;
}
export interface CommentMatch {
  book: number;
  chapterBegin: number;
  verseBegin: number;
  chapterEnd: number;
  verseEnd: number;
  snippet: string;
}
/** A chapter of a book (or a devotional's day) with a match, and the text round it. */
export interface BookMatch {
  title: string;
  snippet: string;
}
export interface ModuleMatches<T> {
  module: string;
  title: string;
  abbrev: string;
  count: number;
  hits: T[];
}
export interface SearchResults {
  bible: ModuleMatches<VerseMatch>;
  commentaries: ModuleMatches<CommentMatch>[];
  dictionaries: ModuleMatches<string>[];
  books: ModuleMatches<BookMatch>[];
  devotionals?: ModuleMatches<BookMatch>[];
  /** The search was for a Strong's number. */
  strongs: boolean;
}

/** The ways of matching, in the order offered; `short` is for a chip with little room. */
export const SEARCH_MODES: { id: SearchMode; name: string; short: string }[] = [
  { id: "phrase", name: "Exact phrase", short: "Phrase" },
  { id: "all", name: "All of the words", short: "All words" },
  { id: "any", name: "Any of the words", short: "Any word" },
];
export const DEFAULT_MODE: SearchMode = "phrase";
export const WHOLE_WORDS = "Whole words only";
export const DEFAULT_WHOLE = true;

export interface SearchRange {
  name: string;
  /** The name on a chip, where it's shorter. */
  short?: string;
  from: number;
  to: number;
}
/** The parts of the Bible a search can be kept to. The whole Bible takes in a Bible's Apocrypha
 *  (67–78) too; they are also a range of their own. */
export const SEARCH_RANGES: SearchRange[] = [
  { name: "Whole Bible", from: 1, to: 78 },
  { name: "Old Testament", short: "OT", from: 1, to: 39 },
  { name: "New Testament", short: "NT", from: 40, to: 66 },
  { name: "Apocrypha", from: 67, to: 78 },
  ...SECTIONS.filter((s) => ["Gospels", "Letters", "Prophets", "Wisdom"].includes(s.name)),
];
/** A range by its name (or its short one, as the desktop once kept it); the whole Bible otherwise. */
export const searchRange = (name: string | undefined) => SEARCH_RANGES.find((r) => r.name === name || r.short === name) ?? SEARCH_RANGES[0];

/** The Strong's number given as an example, everywhere one is. */
export const STRONGS_EXAMPLE = "G26";
export const SEARCH_HINT = `Words, a phrase, or a Strong's number like ${STRONGS_EXAMPLE}`;
export const SEARCH_EMPTY = "Search the Bible, every commentary, dictionary and book in your library, and your journal.";

export type SearchScope = "all" | "bible" | "commentary" | "dictionary" | "book" | "journal";
/** Where results are shown from, in the order offered. */
export const SEARCH_SCOPES: { id: SearchScope; name: string }[] = [
  { id: "all", name: "Everything" },
  { id: "bible", name: "Bible" },
  { id: "commentary", name: "Commentaries" },
  { id: "dictionary", name: "Dictionaries" },
  { id: "book", name: "Books" },
  { id: "journal", name: "Journal" },
];

/** What was typed as the terms to find: the phrase as one (its spaces single), or each word. */
export function searchTerms(text: string, mode: SearchMode): string[] {
  const t = text.trim();
  if (!t) return [];
  return mode === "phrase" ? [t.replace(/\s+/g, " ")] : t.split(/\s+/);
}

/** Finds any of `terms`, ignoring case; with `whole`, only as whole words ("light", not "delight";
 *  an apostrophe is part of a word, as in search.rs, so "God" isn't "God's"). */
export function termsRe(terms: string[], whole = false, flags = "giu"): RegExp | null {
  const ts = terms.filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!ts.length) return null;
  return new RegExp(whole ? `(?<![\\p{L}\\p{N}'])(${ts.join("|")})(?![\\p{L}\\p{N}'])` : `(${ts.join("|")})`, flags);
}

/** Text with every search term marked. */
export function mark(text: string, terms: string[], whole = false): ReactNode {
  const re = termsRe(terms, whole);
  if (!re) return text;
  return text.split(re).map((p, i) => createElement(i % 2 ? "mark" : Fragment, { key: i }, p));
}

/** Whether some text matches: every term for "all" (and a phrase, which is one term), any for "any". */
export function textMatches(text: string, terms: string[], mode: SearchMode, whole: boolean): boolean {
  const res = terms.filter(Boolean).map((t) => termsRe([t], whole, "iu")!);
  if (!res.length) return false;
  const hay = text.replace(/\s+/g, " ");
  return mode === "any" ? res.some((r) => r.test(hay)) : res.every((r) => r.test(hay));
}

/** The journal entries a search finds: by their title and their text without its Markdown. */
export function journalMatches<E extends { title: string; body: string }>(
  entries: E[],
  text: string,
  mode: SearchMode,
  whole: boolean,
): E[] {
  const terms = searchTerms(text, mode);
  if (!terms.length) return [];
  return entries.filter((e) => textMatches(e.title + " " + mdPlain(e.body), terms, mode, whole));
}

/** The start of an entry's text as a result shows it, without its Markdown. */
export function journalSnippet(body: string, max = 200): string {
  const p = mdPlain(body);
  return p.length > max ? p.slice(0, max) + "…" : p;
}

/** The first of a chapter's paragraphs (as plain text) with one of the terms in it, counted from 0;
 *  -1 when none has. A book's result opens there. */
export function matchPara(paras: string[], terms: string[], whole: boolean): number {
  const re = termsRe(terms, whole, "iu");
  return re ? paras.findIndex((p) => re.test(p.replace(/\s+/g, " "))) : -1;
}

/** Books and devotionals together, each marked with what it is. */
export function searchDocs(res: SearchResults | null): (ModuleMatches<BookMatch> & { doc: "reference" | "devotional" })[] {
  if (!res) return [];
  return [
    ...(res.books ?? []).map((m) => ({ ...m, doc: "reference" as const })),
    ...(res.devotionals ?? []).map((m) => ({ ...m, doc: "devotional" as const })),
  ];
}

/** How many results each scope has. */
export function searchTotals(res: SearchResults | null, journal: number): Record<SearchScope, number> {
  const sum = (ms: { count: number }[] | undefined) => (ms ?? []).reduce((n, m) => n + m.count, 0);
  const t = {
    bible: res?.bible.count ?? 0,
    commentary: sum(res?.commentaries),
    dictionary: sum(res?.dictionaries),
    book: sum(res?.books) + sum(res?.devotionals),
    journal,
  };
  return { all: t.bible + t.commentary + t.dictionary + t.book + t.journal, ...t };
}

/** The passage a commentary's note is on: its last verse too when it ends in the chapter it begins in. */
export function commentRef(h: CommentMatch): Ref {
  return {
    book: h.book,
    chapter: h.chapterBegin,
    verse: h.verseBegin,
    to: h.chapterEnd === h.chapterBegin && h.verseEnd !== h.verseBegin ? h.verseEnd : undefined,
  };
}

const UNITS: Record<Exclude<SearchScope, "all">, [string, string]> = {
  bible: ["verse", "verses"],
  commentary: ["passage", "passages"],
  dictionary: ["article", "articles"],
  book: ["chapter", "chapters"],
  journal: ["entry", "entries"],
};
/** "12 verses", "1 entry". */
export const countLabel = (scope: Exclude<SearchScope, "all">, n: number) => `${n.toLocaleString()} ${UNITS[scope][n === 1 ? 0 : 1]}`;

/** "1,204 results for “grace”". */
export const resultsHeading = (total: number, text: string) => `${total.toLocaleString()} result${total === 1 ? "" : "s"} for “${text}”`;

/** The Bible's count, saying so when only the first of them are shown. */
export const bibleCount = (shown: number, count: number) => countLabel("bible", count) + (count > shown ? `, first ${shown} shown` : "");

/** Said under a list that is cut short ("" when it isn't); `narrow` where a smaller range would show the rest. */
export const firstShown = (shown: number, count: number, narrow = false) =>
  count > shown ? `First ${shown} of ${count} shown.${narrow ? " Narrow the range to see others." : ""}` : "";

/** "+12 more" after the topics shown, "" when they all are. */
export const moreShown = (shown: number, count: number) => (count > shown ? `+${count - shown} more` : "");
