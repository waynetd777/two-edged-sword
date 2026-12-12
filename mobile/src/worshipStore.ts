// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Today's worship songs, as the computer's assistant chose them for each Worship step (sync.ts DayPicks),
// synced from it (phoneSync.ts). An iPhone or iPad plays them in Music in Quiet time, Android in Apple
// Music (WorshipPage.tsx); this device never changes them.

import type { DayPicks } from "../../src/sync";
import { save, saved } from "./api";
import { ANDROID, IOS } from "./platform";

// On an iPhone or iPad, Music can play the songs; on Android, Apple Music (platform.ts says which this is).
export { ANDROID, IOS };
/** The app Worship's songs play in here. */
export const MUSIC_APP = IOS ? "Music" : "Apple Music";

let picks = saved<Record<string, DayPicks>>("worshipPicks", {});

export const worshipStore = {
  get: () => picks,
  set(next: Record<string, DayPicks>) {
    picks = next;
    save("worshipPicks", picks);
  },
  /** A plan's Worship step's songs, or its Closing verse step's passage, for `day` (YYYY-MM-DD), if the
   *  computer chose them. */
  of: (planId: string, stepId: string, day: string): DayPicks | undefined => {
    const p = picks[`${planId}|${stepId}`];
    return p && p.day === day && (p.songs.length || p.closing) ? p : undefined;
  },
};
