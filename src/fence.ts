// ---------------------------------------------------------------------------
// FENCES — a modular glyph fence for the world editor (Assets → Fences): rail
// pieces, upright pieces, posts and a gate, in two woods (red-brown and
// light), plus the wooden sign board.
//
// Reference: assets/refs/fence/picket-fence-sheet.webp (square posts with a
// pyramid cap, pointed pickets in front of two rails, an arched two-leaf
// gate with a diagonal brace). Analysis (glyph-asset skill, step 2):
//   form     post 0.25 W of a tile, pickets 0.17 W, rails at 0.35 / 0.7 H;
//            the gate's leaves arch up towards the middle
//   light    from the top left: lit left face, shaded right face, the cap's
//            left slope brightest; shadows are a darker tone of the same
//            wood, never black (the sheet's black hinges become wood tones)
//   kept     post / picket / two rails, the arched gate with its brace
//   changed  chibi proportions (short, chunky), grass at the foot, no outline
//
// THE GRID. Every piece is drawn at FENCE_SCALE = 1/3, the fence's density on
// the glyph-asset size ladder (3 glyphs per ground pixel): a tile is exactly
// 12 glyphs x 6 rows, so a rail, upright or post piece fills one tile and a
// row of them (Shift-drag in the editor) joins up seamlessly. Rails always
// sit on the same rows and run to the tile's edges; only what stands between
// the edges (posts, pickets, blades) varies. A piece placed in the world
// always draws at FENCE_SCALE (assets.ts `fixedScale`), whatever scale an
// older placement saved, because the pieces only join up on the tile grid.
//
// THE FOOT. Below the tile every piece has FOOT more rows: grass. Blades
// stand in front of the bottom of the posts (their cells filled in grass
// tones, so they cover the wood), reach down over the tile's edge into the
// ground, and thin out there: blade bases on a soft shade a step darker than
// the ground, then single bare tips (palette keys in FENCE_BLEND, drawn
// without a backing, so the real ground shows round them). The terrain adds
// its own ragged ground shade (terrain.ts AO) round the foot. Those rows are
// never solid and don't count for the piece's size (assets.ts `footRows`).
//
// BREAKING THE SYMMETRY — deterministic, so the same fence always looks the
// same and a row still joins up:
//   h(a, b)    a 32-bit integer hash (hash32 below: two multiplications by
//              odd constants, xor-shift mixing), u(a, b) = h(a, b) / 2^32
//   seed       = h(round(8x), round(8y)) mod VARIANTS, from the placement's
//              position in eighths of a tile (the editor's snap)
//   element k  (a post, picket or blade: its index in the piece)
//     lean     θk = (u(seed, 2k) − ½) · 2 · θmax          (θmax per design)
//              row r of the element shifts by round(tan θk · (rFoot − r) · 5/3)
//              glyphs: a glyph is 1/3 ch wide and a row 5/3 times as tall,
//              so the foot stays put and the top leans
//     height   Δhk = floor(u(seed, 2k + 1) · (hmax + 1)) rows lower
//   blade c    (a column of the foot)
//     cover    grows grass only if u(seed, 600 + c) < ρ (the design's
//              grassCover; the garden fence keeps ~15 % of its foot grassy)
//     length   L = floor(u(seed, 100 + c) · (bmax + 2)) − 1 rows above the
//              tile's bottom edge (−1 = none)
//     bend     u(seed, 200 + c) < ⅓: '/', > ⅔: '\', else '|' at the tip
//     tone     u(seed, 300 + c): tip, mid or base green
//     ground   u(seed, 400 + c), u(seed, 500 + c): the two foot rows below
//              the edge (a blade base, the shade, a bare tip or nothing)
//
// The gate is 4 tiles wide (a post at each end, two leaves between) so the
// player (2 tiles wide) fits through once it's open. In the game F opens and
// closes it (interact.ts 'gate'): open, it's drawn with its leaves swung
// inward and only its posts' tiles block. The gate is interactive, so its
// leaves are flat 2D shapes (whole cells in 1-3 flat tones, no glyph
// texture), like the flower and the coconuts, against the textured posts.
//
// Keys: a lit wood, b wood, c shaded wood, d deep shade (still wood), e paint
// fleck; p q r x y the gate's flat plank / seam / brace / latch (lit, shaded) tones; w m the
// notice paper; g h i blade greens (tip, mid, base), s t the ground's shade
// (darker, lighter), k l bare blade tips (no backing).
// ---------------------------------------------------------------------------

export const FENCE_SCALE = 1 / 3; // 12 glyphs x 6 rows = one tile
export const TILE_W = 12;
export const TILE_H = 6;
export const FOOT = 2; // grass rows below the tile
export const FENCE_BLEND = 'kl'; // drawn without a backing
const VARIANTS = 32;
const ASPECT = 5 / 3; // a row's height in glyph widths

export interface FenceArt {
  sprite: string[];
  colors: string[];
  bg: string[];
  solid: string[];
}

// 'brown': the honey-brown wood the light pieces had before the pastel
// design — only the loose upright in the south-east uses it (fence-upright-brown)
export type FenceWood = 'red' | 'light' | 'brown';

// ---- the three designs ------------------------------------------------------
// 1 'latte'  Lattenzaun after the reference: square capped posts, pointed
//            pickets, two rails, warm natural wood
// 2 'rustic' rustikaler Pfahlzaun: round bark posts, two sagging log rails,
//            more lean, taller grass
// 3 'pastel' Pastell-Gartenzaun: painted round-topped pickets in a scallop,
//            rosé (red) or cream (light), barely leaning, short neat grass
export type FenceDesign = 'latte' | 'rustic' | 'pastel';
export const FENCE_DESIGN = 'pastel' as FenceDesign;

interface DesignSpec {
  label: string;
  leanMax: number; // θmax, degrees
  dropMax: number; // hmax, rows
  bladeMax: number; // bmax, rows above the tile's bottom edge
  grassCover: number; // ρ, share of foot columns that grow grass (0..1)
  woods: Record<FenceWood, Record<string, string>>;
}

// Wood families from the references (registers.md, Farbharmonie): red after
// the house's roof and timber (#c67b53 #eb9263 #9f6b4c), light after the
// coconut palm's pastel trunk (#ecc5ab) and the sheet's pale wood; the
// gate's latch is the flower centre (#f3c76b), the paper the white flower.
const DESIGNS: Record<FenceDesign, DesignSpec> = {
  latte: {
    label: 'Picket fence',
    leanMax: 6,
    dropMax: 1,
    bladeMax: 1,
    grassCover: 1,
    woods: {
      red: { a: '#eaa57a', b: '#c67b53', c: '#a3613f', d: '#83503a', e: '#f2b98f', p: '#d98c62', q: '#b5704c', r: '#eaa77c', x: '#f3c76b', w: '#f3ecdc', m: '#dccdb3' },
      light: { a: '#f6e6c8', b: '#e6c99c', c: '#c9a576', d: '#a6845c', e: '#fbf0dc', p: '#ead1a6', q: '#c9a879', r: '#f6e5c4', x: '#f3c76b', w: '#f3ecdc', m: '#dccdb3' },
      brown: { a: '#e8c899', b: '#c99f6c', c: '#a57e52', d: '#86663f', e: '#f1dbb6', p: '#dcb886', q: '#b48b5c', r: '#efd4a8', x: '#f3c76b', w: '#f3ecdc', m: '#dccdb3' },
    },
  },
  rustic: {
    label: 'Rustic post fence',
    leanMax: 9,
    dropMax: 1,
    bladeMax: 2,
    grassCover: 1,
    woods: {
      red: { a: '#cf9068', b: '#a8704f', c: '#8a5a43', d: '#6f4838', e: '#ddb08a', p: '#c68560', q: '#9f6b4c', r: '#dba27a', x: '#f3c76b', w: '#f3ecdc', m: '#dccdb3' },
      light: { a: '#e8c899', b: '#c99f6c', c: '#a57e52', d: '#86663f', e: '#f1dbb6', p: '#dcb886', q: '#b48b5c', r: '#efd4a8', x: '#f3c76b', w: '#f3ecdc', m: '#dccdb3' },
      brown: { a: '#e8c899', b: '#c99f6c', c: '#a57e52', d: '#86663f', e: '#f1dbb6', p: '#dcb886', q: '#b48b5c', r: '#efd4a8', x: '#f3c76b', w: '#f3ecdc', m: '#dccdb3' },
    },
  },
  pastel: {
    label: 'Garden fence',
    leanMax: 3,
    dropMax: 0,
    bladeMax: 1,
    grassCover: 0.15, // only a few tufts: the painted pickets stay clear
    woods: {
      red: { a: '#efc4b6', b: '#e3a796', c: '#cf8b79', d: '#b67466', e: '#f6d8ce', p: '#f6c3a6', q: '#e09f82', r: '#fbd6bf', x: '#f3c76b', y: '#d9a24a', w: '#f3ecdc', m: '#dccdb3' },
      // the static pieces a step less bright (they stay subordinate to the
      // gate); the gate's leaves (p q r) warmer and cleaner, its latch (x, y)
      // the ochre interaction accent (src/artDirection.ts ACCENT)
      light: { a: '#efe2c9', b: '#e3cfb0', c: '#ccb38f', d: '#b39773', e: '#f5ead6', p: '#f3d9ae', q: '#e2bf8e', r: '#f7e2bf', x: '#f3c76b', y: '#d9a24a', w: '#f3ecdc', m: '#dccdb3' },
      brown: { a: '#e8c899', b: '#c99f6c', c: '#a57e52', d: '#86663f', e: '#f1dbb6', p: '#dcb886', q: '#b48b5c', r: '#efd4a8', x: '#f3c76b', y: '#d9a24a', w: '#f3ecdc', m: '#dccdb3' },
    },
  },
};
const D = DESIGNS[FENCE_DESIGN];
export const FENCE_LABEL = D.label;

// The grass keys, mixed from the theme's ground and grass tuft (the caller
// passes its colour mixer: assets.ts the theme's graded themeMix, so the
// blades follow the Theme tab like the grass tufts do). The ground most
// players see is grass.light/dark (#7ea15b, graded ≈ #7fa65d): the blades sit
// a step lighter, their bases and the foot's shade a step darker, toward the
// bushes' dark green (#70854c), never grey.
export type ColourMix = (a: string, b: string, t: number) => string;
export const fenceGrass = (mix: ColourMix): Record<string, string> => ({
  g: mix('grass.light', 'grassTuft.tip', 0.42), // tip: light yellow-green
  h: mix('grass.light', 'grass.base', 0.38), // blade
  i: mix('grass.light', 'bush.dark', 0.26), // blade base, in the shade (softened ~35 %, was 0.4)
  s: mix('grass.light', 'bush.dark', 0.195), // the ground's shade at the foot (was 0.3)
  t: mix('grass.light', 'bush.dark', 0.09), // ... fading out (was 0.14)
  k: mix('grass.light', 'grassTuft.tip', 0.55), // bare tips
  l: mix('grass.light', 'grass.glyph', 0.5),
});

export const fencePalette = (wood: FenceWood, mix: ColourMix): Record<string, string> => ({ ...D.woods[wood], ...fenceGrass(mix) });

// ---- the deterministic hash ---------------------------------------------------
function hash32(a: number, b: number): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x9e3779b9, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const u = (a: number, b: number) => hash32(a, b) / 4294967296;
// a placement's variant, from its position (eighths of a tile)
export const fenceSeed = (x: number, y: number): number => hash32(Math.round(x * 8), Math.round(y * 8)) % VARIANTS;

// element k's lean (a shift per row) and drop
function lean(seed: number, k: number, scale = 1) {
  const th = ((u(seed, 2 * k) - 0.5) * 2 * D.leanMax * scale * Math.PI) / 180;
  return (rows: number) => Math.round(Math.tan(th) * rows * ASPECT);
}
const drop = (seed: number, k: number) => Math.floor(u(seed, 2 * k + 1) * (D.dropMax + 1));

// ---- the cell grid -----------------------------------------------------------
class Grid {
  ch: string[][];
  fg: string[][];
  bg: string[][];
  solid: boolean[][];
  constructor(
    public w: number,
    public h: number,
  ) {
    this.ch = Array.from({ length: h }, () => Array(w).fill(' '));
    this.fg = Array.from({ length: h }, () => Array(w).fill('.'));
    this.bg = Array.from({ length: h }, () => Array(w).fill('.'));
    this.solid = Array.from({ length: h }, () => Array(w).fill(false));
  }
  in(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  // a glyph cell: its backing the glyph's colour darkened (bg '.'), or a key
  put(x: number, y: number, ch: string, fg: string, bg = '.') {
    if (!this.in(x, y)) return;
    this.ch[y][x] = ch;
    this.fg[y][x] = fg;
    this.bg[y][x] = bg;
  }
  // a flat cell: one colour, no glyph (the gate's vector look, the shade)
  flat(x: number, y: number, k: string) {
    this.put(x, y, ' ', '.', k);
  }
  empty(x: number, y: number) {
    return this.in(x, y) && this.ch[y][x] === ' ' && this.bg[y][x] === '.';
  }
  art(): FenceArt {
    return {
      sprite: this.ch.map((r) => r.join('')),
      colors: this.fg.map((r) => r.join('')),
      bg: this.bg.map((r) => r.join('')),
      solid: this.solid.map((r) => r.map((s) => (s ? '#' : ' ')).join('')),
    };
  }
  // the tile rows y0..y1 solid across the whole width (a piece blocks its
  // tiles; the foot never does)
  block(y0: number, y1: number, x0 = 0, x1 = this.w - 1) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.solid[y][x] = true;
  }
}

// ---- the parts ---------------------------------------------------------------
// texture glyphs: design 1 form glyphs, 2 a bark ramp, 3 paint stipple
const grain = (seed: number, x: number, y: number, side: 'l' | 'm' | 'r') => {
  const v = u(seed + 7, x * 31 + y * 7);
  if (FENCE_DESIGN === 'latte') return side === 'm' ? (v < 0.3 ? ':' : '|') : '|';
  if (FENCE_DESIGN === 'rustic') return v < 0.34 ? '·' : v < 0.67 ? '∘' : '+';
  return v < 0.25 ? '·' : ' ';
};

// a post, cols x0..x0+2, top row `top`, foot at the tile's bottom (row TILE_H-1)
function post(g: Grid, x0: number, top: number, seed: number, k: number, foot = TILE_H - 1) {
  const sh = lean(seed, k, FENCE_DESIGN === 'rustic' ? 1 : 0.6);
  const t = top + drop(seed, k);
  for (let y = t; y <= foot; y++) {
    const dx = sh(foot - y);
    const X = x0 + dx;
    if (FENCE_DESIGN === 'latte') {
      if (y === t) {
        g.put(X, y, '/', 'a');
        g.put(X + 1, y, '^', 'a');
        g.put(X + 2, y, '\\', 'c');
      } else if (y === t + 1) {
        g.put(X, y, '=', 'e');
        g.put(X + 1, y, '=', 'a');
        g.put(X + 2, y, '=', 'c');
      } else {
        g.put(X, y, grain(seed, X, y, 'l'), 'a');
        g.put(X + 1, y, grain(seed, X + 1, y, 'm'), 'b');
        g.put(X + 2, y, '|', 'd');
      }
    } else if (FENCE_DESIGN === 'rustic') {
      if (y === t) {
        g.put(X, y, '(', 'a');
        g.put(X + 1, y, '~', 'e');
        g.put(X + 2, y, ')', 'c');
      } else {
        g.put(X, y, grain(seed, X, y, 'l'), 'a');
        g.put(X + 1, y, grain(seed, X + 1, y, 'm'), 'b');
        g.put(X + 2, y, grain(seed, X + 2, y, 'r'), 'd');
      }
    } else {
      // a painted newel post: a flat cap, stippled paint
      if (y === t) {
        g.put(X, y, '_', 'e', 'a');
        g.put(X + 1, y, '_', 'e', 'a');
        g.put(X + 2, y, '_', 'c', 'b');
      } else {
        g.put(X, y, grain(seed, X, y, 'l'), 'e', 'a');
        g.put(X + 1, y, grain(seed, X + 1, y, 'm'), 'a', 'b');
        g.put(X + 2, y, ' ', '.', 'c');
      }
    }
  }
}

// a picket, cols x0..x0+1
function picket(g: Grid, x0: number, top: number, seed: number, k: number, foot = TILE_H - 1) {
  const sh = lean(seed, k);
  const t = top + drop(seed, k);
  for (let y = t; y <= foot; y++) {
    const X = x0 + sh(foot - y);
    if (FENCE_DESIGN === 'latte') {
      if (y === t) {
        g.put(X, y, '/', 'a');
        g.put(X + 1, y, '\\', 'c');
      } else {
        g.put(X, y, grain(seed, X, y, 'l'), 'a');
        g.put(X + 1, y, '|', 'c');
      }
    } else {
      // pastel: a round top, painted
      if (y === t) {
        g.put(X, y, '(', 'e', 'a');
        g.put(X + 1, y, ')', 'b', 'c');
      } else {
        g.put(X, y, grain(seed, X, y, 'l'), 'e', 'a');
        g.put(X + 1, y, ' ', '.', 'c');
      }
    }
  }
}

// a rail across cols x0..x1 on row y (behind the pickets), `sag` rows lower
// in its middle third (the rustic logs)
function rail(g: Grid, x0: number, x1: number, y: number, lower: boolean, sagRows = 0) {
  const n = x1 - x0 + 1;
  for (let x = x0; x <= x1; x++) {
    const m = (x - x0) / Math.max(1, n - 1);
    const yy = y + (sagRows && m > 0.3 && m < 0.7 ? sagRows : 0);
    if (FENCE_DESIGN === 'latte') g.put(x, yy, '=', lower ? 'c' : 'b');
    else if (FENCE_DESIGN === 'rustic') g.put(x, yy, x % 3 === 1 ? '≈' : '=', lower ? 'c' : 'b');
    else g.put(x, yy, '-', lower ? 'b' : 'a', lower ? 'c' : 'b');
  }
}

// grass in front of the bottom rows and over the tile's edge, cols x0..x1;
// `path`: a trodden stretch (the open gate's way through): no blades, only
// the shade
function grass(g: Grid, x0: number, x1: number, seed: number, foot = TILE_H - 1, path?: [number, number]) {
  for (let x = x0; x <= x1; x++) {
    const trodden = !!path && x >= path[0] && x <= path[1];
    // grass cover: a column grows grass only when u(seed, 600 + c) < ρ
    if (!trodden && u(seed, 600 + x) >= D.grassCover) continue;
    const L = trodden ? -1 : Math.floor(u(seed, 100 + x) * (D.bladeMax + 2)) - 1;
    const bend = u(seed, 200 + x);
    const tone = u(seed, 300 + x);
    for (let k = 0; k <= L; k++) {
      const y = foot - k;
      const tip = k === L;
      if (tip) g.put(x, y, bend < 1 / 3 ? '/' : bend > 2 / 3 ? '\\' : '|', 'g', tone < 0.5 ? 'h' : 'i');
      else g.put(x, y, '|', tone < 0.5 ? 'h' : 'g', 'i');
    }
    // the two rows below the edge: a blade base, the shade, a bare tip, or
    // nothing (the ground itself)
    const r1 = u(seed, 400 + x);
    const r2 = u(seed, 500 + x);
    const y1 = foot + 1;
    const y2 = foot + 2;
    if (trodden) {
      if (r1 < 0.55) g.flat(x, y1, r1 < 0.25 ? 's' : 't');
    } else if (r1 < 0.42) g.put(x, y1, r1 < 0.2 ? ',' : '|', 'h', 'i');
    else if (r1 < 0.72) g.flat(x, y1, 's');
    else if (r1 < 0.86) g.put(x, y1, "'", 'k');
    if (r2 < 0.22 && !trodden) g.put(x, y2, r2 < 0.1 ? "'" : ',', r2 < 0.1 ? 'k' : 'l');
    else if (r2 < 0.42) g.flat(x, y2, 't');
  }
}

// ---- the pieces ----------------------------------------------------------------
const memo = new Map<string, FenceArt>();
const cached = (key: string, make: () => FenceArt) => {
  let a = memo.get(key);
  if (!a) memo.set(key, (a = make()));
  return a;
};

// a rail piece, seen from the front
export const fenceRail = (seed = 0): FenceArt =>
  cached(`rail${seed}`, () => {
    const g = new Grid(TILE_W, TILE_H + FOOT);
    if (FENCE_DESIGN === 'latte') {
      post(g, 0, 0, seed, 0);
      rail(g, 3, 11, 2, false);
      rail(g, 3, 11, 4, true);
      picket(g, 4, 0, seed, 1);
      picket(g, 8, 0, seed, 2);
    } else if (FENCE_DESIGN === 'rustic') {
      const sag = u(seed, 9) < 0.5 ? 1 : 0;
      rail(g, 0, 11, 1, false, sag);
      rail(g, 0, 11, 3, true, sag);
      post(g, 4, 0, seed, 0);
    } else {
      rail(g, 0, 11, 2, false);
      rail(g, 0, 11, 4, true);
      // the scallop: the middle picket highest, every tile one arch
      picket(g, 1, 1, seed, 0);
      picket(g, 5, 0, seed, 1);
      picket(g, 9, 1, seed, 2);
    }
    grass(g, 0, TILE_W - 1, seed);
    g.block(0, TILE_H - 1);
    return g.art();
  });

// an upright piece: the fence running down the screen (its rails edge-on, a
// post at the top of every tile)
export const fenceUpright = (seed = 0): FenceArt =>
  cached(`upright${seed}`, () => {
    const g = new Grid(TILE_W, TILE_H + FOOT);
    // the rails edge-on, a band down the whole tile (joins the next piece)
    for (let y = 0; y < TILE_H; y++) {
      g.put(5, y, FENCE_DESIGN === 'rustic' ? (y % 2 ? '‖' : '|') : '|', 'b');
      g.put(6, y, '|', 'c');
    }
    if (FENCE_DESIGN === 'pastel') {
      for (let y = 0; y < TILE_H; y++) {
        g.put(5, y, y % 2 ? '·' : ' ', 'e', 'a');
        g.put(6, y, ' ', '.', 'c');
      }
    }
    post(g, 4, 0, seed, 0, 3);
    grass(g, 2, 9, seed);
    g.block(0, TILE_H - 1);
    return g.art();
  });

// the loose upright used as a waymarker across the island (fence-upright-brown):
// the upright, its post's left column carried down to the foot, so the stick
// is one straight rectangle instead of stepping in under the post
export const fenceStake = (seed = 0): FenceArt =>
  cached(`stake${seed}`, () => {
    const g = new Grid(TILE_W, TILE_H + FOOT);
    // the grass first: a tuft at the foot stands behind the wood, or its blades
    // would cut the stick's bottom corner off
    grass(g, 2, 9, seed);
    for (let y = 0; y < TILE_H; y++) {
      g.put(5, y, FENCE_DESIGN === 'rustic' ? (y % 2 ? '‖' : '|') : '|', 'b');
      g.put(6, y, '|', 'c');
    }
    if (FENCE_DESIGN === 'pastel') {
      for (let y = 0; y < TILE_H; y++) {
        g.put(5, y, y % 2 ? '·' : ' ', 'e', 'a');
        g.put(6, y, ' ', '.', 'c');
      }
    }
    // the left column first, so the post's own top rows draw over it
    for (let y = 0; y < TILE_H; y++) g.put(4, y, grain(seed, 4, y, 'l'), 'e', 'a');
    post(g, 4, 0, seed, 0, 3);
    g.block(0, TILE_H - 1);
    return g.art();
  });

// a lone post: a row's end or a corner
export const fencePost = (seed = 0): FenceArt =>
  cached(`post${seed}`, () => {
    const g = new Grid(TILE_W, TILE_H + FOOT);
    post(g, 4, 0, seed, 0);
    grass(g, 1, 10, seed);
    g.block(0, TILE_H - 1);
    return g.art();
  });

// The gate (4 tiles: 48 glyphs): a post at each end, two flat leaves between.
const GW = 4 * TILE_W;
function gateArt(open: boolean): FenceArt {
  const g = new Grid(GW, TILE_H + FOOT);
  const seed = 11;
  const pw = 3; // the posts' width
  post(g, 0, 0, seed, 0);
  post(g, GW - pw, 0, seed, 1);
  const L0 = pw + 1, L1 = GW - pw - 2; // the leaves' span (a hinge gap each side)
  if (!open) {
    // the leaves' top: an arch (design 1, 3) or flat (design 2), rows 1..2
    const mid = (L0 + L1) / 2;
    const half = (L1 - L0) / 2;
    for (let x = L0; x <= L1; x++) {
      const m = Math.abs(x - mid) / half; // 0 middle .. 1 the posts
      const top = FENCE_DESIGN === 'rustic' ? 1 : m < 0.45 ? 0 : m < 0.85 ? 1 : 2;
      // one clean surface per leaf: only the leaves' meeting line (the
      // plank seams are gone, fewer construction details)
      const seam = Math.abs(x - mid) < 0.6;
      for (let y = top; y < TILE_H; y++) g.flat(x, y, seam ? 'q' : 'p');
    }
    // a brace on each leaf, bottom outside to top inside (flat, lighter)
    for (const [a, b] of [
      [L0 + 2, Math.floor(mid) - 2],
      [L1 - 2, Math.ceil(mid) + 2],
    ]) {
      const n = Math.abs(b - a);
      for (let i = 0; i <= n; i++) {
        const x = a + Math.sign(b - a) * i;
        const y = Math.round(TILE_H - 2 - (i / n) * 2.6);
        g.flat(x, y, 'r');
      }
    }
    // the latch in the middle: the gate's interaction point, a simple ochre
    // handle (lit top, shaded foot) — the hinge straps are gone
    const mx = Math.floor(mid);
    for (const x of [mx - 1, mx, mx + 1, mx + 2]) g.flat(x, 3, 'x');
    for (const x of [mx, mx + 1]) g.flat(x, 4, 'y');
    // no grass at the gate: the leaves stand clear on the ground
    g.block(0, TILE_H - 1);
  } else {
    // swung inward (away from the viewer): each leaf a narrow panel at its
    // post, its far edge higher and shorter (further back)
    for (const side of [0, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = side ? L1 - i : L0 + i;
        const top = 1 - Math.round(i / 3); // rows 1, 1, 0, 0, 0
        const bot = TILE_H - 1 - Math.round(i * 0.6); // the far edge rises
        for (let y = Math.max(0, top); y <= bot; y++) g.flat(x, y, i === 4 ? 'q' : i === 0 ? 'q' : 'p');
        g.flat(x, Math.round((top + bot) / 2), 'r');
      }
    }
    // only the posts' tiles block: the middle two tiles are the way through
    g.block(0, TILE_H - 1, 0, TILE_W - 1);
    g.block(0, TILE_H - 1, GW - TILE_W, GW - 1);
  }
  return g.art();
}
export const GATE_CLOSED = gateArt(false);
export const GATE_OPEN = gateArt(true);
export const GATE_OPEN_SOLID = GATE_OPEN.solid;

// the wooden sign board on its post (1 tile wide, 1 1/3 tall: 8 rows + foot)
const SIGN_H = 8;
function signArt(notice: boolean, seed = 0): FenceArt {
  const g = new Grid(TILE_W, SIGN_H + FOOT);
  const foot = SIGN_H - 1;
  // the post
  const sh = lean(seed, 3, 0.5);
  for (let y = 3; y <= foot; y++) {
    const X = 5 + sh(foot - y);
    g.put(X, y, '|', 'a');
    g.put(X + 1, y, '|', 'd');
  }
  // the board: rows 0-3, cols 1-10, flat-edged planks
  for (let y = 0; y <= 3; y++)
    for (let x = 1; x <= 10; x++) {
      const edge = y === 0 || y === 3 || x === 1 || x === 10;
      if (edge) g.put(x, y, y === 0 ? '-' : y === 3 ? '-' : '|', y === 0 || x === 1 ? 'a' : 'c', y === 3 || x === 10 ? 'c' : 'b');
      else g.put(x, y, y === 1 ? '=' : '-', 'a', 'b');
    }
  if (notice) {
    for (let x = 4; x <= 7; x++) {
      g.flat(x, 1, 'w');
      g.flat(x, 2, x === 7 ? 'm' : 'w');
    }
  }
  grass(g, 2, 9, seed + 3, foot);
  // only its post's tile blocks
  g.block(TILE_H, SIGN_H - 1);
  return g.art();
}
export const signBoard = (seed = 0) => cached(`sign${seed}`, () => signArt(false, seed));
export const signNotice = (seed = 0) => cached(`notice${seed}`, () => signArt(true, seed));

// the defaults (seed 0): what the editor's list and ghost show
export const FENCE_RAIL = fenceRail();
export const FENCE_UPRIGHT = fenceUpright();
export const FENCE_STAKE = fenceStake();
export const FENCE_POST = fencePost();
export const SIGN_BOARD = signBoard();
export const SIGN_NOTICE = signNotice();

// ---- the garden fence -----------------------------------------------------------
// The fence round the garden (farm.ts GARDEN_SIZE), on the fence's grid (one
// tile = TILE_W x TILE_H cells) but its own design: close-set pointed pickets
// two cells wide in front of two rails along the far and the near side, a
// stout post either side of each entrance (both rails have the same opening,
// `gap` = tile columns [from, to): the way in and the way out, no gate) and at
// the corners, and down the two sides a rail seen from above with a picket
// end every other row and a cap on each tile. Lit from the top left: lit left
// face (a), wood (b), shaded right face (c), the deepest wood (d), caps (e).
//
// Not too regular: per picket (a hash of where it stands) the height drops a
// row now and then and a tone shifts; the side rails wander by a cell. At the
// foot the fence meets the grass the way the fence pieces do: blade bases in
// the shade (i), bare tips (k, FENCE_BLEND, drawn without a backing) and a
// soft ground shade (s, t) fading out below. In the game the garden is laid
// out from the pieces below (gardenFencePiece); this whole picture is kept as
// the reference they are cut from.
// The garden fence's drawing tools on a canvas W x H cells. `ox` shifts every
// hash, so a piece drawn at another place (its seed) gets its own pickets,
// blades and wander while the shapes stay the same.
function gardenCanvas(W: number, H: number, ox = 0) {
  const sprite = Array.from({ length: H }, () => Array<string>(W).fill(' '));
  const colors = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  const bg = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  const put = (x: number, y: number, k: string, g = ' ', gk = '') => {
    if (x < 0 || x >= W || y < 0 || y >= H) return;
    bg[y][x] = k;
    sprite[y][x] = g;
    colors[y][x] = g === ' ' ? k : gk || k;
  };
  const empty = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H && bg[y][x] === '.';
  const hh = (a: number, b: number, c = 0) => u((a + ox) * 7919 + c * 31, b * 104729 + 17 * c);
  // grass at a foot: blade bases over the wood's bottom, bare tips, ground shade
  const foot = (x0: number, x1: number, base: number) => {
    for (let x = x0; x < x1; x++) {
      const r = hh(x, base, 1);
      if (empty(x, base + 1) || bg[base + 1]?.[x] === 's' || bg[base + 1]?.[x] === 't') put(x, base + 1, r < 0.75 ? 's' : 't');
      if (r < 0.22) {
        put(x, base, 'i'); // a blade base in front of the wood
        put(x, base - 1, 'k', r < 0.11 ? ',' : "'", 'h'); // its bare tip
      } else if (r < 0.34) {
        put(x, base + 1, 'i');
        put(x, base, 'k', "'", 'h');
      }
      if (hh(x, base, 2) < 0.35) put(x, base + 2, 't');
    }
  };
  const post = (x: number, base: number) => {
    const top = base - TILE_H + 1;
    for (let y = top; y <= base; y++) {
      put(x, y, y === top ? 'e' : 'a');
      put(x + 1, y, y === top ? 'e' : 'b');
      put(x + 2, y, y === top ? 'b' : 'c');
    }
    put(x + 2, base, 'd');
  };
  // a picket run along a rail whose bottom row is `base`, from x0 to x1
  // (pickets two cells of wood, one of grass, period 3 from x = 1), the two
  // rails behind showing in the gaps
  const pickets = (x0: number, x1: number, base: number, pickX0: number, pickX1: number) => {
    for (let x = pickX0; x < pickX1; x += 3) {
      const tall = TILE_H - 1 - (hh(x, base, 3) < 0.25 ? 1 : 0);
      const top = base - tall + 1;
      const warm = hh(x, base, 4) < 0.2; // a board a shade warmer
      for (let y = top; y <= base; y++) {
        if (y === top) {
          put(x, y, 'b');
          put(x + 1, y, 'd');
          continue;
        }
        const grain = y > top + 1 && y < base - 1 && hh(x, y, 5) < 0.08;
        put(x, y, warm ? 'e' : 'a', grain ? '|' : ' ', 'p');
        put(x + 1, y, y === base ? 'c' : 'b');
      }
    }
    for (const ry of [base - 3, base - 1]) for (let x = x0; x < x1; x++) if (empty(x, ry)) put(x, ry, ry === base - 1 ? 'd' : 'c');
  };
  // a side run seen from above: the rail (wandering a cell per tile), a
  // picket end every other row, a cap at each tile's top, its shadow
  const side = (x: number, y0: number, y1: number, seed: number) => {
    for (let y = y0; y < y1; y++) {
      const ty = Math.floor(y / TILE_H);
      const dx = hh(seed, ty, 6) < 0.3 ? 1 : 0;
      put(x + dx, y, 'b');
      put(x + dx + 1, y, 'c');
      if (empty(x + dx + 2, y)) put(x + dx + 2, y, 's'); // its shadow on the grass
      if ((y - y0) % 2 === 0 && hh(seed, y, 7) > 0.12) {
        put(x + dx - 1, y, 'a');
        put(x + dx, y, 'a');
        put(x + dx + 1, y, 'b');
      }
      if (y % TILE_H === 0) {
        put(x + dx - 1, y, 'e');
        put(x + dx, y, 'e');
        put(x + dx + 1, y, 'b');
      }
      if (hh(seed, y, 8) < 0.12) put(x + dx - 2, y, 'k', "'", 'h'); // a blade against it
    }
  };
  const art = (): FenceArt => ({
    sprite: sprite.map((r) => r.join('')),
    colors: colors.map((r) => r.join('')),
    bg: bg.map((r) => r.join('')),
    // the wood (a-e), never the grass, the ground shade or the bare tips
    solid: bg.map((r) => r.map((k) => ('abcde'.includes(k) && k !== '.' ? '#' : ' ')).join('')),
  });
  return { put, empty, foot, post, pickets, side, art };
}

export function gardenFence(w: number, h: number, gap: [number, number]): FenceArt {
  const W = w * TILE_W;
  const H = h * TILE_H + FOOT;
  const c = gardenCanvas(W, H);
  const gx0 = gap[0] * TILE_W - 2;
  const gx1 = gap[1] * TILE_W + 2;
  const rail = (ty: number) => {
    const base = ty * TILE_H + TILE_H - 1;
    c.pickets(1, gx0, base, 1, gx0 - 1);
    c.pickets(gx1, W - 1, base, gx1 + ((((1 - gx1) % 3) + 3) % 3), W - 3);
    c.post(0, base);
    c.post(W - 3, base);
    c.post(gx0 - 1, base);
    c.post(gx1 - 2, base);
    c.foot(0, gx0 + 2, base);
    c.foot(gx1 - 2, W, base);
  };
  // back to front: far rail, sides, near rail
  rail(0);
  c.side(1, TILE_H, (h - 1) * TILE_H, 11);
  c.side(W - 4, TILE_H, (h - 1) * TILE_H, 23);
  rail(h - 1);
  return c.art();
}

// ---- the garden fence in pieces (Assets → Garden fence) -------------------------
// One tile each, on the fence grid, plus FOOT rows of grass below, so the
// garden can be laid out (and changed) piece by piece in the world editor:
//   rail             pickets in front of the two rails, edge to edge
//   rail-post-left   the same with a stout post at its left edge (a corner,
//   rail-post-right  or the edge of an entrance) / at its right edge
//   side-left        a side run seen from above, its rail near the left
//   side-right       edge / near the right edge (in line with the posts)
// Each placement draws its own variant (`seed`, fenceSeed of where it
// stands): the pickets' heights and warm boards, the blades, the wander.
// the grass and ground-shade keys of the pieces: decoration, never collision
export const GARDEN_DECO = 'ghist';
export type GardenPiece = 'rail' | 'rail-post-left' | 'rail-post-right' | 'side-left' | 'side-right';
export const GARDEN_PIECES: GardenPiece[] = ['rail', 'rail-post-left', 'rail-post-right', 'side-left', 'side-right'];
export function gardenFencePiece(type: GardenPiece, seed = 0): FenceArt {
  const c = gardenCanvas(TILE_W, TILE_H + FOOT, seed * 97 + 13);
  const base = TILE_H - 1;
  if (type === 'side-left' || type === 'side-right') {
    c.side(type === 'side-left' ? 1 : TILE_W - 4, 0, TILE_H, seed + 11);
    return c.art();
  }
  // pickets at 1, 4, 7, 10 as in the whole fence (period 3 from x = 1)
  c.pickets(0, TILE_W, base, 1, TILE_W);
  if (type === 'rail-post-left') c.post(0, base);
  if (type === 'rail-post-right') c.post(TILE_W - 3, base);
  c.foot(0, TILE_W, base);
  return c.art();
}
