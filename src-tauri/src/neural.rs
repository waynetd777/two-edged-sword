// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! Natural voices that need no internet: Kokoro (English, Chinese, Spanish, French, Italian,
//! Japanese, Portuguese, Hindi) and a Greek voice, run offline by sherpa-onnx. macOS and Windows
//! voices come from the system; on Linux there are none worth having, and even on the others the
//! natural ones stream from the internet. These are downloaded once (Settings › Listening) and
//! speak from the computer's own chip. One verse is one utterance, like tts.rs: the word about to
//! be heard and the end come back as "tts" events, the word's moment guessed in proportion to
//! where its letters sit in the text (the model gives no word timings of its own).
//!
//! sherpa-onnx stopped phonemizing itself (espeak-ng is GPL, and it is Apache-2.0): only Kokoro's
//! own lexicon files still read text, and they cover only English and Chinese. Everything else —
//! Kokoro's other seven languages and Greek — is phonemized here with piper-phonemize (GPL too,
//! which suits us) and handed over as phoneme codepoints.

use crate::blue;
use crate::pocket;
use serde::Serialize;
use std::collections::HashSet;
use std::fs;
use std::io::Read;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_dialog::DialogExt;

/// A downloadable model and the voices it holds.
struct Model {
    id: &'static str,
    /// Shown in Settings.
    name: &'static str,
    url: &'static str,
    /// The folder the archive holds, named after the model file it ships.
    archive_dir: &'static str,
    size_mb: u32,
    /// (name, language) for each speaker id, in the model's own order.
    voices: &'static [(&'static str, &'static str)],
    /// The model file inside that folder.
    model_file: &'static str,
    /// Kokoro reads English and Chinese from its own lexicon files; everything else is phonemized.
    kokoro: bool,
    /// BlueTTS (blue.rs) speaks this model itself: its own graphs, its own G2P, no sherpa.
    blue: bool,
    /// Pocket TTS (pocket.rs) speaks this model itself: eight Greek voices, its own tokenizer.
    pocket: bool,
    /// The espeak-ng voice a non-Kokoro model phonemizes with.
    lang: &'static str,
}

/// The Kokoro speaker names, as the model's own metadata lists them.
const KOKORO: &[(&str, &str)] = &[
    ("af_alloy", "en-US"),
    ("af_aoede", "en-US"),
    ("af_bella", "en-US"),
    ("af_heart", "en-US"),
    ("af_jessica", "en-US"),
    ("af_kore", "en-US"),
    ("af_nicole", "en-US"),
    ("af_nova", "en-US"),
    ("af_river", "en-US"),
    ("af_sarah", "en-US"),
    ("af_sky", "en-US"),
    ("am_adam", "en-US"),
    ("am_echo", "en-US"),
    ("am_eric", "en-US"),
    ("am_fenrir", "en-US"),
    ("am_liam", "en-US"),
    ("am_michael", "en-US"),
    ("am_onyx", "en-US"),
    ("am_puck", "en-US"),
    ("am_santa", "en-US"),
    ("bf_alice", "en-GB"),
    ("bf_emma", "en-GB"),
    ("bf_isabella", "en-GB"),
    ("bf_lily", "en-GB"),
    ("bm_daniel", "en-GB"),
    ("bm_fable", "en-GB"),
    ("bm_george", "en-GB"),
    ("bm_lewis", "en-GB"),
    ("ef_dora", "fr"),
    ("em_alex", "es"),
    ("ff_siwis", "fr"),
    ("hf_alpha", "hi"),
    ("hf_beta", "hi"),
    ("hm_omega", "hi"),
    ("hm_psi", "hi"),
    ("if_sara", "it"),
    ("im_nicola", "it"),
    ("jf_alpha", "ja"),
    ("jf_gongitsune", "ja"),
    ("jf_nezumi", "ja"),
    ("jf_tebukuro", "ja"),
    ("jm_kumo", "ja"),
    ("pf_dora", "pt-BR"),
    ("pm_alex", "pt-BR"),
    ("pm_santa", "pt-BR"),
    ("zf_xiaobei", "zh-CN"),
    ("zf_xiaoni", "zh-CN"),
    ("zf_xiaoxiao", "zh-CN"),
    ("zf_xiaoyi", "zh-CN"),
    ("zm_yunjian", "zh-CN"),
    ("zm_yunxi", "zh-CN"),
    ("zm_yunxia", "zh-CN"),
    ("zm_yunyang", "zh-CN"),
    ("em_santa", "es"),
];

/// The BlueTTS voices, in the order of the bundle's `voices/*.json` — the speaker id is the index.
const HEBREW: &[(&str, &str)] = &[
    ("adam", "he-IL"),
    ("ariel", "he-IL"),
    ("daniel", "he-IL"),
    ("david", "he-IL"),
    ("emma", "he-IL"),
    ("ethan", "he-IL"),
    ("jonathan", "he-IL"),
    ("lily", "he-IL"),
    ("maya", "he-IL"),
    ("michael", "he-IL"),
    ("noa", "he-IL"),
    ("sara", "he-IL"),
    ("shira", "he-IL"),
    ("tamar", "he-IL"),
    ("yael", "he-IL"),
];

/// The Pocket TTS Greek voices, in the order of the bundle's `*.state.safetensors`.
const POCKET_VOICES: &[(&str, &str)] = &[
    ("athina", "el-GR"),
    ("eleni", "el-GR"),
    ("giorgos", "el-GR"),
    ("katerina", "el-GR"),
    ("kostas", "el-GR"),
    ("nikos", "el-GR"),
    ("sophia", "el-GR"),
    ("spyros", "el-GR"),
];

const MODELS: &[Model] = &[
    Model {
        id: "kokoro",
        name: "Kokoro",
        url: "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_0.tar.bz2",
        archive_dir: "kokoro-int8-multi-lang-v1_0",
        size_mb: 126,
        voices: KOKORO,
        model_file: "model.int8.onnx",
        kokoro: true,
        blue: false,
        pocket: false,
        lang: "",
    },
    Model {
        // BlueTTS: fifteen Hebrew voices that read unpointed text (blue.rs runs the graphs).
        id: "hebrew",
        name: "Hebrew (BlueTTS)",
        url: "https://github.com/feitonyliu/two-edged-sword/releases/download/models/hebrew-bluev3.tar.bz2",
        archive_dir: "hebrew",
        size_mb: 446,
        voices: HEBREW,
        model_file: "onnx/text_encoder.onnx",
        kokoro: false,
        blue: true,
        pocket: false,
        lang: "",
    },
    Model {
        // Pocket TTS Greek: eight natural voices that read polytonic and monotonic Greek
        // (pocket.rs runs the graphs; the voice states ship in the bundle).
        id: "greekpocket",
        name: "Greek (Pocket)",
        url: "https://github.com/feitonyliu/two-edged-sword/releases/download/models/greek-pocket.tar.bz2",
        archive_dir: "greekpocket",
        size_mb: 399,
        voices: POCKET_VOICES,
        model_file: "flow_lm_main.onnx",
        kokoro: false,
        blue: false,
        pocket: true,
        lang: "",
    },
];

#[derive(Serialize)]
pub struct NeuralVoice {
    id: String,
    name: String,
    lang: String,
    quality: isize,
    default: bool,
}

#[derive(Serialize)]
pub struct ModelInfo {
    id: &'static str,
    name: &'static str,
    size_mb: u32,
    installed: bool,
    /// A download of it is running; the Settings button stays away until it ends.
    downloading: bool,
}

#[derive(Clone, Serialize)]
struct Event {
    id: u64,
    /// "word" (char/len: the word's UTF-16 range, as JS indexes strings) or "end".
    kind: &'static str,
    char: usize,
    len: usize,
}

#[derive(Clone, Serialize)]
struct Download {
    model: &'static str,
    /// Bytes received so far, and of how many; both 0 for the done and error notices.
    done: u64,
    total: u64,
    error: Option<String>,
}

/// What is playing; stop and pause work through here. An Arc so the word clock can watch it too.
static SINK: Mutex<Option<Arc<rodio::Sink>>> = Mutex::new(None);
/// Bumped by every speak and stop; a thread whose generation is out of date gives up.
static GEN: AtomicU64 = AtomicU64::new(0);
/// Paused mid-utterance: the word clock waits with the sound.
static PAUSED: AtomicBool = AtomicBool::new(false);
/// The next verse, generated while the current one plays, so the verse after needs no waiting.
#[derive(Clone)]
struct Prepared {
    text: String,
    sid: i32,
    rate: f32,
    samples: Vec<f32>,
    sample_rate: u32,
}
static PRE: Mutex<Option<Prepared>> = Mutex::new(None);

/// Take the prepared audio, if it is this exact verse in this exact voice.
fn prepared(text: &str, sid: i32, rate: f64) -> Option<Prepared> {
    let mut p = PRE.lock().unwrap_or_else(|e| e.into_inner());
    if p.as_ref().is_some_and(|p| p.text == text && p.sid == sid && (p.rate - rate as f32).abs() < 1e-3) {
        p.take()
    } else {
        None
    }
}
/// The model in memory, with the folder it was loaded from (a removed model is reloaded) and the
/// words Kokoro's English lexicon knows. Held across generation: one utterance at a time, like
/// the system voices.
static TTS: Mutex<Option<(PathBuf, sherpa_onnx::OfflineTts, HashSet<String>)>> = Mutex::new(None);
/// The BlueTTS engine in memory, with the folder it was loaded from; its own cache because its own
/// graphs (blue.rs), not sherpa's.
static BLUE: Mutex<Option<(PathBuf, blue::Blue)>> = Mutex::new(None);
/// The Pocket TTS engine in memory, with the folder it was loaded from; its own cache again.
static POCKET: Mutex<Option<(PathBuf, pocket::Pocket)>> = Mutex::new(None);
/// The models whose download is running. A second click is ignored: two downloads of one model
/// would overwrite each other's file and alternate their progress, as if two downloads raced.
static DOWNLOADING: Mutex<Vec<&'static str>> = Mutex::new(Vec::new());

fn downloading() -> std::sync::MutexGuard<'static, Vec<&'static str>> {
    DOWNLOADING.lock().unwrap_or_else(|e| e.into_inner())
}

fn model_dir(app: &AppHandle, id: &str) -> PathBuf {
    app.path().app_data_dir().unwrap_or_default().join("neural").join(id)
}

fn find(id: &str) -> Option<&'static Model> {
    MODELS.iter().find(|m| m.id == id)
}

/// The model and speaker behind a "neural:<model>:<sid>" voice id.
fn parse_voice(voice: &str) -> Option<(&'static Model, i32)> {
    let parts: Vec<&str> = voice.splitn(3, ':').collect();
    let sid = parts.get(2)?.parse().ok()?;
    Some((find(parts.get(1)?)?, sid))
}

/// The audio device, opened once. Its stream is leaked on purpose: it must outlive every sink,
/// and there is no reason to ever close it.
fn speaker() -> Option<&'static rodio::OutputStreamHandle> {
    static HANDLE: OnceLock<Option<rodio::OutputStreamHandle>> = OnceLock::new();
    HANDLE
        .get_or_init(|| {
            let (stream, handle) = rodio::OutputStream::try_default().ok()?;
            std::mem::forget(stream);
            Some(handle)
        })
        .as_ref()
}

/// The words of `text` as (UTF-16 offset, UTF-16 length) pairs — what the page indexes by.
fn words(text: &str) -> Vec<(usize, usize)> {
    let mut out = Vec::new();
    let mut u16 = 0; // the UTF-16 offset of the current character
    let mut start: Option<usize> = None;
    for ch in text.chars() {
        if ch.is_alphanumeric() || ch == '\'' {
            if start.is_none() {
                start = Some(u16);
            }
        } else if let Some(s) = start.take() {
            out.push((s, u16 - s));
        }
        u16 += ch.len_utf16();
    }
    if let Some(s) = start {
        out.push((s, u16 - s));
    }
    out
}

/// The espeak-ng voice that phonemizes for this speaker, or None to let the model read the text
/// itself (Kokoro's lexicon files: English and Chinese).
fn phonemize_lang(model: &Model, sid: i32) -> Option<&'static str> {
    if !model.kokoro {
        return Some(model.lang);
    }
    match model.voices.get(sid as usize)?.1 {
        "en-US" => Some("en-us"),
        "en-GB" => Some("en"), // espeak's plain "en" is British
        "es" => Some("es"),
        "fr" => Some("fr"),
        "it" => Some("it"),
        "ja" => Some("ja"),
        "hi" => Some("hi"),
        "pt-BR" => Some("pt-br"),
        _ => None,
    }
}

/// The sherpa config for a model folder.
fn config(dir: &std::path::Path, model: &'static Model) -> sherpa_onnx::OfflineTtsConfig {
    let path = |f: &str| dir.join(f).to_string_lossy().into_owned();
    let (kokoro, vits) = if model.kokoro {
        (
            sherpa_onnx::OfflineTtsKokoroModelConfig {
                model: Some(path("model.int8.onnx")),
                voices: Some(path("voices.bin")),
                tokens: Some(path("tokens.txt")),
                dict_dir: Some(path("dict")),
                lexicon: Some(
                    ["lexicon-us-en.txt", "lexicon-gb-en.txt", "lexicon-zh.txt"].iter().map(|f| path(f)).collect::<Vec<_>>().join(","),
                ),
                ..Default::default()
            },
            Default::default(),
        )
    } else {
        (
            Default::default(),
            sherpa_onnx::OfflineTtsVitsModelConfig {
                model: Some(path(model.model_file)),
                tokens: Some(path("tokens.txt")),
                ..Default::default()
            },
        )
    };
    sherpa_onnx::OfflineTtsConfig {
        model: sherpa_onnx::OfflineTtsModelConfig { kokoro, vits, num_threads: 4, ..Default::default() },
        ..Default::default()
    }
}

/// The words Kokoro's own English lexicon can read. A word it lacks is skipped in silence, which
/// is why `known` below decides when to phonemize English instead.
fn lexicon(dir: &std::path::Path) -> HashSet<String> {
    let mut out = HashSet::new();
    for f in ["lexicon-us-en.txt", "lexicon-gb-en.txt"] {
        let Ok(text) = fs::read_to_string(dir.join(f)) else { continue };
        for line in text.lines() {
            if let Some(w) = line.split_whitespace().next() {
                out.insert(w.to_lowercase());
            }
        }
    }
    out
}

/// Whether Kokoro's lexicon can read every word of `text`.
fn known(lex: &HashSet<String>, text: &str) -> bool {
    text.split_whitespace().all(|w| {
        let w = w.trim_matches(|c: char| !(c.is_alphanumeric() || c == '\''));
        w.is_empty() || lex.contains(&w.to_lowercase())
    })
}

/// espeak sometimes splits `ç` into `c` and a combining cedilla, which the Greek model's tokens
/// don't carry; join them back.
fn tie_cedilla(p: Vec<i32>) -> Vec<i32> {
    let mut out: Vec<i32> = Vec::with_capacity(p.len());
    for c in p {
        if c == 0x327 {
            if let Some(last) = out.last_mut() {
                *last = match *last {
                    0x63 => 0xE7, // ç
                    0x43 => 0xC7, // Ç
                    other => other,
                };
            }
        } else {
            out.push(c);
        }
    }
    out
}

/// Cut the silence around the speech, keeping a short breath before it and a little room after,
/// so verses follow one another without a gap.
fn trim(s: Vec<f32>, rate: u32) -> Vec<f32> {
    let loud = |x: &f32| x.abs() > 0.01;
    let (Some(first), Some(last)) = (s.iter().position(loud), s.iter().rposition(loud)) else {
        return s;
    };
    let a = first.saturating_sub(rate as usize / 20); // 0.05 s of head
    let b = (last + rate as usize / 4).min(s.len()); // 0.25 s of tail
    s[a..b].to_vec()
}

/// Speak `text` with the loaded model: Kokoro's lexicon when it covers the text (its best
/// English), otherwise phonemized here. Returns the samples and their rate.
fn generate(
    tts: &sherpa_onnx::OfflineTts,
    model: &'static Model,
    lex: &HashSet<String>,
    text: &str,
    sid: i32,
    rate: f64,
) -> Option<(Vec<f32>, u32)> {
    let voice = phonemize_lang(model, sid);
    let english = matches!(voice, Some("en-us") | Some("en"));
    let (said, codepoints) = match voice {
        None => (text.to_string(), None),
        Some(v) if english && !lex.is_empty() && known(lex, text) => (text.to_string(), None),
        Some(v) => {
            let r = piper_phonemize::phonemize(text, v)?;
            let mut sentences = Vec::new();
            for i in 0..r.num_sentences() {
                let p = tie_cedilla(r.get_phonemes(i)?);
                if !p.is_empty() {
                    sentences.push(p);
                }
            }
            (String::new(), Some(sentences))
        }
    };
    let gen_config = sherpa_onnx::GenerationConfig { sid, speed: rate as f32, phoneme_codepoints: codepoints, ..Default::default() };
    let audio = tts.generate_with_config(&said, &gen_config, None::<fn(&[f32], f32) -> bool>)?;
    let rate = audio.sample_rate().max(1) as u32;
    Some((trim(audio.samples().to_vec(), rate), rate))
}

/// Load the model into the cache unless it is already there. True when it is ready to speak.
fn load(cache: &mut Option<(PathBuf, sherpa_onnx::OfflineTts, HashSet<String>)>, app: &AppHandle, model: &'static Model) -> bool {
    let dir = model_dir(app, model.id);
    if !dir.join(model.model_file).is_file() {
        return false;
    }
    let fresh = matches!(&*cache, Some((at, _, _)) if *at == dir);
    if !fresh {
        let lex = if model.kokoro { lexicon(&dir) } else { HashSet::new() };
        match sherpa_onnx::OfflineTts::create(&config(&dir, model)) {
            Some(tts) => *cache = Some((dir, tts, lex)),
            None => return false,
        }
    }
    true
}

/// Load the BlueTTS bundle into the cache unless it is already there. True when it is ready to speak.
fn load_blue(cache: &mut Option<(PathBuf, blue::Blue)>, app: &AppHandle, model: &'static Model) -> bool {
    let dir = model_dir(app, model.id);
    if !dir.join(model.model_file).is_file() {
        return false;
    }
    if !matches!(&*cache, Some((at, _)) if *at == dir) {
        match blue::Blue::load(&dir) {
            Ok(b) => *cache = Some((dir, b)),
            Err(e) => {
                eprintln!("neural: the Hebrew model would not load: {e}");
                return false;
            }
        }
    }
    true
}

/// Load the Pocket bundle into the cache unless it is already there. True when ready to speak.
fn load_pocket(cache: &mut Option<(PathBuf, pocket::Pocket)>, app: &AppHandle, model: &'static Model) -> bool {
    let dir = model_dir(app, model.id);
    if !dir.join(model.model_file).is_file() {
        return false;
    }
    if !matches!(&*cache, Some((at, _)) if *at == dir) {
        match pocket::Pocket::load(&dir) {
            Ok(p) => *cache = Some((dir, p)),
            Err(e) => {
                eprintln!("neural: the Greek (Pocket) model would not load: {e}");
                return false;
            }
        }
    }
    true
}

/// Generate `text` in voice `sid` of `model`, loading its engine into its cache first: BlueTTS
/// speaks its own models, sherpa speaks the rest. With `pre`, leave the audio in the prepared
/// cache (for the verse after this one) instead of returning it; the engine lock is held while it
/// is written, so a speak either finds it or makes the audio itself.
fn synth(app: &AppHandle, model: &'static Model, text: &str, sid: i32, rate: f64, pre: bool) -> Option<(Vec<f32>, u32)> {
    let mut cache = if model.pocket {
        let mut cache = POCKET.lock().unwrap_or_else(|e| e.into_inner());
        if !load_pocket(&mut cache, app, model) {
            return None;
        }
        // It may have been prepared while this waited for the engine's turn.
        let audio = match prepared(text, sid, rate) {
            Some(p) => (p.samples, p.sample_rate),
            None => {
                let p = &mut cache.as_mut().expect("just loaded").1;
                let voice = model.voices.get(sid as usize)?.0;
                // Pocket has no speed input; it reads at its own natural pace.
                (trim(p.speak(voice, text, pocket::TEMP)?, pocket::SAMPLE_RATE), pocket::SAMPLE_RATE)
            }
        };
        if pre {
            *PRE.lock().unwrap_or_else(|e| e.into_inner()) =
                Some(Prepared { text: text.into(), sid, rate: rate as f32, samples: audio.0.clone(), sample_rate: audio.1 });
        }
        drop(cache); // the next verse may be prepared while this one plays
        return Some(audio);
    } else if model.blue {
        let mut cache = BLUE.lock().unwrap_or_else(|e| e.into_inner());
        if !load_blue(&mut cache, app, model) {
            return None;
        }
        // It may have been prepared while this waited for the engine's turn.
        let audio = match prepared(text, sid, rate) {
            Some(p) => (p.samples, p.sample_rate),
            None => {
                let (samples, rate) = {
                    let b = &mut cache.as_mut().expect("just loaded").1;
                    let voice = model.voices.get(sid as usize)?.0;
                    (b.speak(voice, text, rate as f32)?, b.sample_rate())
                };
                (trim(samples, rate), rate)
            }
        };
        if pre {
            *PRE.lock().unwrap_or_else(|e| e.into_inner()) =
                Some(Prepared { text: text.into(), sid, rate: rate as f32, samples: audio.0.clone(), sample_rate: audio.1 });
        }
        drop(cache); // the next verse may be prepared while this one plays
        return Some(audio);
    } else {
        TTS.lock().unwrap_or_else(|e| e.into_inner())
    };
    if !load(&mut cache, app, model) {
        return None;
    }
    let audio = match prepared(text, sid, rate) {
        Some(p) => (p.samples, p.sample_rate),
        None => {
            let (tts, lex) = (&cache.as_ref().expect("just loaded").1, &cache.as_ref().expect("just loaded").2);
            generate(tts, model, lex, text, sid, rate)?
        }
    };
    if pre {
        *PRE.lock().unwrap_or_else(|e| e.into_inner()) =
            Some(Prepared { text: text.into(), sid, rate: rate as f32, samples: audio.0.clone(), sample_rate: audio.1 });
    }
    drop(cache); // the next verse may be prepared while this one plays
    Some(audio)
}

#[tauri::command]
pub fn neural_models(app: AppHandle) -> Vec<ModelInfo> {
    MODELS
        .iter()
        .map(|m| ModelInfo {
            id: m.id,
            name: m.name,
            size_mb: m.size_mb,
            installed: model_dir(&app, m.id).join(m.model_file).is_file(),
            downloading: downloading().contains(&m.id),
        })
        .collect()
}

#[tauri::command]
pub fn neural_voices(app: AppHandle) -> Vec<NeuralVoice> {
    MODELS
        .iter()
        .filter(|m| model_dir(&app, m.id).join(m.model_file).is_file())
        .flat_map(|m| {
            m.voices.iter().enumerate().map(move |(sid, (name, lang))| NeuralVoice {
                id: format!("neural:{}:{}", m.id, sid),
                name: (*name).to_string(),
                lang: (*lang).to_string(),
                quality: if m.kokoro || m.blue || m.pocket { 3 } else { 2 },
                default: false,
            })
        })
        .collect()
}

#[tauri::command]
pub fn neural_download(app: AppHandle, id: String) {
    let Some(model) = find(&id) else { return };
    if downloading().contains(&model.id) {
        return; // already running; the Settings row shows it
    }
    downloading().push(model.id);
    std::thread::spawn(move || {
        let tell = |done: u64, total: u64, error: Option<String>| {
            let _ = app.emit("neural", Download { model: model.id, done, total, error });
        };
        let res = fetch(&app, model, &tell);
        downloading().retain(|m| *m != model.id);
        if let Err(e) = res {
            tell(0, 0, Some(e));
        }
    });
}

/// Downloads the model's archive, unpacks it, and moves it to the short id the rest of this file
/// looks in. A 450 MB download left running overnight — on a laptop that falls asleep, on a
/// connection that drops — has to survive being interrupted: the half file stays on disk, each
/// attempt resumes it where it stopped, and a connection that stalls is dropped after 30 seconds
/// and retried rather than waited on until morning.
fn fetch(app: &AppHandle, model: &'static Model, tell: &dyn Fn(u64, u64, Option<String>)) -> Result<(), String> {
    let dir = model_dir(app, model.id);
    let _ = fs::remove_dir_all(&dir);
    let root = dir.parent().ok_or("no neural folder")?;
    fs::create_dir_all(root).map_err(|e| e.to_string())?;
    let tmp = root.join(format!("{}.tar.bz2.part", model.id));
    let agent = ureq::AgentBuilder::new().timeout_read(Duration::from_secs(30)).build();
    let hint = model.size_mb as u64 * 1048576;
    let mut have = fs::metadata(&tmp).map(|m| m.len()).unwrap_or(0);
    let mut err = String::from("the download kept stopping; try again on a steadier connection");
    for attempt in 1..=12 {
        if attempt > 1 {
            std::thread::sleep(Duration::from_secs(5 * attempt));
        }
        match pull(&agent, model.url, &tmp, &mut have, hint, tell) {
            Ok(true) => {
                err.clear();
                break;
            }
            Ok(false) => {} // dropped or stalled: the half file waits for the next attempt
            Err(e) => {
                let _ = fs::remove_file(&tmp);
                return Err(e);
            }
        }
    }
    if !err.is_empty() {
        let _ = fs::remove_file(&tmp);
        return Err(err);
    }
    // The archive holds one folder named after the model release; unpack it and move it to the
    // short id the rest of this file looks in.
    let tar = bzip2::bufread::BzDecoder::new(std::io::BufReader::new(fs::File::open(&tmp).map_err(|e| e.to_string())?));
    let mut ar = tar::Archive::new(tar);
    if ar.unpack(root).is_err() {
        // A truncated or corrupt archive won't unpack; the next attempt starts clean.
        let _ = fs::remove_file(&tmp);
        return Err("the download came through damaged; try again".into());
    }
    let _ = fs::remove_file(&tmp);
    // The archive's folder is usually not the short id the rest of this file looks in, so move it.
    // When it already is (greekpocket, hebrew), the unpack put the model exactly where it belongs:
    // moving it would first delete what was just unpacked, and then fail to find it.
    let from = root.join(model.archive_dir);
    if from != dir {
        let _ = fs::remove_dir_all(&dir);
        fs::rename(&from, &dir).map_err(|e| e.to_string())?;
    }
    if !dir.join(model.model_file).is_file() {
        return Err("the download did not contain the model".into());
    }
    tell(0, 0, None); // done
    Ok(())
}

/// One download attempt: fetch from `have` on, appending to the half file. True when the whole
/// archive is on disk; false when the connection dropped or stalled and the next attempt should
/// resume from where this one stopped.
fn pull(
    agent: &ureq::Agent,
    url: &str,
    tmp: &std::path::Path,
    have: &mut u64,
    hint: u64,
    tell: &dyn Fn(u64, u64, Option<String>),
) -> Result<bool, String> {
    let mut req = agent.get(url);
    if *have > 0 {
        req = req.set("Range", &format!("bytes={have}-"));
    }
    let res = req.call().map_err(|e| e.to_string())?;
    let expect = match res.status() {
        // The server took the range: the rest of the file follows, and Content-Range ends with
        // the whole file's size ("bytes 500-999/1000").
        206 => res
            .header("Content-Range")
            .and_then(|r| r.rsplit('/').next().and_then(|t| t.trim().parse().ok()))
            .or_else(|| res.header("Content-Length").and_then(|c| c.parse().ok()).map(|n: u64| *have + n)),
        200 => {
            *have = 0; // no range support, or none asked for: start from the top
            res.header("Content-Length").and_then(|c| c.parse().ok())
        }
        416 => {
            // The half file is one the server doesn't recognise (an older release, say).
            let _ = fs::remove_file(tmp);
            *have = 0;
            return Ok(false);
        }
        s => return Err(format!("the download server said {s}")),
    };
    if expect.is_some_and(|e| *have > e) {
        let _ = fs::remove_file(tmp); // a half file from a broken or older attempt
        *have = 0;
        return Ok(false);
    }
    let mut file =
        if *have > 0 { fs::OpenOptions::new().append(true).open(tmp) } else { fs::File::create(tmp) }.map_err(|e| e.to_string())?;
    let mut reader = res.into_reader();
    let mut buf = vec![0u8; 65536];
    let mut last = *have;
    loop {
        match reader.read(&mut buf) {
            Ok(0) => break,
            Ok(n) => {
                std::io::Write::write_all(&mut file, &buf[..n]).map_err(|e| e.to_string())?;
                *have += n as u64;
                if *have - last > 2 * 1048576 {
                    last = *have;
                    tell(*have, expect.unwrap_or(hint), None);
                }
            }
            // A timeout or a dropped connection: leave the half file where it is and let the
            // next attempt pick up from it.
            Err(_) => return Ok(false),
        }
    }
    drop(file);
    Ok(expect.is_none_or(|e| *have >= e))
}

#[tauri::command]
pub fn neural_remove(app: AppHandle, id: String) {
    let _ = fs::remove_dir_all(model_dir(&app, &id));
    *PRE.lock().unwrap_or_else(|e| e.into_inner()) = None;
    *TTS.lock().unwrap_or_else(|e| e.into_inner()) = None;
    *BLUE.lock().unwrap_or_else(|e| e.into_inner()) = None;
    *POCKET.lock().unwrap_or_else(|e| e.into_inner()) = None;
}

/// Speaks `text` in the neural voice `voice` ("neural:<model>:<sid>"), as utterance `id`.
#[tauri::command]
pub fn neural_speak(app: AppHandle, id: u64, text: String, voice: String, rate: f64) {
    let Some((model, sid)) = parse_voice(&voice) else { return };
    let gen = GEN.fetch_add(1, Ordering::SeqCst) + 1;
    PAUSED.store(false, Ordering::SeqCst);
    let app2 = app.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let end = |app: &AppHandle| {
            let _ = app.emit("tts", Event { id, kind: "end", char: 0, len: 0 });
        };
        // The verse is usually already made (neural_prepare): play it without waiting.
        let (samples, rate) = match prepared(&text, sid, rate) {
            Some(p) => (p.samples, p.sample_rate),
            None => match synth(&app2, model, &text, sid, rate, false) {
                Some(a) => a,
                None => return end(&app2),
            },
        };
        if GEN.load(Ordering::SeqCst) != gen {
            return;
        }
        let duration = samples.len() as f64 / rate as f64;
        let Some(handle) = speaker() else { return end(&app2) };
        let Ok(sink) = rodio::Sink::try_new(handle) else { return end(&app2) };
        if std::env::var_os("TES_SCENE").is_some() {
            sink.set_volume(0.0); // screenshot mode reads in silence
        }
        sink.append(rodio::buffer::SamplesBuffer::new(1, rate, samples));
        *SINK.lock().unwrap_or_else(|e| e.into_inner()) = Some(Arc::new(sink));
        let sink = SINK.lock().unwrap_or_else(|e| e.into_inner()).clone().expect("just set");
        let started = Instant::now();
        let total = text.chars().map(|c| c.len_utf16()).sum::<usize>().max(1) as f64;
        // The word clock: each word's moment, guessed from where its letters sit in the text.
        for (at, len) in words(&text) {
            let due = started + Duration::from_secs_f64(duration * at as f64 / total);
            while Instant::now() < due {
                if GEN.load(Ordering::SeqCst) != gen {
                    return;
                }
                while PAUSED.load(Ordering::SeqCst) {
                    std::thread::sleep(Duration::from_millis(40));
                }
                std::thread::sleep(Duration::from_millis(10));
            }
            let _ = app2.emit("tts", Event { id, kind: "word", char: at, len });
        }
        // The end, once the sound has run out (or the sink has gone).
        let until = started + Duration::from_secs_f64(duration + 2.0);
        while GEN.load(Ordering::SeqCst) == gen && !sink.empty() && Instant::now() < until {
            std::thread::sleep(Duration::from_millis(30));
        }
        if GEN.load(Ordering::SeqCst) == gen {
            end(&app2);
        }
    });
}

/// Generate the audio for a coming verse now, while the current one plays, so `neural_speak`
/// finds it ready. The page asks for the next verse right after starting this one.
#[tauri::command]
pub fn neural_prepare(app: AppHandle, text: String, voice: String, rate: f64) {
    let Some((model, sid)) = parse_voice(&voice) else { return };
    if PRE
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .as_ref()
        .is_some_and(|p| p.text == text && p.sid == sid && (p.rate - rate as f32).abs() < 1e-3)
    {
        return; // already waiting
    }
    tauri::async_runtime::spawn_blocking(move || {
        synth(&app, model, &text, sid, rate, true);
    });
}

#[tauri::command]
pub fn neural_stop() {
    GEN.fetch_add(1, Ordering::SeqCst);
    PAUSED.store(false, Ordering::SeqCst);
    if let Some(sink) = SINK.lock().unwrap_or_else(|e| e.into_inner()).as_ref() {
        sink.stop();
    }
}

#[tauri::command]
pub fn neural_pause(on: bool) {
    PAUSED.store(on, Ordering::SeqCst);
    if let Some(sink) = SINK.lock().unwrap_or_else(|e| e.into_inner()).as_ref() {
        if on {
            sink.pause();
        } else {
            sink.play();
        }
    }
}

/// The samples as a 16-bit PCM mono WAV file — the format every player and editor opens.
fn wav(s: &[f32], rate: u32) -> Vec<u8> {
    let mut out: Vec<u8> = Vec::with_capacity(44 + s.len() * 2);
    out.extend_from_slice(b"RIFF");
    out.extend_from_slice(&(36 + s.len() as u32 * 2).to_le_bytes());
    out.extend_from_slice(b"WAVEfmt ");
    out.extend_from_slice(&16u32.to_le_bytes()); // the size of this chunk
    out.extend_from_slice(&1u16.to_le_bytes()); // PCM
    out.extend_from_slice(&1u16.to_le_bytes()); // mono
    out.extend_from_slice(&rate.to_le_bytes());
    out.extend_from_slice(&(rate * 2).to_le_bytes()); // bytes a second
    out.extend_from_slice(&2u16.to_le_bytes()); // a sample's size
    out.extend_from_slice(&16u16.to_le_bytes()); // bits a sample
    out.extend_from_slice(b"data");
    out.extend_from_slice(&(s.len() as u32 * 2).to_le_bytes());
    for &f in s {
        out.extend_from_slice(&((f.clamp(-1.0, 1.0) * 32767.0).round() as i16).to_le_bytes());
    }
    out
}

/// Make the audio for `text` in `voice` and write it to a WAV file the user chooses; `name` is
/// the file's suggested name. Closing the save box is not an error. Only the app's own voices
/// can be exported: the system voices speak through the OS, which gives back no audio.
#[tauri::command]
pub async fn neural_export(app: AppHandle, text: String, voice: String, rate: f64, name: String) -> Result<(), String> {
    let Some((model, sid)) = parse_voice(&voice) else { return Err("not one of the app's voices".into()) };
    let file = tauri::async_runtime::spawn_blocking({
        let app = app.clone();
        move || app.dialog().file().set_file_name(format!("{name}.wav")).add_filter("WAV audio", &["wav"]).blocking_save_file()
    })
    .await
    .ok()
    .flatten()
    .and_then(|p| p.into_path().ok())
    .ok_or_else(|| "cancelled".to_string())?;
    // The same synth the player uses, so the file is exactly what listening hears.
    let audio = tauri::async_runtime::spawn_blocking(move || synth(&app, model, &text, sid, rate, false))
        .await
        .ok()
        .flatten()
        .ok_or_else(|| "the voice could not speak this".to_string())?;
    fs::write(&file, wav(&audio.0, audio.1)).map_err(|e| e.to_string())
}
