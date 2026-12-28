// The water round what stands or floats in the sea, drawn into the motion
// overlay (TerrainCanvas.tsx) under the sprites:
//
//  - a pier's posts: a lapping collar at the waterline, rings running out from
//    it, the pier's shade on the water;
//    and the rest of the post under the surface, swaying and fading with depth;
//  - a boat: foam along the hull and slow rings while it lies still; bow foam
//    and a wake spreading behind it while it sails;
//  - the waves (shoreWater.ts's own swell, swellAt): each one that reaches a
//    post or a hull breaks on the side it comes from, with spray, foam running
//    round and a stronger ring. A hull also shows the wave rolling in.
//
// Everything is made of flat pixels of half a ground square, snapped to that
// grid like the shadows (shadows.ts), in the theme's foam colour, and only
// ever on water. Units: x in ch, y in lines; distances in ch, with y squashed
// for the view from above (FLAT). Time is water seconds.
import { GROUND_W, GROUND_H } from './world';
import { CH_EM } from './font';
import { terrainField, hash2, vnoise } from './terrain';
import { themeColor } from './theme';
import { SHORE_WATER as W, swellAt } from './shoreWater';
import type { Pier } from './pier';
import type { Stem } from './sway';

export interface Hull {
  id: string;
  x: number; // the sprite's top-left, ch / lines
  y: number;
  scale: number;
  sprite: string[];
  bg?: string[];
}

const PX = 0.5; // ch; as many em tall
const PY = PX * CH_EM; // lines
const FLAT = 0.5; // a circle on the water, seen from above at an angle
const MAX_BITS = 1100;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const angDist = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

// ---- the pixels of this frame: the strongest wins, so overlaps stay even ----
const layer = new Map<number, number>();
const COLS = Math.ceil(GROUND_W / PX);
let clip = [0, 0, 0, 0];
function dot(x: number, y: number, a: number) {
  if (a <= 0.03 || x < clip[0] || y < clip[1] || x >= clip[2] || y >= clip[3]) return;
  const f = terrainField();
  const block = Math.floor((y * f.bgH) / GROUND_H) * f.bgW + Math.floor(x);
  if (!f.blockWater[block]) return;
  const key = Math.floor(y / PY) * COLS + Math.floor(x / PX);
  if (a > (layer.get(key) ?? 0)) layer.set(key, a);
}
function flush(ctx: CanvasRenderingContext2D, charW: number, lineH: number, colour: string) {
  ctx.fillStyle = colour;
  for (const [key, a] of layer) {
    // a few steps of strength, not a gradient
    ctx.globalAlpha = Math.min(0.95, Math.ceil(a * 6) / 6) * W.fOpacity;
    ctx.fillRect((key % COLS) * PX * charW, Math.floor(key / COLS) * PY * lineH, PX * charW + 0.2, PY * lineH + 0.2);
  }
  layer.clear();
}
// an ellipse on the water round (cx, cy): rx, ry in ch; `alpha` by angle
function ellipse(cx: number, cy: number, rx: number, ry: number, alpha: (ang: number) => number) {
  const n = Math.max(12, Math.ceil((2 * Math.PI * Math.max(rx, ry)) / (PX * 0.8)));
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * 2 * Math.PI;
    dot(cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry * CH_EM, alpha(ang));
  }
}

// ---- what is remembered from frame to frame ----------------------------------
interface Ring {
  t0: number;
  amp: number;
  seed: number;
}
interface Body {
  rings: Ring[];
  hits: { t0: number; amp: number; ang: number }[];
  n: number; // the wave last seen here
  next: number; // when the next quiet ring starts
  seen: number;
  x: number; // boats: where it was, how fast it goes (ch/s, ch/s in screen-square units)
  y: number;
  vx: number;
  vy: number;
  spill: number; // wake bits owed
}
const bodies = new Map<string, Body>();
interface Bit {
  x: number;
  y: number;
  vx: number; // ch/s (y in ch too)
  vy: number;
  z: number; // height over the water, ch (spray)
  vz: number;
  age: number;
  life: number;
  a: number;
  wide: number; // pixels
}
let bits: Bit[] = [];
const addBit = (b: Bit) => {
  if (bits.length < MAX_BITS) bits.push(b);
};

function bodyAt(id: string, x: number, y: number, t: number): Body {
  let b = bodies.get(id);
  if (!b || t - b.seen > 1.5 || t < b.seen) {
    b = { rings: [], hits: [], n: NaN, next: t + hash2(x, y) * 2, seen: t, x, y, vx: 0, vy: 0, spill: 0 };
    bodies.set(id, b);
  }
  return b;
}
// the waves and rings of a post or hull: rx, ry its waterline (ch)
function stepBody(b: Body, t: number, dt: number, cx: number, cy: number, rx: number, ry: number, every: number, spray: number, ringAmp: number) {
  const sw = swellAt(cx, cy, t);
  const ang = Math.atan2(sw.dy, sw.dx);
  // a new wave has arrived (a boat sailing through the swell meets them sooner)
  if (b.n === b.n && sw.n > b.n && (!b.hits.length || t - b.hits[b.hits.length - 1].t0 > 1.2)) {
    const amp = clamp(sw.amp, 0.4, 1.8);
    const big = rx > 3 ? 1.7 : 1; // against a hull it flies higher than at a post
    b.hits.push({ t0: t, amp, ang });
    b.rings.push({ t0: t + 0.1, amp: 0.95, seed: Math.random() * 99 }, { t0: t + 0.55, amp: 0.7, seed: Math.random() * 99 });
    for (let i = Math.round(spray * amp); i > 0; i--) {
      const a = ang + (Math.random() - 0.5) * 2;
      const v = (1.2 + Math.random() * 2.6) * big;
      addBit({
        x: cx + Math.cos(a) * rx,
        y: cy + Math.sin(a) * ry * CH_EM,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * FLAT,
        z: 0.1,
        vz: (3 + Math.random() * 3.5 * amp) * big,
        age: -Math.random() * 0.2,
        life: 1.6,
        a: 0.95,
        wide: Math.random() < 0.3 ? 2 : 1,
      });
    }
  }
  b.n = sw.n;
  if (dt > 0 && t >= b.next) {
    b.rings.push({ t0: t, amp: ringAmp, seed: Math.random() * 99 });
    b.next = t + every * (0.8 + Math.random() * 0.4);
  }
  b.rings = b.rings.filter((r) => t - r.t0 < W.pLife);
  b.hits = b.hits.filter((h) => t - h.t0 < 1.8);
  b.seen = t;
  return { until: sw.until, amp: sw.amp, ang };
}
// ring, collar, hit: how strong each is (the editor's Wasser tab)
function drawBody(b: Body, t: number, cx: number, cy: number, rx: number, ry: number, reach: number, ring: number, collar: number, hit: number) {
  // the rings: broken into pieces, thinning out as they grow
  for (const r of b.rings) {
    const k = (t - r.t0) / W.pLife;
    if (k <= 0) continue;
    const d = 0.3 + reach * (1 - (1 - k) * (1 - k));
    ellipse(cx, cy, rx + d, ry + d * FLAT, (a) => {
      const gap = vnoise(Math.cos(a) * 1.7 + r.seed, Math.sin(a) * 1.7 + r.seed * 0.7, 41);
      return gap > 0.32 + k * 0.25 ? ring * r.amp * 0.8 * Math.min(1, k * 8) * (1 - k) : 0;
    });
  }
  // the collar: water lapping at the waterline, and a wave's foam running
  // round from the side it struck
  for (const d of [0.1, 0.55])
    ellipse(cx, cy, rx + d, ry + d * FLAT, (a) => {
      const lap = vnoise(Math.cos(a) * 2.3 + t * 0.7, Math.sin(a) * 2.3 + d * 9, 57);
      let v = lap > 0.42 + d * 0.3 ? collar * (0.45 + 0.6 * lap) : 0;
      for (const h of b.hits) {
        const at = t - h.t0 - (angDist(a, h.ang) / Math.PI) * 0.7;
        if (at > 0) v = Math.max(v, hit * h.amp * Math.exp(-at / 0.55) * (lap > 0.25 ? 1 : 0.4));
      }
      return v;
    });
}

// A post below the surface: its wood in the water's colour, fading with depth,
// each row shifted a little by the moving water
const POST_W = 2.1; // ch, as drawn (scripts/build-pier.mjs)
const DEPTH = 9; // rows of half a pixel
function sunkPost(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, charW: number, lineH: number) {
  const f = terrainField();
  const row = PY / 2;
  ctx.fillStyle = SUNK;
  for (let i = 0; i < DEPTH; i++) {
    const wy = y + i * row;
    const block = Math.floor((wy * f.bgH) / GROUND_H) * f.bgW + Math.floor(x);
    if (!f.blockWater[block]) return;
    const k = i / DEPTH;
    const sway = Math.round(Math.sin(t * 1.6 + i * 0.75 + x) * (0.4 + k * 1.4) * W.pSway) * (PX / 2);
    const w = POST_W * (1 - k * 0.25);
    ctx.globalAlpha = W.pSunk * (1 - k) ** 1.3;
    ctx.fillRect((x - w / 2 + sway) * charW, wy * lineH, w * charW, row * lineH);
  }
}
const SUNK = '#4f7078'; // wet wood seen through the water

// ---- the hull --------------------------------------------------------------
// Its waterline, from the art: the drawn columns of the bottom fifth of the
// sprite (a sail or an oar higher up doesn't count), in sprite cells
const HULLS = new WeakMap<string[], { x0: number; x1: number; y: number }>();
function waterline(h: Hull) {
  let w = HULLS.get(h.sprite);
  if (w) return w;
  const drawn = (r: number, c: number) => (h.sprite[r][c] ?? ' ') !== ' ' || !' .'.includes(h.bg?.[r]?.[c] ?? '.');
  const cols = Math.max(...h.sprite.map((l) => l.length));
  const rows = h.sprite.map((_, r) => {
    let a = Infinity,
      b = -1;
    for (let c = 0; c < cols; c++)
      if (drawn(r, c)) {
        a = Math.min(a, c);
        b = c + 1;
      }
    return { a, b, r };
  }).filter((q) => q.b > 0);
  const last = rows[rows.length - 1]?.r ?? h.sprite.length - 1;
  const foot = rows.filter((q) => q.r >= last - Math.max(1, Math.round(rows.length * 0.2)));
  w = foot.length ? { x0: Math.min(...foot.map((q) => q.a)), x1: Math.max(...foot.map((q) => q.b)), y: last + 1 } : { x0: 0, x1: cols, y: last + 1 };
  HULLS.set(h.sprite, w);
  return w;
}

function stepBoat(h: Hull, t: number, dt: number) {
  const w = waterline(h);
  const rx = ((w.x1 - w.x0) / 2) * h.scale;
  const ry = clamp(rx * 0.28, 0.8, 3.2);
  const cx = h.x + ((w.x0 + w.x1) / 2) * h.scale;
  const cy = h.y + w.y * h.scale - ry * CH_EM * 0.8;
  const b = bodyAt(`boat:${h.id}`, cx, cy, t);
  if (dt > 0) {
    const mx = cx - b.x,
      my = (cy - b.y) / CH_EM;
    // a jump (a teleport, a landing) is not sailing
    const far = Math.hypot(mx, my) > 6;
    const s = 1 - Math.exp(-dt / 0.18);
    b.vx += ((far ? 0 : mx / dt) - b.vx) * s;
    b.vy += ((far ? 0 : my / dt) - b.vy) * s;
  }
  b.x = cx;
  b.y = cy;
  const speed = Math.hypot(b.vx, b.vy);
  const sail = clamp((speed - 1) / 6, 0, 1);
  const wave = stepBody(b, t, dt, cx, cy, rx, ry, 1.9 - sail * 0.9, clamp(rx * 2.4, 14, 60) * W.bSpray, 0.8);
  // the wave rolling in: a broken line closing on the hull's sea side
  if (wave.until < 0.2) {
    const d = (wave.until / 0.2) * 9;
    ellipse(cx, cy, rx + d, ry + d * 0.8, (a) => {
      const off = angDist(a, wave.ang);
      return off < 1 && vnoise(a * 6 + b.n, 3, 23) > 0.3 ? (1 - wave.until / 0.2) * (1 - off * 0.7) * 0.9 : 0;
    });
  }
  drawBody(b, t, cx, cy, rx, ry, 3.6 * W.bReach, W.bRing, (0.8 + sail * 0.2) * W.bCollar, W.bHit);
  if (sail <= 0) return;
  const ux = b.vx / speed,
    uy = b.vy / speed;
  // the bow pushes foam ahead of it
  const head = Math.atan2(uy, ux);
  for (const d of [0.3, 0.8, 1.3, 1.8, 2.3])
    ellipse(cx, cy, rx + d, ry + d * 0.8, (a) => {
      const off = angDist(a, head);
      return off < 1.1 && vnoise(a * 5 + t * 2.5, d * 4 + t, 71) > 0.3 + d * 0.1 ? W.bBow * sail * (1 - off * 0.6) : 0;
    });
  if (dt <= 0) return;
  // the wake: foam left behind, spreading to both sides (the two arms of the
  // V, from the bow's shoulders) and churning at the stern
  b.spill += sail * clamp(rx * 7, 40, 170) * W.bWake * dt;
  while (b.spill >= 1) {
    b.spill -= 1;
    const arm = Math.random() < 0.7;
    const side = Math.random() < 0.5 ? -1 : 1;
    // the hull's half length and half width along the heading
    const len = Math.abs(ux) * rx + Math.abs(uy) * ry;
    const half = Math.abs(uy) * rx + Math.abs(ux) * ry;
    const along = arm ? len * (0.5 - Math.random() * 0.9) : -len * (0.85 + Math.random() * 0.3);
    const across = arm ? side * half : side * half * Math.random() * 0.8;
    const out = (arm ? 1.8 + sail * 2.2 * (0.6 + Math.random() * 0.4) : 0.4) * W.bSpread;
    addBit({
      x: cx + ux * along - uy * across,
      y: cy + (uy * along + ux * across) * CH_EM,
      vx: -uy * side * out,
      vy: ux * side * out,
      z: 0,
      vz: 0,
      age: 0,
      life: W.bWakeLife * (arm ? 3 : 2.2) * (0.7 + Math.random() * 0.6),
      a: arm ? 1 : 0.85,
      wide: 2 + Math.floor(Math.random() * 3),
    });
  }
}

// ---- once per overlay frame ----------------------------------------------------
export function drawRipples(
  ctx: CanvasRenderingContext2D,
  t: number,
  dt: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  charW: number,
  lineH: number,
  piers: readonly Pier[],
  boats: readonly Hull[],
  stems: readonly Stem[],
) {
  clip = [Math.max(0, x0), Math.max(0, y0), Math.min(GROUND_W, x1), Math.min(GROUND_H, y1)];
  const inView = (x: number, y: number) => x > x0 - 12 && x < x1 + 12 && y > y0 - 8 && y < y1 + 8;

  // the piers' shade on the water in front of them, moved right (light from
  // the upper left)
  for (const { deck, bounds, strips } of piers) {
    if (bounds.x1 < x0 || bounds.x0 > x1 || bounds.y1 < y0 || bounds.y0 > y1) continue;
    if (strips.length > 1) continue; // (a bowed bridge draws its own, along its edge)
    const deep = deck.y1 + (bounds.y1 - deck.y1) * 0.62;
    for (let y = deck.y1 - 0.5; y < deep; y += PY) for (let x = deck.x0 + 1; x < deck.x1 + 1; x += PX) dot(x, y, 1);
    for (let y = deck.y0 + 1; y < deck.y1; y += PY) for (let x = deck.x1 - 0.5; x < deck.x1 + 1; x += PX) dot(x, y, 1);
  }
  if (layer.size) {
    ctx.fillStyle = themeColor('water.deepest');
    ctx.globalAlpha = W.pShade;
    for (const key of layer.keys()) ctx.fillRect((key % COLS) * PX * charW, Math.floor(key / COLS) * PY * lineH, PX * charW, PY * lineH);
    layer.clear();
  }

  for (const p of piers)
    p.legs.forEach((l, i) => {
      if (!inView(l.x, l.y)) return;
      const b = bodyAt(`leg:${p.id}:${i}`, l.x, l.y, t);
      sunkPost(ctx, t, l.x, l.y, charW, lineH);
      stepBody(b, t, dt, l.x, l.y, 1, 0.5, W.pEvery, 7 * W.pSpray, 0.8);
      drawBody(b, t, l.x, l.y, 1, 0.5, 2.9 * W.pReach, W.pRing, 0.95 * W.pCollar, W.pHit);
    });
  // the plants: quiet rings, and when a wave comes in it breaks on them, runs
  // round and throws a few drops
  for (const l of stems) {
    if (!inView(l.x, l.y)) continue;
    const b = bodyAt(l.id, l.x, l.y, t);
    stepBody(b, t, dt, l.x, l.y, l.rx, l.ry, W.pEvery * 1.6, (3 + l.rx) * W.pSpray, 0.6);
    drawBody(b, t, l.x, l.y, l.rx, l.ry, 2.6 * W.pReach, 1.3 * W.pRing, 0.6 * W.pCollar, W.pHit);
  }
  for (const h of boats) if (inView(h.x, h.y) || inView(h.x + 20, h.y + 10)) stepBoat(h, t, dt);

  // foam bits and spray
  bits = bits.filter((p) => {
    p.age += dt;
    if (p.age >= p.life) return false;
    if (p.age <= 0) return true;
    const drag = Math.exp(-dt * 0.7);
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * dt;
    p.y += p.vy * CH_EM * dt;
    if (p.vz || p.z) {
      p.z += p.vz * dt;
      p.vz -= 11 * dt;
      if (p.z <= 0) return false; // back in the water
    }
    const a = p.a * (p.z > 0 ? 1 : 1 - p.age / p.life);
    for (let k = 0; k < p.wide; k++) dot(p.x + k * PX, p.y - p.z * CH_EM, a);
    return true;
  });
  flush(ctx, charW, lineH, themeColor('water.foam'));
  ctx.globalAlpha = 1;
  if (bodies.size > 60) for (const [id, b] of bodies) if (t - b.seen > 5) bodies.delete(id);
}

// for checks in the browser console / tests
export const rippleDebug = { bodies, bits: () => bits.length };
