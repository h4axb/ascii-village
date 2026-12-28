// Piers: assets with a `deck` (the boards, in sprite cells) reach out over the
// water and carry whoever walks on them; their `legs` stand in it. This turns
// both into world space (ch / lines) for a placed pier, at any scale and
// rotation (the same geometry as the pixel masks, collision.ts).
import { assetOf } from './assets';
import { CH_EM } from './font';
import { spriteBounds, type Rect } from './collision';
import type { Ent } from './world';

export interface Pier {
  id: string;
  deck: Rect;
  bounds: Rect; // all of it, posts included
  legs: { x: number; y: number }[]; // where each post meets the water
  foot: number; // the front posts' waterline: feet above it are behind them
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
    const legs = (def.legs ?? []).map(([c, r]) => at(c, r));
    pier = {
      id: e.id,
      deck: { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) },
      bounds,
      legs,
      // (a hanging bridge has no legs: its near posts' own feet)
      foot: Math.max(-Infinity, ...(legs.length ? legs.map((l) => l.y) : (def.front ?? []).map((f) => at(f[2], f[3]).y))),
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

// Does a rect (a boat) run into a pier, posts included?
export function pierHitsRect(ents: readonly Ent[], r: Rect): boolean {
  return piersOf(ents).some(({ bounds: b }) => r.x1 > b.x0 && r.x0 < b.x1 && r.y1 > b.y0 && r.y0 < b.y1);
}

// The posts in front, on their own (the asset's `front` rects cut out of its
// art): drawn a second time over whoever stands on the boards behind them
export interface PierFront {
  sprite: string[];
  colors?: string[];
  bg?: string[];
}
const FRONTS = new WeakMap<string[], PierFront | null>();
export function pierFront(e: Ent): PierFront | null {
  const rects = e.kind === 'bridge' ? assetOf(e.asset)?.front : undefined;
  if (!rects) return null;
  let f = FRONTS.get(e.sprite);
  if (!f) {
    const cut = (rows: string[], blank: string) =>
      rows.map((l, r) => [...l].map((ch, c) => (rects.some(([c0, r0, c1, r1]) => c >= c0 && c < c1 && r >= r0 && r < r1) ? ch : blank)).join(''));
    f = { sprite: cut(e.sprite, ' '), colors: e.colors && cut(e.colors, '.'), bg: e.bg && cut(e.bg, '.') };
    FRONTS.set(e.sprite, f);
  }
  return f;
}
