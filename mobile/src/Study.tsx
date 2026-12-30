// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { COMMENTARY_ORDER, commentariesHere, commentaryShown, orderModules, short, xrefCount, xrefModules } from "../../src/study";
import { ReactNode, TouchEvent, useEffect, useRef, useState } from "react";
import { Ref } from "../../src/bible";
import { bookName, fmtRefUI } from "../../src/booknames";
import { tapWord } from "./WordSheet";
import { renderHtml } from "../../src/esword";
import { api, Commentary, Coverage, save, saved, scene, useLibraryKey } from "./api";
import { Icon } from "./icons";
import { useBookmarks } from "./bookmarks";
import { MapsTab, Spot } from "./MapsTab";
import { DictionaryPanel } from "./Dictionary";
import { Picker } from "./Picker";
import type { Module } from "./api";
import { bidiIsolate, getLang, isRtl, modDir, pn, t } from "../../src/i18n";

// Cross-references (study.ts xrefModules) have their own tab rather than being among the commentaries.

type Tab = "commentary" | "xrefs" | "dict" | "maps";
type At = { book: number; chapter: number; verse: number };

function useCommentary(module: string, at: Required<Pick<Ref, "book" | "chapter" | "verse">>) {
  const [c, setC] = useState<Commentary | null | undefined>(undefined);
  const lib = useLibraryKey();
  useEffect(() => {
    let live = true;
    setC(undefined);
    api
      .commentary(module, at.book, at.chapter, at.verse)
      .then((r) => live && setC(r))
      .catch(() => live && setC(null));
    return () => {
      live = false;
    };
  }, [module, at.book, at.chapter, at.verse, lib]);
  return c;
}

const span = (e: { chapterBegin: number; verseBegin: number; chapterEnd: number; verseEnd: number }, book: number) =>
  fmtRefUI({
    book,
    chapter: e.chapterBegin,
    verse: e.verseBegin,
    to: e.verseEnd || undefined,
    toChapter: e.chapterEnd !== e.chapterBegin ? e.chapterEnd : undefined,
  });

export function Study({
  at,
  count,
  onVerse,
  onClose,
  onGo,
  docked,
  screen,
  actions,
  tray,
  modules,
  onChanged,
  onImage,
  bible,
  verseText,
  onWordStudy,
}: {
  modules: Module[];
  /** A Strong's number tapped in a commentary or a dictionary entry: Word Study opens on it. */
  onWordStudy?: (num: string) => void;
  /** The library changed (the maps were downloaded). */
  onChanged: () => void;
  onImage: (src: string, ring: Spot[], spots: Spot[]) => void;
  /** More buttons for the verse beside the bookmark (docked: the highlighter and Compare). */
  actions?: ReactNode;
  /** Docked: what the buttons in the header open (the highlighter's colours), under them. */
  tray?: ReactNode;
  /** The Bible being read, for a bookmark. */
  bible: string;
  /** The verse's words, for the dictionary entries it has. */
  verseText: string;
  /** Beside the text (an iPad in landscape), as the desktop's study pane, rather than a sheet. */
  docked?: boolean;
  /** In place of the text (a phone): a screen of its own, shown and hidden by the Study button. */
  screen?: boolean;
  at: { book: number; chapter: number; verse: number };
  count: number;
  onVerse: (v: number) => void;
  onClose: () => void;
  onGo: (r: Ref) => void;
}) {
  const [tab, setTab] = useState<Tab>("commentary");
  /** The commentary chosen, kept from verse to verse; one with nothing on a verse gives way to the first that has. */
  const [module, setModule] = useState<string>(() => saved("commentary", "jfb"));
  /** Chosen for this very verse, so it shows even with nothing on it. */
  const [forced, setForced] = useState(false);
  const [picking, setPicking] = useState(false);
  const [coverage, setCoverage] = useState<Coverage[]>([]);
  const [xrefs, setXrefs] = useState<Coverage[]>([]);
  const [xref, setXref] = useState<string>(() => saved("crossRefs", "tsk"));
  useEffect(() => save("crossRefs", xref), [xref]);
  const curX = xrefs.find((c) => c.id === xref) ?? xrefs[0];
  /** The verse's notes, or the commentary's introduction to the chapter or the book. */
  const [intro, setIntro] = useState<"verse" | "chapter" | "book">("verse");
  // A "see on…" note followed: the commentary moves there, the reader doesn't, and Back returns (as the desktop's trail).
  const [trail, setTrail] = useState<At[]>([]);
  useEffect(() => {
    setTrail([]);
    setForced(false);
    setIntro("verse");
  }, [at.book, at.chapter, at.verse]);
  const noteAt = trail[trail.length - 1] ?? at;
  const away = trail.length > 0;

  useEffect(() => {
    scene.then((sc) => {
      if (sc.includes("xrefs")) setTab("xrefs");
      if (sc.includes("maps")) setTab("maps");
      if (sc.includes("dict")) setTab("dict");
      if (sc.includes("picker")) setPicking(true);
    });
  }, []);
  useEffect(() => save("commentary", module), [module]);
  // Asked again when modules are added or removed, so a new commentary is listed at once.
  const lib = useLibraryKey();
  useEffect(() => {
    // Only the verse still shown: an answer for one swiped past is dropped.
    let live = true;
    api
      .coverage(noteAt.book, noteAt.chapter, noteAt.verse)
      .then((c) => {
        if (!live) return;
        // The cross-references and the commentaries' order are the desktop's (study.ts).
        const xs = xrefModules(c);
        const { list, others } = commentariesHere(
          c,
          xs.map((x) => x.id),
          COMMENTARY_ORDER,
        );
        setCoverage(orderModules([...list, ...others], COMMENTARY_ORDER));
        setXrefs(xs);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [noteAt.book, noteAt.chapter, noteAt.verse, lib]);

  const chosen = coverage.find((c) => c.id === module);
  // A commentary that's gone (removed, or no longer bundled): the first with notes here instead.
  useEffect(() => {
    if (coverage.length && !chosen) setModule((coverage.find((c) => c.range) ?? coverage[0]).id);
  }, [coverage, chosen]);
  const withNotes = coverage.filter((c) => c.range);
  const without = coverage.length - withNotes.length;
  // The one chosen when it has notes here (or was chosen for this verse), else the first that has, as on the desktop.
  const current = (forced ? chosen : undefined) ?? commentaryShown(withNotes, module) ?? chosen;
  const commentary = useCommentary(tab === "xrefs" ? (curX?.id ?? "tsk") : (current?.id ?? module), tab === "xrefs" ? at : noteAt);

  // Swipe anywhere in Study left or right for the next or previous verse: a mostly sideways move, not
  // one that starts on something that scrolls sideways itself (a row of chips) or on a map.
  const t0 = useRef<{ x: number; y: number } | null>(null);
  const start = (e: TouchEvent) => {
    const el = e.target as HTMLElement;
    t0.current = el.closest(".chips, .ringed, input, textarea") ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const end = (e: TouchEvent) => {
    if (!t0.current) return;
    const dx = e.changedTouches[0].clientX - t0.current.x;
    const dy = e.changedTouches[0].clientY - t0.current.y;
    t0.current = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 2) return;
    // Right to left, the next verse is a swipe to the right (as in Read).
    const on = isRtl(getLang()) ? -dx : dx;
    if (on < 0 && at.verse < count) onVerse(at.verse + 1);
    if (on > 0 && at.verse > 1) onVerse(at.verse - 1);
  };
  // Drag the handle down to close.
  const g0 = useRef<number | null>(null);
  const gStart = (e: TouchEvent) => (g0.current = e.touches[0].clientY);
  const gEnd = (e: TouchEvent) => {
    if (g0.current !== null && e.changedTouches[0].clientY - g0.current > 60) onClose();
    g0.current = null;
  };

  const go = (r: Ref) => onGo(r);
  /** A module's text in its own direction, whatever the interface's. */
  const dirOf = (id: string | undefined) => modDir(modules.find((m) => m.id === id));
  const refs = commentary ? xrefCount(commentary.verse.map((e) => e.html).join("")) : 0;
  const body = () => {
    if (commentary === undefined) return <p className="empty">{t("Opening…")}</p>;
    if (commentary === null) return <p className="empty">{t("This module couldn't be read.")}</p>;
    if (tab === "xrefs") {
      if (!commentary.verse.length)
        return (
          <p className="empty">
            {curX?.title
              ? t("None in {module} for this verse.", { module: bidiIsolate(curX.title) })
              : t("None in your cross-references for this verse.")}
          </p>
        );
      return commentary.verse.map((e, i) => (
        <div key={i} className="entry">
          <p className="label">
            <bdi>{curX?.title ?? t("Cross-references")}</bdi> · {span(e, at.book)}
          </p>
          <div className="prose" dir={dirOf(curX?.id)}>
            {renderHtml(e.html, { onRef: go })}
          </div>
        </div>
      ));
    }
    const title = current?.title ?? module;
    const words = tapWord(t("{commentary} on {ref}", { commentary: title, ref: fmtRefUI(noteAt) }));
    const opts = {
      onRef: go,
      onStrongs: onWordStudy,
      // "See on Mat 5:3": that note, here.
      onNote: (r: Ref) => {
        setIntro("verse");
        setForced(false);
        setTrail((t) => [...t, { book: r.book, chapter: r.chapter, verse: r.verse ?? 1 }]);
      },
    };
    const shown = intro === "chapter" ? commentary.chapter : intro === "book" ? commentary.book : null;
    return (
      <>
        {away && (
          <div className="away">
            <span>{t("Following a note, away from {ref}", { ref: fmtRefUI(at) })}</span>
            <button
              className="mini accent"
              onClick={() => {
                setIntro("verse");
                setTrail((t) => t.slice(0, -1));
              }}
            >
              {trail.length > 1 ? t("Back") : t("Back to {chapter}:{verse}", { chapter: at.chapter, verse: at.verse })}
            </button>
          </div>
        )}
        {(commentary.chapter || commentary.book) && (
          <div className="chips" style={{ marginBottom: 10 }}>
            {commentary.chapter && (
              <button
                className={`chip ${intro === "chapter" ? "on" : ""}`}
                aria-pressed={intro === "chapter"}
                onClick={() => setIntro(intro === "chapter" ? "verse" : "chapter")}
              >
                {t("Chapter intro")}
              </button>
            )}
            {commentary.book && (
              <button
                className={`chip ${intro === "book" ? "on" : ""}`}
                aria-pressed={intro === "book"}
                onClick={() => setIntro(intro === "book" ? "verse" : "book")}
              >
                {t("Book intro")}
              </button>
            )}
          </div>
        )}
        {shown ? (
          <div className="entry">
            <p className="label">
              <bdi>{title}</bdi> · {intro === "chapter" ? fmtRefUI({ book: noteAt.book, chapter: noteAt.chapter }) : bookName(noteAt.book)}
            </p>
            <div className="prose" dir={dirOf(current?.id ?? module)} onClick={words}>
              {renderHtml(shown, opts)}
            </div>
          </div>
        ) : commentary.verse.length ? (
          commentary.verse.map((e, i) => (
            <div key={i} className="entry">
              <p className="label">
                <bdi>{title}</bdi> · {span(e, noteAt.book)}
              </p>
              <div className="prose" dir={dirOf(current?.id ?? module)} onClick={words}>
                {renderHtml(e.html, opts)}
              </div>
            </div>
          ))
        ) : (
          <p className="empty">
            {withNotes.length || !coverage.length
              ? current?.title
                ? t("{title} has nothing on this verse.", { title: bidiIsolate(current.title) })
                : t("This commentary has nothing on this verse.")
              : t("No commentary in your library covers {ref}.", { ref: fmtRefUI(noteAt) })}
          </p>
        )}
      </>
    );
  };

  return (
    <>
      {!docked && !screen && <div className="scrim" onClick={onClose} />}
      <section
        className={screen ? "dock screen" : docked ? "dock" : "sheet tall"}
        aria-label={t("Study")}
        onTouchStart={start}
        onTouchEnd={end}
      >
        {!docked && !screen && (
          <div className="grab" onTouchStart={gStart} onTouchEnd={gEnd} onClick={onClose}>
            <span />
          </div>
        )}
        <div className="shead">
          <h2>{fmtRefUI(at)}</h2>
          {actions ? (
            // Docked: the highlighter, bookmark, note and Compare on the right (in the phone's order), without the hint.
            <span className="dockacts">{actions}</span>
          ) : (
            <>
              {/* On a phone the bookmark is in the row of buttons below. */}
              {!screen && <BookmarkButton at={at} bible={bible} />}
              <span className="m" style={{ flex: 1 }}>
                {docked ? t("Tap a verse to study it") : t("Swipe for the next verse")}
              </span>
            </>
          )}
          {!docked && !screen && (
            <button className="done" onClick={onClose}>
              {t("Done")}
            </button>
          )}
        </div>
        {tray && <div className="docktray">{tray}</div>}
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={tab === "commentary"} onClick={() => setTab("commentary")}>
            {t("Commentary")}
          </button>
          <button role="tab" aria-selected={tab === "xrefs"} onClick={() => setTab("xrefs")}>
            {t("Cross-refs")}
          </button>
          <button role="tab" aria-selected={tab === "dict"} onClick={() => setTab("dict")}>
            {t("Dictionary")}
          </button>
          <button role="tab" aria-selected={tab === "maps"} onClick={() => setTab("maps")}>
            {t("Maps")}
          </button>
        </div>
        {tab === "commentary" && (
          <div className="chooser">
            <button className="pill" onClick={() => setPicking(true)}>
              <bdi>{current ? short(current) || current.title : module}</bdi>
              <Icon name="down" size={14} />
            </button>
            <span className="m">
              {pn(withNotes.length, "{n} with notes here", "{n} with notes here")}
              {without > 0 && ` · ${pn(without, "{n} with nothing here", "{n} with nothing here")}`}
            </span>
          </div>
        )}
        {tab === "xrefs" && xrefs.length > 0 && (
          // A pill each, named as the desktop names them, with how many references the verse has; the one chosen is kept.
          <div className="chooser" role="radiogroup" aria-label={t("Cross-references from")}>
            {xrefs.length > 1 &&
              xrefs.map((c) => (
                <button
                  key={c.id}
                  role="radio"
                  aria-checked={c.id === curX?.id}
                  className={`pill ${c.id === curX?.id ? "on" : ""}`}
                  onClick={() => setXref(c.id)}
                >
                  <bdi>{short(c) || c.title}</bdi>
                </button>
              ))}
            {commentary && <span className="m">{pn(refs, "{n} reference", "{n} references")}</span>}
          </div>
        )}
        <div className="sbody">
          {tab === "maps" ? (
            <MapsTab at={at} modules={modules} onChanged={onChanged} onGo={go} onOpen={onImage} />
          ) : tab === "dict" ? (
            <DictionaryPanel modules={modules} text={verseText} onGo={go} onWordStudy={onWordStudy} />
          ) : (
            body()
          )}
        </div>
      </section>
      {picking && (
        <Picker
          heading={t("Commentaries")}
          noun="commentaries"
          starsKey="stars"
          starred={["jfb"]}
          items={coverage.map((c) => ({
            id: c.id,
            title: c.title,
            abbrev: c.abbrev,
            has: !!c.range,
            note: c.range
              ? c.range[1] === c.range[3] && c.range[0] === c.range[2]
                ? t("v. {verse}", { verse: c.range[1] })
                : t("vv. {from}–{to}", { from: c.range[1], to: c.range[3] })
              : undefined,
          }))}
          module={current?.id ?? module}
          hasLabel={t("Notes on {ref}", { ref: fmtRefUI(noteAt) })}
          noneLabel={t("Nothing on this verse")}
          emptyLabel={t("None of your commentaries has notes here.")}
          onPick={(id) => {
            setModule(id);
            setForced(true);
            setIntro("verse");
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  );
}

/** Bookmarks the verse, or takes the bookmark off. */
function BookmarkButton({ at, bible }: { at: { book: number; chapter: number; verse: number }; bible: string }) {
  const b = useBookmarks();
  const mark = { ref: { book: at.book, chapter: at.chapter, verse: at.verse }, bible };
  const on = b.has(mark);
  return (
    <button
      className={`bmk ${on ? "on" : ""}`}
      aria-label={on ? t("Remove the bookmark on {ref}", { ref: fmtRefUI(at) }) : t("Bookmark {ref}", { ref: fmtRefUI(at) })}
      aria-pressed={on}
      onClick={() => b.toggle(mark)}
    >
      <Icon name="bookmark" size={20} fill={on ? "currentColor" : undefined} />
    </button>
  );
}
