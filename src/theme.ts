// ---------------------------------------------------------------------------
// THE ENVIRONMENT THEME — every colour of the world's nature in one place.
//
//   src/data/theme.json   named presets; `active` is the one the game uses
//     swatches            named colours ("grass.base", "water.deep", …)
//     grade               a colour grade over all of them: saturation,
//                         brightness, contrast, warmth, a tint
//
// The terrain (terrain.ts), the canvas sparkles and foam (TerrainCanvas.tsx),
// the map's sea (GameMap.tsx) and the palm, flower and grass-tuft sprites
// (sprites.ts) all read their colours from here, graded. The house, the
// shop, Mitchy, the pond and the player keep their own colours: the grade
// never touches them.
//
// The world editor's Theme tab (src/editor/ThemeTab.tsx) edits a working
// copy live; preview() swaps it in and every consumer repaints. Saving
// writes theme.json through the dev server (vite.config.ts).
// ---------------------------------------------------------------------------
import themeData from './data/theme.json';
import { NEW_DESIGN } from './design';
import { NEW_LAYOUT } from './layout';

export interface Grade {
  saturation: number; // 1 = as is, 0 = grey
  brightness: number; // 1 = as is
  contrast: number; // 1 = as is
  warmth: number; // -1 cool … 0 … +1 warm
  tint: string; // a colour every swatch is pulled toward…
  tintAmount: number; // …by this much (0 – 1)
}
export interface ThemePreset {
  grade: Grade;
  swatches: Record<string, string>;
  // the characters keep their own colours (the grade never touches them);
  // only how saturated they are can be tuned (1 = as drawn)
  characters?: { player: number; mitchy: number };
  // the stone assets (src/data/assets/*stone-*.json): their colours follow
  // the stoneAsset.* swatches, then this saturation / brightness (1 = as drawn)
  stones?: StoneLook;
  // how dark the ground shade around objects is (terrain.ts AO; 0 = none, 1 = as designed)
  groundShadow?: number;
  // the ponds (src/data/assets/pond-*.json): saturation, brightness, a tint
  // and how fast their water moves
  pond?: PondLook;
  // drifting cloud shadows over the world (src/CloudShadows.tsx)
  clouds?: CloudLook;
}
export interface CloudLook {
  on: boolean;
  colour: string; // the shade's colour (multiplied over everything)
  strength: number; // 1 = as designed (about 14 % in a cloud's core)
  size: number; // 1 = ~28 ground blocks wide on average (4x the player's width)
  density: number; // 1 = ~1 on screen on average (0-2, sometimes 3)
  speed: number; // 1 = a gentle drift
  direction: number; // degrees, 0 = toward the east, 90 = toward the south
  // (these: 1 = as designed, 0 = none)
  sizeSpread: number; // how much the clouds differ in size
  speedSpread: number; // how much they differ in speed
  softness: number; // how wide the stepped edge is (0 = a hard edge)
  roughness: number; // how ragged the outline is (0 = smooth round lobes)
  morph: number; // how fast a cloud changes its shape (0 = never)
  weather: number; // how much busy and quiet spells differ (0 = steady)
  pairs: number; // 0-1: the chance that a cloud brings a companion
}
export const CLOUD_DEFAULT: CloudLook = { on: true, colour: '#5b6b35', strength: 1, size: 1, density: 1, speed: 1, direction: 15, sizeSpread: 1, speedSpread: 1, softness: 1, roughness: 1, morph: 1, weather: 1, pairs: 0.22 };
export interface PondLook {
  saturation: number;
  brightness: number;
  tint: string;
  tintAmount: number;
  speed?: number; // the water's animation: 1 = as made, 0 = still
}
const POND_DEFAULT: PondLook = { saturation: 1, brightness: 1, tint: '#5aa0c8', tintAmount: 0, speed: 1 };
export interface StoneLook {
  saturation: number;
  brightness: number;
}
export type Character = 'player' | 'mitchy';
export interface ThemeDoc {
  active: string;
  presets: Record<string, ThemePreset>;
}

// The editor's list: every swatch, grouped and labelled, in display order
export const SWATCH_GROUPS: { title: string; swatches: [string, string][] }[] = [
  {
    title: 'Grass',
    swatches: [
      ['grass.base', 'ground'],
      ['grass.light', 'light patches'],
      ['grass.dark', 'dark patches'],
      ['grass.rim', 'toward the coast'],
      ['grass.glyph', 'grass glyphs'],
    ],
  },
  {
    // the grass halm asset (the small grass tufts): each blade runs from its
    // tip through the middle colour to its base
    title: 'Grass halm',
    swatches: [
      ['grassTuft.tip', 'blade tips (lightest)'],
      ['grassTuft.mid', 'blade middle'],
      ['grassTuft.base', 'blade base (darkest)'],
    ],
  },
  {
    title: 'Player',
    swatches: [['player.shadow', 'shadow under the player']],
  },
  {
    // the stone assets: each colour of their drawings moves with the swatch
    // of its kind (assets.ts); saturation and brightness are sliders below
    title: 'Stones',
    swatches: [
      ['stoneAsset.light', 'lit stone'],
      ['stoneAsset.mid', 'stone'],
      ['stoneAsset.shadow', 'stone in shadow'],
      ['stoneAsset.moss', 'moss'],
      ['stoneAsset.grass', 'grass at the foot'],
    ],
  },
  {
    title: 'Bushes',
    swatches: [
      ['bush.dark', 'shadow'],
      ['bush.mid', 'body'],
      ['bush.light', 'lit'],
      ['bush.glyph', 'glyphs'],
      ['bush.glyphDark', 'glyphs, dark'],
      ['bush.fringeGlyph', 'glyphs at the sand'],
    ],
  },
  {
    title: 'Sand',
    swatches: [
      ['sand.base', 'sand'],
      ['sand.outer', 'outer sand'],
      ['sand.wet', 'wet sand'],
      ['sand.damp', 'damp sand near the water'],
      ['sand.shore', 'wet sand at the waterline'],
      ['sand.grassLight', 'sunlit grass at the sand'],
      ['sand.grassStraw', 'straw between grass and sand'],
      ['sand.glyph', 'grain'],
      ['sand.wetGrain', 'wet grain'],
    ],
  },
  {
    title: 'Water',
    swatches: [
      ['water.shallow', 'shallows'],
      ['water.shallow2', 'shallows, deeper'],
      ['water.base', 'water'],
      ['water.deep', 'deep'],
      ['water.deepest', 'deepest'],
      ['water.glyph', 'glyphs'],
      ['water.sparkle', 'sparkles'],
      ['water.foam', 'foam'],
      ['water.sheen', 'water film on the sand'],
      ['water.mapBackdrop', 'map edge'],
    ],
  },
  {
    title: 'Ground paint',
    swatches: [
      ['ground.dirt', 'dirt'],
      ['ground.dirtRim', 'dirt edge'],
      ['ground.dirtPebble', 'dirt pebbles'],
      ['ground.meadow', 'meadow'],
      ['ground.meadowGlyph', 'meadow grass'],
      ['ground.stone', 'stone ground'],
      ['ground.stoneRim', 'stone ground edge'],
      ['ground.stoneGlyph', 'stone ground glyphs'],
      ['ground.slab', 'stepping stones'],
      ['ground.slabRim', 'stepping stone edge'],
      ['ground.slabGlyph', 'stepping stone glyphs'],
    ],
  },
  {
    title: 'Rocks',
    swatches: [
      ['rock.base', 'rock'],
      ['rock.dark', 'rock, dark'],
      ['rock.glyph', 'rock glyphs'],
      ['stone.base', 'beach stones'],
      ['stone.light', 'beach stones, lit'],
    ],
  },
  {
    title: 'Palm',
    swatches: [
      ['palm.frondLit', 'fronds, lit'],
      ['palm.frond', 'fronds'],
      ['palm.curtain', 'dead fronds'],
      ['palm.curtainLit', 'dead fronds, lit'],
      ['palm.trunkLit', 'trunk, lit'],
      ['palm.trunk', 'trunk'],
      ['palm.trunkShade', 'trunk, shade'],
      ['palm.date', 'dates'],
      ['palm.dateLit', 'dates, lit'],
      ['palm.stem', 'date stems'],
    ],
  },
  {
    title: 'Flowers',
    swatches: [
      ['flower.petal', 'flower petals'],
      ['flower.centre', 'flower centre'],
      ['flower.whitePetal', 'butter yellow flower petals'],
      ['flower.purplePetal', 'lilac flower petals'],
      ['flower.orangePetal', 'sugar blue flower petals'],
    ],
  },
];

export const NEUTRAL_GRADE: Grade = {
  saturation: 1,
  brightness: 1,
  contrast: 1,
  warmth: 0,
  tint: '#c8a878',
  tintAmount: 0,
};

// (the new layout, /1c, has its own preset; `active` in the file is the other links')
const SAVED = (NEW_LAYOUT ? { ...themeData, active: 'island_ref' } : themeData) as unknown as ThemeDoc;
// The new design's colours for the palm (variant A "Wiese") and the grass tufts (a shade darker than
// the meadow): UMSETZUNGSPLAN 1d and 1f. They win over the preset's own values; /alt keeps the old ones.
const NEW_DESIGN_SWATCHES: Record<string, string> = NEW_DESIGN
  ? {
      'palm.frondLit': '#b8dc84',
      'palm.frond': '#9cc46e',
      'palm.curtain': '#e9c46a',
      'palm.curtainLit': '#f0a050',
      'palm.trunkLit': '#e8b878',
      'palm.trunk': '#c98a58',
      'palm.trunkShade': '#f2ca90',
      'palm.date': '#f5c451',
      'palm.dateLit': '#ffda6e',
      'palm.stem': '#b08a48',
      'grassTuft.tip': '#80a15a',
      'grassTuft.mid': '#709151',
      'grassTuft.base': '#628349',
    }
  : {};

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

// The working copy: what the game shows right now (the editor changes it)
let doc: ThemeDoc = clone(SAVED);
let cur: ThemePreset = presetOf(doc, doc.active);
let rev = 0;
queueMicrotask(() => applyCharacters());
const cache = new Map<string, string>();
const listeners = new Set<() => void>();

function presetOf(d: ThemeDoc, name: string): ThemePreset {
  const p = d.presets[name] ?? d.presets[Object.keys(d.presets)[0]];
  return {
    grade: { ...NEUTRAL_GRADE, ...p.grade },
    swatches: { ...SAVED.presets[SAVED.active]?.swatches, ...p.swatches, ...NEW_DESIGN_SWATCHES },
    characters: { player: 1, mitchy: 1, ...p.characters },
    stones: { saturation: 1, brightness: 1, ...p.stones },
    groundShadow: p.groundShadow ?? 1,
    pond: { ...POND_DEFAULT, ...p.pond },
    clouds: { ...CLOUD_DEFAULT, ...p.clouds },
  };
}

// ---- colour maths ---------------------------------------------------------
type RGB = [number, number, number];
export const hexToRgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = ([r, g, b]: RGB) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

// One swatch through the grade. A neutral grade returns it unchanged.
export function applyGrade(hex: string, g: Grade): string {
  let [r, gg, b] = hexToRgb(hex).map((v) => v / 255) as RGB;
  // brightness, then contrast around mid-grey
  r *= g.brightness;
  gg *= g.brightness;
  b *= g.brightness;
  r = (r - 0.5) * g.contrast + 0.5;
  gg = (gg - 0.5) * g.contrast + 0.5;
  b = (b - 0.5) * g.contrast + 0.5;
  // saturation: toward / away from the colour's own luminance
  const l = 0.299 * r + 0.587 * gg + 0.114 * b;
  r = l + (r - l) * g.saturation;
  gg = l + (gg - l) * g.saturation;
  b = l + (b - l) * g.saturation;
  // warmth: red / yellow up, blue down (and the other way round)
  r += g.warmth * 0.06;
  gg += g.warmth * 0.02;
  b -= g.warmth * 0.07;
  // tint
  if (g.tintAmount > 0) {
    const [tr, tg, tb] = hexToRgb(g.tint).map((v) => v / 255);
    r += (tr - r) * g.tintAmount;
    gg += (tg - gg) * g.tintAmount;
    b += (tb - b) * g.tintAmount;
  }
  return toHex([r * 255, gg * 255, b * 255]);
}

// A swatch, graded, as '#rrggbb'
export function themeColor(name: string): string {
  let c = cache.get(name);
  if (c === undefined) {
    c = applyGrade(cur.swatches[name] ?? '#ff00ff', cur.grade);
    cache.set(name, c);
  }
  return c;
}
export const themeRgb = (name: string): RGB => hexToRgb(themeColor(name));

// A swatch as set, without the grade (for colours the grade never touches)
export const themeSwatch = (name: string): string => cur.swatches[name] ?? '#ff00ff';
export const groundShadow = (): number => cur.groundShadow ?? 1;
export const pondLook = (): PondLook => ({ ...POND_DEFAULT, ...cur.pond });
export function setPondLook(patch: Partial<PondLook>) {
  cur.pond = { ...POND_DEFAULT, ...cur.pond, ...patch };
  doc.presets[doc.active] = cur;
  changed();
}
export const cloudLook = (): CloudLook => ({ ...CLOUD_DEFAULT, ...cur.clouds });
export function setCloudLook(patch: Partial<CloudLook>) {
  cur.clouds = { ...CLOUD_DEFAULT, ...cur.clouds, ...patch };
  doc.presets[doc.active] = cur;
  changed();
}
export const stoneLook = (): StoneLook => ({ saturation: 1, brightness: 1, ...cur.stones });

// A colour between two swatches (0 = a, 1 = b), graded
export function themeMix(a: string, b: string, t: number): string {
  const x = hexToRgb(themeColor(a));
  const y = hexToRgb(themeColor(b));
  return toHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

// ---- live changes ---------------------------------------------------------
// Consumers that bake colours (the terrain field, the sprite palettes)
// subscribe and rebuild; React reads themeRevision() (useThemeRevision).
export function onThemeChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export const themeRevision = () => rev;

// The start screen keeps the other links' colours on the new layout, too (its
// map is made in them; see layout.ts startIslands). At once, not throttled:
// the terrain is drawn right after.
let gameColours: ThemePreset | null = null; // the game's, while the start screen's show
export function showStartColours(on: boolean) {
  if (!NEW_LAYOUT || on === !!gameColours) return;
  if (on) {
    gameColours = cur;
    const saved = clone(themeData) as unknown as ThemeDoc;
    cur = presetOf(saved, saved.active);
  } else {
    cur = gameColours!;
    gameColours = null;
  }
  cache.clear();
  rev += 1;
  applyCharacters();
  for (const fn of [...listeners]) fn();
}

// Throttled: a colour picker or slider fires on every pixel of a drag, and
// rebuilding the terrain takes a few hundred ms. Listeners run at most every
// EMIT_MS while dragging, and always once more after the last change.
const EMIT_MS = 200;
let lastEmit = 0;
let timer: number | null = null;
function emit() {
  timer = null;
  lastEmit = performance.now();
  for (const fn of [...listeners]) fn();
}
// The editor's own controls follow every change at once
const editListeners = new Set<() => void>();
export function onThemeEdit(fn: () => void): () => void {
  editListeners.add(fn);
  return () => editListeners.delete(fn);
}
// Player / Mitchy saturation: CSS variables the world's sprites read
// (styles.css .player-sprite and .ent.cat), so a change shows at once
function applyCharacters() {
  const c = cur.characters ?? { player: 1, mitchy: 1 };
  const root = document.documentElement.style;
  root.setProperty('--player-sat', String(c.player));
  root.setProperty('--mitchy-sat', String(c.mitchy));
}

function changed() {
  cache.clear();
  rev += 1;
  applyCharacters();
  for (const fn of [...editListeners]) fn();
  if (timer !== null) return;
  const wait = Math.max(0, EMIT_MS - (performance.now() - lastEmit));
  timer = window.setTimeout(() => requestAnimationFrame(emit), wait);
}

// ---- the editor's API -----------------------------------------------------
export const themeDoc = (): ThemeDoc => doc;
export const currentPreset = (): ThemePreset => cur;
export const activePresetName = (): string => doc.active;

export function setSwatch(name: string, hex: string) {
  cur.swatches[name] = hex;
  doc.presets[doc.active] = cur;
  changed();
}
export function setCharacterSaturation(who: Character, v: number) {
  cur.characters = { player: 1, mitchy: 1, ...cur.characters, [who]: v };
  doc.presets[doc.active] = cur;
  changed();
}
export function setGroundShadow(v: number) {
  cur.groundShadow = v;
  doc.presets[doc.active] = cur;
  changed();
}
export function setStoneLook(patch: Partial<StoneLook>) {
  cur.stones = { saturation: 1, brightness: 1, ...cur.stones, ...patch };
  doc.presets[doc.active] = cur;
  changed();
}
export function setGrade(patch: Partial<Grade>) {
  cur.grade = { ...cur.grade, ...patch };
  doc.presets[doc.active] = cur;
  changed();
}
export function selectPreset(name: string) {
  if (!doc.presets[name]) return;
  doc.active = name;
  cur = presetOf(doc, name);
  doc.presets[name] = cur;
  changed();
}
// A new preset starting from the current one
export function addPreset(name: string) {
  doc.presets[name] = clone(cur);
  selectPreset(name);
}
export function deletePreset(name: string) {
  if (Object.keys(doc.presets).length <= 1) return;
  delete doc.presets[name];
  if (doc.active === name) selectPreset(Object.keys(doc.presets)[0]);
  else changed();
}
// Throw away unsaved theme edits
export function revertTheme() {
  doc = clone(SAVED);
  cur = presetOf(doc, doc.active);
  changed();
}
export const themeDirty = () => JSON.stringify(doc) !== JSON.stringify(SAVED);
// What Save writes; afterwards it is the new saved state
export function themeForSave(): ThemeDoc {
  const d = clone(doc);
  return NEW_LAYOUT ? { ...d, active: (themeData as unknown as ThemeDoc).active } : d;
}
export function markThemeSaved() {
  const d = clone(doc);
  SAVED.active = d.active;
  SAVED.presets = d.presets;
}
