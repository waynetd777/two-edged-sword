// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Every dictionary, imported statically: this is a local app, and the dictionaries are cheaper
// than a loading state. Each file is `Record<keyof typeof en, Entry>`, so tsc fails the build
// when one misses a key or invents one; tools/dictcheck.py also checks the {placeholders}.
// Languages not listed here show English. Regenerate with `python3 tools/dictcheck.py wire`.

import type { Dict, Lang } from "../i18n.ts";

import af from "./af.ts";
import am from "./am.ts";
import ar from "./ar.ts";
import be from "./be.ts";
import bg from "./bg.ts";
import bn from "./bn.ts";
import chr from "./chr.ts";
import cs from "./cs.ts";
import da from "./da.ts";
import de from "./de.ts";
import el from "./el.ts";
import es from "./es.ts";
import et from "./et.ts";
import fa from "./fa.ts";
import fr from "./fr.ts";
import gu from "./gu.ts";
import he from "./he.ts";
import hi from "./hi.ts";
import hr from "./hr.ts";
import ht from "./ht.ts";
import hu from "./hu.ts";
import hy from "./hy.ts";
import id from "./id.ts";
import is from "./is.ts";
import it from "./it.ts";
import ja from "./ja.ts";
import km from "./km.ts";
import kn from "./kn.ts";
import ko from "./ko.ts";
import la from "./la.ts";
import ml from "./ml.ts";
import my from "./my.ts";
import nb from "./nb.ts";
import nl from "./nl.ts";
import or from "./or.ts";
import pa from "./pa.ts";
import pl from "./pl.ts";
import ptBR from "./pt-BR.ts";
import ro from "./ro.ts";
import ru from "./ru.ts";
import sk from "./sk.ts";
import sl from "./sl.ts";
import sq from "./sq.ts";
import sr from "./sr.ts";
import sv from "./sv.ts";
import sw from "./sw.ts";
import syc from "./syc.ts";
import ta from "./ta.ts";
import te from "./te.ts";
import th from "./th.ts";
import tl from "./tl.ts";
import tr from "./tr.ts";
import uk from "./uk.ts";
import vi from "./vi.ts";
import zhHans from "./zh-Hans.ts";
import zhHant from "./zh-Hant.ts";

export const DICTS: Partial<Record<Lang, Dict>> = {
  af: af,
  am: am,
  ar: ar,
  be: be,
  bg: bg,
  bn: bn,
  chr: chr,
  cs: cs,
  da: da,
  de: de,
  el: el,
  es: es,
  et: et,
  fa: fa,
  fr: fr,
  gu: gu,
  he: he,
  hi: hi,
  hr: hr,
  ht: ht,
  hu: hu,
  hy: hy,
  id: id,
  is: is,
  it: it,
  ja: ja,
  km: km,
  kn: kn,
  ko: ko,
  la: la,
  ml: ml,
  my: my,
  nb: nb,
  nl: nl,
  or: or,
  pa: pa,
  pl: pl,
  "pt-BR": ptBR,
  ro: ro,
  ru: ru,
  sk: sk,
  sl: sl,
  sq: sq,
  sr: sr,
  sv: sv,
  sw: sw,
  syc: syc,
  ta: ta,
  te: te,
  th: th,
  tl: tl,
  tr: tr,
  uk: uk,
  vi: vi,
  "zh-Hans": zhHans,
  "zh-Hant": zhHant,
};
