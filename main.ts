// Lantern Tide — hand-in program (Node 22, standard library only).
// The game itself is game/ (static files, offline, keyboard + mouse).
// This program does two things, deterministically, well inside 10 s:
//   1. It plays a whole seeded day with an auto-angler against the very
//      state machine the browser uses (game/src/lake-state.js) and
//      prints the action log — casts, bites, catches, escapes, buys —
//      so a grader can see the game actually plays and always ends.
//   2. It copies game/ and screenshots/ to /output and writes
//      /output/dossier.json with the vendored make.fun library.
// Outside the grader:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';
// @ts-ignore — plain JS module shared with the browser game
import { createGame, update, press, release, buy, dayWorth } from './game/src/lake-state.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---- 1. a seeded day, played by an auto-angler -------------------------
function playSeededDay(seed: number): string[] {
  const s = createGame(seed);
  const log: string[] = [`lantern-tide seed=${seed}`];
  const dt = 1 / 30;
  let castTarget = 0.85;
  let seenCatches = 0;
  for (let step = 0; step < 30 * 600 && s.mode !== 'dayend'; step++) {
    if (s.mode === 'menu') press(s);
    else if (s.mode === 'aim') {
      // Spend the day's earnings like a player would, then cast again.
      for (let i = 0; i < 3; i++) if (s.upgrades[['bait','line','lantern'][i]] < 3 && buy(s, i)) log.push(`buy shop[${i}] coins=${s.coins}`);
      castTarget = 0.22 + ((s.stats.casts * 41) % 74) / 100;   // vary the depth
      press(s);
    } else if (s.mode === 'power' && s.power >= castTarget) {
      release(s);
      log.push(`cast #${s.stats.casts} power=${castTarget.toFixed(2)}`);
    } else if (s.mode === 'bite') {
      press(s);
      if (s.fish) log.push(`hooked ${s.fish.species.name} ${s.fish.kg}kg at ${s.fish.dist.toFixed(0)}m`);
    } else if (s.mode === 'reel' && s.fish) {
      s.holding = s.fish.tension < 60;    // reel, ease off before the red
    } else if (s.mode === 'caught' || s.mode === 'escaped') {
      if (s.catches.length > seenCatches) {
        seenCatches = s.catches.length;
        const c = s.catches[s.catches.length - 1];
        log.push(`caught ${c.name} ${c.kg}kg worth ${c.value} (total ${s.catches.length})`);
      }
      press(s);
    }
    update(s, dt);
    s.events.length = 0;
  }
  log.push(
    `day over: casts=${s.stats.casts} bites=${s.stats.bites} hooked=${s.stats.hooked} ` +
    `caught=${s.catches.length} escaped=${s.stats.escaped} snapped=${s.stats.snapped} ` +
    `best=${s.stats.bestKg}kg worth=${dayWorth(s)} coins=${s.coins} score=${s.score}`,
  );
  for (const c of s.catches) log.push(`  log: ${c.name} ${c.kg}kg ${c.value} coins`);
  return log;
}

for (const line of playSeededDay(20261213)) console.log(line);

// ---- 2. hand in game/, screenshots/ and the dossier --------------------
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json ${dossier.length} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
