// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import {
  COMMENTARY_ORDER,
  commentariesHere,
  commentaryShown,
  nothingHere,
  noXrefs,
  orderModules,
  short,
  xrefCount,
  xrefModules,
} from "../../src/study";
import { ReactNode, TouchEvent, useEffect, useRef, useState } from "react";
import { book, fmtRef, Ref } from "../../src/bible";
import { tapWord } from "./WordSheet";
import { renderHtml } from "../../src/esword";
import { api, Commentary, Coverage, save, saved, scene, useLibraryKey } from "./api";
import { Icon } from "./icons";
import { useBookmarks } from "./bookmarks";
import { MapsTab, Spot } from "./MapsTab";
import { DictionaryPanel } from "./Dictionary";
import { Picker } from "./Picker";
import type { Module } from "./api";

// Cross-references (study.ts xrefModules) have their own tab rather than being among the commentaries.

type Tab = "commentary" | "xrefs" | "dict" | "maps";
const refCount = (n: number) => (n === 1 ? "1 reference" : `${n} references`);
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
  fmtRef({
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
    if (dx < 0 && at.verse < count) onVerse(at.verse + 1);
    if (dx > 0 && at.verse > 1) onVerse(at.verse - 1);
  };
  // Drag the handle down to close.
  const g0 = useRef<number | null>(null);
  const gStart = (e: TouchEvent) => (g0.current = e.touches[0].clientY);
  const gEnd = (e: TouchEvent) => {
    if (g0.current !== null && e.changedTouches[0].clientY - g0.current > 60) onClose();
    g0.current = null;
  };

  const go = (r: Ref) => onGo(r);
  const body = () => {
    if (commentary === undefined) return <p className="empty">Opening…</p>;
    if (commentary === null) return <p className="empty">This module couldn't be read.</p>;
    if (tab === "xrefs") {
      if (!commentary.verse.length) return <p className="empty">{noXrefs(curX?.title)}</p>;
      return commentary.verse.map((e, i) => (
        <div key={i} className="entry">
          <p className="label">
            {curX?.title ?? "Cross-references"} · {span(e, at.book)}
          </p>
          <div className="prose">{renderHtml(e.html, { onRef: go })}</div>
        </div>
      ));
    }
    const title = current?.title ?? module;
    const words = tapWord(`${title} on ${fmtRef(noteAt)}`);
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
            <span>Following a note, away from {fmtRef(at)}</span>
            <button
              className="mini accent"
              onClick={() => {
                setIntro("verse");
                setTrail((t) => t.slice(0, -1));
              }}
            >
              {trail.length > 1 ? "Back" : `Back to ${at.chapter}:${at.verse}`}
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
                Chapter intro
              </button>
            )}
            {commentary.book && (
              <button
                className={`chip ${intro === "book" ? "on" : ""}`}
                aria-pressed={intro === "book"}
                onClick={() => setIntro(intro === "book" ? "verse" : "book")}
              >
                Book intro
              </button>
            )}
          </div>
        )}
        {shown ? (
          <div className="entry">
            <p className="label">
              {title} · {intro === "chapter" ? `${book(noteAt.book).name} ${noteAt.chapter}` : book(noteAt.book).name}
            </p>
            <div className="prose" onClick={words}>
              {renderHtml(shown, opts)}
            </div>
          </div>
        ) : commentary.verse.length ? (
          commentary.verse.map((e, i) => (
            <div key={i} className="entry">
              <p className="label">
                {title} · {span(e, noteAt.book)}
              </p>
              <div className="prose" onClick={words}>
                {renderHtml(e.html, opts)}
              </div>
            </div>
          ))
        ) : (
          <p className="empty">
            {withNotes.length || !coverage.length
              ? `${current?.title ?? "This commentary"} has nothing on this verse.`
              : `No commentary in your library covers ${fmtRef(noteAt)}.`}
          </p>
        )}
      </>
    );
  };

  return (
    <>
      {!docked && !screen && <div className="scrim" onClick={onClose} />}
      <section className={screen ? "dock screen" : docked ? "dock" : "sheet tall"} aria-label="Study" onTouchStart={start} onTouchEnd={end}>
        {!docked && !screen && (
          <div className="grab" onTouchStart={gStart} onTouchEnd={gEnd} onClick={onClose}>
            <span />
          </div>
        )}
        <div className="shead">
          <h2>{fmtRef(at)}</h2>
          {actions ? (
            // Docked: the highlighter, bookmark, note and Compare on the right (in the phone's order), without the hint.
            <span className="dockacts">{actions}</span>
          ) : (
            <>
              {/* On a phone the bookmark is in the row of buttons below. */}
              {!screen && <BookmarkButton at={at} bible={bible} />}
              <span className="m" style={{ flex: 1 }}>
                {docked ? "Tap a verse to study it" : "Swipe for the next verse"}
              </span>
            </>
          )}
          {!docked && !screen && (
            <button className="done" onClick={onClose}>
              Done
            </button>
          )}
        </div>
        {tray && <div className="docktray">{tray}</div>}
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={tab === "commentary"} onClick={() => setTab("commentary")}>
            Commentary
          </button>
          <button role="tab" aria-selected={tab === "xrefs"} onClick={() => setTab("xrefs")}>
            Cross-refs
          </button>
          <button role="tab" aria-selected={tab === "dict"} onClick={() => setTab("dict")}>
            Dictionary
          </button>
          <button role="tab" aria-selected={tab === "maps"} onClick={() => setTab("maps")}>
            Maps
          </button>
        </div>
        {tab === "commentary" && (
          <div className="chooser">
            <button className="pill" onClick={() => setPicking(true)}>
              {current ? short(current) || current.title : module}
              <Icon name="down" size={14} />
            </button>
            <span className="m">
              {withNotes.length} with notes here{without > 0 && ` · ${nothingHere(without)}`}
            </span>
          </div>
        )}
        {tab === "xrefs" && xrefs.length > 0 && (
          // A pill each, named as the desktop names them, with how many references the verse has; the one chosen is kept.
          <div className="chooser" role="radiogroup" aria-label="Cross-references from">
            {xrefs.length > 1 &&
              xrefs.map((c) => (
                <button
                  key={c.id}
                  role="radio"
                  aria-checked={c.id === curX?.id}
                  className={`pill ${c.id === curX?.id ? "on" : ""}`}
                  onClick={() => setXref(c.id)}
                >
                  {short(c) || c.title}
                </button>
              ))}
            {commentary && <span className="m">{refCount(xrefCount(commentary.verse.map((e) => e.html).join("")))}</span>}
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
          heading="Commentaries"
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
                ? `v. ${c.range[1]}`
                : `vv. ${c.range[1]}–${c.range[3]}`
              : undefined,
          }))}
          module={current?.id ?? module}
          hasLabel={`Notes on ${fmtRef(noteAt)}`}
          noneLabel="Nothing on this verse"
          emptyLabel="None of your commentaries has notes here."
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
      aria-label={on ? `Remove the bookmark on ${fmtRef(at)}` : `Bookmark ${fmtRef(at)}`}
      aria-pressed={on}
      onClick={() => b.toggle(mark)}
    >
      <Icon name="bookmark" size={20} fill={on ? "currentColor" : undefined} />
    </button>
  );
}
