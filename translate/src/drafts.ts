// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// A translator's work, kept in this browser: one record per language. The page writes it and the
// frames read it as they start.

import type { Dict, Entry, Lang } from "../../src/i18n";

export interface Draft {
  /** Changed translations, by their English. */
  edits: Record<string, Entry>;
  /** Strings read and found right, each with the translation that was read, so a later change to it asks again. */
  ok: Record<string, Entry>;
}

const key = (l: Lang) => `tes-translate:${l}`;

export function loadDraft(l: Lang): Draft {
  try {
    const d = JSON.parse(localStorage.getItem(key(l)) ?? "null") as Partial<Draft> | null;
    return { edits: d?.edits ?? {}, ok: d?.ok ?? {} };
  } catch {
    return { edits: {}, ok: {} };
  }
}

/** False when the browser wouldn't keep it (private browsing, or full). */
export function saveDraft(l: Lang, d: Draft): boolean {
  try {
    localStorage.setItem(key(l), JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}

export const same = (a: Entry | undefined, b: Entry | undefined) => JSON.stringify(a) === JSON.stringify(b);

export type Status = "todo" | "same" | "changed" | "ok";
/** todo: not read yet; same: still in English; changed: the translator's own; ok: read and right. */
export function status(k: string, d: Draft, dict: Dict, en: Dict): Status {
  const e = dict[k];
  if (d.ok[k] !== undefined && same(d.ok[k], d.edits[k] ?? e)) return "ok";
  if (d.edits[k] !== undefined) return "changed";
  return e === undefined || same(e, en[k]) ? "same" : "todo";
}
