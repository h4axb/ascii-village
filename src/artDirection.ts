// ---------------------------------------------------------------------------
// ART DIRECTION — the world's visual hierarchy as shared tokens.
//
// "Texture communicates material. Colour communicates importance. Shape
// communicates identity. Graphical accents communicate interaction."
// (docs/ArtStyleGuide.md §0, the environmental art direction)
//
// Every world object belongs to one of three visual categories:
//   A  environment  terrain, grass tufts, stones, bushes, static fences, water:
//                   low contrast, sparse and subtle glyphs, big calm clusters
//   B  functional   house, palms, gates, shop, benches, signs: moderate
//                   structure, controlled glyphs, a flat graphical component
//                   (door, latch) where the player interacts
//   C  collectible  flowers, dates, coconuts, crops: flat graphical shapes,
//                   NO glyphs, 1–3 tones, the strongest colour contrast
// The player stands above all three (its own sprite, untouched here).
//
// Glyphs are a secondary material texture, not the main source of detail:
// the colour clusters carry the form, and every asset must still read with
// its glyph layer off. The renderer (ColoredSprite.tsx renderSolid) and the
// terrain (terrain.ts computeCell) read the parameters below instead of
// per-asset hacks; a new asset only picks its category (and a material).
// ---------------------------------------------------------------------------

export type VisualCategory = 'A' | 'B' | 'C';
export type Material = 'wood' | 'stone' | 'foliage' | 'water' | 'fabric' | 'paint' | 'collectible';

// Material glyph vocabulary, light → heavy. A material never uses glyphs
// outside its own set; `variation` decides how many of them it may use.
export const MATERIAL_GLYPHS: Record<Material, string[]> = {
  wood: ['·', '—', '='], // horizontal grain
  stone: ['·', ':', '∘'], // irregular surface
  foliage: ['·', '/', '+'], // subtle organic texture
  water: ['·', '~', '∘'], // gentle movement
  fabric: ['·', '+', '×'], // fine weave
  paint: ['·'], // painted surfaces: minimal
  collectible: [], // never textured
};

// The separate texture parameters (all 0..1 unless noted). Visual complexity
// is set per category/asset, never derived from the asset's size.
export interface GlyphParams {
  // structural complexity: how strongly neighbouring tones merge into larger
  // clusters and lone cells are absorbed (0 = as drawn … 1 = strongest)
  structure: number;
  // glyph density: share of textured cells that keep a glyph
  density: number;
  // glyph opacity: how far the glyph's tone steps away from its cell's
  // surface (0 = invisible … 1 = a full tone lighter on dark surfaces,
  // darker on light ones) — the glyph-vs-surface contrast
  opacity: number;
  // glyph size relative to the cell (1 = as drawn)
  size: number;
  // glyph variation: how many glyphs of the material's set may be used (1–3)
  variation: number;
  // colour contrast: how much darker a cell's backing is than its colour
  // (ColoredSprite's `shade`); lower = calmer, flatter clusters
  contrast: number;
  // texture coverage: share of the surface (in broad patches, not per cell)
  // that may carry texture at all — the rest stays completely untextured
  coverage: number;
}

export const CATEGORY_GLYPHS: Record<VisualCategory, GlyphParams> = {
  A: { structure: 0.5, density: 0.4, opacity: 0.4, size: 0.85, variation: 2, contrast: 0.22, coverage: 0.55 },
  B: { structure: 0.5, density: 0.55, opacity: 0.5, size: 0.9, variation: 2, contrast: 0.18, coverage: 0.7 },
  C: { structure: 0, density: 0, opacity: 0, size: 1, variation: 0, contrast: 0, coverage: 0 },
};

// A rectangle of sprite cells (x, y = top-left cell; w × h cells)
export interface CellRect {
  x: number;
  y: number;
  w: number;
  h: number;
}
// A flat graphical accent: the interaction point (a door handle, a latch)
export interface Accent extends CellRect {
  c: string; // hex
}

export interface AssetLook {
  category: VisualCategory;
  // a fixed material for the whole sprite; absent = per cell from its colour
  // (materialOf below: browns → wood, greens → foliage, greys → stone, ...)
  material?: Material;
  glyph: GlyphParams;
  // the graphical interactive component: cells drawn flat (no glyph, their
  // clean colour), separate from the textured body
  flat?: CellRect[];
  accents?: Accent[];
}

// Interaction accent colours (the brief's "interactive and character accents")
export const ACCENT = {
  handle: '#f3c76b', // ochre / golden door handle and latch
  handleShade: '#d9a24a',
};

const look = (category: VisualCategory, over: Partial<GlyphParams> = {}, extra: Partial<AssetLook> = {}): AssetLook => ({
  category,
  glyph: { ...CATEGORY_GLYPHS[category], ...over },
  ...extra,
});

// Relative targets (0–5) from the art direction, as a design guideline:
//   asset          structure  glyph  contrast
//   player             4        3       5
//   house              3        2       3
//   palm               3        2       3
//   gate               2        1       4
//   static fence       2        1       2
//   stone              2        2       2
//   flowers, fruit     1        0       4
//   grass, terrain     1        1       1
//   ocean              1        1       1
// Below: what that means for the renderer's parameters, per world kind.
export const KIND_LOOK: Record<string, AssetLook> = {
  // House: the landmark. Roof tiles and timber merge into larger clusters,
  // glyphs calm and sparse; the blue double door is the clearest component:
  // flat, untextured, with an ochre handle (cells in src/data/house.json).
  house: look(
    'B',
    { structure: 0.55, density: 0.45, opacity: 0.4, contrast: 0.1, coverage: 0.6 },
    {
      flat: [{ x: 45, y: 28, w: 16, h: 14 }],
      accents: [{ x: 51, y: 35, w: 2, h: 3, c: ACCENT.handle }],
    },
  ),
  // Shop: as tall as the house (scripts/data/shop-recolor.gen.py), slate,
  // wood and leaves calm; its front door is the flat interaction point with
  // the same ochre handle as the house (cells in src/data/shop.json).
  shop: look(
    'B',
    { structure: 0.6, density: 0.5, opacity: 0.42, contrast: 0.24 },
    {
      flat: [{ x: 23, y: 31, w: 20, h: 14 }],
      accents: [{ x: 38, y: 37, w: 2, h: 3, c: ACCENT.handle }],
    },
  ),
  // Palm: leaf shading in larger clusters, a calmer trunk; the dates ('●')
  // are collectible and stay flat and untouched.
  palm: look('B', { structure: 0.55, density: 0.5, opacity: 0.48, contrast: 0.2, coverage: 0.75 }, { material: 'foliage' }),
  // the gate: flat leaves already (interactive), glyphs only on its posts
  gate: look('B', { structure: 0.3, density: 0.25, opacity: 0.35, contrast: 0.16, variation: 1 }, { material: 'wood' }),
  bench: look('B', { structure: 0.6, density: 0.45, opacity: 0.4, contrast: 0.22 }, { material: 'wood' }),
  bridge: look('A', { structure: 0.6, density: 0.4, opacity: 0.35, contrast: 0.18 }, { material: 'wood' }),
  // static fence: subordinate to its gate — one grain glyph, low contrast
  fence: look('A', { structure: 0.3, density: 0.3, opacity: 0.3, contrast: 0.14, variation: 1 }, { material: 'wood' }),
  // stones, bushes and the glyph ponds' shores (the editor's 'boulder' kind)
  boulder: look('A', { structure: 0.6, density: 0.38, opacity: 0.35 }),
  grasshalm: look('A', { structure: 0.3, density: 0.3, opacity: 0.3, contrast: 0.1, variation: 2 }, { material: 'foliage' }),
  decor: look('A', { structure: 0.4, density: 0.45, opacity: 0.35, contrast: 0.16 }),
  gardenbed: look('B', { structure: 0.5, density: 0.5, opacity: 0.42, contrast: 0.22 }),
  // collectibles: flat, no glyphs (they also never reach the texture pass)
  date: look('C'),
  flowerplus: look('C'),
};

// The look a world object is drawn with, by its kind (and asset slug)
export function assetLook(kind: string, slug?: string): AssetLook | undefined {
  if (slug && SLUG_LOOK[slug]) return SLUG_LOOK[slug];
  return KIND_LOOK[kind];
}
// per-asset exceptions (by slug) over the kind's look
export const SLUG_LOOK: Record<string, AssetLook> = {
  // its paving's tones lie close together: none of them merged
  'stone-bridge': look('A', { structure: 0, density: 0, opacity: 0, contrast: 0 }, { material: 'stone' }),
  // flat stones by the bridge, in the river and on its bank: plain, no glyphs
  'river-stones-1': look('A', { structure: 0, density: 0, opacity: 0, contrast: 0 }, { material: 'stone' }),
  'river-stones-2': look('A', { structure: 0, density: 0, opacity: 0, contrast: 0 }, { material: 'stone' }),
  'shore-stones-1': look('A', { structure: 0, density: 0, opacity: 0, contrast: 0 }, { material: 'stone' }),
  'shore-stones-2': look('A', { structure: 0, density: 0, opacity: 0, contrast: 0 }, { material: 'stone' }),
};

// ---- the terrain ------------------------------------------------------------
// The ground and the sea are category A at its quietest (targets 1/1/1). Per
// terrain material: the share of cells with a glyph (density), how far the
// glyph moves from the ground colour toward its tint (opacity), and the
// material's glyphs. terrain.ts reads these; colour hierarchy below.
export interface TerrainGlyphs {
  density: number;
  opacity: number;
  glyphs: string[];
}
export const TERRAIN_GLYPHS: Record<'grass' | 'meadow' | 'bush' | 'dirt' | 'stoneGround' | 'slab' | 'rock' | 'sand' | 'water', TerrainGlyphs> = {
  // the island's grass: its own blades, only 'v' and "'" (the ',' and '`'
  // read as slashes in the game font, so they're out)
  grass: { density: 0.02, opacity: 0.62, glyphs: ['v', "'", 'v', "'", 'v'] },
  // the lighter grass patches: the same blades as the grass, no '/'
  meadow: { density: 0.02, opacity: 0.34, glyphs: ['v', "'"] },
  bush: { density: 0.02, opacity: 0.55, glyphs: ['·', '/', '+'] },
  dirt: { density: 0.012, opacity: 0.32, glyphs: ['·', ':'] },
  stoneGround: { density: 0.02, opacity: 0.3, glyphs: ['·', ':', '∘'] },
  slab: { density: 0.02, opacity: 0.4, glyphs: ['·'] },
  rock: { density: 0.016, opacity: 0.35, glyphs: ['·', ':', '∘'] },
  sand: { density: 0.016, opacity: 0.32, glyphs: ['·', ':', '∘'] },
  // the sea: no longer a dot on every cell — sparse, in calm broad bands
  water: { density: 0.2, opacity: 0.22, glyphs: ['·', '·', '~', '∘'] },
};

// Ground and sea composition: calmer, larger colour areas
export const TERRAIN_LOOK = {
  // grass patches: how far the light/dark patches pull from the base green
  // (1 = as before) and their size (lower = larger patches)
  grassPatchContrast: 0.55,
  grassPatchFreq: 0.055,
  // per-block colour jitter of the ground mosaic (was ±5)
  blockJitter: 3,
  // the cliffs' strata: contrast of their bands (1 = as before)
  rockContrast: 0.6,
  // the terraces (elevation.ts): L1's grass a touch darker, L3's lighter
  levelShadeL1: 0.08,
  levelLightL3: 0.1,
  // (the new layout, layout.ts) where high, light green ground runs into the middle green below it (terrain.ts highAt):
  // width (tiles) of the transition, how much lighter the high ground is (0 … 1 of the
  // meadow's colour), how broken its few steps are. The Brushes tab paints other values.
  height: { width: 5, contrast: 0.34, grain: 0.5 },
  // (the new layout) where grass meets sand (terrain.ts clearSeam): the teeth of the line, how far it swings
  // in broad bows (both in ground blocks), and the strength of the thin darker rim
  edge: { teeth: 1.5, sway: 2.2, rim: 0.6 },
  // stepping stones in the paths: pulled toward the dirt around them
  slabBlend: 0.45,
  // the sea's slow light/dark drift (was ±11 %)
  seaDrift: 0.12,
  // plain ground (no glyphs) round interaction points, in characters
  quietMargin: 3,
  // caustic glints: opacity per tier, and how sparse they are (+ threshold)
  causticAlpha: [0.1, 0.16, 0.24, 0.42],
  causticSparsity: 0.42,
};

// The cliff brush (the new layout: cliffBrush.ts, elevation.ts), all in ground
// blocks: how high its wall is, how wide at the sides, over how many blocks it
// runs out towards a slope, how far its outline swings in broad coves and in
// small ones. Its rock: five close tones of taupe, dark → light; its stairs,
// paler stone: a tread and its joints, a front, and both in the cut's shadow; the light grass on its edge.
export const CLIFF_LOOK = { height: 7, side: 3, taper: 22, sway: 2.4, ripple: 0.7 };
export const CLIFF_ROCKS = ['#75644f', '#87755d', '#98866b', '#a59377', '#b19e7f'];
export const CLIFF_STEPS = ['#e6d3ab', '#cbb48c', '#7f6b54', '#b09b78', '#5f4f40'];
export const CLIFF_GRASS = '#eaf0a0';
// The path brush (pathBrush.ts): how much each edge swings (share of the width),
// its small bumps and its darker zone (blocks), how often grass grows into it
export const PATH_LOOK = { vary: 0.12, bumps: 0.9, tufts: 0.55, soil: 1.5 };

// Colour hierarchy (the existing palette, redistributed by function):
//   background   #AFC765 #7EA15B #8FD7D8 #58B9C8 #C9D77A   (terrain, grass, water)
//   structure    #C67B53 #EFDDC8 #9F6B4C #88A257 #4F7F6E   (house, fences, palms, stones)
//   accents      #EE4E4E #FF7164 #F3C76B #F09AB5 #A98BC0   (player, collectibles, handles)
export const COLOUR_HIERARCHY = {
  background: ['#AFC765', '#7EA15B', '#8FD7D8', '#58B9C8', '#C9D77A'],
  structure: ['#C67B53', '#EFDDC8', '#9F6B4C', '#88A257', '#4F7F6E'],
  accent: ['#EE4E4E', '#FF7164', '#F3C76B', '#F09AB5', '#A98BC0'],
};

// ---- helpers the renderer uses ----------------------------------------------
type RGB = [number, number, number];
const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = ([r, g, b]: RGB) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mixHex = (a: string, b: string, t: number): string => {
  const x = rgb(a), y = rgb(b);
  return hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
};

// A glyph's tone on a surface: a step lighter on dark surfaces, darker on
// light ones (never black, never an outline), `amount` 0..1
export function glyphTone(surface: string, amount: number): string {
  const [r, g, b] = rgb(surface);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const t = 0.32 * amount;
  return lum > 0.6 ? hex([r * (1 - t), g * (1 - t), b * (1 - t)]) : mixHex(surface, '#ffffff', t);
}

// A cell's material from its colour (when the asset sets none)
export function materialOf(h: string): Material {
  const [r, g, b] = rgb(h).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  let hue = 0;
  if (max !== min) {
    if (max === r) hue = 60 * (((g - b) / (max - min)) % 6);
    else if (max === g) hue = 60 * ((b - r) / (max - min) + 2);
    else hue = 60 * ((r - g) / (max - min) + 4);
  }
  if (hue < 0) hue += 360;
  if (s < 0.16) return l > 0.62 ? 'paint' : 'stone';
  if (hue >= 70 && hue < 170) return 'foliage';
  if (hue >= 170 && hue < 260) return 'paint'; // glass, painted wood
  if (l > 0.8) return 'paint';
  return 'wood';
}

// How much "ink" a glyph carries: 0 light, 1 mid, 2 heavy
const LIGHT = new Set([...'·.,\'`-_:∘◦']);
const MID = new Set([...'+=~|/\\¦()^ox×v¬—<>']);
export const inkOf = (ch: string): number => (LIGHT.has(ch) ? 0 : MID.has(ch) ? 1 : 2);

// the glyph a material uses for a cell drawn with `ch`
export function materialGlyph(material: Material, ch: string, variation: number): string {
  const set = MATERIAL_GLYPHS[material];
  if (!set.length) return ' ';
  const n = Math.max(1, Math.min(set.length, Math.round(variation)));
  return set[Math.min(n - 1, inkOf(ch))];
}

// a stable 0..1 per cell
export function cellHash(x: number, y: number, s = 0): number {
  let h = Math.imul(x + 0x9e37 + s * 131, 0x27d4eb2d) ^ Math.imul(y + 0x7f4a, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// broad patches (about 6 × 3 cells) for texture coverage: 0..1
export function patchNoise(x: number, y: number): number {
  const fx = x / 6, fy = y / 3;
  const xi = Math.floor(fx), yi = Math.floor(fy);
  const u = fx - xi, v = fy - yi;
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = cellHash(xi, yi, 7), b = cellHash(xi + 1, yi, 7), c = cellHash(xi, yi + 1, 7), d = cellHash(xi + 1, yi + 1, 7);
  return (a * (1 - su) + b * su) * (1 - sv) + (c * (1 - su) + d * su) * sv;
}

// Structural simplification: merge near tones into one cluster colour and let
// lone cells join their neighbours, so surfaces read as larger, calmer
// clusters. Returns new colour rows and a palette (keys kept, colours merged).
const structCache = new WeakMap<string[], WeakMap<object, Map<string, { colors: string[]; palette: Record<string, string> }>>>();
export function simplifyStructure(
  colors: string[],
  palette: Record<string, string>,
  level: number,
  keep: (k: string) => boolean = () => false,
): { colors: string[]; palette: Record<string, string> } {
  if (level <= 0) return { colors, palette };
  let byPal = structCache.get(colors);
  if (!byPal) structCache.set(colors, (byPal = new WeakMap()));
  let byLevel = byPal.get(palette);
  if (!byLevel) byPal.set(palette, (byLevel = new Map()));
  // the palette is refilled in place on a theme change: key on its colours too
  const sig = `${level}|${Object.values(palette).join('')}`;
  const hit = byLevel.get(sig);
  if (hit) return hit;

  // 1) tones: greedy clusters within a distance that grows with the level,
  //    each cluster drawn in the colour of its most used member
  const count = new Map<string, number>();
  for (const row of colors) for (const k of row) if (palette[k]) count.set(k, (count.get(k) ?? 0) + 1);
  const keys = [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)!);
  const T = 8 + 30 * level; // RGB distance (luma counts double: light walls never merge into grey)
  const lead: { k: string; c: RGB }[] = [];
  const pal: Record<string, string> = { ...palette };
  for (const k of keys) {
    if (keep(k)) continue;
    const c = rgb(palette[k]);
    const luma = (q: RGB) => 0.299 * q[0] + 0.587 * q[1] + 0.114 * q[2];
    const near = lead.find((l) => Math.hypot(l.c[0] - c[0], l.c[1] - c[1], l.c[2] - c[2], luma(l.c) - luma(c)) < T);
    if (near) pal[k] = palette[near.k];
    else lead.push({ k, c });
  }
  // 2) lone cells: a cell whose merged colour no 4-neighbour shares takes
  //    the colour most of its 8 neighbours have
  const H = colors.length;
  const grid = colors.map((r) => [...r]);
  const col = (x: number, y: number) => (y >= 0 && y < H ? pal[grid[y][x]] : undefined);
  const passes = level >= 0.7 ? 2 : 1;
  for (let p = 0; p < passes; p++) {
    const next = grid.map((r) => [...r]);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < grid[y].length; x++) {
        const k = grid[y][x];
        if (!pal[k] || keep(k)) continue;
        const c = pal[k];
        if (col(x - 1, y) === c || col(x + 1, y) === c || col(x, y - 1) === c || col(x, y + 1) === c) continue;
        const votes = new Map<string, number>();
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nk = grid[y + dy]?.[x + dx];
            if (nk && pal[nk] && !keep(nk)) votes.set(nk, (votes.get(nk) ?? 0) + 1);
          }
        let best = '', bn = 0;
        for (const [nk, n] of votes) if (n > bn) (best = nk), (bn = n);
        if (best && bn >= 3) next[y][x] = best;
      }
    for (let y = 0; y < H; y++) grid[y] = next[y];
  }
  const out = { colors: grid.map((r) => r.join('')), palette: pal };
  byLevel.set(sig, out);
  return out;
}
