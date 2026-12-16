// Every painting in the museum is drawn here, in code, from shapes.
// No image assets: a painter per object kind, a themed backdrop per gallery,
// and the copy rendered by applying each difference's mutation.

import { PANEL } from './galleries.js';
import { mulberry } from './rng.js';

const INK = 'rgba(38,28,20,0.35)';
const CREAM = '#fff8ea';

function shape(ctx, fill, draw) {
  ctx.beginPath();
  draw();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function circ(ctx, x, y, r, fill) {
  shape(ctx, fill, () => ctx.arc(x, y, r, 0, Math.PI * 2));
}

function rect(ctx, x, y, w, h, fill) {
  shape(ctx, fill, () => ctx.rect(x, y, w, h));
}

function tri(ctx, x1, y1, x2, y2, x3, y3, fill) {
  shape(ctx, fill, () => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); });
}

function line(ctx, x1, y1, x2, y2, color, w) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// Each painter draws inside a box of size s centred on (0,0), already flipped.
const PAINTERS = {
  cloud(ctx, s, c) {
    circ(ctx, -s * 0.22, s * 0.08, s * 0.26, CREAM);
    circ(ctx, s * 0.05, -s * 0.08, s * 0.34, CREAM);
    circ(ctx, s * 0.3, s * 0.1, s * 0.24, CREAM);
    rect(ctx, -s * 0.42, s * 0.05, s * 0.84, s * 0.24, CREAM);
    circ(ctx, 0, s * 0.12, s * 0.09, c);
  },
  bird(ctx, s, c) {
    ctx.beginPath();
    ctx.arc(-s * 0.2, 0, s * 0.24, Math.PI * 1.05, Math.PI * 1.95);
    ctx.arc(s * 0.2, 0, s * 0.24, Math.PI * 1.05, Math.PI * 1.95);
    ctx.strokeStyle = c;
    ctx.lineWidth = s * 0.09;
    ctx.lineCap = 'round';
    ctx.stroke();
    circ(ctx, 0, s * 0.16, s * 0.1, c);
  },
  star(ctx, s, c) {
    shape(ctx, c, () => {
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? s * 0.48 : s * 0.2;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    });
  },
  balloon(ctx, s, c, a) {
    circ(ctx, 0, -s * 0.16, s * 0.34, c);
    tri(ctx, -s * 0.08, s * 0.14, s * 0.08, s * 0.14, 0, s * 0.26, c);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.26);
    ctx.quadraticCurveTo(s * 0.18, s * 0.38, 0, s * 0.52);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    circ(ctx, -s * 0.12, -s * 0.28, s * 0.09, a);
  },
  kite(ctx, s, c, a) {
    tri(ctx, 0, -s * 0.5, s * 0.34, 0, 0, s * 0.1, c);
    tri(ctx, 0, -s * 0.5, -s * 0.34, 0, 0, s * 0.1, a);
    tri(ctx, -s * 0.34, 0, s * 0.34, 0, 0, s * 0.46, c);
    line(ctx, 0, s * 0.46, s * 0.2, s * 0.66, INK, 1.6);
    circ(ctx, s * 0.12, s * 0.58, s * 0.07, a);
  },
  house(ctx, s, c, a) {
    rect(ctx, -s * 0.36, -s * 0.02, s * 0.72, s * 0.48, CREAM);
    tri(ctx, -s * 0.46, -s * 0.02, s * 0.46, -s * 0.02, 0, -s * 0.44, c);
    rect(ctx, -s * 0.1, s * 0.14, s * 0.2, s * 0.32, a);
    rect(ctx, -s * 0.3, s * 0.08, s * 0.16, s * 0.16, '#ffe9a8');
    rect(ctx, s * 0.14, s * 0.08, s * 0.16, s * 0.16, '#ffe9a8');
    rect(ctx, s * 0.2, -s * 0.42, s * 0.12, s * 0.24, c);
  },
  tower(ctx, s, c, a) {
    rect(ctx, -s * 0.2, -s * 0.28, s * 0.4, s * 0.74, CREAM);
    tri(ctx, -s * 0.3, -s * 0.28, s * 0.3, -s * 0.28, 0, -s * 0.58, c);
    circ(ctx, 0, -s * 0.02, s * 0.13, a);
    rect(ctx, -s * 0.08, s * 0.2, s * 0.16, s * 0.26, c);
    tri(ctx, 0, -s * 0.58, 0, -s * 0.78, s * 0.24, -s * 0.68, a);
  },
  tree(ctx, s, c, a) {
    rect(ctx, -s * 0.06, s * 0.08, s * 0.12, s * 0.4, '#7d4a21');
    circ(ctx, 0, -s * 0.18, s * 0.36, c);
    circ(ctx, -s * 0.26, s * 0.04, s * 0.24, c);
    circ(ctx, s * 0.26, s * 0.04, s * 0.24, c);
    circ(ctx, -s * 0.14, -s * 0.2, s * 0.07, a);
    circ(ctx, s * 0.16, -s * 0.02, s * 0.07, a);
    circ(ctx, s * 0.02, -s * 0.36, s * 0.07, a);
  },
  pine(ctx, s, c, a) {
    rect(ctx, -s * 0.05, s * 0.3, s * 0.1, s * 0.2, '#7d4a21');
    tri(ctx, -s * 0.38, s * 0.34, s * 0.38, s * 0.34, 0, -s * 0.08, c);
    tri(ctx, -s * 0.3, s * 0.02, s * 0.3, s * 0.02, 0, -s * 0.36, c);
    tri(ctx, -s * 0.2, -s * 0.26, s * 0.2, -s * 0.26, 0, -s * 0.58, c);
    circ(ctx, 0, -s * 0.6, s * 0.08, a);
  },
  tent(ctx, s, c, a) {
    tri(ctx, -s * 0.48, s * 0.42, s * 0.48, s * 0.42, 0, -s * 0.42, c);
    tri(ctx, -s * 0.18, s * 0.42, s * 0.18, s * 0.42, 0, -s * 0.05, a);
    line(ctx, 0, -s * 0.42, 0, -s * 0.62, INK, 2);
    tri(ctx, 0, -s * 0.62, 0, -s * 0.46, s * 0.22, -s * 0.54, a);
  },
  wheel(ctx, s, c, a) {
    ctx.beginPath();
    ctx.arc(0, -s * 0.08, s * 0.42, 0, Math.PI * 2);
    ctx.strokeStyle = c;
    ctx.lineWidth = s * 0.06;
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const x = Math.cos(ang) * s * 0.42;
      const y = -s * 0.08 + Math.sin(ang) * s * 0.42;
      line(ctx, 0, -s * 0.08, x, y, c, s * 0.035);
      circ(ctx, x, y, s * 0.09, i % 2 ? a : CREAM);
    }
    line(ctx, 0, -s * 0.08, -s * 0.3, s * 0.5, INK, s * 0.05);
    line(ctx, 0, -s * 0.08, s * 0.3, s * 0.5, INK, s * 0.05);
  },
  rocket(ctx, s, c, a) {
    shape(ctx, CREAM, () => {
      ctx.moveTo(0, -s * 0.56);
      ctx.quadraticCurveTo(s * 0.3, -s * 0.2, s * 0.24, s * 0.3);
      ctx.lineTo(-s * 0.24, s * 0.3);
      ctx.quadraticCurveTo(-s * 0.3, -s * 0.2, 0, -s * 0.56);
    });
    circ(ctx, 0, -s * 0.12, s * 0.13, a);
    tri(ctx, -s * 0.24, s * 0.05, -s * 0.46, s * 0.42, -s * 0.22, s * 0.34, c);
    tri(ctx, s * 0.24, s * 0.05, s * 0.46, s * 0.42, s * 0.22, s * 0.34, c);
    tri(ctx, -s * 0.13, s * 0.32, s * 0.13, s * 0.32, 0, s * 0.62, '#f2a541');
  },
  umbrella(ctx, s, c, a) {
    shape(ctx, c, () => {
      ctx.arc(0, s * 0.05, s * 0.46, Math.PI, 0);
      ctx.closePath();
    });
    tri(ctx, -s * 0.46, s * 0.05, 0, -s * 0.41, -s * 0.15, s * 0.05, a);
    tri(ctx, s * 0.46, s * 0.05, 0, -s * 0.41, s * 0.15, s * 0.05, a);
    line(ctx, 0, s * 0.05, 0, s * 0.44, INK, s * 0.06);
    ctx.beginPath();
    ctx.arc(s * 0.1, s * 0.44, s * 0.1, Math.PI, 0, true);
    ctx.strokeStyle = INK;
    ctx.lineWidth = s * 0.06;
    ctx.stroke();
  },
  arch(ctx, s, c, a) {
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.4, s * 0.46);
      ctx.lineTo(-s * 0.4, -s * 0.1);
      ctx.arc(0, -s * 0.1, s * 0.4, Math.PI, 0);
      ctx.lineTo(s * 0.4, s * 0.46);
      ctx.lineTo(s * 0.18, s * 0.46);
      ctx.lineTo(s * 0.18, -s * 0.08);
      ctx.arc(0, -s * 0.08, s * 0.18, 0, Math.PI, true);
      ctx.lineTo(-s * 0.18, s * 0.46);
      ctx.closePath();
    });
    circ(ctx, 0, -s * 0.42, s * 0.09, a);
  },
  boat(ctx, s, c, a) {
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.48, s * 0.18);
      ctx.lineTo(s * 0.48, s * 0.18);
      ctx.lineTo(s * 0.32, s * 0.44);
      ctx.lineTo(-s * 0.32, s * 0.44);
      ctx.closePath();
    });
    line(ctx, 0, s * 0.18, 0, -s * 0.52, INK, s * 0.05);
    tri(ctx, s * 0.04, -s * 0.5, s * 0.04, s * 0.12, s * 0.4, s * 0.12, CREAM);
    tri(ctx, -s * 0.04, -s * 0.4, -s * 0.04, s * 0.12, -s * 0.32, s * 0.12, a);
    circ(ctx, 0, s * 0.3, s * 0.07, CREAM);
  },
  clock(ctx, s, c, a) {
    rect(ctx, -s * 0.16, s * 0.1, s * 0.32, s * 0.38, c);
    circ(ctx, 0, -s * 0.16, s * 0.34, CREAM);
    ctx.beginPath();
    ctx.arc(0, -s * 0.16, s * 0.34, 0, Math.PI * 2);
    ctx.strokeStyle = c;
    ctx.lineWidth = s * 0.08;
    ctx.stroke();
    line(ctx, 0, -s * 0.16, 0, -s * 0.38, INK, s * 0.06);
    line(ctx, 0, -s * 0.16, s * 0.18, -s * 0.06, INK, s * 0.06);
    circ(ctx, 0, -s * 0.16, s * 0.06, a);
  },
  lamp(ctx, s, c, a) {
    line(ctx, 0, -s * 0.1, 0, s * 0.5, INK, s * 0.08);
    circ(ctx, 0, -s * 0.26, s * 0.24, '#ffe9a8');
    ctx.beginPath();
    ctx.arc(0, -s * 0.26, s * 0.24, 0, Math.PI * 2);
    ctx.strokeStyle = c;
    ctx.lineWidth = s * 0.07;
    ctx.stroke();
    tri(ctx, -s * 0.3, -s * 0.42, s * 0.3, -s * 0.42, 0, -s * 0.62, c);
    rect(ctx, -s * 0.18, s * 0.46, s * 0.36, s * 0.1, a);
  },
  mushroom(ctx, s, c, a) {
    rect(ctx, -s * 0.14, s * 0.02, s * 0.28, s * 0.42, CREAM);
    shape(ctx, c, () => {
      ctx.arc(0, s * 0.06, s * 0.46, Math.PI, 0);
      ctx.closePath();
    });
    circ(ctx, -s * 0.2, -s * 0.16, s * 0.09, CREAM);
    circ(ctx, s * 0.14, -s * 0.26, s * 0.11, CREAM);
    circ(ctx, s * 0.3, -s * 0.04, s * 0.07, a);
  },
  flower(ctx, s, c, a) {
    line(ctx, 0, s * 0.1, 0, s * 0.52, '#3f7d5d', s * 0.07);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      circ(ctx, Math.cos(ang) * s * 0.24, -s * 0.14 + Math.sin(ang) * s * 0.24, s * 0.17, c);
    }
    circ(ctx, 0, -s * 0.14, s * 0.16, a);
    circ(ctx, -s * 0.14, s * 0.32, s * 0.12, '#5f9e6e');
  },
  cat(ctx, s, c, a) {
    shape(ctx, c, () => ctx.ellipse(0, s * 0.18, s * 0.34, s * 0.26, 0, 0, Math.PI * 2));
    circ(ctx, -s * 0.3, -s * 0.12, s * 0.24, c);
    tri(ctx, -s * 0.48, -s * 0.24, -s * 0.34, -s * 0.52, -s * 0.2, -s * 0.28, c);
    tri(ctx, -s * 0.24, -s * 0.3, -s * 0.1, -s * 0.54, -s * 0.04, -s * 0.26, c);
    ctx.beginPath();
    ctx.moveTo(s * 0.3, s * 0.1);
    ctx.quadraticCurveTo(s * 0.58, -s * 0.1, s * 0.48, -s * 0.44);
    ctx.strokeStyle = c;
    ctx.lineWidth = s * 0.11;
    ctx.lineCap = 'round';
    ctx.stroke();
    circ(ctx, -s * 0.38, -s * 0.14, s * 0.045, '#26201c');
    circ(ctx, -s * 0.2, -s * 0.14, s * 0.045, '#26201c');
    circ(ctx, 0, s * 0.18, s * 0.1, a);
  },
  flag(ctx, s, c, a) {
    line(ctx, -s * 0.3, -s * 0.52, -s * 0.3, s * 0.52, INK, s * 0.07);
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.3, -s * 0.52);
      ctx.quadraticCurveTo(s * 0.1, -s * 0.62, s * 0.46, -s * 0.44);
      ctx.quadraticCurveTo(s * 0.1, -s * 0.3, -s * 0.3, -s * 0.18);
      ctx.closePath();
    });
    circ(ctx, s * 0.02, -s * 0.4, s * 0.1, a);
    circ(ctx, -s * 0.3, -s * 0.58, s * 0.07, a);
  },
  gem(ctx, s, c, a) {
    shape(ctx, c, () => {
      ctx.moveTo(-s * 0.4, -s * 0.14);
      ctx.lineTo(-s * 0.16, -s * 0.42);
      ctx.lineTo(s * 0.16, -s * 0.42);
      ctx.lineTo(s * 0.4, -s * 0.14);
      ctx.lineTo(0, s * 0.48);
      ctx.closePath();
    });
    line(ctx, -s * 0.4, -s * 0.14, s * 0.4, -s * 0.14, a, s * 0.05);
    line(ctx, 0, s * 0.48, -s * 0.16, -s * 0.42, a, s * 0.04);
    line(ctx, 0, s * 0.48, s * 0.16, -s * 0.42, a, s * 0.04);
  },
  book(ctx, s, c, a) {
    rect(ctx, -s * 0.36, -s * 0.44, s * 0.72, s * 0.9, c);
    rect(ctx, -s * 0.26, -s * 0.34, s * 0.52, s * 0.7, CREAM);
    line(ctx, -s * 0.16, -s * 0.18, s * 0.16, -s * 0.18, a, s * 0.06);
    line(ctx, -s * 0.16, 0, s * 0.16, 0, a, s * 0.06);
    line(ctx, -s * 0.16, s * 0.18, s * 0.08, s * 0.18, a, s * 0.06);
    rect(ctx, s * 0.18, -s * 0.44, s * 0.1, s * 0.34, a);
  },
  lantern(ctx, s, c, a) {
    line(ctx, 0, -s * 0.62, 0, -s * 0.4, INK, s * 0.05);
    shape(ctx, c, () => ctx.ellipse(0, 0, s * 0.36, s * 0.44, 0, 0, Math.PI * 2));
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.18, s * 0.44, 0, 0, Math.PI * 2);
    ctx.strokeStyle = a;
    ctx.lineWidth = s * 0.045;
    ctx.stroke();
    line(ctx, -s * 0.36, 0, s * 0.36, 0, a, s * 0.045);
    rect(ctx, -s * 0.16, -s * 0.5, s * 0.32, s * 0.1, a);
    rect(ctx, -s * 0.16, s * 0.4, s * 0.32, s * 0.1, a);
    circ(ctx, 0, 0, s * 0.1, '#ffe9a8');
  },
  shell(ctx, s, c, a) {
    shape(ctx, c, () => {
      ctx.moveTo(0, s * 0.42);
      ctx.arc(0, s * 0.1, s * 0.44, Math.PI * 0.95, Math.PI * 0.05);
      ctx.closePath();
    });
    for (let i = -2; i <= 2; i++) {
      line(ctx, 0, s * 0.4, i * s * 0.19, -s * 0.3 + Math.abs(i) * s * 0.07, a, s * 0.045);
    }
    circ(ctx, 0, s * 0.42, s * 0.09, a);
  },
  cactus(ctx, s, c, a) {
    shape(ctx, '#3f8a5d', () => ctx.roundRect(-s * 0.16, -s * 0.52, s * 0.32, s * 1.0, s * 0.16));
    shape(ctx, '#3f8a5d', () => ctx.roundRect(-s * 0.46, -s * 0.24, s * 0.2, s * 0.44, s * 0.1));
    shape(ctx, '#3f8a5d', () => ctx.roundRect(s * 0.26, -s * 0.38, s * 0.2, s * 0.5, s * 0.1));
    circ(ctx, 0, -s * 0.56, s * 0.12, c);
    circ(ctx, -s * 0.36, -s * 0.28, s * 0.08, a);
  },
  snowman(ctx, s, c, a) {
    circ(ctx, 0, s * 0.26, s * 0.34, '#ffffff');
    circ(ctx, 0, -s * 0.24, s * 0.24, '#ffffff');
    rect(ctx, -s * 0.24, -s * 0.52, s * 0.48, s * 0.09, c);
    rect(ctx, -s * 0.15, -s * 0.78, s * 0.3, s * 0.28, c);
    tri(ctx, 0, -s * 0.22, s * 0.3, -s * 0.16, 0, -s * 0.12, '#f28c28');
    circ(ctx, -s * 0.09, -s * 0.3, s * 0.04, '#26201c');
    circ(ctx, 0, s * 0.16, s * 0.05, a);
    circ(ctx, 0, s * 0.34, s * 0.05, a);
    line(ctx, -s * 0.3, s * 0.1, -s * 0.56, -s * 0.14, '#7d4a21', s * 0.06);
  },
  pumpkin(ctx, s, c, a) {
    shape(ctx, '#e87e28', () => ctx.ellipse(0, s * 0.08, s * 0.46, s * 0.38, 0, 0, Math.PI * 2));
    ctx.beginPath();
    ctx.ellipse(0, s * 0.08, s * 0.24, s * 0.38, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125,74,33,0.55)';
    ctx.lineWidth = s * 0.045;
    ctx.stroke();
    rect(ctx, -s * 0.06, -s * 0.46, s * 0.12, s * 0.2, '#3f7d5d');
    tri(ctx, -s * 0.26, -s * 0.04, -s * 0.08, -s * 0.04, -s * 0.17, s * 0.12, '#26201c');
    tri(ctx, s * 0.08, -s * 0.04, s * 0.26, -s * 0.04, s * 0.17, s * 0.12, '#26201c');
    shape(ctx, '#26201c', () => {
      ctx.moveTo(-s * 0.24, s * 0.22);
      ctx.quadraticCurveTo(0, s * 0.4, s * 0.24, s * 0.22);
      ctx.quadraticCurveTo(0, s * 0.3, -s * 0.24, s * 0.22);
    });
    circ(ctx, 0, -s * 0.34, s * 0.07, c);
  },
  fish(ctx, s, c, a) {
    shape(ctx, c, () => ctx.ellipse(-s * 0.05, 0, s * 0.4, s * 0.26, 0, 0, Math.PI * 2));
    tri(ctx, s * 0.3, 0, s * 0.58, -s * 0.3, s * 0.58, s * 0.3, a);
    tri(ctx, -s * 0.05, -s * 0.22, s * 0.14, -s * 0.22, s * 0.02, -s * 0.44, a);
    circ(ctx, -s * 0.26, -s * 0.06, s * 0.06, '#26201c');
    ctx.beginPath();
    ctx.arc(s * 0.02, 0, s * 0.2, -Math.PI / 2, Math.PI / 2);
    ctx.strokeStyle = a;
    ctx.lineWidth = s * 0.05;
    ctx.stroke();
  },
  key(ctx, s, c, a) {
    ctx.beginPath();
    ctx.arc(-s * 0.28, 0, s * 0.24, 0, Math.PI * 2);
    ctx.strokeStyle = c;
    ctx.lineWidth = s * 0.13;
    ctx.stroke();
    line(ctx, -s * 0.06, 0, s * 0.5, 0, c, s * 0.13);
    line(ctx, s * 0.34, 0, s * 0.34, s * 0.26, c, s * 0.11);
    line(ctx, s * 0.5, 0, s * 0.5, s * 0.34, a, s * 0.11);
    circ(ctx, -s * 0.28, 0, s * 0.08, a);
  },
};

export const PAINTER_KINDS = Object.keys(PAINTERS);

function drawObject(ctx, obj, theme) {
  const painter = PAINTERS[obj.kind];
  if (!painter) return;
  const color = theme.pal[obj.c % theme.pal.length];
  const accent = theme.pal[(obj.c + 3) % theme.pal.length];
  ctx.save();
  ctx.translate(obj.x, obj.y);
  // Soft contact shadow for things that stand on the ground.
  if (obj.layer > 0) {
    ctx.beginPath();
    ctx.ellipse(0, obj.s * 0.5, obj.s * 0.42, obj.s * 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(38,28,20,0.16)';
    ctx.fill();
  }
  ctx.scale(obj.flip, 1);
  painter(ctx, obj.s, color, accent);
  if (obj.pat) {
    ctx.fillStyle = 'rgba(255,248,234,0.9)';
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + 0.5;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * obj.s * 0.3, Math.sin(ang) * obj.s * 0.3, obj.s * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function backdrop(ctx, scene) {
  const { theme } = scene;
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL.h);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.62, theme.sky[1]);
  grad.addColorStop(0.63, theme.ground);
  grad.addColorStop(1, theme.ground2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL.w, PANEL.h);

  // Sun or moon, fixed per exhibit so it is never itself a difference.
  const rng = mulberry(scene.seed + 4242);
  const orbX = 70 + rng() * (PANEL.w - 140);
  if (theme.orb === 'sun') {
    circ(ctx, orbX, 62, 30, '#ffd94a');
    circ(ctx, orbX, 62, 22, '#ffe98a');
  } else {
    circ(ctx, orbX, 62, 26, '#f6f1d8');
    circ(ctx, orbX + 13, 54, 22, theme.sky[0]);
  }

  // Far skyline / hills silhouette, identical on both paintings.
  ctx.beginPath();
  ctx.moveTo(0, 300);
  let x = 0;
  while (x < PANEL.w) {
    const w = 34 + rng() * 58;
    const h = 226 + rng() * 66;
    ctx.lineTo(x, h);
    ctx.lineTo(x + w, h);
    x += w;
  }
  ctx.lineTo(PANEL.w, 300);
  ctx.closePath();
  ctx.fillStyle = theme.far;
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Ground path sweeping through the foreground.
  ctx.beginPath();
  ctx.moveTo(PANEL.w * 0.42, 300);
  ctx.quadraticCurveTo(PANEL.w * 0.5, 390, PANEL.w * 0.3, PANEL.h);
  ctx.lineTo(PANEL.w * 0.72, PANEL.h);
  ctx.quadraticCurveTo(PANEL.w * 0.56, 390, PANEL.w * 0.58, 300);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,248,234,0.35)';
  ctx.fill();

  // Scattered ground speckle.
  ctx.fillStyle = 'rgba(38,28,20,0.12)';
  for (let i = 0; i < 90; i++) {
    ctx.beginPath();
    ctx.arc(rng() * PANEL.w, 306 + rng() * (PANEL.h - 312), 1.6 + rng() * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// side 0 = ORIGINAL, side 1 = THE COPY (mutations applied).
export function drawPainting(ctx, scene, side) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL.w, PANEL.h);
  ctx.clip();
  backdrop(ctx, scene);
  const mutByIndex = new Map();
  if (side === 1) for (const d of scene.diffs) mutByIndex.set(d.index, d.mut);
  const ordered = scene.objects
    .map((obj, index) => ({ obj, index }))
    .sort((a, b) => a.obj.layer - b.obj.layer || a.obj.y - b.obj.y);
  for (const { obj, index } of ordered) {
    const mut = mutByIndex.get(index);
    if (mut && mut.hidden) continue;
    if (mut) {
      drawObject(ctx, { ...obj, kind: mut.kind, c: mut.c, flip: mut.flip, s: mut.s, pat: mut.pat, x: obj.x + mut.dx }, scene.theme);
    } else {
      drawObject(ctx, obj, scene.theme);
    }
  }
  ctx.restore();
}
