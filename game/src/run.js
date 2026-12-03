// One run of Spellbound Tiles, with no page in it: the modes (an 8-stage Run, the Daily Seed and
// Endless), each stage's target and word budget, Reshuffles, the Chain, playing a word, clearing a
// stage (spare words become bonus points and shop rerolls), the Relic draft, and the end.
import { RUN_STAGES, SHUFFLES_PER_STAGE, SPARE_WORD_BONUS, WORDS_PER_STAGE, MIN_WORD, targetFor } from './config.js';
import { createRandom } from './random.js';
import { boardMods, createBoard, removeAndRefill, reshuffle } from './board.js';
import { draftRelics } from './relics.js';
import { isWord } from './dictionary.js';
import { scoreWord } from './scoring.js';

export const MODES = {
  run: { name: 'Spellbound Run', stages: RUN_STAGES },
  daily: { name: 'Daily Seed', stages: RUN_STAGES },
  endless: { name: 'Endless', stages: Infinity },
};

export function createRun(mode, seed) {
  const rng = createRandom(seed);
  const run = {
    mode, seed, rng,
    phase: 'play', // play | shop | won | lost
    stage: 0, target: 0, stageScore: 0, totalScore: 0,
    wordsLeft: 0, shuffles: 0, stageWords: 0,
    links: 0, lastLetter: null, longestChain: 0,
    relics: [], offers: [], rerolls: 0,
    log: [], bestWord: null, clear: null,
    tiles: [],
  };
  startStage(run);
  return run;
}

function startStage(run) {
  run.stage += 1;
  run.target = targetFor(run.stage);
  run.stageScore = 0;
  run.stageWords = 0;
  run.wordsLeft = WORDS_PER_STAGE + (run.relics.includes('quill') ? 2 : 0);
  run.shuffles = SHUFFLES_PER_STAGE + (run.relics.includes('satchel') ? 2 : 0);
  run.links = 0;
  run.lastLetter = null;
  run.log = [];
  run.clear = null;
  run.phase = 'play';
  run.tiles = createBoard(run.rng, boardMods(run));
}

/** Play a path. Returns { ok: false, reason } for a non-word, else the scored result. */
export function playWord(run, path) {
  if (run.phase !== 'play') return { ok: false, reason: 'Not now' };
  const word = path.map((step) => step.letter).join('');
  if (word.length < MIN_WORD) return { ok: false, reason: `Words need ${MIN_WORD}+ letters` };
  if (!isWord(word)) return { ok: false, reason: `${word} is not in the spellbook` };
  if (run.log.some((entry) => entry.word === word)) return { ok: false, reason: `${word} was already played this stage` };

  const result = scoreWord(run, run.tiles, path);
  run.links = result.links;
  run.longestChain = Math.max(run.longestChain, result.links);
  run.lastLetter = word.endsWith('QU') ? 'U' : word[word.length - 1];
  run.stageScore += result.total;
  run.totalScore += result.total;
  run.wordsLeft -= 1;
  run.stageWords += 1;
  run.log.unshift({ word, total: result.total, mult: result.mult, linked: result.linked });
  if (!run.bestWord || result.total > run.bestWord.total) run.bestWord = { word, total: result.total };
  removeAndRefill(run.tiles, path.map((step) => step.index), run.rng, boardMods(run));

  if (run.stageScore >= run.target) clearStage(run);
  else if (run.wordsLeft === 0) run.phase = 'lost';
  return { ok: true, ...result };
}

function clearStage(run) {
  const spare = run.wordsLeft;
  const bonus = spare * SPARE_WORD_BONUS;
  run.totalScore += bonus;
  run.rerolls = Math.min(5, run.rerolls + Math.ceil(spare / 2));
  run.clear = { stage: run.stage, score: run.stageScore, target: run.target, spare, bonus, words: run.log.length };
  if (run.stage >= MODES[run.mode].stages) run.phase = 'won';
  else {
    run.phase = 'shop';
    run.offers = draftRelics(run.rng, run.relics);
  }
}

export function useReshuffle(run) {
  if (run.phase !== 'play' || run.shuffles <= 0) return false;
  run.shuffles -= 1;
  reshuffle(run.tiles, run.rng, boardMods(run));
  return true;
}

export function rerollOffers(run) {
  if (run.phase !== 'shop' || run.rerolls <= 0) return false;
  run.rerolls -= 1;
  run.offers = draftRelics(run.rng, run.relics);
  return true;
}

export function takeRelic(run, id) {
  if (run.phase !== 'shop' || !run.offers.includes(id)) return false;
  run.relics.push(id);
  run.offers = [];
  startStage(run);
  return true;
}

/** The Chain's hint line: what the next word should start with to keep it going. */
export const linkLetter = (run) => run.lastLetter;
