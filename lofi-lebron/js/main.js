// main.js — the game itself: clock, judging, scoring, screens and input.
// One button, three ways to play any track on the setlist:
//   flow  — the melody rolls toward a ring; tap SPACE as each ball lands, hold for ribbons
//   echo  — the cat plays a bar, then you dribble the same rhythm back
//   brawl — bricks march in from both sides; strike each one on its beat
// Play well and the groove meter fills; when it's full the rooftop flips into a disco.
//
// The world is real 480x270 pixel art (see art.js), blown up to the screen with
// no smoothing. Text is drawn over it at full resolution, in a 960x540 space.

import {
  W, H, FLOOR, RIM, C, FONT_TEXT, clamp, lerp, label, panel, backdrop, themeOf,
  drawSky, drawLights, drawBand, drawRing, drawFloorRing, drawCrown, drawBall, drawMiniBall, drawRibbon, drawNote,
  drawRimBack, drawRimFront, drawPetals, drawVignette,
  drawDanceFloor, drawMirrorBall, drawEnemy, drawPow,
  drawStrikeZone, drawSmear, drawImpact, ENEMY_TOP,
} from './art.js';
import { drawBron, drawBronFx, strikeReach } from './bron.js';
import * as looks from './looks.js';
import { createLocker, danceStep } from './locker.js';
import { buildChart, buildEcho } from './song.js';
import { TRACKS } from './tracks/index.js';
import { MAPS } from './maps/index.js';
import { Band } from './audio.js';

const TAU = Math.PI * 2;
const SOFT = '#e6dcff'; // small print laid straight over the art: lavender, but light enough to read
const AUTO = new URLSearchParams(location.search).has('auto'); // ?auto = watch a perfect run

// in any text, {pet} becomes how the game refers to the picked sidekick ("the cat", "the goat"...)
const GAMES = [
  { id: 'flow', name: 'flow', blurb: 'tap the melody as it rolls in', how: 'tap SPACE as each ball lands in the ring · hold it down for ribbons' },
  { id: 'echo', name: 'echo', blurb: 'listen, then dribble it back', how: '{pet} plays a rhythm · on your turn, dribble it back with SPACE' },
  { id: 'brawl', name: 'brawl', blurb: 'fight the bricks on the beat', how: 'tap SPACE as each brick lands in a floor ring · hold SPACE to dribble the big ones' },
];

// blurb: [in flow, in echo, in brawl]
const VIBES = [
  { id: 'chill', name: 'chill', blurb: ['on the beat', '{pet}\'s marks stay lit', 'on the beat'], level: 1, win: [0.075, 0.125, 0.175] },
  { id: 'cozy', name: 'cozy', blurb: ['a little swing', 'the marks fade out', 'a few quick ones'], level: 2, win: [0.062, 0.108, 0.155] },
  { id: 'king', name: 'king', blurb: ['the whole melody', 'by ear only', 'the whole mob'], level: 3, win: [0.05, 0.092, 0.135] },
];

const GRADES = [
  { min: 0.95, letter: 'S', title: 'G.O.A.T.' },
  { min: 0.88, letter: 'A', title: 'MVP' },
  { min: 0.76, letter: 'B', title: 'All-Star' },
  { min: 0.6, letter: 'C', title: 'Starter' },
  { min: -1, letter: 'D', title: 'Rookie' },
];

const JUDGE = {
  perfect: { text: 'perfect!', color: C.gold, pts: 300, w: 1, groove: 0.07 },
  great: { text: 'great', color: C.pink, pts: 200, w: 0.7, groove: 0.04 },
  ok: { text: 'ok', color: C.teal, pts: 100, w: 0.4, groove: 0.015 },
  miss: { text: 'miss…', color: C.lav, pts: 0, w: 0, groove: -0.3 },
};
const FUNK = ['funky!', 'smooth!', 'groovy!', 'perfect!']; // what a perfect is called during disco fever
const NEON = [C.pink, C.teal, C.gold, C.lav];
// brawl: the moves he throws, picked by how hot the run is (warming up, combo 10+, combo 25+ or disco fever)
const MOVES = [
  ['punch', 'cross', 'kick', 'upper'],
  ['punch', 'cross', 'kick', 'pass', 'upper', 'spin'],
  ['pass', 'spin', 'kick', 'upper', 'cross', 'pass', 'punch', 'spin'],
];
// lunge: how far he steps in; dur: the move after its hit-stop; ko: how the brick flies [vx, vy, gravity, quarter turns a second]
const MOVE = {
  punch: { lunge: 7, dur: 0.24, ko: [250, -235, 560, 10] },
  cross: { lunge: 9, dur: 0.26, ko: [290, -205, 560, 12] },
  kick: { lunge: 3, dur: 0.3, ko: [190, -340, 640, 16] },
  upper: { lunge: 6, dur: 0.32, ko: [35, -560, 240, 8] }, // straight up and out of sight
  pass: { lunge: 8, dur: 0.28, ko: [470, -25, 0, 0] }, // a chest pass: the ball blasts it flat off the screen
  spin: { lunge: 5, dur: 0.34, ko: [330, -230, 600, 20] },
  rise: { lunge: 6, dur: 0.5, ko: null }, // the crown finisher: into the hoop
};
const STRIKES = MOVES[0]; // shadow-boxing on the title screen
const FEVER_FX = ['#ff78be', '#78ebe1', '#ffd26e']; // neon for strikes during disco fever

// where things stand, in art pixels
const BRON_X = 71;
const TARGET_X = 135; // flow: the ring
const LANE_Y = 202;
const SPEED = 195; // flow: how fast notes slide, px/s
const ECHO_X0 = 158; // echo: the bar is laid out along this strip
const ECHO_X1 = 434;
const DRIB_X = BRON_X + 48; // echo: where he dribbles
const DRIB_Y = FLOOR - 33;
const DRIB_FLOOR = FLOOR - 12;
const BRAWL_X = 236; // brawl: he stands mid-court
const REACH = 40; // and strikes this far to either side
const MARCH = 125; // how fast enemies walk, px/s
const MIRROR = { x: 118, y: 52 };
// title screen: four selector rows, then the start button and the locker room's door side by side (art pixels)
const ROWS = 4;
const ROW = { x: 136, w: 248, y: 96, h: 19, gap: 21 };
const START = { x: 132, y: 184, w: 152, h: 23 };
const DOOR = { x: 290, y: 184, w: 98, h: 23 };
const TCX = 520; // centre of the title column, in text units

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmt = (n) => Math.round(n).toLocaleString('en-US');
/** Text with the picked sidekick in it: "{pet} plays a rhythm" -> "the frog plays a rhythm". */
const withPet = (s) => s.replaceAll('{pet}', looks.worn('pet').noun ?? 'the cat');
const inBox = (x, y, b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;

const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(`lofi-lebron.${k}`);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(`lofi-lebron.${k}`, JSON.stringify(v));
    } catch { /* private mode: scores just don't stick */ }
  },
};
const stored = (k, n) => clamp(Number(store.get(k, k === 'vibe' ? 1 : 0)) || 0, 0, n - 1);

// ---- canvases --------------------------------------------------------------

const canvas = document.getElementById('game');
const g = canvas.getContext('2d'); // the screen: big pixels, then text
const world = document.createElement('canvas');
world.width = W;
world.height = H;
const c = world.getContext('2d'); // the 480x270 pixel-art world
let scale = 1; // screen pixels per text unit
let now = 0;

// ---- state -----------------------------------------------------------------

const audio = new Band();
audio.offset = clamp(Number(store.get('offset', 0)) || 0, -150, 300) / 1000;

const S = {
  mode: 'title', // title | play | pause | results | locker
  row: 0, // which title row the arrow keys are on
  track: stored('track', TRACKS.length),
  game: stored('game', GAMES.length),
  vibe: stored('vibe', VIBES.length),
  map: stored('map', MAPS.length + 1), // 0 = the track's home court, otherwise MAPS[map - 1]
  tr: null, // the track being played
  notes: [], phrases: [], bars: {},
  score: 0, shown: 0, combo: 0, maxCombo: 0, comboPop: 0,
  counts: { perfect: 0, great: 0, ok: 0, miss: 0 },
  drops: 0, cleans: 0, errSum: 0, errN: 0, strike: 0,
  holding: null,
  songT: null, clockAt: 0, silent: false,
  groove: 0, fever: false, feverAmt: 0,
  press: 0,
  dribbleAt: -9, ballBackAt: 0, catHopAt: -9, phaseKey: '', phaseAt: 0,
  net: { t0: -9, amp: 0 },
  result: null, resultAt: 0,
  cheer: null, // results screen: the victory dance he is looping { dance, t0, st }
};
S.tr = TRACKS[S.track];

const fx = {
  parts: [], shots: [], kos: [], pops: [], rings: [], banner: null, slam: null, pow: null,
  impacts: [], lines: null, focus: null, flash: null, dizzy: null, // brawl
};
const cam = { kick: 0, shake: 0, px: 0, pUntil: 0 }; // px: brawl's sideways jolt toward a hit, until pUntil
// stop: seconds a pose holds still on its first frame (brawl's hit-stop; the song never stops)
const bron = { pose: 'idle', poseT0: 0, poseDur: 1, stop: 0, dir: 1, mood: 'calm', moodUntil: 0, nextBlink: 2, blinkUntil: 0, col: C.cream };
const bs = { lastHit: -9, lastMove: '', bounces: 0 }; // brawl bookkeeping, for show only
const ui = { pauseBtn: { x: 453, y: 243, w: 18, h: 18 } };
let spaceDown = false;
let pointerHeld = false;

const gameId = () => GAMES[S.game].id;
const isEcho = () => gameId() === 'echo';
const isBrawl = () => gameId() === 'brawl';
/** The map to draw: the one picked on the title screen, or the track's own. */
const mapFor = (tr) => (S.map ? MAPS[S.map - 1].id : tr.theme);
const bestKey = () => `best.${TRACKS[S.track].id}.${gameId()}.${VIBES[S.vibe].id}`;
// in a brawl he fights mid-court; on the results screen he is back on his spot, clear of the score card
const bronX = () => (isBrawl() && (S.mode === 'play' || S.mode === 'pause') ? BRAWL_X : BRON_X);

/** The sidekick's voice goes with it: echo mode's calls use whatever is on the speaker. */
function wearPet() {
  audio.call = looks.worn('pet').call;
}
wearPet();

// ---- effects ---------------------------------------------------------------

function spawn(kind, x, y, o = {}) {
  fx.parts.push({
    kind, x, y,
    vx: o.vx ?? 0, vy: o.vy ?? 0, g: o.g ?? 0, drag: o.drag ?? 0,
    life: -(o.delay ?? 0), max: o.max ?? 0.8,
    size: o.size ?? 2, color: o.color ?? C.cream,
  });
}

function burst(x, y, q) {
  const n = q === 'perfect' ? 12 : q === 'great' ? 8 : 4;
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = rand(45, 130);
    spawn(i % 3 === 0 ? 'heart' : 'star', x, y, {
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, g: 190, max: rand(0.4, 0.75), size: pick([1, 2, 2, 3]),
      color: q === 'perfect' ? (i % 2 ? C.gold : C.cream) : q === 'great' ? C.pink : C.teal,
    });
  }
  if (S.fever && q === 'perfect') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + rand(-0.2, 0.2);
      spawn('streak', x + Math.cos(a) * 15, y + Math.sin(a) * 15, { vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, max: 0.18, color: NEON[i % 4] });
    }
  }
  fx.rings.push({ x, y, t0: now, color: JUDGE[q].color });
}

function chalkToss(x = bronX()) {
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1;
    spawn('chalk', x + side * rand(28, 43), FLOOR - rand(88, 102), {
      vx: side * rand(-15, 45) + rand(-15, 15), vy: -rand(30, 125), g: 115, drag: 1.6,
      max: rand(0.7, 1.3), size: pick([1, 1, 2]), delay: 0.16 + rand(0, 0.1),
    });
  }
}

/** Confetti raining down across x0..x1 (the whole screen unless told otherwise). */
function confetti(x0 = 0, x1 = W) {
  const n = Math.round((46 * (x1 - x0)) / W);
  for (let i = 0; i < n; i++) {
    spawn('confetti', rand(x0, x1), rand(-15, 20), { vx: rand(-20, 20), vy: rand(30, 100), g: 60, max: rand(1, 1.8), color: pick(NEON), delay: rand(0, 0.25) });
  }
}

/**
 * Effects for a victory dance (the fx kinds in dances.js) with his feet at (x, y), and the locker room's
 * extras: 'sparkle' (a few stars round the point (x, y): something just changed) and 'note' (one drifting up
 * from (x, y)). area: [x0, x1], how wide confetti falls.
 */
function celebrate(kind, x, y = FLOOR, area = [0, W]) {
  if (kind === 'chalk') chalkToss(x);
  else if (kind === 'confetti') confetti(area[0], area[1]);
  else if (kind === 'dust') {
    dust(x - 12, y, 4);
    dust(x + 12, y, 4);
  } else if (kind === 'note') {
    spawn('note', x, y, { vx: rand(-3, 12), vy: -rand(22, 32), max: 1.1, color: pick([C.pink, C.gold, C.teal]) });
  } else if (kind === 'stars' || kind === 'hearts' || kind === 'sparkle') { // a small burst
    const small = kind === 'sparkle';
    const n = small ? 7 : 12;
    const cy = small ? y : y - 62; // round his chest, or round the point given
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.25, 0.25);
      const r = small ? rand(9, 15) : rand(26, 40);
      const heart = kind === 'hearts';
      spawn(heart ? 'heart' : 'star', x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, {
        vx: Math.cos(a) * rand(15, 35), vy: Math.sin(a) * rand(15, 35) - 25, g: 60, max: rand(0.45, 0.8),
        size: heart ? 2 : pick([1, 2, 2]), color: heart ? pick([C.pink, C.rose]) : pick([C.gold, C.cream, C.gold]),
      });
    }
  }
}

/** Brawl: little puffs of court dust where something lands. */
function dust(x, y, n) {
  for (let i = 0; i < n; i++) spawn('dust', x + rand(-10, 10), y - rand(0, 3), { vx: rand(-30, 30), vy: -rand(5, 25), max: rand(0.25, 0.45), color: C.cream });
}

/** Brawl: chips knocked off a brick, flying the way it was hit. */
function chips(x, y, side, n, kind) {
  const color = kind === 'king' ? C.goldDeep : kind === 'cone' ? C.ball : '#c8553d';
  for (let i = 0; i < n; i++) spawn('chip', x, y + rand(-6, 6), { vx: side * rand(60, 200), vy: -rand(60, 210), g: 520, max: rand(0.4, 0.7), color });
}

/** Judgement words pop up next to the action; positions are in text units. In brawl, over the side that was hit. */
function pop(text, color) {
  const at = isEcho() ? [DRIB_X * 2 + 34, FLOOR * 2 - 150] : isBrawl() ? [BRAWL_X * 2 + bron.dir * 150, FLOOR * 2 - 236] : [TARGET_X * 2 + 34, LANE_Y * 2 - 58];
  fx.pops.push({ text, color, t0: now, x: at[0], y: at[1] });
  if (fx.pops.length > 4) fx.pops.shift();
}

/** stop: seconds the pose holds its first frame before it plays (brawl's hit-stop). */
function setPose(pose, dur, stop = 0) {
  bron.pose = pose;
  bron.poseT0 = now;
  bron.poseDur = dur;
  bron.stop = stop;
}

function setMood(mood, dur) {
  bron.mood = mood;
  bron.moodUntil = now + dur;
}

// ---- running a song --------------------------------------------------------

function startRun() {
  audio.init();
  audio.resume();
  wearPet();
  const tr = TRACKS[S.track];
  const level = VIBES[S.vibe].level;
  const fresh = (n) => ({ ...n, state: 'pending', q: null, deadAt: 0, called: false });
  S.bars = {};
  if (isEcho()) {
    const e = buildEcho(tr, level);
    S.notes = e.notes.map(fresh);
    S.phrases = e.phrases.map((p) => ({ ...p, notes: S.notes.filter((n) => n.phrase === p.i), marks: [], extras: 0, done: false }));
    for (const p of S.phrases) {
      S.bars[p.callBar] = { p, resp: false };
      S.bars[p.respBar] = { p, resp: true };
    }
  } else {
    S.notes = buildChart(tr, level).map(fresh);
    S.phrases = [];
    // brawl: enemies come from alternate sides every half bar; holds are big ones you lift
    for (const n of S.notes) {
      n.side = Math.floor(n.slot / 4) % 2 ? -1 : 1;
      n.kind = n.crown ? 'king' : n.hold ? 'cone' : 'brick';
    }
  }
  Object.assign(S, {
    mode: 'play', tr, score: 0, shown: 0, combo: 0, maxCombo: 0, comboPop: 0,
    counts: { perfect: 0, great: 0, ok: 0, miss: 0 }, drops: 0, cleans: 0, errSum: 0, errN: 0, strike: 0,
    holding: null, songT: null, silent: false, groove: 0, fever: false, result: null, cheer: null,
    dribbleAt: -9, ballBackAt: 0, catHopAt: -9, phaseKey: '', phaseAt: now,
  });
  fx.shots.length = 0;
  fx.kos.length = 0;
  fx.pops.length = 0;
  fx.rings.length = 0;
  fx.banner = null;
  fx.slam = null;
  fx.pow = null;
  fx.impacts.length = 0;
  fx.lines = fx.focus = fx.flash = fx.dizzy = null;
  bs.lastHit = -9;
  setPose('idle', 1);
  bron.dir = 1;
  bron.moodUntil = 0;
  audio.startSong(tr, gameId(), level, 0);
}

/** Advance the song clock: follow the audio clock, but glide instead of stepping. */
function updateClock(dt) {
  if (!audio.running) {
    // sound is blocked or still waking up: keep time ourselves
    S.songT = (S.songT ?? -0.12) + dt;
    S.silent = true;
  } else {
    if (S.silent) {
      audio.reanchor(S.songT);
      S.silent = false;
    }
    const raw = audio.songTime();
    if (S.songT == null || Math.abs(S.songT + dt - raw) > 0.06) S.songT = raw;
    else S.songT += dt + (raw - (S.songT + dt)) * 0.12;
  }
  S.clockAt = now;
}

/** Song time at a moment given in performance-clock milliseconds (an input event's timestamp). */
function clockAt(ms) {
  if (S.songT == null) return -1;
  const ahead = ms / 1000 - S.clockAt;
  // if frames are lagging, don't trust the last frame's clock: ask the audio clock directly
  if (ahead > 0.05 && audio.running) return audio.songTime() - (performance.now() - ms) / 1000;
  return S.songT + clamp(ahead, -0.05, 0.1);
}

/** Echo: which phrase the song is in, whether it's the player's bar, and how far through the bar. */
function echoAt(t) {
  const bar = Math.floor(t / S.tr.bar);
  const e = S.bars[bar];
  return e ? { ...e, frac: t / S.tr.bar - bar } : null;
}

const multiplier = () => (1 + Math.min(S.combo, 40) / 40) * (S.fever ? 2 : 1);

/** The groove meter. Filling it starts disco fever; letting it fall below half ends it. */
function addGroove(d) {
  S.groove = clamp(S.groove + d);
  if (!S.fever && S.groove >= 1) {
    S.fever = true;
    audio.setFever(true);
    audio.sfxFeverOn();
    fx.banner = { text: 'disco fever!', t0: now, color: C.pink };
    cam.kick = 1;
    confetti();
  } else if (S.fever && S.groove < 0.5) {
    S.fever = false;
    audio.setFever(false);
    audio.sfxFeverOff();
    fx.banner = { text: 'groove lost…', t0: now, color: C.lav };
  }
}

function sendShot(q, gold, o = {}) {
  fx.shots.push({ t0: now, q, gold, landed: false, slam: false, enemy: null, x0: TARGET_X, y0: LANE_Y, ...o });
}

function hit(n, err) {
  const [wp, wg] = VIBES[S.vibe].win;
  const a = Math.abs(err);
  const q = a <= wp ? 'perfect' : a <= wg ? 'great' : 'ok';
  n.q = q;
  S.errSum += err;
  S.errN++;
  S.combo++;
  S.maxCombo = Math.max(S.maxCombo, S.combo);
  S.comboPop = 1;
  S.score += Math.round(JUDGE[q].pts * (n.crown ? 2 : 1) * multiplier());
  addGroove(JUDGE[q].groove);

  if (isEcho()) {
    n.state = 'hit';
    S.counts[q]++;
    audio.sfxNote(n.midi);
    burst(DRIB_X, DRIB_FLOOR + 8, q);
    const p = S.phrases[n.phrase];
    if (!p.done && !p.extras && p.notes.every((m) => m.state === 'hit')) cleanPhrase(p);
  } else if (isBrawl()) {
    brawlHit(n, q);
  } else {
    if (n.hold) {
      n.state = 'holding';
      S.holding = n;
    } else {
      n.state = 'hit';
      S.counts[q]++;
      sendShot(q, n.crown);
      if (S.fever && bron.pose !== 'chalk' && S.combo % 2 === 0) setPose('point', 0.36);
    }
    audio.sfxTap(q);
    burst(TARGET_X, LANE_Y, q);
  }
  pop(q === 'perfect' && S.fever ? pick(FUNK) : JUDGE[q].text, JUDGE[q].color);
  if (q === 'perfect' && S.fever) cam.kick = 1;
  setMood('happy', 0.35);
  if (S.combo === 10 || S.combo % 25 === 0) {
    if (!S.holding && !isBrawl()) setPose('chalk', 0.95); // in brawl the strike plays on; the chalk still flies
    setMood('hype', 1.1);
    fx.banner = { text: `${S.combo} combo!`, t0: now, color: C.gold };
    audio.sfxCombo();
    chalkToss();
  }
}

/** Brawl: how flashy he gets: 0 warming up, 1 from a 10 combo, 2 from a 25 combo or in disco fever. */
const brawlTier = () => (S.fever || S.combo >= 25 ? 2 : S.combo >= 10 ? 1 : 0);
const kindColor = (kind) => (kind === 'king' ? C.gold : kind === 'cone' ? C.pink : S.fever ? '#78f0e6' : C.cream);

/** Brawl: where the enemy he is dribbling is at song time t. It bounces off the floor once a beat from the catch. */
function heldAt(h, t) {
  const u = ((((t - h.t) / S.tr.beat) % 1) + 1) % 1;
  const top = ENEMY_TOP[h.kind];
  const bh = Math.max(8, 48 - top); // so its head just meets his hand at the top of the bounce
  return { x: BRAWL_X + h.side * (REACH - 3), y: FLOOR - Math.round(bh * 4 * u * (1 - u)), top };
}

/**
 * Brawl: the show when a note is hit (the scoring already happened in hit()). A brick takes a strike and
 * flies; a big one is caught and dribbled; the king brick gets the finisher and lands in the hoop.
 */
function brawlHit(n, q) {
  const side = n.side;
  bron.dir = side;
  const ex = BRAWL_X + side * REACH; // the enemy is standing in its ring
  const tier = brawlTier();
  const col = S.fever ? pick(FEVER_FX) : C.gold;
  bron.col = S.fever ? pick(FEVER_FX) : C.cream;
  if (n.hold) { // caught: he dribbles it until the hold ends
    n.state = 'holding';
    S.holding = n;
    bs.bounces = 0;
    setPose('idle', 1);
    fx.impacts.push({ x: ex, y: FLOOR - ENEMY_TOP[n.kind] - 1, t0: now, stop: 0.05, big: false, color: col });
    audio.sfxSmack('pass', q);
    audio.sfxDribble();
    burst(ex, FLOOR - 30, q);
    dust(ex, FLOOR, 5);
    cam.px = side;
    cam.pUntil = now + 0.05;
    return;
  }
  n.state = 'hit';
  S.counts[q]++;
  let move;
  if (n.crown) move = 'rise';
  else if (now - bs.lastHit < 0.3) move = bs.lastMove === 'punch' ? 'cross' : 'punch'; // rapid fire: one-twos
  else move = MOVES[tier][S.strike++ % MOVES[tier].length];
  bs.lastHit = now;
  bs.lastMove = move;
  // hit-stop: he and the brick hold still a moment on contact (the song and the judging carry on)
  const stop = n.crown ? 0.11 : q === 'perfect' ? 0.07 : q === 'great' ? 0.05 : 0.035;
  setPose(move, MOVE[move].dur, stop);
  const ix = ex - side * 9;
  const iy = move === 'kick' ? FLOOR - 15 : FLOOR - 19;
  fx.impacts.push({ x: ix, y: iy, t0: now, stop, big: n.crown || q === 'perfect' || tier >= 2, color: col });
  if (n.crown) { // the finisher: an uppercut that launches the king brick through the hoop, landing on the next beat
    sendShot(q === 'ok' ? 'great' : q, true, { slam: true, enemy: n.kind, x0: ex, y0: FLOOR - 16, hold: stop, flip: side < 0 });
    cam.shake = 0.8;
    fx.flash = { t0: now };
    fx.focus = { t0: now, until: now + stop + 0.3, x: ex, y: FLOOR - 20 };
  } else {
    const [vx, vy, g, spin] = MOVE[move].ko;
    fx.kos.push({ kind: n.kind, x: ex, y: FLOOR, vx: side * vx * rand(0.9, 1.1), vy: vy * rand(0.92, 1.08), g, spin, t0: now, stop, flip: side < 0, hops: 0, pinged: false });
  }
  if ((q === 'perfect' && tier >= 2) || move === 'pass' || n.crown) fx.lines = { t0: now, until: now + stop + 0.16, y: FLOOR - 20, dir: side, color: S.fever ? col : C.cream };
  chips(ex - side * 6, iy, side, q === 'perfect' ? 5 : 3, n.kind);
  cam.px = side * (q === 'perfect' ? 2 : 1);
  cam.pUntil = now + stop + 0.034;
  audio.sfxSmack(move, q);
  burst(ix, iy, q);
}

/** Echo mode: every note of the phrase dribbled, no strays. LeBron cashes it in at the hoop. */
function cleanPhrase(p) {
  p.done = true;
  S.cleans++;
  S.score += Math.round(250 * multiplier());
  const slam = p.notes.some((n) => n.crown);
  sendShot('perfect', slam, { slam, x0: DRIB_X, y0: DRIB_Y });
  S.ballBackAt = now + S.tr.beat;
  if (bron.pose !== 'chalk') setPose('point', 0.5);
  if (!fx.banner || now - fx.banner.t0 > 0.6) fx.banner = { text: slam ? 'buzzer beater!' : pick(['clean!', 'copy that!', 'nailed it!']), t0: now, color: C.teal };
}

function miss(n) {
  n.state = 'missed';
  n.deadAt = S.songT;
  S.counts.miss++;
  S.combo = 0;
  addGroove(JUDGE.miss.groove);
  if (isBrawl()) bron.dir = n.side;
  pop(isBrawl() ? 'bonk…' : JUDGE.miss.text, JUDGE.miss.color);
  audio.sfxMiss();
  setPose(isBrawl() ? 'bonk' : 'oops', 0.45);
  if (isBrawl()) fx.dizzy = { t0: now };
  setMood('sad', 0.6);
}

function endHold(n, held) {
  S.holding = null;
  if (held) {
    n.state = 'hit';
    S.counts[n.q]++;
    S.score += Math.round(150 * (n.crown ? 2 : 1) * multiplier());
    if (isBrawl()) {
      // off the dribble he scoops it up and lets it fly from over his head: anything else swishes, and the
      // king brick gets the finisher, a leaping uppercut that sends it down through the hoop as a slam
      const at = heldAt(n, S.songT);
      sendShot(n.q === 'ok' ? 'great' : n.q, n.crown, {
        slam: n.crown, enemy: n.kind, x0: BRAWL_X + n.side * (n.crown ? 24 : 6), y0: FLOOR - 112, from: { x: at.x, y: at.y - 16 }, flip: n.side < 0,
      });
      audio.sfxWhoosh();
      burst(at.x, at.y - at.top, 'perfect');
      if (n.crown) {
        audio.sfxSmack('rise', n.q);
        cam.shake = 0.6;
        fx.flash = { t0: now };
        fx.focus = { t0: now, until: now + 0.3, x: BRAWL_X + n.side * 24, y: FLOOR - 100 };
        fx.lines = { t0: now, until: now + 0.18, y: FLOOR - 60, dir: n.side, color: S.fever ? pick(FEVER_FX) : C.gold };
      }
    } else {
      sendShot(n.q, n.crown, { slam: n.crown }); // crown notes go in as a slam
      burst(TARGET_X, LANE_Y, 'perfect');
      audio.sfxTap('great');
    }
    setMood('happy', 0.4);
    if (!isBrawl()) {
      if (bron.pose !== 'chalk') setPose('point', 0.5);
    } else if (n.crown) setPose('rise', 0.5);
    else setPose('shoot', 0.55);
  } else {
    n.state = 'dropped';
    n.deadAt = S.songT;
    S.counts.ok++;
    S.drops++;
    S.combo = 0;
    addGroove(-0.2);
    pop('dropped…', C.lav);
    audio.sfxMiss();
    setPose(isBrawl() ? 'bonk' : 'oops', 0.45);
    setMood('sad', 0.6);
  }
}

/** The pending note closest to song time t, if one is within the widest timing window. */
function nearest(t, wo) {
  let best = null;
  let bd = Infinity;
  for (const n of S.notes) {
    if (n.t - wo > t) break;
    if (n.state !== 'pending') continue;
    const d = Math.abs(t - n.t);
    if (d <= wo && d < bd) {
      best = n;
      bd = d;
    }
  }
  return best;
}

function tryPress(ms) {
  S.press = 1;
  const t = clockAt(ms);
  const wo = VIBES[S.vibe].win[2];
  if (isEcho()) {
    S.dribbleAt = now;
    audio.sfxDribble();
    spawn('chalk', DRIB_X - 7, FLOOR - 2, { vx: -25, vy: -15, max: 0.25, size: 1 });
    spawn('chalk', DRIB_X + 7, FLOOR - 2, { vx: 25, vy: -15, max: 0.25, size: 1 });
    const n = nearest(t, wo);
    if (n) return hit(n, t - n.t);
    // a dribble that matches nothing only costs you while it's your turn
    const e = echoAt(t);
    if (e && e.resp) {
      e.p.extras++;
      e.p.marks.push({ u: e.frac });
      S.combo = 0;
      addGroove(-0.12);
      pop('extra!', C.lav);
      setMood('sad', 0.4);
    }
    return;
  }
  if (S.holding) return;
  const n = nearest(t, wo);
  if (n) return hit(n, t - n.t);
  // nothing there: a practice swing
  if (bron.pose !== 'chalk') setPose(isBrawl() ? 'punch' : 'tap', 0.2);
  if (isBrawl()) audio.sfxWhoosh();
  else audio.sfxTap('empty');
}

function tryRelease(ms) {
  const n = S.holding;
  if (n) endHold(n, clockAt(ms) >= n.end - 0.16);
}

function updateGame(dt) {
  const t = S.songT;
  const wo = VIBES[S.vibe].win[2];
  const echo = isEcho();
  for (const n of S.notes) {
    if (echo) {
      if (n.callT > t) break;
      if (!n.called) {
        // the sidekick plays this note of its call
        n.called = true;
        S.catHopAt = now;
        const [px, py] = looks.worn('speaker').perch;
        spawn('note', px - 9, py - 17, { vx: rand(-3, 12), vy: -rand(22, 32), max: 1.1, color: n.crown ? C.gold : C.pink });
      }
    }
    if (n.t - wo > t) {
      if (echo) continue;
      break;
    }
    if (n.state !== 'pending') continue;
    if (AUTO && t >= n.t) {
      if (echo) {
        S.dribbleAt = now;
        audio.sfxDribble();
      }
      hit(n, 0);
    } else if (t > n.t + wo) {
      miss(n);
    }
  }
  if (echo) {
    const e = echoAt(t);
    const key = e ? `${e.p.i}:${e.resp}` : '';
    if (key !== S.phaseKey) {
      S.phaseKey = key;
      S.phaseAt = now;
    }
  }
  const h = S.holding;
  if (h) {
    if (t >= h.end) endHold(h, true);
    else if (Math.random() < dt * 9) {
      const hb = isBrawl() ? heldAt(h, t) : null; // brawl: sparkles off whatever he is dribbling
      const at = hb ? [hb.x + rand(-12, 12), hb.y - rand(4, hb.top)] : [TARGET_X + rand(-13, 13), LANE_Y - rand(9, 15)];
      spawn('star', at[0], at[1], { vx: rand(-20, 20), vy: rand(-65, -30), g: 80, max: 0.5, size: pick([1, 2]), color: h.crown ? C.gold : C.pink });
    }
  }
  if (t > S.tr.len + 1.2) finish();
}

function finish() {
  const cnt = S.counts;
  const total = Math.max(1, S.notes.length);
  const acc = (cnt.perfect * JUDGE.perfect.w + cnt.great * JUDGE.great.w + cnt.ok * JUDGE.ok.w) / total;
  const grade = GRADES.find((gr) => acc >= gr.min);
  const prev = store.get(bestKey(), null);
  const isBest = !AUTO && S.score > 0 && (!prev || S.score > prev.score);
  if (isBest) store.set(bestKey(), { score: S.score, letter: grade.letter });
  S.result = {
    acc, grade, isBest,
    best: isBest ? S.score : prev?.score ?? 0,
    fullCombo: cnt.miss === 0 && S.drops === 0 && S.phrases.every((p) => !p.extras),
    avgErr: S.errN ? S.errSum / S.errN : 0,
  };
  S.mode = 'results';
  S.resultAt = now;
  S.holding = null;
  S.fever = false;
  audio.setFever(false);
  audio.stopSong();
  audio.sfxResult(grade.letter);
  // back on his spot (a brawl leaves him mid-court) and facing front
  setPose('idle', 1);
  bron.dir = 1;
  bron.moodUntil = 0;
  // a good grade: he loops the victory dance picked in the locker room for as long as the card is up
  S.cheer = 'SAB'.includes(grade.letter) ? { dance: looks.worn('dance'), t0: now, st: { at: -1e-9 } } : null;
}

function pause() {
  if (S.mode !== 'play') return;
  S.mode = 'pause';
  audio.suspend();
}

function resume() {
  if (S.mode !== 'pause') return;
  audio.resume().then(() => {
    if (S.mode !== 'pause') return;
    S.mode = 'play';
    S.clockAt = now;
    if (S.holding && !spaceDown && !pointerHeld) tryRelease(performance.now());
  });
}

function toTitle() {
  audio.setFever(false);
  audio.stopSong();
  audio.resume();
  S.mode = 'title';
  S.holding = null;
  S.cheer = null;
  S.fever = false;
  S.groove = 0;
  S.combo = 0;
  fx.shots.length = 0;
  fx.kos.length = 0;
  fx.impacts.length = 0;
  fx.lines = fx.focus = fx.flash = fx.dizzy = null;
  fx.banner = null;
  bron.dir = 1;
}

// ---- the locker room (locker.js): dressing him, and picking his gear, sidekick and victory dance ----------

const locker = createLocker({
  audio,
  now: () => now,
  beatLen: () => TRACKS[S.track].beat,
  mapId: () => mapFor(TRACKS[S.track]),
  effect: (kind, x, y) => celebrate(kind, x, y, [0, 206]),
  drawParts: () => drawParts(),
  changed: wearPet,
  close: () => closeLocker(),
});

/** From the title screen. Opening it is a tap or a key press, so sound can wake up for the sidekick's voice. */
function openLocker() {
  if (S.mode !== 'title') return;
  audio.init();
  audio.resume();
  S.mode = 'locker';
  fx.parts.length = 0;
  locker.open();
}

function closeLocker() {
  if (S.mode !== 'locker') return;
  wearPet();
  S.mode = 'title';
  fx.parts.length = 0;
  locker.release();
}

/** Change the value on a title row: 0 = track, 1 = mode, 2 = vibe, 3 = map. */
function cycle(row, d) {
  if (row === 0) {
    S.track = (S.track + d + TRACKS.length) % TRACKS.length;
    S.tr = TRACKS[S.track];
    store.set('track', S.track);
  } else if (row === 1) {
    S.game = (S.game + d + GAMES.length) % GAMES.length;
    store.set('game', S.game);
  } else if (row === 2) {
    S.vibe = (S.vibe + d + VIBES.length) % VIBES.length;
    store.set('vibe', S.vibe);
  } else {
    S.map = (S.map + d + MAPS.length + 1) % (MAPS.length + 1);
    store.set('map', S.map);
  }
}

function nudgeOffset(ms) {
  const v = clamp(Math.round(audio.offset * 1000) + ms, -150, 300);
  audio.offset = v / 1000;
  store.set('offset', v);
}

// ---- per-frame fx ----------------------------------------------------------

/** Where something on its way to the hoop is right now. */
function shotPos(s) {
  const el = now - s.t0;
  const dur = S.tr.beat; // it lands exactly one beat later
  const u = el / dur;
  const tx = s.q === 'ok' ? RIM.x - 16 : RIM.x; // an "ok" catches the front of the rim
  const ty = RIM.y - 5;
  if (u < 1) return { x: lerp(s.x0, tx, u), y: lerp(s.y0, ty, u) - 4 * u * (1 - u) * (s.slam ? 95 : 75), a: 1, u, el };
  const d = el - dur;
  if (s.q === 'ok') return { x: tx - 60 * d, y: ty - 100 * d + 320 * d * d, a: d < 0.45 ? 1 : 0.5, u: 1, el };
  return { x: tx, y: ty + 75 * d + 260 * d * d, a: d < 0.26 ? 1 : d < 0.4 ? 0.5 : 0, u: 1, el };
}

/** Brawl: knocked-out bricks fly (once their hit-stop is over), bounce once, or twinkle away into the sky. */
function updateKos(dt) {
  for (const k of fx.kos) {
    if (now - k.t0 < k.stop) continue;
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.vy += k.g * dt;
    if (k.y > FLOOR && k.vy > 0 && k.hops < 1) {
      k.y = FLOOR;
      k.vy *= -0.42;
      k.vx *= 0.75;
      k.hops++;
      dust(k.x, FLOOR, 4);
    }
    if (!k.pinged && k.y < -26) {
      k.pinged = true;
      spawn('twinkle', clamp(k.x, 8, W - 8), 7, { max: 0.45, color: C.cream });
      audio.sfxTwinkle();
    }
  }
  fx.kos = fx.kos.filter((k) => now - k.t0 < 1.8 && k.x > -50 && k.x < W + 50 && k.y < H + 50 && k.y > -90);
}

function updateFx(dt) {
  S.press = Math.max(0, S.press - dt * 6);
  S.comboPop = Math.max(0, S.comboPop - dt * 5);
  S.shown += (S.score - S.shown) * Math.min(1, dt * 12);
  if (Math.abs(S.score - S.shown) < 1) S.shown = S.score;
  cam.kick = Math.max(0, cam.kick - dt * 9);
  cam.shake = Math.max(0, cam.shake - dt * 3.2);
  const inGame = S.mode === 'play' || S.mode === 'pause';
  S.feverAmt += ((S.fever && inGame ? 1 : 0) - S.feverAmt) * Math.min(1, dt * 4);

  for (const p of fx.parts) {
    p.life += dt;
    if (p.life < 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.g * dt;
    p.vx *= 1 - Math.min(1, p.drag * dt);
  }
  fx.parts = fx.parts.filter((p) => p.life < p.max);

  for (const s of fx.shots) {
    if (s.landed) continue;
    if (now - s.t0 < S.tr.beat) {
      if (s.slam && Math.random() < dt * 60) {
        const at = shotPos(s);
        spawn('star', at.x + rand(-4, 4), at.y + rand(-4, 4), { vy: 20, max: 0.35, size: pick([1, 2, 3]), color: pick([C.gold, C.peach, C.rose]) });
      }
      continue;
    }
    s.landed = true;
    if (s.q === 'ok') {
      audio.sfxClank();
      continue;
    }
    S.net = { t0: now, amp: s.slam ? 3 : 2 };
    if (s.slam) {
      audio.sfxSlam();
      cam.shake = 1;
      fx.slam = { t0: now };
      fx.rings.push({ x: RIM.x, y: RIM.y + 5, t0: now, color: C.gold });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        spawn('streak', RIM.x + Math.cos(a) * 12, RIM.y + Math.sin(a) * 12, { vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, max: 0.2, color: NEON[i % 4] });
      }
    } else {
      audio.sfxSwish();
    }
    for (let i = 0; i < (s.slam ? 14 : 5); i++) {
      spawn('star', RIM.x + rand(-11, 11), RIM.y + rand(0, 15), {
        vx: rand(-45, 45), vy: rand(-70, -10), g: 150, max: 0.5, size: pick([1, 2]), color: s.gold ? C.gold : C.cream,
      });
    }
  }
  fx.shots = fx.shots.filter((s) => now - s.t0 < S.tr.beat + 0.8);
  updateKos(dt);
  fx.impacts = fx.impacts.filter((m) => now - m.t0 < m.stop + 0.2);
  if (fx.dizzy && now - fx.dizzy.t0 > 0.7) fx.dizzy = null;
  const held = S.holding;
  if (held && isBrawl() && S.mode === 'play') { // brawl: a dribble hits the court on every beat of the hold
    const b = Math.floor((S.songT - held.t) / S.tr.beat);
    if (b > bs.bounces) {
      bs.bounces = b;
      audio.sfxDribble();
      dust(heldAt(held, S.songT).x, FLOOR, 3);
    }
  }
  fx.pops = fx.pops.filter((p) => now - p.t0 < 0.7);
  fx.rings = fx.rings.filter((r) => now - r.t0 < 0.4);
  if (fx.banner && now - fx.banner.t0 > 1.3) fx.banner = null;
  if (fx.slam && now - fx.slam.t0 > 0.7) fx.slam = null;
  if (fx.pow && now - fx.pow.t0 > 0.12) fx.pow = null;

  // the speaker hums out a note now and then, just right of where the sidekick sits
  if (S.mode !== 'pause' && !(S.mode === 'locker' && locker.quiet()) && Math.random() < dt * 1.2) {
    const [px, py] = looks.worn('speaker').perch;
    spawn('note', px + rand(1, 25), py - 6, { vx: rand(-4, 7), vy: -rand(13, 24), max: 2, color: pick(NEON) });
  }
  if (S.fever && S.mode === 'play' && Math.random() < dt * 14) {
    spawn('star', bronX() + rand(-37, 37), FLOOR - rand(10, 118), { vy: -17, max: 0.6, size: pick([1, 2]), color: pick(NEON) });
  }
  if (now > bron.nextBlink) {
    bron.blinkUntil = now + 0.12;
    bron.nextBlink = now + rand(2, 5);
  }
}

// ---- the world (pixel art, 480x270) ----------------------------------------

/** A dribble, d seconds after the tap: the ball slams to the floor fast and floats back to the hand. */
function dribble(d) {
  const D = 0.3;
  if (d < 0 || d >= D) return { drop: 0, push: 0 };
  const p = d / D;
  const drop = p < 0.26 ? (p / 0.26) ** 2 : 1 - ((p - 0.26) / 0.74) ** 0.8;
  return { drop: clamp(drop), push: clamp(1 - p / 0.45) };
}

/** Things approaching hop along and touch down exactly on their beat. */
const hopOf = (n, t, h) => (n.state === 'pending' ? -Math.round(Math.abs(Math.sin((Math.PI * (n.t - t)) / S.tr.beat)) * h) : 0);

function drawNotes(t) {
  const xOf = (time) => TARGET_X + (time - t) * SPEED;
  // back to front, so the next note to hit sits on top
  for (let i = S.notes.length - 1; i >= 0; i--) {
    const n = S.notes[i];
    if (n.state === 'hit') continue;
    const x = xOf(n.t);
    if (x > W + 30) continue;
    const bob = hopOf(n, t, 4);
    if (n.hold) {
      const xe = xOf(n.end);
      if (xe < -30) continue;
      if (n.state === 'holding') {
        drawRibbon(c, TARGET_X, Math.max(TARGET_X, xe), LANE_Y, n.crown, now * 45);
        drawBall(c, TARGET_X, LANE_Y + (Math.sin(now * 15) > 0 ? -1 : 0), { gold: n.crown, crown: n.crown, face: 'wow' });
      } else {
        const dead = n.state !== 'pending';
        const hx = n.state === 'dropped' ? TARGET_X - (t - n.deadAt) * SPEED : x;
        c.globalAlpha = dead ? 0.45 : 1;
        drawRibbon(c, hx, xe, LANE_Y, n.crown);
        drawBall(c, hx, LANE_Y + bob, { gold: n.crown, crown: n.crown && !dead, face: dead ? 'sad' : 'smile', alpha: dead ? 0.45 : 1 });
        c.globalAlpha = 1;
      }
    } else if (n.state === 'missed') {
      const d = t - n.deadAt;
      if (d < 0.6) drawBall(c, x, LANE_Y + 120 * d * d, { face: 'sad', alpha: d < 0.4 ? 1 : 0.5 });
    } else if (x > -20) {
      if (S.fever) {
        // neon after-images while the disco is on
        drawBall(c, x + 14, LANE_Y + bob, { gold: n.crown, face: 'none', alpha: 0.2 });
        drawBall(c, x + 7, LANE_Y + bob, { gold: n.crown, face: 'none', alpha: 0.4 });
      }
      drawBall(c, x, LANE_Y + bob, { gold: n.crown, crown: n.crown });
    }
  }
}

/** Echo mode's strip: one bar laid out left to right, the cat's notes on it, a playhead sweeping across. */
function drawEchoStrip(t) {
  const e = echoAt(t);
  const y = LANE_Y;
  const bw = ECHO_X1 - ECHO_X0;
  drawBand(c, ECHO_X0 - 14, ECHO_X1 + 14, y, S.fever);
  for (let b = 0; b <= 4; b++) {
    const bx = Math.round(ECHO_X0 + (b / 4) * bw);
    c.fillStyle = b % 4 === 0 ? 'rgba(255,243,220,.45)' : 'rgba(255,243,220,.25)';
    c.fillRect(bx, y - 10, 1, 21);
    if (b < 4) {
      c.fillStyle = 'rgba(255,243,220,.22)'; // where the off-beat falls
      c.fillRect(Math.round(bx + (S.tr.swing / 4) * bw), y - 1, 2, 2);
    }
  }
  if (!e) return;
  const level = VIBES[S.vibe].level;
  const callStart = e.p.callBar * S.tr.bar;
  const respStart = e.p.respBar * S.tr.bar;
  for (const n of e.p.notes) {
    const x = Math.round(ECHO_X0 + ((n.callT - callStart) / S.tr.bar) * bw);
    if (n.state === 'hit') { // stamped with a star in the colour of the judgement
      c.fillStyle = C.ink;
      c.fillRect(x - 7, y - 2, 15, 5);
      c.fillRect(x - 2, y - 7, 5, 15);
      c.fillRect(x - 4, y - 4, 9, 9);
      c.fillStyle = JUDGE[n.q].color;
      c.fillRect(x - 6, y - 1, 13, 3);
      c.fillRect(x - 1, y - 6, 3, 13);
      c.fillRect(x - 3, y - 3, 7, 7);
      continue;
    }
    if (n.state === 'missed') {
      c.fillStyle = C.lav;
      for (let i = -3; i <= 3; i++) {
        c.fillRect(x + i, y + i, 2, 1);
        c.fillRect(x - i, y + i, 2, 1);
      }
      continue;
    }
    const age = t - n.callT;
    if (age < 0) continue;
    // how long the cat's marks stay readable depends on the vibe
    let a = 1;
    if (level === 2 && t > respStart) a = 1 - (t - respStart) / (S.tr.bar * 0.3);
    if (level === 3) a = 1 - age / 0.5;
    if (a <= 0) continue;
    c.globalAlpha = Math.ceil(clamp(a) * 3) / 3;
    const r = age < 0.1 ? 7 : 5; // pops for a moment when the cat plays it
    c.fillStyle = C.ink;
    c.fillRect(x - r, y - r + 2, r * 2 + 1, r * 2 - 3);
    c.fillRect(x - r + 2, y - r, r * 2 - 3, r * 2 + 1);
    c.fillStyle = n.crown ? C.gold : C.pink;
    c.fillRect(x - r + 1, y - r + 2, r * 2 - 1, r * 2 - 3);
    c.fillRect(x - r + 2, y - r + 1, r * 2 - 3, r * 2 - 1);
    c.fillStyle = C.ink;
    c.fillRect(x - 1, y - 1, 3, 3);
    c.globalAlpha = 1;
  }
  c.fillStyle = C.lav; // stray dribbles
  for (const m of e.p.marks) c.fillRect(Math.round(ECHO_X0 + m.u * bw), y + 6, 2, 6);

  const hx = Math.round(ECHO_X0 + e.frac * bw);
  c.fillStyle = C.ink;
  c.fillRect(hx - 1, y - 19, 4, 38);
  c.fillStyle = e.resp ? C.gold : C.pink;
  c.fillRect(hx, y - 18, 2, 36);
  if (e.resp) drawMiniBall(c, hx + 1, y - 24);
  else drawNote(c, hx, y - 25, C.pink);
}

/** Brawl: anime speed lines streaking away from a big hit. */
function speedLines(L) {
  c.fillStyle = L.color;
  c.globalAlpha = now - L.t0 < (L.until - L.t0) * 0.6 ? 0.8 : 0.4;
  for (let i = 0; i < 10; i++) {
    const y = Math.round(L.y + rand(-42, 26));
    const len = Math.round(rand(24, 120));
    const x0 = Math.round(BRAWL_X + L.dir * (REACH + rand(4, 70)));
    c.fillRect(L.dir > 0 ? x0 : x0 - len, y, len, 1);
  }
  c.globalAlpha = 1;
}

const focusCache = new Map();
/** Brawl: manga focus lines closing in on the finisher (two flickering frames, drawn once and kept). */
function focusLines(F) {
  const key = `${Math.round(F.x)},${Math.round(F.y)},${Math.floor(now * 20) % 2}`;
  let cv = focusCache.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const x = cv.getContext('2d');
    x.fillStyle = C.cream;
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU + rand(-0.06, 0.06);
      const r0 = rand(125, 175);
      for (let r = r0; r < 560; r++) {
        const px = Math.round(F.x + Math.cos(a) * r);
        const py = Math.round(F.y + Math.sin(a) * r * 0.75);
        if (px < 0 || px >= W || py < 0 || py >= H) break;
        x.fillRect(px, py, r > r0 + 70 ? 2 : 1, 1);
      }
    }
    focusCache.set(key, cv);
  }
  c.globalAlpha = 0.55;
  c.drawImage(cv, 0, 0);
  c.globalAlpha = 1;
}

/** Brawl: the two strike zones, everything marching toward them, and whatever got knocked flying. */
function drawBrawl(t) {
  const B = S.tr.beat;
  if (fx.lines && now < fx.lines.until) speedLines(fx.lines);
  // each zone lights up as its next enemy hops in, and an approach ring closes on it, touching on the beat
  for (const side of [-1, 1]) {
    let next = null;
    let landed = false;
    for (const n of S.notes) {
      if (n.side !== side) continue;
      if (n.t <= t && t - n.t < 0.07) landed = true;
      if (n.state === 'pending') {
        next = n;
        break;
      }
    }
    const dt = next ? next.t - t : 9;
    drawStrikeZone(c, BRAWL_X + side * REACH, FLOOR + 2, {
      glow: clamp(1 - dt / B), approach: dt < B ? Math.max(0, dt / B) : -1, color: kindColor(next?.kind), flash: landed,
    });
  }
  const step = Math.floor(now * 6) % 2;
  for (let i = S.notes.length - 1; i >= 0; i--) {
    const n = S.notes[i];
    if (n.state === 'hit') continue;
    const side = n.side;
    const flip = side < 0;
    const zx = BRAWL_X + side * REACH;
    if (n.state === 'pending') {
      const x = BRAWL_X + side * (REACH + (n.t - t) * MARCH);
      if (x < -40 || x > W + 40) continue;
      if (n.hold) { // big ones trail a ribbon along the floor as long as you'll have to hold them
        const len = (n.end - n.t) * MARCH;
        if (side > 0) drawRibbon(c, x + 6, x + 6 + len, FLOOR - 7, n.crown);
        else drawRibbon(c, x - 6 - len, x - 6, FLOOR - 7, n.crown);
      }
      // it hops in, touching down on every beat; on its last hop it squares up, gloves high
      drawEnemy(c, x, FLOOR + hopOf(n, t, 6), n.kind, { frame: step, flip, pose: n.t - t < B * 0.55 ? 'ready' : 'walk' });
    } else if (n.state === 'holding') { // what's left of its ribbon flows in, running out as the hold ends
      const xe = BRAWL_X + side * (REACH + (n.end - t) * MARCH);
      if (side > 0) drawRibbon(c, zx, Math.max(zx, xe), FLOOR - 7, n.crown, now * 45);
      else drawRibbon(c, Math.min(zx, xe), zx, FLOOR - 7, n.crown, now * 45);
    } else if (n.state === 'missed') { // it barges straight past him
      const x = BRAWL_X + side * (REACH - (t - n.t) * MARCH);
      if (x > -40 && x < W + 40) drawEnemy(c, x, FLOOR, n.kind, { frame: step, flip, alpha: 0.55 });
    } else if (n.state === 'dropped') { // it wriggles free and runs for it
      const d = t - n.deadAt;
      const x = zx + side * d * MARCH * 1.6;
      if (x > -40 && x < W + 40) drawEnemy(c, x, FLOOR - Math.round(Math.abs(Math.sin(d * 18)) * 4), n.kind, { frame: step, flip: !flip, alpha: 0.6 });
    }
  }
  for (const k of fx.kos) { // knocked out: frozen and shaking through the hit-stop, then spinning away
    const d = now - k.t0;
    const frozen = d < k.stop;
    const rot = frozen ? 0 : Math.floor((d - k.stop) * k.spin);
    const shake = frozen ? (Math.floor(now * 60) % 2 ? 1 : -1) : 0;
    drawEnemy(c, k.x + shake, k.y, k.kind, { pose: frozen ? 'hurt' : 'ko', rot, flip: k.flip, flash: d < 0.034 });
  }
}

/** Which swoosh a move leaves, and which of its two frames, at progress k. */
function smearFor(pose, k) {
  const stopped = now - bron.poseT0 < bron.stop;
  if (pose === 'upper' || pose === 'rise') { // the swoosh is the rising fist, after the contact frame
    if (stopped) return null;
    return k < 0.14 ? { name: pose, frame: 0 } : k < 0.3 ? { name: pose, frame: 1 } : null;
  }
  if (pose === 'pass') return stopped || k < 0.1 ? { name: pose, frame: 0 } : k < 0.24 ? { name: pose, frame: 1 } : null;
  return stopped || k < 0.07 ? { name: pose, frame: 0 } : k < 0.2 ? { name: pose, frame: 1 } : null;
}

/** Brawl: LeBron in his fighting stance, the move he's throwing, and what it leaves in the air. */
function drawBrawler(t, beat, frac, pulse, inGame, fa) {
  const title = S.mode === 'title';
  const B = (inGame ? S.tr : TRACKS[S.track]).beat;
  const fever = S.fever && inGame;
  let pose = bron.pose;
  let k = 0;
  if (pose !== 'idle') {
    k = Math.max(0, now - bron.poseT0 - bron.stop) / bron.poseDur;
    if (k >= 1) {
      pose = bron.pose = 'idle';
      k = 0;
    }
  }
  const h = inGame ? S.holding : null;
  let load = 0;
  if (inGame) { // face whoever is next, unless he's mid-move; wind up as it closes in
    const next = S.notes.find((n) => n.state === 'pending');
    if (pose === 'idle' && !h && next) bron.dir = next.side;
    if (next && next.side === bron.dir) load = clamp(1 - (next.t - t) / (B * 0.5));
  }
  const dir = title ? 1 : bron.dir;
  if (pose === 'idle') {
    if (h) pose = 'handle';
    else if (title) { // shadow-boxing to the beat on the title screen
      const kk = frac / 0.7;
      if (kk < 1) {
        pose = STRIKES[((Math.floor(beat) % 4) + 4) % 4];
        k = kk;
      } else pose = 'guard';
    } else pose = 'guard';
  }
  const move = MOVE[pose];
  const reach = move ? strikeReach(k) : 0;
  let x = (title ? BRON_X : BRAWL_X) + (move ? dir * Math.round(move.lunge * reach) : 0); // he steps into it
  let y = FLOOR;
  if (pose === 'guard') y -= Math.round(Math.abs(Math.sin(Math.PI * beat)) * (fever ? 3 : 2)); // a boxer's bounce, every beat
  const held = h ? heldAt(h, t) : null;
  let push = 0;
  if (pose === 'handle') {
    push = clamp((held.y - held.top - FLOOR + 47) / 13); // the hand rides the top of the bounce
    x += dir * 2;
  }
  let mood = 'fierce';
  if (now < bron.moodUntil && bron.mood === 'sad') mood = 'sad';
  else if (move && k < 0.45) mood = 'kiai';
  else if (now < bron.moodUntil && bron.mood === 'hype') mood = 'hype';
  else if (pose === 'shoot') mood = 'happy';

  // after-images trail the bigger moves once the combo gets going; neon in disco fever
  const tier = inGame ? brawlTier() : 0;
  let ghosts = null;
  if (move && k < 0.5 && (tier >= 1 || fever)) {
    const cols = fever ? ['#ff78be', '#78ebe1'] : tier >= 2 ? [C.gold, C.pink] : [C.cream];
    const up = pose === 'upper' || pose === 'rise';
    ghosts = cols.map((color, i) => ({
      dx: up ? 0 : -dir * Math.max(4 * (i + 1), Math.round(move.lunge * 0.6 * (i + 1))),
      dy: up ? 6 * (i + 1) : 0,
      color, alpha: (0.45 - i * 0.15) * (1 - k * 2),
    }));
  }
  const sm = move ? smearFor(pose, k) : null;
  const col = title ? C.cream : bron.col;
  if (held) drawEnemy(c, held.x, held.y, h.kind, { pose: 'ko', flip: h.side < 0 });
  if (sm && pose === 'spin') drawSmear(c, x, y, 'spinB', sm.frame, dir < 0, col);
  drawBronFx(c, x, y, { pose, k, mood, blink: now < bron.blinkUntil, bounce: pulse, shades: fa > 0.5, dir, load, push }, ghosts);
  if (sm) drawSmear(c, x, y, sm.name, sm.frame, dir < 0, col);
  if (pose === 'pass' && k < 0.8) { // the chest pass: the ball smacks the brick and comes back to his hands
    const u = k / 0.8;
    drawBall(c, x + dir * Math.round(lerp(31, 13, u)), Math.round(lerp(FLOOR - 21, FLOOR - 37, u) - Math.sin(u * Math.PI) * 12), { face: 'none', spin: now * 24 });
  }
  for (const m of fx.impacts) {
    const d = now - m.t0;
    drawImpact(c, m.x, m.y, d < m.stop ? 0 : 1 + Math.floor((d - m.stop) / 0.045), m.big, m.color);
  }
  if (fx.dizzy && pose === 'bonk') { // little stars round his head
    c.fillStyle = C.gold;
    for (let i = 0; i < 3; i++) {
      const a = now * 9 + i * 2.1;
      const sx = Math.round(x - dir * 3 + Math.cos(a) * 17);
      const sy = Math.round(FLOOR - 103 + Math.sin(a) * 4);
      c.fillRect(sx - 1, sy, 3, 1);
      c.fillRect(sx, sy - 1, 1, 3);
    }
  }
  if (fx.focus && now < fx.focus.until) focusLines(fx.focus);
  if (fx.flash && now - fx.flash.t0 < 0.05) {
    c.globalAlpha = 0.3;
    c.fillStyle = C.white;
    c.fillRect(-4, -4, W + 8, H + 8);
    c.globalAlpha = 1;
  }
}

function drawShots() {
  for (const s of fx.shots) {
    const at = shotPos(s);
    if (at.a <= 0) continue;
    if (s.enemy) { // brawl: an enemy on its way through the hoop, tumbling (it holds still through a hit-stop first)
      if (now - s.t0 < (s.hold ?? 0)) {
        drawEnemy(c, s.x0, s.y0 + 16, s.enemy, { pose: 'hurt', flip: s.flip, flash: now - s.t0 < 0.034 });
      } else {
        const u = s.from ? clamp(at.el / 0.1) : 1; // scooped up from where it was before it flies
        const ex = s.from ? lerp(s.from.x, at.x, u) : at.x;
        const ey = s.from ? lerp(s.from.y, at.y, u) : at.y;
        drawEnemy(c, ex, ey + 16, s.enemy, { pose: 'ko', rot: Math.floor(at.el * 10), flip: s.flip, alpha: at.a });
      }
    } else {
      drawBall(c, at.x, at.y, { gold: s.gold, face: 'none', spin: Math.floor(at.el * 14), alpha: at.a });
    }
  }
}

function drawParts() {
  for (const p of fx.parts) {
    if (p.life < 0) continue;
    const u = p.life / p.max;
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    c.globalAlpha = u > 0.72 ? 0.5 : 1; // pixel particles: solid, then half, then gone
    c.fillStyle = p.color;
    if (p.kind === 'star') {
      const s = u < 0.4 ? p.size : Math.max(0, p.size - 1); // a plus-shaped sparkle that shrinks
      c.fillRect(x - s, y, s * 2 + 1, 1);
      c.fillRect(x, y - s, 1, s * 2 + 1);
    } else if (p.kind === 'heart') {
      c.fillRect(x - 2, y - 2, 2, 1);
      c.fillRect(x + 1, y - 2, 2, 1);
      c.fillRect(x - 3, y - 1, 7, 2);
      c.fillRect(x - 2, y + 1, 5, 1);
      c.fillRect(x - 1, y + 2, 3, 1);
      c.fillRect(x, y + 3, 1, 1);
    } else if (p.kind === 'chalk') {
      c.fillStyle = '#fffaf0';
      c.fillRect(x, y, p.size, p.size);
    } else if (p.kind === 'note') {
      drawNote(c, x, y, p.color);
    } else if (p.kind === 'streak') {
      for (let i = 0; i < 4; i++) c.fillRect(Math.round(p.x - p.vx * 0.012 * i), Math.round(p.y - p.vy * 0.012 * i), 2, 2);
    } else if (p.kind === 'confetti') {
      if (Math.floor(p.life * 8 + p.x) % 2) c.fillRect(x, y, 3, 2);
      else c.fillRect(x + 1, y - 1, 2, 3);
    } else if (p.kind === 'dust') { // a puff that spreads as it fades
      const s = u < 0.35 ? 1 : u < 0.7 ? 2 : 3;
      c.globalAlpha *= 0.75;
      c.fillRect(x - s, y, s * 2 + 1, 1);
      c.fillRect(x - s + 1, y - 1, s * 2 - 1, 1);
    } else if (p.kind === 'chip') { // a chip off a brick, with its ink line
      c.fillStyle = C.ink;
      c.fillRect(x - 1, y - 1, 4, 4);
      c.fillStyle = p.color;
      c.fillRect(x, y, 2, 2);
    } else if (p.kind === 'twinkle') { // a star blinking where something left the sky
      const s = Math.floor(p.life * 22) % 2 ? 4 : 2;
      c.fillRect(x - s, y, s * 2 + 1, 1);
      c.fillRect(x, y - s, 1, s * 2 + 1);
      c.fillRect(x - 1, y - 1, 3, 3);
    }
  }
  c.globalAlpha = 1;
  for (const r of fx.rings) { // a ring of pixels bursting outward
    const u = (now - r.t0) / 0.4;
    c.fillStyle = r.color;
    c.globalAlpha = u > 0.6 ? 0.5 : 1;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      c.fillRect(Math.round(r.x + Math.cos(a) * (14 + 24 * u)), Math.round(r.y + Math.sin(a) * (14 + 24 * u)), 2, 2);
    }
  }
  c.globalAlpha = 1;
  if (fx.pow) drawPow(c, fx.pow.x, fx.pow.y, fx.pow.big);
  if (fx.slam && now - fx.slam.t0 < 0.14) {
    c.fillStyle = C.white; // the backboard flashes on a slam
    c.fillRect(418, 52, 11, 58);
  }
}

function hudShapes(t) {
  const p = clamp(t / S.tr.len);
  c.fillStyle = 'rgba(34,22,58,.6)';
  c.fillRect(125, 259, 230, 3);
  c.fillStyle = C.gold;
  c.fillRect(125, 259, Math.round(230 * p), 3);
  drawMiniBall(c, 125 + Math.round(230 * p), 260);

  // groove meter: 18 little blocks
  c.fillStyle = C.ink;
  c.fillRect(165, 87, 75, 8);
  const lit = Math.round(S.groove * 18);
  const flash = Math.floor(now * 8);
  for (let i = 0; i < 18; i++) {
    if (i >= lit) c.fillStyle = '#4a3a66';
    else if (S.fever) c.fillStyle = NEON[(i + flash) % 4];
    else c.fillStyle = i < 9 ? C.teal : i < 14 ? C.pink : C.gold;
    c.fillRect(167 + i * 4, 89, 3, 4);
  }

  // pause button (mostly for touch)
  const b = ui.pauseBtn;
  panel(c, b.x, b.y, b.w, b.h, '#2c1d4a');
  c.fillStyle = C.cream;
  c.fillRect(b.x + 5, b.y + 5, 3, 8);
  c.fillRect(b.x + 10, b.y + 5, 3, 8);
}

function titleShapes() {
  c.fillStyle = 'rgba(30,18,52,.35)';
  c.fillRect(0, 0, W, H);
  drawCrown(c, logoLayout().x0 / 2 + 6, 36);
  for (let i = 0; i < ROWS; i++) {
    const y = ROW.y + i * ROW.gap;
    const on = i === S.row;
    panel(c, ROW.x, y + 2, ROW.w, ROW.h, 'rgba(20,12,36,.5)', 'rgba(20,12,36,.5)'); // drop shadow
    panel(c, ROW.x, y, ROW.w, ROW.h, on ? C.cream : '#2c1d4a', on ? C.ink : '#5a4680');
    c.fillStyle = on ? C.ink : C.lav; // arrows at each end
    for (let k = 0; k < 4; k++) {
      c.fillRect(ROW.x + 5 + k, y + 9 - k, 1, 2 * k + 2);
      c.fillRect(ROW.x + ROW.w - 6 - k, y + 9 - k, 1, 2 * k + 2);
    }
  }
  const up = Math.floor(now * 2.2) % 2; // the start button bobs between two frames
  panel(c, START.x, START.y + 3, START.w, START.h, 'rgba(20,12,36,.5)', 'rgba(20,12,36,.5)');
  panel(c, START.x, START.y - up, START.w, START.h, C.gold);
  // the locker room's door, with its key on it
  panel(c, DOOR.x, DOOR.y + 3, DOOR.w, DOOR.h, 'rgba(20,12,36,.5)', 'rgba(20,12,36,.5)');
  panel(c, DOOR.x, DOOR.y, DOOR.w, DOOR.h, C.pink);
  panel(c, DOOR.x + 6, DOOR.y + 5, 14, DOOR.h - 10, C.cream);
}

function resultShapes() {
  panel(c, 148, 31, 310, 216, 'rgba(20,12,36,.5)', 'rgba(20,12,36,.5)');
  panel(c, 148, 27, 310, 216, '#2c1d4a');
  c.fillStyle = '#5a4680';
  c.fillRect(153, 31, 300, 1);
  c.fillRect(153, 238, 300, 1);
  if (S.result.grade.letter === 'S') drawCrown(c, 212, 68);
  ['perfect', 'great', 'ok', 'miss'].forEach((k, i) => {
    c.fillStyle = JUDGE[k].color;
    c.fillRect(283, 110 + i * 14, 6, 6);
  });
  c.fillStyle = '#5a4680';
  c.fillRect(283, 170, 155, 1);
}

function drawWorld(t, beat, frac, pulse, inGame, fever, fa) {
  if (S.mode === 'locker') return locker.drawWorld(c, beat, frac, pulse);
  const echo = isEcho();
  const brawl = isBrawl();
  const tr = TRACKS[S.track];
  const map = mapFor(tr);
  drawSky(c, now, map, fa);
  if (fa > 0.01) {
    drawDanceFloor(c, beat, fa);
    drawMirrorBall(c, MIRROR.x, MIRROR.y, now, fa);
  }
  if (themeOf(map).lights !== false) drawLights(c, beat, fever);

  // echo mode: a pool of light on whoever's turn it is
  const e = inGame && echo ? echoAt(t) : null;
  if (e) {
    c.fillStyle = e.resp ? 'rgba(247,201,90,.3)' : 'rgba(247,168,184,.38)';
    if (e.resp) c.fillRect(BRON_X - 35, FLOOR - 1, 100, 5);
    else c.fillRect(4, FLOOR + 4, 58, 4);
  }

  const results = S.mode === 'results';
  if (results) { // the court dims behind the score card; he, the speaker and the sidekick stay in the light
    drawRimBack(c);
    drawRimFront(c, 0);
    drawPetals(c, now, map);
    c.fillStyle = 'rgba(26,16,46,.55)';
    c.fillRect(0, 0, W, H);
  }
  const speaker = looks.worn('speaker');
  speaker.draw(c, { thump: pulse > 0.55 ? 1 : 0, t: now, beat, fever });
  const hop = clamp((now - S.catHopAt) / 0.22);
  looks.worn('pet').draw(c, speaker.perch[0], speaker.perch[1], { t: now, hop: hop < 1 ? Math.max(hop, 0.01) : 0, fever });

  if (inGame) {
    if (echo) drawEchoStrip(t);
    else if (brawl) drawBrawl(t);
    else {
      drawBand(c, 114, W + 10, LANE_Y, fever);
      const k0 = Math.ceil((t + (116 - TARGET_X) / SPEED) / tr.beat);
      const k1 = Math.floor((t + (W - TARGET_X) / SPEED) / tr.beat);
      for (let k = k0; k <= k1; k++) { // beat lines slide along the lane
        const bar = ((k % 4) + 4) % 4 === 0;
        c.fillStyle = bar ? 'rgba(255,243,220,.35)' : 'rgba(255,243,220,.16)';
        c.fillRect(Math.round(TARGET_X + (k * tr.beat - t) * SPEED), LANE_Y - (bar ? 12 : 7), bar ? 2 : 1, bar ? 25 : 15);
      }
      drawRing(c, TARGET_X, LANE_Y, pulse, S.press, fever);
      drawNotes(t);
    }
  }

  // LeBron (in a brawl, on the title screen too, he's the fighter in drawBrawler)
  const title = S.mode === 'title';
  if (brawl && (inGame || title)) {
    drawBrawler(t, beat, frac, pulse, inGame, fa);
  } else if (S.mode === 'results' && S.cheer) { // a good grade: the victory dance, looping
    const ch = S.cheer;
    const f = danceStep(ch.dance, now - ch.t0, ch.st, (kind, fr) => celebrate(kind, BRON_X + (fr.dx ?? 0)));
    drawBron(c, BRON_X + (f.dx ?? 0), FLOOR - (f.dy ?? 0), { ...f, blink: now < bron.blinkUntil, shades: fa > 0.5 });
  } else {
    let pose = bron.pose;
    let k = 0;
    if (pose !== 'idle') {
      k = (now - bron.poseT0) / bron.poseDur;
      if (k >= 1) {
        pose = bron.pose = 'idle';
        k = 0;
      }
    }
    const dribbling = echo && S.mode !== 'results';
    if (pose === 'idle') {
      if (dribbling) pose = 'dribble';
      else if (S.holding || (title && !brawl)) pose = 'hold';
    }
    let mood = now < bron.moodUntil ? bron.mood : fever ? 'hype' : 'calm';
    if (S.mode === 'results') mood = 'SAB'.includes(S.result.grade.letter) ? 'happy' : S.result.grade.letter === 'D' ? 'sad' : 'calm';
    // on the title screen he dribbles on the beat to show the idea
    const drib = dribbling ? dribble(title ? frac * tr.beat : now - S.dribbleAt) : { drop: 0, push: 0 };
    if (dribbling && (title || now >= S.ballBackAt)) {
      drawBall(c, DRIB_X, Math.round(lerp(DRIB_Y, DRIB_FLOOR, drib.drop)), { face: drib.drop > 0.5 ? 'wow' : 'smile' });
    }
    drawBron(c, bronX(), FLOOR, { bounce: pulse, pose, k, mood, blink: now < bron.blinkUntil, push: drib.push, shades: fa > 0.5, dir: 1 });
    if (title && !echo && !brawl) drawBall(c, TARGET_X, LANE_Y + (Math.sin(now * 5) > 0 ? -1 : 0), {});
  }

  if (!results) {
    const netAge = now - S.net.t0;
    drawRimBack(c);
    drawShots();
    drawRimFront(c, S.net.amp * Math.sin(netAge * 24) * Math.exp(-netAge * 5));
  }

  drawParts();
  if (!results) drawPetals(c, now, fa > 0.5 ? 'neon' : map);

  if (inGame) hudShapes(t);
  if (title) titleShapes();
  else if (results) resultShapes();
  else if (S.mode === 'pause') {
    c.fillStyle = 'rgba(26,16,46,.62)';
    c.fillRect(0, 0, W, H);
  }
}

// ---- text (full resolution, 960x540 units) -----------------------------------

function logoLayout() {
  g.save();
  g.font = `900 84px ${FONT_TEXT}`;
  const wa = g.measureText('LoFi').width;
  const wb = g.measureText('LeBron').width;
  g.restore();
  const gap = 26;
  const x0 = TCX - (wa + gap + wb) / 2;
  return { x0, x1: x0 + wa + gap };
}

function judgementText() {
  for (const p of fx.pops) {
    const u = (now - p.t0) / 0.7;
    const rise = 1 - (1 - u) ** 3;
    label(g, p.text, p.x, p.y - 26 * rise, { size: u < 0.12 ? 36 : 28, weight: 700, fill: p.color, stroke: C.ink, sw: 8, alpha: u < 0.75 ? 1 : 0.5 });
  }
  const brawl = isBrawl();
  if (fx.banner) {
    const u = (now - fx.banner.t0) / 1.3;
    label(g, fx.banner.text, brawl ? 268 : 560, brawl ? 262 : 250, { size: u < 0.08 ? 58 : 46, fill: fx.banner.color, stroke: C.ink, sw: 10, alpha: u < 0.8 ? 1 : 0.5 });
  }
  if (fx.slam) {
    const u = (now - fx.slam.t0) / 0.7;
    label(g, 'SLAM!', RIM.x * 2 - 70, RIM.y * 2 - 60, { size: u < 0.15 ? 62 : 48, fill: C.gold, stroke: C.ink, sw: 10, alpha: u < 0.75 ? 1 : 0.5 });
  }
}

function echoText(t) {
  const e = echoAt(t);
  if (!e) return;
  const fresh = now - S.phaseAt < 0.12; // a two-frame pop when the turn changes
  label(g, e.resp ? 'your turn!' : 'listen…', ECHO_X0 + ECHO_X1, LANE_Y * 2 - 58, { size: fresh ? 36 : 28, weight: 700, fill: e.resp ? C.gold : C.pink, stroke: C.ink, sw: 8 });
  label(g, `${e.p.i + 1} / ${S.phrases.length}`, ECHO_X1 * 2 + 26, LANE_Y * 2 + 52, { align: 'right', size: 16, stroke: C.ink, sw: 5 });
}

function hudText(t) {
  const sec = clamp(t, 0, S.tr.len);
  const mmss = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  const blink = S.mode !== 'pause' || Math.floor(now * 2) % 2 === 0;
  if (blink) label(g, S.mode === 'pause' ? '❚❚ PAUSE' : '▶ PLAY', 26, 66, { size: 20, weight: 700, align: 'left', stroke: C.ink, sw: 5 });
  label(g, `${mmss(sec)} / ${mmss(S.tr.len)}`, 26, 91, { size: 16, align: 'left', stroke: C.ink, sw: 5 });
  label(g, `♪ ${S.tr.name}`, 26, 114, { size: 15, align: 'left', fill: SOFT, stroke: C.ink, sw: 5 });

  label(g, fmt(S.shown), 934, 64, { size: 40, align: 'right', stroke: C.ink, sw: 8 });
  const judged = S.counts.perfect + S.counts.great + S.counts.ok + S.counts.miss;
  const acc = judged
    ? (S.counts.perfect * JUDGE.perfect.w + S.counts.great * JUDGE.great.w + S.counts.ok * JUDGE.ok.w) / judged
    : 1;
  label(g, `${GAMES[S.game].name} · ${VIBES[S.vibe].name} · ${(acc * 100).toFixed(0)}%`, 934, 96, { size: 16, align: 'right', stroke: C.ink, sw: 5 });

  // sits left of centre, clear of the arc the shots fly along
  if (S.combo >= 3) {
    label(g, String(S.combo), 404, 112, { size: S.comboPop > 0.5 ? 76 : 64, fill: S.fever ? C.gold : C.cream, stroke: C.ink, sw: 10 });
    label(g, 'combo', 404, 156, { size: 17, weight: 700, fill: C.pink, stroke: C.ink, sw: 5 });
  }
  label(g, S.fever ? 'disco fever ×2' : 'groove', 404, 204, {
    size: 15, weight: 700, fill: S.fever ? NEON[Math.floor(now * 8) % 4] : C.lav, stroke: C.ink, sw: 5,
  });
}

function countInText(t) {
  const { bar, beat } = S.tr;
  if (t >= bar * 2) return;
  const brawl = isBrawl();
  const x = brawl ? 480 : 600;
  const y = brawl ? 150 : 250;
  if (t < bar) {
    if (t < 0.1 || t > bar - 0.1) return;
    label(g, 'get comfy ♪', x, y - 14, { size: 42, stroke: C.ink, sw: 9 });
    label(g, isEcho() ? withPet('{pet} plays a rhythm, then you dribble it back') : brawl ? 'tap SPACE as each brick lands in a ring' : 'tap SPACE when a ball lands in the ring', x, y + 36, { size: 20, stroke: C.ink, sw: 6 });
    return;
  }
  const pos = (t - bar) / beat;
  const b = Math.floor(pos);
  const word = ['3', '2', '1', isEcho() ? 'listen!' : brawl ? 'fight!' : 'go!'][b];
  if (!word) return;
  const fr = pos - b;
  label(g, word, x, y, { size: fr < 0.12 ? 104 : 80, fill: b === 3 ? C.gold : C.cream, stroke: C.ink, sw: 12, alpha: fr < 0.7 ? 1 : 0.5 });
}

function titleText() {
  label(g, 'ロー・ファイ　レブロン', TCX, 44, { size: 17, weight: 500, fill: C.pink, stroke: C.ink, sw: 5 });
  const lay = logoLayout();
  [['LoFi', C.cream, lay.x0], ['LeBron', C.gold, lay.x1]].forEach(([word, col, x], i) => {
    const y = 104 + (Math.floor(now * 1.6 + i) % 2 ? 2 : -2); // the two words trade places, one pixel-step at a time
    label(g, word, x + 4, y + 8, { size: 84, align: 'left', fill: C.ink, stroke: C.ink, sw: 16 }); // chunky drop shadow
    label(g, word, x, y, { size: 84, align: 'left', fill: col, stroke: C.ink, sw: 16 });
  });
  label(g, 'kawaii beats to hoop to ♪', TCX, 168, { size: 24, weight: 700, stroke: C.ink, sw: 6 });

  const tr = TRACKS[S.track];
  const rows = [
    ['TRACK', tr.name, `${tr.genre} · ${tr.feel} bpm`],
    ['MODE', GAMES[S.game].name, GAMES[S.game].blurb],
    ['VIBE', VIBES[S.vibe].name, withPet(VIBES[S.vibe].blurb[S.game])],
    ['MAP', S.map ? MAPS[S.map - 1].name : 'home court', S.map ? 'play this track here' : themeOf(tr.theme).name ?? 'wherever the track lives'],
  ];
  rows.forEach(([tag, name, blurb], i) => {
    const on = i === S.row;
    const y = (ROW.y + i * ROW.gap + ROW.h / 2) * 2 + 1;
    const x = ROW.x * 2;
    label(g, tag, x + 34, y, { align: 'left', size: 13, weight: 700, fill: on ? C.purple : C.lav });
    label(g, name, x + 96, y, { align: 'left', size: 21, weight: 700, fill: on ? C.ink : C.cream });
    label(g, blurb, x + ROW.w * 2 - 34, y, { align: 'right', size: 15, weight: 500, fill: on ? C.purpleDeep : C.lav });
  });

  const up = (Math.floor(now * 2.2) % 2) * 2;
  label(g, 'press SPACE to start', (START.x + START.w / 2) * 2, (START.y + START.h / 2) * 2 + 1 - up, { size: 24, weight: 700, fill: C.ink, maxW: (START.w - 14) * 2 });
  const dy = (DOOR.y + DOOR.h / 2) * 2 + 1;
  label(g, 'L', (DOOR.x + 13) * 2, dy, { size: 17, weight: 800, fill: C.ink });
  label(g, 'locker room', (DOOR.x + 25) * 2, dy, { size: 20, weight: 700, align: 'left', fill: C.ink, maxW: (DOOR.w - 31) * 2 });
  const best = store.get(bestKey(), null);
  label(g, best ? `your best here  ·  ${fmt(best.score)}  ·  rank ${best.letter}` : 'no runs on this setup yet', TCX, 432, { size: 15, weight: 500, fill: SOFT, stroke: C.ink, sw: 5 });
  label(g, withPet(GAMES[S.game].how), 480, 462, { size: 17, stroke: C.ink, sw: 5 });
  const off = Math.round(audio.offset * 1000);
  label(g, `↑ ↓ pick a row   ·   ← → change it   ·   [ ] audio offset ${off > 0 ? '+' : ''}${off} ms   ·   esc pause`, 480, 490, { size: 15, weight: 500, fill: SOFT, stroke: C.ink, sw: 5 });
  label(g, 'unofficial fan-made game · not affiliated with LeBron James, the NBA or any team', 480, 524, { size: 13, weight: 500, alpha: 0.75, stroke: C.ink, sw: 4 });
}

function resultText() {
  const r = S.result;
  label(g, `final buzzer ♪  ${S.tr.name}  ·  ${GAMES[S.game].name} / ${VIBES[S.vibe].name}`, 606, 84, { size: 18, weight: 700, fill: C.pink });

  const bob = Math.floor(now * 2) % 2 ? 2 : -2;
  label(g, r.grade.letter, 424, 208 + bob, { size: 150, fill: C.gold, stroke: C.ink, sw: 16 });
  label(g, r.grade.title, 424, 304, { size: 30, weight: 700, stroke: C.ink, sw: 7 });
  if (r.fullCombo) label(g, '✦ full combo ✦', 424, 340, { size: 18, weight: 700, fill: C.teal });

  const x0 = 566;
  const x1 = 876;
  label(g, 'score', x0, 128, { size: 17, align: 'left', fill: C.lav });
  label(g, fmt(S.score), x1, 146, { size: 46, align: 'right' });
  label(g, r.isBest ? 'new best!' : `best ${fmt(r.best)}`, x1, 186, { size: 16, align: 'right', fill: r.isBest ? C.gold : C.lav });

  ['perfect', 'great', 'ok', 'miss'].forEach((k, i) => {
    const y = 226 + i * 28;
    label(g, k, x0 + 24, y, { size: 19, align: 'left' });
    label(g, String(S.counts[k]), x1, y, { size: 19, weight: 700, align: 'right' });
  });
  const ms = Math.round(r.avgErr * 1000);
  const timing = Math.abs(ms) < 8 ? 'right on it' : `${Math.abs(ms)} ms ${ms > 0 ? 'late' : 'early'}`;
  const rows = [
    isEcho() ? ['clean phrases', `${S.cleans} / ${S.phrases.length}`] : ['max combo', String(S.maxCombo)],
    ['accuracy', `${(r.acc * 100).toFixed(1)}%`],
    ['timing', S.errN ? timing : '—'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 366 + i * 28;
    label(g, k, x0, y, { size: 18, align: 'left', fill: C.lav });
    label(g, v, x1, y, { size: 18, weight: 700, align: 'right' });
  });
  if (S.errN && Math.abs(ms) >= 35) {
    label(g, 'always early or late? nudge the audio offset with [ ] on the title screen', 606, 448, { size: 14, weight: 500, fill: C.lav });
  }
  if (Math.floor(now * 2.2) % 2 || now - S.resultAt < 0.9) label(g, 'SPACE  run it back   ·   ESC  title', 606, 470, { size: 17, weight: 700 });
}

function drawText(t, inGame) {
  if (inGame) {
    judgementText();
    if (isEcho()) echoText(t);
    hudText(t);
    countInText(t);
  }
  if (S.mode === 'title') titleText();
  else if (S.mode === 'locker') locker.drawText(g);
  else if (S.mode === 'results') resultText();
  else if (S.mode === 'pause') {
    label(g, 'timeout ♪', 480, 232, { size: 62, stroke: C.ink, sw: 12 });
    label(g, 'SPACE  back to the game   ·   ESC  quit to title', 480, 298, { size: 20, stroke: C.ink, sw: 6 });
  }
}

// ---- putting a frame together ------------------------------------------------

function draw() {
  const inGame = S.mode === 'play' || S.mode === 'pause';
  const tr = inGame ? S.tr : TRACKS[S.track];
  const t = S.songT ?? -1;
  const beat = inGame ? t / tr.beat : now / tr.beat;
  const frac = beat - Math.floor(beat);
  const pulse = Math.exp(-frac * 5);
  const fa = S.feverAmt;
  const fever = S.fever && inGame;

  // camera: whole-pixel jolts only, so the art never smears
  const shaking = cam.shake > 0.05;
  const jx = (shaking ? Math.round(Math.sin(now * 80) * 3 * cam.shake) : 0) + (now < cam.pUntil ? cam.px : 0);
  const jy = (shaking ? Math.round(Math.cos(now * 67) * 2 * cam.shake) : 0) - (cam.kick > 0.5 ? 1 : 0);

  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = false;
  if (jx || jy) {
    c.fillStyle = '#140e22';
    c.fillRect(0, 0, W, H);
  }
  c.drawImage(backdrop(mapFor(tr)), jx, jy);
  if (fa > 0.1) { // cross-fade to the neon night in a few steps
    c.globalAlpha = Math.min(1, Math.round(fa * 5) / 5);
    c.drawImage(backdrop('neon'), jx, jy);
    c.globalAlpha = 1;
  }
  c.translate(jx, jy);
  drawWorld(t, beat, frac, pulse, inGame, fever, fa);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  drawVignette(c);
  if (S.mode === 'locker') locker.drawShapes(c, g); // its panels sit over the vignette, flat and even

  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.imageSmoothingEnabled = false;
  g.drawImage(world, 0, 0, canvas.width, canvas.height);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  drawText(t, inGame);
}

// ---- loop, sizing, input ---------------------------------------------------

function frame(ms) {
  const t = ms / 1000;
  const real = clamp(t - now, 0, 0.25);
  now = t;
  if (S.mode === 'play') {
    audio.pump();
    updateClock(real);
    updateGame(real);
  } else if (S.mode === 'locker') {
    locker.update();
  }
  updateFx(Math.min(real, 0.05));
  draw();
  requestAnimationFrame(frame);
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const fit = Math.max(0.25, Math.min(window.innerWidth / 960, window.innerHeight / 540)); // css px per text unit
  canvas.style.width = `${Math.floor(960 * fit)}px`;
  canvas.style.height = `${Math.floor(540 * fit)}px`;
  // every art pixel becomes a whole number of screen pixels (rounded up; the browser shrinks the rest smoothly)
  const k = clamp(Math.ceil((960 * fit * dpr) / W - 0.01), 1, 8);
  canvas.width = W * k;
  canvas.height = H * k;
  scale = canvas.width / 960;
}

function onPress(ms) {
  if (S.mode === 'title') startRun();
  else if (S.mode === 'play') tryPress(ms);
  else if (S.mode === 'pause') resume();
  else if (S.mode === 'results' && now - S.resultAt > 0.9) startRun();
  else if (S.mode === 'locker') closeLocker();
}

function onRelease(ms) {
  if (S.mode === 'play') tryRelease(ms);
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'Enter') {
    e.preventDefault();
    if (e.repeat || spaceDown) return;
    spaceDown = true;
    onPress(e.timeStamp);
    return;
  }
  if (S.mode === 'locker') {
    if (locker.keydown(e)) e.preventDefault();
    return;
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (S.mode === 'play') pause();
    else if (S.mode === 'pause') e.code === 'Escape' ? toTitle() : resume();
    else if (S.mode === 'results') toTitle();
    return;
  }
  if (S.mode !== 'title') return;
  if (e.code === 'ArrowUp') S.row = (S.row + ROWS - 1) % ROWS;
  else if (e.code === 'ArrowDown') S.row = (S.row + 1) % ROWS;
  else if (e.code === 'ArrowLeft') cycle(S.row, -1);
  else if (e.code === 'ArrowRight') cycle(S.row, 1);
  else if (e.code === 'BracketLeft') nudgeOffset(-5);
  else if (e.code === 'BracketRight') nudgeOffset(5);
  else if ((e.code === 'KeyL' || e.code === 'Tab') && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) openLocker();
  else return;
  e.preventDefault();
});

window.addEventListener('keyup', (e) => {
  if (S.mode === 'locker') locker.keyup(e);
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  e.preventDefault();
  spaceDown = false;
  onRelease(e.timeStamp);
});

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const box = canvas.getBoundingClientRect();
  const x = ((e.clientX - box.left) / box.width) * W; // art pixels
  const y = ((e.clientY - box.top) / box.height) * H;
  if (S.mode === 'locker') {
    locker.pointerdown(x, y);
    return;
  }
  if (S.mode === 'title') {
    // tap a row to select it; its left half steps back, its right half steps forward
    for (let i = 0; i < ROWS; i++) {
      const ry = ROW.y + i * ROW.gap;
      if (x >= ROW.x && x <= ROW.x + ROW.w && y >= ry && y <= ry + ROW.h) {
        S.row = i;
        cycle(i, x < ROW.x + ROW.w / 2 ? -1 : 1);
        return;
      }
    }
    // the locker room: its door, or LeBron himself
    if (inBox(x, y, DOOR) || (Math.abs(x - BRON_X) <= 26 && y >= FLOOR - 118 && y <= FLOOR + 2)) return openLocker();
  }
  const b = ui.pauseBtn;
  if (S.mode === 'play' && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return pause();
  pointerHeld = true;
  onPress(e.timeStamp);
});

window.addEventListener('pointerup', (e) => {
  if (S.mode === 'locker') locker.pointerup();
  if (!pointerHeld) return;
  pointerHeld = false;
  onRelease(e.timeStamp);
});
window.addEventListener('pointercancel', () => {
  if (S.mode === 'locker') locker.pointerup();
  if (!pointerHeld) return;
  pointerHeld = false;
  onRelease(performance.now());
});
canvas.addEventListener('wheel', (e) => { // the locker room's list scrolls with a wheel or a trackpad
  if (S.mode !== 'locker') return;
  e.preventDefault();
  locker.wheel(e.deltaY);
}, { passive: false });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  locker.release();
});
window.addEventListener('blur', () => {
  spaceDown = false;
  locker.release();
});
window.addEventListener('resize', resize);

// ask for the web fonts up front so the canvas can use them as soon as they land
if (document.fonts?.load) {
  for (const f of ['700 20px "Nunito"', '800 20px "Nunito"', '900 20px "Nunito"']) document.fonts.load(f).catch(() => {});
}

// handy in the console, and what the tests drive
window.__lofi = {
  S, fx, bron, cam, audio, looks, TRACKS, VIBES, GAMES, startRun, finish, chalkToss, addGroove, cycle,
  openLocker, closeLocker, locker: locker.LK, lockerSelect: locker.selectCat, lockerStep: locker.stepOption,
};
resize();
requestAnimationFrame(frame);
