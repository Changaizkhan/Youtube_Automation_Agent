import React, { createContext, useContext } from "react";
import { darken, lighten, mix } from "./math";

export const C = { red: "#ff5d4d", orange: "#ff9330", yellow: "#ffc93c", green: "#2fc48d", teal: "#18b5b0", blue: "#3f7cff", sky: "#58b7ff", purple: "#8a62f2", pink: "#ff78a8", brown: "#c98a55", cardboard: "#e0a869", grey: "#a9b2c8", dark: "#2b2f45", ink: "#1d2036", white: "#ffffff", paper: "#fff8ea" };
export const SAFE = { left: 60, right: 1020, top: 230, bottom: 1370 };
/** Where things stand. Props are placed by their bottom centre, so y={FLOOR} puts them on the ground. */
export const FLOOR = 1190;
export const BG = { sky: ["#bfe6ff", "#e9f7ff", "#9fd3a8"], peach: ["#ffd9b8", "#fff0df", "#f2b183"], mint: ["#bff0dc", "#ecfbf3", "#7fcfae"], lilac: ["#d9ccff", "#f2edff", "#b39af0"], sand: ["#ffe7a8", "#fff6da", "#efc267"], pink: ["#ffd0dd", "#fff0f4", "#f59ab6"], night: ["#2a2f5c", "#4a4f8c", "#23274d"] } as const;
export type BgName = keyof typeof BG;

export const NeonCtx = createContext(false);
export const useNeon = () => useContext(NeonCtx);
const NIGHT = "#0c0f22";
/** The three visible faces of a box in the current look. */
export const useFaces = (color: string) => {
  const n = useNeon();
  return n
    ? { front: mix(color, NIGHT, 0.8), top: mix(color, NIGHT, 0.62), side: mix(color, NIGHT, 0.88), line: lighten(color, 0.15), lw: 4, glow: color, ink: "#f4f6ff", neon: true }
    : { front: color, top: lighten(color, 0.32), side: darken(color, 0.28), line: "none", lw: 0, glow: "none", ink: C.ink, neon: false };
};
/** A plain fill that also works in neon. */
export const useFill = (color: string) => { const n = useNeon(); return n ? { fill: mix(color, NIGHT, 0.72), stroke: lighten(color, 0.15), strokeWidth: 4 } : { fill: color }; };
export const FONT = "'Baloo 2', sans-serif", MONO = "'JetBrains Mono', monospace";

/** Background with a tiled floor. First element of every scene. */
export const World: React.FC<{ bg?: BgName; floor?: number; horizon?: boolean }> = ({ bg = "sky", floor = FLOOR - 60, horizon = true }) => {
  const n = useNeon(), [a, b, f] = BG[bg], id = `w-${bg}-${n ? "n" : "l"}`;
  const A = n ? mix(a, "#090b1a", 0.93) : a, B = n ? mix(f, "#0b0e20", 0.82) : b, F = n ? mix(f, "#080a18", 0.88) : f, line = n ? mix(f, "#0b0e20", 0.45) : lighten(f, 0.22);
  const xs = Array.from({ length: 15 }, (_, i) => i - 7);
  return (
    <g>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={A} /><stop offset="1" stopColor={B} /></linearGradient></defs>
      <rect x={-600} y={-600} width={2280} height={3120} fill={`url(#${id})`} />
      {horizon && <g>
        <rect x={-600} y={floor} width={2280} height={1500} fill={F} />
        {xs.map((i) => <line key={i} x1={540 + i * 95} y1={floor} x2={540 + i * 420} y2={floor + 900} stroke={line} strokeWidth={4} />)}
        {[0, 48, 122, 236, 410, 660].map((y) => <line key={y} x1={-600} x2={1680} y1={floor + y} y2={floor + y} stroke={line} strokeWidth={4} />)}
      </g>}
    </g>
  );
};
