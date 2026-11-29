// arena — 'the big arena' (deep house): indoors, game night. Two tiers of stands packed with a crowd
// of tiny head-dots, dark rafters with hanging spotlights throwing cones of light onto the players'
// two spots, a jumbotron showing abstract shapes, and a polished hardwood floor.
// No sky at all: no sun, clouds, skyline, railing, string lights, stars or anything drifting.

const P = {
  roof: '#08070f', truss: '#211d30', trussHi: '#342e48', cable: '#16131f',
  can: '#2c2738', canHi: '#4a4360', lens: '#fff6dc', lensRim: '#ffd890',
  suite: '#0d0b16', suiteWin: '#4a3a30', suiteLit: '#9a7448',
  seatUp: '#110d17', seatLo: '#140f1b', stepA: '#2a2236', stepB: '#141019',
  fascia: '#0d0b14', exit: '#3fbf7a', tunnel: '#07060b',
  board: '#0c0a13', boardHi: '#221c30',
  ledA: '#7a3a62', ledB: '#2e6a6a', ledC: '#806a30',
  jFrame: '#121019', jScreen: '#141c3c', jSide: '#0e1430',
  phone: '#fff3dc',
};
// value order keeps the rows readable: heads lightest, shirts darker, seats darkest
const HEADS_UP = ['#4a3a44', '#56434a', '#3e3242', '#5e4a4a'];
const BODY_UP = ['#1e1a2e', '#261c2c', '#1c2432', '#2a2228'];
const HEADS_LO = ['#7a5a52', '#5e4446', '#8a6a5a', '#4a3a46', '#9a7a62', '#6a4a40'];
const BODY_LO = ['#2c2440', '#3a2238', '#203040', '#38302a', '#2a2050', '#44242e'];
const BODY_POP = ['#6a5426', '#4a3478', '#6a2a3a']; // the odd bright shirt

// the two spots on the floor the lights are trained on: where LeBron stands, and mid-court
const SPOTS = [[128, 36, 71], [372, 38, 236]]; // [lens x, lens y, target x on the floor]

function truss(t, y, h) {
  t.rect(0, y, t.W, 2, P.truss);
  t.rect(0, y, t.W, 1, P.trussHi);
  t.rect(0, y + h - 1, t.W, 1, P.truss);
  for (let px = 0; px < t.W; px += 8) { // the zigzag web between the chords
    t.line(px, y + 2, px + 4, y + h - 2, P.truss);
    t.line(px + 4, y + h - 2, px + 8, y + 2, P.truss);
  }
}

/** Rows of people: a head-dot over a pair of shoulders, row after row, some seats empty, aisles left clear.
 *  pitch: seat spacing; hh/bh: head and shoulder heights; the row height is hh + bh + 1 (the seat backs). */
function crowd(t, r, y0, y1, pitch, hw, hh, bh, heads, bodies, seat, aisles, fill) {
  const gap = hh + bh + 1;
  for (let y = y0; y + gap <= y1; y += gap) {
    t.rect(0, y, t.W, gap, seat);
    const off = ((y - y0) / gap) % 2 ? Math.floor(pitch / 2) : 0;
    for (let px = off; px < t.W; px += pitch) {
      if (aisles.some((a) => px + hw + 1 >= a && px - 1 <= a + 4)) continue;
      if (r() > fill) continue;
      const shirt = r() < 0.06 ? BODY_POP[Math.floor(r() * BODY_POP.length)] : bodies[Math.floor(r() * bodies.length)];
      t.rect(px - 1, y + hh, hw + 2, bh, shirt);
      t.rect(px, y, hw, hh, heads[Math.floor(r() * heads.length)]);
    }
  }
  for (const a of aisles) { // stairs
    for (let y = y0; y < y1; y++) t.rect(a, y, 4, 1, (y - y0) % 3 === 0 ? P.stepA : P.stepB);
  }
}

/** A cone of light from a lamp down to a spot on the floor, as flat translucent rows. */
function cone(x, lx, ly, tx, y1, spread, alpha) {
  x.fillStyle = `rgba(255,232,196,${alpha})`;
  for (let y = ly + 2; y < y1; y++) {
    const u = (y - ly) / (200 - ly);
    const cx = lx + (tx - lx) * u;
    const hw = 2 + spread * u;
    x.fillRect(Math.round(cx - hw), y, Math.round(hw * 2), 1);
  }
}

export default {
  id: 'arena',
  name: 'the big arena',
  sky: ['#07060d', '#0b0914', '#100d1b', '#151122', '#1a1528'],
  sun: null,
  skyline: false,
  rail: null,
  court: ['#d29c62', '#bb7e4a', '#955c38'],
  line: '#f6e6c8',
  floor: 'wood',
  cloud: null,
  stars: -1, // a roof overhead: drawSky's stars never come out
  lights: false,
  drift: { kind: 'none' },

  back(x, t) {
    const r = t.rng(2626);

    // ---- the roof and its rafters
    t.rect(0, 0, t.W, 44, P.roof);
    for (let px = 30; px < t.W; px += 60) t.rect(px, 0, 1, 6, P.cable);
    truss(t, 6, 8);
    for (let px = 20; px < t.W; px += 80) t.rect(px, 14, 1, 14, P.cable); // the lighting grid hangs off the rafters
    truss(t, 28, 6);

    // ---- the suites ring and the upper deck
    t.rect(0, 44, t.W, 7, P.suite);
    for (let px = 3; px < t.W; px += 6) t.rect(px, 46, 3, 2, r() < 0.25 ? P.suiteLit : P.suiteWin);
    t.rect(0, 50, t.W, 1, P.fascia);
    crowd(t, r, 51, 107, 4, 2, 1, 2, HEADS_UP, BODY_UP, P.seatUp, [56, 150, 246, 342, 438], 0.82);

    // the ribbon board between the tiers: abstract chevrons, dim
    t.rect(0, 107, t.W, 9, P.fascia);
    for (let px = 0; px < t.W; px += 12) {
      const c = [P.ledA, P.ledB, P.ledC][Math.floor(px / 12) % 3];
      t.rect(px + 1, 110, 7, 3, c);
      t.rect(px + 8, 111, 2, 1, c);
    }
    t.rect(0, 115, t.W, 1, P.boardHi);

    // ---- the lower bowl, closer and brighter, with two tunnels out
    crowd(t, r, 116, 172, 5, 2, 2, 3, HEADS_LO, BODY_LO, P.seatLo, [40, 134, 230, 326, 422], 0.88);
    for (const tx of [176, 368]) {
      t.rect(tx, 150, 22, 22, P.tunnel);
      t.rect(tx - 1, 149, 24, 1, P.stepA);
      t.rect(tx + 8, 145, 6, 3, P.exit); // a little green sign, no words
    }
    // phones up in the crowd
    for (let i = 0; i < 22; i++) {
      const px = Math.floor(r() * t.W);
      const py = 54 + Math.floor(r() * 112);
      if (py > 106 && py < 117) continue;
      t.rect(px, py, 1, 1, P.phone);
    }

    // ---- courtside: a long LED board of abstract shapes
    t.rect(0, 172, t.W, 15, P.board);
    t.rect(0, 172, t.W, 1, P.boardHi);
    for (let px = 0; px < t.W; px += 24) {
      const k = Math.floor(px / 24) % 4;
      const c = [P.ledA, P.ledB, P.ledC, P.ledB][k];
      if (k === 0) { t.ell(px + 8, 179.5, 4, 4, c); t.rect(px + 15, 178, 6, 3, c); }
      else if (k === 1) for (let i = 0; i < 4; i++) t.rect(px + 3 + i * 5, 182 - i * 2, 3, 2 + i * 2, c);
      else if (k === 2) { t.rect(px + 2, 177, 18, 2, c); t.rect(px + 2, 181, 12, 2, c); }
      else for (let i = 0; i < 3; i++) t.line(px + 3 + i * 6, 183, px + 6 + i * 6, 176, c);
    }

    // ---- the jumbotron, hung off the rafters
    const jx = 258;
    const jy = 13;
    t.rect(jx + 14, 8, 1, jy - 8, P.cable);
    t.rect(jx + 76, 8, 1, jy - 8, P.cable);
    t.rect(jx, jy, 92, 46, P.jFrame);
    t.rect(jx + 80, jy + 3, 10, 34, P.jSide); // the next face round, turned away
    t.rect(jx + 81, jy + 5, 8, 6, '#3a2a5a');
    t.rect(jx + 81, jy + 14, 8, 10, '#1a3a52');
    t.rect(jx + 4, jy + 3, 74, 34, P.jScreen);
    // on screen: a big ball-ish circle, an equaliser, a star
    t.ell(jx + 22, jy + 20, 11, 11, '#e0609a');
    t.ell(jx + 22, jy + 20, 7, 7, '#ff9cc8');
    t.rect(jx + 11, jy + 19, 23, 1, '#e0609a');
    t.rect(jx + 21, jy + 9, 1, 23, '#e0609a');
    for (let i = 0; i < 7; i++) {
      const bh = [10, 18, 24, 14, 20, 8, 16][i];
      t.rect(jx + 40 + i * 5, jy + 34 - bh, 3, bh, i % 2 ? '#5fd8d0' : '#a8f4ea');
    }
    t.rect(jx + 4, jy + 3, 74, 1, '#2a3460');
    t.rect(jx + 4, jy + 40, 84, 3, '#0a0912'); // the ring of lights under it
    for (let px = jx + 6; px < jx + 88; px += 5) t.rect(px, jy + 41, 2, 1, P.ledC);

    // ---- the spotlights and their cones, trained on the two spots on the floor
    for (const [lx, ly, tx] of SPOTS) {
      cone(x, lx, ly, tx, 187, 30, 0.08);
      cone(x, lx, ly, tx, 187, 17, 0.08);
    }
    for (const [lx, ly, tx] of SPOTS) {
      const s = tx < lx ? -1 : 1; // tilted towards where it points
      t.rect(lx - 3, ly - 6, 7, 6, P.can);
      t.rect(lx - 3, ly - 6, 7, 1, P.canHi);
      t.rect(lx, 34, 1, ly - 40 > 0 ? ly - 40 : 1, P.cable);
      t.rect(lx - 3 + (s > 0 ? 3 : 0), ly, 4, 1, P.lensRim);
      t.rect(lx - 2 + (s > 0 ? 3 : 0), ly, 2, 1, P.lens);
    }
    // a few more lamps along the grid, off
    for (const lx of [52, 200, 440]) {
      t.rect(lx - 2, 34, 5, 4, P.can);
      t.rect(lx - 2, 34, 5, 1, P.canHi);
    }
  },

  front(x, t) {
    // where the cones land: two soft pools, and their sheen continuing down the polished boards
    for (const [lx, ly, tx] of SPOTS) {
      const u = (187 - ly) / (200 - ly);
      const cx = lx + (tx - lx) * u;
      x.fillStyle = 'rgba(255,236,204,.10)';
      for (let y = 188; y < 262; y++) { // a long oval pool, flattened by the angle
        const dy = (y - 236) / 26;
        if (dy * dy > 1) continue;
        const hw = Math.round(40 * Math.sqrt(1 - dy * dy));
        x.fillRect(Math.round(tx - hw), y, hw * 2, 1);
      }
      x.fillStyle = 'rgba(255,236,204,.06)';
      for (let y = 188; y < 210; y++) x.fillRect(Math.round(cx + (tx - cx) * ((y - 187) / 49) - 5), y, 10, 1);
    }
    // the courtside board shows faintly in the varnish
    x.fillStyle = 'rgba(20,14,30,.18)';
    x.fillRect(0, 187, t.W, 3);
  },
};
