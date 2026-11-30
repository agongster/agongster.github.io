// gear/balls.js — the ball every note, dribble and shot is played with (see setBallSkin in art.js).
//
//   base, dark, seam, shine   '#rrggbb': the leather, its shaded crescent, the seams, the highlight
//   paint(p, spin)            optional: recolour the ball before the seams go on (p: a Pix, centre (0, 0), radius 11.5)
//   seams: false              optional: leave the seams off
//   ink                       optional: the colour of its little face, for balls too dark for the usual ink
// Crown notes are always gold. The first entry is the default.

// ---- the kit ------------------------------------------------------------------------------------------------
// A painted ball is a pattern: pat(u, v, x, y, spin) gives the colour of the pixel at (x, y), either one '#rrggbb'
// or [lit, shaded], where (u, v) is the same point turned with the ball (an eighth of a turn per spin step), so the
// pattern rolls in flight. Pixels in the ball's shaded crescent take the shaded colour. null leaves a pixel alone.
// Everything is computed once per sprite (art.js caches it), never per frame.

const R = 11.5;

function painted(def, pat, rimLight = null) {
  return {
    seams: false,
    ...def,
    paint(p, spin) {
      const a = (spin * Math.PI) / 4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      for (let y = -11; y <= 11; y++) {
        for (let x = -11; x <= 11; x++) {
          if (!p.get(x, y)) continue;
          // a dark ball gets a thin rim of light up its top-left edge, so it still reads on a dark court
          const c = rimLight && x + y < -7 && x * x + y * y > 10.3 * 10.3 ? rimLight : pat(x * ca + y * sa, -x * sa + y * ca, x, y, spin);
          if (!c) continue;
          const shaded = p.is(x, y, def.dark);
          p.set(x, y, typeof c === 'string' ? c : shaded ? c[1] : c[0]);
        }
      }
    },
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Longitude on the ball's surface, -PI/2 (left edge) .. PI/2 (right edge), for a point (u, v). */
const lon = (u, v) => Math.asin(clamp(u / Math.sqrt(Math.max(0.5, R * R - v * v)), -1, 1));
/** Latitude, -PI/2 (top) .. PI/2 (bottom). */
const lat = (v) => Math.asin(clamp(v / R, -1, 1));
const inEll = (u, v, cx, cy, rx, ry = rx) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1;
const near = (u, v, pts, r) => pts.some(([cx, cy]) => (u - cx) ** 2 + (v - cy) ** 2 <= r * r);
/** Where a spot on the ball ends up after `spin` eighths of a turn, to the nearest pixel. */
const turned = ([px, py], spin) => {
  const a = (spin * Math.PI) / 4;
  return [Math.round(px * Math.cos(a) - py * Math.sin(a)), Math.round(px * Math.sin(a) + py * Math.cos(a))];
};

// ---- leathers -------------------------------------------------------------------------------------------------

const STREET = painted({ id: 'street', name: 'streetball', blurb: 'blacktop orange, midnight panels', base: '#f58a3c', dark: '#cf6230', seam: '#2c2430', shine: '#ffc290' },
  (u, v) => {
    const s = Math.abs(u) - (Math.abs(v) > 5 ? 1 : 0); // the two curved side seams of the face-on ball
    if (s > 8.4) return ['#3e3446', '#2a2230'];
    if (s > 7.4) return '#ffd26e';
    return null;
  }, '#6a5c7c');

const TRICOLOR = painted({ id: 'tricolor', name: 'tricolour', blurb: 'red, white and blue, old school', base: '#f6f1ea', dark: '#cfc6d8', seam: '#2e2a5a', shine: '#ffffff', seams: true },
  (u, v) => {
    const b = v - 0.02 * u * u;
    if (b < -4.5) return ['#ec4c56', '#bd3446'];
    if (b > 6.5) return ['#3d7be0', '#2d5bb0'];
    return null;
  });

// ---- not basketballs at all ---------------------------------------------------------------------------------------

const SEEDS = [[-5, -6.5], [-0.5, -8], [4, -6.5], [-3, 7.5], [2, 7.5], [6.5, 5], [-7, 4.5]];
const WATERMELON = painted({ id: 'watermelon', name: 'watermelon', blurb: 'sliced fresh, seeds and all', base: '#ff6b7c', dark: '#e04a62', shine: '#ffd0d8' },
  (u, v, x, y, spin) => {
    const r = Math.hypot(u, v);
    if (r > 10.2) return ['#3f9a50', '#2e7440'];
    if (r > 9) return ['#c8f0a0', '#a0d080'];
    for (const s of SEEDS) { // each seed a little upright drop, wherever the turn puts it
      const [sx, sy] = turned(s, spin);
      if (x === sx && (y === sy || y === sy + 1)) return '#2a1838';
    }
    return null;
  });

const PEACH = painted({ id: 'peach', name: 'peach', blurb: 'soft, fuzzy, a little blushy', base: '#ffbf94', dark: '#f28b7f', shine: '#fff1de' },
  (u, v) => {
    if (inEll(u, v, 2.5, -10.2, 3.2, 1.8) && v < -8.6) return ['#7cc46a', '#5a9a4a']; // the leaf
    if (Math.abs(u - (0.8 + 0.035 * (v + 11) ** 2)) < 0.7 && v < -5) return ['#e46c6a', '#c85a5e']; // the crease
    if (u > 5 || u + v > 9) return ['#ff9e8a', '#e8746f'];
    return null;
  });

const PLANET = painted({ id: 'planet', name: 'ringed planet', blurb: 'a tiny world with a hula hoop', base: '#b8a2ea', dark: '#8e76c8', shine: '#e6dcff' },
  (u, v) => {
    const t = -0.27; // the ring is tipped a little, and passes in front of it just under its chin
    const a = u * Math.cos(t) + v * Math.sin(t);
    const b = -u * Math.sin(t) + v * Math.cos(t);
    const arc = 7.4 * Math.sqrt(Math.max(0, 1 - (a / 13.5) ** 2));
    const d = b - arc;
    if (d > -1.6 && d < 1.4) return d < -0.55 ? ['#fff4c0', '#ead08a'] : d < 0.45 ? ['#ffd26e', '#d9a236'] : ['#e8a040', '#b87a2e'];
    if (d >= 1.4 && d < 2.4) return ['#7e66b8', '#634e9c']; // the ring's shadow
    const band = lat(v) * 6;
    if (band > -7 && band < -5.6) return ['#d8c8ff', '#a690d8'];
    if (band > -4.2 && band < -3.4) return ['#a690d8', '#7e66b8'];
    return null;
  });

const CRATERS = [[-6, -6, 2.6], [5.5, -7.5, 2], [7, 6, 2.4], [-7.5, 5.5, 1.7], [0, 9.2, 1.6], [-2, -9.6, 1.3]];
const MOON = painted({ id: 'moon', name: 'moon', blurb: 'full, bright and a bit cratery', base: '#e2dcf0', dark: '#aba3c8', shine: '#ffffff' },
  (u, v) => {
    for (const [cx, cy, r] of CRATERS) {
      if (!inEll(u, v, cx, cy, r + 0.5)) continue;
      if (inEll(u, v, cx - 0.5, cy - 0.5, r)) return ['#bcb2d6', '#9088b2'];
      return ['#f6f2ff', '#bdb6d6'];
    }
    return null;
  });

const DISCO = painted({ id: 'disco', name: 'disco ball', blurb: 'a thousand tiny mirrors', base: '#d6dbe8', dark: '#9ea4bc', shine: '#ffffff' },
  (u, v, x, y, spin) => {
    const L = lon(x, y) * 7.3 + spin; // the tiles slide round as it spins
    const B = lat(y) * 7.3;
    const gu = ((Math.floor(L) % 3) + 3) % 3;
    const gv = ((Math.floor(B) % 3) + 3) % 3;
    if (gu === 0 || gv === 0) return ['#9097b2', '#6e7492'];
    const tu = Math.floor(L / 3);
    const tv = Math.floor(B / 3);
    const h = ((tu * 7 + tv * 13) % 9 + 9) % 9;
    const face = Math.abs(x) <= 7 && y >= -4 && y <= 6;
    if (!face && h === 1) return ['#ffb3e0', '#d88ab8'];
    if (!face && h === 4) return ['#a8f0ff', '#7cc4dc'];
    if (h === 6 || h === 2) return ['#eef1f8', '#b8bed0'];
    return null;
  });

const YARN = painted({ id: 'yarn', name: 'yarn ball', blurb: 'the cat keeps eyeing it', base: '#f4646e', dark: '#c84456', shine: '#ffc4c8' },
  (u, v) => {
    const wound = u + 0.4 * v < -3.5 ? Math.hypot(u + 17, v + 13) : Math.hypot(u - 15, v + 9);
    if ((((Math.floor(wound * 0.7) % 2) + 2) % 2) === 0) return ['#d64c5a', '#a83646'];
    return null;
  });

const BEACH = painted({ id: 'beach', name: 'beach ball', blurb: 'blow it up, bounce it up', base: '#fff8ec', dark: '#d9d0dc', shine: '#ffffff' },
  (u, v) => {
    if (inEll(u, v, 0, -10.5, 2.6, 1.6)) return ['#ffd26e', '#e0a84a'];
    const l = lon(u, v);
    if (l < -0.55) return ['#ff5a66', '#d03a52'];
    if (l > 0.55) return ['#3fa2ee', '#2f78c0'];
    return null;
  });

const CHIPS = [[-7, -5], [5, -8], [8.5, 3.5], [-8, 4], [-1.5, 8.5], [3.5, 8], [-3, -9.5], [0.5, -6]];
const COOKIE = painted({ id: 'cookie', name: 'cookie', blurb: 'chocolate chip, still warm', base: '#e9b26e', dark: '#c98a4c', shine: '#fff0c8' },
  (u, v) => {
    if (near(u, v, CHIPS, 1.45)) return ['#5c3628', '#45281e'];
    if (Math.hypot(u, v) > 10.3) return ['#d69a58', '#b07640'];
    return null;
  });

const PUMPKIN = painted({ id: 'pumpkin', name: 'pumpkin', blurb: 'round, ribbed and spooky-cute', base: '#ff9a3c', dark: '#dc6c2a', shine: '#ffd29a' },
  (u, v) => {
    if (Math.abs(u) < 1.5 && v < -8.5) return ['#6e8a3a', '#56702c']; // the stem
    const w = Math.sqrt(Math.max(0, 1 - (v / R) ** 2));
    for (const k of [5.6, 10]) if (Math.abs(Math.abs(u) - k * w) < 0.55) return ['#e07226', '#b85420'];
    return null;
  });

const BUBBLE = painted({ id: 'bubble', name: 'soap bubble', blurb: 'pop it and the song stops', base: '#e4f6ff', dark: '#c4def4', shine: '#ffffff' },
  (u, v) => {
    const r = Math.hypot(u, v);
    if (r < 9.6) return inEll(u, v, 5, 6, 2.2, 1.4) ? '#ffffff' : null;
    const ang = Math.atan2(v, u);
    const k = ((Math.floor(((ang + Math.PI) / (2 * Math.PI)) * 6) % 3) + 3) % 3;
    return [['#ffb8e4', '#e090c8'], ['#a8ecff', '#7ccae8'], ['#fff0a0', '#e0c878']][k];
  });

const EIGHT = ['###', '#.#', '###', '#.#', '###'];
const EIGHTBALL = painted({ id: 'eightball', name: 'eight ball', blurb: 'ask it again later', base: '#2e2838', dark: '#1d1826', shine: '#9a90b8', ink: '#fff3dc' },
  (u, v, x, y, spin) => {
    if (!inEll(u, v, 0, -7, 3.4)) return null;
    const [cx, cy] = turned([0, -7], spin); // the 8 stays upright as the spot goes round
    const gx = x - cx + 1;
    const gy = y - cy + 2;
    if (gx >= 0 && gx < 3 && gy >= 0 && gy < 5 && EIGHT[gy][gx] === '#') return '#2e2838';
    return '#fff8ec';
  }, '#6a6088');

const PENTS = [[0, -10], [9.6, -3.2], [6, 8.4], [-6, 8.4], [-9.6, -3.2]];
const SOCCER = painted({ id: 'soccer', name: 'soccer ball', blurb: 'wrong sport, right rhythm', base: '#faf8f2', dark: '#cdc6d8', shine: '#ffffff' },
  (u, v) => {
    for (const [cx, cy] of PENTS) {
      const a = Math.atan2(cy, cx); // a pentagon, pointing out from the middle
      const du = u - cx;
      const dv = v - cy;
      let inside = true;
      for (let k = 0; k < 5; k++) {
        const t = a + Math.PI + (k * 2 * Math.PI) / 5 + Math.PI / 5;
        if (du * Math.cos(t) + dv * Math.sin(t) > 2.6) inside = false;
      }
      if (inside) return ['#2e2838', '#1d1826'];
    }
    return null;
  });

const BOWLING = painted({ id: 'bowling', name: 'bowling ball', blurb: 'heavy, glossy, strike-ready', base: '#5b4ad6', dark: '#3b2f9e', shine: '#b0a8ff', ink: '#fff3dc' },
  (u, v) => {
    if (near(u, v, [[2.5, -7.5], [6.5, -6.5], [6.5, -2.5]], 1.1)) return '#1a1440';
    const swirl = Math.sin(u * 0.55 + v * 0.35) + Math.sin(v * 0.7 - u * 0.2);
    if (swirl > 1.25) return ['#7c6cf0', '#5243b8'];
    return null;
  });

const MOCHI = painted({ id: 'mochi', name: 'sakura mochi', blurb: 'pink, squishy, leaf-wrapped', base: '#ffd6e2', dark: '#f0aac0', shine: '#fff8fb' },
  (u, v) => {
    if (v > 6 - 0.03 * u * u) {
      if (Math.abs(v - 9 + 0.04 * u * u) < 0.5 || Math.abs((v - 6) - Math.abs(u) * 0.55 - 2.2) < 0.5) return ['#6ea85a', '#55884a'];
      return ['#8fca6e', '#6ea85a'];
    }
    if (near(u, v, [[-6, -6], [4, -9], [8, -2], [-9, 1], [0, -3.5]], 0.6)) return ['#fff8fb', '#ffd6e2'];
    return null;
  });

const TENNIS = painted({ id: 'tennis', name: 'tennis ball', blurb: 'fuzzy, neon, very bouncy', base: '#dcf25c', dark: '#b2c83c', shine: '#f6ffc8' },
  (u, v) => {
    const c = 8.3 - 0.066 * v * v;
    if (Math.abs(Math.abs(u) - c) < 0.8) return ['#ffffff', '#e0e6c8'];
    return null;
  });

const LAND = [[-6.5, -5, 3.6, 2.6], [-4, -1, 2, 3], [5.5, 5.5, 3.5, 3.8], [7.5, -7, 2.2, 1.6], [-5, 8, 2, 1.4]];
const EARTH = painted({ id: 'earth', name: 'planet earth', blurb: 'home court, the whole world', base: '#4aa0ec', dark: '#3474c4', shine: '#d8f0ff' },
  (u, v) => {
    if (LAND.some(([cx, cy, rx, ry]) => inEll(u, v, cx, cy, rx, ry))) return ['#7cd07a', '#58a85c'];
    if (Math.abs(v + 2.5 - 0.06 * (u - 3) ** 2) < 0.55 && u > 1) return ['#ffffff', '#cfe4f4']; // a wisp of cloud
    return null;
  });

// ---- the catalog --------------------------------------------------------------------------------------------------

export const BALLS = [
  { id: 'classic', name: 'classic', blurb: 'orange leather', base: '#f0884a', dark: '#c9603a', seam: '#8a3d2c', shine: '#ffc08a' },
  STREET,
  TRICOLOR,
  { id: 'bubblegum', name: 'bubblegum', blurb: 'pink leather, extra chewy', base: '#f7a0c0', dark: '#d8749e', seam: '#9c3a68', shine: '#ffd8e8' },
  { id: 'mint', name: 'mint', blurb: 'cool leather, fresh seams', base: '#9fe3c7', dark: '#6cbaa0', seam: '#2f7a66', shine: '#dcfff0' },
  painted({ id: 'blackout', name: 'blackout', blurb: 'matte black, gold stitching', base: '#2e2838', dark: '#1d1826', seam: '#f7c95a', shine: '#e8c46a', ink: '#ffe9a0', seams: true }, () => null, '#5c5070'),
  { id: 'snow', name: 'snow', blurb: 'white leather, icy seams', base: '#f6f8ff', dark: '#c6cde8', seam: '#9cbde8', shine: '#ffffff' },
  WATERMELON,
  PEACH,
  PLANET,
  MOON,
  EARTH,
  DISCO,
  YARN,
  BEACH,
  COOKIE,
  PUMPKIN,
  BUBBLE,
  EIGHTBALL,
  SOCCER,
  BOWLING,
  MOCHI,
  TENNIS,
];
