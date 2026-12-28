// ---------------------------------------------------------------------------
// The Brushes tab's tools (BrushTab.tsx): their parameters, and where the
// plant brushes set a plant. Planting is PROCEDURAL: the map carries one fixed,
// jittered grid of possible spots per tool and seed; a stroke only decides
// which part of it grows. So the same stroke with the same values gives the
// same plants, painting twice over a spot adds nothing, and speed or direction
// of the drag don't matter. Each plant is an ordinary object of the world
// (`paint-…` in world.json `added`): it can be selected, moved and deleted by
// hand afterwards.
// ---------------------------------------------------------------------------
import { MAP_W, MAP_H, TILE_CH, TILE_LN, bbox, type Ent, type WorldAdded } from '../world';
import type { AssetDef } from '../assets';
import { edgeDistance, hash2, terrainKindAt, vnoise, KIND_BUSH, KIND_GRASS, KIND_MEADOW, KIND_SAND } from '../terrain';
import { STROKE_PARAMS, alongStroke, strokeRadius, type TerrainStroke } from '../terrainStrokes';
import { WORLD_ASPECT } from '../font';
import { PATH_LOOK } from '../artDirection';
import { cutLine, fitWidth, type PathEnd } from '../pathBrush';
import { stairsAt, type ElevTool } from '../elevation';
import { piersOf } from '../pier';
import { NEW_LAYOUT } from '../layout';

export type BrushToolId = 'cliff' | 'path' | 'grass' | 'height' | 'edge' | 'bush';
export interface BrushParam {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  hint: string;
}
export interface BrushDef {
  id: BrushToolId;
  label: string;
  hint: string;
  params: BrushParam[];
  shapes?: { slug: string; label: string }[]; // what it may plant (switchable)
}
const SIZE: BrushParam = { key: 'size', label: 'brush size', min: 0.5, max: 12, step: 0.1, hint: 'radius, in map tiles' };
const DENSITY: BrushParam = { key: 'density', label: 'density', min: 0.05, max: 1, step: 0.01, hint: 'how close the plants stand' };
const CLUMP: BrushParam = { key: 'clump', label: 'groups', min: 0, max: 1, step: 0.01, hint: '0 spread evenly … 1 loose groups with gaps between them' };
const SCALE: BrushParam = { key: 'scale', label: 'plant size', min: 0.4, max: 2, step: 0.01, hint: '1 as drawn' };
const VARY: BrushParam = { key: 'vary', label: 'size variation', min: 0, max: 1, step: 0.01, hint: 'how much the plants differ in size' };
// (the cliff and the path brush draw the new layout's ground, /1c)
const NEW_BRUSHES: BrushDef[] = [
  {
    id: 'cliff',
    label: 'Cliff',
    hint: 'Paint the ground that is high. The worn outline, the rock wall, its light grass edge and its shadow follow by themselves.',
    params: [SIZE],
  },
  {
    id: 'path',
    label: 'Path',
    hint: 'Drag the middle of the path. Both edges, the trodden core, the darker earth and the grass growing in follow by themselves. At stairs and bridges it takes their width.',
    params: [
      { key: 'size', label: 'half width', min: 0.5, max: 4, step: 0.01, hint: 'of the normal path, in map tiles; Width: how far round the pointer it works' },
      { key: 'width', label: 'width here', min: 0.6, max: 2, step: 0.01, hint: '1 = the normal path' },
      { key: 'vary', label: 'width swing', min: 0, max: 0.3, step: 0.01, hint: 'how much each edge swings on its own, over 5 – 10 tiles' },
      { key: 'bumps', label: 'small bumps', min: 0, max: 2, step: 0.05, hint: 'ground pixels, over 2 – 4 tiles' },
      { key: 'tufts', label: 'grass tufts', min: 0, max: 1, step: 0.01, hint: 'how often grass grows 1 – 3 pixels into the path' },
      { key: 'soil', label: 'darker zone', min: 0, max: 4, step: 0.05, hint: 'width of the darker earth between core and grass, ground pixels' },
    ],
  },
];
// how wide a path is, by how much it is walked on
export const PATH_WIDTHS: { label: string; w: number; hint: string }[] = [
  { label: 'Normal', w: 1, hint: '100 %' },
  { label: 'House door', w: 1.3, hint: '130 %' },
  { label: 'Crossing', w: 1.4, hint: '140 % (where two paths meet the corners fill up anyway)' },
  { label: 'Stroll', w: 0.78, hint: '78 %: round the pond' },
];
export const PATH_ENDS: { id: 'auto' | PathEnd; label: string; hint: string }[] = [
  { id: 'auto', label: 'Auto', hint: 'by what lies there: paving stones at a bridge on grass, running out at a pier on sand, else rounded' },
  { id: 'round', label: 'Round', hint: 'worn, rounded end' },
  { id: 'stone', label: 'Stones', hint: 'breaks up into the paving stones of a bridge' },
  { id: 'sand', label: 'Sand', hint: 'runs out gradually' },
];
export const CLIFF_TOOLS: { tool: ElevTool; label: string; hint: string }[] = [
  { tool: 'l2', label: 'High ground', hint: 'raise it: the wall grows round it' },
  { tool: 'l1', label: 'Low ground', hint: 'take it down again' },
  { tool: 'slope', label: 'Run out', hint: 'paint over an edge: the wall gets lower towards it and ends softly; the player can walk up there' },
  { tool: 'stairs', label: 'Stairs', hint: 'paint across an edge that faces down' },
  { tool: 'clear-conn', label: 'Close edge', hint: 'take stairs and run-outs away: the wall closes' },
];
export const BRUSHES: BrushDef[] = [
  ...(NEW_LAYOUT ? NEW_BRUSHES : []),
  {
    id: 'grass',
    label: 'Tall grass',
    hint: 'The meadow grass (its three shapes) in loose groups. Never on paths, water or rock.',
    params: [SIZE, DENSITY, CLUMP, SCALE, VARY],
    shapes: ['a', 'b', 'c'].map((k) => ({ slug: `grass-new-meadow-${k}`, label: k.toUpperCase() })),
  },
  {
    id: 'height',
    label: 'Height blend',
    hint: 'How the light green of high ground runs into the middle green. Paint along the foot of a hill or round a meadow patch; on even ground there is nothing to blend.',
    params: [
      SIZE,
      { key: 'soft', label: 'softness', min: 0, max: 1, step: 0.01, hint: 'the brush’s own soft edge' },
      { key: 'width', label: 'blend width', min: 0.5, max: 12, step: 0.1, hint: 'tiles from the light to the middle green' },
      { key: 'contrast', label: 'contrast', min: 0, max: 1, step: 0.01, hint: 'how much lighter the high ground is; 0 = one green' },
      { key: 'grain', label: 'broken edge', min: 0, max: 1, step: 0.01, hint: '0 smooth contours … 1 loose, scattered steps' },
    ],
  },
  {
    id: 'edge',
    label: 'Grass → sand',
    hint: 'A clear line with grass standing along it. Paint along the border of grass and sand; plants grow only within the band.',
    params: [
      SIZE,
      { key: 'soft', label: 'softness', min: 0, max: 1, step: 0.01, hint: 'the brush’s own soft edge' },
      { key: 'teeth', label: 'teeth', min: 0, max: 4, step: 0.1, hint: 'length of the grass tips along the line' },
      { key: 'sway', label: 'bows', min: 0, max: 7, step: 0.1, hint: 'how far the line swings in and out' },
      { key: 'rim', label: 'dark rim', min: 0, max: 1, step: 0.01, hint: 'the thin darker edge of the grass' },
      { key: 'density', label: 'grass density', min: 0, max: 1, step: 0.01, hint: '0 = only the line, no plants' },
      { key: 'band', label: 'band width', min: 0.2, max: 4, step: 0.1, hint: 'how far from the line grass may stand, tiles' },
      SCALE,
      VARY,
    ],
  },
  {
    id: 'bush',
    label: 'Bushes',
    hint: 'The game’s bush in loose groups; size variation and density make them differ.',
    params: [SIZE, DENSITY, CLUMP, SCALE, VARY],
    shapes: [{ slug: 'bush-simple', label: 'Bush' }],
  },
];
export const brushDef = (id: BrushToolId) => BRUSHES.find((b) => b.id === id)!;

export interface BrushState {
  tool: BrushToolId;
  erase: boolean;
  seed: number;
  values: Record<BrushToolId, Record<string, number>>;
  off: string[]; // shapes switched off
  pathMode: 'draw' | 'width'; // draw a path, or change the width of one
  ends: ['auto' | PathEnd, 'auto' | PathEnd];
}
export const brushState: BrushState = {
  tool: NEW_LAYOUT ? 'cliff' : 'grass',
  erase: false,
  seed: 1,
  values: {
    cliff: { size: 3 },
    path: { size: 1.18, width: 1, ...PATH_LOOK },
    grass: { size: 2.5, density: 0.45, clump: 0.6, scale: 1, vary: 0.4 },
    height: { size: 3, soft: 0.5, width: 7, contrast: 0.2, grain: 0.5 },
    edge: { size: 2, soft: 0.3, teeth: 1.5, sway: 2.2, rim: 0.6, density: 0.5, band: 0.8, scale: 1, vary: 0.4 },
    bush: { size: 3, density: 0.35, clump: 0.4, scale: 1, vary: 0.35 },
  },
  off: [],
  pathMode: 'draw',
  ends: ['auto', 'auto'],
};
// (a path's pointer shows its width; erasing and widening reach a little further)
const pathRadius = (b: BrushState) => (b.erase || b.pathMode === 'width' ? Math.max(1.6, b.values.path.size * 1.3) : b.values.path.size * b.values.path.width);
export const brushRadius = () => strokeRadius(brushState.tool === 'path' ? pathRadius(brushState) : brushState.values[brushState.tool].size);

// the terrain stroke a tool paints (null: it only plants)
export function terrainStroke(b: BrushState): TerrainStroke | null {
  if (b.tool === 'path') return b.erase || b.pathMode === 'width' ? null : { tool: 'path', size: b.values.path.size, soft: 0, p: STROKE_PARAMS.path.map((k) => b.values.path[k]), pts: [], ends: [b.ends[0], b.ends[1]].map((e) => (e === 'auto' ? 'round' : e)) as [PathEnd, PathEnd] };
  if (b.tool !== 'height' && b.tool !== 'edge') return null;
  const v = b.values[b.tool];
  return { tool: b.tool, size: v.size, soft: v.soft, p: b.erase ? null : STROKE_PARAMS[b.tool].map((k) => v[k]), pts: [] };
}

// ---- the path brush ---------------------------------------------------------------
const inBlocks = (p: [number, number][]): [number, number][] => p.map(([x, y]) => [x, y * WORLD_ASPECT]);
// a finished path fits what it leads to: the width of stairs, a bridge or a pier, and how it stops there
export function finishPath(s: TerrainStroke, b: BrushState, ents: Ent[]): TerrainStroke {
  if (s.pts.length < 2) return s;
  const pts = inBlocks(s.pts), r = strokeRadius(s.size).rx;
  let w = s.w ?? pts.map(() => 1);
  const ends = [...(s.ends ?? ['round', 'round'])] as [PathEnd, PathEnd];
  for (const e of [0, 1] as const) {
    const [x, y] = pts[e ? pts.length - 1 : 0], [ax, ay] = pts[e ? pts.length - 2 : 1];
    const down = Math.abs(y - ay) > Math.abs(x - ax); // does it arrive from above or below?
    const near = (x0: number, y0: number, x1: number, y1: number) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, y0 - y, y - y1)) < 7;
    const pier = piersOf(ents).find(({ deck: d }) => near(d.x0, d.y0 * WORLD_ASPECT, d.x1, d.y1 * WORLD_ASPECT));
    const stairs = stairsAt().find((q) => near(q.x0, q.y * WORLD_ASPECT - 2, q.x1, q.y * WORLD_ASPECT + 8));
    const wide = pier ? (down ? pier.deck.x1 - pier.deck.x0 : (pier.deck.y1 - pier.deck.y0) * WORLD_ASPECT) : stairs ? stairs.x1 - stairs.x0 : 0;
    if (wide) w = fitWidth(pts, w, e === 1, Math.max(0.7, Math.min(1.6, wide / (2 * r))));
    if (b.ends[e] === 'auto') ends[e] = !pier ? 'round' : terrainKindAt(ax, ay / WORLD_ASPECT) === KIND_SAND || !down ? 'sand' : 'stone';
  }
  return { ...s, w, ends };
}
// the paths after the eraser or the width tool has passed along `pts`; null: nothing changed
export function changePaths(b: BrushState, strokes: TerrainStroke[], pts: [number, number][], from: number): TerrainStroke[] | null {
  const { rx, ry } = strokeRadius(pathRadius(b));
  const way: [number, number][] = [];
  alongStroke(pts, from, pathRadius(b), (x, y) => way.push([x, y]));
  // how near the pointer came, 0 … 1 (0: out of reach)
  const hit = (x: number, y: number) => way.reduce((m, [a, c]) => Math.max(m, 1 - Math.hypot((x - a) / rx, (y - c) / ry)), 0);
  let any = false;
  const out: TerrainStroke[] = [];
  for (const s of strokes) {
    if (s.tool !== 'path' || !s.pts.some(([x, y], i) => hit(x, y) > 0 || (i > 0 && hit((x + s.pts[i - 1][0]) / 2, (y + s.pts[i - 1][1]) / 2) > 0))) {
      out.push(s);
      continue;
    }
    // points close enough together to work on
    const p: [number, number][] = [], w: number[] = [];
    s.pts.forEach(([x, y], i) => {
      const v = s.w?.[i] ?? 1;
      if (i) {
        const [ax, ay] = s.pts[i - 1], av = s.w?.[i - 1] ?? 1, n = Math.ceil(Math.hypot(x - ax, (y - ay) * WORLD_ASPECT) / 6);
        for (let k = 1; k < n; k++) p.push([ax + ((x - ax) * k) / n, ay + ((y - ay) * k) / n]), w.push(av + ((v - av) * k) / n);
      }
      p.push([x, y]);
      w.push(v);
    });
    const line = { ...s, pts: p, w, ends: s.ends ?? (['round', 'round'] as [PathEnd, PathEnd]) };
    if (b.erase) {
      const cut = cutLine(line, (x, y) => hit(x, y) > 0);
      if (cut) (any = true), out.push(...cut);
      else out.push(s);
      continue;
    }
    any = true;
    out.push({ ...line, w: w.map((v, i) => Math.round((v + (b.values.path.width - v) * Math.min(1, hit(...p[i]) * 0.8)) * 100) / 100) });
  }
  return any ? out : null;
}

// what a tool's eraser takes away
export const erases = (tool: BrushToolId, a: WorldAdded): boolean =>
  tool === 'grass' ? /^grass-/.test(a.asset) : tool === 'bush' ? /^bush-/.test(a.asset) : tool === 'edge' ? a.id.startsWith('paint-edge-') || a.id.startsWith('edge-') : false;

const isPlant = (e: { asset?: string }) => /^(grass|bush|flower)/.test(e.asset ?? '');
// an object's foot: the middle of its lower edge, tiles
function footOf(a: { x: number; y: number; asset: string; scale?: number }, assets: Map<string, AssetDef>): { x: number; y: number; w: number } | null {
  const def = assets.get(a.asset);
  if (!def) return null;
  const k = a.scale ?? def.scale ?? 1;
  const w = (Math.max(...def.sprite.map((l) => l.length)) * k) / TILE_CH;
  return { x: a.x + w / 2, y: a.y + (def.sprite.length * k) / TILE_LN, w };
}
const CH_PER_LN = 5 / 3; // ground blocks per line: distances are measured as they look
const apart = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ((ay - by) * TILE_LN * CH_PER_LN) / TILE_CH);

// The plants a stretch of a stroke sets, given what already stands there
export function plantAlong(b: BrushState, pts: [number, number][], from: number, have: WorldAdded[], ents: Ent[], assets: Map<string, AssetDef>): WorldAdded[] {
  if (b.tool === 'height' || b.tool === 'path' || b.tool === 'cliff' || b.erase) return [];
  const v = b.values[b.tool];
  if (b.tool === 'edge' && v.density <= 0) return [];
  const { rx, ry } = strokeRadius(v.size);
  const bush = b.tool === 'bush';
  const seed = b.seed * 101 + (b.tool === 'grass' ? 7 : bush ? 13 : 29);
  // the grid: finer the denser (tiles between two possible spots)
  const gap = bush ? 5.2 - 3.6 * v.density : b.tool === 'edge' ? 2.1 - 1.5 * v.density : 2.6 - 1.9 * v.density;
  const gx = gap, gy = gap * 0.8;
  const spots = new Map<string, [number, number]>();
  alongStroke(pts, from, v.size, (cx, cy) => {
    const x0 = (cx - rx) / TILE_CH, x1 = (cx + rx) / TILE_CH, y0 = (cy - ry) / TILE_LN, y1 = (cy + ry) / TILE_LN;
    for (let j = Math.floor(y0 / gy) - 1; j <= Math.ceil(y1 / gy); j++)
      for (let i = Math.floor(x0 / gx) - 1; i <= Math.ceil(x1 / gx); i++) {
        const x = (i + 0.05 + 0.9 * hash2(i * 1.31 + seed, j * 2.17)) * gx, y = (j + 0.05 + 0.9 * hash2(i * 2.71, j * 1.37 + seed)) * gy;
        if (Math.hypot((x * TILE_CH - cx) / rx, (y * TILE_LN - cy) / ry) <= 1) spots.set(`${i}_${j}`, [x, y]);
      }
  });
  if (!spots.size) return [];
  const shapes = (brushDef(b.tool).shapes ?? brushDef('grass').shapes)!.map((s) => s.slug).filter((s) => !b.off.includes(s) && assets.has(s));
  // what stands near: plants keep their distance, nothing grows inside a building or on a pier
  const solid = ents.filter((e) => !isPlant(e) && e.kind !== 'cat' && e.kind !== 'cliff').map((e) => bbox(e));
  const feet = have.filter((a) => isPlant(a)).map((a) => ({ ...footOf(a, assets)!, bush: a.asset.startsWith('bush') })).filter((f) => Number.isFinite(f.x));
  const ids = new Set(have.map((a) => a.id));
  const out: WorldAdded[] = [];
  for (const [key, [x, y]] of [...spots].sort((p, q) => (p[0] < q[0] ? -1 : 1))) {
    const [i, j] = key.split('_').map(Number);
    const r = (n: number) => hash2(i * 3.17 + n * 11.3 + seed, j * 5.23 + n * 7.7);
    if (x < 1 || y < 1 || x > MAP_W - 1 || y > MAP_H - 1) continue;
    const kind = terrainKindAt(x * TILE_CH, y * TILE_LN);
    const green = kind === KIND_GRASS || kind === KIND_MEADOW || kind === KIND_BUSH;
    if (b.tool === 'edge') {
      const s = edgeDistance(x * TILE_CH, y * TILE_LN);
      if (s === null || !(green || kind === KIND_SAND)) continue;
      // on the line most, thinning out to the band's end; a little further into the grass than onto the sand
      const d = Math.abs(s + 0.8) / (v.band * TILE_CH);
      if (d > 1 || r(1) > 1 - d * 0.65) continue;
    } else {
      if (!green) continue;
      const group = vnoise(x * 0.33, y * 0.33, seed % 997);
      if (r(1) > 1 - v.clump + v.clump * (group > 0.52 ? 1 : group > 0.44 ? 0.4 : 0.04)) continue;
    }
    if (!shapes.length) continue;
    const slug = shapes[Math.floor(r(3) * shapes.length) % shapes.length];
    const def = assets.get(slug);
    if (!def) continue;
    const k = Math.round(def.scale * v.scale * Math.exp((r(4) - 0.5) * 1.3 * v.vary) * 1000) / 1000;
    const w = (Math.max(...def.sprite.map((l) => l.length)) * k) / TILE_CH, h = (def.sprite.length * k) / TILE_LN;
    if (solid.some((q) => x > q.x0 - 0.3 && x < q.x1 + 1.3 && y > q.y0 - 0.2 && y < q.y1 + 1.4)) continue;
    // both ends of a bush's foot on the ground too, not over a path or the water
    if (bush && [-0.35, 0.35].some((o) => ![KIND_GRASS, KIND_MEADOW, KIND_BUSH].includes(terrainKindAt((x + o * w) * TILE_CH, y * TILE_LN)))) continue;
    if (feet.some((f) => apart(x, y, f.x, f.y) < (bush && f.bush ? (w + f.w) * 0.36 : bush || f.bush ? Math.max(w, f.w) * 0.45 : Math.min(gap * 0.6, 0.7)))) continue;
    const id = `paint-${b.tool}-${b.seed}-${Math.round(gap * 100)}-${key}`;
    if (ids.has(id)) continue;
    ids.add(id);
    feet.push({ x, y, w, bush });
    out.push({ id, asset: slug, x: Math.round((x - w / 2) * 100) / 100, y: Math.round((y - h) * 100) / 100, scale: k });
  }
  return out;
}

// what stays when the eraser has passed along `pts`
export function eraseAlong(b: BrushState, pts: [number, number][], from: number, have: WorldAdded[], assets: Map<string, AssetDef>): WorldAdded[] {
  const { rx, ry } = strokeRadius(b.values[b.tool].size);
  const gone = new Set<string>();
  const list = have.filter((a) => erases(b.tool, a)).map((a) => ({ id: a.id, f: footOf(a, assets) }));
  alongStroke(pts, from, b.values[b.tool].size, (cx, cy) => {
    for (const { id, f } of list) if (f && Math.hypot((f.x * TILE_CH - cx) / rx, (f.y * TILE_LN - cy) / ry) <= 1) gone.add(id);
  });
  return gone.size ? have.filter((a) => !gone.has(a.id)) : have;
}
