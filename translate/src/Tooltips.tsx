// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The page's tooltips: one for the whole page, for whatever has a data-tip, on hover or when the
// keyboard comes to it. A disabled button hears no pointer, so its tip goes on something around it.

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const WAIT = 450;
const GAP = 8;

export function Tooltips() {
  const [tip, setTip] = useState<{ el: HTMLElement; text: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer: number | undefined;
    let over: HTMLElement | null = null;
    let hidden = 0;
    const show = (el: HTMLElement | null, now = false) => {
      if (el === over) return;
      over = el;
      window.clearTimeout(timer);
      setTip((was) => {
        if (was) hidden = Date.now();
        return null;
      });
      if (!el) return;
      // Going along a row of buttons, the next tip comes at once.
      const wait = now || Date.now() - hidden < 300 ? 0 : WAIT;
      timer = window.setTimeout(() => el.isConnected && el.dataset.tip && setTip({ el, text: el.dataset.tip }), wait);
    };
    const tipped = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("[data-tip]") : null);
    const hover = (e: PointerEvent) => e.pointerType !== "touch" && show(tipped(e.target));
    const focus = (e: FocusEvent) => {
      const t = e.target as Element;
      // Not along the list, where it would cover the strings below; the whole of each is shown beside it.
      if (t.matches("button:focus-visible") && !t.closest("nav li")) show(tipped(t), true);
    };
    // Stays away after a click until the pointer has been elsewhere.
    const away = () => {
      window.clearTimeout(timer);
      setTip(null);
    };
    const gone = () => show(null);
    const key = (e: KeyboardEvent) => e.key !== "Tab" && away();
    document.addEventListener("pointerover", hover);
    document.documentElement.addEventListener("pointerleave", gone);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", gone);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("scroll", away, true);
    document.addEventListener("keydown", key, true);
    window.addEventListener("blur", gone);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerover", hover);
      document.documentElement.removeEventListener("pointerleave", gone);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", gone);
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("scroll", away, true);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", gone);
    };
  }, []);

  // Under what it's about, or over it near the foot of the page, and always inside the window.
  useLayoutEffect(() => {
    const b = box.current;
    if (!tip || !b) return;
    const r = tip.el.getBoundingClientRect();
    const { width, height } = b.getBoundingClientRect();
    const below = r.bottom + GAP + height < window.innerHeight - 4;
    b.style.left = `${Math.max(8, Math.min(window.innerWidth - width - 8, r.left + r.width / 2 - width / 2))}px`;
    b.style.top = `${below ? r.bottom + GAP : r.top - GAP - height}px`;
    tip.el.setAttribute("aria-describedby", "tip");
    return () => tip.el.removeAttribute("aria-describedby");
  }, [tip]);

  return (
    tip && (
      <div className="tip" id="tip" role="tooltip" ref={box}>
        {tip.text}
      </div>
    )
  );
}
