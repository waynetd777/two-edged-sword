// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! BlueTTS: the Hebrew voice. A Rust port of the `blue_onnx` Python package (MIT,
//! github.com/boredom140/BlueTTS) — the only open Hebrew TTS worth listening to, because it reads
//! unpointed text: RenikudPlus (a small transformer) predicts each letter's consonant, vowel and
//! the word's stressed syllable, and the Blue acoustic model sings that IPA.
//!
//! The pipeline, one pass per chunk of text:
//!
//! ```text
//! text → strip niqqud and te'amim → RenikudPlus ONNX (letter → IPA, stress) → IPA normalizer
//!      → ids wrapped in <he>…</he> (vocab.json) → duration predictor (seconds) → text encoder
//!      → flow matching: 8 steps through the vector estimator (cfg_scale is a graph input, so no
//!        second pass) → vocoder (de-normalizing and decompressing baked into the graph) → wav
//! ```
//!
//! The bundle (Settings › Listening downloads it) holds the four acoustic graphs, `vocab.json`
//! and `tts.json`, the quantized RenikudPlus graph, and one JSON per voice with its style vectors.
//! Numbers are not normalized into words (the Python front end's 1,100-line text_norm is not
//! ported): the app's `speakable()` has already said the references and verse numbers in words.

use ort::environment::Environment;
use ort::session::Session;
use ort::value::{Tensor, Value};
use rand::Rng;
use rand_distr::StandardNormal;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::Path;
use std::sync::OnceLock;
use unicode_normalization::UnicodeNormalization;

/// ONNX Runtime's environment, started once — for BlueTTS and Pocket alike: `ort` may be
/// initialized only once per process, so a second `init().build()` (pocket.rs) would only fail.
pub(crate) fn env() -> Option<&'static Environment> {
    static ENV: OnceLock<Option<Environment>> = OnceLock::new();
    ENV.get_or_init(|| ort::init().build().ok()).as_ref()
}

/// The vowel RenikudPlus predicts for "no vowel here".
const NONE: &str = "∅";
/// The stress mark the model's training data puts before the stressed vowel.
const STRESS: &str = "ˈ";

/// One voice: its style vectors and its own pace calibration for Hebrew.
#[derive(Clone)]
struct Style {
    ttl: Vec<f32>, // 50×256
    dp: Vec<f32>,  // 8×16
    speed_he: f32,
}

pub struct Blue {
    dp: Session,
    enc: Session,
    ve: Session,
    voc: Session,
    g2p: Session,
    /// The acoustic model's character vocabulary; unknown characters take `pad_id`.
    char_to_id: HashMap<char, i64>,
    pad_id: i64,
    tag_open: i64,
    tag_close: i64,
    tag_slash: i64,
    // RenikudPlus: its own character vocabulary and the tables kept in the graph's metadata.
    r_vocab: HashMap<char, i64>,
    r_unk: i64,
    r_cls: i64,
    r_sep: i64,
    consonants: Vec<String>,
    vowels: Vec<String>,
    constraints: HashMap<char, Vec<usize>>,
    geresh: HashMap<char, String>,
    // tts.json
    sample_rate: u32,
    frame_len: usize, // base_chunk_size × chunk_compress_factor: the latent's samples per frame
    latent_dim: usize,
    steps: usize,
    cfg_scale: f32,
    join_silence: f32,
    max_chunk_tokens: usize,
    peak_limit: f32,
    trim_edges: bool,
    voices_dir: std::path::PathBuf,
    styles: HashMap<String, Style>,
}

fn json_map(v: &serde_json::Value) -> Result<HashMap<String, i64>, String> {
    let mut out = HashMap::new();
    for (k, n) in v.as_object().ok_or("not a JSON object")? {
        out.insert(k.clone(), n.as_i64().ok_or("not a number")?);
    }
    Ok(out)
}

/// A `{"dims": […], "data": [[…]]}` voice-style array, flattened.
fn flatten(v: &serde_json::Value, out: &mut Vec<f32>) {
    match v {
        serde_json::Value::Array(xs) => xs.iter().for_each(|x| flatten(x, out)),
        serde_json::Value::Number(n) => out.push(n.as_f64().unwrap_or(0.0) as f32),
        _ => {}
    }
}

/// Whether a character is one of the Hebrew letters RenikudPlus predicts sounds for.
fn is_letter(c: char) -> bool {
    ('א'..='ת').contains(&c)
}

/// The first index of `xs` with the greatest value: Python's `max` returns the first of ties,
/// and that is what the reference implementation's argmax decodes.
fn argmax(xs: &[f32]) -> usize {
    let mut best = 0;
    for (i, x) in xs.iter().enumerate().skip(1) {
        if *x > xs[best] {
            best = i;
        }
    }
    best
}

/// The first of `allowed` whose `get` value is greatest (Python's `max(allowed, key=…)`).
fn first_max(allowed: &[usize], get: impl Fn(usize) -> f32) -> usize {
    let mut best = allowed[0];
    for &a in &allowed[1..] {
        if get(a) > get(best) {
            best = a;
        }
    }
    best
}

/// The niqqud and te'amim points, which the model never saw in training and its vocabulary has no
/// ids for: pointed module text has to arrive unpointed, and the model puts the sounds back.
/// Paseq, sof pasuq, nun hebi'ita and the maqaf stay — they are in the vocabulary.
fn strip_marks(text: &str) -> String {
    text.chars().filter(|c| !matches!(u32::from(*c), 0x0591..=0x05BF | 0x05C1..=0x05C2 | 0x05C4..=0x05C5 | 0x05C7)).collect()
}

/// The apostrophes and quotes RenikudPlus expects, before its tokenizer.
fn normalize_graphemes(text: &str) -> String {
    text.chars()
        .map(|c| match c {
            '׳' | '\'' | '`' | '´' => '\'',
            '״' | '\u{201C}' | '\u{201D}' => '"',
            other => other,
        })
        .collect()
}

/// The ranges the Python front end strips as emoji.
fn is_emoji(c: char) -> bool {
    matches!(u32::from(c),
        0x1F600..=0x1F64F | 0x1F300..=0x1F5FF | 0x1F680..=0x1F6FF | 0x1F700..=0x1F77F
        | 0x1F780..=0x1F7FF | 0x1F800..=0x1F8FF | 0x1F900..=0x1F9FF | 0x1FA00..=0x1FA6F
        | 0x1FA70..=0x1FAFF | 0x2600..=0x26FF | 0x2700..=0x27BF | 0x1F1E6..=0x1F1FF)
}

/// Whether a character ends a sentence for the model: it adds a "." only when the text does not
/// already end in one of these.
fn is_terminal(c: char) -> bool {
    matches!(
        c,
        '.' | '!'
            | '?'
            | ';'
            | ':'
            | ','
            | '\''
            | '"'
            | ')'
            | ']'
            | '}'
            | '…'
            | '。'
            | '「'
            | '」'
            | '』'
            | '】'
            | '〉'
            | '》'
            | '›'
            | '»'
            | '\\'
    )
}

impl Blue {
    /// Load a bundle: `<dir>/onnx` (the graphs, `vocab.json`, `tts.json`),
    /// `<dir>/frontend/renikud` (the G2P) and `<dir>/voices` (the style JSONs).
    pub fn load(dir: &Path) -> Result<Blue, String> {
        let open = |p: &Path| -> Result<Session, String> {
            let e = env().ok_or("onnxruntime would not start")?;
            let mut b = Session::builder(e).map_err(|e| e.to_string())?;
            b = b.with_intra_threads(threads()).map_err(|e| e.to_string())?;
            b.commit_from_file(p).map_err(|e| format!("{}: {}", p.display(), e))
        };
        let onnx = dir.join("onnx");
        let dp = open(&onnx.join("duration_predictor_style.onnx"))?;
        let enc = open(&onnx.join("text_encoder.onnx"))?;
        // The int8 vector estimator is what the release ships; fall back to fp32 if a bundle has it.
        let ve = open(&onnx.join("vector_estimator.int8.onnx")).or_else(|_| open(&onnx.join("vector_estimator.onnx")))?;
        let voc = open(&onnx.join("vocoder.onnx"))?;
        let g2p_path = {
            let q = dir.join("frontend").join("renikud").join("model.int8.onnx");
            if q.is_file() {
                q
            } else {
                dir.join("frontend").join("renikud").join("model.onnx")
            }
        };
        let g2p = open(&g2p_path)?;

        let vocab: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(onnx.join("vocab.json")).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
        let raw = json_map(vocab.get("char_to_id").ok_or("vocab.json: no char_to_id")?)?;
        let char_to_id = raw.iter().filter_map(|(k, v)| Some((k.chars().next()?, *v))).collect::<HashMap<char, i64>>();
        let pad_id = vocab.get("pad_id").and_then(|p| p.as_i64()).unwrap_or(0);
        let lt = &vocab["lang_tag"];
        let tag = |k: &str| -> Result<i64, String> {
            let ch = lt.get(k).and_then(|s| s.as_str()).and_then(|s| s.chars().next()).ok_or("vocab.json: no lang_tag")?;
            char_to_id.get(&ch).copied().ok_or("vocab.json: lang_tag char not in vocab".into())
        };
        let (tag_open, tag_close, tag_slash) = (tag("open")?, tag("close")?, tag("slash")?);

        let cfg: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(onnx.join("tts.json")).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
        let inf = &cfg["blue_release"]["inference"];
        let sample_rate = cfg["ae"]["sample_rate"].as_u64().ok_or("tts.json: no sample_rate")? as u32;
        let base = cfg["ae"]["base_chunk_size"].as_u64().ok_or("tts.json: no base_chunk_size")? as usize;
        let compress = cfg["ttl"]["chunk_compress_factor"].as_u64().unwrap_or(6) as usize;
        let latent_dim = cfg["ttl"]["latent_dim"].as_u64().unwrap_or(24) as usize * compress;

        // RenikudPlus keeps its vocabulary and decoding tables in the graph's own metadata. Read
        // them all before the session moves into the struct below.
        let (r_vocab_json, cls_json, sep_json, cons_json, vowl_json, constraints_json, geresh_json) = {
            let table = |k: &str| -> Result<String, String> {
                let meta = g2p.metadata().map_err(|e| e.to_string())?;
                meta.custom(k).ok_or_else(|| format!("renikud model: no {k} in metadata"))
            };
            (
                table("vocab")?,
                table("cls_token_id"),
                table("sep_token_id"),
                table("consonant_vocab")?,
                table("vowel_vocab")?,
                table("letter_consonant_constraints")?,
                table("geresh_map"),
            )
        };
        let r_raw = json_map(&serde_json::from_str(&r_vocab_json).map_err(|e| e.to_string())?)?;
        let r_vocab = r_raw.iter().filter_map(|(k, v)| Some((k.chars().next()?, *v))).collect::<HashMap<char, i64>>();
        let int_of = |j: Result<String, String>, d: i64| -> i64 { j.ok().and_then(|s| s.parse().ok()).unwrap_or(d) };
        let vec_of = |name: &str, j: String| -> Result<Vec<String>, String> {
            let m: HashMap<i64, String> = serde_json::from_str(&j).map_err(|e| format!("renikud {name}: {e}"))?;
            let n = m.keys().max().map(|m| m + 1).unwrap_or(0) as usize;
            let mut v = vec![NONE.to_string(); n];
            for (i, s) in m {
                v[i as usize] = s;
            }
            Ok(v)
        };
        let consonants = vec_of("consonant_vocab", cons_json)?;
        let vowels = vec_of("vowel_vocab", vowl_json)?;
        let constraints: HashMap<char, Vec<usize>> = serde_json::from_str::<HashMap<String, Vec<usize>>>(&constraints_json)
            .map_err(|e| e.to_string())?
            .into_iter()
            .filter_map(|(k, v)| Some((k.chars().next()?, v)))
            .collect();
        let geresh: HashMap<char, String> = serde_json::from_str::<HashMap<String, String>>(&geresh_json.unwrap_or_else(|_| "{}".into()))
            .unwrap_or_default()
            .into_iter()
            .filter_map(|(k, v)| Some((k.chars().next()?, v)))
            .collect();

        Ok(Blue {
            dp,
            enc,
            ve,
            voc,
            g2p,
            char_to_id,
            pad_id,
            tag_open,
            tag_close,
            tag_slash,
            r_vocab,
            r_unk: *r_raw.get("[UNK]").unwrap_or(&0),
            r_cls: int_of(cls_json, 1),
            r_sep: int_of(sep_json, 2),
            consonants,
            vowels,
            constraints,
            geresh,
            sample_rate,
            frame_len: base * compress,
            latent_dim,
            steps: inf["steps"].as_u64().unwrap_or(8) as usize,
            cfg_scale: inf["cfg_scale"].as_f64().unwrap_or(4.0) as f32,
            join_silence: inf["join_silence_s"].as_f64().unwrap_or(0.1) as f32,
            max_chunk_tokens: inf["max_chunk_tokens"].as_u64().unwrap_or(300) as usize,
            peak_limit: inf["peak_limit"].as_f64().unwrap_or(0.95) as f32,
            trim_edges: inf["trim_edges"].as_bool().unwrap_or(false),
            voices_dir: dir.join("voices"),
            styles: HashMap::new(),
        })
    }

    /// A voice's style JSON, read once and kept.
    fn style(&mut self, name: &str) -> Option<Style> {
        if let Some(s) = self.styles.get(name) {
            return Some(s.clone());
        }
        let path = self.voices_dir.join(format!("{name}.json"));
        let v: serde_json::Value = serde_json::from_str(&fs::read_to_string(path).ok()?).ok()?;
        let mut style = Style { ttl: Vec::new(), dp: Vec::new(), speed_he: 1.0 };
        flatten(&v["style_ttl"]["data"], &mut style.ttl);
        flatten(&v["style_dp"]["data"], &mut style.dp);
        style.speed_he = v["speed_scale"]["he"].as_f64().unwrap_or(1.0) as f32;
        if style.ttl.is_empty() || style.dp.is_empty() {
            return None;
        }
        self.styles.insert(name.to_string(), style.clone());
        Some(style)
    }

    /// Speak `text` as `voice` (a bundle voice name) at `speed` (1.0 = the voice's own pace).
    /// Returns mono samples at `sample_rate()`.
    pub fn speak(&mut self, voice: &str, text: &str, speed: f32) -> Option<Vec<f32>> {
        let style = self.style(voice)?;
        let ipa = self.phonemize(text);
        let body = collapse_spaces(&strip_tags(&ipa));
        let mut out: Vec<f32> = Vec::new();
        for (i, chunk) in self.chunk_text(&body).into_iter().enumerate() {
            if i > 0 {
                out.resize(out.len() + (self.join_silence * self.sample_rate as f32) as usize, 0.0);
            }
            out.extend(self.infer(&chunk, &style, speed)?);
        }
        // The vocoder overshoots ±1 now and then; scale down rather than clip.
        let peak = out.iter().fold(0.0f32, |m, x| m.max(x.abs()));
        if peak > self.peak_limit && peak > 1e-9 {
            let k = self.peak_limit / peak;
            for x in out.iter_mut() {
                *x *= k;
            }
        }
        Some(out)
    }

    pub fn sample_rate(&self) -> u32 {
        self.sample_rate
    }

    // ---- text → IPA ---------------------------------------------------------------------

    /// The whole front end: unpoint the text, let RenikudPlus read it, and wrap the IPA in the
    /// `<he>` tag the model was trained with. Text with no Hebrew letters passes through as it
    /// stands, as the Python front end's does.
    fn phonemize(&mut self, text: &str) -> String {
        let content: String = text.chars().filter(|c| !is_emoji(*c)).collect();
        let content = collapse_spaces(&strip_tags(&content));
        if content.is_empty() {
            return String::new();
        }
        if !content.chars().any(|c| ('\u{590}'..='\u{5FF}').contains(&c)) {
            return format!("<he>{content}</he>");
        }
        let unpointed = strip_marks(&content);
        format!("<he>{}</he>", self.g2p(&unpointed).unwrap_or_default())
    }

    /// RenikudPlus: one character-level pass over the text; each Hebrew letter gets its
    /// consonant, vowel and (per word) its stressed syllable back as IPA.
    fn g2p(&mut self, text: &str) -> Option<String> {
        let nfd: Vec<char> = normalize_graphemes(text).nfd().collect();
        let mut ids: Vec<i64> = Vec::with_capacity(nfd.len() + 2);
        ids.push(self.r_cls);
        ids.extend(nfd.iter().map(|c| *self.r_vocab.get(c).unwrap_or(&self.r_unk)));
        ids.push(self.r_sep);
        let t = ids.len();

        let out = run(
            &mut self.g2p,
            vec![
                ("input_ids", tensor2d(&ids, 1, t)),
                ("attention_mask", tensor2d(&vec![1i64; t], 1, t)),
                ("speaker", tensor1f_i64(&[0])),
                ("target_speaker", tensor1f_i64(&[0])),
            ],
            &["consonant_logits", "vowel_logits", "stress_logits"],
        )?;
        let (cons, vowl, stress) = (&out[0].data, &out[1].data, &out[2].data);
        let nc = self.consonants.len().max(1);
        let nv = self.vowels.len().max(1);
        let pred_vowel: Vec<usize> = (0..t).map(|i| argmax(&vowl[i * nv..(i + 1) * nv])).collect();

        // The stressed vowel of each word: its vowel letter with the highest stress logit.
        let mut stressed: HashSet<usize> = HashSet::new();
        let mut i = 0;
        while i < nfd.len() {
            if nfd[i].is_whitespace() {
                i += 1;
                continue;
            }
            let mut j = i;
            while j < nfd.len() && !nfd[j].is_whitespace() {
                j += 1;
            }
            let cand: Vec<usize> =
                (i..j).filter(|&k| self.vowels.get(pred_vowel[k + 1]).map(|v| v != NONE).unwrap_or(false)).map(|k| k + 1).collect();
            if !cand.is_empty() {
                let top = cand.iter().map(|&k| stress[k * 2 + 1]).fold(f32::NEG_INFINITY, f32::max);
                if let Some(&first) = cand.iter().find(|&&k| stress[k * 2 + 1] == top) {
                    stressed.insert(first);
                }
            }
            i = j;
        }

        let mut out = String::new();
        for (i, &ch) in nfd.iter().enumerate() {
            let tok = i + 1;
            if !is_letter(ch) {
                if ch != '\'' && ch != '"' {
                    out.push(ch);
                }
                continue;
            }
            let row = &cons[tok * nc..(tok + 1) * nc];
            let mut cid = argmax(row);
            if let Some(allowed) = self.constraints.get(&ch) {
                if !allowed.contains(&cid) {
                    cid = first_max(allowed, |a| row[a]);
                }
            }
            let mut consonant = self.consonants.get(cid).map(|s| s.as_str()).unwrap_or(NONE);
            if let Some(g) = self.geresh.get(&ch) {
                if nfd.get(i + 1) == Some(&'\'') {
                    consonant = g;
                }
            }
            let vowel = self.vowels.get(pred_vowel[tok]).map(|v| v.as_str()).unwrap_or(NONE);
            let stress = stressed.contains(&tok);
            if ch == 'ח' && (i + 1 >= nfd.len() || !nfd[i + 1].is_alphabetic()) && vowel == "a" {
                // a final ח with "a" is the guttural ending χa, stress mark first: "aχ"
                if stress {
                    out.push_str(STRESS);
                }
                out.push_str("aχ");
                continue;
            }
            if consonant != NONE {
                out.push_str(consonant);
            }
            if stress && vowel != NONE {
                out.push_str(STRESS);
            }
            if vowel != NONE {
                out.push_str(vowel);
            }
        }
        Some(out)
    }

    // ---- IPA → ids ----------------------------------------------------------------------

    /// The model's own view of an IPA string: NFD, the symbol foldings it was trained with, the
    /// Hebrew spellings (r → ʁ, g → ɡ, /ts/ as two letters), and a terminal ".".
    fn normalize_ipa(&self, text: &str) -> String {
        let mut s: String = text.trim().nfd().collect();
        s = s.chars().filter(|c| !is_emoji(*c)).collect();
        for (from, to) in [
            ('\u{201C}', "\""),
            ('\u{201D}', "\""),
            ('\u{2018}', "'"),
            ('\u{2019}', "'"),
            ('´', "'"),
            ('`', "'"),
            ('\u{2013}', "-"),
            ('\u{2011}', "-"),
            ('\u{2014}', "-"),
            ('_', " "),
            ('[', " "),
            (']', " "),
            ('|', " "),
            ('^', " "),
            ('$', " "),
        ] {
            s = s.replace(from, to);
        }
        s = s.chars().filter(|c| !matches!(c, '♥' | '☆' | '♡' | '©')).collect();
        for p in [',', '.', '!', '?', ';', ':', '\''] {
            s = s.replace(&format!(" {p}"), &p.to_string());
        }
        while s.contains("\"\"") {
            s = s.replace("\"\"", "\"");
        }
        while s.contains("''") {
            s = s.replace("''", "'");
        }
        while s.contains("``") {
            s = s.replace("``", "`");
        }
        s = s.replace('r', "ʁ").replace('g', "ɡ");
        s = fold_affricates(&s);
        s = s.replace("ʦ", "ts"); // Hebrew spells /ts/ as its two letters, as training did
        s = collapse_spaces(&s);
        if !s.chars().last().is_some_and(is_terminal) {
            s.push('.');
        }
        s
    }

    /// `<he>` + the normalized IPA + `</he>`, as character ids.
    fn encode_tagged(&self, ipa: &str) -> Vec<i64> {
        let text = self.normalize_ipa(&collapse_spaces(&strip_tags(ipa)));
        let code = "he".chars().map(|c| *self.char_to_id.get(&c).unwrap_or(&self.pad_id));
        let mut ids = vec![self.tag_open];
        ids.extend(code.clone());
        ids.push(self.tag_close);
        ids.extend(text.chars().map(|c| *self.char_to_id.get(&c).unwrap_or(&self.pad_id)));
        ids.push(self.tag_open);
        ids.push(self.tag_slash);
        ids.extend(code);
        ids.push(self.tag_close);
        ids
    }

    /// How many ids a chunk of IPA costs, its tags included — the model's training range.
    fn tagged_len(&self, ipa: &str) -> usize {
        self.normalize_ipa(&collapse_spaces(&strip_tags(ipa))).chars().count() + 9
    }

    // ---- chunking -----------------------------------------------------------------------

    /// Split at sentence boundaries so every chunk fits the model's range: 300 characters of IPA
    /// and `max_chunk_tokens` ids, tags included.
    fn chunk_text(&self, text: &str) -> Vec<String> {
        let ok = |s: &str| s.chars().count() <= 300 && self.tagged_len(s) <= self.max_chunk_tokens;
        let mut chunks: Vec<String> = Vec::new();
        for para in split_paragraphs(text) {
            let mut current = String::new();
            for sent in split_sentences(&para) {
                let pieces: Vec<String> = if ok(&sent) { vec![sent] } else { cut_sentence(&sent, &ok) };
                for piece in pieces {
                    let joined = if current.is_empty() { piece.clone() } else { format!("{current} {piece}") };
                    if ok(&joined) {
                        current = joined;
                    } else {
                        if !current.is_empty() {
                            chunks.push(current);
                        }
                        current = piece;
                    }
                }
            }
            if !current.is_empty() {
                chunks.push(current);
            }
        }
        chunks
    }

    // ---- the acoustic model -------------------------------------------------------------

    /// One chunk through the four graphs. `speed` is divided by the voice's own pace calibration,
    /// so 1.0 is the voice speaking at its natural rate.
    fn infer(&mut self, chunk: &str, style: &Style, speed: f32) -> Option<Vec<f32>> {
        let ids = self.encode_tagged(chunk);
        let t = ids.len();
        if t == 0 {
            return None;
        }
        let mask = vec![1.0f32; t];

        let out = run(
            &mut self.dp,
            vec![("text_ids", tensor2d(&ids, 1, t)), ("style_dp", tensor3f(&style.dp, 1, 8, 16)), ("text_mask", tensor3f(&mask, 1, 1, t))],
            &["duration"],
        )?;
        let seconds = out[0].data[0] / (speed * style.speed_he).max(1e-6);

        let out = run(
            &mut self.enc,
            vec![
                ("text_ids", tensor2d(&ids, 1, t)),
                ("style_ttl", tensor3f(&style.ttl, 1, 50, 256)),
                ("text_mask", tensor3f(&mask, 1, 1, t)),
            ],
            &["text_emb"],
        )?;
        let text_emb = out[0].data.clone();

        // The latent the flow starts from: Gaussian noise, one frame per 3072 samples of audio.
        let frames =
            (((seconds as f64 * self.sample_rate as f64) as i64 + self.frame_len as i64 - 1) / self.frame_len as i64).max(0) as usize;
        if frames == 0 {
            return Some(Vec::new());
        }
        let mut xt: Vec<f32> = Vec::with_capacity(self.latent_dim * frames);
        let mut rng = rand::rng();
        for _ in 0..self.latent_dim * frames {
            xt.push(rng.sample(StandardNormal));
        }
        let lmask = vec![1.0f32; frames];
        let total = [self.steps as f32];
        let cfg = [self.cfg_scale];
        for step in 0..self.steps {
            let out = run(
                &mut self.ve,
                vec![
                    ("noisy_latent", tensor3f(&xt, 1, self.latent_dim, frames)),
                    ("text_emb", tensor3f(&text_emb, 1, 256, t)),
                    ("style_ttl", tensor3f(&style.ttl, 1, 50, 256)),
                    ("latent_mask", tensor3f(&lmask, 1, 1, frames)),
                    ("text_mask", tensor3f(&mask, 1, 1, t)),
                    ("current_step", tensor1f(&[step as f32])),
                    ("total_step", tensor1f(&total)),
                    ("cfg_scale", tensor1f(&cfg)),
                ],
                &["denoised_latent"],
            )?;
            xt = out[0].data.clone();
        }

        let out = run(&mut self.voc, vec![("latent", tensor3f(&xt, 1, self.latent_dim, frames))], &["waveform"])?;
        let mut wav = out[0].data.clone();
        if self.trim_edges && wav.len() > 2 * self.frame_len {
            wav = wav[self.frame_len..wav.len() - self.frame_len].to_vec();
        }
        Some(wav)
    }

    // ---- stage hooks for the A/B tests against the Python reference ----------------------

    pub fn dbg_phonemize(&mut self, text: &str) -> String {
        self.phonemize(text)
    }

    pub fn dbg_normalize(&self, ipa: &str) -> String {
        self.normalize_ipa(ipa)
    }

    pub fn dbg_ids(&self, ipa: &str) -> Vec<i64> {
        self.encode_tagged(ipa)
    }

    pub fn dbg_chunks(&self, body: &str) -> Vec<String> {
        self.chunk_text(body)
    }
}

fn threads() -> usize {
    std::thread::available_parallelism().map(|n| n.get().min(8)).unwrap_or(4)
}

// ---- ONNX plumbing ----------------------------------------------------------------------

/// A model output: its shape and its values, flattened.
struct Out {
    data: Vec<f32>,
}

fn run(session: &mut Session, inputs: Vec<(&str, Value)>, outputs: &[&str]) -> Option<Vec<Out>> {
    let out = session.run(inputs).ok()?;
    outputs
        .iter()
        .map(|name| {
            let (_shape, data) = out[*name].try_extract_tensor::<f32>().ok()?;
            Some(Out { data: data.to_vec() })
        })
        .collect()
}

fn tensor2d(v: &[i64], rows: usize, cols: usize) -> Value {
    Tensor::from_array((vec![rows as i64, cols as i64], v.to_vec())).map(Value::from).expect("tensor")
}

fn tensor1f_i64(v: &[i64]) -> Value {
    Tensor::from_array((vec![v.len() as i64], v.to_vec())).map(Value::from).expect("tensor")
}

fn tensor1f(v: &[f32]) -> Value {
    Tensor::from_array((vec![v.len() as i64], v.to_vec())).map(Value::from).expect("tensor")
}

fn tensor3f(v: &[f32], a: usize, b: usize, c: usize) -> Value {
    Tensor::from_array((vec![a as i64, b as i64, c as i64], v.to_vec())).map(Value::from).expect("tensor")
}

// ---- text helpers -----------------------------------------------------------------------

/// Drop `<tag>` / `</tag>` markers, leaving a space where each stood.
fn strip_tags(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let b = text.as_bytes();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'<' {
            if let Some(end) = text[i..].find('>') {
                let tag = &text[i + 1..i + end];
                let name = tag.strip_prefix('/').unwrap_or(tag);
                if !name.is_empty() && name.len() <= 8 && name.chars().all(|c| c.is_ascii_alphabetic()) {
                    out.push(' ');
                    i += end + 1;
                    continue;
                }
            }
        }
        let ch = text[i..].chars().next().unwrap();
        out.push(ch);
        i += ch.len_utf8();
    }
    out
}

/// Runs of whitespace become one space, and the ends are trimmed.
fn collapse_spaces(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut space = true; // trims the front too
    for c in text.chars() {
        if c.is_whitespace() {
            space = true;
        } else {
            if space && !out.is_empty() {
                out.push(' ');
            }
            space = false;
            out.push(c);
        }
    }
    out
}

/// The abbreviations whose period does not end a sentence (the Python splitter's list).
const ABBREV: &[&str] = &[
    "Mr.", "Mrs.", "Ms.", "Dr.", "Prof.", "Sr.", "Jr.", "Ph.D.", "etc.", "e.g.", "i.e.", "vs.", "Inc.", "Ltd.", "Co.", "Corp.", "St.",
    "Ave.", "Blvd.",
];

/// Split into paragraphs at blank lines (the reference splits at `\n\s*\n+`), each trimmed.
fn split_paragraphs(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut current = String::new();
    for line in text.split('\n') {
        if line.trim().is_empty() {
            if !current.trim().is_empty() {
                out.push(collapse_spaces(&current));
            }
            current.clear();
        } else {
            current.push_str(line);
            current.push(' ');
        }
    }
    if !current.trim().is_empty() {
        out.push(collapse_spaces(&current));
    }
    out.into_iter().filter(|p| !p.is_empty()).collect()
}

/// Split at sentence ends: a `.!?` followed by space, unless it closes an abbreviation or a lone
/// capital letter (the Python splitter's lookbehinds).
fn split_sentences(text: &str) -> Vec<String> {
    let chars: Vec<char> = text.chars().collect();
    let mut out: Vec<String> = Vec::new();
    let mut start = 0;
    let mut i = 0;
    while i < chars.len() {
        if matches!(chars[i], '.' | '!' | '?') {
            let j = i + 1;
            if j < chars.len() && chars[j].is_whitespace() {
                let before: String = chars[..=i].iter().collect();
                let abbrev = ABBREV.iter().any(|a| before.ends_with(a));
                // a lone capital letter before the dot ("F."): not a sentence end
                let lone_cap = i >= 1 && chars[i - 1].is_ascii_uppercase() && (i < 2 || !chars[i - 2].is_alphanumeric());
                if !abbrev && !lone_cap {
                    let mut k = j;
                    while k < chars.len() && chars[k].is_whitespace() {
                        k += 1;
                    }
                    let piece = collapse_spaces(&before);
                    if !piece.is_empty() {
                        out.push(piece);
                    }
                    start = k;
                    i = k;
                    continue;
                }
            }
        }
        i += 1;
    }
    if start < chars.len() {
        let piece = collapse_spaces(&chars[start..].iter().collect::<String>());
        if !piece.is_empty() {
            out.push(piece);
        }
    }
    out
}

/// A sentence too long for one chunk, cut after its last comma, semicolon, colon or space that
/// leaves a piece that fits — past a quarter of the way in when one fits there (the rule of the
/// reference implementation, so both cut the same way).
fn cut_sentence(s: &str, ok: &dyn Fn(&str) -> bool) -> Vec<String> {
    let mut out = Vec::new();
    let mut s: Vec<char> = s.chars().collect();
    while !s.is_empty() && !ok(&s.iter().collect::<String>()) {
        let lo = s.len() / 4;
        let mut cut = 0usize;
        for (marks, floor) in [(",;:", lo), (" ", lo), (",;:", 0), (" ", 0)] {
            cut = last_cut(&s, marks, floor, ok);
            if cut > 0 {
                break;
            }
        }
        if cut == 0 {
            cut = s.len() - 1;
            while cut > 1 && !ok(&s[..cut].iter().collect::<String>()) {
                cut -= 1;
            }
        }
        let piece = collapse_spaces(&s[..cut].iter().collect::<String>());
        if !piece.is_empty() {
            out.push(piece);
        }
        let mut rest = &s[cut..];
        while rest.first().is_some_and(|c| c.is_whitespace()) {
            rest = &rest[1..];
        }
        s = rest.to_vec();
    }
    if !s.is_empty() {
        out.push(s.iter().collect());
    }
    out
}

fn last_cut(s: &[char], marks: &str, floor: usize, ok: &dyn Fn(&str) -> bool) -> usize {
    for k in (floor + 1..s.len()).rev() {
        if marks.contains(s[k]) {
            let cut = if s[k] == ' ' { k } else { k + 1 };
            if ok(&s[..cut].iter().collect::<String>()) {
                return cut;
            }
        }
    }
    0
}

/// `t͡s`-style ligatures and the plain digraphs, folded to the single glyphs the model knows;
/// `ts` only at a word's end, as the reference's lookahead spells it.
fn fold_affricates(s: &str) -> String {
    let c: Vec<char> = s.chars().collect();
    let lig = '\u{361}';
    let at = |i: usize, pat: &[char]| -> bool {
        pat.iter().enumerate().all(|(k, p)| {
            let Some(&x) = c.get(i + k) else { return false };
            if p.is_ascii_alphabetic() {
                x.eq_ignore_ascii_case(p)
            } else {
                x == *p
            }
        })
    };
    let word_char = |ch: char| ch.is_alphanumeric() || ch == '_';
    let mut out = String::with_capacity(s.len());
    let mut i = 0;
    while i < c.len() {
        let (rep, n) = if at(i, &['t', lig, 's']) {
            ("ʦ", 3)
        } else if at(i, &['t', lig, 'ʃ']) {
            ("ʧ", 3)
        } else if at(i, &['t', 'ʃ']) {
            ("ʧ", 2)
        } else if at(i, &['d', lig, 'ʒ']) {
            ("ʤ", 3)
        } else if at(i, &['d', 'ʒ']) {
            ("ʤ", 2)
        } else if at(i, &['d', lig, 'z']) {
            ("ʣ", 3)
        } else if at(i, &['d', 'z']) {
            ("ʣ", 2)
        } else if at(i, &['t', 's']) && !c.get(i + 2).is_some_and(|&x| word_char(x)) {
            ("ʦ", 2)
        } else {
            out.push(c[i]);
            i += 1;
            continue;
        };
        out.push_str(rep);
        i += n;
    }
    out
}
