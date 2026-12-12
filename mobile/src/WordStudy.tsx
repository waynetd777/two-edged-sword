// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { useEffect, useMemo, useRef, useState } from "react";
import { book, fmtRef, Ref, SHORT } from "../../src/bible";
import { renderHtml, tokenize } from "../../src/esword";
import { Lex, lexEntry, loadLex, OtherEntry, otherEntries, relatedEntries, relatedGloss, renderingTopics } from "../../src/lexicon";
import { DICTIONARY_ORDER, studyModules } from "../../src/study";
import { carries, isStrongsNum, lexiconPreview, lookupWords, WORD_DEFAULT, WORD_LIMITS, WORDS } from "../../src/words";
import { api, Module, TopicHit, TranslitHit, VerseHit, WordNumber } from "./api";
import { tell } from "./clip";
import { Icon } from "./icons";
import { NavButtons } from "./NavButtons";
import type { Jump } from "./Search";
import { Entry } from "./Search";
import { SayButton } from "./WordSheet";

type Named = WordNumber & { word?: string; translit?: string };
type Related = Omit<Lex, "renderings">;

/** A Strong's number's study: its entry, how the KJV renders it, where it's used, and what the library has
 *  on it, as the desktop's Word Study; or, for an English word, the Greek and Hebrew words it translates. */
export function WordStudy({
  modules,
  target,
  onTarget,
  onJump,
  onDictionary,
}: {
  /** Looks a word up in the dictionaries. */
  onDictionary: (word: string) => void;
  modules: Module[];
  /** A Strong's number ("G26"), or an English word or transliteration to look up. */
  target: string;
  onTarget: (t: string) => void;
  onJump: (j: Jump) => void;
}) {
  const isNum = isStrongsNum(target);
  // The Strong's Bible, lexicon and concordance, chosen as the desktop chooses them (study.ts).
  const { strongsBible: sb, lexicon, concordance } = useMemo(() => studyModules(modules), [modules]);
  const [num, setNum] = useState(isNum ? target.toUpperCase() : WORD_DEFAULT);
  const [q, setQ] = useState(target);
  const [lookup, setLookup] = useState<{ q: string; words: Named[]; translit: TranslitHit[] } | null>(null);
  const [finding, setFinding] = useState(false);
  const [e, setE] = useState<Lex | null | undefined>(undefined);
  const [dist, setDist] = useState<[number, number][]>([]);
  const [onlyBook, setOnlyBook] = useState<number | null>(null);
  const [verses, setVerses] = useState<VerseHit[] | null>(null);
  const [others, setOthers] = useState<OtherEntry[]>([]);
  const [related, setRelated] = useState<Related[]>([]);
  const [topics, setTopics] = useState<TopicHit[]>([]);
  const [entry, setEntry] = useState<{ module: string; topic: string } | null>(null);
  const [allBooks, setAllBooks] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  // A number shows its study; a word is looked up.
  useEffect(() => {
    setQ(target);
    if (isNum) {
      setNum(target.toUpperCase());
      setLookup(null);
      setOnlyBook(null);
      setAllBooks(false);
      scroller.current?.scrollTo(0, 0);
    } else if (target.trim()) lookUp(target);
  }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  const seq = useRef(0);
  const lookUp = async (t: string) => {
    const n = ++seq.current;
    setFinding(true);
    try {
      const [words, translit] = await Promise.all([sb ? api.strongsForWord(sb, t) : [], lexicon ? api.translitSearch(lexicon, t) : []]);
      const named = await Promise.all(
        lookupWords(words).map(async (w) => {
          const p = lexicon ? await lexEntry(lexicon, w.num) : null;
          return { ...w, word: p?.word, translit: p?.translit };
        }),
      );
      if (n !== seq.current) return;
      setLookup({ q: t, words: named, translit: translit.filter((x) => !named.some((w) => w.num === x.num)) });
    } catch (err) {
      // Said in the middle of the screen (App.tsx), as the desktop says it in a toast.
      if (n === seq.current) tell(WORDS.failed(err), false);
    } finally {
      if (n === seq.current) setFinding(false);
    }
  };

  useEffect(() => {
    let live = true;
    setE(undefined);
    setDist([]);
    setRelated([]);
    loadLex(lexicon, concordance, num).then(async (l) => {
      if (!live) return;
      setE(l);
      if (!l || !lexicon) return;
      const rel = await relatedEntries(lexicon, l);
      if (live) setRelated(rel);
    });
    if (sb)
      api
        .strongsByBook(sb, num)
        .then((d) => live && setDist(d))
        .catch(() => {});
    // The number's entries in the other lexicons (Abbott-Smith, …).
    otherEntries(modules, [lexicon, concordance], num).then((r) => live && setOthers(r));
    return () => {
      live = false;
    };
  }, [num, lexicon, concordance, sb, modules.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sb) return;
    let live = true;
    setVerses(null);
    api
      .strongsVerses(sb, num, onlyBook, WORD_LIMITS.verses)
      .then((v) => live && setVerses(v))
      .catch(() => live && setVerses([]));
    return () => {
      live = false;
    };
  }, [num, onlyBook, sb]);

  // Dictionary articles for the English words the KJV uses for it, in the desktop's dictionary order.
  const renderings = e?.renderings ?? [];
  useEffect(() => {
    let live = true;
    renderingTopics(renderings, api.findTopics, DICTIONARY_ORDER).then((t) => live && setTopics(t));
    return () => {
      live = false;
    };
  }, [renderings.map((r) => r[0]).join("|")]); // eslint-disable-line react-hooks/exhaustive-deps

  const verseTotal = dist.reduce((n, d) => n + d[1], 0);
  const kjvTotal = renderings.reduce((n, r) => n + r[1], 0) || e?.total;
  const topBooks = useMemo(() => [...dist].sort((a, b) => b[1] - a[1]), [dist]);
  const max = Math.max(1, ...dist.map((d) => d[1]));
  const showing = isNum ? null : lookup;

  return (
    <>
      <header className="topbar">
        <NavButtons />
        <label className="filter search" style={{ flex: 1, margin: 0 }}>
          <Icon name="search" size={16} />
          <input
            type="search"
            enterKeyHint="search"
            aria-label="A Strong's number, or an English or Greek word"
            placeholder={`${WORD_DEFAULT}, love, or agape`}
            value={q}
            onChange={(ev) => setQ(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key !== "Enter" || !q.trim()) return;
              (ev.target as HTMLInputElement).blur();
              onTarget(isStrongsNum(q) ? q.trim().toUpperCase() : q.trim());
            }}
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
          />
        </label>
      </header>

      <div className="results" ref={scroller}>
        {showing ? (
          finding ? (
            <p className="empty">{WORDS.lookingUp(showing.q)}</p>
          ) : (
            <>
              <div className="list" style={{ marginBottom: 14 }}>
                <button className="row" onClick={() => onDictionary(showing.q)}>
                  <Icon name="book" size={20} />
                  <span className="grow">Look up “{showing.q}” in the dictionaries</span>
                  <span className="m">›</span>
                </button>
              </div>
              {showing.words.length > 0 && (
                <>
                  <p className="label">
                    {WORDS.translated(
                      showing.q,
                      showing.words.reduce((n, w) => n + w.count, 0),
                    )}
                  </p>
                  <div className="list">
                    {showing.words.map((w) => (
                      <button key={w.num} className="row" onClick={() => onTarget(w.num)}>
                        <span className="orig small">{w.word}</span>
                        <span className="grow">
                          {w.translit} <b className="count">{w.count}</b>{" "}
                          <span className="m">
                            {w.forms
                              .slice(0, WORD_LIMITS.lookupForms)
                              .map(([f, n]) => `${f} ${n}`)
                              .join(" · ")}
                          </span>
                        </span>
                        <span className="m">{w.num}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
              {!showing.words.length && !showing.translit.length && <p className="empty">{WORDS.noMatch(showing.q)}</p>}
              {showing.translit.length > 0 && (
                <>
                  <p className="label" style={{ marginTop: 16 }}>
                    {WORDS.soundsLike(showing.q)}
                  </p>
                  <div className="list">
                    {showing.translit.map((w) => (
                      <button key={w.num} className="row" onClick={() => onTarget(w.num)}>
                        <span className="orig small">{w.word}</span>
                        <span className="grow">{w.translit}</span>
                        <span className="m">{w.num}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )
        ) : !lexicon ? (
          <p className="empty">{WORDS.needsLexicon}</p>
        ) : e === undefined ? (
          <p className="empty">Opening {num}…</p>
        ) : !e ? (
          <p className="empty">{WORDS.noEntry(num)}</p>
        ) : (
          <div className="study">
            <div className="head">
              <span className="orig big" lang={num.startsWith("H") ? "he" : "el"}>
                {e.word}
              </span>
              <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <i className="translit">{e.translit}</i>
                <span className="m">{e.pron}</span>
              </span>
              <SayButton word={e.word} num={num} pron={e.pron} />
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
              <span className="tag">{num.startsWith("H") ? "Hebrew" : "Greek"}</span>
              <span className="tag">Strong's {num}</span>
            </div>

            <div className="card">
              <div className="prose">
                {renderHtml(e.rest, { inlineNums: true, onStrongs: (n) => onTarget(n), onRef: (r) => onJump({ ref: r }) })}
              </div>
              {(kjvTotal || verseTotal > 0) && (
                <div className="counts">
                  {kjvTotal ? (
                    <span>
                      <b>{kjvTotal}</b> times
                    </span>
                  ) : null}
                  {verseTotal > 0 && (
                    <span>
                      <b>{verseTotal}</b> verses
                    </span>
                  )}
                </div>
              )}
              {renderings.length > 0 && (
                <p className="m" style={{ margin: "6px 0 0" }}>
                  {renderings
                    .slice(0, WORD_LIMITS.studyRenderings)
                    .map(([w, n]) => `${w} ${n}`)
                    .join(" · ")}
                </p>
              )}
            </div>

            {others.map((o) => (
              <OtherLexicon key={o.id} l={o} onStrongs={onTarget} onRef={(r) => onJump({ ref: r })} />
            ))}

            {topBooks.length > 0 && (
              <div className="card">
                <p className="label">Most verses, by book</p>
                <div className="bars">
                  {(allBooks ? topBooks : topBooks.slice(0, 5)).map(([b, n]) => (
                    <button key={b} className={onlyBook === b ? "on" : undefined} onClick={() => setOnlyBook(onlyBook === b ? null : b)}>
                      <span className="bk">{SHORT[b - 1] ?? book(b).abbr}</span>
                      <span className="bar">
                        <span style={{ width: `${(n / max) * 100}%` }} />
                      </span>
                      <span className="n">{n}</span>
                    </button>
                  ))}
                </div>
                {topBooks.length > 5 && (
                  <button className="link" style={{ marginTop: 8, fontSize: 13 }} onClick={() => setAllBooks(!allBooks)}>
                    {allBooks ? "Fewer books" : `All ${topBooks.length} books`}
                  </button>
                )}
              </div>
            )}

            {related.length > 0 && (
              <div className="card flush">
                <p className="label" style={{ padding: "12px 14px 4px", margin: 0 }}>
                  {WORDS.related}
                </p>
                {related.map((r) => (
                  <button key={r.num} className="row related" onClick={() => onTarget(r.num)}>
                    <span className="grow">
                      <span className="orig small" lang={r.num.startsWith("H") ? "he" : "el"}>
                        {r.word}
                      </span>{" "}
                      <i className="translit">{r.translit}</i>
                      {/* Two lines of the definition, as on the desktop. */}
                      <span className="gloss">{relatedGloss(r.rest)}</span>
                    </span>
                    <span className="m">{r.num}</span>
                  </button>
                ))}
              </div>
            )}

            {topics.length > 0 && (
              <div className="card flush">
                <p className="label" style={{ padding: "12px 14px 4px", margin: 0 }}>
                  {WORDS.library}
                </p>
                {topics.map((t) => (
                  <button key={`${t.module}/${t.topic}`} className="row" onClick={() => setEntry({ module: t.module, topic: t.topic })}>
                    <span className="grow">{t.topic}</span>
                    <span className="m">{t.title}</span>
                  </button>
                ))}
              </div>
            )}

            <p className="label" style={{ marginTop: 18 }}>
              {onlyBook ? `${book(onlyBook).name}: ` : ""}
              {verses === null
                ? "Verses…"
                : `${verses.length}${verses.length >= WORD_LIMITS.verses ? "+" : ""} ${verses.length === 1 ? "verse" : "verses"} with ${num}`}
              {onlyBook && (
                <button className="link" style={{ marginLeft: 8 }} onClick={() => setOnlyBook(null)}>
                  All books
                </button>
              )}
            </p>
            <div className="hits">
              {verses?.map((v) => (
                <button key={`${v.book}.${v.chapter}.${v.verse}`} className="hit" onClick={() => onJump({ ref: v })}>
                  <span className="ref">{fmtRef(v)}</span>
                  <span className="txt">
                    {tokenize(v.text)
                      .filter((t) => !t.note)
                      .map((t, i) => (carries(t, num) ? <mark key={i}>{t.text}</mark> : <span key={i}>{t.text}</span>))}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {entry && (
        <Entry module={entry.module} topic={entry.topic} onJump={(j) => (setEntry(null), onJump(j))} onClose={() => setEntry(null)} />
      )}
    </>
  );
}

/** Another lexicon's entry: a long one shows its opening until opened, cut where the desktop cuts it (words.ts). */
function OtherLexicon({ l, onStrongs, onRef }: { l: OtherEntry; onStrongs: (n: string) => void; onRef: (r: Ref) => void }) {
  const [open, setOpen] = useState(false);
  const { long, preview } = useMemo(() => lexiconPreview(l.html), [l.html]);
  return (
    <div className="card">
      <p className="label">{l.title}</p>
      <div className={`prose ${long && !open ? "fade" : ""}`}>
        {renderHtml(open ? l.html : preview, { inlineNums: true, onStrongs, onRef })}
      </div>
      {long && (
        <button className="link" style={{ marginTop: 6, fontSize: 13 }} onClick={() => setOpen(!open)}>
          {open ? WORDS.showLess : WORDS.showAll}
        </button>
      )}
    </div>
  );
}
