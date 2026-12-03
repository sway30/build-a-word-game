// Every word on the board: a depth-first walk over touching tiles, cut off the moment the letters
// so far start no word in the dictionary. Gems branch into every letter. The screenshot scenes'
// autopilot and the end-of-stage "best word you missed" use it.
import { GRID } from './config.js';
import { neighbours } from './board.js';
import { isPrefix, isWord } from './dictionary.js';

const ALPHABET = 'ABCDEFGHIJKLMNOPRSTUVWXYZ'.split('').concat(['QU']);

/** Map of word -> path ([{ index, letter }]) for every word of `minLength` to `maxLength` letters. */
export function findWords(tiles, minLength = 3, maxLength = 9) {
  const found = new Map();
  const path = [];
  const used = new Set();

  function walk(index, text) {
    const tile = tiles[index];
    const options = tile.letter === '?' ? ALPHABET : [tile.letter];
    used.add(index);
    for (const letter of options) {
      const spelled = text + letter;
      if (!isPrefix(spelled)) continue;
      path.push({ index, letter });
      if (spelled.length >= minLength && isWord(spelled) && !found.has(spelled)) found.set(spelled, path.slice());
      if (spelled.length < maxLength) {
        for (let n = 0; n < GRID * GRID; n += 1) if (!used.has(n) && neighbours(index, n)) walk(n, spelled);
      }
      path.pop();
    }
    used.delete(index);
  }

  for (let i = 0; i < tiles.length; i += 1) walk(i, '');
  return found;
}

/** Fill in the Gems of a hand-drawn path with the letters that make the best-scoring real word. */
export function resolveGems(tiles, path, scoreOf) {
  const gems = path.map((step, i) => (step.letter === '?' ? i : -1)).filter((i) => i >= 0);
  if (gems.length === 0) return isWord(path.map((s) => s.letter).join('')) ? path : null;
  let best = null;
  let bestScore = -1;
  const trial = path.map((s) => ({ ...s }));
  function fill(k) {
    if (k === gems.length) {
      const word = trial.map((s) => s.letter).join('');
      if (isWord(word)) {
        const score = scoreOf(trial);
        if (score > bestScore) {
          bestScore = score;
          best = trial.map((s) => ({ ...s }));
        }
      }
      return;
    }
    for (const letter of ALPHABET) {
      trial[gems[k]].letter = letter;
      fill(k + 1);
    }
  }
  fill(0);
  return best;
}
