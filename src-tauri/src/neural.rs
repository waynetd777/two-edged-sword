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

// Both run through ONNX Runtime, which has no builds for Intel Macs (Cargo.toml).
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
use crate::blue;
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
use crate::pocket;
use serde::Serialize;
use std::collections::HashSet;
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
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
    /// The files it is made of, each from its own source at a pinned revision.
    parts: &'static [Part],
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

/// One file a model is made of: where it comes from, at a pinned revision, and its SHA-256, which
/// is checked before the file is unpacked or put in place. Each comes from its original source
/// where that publishes it at a fixed revision (the model's own Hugging Face repository at a
/// commit); files no source publishes, or whose source replaces them in place (Kokoro), are on this
/// repository's `voice-models-1` release.
/// Sources and licences: docs/reading.md › Natural offline voices, and docs/development.md.
struct Part {
    url: &'static str,
    sha256: &'static str,
    size: u64,
    /// Where the file goes in the model's folder; "" for a .tar.bz2 whose one top folder is
    /// unpacked into it.
    dest: &'static str,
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
    ("ef_dora", "es"),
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

const KOKORO_PARTS: &[Part] = &[Part {
    // Our own copy of sherpa-onnx's archive: they replace theirs under the same name (they did on
    // 2026-12-26), and every download then failed its checksum.
    url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/kokoro-int8-multi-lang-v1_0.tar.bz2",
    sha256: "986f8279096a8feeba7debbb229c9d878cb52caed46ad53279b2a0557bf121d7",
    size: 132371493,
    dest: "",
}];

const HEBREW_PARTS: &[Part] = &[
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/onnx/text_encoder.onnx", sha256: "9dd84651a48048dce980d9d54c11fd3c04170602fb4f9e66957c08eeee2e55ba", size: 27951369, dest: "onnx/text_encoder.onnx" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/onnx/duration_predictor_style.onnx", sha256: "46197a2c10f06e151adc6dd109082889e6aaf903c46ce25d798eebaa7b07e313", size: 1524267, dest: "onnx/duration_predictor_style.onnx" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/onnx/vector_estimator.int8.onnx", sha256: "0f9ac63e1e501a1b4996d508b2c3b1aeb5d4ff4b4e91aa5e46fdbe9dc967f61e", size: 66080072, dest: "onnx/vector_estimator.int8.onnx" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/onnx/vocoder.onnx", sha256: "054a700e9ef17d43de203212dca335fa2cd000cd9ca7701df49fcc544b49ccbe", size: 101428551, dest: "onnx/vocoder.onnx" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/onnx/tts.json", sha256: "38c65e35451577954dd94eaf7fc619b8231cc37b3328ffb95556fa821983ef48", size: 8654, dest: "onnx/tts.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/onnx/vocab.json", sha256: "9cf96e595f62ea8a36d3be6724b06fb821614c2938d0724852d1a25feff5bad5", size: 3382, dest: "onnx/vocab.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/adam.json", sha256: "6b296fe8cb515aca19c5e6accdfc755fe9450867cdd2c4a223414b8e7a734d03", size: 288306, dest: "voices/adam.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/ariel.json", sha256: "ac793ec51a7c4cf9fe4980fe254cbdb04f42ac2fbf37007b6e714a9348b9d6f2", size: 288782, dest: "voices/ariel.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/daniel.json", sha256: "4114b4183caa2f6336f575d380b877ea23015adc92f8d5184c9fef1b031c143a", size: 288934, dest: "voices/daniel.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/david.json", sha256: "07a2f81ac84142602c1c90dcea254af5c8497c4f116f71b2aaa403764c795945", size: 288731, dest: "voices/david.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/emma.json", sha256: "e547c10547a306d3b81448c56e49a6ab03fababce23f15dc121eee19f4a1e9c4", size: 288500, dest: "voices/emma.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/ethan.json", sha256: "441e9ed43f163784d435353fe8baca5fb90a978450542eb993d6e656ceef3ab0", size: 288722, dest: "voices/ethan.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/jonathan.json", sha256: "90f38ae4f18f585419c2705ed5ce0099a4e591258f75d5e872536318ff16bcd9", size: 288527, dest: "voices/jonathan.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/lily.json", sha256: "8e3d320955ff8faf9ee5363111f9883ad476dd60d9919137d2851dd8c1ecefc1", size: 288400, dest: "voices/lily.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/maya.json", sha256: "e0e1ab7de876c6097b2c3e378ed4add4aef2744d98a7755c38e684f2d3760c41", size: 288319, dest: "voices/maya.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/michael.json", sha256: "6ddf319b702b438cc500bee7b85be47cc42d1259282b91428679636e37b2cd91", size: 288321, dest: "voices/michael.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/noa.json", sha256: "34fea6e7746dc16399640604c8de87564bd759659ee91c536c1d30a3e9bab49d", size: 287992, dest: "voices/noa.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/sara.json", sha256: "373ff9b480cc74961c0df98f9c7cfad9feff000b5ab08237d0e22844546c97a4", size: 288412, dest: "voices/sara.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/shira.json", sha256: "b42d26f1cb8d6ae58b0df074eba753442b56291aaf8d6e5ad2ac45ab66efcd53", size: 288188, dest: "voices/shira.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/tamar.json", sha256: "2ee2bcce78444da3f29417812695ae54d075b95fafaaa05eab40bb1e7ed19766", size: 288221, dest: "voices/tamar.json" },
    Part { url: "https://huggingface.co/notmax123/BlueV3-onnx/resolve/e9fbcd90b01e0f265c176ce00533bb14fc329944/voices/yael.json", sha256: "d8019210bc57798ae03448ecf71e58538d23a69c0c120f7989fa851fc99d1d5a", size: 288284, dest: "voices/yael.json" },
    Part { url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/renikud-plus.int8.onnx", sha256: "f34271ad11e177bf92a7c9e2bfd4ffbacd252e89c0e73ee85a7b006a09038be0", size: 319647016, dest: "frontend/renikud/model.int8.onnx" },
];

const GREEK_PARTS: &[Part] = &[
    Part {
        url: "https://huggingface.co/MaTsaou/pocket-tts-greek-onnx/resolve/57b5be221c9b5ecf498ceac722522526ced82619/flow_lm_main.onnx",
        sha256: "4ce2e2f501d19adae8a2760287bf04f61ecb6fcb3b3a8fb39c362e13ab5bf127",
        size: 302229830,
        dest: "flow_lm_main.onnx",
    },
    Part {
        url: "https://huggingface.co/MaTsaou/pocket-tts-greek-onnx/resolve/57b5be221c9b5ecf498ceac722522526ced82619/flow_net.onnx",
        sha256: "779de8503d1f1cde48811e1c89bf2a33aac3a080828c47200b77edf6ff96f964",
        size: 39090738,
        dest: "flow_net.onnx",
    },
    Part {
        url: "https://huggingface.co/MaTsaou/pocket-tts-greek-onnx/resolve/57b5be221c9b5ecf498ceac722522526ced82619/mimi_decoder.onnx",
        sha256: "c42e84ae52eb2e1614c5c9c53b35ac61160ee1e5abbff556699c77c25052ebdd",
        size: 41286822,
        dest: "mimi_decoder.onnx",
    },
    Part {
        url: "https://huggingface.co/MaTsaou/pocket-tts-greek-onnx/resolve/57b5be221c9b5ecf498ceac722522526ced82619/text_conditioner.onnx",
        sha256: "f2f2db403a9bf4dd89359aed243b8b9e5eb8789b02dc727277adfbe4d9db73a9",
        size: 16388305,
        dest: "text_conditioner.onnx",
    },
    Part {
        url: "https://huggingface.co/MaTsaou/pocket-tts-greek-onnx/resolve/57b5be221c9b5ecf498ceac722522526ced82619/latent_input.onnx",
        sha256: "bc76e544854c1fc25169b2c5161f2c087c8f66da3396c7845a248b3a7f4681ce",
        size: 131537,
        dest: "latent_input.onnx",
    },
    Part {
        url: "https://huggingface.co/MaTsaou/pocket-tts-greek-onnx/resolve/57b5be221c9b5ecf498ceac722522526ced82619/tokenizer.model",
        sha256: "33f5bc407cab4d5277fee30cd880bb637f5d59a2e699938864e166caca95a361",
        size: 73639,
        dest: "tokenizer.model",
    },
    Part {
        url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/greek-athina.state.safetensors",
        sha256: "02daf126d7302627c9bbe1dbaf2e67598d7859959d3272f847eeca632ad27943",
        size: 6932280,
        dest: "athina.state.safetensors",
    },
    Part {
        url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/greek-eleni.state.safetensors",
        sha256: "f4c286fb55275c35a932c1ab08bb47242b205f469c4abeb13e6c1d41d8902e45",
        size: 9094968,
        dest: "eleni.state.safetensors",
    },
    Part {
        url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/greek-giorgos.state.safetensors",
        sha256: "e0aa6216ebb7b50ba7bbd217df0f41e3334451593a0050f917de32dee17faefa",
        size: 9094968,
        dest: "giorgos.state.safetensors",
    },
    Part {
        url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/greek-katerina.state.safetensors",
        sha256: "40c582f375cf0a6d7deffa804356defa3eb87d8199dd9e79d4e6c0ac892ebbed",
        size: 6244152,
        dest: "katerina.state.safetensors",
    },
    Part {
        url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/greek-kostas.state.safetensors",
        sha256: "e51040f102bc07f7ca96dc9a349b4434a197876f16e0f1f2c754e85f28beedac",
        size: 7964472,
        dest: "kostas.state.safetensors",
    },
    Part {
        url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/greek-nikos.state.safetensors",
        sha256: "27711e099122c08e3e117aca8ebd9592a1564befcdf8de0af919d34de8abd5fa",
        size: 8750904,
        dest: "nikos.state.safetensors",
    },
    Part {
        url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/greek-sophia.state.safetensors",
        sha256: "e02a2c207ad6a90bb2789c4fe1500c8df2b89dbcd0bd60ff5104c04ee0e20e0c",
        size: 9144120,
        dest: "sophia.state.safetensors",
    },
    Part {
        url: "https://github.com/waynetd777/two-edged-sword/releases/download/voice-models-1/greek-spyros.state.safetensors",
        sha256: "c825c2143ab6743859758c0bfc676a9243688375258442b99840a7426270f528",
        size: 8406840,
        dest: "spyros.state.safetensors",
    },
];

const MODELS: &[Model] = &[
    Model {
        id: "kokoro",
        name: "Kokoro",
        parts: KOKORO_PARTS,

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
        parts: HEBREW_PARTS,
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
        parts: GREEK_PARTS,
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
/// The model in memory, with the folder it was loaded from (a removed model is reloaded) and the
/// words Kokoro's English lexicon knows. Held across generation: one utterance at a time, like
/// the system voices.
static TTS: Mutex<Option<(PathBuf, sherpa_onnx::OfflineTts, HashSet<String>)>> = Mutex::new(None);
/// The BlueTTS engine in memory, with the folder it was loaded from; its own cache because its own
/// graphs (blue.rs), not sherpa's.
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
static BLUE: Mutex<Option<(PathBuf, blue::Blue)>> = Mutex::new(None);
/// The Pocket TTS engine in memory, with the folder it was loaded from; its own cache again.
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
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

/// The models the app offers. ONNX Runtime stopped shipping builds for Intel Macs, so the two
/// that run through it (blue.rs, pocket.rs) are not offered there; Kokoro runs through
/// sherpa-onnx, which still ships for that target. MODELS keeps all three, so the pin test below
/// checks every file on every platform.
fn models() -> impl Iterator<Item = &'static Model> {
    let ort = cfg!(not(all(target_os = "macos", target_arch = "x86_64")));
    MODELS.iter().filter(move |m| ort || !(m.blue || m.pocket))
}

fn find(id: &str) -> Option<&'static Model> {
    models().find(|m| m.id == id)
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
    let text = &for_kokoro(text);
    let voice = phonemize_lang(model, sid);
    let english = matches!(voice, Some("en-us") | Some("en"));
    let (said, codepoints) = match voice {
        None => (text.to_string(), None),
        Some(_) if english && !lex.is_empty() && known(lex, text) => (text.to_string(), None),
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

/// What Kokoro is given: a dash between words ("morning—the first day") as a comma: Kokoro's lexicon has no word
/// "morning—the", so the verse went to espeak, which dropped words; and a spaced dash it passes
/// over without a pause. A dash between numbers (a range) is left. And no quotation marks: a word
/// with one stuck to it (`"Go`) isn't in its lexicon either, and was skipped. An apostrophe
/// inside or after a word ("don't", "brothers'") stays.
fn for_kokoro(text: &str) -> String {
    let mut prev = ' ';
    let unquoted: String = text
        .chars()
        .filter(|&c| {
            let quote = matches!(c, '"' | '\u{201C}' | '\u{201D}' | '\u{201E}' | '\u{00AB}' | '\u{00BB}')
                || (matches!(c, '\'' | '\u{2018}') && !prev.is_alphanumeric());
            prev = c;
            !quote
        })
        .collect();
    // An ellipsis ("…", "...", or the NIV's &#133;, which is U+0085) is left out: Kokoro reads it
    // strangely.
    // "&" is said "and": it's no word in the lexicon, and was skipped.
    let plain = unquoted.replace("...", " ").replace(['\u{2026}', '\u{0085}'], " ").replace('&', " and ");
    let mut squeezed = String::with_capacity(plain.len());
    for c in plain.chars() {
        if !(c == ' ' && squeezed.ends_with(' ')) {
            squeezed.push(c);
        }
    }
    dashes_as_commas(squeezed.trim())
}

fn dashes_as_commas(text: &str) -> String {
    let chars: Vec<char> = text.chars().collect();
    let mut out = String::with_capacity(text.len() + 8);
    for (i, &c) in chars.iter().enumerate() {
        if matches!(c, '\u{2013}' | '\u{2014}' | '\u{2015}') {
            let before = chars[..i].iter().rev().find(|c| !c.is_whitespace());
            let after = chars[i + 1..].iter().find(|c| !c.is_whitespace());
            if !(before.is_some_and(|c| c.is_ascii_digit()) && after.is_some_and(|c| c.is_ascii_digit())) {
                while out.ends_with(' ') {
                    out.pop();
                }
                out.push_str(", ");
                continue;
            }
        }
        if c == ' ' && out.ends_with(", ") {
            continue;
        }
        out.push(c);
    }
    out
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
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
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
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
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

/// Bring a voice up to about music's loudness. Kokoro and Pocket speak near -25 dBFS, so a
/// voice that followed a song sounded far off; BlueTTS is near -14 already. A fixed gain per
/// model (every verse alike), then a soft knee so the loudest syllables round off, never clip.
fn louder(model: &Model, mut s: Vec<f32>) -> Vec<f32> {
    let gain = if model.blue { 1.0 } else { 2.8 };
    const KNEE: f32 = 0.7;
    for x in s.iter_mut() {
        let y = *x * gain;
        let a = y.abs();
        *x = if a <= KNEE { y } else { y.signum() * (KNEE + (1.0 - KNEE) * ((a - KNEE) / (1.0 - KNEE)).tanh()) };
    }
    s
}

/// Make the sound of `text` in a model's voice, loading the model first if it isn't in memory.
/// The engine is held only while this runs.
fn synth(app: &AppHandle, model: &'static Model, text: &str, sid: i32, rate: f64) -> Option<(Vec<f32>, u32)> {
    synth_raw(app, model, text, sid, rate).map(|(s, sr)| (louder(model, s), sr))
}

/// `synth` before `louder`.
fn synth_raw(app: &AppHandle, model: &'static Model, text: &str, sid: i32, rate: f64) -> Option<(Vec<f32>, u32)> {
    #[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
    if model.pocket {
        return synth_pocket(app, model, text, sid);
    } else if model.blue {
        return synth_blue(app, model, text, sid, rate);
    }
    let mut cache = TTS.lock().unwrap_or_else(|e| e.into_inner());
    if !load(&mut cache, app, model) {
        return None;
    }
    let (_, tts, lex) = cache.as_ref().expect("just loaded");
    generate(tts, model, lex, text, sid, rate)
}

/// Pocket Greek: its own tokenizer and graphs (pocket.rs).
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
fn synth_pocket(app: &AppHandle, model: &'static Model, text: &str, sid: i32) -> Option<(Vec<f32>, u32)> {
    let mut cache = POCKET.lock().unwrap_or_else(|e| e.into_inner());
    if !load_pocket(&mut cache, app, model) {
        return None;
    }
    let p = &mut cache.as_mut().expect("just loaded").1;
    let voice = model.voices.get(sid as usize)?.0;
    // Pocket has no speed input; it reads at its own natural pace.
    Some((trim(p.speak(voice, text, pocket::TEMP)?, pocket::SAMPLE_RATE), pocket::SAMPLE_RATE))
}

/// BlueTTS Hebrew: its own G2P and graphs (blue.rs).
#[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
fn synth_blue(app: &AppHandle, model: &'static Model, text: &str, sid: i32, rate: f64) -> Option<(Vec<f32>, u32)> {
    let mut cache = BLUE.lock().unwrap_or_else(|e| e.into_inner());
    if !load_blue(&mut cache, app, model) {
        return None;
    }
    let b = &mut cache.as_mut().expect("just loaded").1;
    let voice = model.voices.get(sid as usize)?.0;
    let samples = b.speak(voice, text, rate as f32)?;
    let sr = b.sample_rate();
    Some((trim(samples, sr), sr))
}

#[tauri::command]
pub fn neural_models(app: AppHandle) -> Vec<ModelInfo> {
    models()
        .map(|m| ModelInfo {
            id: m.id,
            name: m.name,
            size_mb: (m.parts.iter().map(|p| p.size).sum::<u64>() / 1_000_000) as u32,
            installed: model_dir(&app, m.id).join(m.model_file).is_file(),
            downloading: downloading().contains(&m.id),
        })
        .collect()
}

/// A voice's name as the picker shows it: capitalised, and for Kokoro's "af_heart" (American,
/// female) "Heart ♀": the language is shown beside it already, and the signs need no translation.
/// The models keep the raw name.
fn shown_name(raw: &str) -> String {
    let (sex, name) = match raw.split_once('_') {
        Some((p, n)) if p.len() == 2 => (
            match p.as_bytes()[1] {
                b'f' => " ♀",
                b'm' => " ♂",
                _ => "",
            },
            n,
        ),
        _ => ("", raw),
    };
    let mut c = name.chars();
    let cap = c.next().map(|f| f.to_uppercase().collect::<String>() + c.as_str()).unwrap_or_default();
    format!("{cap}{sex}")
}

#[tauri::command]
pub fn neural_voices(app: AppHandle) -> Vec<NeuralVoice> {
    models()
        .filter(|m| model_dir(&app, m.id).join(m.model_file).is_file())
        .flat_map(|m| {
            m.voices.iter().enumerate().map(move |(sid, (name, lang))| NeuralVoice {
                id: format!("neural:{}:{}", m.id, sid),
                name: shown_name(name),
                lang: (*lang).to_string(),
                quality: if m.kokoro || m.blue || m.pocket { 3 } else { 2 },
                // Kokoro's Fable reads Scripture best: the English voice until another is chosen.
                default: m.kokoro && *name == "bm_fable",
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

/// Downloads the model's files into a folder beside its own, checks each against its pinned
/// SHA-256, and only when all are there and sound puts the folder where the rest of this file looks.
/// A 450 MB download left running overnight — on a laptop that falls asleep, on a connection that
/// drops — has to survive being interrupted: a half file stays on disk and each attempt resumes it
/// where it stopped, a connection that stalls is dropped after 30 seconds and retried rather than
/// waited on until morning, and files already in place and sound aren't fetched again.
fn fetch(app: &AppHandle, model: &'static Model, tell: &dyn Fn(u64, u64, Option<String>)) -> Result<(), String> {
    let dir = model_dir(app, model.id);
    let root = dir.parent().ok_or("no neural folder")?;
    let stage = root.join(format!("{}.new", model.id));
    fs::create_dir_all(&stage).map_err(|e| e.to_string())?;
    let agent = ureq::AgentBuilder::new().timeout_read(Duration::from_secs(30)).build();
    let total: u64 = model.parts.iter().map(|p| p.size).sum();
    let mut before = 0;
    for (i, part) in model.parts.iter().enumerate() {
        if !part.dest.is_empty() && sha256_file(&stage.join(part.dest)).is_ok_and(|h| h == part.sha256) {
            before += part.size; // in place from an earlier, interrupted download
            continue;
        }
        let tmp = root.join(format!("{}.{i}.part", model.id));
        let offset = |done: u64, _: u64, e: Option<String>| tell(before + done, total, e);
        download(&agent, part, &tmp, &offset)?;
        let placed = install(part, &tmp, &stage);
        let _ = fs::remove_file(&tmp);
        placed?;
        before += part.size;
    }
    if !stage.join(model.model_file).is_file() {
        return Err("the download did not contain the model".into());
    }
    let _ = fs::remove_dir_all(&dir);
    fs::rename(&stage, &dir).map_err(|e| e.to_string())?;
    tell(0, 0, None); // done
    Ok(())
}

/// Seconds to wait before download attempt `n` (1-based): none before the first, then longer each
/// time; no wait in tests.
fn backoff(attempt: u64) -> Duration {
    if cfg!(test) || attempt < 2 {
        Duration::ZERO
    } else {
        Duration::from_secs(5 * attempt)
    }
}

/// Downloads one part to `tmp`, resuming a half file, and checks it against the part's SHA-256.
/// A file that doesn't match is deleted, never unpacked or used.
fn download(agent: &ureq::Agent, part: &Part, tmp: &Path, tell: &dyn Fn(u64, u64, Option<String>)) -> Result<(), String> {
    let mut have = fs::metadata(tmp).map(|m| m.len()).unwrap_or(0);
    let mut done = false;
    for attempt in 1..=12 {
        std::thread::sleep(backoff(attempt));
        match pull(agent, part.url, tmp, &mut have, part.size, tell) {
            Ok(true) => {
                done = true;
                break;
            }
            Ok(false) => {} // dropped or stalled: the half file waits for the next attempt
            Err(e) => {
                let _ = fs::remove_file(tmp);
                return Err(e);
            }
        }
    }
    if !done {
        let _ = fs::remove_file(tmp);
        return Err("the download kept stopping; try again on a steadier connection".into());
    }
    if sha256_file(tmp)? != part.sha256 {
        let _ = fs::remove_file(tmp);
        return Err("the download came through damaged or changed; try again".into());
    }
    Ok(())
}

/// The SHA-256 of a file, in lowercase hex.
fn sha256_file(path: &Path) -> Result<String, String> {
    use sha2::{Digest, Sha256};
    let mut f = fs::File::open(path).map_err(|e| e.to_string())?;
    let mut h = Sha256::new();
    std::io::copy(&mut f, &mut h).map_err(|e| e.to_string())?;
    Ok(h.finalize().iter().map(|b| format!("{b:02x}")).collect())
}

/// Puts a downloaded, checked part in the model's folder: a file moved to its place, or an archive's
/// one top folder unpacked into it.
fn install(part: &Part, tmp: &Path, stage: &Path) -> Result<(), String> {
    if part.dest.is_empty() {
        let bz = bzip2::bufread::BzDecoder::new(std::io::BufReader::new(fs::File::open(tmp).map_err(|e| e.to_string())?));
        return unpack(bz, stage);
    }
    let to = stage.join(part.dest);
    if let Some(parent) = to.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::rename(tmp, &to).or_else(|_| fs::copy(tmp, &to).map(|_| ())).map_err(|e| e.to_string())
}

/// Unpacks a tar stream into `into`, without its top folder ("kokoro-…/model.int8.onnx" becomes
/// "model.int8.onnx"). An entry that would land outside `into` (an absolute path, "..") or that is a
/// link fails the whole unpack.
fn unpack(stream: impl Read, into: &Path) -> Result<(), String> {
    use std::path::Component;
    let damaged = |_| String::from("the download came through damaged; try again");
    let mut ar = tar::Archive::new(stream);
    for entry in ar.entries().map_err(damaged)? {
        let mut entry = entry.map_err(damaged)?;
        let path = entry.path().map_err(damaged)?.into_owned();
        let mut parts = path.components();
        parts.next(); // the archive's top folder
        let rel: PathBuf = parts.as_path().to_path_buf();
        if rel.as_os_str().is_empty() {
            continue;
        }
        if !rel.components().all(|c| matches!(c, Component::Normal(_))) {
            return Err(format!("the download holds a file outside its folder ({})", path.display()));
        }
        let kind = entry.header().entry_type();
        if kind.is_dir() {
            fs::create_dir_all(into.join(&rel)).map_err(|e| e.to_string())?;
        } else if kind.is_file() {
            let to = into.join(&rel);
            if let Some(parent) = to.parent() {
                fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            entry.unpack(&to).map_err(damaged)?;
        } else {
            return Err(format!("the download holds a link or device ({})", path.display()));
        }
    }
    Ok(())
}

/// One download attempt: fetch from `have` on, appending to the half file. True when the whole
/// archive is on disk; false when the connection dropped or stalled and the next attempt should
/// resume from where this one stopped.
fn pull(
    agent: &ureq::Agent,
    url: &str,
    tmp: &Path,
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
    let dir = model_dir(&app, &id);
    let _ = fs::remove_dir_all(&dir);
    // and a download left half done
    let _ = fs::remove_dir_all(dir.with_file_name(format!("{id}.new")));
    if let Some(model) = find(&id) {
        for i in 0..model.parts.len() {
            let _ = fs::remove_file(dir.with_file_name(format!("{id}.{i}.part")));
        }
    }
    cancel_all();
    *TTS.lock().unwrap_or_else(|e| e.into_inner()) = None;
    #[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
    {
        *BLUE.lock().unwrap_or_else(|e| e.into_inner()) = None;
        *POCKET.lock().unwrap_or_else(|e| e.into_inner()) = None;
    }
}

/// Where a verse not yet made is cut, so its first words can play while the rest is made: after a
/// clause's mark and the space that follows (a comma only once the piece is long enough not to
/// sound clipped). As (start, end) byte ranges covering the whole text, each with the pause that
/// follows it in seconds.
fn pieces(text: &str, clauses: bool) -> Vec<(usize, usize, f32)> {
    let mut out = Vec::new();
    let mut start = 0;
    let mut chars = text.char_indices().peekable();
    while let Some((i, c)) = chars.next() {
        let end = i + c.len_utf8();
        let next_space = chars.peek().is_some_and(|&(_, n)| n.is_whitespace());
        let sentence = matches!(c, '.' | '!' | '?' | '׃' | '։' | '。' | '？' | '！');
        let full = sentence || (clauses && matches!(c, ';' | ':' | '·' | '；' | '：'));
        let comma = clauses && matches!(c, ',' | '،' | '，') && text[start..end].chars().count() >= 24;
        let has_words = text[start..end].chars().any(char::is_alphanumeric); // not a lone "..."
        if (full || comma) && next_space && has_words && text[end..].trim().chars().count() >= 12 {
            out.push((start, end, if full { 0.28 } else { 0.14 }));
            start = end;
        }
    }
    out.push((start, text.len(), 0.0));
    out
}

/// A verse to be read: its text cut into pieces (`pieces`), and the sound of each as the maker
/// finishes it. Asked for ahead (`neural_prepare`) or when it's read (`neural_speak`); either way
/// it's read from here, piece by piece, as soon as each is ready.
struct Slot {
    app: AppHandle,
    model: &'static Model,
    text: String,
    sid: i32,
    rate: f32,
    cuts: Vec<(usize, usize, f32)>,
    /// The pieces made so far, their sample rate, and whether making stopped (failed or cancelled).
    made: Mutex<(Vec<Vec<f32>>, u32, bool)>,
    ready: std::sync::Condvar,
    cancelled: AtomicBool,
}

impl Slot {
    /// `clauses`: in clause-sized pieces, for a verse wanted before it could be made whole; else in
    /// sentences, where the voice pauses anyway (a clause made alone it says as if it ended one),
    /// so a long paragraph can still start before all of it is made.
    fn new(app: AppHandle, model: &'static Model, text: String, sid: i32, rate: f64, clauses: bool) -> Arc<Slot> {
        let cuts = pieces(&text, clauses);
        Arc::new(Slot {
            app,
            model,
            text,
            sid,
            rate: rate as f32,
            cuts,
            made: Mutex::new((Vec::new(), 0, false)),
            ready: std::sync::Condvar::new(),
            cancelled: AtomicBool::new(false),
        })
    }
    fn is(&self, text: &str, sid: i32, rate: f64) -> bool {
        self.text == text && self.sid == sid && (self.rate - rate as f32).abs() < 1e-3
    }
    fn cancel(&self) {
        self.cancelled.store(true, Ordering::SeqCst);
        self.made.lock().unwrap_or_else(|e| e.into_inner()).2 = true;
        self.ready.notify_all();
    }
}

/// The verses waiting to be made, in order. One maker thread works through them, a whole verse
/// at a time, so a verse being read never waits behind the next one's pieces.
static QUEUE: Mutex<std::collections::VecDeque<Arc<Slot>>> = Mutex::new(std::collections::VecDeque::new());
static QUEUED: std::sync::Condvar = std::sync::Condvar::new();
/// The verses asked for ahead (the next four), and the verse being read.
static NEXT: Mutex<Vec<Arc<Slot>>> = Mutex::new(Vec::new());
static READING: Mutex<Option<Arc<Slot>>> = Mutex::new(None);

fn lock<T>(m: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

/// Put a verse in the queue (at the front to be made first), starting the maker if need be.
fn enqueue(slot: Arc<Slot>, front: bool) {
    static MAKER: OnceLock<()> = OnceLock::new();
    MAKER.get_or_init(|| {
        std::thread::spawn(|| loop {
            let slot = {
                let mut q = lock(&QUEUE);
                loop {
                    if let Some(s) = q.pop_front() {
                        break s;
                    }
                    q = QUEUED.wait(q).unwrap_or_else(|e| e.into_inner());
                }
            };
            for &(a, b, _) in &slot.cuts {
                if slot.cancelled.load(Ordering::SeqCst) {
                    break;
                }
                let part = &slot.text[a..b];
                // Nothing to say (a lone "…"): silence, not a failure that would end the verse.
                let audio = if part.chars().any(char::is_alphanumeric) {
                    synth(&slot.app, slot.model, part, slot.sid, slot.rate as f64)
                } else {
                    Some((Vec::new(), lock(&slot.made).1.max(1)))
                };
                let mut m = lock(&slot.made);
                match audio {
                    Some((samples, sr)) => {
                        m.0.push(samples);
                        m.1 = sr;
                    }
                    None => m.2 = true,
                }
                let stop = m.2;
                drop(m);
                slot.ready.notify_all();
                if stop {
                    break;
                }
            }
            let mut m = lock(&slot.made);
            m.2 = true; // nothing more will come
            drop(m);
            slot.ready.notify_all();
        });
    });
    let mut q = lock(&QUEUE);
    if front {
        q.push_front(slot);
    } else {
        q.push_back(slot);
    }
    QUEUED.notify_one();
}

/// Stop making everything: queued, asked for ahead, and being read.
fn cancel_all() {
    for s in lock(&QUEUE).drain(..) {
        s.cancel();
    }
    for s in lock(&NEXT).drain(..) {
        s.cancel();
    }
    if let Some(s) = lock(&READING).take() {
        s.cancel();
    }
}

/// Speaks `text` in the neural voice `voice` ("neural:<model>:<sid>"), as utterance `id`.
#[tauri::command]
pub fn neural_speak(app: AppHandle, id: u64, text: String, voice: String, rate: f64) {
    let Some((model, sid)) = parse_voice(&voice) else { return };
    let gen = GEN.fetch_add(1, Ordering::SeqCst) + 1;
    PAUSED.store(false, Ordering::SeqCst);
    // The verse asked for ahead, if this is it (usually made, or being made, by now); else make
    // it first, before anything queued. Whatever else was asked for is no longer wanted.
    let ahead = {
        let mut next = lock(&NEXT);
        let at = next.iter().position(|s| s.is(&text, sid, rate));
        at.map(|i| next.remove(i))
    };
    let slot = match ahead {
        Some(s) => s,
        None => {
            // Somewhere else: what was asked for ahead won't be read.
            for o in lock(&NEXT).drain(..) {
                o.cancel();
            }
            let s = Slot::new(app.clone(), model, text.clone(), sid, rate, true);
            enqueue(s.clone(), true);
            s
        }
    };
    if let Some(old) = lock(&READING).replace(slot.clone()) {
        if !Arc::ptr_eq(&old, &slot) {
            old.cancel();
        }
    }
    tauri::async_runtime::spawn_blocking(move || {
        let end = |app: &AppHandle| {
            let _ = app.emit("tts", Event { id, kind: "end", char: 0, len: 0 });
        };
        let current = || GEN.load(Ordering::SeqCst) == gen;
        let u16_at = |byte: usize| text[..byte].chars().map(|c| c.len_utf16()).sum::<usize>();
        // Piece k's sound once made: Some(None) if it never will be, None while still waiting.
        let piece = |k: usize, wait: bool| -> Option<Option<(Vec<f32>, u32)>> {
            let mut m = lock(&slot.made);
            loop {
                if let Some(p) = m.0.get(k) {
                    return Some(Some((p.clone(), m.1)));
                }
                if m.2 {
                    return Some(None);
                }
                if !wait || !current() {
                    return None;
                }
                m = slot.ready.wait_timeout(m, Duration::from_millis(20)).unwrap_or_else(|e| e.into_inner()).0;
            }
        };
        let Some(Some((first, sample_rate))) = piece(0, true) else {
            if current() {
                end(&app);
            }
            return;
        };
        if !current() {
            return;
        }
        let cuts = slot.cuts.clone();
        let Some(handle) = speaker() else { return end(&app) };
        let Ok(sink) = rodio::Sink::try_new(handle) else { return end(&app) };
        if std::env::var_os("TES_SCENE").is_some() {
            sink.set_volume(0.0); // screenshot mode reads in silence
        }
        let started = Instant::now();
        // Each piece's span of the text (UTF-16) and its moment in the sound: (from, to, start s, length s).
        let mut timed: Vec<(usize, usize, f64, f64)> = Vec::new();
        let until = std::cell::Cell::new(0.0f64); // where the sound queued so far ends, in seconds from `started`
        let queue = |samples: Vec<f32>, timed: &mut Vec<(usize, usize, f64, f64)>, sink: &rodio::Sink| {
            let k = timed.len();
            let (a, b, pause) = cuts[k];
            let dur = samples.len() as f64 / sample_rate as f64;
            // A piece that came late starts when it's queued, not where the last one ended.
            let at = if sink.empty() { until.get().max(started.elapsed().as_secs_f64()) } else { until.get() };
            sink.append(rodio::buffer::SamplesBuffer::new(1, sample_rate, samples));
            let gap = if k + 1 < cuts.len() { pause as f64 } else { 0.0 };
            if gap > 0.0 {
                sink.append(rodio::buffer::SamplesBuffer::new(1, sample_rate, vec![0.0f32; (gap * sample_rate as f64) as usize]));
            }
            timed.push((u16_at(a), u16_at(b), at, dur));
            until.set(at + dur + gap);
        };
        queue(first, &mut timed, &sink);
        *lock(&SINK) = Some(Arc::new(sink));
        let sink = lock(&SINK).clone().expect("just set");
        let more = std::cell::Cell::new(cuts.len() > 1); // pieces still to come
                                                         // Join on whatever pieces are ready; false once there will be no more.
        let pump = |timed: &mut Vec<(usize, usize, f64, f64)>| {
            while more.get() {
                match piece(timed.len(), false) {
                    Some(Some((samples, _))) => {
                        queue(samples, timed, &sink);
                        more.set(timed.len() < cuts.len());
                    }
                    Some(None) => more.set(false),
                    None => break,
                }
            }
            more.get()
        };
        // The word clock: each word's moment, guessed from where its letters sit in its piece.
        for (at, len) in words(&text) {
            // Wait for the piece the word is in, if it isn't made yet.
            let found = loop {
                pump(&mut timed);
                if let Some(p) = timed.iter().find(|p| at >= p.0 && at < p.1.max(p.0 + 1)) {
                    break Some(*p);
                }
                if !more.get() {
                    break None;
                }
                if !current() {
                    return;
                }
                std::thread::sleep(Duration::from_millis(10));
            };
            let Some((from, to, start, dur)) = found else { break };
            // Over the speech alone, not the silence `trim` keeps at each end (0.05 s and 0.25 s),
            // and a little early, for the time the page takes to show it.
            let (head, tail) = (0.05f64.min(dur / 4.0), 0.25f64.min(dur / 4.0));
            let spoken = start + head + (dur - head - tail) * (at - from) as f64 / (to - from).max(1) as f64;
            let due = started + Duration::from_secs_f64((spoken - 0.06).max(0.0));
            while Instant::now() < due {
                if !current() {
                    return;
                }
                while PAUSED.load(Ordering::SeqCst) {
                    std::thread::sleep(Duration::from_millis(40));
                }
                pump(&mut timed);
                std::thread::sleep(Duration::from_millis(10));
            }
            let _ = app.emit("tts", Event { id, kind: "word", char: at, len });
        }
        // The end, once every piece has played (or the sink has gone).
        loop {
            let going = pump(&mut timed);
            if !current() || (!going && sink.empty()) {
                break;
            }
            if !going && started.elapsed().as_secs_f64() > until.get() + 2.0 {
                break;
            }
            std::thread::sleep(Duration::from_millis(30));
        }
        if current() {
            end(&app);
        }
    });
}

/// Load the model a voice needs into memory, before anything is read, so the first verse waits
/// only for its own sound. The page asks when it opens a reader in a natural voice.
#[tauri::command]
pub fn neural_warm(app: AppHandle, voice: String) {
    let Some((model, _)) = parse_voice(&voice) else { return };
    tauri::async_runtime::spawn_blocking(move || {
        #[cfg(not(all(target_os = "macos", target_arch = "x86_64")))]
        if model.pocket {
            load_pocket(&mut lock(&POCKET), &app, model);
            return;
        } else if model.blue {
            load_blue(&mut lock(&BLUE), &app, model);
            return;
        }
        load(&mut lock(&TTS), &app, model);
    });
}

/// Make a coming verse now, while the current one plays, so `neural_speak` finds it ready. The
/// page asks for the next four right after starting this one: at a faster speed Kokoro makes speech
/// barely faster than it plays, so the maker needs the lead a deep queue builds up. It's queued behind the verse being
/// read, so it never takes the engine from that one's pieces.
#[tauri::command]
pub fn neural_prepare(app: AppHandle, text: String, voice: String, rate: f64) {
    let Some((model, sid)) = parse_voice(&voice) else { return };
    let mut next = lock(&NEXT);
    if next.iter().any(|s| s.is(&text, sid, rate)) {
        return; // already asked for
    }
    // Four ahead at most: an older one left over is no longer wanted.
    while next.len() >= 4 {
        next.remove(0).cancel();
    }
    // Cut only while the verse being read is still being made (just after play was pressed): then
    // this one must start soon after that one's last piece. Otherwise there's a whole verse's time.
    let busy = lock(&READING).as_ref().is_some_and(|r| !lock(&r.made).2);
    let s = Slot::new(app, model, text, sid, rate, busy);
    next.push(s.clone());
    drop(next);
    enqueue(s, false);
}

#[tauri::command]
pub fn neural_stop() {
    GEN.fetch_add(1, Ordering::SeqCst);
    // Not the verse asked for ahead: the page stops before reading each verse, the next included.
    if let Some(s) = lock(&READING).take() {
        s.cancel();
    }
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
    let audio = tauri::async_runtime::spawn_blocking(move || synth(&app, model, &text, sid, rate))
        .await
        .ok()
        .flatten()
        .ok_or_else(|| "the voice could not speak this".to_string())?;
    fs::write(&file, wav(&audio.0, audio.1)).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn louder_never_clips() {
        let kokoro = find("kokoro").unwrap();
        let out = louder(kokoro, vec![0.0, 0.1, -0.2, 0.42, -1.0]);
        assert!((out[1] - 0.28).abs() < 1e-6);
        assert!(out.iter().all(|x| x.abs() < 1.0));
        assert!(out[3] > 0.7 && out[3] < out[4].abs());
        // MODELS, not models(): the gain table is checked on every platform, including Intel
        // Macs, where the ort models are compiled out of what the app offers.
        assert_eq!(louder(MODELS.iter().find(|m| m.id == "hebrew").unwrap(), vec![0.5])[0], 0.5);
    }

    #[test]
    fn dashes_become_commas() {
        assert_eq!(dashes_as_commas("morning\u{2014}the first day"), "morning, the first day");
        assert_eq!(dashes_as_commas("morning \u{2013} the first day"), "morning, the first day");
        assert_eq!(dashes_as_commas("verses 3\u{2013}5"), "verses 3\u{2013}5");
        assert_eq!(for_kokoro("He said, \u{201C}Go, \u{2018}don't\u{2019} stay.\u{201D}"), "He said, Go, don't\u{2019} stay.");
        assert_eq!(for_kokoro("said, \"Go\""), "said, Go");
        assert_eq!(for_kokoro("and \u{2026} the rest... he said"), "and the rest he said");
        assert_eq!(for_kokoro("Moses & Aaron, A&B"), "Moses and Aaron, A and B");
    }

    #[test]
    fn shown_names() {
        assert_eq!(shown_name("af_heart"), "Heart ♀");
        assert_eq!(shown_name("bm_george"), "George ♂");
        assert_eq!(shown_name("jf_gongitsune"), "Gongitsune ♀");
        assert_eq!(shown_name("eleni"), "Eleni");
    }

    #[test]
    fn pieces_cut_at_clauses() {
        let said = |t: &str| pieces(t, true).iter().map(|&(a, b, _)| t[a..b].to_string()).collect::<Vec<_>>();
        // A sentence's end and a long enough clause's comma cut; a short one doesn't.
        assert_eq!(
            said("And God said, Let there be light: and there was light. And God saw the light, that it was good."),
            ["And God said, Let there be light:", " and there was light.", " And God saw the light, that it was good."]
        );
        // Every byte is in exactly one piece, and the last has no pause after it.
        let t = "Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν θεόν· καὶ θεὸς ἦν ὁ λόγος.";
        let p = pieces(t, true);
        assert_eq!(p.first().unwrap().0, 0);
        assert_eq!(p.last().unwrap().1, t.len());
        assert!(p.windows(2).all(|w| w[0].1 == w[1].0));
        assert_eq!(p.last().unwrap().2, 0.0);
        // A short verse is one piece, and so is a tail too short to stand alone.
        assert_eq!(said("Jesus wept."), ["Jesus wept."]);
        assert_eq!(said("He said: Go."), ["He said: Go."]);
        assert_eq!(said("... and the rest of it follows here."), ["... and the rest of it follows here."]);
        // Made ahead: only at sentences.
        let t = "And God said, Let there be light: and there was light. And God saw the light.";
        let s: Vec<_> = pieces(t, false).iter().map(|&(a, b, _)| &t[a..b]).collect();
        assert_eq!(s, ["And God said, Let there be light: and there was light.", " And God saw the light."]);
    }
    use std::io::{BufRead, BufReader, Write};
    use std::net::TcpListener;

    fn scratch(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("tes-neural-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    fn sha(bytes: &[u8]) -> String {
        use sha2::{Digest, Sha256};
        Sha256::digest(bytes).iter().map(|b| format!("{b:02x}")).collect()
    }

    fn leak(s: String) -> &'static str {
        Box::leak(s.into_boxed_str())
    }

    /// Kokoro's names say their language: the first letter ("ef_dora" is Spanish).
    #[test]
    fn kokoro_voices_have_their_names_language() {
        for (name, lang) in KOKORO {
            let want = match &name[..1] {
                "a" => "en-US",
                "b" => "en-GB",
                "e" => "es",
                "f" => "fr",
                "h" => "hi",
                "i" => "it",
                "j" => "ja",
                "p" => "pt-BR",
                "z" => "zh-CN",
                _ => "",
            };
            assert_eq!(*lang, want, "{name}");
        }
    }

    #[test]
    fn every_part_is_pinned_to_a_known_source() {
        for m in MODELS {
            assert!(!m.parts.is_empty(), "{} has no files", m.id);
            for p in m.parts {
                assert!(
                    p.sha256.len() == 64 && p.sha256.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase()),
                    "{}: bad sha256",
                    p.url
                );
                assert!(p.size > 0, "{}: no size", p.url);
                // Not sherpa-onnx's releases: files there change under the same name.
                let known = p.url.starts_with("https://github.com/waynetd777/two-edged-sword/releases/download/")
                    || p.url.starts_with("https://huggingface.co/");
                assert!(known, "{}: not a known source", p.url);
                if let Some(rest) = p.url.strip_prefix("https://huggingface.co/") {
                    // owner/repo/resolve/<40-hex commit>/path: a fixed revision, never a branch
                    let rev = rest.split('/').nth(3).unwrap_or("");
                    assert!(
                        rest.split('/').nth(2) == Some("resolve") && rev.len() == 40 && rev.bytes().all(|b| b.is_ascii_hexdigit()),
                        "{}: not pinned to a commit",
                        p.url
                    );
                }
                assert!(!p.dest.starts_with('/') && !p.dest.split('/').any(|c| c == ".." || c == "."), "{}: dest {}", p.url, p.dest);
            }
            let archive = m.parts.iter().any(|p| p.dest.is_empty());
            assert!(archive || m.parts.iter().any(|p| p.dest == m.model_file), "{}: no part provides {}", m.id, m.model_file);
        }
    }

    #[test]
    fn sha256_of_a_file() {
        let d = scratch("sha");
        let f = d.join("x");
        fs::write(&f, b"abc").unwrap();
        assert_eq!(sha256_file(&f).unwrap(), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
        let _ = fs::remove_dir_all(&d);
    }

    fn tar_bz2(entries: &[(&str, &[u8])]) -> Vec<u8> {
        let mut b = tar::Builder::new(Vec::new());
        for (name, data) in entries {
            let mut h = tar::Header::new_gnu();
            // Written raw, so a test can make the "../" entries tar::Builder itself refuses.
            let field = &mut h.as_old_mut().name;
            field[..name.len()].copy_from_slice(name.as_bytes());
            h.set_size(data.len() as u64);
            h.set_mode(0o644);
            h.set_entry_type(tar::EntryType::Regular);
            h.set_cksum();
            b.append(&h, *data).unwrap();
        }
        let tar = b.into_inner().unwrap();
        let mut bz = bzip2::write::BzEncoder::new(Vec::new(), bzip2::Compression::fast());
        bz.write_all(&tar).unwrap();
        bz.finish().unwrap()
    }

    #[test]
    fn an_archive_unpacks_without_its_top_folder() {
        let d = scratch("unpack");
        let data = tar_bz2(&[("model-v1/model.onnx", b"m"), ("model-v1/espeak/en", b"e")]);
        unpack(bzip2::read::BzDecoder::new(&data[..]), &d).unwrap();
        assert_eq!(fs::read(d.join("model.onnx")).unwrap(), b"m");
        assert_eq!(fs::read(d.join("espeak/en")).unwrap(), b"e");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn an_archive_reaching_outside_its_folder_is_refused() {
        let d = scratch("escape");
        let inside = d.join("in");
        fs::create_dir_all(&inside).unwrap();
        let data = tar_bz2(&[("top/../../evil", b"x")]);
        assert!(unpack(bzip2::read::BzDecoder::new(&data[..]), &inside).is_err());
        assert!(!d.join("evil").exists());
        let _ = fs::remove_dir_all(&d);
    }

    /// A one-file HTTP server: serves `body`, honours Range, and drops the first connection
    /// halfway through, as a flaky network would. Returns its URL.
    fn serve(body: Vec<u8>, drop_first: bool) -> String {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/f", l.local_addr().unwrap());
        std::thread::spawn(move || {
            for (n, conn) in l.incoming().enumerate() {
                let mut s = conn.unwrap();
                let mut from = 0usize;
                let mut r = BufReader::new(s.try_clone().unwrap());
                loop {
                    let mut line = String::new();
                    if r.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                        break;
                    }
                    if let Some(v) = line.to_ascii_lowercase().strip_prefix("range: bytes=") {
                        from = v.trim().trim_end_matches('-').parse().unwrap_or(0);
                    }
                }
                let rest = &body[from..];
                let head = if from > 0 {
                    format!(
                        "HTTP/1.1 206 Partial Content\r\nContent-Length: {}\r\nContent-Range: bytes {}-{}/{}\r\nConnection: close\r\n\r\n",
                        rest.len(),
                        from,
                        body.len() - 1,
                        body.len()
                    )
                } else {
                    format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", rest.len())
                };
                let _ = s.write_all(head.as_bytes());
                let send = if drop_first && n == 0 { &rest[..rest.len() / 2] } else { rest };
                let _ = s.write_all(send);
            }
        });
        url
    }

    #[test]
    fn a_dropped_download_resumes_and_is_checked() {
        let d = scratch("resume");
        let body: Vec<u8> = (0..300_000u32).map(|i| (i % 251) as u8).collect();
        let part = Part { url: leak(serve(body.clone(), true)), sha256: leak(sha(&body)), size: body.len() as u64, dest: "a/b.onnx" };
        let tmp = d.join("b.part");
        let agent = ureq::AgentBuilder::new().timeout_read(Duration::from_secs(5)).build();
        download(&agent, &part, &tmp, &|_, _, _| {}).unwrap();
        assert_eq!(fs::read(&tmp).unwrap(), body);
        let stage = d.join("stage");
        install(&part, &tmp, &stage).unwrap();
        assert_eq!(fs::read(stage.join("a/b.onnx")).unwrap(), body);
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_download_that_does_not_match_its_checksum_is_deleted() {
        let d = scratch("mismatch");
        let body = b"not the model".to_vec();
        let part = Part { url: leak(serve(body.clone(), false)), sha256: leak(sha(b"the model")), size: body.len() as u64, dest: "m.onnx" };
        let tmp = d.join("m.part");
        let agent = ureq::AgentBuilder::new().timeout_read(Duration::from_secs(5)).build();
        assert!(download(&agent, &part, &tmp, &|_, _, _| {}).is_err());
        assert!(!tmp.exists(), "a file that failed its check must not stay on disk");
        let _ = fs::remove_dir_all(&d);
    }
}
