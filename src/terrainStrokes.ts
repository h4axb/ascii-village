// ---------------------------------------------------------------------------
// TERRAIN TRANSITIONS — how the ground's materials run into each other, painted
// with the world editor's Brushes tab (src/editor/BrushTab.tsx):
//
//   height   the light green of the high ground → the middle green below it
//   edge     grass → sand: a clear, toothed line
//   path     an earth path: its centre line with a width at every point
//            (pathBrush.ts works out the edges and zones from it; /1c only)
//
// The first two have one calm default for the whole map (artDirection.ts TERRAIN_LOOK
// height / edge). A stroke only changes the PARAMETERS of the transition where
// it is painted; terrain.ts draws the transition itself from the levels and the
// materials, so it follows later changes of the ground. The strokes (points and
// parameters, not pixels) are stored in world.json `strokes`: undo, save and
// reload are the world document's own, and the same strokes always give the
// same ground.
// ---------------------------------------------------------------------------
import { GROUND_W, GROUND_H, TILE_CH, TILE_LN, WORLD_DOC, type WorldDoc } from './world';
import { WORLD_ASPECT } from './font';
import { PATH_LOOK, TERRAIN_LOOK } from './artDirection';
import { NEW_LAYOUT } from './layout';
import { PATH_NONE, PATH_RIM, drawPaths, pathReach, pathSpots, type PathEnd, type PathLine } from './pathBrush';
import { START_EDITOR } from './mapSource';

// the parameters, by tool, in the order they are stored
export const STROKE_PARAMS = {
  height: ['width', 'contrast', 'grain'],
  edge: ['teeth', 'sway', 'rim'],
  path: ['vary', 'bumps', 'tufts', 'soil'],
} as const;
export type StrokeTool = keyof typeof STROKE_PARAMS;
export interface TerrainStroke {
  tool: StrokeTool;
  size: number; // radius, tiles
  soft: number; // 0 … 1: how much of the brush fades to what is around it
  p: number[] | null; // the values of STROKE_PARAMS; null erases (back to the default)
  pts: [number, number][]; // ground cells
  // path only: its width at each point (1 = normal, `size` tiles to either side), and how it stops
  w?: number[];
  ends?: [PathEnd, PathEnd];
}

const N = GROUND_W * GROUND_H;
const DEFAULTS: Record<StrokeTool, number[]> = {
  height: STROKE_PARAMS.height.map((k) => TERRAIN_LOOK.height[k]),
  edge: STROKE_PARAMS.edge.map((k) => TERRAIN_LOOK.edge[k]),
  path: STROKE_PARAMS.path.map((k) => PATH_LOOK[k]),
};
type Layers = Record<StrokeTool, Float32Array[]>;
const fresh = (): Layers => ({
  height: DEFAULTS.height.map((v) => new Float32Array(N).fill(v)),
  edge: DEFAULTS.edge.map((v) => new Float32Array(N).fill(v)),
  path: [],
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
  // (a path is not a set of values under the brush: see pathSheet)
  if (s.tool === 'path') return pathRect(s, Math.max(0, from - 3));
  let r: Rect | null = null;
  alongStroke(s.pts, from, s.size, (x, y) => (r = grow(r, dab(L, s, x, y))));
  return r;
}

// ---- the paths -------------------------------------------------------------------
const BH = Math.round(GROUND_H * WORLD_ASPECT);
const LINES = new WeakMap<TerrainStroke, PathLine>();
// a stroke as the brush reads it, in square ground blocks
export function pathLine(s: TerrainStroke): PathLine {
  let l = LINES.get(s);
  if (!l) {
    const p = s.p ?? DEFAULTS.path;
    l = {
      r: strokeRadius(s.size).rx,
      pts: s.pts.map(([x, y]) => [x, y * WORLD_ASPECT]),
      w: s.pts.map((_, i) => s.w?.[i] ?? 1),
      ends: s.ends ?? ['round', 'round'],
      look: { vary: p[0], bumps: p[1], tufts: p[2], soil: p[3] },
    };
    LINES.set(s, l);
  }
  return l;
}
function pathRect(s: TerrainStroke, from = 0): Rect {
  const l = pathLine(s), R = pathReach(l) + 6;
  let r: Rect | null = null;
  for (const [x, y] of l.pts.slice(from)) r = grow(r, [Math.floor(x - R), Math.floor((y - R) / WORLD_ASPECT), Math.ceil(x + R), Math.ceil((y + R) / WORLD_ASPECT)]);
  // (its last stretch runs out differently once it is longer)
  if (l.ends[1] !== 'round') for (const q of pathSpots(l).slice(-24)) r = grow(r, [Math.floor(q.x - R), Math.floor((q.y - R) / WORLD_ASPECT), Math.ceil(q.x + R), Math.ceil((q.y + R) / WORLD_ASPECT)]);
  return r!;
}
let zones: Uint8Array | null = null; // PATH_* per ground block; null: to be worked out
let thins: Uint8Array | null = null;
const pathsNow = () => (NEW_LAYOUT ? applied.filter((s) => s.tool === 'path' && s.pts.length > 0) : []);
function drawZones(r: Rect | null) {
  const lines = pathsNow().map(pathLine);
  if (!zones || !thins || !r) (zones = new Uint8Array(GROUND_W * BH)), (thins = new Uint8Array(GROUND_W * BH)), (r = [0, 0, GROUND_W - 1, GROUND_H - 1]);
  if (!lines.length && r[2] - r[0] === GROUND_W - 1) return;
  const x0 = Math.max(0, r[0]), x1 = Math.min(GROUND_W - 1, r[2]);
  const y0 = Math.max(0, Math.floor(r[1] * WORLD_ASPECT)), y1 = Math.min(BH - 1, Math.ceil((r[3] + 1) * WORLD_ASPECT));
  if (x1 < x0 || y1 < y0) return;
  const w = x1 - x0 + 1, sh = drawPaths(lines, x0, y0, w, y1 - y0 + 1);
  for (let y = y0; y <= y1; y++) {
    const k = (y - y0) * w, o = y * GROUND_W + x0;
    zones.set(sh.zone.subarray(k, k + w), o);
    thins.set(sh.thin.subarray(k, k + w), o);
  }
}
// the path's zone (pathBrush.ts PATH_*) at a world ground cell, y fractional
export function pathZone(cx: number, cy: number): number {
  if (!NEW_LAYOUT) return PATH_NONE;
  if (!zones) drawZones(null);
  const x = Math.floor(cx), y = Math.floor(cy * WORLD_ASPECT + 1e-6);
  return x < 0 || y < 0 || x >= GROUND_W || y >= BH ? PATH_NONE : zones![y * GROUND_W + x];
}
// is map tile (tx, ty) trodden earth at its centre? (wild flora doesn't grow there)
export const trodden = (tx: number, ty: number) => pathZone((tx + 0.5) * TILE_CH, (ty + 0.5) * TILE_LN) > PATH_RIM;
// ... and how much of the ground shows through there, 0 … 1
export const pathThin = (cx: number, cy: number): number => (thins ? thins[Math.floor(cy * WORLD_ASPECT + 1e-6) * GROUND_W + Math.floor(cx)] / 255 : 0);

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
  const longer = last && now && n === old.length - 1 && last.tool === now.tool && last.pts.length < now.pts.length && same({ ...now, pts: now.pts.slice(0, last.pts.length), ...(now.w ? { w: now.w.slice(0, last.pts.length) } : {}) }, last);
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
      if (s.tool === 'path') s.pts.length && (rect = grow(rect, pathRect(s)));
      else for (const [x, y] of s.pts) {
        const { rx, ry } = strokeRadius(s.size);
        rect = grow(rect, [Math.floor(x - rx), Math.floor(y - ry), Math.ceil(x + rx), Math.ceil(y + ry)]);
      }
  }
  applied = next;
  if (rect && [...old.slice(n), ...next.slice(n)].some((s) => s.tool === 'path') && zones) drawZones(rect);
  if (rect) for (const fn of [...listeners]) fn(Math.max(0, rect[0]), Math.max(0, rect[1]), Math.min(GROUND_W - 1, rect[2]), Math.min(GROUND_H - 1, rect[3]));
}
export const strokesOf = (doc: WorldDoc): TerrainStroke[] => doc.strokes ?? NONE;
const NONE: TerrainStroke[] = [];
if (!START_EDITOR) setTerrainStrokes(strokesOf(WORLD_DOC));
