// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Puts the help guides' part of the translation page's file in docs/<lang>/ and mobile/docs/<lang>/.
// tools/dictcheck.py apply runs this; it writes every guide, or none if one has a mistake.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { applyGuide, GUIDES, guidePath, type GuideId } from "../translate/src/guide.ts";

const doc = JSON.parse(readFileSync(process.argv[2], "utf8")) as { language: string; guides?: Record<string, Record<string, string>> };
if (!/^[A-Za-z-]+$/.test(doc.language)) throw new Error("no such language");
const out: [string, string][] = [];
let bad = false;
for (const [id, got] of Object.entries(doc.guides ?? {})) {
  const path = guidePath(id as GuideId, doc.language);
  try {
    if (!(GUIDES as readonly string[]).includes(id)) throw new Error("no such guide");
    if (!existsSync(path)) throw new Error("no such file");
    const r = applyGuide(id as GuideId, readFileSync(guidePath(id as GuideId), "utf8"), readFileSync(path, "utf8"), got);
    out.push([path, r.md]);
    console.log(`${path}: ${r.changed} changed${r.gone.length ? `, ${r.gone.length} left out (their English has changed)` : ""}`);
  } catch (e) {
    bad = true;
    console.log(`${path}: ${(e as Error).message}`);
  }
}
if (bad) {
  console.log("No guide was written.");
  process.exit(1);
}
for (const [path, md] of out) writeFileSync(path, md);
