// gear/pets.js — the sidekick who rides on the speaker and, in echo mode, calls the rhythm.
//
//   draw(c, x, y, o)   (x, y): the perch, the middle of the surface it rests on, in world pixels.
//                      o: { t: seconds, hop: 0..1 while it calls a beat in echo mode (0 = at rest),
//                      fever: true during disco fever }
//   noun               how the game refers to it in a sentence ("the cat plays a rhythm")
//   call               optional: its voice on each beat it calls in echo mode, a quick pitch slide:
//                      { wave: 'sine'|'triangle'|'square'|'sawtooth', f0: Hz, f1: Hz, sweep: s, len: s, v: level (0.07 is the cat) }
// The first entry is the default.

import { C, INK, sprite, cached, blit, clamp } from '../art.js';

// ---- the rig every sidekick shares ---------------------------------------------------------------
//
// Each one is painted by paint(p, s) into a pixel buffer stamped at (perch x, perch y + 1), the way the cat
// always was: x = 0 is the middle of the speaker's top, the lowest row of fur is y = -1 (it lies on the
// speaker's top row) and the ink outline under it at y = 0 sinks one pixel into the speaker. Up is negative.
// Fur stays inside x -19..19 and y >= -24, so with outline and hop nothing leaves 20px either side of the
// perch or 30px above it (the default cat's tail tip, unchanged, pokes out one pixel more).
// s = { awake, f, fever }: awake while it calls a beat, f the slow two-frame idle (0|1), fever = shades on.
// Each pet has at most six cached frames: pet.<id>.<awake><f><fever>.

const idleFrame = (t) => (Math.sin(t * 1.5) > 0 ? 1 : 0); // the cat's tail clock
const lift = (hop) => Math.round(Math.sin(clamp(hop) * Math.PI) * 5);

function rig(id, paint) {
  return (c, x, y, o = {}) => {
    const hop = o.hop || 0;
    const awake = hop > 0;
    const f = idleFrame(o.t || 0);
    const fever = awake && o.fever ? 1 : 0;
    const s = cached(`pet.${id}.${+awake}${f}${fever}`, () => sprite(44, 34, 22, 31, (p) => {
      paint(p, { awake, f, fever: !!fever });
      for (let by = p.oy; by < p.h; by++) for (let bx = 0; bx < p.w; bx++) p.d[by * p.w + bx] = 0; // flat underside
    }));
    blit(c, s, x, y + 1 - lift(hop));
  };
}

// ---- shared bits of face ---------------------------------------------------------------------------

const SHADE_LENS = '#ff5fa8';

/**
 * Two eyes the cat's way: open = 2x3 blocks with their tops at y, closed = 3x1 lids two rows down, each
 * reaching one pixel outward. lx, rx: left column of each open eye. k: { eye, lid, glint, lens }.
 */
function eyes(p, s, lx, rx, y, k = {}) {
  if (s.awake && s.fever) { // disco shades
    p.rect(lx - 1, y, rx - lx + 4, 1, INK);
    for (const ex of [lx - 1, rx]) {
      p.rect(ex, y + 1, 3, 2, k.lens ?? SHADE_LENS);
      p.set(ex, y + 1, C.white);
    }
    return;
  }
  if (s.awake) {
    p.rect(lx, y, 2, 3, k.eye ?? INK);
    p.rect(rx, y, 2, 3, k.eye ?? INK);
    if (k.pupil) {
      p.rect(lx + 1, y + 1, 1, 2, k.pupil);
      p.rect(rx + 1, y + 1, 1, 2, k.pupil);
    }
    if (k.glint) {
      p.set(lx, y, k.glint);
      p.set(rx, y, k.glint);
    }
  } else {
    p.rect(lx - 1, y + 2, 3, 1, k.lid ?? INK);
    p.rect(rx, y + 2, 3, 1, k.lid ?? INK);
  }
}

const blush = (p, x1, x2, y, col = C.pink) => {
  p.rect(x1, y, 2, 1, col);
  p.rect(x2, y, 2, 1, col);
};

/** Shade the bottom of each colour, two pixels deep: pairs of [base, shade]. */
const shadeAll = (p, pairs, n = 2) => pairs.forEach(([b, sh]) => p.rim(b, sh, 0, 1, n));

/** A tail or a ringed limb: discs of radius r along a polyline, coloured by colorAt(i, n). */
function chain(p, pts, r, colorAt) {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1]]);
  segs.forEach(([a, b], i) => p.cap(a[0], a[1], b[0], b[1], r, colorAt(i, segs.length)));
}

// ---- cats ----------------------------------------------------------------------------------------

const EAR = ['.#.', '###', '###'];

/**
 * The cream cat's exact shape, in any coat. k: { body, shade, earL, earR, tail, tip, under(p,s), over(p,s),
 * shades: [[base, shade]], eye/lid/pupil/glint, nose, blush, hi }.
 */
function cat(k) {
  return (p, s) => {
    const body = k.body;
    const tail = k.tail ?? body;
    p.cap(9, -4, 17, -6, 1.6, tail);
    p.cap(17, -6, s.f ? 18 : 15, -14, 1.6, tail);
    if (k.tip) p.ell(s.f ? 18 : 15, -14, 1.6, 1.6, k.tip);
    p.ell(0, -5.5, 12, 6, body);
    p.ell(-8, -11, 6.5, 6, body);
    p.art(-14, -19, EAR, { '#': k.earL ?? body });
    p.art(-6, -19, EAR, { '#': k.earR ?? body });
    k.under?.(p, s);
    if (k.hi) p.rim(body, k.hi, 0, -1, 1);
    p.rim(body, k.shade, 0, 1, 2);
    if (k.shades) shadeAll(p, k.shades);
    k.over?.(p, s);
    eyes(p, s, -12, -7, -13, k);
    if (s.awake) p.rect(-10, -9, 2, 2, k.nose ?? C.rose);
    else p.set(-9, -9, k.nose ?? C.rose);
    blush(p, -14, -4, -9, k.blush ?? C.pink);
  };
}

// The default, exactly as it always looked (art.js drawCat), so the game is unchanged until you pick.
function mochi(p, s) {
  const body = C.cream;
  p.cap(9, -4, 17, -6, 1.6, body);
  p.cap(17, -6, s.f ? 19 : 15, -14, 1.6, body);
  p.ell(0, -5.5, 12, 6, body);
  p.ell(-8, -11, 6.5, 6, body);
  p.art(-14, -19, EAR, { '#': C.peach });
  p.art(-6, -19, EAR, { '#': body });
  p.rim(body, C.creamShade, 0, 1, 2);
  p.rect(2, -10, 6, 3, C.peach);
  if (s.awake) {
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
}

const SOOT = '#4a4456';
const SOOT_SHADE = '#363141';
const SOOT_HI = '#726b80';

const nori = cat({ // black cat, gold eyes
  body: SOOT, shade: SOOT_SHADE, hi: SOOT_HI, lid: '#b3a8c8', eye: '#ffd24a', pupil: INK, nose: C.pink, blush: '#c56e8e',
  over: (p) => { p.set(-13, -17, C.rose); p.set(-5, -17, C.rose); },
});

const TABBY = '#f5a35a';
const mango = cat({ // orange tabby
  body: TABBY, shade: '#d27c3a', blush: '#ff8a8a',
  over: (p) => {
    const st = '#c4612a';
    for (const x of [-10, -8, -6]) p.rect(x, -16, 1, 2, st); // forehead stripes
    p.set(-9, -17, st);
    p.set(-7, -17, st);
    for (const x of [-1, 3, 7]) p.rect(x, -10, 2, 4, st); // back stripes
    p.rect(11, -8, 1, 3, st);
  },
});

const maki = cat({ // calico: white with orange and black patches
  body: '#fffaf2', shade: '#ddd0c4', earL: '#f29b4c', earR: '#4a3d50', tail: '#4a3d50',
  shades: [['#f29b4c', '#cc7634'], ['#4a3d50', '#352b3c']],
  under: (p) => {
    p.ell(4, -8, 5, 3.5, '#4a3d50');
    p.ell(-2, -9, 3, 2.5, '#f29b4c');
    p.ell(10, -6, 2.5, 3, '#f29b4c');
    p.ell(-12, -14, 2.5, 2.5, '#f29b4c');
    p.ell(-4, -15, 2, 2, '#4a3d50');
  },
});

const latte = cat({ // siamese: fawn with dark points and blue eyes
  body: '#f6e6cc', shade: '#dac3a3', earL: '#5c4038', earR: '#5c4038', tail: '#5c4038', eye: '#2f5fb8', glint: '#9ad0ff',
  shades: [['#5c4038', '#44302c']],
  under: (p) => {
    p.ell(-8.5, -8, 3.5, 2.5, '#8a6656'); // muzzle mask
    p.ell(-8, -1, 3, 1.4, '#5c4038'); // front paws
  },
  nose: '#3b2a2a',
});

const earl = cat({ // grey with a white bib and copper eyes
  body: '#a4a8b8', shade: '#80849a', eye: '#d9792e', pupil: INK,
  shades: [['#ffffff', '#dcdde6']],
  under: (p) => {
    p.ell(-6, -3, 3.5, 3, '#ffffff'); // bib
    p.ell(-8.5, -7.5, 3, 1.8, '#ffffff'); // muzzle
  },
  over: (p) => { p.rect(-9, -17, 3, 1, '#8a8ea2'); p.rect(-10, -16, 1, 1, '#8a8ea2'); p.rect(-6, -16, 1, 1, '#8a8ea2'); },
});

const jazz = cat({ // tuxedo with a little bow tie
  body: SOOT, shade: SOOT_SHADE, hi: SOOT_HI, tip: '#ffffff', lid: '#b3a8c8', eye: '#9be36a', pupil: INK, nose: C.pink, blush: '#c56e8e',
  shades: [['#ffffff', '#dcd6e6']],
  under: (p) => {
    p.ell(-8.5, -7.5, 3.6, 2.4, '#ffffff'); // muzzle
    p.ell(-5, -2.5, 4, 3, '#ffffff'); // chest
    p.ell(-11, -1.5, 2.2, 1.2, '#ffffff'); // paws
  },
  over: (p) => { // bow tie
    p.art(-10, -5, ['#...#', '##.##', '#...#'], { '#': '#ff5f7a' });
    p.set(-8, -4, '#c23a58');
  },
});

// ---- dogs and friends with fur ----------------------------------------------------------------------

const SHIBA = '#e9a25c';
const SHIBA_SHADE = '#c47b3a';
const CREAMY = '#fff3dc';

function biscuit(p, s) { // shiba: curled tail, eyebrow dots, cream cheeks
  p.ell(1, -5.5, 12.5, 6, SHIBA);
  p.art(-16, -22, ['.#..', '.##.', '####', '####', '####'], { '#': SHIBA });
  p.art(-5, -22, ['..#.', '.##.', '####', '####', '####'], { '#': SHIBA });
  p.ell(-8, -11.5, 7, 6.5, SHIBA);
  p.rim(SHIBA, SHIBA_SHADE, 0, 1, 2);
  // the curl: a thick hook of a tail up off the rump and over the back, cream inside, wagging a pixel
  const w = s.f ? 1 : 0;
  chain(p, [[10, -8], [12.5, -12], [11.5 + w, -16], [8.5 + w, -17], [6.5 + w, -14.5]], 2, () => SHIBA);
  p.rim(SHIBA, SHIBA_SHADE, 0, 1, 1);
  chain(p, [[11, -11], [10.5, -14], [8.5 + w, -14.5]], 0.7, () => CREAMY);
  p.rect(-15, -20, 1, 2, '#f7c9a8');
  p.rect(-3, -20, 1, 2, '#f7c9a8');
  p.ell(-8.5, -8, 5, 3, CREAMY); // urajiro
  p.ell(-4, -2.5, 4, 2.5, CREAMY);
  p.rect(-13, -16, 2, 1, CREAMY); // eyebrow dots
  p.rect(-6, -16, 2, 1, CREAMY);
  eyes(p, s, -13, -6, -14);
  p.rect(-9, -10, 2, 1, INK);
  if (s.awake) p.rect(-9, -8, 2, 2, C.rose);
  blush(p, -15, -3, -10);
}

const FOX = '#f07a3a';
const FOX_SHADE = '#c95a2c';
const FOX_DARK = '#4a2c3a';
const FOX_WHITE = '#fff6ec';

function maple(p, s) { // fox: tall dark-tipped ears, a big brush of a tail with a white tip
  const tx = s.f ? 16 : 15;
  p.cap(9, -5, 14, -8, 3, FOX);
  p.cap(14, -8, tx, -13, 3.2, FOX);
  p.ell(tx, -16, 2.6, 2.6, FOX_WHITE);
  p.ell(2, -5.5, 11, 5.5, FOX);
  p.art(-16, -24, ['.#..', '.##.', '.##.', '####', '####', '####', '####'], { '#': FOX });
  p.art(-4, -24, ['..#.', '.##.', '.##.', '####', '####', '####', '####'], { '#': FOX });
  p.ell(-8, -11, 7, 6, FOX);
  p.rim(FOX, FOX_SHADE, 0, 1, 2);
  p.rim(FOX_WHITE, '#e8d6cc', 1, 0, 1);
  p.ell(-9, -1.5, 3.5, 1.3, FOX_DARK); // dark socks
  p.ell(7, -1.3, 2.5, 1.2, FOX_DARK);
  // ear tips and insides
  p.rect(-15, -24, 1, 1, FOX_DARK); p.rect(-15, -23, 2, 1, FOX_DARK);
  p.rect(-2, -24, 1, 1, FOX_DARK); p.rect(-3, -23, 2, 1, FOX_DARK);
  p.rect(-14, -20, 1, 2, CREAMY); p.rect(-2, -20, 1, 2, CREAMY);
  // white cheeks and chest
  p.ell(-11.5, -8.5, 3, 2.4, FOX_WHITE);
  p.ell(-4.5, -8.5, 3, 2.4, FOX_WHITE);
  p.ell(-8, -7.5, 2.2, 1.6, FOX_WHITE);
  p.ell(-3, -3.5, 3, 2, FOX_WHITE);
  eyes(p, s, -12, -5, -13);
  p.rect(-9, -9, 2, 1, INK);
  if (s.awake) p.rect(-9, -7, 2, 1, C.rose);
  blush(p, -14, -2, -10);
}

const RUST = '#d0603a';
const RUST_SHADE = '#a8462e';
const RP_DARK = '#5a2c34';
const RP_PALE = '#f6c48e';

function momo(p, s) { // red panda: white face markings, ringed tail, dark legs
  const tipX = s.f ? 16 : 15;
  chain(p, [[8, -5], [13, -6], [16, -10], [tipX, -15], [tipX - 1, -18]], 2.6, (i, n) => (i === n - 1 ? RP_DARK : i % 2 ? RP_PALE : RUST));
  p.ell(0, -5.5, 12, 6, RUST);
  p.art(-16, -20, ['.##.', '####', '####'], { '#': '#fff6ec' });
  p.art(-4, -20, ['.##.', '####', '####'], { '#': '#fff6ec' });
  p.rect(-15, -19, 2, 2, RP_DARK);
  p.rect(-3, -19, 2, 2, RP_DARK);
  p.ell(-8, -11, 7, 6, RUST);
  p.rim(RUST, RUST_SHADE, 0, 1, 2);
  p.ell(-8, -1.5, 4.5, 1.6, RP_DARK); // front legs
  p.ell(8, -1.2, 3, 1.3, RP_DARK);
  // face: white muzzle and brows, red tear marks
  p.ell(-8.5, -8, 4, 2.6, '#fff6ec');
  p.rect(-13, -16, 3, 2, '#fff6ec');
  p.rect(-6, -16, 3, 2, '#fff6ec');
  p.rect(-14, -11, 1, 3, RUST_SHADE);
  p.rect(-3, -11, 1, 3, RUST_SHADE);
  eyes(p, s, -12, -6, -14);
  p.rect(-9, -9, 2, 1, INK);
  if (s.awake) p.rect(-9, -7, 2, 1, C.rose);
  blush(p, -13, -5, -10);
}

const PANDA_W = '#fbf7f2';
const PANDA_K = '#33293d';

function bao(p, s) { // panda
  p.ell(0, -5.5, 12, 6, PANDA_W);
  p.ell(-13.5, -16.5 + (s.f ? 0 : 1), 2.4, 2.4, PANDA_K); // one ear twitches
  p.ell(-2.5, -16.5, 2.4, 2.4, PANDA_K);
  p.ell(-8, -11, 7, 6.2, PANDA_W);
  p.ell(12, -7, 1.6, 1.6, PANDA_W);
  p.rim(PANDA_W, '#d9d0dc', 0, 1, 2);
  p.ell(-7, -1.8, 4.5, 2.2, PANDA_K); // arms
  p.ell(9, -2.5, 3.5, 2.6, PANDA_K); // leg
  p.ell(2, -10.5, 4, 1.4, PANDA_K); // shoulder band
  p.ell(-11.5, -11.5, 2.2, 2.6, PANDA_K); // eye patches
  p.ell(-4.5, -11.5, 2.2, 2.6, PANDA_K);
  if (s.awake && s.fever) eyes(p, s, -12, -5, -13);
  else if (s.awake) {
    p.rect(-12, -12, 1, 2, C.white);
    p.rect(-5, -12, 1, 2, C.white);
  } else {
    p.rect(-13, -11, 2, 1, '#9a8fae');
    p.rect(-4, -11, 2, 1, '#9a8fae');
  }
  p.rect(-9, -9, 2, 1, INK);
  if (s.awake) p.rect(-9, -7, 2, 1, C.rose);
  blush(p, -14, -3, -8);
}

const BUN = '#fffafc';
const BUN_SHADE = '#e2d2e0';

function dango(p, s) { // bunny: ears laid back while it naps, straight up when it calls
  p.ell(12, -6, 2.6, 2.6, BUN);
  p.ell(1, -5, 11, 5.5, BUN);
  if (s.awake) {
    p.cap(-11, -12, -12, -21, 1.7, BUN);
    p.cap(-5, -12, -4, -21, 1.7, BUN);
  } else { // one ear up and twitching, the other flopped over sideways
    p.cap(-5, -12, -2, s.f ? -20 : -19, 1.7, BUN);
    p.cap(-11, -13, -16, -9, 1.7, BUN);
  }
  p.ell(-8, -9, 6.5, 5.5, BUN);
  p.rim(BUN, BUN_SHADE, 0, 1, 2);
  if (s.awake) {
    p.rect(-12, -20, 1, 6, C.pink);
    p.rect(-4, -20, 1, 6, C.pink);
  } else {
    p.cap(-4, -14, -2.5, s.f ? -19 : -18, 0.5, C.pink);
    p.cap(-12.5, -12, -15, -10, 0.5, C.pink);
  }
  eyes(p, s, -12, -6, -11);
  p.rect(-9, -7, 2, 1, C.rose);
  if (s.awake) p.set(-9, -6, INK), p.set(-8, -6, INK);
  blush(p, -14, -3, -7);
}

// ---- frog and goat -----------------------------------------------------------------------------------

const FROG = '#7ccf6a';
const FROG_SHADE = '#55a24e';
const FROG_BELLY = '#e6f2b0';

function kero(p, s) { // frog: eye bumps, a wide smile, a throat that puffs up to croak
  p.ell(-9, -3, 4, 3, FROG); // hind legs
  p.ell(9, -3, 4, 3, FROG);
  p.ell(0, -6, 9, 5.5, FROG);
  p.ell(0, -11, 10, 5.5, FROG);
  p.ell(-6, -16, 3.2, 3, FROG); // eye bumps
  p.ell(6, -16, 3.2, 3, FROG);
  p.rim(FROG, FROG_SHADE, 0, 1, 2);
  p.rim(FROG, '#b4ee94', 0, -1, 1);
  p.ell(0, -4.5, 5.5, 3.5, FROG_BELLY);
  p.rim(FROG_BELLY, '#cfe08e', 0, 1, 1);
  p.rect(-6, -1, 3, 1, FROG_SHADE); // front toes
  p.rect(3, -1, 3, 1, FROG_SHADE);
  eyes(p, s, -7, 5, -17);
  if (s.awake) { // croak: mouth open, throat puffed
    p.rect(-3, -10, 6, 2, INK);
    p.rect(-2, -9, 4, 1, C.rose);
    p.ell(0, -5.5, 4.5, 2.6, '#ffd6e0');
  } else {
    p.rect(-3, -10, 6, 1, INK);
    p.set(-4, -11, INK);
    p.set(3, -11, INK);
    if (s.f) p.ell(0, -5, 6, 4, FROG_BELLY); // a slow breath
  }
  blush(p, -10, 8, -11);
}

const GOAT = '#fbf4ea';
const GOAT_SHADE = '#dccfc0';
const GOAT_HEAD = '#c47a4a';
const GOAT_HEAD_SHADE = '#a05c36';
const HORN = '#d8c8b0';

function nibbles(p, s) { // baby goat, the G.O.A.T.: white kid with a caramel head, little horns, a beard, a gold bell
  p.cap(11, -9, s.f ? 14 : 13, -13, 1.3, GOAT); // tail
  p.ell(2, -5.5, 11, 5.5, GOAT);
  p.rim(GOAT, GOAT_SHADE, 0, 1, 2);
  p.cap(-11, -16, -12, -20, 1.1, HORN);
  p.cap(-5, -16, -4, -20, 1.1, HORN);
  p.rim(HORN, '#a8967e', 1, 0, 1);
  p.ell(-15.5, -12, 3, 1.6, GOAT_HEAD); // floppy ears
  p.ell(-0.5, -12, 3, 1.6, GOAT_HEAD);
  p.ell(-8, -11, 6, 6, GOAT_HEAD);
  p.rim(GOAT_HEAD, GOAT_HEAD_SHADE, 0, 1, 1);
  p.rect(-17, -12, 2, 1, C.pink);
  p.rect(0, -12, 2, 1, C.pink);
  p.rect(-9, -16, 2, 7, GOAT); // white blaze
  p.ell(-8.5, -7.5, 2.8, 2, GOAT); // muzzle
  p.set(-10, -8, INK);
  p.set(-7, -8, INK);
  p.art(-9, -5, ['##', '##', '##', '.#'], { '#': GOAT_HEAD }); // beard
  p.cap(-11, -1.5, -5, -1.5, 1.3, GOAT); // folded front legs, dark hooves
  p.rim(GOAT, GOAT_SHADE, 0, 1, 1);
  p.rect(-13, -2, 2, 2, '#5a4a52');
  p.rect(-5, -6, 4, 1, C.rose); // collar and bell
  p.rect(-4, -5, 2, 2, C.gold);
  p.set(-4, -5, C.goldLight);
  eyes(p, s, -12, -6, -13);
  if (s.awake) p.rect(-9, -6, 2, 1, C.rose);
  blush(p, -14, -3, -10);
}

// ---- birds -----------------------------------------------------------------------------------------

const NAVY = '#3f5590';
const NAVY_SHADE = '#2f4070';
const BEAK = '#ffa53a';

function pebble(p, s) { // penguin, upright, flippers out when it calls
  const fy = s.awake ? -12 : s.f ? -9 : -8;
  p.ell(-8.5, fy, 2, 4.5, NAVY);
  p.ell(8.5, fy, 2, 4.5, NAVY);
  p.ell(0, -10, 9, 10, NAVY);
  p.rim(NAVY, NAVY_SHADE, 0, 1, 2);
  p.rim(NAVY, '#6a82c0', 0, -1, 1);
  p.ell(0, -7, 6.5, 6.5, C.white);
  p.ell(-3, -13, 3.6, 3.4, C.white);
  p.ell(3, -13, 3.6, 3.4, C.white);
  p.rim(C.white, '#d6dcef', 0, 1, 1);
  p.rect(-5, -1, 3, 1, BEAK);
  p.rect(2, -1, 3, 1, BEAK);
  eyes(p, s, -4, 2, -15);
  p.rect(-2, -12, 4, 1, BEAK);
  if (s.awake) { p.rect(-1, -11, 2, 1, C.rose); p.rect(-1, -10, 2, 1, BEAK); } else p.rect(-1, -11, 2, 1, BEAK);
  blush(p, -7, 5, -12);
}

const OWL = '#a06e4e';
const OWL_SHADE = '#7a4f3a';
const OWL_FACE = '#f6dfb4';

function cocoa(p, s) { // owl: ear tufts, a heart of a face, one eye open while it naps
  p.art(-9, -22, ['#..', '##.', '###'], { '#': OWL });
  p.art(6, -22, ['..#', '.##', '###'], { '#': OWL });
  p.ell(0, -10, 9.5, 10, OWL);
  p.rim(OWL, OWL_SHADE, 0, 1, 2);
  p.ell(-8, -8, 2.5, 5.5, OWL_SHADE); // wings
  p.ell(8, -8, 2.5, 5.5, OWL_SHADE);
  p.ell(0, -5, 5.5, 4.5, '#d9b48a'); // belly with chevrons
  for (const [x, y] of [[-3, -6], [1, -6], [-1, -3]]) p.art(x, y, ['#.#', '.#.'], { '#': OWL });
  p.ell(-3.5, -13.5, 3.8, 3.6, OWL_FACE);
  p.ell(3.5, -13.5, 3.8, 3.6, OWL_FACE);
  if (!s.awake && s.f) { // peeks with one eye
    p.rect(-6, -14, 3, 1, INK);
    p.rect(3, -14, 2, 2, INK);
  } else eyes(p, s, -5, 3, -16);
  p.rect(-1, -12, 2, 2, C.gold);
  if (s.awake) p.rect(-1, -10, 2, 1, C.rose);
  else p.set(-1, -10, C.gold), p.set(0, -10, C.gold);
  blush(p, -7, 5, -12);
  p.rect(-4, -1, 2, 1, C.gold);
  p.rect(2, -1, 2, 1, C.gold);
}

const DUCK = '#ffd84a';
const DUCK_SHADE = '#e6aa2e';

function sunny(p, s) { // duckling: a tuft on top, a wide little bill
  p.art(10, s.f ? -13 : -12, ['..#', '.##', '###', '###'], { '#': DUCK });
  p.ell(2, -5, 10.5, 5, DUCK);
  p.ell(-7.5, -10, 6, 5.5, DUCK);
  p.art(-9, -17, s.f ? ['.#.', '##.'] : ['#..', '.##'], { '#': DUCK });
  p.rim(DUCK, DUCK_SHADE, 0, 1, 2);
  p.ell(4, -6, 4, 2.4, DUCK_SHADE); // wing
  p.rect(2, -8, 4, 1, '#fff0a0');
  eyes(p, s, -11, -5, -13);
  if (s.awake) {
    p.rect(-10, -9, 4, 1, BEAK);
    p.rect(-10, -8, 4, 1, C.rose);
    p.rect(-9, -7, 2, 1, BEAK);
  } else {
    p.rect(-10, -9, 4, 2, BEAK);
    p.rect(-9, -9, 2, 1, '#ffc46a');
  }
  blush(p, -13, -4, -10);
}

// ---- small and round -----------------------------------------------------------------------------------

const HAM = '#f2b46a';
const HAM_SHADE = '#d08c48';
const HAM_WHITE = '#fff6ea';

function peanut(p, s) { // hamster: a ball with cheeks, holding a sunflower seed
  const er = s.f ? 0 : 1;
  p.ell(-6.5, -15 + er, 2.4, 2.4, HAM);
  p.ell(6.5, -15, 2.4, 2.4, HAM);
  p.ell(0, -8, 10.5, 8, HAM);
  p.ell(0, -4.5, 8, 4.5, HAM_WHITE);
  const ch = s.awake ? 4 : 3;
  p.ell(-6.5, -6.5, ch, 3, HAM_WHITE);
  p.ell(6.5, -6.5, ch, 3, HAM_WHITE);
  p.ell(0, -8.5, 3.5, 2, HAM_WHITE);
  p.rim(HAM, HAM_SHADE, 0, 1, 2);
  p.rim(HAM_WHITE, '#e8d8cc', 0, 1, 1);
  p.ell(-6.5, -15 + er, 1, 1, C.pink);
  p.ell(6.5, -15, 1, 1, C.pink);
  eyes(p, s, -5, 3, -12);
  p.rect(-1, -9, 2, 1, C.rose);
  if (s.awake) p.rect(-1, -7, 2, 1, INK);
  p.rect(-4, -4, 2, 2, C.pink); // paws
  p.rect(2, -4, 2, 2, C.pink);
  blush(p, -8, 6, -9);
}

const SHELL = '#6faa58';
const SHELL_SHADE = '#4f8a44';
const SHELL_LIGHT = '#9ccf72';
const SKIN = '#b6e08c';
const SKIN_SHADE = '#8cc070';

function matcha(p, s) { // turtle: tucked in to nap, head out on a neck to call
  const out = s.awake;
  p.cap(13, -3, 16, -3, 1, SKIN); // tail
  p.ell(-6, -1.5, 2.2, 1.5, SKIN); // feet
  p.ell(9, -1.5, 2.2, 1.5, SKIN);
  if (out) {
    p.cap(-6, -6, -11, -9, 2.6, SKIN);
    p.ell(-12, -11, 5.5, 5, SKIN);
  } else p.ell(-9, -6.5, 5, 4.5, SKIN);
  p.rim(SKIN, SKIN_SHADE, 0, 1, 1);
  p.ell(3, -6, 10.5, 9, SHELL);
  // clip the dome flat at the rim
  for (let y = -5; y <= 2; y++) for (let x = -10; x <= 16; x++) if (p.is(x, y, SHELL)) p.set(x, y, SKIN);
  p.rim(SHELL, SHELL_SHADE, 0, 1, 1);
  p.ell(3, -10, 3.2, 2.6, SHELL_LIGHT); // plates
  p.ell(-3.5, -7.5, 2.2, 1.8, SHELL_LIGHT);
  p.ell(9.5, -7.5, 2.2, 1.8, SHELL_LIGHT);
  p.rect(-7, -5, 21, 2, '#e9d58c'); // rim of the shell
  p.rect(-6, -4, 19, 1, '#c9b06a');
  if (out) {
    eyes(p, s, -15, -10, -13);
    p.rect(-13, -9, 2, 1, C.rose);
    blush(p, -17, -8, -10);
  } else {
    eyes(p, s, -12, -7, -9);
    blush(p, -13, -5, -5);
  }
}

const AXO = '#ffb6cc';
const AXO_SHADE = '#e88aa8';
const GILL = '#e8507f';

function sakura(p, s) { // axolotl: feathery gills, a wide smile, a finned tail
  const tw = s.f ? -1 : 0;
  p.cap(8, -4, 17, -6 + tw, 2.4, AXO);
  p.cap(10, -7, 17, -9 + tw, 1.2, '#ffd9e4'); // fin
  // gills: three fronds a side, under the head so only their tips show
  const fr = s.awake ? 1 : 0;
  for (const [ax, ay, bx, by] of [[-12, -11, -16 - fr, -16 - fr], [-13, -9, -17, -11], [-12, -7, -17, -6 + fr]]) p.cap(ax, ay, bx, by, 1, GILL);
  for (const [ax, ay, bx, by] of [[-4, -11, 0 + fr, -16 - fr], [-3, -9, 2, -13], [-3, -8, 4, -10 - fr]]) p.cap(ax, ay, bx, by, 1, GILL);
  p.ell(1, -4.5, 9.5, 4.5, AXO);
  p.ell(-8, -8.5, 7, 5.5, AXO);
  p.ell(-6, -1.2, 1.6, 1.2, AXO); // legs
  p.ell(6, -1.2, 1.6, 1.2, AXO);
  p.rim(AXO, AXO_SHADE, 0, 1, 2);
  eyes(p, s, -13, -4, -11);
  if (s.awake) p.rect(-9, -7, 2, 2, C.rose);
  else {
    p.rect(-10, -6, 4, 1, INK);
    p.set(-11, -7, INK);
    p.set(-6, -7, INK);
  }
  blush(p, -15, -2, -8, '#ff7fa0');
}

const CAPY = '#b37d52';
const CAPY_SHADE = '#8d5c3a';
const CAPY_NOSE = '#6e4630';
const YUZU = '#ffd23a';

function yuzu(p, s) { // capybara: a boxy loaf, unbothered, with a yuzu balanced on its head
  p.ell(4, -6.5, 12, 6.5, CAPY);
  p.ell(-14.5, -16, 1.6, 1.6, CAPY); // ears
  p.ell(-2.5, -16, 1.6, 1.6, CAPY);
  p.rect(-15, -16, 14, 13, CAPY);
  for (const [x, y] of [[-15, -16], [-2, -16], [-15, -4], [-2, -4]]) p.put(x + p.ox, y + p.oy, 0);
  p.rim(CAPY, CAPY_SHADE, 0, 1, 2);
  p.ell(-8.5, -7, 4.5, 2.8, CAPY_NOSE); // the big nose
  p.rect(-10, -8, 1, 1, INK);
  p.rect(-7, -8, 1, 1, INK);
  p.ell(-14.5, -16, 0.8, 0.8, CAPY_NOSE);
  p.ell(-2.5, -16, 0.8, 0.8, CAPY_NOSE);
  if (s.awake) eyes(p, s, -13, -5, -13);
  else { p.rect(-14, -11, 3, 1, INK); p.rect(-5, -11, 3, 1, INK); }
  blush(p, -15, -3, -10);
  const yx = s.f ? -9 : -8; // the yuzu wobbles
  p.ell(yx + 0.5, -19, 3.2, 2.8, YUZU);
  p.rim(YUZU, '#e8a82a', 0, 1, 1);
  p.set(yx - 1, -20, '#fff4b0');
  p.rect(yx, -23, 1, 1, '#6fae4a');
  p.rect(yx + 1, -23, 2, 1, '#8fd36a');
}

// ---- make-believe -------------------------------------------------------------------------------------

const DRAGON = '#7fd6b4';
const DRAGON_SHADE = '#55ad94';
const DRAGON_WING = '#4f9e9a';
const SPIKE = '#ff8fb0';

function ember(p, s) { // baby dragon: horns, back spikes, a little wing, a puff of flame when it calls
  const tx = s.f ? 17 : 16;
  p.cap(9, -4, 14, -6, 1.8, DRAGON);
  p.cap(14, -6, tx, -10, 1.6, DRAGON);
  p.art(tx - 1, -14, ['.#.', '###', '.#.'], { '#': SPIKE });
  for (const [x, y] of [[-1, -13], [3, -13], [7, -12]]) p.art(x, y, ['.#.', '###'], { '#': SPIKE });
  p.ell(1, -5.5, 11, 6, DRAGON);
  p.cap(-12, -15, -13, -18, 1.1, C.goldLight); // horns
  p.cap(-4, -15, -3, -18, 1.1, C.goldLight);
  p.ell(-8, -10.5, 7, 6, DRAGON);
  p.rim(DRAGON, DRAGON_SHADE, 0, 1, 2);
  p.art(1, -12, ['....#', '..###', '.####', '#####'], { '#': DRAGON_WING }); // wing
  p.rect(2, -9, 4, 1, '#7ac4bc');
  p.rim(C.goldLight, C.goldDeep, 1, 0, 1);
  p.ell(-2, -2.5, 5, 2, '#fff0b8'); // belly
  p.rect(-5, -3, 1, 2, '#ead592');
  p.rect(-2, -3, 1, 2, '#ead592');
  p.rect(1, -3, 1, 2, '#ead592');
  eyes(p, s, -12, -6, -13);
  p.set(-10, -9, INK);
  p.set(-7, -9, INK);
  if (s.awake) {
    p.rect(-9, -8, 2, 1, C.rose);
    p.art(-19, -10, ['.##', '###', '.##'], { '#': '#ffb347' }); // a puff of flame
    p.art(-18, -9, ['##'], { '#': C.goldLight });
  }
  blush(p, -14, -3, -10);
}

const BOO = '#fbf8ff';
const BOO_SHADE = '#d9cdf0';

function mallow(p, s) { // little ghost: wavy hem, tiny arms that go up to say boo
  p.ell(0, -12, 8.5, 9, BOO);
  p.rect(-8, -12, 17, 9, BOO);
  const ph = s.f ? 1 : 0;
  for (const x of [-6, 0, 6]) p.ell(x + ph + 0.5, -2.5, 2.6, 1.8, BOO);
  if (s.awake) {
    p.ell(-10, -11, 1.8, 2.4, BOO);
    p.ell(11, -11, 1.8, 2.4, BOO);
  } else {
    p.ell(-9.5, -7, 1.8, 1.6, BOO);
    p.ell(10.5, -7, 1.8, 1.6, BOO);
  }
  p.rim(BOO, BOO_SHADE, 0, 1, 2);
  p.rim(BOO, BOO_SHADE, 1, 0, 1);
  eyes(p, s, -4, 3, -14);
  if (s.awake) p.rect(-1, -10, 3, 2, INK), p.rect(0, -9, 1, 1, C.rose);
  else p.rect(0, -10, 1, 1, INK);
  blush(p, -6, 5, -11);
}

const BOT = '#a9bfd8';
const BOT_SHADE = '#7f96b4';
const SCREEN = '#26304c';
const LED = '#7cf0e0';

function chip(p, s) { // tiny robot: a screen for a face, an antenna that lights up
  p.rect(-6, -10, 12, 8, BOT); // body
  p.rect(-7, -2, 5, 2, '#5d6a86'); // treads
  p.rect(2, -2, 5, 2, '#5d6a86');
  p.rect(-11, -17, 2, 5, '#7f96b4'); // ear bolts
  p.rect(9, -17, 2, 5, '#7f96b4');
  p.rect(-9, -20, 18, 11, BOT); // head
  for (const [x, y] of [[-9, -20], [8, -20], [-9, -10], [8, -10]]) p.put(x + p.ox, y + p.oy, 0);
  p.rim(BOT, BOT_SHADE, 0, 1, 2);
  p.rim(BOT, '#dbe8f6', 0, -1, 1);
  p.cap(0, -21, 0, -22, 0.5, '#5d6a86');
  p.ell(0, -23, 1.6, 1.6, s.awake ? '#ff5f7a' : s.f ? '#ff9fb0' : '#7a6a8a');
  if (s.awake) p.set(-1, -24, C.white);
  p.rect(-7, -18, 14, 7, SCREEN);
  for (const [x, y] of [[-7, -18], [6, -18], [-7, -12], [6, -12]]) p.set(x, y, BOT);
  eyes(p, s, -4, 2, -17, { eye: LED, lid: LED });
  if (s.awake) p.rect(-1, -14, 2, 1, LED);
  p.rect(-3, -7, 6, 3, '#dbe8f6'); // chest panel
  p.rect(-2, -6, 2, 1, s.awake ? '#ff5f7a' : C.gold);
  p.rect(1, -6, 1, 1, LED);
  blush(p, -6, 4, -13, '#ff7fa8');
}

const QUILL = '#8a6248';
const QUILL_DARK = '#6a4836';
const QUILL_TIP = '#c9a27c';
const HEDGE_FACE = '#f6dcb6';

function hazel(p, s) { // hedgehog: a coat of spikes around a round little face
  const br = s.f ? 0.5 : 0; // breathing
  // spikes all round the back
  for (let a = 0; a <= 12; a++) {
    const ang = Math.PI * (1.02 + a * 0.083);
    const cx = 2 + Math.cos(ang) * 11;
    const cy = -6 + Math.sin(ang) * (8 + br);
    p.cap(cx, cy, cx + Math.cos(ang - 0.35) * 3.2, cy + Math.sin(ang - 0.35) * 3.2, 0.9, QUILL);
  }
  p.ell(2, -6, 12, 7.5 + br, QUILL);
  p.rim(QUILL, QUILL_DARK, 0, 1, 2);
  for (const [x, y] of [[0, -12], [5, -11], [9, -8], [-3, -10], [3, -7], [8, -4], [12, -6]]) p.rect(x, y, 2, 1, QUILL_TIP);
  p.ell(-9, -7, 6, 5.5, HEDGE_FACE);
  p.ell(-14, -12, 1.8, 1.8, '#d6a888'); // ears
  p.ell(-4, -12, 1.8, 1.8, '#d6a888');
  p.ell(-8, -1.2, 3.5, 1.2, HEDGE_FACE);
  p.rim(HEDGE_FACE, '#e0bd94', 0, 1, 1);
  eyes(p, s, -13, -7, -10);
  p.rect(-10, -6, 2, 2, INK); // button nose
  if (s.awake) p.rect(-10, -4, 2, 1, C.rose);
  blush(p, -15, -5, -6);
}

// ---- the catalog ----------------------------------------------------------------------------------

const MEW = { wave: 'sine', f0: 640, f1: 1080, sweep: 0.06, len: 0.11, v: 0.07 };

export const PETS = [
  { id: 'cat', name: 'mochi', noun: 'the cat', blurb: 'naps until it is her turn', call: MEW, draw: rig('cat', mochi) },
  { id: 'blackcat', name: 'nori the black cat', noun: 'the cat', blurb: 'lucky for you, actually', call: { wave: 'sine', f0: 560, f1: 920, sweep: 0.07, len: 0.12, v: 0.07 }, draw: rig('blackcat', nori) },
  { id: 'tabby', name: 'mango the tabby', noun: 'the cat', blurb: 'orange, loud, no regrets', call: { wave: 'triangle', f0: 600, f1: 1000, sweep: 0.05, len: 0.1, v: 0.07 }, draw: rig('tabby', mango) },
  { id: 'calico', name: 'maki the calico', noun: 'the cat', blurb: 'three colours, one attitude', call: { wave: 'sine', f0: 720, f1: 1180, sweep: 0.05, len: 0.1, v: 0.07 }, draw: rig('calico', maki) },
  { id: 'siamese', name: 'latte the siamese', noun: 'the cat', blurb: 'has opinions about your form', call: { wave: 'triangle', f0: 820, f1: 1260, sweep: 0.07, len: 0.12, v: 0.06 }, draw: rig('siamese', latte) },
  { id: 'greycat', name: 'earl grey the cat', noun: 'the cat', blurb: 'steeped in chill', call: { wave: 'sine', f0: 500, f1: 820, sweep: 0.07, len: 0.12, v: 0.07 }, draw: rig('greycat', earl) },
  { id: 'tuxedo', name: 'jazz the tuxedo cat', noun: 'the cat', blurb: 'dressed for the encore', call: { wave: 'triangle', f0: 660, f1: 990, sweep: 0.05, len: 0.1, v: 0.07 }, draw: rig('tuxedo', jazz) },
  { id: 'shiba', name: 'biscuit the shiba', noun: 'the shiba', blurb: 'much rhythm, very wow', call: { wave: 'sawtooth', f0: 430, f1: 220, sweep: 0.07, len: 0.1, v: 0.05 }, draw: rig('shiba', biscuit) },
  { id: 'fox', name: 'maple the fox', noun: 'the fox', blurb: 'sly on the off-beat', call: { wave: 'triangle', f0: 980, f1: 640, sweep: 0.05, len: 0.08, v: 0.07 }, draw: rig('fox', maple) },
  { id: 'redpanda', name: 'momo the red panda', noun: 'the red panda', blurb: 'fluffiest tail in the league', call: { wave: 'triangle', f0: 1150, f1: 1450, sweep: 0.04, len: 0.07, v: 0.06 }, draw: rig('redpanda', momo) },
  { id: 'panda', name: 'bao the panda', noun: 'the panda', blurb: 'bamboo, beats, back to bed', call: { wave: 'triangle', f0: 340, f1: 270, sweep: 0.09, len: 0.12, v: 0.08 }, draw: rig('panda', bao) },
  { id: 'bunny', name: 'dango the bunny', noun: 'the bunny', blurb: 'ears up when the beat drops', call: { wave: 'sine', f0: 1500, f1: 1900, sweep: 0.04, len: 0.06, v: 0.06 }, draw: rig('bunny', dango) },
  { id: 'frog', name: 'kero the frog', noun: 'the frog', blurb: 'ribbit on the one', call: { wave: 'square', f0: 150, f1: 105, sweep: 0.08, len: 0.12, v: 0.05 }, draw: rig('frog', kero) },
  { id: 'penguin', name: 'pebble the penguin', noun: 'the penguin', blurb: 'cool under pressure', call: { wave: 'square', f0: 620, f1: 520, sweep: 0.06, len: 0.09, v: 0.05 }, draw: rig('penguin', pebble) },
  { id: 'owl', name: 'cocoa the owl', noun: 'the owl', blurb: 'up late, never off-beat', call: { wave: 'sine', f0: 440, f1: 370, sweep: 0.1, len: 0.14, v: 0.08 }, draw: rig('owl', cocoa) },
  { id: 'goat', name: 'nibbles the g.o.a.t.', noun: 'the goat', blurb: 'greatest of all time. baa.', call: { wave: 'sawtooth', f0: 520, f1: 440, sweep: 0.12, len: 0.14, v: 0.05 }, draw: rig('goat', nibbles) },
  { id: 'duckling', name: 'sunny the duckling', noun: 'the duckling', blurb: 'peeps in perfect time', call: { wave: 'triangle', f0: 1800, f1: 2300, sweep: 0.04, len: 0.07, v: 0.06 }, draw: rig('duckling', sunny) },
  { id: 'hamster', name: 'peanut the hamster', noun: 'the hamster', blurb: 'cheeks full of beats', call: { wave: 'sine', f0: 1900, f1: 2300, sweep: 0.03, len: 0.05, v: 0.06 }, draw: rig('hamster', peanut) },
  { id: 'turtle', name: 'matcha the turtle', noun: 'the turtle', blurb: 'slow jams only', call: { wave: 'sine', f0: 220, f1: 340, sweep: 0.1, len: 0.13, v: 0.08 }, draw: rig('turtle', matcha) },
  { id: 'axolotl', name: 'sakura the axolotl', noun: 'the axolotl', blurb: 'smiles through every set', call: { wave: 'sine', f0: 900, f1: 1500, sweep: 0.03, len: 0.06, v: 0.07 }, draw: rig('axolotl', sakura) },
  { id: 'capybara', name: 'yuzu the capybara', noun: 'the capybara', blurb: 'unbothered. moisturized.', call: { wave: 'triangle', f0: 290, f1: 250, sweep: 0.08, len: 0.12, v: 0.08 }, draw: rig('capybara', yuzu) },
  { id: 'dragon', name: 'ember the dragon', noun: 'the dragon', blurb: 'small, spicy, on fire', call: { wave: 'sawtooth', f0: 260, f1: 520, sweep: 0.08, len: 0.12, v: 0.05 }, draw: rig('dragon', ember) },
  { id: 'ghost', name: 'mallow the ghost', noun: 'the ghost', blurb: 'boo-tiful timing', call: { wave: 'sine', f0: 760, f1: 520, sweep: 0.12, len: 0.14, v: 0.06 }, draw: rig('ghost', mallow) },
  { id: 'robot', name: 'chip the robot', noun: 'the robot', blurb: 'beep boop, on the beat', call: { wave: 'square', f0: 880, f1: 880, sweep: 0.01, len: 0.08, v: 0.05 }, draw: rig('robot', chip) },
  { id: 'hedgehog', name: 'hazel the hedgehog', noun: 'the hedgehog', blurb: 'sharp rhythm, soft heart', call: { wave: 'triangle', f0: 1250, f1: 900, sweep: 0.05, len: 0.07, v: 0.06 }, draw: rig('hedgehog', hazel) },
];
