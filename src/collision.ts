// Pixel-precise collision: every object blocks exactly where its sprite has a
// visible cell, and nowhere else.
//
// A sprite's "pixels" are its glyph-grid cells. A cell is SOLID when it is
// drawn: it has a glyph, or a background colour of its own (`bg`, e.g. a
// stone's opaque cells or the boardwalk's planks). It is NOT solid when it is
// transparent, or decorative: grass painted round an object's foot (an
// asset's `generated.grass` keys), keys drawn without a backing to melt into
// the ground (`blend`), the grass at a stone's foot, the grass rows below a
// fence piece (`foot`). Shadows are their own layer (shadows.ts), never part
// of a sprite, so they never collide.
//
// The mask is built once per sprite (cached on the sprite array itself, so a
// redrawn, imported or edited sprite gets a fresh one and an unchanged one is
// never rebuilt). Position, scale and rotation are applied when testing, so
// every copy of an asset shares one mask.
//
// The player collides by a small FEET box (see feetRect), swept over the step
// it takes, so it never jumps a one-pixel wall and never snags on art its
// body merely overlaps (that's depth: the body is drawn in front or behind).
import { TILE_CH, TILE_LN, GROUND_W, GROUND_H, PLAYER_SCALE, spriteTiles, islandClass, type Ent } from './world';
import { CH_EM } from './font';
import { elevationOn, elevIndex, elevLevel, elevFace } from './elevation';
import * as S from './sprites';

// ---- the masks -----------------------------------------------------------------
export interface PixelMask {
  w: number; // columns (the sprite's widest row)
  h: number; // rows
  bits: Uint8Array; // w*h, row-major, 1 = solid
  solid: number; // how many cells are solid
}

// what a mask is derived from (everything that changes which cells are drawn)
export interface MaskSource {
  sprite: string[];
  colors?: string[];
  bg?: string[];
  deco?: string; // decorative palette keys (asset grass, stone-foot grass)
  blend?: string; // keys drawn without a backing (they melt into the ground)
  foot?: number; // grass rows below the object (fence pieces)
}

interface CacheEntry {
  colors?: string[];
  bg?: string[];
  deco: string;
  foot: number;
  mask: PixelMask;
}
const CACHE = new WeakMap<string[], CacheEntry[]>();
let builds = 0; // masks built so far (the tests read it: unchanged art is never rebuilt)
export const maskBuilds = () => builds;

const realKey = (k: string | undefined) => !!k && k !== ' ' && k !== '.';

function buildMask(src: MaskSource, deco: string, foot: number): PixelMask {
  builds++;
  const { sprite, colors, bg } = src;
  const h = sprite.length;
  const w = Math.max(0, ...sprite.map((l) => l.length));
  const bits = new Uint8Array(w * h);
  let solid = 0;
  const lastRow = h - foot; // rows from here down are the grass foot
  for (let y = 0; y < lastRow; y++) {
    const row = sprite[y];
    const crow = colors?.[y];
    const brow = bg?.[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x] ?? ' ';
      const ck = crow?.[x];
      const bk = brow?.[x];
      // a glyph counts unless its colour is decorative
      const glyph = ch !== ' ' && !(realKey(ck) && deco.includes(ck!));
      // a cell fill of its own counts unless it is decorative
      const fill = realKey(bk) && !deco.includes(bk!);
      if (glyph || fill) {
        bits[y * w + x] = 1;
        solid++;
      }
    }
  }
  return { w, h, bits, solid };
}

export function pixelMask(src: MaskSource): PixelMask {
  const deco = (src.deco ?? '') + (src.blend ?? '');
  const foot = src.foot ?? 0;
  let list = CACHE.get(src.sprite);
  const hit = list?.find((c) => c.colors === src.colors && c.bg === src.bg && c.deco === deco && c.foot === foot);
  if (hit) return hit.mask;
  const mask = buildMask(src, deco, foot);
  if (!list) CACHE.set(src.sprite, (list = []));
  list.push({ colors: src.colors, bg: src.bg, deco, foot, mask });
  return mask;
}

// ---- where a sprite's cells are on the map ---------------------------------------
// The renderer (App.tsx entPlacement) draws an unrotated sprite with its
// visible top-left at (x, y) tiles and each cell `scale` ch wide and `scale`
// lines tall; a rotated one turns about its own centre, placed on the centre
// of its rotated tile box. Rotation happens in real (em) space, where a
// character is CH_EM em wide, exactly like the CSS rotate does.
export type Placed = Pick<Ent, 'x' | 'y' | 'sprite' | 'scale' | 'rotation'>;

// The sprite cells (column/row range, half-open) a world rect (ch / lines,
// half-open) touches, or null when it misses the sprite entirely.
function cellRange(e: Placed, m: PixelMask, X0: number, Y0: number, X1: number, Y1: number) {
  const k = e.scale ?? 1;
  const rot = e.rotation ?? 0;
  let cmin: number, cmax: number, rmin: number, rmax: number;
  if (!rot) {
    const ox = e.x * TILE_CH;
    const oy = e.y * TILE_LN;
    cmin = (X0 - ox) / k;
    cmax = (X1 - ox) / k;
    rmin = (Y0 - oy) / k;
    rmax = (Y1 - oy) / k;
  } else {
    const rb = spriteTiles(e.sprite, k, rot);
    const cx = (e.x + rb.wT / 2) * TILE_CH;
    const cy = (e.y + rb.hT / 2) * TILE_LN;
    cmin = rmin = Infinity;
    cmax = rmax = -Infinity;
    for (const [X, Y] of [
      [X0, Y0],
      [X1, Y0],
      [X0, Y1],
      [X1, Y1],
    ]) {
      // to em about the centre, undo the clockwise turns, back to cells
      let dx = (X - cx) * CH_EM;
      let dy = Y - cy;
      for (let i = 0; i < rot; i++) [dx, dy] = [dy, -dx];
      const c = dx / CH_EM / k + m.w / 2;
      const r = dy / k + m.h / 2;
      cmin = Math.min(cmin, c);
      cmax = Math.max(cmax, c);
      rmin = Math.min(rmin, r);
      rmax = Math.max(rmax, r);
    }
  }
  const EPS = 1e-6; // touching edges don't overlap
  const c0 = Math.max(0, Math.floor(cmin + EPS));
  const c1 = Math.min(m.w, Math.ceil(cmax - EPS));
  const r0 = Math.max(0, Math.floor(rmin + EPS));
  const r1 = Math.min(m.h, Math.ceil(rmax - EPS));
  if (c0 >= c1 || r0 >= r1) return null;
  return { c0, c1, r0, r1 };
}

// The world-space box (ch / lines) a placed sprite covers — the broad phase.
export function spriteBounds(e: Placed, cols = Math.max(...e.sprite.map((l) => l.length))): Rect {
  const k = e.scale ?? 1;
  const rot = e.rotation ?? 0;
  const cw = cols * k;
  const rh = e.sprite.length * k;
  if (!rot) return { x0: e.x * TILE_CH, y0: e.y * TILE_LN, x1: e.x * TILE_CH + cw, y1: e.y * TILE_LN + rh };
  const rb = spriteTiles(e.sprite, k, rot);
  const cx = (e.x + rb.wT / 2) * TILE_CH;
  const cy = (e.y + rb.hT / 2) * TILE_LN;
  // a quarter turn swaps the em extents: width cw ch = cw*CH_EM em tall
  const odd = rot % 2 === 1;
  const hw = odd ? (rh / CH_EM) / 2 : cw / 2; // half width, ch
  const hh = odd ? (cw * CH_EM) / 2 : rh / 2; // half height, lines
  return { x0: cx - hw, y0: cy - hh, x1: cx + hw, y1: cy + hh };
}

// Does any solid cell of the placed mask overlap the world rect?
export function maskHitsRect(e: Placed, m: PixelMask, X0: number, Y0: number, X1: number, Y1: number): boolean {
  if (!m.solid) return false;
  const b = spriteBounds(e, m.w);
  if (X1 <= b.x0 || X0 >= b.x1 || Y1 <= b.y0 || Y0 >= b.y1) return false; // broad phase
  const r = cellRange(e, m, X0, Y0, X1, Y1);
  if (!r) return false;
  for (let y = r.r0; y < r.r1; y++) {
    const base = y * m.w;
    for (let x = r.c0; x < r.c1; x++) if (m.bits[base + x]) return true;
  }
  return false;
}

// ---- hand edits on top of the automatic mask (the Collision Mask Editor) ------
// Per group (asset type), one string per sprite row, one char per cell:
//   '.' (or past the row's end) = automatic, 'o' = open (never collides),
//   '#' = solid (always collides). The sprite itself is never touched, and a
// redrawn sprite still updates every cell that wasn't edited.
export type MaskEdit = string[];
export const EDIT_AUTO = '.';
export const EDIT_OPEN = 'o';
export const EDIT_SOLID = '#';

const EDITED = new WeakMap<PixelMask, WeakMap<MaskEdit, PixelMask>>();
export function applyMaskEdit(base: PixelMask, edit: MaskEdit | undefined): PixelMask {
  if (!edit || !edit.length) return base;
  let per = EDITED.get(base);
  if (!per) EDITED.set(base, (per = new WeakMap()));
  const hit = per.get(edit);
  if (hit) return hit;
  const bits = base.bits.slice();
  for (let y = 0; y < Math.min(base.h, edit.length); y++) {
    const row = edit[y];
    for (let x = 0; x < Math.min(base.w, row.length); x++) {
      if (row[x] === EDIT_OPEN) bits[y * base.w + x] = 0;
      else if (row[x] === EDIT_SOLID) bits[y * base.w + x] = 1;
    }
  }
  let solid = 0;
  for (let i = 0; i < bits.length; i++) solid += bits[i];
  const m = { w: base.w, h: base.h, bits, solid };
  per.set(edit, m);
  return m;
}

// tidy an edit: trailing auto cells and rows dropped; undefined when nothing is left
export function trimMaskEdit(edit: MaskEdit): MaskEdit | undefined {
  const rows = edit.map((r) => r.replace(/\.+$/, ''));
  while (rows.length && !rows[rows.length - 1]) rows.pop();
  return rows.length ? rows : undefined;
}

// The automatic mask of an entity's drawn art (no hand edits)
export function autoMask(e: Ent & { deco?: string }): PixelMask {
  return pixelMask({ sprite: e.sprite, colors: e.colors, bg: e.bg, deco: e.deco, blend: e.blend, foot: e.foot });
}

// The mask an entity collides with: its drawn art, plus its group's hand edits
export function entMask(e: Ent & { deco?: string }, doc?: CollisionDoc): PixelMask {
  const base = autoMask(e);
  const edit = doc?.masks?.[groupOf(e)];
  return edit ? applyMaskEdit(base, edit) : base;
}

// ---- collision settings (the editor; saved in world.json's `collision`) ---------
// An object group is an asset type: every copy of one asset. Each group is
// on unless switched off; a single object can override its group, and
// resetting the override makes it follow the group again.
export interface CollisionDoc {
  groups?: Record<string, boolean>; // group -> on/off (only where it differs from the default)
  objects?: Record<string, boolean>; // object id -> its own override
  masks?: Record<string, MaskEdit>; // group -> hand edits on its automatic mask
}

export type GroupEnt = Pick<Ent, 'kind' | 'asset' | 'solidMask'>;
export const groupOf = (e: GroupEnt) => e.asset ?? `kind:${e.kind}`;

// Ground you walk ON, not into: these groups start with collision off, so the
// game plays as before (they never blocked). Every other group, including
// every new one, starts on.
// So do the groups whose old collider was deliberately blank (grass, flowers).
const WALK_ON_KINDS = new Set(['grasshalm', 'flowerplus', 'bridge', 'gardenslot', 'gardenbed', 'cliff']);
const BLANK = new WeakMap<string[], boolean>();
function blankMask(m: string[] | undefined): boolean {
  if (!m) return false;
  let b = BLANK.get(m);
  if (b === undefined) BLANK.set(m, (b = m.every((r) => !/[^ ]/.test(r))));
  return b;
}
export function groupDefault(e: GroupEnt): boolean {
  if (WALK_ON_KINDS.has(e.kind)) return false;
  return !blankMask(e.solidMask);
}

export interface CollisionState {
  on: boolean;
  source: 'object' | 'group' | 'default';
  group: string;
  groupOn: boolean; // what the group says (its own setting or its default)
}
export function collisionState(e: GroupEnt & { id: string }, doc: CollisionDoc | undefined): CollisionState {
  const group = groupOf(e);
  const g = doc?.groups?.[group];
  const groupOn = g ?? groupDefault(e);
  const own = doc?.objects?.[e.id];
  if (own !== undefined) return { on: own, source: 'object', group, groupOn };
  return { on: groupOn, source: g !== undefined ? 'group' : 'default', group, groupOn };
}
export const collides = (e: GroupEnt & { id: string }, doc: CollisionDoc | undefined) => collisionState(e, doc).on;

// ---- the player's feet -----------------------------------------------------------
// From the player's own art: the bottom rows of the idle sprite, where the
// shoes are, as drawn at PLAYER_SCALE (the rig's top-left is the player's
// tile x/y; the art is bottom-anchored there, see App.tsx playerOffX/Y).
// Widened to at least FEET_MIN_W so a one-cell sliver can't slip between
// the shoes, and centred on them.
const FEET_ROWS = 4;
const FEET_MIN_W = 3; // ch
export const PLAYER_FEET = (() => {
  const spr = S.PLAYER;
  const rows = spr.length;
  let c0 = Infinity;
  let c1 = -Infinity;
  for (let y = rows - FEET_ROWS; y < rows; y++) {
    const l = spr[y] ?? '';
    for (let x = 0; x < l.length; x++)
      if (l[x] !== ' ') {
        c0 = Math.min(c0, x);
        c1 = Math.max(c1, x + 1);
      }
  }
  if (!isFinite(c0)) {
    c0 = 0;
    c1 = Math.max(...spr.map((l) => l.length));
  }
  const k = PLAYER_SCALE;
  const mid = ((c0 + c1) / 2) * k;
  const w = Math.max(FEET_MIN_W, (c1 - c0) * k);
  return { x0: mid - w / 2, x1: mid + w / 2, y0: (rows - FEET_ROWS) * k, y1: rows * k }; // relative to the rig, ch / lines
})();

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
// the feet at player tile (px, py), world ch / lines
export function feetRect(px: number, py: number): Rect {
  const ox = px * TILE_CH;
  const oy = py * TILE_LN;
  return { x0: ox + PLAYER_FEET.x0, y0: oy + PLAYER_FEET.y0, x1: ox + PLAYER_FEET.x1, y1: oy + PLAYER_FEET.y1 };
}
// the feet swept from one tile to the next (everything they pass over), so
// a wall thinner than a step still stops them; only for a step to a
// neighbouring tile (a test further away is a look-ahead, not a step)
export function sweptFeet(from: { x: number; y: number } | null, px: number, py: number): Rect {
  const b = feetRect(px, py);
  if (!from || Math.abs(from.x - px) > 1 || Math.abs(from.y - py) > 1) return b;
  const a = feetRect(from.x, from.y);
  return { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) };
}

// ---- the cliffs ------------------------------------------------------------------
// One ground cell is 1ch x 1 line. A cell is rock when the terraces
// (elevation.ts) put a face on it, or — where the terraces don't decide that
// cell — the baked island's picture has cliff there. Every such cell blocks,
// the smallest stone included; the cells between them never do. Stairs and
// slopes are not faces, so they stay walkable.
export function cliffCell(cx: number, cy: number): boolean {
  if (cx < 0 || cy < 0 || cx >= GROUND_W || cy >= GROUND_H) return false;
  if (elevationOn()) {
    const i = elevIndex(cx, cy);
    if (i >= 0 && elevFace(i) >= 0) return true;
    if (i >= 0 && elevLevel(i)) return false; // the terraces decide this cell: level ground
  }
  return islandClass(cx, cy) === 'c';
}
export function cliffHitsRect(r: Rect): boolean {
  const EPS = 1e-6;
  const x0 = Math.floor(r.x0 + EPS);
  const x1 = Math.ceil(r.x1 - EPS);
  const y0 = Math.floor(r.y0 + EPS);
  const y1 = Math.ceil(r.y1 - EPS);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (cliffCell(x, y)) return true;
  return false;
}

// ---- the player's step ------------------------------------------------------------
// Do the feet (a rect from feetRect / sweptFeet) touch a solid pixel: of an
// object whose collision is on, or of the cliffs? Mitchy, the house's
// invisible walls ('blocker') and hotspots are not pixels (App.tsx blocked()
// handles the first two); sailing, the stones in the water don't count.
export function pixelBlocked(
  ents: readonly Ent[],
  doc: CollisionDoc | undefined,
  feet: Rect,
  opts: { excludeId?: string; riding?: boolean } = {},
): boolean {
  for (const e of ents) {
    if (e.id === opts.excludeId) continue;
    if (e.kind === 'hotspot' || e.kind === 'cat' || e.kind === 'blocker') continue;
    if (e.kind === 'boulder' && opts.riding) continue;
    if (!collides(e, doc)) continue;
    if (maskHitsRect(e, entMask(e, doc), feet.x0, feet.y0, feet.x1, feet.y1)) return true;
  }
  return cliffHitsRect(feet);
}
