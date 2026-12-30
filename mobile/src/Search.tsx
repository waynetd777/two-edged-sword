// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { READ_START } from "../../src/reading";
import { studyModules } from "../../src/study";
import { useEffect, useMemo, useRef, useState } from "react";
import { parseRef, Ref } from "../../src/bible";
import { docSegments, plainText, renderHtml, tokenize } from "../../src/esword";
import {
  commentRef,
  DEFAULT_MODE,
  DEFAULT_WHOLE,
  journalMatches,
  journalSnippet,
  mark,
  matchPara,
  SEARCH_MODES,
  SEARCH_RANGES,
  SEARCH_SCOPES,
  searchDocs,
  searchRange,
  SearchRange,
  SearchScope,
  searchTerms,
  searchTotals,
  STRONGS_EXAMPLE,
  WHOLE_WORDS,
} from "../../src/searching";
import { api, Article, Module, save, saved, scene, SearchMode, SearchResults } from "./api";
import { Icon } from "./icons";
import { useJournal } from "./journal";
import { entryDate, openEntry } from "./JournalEdit";
import { NavButtons } from "./NavButtons";
import { bidiIsolate, modDir, pn, t } from "../../src/i18n";
import { fmtRefUI, sectionName } from "../../src/booknames";

type Scope = SearchScope;

/** A range's name in the interface language: a section's as this language's Bibles head them, as the desktop does. */
const rangeName = (r: SearchRange) => (["Gospels", "Letters", "Prophets", "Wisdom"].includes(r.name) ? sectionName(r.name) : t(r.name));

/** Where something found should open: a verse in Read, with a commentary's notes when it came from one. */
export interface Jump {
  ref?: Ref;
  commentary?: string;
  /** A book to open instead, at the chapter last read in it. */
  book?: string;
  /** The chapter of `book` to open (a devotional's day), and the paragraph in it to bring into view,
   *  numbered as the page numbers them: a search result in a book. */
  chapter?: string;
  para?: number;
  /** A Bible to read, where Read is (KJV History's labels). */
  bible?: string;
  /** Bibles to set side by side in Compare (KJV History's "vs"). */
  compare?: string[];
}

/** The last search, for the rest of the session: switching tabs and back keeps it. */
let last: { q: string; ran: string; res: SearchResults | null; scope: Scope; scroll: number } | null = null;

const plain = (html: string) =>
  tokenize(html)
    .filter((t) => !t.note)
    .map((t) => t.text)
    .join("");

function Choose<T extends string>({
  title,
  options,
  value,
  onPick,
  onClose,
}: {
  title: string;
  options: { id: T; name: string; note?: string }[];
  value: T;
  onPick: (id: T) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="sheet picker" aria-label={title}>
        <div className="grab" onClick={onClose}>
          <span />
        </div>
        <div className="shead">
          <h2 style={{ flex: 1 }}>{title}</h2>
          <button className="done" onClick={onClose}>
            {t("Done")}
          </button>
        </div>
        <div className="sbody">
          <div className="list">
            {options.map((o) => (
              <button key={o.id} className={`row ${o.id === value ? "on" : ""}`} onClick={() => onPick(o.id)}>
                <span className="grow" dir="auto">
                  {o.name}
                </span>
                {o.note && <bdi className="m">{o.note}</bdi>}
                {o.id === value && (
                  <span style={{ color: "var(--accent)", display: "flex" }}>
                    <Icon name="check" size={18} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

/** A way of matching's name for a chip with little room. */
function searchModeShort(mode: SearchMode) {
  return mode === "all" ? t("All words") : mode === "any" ? t("Any word") : t("Phrase");
}

/** The Bible's count, with the Strong's number searched for, saying so when only the first are shown. */
function bibleCount(shown: number, count: number, num: string | null) {
  if (num)
    return count > shown
      ? pn(count, "{n} verse with {num}, first {shown} shown", "{n} verses with {num}, first {shown} shown", { num, shown })
      : pn(count, "{n} verse with {num}", "{n} verses with {num}", { num });
  return count > shown
    ? pn(count, "{n} verse, first {shown} shown", "{n} verses, first {shown} shown", { shown })
    : pn(count, "{n} verse", "{n} verses");
}

/** A dictionary entry found by a search, over the results. */
export function Entry({
  module,
  topic,
  rtl,
  onJump,
  onStrongs,
  onClose,
}: {
  module: string;
  topic: string;
  /** Whether the dictionary is written right to left: its entry keeps its own direction, whatever the interface's. */
  rtl?: boolean;
  onJump: (j: Jump) => void;
  /** A Strong's number tapped in the entry: Word Study opens on it. */
  onStrongs?: (num: string) => void;
  onClose: () => void;
}) {
  const [a, setA] = useState<Article | null | undefined>(undefined);
  useEffect(() => {
    // Only the entry still asked for: one tapped before it is dropped if it answers late.
    let live = true;
    setA(undefined);
    api
      .article("dictionary", module, topic)
      .then((r) => live && setA(r))
      .catch(() => live && setA(null));
    return () => {
      live = false;
    };
  }, [module, topic]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="sheet tall" aria-label={topic}>
        <div className="grab" onClick={onClose}>
          <span />
        </div>
        <div className="shead">
          <h2 dir="auto" style={{ flex: 1, textAlign: "start" }}>
            {topic}
          </h2>
          <button className="done" onClick={onClose}>
            {t("Done")}
          </button>
        </div>
        <div className="sbody">
          {a === undefined ? (
            <p className="empty">{t("Opening…")}</p>
          ) : !a ? (
            <p className="empty">{t("This entry couldn't be read.")}</p>
          ) : (
            <>
              <p className="label">
                <bdi>{a.title}</bdi>
              </p>
              <div className="prose" dir={modDir({ rtl })}>
                {renderHtml(a.html, { onRef: (r) => onJump({ ref: r }), onStrongs })}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function Search({
  modules,
  active,
  onJump,
  onWordStudy,
  query,
}: {
  modules: Module[];
  active: boolean;
  onJump: (j: Jump) => void;
  /** Opens Word Study on a Strong's number tapped in a dictionary entry. */
  onWordStudy: (num: string) => void;
  /** A word to search for now (a word tapped in a commentary, a dictionary or a book). */
  query?: { q: string; n: number } | null;
}) {
  const bibles = modules.filter((m) => m.kind === "bible");
  const [q, setQ] = useState(last?.q ?? "");
  const [ran, setRan] = useState(last?.ran ?? "");
  const [res, setRes] = useState<SearchResults | null>(last?.res ?? null);
  const [scope, setScope] = useState<Scope>(last?.scope ?? "all");
  const [bible, setBible] = useState<string>(() => saved("searchBible", saved("bible", READ_START.bible)));
  const [range, setRange] = useState<string>(() => saved("searchRange", SEARCH_RANGES[0].name));
  const [mode, setMode] = useState<SearchMode>(() => saved("searchMode", DEFAULT_MODE));
  const [whole, setWhole] = useState<boolean>(() => saved("searchWhole", DEFAULT_WHOLE));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [choosing, setChoosing] = useState<"bible" | "range" | "mode" | null>(null);
  const [entry, setEntry] = useState<{ module: string; topic: string } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const runId = useRef(0);

  useEffect(() => save("searchBible", bible), [bible]);
  useEffect(() => save("searchRange", range), [range]);
  useEffect(() => save("searchMode", mode), [mode]);
  useEffect(() => save("searchWhole", whole), [whole]);
  useEffect(() => {
    if (last?.scroll && list.current) list.current.scrollTop = last.scroll;
  }, []);
  // Ready to type when the tab opens, unless there are results to look at.
  useEffect(() => {
    if (active && !ran) input.current?.focus();
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    scene.then((sc) => {
      const t = sc.find((x) => x.startsWith("q="))?.slice(2);
      if (t) {
        setQ(t);
        setTimeout(() => run(t), 300);
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!query) return;
    setQ(query.q);
    run(query.q);
  }, [query?.n]); // eslint-disable-line react-hooks/exhaustive-deps -- each new query once
  useEffect(() => {
    last = { q, ran, res, scope, scroll: list.current?.scrollTop ?? 0 };
  });

  const r = searchRange(range);
  const strongsBible = studyModules(bibles).strongsBible ?? undefined;
  const run = async (text = q) => {
    const t = text.trim();
    if (!t) return;
    input.current?.blur();
    const id = ++runId.current; // only the latest search shows
    setBusy(true);
    setErr(null);
    try {
      const out = await api.search({ text: t, mode, wholeWords: whole, bible, bookFrom: r.from, bookTo: r.to, strongsBible });
      if (id !== runId.current) return;
      setRes(out);
      setRan(t);
      if (list.current) list.current.scrollTop = 0;
    } catch (e) {
      if (id === runId.current) setErr(String(e));
    } finally {
      if (id === runId.current) setBusy(false);
    }
  };
  // A changed option runs the search again.
  useEffect(() => {
    if (ran) run(ran);
  }, [bible, range, mode, whole]); // eslint-disable-line react-hooks/exhaustive-deps

  const asRef = q.trim() ? parseRef(q.trim()) : undefined;
  // A Strong's number isn't in the text, so there's nothing to mark, and the journal isn't looked through.
  const terms = useMemo(() => (res?.strongs ? [] : searchTerms(ran, mode)), [ran, mode, res?.strongs]);
  const entries = useJournal();
  const journalHits = useMemo(
    () => (res?.strongs ? [] : journalMatches(entries, ran, mode, whole)),
    [entries, ran, mode, whole, res?.strongs],
  );
  const docs = useMemo(() => searchDocs(res), [res]);
  const totals = searchTotals(res, journalHits.length);
  /** Whether a part's results are shown: under Everything only when it has some. */
  const show = (s: Exclude<Scope, "all">) => scope === s || (scope === "all" && totals[s] > 0);
  /** A book's result opens its chapter at the first paragraph with the words in it, as the desktop's does. */
  const openBook = async (module: string, doc: "reference" | "devotional", title: string) => {
    let para: number | undefined;
    try {
      const html =
        doc === "devotional" ? await api.devotion(module, title) : ((await api.article("reference", module, title))?.html ?? null);
      const i = html ? matchPara(docSegments(html).map(plainText), terms, whole) : -1;
      if (i >= 0) para = i + 1;
    } catch {
      // The chapter still opens, at its top.
    }
    onJump({ book: module, chapter: title, para });
  };
  const bmod = bibles.find((b) => b.id === bible);

  return (
    <>
      <header className="topbar" style={{ flexDirection: "column", alignItems: "stretch", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <NavButtons />
          <label className="filter search" style={{ flex: 1 }}>
            <Icon name="search" size={16} />
            <input
              ref={input}
              type="search"
              enterKeyHint="search"
              placeholder={t("Search, or type a reference like rom 8 28")}
              aria-label={t("Search, or type a reference")}
              dir={q ? "auto" : undefined}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                if (asRef && !/\s(and|or)\s/i.test(q)) onJump({ ref: asRef });
                else run();
              }}
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            {q && (
              <button className="clear" aria-label={t("Clear")} onClick={() => (setQ(""), input.current?.focus())}>
                ✕
              </button>
            )}
          </label>
        </div>
        <div className="chips">
          <button className="chip on" onClick={() => setChoosing("bible")}>
            <bdi>{bmod?.abbrev || bible.toUpperCase()}</bdi> <Icon name="down" size={12} />
          </button>
          <button className="chip" onClick={() => setChoosing("range")}>
            {rangeName(r)} <Icon name="down" size={12} />
          </button>
          <button className="chip" onClick={() => setChoosing("mode")}>
            {searchModeShort(mode)} <Icon name="down" size={12} />
          </button>
          <button className={`chip ${whole ? "on" : ""}`} aria-pressed={whole} onClick={() => setWhole(!whole)}>
            {t(WHOLE_WORDS)}
          </button>
        </div>
      </header>

      <div className="results" ref={list}>
        {asRef && q.trim() !== ran && (
          <div className="list" style={{ marginBottom: 12 }}>
            <button className="row" onClick={() => onJump({ ref: asRef })}>
              <span className="grow">{t("Go to {ref}", { ref: fmtRefUI(asRef) })}</span>
              <span className="m">›</span>
            </button>
          </div>
        )}
        {busy && <p className="empty">{t("Searching…")}</p>}
        {err && <p className="empty">{t("The search failed: {error}", { error: err })}</p>}
        {!busy && !res && !asRef && (
          <p className="empty" style={{ textAlign: "center", marginTop: 40 }}>
            {t("Search the Bible, every commentary, dictionary and book in your library, and your journal.")}
            <br />
            {t("Words, a phrase, or a Strong's number like {num}.", { num: STRONGS_EXAMPLE })}
          </p>
        )}
        {res && !busy && (
          <>
            <div className="chips" role="tablist" aria-label={t("Look in")} style={{ margin: "0 0 14px" }}>
              {SEARCH_SCOPES.map((x) => (
                <button
                  key={x.id}
                  role="tab"
                  aria-selected={scope === x.id}
                  className={`chip ${scope === x.id ? "on" : ""}`}
                  onClick={() => {
                    setScope(x.id);
                    if (list.current) list.current.scrollTop = 0;
                  }}
                >
                  {t(x.name)} {totals[x.id].toLocaleString()}
                </button>
              ))}
            </div>
            {scope === "all" && (
              <p className="label">{pn(totals.all, "{n} result for “{q}”", "{n} results for “{q}”", { q: bidiIsolate(ran) })}</p>
            )}

            {show("bible") && (
              <div className="found">
                {res.bible.count ? (
                  <>
                    <p className="label">
                      {bibleCount(res.bible.hits.length, res.bible.count, res.strongs ? ran.toUpperCase() : null)} ·{" "}
                      <bdi>{res.bible.abbrev || res.bible.title}</bdi>
                    </p>
                    <div className="hits">
                      {res.bible.hits.map((h) => (
                        <button key={`${h.book}.${h.chapter}.${h.verse}`} className="hit" onClick={() => onJump({ ref: h })}>
                          <span className="ref">{fmtRefUI(h)}</span>
                          <span className="txt" dir={modDir(bmod)}>
                            {mark(plain(h.text), terms, whole)}
                          </span>
                        </button>
                      ))}
                    </div>
                    {res.bible.count > res.bible.hits.length && (
                      <p className="more">
                        {t("First {shown} of {total} shown. Narrow the range to see others.", {
                          shown: res.bible.hits.length,
                          total: res.bible.count,
                        })}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="empty">{t("No verses in the {bible}.", { bible: bidiIsolate(bmod?.title ?? bible) })}</p>
                )}
              </div>
            )}

            {show("commentary") &&
              (res.commentaries.length ? (
                res.commentaries.map((m) => (
                  <div key={m.module} className="found">
                    <p className="label">
                      <bdi>{m.title}</bdi> · {m.count}
                    </p>
                    <div className="hits">
                      {m.hits.map((h, i) => {
                        const ref = commentRef(h);
                        return (
                          <button
                            key={i}
                            className="hit"
                            onClick={() =>
                              onJump({ ref: { book: ref.book, chapter: ref.chapter, verse: ref.verse || 1 }, commentary: m.module })
                            }
                          >
                            <span className="ref">{fmtRefUI(ref)}</span>
                            <span className="txt small" dir="auto">
                              {mark(h.snippet, terms, whole)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {m.count > m.hits.length && (
                      <p className="more">
                        {t("First {shown} of {total} shown. Narrow the range to see others.", { shown: m.hits.length, total: m.count })}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <p className="empty">{t("No commentary mentions it.")}</p>
              ))}

            {show("dictionary") &&
              (res.dictionaries.length ? (
                res.dictionaries.map((m) => (
                  <div key={m.module} className="found">
                    <p className="label">
                      <bdi>{m.title}</bdi> · {m.count}
                    </p>
                    <div className="list">
                      {m.hits.map((t) => (
                        <button key={t} className="row" onClick={() => setEntry({ module: m.module, topic: t })}>
                          <span className="grow" dir="auto">
                            {mark(t, terms, whole)}
                          </span>
                          <span className="m">›</span>
                        </button>
                      ))}
                    </div>
                    {m.count > m.hits.length && <p className="more">{t("+{n} more", { n: m.count - m.hits.length })}</p>}
                  </div>
                ))
              ) : (
                <p className="empty">{t("No dictionary entry has it.")}</p>
              ))}

            {show("book") &&
              (docs.length ? (
                docs.map((m) => (
                  <div key={m.module} className="found">
                    <p className="label">
                      <bdi>{m.title}</bdi> · {m.count}
                    </p>
                    <div className="hits">
                      {m.hits.map((h, i) => (
                        <button key={i} className="hit" onClick={() => openBook(m.module, m.doc, h.title)}>
                          <span className="ref" dir="auto">
                            {h.title}
                          </span>
                          <span className="txt small" dir="auto">
                            {mark(h.snippet, terms, whole)}
                          </span>
                        </button>
                      ))}
                    </div>
                    {m.count > m.hits.length && (
                      <p className="more">{t("First {shown} of {total} shown.", { shown: m.hits.length, total: m.count })}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="empty">{t("No book has it.")}</p>
              ))}

            {show("journal") &&
              (journalHits.length ? (
                <div className="found">
                  {scope === "all" && (
                    <p className="label">
                      {t("Journal")} · {journalHits.length}
                    </p>
                  )}
                  <div className="hits">
                    {journalHits.map((e) => (
                      <button key={e.id} className="hit" onClick={() => openEntry(e.id)}>
                        <span className="ref">{entryDate(e.created)}</span>
                        <span className="txt small" dir="auto">
                          <b>{e.title}.</b> {mark(journalSnippet(e.body), terms, whole)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="empty">
                  {res.strongs ? t("The journal isn't searched for a Strong's number.") : t("No journal entry has it.")}
                </p>
              ))}
          </>
        )}
      </div>

      {choosing === "bible" && (
        <Choose
          title={t("Bible")}
          options={bibles.map((b) => ({ id: b.id, name: b.title, note: b.abbrev }))}
          value={bible}
          onPick={(id) => (setBible(id), setChoosing(null))}
          onClose={() => setChoosing(null)}
        />
      )}
      {choosing === "range" && (
        <Choose
          title={t("Range")}
          options={SEARCH_RANGES.map((x) => ({ id: x.name, name: rangeName(x) }))}
          value={r.name}
          onPick={(id) => (setRange(id), setChoosing(null))}
          onClose={() => setChoosing(null)}
        />
      )}
      {choosing === "mode" && (
        <Choose
          title={t("Match")}
          options={SEARCH_MODES.map((m) => ({ id: m.id, name: t(m.name) }))}
          value={mode}
          onPick={(id) => (setMode(id), setChoosing(null))}
          onClose={() => setChoosing(null)}
        />
      )}
      {entry && (
        <Entry
          module={entry.module}
          topic={entry.topic}
          rtl={modules.find((m) => m.id === entry.module)?.rtl}
          onJump={(j) => (setEntry(null), onJump(j))}
          onStrongs={(n) => (setEntry(null), onWordStudy(n))}
          onClose={() => setEntry(null)}
        />
      )}
    </>
  );
}
