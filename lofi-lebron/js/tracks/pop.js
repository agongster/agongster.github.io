// midnight glide — early-80s pop funk in G minor at 116 bpm. A dry drum machine with a big gated snare
// on 2 and 4 (finger snaps in the verse, hand claps after), a staccato synth bass hopping octaves in
// sixteenths around the backbeat, a muted rhythm-guitar "chank", a glassy tremolo electric piano, a horn
// section that answers the lead in its gaps, and a pulse-wave lead that scoops into each note like a
// singer's hiccup. Verse i–IV (Dorian), chorus VI–VII–i–III, and a falling circle of fifths
// (iv–VII–III–VI–ii°–V) for the dense section. Fever adds cabasa, tambourine, claps under the verse
// snaps, a sequencer octave over the bass, a string-synth pad behind the comping and a trumpet on top
// of the horns.

// 16-step patterns: one character per sixteenth, '.' is a rest
const steps = (s) => [...s.replace(/ /g, '')].flatMap((c, i) => (c === '.' ? [] : [[i / 2, c]]));

// rootless electric-piano voicings (Bb3–A4 at the top), and the horn section's three-note stabs (up to F5)
const VOICE = {
  Gm9: [58, 62, 65, 69], C9: [58, 62, 64, 67], Ebmaj9: [55, 58, 62, 65], F: [57, 60, 65],
  'D7#9': [54, 60, 65], D7: [54, 60, 64], D7sus4: [55, 60, 64], Bbmaj7: [57, 62, 65],
  Bbmaj9: [57, 60, 62, 65], Cm9: [58, 62, 63, 67], F9: [57, 60, 63, 67], Am7b5: [55, 60, 63],
};
const HORN = {
  Gm9: [65, 70, 74], C9: [64, 67, 70], Ebmaj9: [67, 70, 74], F: [65, 69, 72],
  'D7#9': [66, 72, 77], D7: [66, 69, 72], D7sus4: [67, 69, 72], Bbmaj7: [65, 69, 74],
  Bbmaj9: [65, 69, 72], Cm9: [63, 67, 70], F9: [63, 67, 69], Am7b5: [63, 67, 72],
};

// the synth bass: R root, r ghosted root, O octave pop, o soft octave, 5 fifth, a a half step into the
// next bar's root. Beats 2 and 4 stay empty so the gated snare cracks into space.
const BASS = {
  A: steps('R..r ..O. R..r .O.o'),
  B: steps('R.Or .rO. R.Or .rOa'),
  C: steps('R.OR .rOr R.OR .O5a'),
  break: steps('R... ..o. .... .o.a'),
};
const BN = { R: [0, 0.24, 1], r: [0, 0.12, 0.6], O: [12, 0.16, 0.9], o: [12, 0.12, 0.62], 5: [7, 0.14, 0.78] };
// the muted guitar: C a chank (a muted three-note chord), x a dead scratch
const GTR = {
  A: steps('...x ..C. ...x ..C.'),
  B: steps('..Cx ..C. .xCx ..Cx'),
  C: steps('..Cx .xC. .xCx .xCx'),
};
// electric piano: [slot, beats, velocity]
const KEYS = {
  B: [[0, 1.3, 0.85], [3, 0.4, 0.55], [4, 1.5, 0.75]],
  C: [[0, 0.5, 0.85], [1.5, 0.3, 0.55], [4, 0.5, 0.8], [5.5, 0.3, 0.55], [7, 0.9, 0.8]],
};
const KICKS = { A: [0, 1.5, 4], B: [0, 1.5, 4, 5.5], C: [0, 1.5, 3.5, 4, 5.5] };

/** The stretches of a bar where the lead is silent: [[from, to], ...] in eighths. */
function restsIn(tr, bar) {
  const busy = Array(8).fill(false);
  for (const n of tr.melody) {
    if (n.bar !== bar) continue;
    const p = n.slot - bar * 8;
    for (let k = p; k < Math.min(8, p + n.len); k++) busy[k] = true;
  }
  const out = [];
  let a = -1;
  for (let k = 0; k <= 8; k++) {
    if (k < 8 && !busy[k]) {
      if (a < 0) a = k;
    } else if (a >= 0) {
      out.push([a, k]);
      a = -1;
    }
  }
  return out;
}

// verse: a hiccuping call on the odd bars, a short answer and a horn reply on the even ones
const VERSE = [
  ['A', 'Gm9', 'G5:2 Bb5:1 G5:1^2 -:1 F5:1 G5:2'],
  ['A', 'C9', 'A5:1 G5:1^2 E5:3 -:3'],
  ['A', 'Gm9', 'G5:2 Bb5:1 D6:1^2 -:1 C6:1 Bb5:2'],
  ['A', 'C9', '-:2 A5:1 G5:1^2 E5:2 -:2'],
  ['A', 'Ebmaj9', 'Bb5:2 G5:1 Bb5:1^2 -:1 D6:1 C6:2'],
  ['A', 'F', 'A5:3 -:2 G5:1^2 F5:2'],
  ['A', 'Gm9', 'G5:1 -:1 Bb5:1 -:1 D6:1 C6:1^2 Bb5:2'],
  ['A', 'D7#9', 'A5:6* -:2'],
];
// chorus: a rising minor arpeggio with a pushed top note, landing on the leading tone
const CHORUS = [
  ['B', 'Ebmaj9', 'G5:1 Bb5:1 D6:2 -:1 Eb6:1^2 D6:2'],
  ['B', 'F', 'C6:3 A5:1^2 F5:4'],
  ['B', 'Gm9', 'G5:1 Bb5:1 D6:2 -:1 C6:1^2 Bb5:1 G5:1'],
  ['B', 'Bbmaj7', 'Bb5:4 -:2 A5:1 Bb5:1^2'],
  ['B', 'Ebmaj9', 'G5:1 Bb5:1 Eb6:2 -:1 D6:1^2 C6:1 Bb5:1'],
  ['B', 'F', 'C6:2 A5:1 C6:1^2 D6:3 -:1'],
  ['B', 'Cm9', 'Eb6:2 D6:1 C6:1 -:1 Bb5:1^2 C6:2'],
  ['B', 'D7', 'F#5:6* -:2'],
];
// the dense section: eighth-note lines walking down the circle of fifths in sequence
const DENSE = [
  ['C', 'Cm9', 'Eb5:1 G5:1^2 Bb5:1 C6:1 -:1 Bb5:1^2 G5:1 Bb5:1'],
  ['C', 'F9', 'A5:2 C6:1 A5:1^2 G5:1 F5:1 Eb5:2'],
  ['C', 'Bbmaj9', 'D5:1 F5:1^2 A5:1 Bb5:1 -:1 A5:1^2 F5:1 A5:1'],
  ['C', 'Ebmaj9', 'G5:2 Bb5:1 G5:1^2 F5:1 Eb5:1 D5:2'],
  ['C', 'Am7b5', 'C6:1 Eb6:1^2 C6:1 A5:1 -:1 G5:1^2 A5:1 C6:1'],
  ['C', 'D7#9', 'D6:2 C6:1 A5:1^2 F#5:4'],
  ['C', 'Gm9', 'G5:1 Bb5:1^2 D6:1 C6:1 -:1 Bb5:1^2 C6:1 D6:1'],
  ['C', 'D7sus4', 'D6:2 C6:2 G5:4*'],
];

const SHEET = [
  ['intro', 'Gm9', ''], ['intro', 'D7', ''],
  ...VERSE,
  ...CHORUS,
  ['break', 'Ebmaj9', 'G5:4 -:2 Bb5:1 A5:1^2'],
  ['break', 'D7#9', 'F#5:4 -:2 D5:1 F#5:1^2'],
  ...DENSE,
  ...CHORUS,
  ['outro', 'Cm9', 'C6:2 Bb5:1 G5:1^2 Bb5:2 D6:2'],
  ['outro', 'Gm9', 'G5:8*'],
];

export default {
  id: 'pop',
  name: 'midnight glide',
  genre: '80s pop funk',
  bpm: 116,
  swing: 0.5,
  kit: 'wave',
  kitDef: {
    kick: [130, 47, 0.04, 0.2, 0.64, 'sine'], // a short, dry drum-machine thump
    snare: [['bandpass', 1750, 0.55, 0.52, 0.3, true], [185, 135, 0.3]], // the big gated snare: a long room, cut dead
    hat: [8200, 0.22, 0.028, 0.16], // tight and dry
  },
  trim: 1.16,
  keys: 'mgKeys',
  bass: 'mgBass',
  lead: 'mgLead',
  patches: {
    // the lead: two detuned 30% pulses, thinned and filtered into a nasal "voice" that scoops up into
    // every note with a breathy consonant on the front; vibrato only blooms on held notes
    mgLead: { wave: 'square', duty: 0.3, n: 2, det: 7, hp: [320, 0.7], lp: [4400, 2500, 1.4], env: [0.005, 0.14, 0.62, 0.09], gain: 0.068, vib: [5.8, 12], bend: [-60, 0.04], chiff: [0.025, 1800, 0.02], echo: 0.1 },
    // staccato synth bass: saw + square through a resonant filter that snaps shut
    mgBass: { wave: 'sawtooth', parts: [[1, 0.5, 'square']], lp: [2600, 300, 5.5], env: [0.002, 0.07, 0.35, 0.035], gain: 0.16, bus: 'duck' },
    // muted rhythm guitar: high-passed thin, a pick click on the attack, gone in a flash
    mgChank: { wave: 'sawtooth', hp: [700, 0.9], lp: [3600, 1700, 2.5], env: [0.001, 0.035, 0.1, 0.025], gain: 0.085, chiff: [0.03, 3400, 0.014] },
    // horn section: two detuned saws that scoop up from below and bark through a closing filter
    mgHorn: { wave: 'sawtooth', n: 2, det: 9, lp: [3800, 1500, 1.5], env: [0.01, 0.1, 0.55, 0.07], gain: 0.05, bend: [-90, 0.05], echo: 0.06 },
    // glassy electric piano for the held chords: a 1:1 FM bark, a slightly sharp octave partial that
    // beats against it like a chorus pedal, and tremolo
    mgKeys: { wave: 'sine', fm: [1, 1.3, 0.6], parts: [[2.004, 0.16]], env: [0.003, 1.2, 0.4, 0.45], gain: 0.055, trem: [4.4, 0.3], bus: 'duck' },
    // the same piano played short, for comping
    mgEP: { wave: 'sine', fm: [1, 1.6, 0.25], env: [0.002, 0.3, 0.22, 0.15], gain: 0.078, bus: 'duck' },
    // a synth bell: inharmonic partials (2.76 and 5.4 times the pitch) over a sine, for the break
    mgBell: { wave: 'sine', parts: [[2.76, 0.28], [5.4, 0.1]], env: [0.002, 0.45, 0.12, 0.4], gain: 0.04, echo: 0.22 },
    // fever: a soft string-synth pad behind the short comping of the chorus and the dense section
    mgPad: { wave: 'sawtooth', n: 2, det: 14, lp: [800, 1800, 0.7], env: [0.18, 0.3, 0.8, 0.45], gain: 0.03, bus: 'duck' },
  },
  tone: 11000,
  crackle: 0,
  theme: 'arcade',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const sym = tr.sheet[bar][1];
    const nsym = tr.sheet[bar + 1]?.[1] ?? sym;
    const V = VOICE[sym] ?? ch.notes;
    const horn = (p) => HORN[p >= 7 ? nsym : sym] ?? up(ch.notes, 12); // a push on the last eighth takes the next chord
    const lo = (m) => (m < 36 ? m + 12 : m); // keep the bass at C2 and up
    const root = lo(ch.root);
    const next = lo(tr.rows[bar + 1]?.ch.root ?? ch.root);
    const style = sec === 'A' ? 'A' : sec === 'C' ? 'C' : 'B';

    const kick = (p, v = 1) => {
      add(p, 'kick', { v });
      add(p, 'noise', { type: 'bandpass', f: 3200, q: 1.2, v: 0.035 * v, len: 0.01 }); // the beater click
    };
    // a drum-machine hand clap: three quick bursts and a short tail, flammed a hair behind the snare
    const eighth = tr.beat / 2; // seconds per eighth-note slot (the track is straight)
    const clap = (p, v = 1, fever = false) => {
      [0, 0.011, 0.022].forEach((d, i) => add(p + d / eighth, 'noise', { type: 'bandpass', f: 1150, q: 1.1, v: 0.26 * v, len: i === 2 ? 0.1 : 0.018, fever }));
    };
    const snap = (p, v = 1) => {
      add(p, 'noise', { type: 'bandpass', f: 2700, q: 2.4, v: 0.3 * v, len: 0.05 });
      add(p, 'noise', { type: 'highpass', f: 6500, q: 0.7, v: 0.1 * v, len: 0.012 });
    };
    // electronic toms: a sine that falls a long way, with a puff of noise on the stick
    const tom = (p, f, v = 0.32) => {
      add(p, 'slide', { wave: 'sine', f0: f * 1.3, f1: f * 0.62, sweep: 0.2, len: 0.24, v });
      add(p, 'noise', { type: 'bandpass', f: f * 5, q: 0.9, v: v * 0.22, len: 0.08 });
    };
    const bassNote = (p, c, late = 0) => {
      if (c === 'a') return add(p + late, 'v', { patch: 'mgBass', m: next === root ? root + 7 : next - 1, dur: 0.14, vel: 0.72 });
      const [iv, dur, vel] = BN[c];
      add(p + late, 'v', { patch: 'mgBass', m: root + iv, dur, vel });
      if (p % 4) add(p, 'v', { patch: 'mgBass', m: root + iv + 12, dur: dur * 0.8, vel: vel * 0.5, fever: true }); // fever: a sequencer octave on top (off beats 1 and 3)
    };
    const fever = (pad = true) => {
      for (let s = 0; s < 16; s++) add(s / 2, 'noise', { type: 'highpass', f: 8500, q: 0.8, v: s % 2 ? 0.11 : s % 4 ? 0.07 : 0.03, len: 0.03, fever: true }); // cabasa
      for (const p of [2, 6]) add(p + 0.06, 'noise', { type: 'bandpass', f: 9500, q: 1.1, v: 0.1, len: 0.13, fever: true }); // tambourine, just behind the snare
      if (pad) add(0, 'v', { patch: 'mgPad', notes: V, dur: 3.0, fever: true });
    };

    if (sec === 'break') {
      // the band drops out: a held glassy chord, a bell rolling through it, snaps, and the bass breathing
      add(0, 'v', { patch: 'mgKeys', notes: V, dur: 3.0, vel: 0.9, strum: 1 });
      for (const [p, c] of BASS.break) bassNote(p, c);
      const run = [0, 1, 2, 3, 2, 1, 2, 3];
      for (let p = 0; p < 8; p++) add(p, 'v', { patch: 'mgBell', m: V[run[p] % V.length], dur: 0.3, vel: p % 2 ? 0.6 : 0.9 });
      for (const p of [2, 6]) snap(p);
      for (let p = 0; p < 8; p += 2) add(p, 'hat', { v: 0.5 });
      if (idx === 0) kick(0, 0.8);
      else {
        [[4, 300], [4.5, 250], [5, 205], [5.5, 165]].forEach(([p, f]) => tom(p, f, 0.28));
        // a dry roll (the gated snare's long room would smear it into the downbeat)
        [6, 6.5, 7, 7.25, 7.5, 7.75].forEach((p, i) => {
          add(p, 'noise', { type: 'bandpass', f: 1800, q: 0.7, v: 0.12 + i * 0.045, len: 0.08 });
          add(p, 'slide', { wave: 'triangle', f0: 190, f1: 140, sweep: 0.05, len: 0.07, v: 0.08 + i * 0.03 });
        });
        for (let i = 0; i < 8; i++) add(4 + i / 2, 'noise', { type: 'bandpass', f: 1000 * 1.35 ** i, q: 1.4, v: 0.02 + i * 0.01, len: 0.14 });
      }
      fever(false);
      return;
    }

    const fill = idx === 7 || sec === 'outro';

    // drums: a syncopated kick, the gated snare on 2 and 4 with snaps (verse) or claps, crisp hats
    for (const p of KICKS[style]) kick(p, p === 0 ? 1 : p === 4 ? 0.88 : 0.8); // the drum machine's accent is on one
    if (style === 'A' && idx % 4 === 3) kick(7, 0.75);
    for (const p of [2, 6]) {
      add(p, 'snare', { v: style === 'A' && idx < 4 ? 0.85 : 0.88 });
      if (style === 'A') snap(p);
      else clap(p + 0.04);
    }
    if (style === 'C') for (const p of [3, 7]) snap(p, 0.6); // snaps on the off-beats push the dense section
    if (style !== 'A' && idx % 2 === 1) add(7.5, 'snare', { v: 0.18 }); // a ghost into the next bar
    const hatEnd = fill ? 6 : 8;
    if (style === 'A') for (let p = 0; p < hatEnd; p++) add(p, 'hat', { v: p % 2 ? 0.6 : p % 4 ? 0.4 : 0.5 }); // leaning on the off-beats, light on the kick and snare
    else for (let s = 0; s < hatEnd * 2; s++) add(s / 2, 'hat', { v: s % 8 === 4 ? 0.35 : [0.45, 0.28, 0.55, 0.32][s % 4], open: s === 14 && idx % 2 === 1 }); // softer under the snare
    if (idx === 0) add(0, 'noise', { type: 'highpass', f: 5200, q: 0.5, v: style === 'A' ? 0.06 : 0.085, len: 1.3 }); // crash
    if (fill) [[6.5, 240], [7, 180], [7.5, 130]].forEach(([p, f]) => tom(p, f)); // a tom run down after the last backbeat

    // bass
    // a bass note that lands with the kick sits ~10 ms behind it, so the kick's thump and the bass's
    // filter snap don't stack into one spike (the duck has dipped the bass by then)
    const kicks = new Set([...KICKS[style], ...(style === 'A' && idx % 4 === 3 ? [7] : [])]);
    for (const [p, c] of BASS[style]) bassNote(p, c, kicks.has(p) ? 0.04 : 0);

    // keys: a held, shimmering chord in the verse; rhythmic comping after
    if (style === 'A') add(0, 'v', { patch: 'mgKeys', notes: V, dur: 3.0, vel: 0.75, strum: 1 });
    else {
      const pushed = tr.rows[bar - 1]?.sec === 'C'; // the dense section anticipates each chord on the last eighth: that hit is this bar's "one"
      for (const [p, d, v] of KEYS[style]) if (!(p === 0 && pushed)) add(p, 'v', { patch: 'mgEP', notes: p >= 7 ? VOICE[nsym] ?? V : V, dur: d, vel: v, strum: 1 });
    }

    // guitar (enters halfway through the verse)
    if (style !== 'A' || idx >= 2) {
      for (const [p, c] of GTR[style]) {
        if (c === 'C') add(p, 'v', { patch: 'mgChank', notes: horn(p), dur: 0.12, strum: 1 });
        else add(p, 'noise', { type: 'bandpass', f: 2300, q: 1.6, v: 0.08, len: 0.025 }); // dead scratch
      }
    }

    // horns answer the lead wherever it leaves a gap: "bap, bap, baaah", "ba-dah", or a single stab
    for (const [a, b] of restsIn(tr, bar)) {
      const L = b - a;
      const fig = L >= 3 ? [[a, 0.28, 0.85], [a + 1, 0.28, 0.9], [a + 2, 0.6, 1]] : L === 2 ? [[a, 0.25, 0.85], [a + 1, 0.55, 1]] : style === 'A' ? [] : [[a, 0.3, 0.8]];
      for (const [p, d0, v] of fig) {
        const d = p >= 7 ? Math.min(d0, 0.35) : d0; // a push into the next bar stays clear of its downbeat
        add(p, 'v', { patch: 'mgHorn', notes: horn(p), dur: d, vel: v });
        add(p, 'v', { patch: 'mgHorn', m: horn(p).at(-1) + 12, dur: d, vel: v * 0.8, fever: true }); // a trumpet on top
      }
    }

    // fever: shakers, tambourine, claps under the verse snaps; the pad fills in behind the short comping
    if (style === 'A') for (const p of [2, 6]) clap(p + 0.04, 0.9, true);
    fever(style !== 'A');
  },
};
