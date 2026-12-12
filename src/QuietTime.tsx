// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Quiet time: today's plan as one session, in the order of the plan's steps (plans.ts PlanStep, laid
// out in QuietSteps.tsx). Each part opens in turn (a chapter in the Bible reader, a devotional or an
// online one's page in the reading column) under a floating bar with Previous and Next. With audio, a
// part that finishes reading opens the next, waits two seconds and reads on. Parts are ticked off as
// they are finished, and the plan's day is marked read once all its Bible parts are. A Worship part
// plays songs from the Music library chosen for the day (worship.ts) in Music, their words in the
// reading column (LyricsPage), moving on when they finish; each Worship part gets different songs. A
// closing verse is chosen to wrap up the day (closing.ts); a favourite passage is read every day; Be
// still is a timed pause ending with a bell.

import { chime } from "./chime";
import { useEffect, useRef, useState } from "react";
import { Working } from "./Ask";
import { api, isReadOnly, MusicState } from "./api";
import { psalmLabel } from "./bible";
import { docSegments } from "./esword";
import { Icon, Pause, Play } from "./icons";
import {
  current,
  dayTitle,
  doneToday,
  ONLINE_DEVOTIONALS,
  OnlineDevotional,
  onlineDevotionals,
  Part,
  Plan,
  progressKey,
  readOn,
  tickPart,
  today as startOfToday,
  todayIfOngoing,
  partLabel,
  planSteps,
  ymd,
} from "./plans";
import type { DayPicks } from "./sync";
import { checkMusic, ourPlaylist, playingOurs, useMusicState } from "./music";
import { t } from "./i18n";
import { usePlayer } from "./speech";
import { QuietStep, useApp } from "./state";
import { useDrag } from "./ui";
import { markPlayed, Picked, pickSongs, setChapterPlaying } from "./worship";
import { sceneSong } from "./lyrics";
import { PickedSongs } from "./PickedSongs";
import { Closing, pickClosing } from "./closing";
import { cancelAutoRead, inverts, readWhenReady } from "./WebPage";
import { isMac } from "./keys";
import { PrayThrough } from "./PrayerBoard";
import { prayingNow } from "./prayer";
import { bookName, fmtRefUI } from "./booknames";

const FIRST_DELAY = 900; // let the first part's screen open before reading starts
const NEXT_DELAY = 2000;
/** Seconds to read a card before what follows starts: about three words a second, 8 to 40. */
const readTime = (text: string) => Math.min(40, Math.max(8, Math.round(text.split(/\s+/).filter(Boolean).length / 3) + 3));

/** Today's Quiet time from the plan's steps (planSteps), in their order: a Reading step as its parts one
 *  chapter at a time, a devotional's reading, songs, prayer, the closing verse, a favourite passage, a
 *  pause. Parts of the day no Reading step has come after the last one. Without anything from the day's
 *  reading there is no Quiet time. */
function quietSteps(
  plan: Plan,
  parts: Part[],
  day: Date,
  online: OnlineDevotional[] = ONLINE_DEVOTIONALS,
  /** There are prayer points to pray through. */
  prayer = false,
  /** Whether a devotional module is in the library. */
  have: (id: string) => boolean = () => true,
): QuietStep[] {
  const plan_ = planSteps(plan);
  const chapters = (p: Part): QuietStep[] => {
    const out: QuietStep[] = [];
    const last = p.c2 ?? p.c;
    for (let c = p.c; c <= last; c++) {
      const whole = p.c === last && p.v ? { v: p.v, v2: p.v2 } : {};
      const label = `${psalmLabel(bookName(p.b))} ${c}${whole.v ? `:${whole.v}${whole.v2 ? `–${whole.v2}` : ""}` : ""}`;
      out.push({ key: `${p.b}.${c}`, label, kind: "bible", bible: plan.bible, b: p.b, c, ...whole });
    }
    return out;
  };
  // Which parts each Reading step reads: its own, or (with none) all that no other step has.
  const claimed = new Set(plan_.flatMap((x) => (x.kind === "reading" && x.part !== undefined ? [x.part] : [])));
  const given = new Set<number>();
  const partsOf = (x: { part?: number }) => {
    const ix = x.part !== undefined ? [x.part] : parts.map((_, i) => i).filter((i) => !claimed.has(i));
    return ix.filter((i) => i < parts.length && !given.has(i) && given.add(i));
  };
  const lastReading = plan_.map((x) => x.kind).lastIndexOf("reading");
  const steps: QuietStep[] = [];
  const keys = new Set<string>();
  // Each part's key once: the first of a kind keeps the name older days were ticked under.
  const key = (k: string, id: string) => (keys.has(k) ? `${k}-${id}` : k);
  const push = (x: QuietStep) => {
    if (keys.has(x.key)) return;
    keys.add(x.key);
    steps.push(x);
  };
  plan_.forEach((x, i) => {
    if (x.kind === "reading") {
      for (const p of partsOf(x)) chapters(parts[p]).forEach(push);
      // The rest of the day after the last Reading step.
      if (i === lastReading) parts.forEach((p, k) => !given.has(k) && given.add(k) && chapters(p).forEach(push));
    } else if (x.kind === "devotional") {
      const o = online.find((y) => y.id === x.devotional);
      if (o) push({ key: key(o.id, x.id), label: o.title, kind: "online", id: o.id, url: o.url(day), window: o.window });
      else if (have(x.devotional))
        push({ key: key(x.devotional, x.id), label: x.devotional, kind: "devotional", module: x.devotional, title: dayTitle(day) });
    } else if (x.kind === "worship") {
      // Before the reading, or after some of it: for what the songs are chosen to do.
      const when = steps.some((y) => y.kind === "bible") ? "after" : "before";
      const label = x.style === "praise" ? t("Praise") : t("Worship");
      push({ key: key("worship", x.id), label, kind: "worship", songs: x.songs, when, step: x.id, ...(x.style ? { style: x.style } : {}) });
    } else if (x.kind === "prayer") {
      if (prayer) push({ key: key("prayer", x.id), label: t("Prayer"), kind: "prayer" });
    } else if (x.kind === "closing")
      push({ key: key("closing", x.id), label: t("Closing verse"), kind: "closing", bible: plan.bible, step: x.id });
    else if (x.kind === "passage") {
      const f = x.passage;
      push({
        key: key("finale", x.id),
        label: psalmLabel(partLabel(f)),
        kind: "bible",
        every: true,
        bible: plan.bible,
        b: f.b,
        c: f.c,
        ...(f.v ? { v: f.v, v2: f.c2 ? undefined : f.v2 } : {}),
      });
    } else if (x.kind === "still") push({ key: key("still", x.id), label: t("Be still"), kind: "still", minutes: x.minutes });
  });
  // No Reading step: the day's reading comes last.
  if (lastReading < 0) parts.forEach((p) => chapters(p).forEach(push));
  return steps.some((x) => x.kind === "bible" && !x.every) ? steps : [];
}

/** The session's parts as the app shows them: devotionals it has, named by their abbreviations. */
function sessionSteps(app: ReturnType<typeof useApp>, plan: Plan, parts: Part[], day: Date): QuietStep[] {
  const online = onlineDevotionals(app.settings.webDevotionals);
  return quietSteps(plan, parts, day, online, prayingNow(app.prayer).length > 0, (id) => !!app.mod("devotional", id)).map((s) =>
    s.kind === "devotional" ? { ...s, label: app.mod("devotional", s.module)?.abbrev || s.label } : s,
  );
}

/** What the closing verse is chosen for: the day's readings, not the songs, the closing verse
 *  itself or the favourite passage (read every day, so it says nothing about the day). */
const readingsOf = (steps: QuietStep[]) =>
  steps
    .filter(
      (x) => x.kind !== "worship" && x.kind !== "closing" && x.kind !== "prayer" && x.kind !== "still" && !(x.kind === "bible" && x.every),
    )
    .map((x) => x.label);
/** The favourite passage's label, for the closing verse to steer clear of. */
const finaleOf = (steps: QuietStep[]) => steps.find((x) => x.kind === "bible" && x.every)?.label;
/** Chooses the closing verse (kept for the day, so this is quick once it's been chosen). */
const closingFor = (steps: QuietStep[], model: string) => {
  const c = steps.find((x) => x.kind === "closing");
  return c?.kind === "closing"
    ? c.picked
      ? Promise.resolve(c.picked)
      : pickClosing(readingsOf(steps), c.bible, model, finaleOf(steps))
    : null;
};

/** Chooses the songs for each Worship part in turn, so with worship before and after the reading
 *  the second part's songs differ from the first's. `put` gets each part's songs as they come.
 *  The songs are chosen for the closing verse as well as the readings, so that is chosen first. */
async function pickWorship(steps: QuietStep[], model: string, put: (key: string, p: Picked) => void) {
  const about = readingsOf(steps);
  const closing = await closingFor(steps, model);
  if (closing) about.push(closing.label);
  const avoid: string[] = [];
  for (const w of steps) {
    if (w.kind !== "worship") continue;
    const p = await pickSongs(w.songs, about, w.when, model, [...avoid], w.style).catch((e): Picked => ({
      songs: [],
      note: e instanceof Error ? e.message : String(e),
    }));
    avoid.push(...p.songs.map((x) => x.id));
    put(w.key, p);
  }
}

/** A Worship step's songs, kept as today's under the plan's step for the phones and tablets to play
 *  (sync.ts DayPicks). Another day's are dropped. Songs chosen at random (the assistant failed) are kept
 *  too, as the Mac plays them. */
function savePicks(app: ReturnType<typeof useApp>, planId: string, steps: QuietStep[], key: string, p: Picked) {
  const w = steps.find((x) => x.kind === "worship" && x.key === key);
  if (!w || w.kind !== "worship" || !w.step || !p.songs.length) return;
  keepToday(app, `${planId}|${w.step}`, {
    day: ymd(startOfToday()),
    songs: p.songs.map((x) => ({ name: x.name, artist: x.artist, ...(x.why ? { why: x.why } : {}) })),
    ...(p.intro ? { intro: p.intro } : {}),
  });
}

/** The closing verse chosen today, kept the same way for the phones and tablets to show (and read aloud). */
function saveClosing(app: ReturnType<typeof useApp>, planId: string, steps: QuietStep[], c: Closing) {
  const st = steps.find((x) => x.kind === "closing");
  if (!st || st.kind !== "closing" || !st.step) return;
  const { b, c: ch, v, v2, label, why, note } = c;
  keepToday(app, `${planId}|${st.step}`, {
    day: ymd(startOfToday()),
    songs: [],
    closing: { b, c: ch, v, ...(v2 ? { v2 } : {}), label, ...(why ? { why } : {}), ...(note ? { note } : {}) },
  });
}

/** Today's pick for a step, another day's dropped; unchanged when it's the same. */
function keepToday(app: ReturnType<typeof useApp>, k: string, v: DayPicks) {
  const day = v.day;
  app.setWorshipPicks((all) => {
    const kept = Object.fromEntries(Object.entries(all).filter(([, x]) => x.day === day));
    const same = JSON.stringify(kept[k]) === JSON.stringify(v) && Object.keys(kept).length === Object.keys(all).length;
    return same ? all : { ...kept, [k]: v };
  });
}

/** Chooses today's worship songs and closing verse a little after the app opens, when the plan has
 *  them and today isn't read yet, so they're ready when Quiet time starts (the assistant can take
 *  most of a minute). */
export function useWorshipAhead() {
  const app = useApp();
  // The reading day, so an app left open overnight chooses the new day's when it starts (4am).
  const [day, setDay] = useState(() => ymd(startOfToday()));
  useEffect(() => {
    const t = window.setInterval(() => setDay(ymd(startOfToday())), 60_000);
    return () => window.clearInterval(t);
  }, []);
  const plan = current(app.plans);
  const t = todayIfOngoing(plan);
  const done = !!plan && readOn(plan, startOfToday());
  const w = plan?.worship;
  const ready = app.plansReady && !!app.lib;
  const key =
    plan && t && (w || plan.closing) && !done ? JSON.stringify([plan.id, t.label, planSteps(plan), app.settings.model, day]) : null;
  useEffect(() => {
    if (!ready || !key || !plan || !t || isReadOnly()) return;
    const timer = window.setTimeout(() => {
      const steps = sessionSteps(app, plan, t.parts, startOfToday());
      if (w) pickWorship(steps, app.settings.model, (k, p) => savePicks(app, plan.id, steps, k, p));
      // The same choice as the songs were made for (kept for the day), for the phones and tablets.
      closingFor(steps, app.settings.model)
        ?.then((c) => saveClosing(app, plan.id, steps, c))
        .catch(() => {});
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [ready, key]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useStartQuietTime() {
  const app = useApp();
  return (plan: Plan, parts: Part[], audio: boolean, preview = false) => {
    const day = startOfToday();
    const steps = sessionSteps(app, plan, parts, day);
    if (!steps.length) return;
    // A preview runs from the start and records nothing.
    if (preview) {
      app.setSession({ planId: plan.id, dayKey: progressKey(plan, day), steps, i: 0, audio, started: Date.now(), preview });
      return;
    }
    // Start at the first part not yet read today.
    const dayKey = progressKey(plan, day);
    const done = doneToday(plan, dayKey);
    const i = Math.max(
      0,
      steps.findIndex((s) => !done.includes(s.key)),
    );
    app.setSession({ planId: plan.id, dayKey, steps, i, audio, started: Date.now() });
  };
}

/** Opens each part as the session reaches it, reads it aloud in audio mode, and shows the bar. */
export function QuietTime({ focus }: { focus: boolean }) {
  const app = useApp();
  const player = usePlayer();
  const s = app.session;
  const timer = useRef<number | undefined>(undefined);
  const first = useRef(true);

  const plan = s ? app.plans.find((p) => p.id === s.planId) : undefined;
  const bibleKeys = s ? s.steps.filter((x) => x.kind === "bible").map((x) => x.key) : [];
  const done = plan && s ? doneToday(plan, s.dayKey) : [];

  // Marked on the reading day the session began, though it runs past 4am into the next.
  const tick = (key: string) => {
    if (!s || s.preview) return;
    app.setPlans((ps) => ps.map((p) => (p.id === s.planId ? tickPart(p, s.dayKey, key, bibleKeys, startOfToday(s.started)) : p)));
  };
  // Forward ticks off the part being left; going past the last part ends the session.
  const go = (d: number) => {
    if (!s) return;
    if (d > 0) tick(s.steps[s.i].key);
    const j = s.i + d;
    if (j < 0) return;
    if (j >= s.steps.length) {
      window.clearTimeout(timer.current);
      app.setSession(null);
      app.toast(s.preview ? t("Preview done · nothing was marked") : t("Quiet time done"));
      return;
    }
    app.setSession((x) => (x ? { ...x, i: j } : x));
  };
  const goRef = useRef(go);
  goRef.current = go;

  // A new session starts with the short delay; later parts wait two seconds.
  useEffect(() => {
    first.current = true;
  }, [s?.started]);

  // Worship songs are chosen as the session starts, so they're ready by the time they're wanted.
  useEffect(() => {
    const w = s?.steps.find((x) => x.kind === "worship");
    // Not in screenshot mode, where a scene gives its songs (or shows them still being chosen).
    if (!s || !w || w.kind !== "worship" || w.picked || isReadOnly()) return;
    const started = s.started;
    const planId = s.planId;
    const steps = s.steps;
    pickWorship(s.steps, app.settings.model, (key, p) => {
      if (!s.preview) savePicks(app, planId, steps, key, p);
      app.setSession((x) =>
        x && x.started === started
          ? {
              ...x,
              steps: x.steps.map((y) =>
                y.kind === "worship" && y.key === key ? { ...y, picked: p.songs, intro: p.intro, note: p.note } : y,
              ),
            }
          : x,
      );
    });
  }, [s?.started]); // eslint-disable-line react-hooks/exhaustive-deps

  // And the closing verse, ready by the end.
  useEffect(() => {
    const c = s?.steps.find((x) => x.kind === "closing");
    if (!s || !c || c.kind !== "closing" || c.picked || isReadOnly()) return;
    const started = s.started;
    const put = (p: Closing) =>
      app.setSession((x) =>
        x && x.started === started ? { ...x, steps: x.steps.map((y) => (y.kind === "closing" ? { ...y, picked: p } : y)) } : x,
      );
    // pickClosing never fails: without the assistant's choice, the blessing closes.
    const planId = s.planId;
    const steps = s.steps;
    closingFor(s.steps, app.settings.model)?.then((p) => {
      put(p);
      if (!s.preview) saveClosing(app, planId, steps, p);
    });
  }, [s?.started]); // eslint-disable-line react-hooks/exhaustive-deps

  // The Worship part: once its songs are chosen, a card says why each suits the reading, and they
  // play in Music when asked (Play, or by themselves after a few seconds). The bar and
  // card show what's playing; the part moves on when they finish, and leaving it pauses them.
  const cur = s?.steps[s.i];
  const closingReady = cur?.kind === "closing" && !!cur.picked;
  const songs = cur?.kind === "worship" ? cur.picked : undefined;
  const [playing, setPlaying] = useState(false);
  // The songs have been put on in Music (or the scene's song is shown): from then, what Music says
  // it's playing is the bar's, Music's answers from before then (`stale`) left out.
  const [launched, setLaunched] = useState(false);
  const [sceneNow, setSceneNow] = useState<MusicState | null>(null);
  const music = useMusicState(launched && !sceneSong);
  const stale = useRef<MusicState | null>(null);
  const now = sceneNow ?? (launched && music.now !== stale.current ? music.now : null);
  // Asked again after pause or skip, so the bar keeps up.
  const control = (cmd: "pause" | "play" | "next" | "show") =>
    api
      .musicControl(cmd)
      .then(() => checkMusic())
      .catch((e) => app.toast(String(e)));
  const nowRef = useRef<MusicState | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  // With audio, the closing verse waits long enough to read the card's summary before it's read aloud.
  const [readIn, setReadIn] = useState<number | null>(null);
  useEffect(() => {
    setPlaying(false);
    setCountdown(null);
    setReadIn(null);
  }, [s?.started, s?.i]);
  useEffect(() => {
    if (!songs?.length || playing) {
      setCountdown(null);
      return;
    }
    // Time to read the card first, as the closing verse has.
    const w = cur?.kind === "worship" ? cur : null;
    let n = readTime([w?.intro, w?.note, ...(w?.picked ?? []).map((x) => x.why)].join(" "));
    setCountdown(n);
    const t = window.setInterval(() => {
      n -= 1;
      if (n <= 0) {
        window.clearInterval(t);
        setCountdown(null);
        setPlaying(true);
      } else setCountdown(n);
    }, 1000);
    return () => window.clearInterval(t);
  }, [s?.started, s?.i, !!songs?.length, playing]); // eslint-disable-line react-hooks/exhaustive-deps
  nowRef.current = now;
  // While the songs are on, Space pauses and resumes them instead of reading aloud: caught on the
  // way down, before the readers' own Space (which listen on the way up) can see it.
  useEffect(() => {
    if (!songs?.length || !playing) return;
    const k = (e: KeyboardEvent) => {
      if (
        e.key !== " " ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        (e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const st = nowRef.current;
      if (st?.ours) control(st.state === "playing" ? "pause" : "play");
    };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [s?.started, s?.i, !!songs?.length, playing]); // eslint-disable-line react-hooks/exhaustive-deps

  const latest = useRef(music.now);
  latest.current = music.now;
  // Heard playing yet, and on the last song: for knowing when they've finished.
  const heard = useRef({ playing: false, onLast: false, done: false });
  useEffect(() => {
    setLaunched(false);
    setSceneNow(null);
    heard.current = { playing: false, onLast: false, done: false };
    // None chosen (the card says why): it waits for Next.
    if (!songs?.length || !playing) return;
    // Screenshot mode: the scene's song, as if Music were playing it, and Music left alone.
    if (sceneSong) {
      setSceneNow({ state: "playing", ours: true, album: "", lyrics: "", bpm: 0, ...sceneSong });
      app.openLyrics();
      return;
    }
    let dead = false;
    ourPlaylist(true); // the top bar now watches Music, for the way back to pause it
    api
      .musicPlay(songs.map((x) => x.id))
      .then((n) => {
        // Left before Music started them: they're paused again, not left playing.
        if (dead) {
          if (n) api.musicControl("pause").catch(() => {});
          return;
        }
        if (!n) {
          app.toast(isMac ? t("Couldn't find the songs in Music") : t("Couldn't find the songs in your Music folder"));
          return;
        }
        setChapterPlaying([]); // the playlist is Quiet time's now
        markPlayed(songs).catch((e) => console.error("worship-history", e));
        // The words in the reading column while the songs play.
        app.openLyrics();
        // Asked at once, so pause and skip work as soon as it's playing, then every second.
        stale.current = latest.current;
        setLaunched(true);
        playingOurs(true);
        checkMusic();
      })
      .catch((e) => {
        if (!dead) app.toast(String(e));
      });
    return () => {
      dead = true;
      api.musicControl("pause").catch(() => {});
    };
  }, [s?.started, s?.i, !!songs, playing]); // eslint-disable-line react-hooks/exhaustive-deps
  // The part moves on when the songs finish.
  useEffect(() => {
    const st = music.now;
    if (!launched || sceneSong || !st || st === stale.current || !songs?.length || heard.current.done) return;
    const h = heard.current;
    if (st.ours && st.state === "playing") {
      h.playing = true;
      h.onLast = st.name === songs[songs.length - 1].name;
    } else if (h.playing && (!st.ours || st.state === "stopped")) {
      h.done = true;
      // Straight on from the last song: Music's AutoPlay carrying on after the playlist, which
      // is stopped. Anything else (music the user put on instead) is left playing.
      if (h.onLast && st.state !== "stopped") api.musicControl("stop").catch(() => {});
      goRef.current(1);
    }
  }, [music.now, launched]); // eslint-disable-line react-hooks/exhaustive-deps

  // A part read aloud, going on to the next part when it finishes. The last part stays open
  // afterwards, until Finish, when it is the closing verse or the favourite passage.
  const sRef = useRef(s);
  sRef.current = s;
  // An online devotional whose page says where its reading starts is read aloud too, unless it
  // opens in a window of its own.
  const readsItself = (step: QuietStep) =>
    step.kind === "online" && !step.window && !!onlineDevotionals(app.settings.webDevotionals).find((o) => o.id === step.id)?.start;
  const speakStep = async (step: QuietStep) => {
    const x = sRef.current;
    const last = !!x && x.steps[x.steps.length - 1] === step && (step.kind === "closing" || (step.kind === "bible" && !!step.every));
    // An onEnd, even one doing nothing, is what stops a passage at its last verse.
    const onEnd = last ? () => {} : () => goRef.current(1);
    if (step.kind === "bible") player.play(step.bible, step.b, step.c, step.v, { toVerse: step.v2 ?? step.v, onEnd });
    else if (step.kind === "closing" && step.picked) {
      setReadIn(null);
      const p = step.picked;
      player.play(step.bible, p.b, p.c, p.v, { toVerse: p.v2 ?? p.v, onEnd });
    } else if (step.kind === "devotional") {
      const html = await api.devotion(step.module, step.title).catch(() => null);
      // Moved on while it was being read from the module: not read over the part now open.
      const y = sRef.current;
      if (y?.steps[y.i] !== step) return;
      const segs = html ? docSegments(html) : [];
      if (segs.length) player.playDoc(step.module, step.title, segs, 0, "devotional", { onEnd });
      else onEnd();
    } else if (step.kind === "online" && readsItself(step)) readWhenReady(step.id, onEnd);
  };
  // F7 and F9 go to the previous or next part, and F8 (or ⌘P) reads this one when nothing is playing.
  useEffect(() => {
    if (!s) return;
    const me = {
      // Pressed: what's being read stops now, rather than after the pause before the next part.
      step: (d: 1 | -1) => {
        player.stop();
        goRef.current(d);
      },
      start: () => {
        const x = sRef.current;
        if (x) {
          window.clearTimeout(timer.current);
          speakStep(x.steps[x.i]);
        }
      },
    };
    player.quiet.current = me;
    return () => {
      if (player.quiet.current === me) player.quiet.current = null;
    };
  }, [!!s]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!s) return;
    const step = s.steps[s.i];
    if (step.kind === "bible") {
      if (app.mod("bible", step.bible) && app.settings.bible !== step.bible) app.set({ bible: step.bible });
      app.open({ book: step.b, chapter: step.c, verse: step.v, to: step.v2 }, "read");
    } else if (step.kind === "devotional") {
      app.openDoc(step.module, step.title, "devotional");
    } else if (step.kind === "worship") {
      // Plays where it is (the effect above); the Lyrics page opens once the songs start.
    } else if (step.kind === "closing") {
      // Opens once it's chosen (closingReady brings this back round), highlighted in the reader.
      const p = step.picked;
      if (!p) return;
      if (app.mod("bible", step.bible) && app.settings.bible !== step.bible) app.set({ bible: step.bible });
      app.open({ book: p.b, chapter: p.c, verse: p.v, to: p.v2 }, "read");
    } else if (step.kind === "prayer" || step.kind === "still") {
      // Pray through, or the pause's card, shows over whatever is open (below).
    } else if (step.window) {
      api.openWeb(step.id, step.url, step.label, inverts(app.settings, step.id)).catch((e) => app.toast(String(e)));
    } else {
      app.openWebDoc(step.id, step.url, step.label);
    }
    // Songs, or a devotional on the web, stop the reading before them and close its player (one the
    // app knows how to read is read aloud once its page is ready).
    if (step.kind === "worship" || step.kind === "online" || step.kind === "prayer" || step.kind === "still") player.stop();
    if (s.audio && step.kind === "closing" && step.picked) {
      // Time to read the summary first.
      setReadIn(readTime(`${step.picked.why ?? ""} ${step.picked.note ?? ""}`));
    } else if (
      s.audio &&
      step.kind !== "worship" &&
      step.kind !== "prayer" &&
      step.kind !== "still" &&
      (step.kind !== "online" || readsItself(step))
    ) {
      const delay = first.current ? FIRST_DELAY : NEXT_DELAY;
      timer.current = window.setTimeout(() => speakStep(step), delay);
    }
    first.current = false;
    return () => {
      window.clearTimeout(timer.current);
      cancelAutoRead();
    };
  }, [s?.started, s?.i, closingReady]); // eslint-disable-line react-hooks/exhaustive-deps

  // The closing verse's countdown, reading it aloud at the end.
  useEffect(() => {
    if (readIn === null) return;
    if (readIn <= 0) {
      const x = sRef.current;
      if (x) speakStep(x.steps[x.i]);
      return;
    }
    const t = window.setTimeout(() => setReadIn((n) => (n === null ? null : n - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [readIn]); // eslint-disable-line react-hooks/exhaustive-deps

  // Where the bar sits: level with the page's heading (data-quiet-anchor), centred over the page,
  // or in focus mode just right of the heading's text. Measured as if scrolled to the top, so the
  // bar stays put while the page scrolls under it.
  const [at, setAt] = useState<{ x?: number; y: number } | null>(null);
  const drag = useDrag(!!s);
  useEffect(() => {
    if (!s) return;
    const measure = () => {
      // While the songs play, up in the top bar, level with Back and Forward, out of the lyrics' way.
      if (s.steps[s.i]?.kind === "worship" && playing) {
        setAt({ y: 26 });
        return;
      }
      const el = document.querySelector<HTMLElement>("[data-quiet-anchor]");
      if (!el) {
        setAt({ y: 84 });
        return;
      }
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      // A heading held in place while the page scrolls (sticky, as the Bible reader's is) is where
      // it is; one that scrolls away is measured from where it would be at the top.
      const scroller = el.closest<HTMLElement>(".scroll");
      let held = false;
      for (let x: HTMLElement | null = el; x && x !== scroller; x = x.parentElement)
        if (getComputedStyle(x).position === "sticky") held = true;
      const y = r.top + r.height / 2 + (scroller && !held ? scroller.scrollTop : 0);
      setAt(focus ? { x: r.right + 24, y } : { y });
    };
    const ts = [0, 80, 400, 1000].map((ms) => window.setTimeout(measure, ms)); // headings arrive with the content
    window.addEventListener("resize", measure);
    return () => {
      ts.forEach(window.clearTimeout);
      window.removeEventListener("resize", measure);
    };
  }, [s?.i, s?.started, playing, focus, app.loc.book, app.loc.chapter, app.doc?.title, app.settings.studyPane]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!s) return null;
  const step = s.steps[s.i];
  const next = s.steps[s.i + 1];
  const end = () => {
    window.clearTimeout(timer.current);
    if (s.audio) player.stop();
    app.setSession(null);
  };
  return (
    <>
      <div
        role="region"
        aria-label={t("Quiet time")}
        style={
          at?.x !== undefined
            ? {
                position: "fixed",
                top: at.y,
                left: at.x,
                right: 16,
                transform: "translateY(-50%)",
                display: "flex",
                pointerEvents: "none",
                zIndex: 45,
              }
            : {
                position: "fixed",
                top: at?.y ?? 84,
                transform: "translateY(-50%)",
                left: focus ? 0 : 200,
                right: 0,
                display: "flex",
                justifyContent: "center",
                pointerEvents: "none",
                zIndex: 45,
              }
        }
      >
        <div
          {...drag.bind}
          style={{
            ...drag.style,
            pointerEvents: "auto",
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "6px 8px 6px 14px",
            borderRadius: 24,
            background: "var(--panel)",
            border: "1px solid var(--border)",
            boxShadow: "0 10px 30px var(--shadow)",
            maxWidth: "calc(100% - 48px)",
          }}
        >
          <span className="label" style={{ color: "var(--accent)", whiteSpace: "nowrap" }}>
            {s.preview ? t("Preview") : t("Quiet time")}
            {s.audio && <Icon name="speaker" size={12} style={{ marginInlineStart: 6, verticalAlign: -2 }} />}
          </span>
          <span style={{ display: "flex", gap: 4 }} aria-label={t("Part {n} of {total}", { n: s.i + 1, total: s.steps.length })}>
            {s.steps.map((x, k) => (
              <button
                key={x.key + k}
                type="button"
                title={x.label + (done.includes(x.key) ? ` ${t("· read")}` : "")}
                onClick={() => app.setSession((y) => (y ? { ...y, i: k } : y))}
                style={{
                  width: k === s.i ? 18 : 8,
                  height: 8,
                  borderRadius: 999,
                  border: 0,
                  padding: 0,
                  cursor: "pointer",
                  background: k === s.i ? "var(--accent)" : done.includes(x.key) ? "var(--barsoft)" : "var(--border)",
                  transition: "width 0.2s",
                }}
              />
            ))}
          </span>
          <b style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{step.label}</b>
          {step.kind === "closing" && !step.picked && (
            <span style={{ display: "inline-flex", alignItems: "center" }}>
              <Working text={t("Choosing a verse")} />
            </span>
          )}
          {step.kind === "closing" && step.picked && (
            <span className="n" style={{ whiteSpace: "nowrap" }}>
              {step.picked.label}
            </span>
          )}
          {step.kind === "worship" && (
            <WorshipNow step={step} now={now} started={playing} onPlay={() => setPlaying(true)} control={control} />
          )}
          <button
            className="ibtn"
            type="button"
            aria-label={t("Previous part")}
            title={t("Previous part (F7)")}
            disabled={s.i === 0}
            onClick={() => go(-1)}
          >
            <Icon name="back" />
          </button>
          <button
            className="btn primary small"
            type="button"
            title={next ? t("Go on to {label} (F9)", { label: next.label }) : t("Finish today's quiet time (F9)")}
            onClick={() => go(1)}
            style={{ whiteSpace: "nowrap" }}
          >
            {next ? (
              <>
                {t("Next: {label}", { label: next.label })}
                <Icon name="fwd" size={13} />
              </>
            ) : (
              <>
                <Icon name="check" size={13} />
                {t("Finish")}
              </>
            )}
          </button>
          <button className="ibtn" type="button" aria-label={t("End quiet time")} title={t("End quiet time")} onClick={end}>
            <Icon name="x" />
          </button>
        </div>
      </div>
      {/* Outside the bar's box: its transform would otherwise be what "fixed" is fixed to. */}
      {step.kind === "closing" && step.picked && (
        <div
          style={{
            position: "fixed",
            top: (at?.y ?? 84) + 30,
            left: at?.x ?? (focus ? 0 : 200),
            right: at?.x !== undefined ? 16 : 0,
            display: "flex",
            justifyContent: at?.x !== undefined ? "flex-start" : "center",
            pointerEvents: "none",
            zIndex: 45,
          }}
        >
          <ClosingCard key={s.started} picked={step.picked} readIn={readIn} onReadNow={() => setReadIn(0)} />
        </div>
      )}
      {step.kind === "prayer" && (
        <PrayThrough
          key={s.started}
          list={app.prayer}
          onChange={app.setPrayer}
          onClose={() => goRef.current(1)}
          doneLabel={t("Go on")}
          chapter={(b, c) => api.chapter(app.settings.bible, b, c)}
        />
      )}
      {step.kind === "still" && (
        <div
          style={{
            position: "fixed",
            top: (at?.y ?? 84) + 30,
            left: at?.x ?? (focus ? 0 : 200),
            right: at?.x !== undefined ? 16 : 0,
            display: "flex",
            justifyContent: at?.x !== undefined ? "flex-start" : "center",
            pointerEvents: "none",
            zIndex: 45,
          }}
        >
          <StillCard key={`${s.started}.${s.i}`} minutes={step.minutes} onDone={() => goRef.current(1)} />
        </div>
      )}
      {step.kind === "worship" && (
        <div
          style={{
            position: "fixed",
            top: (at?.y ?? 84) + 30,
            left: at?.x ?? (focus ? 0 : 200),
            right: at?.x !== undefined ? 16 : 0,
            display: "flex",
            justifyContent: at?.x !== undefined ? "flex-start" : "center",
            pointerEvents: "none",
            zIndex: 45,
          }}
        >
          <WorshipCard key={s.started} step={step} started={playing} countdown={countdown} onPlay={() => setPlaying(true)} />
        </div>
      )}
    </>
  );
}

/** The Be still part: a quiet pause, its time counting down, a bell at the end, then on. */
function StillCard({ minutes, onDone }: { minutes: number; onDone: () => void }) {
  const [left, setLeft] = useState(minutes * 60);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    if (left <= 0) {
      chime();
      const t = window.setTimeout(onDone, 2500);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left, paused]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      className="card"
      style={{
        pointerEvents: "auto",
        width: 380,
        maxWidth: "calc(100% - 48px)",
        padding: "20px 24px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        textAlign: "center",
        boxShadow: "0 10px 30px var(--shadow)",
      }}
    >
      <span className="label">{t("Be still")}</span>
      <div style={{ font: "500 44px/1 var(--display)", fontVariantNumeric: "tabular-nums" }} aria-live="off">
        {mmss(Math.max(0, left))}
      </div>
      <div style={{ font: "italic 17px/1.4 var(--serif)", color: "var(--muted)" }}>
        {t("Be still, and know that I am God. Psalm 46:10")}
      </div>
      <button className="btn small" type="button" onClick={() => setPaused((p) => !p)} disabled={left <= 0}>
        {paused ? <Play size={11} /> : <Pause size={11} />}
        {paused ? t("Carry on") : t("Pause")}
      </button>
    </div>
  );
}

/** In the bar during the Worship part: Play until the songs start, then the song playing, with pause and skip. */
function WorshipNow({
  step,
  now,
  started,
  onPlay,
  control,
}: {
  step: Extract<QuietStep, { kind: "worship" }>;
  now: MusicState | null;
  started: boolean;
  onPlay: () => void;
  control: (cmd: "pause" | "play" | "next" | "show") => void;
}) {
  const app = useApp();
  // Wrapped: .working keeps to the top of a column (Ask's), and the bar centres its items.
  if (!step.picked)
    return (
      <span style={{ display: "inline-flex", alignItems: "center" }}>
        <Working text={t("Choosing songs")} />
      </span>
    );
  if (!step.picked.length) return null; // the card says why
  if (!started)
    return (
      <button
        className="btn small"
        type="button"
        title={isMac ? t("Play today's songs in Music") : t("Play today's songs")}
        onClick={onPlay}
      >
        <Play size={11} />
        {t("Play songs")}
      </button>
    );
  const playing = now?.ours && now.state === "playing";
  const k = now?.ours ? step.picked.findIndex((x) => x.name === now.name) : -1;
  return (
    <>
      <span className="n" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0, maxWidth: 320 }}>
        {now?.ours ? (
          <>
            {k >= 0 ? `${t("{n} of {total}", { n: k + 1, total: step.picked.length })} · ` : ""}
            {now.name} — {now.artist}
          </>
        ) : (
          t("Starting…")
        )}
      </span>
      {/* Until Music says the playlist is on, there's nothing of ours to pause or skip. */}
      <button
        className="ibtn"
        type="button"
        disabled={!now?.ours}
        aria-label={playing ? t("Pause") : t("Play")}
        title={playing ? t("Pause (Space · F8)") : t("Play (F8)")}
        onClick={() => control(playing ? "pause" : "play")}
      >
        {playing ? <Pause size={12} /> : <Play size={12} />}
      </button>
      <button
        className="ibtn"
        type="button"
        disabled={!now?.ours}
        aria-label={t("Next song")}
        title={t("Next song (F9)")}
        onClick={() => control("next")}
      >
        <Icon name="fwd" />
      </button>
      {now?.ours && now.duration > 0 && <SongProgress now={now} />}
      <button
        className="btn small"
        type="button"
        disabled={!now?.ours}
        title={t("Show the words in the reading column")}
        onClick={() => app.openLyrics()}
      >
        <Icon name="quote" size={12} />
        {t("Lyrics")}
      </button>
    </>
  );
}

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

/** How far through the song Music is: asked every second, counted on here in between. */
function SongProgress({ now }: { now: MusicState }) {
  const [pos, setPos] = useState(now.position);
  useEffect(() => {
    const from = performance.now();
    setPos(now.position);
    if (now.state !== "playing") return;
    const tick = window.setInterval(() => setPos(now.position + (performance.now() - from) / 1000), 250);
    return () => window.clearInterval(tick);
  }, [now]);
  const at = Math.min(Math.max(pos, 0), now.duration);
  return (
    <span className="song-progress" title={t("{at} of {total}", { at: mmss(at), total: mmss(now.duration) })}>
      <span className="song-time">{mmss(at)}</span>
      <span className="song-track">
        <i style={{ width: `${(at / now.duration) * 100}%` }} />
      </span>
      <span className="song-time">−{mmss(now.duration - at)}</span>
    </span>
  );
}

/** Under the bar during the Worship part: what today's reading is about, and why each song was chosen. */
function WorshipCard({
  step,
  started,
  countdown,
  onPlay,
}: {
  step: Extract<QuietStep, { kind: "worship" }>;
  started: boolean;
  countdown: number | null;
  onPlay: () => void;
}) {
  const [hidden, setHidden] = useState(false);
  const drag = useDrag(true); // remounted for each Worship part, so it opens in place
  // Once the songs play, the Lyrics page takes over, with each song's reason under its name.
  if (!step.picked || hidden || started) return null;
  return (
    <div
      className="card"
      data-drag
      style={{
        ...drag.style,
        cursor: undefined,
        pointerEvents: "auto",
        width: 560,
        maxWidth: "calc(100% - 48px)",
        padding: "14px 18px 16px",
        boxShadow: "0 14px 40px var(--shadow)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        maxHeight: "60vh",
        overflow: "auto",
      }}
    >
      {/* Picked up by its heading, so the songs' reasons can still be selected and scrolled. */}
      <div {...drag.bind} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "grab", touchAction: "none" }}>
        <span className="label">
          {step.label} · {step.when === "before" ? t("before your reading") : t("after your reading")}
        </span>
        <button
          className="ibtn"
          type="button"
          aria-label={t("Hide")}
          title={t("Hide this card")}
          style={{ marginInlineStart: "auto" }}
          onClick={() => setHidden(true)}
        >
          <Icon name="x" />
        </button>
      </div>
      <PickedSongs intro={step.intro} note={step.note} songs={step.picked} />
      {step.picked.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            className="btn primary"
            type="button"
            title={isMac ? t("Play today's songs in Music") : t("Play today's songs")}
            onClick={onPlay}
          >
            <Play size={12} />
            {t("Play songs")}
          </button>
          {countdown !== null && <span className="n">{t("Starting in {n}s", { n: countdown })}</span>}
        </div>
      )}
    </div>
  );
}

/** Under the bar during the closing verse: what the day's readings came to, and how the passage
 *  sums it up. The passage itself is lit in the chapter open behind it, so it isn't repeated here. */
function ClosingCard({
  picked,
  readIn,
  onReadNow,
}: {
  picked: Closing;
  /** Seconds until it's read aloud, with audio. */
  readIn: number | null;
  onReadNow: () => void;
}) {
  const [hidden, setHidden] = useState(false);
  const drag = useDrag(true);
  if (hidden) return null;
  return (
    <div
      className="card"
      data-drag
      style={{
        ...drag.style,
        cursor: undefined,
        pointerEvents: "auto",
        width: 620,
        maxWidth: "calc(100% - 48px)",
        padding: "14px 18px 16px",
        boxShadow: "0 14px 40px var(--shadow)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        maxHeight: "40vh",
        overflow: "auto",
      }}
    >
      <div {...drag.bind} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "grab", touchAction: "none" }}>
        <span className="label">
          {t("Closing verse")} · {fmtRefUI({ book: picked.b, chapter: picked.c, verse: picked.v, to: picked.v2 })}
        </span>
        <button
          className="ibtn"
          type="button"
          aria-label={t("Hide")}
          title={t("Hide this card")}
          style={{ marginInlineStart: "auto" }}
          onClick={() => setHidden(true)}
        >
          <Icon name="x" />
        </button>
      </div>
      {picked.why && <p style={{ margin: 0, font: "400 15px/1.55 var(--serif)" }}>{picked.why}</p>}
      {picked.note && (
        <div className="hint" style={{ fontSize: 12.5 }}>
          {picked.note}
        </div>
      )}
      {readIn !== null && readIn > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span className="n">{t("Read aloud in {n}s", { n: readIn })}</span>
          <button className="btn small" type="button" onClick={onReadNow}>
            <Icon name="speaker" size={12} />
            {t("Read now")}
          </button>
        </div>
      )}
    </div>
  );
}
