// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { isDark } from "./dom";
import { isMac } from "./keys";
import { fileArtwork, fileControl, filePlay, fileState, fileTracks } from "./localMusic";
import { webPause, webSpeak, webStop, webVoices } from "./webSpeech";
import type { UpdateShown } from "./Update";

/** Screenshot mode (scene.ts) sets this: nothing the page changes is saved. */
let readOnly = false;
export const setReadOnly = (on: boolean) => {
  readOnly = on;
};
/** True in screenshot mode. */
export const isReadOnly = () => readOnly;
/** No tooltips in a screenshot, unless its scene asks for them. */
let sceneTips = false;
export const setSceneTips = (on: boolean) => {
  sceneTips = on;
};
export const tipsOff = () => readOnly && !sceneTips;
/** Screenshot mode: journal entries shown instead of the user's (their own stay private). */
let sceneJournal: JournalEntry[] | null = null;
export const setSceneJournal = (es: JournalEntry[]) => {
  sceneJournal = es;
};

type Kind = "bible" | "commentary" | "dictionary" | "lexicon" | "reference" | "devotional";

/** A reference book of maps or timelines (e-Sword's starred picture books, or "… Maps", "… Atlas"). */
export const isMapBook = (m: ModuleInfo) => m.kind === "reference" && m.features.includes("Maps");

export interface ModuleInfo {
  id: string;
  kind: Kind;
  title: string;
  abbrev: string;
  info: string;
  strongs: boolean;
  /** Bibles only: the text reads right to left (Hebrew, Arabic, …). */
  rtl: boolean;
  /** Bibles only: the language its script or its words give it ("Chinese", "Hebrew & Aramaic",
   *  "Spanish", …), or null when neither says — which the app groups as English. */
  lang: string | null;
  /** Bibles: what it has beyond plain text ("Strong's numbers", "Glosses", "Notes", …). Reference books: "Maps" for maps or timelines. */
  features: string[];
  /** The file's size in bytes. */
  size: number;
  /** Which folder it was found in: the app's own, e-Sword X's, or the app bundle. */
  source: LibrarySource;
  /** Every folder that has it, in reading order: two when e-Sword X has one of the app's modules. */
  copies: LibrarySource[];
}

/** Built-in Bibles in Latin script that are not English: the script cannot tell Latin-script
 *  languages apart, so these are named here. Everything else Latin script groups as English. */
export const LATIN_LANGS: Record<string, string> = { clementine: "Latin", "clementine+": "Latin", mizo: "Mizo" };
/** The language a Bible is written in: what its script shows, the exceptions above, else English. */
export const langOf = (b: ModuleInfo) => LATIN_LANGS[b.id] ?? b.lang ?? "English";

export type LibrarySource = "app" | "esword" | "bundled";

export interface LibraryInfo {
  /** The folders read, in order; the first to have a module wins, unless e-Sword's copy is chosen (Settings › eswordCopies). */
  dirs: { source: LibrarySource; path: string; found: boolean; /** There, but macOS won't let the app read it. */ blocked: boolean }[];
  modules: ModuleInfo[];
}

export interface Verse {
  v: number;
  text: string;
}

/** A Bible's own note on a verse (the ESV+'s): `id` is its marker in the verse (<not>R8</not>), R a cross-reference, N a footnote. */
export interface BibleNote {
  v: number;
  id: string;
  html: string;
}
/** An AI CLI on this Mac; `path` is null when it isn't installed. `models` is filled for Codex, Antigravity (ids "agy:…") and Copilot ("copilot:auto"). */
interface Cli {
  path: string | null;
  version: string | null;
  models: { id: string; name: string }[];
}
export interface AssistantStatus {
  claude: Cli;
  codex: Cli;
  antigravity: Cli;
  copilot: Cli;
}
/** A macOS voice. quality: 1 default, 2 enhanced, 3 premium. */
export interface Voice {
  id: string;
  name: string;
  lang: string;
  quality: number;
  default: boolean;
}
/** From the native synthesiser: a word about to be spoken (UTF-16 range) or the end of utterance `id`. */
export interface TtsEvent {
  id: number;
  kind: "word" | "end";
  char: number;
  len: number;
}
export interface Range {
  book: number;
  chapter: number;
  from: number;
  to: number;
}
export interface Passage {
  range: Range;
  verses: Verse[];
}

interface CommentEntry {
  chapterBegin: number;
  verseBegin: number;
  chapterEnd: number;
  verseEnd: number;
  html: string;
}
export interface Commentary {
  verse: CommentEntry[];
  chapter: string | null;
  book: string | null;
}
export interface Coverage {
  id: string;
  title: string;
  abbrev: string;
  range: [number, number, number, number] | null;
}
export interface Article {
  module: string;
  title: string;
  topic: string;
  html: string;
}
export interface TopicHit {
  module: string;
  title: string;
  topic: string;
}
export interface VerseHit {
  book: number;
  chapter: number;
  verse: number;
  text: string;
}

export type SearchMode = "phrase" | "all" | "any";
interface SearchQuery {
  text: string;
  mode: SearchMode;
  wholeWords: boolean;
  bible: string;
  bookFrom: number;
  bookTo: number;
  strongsBible?: string | null;
}
interface CommentMatch {
  book: number;
  chapterBegin: number;
  verseBegin: number;
  chapterEnd: number;
  verseEnd: number;
  snippet: string;
}
interface ModuleMatches<T> {
  module: string;
  title: string;
  abbrev: string;
  count: number;
  hits: T[];
}
export interface SearchResults {
  bible: ModuleMatches<VerseHit>;
  commentaries: ModuleMatches<CommentMatch>[];
  dictionaries: ModuleMatches<string>[];
  /** Reference books and devotionals: each chapter (or day) with a match, and the text round it. */
  books: ModuleMatches<BookMatch>[];
  devotionals: ModuleMatches<BookMatch>[];
  strongs: boolean;
}
export interface BookMatch {
  title: string;
  snippet: string;
}

export interface MusicTrack {
  id: string;
  name: string;
  artist: string;
  genre: string;
  /** Year of the recording; 0 when the library doesn't say. */
  year: number;
}
export interface MusicState {
  state: string;
  name: string;
  artist: string;
  ours: boolean;
  album: string;
  /** Seconds into the song, and its length. */
  position: number;
  duration: number;
  /** Lyrics saved with the song in the library, if any. */
  lyrics: string;
  /** Beats per minute, if Music knows it (0 when not). */
  bpm: number;
}
export interface JournalEntry {
  id: string;
  title: string;
  created: string;
  updated: string;
  verses: string[];
  tags: string[];
  body: string;
}
/** What of an entry goes to Ask (study.rs's JournalNote). */
type JournalNote = Pick<JournalEntry, "title" | "created" | "verses" | "tags" | "body">;

/** today: today's reading ("Psalm 23 · John 3"), null without an active plan. */
export interface TrayState {
  today: string | null;
  done: boolean;
  reading: string;
  reminder: boolean;
  reminderTime: string;
  plan: string | null;
  /** "day 12 of 365", and as a percentage. */
  progress: string | null;
  pct: number;
  streak: number;
  best: number;
  /** Of the last seven reading days, how many were read. */
  week: number;
  behind: number;
}

/** What the menu-bar window shows: the main window's TrayState (null until it has sent one) and Open at Login. */
export interface TrayInfo {
  state: TrayState | null;
  loginAvailable: boolean;
  login: boolean;
}

export const api = {
  library: () => invoke<LibraryInfo>("library_info"),
  rescan: (esword?: boolean, eswordCopies?: string[]) => invoke<LibraryInfo>("rescan_library", { esword, eswordCopies }),
  chapter: (bible: string, book: number, chapter: number) => invoke<Verse[]>("get_chapter", { bible, book, chapter }),
  bibleNotes: (bible: string, book: number, chapter: number) => invoke<BibleNote[]>("bible_notes", { bible, book, chapter }),
  passages: (bible: string, ranges: Range[]) => invoke<Passage[]>("get_passages", { bible, ranges }),
  chapterSizes: (bible: string) => invoke<[number, number, number][]>("chapter_sizes", { bible }),
  commentaryRanges: (module: string) => invoke<[number, number, number, number, number][]>("commentary_ranges", { module }),
  commentary: (module: string, book: number, chapter: number, verse: number) =>
    invoke<Commentary>("get_commentary", { module, book, chapter, verse }),
  coverage: (book: number, chapter: number, verse: number) => invoke<Coverage[]>("get_coverage", { book, chapter, verse }),
  article: (kind: Kind, module: string, topic: string) => invoke<Article | null>("get_article", { kind, module, topic }),
  findTopics: (word: string) => invoke<TopicHit[]>("find_topics", { word }),
  topics: (kind: Kind, module: string, prefix: string, limit = 200) => invoke<string[]>("list_topics", { kind, module, prefix, limit }),
  referenceTitles: (module: string) => invoke<string[]>("reference_titles", { module }),
  strongsByBook: (bible: string, number: string) => invoke<[number, number][]>("strongs_by_book", { bible, number }),
  /** The Strong's numbers an English word translates in a Strong's Bible, with the forms used. */
  strongsForWord: (bible: string, word: string) =>
    invoke<{ num: string; count: number; forms: [string, number][] }[]>("strongs_for_word", { bible, word }),
  /** The Strong's numbers a Greek or Hebrew word carries in a Strong's Bible of that language. */
  strongsForOrigWord: (bible: string, word: string) =>
    invoke<{ num: string; count: number; forms: [string, number][] }[]>("strongs_for_orig_word", { bible, word }),
  /** Lexicon entries whose transliteration matches, accents ignored ("agape" → agapē). */
  translitSearch: (lexicon: string, query: string, limit = 12) =>
    invoke<{ num: string; word: string; translit: string }[]>("translit_search", { lexicon, query, limit }),
  strongsVerses: (bible: string, number: string, book: number | null, limit = 400) =>
    invoke<VerseHit[]>("strongs_verses", { bible, number, book, limit }),
  search: (query: SearchQuery) => invoke<SearchResults>("search", { query }),
  indexProgress: () => invoke<{ building: boolean; done: number; total: number }>("index_progress"),
  hidePointer: () => invoke<void>("hide_pointer"),
  /** Where the window's maximise button is, in physical pixels, for Windows 11's snap layouts
   *  (src-tauri/src/snap_win.rs); null when it isn't shown. Windows only. */
  windowMaxButton: (rect: [number, number, number, number] | null) => invoke<void>("window_max_button", { rect }),
  /** The pointer went over (true) or off the maximise button's snap-layout window. */
  onMaxButtonHover: (f: (over: boolean) => void): Promise<UnlistenFn> => listen<boolean>("window-controls-hover", (e) => f(e.payload)),
  storeRead: <T>(name: string) => invoke<T | null>("store_read", { name }),
  /** A translation's differences from the KJV: the list built on this Mac, else the app's. */
  variancesRead: <T>(name: string) => invoke<T | null>("variances_read", { name }),
  storeWrite: (name: string, value: unknown) => (readOnly ? Promise.resolve() : invoke<void>("store_write", { name, value })),
  journalDefaultDir: () => invoke<string>("journal_default_dir"),
  /** [version, build number]: "1.0.3", "20260927.142514" ("dev" outside a release build). */
  appVersion: () => invoke<[string, string]>("app_version"),
  /** The answer to an update's offer (updates.rs); installing restarts the app. */
  updateAnswer: (answer: "install" | "later" | "skip") => invoke<void>("update_answer", { answer }),
  /** The update offer showing, with its download's progress, for a page that has just loaded. */
  updateOffered: () => invoke<UpdateShown | null>("update_offered"),
  journalList: (dir: string) => (sceneJournal ? Promise.resolve(sceneJournal) : invoke<JournalEntry[]>("journal_list", { dir })),
  // With a scene's entries the stamp changes every time, so the journal is sure to reload onto them.
  journalStamp: (dir: string) => (sceneJournal ? Promise.resolve(`scene:${Date.now()}`) : invoke<string>("journal_stamp", { dir })),
  // Songs: the Music app on macOS (music.rs), the Music folder's files on Windows (localMusic.ts).
  /** The songs in the Music app's library (music.rs). */
  musicTracks: () => (isMac ? invoke<MusicTrack[]>("music_tracks") : fileTracks()),
  /** Queues these songs as the app's playlist and plays it; returns how many were found. */
  musicPlay: (ids: string[]) => (readOnly ? Promise.resolve(0) : isMac ? invoke<number>("music_play", { ids }) : filePlay(ids)),
  musicState: async () => (isMac ? invoke<MusicState>("music_state") : fileState()),
  /** The playing song's artwork as image bytes; empty when it has none. */
  musicArtwork: () => (isMac ? invoke<ArrayBuffer>("music_artwork") : fileArtwork()),
  /** macOS's spell checker (spell.rs): misspelled words as [start, length] in UTF-16, as JS strings count. */
  spellCheck: (text: string) => invoke<[number, number][]>("spell_check", { text }),
  /** Grammar problems, with macOS's explanation and fixes; offsets as for spellCheck. */
  spellGrammar: (text: string) =>
    invoke<{ start: number; len: number; description: string; corrections: string[] }[]>("spell_grammar", { text }),
  spellGuesses: (word: string) => invoke<string[]>("spell_guesses", { word }),
  /** The automatic correction for a word just typed, only with "Correct spelling automatically" on. */
  spellCorrection: (word: string) => invoke<string | null>("spell_correction", { word }),
  spellLearn: (word: string) => invoke<void>("spell_learn", { word }),
  spellIgnore: (word: string) => invoke<void>("spell_ignore", { word }),
  /** Keeps the display awake (and so the screen unlocked) while reading aloud. */
  keepAwake: (on: boolean) => invoke<void>("keep_awake", { on }),
  /** Pauses, resumes or skips, but only while the app's playlist is what's playing; "show" brings Music to the front. */
  musicControl: (cmd: "pause" | "play" | "next" | "stop" | "show") =>
    readOnly ? Promise.resolve() : isMac ? invoke<void>("music_control", { cmd }) : fileControl(cmd),
  /** A copy of the bookmarks, highlights and plans files before a sync changes them (at most daily). */
  dataBackup: () => (readOnly ? Promise.resolve(null) : invoke<string | null>("data_backup")),
  /** A copy of the journal's files before a sync changes them (at most daily unless forced); its folder, if made. */
  journalBackup: (dir: string, force: boolean) =>
    readOnly ? Promise.resolve(null) : invoke<string | null>("journal_backup", { dir, force }),
  journalSave: (dir: string, entry: JournalEntry) => (readOnly ? Promise.resolve() : invoke<void>("journal_save", { dir, entry })),
  journalDelete: (dir: string, id: string) => (readOnly ? Promise.resolve() : invoke<void>("journal_delete", { dir, id })),
  writeTextFile: (path: string, text: string) => invoke<void>("write_text_file", { path, text }),
  assistantStatus: () => invoke<AssistantStatus>("assistant_status"),
  ask: (
    chatId: string,
    prompt: string,
    model: string,
    session: string | null,
    bookDir: string | null = null,
    studyDir: string | null = null,
  ) => invoke<void>("ask", { chatId, prompt, model, session, bookDir, studyDir }),
  /** Writes out the library's material on a passage (every Bible allowed, all commentaries, lexicon entries) for chat `chatId`; returns its folder. */
  studyExport: (
    chatId: string,
    req: {
      book: number;
      chapter: number;
      from: number | null;
      to: number | null;
      bibles: string[];
      strongsBible: string | null;
      label: string;
      journal?: JournalNote[];
      exclude?: string[];
    },
  ) => invoke<string>("study_export", { chatId, req }),
  /** Journal entries written out for a chat about them; the folder goes to `ask` as its studyDir. */
  journalExport: (chatId: string, label: string, entries: JournalNote[]) => invoke<string>("journal_export", { chatId, label, entries }),
  /** Writes a reference book out as text files and charts for Ask to search; returns its folder and chapter files. */
  docExport: (module: string, kind: "reference" | "devotional" = "reference") =>
    invoke<{ dir: string; files: string[] }>("doc_export", { module, kind }),
  /** A devotional's days as titles ("January 1" …), in calendar order. */
  devotionTitles: (module: string) => invoke<string[]>("devotion_titles", { module }),
  /** The reading for a day, by its title ("September 24"). */
  devotion: (module: string, title: string) => invoke<string | null>("devotion", { module, title }),
  /** Opens a web page (an online devotional) in its own window, dark when the app is; `key` reuses
   *  the window. `invert` false leaves the page as the site made it, even in the dark theme. */
  openWeb: (key: string, url: string, title: string, invert = true) => {
    const dark = isDark();
    return invoke<void>("open_web", { key, url, title, dark: dark && invert, darkApp: dark });
  },
  /** Whether a web page lets itself be shown inside the app, rather than in a window of its own. */
  webFrameable: (url: string) => invoke<boolean>("web_frameable", { url }),
  askCancel: (chatId: string) => invoke<void>("ask_cancel", { chatId }),
  /** Prints the window's page (its @media print styles) straight to a PDF at `dest`, with no
   *  margins (the page lays out its own), waits for it, and opens it in the PDF viewer. */
  exportPdf: (dest: string) => invoke<void>("export_pdf", { dest }),
  /** The paper exportPdf prints on, in points: width and height. */
  pdfPaperSize: () => invoke<[number, number]>("pdf_paper_size"),
  /** The screenshot scene the app was launched with (TES_SCENE), as JSON, or null. */
  scene: () => invoke<string | null>("scene"),
  // Reading aloud: macOS's synthesiser (tts.rs), the web view's speech on Windows (webSpeech.ts),
  // or an offline neural voice (neural.rs) when the chosen voice is one ("neural:<model>:<id>").
  ttsVoices: () => (isMac ? invoke<Voice[]>("tts_voices") : webVoices()),
  ttsSpeak: async (id: number, text: string, voice: string | undefined, rate: number) =>
    voice?.startsWith("neural:")
      ? invoke<void>("neural_speak", { id, text, voice, rate })
      : isMac
        ? invoke<void>("tts_speak", { id, text, voice: voice ?? null, rate })
        : webSpeak(id, text, voice, rate),
  /** Make the audio for a coming verse now, while the current one plays, so a neural voice needs
   *  no pause between verses (neural.rs). Does nothing for the other voices. */
  ttsPrepare: (text: string, voice: string | undefined, rate: number) =>
    voice?.startsWith("neural:") ? invoke<void>("neural_prepare", { text, voice, rate }) : Promise.resolve(),
  /** Load a neural voice's model now, so the first verse read in it waits only for its own sound.
   *  Does nothing for the other voices. */
  ttsWarm: (voice: string | undefined) => (voice?.startsWith("neural:") ? invoke<void>("neural_warm", { voice }) : Promise.resolve()),
  ttsStop: async () => {
    void invoke<void>("neural_stop").catch(() => {});
    return isMac ? invoke<void>("tts_stop") : webStop();
  },
  /** Pauses (true) the utterance being spoken, or carries on with it (false). */
  ttsPause: async (on: boolean) => {
    void invoke<void>("neural_pause", { on }).catch(() => {});
    return isMac ? invoke<void>("tts_pause", { on }) : webPause(on);
  },
  // Offline neural voices (neural.rs): the models you have downloaded, and their download.
  neuralModels: () => invoke<{ id: string; name: string; size_mb: number; installed: boolean; downloading: boolean }[]>("neural_models"),
  neuralVoices: () => invoke<Voice[]>("neural_voices"),
  neuralDownload: (id: string) => invoke<void>("neural_download", { id }),
  neuralRemove: (id: string) => invoke<void>("neural_remove", { id }),
  /** Speak `text` in the neural `voice` and write it to a WAV file the user chooses; `name` is
   *  the suggested file name. Rejects when the save box is closed. */
  neuralExport: (text: string, voice: string, rate: number, name: string) => invoke<void>("neural_export", { text, voice, rate, name }),
  mediaState: (title: string | null, playing: boolean) => invoke<void>("media_state", { title, playing }),
  /** What the menu-bar menu shows and when the daily reminder fires; the menu's clicks come back as "tray" events. */
  setTray: (state: TrayState) => invoke<void>("set_tray", { state }),
  trayInfo: () => invoke<TrayInfo>("tray_info"),
  /** A choice in the menu-bar window, carried out by Rust or the main window (tray.rs). */
  trayDo: (id: string) => invoke<void>("tray_do", { id }),
  /** Check for Updates… (updates.rs), at the foot of Settings. */
  checkForUpdates: () => invoke<void>("check_for_updates"),
};
