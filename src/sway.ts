// Plants that stand in the river and sway (an asset's `swings`, src/assets.ts):
// whole art pixels move, more the higher up, so they stay on the ground's grid.
// What is seen of them through the water sways the other way, a little.
import { assetOf } from './assets';
import { CH_EM } from './font';
import { TILE_CH, TILE_LN, type Ent } from './world';

const REACH = 1.1; // pixels the top moves to each side, or the whole of what floats
const UNDER = 0.6; // and the lowest pixels under water
const STEPS = 4; // frames from rest to there
export const REST = STEPS;

const CACHE = new WeakMap<string[], string[][]>();
// A layer of the picture (its fills or its glyphs) from its leftmost to its
// rightmost position; `empty`: the layer's sign for nothing
export function swayFrames(asset: string | undefined, layer: string[], empty: string): string[][] {
  let out = CACHE.get(layer);
  if (out) return out;
  const { px: [cx, cy], foot, floats } = assetOf(asset)!.swings!;
  const under = Math.max(1, layer.length / cy - 1 - foot);
  out = Array.from({ length: STEPS * 2 + 1 }, (_, f) => {
    const bend = (f - STEPS) / STEPS;
    return layer.map((line, r) => {
      const up = foot - Math.floor(r / cy);
      const by = Math.round(bend * (floats ? REACH : up > 0 ? REACH * (up / foot) ** 1.3 : -UNDER * (-up / under) ** 1.3));
      if (!by) return line;
      // (a pixel need not be a whole number of characters wide: each one is looked up)
      return Array.from(line, (_c, c) => {
        const p = Math.floor((c + 0.5) / cx) - by, first = Math.ceil(p * cx - 0.5), k = c - Math.ceil((p + by) * cx - 0.5);
        return p < 0 ? empty : line[Math.min(first + k, Math.ceil((p + 1) * cx - 0.5) - 1)] ?? empty;
      }).join('');
    });
  });
  CACHE.set(layer, out);
  return out;
}
// Which of them at a time (seconds), each plant at its own pace; a slow gust
// makes it sway more, then less
export function swayFrame(e: Ent, t: number): number {
  const own = (e.x * 1.7 + e.y * 2.3) % 6.28, gust = 0.65 + 0.35 * Math.sin(t * 0.37 + own);
  return STEPS + Math.round(Math.sin((t / (4.4 + (own % 1.4))) * Math.PI * 2 + own) * gust * STEPS);
}

export interface Stem {
  id: string;
  x: number; // ch
  y: number; // lines
  rx: number; // how far the water breaks round it, ch
  ry: number;
}
// Where they meet the water, for the rings round them (waterRipples.ts)
export function stemsOf(ents: readonly Ent[]): Stem[] {
  return ents.flatMap((e) => {
    const def = assetOf(e.asset), k = e.scale ?? 1;
    return def?.swings ? (def.dips ?? []).map(([c, r, rx = 5, ry = 0], i) => ({
      id: `stem:${e.id}:${i}`, x: e.x * TILE_CH + c * k, y: e.y * TILE_LN + r * k,
      rx: rx * k, ry: ry ? (ry * k) / CH_EM : (rx * k) / 3,
    })) : [];
  });
}
