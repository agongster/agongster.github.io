// locker.js — the locker room: where the player dresses LeBron (he is still LeBron underneath) and picks the
// ball, the speaker, the sidekick that rides on it and his victory dance.
//
// Everything it lists comes from looks.js, and picking something puts it on at once, so the stage on the left
// always shows the real thing, doing whatever shows off the category you are on. main.js owns the clock, the
// particles and the input plumbing; this file owns the layout, the stage and what every key and tap does here.
// Shapes are drawn in art pixels (480x270), text in the 960x540 text space (2 units to the pixel).

import { FLOOR, C, FONT_TEXT, clamp, lerp, label, panel, themeOf, drawSky, drawLights, drawPetals, drawBall, drawCrown, drawMiniBall, drawNote, drawSmear } from './art.js';
import { drawBron, strikeReach } from './bron.js';
import * as looks from './looks.js';

const { CATEGORIES } = looks;

// ---- victory dances (shared with the results screen) --------------------------------------------------

/**
 * One frame of a victory dance (the contract is the comment at the top of dances.js). `el` is seconds since
 * the dance started; `st` remembers how far it had got ({ at: -1e-9 } to start), so every fx entry fires
 * exactly once each time a pass crosses its u, even if a frame is late. Returns the drawBron options.
 */
export function danceStep(dance, el, st, fire) {
  const at = Math.max(0, el) / Math.max(0.2, dance.secs || 2);
  const n = Math.floor(at);
  const f = dance.frame(at - n, n) ?? {};
  if (dance.fx) {
    for (const e of dance.fx) if (Math.floor(at - e.u) > Math.floor(st.at - e.u)) fire(e.kind, f);
  }
  st.at = at;
  return f;
}

// ---- layout (art pixels) --------------------------------------------------------------------------------

const LX = 116; // where he stands on the stage: clear of the speaker, so it and the sidekick are seen whole
const STAGE_R = 206; // the stage is everything left of this
const BALL_REST = { x: LX + 62, y: FLOOR - 12 }; // clear of his kick
const PANEL = { x: 214, y: 8, w: 258, h: 236 };
const LIST = { x: 220, w: 246, top: 18, bottom: 236 }; // where entries may sit inside the panel
const ROW_H = 17; // an unselected category, gap included
const HEAD_H = 19; // a group heading (it carries a little space above it)
const CARD_H = 54; // the selected category, opened up
const BAR_Y = 251; // the button bar along the bottom
const BAR_H = 17;
const TOAST_Y = 92; // a pill over the stage, between the title and his hat
const GROUPS = { king: 'KING', gear: 'GEAR', moves: 'MOVES' };
const ASK_KEY = { text: 'press ⌫ again to start over', ask: true };
const ASK_TAP = { text: 'tap reset again to start over', ask: true };

// every row of the list: group headings and categories, in looks.js order
const ENTRIES = [];
const entryOf = [];
for (let i = 0, group = null; i < CATEGORIES.length; i++) {
  if (CATEGORIES[i].group !== group) {
    group = CATEGORIES[i].group;
    ENTRIES.push({ head: group, cat: -1 });
  }
  entryOf[i] = ENTRIES.length;
  ENTRIES.push({ head: null, cat: i });
}

/** Measure text exactly as label() will set it. */
function textW(g, str, size, weight = 700) {
  g.save();
  g.font = `${size >= 40 ? 900 : weight >= 700 ? 800 : 700} ${size}px ${FONT_TEXT}`;
  if ('letterSpacing' in g) g.letterSpacing = size < 26 ? '0.5px' : '0px';
  const w = g.measureText(str).width;
  g.restore();
  return w;
}

/** A dribble, d seconds after the hand pushes: down fast, floating back up (as on the title screen). */
function dribble(d) {
  const D = 0.3;
  if (d < 0 || d >= D) return { drop: 0, push: 0 };
  const p = d / D;
  const drop = p < 0.26 ? (p / 0.26) ** 2 : 1 - ((p - 0.26) / 0.74) ** 0.8;
  return { drop: clamp(drop), push: clamp(1 - p / 0.45) };
}

/**
 * env: { audio, now(), beatLen(), mapId(), effect(kind, x, y), drawParts(), changed(), close() }
 *   now: the game clock (seconds); beatLen: seconds per beat of the room's fake beat; mapId: the backdrop;
 *   effect kinds: 'chalk' | 'confetti' | 'dust' | 'stars' | 'hearts' | 'sparkle' | 'note';
 *   changed: called after every pick; close: back to the title screen.
 */
export function createLocker(env) {
  const { audio } = env;
  const LK = {
    cat: 0, // the selected category (index into CATEGORIES)
    top: 0, // the first list entry on screen
    held: null, // a key or arrow being held down: { fn, key, code, next, rate }
    repeating: false, // true while a held key's repeat is running
    confirmUntil: 0, // reset asks twice: the first press arms it until then
    toast: null, // { text, t0 }
    via: 'key', // how the player last did something here: 'key' | 'tap' (the reset question words itself to match)
    pressed: null, // the bar button last pressed, and when (it dips for a moment)
    pressedAt: -9,
    popAt: -9, // when the selected option last changed (its name pops)
    danceT0: 0, // the dance on show restarts whenever it is picked
    dance: { at: -1e-9 },
    lastBeat: 0, // the room's beat counter, as of the last frame
    lastReal: 0,
    petHopAt: -9,
    bar: [], // the bottom bar's buttons: { id, key, text, capW, x, y, w, h } in art pixels (capW in text units)
    barFor: '', // the font state the bar was measured in
  };
  const vis = ENTRIES.map(() => ({ i: 0, y: 0, h: 0 })); // the entries on screen this frame
  let nVis = 0;

  const cat = () => CATEGORIES[LK.cat];
  const kind = () => (cat().group === 'king' ? 'wear' : cat().id);
  const heightOf = (e) => (e.head ? HEAD_H : e.cat === LK.cat ? CARD_H : ROW_H);
  const span = (a, b) => { // height of entries a..b
    let h = 0;
    for (let i = a; i <= b; i++) h += heightOf(ENTRIES[i]);
    return h;
  };

  /** Scroll (by whole entries) so the selected card shows with a neighbour on each side when there is room. */
  function reveal() {
    const sel = entryOf[LK.cat];
    const room = LIST.bottom - LIST.top;
    LK.top = Math.min(LK.top, Math.max(0, sel - 1));
    if (sel === 1) LK.top = 0; // the first category brings its heading
    const last = Math.min(ENTRIES.length - 1, sel + 1);
    while (LK.top < sel && span(LK.top, last) > room) LK.top++;
    while (LK.top > 0 && span(LK.top - 1, ENTRIES.length - 1) <= room) LK.top--; // no empty space at the end
  }

  function layout() {
    let y = LIST.top;
    nVis = 0;
    for (let i = LK.top; i < ENTRIES.length; i++) {
      const h = heightOf(ENTRIES[i]);
      if (y + h > LIST.bottom + 1) break;
      const v = vis[nVis++];
      v.i = i;
      v.y = y;
      v.h = h;
      y += h;
    }
  }

  // ---- doing things ----------------------------------------------------------------------------------

  function changed(sparkle = true) {
    LK.popAt = env.now();
    env.changed();
    if (kind() === 'dance') restartDance();
    if (sparkle) {
      const at = focusPoint();
      env.effect('sparkle', at[0], at[1]);
    }
  }

  /** Where the thing the selected category changes is on the stage. */
  function focusPoint() {
    const k = kind();
    const perch = looks.worn('speaker').perch;
    if (k === 'ball') return [LX + 48, FLOOR - 24];
    if (k === 'speaker') return [perch[0], perch[1] + 10];
    if (k === 'pet') return [perch[0], perch[1] - 12];
    return [LX, FLOOR - 62];
  }

  function restartDance() {
    LK.danceT0 = env.now();
    LK.dance.at = -1e-9;
  }

  function selectCat(i) {
    const n = CATEGORIES.length;
    const next = ((i % n) + n) % n;
    if (next === LK.cat) return;
    LK.cat = next;
    if (kind() === 'dance') restartDance();
    reveal();
  }

  let tickAt = -9;
  function stepOption(d) {
    looks.step(cat().id, d);
    const now = env.now();
    if (now - tickAt > 0.09) { // held down it flips fast: one soft tick at most every few steps, no sparkles
      tickAt = now;
      audio.sfxTap?.('empty');
    }
    changed(!LK.repeating);
  }

  function surprise() {
    looks.randomize();
    audio.sfxTwinkle?.();
    changed(false);
    env.effect('sparkle', LX, FLOOR - 62);
    env.effect('sparkle', looks.worn('speaker').perch[0], looks.worn('speaker').perch[1] - 8);
    LK.toast = { text: 'surprise look!', t0: env.now() };
  }

  function shuffleThis() {
    const id = cat().id;
    const before = looks.wornIndex(id);
    for (let i = 0; i < 8 && looks.wornIndex(id) === before && cat().options.length > 1; i++) looks.randomize(id);
    audio.sfxTap?.('great');
    changed();
  }

  function askReset() {
    const now = env.now();
    if (now < LK.confirmUntil) {
      LK.confirmUntil = 0;
      looks.resetLook();
      audio.sfxMiss?.();
      changed(false);
      LK.toast = { text: 'back to the classic look', t0: now };
      return;
    }
    LK.confirmUntil = now + 2.6;
  }

  /**
   * Run fn now and keep running it while the key or arrow stays down: a pause, then faster and faster.
   * key: which arrow lights up; code: the keyboard key holding it (null when it is a finger or the mouse).
   */
  function hold(fn, key, code = null) {
    fn();
    // timed from this moment, not the last frame: a late frame must not count as the key being held
    LK.held = { fn, key, code, next: performance.now() / 1000 + 0.36, rate: 0.12 };
  }

  function open() {
    LK.held = null;
    LK.confirmUntil = 0;
    LK.toast = null;
    LK.lastBeat = Math.floor(env.now() / env.beatLen()); // the next beat is the first one that counts
    restartDance();
    reveal();
  }

  // ---- per frame ---------------------------------------------------------------------------------------

  function update() {
    const now = env.now();
    const h = LK.held;
    const real = performance.now() / 1000;
    if (h && real - LK.lastReal > 0.2) h.next = Math.max(h.next, real + h.rate); // after a stall, no burst of repeats
    else if (h && real >= h.next) {
      LK.repeating = true;
      h.fn();
      LK.repeating = false;
      h.next = real + h.rate;
      h.rate = Math.max(0.065, h.rate * 0.9); // speeds up to about 15 a second: a 20-long list in under 2 s
    }
    LK.lastReal = real;
    if (LK.toast && now - LK.toast.t0 > 1.6) LK.toast = null;

    // things that happen on the beat (the room fakes one from the selected track's tempo)
    const beat = Math.floor(now / env.beatLen());
    if (beat === LK.lastBeat) return;
    LK.lastBeat = beat;
    const k = kind();
    const perch = looks.worn('speaker').perch;
    if (k === 'pet' && beat % 4 !== 3) { // the sidekick wakes and calls three beats of every four
      LK.petHopAt = now;
      env.effect('note', perch[0] - 6, perch[1] - 34); // above its head, so the note never hides its face
      if (audio.running) audio.mew(audio.ctx.currentTime);
    } else if (k === 'speaker') {
      env.effect('note', perch[0] + 4 + (beat % 3) * 8, perch[1] - 4);
    }
  }

  /** The stage: sky, speaker, sidekick, LeBron and the ball, all wearing the current picks. */
  function drawWorld(c, beat, frac, pulse) {
    const now = env.now();
    const map = env.mapId();
    const B = env.beatLen();
    const k = kind();
    drawSky(c, now, map, 0);
    if (themeOf(map).lights !== false) drawLights(c, beat, false);

    const speaker = looks.worn('speaker');
    speaker.draw(c, { thump: pulse > 0.55 ? 1 : 0, t: now, beat, fever: false });
    const hop = clamp((now - LK.petHopAt) / 0.22);
    looks.worn('pet').draw(c, speaker.perch[0], speaker.perch[1], { t: now, hop: hop < 1 ? Math.max(hop, 0.01) : 0, fever: false });

    const blink = now % 3.7 < 0.12;
    if (k === 'dance') {
      drawBall(c, STAGE_R - 14, BALL_REST.y, { face: 'smile' });
      const dance = looks.worn('dance');
      const f = danceStep(dance, now - LK.danceT0, LK.dance, (fxKind, fr) => env.effect(fxKind, LX + (fr.dx ?? 0), FLOOR));
      drawBron(c, LX + (f.dx ?? 0), FLOOR - (f.dy ?? 0), { ...f, blink, shades: false });
    } else if (k === 'ball') {
      // a bar of dribbling (its faces), then a bar spinning it on his palm (how it looks in flight)
      if (((Math.floor(beat / 4) % 2) + 2) % 2 === 0) {
        const d = dribble(frac * B);
        drawBron(c, LX, FLOOR, { pose: 'dribble', push: d.push, bounce: pulse, mood: 'happy', blink });
        drawBall(c, LX + 48, Math.round(lerp(FLOOR - 33, FLOOR - 12, d.drop)), { face: d.drop > 0.5 ? 'wow' : 'smile' });
      } else {
        drawBron(c, LX, FLOOR, { pose: 'hold', bounce: pulse, mood: 'happy', blink });
        drawBall(c, LX + 64, FLOOR - 44 - (pulse > 0.7 ? 1 : 0), { face: 'none', spin: Math.floor(now * 10) });
      }
    } else if (k === 'wear') {
      drawBall(c, BALL_REST.x, BALL_REST.y - (pulse > 0.7 ? 1 : 0), { face: 'smile' });
      modelPoses(c, beat, frac, pulse, blink);
    } else { // speaker, sidekick: he bobs along and looks happy when it calls
      drawBall(c, BALL_REST.x, BALL_REST.y - (pulse > 0.7 ? 1 : 0), { face: 'smile' });
      const calling = k === 'pet' && now - LK.petHopAt < 0.4;
      drawBron(c, LX, FLOOR, { pose: 'idle', bounce: pulse, mood: calling ? 'happy' : 'calm', blink });
    }
    env.drawParts();
    drawPetals(c, now, map);
  }

  /** Wardrobe categories: he runs through a few poses, one or two beats each, so the clothes are seen moving. */
  function modelPoses(c, beat, frac, pulse, blink) {
    const b = ((Math.floor(beat) % 8) + 8) % 8;
    if (b < 2) return drawBron(c, LX, FLOOR, { pose: 'idle', bounce: pulse, mood: 'calm', blink });
    if (b === 2) return drawBron(c, LX, FLOOR, { pose: 'tap', k: clamp(frac / 0.4), bounce: pulse, mood: 'calm', blink });
    if (b === 3) return drawBron(c, LX, FLOOR, { pose: 'point', k: frac, mood: 'happy', blink });
    if (b < 6) return drawBron(c, LX, FLOOR - Math.round(Math.abs(Math.sin(Math.PI * beat)) * 2), { pose: 'guard', mood: 'fierce', blink });
    const move = b === 6 ? 'punch' : 'kick';
    const kk = clamp(frac / 0.7);
    const x = LX + Math.round((move === 'punch' ? 7 : 3) * strikeReach(kk));
    drawBron(c, x, FLOOR, { pose: kk < 1 ? move : 'guard', k: kk, mood: kk < 0.45 ? 'kiai' : 'fierce', blink });
    if (kk < 0.2) drawSmear(c, x, FLOOR, move, kk < 0.07 ? 0 : 1, false, C.cream);
  }

  // ---- the panel, the bar (art pixels; drawn over everything, after the vignette) --------------------------

  /** The bar's buttons, right-aligned under the list. Laid out once the font is in (widths are measured). */
  function layoutBar(g) {
    const key = document.fonts?.status ?? 'loaded';
    if (key === LK.barFor && LK.bar.length) return;
    LK.barFor = key;
    const items = [
      { id: 'surprise', key: 'R', text: 'surprise me' },
      { id: 'shuffle', key: 'T', text: 'shuffle this' },
      { id: 'reset', key: '⌫', text: 'reset all' },
      { id: 'done', key: 'L', text: 'done' },
    ];
    // in text units: a key cap, a gap, the words, padding either side
    let x = 944;
    const out = [];
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      const capW = Math.max(26, Math.ceil(textW(g, it.key, 16) + 14));
      const w = Math.ceil((capW + 10 + textW(g, it.text, 17) + 26) / 2) * 2;
      x -= w;
      out.unshift({ ...it, capW, x: x / 2, y: BAR_Y, w: w / 2, h: BAR_H });
      x -= 12;
    }
    LK.bar = out;
  }

  const headWs = new Map();
  /** A group heading's width in art pixels (measured once the font is in). */
  function headW(g, group) {
    const key = `${group}.${document.fonts?.status}`;
    let w = headWs.get(key);
    if (w === undefined) headWs.set(key, (w = Math.ceil(textW(g, GROUPS[group] ?? group.toUpperCase(), 16, 800) / 2)));
    return w;
  }

  function drawShapes(c, g) {
    layout();
    layoutBar(g);
    const now = env.now();

    // the list panel (it hugs a short list)
    const ph = nVis === ENTRIES.length ? Math.min(PANEL.h, vis[nVis - 1].y + vis[nVis - 1].h + 8 - PANEL.y) : PANEL.h;
    panel(c, PANEL.x, PANEL.y + 3, PANEL.w, ph, 'rgba(20,12,36,.5)', 'rgba(20,12,36,.5)');
    panel(c, PANEL.x, PANEL.y, PANEL.w, ph, '#2c1d4a');
    for (let n = 0; n < nVis; n++) {
      const v = vis[n];
      const e = ENTRIES[v.i];
      if (e.head) {
        const hy = v.y + v.h - 8; // the heading's middle row
        const ix = LIST.x + 8;
        if (e.head === 'king') drawCrown(c, ix, hy + 3, true);
        else if (e.head === 'gear') drawMiniBall(c, ix, hy);
        else drawNote(c, ix, hy, C.pink);
        const x0 = LIST.x + 16 + headW(g, e.head) + 6; // a rule runs on from the word
        c.fillStyle = '#5a4680';
        c.fillRect(x0, hy, LIST.x + LIST.w - 8 - x0, 1);
      } else if (e.cat === LK.cat) {
        const y = v.y + 1;
        const h = v.h - 4;
        panel(c, LIST.x, y + 2, LIST.w, h, 'rgba(12,6,24,.55)', 'rgba(12,6,24,.55)');
        panel(c, LIST.x, y, LIST.w, h, C.cream);
        const ay = y + 30; // the arrows sit level with the option's name
        const held = LK.held && LK.held.key;
        const one = CATEGORIES[e.cat].options.length < 2; // nothing to step to: the arrows go quiet
        for (let k = 0; k < 6; k++) {
          const l = one ? C.creamShade : held === 'left' ? C.rose : C.ink;
          const r = one ? C.creamShade : held === 'right' ? C.rose : C.ink;
          c.fillStyle = l;
          c.fillRect(LIST.x + 7 + k, ay - k, 1, 2 * k + 1);
          c.fillStyle = r;
          c.fillRect(LIST.x + LIST.w - 8 - k, ay - k, 1, 2 * k + 1);
        }
        c.fillStyle = C.creamShade;
        c.fillRect(LIST.x + 4, y + 17, LIST.w - 8, 1);
      }
    }
    // scroll bar: where the window sits in the whole list
    if (nVis < ENTRIES.length) {
      const total = span(0, ENTRIES.length - 1);
      const before = LK.top ? span(0, LK.top - 1) : 0;
      const shown = vis[nVis - 1].y + vis[nVis - 1].h - LIST.top;
      const trackH = LIST.bottom - LIST.top;
      const ty = LIST.top + Math.round((before / total) * trackH);
      const th = Math.max(10, Math.round((shown / total) * trackH));
      c.fillStyle = '#433066';
      c.fillRect(PANEL.x + PANEL.w - 5, LIST.top, 2, trackH);
      c.fillStyle = C.lav;
      c.fillRect(PANEL.x + PANEL.w - 5, Math.min(ty, LIST.bottom - th), 2, th);
      // and a chevron at whichever end has more
      const mx = LIST.x + LIST.w / 2;
      c.fillStyle = C.lav;
      if (LK.top > 0) for (let k = 0; k < 4; k++) c.fillRect(mx - k, PANEL.y + 4 + k, 2 * k + 1, 1);
      if (vis[nVis - 1].i < ENTRIES.length - 1) {
        const by = Math.max(vis[nVis - 1].y + vis[nVis - 1].h + 2, PANEL.y + PANEL.h - 9);
        for (let k = 0; k < 4; k++) c.fillRect(mx - k, by + 3 - k, 2 * k + 1, 1);
      }
    }

    // the bottom bar: a button for each key
    for (const b of LK.bar) {
      const armed = b.id === 'reset' && LK.confirmUntil > now;
      const held = b.id === LK.pressed && now - LK.pressedAt < 0.15;
      panel(c, b.x, b.y + 2, b.w, b.h, 'rgba(12,6,24,.55)', 'rgba(12,6,24,.55)');
      panel(c, b.x, b.y + (held ? 1 : 0), b.w, b.h, armed ? C.pink : b.id === 'done' ? C.gold : '#2c1d4a', armed || b.id === 'done' ? C.ink : '#6a58a0');
      const cx = b.x + 4;
      const cw = b.capW / 2;
      panel(c, cx, b.y + 2 + (held ? 1 : 0), cw, b.h - 4, armed || b.id === 'done' ? C.cream : C.lav, C.ink);
    }

    const t = toastNow(now);
    if (t) { // a pill over the stage, sized to its words
      const w = Math.ceil(textW(g, t.text, 17) / 2) + 16;
      const x = Math.round(STAGE_R / 2 - w / 2);
      panel(c, x, TOAST_Y + 2, w, 19, 'rgba(12,6,24,.55)', 'rgba(12,6,24,.55)');
      panel(c, x, TOAST_Y, w, 19, t.ask ? C.pink : C.cream);
    }
  }

  /** What the pill over the stage says right now, if anything: the reset question wins. */
  function toastNow(now) {
    if (LK.confirmUntil > now) return LK.via === 'tap' ? ASK_TAP : ASK_KEY;
    return LK.toast;
  }

  function drawText(g) {
    const now = env.now();
    // the stage's title
    label(g, 'locker room', 30, 66, { size: 44, align: 'left', stroke: C.ink, sw: 10 });
    label(g, 'dress the king ♪', 33, 108, { size: 19, weight: 700, align: 'left', fill: C.pink, stroke: C.ink, sw: 6 });
    label(g, '↑ ↓ choose  ·  ← → change', 33, 138, { size: 16, weight: 700, align: 'left', fill: C.cream, stroke: C.ink, sw: 5 });

    for (let n = 0; n < nVis; n++) {
      const v = vis[n];
      const e = ENTRIES[v.i];
      const L = LIST.x * 2 + 18;
      const R = (LIST.x + LIST.w) * 2 - 18;
      if (e.head) {
        label(g, GROUPS[e.head] ?? e.head.toUpperCase(), L + 14, (v.y + v.h - 8) * 2 + 1, { size: 16, weight: 800, align: 'left', fill: C.gold });
        continue;
      }
      const ct = CATEGORIES[e.cat];
      const opt = looks.worn(ct.id);
      if (e.cat !== LK.cat) {
        const y = (v.y + 8) * 2;
        label(g, ct.name, L, y, { size: 17, weight: 700, align: 'left', fill: C.lav, maxW: 200 });
        label(g, opt.name, R, y, { size: 17, weight: 700, align: 'right', fill: C.cream, maxW: 250 });
        continue;
      }
      const y = (v.y + 1) * 2;
      const idx = looks.wornIndex(ct.id);
      label(g, ct.name, L, y + 19, { size: 16, weight: 800, align: 'left', fill: C.purple, maxW: 300 });
      label(g, `${idx + 1} / ${ct.options.length}`, R, y + 19, { size: 16, weight: 800, align: 'right', fill: C.purple });
      const pop = now - LK.popAt < 0.08;
      label(g, opt.name, (LIST.x + LIST.w / 2) * 2, y + 60, { size: pop ? 28 : 26, weight: 800, fill: C.ink, maxW: (LIST.w - 40) * 2 });
      label(g, opt.blurb ?? '', (LIST.x + LIST.w / 2) * 2, y + 87, { size: 16, weight: 700, fill: C.purpleDeep, maxW: (LIST.w - 16) * 2 });
    }

    for (const b of LK.bar) {
      const armed = b.id === 'reset' && LK.confirmUntil > now;
      const dy = b.id === LK.pressed && now - LK.pressedAt < 0.15 ? 2 : 0;
      const cy = (b.y + b.h / 2) * 2 + dy;
      label(g, b.key, (b.x + 4) * 2 + b.capW / 2, cy, { size: 16, weight: 800, fill: C.ink });
      label(g, b.text, (b.x + 4) * 2 + b.capW + 10, cy, { size: 17, weight: 700, align: 'left', fill: armed || b.id === 'done' ? C.ink : C.cream });
    }

    const t = toastNow(now);
    if (t) label(g, t.text, STAGE_R, TOAST_Y * 2 + 19, { size: 17, weight: 700, fill: C.ink });
  }

  // ---- input ---------------------------------------------------------------------------------------------

  const press = (id) => {
    LK.pressed = id;
    LK.pressedAt = env.now();
    if (id !== 'reset') LK.confirmUntil = 0;
    if (id === 'surprise') surprise();
    else if (id === 'shuffle') shuffleThis();
    else if (id === 'reset') askReset();
    else if (id === 'done') env.close();
  };

  /** Returns true if the key was the locker's. */
  function keydown(e) {
    const c = e.code;
    if (e.metaKey || e.ctrlKey || e.altKey) return false; // the browser's own shortcuts (reload, address bar...) pass through
    LK.via = 'key';
    if (c !== 'Backspace' && c !== 'Delete') LK.confirmUntil = 0;
    if (c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight') {
      if (!e.repeat) { // our own repeat, the same on every keyboard
        if (c === 'ArrowUp') hold(() => selectCat(LK.cat - 1), 'up', c);
        else if (c === 'ArrowDown') hold(() => selectCat(LK.cat + 1), 'down', c);
        else if (c === 'ArrowLeft') hold(() => stepOption(-1), 'left', c);
        else hold(() => stepOption(1), 'right', c);
      }
      return true;
    }
    if (e.repeat) return c === 'KeyR' || c === 'KeyT' || c === 'Backspace' || c === 'Delete';
    if (c === 'KeyR') press('surprise');
    else if (c === 'KeyT') press('shuffle');
    else if (c === 'Backspace' || c === 'Delete') press('reset');
    else if (c === 'Escape' || c === 'KeyL' || c === 'Tab') press('done');
    else return false;
    return true;
  }

  function keyup(e) {
    if (LK.held && e.code === LK.held.code) LK.held = null;
  }

  /** (x, y) in art pixels. Returns true if the tap was the locker's (it always is). */
  function pointerdown(x, y) {
    LK.via = 'tap';
    for (const b of LK.bar) {
      if (x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 3 && y <= b.y + b.h + 3) {
        press(b.id);
        return true;
      }
    }
    LK.confirmUntil = 0;
    if (x >= PANEL.x && x <= PANEL.x + PANEL.w && y >= PANEL.y && y <= PANEL.y + PANEL.h) {
      layout();
      if (y < LIST.top && LK.top > 0) { // the "more above" chevron
        hold(() => selectCat(Math.max(0, LK.cat - 1)), 'up');
        return true;
      }
      for (let n = 0; n < nVis; n++) {
        const v = vis[n];
        const e = ENTRIES[v.i];
        if (y < v.y || y >= v.y + v.h) continue;
        if (e.head) { // a heading: its first category
          selectCat(ENTRIES[v.i + 1].cat);
        } else if (e.cat !== LK.cat) {
          selectCat(e.cat);
        } else { // the open card: its left half steps back, its right half forward (hold to keep going)
          const right = x >= LIST.x + LIST.w / 2;
          hold(() => stepOption(right ? 1 : -1), right ? 'right' : 'left');
        }
        return true;
      }
      if (y > LIST.bottom - 4) hold(() => selectCat(Math.min(CATEGORIES.length - 1, LK.cat + 1)), 'down');
      return true;
    }
    // the stage: tap a thing to pick its category; tap it again to change it
    const perch = looks.worn('speaker').perch;
    let want = null;
    if (Math.abs(x - perch[0]) <= 20 && y >= perch[1] - 30 && y <= perch[1] + 2) want = 'pet';
    else if (x >= 4 && x <= 62 && y >= 170 && y <= 250) want = 'speaker';
    else if (Math.abs(x - LX) <= 30 && y >= FLOOR - 120 && y <= FLOOR + 3) want = kind() === 'wear' || kind() === 'dance' ? cat().id : CATEGORIES[0].id;
    else if (x >= LX + 30 && x <= STAGE_R && y >= FLOOR - 50 && y <= FLOOR + 3) want = 'ball';
    if (want) {
      const i = CATEGORIES.findIndex((ct) => ct.id === want);
      if (i === LK.cat) stepOption(1);
      else if (i >= 0) selectCat(i);
    }
    return true;
  }

  function pointerup() {
    if (LK.held && !LK.held.code) LK.held = null;
  }

  function release() { // focus lost: nothing stays held
    LK.held = null;
  }

  let wheelAt = 0;
  function wheel(dy) {
    const now = env.now();
    if (Math.abs(dy) < 4 || now - wheelAt < 0.07) return;
    wheelAt = now;
    selectCat(LK.cat + Math.sign(dy));
  }

  /** True while the sidekick is on show: the speaker's idle notes keep off it. */
  const quiet = () => kind() === 'pet';

  return { LK, open, update, drawWorld, drawShapes, drawText, keydown, keyup, pointerdown, pointerup, release, wheel, selectCat, stepOption, quiet };
}
