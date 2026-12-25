// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! Media keys and Now Playing (media.rs on macOS, media_win.rs on Windows): Linux desktops have
//! no shared place an app can post what it's playing to, so the state goes nowhere and the page's
//! media controls keep working inside the window.

use tauri::AppHandle;

/// What is being read and whether it is playing: nowhere to tell, so nothing.
#[tauri::command]
pub fn media_state(_app: AppHandle, _title: Option<String>, _playing: bool) {}
