// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Whether the app has been left alone: both apps keep the screen awake while reading and through Quiet
// time only until ten minutes pass with no use (src/App.tsx, mobile/src/App.tsx).

import { useEffect, useMemo, useRef, useState } from "react";

const IDLE_AFTER = 10 * 60_000;

/** `idle` is true once ten minutes pass with none of `events` (a constant list) at the window. `poke`
 *  counts as use (a part of Quiet time moving on by itself); `rest` is idle at once (the window closed).
 *  With `on` false it doesn't watch, and is never idle. */
export function useIdle(events: readonly string[], on = true): { idle: boolean; poke: () => void; rest: () => void } {
  const [idle, setIdle] = useState(false);
  const timer = useRef(0);
  const ctl = useMemo(
    () => ({
      poke() {
        setIdle(false);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setIdle(true), IDLE_AFTER);
      },
      rest() {
        window.clearTimeout(timer.current);
        setIdle(true);
      },
    }),
    [],
  );
  useEffect(() => {
    if (!on) return;
    events.forEach((e) => window.addEventListener(e, ctl.poke, { capture: true, passive: true }));
    ctl.poke();
    return () => {
      window.clearTimeout(timer.current);
      events.forEach((e) => window.removeEventListener(e, ctl.poke, { capture: true }));
    };
  }, [events, on, ctl]);
  return { idle, ...ctl };
}
