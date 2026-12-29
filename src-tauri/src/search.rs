// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! Search across the Bible, commentaries and dictionaries. SQLite's LIKE finds candidate rows;
//! the match rules (phrase, all or any words, whole words) are applied here to the plain text,
//! so markup such as `<red>` or Strong's numbers never splits or fakes a match.
//! A hyphen inside a word doesn't count, in the query or the text: "Bethel" finds the KJV's
//! "Beth-el" and "beth-el" finds "Bethel" (Bibles differ in which they print).

use crate::library::{Kind, Library};
use rusqlite::params_from_iter;
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Clone, Copy, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Mode {
    Phrase,
    All,
    Any,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Query {
    pub text: String,
    pub mode: Mode,
    pub whole_words: bool,
    pub bible: String,
    /// Book range, inclusive (1–66).
    pub book_from: i64,
    pub book_to: i64,
    /// A Strong's number search ("G509") runs against this Bible.
    pub strongs_bible: Option<String>,
}

#[derive(Serialize)]
pub struct VerseMatch {
    pub book: i64,
    pub chapter: i64,
    pub verse: i64,
    pub text: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommentMatch {
    pub book: i64,
    pub chapter_begin: i64,
    pub verse_begin: i64,
    pub chapter_end: i64,
    pub verse_end: i64,
    pub snippet: String,
}

/// A chapter of a book (or a devotional's day, "September 24") with a match: its title, and the text round it.
#[derive(Serialize)]
pub struct BookMatch {
    pub title: String,
    pub snippet: String,
}

#[derive(Serialize)]
pub struct ModuleMatches<T> {
    pub module: String,
    pub title: String,
    pub abbrev: String,
    pub count: usize,
    pub hits: Vec<T>,
}

#[derive(Serialize)]
pub struct Results {
    pub bible: ModuleMatches<VerseMatch>,
    pub commentaries: Vec<ModuleMatches<CommentMatch>>,
    pub dictionaries: Vec<ModuleMatches<String>>,
    /// Reference books, then devotionals.
    pub books: Vec<ModuleMatches<BookMatch>>,
    pub devotionals: Vec<ModuleMatches<BookMatch>>,
    /// True when the query was a Strong's number.
    pub strongs: bool,
}

const MAX_VERSES: usize = 500;
const MAX_COMMENT_HITS: usize = 50;
const MAX_TOPICS: usize = 60;

/// Plain text: tags removed, Strong's numbers and note markers dropped, common entities decoded. Case is kept;
/// matching lower-cases with `lower`.
pub fn plain(html: &str) -> String {
    let unmasked = crate::content::unmask_escaped(html);
    let html = unmasked.as_deref().unwrap_or(html);
    let mut out = String::with_capacity(html.len());
    let mut chars = html.char_indices().peekable();
    while let Some((i, ch)) = chars.next() {
        if ch == '<' {
            // Skip a <num>…</num> or <not>…</not> run entirely: a Strong's number or a note's marker is not part of the text.
            let close = if html[i..].starts_with("<num>") {
                Some("</num>")
            } else if html[i..].starts_with("<not>") {
                Some("</not>")
            } else {
                None
            };
            if let Some(close) = close {
                if let Some(end) = html[i..].find(close) {
                    let stop = i + end + 6;
                    while let Some(&(j, _)) = chars.peek() {
                        if j >= stop {
                            break;
                        }
                        chars.next();
                    }
                    continue;
                }
            }
            let tag_end = html[i..].find('>').map(|e| i + e);
            let is_block = html[i..].starts_with("<p") || html[i..].starts_with("</p") || html[i..].starts_with("<br");
            if let Some(stop) = tag_end {
                while let Some(&(j, _)) = chars.peek() {
                    if j > stop {
                        break;
                    }
                    chars.next();
                }
                if is_block {
                    out.push(' ');
                }
                continue;
            }
        }
        if ch == '&' {
            if let Some(semi) = html[i..].find(';').filter(|&s| s <= 8) {
                let ent = &html[i + 1..i + semi];
                let decoded = match ent {
                    "amp" => Some('&'),
                    "quot" | "#147" | "#148" => Some('"'),
                    "#146" | "#145" | "apos" => Some('\''),
                    "nbsp" => Some(' '),
                    "mdash" => Some('—'),
                    "ndash" => Some('–'),
                    "hellip" => Some('…'),
                    "lsquo" | "rsquo" => Some('’'),
                    "ldquo" => Some('“'),
                    "rdquo" => Some('”'),
                    "lt" => Some('<'),
                    "gt" => Some('>'),
                    _ => ent.strip_prefix('#').and_then(|n| n.parse::<u32>().ok()).and_then(char::from_u32),
                };
                if let Some(d) = decoded {
                    out.push(d);
                    while let Some(&(j, _)) = chars.peek() {
                        if j > i + semi {
                            break;
                        }
                        chars.next();
                    }
                    continue;
                }
            }
        }
        out.push(ch);
    }
    out
}

fn is_word_char(c: char) -> bool {
    c.is_alphanumeric() || c == '\''
}

fn find_term(hay: &str, term: &str, whole: bool) -> Option<usize> {
    let mut start = 0;
    while let Some(pos) = hay[start..].find(term) {
        let at = start + pos;
        if !whole {
            return Some(at);
        }
        let before = hay[..at].chars().next_back();
        let after = hay[at + term.len()..].chars().next();
        if !before.is_some_and(is_word_char) && !after.is_some_and(is_word_char) {
            return Some(at);
        }
        start = at + term.len().max(1);
        if start >= hay.len() {
            break;
        }
    }
    None
}

/// Lower case by Unicode rules, a character at a time (the query is lowered the same way). For
/// non-ASCII text, also where each byte of the result came from in `s`, as lowering can change
/// lengths ("İ" is two characters lowered).
pub fn lower(s: &str) -> (String, Option<Vec<usize>>) {
    if s.is_ascii() {
        return (s.to_ascii_lowercase(), None);
    }
    let (mut out, mut same) = (String::with_capacity(s.len()), true);
    for c in s.chars() {
        let n = out.len();
        out.extend(c.to_lowercase());
        same &= out.len() - n == c.len_utf8();
    }
    if same {
        return (out, None);
    }
    let (mut out, mut map) = (String::with_capacity(s.len()), Vec::with_capacity(s.len()));
    for (i, c) in s.char_indices() {
        for l in c.to_lowercase() {
            out.push(l);
            map.resize(out.len(), i);
        }
    }
    (out, Some(map))
}

/// `s` without the hyphens inside words ("Beth-el" → "Bethel"; a hyphen with a letter or digit on
/// both sides), and, if any went, where each byte of the result came from in `s`.
pub fn unhyphen(s: &str) -> (String, Option<Vec<usize>>) {
    let inner = |i: usize| {
        let before = s[..i].chars().next_back().is_some_and(char::is_alphanumeric);
        let after = s[i + 1..].chars().next().is_some_and(char::is_alphanumeric);
        before && after
    };
    if !s.char_indices().any(|(i, c)| c == '-' && inner(i)) {
        return (s.to_string(), None);
    }
    let (mut out, mut map) = (String::with_capacity(s.len()), Vec::with_capacity(s.len()));
    for (i, c) in s.char_indices() {
        if c == '-' && inner(i) {
            continue;
        }
        out.push(c);
        map.resize(out.len(), i);
    }
    (out, Some(map))
}

/// Where the first match starts in `plain_text`, if it matches the query (terms already lowered
/// and unhyphened, as `run` does).
pub fn matches(plain_text: &str, terms: &[String], phrase: &str, mode: Mode, whole: bool) -> Option<usize> {
    let (text, hyphens) = unhyphen(plain_text);
    // An ASCII query can only match ASCII letters, so the (much quicker) ASCII lowering does.
    let (lowered, map) =
        if phrase.is_ascii() && terms.iter().all(|t| t.is_ascii()) { (text.to_ascii_lowercase(), None) } else { lower(&text) };
    let at = find_lowered(&lowered, terms, phrase, mode, whole)?;
    let at = map.map_or(at, |m| m.get(at).copied().unwrap_or(text.len()));
    Some(hyphens.map_or(at, |m| m.get(at).copied().unwrap_or(plain_text.len())))
}

fn find_lowered(plain_text: &str, terms: &[String], phrase: &str, mode: Mode, whole: bool) -> Option<usize> {
    match mode {
        Mode::Phrase => find_term(plain_text, phrase, whole),
        Mode::All => {
            let mut first = None;
            for t in terms {
                let p = find_term(plain_text, t, whole)?;
                first = Some(first.map_or(p, |f: usize| f.min(p)));
            }
            first
        }
        Mode::Any => terms.iter().filter_map(|t| find_term(plain_text, t, whole)).min(),
    }
}

fn snippet(text: &str, at: usize) -> String {
    let start = text[..at].char_indices().rev().nth(140).map(|(i, _)| i).unwrap_or(0);
    let end = text[at..].char_indices().nth(220).map(|(i, _)| at + i).unwrap_or(text.len());
    let mut s = String::new();
    if start > 0 {
        s.push('…');
    }
    s.push_str(text[start..end].trim());
    if end < text.len() {
        s.push('…');
    }
    s
}

/// SQL LIKE conditions that narrow the candidates: every term for phrase/all, any for "any".
/// LIKE runs on the stored markup, where only plain ASCII letters and digits are sure to appear as
/// typed (LIKE ignores case only for ASCII, and `'` or `"` may be stored as entities). Any other
/// word can't narrow them: it is left to `matches`, and for "any" nothing narrows at all. Hyphens
/// are taken out of the text first, as the terms have none ("Beth-el" is LIKE "%bethel%").
fn like_clause(col: &str, terms: &[String], phrase: &str, mode: Mode) -> (String, Vec<String>) {
    let words: Vec<&str> = match mode {
        Mode::Phrase => phrase.split_whitespace().collect(),
        _ => terms.iter().map(String::as_str).collect(),
    };
    let narrows = |w: &str| w.chars().all(|c| c.is_ascii_alphanumeric());
    if mode == Mode::Any && !words.iter().all(|w| narrows(w)) {
        return ("1".into(), vec![]);
    }
    let pats: Vec<String> = words.iter().filter(|w| narrows(w)).map(|w| format!("%{w}%")).collect();
    if pats.is_empty() {
        return ("1".into(), vec![]);
    }
    let joiner = if mode == Mode::Any { " OR " } else { " AND " };
    let clause = pats.iter().map(|_| format!("replace({col}, '-', '') LIKE ?")).collect::<Vec<_>>().join(joiner);
    (format!("({clause})"), pats)
}

/// A Strong's number as the modules write it: G or H and digits ("G25", "H7225").
pub fn is_strongs(n: &str) -> bool {
    n.len() >= 2 && (n.starts_with('G') || n.starts_with('H')) && n[1..].chars().all(|c| c.is_ascii_digit())
}

pub fn run(lib: &Library, index: Option<&crate::index::Index>, q: &Query) -> Result<Results, String> {
    let raw = q.text.trim();
    let strongs_num = Some(raw.to_ascii_uppercase()).filter(|up| is_strongs(up));
    if let Some(num) = strongs_num {
        let bible = q.strongs_bible.clone().unwrap_or_else(|| q.bible.clone());
        let m = lib.module(Kind::Bible, &bible)?.clone();
        let hits = lib.with(Kind::Bible, &bible, |c| {
            let mut st = c.prepare("SELECT Book, Chapter, Verse, Scripture FROM Bible WHERE (Scripture LIKE ?1 OR Scripture LIKE ?2) AND Book BETWEEN ?3 AND ?4 ORDER BY Book, Chapter, Verse")?;
            let rows = st.query_map(rusqlite::params![crate::content::num_like(&num), crate::content::num_like_escaped(&num), q.book_from, q.book_to], |r| Ok(VerseMatch { book: r.get(0)?, chapter: r.get(1)?, verse: r.get(2)?, text: r.get(3)? }))?;
            rows.collect::<rusqlite::Result<Vec<_>>>()
        })?;
        let count = hits.len();
        return Ok(Results {
            bible: ModuleMatches {
                module: m.id,
                title: m.title,
                abbrev: m.abbrev,
                count,
                hits: hits.into_iter().take(MAX_VERSES).collect(),
            },
            commentaries: vec![],
            dictionaries: vec![],
            books: vec![],
            devotionals: vec![],
            strongs: true,
        });
    }

    let phrase = unhyphen(&lower(raw).0).0.split_whitespace().collect::<Vec<_>>().join(" ");
    let terms: Vec<String> = phrase.split_whitespace().map(|s| s.to_string()).collect();
    if terms.is_empty() {
        return Err("Type something to search for".into());
    }

    // Bible
    let bm = lib.module(Kind::Bible, &q.bible)?.clone();
    let (clause, pats) = like_clause("Scripture", &terms, &phrase, q.mode);
    let mut verse_hits = Vec::new();
    lib.with(Kind::Bible, &q.bible, |c| {
        let sql = format!(
            "SELECT Book, Chapter, Verse, Scripture FROM Bible WHERE Book BETWEEN {} AND {} AND {clause} ORDER BY Book, Chapter, Verse",
            q.book_from, q.book_to
        );
        let mut st = c.prepare(&sql)?;
        let mut rows = st.query(params_from_iter(pats.iter()))?;
        while let Some(r) = rows.next()? {
            let text: String = r.get::<_, Option<String>>(3)?.unwrap_or_default();
            if matches(&plain(&text), &terms, &phrase, q.mode, q.whole_words).is_some() {
                verse_hits.push(VerseMatch { book: r.get(0)?, chapter: r.get(1)?, verse: r.get(2)?, text });
            }
        }
        Ok(())
    })?;
    let bible = ModuleMatches {
        module: bm.id,
        title: bm.title,
        abbrev: bm.abbrev,
        count: verse_hits.len(),
        hits: verse_hits.into_iter().take(MAX_VERSES).collect(),
    };

    // Commentaries (TSK is a list of references, not prose: leave it out)
    let mut commentaries = Vec::new();
    for m in lib.of_kind(Kind::Commentary).filter(|m| m.id != "tsk") {
        let mut hits = Vec::new();
        let mut count = 0;
        let cols = "Book, ChapterBegin, VerseBegin, ChapterEnd, VerseEnd, Comments";
        let range = format!("Book BETWEEN {} AND {}", q.book_from, q.book_to);
        let exact = candidate_rows(
            lib,
            index,
            Kind::Commentary,
            &m.id,
            "VerseCommentary",
            cols,
            "Comments",
            &range,
            "Book, ChapterBegin, VerseBegin",
            &terms,
            &phrase,
            q,
            MAX_COMMENT_HITS,
            |r| {
                let html: String = r.get::<_, Option<String>>(5)?.unwrap_or_default();
                let p = plain(&html);
                if let Some(at) = matches(&p, &terms, &phrase, q.mode, q.whole_words) {
                    count += 1;
                    if hits.len() < MAX_COMMENT_HITS {
                        hits.push(CommentMatch {
                            book: r.get(0)?,
                            chapter_begin: r.get(1)?,
                            verse_begin: r.get(2)?,
                            chapter_end: r.get(3)?,
                            verse_end: r.get(4)?,
                            snippet: snippet(&p, at),
                        });
                    }
                }
                Ok(())
            },
        );
        match exact {
            Ok(Some(n)) => count = n,
            Ok(None) => {}
            Err(e) => eprintln!("search {}: {e}", m.id),
        }
        if count > 0 {
            commentaries.push(ModuleMatches { module: m.id.clone(), title: m.title.clone(), abbrev: m.abbrev.clone(), count, hits });
        }
    }
    commentaries.sort_by_key(|c| std::cmp::Reverse(c.count));

    // Dictionaries (the whole library, not limited by book range)
    let mut dictionaries = Vec::new();
    for m in lib.of_kind(Kind::Dictionary) {
        let mut topics = Vec::new();
        let mut count = 0;
        let exact = candidate_rows(
            lib,
            index,
            Kind::Dictionary,
            &m.id,
            "Dictionary",
            "Topic, Definition",
            "Definition",
            "1",
            "Topic COLLATE NOCASE",
            &terms,
            &phrase,
            q,
            MAX_TOPICS,
            |r| {
                let def: String = r.get::<_, Option<String>>(1)?.unwrap_or_default();
                if matches(&plain(&def), &terms, &phrase, q.mode, q.whole_words).is_some() {
                    count += 1;
                    if topics.len() < MAX_TOPICS {
                        topics.push(r.get::<_, String>(0)?);
                    }
                }
                Ok(())
            },
        );
        match exact {
            Ok(Some(n)) => count = n,
            Ok(None) => {}
            Err(e) => eprintln!("search {}: {e}", m.id),
        }
        if count > 0 {
            dictionaries.push(ModuleMatches {
                module: m.id.clone(),
                title: m.title.clone(),
                abbrev: m.abbrev.clone(),
                count,
                hits: topics,
            });
        }
    }
    dictionaries.sort_by_key(|d| std::cmp::Reverse(d.count));

    // Books and devotionals (the whole library): each chapter or day with a match, and the text round it.
    let docs = |kind: Kind| {
        let (table, cols, text, order) = match kind {
            Kind::Reference => ("Reference", "Chapter, Content", "Content", "rowid"),
            _ => ("Devotional", "Month, Day, Devotion", "Devotion", "Month, Day"),
        };
        let mut out = Vec::new();
        for m in lib.of_kind(kind) {
            let mut hits = Vec::new();
            let mut count = 0;
            let exact = candidate_rows(lib, index, kind, &m.id, table, cols, text, "1", order, &terms, &phrase, q, MAX_COMMENT_HITS, |r| {
                let (title, html) = if kind == Kind::Reference {
                    (r.get::<_, String>(0)?, r.get::<_, Option<String>>(1)?.unwrap_or_default())
                } else {
                    (crate::content::day_title(r.get(0)?, r.get(1)?), r.get::<_, Option<String>>(2)?.unwrap_or_default())
                };
                let p = plain(&html);
                if let Some(at) = matches(&p, &terms, &phrase, q.mode, q.whole_words) {
                    count += 1;
                    if hits.len() < MAX_COMMENT_HITS {
                        hits.push(BookMatch { title, snippet: snippet(&p, at) });
                    }
                }
                Ok(())
            });
            match exact {
                Ok(Some(n)) => count = n,
                Ok(None) => {}
                Err(e) => eprintln!("search {}: {e}", m.id),
            }
            if count > 0 {
                out.push(ModuleMatches { module: m.id.clone(), title: m.title.clone(), abbrev: m.abbrev.clone(), count, hits });
            }
        }
        out.sort_by_key(|b| std::cmp::Reverse(b.count));
        out
    };
    let books = docs(Kind::Reference);
    let devotionals = docs(Kind::Devotional);

    Ok(Results { bible, commentaries, dictionaries, books, devotionals, strongs: false })
}

/// Feeds `f` the rows of the module that could match. With the index (an indexed module) its
/// matches are already exact, so they are counted in SQL and only the first
/// `limit` rows, the ones shown, are loaded and passed on; the count is returned. Without it, `f`
/// gets every row LIKE finds and does its own counting, and None is returned.
#[allow(clippy::too_many_arguments)]
fn candidate_rows(
    lib: &Library,
    index: Option<&crate::index::Index>,
    kind: Kind,
    id: &str,
    table: &str,
    cols: &str,
    text_col: &str,
    filter: &str,
    order: &str,
    terms: &[String],
    phrase: &str,
    q: &Query,
    limit: usize,
    mut f: impl FnMut(&rusqlite::Row) -> rusqlite::Result<()>,
) -> Result<Option<usize>, String> {
    // An index that can't be read (damaged, say) falls back to LIKE, as an unbuilt one does.
    // A part-word search ("tithe" in "tithes") asks the index for words beginning with the terms:
    // one inside a word ("untithed") isn't found, but the slow read of every row is avoided.
    let ids = index.filter(|ix| ix.is_ready(kind, id)).and_then(|ix| {
        ix.candidates(kind, id, &crate::index::fts_query(terms, phrase, q.mode, !q.whole_words))
            .inspect_err(|e| eprintln!("index {id}: {e}"))
            .ok()
    });
    if let Some(ids) = ids {
        if ids.is_empty() {
            return Ok(Some(0));
        }
        let list = ids.iter().map(|i| i.to_string()).collect::<Vec<_>>().join(",");
        return lib.with(kind, id, |c| {
            let n: i64 = c.query_row(&format!("SELECT count(*) FROM {table} WHERE rowid IN ({list}) AND {filter}"), [], |r| r.get(0))?;
            // A few more than shown, in case the text check below turns one down.
            let sql = format!("SELECT {cols} FROM {table} WHERE rowid IN ({list}) AND {filter} ORDER BY {order} LIMIT {}", limit + 10);
            let mut st = c.prepare(&sql)?;
            let mut rows = st.query([])?;
            while let Some(r) = rows.next()? {
                f(r)?;
            }
            Ok(Some(n as usize))
        });
    }
    let (clause, pats) = like_clause(text_col, terms, phrase, q.mode);
    lib.with(kind, id, |c| {
        let sql = format!("SELECT {cols} FROM {table} WHERE {filter} AND {clause} ORDER BY {order}");
        let mut st = c.prepare(&sql)?;
        let mut rows = st.query(params_from_iter(pats.iter()))?;
        while let Some(r) = rows.next()? {
            f(r)?;
        }
        Ok(None)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plain_strips_markup_and_numbers() {
        let s = "<red>For</red><num>G1063</num> <red>God</red><num>G2316</num> so &#147;loved&#148;<p>x</p>";
        assert_eq!(plain(s), "For God so \"loved\" x ");
    }

    #[test]
    fn plain_drops_note_markers() {
        assert_eq!(plain("For <not>R8</not>God so loved the world,<not>N1</not> that"), "For God so loved the world, that");
        assert_eq!(crate::content::drop_note_marks("<red>For <not>R8</not>God</red><not>N1</not>"), "<red>For God</red>");
    }

    #[test]
    fn plain_unmasks_escaped_markup() {
        // The Greek and Hebrew Strong's Bibles escape their tags; the numbers go like plain ones.
        assert_eq!(plain("<p>&lt;grk&gt;εν&lt;num&gt;G1722&lt;/num&gt; αρχη&lt;/grk&gt;</p>"), " εν αρχη ");
        // A &lt; that opens no tag stays text.
        assert_eq!(plain("gates &lt;10"), "gates <10");
    }

    #[test]
    fn whole_words() {
        let t = "he was born again, and again";
        assert_eq!(find_term(t, "born again", true), Some(7));
        assert_eq!(find_term("reborn again", "born again", true), None);
        assert_eq!(find_term("reborn again", "born again", false), Some(2));
    }

    #[test]
    fn unicode_case_and_offsets() {
        let terms = vec!["élie".to_string()];
        let t = "İ saw ÉLIE";
        let at = matches(t, &terms, "élie", Mode::Any, true).unwrap();
        assert_eq!(&t[at..], "ÉLIE");
        assert_eq!(like_clause("c", &terms, "élie", Mode::Any).0, "1");
        let both = vec!["saw".to_string(), "élie".to_string()];
        assert_eq!(like_clause("c", &both, "saw élie", Mode::All), ("(replace(c, '-', '') LIKE ?)".to_string(), vec!["%saw%".to_string()]));
    }

    #[test]
    fn hyphens_inside_words_dont_count() {
        let t = vec!["bethel".to_string()];
        let at = matches("Jacob came to Beth-el, the house of God", &t, "bethel", Mode::Phrase, true);
        assert_eq!(at, Some(14), "the match starts at Beth-el in the text as it is");
        assert!(matches("Jacob came to Bethel", &t, "bethel", Mode::Phrase, true).is_some());
        assert!(matches("born - again", &["born".into()], "born", Mode::Phrase, true).is_some(), "a dash between words stays");
        assert_eq!(unhyphen("Beth-el and Beer-sheba - far").0, "Bethel and Beersheba - far");
        assert_eq!(like_clause("c", &t, "bethel", Mode::Phrase).1, vec!["%bethel%".to_string()]);
    }

    #[test]
    fn modes() {
        let terms = vec!["born".to_string(), "spirit".to_string()];
        let t = "that which is born of the spirit";
        assert!(matches(t, &terms, "born spirit", Mode::All, true).is_some());
        assert!(matches(t, &terms, "born spirit", Mode::Phrase, true).is_none());
        assert!(matches("born", &terms, "born spirit", Mode::Any, true).is_some());
        assert!(matches("born", &terms, "born spirit", Mode::All, true).is_none());
    }
}

/// These run against the invented fixture library (`library::fixture`), which every machine has.
#[cfg(test)]
mod fixture_tests {
    use super::*;
    use crate::library::fixture;

    fn query(text: &str, mode: Mode, whole: bool) -> Query {
        Query { text: text.into(), mode, whole_words: whole, bible: "maker".into(), book_from: 1, book_to: 66, strongs_bible: None }
    }

    fn verses(r: &Results) -> Vec<(i64, i64, i64)> {
        r.bible.hits.iter().map(|m| (m.book, m.chapter, m.verse)).collect()
    }

    #[test]
    fn a_phrase_finds_two_verses() {
        let lib = fixture::library();
        let r = run(&lib, None, &query("light was", Mode::Phrase, false)).unwrap();
        assert_eq!(verses(&r), vec![(1, 1, 2), (1, 1, 3)]);
        assert_eq!(r.bible.count, 2);
    }

    #[test]
    fn words_whole_and_part() {
        let lib = fixture::library();
        let r = run(&lib, None, &query("hevel", Mode::All, true)).unwrap();
        assert_eq!(verses(&r), vec![(1, 1, 4), (1, 2, 2)], "whole word, either capitalisation");
        // A word beginning finds what it begins: "keep" for Keeper and keepings.
        let r = run(&lib, None, &query("keep", Mode::All, false)).unwrap();
        assert!(verses(&r).contains(&(1, 2, 1)), "keepings: {:?}", verses(&r));
        // …and nothing, when whole words are asked for.
        let r = run(&lib, None, &query("keep", Mode::All, true)).unwrap();
        assert!(verses(&r).is_empty(), "{:?}", verses(&r));
    }

    #[test]
    fn a_strongs_number_searches_the_numbered_bible() {
        let lib = fixture::library();
        let mut q = query("H216", Mode::All, false);
        q.strongs_bible = Some("number".into());
        let r = run(&lib, None, &q).unwrap();
        assert!(r.strongs);
        assert_eq!(r.bible.count, 3, "two plain <num> and one escaped");
        assert_eq!(r.bible.module, "number");
        // A Bible without numbers answers nothing.
        let r = run(&lib, None, &query("H216", Mode::All, false)).unwrap();
        assert!(r.strongs && r.bible.count == 0);
    }

    #[test]
    fn the_whole_library_answers() {
        let lib = fixture::library();
        // Dictionaries match on the definition, not the topic's name.
        let r = run(&lib, None, &query("spoken", Mode::All, false)).unwrap();
        let dicts = r.dictionaries.iter().map(|d| (&d.module, &d.hits)).collect::<Vec<_>>();
        assert!(r.dictionaries.iter().any(|d| d.module == "topics" && d.hits.contains(&"Light".to_string())), "{dicts:?}");
        // "gate" is in the almanac's chapter and in one devotional day.
        let r = run(&lib, None, &query("gate", Mode::All, false)).unwrap();
        assert!(
            r.books.iter().any(|b| b.module == "almanac"),
            "the almanac's chapter: {:?}",
            r.books.iter().map(|b| &b.module).collect::<Vec<_>>()
        );
        assert!(
            r.devotionals.iter().any(|d| d.module == "hours" && d.count == 1),
            "the morning gate: {:?}",
            r.devotionals.iter().map(|d| (&d.module, d.count)).collect::<Vec<_>>()
        );
    }
}
