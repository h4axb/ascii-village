// ---------------------------------------------------------------------------
// Farming: garden geometry, fence rendering, per-plant care rules, and crop
// lifecycle. All pure — App.tsx owns the React state and wiring.
//
// Timescale: "fast minutes" mode. Crops mature in a few minutes and need
// watering every 1-3 min, scaled per plant by its care profile. Everything is
// in worldTime ms, so a future timeScale bump accelerates the whole farm.
// ---------------------------------------------------------------------------

import type { ItemType } from './world';
import type { Category, ShopItem } from './llm';
import { worldData as worldDoc } from './layout';
import cropsData from './data/crops.json';

// ---- garden geometry (tile coordinates) -----------------------------------
// A fenced plot NORTH (above) of the house. The house sits at y32-35, so the
// garden's home corner puts it at y23-30, a one-tile gap (y31) between them.
//
// The plot is described as ONE CORNER plus offsets, not four absolute edges,
// because the whole thing is movable: the world editor drags it as a single
// structure (see the 'gardenbed' entry in STRUCT_ENTS) and everything below —
// fence ring, gate, planting beds — has to travel with it. Read the live plot
// through gardenAt(); GARDEN/DOOR_TILES/SLOTS are the saved-corner values,
// kept for the many places where the garden never moves at runtime.
// A position saved by the world editor (src/data/world.json) wins over the
// default corner here.
const GARDEN_DEFAULT = { x: 28, y: 23 };
const gardenMoved = (worldDoc as { moved?: Record<string, { x: number; y: number; scale?: number }> }).moved?.['garden-bed'];
export const GARDEN_HOME: { readonly x: number; readonly y: number } = gardenMoved
  ? { x: gardenMoved.x, y: gardenMoved.y }
  : GARDEN_DEFAULT;

// The fence is built from the light picket-fence pieces (fence.ts
// gardenFence) at the fence's own scale, one piece per tile, so its size is
// whole tiles by construction: 9 x 6, rails on the first and last row, one
// upright per tile down the first and last column. Change it here and the
// picture (sprites.ts GARDEN_BED) follows.
export const GARDEN_SIZE = { w: 9, h: 6 } as const;

// The entrances: the same opening in the far (top) and the near (bottom) rail,
// three tiles wide (the player is two), with a post either side. Open for
// good: there is no gate any more.
const GATE_OFF = { c0: 3, c1: 5 } as const;

// The planting spots are the garden slots placed with the world editor
// (asset 'garden-slot', src/gardenSlot.ts): each one is a square of dug soil a
// crop grows on. Sorted top to bottom, left to right, so a slot's index (what
// a saved crop refers to) only changes when slots are added or removed.
export type Slot = { x: number; y: number };
const SLOT_ASSET = 'garden-slot';
export function slotsOf(placed: { asset?: string; x: number; y: number }[]): Slot[] {
  return placed
    .filter((a) => a.asset === SLOT_ASSET)
    .map((a) => ({ x: Math.round(a.x), y: Math.round(a.y) }))
    .sort((p, q) => p.y - q.y || p.x - q.x);
}
const WORLD_SLOTS = slotsOf((worldDoc as { added?: { asset: string; x: number; y: number; startOnly?: boolean }[] }).added?.filter((a) => !a.startOnly) ?? []);

// One gate id kept for the save format and the interaction plumbing
// (interact.ts); the entrances themselves are always open.
export type DoorId = 'gate';
export type Doors = { gate: boolean }; // true = open

export interface GardenPlot {
  rect: { x0: number; y0: number; x1: number; y1: number };
  door: { c0: number; c1: number };
  slots: Slot[];
}

// The fence is drawn at the fence pieces' fixed scale (fence.ts FENCE_SCALE):
// a garden scaled in the editor would no longer sit on whole tiles, so its
// saved scale is ignored, the way a fence piece's is.
export const GARDEN_BASE_SCALE = 1 / 3;

// The whole plot resolved against a corner. Everything that needs to know
// where the garden IS goes through here, so a dragged bed moves its fence and
// its entrances together. The plot keeps to whole tiles (its fence collides
// tile by tile), so a corner between tiles is rounded to the nearest one.
export function gardenAt(x: number, y: number, _scale?: number, slots: Slot[] = WORLD_SLOTS): GardenPlot {
  const X = Math.round(x), Y = Math.round(y);
  const { w, h } = GARDEN_SIZE;
  return {
    rect: { x0: X, y0: Y, x1: X + w - 1, y1: Y + h - 1 },
    door: { c0: X + GATE_OFF.c0, c1: X + GATE_OFF.c1 },
    slots,
  };
}

// The plot from what is placed: the bounding box of the garden fence pieces
// (assets 'garden-fence-*'), so moving or adding pieces in the editor moves
// the garden with them; the entrance is the widest run of tiles in its near
// (bottom) row without a piece. No pieces: the slots' box, one tile round
// them; nothing at all: the saved corner.
export const GARDEN_PIECE_PREFIX = 'garden-fence-';
export function gardenFromPlaced(placed: { asset?: string; x: number; y: number }[], slots: Slot[]): GardenPlot {
  const pieces = placed.filter((a) => a.asset?.startsWith(GARDEN_PIECE_PREFIX)).map((a) => ({ x: Math.round(a.x), y: Math.round(a.y) }));
  if (!pieces.length) {
    if (!slots.length) return gardenAt(GARDEN_HOME.x, GARDEN_HOME.y, undefined, slots);
    const xs = slots.map((p) => p.x), ys = slots.map((p) => p.y);
    const rect = { x0: Math.min(...xs) - 1, y0: Math.min(...ys) - 1, x1: Math.max(...xs) + 1, y1: Math.max(...ys) + 1 };
    const mid = Math.round((rect.x0 + rect.x1) / 2);
    return { rect, door: { c0: mid, c1: mid }, slots };
  }
  const xs = pieces.map((p) => p.x), ys = pieces.map((p) => p.y);
  const rect = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  const near = new Set(pieces.filter((p) => p.y === rect.y1).map((p) => p.x));
  let best = { c0: rect.x0 + GATE_OFF.c0, c1: rect.x0 + GATE_OFF.c1 };
  let bestLen = 0;
  for (let x = rect.x0; x <= rect.x1; x++) {
    if (near.has(x)) continue;
    let e = x;
    while (e + 1 <= rect.x1 && !near.has(e + 1)) e++;
    if (e - x + 1 > bestLen) {
      bestLen = e - x + 1;
      best = { c0: x, c1: e };
    }
    x = e;
  }
  return { rect, door: best, slots };
}

export const GARDEN_PLOT: GardenPlot = gardenFromPlaced(
  (worldDoc as { added?: { asset: string; x: number; y: number; startOnly?: boolean }[] }).added?.filter((a) => !a.startOnly) ?? [],
  WORLD_SLOTS,
);
export const GARDEN = GARDEN_PLOT.rect;
export const DOOR_TILES = GARDEN_PLOT.door;
export const SLOTS = GARDEN_PLOT.slots;

export const TILE_CH = 4;
export const TILE_LN = 2;

// ---- collision ------------------------------------------------------------
// The garden fence is laid out from single pieces (fence.ts gardenFencePiece,
// assets 'garden-fence-*'); each collides by its own drawn wood like any
// object (collision.ts), so the garden has no collider of its own.

// ---- interaction targets --------------------------------------------------
// Chebyshev distance from the player box to a tile box.
function boxDist(px: number, py: number, pw: number, ph: number, b: { x0: number; y0: number; x1: number; y1: number }): number {
  const dx = b.x0 > px + pw - 1 ? b.x0 - (px + pw - 1) : px > b.x1 ? px - b.x1 : 0;
  const dy = b.y0 > py + ph - 1 ? b.y0 - (py + ph - 1) : py > b.y1 ? py - b.y1 : 0;
  return Math.max(dx, dy);
}

// Chebyshev distance from the player box to a single tile.
export function tileDist(px: number, py: number, pw: number, ph: number, tx: number, ty: number): number {
  return boxDist(px, py, pw, ph, { x0: tx, y0: ty, x1: tx, y1: ty });
}


// ---- plant care -----------------------------------------------------------
const MIN = 60_000;

export type Thirst = 'low' | 'medium' | 'high';

export interface PlantCare {
  thirst: Thirst;
  waterEveryMs: number; // how often it must be watered
  growMs: number; // time to mature once planted (and kept alive)
  toleranceMs: number; // grace after a watering is due before it wilts
  hint: string; // the "key to grow" shown to the player
}

const LOW_WORDS = ['cactus', 'succulent', 'aloe', 'agave', 'desert', 'thorn', 'sage', 'stone', 'sand', 'dry', 'rock', 'bonsai'];
const HIGH_WORDS = ['fern', 'moss', 'lily', 'lotus', 'rice', 'reed', 'tropical', 'jungle', 'swamp', 'water', 'berry', 'mango', 'vine', 'melon', 'mint', 'dew'];

// small deterministic 0..1 from a string, for per-plant variance
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

// Context-fit care rules: a cactus tolerates neglect, a fern is thirsty.
// Deterministic per plant so the same plant always behaves the same.
export function careFor(name: string, category: Category | 'plant'): PlantCare {
  const p = name.toLowerCase();
  let thirst: Thirst = 'medium';
  if (LOW_WORDS.some((w) => p.includes(w))) thirst = 'low';
  else if (HIGH_WORDS.some((w) => p.includes(w))) thirst = 'high';
  else if (category === 'food') thirst = 'high'; // fruits/veg drink a lot

  const v = hash01(name); // 0..1 variance
  const scale = 0.8 + v * 0.4; // 0.8..1.2

  let waterEveryMs: number, growMs: number, toleranceMs: number;
  if (thirst === 'low') {
    waterEveryMs = 3 * MIN * scale;
    growMs = 8 * MIN * scale;
    toleranceMs = 4 * MIN;
  } else if (thirst === 'high') {
    waterEveryMs = 1 * MIN * scale;
    growMs = 3.5 * MIN * scale;
    toleranceMs = 1 * MIN;
  } else {
    waterEveryMs = 2 * MIN * scale;
    growMs = 6 * MIN * scale;
    toleranceMs = 2.5 * MIN;
  }

  const wm = Math.round(waterEveryMs / MIN);
  const gm = Math.round(growMs / MIN);
  const hint =
    thirst === 'low'
      ? `Hardy and drought-loving. Water about every ${wm} min — it forgives a late soak. Matures in ~${gm} min.`
      : thirst === 'high'
        ? `Thirsty! Water about every ${wm} min or it wilts fast. Rewards you quickly — matures in ~${gm} min.`
        : `Keep the soil damp: water about every ${wm} min. Matures in ~${gm} min. Don't let it dry out for too long.`;

  return { thirst, waterEveryMs, growMs, toleranceMs, hint };
}

// ---- crops ----------------------------------------------------------------
export type CropStage = 'growing' | 'ready' | 'failed';

// What a harvested crop yields back to the player.
export type Harvest =
  | { kind: 'base'; it: ItemType }
  | { kind: 'owned'; item: ShopItem };

export interface PlantedCrop {
  id: string;
  slot: number;
  name: string;
  sprite: string[];
  care: PlantCare;
  harvest: Harvest;
  plantedAt: number; // worldTime ms
  lastWateredAt: number;
  stage: CropStage;
  dormant?: boolean; // a seed waiting for its first watering (seedCrop)
  // Water-grown crops (seedCrop): the water bar's level (0..1) as of fillAt.
  // Pouring raises it, full = grown; between pours it drains (BAR_DRAIN_MS),
  // then the drop drains (DRY_MS) and the plant dries out. See waterLevel.
  fill?: number;
  fillAt?: number;
  // the fullest its water bar has been (its sprout stays once grown)
  peak?: number;
}

// A full water bar runs dry in this long; then the drop empties in DRY_MS.
export const BAR_DRAIN_MS = 2 * 60_000;
export const DRY_MS = 3 * 60_000;
// Pouring time for an empty bar to fill (4 segments, ~1 s each).
export const POUR_FILL_MS = 4_000;

// The live water bar level and drop level of a water-grown crop.
export function waterLevel(c: PlantedCrop, wt: number): { bar: number; drop: number } {
  const fill = c.fill ?? 0;
  if (c.stage === 'ready' || fill >= 1) return { bar: 1, drop: 1 };
  const since = Math.max(0, wt - (c.fillAt ?? wt));
  const emptyAfter = fill * BAR_DRAIN_MS;
  if (since < emptyAfter) return { bar: fill - since / BAR_DRAIN_MS, drop: 1 };
  return { bar: 0, drop: Math.max(0, 1 - (since - emptyAfter) / DRY_MS) };
}
export const isFillCrop = (c: PlantedCrop) => c.fill !== undefined;

export interface CropStatus {
  thirsty: boolean;
  msToDue: number; // until watering is due (negative = overdue)
  msToFail: number; // until it wilts if not watered
  msToMature: number;
  progress: number; // 0..1 growth
}

// ---- placed-item effects --------------------------------------------------
// A crafted item placed near the beds can bend a slot's timings (see
// craft/functions.ts). The three functions below take the already-aggregated,
// already-clamped bundle for THIS slot and stay pure — App.tsx owns computing
// it from placedItems. Defaulting to NO_EFFECT keeps every plain call valid.
export interface SlotEffect {
  growMult: number; // multiplies growMs — below 1 matures sooner
  toleranceMult: number; // multiplies toleranceMs — above 1 survives thirst longer
  yieldBonus: number; // extra crops at harvest
}

export const NO_EFFECT: SlotEffect = { growMult: 1, toleranceMult: 1, yieldBonus: 0 };

export function cropStatus(c: PlantedCrop, wt: number, fx: SlotEffect = NO_EFFECT): CropStatus {
  if (isFillCrop(c)) {
    const { bar, drop } = waterLevel(c, wt);
    const toFail = ((c.fill ?? 0) * BAR_DRAIN_MS + DRY_MS) - Math.max(0, wt - (c.fillAt ?? wt));
    return { thirsty: bar <= 0 || drop < 1, msToDue: bar * BAR_DRAIN_MS, msToFail: toFail, msToMature: Infinity, progress: bar };
  }
  const dueAt = c.lastWateredAt + c.care.waterEveryMs;
  const failAt = dueAt + c.care.toleranceMs * fx.toleranceMult;
  const growMs = c.care.growMs * fx.growMult;
  const matureAt = c.plantedAt + growMs;
  return {
    thirsty: wt > dueAt,
    msToDue: dueAt - wt,
    msToFail: failAt - wt,
    msToMature: matureAt - wt,
    progress: Math.max(0, Math.min(1, (wt - c.plantedAt) / growMs)),
  };
}

// Pure stage transition, evaluated on the clock tick.
export function advanceStage(c: PlantedCrop, wt: number, fx: SlotEffect = NO_EFFECT): CropStage {
  if (c.stage !== 'growing') return c.stage;
  if (isFillCrop(c)) {
    if ((c.fill ?? 0) >= 1) return 'ready';
    return waterLevel(c, wt).drop <= 0 ? 'failed' : 'growing';
  }
  const dueAt = c.lastWateredAt + c.care.waterEveryMs;
  const failAt = dueAt + c.care.toleranceMs * fx.toleranceMult;
  const matureAt = c.plantedAt + c.care.growMs * fx.growMult;
  if (wt > failAt) return 'failed';
  if (wt >= matureAt) return 'ready';
  return 'growing';
}

// ---- slot sprites ---------------------------------------------------------
export const EMPTY_SLOT = ['   ', '.:.'];
const SPROUT_1 = ['   ', ' , '];
const SPROUT_2 = [' v ', ' | '];
const SPROUT_3 = ['\\|/', ' | '];
const WILTED = ['x_x', '/|\\'];

// The crops' pixel art (src/data/crops.json, baked by
// scripts/bake-crops.mjs from assets/refs/crops), in its own colours
export interface CropLook {
  sprite: string[];
  colors?: string[];
  palette?: Record<string, string>;
}
type CropArt = 'sprout' | 'strawberryPlant' | 'pumpkin' | 'strawberry';
export const CROP_ART = cropsData as unknown as Record<CropArt, Required<CropLook>>;
// a seed sprouts once its water bar has been a quarter full
export const SPROUT_AT = 0.25;

// How a crop looks in its bed slot: a seed sprouts into a leaf once its bar
// was a quarter full, and grows into a strawberry plant or a pumpkin by what
// it was; the rest (glyph stages, other plants) as text.
export function cropLook(c: PlantedCrop, wt: number, fx: SlotEffect = NO_EFFECT): CropLook {
  if (c.stage === 'ready' && c.harvest.kind === 'base') {
    if (c.harvest.it === 'strawberry') return CROP_ART.strawberryPlant;
    if (c.harvest.it === 'pumpkin') return CROP_ART.pumpkin;
  }
  if (c.stage === 'growing' && isFillCrop(c) && (c.peak ?? c.fill ?? 0) >= SPROUT_AT) return CROP_ART.sprout;
  return { sprite: slotSprite(c, wt, fx) };
}

// The little sprite shown in a bed slot for the crop's current state.
export function slotSprite(c: PlantedCrop, wt: number, fx: SlotEffect = NO_EFFECT): string[] {
  if (c.stage === 'failed') return WILTED;
  if (c.stage === 'ready') return c.sprite;
  const { progress } = cropStatus(c, wt, fx);
  if (progress < 0.34) return SPROUT_1;
  if (progress < 0.7) return SPROUT_2;
  return SPROUT_3;
}

// Build a freshly planted crop, deriving its care profile from its name.
export function createCrop(
  slot: number,
  name: string,
  sprite: string[],
  category: Category | 'plant',
  harvest: Harvest,
  wt: number,
): PlantedCrop {
  return {
    id: `crop-${wt}-${slot}-${Math.floor(Math.random() * 1e6)}`,
    slot,
    name,
    sprite,
    care: careFor(name, category),
    harvest,
    plantedAt: wt,
    lastWateredAt: wt,
    stage: 'growing',
    fill: 0,
    fillAt: wt,
  };
}

// Base world items that make sense to plant (stones, dates, flowers and the
// harvests are excluded).
export const PLANTABLE_BASE: ItemType[] = ['seed', 'cactus', 'fern', 'iceflower'];

// A seed grows by water (its water bar, see waterLevel) into a Sunbloom: it
// dries out if it's left without water (DRY_MS after the bar runs empty).
export const SEED_GROW_MS = 45_000;
// `kind`: Mitchy's gift seed grows strawberries or a pumpkin (same care and
// timing); any other seed grows a Sunbloom.
const SEED_GROWS: Record<'bloom' | 'strawberry' | 'pumpkin', string> = {
  bloom: 'Sunbloom',
  strawberry: 'Strawberries',
  pumpkin: 'Pumpkin',
};
export function seedCrop(slot: number, sprite: string[], wt: number, kind: 'bloom' | 'strawberry' | 'pumpkin' = 'bloom'): PlantedCrop {
  const name = SEED_GROWS[kind];
  return {
    id: `crop-${wt}-${slot}-${Math.floor(Math.random() * 1e6)}`,
    slot,
    name,
    sprite,
    care: {
      thirst: 'medium',
      waterEveryMs: 1_000,
      growMs: SEED_GROW_MS,
      toleranceMs: 24 * 60 * MIN,
      hint: kind === 'bloom' ? 'A fresh seed. Fill its water bar and it grows into a Sunbloom.' : 'Mitchy’s gift. Fill its water bar and see what grows.',
    },
    harvest: { kind: 'base', it: kind },
    plantedAt: wt,
    lastWateredAt: wt,
    stage: 'growing',
    fill: 0,
    fillAt: wt,
  };
}

// Is an entity/spawn inside the garden footprint? Used to keep wild spawns out.
export function inGarden(x: number, y: number, plot: GardenPlot = GARDEN_PLOT): boolean {
  const { x0, y0, x1, y1 } = plot.rect;
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

// Just the fence RING (rails and side posts), not the interior. Placement uses
// this rather than inGarden so crafted items can sit among the beds — an
// item's effect radius is measured to the crop slots, so it has to be able to
// get near them (see placement.ts).
export function isGardenFence(x: number, y: number, plot: GardenPlot = GARDEN_PLOT): boolean {
  if (!inGarden(x, y, plot)) return false;
  const { x0, y0, x1, y1 } = plot.rect;
  return x === x0 || x === x1 || y === y0 || y === y1;
}

// A planting bed itself — kept clear so an item never sits on top of a crop.
export function isCropSlot(x: number, y: number, plot: GardenPlot = GARDEN_PLOT): boolean {
  return plot.slots.some((s) => s.x === x && s.y === y);
}
