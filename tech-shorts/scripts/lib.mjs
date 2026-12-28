// Shared helpers for every script: paths, episode lookup, script markup, WAV files.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const p = (...a) => join(ROOT, ...a);
export const VOICE_WAV = (ep) => p("public/voice", ep + ".wav");
export const MIX_WAV = (ep) => p("public/audio", ep + ".wav");
export const TIMING = (ep) => p("src/timing", ep + ".json");
export const readJSON = (f) => JSON.parse(readFileSync(f, "utf8"));
export const die = (msg) => { console.error("ERROR: " + msg); process.exit(1); };

export function episode(ep) {
  if (!/^e\d{2,}$/.test(ep || "")) die(`give an episode id like e01 (got "${ep ?? ""}")`);
  const s = readJSON(p("src/scripts.json"))[ep];
  if (!s) die(`${ep} is not in src/scripts.json`);
  if (!s.slug || !Array.isArray(s.lines) || !s.lines.length) die(`${ep} in src/scripts.json needs slug, title and lines[]`);
  return { id: ep, ...s };
}

// "[G P S|GPS]," -> { say: "G P S,", show: "GPS," }. One unit = one caption word.
export function parseLine(line, where = "line") {
  const units = [];
  const re = /[^\s[\]]*\[([^\]|]+)\|([^\]|]+)\][^\s[\]]*|\S+/g;
  for (const m of line.matchAll(re)) {
    const raw = m[0];
    if (m[1]) {
      const pre = raw.slice(0, raw.indexOf("[")), post = raw.slice(raw.lastIndexOf("]") + 1);
      units.push({ say: pre + m[1].trim() + post, show: pre + m[2].trim() + post, marked: true });
    } else {
      if (/[[\]|]/.test(raw)) die(`${where}: broken [spoken|SHOWN] markup near "${raw}"`);
      // a lone dash or symbol is attached to the previous word, so it is never a caption word of its own
      if (!/[\p{L}\p{N}]/u.test(raw) && units.length) { const u = units.at(-1); u.say += " " + raw; u.show += " " + raw; }
      else units.push({ say: raw, show: raw });
    }
  }
  if (!units.length) die(`${where} is empty`);
  return units;
}

export function writeWav(file, channels, rate) {
  mkdirSync(dirname(file), { recursive: true });
  const n = channels[0].length, c = channels.length, b = Buffer.alloc(44 + n * c * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * c * 2, 28);
  b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0, o = 44; i < n; i++) for (let k = 0; k < c; k++, o += 2) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, channels[k][i])) * 32767), o);
  writeFileSync(file, b);
}
// Reads the 16-bit WAVs written by writeWav.
export function readWav(file) {
  const b = readFileSync(file), c = b.readUInt16LE(22), rate = b.readUInt32LE(24), n = (b.length - 44) / 2 / c;
  const ch = Array.from({ length: c }, () => new Float32Array(n));
  for (let i = 0, o = 44; i < n; i++) for (let k = 0; k < c; k++, o += 2) ch[k][i] = b.readInt16LE(o) / 32768;
  return { rate, ch };
}
export { existsSync };
