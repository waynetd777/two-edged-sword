// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Thanks, and how to go about it, each time the page opens until someone says not to.

import { useEffect, useRef, useState } from "react";
import { KEY } from "./keys";

const HIDE = "tes-translate-welcome";

export function welcomeWanted(): boolean {
  try {
    return localStorage.getItem(HIDE) !== "no";
  } catch {
    return false;
  }
}

export function Welcome({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [hide, setHide] = useState(() => localStorage.getItem(HIDE) === "no");
  useEffect(() => box.current!.showModal(), []);
  return (
    <dialog
      ref={box}
      className="keys send welcome"
      aria-labelledby="welcome"
      onClose={() => {
        if (hide) localStorage.setItem(HIDE, "no");
        else localStorage.removeItem(HIDE);
        onClose();
      }}
      onClick={(e) => e.target === box.current && box.current.close()}
    >
      <div>
        <h2 id="welcome">Thank you for helping to translate Two-edged Sword!</h2>
        <p>Every word you check helps someone read and study God’s Word in their own language. Here’s the quickest way to go about it:</p>
        <ol>
          <li>
            Choose your <b>language</b> at the top, then click <b>Start with the first unchecked</b>.
          </li>
          <li>
            If the translation is good, click <b>Looks right</b> or press <kbd>{KEY.right}</kbd>. If not, change it first, then do the same.
          </li>
          <li>
            Not sure? Click <b>Skip</b> or press <kbd>{KEY.skip}</kbd> to leave it for later.
          </li>
          <li>
            Keep going. When a screen is done, the next one opens by itself. After <b>Desktop</b>, choose <b>Mobile</b> at the top: the
            phone app has some words of its own.
          </li>
          <li>
            Click <b>Send my work</b> whenever you’ve done some. You don’t have to finish: every bit helps.
          </li>
        </ol>
        <p>
          To see where words are used, click <b>Use the app</b>: clicks then work the app, so you can open menus and look around. Click{" "}
          <b>Choose text</b> to go back to translating, where you can click any words to change them.
        </p>
        <p className="hint">Your work is saved as you go. Sign in to carry on at another computer.</p>
        <div className="acts">
          <button className="primary" autoFocus onClick={() => box.current!.close()}>
            Got it
          </button>
          <label className="last">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> Don’t show me this again
          </label>
        </div>
      </div>
    </dialog>
  );
}
