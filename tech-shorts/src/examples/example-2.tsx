// EXAMPLE 2 (neon + progress + chapters). Not an episode.
// Preview: node scripts/sheet.mjs example-2
// Things to copy: a machine drawn from plain boxes, letters that change with the words, camera moves on the twist, a close-up with Dim.
import React from "react";
import { Arrow, At, Box, Burst, C, Camera, Card, Check, Cross, Dim, FLOOR, Gear, Label, Lock, Person, Ride, Screen, Server, Txt, World, clamp, fakeTiming, lerp, prog, pulse, rand, shake, useScene, wave, type EpisodeDef } from "../kit";

export const lines = [
  "A good website can check your password without knowing it. How?",
  "You type it in, and it drops into a scrambling machine.",
  "Out comes a long code, and only that code gets saved.",
  "But here's the twist. The machine has no reverse gear.",
  "Next time, it scrambles again and just compares the two codes.",
];
const HEX = "0123456789abcdef";
const code = (seed: number, n = 8) => Array.from({ length: n }, (_, i) => HEX[Math.floor(rand(seed * 31 + i) * 16)]).join("");

const Machine: React.FC<{ x: number; y: number; t: number; busy: number; dead?: boolean }> = ({ x, y, t, busy, dead }) => <g transform={`translate(${wave(t, 14, 4 * busy)} 0)`}>
  <Box x={x} y={y - 370} w={170} h={70} d={70} color={C.sky} open={0.6} shadow={false} />
  <Box x={x} y={y} w={520} h={370} d={110} color={C.purple}>
    <Gear x={160} y={170} r={74} t={t} speed={dead ? 0 : 0.15 + busy * 0.8} color={C.yellow} /><Gear x={320} y={210} r={58} t={-t} speed={dead ? 0 : 0.2 + busy} color={C.pink} />
    <rect x={400} y={60} width={90} height={26} rx={13} fill="#0c0f22" /><circle cx={420} cy={73} r={9} fill={busy ? C.green : "#4a4f78"} />
  </Box></g>;

const S0: React.FC = () => {
  const { t, at, on, popAt } = useScene();
  return <><World bg="night" /><Camera zoom={lerp(1.1, 1, prog(t, 0, 0.6))}>
    <Screen x={540} y={FLOOR + 40} w={880} h={620}>
      <Txt x={422} y={110} size={70} color="#fff">Log in</Txt>
      <rect x={90} y={190} width={664} height={130} rx={24} fill="#1c2350" stroke={C.sky} strokeWidth={5} />
      {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={150 + i * 62} cy={255} r={18 + pulse(t, at("password") + i * 0.04, 0.25) * 10} fill="#fff" />)}
      <rect x={250} y={390} width={344} height={110} rx={28} fill={C.teal} /><Txt x={422} y={445} size={62} color="#fff">Enter</Txt>
    </Screen>
    <Check x={900} y={440} s={popAt("check")} size={180} />
    <Label x={420} y={360} s={popAt("without")} size={80} color={C.red} r={-3}>never saw it</Label>
    <At x={900} y={680} s={on("how", 0.3)}><Txt size={240} color={C.yellow}>?</Txt></At>
  </Camera></>;
};
const S1: React.FC = () => {
  const { t, at, on } = useScene(), d = at("drops"), k = prog(t, d, 0.55, (x) => x * x), busy = clamp((t - d - 0.5) * 4);
  return <><World bg="night" />
    <Machine x={600} y={FLOOR + 40} t={t} busy={busy} />
    <Person x={190} y={FLOOR + 60} s={1.05} t={t} shirt={C.orange} mood={busy ? "shocked" : "happy"} face={0.8} armR={lerp(20, 130, on("type"))} />
    {k < 1 && <Ride pts={[[600, 420], [600, 800]]} k={k} s={1 - k * 0.45}><Label x={0} y={0} size={84} color={C.teal} mono>sunshine</Label></Ride>}
    <Label x={600} y={330} s={on("scrambling", 0.3)} size={64} color={C.yellow}>scrambler</Label></>;
};
const S2: React.FC = () => {
  const { t, at, on, popAt } = useScene(), o = on("code", 0.5), go = prog(t, at("saved") - 0.35, 0.5), txt = code(4).split("").map((c, i) => (t > at("long") + i * 0.05 ? c : HEX[Math.floor(rand(Math.floor(t * 24), i) * 16)])).join("");
  return <><World bg="night" />
    <Machine x={330} y={FLOOR + 40} t={t} busy={1 - o} />
    <Server x={880} y={FLOOR + 40} w={250} h={560} t={t} />
    <Ride pts={[[340, 640], [430, 480], [880, 480], [880, 700]]} k={0.3 * o + 0.7 * go} s={lerp(0.5, 1, o) * lerp(1, 0.5, go)}><Label x={0} y={0} size={92} color={C.teal} mono>{txt}</Label></Ride>
    <Lock x={870} y={500} s={popAt("saved") * 1.2} />
    <Label x={330} y={340} s={popAt("only")} size={60} color={C.ink}>no password kept</Label></>;
};
const S3: React.FC = () => {
  const { t, at, on, popAt } = useScene(), z = on("twist", 0.6), no = at("no");
  return <><World bg="night" /><Camera x={lerp(540, 510, z)} y={lerp(800, 900, z)} zoom={lerp(1, 1.18, z)} dx={shake(t, no, 16)}>
    <Machine x={510} y={FLOOR + 40} t={t} busy={0} dead={t > no} />
    <Dim o={z * 0.25} />
    <Arrow pts={[[860, 760], [860, 560], [220, 560], [220, 760]]} p={on("machine", 0.7)} color={C.sky} w={22} />
    <Cross x={540} y={560} s={popAt("no")} size={210} />
    <Label x={540} y={1090} s={popAt("reverse")} size={78} color={C.red}>no way back</Label>
  </Camera></>;
};
const S4: React.FC = () => {
  const { t, at, on, popAt } = useScene(), c = at("compares"), m = prog(t, c, 0.45), hit = c + 0.42, a = code(4);
  return <><World bg="night" />
    {[["typed today", -1, C.orange], ["saved", 1, C.teal]].map(([name, side, col], i) => <Card key={i} x={540} y={i ? lerp(990, 850, m) : lerp(500, 660, m)} w={800} h={180} color={col as string} s={i ? 1 : Math.max(0.6, on("scrambles", 0.4))}><Txt size={112} mono color="#fff">{a}</Txt><Label x={-230} y={(side as number) * 118} size={50} color={C.ink}>{name as string}</Label></Card>)}
    <Burst x={540} y={755} p={prog(t, hit, 0.6, (k) => k)} r={420} n={14} />
    <Check x={900} y={755} s={popAt("two") * (1 + pulse(t, hit, 0.3) * 0.2)} size={190} />
    <Label x={540} y={1240} s={popAt("codes")} size={84} color={C.green}>same = you</Label></>;
};
export default { id: "example-2", timing: fakeTiming(lines), neon: true, progress: true, chapters: true, chapterList: [[0, "The mystery"], [1, "The machine"], [3, "The twist"]], scenes: [S0, S1, S2, S3, { scene: S4, enter: "slide" }] } satisfies EpisodeDef;
