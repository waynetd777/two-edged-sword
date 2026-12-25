// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Reading aloud with the voices macOS provides, through the native synthesiser (src-tauri/src/tts.rs;
// WebKit's speech API hides downloaded Premium voices). One verse is one utterance; word events
// drive the highlight in the text; at the end of a chapter it carries on into the next one when
// Settings says so.

import { announcement, announces } from "./passage";
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { listen } from "@tauri-apps/api/event";
import { api, TtsEvent, Verse, Voice } from "./api";
import { useKeepAwake } from "./awake";
import { book, stepChapter } from "./bible";
import { escHtml, speechBlocks } from "./dom";
import { entryParas, entrySpoken } from "./entries";
import { docSegments, listNumbers, plainText, speechText, titleSkip } from "./esword";
import { t } from "./i18n";
import { bibleSizes } from "./sizes";
import { useApp } from "./state";
import { Icon } from "./icons";
import { Dialog } from "./ui";
import { cmdKey, isLinux, isMac } from "./keys";
import { defaultVoice, isLatin, pronPairs, scriptOf, speakable, spokenChapter, voicesFor } from "./spoken";
import { bookName } from "./booknames";
export { voiceOnline, voicesFor } from "./spoken";

export interface PlayerState {
  on: boolean;
  paused: boolean;
  bible: string;
  book: number;
  chapter: number;
  /** Verse number being read. */
  verse: number;
  count: number;
  /** Character offset of the current word in the verse's plain text (-1 before the first). */
  char: number;
  /** Length of the verse's plain text, for how far through it `char` is. */
  len: number;
  sleepAt: number | null;
  sleepEndOfChapter: boolean;
  /** Which sleep option was chosen, so the menu can tick it. */
  sleepChoice: number | "chapter" | null;
  /** Reading a reference book instead of the Bible: "verse" is then the paragraph number. */
  doc: { module: string; title: string; kind?: "reference" | "devotional"; id?: string; url?: string } | null;
}

/** For a guided session (Quiet time): stop at `toVerse`, and call `onEnd` when the reading finishes by itself. */
interface PlayOpts {
  toVerse?: number;
  onEnd?: () => void;
  /** The journal entry being read (module "journal"). */ id?: string;
  /** An online devotional's page being read (WebPage). */ url?: string;
}

interface PlayerCtx {
  state: PlayerState;
  /** English voices, for the reading voice. */
  voices: Voice[];
  /** Every voice installed, for the Hebrew and Greek ones. */
  allVoices: Voice[];
  play: (bible: string, book: number, chapter: number, fromVerse?: number, opts?: PlayOpts) => void;
  /** Reads a reference book's chapter, paragraph by paragraph (from docSegments). */
  playDoc: (module: string, title: string, paragraphs: string[], from?: number, kind?: "reference" | "devotional", opts?: PlayOpts) => void;
  toggle: () => void;
  stop: () => void;
  skip: (d: number) => void;
  /** The next (1) or previous (-1) chapter, book chapter or journal entry, read from its start. */
  jump: (d: 1 | -1) => void;
  /** What ⌘P and F8 do when nothing is being read: set by the screen showing (useListenKey). */
  starter: React.MutableRefObject<(() => void) | null>;
  /** Set during a Quiet time: F7 and F9 step through its parts, and F8 reads the part shown. */
  quiet: React.MutableRefObject<{ step: (d: 1 | -1) => void; start: () => void } | null>;
  sleep: (minutes: number | "chapter" | null) => void;
  /** Pronounces a Greek or Hebrew word (Strong's `num` says which), pausing any reading. */
  say: (word: string, num: string, pron?: string) => void;
  /** Writes the passage being read to a WAV file the user chooses. */
  exportAudio: () => Promise<void>;
  /** Whether the voice reading gives back audio to save: the system voices speak through the OS,
   *  which keeps theirs. Only the app's own voices can be exported. */
  canExport: boolean;
  /** Screenshot mode: show the player at a given place without speaking. */
  still: (s: Partial<PlayerState>) => void;
}

const Ctx = createContext<PlayerCtx | null>(null);

/** What ⌘P and F8 start when nothing is being read: this screen's text. */
export function useListenKey(start: () => void) {
  const { starter } = usePlayer();
  const fn = useRef(start);
  fn.current = start;
  useEffect(() => {
    const me = () => fn.current();
    starter.current = me;
    return () => {
      if (starter.current === me) starter.current = null;
    };
  }, [starter]);
}

export { speechBlocks };
/** An entry's paragraphs to read (entries.ts; speakFrom reads a book's paragraphs as HTML). */
export const journalParas = (body: string) => entryParas(body).map(escHtml);
export const usePlayer = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("no player");
  return c;
};

const IDLE: PlayerState = {
  on: false,
  paused: false,
  bible: "",
  book: 0,
  chapter: 0,
  verse: 0,
  count: 0,
  char: -1,
  len: 0,
  sleepAt: null,
  sleepEndOfChapter: false,
  sleepChoice: null,
  doc: null,
};

/** A language Listen is reading in the reading voice for want of its own (NoVoiceHost says so, once
 *  per language on this computer), or null. */
let noVoice: "he" | "el" | "la" | null = null;
const noVoiceSubs = new Set<() => void>();
const TOLD = "tes.voiceTold";
function sayNoVoice(lang: "he" | "el" | "la") {
  let told: string[] = [];
  try {
    told = JSON.parse(localStorage.getItem(TOLD) ?? "[]");
  } catch {
    /* none told, or no storage */
  }
  if (told.includes(lang) || noVoice === lang) return;
  try {
    localStorage.setItem(TOLD, JSON.stringify([...told, lang]));
  } catch {
    /* said again next time */
  }
  noVoice = lang;
  noVoiceSubs.forEach((f) => f());
}

/** What the dialog says for each language, at render time so it's in the interface's language. */
const noVoiceTitle = (lang: "he" | "el" | "la") =>
  lang === "he"
    ? t("This computer has no Hebrew voice, so Hebrew and Syriac are read in your English voice.")
    : lang === "el"
      ? t("This computer has no Greek voice, so Greek is read in your English voice.")
      : t("This computer has no Italian voice, so Latin is read in your English voice.");

/** Says, once, that a language is being read in the reading voice as the computer has none of its
 *  own, and where to add one. Rendered once, in App. */
export function NoVoiceHost() {
  const lang = useSyncExternalStore(
    (f) => {
      noVoiceSubs.add(f);
      return () => noVoiceSubs.delete(f);
    },
    () => noVoice,
  );
  if (!lang) return null;
  const close = () => {
    noVoice = null;
    noVoiceSubs.forEach((f) => f());
  };
  const title = noVoiceTitle(lang);
  return (
    <Dialog onClose={close} width={420} label={title}>
      <div className="confirm">
        <span className="confirm-icon" aria-hidden>
          <Icon name="speaker" />
        </span>
        <div>
          <div className="confirm-title">{title}</div>
          <div className="confirm-detail">
            {/* Linux's web view has no voices of its own to point at: only the download is offered. */}
            {!isLinux &&
              (isMac
                ? t("More voices: System Settings › Accessibility › Spoken Content › System Voice › Manage Voices.")
                : t("More voices: Windows Settings › Time & language › Speech › Add voices."))}{" "}
            {t("Or download a natural one under Natural offline voices in Settings › Listening.")}
          </div>
        </div>
      </div>
      <div className="foot">
        <button className="btn primary" type="button" style={{ marginInlineStart: "auto" }} onClick={close} autoFocus>
          {t("OK")}
        </button>
      </div>
    </Dialog>
  );
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const app = useApp();
  const [state, setState] = useState<PlayerState>(IDLE);
  const [allVoices, setAllVoices] = useState<Voice[]>([]);
  const voices = allVoices.filter((v) => v.lang.startsWith("en"));
  const voicesRef = useRef<Voice[]>([]);
  voicesRef.current = allVoices;
  const verses = useRef<Verse[]>([]);
  const st = useRef(state);
  st.current = state;
  const settings = useRef(app.settings);
  settings.current = app.settings;
  const appRef = useRef(app);
  appRef.current = app;
  const [voiceUsed, setVoiceUsed] = useState<string>(); // the voice the current passage is read in
  const gen = useRef(0); // bumps on every restart, so stale utterance callbacks do nothing
  const opts = useRef<PlayOpts>({}); // this reading's stopping point and what to do after it
  const held = useRef(false); // paused mid-utterance, so play carries on with it
  const resumeAt = useRef<number | null>(null); // paused as a verse ended: play starts the next
  const announce = useRef<string | null>(null); // said before the next verse: the chapter just begun

  // Reloaded when the window regains focus, so voices downloaded in System Settings appear —
  // and so neural voices downloaded in this app's Settings appear without a restart.
  useEffect(() => {
    const load = async () => {
      const [system, neural] = await Promise.all([
        api.ttsVoices().catch(() => [] as Voice[]),
        api.neuralVoices().catch(() => [] as Voice[]),
      ]);
      setAllVoices([...system, ...neural]);
    };
    void load();
    window.addEventListener("focus", load);
    // A neural model finishing its download makes its voices available at once.
    const un = listen<{ done: number; total: number; error: string | null }>("neural", ({ payload: e }) => {
      if (!e.error && !e.done && !e.total) void load();
    });
    return () => {
      window.removeEventListener("focus", load);
      void un.then((f) => f());
    };
  }, []);

  // The utterance being spoken: its id (the generation), how much of it is the spoken heading,
  // and what to do when it ends. Events for any other id are stale and ignored.
  const utt = useRef<{ id: number; prefix: number; at: number[]; onEnd: () => void } | null>(null);
  useEffect(() => {
    const un = listen<TtsEvent>("tts", ({ payload: e }) => {
      const u = utt.current;
      if (!u || e.id !== u.id || e.id !== gen.current) return;
      if (e.kind === "word") {
        const k = e.char - u.prefix;
        setState((p) => ({ ...p, char: k < 0 ? k : (u.at[k] ?? k) }));
      } else {
        utt.current = null;
        u.onEnd();
      }
    });
    return () => {
      un.then((f) => f());
    };
  }, []);

  // Settings keep the voice's identifier; a name (or an old WebKit voiceURI) still matches.
  // A verse in Hebrew letters (the Hebrew Bibles, the Targums) or in Greek is read in the Hebrew or
  // Greek voice from Settings, or the best installed; with none installed, in the reading voice.
  // A Latin Bible (told by its name: Latin looks like any text) is read in the Latin voice, an
  // Italian one unless Settings says otherwise.
  const langVoice = useCallback((lang: "he" | "el" | "la") => {
    const s = settings.current;
    const want = lang === "he" ? s.voiceHebrew : lang === "el" ? s.voiceGreek : s.voiceLatin;
    const mine = voicesFor(voicesRef.current, lang);
    return (mine.find((x) => x.id === want) ?? mine[0])?.id;
  }, []);
  const voiceFor = useCallback(
    (text = "", latin = false) => {
      const lang = latin ? "la" : scriptOf(text);
      const v = lang && langVoice(lang);
      if (v) return v;
      // None for it (once the voices are known): said, once, rather than seeming to be a fault.
      if (lang && text && voicesRef.current.length) sayNoVoice(lang);
      const all = voicesRef.current.filter((v) => v.lang.startsWith("en")),
        want = settings.current.voice;
      return (
        all.find((v) => v.id === want) ??
        voicesRef.current.find((v) => v.id === want) ??
        all.find((v) => v.name === want) ??
        defaultVoice(all)
      )?.id;
    },
    [langVoice],
  );

  const stop = useCallback(() => {
    opts.current = {};
    gen.current++;
    api.ttsStop().catch(() => {});
    setState(IDLE);
  }, []);

  // The journal entry after (1) or before (-1) this one in the list, skipping empty ones.
  const nextEntry = (id: string | undefined, d: 1 | -1) => {
    const all = appRef.current.journal;
    for (let k = all.findIndex((e) => e.id === id) + d; k >= 0 && k < all.length; k += d) {
      const paras = journalParas(all[k].body);
      if (paras.length) return { entry: all[k], paras };
    }
    return null;
  };
  const jumpRef = useRef<(d: 1 | -1) => void>(() => {});

  // A book's next or previous chapter, from its start, after `wait` ms; `g` is the reading's generation.
  const turnDoc = (d: 1 | -1, g: number, wait: number) => {
    const { module, title, kind } = st.current.doc!;
    api
      .referenceTitles(module)
      .then(async (ts) => {
        const next = ts[ts.indexOf(title) + d];
        // Past the last chapter the reading ends; before the first, this one starts again.
        if (!next) {
          if (g === gen.current) {
            if (d > 0) stop();
            else speakFrom(0);
          }
          return;
        }
        const art = await api.article("reference", module, next);
        if (g !== gen.current) return;
        const segs = docSegments(art?.html ?? "");
        verses.current = segs.map((text, k) => ({ v: k + 1, text }));
        const doc = { module, title: next, kind };
        announce.current = next;
        st.current = { ...st.current, doc, paused: false };
        // A first paragraph that's only the chapter's title isn't read after the announcement.
        const first = titleSkip(segs, next);
        setState((p) => ({ ...p, doc, paused: false, verse: first + 1, count: segs.length, char: -1 }));
        // Turn the page too, if the book is open.
        if (appRef.current.doc?.module === module && appRef.current.doc.title === title) appRef.current.openDoc(module, next, kind);
        window.setTimeout(() => {
          if (g === gen.current) speakFrom(first);
        }, wait);
      })
      .catch(() => {
        if (g === gen.current) stop();
      });
  };

  const speakFrom = useCallback(
    (i: number) => {
      held.current = false;
      resumeAt.current = null;
      const g = ++gen.current;
      api.ttsStop().catch(() => {});
      const vs = verses.current;
      const s = st.current;
      if (s.sleepAt && Date.now() > s.sleepAt) {
        stop();
        return;
      }
      // Finished by itself in a guided session: hand over rather than carry on (a sleep timer set for
      // the end of the chapter ends the session too).
      const to = opts.current.toVerse;
      if (opts.current.onEnd && (i >= vs.length || (to && vs[i].v > to))) {
        const next = s.sleepEndOfChapter ? undefined : opts.current.onEnd;
        stop();
        next?.();
        return;
      }
      if (i >= vs.length && s.doc) {
        // A journal entry goes on to the next one in the list, when Settings says so.
        if (s.doc.module === "journal") {
          if (!settings.current.continueEntry || s.sleepEndOfChapter || !nextEntry(s.doc.id, 1)) {
            stop();
            return;
          }
          window.setTimeout(() => {
            if (g === gen.current) jumpRef.current(1);
          }, 600);
          return;
        }
        // A devotional is one day's reading; only a book carries on into its next chapter.
        if (s.doc.kind === "devotional" || !settings.current.continueChapter || s.sleepEndOfChapter) {
          stop();
          return;
        }
        turnDoc(1, g, 600);
        return;
      }
      if (i >= vs.length) {
        if (settings.current.continueChapter && !s.sleepEndOfChapter) {
          // On in reading order, the Bible's own: into its Apocrypha after Malachi, if it has them.
          bibleSizes(s.bible)
            .then((sizes) => {
              const nx = stepChapter(s.book, s.chapter, 1, sizes.size ? sizes : null);
              if (!nx) {
                if (g === gen.current) stop();
                return null;
              }
              return api.chapter(s.bible, nx[0], nx[1]).then((v) => [nx, v] as const);
            })
            .then((got) => {
              if (!got) return;
              const [nx, v] = got;
              if (g !== gen.current) return;
              verses.current = v;
              announce.current = spokenChapter(nx[0], nx[1]);
              setState((p) => ({ ...p, book: nx[0], chapter: nx[1], verse: v[0]?.v ?? 1, count: v.length, char: -1 }));
              st.current = { ...st.current, book: nx[0], chapter: nx[1] };
              window.setTimeout(() => {
                if (g === gen.current) speakFrom(0);
              }, 600);
            })
            .catch((e) => {
              console.error(e);
              if (g === gen.current) stop();
            });
        } else stop();
        return;
      }
      const verse = vs[i];
      const text = s.doc ? plainText(verse.text) : speechText(verse.text);
      if (!text) {
        setState((p) => ({ ...p, verse: verse.v, char: -1, len: 0 }));
        speakFrom(i + 1);
        return;
      }
      const heading = announce.current ? `${announce.current}. ` : "";
      announce.current = null;
      // The heading and verse number are English: not said in a Hebrew, Greek or Latin voice.
      const latin = !s.doc && isLatin(appRef.current.mod("bible", s.bible));
      const prefix = scriptOf(text) || latin ? "" : heading + (settings.current.readNumbers && !s.doc ? `Verse ${verse.v}. ` : "");
      // The user's pronunciations (Settings › Listening), for every voice, neural or system.
      const pron = pronPairs(settings.current.pronunciations);
      const v = voiceFor(text, latin);
      const { spoken, at } = speakable(text, pron, v?.startsWith("neural:"), s.doc ? listNumbers(verse.text) : []);
      // Paused just as the verse ended: play goes on from the next one.
      utt.current = {
        id: g,
        prefix: prefix.length,
        at,
        onEnd: () => {
          if (st.current.paused) {
            held.current = false;
            resumeAt.current = i + 1;
          } else speakFrom(i + 1);
        },
      };
      held.current = false;
      setState((p) => ({ ...p, verse: verse.v, char: -1, len: text.length }));
      setVoiceUsed(v);
      api.ttsSpeak(g, prefix + spoken, v, settings.current.rate).catch(() => {
        if (g === gen.current) stop();
      });
      // The next four verses (or a book's, devotional's or entry's paragraphs), made while this one
      // plays: a neural voice takes seconds to say one, and without this the pause between them is
      // that waiting. Four, as at a faster speed it makes speech barely faster than it plays, and
      // a long paragraph after short ones needs the lead they built.
      for (const nx of vs.slice(i + 1, i + 5)) {
        if (!nx || (!s.doc && to && nx.v > to)) break;
        const ntext = s.doc ? plainText(nx.text) : speechText(nx.text);
        const nv = voiceFor(ntext, latin);
        const nspoken = speakable(ntext, pron, nv?.startsWith("neural:"), s.doc ? listNumbers(nx.text) : []).spoken;
        if (nspoken) {
          // Exactly what speakFrom will ask for: no heading (this verse took it), same voice.
          const nprefix = s.doc || scriptOf(ntext) || latin ? "" : settings.current.readNumbers ? `Verse ${nx.v}. ` : "";
          api.ttsPrepare(nprefix + nspoken, nv, settings.current.rate).catch(() => {});
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stop, voiceFor],
  );

  const play = useCallback(
    (bible: string, b: number, c: number, fromVerse?: number, o: PlayOpts = {}) => {
      // A Stop, or another Play, while the chapter loads wins over this one.
      const g = ++gen.current;
      api
        .chapter(bible, b, c)
        .then((v) => {
          if (g !== gen.current) return;
          opts.current = o;
          verses.current = v;
          announce.current = spokenChapter(b, c, fromVerse);
          const i = Math.max(0, fromVerse ? v.findIndex((x) => x.v === fromVerse) : 0);
          const next = {
            ...st.current,
            on: true,
            paused: false,
            bible,
            book: b,
            chapter: c,
            verse: v[i]?.v ?? 1,
            count: v.length,
            char: -1,
            doc: null,
          };
          st.current = next;
          setState(next);
          speakFrom(i);
        })
        .catch((e) => {
          console.error(e);
          if (g === gen.current) stop();
        });
    },
    [speakFrom, stop],
  );

  const playDoc = useCallback(
    (module: string, title: string, paragraphs: string[], from = 0, kind: "reference" | "devotional" = "reference", o: PlayOpts = {}) => {
      opts.current = o;
      // A devotional is announced by name and day ("Morning & Evening, September 24"), a book by its chapter.
      // A first paragraph that's only the chapter's title isn't read; the chapter is said instead, when
      // read from the top (passage.ts announces; `from` here counts from 0).
      const skip = titleSkip(paragraphs, title);
      announce.current = !announces(from + 1, skip + 1)
        ? null
        : o.url
          ? title
          : kind === "devotional"
            ? announcement(title, appRef.current.mod("devotional", module)?.title || module)
            : announcement(title);
      verses.current = paragraphs.map((text, k) => ({ v: k + 1, text }));
      const i = Math.max(skip, Math.min(from, paragraphs.length - 1));
      const next = {
        ...st.current,
        on: true,
        paused: false,
        doc: { module, title, kind, id: o.id, url: o.url },
        verse: i + 1,
        count: paragraphs.length,
        char: -1,
      };
      st.current = next;
      setState(next);
      speakFrom(i);
    },
    [speakFrom],
  );

  // Pause holds the utterance mid-word and play carries on from there. Only when something else
  // has been said in between (a word pronounced, a new speed or voice) is the verse begun again.
  const toggle = useCallback(() => {
    const s = st.current;
    if (!s.on) return;
    if (s.paused) {
      st.current = { ...s, paused: false };
      setState((p) => ({ ...p, paused: false }));
      if (held.current && utt.current?.id === gen.current) {
        held.current = false;
        api.ttsPause(false).catch(() => {});
      } else
        speakFrom(
          resumeAt.current ??
            Math.max(
              0,
              verses.current.findIndex((v) => v.v === s.verse),
            ),
        );
    } else {
      st.current = { ...s, paused: true };
      if (utt.current?.id === gen.current) {
        held.current = true;
        api.ttsPause(true).catch(() => {});
      } else {
        gen.current++;
        api.ttsStop().catch(() => {});
      } // between verses, or a chapter still loading
      setState((p) => ({ ...p, paused: true }));
    }
  }, [speakFrom]);

  const skip = useCallback(
    (d: number) => {
      const s = st.current;
      if (!s.on) return;
      const i = verses.current.findIndex((v) => v.v === s.verse) + d;
      setState((p) => ({ ...p, paused: false }));
      speakFrom(Math.max(0, i));
    },
    [speakFrom],
  );

  // F7 and F9: the previous or next chapter of the Bible or book, or journal entry (in the
  // journal's order, skipping empty ones). Not in a Quiet time's reading, which has its own steps.
  const jump = useCallback(
    (d: 1 | -1) => {
      const s = st.current;
      if (!s.on || opts.current.onEnd) return;
      if (s.doc?.module === "journal") {
        const n = nextEntry(s.doc.id, d);
        if (n) playDoc("journal", entrySpoken(n.entry), n.paras, 0, "reference", { id: n.entry.id });
        return;
      }
      if (s.doc) {
        if (s.doc.kind === "devotional") return;
        const g = ++gen.current;
        api.ttsStop().catch(() => {});
        turnDoc(d, g, 0);
        return;
      }
      bibleSizes(s.bible).then((sizes) => {
        const n = stepChapter(s.book, s.chapter, d, sizes.size ? sizes : null);
        if (n && st.current.bible === s.bible && st.current.book === s.book && st.current.chapter === s.chapter) play(s.bible, n[0], n[1]);
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [play, playDoc],
  );

  jumpRef.current = jump;

  // ⌘P and F8 play or pause, anywhere (Space does in the readers, but types a space in the
  // journal); F7 and F9 go back or on. With fn held, or with standard function keys set, the
  // F keys arrive here; otherwise macOS sends them as media keys, through media.rs.
  const starter = useRef<(() => void) | null>(null);
  const quiet = useRef<{ step: (d: 1 | -1) => void; start: () => void } | null>(null);
  const playPause = useCallback(() => {
    if (st.current.on) toggle();
    else (quiet.current?.start ?? starter.current)?.();
  }, [toggle]);
  const step = useCallback(
    (d: 1 | -1) => {
      if (quiet.current) quiet.current.step(d);
      else jump(d);
    },
    [jump],
  );
  // In a Quiet time's Worship part the F keys stay the music's.
  const worship = () => {
    const q = appRef.current.session;
    return q?.steps[q.i]?.kind === "worship";
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/^F[789]$/.test(e.key) && worship()) return;
      if ((cmdKey(e) && !e.shiftKey && !e.altKey && !(e.metaKey && e.ctrlKey) && e.key.toLowerCase() === "p") || e.key === "F8") {
        e.preventDefault();
        playPause();
      } else if ((e.key === "F7" || e.key === "F9") && (st.current.on || quiet.current)) {
        e.preventDefault();
        step(e.key === "F9" ? 1 : -1);
      }
    };
    window.addEventListener("keydown", k);
    const un = listen<string>("media", ({ payload: m }) => {
      const s = st.current;
      if (worship()) return;
      if (m === "toggle" || (m === "play" && (!s.on || s.paused)) || (m === "pause" && s.on && !s.paused)) playPause();
      else if (m === "next" || m === "previous") step(m === "next" ? 1 : -1);
    });
    return () => {
      window.removeEventListener("keydown", k);
      un.then((f) => f());
    };
  }, [playPause, step]);

  // Tell macOS what is being read, so the media keys and Control Centre come here.
  const npTitle = !state.on ? null : state.doc ? state.doc.title : state.book ? `${bookName(state.book)} ${state.chapter}` : null;
  useEffect(() => {
    api.mediaState(npTitle, state.on && !state.paused).catch(() => {});
  }, [npTitle, state.on, state.paused]);

  const sleep = useCallback((m: number | "chapter" | null) => {
    const next = { sleepAt: typeof m === "number" ? Date.now() + m * 60000 : null, sleepEndOfChapter: m === "chapter", sleepChoice: m };
    st.current = { ...st.current, ...next };
    setState((p) => ({ ...p, ...next }));
  }, []);

  // A change of speed or voice takes effect from the current verse.
  const rate = app.settings.rate,
    voice = app.settings.voice,
    voiceHe = app.settings.voiceHebrew,
    voiceEl = app.settings.voiceGreek,
    voiceLa = app.settings.voiceLatin;
  useEffect(() => {
    const s = st.current;
    if (s.on && !s.paused)
      speakFrom(
        Math.max(
          0,
          verses.current.findIndex((v) => v.v === s.verse),
        ),
      );
    else held.current = false; // paused: play begins the verse again, in the new speed or voice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rate, voice, voiceHe, voiceEl, voiceLa]);

  // On a reader, load the model of the voice it would read in (a natural voice's first verse would
  // otherwise wait a second more for it). Only that one: each model holds hundreds of MB.
  const bibleLang = app.mod("bible", app.settings.bible)?.lang ?? "";
  const voiceCount = allVoices.length;
  useEffect(() => {
    if (app.screen !== "read" && app.screen !== "journal") return;
    const lang = app.screen === "read" ? (/Hebrew/.test(bibleLang) ? "he" : /Greek/.test(bibleLang) ? "el" : null) : null;
    void api.ttsWarm((lang && langVoice(lang)) || voiceFor()).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.screen, bibleLang, voice, voiceHe, voiceEl, voiceCount]);

  // Reading aloud belongs to the readers (Read, with its books and Quiet time) and the journal:
  // going anywhere else, or from one of those to the other, stops it and closes the player.
  const screen = app.screen;
  useEffect(() => {
    const s = st.current;
    if (s.on && (!(screen === "read" || screen === "journal") || (s.doc?.module === "journal") !== (screen === "journal"))) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  // Another translation chosen while a chapter is being read: stop, rather than read on in the one
  // no longer showing. (Not a Quiet time's reading, which has its own Bible, nor a book.)
  const shownBible = app.settings.bible;
  useEffect(() => {
    const s = st.current;
    if (s.on && !s.doc && !opts.current.onEnd && s.bible && s.bible !== shownBible) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownBible]);

  useEffect(
    () => () => {
      api.ttsStop().catch(() => {});
    },
    [],
  );

  // In the Greek or Hebrew voice (Settings', else the best installed: macOS has Melina and Carmit,
  // both speaking the modern language), otherwise Strong's pronunciation guide ("ag-ah'-pay") in
  // the reading voice. Utterance id 0 is never a reading's, so its events are ignored.
  const say = useCallback(
    async (word: string, num: string, pron?: string) => {
      const s = st.current;
      if (s.on && !s.paused) {
        gen.current++;
        st.current = { ...s, paused: true };
        setState((p) => ({ ...p, paused: true }));
      }
      held.current = false;
      // Voices downloaded since the window last came to the front count too.
      const [system, neural] = await Promise.all([
        api.ttsVoices().catch(() => voicesRef.current),
        api.neuralVoices().catch(() => [] as Voice[]),
      ]);
      voicesRef.current = [...system, ...neural];
      // The voice chosen for the language (Settings › Listening), best installed if none. A pointed
      // Hebrew word once went to the computer's own voice so its vowels were read exactly as
      // marked — but the voice chosen here is what the user wants to hear, and a neural one
      // (BlueTTS) re-vocalizes the pointed text (blue.rs strips the marks and RenikudPlus reads
      // it), which is the fair trade for a natural voice.
      const he = num.startsWith("H");
      const v = langVoice(he ? "he" : "el");
      // With no voice for the language the guide below is English syllables — say so, once, and
      // where to get a real voice, rather than seeming to mispronounce on purpose.
      if (!v) sayNoVoice(he ? "he" : "el");
      const said = v ? api.ttsSpeak(0, word, v, 0.8) : pron ? api.ttsSpeak(0, pron.replace(/[-'ʼ]/g, " "), voiceFor(), 0.9) : null;
      said?.catch(() => {});
    },
    [voiceFor, langVoice],
  );

  // The whole passage being read, written to a WAV file the user chooses (neural voices only).
  // Verse by verse as listening says it — verse numbers and all — in the voice it is read in.
  const exportAudio = useCallback(async () => {
    const s = st.current;
    const vs = verses.current;
    if (!vs.length || !voiceUsed?.startsWith("neural:")) return;
    const latin = !s.doc && isLatin(appRef.current.mod("bible", s.bible));
    const pron = pronPairs(settings.current.pronunciations);
    const text = vs
      .map((x) => {
        const t = s.doc ? plainText(x.text) : speechText(x.text);
        const num = !s.doc && !latin && !scriptOf(t) && settings.current.readNumbers ? `Verse ${x.v}. ` : "";
        return num + speakable(t, pron, true, s.doc ? listNumbers(x.text) : []).spoken;
      })
      .join(" ")
      .trim();
    if (!text) return;
    const name = (s.doc?.title ?? `${book(s.book).name} ${s.chapter}`).replace(/[\\/:*?"<>|]/g, "-");
    await api.neuralExport(text, voiceUsed, settings.current.rate, name);
  }, [voiceUsed]);

  const still = useCallback((s: Partial<PlayerState>) => {
    const next = { ...IDLE, on: true, ...s };
    st.current = next;
    setState(next);
  }, []);

  // Reading aloud anywhere keeps the screen from sleeping and locking; pausing or stopping lets it.
  const awake = state.on && !state.paused;
  useKeepAwake("reading aloud", awake);

  return (
    <Ctx.Provider
      value={{
        state,
        voices,
        allVoices,
        play,
        playDoc,
        toggle,
        stop,
        skip,
        jump,
        starter,
        quiet,
        sleep,
        say,
        exportAudio,
        canExport: !!voiceUsed?.startsWith("neural:"),
        still,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

/** A speaker button that pronounces an original-language word. A span, not a button, so it can sit
 *  inside a row that is itself a button; it stops the click reaching the row. */
export function SayButton({ word, num, pron, size = 14 }: { word: string; num: string; pron?: string; size?: number }) {
  const { say } = usePlayer();
  const go = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    e.preventDefault();
    say(word, num, pron);
  };
  return (
    <span
      role="button"
      tabIndex={0}
      className="ibtn say"
      aria-label={t("Pronounce {word}", { word })}
      title={t("Pronounce")}
      onClick={go}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") go(e);
      }}
      style={{ width: size + 12, height: size + 12, alignSelf: "center" }}
    >
      <Icon name="speaker" size={size} />
    </span>
  );
}
