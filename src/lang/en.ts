// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// The source of truth for the interface's strings, gathered from the per-cluster fragments in
// src/lang/en/. English itself needs no dictionary — t() falls back to the source string — but
// every t()/pn() literal must appear in a fragment (tools/i18ncheck.py checks both ways), and the
// other dictionaries are keyed by these entries. Rules: docs/development.md › Translations.
// - keys are the exact English string; {placeholders} survive translation, {n} carries the count;
// - plurals are keyed by the English singular and list one form per Intl plural category;
// - don't translate proper nouns (Two-edged Sword, KJV, Strong's), module names, or shortcuts.

import type { Dict } from "../i18n";
import chrome from "./en/chrome";
import journal from "./en/journal";
import misc from "./en/misc";
import reader from "./en/reader";
import settings from "./en/settings";
import worship from "./en/worship";

const en: Dict = Object.assign({}, chrome, settings, reader, journal, worship, misc);

export default en;
