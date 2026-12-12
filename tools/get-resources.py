#!/usr/bin/env python3
"""Download free resources and install them into the app's modules folder.

The app reads e-Sword X's Mac formats (.bbli .cmti .dcti .lexi .refi .devi) from its own Modules
folder, so anything in one of those installs by copying it in. Everything else — SWORD zips, USFM,
plain text — is listed with a pointer to where its e-Sword X form comes from (eBible.org's per-
version pages, Bible Support, e-Sword X's own Download window), rather than installed broken.

  get-resources.py --list --lang es --type bible   Spanish Bibles eBible.org has, and how to get each
  get-resources.py --lang zh-Hant --yes            Chinese, no prompts
  get-resources.py --module web                    named modules (substring match)
  get-resources.py --lang en --type bible --install

--lang takes ISO codes (en, es, zh-Hans, pt-BR, ar, …), repeatable or comma-separated; --type one
of bible commentary dictionary book devotional map all; --dest picks the folder (default: the app's
own Modules). Downloads are checked against Content-Length and never overwrite an existing file.
Sources: eBible.org (the catalog below), and the free stores named in the README — Bible Support,
e-Sword X's Download window, NET Bible, CCEL, CrossWire. Rescan in the app afterwards.
"""
import argparse
import os
import re
import sys
import urllib.parse
import urllib.request

UA = {"User-Agent": "TwoEdgedSword/1.0 (resource installer)"}
# Where each kind comes from: eBible.org's live listing for Bibles; the free stores for the rest.
STORES = {
    "bible": "https://www.ebible.org/Scriptures/dir.php",
    "commentary": "https://www.ebible.org/commentaries/",
    "dictionary": "https://www.ebible.org/dictionaries/",
    "book": "https://www.ebible.org/books/",
    "devotional": "https://www.ebible.org/devotionals/",
    "map": "https://www.ebible.org/maps/",
}
# eBible.org names its files with ISO 639-3 codes; the common interface codes map onto them.
ALIAS = {
    "en": "eng", "es": "spa", "pt": "por", "de": "deu", "fr": "fra", "ru": "rus", "it": "ita",
    "zh": "cmn", "zh-hans": "cmn", "zh-hant": "cmn", "ja": "jpn", "ko": "kor", "ar": "arb",
    "he": "heb", "el": "ell", "la": "lat", "syc": "syc", "hi": "hin", "ta": "tam", "te": "tel",
    "bn": "ben", "ml": "mal", "gu": "guj", "mr": "mar", "ne": "nep", "ur": "urd", "th": "tha",
    "km": "khm", "my": "mya", "lo": "lao", "ka": "kat", "hy": "hye", "am": "amh", "ti": "tir",
    "so": "som", "sw": "swh", "ha": "hau", "yo": "yor", "ig": "ibo", "zu": "zul", "xh": "xho",
    "af": "afr", "nl": "nld", "sv": "swe", "no": "nob", "nb": "nob", "da": "dan", "fi": "fin",
    "is": "isl", "pl": "pol", "cs": "ces", "sk": "slk", "hu": "hun", "ro": "ron", "bg": "bul",
    "sr": "srp", "hr": "hrv", "sl": "slv", "uk": "ukr", "be": "bel", "lt": "lit", "lv": "lav",
    "et": "est", "tr": "tur", "id": "ind", "ms": "msa", "tl": "tgl", "vi": "vie", "ht": "hat",
    "kn": "kan", "or": "ory", "pa": "pan", "fa": "fas", "ps": "pus", "ku": "kur", "ak": "aka",
}
# Formats eBible.org publishes per version; the e-Sword X ones install directly.
INSTALLABLE = re.compile(r"\.(bbli|cmti|dcti|lexi|refi|devi)(\.zip)?$", re.I)
# A few hand-picked direct downloads outside eBible.org: name, kind, languages, url.
EXTRA: list = []
# Where the other kinds live: eBible.org only hosts Bibles, so these are pointers, not listings.
STORE = {
    "commentary": "https://www.biblesupport.com and e-Sword X's Download window",
    "dictionary": "https://www.biblesupport.com and e-Sword X's Download window",
    "book": "https://www.ccel.org (plain text; docs/library.md builds .refi) and Bible Support",
    "devotional": "https://www.biblesupport.com and e-Sword X's Download window",
    "map": "https://www.biblesupport.com (atlases) and openbible.info (place data)",
}


def app_modules() -> str:
    """The app's own Modules folder, as src-tauri/src/store.rs names it."""
    if os.name == "nt":
        base = os.environ.get("APPDATA") or ""
        return os.path.join(base, "Two-edged Sword", "Modules")
    return os.path.expanduser("~/Library/Application Support/Two-edged Sword/Modules")


def get(url: str, timeout: int = 30) -> bytes:
    for tries in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()
        except Exception:
            if tries == 2:
                raise


def ebible() -> list:
    """eBible.org's live listing: (name, kind, languages, url, installs) for every Bible."""
    url = STORES["bible"]
    kind = "bible"
    try:
        html = get(url).decode("utf-8", "replace")
    except Exception as e:
        print(f"  ({url} unreachable: {e})", file=sys.stderr)
        return []
    out = {}
    for href in re.findall(r'href="([^"]+\.zip)"', html):
        stem = href.rsplit("/", 1)[-1][: -len(".zip")]
        base = re.sub(r"_(browserBible|html|readaloud|usfm|usfx|vpl|xetex|pdf|mobi|epub)$", "", stem)
        m = re.match(r"([a-z]{2,3})[-_]?(.*)", base)
        if not m or not m.group(2):
            continue
        lang, name = m.group(1).lower(), m.group(2).strip("-_").replace("_", " ")
        full = urllib.parse.urljoin(url, href)
        row = out.setdefault(base, [f"{name} ({kind})", kind, {lang}, None, False])
        row[2].add(lang)
        if INSTALLABLE.search(href) and not row[4]:
            row[3], row[4] = full, True
    return [(n, k, sorted(c), u, ok) for n, k, c, u, ok in out.values()]


def matches(row, langs, types, modules) -> bool:
    name, kind, codes, _, _ = row
    if types != ["all"] and kind not in types:
        return False
    if modules and not any(m.lower() in name.lower() for m in modules):
        return False
    if langs:
        want = set()
        for x in langs:
            x = x.lower()
            want.update({x, x.split("-")[0], ALIAS.get(x, ""), ALIAS.get(x.split("-")[0], "")})
        if not any(c in want or c.split("-")[0] in want for c in codes):
            return False
    return True


def fetch(name: str, url: str, dest: str) -> bool:
    stem = re.sub(r"[^A-Za-z0-9._-]+", "-", name).strip("-").lower()
    ext = re.search(r"\.(bbli|cmti|dcti|lexi|refi|devi)(\.zip)?$", url, re.I)
    out = os.path.join(dest, stem + (ext.group(1).lower() if ext else ".zip"))
    if os.path.exists(out):
        print(f"  have      {os.path.basename(out)}")
        return True
    tmp = out + ".part"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r:
            want = int(r.headers.get("Content-Length") or 0)
            got = 0
            with open(tmp, "wb") as f:
                for chunk in iter(lambda: r.read(1 << 16), b""):
                    f.write(chunk)
                    got += len(chunk)
        if want and got != want:
            raise OSError(f"{got} of {want} bytes")
        os.replace(tmp, out)
        print(f"  installed {os.path.basename(out)} ({got:,} bytes)")
        return True
    except Exception as e:
        if os.path.exists(tmp):
            os.remove(tmp)
        print(f"  failed    {url}: {e}")
        return False


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--list", action="store_true", help="show what matches, and how to get each")
    ap.add_argument("--lang", action="append", default=[], help="ISO language code(s); repeatable or comma-separated")
    ap.add_argument("--type", action="append", default=[], help="bible commentary dictionary book devotional map all")
    ap.add_argument("--module", action="append", default=[], help="name to fetch, substring; repeatable")
    ap.add_argument("--dest", default=app_modules(), help="folder to install into (default: the app's Modules)")
    ap.add_argument("--install", action="store_true", help="download and install instead of listing")
    ap.add_argument("--yes", action="store_true", help="no prompt")
    a = ap.parse_args()

    langs = [x.strip() for l in a.lang for x in l.split(",") if x.strip()]
    types = [t.lower() for t in (a.type or ["all"])]
    want_bibles = "all" in types or "bible" in types
    rows = (ebible() if want_bibles else []) + [(n, k, c, u, True) for n, k, c, u in EXTRA]
    seen, picked = set(), []
    for r in rows:
        if r[0] not in seen and matches(r, langs, types, [m.lower() for m in a.module]):
            seen.add(r[0])
            picked.append(r)
    picked.sort(key=lambda r: (r[1], r[0]))

    others = [k for k in dict.fromkeys(types) if k in STORE]
    if not picked and not others:
        print("Nothing matches; widen --lang/--type/--module (the catalog is fetched live).")
        return 1

    direct = [r for r in picked if r[3]]
    if not a.install:
        for name, kind, codes, url, ok in picked:
            how = "installs" if ok else "by hand"
            print(f"{kind:<11} {','.join(codes):<12} {how:<8} {name}")
        print(f"\n{len(picked)} Bibles matched, {len(direct)} installable directly.")
        for k in others:
            print(f"{k:<11} from {STORE[k]}")
        if direct:
            print("Add --install to download them into", a.dest)
        return 0

    if not direct:
        print("Nothing in that selection installs directly: eBible.org publishes these Bibles in its own")
        print("formats (browserBible, USFM, HTML…), not e-Sword X. The e-Sword X forms come from")
        print("eBible.org's per-version download pages, Bible Support, or e-Sword X's own Download window.")
        for k in others:
            print(f"{k}: {STORE[k]}")
        return 1
    os.makedirs(a.dest, exist_ok=True)
    print(f"Installing {len(direct)} into {a.dest}")
    if not a.yes and input("Proceed? [Y/n] ").strip().lower() not in ("", "y", "yes"):
        return 1
    ok = sum(fetch(n, u, a.dest) for n, _, _, u, _ in direct)
    print(f"{ok} installed, {len(direct) - ok} failed. Press Rescan in the app's Library.")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
