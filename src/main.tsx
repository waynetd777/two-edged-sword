// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/cinzel-decorative/700.css";
import "@fontsource/cinzel-decorative/900.css";
import "@fontsource/eb-garamond/400.css";
import "@fontsource/eb-garamond/500.css";
import "@fontsource/eb-garamond/600.css";
import "@fontsource/eb-garamond/400-italic.css";
import "@fontsource-variable/source-serif-4/opsz.css";
import "@fontsource-variable/source-serif-4/opsz-italic.css";
import "@fontsource-variable/literata/opsz.css";
import "@fontsource-variable/literata/opsz-italic.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght.css";
import "@fontsource-variable/atkinson-hyperlegible-next/wght-italic.css";
import App from "./App";
import { TrayWindow } from "./TrayWindow";
import "./styles.css";
import { isMac } from "./keys";
import { applyStoredLang } from "./i18n";

// WebKit's own right-click menu offers Reload, which throws away the app's state. Keep it only
// where it's useful — in text fields and on selected text — and leave custom menus to their owners.
document.addEventListener("contextmenu", (e) => {
  const t = e.target as HTMLElement | null;
  if (t?.closest("input, textarea, [contenteditable]:not([contenteditable='false'])")) return;
  if (window.getSelection()?.toString()) return;
  e.preventDefault();
});

// If anything fails before the first screen, say so on the splash rather than leaving it spinning.
function showStartupError(msg: string) {
  const el = document.querySelector("#splash .what");
  if (el) {
    el.textContent = `Something went wrong: ${msg}`;
    (el as HTMLElement).style.whiteSpace = "pre-wrap";
    (el as HTMLElement).style.maxWidth = "80vw";
    (el as HTMLElement).style.fontStyle = "normal";
  }
}
window.addEventListener("error", (e) => showStartupError(`${e.message}\n${e.error?.stack ?? ""}`.slice(0, 1200)));
window.addEventListener("unhandledrejection", (e) => showStartupError(String(e.reason).slice(0, 1200)));

// macOS's traffic lights sit over the page (styles.css); Windows has its own title bar.
document.documentElement.classList.toggle("mac", isMac);

// Last launch's language, from the mirror i18n.setLang leaves: an RTL user must not see the
// layout flash LTR while settings load from disk. Settings win again as soon as they arrive.
applyStoredLang();

// The menu-bar window (src-tauri/src/tray.rs) runs the same page with ?view=tray.
const tray = new URLSearchParams(location.search).get("view") === "tray";
if (tray) {
  document.documentElement.classList.add("tray-view");
  document.getElementById("splash")?.remove();
}
ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>{tray ? <TrayWindow /> : <App />}</React.StrictMode>,
);
