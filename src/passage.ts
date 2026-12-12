// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// What can be done with a passage chosen while reading, the same on the desktop and on phones and
// tablets, for the Bible and for books alike (CLAUDE.md, Four places). A passage is a run of verses in
// a Bible or a run of paragraphs in a book's chapter; this says which actions there are, and what each
// one makes of it: its name and label, its highlight keys, its bookmark, its journal note and the text
// copied. Only how the actions are shown stays with each app. Node-testable (tools/passage_test.ts).

import { fmtRef, type Ref } from "./bible.ts";
import { docHlKey, docLabel } from "./docref.ts";
import { markKey, type Mark } from "./sync.ts";

/** Verses `from`–`to` of a chapter, in a Bible. */
export interface VersePassage {
  kind: "verse";
  bible: string;
  /** The Bible's short name, for copied text ("KJV"). */
  abbrev?: string;
  book: number;
  chapter: number;
  from: number;
  to: number;
}

/** Paragraphs `from`–`to` (numbered as the desktop numbers them) of a book's chapter. */
export interface ParaPassage {
  kind: "para";
  module: string;
  /** The book's title, as journal labels name it. */
  book: string;
  chapter: string;
  docKind?: string;
  from: number;
  to: number;
}

export type Passage = VersePassage | ParaPassage;

/** Every action on a passage, in the order they're offered. */
export const ACTIONS = ["highlight", "bookmark", "note", "compare", "listen", "ask", "copy"] as const;
export type ActionId = (typeof ACTIONS)[number];

/** What an app does for each action: something, or null for one it leaves out on purpose (with a
 *  comment saying why). A new action fails to build in each app until it says which. */
export type ActionsFor<T> = { [K in ActionId]: T | null };

/** Whether an action means anything for a passage: Compare is the Bible's translations. */
export const applies = (a: ActionId, p: Passage) => a !== "compare" || p.kind === "verse";

/** The actions an app offers for a passage, in order. */
export const offered = <T>(p: Passage, mine: ActionsFor<T>) =>
  ACTIONS.filter((a) => applies(a, p) && mine[a] !== null).map((a) => ({ id: a, it: mine[a] as T }));

/** A verse passage as a reference: "John 3:16" or "John 3:16-18". */
export const passageRef = (p: VersePassage): Ref => ({
  book: p.book,
  chapter: p.chapter,
  verse: p.from,
  to: p.to !== p.from ? p.to : undefined,
});

/** What a passage is called in a button or a message: "John 3:16", "paragraph 4", "paragraphs 4–6". */
export const passageName = (p: Passage) =>
  p.kind === "verse" ? fmtRef(passageRef(p)) : p.from === p.to ? `paragraph ${p.from}` : `paragraphs ${p.from}–${p.to}`;

/** How a journal entry links to it: "John 3:16", or "Book › Chapter ¶4–6" (docref.ts). */
export const passageLabel = (p: Passage) => (p.kind === "verse" ? fmtRef(passageRef(p)) : docLabel(p.book, p.chapter, p.from, p.to));

/** Its highlights' keys, one per verse ("43.3.16") or paragraph ("doc|module|chapter|4"). */
export function hlKeys(p: Passage): string[] {
  const out: string[] = [];
  for (let n = p.from; n <= p.to; n++) out.push(p.kind === "verse" ? `${p.book}.${p.chapter}.${n}` : docHlKey(p.module, p.chapter, n));
  return out;
}

/** Its bookmark, as sync stores it. A book's bookmark is on its first paragraph, as the desktop's is. */
export const passageMark = (p: Passage, created: string): Mark =>
  p.kind === "verse"
    ? { book: p.book, chapter: p.chapter, verse: p.from, ...(p.to !== p.from ? { to: p.to } : {}), bible: p.bible, created }
    : { module: p.module, title: p.chapter, para: p.from, ...(p.docKind ? { kind: p.docKind } : {}), created };

/** Which bookmark is this passage's: compared with markKey of each bookmark, as sync turns it. */
export const passageMarkKey = (p: Passage) => markKey(passageMark(p, ""));

/** The text copied and what's said when it is. `texts` are the passage's verses or paragraphs as plain
 *  text, in order; `numbers` puts each verse's number before it. */
export function copyOf(p: Passage, texts: string[], numbers = false): { text: string; said: string } {
  if (p.kind === "verse") {
    const body = texts.map((t, i) => (numbers ? `${p.from + i} ` : "") + t).join(" ");
    return {
      text: `${body}\n${passageLabel(p)} ${p.abbrev ?? ""}`.trim(),
      said: `Copied ${passageLabel(p)}${numbers ? " with verse numbers" : ""}`,
    };
  }
  return {
    text: `${texts.join("\n\n")}\n— ${passageLabel(p)}`,
    said: `Copied ${p.from === p.to ? "paragraph" : "paragraphs"} ${p.from}${p.to !== p.from ? `–${p.to}` : ""}`,
  };
}

/** A new journal entry on it: linked to it, and for a book quoting it, as its title says where from. */
export function noteOf(p: Passage, texts: string[]): { verses: string[]; title?: string; body?: string } {
  if (p.kind === "verse") return { verses: [passageLabel(p)] };
  return {
    verses: [passageLabel(p)],
    title: `${p.chapter} ¶${p.from}${p.to !== p.from ? `–${p.to}` : ""}`,
    body: `${texts.map((t) => `> ${t}`).join("\n>\n")}\n\n`,
  };
}

/** A tap on verse or paragraph `n` with `run` chosen, on a phone: next to the run it grows it, on
 *  the chosen one alone it lets it go (null), anywhere else it chooses just that one. */
export function tapRun(run: { from: number; to: number } | null, n: number): { from: number; to: number } | null {
  if (!run) return { from: n, to: n };
  if (n === run.to + 1) return { from: run.from, to: n };
  if (n === run.from - 1) return { from: n, to: run.to };
  if (run.from === run.to && n === run.from) return null;
  return { from: n, to: n };
}
