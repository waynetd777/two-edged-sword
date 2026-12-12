// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A song's words for the Lyrics page: timed ones from LRCLIB (lrclib.net, a free public lyrics
// database; the song's name, artist, album and length are sent to it), else the lyrics saved
// with the song in Music, else LRCLIB's untimed ones. And its artwork: Music's own, else the
// album's cover from Apple's public iTunes search.

import { api } from "./api";

export interface Lyrics {
  /** The lines; `at` is when each is sung, in seconds, when the lyrics are timed. */
  lines: { at?: number; text: string }[];
  timed: boolean;
  source: "lrclib" | "music";
}

interface Found {
  trackName: string;
  artistName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

const API = "https://lrclib.net/api";

/** Screenshot mode's song, shown instead of asking Music and LRCLIB: timed lyrics as LRC, and
 *  an image for its artwork. */
export interface SceneSong {
  name: string;
  artist: string;
  position: number;
  duration: number;
  lrc: string;
  art?: string;
  /** One of the pictures behind the words (Visions), shown this far through (0–1). */
  vision?: string;
  visionAt?: number;
  /** How many seconds it takes, instead of its own (a quicker pass for an animated screenshot). */
  visionDur?: number;
}
export let sceneSong: SceneSong | null = null;
export const setSceneSong = (s: SceneSong) => (sceneSong = s);
const cache = new Map<string, Promise<Lyrics | null>>();

/** "[01:02.50] words" lines, a line sung more than once carrying each time. */
function parseLrc(lrc: string): Lyrics["lines"] {
  const out: Lyrics["lines"] = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const times = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (!times.length) continue;
    const text = raw.replace(/\[[^\]]*\]/g, "").trim();
    for (const t of times) out.push({ at: +t[1] * 60 + +t[2], text });
  }
  return out.sort((a, b) => a.at! - b.at!);
}

const plain = (text: string): Lyrics["lines"] => text.split(/\r?\n/).map((l) => ({ text: l.trim() }));

/** LRCLIB answered but turned the request away (too many requests, or overloaded), as against
 *  not being reached at all. */
export class LrclibBusy extends Error {}

async function get(path: string): Promise<unknown> {
  // Each try given 10 s: a server that never answers mustn't leave the song's lyrics waiting for good.
  let r = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(10000) });
  // It is often briefly busy (429) or unavailable (5xx): twice more, after the wait it asks for.
  for (let tries = 0; (r.status === 429 || r.status >= 500) && tries < 2; tries++) {
    const wait = Math.min(Math.max(+(r.headers.get("retry-after") ?? 0) || 0.8, 0.8), 5) * 1000;
    r = await new Promise((ok) => setTimeout(ok, wait * (tries + 1))).then(() =>
      fetch(`${API}/${path}`, { signal: AbortSignal.timeout(10000) }),
    );
  }
  if (r.status === 404) return null;
  if (r.status === 429 || r.status >= 500) throw new LrclibBusy(`LRCLIB: ${r.status}`);
  if (!r.ok) throw new Error(`LRCLIB: ${r.status}`);
  return r.json();
}

/** Of several found, timed ones first, then the nearest in length. */
function best(found: Found[], duration: number): Found | null {
  const usable = found.filter((f) => !f.instrumental && (f.syncedLyrics || f.plainLyrics));
  usable.sort((a, b) => +!!b.syncedLyrics - +!!a.syncedLyrics || Math.abs(a.duration - duration) - Math.abs(b.duration - duration));
  return usable[0] ?? null;
}

/** "Way Maker (Live)" → "Way Maker": what LRCLIB is likelier to have. */
const bare = (name: string) =>
  name
    .replace(/\s*[([].*?[)\]]\s*/g, " ")
    .replace(/\s+-\s+.*$/, "")
    .trim();

async function lookup(name: string, artist: string, album: string, duration: number): Promise<Found | null> {
  const q = (o: Record<string, string>) => new URLSearchParams(o).toString();
  // A request that fails doesn't lose what the others found; only when none found anything does
  // the lookup fail.
  let failed: unknown = null;
  const ask = async <T>(path: string): Promise<T | null> => {
    try {
      return (await get(path)) as T | null;
    } catch (e) {
      failed ??= e;
      return null;
    }
  };
  const exact = await ask<Found>(
    `get?${q({ track_name: name, artist_name: artist, album_name: album, duration: String(Math.round(duration)) })}`,
  );
  if (exact?.syncedLyrics) return exact;
  let found = (await ask<Found[]>(`search?${q({ track_name: name, artist_name: artist })}`)) ?? [];
  if (!found.some((f) => f.syncedLyrics) && bare(name) !== name)
    found = found.concat((await ask<Found[]>(`search?${q({ track_name: bare(name), artist_name: artist })}`)) ?? []);
  if (!found.length) found = (await ask<Found[]>(`search?${q({ q: `${bare(name)} ${artist}` })}`)) ?? [];
  const f = best(exact ? [exact, ...found] : found, duration);
  if (!f && failed) throw failed;
  return f;
}

/** The words for a song, or null when none are found. Asked once per song while the app runs. */
export function lyricsFor(name: string, artist: string, album: string, duration: number, saved: string): Promise<Lyrics | null> {
  if (sceneSong) return Promise.resolve({ lines: parseLrc(sceneSong.lrc), timed: true, source: "lrclib" });
  const key = `${name}\u0000${artist}`;
  let p = cache.get(key);
  if (!p) {
    p = lookup(name, artist, album, duration).then((f): Lyrics | null => {
      if (f?.syncedLyrics) return { lines: parseLrc(f.syncedLyrics), timed: true, source: "lrclib" };
      if (saved.trim()) return { lines: plain(saved), timed: false, source: "music" };
      if (f?.plainLyrics) return { lines: plain(f.plainLyrics), timed: false, source: "lrclib" };
      return null;
    });
    // A failed lookup (offline, or no answer in time) is tried again next time.
    p.catch(() => cache.get(key) === p && cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

interface ItunesSong {
  artistName: string;
  collectionName: string;
  artworkUrl100?: string;
}
const art = new Map<string, Promise<string | null>>();
/** Music's own pictures, as blob addresses by song: the latest few are kept, older ones let go
 *  (and asked for again if their song comes back). */
const blobs: { key: string; url: string }[] = [];
const KEEP_BLOBS = 20;
const blobOf = (key: string, bytes: ArrayBuffer) => {
  const url = URL.createObjectURL(new Blob([bytes]));
  blobs.push({ key, url });
  while (blobs.length > KEEP_BLOBS) {
    const old = blobs.shift()!;
    URL.revokeObjectURL(old.url);
    art.delete(old.key);
  }
  return url;
};

/** The playing song's artwork, as an address an <img> can show; asked once per song. */
export function artworkFor(name: string, artist: string, album: string): Promise<string | null> {
  if (sceneSong) return Promise.resolve(sceneSong.art ?? null);
  const key = `${name}\u0000${artist}`;
  let p = art.get(key);
  if (!p) {
    p = api
      .musicArtwork()
      .catch(() => new ArrayBuffer(0))
      .then(async (bytes) => {
        // Music gives the picture of whatever is playing now: only this song's is kept as its own.
        const now = bytes.byteLength ? await api.musicState().catch(() => null) : null;
        if (now && now.name === name && now.artist === artist) return blobOf(key, bytes);
        const q = new URLSearchParams({ term: `${bare(name)} ${artist}`, entity: "song", limit: "10" });
        const r = await fetch(`https://itunes.apple.com/search?${q}`, { signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw new Error(`iTunes: ${r.status}`);
        const found = ((await r.json()) as { results: ItunesSong[] }).results.filter((x) => x.artworkUrl100);
        const hit = found.find((x) => album && x.collectionName === album) ?? found[0];
        return hit ? hit.artworkUrl100!.replace(/\/\d+x\d+bb\./, "/600x600bb.") : null;
      });
    p.catch(() => art.get(key) === p && art.delete(key));
    art.set(key, p);
  }
  return p;
}

// ---------- the line being sung (the desktop's Lyrics page and the phone's Worship page) ----------

/** How much larger the line being sung is drawn. */
export const LIT = 1.32;

/** A rest, where nothing is sung, shown as dots after line `after` (-1: before the first). */
export interface LyricRest {
  after: number;
  from: number;
  to: number;
}

/** Where a song's timed words are at `t` seconds in: the last line started (`cur`, -1 before the
 *  first), the line to light (`lit`: none through a rest), and the rest there is now: the intro, an
 *  empty line (a break the lyrics mark), or a long gap after a line once it's been sung. Rests show
 *  only while it's `playing`; `duration` is the song's length (0 when it isn't known). */
export function sungLine(
  lyrics: Lyrics | null | undefined,
  t: number,
  playing: boolean,
  duration: number,
): { cur: number; lit: number; rest: LyricRest | null } {
  let cur = -1;
  if (lyrics?.timed) for (let i = 0; i < lyrics.lines.length && lyrics.lines[i].at! <= t + 0.2; i++) cur = i;
  let rest: LyricRest | null = null;
  if (lyrics?.timed && playing && lyrics.lines.length) {
    const L = lyrics.lines;
    const end = duration || L[L.length - 1].at! + 10;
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
  return { cur, lit: rest?.after === cur ? -1 : cur, rest };
}

/** How large line `i` is drawn: the line being sung stands forward (LIT); the ones next to it 1.16,
 *  then each line further away a step closer to 0.62, the smallest. */
export const lineScale = (i: number, lit: number) => (i === lit ? LIT : 0.62 + 0.54 * 0.82 ** (Math.abs(i - lit) - 1));

/** How faint line `i` is: fainter the further from the line being sung, those already sung more so. */
export const lineOpacity = (i: number, lit: number, cur: number) =>
  i === lit ? 1 : Math.max(0.2, (i < cur ? 0.4 : 0.6) - 0.06 * Math.abs(i - lit));

/** A rest's three dots at `t`: how filled each is (they fill in turn), and whether it's about to end. */
export function restDots(r: { from: number; to: number }, t: number): { dots: number[]; ending: boolean } {
  const p = Math.min(1, Math.max(0, (t - r.from) / (r.to - r.from)));
  return { dots: [0, 1, 2].map((k) => 0.25 + 0.75 * Math.min(1, Math.max(0, p * 3 - k))), ending: r.to - t < 0.6 };
}
