// ---------------------------------------------------------------------------
// ELEVATION — the main island's terraces: beach, L1, L2 and L3, and where
// stairs or a slope join two of them. Painted with the world editor's
// Elevation tab.
//
//   src/data/elevation.json
//     cells    one byte per ground cell (run-length encoded, base64, like
//              ground.json's land): level (0 none · 1 beach · 2 L1 · 3 L2 ·
//              4 L3) + mark << 3 (1 stairs · 2 slope · 3 a painted cliff)
//
// The cells are stored where the main island was made; world.ts
// mainIslandShift() moves them along with the island.
//
// Only the levels are stored. Everything drawn is derived from them: below
// every drop toward the south a rock face as many rows high as the levels
// are apart (lit top, strata, shaded foot, a shadow on the ground below);
// where the upper level lies to the south, a ledge line; at the sides a dark
// edge. Where a connection crosses an edge no face is drawn: stairs or a
// slope instead. A cliff can also be painted by hand anywhere on land (mark 3):
// each column's run of it is one face. Levels and cliffs go on any island's
// land. terrain.ts draws all of it and ignores the baked cliff cells ('c')
// wherever a level is set; without levels nothing changes.
// On the new layout (/1c) the cliff brush draws the terraces instead
// (cliffBrush.ts): the outline is worn like a coast, the wall has one height all
// round and runs out where a slope is painted. What it draws is what counts for
// walking, too: `eff` holds the levels with that outline.
// Walking: face cells block, and a step between two levels is only allowed
// through stairs or a slope (App.tsx).
// ---------------------------------------------------------------------------
import { NEW_LAYOUT, elevationData } from './layout';
import { cliffReach, drawCliff, type CliffInput, type CliffStairs } from './cliffBrush';
import { CLIFF_LOOK } from './artDirection';
import { GROUND_W, GROUND_H, TILE_CH, TILE_LN, mainIslandShift, islandClass, isWater } from './world';
import { WORLD_ASPECT } from './font';
import { START_EDITOR } from './mapSource';
import { NEW_DESIGN } from './design';

export const LEV_NONE = 0;
export const LEV_BEACH = 1;
export const LEV_L1 = 2;
export const LEV_L2 = 3;
export const LEV_L3 = 4;
export const CONN_NONE = 0;
export const CONN_STAIRS = 1;
export const CONN_SLOPE = 2;
export const CONN_CLIFF = 3; // a rock wall painted by hand, wherever it is
// stairs and slopes let the player change level; a painted cliff is a wall
const pass = (c: number) => c === CONN_STAIRS || c === CONN_SLOPE;
// rows of rock face per level (the beach is the bottom; L1 is a low step above it)
const HEIGHT = [-1, 0, 1.5, 6.5, 11.5];
export const LEVEL_NAMES = ['—', 'Beach', 'L1', 'L2', 'L3'];

export interface ElevationDoc {
  version: 1;
  w: number;
  h: number;
  cells: string;
}

const W = GROUND_W;
const N = GROUND_W * GROUND_H;
const lev = new Uint8Array(N);
const conn = new Uint8Array(N);
// derived (see derive())
const eff = NEW_LAYOUT ? new Uint8Array(N) : lev; // the levels as drawn
const face = new Int8Array(N).fill(-1); // row of the rock face below a drop, -1 none
const faceN = new Uint8Array(N); // the face's height in rows
let any = false;
// the start map has no terraces; the old design (/alt) keeps the island as it was
const ENABLED = !START_EDITOR && NEW_DESIGN;
let shown = ENABLED;

// ---- (de)serialising: runs of [count u16 LE, value u8, 0] ---------------------
function encode(): string {
  const out: number[] = [];
  let i = 0;
  const val = (k: number) => lev[k] | (conn[k] << 3);
  while (i < N) {
    const v = val(i);
    let n = 1;
    while (i + n < N && n < 65535 && val(i + n) === v) n++;
    out.push(n & 255, n >> 8, v, 0);
    i += n;
  }
  let s = '';
  for (let k = 0; k < out.length; k += 8192) s += String.fromCharCode(...out.slice(k, k + 8192));
  return btoa(s);
}
function decode(b64: string) {
  lev.fill(0);
  conn.fill(0);
  if (!b64) return;
  const s = atob(b64);
  let i = 0;
  for (let k = 0; k + 3 < s.length && i < N; k += 4) {
    const n = s.charCodeAt(k) | (s.charCodeAt(k + 1) << 8);
    const v = s.charCodeAt(k + 2);
    lev.fill(v & 7, i, Math.min(N, i + n));
    conn.fill(v >> 3, i, Math.min(N, i + n));
    i += n;
  }
}

// Is the stored cell (x, y) land on any island (not the sea, not a stone in it)?
function isLand(x: number, y: number): boolean {
  const s = mainIslandShift();
  const wx = x + s.x;
  const wy = y + s.y;
  const k = islandClass(wx, wy);
  if (k !== null) return k !== '.' && k !== 'r';
  return !isWater(Math.floor(wx / TILE_CH), Math.floor(wy / TILE_LN));
}

// ---- the derived faces -------------------------------------------------------
// For each column, below every drop (the higher level to the north): rows of
// rock as many as the levels are apart, drawn down onto the lower ground. Into
// the sea a coastal face, half the height (none below the beach). Not where a
// connection crosses.
function derive(rect?: [number, number, number, number]): [number, number, number, number] | null {
  if (NEW_LAYOUT) return deriveCliffs(rect);
  face.fill(-1);
  faceN.fill(0);
  any = false;
  for (let i = 0; i < N; i++)
    if (lev[i] || conn[i]) {
      any = true;
      break;
    }
  if (!any) return null;
  for (let x = 0; x < W; x++)
    for (let y = 1; y < GROUND_H; y++) {
      const i = y * W + x;
      const u = i - W;
      if (!lev[u]) continue;
      const hu = HEIGHT[lev[u]];
      // below: its level; land without one (an island nobody painted) counts as
      // L1, the ground everywhere; the sea gets a coastal face
      const sea = !lev[i] && !isLand(x, y);
      const hl = lev[i] ? HEIGHT[lev[i]] : sea ? -2 : HEIGHT[LEV_L1];
      if (hu <= hl) continue;
      if (sea && lev[u] === LEV_BEACH) continue; // the beach runs into the sea
      if (pass(conn[u]) || (lev[i] && pass(conn[i]))) continue;
      const rows = sea ? Math.max(2, Math.round(hu / 2)) : Math.round(hu - hl);
      for (let k = 0; k < rows; k++) {
        const yy = y + k;
        if (yy >= GROUND_H) break;
        const j = yy * W + x;
        if (face[j] >= 0) break;
        if (lev[j] && HEIGHT[lev[j]] > hl + 0.01) break;
        face[j] = k;
        faceN[j] = rows;
      }
    }
  // painted cliffs: each column's run of them is one face, lit at its top
  for (let x = 0; x < W; x++)
    for (let y = 0; y < GROUND_H; y++) {
      if (conn[y * W + x] !== CONN_CLIFF) continue;
      let n = 1;
      while (y + n < GROUND_H && conn[(y + n) * W + x] === CONN_CLIFF) n++;
      for (let k = 0; k < n; k++) {
        face[(y + k) * W + x] = Math.min(k, 127);
        faceN[(y + k) * W + x] = Math.min(n, 255);
      }
      y += n - 1;
    }
  return null;
}

// ---- the cliff brush (new layout) ------------------------------------------------
// Square ground blocks, WORLD_ASPECT to a cell row, on the stored grid.
const BH = Math.round(GROUND_H * WORLD_ASPECT);
const rowOf = (by: number) => Math.min(GROUND_H - 1, Math.floor((by + 0.5) / WORLD_ASPECT));
let cliffMarks: Uint8Array | null = null; // cliffBrush.ts CLIFF_*
let cliffShades: Float32Array | null = null;
let cliffHighs: Uint8Array | null = null; // 1: high ground as drawn
let stairList: CliffStairs[] = [];
function findStairs() {
  stairList = [];
  const seen = new Uint8Array(N);
  for (let s = 0; s < N; s++) {
    if (conn[s] !== CONN_STAIRS || seen[s]) continue;
    const q = [s];
    seen[s] = 1;
    let xa = W, xb = 0, edge = 0, k = 0;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % W;
      xa = Math.min(xa, x);
      xb = Math.max(xb, x);
      if (lev[c] >= LEV_L2 && lev[c + W] < lev[c]) (edge += (c - x) / W + 1), k++;
      for (const d of [1, -1, W, -W]) if (conn[c + d] === CONN_STAIRS && !seen[c + d]) (seen[c + d] = 1), q.push(c + d);
    }
    if (k && xb - xa >= 3) stairList.push({ x0: xa, x1: xb + 1, y: Math.round((edge / k) * WORLD_ASPECT) });
  }
}
// (gives back the part, in stored cells, that looks different now)
function deriveCliffs(rect?: [number, number, number, number]): [number, number, number, number] | null {
  cliffMarks ??= new Uint8Array(W * BH);
  cliffShades ??= new Float32Array(W * BH);
  cliffHighs ??= new Uint8Array(W * BH);
  any = conn.some((v) => v) || lev.some((v) => v);
  findStairs();
  const R = cliffReach(CLIFF_LOOK);
  // what changes (blocks), and round it what is needed to work it out
  const x0 = rect ? Math.max(0, rect[0] - R) : 0, x1 = rect ? Math.min(W - 1, rect[2] + R) : W - 1;
  const y0 = rect ? Math.max(0, Math.floor(rect[1] * WORLD_ASPECT) - R) : 0, y1 = rect ? Math.min(BH - 1, Math.ceil(rect[3] * WORLD_ASPECT) + R) : BH - 1;
  const cell = (x: number, y: number) => rowOf(y) * W + x;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < BH;
  const landAt = new Int8Array(N).fill(-1); // asked once a cell
  const land = (x: number, y: number) => {
    if (!on(x, y)) return false;
    const i = cell(x, y);
    if (landAt[i] < 0) landAt[i] = lev[i] || isLand(x, rowOf(y)) ? 1 : 0;
    return landAt[i] === 1;
  };
  const s = mainIslandShift();
  const was = rect ? { m: cliffMarks.slice(), s: cliffShades.slice(), h: cliffHighs.slice() } : null;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const b = y * W + x;
      cliffMarks[b] = 0;
      cliffShades[b] = 0;
      cliffHighs[b] = 0;
    }
  const walls = new Uint8Array(W * BH);
  for (const L of [LEV_L2, LEV_L3]) {
    if (!lev.some((v) => v >= L)) continue;
    const inp: CliffInput = {
      high: (x, y) => on(x, y) && lev[cell(x, y)] >= L,
      open: (x, y) => on(x, y) && conn[cell(x, y)] === CONN_SLOPE,
      land,
      meadow: (x, y) => land(x, y) && islandClass(x + s.x, rowOf(y) + s.y) !== 's',
      stairs: stairList,
    };
    const ax = x0 - R, ay = y0 - R;
    const c = drawCliff(inp, CLIFF_LOOK, ax, ay, x1 + R - ax + 1, y1 + R - ay + 1);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const b = y * W + x, k = (y - ay) * c.w + x - ax;
        if (c.mark[k]) cliffMarks[b] = c.mark[k];
        if (c.high[k]) (cliffHighs[b] = L), (cliffShades[b] = 0);
        cliffShades[b] = Math.max(cliffShades[b], c.shade[k]);
        if (c.wall[k]) walls[b] = 1;
      }
  }
  // the levels and faces as drawn, for walking
  const cy0 = Math.floor(y0 / WORLD_ASPECT), cy1 = Math.min(GROUND_H - 1, Math.floor(y1 / WORLD_ASPECT));
  for (let y = cy0; y <= cy1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = y * W + x, b = Math.min(y1, Math.max(y0, Math.floor((y + 0.5) * WORLD_ASPECT))) * W + x;
      const h = cliffHighs[b];
      // (a painted high cell the worn outline left out is the low ground beside it)
      eff[i] = h ? h : lev[i] >= LEV_L2 ? (islandClass(x + s.x, y + s.y) === 'g' ? LEV_L1 : LEV_NONE) : lev[i];
      face[i] = walls[b] ? 1 : -1;
      faceN[i] = walls[b] ? 3 : 0;
    }
  if (!was || !rect) return null;
  const r: [number, number, number, number] = [...rect];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const b = y * W + x;
      if (was.m[b] === cliffMarks[b] && was.h[b] === cliffHighs[b] && was.s[b] === cliffShades[b]) continue;
      r[0] = Math.min(r[0], x);
      r[1] = Math.min(r[1], rowOf(y));
      r[2] = Math.max(r[2], x);
      r[3] = Math.max(r[3], rowOf(y));
    }
  return r;
}
// ... read by terrain.ts, at a world ground cell (y fractional): the block there, -1 off the map
export function cliffBlock(cx: number, cy: number): number {
  if (!cliffMarks || !shown) return -1;
  const s = mainIslandShift();
  const x = Math.floor(cx) - s.x, y = Math.floor((cy - s.y) * WORLD_ASPECT + 1e-6);
  return x < 0 || y < 0 || x >= W || y >= BH ? -1 : y * W + x;
}
export const cliffMark = (b: number) => (b < 0 ? 0 : cliffMarks![b]);
export const cliffShade = (b: number) => (b < 0 ? 0 : cliffShades![b]);
export const cliffHigh = (b: number) => (b < 0 ? 0 : cliffHighs![b]);
// the stairs between their two walls, in world ground cells (the path brush fits its width to them)
export const stairsAt = () => { const s = mainIslandShift(); return stairList.map((q) => ({ x0: q.x0 + 1 + s.x, x1: q.x1 - 1 + s.x, y: q.y / WORLD_ASPECT + s.y })); };

let saved = '';
function load(d: ElevationDoc | null) {
  if (d && d.w === GROUND_W && d.h === GROUND_H) decode(d.cells);
  else {
    lev.fill(0);
    conn.fill(0);
  }
  derive();
}
load(elevationData as ElevationDoc);
saved = JSON.stringify(elevationDoc());

export function elevationDoc(): ElevationDoc {
  return { version: 1, w: GROUND_W, h: GROUND_H, cells: encode() };
}
export const elevationDirty = () => JSON.stringify(elevationDoc()) !== saved;
export function markElevationSaved() {
  saved = JSON.stringify(elevationDoc());
}
export function revertElevation() {
  load(JSON.parse(saved) as ElevationDoc);
  history.length = 0;
  future.length = 0;
  emit(0, 0, GROUND_W - 1, GROUND_H - 1);
}

// The start screen shows its own map (no terraces) while it is up, then gives
// the game its terraces back.
export function showElevation(on: boolean): void {
  if (shown === (on && ENABLED)) return;
  shown = on && ENABLED;
  emit(0, 0, GROUND_W - 1, GROUND_H - 1);
}

// ---- reading (terrain.ts, App.tsx, the editor) ---------------------------------
export const elevationOn = () => shown && any;
// a world ground cell → the stored cell (-1 off the map)
export function elevIndex(cx: number, cy: number): number {
  const s = mainIslandShift();
  const x = Math.floor(cx) - s.x;
  const y = Math.floor(cy) - s.y;
  if (x < 0 || y < 0 || x >= GROUND_W || y >= GROUND_H) return -1;
  return y * W + x;
}
export const elevLevel = (i: number) => (i < 0 ? 0 : eff[i]);
export const elevConn = (i: number) => (i < 0 ? 0 : conn[i]);
export const elevFace = (i: number) => (i < 0 ? -1 : face[i]);
export const elevFaceN = (i: number) => (i < 0 ? 0 : faceN[i]);
export const elevHeight = (i: number) => (i < 0 ? -1 : HEIGHT[eff[i]]);
// the cell's neighbour in the stored grid (-1 off the map)
export function elevNb(i: number, dx: number, dy: number): number {
  if (i < 0) return -1;
  const x = (i % W) + dx;
  const y = Math.floor(i / W) + dy;
  if (x < 0 || y < 0 || x >= GROUND_W || y >= GROUND_H) return -1;
  return y * W + x;
}

// ---- walking (App.tsx) ---------------------------------------------------------
// A map tile is TILE_CH x TILE_LN cells. It is a wall when at least half of it
// is rock face (as world.ts isCliffTile reads the baked cliffs).
export function elevTileBlocked(tx: number, ty: number): boolean {
  if (!elevationOn()) return false;
  let n = 0;
  for (let dy = 0; dy < TILE_LN; dy++)
    for (let dx = 0; dx < TILE_CH; dx++) if (elevFace(elevIndex(tx * TILE_CH + dx, ty * TILE_LN + dy)) >= 0) n++;
  return n * 2 >= TILE_CH * TILE_LN;
}
// Does the terraces' data decide this tile (a level or a face on it)? Where
// not, the baked island's own cliffs still count (world.ts isCliffTile).
export function elevTileControlled(tx: number, ty: number): boolean {
  if (!elevationOn()) return false;
  for (let dy = 0; dy < TILE_LN; dy++)
    for (let dx = 0; dx < TILE_CH; dx++) {
      const i = elevIndex(tx * TILE_CH + dx, ty * TILE_LN + dy);
      if (i >= 0 && (eff[i] || face[i] >= 0)) return true;
    }
  return false;
}
// the tile's ground: its most common height off the faces, and whether
// stairs or a slope touch it
function tileGround(tx: number, ty: number): { h: number; conn: boolean } {
  const count = new Map<number, number>();
  let c = false;
  for (let dy = 0; dy < TILE_LN; dy++)
    for (let dx = 0; dx < TILE_CH; dx++) {
      const i = elevIndex(tx * TILE_CH + dx, ty * TILE_LN + dy);
      if (i < 0 || !eff[i]) continue;
      if (pass(conn[i])) c = true;
      if (face[i] >= 0) continue;
      const h = HEIGHT[eff[i]];
      count.set(h, (count.get(h) ?? 0) + 1);
    }
  let h = -1;
  let best = 0;
  for (const [k, n] of count)
    if (n > best) {
      best = n;
      h = k;
    }
  return { h, conn: c };
}
// May one step from tile (ax, ay) to tile (bx, by)? Not up or down between two
// levels, unless stairs or a slope join them there.
export function elevStepBlocked(ax: number, ay: number, bx: number, by: number): boolean {
  if (!elevationOn()) return false;
  const a = tileGround(ax, ay);
  const b = tileGround(bx, by);
  if (a.h < 0 || b.h < 0) return false;
  if (Math.abs(a.h - b.h) < 0.01) return false;
  return !(a.conn || b.conn);
}

// ---- the brush ----------------------------------------------------------------
export type ElevTool = 'beach' | 'l1' | 'l2' | 'l3' | 'stairs' | 'slope' | 'cliff' | 'clear-conn' | 'erase';
export const elevBrush: { tool: ElevTool; size: number } = { tool: 'l2', size: 3 };
const LN_PX = 14;
const CH_PX = LN_PX / WORLD_ASPECT;
const TILE_PX = 30;

const listeners = new Set<(x0: number, y0: number, x1: number, y1: number) => void>();
// x0..y1 in world ground cells (the island's shift applied)
export function onElevationEdit(fn: (x0: number, y0: number, x1: number, y1: number) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function emit(x0: number, y0: number, x1: number, y1: number) {
  const s = mainIslandShift();
  const c = (v: number, m: number) => Math.max(0, Math.min(m - 1, v));
  const r: [number, number, number, number] = [c(x0 + s.x, GROUND_W), c(y0 + s.y, GROUND_H), c(x1 + s.x, GROUND_W), c(y1 + s.y, GROUND_H)];
  for (const fn of [...listeners]) fn(...r);
}

interface Snap {
  lev: Uint8Array;
  conn: Uint8Array;
}
const history: Snap[] = [];
const future: Snap[] = [];
const snap = (): Snap => ({ lev: lev.slice(), conn: conn.slice() });
function restore(s: Snap) {
  lev.set(s.lev);
  conn.set(s.conn);
  derive();
  emit(0, 0, GROUND_W - 1, GROUND_H - 1);
}
export const canUndoElevation = () => history.length > 0;
export const canRedoElevation = () => future.length > 0;
export function undoElevation() {
  const s = history.pop();
  if (!s) return;
  future.push(snap());
  restore(s);
}
export function redoElevation() {
  const s = future.pop();
  if (!s) return;
  history.push(snap());
  restore(s);
}

let last: { x: number; y: number } | null = null;
// x, y: world ground cells (fractional)
export function beginElevationStroke(x: number, y: number) {
  history.push(snap());
  if (history.length > 40) history.shift();
  future.length = 0;
  last = null;
  elevationStrokeTo(x, y);
}
export function endElevationStroke() {
  last = null;
}
export function elevationStrokeTo(wx: number, wy: number) {
  const s = mainIslandShift();
  const x = wx - s.x;
  const y = wy - s.y;
  const from = last ?? { x, y };
  const rPx = elevBrush.size * TILE_PX;
  const dist = Math.hypot((x - from.x) * CH_PX, (y - from.y) * LN_PX);
  const steps = Math.max(1, Math.ceil(dist / Math.max(4, rPx / 3)));
  let rect: [number, number, number, number] | null = null;
  for (let k = last ? 1 : 0; k <= steps; k++) {
    const t = k / steps;
    const r = dab(from.x + (x - from.x) * t, from.y + (y - from.y) * t);
    if (r) rect = rect ? [Math.min(rect[0], r[0]), Math.min(rect[1], r[1]), Math.max(rect[2], r[2]), Math.max(rect[3], r[3])] : r;
  }
  last = { x, y };
  if (!rect) return;
  const seen = derive(rect);
  // faces reach up to 12 rows below an edge, and an edge's face from above
  if (seen) emit(seen[0] - 1, seen[1] - 1, seen[2] + 1, seen[3] + 1);
  else emit(rect[0] - 1, rect[1] - 14, rect[2] + 1, rect[3] + 14);
}
const LEVEL_OF: Partial<Record<ElevTool, number>> = { beach: LEV_BEACH, l1: LEV_L1, l2: LEV_L2, l3: LEV_L3 };
function dab(cx: number, cy: number): [number, number, number, number] | null {
  const rPx = elevBrush.size * TILE_PX;
  const rx = rPx / CH_PX;
  const ry = rPx / LN_PX;
  const x0 = Math.max(0, Math.floor(cx - rx));
  const x1 = Math.min(GROUND_W - 1, Math.ceil(cx + rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const y1 = Math.min(GROUND_H - 1, Math.ceil(cy + ry));
  const tool = elevBrush.tool;
  let changed = false;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (Math.hypot((x + 0.5 - cx) * CH_PX, (y + 0.5 - cy) * LN_PX) > rPx) continue;
      const i = y * W + x;
      const L = LEVEL_OF[tool];
      if (L !== undefined) {
        // levels go on land, on any island
        if (lev[i] === L || (!lev[i] && !isLand(x, y))) continue;
        lev[i] = L;
      } else if (tool === 'stairs' || tool === 'slope') {
        if (!lev[i]) continue;
        const c = tool === 'stairs' ? CONN_STAIRS : CONN_SLOPE;
        if (conn[i] === c) continue;
        conn[i] = c;
      } else if (tool === 'cliff') {
        // a rock wall anywhere on land
        if (conn[i] === CONN_CLIFF || (!lev[i] && !isLand(x, y))) continue;
        conn[i] = CONN_CLIFF;
      } else if (tool === 'clear-conn') {
        // stairs, slopes and painted cliffs away
        if (!conn[i]) continue;
        conn[i] = 0;
      } else if (tool === 'erase') {
        // the level away: the island is drawn as it was made here again
        if (!lev[i] && !conn[i]) continue;
        lev[i] = 0;
        conn[i] = 0;
      } else {
        continue;
      }
      changed = true;
    }
  return changed ? [x0, y0, x1, y1] : null;
}
export const elevBrushRadiusCells = () => ({ rx: (elevBrush.size * TILE_PX) / CH_PX, ry: (elevBrush.size * TILE_PX) / LN_PX });

// ---- checks (the editor's Elevation tab) ------------------------------------------
export interface ElevationReport {
  cells: number[]; // per level, cells off the faces
  unreachable: number; // walkable cells not reachable from the spawn
  unreachableAt: { x: number; y: number } | null; // one of them (world cells)
  l3NextToL1: number; // L3 cells touching L1 directly (no L2 terrace between)
}
// a flood over walkable cells from (sx, sy) world cells: faces block, a level
// change needs a connection on one of the two cells
export function elevationReport(sx: number, sy: number): ElevationReport {
  const cells = [0, 0, 0, 0, 0];
  const walk = (i: number) => eff[i] > 0 && face[i] < 0;
  for (let i = 0; i < N; i++) if (walk(i)) cells[eff[i]]++;
  const seen = new Uint8Array(N);
  const start = elevIndex(sx, sy);
  const q: number[] = [];
  if (start >= 0 && walk(start)) {
    seen[start] = 1;
    q.push(start);
  }
  for (let k = 0; k < q.length; k++) {
    const i = q[k];
    const x = i % W;
    const y = (i / W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= GROUND_H) continue;
      const j = ny * W + nx;
      if (seen[j] || !walk(j)) continue;
      if (eff[i] !== eff[j] && !(pass(conn[i]) || pass(conn[j]))) continue;
      seen[j] = 1;
      q.push(j);
    }
  }
  let unreachable = 0;
  let at: { x: number; y: number } | null = null;
  const s = mainIslandShift();
  for (let i = 0; i < N; i++)
    if (walk(i) && !seen[i]) {
      unreachable++;
      if (!at) at = { x: (i % W) + s.x, y: Math.floor(i / W) + s.y };
    }
  let l3NextToL1 = 0;
  for (let i = 0; i < N; i++) {
    if (eff[i] !== LEV_L3) continue;
    const x = i % W;
    if ((x > 0 && eff[i - 1] === LEV_L1) || (x < W - 1 && eff[i + 1] === LEV_L1) || (i >= W && eff[i - W] === LEV_L1) || (i + W < N && eff[i + W] === LEV_L1))
      l3NextToL1++;
  }
  return { cells, unreachable, unreachableAt: q.length ? at : null, l3NextToL1 };
}
