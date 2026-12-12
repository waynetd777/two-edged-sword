// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of the actions on a chosen passage (src/passage.ts), run with Node:
// node --experimental-strip-types tools/passage_test.ts
// The expected strings are what the desktop made before passage.ts, so moving to it changes nothing
// that is stored, synced or copied.

import assert from "node:assert/strict";
import { test } from "node:test";
import { copyOf, hlKeys, noteOf, offered, passageLabel, passageMark, passageMarkKey, passageName, tapRun, type ActionsFor, type ParaPassage, type VersePassage, announcement, announces, chapterNotes, listenFrom, notedParas, notedVerses, notesOn, type Passage } from "../src/passage.ts";

const v1: VersePassage = { kind: "verse", bible: "kjv", abbrev: "KJV", book: 43, chapter: 3, from: 16, to: 16 };
const v3: VersePassage = { ...v1, to: 18 };
const p1: ParaPassage = { kind: "para", module: "book", book: "A Book", chapter: "1. A Chapter", from: 4, to: 4 };
const p3: ParaPassage = { ...p1, to: 6, docKind: "devotional" };

test("names and labels", () => {
  assert.equal(passageName(v1), "John 3:16");
  assert.equal(passageName(v3), "John 3:16–18");
  assert.equal(passageName(p1), "paragraph 4");
  assert.equal(passageName(p3), "paragraphs 4–6");
  assert.equal(passageLabel(p1), "A Book › 1. A Chapter ¶4");
  assert.equal(passageLabel(p3), "A Book › 1. A Chapter ¶4–6");
});

test("highlight keys, one per verse or paragraph", () => {
  assert.deepEqual(hlKeys(v3), ["43.3.16", "43.3.17", "43.3.18"]);
  assert.deepEqual(hlKeys(p3), ["doc|book|1. A Chapter|4", "doc|book|1. A Chapter|5", "doc|book|1. A Chapter|6"]);
});

test("bookmarks as sync keeps them", () => {
  assert.deepEqual(passageMark(v1, "t"), { book: 43, chapter: 3, verse: 16, bible: "kjv", created: "t" });
  assert.deepEqual(passageMark(v3, "t"), { book: 43, chapter: 3, verse: 16, to: 18, bible: "kjv", created: "t" });
  assert.deepEqual(passageMark(p3, "t"), { module: "book", title: "1. A Chapter", para: 4, kind: "devotional", created: "t" });
  assert.equal(passageMarkKey(v3), "bm|v|43.3.16-18");
  assert.equal(passageMarkKey(p1), "bm|d|book|1. A Chapter|4");
});

test("copied text, as the desktop copies it", () => {
  assert.deepEqual(copyOf(v1, ["For God so loved."]), { text: "For God so loved.\nJohn 3:16 KJV", said: "Copied John 3:16" });
  assert.deepEqual(copyOf(v3, ["A.", "B.", "C."], true), {
    text: "16 A. 17 B. 18 C.\nJohn 3:16–18 KJV",
    said: "Copied John 3:16–18 with verse numbers",
  });
  assert.equal(copyOf({ ...v1, abbrev: undefined }, ["A."]).text, "A.\nJohn 3:16");
  assert.deepEqual(copyOf(p3, ["One.", "Two.", "Three."]), {
    text: "One.\n\nTwo.\n\nThree.\n— A Book › 1. A Chapter ¶4–6",
    said: "Copied paragraphs 4–6",
  });
  assert.equal(copyOf(p1, ["One."]).said, "Copied paragraph 4");
});

test("a journal note: a verse is linked, a paragraph quoted too", () => {
  assert.deepEqual(noteOf(v3, ["A."]), { verses: ["John 3:16–18"] });
  assert.deepEqual(noteOf(p3, ["One.", "Two."]), {
    verses: ["A Book › 1. A Chapter ¶4–6"],
    title: "1. A Chapter ¶4–6",
    body: "> One.\n>\n> Two.\n\n",
  });
});

test("actions offered: Compare only for verses, and what an app leaves out", () => {
  const mine: ActionsFor<string> = { highlight: "h", bookmark: "b", note: "n", compare: "c", listen: "l", ask: null, copy: "y" };
  assert.deepEqual(
    offered(v1, mine).map((a) => a.id),
    ["highlight", "bookmark", "note", "compare", "listen", "copy"],
  );
  assert.deepEqual(
    offered(p1, mine).map((a) => a.id),
    ["highlight", "bookmark", "note", "listen", "copy"],
  );
});

test("a tap on a phone grows the run beside it, or starts again", () => {
  assert.deepEqual(tapRun(null, 5), { from: 5, to: 5 });
  assert.deepEqual(tapRun({ from: 5, to: 5 }, 6), { from: 5, to: 6 });
  assert.deepEqual(tapRun({ from: 5, to: 6 }, 4), { from: 4, to: 6 });
  assert.deepEqual(tapRun({ from: 4, to: 6 }, 5), { from: 5, to: 5 });
  assert.deepEqual(tapRun({ from: 4, to: 6 }, 9), { from: 9, to: 9 });
  assert.equal(tapRun({ from: 5, to: 5 }, 5), null);
});

test("the notes on a passage, and which verses and paragraphs have any", () => {
  const es = [
    { id: "a", verses: ["John 3:16"] },
    { id: "b", verses: ["John 3:17–18"] },
    { id: "c", verses: ["A Book › Chapter 1 ¶4–6"] },
    { id: "d", verses: ["A Book › Chapter 1"] },
    { id: "e", verses: ["A Book › Chapter 2 ¶4"] },
  ];
  const v = (from: number, to = from): Passage => ({ kind: "verse", bible: "kjv", book: 43, chapter: 3, from, to });
  const pa = (from: number, to = from): Passage => ({ kind: "para", module: "m", book: "A Book", chapter: "Chapter 1", from, to });
  assert.deepEqual(notesOn(es, v(16)).map((e) => e.id), ["a"]);
  assert.deepEqual(notesOn(es, v(16, 17)).map((e) => e.id), ["a", "b"]);
  assert.deepEqual(notesOn(es, v(19)), []);
  assert.deepEqual(notesOn(es, pa(6, 8)).map((e) => e.id), ["c"]);
  assert.deepEqual(notesOn(es, pa(3)), []);
  assert.deepEqual([...notedVerses(es, 43, 3, [15, 16, 17, 18, 19])], [16, 17, 18]);
  assert.deepEqual([...notedParas(es, "A Book", "Chapter 1")], [4, 5, 6]);
  assert.deepEqual(chapterNotes(es, "A Book", "Chapter 1").map((e) => e.id), ["c", "d"]);
});

test("Listen starts at the first verse or paragraph chosen, and announces only from the top", () => {
  assert.equal(listenFrom(null), 1);
  assert.equal(listenFrom({ kind: "para", module: "m", book: "B", chapter: "C", from: 4, to: 6 }), 4);
  assert.ok(announces(1));
  assert.ok(!announces(4));
  // A book whose first paragraph (its title) is left out starts at paragraph 2: that's still the top.
  assert.ok(announces(2, 2));
  assert.ok(!announces(3, 2));
  assert.equal(announcement("Chapter 1"), "Chapter 1");
  assert.equal(announcement("December 12", "A Devotional"), "A Devotional, December 12");
});
