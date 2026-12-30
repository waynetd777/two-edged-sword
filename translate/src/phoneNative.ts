// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The phone app's Rust side and the iPhone's own part (its plugin, tes-native), stood in for in a
// browser with the desktop's small library and invented reader (native.ts). Nothing is saved, played or
// sent: what the app keeps goes to a store of its own that ends with the frame.

import { mockIPC, mockWindows } from "@tauri-apps/api/mocks";
import type { ModuleInfo } from "../../src/api";
import type { Module, Offer } from "../../mobile/src/api";
import { type Data, DAYS, json, toToday } from "./native";
import prayer from "../../tools/screenshots/prayer.json";
import type { PhoneScene } from "./phoneScreens";

const EXT: Record<string, string> = {
  bible: "bbli",
  commentary: "cmti",
  dictionary: "dcti",
  lexicon: "lexi",
  reference: "refi",
  devotional: "devi",
};
const DOWNLOADED = new Set(["wesley", "smith", "asv"]);
const fileOf = (m: ModuleInfo) => `${m.id}.${EXT[m.kind]}`;
const onPhone = (m: ModuleInfo): Module => ({
  id: m.id,
  kind: m.kind,
  title: m.title,
  abbrev: m.abbrev,
  strongs: m.strongs,
  rtl: m.rtl,
  file: fileOf(m),
  size: m.size,
  // As if a few had been downloaded, which are the ones that can be removed.
  source: DOWNLOADED.has(m.id) ? "app" : "bundled",
  features: m.features,
});
const offered = (m: ModuleInfo): Offer => ({
  id: m.id,
  file: fileOf(m),
  kind: m.kind,
  title: m.title,
  abbrev: m.abbrev,
  size: m.size,
  gz: Math.round(m.size * 0.4),
  sha256: "",
  info: m.info,
});

const VOICES = [
  { id: "ava", name: "Ava", language: "en-US", quality: "premium" },
  { id: "daniel", name: "Daniel", language: "en-GB", quality: "enhanced" },
  { id: "samantha", name: "Samantha", language: "en-US", quality: "default" },
];
/** John Newton's hymn, for the words Worship shows with a song. */
const HYMN = [
  "Amazing grace! how sweet the sound",
  "That saved a wretch like me!",
  "I once was lost, but now am found;",
  "Was blind, but now I see.",
  "’Twas grace that taught my heart to fear,",
  "And grace my fears relieved;",
  "How precious did that grace appear",
  "The hour I first believed!",
];
const lyrics = {
  duration: 60,
  instrumental: false,
  plainLyrics: HYMN.join("\n"),
  syncedLyrics: HYMN.map((l, i) => `[00:${String(i * 7).padStart(2, "0")}.00]${l}`).join("\n"),
};

/** A store like the browser's, kept only while the frame is open, so the app's never mixes with the page's. */
function ownStorage(first: Record<string, unknown>) {
  const kept = new Map(Object.entries(first).map(([k, v]) => [`tes.${k}`, JSON.stringify(v)]));
  const store: Storage = {
    get length() {
      return kept.size;
    },
    key: (i) => [...kept.keys()][i] ?? null,
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => void kept.set(k, String(v)),
    removeItem: (k) => void kept.delete(k),
    clear: () => kept.clear(),
  };
  Object.defineProperty(window, "localStorage", { value: store });
}

/** Answers the phone app's calls, for a scene (phoneScreens.ts). */
export async function installPhone(scene: PhoneScene, prefs: Record<string, unknown>) {
  const data = await json<Data>("library");
  const demo = toToday(data.demo, data.demo.day);
  const here = data.modules;
  const more = scene.everyModule ? (await json<ModuleInfo[]>("modules")).filter((m) => !here.some((h) => h.id === m.id)) : [];
  // KJV History is told by the Bibles there are, so half of the rest are on the phone too.
  const modules = [...here, ...more.filter((_, i) => i % 2)];
  const offers = more.filter((_, i) => !(i % 2)).map(offered);
  let map: Promise<{ title: string; html: string }> | undefined;

  ownStorage({
    prefs,
    bible: "kjv",
    loc: { book: 43, chapter: 3 },
    modules: modules.map(onPhone),
    highlights: demo.highlights,
    bookmarks: (demo.bookmarks as { ref: object; bible: string; created: string }[]).map(({ ref, bible, created }) => ({
      ref,
      bible,
      at: created,
    })),
    plans: demo.plans,
    prayer,
    ...scene.saved,
  });
  // An iPhone's screen, whatever the computer's.
  for (const [k, v] of [
    ["width", 393],
    ["height", 852],
  ] as const)
    Object.defineProperty(screen, k, { get: () => v });

  // Nothing is asked of another site: a song's words are the hymn's, and there are no pictures.
  const fetched = window.fetch.bind(window);
  window.fetch = (to, init) => {
    const url = new URL(to instanceof Request ? to.url : String(to), location.href);
    if (url.origin === location.origin || url.protocol === "blob:" || url.protocol === "data:") return fetched(to, init);
    if (url.hostname.endsWith("lrclib.net")) return Promise.resolve(Response.json(url.pathname.endsWith("/get") ? lyrics : [lyrics]));
    return Promise.reject(new Error("not in the translation page"));
  };

  type Args = Record<string, unknown> & { bible: string; module: string; kind: string; book: number; chapter: number; verse: number };
  const topicsOf = (module: string) =>
    Object.keys(data.articles)
      .filter((k) => k.split(".")[1] === module)
      .map((k) => k.split(".").slice(2).join("."));
  const covering = (module: string, a: Args) =>
    (data.commentary[`${module}.${a.book}`] ?? []).filter(
      (c) =>
        (c.chapterBegin < a.chapter || (c.chapterBegin === a.chapter && c.verseBegin <= a.verse)) &&
        (c.chapterEnd > a.chapter || (c.chapterEnd === a.chapter && (c.verseEnd >= a.verse || c.verseEnd === 0))),
    );
  const article = async (a: Args) => {
    const title = here.find((m) => m.id === a.module)?.title ?? "";
    if (a.module === "maps") {
      map ??= json("map");
      return { module: a.module, title, topic: String(a.topic), html: (await map).html };
    }
    const known = topicsOf(a.module);
    const topic = known.find((t) => t.toLowerCase() === String(a.topic).toLowerCase()) ?? (a.kind === "reference" ? known[0] : undefined);
    return topic === undefined ? null : { module: a.module, title, topic, html: data.articles[`${a.kind}.${a.module}.${topic}`] };
  };
  const started = Date.now();
  let songs: { name: string; artist: string }[] = [];
  const answers: Record<string, (a: Args) => unknown> = {
    scene: () => scene.words || null,
    modules: () => modules.map(onPhone),
    module_info: (a) => modules.find((m) => m.id === a.id)?.info ?? "",
    chapter: (a) => data.chapters[`${a.bible}.${a.book}.${a.chapter}`] ?? [],
    chapter_sizes: () => data.sizes,
    commentary: (a) => ({ verse: covering(a.module, a), chapter: null, book: null }),
    coverage: (a) =>
      modules
        .filter((m) => m.kind === "commentary")
        .map((m) => {
          const c = covering(m.id, a)[0];
          return { id: m.id, title: m.title, abbrev: m.abbrev, range: c ? [c.chapterBegin, c.verseBegin, c.chapterEnd, c.verseEnd] : null };
        }),
    article,
    // The parts shared with the desktop ask by its name for it.
    get_article: article,
    list_topics: (a) => topicsOf(a.module).filter((t) => t.toLowerCase().startsWith(String(a.prefix).toLowerCase())),
    find_topics: (a) =>
      topicsOf("easton")
        .filter((t) => t.toLowerCase() === String(a.word).toLowerCase())
        .map((topic) => ({ module: "easton", title: "Easton's Bible Dictionary", topic })),
    reference_titles: (a) => data.titles[a.module] ?? [],
    devotion_titles: () => DAYS,
    devotion: () => data.devotion,
    commentary_ranges: () => [],
    strongs_for_word: () => data.strongs.words,
    strongs_by_book: () => data.strongs.byBook,
    strongs_verses: (a) => data.strongs.verses.filter((v) => !a.book || v.book === a.book).slice(0, Number(a.limit)),
    translit_search: () => [{ num: "G26", word: "ἀγάπη", translit: "agápē" }],
    search: () =>
      scene.noResults
        ? {
            ...data.search,
            bible: data.search.bible && { ...data.search.bible, count: 0, hits: [] },
            commentaries: [],
            dictionaries: [],
            books: [],
            devotionals: [],
          }
        : data.search,
    journal_read: () => JSON.stringify(scene.noEntries ? [] : demo.entries),
    count_waiting: () => 0,
    import_waiting: () => ({ added: [], failed: [], badName: [] }),
    fetch_manifest: () => JSON.stringify({ modules: offers }),
    web_frameable: () => false,
    "plugin:tes-native|inbox_dir": () => ({}),
    "plugin:tes-native|discover": () => (scene.noComputer ? [] : [{ name: "MacBook Pro", host: "192.168.1.20", port: 47615 }]),
    "plugin:tes-native|voices": () => ({ voices: VOICES }),
    "plugin:tes-native|voice_for": () => ({ has: true, download: false }),
    "plugin:tes-native|play_songs": (a) => {
      songs = a.songs as typeof songs;
      return { count: songs.length };
    },
    "plugin:tes-native|music": () => ({
      state: songs.length ? "playing" : "stopped",
      name: songs[0]?.name ?? "",
      artist: songs[0]?.artist ?? "",
      album: "",
      index: 0,
      time: ((Date.now() - started) / 1000) % 50,
      length: 60,
    }),
  };
  // Nothing leaves the frame, so these can't be done here.
  const CANNOT = /^(sync_call|sync_pair|download|fetch_bytes|music_artwork|music_state)$/;

  mockWindows("main");
  mockIPC(
    (cmd, args) => {
      if (CANNOT.test(cmd)) throw new Error("not in the translation page");
      return answers[cmd]?.((args ?? {}) as Args) ?? null;
    },
    { shouldMockEvents: true },
  );
}
