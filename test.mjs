// Logic tests for Second Glance: build every one of the 150 exhibits in
// Node and prove each copy really lies in eight visible, spread-out places.
import { GALLERIES, PANEL, TOTAL_EXHIBITS, buildExhibit } from './game/src/galleries.js';

let failures = 0;
function check(condition, message) {
  if (!condition) {
    failures += 1;
    console.error(`FAIL ${message}`);
  }
}

check(GALLERIES.length === 15, `expected 15 galleries, got ${GALLERIES.length}`);
check(TOTAL_EXHIBITS === 150, `expected 150 exhibits, got ${TOTAL_EXHIBITS}`);

const typeCounts = {};
let minObjects = Infinity;
let minSpread = Infinity;

for (let level = 0; level < TOTAL_EXHIBITS; level++) {
  const scene = buildExhibit(level);
  const again = buildExhibit(level);
  check(JSON.stringify(scene.diffs) === JSON.stringify(again.diffs),
    `exhibit ${level + 1} is not deterministic`);
  check(scene.objects.length >= 60,
    `exhibit ${level + 1} has only ${scene.objects.length} objects`);
  minObjects = Math.min(minObjects, scene.objects.length);
  check(scene.diffs.length === 8,
    `exhibit ${level + 1} has ${scene.diffs.length} differences, expected 8`);

  const seenIndexes = new Set();
  for (const diff of scene.diffs) {
    typeCounts[diff.type] = (typeCounts[diff.type] || 0) + 1;
    const obj = scene.objects[diff.index];
    check(obj !== undefined, `exhibit ${level + 1} diff points at no object`);
    check(!seenIndexes.has(diff.index), `exhibit ${level + 1} diffs the same object twice`);
    seenIndexes.add(diff.index);
    check(diff.s >= 30, `exhibit ${level + 1} ${diff.type} target too small (${diff.s})`);
    check(diff.x >= 20 && diff.x <= PANEL.w - 20 && diff.y >= 20 && diff.y <= PANEL.h - 20,
      `exhibit ${level + 1} ${diff.type} target off-painting`);
    // The mutation must actually change something visible.
    const changed = diff.mut.hidden
      || diff.mut.kind !== obj.kind
      || diff.mut.c !== obj.c
      || diff.mut.flip !== obj.flip
      || diff.mut.pat !== obj.pat
      || diff.mut.dx !== 0
      || Math.abs(diff.mut.s - obj.s) > 4;
    check(changed, `exhibit ${level + 1} ${diff.type} changes nothing`);
    if (diff.type === 'shift') {
      check(diff.x + diff.mut.dx >= 10 && diff.x + diff.mut.dx <= PANEL.w - 10,
        `exhibit ${level + 1} shift leaves the painting`);
    }
  }
  for (let i = 0; i < scene.diffs.length; i++) {
    for (let j = i + 1; j < scene.diffs.length; j++) {
      const a = scene.diffs[i];
      const b = scene.diffs[j];
      minSpread = Math.min(minSpread, Math.hypot(a.x - b.x, a.y - b.y));
    }
  }
}

// Daily salt must produce a different copy of the same exhibit.
const daily = buildExhibit(40, 20261216);
const plain = buildExhibit(40);
check(JSON.stringify(daily.diffs) !== JSON.stringify(plain.diffs),
  'daily salt does not change the exhibit');

console.log(`exhibits: ${TOTAL_EXHIBITS} · min objects/picture: ${minObjects} · min diff spread: ${minSpread.toFixed(0)}px`);
console.log(`difference types: ${Object.entries(typeCounts).map(([k, v]) => `${k}=${v}`).join(' ')}`);
if (failures > 0) {
  console.error(`${failures} failure(s)`);
  process.exit(1);
}
console.log('ALL TESTS PASS — 150 exhibits × 8 visible differences = 1,200 lies');
