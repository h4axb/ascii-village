// Walking on foot (App.tsx tryMove). The shoes move freely, not on the map's
// tiles: a step goes on from wherever they stand (a tile's length, or the
// small part of one that a frame needs). What is in the
// way stops them at its very edge, and the next steps count from there, on
// each axis by itself.
//  - two directions held: the one that is free goes on, so the shoes run along
//    an outline, pixel square by pixel square, always touching it;
//  - one direction held: they round the corner of a pixel square, but stand
//    still at a straight wall.
import { TILE_CH, TILE_LN, type Ent } from './world';
import { PLAYER_FEET, cliffHitsRect, pixelBlocked, type CollisionDoc, type Rect } from './collision';
import { carried } from './footing';
import { piersOf } from './pier';
import { WORLD_ASPECT } from './font';

export interface Pos {
  x: number; // ch: where the player's tile 0,0 corner is drawn
  y: number; // lines
}
export interface Ground {
  ents: readonly Ent[];
  doc: CollisionDoc | undefined;
  // what is not pixels: painted tiles, boxes, Mitchy, the map's edge
  wall: (feet: Rect) => boolean;
  excludeId?: string;
}
// what a held direction slides round to, kept while the same keys are held
export interface Hold {
  dx: number;
  dy: number;
  side: number; // -1 / 1: which way it rounds corners (0: not yet)
  axis: 'x' | 'y' | null; // two directions, both stopped: the one that goes on
}
export interface Step {
  path: Pos[]; // the corners passed, the end last; empty: no move
  length: number; // in tiles' widths, true to the eye
}

const N = 80; // a tile-long step's parts
export const FRAME_PARTS = 8; // the game walks a tenth of a tile at a time
const PART = { x: TILE_CH / N, y: TILE_LN / N }; // a third of the player's pixels
// how far round a corner one direction slides, sideways and up/down: a square
// of an object's or the ground's drawing; the coast's squares form longer runs
const CORNER = { x: 1.1, y: 0.65 };
const COAST = { x: TILE_CH, y: 1.25 };
const AHEAD = { x: 0.3, y: 0.18 }; // so much must be free beyond the corner

const feetAt = (p: Pos): Rect => ({ x0: PLAYER_FEET.x0 + p.x, x1: PLAYER_FEET.x1 + p.x, y0: PLAYER_FEET.y0 + p.y, y1: PLAYER_FEET.y1 + p.y });
const grown = (r: Rect, x: number, y: number): Rect => ({ x0: r.x0 - x, x1: r.x1 + x, y0: r.y0 - y, y1: r.y1 + y });
export const lengthOf = (a: Pos, b: Pos) => Math.hypot(b.x - a.x, (b.y - a.y) * WORLD_ASPECT) / TILE_CH;

type Hit = 'solid' | 'coast' | null;
// what the shoes would touch at a place near `from`
function probe(g: Ground, from: Pos): (p: Pos) => Hit {
  const all = grown(feetAt(from), TILE_CH * 2.1, TILE_LN * 2.1);
  const near = g.ents.filter((e) => e.id !== g.excludeId && pixelBlocked([e], g.doc, all, { rock: false }));
  const piers = piersOf(g.ents);
  return (p) => {
    const f = feetAt(p);
    if (g.wall(f) || pixelBlocked(near, g.doc, f, { rock: false })) return 'solid';
    return cliffHitsRect(f) || !carried(f, piers, true) ? 'coast' : null;
  };
}
export const canStand = (g: Ground, p: Pos) => !probe(g, p)(p);

// The item in the way of a push: what stops the shoes a hair further on
export function touches(g: Ground, p: Pos, dx: number, dy: number, id: string): boolean {
  const q = { x: p.x + dx * 0.3, y: p.y + dy * 0.18 };
  return !!probe(g, p)(q) && !probe({ ...g, excludeId: id }, p)(q);
}

export function walkStep(g: Ground, from: Pos, dx: number, dy: number, hold: Hold, parts = N): Step {
  const hit = probe(g, from);
  let p = { ...from };
  const path: Pos[] = [];
  let heading = '';
  // one part of the way; the path gets a point at each turn
  const go = (sx: number, sy: number) => {
    const h = `${sx},${sy}`;
    if (h !== heading && heading) path.push(p);
    heading = h;
    p = { x: p.x + sx * PART.x, y: p.y + sy * PART.y };
  };
  const to = (sx: number, sy: number, k = 1) => ({ x: p.x + sx * PART.x * k, y: p.y + sy * PART.y * k });

  // the nearest corner to round so that (sx, sy) is free again: parts to go
  // sideways (signed), 0 for none
  const corner = (sx: number, sy: number): number => {
    const across = sx ? 'y' : 'x';
    const why = hit(to(sx, sy));
    const max = Math.round((why === 'coast' ? COAST : CORNER)[across] / PART[across]);
    const ahead = Math.ceil(sx ? AHEAD.x / PART.x : AHEAD.y / PART.y);
    const open: Record<number, boolean> = { [-1]: true, 1: true };
    for (let k = 1; k <= max; k++)
      for (const side of hold.side ? [hold.side, -hold.side] : [-1, 1]) {
        if (!open[side]) continue;
        const q = sx ? { x: p.x, y: p.y + side * k * PART.y } : { x: p.x + side * k * PART.x, y: p.y };
        if (hit(q)) {
          open[side] = false;
          continue;
        }
        let free = true;
        for (let a = 1; a <= ahead && free; a++) free = !hit({ x: q.x + sx * a * PART.x, y: q.y + sy * a * PART.y });
        if (free) return side * k;
      }
    return 0;
  };

  let left = parts;
  while (left > 0) {
    if (dx && dy && !hold.axis) {
      if (!hit(to(dx, dy))) go(dx, dy);
      else if (!hit(to(dx, 0))) go(dx, 0);
      else if (!hit(to(0, dy))) go(0, dy);
      else {
        // both stopped: round the nearer corner, and keep to that way
        const cx = corner(dx, 0);
        const cy = corner(0, dy);
        if (!cx && !cy) break;
        hold.axis = !cx || (cy && Math.abs(cy * PART.x) <= Math.abs(cx * PART.y) * WORLD_ASPECT) ? 'y' : 'x';
        hold.side = 0;
        continue;
      }
      left--;
      continue;
    }
    const sx = dx && dy ? (hold.axis === 'x' ? dx : 0) : dx;
    const sy = dx && dy ? (hold.axis === 'y' ? dy : 0) : dy;
    // (the other held direction still counts, wherever it is free)
    if (dx && dy && !hit(to(dx, dy))) {
      go(dx, dy);
      left--;
      continue;
    }
    if (!hit(to(sx, sy))) {
      go(sx, sy);
      left--;
      continue;
    }
    const k = corner(sx, sy);
    if (!k) {
      if (dx && dy && !hit(to(dx - sx, dy - sy))) {
        // nothing left this way: the other one again
        hold.axis = null;
        continue;
      }
      break;
    }
    hold.side = Math.sign(k);
    for (let i = 0; i < Math.abs(k) && left > 0; i++, left--) go(sx ? 0 : hold.side, sx ? hold.side : 0);
  }
  if (heading) path.push(p);
  let length = 0;
  path.forEach((q, i) => (length += lengthOf(i ? path[i - 1] : from, q)));
  return { path, length };
}

// `dist` (tiles' widths) further along a way: where that is, and what is left
export function along(way: readonly Pos[], dist: number): Pos[] {
  let left = dist;
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1], b = way[i];
    const d = lengthOf(a, b);
    if (left < d) return [{ x: a.x + ((b.x - a.x) * left) / d, y: a.y + ((b.y - a.y) * left) / d }, ...way.slice(i)];
    left -= d;
  }
  return way.slice(-1);
}
export const wayLength = (way: readonly Pos[]) => way.reduce((l, q, i) => l + (i ? lengthOf(way[i - 1], q) : 0), 0);
