// tokyo — 'neon crossing' (glossy city pop): a rooftop court in a dense entertainment district at night.
// Buildings crowded with glowing vertical signs and billboards (abstract glyph marks only, nothing
// readable), a distant lattice tower, hot pink / cyan / amber on deep navy. The loudest signs sit in
// two clusters between the score corners, the combo and the hoop; the hoop side stays dark and calm.

const HUE = { // [bright, mid, dark]
  pink: ['#ffa6d6', '#ff3f9a', '#5a1640'],
  cyan: ['#b6fff8', '#2ee0dc', '#103e52'],
  amber: ['#ffe6a8', '#ffa52e', '#5a3416'],
  violet: ['#dcc8ff', '#9a6bff', '#2a1a5e'],
};
const P = {
  far: '#161b4a', farWin: '#232b64', tall: '#11153f', tallWin: '#1d2358', mid: '#0e1238', midEdge: '#1b2054', midWin: '#2a3170',
  near: '#090b26', nearEdge: '#141842', frame: '#06061a', signDark: '#0a0a24',
  warm: '#ffcf8a', tower: '#8c3c44', towerHi: '#c45a46', red: '#ff4a5a',
};

/** A made-up glyph in a 5x5 cell: two or three strokes, so it reads as lettering without being any. */
function glyph(t, r, gx, gy, c) {
  const strokes = [
    () => t.rect(gx, gy, 5, 1, c), () => t.rect(gx, gy + 2, 5, 1, c), () => t.rect(gx, gy + 4, 5, 1, c),
    () => t.rect(gx, gy, 1, 5, c), () => t.rect(gx + 2, gy, 1, 5, c), () => t.rect(gx + 4, gy, 1, 5, c),
    () => { t.rect(gx + 1, gy + 1, 3, 1, c); t.rect(gx + 1, gy + 3, 3, 1, c); t.rect(gx + 1, gy + 1, 1, 3, c); t.rect(gx + 3, gy + 1, 1, 3, c); },
    () => { t.rect(gx, gy + 1, 2, 1, c); t.rect(gx + 3, gy + 3, 2, 1, c); },
    () => t.line(gx, gy + 4, gx + 4, gy, c),
  ];
  const n = 2 + Math.floor(r() * 2);
  const used = new Set();
  for (let i = 0; i < n; i++) {
    let k = Math.floor(r() * strokes.length);
    while (used.has(k)) k = (k + 1) % strokes.length;
    used.add(k);
    strokes[k]();
  }
}

/** A dithered spill of a sign's colour onto the wall round it. */
function halo(t, sx, sy, w, h, c, m = 2, d = 0.4) {
  t.dither(sx - m, sy - m, w + 2 * m, m, c, d);
  t.dither(sx - m, sy + h, w + 2 * m, m, c, d);
  t.dither(sx - m, sy, m, h, c, d);
  t.dither(sx + w, sy, m, h, c, d);
}

/** A vertical sign. 'box': a lit panel with dark marks. 'tube': a dark panel outlined in neon with lit marks. */
function vsign(t, r, sx, sy, w, h, hue, style) {
  const [hi, mid, dk] = HUE[hue];
  const gx = sx + Math.floor((w - 5) / 2);
  t.rect(sx - 3, sy + 3, 3, 1, P.frame); // the brackets it hangs from
  t.rect(sx - 3, sy + h - 4, 3, 1, P.frame);
  if (style === 'box') {
    halo(t, sx, sy, w, h, dk, 2, 0.5);
    t.rect(sx, sy, w, h, P.frame);
    t.rect(sx + 1, sy + 1, w - 2, h - 2, mid);
    t.rect(sx + 1, sy + 1, w - 2, 1, hi);
    for (let gy = sy + 3; gy + 5 < sy + h - 1; gy += 7) glyph(t, r, gx, gy, dk);
  } else {
    halo(t, sx, sy, w, h, dk, 3, 0.55);
    t.rect(sx, sy, w, h, mid);
    t.rect(sx + 1, sy + 1, w - 2, h - 2, P.signDark);
    for (let gy = sy + 3; gy + 5 < sy + h - 1; gy += 7) glyph(t, r, gx, gy, hi);
  }
}

/** A horizontal board: a row of marks. */
function hsign(t, r, sx, sy, w, hue, style) {
  const [hi, mid, dk] = HUE[hue];
  const h = 9;
  halo(t, sx, sy, w, h, dk, 2, 0.5);
  t.rect(sx, sy, w, h, style === 'box' ? P.frame : mid);
  t.rect(sx + 1, sy + 1, w - 2, h - 2, style === 'box' ? mid : P.signDark);
  for (let gx = sx + 2; gx + 5 < sx + w - 1; gx += 7) glyph(t, r, gx, sy + 2, style === 'box' ? dk : hi);
}

function block(t, bx, top, w, body, edge, win, r, lit = 0) {
  t.rect(bx, top, w, 187 - top, body);
  t.rect(bx, top, 1, 187 - top, edge); // the signs across the street light the left-hand edges
  if (!win) return;
  for (let wy = top + 3; wy < 180; wy += 4) {
    for (let wx = bx + 2; wx < bx + w - 2; wx += 3) {
      const v = r();
      if (v < lit) t.rect(wx, wy, 2, 1, P.warm);
      else if (v < 0.55) t.rect(wx, wy, 2, 1, win);
    }
  }
}

function tower(t, cx) {
  // antenna and its warning lights
  t.rect(cx, 44, 1, 22, P.tower);
  t.rect(cx, 44, 1, 2, P.red);
  t.rect(cx, 55, 1, 1, '#ffe6d0');
  // the top deck
  t.rect(cx - 3, 66, 7, 4, P.tower);
  t.rect(cx - 2, 67, 5, 1, HUE.amber[1]);
  // legs splaying out to the ground, braced with crosses
  const L = (y) => cx - 3 - Math.round((y - 70) * 0.13);
  const R = (y) => cx + 3 + Math.round((y - 70) * 0.13);
  for (let y = 70; y < 172; y++) {
    t.rect(L(y), y, 1, 1, P.towerHi);
    t.rect(R(y), y, 1, 1, P.tower);
  }
  for (let y = 74; y < 166; y += 9) {
    t.line(L(y), y, R(y + 9), y + 9, P.tower);
    t.line(R(y), y, L(y + 9), y + 9, P.tower);
    t.rect(L(y), y, R(y) - L(y) + 1, 1, P.tower);
  }
  // the big deck, windows lit
  t.rect(L(100) - 2, 98, R(100) - L(100) + 5, 6, P.tower);
  t.rect(L(100) - 1, 100, R(100) - L(100) + 3, 2, HUE.amber[1]);
  t.rect(L(100) - 1, 100, 2, 2, HUE.amber[0]);
}

export default {
  id: 'tokyo',
  name: 'neon crossing',
  sky: ['#05071c', '#090d2a', '#10143a', '#1b1a4a', '#2e1c58'],
  sun: null,
  skyline: false,
  rail: '#06071a',
  court: ['#1d1f4e', '#16183f', '#0f1031'],
  line: '#3a96b4',
  floor: 'court',
  cloud: null,
  stars: -0.25, // the city drowns most of them
  lights: false,
  drift: { kind: 'none' },

  back(x, t) {
    const r = t.rng(808);

    // a glow of neon haze sitting low over the district
    for (let y = 120; y < 187; y++) t.dither(0, y, t.W, 1, '#3a1d5e', (y - 120) / 160);

    // ---- the far district and the tower rising out of it
    for (const [bx, top, w] of [[-4, 118, 30], [24, 104, 22], [44, 126, 26], [68, 110, 20], [86, 98, 18], [102, 120, 26], [126, 108, 22],
      [146, 128, 24], [168, 100, 20], [186, 116, 26], [210, 104, 22], [230, 124, 26], [254, 112, 20], [272, 96, 18], [288, 120, 26],
      [312, 106, 22], [332, 128, 18], [348, 118, 24], [370, 102, 20], [388, 122, 28], [414, 110, 22], [434, 126, 24], [456, 112, 28]]) {
      block(t, bx, top, w, P.far, P.far, P.farWin, r, 0);
    }
    // the tall ones behind the street: dark, a few windows on
    for (const [bx, top, w] of [[52, 40, 24], [170, 46, 26], [222, 60, 18], [310, 34, 24], [400, 52, 30], [134, 54, 20]]) {
      t.rect(bx, top, w, 187 - top, P.tall);
      t.rect(bx, top, 1, 187 - top, P.midEdge);
      for (let wy = top + 4; wy < 180; wy += 5) for (let wx = bx + 3; wx < bx + w - 2; wx += 4) if (r() < 0.3) t.rect(wx, wy, 2, 2, P.tallWin);
    }
    t.rect(320, 28, 1, 6, P.tall);
    t.rect(320, 28, 1, 1, P.red);
    t.rect(64, 34, 1, 6, P.tall);
    t.rect(64, 34, 1, 1, P.red);
    tower(t, 356);

    // ---- the street: mid buildings, then the signs hung on them
    for (const [bx, top, w, lit] of [[38, 88, 28, 0.05], [94, 62, 30, 0.04], [124, 76, 32, 0.05], [156, 112, 22, 0.08], [178, 120, 30, 0.08],
      [208, 108, 26, 0.06], [246, 96, 28, 0.05], [274, 70, 36, 0.04], [310, 98, 26, 0.06], [336, 140, 22, 0.1], [372, 132, 26, 0.04],
      [398, 146, 22, 0.03]]) {
      block(t, bx, top, w, P.mid, P.midEdge, P.midWin, r, lit);
    }
    // neon trim along a few rooflines
    t.rect(94, 62, 30, 1, HUE.pink[1]);
    t.rect(274, 70, 36, 1, HUE.cyan[1]);
    t.rect(178, 120, 30, 1, HUE.amber[1]);
    t.rect(38, 88, 28, 1, HUE.violet[1]);
    // rooftop clutter: water tanks, a mast, units
    t.rect(100, 56, 10, 6, P.mid);
    t.rect(102, 53, 6, 3, P.mid);
    t.rect(284, 62, 1, 8, P.mid);
    t.rect(284, 62, 1, 1, P.red);
    t.rect(290, 66, 12, 4, P.mid);
    t.rect(130, 72, 8, 4, P.mid);

    // a rooftop billboard: abstract shapes only
    const bb = (bx, by) => {
      t.rect(bx + 6, by + 24, 2, 4, P.frame); // its legs
      t.rect(bx + 34, by + 24, 2, 4, P.frame);
      t.rect(bx, by, 42, 25, P.frame);
      t.rect(bx + 1, by + 1, 40, 23, '#1a2a6a');
      t.rect(bx + 1, by + 9, 40, 3, HUE.cyan[2]);
      t.rect(bx + 1, by + 15, 40, 3, HUE.cyan[2]);
      t.ell(bx + 12, by + 12, 7, 7, HUE.pink[1]);
      t.ell(bx + 10, by + 10, 3, 3, HUE.pink[0]);
      for (const [ox, bh] of [[24, 8], [28, 13], [32, 6], [36, 16]]) t.rect(bx + ox, by + 22 - bh, 3, bh, HUE.amber[1]);
      t.rect(bx + 1, by + 1, 40, 1, '#3a4a9a');
    };
    bb(250, 98);

    // the two lively clusters
    vsign(t, r, 98, 68, 9, 62, 'pink', 'box');
    vsign(t, r, 112, 86, 7, 44, 'cyan', 'tube');
    vsign(t, r, 136, 82, 9, 58, 'amber', 'box');
    vsign(t, r, 148, 100, 7, 37, 'violet', 'tube');
    hsign(t, r, 124, 144, 30, 'cyan', 'tube');
    vsign(t, r, 40, 94, 8, 44, 'cyan', 'box');
    vsign(t, r, 297, 72, 9, 51, 'cyan', 'tube');
    vsign(t, r, 315, 100, 9, 58, 'pink', 'box');
    vsign(t, r, 302, 134, 7, 30, 'amber', 'box');
    hsign(t, r, 248, 138, 37, 'pink', 'tube');
    // quieter ones under the combo and towards the hoop
    vsign(t, r, 186, 124, 7, 37, 'amber', 'tube');
    hsign(t, r, 206, 114, 23, 'violet', 'box');
    vsign(t, r, 342, 146, 7, 23, 'violet', 'tube');

    // ---- the near rooftops at either edge: tall, dark, almost unlit
    block(t, -2, 58, 36, P.near, P.nearEdge, null, r);
    t.rect(4, 52, 14, 6, P.near);
    for (let wy = 64; wy < 170; wy += 6) t.rect(28, wy, 2, 3, wy % 18 === 4 ? HUE.pink[2] : P.nearEdge);
    hsign(t, r, 2, 150, 30, 'amber', 'box');
    block(t, 428, 120, 54, P.near, P.nearEdge, null, r);
    for (let wy = 126; wy < 170; wy += 7) for (let wx = 434; wx < 476; wx += 6) if (r() < 0.25) t.rect(wx, wy, 3, 2, '#1c2050');
  },

  front(x, t) {
    // a drinks machine by the railing, humming away
    const vx = 168;
    const vy = 160;
    t.dither(vx - 5, 187, 26, 3, HUE.cyan[2], 0.5); // its glow on the wet court
    t.rect(vx - 1, vy - 1, 18, 30, P.frame);
    t.rect(vx, vy, 16, 28, '#565c9a');
    t.rect(vx + 13, vy, 3, 28, '#3c4180');
    t.rect(vx, vy, 16, 1, '#8a90cc');
    t.rect(vx + 2, vy + 2, 10, 13, '#7ce4ea');
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        t.rect(vx + 3 + col * 2 + (col > 1 ? 1 : 0), vy + 4 + row * 4, 1, 2, [HUE.pink[1], HUE.amber[1], '#ffffff', HUE.violet[1]][(row + col) % 4]);
      }
      t.rect(vx + 2, vy + 6 + row * 4, 10, 1, '#4ab4c4');
    }
    t.rect(vx + 13, vy + 4, 2, 6, '#2a2e60'); // coin slot and buttons
    t.rect(vx + 13, vy + 5, 1, 1, HUE.amber[1]);
    t.rect(vx + 2, vy + 19, 10, 4, '#14163a'); // where the can drops out
    t.rect(vx + 2, vy + 19, 10, 1, '#2a2e60');

    // the court is glossy: each lively sign leaves a faint coloured smear just below the railing
    const smears = [[99, 7, 'pink', 14], [113, 5, 'cyan', 10], [137, 7, 'amber', 12], [41, 6, 'cyan', 10], [298, 7, 'cyan', 12],
      [316, 7, 'pink', 14], [303, 5, 'amber', 8], [249, 35, 'pink', 6], [125, 28, 'cyan', 6]];
    for (const [sx, w, hue, len] of smears) {
      for (let px = sx; px < sx + w; px += 2) {
        for (let y = 188; y < 188 + len; y++) if ((y + px) % 3 !== 0 && y - 188 < len * (0.5 + 0.5 * (((px * 37) % 7) / 7))) t.rect(px, y, 1, 1, HUE[hue][2]);
      }
    }
  },
};
