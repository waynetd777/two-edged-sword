// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// What the page and its two frames say to each other.

import type { Theme } from "./theme";
import type { Entry } from "../../src/i18n";

export type Side = "en" | "to";
/** An element, as its place among its parent's children from <body> down: the same in both frames. */
export type Path = number[];

/** Something done in one frame, done again in the other. */
export type Deed =
  /** x and y: how far across and down the element. */
  | { kind: "click"; path: Path; x: number; y: number }
  | { kind: "value"; path: Path; value: string }
  | { kind: "scroll"; path: Path; x: number; y: number }
  /** A help guide's scrolling: the piece at the top, and how much of it is past. */
  | { kind: "top"; piece: number; part: number };

export type FromFrame =
  /** The screen is as it should be, its popup open. */
  | { type: "ready"; side: Side }
  | { type: "seen"; side: Side; keys: string[] } /** No keys: words that aren't the app's own were clicked. */
  | { type: "pick"; side: Side; keys: string[] }
  | { type: "deed"; side: Side; deed: Deed };

export type ToFrame =
  | { type: "theme"; theme: Theme }
  | { type: "mode"; pick: boolean }
  | { type: "select"; key: string | null; scroll: boolean }
  | { type: "entry"; key: string; entry: Entry }
  | { type: "deed"; deed: Deed };
