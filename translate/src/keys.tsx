// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The page's keys, by the names this computer gives them, and the list of them. What each does is
// in editor.tsx (onKey).

import { useEffect, useRef } from "react";

export const MAC = /Mac/.test(navigator.userAgent);
/** Alt, never Alt with an arrow to the side (Back and Forward in Windows' browsers), nor the Windows key. */
const alt = (k: string) => (MAC ? `⌥${k}` : `Alt+${k}`);

export const KEY = {
  right: "Enter",
  rightAnywhere: MAC ? "⌘Enter" : "Ctrl+Enter",
  skip: alt("Enter"),
  down: alt("↓"),
  up: alt("↑"),
  undo: "Esc",
  nextScreen: alt("PageDown"),
  lastScreen: alt("PageUp"),
  find: MAC ? "⌘F" : "Ctrl+F",
  help: "?",
};

const LIST: [string[], string][] = [
  [
    [KEY.right],
    "Looks right, then the next unchecked. In plural forms, the next form first. After the last on a screen, the next screen with some",
  ],
  [[KEY.rightAnywhere], "Looks right, wherever the cursor is"],
  [[KEY.skip], "Skip to the next unchecked. It isn’t asked about again until you’ve been through the rest"],
  [
    ["↓", "↑"],
    "Next or previous in the list, from the last or first line of the translation. Past the end of a screen’s, the next screen. Those already checked on another screen are passed over",
  ],
  [[KEY.down, KEY.up], "Next or previous in the list, from anywhere"],
  [[KEY.undo], "Undo my change. Again, to put it back"],
  [[KEY.nextScreen, KEY.lastScreen], `Next or previous screen${MAC ? ". On a laptop, hold Fn with ⌥↓ or ⌥↑" : ""}`],
  [[KEY.find], "Find a string. Again, for the browser’s own Find"],
  [[KEY.help], "This list, when you’re not typing"],
];

export function KeyList({ onClose, howTo }: { onClose: () => void; howTo: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => box.current!.showModal(), []);
  return (
    <dialog
      ref={box}
      className="keys"
      aria-labelledby="keys"
      onClose={onClose}
      onClick={(e) => e.target === box.current && box.current.close()}
    >
      <div>
        <h2 id="keys">Keys</h2>
        <dl>
          {LIST.map(([ks, what]) => (
            <div key={what}>
              <dt>
                {ks.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
              </dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
        <div className="acts">
          <button onClick={() => box.current!.close()}>Close</button>
          <button
            onClick={() => {
              box.current!.close();
              howTo();
            }}
          >
            How to translate
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Whether the cursor is on a box's first line, or its last, as the text wraps: a copy of the box, with
 *  marks where the cursor is and at the end that way, says whether they're level. */
export function atEdge(box: HTMLTextAreaElement | HTMLInputElement, up: boolean): boolean {
  const { value, selectionStart: at, selectionEnd } = box;
  if (at !== selectionEnd) return false;
  if (box instanceof HTMLInputElement) return true;
  const copy = document.createElement("div");
  const css = getComputedStyle(box);
  for (const p of ["font", "letterSpacing", "wordSpacing", "lineHeight", "padding", "direction", "textAlign"] as const)
    copy.style[p] = css[p];
  copy.lang = box.lang;
  copy.style.cssText += `;position:absolute;visibility:hidden;top:0;left:0;box-sizing:border-box;width:${box.clientWidth}px;white-space:pre-wrap;overflow-wrap:break-word`;
  const mark = () => document.createElement("span");
  const [first, cursor, last] = [mark(), mark(), mark()];
  copy.append(first, value.slice(0, at!), cursor, value.slice(at!), last);
  document.body.append(copy);
  const level = Math.abs((up ? first : last).getBoundingClientRect().top - cursor.getBoundingClientRect().top) < 4;
  copy.remove();
  return level;
}
