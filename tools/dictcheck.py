#!/usr/bin/env python3
"""Check and assemble the interface dictionaries in src/lang/.

The English fragments in src/lang/en/ are the source of truth; every other dictionary is keyed by
their strings. tsc already fails the build when a dictionary misses or invents a key (each file is
`Record<keyof typeof en, Entry>`), but it cannot see a translation that dropped a {placeholder} or
a plural form's {n}. This tool does, and it regenerates src/lang/index.ts from the dictionaries
that pass.

  dictcheck.py validate [locale]   check one locale (or every file in src/lang/) for lost
                                   {placeholders}, plural {n}, and shape; exit 1 on any problem.
  dictcheck.py wire                rewrite src/lang/index.ts to import every locale that validates.
  dictcheck.py scaffold <locale>   write a locale file with every key and English values, ready to
                                   translate (so a new language compiles before it is filled).
  dictcheck.py assemble <locale> <json>   write a locale file from a {key: translation} JSON,
                                   falling back to English for any key the JSON omits.
  dictcheck.py missing <locale>    print, as JSON, the English keys the locale doesn't have yet.
  dictcheck.py merge <locale> <json>   add the JSON's translations of keys the locale lacks at the
                                   end of its file, leaving every existing entry as it is.
  dictcheck.py apply <file.json>   change entries to the ones in a file downloaded from the
                                   translation page (translate/), after checking them. Run prettier after.

Rules for translators: docs/development.md › Translations.
"""

import json
import re
import subprocess
import sys
from pathlib import Path

LANG_DIR = Path(__file__).resolve().parent.parent / "src" / "lang"
EN_DIR = LANG_DIR / "en"
PLACEHOLDER = re.compile(r"\{\w+\}")
# The plural categories the PluralForms type in src/i18n.ts allows (Arabic's Intl "zero" is not one).
FORMS = ("one", "two", "few", "many", "other")
# JS string escapes the fragments use; unknown escapes keep their character, as JS does.
ESCAPES = {
    "n": "\n",
    "t": "\t",
    "r": "\r",
    "b": "\b",
    "f": "\f",
    "v": "\v",
    "0": "\0",
    "\\": "\\",
    '"': '"',
    "'": "'",
    "/": "/",
}
UNESCAPE = {"\\": "\\\\", '"': '\\"', "\n": "\\n", "\t": "\\t", "\r": "\\r"}


def scan_object(text: str, start: int) -> tuple[dict, int]:
    """Parse a JS object literal at text[start] == '{' into {key: str | {form: str}}.

    Keys are bare identifiers or quoted strings; values are quoted strings (which may span lines)
    or a nested object of `form: "string"` plural forms. Either quote works — prettier switches a
    string to single quotes when its text holds more double quotes than single ones. Handles both
    single-line and wrapped entries, which line-by-line regexes get wrong.
    """
    n = len(text)
    i = start + 1
    out: dict = {}

    def string(j: int) -> tuple[str, int]:
        q, j = text[j], j + 1
        buf = []
        while j < n:
            c = text[j]
            if c == "\\":
                buf.append(ESCAPES.get(text[j + 1], text[j + 1]))
                j += 2
                continue
            if c == q:
                return "".join(buf), j + 1
            buf.append(c)
            j += 1
        raise ValueError("unterminated string")

    while i < n:
        while i < n and text[i] in " \t\r\n,":
            i += 1
        if i < n and text[i : i + 2] == "//":  # a comment line between entries
            nl = text.find("\n", i)
            i = n if nl < 0 else nl + 1
            continue
        if i >= n or text[i] == "}":
            return out, i + 1
        if text[i] in "\"'":
            key, i = string(i)
        else:
            m = re.compile(r"[A-Za-z_$][\w$]*").match(text, i)
            if not m:
                i += 1
                continue
            key, i = m.group(0), m.end()
        while i < n and text[i] in " \t\r\n":
            i += 1
        if i >= n or text[i] != ":":
            continue
        i += 1
        while i < n and text[i] in " \t\r\n":
            i += 1
        if i < n and text[i] in "\"'":
            out[key], i = string(i)
        elif i < n and text[i] == "{":
            forms, i = scan_object(text, i)
            out[key] = forms
        else:
            while i < n and text[i] not in ",}":
                i += 1
    return out, i


def parse_dict_body(text: str) -> dict:
    m = re.search(r"=\s*\{", text)
    return scan_object(text, m.end() - 1)[0] if m else {}


def load_en() -> dict:
    out: dict = {}
    for f in sorted(EN_DIR.glob("*.ts")):
        out.update(parse_dict_body(f.read_text(encoding="utf-8")))
    return out


def waiting() -> set[str]:
    """Strings a language may lack for now (tools/i18n-untranslated.txt)."""
    lines = (LANG_DIR.parent.parent / "tools" / "i18n-untranslated.txt").read_text(encoding="utf-8").splitlines()
    return {line for line in lines if line and not line.startswith("#")}


def problems(src: dict, got: dict) -> list[str]:
    out, later = [], waiting()
    for k in src:
        if k not in got:
            if k in later:
                continue
            out.append(f"missing key: {k!r}")
            continue
        s, v = src[k], got[k]
        if isinstance(s, dict):
            if not isinstance(v, dict):
                out.append(f"should be a plural entry: {k!r}")
                continue
            for cat, txt in s.items():
                if cat not in v:
                    out.append(f"plural lost form {cat}: {k!r}")
                elif "{n}" in txt and "{n}" not in v[cat]:
                    out.append(f"plural {cat} lost {{n}}: {k!r}")
                for ph in set(PLACEHOLDER.findall(txt)):
                    if cat in v and ph not in v[cat]:
                        out.append(f"plural {cat} lost {ph}: {k!r}")
        else:
            if isinstance(v, dict):
                out.append(f"should be a plain string: {k!r}")
                continue
            for ph in set(PLACEHOLDER.findall(s)):
                if ph not in v:
                    out.append(f"lost {ph}: {k!r}")
    for k in got:
        if k not in src:
            out.append(f"invented key (not in en): {k!r}")
    return sorted(set(out))


def ts_str(s: str) -> str:
    return '"' + "".join(UNESCAPE.get(c, c) for c in s) + '"'


def ts_key(k: str) -> str:
    return k if re.fullmatch(r"[A-Za-z_$][\w$]*", k) else ts_str(k)


def var_name(locale: str) -> str:
    return re.sub(r"[^A-Za-z]", "", locale) or "x"


def render(locale: str, values: dict) -> str:
    name = var_name(locale)
    lines = [
        "// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.",
        "// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.",
        "",
        f"// {locale} interface strings, keyed by the English source text (src/lang/en/). Keep",
        "// {placeholders} and {n}; leave proper nouns (Two-edged Sword, KJV, Strong's), module names",
        "// and shortcuts untranslated. Rules: docs/development.md › Translations.",
        'import en from "./en.ts";',
        'import type { Entry } from "../i18n.ts";',
        "",
        f"const {name}: Record<keyof typeof en, Entry> = {{",
    ]
    for k in sorted(values):
        v = values[k]
        if isinstance(v, dict):
            forms = ", ".join(f"{c}: {ts_str(t)}" for c, t in v.items())
            lines.append(f"  {ts_key(k)}: {{ {forms} }},")
        else:
            lines.append(f"  {ts_key(k)}: {ts_str(v)},")
    lines += ["};", "", f"export default {name};", ""]
    return "\n".join(lines)


def cmd_validate(argv: list[str]) -> int:
    en = load_en()
    locales = [argv[0]] if argv else sorted(p.stem for p in LANG_DIR.glob("*.ts") if p.stem not in ("en", "index"))
    bad = 0
    for loc in locales:
        path = LANG_DIR / f"{loc}.ts"
        if not path.exists():
            print(f"{loc}: file missing")
            bad += 1
            continue
        probs = problems(en, parse_dict_body(path.read_text(encoding="utf-8")))
        if probs:
            bad += 1
            for p in probs:
                print(f"{loc}: {p}")
        else:
            print(f"{loc}: ok ({len(en)} keys)")
    return 1 if bad else 0


def cmd_wire() -> int:
    en = load_en()
    locales = sorted(p.stem for p in LANG_DIR.glob("*.ts") if p.stem not in ("en", "index"))
    ready = [
        loc
        for loc in locales
        if not problems(en, parse_dict_body((LANG_DIR / f"{loc}.ts").read_text(encoding="utf-8")))
    ]
    lines = [
        "// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.",
        "// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.",
        "",
        "// Every dictionary, imported statically: this is a local app, and the dictionaries are cheaper",
        "// than a loading state. Each file is `Record<keyof typeof en, Entry>`, so tsc fails the build",
        "// when one misses a key or invents one; tools/dictcheck.py also checks the {placeholders}.",
        "// Languages not listed here show English. Regenerate with `python3 tools/dictcheck.py wire`.",
        "",
        'import type { Dict, Lang } from "../i18n.ts";',
        "",
    ]
    lines += [f'import {var_name(loc)} from "./{loc}.ts";' for loc in ready]
    entries = ", ".join(f'"{loc}": {var_name(loc)}' for loc in ready)
    lines += ["", f"export const DICTS: Partial<Record<Lang, Dict>> = {{ {entries} }};", ""]
    (LANG_DIR / "index.ts").write_text("\n".join(lines), encoding="utf-8")
    print(f"wire: registered {len(ready)} dictionaries: {', '.join(ready)}")
    return 0


def cmd_assemble(locale: str, json_path: str) -> int:
    en = load_en()
    with open(json_path, encoding="utf-8") as fh:
        got = json.load(fh)
    merged, missed = {}, []
    for k, src in en.items():
        g = got.get(k)
        if isinstance(src, dict):
            if not isinstance(g, dict):
                merged[k], _ = src, missed.append(k)
            else:
                kept = {c: v for c, v in g.items() if c in FORMS and v}
                merged[k] = {**kept, **{c: (kept.get(c) or src[c]) for c in src}}
        else:
            merged[k] = g if isinstance(g, str) and g else (missed.append(k) or src)
    (LANG_DIR / f"{locale}.ts").write_text(render(locale, merged), encoding="utf-8")
    same = sum(1 for k in en if merged[k] == en[k])
    print(f"{locale}: wrote {len(merged)} keys, {len(missed)} fell back to English, {same} identical to English")
    return 0


def cmd_missing(locale: str) -> int:
    have = parse_dict_body((LANG_DIR / f"{locale}.ts").read_text(encoding="utf-8"))
    print(json.dumps({k: v for k, v in load_en().items() if k not in have}, ensure_ascii=False, indent=1))
    return 0


def cmd_merge(locale: str, json_path: str) -> int:
    path = LANG_DIR / f"{locale}.ts"
    text = path.read_text(encoding="utf-8")
    have, en = parse_dict_body(text), load_en()
    with open(json_path, encoding="utf-8") as fh:
        got = json.load(fh)
    add, bad = [], []
    for k, v in got.items():
        if k in have:
            continue
        if k not in en:
            bad.append(f"not an English key: {k}")
            continue
        if isinstance(en[k], dict) != isinstance(v, dict):
            bad.append(f"plural shape differs from English: {k}")
            continue
        add.append((k, v))
    for p in problems({k: en[k] for k, _ in add}, dict(add)):
        bad.append(p)
    if bad:
        print("\n".join(f"{locale}: {b}" for b in bad))
        return 1
    lines = []
    for k, v in add:
        if isinstance(v, dict):
            forms = ", ".join(f"{c}: {ts_str(t)}" for c, t in v.items() if c in FORMS and t)
            lines.append(f"  {ts_key(k)}: {{ {forms} }},")
        else:
            lines.append(f"  {ts_key(k)}: {ts_str(v)},")
    end = text.rindex("\n};")
    path.write_text(text[:end] + "\n" + "\n".join(lines) + text[end:] if lines else text, encoding="utf-8")
    left = sum(1 for k in en if k not in have and k not in got)
    print(f"{locale}: added {len(lines)} keys, {left} still missing")
    return 0


def cmd_apply(json_path: str) -> int:
    with open(json_path, encoding="utf-8") as fh:
        doc = json.load(fh)
    locale, got = doc["language"], doc["translations"]
    known = {p.stem for p in LANG_DIR.glob("*.ts")} - {"en", "index"}
    if locale not in known:
        print(f"no such language: {locale}")
        return 1
    path, en = LANG_DIR / f"{locale}.ts", load_en()
    text = path.read_text(encoding="utf-8")
    have = parse_dict_body(text)
    # A string whose English has changed since is left out: its translation is of something else now.
    gone = [k for k in got if k not in en]
    got = {k: v for k, v in got.items() if k in en}
    bad = [
        f"plural shape differs from English: {k}"
        for k, v in got.items()
        if isinstance(en[k], dict) != isinstance(v, dict)
    ]
    bad = bad or problems({k: en[k] for k in got}, got)
    if bad:
        print("\n".join(f"{locale}: {b}" for b in bad))
        return 1
    quoted = r""" "(?:\\.|[^"\\])*" | '(?:\\.|[^'\\])*' """.replace(" ", "")
    value = rf"(?:{quoted}|\{{(?:{quoted}|[^\"'}}])*\}})"
    for k, v in got.items():
        new = (
            "{ " + ", ".join(f"{c}: {ts_str(t)}" for c, t in v.items() if c in FORMS and t) + " }"
            if isinstance(v, dict)
            else ts_str(v)
        )
        if k not in have:
            end = text.rindex("\n};")
            text = f"{text[:end]}\n  {ts_key(k)}: {new},{text[end:]}"
            continue
        # The key as prettier may have written it: bare, or in either quote.
        single = "'" + k.replace("\\", "\\\\").replace("'", "\\'").replace("\n", "\\n") + "'"
        keys = "|".join(re.escape(x) for x in (ts_key(k), ts_str(k), single))
        text, n = re.subn(rf"(\n  (?:{keys}):\s*){value}", lambda m, new=new: m[1] + new, text, count=1)
        if not n:
            print(f"{locale}: couldn't find the entry to change: {k}")
            return 1
    after = parse_dict_body(text)
    if after != {
        **have,
        **{k: ({c: t for c, t in v.items() if c in FORMS and t} if isinstance(v, dict) else v) for k, v in got.items()},
    }:
        print(f"{locale}: the change didn't come out as asked, so nothing was written")
        return 1
    # The help guides in the file: all or none, before the dictionary, so a mistake in one leaves everything as it was.
    if doc.get("guides"):
        run = [
            "node",
            "--experimental-strip-types",
            "--no-warnings",
            "tools/translate_apply.ts",
            str(Path(json_path).resolve()),
        ]
        if subprocess.run(run, cwd=LANG_DIR.parent.parent, check=False).returncode:
            return 1
    path.write_text(text, encoding="utf-8")
    print(
        f"{locale}: {len(got)} changed, {len(doc.get('checked', []))} read and found right"
        + (f", {len(gone)} left out (their English has changed)" if gone else "")
    )
    return 0


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    cmd = sys.argv[1]
    if cmd == "validate":
        return cmd_validate(sys.argv[2:])
    if cmd == "wire":
        return cmd_wire()
    if cmd == "scaffold":
        (LANG_DIR / f"{sys.argv[2]}.ts").write_text(render(sys.argv[2], load_en()), encoding="utf-8")
        print(f"{sys.argv[2]}: scaffolded")
        return 0
    if cmd == "missing":
        return cmd_missing(sys.argv[2])
    if cmd == "merge":
        return cmd_merge(sys.argv[2], sys.argv[3])
    if cmd == "apply":
        return cmd_apply(sys.argv[2])
    if cmd == "assemble":
        return cmd_assemble(sys.argv[2], sys.argv[3])
    print(f"unknown command {cmd}")
    return 2


if __name__ == "__main__":
    sys.exit(main())
