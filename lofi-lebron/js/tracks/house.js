// four quarters — deep house in F minor at 122 bpm. Four on the floor, open hats on the
// off-beats, a pumping pad and organ stabs that duck under the kick, a warm rolling sub,
// and an FM piano singing the hook. A kickless breakdown builds back with a noise riser.

// rootless jazz voicings that sit between G3 and G4, under the piano (which lives at C5-Eb6)
const VOICE = {
  Fm9: [56, 60, 63, 67], // Ab C Eb G
  Bbm9: [56, 60, 61, 65], // Ab C Db F
  Dbmaj9: [56, 60, 63, 65], // Ab C Eb F
  Cm7: [55, 58, 63, 65], // G Bb Eb F (a minor-eleven colour)
  C7: [58, 61, 64, 67], // Bb Db E G (7b9)
  C7sus4: [55, 58, 60, 65], // G Bb C F
  Eb9: [55, 58, 61, 65], // G Bb Db F
  Abmaj9: [55, 58, 60, 63], // G Bb C Eb
};

const SHUF = 0.07; // the "e" and "a" sixteenths land a touch late
// the house stab: sixteenths 4, 7, 11 and 14 of the bar
const STAB = [[1.5, 0.3, 1], [3, 0.45, 0.82], [5, 0.3, 0.95], [6.5, 0.3, 0.78]];
// the rolling sub: off the kick, with a sixteenth pick-up and an octave pop
const ROLL = [[1, 0, 0.45, 1], [2.5, 0, 0.2, 0.7], [3, 0, 0.45, 0.95], [5, 0, 0.45, 1], [6.5, 12, 0.2, 0.65], [7, 0, 0.4, 0.9]];
const CONGA = [[1.5, 440], [3, 310], [3.5, 310], [5.5, 440], [6.5, 440], [7, 330]];

const A_ = [
  ['A', 'Fm9', 'C5:2 F5:2 Ab5:3 G5:1^2'],
  ['A', 'Bbm9', 'Ab5:3 F5:1 Db5:4'],
  ['A', 'Fm9', 'C5:2 F5:2 Ab5:2 C6:2'],
  ['A', 'Bbm9', 'Db6:3 C6:1^2 Ab5:2 -:2'],
  ['A', 'Fm9', 'Eb5:2 F5:1 Ab5:1^2 C6:2 Ab5:2'],
  ['A', 'Bbm9', 'Bb5:3 Ab5:1 F5:2 -:2'],
  ['A', 'Dbmaj9', 'F5:2 Ab5:1 C6:1^2 Eb6:2 C6:2'],
  ['A', 'C7', 'Bb5:2 G5:2 E5:4*'],
];
const B1 = [
  ['B', 'Dbmaj9', 'F5:1 Ab5:1^2 C6:3 Ab5:1 F5:2'],
  ['B', 'Cm7', 'Eb6:2 C6:1 Bb5:1^2 G5:4'],
  ['B', 'Bbm9', 'F5:1 Ab5:1^2 Db6:3 C6:1 Ab5:2'],
  ['B', 'Fm9', 'C6:2 Ab5:1 G5:1 F5:4'],
];
const B2 = [
  ['B', 'Dbmaj9', 'F5:1 Ab5:1^2 C6:3 Ab5:1^2 Eb6:2'],
  ['B', 'Cm7', 'Eb6:2 C6:1 Bb5:1 G5:2 Bb5:2'],
  ['B', 'Bbm9', 'F5:1 Ab5:1^2 Db6:3 C6:1 Ab5:2'],
  ['B', 'C7sus4', 'C6:2 Bb5:2 G5:4*'],
];
const BREAK = [
  ['break', 'Dbmaj9', 'Ab5:4 C6:2 Ab5:2'],
  ['break', 'Cm7', 'G5:6 Bb5:2'],
  ['break', 'Bbm9', 'Db6:4 C6:2 Ab5:2'],
  ['break', 'C7', 'E5:2 G5:2 Bb5:2 C6:2'],
];
const C_ = [
  ['C', 'Fm9', 'F5:1 Ab5:1^2 C6:2 Ab5:1 C6:1^2 Eb6:2'],
  ['C', 'Bbm9', 'Db6:2 C6:1 Ab5:1 F5:2 Ab5:1 Bb5:1^2'],
  ['C', 'Eb9', 'G5:1 Bb5:1^2 Db6:2 Bb5:1 G5:1 F5:2'],
  ['C', 'Abmaj9', 'Eb6:3 C6:1^2 Bb5:1 C6:1 G5:2'],
  ['C', 'Dbmaj9', 'F5:1 Ab5:1^2 C6:2 Ab5:1 C6:1^2 Eb6:2'],
  ['C', 'Cm7', 'Eb6:2 C6:1 Bb5:1 G5:2 Bb5:1 C6:1^2'],
  ['C', 'Bbm9', 'Db6:1 C6:1 Ab5:2 F5:1 Ab5:1^2 Bb5:1 C6:1'],
  ['C', 'C7', 'Bb5:2 G5:2 E5:4*'],
];

export default {
  id: 'house',
  name: 'four quarters',
  genre: 'deep house',
  bpm: 122,
  swing: 0.5,
  kit: 'disco',
  kitDef: {
    kick: [140, 46, 0.06, 0.34, 0.66, 'sine'],
    snare: [['bandpass', 1900, 0.8, 0.95, 0.16, false], [200, 160, 0.24]],
    hat: [6500, 0.19, 0.035, 0.2],
  },
  trim: 0.78,
  keys: 'hkeys',
  bass: 'hsub',
  lead: 'hpiano',
  patches: {
    // an FM electric piano: bright on the strike, mellowing as it rings, into the tape delay
    hpiano: { wave: 'triangle', n: 2, det: 5, fm: [1, 1.4, 0.35], lp: [5500, 2200, 0.5], env: [0.003, 0.55, 0.32, 0.35], gain: 0.08, echo: 0.2 },
    hkeys: { wave: 'triangle', fm: [1, 0.8, 0.5], lp: [2400, 1100, 0.5], env: [0.01, 0.6, 0.55, 0.8], gain: 0.07, bus: 'duck' },
    // the house organ stab: a 30% pulse with a quick filter bark
    horgan: { wave: 'square', duty: 0.3, lp: [3400, 1500, 1.4], env: [0.003, 0.16, 0.4, 0.07], gain: 0.06, bus: 'duck' },
    hpad: { wave: 'sawtooth', n: 3, det: 11, lp: [500, 1500, 0.8], env: [0.25, 0.3, 0.85, 0.6], gain: 0.013, bus: 'duck' },
    hsub: { wave: 'triangle', lp: [520, 380, 0.7], env: [0.005, 0.2, 0.8, 0.07], gain: 0.2, bus: 'duck' },
    hgrit: { wave: 'sawtooth', lp: [1100, 420, 1.4], env: [0.004, 0.1, 0.35, 0.05], gain: 0.075, bus: 'duck' },
  },
  tone: 8000,
  crackle: 0,
  theme: 'arena',
  feverLead: false,
  sheet: [
    ['intro', 'Fm9', ''],
    ['intro', 'Bbm9', ''],
    ...A_,
    ...B1,
    ...B2,
    ...BREAK,
    ...C_,
    ...B2,
    ['outro', 'Dbmaj9', 'Ab5:2 F5:2 Eb5:2 C5:2'],
    ['outro', 'Fm9', 'F5:8*'],
  ],

  arrange({ add, sec, idx, ch, bar, tr }) {
    const v = VOICE[tr.sheet[bar][1]] ?? ch.notes;
    const r = ch.root;
    const bass = (p, m, dur, vel = 1) => {
      add(p, 'v', { patch: 'hsub', m, dur, vel });
      add(p, 'v', { patch: 'hgrit', m, dur: dur * 0.8, vel });
    };

    if (sec === 'break') {
      // no kick: the pad and the held chord breathe, then the riser and a snare roll build it back
      add(0, 'v', { patch: 'hpad', notes: v, dur: 3.95, vel: 1.25 });
      add(0, 'v', { patch: 'hkeys', notes: v, dur: 3.7, vel: 0.8, strum: 1 });
      if (idx < 3) bass(0, r, 3.6, 0.55);
      else for (let p = 0; p < 8; p++) bass(p, r, 0.4, 0.45 + p * 0.07);
      for (const p of [1, 3, 5, 7]) add(p, 'hat', { v: 0.35 + idx * 0.1, open: true });
      if (idx >= 1) for (let p = 0; p < 8; p++) add(p + 0.5 + SHUF, 'hat', { v: 0.15 + idx * 0.06 });
      if (idx >= 2) {
        for (let k = 0; k < 32; k++) {
          const x = ((idx - 2) * 32 + k) / 63; // 0..1 across the last two bars
          add(k * 0.25, 'noise', { type: 'bandpass', f: 300 * 30 ** x, q: 1.6, v: 0.05 + 0.38 * x * x, len: 0.35 });
        }
      }
      if (idx === 0) add(0, 'noise', { type: 'highpass', f: 4000, q: 0.5, v: 0.1, len: 1.8 }); // the drop into it
      if (idx === 3) {
        for (const p of [0, 2, 4]) add(p, 'snare', { v: 0.22 + p * 0.03 });
        for (const p of [5, 5.5, 6, 6.5, 7, 7.25, 7.5, 7.75]) add(p, 'snare', { v: 0.3 + (p - 5) * 0.14 });
      }
      // fever keeps a shaker going through it
      if (idx >= 1) for (let p = 0; p < 8; p += 0.5) add(p + (p % 1 ? SHUF : 0), 'noise', { type: 'highpass', f: 7000, q: 0.6, v: p % 1 ? 0.07 : 0.045, len: 0.045, fever: true });
      return;
    }

    const big = sec === 'C';
    const thin = sec === 'A';
    const phraseEnd = (sec === 'A' || sec === 'C') && idx === 7;

    // drums: four on the floor, clap + soft snare on 2 and 4, open hats on every "and"
    for (let p = 0; p < 8; p += 2) add(p, 'kick', { v: p % 4 ? 0.84 : p ? 0.94 : 1 }); // lighter under the clap
    for (const p of [2, 6]) {
      add(p, 'clap', {});
      add(p, 'snare', { v: 0.72 });
      add(p, 'noise', { type: 'bandpass', f: 1500, q: 0.7, v: 0.12, len: 0.3 }); // the room after the clap
    }
    for (const p of [1, 3, 5, 7]) add(p, 'hat', { v: 0.8, open: true });
    for (let p = 0; p < 8; p++) add(p + 0.5 + SHUF, 'hat', { v: thin ? 0.22 : 0.32 });
    if (idx === 0 && (sec === 'B' || big)) add(0, 'noise', { type: 'highpass', f: 5000, q: 0.5, v: 0.12, len: 1.4 }); // crash
    if (!thin) add(idx % 2 ? 3.5 : 7.5, 'noise', { type: 'bandpass', f: 2600, q: 5, v: 0.22, len: 0.03 }); // rim
    if (phraseEnd) for (const p of [6.5, 7, 7.5]) add(p, 'snare', { v: 0.35 + (p - 6.5) * 0.3 });

    // the rolling sub (simpler in the verse), pointing at the next bar's root at the end of a pair
    const next = tr.rows[bar + 1]?.ch.root ?? r;
    for (const [p, i, d, vel] of ROLL) {
      if (thin && p % 1) continue;
      const m = p === 7 && idx % 2 ? (next === r ? r + 7 : next + (next > r ? -1 : 1)) : r + i;
      bass(p, m, d, vel);
    }

    // organ stabs in the house rhythm (three in the verse), with a pick-up in the big section
    for (const [p, d, vel] of STAB) if (!(thin && p === 5)) add(p, 'v', { patch: 'horgan', notes: v, dur: d, vel });
    if (big && idx % 2) add(7.5, 'v', { patch: 'horgan', notes: v, dur: 0.2, vel: 0.7 });

    // the pumping pad
    add(0, 'v', { patch: 'hpad', notes: v, dur: 3.95, vel: thin ? 0.7 : 1 });

    // fever: shaker sixteenths, congas, and the sub doubled an octave up as an organ bass
    for (let p = 0; p < 8; p += 0.5) add(p + (p % 1 ? SHUF : 0), 'noise', { type: 'highpass', f: 7000, q: 0.6, v: p % 1 ? 0.08 : 0.05, len: 0.045, fever: true });
    for (const [p, f] of CONGA) add(p, 'slide', { wave: 'sine', f0: f, f1: f * 0.85, sweep: 0.06, len: 0.18, v: 0.1, fever: true });
    for (const [p, , d, vel] of ROLL) add(p, 'v', { patch: 'horgan', m: r + 12, dur: d * 0.8, vel: vel * 0.9, fever: true });
  },
};
