# Features

A Bible study app for macOS and Windows, for reading Bibles, commentaries, dictionaries and books beside your own notes. It comes with a library of them, so it works with nothing else installed: the [Library guide](library.md#built-in-modules) lists them. It also reads modules in e-Sword X's formats: ones you add yourself, and on a Mac e-Sword X's library if you have it. It never changes them: your journal, highlights and plans are kept separately.

<!-- github -->
**Contents:** [First run](#first-run) · [Updates](#updates) · [On Windows](#on-windows) · [Getting around](#getting-around) · [Languages](#languages) · [Help check a translation](#help-check-a-translation) · [Settings](#settings) · [Sync with your phone](#sync-with-your-phone) · [Licence and credits](#licence-and-credits)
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
The app is notarised by Apple, so it opens like any other Mac app.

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
The app isn't code-signed. If Windows says it protected your PC when you run the installer, click **More info**, then **Run anyway**. It installs for your account only, needs no administrator password and asks for no other permissions.
<!-- /windows -->

## Updates

- The app checks for a new version once a day, and soon after it opens.
- When there is one, it says what's new the next time its window is in front, and offers **Install and Restart**, **Later** (asked again the next day) or **Skip This Version**. Esc is Later.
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

- **Back and forward** are at the top left.
- The **sidebar** lists your bookmarks and recent chapters. Hover over one for a preview; × removes it. A recent chapter opens in the Bible it was read in.
- Hover over any control to see what it does.
- The **?** at the top right opens the help beside the screen, at the part for that screen. Type to search every guide. **Getting started** and **All topics** open the other guides. **Ask about Two-edged Sword**, at the foot, asks the assistant instead. Esc closes it.
<!-- mac -->
- The **Help** menu also has **Two-edged Sword Website**. **About Two-edged Sword**, in the app menu, shows the version.
<!-- /mac -->

<a href="images/index.md#features"><picture><source media="(prefers-color-scheme: dark)" srcset="images/help-dark.png"><img alt="The help beside Read, open at the Read section of the Reading guide" src="images/help-light.png"></picture></a>

## Languages

- **Language**, in [Settings](app:settings#appearance), switches the interface between English and fifty-five other languages. Each is listed in its own script: Español, 简体中文, العربية, עברית.
- All of them are fully translated, but most haven't yet been read through by someone who speaks the language, so some wording may be odd or wrong. The menu marks those "not yet checked".
- Book names in the sidebar, the reader and the pickers show in the interface language: 創世記 in Japanese, Бытие in Russian.
- Changing language also switches the default translation to that language's most-used Bible, when your library has one.
- العربية (Arabic), עברית (Hebrew), فارسی (Persian) and ܣܘܪܝܝܐ (Syriac) read right to left: the whole layout mirrors, while each Bible keeps its own direction.
- Beyond the default Bible, the interface language changes nothing else. Bibles, commentaries and your journal stay in their own languages, and your writing is never translated.
- The help guides and the phone app show in the interface language too; the phone app follows the phone's own language until you choose another in its Settings. The Mac's app menu is English for now.

## Help check a translation

If you speak one of the languages, you can help others read the app in it.

- Read through the app in your language and note anything wrong, unclear or unnatural.
- Check and change it on the [translation page](https://translate.two-edged-sword.workers.dev), in your web browser. It shows the app in English and in your language side by side, and tells you what to do.
- Your name goes in the release notes when a new version comes out with your changes.
- Once someone has read a whole language through, its "not yet checked" mark comes off, with their name if they'd like.

## Settings

Settings' sections, in order:

- **[Appearance](app:settings#appearance)**: theme, [language](#languages), reading font and size, words of Jesus in red, English under each word in the Greek and Hebrew Bibles, whether copied verses include their numbers, and one verse per line or paragraphs.
- **[Bibles](app:settings#bibles)**: the default translation, up to three favourites, the [Compare](app:compare) columns, and how many modules are read.
- **[Highlights](app:settings#highlights)**: a name for each of the eight colours, such as the theme you mark with it ("Promises").
- **[Listening](app:settings#listening)**: the voice, the natural offline voices to download, the Hebrew, Greek and Latin voices, pronunciations, speed, and while reading aloud: highlight each word, carry on into the next chapter or journal entry, read verse numbers. Also the pictures shown while a song plays, with a verse beneath each and the Bible it's from.
- **[Journal](app:settings#journal)**: where entries are saved, notes beside verses, and grammar checking.
- **[AI assistant](app:settings#ai-assistant)**: which tools are installed, the default model, what Ask may read and send, whether it suggests a next question, and your chats ([Ask](ask.md)).
- **[Quiet time](app:settings#quiet-time)**: the daily reminder, and what to do when you fall behind.
- **[Phones and tablets](app:settings#phones-and-tablets)**: pairing a phone, and the devices paired, with when each last synced ([Sync with your phone](#sync-with-your-phone)).
- At the bottom: the app's version, its licence, **Website** and **Check for Updates…**.

## Sync with your phone

The phone app, for iPhone, iPad and Android, keeps these the same as on this computer:

- bookmarks and highlights
- the journal: entries written or changed on a phone are saved in your journal files here
- the prayer list
- reading plans, the days ticked, and Quiet time's steps
- the devotional websites you've added
- Recent, and the chapter you're at in each book

Today's worship songs and closing verse, chosen here, are sent to the phone to play and read.

To pair a phone or tablet:

1. In [Settings › Phones and tablets](app:settings#phones-and-tablets), click **Show a pairing code**.
2. In the phone app, go to ☰ › Settings › Sync, tap **Pair with your computer**, and enter the code.

- The code works for 2 minutes, while Settings is open. Entered wrongly five times, it stops working: show a new one.
- Until a device is paired or a code is showing, this computer doesn't listen for phones at all.
- Sync is encrypted, so nobody else on the Wi-Fi can read it.

After that, it syncs by itself whenever the phone app is open on the same Wi-Fi as this computer, with Two-edged Sword running here.

- A change made on a phone reaches your other phones through this computer.
- If the same thing was changed in two places, the later change wins. A journal entry changed in two places is kept twice: this computer's, and the phone's as a copy titled "(from iPhone)".
- Something is removed by sync only when it was deleted in the app. A journal entry deleted in another notes app comes back.
- Before a sync changes the journal's files, it keeps a copy of them.
- If the journal's folder changes in Settings, the phones' entries are saved into the new folder.

Settings › Phones and tablets shows each device's last sync: "Synced 2 min ago · 3 sent, 1 received", or why it failed. When something isn't right, a dot shows on **Settings** in the sidebar. Amber means a device's last sync failed or it hasn't synced for over a week; red means it needs you. Its tooltip says which device; clicking it opens Phones and tablets.

## Licence and credits

Two-edged Sword is free software under the GNU General Public License, version 3 or later.

- You may use it, share it and change it.
- Anything you pass on, changed or not, must stay free under the same licence, with its source.
- It comes with no warranty.
- The licence is in `LICENSE` in the source, and at [gnu.org](https://www.gnu.org/licenses/gpl-3.0.html).

The Bibles and books keep their own terms:

| What | Terms |
|---|---|
| The built-in modules | Public domain, most of them. Each module's ⓘ on the Library screen says where it's from. The covers are drawn for the app, in fonts from Google Fonts (SIL Open Font License). Openly licensed: OpenBible.info's places, cross-references and the places on the maps (CC BY), STEPBible's word-by-word English (CC BY), GLAUx's Septuagint word forms in LXX-Brenton+ (CC BY-SA), Ginsburg's Hebrew Bible (Apache 2.0 and GPL 3), Miqra according to the Masorah from Hebrew Wikisource (CC BY-SA). Non-commercial only: Vulg-C+, whose tagging comes from a model trained on the PROIEL treebank (CC BY-NC-SA), and Targum+ and Ps-Jon+, whose English partly comes from a digitisation of Jastrow's dictionary (CC BY-NC); leave all three out of any build that's sold |
| Modules built from the source code's scripts | As each script says: most public domain or CC BY (STEPBible, Open Scriptures), a few for personal study |
| e-Sword X's modules | e-Sword's licence: read where e-Sword keeps them, never copied |
| The natural offline voices | Kokoro: Apache 2.0 (its eSpeak NG data GPL 3). Hebrew (BlueTTS): MIT, its audio decoder BigScience OpenRAIL-M, vowel pointing by RenikudPlus (Apache 2.0), voices from LibriTTS-R (CC BY 4.0). Greek (Pocket): CC BY 4.0, from Kyutai's Pocket TTS, voices from Mozilla Common Voice (CC0). They must not be used to impersonate a real person, or to pass off what they say as a real recording |

The app's fonts are under the SIL Open Font License.

Thanks to Rick Meyers for e-Sword ([Thanks to e-Sword](library.md#thanks-to-e-sword)).

Thanks to Tony Liu ([feitonyliu](https://github.com/feitonyliu)) for the app's translations into 55 languages and its natural offline voices in ten languages.
