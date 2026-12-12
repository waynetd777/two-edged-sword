// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

import { api } from "./api";
import { concordanceRenderings, headwords, lexiconParts, plainText, Token } from "./esword";
import { orderTopics } from "./study";
import { commonest, numbersInVerse, relatedNums, testamentLang, WORD_LIMITS } from "./words";

/** A Strong's number's lexicon entry, in its parts, and how the KJV renders it. */
export interface Lex {
  num: string;
  word: string;
  translit: string;
  pron: string;
  rest: string;
  total?: number;
  html: string;
  renderings: [string, number][];
}

// Entries and renderings looked up already, by module and number. A miss may be a failure, so it
// isn't kept: the next lookup tries again.
const entries = new Map<string, Promise<Omit<Lex, "renderings"> | null>>();
const renderings = new Map<string, Promise<[string, number][]>>();

function cached<T>(cache: Map<string, Promise<T>>, key: string, get: () => Promise<T>, miss: (v: T) => boolean): Promise<T> {
  let p = cache.get(key);
  if (!p) {
    p = get();
    cache.set(key, p);
    p.then((v) => {
      if (miss(v) && cache.get(key) === p) cache.delete(key);
    });
  }
  return p;
}

/** A number's lexicon entry alone (no concordance): null when it has none, or it couldn't be read. */
export const lexEntry = (lexicon: string, num: string) =>
  cached(
    entries,
    `${lexicon}/${num}`,
    () =>
      api
        .article("lexicon", lexicon, num)
        .then((a) => (a ? { num, html: a.html, ...lexiconParts(a.html) } : null))
        .catch(() => null),
    (v) => !v,
  );

/** The KJV's renderings of a number, commonest first as the concordance lists them; none when it can't be read. */
export const lexRenderings = (concordance: string, num: string) =>
  cached(
    renderings,
    `${concordance}/${num}`,
    () =>
      api
        .article("lexicon", concordance, num)
        .then((c) => (c ? concordanceRenderings(c.html) : []))
        .catch(() => [] as [string, number][]),
    (v) => !v.length,
  );

/** A number's entry with its renderings: null without a lexicon or an entry. Never rejects. */
export async function loadLex(
  lexicon: string | null | undefined,
  concordance: string | null | undefined,
  num: string,
): Promise<Lex | null> {
  if (!lexicon) return null;
  const [e, r] = await Promise.all([lexEntry(lexicon, num), concordance ? lexRenderings(concordance, num) : Promise.resolve([])]);
  return e ? { ...e, renderings: r } : null;
}

/** Numbers guessed for a word with none of its own, and where from: the same verse of the Strong's
 *  Bible, or how often the KJV translates the word from each. */
export interface Guess {
  nums: string[];
  from: "verse" | "usage";
}

/** The Strong's numbers behind a word that has none of its own (a Bible without them, a commentary, a
 *  book), guessed the same way on every device. In a Bible verse (`here`): first the word, or a form of
 *  it, in the same verse of the Strong's Bible, with its numbers there; otherwise the two numbers the
 *  KJV most often translates it from, in that Testament's language. Elsewhere, the two commonest in
 *  either language. `find` looks a headword up in the Strong's Bible. Never rejects. */
export async function guessWord(
  word: string,
  find: (headword: string) => Promise<{ num: string; count: number }[]>,
  here?: { book: number; verse?: Token[] },
): Promise<Guess> {
  const forms = headwords(word);
  const there = here?.verse ? numbersInVerse(forms, here.verse, headwords) : [];
  if (there.length) return { nums: there, from: "verse" };
  if (word.length >= 3) {
    const lang = here ? testamentLang(here.book) : undefined;
    for (const h of forms) {
      const nums = commonest(await find(h).catch(() => []), lang);
      if (nums.length) return { nums, from: "usage" };
    }
  }
  return { nums: [], from: "usage" };
}

/** The dictionaries' entries for a tapped word: under the first form of it any dictionary has (`head`,
 *  the word itself when none has), in the dictionaries' order. `find` is the app's find_topics. */
export async function wordTopics<T extends { module: string }>(
  word: string,
  find: (headword: string) => Promise<T[]>,
  order: string[],
): Promise<{ head: string; topics: T[] }> {
  for (const head of headwords(word)) {
    const t = await find(head).catch(() => []);
    if (t.length) return { head, topics: orderTopics(t, order, WORD_LIMITS.lookupTopics) };
  }
  return { head: word.toLowerCase(), topics: [] };
}

/** Word Study's "In your library": the dictionaries' entries for the English words the KJV most often
 *  uses for a number, in the dictionaries' order. */
export async function renderingTopics<T extends { module: string; topic: string }>(
  renderings: [string, number][],
  find: (headword: string) => Promise<T[]>,
  order: string[],
): Promise<T[]> {
  const words = Array.from(new Set(renderings.slice(0, 3).flatMap(([w]) => headwords(w.split(/[\s(]/)[0]).slice(-1))));
  const found: T[] = [];
  for (const w of words)
    for (const t of await find(w).catch(() => [])) if (!found.some((f) => f.module === t.module && f.topic === t.topic)) found.push(t);
  return orderTopics(found, order, WORD_LIMITS.studyTopics);
}

/** Word Study's Related words: the entries of the numbers this one's entry points to. */
export async function relatedEntries(lexicon: string, entry: { num: string; html: string }): Promise<Omit<Lex, "renderings">[]> {
  const all = await Promise.all(relatedNums(entry.html, entry.num).map((n) => lexEntry(lexicon, n)));
  return all.filter((r): r is Omit<Lex, "renderings"> => !!r);
}

/** A related word's definition as its row shows it, plain. */
export const relatedGloss = (rest: string) => plainText(rest.replace(/<num>(.*?)<\/num>/g, "$1")).slice(0, 240);

/** Another lexicon's entry for a number. */
export interface OtherEntry {
  id: string;
  title: string;
  html: string;
}

/** A number's entries in the other lexicons (BDB, Thayer's, Abbott-Smith…): every lexicon but `skip`
 *  (Strong's and the concordance) that has something to say. */
export async function otherEntries(
  modules: { kind: string; id: string; title: string }[],
  skip: (string | null | undefined)[],
  num: string,
): Promise<OtherEntry[]> {
  const all = await Promise.all(
    modules
      .filter((m) => m.kind === "lexicon" && !skip.includes(m.id))
      .map((m) =>
        api
          .article("lexicon", m.id, num)
          .then((a) => (a && plainText(a.html).trim() ? { id: m.id, title: m.title, html: a.html } : null))
          .catch(() => null),
      ),
  );
  return all.filter((x): x is OtherEntry => !!x);
}
