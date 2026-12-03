// ---------------------------------------------------------------------------
// CHIBI PALM — broad-leaf cartoon palm, form and proportions of the chibi
// palm drawing (measured on the reference, fractions of the whole height H,
// x from the centre line, y from the top):
//   7 broad leaves fanning from one point at (0, 0.35):
//     top            -> (-0.04, 0.00)   back-top-right -> (0.11, 0.03)
//     upper left     -> (-0.43, 0.11)   upper right    -> (0.42, 0.17)
//     lower left     -> (-0.46, 0.52)   lower right    -> (0.40, 0.48)
//     front "heart" leaf hanging down   -> (0.00, 0.54), the broadest
//   round fruit just under the crown, 0.09 H each, at about 0.47-0.59 H
//   trunk 0.45 -> 1.0 H, 0.10 H wide at the top, 0.16 H at the jagged base,
//   light diagonal bands winding round it
// Size in the game: between the player and the house (about 18 ground
// pixels tall), drawn at scale 1/3. No dark outline: shade is a darker tone
// of the same hue, the leaf's midrib a lighter one.
//
// Same model shape as buildModel() in palm.mjs, so toAnim/render/toBunch and
// the runtime sway, flicker and date fall work unchanged (one frond per leaf).
// ---------------------------------------------------------------------------

import { mulberry32, vnoise } from './genutils.mjs';

export const CHIBI_PALETTES = {
  // game greens, a touch warmer than the reference so it sits on the grass
  game: { q: '#c6f0a0', r: '#86c95f', s: '#64ad4f', t: '#4b8f47', u: '#3a7742', v: '#d79a63', w: '#b0704a', x: '#8a5538' },
  // the reference's teal greens and red-brown trunk
  ref: { q: '#9fe6c0', r: '#45b58a', s: '#319a74', t: '#257d61', u: '#1d6a54', v: '#c47b62', w: '#9c5548', x: '#7c4239' },
};

const CW = 0.6;

export function buildChibiModel({ rows = 32, seed = 9, style = 'veins', colors = 'game' } = {}) {
  const rnd = mulberry32(seed);
  const H = rows;
  const cols = Math.ceil((1.0 * H) / CW) + 2;
  const cells = Array.from({ length: rows }, () => Array(cols).fill(null));
  const cx = (cols * CW) / 2;
  const P = (fx, fy) => ({ x: cx + fx * H, y: fy * H });
  const toCell = (sx, sy) => [Math.floor(sx / CW), Math.floor(sy)];
  const put = (sx, sy, cell, prio) => {
    const [x, y] = toCell(sx, sy);
    if (x < 0 || x >= cols || y < 0 || y >= rows) return;
    const ex = cells[y][x];
    if (ex && ex.prio > prio) return;
    cells[y][x] = { ...cell, prio };
  };

  // ---- LEAVES (back to front) ---------------------------------------------
  const base = { fx: 0, fy: 0.36 };
  const j = () => (rnd() - 0.5) * 0.03;
  const leaves = [
    { tip: [0.13 + j(), 0.03], w: 0.17, bend: -0.04, back: true },
    { tip: [-0.43 + j(), 0.11 + j()], w: 0.21, bend: -0.06 },
    { tip: [0.42 + j(), 0.17 + j()], w: 0.21, bend: 0.06 },
    { tip: [-0.04 + j(), 0.0], w: 0.2, bend: 0.03 },
    { tip: [-0.46 + j(), 0.52 + j()], w: 0.18, bend: 0.05, low: true },
    { tip: [0.4 + j(), 0.48 + j()], w: 0.18, bend: -0.05, low: true },
    { tip: [0.0, 0.56], w: 0.3, bend: 0, front: true, from: [0, 0.3] },
  ];
  const fronds = [];
  leaves.forEach((L, id) => {
    const prio = id + 1;
    const b0 = P(...(L.from ?? [base.fx, base.fy]));
    const t1 = P(...L.tip);
    let dx = t1.x - b0.x, dy = t1.y - b0.y;
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    const nx = -dy, ny = dx; // normal
    const bend = L.bend * H; // the leaf arches: midrib bows sideways
    const steps = Math.ceil(len * 4);
    for (let st = 0; st <= steps; st++) {
      const u = st / steps;
      const bow = Math.sin(Math.PI * u) * bend;
      const mx = b0.x + dx * len * u + nx * bow;
      const my = b0.y + dy * len * u + ny * bow;
      // broad leaf: widest a little past the middle, round shoulder, pointed tip
      const prof = L.front ? Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.15)), 0.5) : Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)), 0.5) * (1 - 0.2 * u);
      const half = (L.w * H * prof) / 2;
      for (let o = -half; o <= half; o += 0.3) {
        const side = o < 0 ? -1 : 1; // which half of the leaf
        const e = Math.abs(o) / Math.max(half, 0.01); // 0 midrib, 1 edge
        // a couple of notches in the edge, like the reference's cuts
        if (!L.front && e > 0.8 && Math.abs(Math.sin(u * 9 + id)) < 0.08) continue;
        const sx = mx + nx * o, sy = my + ny * o;
        // which side faces up: that half is lit
        const upSide = ny * side < 0;
        let col = L.back ? (upSide ? 't' : 'u') : L.low ? (upSide ? 's' : 't') : upSide ? 'r' : 's';
        if (L.front) col = upSide || e < 0.5 ? 'r' : 's';
        let gi = Math.max(0, Math.min(9, Math.round(8 - e * 5 + (vnoise(sx * 3, sy * 3, seed + id) - 0.5) * 3)));
        let g;
        if (e < 0.12 && u < 0.92) {
          col = L.back ? 's' : 'q'; // midrib
          g = style === 'dots' ? undefined : Math.abs(dx) > Math.abs(dy) * 1.7 ? '-' : dx * dy > 0 ? '\\' : dy === 0 ? '-' : Math.abs(dx) < 0.3 ? '|' : '/';
        } else if (style === 'veins') {
          // side veins: strokes swept toward the tip, every few steps
          const vein = Math.abs(((u * len) / 1.6 - e * 0.9) % 1) < 0.22;
          if (vein) {
            const vx = dx + nx * side * 0.9, vy = dy + ny * side * 0.9;
            g = Math.abs(vx) > Math.abs(vy) * 1.7 ? '-' : Math.abs(vy) > Math.abs(vx) * 1.7 ? '|' : vx * vy > 0 ? '\\' : '/';
            col = col === 'r' ? 'q' : col === 's' ? 'r' : 's';
          } else {
            g = e > 0.85 ? '·' : '∘';
          }
        }
        put(sx, sy, { k: 'leaf', frond: id, col, gi, g, edge: e > 0.7, dens: 1 - e }, prio + (L.front ? 20 : 0));
      }
    }
    fronds.push({ id, phase: rnd() * Math.PI * 2, amp: L.front ? 0.2 : L.back ? 0.3 : 0.5 });
  });

  // ---- TRUNK: tapered, slight bow, light bands winding round it --------------
  const ty0 = 0.42 * H, ty1 = H;
  let tx0 = cols, tx1 = 0;
  for (let y = Math.floor(ty0); y < rows; y++) {
    const tt = (y + 0.5 - ty0) / (ty1 - ty0);
    const half = H * (0.05 + 0.025 * tt + 0.03 * Math.pow(Math.max(0, tt - 0.85) / 0.15, 2));
    const off = -0.03 * H * Math.sin(Math.PI * tt * 0.9); // the reference bows a little left
    for (let sx = cx + off - half; sx <= cx + off + half; sx += CW) {
      const [x] = toCell(sx, y + 0.5);
      if (x < 0 || x >= cols) continue;
      if (cells[y][x] && cells[y][x].k === 'leaf') continue;
      const rel = (sx - (cx + off)) / half;
      const band = Math.abs((((rel * 0.9 + (y + 0.5) / (0.09 * H)) % 1) + 1) % 1 - 0.5) < 0.14;
      const baseRow = tt > 0.95;
      const g = baseRow ? (Math.abs(rel) > 0.4 ? '^' : 'v') : band ? '/' : rel < -0.3 ? '(' : rel > 0.3 ? ')' : '|';
      const col = band || (baseRow && Math.abs(rel) > 0.4) ? 'v' : rel > 0.35 ? 'x' : 'w';
      cells[y][x] = { k: 'bark', g, col };
      if (x < tx0) tx0 = x;
      if (x > tx1) tx1 = x;
    }
  }

  // ---- FRUIT: three round clusters just under the crown ------------------------
  const bundles = [];
  for (const [fx, fy] of [[-0.12, 0.42], [0.12, 0.42], [0.0, 0.47]]) {
    const R = 0.06 * H;
    const a = P(fx, fy);
    const [ax, ay] = toCell(a.x, a.y);
    const stemLen = 1;
    const dates = [];
    for (let oy = -R; oy <= R; oy += 1) {
      for (let ox = -R / CW; ox <= R / CW; ox += 1) {
        const d = Math.hypot(ox * CW, oy) / R;
        if (d > 1.05) continue;
        dates.push({ ox: +ox.toFixed(2), oy: +(stemLen + R + oy).toFixed(2), g: d > 0.75 ? 'o' : '●', lit: ox * CW + oy < -R * 0.2 });
      }
    }
    bundles.push({ ax, ay, stemLen, dates });
  }

  return { cells, rows, cols, bundles, fronds, trunk: { x0: tx0, x1: tx1 } };
}
