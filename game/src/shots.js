// The screenshot scenes. Each plays the real rules from a seeded run with a small autopilot that
// finds words on the board with the solver and prefers words that keep the Chain going, so every
// frame is a position a player could really reach.
//   title: the title screen with How to Play, over a live board
//   chain: mid-run, a long Chain built, a fresh cast's popup and confetti, the next word being spelled
//   shop:  a cleared stage and the Relic draft
//   end:   the end of a run
import { findWords } from './solver.js';
import { scoreWord } from './scoring.js';
import { playWord, takeRelic } from './run.js';

const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The autopilot's pick: a linking word if there is one, longest first, kept under the target when `hold` is set. */
function options(run, { hold = false, minLength = 3 } = {}) {
  const options = [];
  for (const [word, path] of findWords(run.tiles, minLength, 8)) {
    if (run.log.some((entry) => entry.word === word)) continue;
    const score = scoreWord(run, run.tiles, path);
    if (hold && run.stageScore + score.total >= run.target) continue;
    options.push({ word, path, score, rank: (score.linked ? 1000 : 0) + word.length * 20 + score.total });
  }
  return options.sort((a, b) => b.rank - a.rank);
}

const choose = (run, opts) => options(run, opts)[0] ?? null;

/** While building a chain: a linking word that scores little, so the stage target is not reached too soon. */
function buildUp(run) {
  const all = options(run, { hold: true });
  const linking = all.filter((option) => option.score.linked).sort((a, b) => a.score.total - b.score.total);
  return linking[0] ?? all[0] ?? null;
}

function playUntil(run, done, opts) {
  for (let guard = 0; guard < 200 && !done(); guard += 1) {
    if (run.phase === 'shop') {
      takeRelic(run, run.offers[0]);
      continue;
    }
    if (run.phase !== 'play') return;
    const pick = choose(run, opts) ?? choose(run);
    if (!pick) return;
    playWord(run, pick.path);
  }
}

export async function stageShot(name, seed, game, ui, effects) {
  const run = game.start('run', seed);
  if (name === 'title') {
    game.openTitle();
    await frame();
    await wait(450);
    return;
  }
  if (name === 'shop') {
    playUntil(run, () => run.phase === 'shop' && run.stage >= 2);
    game.render();
    game.openShop();
    await wait(450);
    return;
  }
  if (name === 'end') {
    playUntil(run, () => run.phase === 'lost' || run.phase === 'won' || run.stage >= 4, {});
    if (run.phase === 'play') {
      run.wordsLeft = 1;
      const pick = choose(run, { hold: true }) ?? choose(run);
      playWord(run, pick.path);
    }
    game.finish();
    await wait(450);
    return;
  }

  // chain: from the first seed (at or after `seed`) where it works, reach stage 2 and link three
  // words in a row without clearing the stage, then cast a fourth linked word with its fanfare.
  let current = run;
  for (let s = seed; s < seed + 8; s += 1) {
    current = s === seed ? run : game.start('run', s);
    playUntil(current, () => current.stage >= 3 && current.phase === 'play');
    if (current.phase !== 'play') continue;
    let linked = 0;
    for (let i = 0; i < 4; i += 1) {
      const pick = buildUp(current);
      if (!pick || (i > 0 && !pick.score.linked)) break;
      playWord(current, pick.path);
      if (i > 0) linked += 1;
    }
    if (linked >= 2 && current.phase === 'play' && current.wordsLeft >= 2) {
      const pick = options(current, { hold: true, minLength: 4 }).filter((o) => o.score.linked).sort((a, b) => b.word.length - a.word.length || b.score.total - a.score.total)[0];
      if (pick && pick.score.linked) {
        game.render();
        await wait(400);
        const indices = pick.path.map((step) => step.index);
        const at = ui.centreOf(indices);
        const result = playWord(current, pick.path);
        game.celebrate(result, indices, at);
        if (pick.word.length < 6) effects.confetti(at.x, at.y);
        break;
      }
    }
  }
  game.render();
  await wait(450);
  // The next word, spelled along the board: the glowing path and its live score preview.
  // Of the good next words, the one farthest from the popup, so the two never overlap.
  const popup = document.querySelector('.popup');
  const from = popup ? { x: parseFloat(popup.style.left), y: parseFloat(popup.style.top) } : { x: 0, y: 0 };
  const distance = (option) => {
    const c = ui.centreOf(option.path.map((step) => step.index));
    return Math.hypot(c.x - from.x, c.y - from.y);
  };
  const nextOptions = options(current, { hold: true, minLength: 4 });
  const linking = nextOptions.filter((option) => option.score.linked);
  const next = (linking.length ? linking : nextOptions).slice(0, 12).sort((a, b) => distance(b) - distance(a))[0];
  if (next) {
    game.path = next.path.map((step) => ({ ...step, gem: current.tiles[step.index].letter === '?' }));
    game.render();
  }
  effects.freezeAfter(0.35);
  document.querySelectorAll('.popup').forEach((el) => el.classList.add('still'));
  await wait(100);
}
