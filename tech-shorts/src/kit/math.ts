// Pure helpers. Everything is a function of time, so a frame always renders the same.
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export type Ease = (k: number) => number;
export const linear: Ease = (k) => k;
export const inOut: Ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
export const out: Ease = (k) => 1 - (1 - k) ** 3;
export const inn: Ease = (k) => k * k * k;
export const back: Ease = (k) => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2;
export const bounce: Ease = (k) => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; };
/** 0 before `start`, 1 after `start + dur`, eased in between. */
export const prog = (t: number, start: number, dur = 0.4, ease: Ease = inOut) => ease(clamp((t - start) / Math.max(dur, 1e-4)));
/** Like prog but overshoots a little: use it as `scale` to make things pop in. */
export const pop = (t: number, start: number, dur = 0.38) => (t < start ? 0 : prog(t, start, dur, back));
/** 0 -> 1 -> 0 around a moment: flashes, bumps, squashes. */
export const pulse = (t: number, start: number, dur = 0.4) => { const k = (t - start) / dur; return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k); };
export const wave = (t: number, hz = 1, amp = 1, phase = 0) => Math.sin((t * hz + phase) * Math.PI * 2) * amp;
/** A shake that starts hard at `start` and dies out. */
export const shake = (t: number, start: number, amp = 14, dur = 0.45) => (t < start || t > start + dur ? 0 : Math.sin((t - start) * 75) * amp * (1 - (t - start) / dur));
/** Repeatable "random" number 0..1 for item n. Never use Math.random. */
export const rand = (n: number, salt = 0) => { let x = (n * 374761393 + salt * 668265263 + 1274126177) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
export type Pt = [number, number];
/** Point at 0..1 along a polyline, by length. */
export const along = (pts: Pt[], k: number): { x: number; y: number; angle: number } => {
  const len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])); let d = clamp(k) * len.reduce((a, b) => a + b, 0);
  for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) { const f = len[i] ? Math.min(1, d / len[i]) : 0, [a, b] = [pts[i], pts[i + 1]]; return { x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f), angle: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI }; } d -= len[i]; }
  return { x: pts[0][0], y: pts[0][1], angle: 0 };
};
const rgb = (h: string) => { const s = h.replace("#", ""), f = s.length === 3 ? [...s].map((c) => c + c).join("") : s; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
export const mix = (a: string, b: string, k: number) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(lerp(v, y[i], clamp(k))).toString(16).padStart(2, "0")).join(""); };
export const lighten = (c: string, k: number) => mix(c, "#ffffff", k);
export const darken = (c: string, k: number) => mix(c, "#141627", k);
