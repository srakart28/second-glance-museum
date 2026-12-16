// The fifteen galleries of the Museum of Almosts and the exhibit builder.
// Pure data + pure functions: no DOM here, so the test suite can build all
// 150 exhibits in Node and prove every difference is real and visible.

import { mulberry, pick, shuffle, range } from './rng.js';

export const PANEL = { w: 560, h: 470 };
export const EXHIBITS_PER_GALLERY = 10;
export const DIFFS_PER_EXHIBIT = 8;

const SKY = ['cloud', 'bird', 'star', 'balloon', 'kite'];

export const GALLERIES = [
  { name: 'Harbour Gallery', sky: ['#7ec8e3', '#dff3f7'], far: '#5b8fa8', ground: '#e8d8a8', ground2: '#cbb877', orb: 'sun',
    pal: ['#e4572e', '#f2a541', '#2e86ab', '#f6f7eb', '#8c5e58', '#3f7d5d'],
    mid: ['boat', 'house', 'tower', 'tree', 'arch'], groundKinds: ['lamp', 'shell', 'flag', 'flower', 'cat', 'gem', 'umbrella'] },
  { name: 'Clockwork Gallery', sky: ['#c9b8e8', '#f3e9ff'], far: '#8a76b8', ground: '#d9c7a7', ground2: '#b89b6d', orb: 'moon',
    pal: ['#7b5ea7', '#e8b44a', '#4a6fa5', '#c65d3d', '#f4ead5', '#5d8a66'],
    mid: ['tower', 'house', 'clock', 'arch', 'tree'], groundKinds: ['key', 'lamp', 'book', 'gem', 'cat', 'flag', 'mushroom'] },
  { name: 'Amber Gallery', sky: ['#f7c873', '#fdeeda'], far: '#c98a4b', ground: '#e5b877', ground2: '#c48f4e', orb: 'sun',
    pal: ['#b5522a', '#e88f3a', '#7d4a21', '#f7e3b8', '#a63d40', '#5f7248'],
    mid: ['tent', 'house', 'tree', 'arch', 'tower'], groundKinds: ['lantern', 'pumpkin', 'book', 'flag', 'cat', 'flower', 'gem'] },
  { name: 'Frost Gallery', sky: ['#a8d8ea', '#eef9ff'], far: '#7fb3c8', ground: '#f4fbff', ground2: '#cfe8f2', orb: 'moon',
    pal: ['#3d7ea6', '#e4572e', '#f2c14e', '#ffffff', '#6a9e8f', '#8856a8'],
    mid: ['pine', 'house', 'tower', 'tree', 'arch'], groundKinds: ['snowman', 'lamp', 'mushroom', 'cat', 'flag', 'gem', 'flower'] },
  { name: 'Coral Gallery', sky: ['#5ec8c0', '#d8f6f0'], far: '#3d9e96', ground: '#f2e3b3', ground2: '#dfc98a', orb: 'sun',
    pal: ['#ff7f66', '#ffb347', '#2a9d8f', '#f6f7eb', '#e4572e', '#5e60ce'],
    mid: ['boat', 'arch', 'tree', 'house', 'tower'], groundKinds: ['shell', 'fish', 'flower', 'gem', 'cat', 'flag', 'umbrella'] },
  { name: 'Lantern Gallery', sky: ['#3b3f6b', '#8a6bb8'], far: '#4a4478', ground: '#6b5b8e', ground2: '#52456e', orb: 'moon',
    pal: ['#ffb347', '#ff7f66', '#f6e7c1', '#e4572e', '#7ec8e3', '#c65d8f'],
    mid: ['house', 'tower', 'arch', 'tree', 'tent'], groundKinds: ['lantern', 'cat', 'flag', 'book', 'mushroom', 'gem', 'flower'] },
  { name: 'Alpine Gallery', sky: ['#8ecae6', '#eaf6fb'], far: '#6a9eb8', ground: '#a8c69f', ground2: '#7fa874', orb: 'sun',
    pal: ['#c65d3d', '#f2a541', '#3f7d5d', '#f6f7eb', '#7b5ea7', '#2e86ab'],
    mid: ['pine', 'house', 'tower', 'tree', 'tent'], groundKinds: ['mushroom', 'flower', 'cat', 'lamp', 'flag', 'snowman', 'gem'] },
  { name: 'Library Gallery', sky: ['#8a6b4f', '#d9c2a3'], far: '#6e543d', ground: '#b08968', ground2: '#8a6b4f', orb: 'moon',
    pal: ['#a63d40', '#e8b44a', '#3f6d5d', '#f4ead5', '#5b4a8a', '#c65d3d'],
    mid: ['arch', 'tower', 'house', 'clock', 'tree'], groundKinds: ['book', 'key', 'lamp', 'cat', 'gem', 'lantern', 'flag'] },
  { name: 'Caravan Gallery', sky: ['#f2a65a', '#fde8cd'], far: '#c47b4a', ground: '#eed29a', ground2: '#d9b877', orb: 'sun',
    pal: ['#b5522a', '#e8b44a', '#7d4a21', '#f7e3b8', '#3f7d5d', '#a63d40'],
    mid: ['tent', 'tree', 'arch', 'tower', 'house'], groundKinds: ['cactus', 'lantern', 'flag', 'cat', 'gem', 'flower', 'pumpkin'] },
  { name: 'Reliquary Gallery', sky: ['#5d8a66', '#d8ecd8'], far: '#446b4e', ground: '#8fae7d', ground2: '#6d8a5e', orb: 'sun',
    pal: ['#e8b44a', '#c65d3d', '#3f7d5d', '#f4ead5', '#8856a8', '#2e86ab'],
    mid: ['arch', 'tree', 'tower', 'house', 'pine'], groundKinds: ['mushroom', 'gem', 'key', 'flower', 'cat', 'lantern', 'flag'] },
  { name: 'Arcade Gallery', sky: ['#2b2d5c', '#6b4a9e'], far: '#3d3f78', ground: '#4a4478', ground2: '#38335e', orb: 'moon',
    pal: ['#ff5d8f', '#ffb347', '#4ae3b5', '#f6f7eb', '#5e60ce', '#e4572e'],
    mid: ['wheel', 'rocket', 'tower', 'house', 'arch'], groundKinds: ['gem', 'cat', 'flag', 'lamp', 'book', 'mushroom', 'flower'] },
  { name: 'Harvest Gallery', sky: ['#f7d08a', '#fdf3d8'], far: '#c99a5b', ground: '#c9a86a', ground2: '#a8864e', orb: 'sun',
    pal: ['#e4572e', '#f2a541', '#a63d40', '#f7e3b8', '#5f7248', '#7d4a21'],
    mid: ['house', 'tree', 'tent', 'tower', 'arch'], groundKinds: ['pumpkin', 'flower', 'cat', 'flag', 'mushroom', 'lantern', 'book'] },
  { name: 'Aquarium Gallery', sky: ['#1d6f8e', '#7ec8e3'], far: '#155a75', ground: '#2a9d8f', ground2: '#1f7a6e', orb: 'moon',
    pal: ['#ffb347', '#ff7f66', '#f6f7eb', '#4ae3b5', '#e4572e', '#f2c14e'],
    mid: ['arch', 'boat', 'tree', 'tower', 'house'], groundKinds: ['fish', 'shell', 'gem', 'flower', 'cat', 'flag', 'mushroom'] },
  { name: 'Cherry Gallery', sky: ['#f9c5d5', '#fdeef4'], far: '#d98cae', ground: '#b8d8a8', ground2: '#93ba82', orb: 'sun',
    pal: ['#e4577e', '#ffb3c8', '#ffffff', '#7d4a5e', '#5f8a66', '#f2a541'],
    mid: ['tree', 'house', 'arch', 'tower', 'pine'], groundKinds: ['lantern', 'flower', 'cat', 'flag', 'umbrella', 'book', 'gem'] },
  { name: 'Planetarium Gallery', sky: ['#1b2340', '#3d4a78'], far: '#2a3358', ground: '#3d4470', ground2: '#2c3154', orb: 'moon',
    pal: ['#f2c14e', '#7ec8e3', '#f6f7eb', '#e4577e', '#4ae3b5', '#b8a8e8'],
    mid: ['rocket', 'tower', 'arch', 'house', 'wheel'], groundKinds: ['gem', 'cat', 'flag', 'lamp', 'book', 'mushroom', 'key'] },
];

export const TOTAL_EXHIBITS = GALLERIES.length * EXHIBITS_PER_GALLERY;

// Kinds whose silhouette reads clearly when mirrored.
const FLIPPABLE = new Set(['boat', 'cat', 'flag', 'bird', 'kite', 'fish', 'umbrella', 'rocket', 'key', 'tent', 'arch']);

function place(rng, objects, kind, layer, yLo, yHi, sLo, sHi, palCount) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const s = range(rng, sLo, sHi);
    const x = range(rng, 34, PANEL.w - 34);
    const y = range(rng, yLo, yHi);
    let crowded = false;
    for (const o of objects) {
      if (o.layer !== layer) continue;
      const dx = o.x - x;
      const dy = o.y - y;
      const min = (o.s + s) * 0.34;
      if (dx * dx + dy * dy < min * min) { crowded = true; break; }
    }
    if (crowded) continue;
    const obj = {
      kind, layer, x, y, s,
      c: Math.floor(rng() * palCount),
      flip: rng() < 0.5 ? 1 : -1,
      pat: rng() < 0.3 ? 1 : 0,
    };
    objects.push(obj);
    return obj;
  }
  return null;
}

export function buildExhibit(level, salt = 0) {
  const galleryIndex = Math.floor(level / EXHIBITS_PER_GALLERY) % GALLERIES.length;
  const theme = GALLERIES[galleryIndex];
  const seed = (level + 1) * 2654435761 + salt * 40503 + 97;
  const rng = mulberry(seed);
  const objects = [];

  for (let i = 0; i < 13; i++) {
    place(rng, objects, pick(rng, SKY), 0, 36, 168, 24, 52, theme.pal.length);
  }
  for (let i = 0; i < 16; i++) {
    place(rng, objects, pick(rng, theme.mid), 1, 196, 322, 56, 106, theme.pal.length);
  }
  for (let i = 0; i < 46; i++) {
    place(rng, objects, pick(rng, theme.groundKinds), 2, 318, 438, 27, 48, theme.pal.length);
  }

  // Choose eight liars: big enough to see, spread across the painting.
  const candidates = shuffle(rng, objects.filter((o) => o.layer > 0 && o.s >= 30));
  const chosen = [];
  for (const cand of candidates) {
    if (chosen.length >= DIFFS_PER_EXHIBIT) break;
    if (chosen.every((o) => Math.hypot(o.x - cand.x, o.y - cand.y) >= 92)) chosen.push(cand);
  }
  // Extremely defensive fallback (never seen in tests): relax the spread.
  for (const cand of candidates) {
    if (chosen.length >= DIFFS_PER_EXHIBIT) break;
    if (!chosen.includes(cand)) chosen.push(cand);
  }

  const types = shuffle(rng, ['vanish', 'recolor', 'flip', 'grow', 'shift', 'pattern', 'swap', 'shrink']);
  const diffs = chosen.map((obj, i) => {
    let type = types[i % types.length];
    if (type === 'flip' && !FLIPPABLE.has(obj.kind)) type = 'recolor';
    const mut = { kind: obj.kind, c: obj.c, flip: obj.flip, s: obj.s, dx: 0, pat: obj.pat, hidden: false };
    if (type === 'vanish') mut.hidden = true;
    if (type === 'recolor') mut.c = (obj.c + 2 + Math.floor(rng() * 3)) % theme.pal.length;
    if (type === 'flip') mut.flip = -obj.flip;
    if (type === 'grow') mut.s = obj.s * 1.5;
    if (type === 'shrink') mut.s = obj.s * 0.52;
    if (type === 'shift') mut.dx = (obj.x < PANEL.w / 2 ? 1 : -1) * range(rng, 24, 34);
    if (type === 'pattern') mut.pat = obj.pat ? 0 : 1;
    if (type === 'swap') {
      const pool = obj.layer === 1 ? theme.mid : theme.groundKinds;
      let next = pick(rng, pool);
      if (next === obj.kind) next = pool[(pool.indexOf(next) + 1) % pool.length];
      mut.kind = next;
    }
    return { index: objects.indexOf(obj), type, x: obj.x, y: obj.y, s: obj.s, mut };
  });

  return {
    level,
    galleryIndex,
    theme,
    seed,
    objects,
    diffs,
    par: 75 + (level % EXHIBITS_PER_GALLERY) * 6,
  };
}

export function exhibitTitle(level) {
  const gallery = GALLERIES[Math.floor(level / EXHIBITS_PER_GALLERY) % GALLERIES.length];
  return `${gallery.name} · Exhibit ${(level % EXHIBITS_PER_GALLERY) + 1}`;
}
