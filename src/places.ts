// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A map's places, the same on every device (CLAUDE.md, Four places): read from the HTML image map its picture
// carries (tools/maps/build.py writes one), which maps suit a verse, and a place's verses as its card lists them.

import { fmtRef, parseRef, type Ref } from "./bible.ts";

export interface Place {
  name: string;
  /** Whether its site is known; else the card says "Site uncertain". */
  sure: boolean;
  /** Centre and radius of the target, in the picture's own pixels. */
  x: number;
  y: number;
  r: number;
  /** The box of the place's name on the map, in the same pixels. */
  label?: [number, number, number, number];
  refs: Ref[];
}

/** One <area> as a place, given its attributes: only a circle with verses (data-refs), so a module's other
 *  image maps (links to elsewhere) are left alone. */
export function areaPlace(attr: (name: string) => string | null | undefined): Place | null {
  const refs = (attr("data-refs") || "")
    .split(";")
    .map((t) => parseRef(t))
    .filter((r): r is Ref => !!r);
  const c = (attr("coords") || "").split(",").map(Number);
  if (!refs.length || (attr("shape") || "").toLowerCase() !== "circle" || c.length !== 3 || c.some(isNaN)) return null;
  const l = (attr("data-label") || "").split(",").map(Number);
  return {
    name: attr("title") || attr("alt") || "",
    sure: attr("data-sure") !== "0",
    x: c[0],
    y: c[1],
    r: c[2],
    label: l.length === 4 && !l.some(isNaN) ? (l as [number, number, number, number]) : undefined,
    refs,
  };
}

/** The places of the image map an <img usemap="#name"> element points to. */
export function imagePlaces(img: Element): Place[] {
  const name = (img.getAttribute("usemap") || "").replace(/^#/, "");
  if (!name) return [];
  const map = Array.from(img.ownerDocument.getElementsByTagName("map")).find((m) => m.getAttribute("name") === name);
  if (!map) return [];
  return Array.from(map.getElementsByTagName("area"))
    .map((a) => areaPlace((k) => a.getAttribute(k)))
    .filter((p): p is Place => !!p);
}

const ENTITY: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
const unescape = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITY[e] ?? all),
  );
/** A tag's attribute, read from its text. */
const tagAttr = (tag: string) => (name: string) => {
  const m = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"));
  return m ? unescape(m[1] ?? m[2]) : null;
};

/** A page's pictures (those held in the page itself) and each one's places, in order. Read with patterns
 *  rather than parsed: the pictures are megabytes of base64. */
export function pagePictures(html: string): { src: string; places: Place[] }[] {
  const maps = new Map<string, Place[]>();
  for (const m of html.matchAll(/<map\b([^>]*)>([\s\S]*?)<\/map>/gi)) {
    const name = tagAttr(m[1])("name");
    if (!name || maps.has(name)) continue;
    maps.set(
      name,
      Array.from(m[2].matchAll(/<area\b[^>]*>/gi), (a) => areaPlace(tagAttr(a[0]))).filter((p): p is Place => !!p),
    );
  }
  const out: { src: string; places: Place[] }[] = [];
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const attr = tagAttr(m[0]);
    const src = attr("src") || "";
    if (!src.startsWith("data:image/")) continue;
    out.push({ src, places: maps.get((attr("usemap") || "").replace(/^#/, "")) ?? [] });
  }
  return out;
}

export interface VerseAt {
  book: number;
  chapter: number;
  verse: number;
}

/** Whether a place's reference names this verse: the verse itself, or a run of verses it lies in. */
export const namesVerse = (r: Ref, at: VerseAt) =>
  r.book === at.book && r.chapter === at.chapter && r.verse !== undefined && r.verse <= at.verse && (r.to ?? r.verse) >= at.verse;

/** The places a verse names. */
export const placesIn = (places: Place[], at: VerseAt) => places.filter((p) => p.refs.some((r) => namesVerse(r, at)));

/** The maps that suit a verse, best first: those marking a place the verse names, then its chapter's places,
 *  then those whose title suits the book (`hint`, study.ts mapHint). Maps with none of these are left out. */
export function rankMaps<T extends { title: string; places: Place[] }>(maps: T[], at: VerseAt, hint: RegExp): T[] {
  const score = (m: T) =>
    placesIn(m.places, at).length * 100 +
    m.places.filter((p) => p.refs.some((r) => r.book === at.book && r.chapter === at.chapter)).length +
    (hint.test(m.title) ? 0.5 : 0);
  return maps
    .map((m, i) => ({ m, i, s: score(m) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.m);
}

/** A place's verses by book, as its card lists them: "Genesis 12:8, 13:3", "Joshua 7:2". */
export function refsByBook(refs: Ref[]): Ref[][] {
  const books: Ref[][] = [];
  for (const r of refs) {
    const last = books[books.length - 1];
    if (last && last[0].book === r.book) last.push(r);
    else books.push([r]);
  }
  return books;
}

/** Under a place's name on its card: "Site uncertain · 3 verses". */
export const placeNote = (p: Place) => `${p.sure ? "" : "Site uncertain · "}${p.refs.length === 1 ? "1 verse" : `${p.refs.length} verses`}`;

/** A verse on a place's card: the first of a book in full ("Genesis 12:8"), the rest without the book ("13:3"). */
export const refInBook = (r: Ref, first: boolean) => (first ? fmtRef(r) : fmtRef(r).replace(/^.* (?=\d+:)/, ""));
