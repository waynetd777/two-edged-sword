// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Songs for this chapter: a button in the reader's top bar that has the assistant choose worship
// songs from the Music library to suit the chapter open (a Bible's or a book's), as Quiet time's
// Worship part does (worship.ts). Asks how many, says why each suits the chapter, and plays them in
// Music on Play, their words on the Lyrics page.

import { useState } from "react";
import { Working } from "./Ask";
import { api } from "./api";
import { t } from "./i18n";
import { Icon, Play } from "./icons";
import { ourPlaylist } from "./music";
import { usePlayer } from "./speech";
import { useApp } from "./state";
import { SongsBrowser } from "./SongsBrowser";
import { PickedSongs } from "./PickedSongs";
import { Popover } from "./ui";
import { Picked, pickChapterSongs, setChapterPlaying } from "./worship";
import { isMac } from "./keys";
import { playingOurs } from "./music";

const COUNTS = [1, 2, 3, 4, 5, 6, 8];
let lastCount = 4; // what was asked for last, this session

/** `about` names the chapter for the assistant ("Romans 8"), `label` for the card if shorter;
 *  `text` gives a book chapter's words, read when asked. */
export function SongsButton({ about, label, text }: { about: string; label?: string; text?: () => string }) {
  const app = useApp();
  const player = usePlayer();
  const [a, setA] = useState<DOMRect | null>(null);
  const [n, setN] = useState(lastCount);
  // The chapter it was chosen for, so another chapter starts again from the count.
  const [got, setGot] = useState<{ about: string; picked: Picked | null } | null>(null);
  const cur = got?.about === about ? got : null;
  // After Choose again, different songs rather than the ones kept.
  const [again, setAgain] = useState(false);
  // The whole library, for choosing a song yourself instead of asking the assistant.
  const [browse, setBrowse] = useState(false);
  const choose = () => {
    lastCount = n;
    setGot({ about, picked: null });
    pickChapterSongs(n, about, text?.() ?? "", app.settings.model, again)
      .catch((e): Picked => ({ songs: [], note: e instanceof Error ? e.message : String(e) }))
      .then((picked) => setGot((g) => (g?.about === about ? { about, picked } : g)));
  };
  const play = (p: Picked) => {
    ourPlaylist(true); // the top bar now watches Music, for the way back to pause it
    api
      .musicPlay(p.songs.map((x) => x.id))
      .then((found) => {
        if (!found) return app.toast(isMac ? t("Couldn't find the songs in Music") : t("Couldn't find the songs in your Music folder"));
        setChapterPlaying(p.songs);
        playingOurs(true);
        // The songs, not the chapter read aloud: its player stops and closes.
        player.stop();
        setA(null);
        app.openLyrics();
      })
      .catch((e) => app.toast(String(e)));
  };
  const p = cur?.picked;
  return (
    <>
      <button
        className="ibtn"
        type="button"
        aria-label={t("Songs for this chapter")}
        title={t("Songs for this chapter: worship songs from Music that relate to it")}
        onClick={(e) => setA(e.currentTarget.getBoundingClientRect())}
      >
        <Icon name="music" />
      </button>
      {a && (
        <Popover anchor={a} onClose={() => setA(null)} width={460}>
          <div style={{ padding: "14px 16px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
            <span className="label">{t("Songs for {what}", { what: label ?? about })}</span>
            {!cur ? (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="n">{t("How many")}</span>
                  <div className="seg">
                    {COUNTS.map((k) => (
                      <button key={k} type="button" className={k === n ? "on" : ""} onClick={() => setN(k)}>
                        {k}
                      </button>
                    ))}
                  </div>
                  <button className="btn primary small" type="button" style={{ marginInlineStart: "auto" }} onClick={choose}>
                    {t("Choose songs")}
                  </button>
                </div>
                <div className="hint" style={{ fontSize: 12.5 }}>
                  {t("The AI assistant picks them from the worship songs in your Music library.")}
                </div>
              </>
            ) : !p ? (
              <Working text={t("Choosing songs")} />
            ) : (
              <>
                <PickedSongs intro={p.intro} note={p.note} songs={p.songs} />
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {p.songs.length > 0 && (
                    <button
                      className="btn primary"
                      type="button"
                      title={isMac ? t("Play these songs in Music") : t("Play these songs")}
                      onClick={() => play(p)}
                    >
                      <Play size={12} />
                      {t("Play songs")}
                    </button>
                  )}
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      setGot(null);
                      setAgain(true);
                    }}
                  >
                    {t("Choose again")}
                  </button>
                </div>
              </>
            )}
            <button
              className="bm"
              type="button"
              style={{ width: "auto", alignSelf: "flex-start" }}
              onClick={() => {
                setA(null);
                setBrowse(true);
              }}
            >
              <Icon name="list" size={12} />
              {t("Browse all songs")}
            </button>
          </div>
        </Popover>
      )}
      {browse && <SongsBrowser onClose={() => setBrowse(false)} />}
    </>
  );
}
