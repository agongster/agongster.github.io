// trap.js — "crunch time": cold, half-time trap in F minor. It is written at 72 bpm so the
// chart stays playable, but the drums think in 144: the snare lands on the half-time backbeat,
// the hats run in 144-eighths (our sixteenths) and break into 32nd rolls and triplet rattles.
// An 808 that slides between the chord roots carries the low end, a glassy bell drifts high
// above everything, and the lead is a hollow, slightly detuned pulse.

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// i - VI - iv - V in the verse; the hook lifts through VI - VII - i. At 72 bpm an off-beat eighth
// is a beat of the 144 feel, so the plainest of them (`^1`) belong in the chill chart too.
const VERSE = [
  ['A', 'Fm', 'C5:1 F5:1^1 Ab5:2 G5:1 F5:1^2 Eb5:2'],
  ['A', 'Db', 'Ab5:3 F5:1^2 Db5:2 Eb5:1 F5:1'],
  ['A', 'Bbm', 'Db5:1 F5:1^1 Bb5:2 Ab5:1 F5:1^2 Db5:2'],
  ['A', 'C', 'E5:2 G5:1 E5:1^2 C5:4'],
  ['A', 'Fm', 'C5:1 F5:1^1 Ab5:2 C6:1 Bb5:1^2 Ab5:1 G5:1'],
  ['A', 'Db', 'Ab5:2 F5:1 Ab5:1^2 Db6:2 C6:1 Ab5:1'],
  ['A', 'Bbm', 'Bb5:1 Bb5:1^1 Db6:2 Bb5:1 Ab5:1^2 F5:2'],
  ['A', 'C', 'G5:2 E5:1 G5:1^2 C6:4*'],
];
// the hook: a stuttered fifth that leans on the minor sixth (C C Db C)
const HOOK = [
  ['B', 'Dbmaj7', 'C6:1 C6:1^1 Db6:1 C6:1^2 Ab5:2 F5:2'],
  ['B', 'Eb', 'Bb5:1 Bb5:1^2 C6:1 Bb5:1 G5:1 Eb5:1 G5:1 Bb5:1'],
  ['B', 'Fm', 'C6:1 C6:1^1 Db6:1 C6:1^2 Eb6:2 C6:2'],
  ['B', 'Fm', 'C6:1 Bb5:1^2 Ab5:1 G5:1 F5:4*'],
  ['B', 'Dbmaj7', 'Db6:1 Db6:1^1 Eb6:1 Db6:1^2 C6:2 Ab5:2'],
  ['B', 'Eb', 'Eb5:1 G5:1 Bb5:1 Eb6:1^1 Db6:1 C6:1^2 Bb5:1 C6:1'],
];
const CLIMAX = [
  ['C', 'Fm', 'C6:1 C6:1^1 Db6:1 C6:1^2 Ab5:1 C6:1 Eb6:2'],
  ['C', 'Dbmaj7', 'F5:1 Ab5:1 C6:1 Db6:1^1 C6:1 Ab5:1^2 F5:1 Ab5:1'],
  ['C', 'Bbm', 'Bb5:1 Bb5:1^1 C6:1 Bb5:1^2 F5:1 Ab5:1 Db6:2'],
  ['C', 'C', 'Db6:1 C6:1^2 G5:1 E5:1 G5:4'],
  ['C', 'Fm', 'Ab5:1 C6:1^1 Eb6:1 C6:1^2 Db6:1 C6:1 Ab5:2'],
  ['C', 'Dbmaj7', 'F5:1 Ab5:1 Db6:1 C6:1^1 Ab5:1 F5:1^2 Eb5:1 F5:1'],
  ['C', 'Eb', 'G5:1 Bb5:1^1 Eb6:1 Db6:1 C6:1 Bb5:1^2 G5:2'],
  ['C', 'C7b9', 'Db6:1 C6:1^2 G5:1 C6:1^1 E6:4*'],
];
const SHEET = [
  ['intro', 'Fm', ''], ['intro', 'C', ''],
  ...VERSE,
  ...HOOK,
  ['break', 'Bbm', 'Db6:2 C6:1 Ab5:1^2 Bb5:4'],
  ['break', 'C7b9', 'E5:2 G5:1 Bb5:1^2 C6:4*'],
  ...CLIMAX,
  ['outro', 'Dbmaj7', 'C6:1 C6:1^1 Db6:1 C6:1^2 Ab5:2 F5:2'],
  ['outro', 'Fm', 'F5:8*'],
];

// hi-hat bars, one per half bar (a 144 bar): slots from the half-bar start. 16ths are the
// grid; the rest are the rolls — 32nds, 144-triplets and the fast 1/6 and 1/8 rattles.
const run = (a, b, step) => Array.from({ length: Math.round((b - a) / step) }, (_, i) => a + i * step);
const HATS = {
  plain: run(0, 4, 0.5),
  roll: [...run(0, 3, 0.5), ...run(3, 4, 0.25)],
  trip: [...run(0, 3, 0.5), ...run(3, 4, 1 / 3)],
  midTrip: [0, 0.5, ...run(1, 2, 1 / 3), 2, 2.5, 3, 3.5],
  stutter: [0, 0.5, 1, 1.5, ...run(2, 3, 0.25), 3, 3.5],
  rattle: [...run(0, 3, 0.5), ...run(3, 3.5, 1 / 6), ...run(3.5, 4, 1 / 8)],
  sparse: [0, 1, 2, 3],
};

export default {
  id: 'trap',
  name: 'crunch time',
  genre: 'trap',
  bpm: 72,
  swing: 0.5,
  kit: 'wave',
  kitDef: {
    kick: [185, 56, 0.035, 0.17, 0.6, 'sine'], // a short knock: the 808 is the low end
    snare: [['bandpass', 2300, 0.9, 0.74, 0.15, false], [250, 185, 0.24]],
    hat: [8000, 0.17, 0.03, 0.2],
  },
  trim: 0.7,
  keys: 'choir',
  bass: 'b808',
  lead: 'frost',
  patches: {
    // a hollow pulse, two voices a few cents apart, the filter closing after the pluck
    frost: { wave: 'square', duty: 0.38, n: 2, det: 7, lp: [3600, 1700, 1.4], env: [0.005, 0.2, 0.6, 0.2], gain: 0.07, vib: [5.3, 12], echo: 0.28 },
    // the 808: a sine with a little FM growl (odd harmonics, so laptops hear it) that fades as it rings
    b808: { wave: 'sine', fm: [2, 1.1, 3], env: [0.004, 0.6, 0.7, 0.05], gain: 0.19 },
    // dark choir pad, low and slow
    choir: { wave: 'sawtooth', n: 3, det: 14, lp: [600, 1200, 0.7], env: [0.5, 0.3, 0.85, 0.9], gain: 0.016, bus: 'duck', wob: true },
    // glassy, inharmonic bell way up high, mostly echo
    glass: { wave: 'sine', fm: [3.5, 1.4, 0.22], env: [0.002, 0.45, 0.1, 0.9], gain: 0.065, echo: 0.5 },
    // fever: an octave of grit on top of the 808
    growl: { wave: 'sawtooth', lp: [700, 300, 1], env: [0.004, 0.3, 0.5, 0.05], gain: 0.05 },
  },
  tone: 11000,
  crackle: 0,
  theme: 'snow',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const S = tr.beat / 2; // seconds per slot
    const R = ch.root;
    const N = (tr.rows[bar + 1] ?? tr.rows[bar]).ch.root;
    const big = sec === 'B' || sec === 'C' || sec === 'outro';
    const dense = sec === 'C';
    const loopEnd = idx % 4 === 3 || bar === tr.bars - 2; // the last arranged bar glides home too

    // ---- the 808 -------------------------------------------------------------
    const note = (p, o, len, vel = 1, x = {}) => add(p, 'v', { patch: 'b808', m: R + o, dur: len / 2 - 0.02, vel, ...x });
    // a slid note: starts on m0 and glides to m1; it rings until well after `until`
    const glide = (p, m0, m1, sweep, until, vel = 1, x = {}) => {
      const len = Math.max(0.6, (until - p) * S * 3);
      add(p, 'slide', { wave: 'sine', f0: hz(m0), f1: hz(m1), sweep, len, v: 0.16 * vel, ...x });
      add(p, 'slide', { wave: 'triangle', f0: hz(m0 + 12), f1: hz(m1 + 12), sweep, len: len * 0.6, v: 0.04 * vel, ...x });
    };
    const kick = (p, v = 1) => add(p, 'kick', { v });

    // ---- hats ------------------------------------------------------------------
    // grid hits are accented on the 144 beat; roll hits (off the 16th grid) swell through the roll
    const hats = (half, kind, v = 1, x = {}) => {
      const pts = HATS[kind];
      const rolls = pts.filter((q) => Math.abs(q * 2 - Math.round(q * 2)) > 0.01);
      for (const q of pts) {
        const r = rolls.indexOf(q);
        const lv = r >= 0 ? 0.35 + 0.45 * ((r + 1) / rolls.length) : Math.abs(q - Math.round(q)) < 0.01 ? 0.85 : 0.55;
        add(half * 4 + q, 'hat', { v: lv * v, ...x });
      }
    };
    const backbeat = (clap = true) => {
      for (const p of [2, 6]) {
        add(p, 'snare', { v: 1 });
        if (clap) add(p, 'clap', {});
      }
    };
    const pad = (vel) => add(0, 'v', { patch: 'choir', notes: ch.notes, dur: 3.9, vel, strum: 1 });
    // bells: chord tones folded into F6..E7, well above the lead
    const bellNotes = [...new Set(ch.notes.map((n) => { let m = n + 36; while (m > 100) m -= 12; while (m < 89) m += 12; return m; }))].sort((a, b) => a - b);
    const bell = (p, i, vel = 1, x = {}) => add(p, 'v', { patch: 'glass', m: bellNotes[i % bellNotes.length], dur: 0.25, vel, ...x });

    if (sec === 'break') {
      pad(1.15);
      if (idx === 0) {
        // the floor drops out: one long boom, the bells and a ghostly tick
        note(0, 0, 7.5, 1);
        glide(7.5, R, N, 0.2, 8, 0.8);
        [[0.5, 2], [1.5, 1], [2.5, 0], [4.5, 2], [5.5, 1], [7, 0]].forEach(([p, i]) => bell(p, i, 0.9));
        for (let p = 4; p < 8; p += 0.5) add(p, 'hat', { v: 0.25 + (p - 4) * 0.06 });
      } else {
        // the build: the 808 climbs an octave, a snare roll and a noise riser
        note(0, 0, 4, 1);
        glide(4, R, R + 12, 1.4, 8, 0.9);
        const roll = [...run(0, 4, 1), ...run(4, 6, 0.5), ...run(6, 7, 0.25), ...run(7, 8, 0.125)];
        roll.forEach((p, i) => add(p, 'snare', { v: 0.25 + 0.6 * (i / roll.length) }));
        for (let p = 0; p < 8; p += 0.25) add(p, 'noise', { type: 'bandpass', f: 500 * 2 ** (p / 2.4), q: 1.2, v: 0.012 + 0.07 * (p / 8) ** 2, len: 0.12 });
        for (let p = 0; p < 8; p += 0.5) add(p, 'hat', { v: 0.35 + p * 0.06 });
        bell(0.5, 2, 0.8);
        bell(2.5, 1, 0.8);
      }
      return;
    }

    // ---- everything else ----------------------------------------------------------
    pad(sec === 'A' ? 0.65 : 1);
    backbeat(sec !== 'A' || idx >= 4); // the clap joins halfway through the verse

    if (!big) {
      // verse: boom, a push after the snare, the "and" of 3, then an octave drop or a glide home
      note(0, 0, 2.5); kick(0);
      note(2.5, 0, 1.5); kick(2.5, 0.85);
      note(4, 0, 2); kick(4, 0.95);
      if (loopEnd) {
        note(6, 0, 1, 0.9);
        glide(7, R, N, 0.18, 8);
      } else if (idx % 2) {
        glide(6.5, R + 12, R, 0.12, 8);
        kick(6.5, 0.7);
      } else {
        note(6.5, 0, 1.5, 0.9);
        kick(6.5, 0.7);
      }
      hats(0, idx % 2 ? 'roll' : 'plain');
      hats(1, loopEnd ? 'trip' : idx % 2 ? 'plain' : 'stutter');
      if (idx % 2 === 0) bell(5.5, idx / 2, 0.8);
      else bell(1.5, idx, 0.7);
    } else {
      // hook and climax: busier, octave jumps and slides
      note(0, 0, 1.75); kick(0);
      note(1.75, 0, 0.75, 0.85); kick(1.75, 0.75);
      note(2.5, 0, 1.5); kick(2.5, 0.85);
      if (loopEnd) {
        note(4, 0, 1); kick(4, 0.95);
        note(5, 12, 0.75, 0.8);
        note(5.75, 7, 0.75, 0.8); kick(5.75, 0.7);
        glide(6.5, R + 12, N, 0.3, 8);
      } else if (idx % 2) {
        note(4, 0, 2.5); kick(4, 0.95);
        glide(6.5, R + 12, R, 0.1, 7.25);
        note(7.25, 0, 0.75, 0.8); kick(7.25, 0.7);
      } else {
        note(4, 0, 2.5); kick(4, 0.95);
        note(6.5, 0, 0.75, 0.85); kick(6.5, 0.7);
        glide(7.25, R, R + 12, 0.08, 8, 0.8);
      }
      const k = (idx + bar) % 4;
      hats(0, dense ? ['stutter', 'midTrip', 'roll', 'trip'][k] : ['plain', 'roll', 'plain', 'midTrip'][k]);
      hats(1, loopEnd ? 'rattle' : dense ? ['trip', 'roll', 'rattle', 'stutter'][k] : ['roll', 'plain', 'trip', 'plain'][k]);
      add(3.5, 'hat', { v: 0.6, open: true });
      // a few bell tones in the gaps; the climax answers itself every bar
      if (dense || idx % 2 === 0) {
        bell(1.5, 2, 0.75);
        bell(5.5, idx, 0.65);
        if (dense) bell(7.5, 1, 0.55);
      }
    }

    // ---- fever: more rattle, a rim, grit on the 808, air on the choir, a bell counter-line ----
    for (const p of [1.5, 5.5]) for (let q = 0; q < 0.5; q += 0.125) add(p + q, 'hat', { v: 0.3 + q, fever: true });
    add(7.5, 'hat', { v: 0.7, open: true, fever: true });
    for (const p of [3.25, 7.75]) add(p, 'noise', { type: 'bandpass', f: 1750, q: 7, v: 0.16, len: 0.04, fever: true });
    for (const [p, len] of [[0, 2.5], [4, 2.5]]) add(p, 'v', { patch: 'growl', m: R + 12, dur: len / 2, fever: true });
    add(0, 'v', { patch: 'choir', notes: up(ch.notes), dur: 3.9, vel: 0.7, fever: true });
    for (let p = 0.5; p < 8; p += 1) bell(p, Math.floor(p) % 3, 0.45, { fever: true });
  },
};
