// The three overlays: the title screen (mode select beside the How to Play card with the rules,
// the Chain twist, the bonus tiles and the controls), the Relic shop after a cleared stage, and
// the end of a run. Each is plain HTML built from the run and wired to the handlers it is given.
import { RELICS, relicIcon } from './relics.js';
import { BONUS_BADGE } from './ui.js';
import { RUN_STAGES, WORDS_PER_STAGE } from './config.js';

const $ = (id) => document.getElementById(id);
const OVERLAYS = ['titleScreen', 'shopScreen', 'endScreen'];

export function hideOverlays() {
  for (const id of OVERLAYS) $(id).hidden = true;
}

function show(id, html) {
  hideOverlays();
  const el = $(id);
  el.innerHTML = html;
  el.hidden = false;
  el.scrollTop = 0;
  return el;
}

const logoRow = (letters, bonuses = {}) =>
  `<div class="logo-row">${[...letters].map((ch, i) => `<span class="logo-tile ${bonuses[i] ?? ''}">${ch}</span>`).join('')}</div>`;

export function showTitle({ bests, dailyKey, canResume }, on) {
  const best = (n) => (n ? `Best ${n}` : 'No best yet');
  const el = show('titleScreen', `
    <div class="title-main">
      <div class="logo">${logoRow('SPELL', { 1: 'dl', 4: 'spark' })}${logoRow('BOUND', { 2: 'gem', 4: 'tw' })}<div class="logo-sub">TILES</div></div>
      <p class="tagline">Spell words across the felt. <b>Link</b> each word to the last letter of the one before and watch the chain multiplier climb.</p>
      <div class="modes">
        ${canResume ? '<button class="mode-btn primary" data-mode="resume"><span class="m-icon" style="background:#0f6b40">&#9654;</span><span><span class="m-name">Resume run</span><br><span class="m-desc">Back to the table</span></span><span class="m-best"></span></button>' : ''}
        <button class="mode-btn ${canResume ? '' : 'primary'}" data-mode="run"><span class="m-icon" style="background:#1b8c51">1</span><span><span class="m-name">Spellbound Run</span><br><span class="m-desc">${RUN_STAGES} stages · rising targets · draft Relics</span></span><span class="m-best">${best(bests.run)}</span></button>
        <button class="mode-btn" data-mode="daily"><span class="m-icon" style="background:#2a8fd6">2</span><span><span class="m-name">Daily Seed</span><br><span class="m-desc">${dailyKey} · same tiles for everyone</span></span><span class="m-best">${best(bests.daily)}</span></button>
        <button class="mode-btn" data-mode="endless"><span class="m-icon" style="background:#d2531a">3</span><span><span class="m-name">Endless</span><br><span class="m-desc">No last stage · how far can you go?</span></span><span class="m-best">${best(bests.endless)}</span></button>
      </div>
    </div>
    <div class="howto">
      <h2>How to play</h2>
      <ol>
        <li><b>Spell</b> a word of 3+ letters by dragging across touching tiles (sideways, up, down or diagonal), or just <b>type</b> it.</li>
        <li>Score the stage <b>target</b> within <b>${WORDS_PER_STAGE} words</b>. Spare words pay bonus points and shop rerolls.</li>
        <li>Clear a stage, then <b>draft a Relic</b> that bends the rules for the rest of the run.</li>
      </ol>
      <div class="twist"><b>The Chain twist:</b> start your next word with the <b>last letter</b> of your previous one (TIGER &rarr; RIVER &rarr; ROAST) and the multiplier grows x1.5, x2, x2.5... Break the link and it resets.</div>
      <div class="legend">
        <div><span class="lt" style="background:#2a8fd6;color:#fff">2L</span>Letter scores double</div>
        <div><span class="lt" style="background:#d2373c;color:#fff">3W</span>Whole word x3</div>
        <div><span class="lt" style="background:#e08a00">${BONUS_BADGE.spark}</span>Spark: +1 chain link</div>
        <div><span class="lt" style="background:linear-gradient(150deg,#7a52e0,#24b3a3)">${BONUS_BADGE.gem}</span>Gem: any letter</div>
      </div>
      <div class="controls"><b>Mouse/touch:</b> drag a word and let go to cast, or tap tiles then Cast. <b>Keyboard:</b> type letters, <b>Enter</b> cast, <b>Backspace</b> undo, <b>Esc</b> clear, <b>Space</b> reshuffle. The speaker button mutes.</div>
    </div>`);
  el.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => on.mode(button.dataset.mode)));
}

export function showShop(run, on) {
  const c = run.clear;
  const el = show('shopScreen', `
    <div class="shop">
      <h1>Stage ${c.stage} cleared!</h1>
      <div class="clear-stats">
        <div class="stat"><span>Stage score</span><b>${c.score} / ${c.target}</b></div>
        <div class="stat hl"><span>Spare words</span><b>${c.spare} &rarr; +${c.bonus}</b></div>
        <div class="stat"><span>Best word</span><b>${run.bestWord ? run.bestWord.word : '-'}</b></div>
        <div class="stat"><span>Longest chain</span><b>${run.longestChain}</b></div>
        <div class="stat hl"><span>Run total</span><b>${run.totalScore}</b></div>
      </div>
      <h2>Choose a Relic for stage ${c.stage + 1}</h2>
      <div class="offers">
        ${run.offers.map((id, i) => `
          <button class="relic-card" data-relic="${id}" style="--c:${RELICS[id].color}">
            <span class="r-key">${i + 1}</span>
            <span class="r-icon">${relicIcon(id)}</span>
            <span><span class="r-name">${RELICS[id].name}</span><br><span class="r-text">${RELICS[id].text}</span></span>
          </button>`).join('')}
      </div>
      <div class="shop-actions">
        <button class="btn gold" id="rerollBtn" ${run.rerolls > 0 ? '' : 'disabled'}>Reroll (${run.rerolls}) <kbd>R</kbd></button>
        <span class="owned">${run.relics.length ? `Owned: ${run.relics.map((id) => RELICS[id].name).join(', ')}` : 'Pick with a click or keys 1-3'}</span>
      </div>
    </div>`);
  el.querySelectorAll('[data-relic]').forEach((button) => button.addEventListener('click', () => on.pick(button.dataset.relic)));
  $('rerollBtn').addEventListener('click', on.reroll);
}

export function showEnd(run, best, on) {
  const won = run.phase === 'won';
  const cleared = won ? run.stage : run.stage - 1;
  const el = show('endScreen', `
    <div class="end">
      <h1>${won ? 'The spell is complete!' : 'The ink runs dry...'}</h1>
      <p class="verdict">${won ? `All ${run.stage} stages cleared.` : `Stage ${run.stage} needed ${run.target}; you cast ${run.stageScore}.`} ${run.totalScore >= best && run.totalScore > 0 ? '<b style="color:#d2531a">New best!</b>' : `Best: ${best}`}</p>
      <div class="clear-stats">
        <div class="stat hl"><span>Final score</span><b>${run.totalScore}</b></div>
        <div class="stat"><span>Stages cleared</span><b>${cleared}</b></div>
        <div class="stat"><span>Best word</span><b>${run.bestWord ? `${run.bestWord.word} +${run.bestWord.total}` : '-'}</b></div>
        <div class="stat"><span>Longest chain</span><b>${run.longestChain}</b></div>
        <div class="stat"><span>Relics</span><b>${run.relics.length}</b></div>
      </div>
      <div class="words">${run.log.map((entry) => `<span>${entry.word}</span>`).join('')}</div>
      <div class="end-actions">
        <button class="btn primary" id="againBtn">Play again <kbd>Enter</kbd></button>
        <button class="btn" id="menuBtn">Menu</button>
      </div>
    </div>`);
  $('againBtn').addEventListener('click', on.again);
  $('menuBtn').addEventListener('click', on.menu);
  return el;
}
