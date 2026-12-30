// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A frame running the desktop app, in English or the language being translated, with the Rust side
// stood in for (native.ts) and opened at one of the page's screens (screens.ts).

import * as i18n from "../../src/i18n";
import { inLanguage, lang, q, ready, run } from "./core";
import { installNative } from "./native";
import { type Scene, SCREENS } from "./screens";
import { theme } from "./theme";

const screen = SCREENS.find((s) => s.id === q.get("screen")) ?? SCREENS[0];
window.addEventListener("scene-done", ready);
// A first start isn't a scene, so nothing says when it's done: it is once the app's opening screen has gone.
if (screen.scene.firstStart) {
  const t = window.setInterval(() => {
    if (document.getElementById("splash")) return;
    window.clearInterval(t);
    ready();
  }, 50);
}

/** The scene in this frame's language: the labels it clicks and types in are named in English. */
const translated = (sc: Scene): Scene => ({
  ...sc,
  // Everything the app asks for here answers at once.
  pace: 0.12,
  tips: true,
  settings: { ...sc.settings, language: lang, theme: theme() },
  click: typeof sc.click === "string" ? inLanguage(sc.click) : sc.click?.map(inLanguage),
  clickText: sc.clickText && i18n.tIn(lang, sc.clickText),
  type: sc.type && [inLanguage(sc.type[0]), sc.type[1]],
});

void run(
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
  () => installNative(translated(screen.scene)),
  () => import("../../src/main"),
);
