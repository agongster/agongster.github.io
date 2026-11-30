// hot hand cha-cha — a Cuban cha-cha-chá as a charanga would play it: verse in A minor, the coro in
// C major. A wooden flute sings the tune (a breathy puff on every note, vibrato on the long ones) and a
// violin section answers it in thirds and chops the "cha-cha-chá" on 4-and-1. Underneath: a piano
// montuno in octaves with a third inside, pushing the off-beats and anticipating each chord; an
// upright bass (cha-cha bass in the verse, an anticipating tumbao from the coro on); a güiro scraping
// long-short-short; congas (heel-toe, a slap on 2, open tones on 4 and its "and"); timbales playing
// cáscara on the shell in the verse, a bell on the beats after that, small fills and an abanico roll
// into every new section. Fever brings maracas, a bongo bell, a quinto, sustained violins and a
// trumpet section punching with the violins.

const rows = (sec, list) => list.map(([ch, mel]) => [sec, ch, mel]);

// verse: the same lilting call four times (3 + 1 + 2 + cha-cha), each answered by a falling line
const VERSE = [
  ['Am', 'A4:3 C5:1 E5:2 A5:1 A5:1^2'],
  ['E7', 'G#5:3 F5:1 E5:2 -:2'],
  ['Am', 'C5:3 E5:1 A5:2 C6:1 B5:1^2'],
  ['E7', 'G#5:4 E5:2 B4:2'],
  ['Am', 'A4:3 C5:1 E5:2 G5:1 G5:1^2'],
  ['A7', 'A5:3 G5:1 E5:2 C#5:2'],
  ['Dm', 'D5:3 F5:1 A5:2 D6:1 C6:1^2'],
  ['G7', 'B5:4* -:2 G5:1 F5:1^2'],
];

// the coro: one hook ("hot · hand · — · cha-cha") three times over the tonic, then sequenced up on G7
const CORO = [
  ['C', 'E5:2 G5:2 -:2 C6:1 C6:1^2'],
  ['F', 'A5:3 C6:1 A5:2 F5:2'],
  ['C', 'E5:2 G5:2 -:2 C6:1 C6:1^2'],
  ['G7', 'D6:2 B5:2 G5:4'],
  ['C', 'E5:2 G5:2 -:2 C6:1 C6:1^2'],
  ['F', 'A5:3 C6:1 D6:2 C6:2'],
  ['G7', 'G5:2 B5:2 -:2 D6:1 D6:1^2'],
  ['C', 'C6:6* G5:2'],
];

// the mambo: the flute's busiest lines round the circle of fifths, then E7 and a G7 that hands over to the last coro
const MAMBO = [
  ['Am', 'A5:1 C6:1^2 E6:2 C6:1 A5:1^2 E5:1 A5:1'],
  ['Dm', 'D6:3 C6:1 A5:2 F5:2'],
  ['G7', 'G5:1 B5:1^2 D6:2 B5:1 G5:1^2 F5:1 G5:1'],
  ['C', 'C6:3 D6:1 E6:4'],
  ['F', 'C6:1 A5:1^2 F5:2 A5:1 C6:1^2 D6:1 C6:1'],
  ['E7', 'B5:2 G#5:1 E5:1 D6:2 B5:2'],
  ['Am', 'C6:2 B5:1 A5:1 E5:2 A5:1 C6:1^2'],
  ['G7', 'D6:2 B5:1 G5:1 F5:4*'],
];

const SHEET = [
  ['intro', 'Am', ''], ['intro', 'E7', ''],
  ...rows('A', VERSE),
  ...rows('B', CORO),
  ['break', 'F', 'A5:4 C6:2 A5:2'],
  ['break', 'E7', 'G#5:4 -:2 E5:1 G#5:1^2'],
  ...rows('C', MAMBO),
  ...rows('B2', CORO),
  ['outro', 'G7', 'G5:2 A5:1 B5:1^2 D6:2 B5:2'],
  ['outro', 'C', 'C6:8*'],
];

// violins answering the flute while it holds or rests, in thirds: [slot, [lower, upper], beats]
const ANSWER = {
  'A1': [[6, [68, 71], 0.45], [7, [71, 74], 0.45]],
  'A3': [[1, [71, 74], 0.45], [2, [69, 72], 0.45], [3, [68, 71], 0.9]],
  'A7': [[4, [74, 77], 0.45], [5, [71, 74], 0.45]],
  'B3': [[5, [67, 71], 0.45], [6, [71, 74], 0.45], [7, [72, 76], 0.45]],
  'B7': [[2, [76, 79], 0.45], [3, [77, 81], 0.45], [4, [76, 79], 0.9]],
  'break0': [[1, [65, 69], 0.45], [2, [69, 72], 0.45], [3, [72, 76], 0.9]],
  'break1': [[1, [71, 74], 0.45], [2, [68, 71], 0.45], [3, [64, 68], 0.9]],
  'C3': [[5, [76, 79], 0.45], [6, [74, 77], 0.45], [7, [69, 72], 0.45]],
  'C7': [[5, [71, 74], 0.45], [6, [69, 72], 0.45], [7, [67, 71], 0.45]],
};
ANSWER.B23 = ANSWER.B3;
ANSWER.B27 = ANSWER.B7;

// piano montuno, a two-bar guajeo: [slot, which chord tone is on top (0 = lowest), velocity].
// Slot 7 already plays the next bar's chord (the anticipation), so the next bar leaves its 1 empty.
const MONTUNO = [
  [[1, 2, 0.95], [2, 1, 0.7], [3, 2, 0.9], [5, 1, 0.9], [6, 0, 0.7], [7, 1, 0.95]],
  [[1, 1, 0.9], [2, 0, 0.7], [3, 1, 0.9], [4, 2, 0.75], [5, 1, 0.9], [7, 2, 0.95]],
];
const MONTUNO_VERSE = [[1, 1, 0.8], [3, 2, 0.85], [5, 1, 0.8], [7, 2, 0.9]];
// cáscara (on the timbale shell), 3-2: [slot, velocity]
const CASCARA = [
  [[0, 1], [2, 0.75], [4, 1], [5, 0.7], [7, 0.85]],
  [[1, 0.7], [2, 0.85], [4, 1], [6, 0.85]],
];

const pcs = (c) => [...c.notes, c.root].map((n) => n % 12);
/** Chord tones of `c` between lo and hi, ascending. */
const tones = (c, lo, hi) => {
  const p = pcs(c);
  const out = [];
  for (let m = lo; m <= hi; m++) if (p.includes(m % 12)) out.push(m);
  return out;
};

export default {
  id: 'chacha',
  name: 'hot hand cha-cha',
  genre: 'cha-cha-chá',
  bpm: 120,
  swing: 0.5,
  kit: 'disco',
  kitDef: {
    kick: [118, 50, 0.05, 0.22, 0.5, 'sine'], // a soft, round bombo under the band
    snare: [['bandpass', 2400, 1.1, 0.34, 0.09, false], [500, 440, 0.24]], // a timbale rim shot: a crack and a metal ring
    hat: [6500, 0.11, 0.03, 0.12], // maracas, for the count-in
  },
  trim: 1.15,
  keys: 'ccHold',
  bass: 'ccBass',
  lead: 'ccFlute',
  patches: {
    // wooden charanga flute: a breathy puff on the attack and a little scoop, a strong fundamental with
    // some 2nd and 3rd harmonic, vibrato that blooms on the long notes, a touch of echo
    ccFlute: { wave: 'triangle', parts: [[2, 0.24]], lp: [7000, 5200, 0.5], env: [0.02, 0.12, 0.8, 0.09], gain: 0.07, vib: [5.8, 14], chiff: [0.06, 2600, 0.06], bend: [-30, 0.035], echo: 0.12 },
    // montuno piano: a hammer knock, a bright body with its octave partial, short and percussive
    ccPiano: { wave: 'triangle', parts: [[2.005, 0.45]], lp: [5400, 1500, 0.7], env: [0.002, 0.22, 0.16, 0.1], gain: 0.065, chiff: [0.012, 3200, 0.012] },
    // upright bass: a woody pluck with a finger thump, fundamental plus a little 2nd harmonic
    ccBass: { wave: 'triangle', parts: [[2, 0.3]], lp: [1700, 600, 0.8], env: [0.004, 0.28, 0.42, 0.09], gain: 0.2, bus: 'duck', chiff: [0.025, 600, 0.025] },
    // violin section: two detuned bows, thinned out, vibrato and a little rosin on the attack
    ccViolin: { wave: 'sawtooth', n: 2, det: 9, lp: [4600, 3200, 0.8], hp: [420, 0.7], env: [0.03, 0.15, 0.7, 0.14], gain: 0.04, vib: [6, 13], chiff: [0.014, 5200, 0.035], echo: 0.1 },
    // the violins chopping the cha-cha-chá: short accented strokes
    ccChop: { wave: 'sawtooth', n: 2, det: 7, lp: [4200, 2200, 1], hp: [380, 0.7], env: [0.008, 0.08, 0.3, 0.07], gain: 0.04, chiff: [0.012, 5200, 0.02] },
    // sustained violins (fever, and always in the last coro)
    ccPad: { wave: 'sawtooth', n: 2, det: 11, lp: [2600, 3000, 0.6], hp: [300, 0.7], env: [0.3, 0.2, 1, 0.35], gain: 0.015 },
    // the held intro / final chord: strings with a bowed attack
    ccHold: { wave: 'sawtooth', n: 2, det: 9, lp: [2600, 1800, 0.6], hp: [180, 0.7], env: [0.05, 0.5, 0.55, 0.6], gain: 0.03, vib: [5.5, 6], chiff: [0.012, 4000, 0.04] },
    // cencerro: two square partials a not-quite fifth apart, band-passed; an open and a muffled stroke
    ccBell: { wave: 'square', parts: [[1.48, 0.8, 'square']], hp: [500, 1.2], lp: [3000, 2200, 3], env: [0.001, 0.07, 0.1, 0.07], gain: 0.06 },
    ccBellM: { wave: 'square', parts: [[1.48, 0.8, 'square']], hp: [500, 1.2], lp: [2400, 1800, 3], env: [0.001, 0.03, 0.05, 0.03], gain: 0.048 },
    // fever: a trumpet section with a brassy scoop
    ccHorn: { wave: 'sawtooth', n: 2, det: 6, lp: [3400, 1900, 1.4], env: [0.018, 0.12, 0.65, 0.1], gain: 0.045, vib: [5.5, 9], bend: [-70, 0.06], echo: 0.1 },
  },
  tone: 12000,
  crackle: 0,
  theme: 'beach',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const next = tr.rows[bar + 1];
    const nch = next?.ch ?? ch;
    const odd = idx % 2 === 1; // sections start on even bars: the second bar of a two-bar phrase
    const verse = sec === 'A';
    const mambo = sec === 'C';
    const brk = sec === 'break';
    const lastCoro = sec === 'B2';
    const outro = sec === 'outro';
    // the bar before a new section (and the outro) ends with the whole band on the cha-cha-chá
    const chacha = outro || (next && next.sec !== sec && next.sec !== 'break');
    const mel = tr.melody.filter((n) => n.bar === bar);
    const lo = Math.min(200, ...mel.map((n) => n.midi));

    // ---- percussion building blocks ----
    const noise = (p, f, q, v, len, fever = false, type = 'bandpass') => add(p, 'noise', { type, f, q, v, len, fever });
    const guiro = (p, long, v = 1, fever = false) => {
      // a scrape is a train of tiny ticks: long = a slow stroke, short = a flick
      const n = long ? 8 : 3;
      for (let i = 0; i < n; i++) noise(p + i * (long ? 0.15 : 0.09), 4200 + i * 120, 1.6, v * (long ? 0.12 + 0.028 * Math.min(i, 3) : 0.21 - 0.042 * i), 0.024, fever);
    };
    const conga = {
      heel: (p, v = 1, f = false) => add(p, 'slide', { wave: 'sine', f0: 175, f1: 145, sweep: 0.03, len: 0.07, v: 0.08 * v, fever: f }),
      toe: (p, v = 1, f = false) => noise(p, 950, 1.2, 0.035 * v, 0.025, f),
      slap: (p, v = 1, f = false) => {
        noise(p, 2300, 1.3, 0.14 * v, 0.05, f);
        add(p, 'slide', { wave: 'triangle', f0: 480, f1: 410, sweep: 0.03, len: 0.06, v: 0.07 * v, fever: f });
      },
      open: (p, v = 1, f = false) => {
        add(p, 'slide', { wave: 'sine', f0: 360, f1: 322, sweep: 0.05, len: 0.24, v: 0.19 * v, fever: f });
        noise(p, 1500, 1, 0.03 * v, 0.018, f);
      },
      tumba: (p, v = 1, f = false) => {
        add(p, 'slide', { wave: 'sine', f0: 262, f1: 236, sweep: 0.06, len: 0.3, v: 0.21 * v, fever: f });
        noise(p, 1200, 1, 0.03 * v, 0.018, f);
      },
      quinto: (p, v = 1, f = false) => {
        add(p, 'slide', { wave: 'sine', f0: 470, f1: 430, sweep: 0.04, len: 0.18, v: 0.13 * v, fever: f });
        noise(p, 1900, 1, 0.03 * v, 0.016, f);
      },
    };
    const timb = (p, hi, v = 1, f = false) => {
      add(p, 'slide', { wave: 'triangle', f0: hi ? 580 : 410, f1: hi ? 550 : 385, sweep: 0.04, len: 0.2, v: 0.11 * v, fever: f });
      noise(p, hi ? 2900 : 2100, 1, 0.11 * v, 0.045, f);
    };
    const cascara = (p, v = 1, f = false) => noise(p, 3100, 4, 0.3 * v, 0.03, f);
    const bell = (p, open, v = 1, f = false, m = 75) => add(p, 'v', { patch: open ? 'ccBell' : 'ccBellM', m, dur: 0.15, vel: v, fever: f });
    const crash = (v = 1) => noise(0, 5200, 0.5, 0.1 * v, 1.5, false, 'highpass');

    // ---- the bass ----
    const bass = (p, m, beats, vel = 1, f = false) => add(p, 'v', { patch: 'ccBass', m, dur: beats, vel, fever: f });
    if (brk) {
      if (idx === 0) {
        bass(0, ch.root, 2.4, 0.85);
        bass(6, ch.root + 7, 0.9, 0.75);
      } else {
        bass(0, ch.root, 1.4);
        bass(3, ch.root + 7, 1.4, 0.9);
        bass(6, nch.root, 0.45, 0.9);
        bass(7, nch.root, 0.45, 1);
      }
    } else if (verse) {
      // cha-cha bass: root on 1, the fifth on 3, then the next chord's root on 4 and its "and" ... chá on the next 1
      bass(0, ch.root, 1.5, 0.9);
      bass(4, ch.root + 7, 0.9, 0.75);
      bass(6, nch.root, 0.45, 0.7);
      bass(7, nch.root, 0.45, 0.8);
    } else {
      // tumbao: the fifth on the "and" of 2, the next chord's root on 4, ringing over the bar line
      if (idx === 0) bass(0, ch.root, 1.3);
      bass(3, ch.root + 7, 1.4, 0.9);
      if (chacha) {
        bass(6, nch.root, 0.45);
        bass(7, nch.root, 0.45);
      } else bass(6, nch.root, 2);
    }

    // ---- piano montuno: octaves with a chord tone inside ----
    const stab = (p, c, k, vel, f = false) => {
      const t = tones(c, 62, 72);
      const top = t[Math.min(k, t.length - 1)];
      const inner = tones(c, top - 9, top - 3).pop() ?? top - 5;
      add(p, 'v', { patch: 'ccPiano', notes: [top - 12, inner, top], dur: 0.32, vel, fever: f });
    };
    const pat = verse ? MONTUNO_VERSE : MONTUNO[odd ? 1 : 0];
    if (idx === 0) stab(0, ch, 1, 0.9);
    for (const [p, k, v] of pat) {
      if (chacha && p >= 6) continue; // the cha-cha-chá stabs below take over
      stab(p, p >= 7 && next ? nch : ch, k, v * (verse ? 0.85 : brk ? 0.8 : 1));
    }
    if (chacha) for (const p of [6, 7]) stab(p, ch, 2, 1);

    // ---- violins: answers in thirds, the cha-cha-chá chops in the coro ----
    const ans = ANSWER[sec + idx];
    if (ans) for (const [p, notes, d] of ans) add(p, 'v', { patch: 'ccViolin', notes, dur: d, vel: 1 });
    const chop = (p, c, vel = 1, f = false) => add(p, 'v', { patch: 'ccChop', notes: tones(c, 64, 76).slice(-3), dur: 0.22, vel, fever: f });
    const coro = sec === 'B' || lastCoro;
    if (coro && !ans) {
      chop(0, ch, 0.9);
      chop(6, ch, 0.85);
      chop(7, ch, 1);
    }
    if (chacha && !ans && !coro) for (const p of [6, 7]) chop(p, ch, 1);
    // sustained violins under the flute: always in the last coro, otherwise a fever extra
    const pad = up(ch.notes, 12).filter((m) => m < lo - 1).slice(-3);
    if (!verse) add(0, 'v', { patch: 'ccPad', notes: pad.length >= 2 ? pad : ch.notes.slice(-3), dur: 3.9, fever: !lastCoro });

    // ---- drums ----
    // güiro: long-short-short, twice a bar (a long stroke on 1 and 3, flicks on 2-and and 4-and)
    for (const p of [0, 4]) guiro(p, true, brk ? 0.8 : 1);
    for (const p of [2, 3, 6, 7]) guiro(p, false, brk ? 0.8 : 1);
    // congas, tumbao: heel-toe, a slap on 2, open tones on 4 and its "and"
    conga.heel(0);
    conga.toe(1);
    conga.slap(2);
    conga.toe(3);
    conga.heel(4);
    conga.toe(5);
    conga.open(6);
    conga.tumba(7);
    if (mambo || lastCoro) conga.slap(4.5 + (odd ? 0 : 1), 0.6); // a little extra talk in the busy sections

    if (brk) {
      if (idx === 0) {
        add(0, 'kick', { v: 0.8 });
      } else {
        // timbales solo into the mambo: hi-lo strokes, a run down the drums, then the abanico roll
        [[2, 1], [3, 0], [3.5, 1], [4, 0]].forEach(([p, hi], i) => timb(p, hi, 0.7 + i * 0.08));
        add(4.5, 'tom', { f: 300 });
        add(5, 'tom', { f: 240 });
        [5.5, 6].forEach((p) => timb(p, 0, 0.9));
        for (let i = 0; i < 8; i++) timb(6 + i * 0.25, i % 2, 0.55 + i * 0.07);
        add(7.5, 'snare', { v: 0.9 });
        add(0, 'kick', { v: 0.8 });
        add(7, 'kick', { v: 0.7 });
      }
    } else {
      add(0, 'kick', { v: verse ? 0.8 : 0.9 });
      add(4, 'kick', { v: verse ? 0.65 : 0.75 });
      if (!chacha) add(7, 'kick', { v: 0.5, fever: verse }); // (in a cha-cha-chá bar the timbales roll has the 4-and)
      if (idx === 0) {
        add(0, 'snare', { v: 0.7 }); // the rim shot that lands the abanico
        if (!verse) crash(sec === 'B' ? 0.75 : 0.9);
      }
      if (verse) for (const [p, v] of CASCARA[odd ? 1 : 0]) cascara(p, v);
      else for (const p of [0, 2, 4, 6]) bell(p, p % 4 === 0, p === 0 ? 1 : 0.8);
      if (chacha) {
        // the abanico: a roll on the timbales across beat 4 into the new section
        for (let i = 0; i < 6; i++) timb(6.5 + i * 0.25, i % 2, 0.5 + i * 0.09);
        add(6, 'snare', { v: 0.8 });
        if (outro) {
          add(7.98, 'snare', { v: 1 }); // lands with the final chord
          noise(7.98, 5200, 0.5, 0.12, 1.8, false, 'highpass');
        }
      } else if (idx % 4 === 3) {
        // a little fill to close the four-bar phrase
        timb(6.5, 1, 0.7);
        timb(7, 0, 0.8);
        timb(7.5, 1, 0.9);
      }
    }

    // ---- fever: maracas, bongo bell, quinto, trumpets ----
    for (let p = 0; p < 8; p++) noise(p, 6800, 0.7, p % 2 ? 0.12 : 0.085, 0.045, true, 'highpass');
    if (verse) for (const p of [0, 2, 4, 6]) bell(p, p % 4 === 0, 0.7, true);
    if (!verse && !brk) {
      // the bongocero's bell, a fifth above the timbalero's
      for (const p of [0, 1.5, 2, 3, 4, 5.5, 6, 7]) bell(p, p % 2 === 0, p % 2 ? 0.55 : 0.75, true, 82);
      conga.quinto(3.5, 0.8, true);
      conga.quinto(5, 0.7, true);
      // trumpets in thirds, low under the flute: punching the cha-cha-chá (and the 2-and in the mambo)
      const horn = tones(ch, 64, 74).slice(-2);
      for (const p of mambo ? [3, 6, 7] : [6, 7]) add(p, 'v', { patch: 'ccHorn', notes: horn, dur: p === 7 ? 0.35 : 0.3, vel: 0.9, fever: true });
    }
  },
};
