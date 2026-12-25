// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! Spelling and grammar for the journal on Linux, as spell.rs gives them on macOS and spell_win.rs
//! on Windows. Linux has no spell checker an app may ask (that's a library, not a service, and the
//! app ships no dictionary of its own), so nothing is underlined and there are no guesses; the
//! page copes with an empty answer. Grammar is Harper's, which runs here as it does everywhere.
//! Sentences in KJV English ("he maketh me", "thou art") still aren't grammar-checked.

pub use crate::grammar::GrammarIssue;
pub use crate::kjv_words::kjv_ready;
use crate::kjv_words::{words, KJV_MARKERS};

/// Reads the KJV's words and sets Harper up, off the main thread.
pub fn load_kjv(lib: &crate::library::Library) {
    crate::kjv_words::load_kjv(lib);
    crate::grammar::load();
}

/// The user's language as Harper names it ("en-ZA"), from $LANG, or US English.
pub fn locale() -> String {
    std::env::var("LANG")
        .ok()
        .and_then(|l| {
            let l = l.split(['.', '@']).next().unwrap_or("").replace('_', "-");
            (!l.is_empty() && l != "C" && l != "POSIX").then_some(l)
        })
        .unwrap_or_else(|| "en-US".into())
}

/// Whether a sentence is in KJV English: it has thee, thou, hath… (the other systems also count a
/// sentence whose odd words the OS checker knows; there is no checker here).
fn kjv_sentence(sentence: &str) -> bool {
    words(sentence).any(|w| KJV_MARKERS.contains(&w.as_str()))
}

/// The misspelled words: nothing to ask, so nothing.
pub fn check(_text: &str) -> Vec<(usize, usize)> {
    Vec::new()
}

/// The grammar problems, from Harper. One inside a sentence in KJV English is left out.
pub fn grammar(text: &str) -> Vec<GrammarIssue> {
    crate::grammar::check(text, kjv_sentence)
}

pub fn guesses(_word: &str) -> Vec<String> {
    Vec::new()
}

pub fn correction(_word: &str) -> Option<String> {
    None
}

pub fn learn(_word: &str) {}

pub fn ignore(_word: &str) {}

#[cfg(test)]
mod tests {
    #[test]
    fn grammar_finds_a_doubled_word_with_its_fix() {
        let found = super::grammar("He went to the the store.");
        assert!(
            found.iter().any(|g| g.corrections.iter().any(|c| c == "the")),
            "{:?}",
            found.iter().map(|g| &g.description).collect::<Vec<_>>()
        );
    }

    #[test]
    fn kjv_english_isnt_grammar_checked() {
        assert!(super::grammar("Thou art my son, this day have I begotten thee.").is_empty());
    }

    #[test]
    fn nothing_is_underlined() {
        assert!(super::check("This sentance is fine otherwise.").is_empty());
        assert!(super::guesses("sentance").is_empty());
        assert_eq!(super::correction("teh"), None);
    }
}
