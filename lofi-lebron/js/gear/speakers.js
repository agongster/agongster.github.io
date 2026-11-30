// gear/speakers.js — what the music comes out of, down in the bottom-left corner of the court.
//
// Each speaker draws itself at its fixed spot and says where the sidekick sits on it.
//   draw(c, o)   c: the 480x270 world canvas. o: { thump: 0|1 (1 for a moment on every beat), t: seconds,
//                beat: the song's beat counter (a float), fever: true during disco fever }
//   perch        [x, y]: the middle of the surface the sidekick rests on, in world pixels
// The first entry is the default.

import { drawBoombox, sprite, cached, blit, C, INK } from '../art.js';

// ---- the kit -------------------------------------------------------------------------------------------
// Every speaker is drawn straight in world pixels, inside one frame that covers the corner of the court
// (x 0..67, y 170..253), so a sprite is stamped at (0, 0). A look is (thump, fever, idle frame), and each
// look is rasterised once, the first time it is needed; draw() only picks one and blits it.

const FW = 68;
const FH = 84;
const FY = 170;
const NEON = { pink: '#ff78c8', teal: '#78ebe1', gold: '#ffd26e', lilac: '#be96ff' };

function speaker(id, name, blurb, perch, art, frames = 1, fps = 4) {
  return {
    id, name, blurb, perch,
    draw(c, o) {
      const th = +o.thump > 0.5 ? 1 : 0;
      const fv = o.fever ? 1 : 0;
      const f = frames > 1 ? ((Math.floor(o.t * fps) % frames) + frames) % frames : 0;
      blit(c, cached(`spk.${id}.${th}${fv}${f}`, () => sprite(FW, FH, 0, -FY, (p) => art(p, th, f, fv))), 0, 0);
    },
  };
}

// rounded corners: how far each of the first rows is pulled in
const ROUND = [[], [1], [2, 1], [3, 1, 1], [4, 2, 1, 1], [5, 3, 2, 1, 1]];

/** A rectangle with rounded corners (rt on top, rb on the bottom), filled in one colour. */
function rr(p, x, y, w, h, col, rt = 1, rb = rt) {
  for (let j = 0; j < h; j++) {
    const top = ROUND[rt][j] ?? 0;
    const bot = ROUND[rb][h - 1 - j] ?? 0;
    const k = Math.max(top, bot);
    p.rect(x + k, y + j, w - 2 * k, 1, col);
  }
}

/** The house shading: two pixels of shade down the right and along the bottom, a pixel of light on top. */
function shade(p, base, dark, light) {
  p.rim(base, dark, 1, 0, 2);
  p.rim(base, dark, 0, 1, 2);
  if (light) p.rim(base, light, 0, -1, 1);
}

/** A speaker cone: ink ring, cone, dust cap. It pops out a pixel on the beat. */
function cone(p, cx, cy, r, th, body, cap, capR = 2.5, surround = null) {
  p.ell(cx, cy, r + 1 + th, r + 1 + th, INK);
  if (surround) {
    p.ell(cx, cy, r + th, r + th, surround);
    p.ell(cx, cy, r - 1 + th, r - 1 + th, body);
  } else {
    p.ell(cx, cy, r + th, r + th, body);
  }
  p.ell(cx, cy, capR, capR, cap);
}

const HEART_S = ['.#.#.', '#####', '.###.', '..#..'];
const NOTE_S = ['..###', '..#.#', '..#..', '###..', '##...'];
const HEART_M = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
const HEART_L = ['.###.###.', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];

// ---- boombox colourways ----------------------------------------------------------------------------------
// the same box as the default (art.js drawBoombox), in world pixels, with its own colours and face

function boomboxArt(pal, face) {
  return (p, th, f, fv) => {
    p.cap(49, 227, 58, 215, 0.7, INK); // antenna
    p.ell(58.5, 214.5, 2, 2, fv ? NEON.pink : pal.tip);
    p.rect(8, 226, 46, 23, pal.base);
    for (const [x, y] of [[8, 226], [53, 226], [8, 248], [53, 248]]) p.put(x, y - FY, 0);
    shade(p, pal.base, pal.shade);
    p.rect(9, 227, 44, 1, pal.light);
    p.rect(11, 229, 40, 3, pal.strip);
    for (const sx of [18.5, 43.5]) {
      p.ell(sx, 240.5, 6.5 + th, 6.5 + th, INK);
      p.ell(sx, 240.5, 5.5 + th, 5.5 + th, pal.cone);
      if (pal.heart) p.art(Math.floor(sx) - 2, 239, HEART_S, { '#': fv ? NEON.pink : pal.cap });
      else p.ell(sx, 240.5, 2.5, 2.5, fv ? NEON.teal : pal.cap);
    }
    p.rect(25, 235, 12, 9, INK);
    p.rect(26, 236, 10, 7, fv ? pal.screenFv ?? pal.screen : pal.screen);
    face(p, pal.eye, th);
  };
}

const eyesWink = (p, ink, th) => {
  p.rect(28, 238, 2, 2, ink);
  p.rect(32, 239 - th, 3, 1, ink);
};
const eyesHappy = (p, ink) => {
  for (const x of [27, 32]) {
    p.set(x, 239, ink);
    p.rect(x + 1, 238, 1, 1, ink);
    p.set(x + 2, 239, ink);
  }
};
const eyesShades = (p, ink, th) => {
  p.rect(27, 238, 8, 2, ink);
  p.set(30, 239, '#c9cfdc');
  p.set(31, 239, '#c9cfdc');
  p.set(28, 238, th ? '#ffffff' : '#8fd3c8');
};

const MINT = { base: '#9fe0cc', shade: '#6cb3a4', light: '#d4f7ea', strip: '#3e7f7b', cone: '#2d4f5c', cap: '#ffcf9f', tip: '#ffcf9f', screen: C.cream, eye: INK };
const BERRY = { base: '#f6a6bb', shade: '#d47b97', light: '#ffd6e1', strip: '#b84a72', cone: '#6c2b4f', cap: C.cream, tip: C.cream, screen: C.cream, eye: INK, heart: true };
const CHROME = { base: '#c6ccdb', shade: '#9097b2', light: '#eef1f8', strip: '#3a3550', cone: '#2c2440', cap: '#c6ccdb', tip: '#ff8f6b', screen: '#8fd3c8', screenFv: '#ff9ad2', eye: INK };

// ---- wooden radio ------------------------------------------------------------------------------------------

const WOOD = { base: '#b8703f', dark: '#8a4c2b', light: '#e0a066' };

function radioArt(p, th, f, fv) {
  rr(p, 7, 221, 44, 26, WOOD.base, 3, 1); // x 7..50, y 221..246
  p.rect(10, 247, 5, 2, WOOD.dark); // feet
  p.rect(43, 247, 5, 2, WOOD.dark);
  shade(p, WOOD.base, WOOD.dark, WOOD.light);
  // the speaker cloth behind wooden slats; it brightens on the beat
  const cloth = fv ? NEON.teal : th ? '#fff3dc' : '#efcf98';
  rr(p, 10, 225, 21, 19, INK, 3, 1);
  rr(p, 11, 226, 19, 17, cloth, 2, 1);
  for (let x = 13; x <= 28; x += 3) for (let y = 226; y <= 242; y++) if (p.is(x, y, cloth)) p.set(x, y, WOOD.dark);
  // the tuning dial: the needle drifts between stations, and jumps on the beat
  rr(p, 34, 225, 14, 9, INK, 1);
  rr(p, 35, 226, 12, 7, fv ? '#ffd3ec' : C.cream, 1);
  for (let x = 36; x <= 46; x += 2) p.set(x, 227, WOOD.dark);
  for (let x = 37; x <= 45; x += 4) p.set(x, 228, WOOD.dark);
  const nx = [38, 40, 42, 40][f] + th * 3;
  p.rect(nx, 227, 1, 6, fv ? '#e0287a' : '#e0505a');
  // two knobs
  for (const kx of [38.5, 45.5]) {
    p.ell(kx, 239.5, 3, 3, INK);
    p.ell(kx, 239.5, 2, 2, '#efcf98');
    p.set(Math.floor(kx), 237, WOOD.dark);
  }
  // a little lamp that glows on the beat
  p.rect(34, 236, 2, 2, th ? '#ffe9a0' : fv ? NEON.pink : '#8a4c2b');
}

// ---- gramophone ---------------------------------------------------------------------------------------------

const MAHO = { base: '#9c4f42', dark: '#6f3330', light: '#c87563' };

function gramophoneArt(p, th, f, fv) {
  // the brass neck: up from the back of the box, then curling into the bell
  p.cap(9.5, 231, 9.5, 207, 1.5, C.gold);
  p.cap(9.5, 207, 14, 198, 2.2, C.gold);
  p.rim(C.gold, C.goldDeep, 1, 0, 1);
  // the box
  rr(p, 7, 230, 38, 19, MAHO.base, 1);
  shade(p, MAHO.base, MAHO.dark, MAHO.light);
  p.rect(10, 233, 32, 1, C.gold); // gold trim
  p.rect(10, 245, 32, 1, C.gold);
  p.rect(10, 233, 1, 13, C.gold);
  p.rect(41, 233, 1, 13, C.gold);
  p.ell(26, 239.5, 5, 3, C.goldDeep); // the maker's plate, nameless
  p.ell(26, 239.5, 4, 2, C.gold);
  p.rect(24, 238, 2, 1, C.goldLight);
  // the crank turns
  p.rect(5, 238, 2, 2, C.goldDeep);
  const ky = [232, 236, 242, 236][f];
  p.rect(6, Math.min(ky, 238), 1, Math.abs(238 - ky) + 1, C.goldDeep);
  p.rect(5, ky - 1, 2, 2, C.cream);
  // the bell: a pink morning-glory horn, petals round a dark throat; it swells on the beat
  const rx = 14 + th;
  const ry = 10.5 + th;
  const [a, b, hi] = fv ? [NEON.pink, NEON.lilac, '#ffd3ec'] : th ? ['#ffc2d0', '#f7a8b8', '#fff0f4'] : ['#f7a8b8', '#e9799a', '#ffd6e0'];
  for (let y = 177; y <= 201; y++) {
    for (let x = 8; x <= 42; x++) {
      const dx = (x + 0.5 - 24.5) / rx;
      const dy = (y + 0.5 - 189.5) / ry;
      const d = dx * dx + dy * dy;
      if (d > 1) continue;
      const ang = Math.atan2(y + 0.5 - 191, x + 0.5 - 22);
      const w = ((ang + Math.PI) / (2 * Math.PI)) * 10;
      const petal = ((Math.floor(w) % 2) + 2) % 2;
      const seam = Math.abs(w - Math.round(w)) < 0.12;
      if (d > 0.86 && seam) continue; // notches between the petals
      p.set(x, y, d > 0.74 ? (dy < 0.3 ? hi : a) : petal ? a : b);
    }
  }
  p.ell(22, 191, 5.5, 4, fv ? '#a02a80' : '#c4577a');
  p.ell(21.5, 191.5, 3.5, 2.5, '#6c2b4f');
  p.rect(18, 190, 2, 1, fv ? NEON.teal : '#e9799a');
}

// ---- jukebox ----------------------------------------------------------------------------------------------

const JUKE = { base: '#e8606a', dark: '#b4404f', light: '#ff9c9c' };

function jukeboxArt(p, th, f, fv) {
  p.ell(28.5, 217.5, 20.5, 10.5, JUKE.base); // the arch
  p.rect(8, 217, 41, 32, JUKE.base);
  shade(p, JUKE.base, JUKE.dark, JUKE.light);
  // bubble tubes up both sides and over the arch
  const outer = (x, y) => (y < 217 ? ((x + 0.5 - 28.5) / 17.5) ** 2 + ((y + 0.5 - 217.5) / 7.5) ** 2 <= 1 : x >= 11 && x <= 45 && y <= 243);
  const inner = (x, y) => (y < 217 ? ((x + 0.5 - 28.5) / 14.5) ** 2 + ((y + 0.5 - 217.5) / 4.5) ** 2 <= 1 : x >= 14 && x <= 42 && y <= 243);
  const tube = fv ? [NEON.pink, NEON.teal, NEON.gold] : th ? ['#fff3dc', '#fff3dc', '#fff3dc'] : ['#ffcf6a', '#ff9a7a', '#ff8fc8'];
  for (let y = 206; y <= 244; y++) {
    for (let x = 9; x <= 47; x++) {
      if (!outer(x, y) || inner(x, y)) continue;
      p.set(x, y, y > 232 ? tube[0] : y > 220 ? tube[1] : tube[2]);
    }
  }
  if (!th) { // bubbles rising up the side tubes
    for (let k = 0; k < 4; k++) {
      p.set(12, 242 - ((k * 7 + f * 2) % 26), C.white);
      p.set(44, 242 - ((k * 7 + f * 2 + 4) % 26), C.white);
    }
  }
  // the window: a record on show
  for (let y = 210; y <= 226; y++) for (let x = 14; x <= 42; x++) if (inner(x, y)) p.set(x, y, '#3a2458');
  p.ell(28.5, 220, 7, 5, '#1d1530');
  p.ell(28.5, 220, 5, 3.5, '#2e2348');
  p.ell(28.5, 220, 2.5, 2, fv ? NEON.pink : '#ff8fc8');
  p.set([24, 32, 33, 25][f], [217, 218, 222, 223][f], '#8a80a8'); // a glint going round
  // the selector: a chrome strip of buttons
  p.rect(14, 227, 29, 5, '#c9cfdc');
  p.rect(14, 231, 29, 1, '#9097b2');
  ['#ff8fc8', '#ffcf6a', '#8fd3c8', '#ff8fc8', '#ffcf6a', '#8fd3c8'].forEach((col, i) => p.rect(16 + i * 4 + (i > 2 ? 1 : 0), 228, 2, 2, col));
  // the grille: gold bars that light up on the beat
  p.rect(14, 233, 29, 11, '#3a2458');
  for (let x = 16; x <= 40; x += 4) p.rect(x, 234, 2, 9, th ? C.goldLight : fv ? NEON.gold : C.goldDeep);
  p.rect(8, 245, 41, 4, JUKE.dark);
}

// ---- dj deck ----------------------------------------------------------------------------------------------

const DECK = { top: '#8b82ad', topHi: '#b3aacd', topLo: '#6a6190', front: '#3a3058', frontLo: '#2a2240' };
const EQ = [[3, 5, 7, 6, 4, 6, 8, 5, 3], [5, 7, 5, 8, 6, 4, 6, 7, 4], [4, 6, 8, 5, 7, 6, 5, 4, 6], [6, 4, 6, 7, 5, 8, 4, 6, 5]];

function deckArt(p, th, f, fv) {
  rr(p, 5, 213, 54, 19, DECK.top, 2, 0); // the top, seen from a little above: x 5..58, y 213..231
  p.rect(5, 232, 54, 17, DECK.front);
  p.rim(DECK.top, DECK.topLo, 1, 0, 1);
  p.rect(6, 213, 52, 1, DECK.topHi);
  p.rect(5, 231, 54, 1, DECK.topHi);
  p.rect(5, 232, 54, 1, fv ? NEON.teal : th ? '#ffd3ec' : '#ff78c8'); // a neon lip
  p.rim(DECK.front, DECK.frontLo, 0, 1, 2);
  // the turntable: platter, record, label, a glint that goes round
  p.ell(19.5, 224.5, 12, 6.5, '#c9cfdc');
  p.ell(19.5, 224.5, 10.5, 5.5, '#241c32');
  p.ell(19.5, 224.5, 7.5, 4, '#3d3456');
  p.ell(19.5, 224.5, 6.5, 3.2, '#241c32');
  p.ell(19.5, 224.5, 3, 1.8, fv ? NEON.teal : th ? '#ffd3ec' : '#ff78c8');
  const gx = [[26, 223], [21, 228], [13, 226], [17, 221]][f];
  p.rect(gx[0], gx[1], 2, 1, '#8a80b0');
  p.rect(33, 218, 3, 3, '#c9cfdc'); // tone arm
  p.cap(34, 220, 28, 226, 0.6, '#eef1f8');
  p.rect(27, 226, 2, 2, '#eef1f8');
  // the mixer: two faders and a crossfader
  for (const [x, k] of [[38, 0], [42, 1]]) {
    p.rect(x, 218, 1, 10, DECK.frontLo);
    const fy = 219 + ((f + k * 2) % 4) * 2;
    p.rect(x - 1, fy, 3, 2, C.cream);
  }
  p.rect(36, 229, 9, 1, DECK.frontLo);
  p.rect(38 + (f % 2) * 4, 228, 2, 2, C.cream);
  for (let y = 218; y <= 226; y += 4) p.rect(47, y, 2, 2, ['#ff78c8', '#78ebe1', '#ffd26e'][(y - 218) / 4]);
  // the front: an equaliser that jumps on the beat
  for (let i = 0; i < 9; i++) {
    const h = th ? Math.min(10, EQ[f][i] + 3) : EQ[f][i];
    for (let j = 0; j < h; j++) {
      const col = fv ? [NEON.teal, NEON.lilac, NEON.pink][j < 4 ? 0 : j < 7 ? 1 : 2] : j < 4 ? '#7cf0a0' : j < 7 ? '#ffd26e' : '#ff78c8';
      p.rect(8 + i * 4, 246 - j, 3, 1, col);
    }
  }
}

// ---- amp stack --------------------------------------------------------------------------------------------

const TOLEX = { base: '#4fb3a9', dark: '#35837d', light: '#86dccf' };

function ampArt(p, th, f, fv) {
  rr(p, 8, 205, 39, 10, TOLEX.base, 1); // the head, x 8..46, y 205..214
  rr(p, 6, 216, 43, 33, TOLEX.base, 1); // the cab, x 6..48, y 216..248
  shade(p, TOLEX.base, TOLEX.dark, TOLEX.light);
  p.rect(10, 208, 35, 4, C.gold); // control panel
  p.rect(10, 211, 35, 1, C.goldDeep);
  p.rect(11, 209, 2, 2, th ? C.white : fv ? NEON.pink : '#ff5a6a'); // the jewel light
  for (let x = 16; x <= 41; x += 5) {
    p.rect(x, 209, 2, 2, INK);
    p.set(x, 209, C.cream);
  }
  // cream piping round a dark grille, four cones
  rr(p, 8, 218, 39, 29, C.cream, 1);
  p.rect(9, 219, 37, 27, '#3a2a4a');
  for (const [cx, cy] of [[18.5, 226], [36.5, 226], [18.5, 239], [36.5, 239]]) cone(p, cx, cy, 5.5, th, '#2a2238', fv ? NEON.teal : '#c9cfdc', 2.5, '#6a5a8a');
  for (const [x, y] of [[6, 216], [46, 216], [6, 246], [46, 246]]) p.rect(x, y, 3, 3, '#c9cfdc'); // corner caps
}

// ---- tape player ------------------------------------------------------------------------------------------

const SUN = { base: '#ffd25a', dark: '#e09b3c', light: '#fff0a8' };

function reel(p, cx, cy, r, f, tape, hub) {
  p.ell(cx, cy, r, r, tape);
  p.ell(cx, cy, 2.5, 2.5, hub);
  p.set(Math.floor(cx), Math.floor(cy), INK);
  const a = (f * Math.PI) / 6;
  for (let k = 0; k < 3; k++) { // three teeth that turn
    const u = a + (k * 2 * Math.PI) / 3;
    p.set(Math.floor(cx + Math.cos(u) * 1.6), Math.floor(cy + Math.sin(u) * 1.6), INK);
  }
}

function tapeArt(p, th, f, fv) {
  // a headphone cup hanging off the left side, its band going over the top
  p.cap(8, 224, 12, 214, 1, '#c9cfdc');
  rr(p, 9, 215, 38, 34, SUN.base, 3, 2); // x 9..46, y 215..248
  shade(p, SUN.base, SUN.dark, SUN.light);
  p.rect(9, 225 - th, 3, 10, '#c9cfdc');
  p.ell(7.5, 229.5 - th, 2.6, 5.5, fv ? NEON.pink : '#ff8f6b');
  p.rect(6, 227 - th, 1, 5, fv ? '#e0287a' : '#d9603a');
  // the window and the tape inside
  rr(p, 12, 219, 32, 17, INK, 2);
  rr(p, 13, 220, 30, 15, fv ? '#3a1c66' : '#5a4a7a', 2);
  p.rect(14, 221, 28, 3, fv ? NEON.pink : th ? '#ffe0e8' : '#f7a8b8'); // the label
  p.rect(14, 223, 28, 1, fv ? '#e0287a' : '#e9799a');
  reel(p, 20.5, 228.5, 4.5, f, '#7a4a3a', C.cream);
  reel(p, 35.5, 228.5, 3.5, f, '#7a4a3a', C.cream);
  p.rect(20, 233, 16, 1, '#7a4a3a');
  // the buttons: play goes down on the beat
  ['#7cf0a0', '#c9cfdc', '#c9cfdc', '#c9cfdc'].forEach((col, i) => {
    const down = i === 0 ? th : 0;
    p.rect(12 + i * 8, 239 + down, 7, 4 - down, col);
    p.rect(12 + i * 8, 242, 7, 1, i === 0 ? '#3fb36c' : '#9097b2');
  });
  p.art(15, 240 + th, ['#.', '##'], { '#': '#2a6a44' }); // play
  p.rect(39, 245, 3, 2, th ? '#ff5a6a' : '#7a3a3a'); // the record light
}

// ---- tube tv ----------------------------------------------------------------------------------------------

const TVP = { base: '#a3d9c9', dark: '#6faa9c', light: '#d2f5ea' };
const BARS = [[5, 9, 12, 8, 6, 10], [8, 6, 9, 13, 9, 5], [11, 8, 6, 9, 12, 7], [7, 12, 9, 6, 8, 11]];

function tvArt(p, th, f, fv) {
  // rabbit ears
  p.cap(12, 212, 6, 192, 0.6, INK);
  p.cap(13, 212, 19, 187, 0.6, INK);
  p.ell(6.5, 191.5, 1.6, 1.6, fv ? NEON.pink : C.pink);
  p.ell(19.5, 186.5, 1.6, 1.6, fv ? NEON.teal : C.pink);
  p.ell(12.5, 213, 3.5, 2, '#6a5a8a');
  rr(p, 7, 213, 42, 30, TVP.base, 3, 2); // x 7..48, y 213..242
  shade(p, TVP.base, TVP.dark, TVP.light);
  p.cap(13, 243, 11.5, 247, 1, '#6a5a8a'); // legs
  p.cap(42, 243, 43.5, 247, 1, '#6a5a8a');
  p.rect(10, 247, 3, 2, '#6a5a8a');
  p.rect(43, 247, 3, 2, '#6a5a8a');
  // the screen, showing the beat
  rr(p, 10, 216, 27, 23, INK, 3);
  rr(p, 11, 217, 25, 21, fv ? '#1d0b3a' : th ? '#3a2a5a' : '#241a3a', 3);
  for (let i = 0; i < 6; i++) {
    const h = Math.min(17, BARS[f][i] + th * 4);
    for (let j = 0; j < h; j++) {
      const col = fv ? [NEON.teal, NEON.pink, NEON.gold][j < 6 ? 0 : j < 11 ? 1 : 2] : j < 6 ? '#78ebe1' : j < 11 ? '#ff8fc8' : '#ffd26e';
      p.rect(13 + i * 4, 236 - j, 3, 1, col);
    }
  }
  p.set(13, 219, '#8a80b0'); // glare
  p.rect(12, 220, 1, 2, '#8a80b0');
  // the knobs and the speaker slots
  for (const ky of [221.5, 229.5]) {
    p.ell(42.5, ky, 3, 3, INK);
    p.ell(42.5, ky, 2, 2, C.cream);
    p.set(42, Math.floor(ky) - 1, INK);
  }
  for (let y = 234; y <= 238; y += 2) p.rect(39, y, 7, 1, TVP.dark);
}

// ---- smart speaker ----------------------------------------------------------------------------------------

const SLATE = { base: '#5e6789', dark: '#464d6d', light: '#8089ae', weave: '#545c7e', top: '#2f3452' };

function smartArt(p, th, f, fv) {
  rr(p, 11, 215, 33, 34, SLATE.base, 0, 4); // x 11..43, y 215..248
  p.rim(SLATE.base, SLATE.dark, 1, 0, 2);
  p.rim(SLATE.base, SLATE.dark, 0, 1, 2);
  p.rim(SLATE.base, SLATE.light, -1, 0, 1);
  for (let y = 222; y <= 244; y += 3) for (let x = 14 + (y % 2); x <= 40; x += 3) if (p.is(x, y, SLATE.base)) p.set(x, y, SLATE.weave);
  // the light ring round the top: a bright spot chases round it, and the whole ring flashes on the beat
  p.ell(27.5, 215, 16.5, 4.2, '#000001');
  p.ell(27.5, 214.4, 14.5, 2.6, SLATE.top);
  const ring = fv ? NEON.pink : '#4fc8ff';
  const hot = th ? C.white : fv ? '#ffd3ec' : '#d2f4ff';
  for (let y = 210; y <= 220; y++) {
    for (let x = 10; x <= 45; x++) {
      if (!p.is(x, y, '#000001')) continue;
      const ang = Math.atan2((y + 0.5 - 215) * 4, x + 0.5 - 27.5);
      const seg = (((Math.floor(((ang + Math.PI) / (2 * Math.PI)) * 6) - f) % 6) + 6) % 6;
      p.set(x, y, th || seg === 4 ? hot : ring);
    }
  }
  // its little LED face
  const led = fv ? NEON.pink : '#7fe0ff';
  if (th) {
    for (const x of [20, 30]) {
      p.rect(x, 229, 1, 1, led);
      p.rect(x + 1, 228, 2, 1, led);
      p.rect(x + 3, 229, 1, 1, led);
    }
  } else {
    p.rect(21, 227, 2, 3, led);
    p.rect(31, 227, 2, 3, led);
  }
  p.rect(26, 232, 3, 1, led);
  p.rect(18, 231, 2, 1, C.pink);
  p.rect(34, 231, 2, 1, C.pink);
  p.rect(11, 246, 33, 3, SLATE.top); // rubber foot
}

// ---- reel to reel -----------------------------------------------------------------------------------------

function reelReel(p, cx, cy, f, tapeR) {
  p.ell(cx, cy, 7.5, 7.5, '#d8dce8');
  p.ell(cx, cy, tapeR, tapeR, '#7a4a3a');
  p.ell(cx, cy, 7.5, 7.5, '#d8dce8', '#d8dce8');
  const a = (f * 40 * Math.PI) / 180;
  for (let k = 0; k < 3; k++) { // three windows in the flange, turning
    const u = a + (k * 2 * Math.PI) / 3;
    const wx = cx + Math.cos(u) * 4;
    const wy = cy + Math.sin(u) * 4;
    for (let y = Math.floor(wy - 2); y <= Math.ceil(wy + 2); y++) {
      for (let x = Math.floor(wx - 2); x <= Math.ceil(wx + 2); x++) {
        if ((x + 0.5 - wx) ** 2 + (y + 0.5 - wy) ** 2 > 4.4) continue;
        const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        p.set(x, y, r < tapeR ? '#7a4a3a' : '#2a2238');
      }
    }
  }
  p.ell(cx, cy, 1.6, 1.6, '#9097b2');
}

function reelArt(p, th, f, fv) {
  rr(p, 7, 205, 42, 44, WOOD.base, 2, 1); // x 7..48, y 205..248
  shade(p, WOOD.base, WOOD.dark, WOOD.light);
  rr(p, 9, 207, 38, 40, '#3d3a5a', 1);
  p.rect(10, 208, 36, 1, '#55517a');
  reelReel(p, 18.5, 218.5, f, 6.5);
  reelReel(p, 37.5, 218.5, f, 4.5);
  p.rect(25, 229, 6, 3, '#c9cfdc'); // the heads, and the tape running past them
  p.cap(16, 226, 25, 230, 0.5, '#7a4a3a');
  p.cap(31, 230, 40, 226, 0.5, '#7a4a3a');
  // two VU meters: the needles kick on the beat
  for (const mx of [11, 33]) {
    rr(p, mx, 233, 12, 6, INK, 1);
    p.rect(mx + 1, 234, 10, 4, fv ? '#ffd3ec' : th ? '#fff8d8' : '#ffd98a');
    const tip = th ? mx + 9 : mx + 3 + (f % 2);
    p.cap(mx + 6, 237.5, tip, 234.5, 0.5, '#e0505a');
  }
  ['#fff3dc', '#fff3dc', '#fff3dc', '#ff5a6a', '#fff3dc'].forEach((col, i) => p.rect(12 + i * 6, 241, 5, 3, th && i === 3 ? '#ffb0b8' : col));
}

// ---- music box ----------------------------------------------------------------------------------------------

const MBOX = { base: '#f39ab4', dark: '#d0708f', light: '#ffc8d8', lid: '#e47a9c' };

function musicboxArt(p, th, f, fv) {
  // the wind-up key turns on its axle
  p.rect(6, 237, 4, 2, C.goldDeep);
  const wing = [[232, 12], [234, 8], [236, 4], [234, 8]][f];
  p.rect(5, wing[0], 3, wing[1] + 2, C.gold);
  p.rect(5, 237, 3, 2, C.goldDeep);
  rr(p, 10, 228, 34, 19, MBOX.base, 1); // the box, x 10..43, y 228..246
  shade(p, MBOX.base, MBOX.dark);
  rr(p, 8, 221, 38, 7, MBOX.lid, 2, 0); // the lid, x 8..45, y 221..227
  p.rim(MBOX.lid, MBOX.dark, 1, 0, 1);
  p.rect(10, 221, 34, 1, MBOX.light);
  p.rect(8, 227, 38, 1, C.gold);
  p.rect(10, 245, 34, 1, C.gold);
  p.rect(25, 226, 4, 4, C.gold); // the clasp
  p.rect(26, 228, 2, 1, C.goldDeep);
  for (const x of [11, 40]) p.rect(x, 247, 3, 2, C.goldDeep); // feet
  // the heart on the front swells on the beat
  const heart = th ? HEART_L : HEART_M;
  const hx = th ? 23 : 24;
  const hy = th ? 233 : 234;
  p.art(hx, hy, heart, { '#': fv ? NEON.pink : C.cream });
  p.set(hx + 1, hy + 1, fv ? '#ffd3ec' : C.white);
  for (const [x, flip] of [[13, false], [35, true]]) p.art(x, 233, NOTE_S, { '#': th ? C.goldLight : C.gold }, flip);
}

// ---- karaoke machine ----------------------------------------------------------------------------------------

const KARA = { base: '#58c4c8', dark: '#3a939c', light: '#a0ebe8' };
const LYRIC = [[[18, 22], [24, 29], [31, 34], [36, 41]], [[20, 24], [26, 32], [34, 39]]];

function karaokeArt(p, th, f, fv) {
  rr(p, 12, 220, 36, 29, KARA.base, 2); // x 12..47, y 220..248
  shade(p, KARA.base, KARA.dark, KARA.light);
  // the lyrics screen: the words light up as they are sung
  rr(p, 15, 223, 30, 11, INK, 1);
  rr(p, 16, 224, 28, 9, '#2a1f4a', 1);
  const sung = 18 + f * 6 + th * 2;
  LYRIC.forEach((line, li) => line.forEach(([a, b]) => {
    for (let x = a; x <= b; x++) p.rect(x, 226 + li * 4, 1, 2, li === 0 && x <= sung ? (fv ? NEON.teal : '#ff8fc8') : '#8f84b0');
  }));
  // a speaker and two knobs
  cone(p, 23.5, 241, 5, th, '#2a2238', fv ? NEON.pink : C.cream, 2, '#4a3f66');
  for (const kx of [35.5, 42.5]) {
    p.ell(kx, 239.5, 2.5, 2.5, INK);
    p.ell(kx, 239.5, 1.5, 1.5, C.cream);
  }
  p.rect(33, 244, 2, 2, INK); // the mic jack
  // the microphone, waiting in its clip on the side
  p.rect(10, 227, 3, 4, '#c9cfdc');
  p.cap(8, 230, 8, 219, 1.4, fv ? NEON.pink : '#ff8fc8');
  for (let y = 232; y <= 246; y += 2) p.rect(8 + (y % 4 === 0 ? 1 : 0), y, 2, 1, INK); // the curly cord
  const my = 213.5 - th;
  p.ell(8.5, my, 3.6, 3.6, '#c9cfdc');
  p.rect(7, Math.floor(my) - 1, 1, 1, '#8a80a8');
  p.rect(9, Math.floor(my) + 1, 1, 1, '#8a80a8');
  p.rect(6, Math.floor(my) - 2, 2, 1, C.white);
}

// ---- stage speaker ------------------------------------------------------------------------------------------

const PA = { base: '#4d4668', dark: '#363050', light: '#726a96' };

function paArt(p, th, f, fv) {
  // the tripod
  p.cap(26.5, 240, 12, 248, 1, '#9097b2');
  p.cap(26.5, 240, 41, 248, 1, '#9097b2');
  p.rect(25, 236, 3, 13, '#c9cfdc');
  p.rect(24, 239, 5, 2, '#6a5a8a');
  rr(p, 12, 205, 29, 31, PA.base, 2); // the cabinet, x 12..40, y 205..235
  shade(p, PA.base, PA.dark, PA.light);
  // the horn on top
  rr(p, 16, 208, 21, 6, '#c9cfdc', 1);
  p.rect(18, 209, 17, 4, '#2a2238');
  p.rect(22, 210, 9, 2, th ? '#6a5a8a' : '#1d1530');
  // the woofer
  cone(p, 26.5, 224.5, 7.5, th, '#2a2238', fv ? NEON.teal : '#c9cfdc', 2.5, '#7a7398');
  p.rect(36, 232, 2, 2, th ? '#c8f0ff' : fv ? NEON.pink : '#5ab8ff'); // power light
}

// ---- arcade cabinet ----------------------------------------------------------------------------------------

const ARC = { base: '#7b5cc4', dark: '#58409a', light: '#a68ae6' };
const INVADER = ['.#...#.', '..###..', '.#####.', '##.#.##', '#######', '.#.#.#.'];

function arcadeArt(p, th, f, fv) {
  rr(p, 9, 205, 37, 44, ARC.base, 1); // x 9..45, y 205..248
  shade(p, ARC.base, ARC.dark, ARC.light);
  p.rect(9, 206, 1, 42, '#ff8fc8'); // pink trim down the front edge
  // the marquee lights up on the beat
  p.rect(11, 206, 33, 5, th ? C.white : fv ? NEON.pink : '#ffe9a0');
  for (let x = 11; x <= 43; x++) p.set(x, 208 + [0, -1, 0, 1][x % 4], fv && !th ? C.white : '#ff8fc8'); // a little sound wave
  // the screen: little invaders marching
  rr(p, 11, 213, 33, 16, INK, 1);
  rr(p, 12, 214, 31, 14, fv ? '#22104f' : '#16283a', 1);
  const dx = [0, 2, 4, 2][f];
  for (const ix of [14, 25]) p.art(ix + dx, 216, INVADER, { '#': th ? C.white : fv ? NEON.teal : '#7cf0a0' });
  p.rect(26, 225, 5, 2, fv ? NEON.pink : '#78ebe1'); // the player's ship
  p.rect(28, 224, 1, 1, fv ? NEON.pink : '#78ebe1');
  p.rect(28, 219 + ((f * 2) % 4), 1, 2, C.cream);
  // the control panel juts out: a stick and three buttons
  rr(p, 6, 230, 43, 6, '#3d3560', 1);
  p.rect(7, 230, 41, 1, '#5d5388');
  p.rect(14, 228, 1, 3, INK);
  p.ell(14.5, 227.5, 2.2, 2.2, '#ff5a6a');
  p.set(14, 226, '#ffb0b8');
  ['#ffd26e', '#ff8fc8', '#78ebe1'].forEach((col, i) => p.rect(21 + i * 5, 232, 3, 2, col));
  // the coin door, its slots glowing
  p.rect(19, 239, 15, 8, '#3d3560');
  for (const x of [22, 29]) p.rect(x, 241, 2, 4, th ? C.white : '#ff9a4a');
}

// ---- seashell ------------------------------------------------------------------------------------------------

function shellArt(p, th, f, fv) {
  const HX = 30;
  const HY = 247;
  const ribs = 9;
  const [a, b, rim] = fv ? [NEON.pink, NEON.lilac, '#ffd3ec'] : th ? ['#ffd2db', '#ffaabd', '#ffffff'] : ['#ffc0cc', '#ee8aa2', '#ffe2e8'];
  for (let y = 220; y <= 246; y++) {
    for (let x = 4; x <= 61; x++) {
      const dx = (x + 0.5 - HX) / 1.12;
      const dy = HY - (y + 0.5);
      if (dy < 0) continue;
      const th0 = Math.atan2(dy, dx);
      if (th0 < 0.2 || th0 > Math.PI - 0.2) continue;
      const k = Math.floor((th0 / Math.PI) * ribs);
      const mid = Math.abs(Math.sin((th0 / Math.PI) * ribs * Math.PI));
      const R = 21 + 1.6 * mid;
      const r = Math.hypot(dx, dy);
      if (r > R) continue;
      p.set(x, y, r > R - 2.2 ? rim : k % 2 ? a : b);
    }
  }
  p.rim(a, '#d9708b', 1, 0, 1);
  p.rim(b, '#c9607d', 1, 0, 1);
  // the hinge with its two little ears
  p.rect(22, 242, 17, 7, b);
  p.rect(22, 242, 17, 1, rim);
  p.rect(22, 247, 17, 2, '#c9607d');
  // a glint sliding over the ribs
  const gx = [18, 26, 36, 44][f];
  p.rect(gx, 230, 2, 2, C.white);
  // the pearl
  p.ell(10.5, 243.5, 5, 5, INK);
  p.ell(10.5, 243.5, 4, 4, th ? C.white : '#f6f0ff');
  p.ell(11.5, 244.5, 2.5, 2.5, th ? '#fff3dc' : '#d8caf0');
  p.rect(8, 241, 2, 2, C.white);
}

// ---- sub stack ----------------------------------------------------------------------------------------------

const SUBS = [
  { base: '#8fd3c8', dark: '#5fa79d', light: '#c4f0e8', at: [5, 227] },
  { base: '#ffb48a', dark: '#d9855f', light: '#ffd9c0', at: [30, 227] },
  { base: '#b9a3e3', dark: '#8f78c0', light: '#ddd0f6', at: [16, 205] },
];

function subsArt(p, th, f, fv) {
  for (const s of SUBS) rr(p, s.at[0], s.at[1], 24, 22, s.base, 1);
  for (const s of SUBS) shade(p, s.base, s.dark, s.light);
  for (const s of SUBS) cone(p, s.at[0] + 12, s.at[1] + 11, 7, th, '#3a3058', fv ? NEON.pink : s.light, 2.5, '#5a4f7a');
}

// ---- the catalog --------------------------------------------------------------------------------------------

export const SPEAKERS = [
  { id: 'boombox', name: 'boombox', blurb: 'the lavender classic', perch: [27, 226], draw: (c, o) => drawBoombox(c, o.thump) },
  speaker('mintbox', 'mint boombox', 'minty fresh, winking at you', [27, 226], boomboxArt(MINT, eyesWink)),
  speaker('berrybox', 'berry boombox', 'strawberry milk with bass', [27, 226], boomboxArt(BERRY, eyesHappy)),
  speaker('chromebox', 'chrome boombox', 'shades on, volume up', [27, 226], boomboxArt(CHROME, eyesShades)),
  speaker('radio', 'wooden radio', 'grandpa\'s favourite station', [28, 221], radioArt, 4, 1.5),
  speaker('gramophone', 'gramophone', 'a flower that plays jazz', [25, 230], gramophoneArt, 4, 5),
  speaker('jukebox', 'jukebox', 'bubbles, chrome and a quarter', [28, 207], jukeboxArt, 4, 6),
  speaker('djdeck', 'dj deck', 'one record, endless scratches', [32, 215], deckArt, 4, 6),
  speaker('amp', 'amp stack', 'every knob turned all the way', [27, 205], ampArt),
  speaker('tape', 'tape player', 'side b is the good side', [28, 215], tapeArt, 4, 8),
  speaker('tv', 'tube tv', 'now showing: the beat', [28, 213], tvArt, 4, 5),
  speaker('smart', 'smart speaker', 'listening, but politely', [27, 214], smartArt, 4, 4),
  speaker('reel', 'reel to reel', 'studio tape, very serious', [27, 205], reelArt, 3, 5),
  speaker('musicbox', 'music box', 'wind it up, hear it twinkle', [27, 221], musicboxArt, 4, 5),
  speaker('karaoke', 'karaoke machine', 'the mic is hot, sing along', [30, 220], karaokeArt, 4, 2),
  speaker('pa', 'stage speaker', 'tripod tall, crowd loud', [26, 205], paArt),
  speaker('arcade', 'arcade cabinet', 'insert coin to groove', [27, 205], arcadeArt, 4, 3),
  speaker('shell', 'seashell', 'hold it close: ocean beats', [30, 225], shellArt, 4, 2),
  speaker('subs', 'sub stack', 'three subs, zero chill', [28, 205], subsArt),
];
