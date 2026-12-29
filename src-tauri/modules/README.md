The modules built into the app (Contents/Resources/modules/ in the bundle; a debug build reads them here).

`make core` builds them with `tools/core/build.py`, from public-domain sources only. The module files are not committed.

This file itself stays so the folder is in a fresh clone: Linux's tauri build script checks the bundle's
resource globs while compiling, and stops when `modules/*` matches nothing (macOS and Windows check only
at bundle time).
