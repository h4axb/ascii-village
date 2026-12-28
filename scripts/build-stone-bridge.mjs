// The stone bridge below the house (src/data/assets/stone-bridge.json), after
// assets/refs/bridge/stone-bridge-ref.webp: a paved deck that bows to the east,
// a brick arch over dark water on its west side, wooden rails on both.
// Its pixel is half a ground square (5 characters x 3 lines at scale .1), so
// it lies on the ground's own grid. Loose stones at both ends break up into
// the path (the path brush draws the earth).
// Run: node scripts/build-stone-bridge.mjs
//
// Besides the picture it writes, in sprite cells:
//   deck    the box round everything you walk on
//   strips  the paving, row by row, between the rails (src/pier.ts)
//   solid   the rails' feet
//   dips    where the climber's tips hang into the water (ripples)
//   dangle  the climber's shoots, which swing
//   front   the rails in pieces, each with the row it stands on: a piece
//           covers whoever stands behind it; `frontKeys` its colours
import { writeFileSync } from 'node:fs';

const W = 55, H = 62, CX = 5, CY = 3;
const PALETTE = {
  a: '#f3d3a8', b: '#e9c8a0', c: '#dfbd97', d: '#d3b08c', // paving, light to dark
  m: '#b99d80', n: '#a68b72', // the joints
  e: '#cdb394', f: '#b59b80', g: '#9a826c', h: '#7f6b5b', // the arch's stones
  p: '#dc9a66', q: '#a8694a', r: '#87553b', s: '#6b412f', // the rails
  t: '#1f7480', u: '#2f8f9c', v: '#4fb0bd', w: '#74cfdb', // the water in the arch's shade
  A: '#c6eeee', B: '#86d5df', // the rings round what hangs into the water
  C: '#4d9896', D: '#6db1af', E: '#92cdca', // a shoot seen through the water, deeper and deeper
  // leaves, each tone as rim, light, mid, vein: sunlit (the meadow's straw and lime), green, and in shade (bush and palm)
  1: '#f0efbd', 2: '#d6de84', 3: '#b9d16c', 4: '#97b95a',
  5: '#cfe08e', 6: '#98c573', 7: '#7bb06a', 8: '#5e9664',
  9: '#93c295', i: '#5f9e7e', j: '#488672', k: '#3b7065',
};
const px = Array.from({ length: H }, () => Array(W).fill('.'));
const inside = (x, y) => y >= 0 && y < H && x >= 0 && x < W;
const set = (x, y, k) => { if (inside(x, y)) px[y][x] = k; };
const get = (x, y) => (inside(x, y) ? px[y][x] : '.');
const rnd = (a, b, n = 0) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(n + 3, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ---- the shape: the west rail's line; the east one runs beside it, 31 pixels away at the far end, 27 at the crown, 34 at the near end
const TOP = 13, END = 49, MID = 31, SPAN = 27;
// the end towards us is nearer and spreads onto the bank: it opens up, 0 at the crown to 1
const near = (y) => Math.max(0, (Math.min(END, y) - 33) / 16) ** 1.3;
const CROWN = 23, BOW = 11.5; // how far east the west edge reaches in the middle, and how much further than at its ends
const L = (y) => {
  const t = (Math.max(TOP, Math.min(END, y)) - MID) / 18;
  return Math.round(CROWN - (y < MID ? BOW : 10) * t * t - 2 * near(y));
};
const R = (y) => {
  const t = (Math.max(TOP, Math.min(END, y)) - MID) / 18;
  return Math.round(CROWN + SPAN - (y < MID ? 7 : 10) * t * t + 5 * near(y));
};
const T0 = 6, T1 = 54; // the paving's first and last row

// a round-cornered stone: lit above, in shade below
const stone = (x, y, w, h, k, dark, corner = true) => {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (corner && w > 2 && h > 1 && (i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue;
      set(x + i, y + j, j === h - 1 && h > 2 ? dark : k);
    }
};
// ---- the west face, in the game's view from the south and above: a wall is
// only seen where it turns towards us, so it shows below the edge's far half,
// as tall as the wall is, and gets narrow by itself where the edge runs
// towards us. (On the near half it turns away: only the edge is left.)
const edge = (x) => Math.min(31, MID - 18 * Math.sqrt(Math.max(0, CROWN - x) / BOW)); // the row where the edge crosses this column
const WX = 6, WE = CROWN; // the face's columns
const drop = (x) => (x < 12 ? 8 - (x < 7 ? 1 : 0) : 4.6 + 3.4 * ((WE - x) / BOW) ** 1.6); // tall at the bank, thin at the crown
const top = (x) => (x < 12 ? 12 : Math.round(edge(x)));
const under = (x) => Math.round(top(x) + drop(x)); // the first row of water
for (let x = WX; x < WE; x++)
  for (let y = top(x); y < under(x); y++) {
    if (x >= L(y) && y >= TOP) continue;
    const j = y - top(x), n = under(x) - 1 - y;
    // coping, its joint, then the arch's stones: their joints come closer as the wall turns
    const joint = [9, 13, 16, 18, 20, 22].includes(x);
    set(x, y, n === 0 ? 'h' : j === 0 ? 'd' : j === 1 && drop(x) > 6 ? 'e' : j === 2 && x < 12 ? 'h' : joint ? 'g' : n === 1 ? 'f' : 'e');
  }
// the water in its shade, darkest close under the wall and along the edge
const solidAt = [];
for (let y = 12; y <= 46; y++) for (let x = WX; x <= 25; x++) if ((x < WE && y >= top(x) && y < under(x)) || x >= L(y)) solidAt.push([x, y]);
for (let y = 19; y <= 45; y++)
  for (let x = WX; x < L(y); x++) {
    if (x < WE && y < under(x)) continue;
    let d = 99;
    for (const [a, b] of solidAt) if (b <= y) d = Math.min(d, Math.hypot(a - x, (b - y) * 0.85));
    d += y > 34 ? (y - 34) * 0.35 : 0;
    if (d < 7.6) set(x, y, d < 2.3 ? 't' : d < 4.2 ? 'u' : d < 6 ? 'v' : 'w');
  }
// the lower abutment, on the sand
const wall = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, 'h'); };
wall(6, 47, 6, 6);
[[5, 46, 5, 3], [8, 48, 4, 3], [5, 50, 6, 3]].forEach(([x, y, w, h], i) => stone(x, y, w, h, i % 2 ? 'e' : 'd', 'g'));
for (let y = 30; y < 47; y++) set(L(y) - 1, y, y < 40 ? 'h' : 'g');

// ---- the deck: joints first, then the stones in rows that follow the bow
const flare = (y) => (y < 9 ? 9 - y : y > 50 ? y - 50 : 0); // both ends fray
for (let y = 7; y <= 52; y++) for (let x = L(y); x <= R(y); x++) set(x, y, rnd(x >> 1, y >> 1, 4) < 0.25 ? 'n' : 'm');
let row = 0;
for (let y = T0; y < T1; row++) {
  const h = [4, 3, 4, 3, 4][row % 5];
  const yy = y + (h >> 1), x0 = L(yy) + 1, x1 = R(yy) - 1;
  let x = x0 - Math.floor(rnd(row, 5) * 4);
  for (let i = 0; x <= x1; i++) {
    const w = 5 + Math.floor(rnd(row, i, 7) * 6);
    let a = Math.max(x, x0), b = Math.min(x + w - 1, x1);
    if (x1 - b < 3) b = x1;
    const lone = flare(yy) ? rnd(row, i, 9) < 0.18 * flare(yy) : false;
    if (b - a >= 1 && !lone) {
      const q = rnd(row, i, 8), k = q < 0.14 ? 'a' : q < 0.5 ? 'b' : q < 0.84 ? 'c' : 'd';
      stone(a, y, b - a + 1, h, k, k === 'a' ? 'b' : k === 'b' ? 'c' : 'd');
      if (k !== 'd' && b - a > 4 && rnd(row, i, 10) < 0.6) for (let j = a + 1; j < a + 3 + Math.floor(rnd(row, i, 11) * 3); j++) set(j, y, k === 'c' ? 'b' : 'a');
    }
    x = b + 2;
  }
  y += h + 1;
}
// the last stones, lone in the earth
[[17, 3, 5, 2, 'c'], [27, 3, 4, 2, 'd'], [12, 55, 6, 3, 'c'], [21, 55, 7, 4, 'b'], [31, 55, 5, 3, 'c'], [39, 55, 6, 3, 'b'], [26, 60, 3, 2, 'd'], [36, 59, 4, 2, 'd']].forEach(([x, y, w, h, k]) => stone(x, y, w, h, k, k === 'b' ? 'c' : 'd'));

// ---- the deck's east edge and its shade on the water; the wall it rests on
for (let y = 12; y <= 47; y++) {
  set(R(y) + 1, y, 'g');
  if (y > 14 && y < 37) { set(R(y) + 2, y, 'u'); if (y > 18 && y < 35) set(R(y) + 3, y, 'v'); }
}
wall(46, 45, 5, 6);
[[48, 41, 4, 3], [48, 45, 5, 3], [46, 49, 6, 3]].forEach(([x, y, w, h], i) => stone(x, y, w, h, i % 2 ? 'e' : 'd', 'g'));

// ---- the rails: posts on the line, two bars between them
const POSTS = [13, 20, 29, 40, 48], TALL = 9;
const front = []; // x0, y0, x1, y1 (pixels), the row it stands on
for (const [side, X] of [L, R].entries()) {
  for (let i = 1; i < POSTS.length; i++) {
    const ya = POSTS[i - 1], yb = POSTS[i], xa = X(ya), xb = X(yb);
    // (its shade on the paving)
    for (let y = ya; y <= yb; y++) if (!side) set(X(y) + 1, y, 'n');
    for (const [up, k, under] of [[3, 'r', 's'], [7, 'q', 'r']])
      for (let y = ya; y <= yb; y++) {
        const x = Math.round(xa + ((xb - xa) * (y - ya)) / (yb - ya));
        set(x, y - up, k);
        set(x + 1, y - up, under);
        front.push([x, y - up, x + 2, y - up + 1, y]);
      }
  }
  for (const y of POSTS) {
    const x = X(y) - 1;
    for (let j = 0; j <= TALL; j++) for (let i = 0; i < 3; i++) set(x + i, y - TALL + j, j === 0 ? 'p' : i === 0 ? 'q' : i === 1 ? 'r' : 's');
    set(x, y - TALL + 1, 'p');
    front.push([x, y - TALL, x + 3, y + 1, y]);
  }
}
// ---- the climber: shoots that dangle over the bridge's side, each leaf on its
// own and seen from the side (half a heart, a light rim below). They are no part
// of the picture: the game draws them over it and lets them swing (src/dangle.ts).
// A shoot that reaches the water goes on below it as a shade that fades.
const TONES = ['1234', '5678', '9ijk']; // sunlit, green, in shade: rim, light, mid, stem
const LEAVES = {
  l: ['..LLM', '.LLLM', 'LLLMM', 'LLLMM', 'LLMMV', 'RMMV.', '.RR..'], // to the stem's left, its fold on the right
  r: ['LLM..', 'VLLM.', 'VLLMM', 'VLLMM', 'VLMMM', '.VMMR', '..RR.'],
  s: ['.LLM', 'LLMM', 'LLMV', 'RMM.', '.RR.'],
  t: ['LLM.', 'VLMM', 'VLMM', '.MMR', '.RR.'],
};
const SUNK = ['.CCC.', '.....', 'CCCC.', 'CDDD.', '.DDD.', '.EE..']; // (the gap: the ring's near side)
const SHOOTS = [ // where it hangs from, the stem's points below that, its leaves: shape, corner, tone; does it reach the water
  { stem: [[7, 12], [7, 19], [6, 26]], leaves: [['s', 4, 26, 2], ['s', 3, 21, 1], ['l', 2, 13, 0]], dip: true },
  { stem: [[16, 17], [16, 23], [15, 28]], leaves: [['s', 13, 28, 2], ['t', 16, 23, 1], ['l', 11, 18, 0]], dip: true },
  { stem: [[51, 29], [52, 34], [52, 37]], leaves: [['t', 52, 36, 1], ['t', 52, 30, 0]] },
];
const dips = [];
const dangle = SHOOTS.map(({ stem, leaves, dip }) => {
  const cells = new Map(), put = (x, y, k) => cells.set(`${x},${y}`, [x, y, k]);
  for (let i = 1; i < stem.length; i++) {
    const [[xa, ya], [xb, yb]] = [stem[i - 1], stem[i]];
    for (let y = ya; y <= yb; y++) put(Math.round(xa + ((xb - xa) * (y - ya)) / (yb - ya)), y, y > 22 ? 'k' : '8');
  }
  for (const [shape, x, y, tone] of leaves) LEAVES[shape].forEach((l, j) => [...l].forEach((c, i) => c !== '.' && put(x + i, y + j, TONES[tone]['RLMV'.indexOf(c)])));
  if (dip) {
    const [, x, y] = leaves[0];
    dips.push([x + 1, y + 4]);
    SUNK.forEach((l, j) => [...l].forEach((c, i) => c !== '.' && put(x - 1 + i, y + 5 + j, c)));
  }
  const all = [...cells.values()], x0 = Math.min(...all.map((c) => c[0])), y0 = stem[0][1], x1 = Math.max(...all.map((c) => c[0])), y1 = Math.max(...all.map((c) => c[1]));
  return { at: [x0, y0], px: [CX, CY], rows: Array.from({ length: y1 - y0 + 1 }, (_, j) => Array.from({ length: x1 - x0 + 1 }, (_, i) => cells.get(`${x0 + i},${y0 + j}`)?.[2] ?? '.').join('')) };
});

// the rings round the tips: a pale one close by, a darker one further out, both
// open here and there, and only on the water
const RINGS = [[dips[0], 0, 3.5], [dips[1], 0, 6.28]]; // (the first tip hangs close to the bank: no ring behind it)
for (const [[cx, cy], from, to] of RINGS)
  for (const [rx, ry, k, gaps] of [[4.4, 1.9, 'A', [[2.2, 2.7], [3.7, 5.4]]], [6.8, 3.6, 'B', [[0, 0.7], [1.3, 1.85], [2.5, 6.28]]]])
    for (let a = from; a < to; a += 0.02) {
      if (gaps.some(([g, h]) => a > g && a < h)) continue;
      const x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
      if (x < L(y) - 3 && '.tuvwAB'.includes(get(x, y))) set(x, y, k);
    }

// ---- into sprite cells
const grid = (at) => Array.from({ length: H * CY }, (_, r) => Array.from({ length: W * CX }, (_, c) => at(Math.floor(c / CX), Math.floor(r / CY))).join(''));
const strips = [];
for (let y = 2; y < H; y++) {
  const s = [(L(y) + 1) * CX, y * CY, R(y) * CX, (y + 1) * CY], p = strips[strips.length - 1];
  if (p && p[0] === s[0] && p[2] === s[2]) p[3] = s[3];
  else strips.push(s);
}
const foot = (x, y) => y >= TOP && y <= END - 1 && (x === L(y) || x === R(y));
const out = {
  generated: { source: 'scripts/build-stone-bridge.mjs', note: 'After assets/refs/bridge/stone-bridge-ref.webp: paved deck with a bow, brick arch, wooden rails. One pixel = half a ground square.' },
  label: 'Stone bridge',
  kind: 'bridge',
  scale: 0.1,
  fixedScale: true,
  deck: [Math.min(...strips.map((s) => s[0])), strips[0][1], Math.max(...strips.map((s) => s[2])), H * CY],
  strips,
  front: front.map(([x0, y0, x1, y1, y]) => [x0 * CX, y0 * CY, x1 * CX, y1 * CY, (y + 1) * CY]),
  frontKeys: 'pqrs',
  dips: dips.map(([x, y]) => [Math.round((x + 0.5) * CX), y * CY]),
  dangle,
  palette: PALETTE,
  sprite: grid(() => ' '),
  colors: grid(() => '.'),
  bg: grid(get),
  solid: grid((x, y) => (foot(x, y) ? '#' : ' ')),
};
writeFileSync(new URL('../src/data/assets/stone-bridge.json', import.meta.url), JSON.stringify(out) + '\n');
console.log(`stone bridge: ${W}x${H} px, ${strips.length} strips, ${front.length} rail pieces`);
