# Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
# SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.
"""Publishes a release in one go: bumps the version (tools/bump_version.py, once the current one
has a release), builds the app and the DMG with the update files, commits the bump as
"<Name> <version>", pushes, creates the GitHub release with the DMG, the update files and the
built-in modules zipped (<Name>-modules.zip, which the Windows installer's job builds from, so both
ship the same modules), then installs the app in /Applications and opens it again if it was running.

    make release NOTES="What's new"                 # shown in the app's update offer and on the release
    make release NOTES="…" INSTALL=0                # without installing it here
    make release NOTES="…" DRY_RUN=1                # print the steps, change nothing

The notes end by thanking, by name, the translators whose work from the translation page (translate/) has been
merged since the last release.

Refuses to start without NOTES, or while the working tree has changes other than a bump left by an
earlier try, so what's released is what's committed. After a failure, run it again: a version with
no release yet is kept, so it carries on with the same one.
"""

import json
import os
import re
import shlex
import subprocess
import sys
import zipfile
from pathlib import Path

from bump_version import released

ROOT = Path(__file__).resolve().parent.parent
NAME = json.loads((ROOT / "src-tauri/tauri.conf.json").read_text(encoding="utf-8"))["productName"]
OUT = "src-tauri/target/release/bundle/dmg"
INSTALLED = f"/Applications/{NAME}.app"
# What tools/bump_version.py changes, and all the release commits.
BUMPED = [
    "src-tauri/tauri.conf.json",
    "package.json",
    "package-lock.json",
    "src-tauri/Cargo.toml",
    "src-tauri/Cargo.lock",
]
DRY_RUN = os.environ.get("DRY_RUN", "") not in ("", "0")
# Under each release's notes, for someone downloading it: how to install, and the Windows first-run
# warning and how past it (docs/features.md › First run). Not in the update offer, which only people already past them see.
FIRST_RUN = """
### Installing

**Mac** (Apple silicon, macOS 13 or later): open `Two-edged-Sword.dmg` and drag the app onto Applications. It's signed and notarised by Apple, so it opens like any other Mac app.

**Windows** (10 or 11, 64-bit): run `Two-edged-Sword_x64-setup.exe`. If Windows says it protected your PC, click **More info**, then **Run anyway**: the app isn't code-signed. It installs for you alone, with no administrator password.

`Two-edged-Sword-modules.zip` holds the built-in modules the Windows installer is built with; you don't need it.
"""


def run(*cmd):
    print("+", shlex.join(cmd), flush=True)
    if not DRY_RUN:
        subprocess.run(cmd, cwd=ROOT, check=True)


def output(*cmd):
    return subprocess.run(cmd, cwd=ROOT, check=True, capture_output=True, text=True).stdout


def version():
    old = json.loads((ROOT / "src-tauri/tauri.conf.json").read_text(encoding="utf-8"))["version"]
    if not DRY_RUN:
        return old
    major, minor, patch = old.split(".")  # what make app's bump would make it
    return f"{major}.{minor}.{int(patch) + 1}" if released(old) else old


def translators():
    """Who sent in translations that are in this release and weren't in the last: "**Translators**" and a line for each
    language, or nothing. From the titles of the translation page's merged pull requests (translate/worker/send.ts)."""
    last = output("git", "describe", "--tags", "--match", "v[0-9]*", "--abbrev=0").strip()
    new = set(output("git", "rev-list", f"{last}..HEAD").split())
    merged = json.loads(
        output(
            "gh", "pr", "list", "--state", "merged", "--limit", "500", "--json", "title,headRefName,author,mergeCommit"
        )
    )
    by: dict[str, list[str]] = {}
    for pr in merged:
        said = re.fullmatch(r"(.+) translation: [\d,]+ changes? by (.+)", pr["title"])
        ours = pr["headRefName"].startswith("translate/") and pr["author"]["login"].endswith(
            "two-edged-sword-translate"
        )
        if said and ours and (pr["mergeCommit"] or {}).get("oid") in new:
            names = by.setdefault(said[1], [])
            # A name is whatever someone typed: only as words, never as a link or formatting.
            name = re.sub(r"[\[\]()<>*_`~|\\@#:/]", "", said[2]).strip()
            if name and name not in names:
                names.append(name)
    if not by:
        return ""
    lines = [f"- {language}: {', '.join(names)}" for language, names in sorted(by.items())]
    return "\n\n**Translators**\n- Thank you to everyone who checked and improved the translations:\n" + "\n".join(
        lines
    )


def pack_modules(dest):
    """The built-in modules (what make app built into src-tauri/modules), zipped flat for the Windows job."""
    print(f"+ zip src-tauri/modules → {dest}", flush=True)
    if DRY_RUN:
        return
    src = ROOT / "src-tauri/modules"
    with zipfile.ZipFile(ROOT / dest, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for f in sorted(src.iterdir()):
            if f.is_file() and f.name != "README.md":
                z.write(f, f.name)


def running():
    """Whether the installed app is open: its binary with no arguments, not the command line."""
    lines = output("ps", "-axo", "args=").splitlines()
    return f"{INSTALLED}/Contents/MacOS/TwoEdgedSword" in (line.strip() for line in lines)


def main():
    notes = os.environ.get("NOTES", "").strip()
    if not notes:
        sys.exit('release: say what\'s new: make release NOTES="…" (the update offer and the release show it)')
    changed = [line[3:] for line in output("git", "status", "--porcelain").splitlines() if line[3:] not in BUMPED]
    if changed:
        sys.exit(
            "release: commit or stash these first, so what's released is what's committed:\n  " + "\n  ".join(changed)
        )
    notes += translators()
    print(notes, flush=True)
    run("make", "--no-print-directory", "app")
    # Which gives NOTES to tools/update_files.py: as an argument, over the one this was started with.
    run("make", "--no-print-directory", "dmg", "NOTES=" + notes.replace("$", "$$"))
    v = version()
    title = f"{NAME} {v}"
    if DRY_RUN or output("git", "status", "--porcelain", "--", *BUMPED):
        run("git", "commit", "-q", "-m", title, "--", *BUMPED)
    run("git", "push", "-q", "origin", "HEAD")
    head = "HEAD" if DRY_RUN else output("git", "rev-parse", "HEAD").strip()
    dash = NAME.replace(" ", "-")
    pack_modules(f"{OUT}/{dash}-modules.zip")
    files = [f"{OUT}/{dash}.dmg", f"{OUT}/{dash}.app.tar.gz", f"{OUT}/latest.json", f"{OUT}/{dash}-modules.zip"]
    run(
        "gh",
        "release",
        "create",
        f"v{v}",
        *files,
        "--target",
        head,
        "--title",
        title,
        "--notes",
        notes + "\n" + FIRST_RUN,
    )
    if os.environ.get("INSTALL", "1") != "0":
        was_running = running()
        run("make", "--no-print-directory", "-o", "app", "install-app")
        if was_running:
            run("open", INSTALLED)
    print(f"released {title}")


if __name__ == "__main__":
    main()
