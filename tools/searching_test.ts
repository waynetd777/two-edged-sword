// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of search as the desktop and the phone both do it (src/searching.ts), run with Node:
// node --experimental-strip-types tools/searching_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bibleCount,
  commentRef,
  countLabel,
  DEFAULT_MODE,
  firstShown,
  journalMatches,
  journalSnippet,
  matchPara,
  moreShown,
  resultsHeading,
  SEARCH_MODES,
  SEARCH_RANGES,
  searchDocs,
  searchRange,
  searchTerms,
  searchTotals,
  termsRe,
  textMatches,
  type SearchResults,
} from "../src/searching.ts";

test("the modes and ranges offered", () => {
  assert.equal(SEARCH_MODES[0].id, DEFAULT_MODE);
  assert.deepEqual(
    SEARCH_RANGES.map((r) => r.name),
    ["Whole Bible", "Old Testament", "New Testament", "Apocrypha", "Wisdom", "Prophets", "Gospels", "Letters"],
  );
  assert.equal(searchRange("NT").name, "New Testament");
  assert.equal(searchRange("Gospels").from, 40);
  assert.equal(searchRange("nowhere").name, "Whole Bible");
  assert.equal(searchRange(undefined).to, 78);
});

test("a phrase is one term with single spaces; otherwise each word", () => {
  assert.deepEqual(searchTerms("  born   again ", "phrase"), ["born again"]);
  assert.deepEqual(searchTerms("  born   again ", "all"), ["born", "again"]);
  assert.deepEqual(searchTerms("   ", "any"), []);
});

test("whole words: an apostrophe is part of a word", () => {
  assert.equal(termsRe([""], true), null);
  assert.ok(termsRe(["light"], true)!.test("the light shineth"));
  assert.ok(!termsRe(["light"], true)!.test("my delight"));
  assert.ok(termsRe(["light"], false)!.test("my delight"));
  assert.ok(!termsRe(["God"], true)!.test("God's word"));
  assert.ok(termsRe(["a.b"], false)!.test("A.B") && !termsRe(["a.b"], false)!.test("axb"));
});

test("all, any and the phrase", () => {
  const t = "In the beginning\n  was the Word";
  assert.ok(textMatches(t, searchTerms("word beginning", "all"), "all", true));
  assert.ok(!textMatches(t, searchTerms("word ending", "all"), "all", true));
  assert.ok(textMatches(t, searchTerms("word ending", "any"), "any", true));
  assert.ok(textMatches(t, searchTerms("beginning was", "phrase"), "phrase", true));
  assert.ok(!textMatches(t, searchTerms("was beginning", "phrase"), "phrase", true));
  assert.ok(!textMatches(t, [], "all", true));
});

test("the journal is searched by title and text without its Markdown", () => {
  const es = [
    { id: "a", title: "Morning", body: "**Strong** words on hope" },
    { id: "b", title: "Evening hope", body: "Quiet" },
    { id: "c", title: "Other", body: "Nothing here" },
  ];
  const ids = (q: string, mode: "phrase" | "all" | "any", whole = true) => journalMatches(es, q, mode, whole).map((e) => e.id);
  assert.deepEqual(ids("hope", "phrase"), ["a", "b"]);
  assert.deepEqual(ids("strong words", "phrase"), ["a"]);
  assert.deepEqual(ids("hope quiet", "all"), ["b"]);
  assert.deepEqual(ids("quiet nothing", "any"), ["b", "c"]);
  assert.deepEqual(ids("noth", "phrase"), []);
  assert.deepEqual(ids("noth", "phrase", false), ["c"]);
  assert.deepEqual(ids("  ", "all"), []);
  assert.equal(journalSnippet("**Strong** words"), "Strong words");
  assert.equal(journalSnippet("abcdef", 3), "abc…");
});

test("a book's result opens at the first paragraph with a word in it", () => {
  const paras = ["Chapter 1", "Of light and\n darkness", "More light"];
  assert.equal(matchPara(paras, ["light"], true), 1);
  assert.equal(matchPara(paras, ["and darkness"], true), 1);
  assert.equal(matchPara(paras, ["more", "absent"], true), 2);
  assert.equal(matchPara(paras, ["absent"], true), -1);
  assert.equal(matchPara(paras, [], true), -1);
});

const m = <T>(module: string, count: number, hits: T[]) => ({ module, title: module, abbrev: module, count, hits });
const res: SearchResults = {
  bible: m("kjv", 3, []),
  commentaries: [m("c1", 2, []), m("c2", 5, [])],
  dictionaries: [m("d1", 4, [])],
  books: [m("b1", 1, [])],
  devotionals: [m("v1", 2, [])],
  strongs: false,
};

test("totals, and books with devotionals", () => {
  assert.deepEqual(searchTotals(res, 6), { all: 23, bible: 3, commentary: 7, dictionary: 4, book: 3, journal: 6 });
  assert.equal(searchTotals(null, 0).all, 0);
  assert.equal(searchTotals({ ...res, devotionals: undefined }, 0).book, 1);
  assert.deepEqual(
    searchDocs(res).map((d) => [d.module, d.doc]),
    [
      ["b1", "reference"],
      ["v1", "devotional"],
    ],
  );
  assert.deepEqual(searchDocs(null), []);
});

test("a commentary's passage ends only in the chapter it begins in", () => {
  const h = { book: 43, chapterBegin: 3, verseBegin: 16, chapterEnd: 3, verseEnd: 18, snippet: "" };
  assert.deepEqual(commentRef(h), { book: 43, chapter: 3, verse: 16, to: 18 });
  assert.equal(commentRef({ ...h, verseEnd: 16 }).to, undefined);
  assert.equal(commentRef({ ...h, chapterEnd: 4, verseEnd: 2 }).to, undefined);
});

test("the wording of counts", () => {
  assert.equal(countLabel("bible", 1), "1 verse");
  assert.equal(countLabel("journal", 2), "2 entries");
  assert.equal(countLabel("commentary", 1), "1 passage");
  assert.equal(resultsHeading(1, "grace"), "1 result for “grace”");
  assert.equal(resultsHeading(0, "grace"), "0 results for “grace”");
  assert.equal(bibleCount(3, 3), "3 verses");
  assert.equal(bibleCount(500, 800), "800 verses, first 500 shown");
  assert.equal(firstShown(5, 5), "");
  assert.equal(firstShown(5, 9), "First 5 of 9 shown.");
  assert.equal(firstShown(5, 9, true), "First 5 of 9 shown. Narrow the range to see others.");
  assert.equal(moreShown(5, 9), "+4 more");
  assert.equal(moreShown(5, 5), "");
});
