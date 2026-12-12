// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { compareForm, compareMarks, compareSame, COMPARE_WORDS, sameText } from "../../src/study";
import { Fragment, useEffect, useState } from "react";
import { Token } from "../../src/esword";
import { api, Module, save, saved, useLibraryKey, Verse } from "./api";
import { Icon } from "./icons";

/** The Bibles Compare starts with: the desktop's too (study.ts). */
export { COMPARE_DEFAULT } from "../../src/study";

/** A Bible's words of the verse as Compare compares them; none where it hasn't the verse. */
const words = (ts: Token[] | undefined) => (ts?.length ? ts.filter((t) => t.word).map((t) => compareForm(t.text)) : undefined);

/** Each Bible's verses of a chapter, from the last copy at once and then from the module. */
export function useChapters(ids: string[], l: { book: number; chapter: number }) {
  const lib = useLibraryKey();
  const [map, setMap] = useState<Map<string, Verse[]>>(new Map());
  const key = ids.join(",");
  useEffect(() => {
    let live = true;
    const start = new Map(ids.map((id) => [id, saved<Verse[]>(`ch.${id}.${l.book}.${l.chapter}`, [])]));
    setMap(start);
    for (const id of ids)
      api
        .chapter(id, l.book, l.chapter)
        .then((vs) => live && setMap((m) => new Map(m).set(id, vs)))
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [key, l.book, l.chapter, lib]); // eslint-disable-line react-hooks/exhaustive-deps
  return map;
}

export function CompareView({
  bibles,
  ids,
  tokensOf,
  diff,
  onDiff,
  active,
  onWord,
  onEdit,
  said,
}: {
  bibles: Module[];
  ids: string[];
  /** A Bible's tokens for the verse (with borrowed Strong's numbers where it has none). */
  tokensOf: (id: string) => Token[] | undefined;
  diff: boolean;
  onDiff: (on: boolean) => void;
  /** The tapped word, to mark. */
  active?: { bible: string; i: number };
  onWord: (bible: string, i: number) => void;
  onEdit: () => void;
  /** Reading aloud: the Bible being read and the word in the verse, marked as on the other reading pages. */
  said?: { bible: string; at: number };
}) {
  // Differences as the desktop marks them (study.ts): each Bible's from the first, the first's from the second.
  const all = ids.map((id) => tokensOf(id));
  const ws = all.map(words);
  const marks = diff ? compareMarks(ws) : [];
  const abbrev = (id: string | undefined) => (id ? bibles.find((b) => b.id === id)?.abbrev || id.toUpperCase() : "");
  // Strong's numbers after their words, in the Bibles that have them: a switch, as on the desktop.
  const [nums, setNums] = useState<boolean>(() => saved("compareNums", true));
  useEffect(() => save("compareNums", nums), [nums]);
  const numbered = ids.some((id) => bibles.find((b) => b.id === id)?.strongs);
  return (
    <>
      <div className="cmpbar">
        <span className="m" style={{ flex: 1 }}>
          {ids.length} translations ·{" "}
          <button className="link" onClick={onEdit}>
            Edit
          </button>
        </span>
        <label className="switch">
          {COMPARE_WORDS.diff}
          <input type="checkbox" checked={diff} onChange={(e) => onDiff(e.target.checked)} />
          <span className="knob" aria-hidden="true" />
        </label>
        {numbered && (
          <label className="switch">
            {COMPARE_WORDS.nums}
            <input type="checkbox" checked={nums} onChange={(e) => setNums(e.target.checked)} />
            <span className="knob" aria-hidden="true" />
          </label>
        )}
      </div>
      <div className="cmp">
        {ids.map((id, n) => {
          const m = bibles.find((b) => b.id === id);
          const ts = all[n];
          const d = marks[n] ?? null;
          // The card of the Bible being read (the KJV's for the KJV+, the same text) marks the word.
          const reading = said && sameText(said.bible, id) ? said.at : undefined;
          const showNums = nums && !!m?.strongs;
          return (
            <div key={id} className="card">
              <p className={`abbr ${n === 0 ? "base" : ""}`}>
                {abbrev(id)}
                {diff && n > 0 && <span className="vs"> · {COMPARE_WORDS.vs(abbrev(ids[0]))}</span>}
              </p>
              {!ts ? (
                <p className="empty">Opening…</p>
              ) : !ts.length ? (
                <p className="empty">Not in this translation.</p>
              ) : (
                <p className="text ctext">
                  {ts.map((t, i) => {
                    if (t.note) return null;
                    if (!t.word) return <span key={i}>{t.italic ? <i>{t.text}</i> : t.text}</span>;
                    const now = reading !== undefined && reading >= t.at && reading < t.at + t.text.length;
                    const cls = [
                      d?.has(t.wi) && !now ? "diff" : "",
                      active?.bible === id && active.i === i ? "w on" : "",
                      now ? "said" : "",
                    ]
                      .join(" ")
                      .trim();
                    return (
                      <Fragment key={i}>
                        <span className={cls || undefined} onClick={() => onWord(id, i)}>
                          {t.italic ? <i>{t.text}</i> : t.text}
                        </span>
                        {/* As on the desktop: a number after the last word of its group, without its G or H. */}
                        {showNums &&
                          t.showNums?.map((num) => (
                            <span key={num} className="sn" onClick={() => onWord(id, i)}>
                              {num.slice(1)}
                            </span>
                          ))}
                      </Fragment>
                    );
                  })}
                </p>
              )}
              {diff && compareSame(ws, marks, n) && <p className="same">{COMPARE_WORDS.same(abbrev(ids[0]))}</p>}
            </div>
          );
        })}
        <p className="hint" style={{ marginTop: 8 }}>
          Swipe, or ‹ ›, for the next verse.
        </p>
      </div>
    </>
  );
}

/** Which Bibles Compare shows, in order. */
export function CompareEdit({
  bibles,
  ids,
  onChange,
  onClose,
}: {
  bibles: Module[];
  ids: string[];
  onChange: (ids: string[]) => void;
  onClose: () => void;
}) {
  // At least one stays ticked: Compare with none has nothing to show (and a blank screen was all it gave).
  const toggle = (id: string) => {
    if (ids.includes(id) && ids.length === 1) return;
    onChange(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  };
  useEffect(() => save("compare", ids), [ids]);
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section className="sheet picker" aria-label="Bibles to compare">
        <div className="grab" onClick={onClose}>
          <span />
        </div>
        <div className="shead">
          <h2 style={{ flex: 1 }}>Compare</h2>
          <button className="done" onClick={onClose}>
            Done
          </button>
        </div>
        <div className="sbody">
          <div className="list">
            {bibles.map((b) => (
              <button key={b.id} className={`row ${ids.includes(b.id) ? "on" : ""}`} onClick={() => toggle(b.id)}>
                <span className="grow">{b.title}</span>
                <span className="m">{b.abbrev}</span>
                <span style={{ width: 18, color: "var(--accent)", display: "flex" }}>
                  {ids.includes(b.id) && <Icon name="check" size={18} />}
                </span>
              </button>
            ))}
          </div>
          <p className="m" style={{ marginTop: 12 }}>
            Shown in the order you tick them; at least one stays ticked. Differences are marked against the first, and the first's against
            the second.
          </p>
        </div>
      </section>
    </>
  );
}
