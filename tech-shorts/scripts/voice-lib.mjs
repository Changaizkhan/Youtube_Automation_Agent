// Phoneme helpers shared by make-voice.mjs and phonemes.mjs.
import { phonemize } from "phonemizer";
export const isPunct = (c) => /[;:,.!?¡¿—…"«»“”()\s]/u.test(c);
export const bare = (s) => [...s].filter((c) => !isPunct(c)).join("");
const cache = new Map();
export async function phon(text, lang = "en-us") {
  const k = lang + text;
  if (!cache.has(k)) cache.set(k, bare((await phonemize(text, lang)).join("")));
  return cache.get(k);
}
// Line up words with the space-separated phoneme groups of the whole line. espeak sometimes joins
// two words into one group ("in the") or splits one word into several ("$5"), so this allows 1:1, n:1 and 1:n.
export function align(wordPh, groupPh) {
  const W = wordPh.length, G = groupPh.length;
  const clean = (s) => s.replace(/[ˈˌː]/g, "");
  const dist = (a, b) => {
    a = clean(a); b = clean(b);
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = row[0]; row[0] = i;
      for (let j = 1; j <= b.length; j++) { const t = row[j]; row[j] = Math.min(t + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
    }
    return row[b.length];
  };
  const best = Array.from({ length: W + 1 }, () => Array(G + 1).fill(null));
  best[0][0] = { c: 0 };
  for (let i = 0; i <= W; i++) for (let j = 0; j <= G; j++) {
    const b = best[i][j]; if (!b) continue;
    const go = (di, dj) => {
      if (i + di > W || j + dj > G) return;
      const c = b.c + dist(wordPh.slice(i, i + di).join(""), groupPh.slice(j, j + dj).join("")) + (di + dj - 2) * 0.6;
      const t = best[i + di][j + dj];
      if (!t || c < t.c) best[i + di][j + dj] = { c, i, j };
    };
    go(1, 1); for (let k = 2; k <= 4; k++) { go(k, 1); go(1, k); } for (let k = 5; k <= 9; k++) go(1, k);
  }
  if (!best[W][G]) return null;
  const out = [];
  for (let i = W, j = G; i || j;) { const b = best[i][j]; out.unshift({ words: [b.i, i], groups: [b.j, j] }); i = b.i; j = b.j; }
  return out;
}
