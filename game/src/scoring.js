// How a word scores, and how it moves the Chain. A word is a path of tiles; its score is
//   (letter points, doubled on 2x Letter tiles) x length bonus x 3 per 3x Word tile x Chain x relics
// and the breakdown lists each factor, so the player sees exactly where every point came from.
import { CHAIN_STEP, GOLDEN, LETTERS, chainMultiplier, lengthBonus } from './config.js';

/** The chain links after a word: +1 when it starts with the last word's last letter, +1 per Spark. */
export function nextLinks(run, word, sparks) {
  const linked = run.lastLetter !== null && word.startsWith(run.lastLetter);
  let links;
  if (linked) links = run.links + 1;
  else if (run.relics.includes('anchor')) links = Math.max(0, run.links - 1);
  else links = 0;
  const perSpark = run.relics.includes('plug') ? 2 : 1;
  return { linked, links: links + sparks * perSpark };
}

/** Score `path` ([{ index, letter }] on `tiles`) for `run` without changing anything. */
export function scoreWord(run, tiles, path) {
  const has = (id) => run.relics.includes(id);
  const word = path.map((step) => step.letter).join('');
  let letters = 0;
  let wordMult = 1;
  let sparks = 0;
  for (const step of path) {
    const tile = tiles[step.index];
    let points = tile.bonus === 'gem' ? (has('cutter') ? 4 : 0) : LETTERS[tile.letter][0];
    if (has('golden') && GOLDEN.has(tile.letter)) points *= 3;
    if (tile.bonus === 'dl') points *= has('prism') ? 3 : 2;
    if (tile.bonus === 'tw') wordMult *= 3;
    if (tile.bonus === 'spark') sparks += 1;
    letters += points;
  }
  const { linked, links } = nextLinks(run, word, sparks);
  const parts = [];
  let mult = 1;
  const factor = (label, value) => {
    if (value === 1) return;
    mult *= value;
    parts.push({ label, value });
  };
  factor(`${word.length} letters`, lengthBonus(word.length));
  if (has('long') && word.length >= 6) factor('Lens', 2);
  factor('3x Word', wordMult);
  factor(`Chain ${links}`, chainMultiplier(links, has('ring') ? 0.75 : CHAIN_STEP));
  if (has('ember') && run.stageWords === 0) factor('Ember', 2);
  const stars = run.relics.filter((id) => id === 'star').length;
  if (stars > 0) factor('Stars', Math.round((1 + 0.15 * stars) * 100) / 100);
  const total = Math.round(letters * mult);
  return { word, letters, mult: Math.round(mult * 100) / 100, total, parts, linked, links, sparks };
}
