// The little green that grows out of the river beside the bridge
// (src/data/assets/river-grass-*.json): a tuft of round blades, a few clover
// leaves and a curled sprout. Quiet decoration, hardly taller than the grass.
// One pixel is half a ground square (5 x 3 characters at scale .1), as in the
// stone bridge beside it.
// Run: node scripts/build-river-grass.mjs
//
// Below the waterline (`swings.foot`) stands its shade in the water. It sways
// above that (src/sway.ts).
import { writeFileSync } from 'node:fs';

const CX = 5, CY = 3, PAD = 2; // (empty pixels at the sides: room to sway)
const PALETTE = {
  l: '#cbdd7f', m: '#a9d187', n: '#8bbb7e', o: '#6da683', // blades, from their lit tips down
  c: '#a5dcae', d: '#7abc90', e: '#5f9a86', // clover: light, mid, stem
  A: '#6db1af', B: '#92cdca', // the shade in the water
};
// Each plant down to its foot in the water, and its shade below that
const PLANTS = [
  ['River grass (blades)', ['..l....', '..m..l.', 'l.m..m.', 'mn.n.n.', '.n.nn..', '..ono..'], ['.AAAAA.', '..BBB..']],
  ['River grass (clover)', ['.cc....', 'cdd.cc.', '.e.cdd.', '.e..e..', '..ee...'], ['.AAAA..', '..BB...']],
  ['River grass (sprout)', ['.ll..', 'm.n..', '..n.l', '..nn.', '..o..'], ['.AAA.', '..B..']],
];
PLANTS.forEach(([label, plant, water], n) => {
  const foot = plant.length - 1, side = '.'.repeat(PAD);
  const px = [...plant, ...water].map((l) => side + l + side);
  if (px.some((l) => l.length !== px[0].length)) throw new Error(`${label}: its rows differ in length`);
  const grid = (at) => px.flatMap((l) => Array(CY).fill([...l].map((k) => at(k).repeat(CX)).join('')));
  const feet = [...px[foot]].flatMap((k, x) => (k === '.' ? [] : [x]));
  const out = {
    generated: { source: 'scripts/build-river-grass.mjs', note: 'One pixel = half a ground square.' },
    label, kind: 'decor', group: 'Nature', scale: 0.1, fixedScale: true, interactable: false,
    swings: { px: [CX, CY], foot },
    dips: [[((feet[0] + feet[feet.length - 1] + 1) / 2) * CX, (foot + 1) * CY]],
    palette: PALETTE, sprite: grid(() => ' '), colors: grid((k) => k), bg: grid((k) => k), solid: grid(() => ' '),
  };
  writeFileSync(new URL(`../src/data/assets/river-grass-${n + 1}.json`, import.meta.url), JSON.stringify(out) + '\n');
  console.log(`${label}: ${px[0].length}x${px.length} px, foot ${foot}`);
});
