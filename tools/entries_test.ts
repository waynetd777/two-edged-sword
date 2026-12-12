// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of journal entries as both apps make and keep them (src/entries.ts), run with Node:
// node --experimental-strip-types tools/entries_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  byMonth,
  entryDate,
  entryListDate,
  entryLongDate,
  entryMatches,
  entryMonth,
  entryPreview,
  entryWords,
  JOURNAL_TEXT,
  linkTarget,
  newEntry,
  nowLocal,
  tagCounts,
  tagOf,
  tagOptions,
  tagsByUse,
  toKeep,
  uid,
  withLink,
} from "../src/entries.ts";
import { mdFormat, mdToHtml } from "../src/md.ts";

test("ids and times as entries keep them", () => {
  assert.match(uid(), /^[0-9a-z]{12,}$/);
  assert.notEqual(uid(), uid());
  assert.equal(nowLocal(new Date(2026, 8, 3, 7, 2)), "2026-09-03T07:02");
});

test("a new entry starts with what it's given", () => {
  const e = newEntry({ verses: ["John 3:16"], title: "A title" }, "2026-01-01T00:00");
  assert.deepEqual({ ...e, id: "" }, { id: "", title: "A title", created: "2026-01-01T00:00", updated: "2026-01-01T00:00", verses: ["John 3:16"], tags: [], body: "" });
  assert.deepEqual(newEntry().verses, []);
});

test("a link is added once", () => {
  assert.deepEqual(withLink(["John 3:16"], "John 3:17"), ["John 3:16", "John 3:17"]);
  assert.deepEqual(withLink(["John 3:16"], "John 3:16"), ["John 3:16"]);
});

test("search looks through the title, #tags, links and the text without its Markdown", () => {
  const e = { ...newEntry({ verses: ["John 3:16"], title: "Morning", tags: ["hope"], body: "**Strong** words" }) };
  for (const q of ["", "  ", "morning", "#hope", "john 3", "strong words", " STRONG "]) assert.ok(entryMatches(e, q), q);
  assert.ok(!entryMatches(e, "**strong**"));
  assert.ok(!entryMatches(e, "evening"));
});

test("what's kept: nothing until something is written, a missing title is Untitled", () => {
  assert.equal(toKeep(newEntry({ title: "  " })), null);
  assert.equal(toKeep(newEntry({ body: "Text" }))?.title, "Untitled");
  assert.equal(toKeep(newEntry({ title: " A title " }))?.title, "A title");
});

test("dates as both apps show them", () => {
  assert.equal(entryListDate("2026-12-12T07:02"), "Sat 12 Dec");
  assert.equal(entryMonth("2026-12-12T07:02"), "December 2026");
  assert.equal(entryLongDate("2026-10-06T07:30"), "Tuesday 6 October 2026 · 07:30");
  assert.equal(entryDate("2026-09-23T07:02"), "23 September 2026");
  // A date that can't be read is shown as it's written, not as "Invalid Date".
  assert.equal(entryListDate("not a date"), "not a date");
  assert.equal(entryLongDate("not a date"), "not a date");
});

test("a list's entries under their months, in the order given", () => {
  const e = (id: string, created: string) => ({ id, created });
  const got = byMonth([e("a", "2026-12-12T07:00"), e("b", "2026-12-01T07:00"), e("c", "2026-11-30T07:00"), e("d", "2025-12-25T07:00")]);
  assert.deepEqual(
    got.map((g) => [g.month, g.entries.map((x) => x.id).join("")]),
    [
      ["December 2026", "ab"],
      ["November 2026", "c"],
      ["December 2025", "d"],
    ],
  );
  assert.deepEqual(byMonth([]), []);
});

test("a list's preview and an entry's word count leave the Markdown out", () => {
  assert.equal(entryPreview({ body: "**Strong** words\n\n- and a list" }).startsWith("Strong words"), true);
  assert.equal(entryPreview({ body: "word ".repeat(100) }).length, 180);
  assert.equal(entryWords("**Strong** words, and *three* more"), 5);
  assert.equal(entryWords("  "), 0);
  assert.equal(JOURNAL_TEXT.words(1), "1 word");
  assert.equal(JOURNAL_TEXT.words(2), "2 words");
});

test("tags: counted, listed most used first, and offered for what's typed", () => {
  const es = [{ tags: ["hope", "prayer"] }, { tags: ["prayer"] }, { tags: ["faith"] }, { tags: [] }];
  const counts = tagCounts(es);
  assert.deepEqual([...counts], [["hope", 1], ["prayer", 2], ["faith", 1]]);
  assert.deepEqual(tagsByUse(counts), ["prayer", "faith", "hope"]);
  assert.equal(tagOf(" #Quiet  Time "), "quiet-time");
  // Nothing typed: every tag the entry doesn't have, most used first.
  assert.deepEqual(tagOptions("", [], counts, ["hope"]), [{ tag: "prayer" }, { tag: "faith" }]);
  // Part of a tag finds it, and what's typed is offered as a new tag unless it's one already.
  assert.deepEqual(tagOptions("pra", [], counts, []), [{ tag: "prayer" }, { tag: "pra", add: true }]);
  assert.deepEqual(tagOptions("#Prayer", [], counts, []), [{ tag: "prayer" }]);
  assert.deepEqual(tagOptions("hope", [], counts, ["hope"]), []);
  // A highlight theme comes first, found by its name too.
  const themes = [{ tag: "gods-promises", name: "God's promises", colour: "yellow" }];
  assert.deepEqual(tagOptions("promises", themes, counts, [])[0], { tag: "gods-promises", name: "God's promises", colour: "yellow" });
});

test("a link goes to a passage, or to a book's chapter at its paragraph", () => {
  const modules = [
    { id: "larkin", kind: "reference", title: "Dispensational Truth (Clarence Larkin)" },
    { id: "kjv", kind: "bible", title: "King James Version" },
  ];
  const v = linkTarget("John 3:16", modules);
  assert.ok(v && "ref" in v && v.ref.chapter === 3 && v.ref.verse === 16);
  assert.deepEqual(linkTarget("Dispensational Truth (Clarence Larkin) › The Jews ¶4–6", modules), {
    doc: { module: modules[0], chapter: "The Jews", para: 4 },
  });
  assert.deepEqual(linkTarget("Dispensational Truth (Clarence Larkin) › The Jews", modules), {
    doc: { module: modules[0], chapter: "The Jews", para: undefined },
  });
  // A book that isn't here, a Bible's title, or words that are neither: nowhere to go.
  assert.equal(linkTarget("Another Book › Chapter 1 ¶2", modules), null);
  assert.equal(linkTarget("King James Version › Genesis", modules), null);
  assert.equal(linkTarget("somewhere", modules), null);
});

test("a formatting button marks what's chosen as Markdown, and takes the marks off again", () => {
  const t = "Some plain words";
  // Bold and italic go round the words chosen, the spaces at their ends left outside.
  const b = mdFormat(t, 4, 11, "bold");
  assert.deepEqual(b, { text: "Some **plain** words", from: 7, to: 12 });
  assert.equal(mdToHtml(b.text, false), "<p>Some <b>plain</b> words</p>");
  assert.deepEqual(mdFormat(b.text, b.from, b.to, "bold"), { text: t, from: 5, to: 10 });
  const i = mdFormat(t, 5, 10, "italic");
  assert.deepEqual(i, { text: "Some *plain* words", from: 6, to: 11 });
  assert.deepEqual(mdFormat(i.text, i.from, i.to, "italic"), { text: t, from: 5, to: 10 });
  // Italic on bold makes both; bold then comes off and leaves the italic.
  const bi = mdFormat(b.text, b.from, b.to, "italic");
  assert.equal(bi.text, "Some ***plain*** words");
  assert.equal(mdFormat(bi.text, bi.from, bi.to, "bold").text, "Some *plain* words");
  // Nothing chosen: the marks go round the caret, to type between.
  assert.deepEqual(mdFormat("ab", 1, 1, "bold"), { text: "a****b", from: 3, to: 3 });
  assert.deepEqual(mdFormat("", 0, 0, "italic"), { text: "**", from: 1, to: 1 });
  // A heading, quote or list marks the line the caret is in, and comes off again; nothing else changes.
  const two = "First line\nSecond line";
  const q = mdFormat(two, 14, 14, "quote");
  assert.deepEqual(q, { text: "First line\n> Second line", from: 16, to: 16 });
  assert.deepEqual(mdFormat(q.text, q.from, q.to, "quote"), { text: two, from: 14, to: 14 });
  assert.equal(mdFormat(two, 0, 0, "heading").text, "### First line\nSecond line");
  // Several lines chosen: each is marked, a blank line between them left alone, and they stay chosen.
  const l = mdFormat("One\n\nTwo\nThree", 1, 8, "list");
  assert.deepEqual(l, { text: "- One\n\n- Two\nThree", from: 0, to: 12 });
  assert.equal(mdToHtml(mdFormat("One\nTwo", 0, 7, "list").text, false), "<ul><li>One</li><li>Two</li></ul>");
  // Some marked already: the rest are marked; all marked: the marks come off.
  assert.equal(mdFormat("- One\nTwo", 0, 9, "list").text, "- One\n- Two");
  assert.equal(mdFormat("- One\n- Two", 0, 11, "list").text, "One\nTwo");
  // An empty entry: the mark, to type after.
  assert.deepEqual(mdFormat("", 0, 0, "list"), { text: "- ", from: 2, to: 2 });
  // A selection past the text's end is brought inside it.
  assert.equal(mdFormat("abc", 1, 99, "bold").text, "a**bc**");
});
