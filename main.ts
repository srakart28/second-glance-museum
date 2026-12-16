// Second Glance — Museum of Almosts: the hand-in program (Node 22).
//
// The game itself is the static site under game/ (open game/index.html in a
// desktop browser; it plays offline with keyboard and mouse). This program
// validates the entry the way the grader will — game present, 3–4 real
// screenshots within the size cap, no stray network references — then copies
// game/ and screenshots/ to the output directory and writes dossier.json
// with the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts        # play locally at http://localhost:8080

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const problems: string[] = [];

function check(condition: boolean, complaint: string): void {
  if (!condition) problems.push(complaint);
}

// The game must be present and self-contained.
const indexHtml = join(here, 'game', 'index.html');
check(existsSync(indexHtml), 'game/index.html is missing');
const gameFiles: string[] = [];
function walk(dir: string, rel: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) walk(join(dir, entry.name), path);
    else if (entry.isFile()) gameFiles.push(path);
  }
}
if (existsSync(join(here, 'game'))) walk(join(here, 'game'), '');
for (const needed of ['index.html', 'src/main.js', 'src/galleries.js', 'src/paint.js', 'src/audio.js', 'src/rng.js']) {
  check(gameFiles.includes(needed), `game/${needed} is missing`);
}
// Offline means offline: no http(s) references inside the game files.
for (const file of gameFiles) {
  const body = readFileSync(join(here, 'game', file), 'utf8');
  check(!/https?:\/\//.test(body), `game/${file} references the network`);
}

// Screenshots: 3 or 4 real renders, each within the dossier cap.
const shotsDir = join(here, 'screenshots');
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  : [];
check(shots.length >= 3 && shots.length <= 4, `expected 3-4 screenshots, found ${shots.length}`);
for (const shot of shots) {
  const bytes = statSync(join(shotsDir, shot)).size;
  check(bytes > 4000, `screenshots/${shot} looks blank (${bytes} bytes)`);
  check(bytes <= 262144, `screenshots/${shot} is ${bytes} bytes, over the 262144 cap`);
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`second-glance: ${problem}`);
  process.exit(1);
}

// Fresh output directory (empty it, never delete the directory itself:
// the grader mounts /output and removing it breaks the run).
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`second-glance: dossier refused: ${err.message}`);
    process.exit(1);
  }
  throw err;
}

console.log('Second Glance — Museum of Almosts');
console.log('150 exhibits · 15 galleries · 8 differences each · 1,200 lies');
console.log(`game files: ${gameFiles.length} · screenshots: ${shots.join(', ')}`);
console.log(`dossier written to ${join(out, 'dossier.json')}`);
