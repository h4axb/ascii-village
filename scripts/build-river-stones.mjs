// Flat round stones, no outline: on the river's bed beside and under the bridge
// (src/data/assets/river-stones-*.json), seen only as soft shadows through the
// water, which moves over them (`sunk`, src/assets.ts); and half buried in the
// sand at the bridge's ends (shore-stones-*.json), in the sand's own tones.
// Together they lead from the sand into the river.
// One pixel is half a ground square (5 x 3 characters at scale .1), as in the
// stone bridge.
// Run: node scripts/build-river-stones.mjs
import { writeFileSync } from 'node:fs';

const CX = 5, CY = 3;
// the lit back, the body, its deep side; and the same by the bridge
const PALETTE = {
  a: '#4fa0ae', b: '#358698', c: '#276f85', d: '#358698', e: '#276f85', f: '#1d5b72',
  g: '#e8cb9d', h: '#d3b184', i: '#b8966c', // in the sand
};
// [x, y, half width, half height (ground squares), tilt, tones if not the open water's]
const NEAR = 'def', SAND = 'ghi';
const BEDS = [
  ['river-stones-1', 'River stones (left)', 12, 11, [
    [7, 8.4, 2.3, 1.4, -0.25], [9.4, 5, 2, 1.2, 0.2, NEAR],
  ]],
  ['river-stones-2', 'River stones (right)', 14, 15, [
    [7.2, 8.7, 2.6, 1.6, -0.2], [2.9, 7.6, 1.8, 1.05, 0.2, NEAR], [11.2, 6, 1.6, 0.95, 0.1], [7.7, 12, 1.5, 0.95, 0.15], [3.6, 11.4, 1.1, 0.75, 0, NEAR],
    [7.4, 5.2, 1.3, 0.7, 0.1], [9.6, 2.4, 1.1, 0.7, 0],
  ]],
  ['shore-stones-1', 'Shore stones (left)', 9, 8, [[4.4, 4.6, 1.2, 0.7, -0.4, SAND], [6.6, 2.8, 0.9, 0.55, 0, SAND], [2, 6.8, 0.9, 0.55, 0, SAND]]],
  ['shore-stones-2', 'Shore stones (right)', 8, 9, [
    [2.6, 3, 1.1, 0.7, 0, SAND], [6.1, 3.2, 1.2, 0.8, -0.15, SAND], [4.5, 5.2, 1.1, 0.7, 0.1, SAND], [4, 7, 0.8, 0.55, 0, SAND],
  ]],
  ['shore-stones-3', 'Shore stones (lower left)', 10, 11, [[4.6, 6.6, 1.4, 0.85, -0.15, SAND], [2.2, 5, 0.95, 0.6, 0, SAND], [4.2, 2.4, 1, 0.6, 0.1, SAND], [6.6, 8.6, 0.95, 0.6, 0, SAND]]],
  ['shore-stones-4', 'Shore stones (lower right)', 8, 9, [[3.3, 4.1, 1.15, 0.7, -0.1, SAND], [4.5, 1.9, 0.9, 0.55, 0, SAND], [2, 6.7, 0.9, 0.55, 0, SAND]]],
  ['shore-stones-5', 'Shore stones (by the rock)', 5, 11, [[1.6, 3.5, 0.85, 0.55, 0, SAND], [1.4, 6.9, 1.05, 0.65, 0.1, SAND]]],
];
for (const [slug, label, w, h, stones] of BEDS) {
  const W = w * 2, H = h * 2, g = Array.from({ length: H }, () => Array(W).fill('.'));
  stones.forEach(([x, y, rx, ry, tilt, tones = 'abc'], i) => {
    const [lit, body, deep] = tones, cos = Math.cos(tilt), sin = Math.sin(tilt);
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const dx = (c + 0.5) / 2 - x, dy = (r + 0.5) / 2 - y;
      const u = (dx * cos + dy * sin) / rx, v = (dy * cos - dx * sin) / ry, ang = Math.atan2(v, u);
      // (not a true oval: each stone a little fuller on one side)
      const d = Math.hypot(u, v) / (1 + 0.07 * Math.sin(2 * ang + i * 1.7) + 0.04 * Math.sin(3 * ang + i));
      if (d > 1) continue;
      const light = -0.45 * u - 0.9 * v; // from the upper left
      g[r][c] = light > 0.38 ? lit : light < -0.42 ? deep : body;
    }
  });
  // no lone pixel sticks out of an outline
  g.map((l, r) => l.map((k, c) => k !== '.' && ((l[c - 1] ?? '.') === '.' && (l[c + 1] ?? '.') === '.' || (g[r - 1]?.[c] ?? '.') === '.' && (g[r + 1]?.[c] ?? '.') === '.')))
    .forEach((l, r) => l.forEach((lone, c) => { if (lone) g[r][c] = '.'; }));
  const grid = (at) => g.flatMap((l) => Array(CY).fill(l.map((k) => at(k).repeat(CX)).join('')));
  const out = {
    generated: { source: 'scripts/build-river-stones.mjs', note: 'One pixel = half a ground square.' },
    label, kind: 'decor', group: 'Nature', scale: 0.1, fixedScale: true, interactable: false, flat: true, ...(slug.startsWith('river') ? { sunk: true } : {}),
    palette: PALETTE, sprite: grid(() => ' '), colors: grid((k) => k), bg: grid((k) => k), solid: grid(() => ' '),
  };
  writeFileSync(new URL(`../src/data/assets/${slug}.json`, import.meta.url), JSON.stringify(out) + '\n');
  console.log(`${label}: ${W}x${H} px`);
}
