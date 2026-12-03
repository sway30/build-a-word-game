// Boot: load the word list, build the table, wire input to the game and open the title screen.
// ?shot=title|chain|shop|end (with &seed=N) stages that scene for a screenshot instead, then sets
// window.__shotReady.
import { loadDictionary } from './dictionary.js';
import { createUI } from './ui.js';
import { createEffects } from './effects.js';
import { createGame } from './game.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

async function boot() {
  const ui = createUI();
  const effects = createEffects(document.getElementById('fx'), document.getElementById('popups'));
  ui.layout();
  effects.resize();
  await loadDictionary();
  const game = createGame(ui, effects);
  game.wireButtons();
  createInput(ui, { press: game.pressTile, enter: game.enterTile, release: game.release, key: game.key });
  window.addEventListener('resize', () => {
    ui.layout();
    effects.resize();
    game.render();
  });
  if (shot) {
    await stageShot(shot, seed, game, ui, effects);
    window.__shotReady = true;
  } else game.openTitle();
}

boot();
