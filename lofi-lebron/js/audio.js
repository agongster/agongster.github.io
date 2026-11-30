// audio.js — a small band made of Web Audio nodes. No samples, no files: one
// generic synth voice driven by a table of patches, a drum machine with a kit
// per genre, and the game's sound effects.

import { mtof, buildSongEvents } from './song.js';

const LOOKAHEAD = 0.35; // seconds of music scheduled ahead of the clock

// wave, n voices spread over ±det cents, lp [from Hz, to Hz, Q], env [attack, decay, sustain, release],
// gain per voice, vib [Hz, cents], fm [ratio, index, decay] for bells, echo = send into the tape delay,
// bus: 'duck' dips under the kick, duty: a pulse wave of that duty cycle instead of `wave`
// Optional extras for building other instruments:
//   hp [Hz, Q]                      a high-pass, to thin a sound out (banjo, muted trumpet, hi-strings)
//   drive 0..1                      soft clipping before the filters (overdriven guitar, gritty organ, fuzz bass)
//   bend [cents, seconds]           the note starts that many cents off and slides onto pitch (brass scoop, 808 fall, pluck snap)
//   parts [[ratio, level, wave?]]   extra oscillators at multiples of the pitch (organ drawbars, octaves, piano partials)
//   chiff [level, Hz, seconds]      a puff of band-passed noise on the attack (hammer, pick, breath, bow)
//   trem [Hz, depth 0..1]           tremolo (vibraphone, mandolin, surf guitar)
const PATCH = {
  rhodes: { wave: 'triangle', lp: [1500, 700, 0.6], env: [0.02, 0.5, 0.45, 0.35], gain: 0.085, bus: 'duck', wob: true },
  round: { wave: 'triangle', lp: [420, 420, 0.5], env: [0.012, 0.25, 0.6, 0.12], gain: 0.34, bus: 'duck' },
  bell: { wave: 'sine', fm: [3, 1.2, 0.18], env: [0.008, 0.25, 0.35, 0.5], gain: 0.17, echo: 0.3, wob: true },
  strings: { wave: 'sawtooth', n: 2, det: 8, lp: [2600, 2600, 0.5], env: [0.22, 0.1, 1, 0.3], gain: 0.016, wob: true },
  dbass: { wave: 'sawtooth', lp: [1100, 260, 5], env: [0.005, 0.12, 0.5, 0.06], gain: 0.2, bus: 'duck' },
  clav: { wave: 'square', lp: [2600, 1400, 2], env: [0.003, 0.07, 0.2, 0.04], gain: 0.04 },
  brass: { wave: 'sawtooth', n: 2, det: 6, lp: [3200, 1700, 1], env: [0.02, 0.15, 0.75, 0.12], gain: 0.085, vib: [5.5, 8], echo: 0.16 },
  pad: { wave: 'sawtooth', n: 3, det: 12, lp: [900, 1900, 0.7], env: [0.35, 0.2, 1, 0.6], gain: 0.016, bus: 'duck' },
  wbass: { wave: 'sawtooth', lp: [700, 380, 3], env: [0.005, 0.1, 0.7, 0.05], gain: 0.17, bus: 'duck' },
  pluck: { wave: 'square', lp: [3000, 900, 2], env: [0.003, 0.09, 0.15, 0.05], gain: 0.05, echo: 0.25 },
  wlead: { wave: 'sawtooth', n: 2, det: 9, lp: [4200, 2600, 1], env: [0.015, 0.2, 0.7, 0.2], gain: 0.08, vib: [5.2, 10], echo: 0.32 },
  csq: { wave: 'square', duty: 0.25, env: [0.004, 0.05, 0.6, 0.03], gain: 0.1, vib: [6, 6] },
  ctri: { wave: 'triangle', env: [0.003, 0.02, 0.9, 0.03], gain: 0.13 },
  carp: { wave: 'square', env: [0.002, 0.03, 0.3, 0.01], gain: 0.036 },
};

// kick: [start Hz, end Hz, sweep s, length s, level, wave]
const KICK = {
  lofi: [135, 46, 0.11, 0.32, 0.66, 'sine'],
  disco: [160, 50, 0.07, 0.2, 0.68, 'sine'],
  wave: [170, 44, 0.09, 0.3, 0.68, 'sine'],
  chip: [220, 55, 0.05, 0.12, 0.52, 'triangle'],
};
// snare: noise [filter type, Hz, Q, level, length, gated] and a body tone [from Hz, to Hz, level]
const SNARE = {
  lofi: [['bandpass', 1700, 0.9, 0.62, 0.17, false], [210, 150, 0.34]],
  disco: [['bandpass', 2600, 0.7, 0.55, 0.14, false], [230, 180, 0.28]],
  wave: [['bandpass', 1500, 0.5, 0.5, 0.26, true], [200, 120, 0.26]],
  chip: [['highpass', 1500, 0.5, 0.32, 0.1, false], null],
};
// per-kit fader into the master chain, so switching tracks doesn't jump in loudness;
// fever pushes it up a little on top of its extra layer
const TRIM = { lofi: 0.84, disco: 1.08, wave: 1.08, chip: 1.18 };
const FEVER_LIFT = 1.28;
// hi-hat: [high-pass Hz, level, closed length s, open length s]. Lofi's sits low enough to get
// through the track's dark master filter; the sound-chip one is a short tick of noise.
const HAT = {
  lofi: [3000, 0.3, 0.04, 0.22],
  disco: [7000, 0.13, 0.045, 0.24],
  wave: [6000, 0.17, 0.05, 0.2],
  chip: [6000, 0.18, 0.03, 0.12],
};

export class Band {
  constructor() {
    this.ctx = null;
    this.offset = 0; // player-set audio offset, seconds
    this.playing = false;
    this.t0 = 0;
    this.lat = 0;
    this.events = [];
    this.ei = 0;
    this.bus = null;
    this.track = null;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    let ctx;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch {
      ctx = new AC();
    }
    this.ctx = ctx;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 8;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.002; // fast enough to catch the kick + snare peaks
    comp.release.value = 0.22;
    const out = ctx.createGain();
    out.gain.value = 0.9;
    comp.connect(out);
    out.connect(ctx.destination);
    this.comp = comp;

    // everything musical goes through one low-pass; lofi keeps it almost shut
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 4600;
    tone.Q.value = 0.3;
    tone.connect(comp);
    this.tone = tone;

    const sfx = ctx.createGain();
    sfx.gain.value = 0.9;
    sfx.connect(comp);
    this.sfx = sfx;

    // slow pitch drift for the patches that want it, like a tired tape deck
    const wob = ctx.createOscillator();
    wob.frequency.value = 0.42;
    const wobAmt = ctx.createGain();
    wobAmt.gain.value = 7; // cents
    wob.connect(wobAmt);
    wob.start();
    this.wobAmt = wobAmt;

    const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;

    this.startCrackle();
    setInterval(() => this.pump(), 50);
  }

  get running() {
    return Boolean(this.ctx) && this.ctx.state === 'running';
  }

  resume() {
    if (!this.ctx || this.ctx.state === 'running') return Promise.resolve();
    return this.ctx.resume().catch(() => {});
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
  }

  startCrackle() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 5;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let pop = 0;
    for (let i = 0; i < len; i++) {
      if (Math.random() < 1 / 5200) pop = 0.25 + Math.random() * 0.75;
      d[i] = (Math.random() * 2 - 1) * 0.035 + (Math.random() * 2 - 1) * pop;
      pop *= 0.82;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;
    const g = ctx.createGain();
    g.gain.value = 0.1;
    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(this.comp);
    src.start();
    this.crackle = g;
  }

  // ---- transport ---------------------------------------------------------

  startSong(track, mode = 'flow', level = 3, from = 0) {
    this.stopSong();
    const ctx = this.ctx;
    const bus = ctx.createGain();
    bus.gain.value = track.trim ?? TRIM[track.kit] ?? 1;
    bus.connect(this.tone);
    const duck = ctx.createGain(); // keys + bass dip under every kick
    duck.connect(bus);
    const fever = ctx.createGain(); // the extra layer that only plays during disco fever
    fever.gain.value = 0;
    fever.connect(bus);

    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = track.beat * 0.75;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2200;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(bus);

    this.track = track;
    this.bus = bus;
    this.duck = duck;
    this.fever = fever;
    this.delayIn = delay;
    this.events = buildSongEvents(track, mode, level);
    this.ei = 0;
    while (this.ei < this.events.length && this.events[this.ei].t < from) this.ei++;
    this.t0 = ctx.currentTime + 0.12 - from;
    this.lat = this.measureLatency();
    this.playing = true;
    this.crackle.gain.setTargetAtTime(track.crackle, ctx.currentTime, 0.2);
    this.setFever(false);
    this.pump();
  }

  /** Disco fever: the master low-pass opens all the way, the band gets a touch louder and the extra layer fades in. */
  setFever(on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone.frequency.setTargetAtTime(on ? 16000 : this.track?.tone ?? 4600, t, on ? 0.1 : 0.25);
    if (this.fever) this.fever.gain.setTargetAtTime(on ? 1 : 0, t, 0.06);
    if (this.bus) this.bus.gain.setTargetAtTime((this.track.trim ?? TRIM[this.track.kit] ?? 1) * (on ? FEVER_LIFT : 1), t, 0.1);
  }

  stopSong() {
    if (!this.bus) return;
    const bus = this.bus;
    const t = this.ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(bus.gain.value, t);
    bus.gain.linearRampToValueAtTime(0, t + 0.25);
    setTimeout(() => bus.disconnect(), 700);
    this.bus = null;
    this.playing = false;
  }

  /** Move the music so that it lines up with a game clock that kept running without it. */
  reanchor(songT) {
    this.t0 = this.ctx.currentTime - songT - this.lat - this.offset;
    while (this.ei < this.events.length && this.events[this.ei].t < songT) this.ei++;
  }

  measureLatency() {
    const c = this.ctx;
    return Math.min(0.5, (c.baseLatency || 0) + (c.outputLatency || 0));
  }

  /** Where the song is *as the player hears it*, in seconds. */
  songTime() {
    return this.ctx.currentTime - this.t0 - this.lat - this.offset;
  }

  pump() {
    if (!this.playing || !this.running) return;
    const pos = this.ctx.currentTime - this.t0;
    // output latency is only reported once sound is flowing; settle it during the intro
    if (pos < 3) this.lat = Math.max(this.lat, this.measureLatency());
    while (this.ei < this.events.length && this.events[this.ei].t < pos + LOOKAHEAD) {
      const e = this.events[this.ei++];
      this.play(e, Math.max(this.ctx.currentTime, this.t0 + e.t));
    }
  }

  play(e, t) {
    const dest = e.fever ? this.fever : null;
    const kit = this.track.kit;
    switch (e.k) {
      case 'v': {
        const p = this.patch(e.patch);
        const notes = e.notes ?? [e.m];
        notes.forEach((m, i) => this.voice(p, t + (e.strum ? i * 0.011 : 0), m, e.dur, e.vel ?? 1, dest, i));
        if (e.call) this.mew(t);
        return;
      }
      case 'kick': return this.kick(t, e.v, kit, dest);
      case 'snare': return this.snare(t, e.v, kit, dest);
      case 'hat': return this.hat(t, e.v, e.open, kit, dest);
      case 'clap': return this.clap(t, dest);
      case 'cow': return this.cow(t, dest);
      case 'tom': return this.tom(t, e.f, dest);
      case 'tick': return this.tick(t, e.hi);
      // two raw building blocks for a track's own percussion: filtered noise, and a pitched slide
      case 'noise': return this.burst(t, e.type ?? 'bandpass', e.f ?? 2000, e.q ?? 1, e.v ?? 0.2, e.len ?? 0.05, dest ?? this.bus);
      case 'slide': return this.slide(t, e.wave ?? 'sine', e.f0, e.f1 ?? e.f0, e.sweep ?? 0.1, e.len ?? 0.2, e.v ?? 0.3, dest ?? this.bus);
    }
  }

  /** A patch by name: the track's own patches first, then the shared table. */
  patch(name) {
    return this.track?.patches?.[name] ?? PATCH[name] ?? PATCH.bell;
  }

  // ---- the synth voice -----------------------------------------------------

  /** A soft-clipping curve for a patch's `drive`, made once per amount. */
  driveCurve(amount) {
    this.curves ??= new Map();
    let curve = this.curves.get(amount);
    if (!curve) {
      const k = 1 + amount * 12;
      curve = new Float32Array(1025);
      for (let i = 0; i < 1025; i++) curve[i] = Math.tanh(k * (i / 512 - 1)) / Math.tanh(k);
      this.curves.set(amount, curve);
    }
    return curve;
  }

  voice(p, t, m, dur, vel = 1, dest = null, i = 0) {
    const c = this.ctx;
    const f0 = mtof(m);
    const [a, d, s, r] = p.env;
    const peak = p.gain * vel;
    const hold = Math.max(0.0001, peak * s);
    const end = Math.max(t + a + d, t + dur);
    const g = c.createGain();
    g.gain.value = 0.0001; // start silent: a node's default gain of 1 can leak one full-level sample
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(hold, t + a + d);
    g.gain.setValueAtTime(hold, end);
    g.gain.exponentialRampToValueAtTime(0.0001, end + r);

    let into = g;
    if (p.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = p.lp[2];
      f.frequency.setValueAtTime(p.lp[0], t);
      f.frequency.exponentialRampToValueAtTime(p.lp[1], t + Math.max(0.05, Math.min(dur, 1.2)));
      f.connect(g);
      into = f;
    }
    if (p.hp) {
      const h = c.createBiquadFilter();
      h.type = 'highpass';
      h.frequency.value = p.hp[0];
      h.Q.value = p.hp[1] ?? 0.7;
      h.connect(into);
      into = h;
    }
    if (p.drive) {
      const ws = c.createWaveShaper();
      ws.curve = this.driveCurve(p.drive);
      ws.connect(into);
      into = ws;
    }
    const stop = end + r + 0.05;
    let vib = null;
    if (p.vib) {
      const lfo = c.createOscillator();
      lfo.frequency.value = p.vib[0];
      vib = c.createGain();
      vib.gain.setValueAtTime(0, t);
      vib.gain.linearRampToValueAtTime(p.vib[1], t + 0.25); // vibrato eases in on longer notes
      lfo.connect(vib);
      lfo.start(t);
      lfo.stop(stop);
    }
    let fm = null;
    if (p.fm) {
      const mod = c.createOscillator();
      mod.frequency.value = f0 * p.fm[0];
      fm = c.createGain();
      fm.gain.setValueAtTime(f0 * p.fm[1], t);
      fm.gain.exponentialRampToValueAtTime(1, t + p.fm[2]);
      mod.connect(fm);
      mod.start(t);
      mod.stop(stop);
    }
    const n = p.n ?? 1;
    for (let k = 0; k < n; k++) {
      const o = c.createOscillator();
      if (p.duty) o.setPeriodicWave(this.pulse(p.duty));
      else o.type = p.wave;
      o.frequency.value = f0;
      const cents = n > 1 ? (k / (n - 1) - 0.5) * 2 * p.det : i % 2 ? 4 : -4;
      o.detune.value = cents;
      if (p.bend) {
        o.detune.setValueAtTime(cents + p.bend[0], t);
        o.detune.linearRampToValueAtTime(cents, t + p.bend[1]);
      }
      if (p.wob) this.wobAmt.connect(o.detune);
      if (vib) vib.connect(o.detune);
      if (fm) fm.connect(o.frequency);
      o.connect(into);
      o.start(t);
      o.stop(stop);
    }
    for (const [ratio, level, wave] of p.parts ?? []) {
      const o = c.createOscillator();
      o.type = wave ?? 'sine';
      o.frequency.value = f0 * ratio;
      if (vib) vib.connect(o.detune);
      const pg = c.createGain();
      pg.gain.value = level;
      o.connect(pg);
      pg.connect(into);
      o.start(t);
      o.stop(stop);
    }
    const out = dest ?? (p.bus === 'duck' ? this.duck : this.bus) ?? this.sfx;
    if (p.trem) {
      const tr = c.createGain();
      tr.gain.value = 1 - p.trem[1] / 2;
      const lfo = c.createOscillator();
      lfo.frequency.value = p.trem[0];
      const depth = c.createGain();
      depth.gain.value = p.trem[1] / 2;
      lfo.connect(depth);
      depth.connect(tr.gain);
      lfo.start(t);
      lfo.stop(stop);
      g.connect(tr);
      tr.connect(out);
    } else {
      g.connect(out);
    }
    if (p.chiff) this.burst(t, 'bandpass', p.chiff[1], 1.2, p.chiff[0] * vel, p.chiff[2], out);
    if (p.echo && this.delayIn && this.bus) {
      const send = c.createGain();
      send.gain.value = p.echo;
      g.connect(send);
      send.connect(this.delayIn);
    }
  }

  /** A band-limited pulse wave with the given duty cycle (0.125 / 0.25 are the classic sound-chip leads). */
  pulse(duty) {
    this.waves ??= {};
    if (!this.waves[duty]) {
      const n = 96;
      const re = new Float32Array(n);
      const im = new Float32Array(n);
      for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      this.waves[duty] = this.ctx.createPeriodicWave(re, im);
    }
    return this.waves[duty];
  }

  // ---- drums -----------------------------------------------------------------

  noise(t, dur) {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    n.loop = true; // a long sweep starting late in the buffer would otherwise run out of noise
    n.start(t, Math.random() * 0.6);
    n.stop(t + dur);
    return n;
  }

  /** A burst of filtered noise. `gate` holds it flat and then cuts it dead (the 80s snare). */
  burst(t, type, freq, q, peak, dur, dest, gate = false) {
    const c = this.ctx;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.value = 0.0001; // start silent: a node's default gain of 1 can leak one full-level sample
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
    if (gate) {
      // the crack, then a dense "room" that holds and is cut off dead
      g.gain.exponentialRampToValueAtTime(peak * 0.5, t + 0.035);
      g.gain.linearRampToValueAtTime(peak * 0.38, t + dur * 0.88);
    }
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    this.noise(t, dur + 0.03).connect(f);
    f.connect(g);
    g.connect(dest);
  }

  /** A pitched thump or blip that slides from f0 to f1. */
  slide(t, wave, f0, f1, sweep, dur, peak, dest) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + sweep);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  kick(t, v = 1, kit = 'lofi', dest = null) {
    const [f0, f1, sweep, dur, level, wave] = this.track?.kitDef?.kick ?? KICK[kit] ?? KICK.lofi;
    this.slide(t, wave, f0, f1, sweep, dur, level * v, dest ?? this.bus);
    if (dest) return; // fever-layer kicks don't pump the band
    const d = this.duck.gain;
    d.setTargetAtTime(0.55, t, 0.008);
    d.setTargetAtTime(1, t + 0.07, 0.09);
  }

  snare(t, v = 1, kit = 'lofi', dest = null) {
    const [[type, freq, q, level, dur, gate], tone] = this.track?.kitDef?.snare ?? SNARE[kit] ?? SNARE.lofi;
    this.burst(t, type, freq, q, level * v, dur, dest ?? this.bus, gate);
    if (tone) this.slide(t, 'triangle', tone[0], tone[1], 0.07, 0.09, tone[2] * v, dest ?? this.bus);
  }

  hat(t, v = 1, open = false, kit = 'lofi', dest = null) {
    const [freq, level, closed, opened] = this.track?.kitDef?.hat ?? HAT[kit] ?? HAT.lofi;
    this.burst(t, 'highpass', freq, 0.5, level * v, open ? opened : closed, dest ?? this.bus);
  }

  clap(t, dest = null) {
    for (let i = 0; i < 3; i++) this.burst(t + i * 0.011, 'bandpass', 1300, 1, 0.45, i === 2 ? 0.12 : 0.02, dest ?? this.bus);
  }

  cow(t, dest = null) {
    this.slide(t, 'square', 800, 790, 0.05, 0.09, 0.055, dest ?? this.bus);
    this.slide(t, 'square', 540, 535, 0.05, 0.09, 0.055, dest ?? this.bus);
  }

  tom(t, f, dest = null) {
    this.slide(t, 'sine', f, f * 0.6, 0.18, 0.26, 0.4, dest ?? this.bus);
  }

  tick(t, hi) {
    this.slide(t, 'triangle', hi ? 1320 : 880, hi ? 1300 : 870, 0.05, 0.08, 0.22, this.sfx);
  }

  /** The cat's little "mew" on top of each note it calls in echo mode. */
  mew(t) {
    // this.call: the sidekick's own voice (gear/pets.js), { wave, f0, f1, sweep, len, v }
    const k = this.call ?? {};
    this.slide(t, k.wave ?? 'sine', k.f0 ?? 640, k.f1 ?? 1080, k.sweep ?? 0.06, k.len ?? 0.11, Math.min(k.v ?? 0.07, 0.12), this.sfx);
  }

  // ---- game sounds -------------------------------------------------------

  blip(wave, f0, f1, dur, peak) {
    if (this.running) this.slide(this.ctx.currentTime, wave, f0, f1, dur, dur + 0.02, peak, this.sfx);
  }

  chime(notes, gap, peak, delay = 0) {
    if (!this.running) return;
    const t = this.ctx.currentTime + delay;
    notes.forEach((m, i) => this.voice(PATCH.bell, t + i * gap, m, 0.2, peak / PATCH.bell.gain, this.sfx));
  }

  sweep(f0, f1, dur, peak) {
    if (!this.running) return;
    const c = this.ctx;
    const t = c.currentTime;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.value = 0.0001; // start silent: a node's default gain of 1 can leak one full-level sample
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    this.noise(t, dur + 0.1).connect(f);
    f.connect(g);
    g.connect(this.sfx);
  }

  /** q: 'perfect' | 'great' | 'ok' | 'empty' */
  sfxTap(q) {
    this.blip('sine', 190, 78, 0.07, q === 'empty' ? 0.1 : 0.26); // the bounce
    if (q === 'perfect') this.chime([91, 96], 0.045, 0.05);
    else if (q === 'great') this.chime([88], 0, 0.04);
  }

  /** A hit landing in brawl mode. */
  sfxPunch(q) {
    if (!this.running) return;
    const t = this.ctx.currentTime;
    this.slide(t, 'sine', 230, 60, 0.08, 0.14, 0.42, this.sfx);
    this.burst(t, 'lowpass', 2400, 0.7, 0.3, 0.07, this.sfx);
    if (q === 'perfect') this.chime([91, 98], 0.04, 0.045);
  }

  sfxWhoosh() {
    this.sweep(600, 2600, 0.12, 0.08);
  }

  sfxMiss() {
    this.blip('triangle', 196, 139, 0.16, 0.1);
  }

  sfxSwish() {
    this.sweep(3200, 900, 0.2, 0.11);
  }

  sfxClank() {
    this.blip('square', 640, 600, 0.06, 0.035);
    this.blip('square', 951, 930, 0.05, 0.025);
  }

  sfxCombo() {
    this.chime([84, 88, 91, 96], 0.06, 0.06);
  }

  /** A dribble: the ball slapping the court. */
  sfxDribble() {
    if (!this.running) return;
    this.blip('sine', 170, 58, 0.09, 0.3);
    this.burst(this.ctx.currentTime, 'bandpass', 900, 0.8, 0.09, 0.045, this.sfx);
  }

  /** The melody note you just played back in echo mode, in the track's own lead sound. */
  sfxNote(m) {
    if (!this.running) return;
    this.voice(this.patch(this.track?.lead ?? 'bell'), this.ctx.currentTime, m, 0.25, 1, this.bus ?? this.sfx);
  }

  sfxFeverOn() {
    this.sweep(400, 7000, 0.38, 0.16);
    this.chime([84, 88, 91, 96, 100], 0.05, 0.07, 0.12);
  }

  sfxFeverOff() {
    this.blip('sawtooth', 320, 52, 0.34, 0.09); // the record winding down
    this.sweep(2400, 300, 0.22, 0.07);
  }

  sfxSlam() {
    this.blip('sine', 130, 36, 0.4, 0.5);
    this.sweep(1800, 240, 0.16, 0.2);
    this.chime([72, 79, 84], 0, 0.07);
  }

  sfxResult(letter) {
    const up = letter === 'S' || letter === 'A' || letter === 'B';
    this.chime(up ? [72, 76, 79, 84, 88] : [76, 72, 69, 67], 0.13, 0.09, 0.15);
  }

  /** Brawl: a strike landing, with a flavour for each move ('punch' | 'cross' | 'kick' | 'upper' | 'rise' | 'pass' | 'spin'). */
  sfxSmack(move, q) {
    if (!this.running) return;
    const t = this.ctx.currentTime;
    const big = move === 'rise';
    this.slide(t, 'sine', big ? 260 : move === 'kick' ? 200 : 235, big ? 40 : 58, big ? 0.13 : 0.08, big ? 0.22 : 0.14, big ? 0.5 : 0.42, this.sfx);
    this.burst(t, 'lowpass', move === 'kick' ? 1500 : 2600, 0.7, big ? 0.38 : 0.3, 0.07, this.sfx);
    if (move === 'upper' || move === 'rise') this.slide(t + 0.02, 'square', 280, big ? 1500 : 1100, 0.12, 0.14, 0.035, this.sfx); // launched
    else if (move === 'pass') this.slide(t, 'triangle', 430, 150, 0.09, 0.12, 0.14, this.sfx); // the ball's bwong
    else if (move === 'spin') this.sweep(900, 3400, 0.1, 0.07);
    else if (move === 'cross') this.burst(t + 0.012, 'bandpass', 1800, 1.2, 0.12, 0.04, this.sfx);
    if (q === 'perfect') this.chime(big ? [91, 96, 103] : [91, 98], 0.04, 0.045);
  }

  /** Brawl: a knocked-out brick vanishing into the night sky. */
  sfxTwinkle() {
    this.chime([103, 108], 0.06, 0.028);
  }
}
