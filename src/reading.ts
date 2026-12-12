// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// How the text is read, the same on every device (CLAUDE.md, Four places): the reading fonts, the
// text size's limits, and where a new reader starts. Each app keeps its own settings.

/** The reading fonts; Atkinson is the default. */
export const READ_FONTS = {
  atkinson: { label: "Atkinson", stack: '"Atkinson Hyperlegible Next Variable", -apple-system, sans-serif' },
  literata: { label: "Literata", stack: '"Literata Variable", Georgia, serif' },
  source: { label: "Source Serif", stack: '"Source Serif 4 Variable", "Source Serif 4", Georgia, serif' },
  inter: { label: "Inter", stack: '"Inter Variable", -apple-system, sans-serif' },
};
export type ReadFont = keyof typeof READ_FONTS;

/** The reading text size, in px: its limits and where it starts. */
export const READ_SIZE = { min: 14, max: 28, start: 19 };

/** The reading settings a new reader starts with. */
export const READ_START = {
  font: "atkinson" as ReadFont,
  size: READ_SIZE.start,
  red: true,
  copyNumbers: true,
  /** The Bible and the place a new reader opens on: the KJV at John 1. */
  bible: "kjv",
  place: { book: 43, chapter: 1 },
};

/** The words shown at the reading size in Settings, on both: red when the words of Jesus are.
 *  (It belongs with the reading settings, in reading.ts.) */
export const READ_SAMPLE = "For God so loved the world…";
