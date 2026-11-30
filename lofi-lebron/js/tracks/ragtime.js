// the entertainer — Scott Joplin's "The Entertainer" (1902, public domain) in C major, as he wrote it:
// the A strain, the B strain, the A strain again. A silent-film upright plays it alone at first; a tuba
// and a brushed kit join halfway through the first strain, and the last strain is the whole little band
// with the right hand in octaves (as Joplin writes the answering phrases). Fever brings a banjo strum, a
// trombone counter-line, a tambourine and the octaves early. His introduction's falling figure plays over
// the first intro bar.
// Joplin's 2/4 bars of sixteenths are written as 4/4 bars of eighths: one of his bars is one of ours, and
// 144 here is his quarter note at 72 ("Not fast"). The chart carries the tune's main notes and its
// syncopation; the passing notes between them are played from arrange() by the same piano, so the line is
// whole. The left hand is his too (bass on 1 and 3, chord on 2 and 4, his chromatic walks). Only change:
// the theme's low notes (the D-D#-E pick-up and the E under each high C) are lifted an octave.

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => {
  const m = /^([A-G])([#b]?)(\d)$/.exec(s);
  return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
};

// ---- the tune ----------------------------------------------------------------------------------
// One string per bar, every note of Joplin's right-hand line. `X:k` is a chart note (k eighths, `^2` and
// `*` as in the sheet), `(X:k)` a passing note the pianist plays but the player doesn't, `X:k~` a note
// tied into the next bar and `=:k` that tie ringing on.
const THEME = 'E5:1 C6:2^2 (E5:1) C6:2 (E5:1) C6:1~'; // d-d#-E C'-E C'-E C'~ : the high Cs a sixteenth off the beat
const THEME_FULL = 'E5:1 C6:2^2 E5:1 C6:2 E5:1 C6:1~';
const ANSWER = 'E6:1 (C6:1) D6:1 E6:2^2 (B5:1) D6:2'; // ...c' d' d#' | E' c' D' E'~ b D'~ | C'
const ANSWER_FULL = 'E6:1 (C6:1) D6:1 E6:2^2 B5:1 D6:2';
const RUN = 'E6:1 (C6:1) D6:1 E6:2^2 (C6:1) D6:1 (C6:1)'; // the second ending's run

const A_MEL = [
  THEME, '=:5 (C6:1) D6:1 D#6:1', ANSWER, 'C6:6 (D5:1) (D#5:1)',
  THEME, '=:6 A5:1 G5:1', 'F#5:1 (A5:1) C6:1 E6:2^2 D6:1 (C6:1) A5:1', 'D6:6* (D5:1) (D#5:1)',
  THEME, '=:5 (C6:1) D6:1 D#6:1', ANSWER, 'C6:6 (C6:1) (D6:1)',
  RUN, RUN, ANSWER, 'C6:5* (E5:1) (F5:1) (F#5:1)',
];
const B_LINE = 'G5:2 A5:1 G5:2^2 (E5:1) F5:1 F#5:1'; // G~ A G~ e F F#
const B_DOWN = 'G5:2 A5:1 G5:2^2 E5:1 C5:1 (G4:1)';
const B_UP = 'A4:1 (B4:1) C5:1 (D5:1) E5:1 (D5:1) C5:1 (D5:1)';
const B_MEL = [
  B_LINE, B_DOWN, B_UP, '(G4:1) E5:1^2 (F5:1) G5:1 A5:1 (G5:1) E5:1 (F5:1)',
  B_LINE, 'G5:2 A5:1 G5:2^2 (G5:1) A5:1 (A#5:1)', 'B5:1 B5:2^2 B5:2 (A5:1) F#5:1 (D5:1)', 'G5:5* (E5:1) (F5:1) (F#5:1)',
  B_LINE, B_DOWN, B_UP, 'C5:5* (G4:1) (F#4:1) (G4:1)',
  'C5:2 A4:1 C5:2^2 A4:1 C5:1 (A4:1)', '(G4:1) (C5:1) E5:1 G5:2^2 E5:1 C5:1 (G4:1)', 'A4:2 C5:2 E5:1 D5:2^2 C5:1~', '=:6 D5:1 D#5:1',
];
// the last strain: the same tune with more of it in the chart (the passing notes stay with the pianist)
const A2_MEL = [
  THEME_FULL, '=:5 (C6:1) D6:1 D#6:1^2', ANSWER_FULL, 'C6:6 D5:1 D#5:1',
  THEME_FULL, '=:6 A5:1 G5:1^2', 'F#5:1 (A5:1) C6:1 E6:2^2 D6:1 (C6:1) A5:1', 'D6:6* D5:1 D#5:1',
  THEME_FULL, '=:5 (C6:1) D6:1 D#6:1^2', ANSWER_FULL, 'C6:6 C6:1 D6:1',
  'E6:1 (C6:1) D6:1 E6:2^2 C6:1 D6:1 (C6:1)', 'E6:1 (C6:1) D6:1 E6:2^2 C6:1 D6:1 (C6:1)', ANSWER_FULL,
];

// ---- the left hand -------------------------------------------------------------------------------
// Joplin's, one string per bar: the four eighth-note hits of his 2/4 bar (our beats), `r` = rest.
// A low note or octave is a bass hit (the tuba doubles it); three or four notes in the middle is the chord.
const OOM = 'C3 | E3 G3 C4 | G2 G3 | G3 Bb3 C4'; // C, then C7 on the way to F
const FC = 'F2 F3 | A3 C4 | E2 E3 | G3 C4';
const CG7 = 'G2 | E3 G3 C4 | G2 | F3 G3 B3';
const A_LH = [
  OOM, FC, CG7, 'C3 | E3 G3 C4 | E3 G3 C4 | G3 B3',
  OOM, 'F2 F3 | A3 C4 | E2 E3 | Eb2 Eb3', 'D2 D3 | D3 F#3 A3 C4 | D3 | F#3 A3 C4', 'G3 B3 | G2 G3 | A2 A3 | B2 B3',
  OOM, FC, CG7, 'C3 | E3 G3 C4 | G3 C4 E4 | r',
  'C3 C4 | G3 C4 E4 | Bb2 Bb3 | G3 C4 E4', 'A2 A3 | A3 C4 F4 | Ab2 Ab3 | Ab3 C4 F4', 'G2 G3 | G3 C4 E4 | G2 | G3 B3', 'C3 G3 C4 | G2 G3 | C2 C3 | r',
];
const B_C = 'C3 | G3 C4 E4 | G2 | G3 C4 E4';
const B_F = 'F2 | A3 C4 F4 | F3 | Ab3 C4 F4';
const B_LH = [
  'C2 C3 | G3 C4 E4 | G2 | G3 C4 E4', B_C, B_F, 'E3 | G3 C4 E4 | G2 | G3 C4 E4',
  B_C, 'C3 | G3 C4 E4 | E3 | Eb3', 'D3 | G3 B3 D4 | D3 | A3 C4 D4', 'G3 B3 D4 | F2 F3 | E2 E3 | D2 D3',
  'C2 C3 | G3 C4 E4 | G2 | G3 C4 E4', B_C, B_F, 'E3 | G3 C4 E4 | C3 | Bb3 C4 E4',
  'F3 A3 C4 F4 | F3 A3 C4 F4 | F#3 A3 C4 D#4 | F#3 A3 C4 D#4', 'G3 C4 E4 | G3 C4 E4 | G3 C4 E4 | G3 C4 E4', 'D3 C4 | D3 A3 | G3 B3 | G3 B3', 'C3 C4 | G2 G3 | C2 C3 | r',
];
const A_CH = ['C', 'F', 'G7', 'C', 'C', 'F', 'D7', 'G', 'C', 'F', 'G7', 'C', 'C7', 'F', 'G7', 'C'];
const B_CH = ['C', 'C', 'F', 'C', 'C', 'C', 'D7', 'G7', 'C', 'C', 'F', 'C7', 'F', 'C', 'D7', 'C'];

// ---- sheet + per-bar band data -------------------------------------------------------------------
// his four-bar introduction starts with this falling figure; it plays over the first intro bar
const INTRO = [[0, 'D6', 1], [1, 'E6', 1], [2, 'C6', 1], [3, 'A5', 2], [5, 'B5', 1], [6, 'G5', 2]];

const BARS = [null, null]; // by song bar: { notes, fills, tails, lh }
const SHEET = [['intro', 'G', ''], ['intro', 'G7', '']];
let tie = null;
function strain(sec, mels, chords, lhs) {
  mels.forEach((src, i) => {
    const d = { notes: [], fills: [], tails: [], lh: lhs[i].split('|').map((h) => (h.trim() === 'r' ? null : h.trim().split(/\s+/).map(midi))) };
    const out = [];
    const held = tie; // a note tied over from the previous bar
    tie = null;
    let p = 0;
    for (const tok of src.split(/\s+/)) {
      const fill = tok.startsWith('(');
      const m = /^([A-G][#b]?\d|-|=):(\d)(\^2)?(\*)?(~)?$/.exec(fill ? tok.slice(1, -1) : tok);
      const len = Number(m[2]);
      if (m[1] === '=' || m[1] === '-') {
        if (m[1] === '=' && held) held.len += len;
        out.push(`-:${len}`);
      } else {
        const n = { slot: p, m: midi(m[1]), len };
        d.notes.push(n);
        if (fill) d.fills.push(n);
        out.push(fill ? `-:${len}` : `${m[1]}:${len}${m[3] ?? ''}${m[4] ?? ''}`);
        if (m[5]) {
          d.tails.push(n);
          tie = n;
        }
      }
      p += len;
    }
    d.sym = chords[i];
    BARS.push(d);
    SHEET.push([sec, chords[i], out.join(' ')]);
  });
}
strain('A', A_MEL, A_CH, A_LH);
strain('B', B_MEL, B_CH, B_LH);
strain('A2', A2_MEL, A_CH.slice(0, 15), A_LH.slice(0, 15));
SHEET.push(['end', 'C', 'C6:8*']);

/** A chord's notes folded into the banjo's range. */
const banjo = (notes) => [...new Set(notes.map((n) => { while (n < 58) n += 12; while (n > 70) n -= 12; return n; }))].sort((a, b) => a - b);
const isBass = (hit) => Math.min(...hit) <= 53 && (hit.length <= 2 || Math.min(...hit) <= 48);

// a trombone counter-line for fever: one long note per half bar, the chord tone (not the bass note) in its
// tenor range nearest the one before, so it slides through the changes under everything else
{
  const QUAL = { '': [0, 4, 7], 7: [0, 4, 7, 10] };
  let prev = 55;
  for (const d of BARS) {
    if (!d) continue;
    const [, r, q] = /^([A-G])(.*)$/.exec(d.sym);
    const symPcs = QUAL[q].map((iv) => (PC[r] + iv) % 12);
    d.bone = [];
    for (const half of [0, 1]) {
      const hits = d.lh.slice(half * 2, half * 2 + 2).filter(Boolean);
      const chord = [...hits].reverse().find((h) => !isBass(h));
      const bass = hits.find((h) => isBass(h));
      const bpc = bass ? Math.min(...bass) % 12 : -1;
      let pcs = (chord ? chord.map((n) => n % 12) : symPcs).filter((pc) => pc !== bpc);
      if (!pcs.length) pcs = symPcs;
      let best = null;
      for (let m = 50; m <= 60; m++) if (pcs.includes(m % 12) && (best === null || Math.abs(m - prev) < Math.abs(best - prev))) best = m;
      const last = d.bone[d.bone.length - 1];
      if (half && last && last.m === best) last.beats = 3.9;
      else d.bone.push({ slot: half * 4, m: best, beats: 1.95 });
      prev = best;
    }
  }
}

export default {
  id: 'ragtime',
  name: 'the entertainer',
  genre: 'ragtime · joplin',
  bpm: 144,
  swing: 0.5,
  kit: 'disco',
  kitDef: {
    kick: [96, 48, 0.07, 0.2, 0.44, 'sine'], // a soft felt bass drum
    snare: [['bandpass', 3400, 0.55, 0.3, 0.13, false], [200, 170, 0.07]], // brushes, barely any drum
    hat: [8500, 0.1, 0.025, 0.16], // a thin closed hat
  },
  trim: 1.38,
  keys: 'rtChord',
  bass: 'rtBassP',
  lead: 'rtPiano',
  patches: {
    // the saloon upright: a slightly out-of-tune pair of strings per key, the 2nd and 3rd partials for its
    // brightness, a felt-hammer thump, a fast fall and a darkening tail
    rtPiano: { wave: 'triangle', n: 2, det: 7, parts: [[2, 0.42], [3, 0.16]], lp: [6500, 2300, 0.7], env: [0.002, 0.38, 0.22, 0.2], gain: 0.066, chiff: [0.05, 2600, 0.022], echo: 0.06 },
    // the sustain of a tied note, without a second hammer
    rtTail: { wave: 'triangle', parts: [[2, 0.3]], lp: [3200, 1600, 0.7], env: [0.08, 0.4, 0.5, 0.22], gain: 0.03 },
    // the right hand's lower octave
    rtOct: { wave: 'triangle', parts: [[2, 0.4]], lp: [4200, 1500, 0.7], env: [0.002, 0.32, 0.2, 0.16], gain: 0.05, chiff: [0.025, 2200, 0.018] },
    // the left hand: bass octaves with a bit of growl, short mid chords
    rtBassP: { wave: 'triangle', parts: [[2, 0.55]], lp: [2600, 850, 0.7], env: [0.003, 0.32, 0.3, 0.12], gain: 0.1, chiff: [0.03, 1300, 0.02] },
    rtChord: { wave: 'triangle', parts: [[2, 0.32]], lp: [3400, 1300, 0.7], env: [0.002, 0.24, 0.2, 0.1], gain: 0.045, chiff: [0.018, 2400, 0.018] },
    // a tuba: a soft brassy saw behind a low filter, a little lip scoop into each note
    rtTuba: { wave: 'sawtooth', lp: [620, 420, 0.9], env: [0.025, 0.14, 0.62, 0.08], gain: 0.16, bend: [-28, 0.05] },
    // a trombone, soft and round, scooping into each note
    rtBone: { wave: 'sawtooth', lp: [1200, 950, 0.8], env: [0.06, 0.25, 0.72, 0.18], gain: 0.036, vib: [4.8, 7], bend: [-22, 0.07] },
    // banjo: thin, twangy and over almost at once, with a pick click
    rtBanjo: { wave: 'sawtooth', hp: [450, 0.8], lp: [5600, 2600, 1.6], env: [0.001, 0.07, 0.06, 0.05], gain: 0.028, chiff: [0.03, 4800, 0.012] },
  },
  tone: 8500,
  crackle: 0.05,
  theme: 'gold',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, bar, tr }) {
    const d = BARS[bar];
    const solo = sec === 'A' && idx < 8; // the pianist alone for the first half of the first strain
    const last = sec === 'A2';
    const stop = sec === 'B' && (idx === 12 || idx === 13); // Joplin's stop-time: chords, no bass

    if (bar === 2) {
      // Joplin's introduction in octaves over the first held chord, and the pick-up at the end of the count-in
      for (const [p, n, l] of INTRO) {
        add(p - 16, 'v', { patch: 'rtPiano', m: midi(n), dur: l * 0.46, vel: 0.8 });
        add(p - 16, 'v', { patch: 'rtOct', m: midi(n) - 12, dur: l * 0.46, vel: 0.85 });
      }
      [[-2, 74], [-1, 75]].forEach(([p, m]) => add(p, 'v', { patch: 'rtPiano', m, dur: 0.23, vel: 0.85 }));
    }
    // the right hand: passing notes, ties ringing on, and the lower octave (kept out of the left hand's range)
    for (const n of d.fills) add(n.slot, 'v', { patch: 'rtPiano', m: n.m, dur: n.len * 0.46, vel: 0.74 });
    for (const n of d.tails) add(n.slot, 'v', { patch: 'rtTail', m: n.m, dur: n.len * 0.5 });
    for (const n of d.notes) if (n.m >= 72) add(n.slot, 'v', { patch: 'rtOct', m: n.m - 12, dur: n.len * 0.46, vel: n.len > 3 ? 0.9 : 0.75, fever: !last });

    // the left hand, the tuba under its bass notes, and the banjo on its chords (fever)
    let chordAt = d.lh.find((h) => h && !isBass(h)) ?? d.lh.find(Boolean);
    d.lh.forEach((hit, k) => {
      if (!hit) return;
      const p = k * 2;
      const accent = sec === 'B' && ((idx === 7 && k > 0) || ((idx === 0 || idx === 8) && k === 0)) ? 1.15 : 1;
      if (isBass(hit)) {
        add(p, 'v', { patch: 'rtBassP', notes: hit, dur: 0.75, vel: accent });
        const low = Math.min(...hit);
        if (!solo) add(p, 'v', { patch: 'rtTuba', m: low >= 50 ? low - 12 : low, dur: 0.62, vel: (sec === 'A' ? 0.8 : 1) * accent });
      } else {
        chordAt = hit;
        add(p, 'v', { patch: 'rtChord', notes: hit, dur: 0.55, vel: p % 4 ? 1 : 0.9, strum: 1 });
      }
      const bj = banjo(isBass(hit) ? chordAt : hit);
      add(p, 'v', { patch: 'rtBanjo', notes: bj, dur: 0.2, vel: p % 4 ? 1 : 0.55, strum: 1, fever: true });
      if (p % 4) add(p + 1, 'v', { patch: 'rtBanjo', notes: bj.slice(-2), dur: 0.12, vel: 0.42, fever: true });
    });
    if (!solo) for (const n of d.bone) add(n.slot, 'v', { patch: 'rtBone', m: n.m, dur: n.beats, fever: true });

    // the kit: nothing while the pianist is alone (a woodblock calls the band in)
    const wood = (p, v) => add(p, 'slide', { wave: 'sine', f0: 1180, f1: 1100, sweep: 0.02, len: 0.07, v });
    if (solo) {
      if (idx === 7) [[5, 0.05], [6, 0.07], [7, 0.09]].forEach(([p, v]) => wood(p, v));
    } else {
      const kv = sec === 'A' ? 0.7 : last ? 0.92 : 0.85;
      if (!stop) for (const p of [0, 4]) if (d.lh[p / 2]) add(p, 'kick', { v: last && idx === 0 && p === 0 ? 0.75 : kv });
      for (const p of stop ? [0, 2, 4, 6] : [2, 6]) if (d.lh[p / 2]) add(p, 'snare', { v: sec === 'A' ? 0.6 : last ? 1 : 0.85 });
      for (let p = sec === 'A' ? 1 : 0; p < 8; p += sec === 'A' ? 2 : 1) add(p, 'hat', { v: p % 2 ? 0.55 : 0.35 });
      if (sec !== 'A' && !stop) for (const p of [3, 7]) wood(p, last ? 0.08 : 0.06);
      if (last && idx === 0) add(0, 'noise', { type: 'highpass', f: 5200, q: 0.5, v: 0.045, len: 1.2 }); // a splash
      if (sec === 'B' && idx === 15) [[6, 0.35], [6.5, 0.5], [7, 0.65], [7.5, 0.8]].forEach(([p, v]) => add(p, 'snare', { v })); // a brush roll into the last strain
    }
    // the last chord: the band lands on it with the tuba (the game holds the chord and the piano's low C)
    if (bar === tr.bars - 2) {
      add(8, 'v', { patch: 'rtTuba', m: 36, dur: 1.2 });
      add(8, 'snare', { v: 0.9 });
      add(8, 'noise', { type: 'highpass', f: 5200, q: 0.5, v: 0.06, len: 1.6 });
    }
    // fever: a tambourine on 2 and 4
    for (const p of [2, 6]) add(p, 'noise', { type: 'highpass', f: 7000, q: 0.6, v: 0.06, len: 0.12, fever: true });
  },
};
