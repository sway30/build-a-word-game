// Every tuning number of Spellbound Tiles in one place: the letter bag, tile values, bonus-tile
// odds, stage targets, the chain multiplier and the length bonus. Nothing here touches the page.

export const GRID = 5;
export const MIN_WORD = 3;

/** Each letter's [points, weight in the bag]. "QU" is one tile that spells two letters. */
export const LETTERS = {
  A: [1, 84], B: [3, 20], C: [3, 34], D: [2, 40], E: [1, 112], F: [4, 18], G: [3, 26],
  H: [3, 30], I: [1, 74], J: [7, 3], K: [5, 12], L: [1, 52], M: [3, 30], N: [1, 64],
  O: [1, 70], P: [3, 28], QU: [8, 4], R: [1, 66], S: [1, 64], T: [1, 70], U: [2, 34],
  V: [5, 10], W: [4, 15], X: [7, 4], Y: [3, 18], Z: [9, 4],
};
export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
/** The rare consonants the Golden Consonant relic triples. */
export const GOLDEN = new Set(['J', 'K', 'QU', 'V', 'W', 'X', 'Z', 'F']);

/** Bonus tiles: the chance a fresh tile carries one, and how many may sit on the board at once. */
export const BONUS = {
  dl: { chance: 0.075, max: 4 }, // 2x Letter
  tw: { chance: 0.03, max: 2 }, // 3x Word
  spark: { chance: 0.045, max: 2 }, // Chain Spark: +1 chain link
  gem: { chance: 0.028, max: 1 }, // Wildcard Gem: any letter
};
export const MIN_VOWELS = 7;

export const WORDS_PER_STAGE = 8;
export const SHUFFLES_PER_STAGE = 2;
export const RUN_STAGES = 8;
/** Stage targets for a run; Endless keeps growing past the last by ENDLESS_GROWTH a stage. */
export const TARGETS = [60, 100, 145, 200, 265, 340, 420, 510];
export const ENDLESS_GROWTH = 1.22;

export function targetFor(stage) {
  if (stage <= TARGETS.length) return TARGETS[stage - 1];
  return Math.round(TARGETS[TARGETS.length - 1] * ENDLESS_GROWTH ** (stage - TARGETS.length) / 10) * 10;
}

/** Word multiplier by length: index is letters spelled. */
export function lengthBonus(length) {
  if (length <= 4) return 1;
  return [1, 1, 1, 1, 1, 1.5, 2, 2.5, 3][length] ?? 3 + (length - 8) * 0.5;
}

/** The Chain: each linked word adds CHAIN_STEP to the multiplier (x1, x1.5, x2 ...). */
export const CHAIN_STEP = 0.5;
export function chainMultiplier(links, step = CHAIN_STEP) {
  return 1 + links * step;
}

/** Leftover words when a stage clears early: bonus points to the run, and a shop reroll per two (at most 5 held). */
export const SPARE_WORD_BONUS = 25;

export const STORAGE = { best: 'spellbound.best', mute: 'spellbound.mute', daily: 'spellbound.daily' };
