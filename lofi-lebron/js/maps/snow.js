// snow.js — 'first snow': a park court on a winter night. Snow-laden pines under a small cold moon,
// drifts piled against the fence, two amber lamps, and the court dusted white with its lines
// showing through. Deep blues; the lamps are the only warm thing out here.

const P = {
  ink: '#070c1c',
  pineFar: '#1a2a4c',
  snowFar: '#5a729c',
  pine: '#0c1730',
  pineMid: '#14244a',
  snow: '#e4edf9',
  snowShade: '#9bb0d2',
  field: '#4e6491',
  fieldHi: '#6c84b0',
  fence: '#384a78',
  fencePost: '#3b4e78',
  amber: '#ffb84a',
  amberHi: '#ffe2a0',
  iron: '#0a1024',
  moonMark: '#c2d2ea',
};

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

/**
 * A snow-laden pine: overlapping tiers, each with snow lying on its upper slope (brighter on the
 * moon's side, the right) over the dark underside of the tier above it.
 */
function pine(t, cx, base, h, w, c) {
  t.rect(cx - 1, base - 5, 3, 5, c.trunk ?? P.ink);
  const tiers = Math.max(3, Math.round(h / 13));
  const tierH = h / (tiers * 0.7 + 0.3);
  for (let k = 0; k < tiers; k++) {
    const yT = Math.round(base - 4 - h + k * tierH * 0.7);
    const rows = Math.round(tierH);
    const hw = (w / 2) * (0.3 + 0.7 * ((k + 1) / tiers));
    for (let j = 0; j < rows; j++) {
      const u = (j + 1) / rows;
      const half = Math.round(hw * u * (k === 0 ? 1 : 0.55 + 0.45 * u));
      const y = yT + j;
      t.rect(cx - half, y, half * 2 + 1, 1, c.dark);
      if (u < 0.5) {
        t.rect(cx - half, y, half * 2 + 1, 1, c.snowShade);
        t.rect(cx + (j > 1 ? 1 : 0), y, half + 1, 1, c.snow);
      } else if (j === rows - 1) {
        // the tier's drooping tips, each holding a little snow
        t.rect(cx - half - 1, y, 2, 1, c.snowShade);
        t.rect(cx + half, y, 2, 1, c.snow);
      }
    }
  }
}

function lamp(t, x, top) {
  // an old park lamp: a lantern on a fluted post, glowing amber
  halo(t, x + 1, top + 4, 13, 12, P.amber, 0.08, 0.5);
  t.rect(x, top + 9, 3, 187 - top - 9, P.iron);
  t.rect(x + 1, top + 9, 1, 187 - top - 12, P.fencePost);
  t.rect(x - 1, top + 22, 5, 1, P.iron);
  t.rect(x - 2, 181, 7, 6, P.iron);
  t.rect(x - 3, top + 8, 9, 1, P.iron);
  t.rect(x - 2, top, 7, 8, P.iron);
  t.rect(x - 1, top + 1, 5, 6, P.amber);
  t.rect(x, top + 2, 2, 3, P.amberHi);
  t.rect(x - 3, top - 1, 9, 1, P.iron);
  t.rect(x - 2, top - 2, 7, 1, P.snow); // snow on its hat
  t.rect(x - 1, top - 3, 5, 1, P.snow);
  t.rect(x + 1, top - 4, 1, 1, P.iron);
}

export default {
  id: 'snow',
  name: 'first snow',
  sky: ['#04071a', '#0a1230', '#122248', '#1b325c', '#294670'],
  sun: '#eef4ff',
  glow: '#5f84bd',
  sunAt: [330, 50],
  sunR: 12,
  skyline: false,
  rail: null,
  lights: false,
  court: ['#8fa3c7', '#788db4', '#62779f'],
  line: '#c6a682',
  floor: 'court',
  cloud: null, // the drifting clouds would pass in front of the pines and lamps; these are painted behind them
  drift: { kind: 'snow', colors: ['#ffffff', '#cfe0f5'] },
  back(x, t) {
    for (const [mx, my, s] of [[-5, -4, 3], [2, 2, 2], [-3, 4, 2], [4, -5, 1]]) t.rect(330 + mx, 50 + my, s, s, P.moonMark);
    // thin snow clouds drifting under the moon, their tops silvered
    for (const [x0, y, w] of [[290, 57, 84], [262, 70, 70], [352, 76, 36], [120, 86, 60]]) {
      t.rect(x0, y, w, 3, '#1c2c50');
      t.rect(x0 + 5, y - 1, w - 16, 1, '#1c2c50');
      t.rect(x0 + 6, y - 2, w - 24, 1, '#4f6a98');
      t.rect(x0 + 4, y - 1, 3, 1, '#4f6a98');
    }

    // the far treeline, soft and dim
    const r = t.rng(41);
    for (let px = -6; px < 486; px += 7 + Math.floor(r() * 6)) {
      const h = 18 + Math.floor(r() * 18) - (px > 370 && px < 430 ? 8 : 0); // lower behind the rim
      pine(t, px, 166, h, 12 + h * 0.3, { dark: P.pineFar, snow: P.snowFar, snowShade: '#3e5480', trunk: P.pineFar });
    }
    // a snowy field between the trees and the court
    t.rect(0, 163, 480, 24, P.field);
    t.rect(0, 163, 480, 1, P.fieldHi);
    t.dither(0, 164, 480, 3, P.fieldHi, 0.4);

    // big pines framing the court
    const near = { dark: P.pine, snow: P.snow, snowShade: P.snowShade };
    pine(t, 18, 186, 104, 52, near);
    pine(t, 66, 184, 70, 36, near);
    pine(t, 470, 186, 98, 50, near);
    pine(t, 238, 176, 44, 26, { dark: P.pineMid, snow: '#b9c9e2', snowShade: '#7389b2' });
    pine(t, 300, 174, 34, 22, { dark: P.pineMid, snow: '#b9c9e2', snowShade: '#7389b2' });

    // the park fence: top rail, posts and a dark mesh, snow along the rail and drifted at the foot
    for (let y = 154; y < 187; y++) {
      for (let px = 0; px < 480; px++) if ((px + y) % 6 === 0 || (px - y + 600) % 6 === 0) t.rect(px, y, 1, 1, P.fence);
    }
    t.rect(0, 152, 480, 2, P.fencePost);
    t.rect(0, 151, 480, 1, P.snowShade);
    for (let px = 0; px < 480; px += 5 + ((px * 7) % 4)) t.rect(px, 150, 3, 1, P.snow);
    for (let px = 10; px < 480; px += 58) {
      t.rect(px, 150, 2, 37, P.fencePost);
      t.rect(px, 149, 2, 1, P.snow);
    }
    // a bank of drifted snow along the foot of the fence, piled higher at the posts,
    // lit from the moon's side and warmed where the lamps reach it
    const bank = (px) => 5 + 2.2 * Math.sin(px / 14) + 1.3 * Math.sin(px / 5.1 + 1) + 3 * Math.exp(-((((px - 10) % 58) - 4) ** 2) / 30);
    for (let px = 0; px < 480; px++) {
      const h = Math.round(bank(px));
      const top = 187 - h;
      const lightSide = bank(px + 1) < bank(px - 1); // facing right, toward the moon
      const d = Math.min(Math.abs(px - 152), Math.abs(px - 352));
      const warm = d < 20 ? 1 : d < 36 ? 0.5 : 0;
      t.rect(px, top, 1, h, P.snowShade);
      t.rect(px, top, 1, lightSide ? 3 : 2, P.snow);
      if (warm) {
        t.dither(px, top, 1, h, '#c6b0b4', warm);
        t.dither(px, top, 1, lightSide ? 3 : 2, '#f4dcb6', warm);
      }
    }
    t.rect(0, 186, 480, 1, '#8a9fc4');

    lamp(t, 151, 104);
    lamp(t, 351, 106);
  },
  front(x, t) {
    // snow settling over the painted lines, so they only show through in places
    x.fillStyle = 'rgba(214,226,244,.55)';
    const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 188; y < 270; y++) {
      for (let px = 0; px < 480; px++) {
        // the same shapes the court's lines are painted with
        const ring = (cx, cy, rx, ry) => {
          const o = ((px + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
          const i = ((px + 0.5 - cx) / (rx - 2)) ** 2 + ((y + 0.5 - cy) / (ry - 1.4)) ** 2;
          return o <= 1 && i > 1;
        };
        const lane = px >= 305 && (y === 232 || y === 233 || y === 252 || y === 253);
        if ((lane || ring(425, 243, 215, 48) || ring(305, 243, 39, 10)) && B[(y & 3) * 4 + (px & 3)] < 7) x.fillRect(px, y, 1, 1);
      }
    }
    // a faint warm wash where the lamps reach the court
    x.fillStyle = 'rgba(255,184,74,.1)';
    for (const cx of [152, 352]) {
      for (let j = 0; j < 9; j++) x.fillRect(cx - 34 + j * 3, 187 + j, 68 - j * 6, 1);
    }
    // fresh flakes catching the light
    const r = t.rng(53);
    for (let i = 0; i < 70; i++) t.rect(Math.floor(r() * 480), 190 + Math.floor(r() * 80), 1, 1, '#dfe9f7');
    // one set of footprints, someone cutting across before you got here
    for (let i = 0; i < 8; i++) {
      const fx = 122 + i * 12;
      const fy = 266 - i * 5 + (i % 2) * 3;
      t.rect(fx, fy, 3, 2, '#5d7199');
    }
  },
};
