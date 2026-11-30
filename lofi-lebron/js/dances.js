// dances.js — victory dances: what he does on the final-buzzer screen after a good game.
//
// A dance is a loop. Every frame the game asks it how he should be drawn:
//   secs          how long one pass of the loop takes
//   frame(u, n)   u: 0..1 through the pass, n: how many passes are already done. Returns options for drawBron
//                 (see bron.js): { pose, k } for a built-in pose or { rig } for one of your own, plus mood, dir,
//                 turn, and dx / dy: how far he has moved from his spot, in pixels (dy up).
//   fx            [{ u, kind }]: effects fired as the pass crosses u. kind: 'chalk' | 'confetti' | 'dust' | 'stars' | 'hearts'
// The first entry is the default.
//
// Every dance after the chalk toss poses him with a rig ({ rig, mood, dir, turn, dx, dy }), so draw it with
// drawBron(c, x + dx, FLOOR - dy, { ...f, blink, shades }). frame() is cheap (about a microsecond), returns a
// fresh object each call, and wraps any u. A pass starts and ends on the same frame with dx = dy = 0, so a
// dance loops seamlessly and can be cut off at any pass. He stays within 28px of his spot, 30px off the floor,
// and whenever a flip or cartwheel has him upside down he is high enough that a hat 40px tall clears the floor.

import { GUARD } from './bron.js';

// ---- the choreography kit ------------------------------------------------------------------------------
//
// A routine is a list of key poses on a count grid (4 or 8 counts to a loop, sometimes more). Each key is
// [count, rig, mood, { dir, dx, turn, in, e }]: he arrives in the pose ON that count, after a move that
// took `in` counts (snappy by default), and holds it until the next move starts. dir and dx carry on to
// later keys until changed; turn (quarter turns, for flips) is 0 unless a key says otherwise. Mood, dir
// and turn switch halfway through the move. Rigs are frozen at load, so a frame only blends two of them.

const EASE = {
  snap: (t) => 1 - (1 - t) ** 3, // leaves at once and settles into the key: a hit
  smooth: (t) => t * t * (3 - 2 * t),
  lin: (t) => t,
};

const NUMS = ['sink', 'lean', 'tl', 'lift', 'footB', 'footF', 'footBy', 'footFy'];
const PTS = ['elB', 'hdB', 'elF', 'hdF'];

/** A full rig: anything left out comes from the fight guard. */
const rig = (o) => Object.freeze({ ...GUARD, ...o });

function blend(a, b, t) {
  const r = {};
  for (const k of NUMS) r[k] = a[k] + (b[k] - a[k]) * t;
  for (const k of PTS) r[k] = [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t];
  const late = t >= 0.5;
  r.handB = late ? b.handB : a.handB;
  r.handF = late ? b.handF : a.handF;
  r.behind = late ? b.behind : a.behind;
  r.kick = null;
  if (a.kick || b.kick) { // a kick grows out of (or folds back into) the planted front foot
    const ka = a.kick ?? [a.footF + 4, -8 - a.footFy];
    const kb = b.kick ?? [b.footF + 4, -8 - b.footFy];
    if ((a.kick && b.kick) || (a.kick ? t < 0.7 : t > 0.3)) r.kick = [ka[0] + (kb[0] - ka[0]) * t, ka[1] + (kb[1] - ka[1]) * t];
  }
  return r;
}

/** Piecewise-linear track over the count grid: [[count, value], ...], wrapping round the loop. */
function track(counts, pts) {
  return (b) => {
    let i = pts.length - 1;
    while (i > 0 && pts[i][0] > b) i--;
    const [c0, v0] = pts[i];
    const [c1, v1] = i + 1 < pts.length ? pts[i + 1] : [pts[0][0] + counts, pts[0][1]];
    return c1 === c0 ? v1 : v0 + ((v1 - v0) * (b - c0)) / (c1 - c0);
  };
}

/** Build frame(u) from key poses. opts.dx: a track [[count, px], ...] that overrides the keys' dx (for glides). */
function routine(counts, list, opts = {}) {
  const keys = [];
  let dir = 1;
  let dx = 0;
  for (const [at, r, mood, o = {}] of list) {
    dir = o.dir ?? dir;
    dx = o.dx ?? dx;
    keys.push({ at, r, mood, dir, dx, turn: o.turn ?? 0, in: o.in ?? 0.3, e: EASE[o.e ?? 'snap'] });
  }
  const dxAt = opts.dx ? track(counts, opts.dx) : null;
  const last = keys.length - 1;
  return (u) => {
    const b = (u - Math.floor(u)) * counts;
    let j = last;
    while (j > 0 && keys[j].at > b) j--;
    let A = keys[j];
    let B = keys[(j + 1) % keys.length];
    let tB = B.at + (j === last ? counts : 0);
    if (b < keys[0].at) { // before the first key: still on the way from the last one
      A = keys[last];
      B = keys[0];
      tB = B.at;
    }
    const t = B.in > 0 ? Math.min(1, Math.max(0, (b - (tB - B.in)) / B.in)) : b >= tB ? 1 : 0;
    const e = B.e(t);
    const late = e >= 0.5;
    return {
      rig: blend(A.r, B.r, e),
      mood: late ? B.mood : A.mood,
      dir: late ? B.dir : A.dir,
      turn: late ? B.turn : A.turn,
      dx: Math.round(dxAt ? dxAt(b) : A.dx + (B.dx - A.dx) * e),
      dy: 0,
    };
  };
}

/** Effects on the count grid: [[count, kind], ...] -> [{ u, kind }]. */
const cue = (counts, list) => list.map(([c, kind]) => ({ u: c / counts, kind }));

// ---- shared key poses (facing right; x toward his front, y up-negative, from between his feet) --------

const ARMS_DOWN = { elB: [-16, -30], hdB: [-19, -20], elF: [16, -30], hdF: [19, -20], handB: 'fist', handF: 'fist' };
const STAND = rig({ sink: 0, footB: -9, footF: 8, ...ARMS_DOWN });
const BOUNCE = rig({ ...STAND, sink: 2, footB: -10, footF: 9 });
const HANDS_ON_HIPS = { elB: [-24, -36], hdB: [-15, -27], elF: [24, -36], hdF: [15, -27], handB: 'fist', handF: 'fist' };
const TADA = rig({ sink: 2, footB: -14, footF: 13, elB: [-28, -52], hdB: [-42, -70], elF: [28, -52], hdF: [42, -70], handB: 'palm', handF: 'palm' });
const V_UP = rig({ sink: 0, footB: -11, footF: 10, elB: [-27, -60], hdB: [-35, -88], elF: [27, -60], hdF: [35, -88] });

// ---- the dances --------------------------------------------------------------------------------------

// the silencer: three slow pushes of the palms — calm down, everybody — then arms folded, head shaking
const SIL_READY = rig({ sink: 0, footB: -12, footF: 11, elB: [-23, -42], hdB: [-31, -52], elF: [23, -42], hdF: [31, -52], handB: 'palm', handF: 'palm' });
const silPush = (s, y) => rig({ ...SIL_READY, sink: s, lean: 2, elB: [-25, -37], hdB: [-35, y], elF: [25, -37], hdF: [35, y] });
const SIL_UP = rig({ ...SIL_READY, sink: 1, lean: 1, elB: [-24, -41], hdB: [-32, -49], elF: [24, -41], hdF: [32, -49] });
const SIL_FOLD = rig({ sink: 0, lean: -1, footB: -10, footF: 9, elB: [-18, -33], hdB: [7, -37], elF: [18, -33], hdF: [-8, -36] });
const silencer = routine(8, [
  [0, SIL_READY, 'calm', { in: 0.6, e: 'smooth' }],
  [1, silPush(3, -34), 'fierce', { in: 0.35 }],
  [1.5, SIL_UP, 'fierce', { in: 0.3, e: 'smooth' }],
  [2, silPush(5, -30), 'fierce', { in: 0.35 }],
  [2.5, SIL_UP, 'fierce', { in: 0.3, e: 'smooth' }],
  [3, silPush(7, -26), 'fierce', { in: 0.35 }],
  [4.5, SIL_FOLD, 'fierce', { in: 0.5 }],
  [5.5, rig({ ...SIL_FOLD, lean: -4 }), 'fierce', { in: 0.3, e: 'smooth' }],
  [6.2, rig({ ...SIL_FOLD, lean: 3 }), 'fierce', { in: 0.3, e: 'smooth' }],
  [6.9, SIL_FOLD, 'calm', { in: 0.3, e: 'smooth' }],
]);

// flex: double biceps, a side flex the other way, then the most-muscular crunch
const FLX_DBL = rig({ sink: 2, footB: -14, footF: 13, elB: [-31, -45], hdB: [-38, -65], elF: [31, -45], hdF: [38, -65] });
const FLX_SQZ = rig({ ...FLX_DBL, sink: 3, elB: [-31, -48], hdB: [-37, -68], elF: [31, -48], hdF: [37, -68] });
const FLX_SIDE = rig({ sink: 1, tl: 1, lean: 1, footB: -8, footF: 10, footFy: 2, elB: [-23, -35], hdB: [-14, -27], elF: [27, -46], hdF: [29, -68] });
const FLX_MOST = rig({ sink: 6, lean: 2, footB: -14, footF: 13, behind: true, elB: [-27, -36], hdB: [-5, -26], elF: [27, -36], hdF: [7, -26] });
const flex = routine(8, [
  [0, FLX_DBL, 'hype', { in: 0.5 }],
  [1, FLX_SQZ, 'hype', { in: 0.3, e: 'smooth' }],
  [1.5, FLX_DBL, 'hype', { in: 0.3, e: 'smooth' }],
  [2, FLX_SQZ, 'hype', { in: 0.3, e: 'smooth' }],
  [3, FLX_SIDE, 'fierce', { dir: -1, in: 0.3 }],
  [4.5, FLX_SIDE, 'fierce'],
  [5, FLX_MOST, 'kiai', { dir: 1, in: 0.25 }],
  [6.6, FLX_MOST, 'kiai'],
  [7.2, BOUNCE, 'happy', { in: 0.5 }],
]);

// too small: crouched over a palm held down low, pat pat, then a shrug; then the other side
const TS_LOW = rig({ sink: 6, lean: 7, tl: 3, footB: -16, footF: 10, elB: [-23, -36], hdB: [-31, -28], elF: [20, -23], hdF: [36, -17], handF: 'palm' });
const TS_PAT = rig({ ...TS_LOW, sink: 7, elF: [20, -21], hdF: [36, -13] });
const SHRUG = rig({ sink: 0, lean: -1, footB: -10, footF: 9, elB: [-20, -31], hdB: [-33, -44], elF: [20, -31], hdF: [33, -44], handB: 'palm', handF: 'palm' });
const SHRUG_UP = rig({ ...SHRUG, sink: -1, elB: [-20, -34], hdB: [-34, -48], elF: [20, -34], hdF: [34, -48] });
const tooSmall = routine(8, [
  [0, TS_LOW, 'fierce', { dir: 1, in: 0.4 }], [0.5, TS_PAT, 'fierce', { in: 0.2 }], [1, TS_LOW, 'fierce', { in: 0.2 }], [1.5, TS_PAT, 'fierce', { in: 0.2 }],
  [2.5, SHRUG, 'fierce', { in: 0.4 }], [3, SHRUG_UP, 'calm', { in: 0.2 }], [3.6, SHRUG, 'fierce', { in: 0.3 }],
  [4, TS_LOW, 'fierce', { dir: -1, in: 0.4 }], [4.5, TS_PAT, 'fierce', { in: 0.2 }], [5, TS_LOW, 'fierce', { in: 0.2 }], [5.5, TS_PAT, 'fierce', { in: 0.2 }],
  [6.5, SHRUG, 'fierce', { in: 0.4 }], [7, SHRUG_UP, 'calm', { in: 0.2 }], [7.6, SHRUG, 'fierce', { in: 0.3 }],
]);

// shimmy: jazz hands shaking, shoulders trading places every half count, dipping all the way down and back
const SH_A = rig({ tl: 2, lean: -3, footB: -13, footF: 12, elB: [-22, -36], hdB: [-34, -30], elF: [24, -42], hdF: [31, -55], handB: 'palm', handF: 'palm' });
const SH_B = rig({ tl: -2, lean: 3, footB: -13, footF: 12, elB: [-24, -42], hdB: [-31, -55], elF: [22, -36], hdF: [34, -30], handB: 'palm', handF: 'palm' });
const shimmy = routine(8, Array.from({ length: 16 }, (_, i) => {
  const s = Math.round(7 * Math.sin((Math.PI * (i % 8)) / 8));
  return [i / 2, rig({ ...(i % 2 ? SH_B : SH_A), sink: s }), s >= 6 ? 'hype' : 'happy', { dir: i < 8 ? 1 : -1, in: 0.25 }];
}));

// the dab: one way, then the other
const DAB_PREP = rig({ sink: 4, footB: -11, footF: 10, elB: [-19, -31], hdB: [-27, -23], elF: [14, -30], hdF: [6, -24] });
const DAB = rig({ sink: 3, lean: 5, tl: 1, footB: -13, footF: 12, elB: [-30, -58], hdB: [-47, -75], handB: 'finger', elF: [27, -63], hdF: [-6, -78] });
const dab = routine(8, [
  [0, BOUNCE, 'happy', { in: 0.5 }],
  [0.6, DAB_PREP, 'happy', { in: 0.3 }],
  [1, DAB, 'hype', { in: 0.2 }],
  [2.5, DAB, 'hype'],
  [3, BOUNCE, 'happy', { in: 0.4 }],
  [3.6, DAB_PREP, 'happy', { dir: -1, in: 0.3 }],
  [4, DAB, 'hype', { in: 0.2 }],
  [5.5, DAB, 'hype'],
  [6, BOUNCE, 'happy', { in: 0.4 }],
  [7.5, BOUNCE, 'happy', { dir: 1, in: 0.3 }],
]);

// the floss: stiff arms swinging one way while the hips swing the other
const FL_L = rig({ sink: 1, tl: 4, lean: -2, footB: -11, footF: 10, elB: [-24, -30], hdB: [-37, -18], elF: [0, -30], hdF: [-12, -18] });
const FL_R = rig({ sink: 1, tl: -4, lean: 2, footB: -11, footF: 10, elB: [0, -30], hdB: [12, -18], elF: [24, -30], hdF: [37, -18] });
const floss = routine(8, Array.from({ length: 8 }, (_, i) => [i, i % 2 ? FL_R : FL_L, i % 4 === 3 ? 'hype' : 'happy', { in: 0.45, e: 'smooth' }]));

// the robot: right angles, snapped into place and held, head ticking
const RB_1 = rig({ sink: 0, lean: 2, footB: -10, footF: 10, elB: [-28, -41], hdB: [-28, -22], elF: [28, -41], hdF: [28, -61], handB: 'palm', handF: 'palm' });
const RB_2 = rig({ ...RB_1, lean: -2, hdB: [-28, -61], hdF: [28, -22] });
const RB_ZOM = rig({ sink: 1, lean: 0, footB: -10, footF: 10, elB: [-14, -31], hdB: [10, -33], elF: [16, -31], hdF: [38, -33], handB: 'palm', handF: 'palm' });
const robot = routine(8, [
  [0, RB_1, 'calm', { in: 0.12 }],
  [1, RB_2, 'calm', { in: 0.12 }],
  [2, rig({ ...RB_1, sink: 3 }), 'calm', { in: 0.12 }],
  [3, rig({ ...RB_2, sink: 3 }), 'calm', { in: 0.12 }],
  [4, RB_ZOM, 'calm', { dir: -1, in: 0.12 }],
  [4.5, rig({ ...RB_ZOM, lean: 3 }), 'calm', { in: 0.1 }],
  [5, rig({ ...RB_ZOM, lean: -2 }), 'calm', { in: 0.1 }],
  [6, RB_1, 'calm', { in: 0.12 }],
  [7, RB_2, 'calm', { in: 0.12 }],
  [7.9, RB_2, 'calm', { dir: 1, in: 0.05 }],
]);

// the moonwalk: one foot flat and sliding back while the other rides its toe, arms swinging like a walk —
// but he goes backward; a whip round and a toe stand at each end
const MW_A0 = rig({ sink: 2, lean: 3, tl: 1, footB: -6, footF: 2, footFy: 5, elB: [-20, -34], hdB: [-30, -30], elF: [20, -36], hdF: [28, -46] });
const MW_A1 = rig({ ...MW_A0, footB: -17, footF: 8 });
const MW_B0 = rig({ sink: 2, lean: 3, tl: 1, footB: -16, footBy: 5, footF: 9, elB: [-20, -36], hdB: [-26, -44], elF: [20, -34], hdF: [30, -28] });
const MW_B1 = rig({ ...MW_B0, footB: -6, footF: -1 });
const MW_WHIP = rig({ sink: 0, lift: 1, footB: -3, footF: 3, footBy: 1, footFy: 1, elB: [-18, -38], hdB: [-6, -44], elF: [18, -38], hdF: [6, -44] });
const MW_TOE = rig({ sink: -2, lift: 3, footB: -2, footF: 3, footBy: 2, footFy: 2, elB: [-18, -31], hdB: [-22, -19], elF: [24, -62], hdF: [30, -88], handF: 'finger' });
const glide = (at, n, k0 = 0) => { // n steps from count `at`; k0 picks which foot slides first
  const out = [];
  for (let i = 0; i < n; i++) {
    const b = (i + k0) % 2;
    out.push([at + i, b ? MW_B0 : MW_A0, 'calm', { in: 0.1, e: 'lin' }]);
    out.push([at + i + 0.9, b ? MW_B1 : MW_A1, 'calm', { in: 0.8, e: 'lin' }]);
  }
  return out;
};
const moonwalk = routine(15, [
  ...glide(0, 3),
  [3.15, MW_WHIP, 'happy', { dir: -1, in: 0.15 }], [3.4, MW_TOE, 'hype', { in: 0.15 }],
  ...glide(4.5, 6, 1),
  [10.65, MW_WHIP, 'happy', { dir: 1, in: 0.15 }], [10.9, MW_TOE, 'hype', { in: 0.15 }],
  ...glide(12, 3, 1),
], { dx: [[0, 0], [3, -18], [4.5, -18], [10.5, 18], [12, 18]] });

// the sprinkler: hand behind the head, the other arm ticking across the front, a whoosh back; other side
const SP_AT = [[46, -46], [34, -43], [21, -40], [7, -38], [-8, -38], [-22, -40]];
const spr = (i, tap) => {
  const [x, y] = SP_AT[i];
  return rig({
    sink: tap ? 3 : 2, footB: -12, footF: 11, footFy: tap ? 3 : 0, lean: Math.round(x / 16),
    elB: [-31, -60], hdB: [-20, -82], handB: 'none', elF: [(10 + x) / 2 + 2, (y - 41) / 2 - 4], hdF: [x, y], handF: 'palm',
  });
};
const sprinklerSide = (at, dir) => [
  ...SP_AT.map((_, i) => [at + i * 0.4, spr(i, i % 2), i === 5 ? 'hype' : 'happy', i ? { in: 0.1 } : { dir, in: 0.25 }]),
  [at + 2.7, spr(0, 1), 'happy', { in: 0.3 }],
  [at + 3.3, spr(0, 0), 'happy', { in: 0.3, e: 'smooth' }],
];
const sprinkler = routine(8, [...sprinklerSide(0, 1), ...sprinklerSide(4, -1)]);

// raise the roof: palms pumping at the sky on every count, knees bouncing
const RR_UP = rig({ sink: 0, footB: -12, footF: 11, elB: [-31, -62], hdB: [-33, -92], elF: [31, -62], hdF: [33, -92], handB: 'palm', handF: 'palm' });
const RR_DN = rig({ ...RR_UP, sink: 4, elB: [-30, -52], hdB: [-34, -74], elF: [30, -52], hdF: [34, -74] });
const raiseRoof = routine(8, Array.from({ length: 8 }, (_, i) => [i, i % 2 ? RR_DN : rig({ ...RR_UP, lean: i % 4 ? -2 : 2 }), i % 2 ? 'happy' : 'hype', { in: 0.35, e: i % 2 ? 'smooth' : 'snap' }]),
  { dx: [[0, 0], [2, 5], [4, 0], [6, -5]] });

// the running man: a knee comes up as the other foot slides back, stomp, then the other knee
const RM_KF = rig({ sink: 0, lift: 2, lean: 2, footB: -14, footF: 8, footFy: 8, elB: [-22, -32], hdB: [-30, -24], elF: [22, -46], hdF: [27, -60] });
const RM_SF = rig({ sink: 5, lean: 1, footB: -16, footF: 12, elB: [-21, -36], hdB: [-28, -36], elF: [22, -38], hdF: [30, -42] });
const RM_KB = rig({ sink: 0, lift: 2, lean: 2, footB: -4, footBy: 8, footF: 2, elB: [-22, -46], hdB: [-27, -60], elF: [22, -32], hdF: [30, -24] });
const RM_SB = rig({ sink: 5, lean: 1, footB: -16, footF: 3, elB: [-21, -38], hdB: [-30, -42], elF: [22, -36], hdF: [28, -36] });
const runningMan = routine(4, [
  [0, RM_KF, 'happy', { in: 0.3 }], [0.5, RM_SF, 'hype', { in: 0.2 }], [1, RM_KB, 'happy', { in: 0.3 }], [1.5, RM_SB, 'hype', { in: 0.2 }],
  [2, RM_KF, 'happy', { in: 0.3 }], [2.5, RM_SF, 'hype', { in: 0.2 }], [3, RM_KB, 'happy', { in: 0.3 }], [3.5, RM_SB, 'hype', { in: 0.2 }],
]);

// the disco point: to the sky, down across the hip, and again, then the other arm
const DP_UP = rig({ sink: 1, tl: -1, lean: -1, footB: -12, footF: 11, footFy: 2, elB: [-23, -34], hdB: [-14, -27], elF: [29, -58], hdF: [43, -83], handF: 'finger' });
const DP_DN = rig({ sink: 3, tl: 2, lean: 1, footB: -12, footF: 11, elB: [-23, -34], hdB: [-14, -27], elF: [18, -34], hdF: [-9, -17], handF: 'finger' });
const discoPoint = routine(8, [
  [0, DP_UP, 'hype', { dir: 1, in: 0.25 }], [1, DP_DN, 'happy', { in: 0.3 }], [2, DP_UP, 'hype', { in: 0.25 }], [3, DP_DN, 'happy', { in: 0.3 }],
  [4, DP_UP, 'hype', { dir: -1, in: 0.25 }], [5, DP_DN, 'happy', { in: 0.3 }], [6, DP_UP, 'hype', { in: 0.25 }], [7, DP_DN, 'happy', { in: 0.3 }],
]);

// a spin: wind up, whip round on his toes with one arm to the sky, open into a ta-da; twice
const SPN_WIND = rig({ sink: 5, lean: -2, footB: -14, footF: 11, elB: [-22, -36], hdB: [-33, -42], elF: [12, -34], hdF: [-6, -40] });
const SPN = rig({ sink: -1, lift: 3, footB: -2, footF: 3, footBy: 1, footFy: 1, elB: [-25, -63], hdB: [-23, -97], elF: [18, -33], hdF: [1, -35] });
const whirl = (at) => [
  [at, SPN_WIND, 'fierce', { in: 0.4, e: 'smooth' }],
  ...[0.7, 0.9, 1.1, 1.3, 1.55, 1.85].map((c, i) => [at + c, SPN, 'happy', { dir: i % 2 ? 1 : -1, in: i ? 0.06 : 0.2 }]),
  [at + 2.3, TADA, 'hype', { dir: 1, in: 0.25 }],
];
const spin = routine(8, [...whirl(0), ...whirl(4)]);

// the backflip: crouch, spring, tuck all the way round, stick the landing, then pump the arms
const BF_CROUCH = rig({ sink: 7, lean: 2, tl: 1, footB: -13, footF: 11, elB: [-22, -30], hdB: [-32, -22], elF: [6, -30], hdF: [-10, -22] });
const BF_LAUNCH = rig({ sink: -1, lift: 12, footB: -5, footF: 5, footBy: 2, footFy: 2, elB: [-26, -62], hdB: [-24, -94], elF: [26, -62], hdF: [24, -94] });
const BF_TUCK = rig({ sink: 8, footB: -2, footF: 6, footBy: 9, footFy: 9, elB: [-18, -34], hdB: [4, -22], elF: [20, -32], hdF: [12, -20] });
const BF_LAND = rig({ sink: 8, footB: -14, footF: 12, elB: [-26, -40], hdB: [-40, -44], elF: [26, -40], hdF: [40, -44] });
const V_PUMP = rig({ ...V_UP, sink: 2, elB: [-28, -56], hdB: [-38, -80], elF: [28, -56], hdF: [38, -80] });
const backflip = routine(8, [
  [0, STAND, 'happy', { in: 0.8, e: 'smooth' }],
  [0.8, BF_CROUCH, 'fierce', { in: 0.6, e: 'smooth' }],
  [1.4, BF_LAUNCH, 'kiai', { in: 0.25 }],
  [1.75, rig({ ...BF_TUCK, lift: 28 }), 'kiai', { turn: -1, in: 0.2 }],
  [2.1, rig({ ...BF_TUCK, lift: 30 }), 'kiai', { turn: -2, in: 0.2 }],
  [2.45, rig({ ...BF_TUCK, lift: 28 }), 'kiai', { turn: -3, in: 0.2 }],
  [2.8, BF_LAND, 'fierce', { in: 0.15 }],
  [3.6, V_UP, 'hype', { in: 0.35 }],
  [4.5, V_PUMP, 'happy', { in: 0.3 }], [5, V_UP, 'hype', { in: 0.25 }],
  [5.5, V_PUMP, 'happy', { in: 0.3 }], [6, V_UP, 'hype', { in: 0.25 }],
  [7, V_UP, 'hype'],
]);

// the cartwheel: over to the right with a hop at the top, ta-da, and back again
const CW_LUNGE = rig({ sink: 4, lean: 2, tl: 2, footB: -14, footF: 15, elB: [-27, -60], hdB: [-35, -88], elF: [27, -60], hdF: [35, -88] });
const CW_X = rig({ sink: -2, footB: -20, footF: 20, elB: [-29, -60], hdB: [-40, -86], elF: [29, -60], hdF: [40, -86] });
const CW_TOP = rig({ ...CW_X, sink: 7, lift: 30 }); // upside down he is in the air, so even a tall hat clears the floor
const CW_SIDE = rig({ ...CW_X, lift: 10 });
const cartwheel = routine(8, [
  [0, V_UP, 'happy', { dir: 1, dx: 0, in: 0.4 }],
  [0.6, CW_LUNGE, 'hype', { in: 0.4 }],
  [1, CW_SIDE, 'hype', { turn: 1, dx: 7, in: 0.15 }],
  [1.25, CW_TOP, 'hype', { turn: 1, dx: 11, in: 0.2, e: 'smooth' }],
  [1.3, CW_TOP, 'hype', { turn: 2, dx: 13, in: 0.02 }],
  [1.55, CW_TOP, 'hype', { turn: 3, dx: 15, in: 0.02 }],
  [1.8, CW_SIDE, 'hype', { turn: 3, dx: 19, in: 0.2, e: 'smooth' }],
  [2.05, CW_LUNGE, 'happy', { dx: 24, in: 0.15 }],
  [2.6, V_UP, 'hype', { in: 0.4 }],
  [3.8, V_UP, 'hype'],
  [4.2, V_UP, 'happy', { dir: -1, in: 0.2 }],
  [4.6, CW_LUNGE, 'hype', { in: 0.4 }],
  [5, CW_SIDE, 'hype', { turn: 3, dx: 17, in: 0.15 }],
  [5.25, CW_TOP, 'hype', { turn: 3, dx: 13, in: 0.2, e: 'smooth' }],
  [5.3, CW_TOP, 'hype', { turn: 2, dx: 11, in: 0.02 }],
  [5.55, CW_TOP, 'hype', { turn: 1, dx: 9, in: 0.02 }],
  [5.8, CW_SIDE, 'hype', { turn: 1, dx: 5, in: 0.2, e: 'smooth' }],
  [6.05, CW_LUNGE, 'happy', { dx: 0, in: 0.15 }],
  [6.6, V_UP, 'hype', { in: 0.4 }],
  [7.6, V_UP, 'happy', { dir: 1, in: 0.2 }],
]);

// air guitar: strumming, head banging, a windmill, a rock-star jump
const AG = { sink: 4, lean: 2, tl: 1, footB: -16, footF: 14, elB: [6, -38], hdB: [35, -50] };
const AG_DN = rig({ ...AG, sink: 5, lean: 5, elF: [20, -30], hdF: [8, -22] });
const AG_UP = rig({ ...AG, sink: 3, lean: 0, elF: [20, -34], hdF: [12, -40] });
const AG_WIND = rig({ ...AG, sink: 2, lean: -2, elF: [27, -64], hdF: [29, -96] });
const AG_BIG = rig({ ...AG, sink: 7, lean: 6, elF: [24, -30], hdF: [8, -20] });
const AG_JUMP = rig({ ...AG, sink: 0, lean: 0, lift: 16, footB: -10, kick: [30, -26], elF: [24, -62], hdF: [27, -92] });
const airGuitar = routine(8, [
  [0, AG_DN, 'kiai', { in: 0.2 }], [0.5, AG_UP, 'fierce', { in: 0.2 }], [1, AG_DN, 'kiai', { in: 0.2 }], [1.5, AG_UP, 'fierce', { in: 0.2 }],
  [2, AG_DN, 'kiai', { in: 0.2 }], [2.5, AG_UP, 'fierce', { in: 0.2 }],
  [3.4, AG_WIND, 'hype', { in: 0.5 }], [4, AG_BIG, 'kiai', { in: 0.15 }],
  [5, rig({ ...AG_BIG, sink: 7 }), 'fierce', { in: 0.4 }], [5.5, AG_JUMP, 'kiai', { in: 0.25 }], [6.2, AG_JUMP, 'kiai'],
  [6.6, rig({ ...AG_BIG, sink: 7 }), 'fierce', { in: 0.2 }], [7.5, AG_UP, 'fierce', { in: 0.4 }],
]);

// the wave: a ripple from one hand, through the shoulders, out the other hand, and back
const WV_X = [-46, -28, 0, 28, 46];
const wave = (p) => { // p: which joint the crest is on (0 back hand .. 4 front hand); its neighbours dip
  const h = (j) => (j === p ? 14 : Math.abs(j - p) === 1 ? -5 : 0);
  return rig({
    sink: p === 2 ? -1 : 2, lean: Math.max(-3, Math.min(3, (p - 2) * 2)), footB: -12, footF: 11,
    elB: [WV_X[1], -44 - h(1)], hdB: [WV_X[0], -46 - h(0)], elF: [WV_X[3], -44 - h(3)], hdF: [WV_X[4], -46 - h(4)], handB: 'palm', handF: 'palm',
  });
};
const theWave = routine(8, [
  [0, wave(-1), 'happy', { in: 0.4 }],
  ...[0, 1, 2, 3, 4, 5].map((p, i) => [0.6 + i * 0.4, wave(p), p === 2 ? 'hype' : 'happy', { in: 0.22 }]),
  ...[4, 3, 2, 1, 0, -1].map((p, i) => [4.2 + i * 0.4, wave(p), p === 2 ? 'hype' : 'happy', { in: 0.22 }]),
]);

// a little bow: hand on the tummy, a sweep, a deep bow, then a wave to the crowd
const BOW_STEP = rig({ sink: 1, footB: -15, footF: 8, elF: [18, -30], hdF: [2, -31], elB: [-24, -38], hdB: [-38, -34], handB: 'palm' });
const BOW_DOWN = rig({ sink: 6, lean: 10, tl: 4, footB: -16, footF: 9, elF: [16, -28], hdF: [0, -29], elB: [-24, -42], hdB: [-40, -46], handB: 'palm' });
const BOW_HI = rig({ ...STAND, elF: [24, -56], hdF: [34, -80], handF: 'palm' });
const BOW_HI2 = rig({ ...BOW_HI, elF: [22, -57], hdF: [25, -82] });
const littleBow = routine(8, [
  [0, STAND, 'happy', { in: 0.6 }],
  [1, BOW_STEP, 'happy', { in: 0.5 }],
  [2, BOW_DOWN, 'happy', { in: 0.6, e: 'smooth' }],
  [3.8, BOW_DOWN, 'happy'],
  [4.5, STAND, 'happy', { in: 0.5 }],
  [5, BOW_HI, 'happy', { in: 0.35 }], [5.5, BOW_HI2, 'happy', { in: 0.25, e: 'smooth' }],
  [6, BOW_HI, 'happy', { in: 0.25, e: 'smooth' }], [6.5, BOW_HI2, 'happy', { in: 0.25, e: 'smooth' }],
]);

// the star jump: crouch, burst into a star in the air, land soft
const SJ_CROUCH = rig({ sink: 7, lean: 1, footB: -10, footF: 9, elB: [-18, -30], hdB: [-24, -20], elF: [18, -30], hdF: [24, -20] });
const SJ_STAR = rig({ sink: -2, lift: 20, footB: -20, footF: 20, footBy: 6, footFy: 6, elB: [-30, -60], hdB: [-44, -84], elF: [30, -60], hdF: [44, -84], handB: 'palm', handF: 'palm' });
const starJump = routine(4, [
  [0, STAND, 'happy', { in: 0.6, e: 'smooth' }],
  [1, SJ_CROUCH, 'fierce', { in: 0.45, e: 'smooth' }],
  [1.35, SJ_STAR, 'hype', { in: 0.2 }],
  [1.85, rig({ ...SJ_STAR, lift: 23 }), 'hype', { in: 0.5, e: 'lin' }],
  [2.25, rig({ ...SJ_CROUCH, sink: 6 }), 'happy', { in: 0.22 }],
]);

// the goggles: a three from way downtown — hands round the eyes, look left, look right, arms out
const GOG = rig({ sink: 1, footB: -10, footF: 9, behind: true, elB: [-30, -52], hdB: [-11, -69], elF: [30, -52], hdF: [11, -69] });
const goggles = routine(8, [
  [0, STAND, 'happy', { dir: 1, in: 0.6, e: 'smooth' }],
  [1, GOG, 'hype', { in: 0.3 }],
  [2, rig({ ...GOG, lean: -3, tl: -1, sink: 2 }), 'hype', { in: 0.3 }],
  [3, rig({ ...GOG, lean: 3, tl: 1, sink: 2 }), 'hype', { in: 0.3 }],
  [4, GOG, 'hype', { in: 0.3 }],
  [4.6, TADA, 'happy', { in: 0.25 }],
  [6.6, TADA, 'happy'],
]);

// the shush: a finger to the lips for the crowd, then a hand cupped to the ear — can't hear you
const SHH = rig({ sink: 1, lean: 2, footB: -10, footF: 9, elB: [-18, -32], hdB: [-15, -24], elF: [14, -35], hdF: [5, -55], handF: 'finger' });
const EAR = rig({ sink: 2, lean: -4, tl: -1, footB: -12, footF: 10, elB: [-18, -32], hdB: [-15, -24], elF: [30, -44], hdF: [30, -63], handF: 'palm' });
const shush = routine(8, [
  [0, STAND, 'calm', { dir: 1, in: 0.6, e: 'smooth' }],
  [0.8, SHH, 'fierce', { in: 0.3 }],
  [1.8, rig({ ...SHH, lean: 4, sink: 3 }), 'fierce', { in: 0.4, e: 'smooth' }],
  [3, STAND, 'calm', { in: 0.4 }],
  [3.8, EAR, 'calm', { dir: -1, in: 0.3 }],
  [4.8, rig({ ...EAR, lean: -5, sink: 3 }), 'calm', { in: 0.4, e: 'smooth' }],
  [5.6, RR_UP, 'hype', { in: 0.25 }],
  [6.1, RR_DN, 'happy', { in: 0.25 }],
  [6.6, RR_UP, 'hype', { in: 0.25 }],
  [7.3, STAND, 'calm', { dir: 1, in: 0.5 }],
]);

// crown me: hands up to the crown, set it on just so, then the arms flare out
const CR_UP = rig({ sink: 0, footB: -10, footF: 9, behind: true, elB: [-33, -70], hdB: [-13, -110], elF: [33, -70], hdF: [17, -110] });
const CR_SET = rig({ ...CR_UP, sink: 2, elB: [-33, -66], hdB: [-13, -104], elF: [33, -66], hdF: [17, -104] });
const crownMe = routine(8, [
  [0, STAND, 'calm', { in: 0.8, e: 'smooth' }],
  [1, V_UP, 'calm', { in: 0.4 }],
  [1.6, CR_UP, 'calm', { in: 0.35 }],
  [2.6, CR_SET, 'fierce', { in: 0.6, e: 'smooth' }],
  [3.4, CR_SET, 'fierce'],
  [3.8, TADA, 'hype', { in: 0.2 }],
  [5.5, TADA, 'hype'],
  [6.2, rig({ ...STAND, lean: -1, ...HANDS_ON_HIPS }), 'happy', { in: 0.5 }],
]);

// the heel click: crouch, leap, heels clicked out to one side, land, and back the other way
const HC_CROUCH = rig({ sink: 6, lean: 1, footB: -11, footF: 10, elB: [-20, -30], hdB: [-28, -22], elF: [18, -30], hdF: [24, -22] });
const HC_AIR = rig({ sink: 0, lift: 20, lean: 2, tl: 1, footB: -24, footF: -18, footBy: 13, footFy: 14, elB: [-24, -44], hdB: [-36, -52], elF: [24, -62], hdF: [28, -94] });
const heelClick = routine(8, [
  [0, STAND, 'happy', { dir: 1, dx: 0, in: 0.5 }],
  [0.7, HC_CROUCH, 'fierce', { in: 0.5, e: 'smooth' }],
  [1.2, HC_AIR, 'hype', { dx: 8, in: 0.25 }],
  [1.7, rig({ ...HC_AIR, lift: 23 }), 'hype', { dx: 12, in: 0.4, e: 'lin' }],
  [2.1, rig({ ...HC_CROUCH, sink: 7 }), 'happy', { dx: 14, in: 0.25 }],
  [2.8, STAND, 'happy', { in: 0.5 }],
  [4, STAND, 'happy', { dir: -1, in: 0.2 }],
  [4.7, HC_CROUCH, 'fierce', { in: 0.5, e: 'smooth' }],
  [5.2, HC_AIR, 'hype', { dx: 6, in: 0.25 }],
  [5.7, rig({ ...HC_AIR, lift: 23 }), 'hype', { dx: 2, in: 0.4, e: 'lin' }],
  [6.1, rig({ ...HC_CROUCH, sink: 7 }), 'happy', { dx: 0, in: 0.25 }],
  [6.8, STAND, 'happy', { in: 0.5 }],
  [7.7, STAND, 'happy', { dir: 1, in: 0.2 }],
]);

// the fist pump: pump, pump, pump, then pull it down hard with a knee up — yes!
const FP_MID = rig({ sink: 3, footB: -12, footF: 11, elB: [-20, -32], hdB: [-24, -22], elF: [26, -48], hdF: [30, -66] });
const FP_UP = rig({ sink: 1, footB: -12, footF: 11, elB: [-20, -32], hdB: [-24, -22], elF: [24, -62], hdF: [27, -90] });
const FP_PULL = rig({ sink: 6, lean: 3, tl: 1, footB: -14, footF: 6, footFy: 7, elB: [-21, -32], hdB: [-26, -22], elF: [24, -34], hdF: [22, -50] });
const fistPump = routine(8, [
  [0, FP_MID, 'happy', { in: 0.4 }],
  [0.5, FP_UP, 'hype', { in: 0.2 }], [1, FP_MID, 'happy', { in: 0.25 }],
  [1.5, FP_UP, 'hype', { in: 0.2 }], [2, FP_MID, 'happy', { in: 0.25 }],
  [2.5, FP_UP, 'hype', { in: 0.2 }], [3, FP_UP, 'hype'],
  [3.5, FP_PULL, 'kiai', { in: 0.15 }], [5, FP_PULL, 'kiai'],
  [5.8, BOUNCE, 'happy', { in: 0.5 }], [6.6, STAND, 'happy', { in: 0.4 }],
]);

// the kick line: hands on hips, high kicks to the right, to the left
const KL_STEP = rig({ sink: 2, footB: -5, footF: 5, ...HANDS_ON_HIPS });
const KL_KICK = rig({ sink: 0, lift: 3, lean: -2, tl: -1, footB: -2, footF: 8, kick: [29, -40], ...HANDS_ON_HIPS });
const kickLine = routine(8, [
  [0, KL_STEP, 'happy', { dir: 1, in: 0.3 }], [1, KL_KICK, 'hype', { in: 0.25 }],
  [2, KL_STEP, 'happy', { dir: -1, in: 0.3 }], [3, KL_KICK, 'hype', { in: 0.25 }],
  [4, KL_STEP, 'happy', { dir: 1, in: 0.3 }], [5, KL_KICK, 'hype', { in: 0.25 }],
  [6, KL_STEP, 'happy', { dir: -1, in: 0.3 }], [7, KL_KICK, 'hype', { in: 0.25 }],
  [7.8, KL_STEP, 'happy', { dir: 1, in: 0.2 }],
]);

export const DANCES = [
  {
    id: 'chalk', name: 'chalk toss', blurb: 'the pregame classic', secs: 2.4,
    frame: (u) => (u < 0.46 ? { pose: 'chalk', k: u / 0.46, mood: 'happy' } : { pose: 'idle', mood: 'happy' }),
    fx: [{ u: 0.01, kind: 'chalk' }],
  },
  { id: 'silencer', name: 'the silencer', blurb: 'calm down, calm down', secs: 3.6, frame: silencer },
  { id: 'flex', name: 'flex', blurb: 'gun show, front row seats', secs: 3.2, frame: flex, fx: cue(8, [[5, 'stars']]) },
  { id: 'toosmall', name: 'too small', blurb: 'pat pat, little guy', secs: 3.2, frame: tooSmall },
  { id: 'shimmy', name: 'shimmy', blurb: 'shoulders do the talking', secs: 2.4, frame: shimmy },
  { id: 'dab', name: 'the dab', blurb: 'one way, then the other', secs: 2.8, frame: dab, fx: cue(8, [[1, 'stars']]) },
  { id: 'goggles', name: 'goggles', blurb: 'from way downtown', secs: 3.2, frame: goggles, fx: cue(8, [[4.6, 'confetti']]) },
  { id: 'shush', name: 'the shush', blurb: "shh... can't hear you!", secs: 3.6, frame: shush },
  { id: 'crown', name: 'crown me', blurb: 'the king sets his crown', secs: 3.2, frame: crownMe, fx: cue(8, [[3.8, 'stars']]) },
  { id: 'fistpump', name: 'fist pump', blurb: 'pump, pump, pump... yes!', secs: 2.8, frame: fistPump, fx: cue(8, [[3.5, 'stars']]) },
  { id: 'floss', name: 'the floss', blurb: 'swing those hips', secs: 2.4, frame: floss },
  { id: 'robot', name: 'the robot', blurb: 'beep boop, bucket', secs: 3.2, frame: robot },
  { id: 'moonwalk', name: 'moonwalk', blurb: 'gliding out backwards', secs: 4, frame: moonwalk, fx: cue(15, [[3.4, 'stars'], [10.9, 'stars']]) },
  { id: 'sprinkler', name: 'the sprinkler', blurb: 'tick tick tick, whoosh', secs: 3.2, frame: sprinkler },
  { id: 'roof', name: 'raise the roof', blurb: 'up, up, up', secs: 2.4, frame: raiseRoof },
  { id: 'runningman', name: 'running man', blurb: 'going nowhere, fast', secs: 2, frame: runningMan },
  { id: 'disco', name: 'disco point', blurb: 'up to the sky, down to the hip', secs: 3.2, frame: discoPoint },
  { id: 'wave', name: 'the wave', blurb: 'ripple, all the way through', secs: 3.2, frame: theWave },
  { id: 'airguitar', name: 'air guitar', blurb: 'shred the invisible axe', secs: 3.2, frame: airGuitar, fx: cue(8, [[4, 'stars'], [6.6, 'dust']]) },
  { id: 'kickline', name: 'kick line', blurb: 'hands on hips, legs up high', secs: 3.2, frame: kickLine },
  { id: 'spin', name: 'spin', blurb: 'round and round, ta-da', secs: 3.6, frame: spin, fx: cue(8, [[2.3, 'stars'], [6.3, 'stars']]) },
  { id: 'starjump', name: 'star jump', blurb: 'arms out, legs out, wheee', secs: 2, frame: starJump, fx: cue(4, [[1.35, 'stars'], [2.25, 'dust']]) },
  { id: 'heelclick', name: 'heel click', blurb: 'click, click, nailed it', secs: 2.8, frame: heelClick, fx: cue(8, [[2.1, 'dust'], [6.1, 'dust']]) },
  { id: 'cartwheel', name: 'cartwheel', blurb: 'there and back again', secs: 3.2, frame: cartwheel, fx: cue(8, [[2.05, 'dust'], [6.05, 'dust']]) },
  { id: 'backflip', name: 'backflip', blurb: 'stuck the landing', secs: 3, frame: backflip, fx: cue(8, [[2.8, 'dust'], [3.6, 'stars']]) },
  { id: 'bow', name: 'little bow', blurb: 'thank you, thank you', secs: 3.6, frame: littleBow, fx: cue(8, [[5, 'hearts']]) },
];
