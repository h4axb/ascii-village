// ---------------------------------------------------------------------------
// TERRAIN TRANSITIONS — how the ground's materials run into each other, painted
// with the world editor's Brushes tab (src/editor/BrushTab.tsx):
//
//   height   the light green of the high ground → the middle green below it
//   edge     grass → sand: a clear, toothed line
//
// Both have one calm default for the whole map (artDirection.ts TERRAIN_LOOK
// height / edge). A stroke only changes the PARAMETERS of the transition where
// it is painted; terrain.ts draws the transition itself from the levels and the
// materials, so it follows later changes of the ground. The strokes (points and
// parameters, not pixels) are stored in world.json `strokes`: undo, save and
// reload are the world document's own, and the same strokes always give the
// same ground.
// ---------------------------------------------------------------------------
import { GROUND_W, GROUND_H, WORLD_DOC, type WorldDoc } from './world';
import { WORLD_ASPECT } from './font';
import { TERRAIN_LOOK } from './artDirection';
import { START_EDITOR } from './mapSource';

// the parameters, by tool, in the order they are stored
export const STROKE_PARAMS = {
  height: ['width', 'contrast', 'grain'],
  edge: ['teeth', 'sway', 'rim'],
} as const;
export type StrokeTool = keyof typeof STROKE_PARAMS;
export interface TerrainStroke {
  tool: StrokeTool;
  size: number; // radius, tiles
  soft: number; // 0 … 1: how much of the brush fades to what is around it
  p: number[] | null; // the values of STROKE_PARAMS; null erases (back to the default)
  pts: [number, number][]; // ground cells
}

const N = GROUND_W * GROUND_H;
const DEFAULTS: Record<StrokeTool, number[]> = {
  height: STROKE_PARAMS.height.map((k) => TERRAIN_LOOK.height[k]),
  edge: STROKE_PARAMS.edge.map((k) => TERRAIN_LOOK.edge[k]),
};
type Layers = Record<StrokeTool, Float32Array[]>;
const fresh = (): Layers => ({
  height: DEFAULTS.height.map((v) => new Float32Array(N).fill(v)),
  edge: DEFAULTS.edge.map((v) => new Float32Array(N).fill(v)),
});
let layers: Layers | null = null; // null: nothing painted, the defaults everywhere
let applied: TerrainStroke[] = [];

// parameter k (its place in STROKE_PARAMS) at a ground cell index
export const strokeParam = (tool: StrokeTool, k: number, i: number): number => (layers ? layers[tool][k][i] : DEFAULTS[tool][k]);

const LN_PX = 14;
const CH_PX = LN_PX / WORLD_ASPECT;
const TILE_PX = 30; // as in ground.ts: one brush-size unit, about one map tile
export const strokeRadius = (size: number) => ({ rx: (size * TILE_PX) / CH_PX, ry: (size * TILE_PX) / LN_PX });

type Rect = [number, number, number, number];
const grow = (a: Rect | null, b: Rect): Rect => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b);
function dab(L: Layers, s: TerrainStroke, cx: number, cy: number): Rect {
  const { rx, ry } = strokeRadius(s.size);
  const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(GROUND_W - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry)), y1 = Math.min(GROUND_H - 1, Math.ceil(cy + ry));
  const to = s.p ?? DEFAULTS[s.tool];
  const core = 1 - s.soft;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (d > 1) continue;
      const t = d <= core ? 1 : 1 - (d - core) / Math.max(0.001, 1 - core);
      const f = t * t * (3 - 2 * t);
      const i = y * GROUND_W + x;
      for (let k = 0; k < to.length; k++) L[s.tool][k][i] += (to[k] - L[s.tool][k][i]) * f;
    }
  return [x0, y0, x1, y1];
}
// a stroke from its point `from` on: dabs a third of the brush apart
export function alongStroke(pts: [number, number][], from: number, size: number, fn: (x: number, y: number) => void) {
  for (let i = from; i < pts.length; i++) {
    const [x, y] = pts[i];
    const [ax, ay] = i ? pts[i - 1] : pts[i];
    const n = i ? Math.max(1, Math.ceil(Math.hypot((x - ax) * CH_PX, (y - ay) * LN_PX) / Math.max(4, (size * TILE_PX) / 3))) : 1;
    for (let k = 1; k <= n; k++) fn(ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n);
  }
}
function run(L: Layers, s: TerrainStroke, from: number): Rect | null {
  let r: Rect | null = null;
  alongStroke(s.pts, from, s.size, (x, y) => (r = grow(r, dab(L, s, x, y))));
  return r;
}

const listeners = new Set<(x0: number, y0: number, x1: number, y1: number) => void>();
export function onStrokeEdit(fn: (x0: number, y0: number, x1: number, y1: number) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const same = (a: TerrainStroke, b: TerrainStroke) => a === b || JSON.stringify(a) === JSON.stringify(b);
// The strokes of the world as it is now (the editor calls this on every change).
// A stroke being drawn only adds its new part; anything else (undo, discard) is
// rebuilt, and just the part that differs is redrawn.
export function setTerrainStrokes(next: TerrainStroke[]): void {
  if (next === applied) return;
  const old = applied;
  let n = 0;
  while (n < old.length && n < next.length && same(old[n], next[n])) n++;
  let rect: Rect | null = null;
  const last = old[n], now = next[n];
  // the last stroke only got longer
  const longer = last && now && n === old.length - 1 && last.tool === now.tool && last.pts.length < now.pts.length && same({ ...now, pts: now.pts.slice(0, last.pts.length) }, last);
  if (longer || n === old.length) {
    layers ??= fresh();
    for (let i = n; i < next.length; i++) {
      const r = run(layers, next[i], i === n && longer ? last.pts.length : 0);
      if (r) rect = grow(rect, r);
    }
  } else {
    layers = next.length ? fresh() : null;
    for (const s of next) run((layers ??= fresh()), s, 0);
    for (const s of [...old.slice(n), ...next.slice(n)])
      for (const [x, y] of s.pts) {
        const { rx, ry } = strokeRadius(s.size);
        rect = grow(rect, [Math.floor(x - rx), Math.floor(y - ry), Math.ceil(x + rx), Math.ceil(y + ry)]);
      }
  }
  applied = next;
  if (rect) for (const fn of [...listeners]) fn(Math.max(0, rect[0]), Math.max(0, rect[1]), Math.min(GROUND_W - 1, rect[2]), Math.min(GROUND_H - 1, rect[3]));
}
export const strokesOf = (doc: WorldDoc): TerrainStroke[] => doc.strokes ?? NONE;
const NONE: TerrainStroke[] = [];
if (!START_EDITOR) setTerrainStrokes(strokesOf(WORLD_DOC));
