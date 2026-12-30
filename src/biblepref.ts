// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Which Bible a language reaches for first: the one its readers use most, as far as the library
// has it. The Bible picker orders each language's group by this (then alphabetically), and a
// language change sets the default translation to the first of the new language.

import { langOf, ModuleInfo } from "./api";
import { Lang } from "./i18n";

/** The interface language → the language name Bibles are grouped by (api.ts langOf). */
const LANG_OF: Record<Lang, string> = {
  en: "English",
  af: "Afrikaans",
  da: "Danish",
  de: "German",
  et: "Estonian",
  es: "Spanish",
  tl: "Tagalog",
  fr: "French",
  hr: "Croatian",
  id: "Indonesian",
  it: "Italian",
  sw: "Swahili",
  ht: "Haitian Creole",
  la: "Latin",
  hu: "Hungarian",
  nl: "Dutch",
  nb: "Norwegian",
  pl: "Polish",
  "pt-BR": "Portuguese",
  ro: "Romanian",
  sq: "Albanian",
  sk: "Slovak",
  sl: "Slovenian",
  sv: "Swedish",
  vi: "Vietnamese",
  tr: "Turkish",
  is: "Icelandic",
  cs: "Czech",
  el: "Greek",
  be: "Belarusian",
  bg: "Bulgarian",
  ru: "Russian",
  sr: "Serbian",
  uk: "Ukrainian",
  hy: "Armenian",
  he: "Hebrew & Aramaic",
  ar: "Arabic",
  fa: "Persian",
  syc: "Syriac",
  hi: "Hindi",
  bn: "Bengali",
  pa: "Punjabi",
  gu: "Gujarati",
  or: "Odia",
  ta: "Tamil",
  te: "Telugu",
  kn: "Kannada",
  ml: "Malayalam",
  th: "Thai",
  my: "Burmese",
  am: "Ethiopic",
  km: "Khmer",
  ja: "Japanese",
  "zh-Hans": "Chinese",
  "zh-Hant": "Chinese",
  chr: "Cherokee",
  ko: "Korean",
};

/** Best-known first, as lowercase substrings of the module's id, abbreviation and title: the
 *  translations each language actually reads. Languages not listed keep alphabetical order. */
const RANK: Partial<Record<Lang, string[]>> = {
  en: ["kjv", "king james"],
  es: ["rv 1960", "rvr1960", "rv1960", "reina valera revisión 1960", "reina valera", "valera"],
  "pt-BR": ["almeida", "jfaa", "jfac"],
  "zh-Hans": ["cuv-s", "simplified", "union version", "和合"],
  "zh-Hant": ["cuv-t", "traditional", "union version", "和合"],
  ja: ["kougo", "口語", "japanese ky"],
  ko: ["nkrv", "개역개정", "krv", "korean rv", "revised"],
  ru: ["синод", "synodal"],
  uk: ["огієнка", "ohienko"],
  fr: ["segond"],
  de: ["luther", "elberfelder", "schlachter"],
  it: ["diodati", "riveduta"],
  nl: ["staten"],
  sv: ["1917"],
  nb: ["1930", "norsk"],
  cs: ["kralick", "kralická", "bkr"],
  pl: ["gdańsk", "gdanska", "ubg"],
  sr: ["karadžić", "karadzic"],
  el: ["modern greek"],
  tr: ["kutsal kitap"],
  ro: ["cornilescu"],
  hu: ["károli", "karoli"],
  id: ["terjemahan baru"],
  tl: ["magpili", "anb"],
  vi: ["1934", "truyền thống", "truyen thong"],
  ar: ["van dyck", "svd"],
  he: ["modern hebrew"],
  sw: ["union version"],
  af: ["1933", "1953"],
  la: ["vulg", "clementine"],
  syc: ["peshitta"],
};

/** Where this Bible ranks in lang's reading order: 0 first; equal (unlisted) ranks sort alphabetically. */
export function rankIn(b: ModuleInfo, lang: Lang): number {
  const pats = RANK[lang];
  if (!pats) return 0;
  const hay = `${b.id} ${b.abbrev} ${b.title}`.toLowerCase();
  const i = pats.findIndex((p) => hay.includes(p));
  return i < 0 ? pats.length : i;
}

/** This language's Bibles in the order its readers reach for them; the first is its default. */
export function biblesForLang(bibles: ModuleInfo[], lang: Lang): ModuleInfo[] {
  const name = LANG_OF[lang];
  return bibles
    .filter((b) => langOf(b) === name)
    .sort((x, y) => rankIn(x, lang) - rankIn(y, lang) || x.abbrev.localeCompare(y.abbrev, undefined, { numeric: true }));
}

/** The Bible to switch to when the interface moves to lang; undefined when the library has none. */
export const firstBibleFor = (bibles: ModuleInfo[], lang: Lang): ModuleInfo | undefined => biblesForLang(bibles, lang)[0];
