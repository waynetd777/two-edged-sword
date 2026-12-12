// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The app's screens, once, in the order both apps list them: the desktop's sidebar (Shell.tsx) and the
// phone's ☰ menu (mobile/src/Menu.tsx). Each app keeps its own id for a screen; a screen one app
// doesn't list has no id there.

interface ScreenDef {
  /** The desktop's id (state.tsx Screen), if its sidebar lists it. */
  desktop?: "read" | "compare" | "search" | "word" | "journal" | "plans" | "prayer" | "library" | "history";
  /** The phone's id (mobile/src/history.ts Tab), if its menu lists it. */
  phone?: "read" | "search" | "words" | "journal" | "plans" | "prayer" | "library" | "history" | "settings" | "help";
  label: string;
  /** Its icon's name in src/icons.tsx. */
  icon: string;
  /** The desktop's tooltip. */
  tip?: string;
}

const SCREENS: ScreenDef[] = [
  { desktop: "read", phone: "read", label: "Read", icon: "read", tip: "Read the Bible beside the study pane" },
  // The phone's Compare is a sheet in Read.
  { desktop: "compare", label: "Compare", icon: "compare", tip: "Translations side by side" },
  { desktop: "search", phone: "search", label: "Search", icon: "search", tip: "Search the Bible, commentaries, dictionaries and journal" },
  { desktop: "word", phone: "words", label: "Word Study", icon: "word", tip: "A Greek or Hebrew word: its meaning and every use" },
  { desktop: "journal", phone: "journal", label: "Journal", icon: "journal", tip: "Your journal, linked to the verses" },
  { desktop: "plans", phone: "plans", label: "Quiet time", icon: "plans", tip: "Reading plans and devotionals for today" },
  { desktop: "prayer", phone: "prayer", label: "Prayer", icon: "prayer", tip: "Your prayer list, in categories of your own" },
  { desktop: "library", phone: "library", label: "Library", icon: "library", tip: "Your modules and their order" },
  {
    desktop: "history",
    phone: "history",
    label: "KJV History",
    icon: "lineage",
    tip: "Where the King James Version came from, and which of its sources you have",
  },
  // The desktop has these as buttons of their own, under the sidebar's list and in the top bar.
  { phone: "settings", label: "Settings", icon: "settings" },
  { phone: "help", label: "Help", icon: "help" },
];

/** The desktop sidebar's screens, in order: ⌘1 to ⌘9. */
export const DESKTOP_NAV = SCREENS.flatMap((x) =>
  x.desktop ? [{ s: x.desktop, label: x.label, icon: x.icon, tip: x.tip ?? "" }] : [],
).map((x, i) => ({ ...x, key: String(i + 1) }));

/** The phone menu's screens, in order. */
export const PHONE_SCREENS = SCREENS.flatMap((x) => (x.phone ? [{ id: x.phone, label: x.label, icon: x.icon }] : []));
