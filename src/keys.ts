// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

/** The app's shortcuts are ⌘ on macOS and Ctrl on Windows. */
export const isMac = navigator.userAgent.includes("Mac");

/** Linux (WebKitGTK): Ctrl as on Windows, but the window keeps its own buttons and the web view
 *  has no speechSynthesis. */
export const isLinux = navigator.userAgent.includes("Linux");

/** Whether the shortcut key (⌘ or Ctrl) is held. */
export const cmdKey = (e: { metaKey: boolean; ctrlKey: boolean }) => (isMac ? e.metaKey : e.ctrlKey);

const MODS: Record<string, string> = { "⌃": "Ctrl", "⌘": "Ctrl", "⌥": "Alt", "⇧": "Shift" };
const ORDER = ["Ctrl", "Alt", "Shift"];
const NAMES: Record<string, string> = { "+": "Plus", "−": "Minus" };

/** Shortcuts as they're written on macOS ("⇧⌘G", "⌥↩", "⇧-click", "⌘+"), in Windows' words there
 *  ("Ctrl+Shift+G", "Alt+Enter", "Shift-click", "Ctrl+Plus"); unchanged on macOS. Right to left,
 *  each shortcut is isolated so it still reads left to right (⌘G, not G⌘), tooltips included. */
export function shortcut(s: string): string {
  const out = isMac
    ? s
    : s
        .replace(/([⌃⌥⇧⌘]+)([^\s)·⌃⌥⇧⌘-])?/g, (_, mods: string, key?: string) => {
          const names = ORDER.filter((n) => [...mods].some((m) => MODS[m] === n));
          return [...names, ...(key ? [NAMES[key] ?? key.toUpperCase()] : [])].join("+");
        })
        .replace(/[↩⏎]/g, "Enter");
  return document.documentElement.dir === "rtl" ? isolate(out) : out;
}

/** Wraps each shortcut in a string ("⇧⌘G", "Ctrl+Shift+G") in Unicode's left-to-right isolate
 *  marks, which show nothing but keep its keys in order inside right-to-left text. */
function isolate(s: string): string {
  return s.replace(/[⌃⌥⇧⌘]+(?:-[A-Za-z]+|[^\s)·⌃⌥⇧⌘-])?|(?:Ctrl|Alt|Shift)(?:\+[^\s)·+]+)+/g, (m) => `\u2066${m}\u2069`);
}

/** What the app's words call the computer and its parts, on each system. */
export const OS = isMac ? "macOS" : isLinux ? "Linux" : "Windows";
export const MACHINE = isMac ? "Mac" : "PC";
export const FILES_APP = isMac ? "Finder" : isLinux ? "Files" : "File Explorer";
