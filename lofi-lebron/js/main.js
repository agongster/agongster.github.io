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
  W, H, FLOOR, RIM, C, clamp, lerp, label, panel, backdrop,
  drawSky, drawLights, drawBand, drawRing, drawFloorRing, drawCrown, drawBall, drawMiniBall, drawRibbon, drawNote,
  drawRimBack, drawRimFront, drawBoombox, drawCat, drawPetals, drawVignette,
  drawDanceFloor, drawMirrorBall, drawEnemy, drawPow, drawBron,
} from './art.js';
import { TRACKS, buildChart, buildEcho } from './song.js';
import { Band } from './audio.js';

const TAU = Math.PI * 2;
const AUTO = new URLSearchParams(location.search).has('auto'); // ?auto = watch a perfect run

const GAMES = [
  { id: 'flow', name: 'flow', blurb: 'tap the melody as it rolls in', how: 'tap SPACE as each ball lands in the ring · hold it down for ribbons' },
  { id: 'echo', name: 'echo', blurb: 'listen, then dribble it back', how: 'the cat plays a rhythm · on your turn, dribble it back with SPACE' },
  { id: 'brawl', name: 'brawl', blurb: 'fight the bricks on the beat', how: 'tap SPACE as each brick steps into a floor ring · hold SPACE to lift the big ones' },
];

// blurb: [in flow, in echo, in brawl]
const VIBES = [
  { id: 'chill', name: 'chill', blurb: ['on the beat', 'the cat\'s marks stay lit', 'on the beat'], level: 1, win: [0.075, 0.125, 0.175] },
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
const STRIKES = ['punch', 'kick', 'upper'];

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
// title screen: three selector rows and a start button (art pixels)
const ROW = { x: 136, w: 248, y: 104, h: 20, gap: 23 };
const START = { x: 180, y: 181, w: 160, h: 24 };
const TCX = 520; // centre of the title column, in text units

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmt = (n) => Math.round(n).toLocaleString('en-US');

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
  mode: 'title', // title | play | pause | results
  row: 0, // which title row the arrow keys are on
  track: stored('track', TRACKS.length),
  game: stored('game', GAMES.length),
  vibe: stored('vibe', VIBES.length),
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
};
S.tr = TRACKS[S.track];

const fx = { parts: [], shots: [], kos: [], pops: [], rings: [], banner: null, slam: null, pow: null };
const cam = { kick: 0, shake: 0 };
const bron = { pose: 'idle', poseT0: 0, poseDur: 1, dir: 1, mood: 'calm', moodUntil: 0, nextBlink: 2, blinkUntil: 0 };
const ui = { pauseBtn: { x: 453, y: 243, w: 18, h: 18 } };
let spaceDown = false;
let pointerHeld = false;

const gameId = () => GAMES[S.game].id;
const isEcho = () => gameId() === 'echo';
const isBrawl = () => gameId() === 'brawl';
const bestKey = () => `best.${TRACKS[S.track].id}.${gameId()}.${VIBES[S.vibe].id}`;
const bronX = () => (isBrawl() && S.mode !== 'title' ? BRAWL_X : BRON_X);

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

function chalkToss() {
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1;
    spawn('chalk', bronX() + side * rand(28, 43), FLOOR - rand(88, 102), {
      vx: side * rand(-15, 45) + rand(-15, 15), vy: -rand(30, 125), g: 115, drag: 1.6,
      max: rand(0.7, 1.3), size: pick([1, 1, 2]), delay: 0.16 + rand(0, 0.1),
    });
  }
}

function confetti() {
  for (let i = 0; i < 46; i++) {
    spawn('confetti', rand(0, W), rand(-15, 20), { vx: rand(-20, 20), vy: rand(30, 100), g: 60, max: rand(1, 1.8), color: pick(NEON), delay: rand(0, 0.25) });
  }
}

/** Judgement words pop up next to the action; positions are in text units. */
function pop(text, color) {
  const at = isEcho() ? [DRIB_X * 2 + 34, FLOOR * 2 - 150] : isBrawl() ? [BRAWL_X * 2 + 150, FLOOR * 2 - 236] : [TARGET_X * 2 + 34, LANE_Y * 2 - 58];
  fx.pops.push({ text, color, t0: now, x: at[0], y: at[1] });
  if (fx.pops.length > 4) fx.pops.shift();
}

function setPose(pose, dur) {
  bron.pose = pose;
  bron.poseT0 = now;
  bron.poseDur = dur;
}

function setMood(mood, dur) {
  bron.mood = mood;
  bron.moodUntil = now + dur;
}

// ---- running a song --------------------------------------------------------

function startRun() {
  audio.init();
  audio.resume();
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
    holding: null, songT: null, silent: false, groove: 0, fever: false, result: null,
    dribbleAt: -9, ballBackAt: 0, catHopAt: -9, phaseKey: '', phaseAt: now,
  });
  fx.shots.length = 0;
  fx.kos.length = 0;
  fx.pops.length = 0;
  fx.rings.length = 0;
  fx.banner = null;
  fx.slam = null;
  fx.pow = null;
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
    bron.dir = n.side;
    const sx = BRAWL_X + n.side * (REACH - 8);
    if (n.hold) {
      n.state = 'holding'; // grabbed: he lifts it overhead until the hold ends
      S.holding = n;
    } else {
      n.state = 'hit';
      S.counts[q]++;
      fx.kos.push({ kind: n.kind, x: BRAWL_X + n.side * REACH, y: FLOOR, vx: n.side * rand(150, 230), vy: -rand(210, 280), t0: now, flip: n.side < 0 });
      if (bron.pose !== 'chalk') setPose(STRIKES[S.strike++ % 3], 0.26);
    }
    audio.sfxPunch(q);
    burst(sx, FLOOR - 22, q);
    fx.pow = { x: sx, y: FLOOR - 22, t0: now, big: q === 'perfect' };
    if (q === 'perfect') cam.kick = 1;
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
    if (!S.holding) setPose('chalk', 0.95);
    setMood('hype', 1.1);
    fx.banner = { text: `${S.combo} combo!`, t0: now, color: C.gold };
    audio.sfxCombo();
    chalkToss();
  }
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
  pop(isBrawl() ? 'bonk…' : JUDGE.miss.text, JUDGE.miss.color);
  audio.sfxMiss();
  if (isBrawl()) bron.dir = n.side;
  setPose('oops', 0.45);
  setMood('sad', 0.6);
}

function endHold(n, held) {
  S.holding = null;
  if (held) {
    n.state = 'hit';
    S.counts[n.q]++;
    S.score += Math.round(150 * (n.crown ? 2 : 1) * multiplier());
    if (isBrawl()) {
      // the king brick gets dunked; anything else is tossed back where it came from
      if (n.crown) sendShot(n.q === 'ok' ? 'great' : n.q, true, { slam: true, enemy: n.kind, x0: BRAWL_X, y0: FLOOR - 116 });
      else fx.kos.push({ kind: n.kind, x: BRAWL_X, y: FLOOR - 100, vx: n.side * rand(170, 230), vy: -rand(120, 180), t0: now, flip: n.side < 0 });
      audio.sfxWhoosh();
      burst(BRAWL_X, FLOOR - 120, 'perfect');
    } else {
      sendShot(n.q, n.crown, { slam: n.crown }); // crown notes go in as a slam
      burst(TARGET_X, LANE_Y, 'perfect');
      audio.sfxTap('great');
    }
    setMood('happy', 0.4);
    if (bron.pose !== 'chalk') setPose('point', 0.5);
  } else {
    n.state = 'dropped';
    n.deadAt = S.songT;
    S.counts.ok++;
    S.drops++;
    S.combo = 0;
    addGroove(-0.2);
    pop('dropped…', C.lav);
    audio.sfxMiss();
    setPose('oops', 0.45);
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
        // the cat plays this note of its call
        n.called = true;
        S.catHopAt = now;
        spawn('note', 18, 209, { vx: rand(-3, 12), vy: -rand(22, 32), max: 1.1, color: n.crown ? C.gold : C.pink });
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
      const at = isBrawl() ? [BRAWL_X + rand(-14, 14), FLOOR - 130] : [TARGET_X + rand(-13, 13), LANE_Y - rand(9, 15)];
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
  if (grade.letter === 'S' || grade.letter === 'A') {
    setPose('chalk', 1.1);
    chalkToss();
  }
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
  S.fever = false;
  S.groove = 0;
  S.combo = 0;
  fx.shots.length = 0;
  fx.kos.length = 0;
  fx.banner = null;
  bron.dir = 1;
}

/** Change the value on a title row: 0 = track, 1 = mode, 2 = vibe. */
function cycle(row, d) {
  if (row === 0) {
    S.track = (S.track + d + TRACKS.length) % TRACKS.length;
    S.tr = TRACKS[S.track];
    store.set('track', S.track);
  } else if (row === 1) {
    S.game = (S.game + d + GAMES.length) % GAMES.length;
    store.set('game', S.game);
  } else {
    S.vibe = (S.vibe + d + VIBES.length) % VIBES.length;
    store.set('vibe', S.vibe);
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
  fx.kos = fx.kos.filter((k) => now - k.t0 < 0.9);
  fx.pops = fx.pops.filter((p) => now - p.t0 < 0.7);
  fx.rings = fx.rings.filter((r) => now - r.t0 < 0.4);
  if (fx.banner && now - fx.banner.t0 > 1.3) fx.banner = null;
  if (fx.slam && now - fx.slam.t0 > 0.7) fx.slam = null;
  if (fx.pow && now - fx.pow.t0 > 0.12) fx.pow = null;

  // the boombox hums out a note now and then
  if (S.mode !== 'pause' && Math.random() < dt * 1.2) {
    spawn('note', rand(28, 52), 220, { vx: rand(-4, 7), vy: -rand(13, 24), max: 2, color: pick(NEON) });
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

/** Brawl: floor rings either side of LeBron, and everything marching toward them. */
function drawBrawl(t, pulse) {
  for (const side of [-1, 1]) drawFloorRing(c, BRAWL_X + side * REACH, FLOOR + 2, pulse > 0.5, S.fever);
  const step = Math.floor(now * 6) % 2;
  for (let i = S.notes.length - 1; i >= 0; i--) {
    const n = S.notes[i];
    if (n.state === 'hit' || n.state === 'holding') continue;
    const flip = n.side < 0;
    if (n.state === 'pending') {
      const x = BRAWL_X + n.side * (REACH + (n.t - t) * MARCH);
      if (x < -30 || x > W + 30) continue;
      if (n.hold) { // big ones trail a ribbon as long as you'll have to hold them
        const len = (n.end - n.t) * MARCH;
        if (n.side > 0) drawRibbon(c, x + 8, x + 8 + len, FLOOR - 14, n.crown);
        else drawRibbon(c, x - 8 - len, x - 8, FLOOR - 14, n.crown);
      }
      drawEnemy(c, x, FLOOR + hopOf(n, t, 5), n.kind, { frame: step, flip });
    } else if (n.state === 'missed') { // it barges straight past him
      const x = BRAWL_X + n.side * (REACH - (t - n.deadAt) * MARCH - (n.deadAt - n.t) * MARCH);
      if (x > -30 && x < W + 30) drawEnemy(c, x, FLOOR, n.kind, { frame: step, flip, alpha: 0.55 });
    } else if (n.state === 'dropped') { // it wriggles free and runs for it
      const d = t - n.deadAt;
      const x = BRAWL_X + n.side * (12 + d * MARCH * 1.6);
      if (x > -30 && x < W + 30) drawEnemy(c, x, Math.min(FLOOR, FLOOR - 100 + 500 * d * d), n.kind, { frame: step, flip: !flip, alpha: 0.6 });
    }
  }
}

function drawShots() {
  for (const s of fx.shots) {
    const at = shotPos(s);
    if (at.a <= 0) continue;
    if (s.enemy) drawEnemy(c, at.x, at.y + 12, s.enemy, { ko: true, alpha: at.a });
    else drawBall(c, at.x, at.y, { gold: s.gold, face: 'none', spin: Math.floor(at.el * 14), alpha: at.a });
  }
  for (const k of fx.kos) { // knocked clean out of the picture
    const d = now - k.t0;
    drawEnemy(c, k.x + k.vx * d, k.y + k.vy * d + 420 * d * d, k.kind, { ko: true, flip: k.flip, alpha: d < 0.6 ? 1 : 0.5 });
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
  for (let i = 0; i < 3; i++) {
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
}

function resultShapes() {
  c.fillStyle = 'rgba(26,16,46,.55)';
  c.fillRect(0, 0, W, H);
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
  const echo = isEcho();
  const brawl = isBrawl();
  const tr = TRACKS[S.track];
  drawSky(c, now, tr.theme, fa);
  if (fa > 0.01) {
    drawDanceFloor(c, beat, fa);
    drawMirrorBall(c, MIRROR.x, MIRROR.y, now, fa);
  }
  drawLights(c, beat, fever);

  // echo mode: a pool of light on whoever's turn it is
  const e = inGame && echo ? echoAt(t) : null;
  if (e) {
    c.fillStyle = e.resp ? 'rgba(247,201,90,.3)' : 'rgba(247,168,184,.38)';
    if (e.resp) c.fillRect(BRON_X - 35, FLOOR - 1, 100, 5);
    else c.fillRect(4, FLOOR + 4, 58, 4);
  }

  drawBoombox(c, pulse > 0.55 ? 1 : 0);
  const hop = clamp((now - S.catHopAt) / 0.22);
  drawCat(c, now, hop < 1 ? Math.max(hop, 0.01) : 0);

  if (inGame) {
    if (echo) drawEchoStrip(t);
    else if (brawl) drawBrawl(t, pulse);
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

  // LeBron
  let pose = bron.pose;
  let k = 0;
  if (pose !== 'idle') {
    k = (now - bron.poseT0) / bron.poseDur;
    if (k >= 1) {
      pose = bron.pose = 'idle';
      k = 0;
    }
  }
  const title = S.mode === 'title';
  const dribbling = echo && S.mode !== 'results';
  let dir = 1;
  if (brawl && inGame) {
    // face whoever is next, unless he's mid-swing
    const next = S.notes.find((n) => n.state === 'pending');
    if (pose === 'idle' && !S.holding && next) bron.dir = next.side;
    dir = bron.dir;
  }
  if (pose === 'idle') {
    if (S.holding && brawl) pose = 'lift';
    else if (dribbling) pose = 'dribble';
    else if (S.holding || (title && !brawl)) pose = 'hold';
    else if (title && brawl) { // shadow-boxing on the title screen
      pose = STRIKES[Math.floor(beat) % 3];
      k = frac;
    }
  }
  let mood = now < bron.moodUntil ? bron.mood : fever ? 'hype' : 'calm';
  if (S.mode === 'results') mood = 'SAB'.includes(S.result.grade.letter) ? 'happy' : S.result.grade.letter === 'D' ? 'sad' : 'calm';
  // on the title screen he dribbles on the beat to show the idea
  const drib = dribbling ? dribble(title ? frac * tr.beat : now - S.dribbleAt) : { drop: 0, push: 0 };
  if (dribbling && (title || now >= S.ballBackAt)) {
    drawBall(c, DRIB_X, Math.round(lerp(DRIB_Y, DRIB_FLOOR, drib.drop)), { face: drib.drop > 0.5 ? 'wow' : 'smile' });
  }
  const bx = bronX();
  drawBron(c, bx, FLOOR, { bounce: pulse, pose, k, mood, blink: now < bron.blinkUntil, push: drib.push, shades: fa > 0.5, dir });
  if (title && !echo && !brawl) drawBall(c, TARGET_X, LANE_Y + (Math.sin(now * 5) > 0 ? -1 : 0), {});
  if (S.holding && brawl) { // the one he's holding overhead, and how long is left
    const h = S.holding;
    drawEnemy(c, bx, FLOOR - 104 + (Math.sin(now * 20) > 0 ? -1 : 0), h.kind, { flip: h.side < 0 });
    const left = clamp((h.end - t) / (h.end - h.t));
    c.fillStyle = C.ink;
    c.fillRect(bx - 17, FLOOR - 152, 34, 5);
    c.fillStyle = h.crown ? C.gold : C.pink;
    c.fillRect(bx - 16, FLOOR - 151, Math.round(32 * left), 3);
  }

  const netAge = now - S.net.t0;
  drawRimBack(c);
  drawShots();
  drawRimFront(c, S.net.amp * Math.sin(netAge * 24) * Math.exp(-netAge * 5));

  drawParts();
  drawPetals(c, now);

  if (inGame) hudShapes(t);
  if (title) titleShapes();
  else if (S.mode === 'results') resultShapes();
  else if (S.mode === 'pause') {
    c.fillStyle = 'rgba(26,16,46,.62)';
    c.fillRect(0, 0, W, H);
  }
}

// ---- text (full resolution, 960x540 units) -----------------------------------

function logoLayout() {
  g.save();
  g.font = `700 84px "Pixelify Sans", "Fredoka", ui-rounded, system-ui, sans-serif`;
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
  label(g, `♪ ${S.tr.name}`, 26, 114, { size: 15, align: 'left', fill: C.lav, stroke: C.ink, sw: 5 });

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
    label(g, isEcho() ? 'the cat plays a rhythm, then you dribble it back' : brawl ? 'tap SPACE as each brick steps into a ring' : 'tap SPACE when a ball lands in the ring', x, y + 36, { size: 20, stroke: C.ink, sw: 6 });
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
    ['TRACK', tr.name, `${tr.genre} · ${tr.bpm} bpm`],
    ['MODE', GAMES[S.game].name, GAMES[S.game].blurb],
    ['VIBE', VIBES[S.vibe].name, VIBES[S.vibe].blurb[S.game]],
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
  label(g, 'press SPACE to start', (START.x + START.w / 2) * 2, (START.y + START.h / 2) * 2 + 1 - up, { size: 24, weight: 700, fill: C.ink });
  const best = store.get(bestKey(), null);
  label(g, best ? `your best here  ·  ${fmt(best.score)}  ·  rank ${best.letter}` : 'no runs on this setup yet', (START.x + START.w / 2) * 2, 432, { size: 15, weight: 500, fill: C.lav, stroke: C.ink, sw: 5 });
  label(g, GAMES[S.game].how, 480, 462, { size: 17, stroke: C.ink, sw: 5 });
  const off = Math.round(audio.offset * 1000);
  label(g, `↑ ↓ pick a row   ·   ← → change it   ·   [ ] audio offset ${off > 0 ? '+' : ''}${off} ms   ·   esc pause`, 480, 490, { size: 15, weight: 500, fill: C.lav, stroke: C.ink, sw: 5 });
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
  const jx = shaking ? Math.round(Math.sin(now * 80) * 3 * cam.shake) : 0;
  const jy = (shaking ? Math.round(Math.cos(now * 67) * 2 * cam.shake) : 0) - (cam.kick > 0.5 ? 1 : 0);

  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.imageSmoothingEnabled = false;
  if (jx || jy) {
    c.fillStyle = '#140e22';
    c.fillRect(0, 0, W, H);
  }
  c.drawImage(backdrop(tr.theme), jx, jy);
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
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (S.mode === 'play') pause();
    else if (S.mode === 'pause') e.code === 'Escape' ? toTitle() : resume();
    else if (S.mode === 'results') toTitle();
    return;
  }
  if (S.mode !== 'title') return;
  if (e.code === 'ArrowUp') S.row = (S.row + 2) % 3;
  else if (e.code === 'ArrowDown') S.row = (S.row + 1) % 3;
  else if (e.code === 'ArrowLeft') cycle(S.row, -1);
  else if (e.code === 'ArrowRight') cycle(S.row, 1);
  else if (e.code === 'BracketLeft') nudgeOffset(-5);
  else if (e.code === 'BracketRight') nudgeOffset(5);
  else return;
  e.preventDefault();
});

window.addEventListener('keyup', (e) => {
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
  if (S.mode === 'title') {
    // tap a row to select it; its left half steps back, its right half steps forward
    for (let i = 0; i < 3; i++) {
      const ry = ROW.y + i * ROW.gap;
      if (x >= ROW.x && x <= ROW.x + ROW.w && y >= ry && y <= ry + ROW.h) {
        S.row = i;
        cycle(i, x < ROW.x + ROW.w / 2 ? -1 : 1);
        return;
      }
    }
  }
  const b = ui.pauseBtn;
  if (S.mode === 'play' && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return pause();
  pointerHeld = true;
  onPress(e.timeStamp);
});

window.addEventListener('pointerup', (e) => {
  if (!pointerHeld) return;
  pointerHeld = false;
  onRelease(e.timeStamp);
});
window.addEventListener('pointercancel', () => {
  if (!pointerHeld) return;
  pointerHeld = false;
  onRelease(performance.now());
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('blur', () => {
  spaceDown = false;
});
window.addEventListener('resize', resize);

// ask for the web fonts up front so the canvas can use them as soon as they land
if (document.fonts?.load) {
  for (const f of ['700 20px "Pixelify Sans"', '500 20px "Fredoka"', '600 20px "Fredoka"', '700 20px "Fredoka"']) document.fonts.load(f).catch(() => {});
}

window.__lofi = { S, fx, bron, cam, audio, TRACKS, VIBES, GAMES, startRun, finish, chalkToss, addGroove, cycle }; // handy in the console
resize();
requestAnimationFrame(frame);
