// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Study helps found the same way on every device (CLAUDE.md, Four places): which commentaries are
// cross-references, which maps suit a book, and which words differ between two Bibles in Compare.

/** Whether a commentary module is cross-references (the Treasury of Scripture Knowledge, OpenBible's),
 *  which get their own tab. Not "treasury" alone: Spurgeon's Treasury of David is a commentary. */
export const isXref = (c: { id: string; title: string }) =>
  c.id === "tsk" || c.id === "openbible_xref" || /treasury of scripture|cross-ref/i.test(c.title);

/** The cross-references shown, of the commentary modules there are: the Treasury of Scripture Knowledge and
 *  OpenBible's at most, in that order. Any other module stays among the commentaries. */
export function xrefModules<T extends { id: string; title: string }>(ms: T[]): T[] {
  const find = (id: string, title: RegExp) => ms.find((m) => m.id === id) ?? ms.find((m) => isXref(m) && title.test(m.title));
  const found = [find("tsk", /treasury/i), find("openbible_xref", /cross-ref/i)].filter((m): m is T => !!m);
  return found.filter((m, i) => found.indexOf(m) === i);
}

/** How many references a cross-reference note holds. */
export const xrefCount = (html: string | null | undefined) => (html?.match(/<ref[\s>]/g) || []).length;

/** With no cross-references for a verse: "None in the Treasury of Scripture Knowledge for this verse." */
export const noXrefs = (title: string | undefined) => `None in ${title ?? "your cross-references"} for this verse.`;

/** A commentary's name, short enough for a chip: "Barnes", "JFB", "Pulpit". */
export function short(c: { abbrev: string; title: string }): string {
  const a = c.abbrev.replace(/^(Albert|Adam|John|Matthew|Joseph|C\. ?I\.|F\. ?B\.) /, "");
  if (a === "Jamieson-Fausset-Brown") return "JFB";
  return a.length > 18 ? a.split(/[\s-]/)[0] : a;
}

/** A commentary note's span, as a chip shows it: "3–5", or "2:3–5" outside chapter `ch`; nothing for one verse. */
export function rangeLabel(r: [number, number, number, number], ch: number) {
  const [cb, vb, ce, ve] = r;
  if (cb === ce && vb === ve) return "";
  if (cb === ce) return `${cb === ch ? "" : cb + ":"}${vb}–${ve}`;
  return `${cb}:${vb}–${ce}:${ve}`;
}

/** A verse's commentaries, the cross-references (`xrefs`, their ids) apart: those with notes on it, in `order`,
 *  and the others. */
export function commentariesHere<T extends { id: string; range: unknown }>(cov: T[], xrefs: string[], order: string[]) {
  const ms = cov.filter((c) => !xrefs.includes(c.id));
  return {
    list: orderModules(
      ms.filter((c) => c.range),
      order,
    ),
    others: ms.filter((c) => !c.range),
  };
}

/** The commentary shown: the one chosen when it has notes on the verse, else the first that has. */
export const commentaryShown = <T extends { id: string }>(list: T[], chosen: string | null | undefined): T | undefined =>
  (chosen ? list.find((c) => c.id === chosen) : undefined) ?? list[0];

/** Beside a verse's commentaries: how many more have no notes on it. */
export const nothingHere = (n: number) => `${n} with nothing here`;

/** Which maps suit a book, by the words in their titles. */
export function mapHint(b: number): RegExp {
  if (b === 1) return /patriarch|near east|ancient/i;
  if (b >= 2 && b <= 5) return /exodus|egypt|sinai/i;
  if (b >= 6 && b <= 8) return /canaan|tribal|division/i;
  if (b >= 9 && b <= 14) return /saul|david|solomon|united|kingdoms of israel|judah|assyrian|old testament/i;
  if (b >= 15 && b <= 17) return /persian|old testament/i;
  if (b === 27) return /persian|greek|babylon/i;
  if (b >= 23 && b <= 39) return /assyrian|babylon|kingdoms of israel|judah|old testament/i;
  if (b >= 40 && b <= 43) return /jesus|herod|roman rule/i;
  if (b === 44) return /paul|apostles|early ministry|spread|roman empire/i;
  if (b >= 45 && b <= 65) return /paul|roman empire|new testament|spread/i;
  if (b === 66) return /seven churches|roman empire|new testament/i;
  return /world of the new testament|roman empire|spread/i;
}

/** A word as Compare compares it: lower case, its apostrophes alike. */
export const compareForm = (s: string) => s.toLowerCase().replace(/[’']/g, "'");

/** Indices of the words in b that aren't in the longest common run with a: what Compare marks. */
export function diffWords(a: string[], b: string[]): Set<number> {
  const n = a.length,
    m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const keep = new Set<number>();
  let i = 0,
    j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      keep.add(j);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const out = new Set<number>();
  for (let k = 0; k < m; k++) if (!keep.has(k)) out.add(k);
  return out;
}

/** The Bibles Compare starts with on every device: built into both apps, all in the public domain. */
export const COMPARE_DEFAULT = ["kjv", "asv", "bsb", "web"];

/** Compare's wording, on every device. */
export const COMPARE_WORDS = {
  diff: "Highlight differences",
  nums: "Strong's numbers",
  vs: (abbrev: string) => `vs ${abbrev}`,
  same: (abbrev: string) => `Same as ${abbrev}`,
};

/** Which column a column's differences are marked against: the first; and the first, against the
 *  second. -1 when it stands alone. */
export const compareBase = (i: number, columns: number) => (columns < 2 ? -1 : i === 0 ? 1 : 0);

/** The words Compare marks in each column of a verse. `words` has each column's words as compareForm
 *  gives them, undefined where a Bible hasn't the verse; null where there is nothing to mark against. */
export function compareMarks(words: (string[] | undefined)[]): (Set<number> | null)[] {
  return words.map((w, i) => {
    const base = words[compareBase(i, words.length)];
    return w && base ? diffWords(base, w) : null;
  });
}

/** Whether a column reads exactly as the first does, to say so under it. */
export const compareSame = (words: (string[] | undefined)[], marks: (Set<number> | null)[], i: number) =>
  i > 0 && marks[i]?.size === 0 && words[i]?.length === words[0]?.length;

/** Whether two Bibles are the same text, one with Strong's numbers ("kjv", "kjv+"). */
export const sameText = (a: string, b: string) => a.replace(/\+$/, "") === b.replace(/\+$/, "");

/** The modules the word helps read, chosen the same way everywhere: the Bible with Strong's numbers
 *  (the KJV+ before any other), Strong's lexicon and the KJV concordance. null for one the library hasn't. */
export function studyModules(ms: { kind: string; id: string; title: string; strongs?: boolean }[]): {
  strongsBible: string | null;
  lexicon: string | null;
  concordance: string | null;
} {
  const find = (kind: string, id: string, or: (m: (typeof ms)[number]) => boolean) => {
    const of = ms.filter((m) => m.kind === kind);
    return (of.find((m) => m.id === id) ?? of.find(or))?.id ?? null;
  };
  return {
    strongsBible: find("bible", "kjv+", (m) => !!m.strongs),
    lexicon: find("lexicon", "strong", (m) => /strong/i.test(m.title)),
    concordance: find("lexicon", "kjc", (m) => /concordance/i.test(m.title)),
  };
}

/** Dictionary entries found for a word, in the order the dictionaries come in, the first `max`. */
export function orderTopics<T extends { module: string }>(hits: T[], order: string[], max: number): T[] {
  return orderModules(
    hits.map((hit) => ({ id: hit.module, hit })),
    order,
  )
    .slice(0, max)
    .map((x) => x.hit);
}

/** The order commentaries and dictionaries come in: the desktop's to start with (Settings › Library
 *  changes it there); the phone keeps to these. */
export const COMMENTARY_ORDER = ["barnes", "henry", "clarke", "gill", "jfb", "wesley", "darby", "meyer"];
export const DICTIONARY_ORDER = ["isbe", "smith", "nave", "cyclopedia"];

/** Modules in `order`, those it doesn't name after them as they came. */
export function orderModules<T extends { id: string }>(ms: T[], order: string[]): T[] {
  const pos = (id: string) => {
    const i = order.indexOf(id);
    return i < 0 ? 999 : i;
  };
  return [...ms].sort((a, b) => pos(a.id) - pos(b.id));
}
