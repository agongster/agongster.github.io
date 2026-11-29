// fast break — liquid drum & bass in F minor.
// Written at 87 bpm so the chart stays on a playable eighth grid, while the drums run on
// sixteenths and thirty-seconds of it: the two-step break, the ghost notes and the shuffled
// hats all live at 174. A sine sub under a slowly phasing reese, a lush saw pad, an FM
// electric piano through the dotted echo, a drumless breakdown with a riser, then the drop.

// ---- the tune: i - VI - iv - V in F minor, then round the circle of fifths -------------
const sheet = [
  ['intro', 'Dbmaj9', ''],
  ['intro', 'C7sus4', ''],
  // A — the hook, gently: a rising arpeggio and a falling answer
  ['A', 'Fm9', 'C5:2 F5:2 Ab5:3 G5:1^2'],
  ['A', 'Dbmaj9', 'F5:4 Eb5:2 C5:1 Eb5:1'],
  ['A', 'Bbm9', 'Db5:2 F5:2 Bb5:3 Ab5:1^2'],
  ['A', 'C7sus4', 'G5:4 F5:1 G5:1^2 Bb5:2'],
  ['A', 'Fm9', 'C5:2 F5:2 Ab5:1 Bb5:1^2 C6:2'],
  ['A', 'Dbmaj9', 'Db6:3 C6:1^2 Ab5:2 F5:1 Ab5:1'],
  ['A', 'Bbm9', 'Db5:2 F5:1 Ab5:1 Bb5:2 C6:1 Db6:1^2'],
  ['A', 'C7b9', 'C6:6* Bb5:2'],
  // B — Bb, Eb, Ab, Db, G, C, F: a falling sequence that winds back home
  ['B', 'Bbm9', 'Db6:2 C6:1 Bb5:1^2 Ab5:2 F5:1 Ab5:1'],
  ['B', 'Eb13', 'G5:2 Bb5:1 C6:1^2 Db6:2 C6:1 Bb5:1'],
  ['B', 'Abmaj9', 'C6:2 Bb5:1 Ab5:1^2 G5:2 Eb5:1 G5:1'],
  ['B', 'Dbmaj9', 'F5:4 Ab5:2 C6:1 Db6:1^2'],
  ['B', 'Gm7b5', 'Bb5:2 Db6:1 Bb5:1^2 G5:2 F5:1 G5:1'],
  ['B', 'C7b9', 'E5:1 G5:1^2 Bb5:2 Db6:2 C6:1 Bb5:1'],
  ['B', 'Fm9', 'C6:2 Ab5:1 G5:1^2 F5:2 Eb5:1 C5:1'],
  ['B', 'C7sus4', 'F5:2 G5:6*'],
  // breakdown — the drums drop out, the piano floats over the pad and the echo
  ['break', 'Dbmaj9', 'F5:2 Ab5:2 C6:4'],
  ['break', 'Abmaj9', 'Bb5:3 C6:1^2 G5:4'],
  ['break', 'Bbm9', 'F5:2 Ab5:2 Db6:4'],
  ['break', 'C7sus4', 'C6:6* Bb5:2'],
  // the drop — the hook again, busier and higher
  ['drop', 'Fm9', 'C5:1 F5:1^2 Ab5:2 G5:1 Ab5:1 C6:2'],
  ['drop', 'Dbmaj9', 'Db6:2 C6:1 Ab5:1^2 F5:1 Ab5:1 Eb5:1 F5:1'],
  ['drop', 'Bbm9', 'Db5:1 F5:1^2 Bb5:2 Ab5:1 Bb5:1 Db6:2'],
  ['drop', 'C7sus4', 'C6:4 Bb5:1 G5:1^2 F5:1 G5:1'],
  ['drop', 'Fm9', 'F5:1 Ab5:1^2 C6:1 Ab5:1 Bb5:1 C6:1 Eb6:2'],
  ['drop', 'Dbmaj9', 'Db6:2 C6:1 Bb5:1^2 Ab5:1 F5:1 Ab5:1 C6:1'],
  ['drop', 'Bbm9', 'F5:1 Ab5:1^2 Bb5:2 Db6:1 C6:1^2 Bb5:1 Ab5:1'],
  ['drop', 'C7b9', 'G5:1 Bb5:1^2 C6:6*'],
  ['outro', 'Dbmaj9', 'Ab5:2 C6:2 Eb6:2 Db6:2'],
  ['outro', 'Fm9', 'C6:8*'],
];

// ---- percussion built from the raw blocks ---------------------------------------------
const CRASH = { type: 'highpass', f: 5200, q: 0.4, v: 0.2, len: 1.6 };
const RIDE = { type: 'bandpass', f: 7400, q: 1.1, len: 0.42 };
const SHAKER = { type: 'highpass', f: 8800, q: 0.7, len: 0.028 };

// the arpeggio stays under the lead: chord tones up to A4
const arpOf = (notes) => [...notes, ...notes.map((n) => n + 12)].filter((n) => n <= 69);
const RUN = [0, 1, 2, 3, 4, 3, 2, 1];

function breakdown({ add, idx, ch, up }) {
  const R = ch.root;
  add(0, 'v', { patch: 'lush', notes: ch.notes, dur: 3.95, vel: 1.05 });
  add(0, 'v', { patch: 'sub', m: R, dur: 3.85, vel: 0.7 });
  add(0, 'v', { patch: 'reese', m: R + 12, dur: 3.85, vel: 0.4 });
  add(0, 'v', { patch: 'rhodes', notes: ch.notes, dur: 3.8, vel: 0.55, strum: 1 });
  add(4, 'v', { patch: 'rhodes', notes: ch.notes, dur: 1.8, vel: 0.35, strum: 1 });
  if (idx === 0) add(0, 'noise', { ...CRASH, v: 0.14 });
  add(0, 'v', { patch: 'strings', notes: up(ch.notes, 12), dur: 3.9, vel: 0.7, fever: true });
  // a glassy arpeggio through the echo, doubling to sixteenths as the drop gets close
  const arp = arpOf(ch.notes);
  const step = idx < 2 ? 1 : 0.5;
  for (let p = 0, s = 0; p < 8; p += step, s++) {
    add(p, 'v', { patch: 'glass', m: arp[RUN[s % 8] % arp.length], dur: 0.3, vel: (idx < 2 ? 0.75 : 0.6) * (s % 2 ? 0.8 : 1) });
  }
  if (idx === 3) {
    // the build: a noise riser over the whole bar and a snare roll that tightens to thirty-seconds
    for (let k = 0; k < 32; k++) {
      const x = k / 31;
      add(k / 4, 'noise', { type: 'bandpass', f: 500 * 16 ** x, q: 1.6, v: 0.02 + 0.12 * x * x, len: 0.14 });
    }
    const roll = [4, 5, 6, 6.5, 7, 7.25, 7.5, 7.75];
    roll.forEach((p, i) => add(p, 'snare', { v: 0.3 + (0.6 * i) / (roll.length - 1) }));
  }
}

export default {
  id: 'dnb',
  name: 'fast break',
  genre: 'liquid drum & bass',
  bpm: 87,
  swing: 0.5,
  kit: 'wave',
  kitDef: {
    // short, punchy kick; a bright snare with a bit of body; tight hats
    kick: [165, 46, 0.055, 0.24, 0.72, 'sine'],
    snare: [['bandpass', 2300, 0.6, 0.7, 0.15, false], [235, 175, 0.32]],
    hat: [7600, 0.22, 0.032, 0.2],
  },
  trim: 0.97,
  keys: 'lush',
  bass: 'sub',
  lead: 'epiano',
  patches: {
    // the lead: an FM electric piano, a bright tine on the attack that melts into a soft tone
    epiano: { wave: 'triangle', n: 2, det: 5, fm: [1, 1.8, 0.3], env: [0.004, 0.5, 0.42, 0.55], gain: 0.072, echo: 0.36, wob: true },
    // a wide, slow saw pad whose filter swells open on every chord
    lush: { wave: 'sawtooth', n: 3, det: 14, lp: [600, 1500, 0.7], env: [0.45, 0.3, 0.9, 0.9], gain: 0.017, bus: 'duck', wob: true },
    // the sub, and the reese over it: three detuned saws phasing against each other
    sub: { wave: 'sine', env: [0.006, 0.25, 0.85, 0.08], gain: 0.112, bus: 'duck' },
    reese: { wave: 'sawtooth', n: 3, det: 17, lp: [480, 260, 1.2], env: [0.015, 0.35, 0.8, 0.12], gain: 0.072, bus: 'duck' },
    reeseHi: { wave: 'sawtooth', n: 3, det: 19, lp: [1300, 380, 3.5], env: [0.01, 0.3, 0.75, 0.1], gain: 0.058, bus: 'duck' },
    glass: { wave: 'triangle', fm: [4, 0.6, 0.12], env: [0.003, 0.22, 0.12, 0.25], gain: 0.09, echo: 0.4 },
  },
  tone: 11000,
  crackle: 0,
  theme: 'storm',
  feverLead: false,
  sheet,

  arrange({ add, sec, idx, ch, up }) {
    if (sec === 'break') return breakdown({ add, idx, ch, up });
    const R = ch.root;
    const gentle = sec === 'A';
    const drop = sec === 'drop';
    const outro = sec === 'outro';
    const fill = idx % 4 === 3;
    const hit = (i, k, o = {}) => add(i / 4, k, o); // i = a sixteenth at 174, i.e. a thirty-second here

    // ---- the break: two bars of two-step at 174 per row ----
    if (idx === 0 && !gentle) add(0, 'noise', { ...CRASH, v: drop ? 0.19 : 0.16 });
    if (drop && idx === 0) add(0, 'slide', { wave: 'sine', f0: 150, f1: 40, sweep: 0.5, len: 1.1, v: 0.13 }); // the sub drop
    for (const o of [0, 16]) {
      hit(o, 'kick', { v: 1 });
      hit(o + 4, 'snare', { v: 1 });
      if (!(outro && o)) hit(o + 12, 'snare', { v: 1 });
    }
    hit(10, 'kick', { v: 0.8 });
    if (!outro) hit(26, 'kick', { v: 0.8 });
    if (drop && idx % 2) hit(11, 'kick', { v: 0.5 }); // the double kick that makes it roll
    const ghosts = outro ? [] : gentle ? [7, 23] : [7, 9, 15, 23, 25, 31];
    for (const i of ghosts) if (!(fill && i > 26)) hit(i, 'snare', { v: i % 8 === 7 ? 0.24 : 0.17 });
    if (fill && !outro) [[29, 0.3], [30, 0.5], [31, 0.75]].forEach(([i, v]) => hit(i, 'snare', { v }));
    for (let i = 0; i < 32; i += 2) {
      const open = !gentle && idx % 2 === 1 && i === 30;
      hit(i, 'hat', { v: open ? 0.55 : i % 4 === 2 ? 0.8 : 0.42, open });
    }
    if (!gentle) for (let i = 1; i < 32; i += 2) hit(i, 'hat', { v: i % 4 === 3 ? 0.24 : 0.16 }); // the shuffle

    // ---- harmony: the pad on every bar, the Rhodes pushing in the bigger sections ----
    add(0, 'v', { patch: 'lush', notes: ch.notes, dur: 3.95 });
    if (gentle || outro) add(0, 'v', { patch: 'rhodes', notes: ch.notes, dur: 3.6, vel: 0.45, strum: 1 });
    else {
      add(0, 'v', { patch: 'rhodes', notes: ch.notes, dur: 1.4, vel: 0.47, strum: 1 });
      add(3, 'v', { patch: 'rhodes', notes: ch.notes, dur: 2.3, vel: 0.37, strum: 1 });
    }

    // ---- bass: the sub follows the kicks, the reese rolls over it and moves ----
    const hits = [[0, 1.15], [2.5, 0.65], [4, 1.15], [6.5, 0.65]];
    for (const [p, d] of hits) add(p, 'v', { patch: 'sub', m: R, dur: d });
    if (gentle || outro) {
      add(0, 'v', { patch: 'reese', m: R + 12, dur: 1.9, vel: 0.6 });
      add(4, 'v', { patch: 'reese', m: R + 12, dur: 1.9, vel: 0.6 });
    } else {
      const rp = drop ? 'reeseHi' : 'reese';
      for (const [p, d] of hits) add(p, 'v', { patch: rp, m: R + 12 + (p === 6.5 && idx % 2 ? 7 : 0), dur: d, vel: drop ? 1 : 0.85 });
      if (drop) add(7.5, 'v', { patch: 'reeseHi', m: R + 24, dur: 0.2, vel: 0.6 });
    }

    // ---- fever: a ride on the beat, a shaker on the sixteenths, strings and a counter-arpeggio ----
    for (let i = 0; i < 32; i += 4) hit(i, 'noise', { ...RIDE, v: i % 8 ? 0.07 : 0.045, fever: true });
    for (let i = 1; i < 32; i += 2) hit(i, 'noise', { ...SHAKER, v: 0.045, fever: true });
    add(0, 'v', { patch: 'strings', notes: up(ch.notes, 12), dur: 3.9, vel: 0.7, fever: true });
    const arp = arpOf(ch.notes);
    for (let s = 0; s < 16; s++) add(s / 2, 'v', { patch: 'glass', m: arp[RUN[s % 8] % arp.length], dur: 0.2, vel: s % 2 ? 0.27 : 0.36, fever: true });
    if (!gentle) add(0, 'v', { patch: 'reese', m: R + 24, dur: 3.8, vel: 0.25, fever: true });
  },
};
