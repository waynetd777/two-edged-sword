// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// English source strings for the settings cluster (see docs/development.md › Translations).
import type { Dict } from "../../i18n";

const settings: Dict = {
  // Settings.tsx — the screen and its sections (the section titles' slugs are the help anchors, Section's id)
  Appearance: "Appearance",
  Theme: "Theme",
  "Match {os}": "Match {os}",
  Light: "Light",
  Dark: "Dark",
  Language: "Language",
  "The interface language; Arabic and Hebrew read right to left.": "The interface language; Arabic and Hebrew read right to left.",
  "Reading font": "Reading font",
  "Reading text size": "Reading text size",
  "Words of Jesus in red": "Words of Jesus in red",
  "Greek and Hebrew Bibles": "Greek and Hebrew Bibles",
  "For those with Strong's numbers but no English of their own, such as Hebrew OT+ and Greek NT BYZ+: each word's commonest rendering in the KJV, from your concordance.":
    "For those with Strong's numbers but no English of their own, such as Hebrew OT+ and Greek NT BYZ+: each word's commonest rendering in the KJV, from your concordance.",
  "English under each word": "English under each word",
  "Copying verses": "Copying verses",
  "⌘C or Copy on the verse toolbar. The reference and translation always go on the last line.":
    "⌘C or Copy on the verse toolbar. The reference and translation always go on the last line.",
  "Include verse numbers": "Include verse numbers",
  "Show verses as": "Show verses as",
  "One per line": "One per line",
  Paragraphs: "Paragraphs",
  Bibles: "Bibles",
  "Default translation": "Default translation",
  "Favourite translations": "Favourite translations",
  "Up to three. Buttons to the left of Paragraph and Verse in the reader switch to them.":
    "Up to three. Buttons to the left of Paragraph and Verse in the reader switch to them.",
  "Compare starts with": "Compare starts with",
  "Change them on the Compare screen.": "Change them on the Compare screen.",
  "Checked for new modules each time the app opens, or press Rescan on the Library screen.":
    "Checked for new modules each time the app opens, or press Rescan on the Library screen.",
  "{n} module · read-only": { one: "{n} module · read-only", other: "{n} modules · read-only" },
  Highlights: "Highlights",
  "Colour names": "Colour names",
  "What each colour stands for, such as a theme. The highlight pickers show the names; leave one blank to keep the colour's own name.":
    "What each colour stands for, such as a theme. The highlight pickers show the names; leave one blank to keep the colour's own name.",
  "Name for {colour}": "Name for {colour}",
  Listening: "Listening",
  Voice: "Voice",
  "Natural (needs internet)": "Natural (needs internet)",
  "Neural (offline)": "Neural (offline)",
  "Built-in (offline)": "Built-in (offline)",
  "Natural offline voices": "Natural offline voices",
  "Kokoro speaks English, Chinese, Spanish, French, Italian, Japanese, Portuguese and Hindi without the internet. Downloaded once; then choose a voice above.":
    "Kokoro speaks English, Chinese, Spanish, French, Italian, Japanese, Portuguese and Hindi without the internet. Downloaded once; then choose a voice above.",
  "Downloading… {pct}%": "Downloading… {pct}%",
  Download: "Download",
  "More voices: System Settings › Accessibility › Spoken Content › System Voice › Manage Voices.":
    "More voices: System Settings › Accessibility › Spoken Content › System Voice › Manage Voices.",
  "More voices: Windows Settings › Time & language › Speech › Add voices.":
    "More voices: Windows Settings › Time & language › Speech › Add voices.",
  "Hebrew voice": "Hebrew voice",
  "For the Hebrew Bibles and the Targums. macOS's Hebrew voices (Carmit) speak the modern pronunciation.":
    "For the Hebrew Bibles and the Targums. macOS's Hebrew voices (Carmit) speak the modern pronunciation.",
  "For the Hebrew Bibles and the Targums. Windows' Hebrew voice (Asaf) speaks the modern pronunciation.":
    "For the Hebrew Bibles and the Targums. Windows' Hebrew voice (Asaf) speaks the modern pronunciation.",
  "Greek voice": "Greek voice",
  "For the Greek Bibles. macOS's Greek voices (Melina) speak the modern pronunciation.":
    "For the Greek Bibles. macOS's Greek voices (Melina) speak the modern pronunciation.",
  "For the Greek Bibles. Windows' Greek voice (Stefanos) speaks the modern pronunciation.":
    "For the Greek Bibles. Windows' Greek voice (Stefanos) speaks the modern pronunciation.",
  "Latin voice": "Latin voice",
  "For the Latin Vulgates. An Italian voice ({names}) says Church Latin the way it is said.":
    "For the Latin Vulgates. An Italian voice ({names}) says Church Latin the way it is said.",
  Pronunciations: "Pronunciations",
  "Words the voices say wrong, written the way they say them right — one “word = how to say it” per line.":
    "Words the voices say wrong, written the way they say them right — one “word = how to say it” per line.",
  Speed: "Speed",
  "While reading aloud": "While reading aloud",
  "Highlight each word": "Highlight each word",
  "Continue into the next chapter": "Continue into the next chapter",
  "Continue into the next journal entry": "Continue into the next journal entry",
  "Read verse numbers": "Read verse numbers",
  "While a song plays": "While a song plays",
  "Behind the words on the Lyrics page, in the artwork's colours.": "Behind the words on the Lyrics page, in the artwork's colours.",
  "Show pictures: a cross, a dove, stars and more": "Show pictures: a cross, a dove, stars and more",
  "Show a verse beneath each picture": "Show a verse beneath each picture",
  "Verses from": "Verses from",
  "A picture whose verse isn't in this Bible is shown without one.": "A picture whose verse isn't in this Bible is shown without one.",
  "Save journal to": "Save journal to",
  "One Markdown file per month, e.g. 2026-09.md. Choose a folder your Markdown notes app (such as Brainstead) uses, and the entries show there too.":
    "One Markdown file per month, e.g. 2026-09.md. Choose a folder your Markdown notes app (such as Brainstead) uses, and the entries show there too.",
  "Change…": "Change…",
  "Use default": "Use default",
  "Show notes beside verses": "Show notes beside verses",
  "Check grammar": "Check grammar",
  "With spelling, by macOS: a blue underline, and a click explains it.":
    "With spelling, by macOS: a blue underline, and a click explains it.",
  "With spelling, by Harper, on this PC: a blue underline, and a click explains it.":
    "With spelling, by Harper, on this PC: a blue underline, and a click explains it.",
  "AI assistant": "AI assistant",
  "Checking…": "Checking…",
  "Found · {version}": "Found · {version}",
  "version unknown": "version unknown",
  " · no models: run it once in Terminal to sign in": " · no models: run it once in Terminal to sign in",
  "Not installed": "Not installed",
  "Install Claude Code, Codex, Antigravity or GitHub Copilot and sign in, and Ask appears throughout the app. Until then it stays hidden.":
    "Install Claude Code, Codex, Antigravity or GitHub Copilot and sign in, and Ask appears throughout the app. Until then it stays hidden.",
  "Default model": "Default model",
  "Search my library": "Search my library",
  "In a chat about a passage, the assistant can search every commentary on it, the lexicon entries for its words, your dictionaries and your other Bibles, and does when the question calls for them.":
    "In a chat about a passage, the assistant can search every commentary on it, the lexicon entries for its words, your dictionaries and your other Bibles, and does when the question calls for them.",
  "Include my journal": "Include my journal",
  "With Search my library on, a chat about a passage can also draw on your journal entries linked to it: your prayers, notes and sermons. They go to the AI (Anthropic, OpenAI or Google) with your questions.":
    "With Search my library on, a chat about a passage can also draw on your journal entries linked to it: your prayers, notes and sermons. They go to the AI (Anthropic, OpenAI or Google) with your questions.",
  "Suggest a next question": "Suggest a next question",
  "After each answer, the assistant reads the last few questions and answers and offers a follow-up in the empty box; → or Tab types it in. It's one more call to the assistant per answer.":
    "After each answer, the assistant reads the last few questions and answers and offers a follow-up in the empty box; → or Tab types it in. It's one more call to the assistant per answer.",
  "Licensed text": "Licensed text",
  "When off, no copyrighted module's text is sent: questions about the NIV, ESV and other licensed Bibles send public-domain text instead, and licensed commentaries, lexicons, dictionaries and books are left out.":
    "When off, no copyrighted module's text is sent: questions about the NIV, ESV and other licensed Bibles send public-domain text instead, and licensed commentaries, lexicons, dictionaries and books are left out.",
  "Allow their text to be sent": "Allow their text to be sent",
  Chats: "Chats",
  "Kept on this {machine}. Delete one from the Recent menu on any Ask card.":
    "Kept on this {machine}. Delete one from the Recent menu on any Ask card.",
  "{n} chat": { one: "{n} chat", other: "{n} chats" },
  "all {n} chat": { one: "all {n} chat", other: "all {n} chats" },
  "Delete all chats": "Delete all chats",
  "Daily reminder": "Daily reminder",
  "A notification at this time if today's reading isn't done. The app keeps running in the menu bar after its window is closed; it can't remind you once you quit it.":
    "A notification at this time if today's reading isn't done. The app keeps running in the menu bar after its window is closed; it can't remind you once you quit it.",
  "A notification at this time if today's reading isn't done. The app keeps running in the notification area after its window is closed; it can't remind you once you quit it.":
    "A notification at this time if today's reading isn't done. The app keeps running in the notification area after its window is closed; it can't remind you once you quit it.",
  "Remind me": "Remind me",
  "When I fall behind": "When I fall behind",
  "Ask me each time": "Ask me each time",
  "Move the rest later": "Move the rest later",
  "Skip the missed readings": "Skip the missed readings",
  "Phones and tablets": "Phones and tablets",
  Forget: "Forget",
  "Pair another": "Pair another",
  "Pair a phone or tablet": "Pair a phone or tablet",
  "Bookmarks, highlights, reading plans, Recent and your place in each book sync with the phone app whenever it's on the same Wi-Fi as this computer.":
    "Bookmarks, highlights, reading plans, Recent and your place in each book sync with the phone app whenever it's on the same Wi-Fi as this computer.",
  "In the phone app, go to More › Settings › Sync and enter": "In the phone app, go to More › Settings › Sync and enter",
  "(for “{name}”). It works for 2 minutes, while this is open.": "(for “{name}”). It works for 2 minutes, while this is open.",
  "If the phone doesn't find this computer, enter its address:": "If the phone doesn't find this computer, enter its address:",
  "Show a pairing code": "Show a pairing code",
  "That code was entered wrongly too many times, so it no longer works. Show a new one to try again.":
    "That code was entered wrongly too many times, so it no longer works. Show a new one to try again.",
  "The pairing code has run out. Show a new one to pair.": "The pairing code has run out. Show a new one to pair.",
  "Two-edged Sword {version} (build {build})": "Two-edged Sword {version} (build {build})",
  "Free software under the GNU General Public License, version 3 or later":
    "Free software under the GNU General Public License, version 3 or later",
  "Open the Two-edged Sword website": "Open the Two-edged Sword website",
  Website: "Website",
  "Check for Updates…": "Check for Updates…",
  "Remove {name}": "Remove {name}",
  Remove: "Remove",
  Add: "Add",
  "None yet": "None yet",
  // syncStatus.ts — how each paired device's last sync went
  "just now": "just now",
  "{n} min ago": { one: "{n} min ago", other: "{n} min ago" },
  "{n} h ago": { one: "{n} h ago", other: "{n} h ago" },
  "{n} day ago": { one: "{n} day ago", other: "{n} days ago" },
  "Failed {when}: {error}": "Failed {when}: {error}",
  "Synced {when} · {sent} sent, {received} received": "Synced {when} · {sent} sent, {received} received",
  "Not synced yet": "Not synced yet",
  "Not synced for {n} day": { one: "Not synced for {n} day", other: "Not synced for {n} days" },
  "Not synced since it was paired {when}": "Not synced since it was paired {when}",
  // state.tsx — what the journal and sync tell the user when they can't work
  "Couldn't read Settings, so the journal's folder isn't known. The journal isn't shown or saved until the app is restarted.":
    "Couldn't read Settings, so the journal's folder isn't known. The journal isn't shown or saved until the app is restarted.",
  "Couldn't read the journal: {error}": "Couldn't read the journal: {error}",
  "The journal's folder isn't known yet.": "The journal's folder isn't known yet.",
  "Couldn't read your saved data — changes this session won't be saved":
    "Couldn't read your saved data — changes this session won't be saved",
  "The computer couldn't sync.": "The computer couldn't sync.",
  "The computer couldn't read what the phone sent.": "The computer couldn't read what the phone sent.",
  "The computer couldn't read its sync records, so nothing was synced.":
    "The computer couldn't read its sync records, so nothing was synced.",
  "The computer couldn't read its saved data, so nothing was synced.": "The computer couldn't read its saved data, so nothing was synced.",
  "Two-edged Sword on the computer is still starting. Try again in a moment.":
    "Two-edged Sword on the computer is still starting. Try again in a moment.",
  "The computer couldn't read its journal, so nothing was synced.": "The computer couldn't read its journal, so nothing was synced.",
  "The computer couldn't save its journal, so the sync wasn't finished: {error}":
    "The computer couldn't save its journal, so the sync wasn't finished: {error}",
  "Bookmark removed": "Bookmark removed",
  "Removed from Recent": "Removed from Recent",
};

export default settings;
