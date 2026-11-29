// courtside bossa — a warm, breezy bossa nova in F major. Nylon-string comping on the
// syncopated bossa clave, cross-stick clicks and a shaker instead of a kit, a soft
// upright bass on root and fifth, and a flute singing the tune over jazzy changes:
// the II7 lift (G9), ii-V-I turnarounds, a minor-iv (Bbm6) sigh and a tritone sub.

// chord tones the bass plays: the fifth above, or the fifth below when that keeps it under B2
const fifthOf = (r) => (r + 7 <= 47 ? r + 7 : r - 5);
const NUDGE = 0.00037; // of an eighth, ~88 µs (see `hit` below)

// the head: rising to the 6th on a held, syncopated note, answered down the scale
const HEAD = [
  ['Fmaj7', 'C5:2 E5:1 A5:5^2'],
  ['G9', 'G5:3 F5:1^2 E5:2 B4:2'],
  ['Gm9', 'D5:2 F5:1 Bb5:5^2'],
  ['C13', 'A5:3 G5:1 E5:2 D5:2'],
  ['Fmaj9', 'C5:2 E5:1 A5:3^2 C6:2'],
  ['D7b9', 'A5:3 F#5:1 D5:2 F#5:2'],
  ['Cm9', 'G5:2 Bb5:1 G5:1^2 F5:2 Eb5:2'],
  ['F13', 'D5:6* -:2'],
];

// the bridge: up to IV, a minor-iv sigh, then climbing to the top of the tune
const BRIDGE = [
  ['Bbmaj9', 'F5:1 A5:1^2 D6:3 C6:1 A5:2'],
  ['Eb9', 'Db6:2 Bb5:1 G5:1 F5:3 -:1'],
  ['Am7', 'E5:1 G5:1^2 C6:3 B5:1 G5:2'],
  ['D7b9', 'C6:3 A5:1^2 F#5:2 Eb5:2'],
  ['Gm9', 'D5:1 F5:1^2 Bb5:3 A5:1 Bb5:2'],
  ['Bbm6', 'Db6:3 Bb5:1^2 G5:4'],
  ['Am7', 'E5:1 G5:1 A5:2 C6:2 E6:2'],
  ['D7b9', 'D6:2 C6:1 A5:1^2 F#5:4*'],
];

// the "solo chorus": two turnarounds, the busiest the flute gets, ending on the tritone sub
const SOLO = [
  ['Fmaj9', 'C6:2 A5:1 G5:1^2 A5:2 C6:1 D6:1'],
  ['D7b9', 'Eb6:3 D6:1^2 C6:2 A5:2'],
  ['Gm9', 'Bb5:2 G5:1 F5:1^2 G5:2 Bb5:1 C6:1'],
  ['C13', 'D6:3 C6:1^2 A5:4'],
  ['Am7', 'E6:2 C6:1 B5:1 C6:2 E5:1 G5:1'],
  ['D7b9', 'F#5:2 A5:1 C6:1^2 Eb6:2 D6:2'],
  ['Gm9', 'Bb5:2 A5:1 G5:1 F5:2 D5:1 F5:1'],
  ['Gb7', 'Ab5:2 E5:2 Db5:4*'],
];

// the head again, ornamented, heading for the ending
const HEAD2 = [
  ['Fmaj7', 'C5:2 E5:1 A5:3^2 C6:2'],
  ['G9', 'B5:3 A5:1^2 G5:2 F5:2'],
  ['Gm9', 'D5:2 F5:1 Bb5:3^2 D6:2'],
  ['C13', 'C6:2 A5:1 G5:1 E5:4'],
  ['Fmaj9', 'C6:3 A5:1^2 G5:2 E5:2'],
  ['D7b9', 'A5:3 F#5:1 D5:2 F#5:2'],
  ['Gm9', 'G5:2 Bb5:1 A5:1 F5:2 D5:2'],
  ['C13', 'E5:3 G5:1^2 Bb5:2 A5:2'],
];

const rows = (sec, list) => list.map(([ch, mel]) => [sec, ch, mel]);

const SHEET = [
  ['intro', 'Gm9', ''], ['intro', 'C13', ''],
  ...rows('A', HEAD),
  ...rows('B', BRIDGE),
  ['break', 'Gm9', 'G5:4 Bb5:2 A5:2'],
  ['break', 'C13', 'E5:4 -:2 G5:1 A5:1^2'],
  ...rows('C', SOLO),
  ...rows('A2', HEAD2),
  ['outro', 'Bbm6', 'F5:2 G5:2 Bb5:2 Db6:2'], // the minor-iv: Db leans into the final C
  ['outro', 'Fmaj9', 'C6:8*'],
];

export default {
  id: 'bossa',
  name: 'courtside bossa',
  genre: 'bossa nova',
  bpm: 126,
  swing: 0.5,
  kit: 'lofi',
  // a felt-soft kick, a cross-stick click (woody knock + short click) for the "snare",
  // and a soft shaker for the hat that counts you in
  kitDef: {
    kick: [92, 46, 0.07, 0.26, 0.5, 'sine'],
    snare: [['bandpass', 2400, 2.2, 0.42, 0.03, false], [620, 520, 0.36]],
    hat: [5200, 0.1, 0.045, 0.14],
  },
  trim: 1.0,
  keys: 'nylon',
  bass: 'upright',
  lead: 'flute',
  patches: {
    // nylon guitar: a bright pluck whose filter closes fast, then a soft ring
    nylon: { wave: 'sawtooth', lp: [2600, 900, 0.6], env: [0.003, 0.32, 0.22, 0.22], gain: 0.1 },
    // upright bass: a woody pluck (fundamental plus a little 2nd/3rd harmonic) that fades
    upright: { wave: 'sawtooth', lp: [800, 300, 0.6], env: [0.006, 0.28, 0.5, 0.09], gain: 0.25 },
    // flute: a breathy brightness on the attack (fm that dies away), then a soft tone with
    // a vibrato that eases in on the long notes, and a little tape echo
    flute: { wave: 'triangle', lp: [3600, 2600, 0.5], fm: [1, 0.5, 0.06], env: [0.03, 0.18, 0.78, 0.14], gain: 0.082, vib: [5.2, 11], echo: 0.2 },
    // fever extras: a vibraphone that answers the long notes, and a soft string pad
    vibes: { wave: 'sine', fm: [4, 0.35, 0.25], env: [0.002, 1.4, 0.12, 0.5], gain: 0.05, echo: 0.25 },
    silk: { wave: 'sawtooth', n: 2, det: 9, lp: [1800, 1800, 0.5], env: [0.5, 0.2, 1, 0.6], gain: 0.012, wob: true },
  },
  tone: 7800,
  crackle: 0,
  theme: 'harbor',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const odd = bar % 2 === 1; // sections start on even bars, so this is the 2-bar clave's second half
    const next = tr.rows[bar + 1]?.ch ?? ch;
    const fifth = fifthOf(ch.root);
    const full = sec !== 'A';
    const soft = full ? 1 : 0.86; // the first head is played a touch gentler, so the song builds
    // in the fuller sections the guitar anticipates the next chord on the "and" of 4 at the end of
    // each 2-bar phrase, and then doesn't strike it again on the downbeat
    const pushes = (b) => {
      const r = tr.rows[b];
      const n = tr.rows[b + 1];
      return Boolean(r && n) && b % 2 === 1 && ['B', 'C', 'A2'].includes(r.sec) && n.sec !== 'break' && b + 1 < tr.bars - 1;
    };
    // Noise bursts (shaker, cabasa, cross-stick) are nudged 88 µs off the grid: at 126 bpm an eighth is a
    // whole number of samples at 44.1 kHz, and a burst that starts exactly on a sample can leak one
    // sample at full gain (a click) before its envelope starts.
    const hit = (p, kind, o) => add(p + NUDGE, kind, o);
    const shaker = (p, v, fever = false) => hit(p, 'noise', { type: 'highpass', f: 4200, q: 0.6, v: v * 1.8, len: 0.05, fever });
    // fever strings an octave over the guitar, but never at or above the flute's lowest note in the bar
    const lo = Math.min(200, ...tr.melody.filter((n) => n.bar === bar).map((n) => n.midi));
    const high = up(ch.notes, 12).filter((m) => m < lo - 1);
    const strings = () => add(0, 'v', { patch: 'silk', notes: high.length >= 2 ? high : ch.notes, dur: 3.9, fever: true });

    if (sec === 'break') {
      // a breath: one ringing chord, the bass holding, a soft shaker; the second bar clicks back in
      add(0, 'v', { patch: 'nylon', notes: ch.notes, dur: 3.6, vel: 1, strum: 1 });
      add(5, 'v', { patch: 'nylon', notes: ch.notes, dur: 1.2, vel: 0.6, strum: 1 });
      add(0, 'v', { patch: 'upright', m: ch.root, dur: 1.4 });
      add(3, 'v', { patch: 'upright', m: fifth, dur: 2.6, vel: 0.85 });
      for (let p = 0; p < 8; p++) shaker(p, p % 2 ? 0.07 : 0.045);
      if (idx === 1) {
        [4, 5, 6, 7].forEach((p, i) => hit(p, 'snare', { v: 0.45 + i * 0.15 }));
        add(7, 'kick', { v: 0.6 });
      }
      strings();
      return;
    }

    // ---- guitar: the bossa clave, 3 then 2 ----
    const stabs = odd ? [2, 5] : pushes(bar - 1) ? [3, 6] : [0, 3, 6];
    for (const p of stabs) add(p, 'v', { patch: 'nylon', notes: ch.notes, dur: 0.8, vel: (p === 0 ? 1 : 0.85) * soft, strum: 1 });
    if (pushes(bar)) add(7, 'v', { patch: 'nylon', notes: next.notes, dur: 1.4, vel: 0.95, strum: 1 });

    // ---- bass: root on 1, fifth on 3, each picked up by an eighth before it ----
    add(0, 'v', { patch: 'upright', m: ch.root, dur: 1.35, vel: soft });
    add(3, 'v', { patch: 'upright', m: fifth, dur: 0.42, vel: 0.7 * soft });
    add(4, 'v', { patch: 'upright', m: fifth, dur: full ? 1.35 : 1.8, vel: soft });
    if (full) add(7, 'v', { patch: 'upright', m: next.root, dur: 0.42, vel: 0.7 });

    // ---- drums: a soft kick under the bass, cross-stick on the clave, shaker ----
    add(0, 'kick', { v: 0.9 });
    add(4, 'kick', { v: 0.75 });
    if (full) for (const p of [3, 7]) add(p, 'kick', { v: 0.45 });
    for (const p of odd ? [2, 5] : [0, 3, 6]) hit(p, 'snare', { v: p === 0 ? 0.6 : 0.8 });
    if (full) for (let p = 0; p < 8; p += 0.5) shaker(p, p % 1 ? 0.035 : p % 2 ? 0.07 : 0.05);
    else for (let p = 0; p < 8; p++) shaker(p, p % 2 ? 0.065 : 0.045);

    // ---- fever: strings, a vibraphone answering the long notes, more percussion ----
    strings();
    if (!full) {
      for (const p of [3, 7]) add(p, 'kick', { v: 0.45, fever: true });
      for (let p = 0.5; p < 8; p++) shaker(p, 0.035, true);
    }
    for (let p = 0.5; p < 8; p++) hit(p, 'noise', { type: 'highpass', f: 8000, q: 0.5, v: 0.04, len: 0.03, fever: true });
    for (const n of tr.melody) {
      if (n.bar !== bar || n.len < 4) continue;
      const s = n.slot - bar * 8;
      const answer = up(ch.notes, 12).filter((m) => m <= n.midi - 3).reverse().slice(0, 3);
      answer.forEach((m, i) => s + 2 + i < 8 && add(s + 2 + i, 'v', { patch: 'vibes', m, dur: 1, vel: 1 - i * 0.15, fever: true }));
    }
  },
};
