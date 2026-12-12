// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of bookmarks and highlights as both apps keep them (src/marks.ts), run with Node:
// node --experimental-strip-types tools/marks_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import { covers, hlLabel, hlName, HL_COLOURS, HL_DOT, toggled, withHighlights } from "../src/marks.ts";
import { markKey, type Mark } from "../src/sync.ts";

test("the colours: eight, each with a dot, old names read as new", () => {
  assert.equal(HL_COLOURS.length, 8);
  for (const c of HL_COLOURS) assert.match(HL_DOT[c], /^#[0-9a-f]{6}$/);
  assert.equal(hlName("gold"), "yellow");
  assert.equal(hlName("rose"), "red");
  assert.equal(hlName("teal"), "teal");
  assert.equal(hlLabel("blue", { blue: " Promises " }), "Promises");
  assert.equal(hlLabel("blue", {}), "Blue");
});

test("highlights set and cleared over several keys, the old record unchanged", () => {
  const h = { a: "red", b: "red" };
  const n = withHighlights(h, ["b", "c"], "blue");
  assert.deepEqual(n, { a: "red", b: "blue", c: "blue" });
  assert.deepEqual(h, { a: "red", b: "red" });
  assert.deepEqual(withHighlights(n, ["a", "b"], null), { c: "blue" });
});

test("a bookmark toggles by its sync key", () => {
  const v = (verse: number, to?: number): Mark => ({ book: 43, chapter: 3, verse, ...(to ? { to } : {}), bible: "kjv", created: "t" });
  const key = (m: Mark) => markKey(m);
  let list = toggled([], v(16), key);
  assert.equal(list.length, 1);
  list = toggled(list, v(16, 18), key); // a run is another bookmark than its first verse's
  assert.equal(list.length, 2);
  list = toggled(list, { ...v(16), bible: "web", created: "u" }, key); // the same verse in another Bible is the same
  assert.deepEqual(list.map(key), ["bm|v|43.3.16-18"]);
});

test("which verses a bookmark covers", () => {
  const run: Mark = { book: 43, chapter: 3, verse: 16, to: 18, bible: "kjv", created: "t" };
  assert.ok(covers(run, 43, 3, 17));
  assert.ok(!covers(run, 43, 3, 19));
  assert.ok(!covers(run, 43, 4, 17));
  assert.ok(!covers({ module: "m", title: "t", para: 4, created: "t" }, 43, 3, 4));
});
