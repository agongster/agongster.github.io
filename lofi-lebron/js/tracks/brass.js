// halftime parade — a New Orleans second-line street parade crossed with a college pep band at
// halftime, in B-flat (the horn players' key) with the blues in it: dominant sevenths everywhere and
// a flat third and flat seventh in the tune. All horns, no synths:
//   a sousaphone that bounces between roots, fifths and octaves, slides up into downbeats and walks
//   chromatically into every chord; a lead trumpet with a scoop on each note, a bright edge and
//   vibrato on the long ones; a trombone-and-tenor-sax section that answers the trumpet in block
//   chords (stabs, pushes onto the next chord, falls, swells); a marching snare with swung ghost
//   notes, second-line accents and press rolls; a bass drum with a cymbal on top ("boom ... boom-chick");
//   tambourine, and a cowbell for the shout chorus.
// Fever: a clarinet squealing and trilling over the top, handclaps on 2 and 4, a shaker.
// Form: intro, A (the street theme), B (a bluesy IV-I-V pep-band hook), a stop-time break,
// C (the shout chorus, everybody), B again with the full band, and a held final chord.

const KEY = [10, 0, 2, 3, 5, 7, 9]; // B-flat major pitch classes
const pc = (n) => ((n % 12) + 12) % 12;
const inKey = (n) => KEY.includes(pc(n));
const above = (m) => {
  let n = m + 1;
  while (!inKey(n)) n++;
  return n;
};

/** Chord tones as semitones above the root: third, fifth, seventh (a plain triad gets its sixth). */
function tones(ch) {
  const iv = ch.notes.map((n) => pc(n - ch.root));
  const pick = (opts, d) => opts.find((x) => iv.includes(x)) ?? d;
  return { R: 0, 3: pick([4, 3], 4), 5: pick([7, 6, 8], 7), 7: pick([10, 9, 11], 9), 6: 9, 8: 12 };
}
/** Every chord tone from E2 up, ascending: the ladder the horn section climbs. */
function ladder(ch) {
  const t = tones(ch);
  const set = [0, t[3], t[5], t[7]];
  const out = [];
  for (let m = 40; m <= 98; m++) if (set.includes(pc(m - ch.root))) out.push(m);
  return out;
}
/** A close block chord of `nv` horns whose top voice is `step` chord tones above the one nearest `top`. */
function block(ch, top, step = 0, nv = 3) {
  const L = ladder(ch);
  let j = 0;
  for (let i = 0; i < L.length; i++) if (Math.abs(L[i] - top) < Math.abs(L[j] - top)) j = i;
  j += step;
  return L.slice(j - nv + 1, j + 1);
}

// ---- the tune ------------------------------------------------------------------------------
// A: the street theme. Two call rhythms (2-1-3-2 and 2-1-1-2-2) answered by held notes, where the
// horn section answers back.
const A = [
  ['A', 'Bb6', 'F5:2 G5:1 Bb5:3^2 G5:2'],
  ['A', 'Bb7', 'Ab5:1 G5:1^2 F5:2 D5:4'],
  ['A', 'Eb', 'G5:2 Bb5:1 C6:3^2 Bb5:2'],
  ['A', 'Edim7', 'Db6:1 C6:1 Bb5:2 G5:3 E5:1'],
  ['A', 'Bb6', 'F5:2 Db5:1 D5:1^2 F5:2 G5:2'],
  ['A', 'G7', 'B5:3 G5:1^2 F5:2 D5:2'],
  ['A', 'C7', 'E5:2 G5:1 Bb5:1 A5:2 G5:2'],
  ['A', 'F7', 'A4:1 C5:1^2 Eb5:2 F5:4*'],
];
// B: the pep-band hook over the back half of a blues (IV IV I I V IV I V), blue notes on top
const B = [
  ['Eb7', 'Bb5:2 Db6:1 Bb5:1^2 G5:2 Eb5:2'],
  ['Eb7', 'Db6:2 C6:1 Bb5:1 G5:4'],
  ['Bb6', 'F5:2 D5:1 F5:1^2 Bb5:2 D6:2'],
  ['Bb7', 'Db6:1 D6:1^2 Bb5:2 Ab5:3 F5:1'],
  ['F7', 'A5:2 C6:1 A5:1^2 F5:2 Eb5:2'],
  ['Eb7', 'G5:1 Bb5:1 Db6:2 Bb5:4'],
  ['Bb6', 'D6:3 C6:1^2 Bb5:2 F5:2'],
  ['F7', 'A5:1 C6:1^2 Eb6:2 C6:4*'],
];
// C: the shout chorus, eighth-note blues lines from the top of the horn
const C = [
  ['C', 'Bb7', 'D6:1 Bb5:1^2 F5:1 Ab5:1 G5:2 F5:1 D5:1'],
  ['C', 'Eb7', 'Eb5:1 G5:1 Bb5:1 Db6:1^2 C6:2 Bb5:2'],
  ['C', 'Bb7', 'D6:1 Bb5:1 F5:1 Ab5:1^2 G5:1 F5:1 D5:2'],
  ['C', 'G7', 'B5:2 D6:1 B5:1^2 G5:2 F5:2'],
  ['C', 'Cm7', 'C6:1 Eb6:1^2 C6:1 G5:1 Bb5:2 G5:1 Eb5:1'],
  ['C', 'F7', 'F5:1 A5:1 C6:1 Eb6:1^2 D6:1 C6:1 A5:2'],
  ['C', 'Bb7', 'Bb5:1 Ab5:1^2 F5:1 D5:1 F5:2 Ab5:1 G5:1'],
  ['C', 'F7', 'F5:2 A5:1 C6:1^2 Eb6:4*'],
];

const sheet = [
  ['intro', 'Bb6', ''],
  ['intro', 'F7', ''],
  ...A,
  ...B.map(([c, m]) => ['B', c, m]),
  // stop-time: the band hits and drops out, the drums take a break into the shout chorus
  ['break', 'Bb7', 'Bb5:2 Ab5:1 F5:1^2 Ab5:4'],
  ['break', 'F7', '-:2 C5:1 Eb5:1^2 F5:1 A5:1 C6:2'],
  ...C,
  ...B.map(([c, m]) => ['B2', c, m]), // the hook again, the whole band in
  ['outro', 'Eb7', 'C6:2 Bb5:1 G5:1^2 Bb5:2 Db6:1 C6:1'],
  ['outro', 'Bb6', 'Bb5:8*'],
];

// ---- the band ------------------------------------------------------------------------------
// sousaphone, one 2-bar line per section: [slot, chord degree (A = a chromatic step into the next
// chord), beats, velocity, slide up into it]
const SOUSA = {
  A: [
    [[0, 'R', 0.6, 1, 1], [3, '5', 0.3, 0.72], [4, '8', 0.5, 0.9], [6, '5', 0.4, 0.8], [7, 'A', 0.3, 0.78]],
    [[0, 'R', 0.6, 1], [2, '3', 0.4, 0.8], [3, '5', 0.3, 0.72], [4, '7', 0.5, 0.88], [6, '5', 0.35, 0.8], [7, 'A', 0.3, 0.78]],
  ],
  B: [
    [[0, 'R', 0.4, 1, 1], [1, 'R', 0.22, 0.6], [2, '8', 0.4, 0.92], [3, '7', 0.3, 0.72], [4, '5', 0.4, 0.9], [5, '6', 0.25, 0.65], [6, '5', 0.4, 0.85], [7, 'A', 0.3, 0.8]],
    [[0, 'R', 0.6, 1], [3, 'R', 0.3, 0.72], [4, '3', 0.4, 0.88], [5, '5', 0.3, 0.75], [6, '7', 0.4, 0.85], [7, 'A', 0.3, 0.8]],
  ],
  C: [
    [[0, 'R', 0.35, 1, 1], [1, '8', 0.22, 0.72], [2, 'R', 0.35, 0.9], [3, '5', 0.3, 0.75], [4, '8', 0.35, 0.95], [5, '7', 0.25, 0.7], [6, '5', 0.35, 0.9], [7, 'A', 0.3, 0.82]],
    [[0, 'R', 0.35, 1], [1, 'R', 0.22, 0.65], [2, '3', 0.35, 0.9], [3, '5', 0.3, 0.75], [4, '6', 0.35, 0.9], [5, '7', 0.3, 0.75], [6, '8', 0.35, 0.92], [7, 'A', 0.3, 0.82]],
  ],
  break: [
    [[0, 'R', 0.5, 1]],
    [[0, 'R', 0.5, 1], [4, '3', 0.4, 0.85], [5, '5', 0.4, 0.85], [6, '6', 0.4, 0.88], [7, 'A', 0.3, 0.9]],
  ],
};

// the horn section, bar by bar: [slot, steps up the chord ladder, beats, velocity, flags]
// flags: N = push: voice the NEXT bar's chord (anticipation on the "and"), F = fall off the end,
// L = a long swell (pad), 2 = two horns only
const HORNS = {
  A: [
    [[0, 0, 0.35, 1]], // the whole band hits the downbeat
    [[5, -1, 0.22, 0.8], [6, 0, 0.22, 0.85], [7, 1, 0.5, 1, 'N']], // answering the held D
    [[7, 0, 0.3, 0.85, 'N']],
    [[5, 0, 0.22, 0.8], [6, 1, 0.45, 0.95, 'F']],
    [[0, -1, 3.5, 0.55, 'L']],
    [[1, 0, 0.22, 0.8], [5, 1, 0.22, 0.8], [7, 0, 0.3, 0.9, 'N']],
    [[0, 0, 1.4, 0.6, 'L'], [4, 1, 1.4, 0.6, 'L']],
    [[5, 0, 0.22, 0.85], [6, 1, 0.22, 0.9], [7, 2, 0.6, 1, 'N']],
  ],
  B: [
    [[0, -1, 1.8, 0.55, 'L'], [7, 0, 0.3, 0.85, 'N']],
    [[5, 1, 0.22, 0.85], [6, 0, 0.22, 0.85], [7, 1, 0.55, 1, 'F']],
    [[0, 0, 0.3, 0.9], [3, 0, 0.25, 0.8], [4, -1, 1.6, 0.55, 'L']],
    [[5, 0, 0.22, 0.85], [6, 1, 0.5, 1, 'F']],
    [[0, -1, 1.8, 0.55, 'L'], [7, 0, 0.3, 0.85, 'N']],
    [[5, 0, 0.22, 0.85], [6, 1, 0.22, 0.9], [7, 2, 0.55, 1, 'N']],
    [[0, 0, 1.4, 0.6, 'L'], [5, 1, 0.22, 0.85], [7, 0, 0.3, 0.9, 'N']],
    [[4, -1, 0.22, 0.85], [5, 0, 0.22, 0.85], [6, 1, 0.22, 0.9], [7, 2, 0.6, 1, 'F']],
  ],
  // the shout: a 2-bar riff of hits under the trumpet's eighth-note lines
  C: [
    [[0, 0, 0.3, 1], [3, 1, 0.25, 0.85], [4, 0, 0.3, 0.9], [7, 1, 0.35, 0.95, 'N']],
    [[1, 0, 0.25, 0.85], [2, 1, 0.3, 0.95], [5, 0, 0.25, 0.85], [6, 1, 0.5, 1, 'F']],
  ],
  Cend: [[4, -1, 0.22, 0.9], [5, 0, 0.22, 0.9], [6, 1, 0.22, 0.95], [7, 2, 0.6, 1, 'N']],
  break: [
    [[0, 0, 0.5, 1], [3, 0, 0.25, 0.9]],
    [[6, 0, 0.22, 0.9], [7, 1, 0.6, 1, 'N']],
  ],
  outro: [[0, 0, 0.3, 1], [2, 1, 0.3, 0.95], [4, 2, 0.3, 1], [6, 1, 1.2, 1, 'N']],
};
// where the top of the section sits: always under the trumpet
const TOP = { A: 64, B: 65, B2: 66, C: 66, break: 65, outro: 66 };

// bass drum: [slot, velocity]; the cymbal on top of it plays 2 and 4
const KICKS = {
  A: [[[0, 1], [3, 0.7], [6, 0.85]], [[0, 1], [3, 0.7], [5, 0.6], [6, 0.85]]],
  B: [[[0, 1], [3, 0.75], [4, 0.6], [6, 0.9]], [[0, 1], [3, 0.75], [5, 0.65], [6, 0.9]]],
  C: [[[0, 1], [2, 0.6], [3, 0.8], [4, 0.7], [6, 0.95]], [[0, 1], [1, 0.55], [3, 0.8], [5, 0.7], [6, 0.95], [7, 0.6]]],
};
// marching snare on a swung sixteenth grid: A = accent, m = medium, g = ghost
const SNARE = {
  A: [
    { 0.5: 'g', 1: 'g', 2: 'A', 3: 'g', 3.5: 'm', 5: 'm', 6: 'A', 7: 'g', 7.5: 'g' },
    { 0: 'g', 1: 'm', 1.5: 'g', 2: 'A', 2.5: 'g', 3.5: 'g', 4: 'g', 5: 'm', 6: 'A', 7: 'g', 7.5: 'g' },
  ],
  C: [
    { 0.5: 'g', 1: 'g', 1.5: 'g', 2: 'A', 2.5: 'g', 3: 'm', 3.5: 'g', 4.5: 'g', 5: 'A', 5.5: 'g', 6: 'A', 7: 'g', 7.5: 'm' },
    { 0: 'g', 0.5: 'g', 1: 'A', 1.5: 'g', 2: 'A', 3: 'g', 3.5: 'm', 4: 'g', 4.5: 'g', 5: 'm', 6: 'A', 6.5: 'g', 7: 'g', 7.5: 'g' },
  ],
};
// the clarinet over the top (fever): [slot, steps on the chord ladder, beats, Q = squeal up into it, T = trill]
const CLAR = [
  [[0, 1, 1.2, 'Q'], [3, 2, 0.3], [4, 1, 0.3], [5, 0, 0.3], [6, -1, 0.3], [7, 0, 0.3]],
  [[0, 0, 0.3], [1, 1, 0.3], [2, 2, 1.3, 'T'], [5, 1, 0.3], [6, 0, 0.3], [7, -1, 0.3]],
];

// the horn sounds: a sawtooth for the brass (bright attack through a closing filter), a pulse for
// the reed, a scoop up into each note, breath on the attack
const SOUSA_P = { wave: 'sawtooth', parts: [[1, 0.7, 'triangle']], lp: [1250, 520, 1.6], env: [0.022, 0.2, 0.6, 0.07], gain: 0.2, drive: 0.12, bend: [-90, 0.05], chiff: [0.05, 380, 0.05] };
const BONE = { wave: 'sawtooth', lp: [2600, 1100, 1.3], env: [0.025, 0.12, 0.6, 0.09], gain: 0.07, bend: [-45, 0.045], drive: 0.1, chiff: [0.012, 900, 0.03] };
const SAX = { wave: 'square', duty: 0.42, lp: [3000, 1500, 1.8], hp: [200, 0.7], env: [0.02, 0.12, 0.62, 0.08], gain: 0.05, bend: [-50, 0.04], drive: 0.22, chiff: [0.014, 1700, 0.03] };
const CLAR_P = { wave: 'square', lp: [3800, 2600, 1], hp: [520, 0.7], env: [0.018, 0.1, 0.8, 0.08], gain: 0.036, bend: [-60, 0.04], chiff: [0.01, 3200, 0.02] };

export default {
  id: 'brass',
  name: 'halftime parade',
  genre: 'brass band',
  bpm: 100,
  swing: 0.62,
  kit: 'disco',
  kitDef: {
    kick: [110, 50, 0.08, 0.42, 0.64, 'sine'], // a big, boomy parade bass drum
    snare: [['bandpass', 2900, 0.7, 0.72, 0.16, false], [280, 200, 0.28]], // a tight marching snare with its wires
    hat: [4800, 0.36, 0.1, 0.6], // the cymbal mounted on the bass drum: a choked "chick", or let ring
  },
  trim: 0.74,
  keys: 'bChord',
  bass: 'bSousa',
  lead: 'bTpt',
  patches: {
    // lead trumpet: one bright saw, a little overdrive for the edge, a scoop into every note, a
    // tongued "t" of breath, vibrato easing in on the long notes
    bTpt: { wave: 'sawtooth', lp: [7000, 3600, 1.4], hp: [300, 0.6], env: [0.016, 0.16, 0.72, 0.1], gain: 0.092, vib: [5.6, 14], bend: [-70, 0.055], drive: 0.2, chiff: [0.025, 2400, 0.03], echo: 0.12 },
    bSousa: SOUSA_P,
    bSousaSlide: { ...SOUSA_P, bend: [-500, 0.12] }, // slides up a fourth into the note
    bBone: BONE,
    bSax: SAX,
    // the section holding a long swell: slower attack, the filter opening ("bwaah"), vibrato
    bBonePad: { ...BONE, lp: [900, 2000, 1], env: [0.16, 0.3, 0.85, 0.25], gain: 0.046, vib: [5, 7], chiff: null },
    bSaxPad: { ...SAX, lp: [1200, 2400, 1.2], env: [0.14, 0.3, 0.85, 0.25], gain: 0.034, vib: [5.4, 10], chiff: null },
    // a fall: starts on the note it falls from and drops five semitones as it fades
    bFall: { wave: 'sawtooth', lp: [2200, 500, 1], env: [0.004, 0.3, 0.05, 0.06], gain: 0.055, bend: [500, 0.3] },
    // clarinet: hollow square, squeals up from below, a fast trill note
    bClar: { ...CLAR_P, vib: [6.2, 16] },
    bClarQ: { ...CLAR_P, bend: [-300, 0.14], vib: [6.4, 22] },
    bClarT: { ...CLAR_P, env: [0.006, 0.05, 0.7, 0.03] },
    // the held intro / final chord: the whole section
    bChord: { wave: 'sawtooth', n: 2, det: 7, lp: [1300, 2100, 1], env: [0.09, 0.3, 0.85, 0.5], gain: 0.03, vib: [5, 7], bend: [-50, 0.08] },
  },
  tone: 11000,
  crackle: 0,
  theme: 'street',
  feverLead: false,
  sheet,

  arrange({ add, sec, idx, ch, bar, tr }) {
    const next = tr.rows[bar + 1]?.ch ?? ch;
    const odd = idx % 2;
    const brk = sec === 'break';
    const shout = sec === 'C';
    const full = shout || sec === 'B2' || sec === 'outro';
    const t = tones(ch);
    const lead = tr.melody.filter((n) => n.bar === bar);
    const leadTop = lead.length ? Math.max(...lead.map((n) => n.midi)) : 82;

    // ---- sousaphone
    const deg = { R: 0, 3: t[3], 5: t[5], 7: t[7], 6: 9, 8: 12 };
    const lines = SOUSA[brk ? 'break' : shout ? 'C' : sec === 'A' ? 'A' : 'B'];
    let prev = ch.root;
    for (const [p, k, d, v, s] of lines[sec === 'outro' ? 0 : odd]) {
      let m = ch.root + (deg[k] ?? 0);
      if (k === 'A') {
        const to = next.root;
        m = prev > to ? to + 1 : to - 1;
        if (m < 33) m = to + 1;
      }
      add(p, 'v', { patch: s && idx % 4 !== 3 ? 'bSousaSlide' : 'bSousa', m, dur: d, vel: v });
      prev = m;
    }

    // ---- the horn section
    const horn = (p, step, d, v, f = '') => {
      const b = block(f.includes('N') ? next : ch, TOP[sec], step, f.includes('2') ? 2 : 3);
      const top = b[b.length - 1];
      const long = f.includes('L');
      const vv = v * (full ? 1.1 : 1);
      add(p, 'v', { patch: long ? 'bSaxPad' : 'bSax', m: top, dur: d, vel: vv });
      add(p, 'v', { patch: long ? 'bBonePad' : 'bBone', notes: b.slice(0, -1), dur: d, vel: vv });
      if (f.includes('F')) add(p + d * 2, 'v', { patch: 'bFall', notes: [b[b.length - 2] - 5, top - 5], dur: 0.3, vel: vv });
    };
    let hits;
    if (brk) hits = HORNS.break[idx];
    else if (sec === 'outro') hits = HORNS.outro;
    else if (shout) hits = idx === 7 ? HORNS.Cend : HORNS.C[odd];
    else hits = HORNS[sec === 'A' ? 'A' : 'B'][idx];
    for (const [p, s, d, v, f] of hits) horn(p, s, d, v, f);
    // the full band: the trombones also hold the chord underneath
    if (sec === 'B2' && !odd) add(0, 'v', { patch: 'bBonePad', notes: block(ch, 60, 0, 2), dur: 3.6, vel: 0.5 });

    // ---- drums
    const ghost = (p, v) => add(p, 'noise', { type: 'bandpass', f: 3200, q: 0.9, v: v * 1.7, len: 0.05 });
    const press = (p0, p1, v0, v1) => {
      for (let p = p0; p < p1 - 1e-6; p += 0.25) add(p, 'noise', { type: 'bandpass', f: 3300, q: 0.8, v: 1.6 * (v0 + ((v1 - v0) * (p - p0)) / (p1 - p0)), len: 0.1 });
    };
    const crash = (p, v = 1) => add(p, 'hat', { v, open: true });
    const tamb = (p, v) => {
      add(p, 'noise', { type: 'bandpass', f: 8800, q: 1.4, v: v * 2.4, len: 0.06 });
      add(p + 0.04, 'noise', { type: 'highpass', f: 9500, q: 0.7, v: v * 1.5, len: 0.09 });
    };

    if (brk) {
      // stop-time: everybody on the hits, then the drummers alone
      add(0, 'kick', { v: 1 });
      crash(0);
      if (idx === 0) {
        add(3, 'kick', { v: 0.8 });
        add(3, 'snare', { v: 0.8 });
        for (const p of [5, 5.5, 6.5, 7]) ghost(p, 0.07);
      } else {
        for (const [p, v] of [[1, 0.5], [2, 0.9], [3, 0.6]]) add(p, 'snare', { v });
        for (const p of [2.5, 3.5]) ghost(p, 0.08);
        press(4, 6, 0.06, 0.14);
        for (const [p, v] of [[4, 0.9], [5, 0.8], [6, 0.95], [6.5, 0.7], [7, 1]]) add(p, 'kick', { v });
        for (const [p, v] of [[6, 0.75], [6.5, 0.8], [7, 0.9], [7.5, 1]]) add(p, 'snare', { v });
      }
    } else {
      const kk = KICKS[sec === 'A' ? 'A' : shout ? 'C' : 'B'][odd];
      for (const [p, v] of kk) add(p, 'kick', { v });
      for (const [p] of kk.filter(([, v]) => v >= 0.9)) add(p, 'noise', { type: 'lowpass', f: 900, q: 0.7, v: 0.1, len: 0.03 }); // the beater
      for (const p of [2, 6]) add(p, 'hat', { v: shout ? 0.9 : 0.75 }); // "chick"
      if (idx === 0 || (idx === 4 && sec !== 'A') || sec === 'outro') crash(0, idx === 0 ? 1 : 0.8);
      const grid = SNARE[shout || sec === 'B2' ? 'C' : 'A'][odd];
      const soft = sec === 'A' && idx < 4;
      for (const [k, s] of Object.entries(grid)) {
        const p = Number(k);
        if (s === 'A') add(p, 'snare', { v: soft ? 0.8 : 0.95 });
        else if (s === 'm') add(p, 'snare', { v: soft ? 0.38 : 0.48 });
        else if (!soft || p % 1 === 0) ghost(p, shout ? 0.085 : 0.07);
      }
      const end = idx % 4 === 3 || sec === 'outro';
      if (end) press(sec === 'outro' ? 4 : 6.5, 8, 0.05, sec === 'outro' ? 0.2 : 0.14);
      // tambourine on the eighths, louder on the backbeat; a cowbell in the shout chorus
      if (sec !== 'A' || idx >= 4) for (let p = 0; p < 8; p++) tamb(p, p === 2 || p === 6 ? 0.1 : p % 2 ? 0.065 : 0.05);
      if (shout || sec === 'B2') {
        for (const [p, v] of [[0, 1], [2, 0.7], [3, 0.85], [4, 0.75], [6, 0.7], [7, 0.85]]) {
          add(p, 'slide', { wave: 'square', f0: 562, f1: 556, sweep: 0.08, len: 0.11, v: 0.042 * v });
          add(p, 'slide', { wave: 'square', f0: 838, f1: 830, sweep: 0.08, len: 0.09, v: 0.031 * v });
        }
      }
    }

    // ---- fever: the clarinet over the top, handclaps on 2 and 4, a shaker
    // the clarinet keeps at least a minor third over whatever the trumpet is playing, and rests rather
    // than go above G6
    const clTop = Math.min(84, Math.max(79, leadTop + 3));
    const L = ladder(ch);
    const leadAt = (p, w) => Math.max(0, ...lead.filter((n) => n.slot - bar * 8 < p + w && n.slot - bar * 8 + n.len > p).map((n) => n.midi));
    for (const [p, s, d, f] of CLAR[odd]) {
      let m = block(ch, clTop, s, 1)[0];
      const l = leadAt(p, d * 2);
      while (m < l + 3) m = L.find((x) => x > m);
      if (m > 91) continue;
      if (f === 'T' && m <= 89) {
        for (let q = 0; q < d * 2 - 0.01; q += 0.25) add(p + q, 'v', { patch: 'bClarT', m: (q * 4) % 2 ? above(m) : m, dur: 0.11, vel: 0.85, fever: true });
      } else add(p, 'v', { patch: f === 'Q' ? 'bClarQ' : 'bClar', m, dur: d, fever: true });
    }
    if (!brk) {
      for (const p of [2, 6]) {
        for (let i = 0; i < 3; i++) add(p + i * 0.03, 'noise', { type: 'bandpass', f: 1250, q: 1.1, v: 0.34, len: i === 2 ? 0.11 : 0.02, fever: true });
      }
      for (let p = 0.5; p < 8; p += 1) add(p, 'noise', { type: 'highpass', f: 7000, q: 0.7, v: 0.08, len: 0.04, fever: true });
    }
  },
};
