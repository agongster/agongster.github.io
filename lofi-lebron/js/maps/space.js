// space — 'orbital court' (anthemic future bass): a court on a platform in orbit. A dense starfield,
// a far violet nebula, a big ringed planet, and the curved glowing edge of the world below along the
// horizon; a small white sun up and to the left lights everything from that side. Brushed-metal deck.

const P = {
  dim: '#3c3e6c', star: '#9aa6e6', bright: '#fff3dc', pink: '#ffb8d8',
  neb0: '#1c0f38', neb1: '#331650', neb2: '#55225f',
  band: ['#c4a6e6', '#e2a8d2', '#b496de', '#f0c2de', '#d0b0ea', '#a88cd6'],
  shade: '#6a4c9c', night: '#33255c', glint: '#fbe6f4',
  ring0: '#ecd8bc', ring1: '#bca492', ringGap: '#1a1430',
  air0: '#c8fbff', air1: '#5ad8f0', air2: '#1f6c9c', dusk: '#183e6e',
  land: '#0b1532', cloud: '#132446', city: '#ffcf7a',
  rail: '#3a4278', railHi: '#9aa4dc', post: '#22274e', glass: '#2c3c74', trim: '#6ae8ff',
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (px, py) => (BAYER[(py & 3) * 4 + (px & 3)] + 0.5) / 16;

const SUN = [140, 26];
const PLANET = { x: 318, y: 84, r: 26 };
const WORLD = { x: 170, y: 152 + 1600, R: 1600 }; // the world below: only the very top of its curve shows
const limbY = (px) => WORLD.y - Math.sqrt(WORLD.R * WORLD.R - (px - WORLD.x) ** 2);

// the score corners and the combo: only faint stars there
const quiet = (px, py) => (px < 122 && py < 62) || (px > 388 && py < 52) || (px > 156 && px < 248 && py > 36 && py < 106);

function nebula(t) {
  const blobs = [[66, 104, 64, 22], [150, 122, 54, 15], [24, 132, 40, 18], [112, 84, 36, 12], [196, 140, 40, 10]];
  for (let py = 60; py < 160; py++) {
    for (let px = 0; px < 250; px++) {
      let d = 0;
      for (const [bx, by, rx, ry] of blobs) d = Math.max(d, 1 - Math.hypot((px - bx) / rx, (py - by) / ry));
      if (d <= 0) continue;
      d += 0.12 * Math.sin(px * 0.21 + py * 0.13) * Math.sin(px * 0.07 - py * 0.29); // wisps
      const b = bay(px, py);
      if (d > 0.62 + b * 0.25) t.rect(px, py, 1, 1, P.neb2);
      else if (d > 0.3 + b * 0.25) t.rect(px, py, 1, 1, P.neb1);
      else if (d > b * 0.3) t.rect(px, py, 1, 1, P.neb0);
    }
  }
}

function ring(t, front) {
  const { x: cx, y: cy } = PLANET;
  for (let py = cy - 12; py <= cy + 12; py++) {
    if (front ? py < cy : py >= cy) continue;
    for (let px = cx - 56; px <= cx + 56; px++) {
      const e = (rx, ry) => ((px + 0.5 - cx) / rx) ** 2 + ((py + 0.5 - cy) / ry) ** 2;
      if (e(54, 11.5) > 1 || e(35, 7) <= 1) continue;
      const g = e(45, 9.4);
      if (g <= 1 && e(43.5, 9) > 1) t.rect(px, py, 1, 1, P.ringGap);
      else t.rect(px, py, 1, 1, g > 1 ? P.ring1 : P.ring0);
    }
  }
}

function planet(t) {
  const { x: cx, y: cy, r } = PLANET;
  const L = [-0.62, -0.52, 0.58]; // towards the sun
  for (let py = cy - r; py <= cy + r; py++) {
    for (let px = cx - r; px <= cx + r; px++) {
      const nx = (px + 0.5 - cx) / r;
      const ny = (py + 0.5 - cy) / r;
      const q = 1 - nx * nx - ny * ny;
      if (q < 0) continue;
      const lum = nx * L[0] + ny * L[1] + Math.sqrt(q) * L[2];
      const band = P.band[Math.floor((py - cy + r + Math.round(Math.sin(px * 0.15) * 1.2)) / 6) % P.band.length];
      const b = bay(px, py);
      let c = band;
      if (lum < -0.05) c = P.night;
      else if (lum < 0.12) c = b < 0.5 ? P.night : P.shade;
      else if (lum < 0.3) c = b < (0.3 - lum) / 0.18 ? P.shade : band;
      else if (lum > 0.9 && b < 0.5) c = P.glint;
      t.rect(px, py, 1, 1, c);
    }
  }
}

function world(t) {
  for (let px = 0; px < t.W; px++) {
    const yl = Math.round(limbY(px));
    const k = Math.max(0, 1 - Math.abs(px - SUN[0]) / 520); // the air glows most on the sun's side
    // the atmosphere: a hard bright edge and a dithered haze above it
    const haze = 3 + Math.round(5 * k);
    for (let j = 1; j <= haze; j++) if (bay(px, yl - j) < (1 - j / (haze + 1)) * 0.8) t.rect(px, yl - j, 1, 1, P.air2);
    t.rect(px, yl - 1, 1, 1, P.air1);
    t.rect(px, yl, 1, 1, P.air0);
    // the surface: a strip of twilight, then night with clouds and the lights of cities
    t.rect(px, yl + 1, 1, 2 + Math.round(2 * k), P.dusk);
    t.rect(px, yl + 3 + Math.round(2 * k), 1, 187 - yl, P.land);
  }
  for (let py = 150; py < 187; py++) {
    for (let px = 0; px < t.W; px++) {
      if (py < limbY(px) + 6) continue;
      const w = Math.sin(px * 0.045 + py * 0.5) + Math.sin(px * 0.013 - py * 0.21);
      if (w > 1.1 && bay(px, py) < 0.5) t.rect(px, py, 1, 1, P.cloud);
    }
  }
  const r = t.rng(77);
  for (let i = 0; i < 26; i++) { // little clusters of city light on the night side
    const cx = Math.floor(r() * t.W);
    const cy = Math.round(limbY(cx)) + 8 + Math.floor(r() * 20);
    if (cy > 176) continue;
    for (let j = 0; j < 3; j++) t.rect(cx + Math.floor(r() * 6), cy + Math.floor(r() * 3), 1, 1, P.city);
  }
}

export default {
  id: 'space',
  name: 'orbital court',
  sky: ['#03020a', '#060518', '#0b0822', '#110d30', '#18123c'],
  sun: '#fffaf0', glow: '#8a7ad6', sunAt: SUN, sunR: 4, stripes: false,
  skyline: false,
  rail: null,
  court: ['#3c4272', '#2e3462', '#20254a'],
  line: '#56c6e0',
  floor: 'court',
  cloud: null,
  stars: 1, // every twinkling star out, always
  lights: false,
  drift: { kind: 'none' },

  back(x, t) {
    const r = t.rng(31337);
    nebula(t);

    // the starfield
    for (let i = 0; i < 320; i++) {
      const px = Math.floor(r() * t.W);
      const py = Math.floor(r() * 186);
      const v = r();
      if (py > limbY(px) - 2) continue;
      const c = quiet(px, py) ? (v < 0.85 ? P.dim : P.star) : v < 0.55 ? P.dim : v < 0.85 ? P.star : v < 0.95 ? P.bright : P.pink;
      t.rect(px, py, 1, 1, c);
    }
    for (const [px, py] of [[146, 66], [262, 30], [52, 150], [372, 132], [232, 118], [452, 140]]) { // a few big ones
      t.rect(px - 1, py, 3, 1, P.star);
      t.rect(px, py - 1, 1, 3, P.star);
      t.rect(px, py, 1, 1, P.bright);
    }
    // the sun's glints
    t.rect(SUN[0] - 10, SUN[1], 21, 1, P.star);
    t.rect(SUN[0], SUN[1] - 10, 1, 21, P.star);
    t.rect(SUN[0] - 6, SUN[1], 13, 1, P.bright);
    t.rect(SUN[0], SUN[1] - 6, 1, 13, P.bright);

    // the ringed planet: the back of the ring, the planet, then the front of the ring across it
    ring(t, false);
    planet(t);
    ring(t, true);

    world(t);

    // the deck: brushed panels in perspective (the painted court lines go on over these)
    x.fillStyle = 'rgba(8,8,28,.32)';
    for (const dy of [4, 11, 22, 38, 60]) x.fillRect(0, 187 + dy, t.W, 1);
    for (let bx = -840; bx <= 1320; bx += 96) {
      for (let y = 188; y < t.H; y++) {
        const a = Math.round(240 + ((bx - 240) * (y - 120)) / (t.H - 120));
        const b = Math.round(240 + ((bx - 240) * (y + 1 - 120)) / (t.H - 120));
        x.fillRect(Math.min(a, b), y, Math.max(1, Math.abs(b - a)), 1);
      }
    }
    x.fillStyle = 'rgba(160,170,240,.10)';
    for (const dy of [5, 12, 23, 39, 61]) x.fillRect(0, 187 + dy, t.W, 1);

    // the platform's edge: a glass barrier on posts, and a lit trim where the deck ends
    t.rect(0, 176, t.W, 2, P.rail);
    t.rect(0, 176, t.W, 1, P.railHi);
    for (let y = 178; y < 186; y++) t.dither(0, y, t.W, 1, P.glass, 0.22);
    for (let px = 22; px < t.W; px += 58) t.rect(px, 176, 2, 10, P.post);
    t.rect(0, 186, t.W, 1, P.trim);
    for (let px = 6; px < t.W; px += 16) t.rect(px, 187, 3, 1, P.air2);
  },
};
