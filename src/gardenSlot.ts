// ---------------------------------------------------------------------------
// THE GARDEN SLOT — one square of dug soil, placed tile by tile with the world
// editor (Assets → Garden). Every placed slot is a planting spot: the farm
// (farm.ts / App.tsx) grows its crops on them.
//
// Drawn on the fence's grid (FENCE_SCALE = 1/3: one tile = 12 glyphs x 6
// rows), so a slot is exactly one tile and lines up with the garden fence.
//
// The look (glyph-asset style guide §0a):
//   shape    a square, 10 cells x 5 rows (about 6 x 5 on screen), only the
//            corners rounded; one cell of grass to the next slot
//   height   LEVEL with the grass, like real dug soil: no raised rim, no
//            front lip, no cast shadow; only the top edge a hair darker,
//            where the grass leans over it
//   surface  flat mottled soil from the theme's dirt (ground.dirt #b08d5f,
//            warmed a little), a few pebbles (the only glyphs) and dark
//            clods; the outline frays into crumbs on the grass
//   variety  every tile its own seed (its position), so a field of slots
//            never repeats: the top corners, the mottling, the pebbles and
//            the crumbs all change
// ---------------------------------------------------------------------------

import { TILE_W, TILE_H } from './fence';

export interface SlotArt {
  sprite: string[];
  colors: string[];
  bg: string[];
  solid: string[];
}

export const GARDEN_SLOT_PALETTE: Record<string, string> = {
  L: '#cfa274', // lit soil
  B: '#b8875b', // soil (the theme's dirt, warmed)
  S: '#a2734d', // soft shade, the top edge
  R: '#8c5e42', // a dark clod
  C: '#a9b768', // a tuft of grass creeping onto the soil
  o: '#ecd6ad', // a pebble (glyph)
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
  const e = (k: number, p: number) => (h(sd, k) < p ? 1 : 0);
  // the square: rows 0-4, only the corners cut (the top ones per slot)
  const spans: [number, number][] = [[2 + e(1, 0.3), 9 - e(2, 0.3)], [1, 10], [1, 10], [1, 10], [2, 9]];
  const inside = (x: number, y: number) => y >= 0 && y < spans.length && x >= spans[y][0] && x <= spans[y][1];
  for (let y = 0; y < spans.length; y++) {
    for (let x = spans[y][0]; x <= spans[y][1]; x++) {
      const top = !inside(x, y - 1);
      const edge = top || !inside(x, y + 1) || !inside(x - 1, y) || !inside(x + 1, y);
      const m = h(sd, Math.floor((x + (y % 2)) / 3), Math.floor(y / 2), 1) * 0.75 + h(sd, x, y, 2) * 0.25;
      let k = m > 0.74 ? 'L' : m < 0.22 ? 'S' : 'B';
      if (top && h(sd, x, 5) < 0.5) k = 'S';
      if (edge && !top && h(sd, x, y, 6) < 0.07) k = 'C';
      const r = h(sd, x, y, 3);
      if (!edge && r < 0.04) put(x, y, 'R');
      else if ((k === 'L' || k === 'B') && r < 0.15) put(x, y, k, '·', 'o');
      else put(x, y, k);
    }
  }
  // the dimple where the seed goes
  put(5, 2, 'S');
  put(6, 2, 'S');
  // crumbs on the grass, thinning out with distance
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (inside(x, y)) continue;
      let d = 99;
      for (let yy = 0; yy < spans.length; yy++)
        for (let xx = spans[yy][0]; xx <= spans[yy][1]; xx++) d = Math.min(d, Math.max(Math.abs(x - xx), Math.abs(y - yy)));
      const p = d === 1 ? 0.11 : d === 2 ? 0.025 : 0;
      if (h(sd, x, y, 8) < p) {
        const c = h(sd, x, y, 9);
        put(x, y, c < 0.45 ? 'B' : c < 0.8 ? 'S' : 'R');
      }
    }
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
