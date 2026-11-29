// audio.js — a tiny lofi band made of Web Audio nodes. No samples, no files:
// dusty keys, a round bass, a swung boom-bap kit, a bell lead and vinyl crackle.

import { BEAT, mtof, buildSongEvents } from './song.js';

const LOOKAHEAD = 0.35; // seconds of music scheduled ahead of the clock

export class LofiAudio {
  constructor() {
    this.ctx = null;
    this.offset = 0; // player-set audio offset, seconds
    this.playing = false;
    this.t0 = 0;
    this.lat = 0;
    this.events = [];
    this.ei = 0;
    this.bus = null;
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
    comp.knee.value = 14;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    const out = ctx.createGain();
    out.gain.value = 0.9;
    comp.connect(out);
    out.connect(ctx.destination);
    this.comp = comp;

    // everything musical goes through one warm low-pass: the "lofi" in lofi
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

    // slow pitch drift shared by every pitched voice, like a tired tape deck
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
    g.gain.value = 0.16;
    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(this.comp);
    src.start();
  }

  // ---- transport ---------------------------------------------------------

  startSong(from = 0, mode = 'flow', level = 3) {
    this.stopSong();
    const ctx = this.ctx;
    const bus = ctx.createGain();
    bus.connect(this.tone);
    const duck = ctx.createGain(); // keys + bass dip under every kick
    duck.connect(bus);
    const disco = ctx.createGain(); // the extra band that only plays during disco fever
    disco.gain.value = 0;
    disco.connect(bus);

    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = BEAT * 0.75;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1800;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(bus);

    this.bus = bus;
    this.duck = duck;
    this.disco = disco;
    this.delayIn = delay;
    this.events = buildSongEvents(mode, level);
    this.ei = 0;
    while (this.ei < this.events.length && this.events[this.ei].t < from) this.ei++;
    this.t0 = ctx.currentTime + 0.12 - from;
    this.lat = this.measureLatency();
    this.playing = true;
    this.setFever(false);
    this.pump();
  }

  /** Disco fever: the dusty low-pass opens up and the extra band fades in. */
  setFever(on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.tone.frequency.setTargetAtTime(on ? 12000 : 4600, t, on ? 0.1 : 0.25);
    if (this.disco) this.disco.gain.setTargetAtTime(on ? 1 : 0, t, 0.06);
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
    switch (e.k) {
      case 'kick': return this.kick(t, e.vel, e.disco);
      case 'snare': return this.snare(t, e.vel);
      case 'hat': return this.hat(t, e.vel);
      case 'tick': return this.tick(t, e.hi);
      case 'keys': return this.keys(t, e.notes, e.dur, e.vel);
      case 'bass': return this.bass(t, e.m, e.dur, e.disco);
      case 'call': return this.call(t, e.m);
      case 'ohat': return this.ohat(t);
      case 'strings': return this.strings(t, e.notes, e.dur);
      case 'lead': return this.bell(t, e.m, e.dur, 0.19, this.bus, true);
    }
  }

  // ---- instruments -------------------------------------------------------

  noise(t, dur) {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    n.start(t, Math.random() * 0.6);
    n.stop(t + dur);
    return n;
  }

  kick(t, vel = 1, disco = false) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(135, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.72 * vel, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g);
    g.connect(disco ? this.disco : this.bus);
    o.start(t);
    o.stop(t + 0.35);
    if (disco) return;
    const d = this.duck.gain;
    d.setTargetAtTime(0.55, t, 0.008);
    d.setTargetAtTime(1, t + 0.07, 0.09);
  }

  snare(t, vel = 1) {
    const c = this.ctx;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1700;
    f.Q.value = 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.38 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    this.noise(t, 0.2).connect(f);
    f.connect(g);
    g.connect(this.bus);

    const o = c.createOscillator();
    const og = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.07);
    og.gain.setValueAtTime(0.22 * vel, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(og);
    og.connect(this.bus);
    o.start(t);
    o.stop(t + 0.1);
  }

  hat(t, vel = 1) {
    const c = this.ctx;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 5200;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2 * vel, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    this.noise(t, 0.07).connect(f);
    f.connect(g);
    g.connect(this.bus);
  }

  tick(t, hi) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.value = hi ? 1320 : 880;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.1);
  }

  keys(t, notes, dur, vel = 1) {
    const c = this.ctx;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = 0.6;
    f.frequency.setValueAtTime(1500, t);
    f.frequency.exponentialRampToValueAtTime(700, t + dur);
    const g = c.createGain();
    const peak = 0.085 * vel;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(peak * 0.45, t + Math.min(0.5, dur * 0.6));
    g.gain.setValueAtTime(peak * 0.45, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
    notes.forEach((m, i) => {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = mtof(m);
      o.detune.value = i % 2 ? 4 : -4;
      this.wobAmt.connect(o.detune);
      o.connect(f);
      o.start(t + i * 0.011); // a lazy little strum
      o.stop(t + dur + 0.4);
    });
    f.connect(g);
    g.connect(this.duck);
  }

  bass(t, m, dur, disco = false) {
    const c = this.ctx;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.18, t + Math.min(0.25, dur * 0.5));
    g.gain.setValueAtTime(0.18, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    for (const [type, level] of [['sine', 1], ['triangle', 0.55]]) {
      const o = c.createOscillator();
      const og = c.createGain();
      o.type = type;
      o.frequency.value = mtof(m);
      og.gain.value = level;
      o.connect(og);
      og.connect(f);
      o.start(t);
      o.stop(t + dur + 0.15);
    }
    f.connect(g);
    g.connect(disco ? this.disco : this.duck);
  }

  /** Open hi-hat, the off-beat "tsss" of the disco layer. */
  ohat(t) {
    const c = this.ctx;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6500;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.14, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    this.noise(t, 0.22).connect(f);
    f.connect(g);
    g.connect(this.disco);
  }

  /** A bar of soft saw strings for the disco layer. */
  strings(t, notes, dur) {
    const c = this.ctx;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2600;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.03, t + 0.22);
    g.gain.setValueAtTime(0.03, t + dur - 0.1);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.25);
    notes.forEach((m, i) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mtof(m);
      o.detune.value = i % 2 ? 7 : -7;
      this.wobAmt.connect(o.detune);
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.3);
    });
    f.connect(g);
    g.connect(this.disco);
  }

  /** One note of the cat's call in echo mode: a bell with a little "mew" on top. */
  call(t, m) {
    this.bell(t, m, 0.3, 0.2, this.bus, true);
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(640, t);
    o.frequency.exponentialRampToValueAtTime(1080, t + 0.06);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.13);
  }

  /** FM bell / kalimba. `echo` sends it into the tape delay. */
  bell(t, m, dur, peak, dest, echo = false) {
    const c = this.ctx;
    const f0 = mtof(m);
    const car = c.createOscillator();
    const mod = c.createOscillator();
    const mg = c.createGain();
    car.frequency.value = f0;
    mod.frequency.value = f0 * 3;
    mg.gain.setValueAtTime(f0 * 1.2, t);
    mg.gain.exponentialRampToValueAtTime(1, t + 0.18);
    mod.connect(mg);
    mg.connect(car.frequency);
    this.wobAmt.connect(car.detune);

    const tail = Math.max(dur, 0.35) + 0.5;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + tail);
    car.connect(g);
    g.connect(dest);
    if (echo && this.delayIn) {
      const send = c.createGain();
      send.gain.value = 0.3;
      g.connect(send);
      send.connect(this.delayIn);
    }
    car.start(t);
    mod.start(t);
    car.stop(t + tail + 0.05);
    mod.stop(t + tail + 0.05);
  }

  // ---- game sounds -------------------------------------------------------

  blip(type, f0, f1, dur, peak) {
    if (!this.running) return;
    const c = this.ctx;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** q: 'perfect' | 'great' | 'ok' | 'empty' */
  sfxTap(q) {
    if (!this.running) return;
    const t = this.ctx.currentTime;
    this.blip('sine', 190, 78, 0.07, q === 'empty' ? 0.1 : 0.26); // the bounce
    if (q === 'perfect') {
      this.bell(t, 91, 0.1, 0.05, this.sfx);
      this.bell(t + 0.045, 96, 0.1, 0.04, this.sfx);
    } else if (q === 'great') {
      this.bell(t, 88, 0.1, 0.04, this.sfx);
    }
  }

  sfxMiss() {
    this.blip('triangle', 196, 139, 0.16, 0.1);
  }

  sfxSwish() {
    if (!this.running) return;
    const c = this.ctx;
    const t = c.currentTime;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(3200, t);
    f.frequency.exponentialRampToValueAtTime(900, t + 0.2);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    this.noise(t, 0.26).connect(f);
    f.connect(g);
    g.connect(this.sfx);
  }

  sfxClank() {
    this.blip('square', 640, 600, 0.06, 0.035);
    this.blip('square', 951, 930, 0.05, 0.025);
  }

  sfxCombo() {
    if (!this.running) return;
    const t = this.ctx.currentTime;
    [84, 88, 91, 96].forEach((m, i) => this.bell(t + i * 0.06, m, 0.2, 0.06, this.sfx));
  }

  sfxResult(letter) {
    if (!this.running) return;
    const t = this.ctx.currentTime + 0.15;
    const up = letter === 'S' || letter === 'A' || letter === 'B';
    const line = up ? [72, 76, 79, 84, 88] : [76, 72, 69, 67];
    line.forEach((m, i) => this.bell(t + i * 0.13, m, 0.5, 0.09, this.sfx));
  }

  /** A dribble: the ball slapping the court. */
  sfxDribble() {
    if (!this.running) return;
    this.blip('sine', 170, 58, 0.09, 0.3);
    const c = this.ctx;
    const t = c.currentTime;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    this.noise(t, 0.06).connect(f);
    f.connect(g);
    g.connect(this.sfx);
  }

  /** The melody note you just dribbled in echo mode. */
  sfxNote(m) {
    if (!this.running) return;
    this.bell(this.ctx.currentTime, m, 0.3, 0.17, this.bus ?? this.sfx, Boolean(this.bus));
  }

  sweep(f0, f1, dur, peak) {
    const c = this.ctx;
    const t = c.currentTime;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    this.noise(t, dur + 0.1).connect(f);
    f.connect(g);
    g.connect(this.sfx);
  }

  sfxFeverOn() {
    if (!this.running) return;
    this.sweep(400, 7000, 0.38, 0.16);
    const t = this.ctx.currentTime + 0.12;
    [84, 88, 91, 96, 100].forEach((m, i) => this.bell(t + i * 0.05, m, 0.25, 0.07, this.sfx));
  }

  sfxFeverOff() {
    if (!this.running) return;
    this.blip('sawtooth', 320, 52, 0.34, 0.09); // the record winding down
    this.sweep(2400, 300, 0.22, 0.07);
  }

  sfxSlam() {
    if (!this.running) return;
    this.blip('sine', 130, 36, 0.4, 0.5);
    this.sweep(1800, 240, 0.16, 0.2);
    const t = this.ctx.currentTime;
    [72, 79, 84].forEach((m) => this.bell(t, m, 0.5, 0.07, this.sfx));
  }
}
