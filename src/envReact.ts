// ---------------------------------------------------------------------------
// ENVIRONMENT REACTIONS — how vegetation answers the player's feet.
//
// One system for every plant: an asset only belongs to a FAMILY (familyOf),
// and a family is a duration plus one function that says where its art cells
// are at a moment of the reaction. No sprite is ever skewed, scaled, turned or
// blurred: whole art cells move by whole cells, in a few held poses (like the
// player's walk cycle), and the rows at the base never move.
//
// Pure: poseOf() depends only on its arguments. EnvReactions.tsx decides when
// a reaction starts and plays it; ColoredSprite.tsx draws a pose.
// ---------------------------------------------------------------------------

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
}

// ms from the first touch to the resting pose, and how long one pose is held
export const REACT_MS: Record<Family, number> = { tuft: 320, flower: 440, bush: 460, crown: 540 };
export const POSE_MS = 40;

export function familyOf(e: { kind: string; asset?: string }): Family | null {
  if (e.kind === 'flowerplus' || e.kind === 'flower') return 'flower';
  if (e.kind === 'grasshalm' || (e.asset && /^grass/.test(e.asset))) return 'tuft';
  if (e.asset && /^bush-/.test(e.asset)) return 'bush';
  if (e.kind === 'palm' || (e.asset && /^palm/.test(e.asset))) return 'crown';
  return null;
}

// which part of the sprite the feet touch (share of its height, from the base)
export const TOUCH: Record<Family, number> = { tuft: 0.5, flower: 1, bush: 0.7, crown: 0 };

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// a curve through [time 0..1, value] points
function curve(pts: [number, number][], t: number): number {
  for (let i = 1; i < pts.length; i++) {
    const [t0, a] = pts[i - 1], [t1, b] = pts[i];
    if (t <= t1) return lerp(a, b, Math.max(0, (t - t0) / (t1 - t0)));
  }
  return pts[pts.length - 1][1];
}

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
}

const drawn = (s: PoseInput, x: number, y: number) => {
  const b = s.bg?.[y]?.[x];
  return (s.sprite[y]?.[x] ?? ' ') !== ' ' || (!!b && b !== '.' && b !== ' ');
};

// ---- grass: every blade (a column of cells) on its own ----------------------
// The blades the feet reach first bend first. Sideways the tips lean over and
// dip; walking up or down the blades part to both sides of the feet, and
// coming down on them (towards the viewer) they are pressed lower as well.
function tuft(s: PoseInput): Pose {
  const h0 = s.sprite.length, w0 = Math.max(...s.sprite.map((l) => l.length));
  const P = grid(w0, h0, 3, 0);
  for (let x = 0; x < w0; x++) {
    const along = s.dx > 0 ? x / w0 : s.dx < 0 ? 1 - x / w0 : Math.min(1, Math.abs(x + 0.5 - s.at) / w0);
    const a = curve([[0, 0], [0.12, 0.6], [0.24, 1], [0.44, 1], [0.86, 0]], s.t - along * 0.14);
    const side = s.dx || (x + 0.5 < s.at ? -1 : 1);
    for (let y = h0 - 1; y >= 0; y--) {
      if (!drawn(s, x, y)) continue;
      const k = Math.max(0, h0 - 2 - y) / Math.max(1, h0 - 2); // the lowest rows stand
      const lean = Math.round(a * k * (s.dx ? 2.6 : 1.4)) * side;
      const dip = s.dx ? Math.round(a * Math.max(0, k - 0.45) * 1.8) : s.dy > 0 ? Math.round(a * k * 1.4) : 0;
      const i = (y + dip) * P.w + x + P.px + lean;
      if (P.src[i] < 0) P.src[i] = y * w0 + x;
    }
  }
  return P;
}

// ---- flowers: the head tips over, sways back past upright, stands -----------
// The bottom row is the base. Rows are few (the flower is 3 rows of big
// pixels), so the head moves by half petals (one cell) and drops by one row.
function flower(s: PoseInput): Pose {
  const h0 = s.sprite.length, w0 = Math.max(...s.sprite.map((l) => l.length));
  const P = grid(w0, h0, 2, 0);
  const a = curve([[0, 0], [0.09, 0.6], [0.18, 1], [0.4, 1], [0.52, 0.5], [0.64, -0.6], [0.76, -0.6], [0.88, 0]], s.t);
  const pressed = a > 0.85;
  const side = s.dx || (s.dy < 0 ? -1 : 1); // up / down: sways to either side
  for (let y = 0; y < h0; y++)
    for (let x = 0; x < w0; x++) {
      // the head pressed down: its far petal is out of sight
      if ((pressed && y === 0) || !drawn(s, x, y)) continue;
      const k = (h0 - 1 - y) / Math.max(1, h0 - 1); // 0 base .. 1 top
      const lean = pressed ? (y < h0 - 1 ? s.dx : 0) : Math.round(a * k * (s.dx ? 2 : 1)) * side;
      P.src[y * P.w + x + P.px + lean] = y * w0 + x;
    }
  return P;
}

// ---- bushes and crowns: masses of leaves ------------------------------------
// Filled the other way round (each drawn cell looks up where its art comes
// from), so a mass never opens a gap and never tears.
type Look = (x: number, y: number) => [number, number];
function mass(s: PoseInput, px: number, py: number, look: Look): Pose {
  const h0 = s.sprite.length, w0 = Math.max(...s.sprite.map((l) => l.length));
  const P = grid(w0, h0, px, py);
  for (let y = 0; y < P.h; y++)
    for (let x = 0; x < P.w; x++) {
      const [sx, sy] = look(x - px, y - py);
      if (sx >= 0 && sx < w0 && sy >= 0 && sy < h0 && drawn(s, sx, sy)) P.src[y * P.w + x] = sy * w0 + sx;
    }
  return P;
}

// The bush is drawn in big pixels, two rows each: heights change by whole big
// pixels. It is pressed down and its sides give way; then the
// leaves rustle row by row while it springs back.
const BAND = 2;
function bush(s: PoseInput): Pose {
  const h0 = s.sprite.length, w0 = Math.max(...s.sprite.map((l) => l.length));
  const bands = Math.ceil(h0 / BAND);
  const press = curve([[0, 0], [0.08, 0.6], [0.16, 1], [0.38, 1], [0.56, 0]], s.t);
  const lean = curve([[0, 0], [0.12, 1], [0.38, 1], [0.54, 0], [0.64, -0.7], [0.76, -0.4], [0.86, 0]], s.t);
  const rustle = s.t > 0.16 && s.t < 0.84 ? 1 : 0;
  const step = Math.floor((s.t * REACT_MS.bush) / (POSE_MS * 2));
  const side = s.dx || (s.at < w0 / 2 ? 1 : -1);
  return mass(s, 4, 0, (x, y) => {
    const band = Math.floor((h0 - 1 - y) / BAND); // 0 = the base
    if (band === 0) return [x, y];
    const k = band / (bands - 1);
    // the leaves lean the way the feet go; up and down only half as far
    let dx = Math.round(lean * k * (s.dx ? 3.4 : 1.6)) * side;
    if (rustle) dx += ((band + step) % 3) - 1;
    const drop = press > 0.8 ? 2 : press > 0.3 ? 1 : 0;
    // pressed: the bands right above the base are the ones that give
    const sb = band + drop;
    const sy = h0 - 1 - (sb * BAND + ((h0 - 1 - y) % BAND));
    // and the sides bulge a cell
    const mid = Math.floor(w0 / 2);
    const from = x - dx;
    return [press > 0.8 && band <= 2 && from !== mid ? from + Math.sign(mid - from) : from, sy];
  });
}

// The crown only shivers: its outer leaves dip a cell and come back, the side
// the push comes from first. Trunk, heart of the crown and fruit are still —
// nothing like the shake that brings the fruit down.
function crown(s: PoseInput): Pose {
  const h0 = s.sprite.length, w0 = Math.max(...s.sprite.map((l) => l.length));
  const cx = w0 / 2;
  const foot = h0 * 0.47; // below: trunk
  return mass(s, 1, 0, (x, y) => {
    if (y > foot) return [x, y];
    const out = Math.min(1, Math.abs(x + 0.5 - cx) / cx);
    const high = Math.max(0, 1 - y / (h0 * 0.28));
    const far = Math.max(out, high * 0.9);
    const lag = (s.dx ? (s.dx * (x - cx)) / w0 : -y / h0) * 0.2 + 0.1;
    const t = s.t - lag;
    const a = t <= 0 || t >= 0.8 ? 0 : Math.sin((t / 0.8) * Math.PI * 3) * (1 - (t / 0.8) * 0.35);
    const dip = out > 0.42 ? Math.round(a * 1.2 * out) : 0;
    const sway = far > 0.5 && !dip ? Math.round(a * 1.1 * far) * (s.dx || 1) : 0;
    return [x - sway, y - dip];
  });
}

const FAMILY: Record<Family, (s: PoseInput) => Pose> = { tuft, flower, bush, crown };

// The pose `ms` into a reaction; null = at rest (before and after it)
export function poseOf(f: Family, s: Omit<PoseInput, 't'>, ms: number): Pose | null {
  const held = Math.floor(ms / POSE_MS) * POSE_MS + POSE_MS / 2;
  if (ms < 0 || held >= REACT_MS[f]) return null;
  return FAMILY[f]({ ...s, t: held / REACT_MS[f] });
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
