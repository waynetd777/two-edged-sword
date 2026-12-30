// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import type { Plugin } from "vite";
import en from "../src/lang/en";
import phoneApp from "../src/lang/en/phoneApp";
import phoneQuiet from "../src/lang/en/phoneQuiet";
import phoneRead from "../src/lang/en/phoneRead";
import phoneStudy from "../src/lang/en/phoneStudy";
import { groups } from "./groups";

const here = dirname(fileURLToPath(import.meta.url));

/** `virtual:groups`: the strings in their groups (groups.ts). While `make translate` runs they're as they were when it started. */
const grouped = (): Plugin => ({
  name: "groups",
  resolveId: (id) => (id === "virtual:groups" ? "\0groups" : undefined),
  load(id) {
    if (id !== "\0groups") return;
    const phone = { ...phoneApp, ...phoneQuiet, ...phoneRead, ...phoneStudy };
    const root = resolve(here, "..");
    const desktop = Object.keys(en).filter((k) => !(k in phone));
    const all = { desktop: groups(desktop, "desktop", root), mobile: groups(Object.keys(phone), "mobile", root) };
    return `export default ${JSON.stringify(all)}`;
  },
});

/** For some minutes after an update, Cloudflare answers from the old version and the new, so a file can be missing
 *  for a moment. Each page then opens again until it has them all: every 3 seconds, for a minute at most. */
const AGAIN = `(() => {
  const key = "tes-again:" + location.pathname + location.search;
  const tries = Number(sessionStorage.getItem(key) ?? 0);
  let going = false;
  const again = () => {
    if (going || tries >= 20) return;
    going = true;
    sessionStorage.setItem(key, String(tries + 1));
    setTimeout(() => location.reload(), 3000);
  };
  addEventListener("vite:preloadError", again);
  addEventListener("error", (e) => e.target instanceof HTMLScriptElement && again(), true);
  setTimeout(() => going || sessionStorage.removeItem(key), 15000);
})();`;
/** What the pages may load and run: their own files, AGAIN by its hash, and Cloudflare's check that someone's a person
 *  (src/human.ts). Anything else that got in wouldn't run, or have anywhere to send to. */
const ONLY = [
  "default-src 'self' data: blob:",
  `script-src 'self' 'sha256-${createHash("sha256").update(AGAIN).digest("base64")}' https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "frame-src 'self' https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");
const head = (): Plugin => ({
  name: "head",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: ONLY }, injectTo: "head-prepend" },
    { tag: "script", children: AGAIN, injectTo: "head-prepend" },
  ],
});

// The translation page: index.html is the page, app.html the desktop app running inside it, twice, phone.html the phone app and guide.html
// a help guide in its place.
export default defineConfig({
  root: here,
  base: "./",
  plugins: [react(), grouped(), head()],
  clearScreen: false,
  server: { port: 1434, strictPort: true, fs: { allow: [resolve(here, "..")] } },
  build: {
    outDir: "dist",
    // Not "assets": some browsers were told to remember for a year that files there were missing.
    assetsDir: "files",
    emptyOutDir: true,
    rollupOptions: { input: ["index.html", "app.html", "phone.html", "guide.html"].map((f) => resolve(here, f)) },
  },
});
