// wardrobe.js — LeBron's locker: every option the player can pick for him, and the art for each piece.
//
// The art comes in two kinds:
//  * still pieces (his head and hair, each outfit's torso, hats, glasses, things worn round the neck) are drawn
//    once into a pixel list (a Stamp) when the look changes, and laid down again every frame by bron.js;
//  * moving pieces (sleeves, trousers, socks, shoes, gloves, capes, wings) are tables of colours and sizes that
//    bron.js reads while it draws the arms and legs live.
// Coordinates are his own: feet at (0, 0), y negative is up, facing right; the head is centred on (0, -70.5),
// 56 wide and 53 tall, its crown at y -97, the headband's top edge at y -89, the eyes at x -15..-7 and 6..14.

import { C, K, Pix, crownShape } from './art.js';

// ---- stamps: a still piece, rasterised once -------------------------------------------------------------

export class Stamp {
  constructor(p) {
    let n = 0;
    for (let y = p.y0; y <= p.y1; y++) for (let x = p.x0; x <= p.x1; x++) if (p.d[y * p.w + x]) n++;
    this.n = n;
    this.x = new Int16Array(n);
    this.y = new Int16Array(n);
    this.c = new Uint32Array(n);
    let i = 0;
    for (let y = p.y0; y <= p.y1; y++) {
      for (let x = p.x0; x <= p.x1; x++) {
        const v = p.d[y * p.w + x];
        if (!v) continue;
        this.x[i] = x - p.ox;
        this.y[i] = y - p.oy;
        this.c[i++] = v;
      }
    }
  }
}

/** Lay a stamp into a buffer at its origin, shifted (dx, dy). */
export function stamp(p, s, dx = 0, dy = 0) {
  if (!s) return;
  const ox = p.ox + dx;
  const oy = p.oy + dy;
  const { x, y, c } = s;
  for (let i = 0; i < s.n; i++) p.put(x[i] + ox, y[i] + oy, c[i]);
}

const SCRATCH = new Pix(136, 176, 68, 158);
/** Draw something once into a scratch buffer and keep its pixels. */
export function bake(draw) {
  SCRATCH.clear();
  draw(SCRATCH);
  return new Stamp(SCRATCH);
}

// ---- little drawing helpers (a pixel is in if its centre is, like Pix.ell) -------------------------------

/** An ellipse, keeping only the rows y0..y1. */
export function ellc(p, cx, cy, rx, ry, hex, y0 = -1e9, y1 = 1e9) {
  const a = Math.max(y0, Math.floor(cy - ry));
  const b = Math.min(y1, Math.ceil(cy + ry));
  for (let y = a; y <= b; y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) p.set(x, y, hex);
    }
  }
}

/** An elliptical ring t pixels thick, keeping only rows above y1. */
export function ring(p, cx, cy, rx, ry, t, hex, y1 = 1e9) {
  for (let y = Math.floor(cy - ry); y <= Math.min(y1, Math.ceil(cy + ry)); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x + 0.5 - cx) / rx;
      const dy = (y + 0.5 - cy) / ry;
      const ix = (x + 0.5 - cx) / (rx - t);
      const iy = (y + 0.5 - cy) / (ry - t);
      if (dx * dx + dy * dy <= 1 && ix * ix + iy * iy > 1) p.set(x, y, hex);
    }
  }
}

/** A filled triangle. */
export function tri(p, ax, ay, bx, by, cx, cy, hex) {
  const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  if (!d) return;
  for (let y = Math.floor(Math.min(ay, by, cy)); y <= Math.ceil(Math.max(ay, by, cy)); y++) {
    for (let x = Math.floor(Math.min(ax, bx, cx)); x <= Math.ceil(Math.max(ax, bx, cx)); x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d;
      const v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d;
      if (u >= -0.01 && v >= -0.01 && u + v <= 1.01) p.set(x, y, hex);
    }
  }
}

/** Recolour the pixels of one colour wherever test(x, y) says so (patterns, speckles). */
export function pattern(p, base, hex, test) {
  const b = K(base);
  const c = K(hex);
  for (let y = p.y0; y <= p.y1; y++) {
    for (let x = p.x0; x <= p.x1; x++) {
      const i = y * p.w + x;
      if (p.d[i] === b && test(x - p.ox, y - p.oy)) p.d[i] = c;
    }
  }
}

/** Paint only over pixels already filled (keeps a detail inside a shape). */
function over(p, x, y, w, h, hex) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (p.get(x + i, y + j)) p.set(x + i, y + j, hex);
}

// ---- colours --------------------------------------------------------------------------------------------

// dark things are lifted off the ink so their outline, shade and highlight all still read at night
const DK = '#4a4360';
const DKS = '#383150';
const DKL = '#6a6386';
const WHITE = '#fbf8ff';
const WHITES = '#d3cce2';
const DENIM = '#5b7cc6';
const DENIMS = '#42599c';
const DENIML = '#8aa6e2';
const RED = '#df4a58';
const REDS = '#ad3346';
const REDL = '#f57a82';
const FUR = '#fffaf4';
const FURS = '#e2d6e0';
const SILVER = '#d3d0e2';
const SILVERS = '#a29dba';
const LEAF = '#6cc47e';
const LEAFS = '#469a5e';
const PINK = '#ff8fbd';
const PINKS = '#e0679c';
const MINT = '#8fe3c4';
const SKY = '#8fcdff';
const LILAC = '#c9b3f2';

/**
 * Colourways: a is the top's main colour (with aS shade and aL light), b the trim and the number, c the
 * bottoms (shorts, trousers) and d their stripe. n is the number's colour, pat an optional speckle.
 */
const COLORWAYS = [
  { id: 'home', name: 'purple & gold', blurb: 'the home whites are for later', a: C.gold, aS: C.goldDeep, aL: C.goldLight, b: C.purple, bS: C.purpleDeep, bL: '#8f74c0' },
  { id: 'wine', name: 'wine & gold', blurb: 'a hometown throwback', a: '#a1385a', aS: '#772642', aL: '#c95f7f', b: C.gold, bS: C.goldDeep, bL: C.goldLight, c: '#a1385a', cS: '#772642', cL: '#c95f7f', d: C.gold },
  { id: 'navy', name: 'navy, white & red', blurb: 'crisp as a flag on game day', a: '#f6f3fa', aS: '#cdc6dc', aL: '#ffffff', b: '#34437e', bS: '#252f5e', bL: '#5a6cae', c: '#34437e', cS: '#252f5e', cL: '#5a6cae', d: RED },
  { id: 'vice', name: 'black, pink & teal', blurb: 'a neon night by the beach', a: DK, aS: DKS, aL: DKL, b: '#ff7fb6', bS: '#d95c94', bL: '#ffb0d4', c: DK, cS: DKS, cL: DKL, d: '#5fd8cc' },
  { id: 'mint', name: 'mint chip', blurb: 'mint with chocolate bits', a: '#a8ead2', aS: '#76c6aa', aL: '#d6f8ec', b: '#6b4a3c', bS: '#4e3429', bL: '#8c6a58' },
  { id: 'sakura', name: 'sakura', blurb: 'cherry blossom season', a: '#ffc9d9', aS: '#eb9fb7', aL: '#ffe6ee', b: '#cf4a7c', bS: '#a33660', bL: '#e87aa2', c: C.cream, cS: C.creamShade, cL: '#ffffff', d: '#ff9cc0' },
  { id: 'blackout', name: 'blackout', blurb: 'all black everything', a: DK, aS: DKS, aL: DKL, b: '#a7a1bd', bS: '#837d9c', bL: '#c8c3da', c: DK, cS: DKS, cL: DKL, d: '#8a84a4' },
  { id: 'whiteout', name: 'whiteout', blurb: 'fresh out the box', a: '#f6f3fa', aS: '#cdc6dc', aL: '#ffffff', b: '#a49dbb', bS: '#837c9a', bL: '#c8c2da', c: '#f6f3fa', cS: '#cdc6dc', cL: '#ffffff', d: '#a49dbb' },
  { id: 'sunset', name: 'sunset', blurb: 'orange sky, purple shade', a: '#ff9c62', aS: '#e2704a', aL: '#ffc89c', b: '#6a3f8f', bS: '#4c2c6a', bL: '#8e64b4', d: '#ffd27a' },
  { id: 'galaxy', name: 'galaxy', blurb: 'stitched from the night sky', a: '#43378c', aS: '#2f266a', aL: '#6152b8', b: '#8fe8ff', bS: '#5fbcd8', bL: '#c8f6ff', c: '#43378c', cS: '#2f266a', cL: '#6152b8', d: '#ff8fd0', pat: '#fff3dc' },
  { id: 'forest', name: 'forest & gold', blurb: 'pine trees and trophies', a: '#3f8f5f', aS: '#2d6c47', aL: '#64b382', b: C.gold, bS: C.goldDeep, bL: C.goldLight, c: '#3f8f5f', cS: '#2d6c47', cL: '#64b382', d: C.gold },
  { id: 'royal', name: 'royal blue', blurb: 'blue blood, white trim', a: '#3e6fd6', aS: '#2b52a8', aL: '#6d95ec', b: '#fff3dc', bS: '#d9c6b0', bL: '#ffffff', c: '#3e6fd6', cS: '#2b52a8', cL: '#6d95ec', d: '#fff3dc' },
  { id: 'lava', name: 'lava', blurb: 'hot red on cooled rock', a: '#dc463e', aS: '#aa312f', aL: '#f47462', b: DK, bS: DKS, bL: DKL, d: '#ff9a5c' },
  { id: 'lemon', name: 'lemonade', blurb: 'yellow and pool-water blue', a: '#ffe36e', aS: '#e2bc42', aL: '#fff4b4', b: '#4a90e0', bS: '#3570b8', bL: '#84b8f0' },
  { id: 'ocean', name: 'ocean', blurb: 'teal waves, deep navy', a: '#33b2b0', aS: '#23878a', aL: '#68d6cc', b: '#21407a', bS: '#172e58', bL: '#3e62a6' },
  { id: 'mocha', name: 'mocha latte', blurb: 'cream, then the coffee', a: '#ecd6b8', aS: '#c9ae8c', aL: '#fff0dc', b: '#6b4a3c', bS: '#4e3429', bL: '#8c6a58' },
  { id: 'lilac', name: 'lilac', blurb: 'soft lavender, grape trim', a: '#cdb8f4', aS: '#a48cd6', aL: '#e8dcff', b: '#5a3f94', bS: '#402c70', bL: '#7c60b8' },
  { id: 'bubblegum', name: 'bubblegum', blurb: 'pink pop, sky-blue fizz', a: '#ff9fcf', aS: '#e276ae', aL: '#ffcae6', b: '#3f86dc', bS: '#2e66b0', bL: '#7cb2f0' },
];

/** Fill in the slots a colourway leaves out, and a few colours worked out from it. */
function resolvePalette(cw) {
  const P = { ...cw };
  P.c ??= P.b;
  P.cS ??= P.bS;
  P.cL ??= P.bL;
  P.d ??= P.a;
  P.n ??= P.b;
  P.dark = lum(P.a) < 0.45; // a dark top wants light details
  P.on = P.dark ? C.cream : P.b; // a detail colour that reads on a
  return P;
}

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

// ---- numbers: 3x5 digits, set at 2x on the chest ----------------------------------------------------------

const GLYPH = {
  0: ['###', '#.#', '#.#', '#.#', '###'],
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['###', '..#', '###', '#..', '###'],
  3: ['###', '..#', '###', '..#', '###'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '###', '..#', '###'],
  6: ['###', '#..', '###', '#.#', '###'],
  7: ['###', '..#', '..#', '.#.', '.#.'],
  8: ['###', '#.#', '###', '#.#', '###'],
  9: ['###', '#.#', '###', '..#', '###'],
  heart: ['##.##', '#####', '#####', '.###.', '..#..'],
  star: ['..#..', '#####', '.###.', '.###.', '#...#'],
  crown: ['#.#.#', '#####', '#####', '#####', '.....'],
};

const NUMBERS = [
  { id: '23', name: '23', blurb: 'the king\'s number', glyphs: ['2', '3'] },
  { id: '6', name: '6', blurb: 'the other classic', glyphs: ['6'] },
  { id: '0', name: '0', blurb: 'started from zero', glyphs: ['0'] },
  { id: '1', name: '1', blurb: 'number one, obviously', glyphs: ['1'] },
  { id: '3', name: '3', blurb: 'from way downtown', glyphs: ['3'] },
  { id: '7', name: '7', blurb: 'lucky sevens', glyphs: ['7'] },
  { id: '8', name: '8', blurb: 'infinity, standing up', glyphs: ['8'] },
  { id: '9', name: '9', blurb: 'nine lives on the court', glyphs: ['9'] },
  { id: '11', name: '11', blurb: 'twin towers', glyphs: ['1', '1'] },
  { id: '17', name: '17', blurb: 'forever seventeen', glyphs: ['1', '7'] },
  { id: '24', name: '24', blurb: 'all day, every day', glyphs: ['2', '4'] },
  { id: '32', name: '32', blurb: '23 in the mirror', glyphs: ['3', '2'] },
  { id: '42', name: '42', blurb: 'the answer to everything', glyphs: ['4', '2'] },
  { id: '56', name: '56', blurb: 'one more than 55', glyphs: ['5', '6'] },
  { id: '99', name: '99', blurb: 'maxed-out stats', glyphs: ['9', '9'] },
  { id: '00', name: '00', blurb: 'double zero, double hero', glyphs: ['0', '0'] },
  { id: 'heart', name: 'heart', blurb: 'plays with heart', glyphs: ['heart'] },
  { id: 'star', name: 'star', blurb: 'an all-star, literally', glyphs: ['star'] },
  { id: 'crown', name: 'crown', blurb: 'king me', glyphs: ['crown'] },
  { id: 'blank', name: 'no number', blurb: 'a clean chest', glyphs: [] },
];

/**
 * Set a number (or symbol) centred on x = cx with its top at y, in 2x2 blocks. Facing left, the glyphs are
 * laid in reverse and each is mirrored, so the flipped sprite still reads the right way round.
 * border: a one-pixel rim round every block, for patches.
 */
function setNumber(p, glyphs, cx, y, hex, flip, border = null) {
  if (!glyphs.length) return;
  const rows = glyphs.map((g) => GLYPH[g]);
  const total = rows.reduce((s, g) => s + g[0].length * 2, 0) + (rows.length - 1) * 2;
  const order = flip ? [...rows].reverse() : rows;
  for (const pass of border ? [border, hex] : [hex]) {
    let x = cx - Math.floor(total / 2);
    for (const g of order) {
      const w = g[0].length;
      g.forEach((row, r) => {
        for (let b = 0; b < w; b++) {
          if (row[flip ? w - 1 - b : b] !== '#') continue;
          if (pass === border && border) p.rect(x + b * 2 - 1, y + r * 2 - 1, 4, 4, border);
          else p.rect(x + b * 2, y + r * 2, 2, 2, hex);
        }
      });
      x += w * 2 + 2;
    }
  }
}

// ---- outfits: the cut -------------------------------------------------------------------------------------

/** The common top: a block from the shoulders down, w either side of the middle, shaded right and below. */
function top(p, col, shade, w = 13, bottom = -24, neck = 11) {
  p.rect(-w, -46, w * 2, bottom + 47, col);
  p.rect(-neck, -48, neck * 2, 2, col);
  p.rim(col, shade, 1, 0, 2);
  p.rim(col, shade, 0, 1, 1);
}

function speckle(p, P, base) {
  if (P.pat) pattern(p, base, P.pat, (x, y) => ((x * 7 + y * 13) & 31) === 3 || ((x * 11 + y * 5) & 63) === 17);
}

/** Basketball shorts: today's cut. long = board shorts down past the knee. */
function shorts(p, P, long = false, col = P.c, shade = P.cS, stripe = P.d) {
  const h = long ? 7 : 3;
  p.rect(-13, -27, 26, 9, col);
  p.rect(-13, -18, 12, h, col);
  p.rect(1, -18, 12, h, col);
  p.rim(col, shade, 0, 1, 1);
  p.rim(col, shade, 1, 0, 2);
  speckle(p, P, col);
  p.rect(-12, -26, 2, 7 + h, stripe);
  p.rect(9, -26, 2, 7 + h, stripe);
}

function ermine(p, x, y, w, h) {
  p.rect(x, y, w, h, FUR);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (((x + i) * 3 + (y + j) * 5) % 9 === 0 && (y + j) % 3 === 0) p.set(x + i, y + j, '#3a2a48');
}

function flower(p, x, y, petal, mid) {
  p.rect(x - 1, y - 2, 3, 5, petal);
  p.rect(x - 2, y - 1, 5, 3, petal);
  p.set(x, y, mid);
}

const GI = '#f8f5fb';
const GIS = '#d0c8dc';

/**
 * Each outfit: torso(p, P, num) draws the top (num(p, y, colour, border) sets the number on the chest);
 * lower(p, P), if any, is a layer of its own over the legs (shorts, a robe's skirt); pants(P) are trousers drawn
 * with the legs { col, shade, r (thickness), len (0..1 of the leg), cuff, cuffS, stripe, seat (colour of the
 * seat, if not col) }; sleeve(P) is { len: 'short' | 'long', to (0..1 along the upper arm for short, along the
 * forearm for long), r, col, shade, cuff, cuffS, cuffR, band (a ring at the elbow) }.
 */
const OUTFITS = [
  {
    id: 'jersey', name: 'jersey & shorts', blurb: 'game day, every day',
    torso(p, P, num) {
      top(p, P.a, P.aS, 12, -26, 10);
      speckle(p, P, P.a);
      p.rect(-12, -44, 1, 12, P.b);
      p.rect(11, -44, 1, 12, P.b);
      num(p, -42, P.n);
    },
    lower: (p, P) => shorts(p, P),
  },
  {
    id: 'hoodie', name: 'hoodie', blurb: 'cozy pregame hood',
    torso(p, P) {
      top(p, P.a, P.aS, 13, -23, 11);
      speckle(p, P, P.a);
      p.ell(-0.5, -45.5, 15.5, 4, P.aS); // the hood, bunched up behind his neck
      p.ell(-0.5, -45, 13, 2.6, P.a);
      p.rect(-13, -25, 26, 2, P.aS); // ribbed hem
      for (let x = -12; x < 13; x += 3) p.rect(x, -25, 1, 2, P.a);
      p.rect(-8, -33, 16, 1, P.aS); // the kangaroo pocket
      p.rect(-9, -32, 1, 6, P.aS);
      p.rect(8, -32, 1, 6, P.aS);
      p.rect(-8, -32, 16, 1, P.aL);
      p.rect(-5, -43, 1, 6, P.on); // drawstrings
      p.rect(3, -43, 1, 6, P.on);
      p.rect(-6, -37, 2, 2, P.on);
      p.rect(3, -37, 2, 2, P.on);
    },
    pants: (P) => ({ col: P.c, shade: P.cS, r: 3.8, len: 0.86, cuff: P.cS, cuffS: P.cS, cuffR: 3.4 }),
    sleeve: (P) => ({ len: 'long', to: 0.8, r: 4, col: P.a, shade: P.aS, cuff: P.aS, cuffS: P.aS }),
  },
  {
    id: 'track', name: 'warm-up suit', blurb: 'zipped up for layup lines',
    torso(p, P) {
      top(p, P.a, P.aS, 13, -24, 11);
      speckle(p, P, P.a);
      p.rect(-13, -44, 3, 19, P.b); // side panels
      p.rect(10, -44, 3, 19, P.bS);
      p.rect(-13, -26, 26, 2, P.b); // waistband
      p.ell(-0.5, -45, 12, 3, P.b); // stand-up collar
      p.rect(-1, -42, 1, 16, P.aS); // the zip
      p.rect(-2, -42, 3, 3, C.cream);
      p.rect(-1, -40, 1, 1, P.aS);
    },
    pants: (P) => ({ col: P.c, shade: P.cS, r: 3.7, len: 0.9, cuff: P.cS, cuffS: P.cS, stripe: P.d }),
    sleeve: (P) => ({ len: 'long', to: 0.8, r: 3.9, col: P.a, shade: P.aS, cuff: P.b, cuffS: P.bS, stripe: P.b }),
  },
  {
    id: 'tee', name: 'tee & jeans', blurb: 'off-day errands fit',
    torso(p, P, num) {
      top(p, P.a, P.aS, 13, -24, 10);
      speckle(p, P, P.a);
      p.ell(-0.5, -45, 9, 2.5, P.aS); // the crew neck
      num(p, -41, P.n);
    },
    pants: () => ({ col: DENIM, shade: DENIMS, r: 3.8, len: 0.9, cuff: DENIML, cuffS: DENIMS, cuffR: 4.1, seat: DENIM }),
    sleeve: (P) => ({ len: 'short', to: 0.62, r: 4.3, col: P.a, shade: P.aS, cuff: P.aS, cuffS: P.aS }),
  },
  {
    id: 'tux', name: 'tuxedo', blurb: 'red carpet, then the arena',
    torso(p, P) {
      top(p, P.c, P.cS, 13, -24, 11);
      for (let y = -48; y <= -32; y++) { // the shirt front, with satin lapels either side
        const hw = Math.round((-32 - y) * 0.42);
        p.rect(-hw - 3, y, 3, 1, P.cL);
        p.rect(hw, y, 3, 1, P.cL);
        if (hw > 0) p.rect(-hw, y, hw * 2, 1, WHITE);
      }
      p.rect(-1, -38, 1, 1, DK); // shirt studs
      p.rect(-1, -35, 1, 1, DK);
      p.art(-6, -43, ['##...##', '###.###', '#######', '###.###', '##...##'], { '#': P.d }); // bow tie
      p.rect(-3, -42, 2, 3, P.d === P.a ? P.aS : P.d);
      p.rect(-2, -29, 2, 2, P.d); // a button
      p.rect(-11, -40, 4, 2, P.d); // pocket square
      p.set(-10, -41, P.d);
    },
    pants: (P) => ({ col: P.c, shade: P.cS, r: 3.7, len: 0.92, cuff: P.c, cuffS: P.cS, stripe: P.cL }),
    sleeve: (P) => ({ len: 'long', to: 0.78, r: 3.9, col: P.c, shade: P.cS, cuff: WHITE, cuffS: WHITES }),
  },
  {
    id: 'robe', name: 'king\'s robe', blurb: 'velvet, ermine, the works',
    torso(p, P) {
      top(p, P.b, P.bS, 14, -24, 12);
      speckle(p, P, P.b);
      ermine(p, -2, -46, 4, 22);
      p.ell(-0.5, -45, 18, 5, FUR); // a fur mantle over the shoulders
      for (let x = -17; x <= 16; x += 4) p.rect(x, -43 + (x & 1), 1, 2, '#3a2a48');
      p.rect(-17, -41, 34, 1, FURS);
      p.rect(-3, -43, 5, 3, P.a); // the clasp
      p.rect(-2, -43, 3, 1, P.aL);
    },
    lower(p, P) { // the robe falls to his ankles
      for (let y = -27; y <= -10; y++) {
        const hw = Math.round(14 + (y + 27) * 0.22);
        p.rect(-hw, y, hw * 2, 1, P.b);
      }
      p.rim(P.b, P.bS, 1, 0, 2);
      speckle(p, P, P.b);
      ermine(p, -2, -27, 4, 17);
      for (let y = -12; y <= -10; y++) {
        const hw = Math.round(14 + (y + 27) * 0.22);
        ermine(p, -hw, y, hw * 2, 1);
      }
    },
    pants: (P) => ({ col: P.bS, shade: P.bS, r: 3.6, len: 0.9, cuff: P.bS, cuffS: P.bS, under: true }),
    sleeve: (P) => ({ len: 'long', to: 0.74, r: 4.6, col: P.b, shade: P.bS, cuff: FUR, cuffS: FURS, cuffR: 5 }),
  },
  {
    id: 'pjs', name: 'pajamas', blurb: 'too sleepy to change',
    torso(p, P) {
      top(p, P.a, P.aS, 13, -24, 11);
      const dot = P.dark ? C.cream : P.b;
      pattern(p, P.a, dot, (x, y) => (y + 48) % 6 === 2 && (x + 40 + ((y + 48) % 12 === 2 ? 0 : 3)) % 6 === 1);
      pattern(p, P.a, dot, (x, y) => (y + 48) % 6 === 3 && (x + 40 + ((y + 48) % 12 === 3 ? 0 : 3)) % 6 === 1);
      p.rect(-1, -44, 1, 19, P.b); // placket and buttons
      for (const y of [-40, -34, -28]) p.rect(-2, y, 3, 2, C.cream);
      tri(p, -9, -46, -2, -46, -5, -41, P.b); // collar points
      tri(p, 1, -46, 8, -46, 4, -41, P.b);
      p.rect(-13, -25, 26, 1, P.b);
    },
    pants: (P) => ({ col: P.a, shade: P.aS, r: 3.9, len: 0.88, cuff: P.b, cuffS: P.bS, dots: P.dark ? C.cream : P.b }),
    sleeve: (P) => ({ len: 'long', to: 0.78, r: 4, col: P.a, shade: P.aS, cuff: P.b, cuffS: P.bS }),
  },
  {
    id: 'aloha', name: 'hawaiian shirt', blurb: 'vacation mode: on',
    torso(p, P) {
      top(p, P.b, P.bS, 13, -24, 11);
      for (let y = -48; y <= -39; y++) { // open collar
        const hw = Math.round((-39 - y) * 0.45);
        if (hw > 0) p.rect(-hw, y, hw * 2, 1, C.skin);
      }
      tri(p, -9, -46, -3, -45, -6, -39, P.bL);
      tri(p, 2, -45, 8, -46, 5, -39, P.bL);
      const spots = [[-9, -36, P.a], [6, -41, C.cream], [-3, -30, C.cream], [8, -30, P.a], [-10, -27, C.cream], [2, -36, P.a]];
      for (const [x, y] of spots) {
        p.rect(x - 3, y + 1, 2, 2, LEAF);
        p.rect(x + 2, y - 2, 2, 1, LEAF);
      }
      for (const [x, y, c] of spots) flower(p, x, y, c, c === C.cream ? PINKS : C.rose);
      p.rect(-1, -38, 1, 14, P.bS);
    },
    lower: (p, P) => shorts(p, P, true, P.a, P.aS, P.b),
    sleeve: (P) => ({ len: 'short', to: 0.66, r: 4.6, col: P.b, shade: P.bS, cuff: P.bS, cuffS: P.bS, dots: P.a }),
  },
  {
    id: 'gi', name: 'karate gi', blurb: 'wax on, swish off',
    torso(p, P) {
      top(p, GI, GIS, 14, -24, 12);
      for (let y = -48; y <= -36; y++) { // the wrap, left over right
        const hw = Math.round((-36 - y) * 0.5);
        if (hw > 0) p.rect(-hw, y, hw * 2, 1, C.skin);
        p.rect(hw, y, 2, 1, GIS);
      }
      p.cap(1, -36, -6, -28, 0.8, GIS);
      p.rect(-14, -31, 28, 3, P.b); // the belt, its knot and tails
      p.rect(-14, -29, 28, 1, P.bS);
      p.rect(-3, -32, 5, 5, P.b);
      p.rect(-3, -28, 5, 1, P.bS);
      p.cap(-2, -28, -4, -21, 1.1, P.b);
      p.cap(1, -28, 3, -22, 1.1, P.b);
    },
    pants: () => ({ col: GI, shade: GIS, r: 4.3, len: 0.74, cuff: GIS, cuffS: GIS }),
    sleeve: () => ({ len: 'long', to: 0.5, r: 4.5, col: GI, shade: GIS, cuff: GIS, cuffS: GIS, cuffR: 4.8 }),
  },
  {
    id: 'santa', name: 'santa suit', blurb: 'ho ho hoop',
    torso(p, P) {
      top(p, RED, REDS, 14, -23, 12);
      p.rect(-3, -46, 5, 23, FUR); // fur down the front and round the hem
      p.rect(-14, -26, 28, 3, FUR);
      p.rect(-14, -24, 28, 1, FURS);
      p.rect(2, -46, 1, 20, FURS);
      p.ell(-0.5, -45, 13, 3, FUR); // and the collar
      p.rect(-14, -33, 28, 4, DK); // belt and buckle
      p.rect(-14, -30, 28, 1, DKS);
      p.rect(-4, -34, 7, 6, P.a === RED ? C.gold : P.a);
      p.rect(-2, -32, 3, 2, DK);
    },
    pants: () => ({ col: RED, shade: REDS, r: 3.9, len: 0.9, cuff: FUR, cuffS: FURS, cuffR: 4.5, cuffLen: 0.22 }),
    sleeve: () => ({ len: 'long', to: 0.78, r: 4.1, col: RED, shade: REDS, cuff: FUR, cuffS: FURS, cuffR: 4.8, cuffLen: 0.2 }),
  },
  {
    id: 'space', name: 'space suit', blurb: 'one small step, one giant dunk',
    torso(p, P) {
      top(p, WHITE, WHITES, 14, -23, 12);
      p.ell(-0.5, -45, 15, 4, SILVER); // the ring a helmet would lock onto
      p.rect(-15, -43, 30, 1, SILVERS);
      p.rect(-14, -40, 3, 16, P.b); // stripes down the sides
      p.rect(11, -40, 3, 16, P.bS);
      p.rect(-7, -40, 13, 8, '#7d7a9c'); // chest box with three lights
      p.rect(-7, -33, 13, 1, '#5e5a7e');
      p.rect(-5, -38, 2, 2, P.a);
      p.rect(-1, -38, 2, 2, '#7fe0a0');
      p.rect(3, -38, 2, 2, '#ff6f7d');
      p.rect(-5, -35, 9, 1, '#a9a6c4');
      p.rect(-14, -27, 28, 2, SILVER);
      p.rect(-14, -26, 28, 1, SILVERS);
    },
    pants: (P) => ({ col: WHITE, shade: WHITES, r: 4.1, len: 0.9, cuff: P.b, cuffS: P.bS, cuffR: 4.3, band: P.b }),
    sleeve: (P) => ({ len: 'long', to: 0.8, r: 4.2, col: WHITE, shade: WHITES, cuff: P.b, cuffS: P.bS, cuffR: 4.4, band: P.b }),
  },
  {
    id: 'overalls', name: 'overalls', blurb: 'farmers market drip',
    torso(p, P) {
      top(p, P.a, P.aS, 13, -25, 10);
      speckle(p, P, P.a);
      p.rect(-9, -37, 18, 13, P.c); // the bib and its straps
      p.rect(-10, -46, 3, 10, P.c);
      p.rect(7, -46, 3, 10, P.c);
      p.rim(P.c, P.cS, 1, 0, 1);
      p.rect(-5, -34, 9, 5, P.cS); // bib pocket
      p.rect(-4, -34, 7, 1, P.cL);
      p.rect(-9, -38, 2, 2, C.gold);
      p.rect(7, -38, 2, 2, C.gold);
    },
    pants: (P) => ({ col: P.c, shade: P.cS, r: 3.9, len: 0.86, cuff: P.cL, cuffS: P.cS, cuffR: 4.2 }),
    sleeve: (P) => ({ len: 'short', to: 0.6, r: 4.2, col: P.a, shade: P.aS, cuff: P.aS, cuffS: P.aS }),
  },
  {
    id: 'varsity', name: 'varsity jacket', blurb: 'letter earned, crown worn',
    torso(p, P, num) {
      top(p, P.b, P.bS, 13, -23, 11);
      speckle(p, P, P.b);
      p.ell(-0.5, -45, 12, 3, P.a); // ribbed collar
      p.ell(-0.5, -45.5, 11, 1.6, P.b);
      p.rect(-13, -26, 26, 3, P.a); // striped hem
      p.rect(-13, -25, 26, 1, P.b);
      num(p, -40, P.a, C.cream);
    },
    pants: () => ({ col: DENIM, shade: DENIMS, r: 3.8, len: 0.9, cuff: DENIML, cuffS: DENIMS, cuffR: 4.1 }),
    sleeve: (P) => ({ len: 'long', to: 0.8, r: 4, col: C.cream, shade: C.creamShade, cuff: P.a, cuffS: P.b, stripes: true }),
  },
  {
    id: 'sweater', name: 'cozy sweater', blurb: 'knitted by grandma',
    torso(p, P) {
      top(p, P.a, P.aS, 13, -23, 11);
      p.ell(-0.5, -45, 12, 3.5, P.aS); // rolled neck
      p.rect(-13, -40, 26, 2, P.b); // a knitted band across the chest
      p.rect(-13, -34, 26, 2, P.b);
      for (let x = -12; x < 13; x += 4) p.rect(x, -37, 2, 2, P.dark ? C.cream : P.b);
      for (let x = -10; x < 13; x += 4) p.rect(x, -37, 2, 2, C.rose);
      p.rect(-13, -25, 26, 2, P.aS);
      for (let x = -12; x < 13; x += 2) p.rect(x, -25, 1, 2, P.a);
    },
    pants: (P) => ({ col: P.c, shade: P.cS, r: 3.8, len: 0.9, cuff: P.c, cuffS: P.cS }),
    sleeve: (P) => ({ len: 'long', to: 0.8, r: 4.1, col: P.a, shade: P.aS, cuff: P.aS, cuffS: P.aS, band: P.b }),
  },
  {
    id: 'hero', name: 'super suit', blurb: 'faster than a fast break',
    torso(p, P) {
      top(p, P.b, P.bS, 13, -24, 11);
      speckle(p, P, P.b);
      for (let y = -42; y <= -31; y++) { // the chest emblem: a diamond with a star
        const hw = 7 - Math.abs(y + 36.5) * 1.1;
        if (hw > 0) p.rect(Math.round(-0.5 - hw), y, Math.round(hw * 2), 1, P.a);
      }
      p.art(-3, -39, ['..#..', '#####', '.###.', '#...#'], { '#': P.b });
      p.rect(-13, -28, 26, 3, P.a); // belt
      p.rect(-13, -26, 26, 1, P.aS);
      p.rect(-2, -28, 3, 3, P.aL);
    },
    pants: (P) => ({ col: P.b, shade: P.bS, r: 3.4, len: 0.92, cuff: P.a, cuffS: P.aS, cuffR: 3.9, seat: P.a, seatS: P.aS }),
    sleeve: (P) => ({ len: 'long', to: 0.8, r: 3.7, col: P.b, shade: P.bS, cuff: P.a, cuffS: P.aS, cuffR: 4.4 }),
  },
];

// ---- hair and beard -----------------------------------------------------------------------------------------

const HAIR = { base: '#432a40', hi: '#654461', lo: '#301c30' }; // a step above the ink, so the outline reads
const SILVER_HAIR = { base: '#aaa2ba', hi: '#d4cee0', lo: '#7d7592' };
const PINK_HAIR = { base: '#ef86b6', hi: '#ffb8d8', lo: '#c4608f' };
const BLOND_HAIR = { base: '#e4b55a', hi: '#ffdf8f', lo: '#b98632' };
const GREY_HAIR = { base: '#5c4d60', hi: '#a89cb4', lo: '#3c2f40' };

/**
 * Hair on top. col: its colours. dome(x, y, col): the colour of a pixel of the dome under the headband (null =
 * skin). behind(p, col): hair outside the head's round (drawn first, only where nothing else is). front(p, col):
 * on top of everything. up: how much taller it makes him, so hats sit on it.
 */
const SHEEN = (x, y, h) => (y < -93 && x < -5 && x > -15 ? h.hi : h.base);
const HAIRS = [
  { id: 'classic', name: 'classic', blurb: 'short and sharp', col: HAIR, dome: SHEEN },
  {
    id: 'puff', name: 'rookie puff', blurb: 'fuller up top, year one', col: HAIR, up: 5, dome: SHEEN,
    behind(p, h) { // a short, round puff: wider than his head, its edge in soft bumps
      p.ell(-0.5, -88, 27, 13, h.base);
      for (const a of [0.2, 0.62, 1.05, 1.57, 2.09, 2.52, 2.94]) p.ell(-0.5 + Math.cos(a) * 26, -88 - Math.sin(a) * 12.5, 4.2, 4.2, h.base);
      p.rect(-17, -99, 6, 1, h.hi);
      p.rect(-20, -97, 3, 1, h.hi);
    },
  },
  {
    id: 'fade', name: 'hi-top fade', blurb: 'straight out of the 90s', col: HAIR, up: 8, dome: SHEEN,
    behind(p, h) {
      p.rect(-19, -106, 38, 14, h.base);
      p.rect(-18, -107, 36, 1, h.base);
      p.rect(-16, -105, 12, 1, h.hi);
    },
  },
  {
    id: 'afro', name: 'afro', blurb: 'pick in, crown on top', col: HAIR, up: 7, dome: SHEEN,
    behind(p, h) {
      p.ell(-0.5, -84, 36, 24, h.base);
      for (const [x, y] of [[-30, -96], [-20, -105], [-7, -108], [7, -108], [20, -105], [30, -96], [-35, -82], [34, -82]]) p.ell(x, y, 5, 5, h.base);
      p.rect(-22, -102, 6, 1, h.hi);
      p.rect(-25, -100, 3, 1, h.hi);
    },
  },
  {
    id: 'braids', name: 'cornrows', blurb: 'neat rows, front to back', col: HAIR,
    dome: (x, y, h) => ((x + 40) % 5 === 0 ? h.lo : (x + 40) % 5 === 2 && y < -92 ? h.hi : h.base),
    behind(p, h) {
      for (let x = -15; x <= 15; x += 5) p.ell(x - 0.5, -96, 2.2, 2.6, h.base);
    },
  },
  {
    id: 'bald', name: 'shaved clean', blurb: 'aerodynamic', col: HAIR,
    dome: (x, y) => (y < -94 && x > -14 && x < -4 ? '#c08660' : C.skin), // a shine
  },
  {
    id: 'mohawk', name: 'mohawk', blurb: 'punk point guard', col: HAIR,
    up: 7,
    dome: (x, y, h) => (Math.abs(x + 0.5) < 7 ? h.base : '#7a4d5c'),
    behind(p, h) { // a tall fin of spikes, swept back
      p.ell(-0.5, -99, 8, 6, h.base);
      for (const [x, t, lean] of [[-7, -108, -3], [-3, -116, -2], [2, -117, -1], [6, -110, 1]]) tri(p, x - 4.5, -98, x + 4.5, -98, x + lean, t, h.base);
      p.cap(-4, -111, -2, -101, 0.6, h.hi);
      p.cap(1, -112, 1, -102, 0.6, h.hi);
    },
  },
  {
    id: 'frosted', name: 'frosted tips', blurb: 'boy-band summer', col: HAIR, up: 3,
    dome: (x, y, h) => (y < -93 ? BLOND_HAIR.base : h.base),
    behind(p) {
      for (let i = 0; i < 6; i++) tri(p, -16 + i * 6, -94, -11 + i * 6, -94, -15 + i * 6, -101 + (i % 2) * 2, BLOND_HAIR.base);
    },
  },
  {
    id: 'twists', name: 'twists', blurb: 'little springs on top', col: HAIR, up: 4, dome: SHEEN,
    behind(p, h) {
      for (let i = 0; i < 7; i++) {
        const x = -18 + i * 6;
        const y = -97 - (i === 0 || i === 6 ? -3 : i === 1 || i === 5 ? 0 : 2);
        p.ell(x, y, 2.6, 4, h.base);
        p.set(x - 1, y - 2, h.hi);
      }
    },
  },
  {
    id: 'bun', name: 'top bun', blurb: 'focused, hair up', col: HAIR, up: 6, dome: SHEEN,
    behind(p, h) {
      p.ell(-0.5, -102, 7, 6, h.base);
      p.rect(-4, -105, 3, 1, h.hi);
    },
  },
  { id: 'silver', name: 'silver fox', blurb: 'wise beyond his years', col: SILVER_HAIR, dome: SHEEN },
  { id: 'candy', name: 'cotton candy', blurb: 'dyed it on a dare', col: PINK_HAIR, dome: SHEEN },
  { id: 'blond', name: 'bleached', blurb: 'went full blond', col: BLOND_HAIR, dome: SHEEN },
];

/** Beard: which pixels outside his face (below the band) are hair. side: the sideburns' reach. */
const BEARDS = [
  { id: 'full', name: 'full beard', blurb: 'the signature', col: HAIR, has: () => true },
  { id: 'rookie', name: 'rookie chin', blurb: 'clean-shaven, year one', col: HAIR, has: (x, y) => y < -76 },
  { id: 'goatee', name: 'goatee', blurb: 'just the chin', col: HAIR, has: (x, y) => y < -76 || (Math.abs(x + 0.5) < 8 && y > -54) },
  { id: 'chops', name: 'mutton chops', blurb: 'big sideburns, bare chin', col: HAIR, has: (x) => Math.abs(x + 0.5) > 12 },
  { id: 'stubble', name: 'stubble', blurb: 'skipped the razor', col: { base: '#69402f', hi: '#774a37', lo: '#5a3628' }, has: () => true, fleck: '#7d4a2c' },
  { id: 'grey', name: 'salt & pepper', blurb: 'a few grey hairs, earned', col: GREY_HAIR, has: () => true, fleck: '#b4a9bf' },
  { id: 'silver', name: 'silver beard', blurb: 'legend mode', col: SILVER_HAIR, has: () => true },
  { id: 'candy', name: 'pink beard', blurb: 'matches nothing, loves it', col: PINK_HAIR, has: () => true },
  { id: 'gold', name: 'golden beard', blurb: 'dipped in championship gold', col: BLOND_HAIR, has: () => true },
  { id: 'bushy', name: 'big beard', blurb: 'off-season hibernation', col: HAIR, has: () => true, bushy: true },
];

/** Within t pixels of the edge of his head. */
function edge(x, y, t) {
  const dx = (x + 0.5) / (28 - t);
  const dy = (y + 0.5 + 70.5) / (26.5 - t);
  return dx * dx + dy * dy > 1;
}

// ---- headbands -----------------------------------------------------------------------------------------------

/** fill(x, r, P): the colour of a pixel of the band, r = 0..5 rows down from its top. stud: the little badge. */
const solid = (col, shade) => (x) => (x > 14 ? shade : col);
const HEADBANDS = [
  { id: 'white', name: 'white', blurb: 'the iconic one', fill: solid(C.cream, C.creamShade), stud: C.gold },
  { id: 'none', name: 'none', blurb: 'nothing holding it back' },
  { id: 'black', name: 'black', blurb: 'all business', fill: solid(DK, DKS), stud: C.gold },
  { id: 'red', name: 'red', blurb: 'fired up', fill: solid(RED, REDS), stud: C.cream },
  { id: 'gold', name: 'gold', blurb: 'shiny and serious', fill: solid(C.gold, C.goldDeep), stud: C.cream },
  { id: 'pink', name: 'pink', blurb: 'soft but strong', fill: solid(PINK, PINKS), stud: C.cream },
  { id: 'sky', name: 'sky blue', blurb: 'clear skies ahead', fill: solid(SKY, '#62a6e0'), stud: C.cream },
  { id: 'mint', name: 'mint', blurb: 'cool and fresh', fill: solid(MINT, '#5fbf9e'), stud: C.cream },
  { id: 'purple', name: 'purple', blurb: 'royal sweat', fill: solid(C.purple, C.purpleDeep), stud: C.gold },
  { id: 'team', name: 'team colours', blurb: 'matches the fit', fill: (x, r, P) => (x > 14 ? P.aS : P.a), stud: null, team: true },
  { id: 'retro', name: 'retro stripes', blurb: 'tube socks for the head', fill: (x, r) => (r < 2 ? RED : r < 4 ? C.cream : '#4f6fd0') },
  { id: 'rainbow', name: 'rainbow', blurb: 'every colour at once', fill: (x, r) => ['#ff6f7d', '#ffa35c', '#ffe066', '#7fe0a0', '#6fb8ff', '#b48cf0'][r] },
  { id: 'polka', name: 'polka dots', blurb: 'dotty about defence', fill: (x, r) => ((r === 1 || r === 3) && (x + 40 + (r === 3 ? 3 : 0)) % 6 < 2 ? C.cream : PINK) },
  { id: 'checker', name: 'checkers', blurb: 'race day', fill: (x, r) => (((x + 40) >> 1) + (r >> 1)) % 2 ? C.cream : DK },
  { id: 'bandana', name: 'bandana', blurb: 'tied at the back', fill: (x, r) => ((x + 40 + r * 2) % 7 === 0 && r % 2 ? C.cream : x > 14 ? REDS : RED), tails: RED },
];

// ---- headwear: one still piece (or two frames, swapped on the beat) ---------------------------------------

const HAT_DARK = '#463e5e';
const HAT_DARKS = '#342d4a';
const HAT_DARKL = '#635a80';

/** draw(p, P, f): f is the frame (0 or 1). bob: false for hats that hug the head. */
const HEADWEAR = [
  { id: 'crown', name: 'crown', blurb: 'heavy is the head', draw: (p) => crownShape(p, 2, -100) },
  { id: 'none', name: 'nothing', blurb: 'let the hair breathe' },
  {
    id: 'regal', name: 'royal crown', blurb: 'for coronation day',
    draw(p) {
      const V = '#c8405a';
      ellc(p, 0.5, -103, 11, 13, V, -1e9, -103);
      p.rim(V, '#962c48', 1, 0, 3);
      p.rect(-5, -113, 2, 3, '#e06a80');
      p.cap(-10, -103, -4, -115, 1.1, C.gold);
      p.cap(11, -103, 5, -115, 1.1, C.gold);
      p.cap(0.5, -103, 0.5, -117, 1.1, C.gold);
      p.ell(0.5, -119.5, 3, 3, C.gold);
      p.rect(-1, -121, 2, 1, C.goldLight);
      p.rect(0, -127, 1, 5, C.gold);
      p.rect(-2, -125, 5, 1, C.gold);
      p.rect(-12, -103, 25, 6, C.gold);
      p.rect(-11, -103, 23, 1, C.goldLight);
      p.rect(-12, -98, 25, 1, C.goldDeep);
      p.rect(-9, -101, 3, 2, '#ff5f87');
      p.rect(-1, -101, 3, 2, '#5fb8ff');
      p.rect(7, -101, 3, 2, '#5fe08f');
    },
  },
  {
    id: 'tiara', name: 'tiara', blurb: 'pageant-ready',
    draw(p) {
      const S = '#eeeaf8';
      const SS = '#b9b2d4';
      for (let x = -14; x <= 14; x++) p.rect(x, Math.round(-95 + ((x + 0.5) / 15) ** 2 * 4), 1, 2, S);
      tri(p, -4, -95, 5, -95, 0.5, -108, S);
      tri(p, -11, -94, -4, -95, -8, -102, S);
      tri(p, 5, -95, 12, -94, 9, -102, S);
      p.rim(S, SS, 1, 0, 1);
      p.art(-2, -103, ['##.##', '#####', '.###.', '..#..'], { '#': '#ff5f9e' });
      p.set(-1, -103, '#ffc0da');
      p.ell(-8, -103, 1.6, 1.6, C.cream);
      p.ell(9, -103, 1.6, 1.6, C.cream);
      p.ell(0.5, -109.5, 1.6, 1.6, C.cream);
    },
  },
  {
    id: 'flowers', name: 'flower crown', blurb: 'picked on the way to practice',
    draw(p) {
      const spots = [[-21, -89, PINK], [-14, -95, C.cream], [-5, -98, LILAC], [5, -98, PINK], [14, -95, C.cream], [21, -89, LILAC]];
      for (let i = 0; i < spots.length - 1; i++) {
        const [x0, y0] = spots[i];
        const [x1, y1] = spots[i + 1];
        p.ell((x0 + x1) / 2, (y0 + y1) / 2 - 1, 3, 2, LEAF);
      }
      for (const [x, y, c] of spots) {
        p.ell(x, y, 4, 4, c);
        p.rect(x - 1, y - 4, 1, 1, c === C.cream ? C.creamShade : PINKS);
        p.rect(x - 1, y - 1, 2, 2, C.gold);
        p.set(x + 1, y + 1, C.goldDeep);
      }
      p.rim(LEAF, LEAFS, 0, 1, 1);
    },
  },
  {
    id: 'laurel', name: 'laurel wreath', blurb: 'champion of the ancient games',
    draw(p) { // two sprigs of leaves curling up round his head, meeting at a gold berry
      const L = '#86d46e';
      const LS = '#58a64e';
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
          const a = 0.5 + i * 0.19;
          const x = s * Math.cos(a) * 27 - 0.5;
          const y = -72 - Math.sin(a) * 24;
          const leaf = i % 2 ? ['##.', '###', '.##'] : ['.##', '###', '##.'];
          p.art(Math.round(x + s * 1) - 1, Math.round(y) - 3, s < 0 ? leaf : leaf.map((r) => [...r].reverse().join('')), { '#': L });
          p.art(Math.round(x - s * 2) - 1, Math.round(y) - 1, s < 0 ? ['.#', '##'] : ['#.', '##'], { '#': LS });
        }
      }
      p.ell(-0.5, -98.5, 2.6, 2.6, C.gold);
      p.set(-2, -100, C.goldLight);
    },
  },
  {
    id: 'halo', name: 'halo', blurb: 'never fouled anyone',
    draw(p) {
      ring(p, 0.5, -112, 14, 4.5, 2.4, C.goldLight);
      p.rim(C.goldLight, C.gold, 0, 1, 1);
      p.rect(-9, -116, 3, 1, '#ffffff');
    },
  },
  {
    id: 'cap', name: 'backwards cap', blurb: 'weekend pickup game',
    draw(p, P) {
      p.cap(-14, -98, -27, -104, 2.6, P.bS); // the brim, round the back
      ellc(p, -0.5, -89, 23, 14, P.b, -1e9, -90);
      p.rim(P.b, P.bS, 1, 0, 2);
      ellc(p, -0.5, -90, 6, 5, HAIR.base, -1e9, -90); // the gap over the strap
      p.rect(-5, -93, 9, 1, P.bS);
      p.rect(-9, -100, 1, 9, P.bS);
      p.rect(8, -100, 1, 9, P.bS);
      p.rect(-2, -104, 3, 2, P.bL);
      p.rect(-16, -99, 5, 1, P.bL);
    },
  },
  {
    id: 'beanie', name: 'beanie', blurb: 'cold-gym warm-ups',
    draw(p, P) {
      ellc(p, -0.5, -89, 22.5, 17, P.b, -1e9, -90);
      p.rim(P.b, P.bS, 1, 0, 2);
      for (let x = -23; x <= 22; x++) p.rect(x, -95, 1, 5, x % 2 ? P.bS : P.b);
      over(p, -23, -95, 46, 1, P.bS);
      for (let x = -14; x <= 13; x += 4) p.rect(x, -103, 1, 6, P.bS);
      p.ell(-0.5, -108, 5.5, 5, P.a);
      p.rect(-3, -111, 3, 2, P.aL);
    },
  },
  {
    id: 'bucket', name: 'bucket hat', blurb: 'shade for the bleachers',
    draw(p, P) {
      ellc(p, -0.5, -94, 16, 11, P.a, -1e9, -94);
      p.rect(-16, -94, 31, 3, P.a);
      p.rim(P.a, P.aS, 1, 0, 2);
      p.rect(-16, -95, 31, 2, P.b);
      for (let y = -91; y <= -86; y++) {
        const hw = 17 + (y + 91) * 1.6;
        p.rect(Math.round(-0.5 - hw), y, Math.round(hw * 2), 1, y === -86 ? P.aS : P.a);
      }
      p.rect(-13, -103, 4, 1, P.aL);
    },
  },
  {
    id: 'santa', name: 'santa hat', blurb: 'festive free throws',
    draw(p, P, f) {
      tri(p, -17, -94, 16, -94, 7, -118, RED);
      p.cap(7, -117, 20, -106, 3.4, RED);
      p.cap(7, -117, 20, -106, 1.2, REDL);
      p.rim(RED, REDS, 1, 0, 2);
      p.ell(23, -102.5 + f, 5, 5, FUR);
      p.rim(FUR, FURS, 1, 1, 1);
      p.ell(-0.5, -93, 21, 4.5, FUR);
      p.rect(-20, -91, 40, 1, FURS);
      p.rect(-14, -96, 6, 1, '#ffffff');
    },
    frames: 2,
  },
  {
    id: 'party', name: 'party hat', blurb: 'it\'s somebody\'s birthday',
    draw(p) {
      const B = '#ff8fc0';
      tri(p, -10, -95, 11, -95, 3, -123, B);
      p.rim(B, '#e0679c', 1, 0, 2);
      pattern(p, B, '#ffe066', (x, y) => (y + 130) % 6 < 2 && (x + y + 140) % 6 < 2);
      pattern(p, B, '#8fe3c4', (x, y) => (y + 127) % 6 < 2 && (x - y + 140) % 6 < 2);
      p.ell(3, -124, 3.5, 3.5, '#8fe3c4');
      p.set(2, -125, '#d8fff0');
      p.rect(-10, -96, 21, 2, '#ffe066');
    },
  },
  {
    id: 'tophat', name: 'top hat', blurb: 'dapper on the sidelines',
    draw(p, P) {
      p.ell(-0.5, -94, 21, 3.5, HAT_DARK);
      p.rect(-11, -119, 21, 24, HAT_DARK);
      p.rim(HAT_DARK, HAT_DARKS, 1, 0, 3);
      p.rim(HAT_DARK, HAT_DARKS, 0, 1, 1);
      p.rect(-10, -118, 2, 14, HAT_DARKL);
      p.rect(-11, -102, 21, 5, P.a === C.cream ? RED : P.a);
      p.rect(-11, -98, 21, 1, P.aS);
      p.rect(-11, -120, 21, 1, HAT_DARKL);
    },
  },
  {
    id: 'chef', name: 'chef\'s hat', blurb: 'let him cook',
    draw(p) {
      for (const [x, y, r] of [[-9, -106, 8], [9, -106, 8], [0, -112, 10]]) p.ell(x - 0.5, y, r, r - 1, WHITE);
      p.rect(-14, -101, 27, 10, WHITE);
      p.rim(WHITE, WHITES, 1, 0, 2);
      for (let x = -11; x <= 10; x += 4) p.rect(x, -100, 1, 9, WHITES);
      p.rect(-14, -99, 27, 1, WHITES);
      p.rect(-6, -117, 4, 1, '#ffffff');
    },
  },
  {
    id: 'wizard', name: 'wizard hat', blurb: 'casts a no-look spell',
    draw(p) {
      const W = '#4a52b8';
      const WS = '#353b8e';
      tri(p, -14, -95, 15, -95, 4, -124, W);
      p.cap(4, -123, 13, -126, 2, W);
      p.rim(W, WS, 1, 0, 2);
      p.ell(-0.5, -94, 25, 4, W);
      p.rect(-24, -93, 48, 1, WS);
      p.rect(-13, -98, 27, 3, '#ffe066');
      for (const [x, y] of [[-4, -106], [5, -114], [7, -102]]) {
        p.rect(x - 1, y, 3, 1, '#ffe066');
        p.rect(x, y - 1, 1, 3, '#ffe066');
      }
      p.art(-7, -116, ['.##', '##.', '##.', '.##'], { '#': C.cream });
    },
  },
  {
    id: 'propeller', name: 'propeller cap', blurb: 'catches some hang time',
    draw(p, P, f) {
      const cols = ['#ff6f7d', '#ffe066', '#6fb8ff', '#7fe0a0'];
      ellc(p, -0.5, -89, 22.5, 14, cols[0], -1e9, -90);
      pattern(p, cols[0], cols[1], (x) => x >= -11 && x < 0);
      pattern(p, cols[0], cols[2], (x) => x >= 0 && x < 11);
      pattern(p, cols[0], cols[3], (x) => x >= 11);
      p.rect(-1, -108, 2, 5, DK);
      if (f) {
        p.rect(-4, -111, 7, 3, '#ff6f7d');
        p.rect(-4, -111, 3, 3, '#6fb8ff');
      } else {
        p.rect(-12, -110, 11, 2, '#ff6f7d');
        p.rect(1, -110, 11, 2, '#6fb8ff');
      }
      p.rect(-2, -110, 4, 2, '#ffe066');
    },
    frames: 2,
  },
  {
    id: 'phones', name: 'headphones', blurb: 'lofi beats to hoop to',
    draw(p) {
      ring(p, -0.5, -72, 30.5, 31, 3, C.cream, -79);
      p.rim(C.cream, C.creamShade, 1, 0, 1);
      for (const s of [-1, 1]) {
        const cx = s * 29.5 - 0.5;
        p.ell(cx, -69, 6, 8.5, PINK);
        p.ell(cx - s * 3, -69, 2.5, 6.5, '#ffc2da');
        p.rect(Math.round(cx) - 1, -79, 2, 3, C.cream);
      }
      p.rim(PINK, PINKS, 0, 1, 2);
    },
  },
  {
    id: 'cat', name: 'cat ears', blurb: 'mochi approved',
    draw(p) {
      for (const s of [-1, 1]) {
        const x = s * 15 - 0.5;
        tri(p, x - 8, -91, x + 8, -91, x + s * 2, -112, C.cream);
        tri(p, x - 4, -93, x + 4, -93, x + s * 1.5, -106, C.pink);
      }
      p.rim(C.cream, C.creamShade, 1, 0, 1);
    },
  },
  {
    id: 'bunny', name: 'bunny ears', blurb: 'hops like a bunny',
    draw(p) {
      p.ell(-9, -113, 5, 15, WHITE);
      p.ell(-9, -112, 2.4, 11, '#ffb8d0');
      p.cap(10, -97, 13, -110, 4.6, WHITE);
      p.cap(13, -110, 23, -116, 4.4, WHITE);
      p.cap(11, -100, 13, -109, 2, '#ffb8d0');
      p.cap(14, -111, 21, -115, 1.8, '#ffb8d0');
      p.rim(WHITE, WHITES, 1, 0, 1);
    },
  },
  {
    id: 'bear', name: 'bear ears', blurb: 'big cuddly energy',
    draw(p) {
      const B = '#b87a4b';
      for (const s of [-1, 1]) {
        p.ell(s * 18 - 0.5, -97, 7, 7, B);
        p.ell(s * 18 - 0.5, -96, 3.6, 3.6, '#f2b6a0');
      }
      p.rim(B, '#8e5a36', 1, 1, 1);
    },
  },
  {
    id: 'horns', name: 'devil horns', blurb: 'a little menace on defence',
    draw(p) {
      for (const s of [-1, 1]) {
        p.cap(s * 11 - 0.5, -95, s * 15 - 0.5, -104, 3, RED);
        p.cap(s * 15 - 0.5, -104, s * 14 - 0.5, -111, 1.6, RED);
        p.rect(Math.round(s * 13 - 1), -102, 1, 3, REDL);
      }
      p.rim(RED, REDS, 1, 0, 1);
    },
  },
  {
    id: 'antennae', name: 'antennae', blurb: 'picking up the beat',
    draw(p, P, f) {
      for (const s of [-1, 1]) {
        const tx = s * (13 + f) - 0.5;
        p.cap(s * 6 - 0.5, -96, tx, -113 + f, 0.9, DK);
        p.ell(tx, -115 + f, 3.6, 3.6, s < 0 ? PINK : MINT);
        p.rect(Math.round(tx) - 2, -117 + f, 2, 1, '#ffffff');
      }
    },
    frames: 2,
  },
  {
    id: 'viking', name: 'viking helmet', blurb: 'raids the paint',
    draw(p) {
      for (const s of [-1, 1]) {
        p.cap(s * 20 - 0.5, -94, s * 29 - 0.5, -101, 3.6, C.cream);
        p.cap(s * 29 - 0.5, -101, s * 31 - 0.5, -112, 2.4, C.cream);
        p.cap(s * 31 - 0.5, -112, s * 29 - 0.5, -117, 1.2, C.cream);
      }
      p.rim(C.cream, C.creamShade, 1, 1, 1);
      ellc(p, -0.5, -89, 23, 15, SILVER, -1e9, -90);
      p.rim(SILVER, SILVERS, 1, 0, 2);
      p.rect(-12, -103, 5, 2, '#ffffff');
      p.rect(-23, -95, 45, 4, '#c9a25a');
      p.rect(-23, -92, 45, 1, '#9a7a3e');
      for (let x = -19; x <= 18; x += 6) p.set(x, -94, C.goldLight);
      p.rect(-2, -104, 3, 9, '#c9a25a');
    },
  },
  {
    id: 'grad', name: 'grad cap', blurb: 'class of the king',
    draw(p) {
      ellc(p, -0.5, -90, 20, 9, HAT_DARK, -1e9, -90);
      for (let y = -105; y <= -98; y++) {
        const hw = 24 - Math.abs(y + 101.5) * 3.2;
        p.rect(Math.round(-0.5 - hw), y, Math.round(hw * 2), 1, y > -101 ? HAT_DARKS : HAT_DARK);
      }
      p.rect(-10, -104, 8, 1, HAT_DARKL);
      p.rect(-1, -103, 2, 2, C.gold);
      p.cap(0, -102, 17, -100, 0.6, C.gold);
      p.rect(17, -100, 1, 7, C.gold);
      p.rect(16, -94, 3, 5, C.gold);
      p.rect(18, -94, 1, 5, C.goldDeep);
    },
  },
  {
    id: 'beret', name: 'beret', blurb: 'a painter of jump shots',
    draw(p) {
      const B = '#d9475c';
      p.ell(-2.5, -97, 22, 7, B);
      p.ell(-16, -94, 9, 5, B);
      p.rim(B, '#a8344a', 0, 1, 2);
      p.rim(B, '#a8344a', 1, 0, 1);
      p.rect(-1, -106, 2, 3, B);
      p.rect(-14, -102, 7, 1, '#f27486');
    },
  },
  {
    id: 'cowboy', name: 'cowboy hat', blurb: 'the sheriff of the paint',
    draw(p) {
      const T = '#cf9a5c';
      const TS = '#a5733e';
      p.ell(-0.5, -94, 27, 4, T);
      p.ell(-25, -98, 5, 5, T);
      p.ell(24, -98, 5, 5, T);
      for (let y = -113; y <= -95; y++) { // the crown, pinched in at the top, with a dent
        const hw = (y < -110 ? 8 + (y + 113) : 11) + (y + 113) * 0.1;
        const x0 = Math.round(-0.5 - hw);
        const x1 = x0 + Math.round(hw * 2);
        if (y < -111) {
          p.rect(x0, y, -2 - x0, 1, T);
          p.rect(1, y, x1 - 1, 1, T);
        } else p.rect(x0, y, x1 - x0, 1, T);
      }
      p.rim(T, TS, 1, 0, 2);
      p.rim(T, TS, 0, 1, 1);
      p.rect(-13, -101, 25, 3, '#6b4a3c');
      p.rect(-10, -111, 3, 8, '#e8b87e');
    },
  },
  {
    id: 'pirate', name: 'pirate hat', blurb: 'steals every possession',
    draw(p) {
      for (let y = -113; y <= -92; y++) {
        const u = (y + 113) / 21;
        const hw = 13 + Math.sin(u * Math.PI * 0.6) * 13;
        p.rect(Math.round(-0.5 - hw), y, Math.round(hw * 2), 1, HAT_DARK);
      }
      for (const s of [-1, 1]) p.cap(s * 20 - 0.5, -100, s * 27 - 0.5, -108, 3, HAT_DARK);
      p.rim(HAT_DARK, HAT_DARKS, 1, 0, 2);
      for (let x = -26; x <= 25; x++) {
        const t = Math.abs(x + 0.5) / 26;
        p.set(x, Math.round(-97 - t * t * 11), C.gold);
      }
      p.art(-3, -108, ['.###.', '#.#.#', '#####', '.#.#.'], { '#': C.cream });
    },
  },
  {
    id: 'sprout', name: 'little sprout', blurb: 'still growing',
    draw(p, P, f) {
      p.cap(0, -96, 0, -105, 1, LEAF);
      p.ell(-5 - f, -107, 5.5, 2.6, LEAF);
      p.ell(5 + f, -109, 5.5, 2.6, LEAF);
      p.rim(LEAF, LEAFS, 0, 1, 1);
      p.rect(-8 - f, -108, 4, 1, '#a8f0a0');
      p.rect(3 + f, -110, 4, 1, '#a8f0a0');
    },
    frames: 2,
  },
  {
    id: 'bow', name: 'big bow', blurb: 'wrapped like a present',
    draw(p) {
      p.cap(-14, -96, -21, -89, 2, PINKS);
      p.cap(-14, -96, -9, -88, 2, PINKS);
      p.ell(-22, -101, 7.5, 6, PINK);
      p.ell(-6, -102, 7.5, 6, PINK);
      p.rim(PINK, PINKS, 1, 1, 1);
      p.ell(-14, -100, 3.4, 3.6, PINKS);
      p.rect(-25, -104, 3, 1, '#ffc2da');
      p.rect(-9, -105, 3, 1, '#ffc2da');
    },
  },
  {
    id: 'frog', name: 'froggy hat', blurb: 'ribbit, swish',
    draw(p) {
      const G = '#86d070';
      ellc(p, -0.5, -89, 23, 15, G, -1e9, -90);
      for (const s of [-1, 1]) p.ell(s * 10 - 0.5, -104, 6, 5.5, G);
      p.rim(G, '#5aa84e', 1, 0, 2);
      for (const s of [-1, 1]) {
        p.ell(s * 10 - 0.5, -104, 4, 3.6, WHITE);
        p.rect(Math.round(s * 10) - 1, -105, 2, 3, DK);
      }
      p.rect(-7, -94, 13, 1, '#4f8a44');
      p.rect(-8, -95, 1, 1, '#4f8a44');
      p.rect(6, -95, 1, 1, '#4f8a44');
      p.rect(-17, -96, 3, 2, '#f7a8b8');
      p.rect(14, -96, 3, 2, '#f7a8b8');
    },
  },
  {
    id: 'shroom', name: 'mushroom cap', blurb: 'power-up acquired',
    draw(p) {
      const M = '#e2505e';
      ellc(p, -0.5, -90, 26, 17, M, -1e9, -91);
      p.rim(M, '#b03a4c', 1, 0, 2);
      p.rect(-25, -92, 49, 2, C.cream);
      p.rect(-25, -91, 49, 1, C.creamShade);
      for (const [x, y, r] of [[-14, -99, 4], [3, -103, 4.5], [17, -96, 3.4], [-4, -95, 2.4]]) p.ell(x, y, r, r - 0.4, C.cream);
    },
  },
  {
    id: 'fire', name: 'on fire', blurb: 'too hot to guard',
    draw(p, P, f) {
      const tongues = f ? [[-15, -112], [-6, -121], [3, -116], [12, -124], [19, -109]] : [[-16, -108], [-7, -118], [2, -124], [11, -115], [18, -112]];
      for (const [x, y] of tongues) tri(p, x - 7, -92, x + 7, -92, x, y, '#ff7a3d');
      ellc(p, -0.5, -90, 20, 9, '#ff7a3d', -1e9, -90);
      for (const [x, y] of tongues) tri(p, x - 4, -93, x + 4, -93, x, y + 7, '#ffc24a');
      for (const [x, y] of tongues) tri(p, x - 2, -93, x + 2, -93, x, y + 13, '#fff1a8');
    },
    frames: 2,
  },
];

// ---- eyewear: a still piece over the eyes, plus a neon version for disco fever ----------------------------

/**
 * draw(p, neon). clear: the eyes show through (draw them first). glint: [x, y] of the sparkle in disco fever.
 */
const LENS_CORNERS = [[0, 0], [12, 0], [0, 8], [12, 8]];
const EYEWEAR = [
  { id: 'none', name: 'none', blurb: 'nothing between him and the rim' },
  {
    id: 'shades', name: 'sunglasses', blurb: 'too cool for the gym lights', glint: [12, -78],
    draw(p, neon) {
      for (const lx of [-16, 3]) {
        p.rect(lx, -75, 13, 9, neon ? '#1b1030' : '#2c2642');
        p.rect(lx, -70, 13, 4, neon ? '#6a3aa8' : '#4c4468');
        p.rect(lx + 2, -73, 4, 1, C.white);
        p.rect(lx + 2, -72, 2, 1, C.white);
        for (const [cx, cy] of LENS_CORNERS) p.set(lx + cx, -75 + cy, C.skin);
      }
      p.rect(-3, -72, 6, 2, '#1b1030');
      p.rect(-27, -72, 11, 1, '#1b1030');
      p.rect(16, -72, 11, 1, '#1b1030');
    },
  },
  {
    id: 'round', name: 'round specs', blurb: 'studies the tape', clear: true, glint: [13, -75],
    draw(p, neon) {
      const F = neon ? '#ff78c8' : C.gold;
      for (const cx of [-10.5, 10.5]) ring(p, cx, -69.5, 7.5, 7.5, 1.6, F);
      p.rect(-4, -72, 8, 1, F);
      p.rect(-27, -71, 10, 1, F);
      p.rect(17, -71, 10, 1, F);
      for (const cx of [-14, 7]) {
        p.rect(cx + 6, -74, 1, 2, '#ffffff');
      }
    },
  },
  {
    id: 'heart', name: 'heart shades', blurb: 'loves this game', glint: [14, -77],
    draw(p, neon) {
      const H = ['.###...###.', '#####.#####', '###########', '###########', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....'];
      for (const lx of [-17, 4]) {
        p.art(lx, -76, H, { '#': neon ? '#ff3fb8' : '#ff5f9e' });
        p.art(lx, -76, H.slice(0, 2), { '#': neon ? '#ff8fe0' : '#ff9cc4' });
        p.rect(lx + 2, -74, 2, 2, '#ffffff');
      }
      p.rect(-6, -73, 10, 1, neon ? '#ff3fb8' : '#ff5f9e');
      p.rect(-27, -73, 10, 1, '#1b1030');
      p.rect(15, -73, 12, 1, '#1b1030');
    },
  },
  {
    id: 'star', name: 'star shades', blurb: 'an all-star look', glint: [13, -80],
    draw(p, neon) {
      const S = ['......#......', '.....###.....', '....#####....', '#############', '.###########.', '..#########..', '...#######...', '..####.####..', '..###...###..', '.##.......##.'];
      for (const lx of [-17, 4]) {
        p.art(lx, -78, S, { '#': neon ? '#78ebe1' : '#ffd23f' });
        p.art(lx, -73, S.slice(5), { '#': neon ? '#3fb8c8' : '#f2a830' });
        p.rect(lx + 5, -75, 2, 2, '#ffffff');
      }
      p.rect(-4, -73, 8, 1, '#1b1030');
      p.rect(-27, -73, 10, 1, '#1b1030');
      p.rect(17, -73, 10, 1, '#1b1030');
    },
  },
  {
    id: 'goggles', name: 'swim goggles', blurb: 'ready for a pool party', glint: [12, -75],
    draw(p, neon) {
      const R = neon ? '#ff78c8' : '#5fd8cc';
      const L = neon ? '#7a3ad0' : '#6fb8f0';
      p.rect(-28, -73, 56, 3, R);
      for (const cx of [-10.5, 10.5]) {
        p.ell(cx, -70, 8, 6.5, R);
        p.ell(cx, -70, 6, 4.5, L);
        p.rect(Math.round(cx) - 3, -73, 3, 1, '#d8f4ff');
        p.rect(Math.round(cx) - 4, -72, 1, 1, '#d8f4ff');
      }
      p.rim(R, neon ? '#c84ea0' : '#3fae9e', 0, 1, 1);
    },
  },
  {
    id: 'visor', name: 'cyber visor', blurb: 'sees the play before it happens', glint: [15, -78],
    draw(p, neon) {
      const V = neon ? '#ff6fe0' : '#5ff0e8';
      p.rect(-29, -72, 58, 2, DK);
      p.rect(-21, -76, 41, 9, V);
      p.rect(-22, -75, 43, 7, V);
      p.rect(-20, -76, 39, 1, '#e6fffc');
      p.rect(-21, -70, 41, 3, neon ? '#c43fb0' : '#2fb6c4');
      p.rect(-18, -74, 6, 1, '#ffffff');
    },
  },
  {
    id: 'monocle', name: 'monocle', blurb: 'a distinguished baller', clear: true, glint: [14, -76],
    draw(p, neon) {
      const F = neon ? '#ff78c8' : C.gold;
      ring(p, 10.5, -69.5, 8, 8, 1.8, F);
      for (let i = 0; i < 6; i++) p.rect(17 + (i >> 1), -62 + i * 2, 1, 1, i % 2 ? (neon ? '#c84ea0' : C.goldDeep) : F);
      p.rect(14, -75, 1, 2, '#ffffff');
    },
  },
  {
    id: '3d', name: '3d glasses', blurb: 'the highlights pop out',
    draw(p, neon) {
      p.rect(-18, -76, 37, 11, C.cream);
      p.rect(-28, -73, 10, 2, C.cream);
      p.rect(19, -73, 9, 2, C.cream);
      p.rect(-16, -74, 12, 7, neon ? '#ff3f8f' : '#ef4a5e');
      p.rect(3, -74, 12, 7, neon ? '#3ff0ff' : '#3fc8e8');
      p.rect(-1, -70, 2, 5, C.skin);
      p.rect(-18, -66, 37, 1, C.creamShade);
      p.rect(-14, -73, 3, 1, '#ffa0b0');
      p.rect(5, -73, 3, 1, '#a8f4ff');
    },
  },
  {
    id: 'aviator', name: 'aviators', blurb: 'cleared for takeoff', glint: [12, -77],
    draw(p, neon) {
      const A = ['#############', '#############', '#############', '#############', '.###########.', '..#########..', '...#######...'];
      const F = neon ? '#ff78c8' : C.gold;
      for (const lx of [-17, 4]) {
        p.art(lx - 1, -76, A.map((r) => `#${r}#`), { '#': F });
        p.art(lx - 1, -69, ['.#############.', '..###########..', '....#######....'], { '#': F });
        p.art(lx, -75, A, { '#': neon ? '#8a3ad0' : '#c27a4a' });
        p.art(lx, -75, A.slice(0, 3), { '#': neon ? '#3a1a6a' : '#7a4434' });
        p.rect(lx + 2, -72, 3, 1, '#ffe0b0');
      }
      p.rect(-4, -76, 8, 1, F);
      p.rect(-4, -74, 8, 1, F);
      p.rect(-28, -75, 10, 1, F);
      p.rect(19, -75, 9, 1, F);
    },
  },
  {
    id: 'shutter', name: 'shutter shades', blurb: 'club lights, then the court', clear: true,
    draw(p, neon) {
      const S = neon ? '#ff6fe0' : '#ff7fb6';
      for (const lx of [-17, 4]) {
        for (let r = 0; r < 11; r += 2) p.rect(lx, -76 + r, 13, 1, S);
        p.rect(lx, -76, 1, 11, S);
        p.rect(lx + 12, -76, 1, 11, S);
      }
      p.rect(-4, -73, 8, 2, S);
      p.rect(-28, -73, 11, 1, S);
      p.rect(17, -73, 11, 1, S);
    },
  },
  {
    id: 'nerd', name: 'thick frames', blurb: 'knows every stat', clear: true, glint: [13, -76],
    draw(p, neon) {
      const F = neon ? '#7a3ad0' : DK;
      for (const lx of [-17, 4]) {
        p.rect(lx, -77, 13, 2, F);
        p.rect(lx, -65, 13, 2, F);
        p.rect(lx, -77, 2, 14, F);
        p.rect(lx + 11, -77, 2, 14, F);
        p.rect(lx + 9, -74, 1, 2, '#ffffff');
      }
      p.rect(-4, -73, 8, 3, C.cream);
      p.rect(-2, -73, 1, 3, C.creamShade);
      p.rect(1, -73, 1, 3, C.creamShade);
      p.rect(-28, -74, 11, 2, F);
      p.rect(17, -74, 11, 2, F);
    },
  },
  {
    id: 'pixel', name: '8-bit shades', blurb: 'deal with it', glint: [14, -77],
    draw(p, neon) {
      const B = neon ? '#2a1050' : '#1d1830';
      p.rect(-19, -75, 38, 3, B);
      for (const lx of [-17, 4]) {
        p.rect(lx, -72, 13, 2, B);
        p.rect(lx + 2, -70, 11, 2, B);
        p.rect(lx + 4, -68, 7, 2, B);
        p.rect(lx + 2, -72, 2, 2, neon ? '#ff78c8' : '#ffffff');
        p.rect(lx + 4, -70, 2, 2, neon ? '#78ebe1' : '#ffffff');
      }
      p.rect(-27, -75, 8, 2, B);
      p.rect(19, -75, 8, 2, B);
    },
  },
  {
    id: 'ski', name: 'ski goggles', blurb: 'fresh off the slopes', glint: [14, -78],
    draw(p, neon) {
      p.rect(-29, -74, 58, 4, neon ? '#ff78c8' : '#5fd8cc');
      p.rect(-22, -78, 43, 14, '#5a5272');
      p.rect(-23, -77, 45, 12, '#5a5272');
      p.rect(-20, -76, 39, 5, neon ? '#ff5fd2' : '#ffa35c');
      p.rect(-20, -71, 39, 5, neon ? '#7a3ad0' : '#ff6f9e');
      p.rect(-2, -67, 3, 2, '#5a5272');
      p.rect(-17, -75, 7, 1, '#fff1c0');
      p.rect(-18, -74, 2, 1, '#fff1c0');
    },
  },
  {
    id: 'cateye', name: 'cat-eye glasses', blurb: 'purr-fectly poised', clear: true, glint: [16, -79],
    draw(p, neon) {
      const F = neon ? '#ff6fe0' : '#ff7fb6';
      for (const [lx, s] of [[-17, -1], [4, 1]]) {
        p.rect(lx, -76, 13, 2, F);
        p.rect(lx, -65, 13, 1, F);
        p.rect(lx, -76, 1, 11, F);
        p.rect(lx + 12, -76, 1, 11, F);
        const wx = s < 0 ? lx - 2 : lx + 12;
        p.rect(wx, -78, 3, 2, F);
        p.rect(s < 0 ? wx : wx + 2, -79, 1, 1, F);
      }
      p.rect(-4, -73, 8, 1, F);
      p.rect(-27, -73, 8, 1, F);
      p.rect(19, -73, 8, 1, F);
    },
  },
];

// ---- shoes, socks, arm gear ---------------------------------------------------------------------------------

/** shape: 'low' | 'high' | 'boot' | 'slide' | 'slipper'; up (upper), upS (its shade), sole, tab (heel accent). */
const SHOES = [
  { id: 'classic', name: 'cream & purple', blurb: 'the originals', up: C.cream, upS: C.creamShade, sole: C.purple, tab: C.cream },
  { id: 'team', name: 'team colours', blurb: 'match the uniform', team: true },
  { id: 'black', name: 'blackout', blurb: 'stealth mode', up: DK, upS: DKS, sole: C.cream, tab: DKL },
  { id: 'gold', name: 'gold rush', blurb: 'shiny new kicks', up: C.gold, upS: C.goldDeep, sole: C.cream, tab: C.goldLight },
  { id: 'red', name: 'cherry red', blurb: 'stop-sign fast', up: RED, upS: REDS, sole: C.cream, tab: '#ffffff' },
  { id: 'pink', name: 'bubblegum', blurb: 'pop goes the crossover', up: PINK, upS: PINKS, sole: C.cream, tab: '#ffffff' },
  { id: 'mint', name: 'mint', blurb: 'fresh as the first day', up: MINT, upS: '#5fbf9e', sole: C.cream, tab: '#ffffff' },
  { id: 'sky', name: 'sky high', blurb: 'built to fly', up: SKY, upS: '#62a6e0', sole: C.cream, tab: '#ffffff' },
  { id: 'lava', name: 'lava', blurb: 'black with a red-hot sole', up: DK, upS: DKS, sole: RED, tab: RED },
  { id: 'panda', name: 'panda', blurb: 'black and white classic', up: C.cream, upS: C.creamShade, sole: DK, tab: DK },
  { id: 'galaxy', name: 'galaxy', blurb: 'stars on every step', up: '#43378c', upS: '#2f266a', sole: '#ff8fd0', tab: '#8fe8ff', specks: true },
  { id: 'volt', name: 'volt', blurb: 'can\'t miss them', up: '#c8f05a', upS: '#98c43a', sole: DK, tab: DK },
  { id: 'chrome', name: 'chrome', blurb: 'polished to a shine', up: SILVER, upS: SILVERS, sole: '#8f74c0', tab: '#ffffff' },
  { id: 'high', name: 'high-tops', blurb: 'ankles taken care of', shape: 'high', up: C.cream, upS: C.creamShade, sole: RED, tab: RED },
  { id: 'boots', name: 'work boots', blurb: 'built for the grind', shape: 'boot', up: '#c99a5c', upS: '#a5773e', sole: '#5a3f34', tab: C.cream },
  { id: 'slides', name: 'slides & socks', blurb: 'post-game comfort', shape: 'slide', up: DK, upS: DKS, sole: DK, tab: C.cream },
  { id: 'bunny', name: 'bunny slippers', blurb: 'straight from bed', shape: 'slipper', up: WHITE, upS: WHITES, sole: '#ffb8d0', tab: '#ff8fb0' },
];

/** t: where the sock starts on the shin (0 = knee, 1 = ankle); base: its top row in the standing pose. */
const SOCKS = [
  { id: 'crew', name: 'white crew', blurb: 'the standard', sides: [{ t: 0.55, top: -9, col: C.cream, shade: C.creamShade }] },
  { id: 'none', name: 'no-show', blurb: 'ankles out', sides: [null] },
  { id: 'tall', name: 'tall white', blurb: 'pulled all the way up', sides: [{ t: 0.15, top: -14, col: C.cream, shade: C.creamShade }] },
  { id: 'tube', name: 'tube socks', blurb: 'two stripes, old school', sides: [{ t: 0.15, top: -14, col: C.cream, shade: C.creamShade, stripes: true }] },
  { id: 'black', name: 'black crew', blurb: 'low-key', sides: [{ t: 0.55, top: -9, col: DK, shade: DKS }] },
  { id: 'team', name: 'team crew', blurb: 'colour-coordinated', team: true },
  { id: 'pink', name: 'pink crew', blurb: 'a pop at the ankle', sides: [{ t: 0.55, top: -9, col: PINK, shade: PINKS }] },
  { id: 'rainbow', name: 'rainbow', blurb: 'knee-high and loud', sides: [{ t: 0.15, top: -14, col: '#ff6f7d', shade: '#ff6f7d', rainbow: true }] },
  { id: 'odd', name: 'odd socks', blurb: 'on purpose. probably.', sides: [{ t: 0.55, top: -9, col: PINK, shade: PINKS }, { t: 0.55, top: -9, col: MINT, shade: '#5fbf9e' }] },
  { id: 'warmers', name: 'leg warmers', blurb: 'dance-class chic', sides: [{ t: 0.2, to: 0.9, top: -15, col: LILAC, shade: '#a48cd6', r: 4, rib: true }] },
];

/**
 * Arm gear, per arm (back, front): fore (a forearm sleeve), full (shoulder to wrist), band (wristband, bandS its
 * shade), watch, bangles, floatie, glove { col, shade, cuff, cuffS, size, mitt, metal }, rainbow.
 */
const ARMS = [
  { id: 'classic', name: 'sleeve & band', blurb: 'white sleeve, gold band', sides: [{ band: C.gold }, { fore: C.cream, foreS: C.creamShade }] },
  { id: 'bare', name: 'bare arms', blurb: 'nothing up his sleeves', sides: [{}, {}] },
  { id: 'bands', name: 'two bands', blurb: 'gold on both wrists', sides: [{ band: C.gold, bandS: C.goldDeep }, { band: C.gold, bandS: C.goldDeep }] },
  { id: 'sleeves', name: 'two sleeves', blurb: 'matching white sleeves', sides: [{ fore: C.cream, foreS: C.creamShade }, { fore: C.cream, foreS: C.creamShade }] },
  { id: 'black', name: 'black sleeve', blurb: 'murdered out', sides: [{ band: DK, bandS: DKS }, { fore: DK, foreS: DKS }] },
  { id: 'team', name: 'team sleeve', blurb: 'coordinated', team: true },
  { id: 'full', name: 'full sleeve', blurb: 'shoulder to wrist', sides: [{ band: C.gold }, { full: C.cream, fullS: C.creamShade }] },
  { id: 'watch', name: 'gold watch', blurb: 'always on time', sides: [{}, { watch: C.gold }] },
  { id: 'bangles', name: 'bangles', blurb: 'jingles on the jumper', sides: [{ bangles: [PINK, C.gold, MINT] }, { bangles: [SKY, C.gold, LILAC] }] },
  { id: 'gloves', name: 'boxing gloves', blurb: 'for brawl nights', sides: [{ glove: { col: RED, shade: REDS, cuff: C.cream, cuffS: C.creamShade, size: 6 } }, { glove: { col: RED, shade: REDS, cuff: C.cream, cuffS: C.creamShade, size: 6 } }] },
  { id: 'mitts', name: 'cartoon gloves', blurb: 'four fingers, all style', sides: [{ glove: { col: WHITE, shade: WHITES, cuff: WHITE, cuffS: WHITES, size: 5, mitt: true } }, { glove: { col: WHITE, shade: WHITES, cuff: WHITE, cuffS: WHITES, size: 5, mitt: true } }] },
  { id: 'floaties', name: 'floaties', blurb: 'safety first', sides: [{ floatie: '#ff9a5c' }, { floatie: '#ff9a5c' }] },
  { id: 'rainbow', name: 'rainbow sleeve', blurb: 'a stripe for every win', sides: [{ band: '#7fe0a0', bandS: '#5fbf80' }, { rainbow: true }] },
  { id: 'gauntlets', name: 'gauntlets', blurb: 'armoured for the paint', sides: [{ glove: { col: SILVER, shade: SILVERS, cuff: SILVER, cuffS: SILVERS, size: 5, metal: true } }, { glove: { col: SILVER, shade: SILVERS, cuff: SILVER, cuffS: SILVERS, size: 5, metal: true } }] },
];

// ---- extras: worn on the back (drawn live, behind him) or round the neck (still) ----------------------------

const EXTRAS = [
  { id: 'none', name: 'nothing', blurb: 'travels light' },
  {
    id: 'chain', name: 'gold chain', blurb: 'a little crown on a chain',
    neck(p) {
      for (let x = -11; x <= 10; x++) {
        const t = (x + 0.5) / 11;
        const y = Math.round(-35 - t * t * 10);
        p.rect(x, y, 1, 2, (x & 1) ? C.goldDeep : C.goldLight);
      }
      p.art(-4, -36, ['#.#.#', '#####', '#####', '.###.'], { '#': C.gold });
      p.rect(-4, -34, 5, 1, C.goldDeep);
      p.rect(-3, -36, 3, 1, C.goldLight);
      p.set(-2, -35, C.rose);
    },
  },
  {
    id: 'medal', name: 'gold medal', blurb: 'first place, again',
    neck(p) {
      p.cap(-8, -46, -2, -33, 1.6, '#5f8fe0');
      p.cap(7, -46, 1, -33, 1.6, RED);
      p.ell(-0.5, -30, 4.6, 4.6, C.gold);
      p.rim(C.gold, C.goldDeep, 1, 1, 1);
      p.art(-3, -32, ['..#..', '#####', '.###.', '.#.#.'], { '#': C.goldLight });
    },
  },
  {
    id: 'cape', name: 'royal cape', blurb: 'every king needs one',
    back(p, F, P) {
      const top = -46 + F.sink;
      const bot = -8 + F.sink;
      const sway = 2 + Math.max(0, F.lean) + (F.bounce > 0.5 ? 1 : 0);
      for (let y = top; y <= bot; y++) {
        const u = (y - top) / (bot - top);
        const hw = 12 + u * 9;
        const cx = F.tl - u * u * sway - 0.5;
        const wave = y >= bot - 1 && Math.floor((cx + 40 + (y - top)) / 4) % 2 ? 1 : 0;
        if (y === bot && wave) continue;
        p.rect(Math.round(cx - hw), y, Math.round(hw * 2), 1, y >= bot - 2 ? P.a : P.b);
      }
      for (const s of [-1, 1]) tri(p, F.tl + s * 9 - 0.5, -44 + F.sink, F.tl + s * 18 - 0.5, -46 + F.sink, F.tl + s * 24 - 0.5, -56 + F.sink, P.b);
      p.rim(P.b, P.bS, 1, 0, 3);
    },
  },
  {
    id: 'scarf', name: 'cozy scarf', blurb: 'for outdoor courts in winter',
    neck(p, P) {
      p.rect(-14, -46, 28, 5, P.b);
      p.rect(-13, -47, 26, 1, P.b);
      p.rect(-11, -42, 7, 15, P.b);
      for (let y = -46; y <= -28; y += 4) over(p, -14, y, 28, 2, P.a);
      p.rect(-4, -42, 18, 1, P.bS);
      p.rect(-11, -28, 7, 3, P.b);
      for (let x = -11; x < -4; x += 2) p.rect(x, -25, 1, 2, P.a);
      p.rim(P.b, P.bS, 1, 0, 1);
    },
  },
  {
    id: 'wings', name: 'angel wings', blurb: 'heavenly hang time',
    back(p, F) {
      const up = F.bounce > 0.5 ? -2 : 0;
      for (const s of [-1, 1]) {
        const x = F.tl + s * 25 - 0.5;
        const y = -55 + F.sink + up;
        p.ell(x, y, 16, 10, WHITE);
        p.ell(F.tl + s * 13 - 0.5, -48 + F.sink, 8, 7, WHITE);
        for (let i = 0; i < 4; i++) p.ell(x + s * (i * 5 - 10), y + 8 - i, 3.4, 4.6 - i * 0.3, WHITE);
        for (let i = 0; i < 3; i++) p.rect(Math.round(x + s * (i * 5 - 7)) - 1, y + 4 - i, 2, 4, WHITES);
      }
      p.rim(WHITE, WHITES, 0, 1, 1);
    },
  },
  {
    id: 'fairy', name: 'fairy wings', blurb: 'float like a butterfly',
    back(p, F) {
      const up = F.bounce > 0.5 ? -2 : 0;
      for (const s of [-1, 1]) {
        p.ell(F.tl + s * 24 - 0.5, -62 + F.sink + up, 12, 12, '#ffb8dc');
        p.ell(F.tl + s * 20 - 0.5, -38 + F.sink, 9, 8, '#a8f0d8');
        p.ell(F.tl + s * 26 - 0.5, -64 + F.sink + up, 6, 6, '#ffe0f0');
        p.ell(F.tl + s * 21 - 0.5, -38 + F.sink, 4, 4, '#dcfff2');
      }
      p.rim('#ffb8dc', '#ff8fc4', 0, 1, 2);
      p.rim('#a8f0d8', '#72d4b4', 0, 1, 2);
    },
  },
  {
    id: 'towel', name: 'towel', blurb: 'sweat is earned',
    neck(p, P) {
      p.rect(-15, -47, 9, 21, WHITE);
      p.rect(-14, -48, 7, 1, WHITE);
      p.rim(WHITE, WHITES, 1, 0, 1);
      p.rect(-15, -32, 9, 2, P.b);
      p.rect(-15, -29, 9, 1, P.b);
      p.rect(-13, -47, 1, 13, WHITES);
      for (let x = -15; x < -6; x += 2) p.rect(x, -26, 1, 1, WHITES);
    },
  },
  {
    id: 'lei', name: 'flower lei', blurb: 'aloha from the arena',
    neck(p) {
      const cols = [PINK, MINT, LILAC, '#ff9a5c', SKY];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const x = -13 + t * 25;
        const y = -45 + Math.sin(t * Math.PI) * 10;
        p.ell(x, y, 3.1, 3.1, cols[i % 5]);
      }
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        p.set(Math.round(-13 + t * 25 - 0.5), Math.round(-45 + Math.sin(t * Math.PI) * 10 - 0.5), C.rose);
      }
    },
  },
  {
    id: 'bowtie', name: 'bow tie', blurb: 'business on top',
    neck(p, P) {
      p.art(-7, -43, ['##.......##', '####...####', '###########', '###########', '####...####', '##.......##'], { '#': P.b });
      p.rim(P.b, P.bS, 0, 1, 1);
      p.rect(-3, -42, 4, 4, P.bL);
    },
  },
  {
    id: 'tail', name: 'kitty tail', blurb: 'mochi taught him',
    back(p, F) {
      const sw = F.bounce > 0.5 ? 2 : 0;
      const x0 = F.tl - 11;
      const y0 = -23 + F.sink;
      p.cap(x0, y0, x0 - 9, y0 - 2, 2.4, C.cream);
      p.cap(x0 - 9, y0 - 2, x0 - 15, y0 - 9, 2.4, C.cream);
      p.cap(x0 - 15, y0 - 9, x0 - 14 + sw, y0 - 18, 2.4, C.cream);
      p.cap(x0 - 14 + sw, y0 - 18, x0 - 12 + sw * 2, y0 - 21, 2.4, C.peach);
      p.rim(C.cream, C.creamShade, 0, 1, 1);
    },
  },
  {
    id: 'balloon', name: 'balloon', blurb: 'tied to his wrist',
    back(p, F) {
      const [hx, hy] = F.hdB;
      const bx = Math.min(hx - 8, -42) + (F.bounce > 0.5 ? -1 : 0);
      const by = Math.max(-128, Math.min(hy - 34, -62));
      p.ell(bx, by, 7.5, 8.5, '#ff6f9e');
      p.rim('#ff6f9e', '#d84a7c', 1, 1, 2);
      p.rect(Math.round(bx) - 4, Math.round(by) - 5, 2, 3, '#ffc0d8');
      tri(p, bx - 2, by + 10.5, bx + 2, by + 10.5, bx, by + 7, '#d84a7c');
      F.string = [hx, hy, bx, by + 10];
    },
  },
  {
    id: 'jetpack', name: 'jetpack', blurb: 'for the really big dunks',
    neck(p) {
      p.rect(-10, -46, 3, 17, DK);
      p.rect(7, -46, 3, 17, DK);
      p.rect(-10, -33, 20, 3, DK);
      p.rect(-2, -34, 4, 5, SILVER);
    },
    back(p, F) {
      for (const s of [-1, 1]) {
        const x = F.tl + s * 17 - 0.5;
        const y = -38 + F.sink;
        p.ell(x, y - 9, 5, 4.5, RED);
        p.rect(Math.round(x - 5), y - 9, 10, 17, SILVER);
        p.rect(Math.round(x - 5), y - 2, 10, 2, RED);
        p.rect(Math.round(x - 3), y + 8, 6, 3, DK);
        if (F.lift > 1) {
          const f = F.bounce > 0.5 ? 2 : 0;
          tri(p, x - 3.5, y + 11, x + 3.5, y + 11, x, y + 22 + f, '#ff9a3d');
          tri(p, x - 1.5, y + 11, x + 1.5, y + 11, x, y + 17 + f, '#fff1a8');
        }
      }
      p.rim(SILVER, SILVERS, 1, 0, 2);
    },
  },
  {
    id: 'satchel', name: 'messenger bag', blurb: 'snacks for the bench',
    neck(p) {
      p.cap(10, -46, -10, -28, 1.2, '#7a5040');
      p.rect(-20, -31, 12, 10, '#c98b55');
      p.rect(-20, -31, 12, 4, '#a86c3e');
      p.rect(-20, -22, 12, 1, '#a86c3e');
      p.rect(-15, -28, 2, 2, C.gold);
    },
  },
  {
    id: 'whistle', name: 'coach\'s whistle', blurb: 'player-coach energy',
    neck(p) {
      p.cap(-8, -46, -2, -35, 0.9, RED);
      p.cap(7, -46, 1, -35, 0.9, RED);
      p.ell(-1, -31.5, 4, 3.5, SILVER);
      p.rect(1, -35, 6, 3, SILVER);
      p.rim(SILVER, SILVERS, 0, 1, 1);
      p.rect(-2, -32, 2, 2, DK);
      p.rect(-3, -34, 2, 1, '#ffffff');
    },
  },
];

// ---- the categories, in locker-room order -------------------------------------------------------------------

export const ART = {
  outfit: OUTFITS,
  colors: COLORWAYS,
  number: NUMBERS,
  headwear: HEADWEAR,
  headband: HEADBANDS,
  hair: HAIRS,
  beard: BEARDS,
  eyewear: EYEWEAR,
  arms: ARMS,
  shoes: SHOES,
  socks: SOCKS,
  extra: EXTRAS,
};

const NAMES = {
  outfit: 'outfit', colors: 'colours', number: 'number', headwear: 'headwear', headband: 'headband', hair: 'hair',
  beard: 'beard', eyewear: 'eyewear', arms: 'arm gear', shoes: 'shoes', socks: 'socks', extra: 'extra',
};

/** [{ id, name, options: [{ id, name, blurb }] }]: what the locker room lists. The first option is the default. */
export const CATEGORIES = Object.keys(ART).map((id) => ({
  id, name: NAMES[id], options: ART[id].map(({ id: oid, name, blurb }) => ({ id: oid, name, blurb })),
}));

export { resolvePalette, setNumber };
