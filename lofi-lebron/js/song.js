// song.js — tempo, harmony, melody and the note chart for the one track in the game.
// The chart is the melody: every ball you tap is a note you can hear.

export const BPM = 84;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const SWING = 0.6; // where the off-beat eighth lands inside a beat (0.5 = straight)

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function midi(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`bad note name "${name}"`);
  return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
}

export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

/** Seconds from song start for an absolute eighth-note slot (8 per bar), swing included. */
export function slotTime(slot) {
  const bar = Math.floor(slot / 8);
  const p = slot - bar * 8;
  return bar * BAR + ((p >> 1) + (p & 1 ? SWING : 0)) * BEAT;
}

const CHORDS = {
  Dm9: { bass: 'D2', notes: ['F3', 'A3', 'C4', 'E4'] },
  G13: { bass: 'G2', notes: ['F3', 'A3', 'B3', 'E4'] },
  Cmaj9: { bass: 'C2', notes: ['E3', 'G3', 'B3', 'D4'] },
  Am9: { bass: 'A1', notes: ['G3', 'B3', 'C4', 'E4'] },
  Fmaj9: { bass: 'F2', notes: ['E3', 'G3', 'A3', 'C4'] },
  Em7: { bass: 'E2', notes: ['D3', 'G3', 'B3', 'D4'] },
};

// One row per bar: [section, chord, melody].
// Melody tokens are `note:eighths`. `-` is a rest, `^2` lets an off-beat note
// show up from the "cozy" chart upward (off-beats are "king"-only by default),
// and `*` marks a crown note.
const SHEET = [
  ['intro', 'Cmaj9', ''],
  ['intro', 'Am9', ''],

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

export const BARS = SHEET.length;
export const SONG_LEN = BARS * BAR;
export const sectionOf = (bar) => SHEET[Math.max(0, Math.min(BARS - 1, bar))][0];

function parseBar(bar, src) {
  const out = [];
  let p = 0;
  for (const tok of src.split(/\s+/).filter(Boolean)) {
    const m = /^([A-G][#b]?\d|-):(\d)(?:\^(\d))?(\*)?$/.exec(tok);
    if (!m) throw new Error(`bad melody token "${tok}" in bar ${bar}`);
    const len = Number(m[2]);
    if (m[1] !== '-') {
      const slot = bar * 8 + p;
      out.push({
        midi: midi(m[1]),
        len,
        level: m[3] ? Number(m[3]) : p % 2 ? 3 : 1,
        crown: Boolean(m[4]),
        t: slotTime(slot),
        tEnd: slotTime(slot + len),
      });
    }
    p += len;
  }
  if (src && p !== 8) throw new Error(`bar ${bar} adds up to ${p} eighths, not 8`);
  return out;
}

export const MELODY = SHEET.flatMap(([, , mel], bar) => parseBar(bar, mel));

/**
 * Notes the player has to hit. level 1 = on-beat notes only, 2 = plus the easy
 * off-beats, 3 = the whole melody. A melody note of a half note or longer
 * becomes a hold that ends a little early so there is room to re-press.
 */
export function buildChart(level) {
  return MELODY.filter((n) => n.level <= level).map((n) => {
    const hold = n.len >= 4;
    return { t: n.t, hold, end: hold ? n.tEnd - BEAT * 0.4 : n.t, crown: n.crown };
  });
}

/** Every sound in the track as a time-sorted list of events for the synth. */
export function buildSongEvents() {
  const ev = [];
  const add = (t, k, o) => ev.push({ t, k, ...o });
  let prevSec = null;
  let idx = 0;

  SHEET.forEach(([sec, chordName], bar) => {
    idx = sec === prevSec ? idx + 1 : 0;
    prevSec = sec;
    const ch = CHORDS[chordName];
    const T = (p) => slotTime(bar * 8 + p);
    const notes = ch.notes.map(midi);
    const root = midi(ch.bass);
    const last = bar === BARS - 1;
    const sparse = sec === 'intro' || sec === 'break' || last;

    // keys
    if (sparse) {
      add(T(0), 'keys', { notes, dur: BAR * (last ? 1.3 : 0.96), vel: 0.9 });
    } else {
      add(T(0), 'keys', { notes, dur: BEAT * 1.45, vel: 1 });
      add(T(3), 'keys', { notes, dur: BEAT * 2.3, vel: 0.72 });
    }

    // bass (bar 0 is just keys and crackle, like a needle drop)
    if (bar > 0) {
      if (sparse) {
        add(T(0), 'bass', { m: root, dur: BEAT * 3.2 });
      } else {
        add(T(0), 'bass', { m: root, dur: BEAT * 1.3 });
        add(T(3), 'bass', { m: root, dur: BEAT * 0.9 });
        add(T(6), 'bass', { m: root + (idx % 2 ? 12 : 7), dur: BEAT * 0.8 });
      }
    }

    // drums
    if (sec === 'intro') {
      if (bar === 1) {
        for (let p = 0; p < 8; p++) {
          add(T(p), 'hat', { vel: p % 2 ? 0.4 : 0.8 });
          if (p % 2 === 0) add(T(p), 'tick', { hi: p === 6 });
        }
      }
    } else if (sec === 'break') {
      for (let p = 0; p < 8; p += 2) add(T(p), 'hat', { vel: 0.6 });
      if (idx === 1) {
        add(T(6), 'snare', { vel: 0.55 });
        add(T(7), 'snare', { vel: 0.85 });
      }
    } else if (last) {
      add(T(0), 'kick', { vel: 1 });
      add(T(0), 'hat', { vel: 0.8 });
    } else {
      const turnaround = idx % 4 === 3;
      for (const p of turnaround ? [0, 3, 4, 7] : [0, 3, 5]) add(T(p), 'kick', { vel: p === 0 ? 1 : 0.85 });
      for (const p of [2, 6]) add(T(p), 'snare', { vel: 1 });
      for (let p = 0; p < 8; p++) add(T(p), 'hat', { vel: p % 2 ? 0.45 : 0.9 });
    }
  });

  for (const n of MELODY) add(n.t, 'lead', { m: n.midi, dur: n.tEnd - n.t });
  return ev.sort((a, b) => a.t - b.t);
}
