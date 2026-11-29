// song.js — the setlist. Every track is data: a tempo and feel, a row per bar
// (section, chord, melody) and an arrangement style that turns the chords into
// a band. The melody doubles as the chart: every note you play is one you hear.

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function midi(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`bad note name "${name}"`);
  return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
}

export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

// chord quality -> semitones above the root
const QUAL = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [4, 7, 10], m7: [3, 7, 10], maj7: [4, 7, 11],
  9: [4, 7, 10, 14], m9: [3, 7, 10, 14], maj9: [4, 7, 11, 14], 13: [4, 10, 14, 21], add9: [0, 4, 7, 14],
  6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 69: [4, 7, 9, 14], sus4: [0, 5, 7], sus2: [0, 2, 7], '7sus4': [5, 7, 10],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [3, 6, 10], aug: [0, 4, 8], '7b9': [4, 10, 13], '7#9': [4, 10, 15],
  11: [7, 10, 14, 17], m11: [3, 10, 14, 17], madd9: [0, 3, 7, 14], 'maj7#11': [4, 11, 14, 18], 5: [0, 7, 12],
};
const fold = (n, lo, hi) => {
  while (n < lo) n += 12;
  while (n > hi) n -= 12;
  return n;
};

/** 'Dm9' -> a bass note and a close voicing around middle C. */
function chord(sym, extra = {}) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(sym);
  const iv = m && (extra[m[3]] ?? QUAL[m[3]]);
  if (!iv) throw new Error(`unknown chord "${sym}"`);
  const pc = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const notes = [...new Set(iv.map((i) => fold(48 + pc + i, 53, 64)))].sort((a, b) => a - b);
  return { root: fold(36 + pc, 33, 44), notes };
}

// ---- the tracks ------------------------------------------------------------
// A row is [section, chord, melody]. Melody tokens are `note:eighths`; `-` is a
// rest, `^2` lets an off-beat note into the "cozy" chart (off-beats are
// "king"-only by default) and `*` marks a crown note.

const LOFI = [
  ['intro', 'Cmaj9', ''], ['intro', 'Am9', ''],
  ['A', 'Dm9', 'A4:2 C5:2 E5:4'],
  ['A', 'G13', 'D5:2 B4:2 A4:2 G4:2'],
  ['A', 'Cmaj9', 'E5:2 G5:2 E5:4'],
  ['A', 'Am9', 'D5:2 C5:2 A4:4'],
  ['A', 'Dm9', 'A4:2 C5:1 D5:1^2 E5:2 G5:2'],
  ['A', 'G13', 'A5:3 G5:1^2 E5:2 D5:2'],
  ['A', 'Cmaj9', 'E5:2 D5:1 C5:1^2 D5:2 E5:2'],
  ['A', 'Am9', 'C5:6* A4:2'],
  ['B', 'Fmaj9', 'A5:2 G5:1 E5:1^2 C5:2 E5:1 G5:1^2'],
  ['B', 'Em7', 'G5:3 E5:1 D5:2 B4:2'],
  ['B', 'Dm9', 'A4:1 C5:1^2 E5:2 F5:1 E5:1 C5:2'],
  ['B', 'G13', 'D5:4 B4:2 D5:2'],
  ['B', 'Fmaj9', 'C5:1 E5:1 A5:2 G5:1 E5:1^2 C5:2'],
  ['B', 'Em7', 'B4:2 D5:1 E5:1^2 G5:2 E5:2'],
  ['B', 'Dm9', 'F5:1 E5:1^2 D5:2 C5:1 D5:1 E5:1 C5:1^2'],
  ['B', 'G13', 'D5:6* G5:2'],
  ['break', 'Fmaj9', 'A5:4 G5:2 E5:2'],
  ['break', 'G13', 'D5:4 -:2 G4:1 B4:1^2'],
  ['C', 'Dm9', 'A4:1 C5:1^2 E5:1 C5:1 E5:2 G5:1 A5:1^2'],
  ['C', 'G13', 'A5:2 G5:1 E5:1^2 D5:1 E5:1 D5:2'],
  ['C', 'Cmaj9', 'E5:1 G5:1^2 E5:2 D5:1 C5:1^2 D5:1 E5:1'],
  ['C', 'Am9', 'C5:3 A4:1^2 C5:2 E5:2'],
  ['C', 'Dm9', 'F5:1 E5:1^2 D5:1 C5:1 A4:2 C5:1 E5:1^2'],
  ['C', 'G13', 'G5:2 A5:1 G5:1^2 E5:1 D5:1 B4:2'],
  ['C', 'Cmaj9', 'C5:1 E5:1^2 G5:1 E5:1 G5:1 A5:1^2 G5:2'],
  ['C', 'Am9', 'E5:2 D5:2 C5:4*'],
  ['outro', 'Dm9', 'A4:2 C5:2 E5:2 G5:2'],
  ['outro', 'Cmaj9', 'C6:8*'],
];

const LOFI_ECHO = [
  'E5:2 E5:2 G5:4', 'G5:4 E5:2 D5:2', 'C5:2 D5:1 D5:1 E5:2 G5:2', 'A5:2 G5:1 E5:1^2 -:2 D5:2',
  'E5:3 E5:1 E5:1 G5:1^2 A5:2', 'D5:1 E5:1^2 G5:2 E5:4', 'C5:3 C5:1^2 E5:1 E5:1 G5:2',
  'A5:1 A5:1 G5:2 E5:1 D5:1^2 C5:2', 'E5:4 D5:2 C5:2', 'A4:1 C5:1^2 E5:1 C5:1 E5:2 G5:2',
  '-:1 A5:1 A5:2 G5:1 E5:1^2 D5:2', 'E5:1 E5:1^2 -:2 E5:1 G5:1^2 A5:2',
  'C5:1 D5:1 E5:1 G5:1^2 A5:2 G5:2', 'A4:2 C5:2 E5:1 G5:1^2 C6:2*',
];

// disco-funk in D: ii-V-I-vi, then IV-iii-ii-V
const DISCO_B = [
  ['B', 'Gmaj9', 'B5:2 A5:1 G5:1^2 F#5:2 D5:2'],
  ['B', 'F#m7', 'E5:2 F#5:2 A5:1 F#5:1^2 E5:2'],
  ['B', 'Em9', 'D5:1 E5:1^2 G5:2 F#5:1 E5:1 D5:2'],
  ['B', 'A13', 'E5:4 C#5:2 E5:2'],
  ['B', 'Gmaj9', 'D5:1 F#5:1 B5:2 A5:1 F#5:1^2 D5:2'],
  ['B', 'F#m7', 'C#5:2 E5:1 F#5:1^2 A5:2 F#5:2'],
  ['B', 'Em9', 'G5:1 F#5:1^2 E5:2 D5:1 E5:1 F#5:1 D5:1^2'],
  ['B', 'A13', 'E5:6* A5:2'],
];
const DISCO = [
  ['intro', 'Dmaj9', ''], ['intro', 'Bm7', ''],
  ['A', 'Em9', 'B4:2 D5:2 E5:1 D5:1^2 B4:2'],
  ['A', 'A13', 'A4:2 B4:1 A4:1^2 F#4:2 A4:2'],
  ['A', 'Dmaj9', 'F#5:3 E5:1^2 D5:2 A4:2'],
  ['A', 'Bm7', 'B4:4 D5:2 F#5:2'],
  ['A', 'Em9', 'G5:2 F#5:1 E5:1^2 D5:2 E5:2'],
  ['A', 'A13', 'A5:2 F#5:2 E5:1 F#5:1^2 A5:2'],
  ['A', 'Dmaj9', 'F#5:1 E5:1^2 D5:2 E5:1 F#5:1 A5:2'],
  ['A', 'Bm7', 'B5:6* A5:2'],
  ...DISCO_B,
  ['break', 'Gmaj9', 'B5:4 A5:2 F#5:2'],
  ['break', 'A13', 'E5:4 -:2 A4:1 B4:1^2'],
  ['C', 'Em9', 'B4:1 D5:1^2 E5:1 D5:1 E5:2 G5:1 B5:1^2'],
  ['C', 'A13', 'A5:2 F#5:1 E5:1^2 C#5:1 E5:1 F#5:2'],
  ['C', 'Dmaj9', 'F#5:1 A5:1^2 F#5:2 E5:1 D5:1^2 E5:1 F#5:1'],
  ['C', 'Bm7', 'D5:3 B4:1^2 D5:2 F#5:2'],
  ['C', 'Em9', 'G5:1 F#5:1^2 E5:1 D5:1 B4:2 D5:1 E5:1^2'],
  ['C', 'A13', 'A5:2 B5:1 A5:1^2 F#5:1 E5:1 C#5:2'],
  ['C', 'Dmaj9', 'D5:1 F#5:1^2 A5:1 F#5:1 A5:1 B5:1^2 A5:2'],
  ['C', 'Bm7', 'F#5:2 E5:2 D5:4*'],
  ...DISCO_B,
  ['outro', 'Em9', 'B4:2 D5:2 F#5:2 A5:2'],
  ['outro', 'Dmaj9', 'D6:8*'],
];

// synthwave in A minor: vi-IV-I-V
const WAVE = [
  ['intro', 'Am9', ''], ['intro', 'Fmaj7', ''],
  ['A', 'Am9', 'E5:4 A5:2 G5:2'],
  ['A', 'Fmaj7', 'A5:2 G5:1 E5:1^2 C5:4'],
  ['A', 'Cadd9', 'G5:2 E5:2 D5:1 E5:1^2 G5:2'],
  ['A', 'G', 'D5:3 B4:1^2 D5:2 G5:2'],
  ['A', 'Am9', 'A5:2 C6:2 B5:1 A5:1^2 G5:2'],
  ['A', 'Fmaj7', 'A5:3 G5:1^2 F5:2 E5:2'],
  ['A', 'Cadd9', 'E5:1 G5:1^2 C6:2 B5:1 G5:1 E5:2'],
  ['A', 'G', 'D5:6* G5:2'],
  ['B', 'Fmaj7', 'C6:2 A5:2 F5:1 A5:1^2 C6:2'],
  ['B', 'G', 'B5:2 G5:1 D5:1^2 G5:2 B5:2'],
  ['B', 'Em7', 'G5:1 B5:1^2 E6:2 D6:1 B5:1 G5:2'],
  ['B', 'Am9', 'A5:4 E5:2 A5:2'],
  ['B', 'Fmaj7', 'F5:1 A5:1 C6:2 A5:1 F5:1^2 A5:2'],
  ['B', 'G', 'G5:2 B5:1 D6:1^2 B5:2 G5:2'],
  ['B', 'Am9', 'C6:1 B5:1^2 A5:2 G5:1 A5:1 C6:1 A5:1^2'],
  ['B', 'Am9', 'E6:6* A5:2'],
  ['break', 'Fmaj7', 'A5:4 G5:2 E5:2'],
  ['break', 'G', 'D5:4 -:2 E5:1 G5:1^2'],
  ['C', 'Am9', 'A4:1 C5:1^2 E5:1 A5:1 E5:2 G5:1 A5:1^2'],
  ['C', 'Fmaj7', 'A5:2 F5:1 A5:1^2 C6:1 A5:1 F5:2'],
  ['C', 'Cadd9', 'G5:1 E5:1^2 G5:2 C6:1 G5:1^2 E5:1 G5:1'],
  ['C', 'G', 'D5:3 G5:1^2 B5:2 D6:2'],
  ['C', 'Am9', 'C6:1 B5:1^2 A5:1 G5:1 E5:2 G5:1 A5:1^2'],
  ['C', 'Fmaj7', 'F5:2 A5:1 C6:1^2 A5:1 F5:1 A5:2'],
  ['C', 'Cadd9', 'E5:1 G5:1^2 C6:1 G5:1 C6:1 D6:1^2 C6:2'],
  ['C', 'G', 'B5:2 A5:2 G5:4*'],
  ['outro', 'Fmaj7', 'A5:2 C6:2 E6:2 C6:2'],
  ['outro', 'Am9', 'A5:8*'],
];

// chiptune in C: I-V-vi-IV and friends
const CHIP_B = [
  ['B', 'F', 'C6:2 A5:1 F5:1^2 A5:2 C6:2'],
  ['B', 'G', 'D6:2 B5:2 G5:1 B5:1^2 D6:2'],
  ['B', 'Em', 'E6:2 B5:1 G5:1^2 B5:2 E5:2'],
  ['B', 'Am', 'A5:4 C6:2 E6:2'],
  ['B', 'F', 'F5:1 A5:1 C6:2 A5:1 F5:1^2 A5:2'],
  ['B', 'G', 'G5:1 B5:1^2 D6:2 B5:2 G5:2'],
  ['B', 'C', 'C6:1 G5:1^2 E5:2 G5:1 C6:1 E6:1 C6:1^2'],
  ['B', 'C', 'G5:6* C6:2'],
];
const CHIP = [
  ['intro', 'C', ''], ['intro', 'G', ''],
  ['A', 'C', 'E5:2 G5:2 C6:2 G5:2'],
  ['A', 'G', 'D5:2 G5:1 B5:1^2 D6:2 B5:2'],
  ['A', 'Am', 'C6:2 A5:2 E5:1 A5:1^2 C6:2'],
  ['A', 'F', 'A5:4 F5:2 A5:2'],
  ['A', 'C', 'G5:1 E5:1^2 G5:2 C6:1 G5:1 E5:2'],
  ['A', 'G', 'B5:2 D6:1 B5:1^2 G5:2 D5:2'],
  ['A', 'F', 'A5:1 C6:1^2 A5:2 F5:1 A5:1 C6:1 A5:1^2'],
  ['A', 'G', 'D6:6* B5:2'],
  ...CHIP_B,
  ['break', 'Am', 'E5:4 A5:2 C6:2'],
  ['break', 'G', 'D6:4 -:2 G5:1 B5:1^2'],
  ['C', 'C', 'C5:1 E5:1^2 G5:1 C6:1 G5:2 E5:1 G5:1^2'],
  ['C', 'G', 'D6:2 B5:1 G5:1^2 B5:1 D6:1 G5:2'],
  ['C', 'Am', 'A5:1 C6:1^2 E6:2 C6:1 A5:1^2 C6:1 E6:1'],
  ['C', 'F', 'F5:3 A5:1^2 C6:2 A5:2'],
  ['C', 'C', 'E6:1 C6:1^2 G5:1 E5:1 G5:2 C6:1 E6:1^2'],
  ['C', 'G', 'D6:2 G5:1 B5:1^2 D6:1 B5:1 G5:2'],
  ['C', 'F', 'A5:1 C6:1^2 F5:1 A5:1 C6:1 A5:1^2 F5:2'],
  ['C', 'G', 'B5:2 A5:2 G5:4*'],
  ...CHIP_B,
  ['outro', 'F', 'A5:2 C6:2 F5:2 A5:2'],
  ['outro', 'C', 'C6:8*'],
];

// keys/bass/lead are synth patch names (see audio.js); tone is the master
// low-pass in Hz; theme is the backdrop the track plays in front of
const DEFS = [
  { id: 'lofi', name: 'sunset warmups', genre: 'lofi hip-hop', bpm: 84, swing: 0.6, style: 'lofi', kit: 'lofi', keys: 'rhodes', bass: 'round', lead: 'bell', tone: 4600, crackle: 0.16, theme: 'dusk', sheet: LOFI, echo: LOFI_ECHO },
  { id: 'disco', name: 'showtime strut', genre: 'disco funk', bpm: 116, swing: 0.5, style: 'disco', kit: 'disco', keys: 'rhodes', bass: 'dbass', lead: 'brass', tone: 9500, crackle: 0, theme: 'gold', sheet: DISCO },
  { id: 'wave', name: 'neon overtime', genre: 'synthwave', bpm: 100, swing: 0.5, style: 'wave', kit: 'wave', keys: 'pad', bass: 'wbass', lead: 'wlead', tone: 8500, crackle: 0, theme: 'wave', sheet: WAVE, feverLead: true },
  { id: 'chip', name: '8-bit buzzer', genre: 'chiptune', bpm: 132, swing: 0.5, style: 'chip', kit: 'chip', keys: 'carp', bass: 'ctri', lead: 'csq', tone: 16000, crackle: 0, theme: 'arcade', sheet: CHIP, feverLead: true },
];

function parseBar(tr, bar, src) {
  const out = [];
  let p = 0;
  for (const tok of src.split(/\s+/).filter(Boolean)) {
    const m = /^([A-G][#b]?\d|-):(\d)(?:\^(\d))?(\*)?$/.exec(tok);
    if (!m) throw new Error(`${tr.id}: bad melody token "${tok}" in bar ${bar}`);
    const len = Number(m[2]);
    if (m[1] !== '-') {
      const slot = bar * 8 + p;
      out.push({
        bar, slot, len, midi: midi(m[1]),
        level: m[3] ? Number(m[3]) : p % 2 ? 3 : 1,
        crown: Boolean(m[4]),
        t: tr.time(slot), tEnd: tr.time(slot + len),
      });
    }
    p += len;
  }
  if (src && p !== 8) throw new Error(`${tr.id}: bar ${bar} adds up to ${p} eighths, not 8`);
  return out;
}

/**
 * Turn a track definition into a playable track (adds timing, parsed chords and melody, echo phrases).
 * Besides the fields used by the built-in tracks, a definition may carry:
 *   arrange(ctx)  — its own arrangement function, same contract as the STYLE functions below
 *   patches       — its own synth patches by name (same fields as PATCH in audio.js)
 *   kitDef        — { kick, snare, hat } overriding parts of its drum kit (same shapes as the tables in audio.js)
 *   trim          — a loudness fader for the whole track (default: its kit's)
 *   quals         — extra chord qualities, e.g. { '7alt': [4, 10, 13, 20] }
 */
export function prepareTrack(def) {
  const tr = { ...def };
  tr.beat = 60 / def.bpm;
  tr.bar = tr.beat * 4;
  tr.bars = def.sheet.length;
  tr.len = tr.bars * tr.bar;
  /** Seconds from song start for an eighth-note slot (8 per bar, fractions allowed), swing included. */
  tr.time = (slot) => {
    const bar = Math.floor(slot / 8);
    const p = slot - bar * 8;
    const b = Math.floor(p / 2);
    const f = p - b * 2; // 0..2 eighths into the beat
    const within = f <= 1 ? f * tr.swing : tr.swing + (f - 1) * (1 - tr.swing);
    return bar * tr.bar + (b + within) * tr.beat;
  };
  let prev = null;
  let idx = 0;
  tr.rows = def.sheet.map(([sec, sym], bar) => {
    idx = sec === prev ? idx + 1 : 0;
    prev = sec;
    return { bar, sec, idx, ch: chord(sym, def.quals) };
  });
  tr.melody = def.sheet.flatMap(([, , mel], bar) => parseBar(tr, bar, mel));
  // echo mode: the cat calls on even bars and you answer on the next. Tracks without
  // hand-written phrases call the melody of the bar itself.
  tr.phrases = [];
  for (let i = 0, callBar = 2; callBar + 1 < tr.bars; i++, callBar += 2) {
    const calls = def.echo ? (def.echo[i] ? parseBar(tr, callBar, def.echo[i]) : []) : tr.melody.filter((n) => n.bar === callBar);
    if (calls.length) tr.phrases.push({ callBar, respBar: callBar + 1, calls });
  }
  return tr;
}

export const TRACKS = DEFS.map(prepareTrack);

/**
 * Notes the player has to hit in flow and brawl. level 1 = on-beat notes only,
 * 2 = plus the easy off-beats, 3 = the whole melody. A melody note of a half
 * note or longer becomes a hold that ends a little early so there is room to re-press.
 */
export function buildChart(tr, level) {
  return tr.melody.filter((n) => n.level <= level).map((n) => {
    const hold = n.len >= 4;
    return { t: n.t, slot: n.slot, midi: n.midi, hold, end: hold ? n.tEnd - Math.max(tr.beat * 0.4, 0.24) : n.t, crown: n.crown };
  });
}

/** Echo mode: phrases, plus the notes the player owes (each call note, one bar later; never a hold). */
export function buildEcho(tr, level) {
  const phrases = tr.phrases
    .map((p) => ({ ...p, calls: p.calls.filter((n) => n.level <= level) }))
    .filter((p) => p.calls.length)
    .map((p, i) => ({ ...p, i }));
  const notes = phrases.flatMap((p) =>
    p.calls.map((c) => ({ t: c.t + tr.bar, callT: c.t, slot: c.slot + 8, midi: c.midi, crown: c.crown, hold: false, end: c.t + tr.bar, phrase: p.i })),
  );
  return { phrases, notes };
}

// ---- arrangements ------------------------------------------------------------
// One function per style writes the band's part for a single bar. `add(slot, kind, opts)`
// places an event on an eighth-note slot (halves are sixteenths). Kinds: kick, snare,
// clap, hat, cow, tom, and 'v' for a pitched voice ({ patch, m | notes, dur in beats }).
// `fever: true` puts an event in the extra layer that only sounds during disco fever.

const up = (notes, o = 12) => notes.map((n) => n + o);

const STYLE = {
  lofi({ add, sec, idx, ch }) {
    if (sec === 'break') {
      add(0, 'v', { patch: 'rhodes', notes: ch.notes, dur: 3.85, vel: 0.9, strum: 1 });
      add(0, 'v', { patch: 'round', m: ch.root, dur: 3.2 });
      for (let p = 0; p < 8; p += 2) add(p, 'hat', { v: 0.6 });
      if (idx === 1) {
        add(6, 'snare', { v: 0.55 });
        add(7, 'snare', { v: 0.85 });
      }
      return;
    }
    add(0, 'v', { patch: 'rhodes', notes: ch.notes, dur: 1.45, strum: 1 });
    add(3, 'v', { patch: 'rhodes', notes: ch.notes, dur: 2.3, vel: 0.72, strum: 1 });
    add(0, 'v', { patch: 'round', m: ch.root, dur: 1.3 });
    add(3, 'v', { patch: 'round', m: ch.root, dur: 0.9 });
    add(6, 'v', { patch: 'round', m: ch.root + (idx % 2 ? 12 : 7), dur: 0.8 });
    const kicks = idx % 4 === 3 ? [0, 3, 4, 7] : [0, 3, 5];
    for (const p of kicks) add(p, 'kick', { v: p === 0 ? 1 : 0.85 });
    for (const p of [2, 6]) add(p, 'snare', { v: 1 });
    if (idx % 4 === 1) add(7, 'snare', { v: 0.28 }); // a ghost note leaning into the next bar
    for (let p = 0; p < 8; p++) add(p, 'hat', { v: p % 2 ? 0.45 : 0.9 });
    // fever: four on the floor, open hats and octave bass on the off-beats, strings on top
    for (const p of [2, 4, 6]) if (!kicks.includes(p)) add(p, 'kick', { v: p === 4 ? 0.8 : 0.6, fever: true }); // lighter under the snare
    for (const p of [1, 3, 5, 7]) {
      add(p, 'hat', { v: 0.7, open: true, fever: true });
      add(p, 'v', { patch: 'round', m: ch.root + 12, dur: 0.22, fever: true });
    }
    add(0, 'v', { patch: 'strings', notes: up(ch.notes), dur: 3.9, fever: true });
  },

  disco({ add, sec, idx, ch }) {
    add(0, 'v', { patch: 'strings', notes: up(ch.notes), dur: 3.9 });
    if (sec === 'break') {
      add(0, 'v', { patch: 'rhodes', notes: ch.notes, dur: 3.8, strum: 1 });
      add(0, 'v', { patch: 'dbass', m: ch.root, dur: 3 });
      for (let p = 0; p < 8; p += 2) add(p, 'hat', { v: 0.6 });
      if (idx === 1) [6, 6.5, 7, 7.5].forEach((p, i) => add(p, 'snare', { v: 0.55 + i * 0.15 }));
      return;
    }
    for (let p = 0; p < 8; p += 2) add(p, 'kick', { v: p % 4 ? 0.82 : 1 }); // lighter under snare + clap
    for (const p of [2, 6]) {
      add(p, 'snare', { v: 0.8 });
      add(p, 'clap', {});
    }
    // closed sixteenths underneath, the open hat on every "and" on top: the disco "tss"
    for (let p = 0; p < 8; p += 0.5) {
      const open = p % 2 === 1;
      add(p, 'hat', { v: open ? 0.85 : p % 1 ? 0.3 : 0.45, open });
    }
    // the octave-hopping bass, with a fifth to lead into the next bar
    for (let p = 0; p < 8; p++) add(p, 'v', { patch: 'dbass', m: ch.root + (p === 7 ? 7 : p % 2 ? 12 : 0), dur: 0.42 });
    for (const p of [1, 2.5, 3, 5, 6.5, 7]) add(p, 'v', { patch: 'clav', notes: ch.notes, dur: 0.18, vel: p % 1 ? 0.7 : 1 });
    add(0, 'v', { patch: 'rhodes', notes: ch.notes, dur: 1.2, vel: 0.8, strum: 1 });
    add(3.5, 'v', { patch: 'rhodes', notes: ch.notes, dur: 1.6, vel: 0.6, strum: 1 });
    // fever: cowbell, a clap on every beat and a second, higher string line
    for (const p of [0, 2, 3, 4, 6, 7]) add(p, 'cow', { fever: true });
    for (const p of [0, 4]) add(p, 'clap', { fever: true });
    add(0, 'v', { patch: 'strings', notes: up(ch.notes, 24), dur: 3.9, vel: 1.5, fever: true });
  },

  wave({ add, sec, idx, ch }) {
    add(0, 'v', { patch: 'pad', notes: ch.notes, dur: 3.95 });
    const arp = [...ch.notes, ...up(ch.notes)];
    const run = [0, 1, 2, 3, 4, 3, 2, 1];
    if (sec === 'break') {
      add(0, 'v', { patch: 'wbass', m: ch.root, dur: 3.6 });
      for (let s = 0; s < 16; s++) add(s / 2, 'v', { patch: 'pluck', m: arp[run[s % 8] % arp.length], dur: 0.2, vel: 0.7 });
      if (idx === 1) [[4, 196], [5, 165], [6, 131], [7, 98]].forEach(([p, f]) => add(p, 'tom', { f }));
      return;
    }
    const big = sec !== 'A';
    for (const p of big ? [0, 2, 4, 6] : [0, 4]) add(p, 'kick', { v: p % 4 ? 0.85 : 1 });
    if (!big) for (const p of [2, 6]) add(p, 'kick', { v: 0.75, fever: true }); // fever: four on the floor
    for (const p of [2, 6]) add(p, 'snare', { v: 1 });
    for (let p = 0; p < 8; p += big ? 0.5 : 1) add(p, 'hat', { v: p % 1 ? 0.3 : 0.55 });
    for (let p = 0; p < 8; p++) add(p, 'v', { patch: 'wbass', m: ch.root + (p === 7 ? 12 : 0), dur: 0.4 });
    // the sixteenth-note arpeggio: always on in the big sections, a fever extra in the verse
    for (let s = 0; s < 16; s++) add(s / 2, 'v', { patch: 'pluck', m: arp[run[s % 8] % arp.length], dur: 0.2, vel: s % 4 ? 0.7 : 1, fever: !big });
    if (big) {
      // fever: high strings and the arpeggio doubled an octave up
      add(0, 'v', { patch: 'strings', notes: up(ch.notes, 24), dur: 3.9, vel: 1.4, fever: true });
      for (let s = 0; s < 16; s++) add(s / 2, 'v', { patch: 'pluck', m: arp[run[s % 8] % arp.length] + 12, dur: 0.2, vel: 0.5, fever: true });
    }
  },

  chip({ add, sec, idx, ch }) {
    // the "chord" is a fast arpeggio, the way three-voice sound chips did it
    for (let s = 0; s < 16; s++) add(s / 2, 'v', { patch: 'carp', m: ch.notes[s % ch.notes.length] + 12, dur: 0.22 });
    if (sec === 'break') {
      add(0, 'v', { patch: 'ctri', m: ch.root + 12, dur: 3.8 });
      if (idx === 1) [6, 6.5, 7, 7.5].forEach((p, i) => add(p, 'snare', { v: 0.5 + i * 0.15 }));
      return;
    }
    const walk = [0, 0, 12, 0, 7, 0, 12, 7];
    for (let p = 0; p < 8; p++) add(p, 'v', { patch: 'ctri', m: ch.root + 12 + walk[p], dur: 0.45 });
    for (const p of [0, 4, 5]) add(p, 'kick', { v: 1 });
    for (const p of [2, 6]) add(p, 'snare', { v: 1 });
    for (let p = 0; p < 8; p++) add(p, 'hat', { v: p % 2 ? 0.5 : 0.3 });
    // fever: sixteenth-note noise hats and a kick on every beat
    for (let p = 0.5; p < 8; p++) add(p, 'hat', { v: 0.6, fever: true });
    for (const p of [2, 6]) add(p, 'kick', { v: 0.5, fever: true });
  },
};

/**
 * Every sound in a track as a time-sorted list of events for the synth.
 * In 'echo' mode the lead only plays the cat's calls at the given level.
 */
export function buildSongEvents(tr, mode = 'flow', level = 3) {
  const ev = [];
  for (const row of tr.rows) {
    const { bar, sec, ch } = row;
    const last = bar === tr.bars - 1;
    const add = (p, k, o = {}) => ev.push({ ...o, t: tr.time(bar * 8 + p), k, dur: o.dur ? o.dur * tr.beat : undefined });
    if (sec === 'intro' || last) {
      // a held chord; the second intro bar counts you in
      const chip = tr.keys === 'carp'; // the sound chip holds its chord on the (loud) triangle
      add(0, 'v', { patch: chip ? 'ctri' : tr.keys, notes: chip ? up(ch.notes) : ch.notes, dur: last ? 5.2 : 3.85, vel: chip ? 0.35 : 0.9, strum: 1 });
      if (bar > 0) add(0, 'v', { patch: tr.bass, m: ch.root + (tr.bass === 'ctri' ? 12 : 0), dur: 3.2, vel: tr.bass === 'ctri' ? 0.6 : 1 });
      if (last) add(0, 'kick', { v: 1 });
      else if (bar === 1) {
        for (let p = 0; p < 8; p++) {
          add(p, 'hat', { v: p % 2 ? 0.4 : 0.8 });
          if (p % 2 === 0) add(p, 'tick', { hi: p === 6 });
        }
      }
    } else {
      (tr.arrange ?? STYLE[tr.style])({ ...row, add, up, tr });
    }
  }
  const lead = (n, o = {}) => ev.push({ t: n.t, k: 'v', patch: tr.lead, m: n.midi, dur: Math.max(0.12, (n.tEnd - n.t) * 0.92), echo: true, ...o });
  if (mode === 'echo') {
    for (const p of buildEcho(tr, level).phrases) for (const c of p.calls) lead(c, { dur: tr.beat * 0.45, call: true });
  } else {
    for (const n of tr.melody) {
      lead(n);
      if (tr.feverLead) lead(n, { m: n.midi + 12, vel: 0.4, fever: true });
    }
  }
  return ev.sort((a, b) => a.t - b.t);
}
