// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

// Off macOS the AppKit parts are stood in for: Windows by other.rs, Linux by other.rs and the
// *_linux.rs modules.
#![cfg_attr(not(target_os = "macos"), allow(dead_code, unused_imports, unused_variables))]

mod assistant;
// ONNX Runtime has no builds for Intel Macs (Cargo.toml), so neither are these.
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
mod blue;
mod books;
mod content;
#[cfg(any(windows, target_os = "macos", target_os = "linux"))]
mod grammar;
mod help;
mod i18n;
mod index;
mod journal;
mod kjv_words;
mod library;
#[cfg(target_os = "macos")]
mod login_item;
#[cfg(windows)]
#[path = "login_win.rs"]
mod login_item;
#[cfg(target_os = "linux")]
#[path = "login_linux.rs"]
mod login_item;
#[cfg(target_os = "macos")]
mod login_launch;
#[cfg(target_os = "macos")]
mod media;
#[cfg(windows)]
#[path = "media_win.rs"]
mod media;
#[cfg(target_os = "linux")]
#[path = "media_linux.rs"]
mod media;
mod music;
// The Music folder's files, played by the page: there's no Music app to drive on either.
#[cfg(any(windows, target_os = "linux"))]
mod music_files;
mod neural;
mod pdf;
#[cfg(target_os = "macos")]
mod platform;
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
mod pocket;
mod process;
#[cfg(target_os = "macos")]
mod screenshot;
mod search;
#[cfg(windows)]
mod single_instance_win;
#[cfg(windows)]
mod snap_win;
#[cfg(target_os = "macos")]
mod spell;
#[cfg(windows)]
#[path = "spell_win.rs"]
mod spell;
#[cfg(target_os = "linux")]
#[path = "spell_linux.rs"]
mod spell;
mod store;
mod study;
mod sync;
mod sync_crypto;
mod tray;
#[cfg(target_os = "macos")]
mod tts;
mod updates;
mod website;

#[cfg(not(target_os = "macos"))]
mod other;
#[cfg(not(target_os = "macos"))]
use other::{login_launch, platform, screenshot, tts};

use library::{Kind, Library, ModuleInfo};
use serde::Serialize;
use std::path::PathBuf;
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_window_state::{AppHandleExt, StateFlags};

/// Everything except VISIBLE: the window is created hidden and shown once its background is
/// painted, so restoring visibility would undo that. Nor DECORATIONS: the main window has none on
/// Windows (`setup`), and a state saved while it still had them would put the native title bar back.
const STATE_FLAGS: StateFlags = StateFlags::all().difference(StateFlags::VISIBLE.union(StateFlags::DECORATIONS));

struct AppState {
    /// Replaced wholesale by `rescan_library` when modules are added.
    lib_cell: std::sync::RwLock<Arc<Library>>,
    data: PathBuf,
    running: Arc<assistant::Running>,
    index: Arc<index::Index>,
}

impl AppState {
    fn lib(&self) -> Arc<Library> {
        self.lib_cell.read().map(|l| l.clone()).unwrap_or_else(|e| e.into_inner().clone())
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct LibraryInfo {
    /// The folders read, in order.
    dirs: Vec<LibraryDir>,
    modules: Vec<ModuleInfo>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct LibraryDir {
    source: library::Source,
    path: String,
    found: bool,
    /// It is there, but the system wouldn't let the app read it.
    blocked: bool,
}

impl LibraryInfo {
    fn of(lib: &Library) -> LibraryInfo {
        let dirs = lib
            .dirs
            .iter()
            .map(|(source, p)| LibraryDir {
                source: *source,
                path: p.to_string_lossy().to_string(),
                found: p.is_dir(),
                blocked: lib.blocked.contains(source),
            })
            .collect();
        LibraryInfo { dirs, modules: lib.modules.clone() }
    }
}

/// Settings › readEsword (the frontend's settings document), on unless turned off.
fn read_esword(data: &std::path::Path) -> bool {
    store::read(data, "settings").ok().and_then(|v| v.get("readEsword").and_then(|b| b.as_bool())).unwrap_or(true)
}

/// Settings › eswordCopies: the modules ("commentary:wesley") to read from e-Sword's library where
/// the app has its own copy too. None by default: the app's are read.
fn esword_copies(data: &std::path::Path) -> std::collections::HashSet<String> {
    let v = store::read(data, "settings").ok();
    let list = v.as_ref().and_then(|v| v.get("eswordCopies")).and_then(|l| l.as_array());
    list.map(|l| l.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default()
}

#[tauri::command]
fn library_info(st: State<AppState>) -> LibraryInfo {
    LibraryInfo::of(&st.lib())
}

/// Looks for modules again (after new ones are added), reading e-Sword's folder or not as
/// `esword` says, and e-Sword's copies of the modules in `esword_copies`; or as the saved settings
/// say without them.
#[tauri::command]
async fn rescan_library(st: State<'_, AppState>, esword: Option<bool>, esword_copies: Option<Vec<String>>) -> Result<LibraryInfo, String> {
    let dirs = library::dirs(esword.unwrap_or_else(|| read_esword(&st.data)));
    let copies = esword_copies.map(|l| l.into_iter().collect()).unwrap_or_else(|| self::esword_copies(&st.data));
    let fresh =
        Arc::new(tauri::async_runtime::spawn_blocking(move || Library::scan_choosing(dirs, &copies)).await.map_err(|e| e.to_string())?);
    *st.lib_cell.write().map_err(|e| e.to_string())? = fresh.clone();
    let (lib, index, ask_root) = (fresh.clone(), st.index.clone(), study::root(&st.data));
    std::thread::spawn(move || {
        if let Err(e) = index.update(lib.clone()) {
            eprintln!("search index: {e}");
        }
        study::export_dictionaries(&lib, &ask_root);
    });
    Ok(LibraryInfo::of(&fresh))
}

#[tauri::command(async)]
fn get_chapter(st: State<AppState>, bible: String, book: i64, chapter: i64) -> Result<Vec<content::Verse>, String> {
    content::chapter(&st.lib(), &bible, book, chapter)
}

#[tauri::command(async)]
fn bible_notes(st: State<AppState>, bible: String, book: i64, chapter: i64) -> Result<Vec<content::BibleNote>, String> {
    content::bible_notes(&st.lib(), &bible, book, chapter)
}

#[tauri::command(async)]
fn get_passages(st: State<AppState>, bible: String, ranges: Vec<content::Range>) -> Result<Vec<content::Passage>, String> {
    content::passages(&st.lib(), &bible, &ranges)
}

#[tauri::command(async)]
fn chapter_sizes(st: State<AppState>, bible: String) -> Result<Vec<(i64, i64, i64)>, String> {
    content::chapter_sizes(&st.lib(), &bible)
}

#[tauri::command(async)]
fn commentary_ranges(st: State<AppState>, module: String) -> Result<Vec<content::VerseRange>, String> {
    content::commentary_ranges(&st.lib(), &module)
}

#[tauri::command(async)]
fn get_commentary(st: State<AppState>, module: String, book: i64, chapter: i64, verse: i64) -> Result<content::Commentary, String> {
    content::commentary(&st.lib(), &module, book, chapter, verse)
}

#[tauri::command(async)]
fn get_coverage(st: State<AppState>, book: i64, chapter: i64, verse: i64) -> Vec<content::Coverage> {
    content::coverage(&st.lib(), book, chapter, verse)
}

#[tauri::command(async)]
fn get_article(st: State<AppState>, kind: Kind, module: String, topic: String) -> Result<Option<content::Article>, String> {
    content::article(&st.lib(), kind, &module, &topic)
}

#[tauri::command(async)]
fn find_topics(st: State<AppState>, word: String) -> Vec<content::TopicHit> {
    content::find_topics(&st.lib(), &word, 8)
}

#[tauri::command(async)]
fn list_topics(st: State<AppState>, kind: Kind, module: String, prefix: String, limit: usize) -> Result<Vec<String>, String> {
    content::topics(&st.lib(), kind, &module, &prefix, limit)
}

#[tauri::command(async)]
fn reference_titles(st: State<AppState>, module: String) -> Result<Vec<String>, String> {
    content::reference_titles(&st.lib(), &module)
}

#[tauri::command(async)]
fn strongs_by_book(st: State<AppState>, bible: String, number: String) -> Result<Vec<(i64, i64)>, String> {
    content::strongs_by_book(&st.lib(), &bible, &number)
}

#[tauri::command(async)]
fn strongs_for_word(st: State<AppState>, bible: String, word: String) -> Result<Vec<content::WordNumber>, String> {
    content::strongs_for_word(&st.lib(), &bible, &word)
}

#[tauri::command(async)]
fn strongs_for_orig_word(st: State<AppState>, bible: String, word: String) -> Result<Vec<content::WordNumber>, String> {
    content::strongs_for_orig_word(&st.lib(), &bible, &word)
}

#[tauri::command(async)]
fn translit_search(st: State<AppState>, lexicon: String, query: String, limit: usize) -> Result<Vec<content::TranslitHit>, String> {
    content::translit_search(&st.lib(), &lexicon, &query, limit)
}

#[tauri::command(async)]
fn strongs_verses(
    st: State<AppState>,
    bible: String,
    number: String,
    book: Option<i64>,
    limit: usize,
) -> Result<Vec<content::VerseHit>, String> {
    content::strongs_verses(&st.lib(), &bible, &number, book, limit)
}

#[tauri::command]
async fn search(st: State<'_, AppState>, query: search::Query) -> Result<search::Results, String> {
    let lib = st.lib().clone();
    let ix = st.index.clone();
    tauri::async_runtime::spawn_blocking(move || search::run(&lib, Some(&ix), &query)).await.map_err(|e| e.to_string())?
}

#[tauri::command]
fn index_progress(st: State<AppState>) -> index::Progress {
    st.index.progress()
}

/// Hides the mouse pointer until it next moves, as video players do. macOS keeps it hidden through
/// the page scrolling or changing under it, which a CSS cursor and the window's own setting don't.
/// Remembers the interface language for the strings Rust shows itself (src-tauri/src/i18n.rs):
/// the page sends it whenever the Language setting changes, as src/i18n.ts switches.
#[tauri::command]
fn set_language(lang: String) {
    i18n::set_lang(&lang);
}

#[tauri::command]
fn hide_pointer(app: AppHandle) {
    #[cfg(target_os = "macos")]
    let _ = app.run_on_main_thread(|| objc2_app_kit::NSCursor::setHiddenUntilMouseMoves(true));
}

#[tauri::command(async)]
fn store_read(st: State<AppState>, name: String) -> Result<serde_json::Value, String> {
    // After the page's writes sent before it (store_write).
    store::writes_done();
    store::read(&st.data, &name)
}

#[tauri::command(async)]
fn variances_read(st: State<AppState>, name: String) -> Result<serde_json::Value, String> {
    store::variances(&st.data, &name)
}

/// Settings › Phones and tablets: a pairing code, the devices paired, and forgetting one.
#[tauri::command]
fn sync_pair_code(s: State<Arc<sync::Sync>>) -> Result<(String, String, u16, String), String> {
    let code = s.inner().new_code()?;
    Ok((code, sync::computer_name(), s.port(), sync::local_ip()))
}

/// The pairing code no longer shown (Settings closed): it stops working at once.
#[tauri::command]
fn sync_cancel_code(s: State<Arc<sync::Sync>>) {
    s.inner().cancel_code();
}

#[tauri::command]
fn sync_devices(s: State<Arc<sync::Sync>>) -> serde_json::Value {
    serde_json::to_value(s.infos()).unwrap_or_default()
}

#[tauri::command]
fn sync_forget(s: State<Arc<sync::Sync>>, id: String) {
    s.inner().forget(&id);
}

/// The page takes up a device's sync before changing anything: false if it's too late (the device was
/// told it failed, or has been forgotten), and then it changes nothing.
#[tauri::command]
fn sync_claim(s: State<Arc<sync::Sync>>, rid: u64) -> bool {
    s.claim(rid)
}

/// The page's merge of a device's sync (src/syncHub.ts), sent back to it.
#[tauri::command]
fn sync_reply(s: State<Arc<sync::Sync>>, rid: u64, merged: serde_json::Value) {
    s.reply(rid, merged);
}

/// Queued for the store's writer thread rather than written here, on the window's thread: in the
/// order sent, which running each write on a thread of its own wouldn't keep.
#[tauri::command]
fn store_write(st: State<AppState>, name: String, value: serde_json::Value) -> Result<(), String> {
    store::write_queued(&st.data, &name, &value)
}

/// The app's version and build number (the Makefile's, the same as CFBundleVersion and the Help
/// Book's; "dev" outside a release build), for Settings.
#[tauri::command]
fn app_version(app: AppHandle) -> (String, String) {
    (app.package_info().version.to_string(), option_env!("TES_BUILD").unwrap_or("dev").to_string())
}

/// The journal's folder unless Settings names another.
#[tauri::command]
fn journal_default_dir() -> String {
    // Linux only promises a home folder; XDG suggests Documents but nobody must provide it.
    #[cfg(target_os = "linux")]
    let docs = {
        let d = store::home().join("Documents");
        if d.is_dir() {
            d
        } else {
            store::home()
        }
    };
    #[cfg(not(target_os = "linux"))]
    let docs = store::home().join("Documents");
    docs.join("Two-edged Sword").to_string_lossy().to_string()
}

/// A folder the user chose: an absolute path with no `..` in it, and not in the app's own data
/// folder (settings, chats, the search index), which only the app writes.
fn chosen_dir(dir: &str) -> Result<PathBuf, String> {
    let p = PathBuf::from(dir);
    if !p.is_absolute() || p.components().any(|c| c == std::path::Component::ParentDir) || in_app_data(&p) {
        return Err(format!("not a usable folder: {dir}"));
    }
    Ok(p)
}

/// Whether `p` is in the app's data folder, followed through links and ignoring case, as the disk does.
fn in_app_data(p: &std::path::Path) -> bool {
    let real = |p: &std::path::Path| {
        // The deepest part that exists, resolved, with the rest after it.
        let mut base = p.to_path_buf();
        let mut rest = Vec::new();
        while !base.exists() {
            let Some(name) = base.file_name().map(|n| n.to_os_string()) else { break };
            rest.push(name);
            base.pop();
        }
        let mut r = std::fs::canonicalize(&base).unwrap_or(base);
        r.extend(rest.iter().rev());
        PathBuf::from(r.to_string_lossy().to_lowercase())
    };
    // Path's starts_with goes part by part, whatever the separator.
    real(p).starts_with(real(&store::data_dir()))
}

// The journal and file commands run off the main thread: the folder may be on a cloud drive
// such as OneDrive, where reading a file that is only in the cloud first downloads it.
#[tauri::command(async)]
fn journal_list(dir: String) -> Result<Vec<journal::Entry>, String> {
    journal::list(&chosen_dir(&dir)?)
}

#[tauri::command(async)]
fn journal_save(dir: String, entry: journal::Entry) -> Result<(), String> {
    let _saving = store::saving();
    journal::save(&chosen_dir(&dir)?, &entry)
}

// Songs on Windows and Linux (music_files.rs): the Music folder's files, played by the page.
#[cfg(any(windows, target_os = "linux"))]
#[tauri::command(async)]
fn music_files() -> Result<Vec<music_files::FileTrack>, String> {
    music_files::tracks()
}
#[cfg(any(windows, target_os = "linux"))]
#[tauri::command(async)]
fn music_file(path: String) -> Result<tauri::ipc::Response, String> {
    music_files::bytes(&path).map(tauri::ipc::Response::new)
}
#[cfg(any(windows, target_os = "linux"))]
#[tauri::command(async)]
fn music_file_extra(path: String) -> Result<music_files::Extra, String> {
    music_files::extra(&path)
}
/// Where the page's maximise button is (x, y, width, height in physical pixels of the window's
/// client area), so Windows 11 offers its snap layouts over it (snap_win.rs); `None` when it isn't
/// shown (src/WindowControls.tsx).
#[cfg(windows)]
#[tauri::command]
fn window_max_button(window: tauri::WebviewWindow, rect: Option<(i32, i32, i32, i32)>) {
    snap_win::set_max_button(&window, rect);
}

#[cfg(any(windows, target_os = "linux"))]
#[tauri::command(async)]
fn music_file_artwork(path: String) -> Result<tauri::ipc::Response, String> {
    music_files::artwork(&path).map(tauri::ipc::Response::new)
}

// Music: each runs osascript, which can take a moment (and, the first time, waits on the
// permission prompt), so off the main thread.
#[tauri::command(async)]
fn music_tracks() -> Result<Vec<music::Track>, String> {
    music::tracks()
}
#[tauri::command(async)]
fn music_play(ids: Vec<String>) -> Result<usize, String> {
    music::play(&ids)
}
#[tauri::command(async)]
fn music_state() -> Result<music::State, String> {
    music::state()
}
#[tauri::command(async)]
fn music_control(cmd: String) -> Result<(), String> {
    music::control(&cmd)
}
/// Sent as raw bytes (an ArrayBuffer in the page), not a JSON array of numbers.
#[tauri::command(async)]
fn music_artwork() -> Result<tauri::ipc::Response, String> {
    music::artwork().map(tauri::ipc::Response::new)
}

/// While reading aloud, in Quiet time or on a reading screen (awake.ts), the display is kept from
/// sleeping (so the screensaver and lock don't come on) by a `caffeinate`, which ends when they do,
/// or with the app (-w) if it quits first. On Windows the main thread, which this runs on, asks
/// Windows to keep the display on until it says otherwise.
#[tauri::command]
fn keep_awake(on: bool) -> Result<(), String> {
    #[cfg(windows)]
    {
        use windows::Win32::System::Power::{SetThreadExecutionState, ES_CONTINUOUS, ES_DISPLAY_REQUIRED, ES_SYSTEM_REQUIRED};
        let state = if on { ES_CONTINUOUS | ES_DISPLAY_REQUIRED | ES_SYSTEM_REQUIRED } else { ES_CONTINUOUS };
        unsafe { SetThreadExecutionState(state) };
        Ok(())
    }
    #[cfg(target_os = "macos")]
    return caffeinate(on);
    #[cfg(target_os = "linux")]
    return inhibit(on);
}

/// While reading aloud on Linux, `systemd-inhibit` holds the screen from blanking (the job
/// caffeinate does on macOS). It holds for as long as the command it runs, and that is a `tail`
/// that ends when the app does (caffeinate's `-w`), so a crash or a quit can't leave it behind. Where there is no systemd, nothing is held and Ok: the
/// display sleeps as it likes, which is what a computer without a power manager does anyway.
#[cfg(target_os = "linux")]
fn inhibit(on: bool) -> Result<(), String> {
    use std::sync::Mutex;
    static CHILD: Mutex<Option<std::process::Child>> = Mutex::new(None);
    let mut c = CHILD.lock().unwrap_or_else(|e| e.into_inner());
    if on {
        if let Some(ch) = c.as_mut() {
            if ch.try_wait().ok().flatten().is_none() {
                return Ok(());
            }
        }
        *c = std::process::Command::new("systemd-inhibit")
            .args(["--what=idle", "--mode=block", "--who", "Two-edged Sword", "tail", "-f", "/dev/null"])
            .arg(format!("--pid={}", std::process::id()))
            .spawn()
            .ok();
    } else if let Some(mut ch) = c.take() {
        let _ = ch.kill();
        let _ = ch.wait();
    }
    Ok(())
}

#[cfg(target_os = "macos")]
fn caffeinate(on: bool) -> Result<(), String> {
    use std::sync::Mutex;
    static CHILD: Mutex<Option<std::process::Child>> = Mutex::new(None);
    let mut c = CHILD.lock().unwrap_or_else(|e| e.into_inner());
    if on {
        // One at a time; a finished one (killed from outside) is replaced.
        if let Some(ch) = c.as_mut() {
            if ch.try_wait().ok().flatten().is_none() {
                return Ok(());
            }
        }
        let child = std::process::Command::new("/usr/bin/caffeinate")
            .args(["-d", "-i", "-w", &std::process::id().to_string()])
            .spawn()
            .map_err(|e| e.to_string())?;
        *c = Some(child);
    } else if let Some(mut ch) = c.take() {
        let _ = ch.kill();
        let _ = ch.wait();
    }
    Ok(())
}

// Spelling (spell.rs). A check waits off the main thread for the KJV's words, then asks AppKit
// on the main thread, as it wants; the rest aren't async, so they run there anyway.
#[tauri::command(async)]
fn spell_check(app: AppHandle, st: State<AppState>, text: String) -> Vec<(usize, usize)> {
    kjv_words(&st);
    // Windows' checker and Harper work on any thread.
    #[cfg(not(target_os = "macos"))]
    return spell::check(&text);
    #[cfg(target_os = "macos")]
    on_main(&app, move || spell::check(&text)).unwrap_or_default()
}
#[tauri::command(async)]
fn spell_grammar(app: AppHandle, st: State<AppState>, text: String) -> Vec<spell::GrammarIssue> {
    kjv_words(&st);
    #[cfg(not(target_os = "macos"))]
    return spell::grammar(&text);
    // Harper here, off the main thread; only asking macOS about a sentence's words goes there.
    #[cfg(target_os = "macos")]
    grammar::check(&text, |s| {
        let s = s.to_string();
        on_main(&app, move || spell::is_kjv_sentence(&s)).unwrap_or(false)
    })
}
/// The KJV's words, read here if a check comes before the start-up read (or waiting for it).
fn kjv_words(st: &AppState) {
    if !spell::kjv_ready() {
        spell::load_kjv(&st.lib());
    }
}
/// Runs `f` on the main thread and waits for its answer. Never call it from the main thread.
fn on_main<T: Send + 'static>(app: &AppHandle, f: impl FnOnce() -> T + Send + 'static) -> Option<T> {
    let (tx, rx) = std::sync::mpsc::channel();
    app.run_on_main_thread(move || {
        let _ = tx.send(f());
    })
    .ok()?;
    rx.recv().ok()
}
#[tauri::command]
fn spell_guesses(word: String) -> Vec<String> {
    spell::guesses(&word)
}
#[tauri::command]
fn spell_correction(word: String) -> Option<String> {
    spell::correction(&word)
}
#[tauri::command]
fn spell_learn(word: String) {
    spell::learn(&word)
}
#[tauri::command]
fn spell_ignore(word: String) {
    spell::ignore(&word)
}

#[tauri::command(async)]
fn journal_stamp(dir: String) -> Result<String, String> {
    Ok(journal::stamp(&chosen_dir(&dir)?))
}

#[tauri::command(async)]
fn journal_delete(dir: String, id: String) -> Result<(), String> {
    journal::delete(&chosen_dir(&dir)?, &id)
}

/// A copy of what sync changes besides the journal (bookmarks, highlights, plans, the place in each book,
/// and the sync ledger) in the app's data folder (backups), at most once a day.
#[tauri::command(async)]
fn data_backup(st: State<AppState>) -> Result<Option<String>, String> {
    let files: Vec<PathBuf> =
        ["bookmarks", "highlights", "plans", "place", "sync-ledger"].iter().map(|n| st.data.join(format!("{n}.json"))).collect();
    Ok(store::backup(&files, &st.data.join("backups"), false)?.map(|p| p.to_string_lossy().to_string()))
}

/// A copy of the journal's files in the app's data folder (journal-backups), before a sync changes them:
/// always when `force` (a device's first journal sync), otherwise at most once a day.
#[tauri::command(async)]
fn journal_backup(dir: String, force: bool) -> Result<Option<String>, String> {
    Ok(journal::backup(&chosen_dir(&dir)?, &store::data_dir().join("journal-backups"), force)?.map(|p| p.to_string_lossy().to_string()))
}

/// A file the user named in a save dialog, for an export: only a document of one of the `kinds`
/// (extensions), in a folder that is already there (as the dialog's always is), never in a hidden
/// folder or as a dotfile, nor in the app's data folder.
pub(crate) fn chosen_file(path: &str, kinds: &[&str]) -> Result<PathBuf, String> {
    let p = chosen_dir(path)?;
    let name = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
    let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase();
    if !kinds.contains(&ext.as_str()) {
        let kinds: Vec<String> = kinds.iter().map(|k| format!(".{k}")).collect();
        return Err(format!("won't write {name}: only {} files", kinds.join(", ")));
    }
    if p.components().any(|c| c.as_os_str().to_string_lossy().starts_with('.')) || !p.parent().is_some_and(|d| d.is_dir()) {
        return Err(format!("won't write {}: not a folder for documents", p.display()));
    }
    Ok(p)
}

/// An export the user saved from a dialog (JournalPrint.tsx).
#[tauri::command(async)]
fn write_text_file(path: String, text: String) -> Result<(), String> {
    store::write_text_atomic(&chosen_file(&path, &["md", "txt", "html", "json"])?, &text)
}

#[tauri::command]
async fn assistant_status() -> Result<assistant::CliStatus, String> {
    tauri::async_runtime::spawn_blocking(assistant::status).await.map_err(|e| e.to_string())
}

/// Async so finding the CLI (which can ask a login shell) doesn't hold up the window.
#[tauri::command(async)]
#[allow(clippy::too_many_arguments)]
fn ask(
    app: AppHandle,
    st: State<AppState>,
    chat_id: String,
    prompt: String,
    model: String,
    session: Option<String>,
    book_dir: Option<String>,
    study_dir: Option<String>,
) -> Result<(), String> {
    // A folder chat runs in that folder with read-only search tools; only the app's own folders count.
    let root = study::root(&st.data);
    // Canonical first, so `..` can't lead out of them.
    let inside = |d: Option<String>, top: PathBuf| {
        let (d, top) = (plain_path(std::fs::canonicalize(d?).ok()?), plain_path(std::fs::canonicalize(top).ok()?));
        d.starts_with(&top).then_some(d)
    };
    let folder = match (
        inside(book_dir, books::root(&st.data)),
        inside(study_dir.clone(), study::studies_root(&root)),
        inside(study_dir, study::journal_root(&root)),
    ) {
        (Some(b), _, _) => assistant::Folder::Book(b),
        (None, Some(dir), _) => assistant::Folder::Study(dir),
        (None, None, Some(dir)) => assistant::Folder::Journal(dir),
        _ => assistant::Folder::None,
    };
    // A chat in use keeps its folder: study::prune goes by when it was last touched.
    if let assistant::Folder::Study(d) | assistant::Folder::Journal(d) = &folder {
        study::touch(d);
    }
    assistant::ask(app, st.running.clone(), &st.data, folder, chat_id, prompt, model, session)
}

/// A canonical path as Windows' own programs write it: canonicalize gives `\\?\C:\…` there, which
/// a CLI run in that folder may not understand. Unchanged elsewhere, and for network paths.
fn plain_path(p: PathBuf) -> PathBuf {
    match p.to_str().and_then(|s| s.strip_prefix(r"\\?\")) {
        Some(rest) if !rest.starts_with("UNC\\") => PathBuf::from(rest),
        _ => p,
    }
}

/// Writes out the library's material on a passage for a chat; returns the folder.
#[tauri::command]
async fn study_export(st: State<'_, AppState>, chat_id: String, req: study::Request) -> Result<String, String> {
    let (lib, root) = (st.lib(), study::root(&st.data));
    tauri::async_runtime::spawn_blocking(move || study::export(&lib, &root, &chat_id, &req).map(|d| d.to_string_lossy().to_string()))
        .await
        .map_err(|e| e.to_string())?
}

/// Writes out journal entries for a chat about them; returns the folder (passed to `ask` as its study_dir).
#[tauri::command]
async fn journal_export(
    st: State<'_, AppState>,
    chat_id: String,
    label: String,
    entries: Vec<study::JournalNote>,
) -> Result<String, String> {
    let root = study::root(&st.data);
    tauri::async_runtime::spawn_blocking(move || {
        study::export_journal(&root, &chat_id, &label, &entries).map(|d| d.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
async fn doc_export(st: State<'_, AppState>, module: String, kind: Option<library::Kind>) -> Result<books::Export, String> {
    let (lib, root) = (st.lib(), books::root(&st.data));
    let kind = kind.unwrap_or(library::Kind::Reference);
    tauri::async_runtime::spawn_blocking(move || books::export(&lib, &root, &module, kind)).await.map_err(|e| e.to_string())?
}

#[tauri::command(async)]
fn devotion_titles(st: State<AppState>, module: String) -> Result<Vec<String>, String> {
    content::devotion_titles(&st.lib(), &module)
}

#[tauri::command(async)]
fn devotion(st: State<AppState>, module: String, title: String) -> Result<Option<String>, String> {
    content::devotion(&st.lib(), &module, &title)
}

/// An online page (a devotional) in its own window inside the app, reused if already open.
/// The app in dark mode: a devotional's web page shown dark by inverting it, with pictures and
/// video inverted back so they look as they should. Crude, but it works on any site.
const DARK_PAGE: &str = include_str!("dark_page.js");

/// Whether a web page lets itself be shown inside another page (an online devotional added by the
/// user, framed in the reading column), from its headers: X-Frame-Options, or a
/// Content-Security-Policy with frame-ancestors, says no. Fetched with the system's curl. A site
/// that is busy (429, 5xx) is asked twice more, after the wait it asks for: its error page's
/// headers say nothing about the page itself, so it is an error rather than a guess.
#[tauri::command(async)]
fn web_frameable(url: String) -> Result<bool, String> {
    if !url.starts_with("https://") {
        return Err("only https pages can be opened".into());
    }
    let mut tries = 0;
    loop {
        // Windows has its own curl too.
        let (curl, null) = if cfg!(windows) { ("curl.exe", "NUL") } else { ("/usr/bin/curl", "/dev/null") };
        let out = process::no_window(&mut std::process::Command::new(curl))
            .args([
                "-sL",
                "--max-time",
                "15",
                "-o",
                null,
                "-D",
                "-",
                "-A",
                "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15",
                &url,
            ])
            .output()
            .map_err(|e| e.to_string())?;
        if !out.status.success() {
            return Err("couldn't reach that address".into());
        }
        let headers = String::from_utf8_lossy(&out.stdout);
        match busy(&headers) {
            None => return Ok(frameable(&headers)),
            Some(_) if tries == 2 => return Err("that site isn't answering just now; try again in a moment".into()),
            Some(wait) => {
                tries += 1;
                std::thread::sleep(std::time::Duration::from_secs(wait * tries));
            }
        }
    }
}

/// The last response's lines of headers as curl prints them (`-D -`, every response after a
/// redirect): from the last status line on, lowercased.
fn last_response(headers: &str) -> Vec<String> {
    let lines: Vec<String> = headers.to_lowercase().lines().map(|l| l.trim().to_string()).collect();
    let start = lines.iter().rposition(|l| l.starts_with("http/")).unwrap_or(0);
    lines[start..].to_vec()
}

/// When the last response says the site is busy (429, 5xx): how many seconds it asks to be left
/// (Retry-After, 1 to 5).
fn busy(headers: &str) -> Option<u64> {
    let lines = last_response(headers);
    let status: u16 = lines.first()?.split_whitespace().nth(1)?.parse().ok()?;
    if status != 429 && status < 500 {
        return None;
    }
    let wait = lines.iter().find_map(|l| l.strip_prefix("retry-after:")?.trim().parse::<u64>().ok());
    Some(wait.unwrap_or(1).clamp(1, 5))
}

/// Whether response headers as curl prints them (`-D -`, every response after a redirect)
/// allow framing: the last response's, which starts at the last status line.
fn frameable(headers: &str) -> bool {
    !last_response(headers).iter().any(|l| {
        l.starts_with("x-frame-options:")
            || (l.starts_with("content-security-policy:") && l.contains("frame-ancestors") && !l.contains("frame-ancestors *"))
    })
}

#[tauri::command]
/// `dark` inverts the page to look dark; `dark_app` is the app's dark theme, where the window is
/// black while the page loads, and has a dark title bar, even for a page left as it is.
fn open_web(app: AppHandle, key: String, url: String, title: String, dark: bool, dark_app: bool) -> Result<(), String> {
    let black = dark || dark_app;
    // A window's scripts are fixed when it is made, so dark and light pages are separate windows;
    // the other one, if open, is closed.
    let base = format!("web-{}", key.chars().filter(|c| c.is_ascii_alphanumeric()).collect::<String>());
    let label = format!("{base}-{}", if dark { "dark" } else { "light" });
    if let Some(other) = app.get_webview_window(&format!("{base}-{}", if dark { "light" } else { "dark" })) {
        let _ = other.close();
    }
    let parsed: tauri::Url = url.parse().map_err(|e| format!("bad address: {e}"))?;
    if parsed.scheme() != "https" {
        return Err("only https pages can be opened".into());
    }
    // Same size and place as the main window, so it reads like a page of the app.
    let main = app.get_webview_window("main");
    let frame = main.as_ref().and_then(|m| {
        let scale = m.scale_factor().ok()?;
        let size = m.inner_size().ok()?.to_logical::<f64>(scale);
        let pos = m.outer_position().ok()?.to_logical::<f64>(scale);
        Some((size, pos))
    });
    if let Some(w) = app.get_webview_window(&label) {
        let _ = w.navigate(parsed);
        let _ = w.set_title(&title);
        let _ = w.set_theme(Some(if black { tauri::Theme::Dark } else { tauri::Theme::Light }));
        let _ =
            w.set_background_color(Some(if black { tauri::window::Color(0, 0, 0, 255) } else { tauri::window::Color(255, 255, 255, 255) }));
        title_bar(&w, black);
        if let Some((size, pos)) = frame {
            let _ = w.set_size(size);
            let _ = w.set_position(pos);
        }
        let _ = w.show();
        let _ = w.set_focus();
        return Ok(());
    }
    let mut b = tauri::WebviewWindowBuilder::new(&app, &label, tauri::WebviewUrl::External(parsed)).title(&title);
    if dark {
        b = b.initialization_script(DARK_PAGE);
    }
    // The title bar too: left alone, macOS draws it light or dark as it pleases.
    b = if black {
        b.background_color(tauri::window::Color(0, 0, 0, 255)).theme(Some(tauri::Theme::Dark))
    } else {
        b.theme(Some(tauri::Theme::Light))
    };
    b = match frame {
        Some((size, pos)) => b.inner_size(size.width, size.height).position(pos.x, pos.y),
        None => b.inner_size(1000.0, 820.0),
    };
    let w = b.build().map_err(|e| e.to_string())?;
    title_bar(&w, black);
    Ok(())
}

/// A web window's title bar in the app's theme. Asking for a dark window isn't enough: macOS still
/// drew some sites' title bars white. A transparent title bar over the window's own dark
/// background always comes out dark, with dark appearance for light title text.
fn title_bar(w: &tauri::WebviewWindow, dark: bool) {
    #[cfg(target_os = "macos")]
    unsafe {
        use objc2_app_kit::{NSAppearance, NSAppearanceCustomization, NSAppearanceNameAqua, NSAppearanceNameDarkAqua, NSColor, NSWindow};
        let Ok(ptr) = w.ns_window() else { return };
        let win = &*(ptr as *const NSWindow);
        win.setAppearance(NSAppearance::appearanceNamed(if dark { NSAppearanceNameDarkAqua } else { NSAppearanceNameAqua }).as_deref());
        win.setTitlebarAppearsTransparent(dark);
        if dark {
            win.setBackgroundColor(Some(&NSColor::colorWithSRGBRed_green_blue_alpha(18.0 / 255.0, 18.0 / 255.0, 20.0 / 255.0, 1.0)));
        }
    }
}

#[tauri::command]
fn ask_cancel(st: State<AppState>, chat_id: String) {
    assistant::cancel(&st.running, &chat_id)
}

/// Screenshot mode (screenshot.rs): the scene to set up, as JSON.
#[tauri::command]
fn scene() -> Option<String> {
    screenshot::scene()
}

/// Check for Updates… at the foot of Settings (and, on Windows, which has no app menu, in the tray menu).
#[tauri::command]
fn check_for_updates(app: AppHandle) {
    updates::check_now(&app);
}

/// In the Dock while the window is open, only in the menu bar while it is closed. Runs on the main
/// thread, as every caller does: the tray's menu handler, the window's events and Reopen.
fn set_in_dock(app: &AppHandle, shown: bool) {
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(if shown { tauri::ActivationPolicy::Regular } else { tauri::ActivationPolicy::Accessory });
}

/// Shrinks the main window to fit its screen when the size it was left at comes back larger. With
/// a second screen at a different scale (an AirPlay display at 1x beside a Retina one), the saved
/// size, kept in pixels, can be read back as points, so it doubled on every quit and relaunch
/// until the window was far wider than any screen and drew only in parts.
fn fit_on_screen(w: &tauri::WebviewWindow) {
    // Maximised, a window on Windows reaches past the screen by its invisible resizing border.
    if w.is_maximized().unwrap_or(false) || w.is_fullscreen().unwrap_or(false) {
        return;
    }
    let Some(m) = w.current_monitor().ok().flatten().or_else(|| w.primary_monitor().ok().flatten()) else { return };
    let scale = m.scale_factor();
    // The whole screen, not its work area: a full-screen window is as big as the screen.
    let screen = m.size().to_logical::<f64>(scale);
    let Ok(size) = w.outer_size() else { return };
    let size = size.to_logical::<f64>(w.scale_factor().unwrap_or(scale));
    // That border, about 8 points a side, is in the outer size too: a window dragged as wide as
    // the screen is a little wider than it.
    let slack = if cfg!(windows) { 32.0 } else { 1.0 };
    if size.width <= screen.width + slack && size.height <= screen.height + slack {
        return;
    }
    // The window's first size (tauri.conf.json), or the screen's if that is smaller.
    let fit = tauri::LogicalSize::new(1320f64.min(screen.width), 840f64.min(screen.height));
    let _ = w.set_size(fit);
    // In the middle of that screen: center() can put it off every screen while it is this large.
    let at = m.position().to_logical::<f64>(scale);
    let _ = w.set_position(tauri::LogicalPosition::new(at.x + (screen.width - fit.width) / 2.0, at.y + (screen.height - fit.height) / 2.0));
}

/// Quits from the menu bar, keeping the main window's size and place.
fn quit(app: &AppHandle) {
    before_quit(app);
    app.exit(0)
}

/// What quitting does, which restarting into an update (updates.rs) skips: the main window's size
/// and place kept, and no Ask left running. ⌘Q comes through RunEvent::Exit for the second.
pub(crate) fn before_quit(app: &AppHandle) {
    let _ = app.save_window_state(STATE_FLAGS);
    app.state::<AppState>().running.kill_all();
}

/// Why an update can't be installed now (updates.rs): a restart would cut off an answer from Ask,
/// or the search index's build, which starts over on the next launch.
fn update_busy(app: &AppHandle) -> Option<String> {
    let st = app.state::<AppState>();
    if st.running.any() {
        Some("Ask is still answering.".into())
    } else if st.index.building.load(std::sync::atomic::Ordering::SeqCst) {
        Some("The search index is still being built.".into())
    } else {
        None
    }
}

pub(crate) fn show_main(app: &AppHandle) {
    // Back in the Dock before the window is shown: done afterwards, the window can come up
    // behind whatever had focus.
    set_in_dock(app, true);
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        platform::activate();
        let _ = w.set_focus();
    }
}

pub fn run() {
    let context = tauri::generate_context!();
    // One copy per session on Windows, settled before the data folder and the search index are
    // touched: a second copy hands its arguments over and exits here (single_instance_win.rs). The
    // single-instance plugin below is the channel it hands over through. Release builds only, as
    // the plugin is.
    #[cfg(windows)]
    {
        if !cfg!(debug_assertions) {
            single_instance_win::claim(&context.config().identifier);
        }
    }
    let data = store::data_dir();
    // Windows' app has no console for a panic's message: it goes to crash.log instead.
    #[cfg(windows)]
    {
        let log = data.join("crash.log");
        std::panic::set_hook(Box::new(move |p| {
            let bt = std::backtrace::Backtrace::force_capture();
            let _ = std::fs::OpenOptions::new().create(true).append(true).open(&log).and_then(|mut f| {
                use std::io::Write;
                writeln!(f, "{}: {p}\n{bt}\n", chrono::Local::now().format("%Y-%m-%d %H:%M:%S"))
            });
        }));
    }
    // Made up front, so Show in Finder has somewhere to go before anything is built into it.
    let _ = std::fs::create_dir_all(library::app_dir());
    let lib = Arc::new(Library::scan_choosing(library::dirs(read_esword(&data)), &esword_copies(&data)));
    let index = Arc::new(index::Index::new(data.join("search-index.sqlite")));
    // The KJV's words, so the journal's spell checker takes its spellings as right.
    {
        let lib = lib.clone();
        std::thread::spawn(move || spell::load_kjv(&lib));
    }
    {
        let (lib, index, ask_root) = (lib.clone(), index.clone(), study::root(&data));
        std::thread::spawn(move || {
            if let Err(e) = index.update(lib.clone()) {
                eprintln!("search index: {e}");
            }
            // Then the dictionaries Ask searches, written out once (slow only the first time).
            study::prune(&ask_root);
            study::export_dictionaries(&lib, &ask_root);
        });
    }
    let state = AppState { lib_cell: std::sync::RwLock::new(lib), data, running: Arc::new(assistant::Running::default()), index };

    let mut builder = tauri::Builder::default();
    // Started again (on Windows, or with open -n on macOS, which otherwise opens an app only once),
    // the app brings the open copy's window to the front rather than running twice over the same
    // data. First, as it must be. Not in a debug build: make dev and screenshot mode's copies run
    // beside the installed app. On Windows the plugin's own check comes too late to be relied on
    // (its mutex is taken before its window exists, and a copy started in between runs on), so
    // `single_instance_win::claim` above has settled it by now and the plugin is the hand-over.
    if !cfg!(debug_assertions) {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| show_main(app)));
    }
    builder
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(STATE_FLAGS)
                .with_filter(|label| !label.starts_with("web-") && label != "tray")
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(state)
        .manage(tray::Tray::default())
        .manage(Arc::new(sync::Sync::default()))
        .invoke_handler(tauri::generate_handler![
            sync_pair_code,
            sync_devices,
            sync_forget,
            sync_cancel_code,
            sync_claim,
            sync_reply,
            library_info,
            rescan_library,
            get_chapter,
            bible_notes,
            get_passages,
            get_commentary,
            chapter_sizes,
            commentary_ranges,
            get_coverage,
            get_article,
            find_topics,
            list_topics,
            reference_titles,
            strongs_for_word,
            strongs_for_orig_word,
            translit_search,
            doc_export,
            study_export,
            devotion_titles,
            devotion,
            open_web,
            web_frameable,
            strongs_by_book,
            strongs_verses,
            search,
            index_progress,
            store_read,
            hide_pointer,
            set_language,
            variances_read,
            store_write,
            journal_default_dir,
            app_version,
            journal_list,
            journal_save,
            journal_delete,
            journal_backup,
            data_backup,
            journal_stamp,
            journal_export,
            spell_check,
            spell_grammar,
            spell_guesses,
            spell_correction,
            spell_learn,
            spell_ignore,
            keep_awake,
            music_tracks,
            #[cfg(any(windows, target_os = "linux"))]
            music_files,
            #[cfg(any(windows, target_os = "linux"))]
            music_file,
            #[cfg(any(windows, target_os = "linux"))]
            music_file_extra,
            #[cfg(any(windows, target_os = "linux"))]
            music_file_artwork,
            #[cfg(windows)]
            window_max_button,
            music_play,
            music_state,
            music_control,
            music_artwork,
            write_text_file,
            assistant_status,
            ask,
            ask_cancel,
            pdf::export_pdf,
            pdf::pdf_paper_size,
            check_for_updates,
            scene,
            media::media_state,
            tts::tts_voices,
            tts::tts_speak,
            tts::tts_stop,
            tts::tts_pause,
            neural::neural_models,
            neural::neural_voices,
            neural::neural_download,
            neural::neural_remove,
            neural::neural_speak,
            neural::neural_prepare,
            neural::neural_warm,
            neural::neural_stop,
            neural::neural_pause,
            neural::neural_export,
            tray::set_tray,
            tray::tray_info,
            tray::tray_do,
            updates::update_answer,
            updates::update_offered,
            updates::flush_done
        ])
        .on_menu_event(|app, ev| {
            if ev.id() == help::MENU_ID {
                help::show(app);
            } else if ev.id() == website::MENU_ID {
                website::open(app);
            } else if ev.id() == website::ABOUT_ID {
                website::about(app);
            } else if ev.id() == updates::MENU_ID {
                updates::check_now(app);
            }
        })
        .setup(|app| {
            // The main window is made here rather than from the config alone, so a script can run in
            // the frames inside it: an online devotional's page (frame.js).
            if let Some(cfg) = app.config().app.windows.iter().find(|w| w.label == "main").cloned() {
                let b = tauri::WebviewWindowBuilder::from_config(app.handle(), &cfg)?
                    .initialization_script_for_all_frames(include_str!("frame.js"));
                // No native title bar on Windows either: src/WindowControls.tsx draws the window's
                // buttons, and the top bars drag it. Tao keeps the resize borders and snapping.
                #[cfg(windows)]
                let b = b.decorations(false).shadow(true);
                // A scene can show the page as Windows draws it (screenshot.rs).
                let b = match screenshot::platform_script() {
                    Some(js) => b.initialization_script(js),
                    None => b,
                };
                b.build()?;
            }
            // Did Login Items start this, rather than someone opening the app? Asked first: the
            // answer is in the launch AppleEvent AppKit is dispatching now, and it has to be known
            // before anything shows the window. A login launch stays in the menu bar, as does the
            // main window of a tray scene (screenshot.rs).
            let tray_scene = screenshot::tray_scene();
            let quiet = (login_launch::probe() && scene().is_none()) || tray_scene;
            if quiet {
                set_in_dock(app.handle(), false);
            }
            help::add_to_menu(app.handle())?;
            website::add_to_menu(app.handle())?;
            updates::add_to_menu(app.handle())?;
            if scene().is_none() {
                updates::start(app.handle(), update_busy);
                // Sync with the phone app (sync.rs); not for a screenshot scene, which never saves.
                let data = app.state::<AppState>().data.clone();
                sync::start(app.handle(), data);
            }
            // The menu-bar icon and the window it opens; until the main window sends today's
            // reading, that window has its choices without the details.
            tray::build(app.handle())?;
            if tray_scene {
                screenshot::show_tray(app.handle());
            }
            tray::start_reminders(app.handle().clone());
            screenshot::start_snapshots(app.handle(), tray_scene);

            if let Some(w) = app.get_webview_window("main") {
                if scene().is_some() {
                    screenshot::prepare_main(&w);
                } else {
                    // The window-state plugin puts the saved size back after this, so the window
                    // is checked whenever its size changes too.
                    fit_on_screen(&w);
                    let w_fit = w.clone();
                    w.on_window_event(move |ev| {
                        if let tauri::WindowEvent::Resized(_) = ev {
                            fit_on_screen(&w_fit);
                        }
                    });
                }
                // Paint the window and the webview in the theme's background before showing it,
                // so no white frame appears. Keep in step with --bg in src/styles.css and index.html.
                let dark = matches!(w.theme(), Ok(tauri::Theme::Dark));
                let (r, g, b) = if dark { (13u8, 17u8, 23u8) } else { (246u8, 248u8, 250u8) };
                let _ = w.set_background_color(Some(tauri::window::Color(r, g, b, 255)));
                {
                    let w_show = w.clone();
                    let _ = w.with_webview(move |wv| {
                        #[cfg(target_os = "macos")]
                        unsafe {
                            use objc2::runtime::AnyObject;
                            let webview: *mut AnyObject = wv.inner() as *mut AnyObject;
                            let color = objc2_app_kit::NSColor::colorWithSRGBRed_green_blue_alpha(
                                r as f64 / 255.0,
                                g as f64 / 255.0,
                                b as f64 / 255.0,
                                1.0,
                            );
                            let _: () = objc2::msg_send![webview, setUnderPageBackgroundColor: &*color];
                            let no = objc2_foundation::NSNumber::new_bool(false);
                            let key = objc2_foundation::NSString::from_str("drawsBackground");
                            let _: () = objc2::msg_send![webview, setValue: &*no, forKey: &*key];
                        }
                        if !quiet {
                            let _ = w_show.show();
                            if scene().is_none() {
                                let _ = w_show.set_focus();
                            }
                        }
                    });
                    if !quiet {
                        let w_fallback = w.clone();
                        std::thread::spawn(move || {
                            std::thread::sleep(std::time::Duration::from_millis(1200));
                            if matches!(w_fallback.is_visible(), Ok(false)) {
                                let _ = w_fallback.show();
                            }
                        });
                    }
                }
                // Closing the window hides it; the app stays in the menu bar. An update found in the
                // background is offered when the window is next in front.
                let w2 = w.clone();
                w.on_window_event(move |ev| {
                    if let tauri::WindowEvent::Focused(true) = ev {
                        updates::focused(w2.app_handle());
                    }
                    if let tauri::WindowEvent::CloseRequested { api, .. } = ev {
                        api.prevent_close();
                        let _ = w2.app_handle().save_window_state(STATE_FLAGS);
                        let _ = w2.hide();
                        // The page goes back to the default Bible for when the window is reopened.
                        let _ = w2.emit("main-window-closed", ());
                        // Out of the Dock once the window has gone: the app is only in the menu bar now.
                        set_in_dock(w2.app_handle(), false);
                    }
                });
            }
            Ok(())
        })
        .build(context)
        .expect("error while building tauri application")
        .run(|app, ev| {
            if let tauri::RunEvent::Exit = ev {
                app.state::<AppState>().running.kill_all();
            }
            #[cfg(target_os = "macos")]
            if let tauri::RunEvent::Reopen { .. } = ev {
                show_main(app);
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn frame_headers_are_the_last_responses() {
        // A redirect that forbade framing, then the page itself, which allows it.
        let redirected =
            "HTTP/1.1 301 Moved\r\nX-Frame-Options: DENY\r\nLocation: https://b/\r\n\r\nHTTP/2 200\r\ncontent-type: text/html\r\n\r\n";
        assert!(frameable(redirected));
        // "HTTP/" inside a header isn't where a response starts.
        let via = "HTTP/2 200\r\nx-frame-options: SAMEORIGIN\r\nvia: HTTP/1.1 proxy\r\n\r\n";
        assert!(!frameable(via));
        assert!(!frameable("HTTP/2 200\r\ncontent-security-policy: frame-ancestors 'self'\r\n"));
        assert!(frameable("HTTP/2 200\r\ncontent-security-policy: frame-ancestors *\r\n"));
    }

    #[test]
    fn a_busy_site_is_asked_again() {
        assert_eq!(busy("HTTP/2 200\r\n\r\n"), None);
        assert_eq!(busy("HTTP/2 404\r\n\r\n"), None);
        assert_eq!(busy("HTTP/2 503\r\nretry-after: 3\r\n\r\n"), Some(3));
        assert_eq!(busy("HTTP/1.1 429 Too Many\r\nRetry-After: 120\r\n\r\n"), Some(5));
        // A redirect to a busy page is busy; a busy redirect to a page that answered isn't.
        assert_eq!(busy("HTTP/1.1 301 Moved\r\nLocation: https://b/\r\n\r\nHTTP/2 502\r\n\r\n"), Some(1));
        assert_eq!(busy("HTTP/2 503\r\n\r\nHTTP/2 200\r\n\r\n"), None);
    }

    #[test]
    fn user_folders_are_not_the_apps_own() {
        assert!(chosen_dir(&store::data_dir().join("chats").to_string_lossy()).is_err());
        assert!(chosen_dir(&store::data_dir().to_string_lossy().to_uppercase()).is_err());
        assert!(chosen_dir("/tmp/../etc").is_err() && chosen_dir("relative").is_err());
        assert!(chosen_dir(&store::home().join("Documents/Two-edged Sword").to_string_lossy()).is_ok());
        assert!(write_text_file(store::home().join(".ssh/notes.md").to_string_lossy().into(), "x".into()).is_err());
        assert!(write_text_file("/no/such/folder/notes.md".into(), "x".into()).is_err());
    }
}
