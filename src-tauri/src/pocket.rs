// Copyright © 2026 Wayne Davies. Free software under the GNU General Public License, version 3 or later.
// SPDX-License-Identifier: GPL-3.0-or-later. See LICENSE in the project root.

//! Pocket TTS Greek: eight natural Greek voices that run on the computer's own chip.
//!
//! The model is Kyutai's Pocket TTS (MIT code) fine-tuned to Greek by myned-ai (weights
//! CC-BY-4.0), exported to ONNX by MaTsaou; the eight voice states are made with Kyutai's
//! own code. A flow language model reads the text once after a voice's key/value cache and
//! then one latent frame per step (twelve and a half a second); each frame is a noise sample
//! pushed through a small one-step flow head, and the Mimi decoder turns the latents into
//! audio. A voice is just a pre-filled cache, so switching voices costs nothing.
//!
//! The generation loop follows pocket-tts's main.py as re-expressed by the ONNX pack's
//! manifest, and was verified against the Python harness at temperature 0 before this port.
//!
//! The text front end is the model's own SentencePiece unigram (4000 pieces, byte fallback,
//! identity normalizer, dummy prefix, escaped spaces). Polytonic Greek falls back to bytes
//! constantly, so the encoder has to match SentencePiece exactly; token_test.json checks it.

use ort::environment::Environment;
use ort::session::{Session, SessionOutputs};
use ort::value::{Tensor, Value};
use rand::Rng;
use rand_distr::StandardNormal;
use std::collections::HashMap;
use std::fs;
use std::path::Path;

const LAYERS: usize = 6;
const KV: usize = 2 * 16 * 64; // one cached position: K and V, 16 heads of 64
const LDIM: usize = 32;
const FRAME_SAMPLES: usize = 1920; // 24 kHz at 12.5 frames a second
pub const SAMPLE_RATE: u32 = 24000;
const EOS_THRESHOLD: f32 = -4.0;
const MIN_FRAMES: usize = 6;
const MAX_TOKENS: usize = 50;
pub const TEMP: f32 = 0.3; // the Greek model's own default
const GEN_TOKENS_PER_SEC: f32 = 3.0;
const GEN_PAD_SEC: f32 = 2.0;
const FRAME_RATE: f32 = 12.5;

const PAST: [&str; LAYERS] = ["past_0", "past_1", "past_2", "past_3", "past_4", "past_5"];
const PRESENT: [&str; LAYERS] = ["present_0", "present_1", "present_2", "present_3", "present_4", "present_5"];

fn env() -> Option<&'static Environment> {
    // Shared with blue.rs: `ort` initializes once per process, and a second init only fails.
    crate::blue::env()
}

// ---- the SentencePiece unigram, enough of it to encode ------------------------------

const UN: &[u8] = b"\xe2\x96\x81"; // ▁, the space piece

struct Sp {
    text: Vec<Vec<u8>>,
    score: Vec<f32>,
    kind: Vec<u8>,
    index: Vec<Vec<usize>>, // first byte -> pieces starting with it (normal kinds only)
    byte: Vec<usize>,       // byte -> its <0xNN> piece, usize::MAX when there is none
}

fn read_varint(b: &[u8], i: &mut usize) -> u64 {
    let mut v = 0u64;
    let mut sh = 0;
    loop {
        let c = b[*i];
        *i += 1;
        v |= ((c & 0x7f) as u64) << sh;
        if c & 0x80 == 0 {
            return v;
        }
        sh += 7;
    }
}

impl Sp {
    /// Load a SentencePiece model file: its pieces, scores and types (proto: field 1 is a
    /// piece; inside it field 1 the text, field 2 the score, field 3 the type).
    fn load(path: &Path) -> Result<Sp, String> {
        let data = fs::read(path).map_err(|e| e.to_string())?;
        let (mut text, mut score, mut kind) = (Vec::new(), Vec::new(), Vec::new());
        let mut i = 0;
        while i < data.len() {
            let key = read_varint(&data, &mut i);
            match key & 7 {
                0 => {
                    read_varint(&data, &mut i);
                }
                2 => {
                    let len = read_varint(&data, &mut i) as usize;
                    let (start, end) = (i, i + len);
                    if key >> 3 == 1 {
                        let (mut t, mut s, mut k) = (Vec::new(), 0f32, 1u8);
                        let mut j = start;
                        while j < end {
                            let k2 = read_varint(&data, &mut j);
                            match k2 & 7 {
                                0 => {
                                    let v = read_varint(&data, &mut j);
                                    if k2 >> 3 == 3 {
                                        k = v as u8;
                                    }
                                }
                                2 => {
                                    let l = read_varint(&data, &mut j) as usize;
                                    if k2 >> 3 == 1 {
                                        t = data[j..j + l].to_vec();
                                    }
                                    j += l;
                                }
                                5 => {
                                    if k2 >> 3 == 2 {
                                        s = f32::from_le_bytes(data[j..j + 4].try_into().unwrap());
                                    }
                                    j += 4;
                                }
                                _ => return Err("tokenizer: bad wire type".into()),
                            }
                        }
                        text.push(t);
                        score.push(s);
                        kind.push(k);
                    }
                    i = end;
                }
                5 => i += 4,
                1 => i += 8,
                _ => return Err("tokenizer: bad wire type".into()),
            }
        }
        if text.len() < 1000 {
            return Err("tokenizer: no pieces".into());
        }
        // SentencePiece's own types: 1 normal, 2 unknown, 3 control, 4 user, 5 unused, 6 byte.
        // Only normal and user pieces take part in the search; byte pieces are the fallback.
        let mut index = vec![Vec::new(); 256];
        for (n, t) in text.iter().enumerate() {
            if matches!(kind[n], 1 | 4) && !t.is_empty() {
                index[t[0] as usize].push(n);
            }
        }
        let mut byte = vec![usize::MAX; 256];
        for (n, t) in text.iter().enumerate() {
            if kind[n] == 6 {
                let s = String::from_utf8_lossy(t);
                if let Some(hex) = s.strip_prefix("<0x").and_then(|h| h.strip_suffix('>')) {
                    if let Ok(b) = u8::from_str_radix(hex, 16) {
                        byte[b as usize] = n;
                    }
                }
            }
        }
        Ok(Sp { text, score, kind, index, byte })
    }

    /// Encode one piece of text the way SentencePiece's encode() does: the dummy prefix,
    /// spaces as ▁, then the best segmentation by score, with bytes for what no piece covers.
    fn encode(&self, text: &str) -> Vec<i64> {
        let mut s: Vec<u8> = Vec::with_capacity(text.len() + 8);
        s.extend_from_slice(UN);
        for c in text.chars() {
            if c == ' ' {
                s.extend_from_slice(UN);
            } else {
                let mut b = [0u8; 4];
                s.extend_from_slice(c.encode_utf8(&mut b).as_bytes());
            }
        }
        let n = s.len();
        let mut best = vec![f32::NEG_INFINITY; n + 1];
        let mut pick = vec![usize::MAX; n + 1];
        best[0] = 0.0;
        for i in 0..n {
            if !best[i].is_finite() {
                continue;
            }
            let mut matched = false;
            for &p in &self.index[s[i] as usize] {
                let t = &self.text[p];
                let end = i + t.len();
                if end <= n && &s[i..end] == t {
                    matched = true;
                    let sc = best[i] + self.score[p];
                    if sc > best[end] {
                        best[end] = sc;
                        pick[end] = p;
                    }
                }
            }
            if !matched {
                let bid = self.byte[s[i] as usize];
                if bid != usize::MAX {
                    let sc = best[i] + self.score[bid];
                    if sc > best[i + 1] {
                        best[i + 1] = sc;
                        pick[i + 1] = bid;
                    }
                }
            }
        }
        if !best[n].is_finite() {
            return Vec::new();
        }
        let mut ids = Vec::new();
        let mut pos = n;
        while pos > 0 {
            let p = pick[pos];
            if p == usize::MAX {
                return Vec::new();
            }
            ids.push(p as i64);
            // a byte piece is written "<0xNN>" but stands for the one byte NN
            pos -= if self.kind[p] == 6 { 1 } else { self.text[p].len() };
        }
        ids.reverse();
        ids
    }
}

// ---- safetensors ---------------------------------------------------------------------

/// One tensor in a safetensors file: (shape, little-endian bytes, dtype).
type Safetensor = (Vec<usize>, Vec<u8>, String);

/// Read a safetensors file: name -> tensor.
fn safetensors(bytes: &[u8]) -> Result<HashMap<String, Safetensor>, String> {
    let hlen = u64::from_le_bytes(bytes[0..8].try_into().unwrap()) as usize;
    let head: serde_json::Value = serde_json::from_slice(&bytes[8..8 + hlen]).map_err(|e| e.to_string())?;
    let mut out = HashMap::new();
    let base = 8 + hlen;
    for (k, v) in head.as_object().ok_or("safetensors: no header")? {
        if k == "__metadata__" {
            continue;
        }
        let off = v["data_offsets"].as_array().ok_or("safetensors: no offsets")?;
        let (s, e) = (off[0].as_u64().ok_or("safetensors: bad offset")?, off[1].as_u64().ok_or("safetensors: bad offset")?);
        let shape = v["shape"].as_array().map(|a| a.iter().filter_map(|x| x.as_u64()).map(|x| x as usize).collect()).unwrap_or_default();
        out.insert(k.clone(), (shape, bytes[base + s as usize..base + e as usize].to_vec(), v["dtype"].as_str().unwrap_or("").to_string()));
    }
    Ok(out)
}

// ---- the engine ----------------------------------------------------------------------

struct Voice {
    cache: Vec<Vec<f32>>, // per layer: [2·16·64 · offset]
    offset: usize,
}

pub struct Pocket {
    tc: Session,
    li: Session,
    lm: Session,
    fnet: Session,
    mimi: Session,
    sp: Sp,
    voices: HashMap<String, Voice>,
}

fn t_f32(shape: Vec<i64>, v: Vec<f32>) -> Value {
    Tensor::from_array((shape, v)).map(Value::from).expect("tensor")
}

fn t_i64(shape: Vec<i64>, v: Vec<i64>) -> Value {
    Tensor::from_array((shape, v)).map(Value::from).expect("tensor")
}

fn getf(outs: &SessionOutputs, name: &str) -> Option<Vec<f32>> {
    let (_shape, data) = outs[name].try_extract_tensor::<f32>().ok()?;
    Some(data.to_vec())
}

impl Pocket {
    /// Load a bundle directory: the five graphs, the tokenizer and every *.state.safetensors.
    pub fn load(dir: &Path) -> Result<Pocket, String> {
        let open = |n: &str| -> Result<Session, String> {
            let e = env().ok_or("onnxruntime would not start")?;
            let mut b = Session::builder(e).map_err(|e| e.to_string())?;
            b.commit_from_file(dir.join(n)).map_err(|e| format!("{n}: {e}"))
        };
        let mut voices = HashMap::new();
        for e in fs::read_dir(dir).map_err(|e| e.to_string())? {
            let p = e.map_err(|e| e.to_string())?.path();
            let name = match p.file_name().and_then(|n| n.to_str()) {
                Some(n) if n.ends_with(".state.safetensors") => n.trim_end_matches(".state.safetensors").to_string(),
                _ => continue,
            };
            let t = safetensors(&fs::read(&p).map_err(|e| e.to_string())?)?;
            let mut cache = Vec::new();
            let mut offset = 0;
            for l in 0..LAYERS {
                let (_, b, _) = t.get(&format!("transformer.layers.{l}.self_attn/cache")).ok_or("voice: no cache")?;
                let (_, o, _) = t.get(&format!("transformer.layers.{l}.self_attn/offset")).ok_or("voice: no offset")?;
                offset = i64::from_le_bytes(o[0..8].try_into().unwrap()) as usize;
                let mut v = vec![0f32; b.len() / 4];
                for (d, s) in v.iter_mut().zip(b.as_chunks::<4>().0) {
                    *d = f32::from_le_bytes(*s);
                }
                cache.push(v);
            }
            voices.insert(name, Voice { cache, offset });
        }
        if voices.is_empty() {
            return Err("no voices".into());
        }
        Ok(Pocket {
            tc: open("text_conditioner.onnx")?,
            li: open("latent_input.onnx")?,
            lm: open("flow_lm_main.onnx")?,
            fnet: open("flow_net.onnx")?,
            mimi: open("mimi_decoder.onnx")?,
            sp: Sp::load(&dir.join("tokenizer.model"))?,
            voices,
        })
    }

    pub fn voice_names(&self) -> Vec<String> {
        let mut v: Vec<String> = self.voices.keys().cloned().collect();
        v.sort();
        v
    }

    pub fn tokens(&self, text: &str) -> Vec<i64> {
        self.sp.encode(text)
    }

    /// Speak `text` in `voice`: mono 24 kHz samples. temp 0 is deterministic.
    pub fn speak(&mut self, voice: &str, text: &str, temp: f32) -> Option<Vec<f32>> {
        let base = self.voices.get(voice)?;
        let base_past: Vec<Vec<f32>> = base.cache.iter().map(|c| c[..base.offset * KV].to_vec()).collect();
        let mut out = Vec::new();
        let mut rng = rand::rng();
        for chunk in chunk_text(&self.sp, text) {
            let tokens = self.sp.encode(&chunk);
            if tokens.is_empty() {
                continue;
            }
            let n = tokens.len();
            let emb = {
                let outs = self.tc.run(vec![("tokens", t_i64(vec![1, n as i64], tokens))]).ok()?;
                getf(&outs, "embeddings")?
            };
            let (_, _, mut past) = self.lm_run(t_f32(vec![1, n as i64, 1024], emb), base_past.clone())?;

            let max_gen = ((n as f32 / GEN_TOKENS_PER_SEC + GEN_PAD_SEC) * FRAME_RATE).ceil() as usize;
            // prepare_text_prompt: 3 frames after EOS for <= 4 words, else 1; the stream adds 2.
            let fae = if chunk.split_whitespace().count() <= 4 { 3 } else { 1 } + 2;
            let mut latent: Option<Vec<f32>> = None;
            let mut latents: Vec<f32> = Vec::new();
            let mut eos_step: Option<usize> = None;
            for step in 0..max_gen {
                let x = match &latent {
                    Some(l) => t_f32(vec![1, 1, LDIM as i64], l.clone()),
                    None => t_f32(vec![1, 1, LDIM as i64], vec![f32::NAN; LDIM]),
                };
                let xin = {
                    let outs = self.li.run(vec![("latent", x)]).ok()?;
                    getf(&outs, "x")?
                };
                let (cond, eos, pres) = self.lm_run(t_f32(vec![1, 1, 1024], xin), past)?;
                past = pres;
                let noise: Vec<f32> = if temp <= 0.0 {
                    vec![0.0; LDIM]
                } else {
                    (0..LDIM).map(|_| rng.sample::<f32, _>(StandardNormal) * temp.sqrt()).collect()
                };
                let outs = self
                    .fnet
                    .run(vec![
                        ("cond", t_f32(vec![1, 1024], cond)),
                        ("s", t_f32(vec![1, 1], vec![0.0])),
                        ("t", t_f32(vec![1, 1], vec![1.0])),
                        ("x", t_f32(vec![1, LDIM as i64], noise.clone())),
                    ])
                    .ok()?;
                let vel = getf(&outs, "velocity")?;
                let l: Vec<f32> = noise.iter().zip(&vel).map(|(a, b)| a + b).collect();
                if eos > EOS_THRESHOLD && eos_step.is_none() && step >= MIN_FRAMES {
                    eos_step = Some(step);
                }
                if let Some(e) = eos_step {
                    if step >= e + fae {
                        break;
                    }
                }
                latents.extend_from_slice(&l);
                latent = Some(l);
            }
            if latents.is_empty() {
                continue;
            }
            let frames = latents.len() / LDIM;
            // Mimi starts from a fresh zero state for every chunk; all frames go in one call.
            let mut feeds: Vec<(&str, Value)> =
                vec![("latent", t_f32(vec![1, frames as i64, LDIM as i64], latents)), ("pos", t_i64(vec![], vec![0]))];
            let conv: [(&str, [i64; 3]); 9] = [
                ("state_0", [1, 512, 16]),
                ("state_1", [1, 512, 6]),
                ("state_2", [1, 256, 6]),
                ("state_3", [1, 256, 2]),
                ("state_4", [1, 128, 5]),
                ("state_5", [1, 128, 2]),
                ("state_6", [1, 64, 4]),
                ("state_7", [1, 64, 2]),
                ("state_8", [1, 64, 2]),
            ];
            for (name, d) in conv {
                feeds.push((name, t_f32(d.to_vec(), vec![0.0; (d[0] * d[1] * d[2]) as usize])));
            }
            feeds.push(("state_9", t_f32(vec![2, 1, 0, 8, 64], vec![])));
            feeds.push(("state_10", t_f32(vec![2, 1, 0, 8, 64], vec![])));
            let outs = self.mimi.run(feeds).ok()?;
            let audio = getf(&outs, "audio")?;
            debug_assert_eq!(audio.len(), frames * FRAME_SAMPLES);
            out.extend(audio);
        }
        Some(out)
    }

    fn lm_run(&mut self, x: Value, past: Vec<Vec<f32>>) -> Option<(Vec<f32>, f32, Vec<Vec<f32>>)> {
        let mut feeds: Vec<(&str, Value)> = Vec::with_capacity(1 + LAYERS);
        feeds.push(("x", x));
        for (l, p) in past.into_iter().enumerate() {
            let n = p.len() / KV;
            feeds.push((PAST[l], t_f32(vec![2, 1, n as i64, 16, 64], p)));
        }
        let outs = self.lm.run(feeds).ok()?;
        let cond = getf(&outs, "cond")?;
        let eos = getf(&outs, "eos_logit")?[0];
        let mut pres = Vec::with_capacity(LAYERS);
        for p in PRESENT {
            pres.push(getf(&outs, p)?);
        }
        Some((cond, eos, pres))
    }
}

// ---- text front end -------------------------------------------------------------------

fn toks(sp: &Sp, s: &str) -> usize {
    sp.encode(s).len()
}

/// The pack's rules, from greek.yaml: capitalise the first letter, add no punctuation
/// (Greek ';' is the question mark and must survive); split sentences on . ! ?, sub-split
/// oversized ones on , ; :, hard-split at spaces if still oversized, and group the pieces
/// to at most 50 tokens.
fn chunk_text(sp: &Sp, text: &str) -> Vec<String> {
    let mut t = text.split_whitespace().collect::<Vec<_>>().join(" ");
    if let Some(c) = t.chars().next() {
        t = c.to_uppercase().collect::<String>() + &t[c.len_utf8()..];
    }
    let mut segments = Vec::new();
    for p in split_on(&t, ".!?") {
        if toks(sp, &p) > MAX_TOKENS {
            for s in split_on(&p, ",;:") {
                if toks(sp, &s) > MAX_TOKENS {
                    segments.extend(hard_split(sp, &s));
                } else {
                    segments.push(s);
                }
            }
        } else {
            segments.push(p);
        }
    }
    let mut chunks = Vec::new();
    let mut cur = String::new();
    let mut n = 0;
    for p in segments {
        let k = toks(sp, &p);
        if !cur.is_empty() && n + k > MAX_TOKENS {
            chunks.push(std::mem::take(&mut cur).trim().to_string());
            cur = p;
            n = k;
        } else {
            if !cur.is_empty() {
                cur.push(' ');
            }
            cur.push_str(&p);
            n += k;
        }
    }
    if !cur.trim().is_empty() {
        chunks.push(cur.trim().to_string());
    }
    chunks
}

fn split_on(text: &str, chars: &str) -> Vec<String> {
    let mut parts = Vec::new();
    let mut buf = String::new();
    for ch in text.chars() {
        buf.push(ch);
        if chars.contains(ch) {
            parts.push(std::mem::take(&mut buf));
        }
    }
    if !buf.trim().is_empty() {
        parts.push(buf);
    }
    parts
}

fn hard_split(sp: &Sp, part: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    for w in part.split_whitespace() {
        let joined = if cur.is_empty() { w.to_string() } else { format!("{cur} {w}") };
        if !cur.is_empty() && toks(sp, &joined) > MAX_TOKENS {
            out.push(std::mem::take(&mut cur));
            cur = w.to_string();
        } else {
            cur = joined;
        }
    }
    if !cur.is_empty() {
        out.push(cur);
    }
    out
}
