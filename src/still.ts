// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { useEffect, useState } from "react";
import { chime } from "./chime";

/** Be still's pause, for every app's card: the seconds left, a bell at the end, then `onDone`. Kept by
 *  the clock, not by counting seconds, so a device that slept meanwhile is right when it wakes. */
export function useStill(minutes: number, onDone: () => void): { left: number; paused: boolean; toggle: () => void } {
  const [end, setEnd] = useState(() => Date.now() + minutes * 60_000);
  const [paused, setPaused] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const left = Math.max(0, Math.ceil((end - (paused ?? now)) / 1000));
  useEffect(() => {
    if (paused !== null) return;
    if (left <= 0) {
      chime();
      const t = window.setTimeout(onDone, 2500);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setNow(Date.now()), 250);
    return () => window.clearTimeout(t);
  }, [now, paused, left]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = () => {
    if (paused === null) setPaused(Date.now());
    else {
      setEnd(end + (Date.now() - paused));
      setPaused(null);
      setNow(Date.now());
    }
  };
  return { left, paused: paused !== null, toggle };
}
