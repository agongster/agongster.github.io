// art.js — everything that gets painted. All of it is drawn with canvas paths,
// in a 960x540 space: a dusk rooftop court, a chibi king, and basketballs with faces.

export const W = 960;
export const H = 540;
export const FLOOR_Y = 492; // where feet touch the court
export const BRON_X = 142;
export const TARGET_X = 270; // the ring you tap on
export const LANE_Y = 404;
export const RIM = { x: 806, y: 204, rx: 34, ry: 9 };

export const FONT = '"Fredoka", ui-rounded, "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", "Nunito", system-ui, sans-serif';
export const PIXEL = '"DotGothic16", "Hiragino Maru Gothic ProN", ui-monospace, monospace';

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
  rim: '#ff8f6b',
};

const PI = Math.PI;
const TAU = PI * 2;

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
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

export function label(g, str, x, y, o = {}) {
  g.save();
  g.font = `${o.weight ?? 700} ${o.size ?? 16}px ${o.font ?? FONT}`;
  g.textAlign = o.align ?? 'center';
  g.textBaseline = o.base ?? 'middle';
  if (o.alpha != null) g.globalAlpha *= o.alpha;
  if (o.stroke) {
    g.lineJoin = 'round';
    g.lineWidth = o.sw ?? 6;
    g.strokeStyle = o.stroke;
    g.strokeText(str, x, y);
  }
  g.fillStyle = o.fill ?? C.cream;
  g.fillText(str, x, y);
  g.restore();
}

// ---- backdrop (painted once into an offscreen canvas) ----------------------

function skyline(g, r, baseY, color, minH, maxH, windowColor) {
  let x = -12;
  while (x < W) {
    const w = 28 + r() * 46;
    const h = minH + r() * (maxH - minH);
    g.fillStyle = color;
    g.fillRect(x, baseY - h, w, h + 2);
    if (r() < 0.3) g.fillRect(x + w * 0.3, baseY - h - 11, 3, 11); // antenna
    if (r() < 0.28) g.fillRect(x + 4, baseY - h - 6, w * 0.42, 6); // water tank
    g.fillStyle = windowColor;
    for (let wy = baseY - h + 8; wy < baseY - 9; wy += 11) {
      for (let wx = x + 5; wx < x + w - 7; wx += 9) if (r() < 0.3) g.fillRect(wx, wy, 4, 5);
    }
    x += w + r() * 5 - 1;
  }
}

export function paintBackdrop(g) {
  const r = rng(23);
  const HORIZON = 374;

  let gr = g.createLinearGradient(0, 0, 0, HORIZON);
  gr.addColorStop(0, '#272048');
  gr.addColorStop(0.3, '#4b3a7c');
  gr.addColorStop(0.58, '#9d5d9b');
  gr.addColorStop(0.8, '#ea9288');
  gr.addColorStop(1, '#ffd9a6');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, HORIZON);

  // a big low sun
  gr = g.createRadialGradient(600, 322, 30, 600, 322, 280);
  gr.addColorStop(0, 'rgba(255,238,196,.8)');
  gr.addColorStop(1, 'rgba(255,238,196,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, HORIZON);
  g.fillStyle = '#fff1cf';
  circle(g, 600, 316, 70);
  g.fill();

  skyline(g, r, HORIZON, '#8a5f9a', 46, 118, 'rgba(255,226,170,.5)');
  skyline(g, r, HORIZON, '#54396f', 24, 78, 'rgba(255,222,150,.9)');

  // rooftop railing
  g.strokeStyle = '#3a2957';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 346);
  g.lineTo(W, 346);
  for (let x = 30; x < W; x += 84) {
    g.moveTo(x, 346);
    g.lineTo(x, HORIZON);
  }
  g.stroke();
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, 359);
  g.lineTo(W, 359);
  g.stroke();

  // court
  gr = g.createLinearGradient(0, HORIZON, 0, H);
  gr.addColorStop(0, '#d98d87');
  gr.addColorStop(0.45, '#b6718d');
  gr.addColorStop(1, '#7c5088');
  g.fillStyle = gr;
  g.fillRect(0, HORIZON, W, H - HORIZON);
  g.fillStyle = 'rgba(255,232,196,.4)';
  g.fillRect(0, HORIZON, W, 2);

  g.save();
  g.beginPath();
  g.rect(0, HORIZON + 2, W, H);
  g.clip();
  g.strokeStyle = 'rgba(255,243,220,.42)';
  g.lineWidth = 3;
  ell(g, 850, 486, 430, 96); // three-point arc
  g.stroke();
  ell(g, 610, 486, 78, 20); // free-throw circle
  g.stroke();
  g.beginPath(); // the paint
  g.moveTo(610, 466);
  g.lineTo(W, 466);
  g.moveTo(610, 506);
  g.lineTo(W, 506);
  g.stroke();
  for (let i = 0; i < 420; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.06)' : 'rgba(40,20,60,.07)';
    g.fillRect(r() * W, HORIZON + r() * (H - HORIZON), 1 + r() * 2, 1 + r());
  }
  g.restore();

  // hoop: base, pole, arm and the backboard seen side-on
  g.fillStyle = 'rgba(40,20,60,.25)';
  ell(g, 908, 502, 36, 7);
  g.fill();
  rrect(g, 888, 490, 40, 12, 5);
  inked(g, C.purpleDeep);
  rrect(g, 902, 146, 12, 348, 5);
  inked(g, C.purple);
  rrect(g, 850, 150, 58, 9, 4);
  inked(g, C.purple);
  rrect(g, 840, 108, 14, 108, 5);
  inked(g, C.cream);
  g.fillStyle = C.pink;
  g.fillRect(843, 172, 8, 4);
}

// ---- sky: stars, clouds, string lights ------------------------------------

const STARS = (() => {
  const r = rng(5);
  return Array.from({ length: 46 }, () => ({
    x: r() * W, y: r() * 210, s: 0.7 + r() * 1.1, p: r() * TAU, v: 0.6 + r() * 1.6, big: r() < 0.14,
  }));
})();

const CLOUDS = (() => {
  const r = rng(11);
  return Array.from({ length: 6 }, () => ({
    x: r() * W, y: 70 + r() * 170, s: 0.7 + r() * 0.9, v: 3 + r() * 5, a: 0.2 + r() * 0.2,
  }));
})();

export function drawSky(g, t) {
  g.save();
  g.fillStyle = C.cream;
  for (const s of STARS) {
    g.globalAlpha = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.v + s.p))) * (1 - s.y / 260);
    if (s.big) star4(g, s.x, s.y, 3 + s.s * 1.6, 0);
    else circle(g, s.x, s.y, s.s);
    g.fill();
  }
  g.globalAlpha = 1;
  for (const c of CLOUDS) {
    const x = ((c.x + t * c.v) % (W + 260)) - 130;
    const s = c.s;
    g.fillStyle = `rgba(255,214,224,${c.a})`;
    g.beginPath(); // flat lofi clouds: two pills fused into one shape
    g.roundRect(x - 70 * s, c.y, 140 * s, 18 * s, 9 * s);
    g.roundRect(x - 34 * s, c.y - 12 * s, 84 * s, 20 * s, 10 * s);
    g.fill();
  }
  g.restore();
}

const BULBS = [C.gold, C.pink, C.teal, C.lav, C.cream];

export function drawLights(g, beat, fever) {
  const N = 17;
  const wire = (u) => 12 + 26 * 4 * u * (1 - u);
  g.save();
  g.strokeStyle = 'rgba(40,24,64,.8)';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    g.lineTo(-10 + u * (W + 20), wire(u));
  }
  g.stroke();

  const bi = Math.floor(beat);
  const pulse = Math.exp(-(beat - bi) * 4);
  for (let i = 1; i < N; i++) {
    const u = i / N;
    const x = -10 + u * (W + 20);
    const y = wire(u) + 9;
    const on = fever || (((i + bi) % 2) + 2) % 2 === 0 ? 1 : 0.35;
    const col = BULBS[(((i + (fever ? bi : 0)) % BULBS.length) + BULBS.length) % BULBS.length];

    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.5 * on * (0.55 + 0.45 * pulse);
    const gr = g.createRadialGradient(x, y, 0, x, y, 26);
    gr.addColorStop(0, col);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - 26, y - 26, 52, 52);
    g.restore();

    g.fillStyle = 'rgba(40,24,64,.9)';
    g.fillRect(x - 2.5, y - 9, 5, 5);
    circle(g, x, y, 5.5);
    g.globalAlpha = 0.55 + 0.45 * on;
    g.fillStyle = col;
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = C.ink;
    g.lineWidth = 2;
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
  g.fillStyle = 'rgba(34,22,58,.46)';
  g.fill();
  g.strokeStyle = fever ? 'rgba(247,201,90,.8)' : 'rgba(255,243,220,.3)';
  g.lineWidth = 2;
  g.stroke();
  g.clip();
  const kMin = Math.ceil((songT + (x0 - TARGET_X) / speed) / beatLen);
  const kMax = Math.floor((songT + (W - TARGET_X) / speed) / beatLen);
  for (let k = kMin; k <= kMax; k++) {
    const x = TARGET_X + (k * beatLen - songT) * speed;
    const bar = ((k % 4) + 4) % 4 === 0;
    g.fillStyle = bar ? 'rgba(255,243,220,.3)' : 'rgba(255,243,220,.13)';
    g.fillRect(x - (bar ? 1.5 : 1), y0 + (bar ? 6 : 15), bar ? 3 : 2, h - (bar ? 12 : 30));
  }
  g.restore();
}

export function drawTarget(g, pulse, press, fever) {
  const x = TARGET_X;
  const y = LANE_Y;
  g.save();
  const gr = g.createRadialGradient(x, y, 8, x, y, 58);
  gr.addColorStop(0, `rgba(255,243,220,${0.26 + 0.34 * press})`);
  gr.addColorStop(1, 'rgba(255,243,220,0)');
  g.fillStyle = gr;
  g.fillRect(x - 58, y - 58, 116, 116);
  circle(g, x, y, 27 + pulse * 2.5 - press * 3);
  g.strokeStyle = C.ink;
  g.lineWidth = 8;
  g.stroke();
  g.strokeStyle = fever ? C.gold : C.cream;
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
  inked(g, C.gold);
  g.fillStyle = C.goldDeep;
  g.fillRect(-18.5, 3.5, 37, 4.5);
  g.fillStyle = C.rose;
  circle(g, 0, -3, 3.2);
  g.fill();
  for (const [px, py] of [[-23, -9], [0, -15], [23, -9]]) {
    circle(g, px, py, 3.2);
    inked(g, C.cream, 2);
  }
  g.restore();
}

/** A basketball with a face. face: 'smile' | 'wow' | 'sad' | 'none' */
export function drawBall(g, x, y, r, o = {}) {
  const { gold = false, face = 'smile', rot = 0, alpha = 1, crown = false } = o;
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.rotate(rot);

  circle(g, 0, 0, r);
  g.fillStyle = gold ? C.gold : C.ball;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = gold ? 'rgba(196,120,24,.38)' : 'rgba(186,70,44,.36)';
  g.beginPath(); // crescent of shade, bottom right
  g.rect(-r * 1.5, -r * 1.5, r * 3, r * 3);
  g.arc(-r * 0.26, -r * 0.3, r * 1.04, 0, TAU);
  g.fill('evenodd');
  g.strokeStyle = 'rgba(59,34,68,.45)';
  g.lineWidth = Math.max(1.4, r * 0.085);
  g.beginPath();
  g.arc(-r * 1.3, 0, r * 0.85, -1, 1);
  g.stroke();
  g.beginPath();
  g.arc(r * 1.3, 0, r * 0.85, PI - 1, PI + 1);
  g.stroke();
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.42)';
  ell(g, -r * 0.4, -r * 0.48, r * 0.26, r * 0.14, -0.6);
  g.fill();
  circle(g, 0, 0, r);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.stroke();

  if (face !== 'none') {
    const e = r * 0.3;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = C.ink;
    g.fillStyle = C.ink;
    g.lineWidth = Math.max(1.6, r * 0.085);
    if (face === 'sad') {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * e - s * r * 0.13, -r * 0.2);
        g.lineTo(s * e + s * r * 0.1, -r * 0.06);
        g.lineTo(s * e - s * r * 0.13, r * 0.08);
        g.stroke();
      }
    } else {
      for (const s of [-1, 1]) {
        ell(g, s * e, -r * 0.06, r * 0.1, r * 0.135);
        g.fill();
      }
    }
    g.beginPath();
    if (face === 'wow') g.ellipse(0, r * 0.3, r * 0.1, r * 0.13, 0, 0, TAU);
    else if (face === 'sad') g.arc(0, r * 0.46, r * 0.17, PI * 1.2, PI * 1.8);
    else g.arc(0, r * 0.12, r * 0.2, PI * 0.15, PI * 0.85);
    g.stroke();
    g.fillStyle = 'rgba(255,105,140,.55)';
    for (const s of [-1, 1]) {
      ell(g, s * e * 1.8, r * 0.22, r * 0.15, r * 0.09);
      g.fill();
    }
  }
  if (crown) drawCrown(g, 0, -r - 7, r / 34, 0);
  g.restore();
}

/** The tail of a hold note, from the ball at x0 back to x1. */
export function drawRibbon(g, x0, x1, y, o = {}) {
  if (x1 - x0 < 4) return;
  const h = 13;
  g.save();
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  gr.addColorStop(0, o.gold ? C.gold : C.pink);
  gr.addColorStop(1, o.gold ? C.peach : C.lav);
  rrect(g, x0, y - h, x1 - x0, h * 2, h);
  g.fillStyle = gr;
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.stroke();
  if (x1 - x0 > 40) {
    g.strokeStyle = 'rgba(255,255,255,.65)';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.setLineDash([1, 13]);
    g.lineDashOffset = o.flow ?? 0;
    g.beginPath();
    g.moveTo(x0 + 26, y);
    g.lineTo(x1 - 22, y);
    g.stroke();
    g.setLineDash([]);
    star4(g, x1 - h, y, 7.5, 0);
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
  g.lineWidth = 8;
  g.stroke();
  g.strokeStyle = C.rim;
  g.lineWidth = 4;
  g.stroke();
  g.restore();
}

/** Net and the near half of the rim, drawn over the ball so shots drop *through*. */
export function drawRimFront(g, wob = 0) {
  const { x, y, rx, ry } = RIM;
  const by = y + 46;
  const brx = rx * 0.56;
  const N = 6;
  const top = (i) => [x - rx + (2 * rx * i) / N, y + Math.sin((PI * i) / N) * ry];
  const bot = (i) => [x - brx + (2 * brx * i) / N + wob, by + Math.sin((PI * i) / N) * 4];
  g.save();
  g.strokeStyle = 'rgba(255,246,228,.9)';
  g.lineWidth = 1.8;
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
  g.lineWidth = 8;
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
  g.fillStyle = 'rgba(40,20,60,.25)';
  ell(g, x + w / 2, y + h + 2, w * 0.56, 6);
  g.fill();
  g.strokeStyle = C.ink;
  g.lineWidth = 2.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x + w - 10, y + 2);
  g.lineTo(x + w + 7, y - 24);
  g.stroke();
  circle(g, x + w + 7, y - 24, 3);
  inked(g, C.pink, 2);
  rrect(g, x, y, w, h, 9);
  inked(g, C.lav);
  g.fillStyle = C.purple;
  rrect(g, x + 4, y + 4, w - 8, 7, 3.5);
  g.fill();
  for (const sx of [x + 19, x + w - 19]) {
    const r = 11.5 + pulse * 1.8;
    circle(g, sx, y + 29, r);
    inked(g, C.purpleDeep, 2.5);
    circle(g, sx, y + 29, r * 0.42);
    g.fillStyle = C.pink;
    g.fill();
  }
  rrect(g, x + w / 2 - 11, y + 19, 22, 14, 3);
  inked(g, C.cream, 2);
  g.fillStyle = C.ink;
  for (const dx of [-5, 5]) {
    circle(g, x + w / 2 + dx, y + 26, 2.4);
    g.fill();
  }
  g.restore();
}

export function drawCat(g, t) {
  const x = 52;
  const y = 453; // loafing on top of the boombox
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const sway = Math.sin(t * 1.5) * 7;
  g.beginPath();
  g.moveTo(x + 18, y - 6);
  g.quadraticCurveTo(x + 40, y - 6, x + 34 + sway * 0.5, y - 26);
  g.strokeStyle = C.ink;
  g.lineWidth = 9;
  g.stroke();
  g.strokeStyle = C.cream;
  g.lineWidth = 4.5;
  g.stroke();

  ell(g, x, y - 10, 24, 12);
  inked(g, C.cream, 2.5);
  g.fillStyle = C.peach;
  ell(g, x + 8, y - 15, 9, 5);
  g.fill();

  const hx = x - 15;
  const hy = y - 21 + Math.sin(t * 1.2) * 0.8;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(hx + s * 10.5, hy - 4);
    g.lineTo(hx + s * 8.5, hy - 16);
    g.lineTo(hx + s * 1, hy - 9);
    g.closePath();
    inked(g, s < 0 ? C.peach : C.cream, 2.5);
  }
  circle(g, hx, hy, 11.5);
  inked(g, C.cream, 2.5);
  g.strokeStyle = C.ink;
  g.lineWidth = 1.8;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(hx + s * 4.6, hy - 0.5, 2.6, PI * 0.1, PI * 0.9);
    g.stroke();
  }
  g.fillStyle = C.rose;
  circle(g, hx, hy + 3.4, 1.4);
  g.fill();
  g.fillStyle = 'rgba(255,120,150,.5)';
  for (const s of [-1, 1]) {
    ell(g, hx + s * 7.6, hy + 3.6, 2.6, 1.6);
    g.fill();
  }
  g.restore();
}

const PETALS = (() => {
  const r = rng(99);
  return Array.from({ length: 20 }, () => ({
    x: r() * W, y: r() * H, v: 14 + r() * 20, drift: 10 + r() * 18, p: r() * TAU, s: 3 + r() * 3.5, w: 0.8 + r() * 1.4,
  }));
})();

export function drawPetals(g, t) {
  g.save();
  g.fillStyle = C.pink;
  g.globalAlpha = 0.78;
  const span = W + 40;
  for (const p of PETALS) {
    const y = ((p.y + t * p.v) % (H + 40)) - 20;
    const x = ((((p.x - t * p.drift + Math.sin(t * p.w + p.p) * 18) % span) + span) % span) - 20;
    g.beginPath();
    g.ellipse(x, y, p.s, p.s * 0.55, t * p.w + p.p, 0, TAU);
    g.fill();
  }
  g.restore();
}

// ---- film: vignette + grain -----------------------------------------------

let grainTile = null;

function makeGrain() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const im = x.createImageData(128, 128);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = Math.random() * 255;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
    im.data[i + 3] = Math.random() * 44;
  }
  x.putImageData(im, 0, 0);
  return c;
}

export function drawFilm(g, t) {
  const gr = g.createRadialGradient(W / 2, H / 2, 250, W / 2, H / 2, 620);
  gr.addColorStop(0, 'rgba(24,12,44,0)');
  gr.addColorStop(1, 'rgba(24,12,44,.6)');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,190,150,.05)';
  g.fillRect(0, 0, W, H);

  grainTile ??= makeGrain();
  const frame = Math.floor(t * 16); // grain steps at ~16 fps, like film
  const ox = (frame * 53) % 128;
  const oy = (frame * 97) % 128;
  g.save();
  g.globalAlpha = 0.55;
  for (let y = -oy; y < H; y += 128) for (let x = -ox; x < W; x += 128) g.drawImage(grainTile, x, y);
  g.restore();
}

// ---- chibi LeBron -----------------------------------------------------------

function drawEye(g, x, y, s, mood, blink) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = C.ink;
  if (mood === 'happy') {
    g.lineWidth = 3.6;
    g.beginPath();
    g.arc(x, y + 5, 9, PI * 1.13, PI * 1.87);
    g.stroke();
    return;
  }
  if (mood === 'sad') {
    g.lineWidth = 3.6;
    g.beginPath();
    g.moveTo(x - s * 7, y - 7);
    g.lineTo(x + s * 6, y);
    g.lineTo(x - s * 7, y + 7);
    g.stroke();
    return;
  }
  if (blink) {
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(x - 9, y + 2);
    g.quadraticCurveTo(x, y + 7, x + 9, y + 2);
    g.stroke();
    return;
  }
  ell(g, x, y, 9.5, 12.5);
  g.fillStyle = '#2a1832';
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#8f5836'; // warm glow low in the iris
  ell(g, x, y + 10, 9, 8);
  g.fill();
  g.restore();
  g.fillStyle = '#fff';
  if (mood === 'hype') {
    star4(g, x - 2, y - 4, 6.5, 0);
    g.fill();
  } else {
    circle(g, x - 3, y - 5, 4.1);
    g.fill();
  }
  circle(g, x + 3.6, y + 5.2, 1.9);
  g.fill();
  g.lineWidth = 3;
  g.beginPath();
  g.ellipse(x, y, 10.5, 13, 0, PI * 1.08, PI * 1.92);
  g.stroke();
  g.beginPath(); // one little lash
  g.moveTo(x + s * 9.6, y - 6);
  g.lineTo(x + s * 14, y - 9.5);
  g.stroke();
}

function drawMouth(g, mood) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = C.ink;
  g.lineWidth = 2.6;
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
    ell(g, 0, -109.5, 5.5, 3.6);
    g.fill();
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

/**
 * Chibi LeBron, feet at (x, y), facing right.
 * o.pose: 'idle' | 'tap' | 'hold' | 'chalk' | 'oops', with o.k its 0..1 progress
 * o.mood: 'calm' | 'happy' | 'sad' | 'hype'
 */
export function drawBron(g, x, y, o) {
  const { t = 0, bounce = 0, pose = 'idle', k = 0, mood = 'calm', blink = false, fever = false } = o;
  g.save();
  g.translate(x, y);

  if (fever) {
    const gr = g.createRadialGradient(0, -100, 20, 0, -100, 150);
    gr.addColorStop(0, `rgba(255,220,130,${0.3 + 0.12 * bounce})`);
    gr.addColorStop(1, 'rgba(255,220,130,0)');
    g.fillStyle = gr;
    g.fillRect(-150, -250, 300, 300);
  }

  // chalk toss gets a small hop
  const up = pose === 'chalk' ? clamp(Math.min(k / 0.18, (1 - k) / 0.22)) : 0;
  const hop = pose === 'chalk' ? Math.sin(clamp(k / 0.5) * PI) * 12 : 0;

  g.fillStyle = 'rgba(40,20,60,.28)';
  ell(g, 0, 3, 50 - bounce * 3 - hop, 9 - hop * 0.2);
  g.fill();

  const sq = bounce * 0.045;
  g.scale(1 + sq, 1 - sq);
  g.translate(0, -hop);

  // ---- arms: work out where the elbows and hands are
  const shB = [-21, -80];
  const shF = [21, -80];
  let elB = [-38, -64];
  let hdB = [-30, -46];
  let elF = [48, -64];
  let hdF = [92, -84 + Math.sin(t * 2) * 1.5];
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
  }

  const arm = (sh, el, hd, sleeve) => {
    limb(g, [sh, el, hd], 13, C.skin);
    g.lineCap = 'butt';
    if (sleeve) {
      g.strokeStyle = C.cream;
      g.lineWidth = 13;
      g.beginPath();
      g.moveTo(...mix(el, hd, 0.12));
      g.lineTo(...mix(el, hd, 0.74));
      g.stroke();
    } else {
      g.strokeStyle = C.gold;
      g.lineWidth = 13;
      g.beginPath();
      g.moveTo(...mix(el, hd, 0.55));
      g.lineTo(...mix(el, hd, 0.8));
      g.stroke();
    }
    circle(g, hd[0], hd[1], 9);
    inked(g, C.skin);
  };

  arm(shB, elB, hdB, false);
  if (pose === 'chalk') arm(shF, elF, hdF, true);

  // ---- legs, socks, shoes
  limb(g, [[-13, -30], [-14, -10]], 13, C.skin);
  limb(g, [[13, -30], [14, -10]], 13, C.skin);
  g.lineCap = 'butt';
  g.strokeStyle = C.cream;
  g.lineWidth = 13;
  g.beginPath();
  g.moveTo(-14, -17);
  g.lineTo(-14, -8);
  g.moveTo(14, -17);
  g.lineTo(14, -8);
  g.stroke();
  for (const sx of [-14, 14]) {
    g.beginPath();
    g.moveTo(sx - 11, -10);
    g.quadraticCurveTo(sx - 13, 2, sx - 4, 2);
    g.lineTo(sx + 15, 2);
    g.quadraticCurveTo(sx + 22, 2, sx + 19, -4);
    g.quadraticCurveTo(sx + 11, -11, sx + 2, -11);
    g.closePath();
    g.lineJoin = 'round';
    inked(g, C.cream, 2.5);
    g.strokeStyle = C.purple;
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(sx - 8, -1.5);
    g.lineTo(sx + 16, -1.5);
    g.stroke();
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
  g.strokeStyle = C.gold;
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-20.5, -49);
  g.lineTo(-23, -31);
  g.moveTo(20.5, -49);
  g.lineTo(23, -31);
  g.stroke();

  rrect(g, -25, -93, 50, 44, 12);
  inked(g, C.gold);
  g.strokeStyle = C.purple;
  g.lineWidth = 3;
  g.beginPath(); // arm-hole trim
  g.moveTo(-21, -84);
  g.quadraticCurveTo(-15, -74, -21.5, -64);
  g.moveTo(21, -84);
  g.quadraticCurveTo(15, -74, 21.5, -64);
  g.stroke();
  label(g, '23', 0, -66, { size: 19, fill: C.purple });

  // ---- head (bobs and tilts a little with the beat)
  g.save();
  const tilt = Math.sin(t * 1.3) * 0.03 + (pose === 'oops' ? -0.07 : 0) + (pose === 'tap' ? 0.03 : 0);
  g.translate(0, -90 - bounce * 2);
  g.rotate(tilt);
  g.translate(0, 90);

  for (const s of [-1, 1]) {
    circle(g, s * 54, -134, 10);
    inked(g, C.skin);
    g.strokeStyle = C.skinShade;
    g.lineWidth = 2;
    g.beginPath();
    g.arc(s * 55, -134, 4.5, s > 0 ? -PI * 0.5 : PI * 0.5, s > 0 ? PI * 0.5 : PI * 1.5);
    g.stroke();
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
  g.fillStyle = 'rgba(255,128,150,.55)'; // blush
  for (const s of [-1, 1]) {
    ell(g, s * 30, -119.5, 8.5, 5.2);
    g.fill();
  }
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
  g.lineWidth = 17;
  g.stroke();
  g.strokeStyle = C.cream;
  g.lineWidth = 11;
  g.stroke();
  g.restore();
  ell(g, 0, -140, 56, 53);
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.stroke();
  star4(g, 0, -170, 4.5, 0);
  g.fillStyle = C.gold;
  g.fill();

  // brows
  g.strokeStyle = C.hair;
  g.lineWidth = 3.5;
  g.lineCap = 'round';
  const browIn = mood === 'sad' ? -157.5 : mood === 'calm' ? -155 : -156.5;
  const browOut = mood === 'sad' ? -152.5 : mood === 'calm' ? -154.5 : -156;
  g.beginPath();
  g.moveTo(-29, browOut);
  g.lineTo(-14, browIn);
  g.moveTo(29, browOut);
  g.lineTo(14, browIn);
  g.stroke();

  drawEye(g, -21, -136, -1, mood, blink);
  drawEye(g, 21, -136, 1, mood, blink);
  drawMouth(g, mood);

  if (mood === 'sad') {
    g.beginPath(); // sweat drop
    g.moveTo(44, -186);
    g.quadraticCurveTo(53, -172, 44, -168);
    g.quadraticCurveTo(35, -172, 44, -186);
    g.closePath();
    inked(g, '#bfe6f5', 2);
  }

  drawCrown(g, 4, -213 + Math.sin(t * 2.2) * 3 - bounce * 3, 1, -0.12);
  g.restore();

  if (pose !== 'chalk') {
    arm(shF, elF, hdF, true);
    if (pose === 'hold') {
      g.lineCap = 'round'; // one finger up, for the spin
      g.beginPath();
      g.moveTo(hdF[0] + 4, hdF[1] - 5);
      g.lineTo(hdF[0] + 9, hdF[1] - 14);
      g.strokeStyle = C.ink;
      g.lineWidth = 9;
      g.stroke();
      g.strokeStyle = C.skin;
      g.lineWidth = 4.5;
      g.stroke();
    }
  }
  g.restore();
}
