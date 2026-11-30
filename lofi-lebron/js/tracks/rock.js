// full court press — arena rock in A at 136 bpm; the last chorus jumps a whole step up to B.
// Overdriven guitars carry it: a riff of ringing root–fifth–octave power chords with palm-muted
// chugs in between (A5 · G5 D5 | D5 E5), doubled by a growling picked bass. The pre-chorus goes
// half-time on big ringing chords and an eighth-note bass pedal; the chorus opens up into a major
// I–V–vi–IV with a chant-like hook, a Hammond-style organ under it and open hats washing on every
// eighth. A two-bar break with a tom fill leads into a guitar solo over the verse riff, then the
// pre-chorus pushes to F# and the last chorus lands in B, ending on a bVI–bVII–I ("G, A, B!").
// Lead guitar: a driven saw that scoops into every note, with a delayed wide vibrato and the
// game's dotted-eighth echo. A row may carry a 4th element: the chord that takes over mid-bar.

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAME = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const pcOf = (s) => PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
const midiOf = (s) => {
  const [, n, o] = /^([A-G][#b]?)(\d)$/.exec(s);
  return pcOf(n) + 12 * (Number(o) + 1);
};
const fold = (n, lo, hi) => {
  while (n < lo) n += 12;
  while (n > hi) n -= 12;
  return n;
};
const QV = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], sus4: [0, 5, 7] };
/** The same voicing rule as song.js, for the chord that takes over mid-bar. */
function chordOf(sym) {
  const [, r, q] = /^([A-G][#b]?)(.*)$/.exec(sym);
  const pc = pcOf(r);
  return { root: fold(36 + pc, 33, 44), notes: [...new Set(QV[q].map((i) => fold(48 + pc + i, 53, 64)))].sort((a, b) => a - b) };
}
/** A run of rows moved up k semitones (chords and melody), renamed to section `sec`. */
function lift(rows, k, sec) {
  const chd = (c) => c && c.replace(/^[A-G][#b]?/, (r) => NAME[(pcOf(r) + k + 12) % 12]);
  const mel = (s) =>
    s.replace(/([A-G][#b]?)(\d)/g, (_, n, o) => {
      const m = pcOf(n) + 12 * (Number(o) + 1) + k;
      return NAME[m % 12] + (Math.floor(m / 12) - 1);
    });
  return rows.map(([, c, m, h]) => (h ? [sec, chd(c), mel(m), chd(h)] : [sec, chd(c), mel(m)]));
}

// verse: the singer rides on top of the riff, A mixolydian (that G natural is the riff's G5)
const VERSE = [
  ['A', 'A5', 'A4:2 C#5:2 E5:4'],
  ['A', 'D5', 'F#5:3 E5:1^2 B4:2 -:2', 'E5'],
  ['A', 'A5', 'A4:2 C#5:2 E5:2 G5:2'],
  ['A', 'D5', 'F#5:3 E5:1^2 D5:2 -:2', 'E5'],
  ['A', 'A5', 'A4:2 C#5:2 E5:3 C#5:1^2'],
  ['A', 'D5', 'D5:2 F#5:2 E5:4', 'E5'],
  ['A', 'A5', 'A5:3 G5:1^2 E5:2 C#5:2'],
  ['A', 'D5', 'D5:2 E5:2 -:3 G#5:1', 'E5'],
];
// pre-chorus, half-time: climbing, and the sus4 resolving in the melody just before the chorus
const PRE = [
  ['P', 'D', 'A4:2 D5:2 F#5:3 E5:1^2'],
  ['P', 'E', 'E5:3 B4:1 E5:2 G#5:2'],
  ['P', 'F#m', 'C#5:2 F#5:2 A5:3 G#5:1^2'],
  ['P', 'Esus4', 'A5:2 F#5:2 G#5:4', 'E'],
];
// chorus: the chant ("3 3 3-2 1" up high), answered by long notes
const CHORUS = [
  ['B', 'A', 'C#6:2 C#6:2 C#6:1 B5:1^2 A5:2'],
  ['B', 'E', 'B5:4 G#5:2 E5:2'],
  ['B', 'F#m', 'C#6:2 C#6:2 C#6:1 B5:1^2 A5:2'],
  ['B', 'D', 'A5:3 F#5:1^2 E5:2 -:2'],
  ['B', 'A', 'E5:2 A5:2 C#6:1 B5:1 A5:2'],
  ['B', 'E', 'B5:3 A5:1 G#5:2 E5:2'],
  ['B', 'D', 'D6:3 C#6:1^2 B5:2 A5:2'],
  ['B', 'E', 'B5:6* -:2'],
];
// the guitar solo, over the verse riff: pentatonic licks, the densest part of the chart
const SOLO = [
  ['C', 'A5', 'E5:1 A5:1 C#6:2 B5:1 A5:1 E5:2'],
  ['C', 'D5', 'F#5:1 A5:1 D6:2 B5:1 G#5:1 E5:2', 'E5'],
  ['C', 'A5', 'A5:1 B5:1 C#6:1 E6:3 C#6:2'],
  ['C', 'D5', 'D6:3 C#6:1^2 B5:2 G#5:2', 'E5'],
  ['C', 'A5', 'E6:2 C#6:1 A5:1 E6:2 C#6:1 A5:1^2'],
  ['C', 'D5', 'D6:1 B5:1 A5:1 F#5:1 G#5:3 B5:1', 'E5'],
  ['C', 'A5', 'C#6:1 E6:1 C#6:1 A5:1 E5:2 G5:1 A5:1'],
  ['C', 'D5', 'D6:2 E6:6*', 'E5'],
];

const SHEET = [
  ['intro', 'D', ''], ['intro', 'Esus4', ''],
  ...VERSE,
  ...PRE,
  ...CHORUS,
  ['break', 'D', 'F#5:2 A5:2 D6:4'],
  ['break', 'E', 'C#6:3 B5:1^2 G#5:2 E5:2'],
  ...SOLO,
  ...PRE.slice(0, 3),
  ['P', 'Esus4', 'A5:2 B5:2 A#5:4', 'F#'], // the push to F#: V of the new key
  ...lift(CHORUS, 2, 'B2'),
  ['outro', 'G', 'B5:2 D6:2 E6:2 C#6:2', 'A'],
  ['outro', 'B', 'B5:8*'],
];

// the riff, per bar: [slot, guitar root, H ringing hit | h short hit | M palm mute, beats]
const RIFF = {
  a: [[0, 'A2', 'H', 1.35], [3, 'A2', 'M'], [3.5, 'A2', 'M'], [4, 'A2', 'h', 0.4], [5, 'A2', 'M'], [5.5, 'G2', 'h', 0.4], [6.5, 'D3', 'H', 0.7]],
  b: [[0, 'D3', 'H', 0.9], [2, 'D3', 'M'], [2.5, 'D3', 'M'], [3, 'E3', 'H', 1.4], [6, 'E3', 'M'], [6.5, 'E3', 'M'], [7, 'E3', 'M'], [7.5, 'E3', 'M']],
  c: [[0, 'D3', 'H', 0.9], [2, 'E3', 'H', 0.9], [4, 'E3', 'M'], [4.5, 'E3', 'M'], [5, 'E3', 'M'], [5.5, 'E3', 'M'], [6, 'E3', 'M'], [6.5, 'E3', 'M'], [7, 'E3', 'M'], [7.5, 'E3', 'M']],
};
const RIFF_KICKS = { a: [0, 4, 5.5], b: [0, 3, 4], c: [0, 4, 5, 6, 7] };
// the chorus strum: big hits on 1 and 3, chugs, and pushes on the "and" of 2 and 4
const STRUM = [[0, 'H', 1.4], [2, 'M'], [2.5, 'M'], [3, 'h', 0.45], [4, 'H', 1.4], [6, 'M'], [6.5, 'M'], [7, 'h', 0.45]];

const gRoot = (c) => fold(c.root + 12, 40, 51); // where a guitarist plays the power chord (E2–D#3)
const bRoot = (g) => fold(g, 33, 44); // the bass under it (A1–G#2)

export default {
  id: 'rock',
  name: 'full court press',
  genre: 'arena rock',
  bpm: 136,
  swing: 0.5,
  kit: 'disco',
  kitDef: {
    kick: [128, 46, 0.075, 0.34, 0.62, 'sine'], // deep, with a beater click added from arrange()
    snare: [['bandpass', 1900, 0.55, 0.64, 0.3, false], [195, 155, 0.36]], // fat, with a long ring of noise
    hat: [7200, 0.15, 0.045, 0.38],
  },
  trim: 0.8,
  keys: 'rkRing',
  bass: 'rkBass',
  lead: 'rkLead',
  patches: {
    // rhythm guitar: two detuned saws clipped hard, thinned below 280 Hz, a speaker-cab roll-off and a pick
    rkGtr: { wave: 'sawtooth', n: 2, det: 9, drive: 0.75, hp: [280, 0.8], lp: [6000, 4000, 0.9], env: [0.003, 0.45, 0.5, 0.12], gain: 0.036, chiff: [0.018, 2600, 0.018] },
    // palm-muted chug: one saw, darker and choked off fast
    rkMute: { wave: 'sawtooth', drive: 0.8, hp: [160, 0.7], lp: [1700, 700, 1.4], env: [0.002, 0.07, 0.2, 0.05], gain: 0.048, chiff: [0.012, 1800, 0.012] },
    // the same guitar left to ring (the held intro and final chords)
    rkRing: { wave: 'sawtooth', n: 2, det: 9, drive: 0.75, hp: [280, 0.8], lp: [5600, 3600, 0.9], env: [0.004, 1.6, 0.4, 0.8], gain: 0.03, chiff: [0.018, 2600, 0.018] },
    // a second guitar an octave up (fever, and the last chorus)
    rkHi: { wave: 'sawtooth', drive: 0.7, hp: [500, 0.7], lp: [5000, 3200, 1], env: [0.003, 0.35, 0.45, 0.12], gain: 0.02 },
    // picked bass: a clean saw with a resonant filter snap ("growl"), no distortion so the low end stays tight
    rkBass: { wave: 'sawtooth', lp: [1300, 380, 3.2], env: [0.004, 0.16, 0.7, 0.06], gain: 0.2, chiff: [0.025, 900, 0.015] },
    // tonewheel organ: 8' + 4' + 2 2/3' drawbars, a touch of grit, and a Leslie-ish pitch wobble
    rkOrgan: { wave: 'sine', parts: [[2, 0.5], [3, 0.32]], drive: 0.12, lp: [3200, 3200, 0.5], env: [0.025, 0.2, 0.9, 0.18], gain: 0.035, vib: [6.6, 9] },
    // lead guitar: a driven saw that scoops up into each note, sings with a delayed wide vibrato, echoes
    rkLead: { wave: 'sawtooth', drive: 0.6, hp: [280, 0.7], lp: [3800, 2900, 1.5], env: [0.004, 0.4, 0.72, 0.22], gain: 0.06, vib: [5.6, 22], bend: [-70, 0.05], chiff: [0.03, 2800, 0.02], echo: 0.3 },
  },
  tone: 11000,
  crackle: 0,
  theme: 'arena',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, tr }) {
    const h = tr.sheet[bar][3];
    const half = h ? chordOf(h) : null;
    const at = (p) => (half && p >= 4 ? half : ch);
    let end = bar;
    while (tr.rows[end + 1]?.sec === sec) end++;
    const lastOfSec = end === bar;
    const F = { fever: true };

    // ---- drums
    const kick = (p, v = 1, o = {}) => {
      add(p, 'kick', { v, ...o });
      add(p, 'noise', { type: 'bandpass', f: 3000, q: 1.1, v: 0.045 * v, len: 0.014, ...o }); // beater
    };
    const snare = (p, v = 1, o = {}) => add(p, 'snare', { v, ...o });
    const hat = (p, v, open = false, o = {}) => add(p, 'hat', { v, open, ...o });
    const crash = (p, v = 1, o = {}) => add(p, 'noise', { type: 'highpass', f: 4300, q: 0.5, v: 0.16 * v, len: 1.9, ...o });
    const tom = (p, f, v = 1) => {
      add(p, 'slide', { wave: 'sine', f0: f * 1.5, f1: f, sweep: 0.05, len: 0.42, v: 0.42 * v });
      add(p, 'noise', { type: 'bandpass', f: Math.min(f * 7, 4000), q: 0.9, v: 0.07 * v, len: 0.04 });
    };
    const tamb = (p, v = 1) => add(p, 'noise', { type: 'bandpass', f: 8800, q: 1.4, v: 0.06 * v, len: 0.1, fever: true });
    /** A fill down the toms over the last two beats: snare, snare, high, high, mid, mid, floor, floor. */
    const fill = (v = 1) => {
      snare(4, 0.7 * v);
      snare(4.5, 0.8 * v);
      [[5, 240], [5.5, 240], [6, 175], [6.5, 175], [7, 118], [7.5, 118]].forEach(([p, f], i) => tom(p, f, (0.8 + i * 0.04) * v));
      kick(4, 0.9);
      kick(6, 0.9);
    };

    // ---- guitars, bass, organ
    const gtr = (p, r, kind, beats = 0.4, vel = 1, o = {}) => {
      if (kind === 'M') add(p, 'v', { patch: 'rkMute', notes: [r, r + 7], dur: 0.1, vel, ...o });
      else add(p, 'v', { patch: 'rkGtr', notes: [r, r + 7, r + 12], dur: beats, vel, strum: kind === 'H' ? 1 : 0, ...o });
    };
    const hi = (p, r, beats, o = F) => add(p, 'v', { patch: 'rkHi', notes: [r + 12, r + 19], dur: beats, ...o });
    const bass = (p, m, beats, vel = 1, o = {}) => add(p, 'v', { patch: 'rkBass', m, dur: beats, vel, ...o });
    const organ = (vel = 1, o = {}, at3 = false) => {
      if (!half) return add(0, 'v', { patch: 'rkOrgan', notes: ch.notes, dur: 3.9, vel, ...o });
      const s = at3 ? 3 : 4; // the riff changes chord on the "and" of 2
      add(0, 'v', { patch: 'rkOrgan', notes: ch.notes, dur: s / 2 - 0.05, vel, ...o });
      add(s, 'v', { patch: 'rkOrgan', notes: half.notes, dur: (8 - s) / 2 - 0.1, vel, ...o });
    };

    // ---- verse and solo: the riff
    if (sec === 'A' || sec === 'C') {
      const solo = sec === 'C';
      const key = lastOfSec ? 'c' : idx % 2 ? 'b' : 'a';
      for (const [p, n, kind, beats] of RIFF[key]) {
        const r = midiOf(n);
        gtr(p, r, kind, beats, solo ? 0.85 : 1);
        if (kind !== 'M') hi(p, r, beats);
        if (kind === 'M' && p % 1) continue; // the bass skips the sixteenth chugs
        bass(p, bRoot(r), kind === 'M' ? 0.22 : Math.max(0.3, beats - 0.1), kind === 'M' ? 0.75 : 1);
      }
      for (const p of RIFF_KICKS[key]) kick(p, p === 0 ? 1 : 0.85);
      snare(2);
      if (key === 'c') [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5].forEach((p, i) => snare(p, 0.3 + i * 0.09));
      else snare(6);
      const hats = key === 'c' ? 4 : 8;
      for (let p = 0; p < hats; p++) hat(p, solo ? (p % 2 ? 0.55 : 0.8) : p % 2 ? 0.45 : 0.75, solo && p % 2 === 1);
      if (idx === 0 || (solo && idx === 4)) crash(0);
      organ(0.75, solo ? {} : F, true);
      for (const p of [2, 6]) tamb(p);
      return;
    }

    // ---- pre-chorus: half-time, ringing chords over an eighth-note bass pedal
    if (sec === 'P') {
      if (!lastOfSec) {
        gtr(0, gRoot(ch), 'H', 3.8);
        hi(0, gRoot(ch), 3.8);
        for (let p = 0; p < 8; p++) bass(p, ch.root, 0.4, p % 2 ? 0.75 : 0.95);
        kick(0);
        kick(5, 0.8);
        snare(4);
        for (let p = 0; p < 8; p += idx === 2 ? 1 : 2) hat(p, p % 2 ? 0.4 : 0.6, p === 6 && idx < 2);
        if (idx === 0) crash(0, 0.8);
        organ(0.7, F);
        tamb(4);
      } else {
        // the last bar: two chords and a snare roll into the chorus
        const c2 = half;
        gtr(0, gRoot(ch), 'H', 1.9);
        gtr(4, gRoot(c2), 'H', 1.9);
        hi(0, gRoot(ch), 1.9);
        hi(4, gRoot(c2), 1.9);
        for (let p = 0; p < 8; p++) bass(p, at(p).root, 0.4, p % 2 ? 0.75 : 0.95);
        kick(0);
        snare(2, 0.8);
        hat(0, 0.6);
        hat(1, 0.4);
        hat(2, 0.6);
        hat(3, 0.4);
        [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5].forEach((p, i) => snare(p, 0.35 + i * 0.09));
        kick(4, 0.8);
        kick(6, 0.8);
        organ(0.7, F);
      }
      return;
    }

    // ---- chorus (and the last chorus, a step up)
    if (sec === 'B' || sec === 'B2') {
      const big = sec === 'B2';
      if (lastOfSec) {
        // let the chord ring over the fill
        gtr(0, gRoot(ch), 'H', 3.9);
        hi(0, gRoot(ch), 3.9, big ? {} : F);
        bass(0, ch.root, 1.9);
        for (const p of [4, 5, 6, 7]) bass(p, ch.root, 0.4, 0.9);
        kick(0);
        snare(2);
        hat(0, 0.6, true);
        hat(1, 0.4, true);
        hat(2, 0.6, true);
        hat(3, 0.4, true);
        fill(big ? 1.05 : 1);
        crash(0, 0.8, F);
      } else {
        for (const [p, kind, beats] of STRUM) {
          const r = gRoot(at(p));
          gtr(p, r, kind, beats, kind === 'M' ? 0.8 : 1);
          if (kind !== 'M') hi(p, r, beats, big ? {} : F);
        }
        for (let p = 0; p < 8; p++) bass(p, at(p).root, 0.4, p % 2 ? 0.8 : 1);
        for (const p of [0, 3, 4, 7]) kick(p, p % 4 ? 0.85 : 1);
        snare(2);
        snare(6);
        for (let p = 0; p < 8; p++) hat(p, p % 2 ? 0.4 : 0.6, true);
        if (idx % 4 === 0) crash(0);
        else crash(0, 0.8, F);
      }
      organ(1);
      for (let p = 0; p < 8; p++) tamb(p, p % 2 ? 0.6 : 1);
      return;
    }

    // ---- break: one ringing chord, then a fill down the toms with a riser into the solo
    if (sec === 'break') {
      gtr(0, gRoot(ch), 'H', idx === 0 ? 3.9 : 1.9);
      hi(0, gRoot(ch), idx === 0 ? 3.9 : 1.9);
      bass(0, ch.root, idx === 0 ? 3.6 : 1.8);
      organ(0.8);
      kick(0);
      if (idx === 0) {
        crash(0);
        for (let p = 2; p < 8; p += 2) hat(p, 0.45);
      } else {
        hat(2, 0.45);
        [[4, 260], [4.5, 240], [5, 210], [5.5, 185], [6, 160], [6.5, 140], [7, 118], [7.5, 100]].forEach(([p, f], i) => tom(p, f, 0.7 + i * 0.05));
        kick(6, 0.8);
        for (let i = 0; i < 8; i++) add(4 + i / 2, 'noise', { type: 'bandpass', f: 900 * 1.32 ** i, q: 1.4, v: 0.02 + i * 0.008, len: 0.14 });
        for (let p = 4; p < 8; p += 0.5) tamb(p, 0.8);
      }
      return;
    }

    // ---- outro: bVI and bVII hits, a fill, and the band lands on the final chord together
    if (sec === 'outro') {
      const c2 = half ?? ch;
      gtr(0, gRoot(ch), 'H', 1.9);
      gtr(4, gRoot(c2), 'H', 1.5);
      hi(0, gRoot(ch), 1.9, {});
      hi(4, gRoot(c2), 1.5, {});
      bass(0, ch.root, 1.8);
      bass(4, c2.root, 1.4);
      organ(1);
      crash(0);
      crash(4, 0.9);
      kick(0);
      kick(4);
      snare(2, 0.8);
      [[6, 240], [6.5, 190], [7, 140], [7.5, 105]].forEach(([p, f], i) => tom(p, f, 0.85 + i * 0.05));
      snare(6, 0.6);
      // the final downbeat (the game holds the chord and the bass there): a crash and the power chord
      const fin = tr.rows[bar + 1]?.ch;
      if (fin) {
        crash(8, 1.1);
        gtr(8, gRoot(fin), 'H', 5);
        hi(8, gRoot(fin), 4, {});
      }
    }
  },
};
