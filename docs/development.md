# Development

The app is built with Tauri 2: a React and TypeScript frontend, built by Vite, and a Rust backend.
The Rust side reads the modules (e-Sword X's SQLite formats, read-only), keeps the search index,
writes the journal, reads aloud and runs the AI tools for Ask. The frontend draws every screen.

**Contents:** [Commands](#commands) · [Security checks](#security-checks) · [Where things live](#where-things-live) · [Signing and Full Disk Access](#signing-and-full-disk-access) · [Open at Login](#open-at-login) · [Help](#help) · [Writing the docs](#writing-the-docs) · [Screenshots](#screenshots) · [The product page](#the-product-page) · [Differences from the KJV](#differences-from-the-kjv) · [Building modules](#building-modules) · [Writing modules](#writing-modules) · [Reference book format](#reference-book-format) · [The code](#the-code) · [The phone app](#the-phone-app) · [Licensed Bibles](#licensed-bibles)

## Commands

| Command | What it does |
|---|---|
| `make dev` | Run the app with hot reload |
| `make check` | Run the Rust tests and the TypeScript check. Some tests read the modules on this Mac and are skipped where they're missing |
| `make lint` | Run rustfmt, clippy, Prettier and ESLint; any warning fails it |
| `make fmt` | Format the Rust (rustfmt), and the TypeScript and CSS (Prettier) |
| `make app` | Build the .app, signed with the identity in `signing.local` if there is one. If the current version has been released, it first bumps it (1.0.4 → 1.0.5) |
| `make install-app` | Build the app and replace the copy in /Applications |
| `make dmg` | Pack the built app into `Two-edged-Sword.dmg` for a release |
| `make release NOTES="…"` | Publish a release: bump, build, DMG, commit, push, GitHub release, install (`tools/release.py`) |
| `make help` | Check the help: every link in the guides, and each screen's section, must point at a heading that exists |
| `make core` | Build the built-in modules into `src-tauri/modules/` (`make dev` and `make app` build any that are missing) |
| `make screenshots` | Retake the screenshots in `docs/images/` |
| `make site` | Remake the product page's WebP pictures from the dark screenshots |
| `make og` | Render the product page's share card, `site/img/og.png` |
| `make visions` | Open `visions.html` in Safari to flick through the pictures behind a song's words, drawn as on the Lyrics page. ← and → step through them; other keys change the theme, words, verses, colours and beat; a box finds one by name or theme. `make visions v=eagle` starts at one picture; `?theme=light` in the address shows it on paper |
| `make icons` | Redraw the icon artwork and regenerate the icon set |
| `make sign-check` | Show how the installed app is signed |

- If hot reload leaves a screen broken after an edit, reload the window (⌘R) or restart `make dev`
  before treating it as a bug.
- The app also builds on Windows, so far without screenshot mode:
  - **Build**: needs Rust, Node, Python and Visual Studio Build Tools with the C++ workload.
    `npx tauri build --debug --no-bundle` makes `src-tauri/target/debug/TwoEdgedSword.exe`.
    `npx tauri build` makes the installer,
    `src-tauri/target/release/bundle/nsis/Two-edged Sword_<version>_x64-setup.exe`. It installs
    per user, without admin rights, with the built-in modules beside the .exe.
  - **Uninstall**: the uninstaller's "Delete the application data" option misses
    `%APPDATA%\Two-edged Sword`, so `src-tauri/windows/hooks.nsh` clears it.
  - **Settings and folders**: `tauri.windows.conf.json` holds Windows' build settings. Data goes
    in `%APPDATA%\Two-edged Sword`, and the module tools cache downloads in
    `%LOCALAPPDATA%\Two-edged Sword\Caches`. A panic goes to `crash.log` in the data folder, as
    the app has no console.
  - **macOS-only code**: the AppKit modules are `#[cfg(target_os = "macos")]`, and
    `src-tauri/src/other.rs` stands in for them elsewhere. Any new AppKit call or macOS-only
    Tauri API needs the same `cfg`.
  - **Modules**: e-Sword for Windows' modules can't be read, as their text is encrypted. e-Sword
    X's modules work, copied into the app's `Modules` folder.
  - **Shortcuts**: ⌘ on macOS is Ctrl on Windows (`cmdKey` in `src/keys.ts`). `shortcut()` writes
    every shortcut hint, the help's included, in Windows' terms there.
  - **Media controls and Open at Login**: `media_win.rs`, and the Run key in `login_win.rs`.
  - **Reading aloud**: the web view's speech (`src/webSpeech.ts`), which sends the same "tts"
    events as `tts.rs`.
  - **Songs**: files in the Music folder (`music_files.rs`), played in the page
    (`src/localMusic.ts`), which answers as `music.rs` does.
  - **Ask**: finds the AI tools' command-line programs in their installers' folders
    (`.local\bin`, `%LOCALAPPDATA%\<name>\bin`), in npm's packages, and with `where`. From npm it
    runs the program itself, as an npm `.cmd` shim can't pass a prompt's newlines. It runs them
    with no console window (`process::no_window`) and ends them with `taskkill /T`.
  - **Spelling**: Windows' spell checker (`spell_win.rs`, which shares `kjv_words.rs` with
    `spell.rs`). Grammar is Harper's on both (`grammar.rs`).
  - **Title bar**: the main window has none (`decorations(false)` in `lib.rs`'s `setup`, and
    `DECORATIONS` left out of the saved window state). `src/WindowControls.tsx` draws minimise,
    maximise and close at the top right, and close goes through the window's close request, as
    the native X did. Windows 11's snap layouts need the maximise button to answer the system's
    hit-test as `HTMAXBUTTON`, which the page can't, so `snap_win.rs` puts a child window over the
    button, placed by the `window_max_button` command; it maximises on a click and reports hover
    as `window-controls-hover`. Edge's engine makes a CSS drag area (`-webkit-app-region`) part
    of the title bar, everything inside it included, so on Windows only empty space drags: the top
    bars' padding and spacer, and the sidebar's wordmark (`styles.css`). The tray window keeps
    its own look.
  - **One copy**: settled first thing in `run` (`single_instance_win.rs`), not by
    tauri-plugin-single-instance alone. The plugin takes its mutex inside the builder and makes
    its hand-over window only afterwards, so a copy started in that gap ran on as a second full
    copy. The guard owns a second named mutex (`<identifier>-launch`); a copy that can't take it
    waits for the plugin's window, hands its arguments over through it (payload kind 1542, as
    2.5.4 reads it) and exits, and after a minute without an answer says so and exits. Release
    builds only, as the plugin is. `python tools/single_instance_burst.py --exe <the .exe>` starts
    a build eight times at once and checks one copy is left.
  - **Web view**: Edge's engine draws the page, not WebKit. Its `scrollTo` returns a promise, so
    an effect must never return a call's result. Its `execCommand` styles the whole of any
    element it covers, so `styles.css` matches the highlighter's paint on any element, not only
    on spans.
- `cargo test --lib` in `src-tauri` runs the Rust tests on Windows, except the spelling ones.
  `.github/workflows/windows-tests.yml` runs them, and the TypeScript check, on every push to
  `main` that changes the code.
- On macOS 27, release builds link with Rust's lld against the macOS 26 SDK (when it's installed),
  because macOS 27's linker sometimes breaks proc-macro builds ("can't find crate"). The comment in
  the Makefile explains.

Once the current version is released (tagged `v<version>` on GitHub), the next release build moves
to the next patch version. Until then, local builds share a version. `tools/bump_version.py` does
the bump, and keeps `tauri.conf.json`, `package.json`, `Cargo.toml` and the lock files in step.
Every build also gets its own build number, stamped on the app and the binary; Settings shows both.
For a minor or major step, run `python3 tools/bump_version.py 1.1.0` first.

To publish a release, run `make release NOTES="What's new"` (`tools/release.py`). It refuses to
start without notes or with uncommitted changes. It adds the names of the translators whose work from the translation page
has been merged since the last release, so don't change those pull requests' titles. Then it:

1. bumps the version and builds the app;
2. makes the DMG, has Apple notarise it and staples the ticket to the DMG and the app
   (`tools/dmg/notarise.py`), then makes the update files (the notes go in the update offer);
3. commits the bump as `Two-edged Sword <version>` and pushes;
4. creates the GitHub release with `Two-edged-Sword.dmg`, `Two-edged-Sword.app.tar.gz` and
   `latest.json`;
5. installs the app, and opens it again if it was running.

`INSTALL=0` skips the install and `DRY_RUN=1` prints the steps. After a failure, run it again: the
unreleased version is kept. The README's download link points at the latest release's
`Two-edged-Sword.dmg`, so keep that name.

`make dmg` also runs `tools/update_files.py`, which packs the app as `Two-edged-Sword.app.tar.gz`,
signs it and writes `latest.json`. Installed copies read
`releases/latest/download/latest.json` (`src-tauri/src/updates.rs`, `plugins.updater` in
`tauri.conf.json`) and only install a package signed with the key in
`~/.tauri/waynetd777-updater.key`. Keep that key backed up: without it no installed copy will
accept another update. Updates are checked in release builds only, never in screenshot mode.
`tools/dmg/make_dmg.py` draws the DMG window's background from `tools/dmg/background.html` (in the
product page's look, with `site/`'s fonts and icon, rendered by WebKit) and has Finder lay out
the icons. Its first run therefore asks to let the terminal control Finder.
macOS 27's Finder shows a disk image's dot-named items (`.background`, `.fseventsd`) and moves the
icons down to make room for them, so the script flags them invisible and its layout puts them
outside the window. Before uploading a DMG, open it and check the window: only the app, the arrow
and Applications, level with each other.

`.github/workflows/windows-release.yml` adds the Windows installer to each release when it's
published:

- It builds the installer from the release's commit. `tools/update_windows.py` then signs it,
  uploads it as `Two-edged-Sword_x64-setup.exe` with its `.sig`, and adds `windows-x86_64` to the
  release's `latest.json`.
- It signs with the repository secret `TAURI_SIGNING_PRIVATE_KEY` (the updater key's contents),
  plus `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if the key has one.
- It builds nothing in `tools/`. `make release` zips the Mac's built-in modules as
  `Two-edged-Sword-modules.zip` on the release, and the job unpacks that into
  `src-tauri/modules`, so both installers ship the same modules.
- It starts from compiled crates cached by `.github/workflows/windows-cache.yml`, which does the
  same build on `main` after each push that changes the code. (A cache saved on a release's tag
  could be used by that tag alone.) That build skips the modules (`tauri.no-modules.conf.json`).
- To add the installer to a release by hand, use Actions › Windows release › Run workflow, with
  the tag. The release needs its modules zip.

Windows copies install an update quietly, with a progress window
(`plugins.updater.windows.installMode` in `tauri.windows.conf.json`). The updater leaves each
installer in a `Two-edged Sword-<version>-updater-…` folder in Temp; the app removes those when it
starts (`remove_old_installers` in `updates.rs`).

## Security checks

GitHub runs these; alerts are under the repository's Security tab:

- Dependabot alerts, with pull requests that fix a vulnerable dependency.
- Dependabot version updates once a month: one grouped pull request each for npm, Cargo and
  Actions (`.github/dependabot.yml`).
- Secret scanning with push protection.
- Private vulnerability reporting.
- CodeQL (`.github/workflows/codeql.yml`) on the Rust, TypeScript, Python and workflows, on each
  push and weekly. GitHub's default CodeQL setup can't scan Rust, so it's off and this workflow
  replaces it.

## Where things live

| What | Where |
|---|---|
| The app's modules folder (read first; `tools/` writes here) | `~/Library/Application Support/Two-edged Sword/Modules/` (`TES_LIBRARY` overrides it for `tools/`) |
| e-Sword X modules (read-only, if Library › Read e-Sword X is on) | `~/Library/Containers/net.e-sword.e-Sword-X/Data/Library/Application Support/` |
| Modules built into the app (read last) | `Contents/Resources/modules/` in the app; `src-tauri/modules/` in a debug build |
| Journal, a Markdown file per month | `~/Documents/Two-edged Sword/`, or the folder chosen in Settings |
| Settings, bookmarks, highlights, plans, chats | `~/Library/Application Support/Two-edged Sword/*.json` |
| Search index | `~/Library/Application Support/Two-edged Sword/search-index.sqlite` |
| Library material written out for Ask | `~/Library/Application Support/Two-edged Sword/ask/` and `books/` |
| Ask's chats, and each chat's working files | `chats.json`; `ask/studies/<chat>/` and `ask/journal/<chat>/`, removed after 60 days unused (`src-tauri/src/study.rs`) |
| The AI tools' own history of questions | `~/.claude/`, `~/.codex/`, `~/.gemini/antigravity-cli/`, `~/.copilot/` |
| Differences from the KJV | Shipped: `src-tauri/variances/`. Built on this Mac (read first): `~/Library/Application Support/Two-edged Sword/variances-<module>.json`, with working files in `variances-work/` |
| Downloads cached by `tools/` | `~/Library/Caches/Two-edged Sword/` |

Each AI tool may only read and search. Claude Code, Antigravity and Copilot are kept to the chat's own folder, though an allow rule in the user's Claude Code settings could widen that. Codex runs in its read-only sandbox and is told to stay in the chat's folder, which nothing enforces.

## Signing, notarising and Full Disk Access

Releases are signed with a Developer ID Application certificate and notarised, so Gatekeeper opens
them without a warning. Unsigned builds also make macOS ask for access to e-Sword's data after every
rebuild; a stable signature stops that. Once per Mac that releases:

1. Get a Developer ID Application certificate into the login keychain (developer.apple.com ›
   Certificates; only the team's Account Holder can make one).
2. Make an app-specific password at account.apple.com and store it as a notarytool profile:
   `xcrun notarytool store-credentials apple-notary --apple-id <Apple ID> --team-id <Team ID>`.
3. Copy `signing.local.example` to `signing.local` (untracked) and set `APPLE_SIGNING_IDENTITY` to
   the certificate's full name and `NOTARY_PROFILE` to the profile.
4. Give the installed app Full Disk Access once (System Settings › Privacy & Security).

`make app` and `make install-app` sign but don't notarise: an app built on this Mac isn't
quarantined. `make dmg` notarises (a few minutes); without both settings it says so and ships the DMG
unnotarised. A self-signed certificate still works for local builds.

## Open at Login

Works only in the app installed by `make install-app`, not under `make dev`. It registers the
installed bundle as a login item. The login item survives rebuilds as long as the bundle
identifier stays `com.wayned.two-edged-sword`.

## Help

The help is a drawer on the right of the window (`src/Help.tsx`). It shows the user guides in
`docs/`, all but this one. Three things open it: `?`, the top bar's ? button, and Help ›
Two-edged Sword Help (⌘?, which `src-tauri/src/help.rs` turns into a `help` event).
`src/guides.ts` imports the guides at build time, drops their screenshots and breadcrumbs, and
splits each into its `##` sections. Its `SCREEN_HELP` says which section each screen opens on.
Links between guides stay in the drawer. `make help` (`tools/helpcheck.py`) checks that every link
and screen points at a heading that exists.

- **Getting started** (`docs/getting-started.md`) is walk-throughs. Each `##` is a walk-through
  and each `###` under it a step, shown one at a time with Back, Next and Done
  (`settings.guidesDone`). The welcome dialog (`src/Welcome.tsx`) offers it when the app opens,
  until `settings.offerGuide` is off.
- **Mac or Windows only**: a guide marks parts with `<!-- mac -->…<!-- /mac -->` and
  `<!-- windows -->…<!-- /windows -->`, and the help drops the other platform's (`forPlatform`).
  GitHub shows both, so words that join the two there go in `<!-- github -->…<!-- /github -->`,
  which the help never shows.
- **Links into the app**: `[label](app:library)` opens a screen and keeps the help open.
  `app:library#commentaries` also scrolls to the element marked `data-help="commentaries"` and
  flashes it (Settings marks each section with its title's slug). `app:open/john-3`,
  `app:palette`, `app:modules` and `app:rescan` do what they say (`runAction` in `src/Help.tsx`).
  These links show a ↗; plain links open more help.
- **Automatic links**: the help links these names without any markup (`PLACES` in
  `src/guides.ts`): a Settings section ("Settings › Listening"), Settings, the Library, Quiet
  time, the Journal, Word Study and KJV History. It skips them in bold, headings, links and code.
- The drawer has its own back and forward, and one section open at a time.
- **Translations** are in `docs/<lang>/<guide>.md`, one folder per interface language. The help
  shows the interface language's, loading them when it's chosen, and English for a guide not
  translated. A translation keeps the English guide's headings in the same order and level, and
  each takes the English heading's anchor, so its links, `SCREEN_HELP` and `data-help` ids stay
  English. It keeps the English links' targets (only their labels are translated), the
  `<!-- mac/windows/github -->` parts and code spans, and leaves out the screenshots. Buttons and
  settings use the dictionary's words (`src/lang/<lang>.ts`). Its first line is
  `<!-- source: guide.md <hash> -->` (`python3 tools/helpcheck.py source`), naming the English it
  was made from. `make help` fails on headings, links or parts that don't match, and warns on a
  stale source line, a missing guide, or a bolded button whose dictionary word isn't used.
  Automatic links (below) are English only, and Ask reads the English guides.

Ask gets the same guides. `src-tauri/src/help.rs` builds them into the app and, before each
question, writes them to `help/` in the chat's folder. The assistant searches them there when a
question is about the app.

## Translations

The interface language is a setting (Settings › Appearance › Language, `settings.language`);
`src/i18n.ts` holds the machinery and `src/lang/` the dictionaries.

- Strings are looked up by their English source text: `t("New entry")`, `t("Delete {what}?", { what })`.
  Anything missing from a dictionary shows in English, never as a broken key.
- Never build a sentence from translated fragments (`t("Delete {what}?", { what: t("the plan") })`, `"Next {unit}"`): most languages must inflect the fragment, or agree with it, and can't. Write one whole string for each case (`t("Delete the plan “{name}”?")`, `"Next chapter"` and `"Next reading"`). A placeholder is for a name, a title or a number, never a word the sentence has to agree with.
- Counts go through `pn(n, "{n} day behind", "{n} days behind")`; every form must contain `{n}`.
  Dictionaries store plurals as `{ one, two?, few?, many?, other }` keyed by the English singular,
  filled per the language's `Intl.PluralRules` categories (Arabic six, Slovenian four, Chinese one).
- `src/lang/en/` (the per-cluster fragments, gathered by `en.ts`) is the source of truth: every
  `t()`/`pn()` literal lives in a fragment, and `tools/i18ncheck.py` fails on a literal missing
  from the fragments or a dictionary key that isn't one. Generate the other dictionaries from the
  fragments, never the reverse.
- Call `t()`/`pn()` while rendering, never at module top level: a module constant built with
  `t()` freezes English. Module-level tables of strings (the `NAV` array, the tray's status
  lines) are functions called at render time instead.
- Arabic, Hebrew, Persian and Syriac set `dir="rtl"` on the page. Stylesheets use logical properties
  (`margin-inline-start`, `inset-inline-end`, `text-align: start`); `tools/i18ncheck.py` fails
  new physical `left`/`right` declarations. Keep `dir="ltr"` islands where content is
  inherently left-to-right (the verse toolbar, shortcut chips, Bible references).
- `tools/i18ncheck.py` (part of `make check`) enforces all of this; after an extraction pass run
  `python3 tools/i18ncheck.py --rebaseline` to shrink the baseline, never to hide a new violation.
- `tools/dictcheck.py` builds and checks the dictionaries: `validate` fails on a translation that
  dropped a `{placeholder}` or a plural form's `{n}` (which tsc can't see), `assemble <locale> <json>`
  writes one from a `{key: translation}` map (English for any key it omits), and `wire` regenerates
  `src/lang/index.ts` from the dictionaries that pass. Run prettier after `wire`.
- Reference examples inside strings (`rom 8 28`, `Phil 4:6`, `Psalm 23`) are literal parser input —
  `refs.ts`/`findBook` only read English book names — so keep them English in every language and
  translate only the words around them. (A verse *citation* shown to the reader, like
  "Psalm 46:10" under a quotation, is prose: translate it.)
- Content shown from a data table is translated where it's shown, by a fragment of its own:
  KJV History's sections, dates and notes (`kjvSources.ts`) are keys in `src/lang/en/kjv.ts`, which
  `tools/kjv_strings.ts` lists and `tools/lang_test.ts` checks. Its sources' names stay English, like
  module names. Change a note there and change its key in every dictionary.
- `tools/screenshots.py` scenes take `{"settings": {"language": "ar"}}` to shoot a translated screen.
- The phone app (`mobile/src/`) uses the same `t()`/`pn()` and dictionaries: its own strings are in `src/lang/en/phone*.ts`, and `tools/i18ncheck.py` checks `mobile/src/` and its stylesheet too. Its language is Settings › Language on the phone (`Prefs.language`, the device's language by default, `deviceLang` in `mobile/src/Settings.tsx`). The phone guide's translations are `mobile/docs/<lang>/guide.md`, checked by `make help` as the desktop guides are. Swipes that step through a sequence mirror in right-to-left languages.
- `dictcheck.py missing <locale>` prints the keys a dictionary lacks, as JSON to translate; `dictcheck.py merge <locale> <json>` adds them without touching the rest.
- Not translated: the macOS native menu items, and speech voices other than English, Hebrew, Greek and Latin.
- Rust-owned strings the app shows (tray reminders, update notices) go through
  `src-tauri/src/i18n.rs`'s `tr()`; JS tells Rust the language with the `set_language` command.
- Every language but English is marked "not yet checked" in the language menu until someone who
  speaks it has read the dictionary through. Then add it to `CHECKED` in `src/i18n.ts`, with the
  name they'd like shown.
- `HIDDEN` in `src/i18n.ts` keeps a language out of the menus while its translation is kept; a
  saved choice of it shows English. Cherokee is hidden: most of its dictionary is placeholder words
  (ᎠᏂᏴᏫᏯ, "people", stands for hundreds of labels) until a speaker can redo it.

### The translation page

`make translate` opens a page for checking translations (`translate/`). `make translate-deploy` puts it online, on Cloudflare (`translate/wrangler.jsonc`). The app, **Desktop** or **Mobile**, shows in English beside the language being checked. Click words in either to change their translation, which shows at once. **All strings** lists the ones no screen shows, such as errors. The help guides are at the end of the Screen menu, the phone's under Mobile: click a heading, paragraph, list item or table cell. **Use the app** makes clicks work the app instead, in both.

- **All strings** is in groups, by the part of the app that says each string, in the order its code does. `translate/groups.ts` says which source files make each group: add a new file there. A string that three parts or more say is under **Used all over the app**.
- A welcome (`translate/src/Welcome.tsx`) says how to go about it when the page is opened, until **Don't show me this again** is ticked. **How to translate**, in the list of keys, opens it again.
- It can all be done from the keyboard: **?**, or the keyboard button, lists the keys (`translate/src/keys.tsx`).
- Work is kept in the browser (`translate/src/drafts.ts`). **Download a file**, under **Send my work**, makes a file, and `python3 tools/dictcheck.py apply <file>` puts it in the dictionary and the guides, then `npx prettier --write src/lang`.
- **Sign in**, with GitHub or a link by email, keeps it online too, so it can be carried on at another computer. The browser's copy is written first, and `translate/src/account.ts` sends what has changed. Two computers' work is put together string by string; for the same string, the last one sent stays.
- **Send my work** (`translate/src/SendWork.tsx`) asks first, then opens a pull request from the GitHub App `two-edged-sword-translate` (`translate/worker/send.ts`), credited to the translator. Sending again updates the same one while it's open, on top of any commits added to it. The server makes the change from the work it keeps, and writes only quoted text and guide words (`translate/worker/changes.ts`), so nothing typed can become code. Once it's merged, run `make translate-deploy` so the page shows the new words.
- The server is `translate/worker/index.ts`, a Cloudflare Worker with a D1 database (`translate/migrations/`). It keeps a translator's work and name, and their GitHub name and number or their email address, but not GitHub's token. The emails (`email.ts`) go through Resend, 100 a day at most on its free plan, so the server limits how many are asked for, and Turnstile (`translate/src/human.ts`) checks that a person is asking. **Delete my account** takes it all away. `make translate` runs without it, so doesn't offer signing in; `make translate-server` runs both, and `tools/translate_worker_test.ts` tests it.
- The app runs in a browser there, so `translate/src/native.ts` stands in for Rust. A command it doesn't know answers null: add one there when a screen needs it.
- Its Bibles, books and invented reader are in `translate/public/data/`, made by `tools/translate_data.py` from public-domain modules and the tutorials' demo home.
- Its screens are scenes (`translate/src/screens.ts`), as in `src/scene.ts`. Their `pace` hurries the waits between a scene's steps, as nothing there takes time to load. Add one there when a screen is added to the app; labels it clicks are named in English.
- Mobile is the phone app as an iPhone shows it (`translate/src/phone.ts`). `phoneNative.ts` stands in for its Rust side and plugin, and gives it a store of its own, so what it keeps never mixes with the page's. Its screens (`phoneScreens.ts`) are what the phone has saved, its debug scene words (`TES_SCENE`), then what to press. What only an iPad or Android says is in **All strings**.
- Mobile counts and lists the strings only the phone app has (`src/lang/en/phone*.ts`). Those it shares with the desktop are counted there.
- A guide is split into pieces by `translate/src/guide.ts`. A piece is matched to its English by its place, so a translated guide must have the same headings, paragraphs, list items and table cells in the same order: `tools/translate_test.ts` checks every one.
- A string in `tools/i18n-untranslated.txt` may be missing from a language, and shows in English until someone translates it. The page lists it as still in English.
- `setTagger` in `src/i18n.ts` lets the page mark what `t()` and `pn()` return with invisible characters, to know which string a piece of text is. The apps never set it.

### Faith words

A wrong word for prayer, worship or Scripture matters more than any other mistranslation: it can name another religion's practice (Persian «نماز» is Islamic ritual prayer), another church's (a Mass intention) or nothing to do with faith (a dot, for a prayer point). These words are settled from what churches publish, not from a dictionary or anyone's feel for the language, and the evidence is kept in `tools/faith-words/<lang>.json`.

**What the English means**

| Word | Here it means |
|---|---|
| Quiet time | Daily time alone with God, reading the Bible and praying |
| Devotional | A short daily Christian reading, or a book of them |
| Prayer point | One thing to pray for, on a prayer list |
| Pray through | Pray for each thing on the list in turn |
| Answered | God has answered this prayer |
| Praise, Worship | Kinds of Christian song |
| Be still | Being quiet before God, as in Psalm 46 |
| The blessing closes | The time ends with a blessing, not that the blessing is over |
| Verse | A verse of the Bible, not of a poem or of the Quran |
| Apocrypha | The books Protestants don't count as Scripture, not the Pseudepigrapha |
| Church | One's own fellowship, not the building |

**Settling a word**

1. Look for the word in sources written by Protestant, evangelical or Pentecostal Christians who speak the language, best first:
   - the Bibles they use, for any word in Scripture, a verse's wording and its number (Psalm 46:10 is 46:11 in many)
   - their churches and ministries: the Assemblies of God, Our Daily Bread, Scripture Union, GotQuestions, prayer guides
   - hymnals, Christian publishers, that language's Wikipedia, dictionaries.
2. Note whose usage each source is. The app follows the words Protestant churches use, so where another tradition's word differs, record whose it is, but don't choose it on that alone. A machine-translated site is no evidence.
3. Give it a confidence: `high` is the published Bible itself or two independent Protestant sources, `medium` is one good source or several weaker ones, `low` is thin or divided evidence.
4. Change a word only when the evidence is better than the present word's. A tie, or `low` confidence, keeps the present word unless it misleads.
5. Change it everywhere at once: every string that uses it, inflected, then `docs/<lang>/` and `mobile/docs/<lang>/guide.md`, where a button's name in bold must match the dictionary.
6. Record it in `tools/faith-words/<lang>.json`, words that were kept as well as words that changed.

**An entry**

```json
{
  "topic": "Prayer",
  "term": "دعا",
  "confidence": "high",
  "reason": "The word Persian Bibles and churches use for speaking to God.",
  "avoid": [{ "word": "نماز", "why": "Islamic ritual prayer" }],
  "sources": [{ "who": "whose usage it is", "url": "https://…", "quote": "their words" }],
  "keys": ["Prayer"]
}
```

`keys` (optional) are the English strings whose translation must contain `term` exactly as given. `avoid` (optional) are words that may not appear anywhere in that dictionary, so list only ones that are wrong in every sense. `python3 tools/faithwords.py check`, part of `make check`, enforces both, and that the Quiet time reminders in `src-tauri/src/i18n.rs` say what the dictionary does.

**Judging a proposed correction**

You don't need to speak the language. `python3 tools/faithwords.py show <lang>` prints each word with its sources. Ask for the proposal's sources, and take it if they are better by the rules above: a native speaker's word counts, but one with a published source counts more. A word marked `low` needs the least to change it. Record the new sources with the change.

### The Table of Nations

Genesis 10 — the Table of Nations — names seventy peoples (seventy-two in the Greek and Samaritan
texts), the ancient shorthand for the whole human world, each becoming its own tongue. The writers
who grew up on it — Josephus, Hippolytus, Jerome — matched the names to the peoples and languages
of their day. The app's language list follows that Table wherever it names a language still
spoken, and serves many languages the Table never reached.

- **Shem**: Eber → Hebrew (`he`); Aram, Arphaxad and Asshur → Syriac (`syc`); Sheba, Dedan and
  Joktan's sons → Arabic (`ar`); Elam → Persian (`fa`), as Josephus calls the Elamites Persians.
- **Ham**: Mizraim → Egyptian, whose last stage Coptic survives only in liturgy; Cush → the
  Ethiopian church (Ge'ez, and Amharic `am` today); Canaan → Canaanite, whose closest living
  relative is Hebrew.
- **Japheth**: Javan and his sons → Greek (`el`), and Kittim → Rome in the later reading, so
  Latin (`la`); Togarmah → Armenian (`hy`); Gomer and Ashkenaz → the European traditions (French
  and German); Magog and Meshech → the Scythian and Sarmatian traditions, read later as the
  Slavic peoples; Tiras → Thracian, whose closest living relative is Albanian (`sq`).

Still missing, in rough order of how well the traditions fit: Kurdish (Madai's closest living
relative), Tamazight (Put), Ossetian (the last living Scythian language), Georgian (Tubal, by the
Caucasus reading), Yiddish (Ashkenaz in its medieval sense), Mehri and Soqotri (the living
descendants of Sheba's tongue) and Coptic (Mizraim's last stage).

**Most of the Table's own languages are dead.** Its lines reach the present through replacements
and siblings, never daughters:

| Dead tongue | Table names | What stands in its place |
|---|---|---|
| Akkadian (Babylonian, Assyrian) | Nimrod, Babel, Nineveh, Asshur | replaced by Aramaic; its readers read in Syriac now |
| Sumerian | Shinar | an isolate; no descendant |
| Elamite | Elam | an isolate; the Persians came after it, not from it — Josephus names the people, not the grammar |
| Canaanite, Phoenician, Punic | Canaan, Sidon; the Philistines from Caphtor | Hebrew is a sibling, not a daughter |
| Hittite | Heth | the Anatolian branch died entire |
| Lydian | Lud | likewise |
| Phrygian | Meshech | held out into the Byzantine age, then nothing |
| Sabaean and Old South Arabian | Sheba, Joktan's sons | Mehri and Soqotri are cousins, not daughters |
| Median | Madai | Kurdish is the closest living relative |
| Egyptian | Mizraim, Pathrusim, Naphtuhim | asleep rather than dead: Coptic, its last stage, still prays in Egypt's churches |

Two sleeps rather than dies — Coptic above, and Ge'ez, Cush's church language, whose living
daughter is Amharic. And Scythian (Magog) is not wholly dead either: Ossetian still lives in the
Caucasus, third on the missing list.

**Why it matters: the fullness of nations.** The Table's refrain — *after his tongue, after their
families, in their countries* (Genesis 10:5, 20, 31) — makes a language the mark of a people, and Babel
makes the dividing of the tongues God's own doing (Genesis 11:1–9). Scripture never undoes it. At
Pentecost every tongue hears the works of God as itself (Acts 2:5–11 — Parthians, Medes and
Elamites: the Table's own children, one line just added, one still missing). The gospel runs
toward the "fulness of the Gentiles" (Romans 11:12, 25); ten men of every language take hold of
the promise (Zechariah 8:23); the goal is not one language again but "a great multitude, which no
man could number, of all nations, and kindreds, and people, and tongues" (Revelation 7:9, with
its fourfold echo of Genesis 10 at 5:9) — every tongue confessing (Philippians 2:11), every
tongue purified (Zephaniah 3:9). So the language list is not a count to finish: no tongue is too
small for the throne, and the app assumes a reader in each of them.

`tools/get-resources.py` already knows the Persian, Kurdish and Pashto module codes, so a missing
language above needs interface work only, not library work.

## Natural offline voices

`src-tauri/src/neural.rs` downloads each model as a list of `Part`s: a URL, a SHA-256, a size and
where the file goes. Nothing is unpacked or used until its SHA-256 matches.

- Files come from their original source at a fixed revision: `notmax123/BlueV3-onnx` for
  Hebrew, `MaTsaou/pocket-tts-greek-onnx` for Greek. Hugging Face URLs use
  `/resolve/<commit>/`, never a branch name, and a test enforces it.
- Kokoro is our own copy, on this repository's `voice-models-1` release, of the archive in
  sherpa-onnx's `tts-models` release. They replace that file under the same name, which breaks
  every download that has its old SHA-256. To take a newer one, upload it under a new name, so
  released apps keep working.
- Files no source publishes are on the same release: the int8
  RenikudPlus model (Apache-2.0, quantised from `notmax123/RenikudPlus`) and the eight Greek voice
  states. Their licence and source go in that release's notes.
- To change a model, download the new files, take each one's `shasum -a 256` and size, and update
  its `Part`s. Never point a `Part` at a personal fork.
- Licences and credits for users are in `docs/features.md` › Licence and credits. Keep that row in step with the `Part`s. Makers: Kokoro-82M by hexgrad, packaged by sherpa-onnx; BlueV3 by Maxim Melichov; RenikudPlus by Melichov, Kolani and Alper; the Greek model by Myned AI, ONNX by MaTsaou.

## Writing the docs

Every new or changed feature updates its guide in `docs/` in the same change, which updates the
help too. Keep the guides short:

- Only what someone needs to use the feature: what it does, how to do it, the keys.
- Short sentences in plain words. One idea per sentence or bullet.
- A `##` section per topic: each is a folding section in the help, found by the help's search.
  `###` headings split up anything longer.
- Lists and tables rather than paragraphs; no edge cases, internals or history.
- Developer detail goes here, not in the user guides. The guides don't link here: this page isn't
  in the help, so `make help` stops on a link to it.
- Write for both platforms, and mark what only one has (`<!-- mac -->`, `<!-- windows -->`, under
  [Help](#help)). Name a place in the app plainly ("Settings › Bibles", "the Library") and the help
  links it; use an `app:` link for a step's action ("[Open John 3](app:open/john-3)").
- A new feature gets a step in its Getting started walk-through too.

Run `make help` to check the result.

## Screenshots

`make screenshots` retakes every image in `docs/images/`, in both themes. To retake only some, name
their scenes: `python3 tools/screenshots.py read ask --theme dark`. `-j N` sets how many copies of
the app run side by side (4 by default). It needs Pillow.

- The window is invisible, ignores clicks, stays out of the Dock and never takes the focus, so
  nothing flashes on screen. After `TES_SNAPSHOT_AFTER` seconds the app saves its webview's
  snapshot to the file named in `TES_SNAPSHOT`. The script draws the window's buttons and rounded
  corners back on, and retakes any shot that comes out blank.
- Each scene is in `tools/screenshots/scenes.json`. `src/scene.ts` sets it up, and nothing is
  saved.
- They run on the tutorials' demo home (below), as they go on the website: only the built-in
  modules show, never your own library or e-Sword's, and none of your highlights, bookmarks or
  plans. A scene can name only modules in `src-tauri/modules`.
- The Ask, Worship, Songs for the chapter, Closing verse, Lyrics and Journal shots use fixtures in
  `tools/screenshots/`. No model or service is asked, and your journal stays private. The Lyrics
  shot is a public-domain hymn with the app's icon as its artwork.
- Scenes use public-domain Bibles only. `AGENTS.md` lists the scene fields.
- A scene with `"frames": N` and `"every": seconds` is animated. The app takes N snapshots, each
  once the one before is saved and at least `every` seconds after it (`TES_SNAPSHOT_FRAMES`,
  `TES_SNAPSHOT_EVERY`). They're taken at half size (`TES_SNAPSHOT_WIDTH`), which is quicker. The
  script makes them a looping WebP, each frame shown for as long as it was on screen. The unseen
  window gives about 7 frames a second at most. `"darkOnly": true` shoots a scene in dark only.
- With `"step": seconds` in place of `"every"`, the page's clock stands still and is moved on that
  much before each frame (`src/sceneClock.ts`, `TES_SNAPSHOT_STEP`). The frames are then evenly
  spaced however slowly they're taken. The script makes them a looping MP4 (needs `ffmpeg`, `brew
  install ffmpeg`) and saves the middle frame as a PNG for the guides. The product page plays the
  MP4. The song's picture waits for the first frame; `songVisionDur` sets how many seconds it
  takes.
- A scene with `"windows": true` shows the page as it is on Windows, from a Mac: the window's own
  buttons, Ctrl in shortcuts and Windows' wording (`screenshot.rs` sets the user agent
  `src/keys.ts` reads). Only the page changes; what it calls still runs on macOS.
- A scene with `"tray": true` shows the menu-bar window alone; the main window runs hidden to send
  it what to show. Its `width` saves the image at that many pixels wide instead of 1400, the
  window's natural size.
- `"unread": true` shows today's reading as not yet done, so the menu-bar window shows Start Quiet
  time.
- The website tutorials' pictures are scenes in `tools/screenshots/tutorials/` (one file a
  tutorial; their fixtures are in `tools/screenshots/tut-fixtures/`). `python3 tools/screenshots.py
  --tutorials` takes them all, and naming one takes it alone; `make screenshots` leaves them out.
  - They run on a demo home folder (`HOME` set to `tools/screenshots/out/home`, written by
    `demo_home.py`): its invented highlights, bookmarks, journal and reading plan, and only the
    built-in modules, so nothing of yours shows. Its search index is kept between runs; the first
    run builds it, which takes a few minutes.
  - They're saved to `site/img/tut/<name>.webp` in dark only, at twice the window's width in points
    (2880), whatever the display's scale. A `"crop"` is given at 1400 wide and scaled.
  - A `"card": true` scene (a card on the tutorials' index and the home page) also gets
    `<name>@1x.webp`, cut at the window's own size in points (411 by 257 for a 400 by 250 crop), for
    `srcset`. The card shows it at that size, so it's sharp on a 1x screen too.

## Printing to PDF

The journal's PDF is the main window's page printed to a file with no print panel: WebKit's
`NSPrintOperation` on a Mac, WebView2's `PrintToPdf` on Windows (`pdf.rs`). It prints with no
margins; the page lays out each sheet itself.

- **Pages are made in the app.** WebKit's print cuts every page-height, through lines and pictures,
  and ignores `break-inside` and `break-after: avoid`. CSS columns don't help: they lay out
  differently when printing. So `paginate` in `journalDoc.ts` lays the document out at the text
  width, cuts each page after its last whole line (`findBreak`), and gives each its own `.jpage`
  with a forced break after it, which WebKit keeps.
- **What it keeps together**: `WHOLE` is never split, `WITH_NEXT` never ends a page, `NEED` is the
  room something needs to start on a page, and a paragraph leaves at least two lines either side.
- **Each page is measured as cut** (a cut verse box keeps its padding) and cut again shorter if it's
  too tall. 8 points are spare at the foot: printed lines sit up to 3 points lower than on screen.
- **Margins and footer** are inside each `.jpage`, so the cover's band runs to the paper's edges
  (`--pm`). The paper is the user's (`pdf_paper_size`: A4, or Letter).
- **Faces and colours are fixed** (`--p-*` in `.jdoc`): the reading-font setting changes `--serif`
  and `--display`, and the theme the colours.
- **Checking a change**: print through WebKit, not Chrome, which paginates properly and hides these
  problems. A small Swift program that loads the page in a `WKWebView` and runs the same
  `NSPrintOperation` does it without the app.

## The product page

`site/` is the app's web page, https://two-edged-sword.davies.co.za/: plain HTML, CSS and JavaScript
with no build step. `.github/workflows/pages.yml` publishes it to GitHub Pages on every push to
`main` that changes `site/`. `site/.nojekyll` keeps Pages from running Jekyll over it, and
`site/sitemap.xml` is the sitemap given to Google Search Console.

- Its pictures are WebP copies of the dark screenshots, in `site/img/`. After `make screenshots`,
  `make site` remakes them (it needs `cwebp`, from `brew install webp`).
- `site/tutorials/` has the tutorials: an index and five pages (Reading, Teaching, Digging deeper,
  Devotional, Your library), each following one invented story (the Thursday group at Hillside
  Church, Romans 8, and Anna's question about Colossians 1:14) with a picture for every step. They
  share `landing.css` with the home page, plus `tutorials.css` and `tutorials.js`.
  - A Mac / Windows PC switch at the top swaps every key (`data-win="Ctrl+K"` on a `kbd`) and the
    `.os-pane` blocks, and is remembered per browser.
  - Ask is shown as You ask, It reads and The answer (`.ask`), so it's clear what you type and what
    the assistant does.
  - Their pictures are the tutorial scenes (see Screenshots). A change to a screen a tutorial shows
    should retake its pictures and update its steps in the same change.
  - They give glory to God and speak of Jesus as Lord and Saviour and of the Holy Spirit as
    Comforter, as the story allows; invented names only.
- `img/og.png` is the share card, 1200×630, rendered from `tools/og.html` with headless Chrome by
  `make og`.
- Each zoomable screenshot is a `.tour`. Each `li` step under it carries either a spot to centre on
  (`data-x` and `data-y` in percent of the picture, `data-s` the scale) or a picture to show
  (`data-img`), and `data-caption`, the line under it. `landing.js` plays a tour while it's on
  screen.
- To view the page locally, run `python3 -m http.server 8787` in `site/`, then open
  http://localhost:8787/.
- The fonts are served from `site/fonts/`, so the page paints in them at once: Atkinson Hyperlegible
  Next, and EB Garamond for the Greek. Both are OFL and copied from `node_modules`.
- The website's address is in `src/website.ts` and `src-tauri/src/website.rs`, for Settings, the
  Help menu and the About panel. A test in `website.rs` keeps the two the same.

## Differences from the KJV

The ≠ lists are reviewed one translation at a time. The app ships the ones in
`src-tauri/variances/`. A list in the app's data folder takes the shipped one's place, so a new or
rebuilt list shows at once. To make one for another translation:

```sh
W=~/Library/Application\ Support/Two-edged\ Sword/variances-work
python3 tools/variances/candidates.py esv --books 40-66 --out "$W/esv-nt"                # New Testament
python3 tools/variances/candidates.py esv --books 1-39 --no-shorter --out "$W/esv-ot"    # Old Testament
python3 tools/variances/candidates.py esv --refs tools/variances/disputed-ot.txt --out "$W/esv-disputed"
python3 tools/variances/candidates.py esv --refs tools/variances/disputed-nt.txt --out "$W/esv-disputed-nt"
# review every batch as tools/variances/review.md says, then for each folder:
python3 tools/variances/build.py esv --work "$W/esv-nt"   # check them and merge into the list
```

- `disputed-ot.txt` and `disputed-nt.txt` list often-disputed verses that a word count misses
  (Revelation 22:19, John 7:53–8:11), for `--refs`. Drop any the other batches already hold.
- `build.py` merges verse by verse, so folders and books can be added one at a time.
- `candidates.py` reads each Bible as the app does: your own copy, else the built-in one, else
  e-Sword X's. When it compares, it:
  - ignores note markers;
  - counts "Jehovah" (and "Jah") as the KJV's LORD or GOD;
  - counts Murdock's and Etheridge's Aramaic forms (Aloha, Jeshu, Meshiha, Spirit of Holiness) as
    their English;
  - doesn't call a verse missing when GNB joins it to the one before.
- `--longer` also picks verses much longer than the KJV's (the Septuagint's additions).
- `--brackets` counts bracketed text as left out. Darby brackets doubtful text, but YLT's brackets
  are supplied words.
- `candidates.py` stops if a folder holds reviews that `build.py` hasn't merged yet;
  `--discard-reviews` drops them.

To ship a list, copy `variances-<module>.json` into `src-tauri/variances/`.

## Building modules

The texts listed under Library › Building modules in the user guide are built by scripts in
`tools/`. They're numbered like the KJV, so they compare beside it. Each script writes to the app's
modules folder; then press **Rescan**. "Run first" names the scripts whose output a script reads.

| Script | Builds | Run first | From |
|---|---|---|---|
| `tools/crosswire/build.py` | Syriac Peshitta NT, Murdock, Etheridge, Tyndale, Geneva 1599, Douay-Rheims; Stephanus' TR (1550) and the MKJV 1993 (`mkjv1993.bbli`: CrossWire's 1.4, from the Wayback Machine, as its 2.0 is another work) and the Cherokee New Testament of 1860 (`cherokee.bbli`), not built in | | CrossWire |
| `tools/crosswire/trplus.py` | TR 1550+, Stephanus' TR word by word, not built in | | CrossWire, STEPBible |
| `tools/sefaria/build.py` | Targum, Targum Pseudo-Jonathan, the Babylonian Talmud (Sefaria's merged text, all versions) | | Sefaria |
| `tools/vulgate/build.py` | Clementine Vulgate (1592) | | Clementine Vulgate Project |
| `tools/wlc/build.py` | WLC+: the Hebrew Old Testament word by word; WLC, the same as running Hebrew | | Open Scriptures, STEPBible |
| `tools/ginsburg/build.py` | Ginsburg's Hebrew Bible (1894) | wlc | ahembd/Ginsburg_Hebrew_Bible |
| `tools/ginsburg/plus.py` | Ginsburg+, word by word | ginsburg | WLC+ |
| `tools/mam/build.py` | Miqra according to the Masorah (MAM), the Aleppo Codex's Hebrew | wlc | Hebrew Wikisource, through bdenckla/MAM-basics |
| `tools/mam/plus.py` | MAM+, word by word (Ginsburg+'s method) | mam | WLC+ |
| `tools/beza/build.py` | Beza's Greek New Testament (1598) | | textus-receptus.com; e-Sword's TR+ if you have it |
| `tools/beza/plus.py` | Beza 1598+, word by word | beza | STEPBible |
| `tools/lxx/build.py` | Brenton's Greek Septuagint, with the Apocrypha | | eBible.org |
| `tools/lxx/plus.py` | LXX-Brenton+, word by word | lxx | GLAUx, STEPBible |
| `tools/latin/clementine.py` | Vulg-C+, word by word, with Strong's numbers (needs `pip install stanza==1.14.0`) | vulgate, wlc, lxx/plus.py | Stanza's PROIEL model (CC BY-NC-SA), Whitaker's WORDS, WLC+, Byz+, LXX-Brenton+ |
| `tools/latin/build.py` | Latin+, word by word, with Strong's numbers, in the KJV's numbering (downloads about 1 GB) | vulgate, wlc, lxx/plus.py | e-Sword's Latin Vulgate, Stanza, Whitaker's WORDS, WLC+, Byz+, LXX-Brenton+ |
| `tools/targum/build.py` | Targum+ and Ps-Jon+, word by word | sefaria, wlc | WLC+, Jastrow |
| `tools/syriac/build.py` | Peshitta+, word by word, from the Greek | crosswire | Byz+, STEPBible, Murdock, Etheridge |
| `tools/syriac/sedra.py` | Peshitta SEDRA, word by word | crosswire | ETCBC, SEDRA |
| `tools/rheims/build.py` | The Rheims New Testament (1582), read from the scanned book with macOS's Vision or Windows' OCR | crosswire | Internet Archive (`vulgatenewtestam00lond`, the University of Toronto's copy) |

- Run each with `python3`, on a Mac or on Windows. Downloads are cached in
  `~/Library/Caches/Two-edged Sword/` (on Windows, `%LOCALAPPDATA%\Two-edged Sword\Caches`), and the
  modules written to the app's modules folder, `%APPDATA%\Two-edged Sword\Modules` on Windows.
- On Windows, `pip install truststore` too: the tools then check HTTPS certificates against Windows'
  own store, which fetches a root certificate it hasn't seen yet (archive.org's, on a new PC), where
  Python's own check would fail.
- `tools/rheims` reads the scans with macOS's Vision (`ocr.swift`) or, on Windows, Windows' own OCR
  (`ocr.ps1`, with its own reading settings). The Mac's build is the better: 85% of Challoner's
  words matched against Windows' 82%, with the same verses. A script that reads an e-Sword
  module looks in the modules folder and, on a Mac, e-Sword X's folder; on Windows, put the e-Sword
  X (Mac) version in the modules folder. Without macOS's word list (`/usr/share/dict/words`),
  `tools/sefaria` divides a few run-together words less well and `tools/larkin` has only each
  book's own words to judge its scans' OCR by.
- Every download is also kept in a private archive, `Two-edged Sword Sources` in OneDrive (or the
  folder `$TES_SOURCES` names), at the same path as in the cache, so a source can't be lost to a
  cleared cache or a site gone down (Rheims' first source was, when Bible Support stopped its
  downloads). When a download fails, or no longer matches its pinned sha256, `modules.fetch` takes
  the archived copy; a source that has changed keeps its old copy beside the new one, dated.
  `python3 tools/modules.py archive` keeps whatever is in the cache now. The archive is never
  committed or shared, as some sources may not be passed on.
- `tools/core` also builds into the app the modules from `crosswire`, `vulgate`, `lxx`, `ginsburg`,
  `latin/clementine.py` and `syriac/build.py`, and three of `sefaria`'s Targums, from open versions
  only (see [Writing modules](#writing-modules)).
- Sources on GitHub, Bitbucket and SWORD's svn are pinned to a commit or revision, so a rebuild
  gives the same text. Move a pin only on purpose.

All are public domain or openly licensed, except some Sefaria translations, SEDRA's glosses and
Jastrow, which are non-commercial (fine for personal study).

- LXX-Brenton+'s word forms are GLAUx's, tagged by a model trained partly on non-commercial
  treebanks. GLAUx publishes its results under CC BY-SA 4.0, so LXX-Brenton+ is shared under it
  too.
- Peshitta+'s English and Strong's numbers come from the Greek it's lined up with, so Word Study
  opens the Greek word.
- `beza/build.py` uses e-Sword X's Greek NT TR+, if you have it, to correct the transcription.
  Without it, the transcription is kept as it is.

## Writing modules

Scripts in `tools/` share `tools/modules.py`:

- `LIBRARY`: the app's modules folder, where every script writes.
- `find(name)`: finds an input module in the app's folder, e-Sword X's library or the built-in
  modules, in the order the app reads them. Inside `with shipping():`, it looks in the built-in
  modules only.
- `module(file, title, abbrev, info)`: a writer for any of the six formats. It yields the new
  module's connection, and replaces the old file only when the block finishes.
- `fetch(url, path, sha256=…)`: a cached download. It's retried, checked against its hash when one
  is given, and written whole or not at all.
- `chapter_lengths(name)`: the number of verses in each chapter of a module, found with `find`.
- `hebrew_consonants`, `greek_key`, `similar`: the comparison keys the word-by-word builders use to
  match words.

`tools/books.py` holds the 66 books' names in each source's spelling.

`tools/core/build.py` builds the built-in modules from public-domain and openly licensed sources.
Its docstring lists them and their licences.

- **Ids**: `kjv`, `kjv+`, `strong`, `kjc` and `tsk` are the ids the app looks for first. The others
  mostly take e-Sword's ids (`asv`, `henry`, `wesley`, …). Where e-Sword X has a module the app
  also has, the app reads its own copy, unless the user chooses e-Sword's on the Library screen
  (Settings › `eswordCopies`).
- **Options**: `--only jfb asv` builds just those; `--if-missing` builds only what isn't there.
- **Other tools' Bibles** it builds into the bundle:
  - the Peshitta, Murdock, Etheridge, Tyndale, Geneva 1599 and Douay-Rheims (`tools/crosswire`);
  - the Clementine Vulgate (`tools/vulgate`) and the Greek Brenton (`tools/lxx/build.py`);
  - Ginsburg and Ginsburg+ (`tools/ginsburg`), shared under the GPL as the app is, since a few
    verses come from a GPL-3.0 source;
  - MAM and MAM+ (`tools/mam`), CC BY-SA, credited to Hebrew Wikisource as it asks;
  - WLC and WLC+ (`tools/wlc`);
  - the word-by-word LXX-Brenton+ and Peshitta+ (`tools/lxx/plus.py`, `tools/syriac/build.py`),
    from open sources only;
  - Targum+ and Ps-Jon+ (`tools/targum`), from the built-in Targums. Their Jastrow glosses are
    CC BY-NC, so they're shared under CC BY-NC and left out of a build that's sold, like Vulg-C+;
  - Vulg-C+ (`tools/latin/clementine.py`). Its tagging is Stanza 1.14.0's, trained on the
    non-commercial PROIEL treebank, so it's shared under CC BY-NC-SA and left out of a build
    that's sold. It needs Stanza installed only when it's rebuilt;
  - the Aramaic Targum, Targum Pseudo-Jonathan and its English (`targum_aramaic`,
    `pseudojonathan_aramaic`, `pseudojonathan_english`; `open_targum` in `tools/sefaria`). These
    take named Sefaria versions only (`open_versions`), each checked against the licence Sefaria's
    API gives it. A version that isn't public domain, CC0, CC BY or CC BY-SA stops the build.
    The Aramaic Targum is no longer built: Sefaria removed its public-domain Onkelos in 2026, so
    `tools/core` takes the module we had already made from the `build-sources-1` release.
- Each of these runs inside `shipping()`, so it reads only the built-in modules.
- **The map book**, `maps.refi`, built with `tools/maps/build.py`. Its maps are drawn from
  OpenBible.info's places, NASA and USGS terrain (Mapzen's Terrain Tiles) and Natural Earth's
  coasts, at 3,600 pixels wide. Its first run downloads some thousands of terrain tiles (cached);
  `--only jesus --pictures DIR` draws one map to look at.
- **Books**, all public domain and pinned by sha256:
  - `josephus.refi`, `edersheim.refi`, `pilgrim.refi`, `lawrence.refi` and `bounds.refi` (seven books
    in one), built with `tools/ccel/build.py` from the
    Christian Classics Ethereal Library's ThML editions. Each `scripRef` becomes a `<ref>` the app
    opens, and footnotes are listed under each chapter.
  - `foxe.refi`, built with `tools/gutenberg/build.py` from Project Gutenberg's HTML (Forbush's
    edition). Its Bible references aren't marked, so they aren't linked.
  - `larkin_dispensational_truth.refi`, `larkin_revelation.refi`, `larkin_daniel.refi`,
    `larkin_second_coming.refi`, `larkin_spirit_world.refi` and `larkin_rightly_dividing.refi`, built with
    `tools/larkin/build.py` from the Internet Archive's scans: the OCR's text, and each page with a
    chart as a picture (two-page charts joined, sideways ones turned, other copies used where they
    show more at the binding). Chart pages, chapter starts and turns are listed by hand in `BOOKS`.
    Pictures are drawn on every core and kept in the cache; one is redrawn only when what it's
    drawn from changes. Lines where most words aren't English or used elsewhere in the book are taken
    as garbled OCR and left out. `tools/larkin/fixes/<book>.json` holds a proofreading of the built
    text (paragraphs to drop, misread words put right), each fix checked against other scanned copies'
    OCR before it went in.
- **Covers.** Every module has one: a small copy at the start of its description, which the About
  views float to the top right, and the books also open with it. `tools/covers.py` draws them as new
  bindings, in free fonts from Google Fonts (pinned), from a kit of materials (cloth, linen, buckram,
  leather, paper), stamps (gold, silver, blind, ink), borders, emblems and layouts (classic, a label,
  a band, half-bound, an all-over pattern).
  - Larkin's are drawn from their scans (`COVERS` in `tools/larkin/build.py`); the other books'
    are a `cover` in their builder's `BOOKS`.
  - Every other module's is in `tools/covers_catalog.py`, by file name; related modules are bound
    alike (each original language, the Talmud by its orders, a module and its "w/ glosses" twin).
  - `modules.module()` adds the cover as a module is written, so every builder gets it.
    `python3 tools/covers.py apply <folder>` adds or redraws them in modules already built.
- **Histories.** Every module's description has a short history of the work, a paragraph headed
  **History.** after its first. They are in `tools/history.py`, by file name (a "+" edition shares
  its plain one's, the Talmud's tractates one). `modules.module()` adds it as a module is written;
  `python3 tools/history.py apply <folder>` adds or replaces it in modules already built.
- **A new module** gets both in the same change: its cover in `tools/covers_catalog.py` (or its
  builder's `BOOKS`) and its history in `tools/history.py`. Without them it's built bare.

Nothing from e-Sword X goes into a module that could be shipped: its licence forbids passing its
modules on. These scripts read e-Sword modules, so they build for your own library only:

- `beza/build.py` (TR+, if it's there), and `beza/plus.py` with it;
- `latin/build.py` (Latin+, from e-Sword's `latin.bbli`; its tagger's PROIEL model is CC BY-NC-SA
  too).

These aren't built in either:

- `rheims`, as it is a machine reading of the scans, with misreadings left in;
- `sefaria`'s Targum (English) and Talmud, `targum` and `syriac/sedra.py`, as their sources are
  non-commercial.

`tools/stepbible.py` reads STEPBible's TAGNT: every Greek NT edition's words with Strong's numbers
and grammar, numbered as the KJV. It gives ἐγώ, σύ and εἰμί their forms' numbers (μου G3450), as
Strong's and the KJV+ do. It also loads STEPBible's Greek and Hebrew lexicons, and decodes
Robinson's grammar codes, for the builders that need them.

## Reference book format

A `.refi` is a SQLite file with two tables:

- `Details (Title, Abbreviation, Information, Version)`: one row, Version 4.
- `Reference (Chapter, Content)`: a row per chapter in reading order, with an index on `Chapter`.
  Chapter names must be unique.

Content is HTML: paragraphs, bold and italics, tables, `<ref>Rom 8:28</ref>` for a Bible
reference, and images inline as `data:` URLs.

## The code

| Where | What |
|---|---|
| `src/` | The screens (`Read.tsx`, `Compare.tsx`, `WordStudy.tsx`, `QuietTime.tsx`, `Journal.tsx`…), shared state (`state.tsx`), the Rust calls (`api.ts`), e-Sword markup rendering (`esword.tsx`) |
| `src/dom.ts`, `src/sizes.ts`, `src/readingDay.ts` | HTML escaping, dark mode and text highlights; how every reader on both apps keeps Listen in view (`scrollToThird` for the verse or paragraph, `followWord` for the word in a long one; `frame.js` does the same in an online devotional) and a journal entry's read-aloud blocks (`speechBlocks`); each Bible's chapter sizes (cleared on rescan); the reading day, which turns at 4am |
| `src/ReaderTools.tsx`, `src/ReadingColumn.tsx` | Pieces shared by Read, the book reader, Lyrics, the web devotional and Journal: highlight dots, copy, focus-mode hints and the top bar |
| `src/entries.ts` | Journal entries as both apps make, link, search and keep them: ids and times, a new entry, a link added once, what a search looks through, what's saved ("Untitled" with no title; nothing while empty), and its paragraphs as Listen reads them (`entryParas`) (`tools/entries_test.ts`) |
| `src/searching.ts` | Search as both apps do it: the query and result types, the modes, ranges and scopes offered and their defaults, the words marked in a result, the journal's matches, the paragraph a book's result opens at, totals, and the wording of counts and of lists cut short (`tools/searching_test.ts`) |
| `src/reading.ts`, `src/study.ts`, `src/chime.ts` | The reading fonts and text size limits, and the Bible and place a new reader starts at (`READ_START`), with Listen's speeds and sleep times in `spoken.ts`, why a Bible lacks a chapter in `bible.ts` (`missingWhy`) and how a paragraph run is written in `docref.ts` (`paraName`); which commentaries are cross-references, which maps suit a book, Compare's word differences; Be still's bell. Each the same in both apps |
| `src/marks.ts` | Bookmarks and highlights as both apps keep them: the highlight colours, their order, dots and names, setting several highlights at once, toggling a bookmark by its sync key, which verses a bookmark covers (`tools/marks_test.ts`). Each app keeps its own list where it keeps it |
| `src/passage.ts`, `src/PassageToolbar.tsx` | The actions on verses or a book's paragraphs chosen (highlight, bookmark, note, compare, listen, ask, copy), shared by the desktop and the phone app: their labels, highlight keys, bookmarks, notes and copied text; which journal entries a passage has and which verses or paragraphs have any; where Listen starts and what it announces (`tools/passage_test.ts`). A book chapter's title paragraph is left out by `esword.tsx` `titleSkip`, and plans, Quiet time steps and their names are in `plans.ts`, all for both apps. Each app answers for every action in an `ActionsFor` record, null where it leaves one out; the desktop draws them with `PassageToolbar`. CLAUDE.md › Four places |
| `src/lexicon.ts` | Cached lexicon and concordance lookups for Word Study and the word look-up, and what both apps read the same way: a word's guessed Strong's numbers (the same verse of the KJV+ first), its dictionary entries, a number's related words and its entries in the other lexicons |
| `src/words.ts` | The word look-up and Word Study's wording, limits and rules, the same in both apps (`tools/words_test.ts`, which also tests Compare's rules and `studyModules` in `study.ts`) |
| `src/speech.tsx` | Reading aloud: word highlighting, sleep timer |
| `src/awake.ts`, `keep_awake` in `lib.rs` | Keeping the screen awake (with `caffeinate`) while reading aloud, while songs we put on play in Music (`playingOurs` in `music.ts`, watched from `App.tsx`), or while Read or Compare is in front, or Quiet time is open, and used in the last 10 minutes (closing the window ends it) |
| `src/Ask.tsx`, `src/assistant.ts` | The Ask panels, and which AI tools and models are available |
| `src-tauri/src/library.rs`, `content.rs` | Finding modules and reading text out of them |
| `src-tauri/src/search.rs`, `index.rs` | Search and its index |
| `src-tauri/src/journal.rs` | The journal's monthly Markdown files |
| `src/JournalPrint.tsx`, `src/journalDoc.ts`, `src-tauri/src/pdf.rs` | Printing the journal: the dialog; the document (cover, In your words, the entries) and its pages; printing the page straight to a PDF ([Printing to PDF](#printing-to-pdf)) |
| `src-tauri/src/store.rs` | The JSON files in Application Support |
| `src/sync.ts`, `src/syncHub.ts`, `src-tauri/src/sync.rs`; `mobile/src/phoneSync.ts` | Sync with the phone app. `sync.rs` is a small HTTP server on port 47615 (any free port if taken), announced over Bonjour as `_tes-sync._tcp`, running only while a device is paired or a code is showing, and answering only private, link-local and loopback addresses. Pairing is SPAKE2 with the six-digit code as the password (`/pair/start`, `/pair/finish`; the code lasts 2 minutes, five wrong tries clear it, and closing Settings cancels it), which gives each device a key (`sync-devices.json`); every `/hello` and `/sync` body after that is AES-256-GCM under it, with the device id in the `X-Tes-Device` header and a counter that refuses replays (`sync_crypto.rs`, shared with the phone's `mobile/src-tauri/src/sync.rs`). On rediscovery the phone checks a host with an encrypted `/hello` before sending it anything. Each side turns what it keeps into items (a bookmark, a highlight, a plan's settings, each day ticked); a ledger (`sync-ledger.json`, the phone's `syncLedger`) notes when each changed, and a removal is kept as removed, so the newer of each wins and removals spread. Only a delete made in the app records a removal (`stamp`'s `removed`); an item missing for any other reason is left as it was in the ledger and not sent. Incoming times are clamped to now; the desktop sends `serverNow` for the phone's next `since`. Answers and journal writes run one at a time on one queue; the files are written before the ledger is committed, and a failure answers with an error so the phone retries. `node --experimental-strip-types tools/sync_test.ts` (in `make check`) tests the merging. `sync.ts` has the merging both share; the page answers a request (`sync-request` event, `sync_reply`). Journal entries (`j|id`) go only between sides that set `Payload.journal`, and the prayer list (`pc|`, `pp|`) only between sides that set `Payload.prayer`; the user's devotional websites go as `wd|id` (`webItems`, `webFrom`), and a side that doesn't know them drops them as invalid; one changed on both since the phone's last sync is kept twice (`keepBoth`). Guards, after a hot reload once deleted the whole journal: the desktop's journal counts as loaded only once the folder Settings names is read; an empty journal while the ledger knows more than 10 entries isn't taken for deletions (`journalVanished`; the phone instead forgets its journal ledger and is sent everything again); a sync deletes only entries the phone removed, at most 10 (`MAX_SYNC_DELETES`, both sides); and the desktop copies the journal files to `journal-backups/` in its data folder before a sync writes to them (daily, and always before more than 20 changes; 14 kept). The same guards cover bookmarks, highlights and plans (`sync.ts` `vanished`, `forget`, `refuseMassRemoval`, `SYNC_LIMIT`): a kind empty here but known before is forgotten and sent back by the other side; a sync that would remove more than 10 of one kind (a plan's days count per plan, and go freely with the plan) puts them back, stamped now, so they sync back; the desktop doesn't sync at all if it couldn't read its saved data, and copies its bookmarks, highlights, plans, place and ledger files to `backups/` once a day before a sync. Never test sync against your own running app To test without touching your own data: run the desktop with `HOME` set to an empty folder (and `CARGO_HOME`, `RUSTUP_HOME` set back) and `TES_PAIR_CODE=123456`; a debug phone build pairs with scene `pair=123456`, or `pairat=127.0.0.1:47615:123456` in the Simulator, which doesn't find it over Bonjour |
| `src/music.ts` | One shared poll of what Music is playing, for Quiet time and Lyrics |
| `src-tauri/src/music.rs` | Worship songs played through Music, for Quiet time and for a chapter (`src/ChapterSongs.tsx`) |
| `src/LyricsPage.tsx`, `src/lyrics.ts`, `src/Flames.tsx` | The playing song's words (from LRCLIB), its artwork (from Music, else the iTunes search API) and the flames shown when it has none |
| `tools/bitmap.py`, `src/pictures/*-bitmap.ts` | Turns a public-domain picture into a small, faded grey bitmap in a TypeScript module. `bitmap` in `pictures/kit.ts` shows it in the artwork's colour. Made this way: the lion of Judah (Rosa Bonheur's lion), the lamb (a lamb in the grass, Unsplash), the open Bible (a Bible open on a table, Unsplash), the eagle, the shofar, the crown of thorns, Dürer's praying hands, objects from the Met's open-access photographs (the cup, a lyre, the Crown of the Andes, an alabaster jar, a helmet, a breastplate, a censer, a key, a water jar), Redouté's rose, the temple's furnishings (from old engravings and the Arch of Titus), and the details of Renaissance paintings. `--pad` extends a photo's background outwards, so the faded oval clears the subject. `--channel r` uses one colour channel where grey would lose the subject (the tan shofar on grey-blue). A dark subject (the eagle, the thorns) keeps its pale ground, shown as "photo"; otherwise it would look like a negative on the dark page. Only public-domain or CC0 pictures go in |
| `src/Visions.tsx`, `src/pictures/` | The 125 pictures behind a playing song's words, drawn in the artwork's colours. **Subjects**: `sky`, `land`, `places`, `signs`, `creatures`; for Pentecostal worship `spirit`, `worship`, `throne`, `temple`, `deliverance`, `renewal`; and `paintings` (details of Renaissance paintings). **Drawing**: `pictures/kit.ts` gives layers, tones, glows, drifting specks, photo pictures, and a random number source that screenshot mode seeds. `src/canvasLoop.ts` runs their canvas and the flames'. **Choosing**: each picture has `themes`, the words a song about it would use. A picture whose themes are in the song's title or words is chosen more often (`suits` in Visions.tsx). A theme counts for less the more pictures share it, so common worship words don't crowd the choice. A scene's `song.vision` shows one picture. **Verses**: each picture has a whole `verse`, so it reads right in any Bible. LyricsPage looks them up in the Bible chosen in Settings. Each picture's draw calls `verse(f, box)` (kit.ts) with where the picture says it stands. Visions.tsx draws the verse after both pictures (`spotVerse`, `drawVerse`): for any but an ambient picture it first measures where the picture really is (`measure`: a copy made with the same random seed and placings, drawn small on the page's colour at a few moments ahead, the part that stands out; never the picture itself, whose kept state drawing ahead would upset), and puts the verse under that (or over it, or beside it, clear of the flames) within its placed stretch, fixed there for the picture's while. A picture that fills the page places a stretch for its verse alone, and only when the verse will show (`room.verse`). **Kinds**: a picture's `kind` is `ambient` (light, weather, a bird passing), `scene` (a landscape) or a thing (no kind). A scene or thing shows only with an ambient picture (`goesWith`); an ambient picture's verse gives way to the other's. The viewer (`make visions`) shows the KJV's verses, from `pictures/kjv-verses.ts`, which `tools/visions_verses.py` makes from the bundled KJV (`make visions` runs it) |
| `src/closing.ts` | Quiet time's closing verse, chosen by the assistant |
| `src/WebPage.tsx` | An online devotional framed in the reading column. `open_web` in `lib.rs` opens a site in its own window instead, and `web_frameable` checks (with curl) whether a site the user added can be framed |
| `src/tray.tsx`, `src/TrayWindow.tsx`, `src-tauri/src/tray.rs` | The menu-bar window (the main window sends it what to show) and the daily reminder |
| `src-tauri/src/login_item.rs`, `login_launch.rs` | Open at Login |
| `src-tauri/src/updates.rs`, `src/Update.tsx`, `tools/update_files.py` | Checking GitHub for a new release and installing it; the prompt for it in the main window; the release's signed update files |
| `src-tauri/src/tts.rs` | Speech through AVSpeechSynthesizer (WebKit's speech API hides downloaded voices) |
| `src/Help.tsx`, `src/guides.ts`, `src/Welcome.tsx`, `src-tauri/src/help.rs`, `tools/helpcheck.py` | The help drawer, the guides it shows, the Getting started offer, the Help menu, and the link check |
| `src/helpMd.ts` | The guides' Markdown as HTML (paragraphs, headings, lists, tables, quotes) and their per-platform parts (`forPlatform`), for the desktop's help and the phone's Help screen; each gives its own `inline` for bold, code and links |
| `src/theme.css` | The colours both apps share, light and dark, imported first by `src/styles.css` and `mobile/src/styles.css`; each stylesheet keeps only its own tokens |
| `src/screens.ts` | The screens' labels, icons and order, once, for the sidebar (`Shell.tsx`) and the phone's menu (`mobile/src/Menu.tsx`); each app keeps its own ids |
| `src/idle.ts` | `useIdle`: ten minutes without use, after which neither app keeps the screen awake |
| `src/syncStatus.ts` | Sync's status lines and dot levels, and `WHAT_SYNCS`, the one sentence both apps' Settings use for what syncs |
| `src/ImageViewer.tsx` | A book's or a map's picture full screen, to zoom and pan |
| `src-tauri/src/assistant/` | Running Claude Code, Codex, Antigravity or Copilot for Ask; `mod.rs` holds the streaming they share |
| `src-tauri/src/process.rs` | Running a command with a time limit (Music, the login shell, the assistants' `--version`) |
| `src-tauri/src/study.rs`, `books.rs` | Writing library material out as files for Ask to search |
| `index.html` | The splash screen, painted before React starts |
| `src/scene.ts`, `src-tauri/src/screenshot.rs`, `tools/screenshots.py` | Screenshot mode and the script that drives it |
| `src/plans.ts` `PlanStep`, `src/QuietSteps.tsx`; `mobile/src/QuietSteps.tsx`, `mobile/src/QuietSession.tsx` | Quiet time's steps: any of prayer, worship, reading (all of the day, or one part by position), devotional, closing verse, favourite passage and Be still, in any order, kept in `Plan.steps` and synced with the plan. `planSteps` makes the order a plan from before steps had from its settings; `withSteps` saves steps and keeps those settings matching for an older app. The desktop's `quietSteps` turns them into the session's parts; parts of the day no Reading step has come after the last one, and without any Reading step the day's reading comes last. The phone runs them itself (`QuietSession.tsx`: a bar under the screens, `player`'s `next` to go on after a reading), playing worship and showing the closing verse as the computer chose them for the day: the computer saves each pick as a `ws|<plan id>|<step id>` sync item (`src/sync.ts` `DayPicks`, songs or `closing`; only the computer writes them), and the phone keeps them in `mobile/src/worshipStore.ts`. `mobile/src/WorshipPage.tsx` plays the songs through the `tes-native` plugin: on iOS `ios/Sources/Worship.swift` (MPMusicPlayerController, the library or the store by its iTunes id); on Android `android/src/main/java/Worship.kt` (Apple Music's media session, reached with notification access, `playFromMediaId` one song at a time). Words and pictures use the desktop's `lyrics.ts`, `Visions.tsx` and `Flames.tsx` |
| `mobile/src/WebPage.tsx`, `mobile/src/webStore.ts` | Online devotionals on the phone, framed as on the desktop: the phone's window is made in `lib.rs` `setup` so `frame.js` (the desktop's) runs in every frame, and the CSP allows `frame-src https:`. `web_frameable` (ureq) checks a site the user adds; one that can't be framed opens in the tes-native plugin's full-screen `open_web` view, with `dark_page.js` when inverted. The invert and text size are the phone's own; the sites sync |
| `src/prayer.ts`, `src/PrayerBoard.tsx`, `src/prayer.css`, `src/PrayerScreen.tsx`; `mobile/src/PrayerScreen.tsx`, `mobile/src/prayerStore.ts` | The prayer list. `prayer.ts` has its shape (categories and points, each with an `order` number, so moving one changes only it) and every change made to it; the desktop keeps it in `prayer.json` (`useStored`), the phone in `localStorage`. `PrayerBoard.tsx` is the board both apps draw (cards dealt into one to three columns by width; pointer drag with a press-and-hold on touch and the touch events followed once dragging; arrow keys on the grips), Answered, and Pray through (a swipe or the arrow keys step through; a point's verses in full, read by the host's `chapter` from the Bible being read, at most 12 verses each). Quiet time shows it as a Prayer step wherever the plan's steps put it (`PlanStep` kind `prayer`; `QuietTime.tsx` on the desktop, `mobile/src/QuietSession.tsx` on the phone). A point is deleted only after its bin's question is answered in its place (`ConfirmRow`); the point editor keeps itself open while its own buttons are pressed, as WebKit doesn't focus a clicked button. It syncs as `pc|id` and `pp|id` items, only between sides that set `Payload.prayer` (as with the journal); a category's folding isn't synced. Its scenes take `prayerFile` (`tools/screenshots/prayer.json`) |
| `src/variances.tsx`, `src/KjvHistory.tsx`, `src/kjvSources.ts` | The ≠ marks and their popup, and the KJV History page; its content (every source and Bible, how they descend, which the library has) is in `kjvSources.ts`, shared with the phone's `mobile/src/KjvHistory.tsx` (a list on phones and upright tablets, the desktop's tree on a tablet in landscape) |
| `tools/variances/` | Building each translation's differences from the KJV |
| `tools/sefaria/`, `tools/vulgate/`, `tools/crosswire/` and the rest | Building modules from free sources ([Building modules](#building-modules)) |
| `tools/make_icons.py` | The icon artwork |

- Every source file starts with the copyright notice from the About box and
  `SPDX-License-Identifier: GPL-3.0-or-later`; add both to a new file.
- Formatting rules are in `src-tauri/rustfmt.toml` and `.prettierrc.json` (140 columns). Lint rules
  are clippy's defaults and `eslint.config.js`. Run `make lint` before committing.
- Design decisions and known bugs are logged in `_sift/`; `python3 _sift/bin/sift.py decisions`
  lists the decisions.

## The phone app

`mobile/` is Two-edged Sword for iPhone, iPad and Android: Tauri 2, React and Vite. Its guide for users is `mobile/docs/guide.md`, shown in ☰ › Help.

**What it shares with the desktop**

- Rust: `mobile/src-tauri/src/lib.rs` includes the desktop's `library.rs`, `content.rs`, `search.rs` and `index.rs` with `#[path]`; `store.rs` there gives them the phone's folders.
- TypeScript: it imports `bible.ts`, `esword.tsx`, `lexicon.ts`, `plans.ts`, `spoken.ts`, `refs.ts`, `dom.ts`, `sync.ts`, `wordAt.ts`, `passage.ts`, `marks.ts`, `entries.ts`, `reading.ts`, `study.ts`, `chime.ts`, `md.ts`, `kjvSources.ts` (KJV History's content), `prayer.ts` and `PrayerBoard.tsx` (the prayer list) and `icons.tsx` (the menu's logo and icons) from `src/`. `vite.config.ts` (`desktopShims`) swaps what those import from the desktop's `api` and `MapPlaces` for `mobile/src/shims`.
- `mobile/src/platform.ts` is the one place that asks what the device is: `ANDROID`, `IOS`, `IPAD`, `PHONE`, `TABLET`, `useWide` (a tablet held sideways), `deviceWord` ("phone" or "tablet", for sentences) and `deviceName`. Screens use these rather than testing the user agent or the screen themselves.
- Its Rust is formatted with the desktop's `rustfmt.toml` (copied into `mobile/src-tauri` and the plugin): formatting with the default width rewraps the shared desktop files.

**The native plugin** (`mobile/plugins/tes-native`; Swift for iOS, Kotlin for Android): rotation (only the image viewer turns on iPhone), reading aloud and the word speaker, haptics, the lock screen's controls, Android's bundled modules (copied out of the APK, which SQLite can't open), Add from Files and opened files, finding the computer for sync over Bonjour, and the opening screen: a copy of the launch screen kept over the web view until the page's own has drawn (`splash_drawn`), so nothing blank shows between them. The logo and Hebrews 4:12 on all three are one image, `tools/make_splash_logo.py`'s, drawn as the desktop's splash has them.

**Commands** (run from `mobile/`; `make help` lists them all)

| Command | What it does |
|---|---|
| `make ios-sim [SIM="iPad Pro 11-inch (M5)"] [SCENE=…]` | Build for the Simulator, install and launch |
| `make ios-phone TEAM=<team id> DEVICE=<udid>` | A release build on an iPhone or iPad (free personal team; the team id is kept out of the repo) |
| `make ios-register DEVICE=<udid> TEAM=<team id>` | Add a new iPhone or iPad to the team's profile |
| `make android-phone DEVICE=<serial>` | A release build signed with this Mac's debug key, over USB |
| `make ios-testflight` | An App Store build, uploaded to TestFlight (see Releasing the phone app) |
| `make android-release` | The website's APK, `target/Two-edged-Sword.apk`, signed with the release key |
| `make android-publish` | Puts that APK on the GitHub release `android`, which the website links to |
| `make modules-release`, `modules-publish`, `modules-manifest` | The downloads: the GitHub release `modules` (`tools/modules_release.py`) |
| `make icons` | The app icons |

**Releasing the phone app**

The phone app's version is the desktop's: `mobile/src-tauri/tauri.conf.json` reads it from the root `package.json`, so build after a desktop release to match it. It ships two ways, each from `mobile/`:

- **iPhone and iPad, through TestFlight.** `make ios-testflight` builds for App Store Connect and uploads with an App Store Connect API key: the `.p8` in `~/.appstoreconnect/private_keys/`, its key and issuer ids in the keychain items `asc-key-id` and `asc-issuer-id`, and the team id in `tes-apple-team-id`. Each upload's build number is the date and time. Xcode's export fails with Homebrew's rsync, so the target puts `/usr/bin` first. In App Store Connect › TestFlight, add the build to the external group "Public" and submit it for beta review (about a day); the group's public link is the one on the website and in the README. Every new build of an approved version goes to the group without another full review.
- **Android, from the website.** `make android-release` builds the APK and signs it with the release keystore, `~/.tauri/tes-android-release.jks` (alias `tes`, password in the keychain item `tes-android-keystore`); `make android-publish` uploads it to the `android` release, marked never-latest so the desktop's download links aren't moved. Play Protect blocks it unless paused first (the website's steps say how). An update signed with any other key won't install over it, so never lose the keystore. A test build from `make android-phone` is signed with the debug key and has to be uninstalled before the release installs.

**Keys to keep.** Losing this Mac shouldn't lose a release key. Keepr backs up `~/.tauri` hourly (the Android keystore, the updater key, and `apple/`: the Developer ID certificate as a `.p12` and the App Store Connect `.p8`, which Apple won't let you download again); the passwords (keystore, `.p12`, the notarytool app-specific password) are in the password manager. On a new Mac: open the `.p12` into the login keychain, copy the `.p8` back to `~/.appstoreconnect/private_keys/`, recreate the keychain items above with `security add-generic-password -a "$USER" -s <name> -w <value>`, and the notarytool profile with `xcrun notarytool store-credentials apple-notary --apple-id <Apple ID> --team-id <team id>`.

**Debug scenes**: a debug build reads `TES_SCENE` (from `SIMCTL_CHILD_TES_SCENE` in the Simulator), comma-separated: `study`, `goto`, `word`, `compare`, `wide`, `library`, `about`, `more`, `page=settings`, `at=john 3:16`, `hlopen`, `pair=…` and more (the list is at `scene` in `lib.rs`, and each screen's own `sc.includes(...)`). The app's `log` command writes to `debug.log` in its data folder in a debug build, readable from the Simulator's container.

**Things learnt the hard way**

- The plugin's commands go through Rust (`plugins/tes-native/src/lib.rs`), which re-serialises their arguments: a field the page sends but `lib.rs` doesn't declare (as `lang` on a spoken item once was) is dropped silently before Swift or Kotlin sees it. A new command goes in `lib.rs` (and its `generate_handler!`), `build.rs` and `permissions/default.toml`.
- Listen gives each spoken item a `lang` ("he", "el", "la"; `player.ts` `langOf`, from `src/spoken.ts` `scriptOf` and `isLatin`): iOS and Android pick that language's voice per item (Latin an Italian one; Syriac is turned into Hebrew letters by `speakable`). Android's engine takes its voice as each item is queued. `voice_for` asks whether there's one, for the once-only message (`App.tsx` `noVoice`); Android's Google voices list some as `notInstalled`, which `download` reports.
- iOS keeps `Documents/Inbox` to itself: an app may only read and delete there. What's picked or opened goes to `tmp/<…>-Inbox`, which `import_waiting` checks.
- A file being copied into the Inbox can be seen half-written: copy out of sight, then move it in.
- The Simulator can't find the desktop over Bonjour (`PolicyDenied`; it borrows the Mac's permission): pair with `pairat=`.
- The desktop app needs macOS's Local Network permission for its Bonjour announcement to leave the Mac; incoming connections work without it.
- Android may resolve the computer to only an IPv6 link-local address, which can't be connected to: the computer puts its IPv4 address in its announcement (`ip=`).
- Android's number keypad types a comma for a dot in some regions.
- Android sends a click when a tap stops a scroll: the reader ignores taps just after or during scrolling.

## Licensed Bibles

The NIV, ESV and other copyrighted modules are licensed for personal use. They are never copied
into this repo (`.gitignore` excludes module files), and the app only reads them where e-Sword
keeps them. Screenshots show public-domain text only.
