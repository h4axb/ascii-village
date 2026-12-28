// ═══ THE SHADOW SYSTEM ═══ (docs/ArtStyleGuide.md §5a, glyph-asset skill)
// One shadow design for everything that stands on the ground:
//
//   - a flat PIXEL shape on the ground's own grid: pixels of half a ground
//     square, snapped to that half-square grid, stepped at its ends (no
//     blur, no gradient, no outline);
//   - one colour, the theme's `player.shadow` (a dark green-grey that reads
//     as darker grass over grass and darker earth over the path);
//   - one opacity per layer (overlapping shadows stay even), set by the
//     visual category (src/artDirection.ts), not by the asset's size;
//   - under the FOOT only (the drawn extent of the sprite's bottom rows), a
//     touch wider than it, the foot in the shape's upper row so most of the
//     shadow shows in front of it.
//
// Per category:
//   player              contact oval, 4 rows, opacity 0.3 (PlayerShadow.tsx)
//   B functional        contact oval under the foot, opacity 0.2:
//                       shop, palms, benches (one oval)
//   A environment       no oval: the terrain darkens the ground round the foot
//                       in a narrow ragged ring instead, 1 ground pixel round
//                       small things up to 2 round big ones (terrain.ts AO: stones,
//                       bushes, plants, the house, fences and gates);
//                       grass tufts their own blade shadow (GrassShadow.tsx)
//   C collectible       none: flat shapes, nothing under them
import { themeSwatch } from './theme';

export const SHADOW = {
  colour: () => themeSwatch('player.shadow'),
  opacity: { player: 0.3, object: 0.2 },
  px: 0.5, // one shadow pixel: half a ground square (ch / ground rows)
};

// A shadow shape: which rows it has (insets in shadow pixels from each end,
// top row first), how far it reaches past the foot each side (ground
// squares), how much of the sprite counts as its foot, and whether a foot
// with gaps gets one oval per run (fences) or one under all of it.
export interface ShadowShape {
  rows: number[]; // inset per row, in shadow pixels (0 = full width)
  pad: number; // ground squares past the foot, each side
  foot: number; // share of the sprite's drawn rows that is its foot
  minFoot?: number; // ... at least this many rows
  perRun?: boolean; // one oval per foot run (gaps under 2 glyphs bridged)
  minWidth?: number; // ground squares
  lift?: number; // how far up the shape starts, above the foot (ground squares)
  shift?: number; // how far the shape is moved right, away from the light in the upper left (ground squares)
  ragged?: number; // each row's ends moved in by up to this many shadow pixels (fixed per object): an uneven edge, not a stepped block
}

// The shapes, by kind (and asset). Small on purpose: a contact shadow that
// grounds the object, not a cast shadow that competes with it.
export const SHADOW_SHAPES: Record<string, ShadowShape> = {
  // a bench: the seat and backrest shade the ground under them, so the
  // shape is taller than a contact oval and starts up under the seat; it is
  // moved right, away from the light in the upper left, so it shows between
  // the legs and spills out past the right leg. Stepped in at the top
  // (the seat's back edge) and at the bottom (its front edge's penumbra).
  bench: { rows: [2, 1, 0, 0, 0, 1], pad: 0.25, foot: 0.12, minFoot: 2, lift: 2.2, shift: 0.75 },
  // the buildings: a cast shadow, lit from the upper left. The shape starts
  // high up behind the walls (hidden by them) and is moved right, so it shows
  // as a strip down the right wall, tapering at the top under the eaves, and
  // as a band in front of the base that is stepped in at its ends (penumbra).
  // The house's foot is its stone base, not only the steps' posts, which reach
  // further down into the ground (hence 0.13 and the higher lift); its
  // shadow is narrower, with an uneven edge, so it reads as cast, not drawn.
  house: { rows: [5, 4, 3, 2, 1, 1, 0, 0, 0, 0, 1, 3], pad: 0, foot: 0.13, minFoot: 2, lift: 6.6, shift: 1.25, ragged: 2 },
  shop: { rows: [4, 3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2], pad: 0.25, foot: 0.04, minFoot: 2, lift: 6.25, shift: 2.5 },
  // a palm: a small oval round the base of the trunk only (its fronds droop
  // low beside it and must not count as foot)
  palm: { rows: [1, 0, 1], pad: 1, foot: 0.03, minFoot: 1, minWidth: 3, lift: 0.85 },
  // a crafted object set down in the world, and the companion: like a bench,
  // a low oval under the bottom rows
  placed: { rows: [1, 0, 1], pad: 0.5, foot: 0.12, minFoot: 2, lift: 0.85 },
};

// the shape an object gets (none for everything else: category A and C)
export function shadowShapeOf(e: { kind: string; asset?: string; blend?: string; rotation?: number }): ShadowShape | undefined {
  if (e.rotation) return undefined;
  if (e.kind === 'palm' || (e.asset && /^palm/.test(e.asset))) return SHADOW_SHAPES.palm;
  return SHADOW_SHAPES[e.kind];
}

const footCache = new WeakMap<string[], Map<string, [number, number][]>>();
// The foot's glyph columns: runs of the bottom rows' drawn cells (gaps
// under 2 glyphs bridged), or one run over all of them. Cached per sprite.
// A cell is drawn when it has a glyph or its own fill (`bg`): refined
// assets (§0a) draw most of their cells, a bench's legs included, as
// glyph-free fills.
const drawnAt = (sprite: string[], bg: string[] | undefined, y: number, c: number) => {
  const ch = sprite[y]?.[c];
  const b = bg?.[y]?.[c];
  return (ch !== undefined && ch !== ' ') || (b !== undefined && b !== '.' && b !== ' ');
};
// the last row with anything drawn in it
export function lastDrawnRow(sprite: string[], bg?: string[]): number {
  let last = sprite.length - 1;
  while (last >= 0 && !sprite[last].trim() && !(bg?.[last] ?? '').replace(/[. ]/g, '')) last--;
  return last;
}
export function footRuns(sprite: string[], s: ShadowShape, bg?: string[]): [number, number][] {
  const key = `${s.foot}|${s.minFoot}|${s.perRun}`;
  let m = footCache.get(sprite);
  if (!m) footCache.set(sprite, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit;
  const last = lastDrawnRow(sprite, bg);
  const n = Math.max(s.minFoot ?? 1, Math.round((last + 1) * s.foot));
  const first = Math.max(0, last + 1 - n);
  const w = Math.max(...sprite.map((l) => l.length), ...(bg ?? []).map((l) => l.length));
  let runs: [number, number][] = [];
  for (let c = 0; c < w; c++) {
    let any = false;
    for (let y = first; y <= last && !any; y++) any = drawnAt(sprite, bg, y, c);
    if (!any) continue;
    const prev = runs[runs.length - 1];
    if (prev && c - prev[1] <= 2) prev[1] = c + 1;
    else runs.push([c, c + 1]);
  }
  if (!s.perRun && runs.length) runs = [[runs[0][0], runs[runs.length - 1][1]]];
  m.set(key, runs);
  return runs;
}

// The pixels of one object's shadow, as rectangles: left and width in ch
// (= ground squares across), top in ground rows (the caller divides by its
// ground rows per text line to get em). `x`, `y` are the object's place in
// tiles; tileCh / tileLn the tile's size in characters / lines; groundPerLine
// the terrain's ground rows per text line.
export function shadowRects(
  e: { x: number; y: number; sprite: string[]; bg?: string[]; scale?: number },
  s: ShadowShape,
  tileCh: number,
  tileLn: number,
  groundPerLine: number,
): { left: number; width: number; top: number }[] {
  const k = e.scale ?? 1;
  const snap = (v: number) => Math.round(v / SHADOW.px) * SHADOW.px;
  const last = lastDrawnRow(e.sprite, e.bg);
  const top = snap((e.y * tileLn + (last + 1) * k) * groundPerLine - (s.lift ?? 0.35));
  const out: { left: number; width: number; top: number }[] = [];
  for (const [c0, c1] of footRuns(e.sprite, s, e.bg)) {
    const a = e.x * tileCh + c0 * k, z = e.x * tileCh + c1 * k;
    const sh = s.shift ?? 0;
    let x0 = snap(a - s.pad + sh), x1 = snap(z + s.pad + sh);
    const min = s.minWidth ?? 1;
    if (x1 - x0 < min) (x0 = snap((a + z) / 2 - min / 2)), (x1 = x0 + min);
    s.rows.forEach((inset, r) => {
      // a narrow shape (under two ground squares) keeps its full width
      const d = x1 - x0 >= 2 ? inset * SHADOW.px : 0;
      // an uneven edge: each row's ends in by a few pixels, fixed per object
      const jag = (k: number) => {
        if (!s.ragged) return 0;
        let h = (Math.round(e.x * 16) * 374761393 + Math.round(e.y * 16) * 668265263 + r * 2246822519 + k * 3266489917) >>> 0;
        h = Math.imul(h ^ (h >>> 15), 2654435761) >>> 0;
        return Math.floor(((h >>> 8) / 16777216) * (s.ragged + 1)) * SHADOW.px;
      };
      const l = x0 + d + jag(1);
      const w = x1 - d - jag(2) - l;
      if (w > 0) out.push({ left: l, width: w, top: top + r * SHADOW.px });
    });
  }
  return out;
}

// A shadow an asset brings along (`shade` in its file: rows [c0, r, c1] in its
// cells, one shadow pixel tall), as the same rectangles in the same layer.
export function ownShadowRects(
  e: { x: number; y: number; scale?: number },
  shade: [number, number, number][],
  tileCh: number,
  tileLn: number,
  groundPerLine: number,
): { left: number; width: number; top: number }[] {
  const k = e.scale ?? 1;
  return shade.map(([c0, r, c1]) => ({ left: e.x * tileCh + c0 * k, width: (c1 - c0) * k, top: (e.y * tileLn + r * k) * groundPerLine }));
}
