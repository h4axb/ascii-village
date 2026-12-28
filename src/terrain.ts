// ---------------------------------------------------------------------------
// TERRAIN FIELD — the look of the ground and water, computed once.
//
// Everything visual about the island surface lives here: a smooth colour
// field (the "paint" underneath), plus one glyph + glyph colour per character
// cell (the "texture" on top). TerrainCanvas.tsx draws it: the colour field
// as one small canvas the browser stretches smoothly (so transitions stay soft
// at any zoom), the glyphs into canvas tiles.
//
// Style target (reference art): colour carries the transitions, glyphs only
// add low-contrast texture. Coast from inland out:
//   grass (soft light/dark patches) → darker grass → round dark bush clumps
//   (lit from the top-left, dropping a shadow) → warm sand → pale wet sand →
//   light teal shallows → blue → deep blue, with stones on the beach.
//
// VISUAL ONLY. Gameplay (collision, isWater, regions, spawns) keeps using
// world.ts's islandNd/nearestIsland untouched. The visual coast adds noise on
// top of that field (lumpy bays + bushes), so the beach can look irregular
// without moving where the player can walk.
// ---------------------------------------------------------------------------

import {
  GROUND_W,
  GROUND_H,
  TILE_CH,
  TILE_LN,
  MAP_W,
  MAP_H,
  nearestIsland,
  liveStructEnts,
  bbox,
  collisionBox,
  silhouetteMask,
  OCEAN_CFG,
  islandClass,
} from './world';
import { RAMP_DEFAULT } from './craft/materials';
import { CLIFF_GRASS, CLIFF_ROCKS, CLIFF_STEPS, TERRAIN_GLYPHS, TERRAIN_LOOK, type TerrainGlyphs } from './artDirection';
import { CLIFF_CLIMB, CLIFF_RIM, CLIFF_RIM_SOFT, CLIFF_STEP } from './cliffBrush';
import { PATH_CORE, PATH_DUST, PATH_PAVE, PATH_PAVE_EDGE, PATH_RIM } from './pathBrush';
import { WORLD_ASPECT } from './font';
import { onThemeChange, themeRgb, groundShadow } from './theme';
import { MAT_DIRT, MAT_MEADOW, MAT_STONE, MAT_SAND, MAT_GRASS, groundMat, groundWgt, groundPaintsSand, onGroundEdit, onLandEdit, slabAt } from './ground';
import { NEW_LAYOUT } from './layout';
import { onStrokeEdit, pathThin, pathZone, strokeParam } from './terrainStrokes';
import {
  cliffBlock,
  cliffMark,
  cliffShade,
  CONN_SLOPE,
  CONN_STAIRS,
  LEV_BEACH,
  LEV_L1,
  LEV_L2,
  LEV_L3,
  elevConn,
  elevFace,
  elevFaceN,
  elevHeight,
  elevIndex,
  elevLevel,
  elevNb,
  elevationOn,
  onElevationEdit,
} from './elevation';

// ---- tiny math helpers ----------------------------------------------------

function fract(n: number): number {
  return n - Math.floor(n);
}
export function hash2(x: number, y: number): number {
  return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
}
export function vnoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const h = (a: number, b: number) => fract(Math.sin(a * 127.1 + b * 311.7 + seed * 13.7) * 43758.5453);
  // quintic fade (C2-smooth): the cubic one leaves faint straight creases
  // along the lattice lines once contrast is stretched, which read as seams
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
  const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const tl = h(xi, yi);
  const tr = h(xi + 1, yi);
  const bl = h(xi, yi + 1);
  const br = h(xi + 1, yi + 1);
  return (tl * (1 - u) + tr * u) * (1 - v) + (bl * (1 - u) + br * u) * v;
}
// Each octave is rotated and offset, so no lattice axis lines up between them
// (axis-aligned value noise shows up as straight lines in big soft patches).
const R1C = Math.cos(0.61), R1S = Math.sin(0.61);
const R2C = Math.cos(1.37), R2S = Math.sin(1.37);
function fbm(x: number, y: number, seed: number): number {
  const a = vnoise(x * R1C - y * R1S + 3.7, x * R1S + y * R1C - 1.3, seed);
  const b = vnoise((x * R2C - y * R2S) * 2.03 + 11.1, (x * R2S + y * R2C) * 2.03 + 5.9, seed + 1);
  const c = vnoise(x * 4.1 - 7.3, y * 4.1 + 2.2, seed + 2);
  return a * 0.57 + b * 0.29 + c * 0.14;
}
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (e0: number, e1: number, v: number) => {
  const t = clamp01((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

type RGB = [number, number, number];

// ---- palette -----------------------------------------------------------------
// The colours come from the environment theme (src/theme.ts, src/data/
// theme.json), graded: this maps each terrain role to its theme swatch.
const TERRAIN_SWATCH = {
  grass: 'grass.base',
  grassLight: 'grass.light',
  grassDark: 'grass.dark',
  rimGrass: 'grass.rim',
  bushDark: 'bush.dark',
  bushMid: 'bush.mid',
  bushLight: 'bush.light',
  foliageGlyph: 'bush.glyph',
  foliageGlyphDark: 'bush.glyphDark',
  fringeGlyph: 'bush.fringeGlyph',
  sandGlyph: 'sand.glyph',
  sand: 'sand.base',
  sandOuter: 'sand.outer',
  sandDamp: 'sand.damp',
  sandShore: 'sand.shore',
  seamLight: 'sand.grassLight',
  seamStraw: 'sand.grassStraw',
  foam: 'water.foam',
  shellPink: 'flower.petal',
  shellBlue: 'flower.orangePetal',
  wetSand: 'sand.wet',
  shallow1: 'water.shallow',
  shallow2: 'water.shallow2',
  water: 'water.base',
  deep: 'water.deep',
  deepest: 'water.deepest',
  waterGlyph: 'water.glyph',
  rock: 'rock.base',
  rockDark: 'rock.dark',
  rockGlyph: 'rock.glyph',
  grassGlyph: 'grass.glyph',
  stone: 'stone.base',
  stoneLight: 'stone.light',
  dirt: 'ground.dirt',
  dirtRim: 'ground.dirtRim',
  dirtPebble: 'ground.dirtPebble',
  meadow: 'ground.meadow',
  meadowGlyph: 'ground.meadowGlyph',
  meadowFlower: 'ground.meadowFlower',
  stoneGround: 'ground.stone',
  stoneGroundRim: 'ground.stoneRim',
  stoneGroundGlyph: 'ground.stoneGlyph',
  slab: 'ground.slab',
  slabRim: 'ground.slabRim',
  slabGlyph: 'ground.slabGlyph',
} as const;
type TerrainRole = keyof typeof TERRAIN_SWATCH;

export const TERRAIN_PALETTE = {} as Record<TerrainRole, RGB>;
function loadTerrainPalette() {
  // in place: the colour stops below hold these very arrays
  for (const k of Object.keys(TERRAIN_SWATCH) as TerrainRole[]) {
    const c = themeRgb(TERRAIN_SWATCH[k]);
    if (TERRAIN_PALETTE[k]) TERRAIN_PALETTE[k].splice(0, 3, ...c);
    else TERRAIN_PALETTE[k] = c;
  }
}
loadTerrainPalette();
const P = TERRAIN_PALETTE;

// Colour stops along the VISUAL coast distance (ndv): <1 land, >1 sea. Each
// neighbouring pair blends across its full span; the per-cell dither in
// terrainField() then breaks every step into a mosaic instead of a line.
// Two separate ramps. Land NEVER blends into sand: halfway between dark
// green and cream, an RGB mix is a muddy khaki-brown. At the shoreline each
// cell is either land-coloured or sand-coloured (see SAND_START_ND and the
// ragged per-cell edge in sample()) — the mosaic edge IS the transition.
const LAND_STOPS: { nd: number; c: RGB }[] = [
  { nd: 0, c: P.grass },
  { nd: 0.93, c: P.grass },
  { nd: 0.99, c: P.rimGrass },
  { nd: 2, c: P.rimGrass },
];
const SEA_STOPS: { nd: number; c: RGB }[] = [
  { nd: 0, c: P.sand },
  { nd: 1.04, c: P.sand },
  { nd: 1.062, c: P.sandOuter },
  { nd: 1.076, c: P.wetSand },
  { nd: 1.092, c: P.shallow1 },
  { nd: 1.15, c: P.shallow2 },
  { nd: 1.3, c: P.water },
  { nd: 1.55, c: P.deep },
  { nd: 2.2, c: P.deepest },
];
function stopsAt(stops: { nd: number; c: RGB }[], n: number) {
  let i = 0;
  while (i < stops.length - 2 && n > stops[i + 1].nd) i++;
  const a = stops[i];
  const b = stops[i + 1];
  const t = smooth(a.nd, b.nd, n);
  out.r = a.c[0] + (b.c[0] - a.c[0]) * t;
  out.g = a.c[1] + (b.c[1] - a.c[1]) * t;
  out.b = a.c[2] + (b.c[2] - a.c[2]) * t;
}
export const WATERLINE_ND = 1.082; // where the visible water starts (foam rides here)
export const SAND_START_ND = 1.01;

// Tile units are near-square in the world's design proportions (font.ts
// WORLD_ASPECT: 4 chars wide, 2 lines tall); multiplying y by this makes
// round things round.
const ISO_Y = (TILE_LN * WORLD_ASPECT) / TILE_CH;

// ---- visual coast distance --------------------------------------------------

// Gameplay nd + two scales of noise: broad bays/headlands and small bumps.
// Kept to roughly ±1 tile so the look never drifts far from where the player
// can actually walk.
export function visualNd(fx: number, fy: number): number {
  const nd = nearestIsland(fx, fy).nd;
  if (nd < 0.75 || nd > 1.6) return nd; // noise only matters near the coast
  const bays = fbm(fx * 0.11, fy * 0.11, 17) - 0.5;
  const bumps = vnoise(fx * 0.55, fy * 0.55, 29) - 0.5;
  return nd + bays * 0.07 + bumps * 0.022;
}

// ---- bush clumps (jittered grid of round, shaded blobs) --------------------

const BUSH_S = 1.05; // grid spacing, iso tile units
const BUSH_GW = Math.ceil(MAP_W / BUSH_S) + 2;
const BUSH_GH = Math.ceil((MAP_H * ISO_Y) / BUSH_S) + 2;
// Per grid cell: x, y (iso units), radius, tone jitter; radius 0 = no bush.
let BUSHES: Float32Array | null = null;

// Tiles covered by a structure (sprite box + collider + 1-tile margin): no
// bush clumps are rooted under the house, bridge, cliff, palms, etc.
let STRUCT_MASK: Uint8Array | null = null;
function structMask(): Uint8Array {
  if (STRUCT_MASK) return STRUCT_MASK;
  const m = new Uint8Array(MAP_W * MAP_H);
  for (const e of liveStructEnts()) {
    if (e.kind === 'hotspot' || e.kind === 'blocker') continue;
    for (const b of [bbox(e), collisionBox(e)]) {
      for (let ty = b.y0 - 1; ty <= b.y1 + 1; ty++) {
        for (let tx = b.x0 - 1; tx <= b.x1 + 1; tx++) {
          if (tx >= 0 && tx < MAP_W && ty >= 0 && ty < MAP_H) m[ty * MAP_W + tx] = 1;
        }
      }
    }
  }
  return (STRUCT_MASK = m);
}
const masked = (fx: number, fy: number) => {
  const tx = Math.floor(fx);
  const ty = Math.floor(fy);
  return tx >= 0 && tx < MAP_W && ty >= 0 && ty < MAP_H && structMask()[ty * MAP_W + tx] === 1;
};

// Character cells no ground glyph is drawn on: each structure's glyph
// silhouette plus one cell (world.ts silhouetteMask), not its whole box.
let GLYPH_MASK: Uint8Array | null = null;
function glyphMask(): Uint8Array {
  if (GLYPH_MASK) return GLYPH_MASK;
  const ents = liveStructEnts().filter((e) => e.kind !== 'hotspot' && e.kind !== 'blocker');
  const mask = new Uint8Array(GROUND_W * GROUND_H);
  silhouetteMask(ents, 1, mask);
  // functional spacing (artDirection.ts TERRAIN_LOOK.quietMargin): a wider
  // ring of plain ground round interaction points (house, gates, palms,
  // collectibles), so nothing textured crowds them
  const busy = ents.filter((e) => e.interactable || QUIET_KINDS.has(e.kind));
  silhouetteMask(busy, TERRAIN_LOOK.quietMargin, mask);
  return (GLYPH_MASK = mask);
}
const QUIET_KINDS = new Set(['house', 'gate', 'palm', 'shop', 'flowerplus', 'date']);

// ---- ground shadow around objects (ambient occlusion) ----------------------
// The ground right around the foot of each tree, bush and stone is shaded
// darker, like grass in the shade of a rock: 2-3 hard steps of the ground's own colour (dark green
// on grass, dark brown on the path), the steps' edges broken by noise into a
// ragged, clumpy ring; no ground glyphs inside it (computeCell).
// One value 0..1 per colour block (the bg grid, 1ch x 1ch), baked once per
// layout (reset with the structures). The strength is the theme's
// groundShadow (editor Theme tab).
// The ring is narrow: 1 ground pixel round small things, growing to 2 round
// big ones (by the foot's width), its ragged edge kept inside that.
export const AO = {
  ring: [1, 2], // how far the shade shows past the foot (blocks = ground pixels): small … big
  size: [10, 24], // foot width (blocks) at which the ring is 1 … 2
  steps: [0.14, 0.4, 0.68], // ao thresholds of the 1st, 2nd, 3rd step
  dark: 0.078, // darker per step (of the colour; was 0.12, softened ~35 %)
  noise: 0.45, // how ragged the ring is (of its reach)
  grain: 0.3, // per-block jitter of the edge (blocks)
};
// only plants and stones are shaded: not buildings, ponds or the small stuff;
// and the modular fence (src/fence.ts, the fence pieces with grass keys in
// `blend`), so its grass foot grows out of a shaded ground, not a hard edge
const AO_KINDS = new Set(['palm', 'boulder', 'stone', 'cactus', 'fern', 'date']);
// house, fences and gates too (their own oval shadow is gone, src/shadows.ts)
const aoShaded = (e: { kind: string; blend?: string }) => AO_KINDS.has(e.kind) || e.kind === 'house' || e.kind === 'fence' || e.kind === 'gate';
let AO_FIELD: Float32Array | null = null;
const AO_W = GROUND_W;
const AO_H = Math.round(GROUND_H * WORLD_ASPECT);
function aoField(): Float32Array {
  if (AO_FIELD) return AO_FIELD;
  const f = new Float32Array(AO_W * AO_H);
  const ASP = WORLD_ASPECT; // blocks per character row
  for (const e of liveStructEnts()) {
    if (!aoShaded(e) || (e.asset && /^pond/.test(e.asset)) || e.rotation) continue;
    const k = e.scale ?? 1;
    // a fence piece's foot is its tile's bottom (its solid rows), not the
    // grass hanging below it, so the shade starts behind the grass
    const shape = !AO_KINDS.has(e.kind) && e.solidMask ? e.solidMask : e.sprite;
    const rows = shape.map((line) => {
      const a = line.search(/\S/);
      return a < 0 ? null : [a, line.trimEnd().length - 1];
    });
    let last = rows.length - 1;
    while (last >= 0 && !rows[last]) last--;
    if (last < 0) continue;
    // the foot: the drawn extent of the bottom ~15 % of the sprite (a
    // palm's only the base of its trunk: its fronds droop low beside it)
    // a house's only its base (its steps and porch would count otherwise)
    const footRows = e.kind === 'house' ? Math.max(2, Math.round((last + 1) * 0.04)) : Math.max(1, Math.round((last + 1) * (e.kind === 'palm' ? 0.03 : 0.15)));
    let xa = Infinity, xb = -Infinity;
    for (let r = Math.max(0, last - footRows + 1); r <= last; r++) {
      const rr = rows[r];
      if (rr) {
        xa = Math.min(xa, rr[0]);
        xb = Math.max(xb, rr[1]);
      }
    }
    // a fence piece: only its wood (keys a-e) at the foot, so a lone stake
    // or sign post gets a ring round the post, not round its whole tile
    if (!AO_KINDS.has(e.kind) && e.colors) {
      let wa = Infinity, wb = -Infinity;
      for (let r = Math.max(0, last - footRows + 1); r <= last; r++) {
        const cl = e.colors[r] ?? '';
        for (let c = 0; c < cl.length; c++) if ('abcde'.includes(cl[c]) && e.sprite[r]?.[c] !== ' ') (wa = Math.min(wa, c)), (wb = Math.max(wb, c));
      }
      if (wb >= wa) (xa = wa), (xb = wb);
    }
    const ox = e.x * TILE_CH, oy = e.y * TILE_LN;
    const x0 = ox + xa * k, x1 = ox + (xb + 1) * k; // blocks (1 block = 1 column)
    const footY = (oy + (last + 1) * k) * ASP; // blocks
    // reach: the visible ring (1 … 2 blocks by the foot's width) over the share of R the first step shows
    const t = Math.max(0, Math.min(1, (x1 - x0 - AO.size[0]) / (AO.size[1] - AO.size[0])));
    const R = (AO.ring[0] + (AO.ring[1] - AO.ring[0]) * t) / (1 - AO.steps[0]);
    const seed = Math.floor(e.x * 13 + e.y * 7);
    const bx0 = Math.max(0, Math.floor(x0 - R - 2)), bx1 = Math.min(AO_W - 1, Math.ceil(x1 + R + 2));
    const by0 = Math.max(0, Math.floor(footY - R * 1.2)), by1 = Math.min(AO_H - 1, Math.ceil(footY + R * 0.9));
    for (let by = by0; by <= by1; by++)
      for (let bx = bx0; bx <= bx1; bx++) {
        const cx = bx + 0.5, cy = by + 0.5;
        const dx = Math.max(0, x0 - cx, cx - x1);
        // flatter than round (seen from above): a little more room sideways
        // and up (behind the foot) than down
        const dy = cy < footY ? (footY - cy) / 1.25 : (cy - footY) * 1.35;
        let d = Math.hypot(dx, dy);
        d += (vnoise(bx * 0.55, by * 0.55, 301 + seed) - 0.5) * R * AO.noise + (vnoise(bx * 1.3, by * 1.3, 77 + seed) - 0.5) * R * 0.2 + (hash2(bx * 1.7 + seed, by * 2.3) - 0.5) * AO.grain;
        const a = 1 - d / R;
        const i = by * AO_W + bx;
        if (a > f[i]) f[i] = a;
      }
  }
  return (AO_FIELD = f);
}
// how many steps darker block (bx, by) is (0 - 3)
function aoStep(bx: number, by: number): number {
  if (bx < 0 || by < 0 || bx >= AO_W || by >= AO_H) return 0;
  const a = aoField()[by * AO_W + bx];
  if (a <= 0) return 0;
  const j = (hash2(bx * 0.91 + 3, by * 1.33 + 17) - 0.5) * 0.12;
  let n = 0;
  for (const t of AO.steps) if (a > t + j) n++;
  return n;
}

function bushes(): Float32Array {
  if (BUSHES) return BUSHES;
  const b = new Float32Array(BUSH_GW * BUSH_GH * 4);
  for (let j = 0; j < BUSH_GH; j++) {
    for (let i = 0; i < BUSH_GW; i++) {
      const k = (j * BUSH_GW + i) * 4;
      const px = (i + 0.15 + hash2(i, j) * 0.7) * BUSH_S;
      const py = (j + 0.15 + hash2(i + 71, j + 13) * 0.7) * BUSH_S;
      const fx = px;
      const fy = py / ISO_Y;
      const ndv = visualNd(fx, fy);
      const roll = hash2(i + 5, j + 91);
      // the rim: a near-continuous hedge right on the coast; a few strays inland
      const onRim = ndv > 0.95 && ndv < 1.012 && roll < 0.96;
      // a patchy second row behind the hedge, so its depth varies along the coast
      const back = ndv > 0.89 && ndv <= 0.95 && roll < 0.7 * smooth(0.4, 0.65, vnoise(fx * 0.18, fy * 0.18, 61));
      const stray = !back && ndv > 0.86 && ndv <= 0.95 && roll < 0.08;
      if ((onRim || back || stray) && !masked(fx, fy)) {
        b[k] = px;
        b[k + 1] = py;
        b[k + 2] = BUSH_S * (0.56 + 0.5 * hash2(i + 33, j + 7) ** 1.5) * (stray ? 0.85 : 1);
        b[k + 3] = hash2(i + 9, j + 57);
      }
    }
  }
  return (BUSHES = b);
}

// Highest bush covering (ix, iy) in iso units → writes into `hit`, returns
// height (0 = no bush). Overlapping bushes stack: the taller one wins.
const hit = { nx: 0, ny: 0, h: 0, tone: 0 };
function bushAt(ix: number, iy: number): number {
  const b = bushes();
  const gi = Math.floor(ix / BUSH_S);
  const gj = Math.floor(iy / BUSH_S);
  let best = 0;
  for (let dj = -1; dj <= 1; dj++) {
    const j = gj + dj;
    if (j < 0 || j >= BUSH_GH) continue;
    for (let di = -1; di <= 1; di++) {
      const i = gi + di;
      if (i < 0 || i >= BUSH_GW) continue;
      const k = (j * BUSH_GW + i) * 4;
      const r = b[k + 2];
      if (r === 0) continue;
      const dx = (ix - b[k]) / r;
      const dy = (iy - b[k + 1]) / r;
      const d2 = dx * dx + dy * dy;
      // wobbly rim, so clumps read as foliage rather than perfect discs
      const lump = 1 + (vnoise(ix * 2.4, iy * 2.4, 7) - 0.5) * 0.7;
      if (d2 >= lump) continue;
      const h = Math.sqrt((lump - d2) / lump) * (0.9 + 0.2 * b[k + 3]);
      if (h > best) {
        best = h;
        hit.nx = dx;
        hit.ny = dy;
        hit.h = h;
        hit.tone = b[k + 3];
      }
    }
  }
  return best;
}

// ---- per-cell evaluation -----------------------------------------------------

export const KIND_GRASS = 0;
export const KIND_BUSH = 1;
export const KIND_SAND = 2;
export const KIND_WATER = 3;
export const KIND_ROCK = 4; // stones in the water
// painted ground (ground.ts, the editor's Ground tab)
export const KIND_DIRT = 5;
export const KIND_MEADOW = 6;
export const KIND_STONEGROUND = 7;
export const KIND_SLAB = 8; // a stepping stone

// wet: a stone lying in the water (boats pass over it)
// elev: 0 · 1 a rock face of the terraces · 2 stairs · 3 a slope (elevation.ts) · 4 the light grass on a cliff's edge
// path: the zone of a painted path (pathBrush.ts PATH_*)
const out = { r: 0, g: 0, b: 0, kind: 0, ndv: 0, lit: 0, patch: 0, edge: 1, wet: false, elev: 0, faceK: 0, path: 0 };

// `jit` nudges the coast distance per cell (a few thousandths of an nd), so
// every colour boundary breaks into a ragged, dithered mosaic edge.
function sample(fx: number, fy: number, jit: number) {
  out.path = 0;
  sampleGround(fx, fy, jit);
  if (calm()) paintPath(fx, fy);
}
function sampleGround(fx: number, fy: number, jit: number) {
  const ndv = visualNd(fx, fy);
  out.ndv = ndv;
  out.wet = false;
  out.lit = 0;
  out.patch = 0;
  out.elev = 0;
  const n = ndv + jit;
  // a baked island (the main and the shop island) is drawn from its map (world.ts):
  // grass, sand, cliff faces and stones exactly where the picture has them
  const mc = islandClass(fx * TILE_CH, fy * TILE_LN);
  if (mc !== null) {
    sampleMain(mc, fx, fy, n);
    // the start map paints its beaches too (ground.ts paintsSand)
    if (out.kind === KIND_SAND && groundPaintsSand()) paintGround(fx, fy);
    return;
  }
  // ragged, cell-scale shoreline: a little noise on where sand starts
  const edge = SAND_START_ND + (vnoise(fx * 1.3, fy * 1.3, 83) - 0.5) * 0.016;
  const onLand = n < edge;
  // the terraces painted onto the other islands (elevation.ts)
  if (elevationOn() && sampleTerrace(onLand ? 'g' : n < WATERLINE_ND ? 's' : '.', fx, fy, n)) return;
  stopsAt(onLand ? LAND_STOPS : SEA_STOPS, n);

  if (n < 0.99) {
    // broad light/dark ground patches, fading out toward the rim
    const p = fbm(fx * 0.075, fy * 0.075, 41);
    const w = (1 - smooth(0.9, 0.975, n)) * 0.85;
    const tt = smooth(0.3, 0.72, p);
    out.patch = tt * (1 - smooth(0.9, 0.975, n));
    out.r += (P.grassDark[0] + (P.grassLight[0] - P.grassDark[0]) * tt - out.r) * w;
    out.g += (P.grassDark[1] + (P.grassLight[1] - P.grassDark[1]) * tt - out.g) * w;
    out.b += (P.grassDark[2] + (P.grassLight[2] - P.grassDark[2]) * tt - out.b) * w;
  } else if (n > 1.2) {
    // depth patches in open water
    const d = (fbm(fx * 0.05, fy * 0.05, 77) - 0.5) * 0.22;
    out.r *= 1 + d;
    out.g *= 1 + d;
    out.b *= 1 + d;
  }
  out.kind = onLand ? KIND_GRASS : n < WATERLINE_ND ? KIND_SAND : KIND_WATER;

  // bush clumps: lumpy at cell scale, FLAT dark green — the texture comes
  // from the glyphs on top (see terrainField), not from shading; lit domes
  // read as round balls once zoomed out and the glyphs get tiny
  if (ndv > 0.82 && ndv < 1.06) {
    if (bushAt(fx, fy * ISO_Y) > 0) {
      const tone = 0.94 + 0.12 * hit.tone;
      const t = 0.8;
      out.r = (P.bushDark[0] + (P.bushMid[0] - P.bushDark[0]) * t) * tone;
      out.g = (P.bushDark[1] + (P.bushMid[1] - P.bushDark[1]) * t) * tone;
      out.b = (P.bushDark[2] + (P.bushMid[2] - P.bushDark[2]) * t) * tone;
      out.kind = KIND_BUSH;
    }
  }

  // rocks in the shallows: small ragged grey clusters
  // (few and close to shore; blended into the water so they read as
  // stones lying in it, not slabs on top)
  if (out.kind === KIND_WATER && ndv > 1.09 && ndv < 1.3) {
    const rock = fbm(fx * 0.5, fy * 0.5, 505) + (vnoise(fx * 2.2, fy * 2.2, 17) - 0.5) * 0.14;
    if (rock > 0.765) {
      const d = clamp01((rock - 0.765) / 0.06); // 0 at the rim of a rock, 1 inside
      const w = 0.5 + 0.35 * d;
      const rr = P.rockDark[0] + (P.rock[0] - P.rockDark[0]) * d;
      const rg = P.rockDark[1] + (P.rock[1] - P.rockDark[1]) * d;
      const rb = P.rockDark[2] + (P.rock[2] - P.rockDark[2]) * d;
      out.r += (rr - out.r) * w;
      out.g += (rg - out.g) * w;
      out.b += (rb - out.b) * w;
      out.kind = KIND_ROCK;
      out.wet = true;
    }
  }
  paintGround(fx, fy);
}

// The main island's cell by its class. The coast distance still shades the
// water (shallows lighter) and the grass (its patches); the class decides
// what the cell IS, so the picture's coast, beaches and cliffs stay put.
function sampleMain(mc: string, fx: number, fy: number, n: number) {
  if (elevationOn() && mc !== 'r' && sampleTerrace(mc, fx, fy, n)) return;
  if (mc === '.') {
    const nn = Math.max(n, WATERLINE_ND + 0.004);
    stopsAt(SEA_STOPS, nn);
    if (nn > 1.2) {
      const d = (fbm(fx * 0.05, fy * 0.05, 77) - 0.5) * 2 * TERRAIN_LOOK.seaDrift;
      out.r *= 1 + d;
      out.g *= 1 + d;
      out.b *= 1 + d;
    }
    out.kind = KIND_WATER;
    return;
  }
  if (mc === 's') {
    // dry sand, a little uneven
    const nn = SAND_START_ND + 0.014 + (vnoise(fx * 0.9, fy * 0.9, 61) - 0.5) * 0.02;
    stopsAt(SEA_STOPS, Math.min(nn, WATERLINE_ND - 0.01));
    out.kind = KIND_SAND;
    return;
  }
  if (mc === 'c' || mc === 'r') {
    // a cliff face (or a stone in the water): grey rock in rough horizontal
    // strata, its top edge catching the light and its foot in shadow
    const cx = fx * TILE_CH, cy = fy * TILE_LN;
    const top = islandClass(cx, cy - 1) !== mc;
    const foot = islandClass(cx, cy + 1) !== mc;
    const band = vnoise(fx * 0.6, fy * 5.5, 505);
    const grain = vnoise(fx * 3.1, fy * 3.1, 17);
    let t = 0.3 + 0.45 * band + 0.15 * grain;
    if (band < 0.32) t -= 0.18; // the dark seams between strata
    if (top) t = 0.95;
    else if (foot) t *= 0.45;
    // calmer strata: pulled toward the rock's middle tone
    t = 0.6 + (clamp01(t) - 0.6) * TERRAIN_LOOK.rockContrast;
    out.r = P.rockDark[0] + (P.rock[0] - P.rockDark[0]) * t;
    out.g = P.rockDark[1] + (P.rock[1] - P.rockDark[1]) * t;
    out.b = P.rockDark[2] + (P.rock[2] - P.rockDark[2]) * t;
    out.kind = KIND_ROCK;
    out.wet = mc === 'r';
    return;
  }
  if (calm()) grassCalm(fx, fy, n);
  else grassMain(fx, fy, n);
  paintGround(fx, fy);
}

// The new layout's map (layout.ts) has the calm transitions below; the start map
// (its paint covers the beach: ground.ts paintsSand) and the other links keep their look.
const calm = () => NEW_LAYOUT && !groundPaintsSand();

// ---- high ground → lower ground -----------------------------------------------
// The high ground's grass is a lighter green. Not the levels themselves are
// drawn but their average round each spot, so the light green runs out over
// `width` tiles (terrainStrokes.ts, artDirection.ts TERRAIN_LOOK.height) in a few
// broken steps, close together in tone. Painted meadow counts as high ground.
let HIGH: { v: Float64Array; w: Float64Array } | null = null; // summed over the map from its top left, so any box's average is four reads
let GRASSY: Uint8Array | null = null; // is the cell grass (of the baked or a round island)?
const HW = GROUND_W + 1;
function highSums() {
  if (HIGH) return HIGH;
  if (!GRASSY) {
    GRASSY = new Uint8Array(GROUND_W * GROUND_H);
    for (let y = 0; y < GROUND_H; y++) for (let x = 0; x < GROUND_W; x++) GRASSY[y * GROUND_W + x] = islandClass(x, y) === 'g' ? 1 : 0;
  }
  const v = new Float64Array(HW * (GROUND_H + 1)), w = new Float64Array(HW * (GROUND_H + 1));
  const on = elevationOn();
  for (let y = 0; y < GROUND_H; y++) {
    let rv = 0, rw = 0;
    for (let x = 0; x < GROUND_W; x++) {
      const i = y * GROUND_W + x;
      const e = on ? elevIndex(x, y) : -1;
      if (GRASSY[i] && elevFace(e) < 0) {
        const l = elevLevel(e);
        rw += 1;
        rv += (l === LEV_L2 ? 1 : l === LEV_L3 ? 1.6 : 0) + (groundMat(i) === MAT_MEADOW ? (groundWgt(i) / 255) * 0.8 : 0);
      }
      const k = (y + 1) * HW + x + 1;
      v[k] = v[k - HW] + rv;
      w[k] = w[k - HW] + rw;
    }
  }
  return (HIGH = { v, w });
}
function highBox(cx: number, cy: number, rx: number, ry: number): number {
  const { v, w } = highSums();
  const x0 = Math.max(0, Math.round(cx - rx)), x1 = Math.min(GROUND_W, Math.max(Math.round(cx + rx), Math.round(cx - rx) + 1));
  const y0 = Math.max(0, Math.round(cy - ry)), y1 = Math.min(GROUND_H, Math.max(Math.round(cy + ry), Math.round(cy - ry) + 1));
  if (x1 <= x0 || y1 <= y0) return 0;
  const box = (a: Float64Array) => a[y1 * HW + x1] - a[y0 * HW + x1] - a[y1 * HW + x0] + a[y0 * HW + x0];
  const n = box(w);
  return n > 0 ? box(v) / n : 0;
}
const HIGH_STEPS = 7;
// how much lighter the grass is here (0 … about 1, the contrast included)
function highAt(fx: number, fy: number): number {
  const cx = fx * TILE_CH, cy = fy * TILE_LN;
  const i = Math.min(GROUND_H - 1, Math.max(0, Math.floor(cy))) * GROUND_W + Math.min(GROUND_W - 1, Math.max(0, Math.floor(cx)));
  const W = strokeParam('height', 0, i);
  // the transition swings in and out a little, so it never runs parallel to the edge
  const a = Math.min(1.6, W * 0.3);
  const x = cx + (vnoise(fx * 0.32, fy * 0.32, 811) - 0.5) * 2 * a * TILE_CH;
  const y = cy + (vnoise(fx * 0.32, fy * 0.32, 813) - 0.5) * 2 * a * TILE_LN;
  const h = highBox(x, y, (W / 2) * TILE_CH, (W / 2) * TILE_LN) * 0.55 + highBox(x, y, (W / 4) * TILE_CH, (W / 4) * TILE_LN) * 0.45;
  if (h <= 0.004) return 0;
  const g = strokeParam('height', 2, i);
  const nz = vnoise(fx * 2.1, fy * 2.1, 815) * 0.6 + hash2(Math.floor(cx) * 1.7 + 3, Math.floor(cy * WORLD_ASPECT) * 2.3) * 0.4 - 0.5;
  return (Math.max(0, Math.floor(h * HIGH_STEPS + 0.5 + nz * 2 * g)) / HIGH_STEPS) * strokeParam('height', 1, i);
}
// the calm lawn: one green in soft patches, lighter on the high ground
function grassCalm(fx: number, fy: number, n: number) {
  grassMain(fx, fy, Math.min(n, 0.9));
  const h = highAt(fx, fy);
  if (h > 0) mixInto(P.meadow, Math.min(1, h));
}

// grass, with the broad light/dark patches
function grassMain(fx: number, fy: number, n: number) {
  const nn = Math.min(n, 0.985);
  stopsAt(LAND_STOPS, nn);
  // broad, gentle patches: larger areas, less contrast between neighbours
  // (artDirection.ts TERRAIN_LOOK)
  const pch = fbm(fx * TERRAIN_LOOK.grassPatchFreq, fy * TERRAIN_LOOK.grassPatchFreq, 41);
  const w = (1 - smooth(0.9, 0.975, nn)) * 0.85;
  const tt = 0.5 + (smooth(0.3, 0.72, pch) - 0.5) * TERRAIN_LOOK.grassPatchContrast;
  out.patch = tt * (1 - smooth(0.9, 0.975, nn));
  out.r += (P.grassDark[0] + (P.grassLight[0] - P.grassDark[0]) * tt - out.r) * w;
  out.g += (P.grassDark[1] + (P.grassLight[1] - P.grassDark[1]) * tt - out.g) * w;
  out.b += (P.grassDark[2] + (P.grassLight[2] - P.grassDark[2]) * tt - out.b) * w;
  out.kind = KIND_GRASS;
}

// ---- the terraces (elevation.ts) ----------------------------------------------
// Where the main island has levels, they decide what a cell is, not the baked
// cliffs: beach sand, or grass a touch darker (L1) or lighter (L3); below
// every drop a rock face in strata (lit top, shaded foot) with a shadow on the
// ground under it; a ledge line where the upper level lies to the south; a
// dark edge at the sides; stairs and slopes where a connection crosses.
// false: no level here, draw the baked island as before.
const mixRgb = (c: RGB, t: number) => mixInto(c, t);
const LIGHT: RGB = [255, 255, 222];
function sampleTerrace(mc: string, fx: number, fy: number, n: number): boolean {
  const cx = fx * TILE_CH;
  const cy = fy * TILE_LN;
  if (calm() && sampleCliff(fx, fy, n)) return true;
  const i = elevIndex(cx, cy);
  const L = elevLevel(i);
  const k = elevFace(i);
  if (!L && k < 0) return false;
  const sub = cy - Math.floor(cy); // where in the cell's row, 0 top … 1 bottom
  if (k >= 0 && !calm()) {
    const fn = elevFaceN(i);
    // a rock face: the island's rock in horizontal strata
    const band = vnoise(fx * 0.6, (Math.floor(cy) - k) * 0.4 + k * 0.85, 505);
    const grain = vnoise(fx * 3.1, fy * 3.1, 17);
    let t = 0.3 + 0.45 * band + 0.15 * grain;
    if (band < 0.32) t -= 0.18; // the dark seams between strata
    if (k === 0) t = 0.95;
    else if (k === fn - 1) t *= 0.45;
    t = 0.6 + (clamp01(t) - 0.6) * TERRAIN_LOOK.rockContrast;
    out.r = P.rockDark[0] + (P.rock[0] - P.rockDark[0]) * t;
    out.g = P.rockDark[1] + (P.rock[1] - P.rockDark[1]) * t;
    out.b = P.rockDark[2] + (P.rock[2] - P.rockDark[2]) * t;
    // the face's darker sides where it ends
    if (elevFace(elevNb(i, -1, 0)) < 0 || elevFace(elevNb(i, 1, 0)) < 0) mixRgb(P.rockDark, 0.35);
    out.kind = KIND_ROCK;
    out.elev = 1;
    out.faceK = k;
    return true;
  }
  const h = elevHeight(i);
  const C = elevConn(i);
  if (L === LEV_BEACH || mc === 's') {
    // beach sand (and the island's sandy paths up on the levels)
    const nn = SAND_START_ND + 0.014 + (vnoise(fx * 0.9, fy * 0.9, 61) - 0.5) * 0.02;
    stopsAt(SEA_STOPS, Math.min(nn, WATERLINE_ND - 0.01));
    out.kind = KIND_SAND;
  } else {
    if (calm()) grassCalm(fx, fy, n); // the levels show in the grass by how light it is (highAt)
    else {
      grassMain(fx, fy, n);
      // each level its own shade of the same grass
      if (L === LEV_L1) mixRgb([0, 0, 0], TERRAIN_LOOK.levelShadeL1);
      else if (L === LEV_L3) mixRgb(LIGHT, TERRAIN_LOOK.levelLightL3);
    }
    paintGround(fx, fy);
  }
  if (calm()) return true; // the cliff brush has drawn the edges
  const iy = Math.floor(cy);
  const ix = Math.floor(cx);
  if (C === CONN_STAIRS) {
    // stairs: earth steps, a dark riser at the foot of each tread
    out.r = P.dirt[0] + (P.dirtPebble[0] - P.dirt[0]) * 0.25;
    out.g = P.dirt[1] + (P.dirtPebble[1] - P.dirt[1]) * 0.25;
    out.b = P.dirt[2] + (P.dirtPebble[2] - P.dirt[2]) * 0.25;
    if (sub > 0.68) mixRgb(P.dirtRim, 0.85);
    else if (sub < 0.18) mixRgb(P.dirtPebble, 0.6);
    out.kind = KIND_DIRT;
    out.elev = 2;
  } else if (C === CONN_SLOPE) {
    // a slope: the levels run into each other in soft contour bands
    const bandRow = (iy + Math.floor(ix / 6)) % 3 === 0;
    if (out.kind !== KIND_SAND) mixRgb(P.grassDark, bandRow ? 0.2 : 0.05); // sand stays clean
    out.elev = 3;
  }
  const pass = C === CONN_STAIRS || C === CONN_SLOPE;
  // the plateau's lit rim on top of a face
  if (elevFace(elevNb(i, 0, 1)) === 0 && sub > 0.62) mixRgb(LIGHT, 0.3);
  const up = elevNb(i, 0, -1);
  // the shadow a face throws on the ground right below its foot
  const ku = elevFace(up);
  if (ku >= 0 && ku === elevFaceN(up) - 1 && sub < 0.55) {
    out.r *= 0.78;
    out.g *= 0.78;
    out.b *= 0.8;
  }
  // a ledge where the upper level lies to the south: a dark line, a light lip
  if (!pass && ku < 0 && elevLevel(up) && elevHeight(up) < h - 0.5) {
    if (sub < 0.24) mixRgb(P.rockDark, 0.9);
    else if (sub < 0.42) mixRgb(LIGHT, 0.3);
  }
  // the sides: a dark edge where the level beside is lower
  if (!pass)
    for (const dx of [-1, 1]) {
      const j = elevNb(i, dx, 0);
      const cj = elevConn(j);
      if (elevLevel(j) && elevFace(j) < 0 && cj !== CONN_STAIRS && cj !== CONN_SLOPE && elevHeight(j) < h - 0.5) mixRgb(P.rockDark, 0.55);
    }
  return true;
}

// ... on the new layout the cliff brush has worked out every block (cliffBrush.ts):
// rock, the light grass over it, stairs. false: ordinary ground here.
const hexRgb = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB;
const ROCKS = CLIFF_ROCKS.map(hexRgb), STEPS = CLIFF_STEPS.map(hexRgb), EDGE_GRASS = hexRgb(CLIFF_GRASS);
function sampleCliff(fx: number, fy: number, n: number): boolean {
  const m = cliffMark(cliffBlock(fx * TILE_CH, fy * TILE_LN));
  if (!m) return false;
  if (m >= CLIFF_STEP || m < CLIFF_RIM) {
    const c = m < CLIFF_RIM ? ROCKS[m - 1] : STEPS[m - CLIFF_STEP];
    out.r = c[0];
    out.g = c[1];
    out.b = c[2];
    out.kind = m < CLIFF_RIM ? KIND_ROCK : KIND_DIRT;
    out.elev = m < CLIFF_RIM ? 1 : 2;
    out.faceK = 1;
    return true;
  }
  grassCalm(fx, fy, n);
  if (m === CLIFF_CLIMB) mixInto(P.bushMid, 0.4);
  else {
    mixInto(P.meadow, 0.7);
    mixInto(EDGE_GRASS, m === CLIFF_RIM ? 0.3 : m === CLIFF_RIM_SOFT ? 0.13 : 0);
  }
  out.elev = 4;
  return true;
}

// ---- painted paths (pathBrush.ts, terrainStrokes.ts) ---------------------------
// Trodden earth on grass and sand: a light core, darker earth with small stones
// round it, and a broken rim where grass and earth mix. No outline.
function paintPath(fx: number, fy: number) {
  if (out.kind !== KIND_GRASS && out.kind !== KIND_MEADOW && out.kind !== KIND_BUSH && out.kind !== KIND_SAND && out.kind !== KIND_DIRT) return;
  if (out.elev === 1 || out.elev === 2) return;
  const cx = fx * TILE_CH, cy = fy * TILE_LN;
  const z = pathZone(cx, cy);
  if (!z) return;
  out.path = z;
  if (z === PATH_RIM) {
    mixInto(P.dirt, out.kind === KIND_SAND ? 0.16 : 0.4);
    return;
  }
  const g: RGB = [out.r, out.g, out.b];
  const v = 1 + (fbm(fx * 0.35, fy * 0.35, 701) - 0.5) * 0.09;
  const c = z === PATH_PAVE || z === PATH_PAVE_EDGE ? P.sandOuter : P.dirt;
  out.r = c[0] * v;
  out.g = c[1] * v;
  out.b = c[2] * v;
  if (z === PATH_CORE) mixInto(P.dirtPebble, 0.16 + 0.12 * vnoise(cx * 0.16, cy * 0.27, 703));
  else if (z === PATH_PAVE) mixInto(P.dirt, 0.18 + 0.2 * hash2(Math.floor(cx / 4), Math.floor((cy * WORLD_ASPECT) / 3)));
  else if (z === PATH_PAVE_EDGE) mixInto(P.dirtRim, 0.62);
  else {
    mixInto(P.dirtRim, 0.02 + 0.13 * vnoise(cx * 0.2, cy * 0.33, 705));
    // single small stones
    const p = hash2(Math.floor(cx) * 1.37 + 5, Math.floor(cy * WORLD_ASPECT) * 2.11);
    if (p > 0.965) mixInto(p > 0.985 ? P.dirtPebble : P.dirtRim, 0.5);
  }
  const t = z === PATH_DUST ? Math.max(0.35, pathThin(cx, cy)) : pathThin(cx, cy);
  if (t) mixInto(g, t);
  out.kind = KIND_DIRT;
  out.edge = 1;
}

// ---- painted ground (ground.ts) ----------------------------------------------
// Dirt, meadow and stone ground take over the grass where they are painted;
// the painted strength plus noise decides each cell, so every edge comes out
// ragged and dithered like the coast. `out.edge` runs 0 at the border → 1
// inside (the darker rim, the creeping grass). Stepping stones are crisp
// shapes with a darker rim. Land only (painted sand makes beach of grass), never water.
const mixInto = (c: RGB, t: number) => {
  out.r += (c[0] - out.r) * t;
  out.g += (c[1] - out.g) * t;
  out.b += (c[2] - out.b) * t;
};
function paintGround(fx: number, fy: number) {
  out.edge = 1;
  // the start map's paint covers the beach too (ground.ts paintsSand)
  const onSand = out.kind === KIND_SAND && groundPaintsSand();
  if (out.kind !== KIND_GRASS && out.kind !== KIND_BUSH && !onSand) return;
  const cx = Math.min(GROUND_W - 1, Math.floor(fx * TILE_CH));
  const cy = Math.min(GROUND_H - 1, Math.floor(fy * TILE_LN));
  const i = cy * GROUND_W + cx;
  const sl = slabAt(i);
  if (sl) {
    const v = 1 + (vnoise(fx * 2.4, fy * 2.4, 650) - 0.5) * 0.08;
    out.r = P.slab[0] * v;
    out.g = P.slab[1] * v;
    out.b = P.slab[2] * v;
    if (sl === 2) mixInto(P.slabRim, 0.85);
    // quieter stepping stones: pulled toward the path's earth
    mixInto(P.dirt, TERRAIN_LOOK.slabBlend);
    out.edge = sl === 2 ? 0 : 1;
    out.kind = KIND_SLAB;
    return;
  }
  const m = groundMat(i);
  if (!m) return;
  // broad wobble + finer fray + per-cell dither: organic, frayed borders
  const nz =
    vnoise(fx * 1.6, fy * 1.6, 600 + m) * 0.45 +
    vnoise(fx * 4.7, fy * 4.7, 610 + m) * 0.3 +
    hash2(fx * 13.7 + m, fy * 7.9) * 0.25;
  const eff = groundWgt(i) / 255 + (nz - 0.5) * 0.62;
  if (eff < 0.5) return;
  const edge = clamp01((eff - 0.5) / 0.16);
  out.edge = edge;
  const v = 1 + (fbm(fx * 0.35, fy * 0.35, 700 + m) - 0.5) * 0.14;
  if (m === MAT_GRASS) {
    // the island's own grass (its two greens, patchy), over sand or bushes
    const t = smooth(0.3, 0.72, vnoise(fx * 0.5, fy * 0.5, 31));
    out.r = (P.grassDark[0] + (P.grassLight[0] - P.grassDark[0]) * t) * v;
    out.g = (P.grassDark[1] + (P.grassLight[1] - P.grassDark[1]) * t) * v;
    out.b = (P.grassDark[2] + (P.grassLight[2] - P.grassDark[2]) * t) * v;
    out.patch = t;
    out.kind = KIND_GRASS;
  } else if (m === MAT_MEADOW) {
    // a lighter, sunnier grass, melting into the ground around it (on the game's map
    // that is part of the high ground's light green: highAt)
    if (!calm()) mixInto([P.meadow[0] * v, P.meadow[1] * v, P.meadow[2] * v], 0.35 + 0.5 * edge);
    out.kind = KIND_MEADOW;
  } else if (m === MAT_DIRT) {
    out.r = P.dirt[0] * v;
    out.g = P.dirt[1] * v;
    out.b = P.dirt[2] * v;
    mixInto(P.dirtRim, (1 - edge) * 0.85);
    out.kind = KIND_DIRT;
  } else if (m === MAT_STONE) {
    out.r = P.stoneGround[0] * v;
    out.g = P.stoneGround[1] * v;
    out.b = P.stoneGround[2] * v;
    mixInto(P.stoneGroundRim, (1 - edge) * 0.8);
    out.kind = KIND_STONEGROUND;  } else if (m === MAT_SAND) {
    // the coast's dry sand (as the baked beaches draw it), a little uneven
    stopsAt(SEA_STOPS, Math.min(SAND_START_ND + 0.014 + (vnoise(fx * 0.9, fy * 0.9, 61) - 0.5) * 0.02, WATERLINE_ND - 0.01));
    out.kind = KIND_SAND;
  }
}

// ---- where sand meets grass ---------------------------------------------------
// The two run into each other in soft contours, like a dune's edge: grass, a
// sunlit rim, straw, sand. The border swings in bays; small tufts stray out
// into the sand. Only the look changes: walking, the coast and the terraces
// stay as they are.
// SEAM: per colour block the distance to the other material, in blocks (+ in
// sand, - in grass), 0 = neither, too far away, or right by the water.
const SEAM_R = 10;
let SEAM: Float32Array | null = null;
// SHORE: + in sand: blocks to the water; - in water: blocks to the sand; 0 = further than SHORE_R
const SHORE_R = 9;
let SHORE: Float32Array | null = null;
// A full build keeps its samples, so the blocks aren't sampled twice
interface Kept { rgb: Float32Array; ndv: Float32Array; kind: Uint8Array }
let KEPT: Kept | null = null;
const blockJit = (bx: number, by: number) => hash2(bx * 0.377 + 19, by * 1.27 + 41);
const sampleBlock = (bx: number, by: number, bgH: number) =>
  sample((bx + 0.5) / TILE_CH, ((by + 0.5) / bgH) * (GROUND_H / TILE_LN), (blockJit(bx, by) - 0.5) * 0.012);
function buildSeam(bgW: number, bgH: number, x0 = 0, y0 = 0, x1 = bgW - 1, y1 = bgH - 1, keep: Kept | null = null) {
  SEAM ??= new Float32Array(bgW * bgH);
  SHORE ??= new Float32Array(bgW * bgH);
  // the materials in the window and a margin round it
  const ax = Math.max(0, x0 - SEAM_R), ay = Math.max(0, y0 - SEAM_R);
  const w = Math.min(bgW - 1, x1 + SEAM_R) - ax + 1, h = Math.min(bgH - 1, y1 + SEAM_R) - ay + 1;
  const FAR = 99;
  const type = new Uint8Array(w * h); // 1 grass · 2 sand
  const dg = new Float32Array(w * h).fill(FAR), ds = new Float32Array(w * h).fill(FAR), dw = new Float32Array(w * h).fill(FAR);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const bx = ax + x, by = ay + y;
      sampleBlock(bx, by, bgH);
      if (keep) {
        const k = (by * bgW + bx) * 3;
        keep.rgb[k] = out.r;
        keep.rgb[k + 1] = out.g;
        keep.rgb[k + 2] = out.b;
        keep.ndv[k / 3] = out.ndv;
        keep.kind[k / 3] = out.kind | (out.wet ? 128 : 0);
      }
      if (out.kind === KIND_WATER) dw[i] = 0;
      else if (out.elev === 1 || out.elev === 2 || out.elev === 4) continue; // rock, its edge and stairs stay crisp; slopes blend
      else if (out.kind === KIND_GRASS || out.kind === KIND_MEADOW) (type[i] = 1), (dg[i] = 0);
      else if (out.kind === KIND_SAND) (type[i] = 2), (ds[i] = 0);
    }
  // distances: one sweep down, one sweep up
  const D = Math.SQRT2;
  for (const d of [dg, ds, dw]) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (x) d[i] = Math.min(d[i], d[i - 1] + 1);
        if (y) d[i] = Math.min(d[i], d[i - w] + 1, x ? d[i - w - 1] + D : FAR, x < w - 1 ? d[i - w + 1] + D : FAR);
      }
    for (let y = h - 1; y >= 0; y--)
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        if (x < w - 1) d[i] = Math.min(d[i], d[i + 1] + 1);
        if (y < h - 1) d[i] = Math.min(d[i], d[i + w] + 1, x < w - 1 ? d[i + w + 1] + D : FAR, x ? d[i + w - 1] + D : FAR);
      }
  }
  // how thick the strip is that a block belongs to: the deepest spot near it
  const depth = (f: Float32Array, i: number) => {
    const x = i % w, y = (i - x) / w;
    let m = 0;
    for (let yy = Math.max(0, y - 3); yy <= Math.min(h - 1, y + 3); yy++)
      for (let xx = Math.max(0, x - 3); xx <= Math.min(w - 1, x + 3); xx++) if (type[yy * w + xx] === type[i]) m = Math.max(m, f[yy * w + xx]);
    return m;
  };
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = (y - ay) * w + x - ax;
      let d = type[i] === 2 ? dg[i] : type[i] === 1 ? -ds[i] : 0;
      if (Math.abs(d) > SEAM_R) d = 0;
      // a narrow sand path keeps its middle
      else if (d > 0 && d < 5) d += Math.max(0, 5.5 - depth(dg, i));
      // slivers of grass left between the beach and the water are beach
      const sliver = dw[i] <= 3 && d < 0 && depth(ds, i) < 3.5;
      if (dw[i] <= 3) d = sliver ? SEAM_R : 0;
      SEAM[y * bgW + x] = d;
      const c = type[i] === 2 || sliver ? dw[i] : dw[i] === 0 ? -ds[i] : 0;
      SHORE[y * bgW + x] = Math.abs(c) > SHORE_R ? 0 : c;
    }
}

// The clear edge of the game's map: where the line runs, in blocks from this
// one (+ in sand, - in grass, null: no edge near). Broad bows, and teeth like the
// tips of grass blades: two blocks wide, each its own length.
function seamLine(bx: number, by: number, bgW: number): number | null {
  const d = SEAM ? SEAM[by * bgW + bx] : 0;
  if (!d) return null;
  const i = Math.min(GROUND_H - 1, Math.floor((by + 0.5) / WORLD_ASPECT)) * GROUND_W + bx;
  const bow = (vnoise(bx * 0.075, by * 0.075, 431) - 0.5) * 2;
  const col = hash2(Math.floor((bx + (by >> 3)) / 2) * 1.93, 5) - 0.5, row = hash2(7, Math.floor((by + (bx >> 3)) / 2) * 2.17) - 0.5;
  const tooth = col * 1.1 + row * 0.7 + (vnoise(bx * 0.45, by * 0.45, 437) - 0.5) * 1.2;
  return d + bow * strokeParam('edge', 1, i) + tooth * strokeParam('edge', 0, i);
}
function clearSeam(bx: number, by: number, bgW: number, fx: number, fy: number) {
  const s = seamLine(bx, by, bgW);
  if (s === null) return;
  const i = Math.min(GROUND_H - 1, Math.floor((by + 0.5) / WORLD_ASPECT)) * GROUND_W + bx;
  const rim = strokeParam('edge', 2, i);
  if (s < 0) {
    if (out.kind === KIND_SAND) grassCalm(fx, fy, out.ndv);
    if (s > -1.15) mixInto(P.bushMid, 0.75 * rim);
    else if (s > -2.3) mixInto(P.bushMid, 0.22 * rim);
  } else {
    if (out.kind !== KIND_SAND) {
      stopsAt(SEA_STOPS, SAND_START_ND);
      out.kind = KIND_SAND;
    }
    if (s < 1) mixInto(P.sandDamp, 0.6 * rim); // the blades' little shade on the sand
  }
}
// ... for the editor's edge brush: a ground cell's distance (blocks) to the line
export function edgeDistance(cx: number, cy: number): number | null {
  if (cx < 0 || cy < 0 || cx >= GROUND_W || cy >= GROUND_H) return null;
  const F = terrainField();
  return seamLine(Math.floor(cx), Math.min(F.bgH - 1, Math.floor(cy * WORLD_ASPECT)), F.bgW);
}
// what the ground is at a cell (KIND_*), with the transitions
export function terrainKindAt(cx: number, cy: number): number {
  if (cx < 0 || cy < 0 || cx >= GROUND_W || cy >= GROUND_H) return KIND_WATER;
  return terrainField().kind[Math.floor(cy) * GROUND_W + Math.floor(cx)];
}

// The sampled spot (`out`), moved into the transition
function blendSeam(bx: number, by: number, bgW: number, fx: number, fy: number) {
  if (calm()) return clearSeam(bx, by, bgW, fx, fy);
  const d = SEAM ? SEAM[by * bgW + bx] : 0;
  if (!d) return;
  // the bays: the border swings a few blocks, more into the grass than into
  // the sand, so narrow sand paths stay whole; smaller waves on top of them
  const bay = (vnoise(bx * 0.09, by * 0.09, 431) - 0.5) * 2;
  const wave = (vnoise(bx * 0.27, by * 0.27, 437) - 0.5) * 2.6;
  const s = d + bay * (bay > 0 ? 7 : 3.5) + wave + (hash2(bx * 1.31 + 3, by * 0.77 + 9) - 0.5) * 0.7;
  // tufts: small clumps of the grass's rim out in the sand, fewer further out
  const tuft = vnoise(bx * 0.55, by * 0.55, 433) - smooth(0.5, 7, s) * 0.3;
  const onGrass = s < -0.6;
  if (onGrass && out.kind === KIND_SAND) grassMain(fx, fy, out.ndv);
  else if (!onGrass && out.kind !== KIND_SAND) {
    stopsAt(SEA_STOPS, SAND_START_ND);
    out.kind = KIND_SAND;
  }
  if (s < -3.4) return;
  if (s < -2) mixInto(P.seamLight, 0.4);
  else if (onGrass) mixInto(P.seamLight, 0.85);
  else if (s > 1.6 && tuft > 0.74) mixInto(P.seamLight, 0.75);
  else if (s < 0.8) mixInto(P.seamStraw, 0.95);
  else if (s < 2.2 || tuft > 0.68) mixInto(P.seamStraw, 0.5);
}

// Where the beach meets the water: the sand darkens in uneven bands toward the
// waterline (dry, damp, wet), a pale line of foam lies along the edge, and
// the sand shows through the first of the shallows.
function blendShore(bx: number, by: number, bgW: number) {
  if (out.kind === KIND_SAND) {
    // a soft grain over the whole beach: short wind ripples, single darker specks
    if (vnoise(bx * 0.22, by * 0.95, 449) > 0.76) mixInto(P.sandDamp, 0.22);
    else if (hash2(bx * 2.17 + 1, by * 1.63 + 5) > 0.975) mixInto(P.sandDamp, 0.45);
  }
  const c = SHORE ? SHORE[by * bgW + bx] : 0;
  if (!c) return;
  const wob = (vnoise(bx * 0.16, by * 0.16, 441) - 0.5) * 2.4 + (vnoise(bx * 0.5, by * 0.5, 443) - 0.5) * 1.2;
  if (c > 0 && out.kind === KIND_SAND) {
    const s = c + wob;
    if (s < 1.9) mixInto(P.sandShore, 0.95);
    else if (s < 3.4) mixInto(P.sandShore, 0.45), mixInto(P.sandDamp, 0.4);
    else if (s < 5) mixInto(P.sandDamp, 0.85);
    else if (s > 6 && s < 6.9) mixInto(P.sandDamp, 0.4); // an older high-water line
  } else if (c < 0 && out.kind === KIND_WATER) {
    const s = -c + wob * 0.5;
    if (-c < 1.5) mixInto(P.foam, vnoise(bx * 0.3, by * 0.3, 447) > 0.3 ? 0.75 : 0.35);
    else if (s < 2.6) mixInto(P.sand, 0.3);
    else if (s < 4.2) mixInto(P.sand, 0.14);
  }
}

// ---- glyph vocabulary ------------------------------------------------------

// The SAME density ramp the hand-made assets and crafted items are built from
// (craft/materials.ts RAMP_DEFAULT, from glyphify.py), light → heavy, so the
// ground reads as one art style with the house, player and items on top.
const RAMP = [...RAMP_DEFAULT.slice(1)]; // drop the leading space
export const GLYPHS = ['', ...RAMP, '∘', 'o', 'O', '"', "'", ',', 'v', '0', '8', 'x', '.', '`', '^', '/', '~', '—'];
// a glyph's index in GLYPHS (the field stores indices)
const GI = (ch: string): number => Math.max(0, GLYPHS.indexOf(ch));
// (the per-material glyph sets live in src/artDirection.ts TERRAIN_GLYPHS)

// ---- the field ---------------------------------------------------------------

export interface TerrainField {
  /** Background colour, RGBA, one pixel per SQUARE block (bgW x bgH, drawn stretched over the ground). */
  bg: Uint8ClampedArray;
  bgW: number;
  bgH: number;
  /** Per character cell (GROUND_W x GROUND_H): */
  ndv: Float32Array;
  kind: Uint8Array;
  glyph: Uint8Array;
  color: Uint32Array; // 0xRRGGBB
  /** 1 where every colour block under the cell is water: water glyphs and
   *  sparkles only go there, so none ever lands on a sand-coloured block */
  overWater: Uint8Array;
  /** 1 per colour block (bgW x bgH) drawn as water */
  blockWater: Uint8Array;
}

const pack = (r: number, g: number, b: number) =>
  (Math.max(0, Math.min(255, Math.round(r))) << 16) |
  (Math.max(0, Math.min(255, Math.round(g))) << 8) |
  Math.max(0, Math.min(255, Math.round(b)));

let FIELD: TerrainField | null = null;

// Forget everything derived from the structures' layout (the world editor
// calls this after moving things; see setLiveStructEnts in world.ts).
export function resetTerrainStructs(): void {
  STRUCT_MASK = null;
  AO_FIELD = null;
  GLYPH_MASK = null;
  BUSHES = null;
  HIGH = null;
  GRASSY = null;
  FIELD = null;
}

// A theme change (the world editor's Theme tab): new colours, same shapes
onThemeChange(() => {
  loadTerrainPalette();
  FIELD = null;
});

// ground rows per text line (font.ts WORLD_ASPECT)
const CELL_ASPECT = WORLD_ASPECT;

function computeCell(F: TerrainField, x: number, y: number) {
  const { ndv, kind, glyph, color } = F;
  const fy = (y + 0.5) / TILE_LN;
  const fx = (x + 0.5) / TILE_CH;
  const idx = y * GROUND_W + x;
  const h = hash2(x * 0.731, y * 1.37);
  const h2 = hash2(x * 1.913 + 7, y * 0.577 + 3);
  const h3 = hash2(x * 0.377 + 19, y * 2.11 + 41);
  sample(fx, fy, (h3 - 0.5) * 0.012);
  const gby = Math.floor((y + 0.5) * CELL_ASPECT);
  blendSeam(x, gby, F.bgW, fx, fy);
  blendShore(x, gby, F.bgW);
  ndv[idx] = out.ndv;
  kind[idx] = out.kind;

  // glyph + its colour. The ground is category A at its quietest (see
  // src/artDirection.ts TERRAIN_GLYPHS): each material gets a sparse share of
  // cells with ITS OWN glyphs (grass · /, stone and sand · : ∘, water · ~ ∘),
  // drawn a little lighter or toward a tint, never as a carpet. The glyphs
  // gather in loose clusters, so quiet stretches of plain colour stay between.
  let g = 0;
  let k = 0; // + lightens toward white, − darkens
  let tr = -1, tg = 0, tb = 0, m = 0; // optional tint toward a colour instead
  const land = out.kind !== KIND_WATER;
  const tex = vnoise(fx * 1.7, fy * 1.7, 201) * 0.6 + h * 0.4;
  // loose clusters: the density is pulled up inside them and down between
  const cluster = smooth(0.35, 0.72, vnoise(fx * 0.3, fy * 0.3, 91));
  const roll = hash2(x * 2.713 + 5, y * 0.931 + 17);
  const pick = (T: TerrainGlyphs, boost = 1) => {
    if (roll >= T.density * boost) return false;
    g = GI(T.glyphs[Math.floor(h2 * 97) % T.glyphs.length]);
    m = T.opacity * (0.85 + 0.3 * tex);
    return true;
  };
  const tint = (c: RGB) => {
    tr = c[0];
    tg = c[1];
    tb = c[2];
  };
  const TG = TERRAIN_GLYPHS;
  if (land && glyphMask()[idx]) {
    g = 0;
  } else if (out.kind === KIND_BUSH) {
    // foliage: a few soft marks, yellowing toward the sand edge
    const fringe = smooth(0.975, 1.01, out.ndv);
    if (pick(TG.bush)) {
      const lit = h2 * h2;
      const c: RGB = [0, 1, 2].map((i) => P.foliageGlyphDark[i] + (P.foliageGlyph[i] - P.foliageGlyphDark[i]) * lit) as RGB;
      tint([0, 1, 2].map((i) => c[i] + (P.fringeGlyph[i] - c[i]) * fringe) as RGB);
    }
  } else if (out.kind === KIND_DIRT) {
    // paths stay quieter than what they lead to: rare crumbs, more of them beside the trodden middle
    if (out.path === PATH_PAVE || out.path === PATH_PAVE_EDGE) g = 0;
    else if (pick(TG.dirt, !out.path ? 1 : out.path === PATH_CORE ? 0.4 : 6)) tint(h2 < 0.6 ? P.dirtPebble : P.dirtRim);
  } else if (out.kind === KIND_MEADOW) {
    if (pick(TG.meadow, 0.4 + 1.6 * cluster)) tint(P.meadowGlyph);
  } else if (out.kind === KIND_STONEGROUND) {
    if (pick(TG.stoneGround)) tint(P.stoneGroundGlyph);
  } else if (out.kind === KIND_SLAB) {
    // smooth flat stone: a rare speck, nothing on the rim
    if (out.edge > 0 && pick(TG.slab)) tint(P.slabGlyph);
  } else if (out.kind === KIND_GRASS) {
    // The island's own grass texture stays as it was: blades (v , ' `) on a
    // sparse share of cells, lighter tufts gathered over the darker patches,
    // a little thicker toward the coast (artDirection.ts TERRAIN_GLYPHS.grass)
    const T = TG.grass;
    const rim = smooth(0.74, 0.97, out.ndv);
    const inland = 1 - smooth(0.8, 0.9, out.ndv);
    const tuftP = 0.3 * (1 - smooth(0.25, 0.6, out.patch)) * cluster * inland;
    if (roll < T.density) {
      if (h2 >= tuftP) {
        g = GI(T.glyphs[Math.floor(h2 * 97) % T.glyphs.length]);
        const fringe = smooth(0.965, 1.005, out.ndv);
        tint([0, 1, 2].map((i) => P.foliageGlyph[i] + (P.fringeGlyph[i] - P.foliageGlyph[i]) * fringe) as RGB);
        m = rim > 0.2 ? 0.4 + 0.5 * rim : 0.25;
      } else {
        g = GI(T.glyphs[Math.floor(h * 89) % T.glyphs.length]);
        tint(P.grassGlyph);
        m = T.opacity + 0.3 * tex;
      }
    }
  } else if (out.kind === KIND_ROCK) {
    if (pick(TG.rock)) tint(P.rockGlyph);
  } else if (out.kind === KIND_SAND) {
    const stones = vnoise(fx * 0.8, fy * 0.8, 313);
    const shore = SHORE ? SHORE[gby * F.bgW + x] : 0;
    const nearRim = 1 - smooth(1.015, 1.045, out.ndv);
    if (stones > 0.9 && out.ndv < 1.045 && roll < TG.sand.density * 3) {
      // a beach stone now and then
      g = GI('∘');
      tint(h2 > 0.5 ? P.stoneLight : P.stone);
      m = 0.7;
    } else if (shore > 4 && roll > 0.988) {
      // a small shell above the wet sand
      g = GI('∘');
      tint(h2 > 0.45 ? P.shellPink : P.shellBlue);
      m = 1;
    } else if (pick(TG.sand, 2.5 + 4 * cluster)) {
      tint([0, 1, 2].map((i) => P.sandGlyph[i] + (P.fringeGlyph[i] - P.sandGlyph[i]) * nearRim) as RGB);
      m += 0.15 * nearRim;
    }
  } else {
    // the sea: calm broad areas without any mark, a soft drift of marks in
    // slow bands elsewhere (the movement), a little brighter in the shallows
    const shallow = out.ndv < 1.25;
    const band = vnoise(fx * 0.22, fy * 0.6, 9);
    const bright = vnoise(fx * 0.18, fy * 0.18, 5);
    if (pick(TG.water, smooth(0.42, 0.62, band) * (shallow ? 1.2 : 1))) {
      tint(P.waterGlyph);
      m = TG.water.opacity * (shallow ? 1.25 : 1) + 0.08 * smooth(0.5, 0.8, bright);
    }
  }
  // the terraces: strata marks on the rock faces, none on the stairs
  if (out.elev === 1) {
    g = 0;
    tr = -1;
    if (out.faceK > 0 && hash2(x * 0.913 + 3, y * 1.71) < 0.3) {
      g = GI(h2 < 0.5 ? '=' : '—');
      tint(P.rockGlyph);
      m = 0.35;
    }
  } else if (out.elev === 2 || out.elev === 4) {
    g = 0;
    tr = -1;
  }
  // in the shade around an object: no glyphs, only the darker ground
  const aoS = land && out.kind !== KIND_ROCK && groundShadow() > 0 ? aoStep(x, Math.floor((y + 0.5) * CELL_ASPECT)) : 0;
  if (aoS) g = 0;
  if (tr < 0 && g) {
    tr = k >= 0 ? 255 : 0;
    tg = tr;
    tb = tr;
    m = Math.abs(k);
  }
  glyph[idx] = g;
  color[idx] = g
    ? pack(out.r + (tr - out.r) * m, out.g + (tg - out.g) * m, out.b + (tb - out.b) * m)
    : 0;
}

function computeBlock(F: TerrainField, blockWater: Uint8Array | null, bx: number, by: number) {
  const { bg, bgW, bgH } = F;
  const fy = ((by + 0.5) / bgH) * (GROUND_H / TILE_LN);
  const fx = (bx + 0.5) / TILE_CH;
  const h3 = blockJit(bx, by);
  if (KEPT) {
    const i = by * bgW + bx;
    out.r = KEPT.rgb[i * 3];
    out.g = KEPT.rgb[i * 3 + 1];
    out.b = KEPT.rgb[i * 3 + 2];
    out.ndv = KEPT.ndv[i];
    out.kind = KEPT.kind[i] & 127;
    out.wet = KEPT.kind[i] > 127;
  } else sampleBlock(bx, by, bgH);
  blendSeam(bx, by, bgW, fx, fy);
  blendShore(bx, by, bgW);
  const v = (h3 - 0.5) * 2 * TERRAIN_LOOK.blockJitter;
  if (blockWater) blockWater[by * bgW + bx] = out.kind === KIND_WATER || out.wet ? 1 : 0;
  const k4 = (by * bgW + bx) * 4;
  // the shade around objects: steps of the ground's own colour, darker
  let sh = out.kind === KIND_WATER || out.kind === KIND_ROCK ? 1 : 1 - aoStep(bx, by) * AO.dark * groundShadow();
  // a cliff's shadow on the ground at its foot
  if (calm() && out.kind !== KIND_WATER && elevationOn()) sh *= 1 - cliffShade(cliffBlock(bx, (by + 0.5) / WORLD_ASPECT));
  bg[k4] = (out.r + v) * sh;
  bg[k4 + 1] = (out.g + v) * sh;
  bg[k4 + 2] = (out.b + v * 0.8) * sh;
  bg[k4 + 3] = 255;
}

export function terrainField(): TerrainField {
  if (FIELD) return FIELD;
  const n = GROUND_W * GROUND_H;
  const bgW = GROUND_W;
  const bgH = Math.round(GROUND_H * CELL_ASPECT);
  const F: TerrainField = {
    bg: new Uint8ClampedArray(bgW * bgH * 4),
    bgW,
    bgH,
    ndv: new Float32Array(n),
    kind: new Uint8Array(n),
    glyph: new Uint8Array(n),
    color: new Uint32Array(n),
    overWater: new Uint8Array(n),
    blockWater: new Uint8Array(bgW * bgH),
  };
  const { kind, glyph } = F;
  const kept: Kept = { rgb: new Float32Array(bgW * bgH * 3), ndv: new Float32Array(bgW * bgH), kind: new Uint8Array(bgW * bgH) };
  buildSeam(bgW, bgH, 0, 0, bgW - 1, bgH - 1, kept);
  for (let y = 0; y < GROUND_H; y++) for (let x = 0; x < GROUND_W; x++) computeCell(F, x, y);
  // Mosaic: its own grid of SQUARE blocks, WORLD_ASPECT (5/3) rows per
  // character row, so each block is one cell wide and one cell-width tall
  // instead of one tall rectangle per cell. Same colour field, sampled at the block centres, each
  // block slightly varied like a painted tile.
  const { blockWater } = F;
  KEPT = kept;
  for (let by = 0; by < bgH; by++) for (let bx = 0; bx < bgW; bx++) computeBlock(F, blockWater, bx, by);
  KEPT = null;
  // A cell is ~1.67 blocks tall: it may straddle the sand/water edge of the
  // colour layer even when its own centre is water. Such cells keep no water
  // glyph (it would sit on sand, very visible zoomed in or far out).
  const { overWater } = F;
  for (let y = 0; y < GROUND_H; y++) {
    const by0 = Math.floor(y * CELL_ASPECT);
    const by1 = Math.min(bgH - 1, Math.ceil((y + 1) * CELL_ASPECT) - 1);
    for (let x = 0; x < GROUND_W; x++) {
      const i = y * GROUND_W + x;
      if (kind[i] !== KIND_WATER) continue;
      let ok = 1;
      for (let by = by0; by <= by1 && ok; by++) {
        for (let bx = Math.max(0, x - 1); bx <= Math.min(bgW - 1, x + 1); bx++) {
          if (!blockWater[by * bgW + bx]) {
            ok = 0;
            break;
          }
        }
      }
      overWater[i] = ok;
      if (!ok) glyph[i] = 0;
    }
  }
  FIELD = F;
  return FIELD;
}

// Is the rectangle [cx0, cx1) x [cy0, cy1) (world ch / em) drawn as water
// all over, with no sand-coloured block anywhere under it? What a boat keeps
// to: its drawn hull never touches the beach.
export function rectOverWater(cx0: number, cy0: number, cx1: number, cy1: number): boolean {
  const F = terrainField();
  const ky = F.bgH / GROUND_H; // blocks per em
  const bx0 = Math.max(0, Math.floor(cx0));
  const bx1 = Math.min(F.bgW - 1, Math.ceil(cx1) - 1);
  const by0 = Math.max(0, Math.floor(cy0 * ky));
  const by1 = Math.min(F.bgH - 1, Math.ceil(cy1 * ky) - 1);
  for (let by = by0; by <= by1; by++)
    for (let bx = bx0; bx <= bx1; bx++) if (!F.blockWater[by * F.bgW + bx]) return false;
  return true;
}

// Repaint the cells (and their colour blocks) in [x0..x1] x [y0..y1] after a
// ground-paint stroke, without rebuilding the whole map; TerrainCanvas
// redraws just that part. Painting never touches water, so overWater stays.
const regionListeners = new Set<(x0: number, y0: number, x1: number, y1: number) => void>();
export function onTerrainRegion(fn: (x0: number, y0: number, x1: number, y1: number) => void): () => void {
  regionListeners.add(fn);
  return () => regionListeners.delete(fn);
}
function updateTerrainRegion(x0: number, y0: number, x1: number, y1: number) {
  HIGH = null;
  const F = FIELD;
  if (!F) return; // not built yet: the first build reads the paint anyway
  // the sand/grass transition reaches a little past the stroke
  x0 = Math.max(0, x0 - SEAM_R);
  x1 = Math.min(GROUND_W - 1, x1 + SEAM_R);
  y0 = Math.max(0, y0 - SEAM_R);
  y1 = Math.min(GROUND_H - 1, y1 + SEAM_R);
  const by0 = Math.max(0, Math.floor(y0 * CELL_ASPECT) - 1);
  const by1 = Math.min(F.bgH - 1, Math.ceil((y1 + 1) * CELL_ASPECT) + 1);
  buildSeam(F.bgW, F.bgH, x0, by0, x1, by1);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      computeCell(F, x, y);
      const i = y * GROUND_W + x;
      if (F.kind[i] === KIND_WATER && !F.overWater[i]) F.glyph[i] = 0; // as the full build decided
    }
  for (let by = by0; by <= by1; by++) for (let bx = x0; bx <= x1; bx++) computeBlock(F, null, bx, by);
  for (const fn of [...regionListeners]) fn(x0, y0, x1, y1);
}
// (the high ground's light green reaches past what changed: half the widest transition round there)
function updateWide(x0: number, y0: number, x1: number, y1: number) {
  let W = 0;
  for (let y = Math.max(0, y0 - 12); y <= Math.min(GROUND_H - 1, y1 + 12); y += 2)
    for (let x = Math.max(0, x0 - 24); x <= Math.min(GROUND_W - 1, x1 + 24); x += 2) W = Math.max(W, strokeParam('height', 0, y * GROUND_W + x));
  const r = calm() ? W / 2 + 1.6 : 0;
  updateTerrainRegion(x0 - Math.ceil(r * TILE_CH), y0 - Math.ceil(r * TILE_LN), x1 + Math.ceil(r * TILE_CH), y1 + Math.ceil(r * TILE_LN));
}
onGroundEdit(updateWide);
onElevationEdit(updateWide);
onStrokeEdit(updateTerrainRegion);
// The island's painted shape changed (the start map, ground.ts land): the
// coast moved, so everything derived from it is rebuilt and the whole map
// redrawn (TerrainCanvas repaints what onTerrainRegion reports).
export function terrainLandChanged(): void {
  resetTerrainStructs();
  for (const fn of [...regionListeners]) fn(0, 0, GROUND_W - 1, GROUND_H - 1);
}
onLandEdit(terrainLandChanged);

// ---- animated water: caustics + shore foam ----------------------------------

// no ' or ` — stacked on consecutive lines they read as vertical bars
// small round marks only: ○/◇ fall back to odd shapes in some fonts, and
// ~ on consecutive cells joins into horizontal stripes
// the water's own vocabulary (artDirection.ts MATERIAL_GLYPHS.water: · ~ ∘)
export const CAUSTIC_GLYPHS = [['·'], ['·', '∘'], ['∘', '·'], ['∘', '~']];
// calmer glints: lower opacity, sparser (artDirection.ts TERRAIN_LOOK)
export const CAUSTIC_ALPHA = TERRAIN_LOOK.causticAlpha;

// Same drifting two-field noise as the previous DOM ocean (world.ts
// OCEAN_CFG), restricted to cells inside [x0,x1)×[y0,y1).
export function forEachCaustic(
  t: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  cb: (x: number, y: number, tier: number, glyph: string) => void,
  extraThreshold = 0, // raises the threshold: fewer glints (shoreWater.ts cDensity)
) {
  const f = terrainField();
  const { cellX, cellY, driftX, driftY, threshold, band, cuts } = OCEAN_CFG;
  const dx = t * driftX;
  const dy = t * driftY;
  for (let y = Math.max(0, y0); y < Math.min(GROUND_H, y1); y++) {
    const ny = y * cellY;
    for (let x = Math.max(0, x0); x < Math.min(GROUND_W, x1); x++) {
      const ndv = f.ndv[y * GROUND_W + x];
      if (ndv < 1.12) continue; // keep the shallows calm, foam lives there
      if (!f.overWater[y * GROUND_W + x]) continue; // never over a sand-coloured block
      if (f.kind[y * GROUND_W + x] === KIND_ROCK) continue;
      const nx = x * cellX;
      const v = vnoise(nx + dx, ny + dy, 11) * 0.65 + vnoise(nx * 1.7 + dx * 1.445, ny * 1.7 + dy * 1.445, 23) * 0.55;
      const field = vnoise(nx * 0.22 + dx * 0.15, ny * 0.22 + dy * 0.15, 501);
      const th = threshold + TERRAIN_LOOK.causticSparsity + extraThreshold + (field - 0.5) * 0.08; // sparser than before: texture, not a carpet
      if (v <= th) continue;
      const u = (v - th) / band;
      let tier = cuts.length;
      for (let k = 0; k < cuts.length; k++) {
        if (u < cuts[k]) {
          tier = k;
          break;
        }
      }
      if (tier === cuts.length && vnoise(nx * 0.09 + dx * 0.3, ny * 0.09 + dy * 0.3, 777) < 0.76) tier--;
      // fade in across the shallows so the light doesn't start on a line
      if (ndv < 1.2 && hash2(x, y) > (ndv - 1.12) / 0.08) continue;
      const set = CAUSTIC_GLYPHS[tier];
      cb(x, y, tier, set[Math.floor(vnoise(nx * 4 + dx, ny * 4 + dy, 31) * set.length) % set.length]);
    }
  }
}

// The shore (swash, foam, wet sand, swell crests) lives in shoreWater.ts.
