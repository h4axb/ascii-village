// The pier (src/data/assets/boardwalk-tiles.json), drawn in the refined style
// (docs/ArtStyleGuide.md §0a) as old, sun-bleached wood that belongs to the
// beach: a pixel twice the sprite's own (nearer the sand's and the water's),
// quiet broken seams instead of ruled lines, tones that lie close together.
// It stays a landmark: darker than the sand, warm against the water.
// Run: node scripts/build-pier.mjs
//
// Drawn here the way it is seen on the map (W x H pixels, planks running up
// and down). The world places it turned by 270° (world.json, unchanged), so it
// is written out turned back: map (x, y) = sprite row x, column pair H-1-y.
//
// Besides the picture it writes, in sprite cells:
//   deck  [c0, r0, c1, r1]  the boards you walk on (src/pier.ts)
//   legs  [[c, r], ...]     where each post meets the water (src/waterRipples.ts)
import { writeFileSync } from 'node:fs';

const W = 124;
const H = 88;
const SCALE = 0.125; // 0.5 before, with a quarter of the cells: the same size on the map

const PALETTE = {
  A: '#ecd9bb', // rope, lit
  B: '#d0b28e', // rope, shade
  I: '#d2ab80', // wood, bleached by the sun
  D: '#c49b73', // plank, light
  G: '#ba8f68', // plank
  c: '#b08763', // plank, darker
  F: '#a07958', // seams, wood in shade
  J: '#81604a', // undersides
  p: '#926b4e', // posts: a tone below the boards, so they stand out
  q: '#a67c5a', // posts, lit side
  r: '#7d5c47', // posts, shaded side
  s: '#835f47', // the boards' front ends
  t: '#674b3d', // the beam in the dark under them
  w: '#6f6058', // wet wood
  v: '#6b7270', // wet wood taking the water's colour
  u: '#6a8a8c', // wood just under the surface
  M: '#a9c069', // moss, lit (the island grass's greens)
  L: '#86a558', // moss
  K: '#64864f', // moss, in shade
};

const px = Array.from({ length: H }, () => Array(W).fill('.'));
// Everything is drawn in units of U x U pixels
const U = 2;
const set = (x, y, k) => {
  for (let j = 0; j < U; j++) for (let i = 0; i < U; i++) if (px[y * U + j]?.[x * U + i] !== undefined) px[y * U + j][x * U + i] = k;
};
const rect = (x0, y0, x1, y1, k) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, k);
};
// the same scatter on every run
const rnd = (a, b, n = 0) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(n + 3, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const DECK = { x0: 2, x1: 119, y0: 14, y1: 62 }; // the boards, in pixels
const POSTS = [24, 66, 110]; // left edge of each pair, in pixels
const PW = 10; // post width, in pixels
const D = { x0: DECK.x0 / U, x1: (DECK.x1 - 1) / U, y0: DECK.y0 / U, y1: DECK.y1 / U }; // the boards, in units

// ---- a post: lit on the left, in shade on the right, a worn top
const post = (x, top, bottom, front) => {
  rect(x, top, x + 4, bottom, 'p');
  rect(x, top, x, bottom, 'q');
  rect(x + 4, top, x + 4, bottom, 'r');
  rect(x, top, x + 4, top + 1, 'D');
  rect(x + 1, top, x + 3, top, 'I');
  if (!front) {
    set(x, top, '.');
    set(x + 4, top, '.');
  }
  rect(x, top + 2, x + 4, top + 2, 'r');
  if (front) {
    // into the water: wet, then more and more of the water's colour, each step
    // with an uneven edge; the rest of the post goes on below the surface,
    // drawn in the water itself (src/waterRipples.ts)
    ['J', 'w', 'v', 'u'].forEach((k, i) => {
      const y = bottom - 5 + [0, 2, 3, 5][i];
      for (let c = 0; c < 5; c++) rect(x + c, Math.min(bottom, y + (i < 3 ? [0, 1, 0, 0, 1][(c + i * 2) % 5] : 0)), x + c, bottom, k);
    });
  }
};
// the posts behind (their feet are hidden under the deck)
for (const p of POSTS) post(p / U, 1, D.y0 + 1, false);

// ---- the beam under the front edge
rect(8, 32, D.x1 - 1, 34, 't');

// ---- the planks: one tone each with a few broad worn patches, a seam that
// fades here and there, uneven ends
const TONES = ['G', 'D', 'G', 'c', 'G', 'D', 'G', 'c', 'D', 'G', 'c', 'D', 'G'];
const WIDTHS = [5, 4, 5, 4, 5, 4, 5, 4, 5, 4, 5, 4, 5];
const TOP = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0];
const BOT = [0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0];
const RAMP = ['I', 'D', 'G', 'c', 'F'];
const step = (k, n) => RAMP[Math.max(0, Math.min(RAMP.length - 1, RAMP.indexOf(k) + n))];
let left = D.x0;
WIDTHS.forEach((w, i) => {
  const x1 = left + w - 1;
  const y0 = D.y0 + TOP[i];
  const y1 = D.y1 - BOT[i];
  const tone = TONES[i];
  rect(left, y0, x1, y1, tone);
  // worn by feet and sun: a long patch, a tone lighter, at its own height;
  // some boards stay plain
  const wy = D.y0 + 5 + Math.floor(rnd(i, 1) * 9);
  const wn = 5 + Math.floor(rnd(i, 2) * 6);
  if (rnd(i, 9) < 0.6) {
    rect(left, wy, left + 1, wy + wn, step(tone, -1));
    rect(left + 2, wy + 2, left + 2, wy + wn - 2, step(tone, -1));
  }
  // damp towards the water, on some boards
  if (rnd(i, 3) < 0.5) rect(left + 1, y1 - 2 - Math.floor(rnd(i, 4) * 3), x1 - 1, y1, step(tone, 1));
  // the seam, in runs: mostly in shade, faint where the boards touch
  for (let y = y0; y <= y1; y++) set(x1, y, rnd(i, Math.floor((y + i * 2) / 4), 6) < 0.72 ? 'F' : step(tone, 1));
  rect(left, y0, x1 - 1, y0, step(tone, -1)); // the back end catches the light
  // the front end: the boards' thickness
  rect(left, y1 + 1, x1, D.y1 + 1, 's');
  // one nail on each beam, not on every board any more
  for (const [n, ny] of [10, 27].entries()) if (rnd(i, n, 8) < 0.7) set(left + 1 + (i % 2), ny, 'F');
  left = x1 + 1;
});
// the shore end: worn boards, the sand comes through in broad steps
[0, 0, 1, 1, 1, 0, 0, 0, 2, 2, 2, 1, 1, 0, 0, 1, 1, 2, 2, 0, 0, 0, 1, 1, 2, 2].forEach((n, i) => n && rect(D.x0, D.y0 + i, D.x0 + n - 1, D.y0 + i, '.'));

// ---- the posts in front
for (const p of POSTS) post(p / U, 24, 40, true);

// ---- a mooring rope round the two posts at the sea end
for (const y of [4, 28]) {
  const p = POSTS[2] / U;
  rect(p, y, p + 4, y + 2, 'A');
  rect(p, y + 1, p + 4, y + 1, 'B');
  rect(p + 4, y, p + 4, y + 2, 'B');
}

// ---- small cushions of moss low on the posts, by the water (none on the
// boards): lit on top, hanging down in uneven strands
const moss = (x, y, rows) => rows.forEach((l, r) => [...l].forEach((k, c) => k !== '.' && set(x + c, y + r, k)));
moss(11, 34, ['.MM..', 'MMLL.', 'LLKL.', '.K.K.', '.K...']);
moss(33, 36, ['...ML', '...LK', '....K']);
moss(56, 34, ['..MM.', '.MLLM', '.LKLL', '..K.K', '....K']);

// ---- written out turned back into the sprite's own grid
const sprite = [], colors = [], bg = [];
for (let r = 0; r < W; r++) {
  let s = '', c = '', b = '';
  for (let p = 0; p < H; p++) {
    const y = H - 1 - p;
    const k = px[y][r];
    b += k + k;
    s += '  '; // no glyphs: the tones carry it
    c += '..';
  }
  sprite.push(s);
  colors.push(c);
  bg.push(b);
}
const cell = (mx, my) => [2 * (H - my), mx]; // map point -> sprite (column, row)
const [c1, r0] = cell(DECK.x0, DECK.y0);
const [c0, r1] = cell(DECK.x1 + 1, DECK.y1 + 1);
const legs = POSTS.flatMap((p) => [cell(p + PW / 2, 18), cell(p + PW / 2, 80)]);
// the front posts, down to their feet (src/pier.ts pierFront)
const front = POSTS.map((p) => {
  const [fc1, fr0] = cell(p, 48);
  const [fc0, fr1] = cell(p + PW, 82);
  return [fc0, fr0, fc1, fr1];
});

const out = {
  generated: {
    source: 'scripts/build-pier.mjs',
    note:
      'The pier as old, sun-bleached wood (ArtStyleGuide §0a): a coarser pixel, close tones, broken seams, worn patches, posts standing in the water. Same footprint as the old boardwalk-tiles.svg art; its own scale (fixedScale), so the scale saved with the placement is ignored.',
  },
  label: 'Pier',
  kind: 'bridge',
  scale: SCALE,
  fixedScale: true,
  deck: [c0, r0, c1, r1],
  legs,
  front,
  palette: PALETTE,
  sprite,
  colors,
  bg,
};
writeFileSync(new URL('../src/data/assets/boardwalk-tiles.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log(`pier: ${W}x${H} px, deck ${out.deck}, ${legs.length} legs`);
