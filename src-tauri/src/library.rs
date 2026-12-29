// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! The library: every module is a SQLite file in e-Sword X's formats, opened read-only and
//! immutable so nothing we do can change it or take a lock e-Sword would notice. Modules come
//! from three folders (`Source`), and the first to have a module wins, but for a module the user
//! has chosen e-Sword's copy of; a folder that isn't there is skipped.

use rusqlite::{Connection, OpenFlags, OptionalExtension};
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, serde::Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Kind {
    Bible,
    Commentary,
    Dictionary,
    Lexicon,
    Reference,
    Devotional,
}

impl Kind {
    fn from_ext(ext: &str) -> Option<Kind> {
        match ext {
            "bbli" => Some(Kind::Bible),
            "cmti" => Some(Kind::Commentary),
            "dcti" => Some(Kind::Dictionary),
            "lexi" => Some(Kind::Lexicon),
            "refi" => Some(Kind::Reference),
            "devi" => Some(Kind::Devotional),
            _ => None,
        }
    }

    /// The kind as the frontend names it ("bible"), for a module's key.
    fn name(self) -> &'static str {
        match self {
            Kind::Bible => "bible",
            Kind::Commentary => "commentary",
            Kind::Dictionary => "dictionary",
            Kind::Lexicon => "lexicon",
            Kind::Reference => "reference",
            Kind::Devotional => "devotional",
        }
    }
}

/// e-Sword's copies of books the app builds itself, under other names: (its kind, e-Sword's file name, the app's).
/// Each is taken as a copy of the app's module, so the Library offers the choice of which is read, as for a module
/// both have under the same name.
const SAME_AS: &[(Kind, &str, &str)] = &[
    (Kind::Reference, "bunyan_the_pilgrims_progress", "pilgrim"),
    (Kind::Reference, "dispensational_truth", "larkin_dispensational_truth"),
    (Kind::Reference, "foxes_book_of_martyrs", "foxe"),
    (Kind::Reference, "in_his_steps", "sheldon"),
    (Kind::Reference, "larkin_rightly_dividing_the_word", "larkin_rightly_dividing"),
    (Kind::Reference, "larkin_the_book_of_daniel", "larkin_daniel"),
    (Kind::Reference, "larkin_the_book_of_revelation", "larkin_revelation"),
    (Kind::Reference, "larkin_the_spirit_world", "larkin_spirit_world"),
    (Kind::Reference, "strong_systematic_theology", "strong_theology"),
    (Kind::Reference, "the_life_and_times_of_jesus_the_messiah", "edersheim"),
    (Kind::Reference, "the_practice_of_the_presence_of_god", "lawrence"),
    (Kind::Devotional, "spurgeon", "sme"),
    (Kind::Commentary, "spurgeon", "tdavid"),
];

/// e-Sword's modules that are parts of one of the app's books (its kind, e-Sword's file name, the app's): left out
/// while the app has the whole, which holds them.
const PART_OF: &[(Kind, &str, &str)] = &[
    (Kind::Reference, "antiquities_of_the_jews", "josephus"),
    (Kind::Reference, "wars_of_the_jews", "josephus"),
    (Kind::Reference, "prayer_and_praying_men", "bounds"),
    (Kind::Reference, "the_necessity_of_prayer", "bounds"),
    (Kind::Reference, "the_reality_of_prayer", "bounds"),
    (Kind::Reference, "the_weapon_of_prayer", "bounds"),
    (Kind::Reference, "dispensational_truth_charts", "larkin_dispensational_truth"),
];

/// The id a module in `source` goes by: an e-Sword copy of one of the app's books, the app's name for it.
fn same_as(source: Source, kind: Kind, stem: &str) -> &str {
    match source {
        Source::Esword => SAME_AS.iter().find(|(k, e, _)| *k == kind && *e == stem).map_or(stem, |(_, _, a)| a),
        _ => stem,
    }
}

/// A module's key in Settings › eswordCopies: "commentary:wesley".
pub fn key(kind: Kind, id: &str) -> String {
    format!("{}:{id}", kind.name())
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModuleInfo {
    /// The file name without its extension ("kjv+"), unique within a kind.
    pub id: String,
    pub kind: Kind,
    pub title: String,
    pub abbrev: String,
    /// e-Sword's own description, HTML.
    pub info: String,
    /// Bibles only: the text carries Strong's numbers (`<num>G25</num>`, or LXX+'s `<tvm>25[N-NSM]</tvm>`).
    pub strongs: bool,
    /// Bibles only: the text reads right to left (Hebrew, Arabic, …).
    pub rtl: bool,
    /// Bibles only: the language its script or its words give it ("Chinese", "Hebrew & Aramaic",
    /// "Spanish", …), or null when neither says — which the app groups as English.
    pub lang: Option<&'static str>,
    /// Bibles: what it has beyond plain text, for the library ("Strong's numbers", "Glosses", …).
    /// Reference books: "Maps" for a book of maps or timelines.
    pub features: Vec<&'static str>,
    /// The file's size in bytes.
    pub size: u64,
    /// Which folder it was read from.
    pub source: Source,
    /// Every folder that has it, in reading order: two when e-Sword's library has one of the app's
    /// modules (the user chooses which is read).
    pub copies: Vec<Source>,
    #[serde(skip)]
    pub path: PathBuf,
}

/// Where a module was found, in the order the folders are read.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Source {
    /// The app's own modules folder: what `tools/` builds, and what the user copies in.
    App,
    /// e-Sword X's library, when e-Sword is installed and reading it is on.
    Esword,
    /// The modules inside the app bundle, so it works with nothing installed.
    Bundled,
}

pub struct Library {
    /// The folders read, in order, whether or not each exists.
    pub dirs: Vec<(Source, PathBuf)>,
    /// The folders that are there but the system wouldn't let the app read: macOS keeps other apps'
    /// data from it until the user allows it.
    pub blocked: Vec<Source>,
    pub modules: Vec<ModuleInfo>,
    /// Idle connections per module. A query takes one out (or opens another) and puts it back,
    /// so a long export or index build on one module never holds up reading another, or the same one.
    /// Each with the file's stamp when it was opened: one opened before the file changed (a module
    /// copied over another) isn't used again.
    conns: Mutex<HashMap<String, Vec<(Connection, Stamp)>>>,
}

/// Where e-Sword X keeps its modules.
pub fn esword_dir() -> PathBuf {
    crate::store::home().join("Library/Containers/net.e-sword.e-Sword-X/Data/Library/Application Support")
}

/// The app's own modules folder.
pub fn app_dir() -> PathBuf {
    crate::store::data_dir().join("Modules")
}

/// The modules in the app bundle (Contents/Resources/modules); in a debug build, the ones
/// `make core` builds into src-tauri/modules.
pub fn bundled_dir() -> PathBuf {
    crate::store::bundled("modules")
}

/// For tests against the modules on this Mac: every folder, if one of them has `file`.
#[cfg(test)]
pub fn local(file: &str) -> Option<Library> {
    let dirs = dirs(true);
    dirs.iter().any(|(_, d)| d.join(file).is_file()).then(|| Library::scan(dirs))
}

/// The folders to read, in order: the app's own modules before e-Sword's copies of them.
pub fn dirs(esword: bool) -> Vec<(Source, PathBuf)> {
    let mut d = vec![(Source::App, app_dir()), (Source::Bundled, bundled_dir())];
    // e-Sword X is a Mac app: there's no folder of its own to read elsewhere.
    if esword && !cfg!(target_os = "linux") {
        d.push((Source::Esword, esword_dir()));
    }
    d
}

type Stamp = (u64, std::time::Duration);

pub fn open_readonly(path: &Path) -> rusqlite::Result<Connection> {
    // immutable=1 for the modules inside the app: SQLite assumes nobody changes the file, so it
    // never creates a journal or takes a lock. The user can copy a module over one in the app's
    // folder or e-Sword's while it is open, so those are opened read-only, with locks as usual.
    let immutable = if path.starts_with(bundled_dir()) { "?immutable=1" } else { "" };
    let uri = format!("file:{}{immutable}", url_escape(&path.to_string_lossy()));
    Connection::open_with_flags(uri, OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_URI | OpenFlags::SQLITE_OPEN_NO_MUTEX)
}

fn url_escape(p: &str) -> String {
    let mut out = String::with_capacity(p.len());
    for ch in p.chars() {
        match ch {
            ' ' => out.push_str("%20"),
            '?' => out.push_str("%3f"),
            '#' => out.push_str("%23"),
            '%' => out.push_str("%25"),
            '+' => out.push_str("%2b"),
            _ => out.push(ch),
        }
    }
    out
}

impl Library {
    #[cfg(test)]
    pub fn scan(dirs: Vec<(Source, PathBuf)>) -> Library {
        Library::scan_choosing(dirs, &HashSet::new())
    }

    /// As `scan`, but a module whose key (`key`) is in `esword_copies` is read from e-Sword's
    /// library when that has it too.
    pub fn scan_choosing(dirs: Vec<(Source, PathBuf)>, esword_copies: &HashSet<String>) -> Library {
        let mut modules: Vec<ModuleInfo> = Vec::new();
        let mut blocked = Vec::new();
        for (source, dir) in &dirs {
            let rd = match std::fs::read_dir(dir) {
                Ok(rd) => rd,
                Err(e) => {
                    // A folder that isn't there (no e-Sword, nothing built yet) has nothing to add.
                    if e.kind() == std::io::ErrorKind::PermissionDenied {
                        blocked.push(*source);
                    }
                    continue;
                }
            };
            let mut entries: Vec<_> = rd.flatten().map(|e| e.path()).collect();
            entries.sort();
            for path in entries {
                let (Some(stem), Some(ext)) = (path.file_stem().and_then(|s| s.to_str()), path.extension().and_then(|s| s.to_str())) else {
                    continue;
                };
                let Some(kind) = Kind::from_ext(&ext.to_ascii_lowercase()) else { continue };
                let stem = same_as(*source, kind, stem);
                if *source == Source::Esword
                    && PART_OF
                        .iter()
                        .any(|(k, e, whole)| *k == kind && *e == stem && modules.iter().any(|m| m.kind == kind && m.id == *whole))
                {
                    continue; // a part of a book the app has whole
                }
                let had = modules.iter().position(|m| m.kind == kind && m.id == stem);
                if let Some(i) = had {
                    modules[i].copies.push(*source);
                    if !(*source == Source::Esword && esword_copies.contains(&key(kind, stem))) {
                        continue;
                    }
                }
                match read_details(&path, kind) {
                    Ok((title, abbrev, info, strongs, rtl, lang, features)) => {
                        let size = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
                        let copies = had.map(|i| modules[i].copies.clone()).unwrap_or_else(|| vec![*source]);
                        let m = ModuleInfo {
                            id: stem.to_string(),
                            kind,
                            title,
                            abbrev,
                            info,
                            strongs,
                            rtl,
                            lang,
                            features,
                            size,
                            source: *source,
                            copies,
                            path,
                        };
                        match had {
                            Some(i) => modules[i] = m,
                            None => modules.push(m),
                        }
                    }
                    Err(err) => eprintln!("skipping {}: {err}", path.display()),
                }
            }
        }
        modules.sort_by_key(|m| m.title.to_lowercase());
        Library { dirs, blocked, modules, conns: Mutex::new(HashMap::new()) }
    }

    pub fn module(&self, kind: Kind, id: &str) -> Result<&ModuleInfo, String> {
        self.modules.iter().find(|m| m.kind == kind && m.id == id).ok_or_else(|| format!("no {kind:?} module called {id}"))
    }

    pub fn of_kind(&self, kind: Kind) -> impl Iterator<Item = &ModuleInfo> {
        self.modules.iter().filter(move |m| m.kind == kind)
    }

    /// Runs `f` on one of the module's cached connections, without holding any lock meanwhile.
    pub fn with<T>(&self, kind: Kind, id: &str, f: impl FnOnce(&Connection) -> rusqlite::Result<T>) -> Result<T, String> {
        let m = self.module(kind, id)?;
        let key = format!("{kind:?}/{id}");
        let now = crate::store::file_stamp(&m.path);
        let idle = {
            let mut conns = self.conns.lock().map_err(|e| e.to_string())?;
            let pool = conns.entry(key.clone()).or_default();
            // The file has changed since these were opened: they go.
            pool.retain(|(_, s)| *s == now);
            pool.pop()
        };
        let (c, stamp) = match idle {
            Some(c) => c,
            None => (open_readonly(&m.path).map_err(|e| e.to_string())?, now),
        };
        let r = f(&c).map_err(|e| e.to_string());
        if let Ok(mut conns) = self.conns.lock() {
            let pool = conns.entry(key).or_default();
            if pool.len() < 4 {
                pool.push((c, stamp));
            }
        }
        r
    }
}

/// A book of maps by its title ("English Standard Version Maps", "Smith Bible Atlas"), for one e-Sword hasn't starred.
fn is_maps_title(title: &str) -> bool {
    let t = title.to_lowercase();
    t.split(|c: char| !c.is_alphanumeric()).any(|w| matches!(w, "map" | "maps" | "atlas"))
}

/// (title, abbreviation, information, has Strong's numbers, right to left, language, features).
type Details = (String, String, String, bool, bool, Option<&'static str>, Vec<&'static str>);

fn read_details(path: &Path, kind: Kind) -> rusqlite::Result<Details> {
    let c = open_readonly(path)?;
    let (title, abbrev, info): (String, String, String) =
        c.query_row("SELECT Title, Abbreviation, Information FROM Details LIMIT 1", [], |r| {
            Ok((
                r.get::<_, Option<String>>(0)?.unwrap_or_default(),
                r.get::<_, Option<String>>(1)?.unwrap_or_default(),
                r.get::<_, Option<String>>(2)?.unwrap_or_default(),
            ))
        })?;
    // e-Sword's graphical books are titled "* Classic Bible Maps" so they sort first there.
    let starred = title.trim_start().starts_with('*');
    let title = title.trim_start_matches(|c: char| c == '*' || c.is_whitespace()).to_string();
    // Strong's markup, plain or (as the Greek and Hebrew Strong's Bibles write it) HTML-escaped.
    let strongs = kind == Kind::Bible
        && c.query_row("SELECT 1 FROM Bible WHERE ((Book = 43 AND Chapter = 3) OR (Book = 1 AND Chapter = 1)) AND (Scripture LIKE '%<num>%' OR Scripture LIKE '%&lt;num&gt;%' OR Scripture GLOB '*<tvm>[0-9]*') LIMIT 1", [], |_| Ok(())).optional()?.is_some();
    // e-Sword's RightToLeft flag where the module sets it; otherwise the script of its first text.
    // Commentaries and dictionaries carry the flag too, and their readers set dir from it.
    let rtl = c.query_row("SELECT RightToLeft FROM Details LIMIT 1", [], |r| r.get::<_, Option<bool>>(0)).ok().flatten().unwrap_or(false)
        || {
            let first = match kind {
                Kind::Bible => c
                    .query_row("SELECT Scripture FROM Bible ORDER BY Book, Chapter, Verse LIMIT 1", [], |r| r.get::<_, Option<String>>(0))
                    .ok()
                    .flatten(),
                Kind::Commentary => {
                    c.query_row("SELECT Comments FROM VerseCommentary LIMIT 1", [], |r| r.get::<_, Option<String>>(0)).ok().flatten()
                }
                Kind::Dictionary => {
                    c.query_row("SELECT Definition FROM Dictionary LIMIT 1", [], |r| r.get::<_, Option<String>>(0)).ok().flatten()
                }
                Kind::Lexicon => {
                    c.query_row("SELECT Definition FROM Lexicon LIMIT 1", [], |r| r.get::<_, Option<String>>(0)).ok().flatten()
                }
                _ => None,
            };
            first.is_some_and(|t| is_rtl_text(&t))
        };
    // A few chapters, sampled once for the language and the feature checks.
    let sample = if kind == Kind::Bible {
        c.query_row(
            "SELECT group_concat(Scripture, ' ') FROM Bible WHERE (Book = 1 AND Chapter = 1) OR (Book = 19 AND Chapter = 23) OR (Book = 40 AND Chapter = 5) OR (Book = 43 AND Chapter = 3)",
            [], |r| r.get::<_, Option<String>>(0),
        )?
        .unwrap_or_default()
    } else {
        String::new()
    };
    let lang = if kind == Kind::Bible { detect_lang(&sample) } else { None };
    let features = match kind {
        Kind::Bible => bible_features(&c, &sample, strongs)?,
        Kind::Reference if starred || is_maps_title(&title) => vec!["Maps"],
        _ => Vec::new(),
    };
    Ok((title, abbrev, info, strongs, rtl, lang, features))
}

/// What a Bible has beyond plain text, judged from the sampled chapters (Gen 1, Psa 23, Mat 5,
/// Joh 3) and which books it has.
fn bible_features(c: &Connection, sample: &str, strongs: bool) -> rusqlite::Result<Vec<&'static str>> {
    let sample = sample.to_ascii_lowercase();
    let has = |sql: &str| c.query_row(sql, [], |_| Ok(())).optional().map(|r| r.is_some());
    let notes = sample.contains("<not>")
        || has("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'Notes'")? && has("SELECT 1 FROM Notes LIMIT 1")?;
    let (ot, nt) =
        (has("SELECT 1 FROM Bible WHERE Book BETWEEN 1 AND 39 LIMIT 1")?, has("SELECT 1 FROM Bible WHERE Book BETWEEN 40 AND 66 LIMIT 1")?);
    let mut f = Vec::new();
    if strongs {
        f.push("Strong's numbers");
    }
    if sample.contains("<tvm>") {
        f.push("Grammar");
    }
    if sample.contains("<gra>") {
        f.push("Glosses");
    }
    if notes {
        f.push("Notes");
    }
    if sample.contains("<red>") {
        f.push("Words of Jesus in red");
    }
    if has("SELECT 1 FROM Bible WHERE Book > 66 LIMIT 1")? {
        f.push("Apocrypha");
    }
    if ot && !nt {
        f.push("Old Testament only");
    }
    if nt && !ot {
        f.push("New Testament only");
    }
    Ok(f)
}

/// The language a Bible is written in, judged from the letters outside its markup: what most
/// of them are written in, once there are at least three. Scripts that span several languages
/// go further: Persian is told from Arabic by its extra letters, Cyrillic is told apart by the letters its neighbours do not use, and Latin
/// script is scored against word lists — English included, so it wins its own Bibles; None
/// when English wins or nothing does, which the app groups as English. Interlinear Bibles
/// count as their original language, whose letters usually outnumber the English glosses.
fn detect_lang(html: &str) -> Option<&'static str> {
    const NAMES: [&str; 23] = [
        "Chinese",
        "Hebrew & Aramaic",
        "Greek",
        "Syriac",
        "Arabic",
        "Hindi",
        "Bengali",
        "Punjabi",
        "Gujarati",
        "Odia",
        "Tamil",
        "Telugu",
        "Kannada",
        "Malayalam",
        "Thai",
        "Burmese",
        "Khmer",
        "Georgian",
        "Armenian",
        "Ethiopic",
        "Japanese",
        "Korean",
        "Cherokee",
    ];
    let mut n = [0u32; 23];
    let mut cyr = 0u32;
    let mut tag = false;
    for ch in html.chars() {
        match ch {
            '<' => tag = true,
            '>' => tag = false,
            _ if tag => {}
            '\u{3400}'..='\u{4DBF}' | '\u{4E00}'..='\u{9FFF}' | '\u{F900}'..='\u{FAFF}' | '\u{20000}'..='\u{2FA1F}' => n[0] += 1,
            '\u{0590}'..='\u{05FF}' | '\u{FB4D}'..='\u{FBFF}' => n[1] += 1,
            '\u{0370}'..='\u{03FF}' | '\u{1F00}'..='\u{1FFF}' => n[2] += 1,
            '\u{0700}'..='\u{074F}' | '\u{0860}'..='\u{086F}' => n[3] += 1,
            '\u{0600}'..='\u{06FF}' | '\u{0750}'..='\u{077F}' | '\u{FB50}'..='\u{FDFF}' | '\u{FE70}'..='\u{FEFF}' => n[4] += 1,
            '\u{0900}'..='\u{097F}' => n[5] += 1,
            '\u{0980}'..='\u{09FF}' => n[6] += 1,
            '\u{0A00}'..='\u{0A7F}' => n[7] += 1,
            '\u{0A80}'..='\u{0AFF}' => n[8] += 1,
            '\u{0B00}'..='\u{0B7F}' => n[9] += 1,
            '\u{0B80}'..='\u{0BFF}' => n[10] += 1,
            '\u{0C00}'..='\u{0C7F}' => n[11] += 1,
            '\u{0C80}'..='\u{0CFF}' => n[12] += 1,
            '\u{0D00}'..='\u{0D7F}' => n[13] += 1,
            '\u{0E00}'..='\u{0E7F}' => n[14] += 1,
            '\u{1000}'..='\u{109F}' => n[15] += 1,
            '\u{1780}'..='\u{17FF}' => n[16] += 1,
            '\u{10A0}'..='\u{10FF}' => n[17] += 1,
            '\u{0530}'..='\u{058F}' => n[18] += 1,
            '\u{1200}'..='\u{137F}' => n[19] += 1,
            '\u{3040}'..='\u{30FF}' => n[20] += 1,
            '\u{AC00}'..='\u{D7AF}' | '\u{1100}'..='\u{11FF}' => n[21] += 1,
            '\u{13A0}'..='\u{13FF}' => n[22] += 1,
            '\u{400}'..='\u{52F}' => cyr += 1,
            _ => {}
        }
    }
    // Japanese writes its nouns in Han characters: any real kana means Japanese, not Chinese.
    if n[20] >= 3 {
        return Some("Japanese");
    }
    let (best, count) = n.iter().enumerate().max_by_key(|(_, c)| **c)?;
    if *count >= 3 {
        if NAMES[best] == "Arabic" && is_persian(html) {
            return Some("Persian");
        }
        return Some(NAMES[best]);
    }
    if cyr >= 3 {
        return Some(cyrillic_lang(&plain(html)));
    }
    latin_lang(&plain(html)).or_else(|| romanized_chinese(html).then_some("Chinese"))
}

/// Whether text in Arabic script is Persian: it has the four letters Persian adds to Arabic's (about
/// 3 in 100 of a Persian Bible's letters, none of an Arabic one's), and next to none of those that
/// Urdu, Kurdish, Pashto and Uyghur, which have the four too, add besides (about 20 in 100 of theirs).
/// Those stay grouped as Arabic. The Persian forms of kaf and yeh prove nothing: they are typed in both.
fn is_persian(html: &str) -> bool {
    let (mut letters, mut persian, mut others) = (0u32, 0u32, 0u32);
    let mut tag = false;
    for ch in html.chars() {
        match ch {
            '<' => tag = true,
            '>' => tag = false,
            _ if tag => {}
            'پ' | 'چ' | 'ژ' | 'گ' => {
                letters += 1;
                persian += 1;
            }
            'ک' | 'ی' | '\u{0620}'..='\u{064A}' => letters += 1,
            '\u{0672}'..='\u{06D5}' => {
                letters += 1;
                others += 1;
            }
            _ => {}
        }
    }
    persian * 100 >= letters.max(1) && others * 20 < letters
}

/// Which Cyrillic language, by the letters only its own alphabet has. Plain Cyrillic with none
/// of them (early prints, translations into neighbouring languages that keep the old spelling)
/// is grouped as Russian.
fn cyrillic_lang(text: &str) -> &'static str {
    let has = |f: fn(char) -> bool| text.contains(f);
    if text.contains('ў') {
        "Belarusian"
    } else if has(|c| matches!(c, 'ћ' | 'ђ')) {
        "Serbian"
    } else if has(|c| matches!(c, 'ѓ' | 'ќ')) {
        "Macedonian"
    } else if has(|c| matches!(c, 'ї' | 'є')) {
        "Ukrainian"
    } else if has(|c| matches!(c, 'ы' | 'э' | 'ё')) {
        "Russian"
    } else if text.contains('ъ') {
        "Bulgarian"
    } else {
        "Russian"
    }
}

/// The text outside markup, lower-cased, runs of whitespace collapsed to one space and the
/// whole padded, so word lists can match " que " anywhere.
fn plain(html: &str) -> String {
    let mut out = String::with_capacity(html.len() + 2);
    out.push(' ');
    let mut tag = false;
    let mut space = true;
    for ch in html.chars() {
        match ch {
            '<' => tag = true,
            '>' => tag = false,
            _ if tag => {}
            c if c.is_whitespace() => space = true,
            c => {
                if space {
                    out.push(' ');
                }
                space = false;
                out.extend(c.to_lowercase());
            }
        }
    }
    out.push(' ');
    out
}

/// Latin-script Bibles: which language its words show it to be. The letters and words below
/// are ones English Bibles do not use; English is scored too, and a language wins only by
/// beating it, reaching five, and having six word hits. None when English wins or nothing does.
fn latin_lang(text: &str) -> Option<&'static str> {
    const LANGS: &[(&str, &str, &[&str])] = &[
        (
            "English",
            "",
            &[
                " the ", " and ", " of ", " to ", " that ", " thou ", " saith ", " lord ", " jesus ", " they ", " their ", " was ",
                " you ", " your ", " with ", " for ",
            ],
        ),
        ("Spanish", "ñ¿¡", &[" que ", " los ", " las ", " con ", " para ", " por ", " una ", " porque ", " ustedes ", " dijo ", " esta "]),
        ("Portuguese", "ãõ", &[" não ", " está ", " são ", " disse ", " vós ", " também ", " aos ", " vossa "]),
        (
            "French",
            "",
            &[
                " et ", " est ", " dans ", " une ", " vous ", " qui ", " pas ", " avec ", " leur ", " très ", " était ", " dit ", " les ",
                " des ",
            ],
        ),
        ("Latin", "", &[" eius ", " quod ", " cum ", " autem ", " dixit ", " erat ", " et ", " est ", " qui ", " sunt "]),
        ("German", "ßü", &[" und ", " ist ", " nicht ", " mit ", " von ", " das ", " euch ", " sprach ", " ihnen ", " denn ", " ihr "]),
        ("Dutch", "", &[" het ", " een ", " zijn ", " niet ", " dat ", " gij ", " is ", " van ", " en ", " der ", " hij "]),
        ("Afrikaans", "", &[" 'n ", " vir ", " hulle ", " hy ", " is ", " het ", " van ", " en "]),
        ("Swedish", "", &[" och ", " att ", " är ", " för ", " till ", " honom ", " sig "]),
        ("Danish", "", &[" og ", " af ", " thi ", " dog ", " jeg ", " sig ", " blev ", " uden ", " sagde ", " dem "]),
        ("Norwegian", "", &[" og ", " på ", " jeg ", " han ", " alle ", " ble ", " uten ", " sa "]),
        ("Icelandic", "þ", &[" og ", " var "]),
        ("Finnish", "", &[" että ", " hän ", " myös ", " sanoi ", " ovat ", " oli ", " sen ", " tämän ", " kanssa "]),
        ("Estonian", "", &[" ütles ", " nende ", " tema ", " selle ", " ning ", " mitte ", " oli "]),
        ("Italian", "", &[" che ", " gli ", " sono ", " disse ", " per ", " con ", " voi ", " loro "]),
        ("Czech", "řěů", &[" je ", " jak ", " že ", " pro ", " vůli ", " pravil "]),
        ("Slovak", "ľĺŕ", &[" sa ", " tom ", " lebo "]),
        ("Slovenian", "", &[" in ", " ter ", " rekel ", " je ", " vse "]),
        ("Croatian", "ć", &[" koji ", " reče ", " njega ", " je ", " sve ", " tome "]),
        ("Polish", "łśźżćń", &[" nie ", " że ", " się ", " ich ", " dla ", " rzekł "]),
        ("Hungarian", "őű", &[" és ", " hogy ", " nem ", " mert ", " azt ", " monda "]),
        ("Romanian", "ăîșț", &[" și ", " este ", " pentru ", " care ", " lor "]),
        ("Albanian", "ë", &[" dhe ", " në ", " të ", " për ", " sepse ", " ky ", " kjo "]),
        ("Indonesian", "", &[" dan ", " yang ", " untuk ", " dengan ", " itu ", " akan ", " mereka "]),
        ("Turkish", "ıığş", &[" ve ", " için ", " ile ", " dedi ", " olduğunu ", " kendisi "]),
        ("Vietnamese", "", &[" và ", " của ", " được ", " không ", " đức ", " chúa ", " cùng ", " người "]),
        ("Tagalog", "", &[" ang ", " ng ", " mga ", " ay ", " sa ", " kayo ", " ninyo "]),
        ("Swahili", "", &[" kwa ", " wala ", " yule ", " mungu ", " yesu ", " kristo ", " bwana ", " maana "]),
        ("Haitian", "èò", &[" nan ", " bondye ", " jezi ", " senyè ", " paske ", " lanmò ", " lanmou ", " pitit "]),
    ];
    let score = |letters: &str, words: &[&str]| -> (u32, u32) {
        let w = words.iter().map(|w| text.matches(w).count() as u32).sum();
        (text.chars().filter(|c| letters.contains(*c)).count() as u32 + w, w)
    };
    let (english, _) = score(LANGS[0].1, LANGS[0].2);
    let mut best: Option<(&'static str, u32)> = None;
    for (name, letters, words) in &LANGS[1..] {
        let (s, w) = score(letters, words);
        // Letters alone never win: alphabets collide (Vietnamese đ is Croatian, Welsh ô is Slovak).
        if s >= 5 && w >= 6 && s > english && best.is_none_or(|(_, b)| s > b) {
            best = Some((name, s));
        }
    }
    best.map(|(name, _)| name)
}

/// Chinese Bibles written in romanization with tone digits ("hei2co1 san4"): many short
/// lower-case syllables, each ending in a digit 1–6. Strong's numbers (G1492) do not count:
/// their letters are capitals, or only one.
fn romanized_chinese(html: &str) -> bool {
    let (mut n, mut letters, mut tag) = (0, 0u32, false);
    for ch in html.chars() {
        match ch {
            '<' => tag = true,
            '>' => tag = false,
            _ if tag => {}
            '1'..='6' if (2..=6).contains(&letters) => {
                n += 1;
                letters = 0;
            }
            'a'..='z' => letters += 1,
            _ => letters = 0,
        }
    }
    n >= 30
}

/// Whether most of the letters outside markup are in a right-to-left script (Hebrew, Syriac, Arabic, …).
fn is_rtl_text(html: &str) -> bool {
    let (mut rtl, mut ltr, mut tag) = (0, 0, false);
    for ch in html.chars() {
        match ch {
            '<' => tag = true,
            '>' => tag = false,
            _ if tag || !ch.is_alphabetic() => {}
            '\u{0590}'..='\u{08FF}' | '\u{FB1D}'..='\u{FDFF}' | '\u{FE70}'..='\u{FEFF}' => rtl += 1,
            _ => ltr += 1,
        }
    }
    rtl > ltr
}

/// A small invented module library for tests that need to read modules but can't rely on the
/// user's library being there: two Bibles (one with Strong's numbers), a commentary, a dictionary,
/// a lexicon, a devotional and a reference book. All the content is made up for the tests (the
/// privacy rule in PRODUCT.md). It is built once per test process in a temporary folder; nothing
/// here reads or touches the user's folders, so these tests run on any machine, CI included.
#[cfg(test)]
pub mod fixture {
    use super::*;
    use rusqlite::params;
    use std::sync::OnceLock;

    /// The invented book both Bibles carry: book 1, chapters 1-2, plain text.
    pub const PLAIN: [(i64, i64, i64, &str); 6] = [
        (1, 1, 1, "In the first hour the Keeper of the garden opened the gate of the morning."),
        (1, 1, 2, "And the gate was empty, and light was spoken over the garden."),
        (1, 1, 3, "And the light was good; and the Keeper divided the light from the shadow."),
        (1, 1, 4, "The Keeper called the gate Hevel, and the wall about it Sea."),
        (1, 2, 1, "These are the keepings of the garden and the gate, in the hour that they were made."),
        (1, 2, 2, "For hevel is a breath of morning, says the Keeper, and all the garden is a breath."),
    ];

    /// The same book with Strong's numbers on "light" (plain `<num>`, as English Strong's Bibles
    /// write it) and on "hevel" (HTML-escaped, as the Greek and Hebrew Strong's Bibles do).
    pub const NUMS: [(i64, i64, i64, &str); 6] = [
        (1, 1, 1, "In the first hour the Keeper of the garden opened the gate of the morning."),
        (1, 1, 2, "And the gate was empty, and <num>H216</num>light was spoken over the garden."),
        (1, 1, 3, "And the <num>H216</num>light was good; and the Keeper divided the light from the shadow."),
        (1, 1, 4, "The Keeper called the gate Hevel, and the wall about it Sea."),
        (1, 2, 1, "These are the keepings of the garden and the gate, in the hour that they were made."),
        (1, 2, 2, "For &lt;num&gt;H216&lt;/num&gt;hevel is a breath of morning, says the Keeper, and all the garden is a breath."),
    ];

    /// The fixture folder, built once per test process.
    pub fn dir() -> &'static Path {
        static FIXTURE: OnceLock<PathBuf> = OnceLock::new();
        FIXTURE.get_or_init(|| {
            let d = std::env::temp_dir().join(format!("tes-fixture-{}", std::process::id()));
            let _ = std::fs::remove_dir_all(&d);
            std::fs::create_dir_all(&d).unwrap();
            bible(&d.join("maker.bbli"), "Maker's Garden", "maker", false);
            bible(&d.join("number.bbli"), "Garden With Numbers", "number", true);
            commentary(&d.join("notes.cmti"));
            dictionary(&d.join("topics.dcti"));
            lexicon(&d.join("strong.lexi"));
            devotional(&d.join("hours.devi"));
            reference(&d.join("almanac.refi"));
            d
        })
    }

    /// A library read from the fixture folder.
    pub fn library() -> Library {
        Library::scan(vec![(Source::App, dir().to_path_buf())])
    }

    fn bible(path: &Path, title: &str, abbrev: &str, strongs: bool) {
        let c = Connection::open(path).unwrap();
        c.execute_batch(
            "CREATE TABLE Details (Title TEXT, Abbreviation TEXT, Information TEXT, Version INT, OldTestament BOOL, NewTestament BOOL, Apocrypha BOOL, Strongs BOOL, RightToLeft BOOL);
             CREATE TABLE Bible (Book INT, Chapter INT, Verse INT, Scripture TEXT);",
        )
        .unwrap();
        c.execute("INSERT INTO Details VALUES (?1,?2,?3,1,1,0,0,?4,0)", params![title, abbrev, "A made-up Bible for tests.", strongs])
            .unwrap();
        for (b, ch, v, t) in if strongs { NUMS } else { PLAIN } {
            c.execute("INSERT INTO Bible VALUES (?1,?2,?3,?4)", params![b, ch, v, t]).unwrap();
        }
    }

    fn commentary(path: &Path) {
        let c = Connection::open(path).unwrap();
        c.execute_batch(
            "CREATE TABLE Details (Title TEXT, Abbreviation TEXT, Information TEXT, Version INT);
             CREATE TABLE BookCommentary (Book INT, Comments TEXT);
             CREATE TABLE ChapterCommentary (Book INT, Chapter INT, Comments TEXT);
             CREATE TABLE VerseCommentary (Book INT, ChapterBegin INT, VerseBegin INT, ChapterEnd INT, VerseEnd INT, Comments TEXT);",
        )
        .unwrap();
        c.execute("INSERT INTO Details VALUES ('Notes on the Garden','notes','A made-up commentary for tests.',1)", []).unwrap();
        c.execute("INSERT INTO BookCommentary VALUES (1,'A book note: the garden and its Keeper.')", []).unwrap();
        c.execute("INSERT INTO ChapterCommentary VALUES (1,2,'A chapter note for the second hour of the garden.')", []).unwrap();
        c.execute(
            "INSERT INTO VerseCommentary VALUES (1,1,1,1,2,'Two notes on the opening of the gate and the light spoken over it.')",
            [],
        )
        .unwrap();
    }

    fn dictionary(path: &Path) {
        let c = Connection::open(path).unwrap();
        c.execute_batch(
            "CREATE TABLE Details (Title TEXT, Abbreviation TEXT, Information TEXT, Version INT);
             CREATE TABLE Dictionary (Topic TEXT, Definition TEXT);",
        )
        .unwrap();
        c.execute("INSERT INTO Details VALUES ('Topics for Tests','topics','A made-up dictionary for tests.',1)", []).unwrap();
        for (topic, def) in [
            ("Light", "The first thing spoken in the garden; a made-up entry."),
            ("Gate", "The opening the Keeper made in the wall; a made-up entry."),
        ] {
            c.execute("INSERT INTO Dictionary VALUES (?1,?2)", params![topic, def]).unwrap();
        }
    }

    fn lexicon(path: &Path) {
        let c = Connection::open(path).unwrap();
        c.execute_batch(
            "CREATE TABLE Details (Title TEXT, Abbreviation TEXT, Information TEXT, Version INT);
             CREATE TABLE Lexicon (Topic TEXT, Definition TEXT);",
        )
        .unwrap();
        c.execute("INSERT INTO Details VALUES ('A Garden Lexicon','strong','A made-up lexicon for tests.',1)", []).unwrap();
        for (topic, def) in [("H216", "light, shining; a made-up lexicon entry."), ("H300", "to divide, part; a made-up lexicon entry.")] {
            c.execute("INSERT INTO Lexicon VALUES (?1,?2)", params![topic, def]).unwrap();
        }
    }

    fn devotional(path: &Path) {
        let c = Connection::open(path).unwrap();
        c.execute_batch(
            "CREATE TABLE Details (Title TEXT, Abbreviation TEXT, Information TEXT, Version INT);
             CREATE TABLE Devotional (Month INT, Day INT, Devotion TEXT);",
        )
        .unwrap();
        c.execute("INSERT INTO Details VALUES ('Hours of the Garden','hours','A made-up devotional for tests.',1)", []).unwrap();
        for (month, day, text) in
            [(1, 1, "The morning gate: a made-up devotion."), (1, 2, "The breath of morning: another made-up devotion.")]
        {
            c.execute("INSERT INTO Devotional VALUES (?1,?2,?3)", params![month, day, text]).unwrap();
        }
    }

    fn reference(path: &Path) {
        let c = Connection::open(path).unwrap();
        c.execute_batch(
            "CREATE TABLE Details (Title TEXT, Abbreviation TEXT, Information TEXT, Version INT, Graphics BOOL);
             CREATE TABLE Reference (Chapter TEXT, Content TEXT);",
        )
        .unwrap();
        c.execute("INSERT INTO Details VALUES ('A Garden Almanac','almanac','A made-up reference book for tests.',1,0)", []).unwrap();
        c.execute(
            "INSERT INTO Reference VALUES ('The garden','Hevel the gate, and the wall about it; Sea the gathering of the waters.')",
            [],
        )
        .unwrap();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_fixture_reads_as_a_library() {
        let lib = fixture::library();
        assert_eq!(lib.modules.len(), 7, "ids: {:?}", lib.modules.iter().map(|m| &m.id).collect::<Vec<_>>());
        assert!(!lib.module(Kind::Bible, "maker").unwrap().strongs);
        assert!(lib.module(Kind::Bible, "number").unwrap().strongs, "the <num> markup should read as Strong's");
        for (kind, id) in [
            (Kind::Commentary, "notes"),
            (Kind::Dictionary, "topics"),
            (Kind::Lexicon, "strong"),
            (Kind::Devotional, "hours"),
            (Kind::Reference, "almanac"),
        ] {
            assert!(lib.module(kind, id).is_ok(), "{} {} should read", kind.name(), id);
        }
    }

    #[test]
    fn escapes_uri_characters() {
        assert_eq!(url_escape("/a b/kjv+.bbli"), "/a%20b/kjv%2b.bbli");
        assert_eq!(url_escape("/x?y#z%"), "/x%3fy%23z%25");
    }

    #[test]
    fn maps_titles() {
        assert!(is_maps_title("English Standard Version Maps"));
        assert!(is_maps_title("Smith Bible Atlas"));
        assert!(!is_maps_title("Dispensational Truth Charts (Clarence Larkin)"));
        assert!(!is_maps_title("Mapping the Mind"));
    }

    #[test]
    fn right_to_left_text() {
        assert!(is_rtl_text("בְּרֵאשִׁית<num>H7225</num> בָּרָא"));
        assert!(!is_rtl_text("In the beginning<num>H7225</num>"));
        assert!(!is_rtl_text("Βίβλος γενέσεως"));
    }

    #[test]
    fn language_from_script() {
        assert_eq!(detect_lang("亚伯拉罕的後裔，大卫的子孙"), Some("Chinese"));
        assert_eq!(detect_lang("בְּרֵאשִׁית<num>H7225</num> בָּרָא"), Some("Hebrew & Aramaic"));
        assert_eq!(detect_lang("Ἐν ἀρχῇ ἦν ὁ Λόγος"), Some("Greek"));
        assert_eq!(detect_lang("In the beginning was the Word<num>G25</num>"), None);
        assert_eq!(detect_lang("<p><red>said</red></p>"), None);
        // An interlinear: the original's letters outnumber the English glosses.
        assert_eq!(detect_lang("ἀρχῇ <gra>beginning</gra> λόγος <gra>word</gra> ἦν <gra>was</gra>"), Some("Greek"));
        assert_eq!(detect_lang("इब्रानहम क वंशज दायूद क पुत्र"), Some("Hindi"));
        assert_eq!(detect_lang("এই হল যীশু খ্রীষ্টের বংশ তালিকা"), Some("Bengali"));
        assert_eq!(detect_lang("ஆபிராகாமுடைய வம்சாவளியை"), Some("Tamil"));
        assert_eq!(detect_lang("مُحَمَّدٌ رَسُولُ اللَّهِ"), Some("Arabic"));
        assert_eq!(detect_lang("ܟܬܒܐ ܕܒܪܝܬ ܫܡܝܢܐ ܘܐܪܥܐ"), Some("Syriac"));
        assert_eq!(detect_lang("初にことばなるかみは"), Some("Japanese"));
        assert_eq!(detect_lang("ᎤᏂᏣᏘᏃ ᏫᏚᎪᎲ ᎤᏌᎯᎸ ᎤᎿᎭᎷᏎᎢ"), Some("Cherokee"));
    }

    #[test]
    fn persian_told_from_arabic() {
        // John 3:16 in each: the Old Persian Version, Van Dyck, and Urdu and Sorani Kurdish of our own.
        let fa = "زیرا خدا جهان را اینقدر محبت نمود که پسر یگانه خود را داد تا هر که بر او ایمان آورد، هلاک نگردد بلکه حیات جاودانی یابد.";
        let ar = "لأنه هكذا أحب الله العالم حتى بذل ابنه الوحيد، لكي لا يهلك كل من يؤمن به، بل تكون له الحياة الأبدية.";
        let ur = "کیونکہ خدا نے دنیا سے ایسی محبت رکھی کہ اس نے اپنا اکلوتا بیٹا بخش دیا تاکہ جو کوئی اس پر ایمان لائے ہلاک نہ ہو بلکہ ہمیشہ کی زندگی پائے، گناہ سے چھوٹے۔";
        let ku = "چونکە خودا ئەوەندە جیهانی خۆشویست، کوڕە تاقانەکەی خۆی بەخشی، تاکو هەرکەسێک باوەڕی پێ بهێنێت لەناو نەچێت، بەڵکو ژیانی هەتاهەتایی هەبێت.";
        assert_eq!(detect_lang(fa), Some("Persian"));
        assert_eq!(detect_lang(ar), Some("Arabic"));
        // Arabic typed with the Persian kaf and yeh is still Arabic.
        assert_eq!(detect_lang(&ar.replace('ك', "ک").replace('ي', "ی")), Some("Arabic"));
        // The letters inside markup don't count.
        assert_eq!(detect_lang(&format!("<a title='گچپژ گچپژ'>{ar}</a>")), Some("Arabic"));
        assert_eq!(detect_lang(ur), Some("Arabic"));
        assert_eq!(detect_lang(ku), Some("Arabic"));
    }

    #[test]
    fn language_from_cyrillic_letters() {
        assert_eq!(detect_lang("В начало Бог създаде небето. А земята беше пуста и неустроена."), Some("Bulgarian"));
        assert_eq!(detect_lang("В начале сотворил Бог небо и землю. Земля же была безвидна и пуста."), Some("Russian"));
        assert_eq!(detect_lang("І сказав Бог: нехай буде світло. І сталося світло, і побачив Бог, що добре є."), Some("Ukrainian"));
        assert_eq!(detect_lang("На пачатку стварыў Бог неба і зямлю. А зямля была нябачная і пустая."), Some("Belarusian"));
        assert_eq!(detect_lang("У почетку створи Бог небо и земљу. Земља беше пуста; и нећу рећи више."), Some("Serbian"));
        assert_eq!(detect_lang("Во почетокот Бог ги созда небото и земјата. А земјата беше празна, рекол ѓорѓија."), Some("Macedonian"));
    }

    #[test]
    fn language_from_latin_words() {
        let es = "En el principio creó Dios los cielos y la tierra. Y la tierra estaba desordenada y vacía, y las tinieblas estaban sobre la faz del abismo. Y el Espíritu de Dios se movía sobre la faz de las aguas. Y dijo Dios: Sea la luz; y fue la luz. Y vio Dios la luz, que era buena. Y apartó Dios la luz de las tinieblas.";
        assert_eq!(detect_lang(es), Some("Spanish"));
        let de = "Im Anfang schuf Gott den Himmel und die Erde. Und die Erde war wüst und leer; und es war finster auf der Tiefe. Und Gott sprach: Es werde Licht! und es ward Licht. Und Gott sah das Licht, dass es gut sei; und Gott sonderte das Licht von der Finsternis.";
        assert_eq!(detect_lang(de), Some("German"));
        let fr = "Au commencement Dieu créa les cieux et la terre. Et la terre était sans forme et vide; et les ténèbres étaient sur la face de l'abîme. Et Dieu dit: Que la lumière soit!";
        assert_eq!(detect_lang(fr), Some("French"));
        let la = "In principio creavit Deus caelum et terram. Terra autem erat inanis et vacua, et tenebrae erant super faciem abyssi. Et dixit Deus: Fiat lux, et facta est lux. Et vidit Deus lucem quod esset bona.";
        assert_eq!(detect_lang(la), Some("Latin"));
        // English stays None: it wins its own Bibles.
        let en = "In the beginning God created the heaven and the earth. And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.";
        assert_eq!(detect_lang(en), None);
        // Strong's numbers are not tone digits.
        assert_eq!(
            detect_lang("In the beginning<num>G1492</num> was the word<num>H7225</num> and God<num>G2316</num> said<num>G2036</num>"),
            None
        );
    }

    #[test]
    fn language_from_romanization() {
        let jyutping =
            "<p>hei2co1 san4 cong3zou6 tin1dei6 dei6 si6 hung1heoi1 wan4deon6 jyun4jan6 seoi1 mong6 wai2fat1 gwai3</p>".repeat(4);
        assert_eq!(detect_lang(&jyutping), Some("Chinese"));
    }

    #[test]
    fn chooses_which_copy() {
        let root = std::env::temp_dir().join(format!("tes-copies-{}", std::process::id()));
        let (app, esword) = (root.join("app"), root.join("esword"));
        for (dir, title) in [(&app, "Ours"), (&esword, "e-Sword")] {
            std::fs::create_dir_all(dir).unwrap();
            let c = Connection::open(dir.join("wesley.cmti")).unwrap();
            c.execute_batch(&format!(
                "CREATE TABLE Details (Title, Abbreviation, Information, Version); INSERT INTO Details VALUES ('{title}', 'W', '', 1);"
            ))
            .unwrap();
        }
        let dirs = || vec![(Source::Bundled, app.clone()), (Source::Esword, esword.clone())];
        let ours = Library::scan(dirs());
        assert_eq!((ours.modules.len(), ours.modules[0].title.as_str()), (1, "Ours"));
        assert_eq!(ours.modules[0].copies, vec![Source::Bundled, Source::Esword]);
        let theirs = Library::scan_choosing(dirs(), &HashSet::from([key(Kind::Commentary, "wesley")]));
        assert_eq!((theirs.modules.len(), theirs.modules[0].title.as_str(), theirs.modules[0].source), (1, "e-Sword", Source::Esword));
        assert_eq!(theirs.modules[0].copies, vec![Source::Bundled, Source::Esword]);
        let _ = std::fs::remove_dir_all(&root);
    }

    /// A folder the system won't let the app read is reported; one that isn't there is not.
    #[cfg(unix)]
    #[test]
    fn a_blocked_folder_is_reported() {
        use std::os::unix::fs::PermissionsExt;
        let root = std::env::temp_dir().join(format!("tes-blocked-{}", std::process::id()));
        let esword = root.join("esword");
        std::fs::create_dir_all(&esword).unwrap();
        std::fs::set_permissions(&esword, std::fs::Permissions::from_mode(0o000)).unwrap();
        let lib = Library::scan(vec![(Source::App, root.join("absent")), (Source::Esword, esword.clone())]);
        std::fs::set_permissions(&esword, std::fs::Permissions::from_mode(0o700)).unwrap();
        let _ = std::fs::remove_dir_all(&root);
        assert_eq!(lib.blocked, vec![Source::Esword]);
    }

    #[test]
    fn knows_esword_names_for_the_apps_books() {
        let root = std::env::temp_dir().join(format!("tes-same-as-{}", std::process::id()));
        let (app, esword) = (root.join("app"), root.join("esword"));
        for (dir, file) in
            [(&app, "foxe.refi"), (&esword, "foxes_book_of_martyrs.refi"), (&app, "josephus.refi"), (&esword, "wars_of_the_jews.refi")]
        {
            std::fs::create_dir_all(dir).unwrap();
            let c = Connection::open(dir.join(file)).unwrap();
            c.execute_batch("CREATE TABLE Details (Title, Abbreviation, Information, Version, Graphics); INSERT INTO Details VALUES ('Fox', 'F', '', 1, 0);")
                .unwrap();
        }
        let dirs = || vec![(Source::Bundled, app.clone()), (Source::Esword, esword.clone())];
        let ours = Library::scan(dirs());
        assert_eq!(ours.modules.iter().map(|m| m.id.as_str()).collect::<Vec<_>>(), ["foxe", "josephus"]); // Wars is part of Josephus
        assert_eq!((ours.modules[0].id.as_str(), ours.modules[0].source), ("foxe", Source::Bundled));
        assert_eq!(ours.modules[0].copies, vec![Source::Bundled, Source::Esword]);
        let theirs = Library::scan_choosing(dirs(), &HashSet::from([key(Kind::Reference, "foxe")]));
        assert_eq!((theirs.modules[0].id.as_str(), theirs.modules[0].source), ("foxe", Source::Esword));
        assert!(theirs.modules[0].path.ends_with("foxes_book_of_martyrs.refi"));
        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn kinds_from_extensions() {
        assert_eq!(Kind::from_ext("bbli"), Some(Kind::Bible));
        assert_eq!(Kind::from_ext("refi"), Some(Kind::Reference));
        assert_eq!(Kind::from_ext("devi"), Some(Kind::Devotional));
        assert_eq!(Kind::from_ext("dzip"), None);
    }
}
