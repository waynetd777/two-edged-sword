// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The tapped-word look-up and Word Study as every device has them (CLAUDE.md, Four places): their
// wording, their limits, and the rules that need no module read (lexicon.ts has those that do).
// Tested by tools/words_test.ts.

/** The number Word Study opens on before any has been asked for: agapē, as its box suggests. */
export const WORD_DEFAULT = "G26";

/** Whether the box holds a Strong's number ("g26") rather than a word to look up. */
export const isStrongsNum = (t: string) => /^[GH]\d+$/i.test(t.trim());

/** How many of each thing is shown. */
export const WORD_LIMITS = {
  /** Numbers guessed for a word with none of its own. */
  guesses: 2,
  /** KJV renderings in the look-up, and in Word Study. */
  lookupRenderings: 7,
  studyRenderings: 8,
  /** Dictionary entries in the look-up, and in Word Study's "In your library". */
  lookupTopics: 6,
  studyTopics: 8,
  /** Greek and Hebrew words listed for an English word, and for a transliteration. */
  lookupWords: 24,
  translitHits: 12,
  /** Forms of the English word beside each. */
  lookupForms: 4,
  /** Related words, from the numbers an entry points to. */
  related: 5,
  /** Verses listed with a number. */
  verses: 300,
  /** Another lexicon's entry is cut short past this many paragraphs or characters. */
  previewParas: 3,
  previewChars: 1200,
};

/** The wording, the desktop's. */
export const WORDS = {
  search: "Search",
  wordStudy: "Word study",
  dictionary: "Dictionary",
  dictionaries: "Dictionaries",
  commentary: "Commentary on this verse",
  studyVerse: "Study this verse",
  renderings: "KJV translates it",
  related: "Related words",
  library: "In your library",
  showAll: "Show all",
  showLess: "Show less",
  needsLexicon: "Word study needs a Strong's lexicon in your library.",
  /** No number could be found or guessed for a word. */
  none: (word: string) => `No Greek or Hebrew word found for “${word}”.`,
  /** Over numbers guessed from how the KJV most often translates the word. */
  guessed: (word: string) => `The Greek and Hebrew words the KJV most often translates “${word.toLowerCase()}”:`,
  /** Over numbers taken from the same verse of the KJV, in a Bible with none of its own. */
  fromVerse: (word: string) => `This Bible has no Strong's numbers. “${word}” in this verse of the KJV:`,
  noEntry: (num: string) => `No entry for ${num}.`,
  lookingUp: (q: string) => `Looking up “${q}”…`,
  translated: (q: string, total: number) => `Translated “${q}” in the KJV · ${total.toLocaleString()} times`,
  soundsLike: (q: string) => `Sounds like “${q}”`,
  noMatch: (q: string) => `Nothing in the KJV or the lexicon matches “${q}”.`,
  failed: (e: unknown) => `Couldn't look that up: ${e}`,
};

/** A verse's token, as far as guessing needs it (esword.tsx's Token is one). */
export interface TaggedWord {
  text: string;
  word: boolean;
  strongs: string[];
  showNums?: string[];
}

/** The language of a book's Strong's numbers: Hebrew's for the Old Testament, Greek's for the New; neither elsewhere. */
export const testamentLang = (book: number): "G" | "H" | undefined =>
  book >= 1 && book <= 39 ? "H" : book <= 66 && book >= 40 ? "G" : undefined;

/** The numbers a word has in the same verse of a Strong's Bible: those of the first word there that is
 *  it, or a form of it. `forms` are the word's headwords and `formsOf` gives any other word's. */
export function numbersInVerse(forms: string[], verse: TaggedWord[], formsOf: (word: string) => string[]): string[] {
  return verse.find((k) => k.word && k.strongs.length && formsOf(k.text).some((f) => forms.includes(f)))?.strongs ?? [];
}

/** The numbers a word is most often translated from, commonest first; `lang` keeps to one language. */
export function commonest(ns: { num: string; count: number }[], lang?: "G" | "H"): string[] {
  return ns
    .filter((n) => !lang || n.num.startsWith(lang))
    .sort((a, b) => b.count - a.count)
    .slice(0, WORD_LIMITS.guesses)
    .map((n) => n.num);
}

/** What "Word study" opens for a tapped word: its number when that is known (its own, or the same
 *  verse's in the KJV); otherwise the English word, to list the Greek and Hebrew words behind it. */
export const studyTarget = (word: string, num: string | undefined, known: boolean) => (known && num ? num : word.toLowerCase());

/** The Greek and Hebrew words listed for an English word: commonest first, the first few. */
export function lookupWords<T extends { count: number }>(words: T[]): T[] {
  return [...words].sort((a, b) => b.count - a.count).slice(0, WORD_LIMITS.lookupWords);
}

/** Whether a verse's word is marked as carrying a number in Word Study: the word the number follows. */
export const carries = (t: TaggedWord, num: string) => t.word && !!t.showNums?.includes(num);

/** The numbers an entry points to ("from G25"), for Related words: not its own, each once. */
export function relatedNums(html: string, num: string): string[] {
  const all = Array.from(html.matchAll(/<num>([GH]\d+)<\/num>/g)).map((m) => m[1]);
  return Array.from(new Set(all.filter((n) => n !== num))).slice(0, WORD_LIMITS.related);
}

/** Another lexicon's entry as it first shows: whole, or (a long one: BDB's run to pages) its opening paragraphs. */
export function lexiconPreview(html: string): { long: boolean; preview: string } {
  const paras = html.match(/<p>[\s\S]*?<\/p>/g) ?? [html];
  const long = paras.length > WORD_LIMITS.previewParas || html.length > WORD_LIMITS.previewChars;
  return { long, preview: long ? paras.slice(0, WORD_LIMITS.previewParas).join("") : html };
}
