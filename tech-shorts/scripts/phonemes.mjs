// node scripts/phonemes.mjs eNN        how the voice will say every word of an episode
// node scripts/phonemes.mjs "A I"      or of any text
import { episode, parseLine } from "./lib.mjs";
import { phon } from "./voice-lib.mjs";
const a = process.argv.slice(2).join(" ");
const lines = /^e\d+$/.test(a) ? episode(a).lines : [a];
for (const [i, l] of lines.entries()) {
  const out = []; for (const u of parseLine(l)) out.push(`${u.say} /${await phon(u.say)}/`);
  console.log(`${i}: ${out.join("  ")}`);
}
