// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The email with a link to sign in, and the page the link opens. It has a button, as mail scanners open
// links before people do, and a link works once.

export const MINUTES = 30;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** True when Resend took it. */
export async function sendLink(key: string, from: string, to: string, link: string): Promise<boolean> {
  const site = new URL(link).host;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "user-agent": "two-edged-sword-translate" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Sign in to translate Two-edged Sword",
      text: `Open this link to sign in at ${site}:\n\n${link}\n\nIt works once, for ${MINUTES} minutes. If you didn’t ask for it, ignore this email: nobody can sign in without the link.\n`,
      html: `<div style="font:16px/1.5 system-ui,sans-serif;max-width:480px">
<p>Here’s your link to sign in and translate Two-edged Sword:</p>
<p><a href="${esc(link)}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#7a5a12;color:#fff;text-decoration:none">Sign in</a></p>
<p>It works once, for ${MINUTES} minutes. If the button doesn’t work, copy this into your browser:<br>${esc(link)}</p>
<p style="color:#666">If you didn’t ask for it, ignore this email: nobody can sign in without the link.</p></div>`,
    }),
  });
  if (!r.ok) console.error("resend", r.status, await r.text().catch(() => ""));
  return r.ok;
}

/** `them` is whose link it is, or null for one that has been used or is too old. */
export function linkPage(token: string, them: { email: string; name: string | null } | null): Response {
  const body = them
    ? `<h1>Sign in to translate Two-edged Sword</h1>
<p>As <b>${esc(them.email)}</b></p>
<form method="post" action="/auth/email/confirm">
<input type="hidden" name="t" value="${esc(token)}">
<label>Your name, to be credited by<input name="name" maxlength="80" required autocomplete="name" value="${esc(them.name ?? "")}"></label>
<p class="dim">It’s published with your translations when you send them in. Your email address never is.</p>
<button>Sign in</button>
</form>`
    : `<h1>This link has expired</h1>
<p>A link works once, for ${MINUTES} minutes.</p>
<p><a href="/">Ask for a new one</a></p>`;
  return new Response(
    `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="/icon.png"><title>Sign in · Translate Two-edged Sword</title>
<style>
:root { color-scheme: light dark; --bg: #ddd8cd; --card: #f6f2e9; --fg: #26221a; --dim: #6a6353; --line: #bdb5a3; --field: #fff; --accent: #7a5a12; --on: #fff; }
@media (prefers-color-scheme: dark) { :root { --bg: #2b384c; --card: #364559; --fg: #eef2f7; --dim: #b4c0d0; --line: #55677f; --field: #202b3b; --accent: #e0b252; --on: #221a06; } }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; font: 15px/1.5 system-ui, sans-serif; color: var(--fg); background: var(--bg); }
main { box-sizing: border-box; width: min(420px, 92vw); padding: 24px; background: var(--card); border: 1px solid var(--line); border-radius: 12px; overflow-wrap: anywhere; }
h1 { margin: 0 0 8px; font-size: 18px; } p { margin: 8px 0; } .dim { color: var(--dim); font-size: 13.5px; } a { color: inherit; }
label { display: block; margin-top: 14px; }
input:not([type=hidden]) { box-sizing: border-box; display: block; width: 100%; margin-top: 5px; padding: 8px 11px; font: inherit; color: inherit; background: var(--field); border: 1px solid var(--line); border-radius: 7px; }
button { margin-top: 8px; padding: 8px 18px; font: inherit; color: var(--on); background: var(--accent); border: 0; border-radius: 7px; cursor: pointer; }
</style></head><body><main>${body}</main></body></html>`,
    {
      status: them ? 200 : 410,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        // The form has to say where it's from, but the link goes to nobody else.
        "referrer-policy": "same-origin",
        "x-content-type-options": "nosniff",
        "x-robots-tag": "noindex",
        "content-security-policy":
          "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      },
    },
  );
}
