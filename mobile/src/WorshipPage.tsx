// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Worship in Quiet time on an iPhone or iPad: the songs the computer chose for the day, played in Music
// (tes-native's playSongs), shown as the desktop's Lyrics page shows them: the artwork blurred behind,
// pictures coming and going (Visions), and the words in time with the song, the line being sung lit
// (LRCLIB, lyrics.ts). On to the next step when the last song has played.

import { invoke } from "@tauri-apps/api/core";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { artworkFor, Lyrics, lyricsFor } from "../../src/lyrics";
import { Visions } from "../../src/Visions";
import { Flames } from "../../src/Flames";
import type { DayPicks } from "../../src/sync";
import { Icon } from "./icons";
import { MUSIC_APP } from "./worshipStore";

export interface MusicNow {
  state: "playing" | "paused" | "stopped";
  index: number;
  time: number;
  length: number;
  name?: string;
  artist?: string;
  album?: string;
  bpm?: number;
}
const STOPPED: MusicNow = { state: "stopped", index: -1, time: 0, length: 0 };

/** Music on an iPhone or iPad (tes-native's music), after `action`. */
export const music = (action: "state" | "pause" | "play" | "toggle" | "next" | "stop") =>
  invoke<MusicNow>("plugin:tes-native|music", { action }).catch(() => STOPPED);

/** For the Quiet time bar's play/pause and next song (QuietSession.tsx): whether songs are playing here,
 *  whether they play now, and whether another comes after this one. */
interface Controls {
  on: boolean;
  playing: boolean;
  more: boolean;
  /** How far into the song (seconds) when Music was last asked, and the song's length (0 unknown). */
  time: number;
  length: number;
}
const OFF: Controls = { on: false, playing: false, more: false, time: 0, length: 0 };
let controls: Controls = OFF;
const watchers = new Set<() => void>();
const putControls = (c: Controls) => {
  if ((Object.keys(c) as (keyof Controls)[]).every((k) => c[k] === controls[k])) return;
  controls = c;
  watchers.forEach((w) => w());
};
export const useWorshipControls = () =>
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => watchers.delete(f);
    },
    () => controls,
  );
/** The bar's buttons: shown at once as pressed, and Music asked. */
export const worshipToggle = () => {
  putControls({ ...controls, playing: !controls.playing });
  music("toggle");
};
export const worshipNext = () => {
  if (controls.more) music("next");
};

/** Seconds to read `text` before the songs start (the computer's Quiet time, QuietTime.tsx). */
const readTime = (text: string) => Math.min(40, Math.max(8, Math.round(text.split(/\s+/).filter(Boolean).length / 3) + 3));

/** How much larger the line being sung is drawn. */
const LIT = 1.32;

export function WorshipPage({
  label,
  songs,
  intro,
  onDone,
}: {
  label: string;
  songs: DayPicks["songs"];
  intro?: string;
  onDone: () => void;
}) {
  /** How many will play, once Music has them; 0 when none could be played here, and why (Android:
   *  "access" without notification access, "none" not found, "app" Apple Music didn't start). */
  const [count, setCount] = useState<number | null>(null);
  const [why0, setWhy0] = useState("");
  const [now, setNow] = useState<MusicNow | null>(null);
  // Music's position when last asked, and when, so the time runs on between asks.
  const heard = useRef({ pos: 0, t: 0, playing: false });
  const [t, setT] = useState(0);
  const [attempt, setAttempt] = useState(0);
  // Time to read why the songs were chosen first, as on the computer, then they play; Play songs starts them now.
  const [started, setStarted] = useState(false);
  const [countdown, setCountdown] = useState(() => readTime([intro, ...songs.map((x) => x.why)].join(" ")));
  useEffect(() => {
    if (started) return;
    const t = window.setInterval(() => setCountdown((n) => n - 1), 1000);
    return () => window.clearInterval(t);
  }, [started]);
  useEffect(() => {
    if (!started && countdown <= 0) setStarted(true);
  }, [countdown, started]);
  useEffect(() => {
    if (!started) return;
    // The store is the region's: en-ZA's is za.
    const country = (/-([A-Za-z]{2})\b/.exec(Intl.DateTimeFormat().resolvedOptions().locale)?.[1] ?? "us").toLowerCase();
    setCount(null);
    invoke<{ count: number; reason?: string }>("plugin:tes-native|play_songs", {
      songs: songs.map(({ name, artist }) => ({ name, artist })),
      country,
    })
      .then((r) => {
        setCount(r.count);
        setWhy0(r.reason ?? "");
      })
      .catch(() => setCount(0));
  }, [attempt, started]); // eslint-disable-line react-hooks/exhaustive-deps
  // Back from Android's settings with notification access given: tried again.
  useEffect(() => {
    if (why0 !== "access") return;
    const back = () => document.visibilityState === "visible" && setAttempt((n) => n + 1);
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [why0]);
  // Asked every second until the last song has played: Music stops, or comes back to the start paused.
  useEffect(() => {
    if (!count) return;
    let played = false;
    let last = false;
    let gone = false;
    const poll = window.setInterval(async () => {
      const m = await music("state");
      if (gone) return;
      heard.current = { pos: m.time, t: performance.now(), playing: m.state === "playing" };
      setNow(m);
      if (m.state === "playing") played = true;
      if (m.index === count - 1) last = true;
      const ended =
        played &&
        (m.state === "stopped" ||
          (m.state === "paused" && last && m.index <= 0 && m.time < 1) ||
          (m.state === "paused" && m.index === count - 1 && m.length > 0 && m.length - m.time < 1.5));
      if (ended) {
        window.clearInterval(poll);
        onDone();
      }
    }, 1000);
    const tick = window.setInterval(() => {
      const h = heard.current;
      setT(h.playing ? h.pos + (performance.now() - h.t) / 1000 : h.pos);
    }, 200);
    return () => {
      gone = true;
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps

  // The song playing: Music's own name for it, else the one chosen at its place in the list.
  const chosen = now && now.index >= 0 ? songs[now.index] : undefined;
  const name = now?.name || chosen?.name || "";
  const artist = now?.artist || chosen?.artist || "";
  const key = `${name}\u0000${artist}`;
  const [words, setWords] = useState<{ key: string; lyrics: Lyrics | null } | null>(null);
  const [art, setArt] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!name) return;
    let dead = false;
    lyricsFor(name, artist, now?.album ?? "", now?.length ?? 0, "")
      .then((lyrics) => !dead && setWords({ key, lyrics }))
      .catch(() => !dead && setWords({ key, lyrics: null }));
    artworkFor(name, artist, now?.album ?? "")
      .then((url) => !dead && setArt({ key, url }))
      .catch(() => !dead && setArt({ key, url: null }));
    return () => {
      dead = true;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const lyrics = words?.key === key ? words.lyrics : undefined;
  const artUrl = art?.key === key ? art.url : null;
  const why = chosen && chosen.name === name ? chosen.why : songs.find((x) => x.name === name)?.why;

  let cur = -1;
  if (lyrics?.timed) for (let i = 0; i < lyrics.lines.length && lyrics.lines[i].at! <= t + 0.2; i++) cur = i;
  // A rest, where nothing is sung, shown as dots after line `after` (-1: before the first), as on the
  // desktop: the intro, an empty line (a break the lyrics mark), or a long gap after a line once it's sung.
  let rest: { after: number; from: number; to: number } | null = null;
  if (lyrics?.timed && now?.state === "playing" && lyrics.lines.length) {
    const L = lyrics.lines;
    const end = now.length || L[L.length - 1].at! + 10;
    const next = L[cur + 1]?.at ?? end;
    if (cur < 0) {
      if (L[0].at! > 3) rest = { after: -1, from: 0, to: L[0].at! };
    } else if (!L[cur].text) rest = { after: cur, from: L[cur].at!, to: next };
    else if (next - L[cur].at! > 10) {
      // Roughly how long the line takes to sing.
      const sung = L[cur].at! + Math.max(4, Math.min(L[cur].text.length * 0.15, 7));
      if (t >= sung && cur < L.length - 1) rest = { after: cur, from: sung, to: next };
    }
    if (rest && rest.to - rest.from < 2.5) rest = null;
  }
  const lit = rest?.after === cur ? -1 : cur;
  const scroller = useRef<HTMLDivElement>(null);
  const target = rest ? "[data-rest]" : lit >= 0 ? `[data-line="${lit}"]` : null;
  useEffect(() => {
    const el = target ? scroller.current?.querySelector<HTMLElement>(target) : null;
    const box = scroller.current;
    if (!el || !box) return;
    // The line being sung a third of the way down.
    box.scrollTo({ top: el.offsetTop - box.clientHeight / 3, behavior: "smooth" });
  }, [target, lit]);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [key]);
  // Where the words are across the page, for the pictures to keep beside them.
  const page = useRef<HTMLDivElement>(null);
  const wordsAt = () => {
    const p = page.current?.getBoundingClientRect();
    const box = scroller.current;
    if (!p || !box) return null;
    let left = Infinity;
    let right = -Infinity;
    const r = document.createRange();
    for (const el of box.querySelectorAll("[data-line], p, h1")) {
      r.selectNodeContents(el);
      const b = r.getBoundingClientRect();
      if (!b.width) continue;
      left = Math.min(left, b.left);
      right = Math.max(right, b.right);
    }
    return left < right ? { left: left - p.left, right: right - p.left } : null;
  };
  const songTime = () => {
    const h = heard.current;
    return h.playing ? h.pos + (performance.now() - h.t) / 1000 : h.pos;
  };
  const playing = now?.state === "playing";
  const on = !!count && !!name;
  useEffect(() => {
    putControls({
      on: !!count,
      playing,
      more: !!count && !!now && now.index < count - 1,
      time: now?.time ?? 0,
      length: now?.length ?? 0,
    });
  }, [count, now]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => putControls(OFF), []);

  return (
    <div className="worship" role="dialog" aria-label={label} ref={page}>
      {artUrl && (
        <div className="worship-art" aria-hidden>
          <img key={artUrl} src={artUrl} alt="" />
        </div>
      )}
      {on && lyrics === null && (
        <div className="worship-art" aria-hidden style={{ opacity: 0.85 }}>
          <Flames bpm={now?.bpm ?? 0} playing={playing} time={songTime} dark />
        </div>
      )}
      {on && (
        <div className="worship-art" aria-hidden>
          <Visions
            bpm={now?.bpm ?? 0}
            playing={playing}
            time={songTime}
            dark
            art={artUrl}
            words={wordsAt}
            song={[name, ...(lyrics?.lines.map((l) => l.text) ?? [])].join("\n")}
            flames={lyrics === null}
          />
        </div>
      )}
      <header className="worship-head">
        {artUrl && <img className="worship-cover" src={artUrl} alt="" />}
        <div>
          <span className="label">
            {label}
            {on && count > 1 ? ` · ${Math.max(0, now!.index) + 1} of ${count}` : ""}
          </span>
          <h1>{name || label}</h1>
          {artist && <span className="m">{artist}</span>}
        </div>
      </header>
      {why && <p className="worship-why">{why}</p>}
      {!on && intro && <p className="worship-why">{intro}</p>}
      <div className="worship-words" ref={scroller}>
        {!started ? (
          <div className="worship-ahead">
            {songs.map((x, k) => (
              <div key={k}>
                <b>{x.name}</b> <span className="m">· {x.artist}</span>
                {x.why && <p>{x.why}</p>}
              </div>
            ))}
            <div className="worship-start">
              <button className="primary" onClick={() => setStarted(true)}>
                <Icon name="play" size={16} />
                Play songs
              </button>
              <span className="m">Starting in {countdown}s</span>
            </div>
          </div>
        ) : count === null ? (
          <p className="m worship-wait">
            <span className="spin" />
            Starting in {MUSIC_APP}…
          </p>
        ) : count === 0 && why0 === "access" ? (
          <>
            <p className="m">
              To start songs in Apple Music, Two-edged Sword needs notification access. It uses it only to start and follow the songs; it
              doesn't read your notifications.
            </p>
            <button className="secondary worship-play" onClick={() => invoke("plugin:tes-native|ask_music_access").catch(() => {})}>
              Turn on notification access…
            </button>
          </>
        ) : count === 0 ? (
          <p className="m">
            {why0 === "app"
              ? "Apple Music didn't start. Check it's installed and signed in."
              : why0 === "none"
                ? "These songs weren't found in Apple Music."
                : "These songs couldn't be played here. Allow Two-edged Sword to use Apple Music in Settings, and check they're in your library or that you have Apple Music."}
          </p>
        ) : !name ? (
          <p className="m worship-wait">
            <span className="spin" />
            Starting in {MUSIC_APP}…
          </p>
        ) : lyrics === undefined ? (
          <p className="m">Finding the words…</p>
        ) : lyrics === null ? (
          <p className="m">No words found for this song.</p>
        ) : (
          <div className={`worship-lines${lyrics.timed ? " timed" : ""}`}>
            {rest?.after === -1 && <Rest {...rest} t={t} />}
            {lyrics.lines.map((l, i) => (
              <Fragment key={i}>
                <div
                  data-line={i}
                  className={lyrics.timed ? `lyric${i === lit ? " now" : ""}` : undefined}
                  style={
                    lyrics.timed
                      ? {
                          // The line being sung stands forward, larger; those around it fall away,
                          // smaller and fainter the further from it they are.
                          transform: `scale(${i === lit ? LIT : 0.62 + 0.54 * 0.82 ** (Math.abs(i - lit) - 1)})`,
                          opacity: i === lit ? 1 : Math.max(0.2, (i < cur ? 0.4 : 0.6) - 0.06 * Math.abs(i - lit)),
                          minHeight: l.text ? undefined : 0,
                        }
                      : { minHeight: l.text ? undefined : "0.8em" }
                  }
                >
                  {l.text}
                </div>
                {rest?.after === i && <Rest {...rest} t={t} />}
              </Fragment>
            ))}
            <p className="m worship-source">
              {lyrics.source === "lrclib" ? "Lyrics from LRCLIB" : "Lyrics saved with the song"}
              {lyrics.timed ? "" : " · not timed"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Three dots through a rest, as Music shows: each fills in turn as the rest goes by, the three
 *  gently breathing, and they fade as the words come back (the desktop's LyricsPage). */
function Rest({ from, to, t }: { from: number; to: number; t: number }) {
  const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return (
    <div data-rest className={`lyric-rest${to - t < 0.6 ? " ending" : ""}`}>
      {[0, 1, 2].map((k) => (
        <span key={k} style={{ opacity: 0.25 + 0.75 * Math.min(1, Math.max(0, p * 3 - k)) }} />
      ))}
    </div>
  );
}
