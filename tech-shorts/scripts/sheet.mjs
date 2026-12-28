// node scripts/sheet.mjs eNN [36]            contact sheet -> out/review/eNN.jpg
// node scripts/sheet.mjs eNN 12 --lines=3,4  only those lines, bigger -> out/review/eNN-lines-3-4.jpg
// node scripts/sheet.mjs example-1           the example scenes in src/examples/
import { mkdirSync, rmSync } from "node:fs";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import sharp from "sharp";
import { die, p, readJSON, TIMING } from "./lib.mjs";
import { checkInputs, cores, makeBundle } from "./remotion-lib.mjs";

const args = process.argv.slice(2), id = args[0], example = /^example-\d+$/.test(id || "");
const count = Number(args.find((a, i) => i && /^\d+$/.test(a)) || 36), pick = args.find((a) => a.startsWith("--lines="))?.slice(8).split(",").map(Number);
const ep = example ? null : checkInputs(id);
const serveUrl = await makeBundle(example ? "src/examples/preview.ts" : "src/index.ts");
const browser = await openBrowser("chrome");
let code = 0;
try {
  const compId = example ? id : `${id}-${ep.slug}`;
  const comp = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser }).catch((e) => { throw new Error(`cannot open ${compId}. Is ${id} registered in src/ep/index.ts? (${e.message.split("\n")[0]})`); });
  const tl = example ? comp.props.timing.lines : readJSON(TIMING(id)).lines;
  const dur = comp.durationInFrames / comp.fps;
  let scenes = tl.map((l, i) => ({ i, s: i ? l.s : 0, e: tl[i + 1]?.s ?? dur }));
  if (pick) { scenes = scenes.filter((x) => pick.includes(x.i)); if (!scenes.length) throw new Error("no such line: " + pick); }
  // Share the frames between the lines by length, at least one each. The very first one is t=0.05.
  const total = scenes.reduce((a, x) => a + x.e - x.s, 0), share = scenes.map(() => 1);
  for (let left = count - scenes.length; left > 0; left--) { let b = 0; scenes.forEach((x, k) => { if ((x.e - x.s) / (share[k] + 0.5) > (scenes[b].e - scenes[b].s) / (share[b] + 0.5)) b = k; }); share[b]++; }
  const shots = scenes.flatMap((x, k) => Array.from({ length: share[k] }, (_, j) => ({ line: x.i, t: x.i === 0 && j === 0 ? 0.05 : x.s + ((j + (share[k] === 1 ? 0.6 : 0.35 + (0.5 * j) / (share[k] - 1))) / share[k]) * (x.e - x.s) })));
  const W = pick ? 400 : 288, H = Math.round((W * 16) / 9), LAB = 34, GAP = 8, cols = pick ? Math.min(6, shots.length) : 9, rows = Math.ceil(shots.length / cols);
  const tiles = Array(shots.length); let next = 0;
  await Promise.all(Array.from({ length: cores(6) }, async () => {
    while (next < shots.length) {
      const k = next++, s = shots[k], frame = Math.min(comp.durationInFrames - 1, Math.round(s.t * comp.fps));
      const { buffer } = await renderStill({ serveUrl, composition: comp, frame, inputProps: {}, output: null, scale: 0.5, imageFormat: "jpeg", jpegQuality: 90, puppeteerInstance: browser });
      const col = k % cols, row = Math.floor(k / cols);
      const label = Buffer.from(`<svg width="${W}" height="${LAB}"><rect width="100%" height="100%" fill="${s.line % 2 ? "#ffd54a" : "#ffffff"}"/><text x="8" y="25" font-family="DejaVu Sans,Arial,sans-serif" font-weight="bold" font-size="22" fill="#111">line ${s.line}   ${s.t.toFixed(2)}s</text></svg>`);
      tiles[k] = [{ input: label, left: GAP + col * (W + GAP), top: GAP + row * (H + LAB + GAP) },
        { input: await sharp(buffer).resize(W, H).toBuffer(), left: GAP + col * (W + GAP), top: GAP + row * (H + LAB + GAP) + LAB }];
    }
  }));
  mkdirSync(p("out/review"), { recursive: true });
  const file = `out/review/${id}${pick ? "-lines-" + pick.join("-") : ""}.jpg`;
  await sharp({ create: { width: GAP + cols * (W + GAP), height: GAP + rows * (H + LAB + GAP), channels: 3, background: "#30323d" } }).composite(tiles.flat()).jpeg({ quality: 88 }).toFile(p(file));
  console.log(`${file}  (${shots.length} frames, ${dur.toFixed(1)} s)`);
} catch (e) { console.error("ERROR: " + e.message); code = 1; }
await browser.close({ silent: true }).catch(() => {});
rmSync(serveUrl, { recursive: true, force: true });
process.exit(code);
