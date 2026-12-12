// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of the study helps both apps share (src/study.ts, places.ts, dictionary.ts, modules.ts, kjvSources.ts),
// run with Node: node --experimental-strip-types tools/study_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import { dictionariesWith, seeTopic, topicIndex, topicNames } from "../src/dictionary.ts";
import { EDGES, lineOfDescent, treeLines } from "../src/kjvSources.ts";
import { isLicensed, LIBRARY_GROUPS, licenceOf, splitCover } from "../src/modules.ts";
import { namesVerse, pagePictures, placeNote, placesIn, rankMaps, refInBook, refsByBook } from "../src/places.ts";
import { commentariesHere, commentaryShown, mapHint, nothingHere, rangeLabel, short, xrefCount, xrefModules } from "../src/study.ts";

const mod = (id: string, title: string, range: [number, number, number, number] | null = null) => ({ id, title, abbrev: title, range });

test("cross-references: the TSK and OpenBible's at most, in that order", () => {
  const ms = [
    mod("openbible_xref", "OpenBible Cross-references"),
    mod("treasury_david", "The Treasury of David"),
    mod("other", "More cross-references"),
    mod("tsk", "Treasury of Scripture Knowledge"),
  ];
  assert.deepEqual(
    xrefModules(ms).map((m) => m.id),
    ["tsk", "openbible_xref"],
  );
  // Under another id, known by its title; one module isn't taken twice.
  assert.deepEqual(
    xrefModules([mod("x", "Treasury of Scripture Knowledge cross-references")]).map((m) => m.id),
    ["x"],
  );
  assert.deepEqual(xrefModules([mod("treasury_david", "The Treasury of David")]), []);
  assert.equal(xrefCount('<ref>Gen 1:1</ref>; <ref v="Joh 1:1">1:1</ref> <reflink>'), 2);
  assert.equal(xrefCount(null), 0);
});

test("a verse's commentaries: those with notes in order, the one chosen or the first that has", () => {
  const cov = [mod("gill", "Gill", [3, 16, 3, 16]), mod("tsk", "TSK", [3, 16, 3, 16]), mod("jfb", "JFB"), mod("barnes", "Barnes", [3, 14, 3, 17])];
  const { list, others } = commentariesHere(cov, ["tsk"], ["barnes", "gill"]);
  assert.deepEqual(
    list.map((c) => c.id),
    ["barnes", "gill"],
  );
  assert.deepEqual(
    others.map((c) => c.id),
    ["jfb"],
  );
  assert.equal(commentaryShown(list, "gill")?.id, "gill");
  // The one chosen has nothing here: the first that has.
  assert.equal(commentaryShown(list, "jfb")?.id, "barnes");
  assert.equal(commentaryShown(list, null)?.id, "barnes");
  assert.equal(commentaryShown([], "jfb"), undefined);
  assert.equal(nothingHere(2), "2 with nothing here");
  assert.equal(short({ abbrev: "Jamieson-Fausset-Brown", title: "" }), "JFB");
  assert.equal(short({ abbrev: "Albert Barnes", title: "" }), "Barnes");
  assert.equal(rangeLabel([3, 14, 3, 17], 3), "14–17");
  assert.equal(rangeLabel([3, 16, 3, 16], 3), "");
});

const area = (name: string, x: number, refs: string, more = "") =>
  `<area shape="circle" coords="${x},20,5" title="${name}" data-sure="1"${more} data-refs="${refs}">`;
const page =
  `<p><img src="data:image/png;base64,AAAA" usemap="#m1"></p><map name="m1">` +
  area("Bethel", 10, "Gen 12:8;Gen 13:3;Josh 7:2", ' data-label="1,2,3,4"') +
  `<area shape="circle" coords="30,20,5" title="Ai &amp; its ruin" data-sure="0" data-refs="Josh 7:2-5">` +
  `<area shape="rect" coords="0,0,5,5" href="#elsewhere"></map>` +
  `<p><img src="pictures/x.png"></p><p><img src='data:image/png;base64,BBBB'></p>`;

test("a map's pictures and places, read from its HTML", () => {
  const pics = pagePictures(page);
  assert.deepEqual(
    pics.map((p) => [p.src, p.places.length]),
    [
      ["data:image/png;base64,AAAA", 2],
      ["data:image/png;base64,BBBB", 0],
    ],
  );
  const [bethel, ai] = pics[0].places;
  assert.deepEqual([bethel.name, bethel.x, bethel.y, bethel.r, bethel.sure, bethel.label], ["Bethel", 10, 20, 5, true, [1, 2, 3, 4]]);
  assert.equal(bethel.refs.length, 3);
  assert.equal(ai.name, "Ai & its ruin");
  assert.equal(placeNote(ai), "Site uncertain · 1 verse");
  assert.equal(placeNote(bethel), "3 verses");
  // By book, the book named once.
  const books = refsByBook(bethel.refs);
  assert.deepEqual(
    books.map((rs) => rs.map((r, i) => refInBook(r, i === 0)).join(", ")),
    ["Genesis 12:8, 13:3", "Joshua 7:2"],
  );
});

test("the maps for a verse: its places first, then its chapter's, then the book's by title", () => {
  const places = pagePictures(page)[0].places;
  const at = { book: 6, chapter: 7, verse: 3 };
  assert.ok(namesVerse(places[1].refs[0], at));
  assert.ok(!namesVerse(places[0].refs[2], at));
  assert.deepEqual(
    placesIn(places, at).map((p) => p.name),
    ["Ai & its ruin"],
  );
  const maps = [
    { title: "The Exodus", places: [] },
    { title: "The tribal division of Canaan", places: [] },
    { title: "Chapter only", places: [places[0]] },
    { title: "The verse itself", places },
  ];
  assert.deepEqual(
    rankMaps(maps, at, mapHint(6)).map((m) => m.title),
    ["The verse itself", "Chapter only", "The tribal division of Canaan"],
  );
  // Before the places are read, by title alone.
  assert.deepEqual(
    rankMaps(
      maps.map((m) => ({ ...m, places: [] })),
      at,
      mapHint(6),
    ).map((m) => m.title),
    ["The tribal division of Canaan"],
  );
});

test("a dictionary's names, See links and which dictionaries have a word", async () => {
  const names = topicNames(["King", "Ekron; Ekronite", "Absalom (1)", "Parables"]);
  assert.equal(names.get("kings"), "King");
  assert.equal(names.get("ekronite"), "Ekron; Ekronite");
  assert.equal(names.get("absalom"), "Absalom (1)");
  assert.equal(names.get("parable"), "Parables");
  assert.equal(seeTopic(names, "Absalom (1)")("KING"), "King");
  // Not a link to the entry being read.
  assert.equal(seeTopic(names, "King")("Kings"), undefined);
  assert.equal(seeTopic(null)("King"), undefined);
  const entries: Record<string, string[]> = { a: ["Grace", "Great"], b: ["Faith"] };
  let asked = 0;
  const topics = async (m: string, prefix: string, limit: number) => {
    asked++;
    return entries[m].filter((t) => t.toLowerCase().startsWith(prefix.toLowerCase())).slice(0, limit);
  };
  assert.deepEqual([...(await dictionariesWith(["a", "b"], "gr", topics))], ["a"]);
  assert.deepEqual([...(await dictionariesWith(["a", "b"], "x", topics))], []);
  asked = 0;
  assert.equal((await topicIndex("a", topics)).get("grace"), "Grace");
  await topicIndex("a", topics);
  assert.equal(asked, 1);
});

test("a module's terms, cover and group", () => {
  assert.equal(licenceOf({ abbrev: "KJV", info: "Copyright notice of a printer" }), "Public domain");
  assert.equal(licenceOf({ abbrev: "X", info: "Copyright © 2001. Used by permission." }), "Personal use");
  assert.ok(isLicensed({ abbrev: "X", info: "All rights reserved." }));
  assert.equal(licenceOf({ abbrev: "X", info: "Licensed CC BY-NC-SA 4.0" }), "Non-commercial");
  assert.equal(licenceOf({ abbrev: "X", info: "CC BY 4.0" }), "Open licence");
  assert.equal(licenceOf({ abbrev: "X", info: "" }), "Public domain");
  assert.deepEqual(splitCover('<p><img src="data:image/jpeg;base64,AA"></p><p>About.</p>'), ["data:image/jpeg;base64,AA", "<p>About.</p>"]);
  assert.deepEqual(splitCover("<p>About.</p>"), [undefined, "<p>About.</p>"]);
  const group = (m: { kind: string; title: string; features: string[] }) => LIBRARY_GROUPS.find((g) => g.of(m))?.label;
  assert.equal(group({ kind: "reference", title: "Bible Maps", features: ["Maps"] }), "Maps and timelines");
  assert.equal(group({ kind: "reference", title: "Talmud: Berakhot", features: [] }), "Talmud");
  assert.equal(group({ kind: "reference", title: "Pilgrim's Progress", features: [] }), "Reference books");
  assert.equal(group({ kind: "lexicon", title: "Strong's", features: [] }), "Lexicons");
});

test("KJV History: a card's line of descent, and the tree's lines", () => {
  const edges: [string, string][] = [
    ["a", "b"],
    ["b", "c"],
    ["x", "c"],
    ["c", "d"],
    ["q", "r"],
  ];
  assert.deepEqual([...lineOfDescent(edges, "b")].sort(), ["a", "b", "c", "d"]);
  assert.deepEqual([...lineOfDescent(edges, "c")].sort(), ["a", "b", "c", "d", "x"]);
  assert.deepEqual([...lineOfDescent(edges, "none")], ["none"]);
  const [a, b] = EDGES.before[0];
  const box = (left: number, top: number) => ({ left, right: left + 100, top, bottom: top + 40, width: 100 });
  const lines = treeLines("before", { left: 10, top: 10 }, (id) => (id === a ? box(10, 10) : id === b ? box(210, 110) : undefined));
  assert.deepEqual(lines, [{ a, b, d: "M50,40 C50,70 250,70 250,100" }]);
  assert.equal(treeLines("after", { left: 0, top: 0 }, () => undefined).length, 0);
});
