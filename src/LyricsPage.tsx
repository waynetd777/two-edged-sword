// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The words of the song playing in Music, in the reading column: the line being sung lit and kept
// in the middle, when the lyrics are timed. Music is asked where it is every second; in between
// the time is counted on here. Why the song was chosen is shown, for Quiet time's Worship part or a chapter.

import { Fragment, useEffect, useRef, useState } from "react";
import { api, MusicState } from "./api";
import { parseRef } from "./bible";
import { plainText } from "./esword";
import { t } from "./i18n";
import { Icon, Pause, Play } from "./icons";
import { artworkFor, LrclibBusy, Lyrics, lyricsFor, sceneSong } from "./lyrics";
import { useMusicState } from "./music";
import { ReadingColumnTopbar, useEscExitsFocus } from "./ReadingColumn";
import { useApp } from "./state";
import { Flames } from "./Flames";
import { Visions } from "./Visions";
import { VISIONS } from "./pictures";
import type { Verse } from "./pictures/kit";
import { scrollToThird } from "./ui";
import { chapterPlaying } from "./worship";
import { isMac, shortcut } from "./keys";
import { fmtRefUI } from "./booknames";

const plainLines = (text: string): Lyrics => ({
  lines: text.split(/\r?\n/).map((l) => ({ text: l.trim() })),
  timed: false,
  source: "music",
});

/** How much larger the line being sung is drawn. */
const LIT = 1.32;

export function LyricsPage({ focus, setFocus }: { focus: boolean; setFocus: (f: boolean) => void }) {
  const app = useApp();
  const verses = usePictureVerses(app.settings.songVisions && app.settings.songVerses, app.settings.songVerseBible || app.defaultBible);
  // Always dark, whatever the theme (styles.css, .lyrics-body).
  const dark = true;
  const [now, setNow] = useState<MusicState | null>(null);
  // Music's position when last asked, and when that was, so the time runs on between asks.
  const heard = useRef({ pos: 0, t: 0, playing: false });
  const [pos, setPos] = useState(0);
  // What Music is playing (asked every second, shared with Quiet time's bar); in screenshot mode
  // the scene's song instead, playing on from its position as Music's would.
  const music = useMusicState(!sceneSong);
  const [scene, setScene] = useState<MusicState | null>(null);
  useEffect(() => {
    const began = performance.now();
    // Looked for at each tick, as Music would be asked.
    const at = () => {
      const sc = sceneSong;
      if (sc)
        setScene({
          state: "playing",
          ours: false,
          album: "",
          lyrics: "",
          bpm: 0,
          ...sc,
          position: sc.position + (performance.now() - began) / 1000,
        });
    };
    at();
    const poll = window.setInterval(at, 1000);
    return () => window.clearInterval(poll);
  }, []);
  const st = scene ?? music.now;
  const error = scene ? null : music.error;
  useEffect(() => {
    if (!st) return;
    heard.current = { pos: st.position, t: performance.now(), playing: st.state === "playing" };
    setNow((n) =>
      n && n.name === st.name && n.artist === st.artist && n.state === st.state && n.lyrics === st.lyrics
        ? { ...n, position: st.position }
        : st,
    );
  }, [st]);
  useEffect(() => {
    const tick = window.setInterval(() => {
      const h = heard.current;
      setPos(h.playing ? h.pos + (performance.now() - h.t) / 1000 : h.pos);
    }, 200);
    return () => window.clearInterval(tick);
  }, []);

  const name = now?.name ?? "";
  const artist = now?.artist ?? "";
  const [words, setWords] = useState<{ key: string; lyrics: Lyrics | null; failed?: "offline" | "busy" } | null>(null);
  const key = `${name}\u0000${artist}`;
  useEffect(() => {
    if (!name) return;
    let dead = false;
    const saved = now?.lyrics ?? "";
    lyricsFor(name, artist, now?.album ?? "", now?.duration ?? 0, saved)
      .then((lyrics) => !dead && setWords({ key, lyrics }))
      .catch(
        (e) =>
          !dead && setWords({ key, lyrics: saved.trim() ? plainLines(saved) : null, failed: e instanceof LrclibBusy ? "busy" : "offline" }),
      );
    return () => {
      dead = true;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const lyrics = words?.key === key ? words.lyrics : undefined;
  const [cover, setCover] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!name) return;
    let dead = false;
    artworkFor(name, artist, now?.album ?? "")
      .then((url) => !dead && setCover({ key, url }))
      .catch(() => !dead && setCover({ key, url: null }));
    return () => {
      dead = true;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const artUrl = cover?.key === key && !!name ? cover.url : null;

  // The line being sung: the last one started.
  let cur = -1;
  if (lyrics?.timed) for (let i = 0; i < lyrics.lines.length && lyrics.lines[i].at! <= pos + 0.2; i++) cur = i;
  // A rest, where nothing is sung, shown as dots after line `after` (-1: before the first): the
  // intro, an empty line (a break the lyrics mark), or a long gap after a line once it's been sung.
  let rest: { after: number; from: number; to: number } | null = null;
  if (lyrics?.timed && now?.state === "playing" && lyrics.lines.length) {
    const L = lyrics.lines;
    const end = now.duration || L[L.length - 1].at! + 10;
    const next = L[cur + 1]?.at ?? end;
    if (cur < 0) {
      if (L[0].at! > 3) rest = { after: -1, from: 0, to: L[0].at! };
    } else if (!L[cur].text) rest = { after: cur, from: L[cur].at!, to: next };
    else if (next - L[cur].at! > 10) {
      // Roughly how long the line takes to sing.
      const sung = L[cur].at! + Math.max(4, Math.min(L[cur].text.length * 0.15, 7));
      if (pos >= sung && cur < L.length - 1) rest = { after: cur, from: sung, to: next };
    }
    if (rest && rest.to - rest.from < 2.5) rest = null;
  }
  const lit = rest?.after === cur ? -1 : cur;
  const scroller = useRef<HTMLElement>(null);
  const heading = useRef<HTMLDivElement>(null);
  const target = rest ? `[data-rest]` : lit >= 0 ? `[data-line="${lit}"]` : null;
  useEffect(() => {
    if (target) scrollToThird(scroller.current?.querySelector(target));
  }, [target, lit]);
  // In braces: Edge's engine (Windows) has scrollTo return a promise, which React would take for
  // the effect's clean-up and call.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [key]);

  useEscExitsFocus(focus, setFocus);

  // Why the song was chosen: by Quiet time, while it plays in the Worship part, or for a chapter.
  const s = app.session;
  const step = s?.steps[s.i];
  const worship = step?.kind === "worship";
  const why = !now?.ours
    ? undefined
    : worship
      ? step.picked?.find((x) => x.name === name)?.why
      : chapterPlaying.find((x) => x.name === name)?.why;
  // Pause and skip for the app's playlist; in the Worship part, the Quiet time bar has them.
  const control = (cmd: "pause" | "play" | "next") => api.musicControl(cmd).catch((e) => app.toast(String(e)));
  const playing = now?.state === "playing";

  const tools = (
    <div style={{ display: "flex", gap: 2 }}>
      {now?.ours && !worship && (
        <>
          <button
            className="ibtn"
            type="button"
            aria-label={playing ? t("Pause") : t("Play")}
            title={playing ? t("Pause") : t("Play")}
            onClick={() => control(playing ? "pause" : "play")}
          >
            {playing ? <Pause size={12} /> : <Play size={12} />}
          </button>
          <button className="ibtn" type="button" aria-label={t("Next song")} title={t("Next song")} onClick={() => control("next")}>
            <Icon name="fwd" />
          </button>
        </>
      )}
      {isMac && (
        <button
          className="ibtn"
          type="button"
          aria-label={t("Open Music")}
          title={t("Open Music")}
          onClick={() => api.musicControl("show").catch((e) => app.toast(String(e)))}
        >
          <Icon name="export" />
        </button>
      )}
      {!focus && (
        <button
          className="ibtn"
          type="button"
          aria-label={t("Focus mode")}
          title={shortcut(t("Focus mode (⌘.)"))}
          onClick={() => setFocus(true)}
        >
          <Icon name="focus" />
        </button>
      )}
    </div>
  );

  const stopped = !now || now.state === "stopped" || !name;
  // How far across the page the words run, focus mode or not: every line's text (not its box,
  // which is the column's width), and the heading above them, so a picture can keep beside them.
  // Each sung line is measured as if it were the one being sung, at its largest: measured as
  // drawn, the words' width changed whenever the line being sung did, or a rest's dots came, and
  // the pictures beside them faded out before their time.
  const wordsAt = () => {
    const page = scroller.current?.parentElement?.getBoundingClientRect();
    if (!page) return null;
    let left = Infinity,
      right = -Infinity;
    const r = document.createRange();
    for (const el of scroller.current!.querySelectorAll("[data-line], [data-rest], p")) {
      r.selectNodeContents(el);
      const b = el.hasAttribute("data-rest") ? el.getBoundingClientRect() : r.getBoundingClientRect();
      if (!b.width) continue;
      let l = b.left,
        rt = b.right;
      const line = el as HTMLElement;
      if (line.dataset.line !== undefined && line.style.transform) {
        // Its scale now, and the point it grows from (its left edge, or its middle in focus mode).
        const now = new DOMMatrix(getComputedStyle(line).transform).a || 1;
        const box = line.getBoundingClientRect();
        const o = focus ? box.left + box.width / 2 : box.left;
        l = o + ((l - o) / now) * LIT;
        rt = o + ((rt - o) / now) * LIT;
      }
      left = Math.min(left, l);
      right = Math.max(right, rt);
    }
    for (const el of scroller.current!.parentElement!.querySelectorAll(".lyrics-cover, [data-quiet-anchor]")) {
      r.selectNodeContents(el);
      const b = el.tagName === "IMG" ? el.getBoundingClientRect() : r.getBoundingClientRect();
      if (!b.width) continue;
      left = Math.min(left, b.left);
      right = Math.max(right, b.right);
    }
    return left < right ? { left: left - page.left, right: right - page.left } : null;
  };
  const songTime = () => {
    const h = heard.current;
    return h.playing ? h.pos + (performance.now() - h.t) / 1000 : h.pos;
  };
  return (
    <div className="main lyrics-page" style={{ minHeight: 0 }}>
      {/* The top bar keeps the app's theme, except in focus mode, where it is part of the dark page. */}
      {!focus && <ReadingColumnTopbar focus={false} setFocus={setFocus} tools={tools} />}
      <div className="lyrics-body">
        {/* The artwork, large and blurred, behind everything: as Music's full-screen view. */}
        {artUrl && (
          <div className="lyrics-art" aria-hidden>
            <img key={artUrl} src={artUrl} alt="" />
          </div>
        )}
        {/* No words: flames, swelling to the song's tempo, in front of the artwork. */}
        {!stopped && lyrics === null && (
          <div className="lyrics-art" aria-hidden style={{ opacity: 0.85 }}>
            <Flames bpm={now?.bpm ?? 0} playing={now?.state === "playing"} time={songTime} dark={dark} />
          </div>
        )}
        {/* Pictures that come and go, words or not, in the artwork's colours (Visions). */}
        {!stopped && app.settings.songVisions && (
          <div className="lyrics-art" aria-hidden>
            <Visions
              bpm={now?.bpm ?? 0}
              playing={now?.state === "playing"}
              time={songTime}
              dark={dark}
              art={artUrl}
              words={wordsAt}
              song={[name, ...(lyrics?.lines.map((l) => l.text) ?? [])].join("\n")}
              verses={verses}
              flames={lyrics === null}
              ceiling={() => {
                const el = heading.current;
                return el ? el.getBoundingClientRect().bottom - el.parentElement!.getBoundingClientRect().top : 0;
              }}
            />
          </div>
        )}
        {focus && <ReadingColumnTopbar focus setFocus={setFocus} tools={tools} />}
        {/* The song's heading stays put while its words scroll under it. */}
        <div
          ref={heading}
          style={{ flexShrink: 0, padding: focus ? "18px 10% 14px" : "18px 40px 14px 36px", textAlign: focus ? "center" : undefined }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, justifyContent: focus ? "center" : undefined }}>
            {artUrl && <img className="lyrics-cover" src={artUrl} alt="" />}
            <div>
              <div className="label">{stopped ? t("Lyrics") : t("Lyrics · {artist}", { artist })}</div>
              <h1 data-quiet-anchor style={{ margin: "6px 0 0", font: "500 30px/1.15 var(--display)" }}>
                {stopped ? t("Nothing playing") : name}
              </h1>
            </div>
          </div>
          {why && <p style={{ margin: "10px 0 0", font: "400 15px/1.55 var(--serif)", color: "var(--muted)" }}>{why}</p>}
        </div>
        <main
          ref={scroller}
          className="scroll lyrics-words"
          style={{ flex: "1 1 auto", padding: focus ? "0 10% 66vh" : "0 40px 66vh 36px" }}
        >
          {error ? (
            <p className="err">{error}</p>
          ) : stopped ? (
            <p className="n">
              {isMac
                ? t("Play a song in Music and its words show here.")
                : t("Play songs from Quiet time or Songs for the chapter, and their words show here.")}
            </p>
          ) : lyrics === undefined ? (
            <p className="n">{t("Finding the words…")}</p>
          ) : !lyrics ? (
            <p className="n">
              {words?.failed === "busy"
                ? t("No lyrics found for this song (LRCLIB is busy; try again in a moment).")
                : words?.failed
                  ? t("No lyrics found for this song (couldn't reach LRCLIB).")
                  : t("No lyrics found for this song.")}
            </p>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: focus ? "center" : undefined,
                textAlign: focus ? "center" : undefined,
                gap: lyrics.timed ? 14 : 4,
                paddingTop: 8,
              }}
            >
              {rest?.after === -1 && <Rest {...rest} t={pos} focus={focus} />}
              {lyrics.lines.map((l, i) => (
                <Fragment key={i}>
                  <div
                    data-line={i}
                    className={lyrics.timed ? `lyric${i === lit ? " now" : ""}` : undefined}
                    style={{
                      font: lyrics.timed ? "600 30px/1.3 var(--display)" : "400 20px/1.5 var(--serif)",
                      minHeight: l.text ? undefined : lyrics.timed ? 0 : "0.8em",
                      transformOrigin: focus ? "center" : "left center",
                      // Short enough to fit the column even drawn at its largest, as the line being sung.
                      maxWidth: lyrics.timed ? `${100 / LIT}%` : undefined,
                      // The line being sung stands forward, larger; those before and after fall
                      // away into the distance, smaller and fainter the further from it they are.
                      // 1.32 for the line being sung, 1.16 for the ones next to it, then each line further
                      // away a step closer to 0.62, the smallest, so the sizes fall away in proportion.
                      transform: lyrics.timed ? `scale(${i === lit ? LIT : 0.62 + 0.54 * 0.82 ** (Math.abs(i - lit) - 1)})` : undefined,
                      transition: lyrics.timed ? "transform 0.5s ease, opacity 0.5s ease" : undefined,
                      opacity: lyrics.timed && i !== lit ? Math.max(0.2, (i < cur ? 0.4 : 0.6) - 0.06 * Math.abs(i - lit)) : 1,
                    }}
                  >
                    {l.text}
                  </div>
                  {rest?.after === i && <Rest {...rest} t={pos} focus={focus} />}
                </Fragment>
              ))}
              <p className="n" style={{ marginTop: 28, fontSize: 12 }}>
                {lyrics.source === "lrclib"
                  ? t("Lyrics from LRCLIB")
                  : isMac
                    ? t("Lyrics saved with the song in Music")
                    : t("Lyrics saved with the song")}
                {lyrics.timed ? "" : ` ${t("· not timed")}`}
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/** Three dots through a rest, as Music shows: each fills in turn as the rest goes by, the three
 *  gently breathing, and they fade as the words come back. */
function Rest({ from, to, t, focus }: { from: number; to: number; t: number; focus: boolean }) {
  const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
  const ending = to - t < 0.6;
  return (
    <div
      data-rest
      className={`lyric-rest${ending ? " ending" : ""}`}
      style={{ alignSelf: focus ? "center" : "flex-start", transformOrigin: focus ? "center" : "left center" }}
    >
      {[0, 1, 2].map((k) => (
        <span key={k} style={{ opacity: 0.25 + 0.75 * Math.min(1, Math.max(0, p * 3 - k)) }} />
      ))}
    </div>
  );
}

/**
 * Each picture's verse in `bible`, by the picture's name, for Visions to show beneath it; a verse
 * the Bible hasn't (a New Testament only, say) is left out. Undefined while off or being read.
 */
function usePictureVerses(on: boolean, bible: string) {
  const [verses, setVerses] = useState<Map<string, Verse>>();
  useEffect(() => {
    setVerses(undefined);
    if (!on || !bible) return;
    let dead = false;
    const refs = VISIONS.flatMap((v) => {
      const r = v.verse ? parseRef(v.verse) : undefined;
      return r?.verse ? [{ name: v.name, r }] : [];
    });
    api
      .passages(
        bible,
        refs.map(({ r }) => ({ book: r.book, chapter: r.chapter, from: r.verse!, to: r.verse! })),
      )
      .then((ps) => {
        if (dead) return;
        const m = new Map<string, Verse>();
        refs.forEach(({ name, r }, i) => {
          const text = ps[i]?.verses.map((v) => plainText(v.text)).join(" ");
          if (text) m.set(name, [text, fmtRefUI(r)]);
        });
        setVerses(m);
      })
      .catch((e) => console.error("picture verses:", e));
    return () => {
      dead = true;
    };
  }, [on, bible]);
  return verses;
}
