// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Small helpers for the page itself: escaping text into HTML, the theme showing, and the CSS
// highlights (::highlight) that find, spelling and the readers paint with.

/** Text made safe to put in HTML, in an element or an attribute. */
export const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Whether the app is showing dark: the theme chosen in Settings, or macOS's on Automatic. */
export const isDark = () => {
  const t = document.documentElement.getAttribute("data-theme");
  return t ? t === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
};

/** The elements an editor's text is a paragraph of: a line, list item, heading or quote. */
export const BLOCKS = "p, li, h1, h2, h3, h4, blockquote, div";

/**
 * The blocks of a journal entry as it is read aloud, one paragraph (line, list item, heading or
 * quote) each, in order: the page's own, so the highlight finds the words on it (desktop and phone).
 */
export function speechBlocks(root: Element): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(BLOCKS)].filter((b) => !b.querySelector(BLOCKS) && (b.textContent || "").trim());
}

type Highlights = { set: (k: string, v: unknown) => void; delete: (k: string) => void };
const highlights = () => (CSS as unknown as { highlights?: Highlights }).highlights;
const HighlightOf = () => (window as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;

/** Paints the ranges as the highlight `name` (styled by ::highlight(name)); none takes it away. */
export function paintHighlight(name: string, ranges: Range[]) {
  const hs = highlights(),
    H = HighlightOf();
  if (!hs || !H) return;
  if (ranges.length) hs.set(name, new H(...ranges));
  else hs.delete(name);
}

/**
 * A stretch of text that runs over several text nodes, as a Range: `starts` is where each node's
 * text begins in the joined-up text, and the stretch is `len` characters from `a`. The end is found
 * from its last character, so it isn't placed at the start of the next node.
 */
export function textRange(nodes: Text[], starts: number[], a: number, len: number): Range | null {
  if (len <= 0 || !nodes.length) return null;
  const at = (i: number): [Text, number] => {
    let k = starts.length - 1;
    while (k > 0 && starts[k] > i) k--;
    return [nodes[k], Math.min(i - starts[k], nodes[k].data.length)];
  };
  const r = document.createRange();
  r.setStart(...at(a));
  const [n, off] = at(a + len - 1);
  r.setEnd(n, off + 1);
  return r;
}

/** The colour that comes out as `c` (r, g, b, a) through a page's invert(1) hue-rotate(180deg), as a web
 *  devotional is darkened: the filter undoes itself, so it is the filter applied to `c`. */
export function throughInvert([r, g, b, a]: number[]): string {
  const [x, y, z] = [255 - r, 255 - g, 255 - b];
  const k = (v: number) => Math.round(Math.max(0, Math.min(255, v)));
  return `rgba(${k(-0.574 * x + 1.43 * y + 0.144 * z)}, ${k(0.426 * x + 0.43 * y + 0.144 * z)}, ${k(0.426 * x + 1.43 * y - 0.856 * z)}, ${a})`;
}

/** The box that scrolls `el`: its nearest parent that overflows and scrolls. */
function scrollerOf(el: Element): HTMLElement | null {
  let box = el.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  return box;
}

/** Scrolls `el` so it stands a third of the way down the box that scrolls it, where the eye is when
 *  following text being read or sung (centred, the next lines start too far down). */
export function scrollToThird(el: Element | null | undefined, smooth = true) {
  if (!el) return;
  const box = scrollerOf(el);
  if (!box) return el.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
  const r = el.getBoundingClientRect(),
    b = box.getBoundingClientRect();
  box.scrollTo({
    top: box.scrollTop + r.top - b.top - b.height / 3 + Math.min(r.height, b.height / 3) / 2,
    behavior: smooth ? "smooth" : "auto",
  });
}

/** Keeps the word being read in view, in a paragraph or verse too long to fit (all the readers, on the
 *  desktop and the phone): once its line goes past two thirds of the way down, or above the top, the
 *  page moves it back to a third of the way down. `word` is its element or its Range. */
export function followWord(word: Element | Range | null | undefined) {
  if (!word) return;
  const el = word instanceof Range ? (word.startContainer.parentElement ?? null) : word;
  const box = el && scrollerOf(el);
  if (!box) return;
  const r = word.getBoundingClientRect(),
    b = box.getBoundingClientRect();
  if (!r.height || (r.top >= b.top && r.bottom <= b.top + (b.height * 2) / 3)) return;
  box.scrollTo({ top: box.scrollTop + r.top - b.top - b.height / 3, behavior: "smooth" });
}
