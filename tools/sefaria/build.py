# Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
# SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.
"""Builds e-Sword modules of the Targums and the Babylonian Talmud from Sefaria's public export.

    python3 tools/sefaria/build.py            # everything
    python3 tools/sefaria/build.py targums    # or: talmud

Targums become Bibles (verse by verse, so they read and compare beside any other Bible):
  targum_aramaic / targum_english          Onkelos (Torah), Jonathan (Prophets), the Writings' Targums
  pseudojonathan_aramaic / _english        Targum Pseudo-Jonathan (Torah)
The Talmud becomes one reference book per tractate (talmud_<tractate>.refi), a chapter per daf,
each passage in English (the William Davidson translation) with its Aramaic beneath. Each also
gets a VerseLinks table (e-Sword ignores it): Sefaria's links from its passages to the verses
they cite, in the KJV's numbering, with the passage's English, so Ask can be given the Talmud's
discussion of the verses a question is about.

Downloads are cached in ~/Library/Caches/Two-edged Sword/sefaria. Modules are written to
the app's modules folder, where the app finds them after Library → Rescan. English is
Sefaria's merged text: its best version for each verse, whose sources and licences are listed
in each module's information. Several are CC-BY-NC: fine for personal study, not for resale.

The app's own copies of targum_aramaic, pseudojonathan_aramaic and pseudojonathan_english are built
by tools/core (open_targum) from named versions only (OPEN_VERSIONS), each checked against the
licence Sefaria's API gives it (public domain, CC0, CC BY or CC BY-SA, or the build stops).
"""

import csv
import html
import io
import itertools
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from modules import CACHES, LIBRARY, chapter_lengths, fetch, keep, module, restore, write_whole  # noqa: E402
from modules import english_words as words

CACHE = CACHES / "sefaria"
EXPORT = "https://storage.googleapis.com/sefaria-export/json/"
LINKS = "https://storage.googleapis.com/sefaria-export/links/links{}.csv"

BOOKS = [
    "Genesis",
    "Exodus",
    "Leviticus",
    "Numbers",
    "Deuteronomy",
    "Joshua",
    "Judges",
    "Ruth",
    "I Samuel",
    "II Samuel",
    "I Kings",
    "II Kings",
    "I Chronicles",
    "II Chronicles",
    "Ezra",
    "Nehemiah",
    "Esther",
    "Job",
    "Psalms",
    "Proverbs",
    "Ecclesiastes",
    "Song of Songs",
    "Isaiah",
    "Jeremiah",
    "Lamentations",
    "Ezekiel",
    "Daniel",
    "Hosea",
    "Joel",
    "Amos",
    "Obadiah",
    "Jonah",
    "Micah",
    "Nahum",
    "Habakkuk",
    "Zephaniah",
    "Haggai",
    "Zechariah",
    "Malachi",
]


def get(url, name):
    return fetch(url, CACHE / name).read_bytes()


def toc():
    """Sefaria's table of contents: every text's title and its category path."""
    out = {}

    def walk(n, path):
        for c in n.get("contents", []):
            if "contents" in c:
                walk(c, path + [c["category"]])
            elif "title" in c:
                out[c["title"]] = path

    for n in json.loads(get("https://www.sefaria.org/api/index", "index.json")):
        walk(n, [n["category"]])
    return out


def text(tocmap, title, lang):
    """A text's merged version in "English" or "Hebrew" (Sefaria files Aramaic under Hebrew)."""
    path = "/".join(tocmap[title] + [title, lang, "merged.json"])
    try:
        return json.loads(get(EXPORT + urllib.parse.quote(path), path))
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def clean(s):
    """Plain text for a verse: footnotes out, tags out, entities decoded."""
    # A footnote is its marker (<sup class="footnote-marker">1</sup>, or a bare <sup>Alternate targum</sup>)
    # and its text (<i class="footnote">…</i>); both go.
    s = re.sub(r'<sup\b[^>]*>.*?</sup>\s*(?=<i class="footnote">)', "", s, flags=re.S)
    s = re.sub(r'<sup class="footnote-marker">.*?</sup>', "", s, flags=re.S)
    s = re.sub(r"<i class=\"footnote\">.*?</i>", "", s, flags=re.S)
    s = re.sub(r"<br\s*/?>", " ", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = re.sub(r"(?<=[a-z])I(?=[a-z])", "l", s)  # the OCR's I for l in Pseudo-Jonathan ("thyseIf", "singIe")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def sources(docs):
    seen = []
    for d in docs:
        for v in (d or {}).get("versions", []):
            if v[0] not in seen:
                seen.append(v[0])
    return seen


def write_bible(file, title, abbrev, info, rtl, verses, into=None):
    with module(f"{file}.bbli", title, abbrev, info, nt=False, rtl=int(rtl), into=into) as c:
        c.executemany("INSERT INTO Bible VALUES (?,?,?,?)", verses)
    print(f"{file}.bbli: {len(verses)} verses")


# Where the Hebrew Bible's chapter and verse numbers differ from the KJV's (Psalm titles apart):
# (book, Hebrew chapter, first verse, last verse, KJV chapter, KJV verse of the first). A range whose
# KJV verse is the same for every verse (a half verse) is joined onto that verse.
HEB_TO_KJV = [
    (1, 32, 1, 1, 31, 55),
    (1, 32, 2, 33, 32, 1),
    # The Ten Commandments: Sefaria's texts keep "not murder … not bear false witness" as one verse.
    (2, 20, 14, 23, 20, 17),
    (5, 5, 18, 30, 5, 21),
    (2, 7, 26, 29, 8, 1),
    (2, 8, 1, 28, 8, 5),
    (2, 21, 37, 37, 22, 1),
    (2, 22, 1, 30, 22, 2),
    (3, 5, 20, 26, 6, 1),
    (3, 6, 1, 23, 6, 8),
    (4, 17, 1, 15, 16, 36),
    (4, 17, 16, 28, 17, 1),
    (4, 25, 19, 19, 26, 1),
    (4, 30, 1, 1, 29, 40),
    (4, 30, 2, 17, 30, 1),
    (5, 13, 1, 1, 12, 32),
    (5, 13, 2, 19, 13, 1),
    (5, 23, 1, 1, 22, 30),
    (5, 23, 2, 26, 23, 1),
    (5, 28, 69, 69, 29, 1),
    (5, 29, 1, 28, 29, 2),
    (9, 21, 1, 1, 20, 42),
    (9, 21, 2, 16, 21, 1),
    (9, 24, 1, 1, 23, 29),
    (9, 24, 2, 23, 24, 1),
    (10, 19, 1, 1, 18, 33),
    (10, 19, 2, 44, 19, 1),
    (11, 5, 1, 14, 4, 21),
    (11, 5, 15, 32, 5, 1),
    (11, 22, 44, 44, 22, 43),
    (11, 22, 45, 54, 22, 44),
    (12, 12, 1, 1, 11, 21),
    (12, 12, 2, 22, 12, 1),
    (13, 5, 27, 41, 6, 1),
    (13, 6, 1, 66, 6, 16),
    (13, 12, 5, 41, 12, 4),
    (14, 1, 18, 18, 2, 1),
    (14, 2, 1, 17, 2, 2),
    (14, 13, 23, 23, 14, 1),
    (14, 14, 1, 14, 14, 2),
    (18, 40, 25, 32, 41, 1),
    (18, 41, 1, 26, 41, 9),
    (21, 4, 17, 17, 5, 1),
    (21, 5, 1, 19, 5, 2),
    (22, 7, 1, 1, 6, 13),
    (22, 7, 2, 14, 7, 1),
    (23, 8, 23, 23, 9, 1),
    (23, 9, 1, 20, 9, 2),
    (23, 64, 1, 11, 64, 2),
    (24, 8, 23, 23, 9, 1),
    (24, 9, 1, 25, 9, 2),
    (26, 21, 1, 5, 20, 45),
    (26, 21, 6, 37, 21, 1),
    (28, 2, 1, 2, 1, 10),
    (28, 2, 3, 25, 2, 1),
    (28, 12, 1, 1, 11, 12),
    (28, 12, 2, 15, 12, 1),
    (28, 14, 1, 1, 13, 16),
    (28, 14, 2, 10, 14, 1),
    (29, 3, 1, 5, 2, 28),
    (29, 4, 1, 21, 3, 1),
    (32, 2, 1, 1, 1, 17),
    (32, 2, 2, 11, 2, 1),
    (33, 4, 14, 14, 5, 1),
    (33, 5, 1, 14, 5, 2),
    (34, 2, 1, 1, 1, 15),
    (34, 2, 2, 14, 2, 1),
    (38, 2, 1, 4, 1, 18),
    (38, 2, 5, 17, 2, 1),
    (39, 3, 19, 24, 4, 1),
]


def kjv_counts():
    return chapter_lengths("kjv.bbli")


def to_kjv(verses, counts):
    """Hebrew-numbered (book, chapter, verse, text) to the KJV's numbering. Psalms whose title is
    its own verse (or two) in Hebrew have it joined to verse 1, as the KJV has it."""
    heb = {}
    for b, c, v, t in verses:
        heb.setdefault((b, c), {})[v] = t
    out = {}

    def put(k, t):
        out[k] = out[k] + " " + t if k in out else t

    for (b, c), vs in heb.items():
        top = max(vs)
        extra = top - counts.get((b, c), top) if b == 19 else 0
        for v in sorted(vs):
            t = vs[v]
            if b == 19 and extra in (1, 2):
                put((b, c, max(1, v - extra)), t)
                continue
            for bk, hc, lo, hi, kc, kv in HEB_TO_KJV:
                if bk == b and hc == c and lo <= v <= hi:
                    put((b, kc, kv + (v - lo)), t)
                    break
            else:
                put((b, c, v), t)
    return [(b, c, v, t) for (b, c, v), t in sorted(out.items())]


def targum_bible(tocmap, file, title, abbrev, parts, lang, blurb, *, wanted=None, into=None):
    """parts: (Sefaria title, e-Sword book number). With `wanted` (Sefaria title → version titles), only
    those versions (open_text), not the merged text."""
    docs = {t: open_text(tocmap, t, lang, wanted(t)) if wanted else text(tocmap, t, lang) for t, _ in parts}
    verses = []
    for t, book in parts:
        d = docs[t]
        for ci, ch in enumerate((d or {}).get("text", []), 1):
            for vi, v in enumerate(ch if isinstance(ch, list) else [], 1):
                s = clean(v if isinstance(v, str) else " ".join(x for x in v if isinstance(x, str)))
                if s:
                    verses.append((book, ci, vi, s))
    counts = kjv_counts()
    verses = to_kjv(verses, counts)
    off = [
        f"{b}.{c}"
        for b, c in sorted({(v[0], v[1]) for v in verses})
        if max(x[2] for x in verses if x[0] == b and x[1] == c) > counts.get((b, c), 0)
    ]
    if off:
        print(f"  {file}: chapters longer than the KJV's: {' '.join(off)}")
    books = sorted({v[0] for v in verses})
    head = f"<p>{blurb}</p><p>{'Aramaic' if lang == 'Hebrew' else 'English'} text from Sefaria (sefaria.org), built by Two-edged Sword's tools/sefaria. {len(books)} books, {len(verses)} verses.</p>"
    if wanted:
        used = {}
        for t, _ in parts:
            for vt, lic, where in docs[t]["versions"]:
                # A version named as its book ("Onkelos Genesis") is one per book: they're listed together.
                if vt == t:
                    name = f"The text from {html.escape(where)}"
                elif lic == "CC-BY-SA":  # share-alike: credit where it comes from, with a link, as it asks
                    name = (
                        f'{html.escape(vt)} from <a href="https://{html.escape(where, quote=True)}">'
                        f"{html.escape(where.split('/')[0])}</a>"
                    )
                else:
                    name = html.escape(vt)
                used.setdefault((name, lic), []).append(
                    re.sub(r"^(Onkelos|Targum Jonathan on|Aramaic Targum to|Targum of) ", "", t)
                )
        src = "".join(
            f"<li>{vt} ({html.escape(LICENCE_NAMES[lic])}): {html.escape(', '.join(ts))}</li>"
            for (vt, lic), ts in used.items()
        )
        info = (
            head + f"<p>Sources, each Sefaria's version of that name, with its licence:</p><ul>{src}</ul>"
            "<p>Only these openly licensed versions are used. Thanks to Sefaria, which digitised and published them.</p>"
        )
    else:
        src = "".join(f"<li>{html.escape(s)}</li>" for s in sources(docs.values()))
        info = (
            head + f"<p>Sources:</p><ul>{src}</ul>"
            "<p>Licences vary by source (public domain, CC0, CC-BY, CC-BY-NC); see each on Sefaria. For personal study.</p>"
        )
    write_bible(file, title, abbrev, info, lang == "Hebrew", verses, into)


# Licences (as Sefaria's API gives them) that let a version be passed on in a module the app ships.
LICENCE_NAMES = {"Public Domain": "public domain", "CC0": "CC0", "CC-BY": "CC BY", "CC-BY-SA": "CC BY-SA"}


def versions(title):
    """Sefaria's versions of a text, each with its "license" (its API), cached."""
    return json.loads(
        get("https://www.sefaria.org/api/texts/versions/" + urllib.parse.quote(title), f"versions/{title}.json")
    )


def open_text(tocmap, title, lang, wanted):
    """`title` from the versions named in `wanted` only, verse by verse from the first of them to have
    it, with the versions used and their licences: {"text": …, "versions": [(title, licence)]}. A
    version not there is skipped; one whose licence (Sefaria's API's, and the file's own) isn't in
    LICENCE_NAMES stops the build. Each version used is (title, licence, where Sefaria had it from)."""
    code = "he" if lang == "Hebrew" else "en"
    out, used = [], []
    for want in wanted:
        meta = [v for v in versions(title) if v["versionTitle"].strip() == want and v.get("language") == code]
        if not meta:
            continue
        vt = meta[0]["versionTitle"]  # as Sefaria spells it (a trailing space and all), which names its file
        path = "/".join(tocmap[title] + [title, lang, vt + ".json"])
        try:
            doc = json.loads(get(EXPORT + urllib.parse.quote(path), path))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue  # listed by the API but its export file is gone: a version not there is skipped
            raise
        for lic in (meta[0].get("license"), doc.get("license")):
            if (lic or "").strip() not in LICENCE_NAMES:
                sys.exit(
                    f"{title}: version {want!r} is licensed {lic!r}, not one of {', '.join(LICENCE_NAMES)}; it can't go in a module the app ships"
                )
        n = 0
        for ci, ch in enumerate(doc.get("text", [])):
            while len(out) <= ci:
                out.append([])
            for vi, v in enumerate(ch if isinstance(ch, list) else []):
                while len(out[ci]) <= vi:
                    out[ci].append("")
                s = v if isinstance(v, str) else " ".join(x for x in v if isinstance(x, str))
                if not clean(out[ci][vi]) and clean(s):
                    out[ci][vi], n = s, n + 1
        if n:
            used.append(
                (
                    want,
                    meta[0]["license"].strip(),
                    re.sub(r"^(https?://|https//)+|/$", "", meta[0].get("versionSource") or "sefaria.org"),
                )
            )
    if not used:
        sys.exit(f"{title}: none of {', '.join(wanted)} on Sefaria in {lang}")
    return {"text": out, "versions": used}


def targums(tocmap):
    main, pj = targum_parts(tocmap)
    blurb = TARGUM_BLURB
    targum_bible(tocmap, "targum_aramaic", "Targum (Aramaic)", "Targum", main, "Hebrew", blurb)
    targum_bible(
        tocmap,
        "targum_english",
        "Targum (English)",
        "Targum-E",
        main,
        "English",
        blurb + " English is missing where Sefaria has no translation.",
    )
    targum_bible(tocmap, "pseudojonathan_aramaic", "Targum Pseudo-Jonathan (Aramaic)", "Ps-Jon", pj, "Hebrew", PJ_BLURB)
    targum_bible(
        tocmap, "pseudojonathan_english", "Targum Pseudo-Jonathan (English)", "Ps-Jon-E", pj, "English", PJ_BLURB
    )


# The versions the app's own Targums are built from, as Sefaria's API gives them. Onkelos was the
# public-domain "Onkelos <book>" (toratemetfreeware.com: the usual printed text, vocalised as the Sifsei
# Chachomim's is); Sefaria removed that version in 2026 and re-licensed its Torat Emet text CC BY-NC, so
# the CC BY-SA Yemenite Taj text (Hebrew Wikisource's; another vocalisation, and a few words differ)
# stands in — the module's Torah is shared under CC BY-SA 4.0. The Sifsei Chachomim Chumash itself
# (CC BY-NC) is never used.
ETHERIDGE_PJ = "The Targum of Jonathan ben Uzziel, trans. J. W. Etheridge, London, 1862"
YEMENITE_TAJ = "Targum Onkelos, vocalized according to the Yemenite Taj"
TORAH_PJ = [f"Targum Jonathan on {b}" for b in BOOKS[:5]]


def open_versions(name, title):
    if name == "pseudojonathan_english":
        return [ETHERIDGE_PJ, "Sefaria Community Translation"]
    if title.startswith("Onkelos "):
        return [title, YEMENITE_TAJ]  # the public-domain text if Sefaria carries it again, else the Taj
    if title in TORAH_PJ:
        return [title]  # Pseudo-Jonathan's public-domain Aramaic is named as its text is
    if title.startswith("Targum of "):
        return ["Wikisource Aramaic Targum to Chronicles"]
    return ["Mikraot Gedolot"]  # Jonathan on the Prophets, the Writings' Targums


def targum_parts(tocmap):
    """(Sefaria title, e-Sword book) of the Targum (Onkelos, Jonathan on the Prophets, the Writings') and of Pseudo-Jonathan."""
    torah = [(f"Onkelos {b}", i + 1) for i, b in enumerate(BOOKS[:5])]
    writings = {
        "Psalms": 19,
        "Proverbs": 20,
        "Job": 18,
        "Song of Songs": 22,
        "Ruth": 8,
        "Lamentations": 25,
        "Ecclesiastes": 21,
        "Esther": 17,
    }
    prophets = [
        (f"Targum Jonathan on {b}", BOOKS.index(b) + 1)
        for b in BOOKS
        if f"Targum Jonathan on {b}" in tocmap and BOOKS.index(b) >= 5
    ]
    main = (
        torah
        + prophets
        + [(f"Aramaic Targum to {b}", n) for b, n in writings.items()]
        + [("Targum of I Chronicles", 13), ("Targum of II Chronicles", 14)]
    )
    main.sort(key=lambda x: x[1])
    return main, [(t, i + 1) for i, t in enumerate(TORAH_PJ)]


TARGUM_BLURB = (
    "The Targum: the Aramaic paraphrase read in the synagogue beside the Hebrew. Torah: Targum Onkelos; Prophets: Targum Jonathan; "
    "Writings: the Targums to Psalms, Proverbs, Job, the five scrolls and Chronicles. Ezra, Nehemiah and Daniel have no Targum."
)
PJ_BLURB = "Targum Pseudo-Jonathan (also called Targum Yerushalmi I): an expansive Aramaic paraphrase of the Torah, rich in tradition and interpretation."
OPEN_TARGUMS = {
    "targum_aramaic": ("Targum (Aramaic)", "Targum", "Hebrew"),
    "pseudojonathan_aramaic": ("Targum Pseudo-Jonathan (Aramaic)", "Ps-Jon", "Hebrew"),
    "pseudojonathan_english": ("Targum Pseudo-Jonathan (English)", "Ps-Jon-E", "English"),
}


def open_targum(name, into=None):
    """One of OPEN_TARGUMS from openly licensed versions only (open_versions), for the app to ship."""
    tocmap = toc()
    main, pj = targum_parts(tocmap)
    title, abbrev, lang = OPEN_TARGUMS[name]
    parts, blurb = (main, TARGUM_BLURB) if name == "targum_aramaic" else (pj, PJ_BLURB)
    targum_bible(tocmap, name, title, abbrev, parts, lang, blurb, wanted=lambda t: open_versions(name, t), into=into)


def kjv_verse(b, c, v, heb, kjv):
    """One Hebrew-numbered verse in the KJV's numbering (see to_kjv); heb and kjv are chapter lengths."""
    if b == 19:
        extra = heb.get((b, c), 0) - kjv.get((b, c), 0)
        return (b, c, max(1, v - extra)) if extra in (1, 2) else (b, c, v)
    for bk, hc, lo, hi, kc, kv in HEB_TO_KJV:
        if bk == b and hc == c and lo <= v <= hi:
            return b, kc, kv + (v - lo)
    return b, c, v


def link_pairs(url):
    """The (Talmud segment, verse) pairs in one part of the links export, read as it streams."""
    for attempt in range(4):
        try:
            out = []
            with urllib.request.urlopen(url, timeout=300) as r:
                for row in csv.reader(io.TextIOWrapper(r, encoding="utf-8")):
                    if len(row) < 7:
                        continue
                    a, b, _, ta, tb, ca, cb = row[:7]
                    if ca == "Talmud" and cb == "Tanakh" and not ta.startswith(("Jerusalem", "Mishnah")):
                        out.append((a, b))
                    elif cb == "Talmud" and ca == "Tanakh" and not tb.startswith(("Jerusalem", "Mishnah")):
                        out.append((b, a))
            return out
        except urllib.error.HTTPError as e:
            if e.code < 500 or attempt == 3:
                raise
        except OSError:
            if attempt == 3:
                raise
        time.sleep(3 * (attempt + 1))


def talmud_links():
    """(Talmud segment, verse) pairs from Sefaria's links export (links0.csv, links1.csv, … to the
    first that isn't there; about 680 MB, read as it streams, and only these pairs kept), cached
    part by part, so a build stopped half way picks up where it stopped."""
    p = CACHE / "talmud_links.json"
    if not p.exists() and not restore(p):  # from the sources' archive (tools/modules), if the cache has lost it
        out = []
        for n in itertools.count():
            part = CACHE / "links" / f"links{n}.json"
            if not part.exists() and not restore(part):
                try:
                    pairs = link_pairs(LINKS.format(n))
                except urllib.error.HTTPError as e:
                    if e.code == 404 and n:
                        break
                    raise
                keep(write_whole(part, json.dumps(pairs)))
                print(f"  links{n}.csv: {len(pairs)} links from the Talmud to the Bible")
            out += json.loads(part.read_text(encoding="utf-8"))
        keep(write_whole(p, json.dumps(out)))
    return json.loads(p.read_text(encoding="utf-8"))


SEG = re.compile(r"^(.+?) (\d+)([ab])(?::(\d+)(?:-(\d+))?)?$")
VERSE = re.compile(r"^(.+?) (\d+):(\d+)(?:-(\d+))?")


def links_by_tractate(titles):
    """Tractate → [(amud index, first segment, last segment, (book, chapter, verse) Hebrew-numbered)]."""
    out = {t: [] for t in titles}
    for seg, verse in talmud_links():
        m, n = SEG.match(seg), VERSE.match(verse)
        if not m or not n or m[1] not in out or n[1] not in BOOKS:
            continue
        i = (int(m[2]) - 1) * 2 + (m[3] == "b")
        lo = int(m[4] or 1)
        hi = int(m[5] or m[4] or 1)
        b, c = BOOKS.index(n[1]) + 1, int(n[2])
        for v in range(int(n[3]), int(n[4] or n[3]) + 1):
            out[m[1]].append((i, lo, hi, (b, c, v)))
    return out


def english_words():
    """Words, for telling "bean</b>before" (two words) from "establish</b>es" (one): tools/modules' list."""
    return words()


WORDS = None


def is_word(w):
    w = w.lower().replace("’", "'")
    stems = [
        w,
        w[:-1] if w.endswith("s") else None,
        w[:-2] if w.endswith(("es", "ed", "'s")) else None,
        w[:-3] if w.endswith("ing") else None,
        w[:-1] if w.endswith("d") else None,
    ]
    return any(x and x in WORDS for x in stems)


def spaced(t):
    """Spaces the Talmud's English is missing in a few dozen places: after a sentence or clause
    that runs into the next ("coin.<b>The king", "home,as"), and where bold or italics close
    between two words ("a split bean</b>before", "<i>se’a</i>of"). Bold that closes inside a word
    ("establish</b>es", the Steinsaltz bolding the literal part) is left alone."""
    global WORDS
    if WORDS is None:
        WORDS = english_words()
    # The space goes after any closing tags and before any opening ones: "coin.</b> <b>The".
    close = r"(?:</(?:b|i)>)*"
    t = re.sub(rf"([a-z’']{close}[.?!]{close})(?=(?:<(?:b|i)>)*[A-Z][a-z])", r"\1 ", t)
    t = re.sub(rf"([a-z]{close}[,;:]{close})(?=(?:<(?:b|i)>)*[a-z])", r"\1 ", t)

    def join(m):
        a, tag, b = m[1], m[2], m[3]
        if WORDS and not is_word(a + b) and (is_word(a) or "’" in a) and is_word(b):
            return f"{a}{tag} {b}"
        return m[0]

    return re.sub(r"([A-Za-z’']+)(</(?:b|i)>)([a-z][A-Za-z’']*)", join, t)


def amud(i):
    """The text's index as a daf and side: 0 → 1a, 1 → 1b, 2 → 2a."""
    return i // 2 + 1, "ab"[i % 2]


def tractate(tocmap, title, links, heb, kjv):
    en, he = text(tocmap, title, "English"), text(tocmap, title, "Hebrew")
    if not en and not he:
        return None
    ent, het = (en or {}).get("text", []), (he or {}).get("text", [])
    chapters = {}
    for i in range(max(len(ent), len(het))):
        e = ent[i] if i < len(ent) else []
        h = het[i] if i < len(het) else []
        if not any(e) and not any(h):
            continue
        daf, side = amud(i)
        body = [f"<h3>{daf}{side}</h3>"]
        for j in range(max(len(e), len(h))):
            if j < len(e) and e[j]:
                body.append(f"<p>{spaced(e[j])}</p>")
            if j < len(h) and h[j]:
                body.append(f'<p class="heb" dir="rtl" lang="arc" style="color: var(--muted)">{h[j]}</p>')
        chapters.setdefault(daf, []).extend(body)
    order = tocmap[title][2] if len(tocmap[title]) > 2 else ""
    src = "".join(f"<li>{html.escape(s)}</li>" for s in sources([en, he]))
    info = (
        f"<p>Babylonian Talmud, tractate {html.escape(title)} ({html.escape(order)}): each daf in English with the Aramaic beneath each passage.</p>"
        f"<p>From Sefaria (sefaria.org), built by Two-edged Sword's tools/sefaria.</p><p>Sources:</p><ul>{src}</ul>"
        "<p>The William Davidson Talmud (Koren, Rabbi Adin Even-Israel Steinsaltz) is CC-BY-NC: for personal study.</p>"
    )
    file = f"talmud_{re.sub(r'[^a-z0-9]+', '_', title.lower()).strip('_')}.refi"
    rows = set()
    with module(file, f"Talmud: {title}", title, info) as c:
        c.executemany(
            "INSERT INTO Reference VALUES (?,?)", [(f"{title} {d}", "\n".join(b)) for d, b in sorted(chapters.items())]
        )
        # The cited segments with one on either side, for context.
        c.executescript("""CREATE TABLE VerseLinks (Book INT, Chapter INT, Verse INT, Ref TEXT, Segment TEXT, Excerpt TEXT);
            CREATE INDEX VerseLinksIndex ON VerseLinks (Book, Chapter, Verse);""")
        for i, lo, hi, (b, ch, v) in links:
            segs = ent[i] if i < len(ent) else []
            excerpt = " ".join(clean(x) for x in segs[max(0, lo - 2) : hi + 1] if isinstance(x, str))
            if excerpt:
                daf, side = amud(i)
                rows.add(
                    (
                        *kjv_verse(b, ch, v, heb, kjv),
                        f"{title} {daf}",
                        f"{daf}{side}:{lo}" + (f"-{hi}" if hi > lo else ""),
                        excerpt,
                    )
                )
        c.executemany("INSERT INTO VerseLinks VALUES (?,?,?,?,?,?)", sorted(rows))
    return f"{file}: {len(chapters)} dafs, {len(rows)} verse links"


def talmud(tocmap):
    titles = [
        t
        for t, path in tocmap.items()
        if path[:2] == ["Talmud", "Bavli"] and len(path) > 2 and path[2].startswith("Seder")
    ]
    links, heb, kjv = (
        links_by_tractate(titles),
        chapter_lengths("wlc.bbli", required=False),
        chapter_lengths("kjv.bbli", required=False),
    )
    with ThreadPoolExecutor(8) as pool:
        for line in pool.map(lambda t: tractate(tocmap, t, links[t], heb, kjv), titles):
            if line:
                print(line)


def main():
    LIBRARY.mkdir(parents=True, exist_ok=True)
    what = sys.argv[1:] or ["targums", "talmud"]
    tocmap = toc()
    if "targums" in what:
        targums(tocmap)
    if "talmud" in what:
        talmud(tocmap)


if __name__ == "__main__":
    main()
