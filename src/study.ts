// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Study helps found the same way on every device (CLAUDE.md, Four places): which commentaries are
// cross-references, which maps suit a book, and which words differ between two Bibles in Compare.

/** Whether a commentary module is cross-references (the Treasury of Scripture Knowledge, OpenBible's),
 *  which get their own tab. Not "treasury" alone: Spurgeon's Treasury of David is a commentary. */
export const isXref = (c: { id: string; title: string }) =>
  c.id === "tsk" || c.id === "openbible_xref" || /treasury of scripture|cross-ref/i.test(c.title);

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
