# Features

A Bible study app for macOS and Windows, for reading Bibles, commentaries, dictionaries and books
beside your own notes. It comes with a library of Bibles, commentaries, dictionaries and books, so it works with nothing else installed: the
[Library guide](library.md#built-in-modules) lists them. It also reads modules in e-Sword X's formats: ones you add
yourself, and on a Mac e-Sword X's library if you have it. It never changes them: your journal, highlights and plans
are kept separately.

<!-- github -->
**Contents:** [First run](#first-run) · [Updates](#updates) · [On Windows](#on-windows) · [Getting around](#getting-around) · [Settings](#settings) · [Licence and credits](#licence-and-credits)
<!-- /github -->

| Page | What's in it |
|---|---|
| [Getting started](getting-started.md) | Step-by-step walk-throughs of everything the app does |
| [Tutorials](https://two-edged-sword.davies.co.za/tutorials/) | On the website: five tutorials, each one real task with a picture for every step |
| [Reading](reading.md) | Read with the study pane, books and devotionals, Listen, songs for the chapter |
| [Study](study.md) | Compare translations, Search, Word Study |
| [Translations and manuscripts](manuscripts.md) | Differences from the KJV, Greek and Hebrew, KJV History, the Targums and Talmud |
| [Journal](journal.md) | Entries linked to verses, kept in step with Markdown notes apps such as [Brainstead](https://brainstead.davies.co.za/), and printed as a PDF |
| [Quiet time](quiet-time.md) | Reading plans, worship music, the reminder, the menu bar |
| [Prayer](prayer.md) | Your prayer list: categories, points, answered prayer, praying through |
| [Ask](ask.md) | The AI assistant and what it sends |
| [Library](library.md) | Your modules, adding and building more |

## First run

<!-- mac -->
The app isn't notarised by Apple, so macOS blocks it the first time it's opened. To open it:

1. Open it once and close the warning.
2. Go to System Settings › Privacy & Security and click **Open Anyway** beside Two-edged Sword.

After that, macOS asks once for each thing the app uses:

| Prompt | When | For |
|---|---|---|
| Access data from other apps | First launch, if e-Sword X is installed | Reading e-Sword X's library |
| Documents folder | First journal save | The journal, in Documents › Two-edged Sword |
| Notifications | Turning on the daily reminder | The [reminder](quiet-time.md#daily-reminder) |
| Control Music | First worship song | [Worship music](quiet-time.md#worship-music) |

Something refused by mistake can be allowed in System Settings › Privacy & Security.
<!-- /mac -->

<!-- windows -->
The app isn't code-signed. If Windows says it protected your PC when you run the installer, click
**More info**, then **Run anyway**. It installs for your account only, needs no administrator
password and asks for no other permissions.
<!-- /windows -->

## Updates

- The app checks for a new version once a day, and soon after it opens.
- When there is one, it says what's new the next time its window is in front, and offers
  **Install and Restart**, **Later** (asked again the next day) or **Skip This Version**. Esc is Later.
- Installing shows the download's progress, saves your work and restarts the app.
- **Check for Updates…** checks straight away. It's at the foot of Settings, and in the <!-- mac -->app menu<!-- /mac --><!-- github --> on a Mac or the <!-- /github --><!-- windows -->notification-area menu<!-- /windows --><!-- github --> on Windows<!-- /github -->.<!-- windows --> An update installs with a progress window and reopens the app.<!-- /windows -->
- An update waits while Ask is answering or the search index is being built.


<!-- windows -->
## On Windows

It works the same on Windows, except:

| | On Windows |
|---|---|
| Shortcuts | Ctrl in place of ⌘, as the menus and the help show them |
| e-Sword | e-Sword for Windows' modules can't be read: their text is encrypted. Modules in e-Sword X's formats work, in your modules folder ([Adding modules](library.md#adding-modules)) |
| Your data | In `%APPDATA%\Two-edged Sword`. Uninstalling with **Delete the application data** ticked removes it; your journal in Documents stays |
| Voices | Windows' own: add more, Hebrew and Greek included, as [Better voices](reading.md#better-voices) says |
| Spelling | Windows' own spell checker. Grammar is checked by Harper, as on a Mac |
| Worship songs | The music files in your Music folder, played by the app ([Worship music](quiet-time.md#worship-music)) |
| The window | No title bar: minimise, maximise and close are at the top right. Drag the empty part of the top bar to move the window, and double-click it to maximise. Hover over maximise for Windows 11's snap layouts |
| The menu bar icon | In the notification area, by the clock, with Help and Check for Updates… |
| Ask | Each AI tool is installed in your Windows account ([Ask](ask.md#claude-code-codex-antigravity-or-copilot)) |
<!-- /windows -->

## Getting around

| Keys | Does |
|---|---|
| ⌘1 to ⌘9 | Switch screens |
| ⌘K | Go to a reference, word, Strong's number or command |
| ⌘[ and ⌘] | Back and forward, to where you were |
| ⌘, | Settings |
| ⌘+ and ⌘− | Bigger or smaller reading text: the Bible, books, the journal and the Study pane |
| ⌘P | Play or pause reading aloud ([Listen](reading.md#listen)) |
| ? or ⌘? | Help for the screen you're on |

- **Back and forward** (top left) remember screens, passages, words and searches.
- The **sidebar** lists your bookmarks and recent chapters. Hover over one for a preview; × removes it.
  A recent chapter keeps the language and Bible it was read in: its name shows in that language, and
  clicking it switches back to both.
- Hover over any control to see what it does.
- The **Help** menu has this help (⌘?) and **Two-edged Sword Website**. **About Two-edged Sword**, in the
  app menu, shows the version, with the website under it.
- The **?** at the top right opens the help beside the screen, at the part for that screen.
  Type to search every page. Under the search box, **Getting started** and **All topics** open the
  walk-throughs and other guides, and **Ask about Two-edged Sword** asks the assistant instead.
  Esc closes it.

<a href="images/index.md#features"><picture><source media="(prefers-color-scheme: dark)" srcset="images/help-dark.png"><img alt="The help beside Read, open at the Read section of the Reading guide" src="images/help-light.png"></picture></a>

## Languages

- **Language**, in [Settings](app:settings#appearance), switches the interface between English and fifty-five other
  languages — every language a Bible in your library is written in. Each is listed in its own script — Español, 简体中文, العربية, עברית — so you always find yours.
- All of them are fully translated.
- Book names in the sidebar, the reader and the pickers show in the interface language: 創世記 in Japanese, Бытие in Russian.
- Changing language also switches the default translation to that language's most-used Bible, when your library has one.
- العربية (Arabic), עברית (Hebrew) and ܣܘܪܝܝܐ (Syriac) read right to left: the whole layout mirrors, while each Bible keeps its own direction.
- Beyond the default Bible the interface language changes nothing else. Bibles, commentaries and journals show in their own languages whatever
  the interface speaks, and your writing is never translated.
- The help guides, the Mac's app menu and the phone app are English for now.

## Settings

- **[Appearance](app:settings#appearance)**: theme, [language](#languages), font and size, words of Jesus in red, verse or paragraph layout.
- **[Bibles](app:settings#bibles)**: the default translation, up to three favourites, and the [Compare](app:compare) columns.
- **[Highlights](app:settings#highlights)**: a name for each of the eight colours, such as the theme you mark with it ("Promises").
- **[Listening](app:settings#listening)**: voices, speed, whether to highlight each word as it's read and carry on into the next
  chapter or journal entry, and the pictures shown while a song plays, with a verse beneath each and the Bible it's from.
- **[Journal](app:settings#journal)**: where entries are saved, notes beside verses, and grammar checking.
- **[Quiet time](app:settings#quiet-time)**: the daily reminder, and what to do when you fall behind.
- **[AI assistant](app:settings#ai-assistant)**: which tools are installed, the default model, what Ask may read and send, and
  whether it suggests a next question ([Ask](ask.md)).
- **[Phones and tablets](app:settings#phones-and-tablets)**: for the phone app, coming soon ([Sync with your phone](#sync-with-your-phone)):
  pairing, and the devices paired, with when each last synced.
- At the bottom: the app's version and build number, its licence, and **Website**, which opens
  [two-edged-sword.davies.co.za](https://two-edged-sword.davies.co.za/).

## Sync with your phone

The phone app, for iPhone, iPad and Android, is coming soon. Once it's out, it keeps these the same as on this computer:

- bookmarks and highlights
- reading plans and the days ticked
- Recent, and the chapter you're at in each book
- the journal: entries written or changed on a phone are saved in your journal files here

To pair a phone or tablet:

1. In [Settings › Phones and tablets](app:settings#phones-and-tablets), click **Show a pairing code**.
2. In the phone app, go to ☰ › Settings › Sync, tap **Pair with your computer**, and enter the code.

The code works for 2 minutes, while Settings is open. Entered wrongly five times, it stops working: show a new one.
Until a device is paired or a code is showing, this computer doesn't listen for phones at all.
Sync is encrypted, so nothing sent over the Wi-Fi can be read by anyone else on it.

After that it syncs by itself whenever the phone app is open on the same Wi-Fi as this computer, with
Two-edged Sword running here. A change made on a phone reaches your other phones through this computer.
If the same thing was changed in two places, the later change wins. A journal entry changed in two places
is kept twice: this computer's, and the phone's as a copy titled "(from iPhone)".
Before a sync changes the journal's files, a copy of them is kept in the app's data folder
(`journal-backups`, the last 14), and once a day a copy of the bookmarks, highlights and plans
(`backups`). A sync never removes more than 10 bookmarks, highlights, journal entries or a plan's
ticked days at once: if a device seems to have lost them, they're sent back to it instead.
Something is removed by sync only when it was deleted in the app. A journal entry deleted in another notes
app, or a journal file that's missing for a while, isn't removed from your phones: it comes back.
If the journal's folder changes in Settings, the phones' entries are saved into the new folder.

Settings › Phones and tablets shows each device's last sync: "Synced 2 min ago · 3 sent, 1 received", or why it failed.
When something isn't right, a dot shows on **Settings** in the sidebar. Its tooltip says which device; clicking it opens Phones and tablets.

| Dot | Means |
| --- | --- |
| Amber | A device's last sync failed, or it hasn't synced for over a week. |
| Red | It needs you: the journal couldn't be saved here, or the journal, saved data or sync's records couldn't be read. |

## Licence and credits

Two-edged Sword is free software under the GNU General Public License, version 3 or later.

- You may use it, share it and change it.
- Anything you pass on, changed or not, must stay free under the same licence, with its source.
- It comes with no warranty.
- The licence is in `LICENSE` in the source, and at [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

The Bibles and books keep their own terms:

| What | Terms |
|---|---|
| The built-in modules | Public domain, most of them: eBible.org and the CrossWire Bible Society (the KJV, the TSK), eBible.org (the ASV, WEB, YLT, Darby, Webster and Brenton), berean.bible (the BSB), CrossWire (Tyndale, Geneva, Douay-Rheims, the Peshitta), the Clementine Vulgate Project, Open Scriptures (Strong's), CrossWire, the Christian Classics Ethereal Library and Wikisource (the commentaries and dictionaries), the Christian Classics Ethereal Library again for Josephus, Edersheim, The Pilgrim's Progress, Brother Lawrence, Bounds and In His Steps, CrossWire again for Scofield (from Wikisource), Keil & Delitzsch (from Wikisource) and the Treasury of David (from the Spurgeon Archive), Project Gutenberg (Fox's Book of Martyrs, Strong's Systematic Theology), and the Internet Archive's scans (Larkin's books). The covers are drawn for the app, in fonts from Google Fonts (SIL Open Font License). Openly licensed: OpenBible.info's places, cross-references and the places on the maps (CC BY), STEPBible's word-by-word English (CC BY), GLAUx's Septuagint word forms in LXX-Brenton+ (CC BY-SA), Ginsburg's Hebrew Bible (Apache 2.0 and GPL 3), Miqra according to the Masorah from Hebrew Wikisource (CC BY-SA). Non-commercial only: Vulg-C+, whose tagging comes from a model trained on the PROIEL treebank (CC BY-NC-SA), and Targum+ and Ps-Jon+, whose English partly comes from a digitisation of Jastrow's dictionary (CC BY-NC); leave all three out of any build that's sold |
| Modules built from the source code's scripts | As each script says: most public domain or CC BY (STEPBible, Open Scriptures), a few for personal study |
| e-Sword X's modules | e-Sword's licence: read where e-Sword keeps them, never copied |

The app is built with Tauri, React and SQLite (MIT, Apache 2.0 and public domain), and its
fonts (Literata, Source Serif 4, EB Garamond, Inter, Atkinson Hyperlegible Next and Cinzel
Decorative) are under the SIL Open Font License.

Thanks to Rick Meyers for e-Sword ([Thanks to e-Sword](library.md#thanks-to-e-sword)).
