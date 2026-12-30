// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Guards the language graph the tests and tools load with Node:
// node --experimental-strip-types tools/lang_test.ts
// Node's type-stripping only resolves imports that end in .ts, so an extensionless import added
// anywhere in src/lang (or in i18n.ts, which they reach through) breaks this and not the bundler.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DICTS } from "../src/lang/index.ts";
import en from "../src/lang/en.ts";
import { kjvStrings } from "./kjv_strings.ts";

// Strings a language may lack for now.
const waiting = new Set(readFileSync("tools/i18n-untranslated.txt", "utf8").split("\n"));

test("every language loads under node and carries English's keys", () => {
  assert.ok(Object.keys(en).length > 1000, "the English dictionary looks truncated");
  const locs = Object.keys(DICTS);
  assert.equal(locs.length, 55, "expected 55 interface languages besides English");
  for (const loc of locs) {
    const missing = Object.keys(en).filter((k) => !(k in DICTS[loc]!) && !waiting.has(k));
    assert.deepEqual(missing, [], `${loc} is missing ${missing.length} key(s): ${missing.slice(0, 3).join(", ")}`);
  }
});

test("KJV History's words are all in English's dictionary, to be translated", () => {
  const missing = kjvStrings().filter((s) => !(s in en));
  assert.deepEqual(missing, [], "add them to src/lang/en/kjv.ts (tools/kjv_strings.ts prints them)");
});
