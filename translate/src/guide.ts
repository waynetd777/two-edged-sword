// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A help guide's Markdown in pieces: each heading, paragraph, list item, quote and table cell, with
// where it is in the file. A translation has the English guide's pieces in the same order, so a piece
// is named by its English, and changing one leaves the rest of the file as it is.
// The page, tools/translate_apply.ts and tools/translate_test.ts share this.

export interface Piece {
  kind: "h1" | "h2" | "h3" | "p" | "li" | "quote" | "cell";
  /** Its words on one line, with their Markdown but not what makes it a heading or list item. */
  text: string;
  from: number;
  to: number;
  /** Shown on this system only. */
  only?: string;
  /** In a table: the first cell of its row. */
  row?: boolean;
  /** A list item's bullet or number. */
  mark?: string;
  /** The first item of its list. */
  first?: boolean;
}

/** The guides, as the page lists them, and where each file is; `lang` is none for the English. */
export const GUIDES = [
  "features",
  "getting-started",
  "reading",
  "study",
  "manuscripts",
  "journal",
  "quiet-time",
  "prayer",
  "ask",
  "library",
  "phone",
] as const;
export type GuideId = (typeof GUIDES)[number];
export const guidePath = (id: GuideId, lang?: string) =>
  id === "phone" ? `mobile/docs/${lang ? `${lang}/` : ""}guide.md` : `docs/${lang ? `${lang}/` : ""}${id}.md`;

export const SYSTEMS = ["mac", "windows", "ios", "android", "github"];

/** Lines the help doesn't show, as in src/guides.ts. */
const dropped = (l: string) =>
  l.startsWith("<!-- source:") ||
  l.includes("images/") ||
  /^\s*<\/?(sub|table|tr|td)\b/.test(l) ||
  /^\[[^\]]+\]\(#[\w-]+\)( · \[[^\]]+\]\(#[\w-]+\))*( ·)?$/.test(l.trim());
const LIST = /^\s*([-*]|\d+\.)\s+/;

export function pieces(md: string): Piece[] {
  const out: Piece[] = [];
  /** The piece the next line may go on. */
  let open: Piece | null = null;
  let only: string | undefined;
  let inTable = false;
  let inList = false;
  let at = 0;
  for (const line of md.split("\n")) {
    const start = at;
    at += line.length + 1;
    const end = start + line.trimEnd().length;
    const mark = /^<!-- (\/?)(\w+) -->\s*$/.exec(line);
    if (mark && SYSTEMS.includes(mark[2])) {
      only = mark[1] ? undefined : mark[2];
      continue;
    }
    if (dropped(line) || only === "github") continue;
    const add = (kind: Piece["kind"], skip: number, more?: Partial<Piece>) => {
      open = { kind, text: line.slice(skip).trim(), from: start + skip, to: end, ...(only ? { only } : {}), ...more };
      out.push(open);
    };
    // A table may be set in, under a list item.
    const table = /^\s*\|/.test(line);
    if (!table) inTable = false;
    const h = /^(#{1,3}) +/.exec(line);
    const li = LIST.exec(line);
    if (!li && !/^\s+\S/.test(line)) inList = false;
    if (!line.trim()) open = null;
    else if (h) {
      add(`h${h[1].length}` as Piece["kind"], h[0].length);
      open = null;
    } else if (table) {
      if (!(inTable && /^\s*\|[\s|:-]+\|?$/.test(line)))
        for (const [i, m] of [...line.matchAll(/\|((?:\\\||[^|])*)(?=\|)/g)].entries()) {
          const lead = m[1].length - m[1].trimStart().length;
          const from = start + m.index + 1 + lead;
          const text = m[1].trim();
          out.push({ kind: "cell", text, from, to: from + text.length, ...(only ? { only } : {}), ...(i ? {} : { row: true }) });
        }
      inTable = true;
      open = null;
    } else if (li) {
      add("li", li[0].length, { mark: li[1], ...(inList ? {} : { first: true }) });
      inList = true;
    } else if (line.startsWith(">")) {
      const skip = /^>\s?/.exec(line)![0].length;
      if (open && (open as Piece).kind === "quote") join(open, line.slice(skip), end);
      else add("quote", skip);
    } else if (open && ((open as Piece).kind === "p" || ((open as Piece).kind === "li" && /^\s/.test(line)))) join(open, line, end);
    else add("p", /^\s*/.exec(line)![0].length);
  }
  return out;
}
function join(p: Piece, line: string, end: number) {
  p.text += ` ${line.trim()}`;
  p.to = end;
}

/** A name for each piece: the guide and its English, numbered when the guide says it more than once. */
export function names(id: GuideId, english: Piece[]): string[] {
  const times = new Map<string, number>();
  return english.map((p) => {
    const n = (times.get(p.text) ?? 0) + 1;
    times.set(p.text, n);
    return `${id}\n${p.text}${n > 1 ? `\n${n}` : ""}`;
  });
}
export const guideOf = (name: string): GuideId | null => {
  const id = name.slice(0, Math.max(0, name.indexOf("\n")));
  return (GUIDES as readonly string[]).includes(id) ? (id as GuideId) : null;
};

/** The first place a translation's pieces stop matching the English guide's; none when all match. */
export function mismatch(english: Piece[], other: Piece[]): string | null {
  for (let i = 0; i < Math.max(english.length, other.length); i++) {
    const a = english[i],
      b = other[i];
    if (a?.kind !== b?.kind || a.row !== b.row || a.only !== b.only || !a.text !== !b.text)
      return `“${(a ?? b).text.slice(0, 60)}” (${a?.kind ?? "nothing"} in English, ${b?.kind ?? "nothing"} in the translation)`;
  }
  return null;
}

/** The file with some of its pieces' words changed, by their place in the list. */
export function change(md: string, ps: Piece[], to: Map<number, string>): string {
  for (const [i, text] of [...to].sort((a, b) => b[0] - a[0])) md = md.slice(0, ps[i].from) + text + md.slice(ps[i].to);
  return md;
}

const all = (s: string, re: RegExp) => [...s.matchAll(re)].map((m) => m[1]).sort();
const missing = (a: string[], b: string[]) => {
  const left = [...b];
  return a.filter((x) => {
    const i = left.indexOf(x);
    if (i >= 0) left.splice(i, 1);
    return i < 0;
  });
};
const LINKS = /\]\(([^)\s]+)\)/g;
const MARKS = /<!-- (\/?\w+) -->/g;
const CODE = /`([^`]+)`/g;

/** What would break the help, told as it's typed. */
export function guideProblems(kind: Piece["kind"], english: string, text: string): string[] {
  const out: string[] = [];
  if (english && !text.trim()) return ["Nothing written."];
  const links = all(english, LINKS),
    got = all(text, LINKS);
  for (const l of missing(links, got))
    out.push(`The link to (${l}) is missing. Keep what’s in the round brackets as it is, and translate what’s in the square ones.`);
  for (const l of missing(got, links)) out.push(`The English has no link to (${l}).`);
  const marks = all(english, MARKS),
    gotMarks = all(text, MARKS);
  if (missing(marks, gotMarks).length || missing(gotMarks, marks).length)
    out.push(`Keep these as they are: ${[...english.matchAll(MARKS)].map((m) => m[0]).join(" ") || "none, as in the English"}.`);
  if ((text.match(/\*\*/g) ?? []).length % 2) out.push("A ** has no partner: bold words have two stars on each side.");
  if (/\n/.test(text)) out.push("Keep it on one line.");
  if (kind === "cell" && /(?<!\\)\|/.test(text)) out.push("A | ends the table’s cell: write \\| for one.");
  if (kind === "p" && (/^(#{1,6} |[|>])/.test(text) || LIST.test(text) || dropped(text)))
    out.push("It can’t start as a heading, list or table does.");
  return out;
}

/** Advice: `bold` gives the app's own word for a button or setting, when the English bolds one. */
export function guideAdvice(english: string, text: string, bold: (label: string) => string | undefined): string[] {
  const out = missing(all(english, CODE), all(text, CODE)).map((c) => `\`${c}\` is usually kept as it is.`);
  for (const label of new Set(all(english, /\*\*([^*]+)\*\*/g))) {
    const word = bold(label);
    if (word && !text.toLowerCase().includes(word.toLowerCase())) out.push(`The app’s word for ${label} is “${word}”.`);
  }
  return out;
}

/** A translated guide with a translator's changes, by name. Throws, saying why, rather than write a guide the help can't show. */
export function applyGuide(
  id: GuideId,
  english: string,
  translated: string,
  got: Record<string, string>,
): { md: string; changed: number; gone: string[] } {
  const en = pieces(english),
    tr = pieces(translated),
    ns = names(id, en);
  const off = mismatch(en, tr);
  if (off) throw new Error(`it doesn't line up with the English guide at ${off}`);
  const to = new Map<number, string>();
  const gone: string[] = [];
  for (const [name, text] of Object.entries(got)) {
    const i = ns.indexOf(name);
    // Its English has changed since, so this is a translation of something else now.
    if (i < 0) {
      gone.push(name);
      continue;
    }
    const bad = guideProblems(en[i].kind, en[i].text, text);
    if (bad.length) throw new Error(`“${en[i].text.slice(0, 60)}”: ${bad.join(" ")}`);
    to.set(i, text.trim());
  }
  const md = change(translated, tr, to);
  const after = pieces(md);
  if (mismatch(en, after) || after.some((p, i) => p.text !== (to.get(i) ?? tr[i].text)))
    throw new Error("the change didn't come out as asked");
  return { md, changed: to.size, gone };
}
