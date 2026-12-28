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
  5: '#b4d3a4', 6: '#86b488', 7: '#649a7a', 8: '#4b806a', 9: '#3c6c5b', // the bushes' greens (bush-simple), a step deeper: they are small here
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

// ---- the shape: the west rail's line; the east one runs 27 pixels beside it
const TOP = 13, END = 49, MID = 31, SPAN = 27;
const L = (y) => {
  const t = (Math.max(TOP, Math.min(END, y)) - MID) / 18;
  return Math.round(24 - 14 * t * t);
};
const R = (y) => L(y) + SPAN;
const T0 = 6, T1 = 54; // the paving's first and last row

// a round-cornered stone: lit above, in shade below
const stone = (x, y, w, h, k, dark, corner = true) => {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      if (corner && w > 2 && h > 1 && (i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue;
      set(x + i, y + j, j === h - 1 && h > 2 ? dark : k);
    }
};
// ---- the west face, seen at a slant: the arch is a quarter of an ellipse. Far
// away (above) the wall stands almost square to the eye and is tall; it turns
// with the bow and narrows until, nearest to us, only its edge is left.
const AX = 3, AY = 39, RX = 16.5, RY = 17.5, RING = 4.2;
const FAR = 9, NEAR = 41; // the face's first and last row
const ell = (x, y) => Math.hypot((x + 0.5 - AX) / RX, (y + 0.5 - AY) / RY);
const west = (y) => (y < 13 ? 5 : 4); // the abutment's outer edge
for (let y = FAR; y <= 47; y++)
  for (let x = west(y); x < L(y); x++) {
    const e = ell(x, y), ty = Math.min(y, AY); // (below the springing the pier goes straight down)
    const e2 = y > AY ? Math.abs((x + 0.5 - AX) / RX) : e;
    if (e2 < 1) {
      // the water in the arch's shade: deepest right under the ring
      const under = (1 - e2) * RX, fade = y > AY ? (y - AY) * 0.75 : 0;
      const d = under + fade + (rnd(x >> 1, y >> 1, 21) - 0.5) * 1.2;
      if (y > 21 && d < 8.6) set(x, y, d < 2.6 ? 't' : d < 4.8 ? 'u' : d < 6.8 ? 'v' : 'w');
      continue;
    }
    if (y > NEAR + 2) continue;
    const ang = Math.atan2((AY - ty - 0.5) / RY, (x + 0.5 - AX) / RX), out = (e2 - 1) * (RX + (RY - RX) * Math.sin(ang));
    if (out < RING && x >= 5) {
      // the ring: wedge stones, their joints point away from the opening
      const n = (ang / (Math.PI / 2)) * 6.2, i = Math.floor(n), f = n - i;
      set(x, y, out < 1 ? 'h' : f < 0.27 ? 'g' : i % 2 ? 'd' : 'e');
    } else set(x, y, out < RING + 1 ? 'h' : 'f');
  }
// the wall above the ring: laid stones, only where it is wide enough to see them
const face = (x, y) => y >= FAR && y < 34 && x >= west(y) && x < L(y) && 'fh'.includes(get(x, y)) && (ell(x, y) - 1) * RX >= RING;
[[4, 8, 5, 4, 'd'], [10, 9, 4, 3, 'e'], [4, 13, 5, 4, 'e'], [10, 13, 4, 3, 'd'], [15, 15, 3, 3, 'e'], [17, 19, 3, 3, 'd'], [20, 22, 3, 3, 'e']].forEach(([x, y, w, h, k]) => {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (w > 2 && (i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue;
    if (y + j < FAR || face(x + i, y + j)) set(x + i, y + j, j === h - 1 ? 'g' : 'e');
  }
});
// the lower abutment, on the sand
const wall = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, 'h'); };
wall(8, 47, 6, 6);
[[7, 46, 5, 3], [10, 48, 4, 3], [7, 50, 5, 3]].forEach(([x, y, w, h], i) => stone(x, y, w, h, i % 2 ? 'e' : 'd', 'g'));
for (let y = NEAR + 1; y < 47; y++) set(L(y) - 1, y, 'g');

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
[[17, 3, 5, 2, 'c'], [27, 3, 4, 2, 'd'], [14, 55, 5, 3, 'c'], [21, 55, 7, 4, 'b'], [31, 55, 5, 3, 'c'], [38, 53, 5, 3, 'd'], [26, 60, 3, 2, 'd']].forEach(([x, y, w, h, k]) => stone(x, y, w, h, k, k === 'b' ? 'c' : 'd'));

// ---- the deck's east edge and its shade on the water; the wall it rests on
for (let y = 12; y <= 47; y++) {
  set(R(y) + 1, y, 'g');
  if (y > 14 && y < 37) { set(R(y) + 2, y, 'u'); if (y > 18 && y < 35) set(R(y) + 3, y, 'v'); }
}
wall(41, 45, 5, 6);
[[45, 41, 4, 3], [43, 45, 5, 3], [41, 49, 5, 3]].forEach(([x, y, w, h], i) => stone(x, y, w, h, i % 2 ? 'e' : 'd', 'g'));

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
// ---- plants, in the shapes of the brush bushes (weeping, round, fern,
// broad-leaf) at the bridge's pixel; light upper left, dark lower right
const leaves = (x, y, rows) => rows.forEach((l, j) => [...l].forEach((k, i) => k !== '.' && set(x + i, y + j, k)));
leaves(1, 12, ['...555....', '.555566667.', '55566666777', '55666677778', '5.667.77888', '..67.778.88', '..6..78..8.', '.....7.....', '.....8.....']);
leaves(43, 48, ['..55.66..', '.5566677.', '556667788', '.56777889', '..88899..']);
leaves(1, 52, ['.55..66..', '5556.667.', '6.566777.', '..667788.', '.678889..']);
leaves(32, 57, ['..55.66..', '555666777', '.6667788.', '..78899..']);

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
  palette: PALETTE,
  sprite: grid(() => ' '),
  colors: grid(() => '.'),
  bg: grid(get),
  solid: grid((x, y) => (foot(x, y) ? '#' : ' ')),
};
writeFileSync(new URL('../src/data/assets/stone-bridge.json', import.meta.url), JSON.stringify(out) + '\n');
console.log(`stone bridge: ${W}x${H} px, ${strips.length} strips, ${front.length} rail pieces`);
