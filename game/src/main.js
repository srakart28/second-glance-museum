// Second Glance — Museum of Almosts.
// 150 exhibits in 15 galleries. Every exhibit hangs twice: the ORIGINAL and
// THE COPY, and the copy always lies in eight places. Click either painting
// to ring a difference on both. Keyboard reticle, magnifier lens, hints,
// campaign / daily / blitz / zen modes, stars and streaks, all offline.

import { GALLERIES, PANEL, TOTAL_EXHIBITS, buildExhibit, exhibitTitle } from './galleries.js';
import { drawPainting } from './paint.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { clamp } from './rng.js';

const W = 1280;
const H = 720;
const PANEL_Y = 118;
const PANEL_X = [36, W - 36 - PANEL.w];
const MODES = ['CAMPAIGN', 'DAILY', 'BLITZ', 'ZEN'];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

// ---------- persistent progress ----------
const SAVE_KEY = 'second-glance-museum-v1';
let save = { stars: {}, best: 0, muted: false };
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) save = { ...save, ...JSON.parse(raw) };
} catch { /* private mode: play without saving */ }
setMuted(!!save.muted);

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

// ---------- state ----------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const state = {
  screen: 'play', // play | gallery | help
  mode: 0,
  level: 0,
  salt: 0,
  scene: null,
  found: new Set(),
  foundAt: new Map(),
  mistakes: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  startedAt: 0,
  elapsed: 0,
  finished: null, // 'complete' | 'failed'
  message: 'Click a difference on either painting — the copy lies in 8 places.',
  hintIndex: -1,
  hintUntil: 0,
  marks: [], // wrong-click X marks {panel,x,y,until}
  shakeUntil: 0,
  mouse: { x: -99, y: -99, stillSince: 0 },
  reticle: { panel: 0, x: PANEL.w / 2, y: PANEL.h / 2, active: false },
  frozen: !!shot,
};

const panelCanvas = [document.createElement('canvas'), document.createElement('canvas')];
for (const c of panelCanvas) { c.width = PANEL.w; c.height = PANEL.h; }

function renderPanels() {
  for (let side = 0; side < 2; side++) {
    drawPainting(panelCanvas[side].getContext('2d'), state.scene, side);
  }
}

function loadExhibit(level, salt = 0) {
  state.level = ((level % TOTAL_EXHIBITS) + TOTAL_EXHIBITS) % TOTAL_EXHIBITS;
  state.salt = salt;
  state.scene = buildExhibit(state.level, salt);
  state.found = new Set();
  state.foundAt = new Map();
  state.mistakes = 0;
  state.streak = 0;
  state.finished = null;
  state.hintIndex = -1;
  state.marks = [];
  state.startedAt = performance.now();
  state.elapsed = 0;
  state.screen = 'play';
  renderPanels();
  announce(`${exhibitTitle(state.level)}. 8 differences to find.`);
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function left() {
  return state.scene.diffs.length - state.found.size;
}

function timeLeftBlitz() {
  return Math.max(0, 60 - state.elapsed);
}

// ---------- actions ----------
function markAt(panel, x, y) {
  if (state.screen !== 'play' || state.finished) return;
  let best = -1;
  let bestDist = Infinity;
  state.scene.diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dx = d.x + (panel === 1 ? d.mut.dx : 0) - x;
    const dy = d.y - y;
    const dist = Math.hypot(dx, dy);
    const radius = Math.max(30, d.s * 0.72);
    if (dist < radius && dist < bestDist) { best = i; bestDist = dist; }
  });
  if (best >= 0) {
    state.found.add(best);
    state.foundAt.set(best, performance.now());
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = 100 + (state.streak - 1) * 25;
    state.score += gained;
    if (state.hintIndex === best) state.hintIndex = -1;
    sfx('find', state.streak);
    state.message = left() > 0
      ? `Found it! +${gained} · ${left()} still hiding.`
      : 'Every lie exposed. The curator approves.';
    announce(`Difference found. ${left()} left.`);
    if (left() === 0) finishExhibit(true);
  } else {
    state.streak = 0;
    state.mistakes += 1;
    state.score = Math.max(0, state.score - 40);
    state.shakeUntil = performance.now() + 260;
    state.marks.push({ panel, x, y, until: performance.now() + 700 });
    sfx('wrong');
    const mode = MODES[state.mode];
    if (mode !== 'ZEN' && state.mistakes >= 3) {
      state.message = 'Three wrong guesses — the copy keeps its secrets.';
      finishExhibit(false);
    } else {
      state.message = mode === 'ZEN'
        ? 'Not there. Take your time — Zen has no penalties.'
        : `Not there. ${3 - state.mistakes} ${3 - state.mistakes === 1 ? 'mistake' : 'mistakes'} left.`;
    }
    announce(state.message);
  }
}

function finishExhibit(won) {
  state.finished = won ? 'complete' : 'failed';
  if (won) {
    const stars = state.mistakes === 0 && state.elapsed <= state.scene.par ? 3
      : state.mistakes <= 1 ? 2 : 1;
    state.lastStars = stars;
    if ((save.stars[state.level] || 0) < stars) save.stars[state.level] = stars;
    if (state.score > save.best) save.best = state.score;
    persist();
    sfx('complete');
  } else {
    state.lastStars = 0;
    sfx('fail');
  }
}

function useHint() {
  if (state.screen !== 'play' || state.finished || left() === 0) return;
  const hidden = state.scene.diffs.map((d, i) => i).filter((i) => !state.found.has(i));
  state.hintIndex = hidden[Math.floor(Math.random() * hidden.length)];
  state.hintUntil = performance.now() + 2600;
  state.score = Math.max(0, state.score - 75);
  state.message = 'The curator coughs near one of them… (−75)';
  sfx('hint');
}

function nextExhibit() {
  sfx('click');
  if (MODES[state.mode] === 'DAILY') {
    loadExhibit(state.level + 1, state.salt + 1);
  } else {
    loadExhibit(state.level + 1);
  }
  state.message = `${exhibitTitle(state.level)} — 8 new lies.`;
}

function cycleMode() {
  state.mode = (state.mode + 1) % MODES.length;
  const mode = MODES[state.mode];
  sfx('click');
  if (mode === 'DAILY') {
    const now = new Date();
    const daySeed = now.getFullYear() * 372 + (now.getMonth() + 1) * 31 + now.getDate();
    loadExhibit(daySeed % TOTAL_EXHIBITS, daySeed);
    state.message = 'Daily exhibit — a fresh copy every day.';
  } else if (mode === 'BLITZ') {
    loadExhibit(state.level);
    state.message = 'Blitz: 60 seconds per exhibit. Chain them!';
  } else if (mode === 'ZEN') {
    loadExhibit(state.level);
    state.message = 'Zen: no timer, no mistakes, just looking.';
  } else {
    loadExhibit(state.level);
    state.message = 'Campaign: 150 exhibits, 15 galleries, 1,200 lies.';
  }
}

// ---------- buttons ----------
function buttons() {
  const y = 664;
  const defs = [
    { id: 'hint', label: 'HINT  (H)', x: 36, w: 150 },
    { id: 'gallery', label: 'GALLERY  (G)', x: 198, w: 180 },
    { id: 'mode', label: `MODE: ${MODES[state.mode]}  (M)`, x: 390, w: 250 },
    { id: 'restart', label: 'RESTART  (R)', x: 652, w: 180 },
    { id: 'next', label: 'NEXT  (N)', x: 844, w: 150 },
    { id: 'sound', label: isMuted() ? 'SOUND: OFF' : 'SOUND: ON', x: 1006, w: 150 },
    { id: 'help', label: '?', x: 1168, w: 76 },
  ];
  return defs.map((d) => ({ ...d, y, h: 40 }));
}

function pressButton(id) {
  if (id === 'hint') useHint();
  else if (id === 'gallery') { state.screen = state.screen === 'gallery' ? 'play' : 'gallery'; sfx('click'); }
  else if (id === 'mode') cycleMode();
  else if (id === 'restart') { loadExhibit(state.level, state.salt); state.message = 'Same exhibit, fresh eyes.'; }
  else if (id === 'next') nextExhibit();
  else if (id === 'sound') { setMuted(!isMuted()); save.muted = isMuted(); persist(); }
  else if (id === 'help') { state.screen = state.screen === 'help' ? 'play' : 'help'; sfx('click'); }
}

// ---------- input ----------
function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toLogical(event);
  if (Math.hypot(p.x - state.mouse.x, p.y - state.mouse.y) > 6) {
    state.mouse.stillSince = performance.now();
  }
  state.mouse.x = p.x;
  state.mouse.y = p.y;
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toLogical(event);
  state.reticle.active = false;
  if (state.finished) {
    for (const b of overlayButtons()) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { pressOverlay(b.id); return; }
    }
    return;
  }
  if (state.screen === 'gallery') {
    for (const tile of galleryTiles()) {
      if (p.x >= tile.x && p.x <= tile.x + tile.w && p.y >= tile.y && p.y <= tile.y + tile.h) {
        state.mode = 0;
        loadExhibit(tile.level);
        state.message = `${exhibitTitle(tile.level)} — 8 lies to find.`;
        sfx('click');
        return;
      }
    }
  }
  for (const b of buttons()) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { pressButton(b.id); return; }
  }
  if (state.screen !== 'play') return;
  for (let panel = 0; panel < 2; panel++) {
    const lx = p.x - PANEL_X[panel];
    const ly = p.y - PANEL_Y;
    if (lx >= 0 && lx <= PANEL.w && ly >= 0 && ly <= PANEL.h) { markAt(panel, lx, ly); return; }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  const r = state.reticle;
  if (key.startsWith('Arrow')) {
    r.active = true;
    const step = event.shiftKey ? 5 : 20;
    if (key === 'ArrowLeft') r.x -= step;
    if (key === 'ArrowRight') r.x += step;
    if (key === 'ArrowUp') r.y -= step;
    if (key === 'ArrowDown') r.y += step;
    r.x = clamp(r.x, 8, PANEL.w - 8);
    r.y = clamp(r.y, 8, PANEL.h - 8);
    event.preventDefault();
  } else if (key === 'Tab') {
    r.active = true;
    r.panel = 1 - r.panel;
    event.preventDefault();
  } else if (key === 'Enter' || key === ' ') {
    if (state.finished) pressOverlay(state.finished === 'complete' ? 'next' : 'retry');
    else if (r.active) markAt(r.panel, r.x, r.y);
    event.preventDefault();
  } else if (key === 'h' || key === 'H') useHint();
  else if (key === 'g' || key === 'G') pressButton('gallery');
  else if (key === 'm' || key === 'M') cycleMode();
  else if (key === 'r' || key === 'R') pressButton('restart');
  else if (key === 'n' || key === 'N') nextExhibit();
  else if (key === 'Escape') state.screen = 'play';
});

// ---------- gallery tiles ----------
function galleryTiles() {
  const tiles = [];
  const cardW = 392;
  const cardH = 92;
  for (let g = 0; g < GALLERIES.length; g++) {
    const cx = 36 + (g % 3) * (cardW + 16);
    const cy = 118 + Math.floor(g / 3) * (cardH + 12);
    for (let i = 0; i < 10; i++) {
      tiles.push({
        level: g * 10 + i,
        x: cx + 14 + i * 37,
        y: cy + 42,
        w: 32,
        h: 36,
        cardX: cx,
        cardY: cy,
        cardW,
        cardH,
        gallery: g,
      });
    }
  }
  return tiles;
}

function overlayButtons() {
  return [
    { id: 'next', label: state.finished === 'complete' ? 'NEXT EXHIBIT ▸' : 'TRY AGAIN', x: W / 2 - 210, y: 452, w: 200, h: 52 },
    { id: 'gallery', label: 'GALLERY', x: W / 2 + 10, y: 452, w: 200, h: 52 },
  ];
}

function pressOverlay(id) {
  if (id === 'next') nextExhibit();
  else if (id === 'retry') { loadExhibit(state.level, state.salt); }
  else if (id === 'gallery') { state.finished = null; state.screen = 'gallery'; }
  sfx('click');
}

// ---------- drawing ----------
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawWall(now) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#2e2440');
  grad.addColorStop(0.55, '#3d2f52');
  grad.addColorStop(1, '#241b33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Wallpaper diamonds.
  ctx.fillStyle = 'rgba(255,220,150,0.05)';
  for (let y = 24; y < H; y += 48) {
    for (let x = ((y / 48) % 2) * 24 + 12; x < W; x += 48) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
  }
  // Header.
  text('SECOND GLANCE', 36, 34, 34, '#f6e7c1', 'left', 800);
  text('Museum of Almosts · 150 exhibits · 1,200 lies', 38, 66, 16, '#cbb8e8', 'left', 400);
  text(exhibitTitle(state.level), 38, 92, 17, '#ffd94a', 'left', 700);

  // The counter: unmissable, centre top.
  const pulse = 1 + Math.sin(now / 320) * 0.02;
  ctx.save();
  ctx.translate(W / 2, 48);
  ctx.scale(pulse, pulse);
  roundRect(-118, -34, 236, 68, 34);
  ctx.fillStyle = '#ffd94a';
  ctx.fill();
  ctx.strokeStyle = '#8a6b1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(`${left()} LEFT`, 0, 2, 40, '#3a2a08', 'center', 900);
  ctx.restore();
  // Progress pips under the counter.
  for (let i = 0; i < state.scene.diffs.length; i++) {
    ctx.beginPath();
    ctx.arc(W / 2 - 63 + i * 18, 96, 6, 0, Math.PI * 2);
    ctx.fillStyle = state.found.has(i) ? '#4ae3b5' : 'rgba(255,248,234,0.35)';
    ctx.fill();
  }

  // Score cluster, top right.
  const mode = MODES[state.mode];
  const clock = mode === 'BLITZ' ? `${Math.ceil(timeLeftBlitz())}s` : formatTime(state.elapsed);
  text(`SCORE ${state.score}`, W - 36, 30, 24, '#fff8ea', 'right', 800);
  text(`${mode} · ${clock} · streak ×${state.streak}`, W - 36, 58, 16, '#cbb8e8', 'right', 400);
  if (mode !== 'ZEN') {
    for (let i = 0; i < 3; i++) {
      drawHeart(W - 52 - i * 34, 88, 13, i < 3 - state.mistakes ? '#ff5d8f' : 'rgba(255,248,234,0.22)');
    }
  } else {
    text('no mistakes here', W - 36, 88, 15, '#4ae3b5', 'right', 400);
  }
}

function drawHeart(x, y, s, color) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.7);
  ctx.bezierCurveTo(x - s * 1.2, y - s * 0.1, x - s * 0.6, y - s, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.2, y - s * 0.1, x, y + s * 0.7);
  ctx.fillStyle = color;
  ctx.fill();
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function drawPaintingFrame(panel, now) {
  const shake = now < state.shakeUntil ? Math.sin(now / 18) * 4 : 0;
  const x = PANEL_X[panel] + shake;
  const y = PANEL_Y;
  // Gilded frame.
  roundRect(x - 12, y - 12, PANEL.w + 24, PANEL.h + 24, 10);
  const gold = ctx.createLinearGradient(x, y, x + PANEL.w, y + PANEL.h);
  gold.addColorStop(0, '#e8c96a');
  gold.addColorStop(0.5, '#a8842e');
  gold.addColorStop(1, '#e8c96a');
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.strokeStyle = '#6e5518';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.drawImage(panelCanvas[panel], x, y);

  // Rings on found differences, on both paintings.
  state.scene.diffs.forEach((d, i) => {
    if (!state.found.has(i)) return;
    const cx = x + d.x + (panel === 1 ? d.mut.dx : 0);
    const cy = y + d.y;
    const age = state.frozen ? 9999 : now - (state.foundAt.get(i) || now);
    const pop = age < 320 ? 1 + Math.sin((age / 320) * Math.PI) * 0.35 : 1;
    const r = Math.max(26, d.s * 0.62) * pop;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(58,42,8,0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCheck(cx + r * 0.72, cy - r * 0.72);
  });

  // Hint pulse.
  if (state.hintIndex >= 0 && now < state.hintUntil && !state.found.has(state.hintIndex)) {
    const d = state.scene.diffs[state.hintIndex];
    const cx = x + d.x + (panel === 1 ? d.mut.dx : 0);
    const cy = y + d.y;
    const r = 34 + Math.sin(now / 130) * 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(74,227,181,0.95)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Wrong-click marks.
  for (const mark of state.marks) {
    if (mark.panel !== panel || now > mark.until) continue;
    const cx = x + mark.x;
    const cy = y + mark.y;
    ctx.strokeStyle = '#ff5d5d';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 14); ctx.lineTo(cx + 14, cy + 14);
    ctx.moveTo(cx + 14, cy - 14); ctx.lineTo(cx - 14, cy + 14);
    ctx.stroke();
  }

  // Plaque.
  const label = panel === 0 ? 'THE ORIGINAL' : 'THE COPY — it lies';
  roundRect(x + PANEL.w / 2 - 130, y + PANEL.h + 16, 260, 28, 6);
  ctx.fillStyle = '#f6e7c1';
  ctx.fill();
  ctx.strokeStyle = '#a8842e';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(label, x + PANEL.w / 2, y + PANEL.h + 31, 16, '#4a3a10', 'center', 800);
}

function drawCheck(x, y) {
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#2e9e6b';
  ctx.fill();
  ctx.strokeStyle = '#fff8ea';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x - 1.5, y + 5);
  ctx.lineTo(x + 7, y - 5);
  ctx.strokeStyle = '#fff8ea';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawLens(now) {
  if (state.screen !== 'play' || state.finished) return;
  const still = state.frozen ? 9999 : now - state.mouse.stillSince;
  if (still < 350) return;
  for (let panel = 0; panel < 2; panel++) {
    const lx = state.mouse.x - PANEL_X[panel];
    const ly = state.mouse.y - PANEL_Y;
    if (lx < 0 || lx > PANEL.w || ly < 0 || ly > PANEL.h) continue;
    const R = 92;
    const zoom = 1.9;
    ctx.save();
    ctx.beginPath();
    ctx.arc(state.mouse.x, state.mouse.y, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      panelCanvas[panel],
      lx - R / zoom, ly - R / zoom, (R * 2) / zoom, (R * 2) / zoom,
      state.mouse.x - R, state.mouse.y - R, R * 2, R * 2,
    );
    ctx.restore();
    ctx.beginPath();
    ctx.arc(state.mouse.x, state.mouse.y, R, 0, Math.PI * 2);
    ctx.strokeStyle = '#e8c96a';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(state.mouse.x, state.mouse.y, R + 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#6e5518';
    ctx.lineWidth = 2;
    ctx.stroke();
    line2(state.mouse.x + R * 0.72, state.mouse.y + R * 0.72, state.mouse.x + R * 1.25, state.mouse.y + R * 1.25, '#8a6b1e', 16);
    text('×1.9', state.mouse.x, state.mouse.y - R - 16, 17, '#ffd94a', 'center', 800);
  }
}

function line2(x1, y1, x2, y2, color, w) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawReticle() {
  const r = state.reticle;
  if (!r.active || state.screen !== 'play') return;
  const x = PANEL_X[r.panel] + r.x;
  const y = PANEL_Y + r.y;
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.strokeStyle = '#4ae3b5';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  line2(x - 36, y, x - 14, y, '#4ae3b5', 3);
  line2(x + 14, y, x + 36, y, '#4ae3b5', 3);
  line2(x, y - 36, x, y - 14, '#4ae3b5', 3);
  line2(x, y + 14, x, y + 36, '#4ae3b5', 3);
}

function drawBottom() {
  if (state.screen !== 'gallery') text(state.message, W / 2, 646, 16, '#f6e7c1', 'center', 400);
  for (const b of buttons()) {
    const hover = state.mouse.x >= b.x && state.mouse.x <= b.x + b.w
      && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h;
    roundRect(b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = hover ? '#5a4780' : '#43335f';
    ctx.fill();
    ctx.strokeStyle = '#a8842e';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 16, '#fff8ea', 'center', 700);
  }
}

function drawGallery() {
  text('GALLERY MAP', W / 2, 104, 17, '#ffd94a', 'center', 800);
  const tiles = galleryTiles();
  for (let g = 0; g < GALLERIES.length; g++) {
    const first = tiles[g * 10];
    roundRect(first.cardX, first.cardY, first.cardW, first.cardH, 12);
    ctx.fillStyle = 'rgba(255,248,234,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,201,106,0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const theme = GALLERIES[g];
    ctx.beginPath();
    ctx.arc(first.cardX + 24, first.cardY + 22, 10, 0, Math.PI * 2);
    ctx.fillStyle = theme.pal[0];
    ctx.fill();
    text(`${g + 1}. ${theme.name}`, first.cardX + 44, first.cardY + 23, 18, '#fff8ea', 'left', 700);
  }
  for (const tile of tiles) {
    const stars = save.stars[tile.level] || 0;
    const current = tile.level === state.level;
    roundRect(tile.x, tile.y, tile.w, tile.h, 7);
    ctx.fillStyle = current ? '#ffd94a' : stars ? '#2e9e6b' : 'rgba(255,248,234,0.16)';
    ctx.fill();
    text(String(tile.level + 1), tile.x + tile.w / 2, tile.y + 13, 14, current ? '#3a2a08' : '#fff8ea', 'center', 800);
    if (stars) text('★'.repeat(stars), tile.x + tile.w / 2, tile.y + 27, 10, '#ffe98a', 'center', 700);
  }
  const done = Object.keys(save.stars).length;
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  text(`${done} / 150 exhibits solved · ${totalStars} ★ · best score ${save.best} · click any exhibit to play it`,
    W / 2, 646, 16, '#cbb8e8', 'center', 400);
}

function drawHelp() {
  roundRect(W / 2 - 380, 130, 760, 440, 18);
  ctx.fillStyle = 'rgba(36,27,51,0.97)';
  ctx.fill();
  ctx.strokeStyle = '#e8c96a';
  ctx.lineWidth = 3;
  ctx.stroke();
  text('HOW TO PLAY', W / 2, 172, 30, '#ffd94a', 'center', 900);
  const lines = [
    'Every exhibit hangs twice: THE ORIGINAL and THE COPY.',
    'The copy lies in exactly 8 places — things vanish, change colour,',
    'flip, grow, shrink, shift, gain spots, or become something else.',
    '',
    'Click a difference on EITHER painting to ring it on both.',
    'Hold the mouse still for a ×1.9 magnifier lens.',
    'Keyboard: arrows move the reticle, Tab swaps painting, Enter marks.',
    'H hint (−75) · G gallery · M mode · R restart · N next exhibit.',
    '',
    'CAMPAIGN 150 exhibits · DAILY a fresh copy daily',
    'BLITZ 60 seconds each · ZEN no timer, no mistakes.',
    'Three wrong guesses end an exhibit (except in Zen).',
  ];
  lines.forEach((line, i) => text(line, W / 2, 216 + i * 27, 19, '#fff8ea', 'center', 400));
}

function drawFinished() {
  ctx.fillStyle = 'rgba(20,14,32,0.55)';
  ctx.fillRect(0, 0, W, H);
  const won = state.finished === 'complete';
  roundRect(W / 2 - 300, 190, 600, 340, 20);
  ctx.fillStyle = '#fff8ea';
  ctx.fill();
  ctx.strokeStyle = '#a8842e';
  ctx.lineWidth = 4;
  ctx.stroke();
  text(won ? 'EXHIBIT SOLVED!' : 'THE COPY WINS', W / 2, 244, 38, '#3a2a08', 'center', 900);
  if (won) {
    for (let i = 0; i < 3; i++) {
      text('★', W / 2 - 64 + i * 64, 306, 56, i < state.lastStars ? '#f2a541' : '#d9cdb2', 'center', 900);
    }
  } else {
    text(`${left()} ${left() === 1 ? 'lie' : 'lies'} still hiding in the copy.`, W / 2, 306, 22, '#6e5518', 'center', 400);
  }
  text(`${exhibitTitle(state.level)} · time ${formatTime(state.elapsed)} · par ${formatTime(state.scene.par)}`,
    W / 2, 356, 19, '#5a4780', 'center', 400);
  text(`score ${state.score} · best streak ×${state.bestStreak} · mistakes ${state.mistakes}`,
    W / 2, 386, 19, '#5a4780', 'center', 400);
  for (const b of overlayButtons()) {
    roundRect(b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = '#43335f';
    ctx.fill();
    ctx.strokeStyle = '#a8842e';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, '#fff8ea', 'center', 800);
  }
}

function frame(now) {
  if (!state.frozen && state.screen === 'play' && !state.finished) {
    state.elapsed = (now - state.startedAt) / 1000;
    if (MODES[state.mode] === 'BLITZ' && timeLeftBlitz() <= 0) {
      state.message = 'Time! The copy keeps its secrets.';
      finishExhibit(false);
    }
  }
  drawWall(now);
  if (state.screen === 'gallery') {
    drawGallery();
  } else {
    drawPaintingFrame(0, now);
    drawPaintingFrame(1, now);
    // Centre column: versus medallion.
    ctx.beginPath();
    ctx.arc(W / 2, PANEL_Y + PANEL.h / 2, 30, 0, Math.PI * 2);
    ctx.fillStyle = '#43335f';
    ctx.fill();
    ctx.strokeStyle = '#e8c96a';
    ctx.lineWidth = 3;
    ctx.stroke();
    text('vs', W / 2, PANEL_Y + PANEL.h / 2 + 1, 24, '#ffd94a', 'center', 900);
    drawLens(now);
    drawReticle();
    if (state.screen === 'help') drawHelp();
  }
  drawBottom();
  if (state.finished) drawFinished();
  requestAnimationFrame(frame);
}

// ---------- boot / screenshot presets / autotest ----------
function boot() {
  if (shot === 'cover') {
    loadExhibit(52);
    state.score = 740;
    state.streak = 3;
    state.elapsed = 47;
    [0, 2, 5].forEach((i) => { state.found.add(i); state.foundAt.set(i, 0); });
    state.message = 'Found it! +150 · 5 still hiding.';
  } else if (shot === 'gallery') {
    loadExhibit(52);
    for (let i = 0; i < 47; i++) save.stars[i] = (i % 3) + 1;
    save.best = 4820;
    state.screen = 'gallery';
    state.message = 'Pick any exhibit — 150 hang in the museum.';
  } else if (shot === 'lens') {
    loadExhibit(131);
    state.score = 520;
    state.streak = 2;
    state.elapsed = 63;
    [1, 4].forEach((i) => { state.found.add(i); state.foundAt.set(i, 0); });
    state.hintIndex = 0;
    state.hintUntil = Infinity;
    const d = state.scene.diffs[3];
    state.mouse.x = PANEL_X[1] + d.x + d.mut.dx;
    state.mouse.y = PANEL_Y + d.y;
    state.message = 'Hold still for the magnifier — the curator coughs nearby…';
  } else if (shot === 'complete') {
    loadExhibit(8);
    state.score = 1150;
    state.bestStreak = 8;
    state.elapsed = 58;
    state.scene.diffs.forEach((d, i) => { state.found.add(i); state.foundAt.set(i, 0); });
    state.finished = 'complete';
    state.lastStars = 3;
    state.message = 'Every lie exposed. The curator approves.';
  } else {
    loadExhibit(0);
  }
  requestAnimationFrame(frame);

  if (params.get('autotest') === '1') {
    // Play a whole exhibit through the real click path and report in the DOM.
    loadExhibit(37);
    let ok = true;
    for (let i = 0; i < state.scene.diffs.length; i++) {
      const d = state.scene.diffs[i];
      markAt(i % 2, d.x + (i % 2 ? d.mut.dx : 0), d.y);
    }
    ok = state.found.size === 8 && state.finished === 'complete' && left() === 0;
    // A wrong click on a fresh exhibit must cost a mistake, not a find.
    loadExhibit(37);
    markAt(0, 4, 4);
    ok = ok && state.found.size === 0 && state.mistakes === 1;
    document.title = ok ? 'AUTOTEST PASS' : 'AUTOTEST FAIL';
    announce(document.title);
    window.__secondGlanceAutotest = ok;
  }
}

window.__secondGlance = { state, loadExhibit, markAt, buildExhibit };
boot();
