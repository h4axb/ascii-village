// Piers: assets with a `deck` (the boards, in sprite cells) reach out over the
// water and carry whoever walks on them; their `legs` stand in it. This turns
// both into world space (ch / lines) for a placed pier, at any scale and
// rotation (the same geometry as the pixel masks, collision.ts).
import { assetOf } from './assets';
import { CH_EM } from './font';
import { spriteBounds, type Rect } from './collision';
import { TILE_CH, TILE_LN, isWater, type Ent } from './world';

export interface Pier {
  id: string;
  deck: Rect;
  bounds: Rect; // all of it, posts included
  legs: { x: number; y: number }[]; // where each post meets the water
}

const CACHE = new WeakMap<Ent, Pier | null>();
function pierOf(e: Ent): Pier | null {
  const hit = CACHE.get(e);
  if (hit !== undefined) return hit;
  const def = e.kind === 'bridge' ? assetOf(e.asset) : undefined;
  let pier: Pier | null = null;
  if (def?.deck) {
    const cols = Math.max(...e.sprite.map((l) => l.length));
    const k = e.scale ?? 1;
    const bounds = spriteBounds(e, cols);
    const cx = (bounds.x0 + bounds.x1) / 2;
    const cy = (bounds.y0 + bounds.y1) / 2;
    // sprite cell corner -> world: about the centre in em, turned clockwise
    const at = (c: number, r: number) => {
      let dx = (c - cols / 2) * k * CH_EM;
      let dy = (r - e.sprite.length / 2) * k;
      for (let i = 0; i < (e.rotation ?? 0); i++) [dx, dy] = [-dy, dx];
      return { x: cx + dx / CH_EM, y: cy + dy };
    };
    const a = at(def.deck[0], def.deck[1]);
    const b = at(def.deck[2], def.deck[3]);
    pier = {
      id: e.id,
      deck: { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) },
      bounds,
      legs: (def.legs ?? []).map(([c, r]) => at(c, r)),
    };
  }
  CACHE.set(e, pier);
  return pier;
}

export function piersOf(ents: readonly Ent[]): Pier[] {
  const out: Pier[] = [];
  for (const e of ents) {
    const p = pierOf(e);
    if (p) out.push(p);
  }
  return out;
}

// Do the feet stand on a pier (or a step from it), every part of them on its
// boards or on dry land? A step away counts so the beach right at its foot is
// no snag, where only the head would reach over the water.
export function feetOnPier(ents: readonly Ent[], feet: Rect): boolean {
  for (const { deck } of piersOf(ents)) {
    if (feet.x1 <= deck.x0 - TILE_CH || feet.x0 >= deck.x1 + TILE_CH || feet.y1 <= deck.y0 - TILE_LN || feet.y0 >= deck.y1 + TILE_LN) continue;
    const carried = (x: number, y: number) =>
      (x >= deck.x0 && x <= deck.x1 && y >= deck.y0 && y <= deck.y1) || !isWater(Math.floor(x / TILE_CH), Math.floor(y / TILE_LN));
    const E = 1e-6;
    if ([feet.x0 + E, feet.x1 - E].every((x) => [feet.y0 + E, feet.y1 - E].every((y) => carried(x, y)))) return true;
  }
  return false;
}

// Does a rect (a boat) run into a pier, posts included?
export function pierHitsRect(ents: readonly Ent[], r: Rect): boolean {
  return piersOf(ents).some(({ bounds: b }) => r.x1 > b.x0 && r.x0 < b.x1 && r.y1 > b.y0 && r.y0 < b.y1);
}
