// ---------------------------------------------------------------------------
// ENVIRONMENT REACTIONS — how vegetation answers the player's feet.
//
// One system for every plant: an asset only belongs to a FAMILY (familyOf),
// and a family is a duration plus one function that says where its art cells
// are at a moment of the reaction. No sprite is ever skewed, turned or blurred:
// whole art cells move by whole cells, in a few held poses (like the player's
// walk cycle), and the rows at the base never move. Only a flower, three rows
// of big pixels, has petals that change their length (Pose.rects).
//
// Pure: poseOf() depends only on its arguments. EnvReactions.tsx decides when
// a reaction starts and plays it; ColoredSprite.tsx draws a pose.
// ---------------------------------------------------------------------------

import { M_PER_LINE, SHOVE, swayAt, swayMs } from './treePhysics';

export type Family = 'tuft' | 'flower' | 'bush' | 'crown';

// A pose: for every cell it draws, the cell of the sprite at rest that is
// shown there (its index y * w0 + x; -1 = nothing). The grid may reach past
// the sprite: `px` cells on both sides, `py` rows above; the base row stays.
export interface Pose {
  w: number;
  h: number;
  px: number;
  py: number;
  w0: number; // the resting sprite's columns
  src: Int32Array;
  // art finer than a cell (a flower's petals): plain rectangles instead of the
  // grid, in cells from the sprite's corner, each in the colour of a cell
  rects?: { x: number; y: number; w: number; h: number; of: number }[];
  // rows each resting column hangs lower: what hangs on it (fruit) goes along
  drop?: number[];
}

// ms from the first touch to the resting pose, and how long one pose is held
// (a tree's follows from how hard it is hit: crownMs)
export const REACT_MS: Record<Exclude<Family, 'crown'>, number> = { tuft: 320, flower: 440, bush: 460 };
export const crownMs = (v = SHOVE, scale = 1): number => swayMs(v, M_PER_LINE * scale);
export const POSE_MS = 40;

export function familyOf(e: { kind: string; asset?: string }): Family | null {
  if (e.kind === 'flowerplus' || e.kind === 'flower') return 'flower';
  if (e.kind === 'grasshalm' || (e.asset && /^grass/.test(e.asset))) return 'tuft';
  if (e.asset && /^bush-/.test(e.asset)) return 'bush';
  if (e.kind === 'palm' || (e.asset && /^palm/.test(e.asset))) return 'crown';
  return null;
}

// which part of the sprite the feet touch (share of its height, from the base)
export const TOUCH: Record<Family, number> = { tuft: 0.9, flower: 1, bush: 0.7, crown: 0 };

const grid = (w0: number, h0: number, px: number, py: number): Pose => ({
  w: w0 + 2 * px,
  h: h0 + py,
  px,
  py,
  w0,
  src: new Int32Array((w0 + 2 * px) * (h0 + py)).fill(-1),
});

export interface PoseInput {
  sprite: string[];
  bg?: string[];
  dx: number; // the way the player moves, -1 / 0 / 1
  dy: number;
  t: number; // 0..1 of the reaction
  at: number; // the feet's column in the sprite
  v?: number; // trees: the speed of the bump, m/s
  scale?: number; // trees: the size the sprite is drawn at
  ms?: number;
}

const drawn = (s: PoseInput, x: number, y: number) => {
  const b = s.bg?.[y]?.[x];
  return (s.sprite[y]?.[x] ?? ' ') !== ' ' || (!!b && b !== '.' && b !== ' ');
};

// Which of a family's held frames is on show (null: the resting one)
function frameAt(t: number, total: number, ms: number[]): number | null {
  let left = t * total;
  for (let i = 0; i < ms.length; i++) if ((left -= ms[i]) < 0) return i;
  return null;
}
const size = (s: PoseInput) => ({ h0: s.sprite.length, w0: Math.max(...s.sprite.map((l) => l.length)) });
// the way the plant gives: with the feet; walking up or down, away from them
const sideOf = (s: PoseInput, x: number) => s.dx || (x < s.at ? -1 : 1);

// ---- grass: the foot stands, the loose tips tip over and come back up --------
function tuft(s: PoseInput): Pose {
  const { h0, w0 } = size(s);
  const P = grid(w0, h0, 3, 0);
  const f = frameAt(s.t, REACT_MS.tuft, [160, 120]);
  const body = new Set<number>(); // the lower rows, standing on the ground
  for (let y = h0 - 1; y >= Math.max(1, h0 - 3); y--)
    for (let x = 0; x < w0; x++) if (drawn(s, x, y) && (y === h0 - 1 || body.has((y + 1) * w0 + x))) body.add(y * w0 + x);
  const put = (x: number, y: number, of: number) => (P.src[y * P.w + x + P.px] = of);
  for (const i of body) put(i % w0, Math.floor(i / w0), i);
  const loose = s.sprite.findIndex((_, y) => Array.from({ length: w0 }, (_, x) => x).some((x) => drawn(s, x, y) && !body.has(y * w0 + x))); // the tallest tips
  for (let y = h0 - 1; y >= 0; y--)
    for (let x = 0; x < w0; x++) {
      const i = y * w0 + x;
      if (body.has(i) || !drawn(s, x, y)) continue;
      const d = sideOf(s, x + 0.5);
      if (f === 0) {
        const lean = y === loose ? 2 : 1;
        const free = [[lean, 1], [lean + 1, 1], [lean, 0], [0, 0]].find(([a, b]) => y + b < h0 - 1 && !body.has((y + b) * w0 + x + a * d))!;
        put(x + free[0] * d, y + free[1], i);
      } else put(x + (f === 1 && y === loose ? d : 0), y, i);
    }
  return P;
}

// ---- flowers: the petals press flat, stretch, settle; the heart stays --------
const PETALS = [[0.7, 7 / 6], [1.3, 11 / 12], [0.8, 13 / 12]]; // up and down, sideways
function flower(s: PoseInput): Pose {
  const { h0, w0 } = size(s);
  const P = grid(w0, h0, 0, 0);
  const f = frameAt(s.t, REACT_MS.flower, [120, 120, 120]);
  const [v, u] = f === null ? [1, 1] : PETALS[f];
  const my = Math.floor(h0 / 2), top = [...s.sprite[0]].findIndex((_, x) => drawn(s, x, 0));
  const wide = w0 - 2 * top; // the heart's columns
  const at = (x: number, y: number) => y * w0 + x;
  P.rects = [
    { x: top, y: my - my * v, w: wide, h: my * v, of: at(top, 0) },
    { x: top, y: my + 1, w: wide, h: my * v, of: at(top, h0 - 1) },
    { x: top - top * u, y: my, w: top * u, h: 1, of: at(0, my) },
    { x: top + wide, y: my, w: top * u, h: 1, of: at(w0 - 1, my) },
    { x: top, y: my, w: wide, h: 1, of: at(top, my) },
  ];
  return P;
}

// ---- bushes: the foot stands, the leaves slide with the feet, more towards the
// top, swing a little past and settle. Drawn in big pixels, two rows each.
const BAND = 2;
const SLIDE = [[0, 0, 1, 1, 2, 2], [0, 1, 2, 4, 5, 5], [0, 0, 0, 1, 2, 2], [0, 0, 0, -1, -1, -1]]; // cells, from the foot up
function bush(s: PoseInput): Pose {
  const { h0, w0 } = size(s);
  const P = grid(w0, h0, 5, 0);
  const f = frameAt(s.t, REACT_MS.bush, [80, 120, 120, 80]);
  const bands = Math.ceil(h0 / BAND), side = sideOf(s, w0 / 2);
  for (let y = 0; y < h0; y++) {
    const k = Math.floor((h0 - 1 - y) / BAND) / Math.max(1, bands - 1);
    const by = f === null ? 0 : SLIDE[f][Math.round(k * 5)] * side;
    for (let x = 0; x < w0; x++) if (drawn(s, x, y)) P.src[y * P.w + x + P.px + by] = y * w0 + x;
  }
  return P;
}

// ---- trees: the crown swings one way, then the other; the trunk stands -------
// How far is physics (treePhysics.ts); drawn in whole rows and columns.
function crown(s: PoseInput): Pose {
  const { h0, w0 } = size(s);
  const P = grid(w0, h0, 2, 0);
  const tip = swayAt(s.v ?? SHOVE, s.ms ?? 0) / (M_PER_LINE * (s.scale ?? 1)); // rows, at the ends
  const go = tip * 1.2; // columns, at the top
  const side = sideOf(s, w0 / 2), cx = w0 / 2, foot = Math.round(h0 * 0.465); // below: trunk
  P.drop = Array.from({ length: w0 }, (_, x) => Math.round((tip * side * (x + 0.5 - cx)) / (w0 * 0.45)));
  for (let y = 0; y < h0; y++)
    for (let x = -P.px; x < w0 + P.px; x++) {
      const sx = x - Math.round(go * side * Math.max(0, 1 - y / foot));
      const sy = y - (P.drop[sx] ?? 0);
      const i = y * P.w + x + P.px;
      if (sx >= 0 && sx < w0 && sy >= 0 && sy < foot && drawn(s, sx, sy)) P.src[i] = sy * w0 + sx;
      else if (y >= foot && drawn(s, x, y)) P.src[i] = y * w0 + x;
    }
  return P;
}

const FAMILY: Record<Family, (s: PoseInput) => Pose> = { tuft, flower, bush, crown };

// The pose `ms` into a reaction; null = at rest (before and after it)
export function poseOf(f: Family, s: Omit<PoseInput, 't' | 'ms'>, ms: number): Pose | null {
  const held = Math.floor(ms / POSE_MS) * POSE_MS + POSE_MS / 2;
  const total = f === 'crown' ? crownMs(s.v, s.scale) : REACT_MS[f];
  if (ms < 0 || held >= total) return null;
  return FAMILY[f]({ ...s, t: held / total, ms: held });
}

// A pose as ordinary sprite rows (for the sprites drawn as text)
export function poseRows(p: Pose, rows: string[] | undefined, blank: string): string[] | undefined {
  if (!rows) return undefined;
  const out: string[] = [];
  for (let y = 0; y < p.h; y++) {
    let l = '';
    for (let x = 0; x < p.w; x++) {
      const i = p.src[y * p.w + x];
      l += i < 0 ? blank : (rows[Math.floor(i / p.w0)][i % p.w0] ?? blank);
    }
    out.push(l);
  }
  return out;
}

// ---- which sprite is posed how, right now -----------------------------------
// Only the reacting sprite redraws, never the whole game.
export interface EnvFx {
  pose: Pose | null;
  // the player wades through it: the rows from here down (share of the
  // sprite's height from its top) are drawn again over the player's shoes
  front: number | null;
}
const REST: EnvFx = { pose: null, front: null };
const fx = new Map<string, EnvFx>();
const subs = new Map<string, Set<() => void>>();
export const envFx = (id: string | undefined): EnvFx => (id && fx.get(id)) || REST;
export function setEnvFx(id: string, v: EnvFx) {
  const was = envFx(id);
  if (was.pose === v.pose && was.front === v.front) return;
  if (v.pose || v.front !== null) fx.set(id, v);
  else fx.delete(id);
  subs.get(id)?.forEach((f) => f());
}
export function onEnvFx(id: string | undefined, f: () => void): () => void {
  if (!id) return () => {};
  let s = subs.get(id);
  if (!s) subs.set(id, (s = new Set()));
  s.add(f);
  return () => {
    s!.delete(f);
    if (!s!.size) subs.delete(id);
  };
}
