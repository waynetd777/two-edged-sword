# Two-edged Sword

A Bible study app for macOS, Windows, iPhone, iPad and Android, for reading Bibles, commentaries, dictionaries and books
beside your own notes. It comes with a library of Bibles, commentaries, dictionaries and books, so it works with nothing else installed
([what's included](#whats-included)), and also reads modules in e-Sword X's formats: your own, and on a Mac
e-Sword X's library if you have it. It never changes them: your journal, highlights and plans are kept separately.

See it on the [Two-edged Sword website](https://two-edged-sword.davies.co.za/), and learn it step by step with its
[tutorials](https://two-edged-sword.davies.co.za/tutorials/).

**Contents:** [Download](#download) · [What it does](#what-it-does) · [What's included](#whats-included) · [Free resources for your library](#free-resources-for-your-library) · [Getting resources automatically](#getting-resources-automatically) · [Natural voices](#natural-voices) · [Documentation](#documentation) · [Help translate it](#help-translate-it) · [Build it yourself](#build-it-yourself) · [Thanks](#thanks) · [Licence](#licence)

<a href="docs/images/index.md#the-readme"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/read-dark.png"><img alt="Reading 1 John 1 with the study pane open on the commentaries" src="docs/images/read-light.png"></picture></a>

## Download

### Mac

For a Mac with Apple silicon (M1 or later) and macOS 13 or later.

1. Download [Two-edged-Sword.dmg](https://github.com/waynetd777/two-edged-sword/releases/latest/download/Two-edged-Sword.dmg) from the [latest release](https://github.com/waynetd777/two-edged-sword/releases/latest).
2. Open it and drag **Two-edged Sword** onto **Applications**.
3. Open Two-edged Sword from Applications. It's notarised by Apple, so it opens like any other Mac app.

The first time you use some features, macOS asks for permission: see [First run](docs/features.md#first-run).

### Windows

For Windows 10 or 11, 64-bit.

1. Download [Two-edged-Sword_x64-setup.exe](https://github.com/waynetd777/two-edged-sword/releases/latest/download/Two-edged-Sword_x64-setup.exe) from the [latest release](https://github.com/waynetd777/two-edged-sword/releases/latest).
2. Run it. It installs for you alone, with no administrator password.
3. If Windows says it protected your PC, click **More info**, then **Run anyway**: the app isn't code-signed.
4. Open Two-edged Sword from the Start menu.

A few things differ on Windows: see [On Windows](docs/features.md#on-windows).

The app checks for updates once a day and offers to install them. **Check for Updates…** checks now: at the foot of Settings, and in the app menu on a Mac or the notification-area menu on Windows.

### iPhone and iPad

For iOS or iPadOS 16 or later. Install Apple's free [TestFlight](https://apps.apple.com/app/testflight/id899247664) app, then open [the Two-edged Sword TestFlight link](https://testflight.apple.com/join/t4ZHhV5Y) on your iPhone or iPad and tap **Accept** and **Install**.

### Android

For Android 9 or later. Google Play Protect blocks apps that aren't from the Play Store, so first pause it: in the Play Store, tap your profile picture › the settings cog › **Play Protect** › **Pause**. Then, on your phone or tablet, download [Two-edged-Sword.apk](https://github.com/waynetd777/two-edged-sword/releases/download/android/Two-edged-Sword.apk) and open it. Android asks once to allow installing apps from your browser; allow it, then tap **Install**. Turn Play Protect back on afterwards: it checks the app and leaves it be. For a new version, do the same again: it installs over the old one.

## What it does

- **Read** a chapter beside every commentary on the verse, cross-references, dictionaries and
  your notes. Click any word for its Greek or Hebrew.
- **On your phone and tablet, too**: iPhone, iPad and Android, with the same Bibles and books, synced with the computer
  over your home network. → [Download](#download)
- **Highlight** in eight colours, each standing for a theme you name.
- **Books and devotionals** from your library: highlight, bookmark, note, listen to or ask about any paragraph, as you would a verse.
- **Listen** to anything read aloud, each word highlighted as it's spoken.
- **Differences from the KJV**: a mark wherever a translation differs in meaning from the KJV, with the reason.
- **Greek, Hebrew, Latin and Syriac** word by word, each word over its English and Strong's number.
- **Ask** questions about what you're reading, answered from your own library.
- **Compare** translations side by side, **Search** the whole library, and **Word Study** a Greek
  or Hebrew word.
- **Journal** entries linked to their verses, saved as Markdown files, so a notes app that works with Markdown, such as [Brainstead](https://brainstead.davies.co.za/), can open them too.
- **Quiet time** plans, with worship songs chosen for the day and a daily reminder. Songs can be chosen for any chapter too.
- **Fifty-six interface languages**, from English to 简体中文, العربية and עברית (right to left); book names and
  section headings follow the language you choose, and changing language opens that language's most-used Bible.
  Most haven't yet been checked by a speaker: if you speak one, [please help](docs/features.md#help-check-a-translation).
- **Build more modules** from free sources, such as the Targums, the Talmud and Beza's Greek New Testament.
- **KJV History**: the manuscripts and editions behind the KJV, and which of them you have.

<table>
  <tr>
    <td align="center"><a href="docs/reading.md#books-and-devotionals"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/books-dark.png"><img alt="Foxe's Book of Martyrs with a paragraph selected and highlighted" src="docs/images/books-light.png"></picture></a><br><sub><a href="docs/reading.md#books-and-devotionals">Books and devotionals</a></sub></td>
    <td align="center"><a href="docs/reading.md#listen"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/listen-dark.png"><img alt="Listening to 1 John 1, the word being spoken highlighted" src="docs/images/listen-light.png"></picture></a><br><sub><a href="docs/reading.md#listen">Listen, word by word</a></sub></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/manuscripts.md#differences-from-the-kjv"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/differences-dark.png"><img alt="Colossians 1:14 in the ASV, marked as not having “through his blood”, with the reason" src="docs/images/differences-light.png"></picture></a><br><sub><a href="docs/manuscripts.md#differences-from-the-kjv">Differences from the KJV</a></sub></td>
    <td align="center"><a href="docs/manuscripts.md#greek-and-hebrew"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/interlinear-dark.png"><img alt="Luke 17 in the Greek Textus Receptus, word by word, with Scrivener's readings" src="docs/images/interlinear-light.png"></picture></a><br><sub><a href="docs/manuscripts.md#greek-and-hebrew">Greek word by word</a></sub></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/ask.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/ask-dark.png"><img alt="Ask comparing the commentators on Romans 8:28" src="docs/images/ask-light.png"></picture></a><br><sub><a href="docs/ask.md">Ask compares the commentators</a></sub></td>
    <td align="center"><a href="docs/study.md#compare"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/compare-dark.png"><img alt="KJV+, ASV and YLT compared, differences highlighted" src="docs/images/compare-light.png"></picture></a><br><sub><a href="docs/study.md#compare">Compare translations</a></sub></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/study.md#search"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/search-dark.png"><img alt="Searching the KJV for “tithe”, with the verse in context" src="docs/images/search-light.png"></picture></a><br><sub><a href="docs/study.md#search">Search the whole library</a></sub></td>
    <td align="center"><a href="docs/study.md#word-study"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/word-study-dark.png"><img alt="Word Study for G26, agapē" src="docs/images/word-study-light.png"></picture></a><br><sub><a href="docs/study.md#word-study">Word Study</a></sub></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/journal.md"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/journal-dark.png"><img alt="A journal entry with its verse references as links" src="docs/images/journal-light.png"></picture></a><br><sub><a href="docs/journal.md">Journal, linked to verses</a></sub></td>
    <td align="center"><a href="docs/quiet-time.md#plans"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/quiet-time-dark.png"><img alt="Quiet time with today's readings" src="docs/images/quiet-time-light.png"></picture></a><br><sub><a href="docs/quiet-time.md#plans">Quiet time plans</a></sub></td>
  </tr>
  <tr>
    <td align="center"><a href="docs/quiet-time.md#worship-music"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/worship-dark.png"><img alt="The Worship part of Quiet time: why each song suits the day's reading" src="docs/images/worship-light.png"></picture></a><br><sub><a href="docs/quiet-time.md#worship-music">Worship songs for the day</a></sub></td>
    <td align="center"><a href="docs/manuscripts.md#kjv-history"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/kjv-history-dark.png"><img alt="The KJV's family tree, and which sources are in the library" src="docs/images/kjv-history-light.png"></picture></a><br><sub><a href="docs/manuscripts.md#kjv-history">KJV History</a></sub></td>
  </tr>
</table>

## What's included

The app comes with these modules. The [Library guide](docs/library.md#built-in-modules) lists each with its source and
licence.

| Kind | Modules |
|---|---|
| English Bibles | KJV, Berean Standard Bible, ASV, World English Bible, Young's Literal, Darby, Webster, Revised Version, Weymouth NT, Tyndale, Geneva 1599, Douay-Rheims, Brenton's Septuagint, Murdock's and Etheridge's Peshitta, Targum Pseudo-Jonathan |
| With Strong's numbers | KJV+, BSB+, Webster+ |
| Hebrew, Greek, Latin, Syriac and Aramaic | WLC, Ginsburg and MAM (the Aleppo Codex) (Hebrew), Byzantine NT and Brenton's Septuagint (Greek), Clementine Vulgate (Latin), Peshitta (Syriac), the Targum and Pseudo-Jonathan (Aramaic); most also word by word with English |
| Dictionaries and lexicons | Strong's Hebrew and Greek, Brown-Driver-Briggs, Abbott-Smith, King James Concordance, Easton's, Smith's, Nave's, the ISBE, Torrey's, Hitchcock's, Webster's 1828, Bible places |
| Commentaries | Matthew Henry, Jamieson-Fausset-Brown, Adam Clarke, Barnes, Wesley, Scofield, Keil & Delitzsch, Spurgeon's Treasury of David |
| Cross-references | Treasury of Scripture Knowledge, OpenBible.info |
| Books | Josephus, Edersheim's Life and Times of Jesus the Messiah, Fox's Book of Martyrs, The Pilgrim's Progress, Brother Lawrence, E. M. Bounds on prayer, Sheldon's In His Steps, Strong's Systematic Theology, Larkin's Dispensational Truth, The Book of Revelation, The Book of Daniel, The Second Coming of Christ, The Spirit World and Rightly Dividing the Word (with their charts) |
| Devotionals | Spurgeon's Morning and Evening, Daily Light |
| Maps | Bible Maps: fifteen maps drawn for the app |

## Free resources for your library

The app reads e-Sword X's Mac formats (`.bbli`, `.cmti`, `.dcti`, `.lexi`, `.refi`, `.devi`): copy a file
into your modules folder and press **Rescan**. Free sources:

| Source | What's there |
|---|---|
| [e-Sword X](https://www.e-sword.net/)'s Download window (Mac) | Thousands of free Bibles, commentaries, dictionaries, books and devotionals; the app reads e-Sword X's library directly |
| [Bible Support](https://www.biblesupport.com) (free sign-in) | The largest store of e-Sword X modules: Bibles in dozens of languages, commentaries, dictionaries, atlases and maps |
| [eBible.org](https://www.ebible.org) | Bibles in over 2,000 languages, nearly all free; most offer an e-Sword download |
| [NET Bible](https://bible.org/netbible) | The NET Bible with its 60,000 notes, free in e-Sword format |
| [CCEL](https://www.ccel.org) | Public-domain classics — the church fathers, Calvin, Owen, commentaries — as plain text to convert to `.refi` |
| [CrossWire](https://www.crosswire.org) and [SWORD.info](https://www.sword.info) | Free SWORD modules; not read directly — the source's scripts build some of them (see [Building modules](docs/library.md#building-modules)) |
| [OpenBible.info](https://openbible.info) | Free Bible places and map data (CC BY) — what the built-in maps are drawn from |

- Get the Mac format even on Windows: e-Sword for Windows encrypts its modules, and the app can't read them
  ([Formats](docs/library.md#formats)).
- [Free modules worth having](docs/library.md#free-modules-worth-having) picks a few favourites;
  [eStudySource](https://estudysource.com/) sells licensed modern ones.

## Getting resources automatically

`tools/get-resources.py` knows the free sources above and works with switches for language, kind and name:

```
python3 tools/get-resources.py --list --lang es --type bible   # Spanish Bibles on eBible.org
python3 tools/get-resources.py --list --lang zh-Hans           # Chinese, every kind
python3 tools/get-resources.py --module web --install          # download and install into your Modules folder
python3 tools/get-resources.py --type commentary               # where the Spanish commentaries live
```

`--lang` takes interface codes (`en`, `es`, `zh-Hans`, `pt-BR`, `ar`…; repeatable or comma-separated),
`--type` one of `bible commentary dictionary book devotional map all`, `--module` a name to match,
`--dest` another folder, `--yes` to skip the prompt. Bibles are listed live from eBible.org's catalog
(hundreds of languages); anything published in e-Sword X's format installs by copying it in — checked
against its size, never over an existing file — and the rest are pointed at the store that has their
e-Sword X form (Bible Support, e-Sword X's Download window, CCEL, CrossWire). Press **Rescan** in the
app's Library afterwards.

## Natural voices

Three voice packs let the app [read aloud](docs/reading.md#natural-voices-without-the-internet) in
natural voices that run on the computer itself, with nothing sent to the internet. Settings ›
Listening downloads each; the computer's own voices need no download.

| Voice | Size | Where it comes from |
|---|---|---|
| **Kokoro** — English, Chinese, Spanish, French, Italian, Japanese, Portuguese and Hindi | 132 MB | A copy of [sherpa-onnx's archive](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models), on the app's [`voice-models-1` release](https://github.com/waynetd777/two-edged-sword/releases/tag/voice-models-1) |
| **Hebrew (BlueTTS)** — fifteen voices, reading the unpointed text | 521 MB | Hugging Face [`notmax123/BlueV3-onnx`](https://huggingface.co/notmax123/BlueV3-onnx) at a fixed commit, with the Renikud model from the app's [`voice-models-1` release](https://github.com/waynetd777/two-edged-sword/releases/tag/voice-models-1) |
| **Greek (Pocket)** — eight voices, polytonic and monotonic | 465 MB | Hugging Face [`MaTsaou/pocket-tts-greek-onnx`](https://huggingface.co/MaTsaou/pocket-tts-greek-onnx) at a fixed commit, with the eight voice states from the same release |

Every file is pinned by SHA-256 and checked before it is used; [Development › Natural offline
voices](docs/development.md#natural-offline-voices) lists each source, revision and licence. Each
pack installs once into the app's `neural` folder — `%APPDATA%\com.wayned.two-edged-sword\neural`
on Windows, `~/Library/Application Support/com.wayned.two-edged-sword/neural` on a Mac — and works
offline afterwards. `tools/get-models.py` fetches them from the command line instead, reading the same
pinned list the app uses and resuming an interrupted download where it stopped:

```
python3 tools/get-models.py --list          # the three packs, their sizes and where they go
python3 tools/get-models.py --all           # or --model hebrew for one of them
```

Everything else needs no download: song words come from [LRCLIB](https://lrclib.net) as a song
plays, updates from the app's own [latest release](https://github.com/waynetd777/two-edged-sword/releases/latest),
and the [assistant](docs/ask.md) works through a Claude Code, Codex, Antigravity or GitHub Copilot
already on the computer.

## Documentation

The same guides are in the app, under Help (⌘?).

- [Getting started](docs/getting-started.md): step-by-step walk-throughs of everything the app does
- [Tutorials](https://two-edged-sword.davies.co.za/tutorials/), on the website: five, each following one real task, from
  reading John's Gospel to leading a study on Romans 8
- [Features](docs/features.md): getting around and Settings, then [Reading](docs/reading.md),
  [Study](docs/study.md), [Translations and manuscripts](docs/manuscripts.md),
  [Journal](docs/journal.md) and [Quiet time](docs/quiet-time.md)
- [Ask](docs/ask.md): the AI assistant and what it sends
- [Library](docs/library.md): your modules, adding and building more, and free ones worth having
- [Development](docs/development.md): building, signing, where data lives, and the code

## Help translate it

The app speaks 55 languages besides English, but most of the translations haven't yet been read through by someone who
speaks the language. If you speak one, please help: the [translation page](https://translate.two-edged-sword.workers.dev) shows the
app in English and in your language side by side, and you check or change the words in your web browser. There's nothing
to install, and you don't need to know GitHub.

Your work is credited to you by name in the release notes when Two-edged Sword is released with your changes.

## Build it yourself

Needs macOS 13 or later, the Xcode Command Line Tools, Rust and Node. The built-in modules
are downloaded and built on the first `make dev` or `make app` (`make core`). Ask also needs Claude Code, Codex, Antigravity or GitHub Copilot.

```sh
npm install
make dev                                  # the app with hot reload
cp signing.local.example signing.local    # then name your signing certificate in it
make install-app                          # build it and put it in /Applications
```

On Windows (10 or 11) it needs Rust, Node, Python and Visual Studio Build Tools with the C++
workload: `npx tauri build --debug --no-bundle` builds the app and `npx tauri build` the installer
(see [Development](docs/development.md#commands)).

If you have e-Sword X and no signing certificate, macOS asks again for access to its data after every build
([Signing and Full Disk Access](docs/development.md#signing-notarising-and-full-disk-access)).

Licensed Bibles are read where e-Sword keeps them and never copied into this repo.

## Thanks

To Rick Meyers, whose free e-Sword has put God's word into the hands of millions since 2000. This
app reads e-Sword X's formats and library, and owes that to his work
([e-sword.net](https://www.e-sword.net)).

To Tony Liu ([feitonyliu](https://github.com/feitonyliu)), who translated the app into 55 languages
and gave it natural offline voices in ten languages.

## Licence

Two-edged Sword is free software under the [GNU General Public License](LICENSE), version 3 or
later: you may use, share and change it, and anything you pass on must stay free under the same
licence. The Bible texts and books it reads keep their own terms. The built-in modules are public
domain or openly licensed ([Library](docs/library.md#built-in-modules)); the terms of the rest are in
[Licence and credits](docs/features.md#licence-and-credits).

Three built-in modules are for non-commercial use only. Vulg-C+ (`src-tauri/modules/clementine+.bbli`),
whose word-by-word tagging comes from a model trained on the PROIEL treebank, is shared under
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Targum+ and Ps-Jon+
(`targum_aramaic+.bbli` and `pseudojonathan_aramaic+.bbli`), whose English partly comes from a digitisation of Jastrow's
dictionary, are shared under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). If you sell the app or a
build of it, leave those three out (`tools/core/build.py` builds them as `clementine+`, `targum_aramaic+` and
`pseudojonathan_aramaic+`).
