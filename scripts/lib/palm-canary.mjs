// ---------------------------------------------------------------------------
// CANARY DATE PALM — the fountain-crown palm, chibi proportions.
//
// Shape and detail from a Canary Island date palm photo: ~40 feathery
// (pinnate) fronds fanning from one point, the top ones upright, the side ones
// arching out with drooping tips, the lowest hanging below the crown; a
// yellow-green young core; a stout pineapple-scaled trunk. Proportions of the
// parts to each other from a chibi palm drawing (measured, fractions of the
// whole height H):
//   crown root (where the fronds meet)  0.42 H from the top
//   crown width                         0.86 H, lowest frond tips at 0.60 H
//   fruit cluster under the crown       0.45-0.58 H, 0.27 H wide
//   trunk                               0.42 -> 1.0 H, 0.11 H wide, 0.18 H flared base
// No dark outline anywhere: shade is a darker tone of the same hue.
//
// Returns the same model shape as buildModel() in palm.mjs (cells with frond
// ids / edge / glyph index, bundles, fronds, trunk), so toAnim(), render(),
// toBunch() and the runtime sway/flicker/fall (src/palmAnim.ts) all work as is.
// Geometry is done in SCREEN units (a cell is 0.6 as wide as it is tall), so
// the tree keeps its proportions at any grid size.
// ---------------------------------------------------------------------------

import { mulberry32, vnoise } from './genutils.mjs';

// frond / trunk keys of their own (the theme recolours the old palm's keys)
export const CANARY_PALETTE = {
  q: '#e4e98a', // young core, sunlit leaflet tips
  r: '#b7d468', // fronds, lit
  s: '#86b65a', // fronds
  t: '#5f9a57', // fronds, shade
  u: '#457f55', // back fronds, deep shade (a cool green, not an outline)
  v: '#d9a35f', // trunk scale rims, lit
  w: '#b97a45', // trunk
  x: '#946038', // trunk, shade
};

const CW = 0.6; // cell width in row heights

export function buildCanaryModel({ rows = 69, seed = 9 } = {}) {
  const rnd = mulberry32(seed);
  const H = rows; // the tree's height, in rows (screen units: 1 row = 1)
  const cols = Math.ceil((0.98 * H) / CW) + 4;
  const cells = Array.from({ length: rows }, () => Array(cols).fill(null));
  const cx = (cols * CW) / 2; // centre line, screen units
  const root = { x: cx, y: 0.42 * H };
  const toCell = (sx, sy) => [Math.round(sx / CW - 0.5), Math.round(sy - 0.5)];

  // ---- FRONDS ---------------------------------------------------------------
  const fronds = [];
  const N = 32;
  for (let i = 0; i < N; i++) {
    // angle from straight up; even spread plus jitter, more fronds at the sides
    const t = i / (N - 1);
    const side = t < 0.5 ? -1 : 1;
    const tt = Math.abs(t - 0.5) * 2; // 0 = top, 1 = lowest
    const ang = side * (Math.pow(tt, 0.8) * 1.9 + (rnd() - 0.5) * 0.14);
    const up = Math.cos(ang); // 1 pointing up, <0 pointing down
    // side fronds reach the crown's 0.43 H half-width; the top ones are shorter
    const len = H * (0.4 + 0.04 * Math.abs(Math.sin(ang)) + (rnd() - 0.5) * 0.04);
    // arch: the tip bends down, lowest tips end about 0.62 H from the top
    const droop = 0.12 + 0.3 * Math.abs(Math.sin(ang)) + (rnd() - 0.5) * 0.06;
    const back = rnd() < 0.42 && tt > 0.15; // behind the crown: drawn first, darker
    const phase = rnd() * Math.PI * 2;
    const amp = 0.45 + rnd() * 0.45;
    fronds.push({ id: i, ang, len, droop, back, phase, amp, up, layer: 'head' });
  }
  // the young core: short upright spikes, lit yellow-green
  for (let i = 0; i < 5; i++) {
    const ang = (i - 2) * 0.16 + (rnd() - 0.5) * 0.06;
    fronds.push({ id: N + i, ang, len: H * (0.2 + rnd() * 0.06), droop: 0.04, back: false, core: true, phase: rnd() * 6.28, amp: 0.3, up: 1, layer: 'head' });
  }

  const put = (sx, sy, cell, prio) => {
    const [x, y] = toCell(sx, sy);
    if (x < 0 || x >= cols || y < 0 || y >= rows) return;
    const ex = cells[y][x];
    if (ex && ex.prio > prio) return;
    cells[y][x] = { ...cell, prio };
  };
  // draw order: back fronds, then the side/low ones, then the top, the core last
  const order = [...fronds].sort((a, b) => (a.back === b.back ? (a.core ? 1 : 0) - (b.core ? 1 : 0) || Math.abs(b.ang) - Math.abs(a.ang) : a.back ? -1 : 1));
  order.forEach((f, rank) => {
    const prio = rank + 1;
    const dx = Math.sin(f.ang), dy = -Math.cos(f.ang);
    const at = (u) => ({
      x: root.x + dx * f.len * u,
      y: root.y + dy * f.len * u + f.droop * f.len * u * u,
    });
    const steps = Math.ceil(f.len * 3);
    for (let st = 0; st <= steps; st++) {
      const u = st / steps;
      const p = at(u), q = at(Math.min(1, u + 0.02));
      let tx = q.x - p.x, ty = q.y - p.y;
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      // light: from the upper left and from the crown's front
      const lightSide = (-tx * 0.5 - ty * 0.8) * 0.5 + 0.5;
      const tone = f.core ? 'q' : f.back ? (u > 0.6 ? 't' : 'u') : u > 0.7 && lightSide > 0.55 ? 'q' : lightSide > 0.45 ? 'r' : u < 0.3 ? 't' : 's';
      // rachis
      put(p.x, p.y, { k: 'leaf', frond: f.id, col: f.back ? 't' : f.core ? 'q' : 's', gi: 8, edge: false, dens: 1 }, prio);
      // leaflets: both sides, raked toward the tip, longest mid-frond
      if (st % 4 === 0 && u > 0.1) {
        const ll = H * (f.core ? 0.025 : 0.055) * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.1)), 0.7);
        for (const sgn of [-1, 1]) {
          // perpendicular, swept forward and pulled down by gravity
          let lx = -ty * sgn + tx * 0.75, ly = tx * sgn + ty * 0.75 + 0.35;
          const n = Math.hypot(lx, ly);
          lx /= n; ly /= n;
          const k = Math.max(1, Math.round(ll / 0.45));
          for (let j = 1; j <= k; j++) {
            const d = (j / k) * ll;
            const tip = j / k;
            const col = sgn * ly < 0 && !f.back ? tone : f.back ? (tone === 'u' ? 'u' : 't') : tone === 'q' ? 'r' : tone === 'r' ? 's' : 't';
            put(p.x + lx * d, p.y + ly * d, {
              k: 'leaf', frond: f.id, col,
              gi: Math.max(0, Math.min(9, Math.round(7 - tip * 6 + vnoise(st, j, seed + f.id) * 2 - 1))),
              edge: tip > 0.6, dens: 1 - tip,
            }, prio);
          }
        }
      }
    }
  });

  // ---- TRUNK: stout, flared base, pineapple scales ---------------------------
  const t0 = root.y - 0.02 * H, t1 = H - 0.5;
  let tx0 = cols, tx1 = 0;
  for (let y = Math.floor(t0); y < rows; y++) {
    const tt = Math.max(0, (y + 0.5 - t0) / (t1 - t0));
    const flare = Math.pow(Math.max(0, tt - 0.78) / 0.22, 2);
    const half = (H * (0.055 + 0.012 * tt + 0.035 * flare));
    for (let sx = cx - half; sx <= cx + half; sx += CW) {
      const [x] = toCell(sx, y + 0.5);
      if (x < 0 || x >= cols) continue;
      const ex = cells[y][x];
      if (ex && ex.k === 'leaf' && y < root.y + 0.06 * H) continue; // crown over the trunk top
      const rel = (sx - cx) / half; // -1 left .. 1 right
      // diamond lattice of leaf-base scars: two diagonal families
      const a = (sx / CW) * 0.5 + y * 0.9, b = (sx / CW) * 0.5 - y * 0.9;
      const rim = Math.abs((((a % 4) + 4) % 4) - 2) < 0.55 || Math.abs((((b % 4) + 4) % 4) - 2) < 0.55;
      const g = rim ? (((a % 4) + 4) % 4 < 2 ? '\\' : '/') : y % 2 ? 'v' : '^';
      const col = rel > 0.45 ? 'x' : rim ? (rel < -0.1 ? 'v' : 'w') : rel < 0.1 ? 'w' : 'x';
      cells[y][x] = { k: 'bark', g: tt > 0.97 && Math.abs(rel) > 0.5 ? '^' : g, col };
      if (x < tx0) tx0 = x;
      if (x > tx1) tx1 = x;
    }
  }

  // ---- DATES: three compact clusters right under the crown -------------------
  const bundles = [];
  for (const fx of [-0.085, 0, 0.085]) {
    const sx = cx + fx * H;
    const [ax, ay] = toCell(sx, root.y + (fx === 0 ? 0.03 : 0.0) * H);
    const stemLen = Math.max(1, Math.round(0.02 * H));
    const dates = [];
    // a round cluster (the reference's big fruit), about 0.09 H across
    const R = 0.045 * H;
    for (let oy = -R; oy <= R; oy += 1) {
      for (let ox = -R / CW; ox <= R / CW; ox += 1) {
        const d = Math.hypot(ox * CW, oy) / R;
        if (d > 1) continue;
        const lit = ox * CW + oy < -R * 0.35;
        dates.push({ ox: +ox.toFixed(2), oy: +(stemLen + R + oy).toFixed(2), g: d > 0.8 ? 'o' : '●', lit });
      }
    }
    bundles.push({ ax, ay, stemLen, dates });
  }

  fronds.sort((a, b) => a.id - b.id);
  return { cells, rows, cols, bundles, fronds, trunk: { x0: tx0, x1: tx1 } };
}
