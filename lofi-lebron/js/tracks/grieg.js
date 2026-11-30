// mountain king — Edvard Grieg, "In the Hall of the Mountain King" from Peer Gynt (1875), public domain.
// Moved from B minor down to A minor so the tune and its answer a fifth higher both sit in the lead's
// range (A4 to E6). The original creeps from a tiptoe to a frenzy by speeding up; the tempo here is fixed,
// so the build comes from the orchestra instead, one statement of the 8-bar theme at a time:
//   A  pizzicato cellos and basses doubling a reedy bassoon-ish lead, a soft horn pedal
//   B  + the string section: cellos take up the bow an octave under the tune, held chords, timpani stir
//   C  + horns an octave under the tune, flutes an octave over it, bass drum and cymbals
//   D  the whole orchestra: brass with a scoop, bowed basses, off-beat chords, timpani on every beat
// with a quiet interlude in the middle (the theme slowed to quarter notes over trembling strings and
// a timpani roll) and the big hammered chords at the end. A row may carry a 4th element: the chord
// that takes over on beat 3.

const NAME = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pcOf = (s) => PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
const IV = { '': [0, 4, 7], m: [0, 3, 7], 7: [4, 7, 10], m7: [3, 7, 10] };
const fold = (n, lo, hi) => {
  while (n < lo) n += 12;
  while (n > hi) n -= 12;
  return n;
};
/** The same voicing rule as song.js, for the chord that takes over on beat 3. */
function chordOf(sym) {
  const [, r, q] = /^([A-G][#b]?)(.*)$/.exec(sym);
  const pc = pcOf(r);
  return { root: fold(36 + pc, 33, 44), notes: [...new Set(IV[q].map((i) => fold(48 + pc + i, 53, 64)))].sort((a, b) => a - b) };
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// ---- the tune -----------------------------------------------------------------------------------
// The theme, bar by bar: [chord, melody, chord from beat 3]. In scale steps of A minor:
//   1 2 b3 4 5 b3 5 | #4 2 #4, 4 b2 4 | 1 2 b3 4 5 b3 5 8 | b7 5 b3 5 b7 —
// (B minor in the original: B C# D E F# D F# | E# C# E#, E C E | B C# D E F# D F# B | A F# D F# A —).
const TUNE = [
  ['Am', 'A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:2'],
  ['B7', 'D#5:1 B4:1 D#5:2 D5:1 Bb4:1 D5:2', 'Bb'], // over V/V, then the Neapolitan
  ['Am', 'A4:1 B4:1 C5:1 D5:1 E5:1 C5:1 E5:1 A5:1'],
  ['Am7', 'G5:1 E5:1 C5:1 E5:1 G5:4'],
];
/** A melody moved up k semitones, spelled with sharps (a fifth up: Bb -> F, D# -> A#). */
const lift = (mel, k) =>
  mel.replace(/([A-G][#b]?)(\d)/g, (_, n, o) => {
    const m = pcOf(n) + 12 * (Number(o) + 1) + k;
    return NAME[m % 12] + (Math.floor(m / 12) - 1);
  });
/** A chord symbol moved up k semitones ('B7' -> 'F#7'). */
const liftChord = (sym, k) => sym.replace(/^[A-G][#b]?/, (r) => NAME[(pcOf(r) + k + 12) % 12]);
/** Let the off-beat notes that start on the given eighths into the medium chart. */
const ease = (mel, at) => {
  let p = 0;
  return mel
    .split(' ')
    .map((tok) => {
      const out = at.includes(p) ? tok + '^2' : tok;
      p += Number(tok.split(':')[1]);
      return out;
    })
    .join(' ');
};
/**
 * One statement of the theme: four bars in A minor, then the answer a fifth higher (in E minor).
 * `marks` lists, for each of the 8 bars, the off-beats that go into the medium chart; `crown` crowns the last hold.
 */
function theme(sec, marks, crown = false) {
  const bars = [...TUNE, ...TUNE.map(([c, mel, h]) => [liftChord(c, 7), lift(mel, 7), h && liftChord(h, 7)])];
  return bars.map(([c, mel, h], i) => {
    let m = ease(mel, marks[i]);
    if (crown && i === 7) m += '*';
    return h ? [sec, c, m, h] : [sec, c, m];
  });
}
// the medium chart builds: a few off-beats in the tiptoe, about two thirds of them by the end
const EASE = {
  A: [[5], [], [7], [3], [5], [], [7], [3]],
  B: [[5], [1], [3, 7], [3], [5], [1], [3, 7], [3]],
  C: [[1, 5], [1], [1, 7], [3], [1, 5], [1], [1, 7], [3]],
  D: [[1, 5], [1, 5], [1, 5, 7], [3], [1, 5], [1, 5], [1, 5, 7], [3]],
};

const SHEET = [
  ['intro', 'A5', ''], ['intro', 'Am', ''],
  ...theme('A', EASE.A),
  ...theme('B', EASE.B, true),
  // the interlude: the head of the theme slowed to quarter notes, sliding down onto the Neapolitan
  ['break', 'Am', 'A4:2 B4:2 C5:2 D5:2'],
  ['break', 'Am', 'E5:2 C5:2 E5:4'],
  ['break', 'B7', 'D#5:2 B4:2 D#5:4'],
  ['break', 'Bb', 'D5:2 Bb4:2 D5:4*'],
  ...theme('C', EASE.C, true),
  ...theme('D', EASE.D, true),
  // the hammered chords: i, i, bVI-V, V ... i
  ['coda', 'Am', 'A5:2 -:2 A5:2 -:2'],
  ['coda', 'Am', 'A5:2 A5:2 A5:2 A5:2'],
  ['coda', 'F', 'C6:2 C6:2 B5:2 B5:2', 'E7'],
  ['coda', 'E7', 'B5:2 -:2 G#5:2 -:2'],
  ['outro', 'Am', 'A5:8*'],
];

export default {
  id: 'grieg',
  name: 'mountain king',
  genre: 'orchestral · grieg',
  bpm: 138,
  swing: 0.5,
  kit: 'disco',
  kitDef: {
    kick: [78, 40, 0.14, 0.7, 0.52, 'sine'], // gran cassa: a long, soft boom
    snare: [['bandpass', 3200, 0.6, 0.36, 0.13, false], [200, 175, 0.16]], // a field drum, snares on
    hat: [8500, 0.1, 0.03, 0.25], // only the count-in: a dry tick
  },
  trim: 0.84,
  keys: 'grHorn',
  bass: 'grCb',
  lead: 'grReed',
  patches: {
    // the lead: a reedy, nasal double reed — a narrow pulse, thinned below and rounded above, a breath on the attack
    grReed: { wave: 'square', duty: 0.2, lp: [3400, 2200, 1.6], hp: [260, 0.7], env: [0.012, 0.1, 0.72, 0.08], gain: 0.135, vib: [5.2, 8], chiff: [0.018, 1400, 0.03], echo: 0.1 },
    // pizzicato: a plucked string and its octave, gone in a third of a second
    grPizz: { wave: 'triangle', parts: [[2, 0.3]], lp: [2200, 600, 0.8], env: [0.002, 0.25, 0.02, 0.06], gain: 0.26, chiff: [0.05, 900, 0.015] },
    // the string section: detuned saws, a slow bow and a hiss of rosin
    grStr: { wave: 'sawtooth', n: 2, det: 11, lp: [1500, 2600, 0.6], hp: [150, 0.6], env: [0.2, 0.2, 0.9, 0.25], gain: 0.018, wob: true, chiff: [0.008, 2600, 0.12] },
    // strings bowing short and hard (marcato eighths, off-beat chords)
    grStrM: { wave: 'sawtooth', n: 2, det: 9, lp: [3000, 1700, 0.8], hp: [180, 0.6], env: [0.008, 0.12, 0.45, 0.08], gain: 0.03, chiff: [0.015, 3000, 0.03] },
    // bowed basses: the low pedal and the held notes of the intro and the last bar
    grCb: { wave: 'sawtooth', n: 2, det: 6, lp: [520, 420, 0.7], env: [0.06, 0.2, 0.85, 0.3], gain: 0.13, chiff: [0.02, 500, 0.08] },
    // french horns: dark and round, a small scoop into each note
    grHorn: { wave: 'sawtooth', n: 2, det: 5, lp: [700, 1300, 1], env: [0.05, 0.25, 0.85, 0.2], gain: 0.05, bend: [-30, 0.07] },
    // the brass at full blast: brighter, a bigger scoop and a little growl
    grBrass: { wave: 'sawtooth', n: 2, det: 6, lp: [2600, 1500, 1.3], env: [0.02, 0.18, 0.75, 0.15], gain: 0.045, bend: [-60, 0.06], drive: 0.25 },
    // flutes an octave over the tune: nearly pure, breathy
    grFlute: { wave: 'triangle', lp: [5000, 4000, 0.5], env: [0.02, 0.1, 0.85, 0.08], gain: 0.04, vib: [5.5, 9], chiff: [0.012, 5000, 0.04] },
    // glockenspiel (fever): a struck bar and its out-of-tune overtone, ringing out
    grGlock: { wave: 'sine', parts: [[2.76, 0.3]], env: [0.001, 0.45, 0.0001, 0.15], gain: 0.05, echo: 0.2 },
  },
  tone: 9500,
  crackle: 0,
  theme: 'storm',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const h = tr.sheet[bar][3];
    const half = h ? chordOf(h) : null;
    const at = (p) => (half && p >= 4 ? half : ch); // the chord sounding at a slot
    const halves = half ? [[0, ch, 1.95], [4, half, 1.95]] : [[0, ch, 3.9]];
    const mel = tr.melody.filter((n) => n.bar === bar).map((n) => ({ p: n.slot - bar * 8, m: n.midi, len: n.len }));
    const isTheme = sec === 'A' || sec === 'B' || sec === 'C' || sec === 'D';
    const ped = isTheme && idx >= 4 ? 40 : 45; // the pedal under the tune (A2) and under its answer (E2)

    /** Double the tune `off` semitones away. */
    const dbl = (patch, off, vel = 1, o = {}) => {
      for (const n of mel) add(n.p, 'v', { patch, m: n.m + off, dur: Math.min(n.len, 4) * 0.45, vel, ...o });
    };
    /** A timpani stroke: a sine that drops onto its pitch, its first overtone and a felt thump. */
    const timp = (p, m, v = 1, o = {}) => {
      const f = hz(m);
      add(p, 'slide', { wave: 'sine', f0: f * 1.07, f1: f, sweep: 0.05, len: 0.75, v: 0.3 * v, ...o });
      add(p, 'slide', { wave: 'sine', f0: f * 1.6, f1: f * 1.5, sweep: 0.05, len: 0.3, v: 0.08 * v, ...o });
      add(p, 'noise', { type: 'lowpass', f: 700, q: 0.7, v: 0.1 * v, len: 0.07, ...o });
    };
    /** A timpani roll: quick soft strokes (one sine each) from `v0` to `v1`. */
    const roll = (p0, beats, m, v0, v1, o = {}) => {
      const n = beats * 8;
      for (let s = 0; s < n; s++) {
        const v = v0 + ((v1 - v0) * s) / (n - 1);
        add(p0 + s / 4, 'slide', { wave: 'sine', f0: hz(m) * 1.04, f1: hz(m), sweep: 0.03, len: 0.3, v: 0.22 * v, ...o });
      }
    };
    /** A cymbal crash: a long hiss with a brassy core. */
    const crash = (p, v = 1, o = {}) => {
      add(p, 'noise', { type: 'highpass', f: 6000, q: 0.5, v: 0.1 * v, len: 2.0, ...o });
      add(p, 'noise', { type: 'bandpass', f: 3600, q: 0.8, v: 0.045 * v, len: 0.9, ...o });
    };
    const strings = (vel = 1, o = {}) => {
      for (const [p, c, d] of halves) add(p, 'v', { patch: 'grStr', notes: c.notes, dur: d, vel, ...o });
    };

    if (sec === 'break') {
      // trembling low strings, a pizzicato heartbeat on the pedal, the tune slowed down on top
      strings(0.7);
      for (let s = 0; s < 16; s++) add(s / 2, 'v', { patch: 'grStrM', m: at(s / 2).root + 12, dur: 0.2, vel: 0.28 + (idx === 3 ? s * 0.02 : 0) });
      for (const p of [0, 2, 4, 6]) add(p, 'v', { patch: 'grPizz', m: 33, dur: 0.3, vel: p ? 0.35 : 0.5 });
      add(0, 'v', { patch: 'grHorn', m: 57, dur: 3.9, vel: 0.5 });
      if (idx === 0) timp(0, 45, 0.6);
      if (idx === 3) {
        // a timpani roll swelling into the full orchestra, and a rising cymbal
        roll(0, 4, 45, 0.15, 0.85);
        for (let i = 0; i < 8; i++) add(4 + i / 2, 'noise', { type: 'highpass', f: 4000 + i * 500, q: 0.5, v: 0.012 + i * 0.008, len: 0.25 });
      }
      dbl('grGlock', 12, 0.7, { fever: true });
      return;
    }

    if (sec === 'coda') {
      // tutti chords on every note of the tune: brass, strings, basses, timpani, bass drum, cymbal
      for (const n of mel) {
        const c = at(n.p);
        add(n.p, 'v', { patch: 'grBrass', notes: c.notes, dur: 0.6, vel: 1 });
        add(n.p, 'v', { patch: 'grStrM', notes: up(c.notes), dur: 0.5, vel: 1 });
        add(n.p, 'v', { patch: 'grCb', m: c.root, dur: 0.5 });
        timp(n.p, fold(c.root, 40, 51));
        add(n.p, 'kick', { v: 0.9 });
        add(n.p, 'v', { patch: 'grGlock', m: n.m + 12, dur: 0.5, fever: true });
      }
      crash(mel[0].p, 1);
      if (idx === 1) crash(4, 0.7, { fever: true });
      if (idx === 3) {
        // under the last bar (the game holds the horns and the basses): a crash, the strings on the
        // whole A minor chord, and a timpani roll that dies away (slots past 8 land in the next bar)
        crash(8, 1.2);
        add(8, 'v', { patch: 'grStr', notes: [45, 52, 57, 60, 64], dur: 5, vel: 1.1 });
        timp(8, 45, 1);
        roll(8.5, 3, 45, 0.8, 0.15);
      }
      return;
    }

    // ---- the four statements of the theme ----
    const tip = sec === 'A';
    const full = sec === 'D';
    // low strings: pizzicato cellos and basses doubling the tune two and three octaves down; in B the
    // cellos take up the bow (an octave down), in C the horns take their place, in D everyone bows
    if (!full) {
      if (tip) dbl('grPizz', -24, 0.55);
      else if (sec === 'B') dbl('grStrM', -12, 1);
      dbl('grPizz', -36, tip ? 0.4 : sec === 'C' ? 0.9 : 0.6);
    } else {
      dbl('grStrM', -12, 0.8);
      dbl('grStrM', -24, 0.9);
      add(0, 'v', { patch: 'grCb', m: ped - 12 < 33 ? ped : ped - 12, dur: 3.9, vel: 0.9 });
    }
    // the horns hold the pedal (a two-bar breath), softly at first; from C on they play the tune
    if ((tip || sec === 'B') && idx % 2 === 0) add(0, 'v', { patch: 'grHorn', m: ped + 12, dur: 7.8, vel: tip ? 0.5 : 0.75 });

    if (tip) {
      // fever: pizzicato chords on 2 and 4, the timpani on the pedal, a breath of strings
      for (const p of [2, 6]) add(p, 'v', { patch: 'grPizz', notes: at(p).notes, dur: 0.3, vel: 0.5, fever: true });
      timp(0, ped, 0.5, { fever: true });
      strings(0.6, { fever: true });
      return;
    }

    if (!full) strings(sec === 'B' ? 1.5 : 1.2);
    if (sec === 'B') {
      if (idx % 4 === 0) timp(0, ped, 0.7);
      // fever: pizzicato chords on the off-beats and the glockenspiel on the beat
      for (const p of [1, 3, 5, 7]) add(p, 'v', { patch: 'grPizz', notes: at(p).notes, dur: 0.3, vel: 0.45, fever: true });
      for (const n of mel) if (n.p % 2 === 0) add(n.p, 'v', { patch: 'grGlock', m: n.m + 12, dur: 0.5, vel: 0.8, fever: true });
      return;
    }

    // C and D: horns under the tune, flutes over it, bass drum and cymbals
    dbl(full ? 'grBrass' : 'grHorn', -12, 0.9);
    dbl('grFlute', 12, full ? 0.9 : 0.75);
    if (idx % 4 === 0) crash(0, full ? 1 : 0.8);
    else if (full) crash(0, 0.55);

    if (sec === 'C') {
      add(0, 'kick', { v: 0.8 });
      add(4, 'kick', { v: 0.6 });
      timp(0, ped, 0.9);
      timp(4, ped, 0.6);
      // fever: off-beat string chords, the glockenspiel with the tune, timpani on 2 and 4
      for (const p of [1, 3, 5, 7]) add(p, 'v', { patch: 'grStrM', notes: at(p).notes.slice(-2), dur: 0.3, vel: 0.9, fever: true });
      for (const n of mel) if (n.p % 2 === 0) add(n.p, 'v', { patch: 'grGlock', m: n.m + 12, dur: 0.5, vel: 0.7, fever: true });
      for (const p of [2, 6]) timp(p, ped + 7, 0.5, { fever: true });
      return;
    }

    // D: off-beat string chords, timpani on every beat, the bass drum on 1 and 3
    for (const p of [1, 3, 5, 7]) add(p, 'v', { patch: 'grStrM', notes: at(p).notes, dur: 0.3, vel: 0.9 });
    for (const p of [0, 2, 4, 6]) timp(p, p % 4 ? ped + 7 : ped, p ? 0.75 : 1);
    add(0, 'kick', { v: 1 });
    add(4, 'kick', { v: 0.8 });
    // fever: the glockenspiel on the beat, a snare roll every other bar, a second crash
    for (const n of mel) if (n.p % 2 === 0) add(n.p, 'v', { patch: 'grGlock', m: n.m + 12, dur: 0.5, vel: 0.8, fever: true });
    if (idx % 2 === 1) for (let s = 0; s < 16; s++) add(s / 2, 'snare', { v: 0.25 + (s / 16) * 0.45, fever: true });
    else for (const p of [2, 6]) add(p, 'snare', { v: 0.5, fever: true });
    crash(4, 0.5, { fever: true });
  },
};
