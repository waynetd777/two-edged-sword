// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { api, Article, JournalEntry } from "./api";
import { docSegments, plainText, renderHtml, titleSkip, wordRangeAt } from "./esword";
import { ImageViewer } from "./ImageViewer";
import { imagePlaces, Place, PlacePopover } from "./MapPlaces";
import { SongsButton } from "./ChapterSongs";
import { Icon } from "./icons";
import { pn, t } from "./i18n";
import { useListenKey, usePlayer } from "./speech";
import { AskPanel, withheld } from "./Ask";
import { HighlightsButton, TextSizeButton, textToken, WordPick } from "./Read";
import { FocusHints, useCopySelection } from "./ReaderTools";
import { PassageToolbar } from "./PassageToolbar";
import { chapterNotes, copyOf, hlKeys, listenFrom, notedParas as notedParasIn, noteOf, type ParaPassage } from "./passage";
import { docHlKey, docLabel, parseDocLabel } from "./docref";
import { WordLookup } from "./WordLookup";
import { SearchField, Topbar } from "./Shell";
import { HlColor, hlName, useApp } from "./state";
import { AboutTab, DictionaryTab, useRefPreview } from "./StudyPane";
import { followWord } from "./dom";
import { ClearButton, copyText, Popover, scrollToThird, SearchList, SideNav, wordAt, wordHover } from "./ui";
import { dayTitle, today as readingDay } from "./plans";
import { useAssistant } from "./assistant";
import { shortcut } from "./keys";
import { fmtRefUI } from "./booknames";

/** What a devotional's days and a book's chapters are called in a sentence; translated when shown. */
const unitName = (u: string) => (u === "reading" ? t("reading") : t("chapter"));

/**
 * A reference book or a devotional in the reading column: its chapters (a devotional's days) down
 * the side, the text in the reading font.
 */
export function DocReader({ focus, setFocus, openPalette }: { focus: boolean; setFocus: (f: boolean) => void; openPalette: () => void }) {
  const app = useApp();
  const [bookMenu, setBookMenu] = useState<DOMRect | null>(null);
  const canAsk = useAssistant().available;
  // The study pane: notes on the chapter, the dictionaries, and Ask (when an assistant is installed).
  const pane = app.settings.studyPane;
  const tab = app.settings.docTab === "ask" && !canAsk ? "notes" : app.settings.docTab;
  const setTab = (t: typeof tab) => {
    app.set({ docTab: t, ...(app.settings.studyPane ? {} : { studyPane: true }) });
  };
  const doc = app.doc!;
  const kind = doc.kind ?? "reference";
  const devo = kind === "devotional";
  const unit = devo ? "reading" : "chapter";
  const books = (app.lib?.modules ?? []).filter((m) => m.kind === kind);
  const mod = books.find((m) => m.id === doc.module);
  const [loaded, setLoaded] = useState<{ module: string; titles: string[] }>({ module: "", titles: [] });
  const titles = useMemo(() => (loaded.module === doc.module ? loaded.titles : []), [loaded, doc.module]);
  const i = titles.indexOf(doc.title);
  // The chapter as last fetched, with which one it is: until the one open arrives, nothing is shown
  // (nor read aloud, nor scrolled to) from the one before. `art` null once it has come: not found, or `err`.
  const artKey = `${doc.module}\n${doc.title}`;
  const [got, setGot] = useState<{ key: string; art: Article | null; err?: string }>({ key: "", art: null });
  const art = got.key === artKey ? got.art : null;
  const artLoading = !!doc.title && got.key !== artKey;
  const [filter, setFilter] = useState("");
  const scroller = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const { onRefHover, preview, hide } = useRefPreview(app.settings.bible);
  const player = usePlayer();
  const [image, setImage] = useState<string | null>(null);
  const segs = useMemo(() => (art ? docSegments(art.html) : []), [art]);
  // The title paragraph left out, if there is one (esword.tsx titleSkip, as the phone does).
  const skip = useMemo(() => titleSkip(segs, doc.title), [segs, doc.title]);
  const images = useMemo(() => segs.flatMap((h) => Array.from(h.matchAll(/<img[^>]+src="(data:image\/[^"]+)"/gi), (m) => m[1])), [segs]);
  // A map's places (its dots): the one clicked, and each picture's for the full-screen viewer.
  const [place, setPlace] = useState<{ place: Place; rect: DOMRect } | null>(null);
  useEffect(() => setPlace(null), [doc.module, doc.title]);
  const places = useMemo(
    () =>
      segs.flatMap((h) =>
        Array.from(new DOMParser().parseFromString(h, "text/html").querySelectorAll("img"))
          .filter((im) => (im.getAttribute("src") || "").startsWith("data:image/"))
          .map(imagePlaces),
      ),
    [segs],
  );
  // The paragraphs are rendered once per chapter, not on every word read aloud; their links call
  // the handlers of the latest render.
  const handlers = useRef({ app, hide, onRefHover });
  useLayoutEffect(() => {
    handlers.current = { app, hide, onRefHover };
  });
  const openRef = (r: { book: number; chapter: number; verse?: number; to?: number }) => {
    hide();
    setPlace(null);
    app.open({ book: r.book, chapter: r.chapter, verse: r.verse, to: r.to }, "read");
  };
  const rendered = useMemo(
    () =>
      segs.map((h) =>
        renderHtml(h, {
          onRef: (r) => {
            handlers.current.hide();
            handlers.current.app.open({ book: r.book, chapter: r.chapter, verse: r.verse, to: r.to }, "read");
          },
          onRefHover: (r, el) => handlers.current.onRefHover(r, el),
          onStrongs: (n) => handlers.current.app.studyWord(n),
          onImage: setImage,
          onPlace: (p, rect) => setPlace({ place: p, rect }),
        }),
      ),
    [segs],
  );
  const ps = player.state;
  const reading = ps.on && ps.doc?.module === doc.module && ps.doc.title === doc.title;
  const listen = (from = 0) => player.playDoc(doc.module, doc.title, segs, from, kind);
  useListenKey(() => {
    if (segs.length) listen();
  });

  // Ask: the chapter (or the part around the paragraph asked about) goes with the question; the
  // rest of the book is exported once so the model can search it rather than carry it.
  const [asking, setAsking] = useState<number | null>(null);
  // A word clicked in the text, looked up as a Bible word is; and a question it seeds for Ask.
  const [word, setWord] = useState<WordPick | null>(null);
  const [askSeed, setAskSeed] = useState<string | null>(null);
  useEffect(() => {
    setAsking(null);
    setWord(null);
  }, [doc.module, doc.title]);
  const exported = useRef<{ module: string; p: Promise<{ dir: string; files: string[] }> } | null>(null);
  const exportBook = () => {
    if (exported.current?.module !== doc.module) {
      const p = api.docExport(doc.module, kind);
      p.catch(() => {
        exported.current = null;
      });
      exported.current = { module: doc.module, p };
    }
    return exported.current.p;
  };
  const askContext = async () => {
    const { files } = await exportBook().catch(() => ({ files: [] as string[] }));
    const file = files[i];
    // Charts named as in the exported files, so the model can open the one it is asked about.
    let img = 0;
    const nn = String(i + 1).padStart(2, "0");
    const paras = segs.map((h) => plainText(h.replace(/<img[^>]*>/gi, () => ` [Chart: ${nn}-img${++img}.png] `)));
    const words = (k: number) => paras[k].split(/\s+/).length;
    // About 6,000 words of the chapter: all of it when it fits, else a window around the paragraph asked about.
    let from = 0,
      to = paras.length - 1;
    if (paras.reduce((n, _, k) => n + words(k), 0) > 6000) {
      const at = asking ?? 0;
      from = at;
      to = at;
      let n = words(at);
      while (n < 6000 && (from > 0 || to < paras.length - 1)) {
        if (to < paras.length - 1) n += words(++to);
        if (from > 0 && n < 6000) n += words(--from);
      }
    }
    const part =
      from === 0 && to === paras.length - 1
        ? `the whole ${unit}`
        : `paragraphs ${from + 1} to ${to + 1} of ${paras.length}; the rest is in the file`;
    const where = devo
      ? `the devotional "${mod?.title ?? doc.module}", the reading for ${doc.title}`
      : `"${mod?.title ?? doc.module}", chapter "${doc.title}"`;
    const lines = [`The reader has open ${where}${file ? ` (file "${file}")` : ""}. Here is ${part}, numbered by paragraph:`];
    for (let k = from; k <= to; k++) lines.push(`[${k + 1}] ${paras[k]}`);
    if (asking !== null) lines.push(`\nThe question is about paragraph ${asking + 1}:\n${paras[asking]}`);
    return lines.join("\n");
  };
  const suggestions = docSuggestions({
    devo,
    para: asking !== null ? (segs[asking] ?? "") : null,
    charts: images.length,
    refs: segs.reduce((n, h) => n + (h.match(/<ref>/gi)?.length ?? 0), 0),
    multi: titles.length > 1,
    first: i <= 0,
  });
  const marked = (k: number) =>
    app.bookmarks.some((b) => b.doc?.module === doc.module && b.doc.title === doc.title && b.doc.para === k + 1);
  const askAbout = (k: number) => {
    setAsking(k);
    setTab("ask");
  };

  // Paragraphs select like verses: a click (not on a word, a link or an image) selects one,
  // ⇧-click a run; the toolbar above offers highlight, bookmark, note, listen, ask and copy.
  const [sel, setSel] = useState<{ from: number; to: number } | null>(null);
  useEffect(() => setSel(null), [doc.module, doc.title]);
  const bookTitle = mod?.title ?? doc.module;
  // The paragraphs chosen, as passage.ts acts on them (the same on the phone, and for verses).
  const passage: ParaPassage | null = sel
    ? { kind: "para", module: doc.module, book: bookTitle, chapter: doc.title, docKind: kind, from: sel.from, to: sel.to }
    : null;
  const selTexts = () => (sel ? segs.slice(sel.from - 1, sel.to).map((h) => plainText(h)) : []);
  const clickPara = (n: number, shift: boolean) => {
    if (shift && sel) setSel({ from: Math.min(sel.from, n), to: Math.max(sel.to, n) });
    else if (sel && sel.from === n && sel.to === n) setSel(null);
    else setSel({ from: n, to: n });
  };
  const hlOf = (n: number) => app.highlights[docHlKey(doc.module, doc.title, n)];
  const setHl = (c: HlColor | null) => {
    if (passage) app.setHighlight(hlKeys(passage), c);
  };
  const curHl = sel && hlOf(sel.from) ? hlName(hlOf(sel.from)) : undefined;
  const copySel = () => {
    const texts = selTexts();
    if (!texts.join("") || !passage) return;
    const c = copyOf(passage, texts);
    copyText(c.text, c.said, app.toast);
  };
  // ⌘C copies the selected paragraphs, unless text is selected with the mouse or a field has focus.
  useCopySelection(() => (passage ? { text: copyOf(passage, selTexts()).text, label: t("Copied") } : null), app.toast);
  const noteOnSel = () => {
    if (passage) app.startEntry(noteOf(passage, selTexts()));
  };
  const selMarked = !!sel && marked(sel.from - 1);
  // The whole chapter bookmarked, as the phone does it: a bookmark on paragraph 0 (sync.ts markKey).
  const chapterMarked = marked(-1);
  const chapterMark = (
    <button
      type="button"
      className={`ibtn ${chapterMarked ? "on" : ""}`}
      title={chapterMarked ? `Remove the bookmark on this ${unit}` : `Bookmark this ${unit}`}
      aria-pressed={chapterMarked}
      onClick={() => app.toggleDocBookmark({ module: doc.module, title: doc.title, kind, para: 0 })}
    >
      <Icon
        name="bookmark"
        style={{ fill: chapterMarked ? "var(--accent)" : "none", color: chapterMarked ? "var(--accent)" : undefined }}
      />
    </button>
  );
  const toolbar = sel && passage && (
    <PassageToolbar
      p={passage}
      current={curHl}
      onHighlight={setHl}
      bookmarked={selMarked}
      does={{
        highlight: () => {}, // the colours, drawn by the toolbar itself
        bookmark: () => app.toggleDocBookmark({ module: doc.module, title: doc.title, kind, para: sel.from }),
        note: noteOnSel,
        compare: null, // the Bible's translations: not for a book
        listen: () => listen(listenFrom(passage) - 1), // its index in segs
        // Hidden with no assistant installed (assistant.ts).
        ask: canAsk ? () => askAbout(sel.from - 1) : null,
        copy: copySel,
      }}
    />
  );

  // Journal entries linked to this chapter (any of its paragraphs), for the Notes tab.
  const notes = useMemo(() => chapterNotes(app.journal, bookTitle, doc.title), [app.journal, bookTitle, doc.title]);
  // The paragraphs those entries are on.
  const notedParas = useMemo(() => notedParasIn(notes, bookTitle, doc.title), [notes, bookTitle, doc.title]);

  // Opened from a bookmark: bring its paragraph into view and flash it, once the chapter is in.
  const [flash, setFlash] = useState<number | null>(null);
  useEffect(() => {
    const t = app.docPara;
    if (!t || !segs.length || t.module !== doc.module || t.title !== doc.title) return;
    app.clearDocPara();
    window.requestAnimationFrame(() => scroller.current?.querySelector(`[data-seg="${t.para}"]`)?.scrollIntoView({ block: "center" }));
    setFlash(t.para);
  }, [app.docPara, segs, doc.module, doc.title]); // eslint-disable-line react-hooks/exhaustive-deps
  // Its own effect: clearing docPara above re-runs that one, whose cleanup would cancel this.
  useEffect(() => {
    if (flash === null) return;
    const id = window.setTimeout(() => setFlash(null), 1600);
    return () => window.clearTimeout(id);
  }, [flash]);

  // The word being read, highlighted as in the Bible reader: boxes in its style drawn behind the
  // word (where it wraps, one per line), so the book's own markup is left alone.
  const [wordBoxes, setWordBoxes] = useState<{ left: number; top: number; width: number; height: number }[]>([]);
  useEffect(() => {
    const place = () => {
      const seg =
        reading && app.settings.highlightWords && ps.char >= 0
          ? scroller.current?.querySelector<HTMLElement>(`[data-seg="${ps.verse}"] .dsegtext`)
          : null;
      const r = seg ? wordRangeAt(seg, ps.char) : null;
      if (!seg || !r) {
        setWordBoxes((b) => (b.length ? [] : b));
        return;
      }
      const o = seg.getBoundingClientRect();
      setWordBoxes(
        [...r.getClientRects()]
          .filter((x) => x.width > 0)
          .map((x) => ({ left: x.left - o.left, top: x.top - o.top, width: x.width, height: x.height })),
      );
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [reading, ps.verse, ps.char, app.settings.highlightWords, segs]);

  // Keep the paragraph being read in view.
  useEffect(() => {
    if (reading && !ps.paused) scrollToThird(scroller.current?.querySelector(`[data-seg="${ps.verse}"]`));
  }, [reading, ps.verse, ps.paused]);
  // ...and the word in it, in a paragraph too long to fit (dom.ts followWord), marked or not.
  useEffect(() => {
    if (!reading || ps.paused || ps.char < 0) return;
    const seg = scroller.current?.querySelector<HTMLElement>(`[data-seg="${ps.verse}"] .dsegtext`);
    if (seg) followWord(wordRangeAt(seg, ps.char));
  }, [reading, ps.verse, ps.char]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setFilter("");
    const module = doc.module;
    let dead = false;
    (devo ? api.devotionTitles(module) : api.referenceTitles(module))
      .then((titles) => {
        if (!dead) setLoaded({ module, titles });
      })
      .catch(() => {
        if (!dead) setLoaded({ module, titles: [] });
      });
    return () => {
      dead = true;
    };
  }, [doc.module, devo]);

  // No chapter yet: a book starts at its first, a devotional at today's reading.
  useEffect(() => {
    if (doc.title || !titles.length) return;
    const today = dayTitle(readingDay());
    app.openDoc(doc.module, devo ? (titles.includes(today) ? today : titles[0]) : titles[0], kind);
  }, [doc.title, doc.module, titles, app, devo, kind]);

  useEffect(() => {
    if (!doc.title) return;
    const module = doc.module,
      title = doc.title,
      key = `${module}\n${title}`;
    let dead = false;
    (devo
      ? api.devotion(module, title).then((html) => (html ? { module, title: mod?.title ?? module, topic: title, html } : null))
      : api.article("reference", module, title)
    )
      .then((a) => {
        if (!dead) setGot({ key, art: a });
      })
      .catch((e) => {
        if (!dead) setGot({ key, art: null, err: String(e) });
      });
    scroller.current?.scrollTo({ top: 0 });
    list.current?.querySelector<HTMLElement>("[aria-current=true]")?.scrollIntoView({ block: "nearest" });
    return () => {
      dead = true;
    };
  }, [doc.module, doc.title]); // eslint-disable-line react-hooks/exhaustive-deps

  // The list arrives after the first chapter is open: bring the current one into view.
  useEffect(() => {
    list.current?.querySelector<HTMLElement>("[aria-current=true]")?.scrollIntoView({ block: "nearest" });
  }, [loaded]);

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? titles.filter((t) => t.toLowerCase().includes(q)) : titles;
  }, [titles, filter]);
  const go = (t: string | undefined) => {
    if (t) {
      hide();
      app.openDoc(doc.module, t, kind);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (image || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest("input, textarea, select, [contenteditable]"))
        return;
      if (e.key === "Escape" && focus) {
        setFocus(false);
        e.preventDefault();
      } else if (e.key === "ArrowLeft") {
        go(titles[i - 1]);
        e.preventDefault();
      } else if (e.key === "ArrowRight") {
        go(titles[i + 1]);
        e.preventDefault();
      } else if (e.key === " ") {
        e.preventDefault();
        if (player.state.on) player.toggle();
        else if (segs.length) listen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="main" style={{ minHeight: 0 }}>
      {focus ? (
        <header className="topbar drag" style={{ borderBottom: 0, paddingLeft: 84 }}>
          <button
            className="ibtn"
            type="button"
            aria-label={t("Previous chapter")}
            title={t("Previous {unit} (←)", { unit: unitName(unit) })}
            disabled={i <= 0}
            onClick={() => go(titles[i - 1])}
          >
            <Icon name="back" />
          </button>
          <div
            className="spacer"
            style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "var(--muted)", minWidth: 0 }}
          >
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {doc.title} · {mod?.title}
            </span>
          </div>
          <button
            className={`ibtn ${reading ? "on" : ""}`}
            type="button"
            aria-label={t("Listen")}
            title={shortcut(t("Listen (Space · ⌘P)"))}
            disabled={!segs.length}
            onClick={() => (reading ? player.toggle() : listen())}
          >
            <Icon name="speaker" />
          </button>
          <HighlightsButton />
          <TextSizeButton />
          <button className="btn" type="button" onClick={() => setFocus(false)}>
            {t("Exit focus")}
            <span className="kbd">esc</span>
          </button>
          <button
            className="ibtn"
            type="button"
            aria-label={t("Next chapter")}
            title={t("Next {unit} (→)", { unit: unitName(unit) })}
            disabled={i < 0 || i >= titles.length - 1}
            onClick={() => go(titles[i + 1])}
          >
            <Icon name="fwd" />
          </button>
        </header>
      ) : (
        <Topbar
          right={
            <div style={{ display: "flex", gap: 2 }}>
              <button
                className={`ibtn ${reading ? "on" : ""}`}
                type="button"
                aria-label={t("Listen")}
                title={shortcut(t("Listen (Space · ⌘P)"))}
                disabled={!segs.length}
                onClick={() => (reading ? player.toggle() : listen())}
              >
                <Icon name="speaker" />
              </button>
              {doc.title && (
                <SongsButton
                  label={doc.title}
                  about={
                    devo
                      ? `the devotional "${mod?.title ?? doc.module}", the reading for ${doc.title}`
                      : `"${mod?.title ?? doc.module}", chapter "${doc.title}"`
                  }
                  text={() => segs.map(plainText).join("\n")}
                />
              )}
              <HighlightsButton />
              <TextSizeButton />
              <button
                className="ibtn"
                type="button"
                aria-label={t("Focus mode")}
                title={shortcut(t("Focus mode (⌘.)"))}
                onClick={() => setFocus(true)}
              >
                <Icon name="focus" />
              </button>
              <button
                className={`ibtn ${app.settings.studyPane ? "on" : ""}`}
                type="button"
                aria-label={t("Study pane")}
                title={shortcut(t("Study pane: notes, dictionaries and Ask (⌘\\)"))}
                onClick={() => app.set({ studyPane: !app.settings.studyPane })}
              >
                <Icon name="pane" />
              </button>
            </div>
          }
        >
          <button className="btn" type="button" title={t("Back to the Bible")} onClick={app.closeDoc}>
            <Icon name="read" />
            {fmtRefUI(app.loc)}
          </button>
          <button
            className="btn"
            type="button"
            aria-label={t("Reference book")}
            style={{ maxWidth: 320 }}
            title={mod?.title}
            onClick={(e) => setBookMenu(e.currentTarget.getBoundingClientRect())}
          >
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{mod?.title ?? doc.module}</span>
            <Icon name="down" className="sm" style={{ color: "var(--muted)" }} />
          </button>
          {bookMenu && (
            <Popover anchor={bookMenu} onClose={() => setBookMenu(null)} width={380} style={{ padding: 0, overflow: "hidden" }}>
              <SearchList
                placeholder={kind === "devotional" ? t("Find a devotional") : t("Find a book")}
                current={doc.module}
                onClose={() => setBookMenu(null)}
                onPick={(id) => {
                  setBookMenu(null);
                  app.openDoc(id, undefined, kind);
                }}
                items={books.map((b) => ({ key: b.id, label: b.title, terms: b.abbrev }))}
              />
            </Popover>
          )}
          <SearchField onOpen={openPalette} />
        </Topbar>
      )}
      <div
        style={{
          flexGrow: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: focus ? "minmax(0,1fr)" : pane ? "260px minmax(0,1fr) 440px" : "260px minmax(0,1fr)",
        }}
      >
        {!focus && (
          <aside style={{ display: "flex", flexDirection: "column", minHeight: 0, borderInlineEnd: "1px solid var(--border)" }}>
            {titles.length > 12 && (
              <label className="field" style={{ margin: "10px 12px 4px" }}>
                <Icon name="search" />
                <input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape" && filter) {
                      e.preventDefault();
                      e.stopPropagation();
                      setFilter("");
                    }
                  }}
                  placeholder={
                    devo
                      ? pn(titles.length, "Filter {n} day", "Filter {n} days")
                      : pn(titles.length, "Filter {n} chapter", "Filter {n} chapters")
                  }
                  aria-label={t("Filter chapters")}
                />
                <ClearButton show={!!filter} onClear={() => setFilter("")} />
              </label>
            )}
            <div ref={list} className="scroll doclist" style={{ padding: "6px 8px 20px" }}>
              {shown.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-current={t === doc.title}
                  className={t === doc.title ? "on" : ""}
                  title={t}
                  onClick={() => go(t)}
                >
                  {t}
                </button>
              ))}
              {!titles.length && (
                <div className="n" style={{ padding: 10 }}>
                  {t("Loading…")}
                </div>
              )}
            </div>
          </aside>
        )}
        <div className="sidenav-wrap">
          <main
            ref={scroller}
            className="scroll"
            dir={mod?.rtl ? "rtl" : undefined}
            style={{ padding: focus ? "0 10% 120px" : "0 40px 120px 36px" }}
            onClick={(e) => {
              // A click in the margin beside a paragraph selects it, as beside a verse; elsewhere clears.
              if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.margin !== undefined) {
                const seg = [...(scroller.current?.querySelectorAll<HTMLElement>("[data-seg]") ?? [])].find((el) => {
                  const r = el.getBoundingClientRect();
                  return e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8;
                });
                if (seg) {
                  clickPara(+seg.dataset.seg!, e.shiftKey);
                  return;
                }
              }
              setSel(null);
            }}
          >
            <div data-margin>
              {focus ? (
                <div
                  style={{
                    padding: "24px 0 22px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    textAlign: "center",
                  }}
                >
                  <div className="label">
                    {mod?.title}
                    {titles.length ? ` · ${t("{n} of {total}", { n: i + 1, total: titles.length })}` : ""}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <h1 data-quiet-anchor style={{ margin: 0, font: "400 40px/1.1 var(--display)", letterSpacing: "0.02em" }}>
                      {doc.title}
                    </h1>
                    {chapterMark}
                  </div>
                </div>
              ) : (
                <div style={{ padding: "18px 0 14px" }}>
                  <div className="label">
                    {mod?.title}
                    {titles.length ? ` · ${t("{n} of {total}", { n: i + 1, total: titles.length })}` : ""}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
                    <h1 data-quiet-anchor style={{ margin: 0, font: "500 30px/1.15 var(--display)" }}>
                      {doc.title}
                    </h1>
                    {chapterMark}
                  </div>
                </div>
              )}
              {art ? (
                <div
                  className={`es prose selectable docbody clickwords ${focus ? "focusjust" : ""}`}
                  {...wordHover}
                  onClick={(e) => {
                    e.stopPropagation();
                    const w = wordAt(e);
                    if (w) {
                      setWord({ token: textToken(w.word), verse: 0, rect: w.rect });
                      return;
                    }
                    const t = e.target as HTMLElement;
                    if (t.closest("a, button, img, .vtool") || window.getSelection()?.toString()) return;
                    const seg = t.closest<HTMLElement>("[data-seg]");
                    if (seg) clickPara(+seg.dataset.seg!, e.shiftKey);
                  }}
                  style={{ fontSize: focus ? "calc(var(--read-size) + 2px)" : "var(--read-size)", lineHeight: focus ? 1.85 : 1.7 }}
                >
                  {segs.map((h, k) => {
                    // A first paragraph that's only the chapter's title, shown just above: not shown again.
                    // It keeps its number, so the paragraphs' numbers (bookmarks, journal references) don't move.
                    if (k < skip) return null;
                    // Laid out as a verse row: number, text (highlighted line by line), and markers.
                    const n = k + 1;
                    const isSel = !!sel && n >= sel.from && n <= sel.to;
                    const hl = hlOf(n);
                    // A paragraph that is one <p> is shown inline, so its highlight follows the lines.
                    const onePara =
                      /^\s*<p[\s>]/i.test(h) && (h.match(/<p[\s>]/gi)?.length ?? 0) === 1 && !/<(img|table|div|ul|ol)/i.test(h);
                    const noted = notedParas.has(n);
                    return (
                      <div
                        key={k}
                        data-seg={n}
                        className={`v dseg ${isSel ? "sel" : ""} ${reading && ps.verse === n ? `speaking${app.settings.highlightWords ? "" : " tint"}` : ""} ${asking === k ? "asking" : ""} ${flash === n ? "flash" : ""}`}
                        style={isSel && sel!.from === n ? { marginTop: 46 } : undefined}
                      >
                        {isSel && sel!.from === n && toolbar}
                        <div className="vn dsegn">
                          <span title={shortcut(t("Click the paragraph (not a word) to select it · ⇧-click for a range"))}>{n}</span>
                        </div>
                        <div className={`dsegtext ${onePara ? "inl" : ""}`}>
                          {reading && ps.verse === n && wordBoxes.map((b, j) => <span key={j} className="speakbox" style={b} />)}
                          <span className={hl ? `hl-${hlName(hl)}` : undefined}>{rendered[k]}</span>
                        </div>
                        <div className="gut">
                          {marked(k) && <Icon name="bookmark" style={{ fill: "var(--accent)" }} />}
                          {noted && (
                            <button
                              className="ibtn"
                              style={{ width: 16, height: 16 }}
                              aria-label={t("Journal notes on this paragraph")}
                              title={t("Journal notes on this paragraph")}
                              onClick={(e) => {
                                e.stopPropagation();
                                setTab("notes");
                              }}
                            >
                              <Icon name="note" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                doc.title && (
                  <div className="n">
                    {artLoading
                      ? t("Loading…")
                      : got.err
                        ? t("This {unit} couldn’t be opened: {error}", { unit: unitName(unit), error: got.err })
                        : t("This {unit} isn’t in the book.", { unit: unitName(unit) })}
                  </div>
                )
              )}
            </div>
          </main>
          <SideNav
            prev={
              i > 0
                ? { label: t("Previous {unit}: {title} (←)", { unit: unitName(unit), title: titles[i - 1] }), go: () => go(titles[i - 1]) }
                : null
            }
            next={
              i >= 0 && i < titles.length - 1
                ? { label: t("Next {unit}: {title} (→)", { unit: unitName(unit), title: titles[i + 1] }), go: () => go(titles[i + 1]) }
                : null
            }
          />
        </div>
        {!focus && pane && (
          <aside
            className="study"
            aria-label={t("Study pane")}
            style={{
              display: "flex",
              flexDirection: "column",
              minHeight: 0,
              borderInlineStart: "1px solid var(--border)",
              background: "var(--panel)",
            }}
          >
            <div className="tabs">
              {(
                [
                  ["notes", t("Notes"), t("Your journal entries on this {unit}", { unit: unitName(unit) })],
                  ["dictionary", t("Dictionary"), t("Dictionary and encyclopedia articles")],
                  ...(canAsk ? [["ask", t("Ask"), t("Ask about this {unit}, answered from the book", { unit: unitName(unit) })]] : []),
                  [
                    "about",
                    t("About"),
                    t("About this {what}: its edition, source and terms", { what: devo ? t("devotional") : t("book") }),
                  ],
                ] as [typeof tab, string, string][]
              ).map(([t, l, tip]) => (
                <button
                  key={t}
                  type="button"
                  className={`tab ${tab === t ? "on" : ""}`}
                  title={tip}
                  aria-label={t === "about" ? l : undefined}
                  onClick={() => setTab(t)}
                >
                  {t === "ask" && <Icon name="chat" />}
                  {t === "about" ? <Icon name="info" /> : l}
                  {t === "notes" && notes.length > 0 && <span className="n">{notes.length}</span>}
                </button>
              ))}
            </div>
            {tab === "notes" && (
              <DocNotes
                notes={notes}
                bookTitle={bookTitle}
                title={doc.title}
                unit={unit}
                sel={sel}
                onNew={() => (sel ? noteOnSel() : app.startEntry({ verses: [docLabel(bookTitle, doc.title)], title: doc.title }))}
              />
            )}
            {tab === "about" && <AboutTab m={mod} what={devo ? "devotional" : "book"} />}
            {tab === "dictionary" && (
              <DictionaryTab
                dict={app.settings.studyDict}
                setDict={(d) => app.set({ studyDict: d })}
                onWord={(w, rect, where) => setWord({ token: textToken(w), verse: 0, rect, where })}
              />
            )}
            {tab === "ask" && canAsk && (
              <>
                {asking !== null && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 18px",
                      borderBottom: "1px solid var(--border)",
                      fontSize: 12.5,
                    }}
                  >
                    <Icon name="chat" size={13} style={{ color: "var(--accent)" }} />
                    <span>{t("Asking about paragraph {n}", { n: asking + 1 })}</span>
                    <button className="btn small" type="button" style={{ marginInlineStart: "auto" }} onClick={() => setAsking(null)}>
                      {t("Whole chapter")}
                    </button>
                  </div>
                )}
                <AskPanel
                  key={`${doc.module}|${doc.title}|${asking}`}
                  full
                  source="Reader"
                  opened={asking === null ? undefined : { para: asking + 1 }}
                  about={asking === null ? doc.title : `${doc.title} ¶${asking + 1}`}
                  {...(withheld(app.settings.allowLicensed, mod)
                    ? {
                        context: () =>
                          `The user is reading ${mod?.title ?? doc.title}, a licensed book; they have chosen not to send its text.`,
                        hint: t(
                          "{book} is licensed, so its text isn't sent (Settings › AI assistant › Licensed text). Ask general questions, or turn that on.",
                          { book: mod?.title ?? t("This book") },
                        ),
                      }
                    : {
                        context: askContext,
                        bookDir: () => exportBook().then((x) => x.dir),
                        hint: t(
                          "Ask anything about {what}. The {unit} goes with the question, and the model can search the rest of {book}{charts} when it needs to.",
                          {
                            what: asking === null ? t("this {unit}", { unit: unitName(unit) }) : t("this paragraph"),
                            unit: unitName(unit),
                            book: mod?.title ?? t("the book"),
                            charts: devo ? "" : t(" and look at its charts"),
                          },
                        ),
                      })}
                  suggestions={suggestions}
                  seed={askSeed}
                  clearSeed={() => setAskSeed(null)}
                />
              </>
            )}
          </aside>
        )}
      </div>
      {preview}
      {word && (
        <WordLookup
          pick={word}
          context={word.where ?? `${mod?.title ?? "This book"}, ${doc.title}`}
          bible={app.settings.bible}
          onClose={() => setWord(null)}
          onDictionary={(module, topic, search) => {
            setWord(null);
            app.set({ studyDict: { module, topic, search } });
            setTab("dictionary");
          }}
          onAsk={(q) => {
            setWord(null);
            setAskSeed(q);
            if (focus) setFocus(false);
            setTab("ask");
          }}
        />
      )}
      {focus && <FocusHints click={t("Click an image to see it full screen")} />}
      {image && (
        <ImageViewer
          images={images.length ? images : [image]}
          start={Math.max(0, images.indexOf(image))}
          onClose={() => setImage(null)}
          places={images.length ? places : undefined}
          onRef={openRef}
          onRefHover={onRefHover}
        />
      )}
      {place && !image && (
        <PlacePopover place={place.place} anchor={place.rect} onClose={() => setPlace(null)} onRef={openRef} onRefHover={onRefHover} />
      )}
    </div>
  );
}

/** What to offer to ask about a book's chapter (or, with `para`, one paragraph of it). Only what
 *  fits: a chart question when there is a chart, the wider book when there is one. */
function docSuggestions(o: { devo: boolean; para: string | null; charts: number; refs: number; multi: boolean; first: boolean }): string[] {
  const { devo, para, multi } = o;
  return (
    para === null && devo
      ? [
          t("Summarise today's reading"),
          t("What is the key verse here, and why?"),
          t("How can I put this into practice today?"),
          t("Give me a short prayer drawn from this"),
          o.refs >= 2 ? t("Read me the verses it quotes") : "",
        ]
      : para === null
        ? [
            t("Summarise this chapter"),
            o.charts === 1 ? t("Explain the chart in this chapter") : o.charts > 1 ? t("Explain the main chart in this chapter") : "",
            o.refs >= 5 ? t("Which Scriptures does this chapter lean on most?") : "",
            multi && !o.first ? t("How does this build on the previous chapter?") : "",
            multi ? t("How does this chapter fit the book's overall scheme?") : "",
            t("How do other interpretive traditions see this?"),
          ]
        : [
            /<img/i.test(para) ? t("Explain this chart") : t("Explain this paragraph"),
            plainText(para).split(/\s+/).length > 80 ? t("Put this in simpler words") : "",
            /<ref>/i.test(para) ? t("How do the verses cited here support this?") : t("What Scriptures support this?"),
            multi ? (devo ? t("Where else does this devotional touch on this?") : t("Where else does the book discuss this?")) : "",
            t("What would someone who disagrees say?"),
          ]
  )
    .filter(Boolean)
    .slice(0, 5);
}

/** The Notes tab beside a book: the journal entries on this chapter, and a button for a new one. */
function DocNotes({
  notes,
  bookTitle,
  title,
  unit,
  sel,
  onNew,
}: {
  notes: JournalEntry[];
  bookTitle: string;
  title: string;
  unit: string;
  sel: { from: number; to: number } | null;
  onNew: () => void;
}) {
  const app = useApp();
  return (
    <div className="scroll" style={{ flexGrow: 1, padding: "14px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
      <button className="btn" type="button" style={{ alignSelf: "flex-start" }} onClick={onNew}>
        <Icon name="plus" size={13} />
        {sel
          ? t("New note on {where}", { where: `¶${sel.from}${sel.to !== sel.from ? `–${sel.to}` : ""}` })
          : t("New note on this {unit}", { unit: unitName(unit) })}
      </button>
      {notes.length === 0 && (
        <div className="hint">
          {t("No journal entries on this {unit} yet. Select a paragraph and choose Note, or start one here.", { unit: unitName(unit) })}
        </div>
      )}
      {notes.map((e) => {
        const where = e.verses
          .map(parseDocLabel)
          .filter((l) => l && l.book === bookTitle && l.chapter === title)
          .map((l) => (l!.from ? `¶${l!.from}${l!.to !== l!.from ? `–${l!.to}` : ""}` : t("whole {unit}", { unit: unitName(unit) })))
          .join(", ");
        return (
          <button
            key={e.id}
            type="button"
            className="card"
            style={{
              textAlign: "start",
              padding: "10px 12px",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: 4,
            }}
            title={t("Open in the journal")}
            onClick={() => app.startEntry({ openId: e.id })}
          >
            <b style={{ fontSize: 13 }}>{e.title || t("Untitled")}</b>
            <span className="n">
              {where} · {e.updated.slice(0, 10)}
            </span>
            <span
              style={{
                fontSize: 12.5,
                color: "var(--muted)",
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {e.body.replace(/^>\s?/gm, "").replace(/[#*_]/g, "").trim()}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Opens a reference book or a devotional from the Bible reader; books read before come first. */
export function BooksButton() {
  const app = useApp();
  const [a, setA] = useState<DOMRect | null>(null);
  const books = (app.lib?.modules ?? []).filter((m) => m.kind === "reference");
  const devotionals = (app.lib?.modules ?? []).filter((m) => m.kind === "devotional");
  if (!books.length && !devotionals.length) return null;
  const last = Object.keys(app.docAt);
  const sorted = [...books].sort((x, y) => (last.includes(y.id) ? 1 : 0) - (last.includes(x.id) ? 1 : 0) || x.title.localeCompare(y.title));
  return (
    <>
      <button
        className="btn"
        type="button"
        title={t("Read a reference book")}
        onClick={(e) => setA(e.currentTarget.getBoundingClientRect())}
      >
        <Icon name="library" />
        {t("Books")}
        <Icon name="down" className="sm" style={{ color: "var(--muted)" }} />
      </button>
      {a && (
        <Popover anchor={a} onClose={() => setA(null)} width={380} style={{ padding: 0, overflow: "hidden" }}>
          <SearchList
            placeholder={t("Find a book or devotional")}
            onClose={() => setA(null)}
            onPick={(k) => {
              setA(null);
              const [kind, id] = [k.slice(0, 1), k.slice(2)];
              if (kind === "d") app.openDoc(id, dayTitle(readingDay()), "devotional");
              else app.openDoc(id);
            }}
            items={[
              ...devotionals.map((m) => ({ key: `d:${m.id}`, label: m.title, group: t("Devotionals · today"), terms: m.abbrev })),
              ...sorted.map((m) => ({
                key: `b:${m.id}`,
                label: m.title,
                sub: app.docAt[m.id],
                group: devotionals.length ? t("Books") : undefined,
                terms: m.abbrev,
              })),
            ]}
          />
        </Popover>
      )}
    </>
  );
}
