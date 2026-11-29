// main.js — the game itself: clock, judging, scoring, screens and input.
// One button. SPACE (or a tap) on the beat; hold it down for ribbons.

import {
  W, H, C, PIXEL, FLOOR_Y, BRON_X, TARGET_X, LANE_Y, RIM,
  clamp, lerp, circle, rrect, star4, heart, label,
  paintBackdrop, drawSky, drawLights, drawLane, drawTarget, drawCrown, drawBall, drawRibbon,
  drawRimBack, drawRimFront, drawBoombox, drawCat, drawPetals, drawFilm, drawBron, FONT,
} from './art.js';
import { BEAT, BAR, SONG_LEN, buildChart } from './song.js';
import { LofiAudio } from './audio.js';

const TAU = Math.PI * 2;
const SPEED = 390; // how fast notes slide toward the ring, px/s
const SHOT_DUR = BEAT; // a tapped ball swishes exactly one beat later
const AUTO = new URLSearchParams(location.search).has('auto'); // ?auto = watch a perfect run

const VIBES = [
  { id: 'chill', name: 'chill', blurb: 'on the beat', level: 1, win: [0.075, 0.125, 0.175] },
  { id: 'cozy', name: 'cozy', blurb: 'a little swing', level: 2, win: [0.062, 0.108, 0.155] },
  { id: 'king', name: 'king', blurb: 'the whole melody', level: 3, win: [0.05, 0.092, 0.135] },
];

const GRADES = [
  { min: 0.95, letter: 'S', title: 'G.O.A.T.' },
  { min: 0.88, letter: 'A', title: 'MVP' },
  { min: 0.76, letter: 'B', title: 'All-Star' },
  { min: 0.6, letter: 'C', title: 'Starter' },
  { min: -1, letter: 'D', title: 'Rookie' },
];

const JUDGE = {
  perfect: { text: 'perfect!', color: C.gold, pts: 300, w: 1 },
  great: { text: 'great', color: C.pink, pts: 200, w: 0.7 },
  ok: { text: 'ok', color: C.teal, pts: 100, w: 0.4 },
  miss: { text: 'miss…', color: C.lav, pts: 0, w: 0 },
};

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

// ---- state -----------------------------------------------------------------

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const backdrop = document.createElement('canvas');
let scale = 1;
let now = 0;

const audio = new LofiAudio();
audio.offset = clamp(Number(store.get('offset', 0)) || 0, -150, 300) / 1000;

const S = {
  mode: 'title', // title | play | pause | results
  vibe: clamp(Number(store.get('vibe', 1)) || 0, 0, VIBES.length - 1),
  notes: [],
  score: 0, shown: 0, combo: 0, maxCombo: 0, comboPop: 0,
  counts: { perfect: 0, great: 0, ok: 0, miss: 0 },
  drops: 0, errSum: 0, errN: 0,
  holding: null,
  songT: null, clockAt: 0, silent: false,
  press: 0, fever: false,
  net: { t0: -9, amp: 0 },
  result: null, resultAt: 0,
};

const fx = { parts: [], shots: [], pops: [], rings: [], banner: null };
const bron = { pose: 'idle', poseT0: 0, poseDur: 1, mood: 'calm', moodUntil: 0, nextBlink: 2, blinkUntil: 0 };
const ui = { pills: [], pauseBtn: { x: W - 54, y: H - 54, w: 40, h: 40 } };
let spaceDown = false;
let pointerHeld = false;

// ---- effects ---------------------------------------------------------------

function spawn(kind, x, y, o = {}) {
  fx.parts.push({
    kind, x, y,
    vx: o.vx ?? 0, vy: o.vy ?? 0, g: o.g ?? 0, drag: o.drag ?? 0,
    life: -(o.delay ?? 0), max: o.max ?? 0.8,
    size: o.size ?? 6, color: o.color ?? C.cream,
    rot: o.rot ?? rand(0, TAU), vr: o.vr ?? 0, text: o.text,
  });
}

function burst(x, y, q) {
  const n = q === 'perfect' ? 12 : q === 'great' ? 8 : 4;
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU);
    const sp = rand(90, 260);
    spawn(i % 3 === 0 ? 'heart' : 'star', x, y, {
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 380,
      max: rand(0.45, 0.8), size: rand(4, 9), vr: rand(-4, 4),
      color: q === 'perfect' ? (i % 2 ? C.gold : C.cream) : q === 'great' ? C.pink : C.teal,
    });
  }
  fx.rings.push({ x, y, t0: now, color: JUDGE[q].color });
}

function chalkToss() {
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1;
    spawn('chalk', BRON_X + side * rand(56, 86), FLOOR_Y - rand(176, 204), {
      vx: side * rand(-30, 90) + rand(-30, 30), vy: -rand(60, 250), g: 230, drag: 1.6,
      max: rand(0.7, 1.3), size: rand(1.6, 5), delay: 0.16 + rand(0, 0.1),
    });
  }
}

function pop(text, color) {
  fx.pops.push({ text, color, t0: now });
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
  S.notes = buildChart(VIBES[S.vibe].level).map((n) => ({ ...n, state: 'pending', q: null, deadAt: 0 }));
  Object.assign(S, {
    mode: 'play', score: 0, shown: 0, combo: 0, maxCombo: 0, comboPop: 0,
    counts: { perfect: 0, great: 0, ok: 0, miss: 0 }, drops: 0, errSum: 0, errN: 0,
    holding: null, songT: null, silent: false, fever: false, result: null,
  });
  fx.shots.length = 0;
  fx.pops.length = 0;
  fx.rings.length = 0;
  fx.banner = null;
  setPose('idle', 1);
  bron.moodUntil = 0;
  audio.startSong(0);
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

const multiplier = () => 1 + Math.min(S.combo, 40) / 40;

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
  if (n.hold) {
    n.state = 'holding';
    S.holding = n;
  } else {
    n.state = 'hit';
    S.counts[q]++;
    fx.shots.push({ t0: now, q, gold: n.crown, landed: false });
  }
  pop(JUDGE[q].text, JUDGE[q].color);
  burst(TARGET_X, LANE_Y, q);
  audio.sfxTap(q);
  setMood('happy', 0.35);
  if (S.combo === 10 || S.combo % 25 === 0) {
    setPose('chalk', 0.95);
    setMood('hype', 1.1);
    fx.banner = { text: `${S.combo} combo!`, t0: now };
    audio.sfxCombo();
    chalkToss();
  }
}

function miss(n) {
  n.state = 'missed';
  n.deadAt = S.songT;
  S.counts.miss++;
  S.combo = 0;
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
    fx.shots.push({ t0: now, q: n.q, gold: n.crown, landed: false });
    burst(TARGET_X, LANE_Y, 'perfect');
    audio.sfxTap('great');
    setMood('happy', 0.4);
  } else {
    n.state = 'dropped';
    n.deadAt = S.songT;
    S.counts.ok++;
    S.drops++;
    S.combo = 0;
    pop('dropped…', C.lav);
    audio.sfxMiss();
    setPose('oops', 0.45);
    setMood('sad', 0.6);
  }
}

function tryPress(ms) {
  S.press = 1;
  if (S.holding) return;
  if (bron.pose !== 'chalk') setPose('tap', 0.18);
  const t = clockAt(ms);
  const wo = VIBES[S.vibe].win[2];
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
  if (best) hit(best, t - best.t);
  else audio.sfxTap('empty');
}

function tryRelease(ms) {
  const n = S.holding;
  if (n) endHold(n, clockAt(ms) >= n.end - 0.16);
}

function updateGame(dt) {
  const t = S.songT;
  const wo = VIBES[S.vibe].win[2];
  for (const n of S.notes) {
    if (n.t - wo > t) break;
    if (n.state !== 'pending') continue;
    if (AUTO && t >= n.t) hit(n, 0);
    else if (t > n.t + wo) miss(n);
  }
  const h = S.holding;
  if (h) {
    if (t >= h.end) endHold(h, true);
    else if (Math.random() < dt * 9) {
      spawn('star', TARGET_X + rand(-26, 26), LANE_Y - rand(18, 30), {
        vx: rand(-40, 40), vy: rand(-130, -60), g: 160, max: 0.5, size: rand(2.5, 5), color: h.crown ? C.gold : C.pink,
      });
    }
  }
  S.fever = S.combo >= 30;
  if (t > SONG_LEN + 1.2) finish();
}

function finish() {
  const c = S.counts;
  const total = Math.max(1, S.notes.length);
  const acc = (c.perfect * JUDGE.perfect.w + c.great * JUDGE.great.w + c.ok * JUDGE.ok.w) / total;
  const grade = GRADES.find((gr) => acc >= gr.min);
  const key = `best.${VIBES[S.vibe].id}`;
  const prev = store.get(key, null);
  const isBest = !AUTO && S.score > 0 && (!prev || S.score > prev.score);
  if (isBest) store.set(key, { score: S.score, letter: grade.letter });
  S.result = {
    acc, grade, isBest,
    best: isBest ? S.score : prev?.score ?? 0,
    fullCombo: c.miss === 0 && S.drops === 0,
    avgErr: S.errN ? S.errSum / S.errN : 0,
  };
  S.mode = 'results';
  S.resultAt = now;
  S.holding = null;
  S.fever = false;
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
  audio.stopSong();
  audio.resume();
  S.mode = 'title';
  S.holding = null;
  S.fever = false;
  S.combo = 0;
  fx.shots.length = 0;
  fx.banner = null;
}

function setVibe(i) {
  S.vibe = (i + VIBES.length) % VIBES.length;
  store.set('vibe', S.vibe);
}

function nudgeOffset(ms) {
  const v = clamp(Math.round(audio.offset * 1000) + ms, -150, 300);
  audio.offset = v / 1000;
  store.set('offset', v);
}

// ---- per-frame fx ----------------------------------------------------------

function updateFx(dt) {
  S.press = Math.max(0, S.press - dt * 6);
  S.comboPop = Math.max(0, S.comboPop - dt * 5);
  S.shown += (S.score - S.shown) * Math.min(1, dt * 12);
  if (Math.abs(S.score - S.shown) < 1) S.shown = S.score;

  for (const p of fx.parts) {
    p.life += dt;
    if (p.life < 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.g * dt;
    p.vx *= 1 - Math.min(1, p.drag * dt);
    p.rot += p.vr * dt;
  }
  fx.parts = fx.parts.filter((p) => p.life < p.max);

  for (const s of fx.shots) {
    if (s.landed || now - s.t0 < SHOT_DUR) continue;
    s.landed = true;
    if (s.q === 'ok') {
      audio.sfxClank();
    } else {
      S.net = { t0: now, amp: 7 };
      audio.sfxSwish();
      for (let i = 0; i < 5; i++) {
        spawn('star', RIM.x + rand(-22, 22), RIM.y + rand(0, 30), {
          vx: rand(-70, 70), vy: rand(-120, -20), g: 300, max: 0.5, size: rand(3, 6), color: s.gold ? C.gold : C.cream,
        });
      }
    }
  }
  fx.shots = fx.shots.filter((s) => now - s.t0 < SHOT_DUR + 0.8);
  fx.pops = fx.pops.filter((p) => now - p.t0 < 0.7);
  fx.rings = fx.rings.filter((r) => now - r.t0 < 0.4);
  if (fx.banner && now - fx.banner.t0 > 1.3) fx.banner = null;

  // the boombox hums out a note now and then
  if (S.mode !== 'pause' && Math.random() < dt * 1.3) {
    spawn('note', rand(50, 100), 444, {
      vx: rand(-8, 14), vy: -rand(26, 48), max: 2.3, size: rand(16, 22), rot: rand(0, TAU),
      color: pick([C.cream, C.pink, C.gold, C.teal]), text: Math.random() < 0.5 ? '♪' : '♫',
    });
  }
  if (S.fever && S.mode === 'play' && Math.random() < dt * 14) {
    spawn('star', BRON_X + rand(-74, 74), FLOOR_Y - rand(20, 236), { vy: -34, max: 0.7, size: rand(3, 6.5), color: C.gold });
  }
  if (now > bron.nextBlink) {
    bron.blinkUntil = now + 0.12;
    bron.nextBlink = now + rand(2, 5);
  }
}

// ---- drawing ---------------------------------------------------------------

function drawNotes(t) {
  const xOf = (time) => TARGET_X + (time - t) * SPEED;
  // back to front, so the next note to hit sits on top
  for (let i = S.notes.length - 1; i >= 0; i--) {
    const n = S.notes[i];
    if (n.state === 'hit') continue;
    const x = xOf(n.t);
    if (x > W + 60) continue;
    const bob = n.state === 'pending' ? -Math.abs(Math.sin((Math.PI * (n.t - t)) / BEAT)) * 7 : 0;

    if (n.hold) {
      const xe = xOf(n.end);
      if (xe < -60) continue;
      if (n.state === 'holding') {
        drawRibbon(g, TARGET_X, Math.max(TARGET_X, xe), LANE_Y, { gold: n.crown, flow: now * 60 });
        drawBall(g, TARGET_X, LANE_Y, 22, { gold: n.crown, crown: n.crown, face: 'wow', rot: Math.sin(now * 15) * 0.2 });
      } else if (n.state === 'dropped') {
        const hx = TARGET_X - (t - n.deadAt) * SPEED;
        g.globalAlpha = 0.4;
        drawRibbon(g, hx, xe, LANE_Y, { gold: n.crown });
        drawBall(g, hx, LANE_Y, 22, { gold: n.crown, face: 'sad' });
        g.globalAlpha = 1;
      } else {
        const dead = n.state === 'missed';
        g.globalAlpha = dead ? 0.4 : 1;
        drawRibbon(g, x, xe, LANE_Y, { gold: n.crown });
        drawBall(g, x, LANE_Y + bob, 22, { gold: n.crown, crown: n.crown && !dead, face: dead ? 'sad' : 'smile' });
        g.globalAlpha = 1;
      }
    } else if (n.state === 'missed') {
      const d = t - n.deadAt;
      if (d < 0.6) drawBall(g, x, LANE_Y + 240 * d * d, 22, { face: 'sad', alpha: clamp(1 - d / 0.6), rot: -d * 3 });
    } else if (x > -40) {
      drawBall(g, x, LANE_Y + bob, 22, { gold: n.crown, crown: n.crown });
    }
  }
}

function drawShots() {
  for (const s of fx.shots) {
    const el = now - s.t0;
    const u = el / SHOT_DUR;
    const tx = s.q === 'ok' ? RIM.x - RIM.rx + 3 : RIM.x; // an "ok" catches the front of the rim
    const ty = RIM.y - 10;
    let x;
    let y;
    let alpha = 1;
    if (u < 1) {
      x = lerp(TARGET_X, tx, u);
      y = lerp(LANE_Y, ty, u) - 4 * u * (1 - u) * 150;
    } else {
      const d = el - SHOT_DUR;
      if (s.q === 'ok') {
        x = tx - 120 * d;
        y = ty - 200 * d + 640 * d * d;
        alpha = clamp(1 - d / 0.7);
      } else {
        x = tx;
        y = ty + 150 * d + 520 * d * d;
        alpha = clamp(1 - (d - 0.14) / 0.3);
      }
    }
    drawBall(g, x, y, lerp(22, 17, clamp(u)), { gold: s.gold, face: 'none', rot: el * 8, alpha });
  }
}

function drawParts() {
  for (const p of fx.parts) {
    if (p.life < 0) continue;
    const u = p.life / p.max;
    g.save();
    g.globalAlpha = 1 - u * u;
    g.fillStyle = p.color;
    if (p.kind === 'star') {
      star4(g, p.x, p.y, p.size, p.rot);
      g.fill();
    } else if (p.kind === 'heart') {
      heart(g, p.x, p.y, p.size * 0.9);
      g.fill();
    } else if (p.kind === 'chalk') {
      g.globalAlpha = (1 - u * u) * 0.7;
      g.fillStyle = '#fffaf0';
      circle(g, p.x, p.y, p.size * (0.8 + u * 0.7));
      g.fill();
    } else if (p.kind === 'note') {
      g.globalAlpha = Math.min(1, p.life * 3) * (1 - u) * 0.9;
      label(g, p.text, p.x + Math.sin(p.life * 3 + p.rot) * 6, p.y, { size: p.size, fill: p.color, stroke: C.ink, sw: 3 });
    }
    g.restore();
  }
}

function drawJudgements() {
  for (const r of fx.rings) {
    const u = (now - r.t0) / 0.4;
    g.save();
    g.globalAlpha = 1 - u;
    circle(g, r.x, r.y, 28 + 44 * u);
    g.strokeStyle = r.color;
    g.lineWidth = 5 * (1 - u) + 1;
    g.stroke();
    g.restore();
  }
  for (const p of fx.pops) {
    const u = (now - p.t0) / 0.7;
    const rise = 1 - (1 - u) ** 3;
    label(g, p.text, TARGET_X + 34, LANE_Y - 58 - 26 * rise, {
      size: 26 * (1 + 0.4 * Math.exp(-u * 14)), fill: p.color, stroke: C.ink, sw: 7,
      alpha: u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4,
    });
  }
  if (fx.banner) {
    const u = (now - fx.banner.t0) / 1.3;
    const s = 1 + 0.5 * Math.exp(-u * 16);
    label(g, fx.banner.text, 560, 250, { size: 44 * s, fill: C.gold, stroke: C.ink, sw: 10, alpha: clamp((1 - u) * 4) });
    drawCrown(g, 560, 204 - 10 * s, 0.9 * s, -0.08);
  }
}

function drawHud(t) {
  const sec = clamp(t, 0, SONG_LEN);
  const stamp = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  const total = `${Math.floor(SONG_LEN / 60)}:${String(Math.floor(SONG_LEN % 60)).padStart(2, '0')}`;
  // VHS corner
  const blink = S.mode === 'pause' ? Math.floor(now * 2) % 2 === 0 : true;
  label(g, S.mode === 'pause' ? (blink ? '❚❚ PAUSE' : '') : '▶ PLAY', 26, 68, { font: PIXEL, weight: 400, size: 19, align: 'left', alpha: 0.9 });
  label(g, `${stamp} / ${total}`, 26, 91, { font: PIXEL, weight: 400, size: 16, align: 'left', alpha: 0.75 });

  label(g, fmt(S.shown), 934, 66, { size: 34, align: 'right', stroke: C.ink, sw: 7 });
  const judged = S.counts.perfect + S.counts.great + S.counts.ok + S.counts.miss;
  const acc = judged
    ? (S.counts.perfect * JUDGE.perfect.w + S.counts.great * JUDGE.great.w + S.counts.ok * JUDGE.ok.w) / judged
    : 1;
  label(g, `${VIBES[S.vibe].name} · ${(acc * 100).toFixed(0)}%`, 934, 93, { size: 14, weight: 500, align: 'right', alpha: 0.85, stroke: C.ink, sw: 4 });

  if (S.combo >= 3) {
    const s = 1 + S.comboPop * 0.22;
    // sits left of center, clear of the arc the shots fly along
    label(g, String(S.combo), 404, 118, { size: 62 * s, fill: S.fever ? C.gold : C.cream, stroke: C.ink, sw: 9 });
    label(g, S.fever ? 'combo · on fire' : 'combo', 404, 160, { size: 15, fill: C.pink, stroke: C.ink, sw: 5 });
  }

  // progress
  const p = clamp(t / SONG_LEN);
  g.fillStyle = 'rgba(34,22,58,.5)';
  rrect(g, 250, 519, 460, 6, 3);
  g.fill();
  g.fillStyle = C.gold;
  rrect(g, 250, 519, Math.max(6, 460 * p), 6, 3);
  g.fill();
  drawBall(g, 250 + 460 * p, 522, 8, { face: 'none', rot: t * 4 });

  // pause button (mostly for touch)
  const b = ui.pauseBtn;
  g.save();
  g.globalAlpha = 0.7;
  circle(g, b.x + b.w / 2, b.y + b.h / 2, 16);
  g.fillStyle = 'rgba(34,22,58,.6)';
  g.fill();
  g.fillStyle = C.cream;
  g.fillRect(b.x + b.w / 2 - 6, b.y + b.h / 2 - 7, 4, 14);
  g.fillRect(b.x + b.w / 2 + 2, b.y + b.h / 2 - 7, 4, 14);
  g.restore();
}

function drawCountIn(t) {
  if (t >= BAR * 2) return;
  if (t < BAR) {
    const a = clamp(t / 0.4) * clamp((BAR - t) / 0.3);
    label(g, 'get comfy ♪', 600, 236, { size: 36, stroke: C.ink, sw: 9, alpha: a });
    label(g, 'tap SPACE when a ball lands in the ring', 600, 282, { size: 17, weight: 500, stroke: C.ink, sw: 5, alpha: a });
    return;
  }
  const pos = (t - BAR) / BEAT;
  const b = Math.floor(pos);
  const word = ['3', '2', '1', 'go!'][b];
  if (!word) return;
  const fr = pos - b;
  label(g, word, 600, 250, {
    size: 78 * (1 + 0.5 * Math.exp(-fr * 9)), fill: b === 3 ? C.gold : C.cream,
    stroke: C.ink, sw: 12, alpha: clamp((1 - fr) * 2.5),
  });
}

function drawLogo(cx, cy) {
  const words = [['LoFi', C.cream], ['LeBron', C.gold]];
  const gap = 22;
  g.save();
  g.font = `700 86px ${FONT}`;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.lineJoin = 'round';
  const widths = words.map(([w]) => g.measureText(w).width);
  let x = cx - (widths[0] + gap + widths[1]) / 2;
  const bob = Math.sin(now * 1.5) * 3;
  words.forEach(([w, col], i) => {
    const y = cy + (i ? -bob : bob);
    g.strokeStyle = C.ink;
    g.lineWidth = 18;
    g.strokeText(w, x + 2, y + 7); // chunky drop shadow
    g.strokeText(w, x, y);
    g.fillStyle = col;
    g.fillText(w, x, y);
    if (i === 0) drawCrown(g, x + 14, y - 56, 1, -0.32);
    x += widths[i] + gap;
  });
  g.restore();
}

function drawTitle() {
  g.fillStyle = 'rgba(30,18,52,.22)';
  g.fillRect(0, 0, W, H);
  const cx = 594;
  label(g, 'ロー・ファイ　レブロン', cx, 82, { font: PIXEL, weight: 400, size: 18, fill: C.pink, stroke: C.ink, sw: 5 });
  drawLogo(cx, 146);
  label(g, 'kawaii beats to hoop to ♪', cx, 218, { size: 24, stroke: C.ink, sw: 6 });

  const PW = 150;
  const PH = 62;
  VIBES.forEach((v, i) => {
    const px = cx + (i - 1) * 164;
    const on = i === S.vibe;
    const y = 258 + (on ? -3 + Math.sin(now * 3) * 1.5 : 0);
    ui.pills[i] = { x: px - PW / 2, y: 252, w: PW, h: PH + 8 };
    rrect(g, px - PW / 2, y, PW, PH, 20);
    g.fillStyle = on ? C.cream : 'rgba(40,26,68,.66)';
    g.fill();
    g.lineWidth = on ? 4 : 2;
    g.strokeStyle = on ? C.gold : 'rgba(255,243,220,.4)';
    g.stroke();
    label(g, v.name, px, y + 24, { size: 24, fill: on ? C.ink : C.cream });
    label(g, v.blurb, px, y + 46, { size: 12.5, weight: 500, fill: on ? C.purple : C.lav });
    if (v.id === 'king') drawCrown(g, px + 46, y + 20, 0.5, 0.25);
  });

  const best = store.get(`best.${VIBES[S.vibe].id}`, null);
  label(g, best ? `best on ${VIBES[S.vibe].name}  ·  ${fmt(best.score)}  ·  rank ${best.letter}` : 'no runs on this vibe yet', cx, 346, {
    size: 14, weight: 500, fill: C.lav, stroke: C.ink, sw: 4,
  });

  const beat = 0.5 + 0.5 * Math.sin(now * 4.4);
  rrect(g, cx - 160, 372 - beat * 2, 320, 54, 27);
  g.fillStyle = C.gold;
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = C.ink;
  g.stroke();
  label(g, 'press SPACE to start', cx, 399 - beat * 2, { size: 25, fill: C.ink });

  label(g, 'tap SPACE as each ball lands in the ring · hold it down for ribbons', cx, 452, { size: 15, weight: 500, stroke: C.ink, sw: 4 });
  const off = Math.round(audio.offset * 1000);
  label(g, `← → vibe   ·   ↑ ↓ audio offset ${off > 0 ? '+' : ''}${off} ms   ·   esc pause`, cx, 478, {
    size: 13, weight: 500, fill: C.lav, stroke: C.ink, sw: 4,
  });
  label(g, 'unofficial fan-made game · not affiliated with LeBron James, the NBA or any team', cx, 520, { size: 11, weight: 500, alpha: 0.6 });
}

function drawResults() {
  const r = S.result;
  const e = 1 - (1 - clamp((now - S.resultAt) / 0.5)) ** 3;
  g.fillStyle = `rgba(26,16,46,${0.42 * e})`;
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(0, (1 - e) * 30);
  g.globalAlpha = e;

  rrect(g, 296, 54, 620, 432, 30);
  g.fillStyle = 'rgba(40,26,68,.88)';
  g.fill();
  g.strokeStyle = 'rgba(255,243,220,.35)';
  g.lineWidth = 2;
  g.stroke();
  label(g, 'final buzzer ♪', 606, 90, { size: 20, fill: C.pink });

  const bob = Math.sin(now * 2) * 3;
  label(g, r.grade.letter, 424, 208 + bob, { size: 150, fill: C.gold, stroke: C.ink, sw: 16 });
  if (r.grade.letter === 'S') drawCrown(g, 424, 122 + bob, 1.2, -0.1);
  label(g, r.grade.title, 424, 304, { size: 28, stroke: C.ink, sw: 7 });
  if (r.fullCombo) label(g, '✦ full combo ✦', 424, 338, { size: 16, fill: C.teal });

  const x0 = 566;
  const x1 = 876;
  label(g, 'score', x0, 134, { size: 15, weight: 500, align: 'left', fill: C.lav });
  label(g, fmt(S.score), x1, 150, { size: 46, align: 'right' });
  label(g, r.isBest ? 'new best!' : `best ${fmt(r.best)}`, x1, 186, { size: 14, weight: 500, align: 'right', fill: r.isBest ? C.gold : C.lav });

  ['perfect', 'great', 'ok', 'miss'].forEach((k, i) => {
    const y = 226 + i * 29;
    g.fillStyle = JUDGE[k].color;
    circle(g, x0 + 7, y, 6);
    g.fill();
    label(g, k, x0 + 24, y, { size: 18, weight: 500, align: 'left' });
    label(g, String(S.counts[k]), x1, y, { size: 18, align: 'right' });
  });
  g.fillStyle = 'rgba(255,243,220,.2)';
  g.fillRect(x0, 340, x1 - x0, 2);
  const ms = Math.round(r.avgErr * 1000);
  const timing = Math.abs(ms) < 8 ? 'right on it' : `${Math.abs(ms)} ms ${ms > 0 ? 'late' : 'early'}`;
  [['max combo', String(S.maxCombo)], ['accuracy', `${(r.acc * 100).toFixed(1)}%`], ['timing', S.errN ? timing : '—']].forEach(([k, v], i) => {
    const y = 364 + i * 28;
    label(g, k, x0, y, { size: 17, weight: 500, align: 'left', fill: C.lav });
    label(g, v, x1, y, { size: 17, align: 'right' });
  });
  if (S.errN && Math.abs(ms) >= 35) {
    label(g, 'always early or late? nudge the audio offset on the title screen', 606, 446, { size: 12, weight: 500, fill: C.lav });
  }
  label(g, 'SPACE  run it back   ·   ESC  title', 606, 466, { size: 15, alpha: 0.65 + 0.35 * Math.sin(now * 4) });
  g.restore();
}

function drawPause() {
  g.fillStyle = 'rgba(26,16,46,.55)';
  g.fillRect(0, 0, W, H);
  label(g, 'timeout ♪', W / 2, 232, { size: 60, stroke: C.ink, sw: 12 });
  label(g, 'SPACE  back to the game   ·   ESC  quit to title', W / 2, 296, { size: 17, weight: 500, stroke: C.ink, sw: 5 });
}

function draw() {
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(backdrop, 0, 0, W, H);

  const inGame = S.mode === 'play' || S.mode === 'pause';
  const t = S.songT ?? -1;
  const beat = inGame ? t / BEAT : now / BEAT;
  const pulse = Math.exp(-(beat - Math.floor(beat)) * 5);
  const fever = S.fever && inGame;

  drawSky(g, now);
  drawLights(g, beat, fever);
  drawBoombox(g, now, pulse);
  drawCat(g, now);

  if (inGame) {
    drawLane(g, t, SPEED, BEAT, fever);
    drawTarget(g, pulse, S.press, fever);
    drawNotes(t);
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
  if (pose === 'idle' && (S.holding || S.mode === 'title')) pose = 'hold';
  let mood = now < bron.moodUntil ? bron.mood : fever ? 'hype' : 'calm';
  if (S.mode === 'results') mood = 'SAB'.includes(S.result.grade.letter) ? 'happy' : S.result.grade.letter === 'D' ? 'sad' : 'calm';
  drawBron(g, BRON_X, FLOOR_Y, { t: now, bounce: pulse, pose, k, mood, blink: now < bron.blinkUntil, fever });
  if (S.mode === 'title') drawBall(g, TARGET_X, LANE_Y, 22, { rot: Math.sin(now * 5) * 0.25 });

  const netAge = now - S.net.t0;
  drawRimBack(g);
  drawShots();
  drawRimFront(g, S.net.amp * Math.sin(netAge * 24) * Math.exp(-netAge * 5));

  drawParts();
  if (inGame) drawJudgements();
  drawPetals(g, now);
  drawFilm(g, now);

  if (inGame) {
    drawHud(t);
    drawCountIn(t);
  }
  if (S.mode === 'title') drawTitle();
  else if (S.mode === 'results') drawResults();
  else if (S.mode === 'pause') drawPause();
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
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const s = Math.max(0.2, Math.min(window.innerWidth / W, window.innerHeight / H));
  canvas.style.width = `${Math.floor(W * s)}px`;
  canvas.style.height = `${Math.floor(H * s)}px`;
  canvas.width = Math.round(W * s * dpr);
  canvas.height = Math.round(H * s * dpr);
  scale = canvas.width / W;
  backdrop.width = canvas.width;
  backdrop.height = canvas.height;
  const b = backdrop.getContext('2d');
  b.setTransform(scale, 0, 0, scale, 0, 0);
  paintBackdrop(b);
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
  else if (e.code === 'ArrowUp') nudgeOffset(5);
  else if (e.code === 'ArrowDown') nudgeOffset(-5);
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
  document.fonts.load(`700 20px "Fredoka"`).catch(() => {});
  document.fonts.load(`500 20px "Fredoka"`).catch(() => {});
  document.fonts.load(`400 18px "DotGothic16"`, 'ロー・ファイ　レブロン▶❚ PLAYUSE0123456789:/').catch(() => {});
}

window.__lofi = { S, fx, bron, audio, VIBES, startRun, finish, chalkToss }; // handy in the console
resize();
requestAnimationFrame(frame);
