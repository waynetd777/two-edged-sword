// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The help guides' files, each loaded when it's wanted.

import type { Lang } from "../../src/i18n";
import { type GuideId, guidePath, mismatch, names, type Piece, pieces } from "./guide";

const FILES = import.meta.glob<string>(
  ["../../docs/*.md", "../../docs/*/*.md", "../../mobile/docs/**/guide.md", "!../../docs/images/**", "!../../docs/development.md"],
  {
    query: "?raw",
    import: "default",
  },
);

export interface Guide {
  id: GuideId;
  names: string[];
  en: Piece[];
  /** The translation's pieces in the same order; the English ones when it has none that match. */
  to: Piece[];
  enMd: string;
  toMd: string;
  /** False when the language has no guide here that lines up, so it can't be changed piece by piece. */
  has: boolean;
}

export async function loadGuide(id: GuideId, lang: Lang): Promise<Guide> {
  const read = (path: string) => FILES[`../../${path}`]?.().then((s) => s.replace(/\r\n/g, "\n"));
  const enMd = (await read(guidePath(id)))!;
  const en = pieces(enMd);
  const md = lang === "en" ? undefined : await read(guidePath(id, lang));
  const to = md === undefined ? en : pieces(md);
  const has = md !== undefined && mismatch(en, to) === null;
  return { id, names: names(id, en), en, to: has ? to : en, enMd, toMd: has ? md : enMd, has };
}
