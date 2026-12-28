// A glyph pond with more water (the world editor's "Water surface"): pixel
// columns and rows of open water are doubled, those that hold nothing but
// water, bank and grass. The islet, its tree and the lilies keep their
// drawing and size, and the edge keeps its steps, tones and width: it only
// runs on for longer. One pond pixel is 2 characters x 1 row.
import type { AssetDef } from './assets';

export interface PondWater {
  w?: number; // pixel columns added
  h?: number; // pixel rows added
}
export const POND_WATER_MAX = { w: 16, h: 8 }; // (beyond, the edge's steps get too long to look grown)
export const POND_PX = 2;

interface Open {
  cols: number[]; // where a pixel column may be doubled, in the order they are used
  rows: number[];
  isle: { x: number; y: number }; // the islet's middle: it keeps its place on the map
}
const OPEN = new WeakMap<string[], Open | null>();

const isWaterIn = (def: AssetDef, y: number, x: number) => !!def.sway && def.sway.includes(def.colors?.[y]?.[x] || ' ');

// Spread over the list: every new line lies as far from the used ones as it can
function spread(list: number[]): number[] {
  const left = [...list];
  const out: number[] = [];
  while (left.length) {
    const far = (v: number) => (out.length ? Math.min(...out.map((o) => Math.abs(o - v))) : -Math.abs(v - list[list.length >> 1]));
    const best = left.reduce((a, b) => (far(b) > far(a) ? b : a));
    out.push(best);
    left.splice(left.indexOf(best), 1);
  }
  return out;
}

function openOf(def: AssetDef): Open | null {
  if (!def.sway || !def.colors || !def.bg) return null;
  const hit = OPEN.get(def.colors);
  if (hit !== undefined) return hit;
  const H = def.colors.length;
  const W = Math.floor(Math.max(...def.colors.map((l) => l.length)) / POND_PX);
  const water = (x: number, y: number) => isWaterIn(def, y, x * POND_PX);
  // the open, deep water: the pond's most used tone. Only lines that run through a lot of it are doubled,
  // so neither the light rim nor the narrow tips grow into strips.
  const tones = new Map<string, number>();
  for (const l of def.colors) for (const k of l) if (def.sway.includes(k)) tones.set(k, (tones.get(k) ?? 0) + 1);
  const deep = [...tones].sort((a, b) => b[1] - a[1])[0]?.[0];
  const kept = (def.over ?? '') + (def.afloat ?? '');
  // the bank: all that is reached from outside without crossing water
  const bank = new Set<number>();
  const todo: [number, number][] = [[-1, -1]];
  while (todo.length) {
    const [x, y] = todo.pop()!;
    const i = (y + 1) * (W + 2) + x + 1;
    if (x < -1 || y < -1 || x > W || y > H || bank.has(i) || water(x, y)) continue;
    bank.add(i);
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  // inside, but no water: the islet and what floats
  const solid = (x: number, y: number) => {
    const px = (def.bg![y] ?? '').slice(x * POND_PX, (x + 1) * POND_PX); // (a lily may fill half a pixel)
    return [...px].some((k) => kept.includes(k)) || (!water(x, y) && !bank.has((y + 1) * (W + 2) + x + 1));
  };
  const lines = (n: number, m: number, at: (i: number, j: number) => [number, number]) => {
    const wet = Array.from({ length: n }, (_, i) => {
      let c = 0;
      for (let j = 0; j < m; j++) {
        const [x, y] = at(i, j);
        if (solid(x, y)) return 0;
        if (def.colors![y][x * POND_PX] === deep) c++;
      }
      return c;
    });
    const top = Math.max(...wet);
    return spread(wet.flatMap((c, i) => (c > 0 && c >= top * 0.6 ? [i] : [])));
  };
  // (the islet is the biggest enclosed thing: the middle of all enclosed cells is close enough)
  let sx = 0, sy = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid(x, y)) { sx += x; sy += y; n++; }
  const open = {
    cols: lines(W, H, (i, j) => [i, j]),
    rows: lines(H, W, (i, j) => [j, i]),
    isle: n ? { x: sx / n, y: sy / n } : { x: W / 2, y: H / 2 },
  };
  const out = open.cols.length || open.rows.length ? open : null;
  OPEN.set(def.colors, out);
  return out;
}

export const canGrowWater = (def: AssetDef | undefined): boolean => !!def && /^pond/.test(def.slug) && !!openOf(def);

// The size as kept: whole pixels within the limits, and nothing for "as drawn"
export function cleanPondWater(p: PondWater | null | undefined): PondWater | undefined {
  const fit = (v: number | undefined, max: number) => Math.min(max, Math.max(0, Math.round(v || 0)));
  const w = fit(p?.w, POND_WATER_MAX.w);
  const h = fit(p?.h, POND_WATER_MAX.h);
  return w || h ? { ...(w ? { w } : {}), ...(h ? { h } : {}) } : undefined;
}

// How often each line is drawn
function counts(open: number[], add: number, n: number): number[] {
  const c = Array<number>(n).fill(1);
  if (open.length) for (let i = 0; i < add; i++) c[open[i % open.length]]++;
  return c;
}

export interface PondArt {
  sprite: string[];
  colors: string[];
  bg: string[];
  mask?: string[];
}
export function growPond(def: AssetDef, size: PondWater, mask?: string[]): PondArt {
  const open = openOf(def)!;
  const H = def.sprite.length;
  const W = Math.ceil(Math.max(...def.sprite.map((l) => l.length)) / POND_PX);
  const cx = counts(open.cols, size.w ?? 0, W);
  const cy = counts(open.rows, size.h ?? 0, H);
  // (a ripple's glyph is not repeated: the copies stay blank)
  const grow = (rows: string[], copy: boolean) =>
    rows.flatMap((l, y) => {
      const line = cx.map((n, x) => {
        const px = l.slice(x * POND_PX, (x + 1) * POND_PX).padEnd(POND_PX, ' ');
        return px + (copy ? px : ' '.repeat(POND_PX)).repeat(n - 1);
      }).join('');
      return [line, ...Array<string>(cy[y] - 1).fill(copy ? line : ' '.repeat(line.length))];
    });
  return { sprite: grow(def.sprite, false), colors: grow(def.colors!, true), bg: grow(def.bg!, true), ...(mask ? { mask: grow(mask, true) } : {}) };
}

// How far the islet moves within its picture, in characters and lines at scale 1
export function isleShift(def: AssetDef, size: PondWater | undefined): { ch: number; ln: number } {
  const open = openOf(def);
  if (!open || !size) return { ch: 0, ln: 0 };
  const before = (list: number[], add: number, at: number) =>
    list.length ? Array.from({ length: add }, (_, i) => list[i % list.length]).filter((v) => v < at).length : 0;
  return { ch: before(open.cols, size.w ?? 0, open.isle.x) * POND_PX, ln: before(open.rows, size.h ?? 0, open.isle.y) };
}

// Its water, compared with the drawing: 0.09 = 9 % more
export function waterGain(def: AssetDef, size: PondWater | undefined): number {
  if (!size || !openOf(def)) return 0;
  const count = (rows: string[]) => rows.reduce((n, l) => n + [...l].filter((k) => def.sway!.includes(k)).length, 0);
  return count(growPond(def, size).colors) / count(def.colors!) - 1;
}
