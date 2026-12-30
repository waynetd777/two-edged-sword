// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The translation page's marks (translate/src/tags.ts): node --experimental-strip-types tools/translate_test.ts

import assert from "node:assert/strict";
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
console.log("translate: ok");
