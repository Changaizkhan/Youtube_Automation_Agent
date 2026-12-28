// e01: Is the price actually inside the barcode?
import React from "react";
import timing from "../timing/e01.json";
import { Arrow, At, Box, Bubble, Burst, C, Camera, Card, Check, Counter, Cross, FLOOR, Flash, Label, Person, Ride, Screen, Server, Strike, Txt, World, clamp, lerp, linear, prog, pulse, shake, useScene, wave, type EpisodeDef } from "../kit";

// ---- shared props -------------------------------------------------------------------------------
const ID = "012345678905", DELI = "212345006405"; // both are valid 12-digit codes
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const encode = (c: string) => "101" + [...c.slice(0, 6)].map((d) => L[+d]).join("") + "01010" + [...c.slice(6)].map((d) => [...L[+d]].map((b) => (b === "1" ? "0" : "1")).join("")).join("") + "101";
/** Real barcode stripes, centred on x,y. */
const Stripes: React.FC<{ x: number; y: number; w: number; h: number; code?: string; panel?: boolean }> = ({ x, y, w, h, code = ID, panel = true }) => {
  const m = w / 95, runs = [...encode(code).matchAll(/1+/g)];
  return <g transform={`translate(${x - w / 2} ${y - h / 2})`}>
    {panel && <rect x={-w * 0.07} y={-w * 0.06} width={w * 1.14} height={h + w * 0.12} rx={w * 0.03} fill="#fff" />}
    {runs.map((r) => <rect key={r.index} x={r.index! * m} y={0} width={r[0].length * m} height={h} fill={C.ink} />)}
  </g>;
};
const BULBS = [C.yellow, C.red, C.sky, C.pink, C.orange];
const Bulb: React.FC<{ x: number; y: number; s?: number; color: string; lit?: number }> = ({ x, y, s = 1, color, lit = 0 }) => <At x={x} y={y} s={s}>
  <circle cy={30} r={44} fill={color} opacity={0.4 * lit} /><rect x={-10} y={-8} width={20} height={20} rx={4} fill={C.dark} /><path d="M-15 12 H15 Q24 38 0 58 Q-24 38 -15 12 Z" fill={color} /></At>;
/** THE box: teal, string lights on the front, barcode at the bottom right. */
const LightBox: React.FC<{ x: number; y: number; w: number; t: number; lit?: number; shadow?: boolean }> = ({ x, y, w, t, lit = 0.6, shadow = true }) => <Box x={x} y={y} w={w} h={w * 0.8} d={w * 0.17} color={C.teal} shadow={shadow}>
  <g transform={`scale(${w / 640})`}>
    <path d="M0 40 Q160 110 320 60 T640 50" fill="none" stroke={C.dark} strokeWidth={9} />
    {[70, 195, 320, 445, 570].map((bx, i) => <Bulb key={i} x={bx} y={[68, 84, 62, 46, 40][i]} s={1.25} color={BULBS[i]} lit={lit * (0.6 + wave(t, 1.2, 0.4, i / 5))} />)}
    <Bulb x={98} y={270} s={2.4} color={C.yellow} lit={lit} />
    <Stripes x={390} y={335} w={370} h={220} />
  </g></Box>;
const Price: React.FC<{ x: number; y: number; s?: number; top: string; price: string; color: string; strike?: number }> = ({ x, y, s = 1, top, price, color, strike = 0 }) => <Card x={x} y={y} w={310} h={250} s={s} color={color}>
  <Txt y={-74} size={56} color="#fff">{top}</Txt><Txt y={34} size={140} color="#fff">{price}</Txt><Strike x={0} y={34} w={250} p={strike} color={C.ink} /></Card>;
const LastWeek: React.FC<{ y?: number; s?: number; strike?: number }> = ({ y = 480, s, strike }) => <Price x={225} y={y} s={s} strike={strike} top="last week" price="$10" color={C.red} />;
const Today: React.FC<{ y?: number; s?: number }> = ({ y = 480, s }) => <Price x={855} y={y} s={s} top="today" price="$5" color={C.green} />;
const Hand: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => <At x={x} y={y} s={s}><rect x={-24} y={-32} width={48} height={64} rx={22} fill="#f2b98d" /><path d="M-22 -8 H4 M-22 12 H4" stroke="#c98f68" strokeWidth={5} strokeLinecap="round" /></At>;
type Mood = React.ComponentProps<typeof Person>["mood"];
/** The first and the last picture of the video: the shopper behind the box. */
const Hero: React.FC<{ t: number; mood: Mood; lit?: number }> = ({ t, mood, lit }) => <>
  <Person x={540} y={1205} s={1.7} t={t} shirt={C.blue} mood={mood} armL={30} armR={30} />
  <LightBox x={520} y={1300} w={620} t={t} lit={lit} /><Hand x={212} y={1090} s={1.5} /><Hand x={862} y={1060} s={1.5} /></>;
/** Checkout scanner; its glass window is on top. */
const Scanner: React.FC<{ x: number; y: number; w?: number; h?: number; on?: number }> = ({ x, y, w = 520, h = 170, on = 1 }) => <Box x={x} y={y} w={w} h={h} d={90} color={C.dark}>
  <path d={`M50 -8 L84 -33 H${w + 8} L${w - 26} -8 Z`} fill={C.red} opacity={0.35 + 0.65 * on} /><circle cx={56} cy={h / 2} r={16} fill={on > 0.5 ? C.green : "#59607f"} /><rect x={w - 190} y={h / 2 - 12} width={130} height={24} rx={12} fill="#59607f" /></Box>;
const cell = (i: number) => 100 + i * 80; // centre of digit i in a full-width row

// ---- scenes -------------------------------------------------------------------------------------
// 0. The contradiction: same box, two prices.
const S0: React.FC = () => {
  const { t, at, said, on, popAt } = useScene();
  return <><World bg="sky" /><Camera zoom={1 + pulse(t, at("stripes"), 0.5) * 0.03 + on("how", 0.3) * 0.03}>
    <Hero t={t} mood={said("cheaper") ? "confused" : "happy"} />
    <LastWeek strike={on("cheaper", 0.3)} /><Today s={popAt("cheaper")} />
    <At x={540} y={345} s={popAt("how")}><Txt size={240} color={C.ink}>?</Txt></At>
  </Camera></>;
};
// 1. The shop.
const S1: React.FC = () => {
  const { t, at, on, popAt } = useScene(), lit = on("lights", 0.3);
  return <><World bg="peach" />
    <path d="M-20 260 Q270 390 540 290 T1100 270" fill="none" stroke={C.dark} strokeWidth={10} />
    {[60, 210, 370, 540, 710, 870, 1020].map((x, i) => <Bulb key={i} x={x} y={[290, 330, 334, 292, 264, 260, 268][i]} s={1.5} color={BULBS[i % 5]} lit={0.3 + 0.7 * lit} />)}
    <Label x={540} y={480} s={1 + pulse(t, at("sale"), 0.4) * 0.15} size={170} color={C.red}>SALE</Label>
    {[-1, 1].map((d, i) => <g key={d}><Person x={540 + d * 370} y={1150} s={1.05} t={t} seed={i + 4} shirt={[C.purple, C.orange][i]} hair={["#7a4a2a", "#20202c"][i]} long={i === 0} armL={i ? 80 : 12} armR={i ? 12 : 80} face={-d} />
      <Box x={540 + d * 330} y={1060} w={170} h={120} d={40} color={[C.yellow, C.pink][i]} shadow={false}><rect x={73} width={24} height={120} fill="#fff" /></Box></g>)}
    <Person x={540} y={1340} s={1.65} t={t} shirt={C.blue} mood="happy" />
    <g transform={`translate(0 ${-pulse(t, at("holding"), 0.5) * 40})`}><LightBox x={525} y={1300} w={440} t={t} lit={lit} shadow={false} /><Hand x={306} y={1150} s={1.4} /><Hand x={768} y={1125} s={1.4} /></g>
    <Label x={840} y={620} s={popAt("after-holiday")} size={84} color={C.yellow} r={6}>-50%</Label></>;
};
// 2. The checkout.
const S2: React.FC = () => {
  const { t, at, said, on, popAt } = useScene(), beep = at("Beep"), x = lerp(250, 420, prog(t, at("slide"), beep - at("slide")));
  return <><World bg="lilac" />
    <Person x={330} y={1245} s={1.5} t={t} shirt={C.blue} mood={said("Five") ? "shocked" : "neutral"} face={0.6} />
    <Screen x={800} y={1120} w={400} h={330}><Txt x={182} y={76} size={56}>total</Txt><Txt x={182} y={196} size={said("Five") ? 150 : 100} color={said("Five") ? C.green : C.grey}>{said("Five") ? "$5" : "---"}</Txt></Screen>
    <Counter y={1365} h={230} />
    <path d="M250 1130 L292 1100 H640 L598 1130 Z" fill={C.dark} /><path d="M280 1124 L310 1105 H606 L580 1124 Z" fill={C.red} />
    <LightBox x={x} y={1116} w={290} t={t} shadow={false} />
    {said("Beep") && <path d="M290 1116 H560 V890 H290 Z" fill={C.red} opacity={pulse(t, beep, 0.35) * 0.5} />}
    <Burst x={440} y={1000} p={prog(t, beep, 0.5, linear)} r={260} />
    <Today y={400} s={popAt("Five")} /><LastWeek y={400} s={popAt("Last")} />
    {!said("Five") && <Label x={540} y={440} size={130} s={popAt("Beep")} color={C.yellow}>beep!</Label>}
    <Flash t={t} at={beep} color={C.red} dur={0.2} /></>;
};
// 3. Light sweeps over the stripes.
const S3: React.FC = () => {
  const { t, at, on } = useScene(), go = on("throws", 0.3), k = 0.5 - 0.5 * Math.cos(Math.max(0, t - at("throws")) * 5), px = lerp(385, 805, k);
  return <><World bg="sand" />
    <LightBox x={490} y={890} w={760} t={t} lit={0.3} />
    <Scanner x={510} y={1355} w={620} h={190} on={go} />
    {go > 0 && <g opacity={go}><path d={`M480 1145 H590 L${px + 42} ${lerp(1145, 545, go)} H${px - 42} Z`} fill={C.red} opacity={0.4} /><path d={`M522 1145 H548 L${px + 9} ${lerp(1145, 545, go)} H${px - 9} Z`} fill={C.red} /></g>}
    <Burst x={px} y={600} p={go >= 1 ? (t * 3) % 1 : 0} r={90} /></>;
};
// 4. Close-up: dark eats light, white returns it.
const DARK = [[80, 200], [420, 120], [720, 280]], WHITE = [350, 630];
const S4: React.FC = () => {
  const { t, at, said, on, popAt } = useScene(), soak = on("soak", 0.45), hop = on("bounce", 0.6), g = 0.75 + wave(t, 2, 0.25);
  return <><World bg="mint" />
    <Box x={530} y={810} w={940} h={430} d={60} color={C.white}>{DARK.map(([x, w]) => <g key={x}><rect x={x - 60} width={w} height={430} fill={C.ink} /><ellipse cx={x - 60 + w / 2} cy={400} rx={w * 0.42} ry={100 * soak} fill={C.red} opacity={0.55 * soak * (said("White") ? 0.4 : g)} /></g>)}</Box>
    <Scanner x={510} y={1355} w={760} h={150} />
    {DARK.map(([x, w]) => <Arrow key={x} pts={[[x + w / 2, 1160], [x + w / 2, 770]]} p={Math.max(0.35, soak)} color={C.red} w={24} />)}
    {WHITE.map((x) => <g key={x}><Arrow pts={[[x - 22, 1160], [x - 22, 790]]} p={on("White", 0.35)} color={C.red} w={16} head={false} /><Arrow pts={[[x - 22, 790], [x + 32, 790], [x + 32, 1130]]} p={hop} color={C.orange} w={24} /><Burst x={x} y={790} p={prog(t, at("bounce"), 0.5, linear)} r={110} /></g>)}
    <Label x={300} y={300} s={popAt("soak")} size={64} color={C.ink}>eats light</Label>
    <Label x={760} y={300} s={popAt("bounce")} size={64} color={C.orange}>sends it back</Label></>;
};
// 5. The sensor turns flashes into widths.
const RUNS = [1, 1, 1, 2, 3, 1, 1, 2, 1, 1, 4, 1, 2, 1, 1]; // bar, gap, bar, ...
const UNIT = 880 / RUNS.reduce((a, b) => a + b, 0), EDGE = RUNS.map((_, i) => 100 + UNIT * RUNS.slice(0, i).reduce((a, b) => a + b, 0));
const S5: React.FC = () => {
  const { t, at, said, on, popAt } = useScene(), k = prog(t, at("reads"), at("skinny") - at("reads"), linear), x = lerp(100, 980, k), here = EDGE.findLastIndex((e) => x >= e), flash = here % 2 === 1;
  const hot = (i: number) => (i === 6 && said("skinny")) || (i === 10 && said("fat"));
  const wave5 = EDGE.map((e, i) => `${i ? "V" : "M100 "}${i % 2 ? 790 : 900} H${e + RUNS[i] * UNIT}`).join(" ");
  return <><World bg="lilac" />
    <rect x={62} y={262} width={956} height={420} rx={24} fill="#fff" />
    {RUNS.map((r, i) => i % 2 === 0 && <rect key={i} x={EDGE[i]} y={292} width={r * UNIT} height={360} fill={hot(i) ? [C.pink, C.purple][i === 10 ? 1 : 0] : C.ink} />)}
    <clipPath id="e01-sig"><rect x={80} y={740} width={x - 80 + 8} height={200} /></clipPath>
    <rect x={62} y={740} width={956} height={210} rx={24} fill={C.dark} /><g clipPath="url(#e01-sig)"><path d={wave5} fill="none" stroke={C.yellow} strokeWidth={14} strokeLinejoin="round" /></g>
    {k < 1 && <rect x={x - 7} y={262} width={14} height={690} fill={C.red} />}
    <Label x={350} y={1035} s={popAt("skinny")} size={76} color={C.pink}>1 wide</Label>
    <Label x={730} y={1035} s={popAt("fat")} size={76} color={C.purple}>4 wide</Label>
    <Box x={520} y={1355} w={460} h={210} d={70} color={C.green}><circle cx={120} cy={105} r={74} fill={C.dark} /><circle cx={120} cy={105} r={50} fill={flash && k < 1 ? C.yellow : "#59607f"} /><Txt x={325} y={105} size={70} color="#fff">sensor</Txt></Box>
    {flash && k < 1 && k > 0 && <Burst x={180 + 230} y={1250} p={0.45} r={120} />}</>;
};
// 6. Stripes become twelve digits.
const S6: React.FC = () => {
  const { t, at, on, popAt } = useScene(), n = at("numbers"), go = at("twelve");
  return <><World bg="sky" />
    <Stripes x={540} y={470} w={840} h={370} />
    {[...ID].map((d, i) => { const k = prog(t, at("widths") + i * 0.07, 0.4), b = pulse(t, go + i * 0.04, 0.3);
      return <At key={i} x={cell(i)} y={lerp(640, 830, k) - b * 34} s={k}><Card x={0} y={0} w={72} h={120} color={C.yellow}><Txt size={82} mono>{d}</Txt></Card></At>; })}
    <Person x={210} y={1350} s={0.98} t={t} shirt={C.blue} mood={t > n ? "happy" : "neutral"} face={0.6} armR={lerp(12, 145, on("spell"))} />
    <LightBox x={790} y={1350} w={300} t={t} />
    <Label x={650} y={985} s={popAt("twelve")} size={92} color={C.purple}>count: 12</Label></>;
};
// 7. What the digits point to.
const S7: React.FC = () => {
  const { t, at, said, on, popAt } = useScene();
  const col = (i: number) => (i < 6 ? (said("company") ? C.purple : C.white) : i < 11 ? (said("product") ? C.orange : C.white) : said("one") ? C.green : C.white);
  return <><World bg="peach" />
    {[...ID].map((d, i) => <Card key={i} x={cell(i)} y={340 - pulse(t, at(i < 6 ? "company" : i < 11 ? "product" : "one"), 0.4) * 26} w={74} h={136} color={col(i)}><Txt size={86} mono color={col(i) === C.white ? C.ink : "#fff"}>{d}</Txt></Card>)}
    <Arrow pts={[[300, 440], [260, 640]]} p={on("company", 0.35)} color={C.purple} />
    <Arrow pts={[[740, 440], [640, 790]]} p={on("product", 0.35)} color={C.orange} />
    <Arrow pts={[[980, 440], [960, 540]]} p={on("one", 0.3)} color={C.green} />
    <g><Box x={170} y={850} w={64} h={150} d={30} color={C.grey} shadow={false} /><Box x={245} y={1170} w={320} h={360} d={80} color={C.purple}>{[0, 1, 2, 3].map((i) => <rect key={i} x={40 + (i % 2) * 135} y={50 + Math.floor(i / 2) * 110} width={105} height={76} rx={8} fill={C.yellow} />)}<rect x={120} y={270} width={80} height={90} fill={C.dark} /></Box></g>
    <LightBox x={640} y={1170} w={350} t={t} />
    <Check x={940} y={650} s={popAt("catch")} size={170} />
    <Label x={265} y={1290} s={popAt("company")} size={62} color={C.purple}>who made it</Label>
    <Label x={690} y={1290} s={popAt("product")} size={62} color={C.orange}>what it is</Label></>;
};
// 8. The register asks the store's computer.
const S8: React.FC = () => {
  const { t, at, said, on, popAt } = useScene(), a = at("asks"), k = prog(t, a, at("What") - a), back8 = on("cost", 0.6);
  return <><World bg="mint" />
    <Server x={840} y={1200} w={280} h={640} t={t} busy={said("computer") ? 2 : 1} />
    <Label x={735} y={390} s={1} size={66}>store computer</Label>
    <Screen x={300} y={1190} w={450} h={350}><Txt x={207} y={80} size={56}>price</Txt><Txt x={207} y={205} size={150} color={back8 >= 1 ? C.green : C.grey}>{back8 >= 1 ? "$5" : "?"}</Txt></Screen>
    <LightBox x={290} y={1365} w={210} t={t} />
    {k < 1 && <Ride pts={[[320, 650], [840, 650]]} k={k} s={lerp(1, 0.66, k)}><Label x={0} y={0} size={64} color={C.yellow} mono>{ID}</Label></Ride>}
    {!said("cost") && <Bubble x={300} y={740} s={popAt("What")} size={78}>how much?</Bubble>}
    {back8 > 0 && back8 < 1 && <Ride pts={[[840, 700], [560, 620], [300, 940]]} k={back8}><Label x={0} y={0} size={100} color={C.green}>$5</Label></Ride>}</>;
};
// 9. The twist: there is no price in the stripes.
const S9: React.FC = () => {
  const { t, at, said, on, popAt } = useScene(), no = at("isn't"), f = prog(t, no, 0.5, (k) => k * k), z = on("price", 0.5);
  return <><World bg="night" /><Camera zoom={lerp(1, 1.06, z)} y={lerp(800, 780, z)} dx={shake(t, at("wrong"))}>
    <Stripes x={540} y={530} w={780} h={430} />
    {[C.orange, C.purple].map((c, i) => <Person key={i} x={[190, 890][i]} y={1340} s={1.15} t={t} seed={i + 2} shirt={i ? c : C.blue} long={i === 1} hair={i ? "#7a4a2a" : undefined} mood={said("wrong") ? "shocked" : "smug"} face={i ? -0.7 : 0.7} armL={i && !said("wrong") ? 130 : 14} armR={!i && !said("wrong") ? 130 : 14} />)}
    <At x={540} y={lerp(530, 1090, f)} r={f * 12} s={1 - 0.3 * f + pulse(t, at("price"), 0.4) * 0.15}><Label x={0} y={0} size={190} color={C.green}>$5</Label></At>
    <Cross x={540} y={1265} s={popAt("in")} size={130} />
    <Label x={540} y={530} s={popAt("there")} size={110} color={C.red}>no price</Label>
  </Camera></>;
};
// 10. Just a name tag.
const S10: React.FC = () => {
  const { t, at, on, popAt } = useScene(), hop = (i: number) => pulse(t, at("goods") + i * 0.1, 0.35) * 40, id = on("ID", 0.3);
  return <><World bg="sand" />
    <Card x={540} y={520} w={860} h={510} color={C.white}><rect x={-430} y={-255} width={860} height={130} rx={26} fill={C.blue} /><rect x={-430} y={-160} width={860} height={36} fill={C.blue} /><rect x={-70} y={-232} width={140} height={24} rx={12} fill="#fff" />
      <Txt y={-165} size={76} color="#fff">{id > 0 ? "ID CARD" : ""}</Txt>
      <Stripes x={0} y={lerp(65, 10, id)} w={680} h={lerp(290, 190, id)} panel={false} /><At y={180} s={popAt("number")}><Txt size={96} mono>{ID}</Txt></At></Card>
    <Box x={190} y={1340 - hop(0)} w={220} h={400} d={60} color={C.yellow}><circle cx={110} cy={130} r={76} fill={C.orange} /><circle cx={110} cy={130} r={46} fill="#fff" /><Stripes x={110} y={315} w={150} h={90} /></Box>
    <LightBox x={530} y={1340 - hop(1)} w={330} t={t} />
    <Box x={855} y={1340 - hop(2)} w={220} h={320} d={60} color={C.red}><rect y={40} width={220} height={90} fill="#fff" /><circle cx={110} cy={85} r={34} fill={C.red} /><Stripes x={110} y={235} w={150} h={90} /></Box></>;
};
// 11. Change one number in the computer.
const S11: React.FC = () => {
  const { t, at, said, on, popAt } = useScene(), c = at("Clunk"), now = t >= c;
  return <><World bg="lilac" /><g transform={`translate(0 ${shake(t, c, 16)})`}>
    <Screen x={530} y={960} w={880} h={590}>
      <rect width={844} height={120} fill={C.blue} /><Txt x={422} y={62} size={70} color="#fff">store prices</Txt>
      <Txt x={422} y={190} size={78} mono>{ID}</Txt>
      <rect x={202} y={260} width={440} height={240} rx={30} fill={now ? C.green : "#fff"} stroke={said("changes") ? C.blue : C.grey} strokeWidth={10} />
      <Txt x={422} y={380} size={190} color={now ? "#fff" : C.red}>{now ? "$5" : "$10"}</Txt>{!now && <Strike x={422} y={380} w={350} p={on("price", 0.4)} color={C.ink} />}
    </Screen></g>
    <Person x={210} y={1360} s={0.95} t={t} shirt={C.orange} hair="#20202c" mood={said("Done") ? "happy" : "neutral"} armR={lerp(20, 150, on("changes")) - pulse(t, c - 0.1, 0.3) * 40} />
    <LightBox x={790} y={1360} w={330} t={t} />
    <Label x={680} y={1012} s={popAt("Done")} size={64} color={C.yellow}>same stripes</Label>
    <Check x={900} y={800} s={popAt("Done")} size={170} /></>;
};
// 12. The exception: a label printed by the deli scale.
const S12: React.FC = () => {
  const { t, at, said, on, popAt } = useScene(), z = prog(t, at("Its") - 0.25, 0.5), hot = said("include");
  return <><World bg="pink" /><Camera zoom={lerp(1.38, 1, z)} y={lerp(1150, 800, z)}>
    <Box x={520} y={1360} w={600} h={150} d={100} color={C.grey}><rect x={150} y={28} width={300} height={94} rx={14} fill={C.dark} /><Txt x={300} y={76} size={66} mono color={C.green}>{(0.5 * on("weighed", 0.5)).toFixed(2) + " lb"}</Txt></Box>
    <Box x={550} y={1190} w={560} h={24} d={90} color={C.white} shadow={false} />
    <g transform={`translate(0 ${-pulse(t, at("weighed"), 0.4) * 30})`}>
      <Box x={545} y={1160} w={440} h={34} d={70} color={C.dark} shadow={false} />
      {[0, 1, 2, 3].map((i) => <g key={i}><ellipse cx={420 + i * 88} cy={1072} rx={74} ry={62} fill={C.red} /><ellipse cx={414 + i * 88} cy={1072} rx={62} ry={51} fill={C.pink} /><ellipse cx={398 + i * 88} cy={1058} rx={16} ry={9} fill="#ffd0dd" /></g>)}</g>
    <Card x={540} y={590} w={900} h={640} s={z}>
      <Txt y={-250} size={84}>Deli ham</Txt>
      <Label x={0} y={-105} s={1 + pulse(t, at("price"), 0.4) * 0.12} size={104} color={hot ? C.green : C.grey}>$6.40</Label>
      <Stripes x={0} y={85} w={700} h={170} code={DELI} panel={false} />
      {[...DELI].map((d, i) => { const p = i > 5 && i < 11 && hot; return <g key={i}>{p && <rect x={-379 + i * 64} y={185} width={64} height={104} fill={C.green} />}<Txt x={-347 + i * 64} y={238} size={80} mono color={p ? "#fff" : C.ink}>{d}</Txt></g>; })}
    </Card>
  </Camera></>;
};
// 13. What to do about it.
const S13: React.FC = () => {
  const { t, at, said, on, popAt } = useScene(), bump = (w: string) => 1 + pulse(t, at(w), 0.4) * 0.14;
  return <><World bg="mint" />
    <Card x={300} y={410} w={420} h={300} s={bump("five")} color={C.green}><Txt y={-88} size={70} color="#fff">SALE</Txt><Txt y={42} size={180} color="#fff">$5</Txt></Card>
    <Box x={780} y={1360} w={400} h={520} d={80} color="#b97b4b"><rect width={400} height={26} fill="#fff" opacity={0.25} /></Box>
    <Screen x={790} y={830} w={420} h={370}><rect width={384} height={334} fill={said("ten") ? C.red : "#f4f7ff"} /><Txt x={192} y={74} size={60} color={said("ten") ? "#fff" : C.ink}>total</Txt><Txt x={192} y={205} size={170} color={said("ten") ? "#fff" : C.red}>$10</Txt></Screen>
    <Burst x={790} y={565} p={prog(t, at("ten"), 0.5, linear)} r={300} />
    <Person x={300} y={1360} s={1.4} t={t} shirt={C.blue} mood={said("speak") ? "happy" : said("ten") ? "shocked" : "confused"} talk={said("speak")} face={0.6} armR={lerp(20, 105, on("speak"))} />
    <LightBox x={790} y={1330} w={300} t={t} shadow={false} />
    <Bubble x={305} y={765} s={popAt("speak")} size={64}>Sign says $5!</Bubble></>;
};
// 14. Pull back into the first frame.
const S14: React.FC = () => {
  const { t, at, on, popAt, dur } = useScene(), k = prog(t, 0, dur - 0.15);
  return <><World bg="sky" /><Camera zoom={lerp(1.28, 1, k)} y={lerp(930, 800, k)}>
    <Hero t={t} mood="happy" lit={lerp(1, 0.6, on("holding"))} />
    <Burst x={540} y={1000} p={prog(t, at("holding"), 0.5, linear)} r={470} />
    <LastWeek s={clamp(popAt("end"), 0, 1.1)} />
  </Camera></>;
};

export default { id: "e01", timing, scenes: [S0, S1, S2, { scene: S3, enter: "slide" }, S4, S5, S6, S7, { scene: S8, enter: "slide" }, S9, { scene: S10, enter: "drop" }, S11, S12, S13, S14] } satisfies EpisodeDef;
