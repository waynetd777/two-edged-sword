// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { DICTIONARY_ORDER, studyModules } from "../../src/study";
import { addPluginListener, invoke } from "@tauri-apps/api/core";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { fmtRefUI } from "../../src/booknames";
import { renderHtml, Token } from "../../src/esword";
import { Guess, guessWord, Lex, loadLex, wordTopics } from "../../src/lexicon";
import { studyTarget, WORD_LIMITS, WORDS } from "../../src/words";
import { api, Module, TopicHit } from "./api";
import { wordAtPoint } from "../../src/wordAt";
import { Icon } from "./icons";
import { bidiIsolate, modDir, pn, t } from "../../src/i18n";

/** Says an original-language word through the native plugin, apart from Listen (which carries on): a Hebrew
 *  or Greek voice when the phone has one, otherwise its pronunciation ("ray-sheeth'") in English, as the
 *  desktop's SayButton does. Android's web view has no speech of its own. */
export function say(word: string, num: string, pron: string) {
  return invoke("plugin:tes-native|say", { word, lang: num.startsWith("H") ? "he" : "el", pron });
}

/** The plugin's "say" events (start, done), to every speaker button showing it. */
const sayWatchers = new Set<(kind: string) => void>();
let sayListening = false;
function listenSay() {
  if (sayListening) return;
  sayListening = true;
  addPluginListener<{ kind: string }>("tes-native", "say", (e) => sayWatchers.forEach((w) => w(e.kind))).catch(() => {
    sayListening = false;
  });
}

/** A speaker that says the word, and shows it was tapped: it pulses until the voice starts, stays lit while
 *  it speaks, and goes back when it's done. */
export function SayButton({ word, num, pron, size = 20 }: { word: string; num: string; pron: string; size?: number }) {
  const [state, setState] = useState<"idle" | "waiting" | "speaking">("idle");
  useEffect(() => {
    listenSay();
    const w = (kind: string) => setState((s) => (s === "idle" ? s : kind === "start" ? "speaking" : "idle"));
    sayWatchers.add(w);
    return () => {
      sayWatchers.delete(w);
    };
  }, []);
  // Never stuck lit, if an event goes missing.
  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), state === "waiting" ? 6000 : 8000);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <button
      className={`say ${state}`}
      aria-label={t("Pronounce {word}", { word })}
      aria-busy={state !== "idle"}
      onClick={() => {
        setState("waiting");
        say(word, num, pron).catch(() => setState("idle"));
      }}
    >
      <Icon name="speaker" size={size} />
    </button>
  );
}

/** The words of a verse, as indexes into its tokens. */
export const taggedWords = (tokens: Token[]) => tokens.flatMap((t, i) => (t.word ? [i] : []));

// ---- What the two sheets share: the desktop's look-up (src/WordLookup.tsx), laid out for a phone ----

/** What App.tsx gives both sheets, through TextWordHost: the library, and where Dictionary and Search go. */
interface Host {
  modules: Module[];
  onDictionary: (module: string, topic: string) => void;
  onLookUp: (word: string) => void;
  onSearch: (word: string) => void;
}
let host: Host | null = null;
const hostWatchers = new Set<() => void>();
const useHost = () =>
  useSyncExternalStore(
    (f) => {
      hostWatchers.add(f);
      return () => hostWatchers.delete(f);
    },
    () => host,
  );

/** A number's entry with the KJV's renderings, read as the desktop reads it (lexicon.ts): undefined
 *  while it's read (or, `waiting`, while the number is still being guessed), null when there is none. */
function useEntry(num: string | undefined, waiting: boolean): Lex | null | undefined {
  const modules = useHost()?.modules;
  const { lexicon, concordance } = useMemo(() => studyModules(modules ?? []), [modules]);
  const [entry, setEntry] = useState<Lex | null | undefined>(undefined);
  useEffect(() => {
    if (!num) {
      setEntry(waiting ? undefined : null);
      return;
    }
    let live = true;
    setEntry(undefined);
    loadLex(lexicon, concordance, num).then((l) => live && setEntry(l));
    return () => {
      live = false;
    };
  }, [num, waiting, lexicon, concordance]);
  return entry;
}

/** The dictionaries' entries for a word, in the desktop's order, and the form of it they have. */
function useTopics(word: string | undefined) {
  const [found, setFound] = useState<{ head: string; topics: TopicHit[] }>({ head: (word ?? "").toLowerCase(), topics: [] });
  useEffect(() => {
    let live = true;
    setFound({ head: (word ?? "").toLowerCase(), topics: [] });
    if (word) wordTopics(word, api.findTopics, DICTIONARY_ORDER).then((t) => live && setFound(t));
    return () => {
      live = false;
    };
  }, [word]);
  return found;
}

/** An entry: the word, how it's said, what it means, and how the KJV translates it (`word`'s own rendering marked). */
function LexEntry({ num, entry, word, onStrongs }: { num: string; entry: Lex; word: string; onStrongs: (num: string) => void }) {
  // The lexicon's text in its own direction, whatever the interface's.
  const modules = useHost()?.modules;
  const dir = useMemo(() => {
    const id = studyModules(modules ?? []).lexicon;
    return modDir(modules?.find((m) => m.id === id));
  }, [modules]);
  return (
    <>
      <div className="head">
        <span className="orig" lang={num.startsWith("H") ? "he" : "el"}>
          {entry.word}
        </span>
        <span style={{ display: "flex", flexDirection: "column" }}>
          <i className="translit" dir="auto">
            {entry.translit}
          </i>
          <span className="m" dir="auto">
            {entry.pron}
          </span>
        </span>
        <SayButton word={entry.word} num={num} pron={entry.pron} />
        <span className="spacer" />
        <span className="tag">{num}</span>
      </div>
      <div className="prose" dir={dir}>
        {renderHtml(entry.rest, { inlineNums: true, onStrongs })}
      </div>
      {entry.renderings.length > 0 ? (
        <p className="m renderings">
          {t(WORDS.renderings)}{" "}
          {entry.renderings.slice(0, WORD_LIMITS.lookupRenderings).map(([w, n], i) => (
            <span key={w}>
              {i > 0 && " · "}
              <bdi>
                <b className={w.toLowerCase() === word.toLowerCase() ? "on" : undefined}>{w}</b> {n}
              </bdi>
            </span>
          ))}
        </p>
      ) : (
        entry.total !== undefined && <p className="m">{pn(entry.total, "{n} time in the KJV", "{n} times in the KJV")}</p>
      )}
    </>
  );
}

/** The dictionaries' entries for the word. */
function Dictionaries({ topics, onOpen }: { topics: TopicHit[]; onOpen: (module: string, topic: string) => void }) {
  if (!topics.length) return null;
  return (
    <>
      <p className="label" style={{ marginTop: 14 }}>
        {t(WORDS.dictionaries)}
      </p>
      <div className="card flush">
        {topics.map((t) => (
          <button key={`${t.module}|${t.topic}`} className="row" onClick={() => onOpen(t.module, t.topic)}>
            <span className="grow">
              <bdi>{t.topic}</bdi>{" "}
              <span className="m">
                · <bdi>{t.title}</bdi>
              </span>
            </span>
            <span className="m">›</span>
          </button>
        ))}
      </div>
    </>
  );
}

/** A tapped word or Strong's number: its lexicon entry, with the verse's previous and next words. */
export function WordSheet({
  at,
  tokens,
  index,
  num,
  onIndex,
  guessFrom,
  guessVerse,
  onStudy,
  onWordStudy,
  onClose,
}: {
  /** Opens Word Study: at a number, or an English word to list the Greek and Hebrew words behind it. */
  onWordStudy: (target: string) => void;
  /** In a Bible without Strong's numbers: the Strong's Bible to guess a word's number from. */
  guessFrom?: string;
  /** The same verse in that Bible: a word found there takes its numbers. */
  guessVerse?: Token[];
  at: { book: number; chapter: number; verse: number };
  tokens: Token[];
  /** The token tapped. */
  index: number;
  /** The number tapped, when it was a number rather than its word. */
  num?: string;
  onIndex: (i: number) => void;
  onStudy: () => void;
  onClose: () => void;
}) {
  const h = useHost();
  const tok = tokens[index];
  const words = taggedWords(tokens);
  const at_ = words.indexOf(index);
  const prev = at_ > 0 ? words[at_ - 1] : undefined;
  const next = at_ >= 0 && at_ < words.length - 1 ? words[at_ + 1] : undefined;
  // A number followed from inside an entry ("from G756") replaces the word's own.
  const [follow, setFollow] = useState<string | null>(null);
  // A word with no number of its own: guessed as every device guesses (lexicon.ts), the same verse of
  // the KJV first. undefined while looking.
  const [guess, setGuess] = useState<Guess | undefined>(undefined);
  const own = tok?.strongs ?? [];
  const nums = own.length ? own : (guess?.nums ?? []);
  const shown = follow ?? num ?? nums[0];
  useEffect(() => {
    let live = true;
    const none: Guess = { nums: [], from: "usage" };
    setGuess(own.length || !guessFrom || !tok ? none : undefined);
    if (own.length || !guessFrom || !tok) return;
    guessWord(tok.text, (hw) => api.strongsForWord(guessFrom, hw), { book: at.book, verse: guessVerse }).then((g) => live && setGuess(g));
    return () => {
      live = false;
    };
  }, [index, guessFrom, tok?.text, guessVerse?.length, at.book]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setFollow(null), [index, num]);
  const entry = useEntry(shown, guess === undefined);
  const { head, topics } = useTopics(tok?.text);
  const guessed = !own.length && !follow && !num;
  // Its number is known when it is its own, was tapped or followed, or is the same verse's in the KJV.
  const known = !guessed || guess?.from === "verse";
  const word = (i?: number) => (i === undefined ? "" : tokens[i].text);

  return (
    <>
      <div className="scrim clear" onClick={onClose} />
      <section className="sheet word" aria-label={t("Word")}>
        <div className="grab" onClick={onClose}>
          <span />
        </div>
        <div className="shead">
          <h2 style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            <bdi>“{tok?.text}”</bdi>{" "}
            <span className="m" style={{ fontWeight: 400, fontSize: 14 }}>
              {fmtRefUI(at)}
            </span>
          </h2>
          <button className="done" onClick={onClose}>
            {t("Done")}
          </button>
        </div>
        <div className="wordnav">
          <button
            disabled={prev === undefined}
            onClick={() => prev !== undefined && onIndex(prev)}
            aria-label={t("Previous word: {word}", { word: word(prev) })}
          >
            ‹ <bdi>{word(prev)}</bdi>
          </button>
          <span className="spacer" />
          <button
            disabled={next === undefined}
            onClick={() => next !== undefined && onIndex(next)}
            aria-label={t("Next word: {word}", { word: word(next) })}
          >
            <bdi>{word(next)}</bdi> ›
          </button>
        </div>
        {nums.length > 1 && !follow && (
          <div className="nums">
            {nums.map((n) => (
              <button key={n} className={n === shown ? "on" : undefined} onClick={() => setFollow(n)}>
                {n}
              </button>
            ))}
          </div>
        )}
        <div className="sbody">
          {entry === undefined ? (
            <p className="empty">{t("Opening…")}</p>
          ) : !shown ? (
            <p className="empty">{t("No Greek or Hebrew word found for “{word}”.", { word: bidiIsolate(tok?.text ?? "") })}</p>
          ) : !entry ? (
            <p className="empty">{t("No entry for {num}.", { num: shown })}</p>
          ) : (
            <>
              {guessed && (
                <p className="m" style={{ margin: "0 0 8px" }}>
                  {guess?.from === "verse"
                    ? t("This Bible has no Strong's numbers. “{word}” in this verse of the KJV:", { word: bidiIsolate(tok?.text ?? "") })
                    : t("The Greek and Hebrew words the KJV most often translates “{word}”:", {
                        word: bidiIsolate((tok?.text ?? "").toLowerCase()),
                      })}
                </p>
              )}
              <LexEntry num={shown} entry={entry} word={tok?.text ?? ""} onStrongs={setFollow} />
              {follow && (
                <button className="fold" onClick={() => setFollow(null)}>
                  ‹ {t("Back to {num}", { num: num ?? nums[0] })}
                </button>
              )}
            </>
          )}
          {h && <Dictionaries topics={topics} onOpen={(m, topic) => (onClose(), h.onDictionary(m, topic))} />}
          {/* The desktop's buttons (Search, Word study, Dictionary), and the verse's study pane. */}
          <div className="actions">
            {tok && (
              <button className="primary" onClick={() => onWordStudy(studyTarget(tok.text, entry ? shown : undefined, known))}>
                {t(WORDS.wordStudy)}
              </button>
            )}
            <button className="secondary" onClick={onStudy}>
              {t(WORDS.studyVerse)}
            </button>
          </div>
          {h && tok && (
            <div className="actions more">
              <button className="secondary" onClick={() => (onClose(), h.onSearch(tok.text))}>
                {t(WORDS.search)}
              </button>
              <button className="secondary" onClick={() => (onClose(), h.onLookUp(head))}>
                {t(WORDS.dictionary)}
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

// ---- A word tapped in a commentary, a dictionary entry or a book, as the desktop's look-up does ----

type TextWord = { word: string; context: string };
let tapped: TextWord | null = null;
const tappedWatchers = new Set<() => void>();
const setTapped = (w: TextWord | null) => {
  tapped = w;
  tappedWatchers.forEach((f) => f());
};

/** On a tap in rendered text: the word under it, looked up, unless the tap was on a link, a number or
 *  between words. `context` names where it is: "Easton's Bible Dictionary", a book's chapter. */
export const tapWord = (context: string) => (e: React.MouseEvent) => {
  if (window.getSelection()?.toString()) return;
  const w = wordAtPoint(e.clientX, e.clientY, e.target as HTMLElement);
  if (w) setTapped({ word: w.word, context });
};

/** Mounted once (App.tsx). It shows the sheet for a word tapped in text: the Greek and Hebrew words the
 *  KJV most often translates it with, the dictionaries' entries for it, and Word study, Search and
 *  Dictionary. It also gives both sheets the library and where Dictionary and Search go. */
export function TextWordHost({
  modules,
  onWordStudy,
  onDictionary,
  onLookUp,
  onSearch,
}: {
  modules: Module[];
  /** Opens Word Study: at a number, or an English word to list the Greek and Hebrew words behind it. */
  onWordStudy: (target: string) => void;
  /** Opens a dictionary's entry. */
  onDictionary: (module: string, topic: string) => void;
  /** Opens the dictionary at a word, in whichever dictionary was last open. */
  onLookUp: (word: string) => void;
  onSearch: (word: string) => void;
}) {
  // The newest handlers, without telling the sheets every time App draws.
  const go = useRef({ onDictionary, onLookUp, onSearch });
  useEffect(() => {
    go.current = { onDictionary, onLookUp, onSearch };
  });
  useEffect(() => {
    host = {
      modules,
      onDictionary: (m, t) => go.current.onDictionary(m, t),
      onLookUp: (w) => go.current.onLookUp(w),
      onSearch: (w) => go.current.onSearch(w),
    };
    hostWatchers.forEach((f) => f());
    return () => {
      host = null;
    };
  }, [modules]);
  const w = useSyncExternalStore(
    (f) => {
      tappedWatchers.add(f);
      return () => tappedWatchers.delete(f);
    },
    () => tapped,
  );
  if (!w) return null;
  const close = () => setTapped(null);
  return (
    <TextWordSheet
      key={`${w.word}|${w.context}`}
      {...w}
      strongsBible={studyModules(modules).strongsBible}
      onClose={close}
      onWordStudy={(n) => (close(), onWordStudy(n))}
      onDictionary={(m, t) => (close(), onDictionary(m, t))}
      onLookUp={(s) => (close(), onLookUp(s))}
      onSearch={(s) => (close(), onSearch(s))}
    />
  );
}

function TextWordSheet({
  word,
  context,
  strongsBible,
  onClose,
  onWordStudy,
  onDictionary,
  onLookUp,
  onSearch,
}: TextWord & {
  strongsBible: string | null;
  onClose: () => void;
  onWordStudy: (target: string) => void;
  onDictionary: (module: string, topic: string) => void;
  onLookUp: (word: string) => void;
  onSearch: (word: string) => void;
}) {
  // The numbers the KJV most often translates it from, guessed as every device guesses (lexicon.ts); undefined while looking.
  const [guess, setGuess] = useState<Guess | undefined>(strongsBible ? undefined : { nums: [], from: "usage" });
  // A number chosen from the guesses, or followed from inside an entry.
  const [pick, setPick] = useState<string | null>(null);
  useEffect(() => {
    if (!strongsBible) return;
    let live = true;
    guessWord(word, (h) => api.strongsForWord(strongsBible, h)).then((g) => live && setGuess(g));
    return () => {
      live = false;
    };
  }, [word, strongsBible]);
  const shown = pick ?? guess?.nums[0];
  const entry = useEntry(shown, guess === undefined);
  const { head, topics } = useTopics(word);

  return (
    <>
      <div className="scrim clear" onClick={onClose} />
      <section className="sheet word" aria-label={t("Look up: {word}", { word })}>
        <div className="grab" onClick={onClose}>
          <span />
        </div>
        <div className="shead">
          <h2 style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            <bdi>“{word}”</bdi>{" "}
            <span className="m" style={{ fontWeight: 400, fontSize: 14 }}>
              <bdi>{context}</bdi>
            </span>
          </h2>
          <button className="done" onClick={onClose}>
            {t("Done")}
          </button>
        </div>
        {(guess?.nums.length ?? 0) > 1 && (
          <div className="nums">
            {guess!.nums.map((n) => (
              <button key={n} className={n === shown ? "on" : undefined} onClick={() => setPick(n)}>
                {n}
              </button>
            ))}
          </div>
        )}
        <div className="sbody">
          {entry === undefined ? (
            <p className="empty">{t("Opening…")}</p>
          ) : !shown || !entry ? (
            <p className="empty">{t("No Greek or Hebrew word found for “{word}”.", { word: bidiIsolate(word) })}</p>
          ) : (
            <>
              <p className="m" style={{ margin: "0 0 8px" }}>
                {t("The Greek and Hebrew words the KJV most often translates “{word}”:", { word: bidiIsolate(word.toLowerCase()) })}
              </p>
              <LexEntry num={shown} entry={entry} word={word} onStrongs={setPick} />
            </>
          )}
          <Dictionaries topics={topics} onOpen={onDictionary} />
          {/* The desktop's three: a word that isn't a Bible's looks up the Greek and Hebrew words behind it. */}
          <div className="actions">
            <button className="primary" onClick={() => onWordStudy(studyTarget(word, undefined, false))}>
              {t(WORDS.wordStudy)}
            </button>
            <button className="secondary" onClick={() => onSearch(word)}>
              {t(WORDS.search)}
            </button>
            <button className="secondary" onClick={() => onLookUp(head)}>
              {t(WORDS.dictionary)}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
