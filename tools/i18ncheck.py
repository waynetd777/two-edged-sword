#!/usr/bin/env python3
# Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
# SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.
"""Checks the interface translations (src/i18n.ts, src/lang/).

1. User-facing strings in src/*.tsx go through t()/pn(): bare "…" in aria-label/title/placeholder,
   toast("…"), and JSX text nodes are flagged unless listed in tools/i18n-baseline.txt.
2. Every t()/pn() literal exists in src/lang/en.ts (the source of truth); keys in en.ts that no
   longer appear in code are reported as dead (a warning, not a failure) unless tools/
   i18n-dynamic.txt lists them (keys translated through a variable, t(langOf(b))).
3. styles.css keeps to logical properties: new physical left/right declarations outside the
   baseline fail, so RTL can't regress (tools/i18ncheck.py --rebaseline only when converting).
4. t()/pn() is never called at module top level — a constant built with t() freezes English.

--rebaseline rewrites the baseline from the current tree (run it after finishing an extraction
pass, never to hide a new violation).
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
BASELINE = ROOT / "tools" / "i18n-baseline.txt"
ALLOWLIST = ROOT / "tools" / "i18n-allowlist.txt"
DYNAMIC = ROOT / "tools" / "i18n-dynamic.txt"

# Substrings that never need translating (proper nouns, codes); one per line, may be absent.
ALLOWED = [
    line.strip()
    for line in (ALLOWLIST.read_text(encoding="utf-8").splitlines() if ALLOWLIST.exists() else [])
    if line.strip() and not line.startswith("#")
]

ATTR = re.compile(r'(?:aria-label|title|placeholder)="([^"]{2,})"')
TOAST = re.compile(r"toast\(\s*(?:\"([^\"]+)\"|`([^`$]+)`)")
JSX_TEXT = re.compile(r">\s*([A-Za-z][A-Za-z ,.'’&:;!?()–—/–-]{1,})\s*<")
TEXT_LINE = re.compile(r"^\s{2,}([A-Z][A-Za-z]*(?: [A-Za-z0-9,.'’&:;!?()–—-]+)+)\s*$")
T_LITERAL = re.compile(r'\bt\(\s*(?:"((?:[^"\\]|\\.)*)"|`([^`$]*)`)\s*[,)]')
PN_LITERAL = re.compile(r'\bpn\(\s*[^,()]+,\s*"((?:[^"\\]|\\.)*)"')
EN_KEY = re.compile(r'^  (?:"((?:[^"\\]|\\.)*)"|([A-Za-z_$][\w$]*)):\s', re.M)  # exactly 2 spaces: a fragment's own keys, not a plural entry's one:/other: forms
PHYSICAL = re.compile(r"(?:^|[\s;{])([-\w]*-(?:left|right)|left|right)\s*:|text-align\s*:\s*(?:left|right)\b")
MODULE_T = re.compile(r"^(?:export )?const [^=]+= (?=.*[^.\w](?:t|pn)\().*(?<!=>)$")


def unescape(s: str) -> str:
    return s.replace('\\"', '"').replace("\\`", "`").replace("\\\\", "\\")


def tsx_files():
    return sorted(p for p in SRC.rglob("*.tsx") if "node_modules" not in str(p))


def violations():
    """(rule, file, text) for everything the four checks flag right now."""
    out = []
    for f in tsx_files():
        rel = f.relative_to(ROOT).as_posix()
        for line in f.read_text(encoding="utf-8").splitlines():
            stripped = line.strip()
            if stripped.startswith(("//", "/*", "*")):
                continue
            for m in ATTR.finditer(line):
                if re.search(r"[A-Za-z]{2}", m[1]):
                    out.append(("attr", rel, m[1]))
            for m in TOAST.finditer(line):
                out.append(("toast", rel, m[1] or m[2]))
            for m in JSX_TEXT.finditer(line):
                out.append(("jsx", rel, m[1].strip()))
            if TEXT_LINE.match(line) and not any(c in line for c in "<{}=();"):
                out.append(("text", rel, line.strip()))
            if MODULE_T.match(line) and "=>" not in line and "function" not in line:
                out.append(("module", rel, stripped[:100]))
    css = (SRC / "styles.css").read_text(encoding="utf-8")
    for line in css.splitlines():
        if line.strip().startswith("/*") or "--" in line.split(":")[0]:
            continue
        m = PHYSICAL.search(line)
        if m:
            out.append(("css", "src/styles.css", (m[1] or "text-align").strip() + ": " + line.strip()[:80]))
    return [v for v in out if not any(a in v[2] for a in ALLOWED)]


def literals():
    """Every t()/pn() first-argument literal in src/, unescaped."""
    found = set()
    for f in list(SRC.rglob("*.tsx")) + list(SRC.rglob("*.ts")):
        if "node_modules" in str(f) or f.name == "en.ts":
            continue
        text = f.read_text(encoding="utf-8")
        for m in T_LITERAL.finditer(text):
            found.add(unescape(m[1] if m[1] is not None else m[2]))
        for m in PN_LITERAL.finditer(text):
            found.add(unescape(m[1]))
    return found


def en_keys():
    return {
        unescape(m[1] if m[1] is not None else m[2])
        for f in (SRC / "lang" / "en").glob("*.ts")
        for m in EN_KEY.finditer(f.read_text(encoding="utf-8"))
    }


def dynamic_keys():
    """Keys translated through a variable (t(langOf(b))), so no literal names them."""
    if not DYNAMIC.exists():
        return set()
    return {line.strip() for line in DYNAMIC.read_text(encoding="utf-8").splitlines() if line.strip() and not line.startswith("#")}


def dict_keys():
    """{lang: keys} for every dictionary in src/lang/ (the fragments and index aren't)."""
    out = {}
    for f in (SRC / "lang").glob("*.ts"):
        if f.name in ("en.ts", "index.ts"):
            continue
        out[f.stem] = {unescape(m[1] if m[1] is not None else m[2]) for m in EN_KEY.finditer(f.read_text(encoding="utf-8"))}
    return out


def main() -> int:
    rebaseline = "--rebaseline" in sys.argv
    v = violations()
    if rebaseline:
        BASELINE.write_text("".join(f"{r}\t{f}\t{s}\n" for r, f, s in sorted(set(v))), encoding="utf-8")
        print(f"i18ncheck: baseline rewritten with {len(set(v))} entries")
        return 0

    baseline = set()
    if BASELINE.exists():
        for line in BASELINE.read_text(encoding="utf-8").splitlines():
            parts = line.split("\t")
            if len(parts) == 3:
                baseline.add(tuple(parts))
    new = [x for x in v if tuple(x) not in baseline]
    resolved = [x for x in baseline if x not in {tuple(y) for y in v}]

    errors = []
    if new:
        by_file: dict[str, list] = {}
        for rule, f, s in new:
            by_file.setdefault(f, []).append((rule, s))
        errors.append(f"{len(new)} new untranslated string(s) / RTL property / module-scope t():")
        for f in sorted(by_file):
            errors.append(f"  {f}")
            for rule, s in by_file[f][:12]:
                errors.append(f"    [{rule}] {s[:110]}")
        errors.append("  wrap in t()/pn() (src/i18n.ts), or --rebaseline after an extraction pass")

    missing = sorted(literals() - en_keys())
    if missing:
        errors.append(f"{len(missing)} t()/pn() literal(s) missing from src/lang/en/:")
        errors += [f"  {m[:110]}" for m in missing[:15]]

    keys = en_keys()
    for lang, dk in sorted(dict_keys().items()):
        extra = sorted(dk - keys)
        if extra:
            errors.append(f"src/lang/{lang}.ts has {len(extra)} key(s) missing from src/lang/en/:")
            errors += [f"  {m[:110]}" for m in extra[:10]]

    dead = sorted(en_keys() - literals() - dynamic_keys())
    if dead:
        print(f"i18ncheck: {len(dead)} unused en.ts key(s) (warning): {', '.join(dead[:5])}")

    if resolved:
        print(f"i18ncheck: {len(resolved)} baseline entr(ies) now clean — run --rebaseline to drop them")

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"i18ncheck: ok ({len(v)} baselined, {len(literals())} keys checked)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
