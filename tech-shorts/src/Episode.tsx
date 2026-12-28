import React, { useMemo, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, cancelRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { back, C, FONT, NeonCtx, out, prog, SceneCtx, clamp, lighten, textWidth } from "./kit";
import type { Line, Word } from "./kit";
import type { Enter, EpisodeDef } from "./types";

const FONTS: [string, string, string][] = [["Baloo 2", "600", "baloo-2-latin-600-normal"], ["Baloo 2", "800", "baloo-2-latin-800-normal"], ["JetBrains Mono", "800", "jetbrains-mono-latin-800-normal"]];
let loading: Promise<unknown> | null = null;
const loadFonts = () => (loading ??= Promise.all(FONTS.map(async ([family, weight, file]) => { const f = new FontFace(family, `url(${staticFile(`fonts/${file}.woff2`)})`, { weight }); await f.load(); document.fonts.add(f); })));
const useFonts = () => { const [h] = useState(() => delayRender("fonts")); React.useEffect(() => { loadFonts().then(() => continueRender(h), cancelRender); }, [h]); };

const move = (enter: Enter, t: number, i: number) => {
  if (i === 0 || enter === "none") return "";
  const k = prog(t, -0.02, 0.26, out), b = back(clamp((t + 0.03) / 0.34));
  if (enter === "slide") return `translate(${(1 - k) * 260 * (i % 2 ? 1 : -1)} 0)`;
  if (enter === "drop") return `translate(0 ${(1 - b) * -160})`;
  const s = 1 + (1 - k) * 0.12; return `translate(540 800) scale(${s}) translate(-540 -800)`;
};

/** Words split into caption cards: at most two rows, broken at pauses. */
const chunk = (words: Word[]) => {
  const cards: Word[][] = []; let cur: Word[] = [], len = 0;
  words.forEach((w, i) => {
    if (cur.length && len + w.w.length > 27) { cards.push(cur); cur = []; len = 0; }
    cur.push(w); len += w.w.length + 1;
    const left = words.length - i - 1;
    if ((/[.?!:]["”]?$/.test(w.w) && !/^([A-Z]\.)+$/.test(w.w)) || (/,$/.test(w.w) && len > 9 && left > 1)) { cards.push(cur); cur = []; len = 0; }
  });
  if (cur.length) cards.push(cur);
  return cards;
};
const Captions: React.FC<{ line: Line; time: number; neon: boolean }> = ({ line, time, neon }) => {
  const cards = useMemo(() => chunk(line.words), [line]);
  const idx = Math.max(0, cards.findLastIndex((c) => time >= c[0].s - 0.06)), card = cards[idx], now = card.findLastIndex((w) => time >= w.s - 0.03);
  const k = back(clamp((time - (card[0].s - 0.06)) / 0.2)), wide = (a: number, b: number) => card.slice(a, b).reduce((n, w) => n + textWidth(w.w, 88) + 30, 0);
  // one row when it fits, otherwise the two most even rows
  let cut = card.length; if (wide(0, card.length) > 860) for (let i = 1, best = 1e9; i < card.length; i++) { const m = Math.max(wide(0, i), wide(i, card.length)); if (m < best) { best = m; cut = i; } }
  const rows = [[0, cut], [cut, card.length]].filter(([a, b]) => b > a), fit = Math.min(1, 940 / Math.max(...rows.map(([a, b]) => wide(a, b))));
  return <div style={{ position: "absolute", left: 60, width: 960, top: 1395, height: 260, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${(0.9 + 0.1 * k) * fit})` }}>
      {rows.map(([from, to]) => <div key={from} style={{ display: "flex", columnGap: 4 }}>{card.slice(from, to).map((w, j) => { const i = from + j, on = i === now;
        return <span key={i} style={{ fontFamily: FONT, fontWeight: 800, fontSize: 88, lineHeight: "104px", height: 108, padding: "0 13px", borderRadius: 22, whiteSpace: "nowrap", color: on ? C.ink : "#fff", background: on ? (neon ? "#4df3d1" : C.yellow) : "transparent", WebkitTextStroke: on ? undefined : `15px ${C.ink}`, paintOrder: "stroke fill" }}>{w.w}</span>; })}</div>)}
    </div></div>;
};

const DEFAULT_CHAPTERS = (n: number): [number, string][] => [[0, "The question"], [Math.min(3, n - 1), "How it works"], [Math.floor(n * 0.6), "The twist"], [Math.floor(n * 0.82), "So what?"]];
const Chapter: React.FC<{ def: EpisodeDef; index: number; time: number; neon: boolean }> = ({ def, index, time, neon }) => {
  const list = def.chapterList ?? DEFAULT_CHAPTERS(def.scenes.length), c = Math.max(0, list.findLastIndex(([l]) => index >= l)), start = c ? def.timing.lines[list[c][0]].s : 0, k = c ? back(clamp((time - start) / 0.35)) : 1;
  return <div style={{ position: "absolute", top: 128, left: 60, display: "flex", alignItems: "center", gap: 18, fontFamily: FONT, fontWeight: 800, transform: `translateX(${(k - 1) * 120}px)` }}>
    <span style={{ width: 74, height: 74, borderRadius: 18, background: neon ? "#4df3d1" : C.ink, color: neon ? C.ink : "#fff", fontSize: 50, lineHeight: "80px", textAlign: "center" }}>{c + 1}</span>
    <span style={{ fontSize: 52, lineHeight: "74px", color: neon ? "#fff" : C.ink }}>{list[c][1]}</span></div>;
};

export const Episode: React.FC<{ def: EpisodeDef; audio?: boolean }> = ({ def, audio = true }) => {
  useFonts();
  const frame = useCurrentFrame(), { fps } = useVideoConfig(), time = frame / fps, L = def.timing.lines, neon = !!def.neon;
  if (def.scenes.length !== L.length) throw new Error(`${def.id} has ${def.scenes.length} scenes but ${L.length} script lines`);
  const index = Math.max(0, L.findLastIndex((l) => time >= l.s)), start = index ? L[index].s : 0, end = L[index + 1]?.s ?? def.timing.duration;
  const d = def.scenes[index], Scene = typeof d === "function" ? d : d.scene, enter = typeof d === "function" ? "punch" : d.enter ?? "punch", t = time - start;
  return <AbsoluteFill style={{ background: neon ? "#0b0e20" : lighten(C.sky, 0.6), overflow: "hidden" }}>
    <NeonCtx.Provider value={neon}>
      <SceneCtx.Provider value={{ t, dur: end - start, index, line: L[index], start }}>
        <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute" }}><g key={index} transform={move(enter, t, index)}><Scene /></g></svg>
      </SceneCtx.Provider>
      {def.progress && <div style={{ position: "absolute", top: 84, left: 60, width: 960, height: 20, borderRadius: 10, background: neon ? "#ffffff2e" : "#1d203633" }}><div style={{ width: `${(100 * time) / def.timing.duration}%`, minWidth: 20, height: 20, borderRadius: 10, background: neon ? "#4df3d1" : C.red }} /></div>}
      {def.chapters && <Chapter def={def} index={index} time={time} neon={neon} />}
      <Captions line={L[index]} time={time} neon={neon} />
    </NeonCtx.Provider>
    {audio && <Audio src={staticFile(`audio/${def.id}.wav`)} />}
  </AbsoluteFill>;
};
