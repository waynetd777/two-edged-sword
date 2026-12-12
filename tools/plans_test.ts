// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of reading plans as both apps keep them (src/plans.ts): the day's ticks, catching up and which
// parts each Reading step reads. Run with Node:
// node --experimental-strip-types tools/plans_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyBehind,
  behind,
  doneToday,
  missedDays,
  partKeys,
  partTicked,
  type Part,
  type PlanStep,
  type PpoPlan,
  progressKey,
  readingPartsByStep,
  REMINDER,
  type SequencePlan,
  shownPlan,
  tickPart,
  tickParts,
  today,
  withPartKeys,
  ymd,
  addDays,
} from "../src/plans.ts";

const gen: Part = { b: 1, c: 1, c2: 3 };
const ps23: Part = { b: 19, c: 23 };
const matt: Part = { b: 40, c: 5, v: 1, v2: 12 };
const across: Part = { b: 40, c: 5, v: 13, c2: 6, v2: 4 };

const seq = (days: Part[][], more: Partial<SequencePlan> = {}): SequencePlan => ({
  id: "p",
  kind: "sequence",
  name: "Test",
  start: ymd(today()),
  bible: "kjv",
  weekdaysOnly: false,
  days,
  done: [],
  skipped: [],
  shift: 0,
  active: true,
  ...more,
});

test("a part's keys: one for each chapter, a verse range under its chapter", () => {
  assert.deepEqual(partKeys(gen), ["1.1", "1.2", "1.3"]);
  assert.deepEqual(partKeys(ps23), ["19.23"]);
  assert.deepEqual(partKeys(matt), ["40.5"]);
  assert.deepEqual(partKeys(across), ["40.5", "40.6"]);
});

test("a part is ticked when all its chapters are", () => {
  assert.equal(partTicked(gen, ["1.1", "1.2"]), false);
  assert.equal(partTicked(gen, ["1.1", "1.2", "1.3"]), true);
  assert.equal(partTicked(matt, ["40.5"]), true);
  assert.equal(partTicked(matt, []), false);
});

test("a verse range ticked by an older phone still counts, and is never taken out", () => {
  assert.equal(partTicked(matt, ["40.5.1"]), true);
  assert.equal(partTicked(across, ["40.5.13"]), true);
  // Another passage's key isn't this one's.
  assert.equal(partTicked(matt, ["40.5.13"]), false);
  assert.deepEqual(withPartKeys(["40.5.1", "x"], [matt, ps23]), ["40.5.1", "x", "40.5"]);
});

test("ticking a part on the phone is what the desktop reads, and the other way", () => {
  const p = seq([[gen, ps23]]);
  const key = progressKey(p, today());
  // The phone ticks Genesis 1–3 whole.
  const a = tickParts(p, key, [gen], p.days[0], today());
  assert.deepEqual(doneToday(a, key), ["1.1", "1.2", "1.3"]);
  assert.deepEqual(a.done, []);
  // The desktop ticks the psalm, a chapter at a time: the day is read.
  const b = tickPart(a, key, "19.23", p.days[0].flatMap(partKeys), today()) as SequencePlan;
  assert.deepEqual(b.done, [0]);
  assert.deepEqual(b.readDates, [ymd(today())]);
  // And the phone finishing a day the desktop began.
  const c = tickPart(p, key, "1.1", p.days[0].flatMap(partKeys), today());
  const d = tickParts(tickPart(c, key, "1.2", [], today()), key, [ps23], p.days[0], today()) as SequencePlan;
  assert.equal(partTicked(gen, doneToday(d, key)), false);
  assert.deepEqual(d.done, []);
});

test("a day begun on an older phone is finished without losing its ticks", () => {
  const p = seq([[matt, ps23]], { progress: { key: "day:0", done: ["40.5.1"] } });
  const a = tickParts(p, "day:0", [ps23], p.days[0], today()) as SequencePlan;
  assert.ok(a.progress!.done.includes("40.5.1"));
  assert.ok(a.progress!.done.includes("40.5"));
  assert.deepEqual(a.done, [0]);
});

test("a Psalm-and-Proverb day is marked on the day its ticks began", () => {
  const p: PpoPlan = {
    id: "q",
    kind: "ppo",
    name: "PPO",
    start: "2026-01-01",
    bible: "kjv",
    nextPsalm: 1,
    nextOther: [1, 1],
    otherFrom: "all",
    shortMonths: "last",
    doneDates: [],
    active: true,
  };
  const day: Part[] = [
    { b: 19, c: 1 },
    { b: 20, c: 5 },
    { b: 1, c: 1 },
  ];
  const a = tickParts(p, "2026-03-05", day, day, new Date(2026, 2, 6)) as PpoPlan;
  assert.deepEqual(a.doneDates, ["2026-03-05"]);
  assert.equal(a.nextPsalm, 2);
  // Ticked again: not marked twice.
  assert.deepEqual((tickParts(a, "2026-03-05", [day[0]], day, new Date(2026, 2, 6)) as PpoPlan).doneDates, ["2026-03-05"]);
});

test("the plan shown: the current one, else the first", () => {
  const a = seq([[gen]], { id: "a", active: false });
  const b = seq([[gen]], { id: "b", active: true });
  assert.equal(shownPlan([a, b])?.id, "b");
  assert.equal(shownPlan([a, { ...b, active: false }])?.id, "a");
  assert.equal(shownPlan([]), undefined);
});

test("behind: move the rest later, skip, or catch up", () => {
  const p = seq([[gen], [ps23], [matt], [across]], { start: ymd(addDays(today(), -2)), done: [0] });
  assert.equal(behind(p), 1);
  assert.deepEqual(missedDays(p), [1]);
  const moved = applyBehind(p, "move");
  assert.equal(moved.shift, 1);
  assert.equal(behind(moved), 0);
  const skipped = applyBehind(p, "skip");
  assert.deepEqual(skipped.skipped, [1]);
  assert.equal(behind(skipped), 0);
  assert.equal(applyBehind(p, "catchup"), p);
  // Nothing done or skipped is lost.
  assert.deepEqual(moved.done, [0]);
  assert.deepEqual(skipped.done, [0]);
});

test("which parts each Reading step reads", () => {
  const st = (kind: "reading" | "prayer", part?: number): PlanStep =>
    kind === "reading" ? { id: `r${part}`, kind, ...(part === undefined ? {} : { part }) } : { id: "p", kind };
  // One Reading step: the whole day.
  assert.deepEqual(readingPartsByStep([st("prayer"), st("reading")], 3), { byStep: [[], [0, 1, 2]], rest: [] });
  // A part of its own, and the rest after the last.
  assert.deepEqual(readingPartsByStep([st("reading", 1), st("prayer"), st("reading")], 3), { byStep: [[1], [], [0, 2]], rest: [] });
  assert.deepEqual(readingPartsByStep([st("reading", 0), st("reading", 5)], 3), { byStep: [[0], [1, 2]], rest: [] });
  // No Reading step: the day comes last.
  assert.deepEqual(readingPartsByStep([st("prayer")], 2), { byStep: [[]], rest: [0, 1] });
});

test("the reminder says the same everywhere", () => {
  assert.equal(REMINDER.time, "06:30");
  assert.equal(REMINDER.body("Psalm 23"), "Today: Psalm 23");
  assert.equal(REMINDER.body(), "Time for your Quiet Time.");
});
