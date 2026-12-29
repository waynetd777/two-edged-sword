// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! Open at Login on Linux, as login_item.rs is on macOS and login_win.rs on Windows: an autostart
//! entry in ~/.config/autostart (the XDG standard the desktops read), started with --login so it
//! stays in the notification area (login_launch::probe).

use std::path::PathBuf;

/// What a launch from the autostart entry is started with.
pub const ARG: &str = "--login";

#[derive(PartialEq, Clone, Copy, Debug)]
pub enum Status {
    Enabled,
    NotRegistered,
    /// Never on Linux: macOS's "approve it in System Settings".
    RequiresApproval,
}

impl Status {
    pub fn is_on(self) -> bool {
        self == Status::Enabled
    }
}

/// The entry's file. An app run from inside an AppImage sits on a temporary mount whose name
/// changes every launch, so an entry pointing at it would rot; there Open at Login is off.
fn file() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    if exe.to_string_lossy().contains("/.mount_") {
        return None;
    }
    let config = std::env::var_os("XDG_CONFIG_HOME").map(PathBuf::from).unwrap_or_else(|| crate::store::home().join(".config"));
    Some(config.join("autostart").join("com.wayned.two-edged-sword.desktop"))
}

/// The Exec line the entry should hold: this copy of the app, quoted.
fn exec() -> Option<String> {
    Some(format!("\"{}\" {ARG}", std::env::current_exe().ok()?.display()))
}

pub fn available() -> bool {
    file().is_some()
}

/// Enabled when the entry starts this copy of the app.
pub fn status() -> Status {
    let (Some(path), Some(want)) = (file(), exec()) else { return Status::NotRegistered };
    match std::fs::read_to_string(&path) {
        Ok(text) if text.lines().any(|l| l.trim() == format!("Exec={want}")) => Status::Enabled,
        _ => Status::NotRegistered,
    }
}

pub fn set(on: bool) -> Status {
    let Some(path) = file() else { return Status::NotRegistered };
    if on {
        let Some(want) = exec() else { return Status::NotRegistered };
        let _ = std::fs::create_dir_all(path.parent().unwrap());
        let text = format!(
            "[Desktop Entry]\nType=Application\nName=Two-edged Sword\nComment=Read Scripture, take notes, pray\nExec={want}\nTerminal=false\n"
        );
        if std::fs::write(&path, text).is_err() {
            return Status::NotRegistered;
        }
    } else {
        let _ = std::fs::remove_file(&path);
    }
    status()
}

/// macOS's Login Items settings; Linux needs no approval, so there's nothing to open.
pub fn open_settings() {}
