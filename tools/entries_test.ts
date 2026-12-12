// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Tests of journal entries as both apps make and keep them (src/entries.ts), run with Node:
// node --experimental-strip-types tools/entries_test.ts

import assert from "node:assert/strict";
import { test } from "node:test";
import { entryMatches, newEntry, nowLocal, toKeep, uid, withLink } from "../src/entries.ts";

test("ids and times as entries keep them", () => {
  assert.match(uid(), /^[0-9a-z]{12,}$/);
  assert.notEqual(uid(), uid());
  assert.equal(nowLocal(new Date(2026, 8, 3, 7, 2)), "2026-09-03T07:02");
});

test("a new entry starts with what it's given", () => {
  const e = newEntry({ verses: ["John 3:16"], title: "A title" }, "2026-01-01T00:00");
  assert.deepEqual({ ...e, id: "" }, { id: "", title: "A title", created: "2026-01-01T00:00", updated: "2026-01-01T00:00", verses: ["John 3:16"], tags: [], body: "" });
  assert.deepEqual(newEntry().verses, []);
});

test("a link is added once", () => {
  assert.deepEqual(withLink(["John 3:16"], "John 3:17"), ["John 3:16", "John 3:17"]);
  assert.deepEqual(withLink(["John 3:16"], "John 3:16"), ["John 3:16"]);
});

test("search looks through the title, #tags, links and the text without its Markdown", () => {
  const e = { ...newEntry({ verses: ["John 3:16"], title: "Morning", tags: ["hope"], body: "**Strong** words" }) };
  for (const q of ["", "  ", "morning", "#hope", "john 3", "strong words", " STRONG "]) assert.ok(entryMatches(e, q), q);
  assert.ok(!entryMatches(e, "**strong**"));
  assert.ok(!entryMatches(e, "evening"));
});

test("what's kept: nothing until something is written, a missing title is Untitled", () => {
  assert.equal(toKeep(newEntry({ title: "  " })), null);
  assert.equal(toKeep(newEntry({ body: "Text" }))?.title, "Untitled");
  assert.equal(toKeep(newEntry({ title: " A title " }))?.title, "A title");
});
