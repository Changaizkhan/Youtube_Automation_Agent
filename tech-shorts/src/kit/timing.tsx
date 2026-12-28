import { createContext, useContext } from "react";
import { back, clamp, inOut, prog, type Ease } from "./math";
export type Word = { w: string; s: number; e: number; say?: string; parts?: { w: string; s: number; e: number }[] };
export type Line = { s: number; e: number; words: Word[] };
export type Timing = { duration: number; lines: Line[] };
export const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** Start and end of a word (or a phrase of several words) in a line, in video seconds. Matches the spoken or the shown form. Throws when it is not there. */
export function findWord(line: Line, q: string, nth = 0): { s: number; e: number } {
  const want = q.split(/\s+/).map(norm).filter(Boolean), ws = line.words, hits: { s: number; e: number }[] = [];
  const all = want.join("");
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i]; let done = false;
    for (let n = 1; n <= want.length && i + n <= ws.length && !done; n++) {
      const run = ws.slice(i, i + n);
      if (run.map((x) => norm(x.w)).join("") === all || run.map((x) => norm(x.say ?? x.w)).join("") === all) { hits.push({ s: w.s, e: run[n - 1].e }); done = true; }
    }
    if (!done && w.parts && want.length === 1) for (const x of w.parts) if (norm(x.w) === all) hits.push({ s: x.s, e: x.e });
  }
  if (!hits[nth]) throw new Error(`at("${q}"${nth ? ", " + nth : ""}): not in this line. Words: ${ws.map((x) => (x.say ? `[${x.say}|${x.w}]` : x.w)).join(" ")}`);
  return hits[nth];
}
export type SceneInfo = { t: number; dur: number; index: number; line: Line; start: number };
export const SceneCtx = createContext<SceneInfo | null>(null);

/** Everything a scene needs. All times are seconds from the START OF THIS SCENE. */
export function useScene() {
  const s = useContext(SceneCtx); if (!s) throw new Error("useScene() only works inside a scene");
  const at = (word: string, nth = 0) => findWord(s.line, word, nth).s - s.start;
  const end = (word: string, nth = 0) => findWord(s.line, word, nth).e - s.start;
  return {
    /** seconds since this scene started */ t: s.t,
    /** length of this scene */ dur: s.dur,
    index: s.index,
    /** when a word is spoken */ at,
    /** when a word ends */ end,
    /** 0 -> 1 starting when a word is spoken */ on: (word: string, dur = 0.4, ease: Ease = inOut, nth = 0) => prog(s.t, at(word, nth), dur, ease),
    /** same with overshoot, for scale */ popAt: (word: string, dur = 0.38, nth = 0) => { const a = at(word, nth); return s.t < a ? 0 : back(clamp((s.t - a) / dur)); },
    /** true once a word has started */ said: (word: string, nth = 0) => s.t >= at(word, nth),
  };
}
/** Made-up timing for the example scenes, which have no voice. */
export function fakeTiming(lines: string[]): Timing {
  let t = 0.1; const L = lines.map((l) => { const s = t, words = l.split(/\s+/).map((w) => { const d = 0.14 + w.length * 0.045, x = { w, s: t, e: t + d - 0.03 }; t += d + (/[.,?!]$/.test(w) ? 0.18 : 0); return x; }); const line = { s, e: t, words }; t += 0.2; return line; });
  return { duration: t, lines: L };
}
