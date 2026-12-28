// The green in the river beside the bridge (src/data/assets/river-grass-*.json):
// a tuft of round blades, one big leaf of two lobes on a short stem, and two loose clumps of
// clover that lie flat on the water. Quiet decoration, in a few tones.
// One pixel is half a ground square (5 x 3 characters at scale .1), as in the
// stone bridge beside it.
// Run: node scripts/build-river-grass.mjs
//
// What stands has its shade in the water below its foot (`swings.foot`) and
// sways above it; what floats drifts as a whole (src/sway.ts). `dips` is where
// the water breaks round them (src/waterRipples.ts).
import { writeFileSync } from 'node:fs';

const CX = 5, CY = 3, PAD = 2; // (empty pixels at the sides: room to sway)
const PALETTE = {
  l: '#cbdd7f', m: '#a9d187', n: '#8bbb7e', o: '#6da683', // from the lit tips down
  s: '#91cd81', v: '#8bbb7e', p: '#eaf0b4', // the big leaf's stem, vein and lit rim
  c: '#a5d68c', d: '#7cbd80', e: '#5f9a86', // clover: light, mid, heart
  f: '#8bc98a', g: '#68ab80', // clover further from the light
  A: '#6db1af', B: '#92cdca', // the shade in the water
};
// Standing plants down to their foot in the water, and their shade below that
const STANDING = [
  [1, 'River grass (blades)', ['..l....', '..m..l.', 'l.m..m.', 'mn.n.n.', '.n.nn..', '..ono..'], ['.AAAAA.', '..BBB..']],
  [2, 'River grass (big leaf)', [
    '.....mmmm....',
    '..llmmmmmmn..',
    '.lllmmvmmmnn.',
    'llllmmmvmmnnn',
    'llllmmmmvmnnn',
    'llllmmmmmmnnn',
    'lllmmmppmmnnp',
    'lllmmp.spnnp.',
    'pllmp..s.pp..',
    '.ppp...o.....',
    '.......o.....',
  ], ['....AAAAAA...', '.....BBBB....']],
];
// Clovers: four round leaves about a heart, big, turned and young
const CLOVER = {
  a: ['.cc..', '.ccdd', 'ddedd', 'ddcc.', '..cc.'],
  b: ['..cc.', 'ddcc.', 'ddedd', '.ccdd', '.cc..'],
  s: ['cc.', 'ced', '.dd'],
};
const DARK = { c: 'f', d: 'g' };
// Clumps: each clover's shape and corner; '-' for one further from the light
const FLOATING = [
  [3, 'River clover (wide)', 21, 12, [['a', 1, 3], ['b-', 6, 0], ['a', 10, 4], ['s', 6, 7], ['b', 15, 1], ['s-', 16, 8], ['s-', 2, 9]]],
  [4, 'River clover (round)', 18, 13, [['b', 2, 0], ['a-', 7, 2], ['s', 13, 1], ['b', 11, 5], ['a', 4, 7], ['s-', 0, 6], ['s-', 11, 10]]],
];

function save(n, label, px, foot, dips, floats) {
  if (px.some((l) => l.length !== px[0].length)) throw new Error(`${label}: its rows differ in length`);
  const grid = (at) => px.flatMap((l) => Array(CY).fill([...l].map((k) => at(k).repeat(CX)).join('')));
  const out = {
    generated: { source: 'scripts/build-river-grass.mjs', note: 'One pixel = half a ground square.' },
    label, kind: 'decor', group: 'Nature', scale: 0.1, fixedScale: true, interactable: false,
    swings: { px: [CX, CY], foot, ...(floats ? { floats } : {}) }, dips,
    palette: PALETTE, sprite: grid(() => ' '), colors: grid((k) => k), bg: grid((k) => k), solid: grid(() => ' '),
  };
  writeFileSync(new URL(`../src/data/assets/river-grass-${n}.json`, import.meta.url), JSON.stringify(out) + '\n');
  console.log(`${label}: ${px[0].length}x${px.length} px, foot ${foot}`);
}
const side = '.'.repeat(PAD);
for (const [n, label, plant, water] of STANDING) {
  const foot = plant.length - 1, px = [...plant, ...water].map((l) => side + l + side);
  const wet = [...water[0]].flatMap((k, x) => (k === '.' ? [] : [x + PAD])), a = wet[0], b = wet[wet.length - 1] + 1;
  save(n, label, px, foot, [[((a + b) / 2) * CX, (foot + 1) * CY, ((b - a) / 2) * CX]]);
}
for (const [n, label, w, h, clovers] of FLOATING) {
  const g = Array.from({ length: h + 1 }, () => Array(w + PAD * 2).fill('.'));
  for (const [kind, x, y] of clovers)
    CLOVER[kind[0]].forEach((l, r) => [...l].forEach((k, c) => {
      if (k !== '.') g[y + r][x + c + PAD] = (kind[1] && DARK[k]) || k;
    }));
  // the shade right under each leaf
  for (let y = h; y > 0; y--) g[y].forEach((k, x) => { if (k === '.' && !'.A'.includes(g[y - 1][x])) g[y][x] = 'A'; });
  save(n, label, g.map((l) => l.join('')), Math.floor(h / 2), [[(w / 2 + PAD) * CX, (h / 2 + 0.5) * CY, (w / 2) * CX, (h / 2) * CY]], true);
}
