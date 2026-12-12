// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Bookmarks and highlights, as both apps keep them (CLAUDE.md, Four places): the highlight colours,
// their order, dots and names; changing highlights; toggling a bookmark; which verses a bookmark covers.
// Each app keeps its own list where it keeps it (the desktop's files, the phone's storage), in the shape
// sync knows (sync.ts Mark), and does these the same way through here. Node-testable (tools/marks_test.ts).

import type { Mark } from "./sync.ts";

export type HlColor = "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "grey";
/** The colours, in the order every picker shows them. */
export const HL_COLOURS: HlColor[] = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "grey"];
/** Each colour as its dot in a picker. */
export const HL_DOT: Record<HlColor, string> = {
  red: "#e59a92",
  orange: "#efb97e",
  yellow: "#e9d271",
  green: "#a9cf9f",
  teal: "#8fcfc6",
  blue: "#9fc0e6",
  purple: "#c1a9e3",
  grey: "#aab3bf",
};
/** Highlights saved before there were eight colours. */
export const hlName = (c: string): HlColor => (c === "gold" ? "yellow" : c === "rose" ? "red" : (c as HlColor));
/** A colour's name in a picker: the user's name for it (the desktop's Settings › Highlights), or the colour. */
export const hlLabel = (c: HlColor, names?: Partial<Record<HlColor, string>>) => names?.[c]?.trim() || c[0].toUpperCase() + c.slice(1);

/** A verse's highlight key ("43.3.16"); a book's paragraph's is docref.ts docHlKey. */
export const vkey = (b: number, c: number, v: number) => `${b}.${c}.${v}`;

/** The highlights with `keys` set to a colour, or cleared (null): a new record, the old one unchanged. */
export function withHighlights<C extends string>(h: Record<string, C>, keys: string[], c: C | null): Record<string, C> {
  const n = { ...h };
  for (const k of keys) {
    if (c) n[k] = c;
    else delete n[k];
  }
  return n;
}

/** A bookmark toggled: those already there with the same key (sync's markKey) go, else `item` is added
 *  first. `key` turns an app's own bookmark into its sync key. */
export function toggled<T>(list: T[], item: T, key: (x: T) => string): T[] {
  const k = key(item);
  return list.some((x) => key(x) === k) ? list.filter((x) => key(x) !== k) : [item, ...list];
}

/** Whether a bookmark covers a verse: one on it, or on a run of verses it's in. */
export const covers = (m: Mark, book: number, chapter: number, verse: number) =>
  !("module" in m) && m.book === book && m.chapter === chapter && verse >= (m.verse ?? 0) && verse <= (m.to ?? m.verse ?? 0);
