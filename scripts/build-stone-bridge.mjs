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
//   shade   the rails' and posts' shadow on the ground beside it, for the game's
//           shadow layer (src/shadows.ts): rows [x0, y, x1]
//   front   the rails in pieces, each with the row it stands on: a piece
//           covers whoever stands behind it; `frontKeys` its colours
import { writeFileSync } from 'node:fs';

const W = 62, H = 62, CX = 5, CY = 3;
const UP = 8; // rows above row 0: room for the far posts, which stand in the ground before the paving
const PALETTE = {
  // cool pale stone, so that it stands out from the warm sand and earth round it
  a: '#efe6da', b: '#dfd5ca', c: '#cfc4ba', d: '#bdb1a8', // paving, light to dark
  m: '#968a84', n: '#7f746f', // the joints
  e: '#c2b7ac', f: '#a89d94', g: '#8a7f79', h: '#6e6461', // the arch's stones
  p: '#d2ab80', q: '#a07958', r: '#7d5c47', s: '#674b3d', // the rails, in the boardwalk's wood
  u: '#57aab8', v: '#7cc6d0', // the water in the bridge's shade
};
// the paving and stones in shadow (capitals): the game's object shadow over them (src/shadows.ts: #1c1c26, 0.2)
const SHADED = 'abcdmnefgh';
for (const k of SHADED)
  PALETTE[k.toUpperCase()] = '#' + [1, 3, 5].map((i) => Math.round(parseInt(PALETTE[k].slice(i, i + 2), 16) * 0.8 + parseInt('1c1c26'.slice(i - 1, i + 1), 16) * 0.2).toString(16).padStart(2, '0')).join('');
const px = Array.from({ length: UP + H }, () => Array(W).fill('.'));
const inside = (x, y) => y >= -UP && y < H && x >= 0 && x < W;
const set = (x, y, k) => { if (inside(x, y)) px[y + UP][x] = k; };
const get = (x, y) => (inside(x, y) ? px[y + UP][x] : '.');
const rnd = (a, b, n = 0) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263) ^ Math.imul(n + 3, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

// ---- the shape: the west rail's line; the east one runs beside it, 30 pixels away at the far end, 28 at the crown, 34 at the near end
const TOP = 13, END = 49, MID = 31, SPAN = 28;
// the end towards us is nearer and spreads onto the bank: it opens up, 0 at the crown to 1
const near = (y) => Math.max(0, (Math.min(END, y) - 33) / 16) ** 1.3;
const CROWN = 18, BOW = 6; // how far east the west edge reaches in the middle, and how much further than at its ends
// past the ends the line runs on in the same curve, towards the west (at the far
// end only a little on the west side: the cliff stands there)
const past = (y, far, close) => (y < TOP ? (y - TOP) * far : y > END ? (END - y) * close : 0);
const L = (y) => {
  const t = (Math.max(TOP, Math.min(END, y)) - MID) / 18;
  return Math.round(CROWN - (y < MID ? BOW : 5) * t * t - 2 * near(y) + past(y, 0.2, 0.5));
};
const R = (y) => {
  const t = (Math.max(TOP, Math.min(END, y)) - MID) / 18;
  return Math.round(CROWN + SPAN - (y < MID ? 4 : 5) * t * t + 4 * near(y) + past(y, 0.4, 0.15));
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
const WX = 12, WE = CROWN; // the face's columns (further west the bank carries the bridge: sand)
const drop = (x) => 4.6 + 3.4 * ((WE - x) / BOW) ** 1.6; // tall at the bank, thin at the crown
const top = (x) => Math.round(edge(x));
const under = (x) => Math.round(top(x) + drop(x)); // the first row of water
for (let x = WX; x < WE; x++)
  for (let y = top(x); y < under(x); y++) {
    if (x >= L(y) && y >= TOP) continue;
    const j = y - top(x), n = under(x) - 1 - y;
    // coping, its joint, then the arch's stones: their joints come closer as the wall turns
    const joint = [9, 13, 15, 17].includes(x);
    set(x, y, n === 0 ? 'h' : j === 0 ? 'd' : j === 1 && drop(x) > 6 ? 'e' : joint ? 'g' : n === 1 ? 'f' : 'e');
  }
// the bridge's shade on the water: a full band all along each side, thin towards
// the banks, that frays out across the water in short flat streaks (lighter, two
// rows each, the lower one drawn in). The light comes from the upper left, so the
// east one is the broader. Per two rows: [the band, its streak].
const shade = (y0, rows, at) => rows.forEach(([band, streak], b) => {
  for (let j = 0; j < 2; j++) for (let i = 0; i < band + Math.max(0, streak - j); i++) at(i, y0 + b * 2 + j, i < band ? 'u' : 'v');
});
shade(20, [[1, 1], [2, 2], [2, 1], [3, 2], [3, 1], [3, 2], [2, 1], [2, 2], [2, 1], [1, 2], [1, 1], [1, 0]], (i, y, k) => { const x = L(y) - 1 - i; if (x >= WE || y >= under(Math.max(WX, x))) set(x, y, k); });
// the lower abutment, on the sand
const wall = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, 'h'); };
wall(6, 47, 6, 6);
[[5, 46, 5, 3], [8, 48, 4, 3], [5, 50, 6, 3]].forEach(([x, y, w, h], i) => stone(x, y, w, h, i % 2 ? 'e' : 'd', 'g'));
for (let y = 30; y < 47; y++) set(L(y) - 1, y, y < 40 ? 'h' : 'g');

// ---- the deck: joints first, then the stones in rows that follow the bow
const flare = (y) => (y < 9 ? 9 - y : y > 50 ? y - 50 : 0); // both ends fray
for (let y = 7; y <= 52; y++) for (let x = L(y) + (y < TOP || y > END ? 3 : 0); x <= R(y) - (y < TOP ? 1 : 0); x++) set(x, y, rnd(x >> 1, y >> 1, 4) < 0.25 ? 'n' : 'm');
let row = 0;
for (let y = T0; y < T1; row++) {
  const h = [4, 3, 4, 3, 4][row % 5];
  const yy = y + (h >> 1), x0 = L(yy) + (yy < TOP || yy > END ? 3 : 1), x1 = R(yy) - 1;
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
shade(15, [[1, 1], [2, 1], [3, 2], [3, 1], [4, 3], [4, 1], [4, 2], [4, 4], [4, 2], [3, 3], [3, 1], [2, 2], [1, 1]], (i, y, k) => set(R(y) + 2 + i, y, k));
for (let y = 12; y <= 47; y++) set(R(y) + 1, y, 'g');
wall(46, 45, 5, 6);
[[48, 41, 4, 3], [48, 45, 5, 3], [46, 49, 6, 3]].forEach(([x, y, w, h], i) => stone(x, y, w, h, i % 2 ? 'e' : 'd', 'g'));

// ---- the rails: posts on the line, two bars between them. They run on past the
// paving at both ends, in the same curve, so that the first and last posts stand
// in the ground. The first ones are low, the rails run down to them: their heads
// stay below the foot of the cliff behind
const POSTS = [3, 14, 25, 36, 47, 58], TALL = 9, LOW = 5;
const tall = (y) => (y === POSTS[0] ? LOW : TALL);
// their shadow, cast to the lower right like the other objects': an even band
// beside the rail that follows its curve, stepped in at both ends, and out from
// under the last post. On the bridge's own stone it is painted in; on the ground
// the game's shadow layer draws it. (On the water the bridge's own shade lies
// there already.)
const ground = new Set();
const FIRST = POSTS[0], LAST = POSTS[POSTS.length - 1], BAND = 6;
for (const [side, X] of [L, R].entries())
  for (let y = FIRST - 2; y <= LAST + 2; y++) {
    if (side && y >= TOP - 1 && y < 42) continue;
    const x0 = X(Math.min(LAST, y)) + (y > LAST ? y - LAST - 1 : 1);
    const x1 = X(Math.min(LAST, Math.max(FIRST, y))) + 1 + BAND - (y < FIRST + 1 ? FIRST + 1 - y : y > LAST ? y - LAST : 0);
    for (let x = x0; x < x1; x++) {
      const k = get(x, y);
      if (SHADED.includes(k)) set(x, y, k.toUpperCase());
      else if (k === '.') ground.add(`${x},${y}`);
    }
  }
const front = []; // x0, y0, x1, y1 (pixels), the row it stands on
for (const [side, X] of [L, R].entries()) {
  for (let i = 1; i < POSTS.length; i++) {
    const ya = POSTS[i - 1], yb = POSTS[i], xa = X(ya), xb = X(yb);
    for (const [up, k, under] of [[3, 'r', 's'], [7, 'q', 'r']])
      for (let y = ya; y <= yb; y++) {
        const x = Math.round(xa + ((xb - xa) * (y - ya)) / (yb - ya));
        const t = (y - ya) / (yb - ya), v = y - Math.round(up - (TALL - tall(ya)) * (up / TALL) * (1 - t));
        set(x, v, k);
        set(x + 1, v, under);
        front.push([x, v, x + 2, v + 1, y]);
      }
  }
  for (const y of POSTS) {
    const x = X(y) - 1, h = tall(y);
    for (let j = 0; j <= h; j++) for (let i = 0; i < 3; i++) set(x + i, y - h + j, j === 0 ? 'p' : i === 0 ? 'q' : i === 1 ? 'r' : 's');
    set(x, y - h + 1, 'p');
    if (y === POSTS[0] || y === POSTS[POSTS.length - 1]) for (let i = 0; i < 3; i++) set(x + i, y, 's'); // sunk in the ground
    front.push([x, y - h, x + 3, y + 1, y]);
  }
}
// ---- into sprite cells
const shadeRows = [];
for (let y = -UP; y < H; y++)
  for (let x = 0; x < W; x++) {
    if (!ground.has(`${x},${y}`) || get(x, y) !== '.') continue;
    const p = shadeRows[shadeRows.length - 1];
    if (p && p[1] === y && p[2] === x) p[2]++;
    else shadeRows.push([x, y, x + 1]);
  }
const grid = (at) => Array.from({ length: (UP + H) * CY }, (_, r) => Array.from({ length: W * CX }, (_, c) => at(Math.floor(c / CX), Math.floor(r / CY) - UP)).join(''));
const strips = [];
for (let y = 2; y < H; y++) {
  const s = [(L(y) + 1) * CX, (y + UP) * CY, R(y) * CX, (y + UP + 1) * CY], p = strips[strips.length - 1];
  if (p && p[0] === s[0] && p[2] === s[2]) p[3] = s[3];
  else strips.push(s);
}
const foot = (x, y) => y >= POSTS[0] && y <= POSTS[POSTS.length - 1] && (x === L(y) || x === R(y));
const out = {
  generated: { source: 'scripts/build-stone-bridge.mjs', note: 'After assets/refs/bridge/stone-bridge-ref.webp: paved deck with a bow, brick arch, wooden rails. One pixel = half a ground square.' },
  label: 'Stone bridge',
  kind: 'bridge',
  scale: 0.1,
  fixedScale: true,
  deck: [Math.min(...strips.map((s) => s[0])), strips[0][1], Math.max(...strips.map((s) => s[2])), (UP + H) * CY],
  strips,
  front: front.map(([x0, y0, x1, y1, y]) => [x0 * CX, (y0 + UP) * CY, x1 * CX, (y1 + UP) * CY, (y + UP + 1) * CY]),
  shade: shadeRows.map(([x0, y, x1]) => [x0 * CX, (y + UP) * CY, x1 * CX]),
  frontKeys: 'pqrs',
  palette: PALETTE,
  sprite: grid(() => ' '),
  colors: grid(() => '.'),
  bg: grid(get),
  solid: grid((x, y) => (foot(x, y) ? '#' : ' ')),
};
writeFileSync(new URL('../src/data/assets/stone-bridge.json', import.meta.url), JSON.stringify(out) + '\n');
console.log(`stone bridge: ${W}x${H} px, ${strips.length} strips, ${front.length} rail pieces`);
