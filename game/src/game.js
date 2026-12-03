// The controller: which screen is showing, the word being spelled (by drag, tap or typing), the
// live preview of what it would score, casting it with its feedback (sound, sparkles, popups,
// confetti and shake), reshuffles, the shop and the end of a run, and the best scores kept.
import { STORAGE } from './config.js';
import { createRun, playWord, rerollOffers, takeRelic, useReshuffle, MODES } from './run.js';
import { findPath, neighbours } from './board.js';
import { resolveGems } from './solver.js';
import { scoreWord } from './scoring.js';
import { isWord } from './dictionary.js';
import { seedFromText, todayKey } from './random.js';
import { sfx, toggleMute, isMuted, unlockAudio } from './audio.js';
import { hideOverlays, showEnd, showShop, showTitle } from './screens.js';

const CHEERS = [[9, 'LEGENDARY!'], [8, 'SPELLBINDING!'], [7, 'MAGNIFICENT!'], [6, 'SPLENDID!']];
const SPEAKER = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15 8c1.5 1 1.5 7 0 8M18 5c3 2.5 3 11.5 0 14" stroke="#fff" stroke-width="2" fill="none"/></svg>';
const SILENT = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M15 9l6 6M21 9l-6 6" stroke="#fff" stroke-width="2"/></svg>';

function readBests() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE.best) ?? '{}');
  } catch {
    return {};
  }
}

export function createGame(ui, effects) {
  let run = null;
  let screen = 'title';
  let path = []; // [{ index, letter, gem }]
  let press = { added: false, moved: false, index: -1 };
  let typedQ = false;
  let message = null;
  const bests = readBests();
  const status = document.getElementById('status');

  const tiles = () => run.tiles;
  const announce = (text) => {
    status.textContent = text;
  };

  // ---------- the word being spelled ----------
  function resolved() {
    if (path.length === 0) return null;
    return resolveGems(tiles(), path, (trial) => scoreWord(run, tiles(), trial).total);
  }

  function wordInfo() {
    if (path.length === 0) return { state: 'empty', message };
    const letters = path.reduce((n, step) => n + (step.letter === '?' ? 1 : step.letter.length), 0);
    if (letters < 3) return { state: 'partial' };
    const full = resolved();
    if (!full) {
      const text = path.map((s) => s.letter).join('');
      return { state: 'invalid', reason: path.some((s) => s.gem) ? 'No word fits those Gems' : `${text} is not in the spellbook` };
    }
    const word = full.map((s) => s.letter).join('');
    if (run.log.some((entry) => entry.word === word)) return { state: 'invalid', reason: `${word} was already cast this stage` };
    return { state: 'valid', preview: scoreWord(run, tiles(), full), path: full };
  }

  function render() {
    if (!run) return;
    const info = wordInfo();
    const shown = info.state === 'valid' ? info.path.map((s, i) => ({ ...s, gem: path[i].gem })) : path;
    ui.renderBoard(tiles(), { path, state: info.state }, run.phase === 'play' ? run.lastLetter : null);
    ui.renderWord(shown, info);
    ui.renderHud(run);
  }

  function setPath(next) {
    path = next;
    message = null;
    render();
  }

  const stepFor = (index) => ({ index, letter: tiles()[index].letter, gem: tiles()[index].letter === '?' });

  function addTile(index) {
    path.push(stepFor(index));
    sfx.tile(path.length - 1);
  }

  // ---------- pointer ----------
  function pressTile(index) {
    if (screen !== 'play' || run.phase !== 'play') return;
    unlockAudio();
    typedQ = false;
    press = { added: false, moved: false, index };
    const at = path.findIndex((step) => step.index === index);
    const last = path[path.length - 1];
    if (path.length === 0) {
      addTile(index);
      press.added = true;
    } else if (at === path.length - 1) {
      // A tap on the newest tile: undone on release, unless it starts a drag.
    } else if (at >= 0) {
      path = path.slice(0, at + 1);
      sfx.untile();
    } else if (neighbours(last.index, index)) {
      addTile(index);
      press.added = true;
    } else {
      path = [];
      addTile(index);
      press.added = true;
    }
    setPath(path);
  }

  function enterTile(index) {
    if (screen !== 'play' || path.length === 0) return;
    const last = path[path.length - 1];
    if (index === last.index) return;
    if (path.length >= 2 && path[path.length - 2].index === index) {
      path.pop();
      sfx.untile();
      press.moved = true;
      setPath(path);
    } else if (!path.some((step) => step.index === index) && neighbours(last.index, index)) {
      addTile(index);
      press.moved = true;
      setPath(path);
    }
  }

  function release() {
    if (screen !== 'play') return;
    if (press.moved) {
      if (path.length >= 3) cast();
      return;
    }
    if (!press.added && path.length > 0 && path[path.length - 1].index === press.index) {
      path.pop();
      sfx.untile();
      setPath(path);
    }
  }

  // ---------- keyboard ----------
  function typeLetter(letter) {
    if (letter === 'U' && typedQ) {
      typedQ = false;
      return;
    }
    const text = path.map((s) => s.letter).join('') + (letter === 'Q' ? 'QU' : letter);
    const found = findPath(tiles(), text, path);
    if (!found) {
      sfx.miss();
      ui.shakeWord();
      message = `No ${letter === 'Q' ? 'Qu' : letter} touches that path`;
      if (path.length === 0) render();
      else ui.renderWord(path, { state: 'invalid', reason: message });
      return;
    }
    typedQ = letter === 'Q';
    path = found.map((step) => ({ ...step, gem: tiles()[step.index].letter === '?' }));
    sfx.tile(path.length - 1);
    setPath(path);
  }

  // ---------- casting ----------
  function cast() {
    const info = wordInfo();
    if (info.state !== 'valid') {
      if (path.length > 0) {
        sfx.miss();
        ui.shakeWord();
        effects.shake(ui.wrap, 'buzz');
        const at = ui.centreOf(path.map((s) => s.index));
        effects.popup(at.x, at.y, `<span class="p-main">${info.state === 'partial' ? '3+ letters' : 'Not a word'}</span>`, 'miss');
        announce(info.reason ?? 'Too short');
        const wrong = path;
        setTimeout(() => {
          if (path === wrong) setPath([]);
        }, 650);
      }
      return;
    }
    const indices = info.path.map((s) => s.index);
    const at = ui.centreOf(indices);
    const result = playWord(run, info.path);
    if (!result.ok) return;
    path = [];
    message = null;
    celebrate(result, indices, at);
    render();
    announce(`${result.word} for ${result.total} points.`);
    afterWord();
  }

  function celebrate(result, indices, at) {
    sfx.cast(result.links, result.word.length);
    for (const index of indices) {
      const c = ui.tileCentre(index);
      effects.sparkle(c.x, c.y, 8);
    }
    const mult = result.mult > 1 ? ` <span class="p-mult">x${Math.round(result.mult * 10) / 10}!</span>` : '';
    const sub = result.linked || result.sparks ? `<span class="p-sub">CHAIN x${1 + result.links * (run.relics.includes('ring') ? 0.75 : 0.5)}</span>` : '';
    effects.popup(at.x, at.y, `<span class="p-main">+${result.total}</span>${mult}${sub}`);
    const cheer = CHEERS.find(([length]) => result.word.length >= length);
    if (cheer) {
      sfx.big();
      effects.popup(at.x, at.y - 90, `<span class="p-main">${cheer[1]}</span>`, 'banner');
      effects.confetti(at.x, at.y);
      effects.shake(ui.wrap);
    }
    return { mult, sub };
  }

  function afterWord() {
    if (run.phase === 'shop' || run.phase === 'won') {
      screen = 'wait';
      setTimeout(() => {
        sfx.fanfare();
        effects.confetti(window.innerWidth / 2, window.innerHeight / 2);
        if (run.phase === 'won') finish();
        else openShop();
      }, 900);
    } else if (run.phase === 'lost') {
      screen = 'wait';
      setTimeout(() => {
        sfx.lose();
        finish();
      }, 900);
    }
  }

  function reshuffleBoard() {
    if (screen !== 'play' || !useReshuffle(run)) {
      if (screen === 'play') {
        sfx.miss();
        message = 'No Reshuffles left this stage';
        render();
      }
      return;
    }
    sfx.shuffle();
    path = [];
    render();
  }

  // ---------- screens ----------
  function openShop() {
    screen = 'shop';
    showShop(run, {
      pick: pickRelic,
      reroll: () => {
        if (rerollOffers(run)) {
          sfx.shuffle();
          openShop();
        }
      },
    });
  }

  function pickRelic(id) {
    if (!takeRelic(run, id)) return;
    sfx.relic();
    screen = 'play';
    hideOverlays();
    path = [];
    render();
    announce(`Stage ${run.stage}. Target ${run.target}.`);
  }

  function saveBest() {
    const key = run.mode;
    if ((bests[key] ?? 0) < run.totalScore) bests[key] = run.totalScore;
    try {
      window.localStorage.setItem(STORAGE.best, JSON.stringify(bests));
    } catch {
      // Storage off: the best lasts this visit.
    }
  }

  function finish() {
    screen = 'end';
    const before = bests[run.mode] ?? 0;
    saveBest();
    showEnd(run, Math.max(before, run.totalScore), { again: () => start(run.mode), menu: openTitle });
  }

  function start(mode, seed) {
    let runSeed = seed;
    const dailyKey = todayKey();
    if (runSeed === undefined) runSeed = mode === 'daily' ? seedFromText(`spellbound-${dailyKey}`) : Math.floor(Math.random() * 2 ** 32);
    run = createRun(mode, runSeed);
    if (mode === 'daily') run.dailyKey = dailyKey;
    screen = 'play';
    path = [];
    hideOverlays();
    render();
    announce(`${MODES[mode].name}. Stage 1, target ${run.target}.`);
    return run;
  }

  function openTitle() {
    if (!run) start('run');
    screen = 'title';
    const canResume = run.phase === 'play' && (run.stage > 1 || run.stageWords > 0);
    showTitle({ bests, dailyKey: todayKey(), canResume }, {
      mode: (mode) => {
        unlockAudio();
        if (mode === 'resume') {
          screen = 'play';
          hideOverlays();
        } else start(mode);
      },
    });
  }

  function key(k) {
    unlockAudio();
    // M is a letter while spelling: it mutes only off the table (the speaker button always works).
    if (k === 'M' && screen !== 'play') {
      updateMute(toggleMute());
      return;
    }
    if (screen === 'title') {
      const modes = { 1: 'run', 2: 'daily', 3: 'endless', Enter: 'run' };
      if (modes[k]) start(modes[k]);
    } else if (screen === 'shop') {
      if (/^[1-3]$/.test(k) && run.offers[Number(k) - 1]) pickRelic(run.offers[Number(k) - 1]);
      else if (k === 'R' && rerollOffers(run)) {
        sfx.shuffle();
        openShop();
      }
    } else if (screen === 'end') {
      if (k === 'Enter') start(run.mode);
      else if (k === 'Escape') openTitle();
    } else if (screen === 'play') {
      if (k === 'Enter') cast();
      else if (k === 'Backspace') {
        path.pop();
        typedQ = false;
        setPath(path);
      } else if (k === 'Escape') setPath([]);
      else if (k === 'Space') reshuffleBoard();
      else if (/^[A-Z]$/.test(k)) typeLetter(k);
    }
  }

  function updateMute(muted) {
    document.getElementById('muteBtn').innerHTML = muted ? SILENT : SPEAKER;
  }

  function wireButtons() {
    document.getElementById('submitBtn').addEventListener('click', () => cast());
    document.getElementById('clearBtn').addEventListener('click', () => setPath([]));
    document.getElementById('shuffleBtn').addEventListener('click', () => reshuffleBoard());
    document.getElementById('muteBtn').addEventListener('click', () => updateMute(toggleMute()));
    document.getElementById('helpBtn').addEventListener('click', () => (screen === 'play' ? openTitle() : null));
    updateMute(isMuted());
  }

  return {
    wireButtons,
    openTitle,
    start,
    render,
    key,
    pressTile,
    enterTile,
    release,
    celebrate,
    get run() {
      return run;
    },
    set path(next) {
      path = next;
    },
    get screen() {
      return screen;
    },
    openShop,
    finish,
    isWord,
  };
}
