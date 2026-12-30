// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Signing in, and once signed in: whether the work is saved online, signing out, and leaving for good.

import { useEffect, useRef, useState } from "react";
import type { Account, Saving, User } from "./account";

const SAVING: Record<Saving, string> = {
  saved: "Your work is saved online",
  saving: "Saving your work online…",
  waiting: "Not all your work is online yet. It’s kept in this browser, and will be sent when there’s a connection",
};

export function AccountMenu({
  account,
  saving,
  signIn,
  signOut,
  deleteAccount,
}: {
  account: Account;
  saving: Saving;
  signIn: () => void;
  signOut: () => Promise<boolean>;
  deleteAccount: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) menu.current?.focus();
  }, [open]);
  if (account.state === "asking" || account.state === "none") return null;
  if (account.state !== "in")
    return (
      <button
        className={account.state === "ended" ? "primary" : ""}
        data-tip={
          account.state === "ended"
            ? "You’ve been signed out. Your work is kept in this browser, and is saved online again once you sign in"
            : "With your GitHub account. It keeps your work online, so you can carry on at any computer"
        }
        onClick={signIn}
      >
        {account.state === "ended" ? "Sign in again" : "Sign in"}
      </button>
    );
  const { user }: { user: User | null } = account;
  const close = () => {
    setOpen(false);
    setSure(false);
    setProblem("");
    button.current?.focus();
  };
  return (
    <div className="account">
      <button
        ref={button}
        className={`icon ${saving}`}
        aria-label="Your account"
        aria-expanded={open}
        data-tip={open ? undefined : `${user ? `Signed in as ${user.login}. ` : ""}${SAVING[saving]}`}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <svg
          viewBox="0 0 24 24"
          width="17"
          height="17"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
        <i />
      </button>
      {open && (
        <>
          <div className="behind" onMouseDown={close} />
          <div
            className="menu"
            role="dialog"
            aria-label="Your account"
            tabIndex={-1}
            ref={menu}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
              // The page's own keys are for the translation.
              e.stopPropagation();
              e.nativeEvent.stopImmediatePropagation();
            }}
          >
            {user && (
              <p>
                <b>{user.name ?? user.login}</b>
                {user.name && <span className="hint"> {user.login}</span>}
              </p>
            )}
            <p>{SAVING[saving]}.</p>
            <p className="hint">Kept online: your GitHub name and number, and your translations. Not your email address.</p>
            {problem && <p className="warn">{problem}</p>}
            {sure ? (
              <>
                <p>Delete your account here, and all your work that’s saved online and in this browser? This can’t be undone.</p>
                <div className="acts">
                  <button
                    className="danger"
                    onClick={() => void deleteAccount().catch(() => setProblem("It couldn’t be deleted. Try again in a moment."))}
                  >
                    Delete it all
                  </button>
                  <button onClick={() => setSure(false)}>Keep it</button>
                </div>
              </>
            ) : (
              <div className="acts">
                <button
                  data-tip="Your work stays online, and is taken off this browser"
                  onClick={() =>
                    void signOut().then(
                      (ok) =>
                        ok || setProblem("Some of your work isn’t online yet, so you’re still signed in. Try again when you’re connected."),
                    )
                  }
                >
                  Sign out
                </button>
                <button onClick={() => setSure(true)}>Delete my account…</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
