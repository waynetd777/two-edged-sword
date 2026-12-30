// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Signing in, with GitHub or a link by email, and once signed in: whether the work is saved online, signing out, and leaving for good.

import { type ReactNode, useEffect, useRef, useState } from "react";
import { type Account, emailLink, NOT_SURE, type Saving, type User, type Ways } from "./account";
import { useHuman } from "./human";

const SAVING: Record<Saving, string> = {
  saved: "Your work is saved online",
  saving: "Saving your work online…",
  waiting: "Not all your work is online yet. It’s kept in this browser, and will be sent when there’s a connection",
};

/** Something under a button, with the page behind it closing it. */
function Under({ name, close, children }: { name: string; close: () => void; children: ReactNode }) {
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => menu.current?.focus(), []);
  return (
    <>
      <div className="behind" onMouseDown={close} />
      <div
        className="menu"
        role="dialog"
        aria-label={name}
        tabIndex={-1}
        ref={menu}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
          // The page's own keys are for the translation.
          e.stopPropagation();
          e.nativeEvent.stopImmediatePropagation();
        }}
      >
        {children}
      </div>
    </>
  );
}

interface Opening {
  /** Whether the way to sign in is open: other parts of the page open it too. */
  signingIn: boolean;
  setSigningIn: (open: boolean) => void;
}

function SignIn({ ended, ways, back, signingIn: open, setSigningIn: setOpen }: { ended: boolean; ways: Ways; back: string } & Opening) {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState("");
  const [problem, setProblem] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const { box, human, again } = useHuman(ways.email ? ways.check : null, open && !sent);
  const close = () => {
    setOpen(false);
    setSent("");
    setProblem("");
    button.current?.focus();
  };
  const send = async () => {
    setSending(true);
    setProblem("");
    const answer = await human();
    const wrong = answer === null ? NOT_SURE : await emailLink(email, back, answer);
    if (wrong) again();
    setSending(false);
    if (wrong) setProblem(wrong);
    else setSent(email.trim());
  };
  return (
    <div className="account">
      <button
        ref={button}
        className={ended ? "primary" : ""}
        aria-expanded={open}
        data-tip={
          open
            ? undefined
            : ended
              ? "You’ve been signed out. Your work is kept in this browser, and is saved online again once you sign in"
              : "Keeps your work online, so you can carry on at any computer"
        }
        onClick={() => (open ? close() : setOpen(true))}
      >
        {ended ? "Sign in again" : "Sign in"}
      </button>
      {open && (
        <Under name="Sign in" close={close}>
          {sent ? (
            <>
              <p>
                <b>Look for an email at {sent}</b>
              </p>
              <p>
                Open the link in it within 30 minutes, on the computer you want to translate on. If it isn’t there, look in your spam
                folder.
              </p>
              <div className="acts">
                <button onClick={() => setSent("")}>Use another address</button>
              </div>
            </>
          ) : (
            <>
              <p>Keeps your work online, so you can carry on at any computer. What you’ve done here already comes with you.</p>
              {ways.github && (
                <button className="primary" onClick={() => location.assign(`/auth/github?back=${encodeURIComponent(back)}`)}>
                  Sign in with GitHub
                </button>
              )}
              {ways.email && (
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!sending) void send();
                  }}
                >
                  <label>
                    {ways.github ? "Or by email, without a password" : "By email, without a password"}
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setProblem("");
                      }}
                    />
                  </label>
                  <div ref={box} />
                  <button disabled={sending || !email.trim()}>{sending ? "Sending…" : "Email me a link"}</button>
                </form>
              )}
              {problem && <p className="warn">{problem}</p>}
              <p className="hint">
                Kept online: your name, your translations, and your GitHub name or email address. The email is sent through Resend, and your
                address is never published.{" "}
                <a href="https://two-edged-sword.davies.co.za/privacy.html#translate" target="_blank" rel="noreferrer">
                  Privacy
                </a>
              </p>
            </>
          )}
        </Under>
      )}
    </div>
  );
}

export function AccountMenu({
  account,
  ways,
  back,
  saving,
  signOut,
  deleteAccount,
  ...opening
}: {
  account: Account;
  ways: Ways;
  /** Where signing in comes back to. */
  back: string;
  saving: Saving;
  signOut: () => Promise<boolean>;
  deleteAccount: () => Promise<void>;
} & Opening) {
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  if (account.state === "asking" || account.state === "none") return null;
  if (account.state !== "in") return <SignIn ended={account.state === "ended"} ways={ways} back={back} {...opening} />;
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
        data-tip={open ? undefined : `${user ? `Signed in as ${user.login ?? user.email}. ` : ""}${SAVING[saving]}`}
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
        <Under name="Your account" close={close}>
          {user && (
            <p>
              <b>{user.name ?? user.login}</b>
              {user.name && <span className="hint"> {user.login ?? user.email}</span>}
            </p>
          )}
          <p>{SAVING[saving]}.</p>
          <p className="hint">
            {user && !user.login
              ? "Kept online: your name, your email address, and your translations. Your address is never published."
              : "Kept online: your GitHub name and number, and your translations. Not your email address."}
          </p>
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
        </Under>
      )}
    </div>
  );
}
