// art.js — everything that gets painted, as pixel art drawn in code.
//
// Shapes are described in a 960x540 space, but the game draws them large and
// point-samples them down to a 480x270 grid (see main.js), so every curve ends
// up as hard-edged pixels. One art pixel is PIX (2) units here: things that
// should stay crisp sit on even coordinates, lines are at least 3 units wide so
// they never break up, and anything that moves is snapped to the grid with px().

export const W = 960;
export const H = 540;
export const PIX = 2; // units per art pixel
export const FLOOR_Y = 492; // where feet touch the court
export const BRON_X = 142;
export const TARGET_X = 270; // the ring you tap on
export const LANE_Y = 404;
export const RIM = { x: 806, y: 204, rx: 34, ry: 9 };

export const FONT = '"Pixelify Sans", "DotGothic16", ui-monospace, Menlo, monospace';
export const PIXEL = '"DotGothic16", "Pixelify Sans", ui-monospace, monospace';

export const C = {
  ink: '#3b2244',
  cream: '#fff3dc',
  pink: '#f7a8b8',
  rose: '#e9799a',
  peach: '#ffcf9f',
  gold: '#f7c95a',
  goldDeep: '#e0a034',
  purple: '#6a4c9c',
  purpleDeep: '#4a3370',
  lav: '#b9a3e3',
  teal: '#8fd3c8',
  skin: '#9c6443',
  skinShade: '#85512f',
  hair: '#2b1b2e',
  ball: '#f0884a',
  ballShade: '#c9603a',
  rim: '#ff8f6b',
};

const PI = Math.PI;
const TAU = PI * 2;

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
/** Snap a coordinate to the art-pixel grid. */
export const px = (v) => Math.round(v / PIX) * PIX;
const mix = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
  };
}

/** Small seeded PRNG so the skyline and stars are the same on every visit. */
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- path helpers ----------------------------------------------------------

export function circle(g, x, y, r) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
}

export function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
}

export function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/** A rectangle with one-step notched corners: the pixel-art "rounded" panel. */
export function prect(g, x, y, w, h, s = 4) {
  g.beginPath();
  g.moveTo(x + s, y);
  g.lineTo(x + w - s, y);
  g.lineTo(x + w - s, y + s);
  g.lineTo(x + w, y + s);
  g.lineTo(x + w, y + h - s);
  g.lineTo(x + w - s, y + h - s);
  g.lineTo(x + w - s, y + h);
  g.lineTo(x + s, y + h);
  g.lineTo(x + s, y + h - s);
  g.lineTo(x, y + h - s);
  g.lineTo(x, y + s);
  g.lineTo(x + s, y + s);
  g.closePath();
}

function inked(g, fill, lw = 3) {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = lw;
  g.strokeStyle = C.ink;
  g.stroke();
}

/** A rounded arm or leg: a fat polyline with an ink outline. */
function limb(g, pts, w, color) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.strokeStyle = C.ink;
  g.lineWidth = w + 6;
  g.stroke();
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
}

export function star4(g, x, y, r, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * PI) / 4;
    const rr = i % 2 ? r * 0.36 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
}

export function heart(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.6, y - s * 1.0, x, y - s * 0.3);
  g.bezierCurveTo(x + s * 0.6, y - s * 1.0, x + s * 1.3, y - s * 0.1, x, y + s * 0.9);
  g.closePath();
}

/** Text. This is the one thing drawn at full screen resolution, in a pixel typeface. */
export function label(g, str, x, y, o = {}) {
  // the pixel typeface has fi/fl/ff ligatures that read badly; a zero-width non-joiner keeps the letters apart
  str = String(str).replace(/f(?=[fijlt])/g, 'f‌');
  g.save();
  g.font = `${o.weight ?? 700} ${o.size ?? 16}px ${o.font ?? FONT}`;
  g.textAlign = o.align ?? 'center';
  g.textBaseline = o.base ?? 'middle';
  if (o.alpha != null) g.globalAlpha *= o.alpha;
  if (o.stroke) {
    g.lineJoin = 'miter';
    g.miterLimit = 2.5;
    g.lineWidth = o.sw ?? 6;
    g.strokeStyle = o.stroke;
    g.strokeText(str, x, y);
  }
  g.fillStyle = o.fill ?? C.cream;
  g.fillText(str, x, y);
  g.restore();
}

// ---- backdrops (painted once) ------------------------------------------------

export const DUSK = {
  sky: [[0, '#272048'], [0.3, '#4b3a7c'], [0.58, '#9d5d9b'], [0.8, '#ea9288'], [1, '#ffd9a6']],
  glow: '255,238,196',
  sun: '#fff1cf',
  stripes: false,
  far: '#8a5f9a',
  farWin: 'rgba(255,226,170,.5)',
  near: '#54396f',
  nearWin: 'rgba(255,222,150,.9)',
  rail: '#3a2957',
  court: [[0, '#d98d87'], [0.45, '#b6718d'], [1, '#7c5088']],
  edge: 'rgba(255,232,196,.5)',
  line: 'rgba(255,243,220,.42)',
};

/** The same rooftop after dark, for disco fever: neon windows and a striped sun. */
export const DISCO = {
  sky: [[0, '#0d0828'], [0.35, '#22104f'], [0.62, '#5a1a86'], [0.84, '#c2248f'], [1, '#ff6fae']],
  glow: '255,120,200',
  sun: '#ffd3ec',
  stripes: true,
  far: '#3b1d6e',
  farWin: 'rgba(120,235,225,.8)',
  near: '#1c0f3f',
  nearWin: 'rgba(255,120,200,.95)',
  rail: '#120a2c',
  court: [[0, '#5a2a86'], [0.45, '#3a1c66'], [1, '#22123f']],
  edge: 'rgba(255,140,210,.7)',
  line: 'rgba(140,240,230,.55)',
};

const HORIZON = 374;

function skyline(g, r, color, minH, maxH, windows) {
  let x = -12;
  while (x < W) {
    const w = px(28 + r() * 46);
    const h = px(minH + r() * (maxH - minH));
    g.fillStyle = color;
    g.fillRect(x, HORIZON - h, w, h + 2);
    if (r() < 0.3) g.fillRect(x + px(w * 0.3), HORIZON - h - 12, 2, 12); // antenna
    if (r() < 0.28) g.fillRect(x + 4, HORIZON - h - 6, px(w * 0.42), 6); // water tank
    g.fillStyle = windows;
    for (let wy = HORIZON - h + 8; wy < HORIZON - 10; wy += 12) {
      for (let wx = x + 6; wx < x + w - 8; wx += 10) if (r() < 0.3) g.fillRect(wx, wy, 4, 6);
    }
    x += w + px(r() * 5);
  }
}

/** The smooth parts: sky and court gradients. These get dithered. */
function paintBase(g, th) {
  let gr = g.createLinearGradient(0, 0, 0, HORIZON);
  for (const [o, col] of th.sky) gr.addColorStop(o, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, HORIZON);
  gr = g.createRadialGradient(600, 322, 30, 600, 322, 280);
  gr.addColorStop(0, `rgba(${th.glow},.8)`);
  gr.addColorStop(1, `rgba(${th.glow},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, W, HORIZON);
  gr = g.createLinearGradient(0, HORIZON, 0, H);
  for (const [o, col] of th.court) gr.addColorStop(o, col);
  g.fillStyle = gr;
  g.fillRect(0, HORIZON, W, H - HORIZON);
}

/** The hard-edged parts, drawn over the dithered base: sun, skyline, court lines, the hoop. */
function paintDetail(g, th) {
  const r = rng(23);

  // the sun, row by row; after dark it wears synthwave stripes
  g.fillStyle = th.sun;
  for (let yy = -70; yy < 70; yy += 2) {
    if (th.stripes && yy > -6 && (yy + 6) % 16 >= 10) continue;
    const half = px(Math.sqrt(70 * 70 - (yy + 1) * (yy + 1)));
    g.fillRect(600 - half, 316 + yy, half * 2, 2);
  }

  skyline(g, r, th.far, 46, 118, th.farWin);
  skyline(g, r, th.near, 24, 78, th.nearWin);

  // rooftop railing
  g.fillStyle = th.rail;
  g.fillRect(0, 344, W, 4);
  g.fillRect(0, 358, W, 2);
  for (let x = 30; x < W; x += 84) g.fillRect(x, 346, 4, HORIZON - 346);
  g.fillStyle = th.edge;
  g.fillRect(0, HORIZON, W, 2);

  // court paint
  g.save();
  g.beginPath();
  g.rect(0, HORIZON + 2, W, H);
  g.clip();
  g.strokeStyle = th.line;
  g.lineWidth = 4;
  ell(g, 850, 486, 430, 96); // three-point arc
  g.stroke();
  ell(g, 610, 486, 78, 20); // free-throw circle
  g.stroke();
  g.fillStyle = th.line; // the paint
  g.fillRect(610, 464, W - 610, 4);
  g.fillRect(610, 504, W - 610, 4);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.07)' : 'rgba(40,20,60,.09)';
    g.fillRect(px(r() * W), px(HORIZON + r() * (H - HORIZON)), 2, 2);
  }
  g.restore();

  // hoop: base, pole, arm and the backboard seen side-on
  g.fillStyle = 'rgba(40,20,60,.3)';
  g.fillRect(876, 500, 64, 4);
  g.fillRect(884, 504, 48, 2);
  g.lineJoin = 'miter';
  prect(g, 888, 490, 40, 12, 2);
  inked(g, C.purpleDeep, 4);
  g.beginPath();
  g.rect(902, 146, 12, 346);
  inked(g, C.purple, 4);
  g.beginPath();
  g.rect(850, 150, 58, 8);
  inked(g, C.purple, 4);
  prect(g, 840, 108, 14, 108, 2);
  inked(g, C.cream, 4);
  g.fillStyle = C.pink;
  g.fillRect(844, 172, 6, 4);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Ordered dithering down to a few levels per channel: smooth gradients become pixel-art bands. */
function dither(canvas, levels) {
  const x = canvas.getContext('2d');
  const im = x.getImageData(0, 0, canvas.width, canvas.height);
  const d = im.data;
  const step = 255 / (levels - 1);
  for (let yy = 0, i = 0; yy < canvas.height; yy++) {
    for (let xx = 0; xx < canvas.width; xx++, i += 4) {
      const th = ((BAYER[(yy & 3) * 4 + (xx & 3)] + 0.5) / 16 - 0.5) * step;
      d[i] = Math.round(clamp(d[i] + th, 0, 255) / step) * step;
      d[i + 1] = Math.round(clamp(d[i + 1] + th, 0, 255) / step) * step;
      d[i + 2] = Math.round(clamp(d[i + 2] + th, 0, 255) / step) * step;
    }
  }
  x.putImageData(im, 0, 0);
}

/** Build one backdrop at art resolution (480x270): dithered gradients with crisp details on top. */
export function makeBackdrop(theme) {
  const low = document.createElement('canvas');
  low.width = W / PIX;
  low.height = H / PIX;
  const lx = low.getContext('2d');
  lx.setTransform(1 / PIX, 0, 0, 1 / PIX, 0, 0);
  paintBase(lx, theme);
  dither(low, 9);

  const SS = 4; // paint details 4x too big, then keep one sample per art pixel
  const big = document.createElement('canvas');
  big.width = low.width * SS;
  big.height = low.height * SS;
  const bx = big.getContext('2d');
  bx.setTransform(SS / PIX, 0, 0, SS / PIX, 0, 0);
  paintDetail(bx, theme);
  lx.setTransform(1, 0, 0, 1, 0, 0);
  lx.imageSmoothingEnabled = false;
  lx.drawImage(big, 0, 0, low.width, low.height);
  return low;
}

// ---- sky: stars, clouds, string lights ------------------------------------

const STARS = (() => {
  const r = rng(5);
  return Array.from({ length: 52 }, () => ({
    x: px(r() * W), y: px(r() * 210), p: r() * TAU, v: 0.6 + r() * 1.6, big: r() < 0.16,
  }));
})();

const CLOUDS = (() => {
  const r = rng(11);
  return Array.from({ length: 6 }, () => ({
    x: r() * W, y: px(70 + r() * 170), s: 0.7 + r() * 0.9, v: 3 + r() * 5, a: 0.2 + r() * 0.2,
  }));
})();

/** fever (0..1) brings the stars out and tints the clouds neon. */
export function drawSky(g, t, fever = 0) {
  g.save();
  g.fillStyle = C.cream;
  for (const s of STARS) {
    const tw = 0.5 + 0.5 * Math.sin(t * s.v + s.p);
    g.globalAlpha = clamp((0.3 + 0.7 * tw) * (1 - s.y / 260) + fever * 0.45);
    g.fillRect(s.x, s.y, 2, 2);
    if (s.big && tw > 0.35) {
      g.fillRect(s.x - 2, s.y, 6, 2);
      g.fillRect(s.x, s.y - 2, 2, 6);
    }
  }
  g.globalAlpha = 1;
  for (const c of CLOUDS) {
    const x = px(((c.x + t * c.v) % (W + 260)) - 130);
    const s = c.s;
    g.fillStyle = fever > 0.5 ? `rgba(200,120,255,${c.a})` : `rgba(255,214,224,${c.a})`;
    g.beginPath(); // flat lofi clouds: two pills fused into one shape
    g.roundRect(x - px(70 * s), c.y, px(140 * s), px(18 * s), 9 * s);
    g.roundRect(x - px(34 * s), c.y - px(12 * s), px(84 * s), px(20 * s), 10 * s);
    g.fill();
  }
  g.restore();
}

const BULBS = [C.gold, C.pink, C.teal, C.lav, C.cream];

export function drawLights(g, beat, fever) {
  const N = 17;
  const wire = (u) => 12 + 26 * 4 * u * (1 - u);
  g.save();
  g.strokeStyle = '#281840';
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    g.lineTo(-10 + u * (W + 20), wire(u));
  }
  g.stroke();

  const bi = Math.floor(beat);
  for (let i = 1; i < N; i++) {
    const u = i / N;
    const x = px(-10 + u * (W + 20));
    const y = px(wire(u) + 9);
    const on = fever || (((i + bi) % 2) + 2) % 2 === 0;
    const col = BULBS[(((i + (fever ? bi : 0)) % BULBS.length) + BULBS.length) % BULBS.length];
    if (on) {
      g.globalAlpha = 0.22; // a chunky pixel halo instead of a soft glow
      g.fillStyle = col;
      circle(g, x, y, 16);
      g.fill();
      g.globalAlpha = 0.3;
      circle(g, x, y, 10);
      g.fill();
      g.globalAlpha = 1;
    }
    g.fillStyle = '#281840';
    g.fillRect(x - 2, y - 10, 4, 6);
    circle(g, x, y, 5.5);
    g.fillStyle = on ? col : C.purple;
    g.fill();
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.stroke();
  }
  g.restore();
}

// ---- the lane, the ring, the notes ----------------------------------------

export function drawLane(g, songT, speed, beatLen, fever) {
  const x0 = 228;
  const y0 = LANE_Y - 31;
  const h = 62;
  g.save();
  rrect(g, x0, y0, W - x0 + 60, h, 31);
  g.fillStyle = 'rgba(34,22,58,.5)';
  g.fill();
  g.strokeStyle = fever ? 'rgba(120,240,230,.9)' : 'rgba(255,243,220,.34)';
  g.lineWidth = 3;
  g.stroke();
  g.clip();
  const kMin = Math.ceil((songT + (x0 - TARGET_X) / speed) / beatLen);
  const kMax = Math.floor((songT + (W - TARGET_X) / speed) / beatLen);
  for (let k = kMin; k <= kMax; k++) {
    const x = px(TARGET_X + (k * beatLen - songT) * speed);
    const bar = ((k % 4) + 4) % 4 === 0;
    g.fillStyle = bar ? 'rgba(255,243,220,.32)' : 'rgba(255,243,220,.15)';
    g.fillRect(x - (bar ? 2 : 0), y0 + (bar ? 6 : 16), bar ? 4 : 2, h - (bar ? 12 : 32));
  }
  g.restore();
}

export function drawTarget(g, pulse, press, fever) {
  const x = TARGET_X;
  const y = LANE_Y;
  g.save();
  g.globalAlpha = 0.16 + 0.3 * press;
  g.fillStyle = C.cream;
  circle(g, x, y, 40);
  g.fill();
  g.globalAlpha = 1;
  circle(g, x, y, px(28 + pulse * 3 - press * 4));
  g.strokeStyle = C.ink;
  g.lineWidth = 10;
  g.stroke();
  g.strokeStyle = fever ? C.teal : C.cream;
  g.lineWidth = 4;
  g.stroke();
  g.restore();
}

export function drawCrown(g, x, y, s = 1, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s, s);
  g.beginPath();
  g.moveTo(-20, 10);
  g.lineTo(-23, -9);
  g.lineTo(-11, 1);
  g.lineTo(0, -15);
  g.lineTo(11, 1);
  g.lineTo(23, -9);
  g.lineTo(20, 10);
  g.closePath();
  g.lineJoin = 'round';
  inked(g, C.gold, 3 / Math.min(1, s));
  g.fillStyle = C.goldDeep;
  g.fillRect(-18, 4, 36, 4);
  g.fillStyle = C.rose;
  g.fillRect(-3, -6, 6, 6);
  for (const [bx, by] of [[-23, -9], [0, -15], [23, -9]]) {
    circle(g, bx, by, 3.4);
    inked(g, C.cream, 3 / Math.min(1, s));
  }
  g.restore();
}

/** A basketball with a face. face: 'smile' | 'wow' | 'sad' | 'none' */
export function drawBall(g, x, y, r, o = {}) {
  const { gold = false, face = 'smile', rot = 0, alpha = 1, crown = false } = o;
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(px(x), px(y));
  if (rot) g.rotate(rot);

  circle(g, 0, 0, r);
  g.fillStyle = gold ? C.gold : C.ball;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = gold ? C.goldDeep : C.ballShade;
  g.beginPath(); // a crescent of flat shade, bottom right
  g.rect(-r * 1.5, -r * 1.5, r * 3, r * 3);
  g.arc(-r * 0.24, -r * 0.28, r * 1.04, 0, TAU);
  g.fill('evenodd');
  g.strokeStyle = gold ? '#a86a1c' : '#8a3d2c';
  g.lineWidth = Math.max(2.6, r * 0.12);
  g.beginPath();
  g.arc(-r * 1.3, 0, r * 0.85, -1, 1);
  g.stroke();
  g.beginPath();
  g.arc(r * 1.3, 0, r * 0.85, PI - 1, PI + 1);
  g.stroke();
  g.restore();
  const u = r / 22; // face and shine are laid out for the standard r=22 ball
  g.fillStyle = gold ? '#fff0b8' : '#ffc08a';
  g.fillRect(-10 * u, -16 * u, 6 * u, 4 * u);
  g.fillRect(-14 * u, -12 * u, 4 * u, 4 * u);
  circle(g, 0, 0, r);
  g.strokeStyle = C.ink;
  g.lineWidth = Math.max(3, r * 0.14);
  g.stroke();

  if (face !== 'none') {
    g.fillStyle = C.ink;
    if (face === 'sad') {
      g.fillRect(-10 * u, -4 * u, 6 * u, 2 * u);
      g.fillRect(4 * u, -4 * u, 6 * u, 2 * u);
      g.fillRect(-4 * u, 8 * u, 8 * u, 2 * u);
      g.fillRect(-6 * u, 10 * u, 2 * u, 2 * u);
      g.fillRect(4 * u, 10 * u, 2 * u, 2 * u);
    } else {
      g.fillRect(-8 * u, -6 * u, 4 * u, 6 * u);
      g.fillRect(4 * u, -6 * u, 4 * u, 6 * u);
      if (face === 'wow') {
        g.fillRect(-2 * u, 4 * u, 4 * u, 6 * u);
      } else {
        g.fillRect(-4 * u, 8 * u, 8 * u, 2 * u);
        g.fillRect(-6 * u, 6 * u, 2 * u, 2 * u);
        g.fillRect(4 * u, 6 * u, 2 * u, 2 * u);
      }
      g.fillStyle = '#fff';
      g.fillRect(-8 * u, -6 * u, 2 * u, 2 * u);
      g.fillRect(4 * u, -6 * u, 2 * u, 2 * u);
    }
    g.fillStyle = C.rose;
    g.fillRect(-14 * u, 2 * u, 4 * u, 2 * u);
    g.fillRect(10 * u, 2 * u, 4 * u, 2 * u);
  }
  if (crown) drawCrown(g, 0, -r - 8, r / 30, 0);
  g.restore();
}

/** The tail of a hold note, from the ball at x0 back to x1. */
export function drawRibbon(g, x0, x1, y, o = {}) {
  x0 = px(x0);
  x1 = px(x1);
  if (x1 - x0 < 4) return;
  const h = 12;
  g.save();
  rrect(g, x0, y - h, x1 - x0, h * 2, h);
  g.fillStyle = o.gold ? C.gold : C.pink;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = o.gold ? C.peach : C.lav; // flat two-tone: a lighter stripe along the bottom
  g.fillRect(x0, y + 2, x1 - x0, h);
  g.fillStyle = 'rgba(255,255,255,.75)';
  const flow = px(o.flow ?? 0);
  for (let x = x0 + 30 - (((flow % 16) + 16) % 16); x < x1 - 20; x += 16) g.fillRect(x, y - 4, 4, 4);
  g.restore();
  g.strokeStyle = C.ink;
  g.lineWidth = 4;
  g.stroke();
  if (x1 - x0 > 44) {
    star4(g, x1 - h - 2, y, 8, 0);
    g.fillStyle = C.cream;
    g.fill();
  }
  g.restore();
}

// ---- the hoop --------------------------------------------------------------

export function drawRimBack(g) {
  g.save();
  g.lineCap = 'round';
  g.beginPath();
  g.ellipse(RIM.x, RIM.y, RIM.rx, RIM.ry, 0, PI, TAU);
  g.strokeStyle = C.ink;
  g.lineWidth = 10;
  g.stroke();
  g.strokeStyle = C.rim;
  g.lineWidth = 4;
  g.stroke();
  g.restore();
}

/** Net and the near half of the rim, drawn over the ball so shots drop *through*. */
export function drawRimFront(g, wob = 0) {
  const { x, y, rx, ry } = RIM;
  wob = px(wob);
  const by = y + 46;
  const brx = rx * 0.56;
  const N = 6;
  const top = (i) => [x - rx + (2 * rx * i) / N, y + Math.sin((PI * i) / N) * ry];
  const bot = (i) => [x - brx + (2 * brx * i) / N + wob, by + Math.sin((PI * i) / N) * 4];
  g.save();
  g.strokeStyle = C.cream;
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const a = top(i);
    for (const j of [i - 1, i + 1]) {
      if (j < 0 || j > N) continue;
      const b = bot(j);
      g.moveTo(a[0], a[1]);
      g.quadraticCurveTo((a[0] + b[0]) / 2 + wob * 1.4, y + 26, b[0], b[1]);
    }
  }
  g.moveTo(...bot(0));
  for (let i = 1; i <= N; i++) g.lineTo(...bot(i));
  g.stroke();

  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, PI);
  g.strokeStyle = C.ink;
  g.lineWidth = 10;
  g.stroke();
  g.strokeStyle = C.rim;
  g.lineWidth = 4;
  g.stroke();
  g.restore();
}

// ---- set dressing: boombox, cat, petals ------------------------------------

export function drawBoombox(g, t, pulse) {
  const x = 16;
  const y = 452;
  const w = 92;
  const h = 46;
  g.save();
  g.fillStyle = 'rgba(40,20,60,.3)';
  g.fillRect(x + 4, y + h + 2, w - 8, 4);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x + w - 10, y + 2);
  g.lineTo(x + w + 7, y - 24);
  g.stroke();
  circle(g, x + w + 7, y - 24, 4);
  inked(g, C.pink, 3);
  g.lineJoin = 'miter';
  prect(g, x, y, w, h, 4);
  inked(g, C.lav, 4);
  g.fillStyle = C.purple;
  g.fillRect(x + 6, y + 4, w - 12, 6);
  const thump = pulse > 0.55 ? 2 : 0; // speakers kick out one pixel on the beat
  for (const sx of [x + 20, x + w - 20]) {
    circle(g, sx, y + 30, 12 + thump);
    inked(g, C.purpleDeep, 3);
    circle(g, sx, y + 30, 5);
    g.fillStyle = C.pink;
    g.fill();
  }
  g.beginPath();
  g.rect(x + w / 2 - 10, y + 20, 20, 14);
  inked(g, C.cream, 3);
  g.fillStyle = C.ink;
  g.fillRect(x + w / 2 - 6, y + 24, 4, 4);
  g.fillRect(x + w / 2 + 2, y + 24, 4, 4);
  g.restore();
}

/** hop (0..1) lifts the cat off the boombox with its eyes open: it does this for every beat it calls. */
export function drawCat(g, t, hop = 0) {
  const x = 52;
  const y = 453 - px(Math.sin(clamp(hop) * PI) * 10);
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const sway = px(Math.sin(t * 1.5) * 4);
  g.beginPath();
  g.moveTo(x + 18, y - 6);
  g.quadraticCurveTo(x + 40, y - 6, x + 34 + sway, y - 26);
  g.strokeStyle = C.ink;
  g.lineWidth = 10;
  g.stroke();
  g.strokeStyle = C.cream;
  g.lineWidth = 4;
  g.stroke();

  ell(g, x, y - 10, 24, 12);
  inked(g, C.cream, 3);
  g.fillStyle = C.peach;
  g.fillRect(x + 2, y - 20, 12, 6);

  const hx = x - 15;
  const hy = y - 21 - (Math.sin(t * 1.2) > 0.6 && !hop ? 2 : 0); // a slow one-pixel breath
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(hx + s * 11, hy - 4);
    g.lineTo(hx + s * 9, hy - 17);
    g.lineTo(hx + s * 1, hy - 9);
    g.closePath();
    inked(g, s < 0 ? C.peach : C.cream, 3);
  }
  circle(g, hx, hy, 12);
  inked(g, C.cream, 3);
  g.fillStyle = C.ink;
  if (hop > 0) {
    g.fillRect(hx - 6, hy - 4, 4, 4); // eyes wide open mid-hop
    g.fillRect(hx + 4, hy - 4, 4, 4);
    g.fillStyle = C.rose;
    g.fillRect(hx - 1, hy + 4, 4, 4); // and mid-mew
  } else {
    g.fillRect(hx - 8, hy - 2, 6, 2); // asleep
    g.fillRect(hx + 2, hy - 2, 6, 2);
    g.fillStyle = C.rose;
    g.fillRect(hx - 2, hy + 2, 4, 2);
  }
  g.restore();
}

/** A music note built from a few rectangles. */
export function drawNoteIcon(g, x, y, color, alpha = 1) {
  x = px(x);
  y = px(y);
  g.save();
  g.globalAlpha *= alpha;
  g.fillStyle = C.ink;
  g.fillRect(x - 8, y + 2, 12, 10);
  g.fillRect(x, y - 12, 6, 20);
  g.fillRect(x + 4, y - 12, 10, 8);
  g.fillStyle = color;
  g.fillRect(x - 6, y + 4, 8, 6);
  g.fillRect(x + 2, y - 10, 2, 16);
  g.fillRect(x + 4, y - 10, 8, 4);
  g.restore();
}

const PETALS = (() => {
  const r = rng(99);
  return Array.from({ length: 22 }, () => ({
    x: r() * W, y: r() * H, v: 14 + r() * 20, drift: 10 + r() * 18, p: r() * TAU, w: 0.8 + r() * 1.4, big: r() < 0.4,
  }));
})();

export function drawPetals(g, t) {
  g.save();
  const span = W + 40;
  for (const p of PETALS) {
    const y = px(((p.y + t * p.v) % (H + 40)) - 20);
    const x = px(((((p.x - t * p.drift + Math.sin(t * p.w + p.p) * 18) % span) + span) % span) - 20);
    const flip = Math.sin(t * p.w * 2 + p.p) > 0; // flutter between two tiny frames
    g.fillStyle = flip ? C.pink : C.rose;
    if (flip) g.fillRect(x, y, p.big ? 6 : 4, 2);
    else g.fillRect(x, y, 2, p.big ? 6 : 4);
  }
  g.restore();
}

export function drawVignette(g) {
  const gr = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 640);
  gr.addColorStop(0, 'rgba(24,12,44,0)');
  gr.addColorStop(1, 'rgba(24,12,44,.62)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
}

// ---- disco fever -------------------------------------------------------------

const NEON = ['255,120,190', '120,235,225', '255,210,110', '190,150,255'];

/** The court lights up as a dance floor: tiles in perspective, flashing with the beat. */
export function drawDanceFloor(g, beat, a) {
  if (a <= 0.01) return;
  const VPX = 480;
  const VPY = 250;
  const rows = [376, 396, 424, 464, 540];
  const bi = Math.floor(beat);
  const hot = beat - bi < 0.5; // two-frame flash: bright for the first half of each beat
  const xAt = (bx, y) => VPX + (bx - VPX) * ((y - VPY) / (H - VPY));
  g.save();
  for (let j = 0; j < rows.length - 1; j++) {
    const y0 = rows[j];
    const y1 = rows[j + 1];
    for (let i = -9; i < 17; i++) {
      const b0 = i * 120;
      const lit = (((i + j + bi) % 3) + 3) % 3 === 0;
      const col = NEON[(((i * 2 + j + bi) % 4) + 4) % 4];
      g.fillStyle = `rgba(${col},${a * (lit ? (hot ? 0.5 : 0.3) : 0.07)})`;
      g.beginPath();
      g.moveTo(xAt(b0, y0) + 2, y0 + 2);
      g.lineTo(xAt(b0 + 120, y0) - 2, y0 + 2);
      g.lineTo(xAt(b0 + 120, y1) - 2, y1 - 2);
      g.lineTo(xAt(b0, y1) + 2, y1 - 2);
      g.closePath();
      g.fill();
    }
  }
  g.restore();
}

/** A mirror ball that drops in on its wire and throws slow beams across the rooftop. */
export function drawMirrorBall(g, x, y, r, t, a) {
  if (a <= 0.01) return;
  const by = px(lerp(-r - 24, y, 1 - (1 - a) ** 3));
  g.save();
  for (let i = 0; i < 6; i++) {
    const ang = PI * 0.5 + Math.sin(t * 0.7 + i * 1.7) * 1.15 + (i - 2.5) * 0.12;
    const len = 760;
    const hw = 0.07;
    const gr = g.createLinearGradient(x, by, x + Math.cos(ang) * len, by + Math.sin(ang) * len);
    gr.addColorStop(0, `rgba(${NEON[i % 4]},${0.36 * a})`);
    gr.addColorStop(1, `rgba(${NEON[i % 4]},0)`);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x, by);
    g.lineTo(x + Math.cos(ang - hw) * len, by + Math.sin(ang - hw) * len);
    g.lineTo(x + Math.cos(ang + hw) * len, by + Math.sin(ang + hw) * len);
    g.closePath();
    g.fill();
  }
  g.fillStyle = '#281840';
  g.fillRect(x - 2, 0, 4, Math.max(0, by - r));

  circle(g, x, by, r);
  g.fillStyle = '#cfc8ff';
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#8e7fd6'; // shade
  g.beginPath();
  g.rect(x - r * 1.5, by - r * 1.5, r * 3, r * 3);
  g.arc(x - r * 0.25, by - r * 0.3, r * 1.02, 0, TAU);
  g.fill('evenodd');
  const spin = Math.floor(t * 6); // the facets step round, six frames a second
  for (let row = -3; row <= 3; row++) {
    for (let col = -4; col <= 4; col++) {
      const k = (((row * 3 + col + spin) % 5) + 5) % 5;
      if (k > 1) continue;
      g.fillStyle = k === 0 ? '#ffffff' : `rgb(${NEON[(((row + col + spin) % 4) + 4) % 4]})`;
      g.fillRect(x + col * 8 - 3, by + row * 8 - 3, 6, 6);
    }
  }
  g.restore();
  circle(g, x, by, r);
  g.strokeStyle = C.ink;
  g.lineWidth = 4;
  g.stroke();
  if (spin % 2) {
    g.fillStyle = '#fff'; // a glint that blinks
    g.fillRect(x - r - 2, by - r + 4, 10, 2);
    g.fillRect(x - r + 2, by - r, 2, 10);
  }
  g.restore();
}

// ---- chibi LeBron -----------------------------------------------------------

function drawEye(g, x, y, s, mood, blink) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = C.ink;
  if (mood === 'happy') {
    g.lineWidth = 4;
    g.beginPath();
    g.arc(x, y + 5, 9, PI * 1.13, PI * 1.87);
    g.stroke();
    return;
  }
  if (mood === 'sad') {
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x - s * 7, y - 7);
    g.lineTo(x + s * 6, y);
    g.lineTo(x - s * 7, y + 7);
    g.stroke();
    return;
  }
  if (blink) {
    g.fillStyle = C.ink;
    g.fillRect(x - 9, y + 2, 18, 4);
    return;
  }
  ell(g, x, y, 10, 13);
  g.fillStyle = '#2a1832';
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#8f5836'; // warm glow low in the iris
  g.fillRect(x - 10, y + 5, 20, 10);
  g.restore();
  g.fillStyle = '#fff';
  if (mood === 'hype') {
    g.fillRect(x - 5, y - 6, 8, 2); // star-shaped shine
    g.fillRect(x - 2, y - 9, 2, 8);
  } else {
    g.fillRect(x - 6, y - 8, 6, 6);
  }
  g.fillRect(x + 2, y + 4, 4, 4);
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(x, y, 10.5, 13.5, 0, PI * 1.08, PI * 1.92);
  g.stroke();
  g.beginPath(); // one little lash
  g.moveTo(x + s * 9.6, y - 6);
  g.lineTo(x + s * 14, y - 10);
  g.stroke();
}

function drawShades(g, glint) {
  g.save();
  g.lineJoin = 'miter';
  for (const s of [-1, 1]) {
    prect(g, s * 21 - 15, -150, 30, 24, 4);
    g.fillStyle = '#1b1030';
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#6a3aa8'; // lower half catches the neon
    g.fillRect(s * 21 - 15, -136, 30, 10);
    g.fillStyle = 'rgba(255,255,255,.8)';
    g.fillRect(s * 21 - 10, -146, 8, 2);
    g.fillRect(s * 21 - 10, -144, 4, 2);
    g.restore();
    g.strokeStyle = C.ink;
    g.lineWidth = 3;
    g.stroke();
  }
  g.fillStyle = C.ink;
  g.fillRect(-6, -142, 12, 4); // bridge
  g.fillRect(-54, -142, 18, 4); // arms back to the ears
  g.fillRect(36, -142, 18, 4);
  if (glint) {
    g.fillStyle = '#fff';
    g.fillRect(28, -154, 10, 2);
    g.fillRect(32, -158, 2, 10);
  }
  g.restore();
}

function drawMouth(g, mood) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  if (mood === 'happy' || mood === 'hype') {
    g.beginPath();
    g.moveTo(-9, -120);
    g.quadraticCurveTo(0, -103, 9, -120);
    g.closePath();
    g.fillStyle = '#7c2f43';
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = C.rose;
    g.fillRect(-5, -112, 10, 6);
    g.restore();
    g.stroke();
  } else if (mood === 'sad') {
    g.beginPath();
    g.arc(0, -109, 6, PI * 1.18, PI * 1.82);
    g.stroke();
  } else {
    g.beginPath(); // little cat smile
    g.arc(-4, -118, 4, PI * 0.08, PI * 0.95);
    g.stroke();
    g.beginPath();
    g.arc(4, -118, 4, PI * 0.05, PI * 0.92);
    g.stroke();
  }
}

const DIGITS = { 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'] };

/** Jersey numbers from a 3x5 bitmap, `cell` units per bit. (x, y) is the top-left corner. */
function pixelDigits(g, str, x, y, cell, color) {
  g.fillStyle = color;
  [...str].forEach((ch, i) => {
    DIGITS[ch].forEach((row, r) => {
      for (let b = 0; b < 3; b++) if (row[b] === '1') g.fillRect(x + i * cell * 4 + b * cell, y + r * cell, cell, cell);
    });
  });
}

/**
 * Chibi LeBron, feet at (x, y), facing right.
 * o.pose: 'idle' | 'tap' | 'hold' | 'chalk' | 'oops' | 'point' | 'dribble', with o.k its 0..1 progress
 * o.mood: 'calm' | 'happy' | 'sad' | 'hype'
 * o.push: 0..1, how far the dribbling hand is pushed down
 * o.shades: sunglasses on (disco fever)
 */
export function drawBron(g, x, y, o) {
  const { t = 0, bounce = 0, pose = 'idle', k = 0, mood = 'calm', blink = false, push = 0, shades = false } = o;
  g.save();
  g.translate(px(x), px(y));

  // chalk toss gets a small hop; everything else just bobs a pixel or two on the beat
  const up = pose === 'chalk' ? clamp(Math.min(k / 0.18, (1 - k) / 0.22)) : 0;
  const hop = pose === 'chalk' ? px(Math.sin(clamp(k / 0.5) * PI) * 12) : 0;
  const bob = px(bounce * 4);

  g.fillStyle = 'rgba(40,20,60,.32)';
  g.fillRect(-46 + hop, 0, 92 - hop * 2, 4);
  g.fillRect(-36 + hop, 4, 72 - hop * 2, 2);

  g.translate(0, -hop - bob);

  // ---- arms: work out where the elbows and hands are
  const shB = [-21, -80];
  const shF = [21, -80];
  let elB = [-38, -64];
  let hdB = [-30, -46];
  let elF = [48, -64];
  let hdF = [92, -84];
  if (pose === 'tap') {
    const p = Math.sin(clamp(k) * PI);
    elF = [48 + 6 * p, -64 - 4 * p];
    hdF = [92 + 13 * p, -84 - 9 * p];
  } else if (pose === 'hold') {
    elF = [62, -52];
    hdF = [116, -54];
  } else if (pose === 'oops') {
    elF = [46, -58];
    hdF = [66, -44];
    elB = [-40, -60];
    hdB = [-46, -42];
  } else if (pose === 'chalk') {
    elB = mix(elB, [-52, -112], up);
    hdB = mix(hdB, [-74, -176], up);
    elF = mix(elF, [52, -112], up);
    hdF = mix(hdF, [74, -176], up);
  } else if (pose === 'point') {
    // the disco point: one arm to the sky, the other thrown back
    const p = clamp(Math.min(k / 0.15, (1 - k) / 0.3));
    elF = mix(elF, [54, -102], p);
    hdF = mix(hdF, [88, -150], p);
    elB = mix(elB, [-46, -62], p);
    hdB = mix(hdB, [-60, -42], p);
  } else if (pose === 'dribble') {
    elF = [56, -76 + push * 6];
    hdF = [96, -94 + push * 18];
  }

  const arm = (sh, el, hd, sleeve) => {
    limb(g, [sh, el, hd], 13, C.skin);
    g.lineCap = 'butt';
    g.strokeStyle = sleeve ? C.cream : C.gold;
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(...mix(el, hd, sleeve ? 0.12 : 0.55));
    g.lineTo(...mix(el, hd, sleeve ? 0.74 : 0.8));
    g.stroke();
    circle(g, hd[0], hd[1], 9);
    inked(g, C.skin);
  };

  arm(shB, elB, hdB, false);
  if (pose === 'chalk') arm(shF, elF, hdF, true);

  // ---- legs, socks, shoes
  limb(g, [[-13, -30], [-14, -10]], 13, C.skin);
  limb(g, [[13, -30], [14, -10]], 13, C.skin);
  g.fillStyle = C.cream;
  g.fillRect(-21, -18, 14, 10);
  g.fillRect(7, -18, 14, 10);
  for (const sx of [-14, 14]) {
    g.beginPath();
    g.moveTo(sx - 11, -10);
    g.quadraticCurveTo(sx - 13, 2, sx - 4, 2);
    g.lineTo(sx + 15, 2);
    g.quadraticCurveTo(sx + 22, 2, sx + 19, -4);
    g.quadraticCurveTo(sx + 11, -11, sx + 2, -11);
    g.closePath();
    g.lineJoin = 'round';
    inked(g, C.cream, 3);
    g.fillStyle = C.purple;
    g.fillRect(sx - 8, -3, 24, 3);
  }

  // ---- shorts and jersey
  g.beginPath();
  g.moveTo(-25, -53);
  g.lineTo(25, -53);
  g.lineTo(28, -27);
  g.lineTo(3, -27);
  g.lineTo(0, -35);
  g.lineTo(-3, -27);
  g.lineTo(-28, -27);
  g.closePath();
  g.lineJoin = 'round';
  inked(g, C.purple);
  g.fillStyle = C.gold;
  g.fillRect(-24, -50, 4, 20);
  g.fillRect(20, -50, 4, 20);

  rrect(g, -25, -93, 50, 44, 12);
  inked(g, C.gold);
  g.fillStyle = C.purple; // arm-hole trim
  g.fillRect(-22, -84, 3, 22);
  g.fillRect(19, -84, 3, 22);
  pixelDigits(g, '23', -14, -78, 4, C.purple);

  // ---- head
  g.save();
  const tilt = pose === 'oops' ? -0.07 : pose === 'point' ? 0.05 : 0;
  g.translate(0, -90 - px(bounce * 2));
  if (tilt) g.rotate(tilt);
  g.translate(0, 90);

  for (const s of [-1, 1]) {
    circle(g, s * 54, -134, 10);
    inked(g, C.skin);
    g.fillStyle = C.skinShade;
    g.fillRect(s * 56 - 2, -138, 4, 8);
  }
  ell(g, 0, -140, 56, 53);
  g.fillStyle = C.skin;
  g.fill();

  g.save();
  ell(g, 0, -140, 56, 53);
  g.clip();
  g.fillStyle = C.hair; // short hair above the headband
  g.beginPath();
  g.moveTo(-62, -200);
  g.lineTo(62, -200);
  g.lineTo(62, -166);
  g.quadraticCurveTo(0, -184, -62, -166);
  g.closePath();
  g.fill();
  g.fillStyle = '#e07a86'; // blush
  for (const s of [-1, 1]) g.fillRect(s * 30 - 8, -124, 16, 8);
  g.save(); // beard: the rim of the head below the cheeks
  g.beginPath();
  g.rect(-62, -131, 124, 60);
  g.clip();
  g.fillStyle = C.hair;
  g.beginPath();
  g.rect(-62, -131, 124, 60);
  g.ellipse(0, -148, 46, 44, 0, 0, TAU);
  g.fill('evenodd');
  g.restore();
  g.lineCap = 'butt'; // headband
  g.beginPath();
  g.moveTo(-62, -160);
  g.quadraticCurveTo(0, -180, 62, -160);
  g.strokeStyle = C.ink;
  g.lineWidth = 18;
  g.stroke();
  g.strokeStyle = C.cream;
  g.lineWidth = 11;
  g.stroke();
  g.restore();
  ell(g, 0, -140, 56, 53);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = C.gold; // a gold stud on the headband
  g.fillRect(-3, -174, 6, 6);

  // brows
  g.strokeStyle = C.hair;
  g.lineWidth = 4;
  g.lineCap = 'round';
  const browIn = mood === 'sad' ? -158 : mood === 'calm' ? -155 : -157;
  const browOut = mood === 'sad' ? -152 : mood === 'calm' ? -155 : -156;
  g.beginPath();
  g.moveTo(-29, browOut);
  g.lineTo(-14, browIn);
  g.moveTo(29, browOut);
  g.lineTo(14, browIn);
  g.stroke();

  if (shades && mood !== 'sad') {
    drawShades(g, bounce > 0.5);
  } else {
    drawEye(g, -21, -136, -1, mood, blink);
    drawEye(g, 21, -136, 1, mood, blink);
  }
  drawMouth(g, mood);

  if (mood === 'sad') {
    g.beginPath(); // sweat drop
    g.moveTo(44, -186);
    g.quadraticCurveTo(53, -172, 44, -168);
    g.quadraticCurveTo(35, -172, 44, -186);
    g.closePath();
    inked(g, '#bfe6f5', 3);
  }

  drawCrown(g, 4, -213 + px(Math.sin(t * 2.2) * 3) - px(bounce * 2), 1, -0.12);
  g.restore();

  if (pose !== 'chalk') {
    arm(shF, elF, hdF, true);
    if (pose === 'hold' || pose === 'point') {
      g.lineCap = 'round'; // one finger up
      g.beginPath();
      g.moveTo(hdF[0] + 4, hdF[1] - 5);
      g.lineTo(hdF[0] + 9, hdF[1] - 15);
      g.strokeStyle = C.ink;
      g.lineWidth = 10;
      g.stroke();
      g.strokeStyle = C.skin;
      g.lineWidth = 4;
      g.stroke();
    }
  }
  g.restore();
}
