#!/usr/bin/env node
// Grass transition for an environment asset that stands on the meadow
// (docs/ArtStyleGuide.md §0a "Grounding"): grows filled grass blades in
// front of the asset's foot, so it stands IN the grass instead of on it.
//
//   node scripts/grass-transition.mjs <asset.json> [out.json] [--height <ground squares>] [--spread <ground squares>] [--density <0..1>] [--seed <n>] [--pxw <cells>] [--pxh <rows>] [--scale <s>] [--skip <a-b,...>] [--tones grass|meadow] [--clump <0..1>]
//
// - The foot: every cell column that has a drawn cell in the asset's bottom
//   rows (legs, a base, posts). Blades stand densest in front of it and
//   thin out over `spread` to each side; gaps between feet stay mostly open.
// - Blades: one cell wide, 1..height tall, rooted on the bottom row: a dark
//   root, a mid body and a lit tip (light from the upper left, the shared
//   meadow greens). They are filled cells (`bg` + matching colour key, no
//   glyph), so they read at every scale and the renderer keeps them as is.
// - Sizes are in ground squares and converted with the asset's `scale`, so
//   a bench (0.17) and the house (0.36) get grass of the same real size.
// - The grid is unchanged (same rows and columns; blades are clipped to it),
//   so colliders painted in world.json stay valid.
// - Idempotent: blades from an earlier run (palette keys listed in
//   `generated.grass`) are removed first and the cells they covered
//   (`generated.grassUnder`) restored.
import fs from 'node:fs';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  if (i < 0) return def;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const heightSq = +opt('height', 1.0);
const spreadSq = +opt('spread', 0.7);
const density = +opt('density', 0.85);
const seed = +opt('seed', 1);
const pxw = Math.max(1, +opt('pxw', 1)); // blade width in cells (one art pixel)
const pxh = Math.max(1, +opt('pxh', 1)); // height step in rows
// columns kept free of blades (a doorway, a stair): "a-b,c-d" in cells
const skip = String(opt('skip', '')).split(',').filter(Boolean).map((r) => r.split('-').map(Number));
const skipped = (x) => skip.some(([a, b]) => x >= a && x <= (b ?? a));
const toneName = opt('tones', 'grass');
// 0 = even blades; up to 1 = clumps: tall tufts, low stretches and gaps,
// different on each side (a smooth noise along the foot)
const clump = Math.max(0, Math.min(1, +opt('clump', 0)));
const scaleOpt = opt('scale', undefined); // for an asset without its own `scale` (the house: 0.36 in src/assets.ts)
const [inp, out = inp] = args;
if (!inp) {
  console.error('usage: node scripts/grass-transition.mjs <asset.json> [out.json] [--height 1] [--spread 0.7] [--density 0.85] [--seed 1]');
  process.exit(1);
}

// the default tones: the island's grass; --tones meadow for an asset that
// stands in the lighter meadow (the house): one step round the meadow's own
const TONES = {
  grass: { root: '#5f8a48', body: '#739c50', tip: '#8fb662' },
  meadow: { root: '#86a05a', body: '#97b265', tip: '#b2c982' },
};
const GRASS = TONES[toneName] ?? TONES.grass;

const a = JSON.parse(fs.readFileSync(inp, 'utf8'));
const H = a.sprite.length;
const W = Math.max(...a.sprite.map((r) => [...r].length), ...a.colors.map((r) => r.length));
const scale = scaleOpt !== undefined ? +scaleOpt : a.scale ?? 1;
const grid = (rows, fill) => Array.from({ length: H }, (_, y) => [...(rows?.[y] ?? '')].concat(Array(W).fill(fill)).slice(0, W));
const sprite = grid(a.sprite, ' ');
const colors = grid(a.colors, '.');
const bg = grid(a.bg, '.');
const palette = { ...a.palette };

// 1. remove an earlier run's blades
//    (and restore the cells they covered, kept in generated.grassUnder)
const old = new Set(a.generated?.grass ?? '');
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++)
    if (old.has(bg[y][x])) {
      sprite[y][x] = ' ';
      colors[y][x] = '.';
      bg[y][x] = '.';
    }
for (const [x, y, ch, c, b] of a.generated?.grassUnder ?? []) {
  sprite[y][x] = ch;
  colors[y][x] = c;
  bg[y][x] = b;
}
for (const k of old) delete palette[k];
const under = [];

// 2. the foot
const drawn = (x, y) => sprite[y][x] !== ' ' || (bg[y][x] !== '.' && bg[y][x] !== ' ');
let bottom = H - 1;
while (bottom > 0 && !sprite[bottom].some((_, x) => drawn(x, bottom))) bottom--;
// cells in a glyph row are 1 tall, `charW / lineH` (≈ 0.5) wide relative
// to a ground square's sides: rows = squares / scale, cells = 2 x that
const rowsPerSq = 1 / scale;
const cellsPerSq = 2 / scale;
// the foot: columns whose lowest drawn cell lies within `band` of the
// asset's bottom (legs, a wall's base, posts, a stair) — not the eaves or a
// seat higher up; each foot column's own lowest row is its ground line
const band = Math.max(2, Math.round(0.9 * rowsPerSq));
const low = Array(W).fill(-1);
for (let x = 0; x < W; x++) for (let y = bottom; y >= 0 && low[x] < 0; y--) if (drawn(x, y)) low[x] = y;
const foot = low.map((y) => y >= 0 && y > bottom - band);
// distance (in cells) of each column to the nearest foot column, and that
// column's ground line (blades beside a foot root on the same line)
const near = foot.map((_, x) => {
  let d = Infinity, at = -1;
  for (let i = 0; i < W; i++) if (foot[i] && Math.abs(i - x) < d) (d = Math.abs(i - x)), (at = i);
  return { d, base: at >= 0 ? low[at] : bottom };
});
const dist = near.map((n) => n.d);

// 3. new palette keys for the blades
// any one character but '.' and ' ' can be a key: after the letters and
// digits, punctuation (the house uses all 62 letters and digits)
const free = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&*+-:;<=>?@^_~'].filter((k) => !(k in palette));
const keyOf = {};
for (const [role, hex] of Object.entries(GRASS)) {
  const k = free.shift();
  palette[k] = hex;
  keyOf[role] = k;
}

// 4. grow the blades
const rnd = (x, s) => ((Math.imul(x + 0x9e37 + seed * 977, 0x27d4eb2d) ^ Math.imul(s + 0x7f4a, 0x165667b1)) >>> 0) / 4294967296;
const maxRows = Math.max(1, Math.round(heightSq * rowsPerSq));
const spread = spreadSq * cellsPerSq;
let blades = 0;
// a blade is one art pixel: pxw cells wide, its height in steps of pxh rows
// (1 x 1 for a fine asset; the bench at the flower's pixel size: 6 x 3)
const maxU = Math.max(1, Math.round(maxRows / pxh));
for (let x0 = 0, u = 0; x0 < W; x0 += pxw, u++) {
  let d = Infinity, xb = x0;
  for (let x = x0; x < Math.min(W, x0 + pxw); x++) if (dist[x] < d) (d = dist[x]), (xb = x);
  if (d > spread) continue;
  if (skipped(x0) || skipped(Math.min(W, x0 + pxw) - 1)) continue;
  const t = d / Math.max(1, spread); // 0 at the foot, 1 at the edge
  // in front of the foot itself no gaps (a leg must not show through as a
  // thin brown stripe between blades); beside it gaps grow outward
  // clumps: a smooth noise along the foot, about a ground square per wave
  const wave = (() => {
    const p = x0 / (cellsPerSq * 1.3);
    const i0 = Math.floor(p), f = p - i0, sm = f * f * (3 - 2 * f);
    return rnd(i0, 7) * (1 - sm) + rnd(i0 + 1, 7) * sm; // 0..1
  })();
  const cl = 1 - clump + clump * (0.15 + wave * 1.1); // height factor
  if (clump && wave < 0.28 && rnd(u, 9) < clump * (0.85 - wave * 2)) continue; // a bare stretch
  if (d > 0 && rnd(u, 1) > density * (1 - t * 0.8) * (clump ? 0.6 + wave * 0.6 : 1)) continue;
  // tall in front of the foot, short outside; neighbours alternate so the
  // top edge is spiky, not a flat band
  const h = Math.round(maxU * (0.95 - t * 0.7) + (u % 2 ? 0.5 : -0.5) * maxU * 0.3 + (rnd(u, 2) - 0.5) * maxU * 0.4);
  const hU = Math.max(d === 0 && !clump ? Math.ceil(maxU * 0.6) : 1, Math.min(maxU, Math.round(h * cl)));
  const base = near[xb].base;
  for (let k = 0; k < hU * pxh; k++) {
    const y = base - k;
    if (y < 0) break;
    const step = Math.floor(k / pxh);
    const role = hU === 1 ? 'body' : step === hU - 1 ? 'tip' : step === 0 ? 'root' : 'body';
    for (let x = x0; x < Math.min(W, x0 + pxw); x++) {
      if (drawn(x, y)) under.push([x, y, sprite[y][x], colors[y][x], bg[y][x]]);
      sprite[y][x] = ' ';
      colors[y][x] = keyOf[role];
      bg[y][x] = keyOf[role];
    }
  }
  blades++;
}

// 5. write
a.palette = palette;
a.sprite = sprite.map((r) => r.join(''));
a.colors = colors.map((r) => r.join(''));
a.bg = bg.map((r) => r.join(''));
a.generated = { ...(a.generated ?? {}), grass: Object.values(keyOf).join(''), grassUnder: under };
fs.writeFileSync(out, JSON.stringify(a, null, 2) + '\n');
console.log(`${out}: ${blades} blades, up to ${maxRows} rows, foot ${foot.filter(Boolean).length} cells, keys ${a.generated.grass}`);
