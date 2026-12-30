// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

/** Interface language. Strings are looked up by their English source text (the keys.ts idiom:
 *  a string→string transform at render sites), so anything missing from a dictionary shows in
 *  English rather than as a broken key. See src/lang/ for the dictionaries and docs/development.md. */

import { useSyncExternalStore } from "react";
import { DICTS } from "./lang/index.ts";

export type Lang =
  | "en"
  | "af"
  | "da"
  | "de"
  | "et"
  | "es"
  | "tl"
  | "fr"
  | "hr"
  | "id"
  | "it"
  | "sw"
  | "ht"
  | "la"
  | "hu"
  | "nl"
  | "nb"
  | "pl"
  | "pt-BR"
  | "ro"
  | "sq"
  | "sk"
  | "sl"
  | "sv"
  | "vi"
  | "tr"
  | "is"
  | "cs"
  | "el"
  | "be"
  | "bg"
  | "ru"
  | "sr"
  | "uk"
  | "hy"
  | "he"
  | "ar"
  | "syc"
  | "hi"
  | "bn"
  | "pa"
  | "gu"
  | "or"
  | "ta"
  | "te"
  | "kn"
  | "ml"
  | "th"
  | "my"
  | "am"
  | "km"
  | "ja"
  | "zh-Hans"
  | "zh-Hant"
  | "chr"
  | "ko";

/** The Language dropdown's options. Labels are endonyms — never translated, so a lost user
 *  always finds their own language whatever the interface is showing.
 *  ht, km, my, syc, chr, or, pa, hy and kn deliberately have no dictionary: the first five are
 *  low-resource enough that a machine translation of context-free UI fragments would be worse
 *  than English, and the last four were dropped as not worth finishing. All nine fall back to
 *  English (missing dicts fall back by design); their Bibles and books are unaffected. */
const ALL_LANGS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "af", label: "Afrikaans" },
  { id: "da", label: "Dansk" },
  { id: "de", label: "Deutsch" },
  { id: "et", label: "Eesti" },
  { id: "es", label: "Español" },
  { id: "tl", label: "Filipino" },
  { id: "fr", label: "Français" },
  { id: "hr", label: "Hrvatski" },
  { id: "id", label: "Indonesia" },
  { id: "it", label: "Italiano" },
  { id: "sw", label: "Kiswahili" },
  { id: "ht", label: "Kreyòl Ayisyen" },
  { id: "la", label: "Latin" },
  { id: "hu", label: "Magyar" },
  { id: "nl", label: "Nederlands" },
  { id: "nb", label: "Norsk bokmål" },
  { id: "pl", label: "Polski" },
  { id: "pt-BR", label: "Português (Brasil)" },
  { id: "ro", label: "Română" },
  { id: "sq", label: "Shqip" },
  { id: "sk", label: "Slovenčina" },
  { id: "sl", label: "Slovenščina" },
  { id: "sv", label: "Svenska" },
  { id: "vi", label: "Tiếng Việt" },
  { id: "tr", label: "Türkçe" },
  { id: "is", label: "Íslenska" },
  { id: "cs", label: "Čeština" },
  { id: "el", label: "Ελληνικά" },
  { id: "be", label: "Беларуская" },
  { id: "bg", label: "Български" },
  { id: "ru", label: "Русский" },
  { id: "sr", label: "Српски" },
  { id: "uk", label: "Українська" },
  { id: "hy", label: "Հայերեն" },
  { id: "he", label: "עברית" },
  { id: "ar", label: "العربية" },
  { id: "syc", label: "ܣܘܪܝܝܐ" },
  { id: "hi", label: "हिन्दी" },
  { id: "bn", label: "বাংলা" },
  { id: "pa", label: "ਪੰਜਾਬੀ" },
  { id: "gu", label: "ગુજરાતી" },
  { id: "or", label: "ଓଡ଼ିଆ" },
  { id: "ta", label: "தமிழ்" },
  { id: "te", label: "తెలుగు" },
  { id: "kn", label: "ಕನ್ನಡ" },
  { id: "ml", label: "മലയാളം" },
  { id: "th", label: "ไทย" },
  { id: "my", label: "မြန်မာ" },
  { id: "am", label: "አማርኛ" },
  { id: "km", label: "ខ្មែរ" },
  { id: "ja", label: "日本語" },
  { id: "zh-Hans", label: "简体中文" },
  { id: "zh-Hant", label: "繁體中文" },
  { id: "chr", label: "ᏣᎳᎩ" },
  { id: "ko", label: "한국어" },
];

/** Languages left out of the menus for now, their translations kept: Cherokee's dictionary is
 *  mostly filler words until a speaker can redo it. A saved choice of one shows English. */
const HIDDEN: Lang[] = ["chr"];

/** The languages offered in the menus (ALL_LANGS without HIDDEN). */
export const LANGS = ALL_LANGS.filter((l) => !HIDDEN.includes(l.id));

/** Languages whose dictionary someone who speaks the language has read through, and who: the
 *  language menu marks every other translation as not yet checked. Add a language here once a
 *  speaker has checked it, with their name or handle as they'd like it shown
 *  (docs/development.md › Translations). */
export const CHECKED: Partial<Record<Lang, string>> = {};

/** True for a translation no speaker has checked yet (English is the source, so never). */
export const unchecked = (l: Lang) => l !== "en" && !CHECKED[l];

/** A translated plural, one form per Intl plural category the language has (ar has one/two/few/
 *  many/other, sl has four, he two, zh one). Every form that stands for a count must contain {n}. */
export type PluralForms = { one: string; two?: string; few?: string; many?: string; other: string };
export type Entry = string | PluralForms;
export type Dict = Record<string, Entry>;

let current: Lang = "en";
const listeners = new Set<() => void>();
const pluralRules = new Map<Lang, Intl.PluralRules>();

export const isRtl = (l: Lang) => l === "ar" || l === "he" || l === "syc";
export const getLang = () => current;

/** The active language as a BCP 47 tag, for Intl and toLocale*: the ids above are valid tags. */
export const intlLocale = () => current;

/** Switch the interface language: page lang/dir (RTL flips the layout), the mirror that lets the
 *  next launch start in the right direction before settings load, and a re-render of every useT(). */
export function setLang(l: Lang) {
  if (HIDDEN.includes(l)) l = "en";
  if (l === current) return;
  current = l;
  applyTo(l);
  try {
    localStorage.setItem("tes-lang", l);
  } catch {
    // private mode: this launch still switches, the next one starts from settings
  }
  listeners.forEach((f) => f());
}

function applyTo(l: Lang) {
  document.documentElement.lang = l;
  document.documentElement.dir = isRtl(l) ? "rtl" : "ltr";
}

/** Before the first render: an Arabic or Hebrew user must not see the layout flash LTR while
 *  settings load from disk. Reads the mirror setLang left; settings win as soon as they arrive. */
export function applyStoredLang() {
  let l: string | null = null;
  try {
    l = localStorage.getItem("tes-lang");
  } catch {
    return;
  }
  if (l && LANGS.some((x) => x.id === l)) {
    current = l as Lang;
    applyTo(current);
  }
}

function fill(s: string, params?: Record<string, string | number>) {
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

/** The translation page (translate/) puts a tagger here, to tell which string each piece of the
 *  page's text came from. The apps never set one, so there t() and pn() return the text as it is. */
export type Tagger = (text: string, call: { src: string; params?: Record<string, string | number>; n?: number; other?: string }) => string;
let tagger: Tagger | null = null;
export const setTagger = (f: Tagger | null) => {
  tagger = f;
};

/** Translate an English UI string, substituting {placeholders}; missing params stay as written.
 *  Call it while rendering, never at module top level — a constant built with t() freezes English. */
export function t(src: string, params?: Record<string, string | number>): string {
  const e = current === "en" ? undefined : DICTS[current]?.[src];
  // a plural entry reached through t(): the general form
  const text = fill(typeof e === "string" ? e : (e?.other ?? src), params);
  return tagger ? tagger(text, { src, params }) : text;
}

/** An English UI string in a given language rather than the current one: the language menu shows
 *  each row's own words in that row's language, as it does the language's name. */
export function tIn(l: Lang, src: string): string {
  const e = l === "en" ? undefined : DICTS[l]?.[src];
  return typeof e === "string" ? e : (e?.other ?? src);
}

/** A name that isn't the interface's own (a voice, a model, a plan someone named), isolated so it keeps
 *  its own direction where only plain text can go, such as a native menu's <option>: right to left,
 *  "Samantha (Enhanced)" still ends with its bracket. Left to right it is returned as it is. */
export const bidiIsolate = (s: string) => (isRtl(current) ? `\u2068${s}\u2069` : s);

/** In a right-to-left interface, each number range ("150–450", "1588–89, 1598") kept left to right,
 *  which bidi would otherwise turn round ("450–150"). */
export const isolateRanges = (s: string) =>
  isRtl(current) ? s.replace(/\d+(?:[–-]\d+)+(?:,\s*\d+(?:[–-]\d+)*)*/g, (m) => `\u2066${m}\u2069`) : s;

/** The direction a piece of writing reads in, by its first letter that has one (as `dir="auto"` decides):
 *  for laying out a whole card in its text's direction, its labels included. */
export const textDir = (s: string) => {
  const m = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF]|[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.exec(s);
  return m && /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(m[0]) ? "rtl" : "ltr";
};

/** The direction a module's text is laid out in: its own, whatever the interface's (an English lexicon
 *  in a Hebrew interface reads left to right even where a paragraph opens with a Hebrew word). */
export const modDir = (m: { rtl?: boolean } | undefined) => (m?.rtl ? "rtl" : "ltr");

/** Translate a count. `one`/`other` are English ("{n} day behind", "{n} days behind"); the
 *  dictionary is keyed by `one`, and {n} is substituted from `params` plus the count itself. */
export function pn(n: number, one: string, other: string, params?: Record<string, string | number>) {
  const e = current === "en" ? undefined : DICTS[current]?.[one];
  let form: string;
  if (e === undefined) form = n === 1 ? one : other;
  else if (typeof e === "string")
    form = e; // one form for every number (zh)
  else {
    let rules = pluralRules.get(current);
    if (!rules) {
      rules = new Intl.PluralRules(current);
      pluralRules.set(current, rules);
    }
    form = e[rules.select(n) as "one" | "two" | "few" | "many" | "other"] ?? e.other;
  }
  if (!form.includes("{n}") && (one.includes("{n}") || other.includes("{n}")))
    console.error(`i18n: plural "${form}" (${current}) is missing {n}`);
  const text = fill(form, { ...params, n });
  return tagger ? tagger(text, { src: one, params, n, other }) : text;
}

/** Re-render on a language change, for components that render strings but don't use the app
 *  context (the tray window). Elsewhere the settings change already re-renders everything. */
export function useT() {
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
  return { t, pn };
}
