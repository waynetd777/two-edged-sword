// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The translation page's marks (translate/src/tags.ts): node --experimental-strip-types tools/translate_test.ts

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mdHtml, forPlatform } from "../src/helpMd.ts";
import { applyGuide, change, GUIDES, guidePath, guideProblems, mismatch, names, pieces, SYSTEMS } from "../translate/src/guide.ts";
import en from "../src/lang/en.ts";
import phoneApp from "../src/lang/en/phoneApp.ts";
import phoneQuiet from "../src/lang/en/phoneQuiet.ts";
import phoneRead from "../src/lang/en/phoneRead.ts";
import phoneStudy from "../src/lang/en/phoneStudy.ts";
import { groups, REST } from "../translate/groups.ts";
import { hasTags, read, remake, strip, wrap } from "../translate/src/tags.ts";

const a = wrap(0, "Read");
assert.deepEqual(read(a), { text: "Read", spans: [{ id: 0, from: 0, to: 4 }] });
assert.equal(strip(a), "Read");
assert.ok(hasTags(a) && !hasTags("Read"));

// Text around it, and one string inside another's placeholder.
const b = `${wrap(5, `Open ${wrap(300, "Romans")} now`)} · ${wrap(2, "x")}`;
assert.deepEqual(read(b), {
  text: "Open Romans now · x",
  spans: [
    { id: 5, from: 0, to: 15 },
    { id: 300, from: 5, to: 11 },
    { id: 2, from: 18, to: 19 },
  ],
});
assert.equal(
  remake(b, (id) => `<${id}>`),
  "<5> · <2>",
);

// Cut in two: the first part keeps its string, and neither can be made again.
const [first, last] = wrap(9, "Read {x} now").split("{x}");
assert.deepEqual(read(first), { text: "Read ", spans: [{ id: 9, from: 0, to: 5 }] });
assert.deepEqual(read(last), { text: " now", spans: [] });
assert.equal(
  remake(first, () => "!"),
  null,
);
assert.equal(
  remake(last, () => "!"),
  null,
);

// The isolates the app puts round names in a right-to-left interface are left alone.
assert.equal(read(wrap(1, "\u2068KJV\u2069")).text, "\u2068KJV\u2069");
// Every string is in one group, and few in none: a new source file is to be added to translate/groups.ts.
const phone = { ...phoneApp, ...phoneQuiet, ...phoneRead, ...phoneStudy };
for (const [app, keys] of [
  ["desktop", Object.keys(en).filter((k) => !(k in phone))],
  ["mobile", Object.keys(phone)],
] as const) {
  const got = groups(keys, app, ".");
  assert.deepEqual(got.flatMap((g) => g.keys).sort(), [...keys].sort());
  const rest = got.find((g) => g.name === REST)?.keys ?? [];
  assert.ok(rest.length <= 15, `in no group of translate/groups.ts: ${rest.join(" | ")}`);
}

// The help guides: every translation has the English guide's pieces in the same order.
const read_ = (p: string) => readFileSync(p, "utf8");
const wrong: string[] = [];
let count = 0;
for (const id of GUIDES) {
  const en = pieces(read_(guidePath(id)));
  assert.equal(new Set(names(id, en)).size, en.length);
  for (const lang of readdirSync("docs")) {
    const path = guidePath(id, lang);
    if (!existsSync(path)) continue;
    const md = read_(path),
      ps = pieces(md);
    count++;
    const off = mismatch(en, ps);
    if (off) wrong.push(`${path}: doesn't line up at ${off}`);
    // Each piece is where it says, and no words are lost by writing them all back.
    const again = pieces(change(md, ps, new Map(ps.map((p, i) => [i, p.text]))));
    assert.deepEqual(
      again.map((p) => p.text),
      ps.map((p) => p.text),
      path,
    );
    // The help makes one element of each, so the page can tell which was clicked.
    const shown = md
      .split("\n")
      .filter((l) => !/^#{1,2} |^<!-- source|images\/|^\s*<\/?(sub|table|tr|td)\b|^\[[^\]]+\]\(#[\w-]+\)( · |$)/.test(l))
      .join("\n");
    const html = mdHtml(forPlatform(shown, ["github"], SYSTEMS), (x) => x);
    const n = (html.match(/<(h4|p|li|th|td|blockquote)>/g) ?? []).length;
    const want = ps.filter((p) => p.kind !== "h1" && p.kind !== "h2").length;
    if (n !== want) wrong.push(`${path}: ${want} pieces, but the help shows ${n}`);
  }
}
assert.deepEqual(wrong, []);
assert.ok(count > 500);

// Changing one piece changes only its line; a lost link is refused.
const enMd = "# A\n\nSee [Read](app:read).\n\n- One\n- Two\n\n| K | V |\n|---|---|\n| a \\| b | c |\n";
const trMd = "# B\n\nSien [Lees](app:read).\n\n- Een\n- Twee\n\n| S | W |\n|---|---|\n| a \\| b | d |\n";
assert.equal(applyGuide("ask", enMd, trMd, { "ask\nTwo": "Tweede" }).md, trMd.replace("Twee", "Tweede"));
assert.equal(applyGuide("ask", enMd, trMd, { "ask\nc": "e" }).md, trMd.replace("| d |", "| e |"));
assert.throws(() => applyGuide("ask", enMd, trMd, { "ask\nSee [Read](app:read).": "Sien Lees." }), /link/);
assert.deepEqual(applyGuide("ask", enMd, trMd, { "ask\nThree": "Drie" }).gone, ["ask\nThree"]);
assert.deepEqual(guideProblems("li", "**Read**", "**Lees**"), []);

console.log("translate: ok");
