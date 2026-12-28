// Shoots that dangle over an asset's side (its `dangle` field, src/assets.ts):
// they hang from their first row and swing a little, each in its own time. Only
// whole pixels move, more the further down, so they stay on the art's grid.
import { assetOf } from './assets';
import { TILE_CH, TILE_LN, type Ent } from './world';

const REACH = 1.6; // pixels the tip swings to each side
const STEPS = 4; // frames from rest to there
const PAD = 2; // empty pixels at both sides, room to swing

export interface Shoot {
  ent: Ent; // where it is drawn (as a small sprite of its own)
  frames: string[][]; // from the left to the right
  pace: number; // seconds to and fro
  phase: number;
}
const CACHE = new WeakMap<Ent, Shoot[]>();
export function shootsOf(e: Ent): Shoot[] {
  let out = CACHE.get(e);
  if (out) return out;
  const k = e.scale ?? 1;
  out = (assetOf(e.asset)?.dangle ?? []).map(({ at, px: [cx, cy], rows }, n) => {
    const last = Math.max(1, rows.length - 1);
    const frames = Array.from({ length: STEPS * 2 + 1 }, (_, f) => {
      const bend = ((f - STEPS) / STEPS) * REACH;
      return rows.flatMap((row, j) => {
        const by = Math.round(bend * (j / last) ** 1.3);
        const line = '.'.repeat((PAD + by) * cx) + [...row].map((c) => c.repeat(cx)).join('') + '.'.repeat((PAD - by) * cx);
        return Array.from({ length: cy }, () => line);
      });
    });
    const blank = frames[0].map((l) => ' '.repeat(l.length));
    const x = e.x + ((at[0] - PAD) * cx * k) / TILE_CH, y = e.y + (at[1] * cy * k) / TILE_LN;
    return { ent: { ...e, x, y, sprite: blank }, frames, pace: 4.2 + n * 0.7, phase: n * 1.9 };
  });
  CACHE.set(e, out);
  return out;
}
// Which frame at a time (seconds); a slow gust makes it swing more, then less
export function swingFrame(s: Shoot, t: number): number {
  const gust = 0.65 + 0.35 * Math.sin(t * 0.37 + s.phase);
  return STEPS + Math.round(Math.sin((t / s.pace) * Math.PI * 2 + s.phase) * gust * STEPS);
}
export const REST = STEPS;
