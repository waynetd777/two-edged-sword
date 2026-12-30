// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));

// The translation page: index.html is the page, app.html the desktop app running inside it, twice, phone.html the phone app and guide.html
// a help guide in its place.
export default defineConfig({
  root: here,
  base: "./",
  plugins: [react()],
  clearScreen: false,
  server: { port: 1434, strictPort: true, fs: { allow: [resolve(here, "..")] } },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: { input: ["index.html", "app.html", "phone.html", "guide.html"].map((f) => resolve(here, f)) },
  },
});
