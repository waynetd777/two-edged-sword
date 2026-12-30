// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// What can be told wrong about a translation as it's typed: the same rules as tools/dictcheck.py
// (placeholders, a plural's {n}) and tools/faithwords.py (words settled for prayer and Scripture).

import type { Entry, Lang, PluralForms } from "../../src/i18n";

export type Form = keyof PluralForms;
const FORMS: Form[] = ["one", "two", "few", "many", "other"];

/** The plural forms the language counts with (Arabic's "zero" isn't one the app uses). */
export function formsOf(l: Lang): Form[] {
  const has = new Intl.PluralRules(l).resolvedOptions().pluralCategories;
  return FORMS.filter((f) => f === "one" || f === "other" || has.includes(f));
}

/** Some numbers a plural form is used for ("2, 3, 4"), so a translator knows which it is. */
export function examples(l: Lang, f: Form): string {
  const rules = new Intl.PluralRules(l);
  const ns: number[] = [];
  for (let n = 0; n <= 200 && ns.length < 4; n++) if (rules.select(n) === f) ns.push(n);
  return ns.join(", ");
}

const holes = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])];

export function problems(src: Entry, got: Entry): string[] {
  const out: string[] = [];
  const one = (from: string, to: string, name?: string) => {
    const at = name ? ` in “${name}”` : "";
    if (!to.trim()) return void out.push(`Nothing written${at}.`);
    const a = holes(from),
      b = holes(to);
    for (const h of a) if (!b.includes(h)) out.push(`${h} is missing${at}. The app puts a name or number there.`);
    for (const h of b) if (!a.includes(h)) out.push(`${h}${at} isn't in the English, so it would show as it is.`);
  };
  if (typeof src === "string") one(src, typeof got === "string" ? got : got.other);
  else if (typeof got === "string") one(src.other, got);
  else for (const [f, s] of Object.entries(got)) one(src[f as Form] ?? src.other, s, f);
  return out;
}

export interface FaithWord {
  topic: string;
  term: string;
  reason: string;
  keys?: string[];
  avoid?: string[];
}

const FILES = import.meta.glob<FaithWord[]>("../../tools/faith-words/*.json", { import: "default" });

export const faithWords = (l: Lang): Promise<FaithWord[]> => FILES[`../../tools/faith-words/${l}.json`]?.() ?? Promise.resolve([]);

export function faithProblems(words: FaithWord[], k: string, got: Entry): string[] {
  const text = typeof got === "string" ? got : Object.values(got).join(" ");
  return words.flatMap((w) => [
    ...(w.keys?.includes(k) && !text.includes(w.term) ? [`“${w.term}” is the word settled for ${w.topic}: ${w.reason}`] : []),
    ...(w.avoid ?? []).filter((a) => text.includes(a)).map((a) => `“${a}” is a word to avoid for ${w.topic}: ${w.reason}`),
  ]);
}
