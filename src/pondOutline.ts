// The interaction outline of a glyph pond: round its water, pixel by pixel,
// not round the grass and reeds of its bank. What the water encloses (an
// island, lilies) gets no line of its own, and the line passes behind what
// rises over the water's edge (the asset's `over` keys: the island's tree).
import { assetOf } from './assets';
import type { Ent } from './world';

export interface PondOutline {
  w: number;
  h: number;
  water: string; // svg path over the sprite's cells: the water, its inside filled
  clip?: string; // css clip-path that leaves out what rises over it
  crown?: { x: number; y: number; w: number; h: number }; // the box of what rises over it, in cells
}
const CACHE = new WeakMap<string[], PondOutline | null>();
export function pondOutline(e: Ent): PondOutline | null {
  if (!e.sway || !e.colors) return null;
  let o = CACHE.get(e.colors);
  if (o === undefined) CACHE.set(e.colors, (o = trace(e.colors, e.bg, e.sway, assetOf(e.asset)?.over ?? '', assetOf(e.asset)?.afloat ?? '')));
  return o;
}

function trace(colors: string[], bg: string[] | undefined, waterKeys: string, overKeys: string, afloat: string): PondOutline | null {
  const h = colors.length;
  const w = Math.max(...colors.map((l) => l.length));
  const isWater = (x: number, y: number) => waterKeys.includes(colors[y]?.[x] || ' ') || afloat.includes(bg?.[y]?.[x] || ' ');
  const isOver = (x: number, y: number) => overKeys !== '' && overKeys.includes(bg?.[y]?.[x] || ' ');
  // everything the outside can't reach is inside the pond
  const out = new Set<number>();
  const todo: [number, number][] = [[-1, -1]];
  while (todo.length) {
    const [x, y] = todo.pop()!;
    const i = (y + 1) * (w + 2) + x + 1;
    if (x < -1 || y < -1 || x > w || y > h || out.has(i) || isWater(x, y) || isOver(x, y)) continue;
    out.add(i);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const rows = colors.map((_, y) => {
    const wet = [...Array(w).keys()].filter((x) => isWater(x, y));
    return [...Array(w).keys()].map(
      // (what rises over the edge counts only where the row has water on both sides of it)
      (x) => !out.has((y + 1) * (w + 2) + x + 1) && (!isOver(x, y) || (wet[0] < x && x < wet[wet.length - 1])),
    );
  });
  const spans = (row: boolean[]) => {
    const s: [number, number][] = [];
    row.forEach((on, x) => on && (s.length && s[s.length - 1][1] === x ? (s[s.length - 1][1] = x + 1) : s.push([x, x + 1])));
    return s;
  };
  // (a hair taller than a row, so no seam shows between them)
  const water = rows.flatMap((r, y) => spans(r).map(([a, b]) => `M${a} ${y}H${b}V${Math.min(h, y + 1.02)}H${a}Z`)).join('');
  if (!water) return null;
  const pc = (x: number, y: number) => `${((x / w) * 100).toFixed(3)}% ${((y / h) * 100).toFixed(3)}%`;
  const holes = colors.flatMap((_, y) =>
    spans([...Array(w).keys()].map((x) => isOver(x, y))).map(([a, b]) => [pc(a, y), pc(b, y), pc(b, y + 1), pc(a, y + 1), pc(a, y), '-10% -10%'].join(',')),
  );
  const clip = holes.length ? `polygon(evenodd,-10% -10%,110% -10%,110% 110%,-10% 110%,-10% -10%,${holes.join(',')})` : undefined;
  const tops = colors.flatMap((_, y) => spans([...Array(w).keys()].map((x) => isOver(x, y))).map(([a, b]) => ({ a, b, y })));
  const x0 = Math.min(...tops.map((t) => t.a)), y0 = Math.min(...tops.map((t) => t.y));
  const crown = tops.length ? { x: x0, y: y0, w: Math.max(...tops.map((t) => t.b)) - x0, h: Math.max(...tops.map((t) => t.y)) + 1 - y0 } : undefined;
  return { w, h, water, clip, crown };
}
