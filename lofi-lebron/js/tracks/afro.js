// jollof jumper — sunny afrobeats in A major at 104 bpm, with a little highlife and amapiano in it.
// The kick walks the lilting 3-3-2 (beat 1, the "and" of 2, beat 4) with a rimshot on 2 and 4 and a
// woodblock clave clicking in the gaps; shakers run sixteenths with the "and" accented; a woody,
// overdriven log drum carries the bass and slides between notes; congas and a talking drum bend
// their pitch in the fills. On top: a clean, thin highlife guitar picking a looping line in thirds
// and sixths, a low marimba in dotted eighths, warm electric-piano chords leaning on the off-beats,
// and a soft, breathy sax singing short pentatonic calls and answers. The verse vamps I-IV; the hook
// loops IV-V-vi-I; a breakdown strips it to percussion and log drum before the last, busiest hook.

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const KEY = [9, 11, 1, 2, 4, 6, 8]; // A major pitch classes
const inKey = (n) => KEY.includes(((n % 12) + 12) % 12);
/** The note k steps up (or down) the A major scale from m. */
function step(m, k) {
  let n = m;
  const dir = Math.sign(k);
  for (let s = 0; s < Math.abs(k); s++) {
    do n += dir;
    while (!inKey(n));
  }
  return n;
}
const fold = (n, lo, hi) => {
  while (n < lo) n += 12;
  while (n > hi) n -= 12;
  return n;
};

// ---- the tune ------------------------------------------------------------------------------
// A: the verse, a gentle call on the tonic and a sweet answer over IV
const VERSE = [
  ['A', 'Aadd9', 'E5:1 F#5:1^2 A5:2 F#5:2 E5:2'],
  ['A', 'Dmaj9', 'F#5:3 E5:1^2 C#5:4'],
  ['A', 'Aadd9', 'E5:1 F#5:1^2 A5:2 B5:2 A5:2'],
  ['A', 'Dmaj9', 'F#5:2 E5:1 C#5:1 E5:4'],
  ['A', 'F#m7', 'C#6:2 B5:1 A5:1^2 F#5:2 A5:2'],
  ['A', 'Dmaj9', 'B5:3 A5:1 F#5:2 E5:2'],
  ['A', 'Bm7', 'F#5:2 A5:1 B5:1^2 D6:2 B5:2'],
  ['A', 'E', 'C#6:1 B5:1^2 G#5:2 B5:4*'],
];
// B: the hook, IV-V-vi-I: a skipping "da-da DAA, da-da DAA" call and a falling answer
const HOOK = [
  ['B', 'Dmaj9', 'F#5:1 A5:1^2 B5:2 A5:1 F#5:1 A5:2'],
  ['B', 'Eadd9', 'G#5:2 B5:2 E5:4'],
  ['B', 'F#m7', 'F#5:1 A5:1^2 C#6:2 B5:1 A5:1 F#5:2'],
  ['B', 'Aadd9', 'B5:2 A5:1 F#5:1^2 E5:4'],
  ['B', 'Dmaj9', 'F#5:1 A5:1^2 B5:2 A5:1 F#5:1 A5:2'],
  ['B', 'Eadd9', 'B5:1 C#6:1^2 B5:2 G#5:2 E5:2'],
  ['B', 'F#m7', 'A5:1 C#6:1^2 E6:2 C#6:1 B5:1 A5:2'],
  ['B', 'Aadd9', 'B5:1 A5:1^2 F#5:2 A5:4*'],
];
// break: percussion and log drum only, the sax floating long notes over vi-V-IV-V
const BREAK = [
  ['break', 'F#m7', 'A5:2 B5:1 A5:1^2 F#5:4'],
  ['break', 'Eadd9', 'E5:2 G#5:2 E5:4'],
  ['break', 'Dmaj9', 'A5:2 F#5:1 A5:1 B5:2 C#6:2'],
  ['break', 'E', 'C#6:2 B5:1 G#5:1^2 B5:4*'],
];
// C: the last hook with every gap filled
const CLIMAX = [
  ['C', 'Dmaj9', 'F#5:1 A5:1^2 B5:2 A5:1 F#5:1 A5:1 B5:1'],
  ['C', 'Eadd9', 'G#5:1 B5:1^2 E6:2 C#6:1 B5:1 G#5:2'],
  ['C', 'F#m7', 'F#5:1 A5:1^2 C#6:2 B5:1 A5:1 C#6:1 E6:1'],
  ['C', 'Aadd9', 'C#6:2 B5:1 A5:1^2 F#5:1 A5:1 E5:2'],
  ['C', 'Dmaj9', 'A5:1 A5:1^2 F#5:1 A5:1 B5:1 A5:1 F#5:2'],
  ['C', 'Eadd9', 'G#5:1 B5:1^2 C#6:1 B5:1 G#5:2 E5:2'],
  ['C', 'F#m7', 'A5:1 C#6:1^2 E6:2 C#6:1 B5:1 A5:1 C#6:1'],
  ['C', 'Aadd9', 'C#6:2 B5:1 C#6:1^2 A5:4*'],
];

const SHEET = [
  ['intro', 'Dmaj9', ''],
  ['intro', 'E', ''],
  ...VERSE,
  ...HOOK,
  ...BREAK,
  ...CLIMAX,
  ['outro', 'Dmaj9', 'F#5:2 A5:2 B5:2 C#6:2'],
  ['outro', 'Aadd9', 'A5:8*'],
];

// ---- the band --------------------------------------------------------------------------------
// log drum: [slot, scale steps above the bar's low note ('n' = a step into the next bar's), beats,
// velocity, 1 = slide into it from the previous note]. Two bars per section, alternating.
const LOG = {
  A: [
    [[0, 0, 1.2, 1], [3, 0, 0.45, 0.8], [4.5, 4, 0.4, 0.75], [6, 7, 0.5, 0.85, 1], [7.5, 4, 0.25, 0.6]],
    [[0, 0, 1.2, 1], [3, 0, 0.45, 0.8], [4.5, 7, 0.4, 0.75, 1], [5.5, 4, 0.4, 0.7], [7, 'n', 0.45, 0.8]],
  ],
  B: [
    [[0, 0, 0.9, 1], [1.5, 0, 0.35, 0.7], [3, 7, 0.45, 0.85, 1], [4, 4, 0.4, 0.75], [5.5, 0, 0.4, 0.8], [6.5, 2, 0.3, 0.65], [7, 4, 0.4, 0.75]],
    [[0, 0, 0.9, 1], [1.5, 0, 0.35, 0.7], [3, 4, 0.45, 0.85], [4.5, 7, 0.4, 0.8, 1], [5.5, 4, 0.35, 0.7], [6, 2, 0.35, 0.7], [7, 'n', 0.45, 0.8, 1]],
  ],
  break: [
    [[0, 0, 1.3, 1], [2.5, 0, 0.3, 0.65], [3, 7, 0.5, 0.9, 1], [4.5, 4, 0.4, 0.8], [5.5, 0, 0.4, 0.8], [7, 7, 0.5, 0.85, 1]],
    [[0, 0, 0.8, 1], [1.5, 4, 0.35, 0.75], [2.5, 7, 0.35, 0.8, 1], [4, 4, 0.4, 0.8], [5, 2, 0.35, 0.7], [6, 0, 0.4, 0.8], [7, 'n', 0.45, 0.85, 1]],
  ],
  C: [
    [[0, 0, 0.7, 1], [1, 0, 0.25, 0.6], [1.5, 0, 0.35, 0.75], [3, 7, 0.45, 0.9, 1], [4, 4, 0.35, 0.8], [5, 4, 0.25, 0.6], [5.5, 0, 0.35, 0.8], [6.5, 2, 0.3, 0.7], [7, 4, 0.4, 0.8]],
    [[0, 0, 0.7, 1], [1.5, 0, 0.35, 0.75], [2.5, 4, 0.3, 0.7], [3, 7, 0.45, 0.9, 1], [4.5, 7, 0.35, 0.75], [5.5, 4, 0.35, 0.75], [6, 2, 0.35, 0.7], [7, 'n', 0.45, 0.85, 1]],
  ],
};
// highlife guitar: [slot, top note in scale steps above the chord root, 3 = a third under it, 6 = a sixth]
const GTR = [[0, 7, 6], [1, 4, 3], [1.5, 5, 3], [2.5, 4, 3], [3, 2, 6], [4, 7, 6], [5, 5, 3], [5.5, 4, 3], [6.5, 2, 6], [7, 4, 3]];
// marimba in dotted eighths (3+3+3+3+2+2 sixteenths): [slot, scale steps above the root]
const MAR = [[0, 0], [1.5, 4], [3, 7], [4.5, 4], [6, 2], [7, 4]];
// electric piano on the off-beats, in a 3+5 sixteenth push (the "and" of 1, the "e" of 2): [slot, beats, velocity]
const EP = {
  A: [[1, 0.6, 0.8], [2.5, 0.35, 0.55], [5, 0.6, 0.75]],
  B: [[1, 0.6, 0.85], [2.5, 0.35, 0.6], [5, 0.6, 0.8], [6.5, 0.35, 0.55]],
  C: [[1, 0.5, 0.9], [2.5, 0.35, 0.65], [5, 0.5, 0.85], [6.5, 0.35, 0.65]],
};
// congas: [slot, 'l' low open, 'h' high open, 's' slap, velocity]
const CONGA = {
  B: [[1, 's', 0.8], [1.5, 'h', 0.7], [3, 'h', 0.8], [3.5, 'l', 0.7], [5, 's', 0.8], [6.5, 'h', 0.7], [7, 'l', 0.8], [7.5, 'l', 0.6]],
  C: [[0.5, 'h', 0.5], [1, 's', 0.85], [1.5, 'h', 0.75], [2.5, 'h', 0.5], [3, 'h', 0.85], [3.5, 'l', 0.75], [5, 's', 0.85], [5.5, 'h', 0.5], [6.5, 'h', 0.75], [7, 'l', 0.85], [7.5, 'l', 0.65]],
};
// the agogo bell (fever): [slot, high?]
const AGOGO = [[0, 1], [1, 0], [1.5, 1], [3, 1], [4, 0], [5, 1], [6, 1], [7, 0]];
// talking-drum licks: [slot, from Hz, to Hz, sweep s, velocity]
const TALK = {
  short: [[6, 180, 290, 0.07, 0.8], [6.5, 290, 170, 0.1, 0.9], [7, 200, 320, 0.06, 0.85], [7.5, 320, 160, 0.14, 1]],
  long: [[4, 160, 260, 0.1, 0.7], [5, 260, 180, 0.09, 0.8], [5.5, 190, 300, 0.06, 0.8], [6, 300, 200, 0.08, 0.85], [6.5, 210, 330, 0.06, 0.9], [7, 330, 220, 0.07, 0.9], [7.5, 240, 150, 0.16, 1]],
};

export default {
  id: 'afro',
  name: 'jollof jumper',
  genre: 'afrobeats',
  bpm: 104,
  swing: 0.53,
  kit: 'disco',
  kitDef: {
    kick: [150, 47, 0.06, 0.3, 0.66, 'sine'], // round and short, so the log drum has room
    snare: [['bandpass', 3100, 1.3, 0.42, 0.07, false], [440, 400, 0.22]], // a tight rimshot
    hat: [8500, 0.12, 0.03, 0.2],
  },
  trim: 0.9,
  keys: 'ajKeys',
  bass: 'ajLogHold',
  lead: 'ajSax',
  patches: {
    // the lead: a soft, breathy sax — a gently driven saw through a vowel-ish filter, a little scoop
    // into every note, a puff of breath on the attack, vibrato and a touch of tape echo
    ajSax: { wave: 'sawtooth', drive: 0.12, lp: [3400, 2200, 1.8], hp: [260, 0.6], env: [0.03, 0.22, 0.74, 0.15], gain: 0.075, vib: [5.4, 11], bend: [-45, 0.07], chiff: [0.022, 1500, 0.06], echo: 0.24 },
    // the log drum: a driven sine with two partials, knocked sharp and falling onto pitch
    ajLog: { wave: 'sine', parts: [[2, 0.22], [3, 0.07]], drive: 0.4, lp: [1700, 450, 0.9], env: [0.002, 0.3, 0.22, 0.1], gain: 0.2, bend: [170, 0.045], chiff: [0.04, 650, 0.025], bus: 'duck' },
    ajLogHold: { wave: 'sine', parts: [[2, 0.22], [3, 0.07]], drive: 0.4, lp: [1500, 400, 0.9], env: [0.002, 0.9, 0.3, 0.4], gain: 0.2, bend: [170, 0.045], bus: 'duck' },
    // clean highlife guitar: thin (high-passed), bright, a pick on every note
    ajGtr: { wave: 'sawtooth', lp: [6000, 3200, 1.2], hp: [650, 0.7], env: [0.002, 0.16, 0.1, 0.07], gain: 0.1, chiff: [0.02, 3400, 0.012], echo: 0.1 },
    // marimba: a sine bar with its fourth-harmonic overtone and a mallet ping
    ajMar: { wave: 'sine', parts: [[4, 0.12]], fm: [5, 0.9, 0.03], env: [0.001, 0.26, 0.04, 0.12], gain: 0.07, bus: 'duck' },
    // warm electric piano: a soft 1:1 FM bark that mellows as it rings
    ajEP: { wave: 'sine', fm: [1, 1.5, 0.4], lp: [3200, 1500, 0.5], env: [0.004, 0.35, 0.45, 0.25], gain: 0.05, bus: 'duck', wob: true },
    ajKeys: { wave: 'sine', fm: [1, 1.5, 0.6], lp: [3200, 1300, 0.5], env: [0.004, 1.2, 0.4, 0.6], gain: 0.05, bus: 'duck', wob: true }, // the held intro chord
    // fever: a soft horn section singing chord tones under the sax, and the agogo bell
    ajHorn: { wave: 'sawtooth', lp: [1900, 1200, 1], hp: [220, 0.6], env: [0.035, 0.15, 0.7, 0.12], gain: 0.03, vib: [5, 7], echo: 0.15 },
    ajBell: { wave: 'sine', fm: [2.7, 1.6, 0.05], hp: [500, 0.7], env: [0.001, 0.1, 0.02, 0.06], gain: 0.03 },
  },
  tone: 11000,
  crackle: 0,
  theme: 'dusk',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const brk = sec === 'break';
    const verse = sec === 'A';
    const dense = sec === 'C';
    const outro = sec === 'outro';
    const style = brk ? 'break' : dense ? 'C' : verse ? 'A' : 'B';
    const lastOfRun = (verse || sec === 'B' || dense) ? idx === 7 : brk ? idx === 3 : outro;
    const lo = fold(ch.root, 38, 49); // the log drum lives at D2..C#3
    const nextLo = fold((tr.rows[bar + 1] ?? tr.rows[bar]).ch.root, 38, 49);

    // ---- percussion building blocks
    const shaker = (p, v, x = {}) => add(p, 'noise', { type: 'highpass', f: 6500, q: 0.8, v, len: 0.05, ...x });
    const click = (p, v = 1, x = {}) => {
      add(p, 'slide', { wave: 'triangle', f0: 1760, f1: 1660, sweep: 0.012, len: 0.04, v: 0.13 * v, ...x });
      add(p, 'noise', { type: 'bandpass', f: 2500, q: 3, v: 0.06 * v, len: 0.014, ...x });
    };
    const conga = (p, kind, v = 1, x = {}) => {
      if (kind === 's') {
        add(p, 'noise', { type: 'bandpass', f: 1900, q: 1.1, v: 0.12 * v, len: 0.035, ...x });
        add(p, 'slide', { wave: 'sine', f0: 430, f1: 360, sweep: 0.02, len: 0.06, v: 0.07 * v, ...x });
      } else {
        const f = kind === 'h' ? 330 : 220;
        add(p, 'slide', { wave: 'sine', f0: f * 1.12, f1: f, sweep: 0.03, len: 0.22, v: 0.13 * v, ...x });
        add(p, 'noise', { type: 'bandpass', f: 1200, q: 1, v: 0.03 * v, len: 0.015, ...x });
      }
    };
    const talk = (lick, x = {}) => {
      for (const [p, f0, f1, sweep, v] of TALK[lick]) {
        add(p, 'slide', { wave: 'sine', f0, f1, sweep, len: sweep + 0.15, v: 0.15 * v, ...x });
        add(p, 'slide', { wave: 'triangle', f0: f0 * 2, f1: f1 * 2, sweep, len: sweep + 0.06, v: 0.03 * v, ...x });
      }
    };
    const clap = (p, v = 1, x = {}) => {
      for (let i = 0; i < 3; i++) add(p + i * 0.04, 'noise', { type: 'bandpass', f: 1400, q: 1.1, v: 0.15 * v, len: i === 2 ? 0.1 : 0.018, ...x });
    };
    const crash = (v = 1) => add(0, 'noise', { type: 'highpass', f: 5200, q: 0.4, v: 0.09 * v, len: 1.4 });

    // ---- the log drum: knocks on the grid, slides between notes
    const logNote = (p, m, beats, vel, from, x = {}) => {
      if (from != null && from !== m) {
        const len = beats * tr.beat + 0.12;
        add(p, 'slide', { wave: 'sine', f0: hz(from), f1: hz(m), sweep: 0.075, len, v: 0.18 * vel, ...x });
        add(p, 'slide', { wave: 'triangle', f0: hz(from + 12), f1: hz(m + 12), sweep: 0.075, len: len * 0.6, v: 0.05 * vel, ...x });
      } else add(p, 'v', { patch: 'ajLog', m, dur: beats, vel, ...x });
    };
    const logLine = LOG[style === 'break' || style === 'C' || style === 'A' ? style : 'B'][outro ? 0 : idx % 2];
    let prev = lo;
    for (const [p, k, beats, vel, glide] of logLine) {
      let m;
      if (k === 'n') {
        m = step(nextLo, prev > nextLo ? 1 : -1);
        if (m === prev) m = step(nextLo, prev > nextLo ? -1 : 1);
      } else m = step(lo, k);
      logNote(p, m, beats, vel, glide ? prev : null);
      // fever: the same line an octave up as a short wooden knock
      add(p, 'slide', { wave: 'triangle', f0: hz(m + 12) * 1.06, f1: hz(m + 12), sweep: 0.03, len: Math.min(0.3, beats * tr.beat), v: 0.05 * vel, fever: true });
      prev = m;
    }

    // ---- drums: the 3-3-2 kick, rimshot on 2 and 4, a clave clicking in the gaps, sixteenth shakers
    const kicks = brk
      ? idx < 2 ? [[0, 1]] : [[0, 1], [3, 0.8], [6, 0.85]]
      : verse ? [[0, 1], [3, 0.8], [6, 0.9]]
      : dense ? [[0, 1], [3, 0.85], [4, 0.6], [6, 0.9], ...(idx % 2 ? [[7.5, 0.5]] : [])]
      : [[0, 1], [3, 0.85], [4, 0.55], [6, 0.9]];
    for (const [p, v] of kicks) add(p, 'kick', { v });
    if (!brk) {
      for (const p of [2, 6]) add(p, 'snare', { v: verse ? (idx < 4 ? 0.55 : 0.7) : 0.8 });
      if (!verse) for (const p of [2, 6]) clap(p, dense ? 1 : 0.8);
    } else if (idx >= 2) add(6, 'snare', { v: 0.5 });
    if (!verse || idx >= 4 || brk) for (const p of [1.5, 3.5, 5, 7]) click(p, p === 7 ? 0.8 : 1);
    for (let s = 0; s < 16; s++) {
      const acc = [0.6, 0.35, 1, 0.5][s % 4];
      const lift = verse ? (idx < 4 ? 0.65 : 0.8) : brk ? 0.85 : 1;
      shaker(s / 2, 0.12 * acc * lift);
    }
    if (!verse && !brk && idx % 2 === 1) add(7, 'hat', { v: 0.7, open: true });
    if (idx === 0 && (sec === 'B' || dense)) crash(dense ? 1.2 : 1);

    // congas: the hook and the last hook; fills from the talking drum at the ends of phrases
    const lick = brk ? null : lastOfRun ? (dense || outro ? 'long' : 'short') : (sec === 'B' || dense) && idx === 3 ? 'short' : null;
    if (CONGA[style]) for (const [p, k, v] of CONGA[style]) if (!lick || p < TALK[lick][0][0]) conga(p, k, v); // make room for the lick
    if (lick) talk(lick);

    // ---- the breakdown: percussion and log drum only, building into the last hook
    if (brk) {
      if (idx === 0) add(0, 'noise', { type: 'highpass', f: 4000, q: 0.5, v: 0.08, len: 1.8 }); // the floor drops away
      for (const [p, k, v] of [[1, 's', 0.6], [3, 'h', 0.7], [3.5, 'l', 0.6], [5, 's', 0.6], [7, 'l', 0.7]]) if (!(idx === 3 && p >= 4)) conga(p, k, v);
      if (idx === 1) talk('short');
      if (idx === 3) {
        talk('long');
        // a swelling wash of noise, rising into the hook
        for (let k = 0; k < 16; k++) add(k * 0.5, 'noise', { type: 'bandpass', f: 400 * 2 ** (k / 3.2), q: 1.4, v: 0.015 + 0.09 * (k / 15) ** 2, len: 0.3 });
      }
      // fever keeps the agogo and a second shaker going through it
      for (const [p, hi] of AGOGO) add(p, 'v', { patch: 'ajBell', m: hi ? 81 : 76, dur: 0.1, vel: hi ? 0.9 : 0.75, fever: true });
      for (let s = 1; s < 16; s += 2) add(s / 2, 'noise', { type: 'bandpass', f: 9000, q: 0.9, v: 0.035, len: 0.06, fever: true });
      return;
    }

    // ---- the guitar: a thin, bright highlife line in thirds and sixths (from bar 3 of the verse)
    const gr = fold(ch.root, 52, 63);
    if (!verse || idx >= 2) {
      for (const [p, deg, iv] of GTR) {
        const top = step(gr, deg);
        const vel = (p % 2 === 0 ? 1 : 0.8) * (verse ? 0.85 : 1);
        add(p, 'v', { patch: 'ajGtr', notes: [step(top, iv === 3 ? -2 : -5), top], dur: 0.22, vel });
      }
    }

    // ---- electric piano on the off-beats (from the second half of the verse)
    if (!verse || idx >= 4) {
      const ep = ch.notes.slice(-3); // three notes, rootless: the log drum has the root
      for (const [p, beats, vel] of EP[dense ? 'C' : verse ? 'A' : 'B']) add(p, 'v', { patch: 'ajEP', notes: ep, dur: beats, vel, strum: 1 });
    }

    // ---- marimba in dotted eighths: the hook and the last hook; a fever extra in the verse
    const mr = fold(ch.root, 50, 61);
    for (const [p, deg] of MAR) add(p, 'v', { patch: 'ajMar', m: step(mr, deg), dur: 0.3, vel: p % 1 ? 0.8 : 1, fever: verse });
    if (dense) for (const [p, deg] of [[2.5, 2], [5.5, 7]]) add(p, 'v', { patch: 'ajMar', m: step(mr, deg), dur: 0.25, vel: 0.65 });

    // ---- fever: agogo bell, a second shaker and congas in the verse, horns harmonising under the sax
    for (const [p, hi] of AGOGO) add(p, 'v', { patch: 'ajBell', m: hi ? 81 : 76, dur: 0.1, vel: hi ? 0.9 : 0.75, fever: true });
    for (let s = 1; s < 16; s += 2) add(s / 2, 'noise', { type: 'bandpass', f: 9000, q: 0.9, v: 0.035, len: 0.06, fever: true });
    if (verse) for (const [p, k, v] of CONGA.B) conga(p, k, v * 0.8, { fever: true });
    if (!verse) {
      const pcs = new Set([ch.root, ...ch.notes].map((n) => n % 12));
      const under = (m) => { for (let x = m - 3; x > m - 10; x--) if (pcs.has(x % 12)) return x; return m - 12; }; // the chord tone a third or so below
      for (const n of tr.melody) {
        if (n.bar !== bar) continue;
        add(n.slot - bar * 8, 'v', { patch: 'ajHorn', m: under(n.midi), dur: Math.min(n.len * 0.5, 1.6) * 0.9, vel: 0.85, fever: true });
      }
    }
  },
};
