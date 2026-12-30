// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// "Send my work": what's about to happen, before it does; then thanks, and where it went. The server makes
// the pull request (worker/send.ts) from what it has kept, so everything is saved there first.

import { useEffect, useRef, useState } from "react";
import type { User } from "./account";

interface Last {
  url: string;
  state: "open" | "merged" | "closed";
  strings: number;
  sent: number;
}

const WRONG: Record<string, string> = {
  nothing: "Everything you’ve changed is in the app already, so there’s nothing new to send.",
  left: "The English of what you changed is different now, so it can’t be sent. Reload the page to see it.",
  often: "You’ve only just sent some. Wait a minute, then try again.",
  full: "No more can be sent today. Your work is saved: send it tomorrow.",
  "not signed in": "You’ve been signed out. Sign in again, then send it.",
};
const FAILED = "It couldn’t be sent. Your work is safe: try again in a few minutes.";
const many = (n: number) => `${n.toLocaleString("en")} ${n === 1 ? "translation" : "translations"}`;

export function SendWork({
  lang,
  language,
  changed,
  user,
  signedIn,
  flush,
  signIn,
  download,
  onClose,
}: {
  lang: string;
  language: string;
  /** How many translations differ from the app's. */
  changed: number;
  user: User | null;
  signedIn: boolean;
  /** Saves what isn't online yet; false when it couldn't. */
  flush: () => Promise<boolean>;
  signIn: () => void;
  download: () => void;
  onClose: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const [last, setLast] = useState<Last | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<(Last & { left: number }) | null>(null);
  const [problem, setProblem] = useState("");
  useEffect(() => box.current!.showModal(), []);
  useEffect(() => {
    if (!signedIn) return;
    let on = true;
    fetch(`/api/send/${lang}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ last: Last | null }>) : null))
      .then((r) => on && setLast(r?.last ?? null))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [lang, signedIn]);
  const close = () => box.current!.close();

  const send = async () => {
    setSending(true);
    setProblem("");
    try {
      if (!(await flush())) return setProblem("Your last changes aren’t saved online yet. Check your connection, then try again.");
      const r = await fetch(`/api/send/${lang}`, { method: "POST" });
      const got = (await r.json()) as Last & { left: number; error?: string };
      if (r.ok) setSent(got);
      else setProblem(WRONG[got.error ?? ""] ?? FAILED);
    } catch {
      setProblem(FAILED);
    } finally {
      setSending(false);
    }
  };

  const name = user?.name ?? user?.login;
  const adding = last?.state === "open";
  return (
    <dialog
      ref={box}
      className="keys send"
      aria-labelledby="send"
      onClose={onClose}
      onCancel={(e) => sending && e.preventDefault()}
      onClick={(e) => e.target === box.current && !sending && close()}
    >
      {sent ? (
        <div>
          <h2 id="send">Thank you{name ? `, ${name}` : ""}!</h2>
          <p>
            Your {language} is on its way: {many(sent.strings)}, to be checked and then added to Two-edged Sword. You’re helping people read
            and study God’s Word in their own language.
          </p>
          {sent.left > 0 && <p className="hint">{many(sent.left)} couldn’t go, as the English has changed since.</p>}
          <p className="hint">You can carry on translating, and send again whenever you like.</p>
          <div className="acts">
            <button className="primary" autoFocus onClick={close}>
              Carry on
            </button>
            <a href={sent.url} target="_blank" rel="noreferrer">
              See what you sent
            </a>
          </div>
        </div>
      ) : !signedIn ? (
        <div>
          <h2 id="send">Sign in to send your work</h2>
          <p>It’s so that your translations can be credited to you. What you’ve done here comes with you.</p>
          <div className="acts">
            <button
              className="primary"
              autoFocus
              onClick={() => {
                close();
                signIn();
              }}
            >
              Sign in
            </button>
            <button onClick={close}>Not now</button>
            <button className="last" onClick={download}>
              Download it instead
            </button>
          </div>
        </div>
      ) : (
        <div>
          <h2 id="send">{changed ? `Send your ${language} translations?` : "Nothing to send yet"}</h2>
          {changed ? (
            <>
              <p>
                {adding
                  ? `You sent some earlier that are still being checked. This brings them up to date, ${many(changed)} in all.`
                  : `You’ve changed ${many(changed)}. They’ll be checked before they go in the app.`}
              </p>
              <p className="hint">
                They’re published online{name ? <> with your name, “{name}”</> : " with your name"}, where anyone can see them, and become
                part of Two-edged Sword, which is free for everyone to use and share. Your email address isn’t published.
              </p>
            </>
          ) : (
            <p>You haven’t changed any {language} translations. What you’ve found right is saved, and is counted when you send a change.</p>
          )}
          {last && (
            <p className="hint">
              {last.state === "merged"
                ? `The last you sent, ${many(last.strings)}, will be in the app’s next version. Thank you! `
                : last.state === "closed"
                  ? "The last translations you sent weren’t added. "
                  : ""}
              <a href={last.url} target="_blank" rel="noreferrer">
                {last.state === "closed" ? "See why" : "See what you sent"}
              </a>
            </p>
          )}
          {problem && (
            <p className="warn" role="alert">
              {problem}
            </p>
          )}
          <div className="acts">
            {changed > 0 && (
              <button className="primary" autoFocus disabled={sending} onClick={() => void send()}>
                {sending ? "Sending…" : "Send"}
              </button>
            )}
            <button disabled={sending} onClick={close}>
              {changed ? "Not yet" : "Close"}
            </button>
            <button className="last" disabled={sending} onClick={download}>
              Download a file
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
