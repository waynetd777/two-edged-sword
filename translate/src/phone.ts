// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A frame running the phone app (mobile/), in English or the language being translated, as an iPhone:
// with its Rust side and the iPhone's own part stood in for (phoneNative.ts), and opened at one of the
// page's screens (phoneScreens.ts).

import * as i18n from "../../src/i18n";
import { inLanguage, lang, q, ready, run } from "./core";
import { installPhone } from "./phoneNative";
import { PHONE_SCREENS, type Step } from "./phoneScreens";
import { strip } from "./tags";
import { theme } from "./theme";

const { scene } = PHONE_SCREENS.find((s) => s.id === q.get("screen")) ?? PHONE_SCREENS[0];

const wait = (ms: number) => new Promise((done) => window.setTimeout(done, ms));
/** Every screen is in the page, but only one is shown. */
const showing = (el: Element) => !el.closest("[hidden]") && el.getClientRects().length > 0;
/** What a step presses or types in, once it shows. */
function find(s: Step): HTMLElement | undefined {
  if (typeof s === "object" && "words" in s) {
    // With a name or number in it, the words before and after that.
    const parts = i18n.tIn(lang, s.words).split(/\{\w+\}/);
    const fits = (x: string) => (parts.length > 1 ? parts.every((w) => x.includes(w)) : x === parts[0]);
    return [...document.querySelectorAll<HTMLElement>("#root button")].find((b) => showing(b) && fits(strip(b.textContent).trim()));
  }
  return [...document.querySelectorAll<HTMLElement>(inLanguage(typeof s === "string" ? s : "show" in s ? s.show : s.type[0]))].find(
    showing,
  );
}

async function take(s: Step) {
  let el = find(s);
  for (let tries = 0; !el && tries < 100; tries++) {
    await wait(30);
    el = find(s);
  }
  if (!el) return console.warn("not on this screen:", s);
  if (typeof s === "object" && "type" in s) {
    // React keeps track of the value itself, so it's set through the browser's own setter and announced.
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el) as object, "value")?.set?.call(el, s.type[1]);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  } else if (typeof s === "object" && "show" in s) el.scrollIntoView({ block: "center" });
  else for (const type of ["mousedown", "mouseup", "click"]) el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
}

// The app goes by touches (a tap on the reading page counts only when a finger went down and didn't move),
// so a press of the mouse is one too, here and when it's done again for the other frame. Only a tap: a
// swipe isn't passed on, and would leave the two frames on different pages.
for (const [mouse, touch] of [
  ["mousedown", "touchstart"],
  ["mouseup", "touchend"],
] as const)
  window.addEventListener(
    mouse,
    (e) => {
      const at = [{ identifier: 0, target: e.target, clientX: e.clientX, clientY: e.clientY }];
      const on = touch === "touchstart" ? at : [];
      e.target?.dispatchEvent(
        Object.assign(new Event(touch, { bubbles: true, cancelable: true }), { touches: on, targetTouches: on, changedTouches: at }),
      );
    },
    true,
  );

async function open() {
  // Sheets and the menu are there at once, not sliding in.
  const still = document.createElement("style");
  still.textContent = ".sheet, .scrim, .menu, .jedit { animation: none !important; }";
  document.head.append(still);
  await import("../../mobile/src/main");
  // The scene's words are read, and what they open drawn, before anything is pressed.
  await wait(150);
  for (const s of scene.steps ?? []) await take(s);
  await wait(150);
  ready();
}

void run(
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  () => installPhone(scene, { language: lang, theme: theme() }),
  open,
);
