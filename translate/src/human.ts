// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Cloudflare's Turnstile, before an email is sent: whether it's a person asking. It shows only when it
// needs something of them. Its script is fetched when the form is opened, not with the page.

import { useCallback, useEffect, useRef } from "react";
import { theme } from "./theme";

interface Turnstile {
  render(box: HTMLElement, o: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let script: Promise<Turnstile> | undefined;
const load = () =>
  (script ??= new Promise<Turnstile>((done, failed) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.onload = () => (window.turnstile ? done(window.turnstile) : failed(new Error("turnstile")));
    s.onerror = () => failed(new Error("turnstile"));
    document.head.append(s);
  }).catch((e: unknown) => {
    // Tried again when it's next wanted.
    script = undefined;
    throw e;
  }));

const WAIT = 60_000;

/** Where it shows, and a function that gives its answer once: "" when it's not in use, null when it can't tell. */
export function useHuman(siteKey: string | null, open: boolean) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<{ t: Turnstile; id: string } | null>(null);
  const answer = useRef<string | null>(null);
  const failed = useRef(false);
  const waiting = useRef<((a: string | null) => void) | null>(null);
  const tell = useCallback((a: string | null) => {
    waiting.current?.(a);
    // Good for one asking.
    answer.current = waiting.current ? null : a;
    waiting.current = null;
  }, []);
  useEffect(() => {
    if (!siteKey || !open) return;
    let on = true;
    failed.current = false;
    load().then(
      (t) => {
        if (!on || !box.current) return;
        const id = t.render(box.current, {
          sitekey: siteKey,
          action: "email",
          theme: theme(),
          size: "flexible",
          appearance: "interaction-only",
          callback: tell,
          "expired-callback": () => (answer.current = null),
          "error-callback": () => {
            failed.current = true;
            tell(null);
            return true;
          },
        });
        widget.current = { t, id };
      },
      () => {
        failed.current = true;
        tell(null);
      },
    );
    return () => {
      on = false;
      if (widget.current) widget.current.t.remove(widget.current.id);
      widget.current = null;
      answer.current = null;
      tell(null);
    };
  }, [siteKey, open, tell]);
  const human = useCallback(async (): Promise<string | null> => {
    if (!siteKey) return "";
    const got = answer.current;
    answer.current = null;
    if (got) return got;
    if (failed.current) return null;
    return new Promise((done) => {
      const late = window.setTimeout(() => tell(null), WAIT);
      waiting.current = (a) => {
        window.clearTimeout(late);
        done(a);
      };
    });
  }, [siteKey, tell]);
  /** For the next asking. */
  const again = useCallback(() => {
    failed.current = false;
    answer.current = null;
    widget.current?.t.reset(widget.current.id);
  }, []);
  return { box, human, again };
}
