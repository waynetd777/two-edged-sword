// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of how text is said aloud (src/spoken.ts), run with Node:
// node --experimental-strip-types tools/spoken_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultVoice,
  isLatin,
  LISTEN_SPEEDS,
  NOVELTY,
  pronPairs,
  rankVoices,
  respell,
  sayAs,
  sayRef,
  speakable,
  spokenChapter,
  scriptOf,
  sleepLabel,
  voiceOnline,
  voicesFor,
} from "../src/spoken.ts";
import type { Voice } from "../src/api.ts";

const voice = (id: string, name: string, lang: string, quality: number, isDefault = false): Voice => ({ id, name, lang, quality, default: isDefault });

test("sayAs fixes the words the voice gets wrong", () => {
  assert.equal(sayAs("Ecclesiastes 1:1"), "Ek-lee-zee-ass-tiz 1:1");
  assert.equal(sayAs("teaching the teachers"), "teetching the teetchers");
  assert.equal(sayAs("Teach"), "Teetch");
});

test("pronPairs reads the user's own pronunciations", () => {
  const pairs = pronPairs("asaph = ASS-af\nas = AZ\n\nbroken line\nlong name = SAY");
  assert.equal(pairs.length, 3, "blank and =-less lines drop");
  // Longest first, so "as" never eats "asaph".
  const at = (say: string) => pairs.findIndex(([, s]) => s === say);
  assert.ok(at("SAY") < at("ASS-af") && at("ASS-af") < at("AZ"), "longest pattern first");
  // The word is matched whole, in any case.
  const [asaph] = pairs.filter(([, s]) => s === "ASS-af");
  assert.ok("Asaph came".match(asaph[0]));
  assert.ok(!"asafet".match(asaph[0]));
});

test("chapters are announced the way the guide says them", () => {
  assert.equal(spokenChapter(1, 1), "Genesis, chapter 1");
  assert.equal(spokenChapter(19, 23), "Psalm 23");
  assert.equal(spokenChapter(9, 3), "First Samuel, chapter 3");
  assert.equal(spokenChapter(64, 1), "Third John", "a one-chapter book has no chapter to name");
  assert.equal(spokenChapter(43, 3, 16), "John, chapter 3, from verse 16");
});

test("references are said in full", () => {
  assert.equal(sayRef({ book: 2, chapter: 31, verse: 18 }), "Exodus 31 verse 18");
  assert.equal(sayRef({ book: 46, chapter: 13 }), "First Corinthians 13");
  assert.equal(sayRef({ book: 46, chapter: 13, verse: 4, to: 7 }), "First Corinthians 13 verses 4 to 7");
  assert.equal(sayRef({ book: 64, chapter: 1, verse: 2 }), "Third John verse 2", "a one-chapter book says no chapter");
  assert.equal(sayRef({ book: 40, chapter: 5, verse: 3, toChapter: 7, to: 29 }), "Matthew 5 verse 3 to 7 verse 29");
  assert.equal(sayRef({ book: 19, chapter: 23, verse: 1 }), "Psalm 23 verse 1", "Psalm, not Psalms");
});

test("voices are ranked: neural and natural first, character voices last", () => {
  const vs = [
    voice("samantha", "Samantha", "en-US", 1),
    voice("neural", "neural:Fable", "en-US", 3),
    voice("zed", "Zarvox", "en-US", 1),
    voice("aria", "Aria (Online (Natural))", "en-US", 1),
    voice("enhanced", "Susan (Enhanced)", "en-US", 2),
  ];
  assert.deepEqual(rankVoices(vs).map((v) => v.id), ["neural", "aria", "enhanced", "samantha", "zed"]);
  assert.ok(NOVELTY.test("Zarvox") && NOVELTY.test("Bad News") && !NOVELTY.test("Susan"));
});

test("the default voice prefers an app voice", () => {
  const neural = voice("neural:Fable", "Fable", "en-US", 3, true);
  const system = voice("samantha", "Samantha", "en-US", 1, true);
  assert.equal(defaultVoice([system, neural]).id, "neural:Fable");
  assert.equal(defaultVoice([voice("a", "A", "en", 1), system]).id, "samantha");
  assert.equal(defaultVoice([voice("a", "A", "en", 1)]).id, "a");
  assert.equal(voiceOnline(voice("a", "Aria (Online (Natural))", "en", 1)), true);
  assert.equal(voiceOnline(voice("a", "Samantha", "en", 1)), false);
});

test("language voices are picked, Latin by an Italian voice", () => {
  const all = [voice("he", "Noa", "he-IL", 3), voice("el", "Melanni", "el-GR", 3), voice("it", "Elisa", "it-IT", 2), voice("la", "Latina", "la", 1), voice("en", "Samantha", "en-US", 1)];
  assert.deepEqual(voicesFor(all, "he").map((v) => v.id), ["he"]);
  assert.deepEqual(voicesFor(all, "el").map((v) => v.id), ["el"]);
  assert.deepEqual(voicesFor(all, "la").map((v) => v.id), ["it", "la"]);
  assert.equal(isLatin({ title: "Latin", abbrev: "Latin+" }), true);
  assert.equal(isLatin({ title: "Clementine Vulgate", abbrev: "Vulg-C" }), true);
  assert.equal(isLatin({ title: "King James", abbrev: "kjv" }), false);
  assert.equal(isLatin(undefined), false);
});

test("scriptOf tells Hebrew and Greek from English", () => {
  assert.equal(scriptOf("In the beginning God created"), null);
  assert.equal(scriptOf("בראשית ברא אלהים"), "he");
  assert.equal(scriptOf("Ἐν ἀρχῇ ἐποίησεν ὁ θεός"), "el");
  assert.equal(scriptOf("ܒܪܫܝܬ ܒܪܐ ܐܠܗܐ"), "he", "Syriac reads as Hebrew");
  assert.equal(scriptOf("For God so loved the world, G26 and Ἐν"), null, "a Greek word inside English stays English");
});

test("heteronyms are respelled only where the voice gets them wrong", () => {
  const say = (t: string) => {
    const m = [...t.matchAll(/read|lead|er/gi)];
    for (const x of m) {
      const r = respell(t, x as RegExpMatchArray);
      if (r) return r;
    }
    return null;
  };
  assert.equal(say("and he did read it"), "reed");
  assert.equal(say("Read not that"), "Reed", "case kept");
  assert.equal(say("he read it"), null, "past tense, said right");
  assert.equal(say("as lead and tin"), null, "the metal");
  assert.equal(say("tin, and lead"), null);
  assert.equal(say("to lead them"), "leed");
});

test("speakable says references and verse lists, and maps every character back", () => {
  const r = speakable("1 Cor 13:4-7 is love");
  assert.ok(r.spoken.startsWith("First Corinthians 13 verses 4 to 7"), r.spoken);
  assert.equal(r.at.length, r.spoken.length, "one page position per spoken character");
  assert.equal(r.at[r.spoken.length - 1], "1 Cor 13:4-7 is love".length - 1, "the tail maps straight through");

  assert.ok(speakable("v. 12 here").spoken.startsWith("verse 12 here"));
  assert.ok(speakable("vv. 7, 11-14 follow").spoken.startsWith("verses 7, 11 to 14 follow"));
  assert.ok(speakable("see 61:1 and").spoken.startsWith("see 61 verse 1 and"), "a bare chapter:verse");
  assert.ok(speakable("well—one says").spoken.includes("–"), "an em dash would stall the highlight");
  assert.ok(speakable("Psa_82:1 says").spoken.startsWith("Psalm 82 verse 1 says"), "e-Sword's underscore");
  assert.ok(speakable("his servant").spoken.includes("survant"), "the er between consonants");
  assert.ok(speakable("his servant", [], true).spoken.includes("servant"), "neural voices know the word");
  // The user's own pronunciations go in as extra pairs.
  const [pair] = pronPairs("asaph = ASS-af");
  assert.ok(speakable("Asaph came", [pair]).spoken.startsWith("ASS-af came"));
  // An insert (a list's number) is said where the text has none.
  const ins = speakable("love is", [], false, [{ index: 0, say: "1." }]);
  assert.ok(ins.spoken.startsWith("1.love is"));
  assert.equal(ins.at.length, ins.spoken.length);
});

test("speeds and the sleep timer", () => {
  assert.ok(LISTEN_SPEEDS.includes(1));
  assert.equal(sleepLabel(30, false), "30 min");
  assert.equal(sleepLabel(null, true), "End of ch.");
  assert.equal(sleepLabel(null, false), "");
});
