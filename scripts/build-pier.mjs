// The pier (src/data/assets/boardwalk-tiles.json), drawn in the refined style
// (docs/ArtStyleGuide.md §0a) with the bench's wood tones and pixel size:
// calm planks, one tone each, lit from the upper left, on posts that stand in
// the water. Run: node scripts/build-pier.mjs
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
  A: '#ffe9d6', // rope, lit (the bench blanket's cream)
  B: '#d9b48f', // rope, shade
  I: '#e0a576', // wood, lit edge
  D: '#cd976b', // plank, light
  G: '#c28b62', // plank
  c: '#b47e58', // plank, darker
  F: '#9e6f4e', // wood in shade
  J: '#82593f', // seams, undersides
  H: '#6e4b38', // deepest tone
  w: '#6b5145', // wet wood
  v: '#66625a', // wet wood taking the water's colour
  u: '#62787a', // wood just under the surface
  L: '#739c50', // moss
  M: '#8fb662', // moss, lit
};

const px = Array.from({ length: H }, () => Array(W).fill('.'));
const gl = Array.from({ length: H }, () => Array(W).fill(null)); // [glyph, colour]
const set = (x, y, k) => x >= 0 && y >= 0 && x < W && y < H && (px[y][x] = k);
const rect = (x0, y0, x1, y1, k) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, k);
};

const DECK = { x0: 2, x1: 119, y0: 14, y1: 62 };
const POSTS = [24, 67, 110]; // left edge of each pair
const PW = 9; // post width

// ---- the posts behind (their feet are hidden under the deck)
const post = (x, top, bottom, front) => {
  rect(x, top, x + PW - 1, bottom, 'F');
  rect(x, top, x + 1, bottom, 'G');
  rect(x + PW - 2, top, x + PW - 1, bottom, 'J');
  // the cut top, a flat lit face with stepped corners
  rect(x, top, x + PW - 1, top + 3, 'I');
  rect(x + 3, top + 1, x + 5, top + 2, 'D');
  if (!front) {
    set(x, top, '.');
    set(x + PW - 1, top, '.');
  }
  rect(x + 1, top + 4, x + PW - 1, top + 4, 'J');
  if (front) {
    // into the water: wet, then more and more of the water's colour, each step
    // with an uneven edge; the rest of the post goes on below the surface,
    // drawn in the water itself (src/waterRipples.ts)
    ['J', 'w', 'v', 'u'].forEach((k, i) => {
      const y = bottom - 11 + i * 3;
      for (let c = 0; c < PW; c++) rect(x + c, y + [1, 0, 0, 1, 1, 0, 1, 0, 1][(c + i * 2) % PW], x + c, bottom, k);
    });
    rect(x, bottom - 11, x + 1, bottom - 9, 'F');
  }
};
for (const x of POSTS) post(x, 3, DECK.y0 + 2, false);

// ---- the beam under the front edge
rect(16, 60, DECK.x1 - 2, 69, 'J');
rect(16, 69, DECK.x1 - 2, 70, 'H');

// ---- the planks: one tone each, a lit left edge, a dark seam; uneven ends
const TONES = ['G', 'D', 'G', 'c', 'G', 'D', 'c', 'G', 'D', 'G', 'c', 'D', 'G'];
const WIDTHS = [9, 9, 10, 9, 9, 8, 10, 9, 9, 9, 10, 9, 8];
const TOP = [1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1];
const BOT = [1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0];
let x = DECK.x0;
WIDTHS.forEach((w, i) => {
  const x1 = Math.min(DECK.x1, x + w - 1);
  const y0 = DECK.y0 + TOP[i];
  const y1 = DECK.y1 - BOT[i];
  rect(x, y0, x1, y1, TONES[i]);
  rect(x, y0, x, y1, 'I');
  rect(x1, y0, x1, y1, 'J');
  rect(x, y0, x1 - 1, y0, 'I'); // the back end catches the light
  // the front end: the boards' thickness, then their shadow side
  rect(x, y1 + 1, x1, y1 + 2, 'F');
  rect(x, y1 + 3, x1, y1 + 3, 'J');
  // two nails on each beam
  for (const ny of [21, 55]) {
    set(x + 3, ny, 'J');
    set(x1 - 3, ny, 'J');
  }
  // a little grain: short strokes in small groups, not on every board
  if (i % 3 !== 1) {
    const gy = 27 + ((i * 11) % 17);
    const tone = TONES[i] === 'c' ? 'F' : 'c';
    for (const [dx, dy, n] of [[3, 0, 5], [5, 3, 4]]) for (let k = 0; k < n; k++) gl[gy + dy + k][x + dx] = ['—', TONES[i] === 'c' ? 'F' : tone === 'c' ? 'F' : tone];
  }
  x = x1 + 1;
});
// the shore end: worn boards, the sand comes through
[3, 5, 2, 0, 1, 0, 0, 2, 4, 1, 0, 0, 1, 3, 2].forEach((n, i) => rect(DECK.x0, DECK.y0 + i * 3 + 2, DECK.x0 + n - 1, DECK.y0 + i * 3 + 4, '.'));

// ---- the posts in front
for (const p of POSTS) post(p, 48, 80, true);

// ---- a mooring rope round the two posts at the sea end
for (const y0 of [9, 56]) {
  const p = POSTS[2];
  for (let k = 0; k < 3; k++) {
    const y = y0 + k * 2;
    rect(p, y, p + PW - 1, y, 'A');
    rect(p, y + 1, p + PW - 1, y + 1, 'B');
  }
}

// ---- a little moss low on the posts, by the water (none on the boards)
const moss = (mx, my, rows) => rows.forEach(([o, n], i) => {
  rect(mx + o, my + i, mx + o + n - 1, my + i, i ? 'L' : 'M');
});
moss(23, 70, [[0, 4], [0, 5], [0, 3], [1, 2]]);
moss(113, 72, [[2, 4], [1, 5], [3, 3]]);

// ---- written out turned back into the sprite's own grid
const sprite = [], colors = [], bg = [];
for (let r = 0; r < W; r++) {
  let s = '', c = '', b = '';
  for (let p = 0; p < H; p++) {
    const y = H - 1 - p;
    const k = px[y][r];
    const g = k !== '.' && 'GDc'.includes(k) ? gl[y][r] : null;
    b += k + k;
    s += g ? g[0] + g[0] : '  ';
    c += g ? g[1] + g[1] : '..';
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
  const [fc0, fr1] = cell(p + PW, 81);
  return [fc0, fr0, fc1, fr1];
});

const out = {
  generated: {
    source: 'scripts/build-pier.mjs',
    note:
      "The pier, redrawn in the refined style (ArtStyleGuide §0a) with the bench's wood tones and pixel size: calm planks lit from the upper left, posts standing in the water. Same footprint as the old boardwalk-tiles.svg art; its own scale (fixedScale), so the scale saved with the placement is ignored.",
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
