// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of the word look-up, Word Study and Compare rules both apps share (src/words.ts, src/study.ts),
// run with Node: node --experimental-strip-types tools/words_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import { compareBase, compareForm, compareMarks, compareSame, COMPARE_DEFAULT, orderTopics, sameText, studyModules } from "../src/study.ts";
import {
  carries,
  commonest,
  isStrongsNum,
  lexiconPreview,
  lookupWords,
  numbersInVerse,
  relatedNums,
  studyTarget,
  testamentLang,
  WORD_DEFAULT,
  WORD_LIMITS,
  type TaggedWord,
} from "../src/words.ts";

const words = (s: string) => s.split(" ").map(compareForm);
// John 11:35 and Genesis 1:1 (KJV), tagged as the KJV+ tags them.
const tag = (text: string, ...strongs: string[]): TaggedWord => ({ text, word: true, strongs, showNums: strongs });
const wept = [tag("Jesus", "G2424"), tag("wept", "G1145")];
const forms = (w: string) => (w.toLowerCase().endsWith("s") ? [w.toLowerCase(), w.toLowerCase().slice(0, -1)] : [w.toLowerCase()]);

test("a number is told from a word", () => {
  assert.ok(isStrongsNum(WORD_DEFAULT));
  assert.ok(isStrongsNum(" h7225 "));
  assert.ok(!isStrongsNum("love"));
  assert.ok(!isStrongsNum("G26a"));
});

test("a word's numbers come from the same verse first", () => {
  assert.deepEqual(numbersInVerse(["wept"], wept, forms), ["G1145"]);
  assert.deepEqual(numbersInVerse(["weeps", "weep"], [tag("weep", "G2799")], forms), ["G2799"]);
  assert.deepEqual(numbersInVerse(["cried"], wept, forms), []);
  // A word the verse has without a number is no help.
  assert.deepEqual(numbersInVerse(["the"], [{ text: "the", word: true, strongs: [] }], forms), []);
});

test("otherwise the two commonest, in the Testament's language", () => {
  const ns = [
    { num: "H157", count: 60 },
    { num: "G25", count: 110 },
    { num: "G26", count: 86 },
    { num: "G5368", count: 20 },
  ];
  assert.equal(WORD_LIMITS.guesses, 2);
  assert.deepEqual(commonest(ns), ["G25", "G26"]);
  assert.deepEqual(commonest(ns, "H"), ["H157"]);
  assert.deepEqual(commonest(ns, testamentLang(43)), ["G25", "G26"]);
  assert.equal(testamentLang(1), "H");
  assert.equal(testamentLang(39), "H");
  assert.equal(testamentLang(40), "G");
  assert.equal(testamentLang(67), undefined);
  assert.equal(ns[0].num, "H157", "the list given is left as it was");
});

test("Word study opens a known number, or the English word", () => {
  assert.equal(studyTarget("Wept", "G1145", true), "G1145");
  assert.equal(studyTarget("Wept", "G1145", false), "wept");
  assert.equal(studyTarget("Wept", undefined, true), "wept");
});

test("an English word's list is commonest first", () => {
  assert.deepEqual(
    lookupWords([{ count: 2 }, { count: 9 }, { count: 5 }]).map((w) => w.count),
    [9, 5, 2],
  );
  assert.equal(lookupWords(Array.from({ length: 40 }, (_, i) => ({ count: i }))).length, WORD_LIMITS.lookupWords);
});

test("a verse marks the word its number follows", () => {
  const beginning: TaggedWord[] = [
    { text: "In", word: true, strongs: ["H7225"] },
    { text: "the", word: true, strongs: ["H7225"] },
    { text: "beginning", word: true, strongs: ["H7225"], showNums: ["H7225"] },
  ];
  assert.deepEqual(
    beginning.map((t) => carries(t, "H7225")),
    [false, false, true],
  );
  assert.ok(!carries(beginning[2], "H430"));
});

test("related words are the numbers an entry points to", () => {
  const html = "<p>from <num>G25</num>; love (compare <num>G5368</num>, <num>G25</num>, <num>G26</num>)</p>";
  assert.deepEqual(relatedNums(html, "G26"), ["G25", "G5368"]);
  const many = Array.from({ length: 9 }, (_, i) => `<num>H${i + 1}</num>`).join(" ");
  assert.equal(relatedNums(many, "G1").length, WORD_LIMITS.related);
});

test("a long lexicon entry shows its opening", () => {
  const short = "<p>love</p><p>charity</p>";
  assert.deepEqual(lexiconPreview(short), { long: false, preview: short });
  const paras = ["<p>one</p>", "<p>two</p>", "<p>three</p>", "<p>four</p>"];
  assert.deepEqual(lexiconPreview(paras.join("")), { long: true, preview: paras.slice(0, 3).join("") });
  assert.ok(lexiconPreview(`<p>${"a".repeat(WORD_LIMITS.previewChars)}</p>`).long);
});

test("Compare marks each column against the first, and the first against the second", () => {
  assert.equal(compareBase(0, 3), 1);
  assert.equal(compareBase(2, 3), 0);
  assert.equal(compareBase(0, 1), -1);
  const kjv = words("Jesus wept"),
    other = words("Jesus cried aloud");
  const marks = compareMarks([kjv, other, kjv]);
  assert.deepEqual([...marks[0]!], [1]);
  assert.deepEqual([...marks[1]!], [1, 2]);
  assert.deepEqual([...marks[2]!], []);
  assert.ok(!compareSame([kjv, other, kjv], marks, 0));
  assert.ok(!compareSame([kjv, other, kjv], marks, 1));
  assert.ok(compareSame([kjv, other, kjv], marks, 2));
  // Words left out of the end are not "the same".
  const shorter = [kjv, words("Jesus")];
  assert.ok(!compareSame(shorter, compareMarks(shorter), 1));
});

test("Compare marks nothing where there is nothing to mark against", () => {
  const kjv = words("Jesus wept");
  assert.deepEqual(compareMarks([kjv]), [null]);
  assert.deepEqual(compareMarks([undefined, kjv]), [null, null]);
  const marks = compareMarks([kjv, undefined, kjv]);
  assert.equal(marks[0], null);
  assert.equal(marks[1], null);
  assert.equal(marks[2]!.size, 0);
});

test("Compare's Bibles: a default of several, and a + edition is the same text", () => {
  assert.ok(COMPARE_DEFAULT.length > 1);
  assert.equal(new Set(COMPARE_DEFAULT).size, COMPARE_DEFAULT.length);
  assert.ok(sameText("kjv", "kjv+"));
  assert.ok(sameText("kjv+", "kjv"));
  assert.ok(!sameText("kjv", "asv"));
});

test("the Strong's Bible, lexicon and concordance are chosen one way", () => {
  const ms = [
    { kind: "bible", id: "kjv", title: "King James Version", strongs: false },
    { kind: "bible", id: "wlc+", title: "Westminster Leningrad Codex", strongs: true },
    { kind: "bible", id: "kjv+", title: "King James Version with Strong's numbers", strongs: true },
    { kind: "lexicon", id: "abbott", title: "Abbott-Smith's Manual Greek Lexicon" },
    { kind: "lexicon", id: "kjc", title: "King James Concordance" },
    { kind: "lexicon", id: "strong", title: "Strong's Hebrew and Greek Dictionaries" },
  ];
  assert.deepEqual(studyModules(ms), { strongsBible: "kjv+", lexicon: "strong", concordance: "kjc" });
  // By what they are, when the usual ids aren't there; never another lexicon for Strong's.
  const others = [ms[1], ms[3], { kind: "lexicon", id: "conc", title: "A Concordance" }];
  assert.deepEqual(studyModules(others), { strongsBible: "wlc+", lexicon: null, concordance: "conc" });
  assert.deepEqual(studyModules([]), { strongsBible: null, lexicon: null, concordance: null });
});

test("dictionary entries come in the dictionaries' order", () => {
  const hits = [
    { module: "easton", topic: "Love" },
    { module: "smith", topic: "Love" },
    { module: "isbe", topic: "Love" },
  ];
  assert.deepEqual(
    orderTopics(hits, ["isbe", "smith"], 2).map((h) => h.module),
    ["isbe", "smith"],
  );
});
