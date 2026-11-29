// akron to tokyo — 80s city pop / future funk in F; the last chorus lifts a whole step to G.
// A bright two-layer FM electric piano, a bouncy slap-style FM bass (thumb on the beat, octave pops on
// 2 and 4, ghost notes and chromatic walk-ups), clean chorus-guitar cutting in sixteenths, a tight
// kick / snare / clap with sixteenth hats, and a shimmering detuned synth-brass lead with tape echo.
// Verse I–iii–IV–V, a royal-road chorus (IV–V–iii–vi), and a "two of us" vamp (IV–III7–vi–v I7)
// for the dense section. A row may carry a 4th element: the chord that takes over on beat 3.

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NAME = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const pcOf = (s) => PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
const QUALS = { '9sus': [5, 7, 10, 14] }; // C9sus = Bb triad over C: the fusion "sus" sound
const IV = { maj7: [4, 7, 11], maj9: [4, 7, 11, 14], m7: [3, 7, 10], m9: [3, 7, 10, 14], 7: [4, 7, 10], 13: [4, 10, 14, 21], '7b9': [4, 10, 13], ...QUALS };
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

// verse: gentle arpeggios that climb and fall back, a sus that resolves as the chord moves
const VERSE = [
  ['A', 'Fmaj9', 'C5:2 E5:2 G5:3 F5:1^2'],
  ['A', 'Am7', 'E5:2 D5:2 C5:4'],
  ['A', 'Bbmaj9', 'D5:2 F5:2 C6:3 A5:1^2'],
  ['A', 'C9sus', 'G5:2 F5:2 E5:4', 'C13'],
  ['A', 'Fmaj9', 'C5:2 E5:2 G5:2 A5:1 G5:1'],
  ['A', 'Am7', 'E5:2 G5:2 F#5:2 A5:2', 'D7'],
  ['A', 'Gm9', 'Bb5:2 A5:2 F5:3 D5:1^2'],
  ['A', 'C13', 'E5:6* G5:2'],
];
// chorus: the royal road, with a pushed "1, 2, &—, 4" hook
const CHORUS = [
  ['B', 'Bbmaj9', 'F5:2 G5:1 A5:3^2 C6:2'],
  ['B', 'C13', 'D6:2 C6:1 A5:1 G5:2 E5:2'],
  ['B', 'Am7', 'E5:2 G5:1 A5:3^2 C6:2'],
  ['B', 'Dm9', 'C6:2 D6:1 C6:1^2 A5:4'],
  ['B', 'Bbmaj9', 'F5:2 G5:1 A5:3^2 D6:2'],
  ['B', 'C13', 'C6:2 A5:1 G5:1^2 E5:2 G5:2'],
  ['B', 'Am7', 'C6:1 A5:1^2 E5:2 F#5:2 A5:2', 'D7'],
  ['B', 'Gm9', 'Bb5:1 A5:1 G5:6*', 'C13'],
];
// the dense section: eighth-note funk lines over IV–III7–vi–(v I7), pivoting to G at the end
const VAMP = [
  ['C', 'Bbmaj9', 'F5:1 A5:1^2 C6:2 A5:1 G5:1^2 F5:2'],
  ['C', 'A7b9', 'G5:1 E5:1 C#5:2 E5:1 G5:1^2 Bb5:2'],
  ['C', 'Dm9', 'A5:1 C6:1^2 D6:2 C6:1 A5:1 F5:1 E5:1^2'],
  ['C', 'Cm9', 'Eb5:2 G5:1 Bb5:1^2 A5:2 F5:1 D5:1', 'F13'],
  ['C', 'Bbmaj9', 'F5:1 A5:1^2 C6:2 D6:1 C6:1 A5:2'],
  ['C', 'A7b9', 'Bb5:1 G5:1 E5:2 G5:1 E5:1^2 C#5:2'],
  ['C', 'Dm9', 'D5:1 F5:1^2 A5:2 C6:1 A5:1 D6:2'],
  ['C', 'Am9', 'C6:1 B5:1 A5:2 F#5:4*', 'D13'],
];

const SHEET = [
  ['intro', 'Bbmaj9', ''], ['intro', 'C9sus', ''],
  ...VERSE,
  ...CHORUS,
  ['break', 'Fmaj9', 'A5:4 G5:2 E5:2'],
  ['break', 'Cm9', 'G5:4 -:2 D5:1 Eb5:1^2', 'F13'],
  ...VAMP,
  ...lift(CHORUS, 2, 'B2'), // the last chorus, a step up
  ['outro', 'Cmaj9', 'G5:2 A5:2 B5:2 C6:2'],
  ['outro', 'Gmaj9', 'D6:8*'],
];

// the slap bass, one bar per section: [slot, note, beats, velocity]. R root, O octave pop,
// 5 fifth, 7 the chord's seventh (or sixth), g a ghost note, A a chromatic step into the next bar
const BASS = {
  A: [[0, 'R', 0.7, 1], [1.5, 'g'], [3, 'R', 0.35, 0.8], [4, 'R', 0.6, 0.95], [5.5, 'O', 0.25, 0.9], [6.5, '5', 0.3, 0.8], [7.5, 'A', 0.25, 0.75]],
  B: [[0, 'R', 0.45, 1], [1.5, 'g'], [2, 'O', 0.22, 1], [3, 'R', 0.3, 0.85], [4, 'R', 0.45, 1], [5, '5', 0.25, 0.8], [5.5, 'g'], [6, 'O', 0.22, 1], [7, '7', 0.25, 0.8], [7.5, 'A', 0.25, 0.8]],
  C: [[0, 'R', 0.4, 1], [1, 'O', 0.2, 0.85], [1.5, 'g'], [2, 'O', 0.2, 1], [3, 'R', 0.3, 0.85], [3.5, 'O', 0.2, 0.75], [4, 'R', 0.4, 1], [5, 'O', 0.2, 0.85], [5.5, 'R', 0.2, 0.6], [6, 'O', 0.22, 1], [7, '5', 0.25, 0.8], [7.5, 'A', 0.25, 0.8]],
};
// electric piano comping: [slot, beats, velocity]
const KEYS = {
  A: [[0, 1.7, 0.85], [3, 0.45, 0.55], [5, 1.3, 0.7]],
  B: [[0, 1.4, 0.85], [3, 0.45, 0.55], [4, 1.4, 0.75], [7, 0.45, 0.5]],
  C: [[0, 0.9, 0.85], [1.5, 0.35, 0.5], [3, 0.5, 0.65], [4, 0.9, 0.8], [5.5, 0.35, 0.5], [7, 0.45, 0.6]],
};

export default {
  id: 'citypop',
  name: 'akron to tokyo',
  genre: 'city pop',
  bpm: 112,
  swing: 0.5,
  kit: 'disco',
  kitDef: {
    kick: [155, 48, 0.055, 0.24, 0.66, 'sine'], // short and tight
    snare: [['bandpass', 2400, 0.75, 0.5, 0.15, false], [215, 170, 0.28]],
    hat: [7000, 0.2, 0.035, 0.22],
  },
  trim: 1.0,
  keys: 'cpEP',
  bass: 'cpSlap',
  lead: 'cpLead',
  patches: {
    // DX-style electric piano: a 1:1 FM body whose bark fades as it rings, plus a 14:1 "tine" ping
    cpEP: { wave: 'sine', fm: [1, 2.5, 0.55], env: [0.003, 0.7, 0.38, 0.35], gain: 0.068, bus: 'duck', wob: true },
    cpTine: { wave: 'sine', fm: [14, 11, 0.04], env: [0.001, 0.12, 0.05, 0.1], gain: 0.028, bus: 'duck' }, // fm index = 11/14
    // FM slap bass: a bright "bwow" on the thumb, a brighter, shorter pop for the octaves
    cpSlap: { wave: 'triangle', fm: [1, 4, 0.12], lp: [3200, 700, 2.5], env: [0.002, 0.16, 0.5, 0.07], gain: 0.23, bus: 'duck' },
    cpPop: { wave: 'triangle', fm: [1, 5, 0.08], lp: [5200, 1500, 3.5], env: [0.002, 0.1, 0.32, 0.05], gain: 0.16, bus: 'duck' },
    // clean chorused guitar: two detuned saws, a very short pluck
    cpGtr: { wave: 'sawtooth', n: 2, det: 9, lp: [3800, 2000, 1.6], env: [0.002, 0.07, 0.15, 0.05], gain: 0.045, wob: true },
    cpMute: { wave: 'sawtooth', lp: [3000, 1500, 1.2], env: [0.002, 0.03, 0.1, 0.03], gain: 0.04, wob: true }, // muted scratch
    // horn-section stabs and a soft string pad (fever / last chorus), a glassy bell for the break
    cpStab: { wave: 'sawtooth', n: 2, det: 7, lp: [4200, 1500, 1.2], env: [0.012, 0.12, 0.5, 0.08], gain: 0.026, echo: 0.1 },
    cpPad: { wave: 'sawtooth', n: 2, det: 11, lp: [1800, 2600, 0.6], env: [0.35, 0.2, 1, 0.7], gain: 0.012, wob: true },
    cpGlass: { wave: 'sine', fm: [3.5, 2.4, 0.12], env: [0.002, 0.22, 0.15, 0.3], gain: 0.035, echo: 0.35 },
    // the lead: wide-detuned synth brass with a resonant filter "bwah", vibrato and tape echo
    cpLead: { wave: 'sawtooth', n: 2, det: 12, lp: [5600, 2600, 1.4], env: [0.018, 0.25, 0.68, 0.22], gain: 0.082, vib: [5.8, 10], echo: 0.3 },
  },
  tone: 10000,
  crackle: 0,
  theme: 'tokyo',
  feverLead: false,
  quals: QUALS,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const h = tr.sheet[bar][3];
    const half = h ? chordOf(h) : null;
    const at = (p) => (half && p >= 4 ? half : ch); // the chord sounding at a slot
    const nxt = tr.rows[bar + 1]?.ch ?? ch;
    const has = (c, iv) => c.notes.some((n) => (((n - c.root - iv) % 12) + 12) % 12 === 0);
    const halves = half ? [[0, ch, 1.95], [4, half, 1.95]] : [[0, ch, 3.9]];

    if (sec === 'break') {
      for (const [p, c, d] of halves) {
        add(p, 'v', { patch: 'cpEP', notes: c.notes, dur: d, vel: 0.9, strum: 1 });
        add(p, 'v', { patch: 'cpTine', notes: c.notes, dur: 0.3 });
        add(p, 'v', { patch: 'cpSlap', m: c.root, dur: d - 0.4, vel: 0.9 });
        add(p, 'v', { patch: 'cpPad', notes: up(c.notes), dur: d + 0.05 });
      }
      // a glassy sixteenth arpeggio up and down the chord, under the held melody
      const run = [0, 1, 2, 3, 2, 1];
      for (let s = 0; s < 16; s++) {
        const ns = up(at(s / 2).notes);
        add(s / 2, 'v', { patch: 'cpGlass', m: ns[run[s % 6] % ns.length], dur: 0.2, vel: s % 4 ? 0.55 : 0.9 });
      }
      for (let p = 0; p < 8; p += 2) add(p, 'hat', { v: 0.5 });
      if (idx === 0) add(0, 'kick', { v: 0.8 });
      else {
        // snare roll, a run down the toms and a rising noise sweep into the vamp
        [4, 4.5, 5, 5.5].forEach((p, i) => add(p, 'snare', { v: 0.35 + i * 0.15 }));
        [[6, 220], [6.5, 185], [7, 147], [7.5, 117]].forEach(([p, f]) => add(p, 'tom', { f }));
        for (let i = 0; i < 8; i++) add(4 + i / 2, 'noise', { type: 'bandpass', f: 1200 * 1.3 ** i, q: 1.5, v: 0.02 + i * 0.008, len: 0.14 });
      }
      for (let s = 0; s < 16; s++) add(s / 2, 'noise', { type: 'highpass', f: 7500, q: 0.7, v: s % 2 ? 0.03 : 0.05, len: 0.035, fever: true });
      return;
    }

    const verse = sec === 'A';
    const dense = sec === 'C';
    const lush = sec === 'B2';
    const style = verse ? 'A' : dense ? 'C' : 'B';

    // drums: a pop-funk kick (not four on the floor), snare + clap on 2 and 4, ghost notes, sixteenth hats
    const kicks = verse ? (idx % 4 === 3 ? [0, 3, 4, 7] : [0, 3, 4]) : dense ? [0, 1.5, 3, 4, 5.5] : [0, 3, 4, 5.5];
    for (const p of kicks) add(p, 'kick', { v: p === 0 || p === 4 ? 1 : 0.78 });
    for (const p of [2, 6]) {
      add(p, 'snare', { v: verse && idx < 4 ? 0.7 : 0.9 });
      if (!verse || idx >= 4) add(p, 'clap', {});
    }
    if (!verse) {
      add(3.5, 'snare', { v: 0.16 });
      add(7.5, 'snare', { v: idx % 2 ? 0.32 : 0.16 });
    }
    if (verse) for (let p = 0; p < 8; p++) add(p, 'hat', { v: p % 2 ? 0.5 : 0.8, open: p === 7 && idx % 2 === 1 });
    else for (let s = 0; s < 16; s++) add(s / 2, 'hat', { v: s % 4 === 0 ? 0.7 : s % 2 ? 0.32 : 0.55, open: s === 14 });
    if (idx === 0) add(0, 'noise', { type: 'highpass', f: 5200, q: 0.4, v: verse ? 0.08 : 0.13, len: 1.4 }); // crash
    if (dense) for (let s = 1; s < 16; s += 2) add(s / 2, 'noise', { type: 'highpass', f: 7500, q: 0.7, v: 0.03, len: 0.035 }); // shaker
    if (sec === 'outro') [[6.5, 196], [7, 165], [7.5, 131]].forEach(([p, f]) => add(p, 'tom', { f }));

    // slap bass
    for (const [p, t, d = 0.1, v = 0.38] of BASS[style]) {
      const c = at(p);
      const pop = t === 'O';
      const m = t === 'A' ? (nxt.root > 33 ? nxt.root - 1 : 34) : c.root + { R: 0, g: 0, O: 12, 5: 7, 7: has(c, 10) ? 10 : 9 }[t];
      add(p, 'v', { patch: pop ? 'cpPop' : 'cpSlap', m, dur: d, vel: v });
      if (v >= 1) add(p, 'noise', { type: 'bandpass', f: pop ? 3000 : 1600, q: 1.3, v: pop ? 0.045 : 0.03, len: 0.02 }); // the slap
    }

    // electric piano
    for (const [p0, d, v] of KEYS[style]) {
      const p = verse && half && p0 === 5 ? 4 : p0;
      add(p, 'v', { patch: 'cpEP', notes: at(p).notes, dur: d, vel: v, strum: 1 });
      if (p === 0) add(p, 'v', { patch: 'cpTine', notes: at(p).notes, dur: 0.25, vel: v });
    }

    // guitar cutting: accents on every "&", muted scratches on the "a" (and the "e" in the vamp)
    for (let s = 0; s < 16; s++) {
      const acc = s % 4 === 2;
      const on = verse ? s === 6 || s === 14 : acc || s % 4 === 3 || (dense && s % 4 === 1);
      if (on) add(s / 2, 'v', acc ? { patch: 'cpGtr', notes: up(at(s / 2).notes.slice(-3)), dur: 0.15, strum: 1 } : { patch: 'cpMute', notes: up(at(s / 2).notes.slice(-2)), dur: 0.05, vel: 0.5 });
    }

    // strings: always in the last chorus, otherwise a fever extra
    for (const [p, c, d] of halves) add(p, 'v', { patch: 'cpPad', notes: up(c.notes), dur: d, fever: !lush });

    // fever: shaker and tambourine, and a horn section punching the off-beats
    if (!dense) for (let s = 0; s < 16; s++) add(s / 2, 'noise', { type: 'highpass', f: 7500, q: 0.7, v: s % 2 ? 0.03 : 0.05, len: 0.035, fever: true });
    for (const p of [2, 6]) add(p, 'noise', { type: 'bandpass', f: 9000, q: 1, v: 0.09, len: 0.11, fever: true });
    for (const p of verse ? [7] : [1.5, 3.5, 7]) add(p, 'v', { patch: 'cpStab', notes: up(at(p).notes), dur: p === 7 ? 0.45 : 0.25, fever: true });
  },
};
