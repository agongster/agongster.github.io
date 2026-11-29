// main.js — the game itself: clock, judging, scoring, screens and input.
// One button, two ways to play:
//   flow — the melody rolls toward a ring; tap SPACE as each ball lands, hold for ribbons
//   echo — the cat plays a bar, then you dribble the same rhythm back
// Play well and the groove meter fills; when it's full the rooftop flips into a disco.

import {
  W, H, PIX, C, FONT, PIXEL, FLOOR_Y, BRON_X, TARGET_X, LANE_Y, RIM, px,
  clamp, lerp, circle, rrect, prect, star4, label,
  DUSK, DISCO, makeBackdrop, drawSky, drawLights, drawLane, drawTarget, drawCrown, drawBall, drawRibbon,
  drawRimBack, drawRimFront, drawBoombox, drawCat, drawPetals, drawVignette, drawBron,
  drawDanceFloor, drawMirrorBall, drawNoteIcon,
} from './art.js';
import { BEAT, BAR, SWING, SONG_LEN, buildChart, buildEcho } from './song.js';
import { LofiAudio } from './audio.js';

const TAU = Math.PI * 2;
const SPEED = 390; // how fast notes slide toward the ring, units/s
const SHOT_DUR = BEAT; // a ball you send to the hoop swishes exactly one beat later
const AUTO = new URLSearchParams(location.search).has('auto'); // ?auto = watch a perfect run

const GAMES = [
  { id: 'flow', name: 'flow', blurb: 'tap the melody', how: 'tap SPACE as each ball lands in the ring · hold it down for ribbons' },
  { id: 'echo', name: 'echo', blurb: 'copy the cat', how: 'the cat plays a rhythm · on your turn, dribble it back with SPACE' },
];

// blurb: [in flow, in echo]
const VIBES = [
  { id: 'chill', name: 'chill', blurb: ['on the beat', 'marks stay lit'], level: 1, win: [0.075, 0.125, 0.175] },
  { id: 'cozy', name: 'cozy', blurb: ['a little swing', 'marks fade out'], level: 2, win: [0.062, 0.108, 0.155] },
  { id: 'king', name: 'king', blurb: ['the whole melody', 'ears only'], level: 3, win: [0.05, 0.092, 0.135] },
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

// echo mode: the bar is laid out along this strip, and LeBron dribbles here
const ECHO_X0 = 316;
const ECHO_X1 = 868;
const DRIB_X = BRON_X + 96;
const DRIB_Y = FLOOR_Y - 66;
const DRIB_FLOOR = FLOOR_Y - 20;
const MIRROR = { x: 236, y: 104, r: 30 };

// title screen layout, shared by the shapes pass and the text pass
const T = { cx: 560, jp: 60, logo: 124, tag: 190, modeY: 214, modeW: 200, modeH: 42, vibeY: 270, vibeW: 150, vibeH: 58, best: 346, startY: 364, startH: 50, how: 440, keys: 464, foot: 522 };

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

// ---- canvases --------------------------------------------------------------
// The world is drawn SS times bigger than the 480x270 art grid, then squeezed
// down keeping one sample per art pixel (no smoothing), which turns every curve
// into hard pixels. That small image is blown back up to the screen, and text
// is drawn over it at full resolution.

const canvas = document.getElementById('game');
const g = canvas.getContext('2d'); // the screen
const PW = W / PIX;
const PH = H / PIX;
const SS = 4;
const hi = document.createElement('canvas');
hi.width = PW * SS;
hi.height = PH * SS;
const c = hi.getContext('2d'); // the world, oversized
const low = document.createElement('canvas');
low.width = PW;
low.height = PH;
const lg = low.getContext('2d'); // the world at art resolution
const backdrops = { dusk: makeBackdrop(DUSK), disco: makeBackdrop(DISCO) };
let scale = 1;
let now = 0;

// ---- state -----------------------------------------------------------------

const audio = new LofiAudio();
audio.offset = clamp(Number(store.get('offset', 0)) || 0, -150, 300) / 1000;

const S = {
  mode: 'title', // title | play | pause | results
  game: clamp(Number(store.get('game', 0)) || 0, 0, GAMES.length - 1),
  vibe: clamp(Number(store.get('vibe', 1)) || 0, 0, VIBES.length - 1),
  notes: [], phrases: [],
  score: 0, shown: 0, combo: 0, maxCombo: 0, comboPop: 0,
  counts: { perfect: 0, great: 0, ok: 0, miss: 0 },
  drops: 0, cleans: 0, errSum: 0, errN: 0,
  holding: null,
  songT: null, clockAt: 0, silent: false,
  groove: 0, fever: false, feverAmt: 0,
  press: 0,
  dribbleAt: -9, ballBackAt: 0, catHopAt: -9, phaseKey: '', phaseAt: 0,
  net: { t0: -9, amp: 0 },
  result: null, resultAt: 0,
};

const fx = { parts: [], shots: [], pops: [], rings: [], banner: null, slam: null };
const cam = { kick: 0, shake: 0 };
const bron = { pose: 'idle', poseT0: 0, poseDur: 1, mood: 'calm', moodUntil: 0, nextBlink: 2, blinkUntil: 0 };
const ui = { modes: [], pills: [], pauseBtn: { x: W - 54, y: H - 54, w: 40, h: 40 } };
let spaceDown = false;
let pointerHeld = false;

const isEcho = () => GAMES[S.game].id === 'echo';
const bestKey = () => (isEcho() ? `best.echo.${VIBES[S.vibe].id}` : `best.${VIBES[S.vibe].id}`);

// ---- effects ---------------------------------------------------------------

function spawn(kind, x, y, o = {}) {
  fx.parts.push({
    kind, x, y,
    vx: o.vx ?? 0, vy: o.vy ?? 0, g: o.g ?? 0, drag: o.drag ?? 0,
    life: -(o.delay ?? 0), max: o.max ?? 0.8,
    size: o.size ?? 4, color: o.color ?? C.cream,
  });
}

function burst(x, y, q) {
  const n = q === 'perfect' ? 12 : q === 'great' ? 8 : 4;
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = rand(90, 260);
    spawn(i % 3 === 0 ? 'heart' : 'star', x, y, {
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 380, max: rand(0.4, 0.75), size: pick([2, 4, 4, 6]),
      color: q === 'perfect' ? (i % 2 ? C.gold : C.cream) : q === 'great' ? C.pink : C.teal,
    });
  }
  if (S.fever && q === 'perfect') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + rand(-0.2, 0.2);
      spawn('streak', x + Math.cos(a) * 30, y + Math.sin(a) * 30, { vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, max: 0.18, color: NEON[i % 4] });
    }
  }
  fx.rings.push({ x, y, t0: now, color: JUDGE[q].color });
}

function chalkToss() {
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1;
    spawn('chalk', BRON_X + side * rand(56, 86), FLOOR_Y - rand(176, 204), {
      vx: side * rand(-30, 90) + rand(-30, 30), vy: -rand(60, 250), g: 230, drag: 1.6,
      max: rand(0.7, 1.3), size: pick([2, 2, 4]), delay: 0.16 + rand(0, 0.1),
    });
  }
}

function confetti() {
  for (let i = 0; i < 46; i++) {
    spawn('confetti', rand(0, W), rand(-30, 40), { vx: rand(-40, 40), vy: rand(60, 200), g: 120, max: rand(1, 1.8), color: pick(NEON), delay: rand(0, 0.25) });
  }
}

function pop(text, color) {
  const [x, y] = isEcho() ? [DRIB_X + 34, FLOOR_Y - 150] : [TARGET_X + 34, LANE_Y - 58];
  fx.pops.push({ text, color, t0: now, x, y });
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
  const level = VIBES[S.vibe].level;
  const fresh = (n) => ({ ...n, state: 'pending', q: null, deadAt: 0, called: false });
  if (isEcho()) {
    const e = buildEcho(level);
    S.notes = e.notes.map(fresh);
    S.phrases = e.phrases.map((p) => ({ ...p, notes: S.notes.filter((n) => n.phrase === p.i), marks: [], extras: 0, done: false }));
  } else {
    S.notes = buildChart(level).map(fresh);
    S.phrases = [];
  }
  Object.assign(S, {
    mode: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, comboPop: 0,
    counts: { perfect: 0, great: 0, ok: 0, miss: 0 }, drops: 0, cleans: 0, errSum: 0, errN: 0,
    holding: null, songT: null, silent: false, groove: 0, fever: false, result: null,
    dribbleAt: -9, ballBackAt: 0, catHopAt: -9, phaseKey: '', phaseAt: now,
  });
  fx.shots.length = 0;
  fx.pops.length = 0;
  fx.rings.length = 0;
  fx.banner = null;
  fx.slam = null;
  setPose('idle', 1);
  bron.moodUntil = 0;
  audio.startSong(0, GAMES[S.game].id, level);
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

/** Which echo phrase the song is in, whether it's the player's bar, and how far through the bar. */
function echoAt(t) {
  const bar = Math.floor(t / BAR);
  const i = (bar - 2) >> 1;
  if (bar < 2 || i >= S.phrases.length) return null;
  return { p: S.phrases[i], resp: (bar - 2) % 2 === 1, frac: t / BAR - bar };
}

const multiplier = () => (1 + Math.min(S.combo, 40) / 40) * (S.fever ? 2 : 1);

/** The groove meter. Filling it starts disco fever; letting it fall below half ends it. */
function addGroove(d) {
  S.groove = clamp(S.groove + d);
  if (!S.fever && S.groove >= 1) {
    S.fever = true;
    audio.setFever(true);
    audio.sfxFeverOn();
    fx.banner = { text: 'disco fever!', t0: now, color: C.pink, crown: false };
    cam.kick = 1;
    confetti();
  } else if (S.fever && S.groove < 0.5) {
    S.fever = false;
    audio.setFever(false);
    audio.sfxFeverOff();
    fx.banner = { text: 'groove lost…', t0: now, color: C.lav, crown: false };
  }
}

function sendShot(q, gold, o = {}) {
  fx.shots.push({ t0: now, q, gold, landed: false, slam: false, x0: TARGET_X, y0: LANE_Y, ...o });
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
    burst(DRIB_X, DRIB_FLOOR + 14, q);
    const p = S.phrases[n.phrase];
    if (!p.done && !p.extras && p.notes.every((m) => m.state === 'hit')) cleanPhrase(p);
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
    setPose('chalk', 0.95);
    setMood('hype', 1.1);
    fx.banner = { text: `${S.combo} combo!`, t0: now, color: C.gold, crown: true };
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
  S.ballBackAt = now + SHOT_DUR;
  if (bron.pose !== 'chalk') setPose('point', 0.5);
  if (!fx.banner || now - fx.banner.t0 > 0.6) fx.banner = { text: slam ? 'buzzer beater!' : pick(['clean!', 'copy that!', 'nailed it!']), t0: now, color: C.teal, crown: false };
}

function miss(n) {
  n.state = 'missed';
  n.deadAt = S.songT;
  S.counts.miss++;
  S.combo = 0;
  addGroove(JUDGE.miss.groove);
  pop(JUDGE.miss.text, JUDGE.miss.color);
  audio.sfxMiss();
  setPose('oops', 0.45);
  setMood('sad', 0.6);
}

function endHold(n, held) {
  S.holding = null;
  if (held) {
    n.state = 'hit';
    S.counts[n.q]++;
    S.score += Math.round(150 * (n.crown ? 2 : 1) * multiplier());
    sendShot(n.q, n.crown, { slam: n.crown }); // crown notes go in as a slam
    burst(TARGET_X, LANE_Y, 'perfect');
    audio.sfxTap('great');
    setMood('happy', 0.4);
    if (n.crown && bron.pose !== 'chalk') setPose('point', 0.5);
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
    spawn('chalk', DRIB_X - 14, FLOOR_Y - 4, { vx: -50, vy: -30, max: 0.25, size: 2, color: C.cream });
    spawn('chalk', DRIB_X + 14, FLOOR_Y - 4, { vx: 50, vy: -30, max: 0.25, size: 2, color: C.cream });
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
  if (bron.pose !== 'chalk') setPose('tap', 0.18);
  const n = nearest(t, wo);
  if (n) hit(n, t - n.t);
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
        spawn('note', 36, 418, { vx: rand(-6, 24), vy: -rand(44, 64), max: 1.1, color: n.crown ? C.gold : C.pink });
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
      spawn('star', TARGET_X + rand(-26, 26), LANE_Y - rand(18, 30), {
        vx: rand(-40, 40), vy: rand(-130, -60), g: 160, max: 0.5, size: pick([2, 4]), color: h.crown ? C.gold : C.pink,
      });
    }
  }
  if (t > SONG_LEN + 1.2) finish();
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
  fx.banner = null;
}

function setVibe(i) {
  S.vibe = (i + VIBES.length) % VIBES.length;
  store.set('vibe', S.vibe);
}

function setGame(i) {
  S.game = (i + GAMES.length) % GAMES.length;
  store.set('game', S.game);
}

function nudgeOffset(ms) {
  const v = clamp(Math.round(audio.offset * 1000) + ms, -150, 300);
  audio.offset = v / 1000;
  store.set('offset', v);
}

// ---- per-frame fx ----------------------------------------------------------

/** Where a ball on its way to the hoop is right now. */
function shotPos(s) {
  const el = now - s.t0;
  const u = el / SHOT_DUR;
  const tx = s.q === 'ok' ? RIM.x - RIM.rx + 3 : RIM.x; // an "ok" catches the front of the rim
  const ty = RIM.y - 10;
  if (u < 1) return { x: lerp(s.x0, tx, u), y: lerp(s.y0, ty, u) - 4 * u * (1 - u) * (s.slam ? 190 : 150), a: 1, u, el };
  const d = el - SHOT_DUR;
  if (s.q === 'ok') return { x: tx - 120 * d, y: ty - 200 * d + 640 * d * d, a: d < 0.45 ? 1 : 0.5, u: 1, el };
  return { x: tx, y: ty + 150 * d + 520 * d * d, a: d < 0.26 ? 1 : d < 0.4 ? 0.5 : 0, u: 1, el };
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
    if (now - s.t0 < SHOT_DUR) {
      if (s.slam && Math.random() < dt * 60) {
        const at = shotPos(s);
        spawn('star', at.x + rand(-8, 8), at.y + rand(-8, 8), { vy: 40, max: 0.35, size: pick([2, 4, 6]), color: pick([C.gold, C.peach, C.rose]) });
      }
      continue;
    }
    s.landed = true;
    if (s.q === 'ok') {
      audio.sfxClank();
      continue;
    }
    S.net = { t0: now, amp: s.slam ? 14 : 7 };
    if (s.slam) {
      audio.sfxSlam();
      cam.shake = 1;
      fx.slam = { t0: now };
      fx.rings.push({ x: RIM.x, y: RIM.y + 10, t0: now, color: C.gold });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        spawn('streak', RIM.x + Math.cos(a) * 24, RIM.y + Math.sin(a) * 24, { vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, max: 0.2, color: NEON[i % 4] });
      }
    } else {
      audio.sfxSwish();
    }
    for (let i = 0; i < (s.slam ? 14 : 5); i++) {
      spawn('star', RIM.x + rand(-22, 22), RIM.y + rand(0, 30), {
        vx: rand(-90, 90), vy: rand(-140, -20), g: 300, max: 0.5, size: pick([2, 4]), color: s.gold ? C.gold : C.cream,
      });
    }
  }
  fx.shots = fx.shots.filter((s) => now - s.t0 < SHOT_DUR + 0.8);
  fx.pops = fx.pops.filter((p) => now - p.t0 < 0.7);
  fx.rings = fx.rings.filter((r) => now - r.t0 < 0.4);
  if (fx.banner && now - fx.banner.t0 > 1.3) fx.banner = null;
  if (fx.slam && now - fx.slam.t0 > 0.7) fx.slam = null;

  // the boombox hums out a note now and then
  if (S.mode !== 'pause' && Math.random() < dt * 1.2) {
    spawn('note', rand(56, 104), 440, { vx: rand(-8, 14), vy: -rand(26, 48), max: 2, color: pick(NEON) });
  }
  if (S.fever && S.mode === 'play' && Math.random() < dt * 14) {
    spawn('star', BRON_X + rand(-74, 74), FLOOR_Y - rand(20, 236), { vy: -34, max: 0.6, size: pick([2, 4]), color: pick(NEON) });
  }
  if (now > bron.nextBlink) {
    bron.blinkUntil = now + 0.12;
    bron.nextBlink = now + rand(2, 5);
  }
}

// ---- the world (pixel art) -------------------------------------------------

/** A dribble, d seconds after the tap: the ball slams to the floor fast and floats back to the hand. */
function dribble(d) {
  const D = 0.3;
  if (d < 0 || d >= D) return { drop: 0, push: 0 };
  const p = d / D;
  const drop = p < 0.26 ? (p / 0.26) ** 2 : 1 - ((p - 0.26) / 0.74) ** 0.8;
  return { drop: clamp(drop), push: clamp(1 - p / 0.45) };
}

function drawNotes(t) {
  const xOf = (time) => TARGET_X + (time - t) * SPEED;
  // back to front, so the next note to hit sits on top
  for (let i = S.notes.length - 1; i >= 0; i--) {
    const n = S.notes[i];
    if (n.state === 'hit') continue;
    const x = xOf(n.t);
    if (x > W + 60) continue;
    // each ball hops along and touches down exactly on its beat
    const bob = n.state === 'pending' ? -Math.abs(Math.sin((Math.PI * (n.t - t)) / BEAT)) * 8 : 0;

    if (n.hold) {
      const xe = xOf(n.end);
      if (xe < -60) continue;
      if (n.state === 'holding') {
        drawRibbon(c, TARGET_X, Math.max(TARGET_X, xe), LANE_Y, { gold: n.crown, flow: now * 90 });
        drawBall(c, TARGET_X, LANE_Y, 22, { gold: n.crown, crown: n.crown, face: 'wow', rot: Math.sin(now * 15) > 0 ? 0.16 : -0.16 });
      } else if (n.state === 'dropped') {
        const hx = TARGET_X - (t - n.deadAt) * SPEED;
        c.globalAlpha = 0.45;
        drawRibbon(c, hx, xe, LANE_Y, { gold: n.crown });
        drawBall(c, hx, LANE_Y, 22, { gold: n.crown, face: 'sad' });
        c.globalAlpha = 1;
      } else {
        const dead = n.state === 'missed';
        c.globalAlpha = dead ? 0.45 : 1;
        drawRibbon(c, x, xe, LANE_Y, { gold: n.crown });
        drawBall(c, x, LANE_Y + bob, 22, { gold: n.crown, crown: n.crown && !dead, face: dead ? 'sad' : 'smile' });
        c.globalAlpha = 1;
      }
    } else if (n.state === 'missed') {
      const d = t - n.deadAt;
      if (d < 0.6) drawBall(c, x, LANE_Y + 240 * d * d, 22, { face: 'sad', alpha: d < 0.4 ? 1 : 0.5 });
    } else if (x > -40) {
      if (S.fever) {
        // neon after-images while the disco is on
        drawBall(c, x + 28, LANE_Y + bob, 22, { gold: n.crown, face: 'none', alpha: 0.2 });
        drawBall(c, x + 14, LANE_Y + bob, 22, { gold: n.crown, face: 'none', alpha: 0.4 });
      }
      drawBall(c, x, LANE_Y + bob, 22, { gold: n.crown, crown: n.crown });
    }
  }
}

/** Echo mode's strip: one bar laid out left to right, the cat's notes on it, a playhead sweeping across. */
function drawEchoStrip(t) {
  const e = echoAt(t);
  const y = LANE_Y;
  const x0 = ECHO_X0;
  const bw = ECHO_X1 - ECHO_X0;
  c.save();
  rrect(c, x0 - 28, y - 31, bw + 56, 62, 31);
  c.fillStyle = 'rgba(34,22,58,.5)';
  c.fill();
  c.strokeStyle = S.fever ? 'rgba(120,240,230,.9)' : 'rgba(255,243,220,.34)';
  c.lineWidth = 3;
  c.stroke();
  for (let b = 0; b <= 4; b++) {
    const bx = px(x0 + (b / 4) * bw);
    c.fillStyle = b % 4 === 0 ? 'rgba(255,243,220,.42)' : 'rgba(255,243,220,.22)';
    c.fillRect(bx - 1, y - 20, 2, 40);
    if (b < 4) {
      c.fillStyle = 'rgba(255,243,220,.2)'; // where the swung off-beat falls
      c.fillRect(px(bx + (SWING / 4) * bw) - 2, y - 2, 4, 4);
    }
  }
  if (e) {
    const level = VIBES[S.vibe].level;
    const callStart = e.p.callBar * BAR;
    const respStart = e.p.respBar * BAR;
    for (const n of e.p.notes) {
      const x = px(x0 + ((n.callT - callStart) / BAR) * bw);
      if (n.state === 'hit') {
        star4(c, x, y, 17, 0);
        c.fillStyle = JUDGE[n.q].color;
        c.fill();
        c.strokeStyle = C.ink;
        c.lineWidth = 3;
        c.stroke();
        continue;
      }
      if (n.state === 'missed') {
        c.strokeStyle = C.lav;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x - 7, y - 7);
        c.lineTo(x + 7, y + 7);
        c.moveTo(x + 7, y - 7);
        c.lineTo(x - 7, y + 7);
        c.stroke();
        continue;
      }
      const age = t - n.callT;
      if (age < 0) continue;
      // how long the cat's marks stay readable depends on the vibe
      let a = 1;
      if (level === 2 && t > respStart) a = 1 - (t - respStart) / (BAR * 0.3);
      if (level === 3) a = 1 - age / 0.5;
      if (a <= 0) continue;
      c.globalAlpha = Math.ceil(clamp(a) * 3) / 3;
      circle(c, x, y, age < 0.1 ? 15 : 11);
      c.fillStyle = n.crown ? C.gold : C.pink;
      c.fill();
      c.strokeStyle = C.ink;
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = C.ink;
      c.fillRect(x - 2, y - 2, 4, 4);
      c.globalAlpha = 1;
    }
    c.fillStyle = C.lav; // stray dribbles
    for (const m of e.p.marks) c.fillRect(px(x0 + m.u * bw) - 2, y + 12, 4, 12);

    const hx = px(x0 + e.frac * bw);
    c.fillStyle = C.ink;
    c.fillRect(hx - 4, y - 38, 8, 76);
    c.fillStyle = e.resp ? C.gold : C.pink;
    c.fillRect(hx - 2, y - 36, 4, 72);
    if (e.resp) drawBall(c, hx, y - 50, 10, { face: 'none', rot: t * 5 });
    else drawNoteIcon(c, hx - 2, y - 52, C.pink);
  }
  c.restore();
}

function drawShots() {
  for (const s of fx.shots) {
    const at = shotPos(s);
    if (at.a <= 0) continue;
    drawBall(c, at.x, at.y, lerp(22, 17, clamp(at.u)), { gold: s.gold, face: 'none', rot: at.el * 8, alpha: at.a });
  }
}

function drawParts() {
  c.save();
  for (const p of fx.parts) {
    if (p.life < 0) continue;
    const u = p.life / p.max;
    const x = px(p.x);
    const y = px(p.y);
    c.globalAlpha = u > 0.72 ? 0.5 : 1; // pixel particles: solid, then half, then gone
    c.fillStyle = p.color;
    if (p.kind === 'star') {
      const s = u < 0.4 ? p.size : Math.max(0, p.size - 2); // a plus-shaped sparkle that shrinks
      c.fillRect(x - s, y, s * 2 + 2, 2);
      c.fillRect(x, y - s, 2, s * 2 + 2);
    } else if (p.kind === 'heart') {
      c.fillRect(x - 4, y - 4, 4, 2);
      c.fillRect(x + 2, y - 4, 4, 2);
      c.fillRect(x - 6, y - 2, 14, 4);
      c.fillRect(x - 4, y + 2, 10, 2);
      c.fillRect(x - 2, y + 4, 6, 2);
      c.fillRect(x, y + 6, 2, 2);
    } else if (p.kind === 'chalk') {
      c.fillStyle = '#fffaf0';
      c.fillRect(x, y, p.size, p.size);
    } else if (p.kind === 'note') {
      drawNoteIcon(c, x, y, p.color, u > 0.72 ? 0.5 : 1);
    } else if (p.kind === 'streak') {
      c.strokeStyle = p.color;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - p.vx * 0.07, p.y - p.vy * 0.07);
      c.stroke();
    } else if (p.kind === 'confetti') {
      if (Math.floor(p.life * 8 + p.x) % 2) c.fillRect(x, y, 6, 4);
      else c.fillRect(x + 2, y - 2, 4, 6);
    }
  }
  c.restore();
}

function drawRings() {
  for (const r of fx.rings) {
    const u = (now - r.t0) / 0.4;
    c.save();
    c.globalAlpha = u > 0.6 ? 0.5 : 1;
    circle(c, r.x, r.y, px(28 + 46 * u));
    c.strokeStyle = r.color;
    c.lineWidth = u > 0.5 ? 3 : 5;
    c.stroke();
    c.restore();
  }
  if (fx.slam && now - fx.slam.t0 < 0.14) {
    c.fillStyle = 'rgba(255,255,255,.85)'; // the backboard flashes white on a slam
    c.fillRect(836, 104, 22, 116);
  }
}

function hudShapes(t) {
  // progress
  const p = clamp(t / SONG_LEN);
  c.fillStyle = 'rgba(34,22,58,.6)';
  c.fillRect(250, 518, 460, 6);
  c.fillStyle = C.gold;
  c.fillRect(250, 518, px(460 * p), 6);
  drawBall(c, 250 + 460 * p, 520, 8, { face: 'none' });

  // groove meter: 18 little blocks
  const gx = 332;
  const gy = 176;
  c.fillStyle = C.ink;
  c.fillRect(gx - 4, gy - 4, 152, 16);
  const lit = Math.round(S.groove * 18);
  const flash = Math.floor(now * 8);
  for (let i = 0; i < 18; i++) {
    if (i >= lit) c.fillStyle = 'rgba(255,243,220,.14)';
    else if (S.fever) c.fillStyle = NEON[(i + flash) % 4];
    else c.fillStyle = i < 9 ? C.teal : i < 14 ? C.pink : C.gold;
    c.fillRect(gx + i * 8, gy, 6, 8);
  }

  // pause button (mostly for touch)
  const b = ui.pauseBtn;
  c.fillStyle = 'rgba(34,22,58,.7)';
  prect(c, b.x + 4, b.y + 4, 32, 32, 4);
  c.fill();
  c.fillStyle = C.cream;
  c.fillRect(b.x + 14, b.y + 12, 4, 16);
  c.fillRect(b.x + 22, b.y + 12, 4, 16);
}

function logoLayout() {
  g.save();
  g.font = `700 84px ${FONT}`;
  const wa = g.measureText('LoFi').width;
  const wb = g.measureText('LeBron').width;
  g.restore();
  const gap = 26;
  const x0 = T.cx - (wa + gap + wb) / 2;
  return { x0, x1: x0 + wa + gap };
}

function pill(x, y, w, h, on, fill) {
  c.lineJoin = 'miter';
  prect(c, x, y + 4, w, h, 6); // drop shadow
  c.fillStyle = 'rgba(20,12,36,.5)';
  c.fill();
  prect(c, x, y, w, h, 6);
  c.fillStyle = on ? fill : '#2c1d4a';
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = on ? C.ink : '#5a4680';
  c.stroke();
}

function titleShapes() {
  c.fillStyle = 'rgba(30,18,52,.3)';
  c.fillRect(0, 0, W, H);
  drawCrown(c, px(logoLayout().x0 + 14), px(T.logo - 56), 1, -0.32);
  GAMES.forEach((gm, i) => {
    const x = px(T.cx + (i - 0.5) * (T.modeW + 14) - T.modeW / 2);
    const on = i === S.game;
    ui.modes[i] = { x, y: T.modeY - 4, w: T.modeW, h: T.modeH + 8 };
    pill(x, T.modeY - (on ? 2 : 0), T.modeW, T.modeH, on, C.pink);
  });
  VIBES.forEach((v, i) => {
    const x = px(T.cx + (i - 1) * 164 - T.vibeW / 2);
    const on = i === S.vibe;
    ui.pills[i] = { x, y: T.vibeY - 4, w: T.vibeW, h: T.vibeH + 8 };
    pill(x, T.vibeY - (on ? 2 : 0), T.vibeW, T.vibeH, on, C.cream);
    if (v.id === 'king') drawCrown(c, x + T.vibeW - 26, T.vibeY + 18 - (on ? 2 : 0), 0.5, 0.25);
  });
  const up = Math.floor(now * 2.2) % 2 ? 2 : 0; // the start button bobs between two frames
  pill(T.cx - 160, T.startY - up, 320, T.startH, true, C.gold);
}

function resultShapes() {
  const r = S.result;
  c.fillStyle = 'rgba(26,16,46,.5)';
  c.fillRect(0, 0, W, H);
  c.lineJoin = 'miter';
  prect(c, 296, 62, 620, 432, 8);
  c.fillStyle = 'rgba(20,12,36,.5)';
  c.fill();
  prect(c, 296, 54, 620, 432, 8);
  c.fillStyle = '#2c1d4a';
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = C.ink;
  c.stroke();
  prect(c, 304, 62, 604, 416, 6);
  c.lineWidth = 2;
  c.strokeStyle = '#5a4680';
  c.stroke();
  if (r.grade.letter === 'S') drawCrown(c, 424, 120, 1.2, -0.1);
  ['perfect', 'great', 'ok', 'miss'].forEach((k, i) => {
    c.fillStyle = JUDGE[k].color;
    c.fillRect(566, 220 + i * 29, 12, 12);
  });
  c.fillStyle = '#5a4680';
  c.fillRect(566, 340, 310, 2);
}

function drawWorld(t, beat, frac, pulse, inGame, fever, fa) {
  const echo = isEcho();
  drawSky(c, now, fa);
  if (fa > 0.01) {
    drawDanceFloor(c, beat, fa);
    drawMirrorBall(c, MIRROR.x, MIRROR.y, MIRROR.r, now, fa);
  }
  drawLights(c, beat, fever);

  // echo mode: a pool of light on whoever's turn it is
  const e = inGame && echo ? echoAt(t) : null;
  if (e) {
    c.fillStyle = e.resp ? 'rgba(247,201,90,.28)' : 'rgba(247,168,184,.34)';
    if (e.resp) c.fillRect(BRON_X - 70, FLOOR_Y - 4, 200, 12);
    else c.fillRect(6, FLOOR_Y + 4, 116, 10);
  }

  drawBoombox(c, now, pulse);
  drawCat(c, now, clamp((now - S.catHopAt) / 0.22) < 1 ? clamp((now - S.catHopAt) / 0.22) : 0);

  if (inGame) {
    if (echo) {
      drawEchoStrip(t);
    } else {
      drawLane(c, t, SPEED, BEAT, fever);
      drawTarget(c, pulse, S.press, fever);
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
  const dribbling = echo && S.mode !== 'results';
  if (pose === 'idle') pose = dribbling ? 'dribble' : S.holding || S.mode === 'title' ? 'hold' : 'idle';
  let mood = now < bron.moodUntil ? bron.mood : fever ? 'hype' : 'calm';
  if (S.mode === 'results') mood = 'SAB'.includes(S.result.grade.letter) ? 'happy' : S.result.grade.letter === 'D' ? 'sad' : 'calm';
  // on the title screen he dribbles on the beat to show the idea
  const drib = dribbling ? dribble(S.mode === 'title' ? frac * BEAT : now - S.dribbleAt) : { drop: 0, push: 0 };
  if (dribbling && (S.mode === 'title' || now >= S.ballBackAt)) {
    drawBall(c, DRIB_X, lerp(DRIB_Y, DRIB_FLOOR, drib.drop), 20, { face: drib.drop > 0.5 ? 'wow' : 'smile' });
  }
  drawBron(c, BRON_X, FLOOR_Y, { t: now, bounce: pulse, pose, k, mood, blink: now < bron.blinkUntil, fever, push: drib.push, shades: fa > 0.5 });
  if (S.mode === 'title' && !echo) drawBall(c, TARGET_X, LANE_Y, 22, { rot: Math.sin(now * 5) > 0 ? 0.18 : -0.18 });

  const netAge = now - S.net.t0;
  drawRimBack(c);
  drawShots();
  drawRimFront(c, S.net.amp * Math.sin(netAge * 24) * Math.exp(-netAge * 5));

  drawParts();
  if (inGame) drawRings();
  drawPetals(c, now);

  if (inGame) hudShapes(t);
  if (S.mode === 'title') titleShapes();
  else if (S.mode === 'results') resultShapes();
  else if (S.mode === 'pause') {
    c.fillStyle = 'rgba(26,16,46,.6)';
    c.fillRect(0, 0, W, H);
  }
}

// ---- text (full resolution, pixel typeface) ----------------------------------

function judgementText() {
  for (const p of fx.pops) {
    const u = (now - p.t0) / 0.7;
    const rise = 1 - (1 - u) ** 3;
    label(g, p.text, p.x, p.y - 26 * rise, {
      size: u < 0.12 ? 34 : 26, fill: p.color, stroke: C.ink, sw: 7, alpha: u < 0.75 ? 1 : 0.5,
    });
  }
  if (fx.banner) {
    const u = (now - fx.banner.t0) / 1.3;
    label(g, fx.banner.text, 560, 250, { size: u < 0.08 ? 58 : 44, fill: fx.banner.color, stroke: C.ink, sw: 10, alpha: u < 0.8 ? 1 : 0.5 });
  }
  if (fx.slam) {
    const u = (now - fx.slam.t0) / 0.7;
    label(g, 'SLAM!', RIM.x - 70, RIM.y - 60, { size: u < 0.15 ? 60 : 46, fill: C.gold, stroke: C.ink, sw: 10, alpha: u < 0.75 ? 1 : 0.5 });
  }
}

function echoText(t) {
  const e = echoAt(t);
  if (!e) return;
  const fresh = now - S.phaseAt < 0.12; // a two-frame pop when the turn changes
  label(g, e.resp ? 'your turn!' : 'listen…', (ECHO_X0 + ECHO_X1) / 2, LANE_Y - 58, {
    size: fresh ? 34 : 26, fill: e.resp ? C.gold : C.pink, stroke: C.ink, sw: 7,
  });
  label(g, `${e.p.i + 1} / ${S.phrases.length}`, ECHO_X1 + 26, LANE_Y + 50, { align: 'right', size: 14, weight: 500, alpha: 0.85, stroke: C.ink, sw: 4 });
}

function hudText(t) {
  const sec = clamp(t, 0, SONG_LEN);
  const mmss = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  const blink = S.mode !== 'pause' || Math.floor(now * 2) % 2 === 0;
  if (blink) label(g, S.mode === 'pause' ? '❚❚ PAUSE' : '▶ PLAY', 26, 68, { font: PIXEL, weight: 400, size: 19, align: 'left', alpha: 0.9 });
  label(g, `${mmss(sec)} / ${mmss(SONG_LEN)}`, 26, 91, { font: PIXEL, weight: 400, size: 16, align: 'left', alpha: 0.75 });

  label(g, fmt(S.shown), 934, 64, { size: 36, align: 'right', stroke: C.ink, sw: 8 });
  const judged = S.counts.perfect + S.counts.great + S.counts.ok + S.counts.miss;
  const acc = judged
    ? (S.counts.perfect * JUDGE.perfect.w + S.counts.great * JUDGE.great.w + S.counts.ok * JUDGE.ok.w) / judged
    : 1;
  label(g, `${GAMES[S.game].name} · ${VIBES[S.vibe].name} · ${(acc * 100).toFixed(0)}%`, 934, 93, { size: 14, weight: 500, align: 'right', alpha: 0.9, stroke: C.ink, sw: 4 });

  // sits left of center, clear of the arc the shots fly along
  if (S.combo >= 3) {
    label(g, String(S.combo), 404, 116, { size: S.comboPop > 0.5 ? 76 : 64, fill: S.fever ? C.gold : C.cream, stroke: C.ink, sw: 10 });
    label(g, 'combo', 404, 158, { size: 15, fill: C.pink, stroke: C.ink, sw: 5 });
  }
  label(g, S.fever ? 'disco fever ×2' : 'groove', 404, 201, {
    size: 13, weight: S.fever ? 700 : 500, fill: S.fever ? NEON[Math.floor(now * 8) % 4] : C.lav, stroke: C.ink, sw: 4,
  });
}

function countInText(t) {
  if (t >= BAR * 2) return;
  const echo = isEcho();
  if (t < BAR) {
    if (t < 0.1 || t > BAR - 0.1) return;
    label(g, 'get comfy ♪', 600, 236, { size: 38, stroke: C.ink, sw: 9 });
    label(g, echo ? 'the cat plays a rhythm, then you dribble it back' : 'tap SPACE when a ball lands in the ring', 600, 284, { size: 17, weight: 500, stroke: C.ink, sw: 5 });
    return;
  }
  const pos = (t - BAR) / BEAT;
  const b = Math.floor(pos);
  const word = ['3', '2', '1', echo ? 'listen!' : 'go!'][b];
  if (!word) return;
  const fr = pos - b;
  label(g, word, 600, 250, { size: fr < 0.12 ? 104 : 80, fill: b === 3 ? C.gold : C.cream, stroke: C.ink, sw: 12, alpha: fr < 0.7 ? 1 : 0.5 });
}

function titleText() {
  const { cx } = T;
  label(g, 'ロー・ファイ　レブロン', cx, T.jp, { font: PIXEL, weight: 400, size: 18, fill: C.pink, stroke: C.ink, sw: 5 });

  const lay = logoLayout();
  [['LoFi', C.cream, lay.x0], ['LeBron', C.gold, lay.x1]].forEach(([word, col, x], i) => {
    const y = T.logo + (Math.floor(now * 1.6 + i) % 2 ? 2 : -2); // the two words trade places, one pixel-step at a time
    label(g, word, x + 4, y + 8, { size: 84, align: 'left', fill: C.ink, stroke: C.ink, sw: 16 }); // chunky drop shadow
    label(g, word, x, y, { size: 84, align: 'left', fill: col, stroke: C.ink, sw: 16 });
  });
  label(g, 'kawaii beats to hoop to ♪', cx, T.tag, { size: 23, stroke: C.ink, sw: 6 });

  GAMES.forEach((gm, i) => {
    const r = ui.modes[i];
    if (!r) return;
    const on = i === S.game;
    const y = T.modeY - (on ? 2 : 0) + T.modeH / 2 + 1;
    label(g, gm.name, r.x + 18, y, { align: 'left', size: 22, fill: on ? C.ink : C.cream });
    label(g, gm.blurb, r.x + r.w - 16, y + 1, { align: 'right', size: 12.5, weight: 500, fill: on ? C.purpleDeep : C.lav });
  });
  VIBES.forEach((v, i) => {
    const r = ui.pills[i];
    if (!r) return;
    const on = i === S.vibe;
    const y = T.vibeY - (on ? 2 : 0);
    label(g, v.name, r.x + r.w / 2, y + 23, { size: 24, fill: on ? C.ink : C.cream });
    label(g, v.blurb[S.game], r.x + r.w / 2, y + 44, { size: 12.5, weight: 500, fill: on ? C.purple : C.lav });
  });

  const best = store.get(bestKey(), null);
  label(g, best ? `best ${GAMES[S.game].name} / ${VIBES[S.vibe].name}  ·  ${fmt(best.score)}  ·  rank ${best.letter}` : `no ${GAMES[S.game].name} runs on this vibe yet`, cx, T.best, {
    size: 14, weight: 500, fill: C.lav, stroke: C.ink, sw: 4,
  });
  const up = Math.floor(now * 2.2) % 2 ? 2 : 0;
  label(g, 'press SPACE to start', cx, T.startY - up + T.startH / 2 + 1, { size: 25, fill: C.ink });

  label(g, GAMES[S.game].how, cx, T.how, { size: 15, weight: 500, stroke: C.ink, sw: 4 });
  const off = Math.round(audio.offset * 1000);
  label(g, `↑ ↓ mode   ·   ← → vibe   ·   [ ] audio offset ${off > 0 ? '+' : ''}${off} ms   ·   esc pause`, cx, T.keys, {
    size: 13, weight: 500, fill: C.lav, stroke: C.ink, sw: 4,
  });
  label(g, 'unofficial fan-made game · not affiliated with LeBron James, the NBA or any team', cx, T.foot, { size: 11, weight: 500, alpha: 0.65 });
}

function resultText() {
  const r = S.result;
  label(g, `final buzzer ♪  ${GAMES[S.game].name} / ${VIBES[S.vibe].name}`, 606, 90, { size: 19, fill: C.pink });

  const bob = Math.floor(now * 2) % 2 ? 2 : -2;
  label(g, r.grade.letter, 424, 208 + bob, { size: 150, fill: C.gold, stroke: C.ink, sw: 16 });
  label(g, r.grade.title, 424, 304, { size: 28, stroke: C.ink, sw: 7 });
  if (r.fullCombo) label(g, '✦ full combo ✦', 424, 338, { size: 16, fill: C.teal });

  const x0 = 566;
  const x1 = 876;
  label(g, 'score', x0, 134, { size: 15, weight: 500, align: 'left', fill: C.lav });
  label(g, fmt(S.score), x1, 150, { size: 46, align: 'right' });
  label(g, r.isBest ? 'new best!' : `best ${fmt(r.best)}`, x1, 186, { size: 14, weight: 500, align: 'right', fill: r.isBest ? C.gold : C.lav });

  ['perfect', 'great', 'ok', 'miss'].forEach((k, i) => {
    const y = 226 + i * 29;
    label(g, k, x0 + 24, y, { size: 18, weight: 500, align: 'left' });
    label(g, String(S.counts[k]), x1, y, { size: 18, align: 'right' });
  });
  const ms = Math.round(r.avgErr * 1000);
  const timing = Math.abs(ms) < 8 ? 'right on it' : `${Math.abs(ms)} ms ${ms > 0 ? 'late' : 'early'}`;
  const rows = [
    isEcho() ? ['clean phrases', `${S.cleans} / ${S.phrases.length}`] : ['max combo', String(S.maxCombo)],
    ['accuracy', `${(r.acc * 100).toFixed(1)}%`],
    ['timing', S.errN ? timing : '—'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 364 + i * 28;
    label(g, k, x0, y, { size: 17, weight: 500, align: 'left', fill: C.lav });
    label(g, v, x1, y, { size: 17, align: 'right' });
  });
  if (S.errN && Math.abs(ms) >= 35) {
    label(g, 'always early or late? nudge the audio offset on the title screen', 606, 446, { size: 12, weight: 500, fill: C.lav });
  }
  if (Math.floor(now * 2.2) % 2 || now - S.resultAt < 0.9) label(g, 'SPACE  run it back   ·   ESC  title', 606, 466, { size: 15 });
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
    label(g, 'timeout ♪', W / 2, 232, { size: 62, stroke: C.ink, sw: 12 });
    label(g, 'SPACE  back to the game   ·   ESC  quit to title', W / 2, 296, { size: 17, weight: 500, stroke: C.ink, sw: 5 });
  }
}

// ---- putting a frame together ------------------------------------------------

function draw() {
  const inGame = S.mode === 'play' || S.mode === 'pause';
  const t = S.songT ?? -1;
  const beat = inGame ? t / BEAT : now / BEAT;
  const frac = beat - Math.floor(beat);
  const pulse = Math.exp(-frac * 5);
  const fa = S.feverAmt;
  const fever = S.fever && inGame;

  // camera: whole-pixel jolts only, so the art never smears
  const shaking = cam.shake > 0.05;
  const jx = shaking ? px(Math.sin(now * 80) * 6 * cam.shake) : 0;
  const jy = (shaking ? px(Math.cos(now * 67) * 4 * cam.shake) : 0) - (cam.kick > 0.5 ? PIX : 0);

  // 1. the world, oversized
  const k = SS / PIX;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.clearRect(0, 0, hi.width, hi.height);
  c.setTransform(k, 0, 0, k, jx * k, jy * k);
  drawWorld(t, beat, frac, pulse, inGame, fever, fa);

  // 2. down to art resolution: backdrop (dusk, cross-faded to disco night), then one sample per pixel of the world
  lg.setTransform(1, 0, 0, 1, 0, 0);
  lg.globalAlpha = 1;
  lg.imageSmoothingEnabled = false;
  if (jx || jy) {
    lg.fillStyle = '#140e22';
    lg.fillRect(0, 0, PW, PH);
  }
  lg.drawImage(backdrops.dusk, jx / PIX, jy / PIX);
  if (fa > 0.1) {
    lg.globalAlpha = Math.min(1, Math.round(fa * 5) / 5);
    lg.drawImage(backdrops.disco, jx / PIX, jy / PIX);
    lg.globalAlpha = 1;
  }
  lg.drawImage(hi, 0, 0, PW, PH);
  lg.setTransform(1 / PIX, 0, 0, 1 / PIX, 0, 0);
  drawVignette(lg);

  // 3. up to the screen, then text
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.imageSmoothingEnabled = false;
  g.drawImage(low, 0, 0, canvas.width, canvas.height);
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
  const fit = Math.max(0.25, Math.min(window.innerWidth / W, window.innerHeight / H)); // css px per unit
  canvas.style.width = `${Math.floor(W * fit)}px`;
  canvas.style.height = `${Math.floor(H * fit)}px`;
  // every art pixel becomes a whole number of screen pixels (rounded up; the browser shrinks the rest smoothly)
  const k = clamp(Math.ceil((W * fit * dpr) / PW - 0.01), 1, 8);
  canvas.width = PW * k;
  canvas.height = PH * k;
  scale = canvas.width / W;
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
  if (e.code === 'ArrowLeft') setVibe(S.vibe - 1);
  else if (e.code === 'ArrowRight') setVibe(S.vibe + 1);
  else if (e.code === 'ArrowUp') setGame(S.game - 1);
  else if (e.code === 'ArrowDown') setGame(S.game + 1);
  else if (e.code === 'BracketLeft') nudgeOffset(-5);
  else if (e.code === 'BracketRight') nudgeOffset(5);
  else if (/^Digit[1-3]$/.test(e.code)) setVibe(Number(e.code.slice(5)) - 1);
  else return;
  e.preventDefault();
});

window.addEventListener('keyup', (e) => {
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  e.preventDefault();
  spaceDown = false;
  onRelease(e.timeStamp);
});

const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const box = canvas.getBoundingClientRect();
  const p = { x: ((e.clientX - box.left) / box.width) * W, y: ((e.clientY - box.top) / box.height) * H };
  if (S.mode === 'title') {
    const m = ui.modes.findIndex((r) => inside(p, r));
    if (m >= 0) return setGame(m);
    const i = ui.pills.findIndex((r) => inside(p, r));
    if (i >= 0) return setVibe(i);
  }
  if (S.mode === 'play' && inside(p, ui.pauseBtn)) return pause();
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
  document.fonts.load(`700 20px "Pixelify Sans"`).catch(() => {});
  document.fonts.load(`500 20px "Pixelify Sans"`).catch(() => {});
  document.fonts.load(`400 18px "DotGothic16"`, 'ロー・ファイ　レブロン▶❚ PLAYUSE0123456789:/').catch(() => {});
}

window.__lofi = { S, fx, bron, cam, audio, VIBES, GAMES, startRun, finish, chalkToss, addGroove, setGame, setVibe }; // handy in the console
resize();
requestAnimationFrame(frame);
