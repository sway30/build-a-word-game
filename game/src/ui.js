// Drawing the table: the board's tiles (each one a DOM element that slides when its column falls),
// the glowing chain path over them, the stage panel (target bar, words left, Reshuffles, the Chain
// and what letter links next), the word being spelled with its live score preview, and the log.
import { GRID, LETTERS, RUN_STAGES, chainMultiplier, CHAIN_STEP } from './config.js';
import { MODES } from './run.js';
import { RELICS, relicIcon } from './relics.js';

const $ = (id) => document.getElementById(id);
const BOLT = '<svg viewBox="0 0 64 64" fill="#fff"><path d="M36 4 L12 36 H30 L26 60 L52 24 H34z"/></svg>';
const GEM = '<svg viewBox="0 0 64 64" fill="#fff"><path d="M18 12 H46 L56 26 L32 56 L8 26z"/></svg>';
export const BONUS_BADGE = { dl: '2L', tw: '3W', spark: BOLT, gem: GEM };

const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''));
export const letterHtml = (letter) => (letter === 'QU' ? 'Qu' : letter);

export function createUI() {
  const board = $('board');
  const wrap = $('boardWrap');
  const pathLayer = $('pathLayer');
  const nodes = new Map(); // tile id -> element
  let tileSize = 92;
  let gap = 10;

  function layout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    let size;
    if (w <= 760) size = Math.min(w - 32, h - 450, 520);
    else size = Math.min(h - 54 - 32 - 40, w - 300 - 330 - 36 - 40 - 32, 640);
    tileSize = Math.max(44, Math.floor(size / 5.6));
    gap = Math.round(tileSize * 0.12);
    wrap.style.setProperty('--tile', `${tileSize}px`);
    wrap.style.setProperty('--gap', `${gap}px`);
    const full = tileSize * GRID + gap * (GRID + 1);
    pathLayer.setAttribute('viewBox', `0 0 ${full} ${full}`);
  }

  const cellX = (index) => gap + (index % GRID) * (tileSize + gap);
  const cellY = (index) => gap + Math.floor(index / GRID) * (tileSize + gap);
  const place = (x, y) => `translate(${x}px, ${y}px)`;

  function tileElement(tile) {
    const el = document.createElement('div');
    el.className = 'tile';
    el.setAttribute('role', 'gridcell');
    el.innerHTML = '<span class="letter"></span><span class="pts"></span><span class="badge"></span>';
    return el;
  }

  function paintTile(el, tile) {
    const letter = el.firstChild;
    letter.textContent = letterHtml(tile.letter);
    letter.classList.toggle('qu', tile.letter === 'QU');
    el.children[1].textContent = tile.letter === '?' ? '' : LETTERS[tile.letter][0];
    const badge = el.children[2];
    badge.innerHTML = tile.bonus ? BONUS_BADGE[tile.bonus] : '';
    badge.style.display = tile.bonus ? '' : 'none';
    el.dataset.bonus = tile.bonus ?? '';
    el.setAttribute('aria-label', tile.letter === '?' ? 'Wildcard gem' : `${letterHtml(tile.letter)}${tile.bonus ? `, ${tile.bonus}` : ''}`);
  }

  /** Paint the board: `selection` is { path, state }, `linkLetter` outlines tiles that continue the chain. */
  function renderBoard(tiles, selection, linkLetter) {
    const seen = new Set();
    const selected = new Map(selection.path.map((step, i) => [step.index, i]));
    tiles.forEach((tile, index) => {
      seen.add(tile.id);
      let el = nodes.get(tile.id);
      const x = cellX(index);
      const y = cellY(index);
      if (!el) {
        el = tileElement(tile);
        nodes.set(tile.id, el);
        el.style.transition = 'none';
        el.style.transform = place(x, y - tile.fall * (tileSize + gap) - 30);
        board.appendChild(el);
        void el.offsetWidth;
        el.style.transition = '';
      }
      paintTile(el, tile);
      el.style.transform = place(x, y);
      el.style.setProperty('--pos', place(x, y));
      el.dataset.index = String(index);
      el.className = 'tile';
      if (tile.bonus) el.classList.add(tile.bonus);
      if (selected.has(index)) {
        el.classList.add('sel');
        if (selection.state === 'invalid') el.classList.add('bad');
        if (selected.get(index) === selection.path.length - 1) el.classList.add('head');
      } else if (linkLetter && selection.path.length === 0 && (tile.letter === linkLetter || (linkLetter === 'Q' && tile.letter === 'QU'))) el.classList.add('hint-link');
      if (tile.spun) {
        el.classList.add('spin');
        tile.spun = false;
      }
      tile.fall = 0;
    });
    for (const [id, el] of nodes) {
      if (!seen.has(id)) {
        el.remove();
        nodes.delete(id);
      }
    }
    renderPath(selection);
  }

  function renderPath(selection) {
    const { path, state } = selection;
    if (path.length === 0) {
      pathLayer.innerHTML = '';
      return;
    }
    const color = state === 'invalid' ? '#ff4d42' : state === 'valid' ? '#ffb000' : '#fff2a8';
    // The path runs along the lower third of each tile, under its letter, so the letters stay readable.
    const px = (step) => cellX(step.index) + tileSize / 2;
    const py = (step) => cellY(step.index) + tileSize * 0.8;
    const points = path.map((step) => `${px(step)},${py(step)}`).join(' ');
    const dots = path
      .map((step, i) => `<circle cx="${px(step)}" cy="${py(step)}" r="${tileSize * (i === path.length - 1 ? 0.085 : 0.06)}" fill="${color}" stroke="#7a4a00" stroke-width="2"/>`)
      .join('');
    pathLayer.innerHTML = `
      <defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${tileSize * 0.08}"/></filter></defs>
      <polyline points="${points}" fill="none" stroke="${color}" stroke-opacity="0.5" stroke-width="${tileSize * 0.18}" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
      <polyline points="${points}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="${tileSize * 0.075}" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width="${tileSize * 0.045}" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots}`;
  }

  /** The board index under a page point, or -1. `loose` accepts the whole cell, else only its middle (so a diagonal drag does not clip a corner). */
  function tileAt(clientX, clientY, loose) {
    const rect = board.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const col = Math.floor((x - gap / 2) / (tileSize + gap));
    const row = Math.floor((y - gap / 2) / (tileSize + gap));
    if (col < 0 || row < 0 || col >= GRID || row >= GRID) return -1;
    const index = row * GRID + col;
    if (loose) return index;
    const dx = x - (cellX(index) + tileSize / 2);
    const dy = y - (cellY(index) + tileSize / 2);
    return Math.hypot(dx, dy) <= tileSize * 0.44 ? index : -1;
  }

  /** The page point at the middle of a set of tiles: where a word's popup rises from. */
  function centreOf(indices) {
    const rect = board.getBoundingClientRect();
    let x = 0;
    let y = 0;
    for (const index of indices) {
      x += cellX(index) + tileSize / 2;
      y += cellY(index) + tileSize / 2;
    }
    return { x: rect.left + x / indices.length, y: rect.top + y / indices.length };
  }
  const tileCentre = (index) => centreOf([index]);

  function renderHud(run) {
    const mode = MODES[run.mode];
    $('modeTag').textContent = run.mode === 'daily' ? `Daily Seed · ${run.dailyKey ?? ''}` : mode.name;
    $('stageNum').textContent = run.stage;
    $('stageOf').textContent = mode.stages === Infinity ? ' endless' : `/${RUN_STAGES}`;
    $('totalScore').textContent = run.totalScore;
    $('stageScore').textContent = run.stageScore;
    $('targetScore').textContent = run.target;
    const fill = $('targetFill');
    fill.style.width = `${Math.min(100, (run.stageScore / run.target) * 100)}%`;
    fill.classList.toggle('full', run.stageScore >= run.target);
    const total = run.wordsLeft + run.stageWords;
    $('quills').innerHTML = Array.from({ length: total }, (_, i) => `<i class="quill${i < run.stageWords ? ' spent' : ''}"></i>`).join('') + `<b style="margin-left:6px">${run.wordsLeft}</b>`;
    $('shuffleCount').textContent = run.shuffles;
    const step = run.relics.includes('ring') ? 0.75 : CHAIN_STEP;
    $('chainMult').textContent = `x${fmt(chainMultiplier(run.links, step))}`;
    $('chainLinks').textContent = run.links === 1 ? '1 link' : `${run.links} links`;
    $('chainBox').classList.toggle('hot', run.links >= 2);
    $('chainNext').innerHTML = run.lastLetter
      ? `Start with <span class="letter-chip">${letterHtml(run.lastLetter)}</span> to reach <b>x${fmt(chainMultiplier(run.links + 1, step))}</b>`
      : 'Any word starts the chain.';
    $('relicStrip').innerHTML = run.relics
      .map((id) => `<span class="relic-pill" style="--c:${RELICS[id].color}" title="${RELICS[id].text}">${relicIcon(id)}${RELICS[id].name}</span>`)
      .join('');
    $('shuffleBtn').disabled = run.shuffles <= 0 || run.phase !== 'play';
    $('log').innerHTML = run.log
      .map((entry) => `<li class="${entry.linked ? 'linked' : ''}"><span class="lword">${entry.word}</span><span class="lpts">+${entry.total}</span></li>`)
      .join('');
  }

  /** The word being spelled, and what it would do: { state, preview, reason, linking }. */
  function renderWord(path, info) {
    const box = $('wordBox');
    $('wordText').innerHTML = path
      .map((step) => `<span class="wl${step.gem ? ' gem' : ''}">${letterHtml(step.letter === '?' ? '?' : step.letter)}</span>`)
      .join('');
    box.classList.toggle('valid', info.state === 'valid');
    box.classList.toggle('invalid', info.state === 'invalid');
    const note = $('wordNote');
    if (path.length === 0) note.textContent = info.message ?? 'Drag across touching tiles, or type';
    else if (info.state === 'valid') {
      const parts = info.preview.parts.map((part) => `${part.label} x${fmt(part.value)}`).join(' · ');
      note.innerHTML = `<span class="pts-preview">+${info.preview.total}</span> = ${info.preview.letters} pts${parts ? ` · ${parts}` : ''}${info.preview.linked ? ' · <b style="color:#d2531a">LINKS!</b>' : ''}`;
    } else if (info.state === 'invalid') note.textContent = info.reason;
    else note.textContent = 'Keep going: 3+ letters';
    $('submitBtn').disabled = info.state !== 'valid';
  }

  function shakeWord() {
    const box = $('wordBox');
    box.classList.remove('buzz');
    void box.offsetWidth;
    box.classList.add('buzz');
  }

  return { layout, renderBoard, renderHud, renderWord, tileAt, centreOf, tileCentre, shakeWord, wrap, board };
}
