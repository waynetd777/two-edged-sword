// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Bookmarks and the places read lately, kept on the phone: a verse (in the Bible it was read in) or a
// book's chapter, as the desktop's sidebar has them.

import { useSyncExternalStore } from "react";
import { save, saved } from "./api";
import { markKey, RECENT_MAX, type Mark as SyncMark } from "../../src/sync";
import { toggled } from "../../src/marks";

export interface Mark {
  /** A verse (or, from the desktop, verses or a chapter)... */
  ref?: { book: number; chapter: number; verse: number; to?: number };
  bible?: string;
  /** ...or a book's chapter: from the desktop, a paragraph of it (`para`), and the kind of book. */
  doc?: { module: string; chapter: string; title: string; para?: number; kind?: string };
  at: string;
}

let marks: Mark[] = saved<Mark[]>("bookmarks", []);
let recent: Mark[] = saved<Mark[]>("recent", []);
let version = 0;
const watchers = new Set<() => void>();
const changed = () => {
  version++;
  watchers.forEach((w) => w());
};

/** A bookmark as sync keeps it (and passage.ts compares): a book's whole chapter is paragraph 0. */
export const syncMark = (m: Mark): SyncMark =>
  m.doc
    ? { module: m.doc.module, title: m.doc.chapter, para: m.doc.para ?? 0, ...(m.doc.kind ? { kind: m.doc.kind } : {}), created: m.at }
    : {
        book: m.ref!.book,
        chapter: m.ref!.chapter,
        ...(m.ref!.verse ? { verse: m.ref!.verse } : {}),
        ...(m.ref!.to && m.ref!.to !== m.ref!.verse ? { to: m.ref!.to } : {}),
        bible: m.bible ?? "",
        created: m.at,
      };
/** The same bookmark: the same place, as sync tells them apart (a run of verses differs from its first). */
const same = (a: Mark, b: Mark) => markKey(syncMark(a)) === markKey(syncMark(b));
/** The same chapter: what Recent keeps one of. */
const sameChapter = (a: Mark, b: Mark) =>
  a.doc || b.doc
    ? a.doc?.module === b.doc?.module && a.doc?.chapter === b.doc?.chapter
    : a.ref?.book === b.ref?.book && a.ref?.chapter === b.ref?.chapter;

export const bookmarks = {
  list: () => marks,
  /** Both lists at once, from a sync (phoneSync.ts). */
  replace(m: Mark[], r: Mark[]) {
    marks = m;
    recent = r;
    save("bookmarks", marks);
    save("recent", recent);
    changed();
  },
  subscribe(f: () => void) {
    watchers.add(f);
    return () => {
      watchers.delete(f);
    };
  },
  recent: () => recent,
  has: (m: Omit<Mark, "at">) => marks.some((x) => same(x, { ...m, at: "" })),
  /** Whether a bookmark has this sync key (passage.ts passageMarkKey). */
  hasKey: (k: string) => marks.some((x) => markKey(syncMark(x)) === k),
  toggle(m: Omit<Mark, "at">) {
    const full = { ...m, at: new Date().toISOString() };
    marks = toggled(marks, full, (x) => markKey(syncMark(x)));
    save("bookmarks", marks);
    changed();
  },
  remove(m: Mark) {
    marks = marks.filter((x) => x !== m);
    save("bookmarks", marks);
    changed();
  },
  /** A place read: first in Recent, once per chapter, as many as the desktop keeps. */
  visited(m: Omit<Mark, "at">) {
    const full = { ...m, at: new Date().toISOString() };
    recent = [full, ...recent.filter((x) => !sameChapter(x, full))].slice(0, RECENT_MAX);
    save("recent", recent);
    changed();
  },
};

export function useBookmarks() {
  useSyncExternalStore(
    (f) => {
      watchers.add(f);
      return () => watchers.delete(f);
    },
    () => version,
  );
  return bookmarks;
}
