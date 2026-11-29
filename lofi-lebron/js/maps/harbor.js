// harbor.js — 'harbor at blue hour': a court on the quay just after sundown. Calm water out to the
// horizon, hills with a few village lights, a small lighthouse on the point, boats on their moorings
// and the promenade lamps coming on. Soft blues with coral where the sun went down.

const SEA = 151; // where the sea meets the sky (the court's own horizon is lower, at 187)

const P = {
  ink: '#1c1f45',
  hillFar: '#6c6aa0',
  hillNear: '#4f5186',
  hillShade: '#43457a',
  warm: '#ffd08a',
  warmHi: '#fff0c8',
  glow: '#f6b9a2',
  seaHi: '#c896a8',
  sea1: '#7a78ab',
  sea2: '#5a5f93',
  sea3: '#41487a',
  glint: '#f3b6a2',
  white: '#ece6f0',
  whiteShade: '#a9a5c9',
  coral: '#e2776f',
  coralShade: '#a95a6e',
  stone: '#a99fbe',
  stoneDark: '#5d5b8c',
  rail: '#2b2d5c',
};

/** Rolling hills: a sum of soft bumps, filled column by column down to `base`. */
function hills(t, bumps, base, color, x0 = 0, x1 = 480) {
  const top = [];
  for (let px = x0; px < x1; px++) {
    let h = 0;
    for (const [c, a, w] of bumps) h += a * Math.exp(-(((px - c) / w) ** 2));
    const y = Math.round(base - h);
    top[px] = y;
    if (y < base) t.rect(px, y, 1, base - y, color);
  }
  return top;
}

/** A band of rows fading from colour a into b with an ordered dither. */
function fade(t, y0, rows, a, b) {
  t.rect(0, y0, 480, rows, a);
  for (let j = 0; j < rows; j++) t.dither(0, y0 + j, 480, 1, b, (j + 1) / (rows + 1));
}

/** A soft round glow: rings of ordered dither, denser toward the middle. */
function halo(t, cx, cy, rx, ry, color, d0, d1) {
  const steps = Math.max(2, Math.round(rx / 2));
  for (let s = 0; s < steps; s++) {
    const u = 1 - s / steps;
    const ex = rx * u;
    const ey = ry * u;
    const dens = d0 + (d1 - d0) * (s / (steps - 1));
    for (let y = Math.ceil(-ey); y <= Math.floor(ey); y++) {
      const half = Math.floor(ex * Math.sqrt(Math.max(0, 1 - (y / ey) ** 2)));
      if (half > 0) t.dither(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1, color, dens);
    }
  }
}

function crescent(t, cx, cy, r, color) {
  for (let y = -r; y < r; y++) {
    for (let x = -r; x < r; x++) {
      const a = (x + 0.5) ** 2 + (y + 0.5) ** 2 <= r * r;
      const b = (x + 0.5 - r * 0.55) ** 2 + (y + 0.5 + r * 0.3) ** 2 <= r * r;
      if (a && !b) t.rect(cx + x, cy + y, 1, 1, color);
    }
  }
}

function lighthouse(t, cx, baseY) {
  // the rocky point it stands on
  t.ell(cx + 2, baseY + 2, 16, 4, P.hillShade);
  t.ell(cx - 3, baseY + 1, 8, 3, P.hillNear);
  const top = baseY - 30;
  for (let y = top; y < baseY; y++) {
    const half = 2 + Math.floor(((y - top) / (baseY - top)) * 2.99); // 5 px wide at the top, 9 at the foot
    const band = Math.floor((y - top) / 6) % 2 === 1;
    t.rect(cx - half, y, half * 2 + 1, 1, band ? P.coral : P.white);
    t.rect(cx + 1, y, half, 1, band ? P.coralShade : P.whiteShade); // the sea side is in shade
  }
  t.rect(cx - 1, top + 8, 1, 2, P.ink); // a small window
  // gallery, lantern room and cap
  t.rect(cx - 4, top - 1, 9, 1, P.ink);
  t.rect(cx - 3, top - 2, 7, 1, P.coralShade);
  t.rect(cx - 2, top - 7, 5, 5, P.ink);
  t.rect(cx - 1, top - 6, 3, 3, P.warmHi);
  t.rect(cx - 3, top - 8, 7, 1, P.coralShade);
  t.rect(cx - 2, top - 9, 5, 1, P.coral);
  t.rect(cx, top - 11, 1, 2, P.ink);
  // its glow and a soft beam out over the water
  for (let i = 5; i < 64; i++) {
    const half = Math.floor(i * 0.09);
    t.dither(cx + i, top - 5 - half, 1, half * 2 + 1, P.warm, 0.42 - i * 0.0055);
  }
  halo(t, cx, top - 5, 8, 7, P.warm, 0.08, 0.45);
  t.rect(cx - 1, top - 6, 3, 3, P.warmHi);
  return top;
}

function boat(t, x, wl, len, mast, o = {}) {
  const mx = x + o.m;
  // the boat doubled in the water below it: a dark hull, a broken mast
  t.rect(x + 2, wl + 1, len - 4, 1, P.sea3);
  t.rect(x + 4, wl + 2, len - 8, 1, P.sea3);
  t.rect(x + 3, wl + 3, len - 7, 1, P.sea2);
  for (let y = wl + 5, k = 0; y < Math.min(186, wl + 5 + Math.round(mast * 0.5)); y += 3, k++) t.rect(mx + (k % 2), y, 1, 2, P.whiteShade);
  // hull: pale topsides with a stripe, dark below the waterline, the bow lifting on the right
  t.rect(x, wl - 4, len, 1, P.white);
  t.rect(x + len - 2, wl - 5, 3, 1, P.white);
  t.rect(x + 1, wl - 3, len - 1, 1, P.white);
  t.rect(x + 1, wl - 2, len - 3, 1, o.stripe ?? P.coral);
  t.rect(x + 2, wl - 1, len - 5, 1, P.whiteShade);
  t.rect(x + 3, wl, len - 7, 1, P.ink);
  if (o.cabin) {
    t.rect(mx - 4, wl - 7, 10, 3, P.white);
    t.rect(mx - 4, wl - 5, 10, 1, P.whiteShade);
    t.rect(mx + 2, wl - 6, 2, 1, P.warm); // someone's still aboard
  }
  // mast, the boom with its sail furled along it, and the stays
  t.line(mx, wl - 4 - mast, x + len, wl - 5, P.stoneDark);
  t.line(mx, wl - 4 - mast, x, wl - 4, P.stoneDark);
  t.rect(mx, wl - 4 - mast, 1, mast, P.ink);
  const bl = Math.round(len * 0.55);
  t.rect(mx - bl + 2, wl - 10, bl, 1, P.ink);
  t.rect(mx - bl + 3, wl - 12, bl - 2, 2, P.white);
  t.rect(mx - bl + 3, wl - 11, bl - 2, 1, P.whiteShade);
}

function lamp(t, x, top) {
  // a promenade lamp: a lantern on a slim post
  halo(t, x + 1, top + 3, 11, 11, P.warm, 0.06, 0.4);
  t.rect(x, top + 8, 2, 187 - top - 8, P.rail);
  t.rect(x - 1, top + 14, 4, 1, P.rail);
  t.rect(x - 1, 181, 4, 5, P.rail);
  t.rect(x - 2, top + 7, 6, 1, P.rail);
  t.rect(x - 2, top, 6, 7, P.rail);
  t.rect(x - 1, top + 1, 4, 5, P.warm);
  t.rect(x - 1, top + 1, 2, 2, P.warmHi);
  t.rect(x - 3, top - 1, 8, 1, P.rail);
  t.rect(x - 1, top - 2, 4, 1, P.rail);
  t.rect(x, top - 3, 2, 1, P.rail);
}

export default {
  id: 'harbor',
  name: 'harbor at blue hour',
  sky: ['#1b2352', '#2f3f7c', '#6c74ab', '#d99a9c', '#f6bfa0'],
  sun: null,
  skyline: false,
  rail: null,
  court: ['#8a8fb9', '#6d7099', '#4f5179'],
  line: '#f0c2b2',
  floor: 'court',
  cloud: '#f2b2ac',
  drift: { kind: 'petal', colors: ['#f6a99c', '#ffe0cf'] }, // blossom on the sea breeze
  back(x, t) {
    const r = t.rng(7);
    // the last of the sunset, low over the water where the sun went down
    halo(t, 300, SEA, 120, 30, P.glow, 0.08, 0.55);
    crescent(t, 318, 44, 6, '#fff4dc');

    // far hills on both sides, a nearer ridge in front of them
    const left = hills(t, [[20, 30, 40], [80, 18, 30], [140, 6, 24]], SEA, P.hillFar, 0, 200);
    hills(t, [[-10, 20, 36], [50, 9, 26], [100, 5, 18]], SEA, P.hillNear, 0, 150);
    const right = hills(t, [[470, 30, 44], [400, 15, 30], [330, 5, 26]], SEA, P.hillFar, 280, 480);
    hills(t, [[480, 14, 40], [420, 6, 22]], SEA, P.hillNear, 340, 480);
    // the village on the right hill, lights coming on one by one
    const village = [];
    for (let i = 0; i < 14; i++) {
      const vx = 352 + Math.floor(r() * 126);
      const vy = right[vx] + 3 + Math.floor(r() * Math.max(1, SEA - right[vx] - 5));
      const warm = r() < 0.75;
      if (vy < SEA - 1) {
        t.rect(vx, vy, 1 + (r() < 0.3 ? 1 : 0), 1, warm ? P.warm : P.white);
        if (warm && vy > SEA - 12) village.push(vx);
      }
    }

    // the sea, lighter where it meets the sky
    t.rect(0, SEA, 480, 2, P.seaHi);
    fade(t, SEA + 2, 4, P.seaHi, P.sea1);
    t.rect(0, SEA + 6, 480, 6, P.sea1);
    fade(t, SEA + 12, 4, P.sea1, P.sea2);
    t.rect(0, SEA + 16, 480, 6, P.sea2);
    fade(t, SEA + 22, 5, P.sea2, P.sea3);
    t.rect(0, SEA + 27, 480, 187 - SEA - 27, P.sea3);
    // the hills mirrored in the still water, cut by a few ripples
    for (let px = 0; px < 480; px++) {
      const top = px < 200 ? left[px] : right[px] ?? SEA;
      const len = Math.round((SEA - top) * 0.45);
      if (len > 0) t.rect(px, SEA, 1, len, P.sea2);
    }
    for (let y = SEA + 2; y < SEA + 16; y += 3) { // broken ripples across the reflections
      for (let px = (y * 7) % 13; px < 480; px += 10 + ((px + y) % 9)) t.rect(px, y, 5 + ((px * 3) % 6), 1, P.sea1);
    }
    // glints of the sunset sky on the water, thickest under the glow
    for (let i = 0; i < 60; i++) {
      const gy = SEA + 1 + Math.floor((r() ** 1.5) * 30);
      const gx = Math.round(300 + (r() - 0.5) * (130 + (gy - SEA) * 7));
      const len = 2 + Math.floor(r() * (7 - (gy - SEA) / 6));
      t.rect(gx, gy, len, 1, r() < 0.25 ? P.warmHi : P.glint);
    }
    // a few village lights doubled in the water
    for (const vx of village) {
      for (let y = SEA + 2, k = 0; y < SEA + 13; y += 3, k++) t.rect(vx + (k % 2), y, 2 - (k % 2), 1, P.warm);
    }

    lighthouse(t, 130, SEA - 2);
    for (let y = SEA + 3; y < SEA + 26; y += 3) t.rect(129 + ((y >> 1) % 3), y, 2, 1, P.warm); // its light on the water

    // boats on their moorings: one far out, two near the quay
    boat(t, 236, SEA + 6, 11, 13, { m: 5, stripe: P.sea2 });
    boat(t, 168, SEA + 22, 26, 40, { m: 11, cabin: true });
    boat(t, 316, SEA + 20, 22, 34, { m: 9, stripe: P.sea2 });

    // the promenade: a railing on the sea wall, lamps on it
    t.rect(0, 184, 480, 3, P.stoneDark);
    t.rect(0, 183, 480, 1, P.stone);
    t.rect(0, 172, 480, 1, P.rail);
    t.rect(0, 177, 480, 1, P.rail);
    for (let px = 6; px < 480; px += 26) t.rect(px, 172, 2, 11, P.rail);
    lamp(t, 152, 126);
    lamp(t, 366, 128);
  },
};
