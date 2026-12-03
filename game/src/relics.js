// The Relics drafted between stages: what each one is called, what it does in one line, and its
// colours and icon for the shop card. Their effects are read where they apply (scoring.js,
// board.js boardMods, run.js) by id, so every rule stays next to the thing it changes.

export const RELICS = {
  vowel: { name: 'Vowel Surge', text: 'At least 9 vowels on the board, and fresh tiles favour vowels.', color: '#2f9fd8', icon: 'drop' },
  golden: { name: 'Golden Consonant', text: 'J, K, Qu, V, W, X, Z and F tiles score triple.', color: '#e0a21b', icon: 'crown' },
  long: { name: 'Long-Word Lens', text: 'Words of 6 or more letters score x2.', color: '#7b4fd6', icon: 'lens' },
  quill: { name: 'Spare Quill', text: '+2 words every stage (an extra rack slot).', color: '#1f9d6a', icon: 'quill' },
  satchel: { name: 'Shuffle Satchel', text: '+2 Reshuffles every stage.', color: '#c46a2b', icon: 'bag' },
  plug: { name: 'Spark Plug', text: 'Chain Sparks appear twice as often and add 2 links each.', color: '#f2c12e', icon: 'bolt' },
  cutter: { name: 'Gem Cutter', text: 'Wildcard Gems appear 3x as often and score 4 points.', color: '#16a085', icon: 'gem' },
  ring: { name: "Linkmaster's Ring", text: 'Each chain link adds x0.75 instead of x0.5.', color: '#d64561', icon: 'ring' },
  ember: { name: 'Ember Heart', text: 'The first word of every stage scores x2.', color: '#e4572e', icon: 'heart' },
  anchor: { name: 'Iron Anchor', text: 'A word that breaks the chain only drops one link, not all.', color: '#4a6378', icon: 'anchor' },
  prism: { name: 'Prism Shard', text: '2x Letter tiles count triple instead.', color: '#3fb8c9', icon: 'prism' },
  star: { name: 'Star Charm', text: 'Every word scores +15%. Stacks.', color: '#f08a24', icon: 'star' },
};

/** Draw `count` different relics the run does not own yet (Star Charm always may repeat). */
export function draftRelics(rng, owned, count = 3) {
  const pool = Object.keys(RELICS).filter((id) => id === 'star' || !owned.includes(id));
  rng.shuffle(pool);
  return pool.slice(0, count);
}

const ICONS = {
  drop: '<path d="M32 8 C22 24 16 32 16 40 a16 16 0 0 0 32 0 C48 32 42 24 32 8z"/>',
  crown: '<path d="M10 46 L14 18 L26 32 L32 14 L38 32 L50 18 L54 46z"/><rect x="10" y="48" width="44" height="6" rx="2"/>',
  lens: '<circle cx="27" cy="27" r="15" fill="none" stroke-width="7" stroke="currentColor"/><rect x="36" y="38" width="8" height="20" rx="3" transform="rotate(-45 40 48)"/>',
  quill: '<path d="M50 8 C30 12 18 30 16 50 L22 50 C24 36 34 22 50 8z"/><path d="M14 54 L22 46" stroke="currentColor" stroke-width="4"/>',
  bag: '<path d="M16 24 h32 l4 30 h-40z"/><path d="M24 24 a8 10 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="5"/>',
  bolt: '<path d="M36 6 L14 36 H30 L26 58 L50 26 H34z"/>',
  gem: '<path d="M18 12 H46 L56 26 L32 56 L8 26z"/>',
  ring: '<circle cx="32" cy="36" r="16" fill="none" stroke="currentColor" stroke-width="7"/><path d="M24 12 L32 4 L40 12 L32 20z"/>',
  heart: '<path d="M32 54 C10 38 8 26 14 18 C20 10 30 12 32 20 C34 12 44 10 50 18 C56 26 54 38 32 54z"/>',
  anchor: '<circle cx="32" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="5"/><path d="M29 18 h6 v30 h-6z"/><path d="M12 36 C14 50 24 56 32 56 C40 56 50 50 52 36" fill="none" stroke="currentColor" stroke-width="6"/>',
  prism: '<path d="M32 6 L56 52 H8z"/>',
  star: '<path d="M32 6 L39 24 L58 25 L43 37 L48 56 L32 45 L16 56 L21 37 L6 25 L25 24z"/>',
};

export function relicIcon(id) {
  const relic = RELICS[id];
  return `<svg viewBox="0 0 64 64" aria-hidden="true" style="color:${relic.color}" fill="currentColor">${ICONS[relic.icon]}</svg>`;
}
