#!/usr/bin/env python3
# Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
# SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.
"""The translation page's library (translate/public/data/): a few chapters of public-domain Bibles,
some of the commentaries, dictionaries and books on them, and the tutorials' invented reader
(tools/screenshots/demo_home.py), from the built-in modules. The page runs the app in a browser,
where there is no Rust side to read modules: translate/src/native.ts answers from these files.

    python3 tools/translate_data.py

library.json is read as the page starts; map.json and modules.json (every built-in module's
details, for the Library screen) only by the screens that show them.
"""

import collections
import datetime
import html
import json
import pathlib
import re
import sqlite3
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools" / "screenshots"))
import demo_home  # noqa: E402

MODULES = ROOT / "src-tauri" / "modules"
OUT = ROOT / "translate" / "public" / "data"
KINDS = {
    "bbli": "bible",
    "cmti": "commentary",
    "dcti": "dictionary",
    "lexi": "lexicon",
    "refi": "reference",
    "devi": "devotional",
}
# The modules the page can open something in.
USED = [
    "kjv.bbli",
    "kjv+.bbli",
    "asv.bbli",
    "ylt.bbli",
    "jfb.cmti",
    "wesley.cmti",
    "tsk.cmti",
    "easton.dcti",
    "strong.lexi",
    "kjc.lexi",
    "lawrence.refi",
    "maps.refi",
    "sme.devi",
]
# By e-Sword's book numbers: scene mode's Recent list (src/scene.ts), John 1 (where a first start opens), 1 John 1, and Colossians 1 and
# Psalm 59 for their scenes. The first are in the Strong's Bible too.
CHAPTERS = [(43, 3), (43, 1), (19, 23), (1, 1), (23, 53), (45, 8), (62, 1), (51, 1), (19, 59)]
STRONGS_CHAPTERS = CHAPTERS[:1]
TOPICS = [
    "Adoption",
    "Faith",
    "Grace",
    "Hope",
    "Love",
    "Mercy",
    "Nicodemus",
    "Prayer",
    "Psalms",
    "Shepherd",
    "Spirit",
    "Truth",
]
NUMBERS = ["G3439", "G25", "G26", "G27", "G5368"]
WORD = "G26"
SEARCH = "shepherd"
MAP = "12. Jerusalem in the Time of Jesus"
# The demo reader's dates are made for this day, and moved to the visitor's own by native.ts.
DEMO_DAY = datetime.date(2026, 1, 15)


def connect(name):
    return sqlite3.connect(f"file:{MODULES / name}?mode=ro", uri=True)


def plain(s):
    s = re.sub(r"<(num|not|tvm)>.*?</\1>", "", s)
    s = re.sub(r"</?p[^>]*>|<br[^>]*>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]*>", "", s))).strip()


def snippet(text):
    """The text round the first match, as search.rs cuts it."""
    at = text.lower().find(SEARCH)
    a, b = max(0, at - 140), at + 220
    return ("…" if a else "") + text[a:b].strip() + ("…" if b < len(text) else "")


def details(name):
    """A module as library.rs describes it (its features only roughly)."""
    stem, ext = name.rsplit(".", 1)
    kind = KINDS[ext]
    db = connect(name)
    title, abbrev, info = db.execute("SELECT Title, Abbreviation, Information FROM Details").fetchone()
    strongs = rtl = False
    lang = None
    features = []
    if kind == "bible":
        strongs, rtl = (bool(x) for x in db.execute("SELECT Strongs, RightToLeft FROM Details").fetchone())
        text = " ".join(t or "" for (t,) in db.execute("SELECT Scripture FROM Bible LIMIT 400"))
        ot = db.execute("SELECT 1 FROM Bible WHERE Book BETWEEN 1 AND 39 LIMIT 1").fetchone()
        nt = db.execute("SELECT 1 FROM Bible WHERE Book BETWEEN 40 AND 66 LIMIT 1").fetchone()
        for on, f in (
            (strongs, "Strong's numbers"),
            ("<tvm>" in text, "Grammar"),
            ("<gra>" in text, "Glosses"),
            (
                db.execute("SELECT 1 FROM Bible WHERE Scripture LIKE '%<red>%' LIMIT 1").fetchone(),
                "Words of Jesus in red",
            ),
            (ot and not nt, "Old Testament only"),
            (nt and not ot, "New Testament only"),
        ):
            if on:
                features.append(f)
        letters = plain(text)
        for name_, pattern in (("Greek", "[α-ω]"), ("Hebrew", "[א-ת]"), ("Syriac", "[ܐ-ܬ]")):
            if len(re.findall(pattern, letters)) > 200:
                lang = name_
    elif kind == "reference" and "Maps" in title:
        features.append("Maps")
    db.close()
    return {
        "id": stem,
        "kind": kind,
        "title": title,
        "abbrev": abbrev,
        # The start of it only: some run to pages, and none of it is translated.
        "info": f"<p>{html.escape(plain(info or '')[:300])}</p>",
        "strongs": strongs,
        "rtl": rtl,
        "lang": lang,
        "features": features,
        "size": (MODULES / name).stat().st_size,
        "source": "bundled",
        "copies": ["bundled"],
    }


def verses(name, book, chapter):
    db = connect(name)
    rows = db.execute(
        "SELECT Verse, Scripture FROM Bible WHERE Book = ? AND Chapter = ? ORDER BY Verse", (book, chapter)
    )
    return [{"v": v, "text": t or ""} for v, t in rows]


def words_for(word):
    """The Strong's numbers an English word translates in the KJV, as content.rs counts them."""
    counts, forms = collections.Counter(), collections.defaultdict(collections.Counter)
    for (text,) in connect("kjv+.bbli").execute("SELECT Scripture FROM Bible WHERE Scripture LIKE ?", (f"%{word}%",)):
        for said, num in re.findall(r"([^<>]*)<num>([GH]\d+)</num>", text):
            for w in re.findall(r"[a-z']+", said.lower()):
                if w.startswith(word) and len(w) <= len(word) + 4:
                    counts[num] += 1
                    forms[num][w] += 1
    return [{"num": n, "count": c, "forms": forms[n].most_common()} for n, c in counts.most_common(12)]


def search():
    """What a search for SEARCH finds."""

    def found(name, rows, most):
        m = details(name)
        rows = [r for r in rows if SEARCH in (r if isinstance(r, str) else r.get("snippet") or r["text"]).lower()]
        return {"module": m["id"], "title": m["title"], "abbrev": m["abbrev"], "count": len(rows), "hits": rows[:most]}

    bible = [
        {"book": b, "chapter": c, "verse": v, "text": plain(t)}
        for b, c, v, t in connect("kjv.bbli").execute(
            "SELECT Book, Chapter, Verse, Scripture FROM Bible WHERE Scripture LIKE ? ORDER BY Book, Chapter, Verse",
            (f"%{SEARCH}%",),
        )
    ]
    commentaries = []
    for name in ("jfb.cmti", "wesley.cmti"):
        rows = [
            {
                "book": b,
                "chapterBegin": c,
                "verseBegin": v,
                "chapterEnd": c2,
                "verseEnd": v2,
                "snippet": snippet(plain(t)),
            }
            for b, c, v, c2, v2, t in connect(name).execute(
                "SELECT Book, ChapterBegin, VerseBegin, ChapterEnd, VerseEnd, Comments FROM VerseCommentary WHERE Comments LIKE ?",
                (f"%{SEARCH}%",),
            )
        ]
        commentaries.append(found(name, rows, 8))
    topics = [
        t
        for (t,) in connect("easton.dcti").execute("SELECT Topic FROM Dictionary WHERE Topic LIKE ?", (f"%{SEARCH}%",))
    ]
    days = [
        {"title": f"{demo_home.MONTHS[m - 1]} {d}", "snippet": snippet(plain(t))}
        for m, d, t in connect("sme.devi").execute(
            "SELECT Month, Day, Devotion FROM Devotional WHERE Devotion LIKE ?", (f"%{SEARCH}%",)
        )
        if m <= 12
    ]
    return {
        "bible": found("kjv.bbli", bible, 60),
        "commentaries": commentaries,
        "dictionaries": [found("easton.dcti", topics, 10)],
        "books": [],
        "devotionals": [found("sme.devi", days, 8)],
        "strongs": False,
    }


def main():
    out = {
        "modules": [details(n) for n in USED],
        "chapters": {},
        "commentary": {},
        "articles": {},
        "titles": {},
    }
    for name in USED:
        stem, ext = name.rsplit(".", 1)
        if ext == "bbli":
            for book, chapter in STRONGS_CHAPTERS if stem == "kjv+" else CHAPTERS:
                out["chapters"][f"{stem}.{book}.{chapter}"] = verses(name, book, chapter)
        elif ext == "cmti":
            for book, chapter in CHAPTERS:
                rows = connect(name).execute(
                    "SELECT ChapterBegin, VerseBegin, ChapterEnd, VerseEnd, Comments FROM VerseCommentary"
                    " WHERE Book = ? AND ChapterBegin = ? ORDER BY VerseBegin",
                    (book, chapter),
                )
                out["commentary"].setdefault(f"{stem}.{book}", []).extend(
                    {"chapterBegin": a, "verseBegin": b, "chapterEnd": c, "verseEnd": d, "html": t or ""}
                    for a, b, c, d, t in rows
                )
        elif ext in ("dcti", "lexi"):
            kind = KINDS[ext]
            table = "Dictionary" if ext == "dcti" else "Lexicon"
            for topic in TOPICS if ext == "dcti" else NUMBERS:
                row = connect(name).execute(f"SELECT Definition FROM {table} WHERE Topic = ?", (topic,)).fetchone()
                if row:
                    out["articles"][f"{kind}.{stem}.{topic}"] = row[0]
        elif ext == "refi":
            out["titles"][stem] = [t for (t,) in connect(name).execute("SELECT Chapter FROM Reference ORDER BY rowid")]

    first = next(t for t in out["titles"]["lawrence"] if t != "Preface")
    out["articles"][f"reference.lawrence.{first}"] = (
        connect("lawrence.refi").execute("SELECT Content FROM Reference WHERE Chapter = ?", (first,)).fetchone()[0]
    )
    # The one map the page has, so the only one listed.
    out["titles"]["maps"] = [MAP]
    out["devotion"] = (
        connect("sme.devi").execute("SELECT Devotion FROM Devotional WHERE Month = 1 AND Day = 2").fetchone()[0]
    )
    db = connect("kjv.bbli")
    out["sizes"] = db.execute(
        "SELECT Book, Chapter, count(*) FROM Bible WHERE Book >= 1 GROUP BY Book, Chapter ORDER BY Book, Chapter"
    ).fetchall()

    db = connect("kjv+.bbli")
    like = f"%<num>{WORD}</num>%"
    out["strongs"] = {
        "words": words_for("love"),
        "byBook": db.execute(
            "SELECT Book, count(*) FROM Bible WHERE Scripture LIKE ? GROUP BY Book ORDER BY Book", (like,)
        ).fetchall(),
        "verses": [
            {"book": b, "chapter": c, "verse": v, "text": t}
            for b, c, v, t in db.execute(
                "SELECT Book, Chapter, Verse, Scripture FROM Bible WHERE Scripture LIKE ? ORDER BY Book, Chapter, Verse",
                (like,),
            )
        ],
    }
    out["search"] = search()
    at = lambda days: (datetime.datetime.combine(DEMO_DAY, datetime.time(7)) - datetime.timedelta(days=days)).strftime(
        "%Y-%m-%dT%H:%M:%S.000Z"
    )  # noqa: E731
    out["demo"] = {
        "day": demo_home.ymd(DEMO_DAY),
        "highlights": demo_home.HIGHLIGHTS,
        "bookmarks": [
            {"id": "demo-bm-1", "ref": {"book": 45, "chapter": 8, "verse": 28}, "bible": "kjv", "created": at(10)},
            {"id": "demo-bm-2", "ref": {"book": 19, "chapter": 23, "verse": 1}, "bible": "kjv", "created": at(8)},
        ],
        "entries": demo_home.entries(DEMO_DAY),
        "plans": demo_home.plans(DEMO_DAY),
    }

    OUT.mkdir(parents=True, exist_ok=True)
    picture = connect("maps.refi").execute("SELECT Content FROM Reference WHERE Chapter = ?", (MAP,)).fetchone()[0]
    every = [details(p.name) for p in sorted(MODULES.iterdir()) if p.suffix[1:] in KINDS]
    for name, v in (("library", out), ("map", {"title": MAP, "html": picture}), ("modules", every)):
        path = OUT / f"{name}.json"
        path.write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"{path.relative_to(ROOT)}: {path.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
