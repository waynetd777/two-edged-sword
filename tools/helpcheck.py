#!/usr/bin/env python3
# Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
# SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.
"""Checks the in-app help (src/Help.tsx), which shows the user guides in docs/.

Every link in a guide must point at a guide the help shows, and at a heading in it; each screen's
place in src/guides.ts must be a heading too; and src/guides.ts must list every guide but
development.md and SPEC.md, which the help doesn't show.

The translations in docs/<lang>/ must have the English guide's headings in the same order (each
takes the English heading's anchor), the same links and the same <!-- mac/windows/github --> parts.
Warnings, which don't fail: a translation made from an older English guide (its first line,
<!-- source: … -->, names the English it was made from), a language missing some guides, and a
button or setting the English bolds whose dictionary word (src/lang/) the translation doesn't use.

  helpcheck.py          check
  helpcheck.py source   print each guide's <!-- source: … --> line, for a translation's first line

The phone guide's translations, mobile/docs/<lang>/guide.md, get the same checks (with its
<!-- ios/android --> parts).
"""

import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from dictcheck import load_en, parse_dict_body  # noqa: E402

DOCS = ROOT / "docs"
GUIDES_TS = (ROOT / "src/guides.ts").read_text(encoding="utf-8")


def slug(heading: str) -> str:
    """GitHub's anchor for a heading, as src/guides.ts makes it."""
    return re.sub(r"\s", "-", re.sub(r"[^\w\s-]", "", heading.strip().lower()))


# What app:screen#target buttons can point at: the words on src/ lines that set data-help.
HELP_TARGETS = {
    w
    for f in (ROOT / "src").glob("*.tsx")
    for line in f.read_text(encoding="utf-8").splitlines()
    if "data-help=" in line
    for w in re.findall(r'"([\w-]+)"', line.split("data-help=", 1)[1])
}
# Settings marks each section with its help id, the slug of its English title (src/Settings.tsx Section).
HELP_TARGETS |= {
    s for s in re.findall(r'<Section id="([^"]+)"', (ROOT / "src/Settings.tsx").read_text(encoding="utf-8"))
}
APP_ACTIONS = {
    "read",
    "compare",
    "search",
    "word",
    "journal",
    "plans",
    "prayer",
    "library",
    "history",
    "settings",
    "open",
    "palette",
    "modules",
    "rescan",
}


PHONE = ROOT / "mobile" / "docs"


def source(page: str, docs: Path = DOCS) -> str:
    """The line a translation of a guide starts with: a hash of the English it was made from."""
    digest = hashlib.sha256((docs / f"{page}.md").read_bytes()).hexdigest()[:12]
    return f"<!-- source: {page}.md {digest} -->"


def links(text: str) -> list[str]:
    return sorted(h for h in re.findall(r"\]\(([^)\s]+)\)", text) if not h.startswith("images/"))


def headings(text: str) -> list[str]:
    return re.findall(r"^(#{1,3}) ", text, re.MULTILINE)


def check_file(
    docs: Path, page: str, f: Path, name: str, words: dict, en_dict: dict, errors: list[str], warnings: list[str]
) -> None:
    """One translated guide against its English one."""
    if not f.exists():
        return
    en, tr = (docs / f"{page}.md").read_text(encoding="utf-8"), f.read_text(encoding="utf-8")
    if headings(tr) != headings(en):
        errors.append(f"{name}: its headings don't match the English guide's, one for one, so English shows")
    if links(tr) != links(en):
        gone = sorted(set(links(en)) - set(links(tr)))
        new = sorted(set(links(tr)) - set(links(en)))
        errors.append(f"{name}: its links aren't the English guide's (missing {gone or '—'}, extra {new or '—'})")
    for os_ in ("mac", "windows", "github", "ios", "android"):
        if tr.count(f"<!-- {os_} -->") != en.count(f"<!-- {os_} -->"):
            errors.append(f"{name}: its <!-- {os_} --> parts aren't the English guide's")
    first = tr.split("\n", 1)[0].strip()
    if first != source(page, docs):
        why = (
            "doesn't start with its <!-- source: … --> line"
            if not first.startswith("<!-- source:")
            else "was made from an older English guide"
        )
        warnings.append(f"{name} {why}: retranslate what changed (helpcheck.py source)")
    low = tr.lower()
    for label in sorted(set(re.findall(r"\*\*([^*]+)\*\*", en))):
        word = words.get(label) if label in en_dict else None
        if isinstance(word, str) and word.lower() not in low:
            warnings.append(
                f"{name}: the English bolds **{label}**, but the translation hasn't the dictionary's “{word}”"
            )


def check_phone(langs: set[str], errors: list[str], warnings: list[str]) -> int:
    """Checks mobile/docs/<lang>/guide.md, the phone guide's translations."""
    en_dict = load_en()
    found = 0
    for folder in sorted(d for d in PHONE.iterdir() if d.is_dir()):
        lang = folder.name
        if lang not in langs:
            errors.append(f"mobile/docs/{lang}/ isn't one of the interface languages in src/i18n.ts")
            continue
        found += 1
        dict_file = ROOT / "src/lang" / f"{lang}.ts"
        words = parse_dict_body(dict_file.read_text(encoding="utf-8")) if dict_file.exists() else {}
        check_file(
            PHONE, "guide", folder / "guide.md", f"mobile/docs/{lang}/guide.md", words, en_dict, errors, warnings
        )
    return found


def check_translations(pages: list[str], errors: list[str], warnings: list[str]) -> int:
    """Checks docs/<lang>/; returns how many languages it found."""
    langs = set(re.findall(r'\{ id: "([\w-]+)", label:', (ROOT / "src/i18n.ts").read_text(encoding="utf-8"))) - {"en"}
    en_dict = load_en()
    found = 0
    for folder in sorted(d for d in DOCS.iterdir() if d.is_dir() and d.name != "images"):
        lang = folder.name
        if lang not in langs:
            errors.append(f"docs/{lang}/ isn't one of the interface languages in src/i18n.ts")
            continue
        found += 1
        dict_file = ROOT / "src/lang" / f"{lang}.ts"
        words = parse_dict_body(dict_file.read_text(encoding="utf-8")) if dict_file.exists() else {}
        extra = sorted(f.stem for f in folder.glob("*.md") if f.stem not in pages)
        if extra:
            errors.append(f"docs/{lang}/ has {', '.join(extra)}, which aren't guides the help shows")
        missing = [p for p in pages if not (folder / f"{p}.md").exists()]
        if missing:
            warnings.append(f"docs/{lang}/ lacks {', '.join(missing)}: English shows for those")
        for page in pages:
            check_file(DOCS, page, folder / f"{page}.md", f"docs/{lang}/{page}.md", words, en_dict, errors, warnings)
    return found


def main() -> int:
    pages = re.findall(r'"([\w-]+)"', re.search(r"const PAGES = \[([^\]]*)\]", GUIDES_TS)[1])
    if sys.argv[1:] == ["source"]:
        for p in pages:
            print(source(p))
        print(f"phone guide (mobile/docs/<lang>/guide.md): {source('guide', PHONE)}")
        return 0
    errors: list[str] = []
    warnings: list[str] = []
    guides = {p.stem for p in DOCS.glob("*.md")} - {"development", "SPEC"}
    if set(pages) != guides:
        errors.append(f"src/guides.ts PAGES {sorted(pages)} isn't the guides in docs/ {sorted(guides)}")
    anchors = {
        p: {slug(h) for h in re.findall(r"^#{2,3} (.+)$", (DOCS / f"{p}.md").read_text(encoding="utf-8"), re.MULTILINE)}
        for p in pages
        if (DOCS / f"{p}.md").exists()
    }

    for page in anchors:
        text = (DOCS / f"{page}.md").read_text(encoding="utf-8")
        for os_ in ("mac", "windows", "github"):
            if text.count(f"<!-- {os_} -->") != text.count(f"<!-- /{os_} -->"):
                errors.append(f"docs/{page}.md has an unclosed <!-- {os_} --> part")
        for href in re.findall(r"\]\(([^)\s]+)\)", text):
            if re.match(r"https?:|images/|mailto:", href):
                continue
            if href.startswith("app:"):
                # An app: link (src/Help.tsx runAction): a screen, a passage, ⌘K, the modules folder or Rescan.
                what = href[4:].split("#")[0].split("/")[0]
                if what not in APP_ACTIONS:
                    errors.append(f"docs/{page}.md has a link to {href}, which src/Help.tsx can't do")
                target = href.partition("#")[2]
                if target and target not in HELP_TARGETS:
                    errors.append(
                        f'docs/{page}.md has a link to {href}, but nothing in src/ is marked data-help="{target}"'
                    )
                continue
            m = re.fullmatch(r"(?:([\w-]+)\.md)?(?:#([\w-]+))?", href)
            to, anchor = (m[1] or page, m[2]) if m else (None, None)
            if to not in anchors:
                errors.append(f"docs/{page}.md links to {href}, which the help hasn't")
            elif anchor and anchor not in anchors[to]:
                errors.append(f"docs/{page}.md links to {href}, but {to}.md has no such heading")

    for to, anchor in re.findall(r'"([\w-]+)#([\w-]+)"', GUIDES_TS):
        if anchor not in anchors.get(to, ()):
            errors.append(f"src/guides.ts points a screen at {to}#{anchor}, which isn't a heading")

    langs = check_translations(pages, errors, warnings)
    all_langs = set(re.findall(r'\{ id: "([\w-]+)", label:', (ROOT / "src/i18n.ts").read_text(encoding="utf-8"))) - {
        "en"
    }
    phone = check_phone(all_langs, errors, warnings)

    for w in warnings:
        print(f"helpcheck: warning: {w}", file=sys.stderr)
    for e in errors:
        print(f"helpcheck: {e}", file=sys.stderr)
    if not errors:
        print(
            f"helpcheck: {len(anchors)} guides in {langs + 1} languages, the phone guide in {phone + 1}: links and screens all resolve"
        )
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
