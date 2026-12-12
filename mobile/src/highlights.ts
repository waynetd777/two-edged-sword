// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Verse highlights, kept on the phone with the desktop's keys and colours ("43.3.16" → "yellow"; a book's
// paragraph is "doc|module|chapter|n"), so they sync as they are (phoneSync.ts).

import { useSyncExternalStore } from "react";
import { save, saved } from "./api";

// The colours, their order and dots, and the keys are the desktop's (src/marks.ts).
export { HL_COLOURS, HL_DOT, vkey, type HlColor } from "../../src/marks";
import { withHighlights, type HlColor } from "../../src/marks";

let all: Record<string, HlColor> = saved<Record<string, HlColor>>("highlights", {});
const watchers = new Set<() => void>();

export const highlights = {
  get: () => all,
  /** A key's highlight, or several keys' at once (a run of verses), set to a colour or cleared. */
  set(key: string | string[], c: HlColor | null) {
    highlights.replace(withHighlights(all, Array.isArray(key) ? key : [key], c));
  },
  replace(n: Record<string, HlColor>) {
    all = n;
    save("highlights", all);
    watchers.forEach((w) => w());
  },
  subscribe(f: () => void) {
    watchers.add(f);
    return () => {
      watchers.delete(f);
    };
  },
};

export function useHighlights() {
  return useSyncExternalStore(highlights.subscribe, highlights.get);
}
