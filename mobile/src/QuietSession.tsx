// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Quiet time on the phone, as on the desktop (src/QuietTime.tsx): the day's steps in the plan's order
// (plans.ts planSteps), each opened in turn under a bar with Back, Next and End. With Listen, each part
// read aloud goes on to the next by itself. Worship's songs and the closing verse are chosen on the
// computer (from its Music library, by its AI assistant): once it has chosen today's and they've synced,
// the songs play here and the verse is shown; until then those steps are left out. The day's reading is
// ticked off part by part as it's passed, under the keys every app uses (plans.ts partKeys).

import { READ_START } from "../../src/reading";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PrayThrough } from "../../src/PrayerBoard";
import { prayingNow } from "../../src/prayer";
import { useStill } from "../../src/still";
import { saved } from "./api";
import { tell } from "./clip";
import { todayTitle } from "./DocView";
import { Icon } from "./icons";
import { player, type PlanStretch } from "./player";
import {
  onlineDevotionals,
  doneToday,
  mmss,
  Part,
  partLabel,
  partRef,
  partTicked,
  Plan,
  planSteps,
  progressKey,
  psalmLabel,
  readingPartsByStep,
  readTime,
  tickParts,
  today,
  todayFor,
  WORDS,
  ymd,
} from "./plansShared";
import type { DayPicks } from "../../src/sync";
import { ANDROID, IOS, worshipStore } from "./worshipStore";
import { music, useWorshipControls, WorshipPage, worshipNext, worshipToggle } from "./WorshipPage";
import { plansStore } from "./plansStore";
import { prayerStore, usePrayer } from "./prayerStore";
import { readChapter } from "./PrayerScreen";
import type { Jump } from "./Search";
import { closeWebDevotional, openWebDevotional } from "./WebPage";
import { webStore } from "./webStore";
import type { Module } from "./api";
import type { Ref } from "../../src/bible";

/** One part of the phone's Quiet time. */
type Step = { label: string } &
  /** Some of the day's reading; `every`: the favourite passage rather than the plan's. */
  (
    | { kind: "reading"; parts: Part[]; every?: boolean }
    | { kind: "doc"; module: string }
    | { kind: "web"; id: string }
    | { kind: "prayer" }
    | { kind: "still"; minutes: number }
    /** The songs the computer chose for a Worship step today, played in Music (iPhone and iPad) or Apple Music (Android). */
    | { kind: "worship"; songs: DayPicks["songs"]; intro?: string }
    /** The passage the computer chose to close the day with, and why (or, the blessing, why it closes instead). */
    | { kind: "closing"; part: Part; why?: string; note?: string }
  );

interface Session {
  planId: string;
  steps: Step[];
  i: number;
  audio: boolean;
  /** The reading day it began on (progressKey) and when, as the desktop's session keeps them: one that
   *  runs past 4am still ticks the day it began. */
  dayKey: string;
  started: number;
  /** That day's parts. */
  dayParts: Part[];
  /** The Bible it's read in: the plan's, when it's in the library, or the one being read. */
  bible: string;
  /** Changes for each step opened, so one opened again starts afresh. */
  n: number;
}
let session: Session | null = null;
const watchers = new Set<() => void>();
const put = (s: Session | null) => {
  session = s;
  watchers.forEach((w) => w());
};
const useSession = () =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => watchers.delete(f);
    },
    () => session,
  );

/** Quiet time's current step, counted up as each opens (0 when there is none), for keeping the screen awake. */
export const useQuietStep = () => useSession()?.n ?? 0;

/** Today's steps as the phone goes through them: the plan's, less those it can't do. */
export function phoneSteps(plan: Plan, modules: Module[]): Step[] {
  const parts = todayFor(plan).parts;
  const steps = planSteps(plan);
  const online = onlineDevotionals(webStore.get().sites);
  // Which parts each Reading step reads, as on the computer (plans.ts).
  const reads = readingPartsByStep(steps, parts.length);
  const reading = (ix: number[]): Step => {
    const ps = ix.map((i) => parts[i]);
    return { kind: "reading", parts: ps, label: ps.map((p) => psalmLabel(partLabel(p))).join(" · ") };
  };
  const out: Step[] = [];
  steps.forEach((x, i) => {
    if (x.kind === "reading") {
      if (reads.byStep[i].length) out.push(reading(reads.byStep[i]));
    } else if (x.kind === "devotional") {
      const o = online.find((y) => y.id === x.devotional);
      const m = modules.find((y) => y.id === x.devotional && y.kind === "devotional");
      if (o) out.push({ kind: "web", id: o.id, label: o.title });
      else if (m) out.push({ kind: "doc", module: m.id, label: m.title });
    } else if (x.kind === "prayer") {
      if (prayingNow(prayerStore.get()).length) out.push({ kind: "prayer", label: "Prayer" });
    } else if (x.kind === "passage")
      out.push({ kind: "reading", parts: [x.passage], every: true, label: psalmLabel(partLabel(x.passage)) });
    else if (x.kind === "still") out.push({ kind: "still", minutes: x.minutes, label: "Be still" });
    else if (x.kind === "worship" && (IOS || ANDROID)) {
      // The songs the computer chose today, once it has and they've synced; otherwise left out.
      const p = worshipStore.of(plan.id, x.id, ymd(today()));
      if (p) out.push({ kind: "worship", songs: p.songs, intro: p.intro, label: x.style === "praise" ? "Praise" : "Worship" });
    } else if (x.kind === "closing") {
      // Once the computer has chosen it and it's synced; otherwise left out.
      const c = worshipStore.of(plan.id, x.id, ymd(today()))?.closing;
      if (c) out.push({ kind: "closing", part: { b: c.b, c: c.c, v: c.v, v2: c.v2 }, why: c.why, note: c.note, label: "Closing verse" });
    }
    // Worship elsewhere: on the computer only.
  });
  // No Reading step: the day's reading comes last.
  if (reads.rest.length) out.push(reading(reads.rest));
  return out.some((x) => x.kind === "reading" && !x.every) ? out : [];
}

/** The plan's Bible when it's in the library: a plan is read in the Bible it was set up with, as on the computer. */
export const planBible = (plan: Plan, modules: Module[]) =>
  modules.some((m) => m.kind === "bible" && m.id === plan.bible) ? plan.bible : undefined;

/** App's way to open a place in Read, as it is now (QuietHost keeps it). */
let jumpNow: (j: Jump) => void = () => {};

/** Opens a passage in Read, in `bible` when that isn't the one being read: Read changes Bible first
 *  (a step back returns to the one before), then goes to the passage. */
export function openIn(bible: string | undefined, ref: Ref) {
  jumpNow(bible && bible !== saved("bible", READ_START.bible) ? { bible, ref } : { ref });
}

/** Starts today's Quiet time: from the first step not done yet, read aloud with `audio`. */
export function startQuiet(plan: Plan, modules: Module[], audio: boolean) {
  const steps = phoneSteps(plan, modules);
  if (!steps.length) return;
  const day = today();
  const dayKey = progressKey(plan, day);
  const done = doneToday(plan, dayKey);
  const i = Math.max(
    0,
    steps.findIndex((x) => x.kind !== "reading" || x.every || x.parts.some((p) => !partTicked(p, done))),
  );
  const bible = planBible(plan, modules) ?? saved("bible", READ_START.bible);
  put({
    planId: plan.id,
    steps,
    i,
    audio,
    dayKey,
    started: Date.now(),
    dayParts: todayFor(plan).parts,
    bible,
    n: (session?.n ?? 0) + 1,
  });
}

/** Ticks off the day's parts in a step as it's passed: against the plan as it is now, on the reading
 *  day the session began (though it runs past 4am into the next). */
function tick(s: Session, parts: Part[]) {
  const now = plansStore.get().find((p) => p.id === s.planId);
  if (now) plansStore.update(tickParts(now, s.dayKey, parts, s.dayParts, today(s.started)));
}

/** A day's parts as stretches to read aloud (whole chapters one by one, a verse range as it runs). */
function stretches(parts: Part[]): PlanStretch[] {
  const out: PlanStretch[] = [];
  parts.forEach((x, part) => {
    const last = x.c2 ?? x.c;
    if (!x.v) for (let c = x.c; c <= last; c++) out.push({ book: x.b, chapter: c, from: 1, part });
    else if (last === x.c) out.push({ book: x.b, chapter: x.c, from: x.v, to: x.v2 ?? x.v, part });
    else {
      out.push({ book: x.b, chapter: x.c, from: x.v, part });
      for (let c = x.c + 1; c < last; c++) out.push({ book: x.b, chapter: c, from: 1, part });
      out.push({ book: x.b, chapter: last, from: 1, to: x.v2, part });
    }
  });
  return out;
}

/** Moves on (or back): forward ticks off what's being left; past the last step ends Quiet time. */
function go(d: number) {
  const s = session;
  if (!s) return;
  const cur = s.steps[s.i];
  if (d > 0 && cur.kind === "reading" && !cur.every) tick(s, cur.parts);
  const j = s.i + d;
  if (j < 0) return;
  player.stop();
  if (cur.kind === "worship") music("stop");
  closeWebDevotional();
  put(j >= s.steps.length ? null : { ...s, i: j, n: s.n + 1 });
  // Said in the middle of the screen, as the computer says it.
  if (j >= s.steps.length) tell(WORDS.done, true);
}

/** The bar, and what a step shows over the page (Pray through, Be still); opens each step as it comes. */
export function QuietHost({ onJump }: { onJump: (j: Jump) => void }) {
  const s = useSession();
  jumpNow = onJump;
  const prayer = usePrayer();
  const step = s?.steps[s.i];
  // The bar's height, for what shows over the page to stop exactly above it (styles.css --qbar).
  const bar = useRef<HTMLDivElement>(null);
  const on = !!step;
  useEffect(() => {
    const el = bar.current;
    if (!on || !el) return;
    const root = document.documentElement.style;
    const ro = new ResizeObserver(() => root.setProperty("--qbar", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, [on]);
  /** Reads the closing verse aloud: set as its step opens. */
  const closingRead = useRef<() => void>(() => {});
  useEffect(() => {
    if (!s || !step) return;
    const plan = plansStore.get().find((p) => p.id === s.planId);
    const bible = s.bible;
    // A favourite passage at the end stays open once it's read, until Finish, as on the computer.
    const last = s.i === s.steps.length - 1 && ((step.kind === "reading" && !!step.every) || step.kind === "closing");
    const next = last ? () => {} : () => go(1);
    if (step.kind === "closing") {
      // Read aloud by its card, after time to read why it was chosen (ClosingCard).
      openIn(bible, partRef(step.part));
      closingRead.current = () =>
        player.playPlan(bible, stretches([step.part]), () => {}, `${plan?.name ?? "Quiet time"} · ${step.label}`, next);
    } else if (step.kind === "reading") {
      const p = step.parts[0];
      openIn(bible, partRef(p));
      if (s.audio)
        window.setTimeout(
          () =>
            player.playPlan(
              bible,
              stretches(step.parts),
              (k) => !step.every && tick(s, [step.parts[k]]),
              `${plan?.name ?? "Quiet time"} · ${step.label}`,
              next,
            ),
          900,
        );
    } else if (step.kind === "doc") {
      onJump({ book: step.module });
      if (s.audio) window.setTimeout(() => player.playDoc({ module: step.module, chapter: todayTitle(), title: step.label }, 1, next), 900);
    } else if (step.kind === "web") {
      const site = onlineDevotionals(webStore.get().sites).find((o) => o.id === step.id);
      if (site) openWebDevotional(site, today(), s.audio ? { onRead: next } : {});
    }
    // Prayer and Be still show over the page (below).
  }, [s?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!s || !step) return null;
  const nextStep = s.steps[s.i + 1];
  return (
    <>
      {step.kind === "prayer" && (
        <PrayThrough
          key={s.n}
          list={prayer}
          onChange={prayerStore.set}
          touch
          doneLabel="Go on"
          chapter={readChapter}
          onClose={() => go(1)}
        />
      )}
      {step.kind === "still" && <StillSheet key={s.n} minutes={step.minutes} onDone={() => go(1)} />}
      {step.kind === "closing" && (
        <ClosingCard
          key={s.n}
          label={partLabel(step.part)}
          why={step.why}
          note={step.note}
          audio={s.audio}
          onRead={() => closingRead.current()}
        />
      )}
      {step.kind === "worship" && <WorshipPage key={s.n} label={step.label} songs={step.songs} intro={step.intro} onDone={() => go(1)} />}
      <div ref={bar} className="qbar" role="region" aria-label="Quiet time">
        <div className="qbar-dots" aria-label={WORDS.partOf(s.i + 1, s.steps.length)}>
          {s.steps.map((_, k) => (
            <span key={k} className={k === s.i ? "on" : k < s.i ? "past" : ""} />
          ))}
        </div>
        <div className={`qbar-row${step.kind === "worship" ? " music" : ""}`}>
          <div className="qbar-side">
            <button className="ibtn" aria-label={WORDS.previous} disabled={s.i === 0} onClick={() => go(-1)}>
              <Icon name="back" />
            </button>
            <span className="qbar-now">
              <b>{step.label}</b>
              {s.audio && <span className="m"> · Listening</span>}
            </span>
          </div>
          {step.kind === "worship" && (
            <div className="qbar-music">
              <WorshipButtons />
            </div>
          )}
          <div className="qbar-side end">
            {/* The bar has room for "Next" alone; what's next is said to a screen reader, as the computer's button says it. */}
            <button className="primary qbar-next" aria-label={nextStep ? WORDS.next(nextStep.label) : WORDS.finish} onClick={() => go(1)}>
              {nextStep ? "Next" : WORDS.finish}
              {nextStep ? <Icon name="forward" size={16} /> : <Icon name="check" size={16} />}
            </button>
            <button
              className="ibtn"
              aria-label={WORDS.end}
              onClick={() => {
                player.stop();
                if (step.kind === "worship") music("stop");
                closeWebDevotional();
                put(null);
              }}
            >
              <Icon name="close" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/** Over the page during the closing verse, above the bar: the passage, and how it sums up the day's
 *  readings. With Listen, it's read aloud after time to read that, or at once with Read now. */
function ClosingCard({
  label,
  why,
  note,
  audio,
  onRead,
}: {
  label: string;
  why?: string;
  note?: string;
  audio: boolean;
  onRead: () => void;
}) {
  const [readIn, setReadIn] = useState<number | null>(audio ? readTime(`${why ?? ""} ${note ?? ""}`) : null);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (readIn === null) return;
    if (readIn <= 0) {
      setReadIn(null);
      onRead();
      return;
    }
    const t = window.setTimeout(() => setReadIn((n) => (n === null ? null : n - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [readIn]); // eslint-disable-line react-hooks/exhaustive-deps
  if (hidden) return null;
  return (
    <div className="closing-card" role="note">
      <div className="closing-head">
        <span className="label">Closing verse · {label}</span>
        <button className="ibtn" aria-label="Hide" onClick={() => setHidden(true)}>
          <Icon name="close" size={16} />
        </button>
      </div>
      {why && <p>{why}</p>}
      {note && <p className="m">{note}</p>}
      {readIn !== null && (
        <div className="closing-start">
          <button
            className="primary"
            onClick={() => {
              setReadIn(null);
              onRead();
            }}
          >
            <Icon name="play" size={16} />
            {WORDS.readNow}
          </button>
          <span className="m">{WORDS.readIn(readIn)}</span>
        </div>
      )}
    </div>
  );
}

/** Worship's play/pause and next song, in the bar beside Next, once its songs are playing. */
function WorshipButtons() {
  const c = useWorshipControls();
  if (!c.on) return null;
  return (
    <>
      {c.length > 0 && <SongProgress time={c.time} length={c.length} playing={c.playing} />}
      <button className="ibtn" aria-label={c.playing ? "Pause" : "Play"} onClick={worshipToggle}>
        <Icon name={c.playing ? "pause" : "play"} />
      </button>
      <button className="ibtn" aria-label="Next song" disabled={!c.more} onClick={worshipNext}>
        <Icon name="skip" />
      </button>
    </>
  );
}

/** How far through the song is, as on the computer: asked every second, counted on here in between.
 *  Only where the bar has room for it (styles.css .song-progress). */
function SongProgress({ time, length, playing }: { time: number; length: number; playing: boolean }) {
  const [t, setT] = useState(time);
  useEffect(() => {
    const from = performance.now();
    setT(time);
    if (!playing) return;
    const tick = window.setInterval(() => setT(time + (performance.now() - from) / 1000), 250);
    return () => window.clearInterval(tick);
  }, [time, playing]);
  const at = Math.floor(Math.min(Math.max(t, 0), length));
  const all = Math.floor(length);
  return (
    <span className="song-progress" aria-label={`${mmss(at)} of ${mmss(all)}`}>
      <span className="song-time">{mmss(at)}</span>
      <span className="song-track">
        <i style={{ width: `${(at / length) * 100}%` }} />
      </span>
      <span className="song-time">−{mmss(all - at)}</span>
    </span>
  );
}

/** Be still: a quiet pause, its time counting down, a bell at the end, then on (src/still.ts, as the computer's). */
function StillSheet({ minutes, onDone }: { minutes: number; onDone: () => void }) {
  const { left, paused, toggle } = useStill(minutes, onDone);
  return (
    <div className="still" role="dialog" aria-label="Be still">
      <span className="label">Be still</span>
      <div className="still-time">{mmss(left)}</div>
      <p className="still-verse">Be still, and know that I am God. Psalm 46:10</p>
      <button className="secondary" disabled={left <= 0} onClick={toggle}>
        <Icon name={paused ? "play" : "pause"} size={18} />
        {paused ? "Carry on" : "Pause"}
      </button>
    </div>
  );
}
