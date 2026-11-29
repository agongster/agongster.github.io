// island time-out: roots reggae in G major with dub touches. One-drop drums (kick and rim together
// on beat 3), the guitar skank on every off-beat, an organ bubble on the sixteenths around it, a deep
// melodic bass that carries the tune, a melodica lead and a dotted-eighth tape echo. The verse is a
// one-drop, the last section turns into "rockers" (kick on 1 and 3) and fever turns it into
// "steppers" (kick on every beat) with a shaker, syndrums and a horn section doubling the calls.

const KEY = [7, 9, 11, 0, 2, 4, 6]; // G major pitch classes
const inKey = (n) => KEY.includes(((n % 12) + 12) % 12);
/** The note k steps up (or down) the G major scale from m. */
function step(m, k) {
  let n = m;
  const dir = Math.sign(k);
  for (let s = 0; s < Math.abs(k); s++) {
    do n += dir;
    while (!inKey(n));
  }
  return n;
}

// bass lines: [slot, scale steps above the chord root (or 'A' = lead into the next chord), beats, vel]
const BASS = {
  A: [
    [[0, 0, 1.4], [3, 2, 0.42], [4, 4, 0.9], [6, 5, 0.42], [7, 4, 0.42]],
    [[0, 0, 1.4], [3, 4, 0.42], [4, 2, 0.9], [6, 1, 0.42], [7, 'A', 0.42]],
  ],
  B: [
    [[0, 0, 0.9], [2, 4, 0.42], [3, 5, 0.25, 0.8], [3.5, 4, 0.25, 0.8], [4, 2, 0.9], [6, 0, 0.42], [7, 1, 0.25, 0.85], [7.5, 'A', 0.25, 0.85]],
    [[0, 0, 0.9], [2, 7, 0.42], [3, 4, 0.42], [4, 5, 0.6], [5.5, 4, 0.25, 0.8], [6, 2, 0.42], [7, 'A', 0.42]],
  ],
  C: [
    [[0, 0, 0.9], [2, 2, 0.42], [3, 4, 0.42], [4, 7, 0.6], [5, 5, 0.25, 0.8], [5.5, 4, 0.25, 0.8], [6, 2, 0.42], [7, 1, 0.25, 0.85], [7.5, 'A', 0.25, 0.85]],
    [[0, 0, 0.9], [2, 4, 0.25, 0.85], [2.5, 5, 0.25, 0.8], [3, 4, 0.42], [4, 2, 0.9], [6, 4, 0.42], [7, 5, 0.25, 0.85], [7.5, 'A', 0.25, 0.85]],
  ],
  break: [
    [[0, 0, 2.7], [6, 4, 0.42], [7, 5, 0.42]],
    [[0, 0, 1.4], [3, 2, 0.42], [4, 4, 0.6], [5, 5, 0.42], [6, 4, 0.42], [7, 'A', 0.42]],
  ],
};

// the guitar chop: bright, short, two slightly detuned strings
const SKANK = { wave: 'sawtooth', n: 2, det: 7, lp: [5000, 1800, 1.6], env: [0.002, 0.07, 0.12, 0.05], gain: 0.055 };

export default {
  id: 'reggae',
  name: 'island time-out',
  genre: 'reggae dub',
  bpm: 76,
  swing: 0.56,
  kit: 'lofi',
  kitDef: {
    kick: [105, 44, 0.1, 0.42, 0.6, 'sine'], // deep and round
    snare: [['bandpass', 2500, 1.1, 0.65, 0.1, false], [360, 300, 0.3]], // a high-tuned rimshot
    hat: [5500, 0.2, 0.035, 0.2], // low enough to get through the master filter
  },
  trim: 0.85,
  keys: 'organ',
  bass: 'dub',
  lead: 'melodica',
  patches: {
    melodica: { wave: 'square', duty: 0.36, n: 2, det: 6, lp: [3000, 2200, 1.1], env: [0.03, 0.2, 0.78, 0.13], gain: 0.055, vib: [5.2, 9], echo: 0.36 },
    dub: { wave: 'sawtooth', lp: [420, 300, 0.9], env: [0.01, 0.4, 0.72, 0.08], gain: 0.2, bus: 'duck' },
    skank: SKANK,
    skankDub: { ...SKANK, echo: 0.85 }, // the same chop, thrown into the echo
    organ: { wave: 'square', lp: [1300, 1100, 0.6], env: [0.006, 0.12, 0.75, 0.06], gain: 0.036, bus: 'duck', wob: true },
    horn: { wave: 'sawtooth', n: 2, det: 6, lp: [2000, 1300, 1], env: [0.03, 0.15, 0.7, 0.1], gain: 0.05, vib: [5, 6], echo: 0.2 },
    rimDub: { wave: 'square', lp: [2600, 900, 2], env: [0.001, 0.04, 0.01, 0.03], gain: 0.06, echo: 0.95 },
  },
  tone: 8000,
  crackle: 0.04,
  theme: 'beach',
  feverLead: false,
  // I-IV-I-V and friends; the bass and the chop make it reggae, the melodica sings over the top
  sheet: [
    ['intro', 'G', ''],
    ['intro', 'D', ''],
    // A: the verse, a one-drop with a cross-stick; the organ bubble joins halfway
    ['A', 'G', 'D5:2 G5:1 A5:1^2 B5:2 A5:1 G5:1'],
    ['A', 'C', 'E5:2 G5:2 E5:1 D5:1^2 C5:2'],
    ['A', 'G', 'D5:2 G5:1 A5:1 B5:2 D6:2'],
    ['A', 'D', 'A5:2 B5:1 A5:1^2 F#5:4'],
    ['A', 'Em', 'B5:2 G5:1 E5:1^2 G5:2 B5:2'],
    ['A', 'C', 'C6:2 G5:1 E5:1 G5:2 E5:2'],
    ['A', 'Am7', 'A5:2 C6:1 B5:1^2 A5:2 G5:1 E5:1'],
    ['A', 'D', 'F#5:2 E5:1 F#5:1^2 A5:4*'],
    // B: the lift, rimshot on the drop and the bass gets busier
    ['B', 'C', 'G5:1 A5:1^2 C6:2 B5:1 A5:1 G5:2'],
    ['B', 'D', 'F#5:2 A5:1 F#5:1^2 D5:2 E5:1 F#5:1'],
    ['B', 'Bm7', 'D6:2 B5:1 A5:1^2 F#5:2 A5:1 B5:1'],
    ['B', 'Em', 'E5:1 F#5:1^2 G5:2 B5:4'],
    ['B', 'C', 'G5:1 A5:1^2 C6:2 B5:1 A5:1 G5:1 E5:1'],
    ['B', 'D', 'F#5:2 A5:1 D6:1^2 C6:2 A5:1 F#5:1'],
    ['B', 'Em', 'G5:1 B5:1^2 E6:2 D6:1 B5:1 G5:2'],
    ['B', 'D', 'A5:2 B5:1 C6:1^2 D6:4*'],
    // break: dub it out, the band drops away and the echo takes over
    ['break', 'C', 'E5:2 G5:2 C6:2 G5:2'],
    ['break', 'D', 'A5:4 F#5:2 G5:1 A5:1^2'],
    // C: rockers, the busiest melodica line of the song
    ['C', 'G', 'G5:1 A5:1^2 B5:1 D6:1 E6:2 D6:1 B5:1'],
    ['C', 'C', 'C6:1 B5:1 A5:1 G5:1^2 E5:2 G5:1 A5:1'],
    ['C', 'D', 'D6:1 C6:1^2 A5:1 F#5:1 A5:2 D6:1 C6:1'],
    ['C', 'Em', 'G5:2 F#5:1 G5:1^2 B5:4'],
    ['C', 'G', 'G5:1 A5:1^2 B5:1 D6:1 E6:1 D6:1 B5:1 G5:1'],
    ['C', 'C', 'C6:1 B5:1^2 A5:1 G5:1 E5:1 G5:1^2 C6:2'],
    ['C', 'Am7', 'E6:1 D6:1^2 C6:1 A5:1 C6:2 B5:1 A5:1'],
    ['C', 'D', 'A5:1 B5:1^2 C6:1 B5:1 A5:4*'],
    ['outro', 'C', 'E5:2 G5:2 C6:2 B5:1 A5:1^2'],
    ['outro', 'G', 'G5:8*'],
  ],

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const next = tr.rows[bar + 1]?.ch ?? ch;
    const brk = sec === 'break';
    const big = sec === 'C' || sec === 'outro';
    const fill = idx === 7 || sec === 'outro';

    // ---- the bass carries the tune
    const lines = BASS[brk ? 'break' : big ? 'C' : sec === 'B' ? 'B' : 'A'];
    let prev = ch.root;
    for (const [p, k, d, v = 1] of lines[sec === 'outro' ? 0 : idx % 2]) {
      let m;
      if (k === 'A') {
        const to = next.root;
        m = step(to, prev > to ? 1 : -1);
        if (m === prev) m = step(to, prev > to ? -1 : 1);
        if (m < 33) m = step(to, 1);
      } else m = step(ch.root, k);
      add(p, 'v', { patch: 'dub', m, dur: d, vel: p === 4 ? v * 0.85 : v }); // a touch softer under the drop
      prev = m;
    }

    // ---- the skank on every off-beat, and the organ bubbling on the sixteenths around it
    if (brk) {
      // dub break: the band drops out, a held organ, chops thrown into the echo, a rim that echoes
      add(0, 'v', { patch: 'organ', notes: ch.notes, dur: 3.8, vel: 0.55 });
      for (const p of [3, 7]) add(p, 'v', { patch: 'skankDub', notes: ch.notes, dur: 0.16, vel: 1 });
      add(4, 'v', { patch: 'rimDub', m: 74, dur: 0.05, vel: 1 });
      for (let p = 0; p < 8; p += 2) add(p, 'hat', { v: 0.5 });
      if (idx === 0) {
        add(6, 'slide', { wave: 'triangle', f0: 520, f1: 1040, sweep: 0.45, len: 0.6, v: 0.05 }); // a siren, far away
      } else {
        add(4, 'kick', { v: 1 });
        [[5, 0.3], [5.5, 0.38], [6, 0.48], [6.5, 0.58]].forEach(([p, v]) => add(p, 'snare', { v }));
        add(7, 'tom', { f: 196 });
        add(7.5, 'tom', { f: 147 });
      }
      for (let p = 0; p < 8; p++) add(p, 'noise', { type: 'highpass', f: 6500, q: 0.7, v: p % 2 ? 0.09 : 0.06, len: 0.045, fever: true });
      return;
    }
    for (const p of [1, 3, 5, 7]) {
      const dub = p === 7 && idx % 4 === 3; // every fourth bar the last chop is thrown into the echo
      add(p, 'v', { patch: dub ? 'skankDub' : 'skank', notes: ch.notes, dur: 0.16, vel: p === 1 || p === 5 ? 0.85 : 1 });
      add(p, 'noise', { type: 'bandpass', f: 3200, q: 1.2, v: 0.12, len: 0.025 }); // the pick scraping the muted strings
      add(p, 'v', { patch: 'skank', notes: up(ch.notes), dur: 0.12, vel: 0.4, fever: true }); // fever: the chop doubled an octave up
    }
    if (sec !== 'A' && idx % 2 === 1) add(7.5, 'v', { patch: 'skank', notes: ch.notes, dur: 0.1, vel: 0.5 }); // the double chop
    if (sec !== 'A' || idx >= 4) {
      for (let b = 0; b < 8; b += 2) {
        add(b + 0.5, 'v', { patch: 'organ', notes: [ch.root + 12, ch.root + 19], dur: 0.14, vel: 0.85 });
        add(b + 1.5, 'v', { patch: 'organ', notes: ch.notes, dur: 0.14, vel: 0.7 });
      }
    }

    // ---- drums: one-drop in the verse, rockers in the last section, steppers in fever
    const kicks = big ? [0, 4] : [4];
    for (const p of kicks) add(p, 'kick', { v: p === 4 ? 0.92 : 0.85 });
    if (sec === 'A') {
      // cross-stick on the drop
      add(4, 'noise', { type: 'bandpass', f: 2300, q: 2.5, v: 0.3, len: 0.03 });
      add(4, 'slide', { wave: 'triangle', f0: 620, f1: 540, sweep: 0.02, len: 0.07, v: 0.2 });
    } else {
      add(4, 'snare', { v: 0.72 });
      if (idx % 4 === 3) add(4, 'v', { patch: 'rimDub', m: 74, dur: 0.05, vel: 0.6 }); // a dub echo off the rim
    }
    if (sec === 'B' && idx % 2 === 1) add(7.5, 'kick', { v: 0.55 });
    const sixteenths = sec !== 'A';
    for (let p = 0; p < 8; p += sixteenths && big ? 0.5 : 1) {
      const off = p % 2 === 1;
      add(p, 'hat', { v: p % 1 ? 0.3 : off ? 0.8 : 0.55, open: off && p === 7 && big && idx % 2 === 1 });
    }
    if (sixteenths && !big) for (const p of [3.5, 7.5]) add(p, 'hat', { v: 0.32 });
    if (fill) {
      [[6, 0.55], [6.5, 0.42]].forEach(([p, v]) => add(p, 'snare', { v }));
      add(7, 'tom', { f: 196 });
      add(7.5, 'tom', { f: 147 });
      if (sec === 'B') add(6, 'slide', { wave: 'sine', f0: 1100, f1: 260, sweep: 0.28, len: 0.34, v: 0.1 }); // syndrum
    }

    // ---- fever: steppers kick, a shaker on the sixteenths, syndrums, horns doubling the calls an octave down
    for (const p of [0, 2, 6]) if (!kicks.includes(p)) add(p, 'kick', { v: 0.6, fever: true });
    for (let p = 0; p < 8; p += 0.5) add(p, 'noise', { type: 'highpass', f: 6500, q: 0.7, v: p % 1 ? 0.05 : p % 2 ? 0.1 : 0.07, len: 0.045, fever: true });
    if (idx % 4 === 3) add(6.5, 'slide', { wave: 'sine', f0: 1100, f1: 260, sweep: 0.28, len: 0.34, v: 0.11, fever: true });
    if (bar % 2 === 0) {
      for (const n of tr.melody) if (n.bar === bar) add(n.slot - bar * 8, 'v', { patch: 'horn', m: n.midi - 12, dur: n.len * 0.45, vel: 0.8, fever: true });
    }
  },
};
