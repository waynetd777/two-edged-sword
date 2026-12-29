# Specification

Every thing the app promises, numbered, with the code that does it and how it is checked.
The guides ([Features](features.md) and the screens' pages) say what the app is like to use;
this says what must be true, so a change anywhere can be measured against it.

**Reading a requirement.** Each has an id, one testable sentence, the code that implements
it, and a check. A check is a test (`cargo test --lib <name>`, `node tools/<name>_test.ts`),
a screenshot scene (`python3 tools/screenshots.py <scene>`, macOS), a doc checker
(`make help`, `make i18n`), or `manual:` a step a person can take. `make check` runs every
test here that needs no screen and no module library beyond the built-in modules.

**Privacy rule** (PRODUCT.md): no requirement, test, fixture or screenshot may use a real
journal entry, prayer point or secret — invented examples only.

Contents: [General](#general-gen) · [Getting around](#getting-around-nav) ·
[Read](#read-read) · [Study](#study-stu) · [Translations and manuscripts](#translations-and-manuscripts-mss) ·
[Listen](#listen-lis) · [Journal](#journal-jrn) · [Prayer](#prayer-pra) ·
[Quiet time](#quiet-time-qtm) · [Ask](#ask-ask) · [Library](#library-lib) ·
[Sync](#sync-syn) · [Settings](#settings-set) · [Languages](#languages-i18n) ·
[Platform](#platform-plat) · [Updates](#updates-upd) · [Licence and sources](#licence-and-sources-prv)

## General (GEN)

**GEN-1** The app works with nothing else installed: the built-in modules are read from
inside the app. Code: `src-tauri/src/library.rs` (`bundled_dir`), `src-tauri/src/store.rs`
(`bundled`). Check: `content::library_tests::the_built_in_modules_alone`.
**GEN-2** The user's own words (journal, highlights, notes, prayer list, plans) are stored
apart from the modules and never inside them. Code: `src-tauri/src/store.rs`,
`src-tauri/src/journal.rs`. Check: `store::tests::round_trip_and_names`; `manual:` add a
module, write a note, see the module file unchanged.
**GEN-3** Modules are read-only: the app never writes to a `.bbli`/`.cmti`/`.dcti`/`.lexi`/
`.refi`/`.devi`. Check: `manual:` copy a module in, use it everywhere, compare its checksum.
**GEN-4** Light and dark themes; every screen draws in both. Check: every scene, taken
`--theme dark` and light (`make screenshots`).
**GEN-5** The app is quiet by default: nothing opens, plays or notifies that the user did
not ask for. Check: `manual:` first run shows only the welcome walk-through offer.

## Getting around (NAV)

**NAV-1** The sidebar holds the nine screens; ⌘1–⌘9 (Ctrl on Windows/Linux) switch them.
Code: `src/Shell.tsx`, `src/screens.ts`. Check: scene `read` (sidebar); `manual:` ⌘4 opens Word Study.
**NAV-2** ⌘K opens the palette; a reference, word, Strong's number or command goes there.
Code: `src/Palette.tsx`, `src/refs.ts`. Check: `tools/refs_test.ts` (reference parsing);
`manual:` ⌘K, "rom 8 28", ↩ lands on Romans 8:28.
**NAV-3** ⌘[ and ⌘] go back and forward through where the user was. Code: `src/App.tsx`
(history). Check: `manual:` open three passages, walk back and forward.
**NAV-4** ⌘, opens Settings; ⌘+ and ⌘− size the reading text; ? or ⌘? opens help for the
screen. Code: `src/Settings.tsx`, `src/Help.tsx`, `src/keys.ts`. Check: scene `help`;
`manual:` each key.
**NAV-5** The help drawer shows the guide for the current screen, searches all guides, and
closes on Esc. Code: `src/Help.tsx`, `src/guides.ts`, `src-tauri/src/help.rs`. Check:
`help::tests::writes_the_guides_without_screenshots`; `make help` (every link and screen
resolves); scene `help`.
**NAV-6** Hovering any control says what it does. Check: `manual:` tooltips across a screen.
**NAV-7** The sidebar lists bookmarks and recent chapters; × removes one; a recent chapter
opens in the Bible it was read in. Code: `src/Shell.tsx`, `src/marks.ts`. Check:
`tools/marks_test.ts`; `manual:`.
**NAV-8** The welcome walk-through is offered each launch until "Don't ask me again".
Code: `src/Welcome.tsx`. Check: `manual:`.

## Read (READ)

**READ-1** Read shows a chapter beside a study pane that follows the selected verse.
Code: `src/Read.tsx`, `src/StudyPane.tsx`. Check: scenes `read`, `read-verse`.
**READ-2** Click selects a verse; ⇧-click extends to a range; the toolbar offers highlight,
bookmark, note, compare, listen-from-here, ask, copy. Code: `src/Read.tsx`,
`src/PassageToolbar.tsx`. Check: scene `read-verse`; `manual:`.
**READ-3** Copying a verse copies it with or without verse numbers, as the # button or
Settings › Appearance says. Code: `src/Read.tsx` (copy), `src/state.tsx` (setting). Check:
`manual:`.
**READ-4** Highlights use eight colours, named in Settings, hidden and shown by the
highlighter button. Code: `src/marks.ts`, `src/ReaderTools.tsx`. Check: `tools/marks_test.ts`.
**READ-5** The study pane's Commentary tab lists one button per commentary on the verse, in
the Library's order, then cross-references with TSK and OpenBible.info buttons.
Code: `src/StudyPane.tsx`, `src-tauri/src/content.rs`. Check: scene `read-verse`;
`content::library_tests::reads_the_real_modules`.
**READ-6** The Dictionary tab looks a word up in every dictionary at once.
Code: `src/StudyPane.tsx`, `src/dictionary.ts`. Check: scene `read-dictionary`.
**READ-7** The Notes tab shows the journal entries on the verse. Code: `src/StudyPane.tsx`,
`src/entries.ts`. Check: `tools/entries_test.ts`.
**READ-8** The Maps tab shows maps of the verse's places; clicking a place on Bible Maps
lists its verses; clicking a verse opens it. Code: `src/MapPlaces.tsx`, `src/places.ts`.
Check: scene `maps-place`.
**READ-9** Clicking a word looks it up: its Greek/Hebrew, Strong's, how the KJV translates
it, and dictionary articles; a Bible without Strong's finds the word in the verse's KJV;
anywhere else the KJV's commonest sources are listed. Code: `src/wordAt.ts`,
`src/WordLookup.tsx`, `src-tauri/src/study.rs`. Check: `tools/words_test.ts`; scene `read`.
**READ-10** The speaker beside a looked-up word says it aloud, in the voice chosen for that
language. Code: `src/WordLookup.tsx`, `src/speech.tsx`. Check: `manual:`.
**READ-11** ← and → turn the page; the passage picker asks book, then chapter, then verse.
Code: `src/Read.tsx`, `src/passage.ts`. Check: `tools/passage_test.ts`.
**READ-12** Hovering a reference or Strong's number previews it. Code: `src/refs.ts`,
`src/WordStudy.tsx`. Check: `tools/refs_test.ts`.
**READ-13** ⌘. turns focus mode on (text fills the window; ≠, notes marks and the pane
hide); Esc leaves. Code: `src/Read.tsx`. Check: `manual:`.
**READ-14** The chosen Bible lasts until the window closes, then the default returns; up to
three favourites get one-click buttons. Code: `src/ReaderTools.tsx`, `src/biblepref.ts`.
Check: `manual:`.
**READ-15** A Bible's own notes show as letters (cross-references) and numbers (footnotes),
clickable, hidden in focus mode. Code: `src/ReadingColumn.tsx`, `src-tauri/src/content.rs`.
Check: `manual:` open ESV+ notes.
**READ-16** Bibles with the Apocrypha list it in the picker between the Testaments and mark
those chapters yellow. Code: `src/passage.ts`, `src/ReadingColumn.tsx`. Check: `manual:`
Douay-Rheims.
**READ-17** Books and devotionals open from the Books menu; a devotional opens on today's
reading; paragraphs behave like verses (highlight, bookmark, note, listen, ask, copy);
pictures enlarge with zoom, pan, ←/→ and Esc. Code: `src/DocReader.tsx`,
`src-tauri/src/books.rs`, `src/ImageViewer.tsx`. Check: `books::tests::*`; scene `books`.
**READ-18** The reader keeps the display awake while in front (stopping after ten minutes
without the mouse or keyboard), and during reading aloud. Code: `src/awake.ts`, `src/idle.ts`, `keep_awake` in
`src-tauri/src/lib.rs` (caffeinate on macOS, `systemd-inhibit` on Linux,
SetThreadExecutionState on Windows). Check: `manual:`.
**READ-19** ⌘\ shows and hides the study pane; its width drags. Code: `src/StudyPane.tsx`.
Check: `manual:`.

## Study (STU)

**STU-1** Compare shows any number of translations side by side, verse by verse, starting
with KJV+, ASV, BSB and WEB; ←/→ turn the page. Code: `src/Compare.tsx`. Check: scene
`compare`.
**STU-2** "Highlight differences" marks words differing from the first column; "Same as"
marks verses identical to it. Code: `src/Compare.tsx`. Check: scene `compare`; `manual:`.
**STU-3** Compare's Listen reads the first column aloud from the selected verse.
Code: `src/Compare.tsx`, `src/speech.tsx`. Check: `manual:`.
**STU-4** Search looks through a Bible, every commentary and dictionary, books,
devotionals and the journal at once, with per-kind counts under "Look in".
Code: `src/Search.tsx`, `src-tauri/src/search.rs`, `src-tauri/src/index.rs`. Check:
`search::tests::*`, `index::tests::*`; scene `search`.
**STU-5** Search narrows to part of the Bible (Gospels, Letters…). Code: `src/Search.tsx`.
Check: `manual:`.
**STU-6** Search modes: exact phrase, all words, any word, whole words only.
Code: `src-tauri/src/search.rs`. Check: `search::tests::modes`.
**STU-7** Without whole-words-only a word finds words it begins ("tithe" finds "tithes")
but not words containing it ("antithesis" is not found by "tithe" in commentaries).
Code: `src-tauri/src/search.rs`. Check: `search::tests::whole_words`.
**STU-8** Hyphens inside words don't matter: "Bethel" finds "Beth-el" and back.
Code: `src-tauri/src/search.rs`. Check: `search::tests::hyphens_inside_words_dont_count`.
**STU-9** Searching `G26` finds every verse with that Strong's word however translated.
Code: `src-tauri/src/search.rs`. Check: `manual:`.
**STU-10** A search result opens in context; Ask can summarise the results.
Code: `src/Search.tsx`, `src/Ask.tsx`. Check: `manual:`.
**STU-11** Word Study opens on a Strong's number (G26 first), an English word (lists the
Greek/Hebrew the KJV translates from, commonest first) or a transliteration (sounds-like
list). Code: `src/WordStudy.tsx`, `src-tauri/src/study.rs`. Check: `tools/study_test.ts`.
**STU-12** Word Study shows the Strong's entry, other lexicons, usage by book, every verse
in context with the word marked, related words, and library articles.
Code: `src/WordStudy.tsx`. Check: scene `word-study`.
**STU-13** The globe beside a Strong's number opens that word's Blue Letter Bible page.
Code: `src/WordStudy.tsx`. Check: `manual:`.

## Translations and manuscripts (MSS)

**MSS-1** In Verse layout a ≠ marks where a translation differs in meaning from the KJV;
faint for minor; hidden in focus mode. Code: `src/variances.tsx`, `variances/` data. Check:
scene `differences`.
**MSS-2** Clicking ≠ shows both readings, what changed and why. Code: `src/variances.tsx`.
Check: scene `differences`.
**MSS-3** A differences list is used only when the user has that translation.
Code: `src-tauri/src/study.rs` (differences). Check:
`study::tests::differences_list_the_passage_and_the_whole_file`.
**MSS-4** Word-by-word Bibles show each original word over its English and Strong's;
hover gives grammar or the dictionary entry; Hebrew and Syriac read right to left.
Code: `src/ReadingColumn.tsx`, `src-tauri/src/content.rs`. Check: scenes `interlinear`,
`interlinear-hebrew`, `interlinear-syriac`.
**MSS-5** Original-language Bibles without English get the KJV's commonest rendering,
switchable off in Settings › Appearance. Code: `src/ReadingColumn.tsx`, `src/biblepref.ts`.
Check: `manual:`.
**MSS-6** TR+/WH+ show the other edition in ⟨ ⟩; INT+ marks variant words red with edition
letters. Code: `src-tauri/src/content.rs`. Check: `manual:`.
**MSS-7** KJV History (⌘9) draws the family tree in two tabs; cards link to readings,
hover lights up ancestry, ⓘ explains, a vs chip opens Compare with the differences
highlighted, and the user's own Compare columns survive. Code: `src/KjvHistory.tsx`.
Check: scenes `kjv-history`, `kjv-history-after`.
**MSS-8** Targums read and compare beside the KJV; the Talmud is a book per tractate, a
chapter per daf. Code: `src/Compare.tsx`, `src/DocReader.tsx`. Check: `manual:` (built
modules).
**MSS-9** Ask finds Talmud passages citing the verses asked about.
Code: `src-tauri/src/study.rs`. Check: `study::tests::talmud_passages_citing_a_verse`.

## Listen (LIS)

**LIS-1** Listen reads the chapter aloud highlighting each word, carrying into the next
chapter; books read from the selected paragraph; journal entries and Compare's first column
too. Code: `src/speech.tsx`, `src/spoken.ts`. Check: scene `listen`.
**LIS-2** Space, ⌘P or F8 play/pause; F7/F9 change chapter; Esc closes the player; media
keys work. Code: `src/speech.tsx`, `src-tauri/src/media*.rs`. Check: `manual:`.
**LIS-3** The player sets speed 0.75×–2× and a sleep timer. Code: `src/speech.tsx`. Check:
`manual:`.
**LIS-4** System voices come from the OS (macOS voices, Windows voices); Hebrew, Greek and
Latin Bibles ask for a Hebrew, Greek or Italian voice; a language with no voice falls back
to English and says so once. Code: `src-tauri/src/tts.rs`, `src/webSpeech.ts`,
`src/spoken.ts`. Check: `manual:` per OS.
**LIS-5** On Linux there are no system voices (WebKitGTK has no speechSynthesis): the list
is empty and the no-voices dialog offers only the download. Code: `src/webSpeech.ts`
(`synth()` absent), `src/speech.tsx` (`NoVoiceHost`). Check: `manual:` Linux.
**LIS-6** Natural offline voices download once from Settings › Listening: Kokoro (eight
languages), Greek Pocket (eight voices), Hebrew BlueTTS (fifteen voices), each with its
size shown; every file pinned by SHA-256 and checked. On Intel Macs only Kokoro is offered:
the other two run on ONNX Runtime, which publishes no Intel Mac builds (`models()`).
Code: `src-tauri/src/neural.rs`,
`blue.rs`, `pocket.rs`, `tools/get-models.py`. Check:
`neural::tests::every_part_is_pinned_to_a_known_source`,
`neural::tests::a_download_that_does_not_match_its_checksum_is_deleted`,
`neural::tests::a_dropped_download_resumes_and_is_checked`.
**LIS-7** A downloaded archive is unpacked safely: no path reaching outside its folder.
Code: `src-tauri/src/neural.rs`. Check:
`neural::tests::an_archive_reaching_outside_its_folder_is_refused`.
**LIS-8** Until a voice is chosen, English reads in Kokoro's Fable ♂. Code: `src/spoken.ts`
(defaults). Check: `manual:`.
**LIS-9** A wrong-sounding name is fixed by "word = how to say it" lines in Settings,
obeyed by every voice. Code: `src/spoken.ts` (pronunciations). Check: `manual:`.
**LIS-10** Export audio writes the chapter being read to a WAV, offered only for the app's
own neural voices. Code: `src/speech.tsx`, `src-tauri/src/neural.rs`. Check: `manual:`.
**LIS-11** Spoken text skips verse numbers unless Settings says to read them; highlight,
carry-on and journal-entry following obey Settings. Code: `src/spoken.ts` (`speakable`),
`src/speech.tsx`. Check: `manual:`.
**LIS-12** Neural speech never clips: output is limited to 0.95 peak.
Code: `src-tauri/src/blue.rs`, `neural.rs` (`louder_never_clips`). Check:
`neural::tests::louder_never_clips`.

## Journal (JRN)

**JRN-1** ⌘N starts a dated entry; entries link to the verses they're about and show
beside them in Read. Code: `src/Journal.tsx`, `src-tauri/src/journal.rs`. Check:
`journal::tests::round_trip`; scene `journal`.
**JRN-2** The toolbar does headings, bold, italic, lists, quotes, highlight, insert/link a
verse, and tags. Code: `src/Journal.tsx`, `src/journalDoc.ts`. Check: `manual:`.
**JRN-3** Typing # picks a tag, commonest first, arrow keys and Enter choosing.
Code: `src/Journal.tsx`. Check: `manual:`.
**JRN-4** "Linked to" lists the entry's verses and paragraphs; × unlinks.
Code: `src/Journal.tsx`. Check: `tools/entries_test.ts`.
**JRN-5** Typed references become links; hover reads the verse; misspellings like "Isiah"
still work. Code: `src/refs.ts`, `src/journalDoc.ts`. Check: `tools/refs_test.ts`.
**JRN-6** The list filters by tag and by words/tags/verses in a box; Esc clears.
Code: `src/Journal.tsx`. Check: `tools/entries_test.ts`.
**JRN-7** ⌘F finds in the entry, ⌥⌘F replaces. Code: `src/Journal.tsx`, `src/find.tsx`.
Check: `manual:`.
**JRN-8** Listen reads the entry with word highlighting; F7/F9 move entries.
Code: `src/Journal.tsx`, `src/speech.tsx`. Check: `manual:`.
**JRN-9** Ask answers about this entry (or a selection) or the whole filtered list;
answers insert into the entry or save to the journal. Code: `src/JournalAsk.tsx`,
`src/Ask.tsx`. Check: scene `journal-ask`.
**JRN-10** Print saves entries as a PDF or one Markdown file: this entry / on its verses /
in the list / by date range, up to 50, with cover page for 3+, order, grouping, verse text,
"your words" analysis, page numbers. Code: `src/JournalPrint.tsx`, `src-tauri/src/pdf.rs`,
`src-tauri/src/study.rs`. Check: `study::tests::journal_export_lists_each_entry`,
`study::tests::export_links_dictionaries_and_leaves_out_excluded`; `manual:` print once.
**JRN-11** On Linux the PDF export says it isn't available rather than failing quietly
(WebKitGTK offers no print-to-file). Code: `src-tauri/src/pdf.rs`. Check: `manual:` Linux.
**JRN-12** Spelling underlines red and grammar blue; clicking offers corrections; KJV
English ("maketh", "thou art") is never marked. Code: `src/spelling.ts`,
`src-tauri/src/spell*.rs`, `grammar.rs`, `kjv_words.rs`. Check:
`grammar::tests::*`, `spell::tests::kjv_english_isnt_grammar_checked` (Linux); `manual:`
macOS/Windows spell checker.
**JRN-13** On Linux nothing is underlined for spelling (no OS checker to ask); grammar
still runs. Code: `src-tauri/src/spell_linux.rs`. Check:
`spell::tests::nothing_is_underlined`.
**JRN-14** Grammar checking can be turned off in Settings. Code: `src/Settings.tsx`,
`src/spelling.ts`. Check: `manual:`.
**JRN-15** Entries are Markdown files, one per month, in the journal folder; changes made
outside the app show within seconds; text written outside is never lost.
Code: `src-tauri/src/journal.rs`. Check: `journal::tests::keeps_text_written_outside_the_app`,
`journal::tests::save_moves_between_months`, `journal::tests::survives_losing_its_comment`.
**JRN-16** The journal folder is chosen in Settings; a chosen folder must be absolute,
without `..`, and not the app's own. Code: `chosen_dir` in `src-tauri/src/lib.rs`. Check:
`tests::user_folders_are_not_the_apps_own`.
**JRN-17** Before a sync rewrites journal files it keeps a copy; backups are at most one a
day unless forced. Code: `src-tauri/src/journal.rs`. Check:
`journal::tests::backs_up_at_most_daily_unless_forced`.

## Prayer (PRA)

**PRA-1** Prayer (⌘7) keeps categories the user names, each with prayer points; Return
adds a point and stays open for the next. Code: `src/prayer.ts`, `src/PrayerScreen.tsx`,
`src/PrayerBoard.tsx`. Check: scene `prayer`.
**PRA-2** A point can have a note and linked verses ("Phil 4:6" → Return); Done saves,
Esc abandons; a verse opens on click. Code: `src/PrayerBoard.tsx`. Check: `manual:`.
**PRA-3** A category's ⋯ renames, recolours or deletes it with its points; deleting and
answering can be undone for a few seconds. Code: `src/PrayerBoard.tsx`. Check: `manual:`.
**PRA-4** Drag moves points within and between categories (even folded ones) and reorders
categories; arrow keys on grips do the same; Esc puts it back. Code: `src/PrayerBoard.tsx`.
Check: `manual:`.
**PRA-5** Order is a number on each item, so two devices' moves merge; the list syncs item
by item. Code: `src/prayer.ts` (order), `src/sync.ts`. Check: `tools/sync_test.ts`.
**PRA-6** Ticking a point answers it with the date and moves it to Answered; Pray again
returns it. Code: `src/PrayerScreen.tsx`. Check: scene `prayer-answered`.
**PRA-7** Pray through shows one point at a time, category by category, verses in full in
the current Bible; Next/Back/arrows/swipe step; Answered marks and advances; Finish ends.
Code: `src/PrayerScreen.tsx`. Check: scene `prayer-through`.
**PRA-8** Folding a category is kept per device, not synced. Code: `src/prayer.ts`
(`folded`). Check: `manual:`.

## Quiet time (QTM)

**QTM-1** Plans: Psalm-Proverb-one-more, Bible in a year, NT in 90 days, Gospels a chapter
a day, Meyer's when his notes are in the library, and a made plan (books, start, pace,
order, weekdays). Code: `src/plans.ts`, `src/PlansScreen.tsx`. Check: `tools/plans_test.ts`.
**QTM-2** Read goes through the day's readings (Continue starts at the first unread);
Read with audio reads them in turn; a reading on the card opens alone.
Code: `src/QuietTime.tsx`. Check: scene `quiet-time`.
**QTM-3** Each part ticks as it finishes; ticks sync both ways; streak, best run and last
seven days show under the bar; the calendar dots read days, hover lists readings, click
opens. Code: `src/QuietTime.tsx`, `src/plans.ts`. Check: `tools/plans_test.ts`; `manual:`.
**QTM-4** Mark as read / unread; Pause plan / Resume; deleting the current plan asks which
to carry on with. Code: `src/PlansScreen.tsx`. Check: `manual:`.
**QTM-5** Falling behind offers Move the rest later / Catch up / Skip them, with a default
in Settings; Psalm-Proverb-one-more never falls behind. Code: `src/plans.ts`. Check:
`tools/plans_test.ts`.
**QTM-6** A plan's steps (Prayer, Worship, Reading, Devotional, Closing verse, Favourite
passage, Be still) go in any order, added after the chosen one, dragged or arrowed,
removed, each configured in a side panel; "Start from…" offers ready orders; total time
shows; steps sync with the plan. Code: `src/QuietSteps.tsx`. Check: `manual:`.
**QTM-7** A Reading step can hold one part so songs or prayer fit between readings; parts
no step names are read after the last. Code: `src/QuietSteps.tsx`, `src/QuietTime.tsx`.
Check: `manual:`.
**QTM-8** Worship and Closing verse choose from the day's reading and say so when there is
no Reading step; Prayer is skipped while the list is empty. Code: `src/QuietSteps.tsx`.
Check: `manual:`.
**QTM-9** Try it now / Try it with audio run today's Quiet time without marking anything.
Code: `src/QuietTime.tsx`. Check: `manual:`.
**QTM-10** Online devotionals: added sites with `{yyyy}/{mm}/{dd}` addresses; a site that
won't embed opens in its own window; dark theme inverts colours but not pictures, with a
per-site moon; Our Daily Bread and Heartlight read themselves, others via a click-to-place
Listen; ⌘+/− zoom per site. Code: `src/website.ts`, `src/WebPage.tsx`,
`src-tauri/src/website.rs`, `src-tauri/src/frame.js`. Check:
`website::tests::same_address_in_the_front_end`, `tests::a_busy_site_is_asked_again`,
`tests::frame_headers_are_the_last_responses`.
**QTM-11** Worship songs: the assistant picks 1–5 per step from the Music library, praise/
worship/either, only Christian-genre files, none repeated within 14 days; a card says why
each fits; without an assistant, random. Code: `src/worship.ts`, `src/music.ts`,
`src/localMusic.ts`. Check: scene `worship`; `manual:`.
**QTM-12** Songs play through Music on macOS and as files on Windows/Linux; a synced phone
plays the same chosen songs. Code: `src-tauri/src/music.rs`, `music_files.rs`,
`src/sync.ts`. Check: `manual:` per OS.
**QTM-13** While a song plays its name and pause sit in the top bar on every screen;
timed lyrics light the sung line (LRCLIB, then file lyrics untimed); no-lyric songs get
flames at tempo; faint pictures come with verses, both switchable in Settings; the bar
shows progress; ⌘. is focus mode; Lyrics brings the words back. Code: `src/lyrics.ts`,
`src/LyricsPage.tsx`, `src/Flames.tsx`, `src/Visions.tsx`. Check: scenes `lyrics`,
`lyrics-focus`.
**QTM-14** The closing verse is the assistant's choice with a card saying why, read after
a countdown (Read now skips); without an assistant, Numbers 6:24–26; as last step it stays
open until Finish; it syncs to phones. Code: `src/closing.ts`. Check: scene `closing`.
**QTM-15** A favourite passage step reads the same passage daily. Code: `src/QuietSteps.tsx`.
Check: `manual:`.
**QTM-16** The daily reminder notifies at the chosen time, only if today isn't read, while
the app runs (including window-closed in the tray). Code: `src-tauri/src/tray.rs`. Check:
`tray::tests::fires_once_in_the_window`, `tray::tests::not_when_off_done_or_malformed`;
scene `reminder`.
**QTM-17** Closing the window keeps the app in the menu bar / notification area; the tray
window shows today's reading, streak/week/plan, Start Quiet time (↩) with audio (⌥↩),
Continue reading, New entry, Search, reminder, Open at login, Open, Settings, Quit, and on
Windows Help and Check for Updates. Code: `src-tauri/src/tray.rs`, `src/TrayWindow.tsx`,
`src/tray.tsx`. Check: scene `tray`.
**QTM-18** ♫ Songs for the chapter: the assistant chooses songs for the chapter being read
(Bible, book or devotional), plays them in Music with words in the reading column, Choose
again and Browse all songs work, and without an assistant songs are random.
Code: `src/ChapterSongs.tsx`, `src/PickedSongs.tsx`, `src/SongsBrowser.tsx`. Check: scene
`chapter-songs`.

## Ask (ASK)

**ASK-1** Ask answers about the passage, word, search results, entry or book in view, from
the user's own library, naming sources and saying when the library has nothing.
Code: `src/Ask.tsx`, `src-tauri/src/assistant/mod.rs`. Check: scene `ask`;
`assistant::tests::the_statement_of_faith_is_in_the_instructions`.
**ASK-2** Ask runs an installed, signed-in tool: Claude Code, Codex, Antigravity or GitHub
Copilot; models group by tool; the newest Claude models appear without an app update.
Code: `src-tauri/src/assistant/{claude,codex,antigravity,copilot}.rs`. Check: scene
`ask-models`; `manual:` with each tool.
**ASK-3** With no tool installed Ask is hidden until one appears in Settings.
Code: `src/Settings.tsx`, `src-tauri/src/assistant/mod.rs` (`look_for`). Check: `manual:`.
**ASK-4** Chats stay on the computer under Recent; opening one returns to where it
started. Code: `src/Ask.tsx`, `src/store.rs`. Check: `manual:`.
**ASK-5** Add to journal saves an answer as an entry; next-question suggestions follow each
answer (→/Tab accepts, switchable off). Code: `src/Ask.tsx`. Check: `manual:`.
**ASK-6** Ask knows the app's own guides ("how do I hide my highlights?").
Code: `src-tauri/src/help.rs`, `src/Ask.tsx`. Check: `manual:`.
**ASK-7** What is sent: the first question carries what's in view; after that only what the
assistant reads. Licensed text can be switched off, swapping to public-domain Bibles and
dropping licensed books. Code: `src-tauri/src/assistant/mod.rs`. Check: `manual:` with
Licensed text off.
**ASK-8** Tools may only read and search — none may change files.
Code: `src-tauri/src/assistant/*.rs` (tool lists). Check:
`assistant::antigravity::tests::agent_lists_only_read_tools`.
**ASK-9** Include my journal is off until turned on; Search my library off sends only the
passage. Code: `src/Settings.tsx`, `src-tauri/src/assistant/mod.rs`. Check: `manual:`.
**ASK-10** Ask waits before an update installs (as does the search index).
Code: `src-tauri/src/updates.rs`, `src-tauri/src/lib.rs`. Check: `manual:`.

## Library (LIB)

**LIB-1** The Library screen lists every module with size, features, ⓘ (description, terms,
folder, build history), In picker, default Bible, commentary and dictionary order, Rescan,
and Show in Files. Code: `src/Library.tsx`, `src-tauri/src/library.rs`. Check: scene
`library`.
**LIB-2** Modules are read from the app's own modules folder, then the built-ins, then
(macOS) e-Sword X's library; the first wins unless "In e-Sword X too" chooses otherwise.
Code: `dirs()` and `chooses_which_copy` in `src-tauri/src/library.rs`. Check:
`library::tests::chooses_which_copy`.
**LIB-3** Read e-Sword X switches that library off; e-Sword X is never needed and never
written. Code: `src-tauri/src/library.rs`. Check: `manual:`.
**LIB-4** e-Sword X is a Mac app: on Linux its folder is never offered.
Code: `dirs()` in `src-tauri/src/library.rs`. Check: `manual:` Linux.
**LIB-5** The six formats are read (`.bbli` `.cmti` `.dcti` `.lexi` `.refi` `.devi`);
maps/timelines and Talmud tractates get their own cards; Windows-encrypted (`.bblx`) and
SWORD modules are not read. Code: `src-tauri/src/library.rs`, `content.rs`. Check:
`library::tests::kinds_from_extensions`.
**LIB-6** A module copied into the modules folder appears after Rescan; a blocked folder is
reported, not swallowed. Code: `src-tauri/src/library.rs`. Check:
`library::tests::a_blocked_folder_is_reported`.
**LIB-7** A module's language is recognised from script, Cyrillic, romanisation or its
words, and Persian told from Arabic, so the Bible menu groups correctly and RTL is right.
Code: `src-tauri/src/library.rs`. Check: `library::tests::language_from_*`,
`library::tests::persian_told_from_arabic`, `library::tests::right_to_left_text`.
**LIB-8** Built modules number verses like the KJV so they line up in Compare.
Code: `tools/core/` builders. Check: `manual:` build one.
**LIB-9** The phone's Library downloads, adds from Files and removes modules.
Code: `mobile/src/`. Check: `manual:`.

## Sync (SYN)

**SYN-1** Pairing: a code shown for 2 minutes while Settings is open, five wrong tries
burn it, and until a device is paired or a code shows the computer listens for nothing.
Code: `src-tauri/src/sync.rs`, `sync_crypto.rs`. Check:
`sync_crypto::tests::pairing_agrees_only_with_the_same_code`, `sync::tests::only_the_home_network`.
**SYN-2** Sync is encrypted end to end; devices paired before encryption are dropped.
Code: `src-tauri/src/sync_crypto.rs`. Check:
`sync_crypto::tests::sealed_opens_only_with_its_key_and_purpose`,
`sync::tests::devices_paired_before_encryption_are_dropped`,
`sync_crypto::tests::hex_round_trips`.
**SYN-3** Synced: bookmarks, highlights, journal, prayer list, plans with ticks and steps,
devotional sites, Recent and the chapter per book. Code: `src/sync.ts`,
`src-tauri/src/sync.rs`. Check: `tools/sync_test.ts`.
**SYN-4** Later change wins; a journal entry changed in two places is kept twice (the
phone's titled "(from iPhone)"); only in-app deletes propagate. Code: `src/sync.ts`.
Check: `tools/sync_test.ts`.
**SYN-5** A phone's change reaches other phones through the computer; the closing verse and
chosen songs go with it. Code: `src/sync.ts`. Check: `manual:` two devices.
**SYN-6** Settings › Phones and tablets shows each device's last sync and failures; a dot
on Settings warns (amber failed/over a week, red needs you) and opens the section.
Code: `src/syncStatus.ts`, `src/syncDevices.ts`. Check: `manual:`.
**SYN-7** Changing the journal folder moves phones' entries into the new folder.
Code: `src-tauri/src/journal.rs`, `sync.rs`. Check: `manual:`.

## Settings (SET)

**SET-1** Settings' sections in order: Appearance, Bibles, Highlights, Listening, Journal,
AI assistant, Quiet time, Phones and tablets, then version/licence/Website/Check for
Updates. Code: `src/Settings.tsx`. Check: scene `settings-language`; `manual:` scroll.
**SET-2** Appearance: theme, language, reading font and size, red words, English under
Greek/Hebrew words, copying verse numbers, verse/paragraph layout. Code: `src/Settings.tsx`,
`src/state.tsx`. Check: `manual:`.
**SET-3** Settings persist across restarts and merge defaults for keys an older version
never wrote. Code: `src-tauri/src/store.rs`, `src/state.tsx`. Check:
`store::tests::round_trip_and_names`, `store::tests::replaces_folders_whole`,
`store::tests::replace_dir_recovers_an_interrupted_swap`.
**SET-4** Bibles: default, up to three favourites, Compare columns, how many modules are
read. Code: `src/Settings.tsx`, `src/biblepref.ts`. Check: `manual:`.
**SET-5** A chosen folder is rejected if relative, containing `..`, or inside the app's own
data. Code: `chosen_dir` in `src-tauri/src/lib.rs`. Check:
`tests::user_folders_are_not_the_apps_own`.

## Languages (I18N)

**I18N-1** The interface switches between English and fifty-four other languages from
Settings, each listed in its own script. Code: `src/i18n.ts`, `src/lang/`,
`src-tauri/src/i18n.rs`. Check: `i18n::tests::translates_fills_placeholders_and_falls_back`,
`tools/i18n_test.ts`, `tools/lang_test.ts`, `python3 tools/i18ncheck.py`; scene
`settings-language`.
**I18N-2** Untouched translations carry a "not yet checked" mark. Code: `src/i18n.ts`.
Check: `manual:`.
**I18N-3** Book names follow the interface language everywhere they show.
Code: `src/booknames.ts`, `src/booknames-data.ts`. Check: `tools/bible_test.ts`; scene
`read-arabic`.
**I18N-4** Changing language switches the default Bible to that language's most-used one
when the library has it. Code: `src/biblepref.ts`. Check: `manual:`.
**I18N-5** Arabic, Hebrew and Syriac mirror the whole layout; each Bible keeps its own
direction. Code: `src/i18n.ts` (rtl), `styles.css`. Check: scenes `read-arabic`,
`interlinear-hebrew`.
**I18N-6** Rust-owned strings (tray, menus, dialogs) translate too. Code:
`src-tauri/src/i18n.rs`. Check: `i18n::tests::translates_fills_placeholders_and_falls_back`.
**I18N-7** The help guides and phone app follow the interface language. Code:
`src/guides.ts`, `mobile/`. Check: `make help`; `manual:` phone.
**I18N-8** Words of faith are consistent per language. Code: `tools/faithwords.py`. Check:
`python3 tools/faithwords.py check`.

## Platform (PLAT)

**PLAT-1** The app runs on macOS (Intel and Apple Silicon), Windows, and Linux (deb, rpm,
AppImage); the phone app on iPhone, iPad and Android. Code: `src-tauri/tauri.conf.json`,
`tauri.linux.conf.json`, `mobile/`. Check: `cargo test --lib` on each; CI.
**PLAT-2** One instance: a second launch focuses the first (Windows single-instance; macOS
reopen). Code: `src-tauri/src/single_instance_win.rs`, `lib.rs`. Check:
`tools/single_instance_burst.py`.
**PLAT-3** The window: macOS keeps traffic lights; Windows draws its own buttons in the
page (drag, double-click maximise, snap layouts via `snap_win.rs`); Linux and macOS render
no page buttons (native decorations). Code: `src/WindowControls.tsx`, `src/keys.ts`,
`snap_win.rs`. Check: `manual:` per OS.
**PLAT-4** Data folders: `%APPDATA%\Two-edged Sword` on Windows,
`~/Library/Application Support/Two-edged Sword` on macOS, `~/.local/share/Two-edged Sword`
(or `$XDG_DATA_HOME`) on Linux; neural models under the Tauri app-data id.
Code: `src-tauri/src/store.rs` (`data_dir`, `bundled`). Check: `store::tests::*`;
`manual:` Linux.
**PLAT-5** The journal defaults to Documents/Two-edged Sword, or home where Documents
doesn't exist (Linux). Code: `journal_default_dir` in `src-tauri/src/lib.rs`. Check:
`manual:` Linux without Documents.
**PLAT-6** Open at Login: macOS login items, Windows Run key, Linux XDG autostart (off for
AppImage mounts). Code: `login_item.rs`, `login_win.rs`, `login_linux.rs`. Check:
`manual:` per OS.
**PLAT-7** Keeping the display awake while reading aloud: caffeinate (macOS),
SetThreadExecutionState (Windows), systemd-inhibit and Ok without systemd (Linux).
Code: `keep_awake` in `src-tauri/src/lib.rs`. Check: `manual:` per OS.
**PLAT-8** Media keys and Now Playing: macOS and Windows post playback state; Linux has no
shared place, so state goes nowhere and in-window controls still work.
Code: `media.rs`, `media_win.rs`, `media_linux.rs`. Check: `manual:`.
**PLAT-9** The Ask CLI is found through /bin/zsh on macOS and $SHELL (bash by default)
elsewhere. Code: `look_for` in `src-tauri/src/assistant/mod.rs`. Check: `manual:` Linux.
**PLAT-10** The computer's name for Sync: COMPUTERNAME/HOSTNAME, the Mac's local name, or
the Linux hostname (ignoring "localhost"). Code: `computer_name` in `src-tauri/src/sync.rs`.
Check: `manual:`.
**PLAT-11** Screenshot mode (scenes) is macOS only; elsewhere it is never a scene.
Code: `src-tauri/src/screenshot.rs`, `other.rs`. Check: `help::tests::writes_the_guides_without_screenshots`.
**PLAT-12** A process that runs too long is killed rather than hanging the app.
Code: `src-tauri/src/process.rs`. Check: `process::tests::returns_output_or_kills_when_too_slow`.
**PLAT-13** Off macOS the AppKit modules are stood in for by `other.rs` and the
`*_linux.rs` modules, so nothing calls AppKit on Windows or Linux. Code: `lib.rs` cfg
selects. Check: `cargo check --target x86_64-pc-windows-msvc` / Linux build.

## Updates (UPD)

**UPD-1** The app checks once a day and soon after opening; a new version is announced when
the window is next in front. Code: `src-tauri/src/updates.rs`, `src/Update.tsx`. Check:
`manual:`; a one-off screenshot scene can show the prompt with a fixture `update` offer.
**UPD-2** Install and Restart / Later (asked again next day) / Skip This Version; Esc is
Later. Code: `src/Update.tsx`. Check: `manual:`.
**UPD-3** Installing shows download progress, saves work, restarts; Windows reopens the
app. Code: `src/Update.tsx`, `updates.rs`. Check: `manual:`.
**UPD-4** Check for Updates… (Settings foot, tray menu) checks at once. Code:
`src/Settings.tsx`, `src-tauri/src/tray.rs`. Check: `manual:`.
**UPD-5** An update waits while Ask is answering or the index builds. Code: `updates.rs`,
`lib.rs`. Check: `manual:`.

## Licence and sources (PRV)

**PRV-1** The app is GPL-3.0-or-later; every source file carries the licence header.
Code: `LICENSE`, file headers. Check: `manual:` spot check; CI lint.
**PRV-2** Built-in modules' terms are honest in each module's ⓘ; the three non-commercial
ones are named in the docs and left out of any build that's sold. Code: `tools/core/`,
`docs/features.md`. Check: `manual:` read the table.
**PRV-3** Neural voices' licences (Apache 2.0, MIT, CC BY, CC0, OpenRAIL-M…) are listed
with sources and pinned revisions. Code: `tools/get-models.py`, `docs/development.md`.
Check: `neural::tests::every_part_is_pinned_to_a_known_source`.
**PRV-4** e-Sword modules are never copied or bundled. Code: `library.rs` (read-only).
Check: `manual:`.
**PRV-5** Nothing the user writes is sent anywhere except to the Ask tools they set up;
"your words" analysis runs on the computer. Code: `assistant/`, `study.rs`. Check:
`manual:` with a network trace.

---

## Coverage notes

Checked automatically today: GEN-1/2, NAV-2/5/7, READ-9/11/17, STU-4/6/7/8/11, MSS-3/9,
LIS-6/7/12, JRN-1/4/5/6/10/12/13/15/16/17, PRA-5, QTM-1/2/3/5/10/16, ASK-1/2/8,
LIB-2/5/6/7, SYN-1/2/3/4, SET-3/5, I18N-1/3/6/8, PLAT-2/11/12, PRV-3.

`manual:` everywhere else. Since then the headless ones have landed: an invented fixture
module library (`library::fixture`) lets `content`, `search` and `index` tests run on any
machine (`content::fixture_tests`, `search::fixture_tests`, `index::tests::the_fixture_*`),
`tools/spoken_test.ts` and `tools/prayer_test.ts` join the node suites, and `updates.rs`
and the assistant's file naming have unit tests. What stays manual needs a real machine:
`wordAt.ts` (hit-testing needs a laid-out DOM), `state.tsx` (React), the updater's install
path, and everything that needs ears, eyes or a mouse.
