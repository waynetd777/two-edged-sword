// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of the prayer list's rules (src/prayer.ts), run with Node:
// node --experimental-strip-types tools/prayer_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addCat,
  addPoint,
  answeredPoints,
  byOrder,
  catKey,
  catsInOrder,
  deleteCat,
  deletePoint,
  EMPTY_PRAYER,
  isPrayerKey,
  moveCat,
  movePoint,
  nextColour,
  orderBetween,
  pointKey,
  pointsIn,
  prayingNow,
  prayerFrom,
  prayerItems,
  readPrayer,
  setAnswered,
  todayYmd,
  updateCat,
  updatePoint,
  validPrayer,
} from "../src/prayer.ts";
import type { PrayerList } from "../src/prayer.ts";

/** A list with two categories and three points, orders 1, 2, 3 in the first. */
function sample(): PrayerList {
  let l: PrayerList = EMPTY_PRAYER;
  const { list, id: family } = addCat(l, "Family");
  l = list;
  const { id: church } = (({ list, id }) => ((l = list), { id }))(addCat(l, "Church"));
  const p = (cat: string, title: string) => (({ list, id }) => ((l = list), id))(addPoint(l, cat, title));
  const a = p(family, "For peace");
  const b = p(family, "For work");
  const c = p(church, "For the sick");
  return { cats: l.cats.map((x) => (x.id === church ? { ...x, order: 9 } : x)), points: l.points.map((x) => (x.id === church ? x : { ...x, order: x.id === a ? 1 : x.id === b ? 2 : 3 })) };
}

test("orders slide between their neighbours", () => {
  assert.equal(orderBetween(undefined, undefined), 1);
  assert.equal(orderBetween(undefined, 5), 4);
  assert.equal(orderBetween(5, undefined), 6);
  assert.equal(orderBetween(0, 1), 0.5);
});

test("adding fills in colour, order and date", () => {
  let l = EMPTY_PRAYER;
  const { list, id } = addCat(l, "Family");
  l = list;
  assert.equal(l.cats[0].colour, "gold");
  assert.equal(l.cats[0].order, 1);
  const r = addCat(l, "Church");
  assert.equal(r.list.cats[1].colour, "green", "the next unused colour");
  assert.equal(r.list.cats[1].order, 2, "after the last");
  const { list: l2, id: pid } = addPoint(r.list, id, "For peace");
  assert.equal(l2.points[0].created, todayYmd(), "born today");
  assert.equal(l2.points[0].order, 1);
  assert.ok(pid && pid !== id);
});

test("colours run out and start again", () => {
  let l: PrayerList = EMPTY_PRAYER;
  for (let i = 0; i < 8; i++) l = addCat(l, `c${i}`).list;
  assert.equal(new Set(l.cats.map((c) => c.colour)).size, 8);
  assert.equal(nextColour(l), "gold", "round again");
});

test("points and categories move by order alone", () => {
  const l = sample();
  const b = l.points.find((p) => p.title === "For work")!;
  const moved = movePoint(l, b.id, b.cat, 0);
  assert.equal(moved.points.find((p) => p.id === b.id)!.order, 0, "before the first (1)");
  assert.equal(pointsIn(moved, b.cat).map((p) => p.title).join(), "For work,For peace", "only its order changed");
  const church = l.cats.find((c) => c.name === "Church")!;
  const mc = moveCat(l, church.id, 0);
  assert.ok(catsInOrder(mc)[0].id === church.id);
});

test("praying now skips the answered, answered sorts by date", () => {
  const l = sample();
  const a = l.points.find((p) => p.title === "For peace")!;
  const done = setAnswered(l, a.id, true);
  assert.equal(done.points.find((p) => p.id === a.id)!.answered, todayYmd());
  assert.deepEqual(
    prayingNow(done).map((p) => p.title),
    ["For work", "For the sick"],
  );
  assert.equal(answeredPoints(done)[0].id, a.id);
  // Back to being prayed for: at the end of its category.
  const back = setAnswered(done, a.id, false);
  const p = back.points.find((x) => x.id === a.id)!;
  assert.equal(p.answered, undefined);
  assert.ok(p.order! > 2, "after For work (2)");
  assert.equal(prayingNow(back).length, 3);
});

test("a category goes with its points, answered ones too", () => {
  const l = sample();
  const a = l.points.find((p) => p.title === "For peace")!;
  const done = setAnswered(l, a.id, true);
  const family = done.cats.find((c) => c.name === "Family")!;
  const gone = deleteCat(done, family.id);
  assert.equal(gone.cats.length, 1);
  assert.equal(gone.points.length, 1, "the answered point went too");
  const one = deletePoint(l, a.id);
  assert.equal(one.points.length, 2);
});

test("updates patch in place", () => {
  const l = sample();
  const a = l.points.find((p) => p.title === "For peace")!;
  assert.equal(updatePoint(l, a.id, { note: "and for wisdom" }).points.find((p) => p.id === a.id)!.note, "and for wisdom");
  const fam = l.cats.find((c) => c.name === "Family")!;
  assert.equal(updateCat(l, fam.id, { folded: true }).cats.find((c) => c.id === fam.id)!.folded, true);
});

test("sync sends every item under a prayer key, folding aside", () => {
  const l = sample();
  const items = prayerItems(l);
  assert.equal(Object.keys(items).length, 5);
  assert.ok(Object.keys(items).every(isPrayerKey));
  assert.ok(isPrayerKey(catKey("x")) && isPrayerKey(pointKey("x")) && !isPrayerKey("hl|x"));
  const a = l.points.find((p) => p.title === "For peace")!;
  assert.deepEqual(items[pointKey(a.id)], { id: a.id, cat: a.cat, title: a.title, verses: [], order: 1, created: a.created }, "no empty note/answered");
  // Round trip, keeping this device's folding.
  const fam = l.cats.find((c) => c.name === "Family")!;
  const folded = updateCat(l, fam.id, { folded: true });
  const back = prayerFrom(prayerItems(folded), folded);
  assert.equal(back.cats.length, 2);
  assert.equal(back.points.length, 3);
  assert.ok(back.cats.find((c) => c.id === fam.id)!.folded, "folding stays local");
  assert.ok(!prayerFrom(prayerItems(folded), l).cats.some((c) => c.folded), "folding comes from this device, never from sync");
  assert.deepEqual(byOrder({ order: 1, id: "b" }, { order: 1, id: "a" }) > 0, true, "ties break by id");
});

test("synced values are checked before they are kept", () => {
  const l = sample();
  const fam = l.cats.find((c) => c.name === "Family")!;
  const a = l.points.find((p) => p.title === "For peace")!;
  assert.ok(validPrayer(catKey(fam.id), fam));
  assert.ok(validPrayer(pointKey(a.id), a));
  assert.ok(!validPrayer(catKey(fam.id), { ...fam, colour: "chartreuse" }), "a colour we don't have");
  assert.ok(!validPrayer(catKey("other"), fam), "the id must match the key");
  assert.ok(!validPrayer(pointKey(a.id), { ...a, verses: [1, 2] }), "verses are strings");
  assert.ok(!validPrayer("hl|" + a.id, a), "not a prayer key");
  assert.ok(!validPrayer(pointKey(a.id), { ...a, order: NaN }), "order is a real number");
});

test("a stored list reads back with junk dropped", () => {
  const l = sample();
  const fam = l.cats.find((c) => c.name === "Family")!;
  const a = l.points.find((p) => p.title === "For peace")!;
  const read = readPrayer({ cats: [fam, { id: "x" }], points: [a, { id: "y", cat: fam.id, title: 7 }] });
  assert.equal(read.cats.length, 1);
  assert.equal(read.points.length, 1);
  assert.equal(readPrayer(null), EMPTY_PRAYER);
  assert.equal(readPrayer({ cats: "no", points: [] }), EMPTY_PRAYER);
});
