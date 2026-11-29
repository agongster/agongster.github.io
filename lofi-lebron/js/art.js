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
    id: 'dusk', name: 'sunset rooftop',
    sky: ['#272048', '#4b3a7c', '#9d5d9b', '#ea9288', '#ffd9a6'], sun: '#fff1cf', glow: '#ffe2b4', stripes: false,
    far: '#8a5f9a', farWin: '#c9a3b6', near: '#54396f', nearWin: '#ffde96', rail: '#3a2957',
    court: ['#d98d87', '#b6718d', '#7c5088'], line: '#f0c3b6', floor: 'court', cloud: '#ffd6e0',
  },
  neon: { // disco fever, on every track
    id: 'neon', name: 'disco night',
    sky: ['#0d0828', '#22104f', '#5a1a86', '#c2248f', '#ff6fae'], sun: '#ffd3ec', glow: '#ff8fc8', stripes: true,
    far: '#3b1d6e', farWin: '#78ebe1', near: '#1c0f3f', nearWin: '#ff78c8', rail: '#120a2c',
    court: ['#5a2a86', '#3a1c66', '#22123f'], line: '#8cf0e6', floor: 'court', cloud: '#c878ff',
  },
  gold: { // disco funk: a warm gym-floor evening
    id: 'gold', name: 'golden hour gym',
    sky: ['#2b1638', '#6b2a52', '#c4533f', '#f09a3e', '#ffd98a'], sun: '#fff3c4', glow: '#ffe09a', stripes: false,
    far: '#9a5560', farWin: '#ffd08a', near: '#532a44', nearWin: '#ffe9a8', rail: '#2e1630',
    court: ['#d08a4a', '#b0633c', '#7a3c40'], line: '#ffe9c0', floor: 'wood', cloud: '#ffc9a0',
  },
  wave: { // synthwave: magenta sunset over a grid
    id: 'wave', name: 'neon grid',
    sky: ['#120b33', '#3b1466', '#8f1f7e', '#ff4f8b', '#ffb35c'], sun: '#ffd35c', glow: '#ff8f7a', stripes: true,
    far: '#2a1458', farWin: '#ff5fa8', near: '#160b36', nearWin: '#5ce1ff', rail: '#0c0622',
    court: ['#2a1050', '#1c0a3a', '#10062a'], line: '#ff5fd2', floor: 'grid', cloud: '#ff7ab0',
  },
  arcade: { // chiptune: a cold clear night
    id: 'arcade', name: 'moonlit night',
    sky: ['#060a1e', '#0c1838', '#16305c', '#1f4a78', '#2c6a8c'], sun: '#e8f4ff', glow: '#9fd0ff', stripes: false,
    far: '#16224a', farWin: '#7cf0a0', near: '#0c1430', nearWin: '#ffe066', rail: '#060a1c',
    court: ['#1c3a5c', '#152c4a', '#0e1e36'], line: '#7cf0a0', floor: 'court', cloud: '#7fb0e0', craters: true, stars: 0.5,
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

/**
 * Add a map (a place to play). A map is a plain object:
 *   id, name            — id is what a track puts in `theme`
 *   sky: [5 colours]    — top of the screen down to the horizon; drawn as dithered bands
 *   sun, glow, stripes  — sun/moon colour (null for none), the colour of its halo, synthwave stripes
 *   sunAt: [x, y], sunR — where it is and how big (default [300, 158] and 35)
 *   skyline: false      — leave out the two rows of buildings (far/farWin/near/nearWin are their colours)
 *   rail: colour | null — the rooftop railing along the horizon
 *   court: [3 colours]  — the floor, horizon to bottom of screen; line = colour of the painted lines
 *   floor: 'court' | 'wood' | 'grid' | 'plain' (plain = no painted lines)
 *   cloud: colour | null, stars: 0..1 extra star brightness, lights: false to drop the string lights
 *   drift: { kind: 'petal' | 'snow' | 'rain' | 'none', colors: [a, b] } — what blows across the screen
 *   back(x, tools)  — optional: paint your own scenery after the sky and sun, behind the skyline
 *   front(x, tools) — optional: paint over the finished floor, before the hoop's stand goes on top
 * `x` is the 480x270 canvas context. `tools` has W, H, HORIZON (187: where sky meets floor), FLOOR (246),
 * rng(seed) and the whole-pixel helpers rect, ell, line and dither. Keep everything on whole pixels.
 */
export function registerMap(def) {
  THEMES[def.id] = def;
  backdrops.delete(def.id);
}

export const themeOf = (name) => THEMES[name] ?? THEMES.dusk;

function mapTools(x) {
  return {
    W, H, HORIZON, FLOOR, rng,
    rect(px, py, w, h, color) {
      x.fillStyle = color;
      x.fillRect(Math.round(px), Math.round(py), Math.round(w), Math.round(h));
    },
    /** Filled ellipse, exact to the pixel. */
    ell(cx, cy, rx, ry, color) {
      x.fillStyle = color;
      for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) {
        const dy = (py + 0.5 - cy) / ry;
        if (dy * dy > 1) continue;
        const half = rx * Math.sqrt(1 - dy * dy);
        const a = Math.round(cx - half);
        const b = Math.round(cx + half);
        if (b > a) x.fillRect(a, py, b - a, 1);
      }
    },
    /** A one-pixel line. */
    line(x0, y0, x1, y1, color) {
      x.fillStyle = color;
      x0 = Math.round(x0);
      y0 = Math.round(y0);
      x1 = Math.round(x1);
      y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0);
      const dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      for (let err = dx + dy; ; ) {
        x.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    },
    /** `color` dithered over a rectangle with an ordered pattern; density 0..1. */
    dither(px, py, w, h, color, density = 0.5) {
      x.fillStyle = color;
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) if ((BAYER[((py + j) & 3) * 4 + ((px + i) & 3)] + 0.5) / 16 < density) x.fillRect(px + i, py + j, 1, 1);
      }
    },
  };
}

/** One backdrop per map: dithered sky and floor, then hard-edged detail on top. */
export function backdrop(name) {
  if (backdrops.has(name)) return backdrops.get(name);
  const th = { sunAt: [300, 158], sunR: 35, ...themeOf(name) };
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d');
  const tools = mapTools(x);
  const img = x.createImageData(W, H);
  const d = new Uint32Array(img.data.buffer);
  const sky = ramp(th.sky, 11);
  const court = ramp(th.court, 6);
  const glow = th.sun && th.glow ? K(th.glow) : 0;
  const [SX, SY] = th.sunAt;
  const SR = th.sunR;
  for (let y = 0; y < H; y++) {
    for (let px = 0; px < W; px++) {
      const b = (BAYER[(y & 3) * 4 + (px & 3)] + 0.5) / 16;
      if (y < HORIZON) {
        // pick one of the ramp's flat colours, dithering between neighbours
        d[y * W + px] = sky[clamp(Math.floor((y / HORIZON) * (sky.length - 1) + b), 0, sky.length - 1)];
        const dist = Math.hypot(px - SX, y - SY);
        if (glow && dist < SR * 2 && b < (1 - (dist - SR) / SR) * 0.75) d[y * W + px] = glow; // dithered halo round the sun
      } else {
        d[y * W + px] = court[clamp(Math.floor(((y - HORIZON) / (H - HORIZON)) * (court.length - 1) + b), 0, court.length - 1)];
      }
    }
  }
  x.putImageData(img, 0, 0);

  const r = rng(23);
  if (th.sun) {
    // the sun (a moon on cold nights), row by row; some maps give it stripes
    x.fillStyle = th.sun;
    for (let yy = -SR; yy < SR && SY + yy < HORIZON - 1; yy++) { // it sets behind the railing, never on the court
      if (th.stripes && yy > -3 && (yy + 3) % 8 >= 5) continue;
      const half = Math.round(Math.sqrt(SR * SR - (yy + 0.5) * (yy + 0.5)));
      x.fillRect(SX - half, SY + yy, half * 2, 1);
    }
    if (th.craters) {
      x.fillStyle = '#b9d2ea';
      for (const [cx, cy, s] of [[-15, -24, 5], [4, -30, 4], [10, -19, 6], [-4, -15, 3], [-24, -12, 3]]) x.fillRect(SX + cx, SY + cy, s, s - 1);
    }
  }
  th.back?.(x, tools);
  if (th.skyline !== false) {
    skyline(x, r, th.far, th.farWin, 23, 60);
    skyline(x, r, th.near, th.nearWin, 12, 40);
  }

  if (th.rail) { // rooftop railing
    x.fillStyle = th.rail;
    x.fillRect(0, 172, W, 2);
    x.fillRect(0, 179, W, 1);
    for (let px = 15; px < W; px += 42) x.fillRect(px, 173, 2, HORIZON - 173);
    x.fillRect(0, HORIZON - 1, W, 1);
  }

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
  } else if (th.floor !== 'plain') {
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
  if (th.grit !== false) {
    for (let i = 0; i < 260; i++) {
      x.fillStyle = r() < 0.5 ? 'rgba(255,240,220,.08)' : 'rgba(30,14,48,.1)';
      x.fillRect(Math.floor(r() * W), HORIZON + 1 + Math.floor(r() * (H - HORIZON - 1)), 1, 1);
    }
  }
  th.front?.(x, tools);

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
    const a = (0.25 + 0.75 * tw) * (1 - s.y / 130) + fever * 0.5 + (themeOf(theme).stars ?? 0);
    if (a < 0.45) continue; // stars are on or off, never faint
    c.fillRect(s.x, s.y, 1, 1);
    if (s.big && tw > 0.5) {
      c.fillRect(s.x - 1, s.y, 3, 1);
      c.fillRect(s.x, s.y - 1, 1, 3);
    }
  }
  const cloud = themeOf(fever > 0.5 ? 'neon' : theme).cloud;
  if (!cloud) return;
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * 0.5;
  for (const cl of CLOUDS) blit(c, cloudSprite(cl.kind, cloud), ((cl.x + t * cl.v) % (W + 100)) - 50, cl.y);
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

/** Whatever the map has blowing across it: petals by default, or snow, rain, or nothing. */
export function drawPetals(c, t, theme = 'dusk') {
  const dr = themeOf(theme).drift ?? { kind: 'petal', colors: [C.pink, C.rose] };
  if (dr.kind === 'none') return;
  const span = W + 20;
  const [ca, cb] = dr.colors ?? [C.white, '#cfe6ff'];
  for (const p of PETALS) {
    if (dr.kind === 'rain') { // fast slanted streaks, three of them per petal
      c.fillStyle = p.big ? ca : cb;
      for (let k = 0; k < 3; k++) {
        const y = Math.round(((p.y + k * 97 + t * p.v * 22) % (H + 20)) - 10);
        const x = Math.round(((((p.x + k * 163 - t * p.v * 7) % span) + span) % span) - 10);
        c.fillRect(x, y, 1, 3);
        c.fillRect(x - 1, y + 3, 1, 2);
      }
      continue;
    }
    const y = Math.round(((p.y + t * p.v) % (H + 20)) - 10);
    const x = Math.round(((((p.x - t * p.drift + Math.sin(t * p.w + p.p) * 9) % span) + span) % span) - 10);
    const flip = Math.sin(t * p.w * 2 + p.p) > 0; // flutter between two tiny frames
    c.fillStyle = flip ? ca : cb;
    if (dr.kind === 'snow') c.fillRect(x, y, p.big ? 2 : 1, p.big ? 2 : 1);
    else if (flip) c.fillRect(x, y, p.big ? 3 : 2, 1);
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

/** How tall each enemy stands, feet to the top of its head (the dribbling hand meets it there). */
export const ENEMY_TOP = { brick: 27, cone: 37, king: 36 };

const BRICK_PAL = { base: '#c8553d', dark: '#9c3a2e', top: '#e88466', hole: '#7a2c26' };
const KING_PAL = { base: C.gold, dark: C.goldDeep, top: C.goldLight, hole: '#b07a26' };
// little boxing gloves, [x, y below the top of the head]: walking, fists up to pounce, flung up when hit
const GLOVES = { walk: [[-17, 14], [16, 12]], ready: [[-19, 8], [17, 4]], hurt: [[-17, 1], [18, -1]] };
const CONE_HANDS = { walk: [[-13, -15], [12, -17]], ready: [[-14, -23], [13, -25]], hurt: [[-13, -27], [13, -28]], ko: [[-13, -9], [12, -9]] };

/** pose: 'walk' (frame 0/1 waddles) | 'ready' (about to pounce) | 'hurt' (the instant it is hit) | 'ko'. */
function enemyArt(kind, frame, pose) {
  // feet, cape, body and gloves are separate layers so an ink line always parts them
  const mk = () => new Pix(48, 54, 24, 48);
  const back = mk();
  const feet = mk();
  const p = mk();
  const hands = mk();
  const ko = pose === 'ko';
  const hurt = pose === 'hurt';
  const ready = pose === 'ready';
  const foot = '#5a2d3a';
  const footHi = '#7a4552';
  for (const [fx, up] of [[-9, frame], [3, 1 - frame]]) { // a two-frame waddle
    const u = pose === 'walk' ? up : 0;
    feet.rect(fx, -5 - u, 6, 4, foot);
    feet.rect(fx, -5 - u, 5, 1, footHi);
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
    if (hurt) { // squeezed shut, > <, and a wobbly mouth
      for (let i = 0; i < 3; i++) {
        for (const yy of [ey + i, ey + 4 - i]) {
          p.set(lx + i, yy, INK);
          p.set(rx + w - 1 - i, yy, INK);
        }
      }
      p.rect(-4, my, 2, 1, INK);
      p.rect(-2, my - 1, 2, 1, INK);
      p.rect(0, my, 2, 1, INK);
      p.rect(2, my - 1, 2, 1, INK);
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
    if (ready) { // angrier still, and shouting
      p.set(lx - 2, ey - 3, INK);
      p.set(rx + w + 1, ey - 3, INK);
      p.rect(-3, my - 1, 6, 3, INK);
      p.rect(-2, my, 4, 1, C.rose);
    } else {
      p.rect(-3, my, 6, 1, INK); // a scowl
      p.set(-4, my + 1, INK);
      p.set(3, my + 1, INK);
    }
  };

  if (kind === 'cone') { // a practice cone: has to be caught and held
    const O = C.ball;
    const OD = C.ballShade;
    const n = hurt ? 22 : 27; // squashed flat for a moment when it is hit
    p.rect(-12, -9, 24, 3, OD); // the square foot of the cone
    p.rect(-12, -9, 24, 1, '#e0744a');
    for (let i = 0; i < n; i++) {
      const v = i / n;
      const hw = Math.max(2, Math.round(10.5 - v * 9));
      const stripe = v >= 0.6 && v < 0.76;
      p.rect(-hw, -10 - i, hw * 2, 1, stripe ? C.cream : O);
    }
    p.rim(O, OD, 1, 0, 2);
    p.rim(C.cream, C.creamShade, 1, 0, 2);
    for (let i = 1; i < n - 1; i++) { // a lit left edge
      const hw = Math.max(2, Math.round(10.5 - (i / n) * 9));
      if (p.is(-hw, -10 - i, O)) p.set(-hw, -10 - i, '#ffa66e');
    }
    face(-5, 1, -10 - Math.round(n * 0.37), 4, -10 - Math.round(n * 0.13));
    for (const [hx, hy] of CONE_HANDS[pose]) hands.ell(hx, hy + (hurt ? 5 : 0), 2.4, 2.4, C.cream);
  } else {
    // a "brick" (a bad shot, in basketball slang): red, or the golden king brick in a little cape
    const king = kind === 'king';
    const pal = king ? KING_PAL : BRICK_PAL;
    const top = (king ? -28 : -26) + (hurt ? 3 : 0); // squashed for a moment when it is hit
    const hw = hurt ? 14 : 13;
    if (king) {
      for (let y = top + 3; y <= -7; y++) back.rect(hw - 3, y, 3 + Math.floor((y - top - 3) * 0.3), 1, C.rose);
      back.rim(C.rose, '#b8507a', 1, 0, 1);
    }
    p.rect(-hw, top, hw * 2, -5 - top, pal.base);
    p.rect(-hw, top, hw * 2, 3, pal.top); // the top face of the brick, catching the light
    for (const hx of [-7, -1, 5]) p.rect(hx, top + 1, 3, 1, pal.hole); // its three holes
    p.rim(pal.base, pal.dark, 1, 0, 2);
    p.rim(pal.base, pal.dark, 0, 1, 1);
    for (const [cx, cy] of [[-hw, top], [hw - 1, top], [-hw, -6], [hw - 1, -6]]) p.put(cx + p.ox, cy + p.oy, 0); // round the corners
    for (const [sx, sy] of [[-9, 14], [7, 7], [-10, 8], [4, 15]]) if (top + sy < -7) p.set(sx, top + sy, pal.dark); // fired-clay speckles
    face(-8, 3, top + 5, 5, top + 12);
    if (king) p.art(-4, top - 7, CROWN_S, { y: C.gold, o: C.cream, r: C.rose, d: C.goldDeep });
    const gl = ko ? [[-16, -9 - top], [16, -9 - top]] : GLOVES[pose];
    for (const [gx, gy] of gl) {
      hands.ell(gx, top + gy, 3, 2.8, C.cream);
      hands.set(gx - 1, top + gy - 1, C.white);
    }
  }
  hands.rim(C.cream, C.creamShade, 0, 1, 1);
  for (const L of [back, feet, p, hands]) L.outline(INK);
  const out = mk();
  for (const L of [back, feet, p, hands]) L.onto(out);
  return out;
}

/** rot turns it by quarter turns about its middle (16 px above its feet); flash paints it white for a hit. */
function enemySprite(kind, frame, pose, flash, rot) {
  if (pose !== 'walk') frame = 0;
  return cached(`enemy${kind}${frame}${pose}${+flash}${rot}`, () => {
    if (rot) { // quarter turns of pixel art are exact: every pixel lands on a pixel
      const base = enemySprite(kind, frame, pose, flash, 0);
      const cv = document.createElement('canvas');
      cv.width = 70;
      cv.height = 70;
      const x = cv.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.translate(35, 35);
      x.rotate((rot * Math.PI) / 2);
      x.drawImage(base.cv, -24, -32);
      return { cv, ox: 35, oy: 35 + 16 };
    }
    const out = enemyArt(kind, frame, pose);
    if (flash) {
      const ink = K(INK);
      const wh = K(C.white);
      for (let i = 0; i < out.d.length; i++) if (out.d[i] && out.d[i] !== ink) out.d[i] = wh;
    }
    return { cv: out.canvas(), ox: 24, oy: 48 };
  });
}

/**
 * kind: 'brick' | 'cone' | 'king'. Sprites face left; `flip` turns them to face right.
 * o.pose: 'walk' | 'ready' | 'hurt' | 'ko' (o.ko is the same as pose 'ko'); o.rot: quarter turns; o.flash: white.
 */
export function drawEnemy(c, x, y, kind, o = {}) {
  const { frame = 0, ko = false, flip = false, alpha = 1, pose = ko ? 'ko' : 'walk', rot = 0, flash = false } = o;
  if (alpha <= 0) return;
  const a0 = c.globalAlpha;
  c.globalAlpha = a0 * alpha;
  blit(c, enemySprite(kind, frame ? 1 : 0, pose, !!flash, ((Math.round(rot) % 4) + 4) % 4), x, y, flip);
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

// ---- brawl: strike zones, smears, impacts --------------------------------------------------------------

const TAU = Math.PI * 2;
const rad = (deg) => (deg * Math.PI) / 180;

/** A flat ring painted on the floor, rx wide and th pixels thick, with an ink rim either side. */
function floorEllipse(rx, color, th) {
  const ry = Math.max(3, Math.round(rx * 0.31));
  return cached(`fe${rx}${color}${th}`, () => sprite(2 * rx + 6, 2 * ry + 6, rx + 3, ry + 3, (p) => {
    for (let y = -ry - 1; y <= ry; y++) {
      for (let x = -rx - 1; x <= rx; x++) {
        const out = ((x + 0.5) / rx) ** 2 + ((y + 0.5) / ry) ** 2 <= 1;
        const inn = ((x + 0.5) / (rx - th - 0.5)) ** 2 + ((y + 0.5) / (ry - th * 0.6 - 0.4)) ** 2 < 1;
        if (out && !inn) p.set(x, y, color);
      }
    }
  }));
}

function floorDisc(rx, color) {
  const ry = Math.max(2, Math.round(rx * 0.31) - 1);
  return cached(`fd${rx}${color}`, () => sprite(2 * rx + 4, 2 * ry + 4, rx + 2, ry + 2, (p) => p.ell(0, 0, rx - 1.5, ry, color), null));
}

/**
 * Brawl's target: a ring on the floor where enemies get hit. o.glow (0..1) lights it as the next one
 * closes in; o.approach (1..0) is a second ring that shrinks onto it, touching it on the beat;
 * o.color tints both for the kind of enemy coming; o.flash whites it out the instant one lands.
 */
export function drawStrikeZone(c, x, y, o = {}) {
  const { glow = 0, approach = -1, color = C.cream, flash = false } = o;
  const a0 = c.globalAlpha;
  const g = flash ? 1 : clamp(glow);
  if (g > 0.05) { // the pane inside it brightens in steps
    c.globalAlpha = a0 * (flash ? 0.65 : g > 0.66 ? 0.32 : g > 0.33 ? 0.2 : 0.1);
    blit(c, floorDisc(19, flash ? C.white : color), x, y);
  }
  c.globalAlpha = a0 * (g > 0.05 ? 1 : 0.6);
  blit(c, floorEllipse(19, flash ? C.white : color, 2), x, y);
  if (approach >= 0 && approach < 1) {
    c.globalAlpha = a0 * (approach > 0.6 ? 0.55 : 1);
    blit(c, floorEllipse(19 + Math.round(approach * 24), color, 1), x, y);
  }
  c.globalAlpha = a0;
}

/** A capsule that swells from r0 at a to r1 at b; the stretch nearest b is in `hi`. */
function taper(p, ax, ay, bx, by, r0, r1, col, hi) {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy || 1;
  const R = Math.max(r0, r1);
  for (let y = Math.floor(Math.min(ay, by) - R); y <= Math.ceil(Math.max(ay, by) + R); y++) {
    for (let x = Math.floor(Math.min(ax, bx) - R); x <= Math.ceil(Math.max(ax, bx) + R); x++) {
      const px = x + 0.5 - ax;
      const py = y + 0.5 - ay;
      const u = clamp((px * vx + py * vy) / len2);
      const dx = px - vx * u;
      const dy = py - vy * u;
      const r = lerp(r0, r1, u);
      if (dx * dx + dy * dy <= r * r) p.set(x, y, u > 0.72 ? hi : col);
    }
  }
}

/** An arc swept round (cx, cy) from angle a0 to a1: hairline where it starts, w pixels thick where it ends. */
function swoosh(p, cx, cy, rx, ry, a0, a1, w, col, hi, from = 0) {
  const span = a1 - a0;
  const R = (rx + ry) / 2;
  for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
    for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const rho = Math.hypot(dx, dy);
      if (rho > 1) continue;
      let d = (Math.atan2(dy, dx) - a0) * Math.sign(span);
      d = ((d % TAU) + TAU) % TAU;
      const u = d / Math.abs(span);
      if (u < from || u > 1) continue;
      if (rho >= 1 - (w * (0.12 + 0.88 * u)) / R) p.set(x, y, u > 0.8 ? hi : col);
    }
  }
}

/** The ring of air a chest pass blasts out, seen edge-on, in basketball orange. */
function blastRing(p, cx, cy, rx, ry) {
  for (let y = -ry - 1; y <= ry; y++) {
    for (let x = -rx - 1; x <= rx; x++) {
      const out = ((x + 0.5) / rx) ** 2 + ((y + 0.5) / ry) ** 2 <= 1;
      const inn = ((x + 0.5) / (rx - 1.8)) ** 2 + ((y + 0.5) / (ry - 2)) ** 2 < 1;
      if (out && !inn) p.set(cx + x, cy + y, x > 0 ? C.ball : '#ffb27a');
    }
  }
}

function smearSprite(move, frame, col, hi) {
  return cached(`smear${move}${frame}${col}${hi}`, () => sprite(140, 126, 64, 112, (p) => {
    const f = frame ? 0.5 : 1; // the second frame is a thinner, fading trail
    const from = frame ? 0.45 : 0;
    if (move === 'punch' || move === 'cross') {
      const ax = move === 'cross' ? 0 : 12;
      taper(p, ax + frame * 10, -37 + frame * 3, 31, -27, 0.3, 3.6 * f + 0.4, col, hi);
      p.rect(4 + frame * 9, -45, 15, 1, col); // speed lines alongside
      p.rect(9 + frame * 9, -19, 13, 1, col);
    } else if (move === 'kick') {
      swoosh(p, 10, -22, 26, 22, rad(100), rad(6), 8 * f, col, hi, from);
    } else if (move === 'upper') {
      swoosh(p, 21, -49, 12, 27, rad(62), rad(-74), 7 * f, col, hi, from);
    } else if (move === 'rise') {
      swoosh(p, 18, -56, 14, 34, rad(62), rad(-84), 9 * f, col, hi, from);
    } else if (move === 'spin') { // the front half of a spin, ending at the fist
      swoosh(p, 0, -30, 39, 10, Math.PI, 0, 7 * f, col, hi);
    } else if (move === 'spinB') { // and the half that passes behind him
      swoosh(p, 0, -30, 39, 10, 0, -Math.PI, 2.6 * f, col, col);
    } else if (move === 'pass') {
      blastRing(p, 44 + frame * 9, -32, 4 + frame * 2, 11 + frame * 4);
      for (const [ly, lx, lw] of [[-44, 12, 22], [-21, 16, 18], [-33, 4, 10]]) p.rect(lx + frame * 10, ly, lw, 1, col);
    }
  }));
}

/**
 * The swoosh a move leaves, in LeBron's own coordinates: (x, y) is where his feet are stamped.
 * move: 'punch' | 'cross' | 'kick' | 'upper' | 'rise' | 'spin' | 'spinB' (its far half) | 'pass';
 * frame 0 is the full smear, 1 the trail it leaves; flip mirrors it for when he faces left.
 */
export function drawSmear(c, x, y, move, frame, flip, color = C.cream, hi = C.white) {
  blit(c, smearSprite(move, frame ? 1 : 0, color, hi), x, y, flip);
}

function impactSprite(frame, big, col) {
  const r = big ? 15 : 11;
  return cached(`impact${frame}${+big}${col}`, () => sprite(56, 56, 28, 28, (p) => {
    if (frame >= 2) { // shards flying off, then sparks
      const rr = r + (frame - 2) * 6 + 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const x = Math.round(Math.cos(a) * rr);
        const y = Math.round(Math.sin(a) * rr * 0.8);
        if (frame === 2) {
          p.rect(x - 1, y, 3, 1, col);
          p.rect(x, y - 1, 1, 3, col);
        } else {
          p.set(x, y, col);
        }
      }
      return;
    }
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = Math.hypot(x, y);
        const spike = r * (0.42 + 0.58 * Math.abs(Math.cos(Math.atan2(y, x) * 4)) ** 2);
        if (d > spike) continue;
        if (frame === 1 && d < spike * 0.55) continue; // it bursts open
        p.set(x, y, frame === 0 && d < spike * 0.62 ? C.white : col);
      }
    }
  }, frame >= 3 ? null : INK));
}

/** Where a hit lands: frame 0 a white-hot star, 1 it bursts open, 2 shards, 3 sparks. */
export function drawImpact(c, x, y, frame, big = false, color = C.gold) {
  if (frame < 0 || frame > 3) return;
  blit(c, impactSprite(frame, !!big, color), x, y);
}

// ---- chibi LeBron --------------------------------------------------------------------------------------

const EYE = ['..#####..', '.#######.', '#########', '#ww######', '#www#####', '#ww######', '#########', '####bb###', '###bbbbw#', '##bbbbbb#', '.#bbbbb#.', '..#####..'];
const EYE_HYPE = ['..#####..', '.###w###.', '###www###', '##wwwww##', '###www###', '####w####', '#########', '####bb###', '###bbbbw#', '##bbbbbb#', '.#bbbbb#.', '..#####..'];
const EYE_HAPPY = ['..#####..', '.##...##.', '##.....##', '#.......#'];
const EYE_SAD = ['##.....', '.###...', '...###.', '.###...', '##.....'];
const MOUTH_CALM = ['#..##..#', '.##..##.'];
const MOUTH_OPEN = ['##########', '#rrrrrrrr#', '.#rrrrrr#.', '.#rrttrr#.', '..#tttt#..', '...####...'];
const MOUTH_SAD = ['.####.', '#....#'];
const MOUTH_SMIRK = ['.......#', '#.....#.', '.#####..'];
const SHOE = ['..wwwww.....', '.wwwwwwww...', 'wwwwwwwwwww.', 'wwwwwwwwwwww', 'pppppppppppp'];
const DROP = ['..b..', '.bbb.', 'bbbbb', 'bwbbb', 'bbbbb', '.bbb.'];
const DIGITS = { 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '###', '..#', '###'] };
const EYE_PAL = { '#': '#2a1832', w: C.white, b: '#8f5836' };
const MOUTH_PAL = { '#': INK, r: '#7c2f43', t: C.rose };

const BW = 136;
const BH = 160;
const body = typeof document === 'undefined' ? null : new Pix(BW, BH, 68, 146);
const part = typeof document === 'undefined' ? null : new Pix(BW, BH, 68, 146);

/** Draw one body part into a scratch buffer, outline it, and lay it over the rest. dy (and dx) shift it. */
function layer(fn, dy = 0, dx = 0) {
  part.clear();
  part.oy = 146 + dy;
  part.ox = 68 + dx;
  fn(part);
  part.oy = 146;
  part.ox = 68;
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
  const fierce = mood === 'fierce' || mood === 'kiai'; // brawl: game face on
  const lift = mood === 'happy' || mood === 'hype' ? -1 : 0;
  if (sad) { // worried brows
    p.rect(-15, -78, 4, 2, C.hair);
    p.rect(-11, -80, 4, 2, C.hair);
    p.rect(11, -78, 4, 2, C.hair);
    p.rect(7, -80, 4, 2, C.hair);
  } else if (fierce) { // knitted brows, low toward the nose
    p.rect(-16, -81, 3, 2, C.hair);
    p.rect(-13, -80, 3, 2, C.hair);
    p.rect(-10, -79, 3, 2, C.hair);
    p.rect(13, -81, 3, 2, C.hair);
    p.rect(10, -80, 3, 2, C.hair);
    p.rect(7, -79, 3, 2, C.hair);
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
    if (fierce) { // lids down a little: focused
      p.rect(-15, -75, 9, 2, SK);
      p.rect(6, -75, 9, 2, SK);
      p.rect(-16, -73, 11, 1, '#2a1832');
      p.rect(5, -73, 11, 1, '#2a1832');
    }
  }

  if (mood === 'happy' || mood === 'hype' || mood === 'kiai') p.art(-5, -63, MOUTH_OPEN, MOUTH_PAL);
  else if (sad) p.art(-3, -60, MOUTH_SAD, MOUTH_PAL);
  else if (fierce) p.art(-4, -62, MOUTH_SMIRK, MOUTH_PAL);
  else p.art(-4, -61, MOUTH_CALM, MOUTH_PAL);
  if (sad) p.art(21, -96, DROP, { b: '#bfe6f5', w: C.white });
}

function shorts(p) {
  p.rect(-13, -27, 26, 9, C.purple);
  p.rect(-13, -18, 12, 3, C.purple);
  p.rect(1, -18, 12, 3, C.purple);
  p.rim(C.purple, C.purpleDeep, 0, 1, 1);
  p.rim(C.purple, C.purpleDeep, 1, 0, 2);
  p.rect(-12, -26, 2, 10, C.gold);
  p.rect(9, -26, 2, 10, C.gold);
}

function jersey(p, flip) {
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
}

/** The everyday poses (flow, echo, title, results). Returns how far the sprite is raised. */
function renderBase(o) {
  const { pose = 'idle', k = 0, mood = 'calm', blink = false, bounce = 0, push = 0, shades = false, dir = 1 } = o;
  const flip = dir < 0;

  const up = pose === 'chalk' ? clamp(Math.min(k / 0.18, (1 - k) / 0.22)) : 0;
  const hop = pose === 'chalk' ? Math.round(Math.sin(clamp(k / 0.5) * Math.PI) * 6) : 0;
  const bob = bounce > 0.55 ? 1 : 0; // the whole body pops up a pixel on the beat
  const nod = bounce > 0.8 ? -1 : 0; // and the head one more

  // ---- where the elbows and hands are
  const shB = [-10, -41];
  const shF = [10, -41];
  let elB = [-19, -32];
  let hdB = [-15, -23];
  let elF = [24, -32];
  let hdF = [46, -42];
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
  }
  const armsBehind = pose === 'chalk';

  layer((p) => arm(p, shB, elB, hdB, false, 'fist'));
  if (armsBehind) layer((p) => arm(p, shF, elF, hdF, true, 'fist'));

  layer((p) => { // legs, socks, shoes
    p.rect(-10, -16, 6, 11, C.skin);
    p.rect(-10, -9, 6, 4, C.cream);
    p.art(-13, -5, SHOE, { w: C.cream, p: C.purple });
    p.rect(4, -16, 6, 11, C.skin);
    p.rect(4, -9, 6, 4, C.cream);
    p.art(1, -5, SHOE, { w: C.cream, p: C.purple });
    p.rim(C.cream, C.creamShade, 1, 0, 1);
  });
  layer(shorts);
  layer((p) => jersey(p, flip));
  layer((p) => head(p, mood, blink, shades, bounce > 0.5), nod + (pose === 'oops' ? 1 : 0));
  layer((p) => crownShape(p, 2, -100), nod + (bounce > 0.3 ? -1 : 0));
  if (!armsBehind) layer((p) => arm(p, shF, elF, hdF, true, pose === 'hold' ? 'palm' : pose === 'point' ? 'finger' : 'fist'));
  return { lift: hop + bob, shadow: hop, flip };
}

// ---- brawl: the fighting rig ---------------------------------------------------------------------------
//
// A fight pose is a handful of numbers, so poses can be blended: sink lowers the upper body (bent knees),
// tl and lean push the torso and the head toward the target, lift raises him off the floor, footB/footF
// are where the feet are planted and kick is the front foot in the air. Elbows and hands are given for a
// standing body; the crouch and the lean carry them along. All of it faces right; dir -1 mirrors it.

const BRAWL_POSES = new Set(['guard', 'punch', 'cross', 'kick', 'upper', 'rise', 'pass', 'spin', 'handle', 'shoot', 'lift', 'bonk']);
const ease = (u) => u * u * (3 - 2 * u);

const GUARD = {
  sink: 2, lean: 0, tl: 0, lift: 0, footB: -13, footF: 10, kick: null,
  elB: [-21, -33], hdB: [-17, -47], elF: [21, -33], hdF: [20, -48], handB: 'fist', handF: 'fist',
};
const COIL = { ...GUARD, sink: 3, lean: -1, elF: [18, -33], hdF: [14, -45], hdB: [-15, -48] }; // wound up, just before a hit
const RIG = {
  punch: { sink: 3, lean: 2, tl: 1, footB: -16, footF: 13, elB: [-19, -34], hdB: [-13, -47], elF: [25, -35], hdF: [36, -28] },
  cross: { sink: 3, lean: 3, tl: 2, footB: -17, footF: 12, elB: [11, -36], hdB: [33, -29], elF: [19, -37], hdF: [13, -48] },
  kick: { sink: 0, lean: -2, tl: -1, lift: 1, footB: -8, footF: 6, kick: [34, -17], elB: [-24, -38], hdB: [-33, -31], elF: [20, -39], hdF: [18, -50] },
  upper: { sink: 5, lean: 1, tl: 1, footB: -14, footF: 11, elB: [-19, -34], hdB: [-13, -47], elF: [21, -31], hdF: [31, -28] },
  upperTop: { sink: 0, lean: 1, tl: 1, lift: 5, footB: -9, footF: 7, elB: [-22, -36], hdB: [-27, -29], elF: [27, -53], hdF: [30, -74] },
  rise: { sink: 6, lean: 1, tl: 1, footB: -14, footF: 11, elB: [-19, -34], hdB: [-13, -47], elF: [21, -30], hdF: [31, -27] },
  riseTop: { sink: 0, lean: 0, tl: 0, lift: 16, footB: -6, footF: 6, elB: [-24, -34], hdB: [-30, -26], elF: [24, -58], hdF: [26, -83] },
  pass: { sink: 3, lean: 3, tl: 2, footB: -17, footF: 14, elB: [10, -38], hdB: [32, -36], handB: 'palm', elF: [24, -38], hdF: [36, -37], handF: 'palm' },
  spin: { sink: 2, lean: 2, tl: 1, footB: 1, footF: 13, elB: [-16, -34], hdB: [-8, -44], elF: [26, -37], hdF: [40, -32] },
  bonk: { sink: 1, lean: -3, tl: -1, footB: -15, footF: 8, elB: [-22, -34], hdB: [-30, -27], elF: [22, -32], hdF: [30, -25] },
  handle: { sink: 3, lean: 1, tl: 1, footB: -14, footF: 11, elB: [-22, -36], hdB: [-29, -30], elF: [27, -41], hdF: [37, -50] },
  shoot: { sink: 0, lean: 0, tl: 0, footB: -5, footF: 5, elB: [-15, -60], hdB: [-7, -80], elF: [24, -62], hdF: [28, -86], handF: 'palm' },
  lift: { sink: 0, footB: -10, footF: 7, elB: [-32, -62], hdB: [-18, -98], elF: [32, -62], hdF: [18, -98], handB: 'none', handF: 'none' },
};
for (const key in RIG) RIG[key] = { ...GUARD, ...RIG[key] };

function mixRig(a, b, u) {
  const r = {};
  for (const key in a) {
    const p = a[key];
    const q = b[key];
    if (Array.isArray(p) && Array.isArray(q)) r[key] = mix(p, q, u);
    else if (typeof p === 'number') r[key] = lerp(p, q, u);
    else r[key] = u < 0.5 ? p : q;
  }
  if (b.kick && !a.kick) r.kick = u > 0.3 ? mix([a.footF + 4, -8], b.kick, clamp((u - 0.3) / 0.7)) : null;
  return r;
}

/** How far into a strike he is: thrown at once (k = 0 is the hit), held, then eased back to guard. */
export const strikeReach = (k) => (k < 0.3 ? 1 : 1 - ease(clamp((k - 0.3) / 0.7)));

function rigFor(pose, k, o) {
  const guard = mixRig(GUARD, COIL, clamp(o.load ?? 0));
  if (pose === 'guard') return guard;
  if (pose === 'handle') { // dribbling whatever he caught: the hand rides the top of the bounce
    const push = clamp(o.push ?? 0);
    return { ...RIG.handle, elF: [27, -41 + 6 * push], hdF: [37, -50 + 13 * push] };
  }
  if (pose === 'lift') return RIG.lift;
  if (pose === 'shoot') { // a jump shot: arms go up, he leaves the floor, follows through, lands
    const r = { ...RIG.shoot, lift: Math.round(Math.sin(Math.PI * clamp(k / 0.75)) * 10) };
    return mixRig(mixRig(guard, r, ease(clamp(k / 0.18))), guard, k > 0.75 ? ease((k - 0.75) / 0.25) : 0);
  }
  let hit = RIG[pose] ?? RIG.punch;
  if (pose === 'upper' || pose === 'rise') hit = mixRig(hit, RIG[`${pose}Top`], ease(clamp(k / 0.28)));
  return mixRig(guard, hit, strikeReach(k));
}

function stanceLegs(p, R, sink, tl) {
  const hy = -17 + sink;
  const leg = (hx, fx) => {
    p.cap(hx, hy, fx, -7, 3, C.skin);
    const s = mix([hx, hy], [fx, -7], 0.55);
    p.cap(s[0], s[1], fx, -7, 3, C.cream);
    p.art(Math.round(fx) - 6, -5, SHOE, { w: C.cream, p: C.purple });
  };
  leg(-6 + tl, R.footB);
  if (R.kick) { // the kicking leg, with its sock and shoe
    const f = R.kick;
    const hx = 6 + tl;
    const sock = mix([hx, hy], f, 0.62);
    p.cap(hx, hy, f[0], f[1], 3.2, C.skin);
    p.cap(sock[0], sock[1], f[0], f[1], 3.2, C.cream);
    p.ell(f[0] + 3, f[1], 6.5, 3.6, C.cream);
    p.rect(Math.round(f[0]) - 3, Math.round(f[1]) + 2, 12, 1, C.purple);
  } else {
    leg(6 + tl, R.footF);
  }
  p.rim(C.cream, C.creamShade, 1, 0, 1);
}

/** The fight poses. o.load (0..1) winds up the guard; o.push (0..1) is the dribbling hand. */
function renderBrawl(o) {
  const { pose = 'guard', k = 0, mood = 'fierce', blink = false, bounce = 0, shades = false, dir = 1 } = o;
  const flip = dir < 0;
  const R = rigFor(pose, clamp(k), o);
  const sink = Math.round(R.sink);
  const lean = Math.round(R.lean);
  const tl = Math.round(R.tl);
  const nod = bounce > 0.8 ? -1 : 0;
  const at = (pt) => [pt[0] + tl, pt[1] + sink];
  const shB = [-10 + tl, -41 + sink];
  const shF = [10 + tl, -41 + sink];
  const behind = pose === 'lift';

  layer((p) => arm(p, shB, at(R.elB), at(R.hdB), false, R.handB));
  if (behind) layer((p) => arm(p, shF, at(R.elF), at(R.hdF), true, 'none'));
  layer((p) => stanceLegs(p, R, sink, tl));
  layer(shorts, sink, tl);
  layer((p) => jersey(p, flip), sink, tl);
  layer((p) => head(p, mood, blink, shades, bounce > 0.5), sink + nod, lean);
  if (behind) layer((p) => fists(p, at(R.hdB), at(R.hdF)));
  layer((p) => crownShape(p, 2, -100), sink + nod + (bounce > 0.3 ? -1 : 0), lean);
  if (!behind) layer((p) => arm(p, shF, at(R.elF), at(R.hdF), true, R.handF));
  const lift = Math.round(R.lift);
  return { lift, shadow: Math.min(8, lift >> 1), flip };
}

let ghostCv = null;

/**
 * Chibi LeBron, feet at (x, y).
 * o.pose: 'idle' | 'tap' | 'hold' | 'chalk' | 'oops' | 'point' | 'dribble', or a fight pose:
 *   'guard' | 'punch' | 'cross' | 'kick' | 'upper' | 'rise' | 'pass' | 'spin' | 'handle' | 'shoot' | 'lift' | 'bonk',
 *   with o.k its 0..1 progress; o.mood: 'calm' | 'happy' | 'sad' | 'hype' | 'fierce' | 'kiai';
 * o.push: 0..1, how far the dribbling hand is pushed down; o.shades: sunglasses; o.dir: -1 faces left;
 * o.load: 0..1, how wound up the guard is.
 */
export function drawBron(c, x, y, o = {}) {
  drawBronFx(c, x, y, o, null);
}

/**
 * drawBron with after-images: ghosts = [{ dx, dy, color, alpha }], flat silhouettes of this same frame
 * stamped (dx, dy) pixels away, behind him.
 */
export function drawBronFx(c, x, y, o = {}, ghosts = null) {
  x = Math.round(x);
  y = Math.round(y);
  body.clear();
  const { lift, shadow, flip } = BRAWL_POSES.has(o.pose) ? renderBrawl(o) : renderBase(o);

  c.fillStyle = 'rgba(30,14,48,.35)';
  c.fillRect(x - 23 + shadow, y, 46 - shadow * 2, 2);
  c.fillRect(x - 18 + shadow, y + 2, 36 - shadow * 2, 1);
  const s = { cv: body.canvas(), ox: 68, oy: 146 };
  if (ghosts?.length) {
    if (!ghostCv) {
      ghostCv = document.createElement('canvas');
      ghostCv.width = BW;
      ghostCv.height = BH;
    }
    const gx = ghostCv.getContext('2d');
    const a0 = c.globalAlpha;
    for (const gh of ghosts) {
      if (gh.alpha <= 0) continue;
      gx.globalCompositeOperation = 'copy';
      gx.drawImage(s.cv, 0, 0);
      gx.globalCompositeOperation = 'source-in';
      gx.fillStyle = gh.color;
      gx.fillRect(0, 0, BW, BH);
      gx.globalCompositeOperation = 'source-over';
      c.globalAlpha = a0 * gh.alpha;
      blit(c, { cv: ghostCv, ox: 68, oy: 146 }, x + Math.round(gh.dx ?? 0), y - lift + Math.round(gh.dy ?? 0), flip);
    }
    c.globalAlpha = a0;
  }
  blit(c, s, x, y - lift, flip);
}
