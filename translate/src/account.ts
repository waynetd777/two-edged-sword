// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Who's signed in, and keeping their work online (translate/worker). The browser's copy is always
// written first (drafts.ts), so nothing waits on the network and a lost connection loses nothing.

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "../../src/i18n";
import {
  adopt,
  type Draft,
  forget,
  loadDraft,
  merge,
  owner,
  type Row,
  rowOf,
  setOwner,
  setUnsent,
  takeDraft,
  unsent,
  unsentLangs,
} from "./drafts";

export interface User {
  id: number;
  /** On GitHub; else they signed in by email. */
  login: string | null;
  email: string | null;
  name: string | null;
}
/** The ways the server lets people sign in. */
export interface Ways {
  github: boolean;
  email: boolean;
  /** Work can be sent in from here (SendWork.tsx). */
  send: boolean;
  /** Turnstile's key for this site, when emails are asked for through it (human.ts). */
  check: string | null;
}
/** none: this server has no accounts (`make translate`). out: signed out. ended: was signed in, and has to again. */
export type Account = { state: "asking" | "none" | "out" } | { state: "in" | "ended"; user: User | null };
export type Saving = "saved" | "saving" | "waiting";

const WAIT = 1200;
const RETRY = 15_000;
/** As many strings as the server takes at once. */
const MOST = 400;

const call = async <T>(path: string, method = "GET", body?: unknown): Promise<T> => {
  const r = await fetch(path, {
    method,
    headers: body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw Object.assign(new Error(`${path}: ${r.status}`), { status: r.status });
  return (await r.json()) as T;
};

/** `take` is given a language's work when the server's copy changes what's here. */
export function useAccount(lang: Lang, take: (l: Lang, d: Draft) => void) {
  const [account, setAccount] = useState<Account>({ state: "asking" });
  const [ways, setWays] = useState<Ways>({ github: false, email: false, send: false, check: null });
  const [saving, setSaving] = useState<Saving>("saved");
  const taking = useRef(take);
  useEffect(() => {
    taking.current = take;
  });
  // One at a time: work fetched while some is on its way would be from before it.
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const inLine = useCallback(<T>(f: () => Promise<T>): Promise<T> => {
    const p = line.current.then(f, f);
    line.current = p.catch(() => {});
    return p;
  }, []);
  const timer = useRef<number | undefined>(undefined);

  const ended = useCallback((e: unknown) => {
    if ((e as { status?: number }).status !== 401) return false;
    setAccount((a) => ("user" in a ? { state: "ended", user: a.user } : { state: "ended", user: null }));
    return true;
  }, []);

  /** Sends everything there is to send. False when some couldn't be. */
  const send = useCallback(
    (): Promise<boolean> =>
      inLine(async () => {
        window.clearTimeout(timer.current);
        const who = owner();
        if (!who) return true;
        try {
          for (const l of unsentLangs(who))
            for (let keys = [...unsent(l, who)]; keys.length; keys = [...unsent(l, who)]) {
              setSaving("saving");
              const d = loadDraft(l, who);
              const rows = Object.fromEntries(keys.slice(0, MOST).map((k) => [k, rowOf(d, k)]));
              await call(`/api/drafts/${l}`, "POST", { rows });
              // Changed again on the way: still to send.
              const now = loadDraft(l, who);
              const left = unsent(l, who);
              for (const [k, row] of Object.entries(rows)) if (JSON.stringify(rowOf(now, k)) === JSON.stringify(row)) left.delete(k);
              setUnsent(l, who, left);
            }
          setSaving("saved");
          return true;
        } catch (e) {
          setSaving("waiting");
          if (!ended(e)) timer.current = window.setTimeout(() => void send(), RETRY);
          return false;
        }
      }),
    [inLine, ended],
  );
  /** Something has changed: sent once the typing stops. */
  const changed = useCallback(() => {
    if (!owner()) return;
    setSaving("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void send(), WAIT);
  }, [send]);

  const fetched = useRef(0);
  const get = useCallback(
    (l: Lang) =>
      inLine(async () => {
        const who = owner();
        if (!who) return;
        try {
          const { rows } = await call<{ rows: Record<string, Row> }>(`/api/drafts/${l}`);
          fetched.current = Date.now();
          const d = merge(loadDraft(l, who), rows, unsent(l, who));
          takeDraft(l, d);
          taking.current(l, d);
        } catch (e) {
          ended(e);
        }
      }),
    [inLine, ended],
  );

  const ask = useCallback(() => {
    call<{ signIn: Ways; user: User | null }>("/api/me")
      .then(({ signIn, user }) => {
        setWays(signIn);
        if (user) {
          adopt(String(user.id));
          setOwner(String(user.id));
          setAccount({ state: "in", user });
        } else if (owner()) setAccount({ state: "ended", user: null });
        else setAccount({ state: signIn.github || signIn.email ? "out" : "none" });
      })
      // No server, or no connection: someone who was signed in still is, and their work waits.
      .catch(() => setAccount(owner() ? { state: "in", user: null } : { state: "none" }));
  }, []);
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    ask();
  }, [ask]);
  // The link in an email signs in in a tab of its own: seen here on coming back.
  const outNow = account.state === "out" || account.state === "ended";
  useEffect(() => {
    if (!outNow) return;
    const back = () => document.visibilityState === "visible" && ask();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [outNow, ask]);

  const inNow = account.state === "in";
  useEffect(() => {
    if (!inNow) return;
    // What's here of theirs, at once; then the server's.
    taking.current(lang, loadDraft(lang));
    void send();
    void get(lang);
    const back = () => {
      if (document.visibilityState !== "visible") return void send();
      void send();
      // It may have been worked on at another computer.
      if (Date.now() - fetched.current > 60_000) void get(lang);
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
    };
  }, [inNow, lang, send, get]);

  const leave = () => {
    const who = owner();
    if (who) forget(who);
    setOwner(null);
    location.assign("/");
  };
  /** Signs out, and takes the work off this browser. False, and still signed in, when some of it isn't online yet. */
  const signOut = async () => {
    if (!(await send())) return false;
    await call("/api/signout", "POST").catch(() => {});
    leave();
    return true;
  };
  const deleteAccount = async () => {
    await inLine(() => call("/api/me", "DELETE"));
    leave();
  };
  return { account, ways, flush: send, saving, changed, signOut, deleteAccount };
}

export const NOT_SURE =
  "We couldn’t check that you’re a person and not a program. Try again, or turn off anything that blocks scripts here.";
/** Asks for a link to sign in with. What went wrong, or null when it's on its way. */
export async function emailLink(email: string, back: string, human: string): Promise<string | null> {
  const r = await fetch("/auth/email", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, back, human }),
  }).catch(() => null);
  if (r?.ok) return null;
  const { error } = ((await r?.json().catch(() => null)) ?? {}) as { error?: string };
  if (error === "address") return "That doesn’t look like an email address.";
  if (error === "human") return NOT_SURE;
  if (error === "often") return "That’s several links already. Look for the last one, in your spam folder too, or try again later.";
  if (error === "full") return "No more links can be sent today. Your work is kept in this browser until you sign in.";
  return "The email couldn’t be sent. Try again in a moment.";
}
