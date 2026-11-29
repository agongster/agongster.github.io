// beach.js — 'sunset beach': a court drawn in the sand at a tropical sundown. A huge low sun sinking
// into the sea, palms and a beach hut backlit against it, a volleyball net further down the beach.
// Everything faces the sun, so shapes are dark silhouettes with warm light on their edges.

const SEA = 160; // the sea's horizon

const P = {
  plum: '#2c1838',
  plumLit: '#c4505a',
  hut: '#5c2c4a',
  hutDark: '#40203e',
  thatch: '#7c3c48',
  thatchLit: '#f0905a',
  lamp: '#ffc96a',
  seaHi: '#f2a070',
  sea1: '#b85068',
  sea2: '#8c3a6a',
  sea3: '#6a306a',
  glitter: '#ffe08a',
  glitter2: '#ffad60',
  foam: '#ffe6cc',
  wet: '#b8646c',
  wetHi: '#d8806e',
  streak: '#d24e66',
  island: '#7a3466',
  sandShade: '#b06c6a',
};

function fade(t, y0, rows, a, b) {
  t.rect(0, y0, 480, rows, a);
  for (let j = 0; j < rows; j++) t.dither(0, y0 + j, 480, 1, b, (j + 1) / (rows + 1));
}

/**
 * A palm frond: a thick spine that arcs out and droops, tapering to a point, with a saw-tooth of
 * leaflets along its underside. `k` scales it for palms further away.
 */
function frond(t, bx, by, dx, dy, len, droop, k = 1) {
  const n = Math.round(len * k);
  const m = Math.hypot(dx, dy);
  const ux = dx / m;
  const uy = dy / m;
  const dir = ux >= 0 ? 1 : -1;
  let lx = bx;
  let ly = by;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const px = Math.round(bx + ux * i);
    const py = Math.round(by + uy * i + droop * k * s * s);
    const th = Math.max(1, Math.round((4 - s * 3.3) * k + 0.4));
    t.rect(px, py - (th >> 1), 1, th, P.plum);
    if (i > 2 && i % 2 === 0) { // a leaflet: hangs down and outward from the spine
      const l = Math.max(2, Math.round((2 + 6 * Math.sin(Math.PI * Math.min(1, s * 1.1))) * k));
      t.line(px, py, px + dir * Math.round(l * 0.45), py + l, P.plum);
      t.line(px - dir, py, px + dir * Math.round(l * 0.45) - dir, py + l, P.plum);
    }
    if (i > 0 && Math.abs(py - ly) > 1) t.line(lx, ly, px, py, P.plum); // keep steep fronds unbroken
    lx = px;
    ly = py;
  }
}

function palm(t, base, crown, lean, k = 1) {
  const [bx, by] = base;
  const [cx, cy] = crown;
  // the trunk: a gentle curve, thick at the foot, ringed, with the sun catching its right edge
  const n = by - cy;
  for (let j = 0; j <= n; j++) {
    const s = j / n;
    const x = Math.round(bx + (cx - bx) * s + lean * Math.sin(Math.PI * s));
    const w = Math.max(2, Math.round((7 - s * 3) * k));
    const y = by - j;
    t.rect(x - (w >> 1), y, w, 1, j % 5 === 0 ? '#3e2246' : P.plum);
    t.rect(x - (w >> 1) + w - 1, y, 1, 1, j % 5 === 0 ? P.plum : P.plumLit);
  }
  // fronds all round the crown: [direction x, direction y, length, droop]
  for (const [dx, dy, len, droop] of [
    [-1, -0.15, 31, 24], [-1, -0.55, 27, 20], [-1, -1.2, 21, 16], [-0.2, -1, 14, 10], [0.5, -1, 17, 12],
    [1, -0.9, 24, 18], [1, -0.35, 29, 22], [1, 0.05, 30, 26], [0.6, 0.6, 20, 8], [-0.7, 0.6, 19, 8],
  ]) frond(t, cx, cy, dx, dy, len, droop, k);
  t.ell(cx, cy + 1, 4 * k, 3 * k, P.plum);
  if (k > 0.8) for (const [dx, dy] of [[-2, 4], [2, 4], [0, 6]]) t.ell(cx + dx, cy + dy, 1.8, 1.8, '#4a2a48'); // coconuts
}

function hut(t, x, y) {
  // stilts and deck
  t.rect(x + 4, y + 30, 2, 12, P.hutDark);
  t.rect(x + 36, y + 30, 2, 12, P.hutDark);
  t.rect(x, y + 28, 44, 2, P.hutDark);
  t.rect(x + 42, y + 28, 2, 2, P.thatchLit);
  // plank walls, lit along the sun-facing edge
  t.rect(x + 3, y + 12, 37, 16, P.hut);
  for (let px = x + 6; px < x + 40; px += 4) t.rect(px, y + 12, 1, 16, P.hutDark);
  t.rect(x + 39, y + 12, 1, 16, P.thatchLit);
  // a warm window and a dark doorway
  t.rect(x + 8, y + 15, 10, 7, P.hutDark);
  t.rect(x + 9, y + 16, 8, 5, P.lamp);
  t.rect(x + 13, y + 16, 1, 5, P.hutDark);
  t.rect(x + 25, y + 15, 8, 13, '#2a1430');
  // thatched roof with a ragged fringe
  for (let j = 0; j < 14; j++) {
    const half = 6 + Math.round(j * 1.25);
    t.rect(x + 21 - half, y - 2 + j, half * 2 + 1, 1, P.thatch);
    t.rect(x + 21 + half - 1, y - 2 + j, 2, 1, P.thatchLit);
    if (j % 3 === 1) t.rect(x + 21 - half + 2, y - 2 + j, half * 2 - 3, 1, '#6a3242');
  }
  for (let px = x + 4; px < x + 40; px += 2) t.rect(px, y + 12, 1, 1 + ((px * 3) % 3), P.thatch);
  t.rect(x + 21, y - 4, 1, 2, P.thatch);
  // a surfboard leaning on the wall
  const widths = [1, 3, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 3, 2];
  widths.forEach((w, j) => {
    const bx = x + 49 - Math.round(j * 0.25) - (w >> 1);
    t.rect(bx, y + 15 + j, w, 1, '#3f9e98');
    if (w > 2) t.rect(bx + w - 1, y + 15 + j, 1, 1, '#9ff0de');
    if (w > 3) t.rect(bx + (w >> 1), y + 15 + j, 1, 1, '#fff0d8');
  });
}

export default {
  id: 'beach',
  name: 'sunset beach',
  sky: ['#3a2468', '#7d3577', '#d4545e', '#f68c4c', '#ffc46a'],
  sun: '#ffe08a',
  glow: '#ffb35c',
  sunAt: [300, SEA],
  sunR: 50,
  skyline: false,
  rail: null,
  lights: false,
  stars: -0.3, // only the brightest show this early
  court: ['#e39e78', '#c98070', '#9a5c6a'],
  line: '#ffe0c0',
  floor: 'plain',
  cloud: null, // the drifting clouds would pass in front of the palms; these are painted behind them
  drift: { kind: 'snow', colors: ['#ffe6b0', '#ffc890'] }, // warm motes of spray and sand catching the light
  back(x, t) {
    // high clouds, dark on top and lit from underneath by the sun
    for (const [x0, y, w] of [[252, 70, 120], [290, 78, 70], [112, 92, 64], [372, 98, 40]]) {
      t.rect(x0, y, w, 2, '#8a3a72');
      t.rect(x0 + 6, y - 1, w - 22, 1, '#8a3a72');
      t.rect(x0 + 4, y + 2, w - 8, 1, '#ff9a7a');
    }
    // long thin clouds across the sun
    for (const [x0, y, w] of [[226, 128, 150], [262, 136, 92], [300, 146, 112], [186, 119, 70]]) {
      t.rect(x0, y, w, 1, P.streak);
      t.rect(x0 + 8, y + 1, w - 20, 1, P.streak);
      t.rect(x0 + 10, y - 1, w - 40, 1, '#ff9a6a');
    }
    // gulls
    for (const [gx, gy] of [[350, 108], [362, 116], [176, 128]]) {
      t.rect(gx - 2, gy, 2, 1, P.plum);
      t.rect(gx + 1, gy, 2, 1, P.plum);
      t.rect(gx - 3, gy - 1, 1, 1, P.plum);
      t.rect(gx + 3, gy - 1, 1, 1, P.plum);
      t.rect(gx, gy + 1, 1, 1, P.plum);
    }

    // a low island far out, with two little palms
    t.ell(378, SEA, 30, 5, P.island);
    t.rect(348, SEA - 1, 60, 1, P.island);
    for (const [px, h] of [[370, 13], [384, 10]]) {
      t.rect(px, SEA - 4 - h, 1, h, P.island);
      t.line(px - 5, SEA - 2 - h, px, SEA - 4 - h, P.island);
      t.line(px + 5, SEA - 1 - h, px, SEA - 4 - h, P.island);
      t.line(px - 4, SEA - 5 - h, px, SEA - 4 - h, P.island);
      t.line(px + 4, SEA - 6 - h, px, SEA - 4 - h, P.island);
    }

    // the sea, then the sun's path laid across it
    t.rect(0, SEA, 480, 2, P.seaHi);
    fade(t, SEA + 2, 3, P.seaHi, P.sea1);
    t.rect(0, SEA + 5, 480, 3, P.sea1);
    fade(t, SEA + 8, 3, P.sea1, P.sea2);
    t.rect(0, SEA + 11, 480, 3, P.sea2);
    fade(t, SEA + 14, 3, P.sea2, P.sea3);
    t.rect(0, SEA + 17, 480, 3, P.sea3);
    const r = t.rng(31);
    for (let y = SEA + 1; y < SEA + 19; y++) {
      const half = 26 + (y - SEA) * 2.2;
      for (let k = 0; k < 4; k++) {
        const len = 2 + Math.floor(r() * (10 - (y - SEA) * 0.3));
        const gx = Math.round(300 + (r() * 2 - 1) * half * (k < 2 ? 0.5 : 1));
        t.rect(gx, y, len, 1, k === 0 || y < SEA + 5 ? P.glitter : P.glitter2);
      }
      y += r() < 0.5 ? 1 : 0;
    }
    // the surf rolling in, and wet sand that still holds the sky
    for (let px = 0; px < 480; px++) {
      const wy = SEA + 20 + Math.round(Math.sin(px / 11) * 1.2 + Math.sin(px / 4.3) * 0.6);
      t.rect(px, wy, 1, 187 - wy, P.wet);
      t.rect(px, wy, 1, 1, P.foam);
      if (Math.sin(px / 7) > 0.2) t.rect(px, wy - 4, 1, 1, '#f6c0a0');
    }
    t.dither(0, 183, 480, 4, P.wetHi, 0.5);
    for (let y = SEA + 23; y < 187; y += 2) t.rect(282 + ((y * 7) % 9), y, 14 + ((y * 5) % 7), 1, P.glitter2);

    // the volleyball net down the beach
    t.rect(330, 165, 1, 18, P.plum);
    t.rect(372, 167, 1, 16, P.plum);
    t.rect(330, 165, 43, 1, P.plum);
    t.dither(331, 166, 41, 5, P.plum, 0.4);
    t.rect(331, 171, 41, 1, P.plum);

    palm(t, [180, 186], [186, 124], 3, 0.62);
    hut(t, 114, 146);
    palm(t, [10, 196], [38, 70], 10);
  },
  front(x, t) {
    // the hut's long shadow, stretching toward you and away from the sun
    for (let j = 0; j < 14; j++) {
      t.dither(Math.round(116 - j * 2.2), 187 + j, 40 - j, 1, P.sandShade, 0.42 - j * 0.02);
    }
    // a court scratched into the sand with a stick: faint grooves, a little broken
    x.fillStyle = 'rgba(96,36,64,.2)';
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 188; y < 270; y++) {
      for (let px = 0; px < 480; px++) {
        const ring = (cx, cy, rx, ry) => {
          const o = ((px + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
          const i = ((px + 0.5 - cx) / (rx - 1.2)) ** 2 + ((y + 0.5 - cy) / (ry - 0.8)) ** 2;
          return o <= 1 && i > 1;
        };
        const lane = (y === 232 || y === 252) && px >= 305;
        if ((ring(425, 243, 215, 48) || ring(305, 243, 39, 10) || lane) && B[(y & 3) * 4 + (px & 3)] < 13) x.fillRect(px, y, 1, 1);
      }
    }
    // ripples the wind left, lit on one side
    const r = t.rng(17);
    x.fillStyle = 'rgba(255,214,170,.16)';
    for (let i = 0; i < 16; i++) {
      const y0 = 226 + Math.floor(r() * 40);
      const x0 = Math.floor(r() * 420);
      const len = 14 + Math.floor(r() * 22);
      for (let k = 0; k < len; k++) x.fillRect(x0 + k, y0 + Math.round(Math.sin((x0 + k) / 5) * 1), 1, 1);
    }
    for (const [fx, fy] of [[176, 236], [183, 242], [178, 249], [186, 256], [180, 263]]) { // someone walked down to the water
      t.rect(fx, fy, 2, 1, P.sandShade);
    }
  },
};
