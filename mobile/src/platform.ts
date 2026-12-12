// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// What this device is: Android or Apple's, a phone or a tablet, and what to call it. The one place that
// asks, so every screen answers the same.

import { useEffect, useState } from "react";

const UA = navigator.userAgent;
/** An iPad calls itself a Mac, with touch. */
const TOUCH_MAC = /Macintosh/.test(UA) && navigator.maxTouchPoints > 1;

export const ANDROID = /Android/.test(UA);
export const IPAD = /iPad/.test(UA) || TOUCH_MAC;
/** An iPhone or iPad. */
export const IOS = /iPhone|iPad|iPod/.test(UA) || TOUCH_MAC;

/** A phone rather than a tablet, whichever way it's held: its narrow side under 600 points. */
export const PHONE = Math.min(screen.width, screen.height) < 600;
export const TABLET = !PHONE;

/** "phone" or "tablet", for sentences: "on this phone". */
export const deviceWord: "phone" | "tablet" = PHONE ? "phone" : "tablet";

/** What this device is called: on the computer's list of paired devices, on a journal entry kept from both
 *  sides, and in "This iPad has no Greek voice". */
export const deviceName = () =>
  IPAD ? "iPad" : /iPhone|iPod/.test(UA) ? "iPhone" : ANDROID ? `Android ${deviceWord}` : PHONE ? "Phone" : "Tablet";

/** Where the system keeps its voices, for "add one in …". */
export const VOICES_AT = ANDROID
  ? "Settings › Text-to-speech output › Google › Install voice data"
  : "Settings › Accessibility › Spoken Content › Voices";

const WIDE = "(orientation: landscape) and (min-width: 900px)";

/** A tablet held sideways: wide enough for a pane beside the text (Read's study pane, KJV History's tree).
 *  Never a phone, however large, turned sideways in the picture viewer. `scene` is a debug scene asking
 *  for it whatever the device. */
export function useWide(scene = false): boolean {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const m = window.matchMedia(WIDE);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return (wide && !PHONE) || scene;
}
