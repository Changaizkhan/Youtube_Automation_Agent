// Bundle the project once and hand back what sheet.mjs and render.mjs need.
import { bundle } from "@remotion/bundler";
import { statSync } from "node:fs";
import { cpus } from "node:os";
import { die, existsSync, p, readJSON, episode, VOICE_WAV, MIX_WAV, TIMING } from "./lib.mjs";

export function checkInputs(id) {
  const ep = episode(id);
  if (!existsSync(TIMING(id))) die(`src/timing/${id}.json is missing. Run: node scripts/make-voice.mjs ${id}`);
  if (JSON.stringify(readJSON(TIMING(id)).script) !== JSON.stringify(ep.lines)) die(`the words of ${id} changed after its voice was made. Run make-voice.mjs ${id}, then make-audio.mjs ${id}`);
  if (!existsSync(MIX_WAV(id))) die(`public/audio/${id}.wav is missing. Run: node scripts/make-audio.mjs ${id}`);
  if (existsSync(VOICE_WAV(id)) && statSync(VOICE_WAV(id)).mtimeMs > statSync(MIX_WAV(id)).mtimeMs) die(`the voice of ${id} is newer than its mix. Run: node scripts/make-audio.mjs ${id}`);
  return ep;
}
export async function makeBundle(entry = "src/index.ts") {
  return bundle({ entryPoint: p(entry), rootDir: p(), publicDir: p("public"), onProgress: () => {} });
}
export const cores = (max) => Math.max(1, Math.min(max, Math.floor(cpus().length * 0.6)));
