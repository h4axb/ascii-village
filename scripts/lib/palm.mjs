// ---------------------------------------------------------------------------
// DATE PALM GENERATOR — a port of the reference glyph-palm sketch.
//
// Ported faithfully, including the ORDER of every rnd() call, so a given seed
// reproduces the reference picture exactly. The one deliberate change: the
// original hardcoded several sizes in CELLS (trunk half-width 5, stem length
// 6-8, date spacing 1.7) alongside its normalised 0..1 geometry, so it only
// looked right at exactly 64 columns. Those are scaled by `s = cols/64` here,
// which is what lets the same model be baked at any grid size.
//
// Output is a static frame. The reference animates (per-frond wind sway, edge
// glyphs flickering, bundles falling on shake); the game stores sprites as
// string[], so what gets baked is one frozen moment of that.
// ---------------------------------------------------------------------------

import { mulberry32, vnoise, crop as cropShared } from './genutils.mjs';

export { mulberry32 };

// The density ramp, sparse -> dense. NOTE: `∘ ◦ ◇ ●` (U+2218, U+25E6, U+25C7,
// U+25CF) are East-Asian AMBIGUOUS width. In a CJK-aware monospace font they
// can render double-width and shear every row. They are kept because the
// reference look depends on them; ASCII_DOT below is the safe swap.
export const DOT = ['·', '∘', '◦', 'o', '+', '×', 'O', '◇', 'B', '8'];
export const ASCII_DOT = ['.', ',', ':', 'o', '+', 'x', 'O', '*', 'B', '8'];

const GREEN = ['a', 'b', 'c'];
const CURTAIN = ['d', 'e', 'f'];
const CURTAINLIT = ['g', 'h', 'i'];

// key -> hex, lifted from the reference stylesheet's :root block
export const PALETTE = {
  a: '#a8b894', b: '#7a8f6a', c: '#4f6247', // crown fronds, lit -> shadow
  d: '#a86a38', e: '#7d4a26', f: '#5a3419', // dead-frond curtain, shadow band
  g: '#e0a05a', h: '#c9803c', i: '#9a5f2a', // dead-frond curtain, sunlit band
  j: '#d9c08f', k: '#b89a68', l: '#8a7048', // trunk, lit -> shade
  y: '#88e32e', z: '#55c034', A: '#006600', // pixel / ref crown: lime, mid, deep green (the reference's own)
  m: '#f5b731', n: '#ffe07a', // dates, and their lit faces
  p: '#e8c451', // bunch stems
};


// `ascii` reaches in here only for the trunk's bark glyph, which is chosen
// during the build rather than by the ramp in render().
// `crown: 'pixel'` swaps the green head fronds for the pixel-art crown below
// (pixelCrown) — two-tone fronds with jagged hanging tips. The classic head
// loop still runs and draws its rnd() values, so the curtain, trunk and date
// bundles come out exactly as in the classic tree.
export function buildModel({ cols, rows, seed = 9, ascii = false, crown: crownStyle = 'classic', fronds: nPixel = 7, drip = 3, leaves = null, leafScale = 1.4 }) {
  const rnd = mulberry32(seed);
  const s = cols / 64;
  const crown = { x: 0.5, y: 0.11 };

  // HEAD fronds — the green crown, arcing up and outward from one point
  const headFronds = [];
  const nHead = 18;
  for (let i = 0; i < nHead; i++) {
    const t = i / (nHead - 1);
    const angle = -Math.PI * 1.02 + t * Math.PI * 1.6 + (rnd() - 0.5) * 0.06;
    const len = 0.17 + rnd() * 0.07;
    const droop = 0.35 + rnd() * 0.35;
    const width = 3 + Math.floor(rnd() * 2);
    const dir = Math.cos(angle) >= 0 ? 1 : -1;
    const curl = dir * (0.05 + rnd() * 0.05);
    // phase/amp drive the wind sway. They MUST be drawn here even though the
    // static bake ignores them: they are part of the reference's rnd()
    // sequence, and skipping them shifts every later draw — a different tree.
    const phase = rnd() * Math.PI * 2;
    const amp = 0.45 + rnd() * 0.45;
    headFronds.push({ angle, len, droop, width, curl, layer: 'head', phase, amp, id: i });
  }
  // CURTAIN — the long rust skirt of dead fronds, the tree's dominant mass
  const curtainFronds = [];
  const nCurtain = 34;
  for (let i = 0; i < nCurtain; i++) {
    const t = i / (nCurtain - 1);
    const angle = -Math.PI * 0.585 + t * Math.PI * 0.17 + (rnd() - 0.5) * 0.03;
    const len = 0.36 + rnd() * 0.1;
    const droop = 1.75 + rnd() * 0.25;
    const width = 1 + Math.floor(rnd() * 2);
    const lit = t > 0.3 && t < 0.62;
    const phase = rnd() * Math.PI * 2;
    // the sunlit middle band swings noticeably; the shadowed strands barely move
    const amp = lit ? 0.25 + rnd() * 0.25 : 0.05 + rnd() * 0.07;
    curtainFronds.push({ angle, len, droop, width, layer: 'curtain', lit, curl: 0, phase, amp, id: 100 + i });
  }

  const cells = Array.from({ length: rows }, () => Array(cols).fill(null));
  const pixel = crownStyle === 'pixel' || crownStyle === 'ref';
  for (const fr of pixel ? curtainFronds : [...headFronds, ...curtainFronds]) {
    const steps = 60;
    for (let st = 0; st <= steps; st++) {
      const u = st / steps;
      const curve = Math.pow(u, 1.6) * fr.droop;
      const lateral = fr.curl ? Math.pow(u, 1.4) * fr.curl : 0;
      const px = crown.x + Math.cos(fr.angle) * fr.len * u + lateral;
      const py = crown.y + Math.sin(fr.angle) * fr.len * u * (1 - curve * 0.3) + curve * fr.len * 0.6;
      const cx = Math.round(px * cols), cy = Math.round(py * rows);
      const w = Math.max(1, Math.round(fr.width * (1 - u * 0.7) * Math.max(s, 0.35)));
      for (let dw = -w; dw <= w; dw++) {
        const perp = fr.angle + Math.PI / 2;
        const x = cx + Math.round(Math.cos(perp) * dw * 0.5);
        const y = cy + Math.round(Math.sin(perp) * dw * 0.5);
        if (x < 0 || x >= cols || y < 0 || y >= rows) continue;
        const dens = 1 - Math.abs(dw) / (w + 0.001);
        if (dens <= 0.05) continue;
        const pal = fr.layer === 'head' ? GREEN : fr.lit ? CURTAINLIT : CURTAIN;
        const band = Math.min(pal.length - 1, Math.round((1 - dens) * (pal.length - 1)));
        const ex = cells[y][x];
        const prio = fr.layer === 'head' ? 2 : 1;
        const exPrio = ex && ex.k === 'leaf' ? (ex.layer === 'head' ? 2 : 1) : 0;
        if (!ex || prio > exPrio || (prio === exPrio && dens > ex.dens)) {
          cells[y][x] = {
            k: 'leaf', dens, col: pal[band], layer: fr.layer,
            // frond + edge are what the runtime animation needs: every cell
            // sways with ITS OWN frond, and only edge cells flicker
            frond: fr.id, edge: dens < 0.5,
            gi: Math.floor(vnoise(x * 3, y * 3, seed + fr.id) * DOT.length),
          };
        }
      }
    }
  }

  // TRUNK — short and wide, overlapping up into the curtain so the two connect
  const tcx = Math.floor(cols * crown.x);
  let curtainBottom = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = cells[y][x];
      if (c && c.k === 'leaf' && c.layer === 'curtain' && y > curtainBottom) curtainBottom = y;
    }
  }
  const trunkTop = Math.max(0, curtainBottom - Math.round(6 * s));
  const trunkH = Math.max(Math.round(4 * s), Math.round((rows - trunkTop) * 0.25));
  const trunkBottom = Math.min(rows, trunkTop + trunkH);
  let tx0 = cols, tx1 = 0;
  for (let y = trunkTop; y < trunkBottom; y++) {
    const tt = (y - trunkTop) / Math.max(1, trunkBottom - trunkTop);
    const halfW = Math.max(1, Math.round((5 + tt * 2.5) * s));
    const lean = Math.round(Math.sin(tt) * 1.2 * s);
    for (let w = -halfW; w <= halfW; w++) {
      const x = tcx + w + lean;
      if (x < 0 || x >= cols) continue;
      if (y < curtainBottom && cells[y][x]) continue;
      const frac = Math.abs(w) / halfW;
      // `¦` is Latin-1, not ASCII, and shares the double-width risk — so the
      // ascii bake swaps it for a plain pipe.
      const barkG = y % 2 === 0 ? (ascii ? '|' : '¦') : ':';
      cells[y][x] = { k: 'bark', g: barkG, col: frac > 0.72 ? 'l' : w < 0 ? 'j' : 'k' };
      if (x < tx0) tx0 = x;
      if (x > tx1) tx1 = x;
    }
  }

  // DATE BUNDLES — grape-bunch clusters on visible stems from the crown.
  // These are the tree's default attach points and stay put — the left/right
  // spread on drop is done by the FALL itself (palmAnim.ts's palmFrame),
  // which drifts each bundle sideways as it falls rather than straight down,
  // so it lands clear of the trunk without moving where it hangs from.
  const bundles = [];
  for (const [ax, ay] of [[0.41, crown.y + 0.02], [0.52, crown.y + 0.03], [0.61, crown.y + 0.02]]) {
    const stemLen = Math.max(1, Math.round((6 + Math.floor(rnd() * 3)) * s));
    const dates = [];
    const nRows = 6 + Math.floor(rnd() * 2);
    for (let r = 0; r < nRows; r++) {
      const rowT = r / (nRows - 1);
      const perRow = Math.max(1, Math.round((1 - rowT) * 4.5) + 1);
      const rowY = stemLen + (r * 1.6 + rnd() * 0.4) * Math.max(s, 0.4);
      for (let k = 0; k < perRow; k++) {
        const ox = ((k - (perRow - 1) / 2) * 1.7 + (rnd() - 0.5) * 0.5) * Math.max(s, 0.4);
        dates.push({ ox, oy: rowY, g: rnd() < 0.5 ? '●' : 'o', lit: rnd() < 0.4 });
      }
    }
    bundles.push({ ax: Math.floor(ax * cols), ay: Math.floor(ay * rows), stemLen, dates });
  }

  if (crownStyle === 'ref') {
    const M = { cells, rows, cols, bundles, fronds: curtainFronds, trunk: { x0: tx0, x1: tx1 } };
    const head = refCrown(M, leaves, { crown, k: leafScale, seed });
    return { ...M, fronds: [...head, ...curtainFronds] };
  }
  const head = pixel ? pixelCrown(cells, { cols, rows, seed, crown, n: nPixel, drip }) : headFronds;
  return { cells, rows, cols, bundles, fronds: [...head, ...curtainFronds], trunk: { x0: tx0, x1: tx1 } };
}

// ---------------------------------------------------------------------------
// REF CROWN — stamps a traced pixel map of leaves (scripts/data/palm-leaves-ref.txt:
// L lime, D deep green) onto the tree, its attach point on the crown. Every
// reference pixel becomes a square block of k glyph columns (k*0.6 rows), so
// the leaf SHAPES are exactly the reference's. Rows are added on top when the
// leaves reach above the grid (the bundles move down with everything else).
// Leaves are split into fronds by direction from the attach point, so each
// sways on its own.
// ---------------------------------------------------------------------------
export function parseLeaves(text) {
  const lines = text.split('\n');
  const m = lines.find((l) => l.startsWith('# attach'))?.match(/attach ([\d.]+) ([\d.]+)/);
  const map = lines.filter((l) => l && !l.startsWith('#'));
  return { map, ax: m ? +m[1] : map[0].length / 2, ay: m ? +m[2] : map.length / 2 };
}
function refCrown(M, leaves, { crown, k, seed }) {
  const { map, ax, ay } = leaves;
  const W = map[0].length, Hh = map.length;
  const kr = k * CW; // rows per reference pixel (square pixels on screen)
  const cx = crown.x * M.cols, cy = crown.y * M.rows; // attach, in cells
  const top = Math.floor(cy - ay * kr);
  if (top < 0) {
    const pad = -top;
    for (let i = 0; i < pad; i++) M.cells.unshift(Array(M.cols).fill(null));
    M.rows += pad;
    for (const b of M.bundles) b.ay += pad;
  }
  const oy = cy + Math.max(0, -top); // attach row after padding
  const at = (px, py) => (py >= 0 && py < Hh && px >= 0 && px < W ? map[py][px] : '.');
  const SECT = 6;
  const sectorOf = (px, py) => {
    const ang = Math.atan2(px + 0.5 - ax, -(py + 0.5 - ay)); // 0 up, ±PI down
    return Math.max(0, Math.min(SECT - 1, Math.floor(((ang + Math.PI) / (2 * Math.PI)) * SECT)));
  };
  const x0 = Math.floor(cx - ax * k), x1 = Math.ceil(cx + (W - ax) * k);
  const y0 = Math.floor(oy - ay * kr), y1 = Math.ceil(oy + (Hh - ay) * kr);
  for (let y = Math.max(0, y0); y < Math.min(M.rows, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(M.cols, x1); x++) {
      const px = Math.floor(ax + (x + 0.5 - cx) / k);
      const py = Math.floor(ay + (y + 0.5 - oy) / kr);
      const c = at(px, py);
      if (c !== 'L' && c !== 'D') continue;
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => at(px + dx, py + dy) === '.').length;
      const gi = Math.max(0, Math.min(9, (c === 'D' ? 8 : 7) - open * 2 + Math.round((vnoise(x * 3, y * 3, seed) - 0.5) * 2)));
      M.cells[y][x] = { k: 'leaf', layer: 'head', frond: sectorOf(px, py), col: c === 'L' ? 'y' : 'A', gi, dens: 1, edge: open > 0 };
    }
  }
  const rnd = mulberry32(seed + 202);
  return Array.from({ length: SECT }, (_, id) => ({ id, layer: 'head', phase: rnd() * Math.PI * 2, amp: 0.35 + rnd() * 0.35 }));
}

// ---------------------------------------------------------------------------
// PIXEL CROWN — the green fronds after the pixel-art palm reference: a few
// broad fronds from one point, the top fringe lime, the underside deep green,
// jagged leaflet tips hanging straight down from the lower edge, tips bowing
// down. No outline. Geometry in screen units (a cell is 0.6 as wide as tall).
// Drawn over the curtain; returns the fronds (ids 0..n-1) for the sway.
// ---------------------------------------------------------------------------
const CW = 0.6;
function pixelCrown(cells, { cols, rows, seed, crown, n, drip }) {
  const rnd = mulberry32(seed + 101);
  const C = { x: crown.x * cols * CW, y: crown.y * rows };
  // angle from straight up (deg), length and droop as fractions of the height
  const defs7 = [
    [-115, 0.19, 0.55], [115, 0.19, 0.55],
    [-84, 0.23, 0.5], [84, 0.23, 0.5],
    [-48, 0.17, 0.4], [48, 0.17, 0.4],
    [-6, 0.09, 0.25],
  ];
  const defs = n === 6 ? defs7.filter((_, i) => i !== 6).map((d, i) => (i >= 4 ? [d[0] * 0.75, d[1] * 1.05, d[2]] : d)) : defs7;
  const fronds = [];
  defs.forEach(([deg, lenF, droopF], id) => {
    const a = ((deg + (rnd() - 0.5) * 8) * Math.PI) / 180;
    const len = rows * lenF * (0.94 + rnd() * 0.12);
    const droop = droopF + (rnd() - 0.5) * 0.08;
    const dx = Math.sin(a), dy = -Math.cos(a);
    const at = (u) => ({ x: C.x + dx * len * u, y: C.y + dy * len * u + droop * len * u * u });
    const maxHalf = rows * 0.034;
    const put = (sx, sy, cell) => {
      const x = Math.floor(sx / CW), y = Math.floor(sy);
      if (x < 0 || x >= cols || y < 0 || y >= rows) return;
      cells[y][x] = { k: 'leaf', layer: 'head', frond: id, ...cell };
    };
    const steps = Math.ceil(len * 4);
    for (let st = 0; st <= steps; st++) {
      const u = st / steps;
      const p = at(u), q = at(Math.min(1, u + 0.01));
      let tx = q.x - p.x, ty = q.y - p.y;
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl; ty /= tl;
      // the normal that points UP is the frond's top side
      let nx = -ty, ny = tx;
      if (ny > 0) { nx = -nx; ny = -ny; }
      const half = maxHalf * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08 + 0.04)), 0.6) * (1 - 0.25 * u);
      for (let o = -half; o <= half + 0.01; o += 0.3) {
        const e = Math.abs(o) / Math.max(half, 0.01); // 0 midrib .. 1 edge
        const top = o > 0;
        const col = top ? (e > 0.3 ? 'y' : 'z') : e < 0.25 ? 'z' : 'A';
        const gi = Math.max(0, Math.min(9, Math.round(8 - e * 5 + (vnoise(st, o * 3, seed + id) - 0.5) * 3)));
        put(p.x + nx * o, p.y + ny * o, { col, gi, dens: 1 - e, edge: e > 0.7 });
      }
      // jagged leaflet tips hanging from the underside, every other step
      if (u > 0.18 && st % 3 === 0 && drip > 0) {
        const bx = p.x - nx * half, by = p.y - ny * half;
        const k = 1 + Math.floor(rnd() * drip * (0.4 + 0.6 * Math.sin(Math.PI * u)));
        for (let i = 1; i <= k; i++) put(bx + tx * 0.2 * i, by + i, { col: 'A', gi: Math.max(1, 5 - i), dens: 0.3, edge: true });
      }
    }
    fronds.push({ id, angle: a, len, layer: 'head', phase: rnd() * Math.PI * 2, amp: 0.4 + rnd() * 0.4 });
  });
  return fronds;
}

// ---------------------------------------------------------------------------
// ANIMATION PAYLOAD — everything the runtime needs to redraw a frame itself.
//
// The static bake is one flattened picture; to sway and flicker, the client has
// to know which frond each cell belongs to, its un-flickered glyph index, and
// whether it's an edge cell. Shipping that as PARALLEL CHARACTER GRIDS (one
// char per cell) keeps it to a few KB instead of an object per cell — and the
// bundles ship separately, because the animation has to lift them off the tree
// and drop them.
// ---------------------------------------------------------------------------
const FROND_KEY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toAnim(M, crops, ascii = false) {
  const ramp = ascii ? ASCII_DOT : DOT;
  const { cells, rows, cols, fronds } = M;
  const { dx, dy, w, h } = crops;
  const order = fronds.map((f) => f.id);
  const at = (x, y) => (cells[y + dy] ? cells[y + dy][x + dx] : null);
  const grid = (fn) =>
    Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => fn(at(x, y), x, y)).join(''));

  return {
    ramp,
    // base (tree only, no date bundles) — the animation overlays bundles itself
    base: grid((c) => (c ? (c.k === 'bark' ? c.g : c.g ?? ramp[c.gi % ramp.length]) : ' ')),
    baseColors: grid((c) => (c ? c.col : '.')),
    gi: grid((c) => (c && c.k === 'leaf' ? String(c.gi % 10) : ' ')),
    frond: grid((c) => {
      if (!c || c.k !== 'leaf') return ' ';
      const i = order.indexOf(c.frond);
      return i >= 0 && i < FROND_KEY.length ? FROND_KEY[i] : ' ';
    }),
    edge: grid((c) => (c && c.k === 'leaf' && c.edge ? '1' : '0')),
    fronds: fronds.map((f) => ({ phase: +f.phase.toFixed(4), amp: +f.amp.toFixed(4) })),
    bundles: M.bundles.map((b) => ({
      ax: b.ax - dx,
      ay: b.ay - dy,
      stemLen: b.stemLen,
      dates: b.dates.map((d) => ({
        ox: +d.ox.toFixed(3), oy: +d.oy.toFixed(3),
        g: ascii && d.g === '●' ? '@' : d.g, lit: d.lit,
      })),
    })),
    frondKey: FROND_KEY,
    rows, cols,
  };
}

// Flatten the model plus its date overlay into a grid of {g, col, solid}.
// `solid` marks the collision mask: trunk bark and the hanging date bundles
// (stem + fruit) are solid, crown leaves are not — see toSolidMask() below
// and world.ts's entityBlocksTile, which reads it so the player can walk
// through the canopy but still bumps the trunk and any dangling bunch.
export function render(M, ascii = false) {
  const ramp = ascii ? ASCII_DOT : DOT;
  const { cells, rows, cols, bundles } = M;
  const out = Array.from({ length: rows }, () => Array(cols).fill(null));
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const c = cells[y][x];
      if (c) out[y][x] = { g: c.k === 'bark' ? c.g : c.g ?? ramp[c.gi % ramp.length], col: c.col, solid: c.k === 'bark' };
    }
  }
  for (const b of bundles) {
    const bx = b.ax;
    for (let i = 0; i < b.stemLen; i++) {
      const y = b.ay + i;
      if (y >= 0 && y < rows && bx >= 0 && bx < cols) out[y][bx] = { g: '|', col: 'p', solid: true };
    }
    const clusterY = b.ay + b.stemLen;
    const spineBottom = Math.max(...b.dates.map((d) => d.oy));
    for (let i = 0; i <= spineBottom - b.stemLen; i++) {
      const y = Math.round(clusterY + i - 0.5);
      if (y >= 0 && y < rows && bx >= 0 && bx < cols && !out[y][bx]) out[y][bx] = { g: '|', col: 'p', solid: true };
    }
    for (const d of b.dates) {
      const x = Math.round(bx + d.ox), y = Math.round(clusterY + d.oy - b.stemLen);
      if (x >= 0 && x < cols && y >= 0 && y < rows) {
        out[y][x] = { g: ascii && d.g === '●' ? '@' : d.g, col: d.lit ? 'n' : 'm', solid: true };
      }
    }
  }
  return out;
}

// crop() re-exported from genutils.mjs. Trims blank border rows/cols so the
// sprite is only as large as the tree; the trunk range needs the same shift
// it reports.
export const crop = cropShared;

// One date bundle on its own, as a standalone sprite — this is what a shaken
// palm leaves lying on the ground. Generated from the SAME bundle data the
// animation drops, so the thing that lands and the thing you pick up are the
// same object drawn the same way.
export function toBunch(M, idx = 0, ascii = false) {
  const b = M.bundles[idx];
  const W = 32, H = 28, cx = 16, cy = 2;
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const spineBottom = Math.max(...b.dates.map((d) => d.oy));
  for (let s = 0; s <= spineBottom - b.stemLen; s++) {
    const y = Math.round(cy + s);
    if (g[y]) g[y][cx] = { g: '|', col: 'p' };
  }
  for (const d of b.dates) {
    const x = Math.round(cx + d.ox), y = Math.round(cy + d.oy - b.stemLen);
    if (g[y] && x >= 0 && x < W) {
      g[y][x] = { g: ascii && d.g === '●' ? '@' : d.g, col: d.lit ? 'n' : 'm' };
    }
  }
  return toSprite(crop(g).grid);
}

// Grid -> the two parallel string[] the game's ColoredSprite consumes. Rows are
// padded to one rectangle so every colours row aligns with its art row exactly.
export function toSprite(grid) {
  const w = Math.max(...grid.map((r) => r.length));
  return {
    sprite: grid.map((r) => Array.from({ length: w }, (_, x) => (r[x] ? r[x].g : ' ')).join('')),
    colors: grid.map((r) => Array.from({ length: w }, (_, x) => (r[x] ? r[x].col : '.')).join('')),
  };
}

// Grid -> a collision mask, same shape/crop as sprite: a glyph only where
// render() marked the cell solid (trunk bark + date bundles), blank
// everywhere else (crown leaves) even though the sprite draws something
// there. world.ts's entityBlocksTile reads this instead of the sprite for
// any entity that has one.
export function toSolidMask(grid) {
  const w = Math.max(...grid.map((r) => r.length));
  return grid.map((r) => Array.from({ length: w }, (_, x) => (r[x]?.solid ? '#' : ' ')).join(''));
}
