// ---------------------------------------------------------------------------
// THE GARDEN SLOT — one square of dug soil, placed tile by tile with the world
// editor (Assets → Garden). Every placed slot is a planting spot: the farm
// (farm.ts / App.tsx) grows its crops on them.
//
// Drawn on the fence's grid (FENCE_SCALE = 1/3: one tile = 12 glyphs x 6
// rows), so a slot is exactly one tile and lines up with the garden fence.
//
// The look (after the user's reference, style guide §0a):
//   shape    a rounded square, 10 cells x 5 rows (about 6 x 5 on screen),
//            the corners cut by one cell; grass to the next slot
//   height   level with the grass: one flat warm fill and a hairline edge a
//            step darker in the same hue, no lip, no cast shadow
//   details  square pixels (two cells side by side): five to seven on the
//            bed in three soft soil tones, and round it a few grass pixels
//            (lighter, darker, rarely a very soft light brown), so the bed
//            and the ground around it read as one
//   variety  every tile its own seed (its position): the specks,
//            the crumbs and the grass pixels all move
// ---------------------------------------------------------------------------

import { TILE_W, TILE_H } from './fence';

export interface SlotArt {
  sprite: string[];
  colors: string[];
  bg: string[];
  solid: string[];
}

export const GARDEN_SLOT_PALETTE: Record<string, string> = {
  B: '#b58758', // the soil
  O: '#a77b4c', // its hairline edge, a step darker in the same hue
  L: '#c49a6b', // a light speck
  M: '#bd9060', // a warm middle speck
  S: '#996d43', // a dark speck, a clod
  G: '#b2cc7d', // a lighter grass pixel
  D: '#93b062', // a darker grass pixel
  T: '#c6b883', // a very soft light brown on the grass
};

// a 32-bit integer hash, as fence.ts does it: deterministic per position
function h(...a: number[]): number {
  let n = 0x9e3779b9;
  for (const v of a) {
    n = (n ^ Math.imul(v | 0, 0x85ebca6b)) >>> 0;
    n ^= n >>> 15;
    n = Math.imul(n, 0xc2b2ae35) >>> 0;
    n ^= n >>> 13;
  }
  return (n & 0xffff) / 65535;
}

// The seed for a slot standing at (x, y) tiles.
export const gardenSlotSeed = (x: number, y: number) => (Math.round(x) * 31 + Math.round(y) * 17) & 0xffff;

const cache = new Map<number, SlotArt>();

export function gardenSlotArt(sd = 0): SlotArt {
  const hit = cache.get(sd);
  if (hit) return hit;
  const W = TILE_W;
  const H = TILE_H;
  const bg: string[][] = Array.from({ length: H }, () => Array(W).fill('.'));
  const ch: string[][] = Array.from({ length: H }, () => Array(W).fill(' '));
  const fg: string[][] = Array.from({ length: H }, () => Array(W).fill('.'));
  const put = (x: number, y: number, k: string, g = ' ', gk = '.') => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    bg[y][x] = k;
    ch[y][x] = g;
    fg[y][x] = g === ' ' ? k : gk;
  };
  // the rounded square: rows 0-4, row 5 the grass to the slot below
  const spans: [number, number][] = [[2, 9], [1, 10], [1, 10], [1, 10], [2, 9]];
  const inside = (x: number, y: number) => y >= 0 && y < spans.length && x >= spans[y][0] && x <= spans[y][1];
  for (let y = 0; y < spans.length; y++) {
    for (let x = spans[y][0]; x <= spans[y][1]; x++) {
      const edge = !inside(x, y - 1) || !inside(x, y + 1) || !inside(x - 1, y) || !inside(x + 1, y);
      put(x, y, edge ? 'O' : 'B');
    }
  }
  // A detail is one SQUARE pixel: a cell is about 0.6 wide to 1 tall, so a
  // square on screen is two cells side by side (px below).
  const px = (x: number, y: number, k: string) => {
    put(x, y, k);
    put(x + 1, y, k);
  };
  // pixel details on the bed: five to seven square pixels in three soft
  // tones (light, a warm middle, dark), now and then two side by side (a
  // clod); never on the edge, never two on one spot
  const taken = new Set<string>();
  const n = 5 + Math.floor(h(sd, 3) * 3);
  for (let i = 0; i < n; i++) {
    const x = 2 + 2 * Math.floor(h(sd, 4, i) * 4);
    const y = 1 + Math.floor(h(sd, 5, i) * 3);
    if (taken.has(`${x},${y}`)) continue;
    taken.add(`${x},${y}`);
    const t = h(sd, 6, i);
    const k = t < 0.4 ? 'S' : t < 0.75 ? 'M' : 'L';
    px(x, y, k);
    if (k === 'S' && x < 8 && h(sd, 7, i) < 0.3 && !taken.has(`${x + 2},${y}`)) {
      taken.add(`${x + 2},${y}`);
      px(x + 2, y, 'O');
    }
  }
  // the transition onto the grass: a few square pixels round the bed, in
  // grass tones (lighter, darker) and only now and then a very soft light
  // brown — at its corners and along the row below it
  const spots: [number, number][] = [[0, 0], [10, 0], [0, 4], [10, 4], [1, 5], [3, 5], [5, 5], [7, 5], [9, 5]];
  const m = 3 + (h(sd, 11) < 0.5 ? 1 : 0);
  for (let i = 0; i < m && spots.length; i++) {
    const [x, y] = spots.splice(Math.floor(h(sd, 8, i) * spots.length), 1)[0];
    const t = h(sd, 9, i);
    px(x, y, t < 0.15 ? 'T' : t < 0.6 ? 'G' : 'D');
  }
  const art: SlotArt = {
    sprite: ch.map((r) => r.join('')),
    colors: fg.map((r) => r.join('')),
    bg: bg.map((r) => r.join('')),
    // level with the ground: never blocks
    solid: Array.from({ length: H }, () => ' '.repeat(W)),
  };
  cache.set(sd, art);
  return art;
}

export const GARDEN_SLOT = gardenSlotArt(0);
