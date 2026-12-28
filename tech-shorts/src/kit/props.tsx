// The things in box world. Unless noted, x is the centre and y is the BOTTOM of the prop.
import React from "react";
import { clamp, darken, lerp, lighten, mix, rand, wave } from "./math";
import { C, useFaces, useNeon } from "./theme";
import { At, Txt } from "./basics";
type Kids = { children?: React.ReactNode };

export const Shadow: React.FC<{ x: number; y: number; w: number; o?: number }> = ({ x, y, w, o = 0.18 }) => <ellipse cx={x} cy={y} rx={w * 0.56} ry={Math.min(34, w * 0.09)} fill="#0c0f22" opacity={o} />;

/** The basic block: front face w x h, depth d going back to the upper right. Children are drawn ON the front face, 0,0 = its top left corner.
 *  open 0..1 lifts two flaps. */
export const Box: React.FC<Kids & { x: number; y: number; w: number; h: number; d?: number; color?: string; open?: number; r?: number; shadow?: boolean }> = ({ x, y, w, h, d = 70, color = C.cardboard, open = 0, r = 0, shadow = true, children }) => {
  const f = useFaces(color), dx = d * 0.62, dy = d * 0.46, st = { stroke: f.line, strokeWidth: f.lw, strokeLinejoin: "round" as const };
  return <g>
    {shadow && <Shadow x={x + dx / 2} y={y} w={w + dx} />}
    <At x={x} y={y} r={r}><g transform={`translate(${-w / 2} ${-h})`}>
      {f.neon && <path d={`M0 0 L${dx} ${-dy} H${w + dx} V${h - dy} L${w} ${h} H0 Z`} fill="none" stroke={f.glow} strokeWidth={18} opacity={0.22} strokeLinejoin="round" />}
      <path d={`M${w} 0 l${dx} ${-dy} V${h - dy} L${w} ${h} Z`} fill={f.side} {...st} />
      <path d={`M0 0 l${dx} ${-dy} H${w + dx} L${w} 0 Z`} fill={open > 0 ? darken(color, 0.55) : f.top} {...st} />
      {open > 0 && <path d={`M${dx} ${-dy} H${w + dx} l${dx * 0.3} ${-h * 0.3 * open} H${dx + dx * 0.3} Z`} fill={f.top} {...st} />}
      <rect width={w} height={h} fill={f.front} {...st} />
      {children}
      {open > 0 && <path d={`M0 0 H${w} l${-dx * 0.5} ${h * 0.26 * open} H${-dx * 0.5} Z`} fill={mix(f.front, f.top, 0.6)} {...st} />}
    </g></At>
  </g>;
};
/** True isometric cube. s = edge, h = height (default s). y is the lowest corner. */
export const Cube: React.FC<{ x: number; y: number; s?: number; h?: number; color?: string }> = ({ x, y, s = 80, h = s, color = C.blue }) => {
  const f = useFaces(color), a = s * 0.866, b = s * 0.5, st = { stroke: f.line, strokeWidth: f.lw, strokeLinejoin: "round" as const };
  return <g transform={`translate(${x} ${y})`}>
    <path d={`M0 0 L${-a} ${-b} V${-b - h} L0 ${-h} Z`} fill={f.front} {...st} /><path d={`M0 0 L${a} ${-b} V${-b - h} L0 ${-h} Z`} fill={f.side} {...st} /><path d={`M0 ${-h} L${-a} ${-b - h} L0 ${-2 * b - h} L${a} ${-b - h} Z`} fill={f.top} {...st} />
  </g>;
};
export type Mood = "happy" | "neutral" | "shocked" | "confused" | "sad" | "smug";
/** Box person, about 420 tall at s=1. armL / armR: 0 = down, 90 = straight out, 170 = up. holdL / holdR are drawn in the hand (0,0 = hand). face -1..1 looks left or right. */
export const Person: React.FC<{ x: number; y: number; s?: number; t: number; shirt?: string; skin?: string; hair?: string; pants?: string; mood?: Mood; armL?: number; armR?: number; talk?: boolean; face?: number; holdL?: React.ReactNode; holdR?: React.ReactNode; long?: boolean; seed?: number }> =
  ({ x, y, s = 1, t, shirt = C.blue, skin = "#f2b98d", hair = "#3b2a2a", pants = C.dark, mood = "happy", armL = 12, armR = 12, talk, face = 0, holdL, holdR, long, seed = 1 }) => {
    const S = useFaces(shirt), K = useFaces(skin), H = useFaces(hair), P = useFaces(pants), n = useNeon(), eye = n ? "#fff" : C.ink;
    const blink = (t + rand(seed) * 3) % 3.1 < 0.12, bob = wave(t, 0.7, 3, rand(seed, 2)), fx = face * 16, open = talk ? 5 + Math.abs(wave(t, 3.7, 12)) + Math.abs(wave(t, 2.3, 6)) : 0;
    const o = (f: ReturnType<typeof useFaces>) => ({ stroke: f.line, strokeWidth: f.lw });
    const arm = (side: -1 | 1, a: number, hold: React.ReactNode) => <g transform={`translate(${side * 70} ${-238}) rotate(${-side * a})`}>
      <rect x={-19} y={-14} width={38} height={104} rx={19} fill={mix(S.front, S.side, 0.35)} {...o(S)} /><rect x={-17} y={76} width={34} height={40} rx={16} fill={K.front} {...o(K)} />
      {hold && <g transform={`translate(0 112) rotate(${side * a})`}>{hold}</g>}</g>;
    return <g><Shadow x={x} y={y} w={190 * s} /><g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-52} y={-104} width={44} height={104} rx={8} fill={P.front} {...o(P)} /><rect x={8} y={-104} width={44} height={104} rx={8} fill={P.side} {...o(P)} />
      <g transform={`translate(0 ${bob})`}>
        {long && <rect x={-76} y={-408} width={152} height={176} rx={26} fill={H.side} {...o(H)} />}
        <path d="M66 -254 l20 -12 V-108 l-20 12 Z" fill={S.side} {...o(S)} /><rect x={-66} y={-256} width={132} height={162} rx={14} fill={S.front} {...o(S)} />
        <path d="M62 -392 l20 -13 V-276 l-20 14 Z" fill={K.side} {...o(K)} /><rect x={-64} y={-392} width={128} height={132} rx={18} fill={K.front} {...o(K)} />
        <path d="M-68 -348 V-402 q0 -18 18 -18 H52 l30 -12 V-372 l-16 10 V-368 H-38 V-348 Z" fill={H.front} {...o(H)} strokeLinejoin="round" />
        {blink ? <path d={`M${-34 + fx} -326 h18 M${16 + fx} -326 h18`} stroke={eye} strokeWidth={6} strokeLinecap="round" />
          : [-25, 25].map((e) => <g key={e}>{mood === "shocked" && <circle cx={e + fx} cy={-326} r={17} fill="#fff" />}<ellipse cx={e + fx} cy={-326} rx={8} ry={mood === "smug" ? 5 : 10} fill={mood === "shocked" ? C.ink : eye} /></g>)}
        {mood === "confused" && <path d={`M${-38 + fx} -350 h24 M${14 + fx} -354 l24 -10`} stroke={eye} strokeWidth={7} strokeLinecap="round" />}
        {mood === "sad" && <path d={`M${-38 + fx} -346 l22 -9 M${16 + fx} -355 l22 9`} stroke={eye} strokeWidth={7} strokeLinecap="round" />}
        {open > 0 || mood === "shocked" ? <ellipse cx={fx} cy={-287} rx={13} ry={open || 14} fill="#7a2230" />
          : <path d={mood === "happy" ? `M${-20 + fx} -294 q20 20 40 0` : mood === "smug" ? `M${-14 + fx} -286 q20 6 30 -8` : mood === "sad" ? `M${-18 + fx} -280 q18 -16 36 0` : mood === "confused" ? `M${-16 + fx} -284 q8 -10 16 0 t16 0` : `M${-15 + fx} -286 h30`} fill="none" stroke={eye} strokeWidth={7} strokeLinecap="round" />}
        {arm(-1, armL, holdL)}{arm(1, armR, holdR)}
      </g></g></g>;
  };
let clipN = 0; const useClip = () => React.useMemo(() => "clip" + ++clipN, []);
/** Phone. Children are on the screen: 0,0 = screen top left, size (w-28) x (h-56). */
export const Phone: React.FC<Kids & { x: number; y: number; w?: number; h?: number; color?: string; screen?: string; r?: number }> = ({ x, y, w = 330, h = 640, color = C.dark, screen = "#f4f7ff", r = 0, children }) => {
  const f = useFaces(color), n = useNeon(), id = useClip(), k = w / 330;
  return <At x={x} y={y} r={r}><g transform={`translate(${-w / 2} ${-h})`}>
    {n && <rect width={w} height={h} rx={44 * k} fill="none" stroke={C.sky} strokeWidth={20} opacity={0.25} />}
    <rect x={16 * k} y={-10 * k} width={w} height={h} rx={44 * k} fill={f.side} stroke={n ? C.sky : "none"} strokeWidth={f.lw} /><rect width={w} height={h} rx={44 * k} fill={f.front} stroke={n ? C.sky : "none"} strokeWidth={f.lw} />
    <clipPath id={id}><rect width={w - 28} height={h - 56} rx={24 * k} /></clipPath>
    <g transform="translate(14 28)" clipPath={`url(#${id})`}><rect width={w - 28} height={h - 56} fill={n ? "#101530" : screen} />{children}</g>
    <rect x={w / 2 - 34 * k} y={11} width={68 * k} height={9} rx={5} fill="#000" opacity={0.45} />
  </g></At>;
};
/** Computer screen on a stand. Children: 0,0 = screen top left, size (w-36) x (h-36). The stand adds 80 below. */
export const Screen: React.FC<Kids & { x: number; y: number; w?: number; h?: number; color?: string; screen?: string; stand?: boolean }> = ({ x, y, w = 640, h = 420, color = C.dark, screen = "#f4f7ff", stand = true, children }) => {
  const n = useNeon(), id = useClip(), b = stand ? 80 : 0;
  return <g>{stand && <><Shadow x={x} y={y} w={w * 0.5} /><rect x={x - 34} y={y - 90} width={68} height={80} fill={darken(color, 0.3)} /><rect x={x - 120} y={y - 24} width={240} height={24} rx={10} fill={color} stroke={n ? C.sky : "none"} strokeWidth={n ? 4 : 0} /></>}
    <Box x={x} y={y - b} w={w} h={h} d={36} color={n ? C.sky : color} shadow={false}>
      <clipPath id={id}><rect width={w - 36} height={h - 36} rx={10} /></clipPath>
      <g transform="translate(18 18)" clipPath={`url(#${id})`}><rect width={w - 36} height={h - 36} fill={n ? "#0f1430" : screen} />{children}</g>
    </Box></g>;
};
/** Server cabinet with blinking lights. */
export const Server: React.FC<{ x: number; y: number; w?: number; h?: number; t: number; color?: string; busy?: number }> = ({ x, y, w = 240, h = 440, t, color = "#46507a", busy = 1 }) => {
  const rows = Math.floor((h - 30) / 72);
  return <Box x={x} y={y} w={w} h={h} d={80} color={color}>{Array.from({ length: rows }, (_, i) => <g key={i} transform={`translate(20 ${24 + i * 72})`}>
    <rect width={w - 40} height={52} rx={8} fill="#1a1e36" />{[0, 1, 2].map((j) => <circle key={j} cx={28 + j * 30} cy={26} r={9} fill={rand(Math.floor(t * 7 * busy + j * 3), i) > 0.45 ? [C.green, C.yellow, C.sky][j] : "#39406a"} />)}
    <rect x={w - 116} y={20} width={56} height={12} rx={6} fill="#39406a" /></g>)}</Box>;
};
/** Table or shop counter; y is the floor, `top` is the surface y. */
export const Counter: React.FC<{ x?: number; y: number; w?: number; h?: number; color?: string }> = ({ x = 540, y, w = 940, h = 210, color = "#b97b4b" }) =>
  <Box x={x} y={y} w={w} h={h} d={90} color={color}><rect y={0} width={w} height={26} fill="#fff" opacity={0.25} />{[0.25, 0.5, 0.75].map((k) => <rect key={k} x={w * k - 3} y={26} width={6} height={h - 26} fill="#000" opacity={0.12} />)}</Box>;
/** Sheet of paper / card / price tag; centre anchored. Children around 0,0. */
export const Card: React.FC<Kids & { x: number; y: number; w: number; h: number; color?: string; s?: number; r?: number }> = ({ x, y, w, h, color = C.white, s = 1, r = 0, children }) => { const f = useFaces(color);
  return <At x={x} y={y} s={s} r={r}><rect x={-w / 2 + 8} y={-h / 2 + 12} width={w} height={h} rx={26} fill="#0c0f22" opacity={0.18} /><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={26} fill={f.front} stroke={f.line} strokeWidth={f.lw} />{children}</At>; };
/** Magnifying glass, centre of the lens at x,y. Children show inside the lens around 0,0. */
export const Magnifier: React.FC<Kids & { x: number; y: number; r?: number; s?: number }> = ({ x, y, r = 170, s = 1, children }) => { const id = useClip(), n = useNeon();
  return <At x={x} y={y} s={s}><line x1={r * 0.72} y1={r * 0.72} x2={r * 1.5} y2={r * 1.5} stroke={C.orange} strokeWidth={44} strokeLinecap="round" /><clipPath id={id}><circle r={r} /></clipPath><circle r={r} fill={n ? "#141a3a" : "#fff"} /><g clipPath={`url(#${id})`}>{children}</g><circle r={r} fill="none" stroke={n ? C.sky : C.dark} strokeWidth={22} /></At>; };
export const Lock: React.FC<{ x: number; y: number; s?: number; open?: number; color?: string }> = ({ x, y, s = 1, open = 0, color = C.yellow }) => <At x={x} y={y} s={s}><path d={`M-44 -86 V-134 a44 44 0 0 1 88 0 V-86`} transform={`translate(0 ${-34 * open}) rotate(${-14 * open} -44 -86)`} fill="none" stroke={C.grey} strokeWidth={22} strokeLinecap="round" /><Box x={0} y={0} w={150} h={110} d={34} color={color} shadow={false}><circle cx={75} cy={48} r={15} fill={C.ink} /><rect x={68} y={52} width={14} height={34} rx={6} fill={C.ink} /></Box></At>;
export const Gear: React.FC<{ x: number; y: number; r?: number; t: number; speed?: number; color?: string }> = ({ x, y, r = 80, t, speed = 0.3, color = C.grey }) => { const f = useFaces(color);
  return <At x={x} y={y} r={t * speed * 360}>{Array.from({ length: 8 }, (_, i) => <rect key={i} x={-r * 0.17} y={-r * 1.22} width={r * 0.34} height={r * 0.5} rx={6} fill={f.front} stroke={f.line} strokeWidth={f.lw} transform={`rotate(${i * 45})`} />)}<circle r={r} fill={f.front} stroke={f.line} strokeWidth={f.lw} /><circle r={r * 0.4} fill={f.side} /></At>; };
/** Signal strength bars, bottom centre. level 0..n. */
export const Bars: React.FC<{ x: number; y: number; level: number; n?: number; s?: number; color?: string }> = ({ x, y, level, n = 4, s = 1, color = C.green }) => <At x={x} y={y} s={s}>{Array.from({ length: n }, (_, i) => { const h = 34 + i * 30; return <rect key={i} x={(i - n / 2) * 42 + 5} y={-h} width={32} height={h} rx={7} fill={mix("#9aa3bd", color, clamp(level - i))} />; })}</At>;
/** Progress / load bar, centre anchored. */
export const Meter: React.FC<{ x: number; y: number; w?: number; h?: number; p: number; color?: string }> = ({ x, y, w = 500, h = 54, p, color = C.green }) => <g><rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill="#1a1e36" /><rect x={x - w / 2 + 7} y={y - h / 2 + 7} width={Math.max(h - 14, (w - 14) * clamp(p))} height={h - 14} rx={h / 2 - 7} fill={color} /></g>;
/** Clock, centre anchored. time in hours. */
export const Clock: React.FC<{ x: number; y: number; r?: number; time: number }> = ({ x, y, r = 110, time }) => { const n = useNeon(), k = n ? "#fff" : C.ink; return <At x={x} y={y}><circle r={r} fill={n ? "#141a3a" : "#fff"} stroke={n ? C.sky : C.dark} strokeWidth={16} />{Array.from({ length: 12 }, (_, i) => <line key={i} y1={-r * 0.76} y2={-r * 0.64} stroke={k} strokeWidth={6} transform={`rotate(${i * 30})`} />)}<line y2={-r * 0.42} stroke={k} strokeWidth={14} strokeLinecap="round" transform={`rotate(${time * 30})`} /><line y2={-r * 0.6} stroke={C.red} strokeWidth={9} strokeLinecap="round" transform={`rotate(${time * 360})`} /></At>; };
/** Simple cloud, centre anchored. */
export const Cloud: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = C.white }) => { const f = useFaces(color); return <At x={x} y={y} s={s}><path d="M-130 50 a55 55 0 0 1 6 -108 a80 80 0 0 1 150 -22 a62 62 0 0 1 92 58 a38 38 0 0 1 4 72 Z" fill={f.front} stroke={f.line} strokeWidth={f.lw} strokeLinejoin="round" /></At>; };
/** Envelope / message / data packet, centre anchored, for Ride. */
export const Packet: React.FC<{ s?: number; color?: string; label?: string; x?: number; y?: number }> = ({ s = 1, color = C.orange, label, x = 0, y = 0 }) => <At x={x} y={y} s={s}><Box x={0} y={45} w={90} h={90} d={40} color={color} shadow={false}>{label && <g transform="translate(45 45)"><Txt size={56} maxW={78} color={C.white}>{label}</Txt></g>}</Box></At>;
export { lerp, lighten };
