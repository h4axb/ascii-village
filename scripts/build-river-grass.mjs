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
// Depth is colour alone: warm and light in front and out in the sun, cooler and
// darker towards the back and the bridge, its shade on the water with it.
const PALETTE = {
  y: '#dfe593', l: '#cbdd7f', m: '#a9d187', n: '#8bbb7e', v: '#7aa876', k: '#649f86', // from the lit side to the far one
  p: '#eaf0b4', q: '#a3ceab', // a leaf's rim: in the sun, in the shade
  s: '#91cd81', t: '#5f9a7c', o: '#6da683', // stems: lit, under the leaf, at the water
  // clover, each with light leaves, darker ones, its heart and its shade
  a: '#cfe085', b: '#a9d187', c: '#7aa876', d: '#7fc0bd', // in the sun
  e: '#a5d68c', f: '#7cbd80', g: '#5f9a86', h: '#6db1af', // between
  i: '#74b68b', j: '#589c84', w: '#458378', x: '#559fa4', // further back
  z: '#4f9688', u: '#3d8080', r: '#2f6c74', B: '#3f8f9a', // by the bridge
  A: '#6db1af', C: '#92cdca', // the standing plants' shade in the water
};
const TONES = { '+': 'abcd', '': 'efgh', '-': 'ijwx', '=': 'zurB' };
// Standing plants down to their foot in the water, and their shade below that
const STANDING = [
  [1, 'River grass (blades)', ['..l....', '..m..i.', 'y.m..i.', 'lm.n.j.', '.n.nj..', '..oto..'], ['.AAAAA.', '..CCC..']],
  [2, 'River grass (big leaf)', [
    '.....lmmm....',
    '..yllmmmmnn..',
    '.yyllmvmmnnn.',
    'yyllmmmvmnnnk',
    'yllllmmmvnnkk',
    'lllmmmmnnnnkk',
    'llmmnppnnnkkq',
    'llmnnp.tqkkq.',
    'pmmnp..t.qq..',
    '.ppp...o.....',
    '.......o.....',
  ], ['....AAAAAA...', '.....CCCC....']],
];
// Clovers: four round leaves about a heart, big, turned and young
const CLOVER = {
  a: ['.cc..', '.ccdd', 'ddedd', 'ddcc.', '..cc.'],
  b: ['..cc.', 'ddcc.', 'ddedd', '.ccdd', '.cc..'],
  s: ['cc.', 'ced', '.dd'],
};
// Clumps: each clover's shape, tone (TONES) and corner
const FLOATING = [
  [3, 'River clover (wide)', 21, 12, [['a+', 1, 3], ['b', 6, 0], ['a-', 10, 4], ['s', 6, 7], ['b=', 15, 1], ['s=', 16, 8], ['s+', 2, 9]]],
  [4, 'River clover (round)', 18, 13, [['b=', 2, 0], ['a-', 7, 2], ['s', 13, 1], ['b+', 11, 5], ['a=', 4, 7], ['s=', 0, 6], ['s', 11, 10]]],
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
      if (k !== '.') g[y + r][x + c + PAD] = TONES[kind.slice(1)]['cde'.indexOf(k)];
    }));
  // the shade right under each leaf, as deep as its clover's tone
  const shades = Object.values(TONES).map((t) => t[3]);
  for (let y = h; y > 0; y--) g[y].forEach((k, x) => {
    const over = g[y - 1][x], tone = Object.values(TONES).find((t) => t.includes(over));
    if (k === '.' && tone && !shades.includes(over)) g[y][x] = tone[3];
  });
  save(n, label, g.map((l) => l.join('')), Math.floor(h / 2), [[(w / 2 + PAD) * CX, (h / 2 + 0.5) * CY, (w / 2) * CX, (h / 2) * CY]], true);
}
