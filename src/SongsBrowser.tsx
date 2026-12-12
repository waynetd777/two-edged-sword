// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The whole Music library in one list, for when you know the song you want and don't need the
// assistant to choose: sort by name, artist, year or type, narrow by type, year or a word, and
// click a row to play it. Opened from the ♪ button (ChapterSongs.tsx).

import { useEffect, useMemo, useState } from "react";
import { api, MusicTrack } from "./api";
import { t } from "./i18n";
import { isMac } from "./keys";
import { Icon, Pause, Play } from "./icons";
import { ourPlaylist, useMusicState } from "./music";
import { useApp } from "./state";
import { Dialog } from "./ui";

type Sort = "name" | "artist" | "year" | "genre";

/** A hymnal spans nine centuries, a record collection four decades: group by century only when
 *  the library is old enough that decades would bury the list. */
const bucket = (y: number, span: number) => (span > 150 ? `${Math.floor(y / 100) * 100}s` : `${Math.floor(y / 10) * 10}s`);

export function SongsBrowser({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [tracks, setTracks] = useState<MusicTrack[] | null>(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("name");
  const [up, setUp] = useState(true);
  const [genre, setGenre] = useState("");
  const [decade, setDecade] = useState("");
  const { now } = useMusicState();

  useEffect(() => {
    api.musicTracks().then(setTracks, (e) => {
      app.toast(String(e));
      setTracks([]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Each type named in the library, the common ones first. */
  const genres = useMemo(() => {
    const c = new Map<string, number>();
    for (const s of tracks ?? []) if (s.genre.trim()) c.set(s.genre.trim(), (c.get(s.genre.trim()) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [tracks]);
  const span = useMemo(() => {
    const ys = (tracks ?? []).filter((s) => s.year > 0).map((s) => s.year);
    return ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
  }, [tracks]);
  /** The year groups the library spans, newest first. */
  const decades = useMemo(() => {
    const c = new Map<string, number>();
    for (const s of tracks ?? [])
      if (s.year > 0) {
        const d = bucket(s.year, span);
        c.set(d, (c.get(d) ?? 0) + 1);
      }
    return [...c.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [tracks, span]);

  const rows = useMemo(() => {
    let r = tracks ?? [];
    if (genre) r = r.filter((s) => s.genre.trim() === genre);
    if (decade) r = r.filter((s) => s.year > 0 && bucket(s.year, span) === decade);
    const needle = q.trim().toLowerCase();
    if (needle) r = r.filter((s) => s.name.toLowerCase().includes(needle) || s.artist.toLowerCase().includes(needle));
    const dir = up ? 1 : -1;
    const byName = (a: MusicTrack, b: MusicTrack) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    return r
      .slice()
      .sort(
        (a, b) =>
          dir *
          (sort === "year"
            ? a.year - b.year || byName(a, b)
            : sort === "genre"
              ? a.genre.localeCompare(b.genre) || byName(a, b)
              : sort === "artist"
                ? a.artist.localeCompare(b.artist) || byName(a, b)
                : byName(a, b)),
      );
  }, [tracks, q, sort, up, genre, decade, span]);

  const isNow = (s: MusicTrack) => !!now?.ours && now.name === s.name && now.state !== "stopped";
  const click = (s: MusicTrack) => {
    if (isNow(s)) {
      api.musicControl(now!.state === "playing" ? "pause" : "play").catch(() => {});
      return;
    }
    ourPlaylist(true); // the top bar now watches Music, for the way back to pause it
    api
      .musicPlay([s.id])
      .then((n) => {
        if (!n) app.toast(isMac ? t("Couldn't find the songs in Music") : t("Couldn't find the songs in your Music folder"));
      })
      .catch((e) => app.toast(String(e)));
  };

  const head = (key: Sort, label: string) => (
    <button
      type="button"
      className="bm"
      style={{ minHeight: 30, border: 0, background: "transparent", width: "100%", justifyContent: "flex-start", gap: 4 }}
      onClick={() => (sort === key ? setUp(!up) : (setSort(key), setUp(true)))}
      title={t("Sort by {what}", { what: label.toLowerCase() })}
    >
      <b style={{ fontWeight: sort === key ? 700 : 400 }}>{label}</b>
      {sort === key && <Icon name={up ? "up" : "down"} size={10} />}
    </button>
  );

  return (
    <Dialog onClose={onClose} width={760} height={Math.min(620, window.innerHeight - 80)} label={t("Songs")}>
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px 10px", borderBottom: "1px solid var(--border)" }}>
          <span style={{ font: "600 17px/1 var(--serif)" }}>{t("Songs")}</span>
          <span className="n">{tracks ? t("{n} in your library", { n: tracks.length }) : ""}</span>
          <button className="ibtn" type="button" aria-label={t("Close")} style={{ marginInlineStart: "auto" }} onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 16px", borderBottom: "1px solid var(--border)" }}>
          <input
            type="search"
            placeholder={t("Search songs")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ flex: 1, minWidth: 0 }}
            aria-label={t("Search songs")}
          />
          <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label={t("Type")} style={{ maxWidth: 170 }}>
            <option value="">{t("All types")}</option>
            {genres.map(([g, n]) => (
              <option key={g} value={g}>
                {g} ({n})
              </option>
            ))}
          </select>
          <select value={decade} onChange={(e) => setDecade(e.target.value)} aria-label={t("Year")} style={{ maxWidth: 110 }}>
            <option value="">{t("All years")}</option>
            {decades.map(([d, n]) => (
              <option key={d} value={d}>
                {d} ({n})
              </option>
            ))}
          </select>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr) 64px 150px",
            gap: 10,
            padding: "2px 0",
            borderBottom: "1px solid var(--border)",
          }}
        >
          {head("name", t("Song"))}
          {head("artist", t("Artist"))}
          {head("year", t("Year"))}
          {head("genre", t("Type"))}
        </div>
        <div style={{ flex: 1, overflowY: "auto" }}>
          {tracks === null && (
            <div className="hint" style={{ padding: 16 }}>
              {t("Loading…")}
            </div>
          )}
          {tracks?.length === 0 && (
            <div className="hint" style={{ padding: 16 }}>
              {t("Couldn't find the songs in your Music folder")}
            </div>
          )}
          {!!tracks?.length && !rows.length && (
            <div className="hint" style={{ padding: 16 }}>
              {t("No songs match.")}
            </div>
          )}
          {rows.map((s) => {
            const playing = isNow(s) && now?.state === "playing";
            return (
              <div
                key={s.id}
                className="bm"
                role="button"
                tabIndex={0}
                onClick={() => click(s)}
                onKeyDown={(e) => e.key === "Enter" && click(s)}
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr) 64px 150px",
                  alignItems: "center",
                  gap: 10,
                  minHeight: 34,
                  border: 0,
                  background: "transparent",
                  textAlign: "start",
                  cursor: "pointer",
                  color: isNow(s) ? "var(--accent)" : undefined,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                  {isNow(s) ? (
                    playing ? (
                      <Pause size={11} />
                    ) : (
                      <Play size={11} />
                    )
                  ) : (
                    <Icon name="music" size={11} style={{ opacity: 0.35 }} />
                  )}
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</span>
                </span>
                <span className="n" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {s.artist}
                </span>
                <span className="n">{s.year || ""}</span>
                <span className="n" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {s.genre}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
