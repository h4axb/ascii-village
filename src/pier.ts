// Piers: assets with a `deck` (the boards, in sprite cells) reach out over the
// water and carry whoever walks on them; their `legs` stand in it. This turns
// both into world space (ch / lines) for a placed pier, at any scale and
// rotation (the same geometry as the pixel masks, collision.ts).
import { assetOf } from './assets';
import { CH_EM } from './font';
import { spriteBounds, type Rect } from './collision';
import { TILE_LN, type Ent } from './world';

export interface Pier {
  id: string;
  deck: Rect;
  strips: Rect[]; // the boards themselves: the deck, or a bowed bridge's strips
  bounds: Rect; // all of it, posts included
  legs: { x: number; y: number }[]; // where each post meets the water
  dips: { x: number; y: number }[]; // where a hanging shoot's tip touches it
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
    const box = (q: readonly number[]): Rect => {
      const a = at(q[0], q[1]), b = at(q[2], q[3]);
      return { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
    };
    const deck = box(def.deck);
    const legs = (def.legs ?? []).map(([c, r]) => at(c, r));
    pier = {
      id: e.id,
      deck,
      strips: def.strips ? def.strips.map(box) : [deck],
      bounds,
      legs,
      dips: (def.dips ?? []).map(([c, r]) => at(c, r)),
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

// Do the boards carry all of a rect? (A bowed bridge's strips lie one below the
// other: each has to reach across it)
export function onBoards(piers: readonly Pier[], r: Rect): boolean {
  const E = 1e-6;
  return piers.some(({ deck: d, strips }) => {
    if (r.x0 < d.x0 - E || r.x1 > d.x1 + E || r.y0 < d.y0 - E || r.y1 > d.y1 + E) return false;
    let left = r.y1 - r.y0;
    for (const s of strips) {
      const h = Math.min(s.y1, r.y1) - Math.max(s.y0, r.y0);
      if (h <= E) continue;
      if (r.x0 < s.x0 - E || r.x1 > s.x1 + E) return false;
      left -= h;
    }
    return left < 1e-4;
  });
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
const FRONTS = new WeakMap<string[], Map<number, PierFront>>();
// `feetY`: where the player's feet are (lines); pieces with a row of their own
// only cover whoever stands behind it
export function pierFront(e: Ent, feetY = -Infinity): PierFront | null {
  const def = e.kind === 'bridge' ? assetOf(e.asset) : undefined;
  if (!def?.front) return null;
  const row = (feetY - e.y * TILE_LN) / (e.scale ?? 1); // (such an asset is never turned)
  const rects = def.front.filter((f) => f[4] === undefined || f[4] > row);
  if (!rects.length) return null;
  const keys = def.frontKeys;
  const mine = (c: number, r: number) => !keys || keys.includes(e.bg?.[r]?.[c] ?? '.');
  let cuts = FRONTS.get(e.sprite);
  if (!cuts) FRONTS.set(e.sprite, (cuts = new Map()));
  let f = cuts.get(rects.length);
  if (!f) {
    const cut = (rows: string[], blank: string) =>
      rows.map((l, r) => [...l].map((ch, c) => (mine(c, r) && rects.some(([c0, r0, c1, r1]) => c >= c0 && c < c1 && r >= r0 && r < r1) ? ch : blank)).join(''));
    f = { sprite: cut(e.sprite, ' '), colors: e.colors && cut(e.colors, '.'), bg: e.bg && cut(e.bg, '.') };
    cuts.set(rects.length, f);
  }
  return f;
}
