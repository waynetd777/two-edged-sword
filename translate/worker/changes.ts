// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A translator's changes put in a language's dictionary (src/lang/<lang>.ts), leaving the rest of the file
// as it is: what tools/dictcheck.py apply does, for the server. Only ever writes strings in quotes, so
// nothing a translator types can be code. Laid out as prettier does it.

type Entry = string | Record<string, string>;

const WIDTH = 140;
const FORMS = ["one", "two", "few", "many", "other"];
const QUOTED = `"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'`;
const ENTRY = () => new RegExp(`\\n  (${QUOTED}|[A-Za-z_$][\\w$]*):\\s*(${QUOTED}|\\{(?:${QUOTED}|[^"'}])*\\}),(?=\\n)`, "g");
const FORM = () => new RegExp(`(\\w+):\\s*(${QUOTED})`, "g");

const ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r" };
const unquote = (s: string) =>
  /^["']/.test(s)
    ? s
        .slice(1, -1)
        .replace(/\\(?:u([\da-fA-F]{4})|(.))/g, (_, u: string | undefined, c: string) =>
          u ? String.fromCharCode(parseInt(u, 16)) : (ESCAPES[c] ?? c),
        )
    : s;
const quote = (s: string) => {
  const q = s.split('"').length > s.split("'").length ? "'" : '"';
  const out = s
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t")
    .replace(/\r/g, "\\r")
    .replace(/[\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);
  return q + out.replaceAll(q, `\\${q}`) + q;
};
const nameOf = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : quote(k));

/** How wide a line is, for whether it fits: Chinese, Japanese and Korean letters are two, accents of their own none. */
const WIDE =
  /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua000-\ua4cf\ua960-\ua97f\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]|\p{Emoji_Presentation}/u;
const width = (s: string) => {
  let n = 0;
  for (const c of s) if (!/[\p{Mn}\p{Me}]/u.test(c)) n += WIDE.test(c) ? 2 : 1;
  return n;
};
const property = (indent: string, name: string, value: string) => {
  const line = `${indent}${name}: ${value},`;
  // Where a name is no longer than the indent, a new line would gain nothing.
  return width(line) <= WIDTH || width(name) <= 2 ? line : `${indent}${name}:\n${indent}  ${value},`;
};
function written(name: string, e: Entry): string {
  if (typeof e === "string") return property("  ", name, quote(e));
  const forms = Object.entries(e).map(([f, s]) => [f, quote(s)]);
  const line = `  ${name}: { ${forms.map(([f, s]) => `${f}: ${s}`).join(", ")} },`;
  return width(line) <= WIDTH ? line : `  ${name}: {\n${forms.map(([f, s]) => property("    ", f, s)).join("\n")}\n  },`;
}

interface Found {
  /** As it's written in the file. */
  name: string;
  from: number;
  to: number;
  value: Entry;
}
/** Every entry of a dictionary, by its English. */
export function entries(ts: string): Map<string, Found> {
  const out = new Map<string, Found>();
  for (const m of ts.matchAll(ENTRY()))
    out.set(unquote(m[1]), {
      name: m[1],
      from: m.index + 1,
      to: m.index + m[0].length,
      value: m[2].startsWith("{") ? Object.fromEntries([...m[2].matchAll(FORM())].map((f) => [f[1], unquote(f[2])])) : unquote(m[2]),
    });
  return out;
}

const tidy = (e: Entry): Entry =>
  typeof e === "string" ? e : Object.fromEntries(FORMS.filter((f) => typeof e[f] === "string" && e[f]).map((f) => [f, e[f]]));
/** Whatever the order of a plural's forms. */
export const same = (a: Entry | undefined, b: Entry | undefined) =>
  a !== undefined && b !== undefined && JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));

const holes = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join();
/** Whether it can stand for the English: a plural where that is one, with the same {placeholders}. */
function fits(english: Entry, e: Entry): boolean {
  if (typeof english === "string" || typeof e === "string")
    return typeof english === typeof e && !!(e as string).trim() && holes(english as string) === holes(e as string);
  return (
    !!e.other &&
    Object.keys(english).every((f) => e[f]) &&
    Object.entries(e).every(([f, s]) => holes(english[f] ?? english.other) === holes(s))
  );
}

export interface Changed {
  text: string;
  /** Those that differ from what was there. */
  changed: string[];
  /** Left out: their English has changed since, or they don't fit it. */
  left: string[];
}
export function applyWords(ts: string, english: Map<string, { value: Entry }>, got: Map<string, Entry>): Changed {
  const have = entries(ts);
  const changed: string[] = [],
    left: string[] = [];
  const at: { from: number; to: number; line: string }[] = [];
  let added = "";
  for (const [k, raw] of got) {
    const e = tidy(raw),
      en = english.get(k),
      was = have.get(k);
    if (!en || !fits(en.value, e)) left.push(k);
    else if (!same(was?.value, e)) {
      changed.push(k);
      if (was) at.push({ from: was.from, to: was.to, line: written(was.name, e) });
      else added += `\n${written(nameOf(k), e)}`;
    }
  }
  let text = "",
    from = 0;
  for (const a of at.sort((a, b) => a.from - b.from)) {
    text += ts.slice(from, a.from) + a.line;
    from = a.to;
  }
  text += ts.slice(from);
  const end = text.lastIndexOf("\n};");
  if (end < 0) throw new Error("not a dictionary");
  return { text: text.slice(0, end) + added + text.slice(end), changed, left };
}
/** For the test: an entry written again, as it would be if it changed. */
export const rewritten = (ts: string) => {
  let out = "",
    from = 0;
  for (const f of entries(ts).values()) {
    out += ts.slice(from, f.from) + written(f.name, f.value);
    from = f.to;
  }
  return out + ts.slice(from);
};
