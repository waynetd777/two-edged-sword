// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

const COMMANDS: &[&str] = &[
    "allow_rotation",
    "speak",
    "speech_pause",
    "speech_resume",
    "speech_stop",
    "speech_sleep",
    "voices",
    "bundled_dir",
    "inbox_dir",
    "pick_modules",
    "discover",
    "say",
    "voice_for",
    "speech_settings",
    "tap",
    "splash_drawn",
    "open_web",
    "keep_awake",
    "play_songs",
    "music",
    "ask_music_access",
    // addPluginListener in the app goes through these (the "speech" events).
    "register_listener",
    "remove_listener",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).ios_path("ios").android_path("android").build();
}
