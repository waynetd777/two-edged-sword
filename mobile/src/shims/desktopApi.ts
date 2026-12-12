// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Stands in for the desktop's src/api.ts when its pure helpers (esword.tsx, lexicon.ts) are built
// into the phone app (vite.config.ts). They only ask it for lexicon entries, sizes.ts for a Bible's chapters, and lyrics.ts for Music's
// artwork, which the phone hasn't (it falls back to Apple's public search).
import { invoke } from "@tauri-apps/api/core";

const none = () => Promise.reject(new Error("not on the phone"));

export const api = {
  musicArtwork: none as () => Promise<ArrayBuffer>,
  musicState: none as () => Promise<{ name: string; artist: string }>,
  article: (kind: string, module: string, topic: string) =>
    invoke<{ module: string; title: string; topic: string; html: string } | null>("article", { kind, module, topic }),
  chapterSizes: (bible: string) => invoke<[number, number, number][]>("chapter_sizes", { bible }),
};
