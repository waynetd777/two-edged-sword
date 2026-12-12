// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { Ref } from "../../src/bible";
import { tapWord } from "./WordSheet";
import { useSaidWord } from "./saidWord";
import { docSegments, plainText, renderHtml, titleSkip } from "../../src/esword";
import { api, Article } from "./api";
import { useBookmarks } from "./bookmarks";
import { Icon } from "./icons";
import { dayTitle, today } from "../../src/plans";

/** Which books are devotionals (their "chapters" are days), told by Read from the module list. */
const devotionals = new Set<string>();
export const setDevotionals = (ids: string[]) => {
  devotionals.clear();
  ids.forEach((i) => devotionals.add(i));
};
export const isDevotional = (module: string) => devotionals.has(module);

/** Today as a devotional's day title ("November 6"), the reading day turning at 4am as on the desktop. */
export const todayTitle = () => dayTitle(today());

/** A book's chapters (a devotional's days), asked once per book. */
const titles = new Map<string, Promise<string[]>>();
export const bookTitles = (module: string) => {
  let p = titles.get(module);
  if (!p) {
    p = (isDevotional(module) ? api.devotionTitles(module) : api.referenceTitles(module)).catch(() => {
      titles.delete(module);
      return [] as string[];
    });
    titles.set(module, p);
  }
  return p;
};

/** A book's chapter (a devotional's day) as HTML; null when it has none. */
export const docHtml = (module: string, chapter: string): Promise<string | null> =>
  isDevotional(module) ? api.devotion(module, chapter) : api.article("reference", module, chapter).then((a) => a?.html ?? null);

/** A chapter's paragraphs as they're shown and read, each with its number as the desktop numbers it:
 *  the first left out when it's only the chapter's own title (esword.tsx titleSkip), which the page
 *  shows above it and Listen announces, its number kept. Listen's ids are these numbers too. */
export function docParas(html: string, chapter: string): { n: number; html: string }[] {
  const segs = docSegments(html);
  return segs.slice(titleSkip(segs, chapter)).map((h, i, all) => ({ n: segs.length - all.length + i + 1, html: h }));
}

/** A chapter of a book (Josephus, Larkin…) in the reading page, its pictures opening full screen. */
export function DocView({
  module,
  title,
  chapter,
  onRef,
  onImage,
  onChapter,
  noted,
  onNote,
  reading,
  readingAt,
  sel,
  onPick,
  onChoose,
  texts,
  marks,
  goPara,
}: {
  /** A paragraph to bring into view and choose once the chapter is in (a bookmark on it); `k` tells
   *  one ask from the next. */
  goPara?: { n: number; k: number } | null;
  /** The paragraph chosen (numbered as shown), for the highlighter, bookmark and note buttons. */
  sel?: { from: number; to: number } | null;
  /** A tap on paragraph `n` (Read grows the run or starts again, passage.ts tapRun). */
  onPick?: (n: number) => void;
  /** Paragraph `n` alone chosen: opened from a bookmark on it. */
  onChoose?: (n: number) => void;
  /** Filled with the chosen paragraphs' plain text, by number, for copying and notes (as the desktop's). */
  texts?: { current: (from: number, to: number) => string[] };
  /** Each paragraph's colour, and whether it's bookmarked or in the journal, by its number. */
  marks?: (n: number) => { hl?: string; bookmarked?: boolean; noted?: boolean };
  /** The paragraph being read aloud (from 1), to mark. */
  reading?: number;
  /** ...and the word in it: its character in the paragraph's plain text. */
  readingAt?: number;
  module: string;
  title: string;
  chapter: string;
  onRef: (r: Ref) => void;
  onImage: (src: string) => void;
  onChapter: (c: string) => void;
  /** Whether the journal has entries on this chapter, and what its note button does. */
  noted: boolean;
  onNote: () => void;
}) {
  const [a, setA] = useState<Article | null | undefined>(undefined);
  /** Which chapter `a` is, as it's still the last one for a moment after the chapter changes. */
  const loadedFor = useRef("");
  const [list, setList] = useState<string[]>([]);
  const b = useBookmarks();
  /** A devotional's days are readings, a book's are chapters: the desktop's word for each. */
  const unit = isDevotional(module) ? "reading" : "chapter";
  const mark = { doc: { module, chapter, title, kind: isDevotional(module) ? "devotional" : "reference" } };
  const marked = b.has(mark);
  useEffect(() => {
    let live = true;
    setA(undefined);
    (isDevotional(module)
      ? api.devotion(module, chapter).then((html) => (html ? { module, title, topic: chapter, html } : null))
      : api.article("reference", module, chapter)
    )
      .then((x) => {
        if (!live) return;
        setA(x);
        loadedFor.current = `${module}|${chapter}`;
      })
      .catch(() => live && setA(null));
    bookTitles(module).then((t) => live && setList(t));
    return () => {
      live = false;
    };
    // The title goes with the module, so it doesn't ask again on its own.
  }, [module, chapter]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = list.indexOf(chapter);
  // The word being read, marked and followed as in a journal entry (saidWord.ts).
  const body = useRef<HTMLDivElement>(null);
  const { said, behind } = useSaidWord(
    () => {
      const el = reading ? body.current?.querySelector(`[data-para="${reading}"] > .dtext`) : null;
      return { el, behindFrom: el, overFrom: body.current };
    },
    readingAt,
    [reading, a],
  );
  const next = at >= 0 ? list[at + 1] : undefined;
  // Opened from a bookmark on a paragraph: scrolled to it and chosen, once, when the chapter is in.
  const went = useRef(0);
  useEffect(() => {
    if (!a || !goPara || went.current === goPara.k || loadedFor.current !== `${module}|${chapter}`) return;
    went.current = goPara.k;
    requestAnimationFrame(() => {
      body.current?.querySelector(`[data-n="${goPara.n}"]`)?.scrollIntoView({ block: "center" });
      onChoose?.(goPara.n);
    });
  }, [a, goPara]); // eslint-disable-line react-hooks/exhaustive-deps
  // The paragraphs, parsed and drawn once per chapter: Listen re-renders this for every word it reads,
  // and a long chapter (Larkin's run to megabytes) took longer to draw than a word takes to say, so the
  // marked word fell further and further behind on a slower tablet. The callbacks are read through a
  // ref, as Read passes new ones each time.
  const cb = useRef({ onRef, onImage });
  cb.current = { onRef, onImage };
  const paras = useMemo(() => {
    if (!a) return [];
    const segs = docParas(a.html, chapter);
    const handlers = { onRef: (r: Ref) => cb.current.onRef(r), onImage: (src: string) => cb.current.onImage(src) };
    // Numbered as the desktop numbers them (DocReader), a title paragraph left out still counted, so a
    // paragraph's number is the same on every device.
    // A paragraph that's one <p> is shown inline, so its highlight follows the lines, as on the desktop.
    const inline = (h: string) => /^\s*<p[\s>]/i.test(h) && (h.match(/<p[\s>]/gi)?.length ?? 0) === 1 && !/<(img|table|div|ul|ol)/i.test(h);
    if (texts) texts.current = (from, to) => segs.filter((s) => s.n >= from && s.n <= to).map((s) => plainText(s.html));
    return segs.map((s) => ({ n: s.n, el: renderHtml(s.html, handlers), inl: inline(s.html) }));
  }, [a, chapter]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <p className="sub" style={{ margin: "0 0 4px" }}>
        {title}
      </p>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 16 }}>
        <h1 className="title" style={{ flex: 1 }}>
          {chapter}
        </h1>
        <button
          className={`bmk ${marked ? "on" : ""}`}
          aria-label={marked ? "Remove the bookmark" : `Bookmark this ${unit}`}
          aria-pressed={marked}
          onClick={() => b.toggle(mark)}
        >
          <Icon name="bookmark" size={22} fill={marked ? "currentColor" : undefined} />
        </button>
        {/* Notes on the whole chapter, as the desktop's Notes tab has them: its entries, or a new one. */}
        <button
          className={`bmk ${noted ? "on" : ""}`}
          aria-label={noted ? `Journal entries on this ${unit}` : `Write in the journal on this ${unit}`}
          onClick={onNote}
        >
          <Icon name="note" size={22} />
        </button>
      </div>
      {a === undefined ? (
        <p className="loading">Opening…</p>
      ) : !a ? (
        <p className="loading">This {unit} isn’t in the book.</p>
      ) : (
        // In paragraphs, as Listen reads it, so the one being read can be marked and followed.
        <div className="prose doc" ref={body} onClick={tapWord(`${title}, ${chapter}`)}>
          {said && (
            <span
              className="said saidbox"
              aria-hidden="true"
              style={{ left: said.left, top: said.top, minWidth: said.width, height: said.height, font: said.font }}
            >
              {said.text}
            </span>
          )}
          {paras.map((p) => {
            const n = p.n;
            const m = marks?.(n) ?? {};
            return (
              <div
                key={n}
                data-para={n}
                data-n={n}
                className={`dpara ${reading === n ? "speaking" : ""} ${sel && n >= sel.from && n <= sel.to ? "sel" : ""} ${m.hl ? "hl" : ""}`}
                style={m.hl ? ({ "--hl": m.hl } as CSSProperties) : undefined}
                // A tap on the paragraph (not a link or a picture) chooses it, as a tap on a verse does.
                onClick={(e) => !(e.target as HTMLElement).closest("a, img, .ref, button") && onPick?.(n)}
              >
                <span className="vnum dnum" aria-hidden="true">
                  {m.bookmarked && (
                    <span className="ribbon">
                      <Icon name="bookmark" size={11} fill="currentColor" />
                    </span>
                  )}
                  {m.noted && (
                    <span className="ribbon">
                      <Icon name="note" size={11} />
                    </span>
                  )}
                  {n}
                </span>
                <div className={`dtext ${p.inl ? "inl" : ""}`}>
                  {reading === n && behind.map((b, j) => <span key={j} className="saidbg" style={b} aria-hidden="true" />)}
                  <span className="pen">{p.el}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {next && a && (
        <button className="next" onClick={() => onChapter(next)}>
          <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>
            <span className="lab">Next {unit}</span>
            <span className="ref">{next}</span>
          </span>
          <span className="go" aria-hidden="true">
            ›
          </span>
        </button>
      )}
    </>
  );
}
