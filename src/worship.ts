// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Worship songs for Quiet time, or for the chapter being read: chosen from the user's Music
// library to suit the reading.
// The assistant picks them from the library's worship songs by number, so it can only name songs
// that are there; without an assistant, or if its answer can't be read, they are picked at random.
// Songs Quiet time has played are kept (worship-history), and none played in the last two weeks
// is chosen again.

import { api, MusicTrack } from "./api";
import { askOnce } from "./Ask";
import { assistantModels, assistantReady, pickModel } from "./assistant";
import { t } from "./i18n";
import { today, ymd } from "./plans";
import { isMac } from "./keys";

/** Genres that hold worship music, as the Music app and the stores name them. */
const WORSHIP = /christian|gospel|worship|praise|religious|inspirational|ccm|messianic/i;

let library: Promise<MusicTrack[]> | null = null;
/** The library's worship songs, one of each title and artist; read once a session. */
function worshipSongs(): Promise<MusicTrack[]> {
  library ??= api
    .musicTracks()
    .then((ts) => {
      const seen = new Set<string>();
      return ts.filter((t) => {
        const k = songKey(t);
        if (!WORSHIP.test(t.genre) || !t.name.trim() || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    })
    .catch((e) => {
      library = null;
      throw e;
    });
  return library;
}

/** Days a played song is left out of the choice for. */
const REST_DAYS = 14;
const HISTORY = "worship-history";

/** A song Quiet time played, and the day (yyyy-mm-dd). */
interface Played {
  id: string;
  name: string;
  artist: string;
  date: string;
}

const songKey = (t: { name: string; artist: string }) => `${t.name.toLowerCase()}|${t.artist.toLowerCase()}`;

let history: Promise<Played[]> | null = null;
function playedSongs(): Promise<Played[]> {
  history ??= api.storeRead<Played[]>(HISTORY).then(
    (x) => (Array.isArray(x) ? x : []),
    () => [],
  );
  return history;
}

/** The reading day REST_DAYS before today: songs played since then rest. */
const restSince = () => {
  const d = today();
  d.setDate(d.getDate() - REST_DAYS);
  return ymd(d);
};

/** Records that Quiet time is playing these songs today (the reading day). Only the songs still
 *  resting are kept: older ones are never asked about. */
export async function markPlayed(songs: Song[]) {
  const date = ymd(today());
  const all = await playedSongs();
  const fresh = songs.filter((s) => !all.some((p) => p.id === s.id && p.date === date));
  if (!fresh.length) return;
  const since = restSince();
  const kept = all.filter((p) => p.date > since);
  kept.push(...fresh.map(({ id, name, artist }) => ({ id, name, artist, date })));
  all.splice(0, all.length, ...kept);
  await api.storeWrite(HISTORY, all);
}

/** The songs played in the last REST_DAYS days, by id and by title and artist. */
async function recentlyPlayed(): Promise<Set<string>> {
  const since = restSince();
  return new Set((await playedSongs()).filter((p) => p.date > since).flatMap((p) => [p.id, songKey(p)]));
}

/** In a random order (Fisher–Yates: every order as likely). */
function shuffled<T>(xs: T[]): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface Song {
  id: string;
  name: string;
  artist: string;
  /** Why it suits the reading. */ why?: string;
}
/** The songs, with the assistant's word on the day's themes (`intro`), or why it had to guess (`note`). */
export interface Picked {
  songs: Song[];
  intro?: string;
  note?: string;
}

// A day's choice is kept, so starting Quiet time again doesn't wait for the assistant again; a
// chapter's for the session.
const chosen = new Map<string, Promise<Picked>>();
function kept(key: string, pick: () => Promise<Picked>, fresh = false): Promise<Picked> {
  if (fresh) chosen.delete(key);
  let p = chosen.get(key);
  if (!p) {
    p = pick();
    chosen.set(key, p);
    // Only a real choice is kept; a random one (or a failure) is tried again next time.
    p.then(
      (x) => {
        if (x.note) chosen.delete(key);
      },
      () => chosen.delete(key),
    );
  }
  return p;
}

const nSongs = (n: number) => `${n} worship song${n === 1 ? "" : "s"}`;

/** Praise (upbeat, celebrating God) or worship (slower, quieter, close to Him); none for either. The
 *  library doesn't say which a song is, so the assistant tells them apart from what it knows of them. */
export type SongStyle = "praise" | "worship";

/** What kind of song to choose, as the prompt asks for it. */
const SUITS: Record<SongStyle | "either", string> = {
  either: "that suit worship (not upbeat rock or songs about something else)",
  praise:
    "that are praise songs: upbeat and joyful, celebrating who God is and what He has done, with a lively tempo (not slow, quiet worship songs, and not songs about something else)",
  worship:
    "that are worship songs: slower and reflective, quiet and close to God, surrendering and adoring (not upbeat, fast praise songs, and not songs about something else)",
};

/** `n` songs for a Quiet time reading `about` (its parts, "John 3", "My Utmost for His Highest"),
 *  leaving out the songs in `avoid` (by id). */
export function pickSongs(
  n: number,
  about: string[],
  when: "before" | "after",
  model: string,
  avoid: string[] = [],
  style?: SongStyle,
): Promise<Picked> {
  const key = JSON.stringify([n, about, when, avoid, style ?? "", today().toDateString()]);
  const kind = `${style ?? "worship"} song${n === 1 ? "" : "s"}`;
  const ask = `Choose ${n} ${kind} for someone's quiet time with God, to play ${when === "before" ? "before their reading, preparing their heart for it" : "after their reading, as a response to it"}.
Today they are reading: ${about.join("; ")}.`;
  return kept(key, () => choose(n, ask, ["these passages", "today's reading"], model, new Set(avoid), true, SUITS[style ?? "either"]));
}

/** `n` songs to play while reading a chapter: `about` names it ("Romans 8", or a book's chapter),
 *  and `text` is its opening, for a book's chapter whose name alone says little. Songs Quiet time
 *  played lately can be chosen, and these don't count as played. `fresh`: not the choice kept. */
export function pickChapterSongs(n: number, about: string, text: string, model: string, fresh = false): Promise<Picked> {
  if (sceneChapterSongs) return Promise.resolve(sceneChapterSongs);
  const opening = text.trim().slice(0, 1500);
  const ask = `Choose ${nSongs(n)} to play for someone reading ${about}.${opening ? `\nIt begins:\n"""\n${opening}\n"""` : ""}`;
  return kept(
    JSON.stringify(["chapter", n, about]),
    () =>
      choose(n, ask, ["this chapter", "this chapter"], model, new Set(), false).then((p) => {
        if (!p.note) for (const t of p.songs) chapterPicked.add(t.id);
        return p;
      }),
    fresh,
  );
}

/** The songs the assistant chose for chapters this session: left out of the next chapter's
 *  choice (while enough remain), so one song that fits most chapters isn't chosen for them all. */
const chapterPicked = new Set<string>();

/** Screenshot mode: the songs a scene gives, instead of asking the assistant. */
let sceneChapterSongs: Picked | null = null;
export const setSceneChapterSongs = (p: Picked) => (sceneChapterSongs = p);

/** The songs last played from a chapter, so the Lyrics page can say why each was chosen. */
export let chapterPlaying: Song[] = [];
export const setChapterPlaying = (s: Song[]) => (chapterPlaying = s);

/** Asks the assistant to choose: `ask` says what for, `it` names the reading as the songs should
 *  fit it and as the intro describes it. With `rest`, songs played lately are left out. */
async function choose(
  n: number,
  ask: string,
  it: [string, string],
  model: string,
  avoid: Set<string>,
  rest: boolean,
  suit = SUITS.either,
): Promise<Picked> {
  const library = (await worshipSongs()).filter((t) => !avoid.has(t.id));
  if (!library.length)
    throw new Error(
      isMac
        ? t("No worship songs in your Music library (Christian, gospel or worship genres).")
        : t("No worship songs in your Music folder (Christian, gospel or worship genres)."),
    );
  // Leaving out what was played lately, unless that leaves too few.
  const recent = rest ? await recentlyPlayed() : chapterPicked;
  const rested = library.filter((t) => !recent.has(t.id) && !recent.has(songKey(t)));
  const all = rested.length >= n ? rested : library;
  const take = (xs: MusicTrack[]) => xs.slice(0, n).map(({ id, name, artist }) => ({ id, name, artist }));
  const random = (note: string): Picked => ({ songs: take(shuffled(all)), note });
  await assistantReady();
  const models = assistantModels();
  if (!models.length) return random(t("Chosen at random: no AI assistant is set up."));
  // In a new order each time: an assistant favours what comes first in a list, so a library in a
  // fixed order would have it choosing the same songs again and again.
  const order = shuffled(all);
  const list = order.map((t, i) => `${i + 1}. ${t.name} — ${t.artist}`).join("\n");
  const prompt = `${ask}
Choose songs whose words and themes fit what ${it[0]} ${it[0] === "this chapter" ? "is" : "are"} about, and ${suit}. Choose only from the numbered list below, which is their own music library. Many of them fit most readings, so choose the ones that fit this one best rather than the most familiar.
Reply with only JSON, and nothing else, in this form:
{"intro": "one or two sentences on what ${it[1]} is about and how the songs answer it", "songs": [{"n": 12, "why": "one sentence on how this song relates to the reading"}]}
with the songs in the order to play them. Speak to the reader as "you", warmly and plainly; name passages, not verse numbers alone.

${list}`;
  try {
    const answer = await askOnce(prompt, pickModel(model, models));
    const r = readAnswer(answer);
    const seen = new Set<number>();
    const songs = r.songs
      .filter((x) => order[x.n - 1] && !seen.has(x.n) && seen.add(x.n))
      .slice(0, n)
      .map(({ n: k, why }) => {
        const { id, name, artist } = order[k - 1];
        return { id, name, artist, why };
      });
    if (!songs.length) return random(t("Chosen at random: the assistant's answer couldn't be read."));
    return { songs, intro: r.intro };
  } catch (e) {
    return random(t("Chosen at random: {reason}", { reason: e instanceof Error ? e.message : String(e) }));
  }
}

/** The assistant's JSON, from wherever it is in the answer; a bare array of numbers is taken too. */
function readAnswer(text: string): { intro?: string; songs: { n: number; why?: string }[] } {
  const obj = text.match(/\{[\s\S]*\}/)?.[0];
  if (obj) {
    try {
      const j = JSON.parse(obj) as { intro?: unknown; songs?: unknown };
      const songs = Array.isArray(j.songs)
        ? j.songs.flatMap((x) => {
            const o = x as { n?: unknown; why?: unknown };
            return typeof o.n === "number"
              ? [{ n: o.n, why: typeof o.why === "string" ? o.why : undefined }]
              : typeof x === "number"
                ? [{ n: x }]
                : [];
          })
        : [];
      return { intro: typeof j.intro === "string" ? j.intro : undefined, songs };
    } catch {
      /* fall through */
    }
  }
  const nums = text.match(/\[[\d,\s]*\]/)?.[0];
  try {
    return { songs: (nums ? (JSON.parse(nums) as number[]) : []).map((n) => ({ n })) };
  } catch {
    return { songs: [] };
  }
}
