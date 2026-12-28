// node scripts/make-audio.mjs [eNN]    (no id = every episode that has timing)
// Original music + sound effects made from maths, ducked under the voice -> public/audio/eNN.wav (the final mix).
import { readdirSync, statSync } from "node:fs";
import { readJSON, readWav, writeWav, die, p, existsSync, VOICE_WAV, MIX_WAV, TIMING } from "./lib.mjs";

// ───────────── ONE ENTRY PER EPISODE. Give every episode a new seed. ─────────────
// seed   any whole number not used before: changes melody, rhythm and sounds
// mood   "curious" | "bright" | "tense" | "dreamy"
// bpm    84-128 (nudged a little so the music ends exactly on a bar and the video loops)
// key    semitones up or down from C (-5..6)
// twist  line number of the twist: the beat drops out just before it and comes back bigger
// music  loudness of the music, 1 = normal
// sfx    [line, "word", "sound", volume?] plays exactly when that word is spoken ("" = start of the line)
//        sounds: whoosh pop tick beep thud ding buzz riser coin zap error click
// Example:
//   e07: { seed: 7031, mood: "curious", bpm: 104, key: 2, twist: 9, sfx: [[0, "stripes", "pop"], [2, "Beep", "beep"]] },
const MOODS = {
  e01: { seed: 1847, mood: "curious", bpm: 106, key: 2, twist: 9, sfx: [[0, "cheaper", "pop"], [2, "Beep", "beep"], [4, "bounce", "zap", 0.6], [6, "numbers", "tick"], [8, "asks", "click"], [9, "isn't", "error", 0.8], [11, "Clunk", "thud"], [12, "include", "ding", 0.7], [13, "ten", "buzz", 0.7]] },
};
// ─────────────────────────────────────────────────────────────────────────────────

const SR = 48000, TAU = Math.PI * 2, TARGET_LUFS = -14, CEILING = 0.84;
const PRESETS = {
  curious: { scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 3, 5, 4], swing: 0.12, bright: 1 },
  bright: { scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 4, 5, 3], swing: 0.06, bright: 1.25 },
  tense: { scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 3, 4], swing: 0, bright: 0.8 },
  dreamy: { scale: [0, 2, 4, 6, 7, 9, 11], chords: [0, 1, 5, 4], swing: 0.1, bright: 0.65 },
};
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

function track(n) { return [new Float32Array(n), new Float32Array(n)]; }
// add a generated note: f(time, i) -> sample
function add(tr, at, len, pan, f) {
  const a = Math.max(0, Math.round(at * SR)), n = Math.min(tr[0].length - a, Math.round(len * SR));
  const l = Math.cos(((pan + 1) * Math.PI) / 4) * 1.2, r = Math.sin(((pan + 1) * Math.PI) / 4) * 1.2;
  for (let i = 0; i < n; i++) { const v = f(i / SR, i) * Math.min(1, (n - i) / 200); tr[0][a + i] += v * l; tr[1][a + i] += v * r; }
}
const pluck = (f, b) => (t) => { const e = Math.exp(-t * 7), m = Math.exp(-t * 16) * 2.2 * b; return e * Math.sin(TAU * f * t + m * Math.sin(TAU * f * 2 * t)) * Math.min(1, t * 400); };
const kick = (t) => Math.exp(-t * 11) * Math.sin(TAU * (48 * t + 9 * (1 - Math.exp(-t * 28))));
function noise(R, a) { let y = 0, z = 0; return () => { const x = R() * 2 - 1; y += a * (x - y); z += a * (y - z); return x - z; }; } // high-passed

const SFX = {
  whoosh: (R) => { let y = 0; return [0.38, (t) => { const u = t / 0.38, a = 0.04 + 0.22 * Math.sin(Math.PI * u); y += a * (R() * 2 - 1 - y); return y * Math.sin(Math.PI * u) ** 2 * 1.1; }]; },
  pop: () => [0.14, (t) => Math.sin(TAU * (330 * t + 1700 * t * t)) * Math.exp(-t * 26) * Math.min(1, t * 900) * 0.8],
  tick: () => [0.05, (t) => Math.sin(TAU * 2300 * t) * Math.exp(-t * 110) * 0.55],
  click: (R) => { const h = noise(R, 0.3); return [0.06, (t) => (h() * 0.6 + Math.sin(TAU * 900 * t)) * Math.exp(-t * 90) * 0.55]; },
  beep: () => [0.17, (t) => (Math.sin(TAU * 1760 * t) + 0.25 * Math.sin(TAU * 5280 * t)) * Math.min(1, t * 500, Math.max(0, 0.16 - t) * 200) * 0.36],
  thud: (R) => [0.4, (t) => (Math.sin(TAU * (62 * t + 5 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 11) + (R() * 2 - 1) * Math.exp(-t * 85) * 0.5) * 0.95],
  ding: () => [1.1, (t) => (Math.sin(TAU * 1318 * t) + 0.5 * Math.sin(TAU * 1976 * t) + 0.2 * Math.sin(TAU * 3954 * t)) * Math.exp(-t * 4.6) * Math.min(1, t * 700) * 0.3],
  coin: () => [0.5, (t) => Math.sign(Math.sin(TAU * (t < 0.07 ? 988 : 1319) * t)) * Math.exp(-t * 7) * 0.15],
  buzz: () => [0.32, (t) => Math.tanh(3 * Math.sin(TAU * 118 * t)) * Math.min(1, t * 200, Math.max(0, 0.31 - t) * 60) * 0.26],
  error: () => [0.42, (t) => Math.tanh(2.5 * Math.sin(TAU * (t < 0.18 ? 220 : 155) * t)) * Math.min(1, t * 200, Math.max(0, 0.41 - t) * 40) * 0.26],
  zap: () => [0.24, (t) => Math.sin(TAU * (2400 * t - 4200 * t * t)) * Math.exp(-t * 14) * 0.45],
  riser: (R) => { const h = noise(R, 0.12); return [1.1, (t) => (h() * 0.35 + Math.sin(TAU * (180 * t + 190 * t * t)) * 0.3) * (t / 1.1) ** 2 * Math.min(1, (1.1 - t) * 30)]; },
};

function music(dur, m, twistAt) {
  const P = PRESETS[m.mood || "curious"]; if (!P) die(`unknown mood "${m.mood}". Use: ${Object.keys(PRESETS).join(", ")}`);
  const R = rng(m.seed), n = Math.ceil(dur * SR), tr = track(n);
  const want = 240 / (m.bpm || 104), bars = Math.max(1, Math.round(dur / want)), bar = dur / bars, s16 = bar / 16;
  const root = 48 + (m.key || 0), note = (deg, oct = 0) => root + 12 * (oct + Math.floor(deg / 7)) + P.scale[((deg % 7) + 7) % 7];
  const motif = Array.from({ length: 16 }, (_, i) => (R() < (i % 4 === 0 ? 0.85 : i % 2 ? 0.28 : 0.55) ? Math.floor(R() * 4) * 2 + (R() < 0.2 ? 1 : 0) : null));
  const alt = motif.map((x) => (R() < 0.35 ? (R() < 0.6 ? Math.floor(R() * 4) * 2 : null) : x));
  const bass = Array.from({ length: 8 }, (_, i) => i === 0 || R() < 0.42), hat = noise(R, 0.5), kicks = [0, 8, R() < 0.5 ? 10 : 6];
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar, chord = P.chords[b % P.chords.length], quiet = twistAt != null && t0 + bar > twistAt - bar * 0.8 && t0 < twistAt - 0.1;
    const after = twistAt != null && t0 >= twistAt - 0.1, big = after || (b >= 4 && b % 8 >= 4);
    for (const [k, d] of [0, 2, 4, 6].entries()) { // soft pad
      const f = hz(note(chord + d, k === 0 ? 0 : 0)), det = 1 + (R() - 0.5) * 0.006;
      add(tr, t0, bar * 1.04, (k - 1.5) * 0.4, (t) => { const e = Math.min(1, t * 5, Math.max(0, bar * 1.04 - t) * 5); return e * 0.045 * P.bright ** 0.5 * (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * det * 2 * t) + 0.22 * Math.sin(TAU * f * 3 * t)); });
    }
    for (let i = 0; i < 16; i++) {
      const at = t0 + (i + (i % 2 ? P.swing : 0)) * s16, x = (b % 2 ? alt : motif)[i];
      if (x != null && !(quiet && i > 8)) {
        const f = hz(note(chord + x, 1 + (big && R() < 0.25 ? 1 : 0))), v = 0.15 + R() * 0.05, pan = R() - 0.5;
        add(tr, at, 0.6, pan, (t) => v * pluck(f, P.bright)(t));
        if (at + s16 * 3 < dur) add(tr, at + s16 * 3, 0.5, -pan, (t) => v * 0.3 * pluck(f, P.bright * 0.6)(t)); // echo
      }
      if (quiet) continue;
      if (kicks.includes(i) && (i !== kicks[2] || big)) add(tr, at, 0.35, 0, (t) => kick(t) * 0.5);
      if (i % 8 === 4 && b >= 1) add(tr, at, 0.16, 0.1, (t) => hat() * Math.exp(-t * 30) * 0.16); // clap-ish
      if (b >= 2 && (i % 4 === 2 || (big && i % 2 === 1))) add(tr, at, 0.06, i % 4 ? 0.3 : -0.3, (t) => hat() * Math.exp(-t * 85) * 0.09);
      if (i % 2 === 0 && bass[i / 2]) { const f = hz(note(chord, -1)); add(tr, at, s16 * 2.4, 0, (t) => Math.tanh(1.6 * Math.sin(TAU * f * t)) * Math.exp(-t * 4) * Math.min(1, t * 200) * 0.24); }
    }
  }
  return tr;
}

// Integrated loudness (ITU-R BS.1770, gated), 48 kHz
function lufs(ch) {
  const bq = (x, [b0, b1, b2, a1, a2]) => { const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const k = ch.map((c) => bq(bq(c, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]));
  const w = 0.4 * SR, h = 0.1 * SR, e = [];
  for (let a = 0; a + w <= k[0].length; a += h) { let s = 0; for (const c of k) for (let i = a; i < a + w; i++) s += c[i] * c[i]; e.push(s / w); }
  const L = (x) => -0.691 + 10 * Math.log10(x), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const g = e.filter((x) => L(x) > -70); if (!g.length) return -99;
  const rel = L(mean(g)) - 10; return L(mean(g.filter((x) => L(x) > rel)));
}
// Look-ahead limiter
function limit(ch, ceil) {
  const n = ch[0].length, look = 240, g = new Float32Array(n + look).fill(1);
  for (let i = 0; i < n; i++) { const a = Math.max(Math.abs(ch[0][i]), Math.abs(ch[1][i])); if (a > ceil) g[i] = ceil / a; }
  const m = new Float32Array(n), q = []; // sliding minimum
  for (let i = 0; i < n + look; i++) { while (q.length && g[q.at(-1)] >= g[i]) q.pop(); q.push(i); if (i >= look) { while (q[0] < i - look) q.shift(); m[i - look] = g[q[0]]; } }
  let y = 1; for (let i = 0; i < n; i++) { y = m[i] < y ? y + (m[i] - y) * 0.03 : y + (m[i] - y) * 0.0004; const k = Math.min(y, g[i]); ch[0][i] *= k; ch[1][i] *= k; }
}

function build(ep) {
  const m = MOODS[ep]; if (!m) die(`no MOODS entry for ${ep} in scripts/make-audio.mjs. Add one with a new seed.`);
  if (!Number.isInteger(m.seed)) die(`MOODS.${ep}.seed must be a whole number`);
  const clash = Object.entries(MOODS).find(([k, v]) => k !== ep && v.seed === m.seed); if (clash) die(`${ep} and ${clash[0]} share seed ${m.seed}; use a new one`);
  if (!existsSync(VOICE_WAV(ep))) die(`public/voice/${ep}.wav is missing. Run: node scripts/make-voice.mjs ${ep}`);
  const tm = readJSON(TIMING(ep)), v = readWav(VOICE_WAV(ep)), n = Math.ceil(tm.duration * SR), x = v.ch[0];
  const voice = new Float32Array(n), ratio = v.rate / SR;
  for (let i = 0; i < n; i++) { // cubic resample 24k -> 48k
    const q = i * ratio, k = Math.floor(q), f = q - k, a = x[k - 1] || 0, b = x[k] || 0, c = x[k + 1] || 0, d = x[k + 2] || 0;
    voice[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
  const vg = 10 ** ((-16 - lufs([voice, voice])) / 20); for (let i = 0; i < n; i++) voice[i] *= vg;
  const twistAt = m.twist != null ? (tm.lines[m.twist] || die(`MOODS.${ep}.twist: there is no line ${m.twist}`)).s : null;
  const mus = music(tm.duration, m, twistAt), fx = track(n), R = rng(m.seed ^ 0x5f3759df);
  const mg = 10 ** ((-20 - lufs(mus)) / 20) * (m.music ?? 1);
  const play = (name, at, vol = 1, pan = 0) => { const s = SFX[name]; if (!s) die(`MOODS.${ep}: unknown sound "${name}". Use: ${Object.keys(SFX).join(" ")}`); const [len, f] = s(R); add(fx, at, len, pan, (t) => f(t) * vol * 0.5); };
  tm.lines.forEach((l, i) => i && play("whoosh", l.s - 0.2, 0.5, i % 2 ? 0.3 : -0.3)); // scene change
  if (twistAt != null) play("riser", twistAt - 1.15, 0.7);
  for (const [li, word, sound, vol] of m.sfx || []) {
    const l = tm.lines[li] || die(`MOODS.${ep}.sfx: there is no line ${li}`), w = norm(word);
    const hit = !w ? l : l.words.flatMap((u) => [u, ...(u.parts || [])]).find((u) => norm(u.w) === w || (u.say && norm(u.say) === w));
    if (!hit) die(`MOODS.${ep}.sfx: "${word}" is not in line ${li}: ${l.words.map((u) => u.w).join(" ")}`);
    play(sound, hit.s, vol);
  }
  // duck: music drops about 9 dB while the voice is talking
  const out = track(n); let env = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(voice[i]); env = a > env ? env + (a - env) * 0.004 : env * 0.99994;
    const duck = 1 - 0.65 * Math.min(1, env / 0.05), edge = Math.min(1, i / 480, (n - i) / 2400);
    for (let c = 0; c < 2; c++) out[c][i] = (voice[i] + mus[c][i] * mg * duck + fx[c][i]) * edge;
  }
  for (let pass = 0; pass < 3; pass++) { const g = 10 ** ((TARGET_LUFS - lufs(out)) / 20); for (const c of out) for (let i = 0; i < n; i++) c[i] *= g; limit(out, CEILING); }
  writeWav(MIX_WAV(ep), out, SR);
  let peak = 0; for (const c of out) for (const s of c) peak = Math.max(peak, Math.abs(s));
  console.log(`${ep}: ${tm.duration.toFixed(1)} s, ${lufs(out).toFixed(1)} LUFS, peak ${(20 * Math.log10(peak)).toFixed(1)} dBFS -> public/audio/${ep}.wav`);
}

const only = process.argv[2];
if (only) { if (!existsSync(TIMING(only))) die(`src/timing/${only}.json is missing. Run: node scripts/make-voice.mjs ${only}`); build(only); }
else {
  const eps = readdirSync(p("src/timing")).filter((f) => /^e\d+\.json$/.test(f)).map((f) => f.slice(0, -5)).sort();
  if (!eps.length) console.log("No episode has timing yet.");
  for (const e of eps) {
    // Older, finished episodes are skipped unless their voice or this file changed after the mix was made. Ask for one by id to force it.
    const mix = MIX_WAV(e), fresh = existsSync(mix) && existsSync(VOICE_WAV(e)) && statSync(mix).mtimeMs > Math.max(statSync(VOICE_WAV(e)).mtimeMs, statSync(new URL(import.meta.url)).mtimeMs);
    if (fresh) console.log(`${e}: up to date`); else build(e);
  }
}
