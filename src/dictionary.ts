// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Dictionaries looked up the same way on every device (CLAUDE.md, Four places): the names an entry answers to,
// what "See X" links to, and which dictionaries have an entry for what's typed. Each app passes its own way of
// asking a dictionary for its entries (`Topics`), so nothing here knows which app it is in.

/** A dictionary's entries starting with `prefix` (all of them for ""), at most `limit`. */
export type Topics = (module: string, prefix: string, limit: number) => Promise<string[]>;

/** A dictionary's topics by the names a cross-reference may use ("See EKRON", "See PARABLE"): each topic's own name,
 *  then the parts of a combined one ("Ekron; Ekronite"), without a numbered or bracketed qualifier ("Absalom (1)",
 *  "Enon (Aenon)"), and singular or plural. A topic's own name always wins; else the first topic to claim a name. */
export function topicNames(ts: string[]): Map<string, string> {
  const m = new Map(ts.map((t) => [t.toLowerCase(), t]));
  const add = (k: string, t: string) => k && !m.has(k) && m.set(k, t);
  for (const t of ts)
    for (const part of t.toLowerCase().split(/\s*;\s*/)) {
      const bare = part.replace(/\s*\([^)]*\)\s*$/, "").trim();
      for (const k of [part, bare]) {
        add(k, t);
        add(k.endsWith("s") ? k.slice(0, -1) : k + "s", t);
      }
    }
  return m;
}

// A dictionary's names, loaded once per module a session; asked again after a failure.
const indexes = new Map<string, Promise<Map<string, string>>>();
/** A dictionary's entry names (topicNames), lower-cased to the real name. */
export function topicIndex(module: string, topics: Topics): Promise<Map<string, string>> {
  let p = indexes.get(module);
  if (!p) {
    p = topics(module, "", 200000).then(topicNames);
    p.catch(() => indexes.delete(module));
    indexes.set(module, p);
  }
  return p;
}

/** The entry a name refers to ("See ASTRONOMY" → "Astronomy"), but not the entry being read (`self`). */
export const seeTopic = (names: Map<string, string> | null | undefined, self?: string) => (name: string) => {
  const t = names?.get(name.toLowerCase());
  return t && t !== self ? t : undefined;
};

/** The dictionaries (by id) with an entry starting with what's typed. */
export async function dictionariesWith(ids: string[], typed: string, topics: Topics): Promise<Set<string>> {
  const has = await Promise.all(
    ids.map((id) =>
      topics(id, typed, 1).then(
        (ts) => ts.length > 0,
        () => false,
      ),
    ),
  );
  return new Set(ids.filter((_, i) => has[i]));
}

/** With nothing open in the dictionary: `verb` is how a word is chosen there ("Click", "Tap"). */
export const dictionaryEmpty = (verb: "Click" | "Tap") => `${verb} a word in the text, or type one above.`;
