// street.js — 'blacktop': a city playground in late-afternoon light. A handball wall with an
// abstract graffiti piece, a chain-link fence, and across the street a row of brick tenements with
// fire escapes and a water tower. The sun is low in the west (left): the upper floors glow, the
// street below is already in the shade of the buildings behind you.

const P = {
  ink: '#2a1838',
  iron: '#33242f',
  ironLit: '#a8744e',
  glass: '#3d3448',
  glassSky: '#8fa1b3',
  glassGlint: '#f6d7a4',
  stoneLit: '#f1d3a2',
  stone: '#a88c8a',
  walk: '#9e8c88',
  curb: '#bba69c',
  wall: '#8a4c4a',
  wallMortar: '#7a4244',
  wallCap: '#b79a90',
  fence: '#a69ca4',
  fencePost: '#c2b8bc',
  yellow: '#f6cf5a',
  tealHi: '#b4f0e4',
  cream: '#fff3dc',
  lamp: '#5b6266',
  lampLit: '#8d989a',
  tower: '#6b4a3c',
  towerLit: '#a7744f',
};

// brick in the sun and in the shade, per building
const BRICK = {
  red: { lit: '#c46a4c', shade: '#7c4648', mortar: ['#b05c44', '#6e3c42'] },
  tan: { lit: '#dcac72', shade: '#98736c', mortar: ['#c79862', '#866462'] },
  brown: { lit: '#a8634a', shade: '#5e3c46', mortar: ['#975741', '#53343f'] },
};

// the shadow cast by the buildings behind you: sunlight above these lines, shade below
const SUN = [[0, 60, 106], [60, 140, 98], [140, 230, 118], [230, 330, 110], [330, 410, 122], [410, 480, 114]];

const BUILDINGS = [
  { x0: -2, x1: 112, roof: 66, brick: 'red', win: [8, 22, 36, 50, 64, 78, 92], escape: [44, 84] },
  { x0: 112, x1: 152, roof: 32, brick: 'brown', win: [118, 132, 142], tower: true },
  { x0: 152, x1: 262, roof: 96, brick: 'tan', win: [160, 178, 196, 214, 232, 248], wide: true, pigeons: true },
  { x0: 262, x1: 388, roof: 54, brick: 'brown', win: [270, 284, 298, 312, 326, 340, 354, 368], escape: [320, 364] },
  { x0: 388, x1: 482, roof: 124, brick: 'red', win: [398, 414, 436, 462] }, // kept low so the rim reads against the sky
];

function facade(t, b, lit) {
  const br = BRICK[b.brick];
  const wall = lit ? br.lit : br.shade;
  const mortar = br.mortar[lit ? 0 : 1];
  const stone = lit ? P.stoneLit : P.stone;
  t.rect(b.x0, b.roof, b.x1 - b.x0, 178 - b.roof, wall);
  // a hint of brick coursing, every few rows
  for (let y = b.roof + 9; y < 178; y += 4) {
    t.rect(b.x0, y, b.x1 - b.x0, 1, mortar);
  }
  // cornice with dentils, and the shadow it throws
  t.rect(b.x0 - 1, b.roof, b.x1 - b.x0 + 2, 3, stone);
  t.rect(b.x0 - 1, b.roof + 3, b.x1 - b.x0 + 2, 1, P.iron);
  for (let px = b.x0; px < b.x1; px += 3) t.rect(px, b.roof + 4, 2, 2, stone);
  t.rect(b.x0, b.roof + 6, b.x1 - b.x0, 2, br.shade);
  t.rect(b.x0 - 1, b.roof - 1, b.x1 - b.x0 + 2, 1, lit ? '#fff0c8' : stone);
  // windows: storeys every 19 px down to the shopfronts
  const w = b.wide ? 9 : 6;
  for (let wy = b.roof + 12; wy < 150; wy += 19) {
    for (const wx of b.win) {
      t.rect(wx - 1, wy - 2, w + 2, 2, stone); // lintel
      const home = !lit && (wx * 13 + wy * 5) % 7 === 0; // somebody's lamp already on
      t.rect(wx, wy, w, 10, lit ? P.glassSky : home ? '#f3c27a' : P.glass);
      if (home) t.rect(wx + w - 2, wy, 2, 10, '#c96f6a'); // a curtain
      t.rect(wx, wy, 1, 10, lit ? '#6f7f93' : P.ink); // the jamb's shadow, light comes from the left
      if (lit) t.rect(wx + 2, wy + 1, w - 3, 2, P.glassGlint);
      t.rect(wx, wy + 5, w, 1, lit ? stone : '#2c2438'); // sash bar
      t.rect(wx - 1, wy + 10, w + 2, 1, stone); // sill
      if ((wx * 7 + wy * 3) % 11 === 0) { // an air conditioner in the window
        t.rect(wx, wy + 6, w, 4, lit ? '#d8d0c4' : '#8c8490');
        t.rect(wx, wy + 9, w, 1, lit ? '#9c9490' : '#5c5464');
      }
    }
  }
  // ground floor: stoops and doors, a shop shutter on the tan building
  if (b.wide) {
    t.rect(b.x0 + 6, 158, b.x1 - b.x0 - 12, 20, lit ? '#b8aca8' : '#7a6e78');
    for (let y = 160; y < 178; y += 2) t.rect(b.x0 + 6, y, b.x1 - b.x0 - 12, 1, lit ? '#9a8e8c' : '#655a66');
    t.rect(b.x0 + 4, 155, b.x1 - b.x0 - 8, 3, lit ? '#3f6a5e' : '#2f4a48'); // awning
  } else {
    for (let dx = b.x0 + 14; dx < b.x1 - 12; dx += 46) {
      t.rect(dx, 160, 9, 14, P.glass);
      t.rect(dx - 1, 158, 11, 2, stone);
      for (let s = 0; s < 4; s++) t.rect(dx - 2 - s * 2, 174 + s, 13 + s * 4, 1, s % 2 ? stone : (lit ? '#c9b4a4' : '#8e7c80'));
    }
  }
}

function escape(t, x0, x1, roof, lit) {
  const iron = P.iron;
  const rail = lit ? P.ironLit : '#5c4450';
  for (let wy = roof + 12; wy < 150; wy += 19) {
    const py = wy + 12; // platform under each row of windows
    t.rect(x0, py, x1 - x0, 2, iron);
    t.rect(x0, py - 6, x1 - x0, 1, rail);
    t.rect(x0, py - 6, x1 - x0, 1, iron);
    t.rect(x0, py - 7, x1 - x0, 1, rail);
    for (let px = x0; px <= x1; px += 3) t.rect(px, py - 6, 1, 6, iron);
    if (py + 19 < 150) { // stairs down to the next platform
      t.line(x0 + 6, py + 2, x0 + 18, py + 19, iron);
      t.line(x0 + 7, py + 2, x0 + 19, py + 19, iron);
      t.line(x0 + 6, py - 4, x0 + 18, py + 13, rail);
    } else {
      t.rect(x1 - 8, py + 2, 1, 14, iron); // the drop ladder
      t.rect(x1 - 4, py + 2, 1, 14, iron);
      for (let y = py + 4; y < py + 16; y += 3) t.rect(x1 - 8, y, 5, 1, iron);
    }
  }
}

function waterTower(t, cx, base) {
  // legs and cross-bracing
  t.rect(cx - 9, base - 8, 2, 8, P.iron);
  t.rect(cx + 7, base - 8, 2, 8, P.iron);
  t.rect(cx - 1, base - 8, 2, 8, P.iron);
  t.line(cx - 8, base - 8, cx + 8, base - 1, P.iron);
  t.rect(cx - 11, base - 9, 22, 1, P.iron);
  // the wooden barrel with its hoops, lit from the left
  t.rect(cx - 10, base - 23, 20, 14, P.tower);
  t.rect(cx - 10, base - 23, 9, 14, P.towerLit);
  for (const hy of [base - 20, base - 15, base - 11]) t.rect(cx - 10, hy, 20, 1, P.iron);
  // conical roof
  for (let i = 0; i < 7; i++) {
    const half = 11 - Math.floor(i * 1.6);
    t.rect(cx - half, base - 24 - i, half * 2, 1, i % 3 === 2 ? P.iron : P.tower);
    t.rect(cx - half, base - 24 - i, half, 1, P.towerLit);
  }
  t.rect(cx, base - 32, 1, 2, P.iron);
}

/**
 * One slanted block of the graffiti piece, grown by `grow` pixels for its outlines. Fill is two-tone
 * (`top` fading into `bottom`); without colours it is a flat silhouette in `top`.
 */
function block(t, g, grow, top, bottom, hi) {
  const { x, y, w, h } = g;
  const rows = h + grow * 2;
  for (let j = 0; j < rows; j++) {
    const yy = y - grow + j;
    const off = Math.round((y + h - yy) * 0.3); // leaning forward, like fast handwriting
    const trim = j === 0 || j === rows - 1 ? 2 : j === 1 || j === rows - 2 ? 1 : 0;
    const xa = x + off - grow + trim;
    const span = w + grow * 2 - trim * 2;
    if (!bottom) { t.rect(xa, yy, span, 1, top); continue; }
    const split = y + Math.round(h * 0.55);
    t.rect(xa, yy, span, 1, yy < split ? top : bottom);
    if (yy === split) t.dither(xa, yy, span, 1, top, 0.5);
    if (hi && j === 1) t.rect(xa + 2, yy, span - 5, 1, hi);
    if (hi && j > 1 && j < h * 0.45) t.rect(xa + 1, yy, 1, 1, hi);
  }
}

const PIECE = [
  { x: 106, y: 144, w: 20, h: 28, c: ['#ef6f9a', '#f59a4e'], cut: [113, 151, 3, 12] },
  { x: 123, y: 151, w: 17, h: 21, c: ['#f6cf5a', '#f59a4e'] },
  { x: 136, y: 140, w: 19, h: 32, c: ['#5fc7b8', '#4f86c4'], cut: [143, 156, 8, 3] },
  { x: 152, y: 148, w: 21, h: 24, c: ['#ef6f9a', '#f59a4e'], cut: [160, 151, 3, 8] },
];

export default {
  id: 'street',
  name: 'blacktop',
  sky: ['#6b8cb2', '#94afc6', '#cfc6ad', '#f1cd98', '#f8c78e'],
  sun: null,
  skyline: false,
  rail: null,
  lights: false,
  stars: -1, // it is still day: no stars
  court: ['#857479', '#675a63', '#4b404e'],
  line: '#efe2c4',
  floor: 'court',
  cloud: null, // the drifting clouds would pass in front of the buildings; these are painted behind them

  drift: { kind: 'petal', colors: ['#d98a3a', '#a8582e'] }, // a few late leaves blowing through
  back(x, t) {
    // fair-weather clouds, lit from the low sun on the left
    for (const [cx, cy, s] of [[206, 24, 1], [338, 38, 0.7]]) {
      const puffs = [[-16, 2, 11, 6], [-3, -3, 13, 9], [12, 0, 11, 7], [24, 3, 8, 4]];
      for (const [dx, dy, rx, ry] of puffs) t.ell(cx + dx * s, cy + dy * s + 1, rx * s, ry * s, '#d9b8a8');
      for (const [dx, dy, rx, ry] of puffs) t.ell(cx + dx * s - 1, cy + dy * s, rx * s, ry * s, '#f4dcc0');
      for (const [dx, dy, rx, ry] of puffs) t.ell(cx + dx * s - 3, cy + dy * s - 2, rx * s * 0.6, ry * s * 0.5, '#fff1da');
      t.rect(cx - 26 * s, cy + 6 * s, 56 * s, 2, '#d9b8a8');
    }

    // a taller block further downtown, hazy in the low sun
    t.rect(434, 92, 48, 40, '#c9ad9c');
    t.rect(434, 92, 48, 1, '#e8cba8');
    t.rect(444, 84, 22, 8, '#c9ad9c');
    for (let wy = 98; wy < 128; wy += 6) for (let wx = 438; wx < 480; wx += 6) t.rect(wx, wy, 3, 3, '#b89f96');

    // the row of buildings, first all in shade, then the sunlit tops on top of it
    const draw = (lit) => {
      for (const b of BUILDINGS) {
        facade(t, b, lit);
        if (b.escape) escape(t, b.escape[0], b.escape[1], b.roof, lit);
      }
    };
    draw(false);
    x.save();
    x.beginPath();
    for (const [a, b, y] of SUN) x.rect(a, 0, b - a, y);
    x.clip();
    draw(true);
    x.restore();
    // the edge of the shadow, softened by a row of dither
    for (const [a, b, y] of SUN) t.dither(a, y, b - a, 2, '#5a3a48', 0.25);

    waterTower(t, 132, 32);
    // pigeons on the tan building's cornice
    for (const px of [170, 176, 211, 239]) {
      t.rect(px, 92, 4, 3, '#7d7a8c');
      t.rect(px - 1, 91, 2, 2, '#9b98aa');
      t.rect(px + 4, 93, 1, 1, P.iron);
    }

    // the sidewalk across the street
    t.rect(0, 178, 480, 9, P.walk);
    t.rect(0, 178, 480, 1, P.curb);
    t.rect(0, 184, 480, 1, '#8a7a78');

    // a cobra-head street lamp, just behind the wall
    t.rect(21, 68, 2, 62, P.lamp);
    t.rect(21, 68, 1, 62, P.lampLit);
    t.rect(22, 65, 2, 3, P.lamp);
    t.rect(24, 63, 6, 2, P.lamp);
    t.rect(30, 62, 13, 4, P.lamp);
    t.rect(30, 62, 13, 1, P.lampLit);
    t.rect(32, 66, 10, 1, '#e8dcc0');

    // the handball wall, with a piece painted on it
    t.rect(0, 128, 206, 59, P.wall);
    for (let y = 133, i = 0; y < 187; y += 4, i++) {
      t.rect(0, y, 206, 1, P.wallMortar);
      for (let px = (i % 2) * 5; px < 206; px += 10) t.rect(px, y - 3, 1, 3, P.wallMortar);
    }
    t.rect(0, 126, 207, 3, P.wallCap);
    t.rect(0, 129, 206, 1, '#6e3a40');
    t.rect(204, 126, 3, 61, '#6e3a40');
    // the piece: leaning blocks that read like letters but spell nothing, in a dark cloud
    t.ell(150, 158, 52, 21, '#4a3060');
    for (const g of PIECE) block(t, { ...g, x: g.x + 2, y: g.y + 2 }, 3, P.cream); // outer outline...
    for (const g of PIECE) block(t, { ...g, x: g.x + 2, y: g.y + 2 }, 1, P.ink); // ...and a drop shadow
    for (const g of PIECE) block(t, g, 3, P.cream);
    for (const g of PIECE) {
      block(t, g, 1, P.ink);
      block(t, g, 0, g.c[0], g.c[1], P.cream);
      if (g.cut) t.rect(g.cut[0], g.cut[1], g.cut[2], g.cut[3], P.ink);
    }
    // an arrow flying off the last block
    for (let i = 0; i < 9; i++) t.rect(176 + i * 2, 156 - i, 3, 3, P.ink);
    for (let i = 0; i < 8; i++) t.rect(177 + i * 2, 156 - i, 2, 2, P.yellow);
    t.rect(192, 144, 6, 2, P.ink);
    t.rect(196, 144, 2, 6, P.ink);
    t.rect(193, 145, 4, 1, P.yellow);
    t.rect(196, 145, 1, 4, P.yellow);
    for (const [dx, len, c] of [[112, 5, '#f59a4e'], [127, 3, '#f59a4e'], [141, 6, '#4f86c4'], [163, 4, '#f59a4e']]) {
      t.rect(dx, 176, 1, len, c);
      t.rect(dx, 176 + len, 1, 1, P.ink);
    }
    for (const [sx, sy] of [[100, 140], [199, 166], [128, 136]]) {
      t.rect(sx - 2, sy, 5, 1, P.cream);
      t.rect(sx, sy - 2, 1, 5, P.cream);
    }
    // an older tag at the left end
    t.line(6, 150, 12, 140, P.tealHi);
    t.line(12, 140, 16, 152, P.tealHi);
    t.line(16, 152, 24, 142, P.tealHi);
    t.line(20, 148, 34, 146, P.tealHi);
    t.rect(4, 156, 30, 1, '#c9a0c0');

    // chain-link fence along the rest of the court
    for (let y = 136; y < 187; y++) {
      for (let px = 207; px < 480; px++) if ((px + y) % 6 === 0 || (px - y + 600) % 6 === 0) t.rect(px, y, 1, 1, P.fence);
    }
    t.rect(207, 133, 273, 2, P.fencePost);
    t.rect(207, 135, 273, 1, '#6e6470');
    for (const px of [208, 270, 332, 394, 456]) {
      t.rect(px, 133, 2, 54, P.fencePost);
      t.rect(px + 1, 133, 1, 54, '#857a84');
    }
  },
  front(x, t) {
    // cracks and a patch in the asphalt, kept faint and out of the way
    const crack = '#43384a';
    t.line(150, 268, 168, 258, crack);
    t.line(168, 258, 176, 259, crack);
    t.line(176, 259, 190, 251, crack);
    t.line(340, 264, 352, 269, crack);
    t.line(20, 262, 34, 256, crack);
    // weeds where the fence meets the court
    for (const px of [226, 287, 361, 418]) {
      t.rect(px, 185, 1, 2, '#6f8a4a');
      t.rect(px + 2, 184, 1, 3, '#8aa35a');
      t.rect(px + 1, 186, 1, 1, '#6f8a4a');
    }
  },
};
