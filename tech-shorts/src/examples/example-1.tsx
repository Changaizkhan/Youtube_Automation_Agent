// EXAMPLE 1 (light look). Not an episode: a model of how scenes are written.
// Preview: node scripts/sheet.mjs example-1
// Things to copy: one component per line, ONE idea per scene, big props, every move tied to a word with at()/on()/popAt(),
// the main prop already there at t=0, people reacting, and the same phone and colours all the way through.
import React from "react";
import { Arrow, At, Bars, Box, Bubble, Burst, C, Camera, Check, Cube, FLOOR, Label, Packet, Person, Phone, Ride, Server, Signal, Txt, World, fakeTiming, lerp, pop, prog, pulse, rand, shake, useScene, wave, type EpisodeDef, type Pt } from "../kit";

export const lines = [
  "Your phone shows four full bars, but the video still won't load. Why?",
  "You're in a packed stadium, holding it up like that helps.",
  "Those bars only measure how loud the tower sounds to your phone.",
  "But the tower has to share its time with everybody there.",
  "So your video gets chopped into tiny boxes that wait in line.",
  "Fewer people, shorter line, and suddenly it plays.",
];

// Shared pieces: define a prop once, use it in several scenes, so the video feels like one world.
const Video: React.FC<{ t: number; p?: number }> = ({ t, p = 0 }) => <g>
  <rect y={120} width={302} height={230} fill="#20243c" />
  {p < 1 ? <At x={151} y={235} r={t * 300}><path d="M0 -48 A48 48 0 1 1 -48 0" fill="none" stroke="#fff" strokeWidth={15} strokeLinecap="round" /></At> : <path d="M122 182 L212 235 L122 288 Z" fill="#fff" />}
  <rect x={20} y={376} width={262} height={18} rx={9} fill="#d3d9ec" /><rect x={20} y={376} width={Math.max(18, 262 * p)} height={18} rx={9} fill={C.red} />
  {[0, 1, 2].map((i) => <rect key={i} x={20} y={424 + i * 44} width={[240, 200, 150][i]} height={22} rx={11} fill="#d3d9ec" />)}
</g>;
const Tower: React.FC<{ x: number; y: number; t: number; s?: number }> = ({ x, y, t, s = 1 }) => <At x={x} y={y} s={s}>
  <path d="M-85 0 L-16 -470 H16 L85 0 M-66 -120 H66 M-50 -240 H50 M-66 -120 L50 -240 M66 -120 L-50 -240" fill="none" stroke={C.dark} strokeWidth={18} strokeLinejoin="round" />
  <Box x={0} y={-460} w={120} h={70} d={40} color={C.red} shadow={false} />
  <circle cx={0} cy={-560} r={14 + wave(t, 1, 3)} fill={C.yellow} />
</At>;

// 0. The hook: a contradiction you can see in one frame.
const S0: React.FC = () => {
  const { t, at, on, popAt } = useScene(), stuck = at("won't");
  return <><World bg="sky" />
    <Camera zoom={lerp(1.08, 1, prog(t, 0, 0.6)) + on("why", 0.3) * 0.05}>
      <Phone x={420 + shake(t, stuck)} y={1240} w={470} h={910}><g transform="scale(1.46)"><Video t={t} p={0.08} /></g></Phone>
      <Bars x={850} y={620} level={4 * prog(t, 0, 0.5)} s={1.7 + pulse(t, at("four"), 0.4) * 0.3} />
      <Label x={850} y={700} s={popAt("full")} size={70} color={C.green}>FULL</Label>
      <Label x={830} y={960} s={popAt("won't")} size={66} color={C.red} r={-5}>stuck</Label>
      <At x={850} y={1140} s={popAt("why")}><Txt size={260} color={C.ink}>?</Txt></At>
    </Camera></>;
};
// 1. Put the viewer in the problem, with people.
const S1: React.FC = () => {
  const { t, on, popAt } = useScene(), up = on("holding", 0.5);
  return <><World bg="peach" />
    {Array.from({ length: 18 }, (_, i) => { const row = Math.floor(i / 6), x = 105 + (i % 6) * 175 + (row % 2) * 60;
      return <Person key={i} x={x} y={820 + row * 95 + wave(t, 1.3, 7, rand(i))} s={0.62} t={t} seed={i} shirt={[C.red, C.yellow, C.teal, C.purple, C.orange][i % 5]} armR={150 + wave(t, 1.3, 20, rand(i))} armL={150 - wave(t, 1.1, 20, rand(i, 3))} />; })}
    <Person x={500} y={1320} s={1.5} t={t} shirt={C.blue} mood="confused" armL={20} armR={lerp(80, 165, up)} holdR={<Phone x={0} y={60} w={110} h={210}><Bars x={41} y={70} level={4} n={3} s={0.6} /></Phone>} />
    <Bubble x={330} y={640} s={popAt("helps")} size={62} side={0}>{"Come on..."}</Bubble></>;
};
// 2. The mechanism, first half: draw the invisible thing.
const S2: React.FC = () => {
  const { t, on, popAt } = useScene();
  return <><World bg="sky" />
    <Tower x={250} y={FLOOR} t={t} s={1.35} />
    <Signal x={300} y={530} t={t} dir={25} color={C.blue} reach={420} spread={34} n={4} />
    <Phone x={800} y={FLOOR + 40} w={270} h={520}><g transform="translate(121 330) scale(1.1)"><Bars x={0} y={0} level={4 * on("bars", 0.5)} /></g></Phone>
    <Label x={700} y={400} s={popAt("loud")} size={76} color={C.yellow}>how LOUD</Label>
    <Label x={700} y={520} s={popAt("phone")} size={52}>not how fast</Label></>;
};
// 3. Second half: show sharing as a spotlight that hops from person to person.
const S3: React.FC = () => {
  const { t, at, on, popAt } = useScene(), xs = [130, 335, 540, 745, 950], start = at("share"), turn = t < start ? 2 : Math.floor((t - start) * 5) % 5;
  return <><World bg="mint" />
    <Tower x={540} y={840} t={t} s={0.95} />
    {xs.map((x, i) => <g key={i}>{i === turn && <path d={`M520 330 L${x - 85} 1230 H${x + 85} L560 330 Z`} fill={C.yellow} opacity={0.55} />}<Person x={x} y={1230} s={0.82} t={t} seed={i} shirt={[C.red, C.purple, C.blue, C.orange, C.teal][i]} mood={i === turn ? "happy" : "neutral"} armR={i === turn ? 150 : 14} /></g>)}
    <Label x={540} y={1320} s={popAt("everybody")} size={58} color={C.ink}>one turn each</Label>
    {on("time") > 0 && <Burst x={xs[turn]} y={960} p={((t - start) * 5) % 1} r={110} />}</>;
};
// 4. A queue: the picture that explains the whole video.
const S4: React.FC = () => {
  const { t, at, popAt } = useScene(), cut = at("chopped"), k = prog(t, cut, 0.5), path: Pt[] = [[150, 1130], [900, 1130]];
  return <><World bg="sand" />
    <At x={300} y={620} s={1 - k}><Box x={0} y={150} w={360} h={300} color={C.blue}><path d="M140 80 L250 150 L140 220 Z" fill="#fff" /></Box></At>
    {Array.from({ length: 9 }, (_, i) => { const cx = 180 + (i % 3) * 120, cy = 560 + Math.floor(i / 3) * 105, m = prog(t, cut + 0.5 + i * 0.09, 0.5), q = 0.98 - i * 0.12 + Math.max(0, t - cut - 1.3) * 0.03;
      return k > 0 && <At key={i} x={lerp(cx, lerp(path[0][0], path[1][0], q), m)} y={lerp(cy, 1130, m) - Math.sin(m * Math.PI) * 90} s={k}><Packet s={0.92} color={i % 2 ? C.orange : C.red} label={String(i + 1)} /></At>; })}
    <Server x={880} y={920} w={250} h={420} t={t} />
    <Arrow pts={[[700, 1255], [960, 1255]]} p={prog(t, at("wait"), 0.5)} color={C.ink} />
    <Label x={400} y={1255} s={popAt("line")} size={62} color={C.purple}>the line</Label></>;
};
// 5. Pay-off: the same phone as scene 0, now working. It mirrors the first frame, so the loop feels neat.
const S5: React.FC = () => {
  const { t, at, on, popAt } = useScene(), go = at("suddenly");
  return <><World bg="mint" />
    {[0, 1, 2, 3, 4, 5].map((i) => <Cube key={i} x={840 + on("fewer", 0.8) * (i > 1 ? 420 : 0)} y={1210 - i * 92} s={84} h={62} color={[C.orange, C.red][i % 2]} />)}
    <Phone x={420} y={1240} w={470} h={910}><g transform="scale(1.46)"><Video t={t} p={t < go ? 0.08 : lerp(0.3, 1.02, prog(t, go, 0.5))} /></g></Phone>
    <Ride pts={[[800, 1000], [480, 760]]} k={prog(t, at("shorter"), 0.5)} s={1 - prog(t, at("shorter") + 0.4, 0.2)}><Packet color={C.orange} /></Ride>
    <Check x={650} y={390} s={popAt("plays")} size={190} />
    <Burst x={650} y={390} p={prog(t, at("plays"), 0.5, (k) => k)} r={190} />
    <Label x={840} y={790} s={pop(t, at("line"))} size={58}>short line</Label></>;
};

export default { id: "example-1", timing: fakeTiming(lines), scenes: [S0, S1, { scene: S2, enter: "slide" }, S3, { scene: S4, enter: "drop" }, S5] } satisfies EpisodeDef;
