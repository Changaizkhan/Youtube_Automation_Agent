// Moving, grouping, text and marks. Coordinates are the 1080x1920 canvas.
import React from "react";
import { along, clamp, lerp, mix, out, prog, pulse, wave, type Pt } from "./math";
import { C, FONT, MONO, useFaces, useNeon } from "./theme";
type Kids = { children?: React.ReactNode };

/** Move, scale and turn anything around a point: <At x={300} y={900} s={pop(t, .2)}>…</At>. Children are drawn around 0,0. */
export const At: React.FC<Kids & { x?: number; y?: number; s?: number; sx?: number; sy?: number; r?: number; o?: number }> = ({ x = 0, y = 0, s = 1, sx = 1, sy = 1, r = 0, o = 1, children }) =>
  s * sx * sy === 0 || o <= 0 ? null : <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s * sx} ${s * sy})`} opacity={o}>{children}</g>;

/** Zoom and pan the whole scene. (x, y) is the point that ends up in the middle of the art area. */
export const Camera: React.FC<Kids & { x?: number; y?: number; zoom?: number; dx?: number; dy?: number; r?: number }> = ({ x = 540, y = 800, zoom = 1, dx = 0, dy = 0, r = 0, children }) =>
  <g transform={`translate(${540 + dx} ${800 + dy}) rotate(${r}) scale(${zoom}) translate(${-x} ${-y})`}>{children}</g>;

export const textWidth = (s: string, size: number, mono = false) => [...s].reduce((a, c) => a + (mono ? 0.6 : /[ilI.,'!:|]/.test(c) ? 0.28 : /[mwMW@%]/.test(c) ? 0.82 : /[A-Z0-9$]/.test(c) ? 0.62 : c === " " ? 0.24 : 0.54), 0) * size;
/** Text centred on x,y. It shrinks to stay inside maxW. Keep size >= 40 so phones can read it. */
export const Txt: React.FC<{ x?: number; y?: number; size?: number; color?: string; maxW?: number; mono?: boolean; outline?: string; anchor?: "middle" | "start" | "end"; weight?: number; children: string | number }> = ({ x = 0, y = 0, size = 64, color, maxW = 940, mono, outline, anchor = "middle", weight = 800, children }) => {
  const n = useNeon(), s = String(children), w = textWidth(s, size, mono), fs = w > maxW ? (size * maxW) / w : size;
  return <text x={x} y={y + fs * 0.35} textAnchor={anchor} fontFamily={mono ? MONO : FONT} fontWeight={weight} fontSize={fs} fill={color ?? (n ? "#f4f6ff" : C.ink)} stroke={outline} strokeWidth={outline ? fs * 0.2 : 0} strokeLinejoin="round" paintOrder="stroke" style={{ whiteSpace: "pre" }}>{s}</text>;
};
/** A rounded sign with text, centred on x,y. `s` is its scale: give it popAt("word"). */
export const Label: React.FC<{ x: number; y: number; s?: number; size?: number; color?: string; ink?: string; maxW?: number; mono?: boolean; r?: number; children: string | number }> = ({ x, y, s = 1, size = 60, color = C.white, ink, maxW = 900, mono, r = 0, children }) => {
  const f = useFaces(color), str = String(children), raw = textWidth(str, size, mono), k = Math.min(1, (maxW - size) / raw), fs = size * k, w = raw * k + fs * 1.1, h = fs * 1.45;
  const dark = parseInt(mix(color, "#808080", 0).slice(1, 3), 16) * 0.3 + parseInt(color.slice(3, 5), 16) * 0.59 + parseInt(color.slice(5, 7), 16) * 0.11 < 140;
  return <At x={x} y={y} s={s} r={r}>
    {!f.neon && <rect x={-w / 2} y={-h / 2 + 9} width={w} height={h} rx={h * 0.28} fill={f.side} />}
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h * 0.28} fill={f.front} stroke={f.line} strokeWidth={f.lw} />
    <Txt size={fs} mono={mono} maxW={w} color={ink ?? (f.neon ? "#fff" : dark ? "#fff" : C.ink)}>{str}</Txt>
  </At>;
};
/** Speech bubble. (x, y) is the tip of the tail, the bubble sits above it. */
export const Bubble: React.FC<{ x: number; y: number; s?: number; size?: number; side?: -1 | 0 | 1; color?: string; children: string }> = ({ x, y, s = 1, size = 56, side = 0, color = C.white, children }) => {
  const f = useFaces(color), rows = children.split("\n"), w = Math.max(...rows.map((r) => textWidth(r, size))) + size * 1.2, h = rows.length * size * 1.15 + size * 0.7, cx = side * w * 0.32;
  return <At x={x} y={y} s={s}>
    <path d={`M0 0 L${cx * 0.4 - 26} ${-46} L${cx * 0.4 + 26} ${-46} Z`} fill={f.front} stroke={f.line} strokeWidth={f.lw} />
    <rect x={cx - w / 2} y={-h - 40} width={w} height={h} rx={34} fill={f.front} stroke={f.line} strokeWidth={f.lw} />
    {rows.map((r, i) => <Txt key={i} x={cx} y={-h - 40 + size * 0.92 + i * size * 1.15} size={size} color={f.neon ? "#fff" : C.ink}>{r}</Txt>)}
  </At>;
};
/** Arrow through points; `p` 0..1 draws it. */
export const Arrow: React.FC<{ pts: Pt[]; p?: number; color?: string; w?: number; head?: boolean; dash?: boolean }> = ({ pts, p = 1, color = C.ink, w = 18, head = true, dash }) => {
  const neon = useNeon(), c = neon && color === C.ink ? "#dfe5ff" : color; if (p <= 0) return null;
  const N = 24, e = along(pts, p), line = [pts[0], ...Array.from({ length: N }, (_, i) => { const q = along(pts, (p * (i + 1)) / N); return [q.x, q.y] as Pt; })];
  const h = w * 1.7, a = (e.angle * Math.PI) / 180, bx = e.x - Math.cos(a) * h * 0.7, by = e.y - Math.sin(a) * h * 0.7;
  if (head) line[line.length - 1] = [bx, by];
  return <g>
    <polyline points={line.map((q) => q.join(",")).join(" ")} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash ? `${w * 0.1} ${w * 1.9}` : undefined} />
    {head && <At x={e.x} y={e.y} r={e.angle}><path d={`M${h * 0.55} 0 L${-h} ${-h} L${-h} ${h} Z`} fill={c} stroke={c} strokeWidth={w * 0.4} strokeLinejoin="round" /></At>}
  </g>;
};
/** Wi-Fi style arcs travelling away from x,y. dir in degrees: 0 = right, -90 = up. */
export const Signal: React.FC<{ x: number; y: number; t: number; dir?: number; color?: string; n?: number; reach?: number; spread?: number; o?: number }> = ({ x, y, t, dir = -90, color = C.blue, n = 3, reach = 230, spread = 42, o = 1 }) => <g opacity={o}>
  {Array.from({ length: n }, (_, i) => { const k = (t * 0.9 + i / n) % 1, r = 40 + k * reach, a = ((dir - spread) * Math.PI) / 180, b = ((dir + spread) * Math.PI) / 180;
    return <path key={i} d={`M${x + r * Math.cos(a)} ${y + r * Math.sin(a)} A${r} ${r} 0 0 1 ${x + r * Math.cos(b)} ${y + r * Math.sin(b)}`} fill="none" stroke={color} strokeWidth={lerp(20, 10, k)} strokeLinecap="round" opacity={Math.min(1, k * 6) * (1 - k)} />; })}
</g>;
/** Children riding along a path; k 0..1. */
export const Ride: React.FC<Kids & { pts: Pt[]; k: number; turn?: boolean; s?: number }> = ({ pts, k, turn, s = 1, children }) => { const q = along(pts, k); return <At x={q.x} y={q.y} r={turn ? q.angle : 0} s={s}>{children}</At>; };
/** Comic impact lines around a point. p 0..1. */
export const Burst: React.FC<{ x: number; y: number; p: number; r?: number; color?: string; n?: number }> = ({ x, y, p, r = 150, color = C.yellow, n = 10 }) => p <= 0 || p >= 1 ? null : <g stroke={color} strokeWidth={16 * (1 - p) + 3} strokeLinecap="round">
  {Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.2, k = out(p), u = r * (0.55 + 0.6 * k), v = r * (0.55 + 0.3 * k * (1 - p)) + (u - r * 0.55) * 0.5; return <line key={i} x1={x + Math.cos(a) * v} y1={y + Math.sin(a) * v} x2={x + Math.cos(a) * u} y2={y + Math.sin(a) * u} />; })}</g>;
export const Check: React.FC<{ x: number; y: number; s?: number; size?: number }> = ({ x, y, s = 1, size = 120 }) => <At x={x} y={y} s={(s * size) / 120}><circle r={60} fill={C.green} /><path d="M-28 2 L-8 24 L30 -20" fill="none" stroke="#fff" strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" /></At>;
export const Cross: React.FC<{ x: number; y: number; s?: number; size?: number }> = ({ x, y, s = 1, size = 120 }) => <At x={x} y={y} s={(s * size) / 120}><circle r={60} fill={C.red} /><path d="M-23 -23 L23 23 M23 -23 L-23 23" fill="none" stroke="#fff" strokeWidth={17} strokeLinecap="round" /></At>;
/** Red strike line over something wrong. */
export const Strike: React.FC<{ x: number; y: number; w: number; p: number; r?: number; color?: string }> = ({ x, y, w, p, r = -8, color = C.red }) => p <= 0 ? null : <At x={x} y={y} r={r}><line x1={-w / 2} x2={-w / 2 + w * p} y1={0} y2={0} stroke={color} strokeWidth={22} strokeLinecap="round" /></At>;
/** Dark layer behind a spotlighted item. */
export const Dim: React.FC<{ o?: number }> = ({ o = 0.5 }) => <rect x={-600} y={-600} width={2280} height={3120} fill="#0c0f22" opacity={clamp(o)} />;
/** Colour flash over the art (camera flash, scanner beep). */
export const Flash: React.FC<{ t: number; at: number; color?: string; dur?: number }> = ({ t, at, color = "#fff", dur = 0.25 }) => <rect x={-600} y={-600} width={2280} height={3120} fill={color} opacity={t < at ? 0 : 0.75 * (1 - prog(t, at, dur, out))} />;
export { pulse, wave };
