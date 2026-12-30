// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Light or dark, for the page and the app in it alike: the computer's own until one is chosen, then
// kept in this browser.

export type Theme = "light" | "dark";
const KEY = "tes-translate-theme";

export function theme(): Theme {
  const t = localStorage.getItem(KEY);
  return t === "light" || t === "dark" ? t : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
export function keepTheme(t: Theme) {
  try {
    localStorage.setItem(KEY, t);
  } catch {
    // Not kept, but still shown.
  }
}
/** The app's stylesheet goes by data-theme, the page's by color-scheme. */
export function showTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  document.documentElement.style.colorScheme = t;
}
