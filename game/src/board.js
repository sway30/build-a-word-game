// The 5x5 board of letter tiles: drawing tiles from the letter bag, bonus tiles (2x Letter,
// 3x Word, Chain Spark, Wildcard Gem), gravity and refill after a word is spelled, reshuffles,
// adjacency, and finding the path a typed word takes across the board.
import { BONUS, GRID, LETTERS, MIN_VOWELS, VOWELS } from './config.js';

let nextTileId = 1;

export const neighbours = (a, b) => a !== b && Math.abs((a % GRID) - (b % GRID)) <= 1 && Math.abs(Math.floor(a / GRID) - Math.floor(b / GRID)) <= 1;

/** Board modifiers relics set: vowel boost, more sparks or gems, a higher vowel floor. */
export function boardMods(run) {
  const has = (id) => run?.relics?.includes(id);
  return {
    vowelBoost: has('vowel') ? 1.8 : 1,
    minVowels: has('vowel') ? 9 : MIN_VOWELS,
    spark: has('plug') ? 2 : 1,
    gem: has('cutter') ? 3 : 1,
  };
}

function drawLetter(rng, mods, tiles = []) {
  // No letter gluts: redraw (up to three times) a letter the board already holds 3 of (2 for U and rare letters).
  let letter;
  for (let tries = 0; tries < 4; tries += 1) {
    letter = rng.weighted(LETTERS, ([, weight], key) => (VOWELS.has(key) && key !== 'U' ? weight * mods.vowelBoost : weight));
    const limit = letter === 'U' || LETTERS[letter][0] >= 4 ? 2 : 3;
    if (tiles.filter((t) => t && t.letter === letter).length < limit) break;
  }
  return letter;
}

function countBonus(tiles, kind) {
  let n = 0;
  for (const tile of tiles) if (tile && tile.bonus === kind) n += 1;
  return n;
}

export function makeTile(rng, mods, tiles = []) {
  const tile = { id: nextTileId++, letter: drawLetter(rng, mods, tiles), bonus: null, fall: 0 };
  const roll = rng.next();
  let edge = 0;
  for (const kind of ['gem', 'tw', 'spark', 'dl']) {
    edge += BONUS[kind].chance * (mods[kind] ?? 1);
    if (roll < edge) {
      if (countBonus(tiles, kind) < BONUS[kind].max * (mods[kind] ?? 1)) tile.bonus = kind;
      break;
    }
  }
  if (tile.bonus === 'gem') tile.letter = '?';
  return tile;
}

/** Swap consonants for vowels until the board holds at least `minVowels` of them. */
function topUpVowels(tiles, rng, mods) {
  const vowels = () => tiles.filter((t) => VOWELS.has(t.letter)).length;
  let guard = 50;
  while (vowels() < mods.minVowels && guard-- > 0) {
    const consonants = tiles.filter((t) => !VOWELS.has(t.letter) && t.letter !== '?');
    rng.pick(consonants).letter = rng.pick(['A', 'E', 'E', 'I', 'O', 'A', 'O', 'I']);
  }
}

export function createBoard(rng, mods) {
  const tiles = [];
  for (let i = 0; i < GRID * GRID; i += 1) tiles.push(makeTile(rng, mods, tiles));
  topUpVowels(tiles, rng, mods);
  for (const tile of tiles) tile.fall = GRID;
  return tiles;
}

/** Take the spelled tiles out, let each column fall, and drop fresh tiles in from the top. */
export function removeAndRefill(tiles, used, rng, mods) {
  const gone = new Set(used);
  for (let col = 0; col < GRID; col += 1) {
    const kept = [];
    for (let row = GRID - 1; row >= 0; row -= 1) {
      const index = row * GRID + col;
      if (!gone.has(index)) kept.push({ tile: tiles[index], row });
    }
    for (let row = GRID - 1, k = 0; row >= 0; row -= 1, k += 1) {
      const index = row * GRID + col;
      if (k < kept.length) {
        kept[k].tile.fall = row - kept[k].row;
        tiles[index] = kept[k].tile;
      } else tiles[index] = null;
    }
  }
  for (let i = 0; i < tiles.length; i += 1) {
    if (tiles[i] === null) {
      const tile = makeTile(rng, mods, tiles);
      tile.fall = GRID;
      tiles[i] = tile;
    }
  }
  topUpVowels(tiles, rng, mods);
}

/** Reshuffle: every tile but the Gems gets a fresh letter; bonus tiles keep their bonus. */
export function reshuffle(tiles, rng, mods) {
  for (const tile of tiles) {
    if (tile.bonus === 'gem') continue;
    tile.letter = null;
    tile.letter = drawLetter(rng, mods, tiles);
    tile.fall = 0;
    tile.spun = true;
  }
  topUpVowels(tiles, rng, mods);
}

/** The text a tile spells: its letter, or the letter a Gem stands for in this word. */
export const tileText = (tile, resolved) => (tile.letter === '?' ? resolved ?? '?' : tile.letter);

/**
 * The path that spells `text` (upper case) across the board, as [{ index, letter }], or null.
 * Of all paths it prefers the one that keeps most of `previous` (so typing never makes the
 * highlighted path jump around), then the one using fewest Gems and most bonus tiles.
 */
export function findPath(tiles, text, previous = []) {
  let best = null;
  let bestScore = -Infinity;
  let budget = 20000;
  const path = [];
  const used = new Set();

  function rate() {
    let score = 0;
    for (let i = 0; i < path.length; i += 1) {
      const tile = tiles[path[i].index];
      if (previous[i] && previous[i].index === path[i].index) score += 100;
      if (tile.bonus === 'gem') score -= 20;
      else if (tile.bonus) score += 3;
    }
    return score;
  }

  function walk(index, at) {
    if (budget-- <= 0) return;
    const tile = tiles[index];
    let letter;
    if (tile.letter === '?') letter = text[at];
    else if (text.startsWith(tile.letter, at)) letter = tile.letter;
    else return;
    path.push({ index, letter });
    used.add(index);
    const next = at + letter.length;
    if (next === text.length) {
      const score = rate();
      if (score > bestScore) {
        bestScore = score;
        best = path.slice();
      }
    } else {
      for (let n = 0; n < tiles.length; n += 1) if (!used.has(n) && neighbours(index, n)) walk(n, next);
    }
    path.pop();
    used.delete(index);
  }

  for (let i = 0; i < tiles.length; i += 1) walk(i, 0);
  return best;
}
