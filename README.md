[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sway30/build-a-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/sway30/build-a-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Built for the [make.fun Build a Word Game Bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

# Spellbound Tiles

A word-chaining tile game on a sunlit tabletop. Spell words across a 5x5 board of beveled letter
tiles, and **link** each word to the last letter of the one before it (TIGER → RIVER → ROAST) to
grow the Chain multiplier: x1.5, x2, x2.5 and up. Break the link and it resets.

- **Run** of 8 stages, each with a target score and 8 words to reach it. Spare words pay bonus points and shop rerolls.
- **Bonus tiles:** 2L (letter x2), 3W (word x3), Spark (+1 chain link), Gem (wildcard, any letter).
- **Relic draft** after each stage: Vowel Surge, Golden Consonant, Long-Word Lens, Spare Quill, Shuffle Satchel, Spark Plug, Gem Cutter, Linkmaster's Ring, Ember Heart, Iron Anchor, Prism Shard, Star Charm.
- **Modes:** Spellbound Run, Daily Seed (the same tiles for everyone that day) and Endless.
- **Controls:** drag across tiles and let go, or tap tiles then Cast; or type letters (the path is found for you), Enter to cast, Backspace, Esc to clear, Space to reshuffle.

No dependencies and no network: the dictionary is `game/words.txt` (about 3,700 base words, grown to
11,000+ forms by English spelling rules in `game/src/dictionary.js`), and every sound is made with the Web Audio API.

## Run it

    node serve.ts                 # http://localhost:8080
    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # the hand-in: out/game, out/screenshots, out/dossier.json

## Screenshots

`python3 tools/shoot.py` (with the server running) stages each scene in `shots.json` through the game's own
`?shot=` URLs in headless Chromium and writes `screenshots/`.
