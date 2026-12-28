// node scripts/make-voice.mjs eNN     (env VOICE=af_heart, SPEED=1.06, GAP=0.2)
// Kokoro reads each line -> public/voice/eNN.wav + src/timing/eNN.json.
// Word times are REAL: this Kokoro build returns the length of every phoneme it spoke.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { KokoroTTS } from "kokoro-js";
import { env, Tensor } from "@huggingface/transformers";
import { episode, parseLine, writeWav, die, p, VOICE_WAV, TIMING } from "./lib.mjs";
import { align, bare, isPunct, phon } from "./voice-lib.mjs";

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX-timestamped", RATE = 24000, UNIT = 600; // 1 duration unit = 600 samples
const ep = episode(process.argv[2]);
const VOICE = process.env.VOICE || "af_heart", SPEED = Number(process.env.SPEED || 1.06), GAP = Number(process.env.GAP || 0.2);
const LEAD = 0.08, TAIL = 0.12;
const voices = readdirSync(p("node_modules/kokoro-js/voices")).map((f) => f.replace(".bin", "")).filter((v) => /^[ab]/.test(v));
if (!voices.includes(VOICE)) die(`unknown voice "${VOICE}". English voices: ${voices.join(", ")}`);
if (!(SPEED >= 0.7 && SPEED <= 1.5)) die("SPEED must be between 0.7 and 1.5");
if (!(GAP >= 0 && GAP <= 2)) die("GAP must be between 0 and 2 seconds");
const lines = ep.lines.map((l, i) => parseLine(l, `${ep.id} line ${i}`));

env.cacheDir = p(".cache/models");
console.log(`${ep.id}: loading Kokoro (the first time downloads about 310 MB)...`);
const tts = await KokoroTTS.from_pretrained(MODEL, { dtype: "fp32", device: "cpu" });
const styles = new Float32Array(new Uint8Array(readFileSync(p("node_modules/kokoro-js/voices", VOICE + ".bin"))).buffer);
const vocab = tts.tokenizer.model.vocab;
const lang = VOICE[0] === "a" ? "en-us" : "en";

// kokoro-js turns text into tokens inside generate(); catch the tokens there and keep the durations it would drop.
tts.generate_from_ids = async (ids) => {
  const n = ids.dims.at(-1), at = 256 * Math.min(Math.max(n - 2, 0), 509);
  const r = await tts.model({ input_ids: ids, style: new Tensor("float32", styles.slice(at, at + 256), [1, 256]), speed: new Tensor("float32", [SPEED], [1]) });
  if (!r.durations) throw new Error("the voice model returned no durations");
  // the model reports fractional durations but renders each one rounded, at least 1 unit
  return { ids: [...ids.data].map(Number), wave: r.waveform.data, dur: [...r.durations.data].map((d) => Math.max(1, Math.round(Number(d)))) };
};

async function speak(units, i) {
  const text = units.map((u) => u.say).join(" ");
  const { ids, wave, dur } = await tts.generate(text, { voice: VOICE });
  if (ids.length !== dur.length) die(`line ${i}: ${ids.length} tokens but ${dur.length} durations`);
  if (ids.length >= 510) die(`line ${i} is too long for one breath, split it`);
  // tokens -> phoneme groups with start/end samples
  const groups = []; let cur = null, pos = 0;
  ids.forEach((id, k) => {
    const c = k === 0 || k === ids.length - 1 ? " " : vocab[id] ?? " ", s = pos, e = (pos += dur[k] * UNIT);
    if (/\s/.test(c)) cur = null;
    else if (!isPunct(c)) { if (!cur) groups.push((cur = { ph: "", t: [] })); cur.ph += c; cur.t.push([s, e]); }
  });
  if (Math.abs(pos - wave.length) > UNIT * 4) die(`line ${i}: durations (${pos}) do not add up to the audio (${wave.length})`);
  // spoken words (a [G P S|GPS] unit has several)
  const spoken = units.flatMap((u, n) => u.say.split(/[\s—–]+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).map((w) => ({ w, n })));
  const wph = []; for (const x of spoken) wph.push((await phon(x.w, lang)) || "x");
  const map = align(wph, groups.map((g) => g.ph));
  if (!map) die(`line ${i}: could not match words to sounds: "${text}"`);
  for (const m of map) {
    const ts = groups.slice(...m.groups).flatMap((g) => g.t), ws = spoken.slice(...m.words), len = wph.slice(...m.words).map((x) => bare(x).length);
    const total = len.reduce((a, b) => a + b, 0); let done = 0;
    ws.forEach((w, k) => { // several words in one group: split its phonemes by length
      const a = Math.min(ts.length - 1, Math.round((done / total) * ts.length)); done += len[k];
      const b = Math.max(a, Math.round((done / total) * ts.length) - 1);
      w.s = ts[a][0]; w.e = ts[b][1];
    });
  }
  // trim silence around the line
  const loud = 0.012; let a = 0, b = wave.length - 1;
  while (a < b && Math.abs(wave[a]) < loud) a++;
  while (b > a && Math.abs(wave[b]) < loud) b--;
  if (b - a < RATE * 0.1) die(`line ${i} came out silent: "${text}"`);
  a = Math.max(0, a - RATE * 0.02); b = Math.min(wave.length, b + RATE * 0.05);
  const audio = Float32Array.from(wave.subarray(Math.round(a), Math.round(b)));
  const f = RATE * 0.008; for (let k = 0; k < f; k++) { audio[k] *= k / f; audio[audio.length - 1 - k] *= k / f; }
  const T = (s) => Math.min(audio.length, Math.max(0, s - Math.round(a))) / RATE;
  return { audio, spoken: spoken.map((w) => ({ ...w, s: T(w.s), e: T(w.e) })) };
}

const r3 = (x) => Math.round(x * 1000) / 1000;
const parts = []; let t = LEAD; const out = [];
for (let i = 0; i < lines.length; i++) {
  const { audio, spoken } = await speak(lines[i], i), len = audio.length / RATE, off = t;
  const words = lines[i].map((u, n) => {
    const sp = spoken.filter((x) => x.n === n), w = { w: u.show, s: r3(off + sp[0].s), e: r3(off + sp.at(-1).e) };
    if (u.marked) { w.say = u.say; w.parts = sp.map((x) => ({ w: x.w, s: r3(off + x.s), e: r3(off + x.e) })); }
    return w;
  });
  out.push({ s: r3(off), e: r3(off + len), words });
  parts.push({ at: Math.round(off * RATE), audio });
  console.log(`  ${String(i).padStart(2)}  ${off.toFixed(2)}-${(off + len).toFixed(2)}s  ${lines[i].map((u) => u.show).join(" ")}`);
  t = off + len + (i < lines.length - 1 ? GAP : TAIL);
}
const mix = new Float32Array(Math.ceil(t * RATE));
for (const x of parts) mix.set(x.audio, x.at);
let peak = 0; for (const v of mix) peak = Math.max(peak, Math.abs(v));
for (let k = 0; k < mix.length; k++) mix[k] *= 0.85 / peak;
writeWav(VOICE_WAV(ep.id), [mix], RATE);
mkdirSync(p("src/timing"), { recursive: true });
writeFileSync(TIMING(ep.id), JSON.stringify({ id: ep.id, voice: VOICE, speed: SPEED, source: "model durations", script: ep.lines, duration: r3(t), lines: out }, null, 1));
console.log(`${ep.id}: ${t.toFixed(1)} s -> public/voice/${ep.id}.wav, src/timing/${ep.id}.json (real word times). Next: node scripts/make-audio.mjs ${ep.id}`);
