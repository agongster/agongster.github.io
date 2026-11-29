// art.js — all the pixel art, drawn in code at its real size (480x270).
//
// Nothing here is a scaled-down vector shape. Sprites are rasterised pixel by
// pixel into small buffers (class Pix): filled ellipses, capsules and tiny
// hand-typed bitmaps, then a one-pixel ink outline and a shade tone are added
// the way you would by hand. The results are cached as little canvases and
// stamped onto the screen at whole-pixel positions.

export const W = 480;
export const H = 270;
export const FLOOR = 246; // the row feet stand on
export const RIM = { x: 403, y: 102 };

export const FONT_BIG = '"Pixelify Sans", "Fredoka", ui-rounded, system-ui, sans-serif'; // big display words only
export const FONT_TEXT = '"Fredoka", ui-rounded, "Arial Rounded MT Bold", "Hiragino Maru Gothic ProN", system-ui, sans-serif';

export const C = {
  ink: '#2a1838',
  cream: '#fff3dc',
  creamShade: '#d9c6b0',
  pink: '#f7a8b8',
  rose: '#e9799a',
  peach: '#ffcf9f',
  gold: '#f7c95a',
  goldDeep: '#d9a236',
  goldLight: '#ffe9a0',
  purple: '#6a4c9c',
  purpleDeep: '#4a3370',
  lav: '#b9a3e3',
  teal: '#8fd3c8',
  skin: '#9c6443',
  skinShade: '#7d4a2c',
  hair: '#2b1b2e',
  ball: '#f0884a',
  ballShade: '#c9603a',
  rim: '#ff8f6b',
  white: '#ffffff',
};
const INK = C.ink;

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
const mix = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];

/** Small seeded PRNG so the skyline and stars are the same on every visit. */
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Text is the one thing drawn at full screen resolution. Small text uses a
 * clean rounded face so it stays readable; only big display words are pixelated.
 */
export function label(g, str, x, y, o = {}) {
  const size = o.size ?? 16;
  const big = o.big ?? size >= 40;
  // the pixel face has fi/fl/ff ligatures that read badly; a zero-width non-joiner keeps the letters apart
  if (big) str = String(str).replace(/f(?=[fijlt])/g, 'f‌');
  g.save();
  g.font = `${o.weight ?? (big ? 700 : 600)} ${size}px ${o.font ?? (big ? FONT_BIG : FONT_TEXT)}`;
  g.textAlign = o.align ?? 'center';
  g.textBaseline = 'middle';
  if (o.alpha != null) g.globalAlpha *= o.alpha;
  if (o.stroke) {
    g.lineJoin = big ? 'miter' : 'round';
    g.miterLimit = 2.5;
    g.lineWidth = o.sw ?? 6;
    g.strokeStyle = o.stroke;
    g.strokeText(str, x, y);
  }
  g.fillStyle = o.fill ?? C.cream;
  g.fillText(str, x, y);
  g.restore();
}

// ---- the pixel rasteriser ------------------------------------------------------

const u32 = new Map();
/** '#rrggbb' -> the 32-bit value that sits in an ImageData buffer. */
function K(hex) {
  let v = u32.get(hex);
  if (v === undefined) {
    const n = parseInt(hex.slice(1), 16);
    v = (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    u32.set(hex, v);
  }
  return v;
}

/** A small pixel buffer with an origin, so sprites can be drawn in their own coordinates. */
class Pix {
  constructor(w, h, ox = 0, oy = 0) {
    this.w = w;
    this.h = h;
    this.ox = ox;
    this.oy = oy;
    this.d = new Uint32Array(w * h);
    this.reset();
  }

  reset() {
    this.x0 = this.w;
    this.y0 = this.h;
    this.x1 = -1;
    this.y1 = -1;
  }

  clear() {
    for (let y = this.y0; y <= this.y1; y++) this.d.fill(0, y * this.w + this.x0, y * this.w + this.x1 + 1);
    this.reset();
  }

  put(bx, by, c) {
    if (bx < 0 || by < 0 || bx >= this.w || by >= this.h) return;
    this.d[by * this.w + bx] = c;
    if (bx < this.x0) this.x0 = bx;
    if (bx > this.x1) this.x1 = bx;
    if (by < this.y0) this.y0 = by;
    if (by > this.y1) this.y1 = by;
  }

  set(x, y, hex) {
    this.put(x + this.ox, y + this.oy, K(hex));
  }

  get(x, y) {
    const bx = x + this.ox;
    const by = y + this.oy;
    return bx < 0 || by < 0 || bx >= this.w || by >= this.h ? 0 : this.d[by * this.w + bx];
  }

  is(x, y, hex) {
    return this.get(x, y) === K(hex);
  }

  rect(x, y, w, h, hex) {
    const c = K(hex);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i + this.ox, y + j + this.oy, c);
  }

  /** Filled ellipse: a pixel is in if its centre is. `only` keeps it to pixels already that colour. */
  ell(cx, cy, rx, ry, hex, only) {
    const c = K(hex);
    const o = only ? K(only) : 0;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!only || this.get(x, y) === o)) this.put(x + this.ox, y + this.oy, c);
      }
    }
  }

  /** Capsule: a line from a to b with rounded ends, r pixels thick each side. */
  cap(ax, ay, bx, by, r, hex) {
    const c = K(hex);
    const vx = bx - ax;
    const vy = by - ay;
    const len2 = vx * vx + vy * vy || 1;
    for (let y = Math.floor(Math.min(ay, by) - r); y <= Math.ceil(Math.max(ay, by) + r); y++) {
      for (let x = Math.floor(Math.min(ax, bx) - r); x <= Math.ceil(Math.max(ax, bx) + r); x++) {
        const px = x + 0.5 - ax;
        const py = y + 0.5 - ay;
        const u = clamp((px * vx + py * vy) / len2);
        const dx = px - vx * u;
        const dy = py - vy * u;
        if (dx * dx + dy * dy <= r * r) this.put(x + this.ox, y + this.oy, c);
      }
    }
  }

  /** Stamp a bitmap typed as rows of characters; `pal` maps characters to colours, anything else is clear. */
  art(x, y, rows, pal, mirror = false) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const hex = pal[row[mirror ? row.length - 1 - i : i]];
        if (hex) this.set(x + i, y + j, hex);
      }
    });
  }

  /** Shade the edge of a colour: pixels of `base` within n pixels of empty space in direction (dx, dy). */
  rim(base, shade, dx, dy, n = 1) {
    const b = K(base);
    const s = K(shade);
    const hits = [];
    for (let y = this.y0; y <= this.y1; y++) {
      for (let x = this.x0; x <= this.x1; x++) {
        if (this.d[y * this.w + x] !== b) continue;
        for (let k = 1; k <= n; k++) {
          const nx = x + dx * k;
          const ny = y + dy * k;
          if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h || this.d[ny * this.w + nx] === 0) {
            hits.push(y * this.w + x);
            break;
          }
        }
      }
    }
    for (const i of hits) this.d[i] = s;
  }

  /** The one-pixel outline: every empty pixel that touches a filled one. */
  outline(hex) {
    const c = K(hex);
    const { w, h, d } = this;
    const hits = [];
    for (let y = Math.max(0, this.y0 - 1); y <= Math.min(h - 1, this.y1 + 1); y++) {
      for (let x = Math.max(0, this.x0 - 1); x <= Math.min(w - 1, this.x1 + 1); x++) {
        const i = y * w + x;
        if (d[i]) continue;
        if ((x > 0 && d[i - 1]) || (x < w - 1 && d[i + 1]) || (y > 0 && d[i - w]) || (y < h - 1 && d[i + w])) hits.push(x, y);
      }
    }
    for (let i = 0; i < hits.length; i += 2) this.put(hits[i], hits[i + 1], c);
  }

  /** Copy every filled pixel onto another buffer of the same size. */
  onto(dst) {
    for (let y = this.y0; y <= this.y1; y++) {
      for (let x = this.x0; x <= this.x1; x++) {
        const v = this.d[y * this.w + x];
        if (v) dst.put(x, y, v);
      }
    }
  }

  canvas() {
    if (!this.cv) {
      this.cv = document.createElement('canvas');
      this.cv.width = this.w;
      this.cv.height = this.h;
      this.cx = this.cv.getContext('2d');
      this.img = new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h);
    }
    this.cx.putImageData(this.img, 0, 0);
    return this.cv;
  }
}

/** Draw a sprite once and keep it: { cv, ox, oy }. */
function sprite(w, h, ox, oy, draw, ink = INK) {
  const p = new Pix(w, h, ox, oy);
  draw(p);
  if (ink) p.outline(ink);
  return { cv: p.canvas(), ox, oy };
}

const memo = new Map();
function cached(key, make) {
  let s = memo.get(key);
  if (!s) memo.set(key, (s = make()));
  return s;
}

function blit(c, s, x, y, flip = false) {
  x = Math.round(x);
  y = Math.round(y);
  if (flip) {
    c.save();
    c.translate(x, y);
    c.scale(-1, 1);
    c.drawImage(s.cv, -s.ox, -s.oy);
    c.restore();
  } else {
    c.drawImage(s.cv, x - s.ox, y - s.oy);
  }
}

/** A panel with one-pixel notched corners and a border: the UI building block. */
export function panel(c, x, y, w, h, fill, edge = INK) {
  c.fillStyle = edge;
  c.fillRect(x + 1, y, w - 2, h);
  c.fillRect(x, y + 1, w, h - 2);
  c.fillStyle = fill;
  c.fillRect(x + 2, y + 1, w - 4, h - 2);
  c.fillRect(x + 1, y + 2, w - 2, h - 4);
}

// ---- backdrops ---------------------------------------------------------------------

const THEMES = {
  dusk: { // lofi: a rooftop at sundown
    sky: ['#272048', '#4b3a7c', '#9d5d9b', '#ea9288', '#ffd9a6'], sun: '#fff1cf', glow: '#ffe2b4', stripes: false,
    far: '#8a5f9a', farWin: '#c9a3b6', near: '#54396f', nearWin: '#ffde96', rail: '#3a2957',
    court: ['#d98d87', '#b6718d', '#7c5088'], line: '#f0c3b6', floor: 'court', cloud: '#ffd6e0',
  },
  neon: { // disco fever, on every track
    sky: ['#0d0828', '#22104f', '#5a1a86', '#c2248f', '#ff6fae'], sun: '#ffd3ec', glow: '#ff8fc8', stripes: true,
    far: '#3b1d6e', farWin: '#78ebe1', near: '#1c0f3f', nearWin: '#ff78c8', rail: '#120a2c',
    court: ['#5a2a86', '#3a1c66', '#22123f'], line: '#8cf0e6', floor: 'court', cloud: '#c878ff',
  },
  gold: { // disco funk: a warm gym-floor evening
    sky: ['#2b1638', '#6b2a52', '#c4533f', '#f09a3e', '#ffd98a'], sun: '#fff3c4', glow: '#ffe09a', stripes: false,
    far: '#9a5560', farWin: '#ffd08a', near: '#532a44', nearWin: '#ffe9a8', rail: '#2e1630',
    court: ['#d08a4a', '#b0633c', '#7a3c40'], line: '#ffe9c0', floor: 'wood', cloud: '#ffc9a0',
  },
  wave: { // synthwave: magenta sunset over a grid
    sky: ['#120b33', '#3b1466', '#8f1f7e', '#ff4f8b', '#ffb35c'], sun: '#ffd35c', glow: '#ff8f7a', stripes: true,
    far: '#2a1458', farWin: '#ff5fa8', near: '#160b36', nearWin: '#5ce1ff', rail: '#0c0622',
    court: ['#2a1050', '#1c0a3a', '#10062a'], line: '#ff5fd2', floor: 'grid', cloud: '#ff7ab0',
  },
  arcade: { // chiptune: a cold clear night
    sky: ['#060a1e', '#0c1838', '#16305c', '#1f4a78', '#2c6a8c'], sun: '#e8f4ff', glow: '#9fd0ff', stripes: false,
    far: '#16224a', farWin: '#7cf0a0', near: '#0c1430', nearWin: '#ffe066', rail: '#060a1c',
    court: ['#1c3a5c', '#152c4a', '#0e1e36'], line: '#7cf0a0', floor: 'court', cloud: '#7fb0e0',
  },
};

const HORIZON = 187;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

/** A ramp of `bands` flat colours through the stops, as pixel-buffer values. */
function ramp(stops, bands) {
  const cs = stops.map(rgb);
  return Array.from({ length: bands }, (_, i) => {
    const u = (i / (bands - 1)) * (cs.length - 1);
    const a = cs[Math.floor(u)];
    const b = cs[Math.min(cs.length - 1, Math.floor(u) + 1)];
    const f = u - Math.floor(u);
    return (0xff000000 | (Math.round(lerp(a[2], b[2], f)) << 16) | (Math.round(lerp(a[1], b[1], f)) << 8) | Math.round(lerp(a[0], b[0], f))) >>> 0;
  });
}

function skyline(x, r, color, win, minH, maxH) {
  let px = -6;
  while (px < W) {
    const w = 14 + Math.floor(r() * 23);
    const h = minH + Math.floor(r() * (maxH - minH));
    const top = HORIZON - h;
    x.fillStyle = color;
    x.fillRect(px, top, w, h);
    const roof = r();
    if (roof < 0.25) x.fillRect(px + 3, top - 5, 1, 5); // antenna
    else if (roof < 0.45) x.fillRect(px + 2, top - 3, Math.floor(w * 0.4), 3); // water tank
    else if (roof < 0.6) x.fillRect(px + 2, top - 2, w - 4, 2); // stepped roof
    x.fillStyle = win;
    const lit = 0.2 + r() * 0.3; // some buildings are livelier than others
    for (let wy = top + 4; wy < HORIZON - 5; wy += 6) {
      for (let wx = px + 3; wx < px + w - 3; wx += 5) if (r() < lit) x.fillRect(wx, wy, 2, 3);
    }
    px += w + Math.floor(r() * 3);
  }
}

const backdrops = new Map();

/** One backdrop per theme: dithered sky and court, then hard-edged detail on top. */
export function backdrop(name) {
  if (backdrops.has(name)) return backdrops.get(name);
  const th = THEMES[name];
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d');
  const img = x.createImageData(W, H);
  const d = new Uint32Array(img.data.buffer);
  const sky = ramp(th.sky, 11);
  const court = ramp(th.court, 6);
  const glow = K(th.glow);
  const SX = 300;
  const SY = 158;
  for (let y = 0; y < H; y++) {
    for (let px = 0; px < W; px++) {
      const b = (BAYER[(y & 3) * 4 + (px & 3)] + 0.5) / 16;
      if (y < HORIZON) {
        // pick one of the ramp's flat colours, dithering between neighbours
        d[y * W + px] = sky[clamp(Math.floor((y / HORIZON) * (sky.length - 1) + b), 0, sky.length - 1)];
        const dist = Math.hypot(px - SX, y - SY);
        if (dist < 70 && b < (1 - (dist - 35) / 35) * 0.75) d[y * W + px] = glow; // dithered halo round the sun
      } else {
        d[y * W + px] = court[clamp(Math.floor(((y - HORIZON) / (H - HORIZON)) * (court.length - 1) + b), 0, court.length - 1)];
      }
    }
  }
  x.putImageData(img, 0, 0);

  const r = rng(23);
  // the sun (a moon on cold nights), row by row; some themes give it stripes
  x.fillStyle = th.sun;
  for (let yy = -35; yy < 35 && SY + yy < HORIZON - 1; yy++) { // it sets behind the railing, never on the court
    if (th.stripes && yy > -3 && (yy + 3) % 8 >= 5) continue;
    const half = Math.round(Math.sqrt(35 * 35 - (yy + 0.5) * (yy + 0.5)));
    x.fillRect(SX - half, SY + yy, half * 2, 1);
  }
  if (name === 'arcade') { // craters
    x.fillStyle = '#b9d2ea';
    for (const [cx, cy, s] of [[-15, -24, 5], [4, -30, 4], [10, -19, 6], [-4, -15, 3], [-24, -12, 3]]) x.fillRect(SX + cx, SY + cy, s, s - 1);
  }
  skyline(x, r, th.far, th.farWin, 23, 60);
  skyline(x, r, th.near, th.nearWin, 12, 40);

  // rooftop railing
  x.fillStyle = th.rail;
  x.fillRect(0, 172, W, 2);
  x.fillRect(0, 179, W, 1);
  for (let px = 15; px < W; px += 42) x.fillRect(px, 173, 2, HORIZON - 173);
  x.fillRect(0, HORIZON - 1, W, 1);

  // the floor
  x.fillStyle = th.line;
  if (th.floor === 'grid') {
    for (const dy of [0, 3, 8, 15, 24, 36, 52, 72]) x.fillRect(0, HORIZON + dy, W, 1);
    const gx = (bx, y) => Math.round(240 + ((bx - 240) * (y - 125)) / (H - 125));
    for (let bx = -720; bx <= 1200; bx += 48) { // each row fills the span to the next, so steep lines stay unbroken
      for (let y = HORIZON; y < H; y++) {
        const a = gx(bx, y);
        const b = gx(bx, y + 1);
        x.fillRect(Math.min(a, b), y, Math.max(1, Math.abs(b - a)), 1);
      }
    }
  } else {
    if (th.floor === 'wood') { // planks
      x.fillStyle = 'rgba(60,24,30,.28)';
      for (let y = HORIZON + 6, i = 0; y < H; y += 7 + i, i++) {
        x.fillRect(0, y, W, 1);
        for (let px = (i % 2) * 37 + 20; px < W; px += 74) x.fillRect(px, y - 6 - i, 1, 6 + i);
      }
      x.fillStyle = th.line;
    }
    // painted lines: three-point arc, free-throw circle, the lane
    for (let y = HORIZON + 1; y < H; y++) {
      for (let px = 0; px < W; px++) {
        const ring = (cx, cy, rx, ry) => {
          const o = ((px + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
          const i = ((px + 0.5 - cx) / (rx - 2)) ** 2 + ((y + 0.5 - cy) / (ry - 1.4)) ** 2;
          return o <= 1 && i > 1;
        };
        if (ring(425, 243, 215, 48) || ring(305, 243, 39, 10)) x.fillRect(px, y, 1, 1);
      }
    }
    x.fillRect(305, 232, W - 305, 2);
    x.fillRect(305, 252, W - 305, 2);
  }
  for (let i = 0; i < 260; i++) { // grit
    x.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.08)' : 'rgba(30,14,48,.1)';
    x.fillRect(Math.floor(r() * W), HORIZON + 1 + Math.floor(r() * (H - HORIZON - 1)), 1, 1);
  }

  // the hoop's stand: base, pole, arm and the backboard seen side-on (the rim is drawn live)
  const box = (bx, by, w, h, fill) => {
    x.fillStyle = INK;
    x.fillRect(bx - 1, by - 1, w + 2, h + 2);
    x.fillStyle = fill;
    x.fillRect(bx, by, w, h);
  };
  x.fillStyle = 'rgba(30,14,48,.35)';
  x.fillRect(436, 251, 36, 2);
  box(445, 245, 18, 6, C.purpleDeep);
  box(451, 73, 6, 172, C.purple);
  x.fillStyle = C.lav;
  x.fillRect(452, 73, 1, 172);
  x.fillStyle = C.purpleDeep;
  x.fillRect(455, 73, 2, 172);
  box(425, 75, 26, 4, C.purple);
  box(420, 54, 7, 54, C.cream);
  x.fillStyle = C.creamShade;
  x.fillRect(425, 54, 2, 54);
  x.fillStyle = C.pink;
  x.fillRect(421, 86, 3, 2);

  backdrops.set(name, cv);
  return cv;
}

// ---- sky: stars, clouds, string lights -----------------------------------------------

const STARS = (() => {
  const r = rng(5);
  return Array.from({ length: 60 }, () => ({ x: Math.floor(r() * W), y: Math.floor(r() * 110), p: r() * 6.28, v: 0.6 + r() * 1.6, big: r() < 0.15 }));
})();

const CLOUDS = (() => {
  const r = rng(11);
  return Array.from({ length: 6 }, (_, i) => ({ x: r() * W, y: 34 + Math.floor(r() * 84), v: 1.5 + r() * 2.5, kind: i % 3 }));
})();

function cloudSprite(kind, color) {
  return cached(`cloud${kind}${color}`, () => sprite(80, 24, 40, 12, (p) => {
    const puffs = [[[-18, 2, 16, 6], [0, -2, 18, 8], [16, 3, 14, 5]], [[-10, 2, 22, 5], [8, -1, 16, 7]], [[-20, 3, 12, 4], [-4, 0, 16, 6], [14, 2, 18, 5]]][kind];
    for (const [cx, cy, rx, ry] of puffs) p.ell(cx, cy, rx, ry, color);
    p.rect(-34, 4, 68, 4, color);
    p.rim(color, '#ffffff', 0, -1, 1); // a lit top edge
  }, null));
}

/** fever (0..1) brings the stars out. `theme` picks the cloud colour. */
export function drawSky(c, t, theme, fever = 0) {
  c.fillStyle = C.cream;
  for (const s of STARS) {
    const tw = 0.5 + 0.5 * Math.sin(t * s.v + s.p);
    const a = (0.25 + 0.75 * tw) * (1 - s.y / 130) + fever * 0.5 + (theme === 'arcade' ? 0.5 : 0);
    if (a < 0.45) continue; // stars are on or off, never faint
    c.fillRect(s.x, s.y, 1, 1);
    if (s.big && tw > 0.5) {
      c.fillRect(s.x - 1, s.y, 3, 1);
      c.fillRect(s.x, s.y - 1, 1, 3);
    }
  }
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * 0.5;
  for (const cl of CLOUDS) blit(c, cloudSprite(cl.kind, THEMES[fever > 0.5 ? 'neon' : theme].cloud), ((cl.x + t * cl.v) % (W + 100)) - 50, cl.y);
  c.globalAlpha = a0;
}

const BULBS = [C.gold, C.pink, C.teal, C.lav, C.cream];
const wireY = (x) => Math.round(6 + 13 * 4 * (x / W) * (1 - x / W));
const wire = () => cached('wire', () => sprite(W, 24, 0, 0, (p) => {
  for (let x = 0; x < W; x++) p.set(x, wireY(x), '#281840');
}, null));

export function drawLights(c, beat, fever) {
  c.drawImage(wire().cv, 0, 0);
  const bi = Math.floor(beat);
  for (let i = 1; i < 17; i++) {
    const x = Math.round((i / 17) * W);
    const y = wireY(x) + 4;
    const on = fever || (((i + bi) % 2) + 2) % 2 === 0;
    const col = BULBS[(((i + (fever ? bi : 0)) % 5) + 5) % 5];
    if (on) { // a small plus-shaped halo
      const a0 = c.globalAlpha;
      c.globalAlpha = a0 * 0.28;
      c.fillStyle = col;
      c.fillRect(x - 5, y - 2, 11, 5);
      c.fillRect(x - 2, y - 5, 5, 11);
      c.globalAlpha = a0;
    }
    c.fillStyle = INK;
    c.fillRect(x - 1, y - 4, 3, 2);
    c.fillRect(x - 2, y - 2, 5, 5);
    c.fillRect(x - 1, y + 3, 3, 1);
    c.fillStyle = on ? col : C.purple;
    c.fillRect(x - 1, y - 2, 3, 5);
    c.fillRect(x - 2, y - 1, 5, 3);
    if (on) {
      c.fillStyle = C.white;
      c.fillRect(x - 1, y - 1, 1, 1);
    }
  }
}

// ---- lane, ring, notes ------------------------------------------------------------------

/** The translucent strip notes travel along, from x0 off to the right or to x1. */
export function drawBand(c, x0, x1, y, fever) {
  x0 = Math.round(x0);
  x1 = Math.round(x1);
  y = Math.round(y);
  c.fillStyle = 'rgba(34,22,58,.55)';
  c.fillRect(x0 + 2, y - 15, x1 - x0 - 2, 31);
  c.fillRect(x0, y - 13, 2, 27);
  c.fillStyle = fever ? '#78f0e6' : 'rgba(255,243,220,.4)';
  c.fillRect(x0 + 2, y - 16, x1 - x0 - 2, 1);
  c.fillRect(x0 + 2, y + 16, x1 - x0 - 2, 1);
}

function ringSprite(r, color) {
  return cached(`ring${r}${color}`, () => sprite(40, 40, 20, 20, (p) => {
    p.ell(0.5, 0.5, r + 0.5, r + 0.5, color);
    for (let y = -r - 1; y <= r + 1; y++) {
      for (let x = -r - 1; x <= r + 1; x++) if (Math.hypot(x, y) < r - 1.5) p.put(x + p.ox, y + p.oy, 0);
    }
  }));
}

/** A filled pixel disc, for the glass inside the tap ring. */
function discSprite(r) {
  return cached(`disc${r}`, () => sprite(40, 40, 20, 20, (p) => p.ell(0.5, 0.5, r + 0.5, r + 0.5, C.cream), null));
}

/** The ring you tap on. */
export function drawRing(c, x, y, pulse, press, fever) {
  const r = press > 0.3 ? 12 : pulse > 0.6 ? 15 : 14;
  const a = c.globalAlpha;
  c.globalAlpha = a * (press > 0.3 ? 0.4 : 0.16); // a pane of glass inside it, brighter while pressed
  blit(c, discSprite(r - 2), x, y);
  c.globalAlpha = a;
  blit(c, ringSprite(r, fever ? '#78f0e6' : C.cream), x, y);
}

/** A flat ring painted on the floor: where enemies get hit in brawl. Brighter when lit, teal in fever. */
export function drawFloorRing(c, x, y, lit, fever) {
  lit = !!lit;
  fever = !!fever;
  const col = fever ? (lit ? '#78f0e6' : '#3aa8a0') : lit ? C.cream : '#cbb0c8';
  const s = cached(`floor${+lit}${+fever}`, () => sprite(44, 16, 22, 8, (p) => {
    for (let yy = -6; yy < 6; yy++) {
      for (let xx = -19; xx < 19; xx++) {
        const out = ((xx + 0.5) / 18) ** 2 + ((yy + 0.5) / 5.5) ** 2 <= 1;
        const inn = ((xx + 0.5) / 15.5) ** 2 + ((yy + 0.5) / 3.5) ** 2 < 1;
        if (out && !inn) p.set(xx, yy, col);
      }
    }
  }, null));
  const a = c.globalAlpha;
  if (!lit) c.globalAlpha = a * 0.7; // unlit, it is paint worn into the court
  blit(c, s, x, y);
  c.globalAlpha = a;
}

const CROWN_S = ['o...o...o', 'y..yyy..y', 'yy.yyy.yy', 'yyyyyyyyy', 'yyyyryyyy', 'ddddddddd'];

function crownShape(p, cx, bottom) {
  // three spikes on a band, 19 wide
  for (let y = -12; y <= -5; y++) {
    const hw = Math.floor((y + 12) * 0.5);
    p.rect(cx - hw, bottom + y, hw * 2 + 1, 1, C.gold);
    if (y >= -10) {
      const sw = Math.floor((y + 10) * 0.8) + 1;
      p.rect(cx - 9, bottom + y, sw, 1, C.gold);
      p.rect(cx + 10 - sw, bottom + y, sw, 1, C.gold);
    }
  }
  p.rect(cx - 9, bottom - 4, 19, 4, C.gold);
  p.rect(cx - 9, bottom - 1, 19, 1, C.goldDeep);
  p.rect(cx - 8, bottom - 4, 17, 1, C.goldLight);
  p.rect(cx - 1, bottom - 3, 3, 2, C.rose);
  for (const [dx, dy] of [[0, -13], [-9, -11], [9, -11]]) p.rect(cx + dx - 1, bottom + dy - 1, 3, 3, C.cream);
}

export function drawCrown(c, x, y, small = false) {
  const s = small
    ? cached('crownS', () => sprite(13, 10, 6, 8, (p) => p.art(-4, -6, CROWN_S, { y: C.gold, o: C.cream, r: C.rose, d: C.goldDeep })))
    : cached('crownB', () => sprite(27, 20, 13, 17, (p) => crownShape(p, 0, 0)));
  blit(c, s, x, y);
}

function ballSprite(gold, face, spin) {
  return cached(`ball${+gold}${face}${spin}`, () => sprite(27, 27, 13, 13, (p) => {
    const base = gold ? C.gold : C.ball;
    const dark = gold ? C.goldDeep : C.ballShade;
    const seam = gold ? '#a86a1c' : '#8a3d2c';
    p.ell(0.5, 0.5, 11.5, 11.5, base);
    for (let y = -11; y <= 11; y++) { // a crescent of shade, bottom right
      for (let x = -11; x <= 11; x++) if (p.is(x, y, base) && Math.hypot(x + 2.5, y + 2.5) > 11.5) p.set(x, y, dark);
    }
    const mark = (x, y) => {
      if (p.get(x, y)) p.set(x, y, seam);
    };
    if (face === 'none') { // in flight: the seams turn 45 degrees a frame (the pattern repeats every half turn)
      const a = (spin * Math.PI) / 4;
      const R = (u, v) => [Math.round(u * Math.cos(a) - v * Math.sin(a)), Math.round(u * Math.sin(a) + v * Math.cos(a))];
      const line = ([x0, y0], [x1, y1]) => { // Bresenham, so every seam is one clean pixel wide
        const dx = Math.abs(x1 - x0);
        const dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1;
        const sy = y0 < y1 ? 1 : -1;
        let e = dx + dy;
        for (;;) {
          mark(x0, y0);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * e;
          if (e2 >= dy) { e += dy; x0 += sx; }
          if (e2 <= dx) { e += dx; y0 += sy; }
        }
      };
      line(R(-12, 0), R(12, 0)); // the two straight seams
      line(R(0, -12), R(0, 12));
      for (const side of [-1, 1]) { // and two that bow in toward the middle
        for (let u = -12; u < 12; u += 3) line(R(u, side * (6 + 0.04 * u * u)), R(u + 3, side * (6 + 0.04 * (u + 3) ** 2)));
      }
    } else {
      for (let y = -8; y <= 8; y++) {
        const bend = Math.abs(y) > 5 ? 1 : 0;
        mark(-8 - bend, y);
        mark(8 + bend, y);
      }
    }
    p.rect(-6, -9, 3, 1, gold ? '#fff6cf' : '#ffc08a'); // shine
    p.rect(-8, -7, 2, 2, gold ? '#fff6cf' : '#ffc08a');
    if (face === 'sad') {
      p.rect(-5, -2, 3, 1, INK);
      p.rect(3, -2, 3, 1, INK);
      p.rect(-2, 4, 5, 1, INK);
      p.set(-3, 5, INK);
      p.set(3, 5, INK);
    } else if (face !== 'none') {
      p.rect(-4, -3, 2, 3, INK);
      p.rect(3, -3, 2, 3, INK);
      p.set(-4, -3, C.white);
      p.set(3, -3, C.white);
      if (face === 'wow') p.rect(-1, 3, 3, 3, INK);
      else {
        p.rect(-2, 4, 5, 1, INK);
        p.set(-3, 3, INK);
        p.set(3, 3, INK);
      }
      p.rect(-7, 1, 2, 1, C.rose);
      p.rect(6, 1, 2, 1, C.rose);
    }
  }));
}

/** A basketball with a face ('smile' | 'wow' | 'sad'), or 'none' with a spin frame for one in the air. */
export function drawBall(c, x, y, o = {}) {
  const { gold = false, face = 'smile', spin = 0, alpha = 1, crown = false } = o;
  if (alpha <= 0) return;
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * alpha;
  blit(c, ballSprite(!!gold, face, face === 'none' ? ((Math.floor(spin) % 4) + 4) % 4 : 0), x, y);
  if (crown) drawCrown(c, Math.round(x), Math.round(y) - 12, true);
  c.globalAlpha = a0;
}

export function drawMiniBall(c, x, y) {
  blit(c, cached('mini', () => sprite(9, 9, 4, 4, (p) => {
    p.ell(0.5, 0.5, 3.5, 3.5, C.ball);
    p.rect(1, 1, 2, 2, C.ballShade);
    p.set(-1, -2, '#ffc08a');
  })), x, y);
}

/** The tail of a hold note, from x0 back to x1. `flow` slides the sparkles along it. */
export function drawRibbon(c, x0, x1, y, gold, flow = 0) {
  x0 = Math.round(x0);
  x1 = Math.round(x1);
  y = Math.round(y);
  if (x1 - x0 < 6) return;
  const w = x1 - x0;
  c.fillStyle = INK;
  c.fillRect(x0, y - 7, w, 15);
  c.fillRect(x1, y - 5, 2, 11);
  c.fillStyle = gold ? C.gold : C.pink;
  c.fillRect(x0, y - 6, w, 13);
  c.fillRect(x1, y - 4, 1, 9);
  c.fillStyle = gold ? C.peach : C.lav; // a second flat tone along the bottom
  c.fillRect(x0, y + 2, w, 5);
  c.fillStyle = C.white;
  for (let x = x0 + 16 - ((((Math.round(flow) % 8) + 8) % 8)); x < x1 - 8; x += 8) c.fillRect(x, y - 2, 2, 2);
  if (w > 26) {
    c.fillStyle = C.cream; // a star on the end
    c.fillRect(x1 - 9, y - 1, 7, 3);
    c.fillRect(x1 - 7, y - 3, 3, 7);
  }
}

const NOTE = ['....##..', '....#.#.', '....#..#', '....#..#', '....#...', '....#...', '.####...', '#####...', '#####...', '.###....'];

/** A little eighth note, centred on (x, y). `color` is a '#rrggbb' string. */
export function drawNote(c, x, y, color) {
  blit(c, cached(`note${color}`, () => sprite(12, 14, 5, 7, (p) => {
    p.art(-4, -5, NOTE, { '#': color });
    p.set(-3, 2, C.white);
  })), x, y);
}

// ---- the hoop -------------------------------------------------------------------------------

const RIM_LIGHT = '#ffb89a';
const RIM_DARK = '#d0583f';
const RIM_IN = '#b8483a';

/**
 * The hoop, in two halves. The whole ring is drawn and outlined once, then cut along
 * its middle row, so the two halves meet without an ink seam. The front half carries the net.
 */
function rimSprite(front, wob) {
  return cached(`rim${+front}${wob}`, () => {
    const ring = new Pix(48, 40, 24, 8);
    const outer = (x, y) => ((x + 0.5) / 17.5) ** 2 + ((y + 0.5) / 5) ** 2 <= 1;
    const hole = (x, y) => ((x + 0.5) / 15) ** 2 + ((y + 0.5) / 2.6) ** 2 <= 1;
    for (let y = -6; y <= 6; y++) {
      for (let x = -18; x <= 18; x++) {
        if (!outer(x, y) || hole(x, y)) continue;
        let col = C.rim;
        if (y < 0) col = hole(x, y + 1) ? RIM_IN : y === -6 || !outer(x, y - 1) ? RIM_LIGHT : C.rim; // far side: we see its inner face
        else if (!outer(x, y + 1)) col = RIM_DARK; // near side: lit top, shaded underside
        else if (hole(x, y - 1) || y === 0) col = RIM_LIGHT;
        ring.set(x, y, col);
      }
    }
    ring.outline(INK);
    const p = new Pix(48, 40, 24, 8);
    if (front) { // the net: a diamond mesh hanging from the near half, swaying by wob at the bottom
      const at = (u, v) => {
        const arc = Math.sqrt(Math.max(0, 1 - u * u));
        return [Math.round(u * lerp(14.5, 7.5, v) + wob * v * v - 0.5), Math.round(lerp(1 + arc * 1.4, 21 + arc * 1.5, v))];
      };
      const dot = (u, v) => {
        const [x, y] = at(u, v);
        p.set(x, y, u > 0.45 ? C.creamShade : C.cream);
      };
      const k = 1;
      for (let v = 0; v <= 1; v += 0.004) {
        for (let c = -1 - k; c <= 1 + k + 1e-6; c += 1 / 2) {
          for (const u of [c + k * v, c - k * v]) if (Math.abs(u) <= 1.0001) dot(u, v);
        }
        dot(-1, v);
        dot(1, v);
      }
      for (let u = -1; u <= 1; u += 0.01) dot(u, 1);
      p.outline(INK); // the mesh gets the same ink line as everything else, but only on its outside
      const mesh = p.d.slice();
      p.d.fill(0);
      p.reset();
      // keep ink only where it borders the outside of the net, not inside its diamonds
      const inside = new Uint8Array(p.w * p.h);
      for (let v = 0; v <= 1; v += 0.004) {
        const [xa, y] = at(-1, v);
        const [xb] = at(1, v);
        for (let x = xa; x <= xb; x++) inside[(y + p.oy) * p.w + x + p.ox] = 1;
      }
      const ink = K(INK);
      for (let i = 0; i < mesh.length; i++) {
        if (!mesh[i] || (mesh[i] === ink && inside[i])) continue;
        p.put(i % p.w, Math.floor(i / p.w), mesh[i]);
      }
    }
    for (let y = -7; y <= 7; y++) { // lay the right half of the ring over the net
      if (front ? y < 0 : y >= 0) continue;
      for (let x = -19; x <= 19; x++) {
        const v = ring.get(x, y);
        if (v) p.put(x + p.ox, y + p.oy, v);
      }
    }
    return { cv: p.canvas(), ox: 24, oy: 8 };
  });
}

export function drawRimBack(c) {
  blit(c, rimSprite(false, 0), RIM.x, RIM.y);
}

/** Net and the near half of the rim, drawn over the ball so shots drop *through*. */
export function drawRimFront(c, wob = 0) {
  blit(c, rimSprite(true, clamp(Math.round(wob), -3, 3)), RIM.x, RIM.y);
}

// ---- boombox, cat, petals ----------------------------------------------------------------------

/** thump: 0..1 (or a boolean); the speaker cones pop out a pixel when it is past 0.5. */
export function drawBoombox(c, thump) {
  thump = +thump > 0.5 ? 1 : 0;
  blit(c, cached(`box${thump}`, () => sprite(60, 44, 2, 16, (p) => {
    p.cap(41, 1, 50, -11, 0.7, INK); // antenna
    p.ell(50.5, -11.5, 2, 2, C.pink);
    p.rect(0, 0, 46, 23, C.lav);
    for (const [x, y] of [[0, 0], [45, 0], [0, 22], [45, 22]]) p.put(x + p.ox, y + p.oy, 0);
    p.rim(C.lav, '#9684c4', 1, 0, 2);
    p.rim(C.lav, '#9684c4', 0, 1, 2);
    p.rect(1, 1, 44, 1, '#d6c8f4');
    p.rect(3, 3, 40, 3, C.purple);
    for (const sx of [10.5, 35.5]) {
      p.ell(sx, 14.5, 6.5 + thump, 6.5 + thump, INK);
      p.ell(sx, 14.5, 5.5 + thump, 5.5 + thump, C.purpleDeep);
      p.ell(sx, 14.5, 2.5, 2.5, C.pink);
    }
    p.rect(17, 9, 12, 9, INK);
    p.rect(18, 10, 10, 7, C.cream);
    p.rect(20, 12, 2, 2, INK);
    p.rect(24, 12, 2, 2, INK);
  })), 8, 226);
}

const EAR = ['.#.', '###', '###'];

/** hop (0..1) lifts the cat off the boombox with its eyes open: it does this for every beat it calls. */
export function drawCat(c, t, hop = 0) {
  const awake = hop > 0;
  const tail = Math.sin(t * 1.5) > 0 ? 1 : 0;
  blit(c, cached(`cat${+awake}${tail}`, () => sprite(44, 30, 20, 26, (p) => {
    const body = C.cream;
    p.cap(9, -4, 17, -6, 1.6, body); // tail, two frames
    p.cap(17, -6, tail ? 19 : 15, -14, 1.6, body);
    p.ell(0, -5.5, 12, 6, body);
    p.ell(-8, -11, 6.5, 6, body);
    p.art(-14, -19, EAR, { '#': C.peach });
    p.art(-6, -19, EAR, { '#': body });
    p.rim(body, C.creamShade, 0, 1, 2);
    p.rect(2, -10, 6, 3, C.peach);
    if (awake) {
      p.rect(-12, -13, 2, 3, INK);
      p.rect(-7, -13, 2, 3, INK);
      p.rect(-10, -9, 2, 2, C.rose);
    } else {
      p.rect(-13, -11, 3, 1, INK);
      p.rect(-7, -11, 3, 1, INK);
      p.set(-9, -9, C.rose);
    }
    p.rect(-14, -9, 2, 1, C.pink);
    p.rect(-4, -9, 2, 1, C.pink);
  })), 27, 227 - Math.round(Math.sin(clamp(hop) * Math.PI) * 5));
}

const PETALS = (() => {
  const r = rng(99);
  return Array.from({ length: 22 }, () => ({ x: r() * W, y: r() * H, v: 7 + r() * 10, drift: 5 + r() * 9, p: r() * 6.28, w: 0.8 + r() * 1.4, big: r() < 0.4 }));
})();

export function drawPetals(c, t) {
  const span = W + 20;
  for (const p of PETALS) {
    const y = Math.round(((p.y + t * p.v) % (H + 20)) - 10);
    const x = Math.round(((((p.x - t * p.drift + Math.sin(t * p.w + p.p) * 9) % span) + span) % span) - 10);
    const flip = Math.sin(t * p.w * 2 + p.p) > 0; // flutter between two tiny frames
    c.fillStyle = flip ? C.pink : C.rose;
    if (flip) c.fillRect(x, y, p.big ? 3 : 2, 1);
    else c.fillRect(x, y, 1, p.big ? 3 : 2);
  }
}

export function drawVignette(c) {
  const gr = c.createRadialGradient(W / 2, H / 2, 130, W / 2, H / 2, 320);
  gr.addColorStop(0, 'rgba(24,12,44,0)');
  gr.addColorStop(1, 'rgba(24,12,44,.6)');
  c.fillStyle = gr;
  c.fillRect(0, 0, W, H);
}

// ---- disco fever ---------------------------------------------------------------------------------

const NEON = ['#ff78be', '#78ebe1', '#ffd26e', '#be96ff'];
const NEON_RGB = ['255,120,190', '120,235,225', '255,210,110', '190,150,255'];

/** The court lights up as a dance floor: tiles in perspective, flashing with the beat. */
export function drawDanceFloor(c, beat, a) {
  if (a <= 0.01) return;
  const rows = [188, 198, 212, 232, 270];
  const bi = Math.floor(beat);
  const hot = beat - bi < 0.5; // two-frame flash: bright for the first half of each beat
  const xAt = (bx, y) => Math.round(240 + (bx - 240) * ((y - 125) / (H - 125)));
  for (let j = 0; j < 4; j++) {
    for (let i = -9; i < 17; i++) {
      const lit = (((i + j + bi) % 3) + 3) % 3 === 0;
      c.fillStyle = `rgba(${NEON_RGB[(((i * 2 + j + bi) % 4) + 4) % 4]},${a * (lit ? (hot ? 0.5 : 0.3) : 0.07)})`;
      c.beginPath(); // the tile row by row, so its slanted sides stay hard-edged; a pixel of grout on the left and top
      for (let y = rows[j] + 1; y < rows[j + 1] && y < H; y++) {
        const xa = Math.max(-1, xAt(i * 60, y) + 1);
        const xb = Math.min(W + 1, xAt(i * 60 + 60, y));
        if (xb > xa) c.rect(xa, y, xb - xa, 1);
      }
      c.fill();
    }
  }
}

function mirrorSprite(spin) {
  return cached(`mirror${spin}`, () => sprite(36, 36, 18, 18, (p) => {
    p.ell(0, 0, 15, 15, '#cfc8ff');
    for (let y = -15; y < 15; y++) {
      for (let x = -15; x < 15; x++) {
        if (!p.get(x, y)) continue;
        if (Math.hypot(x + 4, y + 4.5) > 15) p.set(x, y, '#8e7fd6');
        const col = Math.floor((x + 16) / 4);
        const row = Math.floor((y + 16) / 4);
        const k = (((row * 3 + col + spin) % 5) + 5) % 5; // the facets step round
        if ((x + 16) % 4 === 3 || (y + 16) % 4 === 3) p.set(x, y, '#7466bc');
        else if (k === 0) p.set(x, y, C.white);
        else if (k === 1) p.set(x, y, NEON[(((row + col + spin) % 4) + 4) % 4]);
      }
    }
  }));
}

/** A mirror ball that drops in on its wire and throws slow beams across the rooftop. */
export function drawMirrorBall(c, x, y, t, a) {
  if (a <= 0.01) return;
  x = Math.round(x);
  const by = Math.round(lerp(-40, y, 1 - (1 - a) ** 3));
  for (let i = 0; i < 6; i++) {
    const ang = Math.PI * 0.5 + Math.sin(t * 0.7 + i * 1.7) * 1.15 + (i - 2.5) * 0.12;
    const gr = c.createLinearGradient(x, by, x + Math.cos(ang) * 380, by + Math.sin(ang) * 380);
    gr.addColorStop(0, `rgba(${NEON_RGB[i % 4]},${0.36 * a})`);
    gr.addColorStop(1, `rgba(${NEON_RGB[i % 4]},0)`);
    c.fillStyle = gr;
    c.beginPath();
    c.moveTo(x, by);
    c.lineTo(x + Math.cos(ang - 0.07) * 380, by + Math.sin(ang - 0.07) * 380);
    c.lineTo(x + Math.cos(ang + 0.07) * 380, by + Math.sin(ang + 0.07) * 380);
    c.fill();
  }
  c.fillStyle = '#281840';
  c.fillRect(x - 1, 0, 2, Math.max(0, by - 15));
  const spin = Math.floor(t * 6);
  blit(c, mirrorSprite(((spin % 5) + 5) % 5), x, by);
  if (spin % 2) {
    c.fillStyle = C.white; // a glint that blinks
    c.fillRect(x - 13, by - 9, 5, 1);
    c.fillRect(x - 11, by - 11, 1, 5);
  }
}

// ---- enemies (brawl) ---------------------------------------------------------------------------------

function enemySprite(kind, frame, ko) {
  return cached(`enemy${kind}${frame}${+ko}`, () => {
    // body and feet are separate layers so an ink line always parts them
    const p = new Pix(44, 48, 22, 42);
    const feet = new Pix(44, 48, 22, 42);
    const foot = '#5a2d3a';
    const footHi = '#7a4552';
    for (const [fx, up] of [[-8, frame], [3, 1 - frame]]) { // a two-frame waddle
      feet.rect(fx, -5 - up, 5, 4, foot);
      feet.rect(fx, -5 - up, 4, 1, footHi);
    }
    // the face: eyes w wide, looking left at LeBron, with a cross brow and a scowl
    const face = (lx, rx, ey, w, my) => {
      if (ko) { // knocked out: X eyes and a little "o"
        for (const ex of [lx, rx]) {
          for (let i = 0; i < 4; i++) {
            p.set(ex + i, ey + i, INK);
            p.set(ex + 3 - i, ey + i, INK);
          }
        }
        p.rect(-2, my - 1, 4, 3, INK);
        p.rect(-1, my, 2, 1, C.rose);
        return;
      }
      for (const ex of [lx, rx]) {
        p.rect(ex, ey, w, 5, C.white);
        p.rect(ex, ey + 1, 2, 4, INK); // pupils to the left
        p.set(ex + 1, ey + 1, C.white); // and a catch light
      }
      p.rect(lx - 1, ey - 2, 2, 1, INK); // brows slant down toward the nose
      p.rect(lx + 1, ey - 1, w - 1, 1, INK);
      p.rect(rx + w - 1, ey - 2, 2, 1, INK);
      p.rect(rx, ey - 1, w - 1, 1, INK);
      p.rect(-3, my, 6, 1, INK); // a scowl
      p.set(-4, my + 1, INK);
      p.set(3, my + 1, INK);
    };

    if (kind === 'cone') { // a practice cone: has to be grabbed and held
      const O = C.ball;
      const OD = C.ballShade;
      p.rect(-12, -9, 24, 3, OD); // the square foot of the cone
      p.rect(-12, -9, 24, 1, '#e0744a');
      for (let i = 0; i < 24; i++) {
        const hw = Math.max(2, Math.round(10 - i * 0.36));
        const stripe = i >= 15 && i < 19;
        p.rect(-hw, -10 - i, hw * 2, 1, stripe ? C.cream : O);
      }
      p.rim(O, OD, 1, 0, 2);
      p.rim(C.cream, C.creamShade, 1, 0, 2);
      for (let i = 1; i < 23; i += 1) { // a lit left edge
        const hw = Math.max(2, Math.round(10 - i * 0.36));
        if (p.is(-hw, -10 - i, O)) p.set(-hw, -10 - i, '#ffa66e');
      }
      face(-5, 1, -19, 4, -13);
    } else {
      // a "brick" (a bad shot, in basketball slang): red, or the golden king brick
      const king = kind === 'king';
      const base = king ? C.gold : '#c8553d';
      const dark = king ? C.goldDeep : '#9c3a2e';
      const top = king ? C.goldLight : '#e88466';
      const hole = king ? '#b07a26' : '#7a2c26';
      p.rect(-12, -22, 24, 17, base);
      p.rect(-12, -22, 24, 3, top); // the top face of the brick, catching the light
      for (const hx of [-7, -1, 5]) p.rect(hx, -21, 3, 1, hole); // its three holes
      p.rim(base, dark, 1, 0, 2);
      p.rim(base, dark, 0, 1, 1);
      for (const [cx, cy] of [[-12, -22], [11, -22], [-12, -6], [11, -6]]) p.put(cx + p.ox, cy + p.oy, 0); // round the corners
      for (const [sx, sy] of [[-9, -9], [7, -16], [-10, -15], [4, -8]]) p.set(sx, sy, dark); // fired-clay speckles
      p.rect(-17, -14, 4, 4, base); // little fists, held up for a fight
      p.rect(13, -14, 4, 4, base);
      p.set(-14, -14, top);
      p.set(16, -14, dark);
      face(-8, 3, -17, 5, -10);
      if (king) p.art(-4, -29, CROWN_S, { y: C.gold, o: C.cream, r: C.rose, d: C.goldDeep });
    }
    p.outline(INK);
    feet.outline(INK);
    p.onto(feet);
    return { cv: feet.canvas(), ox: 22, oy: 42 };
  });
}

/** kind: 'brick' | 'cone' | 'king'. Sprites face left; `flip` turns them to face right. */
export function drawEnemy(c, x, y, kind, o = {}) {
  const { frame = 0, ko = false, flip = false, alpha = 1 } = o;
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * alpha;
  blit(c, enemySprite(kind, frame ? 1 : 0, !!ko), x, y, flip);
  c.globalAlpha = a0;
}

/** The comic-book star where a hit lands. */
export function drawPow(c, x, y, big) {
  const r = big ? 13 : 9;
  blit(c, cached(`pow${r}`, () => sprite(36, 36, 18, 18, (p) => {
    for (let y2 = -r; y2 <= r; y2++) {
      for (let x2 = -r; x2 <= r; x2++) {
        const a = Math.atan2(y2, x2);
        const spike = r * (0.55 + 0.45 * Math.abs(Math.cos(a * 4)));
        if (Math.hypot(x2, y2) <= spike) p.set(x2, y2, Math.hypot(x2, y2) < spike * 0.5 ? C.white : C.gold);
      }
    }
  })), x, y);
}

// ---- chibi LeBron --------------------------------------------------------------------------------------

const EYE = ['..#####..', '.#######.', '#########', '#ww######', '#www#####', '#ww######', '#########', '####bb###', '###bbbbw#', '##bbbbbb#', '.#bbbbb#.', '..#####..'];
const EYE_HYPE = ['..#####..', '.###w###.', '###www###', '##wwwww##', '###www###', '####w####', '#########', '####bb###', '###bbbbw#', '##bbbbbb#', '.#bbbbb#.', '..#####..'];
const EYE_HAPPY = ['..#####..', '.##...##.', '##.....##', '#.......#'];
const EYE_SAD = ['##.....', '.###...', '...###.', '.###...', '##.....'];
const MOUTH_CALM = ['#..##..#', '.##..##.'];
const MOUTH_OPEN = ['##########', '#rrrrrrrr#', '.#rrrrrr#.', '.#rrttrr#.', '..#tttt#..', '...####...'];
const MOUTH_SAD = ['.####.', '#....#'];
const SHOE = ['..wwwww.....', '.wwwwwwww...', 'wwwwwwwwwww.', 'wwwwwwwwwwww', 'pppppppppppp'];
const DROP = ['..b..', '.bbb.', 'bbbbb', 'bwbbb', 'bbbbb', '.bbb.'];
const DIGITS = { 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '###', '..#', '###'] };
const EYE_PAL = { '#': '#2a1832', w: C.white, b: '#8f5836' };
const MOUTH_PAL = { '#': INK, r: '#7c2f43', t: C.rose };

const BW = 136;
const BH = 160;
const body = typeof document === 'undefined' ? null : new Pix(BW, BH, 68, 146);
const part = typeof document === 'undefined' ? null : new Pix(BW, BH, 68, 146);

/** Draw one body part into a scratch buffer, outline it, and lay it over the rest. dy shifts it. */
function layer(fn, dy = 0) {
  part.clear();
  part.oy = 146 + dy;
  fn(part);
  part.oy = 146;
  part.outline(INK);
  part.onto(body);
}

/** hand: 'fist' | 'finger' (pointing on along the forearm) | 'palm' (open, fingers up) | 'none'. */
function arm(p, sh, el, hd, sleeve, hand = 'fist') {
  p.cap(sh[0], sh[1], el[0], el[1], 3.4, C.skin);
  p.cap(el[0], el[1], hd[0], hd[1], 3.4, C.skin);
  const a = mix(el, hd, sleeve ? 0.1 : 0.55);
  const b = mix(el, hd, sleeve ? 0.72 : 0.82);
  p.cap(a[0], a[1], b[0], b[1], 3.4, sleeve ? C.cream : C.gold); // arm sleeve, or a gold wristband
  if (hand === 'palm') { // an open hand held up: three fingers and a thumb, split by ink
    const hx = Math.round(hd[0]);
    const hy = Math.round(hd[1]);
    p.ell(hx + 0.5, hy + 0.5, 4.5, 4.2, C.skin);
    p.rect(hx - 3, hy - 8, 2, 5, C.skin);
    p.rect(hx, hy - 9, 2, 6, C.skin);
    p.rect(hx + 3, hy - 8, 2, 5, C.skin);
    p.rect(hx - 6, hy - 3, 2, 3, C.skin);
  } else if (hand !== 'none') {
    p.ell(hd[0], hd[1], 4.7, 4.7, C.skin);
  }
  if (hand === 'finger') { // the index finger carries on the line of the forearm
    const len = Math.hypot(hd[0] - el[0], hd[1] - el[1]) || 1;
    const ux = (hd[0] - el[0]) / len;
    const uy = (hd[1] - el[1]) / len;
    p.cap(hd[0] + ux * 3, hd[1] + uy * 3, hd[0] + ux * 8.5, hd[1] + uy * 8.5, 1.3, C.skin);
  }
  p.rim(C.skin, C.skinShade, 0, 1, 1);
  p.rim(C.cream, C.creamShade, 0, 1, 1);
}

/** Just the two hands, for poses where they come round in front of the head. */
function fists(p, a, b) {
  for (const h of [a, b]) p.ell(h[0], h[1], 4.7, 4.7, C.skin);
  p.rim(C.skin, C.skinShade, 0, 1, 1);
  p.rim(C.skin, C.skinShade, 1, 0, 1);
}

// hair and beard sit a step above the ink so the outline still reads around them
const HAIR = '#432a40';
const HAIR_HI = '#654461';
const HAIR_LO = '#301c30';

function head(p, mood, blink, shades, glint) {
  const SK = C.skin;
  p.ell(-27.5, -67.5, 5, 5, SK); // ears
  p.ell(27.5, -67.5, 5, 5, SK);
  p.ell(0, -70.5, 28, 26.5, SK);
  p.rim(SK, C.skinShade, 1, 0, 2);
  p.rect(-31, -69, 2, 4, C.skinShade);
  p.rect(29, -69, 2, 4, C.skinShade);
  const face = (x, y) => ((x + 0.5) / 25.5) ** 2 + ((y + 0.5 + 76) / 25) ** 2 <= 1;
  for (let y = -97; y <= -44; y++) {
    for (let x = -28; x < 28; x++) {
      const dx = (x + 0.5) / 28;
      const dy = (y + 0.5 + 70.5) / 26.5;
      if (dx * dx + dy * dy > 1) continue;
      const top = -89 + Math.round(dx * dx * 3); // the headband dips toward the ears
      if (y < top - 1) p.set(x, y, y < -93 && x < -5 && x > -15 ? HAIR_HI : HAIR); // hair, with a sheen
      else if (y === top - 1 || y === top + 6) p.set(x, y, INK);
      else if (y < top + 6) p.set(x, y, x > 14 ? C.creamShade : C.cream);
      else if (!face(x, y)) p.set(x, y, HAIR); // sideburns running down into the beard
      else if (y === top + 7) p.set(x, y, C.skinShade); // the band's shadow on the forehead
    }
  }
  // the beard: a darker underside and a soft lit edge where it meets the left cheek
  p.rim(HAIR, HAIR_LO, 1, 0, 2);
  p.rim(HAIR, HAIR_LO, 0, 1, 2);
  for (let y = -70; y <= -50; y++) {
    for (let x = -24; x < 0; x++) {
      if (p.is(x, y, HAIR) && (p.is(x + 1, y, SK) || p.is(x, y - 1, SK))) p.set(x, y, HAIR_HI);
    }
  }
  p.rect(-1, -87, 3, 3, C.gold); // a gold stud on the band
  p.rect(-19, -62, 5, 2, '#e07a86'); // blush
  p.rect(14, -62, 5, 2, '#e07a86');

  const sad = mood === 'sad';
  const lift = mood === 'happy' || mood === 'hype' ? -1 : 0;
  if (sad) { // worried brows
    p.rect(-15, -78, 4, 2, C.hair);
    p.rect(-11, -80, 4, 2, C.hair);
    p.rect(11, -78, 4, 2, C.hair);
    p.rect(7, -80, 4, 2, C.hair);
  } else {
    p.rect(-15, -79 + lift, 8, 2, C.hair);
    p.rect(7, -79 + lift, 8, 2, C.hair);
  }

  if (shades && !sad) {
    for (const lx of [-16, 3]) {
      p.rect(lx, -75, 13, 9, '#1b1030');
      p.rect(lx, -70, 13, 4, '#6a3aa8'); // the lower half catches the neon
      p.rect(lx + 2, -73, 4, 1, C.white);
      p.rect(lx + 2, -72, 2, 1, C.white);
      for (const [cx, cy] of [[0, 0], [12, 0], [0, 8], [12, 8]]) p.set(lx + cx, -75 + cy, SK);
    }
    p.rect(-3, -72, 6, 2, '#1b1030');
    p.rect(-27, -72, 11, 1, '#1b1030');
    p.rect(16, -72, 11, 1, '#1b1030');
    if (glint) {
      p.rect(12, -78, 5, 1, C.white);
      p.rect(14, -80, 1, 5, C.white);
    }
  } else if (mood === 'happy') {
    p.art(-15, -71, EYE_HAPPY, EYE_PAL);
    p.art(6, -71, EYE_HAPPY, EYE_PAL);
  } else if (sad) {
    p.art(-14, -72, EYE_SAD, EYE_PAL);
    p.art(7, -72, EYE_SAD, EYE_PAL, true);
  } else if (blink) {
    p.rect(-15, -68, 9, 2, '#2a1832');
    p.rect(6, -68, 9, 2, '#2a1832');
  } else {
    const eye = mood === 'hype' ? EYE_HYPE : EYE;
    p.art(-15, -75, eye, EYE_PAL);
    p.art(6, -75, eye, EYE_PAL);
    p.rect(-17, -73, 2, 1, INK); // lashes
    p.rect(15, -73, 2, 1, INK);
  }

  if (mood === 'happy' || mood === 'hype') p.art(-5, -63, MOUTH_OPEN, MOUTH_PAL);
  else if (sad) p.art(-3, -60, MOUTH_SAD, MOUTH_PAL);
  else p.art(-4, -61, MOUTH_CALM, MOUTH_PAL);
  if (sad) p.art(21, -96, DROP, { b: '#bfe6f5', w: C.white });
}

/**
 * Chibi LeBron, feet at (x, y).
 * o.pose: 'idle' | 'tap' | 'hold' | 'chalk' | 'oops' | 'point' | 'dribble' | 'punch' | 'kick' | 'upper' | 'lift',
 *   with o.k its 0..1 progress; o.mood: 'calm' | 'happy' | 'sad' | 'hype';
 * o.push: 0..1, how far the dribbling hand is pushed down; o.shades: sunglasses; o.dir: -1 faces left.
 */
export function drawBron(c, x, y, o = {}) {
  x = Math.round(x);
  y = Math.round(y);
  const { pose = 'idle', k = 0, mood = 'calm', blink = false, bounce = 0, push = 0, shades = false, dir = 1 } = o;
  const flip = dir < 0;
  body.clear();

  const up = pose === 'chalk' ? clamp(Math.min(k / 0.18, (1 - k) / 0.22)) : 0;
  const hop = pose === 'chalk' ? Math.round(Math.sin(clamp(k / 0.5) * Math.PI) * 6) : 0;
  const bob = bounce > 0.55 ? 1 : 0; // the whole body pops up a pixel on the beat
  const nod = bounce > 0.8 ? -1 : 0; // and the head one more
  const hit = clamp(Math.min(k / 0.25, (1 - k) / 0.35)); // how far a strike is thrown

  // ---- where the elbows and hands are
  const shB = [-10, -41];
  const shF = [10, -41];
  let elB = [-19, -32];
  let hdB = [-15, -23];
  let elF = [24, -32];
  let hdF = [46, -42];
  let foot = null;
  if (pose === 'tap') {
    const p = Math.sin(clamp(k) * Math.PI);
    elF = [24 + 3 * p, -32 - 2 * p];
    hdF = [46 + 6 * p, -42 - 5 * p];
  } else if (pose === 'hold') {
    elF = [31, -26];
    hdF = [58, -27];
  } else if (pose === 'oops') {
    elF = [23, -29];
    hdF = [33, -22];
    elB = [-20, -30];
    hdB = [-23, -21];
  } else if (pose === 'chalk') {
    elB = mix(elB, [-26, -56], up);
    hdB = mix(hdB, [-37, -88], up);
    elF = mix(elF, [26, -56], up);
    hdF = mix(hdF, [37, -88], up);
  } else if (pose === 'point') { // the disco point: one arm to the sky, the other thrown back
    const p = clamp(Math.min(k / 0.15, (1 - k) / 0.3));
    elF = mix(elF, [27, -51], p);
    hdF = mix(hdF, [44, -75], p);
    elB = mix(elB, [-23, -31], p);
    hdB = mix(hdB, [-30, -21], p);
  } else if (pose === 'dribble') {
    elF = [28, -38 + push * 3];
    hdF = [48, -47 + push * 9];
  } else if (pose === 'punch') {
    elF = mix([22, -36], [30, -41], hit);
    hdF = mix([30, -44], [56, -42], hit);
    elB = [-20, -36];
    hdB = [-12, -44];
  } else if (pose === 'upper') {
    elF = mix([22, -34], [26, -46], hit);
    hdF = mix([32, -36], [34, -74], hit);
    elB = [-20, -34];
    hdB = [-14, -42];
  } else if (pose === 'kick') {
    foot = mix([12, -8], [36, -24], hit);
    elF = [22, -40];
    hdF = [30, -50];
    elB = [-22, -38];
    hdB = [-32, -46];
  } else if (pose === 'lift') { // holding something over his head
    elB = [-32, -62];
    hdB = [-18, -98];
    elF = [32, -62];
    hdF = [18, -98];
  }
  const armsBehind = pose === 'chalk' || pose === 'lift';
  const lift = pose === 'lift';

  layer((p) => arm(p, shB, elB, hdB, false, lift ? 'none' : 'fist'));
  if (armsBehind) layer((p) => arm(p, shF, elF, hdF, true, lift ? 'none' : 'fist'));

  layer((p) => { // legs, socks, shoes
    p.rect(-10, -16, 6, 11, C.skin);
    p.rect(-10, -9, 6, 4, C.cream);
    p.art(-13, -5, SHOE, { w: C.cream, p: C.purple });
    if (foot) { // the kicking leg, with its sock and shoe
      const sock = mix([7, -17], foot, 0.62);
      p.cap(7, -17, foot[0], foot[1], 3.2, C.skin);
      p.cap(sock[0], sock[1], foot[0], foot[1], 3.2, C.cream);
      p.ell(foot[0] + 3, foot[1], 6.5, 3.6, C.cream);
      p.rect(Math.round(foot[0]) - 3, Math.round(foot[1]) + 2, 12, 1, C.purple);
    } else {
      p.rect(4, -16, 6, 11, C.skin);
      p.rect(4, -9, 6, 4, C.cream);
      p.art(1, -5, SHOE, { w: C.cream, p: C.purple });
    }
    p.rim(C.cream, C.creamShade, 1, 0, 1);
  });
  layer((p) => { // shorts
    p.rect(-13, -27, 26, 9, C.purple);
    p.rect(-13, -18, 12, 3, C.purple);
    p.rect(1, -18, 12, 3, C.purple);
    p.rim(C.purple, C.purpleDeep, 0, 1, 1);
    p.rim(C.purple, C.purpleDeep, 1, 0, 2);
    p.rect(-12, -26, 2, 10, C.gold);
    p.rect(9, -26, 2, 10, C.gold);
  });
  layer((p) => { // jersey
    p.rect(-12, -46, 24, 21, C.gold);
    p.rect(-10, -48, 20, 2, C.gold);
    p.rim(C.gold, C.goldDeep, 1, 0, 2);
    p.rim(C.gold, C.goldDeep, 0, 1, 1);
    p.rect(-12, -44, 1, 12, C.purple);
    p.rect(11, -44, 1, 12, C.purple);
    // the number is typed backwards when he faces left, so that the mirrored sprite still reads 23
    [...(flip ? '32' : '23')].forEach((ch, i) => {
      DIGITS[ch].forEach((row, r) => {
        for (let b = 0; b < 3; b++) if (row[flip ? 2 - b : b] === '#') p.rect(-7 + i * 8 + b * 2, -42 + r * 2, 2, 2, C.purple);
      });
    });
  });
  layer((p) => head(p, mood, blink, shades, bounce > 0.5), nod + (pose === 'oops' ? 1 : 0));
  if (lift) layer((p) => fists(p, hdB, hdF));
  layer((p) => crownShape(p, 2, -100), nod + (bounce > 0.3 ? -1 : 0));
  if (!armsBehind) layer((p) => arm(p, shF, elF, hdF, true, pose === 'hold' ? 'palm' : pose === 'point' ? 'finger' : 'fist'));

  c.fillStyle = 'rgba(30,14,48,.35)';
  c.fillRect(x - 23 + hop, y, 46 - hop * 2, 2);
  c.fillRect(x - 18 + hop, y + 2, 36 - hop * 2, 1);
  blit(c, { cv: body.canvas(), ox: 68, oy: 146 }, x, y - hop - bob, flip);
}
