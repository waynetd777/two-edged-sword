// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// What the desktop's and the phone's online devotional pages (WebPage.tsx in each) share: the reader's
// colours for the page to mark what's being read in, what the page may send back, and the theme.

import { useEffect, useState } from "react";
import { isDark, throughInvert } from "./dom";

/** A colour of the app's as [r, g, b, a]. */
function rgba(v: string): number[] {
  const el = document.createElement("span");
  el.style.color = v;
  document.body.appendChild(el);
  const c = (getComputedStyle(el).color.match(/[\d.]+/g) ?? []).map(Number);
  el.remove();
  return [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0, c[3] ?? 1];
}

/** The reader's colours for the word and paragraph being read, for frame.js to use in the page. */
export function readingColors(invert: boolean, dark: boolean) {
  const css = getComputedStyle(document.documentElement);
  const c = (name: string) => {
    const v = rgba(css.getPropertyValue(name).trim());
    return invert ? throughInvert(v) : `rgba(${v.join(", ")})`;
  };
  // Blended so the word shows through the box: a light page darkens under it, a dark one lightens.
  return { word: c("--hl-blue"), line: c("--accent"), para: c("--accentsoft"), blend: dark && !invert ? "screen" : "multiply" };
}

/** What the page (another site's) may send as its paragraphs to read: a list of text, within bounds.
 *  They come escaped for HTML. */
export const pickedParas = (v: unknown): string[] | null =>
  Array.isArray(v) && v.length <= 5000 && v.every((p) => typeof p === "string" && p.length <= 50000) ? (v as string[]) : null;

/** Whether the app is showing its dark theme, kept up to date. */
export function useDark(): boolean {
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const check = () => setDark(isDark());
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", check);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", check);
    };
  }, []);
  return dark;
}
