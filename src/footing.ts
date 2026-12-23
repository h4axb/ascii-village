// Where the player's feet can stand, by the pixel: on every ground square
// drawn as land (sand, grass, the wet edge of the beach) and on a pier's
// boards. Only the feet count; the body may reach over the water.
//
// The player moves tile by tile, and a coast or a pier's edge rarely falls on
// a tile. So a spot where the feet would hang over the edge a little still
// counts, and the player is drawn moved by just that bit (footNudge): the
// soles come to stand exactly at the edge, on the last pixel of it.
// Likewise at a solid object (footSpot): a tile whose shoes would overlap it a
// little is stood on right beside it, so a post stops the player at its own
// pixels from every side, not a tile's rest before it on one of them.
import { CH_EM } from './font';
import { GROUND_W, GROUND_H, TILE_CH, TILE_LN, type Ent } from './world';
import { feetRect, cliffCell, pixelBlocked, type CollisionDoc, type Rect } from './collision';
import { piersOf, type Pier } from './pier';
import { terrainField } from './terrain';
import { onElevationEdit } from './elevation';

export interface Nudge {
  x: number; // ch
  y: number; // lines
}
const NONE: Nudge = { x: 0, y: 0 };
// at most half a tile, so no two tiles share a spot; the nearest first
const SHIFTS: Nudge[] = [];
const HALF = { x: TILE_CH / 2, y: TILE_LN / 2 };
const PX = 0.15; // ch: a pixel of the player's own art
for (let sx = -13; sx <= 13; sx++) for (let sy = -10; sy <= 10; sy++) SHIFTS.push({ x: sx * PX, y: (sy * TILE_LN) / 20 });
const far = (n: Nudge) => Math.hypot(n.x * CH_EM, n.y);
SHIFTS.sort((a, b) => far(a) - far(b));

// Is every bit of the feet on land or on a pier's boards?
function carried(r: Rect, piers: readonly Pier[], noRock: boolean): boolean {
  const f = terrainField();
  const k = f.bgH / GROUND_H; // squares per line
  const E = 1e-6;
  if (r.x0 < 0 || r.y0 < 0 || r.x1 > GROUND_W || r.y1 > GROUND_H) return false;
  for (let by = Math.floor(r.y0 * k + E); by <= Math.ceil(r.y1 * k - E) - 1; by++)
    for (let bx = Math.floor(r.x0 + E); bx <= Math.ceil(r.x1 - E) - 1; bx++) {
      if (!f.blockWater[by * f.bgW + bx]) {
        if (noRock && cliffCell(bx, Math.floor((by + 0.5) / k))) return false;
        continue;
      }
      // over the water: the part of the feet on this square has to be on a deck
      const x0 = Math.max(r.x0, bx), x1 = Math.min(r.x1, bx + 1);
      const y0 = Math.max(r.y0, by / k), y1 = Math.min(r.y1, (by + 1) / k);
      if (!piers.some(({ deck: d }) => x0 >= d.x0 - E && x1 <= d.x1 + E && y0 >= d.y0 - E && y1 <= d.y1 + E)) return false;
    }
  return true;
}

let cache = new Map<string, Nudge | null>();
let cacheKey: { field: unknown; piers: string } = { field: null, piers: '' };
// How far the player at tile (px, py) is moved so the feet stand on firm
// ground; null: they can't stand there
export function footNudge(ents: readonly Ent[], px: number, py: number): Nudge | null {
  const piers = piersOf(ents);
  const field = terrainField();
  const pk = piers.map((p) => `${p.id}:${p.deck.x0},${p.deck.y0},${p.deck.x1},${p.deck.y1}`).join('|');
  if (cacheKey.field !== field || cacheKey.piers !== pk) {
    cache = new Map();
    cacheKey = { field, piers: pk };
  }
  const key = `${px},${py}`;
  let n = cache.get(key);
  if (n === undefined) {
    const r = feetRect(px, py);
    n =
      SHIFTS.find((s, i) => carried({ x0: r.x0 + s.x, y0: r.y0 + s.y, x1: r.x1 + s.x, y1: r.y1 + s.y }, piers, i > 0)) ?? null;
    if (n && !n.x && !n.y) n = NONE;
    cache.set(key, n);
  }
  return n;
}
// Can the feet go from one tile to its neighbour (no gap of water between)?
export function footStep(ents: readonly Ent[], from: { x: number; y: number } | null, px: number, py: number): boolean {
  if (!footNudge(ents, px, py)) return false;
  // straight steps only: a diagonal one may cut a corner of the coast
  if (!from || Math.abs(from.x - px) + Math.abs(from.y - py) !== 1) return true;
  return !footNudge(ents, from.x, from.y) || !!footNudge(ents, (from.x + px) / 2, (from.y + py) / 2);
}

// ---- beside solid objects ----
const moved = (r: Rect, n: Nudge): Rect => ({ x0: r.x0 + n.x, y0: r.y0 + n.y, x1: r.x1 + n.x, y1: r.y1 + n.y });
let spots = new WeakMap<readonly Ent[], { doc: unknown; field: unknown; at: Map<string, Nudge | null> }>();
onElevationEdit(() => (spots = new WeakMap())); // the cliffs moved
// How far the player at tile (px, py) is moved so the shoes stand on firm
// ground and touch nothing solid; null: no room for them there
export function footSpot(ents: readonly Ent[], doc: CollisionDoc | undefined, px: number, py: number, excludeId?: string): Nudge | null {
  const field = terrainField();
  let c = spots.get(ents);
  if (!c || c.doc !== doc || c.field !== field) spots.set(ents, (c = { doc, field, at: new Map() }));
  const key = `${px},${py},${excludeId ?? ''}`;
  let n = c.at.get(key);
  if (n !== undefined) return n;
  n = footNudge(ents, px, py);
  const r = feetRect(px, py);
  if (n && pixelBlocked(ents, doc, moved(r, n), { excludeId })) {
    // only what has a solid pixel within reach of the shifts matters
    const reach = { x0: r.x0 - HALF.x, y0: r.y0 - HALF.y, x1: r.x1 + HALF.x, y1: r.y1 + HALF.y };
    const near = ents.filter((e) => e.id !== excludeId && pixelBlocked([e], doc, reach));
    const piers = piersOf(ents);
    n = SHIFTS.find((s) => !pixelBlocked(near, doc, moved(r, s)) && carried(moved(r, s), piers, true)) ?? null;
  }
  c.at.set(key, n);
  return n;
}
// Can the shoes go from one tile's spot to the next one's: nothing solid and no
// water on the way (everything they sweep over)?
export function footWalk(
  ents: readonly Ent[],
  doc: CollisionDoc | undefined,
  from: { x: number; y: number } | null,
  px: number,
  py: number,
  excludeId?: string,
): boolean {
  const n = footSpot(ents, doc, px, py, excludeId);
  if (!n || !footStep(ents, from, px, py)) return false;
  if (!from || Math.abs(from.x - px) > 1 || Math.abs(from.y - py) > 1) return true; // a look-ahead, not a step
  const b = moved(feetRect(px, py), n);
  const a = moved(feetRect(from.x, from.y), footSpot(ents, doc, from.x, from.y, excludeId) ?? NONE);
  return !pixelBlocked(ents, doc, { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }, { excludeId });
}

// ---- the rest of a step that is refused ----
const FINE = { x: 0.05, y: 0.03 }; // ch, lines: a third of a pixel of the player's art
const REACH = { x: TILE_CH * 0.85, y: TILE_LN * 0.85 }; // less than the step itself
// Pushed from tile (px, py), its shoes standing at offset `from`, towards
// (dx, 0) or (0, dy) where the next tile is refused: the offset at which the
// shoes come to touch what is in the way (or the water's edge)
export function footPress(ents: readonly Ent[], doc: CollisionDoc | undefined, px: number, py: number, from: Nudge, dx: number, dy: number): Nudge {
  const r = moved(feetRect(px, py), from);
  const ax = dx ? 'x' : 'y';
  const d = dx || dy;
  const room = REACH[ax] - d * from[ax];
  if (room <= 0) return from;
  const at = (v: number): Nudge => ({ ...from, [ax]: from[ax] + d * v });
  const reach = moved(feetRect(px, py), at(room));
  const all = { x0: Math.min(r.x0, reach.x0), y0: Math.min(r.y0, reach.y0), x1: Math.max(r.x1, reach.x1), y1: Math.max(r.y1, reach.y1) };
  const near = ents.filter((e) => pixelBlocked([e], doc, all));
  const piers = piersOf(ents);
  let v = 0;
  for (let t = FINE[ax]; t <= room; t += FINE[ax]) {
    const n = moved(feetRect(px, py), at(t));
    if (pixelBlocked(near, doc, n) || !carried(n, piers, true)) break;
    v = t;
  }
  return v ? at(v) : from;
}
// Can the shoes go straight from one offset to another (each at its own tile)?
export function footClear(ents: readonly Ent[], doc: CollisionDoc | undefined, a: { x: number; y: number; off: Nudge }, b: { x: number; y: number; off: Nudge }): boolean {
  if (Math.abs(b.off.x) > REACH.x || Math.abs(b.off.y) > REACH.y) return false;
  const p = moved(feetRect(a.x, a.y), a.off);
  const q = moved(feetRect(b.x, b.y), b.off);
  const hull = { x0: Math.min(p.x0, q.x0), y0: Math.min(p.y0, q.y0), x1: Math.max(p.x1, q.x1), y1: Math.max(p.y1, q.y1) };
  return !pixelBlocked(ents, doc, hull) && carried(hull, piersOf(ents), true);
}
