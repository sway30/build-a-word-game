// Spellbound Tiles: the hand-in program (Node 22, standard library only).
//
// The game itself is the static folder game/ (index.html, style.css, words.txt and the ES modules
// in game/src), which any static server can host and a desktop browser plays offline. This program
// copies game/ and screenshots/ into the output folder and writes dossier.json, the summary the
// judge reads, with the make.fun library vendored unchanged in vendor/makefun-game.ts.
//
//   node serve.ts                                        play locally on http://localhost:8080
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts  build the hand-in into ./out

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The gate scorer's limits for this bounty, as RULES.txt and the starter give them. */
const SPELLBOUND_CAPS: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

/** Copy one folder of the repository into the output, failing loudly when it is missing. */
function handIn(folder: string): void {
  const from = join(repoRoot, folder);
  if (!existsSync(from)) throw new Error(`main.ts: ${folder}/ is missing beside main.ts`);
  cpSync(from, join(outputDir, folder), { recursive: true });
}

/** A short list of what went out, so a local run shows the hand-in at a glance. */
function describeShots(): string {
  const shots = readdirSync(join(outputDir, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
  return shots.map((name) => `${name} (${Math.round(statSync(join(outputDir, 'screenshots', name)).size / 1024)} KiB)`).join(', ');
}

mkdirSync(outputDir, { recursive: true });
handIn('game');
handIn('screenshots');

try {
  const dossier = buildDossier(outputDir, SPELLBOUND_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Spellbound Tiles handed in to ${outputDir}: dossier.json (${dossier.length} bytes); screenshots ${describeShots()}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // buildDossier names the first cap or rule the hand-in breaks; nothing is written then.
  console.error(`main.ts: no dossier.json written: ${error.message}`);
  process.exitCode = 1;
}
