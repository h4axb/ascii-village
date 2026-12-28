// The leaves that grow out of the river beside the bridge
// (src/data/assets/river-leaf-*.json): a tall, a middle and a low plant, one
// or two leaves each, on thin light stems.
// One pixel is half a ground square (5 x 3 characters at scale .1), as in the
// stone bridge beside them, with the bush's ∘ and + here and there.
// Run: node scripts/build-river-leaf.mjs
//
// Below the waterline (`swings.foot`) stands what is seen of the plant through
// the water: its stems and the leaves' shade, which fade downward. The plant
// sways above it (src/sway.ts).
import { writeFileSync } from 'node:fs';

const CX = 5, CY = 3, PAD = 3; // (empty pixels at the sides: room to sway)
const PALETTE = {
  // each tone as rim, light, mid, fold: sunlit (the meadow's straw and lime), green, and in shade (bush and palm)
  1: '#eaf0b4', 2: '#d0d56f', 3: '#cbdd7f', 4: '#a8c46d',
  5: '#e1eca2', 6: '#a9d187', 7: '#8bbb7e', 8: '#7aa876',
  9: '#a3ceab', i: '#6ea994', j: '#7abc90', k: '#5f9a86',
  s: '#91cd81', t: '#6da683', // the stem, and close to the water
  A: '#4d9896', B: '#6db1af', C: '#92cdca', // seen through the water, deeper and deeper
};
const TONES = { sun: '1234', green: '5678', shade: '9ijk' };
// The leaves, seen from the side: half a heart that hangs, a light rim below,
// all of about one size and no two alike; l, m and s hang to the stem's left,
// r, n and t to its right
const LEAVES = {
  l: ['..LLM', '.LLLM', 'LLLMM', 'LLLMM', 'LLMMV', 'RMMV.', '.RR..'],
  m: ['...LLM', '..LLLM', '.LLLMM', 'LLLLMM', 'LLLMMV', 'RLMMV.', '.RRV..'], // broader
  s: ['.LLM', 'LLMM', 'LLMV', 'RMM.', '.RR.'], // young
  r: ['LLM..', 'VLLM.', 'VLLMM', 'VLLMM', 'VLMMM', '.VMMR', '..RR.'],
  n: ['LLM.', 'VLLM', 'VLLM', 'VLMM', 'VLMM', '.VMR', '..R.'], // slimmer
  t: ['LLM.', 'VLMM', 'VLMM', '.MMR', '.RR.'], // young
};
const row = (...runs) => runs.flatMap(([x, n]) => Array(n).fill(x));
// Each plant: its stem's column, row by row from the top down to the water, its
// leaves (shape, corner, tone) and its shade below the water
const PLANTS = [
  { label: 'River leaf (tall)', stem: row([6, 12], [7, 3]), leaves: [['m', 0, 1, 'sun'], ['r', 7, 5, 'green']], water: ['......AAA.....', '...BBBBBBB....', '....BBBBBB....', '.....CCCC.....'] },
  { label: 'River leaf (middle)', stem: row([5, 12]), leaves: [['l', 0, 0, 'green'], ['n', 6, 4, 'shade']], water: ['.....AA...', '...BBBBB..', '....CCC...'] },
  { label: 'River leaf (low)', stem: row([1, 5], [0, 3]), leaves: [['t', 2, 0, 'sun']], water: ['AA....', 'BBBB..', '.CC...'] },
];
PLANTS.forEach(({ label, stem, leaves, water }, n) => {
  const foot = stem.length - 1, W = water[0].length + 2 * PAD;
  const px = Array.from({ length: stem.length + water.length }, () => Array(W).fill('.'));
  stem.forEach((x, y) => { px[y][PAD + x] = y > foot - 4 ? 't' : 's'; if (y && stem[y - 1] !== x) px[y][PAD + stem[y - 1]] = 's'; });
  for (const [shape, x, y, tone] of leaves) LEAVES[shape].forEach((l, j) => [...l].forEach((c, i) => c !== '.' && (px[y + j][PAD + x + i] = TONES[tone]['RLMV'.indexOf(c)])));
  water.forEach((l, j) => [...l].forEach((c, i) => (px[foot + 1 + j][PAD + i] = c)));
  const feet = px[foot + 1].flatMap((k, x) => (k === 'A' ? [x] : []));
  const cols = Array.from({ length: Math.round(W * CX) }, (_, c) => Math.min(W - 1, Math.floor((c + 0.5) / CX)));
  const grid = (at) => px.flatMap((row) => Array(CY).fill(cols.map((x) => at(row[x])).join('')));
  // the glyphs: only on the leaves, ∘ where they are light and + where they are darker (which of them show: SLUG_LOOK)
  const glyph = (k) => ('12569'.includes(k) ? '∘' : '3478ijk'.includes(k) ? '+' : ' ');
  const out = {
    generated: { source: 'scripts/build-river-leaf.mjs', note: 'One pixel = half a ground square.' },
    label, kind: 'decor', group: 'Nature', scale: 0.1, fixedScale: true, interactable: false,
    swings: { px: [CX, CY], foot },
    dips: [[((feet[0] + feet[feet.length - 1] + 1) / 2) * CX, (foot + 1) * CY]],
    palette: PALETTE, sprite: grid(glyph), colors: grid((k) => k), bg: grid((k) => k), solid: grid(() => ' '),
  };
  writeFileSync(new URL(`../src/data/assets/river-leaf-${n + 1}.json`, import.meta.url), JSON.stringify(out) + '\n');
  console.log(`${label}: ${W}x${px.length} px, foot ${foot}`);
});
