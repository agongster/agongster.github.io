// crown the king — anthemic future bass in E-flat major, the victory lap of the setlist.
// Written at 80 bpm so the chart stays on a playable eighth grid; it feels like 160 half-time:
// kick and snare on the backbeat, hats on sixteenths, snare rolls on thirty-seconds.
// Huge detuned supersaw chords stab in a bouncy syncopated rhythm and pump against the kick
// (the 'duck' bus, plus their own re-struck envelopes), a deep sine sub with a saw edge, a bright
// vocal-chop / bell lead through the dotted echo, a soft pad-and-piano verse, and a snare roll
// and noise riser into each drop, which lands after a split second of silence.

// ---- the tune --------------------------------------------------------------------------
// verse: I - V - vi - IV, then ii - V11 to build. drops: the "royal road", IV - V - iii - vi.
const sheet = [
  ['intro', 'Abmaj9', ''],
  ['intro', 'Bb11', ''],
  // A — the verse, soft: "crown the king" rising, and a falling answer
  ['A', 'Ebadd9', 'Bb4:2 Eb5:1 F5:1^2 G5:4'],
  ['A', 'Bb', 'F5:2 D5:2 Bb4:2 C5:1 D5:1'],
  ['A', 'Cm7', 'C5:2 Eb5:1 F5:1^2 G5:4'],
  ['A', 'Abmaj9', 'Ab5:3 G5:1^2 Eb5:2 C5:2'],
  ['A', 'Ebadd9', 'Bb4:2 Eb5:1 F5:1^2 G5:2 Bb5:2'],
  ['A', 'Bb', 'C6:2 Bb5:1 F5:1 D5:2 F5:2'],
  // ...the build: four on the floor, a snare roll and a riser
  ['A', 'Fm7', 'F5:2 Ab5:2 C6:2 Ab5:1 Bb5:1^2'],
  ['A', 'Bb11', 'C6:2 Bb5:1 C6:1^2 Eb6:4*'],
  // B — the drop: a chopped-vocal hook falling down the royal road
  ['B', 'Abmaj9', 'C6:1 C6:1^2 Bb5:1 C6:1 Eb6:2 Bb5:2'],
  ['B', 'Bb11', 'Ab5:1 Ab5:1^2 G5:1 Ab5:1 C6:2 Ab5:2'],
  ['B', 'Gm7', 'G5:1 G5:1^2 F5:1 G5:1 Bb5:2 D6:2'],
  ['B', 'Cm9', 'Eb6:2 D6:1 C6:1^2 Bb5:4'],
  ['B', 'Abmaj9', 'C6:1 C6:1^2 Bb5:1 C6:1 Eb6:2 Bb5:2'],
  ['B', 'Bb11', 'Ab5:1 Ab5:1^2 G5:1 Ab5:1 C6:2 Eb6:2'],
  ['B', 'Ebadd9', 'Bb5:1 Bb5:1^2 G5:1 Bb5:1 C6:2 D6:2'],
  ['B', 'Ebadd9', 'Eb6:6* Bb5:2'],
  // break — piano and pad, then a one-bar build
  ['break', 'Cm9', 'G5:2 Bb5:2 C6:4'],
  ['break', 'Bb11', 'Ab5:2 Bb5:2 C6:2 Bb5:1 C6:1^2'],
  // C — the second drop, the hook with every gap filled
  ['C', 'Abmaj9', 'C6:1 C6:1^2 Bb5:1 C6:1 Eb6:2 C6:1 Bb5:1'],
  ['C', 'Bb11', 'Ab5:1 Ab5:1^2 G5:1 Ab5:1 C6:2 Ab5:1 F5:1^2'],
  ['C', 'Gm7', 'G5:1 G5:1^2 F5:1 G5:1 Bb5:2 D6:1 Bb5:1^2'],
  ['C', 'Cm9', 'Eb6:2 D6:1 C6:1^2 Bb5:4'],
  ['C', 'Abmaj9', 'C6:1 C6:1^2 Bb5:1 C6:1 Eb6:2 C6:1 Bb5:1'],
  ['C', 'Bb11', 'Ab5:1 Ab5:1^2 G5:1 Ab5:1 C6:2 Eb6:1 C6:1'],
  ['C', 'Cm9', 'Eb6:1 D6:1^2 C6:1 Bb5:1 C6:2 G5:2'],
  ['C', 'Bbsus4', 'C6:2 Eb6:1 C6:1^2 Bb5:4*'],
  // outro — IV to I, and the crown
  ['outro', 'Abmaj9', 'Eb5:2 G5:2 Bb5:2 C6:2'],
  ['outro', 'Ebadd9', 'Eb6:8*'],
];

// ---- the band ----------------------------------------------------------------------------
// wide supersaw voicings (G3..Eb5), kept under the drop melody, which lives at F5..Eb6
const VOX = {
  Ebadd9: [58, 63, 65, 67, 70],
  Bb: [58, 62, 65, 70, 74],
  Cm7: [55, 60, 63, 67, 70],
  Abmaj9: [56, 60, 63, 67, 70],
  Fm7: [56, 60, 63, 65, 72],
  Bb11: [58, 63, 65, 68, 72],
  Gm7: [55, 58, 62, 65, 70],
  Cm9: [55, 60, 63, 70, 74],
  Bbsus4: [58, 63, 65, 70, 75],
};

// the drop's chord stabs (eighth slots): a 3-3-2 bounce, and its answer with a push onto beat 3
const STABS = [
  [0, 1.5, 3, 4.5, 6, 7],
  [0, 1.5, 3, 4, 5.5, 7],
];
const KICKS = [
  [0, 3, 4.5],
  [0, 3, 5.5],
];

const shaker = (add, p, v, fever = false) => add(p, 'noise', { type: 'highpass', f: 7200, q: 0.7, v, len: 0.045, fever });
const snap = (add, p, v) => add(p, 'noise', { type: 'bandpass', f: 2300, q: 1.4, v, len: 0.075 });
const crash = (add, p, v, fever = false) => add(p, 'noise', { type: 'highpass', f: 4800, q: 0.5, v, len: 1.9, fever });

/** A snare roll from slot a to b on a grid of `step`, swelling from v0 to v1. */
function roll(add, a, b, step, v0, v1) {
  for (let p = a; p < b - 1e-6; p += step) add(p, 'snare', { v: v0 + ((v1 - v0) * (p - a)) / (b - a) });
}

/** A noise riser: overlapping bursts climbing from f0 to f1 Hz and swelling from v0 to v1. */
function riser(add, a, b, f0, f1, v0, v1) {
  for (let p = a; p < b - 1e-6; p += 0.25) {
    const k = (p - a) / (b - a);
    add(p, 'noise', { type: 'bandpass', f: f0 * (f1 / f0) ** k, q: 1.6, v: v0 + (v1 - v0) * k * k, len: 0.17 });
  }
}

/** The verse piano: a broken chord in eighths (or two soft block chords), below the melody. */
function piano(add, ch, full, vel = 1) {
  const pn = [ch.root + 12, ...ch.notes];
  if (!full) {
    add(0, 'v', { patch: 'piano', notes: pn, dur: 1.9, vel: 0.9 * vel, strum: 1 });
    add(4, 'v', { patch: 'piano', notes: ch.notes, dur: 1.9, vel: 0.65 * vel, strum: 1 });
    return;
  }
  const order = [0, 2, 3, 4, 1, 3, 4, 2];
  order.forEach((k, p) => add(p, 'v', { patch: 'piano', m: pn[Math.min(k, pn.length - 1)], dur: 0.9, vel: (p % 2 ? 0.6 : 0.85) * vel }));
}

function verse({ add, idx, ch }) {
  const full = idx >= 2;
  add(0, 'v', { patch: 'air', notes: ch.notes, dur: 3.95 });
  piano(add, ch, full);
  add(0, 'v', { patch: 'sub', m: ch.root, dur: 1.9, vel: 0.85 });
  add(4, 'v', { patch: 'sub', m: ch.root, dur: 1.7, vel: 0.75 });
  if (!full) {
    add(0, 'kick', { v: 0.75 });
    for (const p of [2, 6]) snap(add, p, 0.2);
    for (let p = 0; p < 8; p++) shaker(add, p, p % 2 ? 0.05 : 0.03);
  } else {
    for (const p of idx % 2 ? [0, 3, 4.5] : [0, 3]) add(p, 'kick', { v: p ? 0.8 : 0.9 });
    for (const p of [2, 6]) {
      add(p, 'snare', { v: 0.5 });
      snap(add, p, 0.16);
    }
    for (let p = 0; p < 8; p++) add(p, 'hat', { v: p % 2 ? 0.55 : 0.35 });
    for (let p = 0.5; p < 8; p++) shaker(add, p, 0.035);
    if (idx === 5) {
      add(7, 'hat', { v: 0.6, open: true });
      roll(add, 7, 8, 0.5, 0.25, 0.4);
    }
  }
  // fever: four on the floor, open hats, a clap on the backbeat and the supersaws already breathing
  for (const p of [2, 4, 6]) if (p !== 4 || !full || idx % 2 === 0) add(p, 'kick', { v: 0.6, fever: true });
  for (const p of [1, 3, 5, 7]) add(p, 'hat', { v: 0.5, open: true, fever: true });
  for (const p of [2, 6]) add(p, 'clap', { fever: true });
  for (const p of [0, 2, 4, 6]) add(p, 'v', { patch: 'bed', notes: ch.notes, dur: 0.95, vel: 0.6, fever: true });
}

/** Two bars (or, in the break, one) climbing into a drop. `last` is the bar that ends in silence. */
function build({ add, ch, sym }, last, short) {
  const vox = VOX[sym] ?? VOX_OF(ch);
  add(0, 'v', { patch: 'air', notes: ch.notes, dur: last ? 3.3 : 3.95 });
  if (!last) {
    piano(add, ch, true, 0.9);
    for (const p of [0, 2, 4, 6]) {
      add(p, 'v', { patch: 'swell', notes: vox, dur: 0.9, vel: 0.75 });
      add(p, 'v', { patch: 'sub', m: ch.root, dur: 0.9 });
      add(p, 'kick', { v: 0.8 });
    }
    for (let p = 0; p < 8; p++) add(p, 'hat', { v: p % 2 ? 0.6 : 0.4 });
    roll(add, 0, 8, 1, 0.2, 0.45);
    riser(add, 0, 8, 300, 1500, 0.006, 0.04);
  } else {
    // the swell chords speed up to eighths, everything climbs, and stops dead an eighth early:
    // the last eighth before the drop is just the melody
    for (let p = 0; p < 7; p++) add(p, 'v', { patch: 'swell', notes: vox, dur: 0.4, vel: 0.75 + p * 0.05 });
    for (const p of [0, 2, 4, 6]) add(p, 'v', { patch: 'sub', m: ch.root, dur: p === 6 ? 0.4 : 0.9 });
    for (const p of [0, 2, 4, 5, 6, 6.5]) add(p, 'kick', { v: 0.8 });
    add(0, 'v', { patch: 'rise', notes: vox, dur: 3.4 });
    if (short) {
      roll(add, 0, 4, 1, 0.3, 0.5);
      roll(add, 4, 5.5, 0.5, 0.55, 0.75);
      roll(add, 5.5, 7, 0.25, 0.8, 1);
      riser(add, 0, 7, 500, 9000, 0.01, 0.15);
    } else {
      roll(add, 0, 4, 0.5, 0.45, 0.65);
      roll(add, 4, 7, 0.25, 0.65, 1);
      riser(add, 0, 7, 1500, 9000, 0.04, 0.15);
    }
  }
  // fever: open hats and a shaker on the sixteenths
  for (const p of [1, 3, 5]) add(p, 'hat', { v: 0.5, open: true, fever: true });
  if (!last) add(7, 'hat', { v: 0.5, open: true, fever: true });
  for (let p = 0.5; p < (last ? 7 : 8); p++) shaker(add, p, 0.05, true);
}

/** The drops. `end` is the bar under a crown hold: three stabs, then one big held chord. */
function drop({ add, sec, idx, ch, sym }, end = false) {
  const vox = VOX[sym] ?? VOX_OF(ch);
  const big = sec === 'C';
  const odd = idx % 2;
  const R = end ? [0, 1.5, 3] : STABS[odd];
  if (idx === 0 && !end) {
    crash(add, 0, 0.13);
    add(0.08, 'slide', { wave: 'sine', f0: 120, f1: 46, sweep: 0.5, len: 1.1, v: 0.2 }); // the impact, just behind the kick
  } else if (idx === 4 || end) crash(add, 0, 0.09);
  R.forEach((p, i) => {
    const next = R[i + 1] ?? (end ? 4 : 8);
    const dur = ((next - p) / 2) * 0.8;
    add(p, 'v', { patch: 'saw', notes: vox, dur });
    add(p, 'v', { patch: 'sub', m: ch.root + (p === 7 ? 12 : 0), dur: ((next - p) / 2) * 0.95 });
    add(p, 'v', { patch: 'body', m: ch.root + 12 + (p === 7 ? 12 : 0), dur: Math.min(dur, 0.45) });
  });
  if (end) {
    // the first drop rings out into the break; the others hand over to the next bar
    const ring = sec === 'B' ? 3 : 1.95;
    add(4, 'v', { patch: 'wavy', notes: vox, dur: ring, vel: 1.1 });
    add(4, 'v', { patch: 'sub', m: ch.root, dur: ring - 0.1 });
  } else if (big) {
    // the second drop breathes underneath its stabs as well
    for (const p of [0, 2, 4, 6]) add(p, 'v', { patch: 'bed', notes: vox, dur: 0.95, vel: 0.5 });
  }
  // drums
  for (const p of end ? [0, 3] : KICKS[odd]) add(p, 'kick', { v: p ? 0.85 : 1 });
  for (const p of end ? [2] : [2, 6]) {
    add(p, 'snare', { v: 1 });
    add(p, 'clap', {});
  }
  if (big) {
    // sixteenths, and on every other bar a trap-style triplet roll to finish it
    const trip = odd && !end;
    for (let p = 0; p < (end || trip ? 6 : 8); p += 0.5) add(p, 'hat', { v: p % 1 ? 0.3 : p % 2 ? 0.7 : 0.5 });
    if (trip) for (let k = 0; k < 6; k++) add(6 + k / 3, 'hat', { v: 0.32 + k * 0.05 });
  }
  if (!big) {
    for (let p = 0; p < (end ? 6 : 8); p++) add(p, 'hat', { v: p % 2 ? 0.7 : 0.45 });
    if (!end) for (const p of [3.5, 7.5]) add(p, 'hat', { v: 0.3 });
  }
  if (big && !end) for (let p = 0.5; p < 8; p++) shaker(add, p, 0.04);
  if (odd && !end && !big) add(7, 'hat', { v: 0.55, open: true });
  if (idx === 3) roll(add, 7, 8, 0.25, 0.35, 0.8);
  if (end && sec !== 'B') roll(add, 6, 8, big ? 0.25 : 0.5, 0.3, 0.85);
  // fever: a wavy supersaw bed pumping on every beat, claps doubled, open hats, a shaker and crashes
  for (const p of [0, 2, 4, 6]) add(p, 'v', { patch: 'bed', notes: vox, dur: 0.95, vel: 0.62, fever: true });
  for (const p of [2, 6]) add(p, 'clap', { fever: true });
  for (const p of [1, 3, 5]) add(p, 'hat', { v: 0.5, open: true, fever: true });
  for (let p = 0.5; p < 8; p++) shaker(add, p, 0.05, true);
  if (idx % 2 === 0) crash(add, 0, 0.07, true);
  if (!(end && sec === 'B')) add(7.5, 'kick', { v: 0.55, fever: true });
}

function VOX_OF(ch) {
  return [ch.root + 24, ...ch.notes].filter((n, i, a) => a.indexOf(n) === i).sort((a, b) => a - b);
}

export default {
  id: 'future',
  name: 'crown the king',
  genre: 'future bass',
  bpm: 80,
  swing: 0.5,
  kit: 'wave',
  // a punchy kick with a long tail, a fat snappy snare (a clap rides on it in the drops), crisp hats
  kitDef: {
    kick: [180, 47, 0.075, 0.36, 0.94, 'sine'],
    snare: [['bandpass', 2100, 0.6, 0.6, 0.21, false], [235, 165, 0.32]],
    hat: [8200, 0.15, 0.035, 0.24],
  },
  trim: 0.65,
  keys: 'glow',
  bass: 'sub',
  lead: 'chop',
  patches: {
    // the lead: two detuned pulses through a resonant filter that closes like a vowel, with an FM
    // "ping" on the attack and vibrato that blooms on the holds — half vocal chop, half bell
    chop: { wave: 'square', n: 2, det: 7, lp: [5200, 2300, 3], env: [0.004, 0.14, 0.62, 0.12], gain: 0.074, vib: [5.6, 13], fm: [2, 0.45, 0.07], echo: 0.24 },
    // the supersaw stab: seven saws spread over ±26 cents
    saw: { wave: 'sawtooth', n: 7, det: 26, lp: [5600, 2800, 0.7], env: [0.007, 0.22, 0.55, 0.09], gain: 0.027, bus: 'duck' },
    // the same wall, swelling in on every beat: the pump
    swell: { wave: 'sawtooth', n: 5, det: 22, lp: [1500, 3600, 0.6], env: [0.13, 0.2, 0.85, 0.18], gain: 0.02, bus: 'duck' },
    // a soft unfiltered (cheap) bed under the second drop and in the fever layer: it fills the gaps
    // between the stabs and swells back in on every beat (the fever layer skips the ducking bus,
    // so there it pumps only by re-striking)
    bed: { wave: 'triangle', n: 3, det: 18, env: [0.13, 0.2, 0.85, 0.18], gain: 0.026, bus: 'duck' },
    // the held chord under each crown note, with the slow pitch wobble future bass chords have
    wavy: { wave: 'sawtooth', n: 5, det: 22, lp: [1800, 3400, 0.6], env: [0.05, 0.4, 0.8, 0.5], gain: 0.02, vib: [4.4, 11], bus: 'duck' },
    // the held intro / outro chord
    glow: { wave: 'sawtooth', n: 5, det: 18, lp: [1100, 2600, 0.6], env: [0.3, 0.6, 0.75, 1.4], gain: 0.02, bus: 'duck' },
    // the verse pad and piano
    air: { wave: 'sawtooth', n: 3, det: 12, lp: [650, 1300, 0.5], env: [0.5, 0.4, 0.9, 0.9], gain: 0.02, bus: 'duck' },
    piano: { wave: 'triangle', fm: [1, 1.1, 0.3], lp: [3200, 1000, 0.4], env: [0.003, 0.8, 0.16, 0.5], gain: 0.075, echo: 0.18 },
    // a pure sine sub, and a saw an octave up so small speakers hear the bass line too
    sub: { wave: 'sine', env: [0.004, 0.25, 0.85, 0.07], gain: 0.17, bus: 'duck' },
    body: { wave: 'sawtooth', lp: [600, 320, 1.1], env: [0.003, 0.18, 0.55, 0.07], gain: 0.05, bus: 'duck' },
    // a chord that swells up from nothing with its filter opening: the pitched half of the riser
    rise: { wave: 'sawtooth', n: 3, det: 30, lp: [300, 4500, 2.5], env: [2.6, 0.1, 1, 0.06], gain: 0.007 },
  },
  tone: 11000,
  crackle: 0,
  theme: 'space',
  feverLead: true,
  sheet,
  arrange(ctx) {
    const { sec, idx, bar, tr } = ctx;
    const c = { ...ctx, sym: tr.sheet[bar][1] };
    if (sec === 'A') return idx < 6 ? verse(c) : build(c, idx === 7, false);
    if (sec === 'break') {
      if (idx === 0) return breakdown(c);
      return build(c, true, true);
    }
    if (sec === 'B' || sec === 'C') return drop(c, idx === 7);
    return drop({ ...c, idx: 1 }, true); // outro
  },
};

/** The break's first bar: the drop falls away to piano, pad and a long sub. */
function breakdown({ add, ch }) {
  add(0, 'v', { patch: 'air', notes: ch.notes, dur: 3.95, vel: 1.1 });
  piano(add, ch, true, 0.9);
  add(0, 'v', { patch: 'sub', m: ch.root, dur: 3.6 });
  add(0, 'kick', { v: 0.6 });
  for (let p = 0; p < 8; p++) shaker(add, p, p % 2 ? 0.045 : 0.025);
  for (const p of [1, 3, 5, 7]) add(p, 'hat', { v: 0.45, open: true, fever: true });
  for (const p of [0, 2, 4, 6]) add(p, 'v', { patch: 'bed', notes: ch.notes, dur: 0.95, vel: 0.5, fever: true });
}
