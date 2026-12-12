// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// What a module is, said the same way on every device (CLAUDE.md, Four places): its terms, as its About text
// gives them, the cover its About opens with, and the group the Library lists it under.

/** As much of a module as its terms need: `info` is its About text. */
interface Described {
  abbrev: string;
  info: string;
}

/** A module whose description carries a copyright notice is licensed, not public domain. */
const PUBLIC_DOMAIN = /^(KJV\+?|KJVA|ASV|YLT|WEB|DRB|DRA|Darby|BBE|RV|ERV|Webster|Geneva|GNV|Bishops|Tyndale|Wycliffe|LXX|TR|WH|Byz)$/i;
export const isLicensed = (m: Described | undefined) =>
  !!m &&
  !PUBLIC_DOMAIN.test(m.abbrev) &&
  !/public domain/i.test(m.info) &&
  /copyright|&copy;|&#169;|©|all rights reserved|used by permission/i.test(m.info);

export type Licence = "Personal use" | "Non-commercial" | "Open licence" | "Public domain";

/** A module's terms, as its About text gives them: copyrighted ones are for personal use; one under a
 *  non-commercial licence (Vulg-C+'s CC BY-NC-SA) mustn't be sold; CC BY, CC BY-SA, CC0, GPL or Apache
 *  is an open licence (credit owed); the rest are public domain. */
export function licenceOf(m: Described): Licence {
  if (isLicensed(m)) return "Personal use";
  if (/\bCC[ -]?BY-NC|NonCommercial/i.test(m.info)) return "Non-commercial"; // a licence named, not a source's note
  if (/\bCC[ -]?BY\b|\bCC0\b|\bGPL\b|Apache[ -]2/i.test(m.info)) return "Open licence";
  return "Public domain";
}

/** A module's About text split into the cover it opens with, if any (the app's own books have one), and the rest. */
export function splitCover(info: string): [string | undefined, string] {
  const c = info.match(/^\s*<p>\s*<img src="(data:image\/[^"]+)"[^>]*>\s*<\/p>/);
  return c ? [c[1], info.slice(c[0].length)] : [undefined, info];
}

/** An About with nothing in it: `what` is "Bible", "commentary", "book"… */
export const noDescription = (what: string) => `This ${what} has no description.`;

/** As much of a module as the Library groups it by. */
interface Grouped {
  kind: string;
  title: string;
  features: string[];
}
const isMaps = (m: Grouped) => m.kind === "reference" && m.features.includes("Maps");
/** A tractate of the Talmud (tools/sefaria builds them as "Talmud: Berakhot"). */
export const isTalmud = (m: Grouped) => m.kind === "reference" && m.title.startsWith("Talmud:");

/** The Library's groups after the Bibles, commentaries, cross-references and dictionaries: study helps before
 *  books to read; maps, reference books and the Talmud apart, though all are reference books. */
export const LIBRARY_GROUPS: { key: string; label: string; of: (m: Grouped) => boolean }[] = [
  { key: "lexicon", label: "Lexicons", of: (m) => m.kind === "lexicon" },
  { key: "maps", label: "Maps and timelines", of: isMaps },
  { key: "reference", label: "Reference books", of: (m) => m.kind === "reference" && !isMaps(m) && !isTalmud(m) },
  { key: "devotional", label: "Devotionals", of: (m) => m.kind === "devotional" },
  { key: "talmud", label: "Talmud", of: isTalmud },
];
