// storm — 'rooftop in the rain' (liquid drum & bass): a city rooftop at night in a downpour.
// Heavy layered clouds lit from below by the city, one fork of lightning far off, a blue-green
// skyline with only a few warm windows still on, and puddles on the roof that catch it all.

const P = {
  cloudHi: '#33504f', // undersides lit by the city
  cloud0: '#0c161a', cloud1: '#132026', cloud2: '#1a2b31', cloud3: '#23383d',
  flash: '#4d7473', flashHi: '#86b2ae', bolt: '#effffa',
  curtain: '#2a4245',
  far: '#1d3237', farEdge: '#284247', farWin: '#22393e',
  near: '#0f1c21', nearEdge: '#182b30', nearWin: '#15262b',
  warm: '#f0b45c', warmHi: '#ffd88e', cool: '#8cc8c0', red: '#c4505a',
  puddle: '#2a3f43', puddleRim: '#3b5658', ripple: '#52777a', glint: '#6e6048', glintCool: '#4f7878',
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// windows that stay lit tonight: [x, y, w, colour] — the same list paints their reflections
const LIT = [];

/** A bank of cloud lumps. Each lump is painted lit, then again a little higher in the body colour,
 *  which leaves a lit rim along the bottom: the light comes from the city below. */
function bank(t, r, y, n, rx, ry, body, lit, rise = 2, top = null) {
  const lumps = [];
  for (let i = 0; i < n; i++) {
    lumps.push([(i / (n - 1)) * 520 - 20 + (r() - 0.5) * 30, y + (r() - 0.5) * ry * 1.6, rx * (0.6 + r() * 0.8), ry * (0.6 + r() * 0.7)]);
  }
  if (lit) for (const [cx, cy, a, b] of lumps) t.ell(cx, cy, a, b, lit);
  for (const [cx, cy, a, b] of lumps) t.ell(cx, cy - rise, a, b, body);
  if (top != null) t.rect(0, 0, t.W, top, body);
}

/** The flash lights the clouds round it: every pixel in reach steps one or two shades brighter,
 *  so the glow follows the shapes of the clouds instead of sitting on top of them. */
function flashClouds(x, cx, cy, R) {
  const step = {
    [P.cloud0]: [P.cloud1, P.cloud2], [P.cloud1]: [P.cloud2, P.cloud3], [P.cloud2]: [P.cloud3, P.cloudHi],
    [P.cloud3]: [P.cloudHi, P.flash], [P.cloudHi]: [P.flash, P.flashHi], [P.curtain]: [P.flash, P.flash],
  };
  const x0 = Math.max(0, Math.floor(cx - R * 1.8));
  const y0 = Math.max(0, Math.floor(cy - R));
  const w = Math.ceil(R * 3.6);
  const h = Math.ceil(R * 2);
  const img = x.getImageData(x0, y0, w, h);
  const d = img.data;
  const hex = (i) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  const put = (i, c) => { d[i] = parseInt(c.slice(1, 3), 16); d[i + 1] = parseInt(c.slice(3, 5), 16); d[i + 2] = parseInt(c.slice(5, 7), 16); };
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const px = x0 + i;
      const py = y0 + j;
      const k = 1 - Math.hypot((px - cx) / 1.8, py - cy) / R;
      if (k <= 0) continue;
      const b = (BAYER[(py & 3) * 4 + (px & 3)] + 0.5) / 16;
      const lvl = b < k * 1.4 - 0.55 ? 1 : b < k * 1.6 ? 0 : -1;
      if (lvl < 0) continue;
      const o = (j * w + i) * 4;
      const to = step[hex(o)] ?? [P.cloud3, P.cloudHi]; // the open sky between the clouds
      put(o, to[lvl]);
    }
  }
  x.putImageData(img, x0, y0);
}

/** A building with a grid of dark windows and a thin edge on its lit side. */
function tower(t, bx, top, w, body, edge, win, opts = {}) {
  const bottom = 187;
  t.rect(bx, top, w, bottom - top, body);
  t.rect(bx + w - 1, top, 1, bottom - top, edge); // the city glow catches the right-hand edge
  if (opts.step) { // a set-back crown
    t.rect(bx + 2, top - opts.step, w - 4, opts.step, body);
    t.rect(bx + w - 3, top - opts.step, 1, opts.step, edge);
  }
  if (opts.mast) {
    const mx = bx + Math.floor(w / 2);
    const my = top - (opts.step ?? 0) - opts.mast;
    t.rect(mx, my, 1, opts.mast, body);
    t.rect(mx, my, 1, 1, P.red);
  }
  if (win) {
    const gx = opts.gx ?? 4;
    const gy = opts.gy ?? 5;
    const ws = opts.ws ?? 2;
    for (let wy = top + 3; wy < bottom - 4; wy += gy) {
      for (let wx = bx + 2; wx < bx + w - 3; wx += gx) t.rect(wx, wy, ws, ws, win);
    }
  }
}

function litWindow(t, x, y, w = 2, h = 2, c = P.warm) {
  t.rect(x, y, w, h, c);
  LIT.push([x, y, w, c]);
}

function waterTank(t, cx, base, c, edge) {
  t.rect(cx - 6, base - 9, 12, 7, c); // the barrel
  t.rect(cx + 5, base - 9, 1, 7, edge);
  t.rect(cx - 7, base - 11, 14, 2, c); // the cone of the lid, stepped
  t.rect(cx - 4, base - 13, 8, 2, c);
  t.rect(cx - 1, base - 14, 2, 1, c);
  t.rect(cx - 5, base - 2, 1, 2, c); // legs
  t.rect(cx + 4, base - 2, 1, 2, c);
}

export default {
  id: 'storm',
  name: 'rooftop in the rain',
  sky: ['#091115', '#0f1b20', '#152429', '#1d3035', '#283f43'],
  sun: null,
  skyline: false,
  rail: '#0b161a',
  court: ['#26383c', '#1f3034', '#18262a'],
  line: '#3f5c5c',
  floor: 'court',
  cloud: null, // the storm is painted in; nothing fair-weather drifts over it
  stars: -1, // nothing shines through this
  lights: false,
  drift: { kind: 'rain', colors: ['#a6cccc', '#5f8c90'] },

  back(x, t) {
    LIT.length = 0;
    const r = t.rng(417);

    // ---- the storm: far low clouds first, then the heavy deck overhead hanging over them
    bank(t, r, 120, 16, 30, 7, P.cloud3, P.cloudHi, 2);
    bank(t, r, 98, 14, 34, 9, P.cloud2, P.cloudHi, 3);
    bank(t, r, 68, 12, 40, 11, P.cloud1, P.cloud3, 3);
    bank(t, r, 36, 10, 46, 13, P.cloud0, P.cloud1, 3, 22);

    // rain curtains hanging under the far clouds, slanted the way the drops fall
    for (const [x0, x1, y0] of [[30, 150, 116], [236, 300, 120]]) {
      for (let lx = x0; lx < x1; lx += 4 + Math.floor(r() * 3)) {
        let y = y0 + Math.floor(r() * 8);
        while (y < 170) {
          const len = 4 + Math.floor(r() * 6);
          t.line(lx - (y - y0) * 0.32, y, lx - (y + len - y0) * 0.32, y + len, P.curtain);
          y += len + 3 + Math.floor(r() * 6);
        }
      }
    }

    // ---- one fork of lightning, far behind the city, and the clouds it lights up
    flashClouds(x, 336, 112, 30);
    const bolt = [[337, 110], [334, 117], [338, 123], [333, 132], [335, 137], [329, 146], [331, 151], [328, 158]];
    for (let i = 1; i < bolt.length; i++) t.line(...bolt[i - 1], ...bolt[i], P.bolt);
    t.rect(336, 108, 2, 6, P.bolt); // thicker where it leaves the cloud
    t.rect(335, 117, 1, 3, P.bolt);
    for (const [a, b] of [[[335, 137], [341, 141]], [[341, 141], [343, 147]], [[333, 126], [328, 128]], [[328, 128], [326, 133]]]) t.line(...a, ...b, P.flashHi);

    // ---- far city, paled by the rain
    const far = [[-4, 132, 22], [20, 118, 16, 0, 0, 1], [38, 140, 26], [66, 108, 14, 6, 10, 1], [82, 128, 20], [104, 120, 18, 0, 0, 1],
      [124, 136, 24], [150, 112, 14, 5], [166, 130, 22, 0, 0, 1], [190, 122, 16], [208, 138, 28, 0, 0, 1], [238, 118, 18, 4, 8],
      [258, 134, 20, 0, 0, 1], [280, 128, 16], [298, 150, 22, 0, 0, 1], [322, 156, 22], [346, 150, 18], [366, 112, 16, 6, 12, 1],
      [384, 130, 24], [410, 142, 22, 0, 0, 1], [434, 124, 18], [454, 136, 30, 0, 0, 1]];
    for (const [bx, top, w, step, mast, win] of far) {
      tower(t, bx, top, w, P.far, P.farEdge, win ? P.farWin : null, { step, mast, gx: 3, gy: 4, ws: 1 });
    }
    for (const [wx, wy] of [[71, 120], [110, 131], [195, 133], [243, 128], [372, 124], [26, 128]]) litWindow(t, wx, wy, 1, 2, P.warm);

    // ---- near city: darker, closer, a few windows still on
    const near = [[-2, 142, 30], [30, 152, 22], [54, 136, 18], [74, 156, 26], [102, 146, 22], [126, 158, 30], [158, 140, 20, 4, 9],
      [180, 154, 24], [206, 160, 26], [234, 146, 20], [256, 156, 28], [286, 144, 22, 0, 7], [310, 156, 26], [338, 160, 22],
      [362, 144, 24], [388, 154, 22], [412, 140, 28, 4], [442, 150, 40]];
    for (const [bx, top, w, step, mast] of near) tower(t, bx, top, w, P.near, P.nearEdge, P.nearWin, { step, mast, gx: 5, gy: 6 });
    waterTank(t, 88, 156, P.near, P.nearEdge);
    waterTank(t, 322, 156, P.near, P.nearEdge);
    // the few people still up
    for (const [wx, wy, c] of [[5, 147], [9, 147], [60, 141], [107, 151, P.warmHi], [163, 163], [167, 163], [240, 157, P.cool],
      [262, 161], [292, 149, P.warmHi], [292, 155], [368, 155], [419, 151, P.cool], [448, 155], [452, 155]]) litWindow(t, wx, wy, 2, 2, c);
  },

  front(x, t) {
    // the wet roof shows the lit windows as short broken streaks just below the railing
    for (const [wx, wy, , c] of LIT) {
      if (wy < 140) continue;
      const len = 2 + ((wx * 7) % 4);
      for (let k = 0; k < len; k += 2) t.rect(wx, 189 + k, 1, 1, c === P.cool ? P.glintCool : P.glint);
    }

    // puddles: a little lighter than the roof, a lit far edge, a few rings where drops land
    const puddles = [[156, 233, 30, 3], [348, 259, 38, 4], [118, 262, 20, 2], [262, 223, 16, 2], [430, 236, 14, 2], [212, 265, 24, 2]];
    for (const [cx, cy, rx, ry] of puddles) {
      t.ell(cx, cy, rx, ry, P.puddle);
      t.rect(Math.round(cx - rx * 0.6), cy - ry, Math.round(rx * 1.2), 1, P.puddleRim);
    }
    // reflections caught in them: a warm window, and the lightning in the big one
    t.rect(150, 232, 1, 2, P.glint);
    t.rect(165, 233, 1, 2, P.glintCool);
    for (const [px, py] of [[337, 256], [336, 257], [338, 258], [337, 259], [336, 260]]) t.rect(px, py, 1, 1, P.flash);
    t.rect(357, 258, 1, 2, P.glint);
    const ring = (rx, ry) => {
      t.rect(rx - 1, ry - 1, 3, 1, P.ripple);
      t.rect(rx - 2, ry, 1, 1, P.ripple);
      t.rect(rx + 2, ry, 1, 1, P.ripple);
      t.rect(rx - 1, ry + 1, 3, 1, P.ripple);
    };
    for (const [rx, ry] of [[143, 233], [172, 234], [326, 259], [368, 260], [120, 262], [264, 223], [208, 265]]) ring(rx, ry);
  },
};
