// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The app's Rust side, stood in for in a browser: a small library of public-domain text
// (tools/translate_data.py), an invented reader's plan, journal and highlights, and nothing saved,
// played or sent.

import { mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import type { Commentary, LibraryInfo, ModuleInfo, Range, SearchResults, Verse, VerseHit } from "../../src/api";
import type { Scene } from "./screens";

export interface Data {
  modules: ModuleInfo[];
  sizes: [number, number, number][];
  /** By "kjv.43.3". */
  chapters: Record<string, Verse[]>;
  commentary: Record<string, Commentary["verse"]>;
  /** By "dictionary.easton.Love". */
  articles: Record<string, string>;
  titles: Record<string, string[]>;
  devotion: string;
  strongs: { words: unknown[]; byBook: [number, number][]; verses: VerseHit[] };
  search: SearchResults;
  demo: { day: string; highlights: unknown; bookmarks: unknown; entries: unknown[]; plans: unknown[] };
}

// Real names, so the voice menus have something in them.
const voice = (id: string, name: string, lang: string) => ({ id, name, lang, quality: 1, default: false });
const VOICES = [
  voice("samantha", "Samantha", "en-US"),
  voice("daniel", "Daniel", "en-GB"),
  voice("carmit", "Carmit", "he-IL"),
  voice("melina", "Melina", "el-GR"),
  voice("alice", "Alice", "it-IT"),
];
const NO_CLI = { path: null, version: null, models: [] };
const hymn = (id: string, name: string, artist: string, year: number) => ({ id, name, artist, genre: "Hymns", year });
export const HYMNS = [
  hymn("h1", "Amazing Grace", "John Newton", 1779),
  hymn("h2", "Be Thou My Vision", "Traditional", 1912),
  hymn("h3", "Holy, Holy, Holy", "Reginald Heber", 1826),
  hymn("h4", "It Is Well with My Soul", "Horatio Spafford", 1876),
];
const MONTHS = "January February March April May June July August September October November December".split(" ");
export const DAYS = MONTHS.flatMap((m, i) => Array.from({ length: new Date(2024, i + 1, 0).getDate() }, (_, d) => `${m} ${d + 1}`));

export const json = async <T>(name: string) => (await (await fetch(`data/${name}.json`)).json()) as T;

/** The demo reader's days, moved so the day they were made for is today. */
export function toToday<T>(v: T, day: string): T {
  const utc = (s: string) => Date.parse(`${s}T00:00:00Z`);
  const now = new Date();
  const by = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - utc(day);
  return JSON.parse(JSON.stringify(v).replace(/\d{4}-\d\d-\d\d/g, (d) => new Date(utc(d) + by).toISOString().slice(0, 10))) as T;
}

/** Answers the app's calls, for a scene (screens.ts). */
export async function installNative(scene: Scene) {
  const data = await json<Data>("library");
  const demo = toToday(data.demo, data.demo.day);
  const modules = scene.everyModule ? await json<ModuleInfo[]>("modules") : data.modules;
  let map: Promise<{ title: string; html: string }> | undefined;

  const verses = (bible: string, book: number, chapter: number) => data.chapters[`${bible}.${book}.${chapter}`] ?? [];
  const covering = (module: string, book: number, chapter: number, verse: number) =>
    (data.commentary[`${module}.${book}`] ?? []).filter(
      (c) =>
        (c.chapterBegin < chapter || (c.chapterBegin === chapter && c.verseBegin <= verse)) &&
        (c.chapterEnd > chapter || (c.chapterEnd === chapter && (c.verseEnd >= verse || c.verseEnd === 0))),
    );
  const topicsOf = (module: string) =>
    Object.keys(data.articles)
      .filter((k) => k.split(".")[1] === module)
      .map((k) => k.split(".").slice(2).join("."));
  const library: LibraryInfo = { dirs: [{ source: "bundled", path: "", found: true, blocked: false }], modules };
  // What the app has saved: the demo reader's, or nothing at all for a first start.
  const store: Record<string, unknown> = scene.firstStart
    ? { settings: scene.settings }
    : {
        settings: scene.settings,
        highlights: demo.highlights,
        bookmarks: demo.bookmarks,
        plans: scene.noPlan ? [] : demo.plans,
      };

  type Args = Record<string, unknown> & { bible: string; module: string; book: number; chapter: number; verse: number };
  const article = async (a: Args) => {
    const topic = String(a.topic);
    const title = data.modules.find((m) => m.id === a.module)?.title ?? "";
    if (a.module === "maps") {
      map ??= json("map");
      return { module: a.module, title, topic, html: (await map).html };
    }
    // A book's other chapters show the one there is.
    const known = topicsOf(a.module);
    const at = known.find((t) => t.toLowerCase() === topic.toLowerCase()) ?? (a.kind === "reference" ? known[0] : undefined);
    return at === undefined ? null : { module: a.module, title, topic: at, html: data.articles[`${String(a.kind)}.${a.module}.${at}`] };
  };
  const answers: Record<string, (a: Args) => unknown> = {
    library_info: () => library,
    rescan_library: () => library,
    get_chapter: (a) => verses(a.bible, a.book, a.chapter),
    get_passages: (a) =>
      (a.ranges as Range[]).map((range) => ({
        range,
        verses: verses(a.bible, range.book, range.chapter).filter((v) => v.v >= range.from && v.v <= range.to),
      })),
    chapter_sizes: () => data.sizes,
    get_commentary: (a) => ({ verse: covering(a.module, a.book, a.chapter, a.verse), chapter: null, book: null }),
    get_coverage: (a) =>
      modules
        .filter((m) => m.kind === "commentary")
        .map((m) => {
          const c = covering(m.id, a.book, a.chapter, a.verse)[0];
          return { id: m.id, title: m.title, abbrev: m.abbrev, range: c ? [c.chapterBegin, c.verseBegin, c.chapterEnd, c.verseEnd] : null };
        }),
    get_article: article,
    list_topics: (a) => topicsOf(a.module).filter((t) => t.toLowerCase().startsWith(String(a.prefix).toLowerCase())),
    find_topics: (a) =>
      topicsOf("easton")
        .filter((t) => t.toLowerCase() === String(a.word).toLowerCase())
        .map((topic) => ({ module: "easton", title: "Easton's Bible Dictionary", topic })),
    reference_titles: (a) => data.titles[a.module] ?? [],
    devotion_titles: () => DAYS,
    devotion: () => data.devotion,
    strongs_for_word: () => data.strongs.words,
    strongs_by_book: () => data.strongs.byBook,
    strongs_verses: (a) => data.strongs.verses.filter((v) => !a.book || v.book === a.book).slice(0, Number(a.limit)),
    translit_search: () => [{ num: "G26", word: "ἀγάπη", translit: "agápē" }],
    index_progress: () => ({ building: false, done: 1, total: 1 }),
    search: () => data.search,
    store_read: (a) => store[String(a.name)] ?? null,
    variances_read: () => scene.variances ?? null,
    // A first start is the app as it opens by itself: no scene, which would keep the welcome away.
    scene: () => (scene.firstStart ? null : JSON.stringify({ name: "translate", ...scene, entries: scene.entries ?? demo.entries })),
    app_version: () => ["1.0.0", "1"],
    journal_default_dir: () => "~/Documents/Two-edged Sword",
    journal_list: () => scene.entries ?? demo.entries,
    journal_stamp: () => "",
    pdf_paper_size: () => [595, 842],
    // One assistant installed and the rest not, so both are shown.
    assistant_status: () => ({
      claude: { path: "/usr/local/bin/claude", version: "2.0.0", models: [] },
      codex: NO_CLI,
      antigravity: NO_CLI,
      copilot: NO_CLI,
    }),
    tts_voices: () => VOICES,
    music_tracks: () => HYMNS,
    music_state: () => ({ state: "stopped", name: "", artist: "", ours: false, album: "", position: 0, duration: 0, lyrics: "", bpm: 0 }),
    music_artwork: () => new ArrayBuffer(0),
    music_play: () => 0,
    neural_models: () => [{ id: "kokoro", name: "Kokoro", size_mb: 330, installed: false, downloading: false }],
    web_frameable: () => false,
    sync_pair_code: () => ["", "", 0, ""],
    tray_info: () => ({ state: scene.trayState ?? null, loginAvailable: true, login: false }),
  };
  // Those answered with a list the page has nothing for.
  const LISTS =
    /^(bible_notes|commentary_ranges|strongs_for_orig_word|neural_voices|spell_check|spell_grammar|spell_guesses|sync_devices)$/;

  mockWindows("main");
  mockIPC(
    (cmd, args) => {
      const f = answers[cmd];
      if (f) return f((args ?? {}) as Args);
      return LISTS.test(cmd) ? [] : null;
    },
    { shouldMockEvents: true },
  );
}
