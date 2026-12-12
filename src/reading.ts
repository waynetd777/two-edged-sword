// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// How the text is read, the same on every device (CLAUDE.md, Four places): the reading fonts, the
// text size's limits, and where a new reader starts. Each app keeps its own settings.

/** The reading fonts; Atkinson is the default. */
// The bundled faces cover Latin script only, so every stack ends with the system faces for the
// scripts the library's Bibles and interface languages use (Windows WebView2 and macOS ship them;
// unknown names in a CSS list are skipped) before the generic family.
// Nirmala UI: Devanagari–Malayalam + Thai · Khmer UI, Myanmar Text, Gadugi (Cherokee), Ebrima
// (Ethiopic), Sylfaen (Armenian, Georgian) and Estrangelo Edessa (Syriac) are Windows' own.
const SCRIPT_FALLBACKS =
  '"Segoe UI", "PingFang SC", "Microsoft YaHei", "Microsoft JhengHei", "Yu Gothic", "Malgun Gothic", "Noto Sans CJK SC", "Noto Sans KR", "Noto Sans Arabic", "Noto Sans Hebrew", "Geeza Pro", "Arial Hebrew", "Nirmala UI", "Khmer UI", "Myanmar Text", "Gadugi", "Ebrima", "Sylfaen", "Estrangelo Edessa"';
export const READ_FONTS = {
  atkinson: { label: "Atkinson", stack: `"Atkinson Hyperlegible Next Variable", -apple-system, ${SCRIPT_FALLBACKS}, sans-serif` },
  literata: { label: "Literata", stack: `"Literata Variable", Georgia, ${SCRIPT_FALLBACKS}, serif` },
  source: {
    label: "Source Serif",
    stack: `"Source Serif 4 Variable", "Source Serif 4", Georgia, ${SCRIPT_FALLBACKS}, serif`,
  },
  inter: { label: "Inter", stack: `"Inter Variable", -apple-system, ${SCRIPT_FALLBACKS}, sans-serif` },
};
export type ReadFont = keyof typeof READ_FONTS;

/** The reading text size, in px: its limits and where it starts. */
export const READ_SIZE = { min: 14, max: 28, start: 19 };

/** The reading settings a new reader starts with. */
export const READ_START = { font: "atkinson" as ReadFont, size: READ_SIZE.start, red: true, copyNumbers: true };
