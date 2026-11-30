// jingle bells — the 1857 sleigh-ride song (James Lord Pierpont, public domain) as a swinging big band
// plays it on Christmas Day. Verse and chorus in Eb, a two-bar break that swings round to F, the last
// chorus a whole step up as the shout chorus, and a tag on the chorus's last line to end.
// The band: a walking upright bass on every beat, a ride cymbal going "ding, ding-a-ding" with the
// hi-hat closing on 2 and 4, brushes in the verse and sticks later, kicks that set up the brass, a sax
// section carrying the tune in close harmony (the lead alto on top, the section in close position under
// it), trumpets and trombones answering in the gaps with scoops and falls, comping piano, a vibraphone
// sprinkling fills and sleigh bells through the choruses. Fever: a screaming trumpet an octave over the
// tune, extra brass shots, sleigh bells in the verse and tom fills.
// A row may carry a 4th element (the chord that takes over on beat 3) and a 5th (a pick-up note the lead
// plays on the last swung eighth of the bar: too close to the next downbeat to be a chart note).

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const IV = { 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], m7: [3, 7, 10], 7: [4, 7, 10], 9: [4, 7, 10, 14], 13: [4, 10, 14, 21], 69: [4, 7, 9, 14], dim7: [0, 3, 6, 9], '7sus4': [5, 7, 10] };
const pcOf = (r) => PC[r[0]] + (r[1] === '#' ? 1 : r[1] === 'b' ? -1 : 0);
const mod = (n) => ((n % 12) + 12) % 12;
const fold = (n, lo, hi) => {
  while (n < lo) n += 12;
  while (n > hi) n -= 12;
  return n;
};
/** The same voicing rule as song.js, for the chord that takes over on beat 3. */
function chordOf(sym) {
  const [, r, q] = /^([A-G][#b]?)(.*)$/.exec(sym);
  const pc = pcOf(r);
  return { root: fold(36 + pc, 33, 44), notes: [...new Set(IV[q].map((i) => fold(48 + pc + i, 53, 64)))].sort((a, b) => a - b) };
}
const note = (s) => {
  const [, r, o] = /^([A-G][#b]?)(\d)$/.exec(s);
  return pcOf(r) + 12 * (Number(o) + 1);
};
const tones = (c) => new Set([mod(c.root), ...c.notes.map(mod)]);
/** The k chord tones closest under m, in close position, never a semitone (or a major seventh) away from it. */
function under(m, c, k) {
  const set = tones(c);
  const out = [];
  for (let d = 2; d <= 10 && out.length < k; d++) if (set.has(mod(m - d))) out.push(m - d);
  return out;
}
/** The chord tone nearest to m (ties go up). */
function near(m, c) {
  const set = tones(c);
  for (let d = 0; d < 7; d++) {
    if (set.has(mod(m + d))) return m + d;
    if (set.has(mod(m - d))) return m - d;
  }
  return m;
}
/** The next chord tone up (dir 1) or down (dir -1) from m. */
function stepChord(m, c, dir) {
  const set = tones(c);
  let n = m + dir;
  while (!set.has(mod(n))) n += dir;
  return n;
}

// ---- the sheet. Comments are scale degrees (a dot = the octave below).
// verse: the I–ii–V of the original dressed up with ii–V's, a passing diminished and a secondary dominant
const VERSE = [
  ['A', 'Eb6', 'Bb4:2 G5:2 F5:2 Eb5:2'], // 5. 3 2 1
  ['A', 'Fm7', 'Bb4:3 -:3 Bb4:1 -:1', 'Bb7', 'Bb4'], // 5.  (5. 5.)
  ['A', 'Eb6', 'Bb4:2 G5:2 F5:2 Eb5:2', 'Eb7'], // 5. 3 2 1
  ['A', 'Ab6', 'C5:3 -:5', 'Adim7'], // 6.
  ['A', 'Fm7', 'C5:2 Ab5:2 G5:2 F5:2'], // 6. 4 3 2
  ['A', 'Bb13', 'D5:3 -:5'], // 7.
  ['A', 'Fm7', 'Bb5:2 Bb5:2 Ab5:2 F5:2', 'Bb7'], // 5 5 4 2
  ['A', 'Eb6', 'G5:6* -:2', 'Bb13'], // 3
  ['A', 'Eb6', 'Bb4:2 G5:2 F5:2 Eb5:2'], // 5. 3 2 1
  ['A', 'Fm7', 'Bb4:3 -:5', 'Bb7'], // 5.
  ['A', 'Eb6', 'Bb4:2 G5:2 F5:2 Eb5:2', 'Eb7'], // 5. 3 2 1
  ['A', 'Ab6', 'C5:3 -:3 C5:2', 'Adim7'], // 6.  6.
  ['A', 'Fm7', 'C5:2 Ab5:2 G5:2 F5:2'], // 6. 4 3 2
  ['A', 'Eb6', 'Bb5:2 Bb5:2^2 Bb5:2 Bb5:2^2', 'C7'], // 5 5 5 5
  ['A', 'Fm7', 'C6:2 Bb5:2 Ab5:2 F5:2', 'Bb7'], // 6 5 4 2
  ['A', 'Eb6', 'Eb5:6* -:2'], // 1
];
// chorus: I – #I°7 – ii – V, a tritone sub into IV, and the minor iv on the way home
const CHORUS = [
  ['B', 'Eb6', 'G5:2 G5:2 G5:2 -:2', 'Edim7'], // 3 3 3
  ['B', 'Fm7', 'G5:2 G5:2 G5:2 -:2', 'Bb13'], // 3 3 3
  ['B', 'Eb6', 'G5:2 Bb5:2 Eb5:2 F5:2'], // 3 5 1 2
  ['B', 'Eb6', 'G5:6 -:2', 'A7'], // 3
  ['B', 'Ab6', 'Ab5:2 Ab5:2^2 Ab5:2 Ab5:2^2'], // 4 4 4 4
  ['B', 'Abm6', 'Ab5:2 G5:2 G5:2 G5:1 -:1', 'Eb6', 'G5'], // 4 3 3 (3 3)
  ['B', 'Cm7', 'G5:2 F5:2 F5:2 G5:2', 'F9'], // 3 2 2 3
  ['B', 'Fm7', 'F5:3 -:1 Bb5:4', 'Bb7'], // 2 5
  ['B', 'Eb6', 'G5:2 G5:2 G5:2 -:2', 'Edim7'],
  ['B', 'Fm7', 'G5:2 G5:2 G5:2 -:2', 'Bb13'],
  ['B', 'Eb6', 'G5:2 Bb5:2 Eb5:2 F5:2'],
  ['B', 'Eb6', 'G5:6 -:2', 'A7'],
  ['B', 'Ab6', 'Ab5:2 Ab5:2^2 Ab5:2 Ab5:2^2'],
  ['B', 'Abm6', 'Ab5:2 G5:2 G5:2 G5:1 -:1', 'Eb6', 'G5'],
  ['B', 'Fm7', 'Bb5:2 Bb5:2 Ab5:2 F5:2', 'Bb7'], // 5 5 4 2
  ['B', 'Eb6', 'Eb5:6* -:2'], // 1
];
// the shout chorus, a step up in F: the same tune with the band's pushes (the long note of the opening
// figure lands on the and of 2)
const SHOUT = [
  ['C', 'F6', 'A5:2 A5:1 A5:3^2 -:2', 'F#dim7'], // 3 3 3>
  ['C', 'Gm7', 'A5:2 A5:1 A5:3^2 -:2', 'C13'],
  ['C', 'F6', 'A5:2 C6:1 F5:3 G5:2'], // 3 5 1> 2
  ['C', 'F6', 'A5:3 -:1 A5:1 C6:3', 'F7'], // 3  3 5>
  ['C', 'Bb6', 'Bb5:2 Bb5:1 Bb5:3^2 Bb5:2'], // 4 4 4> 4
  ['C', 'Bbm6', 'Bb5:2 A5:2 A5:2 A5:1 -:1', 'F6', 'A5'], // 4 3 3 (3 3)
  ['C', 'Dm7', 'A5:2 G5:2 G5:2 A5:2', 'G9'], // 3 2 2 3
  ['C', 'Gm7', 'G5:3 -:1 C6:4', 'C7'], // 2 5
  ['C', 'F6', 'A5:2 A5:1 A5:3^2 -:2', 'F#dim7'],
  ['C', 'Gm7', 'A5:2 A5:1 A5:3^2 -:2', 'C13'],
  ['C', 'F6', 'A5:2 C6:1 F5:3 G5:2'],
  ['C', 'F6', 'A5:3 -:1 A5:1 C6:3', 'F7'],
  ['C', 'Bb6', 'Bb5:2 Bb5:1 Bb5:3^2 Bb5:2'],
  ['C', 'Bbm6', 'Bb5:2 A5:2 A5:2 A5:1 -:1', 'F6', 'A5'],
  ['C', 'Gm7', 'C6:2 C6:2 Bb5:2 G5:2', 'C7'], // 5 5 4 2
  ['C', 'F6', 'F5:6* -:2'], // 1
];

const SHEET = [
  ['intro', 'Eb69', ''],
  ['intro', 'Bb13', ''],
  ...VERSE,
  ...CHORUS,
  // the break: stop-time hits, the saxes alone swinging round to the new key
  ['break', 'Gm7', 'G5:2 Bb5:2 D6:4'],
  ['break', 'C7', 'C6:2 Bb5:2 G5:2 E5:2'],
  ...SHOUT,
  // the tag on the chorus's last line, stop-time, then the big last chord
  ['outro', 'Gm7', 'A5:2 C6:2 F5:2 G5:2', 'C7sus4'], // 3 5 1 2
  ['outro', 'F69', 'A5:8*'], // 3
];

// what the band plays in the gaps the tune leaves, by section and bar
const FILL = {
  A: { 1: 'doo', 3: 'vibUp', 5: 'shout', 7: 'vibPick', 9: 'vibDown', 11: 'stab', 15: 'setup' },
  B: { 0: 'doodat', 1: 'doodat', 3: 'swell', 7: 'peak', 8: 'doodat', 9: 'doodat', 11: 'swell', 15: 'setup' },
  C: { 0: 'doodat', 1: 'doodat', 3: 'push', 7: 'peak', 8: 'doodat', 9: 'doodat', 11: 'push', 15: 'setup' },
};
// piano comping, one bar each: [slot, beats]
const COMP = [
  [[0, 0.45], [3, 0.4]],
  [[2, 0.4], [7, 0.45]],
  [[1, 0.35], [4, 0.5]],
  [[3, 0.4], [6, 0.35], [7, 0.4]],
];
// the ride: "ding, ding-a-ding" — [slot, velocity], 2 and 4 leaned on
const RIDE = [[0, 0.75], [2, 1], [3, 0.5], [4, 0.75], [6, 1], [7, 0.5]];
// sleigh bells on every swung eighth, shaken hardest on 2 and 4
const SLEIGH = [[0, 0.7], [1, 0.35], [2, 1], [3, 0.45], [4, 0.7], [5, 0.35], [6, 1], [7, 0.45]];

export default {
  id: 'swing',
  name: 'jingle bells',
  genre: 'big band swing',
  bpm: 144,
  swing: 0.64,
  kit: 'lofi',
  kitDef: {
    kick: [96, 46, 0.07, 0.34, 0.62, 'sine'], // a round, open jazz bass drum
    snare: [['bandpass', 2300, 0.8, 0.42, 0.15, false], [205, 175, 0.18]], // sticks, for comping and fills
    hat: [4200, 0.2, 0.045, 0.2], // the foot hi-hat's "chick"
  },
  trim: 0.83,
  keys: 'swBand',
  bass: 'swBass',
  lead: 'swAlto',
  patches: {
    // the lead alto: a slightly overdriven saw thinned below and rounded above, a breath on the attack,
    // a little scoop into each note and vibrato that eases in on the long ones
    swAlto: { wave: 'sawtooth', hp: [300, 0.7], lp: [3900, 2500, 1.5], drive: 0.12, env: [0.02, 0.18, 0.78, 0.09], gain: 0.075, vib: [5.4, 16], bend: [-35, 0.045], chiff: [0.014, 1700, 0.03], echo: 0.1 },
    // the rest of the reeds, darker and softer, in close harmony under the lead
    swReed: { wave: 'sawtooth', hp: [220, 0.7], lp: [2300, 1600, 1.1], drive: 0.08, env: [0.03, 0.2, 0.74, 0.09], gain: 0.024, bend: [-25, 0.05] },
    // trumpets: bright, gritty, a scoop on the front; the fall drops off the end of a note
    swTpt: { wave: 'sawtooth', hp: [480, 0.7], lp: [5800, 3000, 1.6], drive: 0.32, env: [0.01, 0.12, 0.6, 0.07], gain: 0.028, bend: [-70, 0.05] },
    swFall: { wave: 'sawtooth', hp: [480, 0.7], lp: [4200, 1300, 1.2], drive: 0.3, env: [0.004, 0.34, 0.04, 0.08], gain: 0.026, bend: [700, 0.34] },
    swScream: { wave: 'sawtooth', hp: [900, 0.7], lp: [6000, 3600, 1.8], drive: 0.38, env: [0.012, 0.1, 0.7, 0.08], gain: 0.022, bend: [-90, 0.06], vib: [6, 18] },
    // trombones: warmer, a lazier scoop
    swBone: { wave: 'sawtooth', hp: [90, 0.7], lp: [2000, 1100, 1.1], drive: 0.22, env: [0.025, 0.15, 0.7, 0.1], gain: 0.03, bend: [-50, 0.07] },
    // the upright: a triangle with an octave partial and a little drive for the wood, plucked (it decays),
    // a finger "chiff" on the attack
    swBass: { wave: 'triangle', parts: [[2, 0.32, 'sine']], hp: [40, 0.7], drive: 0.15, lp: [1300, 520, 1.2], env: [0.004, 0.22, 0.42, 0.1], gain: 0.2, chiff: [0.05, 800, 0.03] },
    // comping piano: a lightly driven triangle, struck and short
    swPiano: { wave: 'triangle', drive: 0.15, lp: [3400, 1200, 0.8], env: [0.002, 0.3, 0.1, 0.14], gain: 0.04 },
    // vibraphone: a sine struck by a 4:1 FM mallet that fades fast, the motor's tremolo, a ringing tail
    swVibe: { wave: 'sine', fm: [4, 0.8, 0.12], env: [0.002, 0.55, 0.1, 0.4], gain: 0.05, trem: [5.5, 0.5], echo: 0.22 },
    // the ride's metal: an inharmonic FM ping riding on the noise wash
    swPing: { wave: 'sine', fm: [1.47, 2.2, 0.2], hp: [2200, 0.7], env: [0.001, 0.06, 0.08, 0.12], gain: 0.016 },
    // the held intro chord and the last chord: the whole band, reeds and brass together
    swBand: { wave: 'sawtooth', n: 2, det: 8, hp: [150, 0.7], lp: [2600, 1500, 0.9], env: [0.04, 0.4, 0.65, 0.45], gain: 0.022, vib: [5, 8] },
  },
  tone: 8500,
  crackle: 0.03,
  theme: 'snow',
  feverLead: false,
  sheet: SHEET,

  arrange({ add, sec, idx, ch, bar, up, tr }) {
    const row = tr.sheet[bar];
    const c2 = row[3] ? chordOf(row[3]) : null;
    const at = (p) => (c2 && p >= 4 ? c2 : ch); // the chord sounding at a slot
    const next = tr.rows[bar + 1]?.ch ?? ch;
    const nextAt = (p) => (p >= 7 ? next : at(p)); // a stab on the last eighth anticipates the next bar
    const verse = sec === 'A';
    const shout = sec === 'C';
    const brk = sec === 'break';
    const outro = sec === 'outro';
    const big = !verse; // everything after the verse: sticks, sleigh bells, the full brass
    const fill = FILL[sec]?.[idx];
    // the tune in this bar, plus the pick-up the lead plays on the last eighth
    const mel = tr.melody.filter((n) => n.bar === bar).map((n) => ({ p: n.slot - bar * 8, m: n.midi, len: n.len }));
    if (row[4]) {
      mel.push({ p: 7, m: note(row[4]), len: 1 });
      add(7, 'v', { patch: tr.lead, m: note(row[4]), dur: 0.3, vel: 0.85 });
    }

    // ---- helpers
    const tpt = (p, beats, top, c, v = 1, o = {}) => {
      const t = near(top, c);
      add(p, 'v', { patch: 'swTpt', notes: [t, ...under(t, c, 2)], dur: beats, vel: v, ...o });
      return t;
    };
    const bone = (p, beats, c, v = 1, o = {}) => {
      const t = near(62, c);
      add(p, 'v', { patch: 'swBone', notes: [t, ...under(t, c, 2)], dur: beats, vel: v, ...o });
    };
    const hit = (p, beats, top, c, v = 1, o = {}) => {
      bone(p, beats, c, v, o);
      return tpt(p, beats, top, c, v, o);
    };
    const fall = (p, top, v = 1, o = {}) => add(p, 'v', { patch: 'swFall', m: top - 7, dur: 0.5, vel: v, ...o });
    const vib = (p, m, d = 0.55, v = 1, o = {}) => add(p, 'v', { patch: 'swVibe', m, dur: d, vel: v, ...o });
    const arp = (p0, count, from, dir, v = 0.8) => {
      let m = from;
      for (let i = 0; i < count; i++) {
        const c = nextAt(p0 + i);
        m = i === 0 ? near(m, c) : stepChord(m, c, dir);
        vib(p0 + i, m, 0.5, i === count - 1 ? v * 1.15 : v);
      }
    };
    const crash = (p, v = 1, o = {}) => add(p, 'noise', { type: 'highpass', f: 4200, q: 0.5, v: 0.11 * v, len: 1.5, ...o });
    const bomb = (p, v = 0.8) => add(p, 'kick', { v });
    const bells = (p, v, o = {}) => {
      add(p, 'noise', { type: 'highpass', f: 7600, q: 0.7, v: 0.12 * v, len: 0.08, ...o }); // the shake
      add(p, 'noise', { type: 'bandpass', f: 5400, q: 6, v: 0.1 * v, len: 0.13, ...o }); // the bells ringing
    };

    // ---- the saxes: the tune in close harmony under the lead (two voices in the verse, three after)
    const k = verse ? 2 : 3;
    for (const n of mel) {
      const c = n.p % 2 && n.len >= 2 ? at(n.p + 1) : at(n.p); // a pushed note belongs to the chord it anticipates
      add(n.p, 'v', { patch: 'swReed', notes: under(n.m, c, k), dur: Math.max(0.25, n.len * 0.45), vel: verse ? 0.85 : 1 });
      // fever: the screaming trumpet an octave over the tune
      if (big) add(n.p, 'v', { patch: 'swScream', m: n.m + 12 > 96 ? n.m : n.m + 12, dur: Math.max(0.25, n.len * 0.45), vel: 0.7, fever: true });
    }

    // ---- the break: stop-time hits, the drummer fills, the vibes shimmer under the saxes
    if (brk) {
      hit(0, 0.5, 70, ch, 1);
      add(0, 'v', { patch: 'swBass', m: ch.root, dur: 1, vel: 1 });
      bomb(0, 0.9);
      crash(0, idx === 0 ? 1 : 0.7);
      add(1, 'v', { patch: 'swVibe', notes: up(ch.notes.slice(-3)), dur: 2.6, vel: 0.6 });
      for (const p of [2, 6]) add(p, 'hat', { v: 0.8 });
      for (const p of [2, 6]) bells(p, 0.8);
      if (idx === 0) {
        add(3, 'snare', { v: 0.25 });
        add(7, 'snare', { v: 0.35 });
      } else {
        [[3, 0.3], [4, 0.45], [4.5, 0.4], [5, 0.55]].forEach(([p, v]) => add(p, 'snare', { v }));
        [[6, 196], [6.5, 165], [7, 131], [7.5, 110]].forEach(([p, f]) => add(p, 'tom', { f }));
        bomb(7, 0.85);
        tpt(7, 0.3, 74, next, 0.8); // the brass picks up into the shout chorus
      }
      for (let p = 0; p < 8; p++) add(p, 'noise', { type: 'highpass', f: 7600, q: 0.7, v: p % 2 ? 0.03 : 0.045, len: 0.07, fever: true });
      return;
    }

    // ---- the tag: the band hits every note with the saxes, then holds the last chord over the bar line
    if (outro) {
      for (const n of mel) {
        const c = at(n.p);
        hit(n.p, 0.4, n.m, c, 1);
        add(n.p, 'v', { patch: 'swBass', m: c.root + (n.p === 2 ? 3 : n.p === 6 ? 7 : 0), dur: 0.5, vel: 1 });
        bomb(n.p, 0.75);
        add(n.p, 'snare', { v: 0.5 });
        add(n.p, 'hat', { v: 0.5 });
      }
      bells(0, 1);
      bells(4, 1);
      // over the bar line into the last bar: the whole band on the final chord, a roll and a cymbal
      const fin = next;
      const lead = note('A5');
      hit(8, 3.6, note('C6'), fin, 1);
      add(8, 'v', { patch: 'swReed', notes: under(lead, fin, 3), dur: 3.6, vel: 1 });
      crash(8, 1.2);
      for (let s = 0; s < 10; s++) add(8.5 + s * 0.5, 'snare', { v: 0.12 + s * 0.035 });
      add(8, 'v', { patch: 'swScream', m: note('F6'), dur: 3.5, vel: 0.8, fever: true });
      return;
    }

    // ---- walking bass: the root on 1, chord tones on 2 and 3 (the new root when the chord changes),
    // and on 4 a step into the next bar's root, chromatic by preference; the smoothest line wins,
    // heading up in one bar and down in the next
    const b1 = ch.root;
    const to = next.root;
    const chordTones = (c, around, span) => {
      const out = [];
      for (let m = Math.max(33, around - span); m <= Math.min(52, around + span); m++) if (tones(c).has(mod(m))) out.push(m);
      return out;
    };
    const dir = idx % 2 ? -1 : 1;
    const leap = (d) => (Math.abs(d) <= 1 ? 2.5 : Math.abs(d) <= 5 ? Math.abs(d) * 0.5 : Math.abs(d) + Math.max(0, Math.abs(d) - 7) * 2);
    let line = null;
    for (const b2 of chordTones(ch, b1, 9)) {
      if (b2 === b1) continue;
      const b3s = chordTones(at(4), b2, 9).filter((m) => m !== b2 && (!c2 || mod(m) === mod(c2.root)));
      for (const b3 of b3s) {
        for (const [b4, cost] of [[to - 1, 0], [to + 1, 0], [to + 2, 1.5], [to - 5, 1.5]]) {
          if (b4 === b3 || b4 < 33 || b4 > 52) continue;
          let s = cost + leap(b2 - b1) + leap(b3 - b2) + leap(b4 - b3) * 0.6 + (b3 === b1 ? 4 : 0);
          if (Math.sign(b2 - b1) !== dir) s += 2;
          if (Math.sign(b3 - b2) !== dir) s += 2;
          if (!line || s < line.s) line = { s, ms: [b1, b2, b3, b4] };
        }
      }
    }
    const [, , , b4] = line.ms;
    line.ms.forEach((m, i) => add(i * 2, 'v', { patch: 'swBass', m, dur: 0.92, vel: (i === 0 ? 1 : 0.9) * (verse ? 0.9 : 1) }));
    if (big && idx % 2 === 1) add(7, 'v', { patch: 'swBass', m: b4, dur: 0.25, vel: 0.45 }); // the skip into the next bar

    // ---- drums: the ride, the hi-hat on 2 and 4, a feathered bass drum, brushes in the verse, sticks later
    const rv = verse ? 0.7 : shout ? 1.1 : 1;
    for (const [p, v] of RIDE) {
      add(p, 'noise', { type: 'bandpass', f: 6600, q: 0.8, v: 0.1 * v * rv, len: 0.3 });
      add(p, 'v', { patch: 'swPing', m: 98, dur: 0.05, vel: v * rv });
    }
    for (const p of [2, 6]) add(p, 'hat', { v: 0.85 });
    for (const p of [0, 2, 4, 6]) add(p, 'kick', { v: 0.24 });
    if (verse) {
      for (const p of [0, 2, 4, 6]) add(p, 'noise', { type: 'bandpass', f: 3000, q: 0.45, v: 0.028, len: 0.36 }); // the brush sweep
      for (const p of idx % 2 ? [3, 7] : [5, 7]) add(p, 'noise', { type: 'bandpass', f: 2600, q: 0.6, v: 0.09, len: 0.12 }); // brush taps
    } else {
      // snare comping, a different conversation every bar
      const chat = [[[3, 0.22], [7, 0.3]], [[1, 0.18], [5, 0.25]], [[3, 0.2], [5, 0.16], [7, 0.32]], [[2.5, 0.15], [7, 0.3]]][idx % 4];
      for (const [p, v] of chat) add(p, 'snare', { v: shout ? v * 1.25 : v });
      for (const [p, v] of SLEIGH) bells(p, v);
    }
    if (idx === 0 && !verse) crash(0, 1);
    if (verse && idx === 8) crash(0, 0.6);

    // ---- piano comping
    for (const [p, d] of COMP[idx % 4]) add(p, 'v', { patch: 'swPiano', notes: nextAt(p).notes, dur: d, vel: verse ? 0.75 : 0.95 });

    // ---- the brass answering the saxes
    switch (fill) {
      case 'doo': // trombones, anticipating the change
        bone(3, 0.4, at(4), 0.7);
        bone(4, 1.1, at(4), 0.85);
        break;
      case 'vibUp':
        arp(3, 5, note('C5'), 1);
        break;
      case 'shout':
        bomb(3, 0.55);
        hit(3, 0.3, note('F5'), at(3), 0.75);
        hit(4, 0.4, note('Ab5'), at(4), 0.8);
        fall(7.3, hit(6, 0.6, note('Bb5'), at(6), 0.9), 0.75);
        break;
      case 'vibPick':
        arp(6, 2, note('Ab5'), -1, 0.85);
        break;
      case 'vibDown':
        arp(3, 5, note('Eb6'), -1);
        break;
      case 'stab':
        bomb(3, 0.55);
        hit(3, 0.35, note('Eb5'), at(4), 0.75);
        hit(4, 0.6, note('Gb5'), at(4), 0.85);
        break;
      case 'doodat': {
        // "doo-DAT!" in the gap after the opening figure; the shout chorus answers higher and falls off the second
        const top = mel[0].m + (shout ? 5 : 3);
        bomb(7, shout ? 0.7 : 0.55);
        add(7, 'snare', { v: shout ? 0.45 : 0.32 });
        hit(6, 0.3, top, at(6), 0.8);
        const t = hit(7, 0.35, top + 2, nextAt(7), 1);
        if (shout) fall(7.8, t, 0.7);
        break;
      }
      case 'swell': // the held note: trombones underneath, trumpets pick up into the tritone sub
        bone(0, 2.8, at(0), 0.55);
        bomb(7, 0.6);
        hit(6, 0.3, note('E5'), at(6), 0.8);
        hit(7, 0.35, note('G5'), at(6), 0.95);
        break;
      case 'peak': {
        // the whole band on the high note, trumpets falling off it
        bomb(3, 0.85);
        crash(4, 0.9);
        add(4, 'snare', { v: 0.6 });
        const t = hit(4, 0.9, mel[1].m, at(4), 1);
        fall(6.4, t, 0.85);
        break;
      }
      case 'push': {
        // the band shouts the pushed note with the saxes
        bomb(5, 0.8);
        crash(5, 0.8);
        add(4, 'snare', { v: 0.4 });
        add(5, 'snare', { v: 0.6 });
        hit(4, 0.25, mel[1].m, at(4), 0.85);
        fall(7.4, hit(5, 0.95, mel[2].m, at(5), 1), 0.8);
        break;
      }
      case 'setup': // drum fill and a brass pick-up into the next section
        [[5, 0.3], [5.5, 0.38], [6, 0.48], [6.5, 0.4]].forEach(([p, v]) => add(p, 'snare', { v }));
        bomb(7, 0.85);
        tpt(7, 0.3, note('D5') + (shout ? 2 : 0), next, 0.85);
        bone(7, 0.3, next, 0.85);
        break;
    }
    // the shout chorus: trombones punch the off-beats under the tune
    if (shout && !fill) for (const p of idx % 2 ? [3, 7] : [3]) bone(p, 0.3, nextAt(p), 0.8);

    // ---- fever: extra brass shots, sleigh bells in the verse, tom fills
    if (!fill) for (const p of shout ? [3, 7] : [7]) tpt(p, 0.25, note('C5') + (shout ? 2 : 0), nextAt(p), 0.75, { fever: true });
    if (verse) for (const [p, v] of SLEIGH) bells(p, v * 0.8, { fever: true });
    if (idx % 4 === 2) [[6, 196], [6.5, 165], [7, 131]].forEach(([p, f]) => add(p, 'tom', { f, fever: true }));
  },
};
