// blacktop cypher — 90s boom bap in G minor. A hard kick and a cracking snare on 2 and 4,
// swung hats, a chopped jazz-piano loop, a round bass that walks, and a two-horn riff on top.
// Main loop i–bVI–iv–V (Gm9 Ebmaj9 Cm9 D7b9); the B section walks down the circle of fifths.

// ---- the sheet -----------------------------------------------------------------
const A = [
  ['A', 'Gm9', 'D5:2 G5:2 A5:1 Bb5:1^2 A5:2'],
  ['A', 'Ebmaj9', 'G5:3 F5:1^2 D5:4'],
  ['A', 'Cm9', 'Eb5:2 G5:2 Bb5:1 C6:1^2 Bb5:2'],
  ['A', 'D7b9', 'A5:4 F#5:2 Eb5:2'],
  ['A', 'Gm9', 'D5:2 G5:2 A5:1 Bb5:1^2 D6:2'],
  ['A', 'Ebmaj9', 'C6:3 Bb5:1^2 G5:2 D5:2'],
  ['A', 'Cm9', 'Eb5:1 G5:1^2 Bb5:2 C6:2 A5:2'],
  ['A', 'D7b9', 'F#5:6* A5:2'],
];
const B = [
  ['B', 'Cm9', 'G5:1 Bb5:3^2 C6:1 D6:1 Eb6:2'],
  ['B', 'F13', 'D6:4 C6:1 A5:1^2 G5:2'],
  ['B', 'Bbmaj9', 'F5:1 A5:3^2 Bb5:1 C6:1 D6:2'],
  ['B', 'Ebmaj9', 'C6:4 Bb5:1 G5:1^2 F5:2'],
  ['B', 'Am7b5', 'Eb5:1 G5:3^2 A5:1 C6:1 Eb6:2'],
  ['B', 'D7b9', 'D6:2 C6:1 A5:1^2 F#5:2 D5:1 F#5:1'],
  ['B', 'Gm9', 'G5:1 Bb5:1^2 D6:2 C6:1 A5:1 Bb5:2'],
  ['B', 'Gm9', 'G5:6* A5:2'],
];
const HOOK = 'G5:1 Bb5:1^2 D6:2 C6:1 Bb5:1 G5:1 F5:1';
const C = [
  ['C', 'Gm9', HOOK],
  ['C', 'Ebmaj9', 'G5:2 Bb5:1 G5:1^2 Eb6:2 D6:1 Bb5:1'],
  ['C', 'Cm9', 'G5:1 Bb5:1^2 Eb6:2 D6:1 C6:1 Bb5:1 G5:1'],
  ['C', 'D7b9', 'F#5:1 A5:1^2 C6:1 Eb6:1 D6:4'],
  ['C', 'Gm9', HOOK],
  ['C', 'Ebmaj9', 'G5:2 Bb5:2 D6:1 Eb6:1^2 D6:1 Bb5:1'],
  ['C', 'Cm9', 'C6:1 Bb5:1^2 G5:1 Bb5:1 C6:1 D6:1 Eb6:2'],
  ['C', 'D7b9', 'D6:6* C6:2'],
];
const SHEET = [
  ['intro', 'Cm9', ''], ['intro', 'D7b9', ''],
  ...A,
  ...B,
  ['break', 'Ebmaj9', 'Bb5:4 G5:2 F5:2'],
  ['break', 'D7b9', 'A5:4* -:2 D5:1 F#5:1^2'],
  ...C,
  ['outro', 'Cm9', 'Eb6:2 D6:1 C6:1^2 Bb5:2 A5:2'],
  ['outro', 'Gm9', 'G5:8*'],
];

// ---- the bass ------------------------------------------------------------------
// [slot, semitones from the root ('app' = a half step under the next bar's root), beats, velocity]
const LOOP_BASS = [
  [[0, 0, 1.4, 1], [3.5, 0, 0.45, 0.85], [5, -2, 0.5, 0.9], [7, 'app', 0.45, 0.8]], // Gm9: G . . G F . D
  [[0, 0, 0.85, 1], [1, 0, 0.35, 0.75], [3, -5, 0.45, 0.85], [5, -1, 0.5, 0.9], [7, 'app', 0.45, 0.8]], // Ebmaj9
  [[0, 0, 1.4, 1], [3.5, 0, 0.45, 0.85], [5, 3, 0.5, 0.9], [7, 'app', 0.45, 0.8]], // Cm9
  [[0, 0, 0.85, 1], [1, 12, 0.35, 0.75], [3, 10, 0.45, 0.85], [5, 7, 0.5, 0.9], [7, 'app', 0.45, 0.8]], // D7b9
];
// B walks in quarters down the circle: one row of MIDI notes per bar
const WALK = [
  [36, 38, 39, 40], [41, 39, 36, 35], [34, 38, 41, 38], [39, 38, 36, 34],
  [33, 36, 39, 37], [38, 42, 45, 44], [43, 41, 38, 42], [43, 38, 41, 40],
];
const lift = (m) => (m < 33 ? m + 12 : m); // nothing under A1

export default {
  id: 'boombap',
  name: 'blacktop cypher',
  genre: 'boom bap',
  bpm: 92,
  swing: 0.58,
  kit: 'lofi',
  kitDef: {
    kick: [190, 47, 0.06, 0.32, 0.8, 'sine'], // fast sweep = punch, long sine tail = boom
    snare: [['bandpass', 2100, 0.65, 0.7, 0.2, false], [205, 165, 0.38]], // a fat crack
    hat: [6200, 0.22, 0.04, 0.24],
  },
  trim: 0.9,
  keys: 'bkeys',
  bass: 'bbass',
  lead: 'bhorn',
  patches: {
    // two horns in unison (trumpet + tenor, a hair out of tune), off a dusty record
    bhorn: { wave: 'sawtooth', n: 2, det: 9, lp: [2800, 1250, 2.2], env: [0.025, 0.16, 0.72, 0.1], gain: 0.095, vib: [5.2, 11], echo: 0.14, wob: true },
    // a chopped jazz-piano stab: bright FM attack that dies into a dusty body
    bkeys: { wave: 'triangle', fm: [2, 1.5, 0.1], lp: [4200, 1500, 0.7], env: [0.003, 0.3, 0.3, 0.22], gain: 0.095, wob: true },
    // deep and round, with a little pluck on the front
    bbass: { wave: 'triangle', lp: [800, 340, 1.2], env: [0.006, 0.28, 0.6, 0.09], gain: 0.24, bus: 'duck' },
    // fever: a horn-section hit
    bstab: { wave: 'sawtooth', n: 3, det: 12, lp: [2400, 900, 1], env: [0.012, 0.12, 0.45, 0.08], gain: 0.018 },
  },
  tone: 10000,
  crackle: 0.05,
  theme: 'street',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const next = tr.rows[bar + 1]?.ch ?? ch;
    const R = ch.root;
    const app = next.root - 1 >= 33 ? next.root - 1 : next.root + 1;
    const even = idx % 2 === 0;
    const F = { fever: true };

    const kick = (p, v = 1, o = {}) => {
      add(p, 'kick', { v, ...o });
      add(p, 'noise', { type: 'bandpass', f: 3200, q: 0.9, v: 0.09 * v, len: 0.014, ...o }); // the beater click
    };
    const snare = (p, v = 1, o = {}) => {
      add(p, 'snare', { v, ...o });
      if (v > 0.5) add(p, 'noise', { type: 'highpass', f: 5200, q: 0.6, v: 0.13 * v, len: 0.07, ...o }); // the crack on top
    };
    const hat = (p, v, open = false, o = {}) => add(p, 'hat', { v, open, ...o });
    const keys = (p, notes, dur, vel = 1, o = {}) => add(p, 'v', { patch: 'bkeys', notes, dur, vel, strum: 1, ...o });
    const bass = (p, m, dur, vel = 1, o = {}) => add(p, 'v', { patch: 'bbass', m: lift(m), dur, vel, ...o });
    const scratch = (p, o = {}) => {
      // a baby scratch: the record pushed forward, then dragged back
      add(p, 'slide', { wave: 'sawtooth', f0: 230, f1: 880, sweep: 0.07, len: 0.08, v: 0.05, ...o });
      add(p, 'noise', { type: 'bandpass', f: 1500, q: 2.5, v: 0.08, len: 0.08, ...o });
      add(p + 0.5, 'slide', { wave: 'sawtooth', f0: 940, f1: 210, sweep: 0.09, len: 0.1, v: 0.05, ...o });
      add(p + 0.5, 'noise', { type: 'bandpass', f: 900, q: 2.5, v: 0.08, len: 0.1, ...o });
    };

    // ---- the break: the loop on its own, then a fill and a scratch back into the beat
    if (sec === 'break') {
      keys(0, ch.notes, 3.6, 0.9);
      bass(0, R, 3.2, 0.75);
      for (let p = 0; p < 8; p += 2) hat(p, 0.55);
      if (idx === 0) {
        hat(4, 0.4, true);
        scratch(6);
      } else {
        kick(0, 0.9);
        snare(5, 0.45);
        snare(6, 0.75);
        snare(6.5, 0.6);
        snare(7, 0.9);
        kick(7, 0.8);
        snare(7.5, 1);
      }
      return;
    }

    // ---- drums: kick, cracking snare on 2 and 4, swung hats, ghost notes
    const kicks = even ? [0, 3.5, 5] : [0, 1, 5];
    if (sec === 'C' && idx % 4 === 3) kicks.push(7.5);
    for (const p of kicks) kick(p, p === 0 ? 1 : 0.85);
    snare(2, 1);
    snare(6, 1);
    const busy = sec !== 'A' || idx >= 4;
    if (busy) {
      if (even) snare(7.5, 0.22);
      else {
        snare(2.5, 0.18);
        snare(4.5, 0.2);
      }
    }
    for (let p = 0; p < 8; p++) {
      const open = p === 7 && idx % 4 === 3;
      hat(p, p % 2 ? 0.55 : 0.85, open);
    }
    if (busy) hat(even ? 3.5 : 7.5, 0.32);
    if (sec === 'C') hat(5.5, 0.3);
    if ((sec === 'B' || sec === 'C') && idx === 0) hat(0, 1, true);

    // ---- bass
    if (sec === 'B') {
      WALK[idx % 8].forEach((m, i) => bass(i * 2, m, 0.75, i ? 0.82 : 0.95));
      if (!even) bass(5, WALK[idx % 8][2], 0.25, 0.5); // a ghosted skip note
    } else if (sec === 'outro') {
      bass(0, R, 1.4);
      bass(3.5, R, 0.45, 0.85);
      bass(5, R + 7, 0.5, 0.9);
      bass(7, app, 0.45, 0.8);
    } else {
      for (const [p, iv, d, v] of LOOP_BASS[idx % 4]) bass(p, iv === 'app' ? app : R + iv, d, v);
    }

    // ---- keys: a chopped piano loop (jazz "Charleston" comping in B)
    const inv = [...ch.notes.slice(1), ch.notes[0] + 12];
    if (sec === 'B') {
      keys(0, ch.notes, 1.3, 0.95);
      keys(3, inv, 0.8, 0.75);
      if (!even) keys(6.5, ch.notes, 0.3, 0.55);
    } else if (even) {
      if (idx === 0 || sec === 'outro') keys(0, ch.notes, 1.25, 1);
      keys(1.5, inv, 0.35, 0.7);
      keys(3, ch.notes, 0.5, 0.85);
      if (sec === 'C') keys(4.5, inv, 0.3, 0.6);
    } else {
      keys(0, ch.notes, 0.6, 0.95);
      keys(1.5, inv, 0.35, 0.7);
      keys(4, ch.notes, 1.0, 0.85);
      // the push: the next chord lands early, on the "and" of 4 (the next bar then skips its downbeat)
      if (tr.rows[bar + 1]?.sec === sec) keys(7, next.notes, 1.4, 0.9);
    }
    if (sec === 'C' && even) keys(0, up(ch.notes), 0.5, 0.3); // brighter octave in the hook

    // ---- fever: shaker, claps on the snare, horn-section hits and a scratch
    for (let p = 0; p < 8; p += 0.5) add(p, 'noise', { type: 'highpass', f: 7500, q: 0.7, v: p % 1 ? 0.045 : 0.075, len: 0.035, ...F });
    for (const p of [2, 6]) {
      // a hand clap layered on the snare (three quick bursts, quieter than the shared clap)
      add(p, 'noise', { type: 'bandpass', f: 1300, q: 1, v: 0.26, len: 0.02, ...F });
      add(p + 0.035, 'noise', { type: 'bandpass', f: 1300, q: 1, v: 0.26, len: 0.02, ...F });
      add(p + 0.07, 'noise', { type: 'bandpass', f: 1250, q: 1, v: 0.26, len: 0.12, ...F });
    }
    if (sec === 'C' || sec === 'outro') {
      add(even ? 0 : 7, 'v', { patch: 'bstab', notes: up(even ? ch.notes : next.notes), dur: 0.3, ...F });
      if (!even) add(3, 'v', { patch: 'bstab', notes: up(ch.notes), dur: 0.2, vel: 0.8, ...F });
    }
    if (idx % 4 === 3) scratch(6, F);
    if (!even && !kicks.includes(7.5)) kick(7.5, 0.6, F);
  },
};
