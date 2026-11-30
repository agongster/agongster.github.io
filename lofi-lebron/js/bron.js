// bron.js — chibi LeBron himself: the body, the face, every pose, and what he is wearing.
//
// He is rasterised fresh every frame into one buffer, part by part (whatever hangs off his back, back arm,
// legs, shorts, top, things round his neck, head, hat, front arm), each part getting its own ink outline
// before it is laid over the rest. What he wears comes from wardrobe.js: the still pieces (head, torso, hat,
// glasses, neckwear) are baked into pixel lists when the look changes; sleeves, trousers, socks, shoes and
// capes follow his limbs and are drawn live from the tables worked out in setLook.

import { C, INK, Pix, clamp, lerp, mix, blit } from './art.js';
import { CATEGORIES, ART, stamp, bake, resolvePalette, setNumber } from './wardrobe.js';

const EYE = ['..#####..', '.#######.', '#########', '#ww######', '#www#####', '#ww######', '#########', '####bb###', '###bbbbw#', '##bbbbbb#', '.#bbbbb#.', '..#####..'];
const EYE_HYPE = ['..#####..', '.###w###.', '###www###', '##wwwww##', '###www###', '####w####', '#########', '####bb###', '###bbbbw#', '##bbbbbb#', '.#bbbbb#.', '..#####..'];
const EYE_HAPPY = ['..#####..', '.##...##.', '##.....##', '#.......#'];
const EYE_SAD = ['##.....', '.###...', '...###.', '.###...', '##.....'];
const MOUTH_CALM = ['#..##..#', '.##..##.'];
const MOUTH_OPEN = ['##########', '#rrrrrrrr#', '.#rrrrrr#.', '.#rrttrr#.', '..#tttt#..', '...####...'];
const MOUTH_SAD = ['.####.', '#....#'];
const MOUTH_SMIRK = ['.......#', '#.....#.', '.#####..'];
const DROP = ['..b..', '.bbb.', 'bbbbb', 'bwbbb', 'bbbbb', '.bbb.'];
const EYE_PAL = { '#': '#2a1832', w: C.white, b: '#8f5836' };
const MOUTH_PAL = { '#': INK, r: '#7c2f43', t: C.rose };

// shoes, side on, toes to the right: w the upper, t the heel tab, p the sole, f the foot (sock or skin),
// e the bunny's ears, k its eye, n its nose. y0 is the row of the top line relative to a low sneaker's.
const SHOE_ART = {
  low: { y0: 0, rows: ['..wwwww.....', '.wwwwwwww...', 'ttwwwwwwwww.', 'twwwwwwwwwww', 'pppppppppppp'] },
  high: { y0: -3, rows: ['.tttttt.....', '.wwwwww.....', '.wwwwww.....', '.wwwwwww....', '.wwwwwwww...', 'ttwwwwwwwww.', 'twwwwwwwwwww', 'pppppppppppp'] },
  boot: { y0: -2, rows: ['.wwwwwww....', '.wwtwwww....', '.wwwtwwwww..', 'wwwwwwwwwww.', 'wwwwwwwwwwww', 'wwwwwwwwwwww', 'pppppppppppp'] },
  slide: { y0: 0, rows: ['..fffff.....', '.ffwwwwwf...', 'fffwwwwwwff.', 'pppppppppppp', 'pppppppppppp'] },
  slipper: { y0: -4, rows: ['.......ee.ee.', '.......ei.ei.', '.......ei.ei.', '..wwwwwwwwww.', '.wwwwwwwwwwww', 'wwwwwwwwwkwww', 'wwwwwwwwwwwwn', 'ppppppppppppp'] },
};

// ---- what he is wearing ---------------------------------------------------------------------------------

/**
 * The wardrobe: one entry per thing about him that the player can change, in the order the locker room
 * lists them. [{ id, name, options: [{ id, name, blurb }] }] — the first option of each is the default.
 */
export const WARDROBE = CATEGORIES;

let LOOK = {};
let KIT = null; // everything the draw path needs for the current look, worked out once in setLook
const baked = new Map();

/** Dress him. look = { [category id]: option id }; anything missing or unknown means that category's default. */
export function setLook(look = {}) {
  LOOK = {};
  for (const cat of WARDROBE) {
    const id = look?.[cat.id];
    LOOK[cat.id] = cat.options.some((o) => o.id === id) ? id : cat.options[0].id;
  }
  KIT = dress(LOOK);
}

const option = (cat, id) => ART[cat].find((o) => o.id === id) ?? ART[cat][0];

function memo(key, make) {
  let v = baked.get(key);
  if (!v) {
    if (baked.size > 600) baked.clear();
    baked.set(key, (v = make()));
  }
  return v;
}

/** Work a look out into stamps and tables. */
function dress(L) {
  const cw = option('colors', L.colors);
  const P = resolvePalette(cw);
  const outfit = option('outfit', L.outfit);
  const number = option('number', L.number);
  const hat = option('headwear', L.headwear);
  const band = option('headband', L.headband);
  const hair = option('hair', L.hair);
  const beard = option('beard', L.beard);
  const eye = option('eyewear', L.eyewear);
  const arms = option('arms', L.arms);
  const shoes = option('shoes', L.shoes);
  const socks = option('socks', L.socks);
  const extra = option('extra', L.extra);

  const num = (flip) => (p, y, col, border) => setNumber(p, number.glyphs, 0, y, col, flip, border);
  const torso = [false, true].map((flip) => memo(`torso.${outfit.id}.${cw.id}.${number.id}.${flip}`, () => bake((p) => outfit.torso(p, P, num(flip)))));
  const lower = outfit.lower ? memo(`lower.${outfit.id}.${cw.id}`, () => bake((p) => outfit.lower(p, P))) : null;
  const pants = outfit.pants ? outfit.pants(P) : null;
  const seat = pants ? memo(`seat.${outfit.id}.${cw.id}`, () => bake((p) => drawSeat(p, pants))) : null;
  const sleeve = outfit.sleeve ? outfit.sleeve(P) : null;
  const head = memo(`head.${hair.id}.${beard.id}.${band.id}.${band.team ? cw.id : ''}`, () => bake((p) => buildHead(p, hair, beard, band, P)));
  const hats = hat.draw ? Array.from({ length: hat.frames ?? 1 }, (_, f) => memo(`hat.${hat.id}.${cw.id}.${f}`, () => bake((p) => hat.draw(p, P, f)))) : null;
  const eyes = eye.draw ? [0, 1].map((n) => memo(`eye.${eye.id}.${n}`, () => bake((p) => eye.draw(p, !!n)))) : null;
  const neck = extra.neck ? memo(`neck.${extra.id}.${cw.id}`, () => bake((p) => extra.neck(p, P))) : null;

  const gear = arms.team
    ? [{ band: P.b, bandS: P.bS }, { fore: P.a, foreS: P.aS, foreBand: P.b }]
    : arms.sides;
  const shoe = shoes.team ? { up: P.a, upS: P.aS, sole: P.b, tab: P.b } : shoes;
  const sockSides = socks.team ? [{ t: 0.55, top: -9, col: P.a, shade: P.aS }] : socks.sides;
  const sockPair = [sockSides[0], sockSides[1] ?? sockSides[0]];

  // the shading passes each moving part needs, decided now so the draw path just runs down a list
  const armRims = [0, 1].map((side) => {
    const G = gear[side];
    const r = [[C.skin, C.skinShade]];
    if (G.foreS) r.push([G.fore, G.foreS]);
    if (G.fullS) r.push([G.full, G.fullS]);
    if (sleeve) r.push([sleeve.col, sleeve.shade], [sleeve.cuff, sleeve.cuffS]);
    if (G.bandS) r.push([G.band, G.bandS]);
    if (G.glove) r.push([G.glove.col, G.glove.shade], [G.glove.cuff, G.glove.cuffS]);
    if (G.floatie) r.push([G.floatie, '#e06e45']);
    return dedupe(r);
  });
  const legRims = [];
  for (const s of sockPair) if (s) legRims.push([s.col, s.shade]);
  legRims.push([shoe.up, shoe.upS]);
  if (pants) legRims.push([pants.col, pants.shade], [pants.cuff, pants.cuffS]);

  return {
    P, outfit, torso, lower, pants, seat, sleeve, head, hats, eye: eyes ? { s: eyes, def: eye } : null, neck,
    back: extra.back ?? null, gear, shoe, socks: sockPair, armRims, legRims: dedupe(legRims),
    hatUp: hair.up ?? 0, shoeArt: SHOE_ART[shoe.shape ?? 'low'],
  };
}

function dedupe(list) {
  const seen = new Set();
  return list.filter(([a, b]) => a && b && a !== b && !seen.has(a) && seen.add(a));
}

// ---- the head: baked once per hair, beard and headband ----------------------------------------------------

const TMP = new Pix(136, 176, 68, 158);

function buildHead(p, hair, beard, band, P) {
  const SK = C.skin;
  const H = hair.col;
  const B = beard.col;
  p.ell(-27.5, -67.5, 5, 5, SK); // ears
  p.ell(27.5, -67.5, 5, 5, SK);
  p.ell(0, -70.5, 28, 26.5, SK);
  p.rim(SK, C.skinShade, 1, 0, 2);
  p.rect(-31, -69, 2, 4, C.skinShade);
  p.rect(29, -69, 2, 4, C.skinShade);
  if (hair.behind || beard.bushy) { // hair outside his round head, tucked in behind it
    TMP.clear();
    hair.behind?.(TMP, H);
    if (beard.bushy) {
      TMP.ell(-0.5, -62, 31, 18, B.base);
      TMP.ell(-0.5, -49, 13, 6, B.base);
    }
    for (let y = TMP.y0; y <= TMP.y1; y++) {
      for (let x = TMP.x0; x <= TMP.x1; x++) {
        const v = TMP.d[y * TMP.w + x];
        if (!v) continue;
        const lx = x - TMP.ox;
        const ly = y - TMP.oy;
        if (!p.get(lx, ly)) p.put(lx + p.ox, ly + p.oy, v);
      }
    }
  }
  const face = (x, y) => ((x + 0.5) / 25.5) ** 2 + ((y + 0.5 + 76) / 25) ** 2 <= 1;
  for (let y = -97; y <= -44; y++) {
    for (let x = -28; x < 28; x++) {
      const dx = (x + 0.5) / 28;
      const dy = (y + 0.5 + 70.5) / 26.5;
      if (dx * dx + dy * dy > 1) continue;
      const top = -89 + Math.round(dx * dx * 3); // the headband dips toward the ears
      if (band.fill) {
        if (y < top - 1) p.set(x, y, hair.dome(x, y, H) ?? SK);
        else if (y === top - 1 || y === top + 6) p.set(x, y, INK);
        else if (y < top + 6) p.set(x, y, band.fill(x, y - top, P));
        else if (!face(x, y)) p.set(x, y, beard.has(x, y) ? B.base : SK); // sideburns running down into the beard
        else if (y === top + 7) p.set(x, y, C.skinShade); // the band's shadow on the forehead
      } else if (y < top + 1) p.set(x, y, hair.dome(x, y, H) ?? SK);
      else if (y === top + 1 && hair.dome(x, y, H) !== C.skin) p.set(x, y, H.lo); // a soft hairline
      else if (!face(x, y) && beard.has(x, y)) p.set(x, y, y < -76 ? H.base : B.base);
    }
  }
  // hair and beard: a darker underside and a soft lit edge where the beard meets the left cheek
  for (const c of new Set([H, B])) {
    p.rim(c.base, c.lo, 1, 0, 2);
    p.rim(c.base, c.lo, 0, 1, 2);
  }
  for (let y = -70; y <= -50; y++) {
    for (let x = -24; x < 0; x++) {
      if (p.is(x, y, B.base) && (p.is(x + 1, y, SK) || p.is(x, y - 1, SK))) p.set(x, y, B.hi);
    }
  }
  if (beard.fleck) {
    for (let y = -76; y <= -44; y++) for (let x = -28; x < 28; x++) if (p.is(x, y, B.base) && (x * 3 + y * 5) % 7 === 0) p.set(x, y, beard.fleck);
  }
  hair.front?.(p, H);
  if (band.stud) p.rect(-1, -87, 3, 3, band.stud); // a little badge on the band
  if (band.tails) { // a bandana's knot, round the back
    for (const [x, y, w] of [[-33, -86, 6], [-35, -84, 5], [-34, -82, 3]]) p.rect(x, y, w, 2, band.tails);
    p.rect(-32, -88, 3, 2, band.tails);
  }
  p.rect(-19, -62, 5, 2, '#e07a86'); // blush
  p.rect(14, -62, 5, 2, '#e07a86');
}

/** The trousers' seat, drawn with the legs so the two run into each other with no seam. */
function drawSeat(p, T) {
  p.rect(-13, -27, 26, 10, T.seat ?? T.col);
  if (T.seatS) p.rim(T.seat, T.seatS, 0, 1, 1);
  if (T.dots) for (let y = -26; y < -18; y += 4) for (let x = -12 + ((y >> 2) & 1) * 3; x < 12; x += 6) p.rect(x, y, 2, 2, T.dots);
}

// ---- the buffer and its layers ----------------------------------------------------------------------------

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

/** Shift a stamp layer: the still pieces move with the body without being redrawn. */
let stampNow = null;
const stampLayer = (p) => stamp(p, stampNow);
function layerStamp(s, dy = 0, dx = 0) {
  if (!s) return;
  stampNow = s;
  layer(stampLayer, dy, dx);
}

// a point t of the way from a to b, without making an array
const at = (a, b, t, i) => a[i] + (b[i] - a[i]) * t;

/** hand: 'fist' | 'finger' (pointing on along the forearm) | 'palm' (open, fingers up) | 'none'. side: 0 back, 1 front. */
function arm(p, sh, el, hd, side, hand = 'fist') {
  const G = KIT.gear[side];
  const S = KIT.sleeve;
  const long = S?.len === 'long';
  const ex = el[0];
  const ey = el[1];
  const hx = hd[0];
  const hy = hd[1];
  const fx = (t) => ex + (hx - ex) * t;
  const fy = (t) => ey + (hy - ey) * t;
  p.cap(sh[0], sh[1], ex, ey, 3.4, C.skin);
  p.cap(ex, ey, hx, hy, 3.4, C.skin);
  if (!long) { // gear that a long sleeve would hide
    if (G.full) {
      p.cap(sh[0], sh[1], ex, ey, 3.4, G.full);
      p.cap(ex, ey, fx(0.72), fy(0.72), 3.4, G.full);
    }
    if (G.fore) {
      p.cap(fx(0.1), fy(0.1), fx(0.72), fy(0.72), 3.4, G.fore); // arm sleeve
      if (G.foreBand) p.cap(fx(0.1), fy(0.1), fx(0.2), fy(0.2), 3.6, G.foreBand);
    }
    if (G.rainbow) {
      const cols = ['#ff6f7d', '#ffa35c', '#ffe066', '#7fe0a0', '#6fb8ff'];
      for (let i = 0; i < 5; i++) p.cap(fx(0.08 + i * 0.13), fy(0.08 + i * 0.13), fx(0.17 + i * 0.13), fy(0.17 + i * 0.13), 3.5, cols[i]);
    }
  }
  if (S) {
    if (S.len === 'short') {
      const tx = at(sh, el, S.to, 0);
      const ty = at(sh, el, S.to, 1);
      p.cap(sh[0], sh[1], tx, ty, S.r, S.col);
      p.cap(at(sh, el, S.to - 0.16, 0), at(sh, el, S.to - 0.16, 1), tx, ty, S.r + 0.2, S.cuff);
      if (S.dots) p.ell(at(sh, el, S.to * 0.45, 0), at(sh, el, S.to * 0.45, 1), 1.3, 1.3, S.dots);
    } else {
      p.cap(sh[0], sh[1], ex, ey, S.r, S.col);
      p.cap(ex, ey, fx(S.to), fy(S.to), S.r, S.col);
      const cl = S.cuffLen ?? 0.26;
      p.cap(fx(S.to - cl), fy(S.to - cl), fx(S.to), fy(S.to), S.cuffR ?? S.r + 0.3, S.cuff);
      if (S.stripes) p.cap(fx(S.to - cl * 0.55), fy(S.to - cl * 0.55), fx(S.to - cl * 0.35), fy(S.to - cl * 0.35), (S.cuffR ?? S.r + 0.3) + 0.1, S.cuffS);
      if (S.band) p.cap(at(sh, el, 0.82, 0), at(sh, el, 0.82, 1), fx(0.14), fy(0.14), S.r + 0.3, S.band);
      if (S.stripe) p.cap(at(sh, el, 0.15, 0), at(sh, el, 0.15, 1), at(sh, el, 0.6, 0), at(sh, el, 0.6, 1), S.r + 0.2, S.stripe);
    }
  }
  const wrist = long ? (S.cuffR ?? S.r + 0.3) + 0.3 : 3.4;
  if (G.band) p.cap(fx(0.55), fy(0.55), fx(0.82), fy(0.82), wrist, G.band); // a wristband
  if (G.watch) {
    p.cap(fx(0.4), fy(0.4), fx(0.62), fy(0.62), wrist, '#5a4a6a');
    p.ell(fx(0.5), fy(0.5) - 1, 3.2, 3.2, G.watch);
    p.rect(Math.floor(fx(0.5)) - 1, Math.floor(fy(0.5)) - 2, 2, 2, C.cream);
  }
  if (G.bangles) for (let i = 0; i < 3; i++) p.cap(fx(0.42 + i * 0.08), fy(0.42 + i * 0.08), fx(0.46 + i * 0.08), fy(0.46 + i * 0.08), wrist + 0.4, G.bangles[i]);
  if (G.floatie) {
    const cx = at(sh, el, 0.6, 0);
    const cy = at(sh, el, 0.6, 1);
    p.ell(cx, cy, 5.4, 5.4, G.floatie);
    p.ell(cx, cy - 1, 5.4, 1.6, '#fff3dc', G.floatie);
    p.set(Math.floor(cx) - 2, Math.floor(cy) - 3, '#ffffff');
  }
  if (G.glove) glove(p, G.glove, hx, hy, ex, ey, hand);
  else if (hand === 'palm') { // an open hand held up: three fingers and a thumb, split by ink
    palm(p, hx, hy, C.skin);
  } else if (hand !== 'none') {
    p.ell(hx, hy, 4.7, 4.7, C.skin);
  }
  if (hand === 'finger' && !G.glove) { // the index finger carries on the line of the forearm
    const len = Math.hypot(hx - ex, hy - ey) || 1;
    const ux = (hx - ex) / len;
    const uy = (hy - ey) / len;
    p.cap(hx + ux * 3, hy + uy * 3, hx + ux * 8.5, hy + uy * 8.5, 1.3, C.skin);
  }
  const rims = KIT.armRims[side];
  for (let i = 0; i < rims.length; i++) p.rim(rims[i][0], rims[i][1], 0, 1, 1);
}

function palm(p, hx, hy, col) {
  hx = Math.round(hx);
  hy = Math.round(hy);
  p.ell(hx + 0.5, hy + 0.5, 4.5, 4.2, col);
  p.rect(hx - 3, hy - 8, 2, 5, col);
  p.rect(hx, hy - 9, 2, 6, col);
  p.rect(hx + 3, hy - 8, 2, 5, col);
  p.rect(hx - 6, hy - 3, 2, 3, col);
}

/** Gloves: boxing gloves, cartoon mitts, or armour, in place of the hand. */
function glove(p, g, hx, hy, ex, ey, hand) {
  const len = Math.hypot(hx - ex, hy - ey) || 1;
  const ux = (hx - ex) / len;
  const uy = (hy - ey) / len;
  if (g.metal) p.cap(ex + ux * 2, ey + uy * 2, hx - ux * 3, hy - uy * 3, 3.9, g.col); // a plated forearm
  p.cap(hx - ux * 5.5, hy - uy * 5.5, hx - ux * 3, hy - uy * 3, g.mitt ? 4.4 : 4.2, g.cuff);
  if (hand === 'none') return;
  if (g.mitt && hand === 'palm') palm(p, hx, hy, g.col);
  else {
    p.ell(hx + ux, hy + uy, g.size, g.size, g.col);
    if (!g.mitt && !g.metal) p.ell(hx - uy * 3.5, hy + ux * 3.5 - 1, 2.4, 2.4, g.col); // the thumb
    p.rect(Math.round(hx + ux) - 2, Math.round(hy + uy) - Math.round(g.size) + 1, 2, 1, '#ffffff');
  }
  if (hand === 'finger') p.cap(hx + ux * 4, hy + uy * 4, hx + ux * 9.5, hy + uy * 9.5, 1.6, g.col);
}

/** Just the two hands, for poses where they come round in front of the head. */
function fists(p, a, b) {
  const G = KIT.gear;
  for (let i = 0; i < 2; i++) {
    const h = i ? b : a;
    const g = G[i].glove;
    if (g) p.ell(h[0], h[1], g.size, g.size, g.col);
    else p.ell(h[0], h[1], 4.7, 4.7, C.skin);
  }
  p.rim(C.skin, C.skinShade, 0, 1, 1);
  p.rim(C.skin, C.skinShade, 1, 0, 1);
  for (let i = 0; i < 2; i++) if (G[i].glove) p.rim(G[i].glove.col, G[i].glove.shade, 0, 1, 1);
}

function head(p, mood, blink, shades, glint) {
  stamp(p, KIT.head);
  const SK = C.skin;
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

  const ew = KIT.eye;
  if (shades && !sad && !ew) { // disco fever's neon shades, when he has none of his own
    for (const lx of [-16, 3]) {
      p.rect(lx, -75, 13, 9, '#1b1030');
      p.rect(lx, -70, 13, 4, '#6a3aa8'); // the lower half catches the neon
      p.rect(lx + 2, -73, 4, 1, C.white);
      p.rect(lx + 2, -72, 2, 1, C.white);
      p.set(lx, -75, SK);
      p.set(lx + 12, -75, SK);
      p.set(lx, -67, SK);
      p.set(lx + 12, -67, SK);
    }
    p.rect(-3, -72, 6, 2, '#1b1030');
    p.rect(-27, -72, 11, 1, '#1b1030');
    p.rect(16, -72, 11, 1, '#1b1030');
    if (glint) {
      p.rect(12, -78, 5, 1, C.white);
      p.rect(14, -80, 1, 5, C.white);
    }
  } else {
    if (!ew || ew.def.clear) {
      if (mood === 'happy') {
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
    }
    if (ew) {
      stamp(p, ew.s[shades ? 1 : 0]);
      const g = ew.def.glint;
      if (shades && glint && g) {
        p.rect(g[0] - 2, g[1], 5, 1, C.white);
        p.rect(g[0], g[1] - 2, 1, 5, C.white);
      }
    }
  }

  if (mood === 'happy' || mood === 'hype' || mood === 'kiai') p.art(-5, -63, MOUTH_OPEN, MOUTH_PAL);
  else if (sad) p.art(-3, -60, MOUTH_SAD, MOUTH_PAL);
  else if (fierce) p.art(-4, -62, MOUTH_SMIRK, MOUTH_PAL);
  else p.art(-4, -61, MOUTH_CALM, MOUTH_PAL);
  if (sad) p.art(21, -96, DROP, { b: '#bfe6f5', w: C.white });
}

// ---- legs, socks, shoes ---------------------------------------------------------------------------------

const RAINBOW = ['#ff6f7d', '#ffa35c', '#ffe066', '#7fe0a0', '#6fb8ff', '#b48cf0'];
const shoePal = { w: '', t: '', p: '', f: '', e: '', k: '#2a1838', n: '#ff8fb0', i: '#ffb8d0' };

/** A shoe, side on, its 12x5 box's top-left at (x, y). foot: the colour showing in a slide. */
function shoe(p, x, y, foot) {
  const S = KIT.shoe;
  const A = KIT.shoeArt;
  shoePal.w = S.up;
  shoePal.t = S.tab;
  shoePal.p = S.sole;
  shoePal.f = foot;
  shoePal.e = S.up;
  p.art(x, y + A.y0, A.rows, shoePal);
  if (S.specks) {
    p.set(x + 4, y + 2, '#fff3dc');
    p.set(x + 8, y + 3, '#fff3dc');
  }
}

/** The kicking foot, seen from below the sole. */
function kickShoe(p, f0, f1, foot) {
  const S = KIT.shoe;
  const shape = S.shape;
  if (shape === 'high' || shape === 'boot') p.ell(f0 - 1, f1 - 1, 4.2, 4.2, S.up);
  if (shape === 'slide') {
    p.ell(f0 + 3, f1 - 0.5, 6, 3, foot);
    p.rect(Math.round(f0), Math.round(f1) - 3, 6, 4, S.up);
    p.rect(Math.round(f0) - 3, Math.round(f1) + 1, 12, 2, S.sole);
    return;
  }
  const big = shape === 'slipper' || shape === 'boot';
  p.ell(f0 + 3, f1, big ? 7.5 : 6.5, big ? 4.2 : 3.6, S.up);
  p.rect(Math.round(f0) - 3, Math.round(f1) + 2, big ? 14 : 12, 1, S.sole);
  if (shape === 'slipper') {
    p.rect(Math.round(f0) + 5, Math.round(f1) - 7, 2, 4, S.up);
    p.rect(Math.round(f0) + 8, Math.round(f1) - 7, 2, 4, S.up);
    p.set(Math.round(f0) + 8, Math.round(f1) - 1, '#2a1838');
    p.set(Math.round(f0) + 10, Math.round(f1), '#ff8fb0');
  } else if (S.tab && S.tab !== S.up) p.rect(Math.round(f0) - 3, Math.round(f1) - 1, 2, 2, S.tab);
}

function sockFoot(s) {
  return s ? s.col : C.skin;
}

/** Standing legs: skin, socks, shoes, then trousers over the top. */
function legsBase(p) {
  const K = KIT;
  for (let i = 0; i < 2; i++) {
    const x0 = i ? 4 : -10;
    const S = K.socks[i];
    p.rect(x0, -16, 6, 11, C.skin);
    if (S) {
      const x = S.r ? x0 - 1 : x0;
      const w = S.r ? 8 : 6;
      const bottom = S.to ? -8 : -5;
      p.rect(x, S.top, w, bottom - S.top, S.col);
      if (S.stripes) {
        p.rect(x, S.top + 1, w, 1, K.P.b);
        p.rect(x, S.top + 3, w, 1, K.P.d === K.P.a ? RAINBOW[0] : K.P.d);
      }
      if (S.rainbow) for (let r = 0; r < 9; r++) p.rect(x, S.top + r, w, 1, RAINBOW[Math.floor(r / 1.5) % 6]);
      if (S.rib) for (let c = 1; c < w; c += 2) p.rect(x + c, S.top, 1, bottom - S.top, S.shade);
    }
    shoe(p, x0 - 3, -5, sockFoot(S));
  }
  const T = K.pants;
  if (T) {
    stamp(p, K.seat);
    const rows = Math.round(12 * T.len);
    for (const x0 of [-11, 3]) {
      p.rect(x0, -18, 8, rows, T.col);
      const wide = (T.cuffR ?? T.r) > T.r + 0.2 ? 1 : 0;
      const cl = T.cuffLen ? 3 : 2;
      p.rect(x0 - wide, -18 + rows - cl, 8 + wide * 2, cl, T.cuff);
      if (T.stripe) p.rect(x0 < 0 ? x0 : x0 + 7, -27, 1, rows + 9 - cl, T.stripe);
      if (T.band) p.rect(x0, -15, 8, 2, T.band);
      if (T.dots) for (let y = -16; y < -18 + rows - cl; y += 4) p.rect(x0 + 3 + ((y >> 2) & 1) * (x0 < 0 ? -2 : 2), y, 2, 2, T.dots);
    }
  }
  rimLegs(p);
}

function rimLegs(p) {
  const r = KIT.legRims;
  for (let i = 0; i < r.length; i++) p.rim(r[i][0], r[i][1], 1, 0, 1);
}

/** One leg of the fighting stance, hip (hx, hy) to foot (fx, -7 - up). */
function stanceLeg(p, hx, hy, fx, up, side) {
  const K = KIT;
  const S = K.socks[side];
  const T = K.pants;
  const fy = -7 - Math.round(up);
  p.cap(hx, hy, fx, fy, 3, C.skin);
  if (S) sockCap(p, S, hx, hy, fx, fy, 3);
  if (T) trouser(p, T, hx, hy, fx, fy);
  shoe(p, Math.round(fx) - 6, fy + 2, sockFoot(S));
}

function sockCap(p, S, hx, hy, fx, fy, r) {
  const L = (t) => hx + (fx - hx) * t;
  const M = (t) => hy + (fy - hy) * t;
  const end = S.to ?? 1;
  p.cap(L(S.t), M(S.t), L(end), M(end), S.r ?? r, S.col);
  if (S.stripes) {
    p.cap(L(S.t + 0.05), M(S.t + 0.05), L(S.t + 0.09), M(S.t + 0.09), r + 0.1, KIT.P.b);
    p.cap(L(S.t + 0.17), M(S.t + 0.17), L(S.t + 0.21), M(S.t + 0.21), r + 0.1, KIT.P.d === KIT.P.a ? RAINBOW[0] : KIT.P.d);
  }
  if (S.rainbow) for (let i = 0; i < 6; i++) p.cap(L(S.t + i * 0.13), M(S.t + i * 0.13), L(S.t + i * 0.13 + 0.07), M(S.t + i * 0.13 + 0.07), r, RAINBOW[i]);
}

function trouser(p, T, hx, hy, fx, fy) {
  const L = (t) => hx + (fx - hx) * t;
  const M = (t) => hy + (fy - hy) * t;
  const cl = T.cuffLen ?? 0.14;
  p.cap(hx, hy, L(T.len), M(T.len), T.r, T.col);
  if (T.band) p.cap(L(0.42), M(0.42), L(0.52), M(0.52), T.r + 0.2, T.band);
  if (T.stripe) p.cap(hx, hy, L(T.len - cl), M(T.len - cl), 1, T.stripe);
  p.cap(L(T.len - cl), M(T.len - cl), L(T.len), M(T.len), T.cuffR ?? T.r, T.cuff);
}

function stanceLegs(p, R, sink, tl) {
  const hy = -17 + sink;
  const K = KIT;
  stanceLeg(p, -6 + tl, hy, R.footB, R.footBy, 0);
  if (R.kick) { // the kicking leg, with its sock and shoe
    const f = R.kick;
    const hx = 6 + tl;
    const S = K.socks[1];
    p.cap(hx, hy, f[0], f[1], 3.2, C.skin);
    if (S) {
      const t = Math.max(S.t, 0.62 - (0.55 - S.t));
      const u = { ...S, t };
      sockCap(p, u, hx, hy, f[0], f[1], 3.2);
    }
    if (K.pants) trouser(p, K.pants, hx, hy, f[0], f[1]);
    kickShoe(p, f[0], f[1], sockFoot(S));
  } else {
    stanceLeg(p, 6 + tl, hy, R.footF, R.footFy, 1);
  }
  if (K.pants) stamp(p, K.seat, tl, sink);
  rimLegs(p);
}

// ---- the poses ------------------------------------------------------------------------------------------

// what a back piece (cape, wings, balloon...) needs to know about this frame; one object, reused
const FRAME = { sink: 0, tl: 0, lean: 0, lift: 0, bounce: 0, hdB: null, string: null };
const backLayer = (p) => KIT.back(p, FRAME, KIT.P);

function backPiece() {
  if (!KIT.back) return;
  FRAME.string = null;
  layer(backLayer);
  const s = FRAME.string; // a balloon's string has no outline: drawn straight on
  if (s) body.cap(s[0], s[1] - 2, s[2], s[3], 0.5, '#f4e8ff');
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

  FRAME.sink = 0;
  FRAME.tl = 0;
  FRAME.lean = 0;
  FRAME.lift = hop + bob;
  FRAME.bounce = bounce;
  FRAME.hdB = hdB;
  backPiece();
  layer((p) => arm(p, shB, elB, hdB, 0, 'fist'));
  if (armsBehind) layer((p) => arm(p, shF, elF, hdF, 1, 'fist'));
  layer(legsBase);
  layerStamp(KIT.lower);
  layerStamp(KIT.torso[flip ? 1 : 0]);
  layerStamp(KIT.neck);
  layer((p) => head(p, mood, blink, shades, bounce > 0.5), nod + (pose === 'oops' ? 1 : 0));
  if (KIT.hats) layerStamp(KIT.hats[KIT.hats.length > 1 && bounce > 0.5 ? 1 : 0], nod + (bounce > 0.3 ? -1 : 0) - KIT.hatUp);
  if (!armsBehind) layer((p) => arm(p, shF, elF, hdF, 1, pose === 'hold' ? 'palm' : pose === 'point' ? 'finger' : 'fist'));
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

export const GUARD = {
  sink: 2, lean: 0, tl: 0, lift: 0, footB: -13, footF: 10, footBy: 0, footFy: 0, kick: null,
  elB: [-21, -33], hdB: [-17, -47], elF: [21, -33], hdF: [20, -48], handB: 'fist', handF: 'fist', behind: false,
};
const COIL = { ...GUARD, sink: 3, lean: -1, elF: [18, -33], hdF: [14, -45], hdB: [-15, -48] }; // wound up, just before a hit
export const RIG = {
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
  lift: { sink: 0, footB: -10, footF: 7, elB: [-32, -62], hdB: [-18, -98], elF: [32, -62], hdF: [18, -98], handB: 'none', handF: 'none', behind: true },
};
for (const key in RIG) RIG[key] = { ...GUARD, ...RIG[key] };

/** Blend two rigs: numbers and points glide, everything else switches over halfway. */
export function mixRig(a, b, u) {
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

/** The fight poses, or any rig handed in as o.rig. o.load (0..1) winds up the guard; o.push (0..1) is the dribbling hand. */
function renderBrawl(o) {
  const { pose = 'guard', k = 0, mood = 'fierce', blink = false, bounce = 0, shades = false, dir = 1 } = o;
  const flip = dir < 0;
  const R = o.rig ? { ...GUARD, ...o.rig } : rigFor(pose, clamp(k), o);
  const sink = Math.round(R.sink);
  const lean = Math.round(R.lean);
  const tl = Math.round(R.tl);
  const nod = bounce > 0.8 ? -1 : 0;
  const at2 = (pt) => [pt[0] + tl, pt[1] + sink];
  const shB = [-10 + tl, -41 + sink];
  const shF = [10 + tl, -41 + sink];
  const behind = R.behind;
  const lift = Math.round(R.lift);
  const hB = at2(R.hdB);
  const hF = at2(R.hdF);

  FRAME.sink = sink;
  FRAME.tl = tl;
  FRAME.lean = lean;
  FRAME.lift = lift;
  FRAME.bounce = bounce;
  FRAME.hdB = hB;
  backPiece();
  layer((p) => arm(p, shB, at2(R.elB), hB, 0, R.handB));
  if (behind) layer((p) => arm(p, shF, at2(R.elF), hF, 1, 'none'));
  layer((p) => stanceLegs(p, R, sink, tl));
  layerStamp(KIT.lower, sink, tl);
  layerStamp(KIT.torso[flip ? 1 : 0], sink, tl);
  layerStamp(KIT.neck, sink, tl);
  layer((p) => head(p, mood, blink, shades, bounce > 0.5), sink + nod, lean);
  if (behind) layer((p) => fists(p, hB, hF));
  if (KIT.hats) layerStamp(KIT.hats[KIT.hats.length > 1 && bounce > 0.5 ? 1 : 0], sink + nod + (bounce > 0.3 ? -1 : 0) - KIT.hatUp, lean);
  if (!behind) layer((p) => arm(p, shF, at2(R.elF), hF, 1, R.handF));
  return { lift, shadow: Math.min(8, lift >> 1), flip };
}

let ghostCv = null;
const MIDDLE = 50; // how far above his feet he turns about

/**
 * Chibi LeBron, feet at (x, y).
 * o.pose: 'idle' | 'tap' | 'hold' | 'chalk' | 'oops' | 'point' | 'dribble', or a fight pose:
 *   'guard' | 'punch' | 'cross' | 'kick' | 'upper' | 'rise' | 'pass' | 'spin' | 'handle' | 'shoot' | 'lift' | 'bonk',
 *   with o.k its 0..1 progress; o.mood: 'calm' | 'happy' | 'sad' | 'hype' | 'fierce' | 'kiai';
 * o.push: 0..1, how far the dribbling hand is pushed down; o.shades: disco fever (his own eyewear, or neon
 *   shades if he has none); o.dir: -1 faces left; o.load: 0..1, how wound up the guard is.
 * o.rig: instead of a named pose, a rig of your own (the fields of GUARD; anything left out comes from GUARD).
 *   This is how the victory dances pose him. o.turn: whole quarter turns clockwise about his middle (flips).
 * He wears whatever setLook last put on him.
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
  const { lift, shadow, flip } = o.rig || BRAWL_POSES.has(o.pose) ? renderBrawl(o) : renderBase(o);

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
  const turn = (((Math.round(o.turn ?? 0) % 4) + 4) % 4);
  if (!turn) return blit(c, s, x, y - lift, flip);
  c.save(); // a quarter turn keeps every pixel square
  c.translate(x, y - lift - MIDDLE);
  c.rotate((Math.PI / 2) * turn);
  if (flip) c.scale(-1, 1);
  c.drawImage(s.cv, -s.ox, -s.oy + MIDDLE);
  c.restore();
}

setLook({});
