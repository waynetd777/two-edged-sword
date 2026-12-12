// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

/** Interface language. Strings are looked up by their English source text (the keys.ts idiom:
 *  a string→string transform at render sites), so anything missing from a dictionary shows in
 *  English rather than as a broken key. See src/lang/ for the dictionaries and docs/development.md. */

import { useSyncExternalStore } from "react";
import { DICTS } from "./lang";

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
export const LANGS: { id: Lang; label: string }[] = [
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

/** Translate an English UI string, substituting {placeholders}; missing params stay as written.
 *  Call it while rendering, never at module top level — a constant built with t() freezes English. */
export function t(src: string, params?: Record<string, string | number>): string {
  const e = current === "en" ? undefined : DICTS[current]?.[src];
  if (typeof e === "string") return fill(e, params);
  if (e) return fill(e.other, params); // a plural entry reached through t(): the general form
  return fill(src, params);
}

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
  return fill(form, { ...params, n });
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
