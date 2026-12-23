// The moving water at the shore and in the open sea: one wave field drives the
// swell crests outside, the swash running up and down the beach, the foam and
// the wet sand, so they move as one (tuned in the Wasser-Labor preview).
//
//  - A wave ROLLS along the coast: its arrival is delayed by the position
//    around the island (slant), plus a slow wobble (dVar).
//  - No two waves alike: height varies per wave (sets + random) and along the
//    coast (alongVar); the period wanders a little (jitter).
//  - The swash is one smooth bump per wave: it arrives moving, slows into the
//    turning point, slides back slowly. Overlapping waves melt together (a
//    soft max), so the next wave takes over without a kink.
//  - Foam is made of particles the water carries: born on the breaking crest
//    and at the running-up front, riding the swash, swaying along the shore,
//    some left behind as a swash mark. Each cell's foam amount eases in and
//    out, so nothing pops.
//
// Units: nd = the islandNd() field (WATERLINE_ND is the waterline, + = sea),
// s = seconds of water time (real seconds × tempo), periods = wave periods.
import { GROUND_W, GROUND_H } from './world';
import { terrainField, onTerrainRegion, WATERLINE_ND, KIND_SAND, KIND_WATER, KIND_ROCK, vnoise, hash2, type TerrainField } from './terrain';
import { themeColor } from './theme';
import shoreWaterSaved from './data/shoreWater.json';

// the defaults (the Wasser-Labor's values); the editor's Wasser tab saves
// changes to src/data/shoreWater.json, merged over these
export const SHORE_WATER_DEFAULTS = {
  tempo: 1.2, // water time per real second
  height: 1.3, // scales every wave height
  cSpeed: 1.1, // caustic drift speed (× OCEAN_CFG drift)
  cDensity: 0.1, // added to the caustic threshold: fewer glints
  cBright: 1.1, // caustic alpha factor
  period: 7, // s per wave
  slant: 0.45, // periods of delay per 36 rows of coast: the wave rolls along the shore
  dVar: 0.3, // periods of slow wobble in the wave front
  lambda: 0.22, // crest spacing outside (in depth^slowdown units)
  slowdown: 0.5, // crests slow down in the shallows
  jitter: 0.2, // wandering rhythm (periods)
  crest: 0.12, // crest width (phase)
  sVis: 0.22, // crest visibility
  shoal: 1.3, // crests brighten towards the shore
  sBreak: 0.45, // crests broken into pieces
  sFar: 0.38, // crests start this deep (nd)
  breakZone: 0.06, // surf zone where crests turn into foam (nd)
  runup: 0.04, // how far a wave climbs the sand (nd)
  backwash: 0.024, // how far it pulls back below the waterline (nd)
  uprush: 0.28, // share of the swash spent running up
  swashLen: 1.2, // one swash lasts this many periods
  soft: 0.007, // softness of the overlap between waves (nd)
  setLen: 4, // waves per set
  setAmp: 0.4, // big/small difference within a set
  rand: 0.22, // random height per wave
  alongVar: 0.5, // height changes along the coast
  tScale: 11, // size of the tongues (cells)
  tAmp: 0.016, // strength of the tongues (nd)
  sheen: 0.22, // thin water film on the sand
  shimmer: 0.6, // shimmer in that film
  fAmount: 1.6, // foam particles
  fLife: 4, // s
  fIn: 0.25, // s
  fOut: 1.2, // s
  carry: 0.95, // how much the water carries the foam
  sway: 0.8, // sideways drift of the foam
  edge: 0.9, // foam line at the waterline
  fOpacity: 0.9,
  fFill: 0.4, // white fill where foam gathers
  markLife: 3, // s a stranded swash-mark dot stays
  wet: 0.17, // wet sand darkening
  dry: 5, // s to dry
  // the grey stones in the water: a wave touching one throws spray, foam runs
  // round it, a trail drifts on behind, the water drips off as it falls back
  rSplash: 1.2, // foam running round the stone
  rWrap: 0.8, // s until that foam is round the back
  rSpray: 1, // spray on impact
  rSprayDist: 1.8, // cells the spray flies
  rDrain: 0.7, // drips as the water falls back
  rWake: 0.6, // foam trail behind the stone
  rVar: 0.5, // each wave hits differently hard
  rRing: 1.4, // width of the foam ring (cells)
  rLap: 0.35, // quiet lapping between waves
  rLee: 0.6, // calmer crests behind the stone
  rWet: 0.25, // the stone darkens where it gets wet
  rDecay: 1, // s for the foam to fade
  // the ripples round a pier's posts (waterRipples.ts); 1 = as designed unless noted
  pRing: 1, // rings running out from a post
  pReach: 1, // how far they run
  pEvery: 2.1, // s between two quiet rings
  pLife: 2.6, // s one ring lives
  pCollar: 1, // water lapping at the post
  pHit: 1, // foam when a wave strikes
  pSpray: 1, // spray when a wave strikes
  pSunk: 0.72, // how much of the post shows under the surface (opacity)
  pSway: 1, // how much that part sways
  pShade: 0.3, // the pier's shade on the water (opacity)
  // and round a boat
  bRing: 1, // rings round the hull
  bReach: 1, // how far they run
  bCollar: 1, // foam along the hull
  bHit: 1, // foam when a wave strikes
  bSpray: 1, // spray when a wave strikes
  bBow: 1, // the bow wave while sailing
  bWake: 1, // how much foam the wake leaves
  bSpread: 1, // how wide it spreads
  bWakeLife: 1, // how long it stays (× time)
};
export type ShoreWaterParams = typeof SHORE_WATER_DEFAULTS;
// live: the editor's sliders change this object in place
export const SHORE_WATER: ShoreWaterParams = { ...SHORE_WATER_DEFAULTS };
for (const [k, v] of Object.entries(shoreWaterSaved as Record<string, unknown>))
  if (k in SHORE_WATER && typeof v === 'number' && Number.isFinite(v)) SHORE_WATER[k as keyof ShoreWaterParams] = v;
// call after changing SHORE_WATER: the coast's wave delays are rebuilt
export function shoreWaterChanged(): void {
  dirty = true;
}
const P = SHORE_WATER;
const WL = WATERLINE_ND;
const N = GROUND_W * GROUND_H;
const MAX_PARTS = 1800;
// x:y scale of a cell (the start screen's 17.55 × 29.25 px cell)
const ASPECT_Y = 29.25 / 17.55;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const wrapH = (v: number) => {
  v -= Math.floor(v);
  return v > 0.5 ? v - 1 : v;
};

// ---- the coast this module animates -----------------------------------------
interface Coast {
  field: TerrainField;
  ring: Int32Array; // cell indices of sand/water near the waterline
  slot: Int32Array; // cell index -> ring slot, -1 if not on the ring
  gx: Float32Array; // ndv gradient per slot (nd per cell, points seaward)
  gy: Float32Array;
  cx: number; // island centre (cells; y in x units)
  cy: number;
  turns: number; // whole wave periods of delay once around the island
  stones: Stone[];
}
// a stone in the water: its cells, where it sits, the water right round it
interface Stone {
  cells: number[];
  cx: number; // centre, cells (y in rows)
  cy: number;
  rim: number[]; // water cells touching it (d < 1.3)
  near: number[]; // water cells within 4.5 cells of it
  lee: number[]; // water cells in its shadow, toward the shore
  face: number; // the rim cell most toward the sea
  events: { t0: number; amp: number; ang: number }[];
  lastN: number;
  last: number;
  prevCov: boolean | null;
  wet: number;
}
let COAST: Coast | null = null;
let dirty = false;
onTerrainRegion(() => {
  dirty = true;
});

function buildCoast(f: TerrainField): Coast {
  const idx: number[] = [];
  let sx = 0,
    sy = 0,
    sn = 0;
  for (let i = 0; i < N; i++) {
    const v = f.ndv[i];
    if (v < 1) {
      sx += i % GROUND_W;
      sy += ((i / GROUND_W) | 0) * ASPECT_Y;
      sn++;
    }
    if (v > WL - 0.11 && v < WL + P.breakZone + 0.03 && (f.kind[i] === KIND_SAND || f.kind[i] === KIND_WATER)) idx.push(i);
  }
  const ring = Int32Array.from(idx);
  const slot = new Int32Array(N).fill(-1);
  const gx = new Float32Array(ring.length);
  const gy = new Float32Array(ring.length);
  const nd = (x: number, y: number) => f.ndv[clamp(y, 0, GROUND_H - 1) * GROUND_W + clamp(x, 0, GROUND_W - 1)];
  let rs = 0;
  const cx = sn ? sx / sn : GROUND_W / 2;
  const cy = sn ? sy / sn : (GROUND_H / 2) * ASPECT_Y;
  ring.forEach((i, k) => {
    slot[i] = k;
    const x = i % GROUND_W,
      y = (i / GROUND_W) | 0;
    gx[k] = (nd(x + 1, y) - nd(x - 1, y)) / 2;
    gy[k] = (nd(x, y + 1) - nd(x, y - 1)) / 2;
    rs += Math.hypot(x - cx, y * ASPECT_Y - cy);
  });
  // delay per row on a coast running north-south = slant / 36 periods; once
  // around a circle of the mean coast radius, rounded so there is no seam
  const r = ring.length ? rs / ring.length : 100;
  const turns = Math.max(1, Math.round(((P.slant / 36) * (2 * Math.PI * r)) / ASPECT_Y));
  const stones = buildStones(f, nd);
  // the water round the stones joins the ring (its foam, its wave state)
  const extra = new Set<number>();
  for (const st of stones) for (const i of st.near) if (slot[i] < 0) extra.add(i);
  if (extra.size) {
    const all = Int32Array.from([...ring, ...extra]);
    const gx2 = new Float32Array(all.length),
      gy2 = new Float32Array(all.length);
    gx2.set(gx);
    gy2.set(gy);
    for (let k = ring.length; k < all.length; k++) {
      const i = all[k];
      slot[i] = k;
      const x = i % GROUND_W,
        y = (i / GROUND_W) | 0;
      gx2[k] = (nd(x + 1, y) - nd(x - 1, y)) / 2;
      gy2[k] = (nd(x, y + 1) - nd(x, y - 1)) / 2;
    }
    return { field: f, ring: all, slot, gx: gx2, gy: gy2, cx, cy, turns, stones };
  }
  return { field: f, ring, slot, gx, gy, cx, cy, turns, stones };
}

// per water cell near a stone: distance to it (cell widths), outward
// direction, its angle round the stone; the shadow behind it
const RD = new Float32Array(N).fill(-1);
const ROX = new Float32Array(N);
const ROY = new Float32Array(N);
const RANG = new Float32Array(N);
const RSIDE = new Float32Array(N);
const RSTONE = new Int32Array(N).fill(-1);
const LEE = new Float32Array(N);
const LEEA = new Float32Array(N);
const PREVPH = new Float32Array(N).fill(NaN);
function buildStones(f: TerrainField, nd: (x: number, y: number) => number): Stone[] {
  RD.fill(-1);
  RSTONE.fill(-1);
  LEE.fill(0);
  PREVPH.fill(NaN);
  const seen = new Uint8Array(N);
  const stones: Stone[] = [];
  for (let i0 = 0; i0 < N; i0++) {
    if (f.kind[i0] !== KIND_ROCK || seen[i0]) continue;
    const cells: number[] = [];
    const stack = [i0];
    seen[i0] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      cells.push(i);
      const x = i % GROUND_W,
        y = (i / GROUND_W) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= GROUND_W || ny >= GROUND_H) continue;
          const j = ny * GROUND_W + nx;
          if (!seen[j] && f.kind[j] === KIND_ROCK) {
            seen[j] = 1;
            stack.push(j);
          }
        }
    }
    if (cells.length > 400) continue; // not a stone but a rocky shore
    const xs = cells.map((i) => i % GROUND_W),
      ys = cells.map((i) => (i / GROUND_W) | 0);
    const cx = xs.reduce((a, b) => a + b + 0.5, 0) / cells.length,
      cy = ys.reduce((a, b) => a + b + 0.5, 0) / cells.length;
    const rad = Math.max(1, Math.sqrt(cells.length / Math.PI) * 1.2);
    const st: Stone = { cells, cx, cy, rim: [], near: [], lee: [], face: -1, events: [], lastN: NaN, last: -1e9, prevCov: null, wet: 0 };
    const si = stones.length;
    const R = Math.ceil(8 * rad + 6);
    const bx0 = Math.max(0, Math.min(...xs) - R),
      bx1 = Math.min(GROUND_W - 1, Math.max(...xs) + R);
    const by0 = Math.max(0, Math.min(...ys) - R),
      by1 = Math.min(GROUND_H - 1, Math.max(...ys) + R);
    for (let y = by0; y <= by1; y++)
      for (let x = bx0; x <= bx1; x++) {
        const i = y * GROUND_W + x;
        if (f.kind[i] !== KIND_WATER) continue;
        let best = 1e9;
        for (let k = 0; k < cells.length; k++) {
          const dd = Math.hypot(x - xs[k], (y - ys[k]) * ASPECT_Y);
          if (dd < best) best = dd;
        }
        const ox = x + 0.5 - cx,
          oy = (y + 0.5 - cy) * ASPECT_Y,
          ol = Math.hypot(ox, oy) || 1;
        const gxx = (nd(x + 1, y) - nd(x - 1, y)) / 2,
          gyy = ((nd(x, y + 1) - nd(x, y - 1)) / 2) * ASPECT_Y,
          gl = Math.hypot(gxx, gyy) || 1;
        if (best <= 4.5 && (RD[i] < 0 || best - 0.5 < RD[i])) {
          RD[i] = Math.max(0, best - 0.5);
          ROX[i] = ox / ol;
          ROY[i] = oy / ol;
          RANG[i] = Math.atan2(oy, ox);
          RSIDE[i] = (ox / ol) * (gxx / gl) + (oy / ol) * (gyy / gl);
          RSTONE[i] = si;
          st.near.push(i);
          if (best - 0.5 < 1.3) st.rim.push(i);
        }
        // behind the stone (landward), the crests pass in its shadow
        const along = -(ox * gxx + oy * gyy) / gl,
          lat = Math.abs((ox * gyy - oy * gxx) / gl);
        if (along > 0) {
          const sh = Math.exp(-Math.pow(lat / (rad * 1.1), 2)) * Math.exp(-along / (7 * rad));
          if (sh > 0.05 && sh > LEE[i]) {
            LEE[i] = sh;
            LEEA[i] = along;
            st.lee.push(i);
          }
        }
      }
    let face = -1;
    for (const i of st.rim) if (face < 0 || RSIDE[i] > RSIDE[face]) face = i;
    st.face = face;
    stones.push(st);
  }
  return stones;
}
function coast(): Coast {
  const f = terrainField();
  if (!COAST || COAST.field !== f || dirty) {
    COAST = buildCoast(f);
    dirty = false;
    resetState();
  }
  return COAST;
}

// ---- the wave field ---------------------------------------------------------
const warp = (t: number) => t / P.period + P.jitter * (vnoise((t / P.period) * 0.37, 0.5, 99) - 0.5) * 2;
function delay(C: Coast, x: number, y: number): number {
  const a = Math.atan2(y * ASPECT_Y - C.cy, x - C.cx);
  return (C.turns * a) / (2 * Math.PI) + P.dVar * (vnoise(y / 16, x / 40, 5) - 0.5) * 2;
}
const waveAmp = (n: number) =>
  Math.max(0.15, 1 + P.setAmp * Math.sin((2 * Math.PI * n) / P.setLen) + P.rand * (hash2(n * 1.7, 5.3) - 0.5) * 2);
// one swash: arrives moving, slows into the turning point, slides back slowly
function bump(x: number): number {
  const xp = P.uprush;
  if (x <= 0 || x >= 1) return 0;
  if (x < xp) {
    const r = x / xp;
    return 1 - (1 - r) * (1 - r);
  }
  return 0.5 * (1 + Math.cos((Math.PI * (x - xp)) / (1 - xp)));
}
// the waterline's position up the beach at (x, y): nd, + = up the sand
function edgeAt(C: Coast, x: number, y: number, t: number, dl: number): number {
  const ph = warp(t) - dl;
  const B = P.backwash * P.height;
  const tong = (vnoise(x / P.tScale + t * 0.02, y / (P.tScale * 0.6), 3) - 0.5) * 2 * P.tAmp * P.height;
  let acc = 0;
  const n0 = Math.floor(ph);
  for (let n = n0 - 2; n <= n0; n++) {
    const u = (ph - n) / P.swashLen;
    if (u <= 0 || u >= 1) continue;
    const g = bump(u);
    const R = P.runup * P.height * waveAmp(n) * Math.max(0.2, 1 + P.alongVar * (vnoise(y / 22 + n * 3.1, n * 0.7 + x / 50, 17) - 0.5) * 2);
    acc += Math.exp(Math.max(0, (R + B + tong) * g) / P.soft) - 1;
  }
  // soft max over the waves and the resting level: no jump when a wave joins
  return -B + P.soft * Math.log1p(acc);
}
const tauOf = (depth: number) => Math.pow(Math.max(0, depth), P.slowdown);
const crestPhase = (t: number, dl: number, depth: number) => warp(t) - dl - tauOf(depth) / P.lambda;

// The swell at a spot in the sea (cells), for things standing or floating in
// it (waterRipples.ts): which wave is there, how long until the next one
// (periods) and how high it is, and the direction it comes from (a unit
// vector, screen-square units).
export function swellAt(x: number, y: number, t: number): { n: number; until: number; amp: number; dx: number; dy: number } {
  const C = coast();
  const cx = clamp(Math.floor(x), 3, GROUND_W - 4),
    cy = clamp(Math.floor(y), 3, GROUND_H - 4);
  const at = (ax: number, ay: number) => C.field.ndv[ay * GROUND_W + ax];
  const ph = crestPhase(t, delay(C, cx + 0.5, cy + 0.5), at(cx, cy) - WL);
  const n = Math.floor(ph);
  const gx = (at(cx + 3, cy) - at(cx - 3, cy)) * ASPECT_Y,
    gy = at(cx, cy + 3) - at(cx, cy - 3);
  const gl = Math.hypot(gx, gy);
  return { n, until: n + 1 - ph, amp: waveAmp(n + 1) * P.height, dx: gl > 1e-6 ? gx / gl : 1, dy: gl > 1e-6 ? gy / gl : 0 };
}

// ---- per-cell state ---------------------------------------------------------
const F = new Float32Array(N); // foam amount
const WET = new Float32Array(N); // wetness of the sand
const TGT = new Float32Array(N);
const POS = new Float32Array(N); // edge position this frame
const VEL = new Float32Array(N); // its speed (nd/s)
const DL = new Float32Array(N); // delay (periods), cached
const SEEN = new Float32Array(N).fill(-1e9); // water time this cell was last stepped
const LIVE = new Uint8Array(N); // stepped this frame
// spray drops thrown off the stones
interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  big: boolean;
}
let drops: Drop[] = [];
interface Part {
  x: number;
  y: number;
  age: number;
  life: number;
  k: number;
  seed: number;
  str: boolean;
}
let parts: Part[] = [];
let seed = 12345;
const rnd = () => {
  seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 1013904223) | 0;
  return ((seed >>> 0) % 100000) / 100000;
};
function resetState() {
  parts = [];
  drops = [];
  F.fill(0);
  WET.fill(0);
  SEEN.fill(-1e9);
  DL.fill(NaN);
}
function spawn(x: number, y: number) {
  if (parts.length >= MAX_PARTS) return;
  parts.push({ x: x + rnd(), y: y + rnd(), age: 0, life: P.fLife * (0.6 + 0.8 * rnd()), k: 0.8 + 0.35 * rnd(), seed: rnd() * 6.28, str: false });
}

let lastBox = [0, 0, 0, 0];
// Advance the water to time t (water seconds) for the cells in [x0,x1)×[y0,y1).
export function stepShore(t: number, dt: number, x0: number, y0: number, x1: number, y1: number) {
  const C = coast();
  const f = C.field;
  lastBox = [x0, y0, x1, y1];
  const h = 0.05;
  const kWet = 1 - Math.exp(-dt / 0.25);
  for (let k = 0; k < C.ring.length; k++) {
    const i = C.ring[k];
    const y = (i / GROUND_W) | 0;
    const x = i - y * GROUND_W;
    if (x < x0 || x >= x1 || y < y0 || y >= y1) {
      LIVE[i] = 0;
      continue;
    }
    LIVE[i] = 1;
    let dl = DL[i];
    if (dl !== dl) dl = DL[i] = delay(C, x + 0.5, y + 0.5);
    const pos = edgeAt(C, x + 0.5, y + 0.5, t, dl);
    POS[i] = pos;
    VEL[i] = (pos - edgeAt(C, x + 0.5, y + 0.5, t - h, dl)) / h;
    const v = f.ndv[i];
    const d = v - (WL - pos);
    const cov = d >= 0;
    if (t - SEEN[i] > 1.5) {
      // coming into view: start as if the water had been running here
      let w = 0;
      if (f.kind[i] === KIND_SAND)
        for (let a = 0; a <= P.dry; a += 0.5) {
          if (v - (WL - edgeAt(C, x + 0.5, y + 0.5, t - a, dl)) >= 0) {
            w = 1 - a / P.dry;
            break;
          }
        }
      WET[i] = w;
      F[i] = cov && d < 0.02 ? P.edge * (1 - d / 0.02) * 0.6 : 0;
    }
    SEEN[i] = t;
    if (dt <= 0) continue;
    if (f.kind[i] === KIND_SAND) {
      if (cov) WET[i] += (1 - WET[i]) * kWet;
      else WET[i] = Math.max(0, WET[i] - dt / P.dry);
    }
    if (P.fAmount > 0) {
      // born at the running-up front
      if (cov && d < 0.01 && VEL[i] > 0 && rnd() < P.fAmount * clamp(VEL[i] / 0.012, 0, 2.5) * 1.3 * dt) spawn(x, y);
      // born on the crest where it breaks
      const depth = v - WL;
      if (f.kind[i] === KIND_WATER && depth > 0 && depth < P.breakZone) {
        const e = wrapH(crestPhase(t, dl, depth));
        const cs = Math.exp(-((e / (P.crest * 0.6)) ** 2)) * (1 - depth / P.breakZone);
        if (rnd() < P.fAmount * cs * 1.2 * dt) spawn(x, y);
      }
    }
  }
  if (dt <= 0) return;
  // the particles: carried by the swash, riding crests, swaying, stranding
  const keep: Part[] = [];
  for (const p of parts) {
    p.age += dt;
    const cxi = Math.floor(p.x),
      cyi = Math.floor(p.y);
    if (p.age > p.life || cxi < 0 || cyi < 0 || cxi >= GROUND_W || cyi >= GROUND_H) continue;
    const i = cyi * GROUND_W + cxi;
    const k = C.slot[i];
    if (k < 0 || !LIVE[i]) continue;
    const gxk = C.gx[k],
      gyk = C.gy[k];
    const vx = f.ndv[i] + gxk * (p.x - cxi - 0.5) + gyk * (p.y - cyi - 0.5);
    const wl = WL - POS[i];
    const d = vx - wl;
    let dv = 0;
    if (d < 0) {
      // left above the water: a swash-mark dot fading where it lies
      if (!p.str) {
        p.str = true;
        p.life = Math.min(p.life, p.age + P.markLife * (0.6 + 0.6 * rnd()));
      }
    } else {
      p.str = false;
      dv -= VEL[i] * P.carry * p.k * clamp(1 - d / 0.06, 0.2, 1);
      const depth = vx - WL;
      if (depth > 0) {
        const e = wrapH(crestPhase(t, DL[i] === DL[i] ? DL[i] : 0, depth));
        const surf = Math.exp(-((e / 0.12) ** 2));
        dv -= surf * ((P.lambda * Math.pow(depth + 0.004, 1 - P.slowdown)) / (P.period * P.slowdown)) * 0.9;
      }
      if (vx + dv * dt < wl + 0.0015) dv = (wl + 0.0015 - vx) / dt; // ride the front, never ahead of it
    }
    const g2 = gxk * gxk + gyk * gyk;
    if (g2 > 1e-7) {
      const m = (dv * dt) / g2;
      p.x += gxk * m;
      p.y += gyk * m;
      if (!p.str) {
        const gl = Math.sqrt(g2);
        const sw = P.sway * (Math.sin(t * 0.45 + p.seed) * 0.6 + (vnoise(p.x / 6, p.y / 6 + t * 0.05, 61) - 0.5)) * dt;
        p.x += (-gyk / gl) * sw;
        p.y += (gxk / gl) * sw;
      }
    }
    keep.push(p);
  }
  parts = keep;
  // foam amount per cell: particles spread over 4 cells + the line at the edge
  for (let k = 0; k < C.ring.length; k++) TGT[C.ring[k]] = 0;
  for (const p of parts) {
    const a = Math.min(1, p.age / P.fIn) * clamp((p.life - p.age) / P.fOut, 0, 1) * (p.str ? 0.7 : 1);
    if (a <= 0) continue;
    const fx = p.x - 0.5,
      fy = p.y - 0.5;
    const ix = Math.floor(fx),
      iy = Math.floor(fy);
    const tx = fx - ix,
      ty = fy - iy;
    const add = (x: number, y: number, w: number) => {
      if (x < 0 || y < 0 || x >= GROUND_W || y >= GROUND_H) return;
      const j = y * GROUND_W + x;
      if (C.slot[j] >= 0) TGT[j] += a * w * 0.75;
    };
    add(ix, iy, (1 - tx) * (1 - ty));
    add(ix + 1, iy, tx * (1 - ty));
    add(ix, iy + 1, (1 - tx) * ty);
    add(ix + 1, iy + 1, tx * ty);
  }
  stepStones(C, t, dt, x0, y0, x1, y1);
  const kIn = 1 - Math.exp(-dt / Math.max(0.03, P.fIn * 0.5));
  const kOut = 1 - Math.exp(-dt / (P.fOut * 0.5));
  for (let k = 0; k < C.ring.length; k++) {
    const i = C.ring[k];
    if (!LIVE[i]) continue;
    const d = f.ndv[i] - (WL - POS[i]);
    if (P.edge > 0 && d >= 0 && d < 0.02) {
      const near = 1 - d / 0.02;
      const run = clamp(0.35 + VEL[i] / 0.02, 0, 1);
      const x = i % GROUND_W,
        y = (i / GROUND_W) | 0;
      TGT[i] += P.edge * near * near * run * (0.6 + 0.4 * vnoise(x * 0.7, y * 1.3 + t * 0.15, 91));
    }
    const tg = Math.min(1.6, TGT[i]);
    F[i] += (tg - F[i]) * (tg > F[i] ? kIn : kOut);
  }
}

// The stones. What happens when a wave meets one, in order:
//  1. impact: the crest, coming in at a slant along the coast, touches the
//     stone somewhere (or, near the shore, the running-up swash reaches it):
//     foam shows all round it at once, and spray flies out from that side
//  2. wrap: the stronger foam runs round both sides from where it touched
//  3. wake: where they meet behind it, a short trail drifts on to the shore
//  4. drain: when the water falls back it runs off the stone: drips on every
//     side and a thin ring that fades
// Each wave is a little different (its set height and a random share).
function stepStones(C: Coast, t: number, dt: number, x0: number, y0: number, x1: number, y1: number) {
  const f = C.field;
  const inView = (st: Stone) => st.cx >= x0 - 6 && st.cx < x1 + 6 && st.cy >= y0 - 6 && st.cy < y1 + 6;
  const drainAt = P.period * 0.42;
  for (const st of C.stones) {
    if (!inView(st) || st.face < 0) continue;
    let amp = 0,
      ang = RANG[st.face],
      contact = -1;
    for (const i of st.rim) {
      if (!LIVE[i]) continue;
      const ph = crestPhase(t, DL[i] === DL[i] ? DL[i] : 0, f.ndv[i] - WL);
      const n = Math.floor(ph);
      const prev = PREVPH[i];
      if (prev === prev && n > Math.floor(prev) && contact < 0 && n !== st.lastN) {
        contact = i;
        amp = waveAmp(n);
        st.lastN = n;
        ang = RANG[i];
      }
      PREVPH[i] = ph;
    }
    const fc = st.face;
    const cov = f.ndv[fc] - (WL - POS[fc]) >= 0;
    if (contact < 0 && st.prevCov === false && cov && VEL[fc] > 0) {
      amp = 0.6 + 0.6 * clamp(VEL[fc] / 0.02, 0, 1);
      contact = fc;
    }
    st.prevCov = cov;
    if (amp > 0 && t - st.last > P.period * 0.35) {
      st.last = t;
      amp *= P.height * (1 + P.rVar * (rnd() - 0.5) * 1.6);
      st.events.push({ t0: t, amp, ang });
      // the burst: drops from round the contact point
      if (P.rSpray > 0) {
        const side = st.rim.filter((i) => Math.abs(Math.atan2(Math.sin(RANG[i] - ang), Math.cos(RANG[i] - ang))) < 1.2);
        const n = Math.round(P.rSpray * amp * 14);
        for (let k = 0; k < n && side.length && drops.length < 500; k++) {
          const i = side[Math.floor(rnd() * side.length)];
          const a = Math.atan2(ROY[i], ROX[i]) + (rnd() - 0.5) * 1.4;
          const sp = (P.rSprayDist / 0.45) * (0.45 + 0.75 * rnd());
          drops.push({ x: (i % GROUND_W) + 0.5, y: ((i / GROUND_W) | 0) + 0.5, vx: Math.cos(a) * sp, vy: (Math.sin(a) * sp) / ASPECT_Y, age: -rnd() * 0.25, life: 0.45 + 0.5 * rnd(), big: rnd() < 0.45 });
        }
      }
    }
    st.events = st.events.filter((e) => t - e.t0 < P.period * 1.3);
    const hit = st.events.some((e) => t - e.t0 < 0.4);
    st.wet = Math.max(st.wet - dt / (P.rDecay * 4), Math.min(1, st.wet + (hit ? dt * 4 : 0)));
    // the foam round it
    for (const i of st.near) {
      if (!LIVE[i]) continue;
      const d = RD[i];
      const ring = Math.exp(-Math.pow(d / P.rRing, 2));
      if (ring < 0.02) continue;
      const h2 = hash2((i % GROUND_W) * 3, ((i / GROUND_W) | 0) * 5);
      TGT[i] += 1.3 * P.rLap * Math.exp(-Math.pow(d / 0.9, 2)) * (0.6 + 0.4 * Math.sin((t / P.period) * Math.PI * 4 + h2 * 6.28));
      for (const e of st.events) {
        const k = t - e.t0;
        if (k > 0) TGT[i] += P.rSplash * e.amp * ring * 0.55 * (k < 0.12 ? k / 0.12 : Math.exp(-k / (P.rDecay * 1.4)));
        const round = Math.abs(Math.atan2(Math.sin(RANG[i] - e.ang), Math.cos(RANG[i] - e.ang))) / Math.PI;
        const kk = k - round * P.rWrap;
        if (kk > 0) TGT[i] += P.rSplash * e.amp * ring * (kk < 0.15 ? kk / 0.15 : Math.exp(-(kk - 0.15) / P.rDecay)) * (0.7 + 0.3 * h2) * 1.6;
        const kd = k - drainAt;
        if (kd > 0 && kd < 1.6) {
          TGT[i] += P.rDrain * e.amp * Math.exp(-Math.pow(d / 0.8, 2)) * Math.sin((Math.PI * kd) / 1.6) * 0.9;
          if (d < 1 && rnd() < P.rDrain * e.amp * dt * 1.6 && drops.length < 500) {
            const a = Math.atan2(ROY[i], ROX[i]) + (rnd() - 0.5) * 0.6;
            drops.push({ x: (i % GROUND_W) + 0.5, y: ((i / GROUND_W) | 0) + 0.5, vx: Math.cos(a) * 0.7, vy: (Math.sin(a) * 0.7) / ASPECT_Y, age: 0, life: 0.5 + 0.4 * rnd(), big: false });
          }
        }
      }
    }
    // the trail behind it
    if (P.rWake > 0)
      for (const i of st.lee) {
        if (!LIVE[i]) continue;
        const h3 = hash2((i % GROUND_W) * 7, ((i / GROUND_W) | 0) * 2);
        for (const e of st.events) {
          const kw = t - e.t0 - P.rWrap - LEEA[i] * 0.35;
          if (kw > 0 && kw < 2.2) TGT[i] += P.rWake * e.amp * LEE[i] * Math.sin((Math.PI * kw) / 2.2) * (0.6 + 0.4 * h3);
        }
      }
  }
  drops = drops.filter((p) => {
    p.age += dt;
    if (p.age < 0) return true;
    const k = Math.exp((-dt * 3) / Math.max(0.2, p.life));
    p.vx *= k;
    p.vy *= k;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    return p.age < p.life;
  });
}

// Draw the crests, wet sand, water film and foam in [x0,x1)×[y0,y1). The
// context is already in world cell units (charW × lineH per cell).
export function drawShore(
  ctx: CanvasRenderingContext2D,
  t: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  charW: number,
  lineH: number,
) {
  const C = coast();
  const f = C.field;
  const foam = themeColor('water.foam');
  const wetC = themeColor('sand.wetGrain');
  const sheenC = themeColor('water.sheen');
  const pw = charW + 0.3,
    ph = lineH + 0.3;
  // crests outside: the same wave field, brighter and narrower towards the
  // surf zone, where they hand over to the foam
  if (P.sVis > 0) {
    ctx.fillStyle = foam;
    for (let y = Math.max(0, y0); y < Math.min(GROUND_H, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(GROUND_W, x1); x++) {
        const i = y * GROUND_W + x;
        if (f.kind[i] !== KIND_WATER) continue;
        const depth = f.ndv[i] - WL;
        if (depth <= 0 || depth >= P.sFar) continue;
        let dl = DL[i];
        if (dl !== dl) dl = DL[i] = delay(C, x + 0.5, y + 0.5);
        const e = wrapH(crestPhase(t, dl, depth));
        const shoalK = 1 + P.shoal * clamp(1 - depth / (P.breakZone * 3), 0, 1);
        const on = Math.exp(-((e / (P.crest / shoalK)) ** 2));
        if (on <= 0.08) continue;
        const keep = clamp((vnoise(x / 12 + t * 0.03, y / 5, 77) - P.sBreak * 0.7) / 0.15, 0, 1);
        const fade = clamp(depth / (P.breakZone * 0.5), 0, 1) * clamp((P.sFar - depth) / 0.08, 0, 1);
        const a = P.sVis * P.height * on * keep * fade * shoalK * (1 - P.rLee * LEE[i]);
        if (a <= 0.01) continue;
        ctx.globalAlpha = Math.min(0.9, a);
        ctx.fillRect(x * charW, y * lineH, pw, ph);
      }
  }
  for (let k = 0; k < C.ring.length; k++) {
    const i = C.ring[k];
    if (!LIVE[i]) continue;
    const y = (i / GROUND_W) | 0;
    const x = i - y * GROUND_W;
    if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
    const v = f.ndv[i];
    const d = v - (WL - POS[i]);
    const px = x * charW,
      py = y * lineH;
    if (f.kind[i] === KIND_SAND && d < 0 && P.wet > 0 && WET[i] > 0) {
      ctx.globalAlpha = P.wet * WET[i];
      ctx.fillStyle = wetC;
      ctx.fillRect(px, py, pw, ph);
    }
    if (d >= 0 && v < WL + 0.006 && P.sheen > 0) {
      const sh = 1 - P.shimmer * 0.5 + P.shimmer * 0.5 * vnoise(x / 3 + t * 0.35, y / 2 - t * 0.2, 33);
      const a = P.sheen * clamp(1 - d / 0.05, 0, 1) * clamp(d / 0.004 + 0.3, 0, 1) * sh;
      if (a > 0.005) {
        ctx.globalAlpha = a;
        ctx.fillStyle = sheenC;
        ctx.fillRect(px, py, pw, ph);
      }
    }
    const fo = F[i];
    if (fo > 0.03) {
      const a = Math.min(1, fo);
      ctx.fillStyle = foam;
      if (P.fFill > 0 && fo > 0.7) {
        ctx.globalAlpha = P.fFill * P.fOpacity * clamp((fo - 0.7) / 0.6, 0, 1);
        ctx.fillRect(px, py, pw, ph);
      }
      ctx.globalAlpha = P.fOpacity * a * (0.35 + 0.65 * a);
      ctx.fillText(fo > 0.55 + hash2(x * 7.1, y * 2.3) * 0.3 ? '∘' : '·', px + charW / 2, py + lineH / 2);
    }
  }
  // the stones, darker where the sea splashed them; the spray over them
  if (P.rWet > 0) {
    ctx.fillStyle = WET_STONE;
    for (const st of C.stones) {
      if (st.wet <= 0.01 || st.cx < x0 - 6 || st.cx >= x1 + 6 || st.cy < y0 - 6 || st.cy >= y1 + 6) continue;
      ctx.globalAlpha = P.rWet * st.wet;
      for (const i of st.cells) ctx.fillRect((i % GROUND_W) * charW, ((i / GROUND_W) | 0) * lineH, pw, ph);
    }
  }
  ctx.fillStyle = foam;
  for (const p of drops) {
    if (p.age < 0) continue;
    ctx.globalAlpha = P.fOpacity * clamp(p.age / 0.06, 0, 1) * (1 - p.age / p.life);
    ctx.fillText(p.big && p.age < p.life * 0.45 ? '∘' : '·', p.x * charW, p.y * lineH);
  }
  ctx.globalAlpha = 1;
}
const WET_STONE = '#3d5560'; // the wet stone's darkening (over the theme's rock colours)

// for checks in the browser console / tests
export const shoreDebug = {
  edgeAt: (x: number, y: number, t: number) => {
    const C = coast();
    return edgeAt(C, x + 0.5, y + 0.5, t, delay(C, x + 0.5, y + 0.5));
  },
  foam: (x: number, y: number) => F[y * GROUND_W + x],
  parts: () => parts.length,
  stones: () => COAST?.stones ?? [],
  foamAt: (i: number) => F[i],
  box: () => lastBox,
};
