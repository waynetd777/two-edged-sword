// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The word Listen is reading, marked the same way in a book (DocView.tsx) and a journal entry
// (JournalEdit.tsx), drawn as the Bible's marked word is (.said), and kept in view.

import { useEffect, useState } from "react";
import { followWord } from "../../src/dom";
import { wordRangeAt } from "../../src/esword";

/** Whether this web view can colour a stretch of text in place (Android's Chrome, iOS 17.2 on). */
export const marksRanges = typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";

export type Box = { left: number; top: number; width: number; height: number };
export type Said = Box & { text: string; font: string };

const from = (c: DOMRect, o: DOMRect): Box => ({ left: c.left - o.left, top: c.top - o.top, width: c.width, height: c.height });

/** Where the word is: the element whose text holds it, and what `behind` and `said` are placed from. */
export type SaidAt = { el: Element | null | undefined; behindFrom: Element | null | undefined; overFrom: Element | null | undefined };

/**
 * The word at `char` in `at().el`'s text (wordRangeAt, as the desktop finds it), marked and followed. Where it
 * can, the word itself is coloured white (CSS highlights) over rounded boxes drawn behind the text
 * (`behind`, placed from `behindFrom`, the desktop's speakbox): a copy laid over it is drawn in a font the
 * page works out again, and on Android it came out wider than the word. Elsewhere, that copy (`said`,
 * placed from `overFrom`). `at` is asked after each change in `deps` (the paragraph read, the chapter drawn).
 */
export function useSaidWord(at: () => SaidAt, char: number | undefined, deps: unknown[]) {
  const [said, setSaid] = useState<Said | null>(null);
  const [behind, setBehind] = useState<Box[]>([]);
  useEffect(() => {
    const { el, behindFrom, overFrom } = at();
    const r = el && char !== undefined && char >= 0 ? wordRangeAt(el, char) : null;
    // Kept in view, in a paragraph too long to fit (dom.ts followWord, as the desktop's readers do).
    followWord(r);
    if (marksRanges) {
      if (r) CSS.highlights.set("said", new Highlight(r));
      else CSS.highlights.delete("said");
      const o = behindFrom?.getBoundingClientRect();
      setBehind(r && o ? Array.from(r.getClientRects()).map((c) => from(c, o)) : []);
      return;
    }
    const rect = r?.getClientRects()[0];
    if (!overFrom || !r || !rect) return setSaid(null);
    const cs = getComputedStyle(r.startContainer.parentElement ?? overFrom);
    setSaid({ ...from(rect, overFrom.getBoundingClientRect()), text: r.toString(), font: cs.font });
  }, [char, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => void (marksRanges && CSS.highlights.delete("said")), []);
  return { said, behind };
}
