// node scripts/render.mjs eNN   ->   out/eNN-slug.mp4   (1080x1920, 60 fps, H.264 + AAC). Exits 1 on any failure.
import { mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { getVideoMetadata, renderMedia, selectComposition } from "@remotion/renderer";
import { p } from "./lib.mjs";
import { checkInputs, cores, makeBundle } from "./remotion-lib.mjs";

const id = process.argv[2], ep = checkInputs(id), name = `${id}-${ep.slug}`;
const tmp = p("out", `.tmp-${name}.mp4`), out = p("out", name + ".mp4");
mkdirSync(p("out"), { recursive: true });
let serveUrl, code = 0;
try {
  serveUrl = await makeBundle();
  const composition = await selectComposition({ serveUrl, id: name });
  let shown = -10; const t0 = Date.now();
  await renderMedia({ serveUrl, composition, codec: "h264", crf: 17, pixelFormat: "yuv420p", colorSpace: "bt709", imageFormat: "jpeg", jpegQuality: 95, audioCodec: "aac", audioBitrate: "256k",
    outputLocation: tmp, concurrency: cores(7), overwrite: true,
    onProgress: ({ progress }) => { const x = Math.floor(progress * 100); if (x >= shown + 10) { shown = x; console.log(`  render ${name}: ${x}%`); } } });
  const m = await getVideoMetadata(tmp), want = composition.durationInFrames / composition.fps;
  if (m.width !== 1080 || m.height !== 1920 || Math.abs(m.fps - 60) > 0.1) throw new Error(`wrong format ${m.width}x${m.height} at ${m.fps} fps`);
  if (!m.audioCodec) throw new Error("the video has no sound");
  if (Math.abs(m.durationInSeconds - want) > 0.3) throw new Error(`wrong length ${m.durationInSeconds}s, expected ${want.toFixed(2)}s`);
  renameSync(tmp, out);
  console.log(`${out}  (${m.durationInSeconds.toFixed(1)} s, ${(statSync(out).size / 1e6).toFixed(1)} MB, took ${Math.round((Date.now() - t0) / 1000)} s)`);
} catch (e) { console.error("ERROR: render failed: " + (e.stack || e.message)); rmSync(tmp, { force: true }); code = 1; }
if (serveUrl) rmSync(serveUrl, { recursive: true, force: true });
process.exit(code);
