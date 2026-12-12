// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Book names for the interface chrome — the sidebar, reader header, pickers — in the language the
// interface speaks. Parsing and data keep using book(n).name and fmtRef, which stay English; only
// what the user reads goes through here. Call it while rendering (like t()): a language change
// re-renders every screen, so the names switch with it.

import { book, fmtRef, Ref } from "./bible";
import { BOOK_NAMES, SECTION_NAMES } from "./booknames-data";
import { intlLocale } from "./i18n";

/** Book n (1–78) as this language's Bibles write it; English, and any language without a
 *  table, gets the English name. `lang` names it in another language than the interface speaks
 *  (a Recent entry shows the book as the language it was read in wrote it). */
export const bookName = (n: number, lang?: string): string => BOOK_NAMES[lang ?? intlLocale()]?.[n - 1] ?? book(n).name;

/** A reference for the user to read — the navigator button, the sidebar, headers — with the book
 *  named in the interface language (or `lang`). Saved, copied and AI-bound references keep fmtRef's English. */
export const fmtRefUI = (r: Ref, lang?: string): string => fmtRef(r, "long", (n) => bookName(n, lang));

/** One of the Bible's section labels (Law, Gospels, Letters…) as this language's Bibles head them;
 *  English, and any language without a table, gets the English label. */
export const sectionName = (s: string): string => SECTION_NAMES[intlLocale()]?.[s] ?? s;
