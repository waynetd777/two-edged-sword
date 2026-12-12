// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Copying text, said in the middle of the screen (App.tsx's message, "tes-tell"), as nothing else shows it.

/** Text to the clipboard, then `said` told: the web view's clipboard, or the old way where it has none. */
export async function copyText(text: string, said: string) {
  let ok: boolean;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    // Some Android web views refuse the clipboard: a selected field copied, which they all allow.
    const t = document.createElement("textarea");
    t.value = text;
    t.setAttribute("readonly", "");
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    t.remove();
  }
  tell(ok ? said : "It couldn't be copied.", ok);
}

/** A short message in the middle of the screen, over a dimmed page (App.tsx). */
export const tell = (text: string, ok: boolean) => window.dispatchEvent(new CustomEvent("tes-tell", { detail: { text, ok } }));
