// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Which string each piece of the app's text came from. While the translation page runs the app,
// t() and pn() wrap what they return in marks that show nothing: an opening mark, the call's
// number in two more invisible characters, the opening mark again, the text, a closing mark. The
// frame (frame.ts) reads the marks from the page as React writes it, and takes them out.

const OPEN = "\u2063",
  CLOSE = "\u2064",
  ZERO = "\u2061",
  ONE = "\u2062";
const MARKS = /[\u2061-\u2064]/g;
const HEAD = /^\u2063([\u2061\u2062]+)\u2063/;

/** A tagged piece of text: which call made it, and where it is once the marks are out. */
export interface Span {
  id: number;
  from: number;
  to: number;
}

export const hasTags = (s: string) => s.includes(OPEN) || s.includes(CLOSE);

export const wrap = (id: number, text: string) =>
  OPEN + [...id.toString(2)].map((b) => (b === "1" ? ONE : ZERO)).join("") + OPEN + text + CLOSE;

/** The text without its marks, and its spans, a span inside another (a translated placeholder) after it.
 *  Text cut in the middle of a span (split at a placeholder) keeps the part it has. */
export function read(raw: string): { text: string; spans: Span[] } {
  const spans: Span[] = [];
  const open: Span[] = [];
  let text = "";
  for (let i = 0; i < raw.length;) {
    const c = raw[i];
    if (c === OPEN) {
      const m = HEAD.exec(raw.slice(i, i + 40));
      if (m) {
        const id = parseInt([...m[1]].map((x) => (x === ONE ? "1" : "0")).join(""), 2);
        const s = { id, from: text.length, to: -1 };
        spans.push(s);
        open.push(s);
        i += m[0].length;
        continue;
      }
    } else if (c === CLOSE) {
      const s = open.pop();
      if (s) s.to = text.length;
    }
    if (!/[\u2061-\u2064]/.test(c)) text += c;
    i++;
  }
  for (const s of open) s.to = text.length;
  return { text, spans };
}

export const strip = (s: string) => s.replace(MARKS, "");

/** The text with each outermost tagged piece made again by `make` (its string has changed). Text
 *  whose marks don't pair up is null: it was cut, so only the app can put it together again. */
export function remake(raw: string, make: (id: number) => string): string | null {
  let out = "",
    depth = 0;
  for (let i = 0; i < raw.length;) {
    const c = raw[i];
    const m = c === OPEN ? HEAD.exec(raw.slice(i, i + 40)) : null;
    if (m) {
      if (!depth++) out += make(parseInt([...m[1]].map((x) => (x === ONE ? "1" : "0")).join(""), 2));
      i += m[0].length;
      continue;
    }
    if (c === CLOSE) {
      if (--depth < 0) return null;
    } else if (!depth) out += c;
    i++;
  }
  return depth ? null : out;
}
