// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Reading plans. A "sequence" plan is a fixed list of daily readings laid out on the calendar
// from a start date. The "ppo" plan (a Psalm, a Proverb and one more) has no end: Proverbs
// follows the date, while the Psalm and the other chapter move on each time a day is read.

import { book, BOOKS, isApocrypha, psalmLabel, type Ref } from "./bible.ts";
import type { HlColor } from "./marks.ts";
import { uid } from "./entries.ts";

/** One passage: whole chapters (c..c2), or a verse range when v is set. */
export interface Part {
  b: number;
  c: number;
  c2?: number;
  v?: number;
  v2?: number;
}

export interface SequencePlan {
  id: string;
  kind: "sequence";
  name: string;
  start: string; // YYYY-MM-DD
  bible: string;
  weekdaysOnly: boolean;
  days: Part[][];
  done: number[];
  /** The date each day was finished on, YYYY-MM-DD, for streaks: a date twice when two days were
   *  finished on it (catching up). Recorded from September 2026 on. */
  readDates?: string[];
  skipped: number[];
  /** Days the rest of the plan has been moved later by. */
  shift: number;
  /** Commentary whose note goes with each day (F. B. Meyer). */
  noteModule?: string;
  /** Devotionals read each day alongside the plan: e-Sword module ids, or online ones' (onlineDevotionals). */
  devotionals?: string[];
  /** Songs from the Music library, chosen for the day's reading; absent for none. */
  worship?: Worship;
  /** A closing verse, chosen by the assistant to wrap up the day's Quiet time (closing.ts). */
  closing?: boolean;
  /** Pray through the prayer list at the start of Quiet time. */
  prayer?: boolean;
  /** Parts of the current day ticked off so far (see progressKey). */
  progress?: Progress;
  /** A favourite passage read every day, at the very end of Quiet time (after the closing verse). */
  finale?: Part;
  /** Quiet time's steps, in order (planSteps); absent for the order made from the settings above. */
  steps?: PlanStep[];
  active: boolean;
}

/** Which day `done` belongs to, and the parts of it read: "43.3" for a chapter, a devotional's id. */
interface Progress {
  key: string;
  done: string[];
}

/** Worship songs in Quiet time: how many before the reading and how many after it (different
 *  songs each time). Older plans saved one count and where it went (`songs`, `when`). */
export interface Worship {
  before?: number;
  after?: number;
  songs?: number;
  when?: "before" | "after" | "both";
}

/** How many worship songs come before the reading and after it; 0 for none. */
export function worshipCounts(w: Worship | undefined): { before: number; after: number } {
  if (!w) return { before: 0, after: 0 };
  if (w.before !== undefined || w.after !== undefined) return { before: w.before ?? 0, after: w.after ?? 0 };
  const n = w.songs ?? 3;
  return { before: w.when !== "after" ? n : 0, after: w.when === "after" || w.when === "both" ? n : 0 };
}

export interface PpoPlan {
  id: string;
  kind: "ppo";
  name: string;
  start: string;
  bible: string;
  nextPsalm: number;
  /** Next "other" chapter as [book, chapter]. */
  nextOther: [number, number];
  otherFrom: "all" | "ot" | "nt";
  shortMonths: "last" | "skip";
  /** Dates read, YYYY-MM-DD. */
  doneDates: string[];
  devotionals?: string[];
  /** Songs from the Music library, chosen for the day's reading; absent for none. */
  worship?: Worship;
  closing?: boolean;
  prayer?: boolean;
  finale?: Part;
  steps?: PlanStep[];
  progress?: Progress;
  active: boolean;
}

export type Plan = SequencePlan | PpoPlan;

/** One step of Quiet time, as the user lays them out: any of them, as many as wanted, in any order. */
export type PlanStep = { id: string } &
  /** Pray through the prayer list. */
  (
    | { kind: "prayer" }
    /** Songs from the Music library chosen for the day's reading, different in each Worship step: praise
     *  songs, worship songs, or (with no style) either. */
    | { kind: "worship"; songs: number; style?: "praise" | "worship" }
    /** The day's reading from the plan: one of its parts (0 for the first), or with none all those no
     *  other Reading step has. Parts no step has are read after the last Reading step. */
    | { kind: "reading"; part?: number }
    /** A devotional's reading for the day: an e-Sword module's id, or an online one's. */
    | { kind: "devotional"; devotional: string }
    /** A verse chosen by the assistant to gather up the day (closing.ts). */
    | { kind: "closing" }
    /** A favourite passage, read every day. */
    | { kind: "passage"; passage: Part }
    /** A quiet pause, timed. */
    | { kind: "still"; minutes: number }
  );
export type StepKind = PlanStep["kind"];

/** Each kind of Quiet time step as every app names it: its name, what it's for, and its colour (one of
 *  the highlight colours, under its icon). Each app draws its own icon. */
export const STEP_KINDS: Record<StepKind, { name: string; blurb: string; colour: HlColor }> = {
  prayer: { name: "Prayer", blurb: "Pray through your prayer list", colour: "purple" },
  worship: { name: "Worship", blurb: "Songs chosen for today's reading", colour: "red" },
  reading: { name: "Reading", blurb: "From your plan: all of today's, or one part", colour: "blue" },
  devotional: { name: "Devotional", blurb: "From your library or online", colour: "green" },
  closing: { name: "Closing verse", blurb: "A verse that gathers up the day", colour: "yellow" },
  passage: { name: "Favourite passage", blurb: "The same passage every day", colour: "orange" },
  still: { name: "Be still", blurb: "A quiet pause, with a bell at the end", colour: "teal" },
};

/** What a step's name and note need from the app: a devotional's name, today's reading's parts. */
export interface StepNames {
  devotional: (id: string) => string;
  /** Today's reading's parts, as labelled ("Psalm 23"). */
  parts: string[];
}

/** A step's name in the list. */
export function stepName(x: PlanStep, n: StepNames): string {
  if (x.kind === "reading") return x.part === undefined ? "Today's reading" : (n.parts[x.part] ?? `Reading ${x.part + 1}`);
  if (x.kind === "devotional") return n.devotional(x.devotional);
  if (x.kind === "worship" && x.style === "praise") return "Praise";
  return STEP_KINDS[x.kind].name;
}

/** Under a Worship or Closing verse step with no Reading step for it to choose from. */
export const NEEDS_READING = "Needs a Reading step to choose from";

/** The line under a step's name, for the steps it's the same for everywhere ("" for the others, which
 *  each app says for itself: where the songs play, where the verse is chosen). */
export function stepNote(x: PlanStep, n: StepNames & { points: number; noReading?: boolean }): string {
  if ((x.kind === "worship" || x.kind === "closing") && n.noReading) return NEEDS_READING;
  switch (x.kind) {
    case "devotional":
      return dayTitle(today());
    case "prayer":
      return n.points ? `Pray through ${n.points} ${n.points === 1 ? "point" : "points"}` : "Your prayer list is empty";
    case "reading":
      return x.part === undefined ? n.parts.join(" · ") || "Today's chapters" : `Today's reading ${x.part + 1}`;
    case "passage":
      return psalmLabel(partLabel(x.passage));
    case "still":
      return `${x.minutes} ${x.minutes === 1 ? "minute" : "minutes"} of quiet`;
    default:
      return "";
  }
}

/** A new step's id. */
export const stepId = () => `st${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** A new step of a kind, as it starts: two songs, Proverbs 3:5–6, three minutes of quiet, the devotional given. */
export function newStep(kind: StepKind, devotional: string): PlanStep {
  const id = stepId();
  switch (kind) {
    case "worship":
      return { id, kind, songs: 2 };
    case "devotional":
      return { id, kind, devotional };
    case "passage":
      return { id, kind, passage: { b: 20, c: 3, v: 5, v2: 6 } };
    case "still":
      return { id, kind, minutes: 3 };
    default:
      return { id, kind };
  }
}

/** The steps with a new one after the step `after` (the one chosen), or at the end. */
export function withStepAdded(steps: PlanStep[], fresh: PlanStep, after?: string): PlanStep[] {
  const i = after === undefined ? -1 : steps.findIndex((x) => x.id === after);
  const at = i < 0 ? steps.length : i + 1;
  return [...steps.slice(0, at), fresh, ...steps.slice(at)];
}

/** The steps with one moved to place `to`, or null when that changes nothing. */
export function moveStep(steps: PlanStep[], id: string, to: number): PlanStep[] | null {
  const xs = [...steps];
  const from = xs.findIndex((x) => x.id === id);
  if (from < 0 || to < 0 || to >= xs.length || to === from) return null;
  const [x] = xs.splice(from, 1);
  xs.splice(to, 0, x);
  return xs;
}

/** About how long a step takes, in minutes; `parts`: how many parts today's reading has. */
export function stepMinutes(x: PlanStep, parts: number): number {
  switch (x.kind) {
    case "prayer":
      return 6;
    case "worship":
      return x.songs * 4;
    case "reading":
      return x.part === undefined ? Math.max(1, parts) * 5 : 5;
    case "devotional":
      return 5;
    case "closing":
    case "passage":
      return 1;
    case "still":
      return x.minutes;
  }
}
/** About how long the whole of Quiet time takes, in minutes. */
export const totalMinutes = (steps: PlanStep[], parts: number) => steps.reduce((n, x) => n + stepMinutes(x, parts), 0);

/** Ready-made orders of Quiet time's steps to start from, on the desktop and the phone. */
export const QUIET_PRESETS: { name: string; steps: () => PlanStep[] }[] = [
  {
    name: "Songs, reading, songs",
    steps: () => [
      { id: stepId(), kind: "worship", songs: 1 },
      { id: stepId(), kind: "prayer" },
      { id: stepId(), kind: "reading" },
      { id: stepId(), kind: "worship", songs: 2 },
      { id: stepId(), kind: "closing" },
    ],
  },
  { name: "Reading only", steps: () => [{ id: stepId(), kind: "reading" }] },
  {
    name: "Prayer and reading",
    steps: () => [
      { id: stepId(), kind: "still", minutes: 2 },
      { id: stepId(), kind: "prayer" },
      { id: stepId(), kind: "reading" },
      { id: stepId(), kind: "closing" },
    ],
  },
];

/** Quiet time's steps: the plan's own, or for a plan from before they could be laid out, the order its
 *  settings made: prayer, songs, the reading, devotionals, songs, closing verse, favourite passage. */
export function planSteps(p: Plan): PlanStep[] {
  if (p.steps) return p.steps;
  const w = worshipCounts(p.worship);
  const out: PlanStep[] = [];
  if (p.prayer) out.push({ id: "prayer", kind: "prayer" });
  if (w.before) out.push({ id: "worship", kind: "worship", songs: w.before });
  out.push({ id: "reading", kind: "reading" });
  for (const d of p.devotionals ?? []) out.push({ id: `dev-${d}`, kind: "devotional", devotional: d });
  if (w.after) out.push({ id: "worship-after", kind: "worship", songs: w.after });
  if (p.closing) out.push({ id: "closing", kind: "closing" });
  if (p.finale) out.push({ id: "finale", kind: "passage", passage: p.finale });
  return out;
}

/** The plan with these steps. The settings they replace are kept to match, for an older app reading
 *  the plan (synced from this one): its devotionals, prayer, songs before and after the first reading,
 *  closing verse and favourite passage. */
export function withSteps(p: Plan, steps: PlanStep[]): Plan {
  const first = steps.findIndex((x) => x.kind === "reading");
  const songs = (before: boolean) =>
    steps.reduce((n, x, i) => n + (x.kind === "worship" && (first < 0 || i < first) === before ? x.songs : 0), 0);
  const before = songs(true),
    after = songs(false);
  const passage = steps.find((x) => x.kind === "passage");
  return {
    ...p,
    steps,
    devotionals: steps.flatMap((x) => (x.kind === "devotional" ? [x.devotional] : [])),
    prayer: steps.some((x) => x.kind === "prayer") || undefined,
    closing: steps.some((x) => x.kind === "closing") || undefined,
    worship: before || after ? { before, after } : undefined,
    finale: passage?.kind === "passage" ? passage.passage : undefined,
  };
}

// ---------- dates ----------

export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseYmd = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
/** A reading day starts at 4am, not midnight: a late-night Quiet time counts for the day before. */
const DAY_STARTS_AT = 4;
/** Midnight of the reading day it is now (or was at `at`, a time in milliseconds). */
export const today = (at = Date.now()) => {
  const d = new Date(at - DAY_STARTS_AT * 3_600_000);
  d.setHours(0, 0, 0, 0);
  return d;
};
export const fmtDay = (d: Date, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) =>
  d.toLocaleDateString("en-GB", opts);
export const fmtLong = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** The calendar date of plan day i. */
export function dateOf(p: SequencePlan, i: number): Date {
  let d = parseYmd(p.start);
  let n = i + p.shift;
  if (!p.weekdaysOnly) return addDays(d, n);
  while (isWeekend(d)) d = addDays(d, 1);
  while (n > 0) {
    d = addDays(d, 1);
    if (!isWeekend(d)) n--;
  }
  return d;
}

/** Which plan day falls on the date (clamped to the plan), or -1 before it starts. */
export const indexOn = (p: SequencePlan, date: Date) => Math.min(dayOn(p, date), p.days.length - 1);
/** How many plan days come before the date: every day once the plan's end has passed. */
export const dueBefore = (p: SequencePlan, date: Date) => Math.max(0, Math.min(dayOn(p, date), p.days.length));
function dayOn(p: SequencePlan, date: Date): number {
  const start = parseYmd(p.start);
  if (date < start) return -1;
  let n: number;
  if (!p.weekdaysOnly) n = Math.round((date.getTime() - start.getTime()) / 86400000);
  else {
    n = 0;
    for (let d = new Date(start); d < date; d = addDays(d, 1)) if (!isWeekend(d)) n++;
    if (isWeekend(date)) n--;
  }
  return n - p.shift;
}

export const firstUndone = (p: SequencePlan) => p.days.findIndex((_, i) => !p.done.includes(i) && !p.skipped.includes(i));
/** How many readings due by today are not read. */
export function behind(p: SequencePlan): number {
  const due = dueBefore(p, today());
  let n = 0;
  for (let i = 0; i < due; i++) if (!p.done.includes(i) && !p.skipped.includes(i)) n++;
  return n;
}

// ---------- labels ----------

export function partRef(x: Part): Ref {
  if (x.v)
    return {
      book: x.b,
      chapter: x.c,
      verse: x.v,
      to: x.v2,
      toChapter: x.c2 && x.c2 !== x.c ? x.c2 : undefined,
    };
  return { book: x.b, chapter: x.c };
}

export function partLabel(x: Part): string {
  const b = book(x.b).name;
  if (x.v) {
    if (x.c2 && x.c2 !== x.c) return `${b} ${x.c}:${x.v}–${x.c2}:${x.v2}`;
    return `${b} ${x.c}:${x.v}${x.v2 && x.v2 !== x.v ? "–" + x.v2 : ""}`;
  }
  return x.c2 && x.c2 !== x.c ? `${b} ${x.c}–${x.c2}` : `${b} ${x.c}`;
}
export const dayLabel = (parts: Part[]) => parts.map(partLabel).join(", ");

/** A reference as a part: "Proverbs 3:5-6", "Psalm 23". */
export const refPart = (r: Ref): Part =>
  r.verse
    ? { b: r.book, c: r.chapter, v: r.verse, v2: r.to, ...(r.toChapter && r.toChapter !== r.chapter ? { c2: r.toChapter } : {}) }
    : { b: r.book, c: r.chapter };

/** Whole chapters as parts, merging runs in the same book: Genesis 1, 2, 3 → Genesis 1–3. */
function chaptersToParts(chs: [number, number][]): Part[] {
  const out: Part[] = [];
  for (const [b, c] of chs) {
    const last = out[out.length - 1];
    if (last && last.b === b && (last.c2 ?? last.c) === c - 1 && !last.v) last.c2 = c;
    else out.push({ b, c });
  }
  return out;
}

// ---------- building ----------

export type Sizes = [number, number, number][]; // book, chapter, verses

/** Split chapters into `days` days of similar length, never cutting a chapter. */
export function balanced(chs: Sizes, days: number): Part[][] {
  const total = chs.reduce((n, c) => n + c[2], 0);
  const out: [number, number][][] = Array.from({ length: days }, () => []);
  let cum = 0;
  for (const [b, c, v] of chs) {
    const d = Math.min(days - 1, Math.floor(((cum + v / 2) * days) / total));
    out[d].push([b, c]);
    cum += v;
  }
  return out.filter((d) => d.length).map(chaptersToParts);
}

export function perDay(chs: Sizes, n: number): Part[][] {
  const out: Part[][] = [];
  for (let i = 0; i < chs.length; i += n) out.push(chaptersToParts(chs.slice(i, i + n).map(([b, c]) => [b, c])));
  return out;
}

/** One OT and one NT chapter a day, until both run out. */
export function paired(chs: Sizes): Part[][] {
  const ot = chs.filter((c) => c[0] <= 39),
    nt = chs.filter((c) => c[0] >= 40);
  const out: Part[][] = [];
  for (let i = 0; i < Math.max(ot.length, nt.length); i++) {
    const day: [number, number][] = [];
    if (ot[i]) day.push([ot[i][0], ot[i][1]]);
    if (nt[i]) day.push([nt[i][0], nt[i][1]]);
    out.push(chaptersToParts(day));
  }
  return out;
}

/** A plan's chapters: the Protestant canon's, not a Bible's apocryphal ones (Esther 11–16, Daniel 13–14). */
export const chaptersOf = (sizes: Sizes, books: number[]) => sizes.filter((s) => books.includes(s[0]) && !isApocrypha(s[0], s[1]));

// ---------- the Psalm, Proverb and one more plan ----------

const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

/** Proverbs chapters for a date: the day of the month, plus the leftovers on the last day of a short month. */
function proverbsFor(d: Date, shortMonths: "last" | "skip"): [number, number] {
  const day = d.getDate();
  const dim = daysInMonth(d);
  if (shortMonths === "last" && day === dim && dim < 31) return [day, 31];
  return [day, day];
}

function otherBooks(from: PpoPlan["otherFrom"]): number[] {
  return BOOKS.map((b) => b.n).filter((n) => n !== 19 && n !== 20 && (from === "all" || (from === "ot" ? n <= 39 : n >= 40)));
}

function nextOtherAfter(cur: [number, number], from: PpoPlan["otherFrom"]): [number, number] {
  const bs = otherBooks(from);
  const [b, c] = cur;
  if (c < book(b).chapters) return [b, c + 1];
  const i = bs.indexOf(b);
  return [bs[(i + 1) % bs.length] ?? bs[0], 1];
}

/** The chapter before `cur` in the "other" reading order: the inverse of nextOtherAfter. */
function prevOtherBefore(cur: [number, number], from: PpoPlan["otherFrom"]): [number, number] {
  const bs = otherBooks(from);
  const [b, c] = cur;
  if (c > 1) return [b, c - 1];
  const i = bs.indexOf(b);
  const pb = bs[(i - 1 + bs.length) % bs.length] ?? bs[0];
  return [pb, book(pb).chapters];
}

function ppoReading(p: PpoPlan, d: Date): Part[] {
  const [p1, p2] = proverbsFor(d, p.shortMonths);
  return [{ b: 19, c: p.nextPsalm }, p1 === p2 ? { b: 20, c: p1 } : { b: 20, c: p1, c2: p2 }, { b: p.nextOther[0], c: p.nextOther[1] }];
}

/** What a Psalm-and-Proverb plan read on each date it was read (YYYY-MM-DD), worked back from where
 *  it is now: each day read moved the psalm and the other chapter on by one. */
export function ppoHistory(p: PpoPlan): Map<string, Part[]> {
  const dates = [...new Set(p.doneDates)].sort();
  const out = new Map<string, Part[]>();
  let psalm = p.nextPsalm,
    other = p.nextOther;
  for (let i = dates.length - 1; i >= 0; i--) {
    psalm = ((psalm + 148) % 150) + 1;
    other = prevOtherBefore(other, p.otherFrom);
    out.set(dates[i], ppoReading({ ...p, nextPsalm: psalm, nextOther: other }, parseYmd(dates[i])));
  }
  return out;
}

/** The PPO readings for the coming days, assuming each day is read. */
export function ppoPreview(p: PpoPlan, from: Date, n: number): { date: Date; parts: Part[] }[] {
  const out = [];
  let psalm = p.nextPsalm,
    other = p.nextOther;
  for (let i = 0; i < n; i++) {
    const d = addDays(from, i);
    out.push({ date: d, parts: ppoReading({ ...p, nextPsalm: psalm, nextOther: other }, d) });
    psalm = (psalm % 150) + 1;
    other = nextOtherAfter(other, p.otherFrom);
  }
  return out;
}

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
/** A day as a devotional's title: "September 24". */
export const dayTitle = (d: Date) => `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`;

/** A devotional read online: its page is shown in the reading column (WebPage), or with `window`
 *  in a window of its own, for a site that won't be shown inside another. */
export interface OnlineDevotional {
  id: string;
  title: string;
  url: (d: Date) => string;
  window?: boolean;
  /** For a site whose address can't say the day: links on its page to the day's reading match
   *  this (a regular expression for the address), and the first is followed (frame.js). */
  follow?: string;
  /** Where on the day's page its reading starts (a CSS selector): known, so a Quiet time with
   *  audio reads it aloud by itself, as it does the Bible. */
  start?: string;
  /** The page isn't scrolled while what was in view when reading began is read: for a page whose
   *  opening fades as it scrolls (Our Daily Bread's verse, over its picture). */
  still?: boolean;
  /** Added by the user (a WebDevotional). */
  own?: boolean;
}

/** A devotional website the user added. Its address may hold today's date: {yyyy}, {yy}, {mm},
 *  {m}, {dd}, {d}, {month} ("september") and {mon} ("sep"). */
export interface WebDevotional {
  id: string;
  title: string;
  url: string;
  window?: boolean;
}

/** The address typed for a website of the user's own, as it's kept (https:// put on when it's left
 *  off), or why it can't be: only https is opened. */
export function webAddress(typed: string): { address: string; error?: string } {
  const t = typed.trim();
  const address = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  return address.startsWith("http://") ? { address, error: "The address must start with https://" } : { address };
}

/** A website of the user's own, new: one that won't be shown inside the app (`frameable` false) opens on its own. */
export const newWebsite = (title: string, address: string, frameable: boolean): WebDevotional => ({
  id: `web:${uid()}`,
  title: title.trim(),
  url: address,
  ...(frameable ? {} : { window: true }),
});

/** Under the address box of a new website. */
export const WEB_DATE_HINT = "For a page that changes address each day, put {yyyy}, {mm} and {dd} where today's date goes.";

/** How large an online devotional's page can be shown: 1 is its own size. */
export const WEB_ZOOM = { min: 0.5, max: 2.5, step: 0.1 };
/** The page's size one step larger (`d` 1) or smaller (-1), kept within WEB_ZOOM. */
export const zoomed = (z: number, d: 1 | -1) =>
  Math.min(WEB_ZOOM.max, Math.max(WEB_ZOOM.min, Math.round((z + d * WEB_ZOOM.step) * 10) / 10));

/** An address with today's date put in for its placeholders. */
export function fillDate(url: string, d: Date): string {
  const month = MONTH_NAMES[d.getMonth()].toLowerCase();
  const two = (n: number) => String(n).padStart(2, "0");
  const parts: Record<string, string> = {
    yyyy: String(d.getFullYear()),
    yy: two(d.getFullYear() % 100),
    mm: two(d.getMonth() + 1),
    m: String(d.getMonth() + 1),
    dd: two(d.getDate()),
    d: String(d.getDate()),
    month,
    mon: month.slice(0, 3),
  };
  return url.replace(/\{(yyyy|yy|mm|m|dd|d|month|mon)\}/gi, (_, k: string) => parts[k.toLowerCase()]);
}

/** The online devotionals there are: the app's own, then the user's. */
export const onlineDevotionals = (own: WebDevotional[] = []): OnlineDevotional[] => [
  ...ONLINE_DEVOTIONALS,
  ...own.map((w) => ({ id: w.id, title: w.title, url: (d: Date) => fillDate(w.url, d), window: w.window, own: true })),
];

export const ONLINE_DEVOTIONALS: OnlineDevotional[] = [
  {
    id: "online:odb",
    title: "Our Daily Bread",
    url: () => "https://www.odbm.org/en/devotionals",
    // Its list, newest first: today's is the first link to one.
    follow: "/en/devotionals/devotional-category/[a-z0-9-]+/?$",
    start: "h1",
    still: true,
  },
  {
    id: "online:heartlight",
    title: "Heartlight",
    url: (d) => `https://www.heartlight.org/cgi-shl/todaysverse.cgi?day=${ymd(d).replace(/-/g, "")}&ver=niv`,
    start: ".subpage-head h1",
  },
];

/** The day being read: a sequence plan's next unread day, a Psalm-and-Proverb plan's date. */
export function progressKey(p: Plan, d: Date): string {
  return p.kind === "sequence" ? `day:${firstUndone(p)}` : ymd(d);
}

/** Parts of the day already ticked off. */
export const doneToday = (p: Plan, key: string): string[] => (p.progress?.key === key ? p.progress.done : []);

/** A part's keys among the day's ticks: one for each of its chapters ("1.1", "1.2", "1.3" for Genesis
 *  1–3), a verse range under its chapter's. Every app ticks and reads these. */
export const partKeys = (x: Part): string[] => Array.from({ length: Math.max(1, (x.c2 ?? x.c) - x.c + 1) }, (_, k) => `${x.b}.${x.c + k}`);

/** Whether a part of the day is ticked: all its chapters are, or it was ticked by a phone from before
 *  the keys were shared, which ticked a verse range as one key with its first verse ("40.5.1"). */
export const partTicked = (x: Part, done: string[]): boolean =>
  partKeys(x).every((k) => done.includes(k)) || (!!x.v && done.includes(`${x.b}.${x.c}.${x.v}`));

/** The day's ticks with the keys of every part ticked the older way added: nothing is taken out. */
export const withPartKeys = (done: string[], dayParts: Part[]): string[] =>
  Array.from(new Set([...done, ...dayParts.filter((x) => partTicked(x, done)).flatMap(partKeys)]));

/** Ticks off whole parts of the day (tickPart, for each chapter of each), marking the day read once
 *  every part of `dayParts` is. */
export function tickParts(p: Plan, key: string, parts: Part[], dayParts: Part[], d: Date): Plan {
  const keys = parts.flatMap(partKeys);
  const last = keys.pop();
  if (!last) return p;
  const done = Array.from(new Set([...withPartKeys(doneToday(p, key), dayParts), ...keys]));
  return tickPart({ ...p, progress: { key, done } }, key, last, dayParts.flatMap(partKeys), d);
}

/** Marks the day read: the next unread day of a sequence, or the date of a Psalm-and-Proverb plan. */
export function markDayRead(p: Plan, d: Date): Plan {
  if (p.kind === "ppo") return markPpoRead(p, d);
  const i = firstUndone(p);
  if (i < 0 || p.done.includes(i)) return p;
  return { ...p, done: [...p.done, i], readDates: [...(p.readDates ?? []), ymd(d)] };
}

/** Undoes today's "mark as read": the date comes off, the plan steps back to where it was, and the
 *  parts ticked today are unticked (they would otherwise mark the day read again). */
export function unmarkDayRead(p: Plan, d: Date): Plan {
  const k = ymd(d);
  // The key the day's ticks were saved under: for a sequence, the day being unmarked (the last
  // marked), not the next unread one it would be while that day still counts as read.
  const key = p.kind === "sequence" ? `day:${p.done[p.done.length - 1]}` : progressKey(p, d);
  const progress = p.progress?.key === key ? undefined : p.progress;
  if (p.kind === "ppo") {
    if (!p.doneDates.includes(k)) return p;
    return {
      ...p,
      nextPsalm: ((p.nextPsalm + 148) % 150) + 1,
      nextOther: prevOtherBefore(p.nextOther, p.otherFrom),
      doneDates: p.doneDates.filter((x) => x !== k),
      progress,
    };
  }
  if (!p.readDates?.includes(k) || !p.done.length) return p;
  // One of the date's entries comes off: another day finished today still counts it.
  const at = p.readDates.lastIndexOf(k);
  return { ...p, done: p.done.slice(0, -1), readDates: [...p.readDates.slice(0, at), ...p.readDates.slice(at + 1)], progress };
}

/** Whether today was marked read (a sequence plan only knows this for days marked since dates were recorded). */
export const readOn = (p: Plan, d: Date) => (p.kind === "ppo" ? p.doneDates : (p.readDates ?? [])).includes(ymd(d));

export interface Streak {
  /** Days in a row up to today, or up to yesterday while today isn't read yet. */
  current: number;
  best: number;
  /** Of the last seven reading days (weekdays only, for a weekdays plan), how many were read. */
  week: number;
  /** Whether today is read. */
  today: boolean;
}

/** Streaks from the dates a plan was read on. A weekdays-only plan doesn't break on weekends. */
export function streak(p: Plan, now = today()): Streak {
  const dates = new Set(p.kind === "ppo" ? p.doneDates : (p.readDates ?? []));
  const counts = (d: Date) => !(p.kind === "sequence" && p.weekdaysOnly && isWeekend(d));
  const prev = (d: Date) => {
    let x = addDays(d, -1);
    while (!counts(x)) x = addDays(x, -1);
    return x;
  };
  const read = (d: Date) => dates.has(ymd(d));
  let day = counts(now) ? now : prev(now);
  const isToday = read(now);
  if (!read(day)) day = prev(day);
  let current = 0;
  while (read(day)) {
    current++;
    day = prev(day);
  }
  let best = 0;
  const sorted = [...dates].sort();
  let run = 0,
    last: Date | null = null;
  for (const s of sorted) {
    const d = parseYmd(s);
    if (!counts(d)) continue;
    run = last && ymd(prev(d)) === ymd(last) ? run + 1 : 1;
    best = Math.max(best, run);
    last = d;
  }
  let week = 0;
  for (let i = 0, d = counts(now) ? now : prev(now); i < 7; i++, d = prev(d)) if (read(d)) week++;
  return { current, best: Math.max(best, current), week, today: isToday };
}

/**
 * Ticks off one part of the day. When every Bible part in `bibleParts` is read, the day is marked
 * read too, once. `key` is the day the session started on, so marking cannot run into the next day:
 * a Psalm-and-Proverb session finished after midnight marks the day it began.
 */
export function tickPart(p: Plan, key: string, part: string, bibleParts: string[], d: Date): Plan {
  const done = Array.from(new Set([...doneToday(p, key), part]));
  let next: Plan = { ...p, progress: { key, done } };
  const dayRead = p.kind === "ppo" ? p.doneDates.includes(key) : p.done.includes(+key.slice(4));
  if (!dayRead && bibleParts.length && bibleParts.every((x) => done.includes(x)))
    next = markDayRead(next, p.kind === "ppo" ? parseYmd(key) : d);
  return next;
}

/** The days after `today`. Until today is marked read the plan has not moved on, so skip today's chapters. */
export function ppoUpcoming(p: PpoPlan, today: Date, n: number): { date: Date; parts: Part[] }[] {
  return p.doneDates.includes(ymd(today)) ? ppoPreview(p, addDays(today, 1), n) : ppoPreview(p, today, n + 1).slice(1);
}

export function markPpoRead(p: PpoPlan, d: Date): PpoPlan {
  const k = ymd(d);
  if (p.doneDates.includes(k)) return p;
  return { ...p, nextPsalm: (p.nextPsalm % 150) + 1, nextOther: nextOtherAfter(p.nextOther, p.otherFrom), doneDates: [...p.doneDates, k] };
}

// ---------- summary for the sidebar ----------

export interface Today {
  label: string;
  progress: string;
  pct: number;
  parts: Part[];
}

export function current(plans: Plan[]): Plan | undefined {
  return plans.find((p) => p.active);
}

/** The plan Quiet time shows: the current one, or with none current (paused, or the current one
 *  deleted) the first, shown as paused. */
export const shownPlan = (plans: Plan[]): Plan | undefined => current(plans) ?? plans[0];

// ---------- catching up ----------

/** The days due before today that are neither read nor skipped. */
export function missedDays(p: SequencePlan, now = today()): number[] {
  const due = dueBefore(p, now);
  return p.days.map((_, i) => i).filter((i) => i < due && !p.done.includes(i) && !p.skipped.includes(i));
}
/** The rest of the plan moved later by as many days as it is behind. */
export const movedLater = (p: SequencePlan): SequencePlan => ({ ...p, shift: p.shift + behind(p) });
/** The missed days marked as skipped. */
export const skipMissed = (p: SequencePlan): SequencePlan => ({ ...p, skipped: [...p.skipped, ...missedDays(p)] });

export type BehindChoice = "move" | "catchup" | "skip";

/** What to do about a plan that's behind, as every app offers it: the heading, the days missed, and
 *  each choice with what it would do. */
export function behindChoices(p: SequencePlan): {
  title: string;
  missed: string;
  choices: { id: BehindChoice; name: string; meta: string }[];
} {
  const late = behind(p);
  const missed = missedDays(p);
  const oldEnd = dateOf(p, p.days.length - 1);
  const newEnd = dateOf(movedLater(p), p.days.length - 1);
  return {
    title: late ? `You're ${late} reading${late === 1 ? "" : "s"} behind` : "You're up to date",
    missed: missed.length
      ? `missed ${missed
          .slice(0, 4)
          .map((i) => dayLabel(p.days[i]))
          .join(", ")}${missed.length > 4 ? "…" : ""}`
      : "",
    choices: [
      {
        id: "move",
        name: "Move the rest later",
        meta: late
          ? `Carry on from ${dayLabel(p.days[missed[0]])} today. The plan now finishes ${fmtLong(newEnd)} instead of ${fmtLong(oldEnd)}.`
          : "You're up to date. Nothing to move.",
      },
      { id: "catchup", name: "Catch up", meta: "Keep the dates and read the missed days alongside today's. Tick them off as you go." },
      {
        id: "skip",
        name: "Skip them",
        meta: `Mark ${missed.length} missed reading${missed.length === 1 ? "" : "s"} as skipped. They stay in the calendar so you can read them any time.`,
      },
    ],
  };
}

/** The plan after a choice (unchanged for catching up, which keeps the dates). */
export const applyBehind = (p: SequencePlan, c: BehindChoice): SequencePlan =>
  c === "move" ? movedLater(p) : c === "skip" ? skipMissed(p) : p;

// ---------- wording ----------

/** Quiet time's words, the same in every app. */
export const WORDS = {
  read: "Read",
  /** Once some of the day is ticked off. */
  carryOn: "Continue",
  readAudio: "Read with audio",
  markRead: "Mark as read",
  markUnread: "Mark as unread",
  pause: "Pause plan",
  resume: "Resume plan",
  paused: "Paused",
  previous: "Previous part",
  end: "End Quiet time",
  finish: "Finish",
  done: "Quiet time done",
  next: (label: string) => `Next: ${label}`,
  partOf: (i: number, n: number) => `Part ${i} of ${n}`,
  behind: (n: number) => `${n} behind · catch up…`,
  readIn: (sec: number) => `Read aloud in ${sec}s`,
  readNow: "Read now",
  noLyrics: "No lyrics found for this song",
  song: (name: string, artist: string) => (artist ? `${name} — ${artist}` : name),
  nextPlan: "Carry on with another plan?",
  nextPlanNote: "Choose one to make it your current plan. The others stay paused.",
  notNow: "Not now",
  /** Beside an online devotional that isn't shown inside the app's own page. */
  ownView: "opens on its own",
  total: (min: number) => `about ${min} min`,
};

/** The streak under a plan's progress, in words: the run ("3 days"), the best one, how many of the last
 *  seven, whether today would keep the run going, and all of it as one line. */
export function streakWords(p: Plan, st = streak(p)): { current: string; best: string; week: string; keep: boolean; line: string } {
  const unit = p.kind === "sequence" && p.weekdaysOnly ? "weekday" : "day";
  const days = (n: number) => `${n} ${n === 1 ? unit : unit + "s"}`;
  const keep = !!st.current && !st.today;
  const week = `of the last 7 ${unit}s`;
  return {
    current: days(st.current),
    best: days(st.best),
    week,
    keep,
    line: `${days(st.current)} in a row${keep ? " · read today to keep it going" : ""} · Best ${days(st.best)} · ${st.week} ${week}`,
  };
}

/** The daily reminder, the same on every device: when it's first set for, and what it says. */
export const REMINDER = {
  time: "06:30",
  title: "Quiet Time",
  /** `reading`: today's, when it's known. */
  body: (reading?: string) => (reading ? `Today: ${reading}` : "Time for your Quiet Time."),
};

/** Seconds to read a card before what follows starts: about three words a second, 8 to 40. */
export const readTime = (text: string) => Math.min(40, Math.max(8, Math.round(text.split(/\s+/).filter(Boolean).length / 3) + 3));

/** Seconds as minutes and seconds: "2:05". */
export const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

/** Which of the day's parts (by index) each of the plan's steps reads: a Reading step its own, or with
 *  none all that no other Reading step has; whatever is left over goes to the last Reading step. Other
 *  steps get none. With no Reading step at all, `rest` is the whole day, read last. */
export function readingPartsByStep(steps: PlanStep[], count: number): { byStep: number[][]; rest: number[] } {
  const all = Array.from({ length: count }, (_, i) => i);
  const claimed = new Set(steps.flatMap((x) => (x.kind === "reading" && x.part !== undefined ? [x.part] : [])));
  const given = new Set<number>();
  const take = (ix: number[]) => ix.filter((i) => i < count && !given.has(i) && given.add(i));
  const last = steps.map((x) => x.kind).lastIndexOf("reading");
  const byStep = steps.map((x, i) => {
    if (x.kind !== "reading") return [];
    const own = take(x.part !== undefined ? [x.part] : all.filter((k) => !claimed.has(k)));
    return i === last ? [...own, ...take(all)] : own;
  });
  return { byStep, rest: last < 0 ? all : [] };
}

export function todayFor(p: Plan): Today {
  if (p.kind === "ppo") {
    const done = p.doneDates.includes(ymd(today()));
    // Marking the day moved the psalm and other chapter on; a day that's read shows what was read.
    const read = done ? { ...p, nextPsalm: ((p.nextPsalm + 148) % 150) + 1, nextOther: prevOtherBefore(p.nextOther, p.otherFrom) } : p;
    const parts = ppoReading(read, today());
    const bs = otherBooks(p.otherFrom);
    const total = bs.reduce((n, b) => n + book(b).chapters, 0);
    let pos = 0;
    for (const b of bs) {
      if (b === p.nextOther[0]) {
        pos += p.nextOther[1] - 1;
        break;
      }
      pos += book(b).chapters;
    }
    return {
      label: parts.map((x) => psalmLabel(partLabel(x))).join(" · "),
      progress: done ? "read today" : `day ${p.doneDates.length + 1}`,
      pct: Math.round((pos / total) * 100),
      parts,
    };
  }
  const i = firstUndone(p);
  const idx = i < 0 ? p.days.length - 1 : i;
  const parts = p.days[idx] ?? [];
  return {
    label: i < 0 ? "Finished" : dayLabel(parts),
    progress: `day ${idx + 1} of ${p.days.length}`,
    pct: Math.round((p.done.length / p.days.length) * 100),
    parts,
  };
}

export function todayReading(app: { plans: Plan[] }): Today | null {
  const p = current(app.plans);
  return p ? todayFor(p) : null;
}

/** Today's reading in a plan, or null without a plan or once a sequence plan is finished. */
export function todayIfOngoing(p: Plan | undefined): Today | null {
  return p && !(p.kind === "sequence" && firstUndone(p) < 0) ? todayFor(p) : null;
}

// Starting a plan, the same on every device: the plans to choose from, and a new one built from a
// choice. Each app loads a Bible's chapter sizes and Meyer's passages its own way, and says how.

export type PlanChoice = "ppo" | "year" | "nt90" | "gospels" | "meyer";

/** The plans to start from, in the order they're offered. Meyer's needs his notes in the library. */
export const PLAN_CHOICES: { id: PlanChoice; name: string; meta: string; group: string }[] = [
  {
    id: "ppo",
    name: "Psalm, Proverb and one more",
    meta: "3 chapters a day · Proverbs by the date · the rest in order, round and round",
    group: "Through the Bible",
  },
  { id: "year", name: "The whole Bible in a year", meta: "365 days of similar length", group: "Through the Bible" },
  { id: "nt90", name: "New Testament in 90 days", meta: "90 days of similar length", group: "Through the Bible" },
  { id: "gospels", name: "The Gospels, a chapter a day", meta: "89 days", group: "Through the Bible" },
  {
    id: "meyer",
    name: "F. B. Meyer, Through the Bible Day by Day",
    meta: "a passage a day, each with his note",
    group: "From your library",
  },
];

/** How a new plan is set up; what's left out is as the desktop's picker starts. */
export interface PlanSetup {
  bible: string;
  /** Its first day, "2026-01-01" (today when left out). */
  start?: string;
  weekdaysOnly?: boolean;
  /** Psalm, Proverb and one more: the psalm to start at, and the "one more" (book and chapter). */
  psalm?: number;
  other?: [number, number];
  otherFrom?: PpoPlan["otherFrom"];
  shortMonths?: PpoPlan["shortMonths"];
}

/** A new plan from a choice, active, with a new id. */
export async function buildPlan(
  choice: PlanChoice,
  o: PlanSetup,
  load: { sizes: (bible: string) => Promise<Sizes>; meyer: () => Promise<[number, number, number, number, number][]> },
): Promise<Plan> {
  const id = uid();
  const start = o.start ?? ymd(today());
  if (choice === "ppo")
    return {
      id,
      kind: "ppo",
      name: "Psalm, Proverb and one more",
      start,
      bible: o.bible,
      nextPsalm: o.psalm ?? 1,
      nextOther: o.other ?? [1, 1],
      otherFrom: o.otherFrom ?? "all",
      shortMonths: o.shortMonths ?? "last",
      doneDates: [],
      active: true,
    };
  const base = {
    id,
    kind: "sequence" as const,
    start,
    bible: o.bible,
    weekdaysOnly: !!o.weekdaysOnly,
    done: [],
    skipped: [],
    shift: 0,
    active: true,
  };
  if (choice === "meyer") {
    const ranges = await load.meyer();
    return {
      ...base,
      name: "Through the Bible Day by Day",
      noteModule: "meyer",
      days: ranges.map(([b, cb, vb, ce, ve]) => [{ b, c: cb, v: vb, c2: ce, v2: ve }]),
    };
  }
  const s = await load.sizes(o.bible);
  if (choice === "year") return { ...base, name: "The whole Bible in a year", days: balanced(s, 365) };
  if (choice === "nt90")
    return {
      ...base,
      name: "New Testament in 90 days",
      days: balanced(
        chaptersOf(
          s,
          BOOKS.filter((b) => b.n >= 40 && b.n <= 66).map((b) => b.n),
        ),
        90,
      ),
    };
  return { ...base, name: "The Gospels, a chapter a day", days: perDay(chaptersOf(s, [40, 41, 42, 43]), 1) };
}

/** The plans with a new one as the current one: the one before kept paused, or (`keep` false) removed. */
export const withPlanStarted = (ps: Plan[], p: Plan, keep = true): Plan[] => [
  ...ps.filter((x) => keep || !x.active).map((x) => ({ ...x, active: false })),
  { ...p, active: true },
];
