// ---------------------------------------------------------------------------
// FOOTSTEPS — the few pixels a running foot kicks up.
//
// Terrain decides what they are: blades of grass over grass, dust over sand,
// dirt and stone, nothing on boards or in water. Each one takes its colour
// from the very ground block under the shoe, a step lighter. They are pixels
// of half a ground square on the ground's own half-square grid (like the
// player's shadow), so they move in whole pixels.
// ---------------------------------------------------------------------------
import { GROUND_W, GROUND_H, type Ent } from './world';
import { WORLD_ASPECT } from './font';
import { terrainField, KIND_GRASS, KIND_BUSH, KIND_MEADOW, KIND_WATER } from './terrain';
import { piersOf } from './pier';
import { themeSwatch } from './theme';
import { mixHex } from './artDirection';

export interface Bit {
  x: number; // ch, where it starts
  y: number; // lines
  vx: number; // ch per life
  up: number; // lines it rises at its highest
  sink: number; // lines below its start at the end
  sway: number; // ch it swings to the sides (a falling leaf)
  w: number; // half squares
  h: number;
  c: string;
  life: number; // ms
  t0: number;
  alpha: number;
}

// one pixel: half a ground square
export const PX = 0.5; // ch
export const PY = 0.5 / WORLD_ASPECT; // lines

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export interface Underfoot {
  kind: 'grass' | 'dust';
  c: string; // the ground's own colour here
}
export function underfoot(x: number, y: number, ents: readonly Ent[]): Underfoot | null {
  if (x < 0 || y < 0 || x >= GROUND_W || y >= GROUND_H) return null;
  if (piersOf(ents).some(({ deck: d }) => x >= d.x0 && x <= d.x1 && y >= d.y0 && y <= d.y1)) return null;
  const F = terrainField();
  const k = F.kind[Math.floor(y) * GROUND_W + Math.floor(x)];
  if (k === KIND_WATER) return null;
  const i = (Math.min(F.bgH - 1, Math.floor(y * (F.bgH / GROUND_H))) * F.bgW + Math.floor(x)) * 4;
  const c = '#' + [0, 1, 2].map((n) => F.bg[i + n].toString(16).padStart(2, '0')).join('');
  return { kind: k === KIND_GRASS || k === KIND_BUSH || k === KIND_MEADOW ? 'grass' : 'dust', c };
}

// what one running step throws up behind the shoe at (x, y)
export function stepBits(x: number, y: number, dx: number, dy: number, on: Underfoot, now: number): Bit[] {
  const n = 2 + Math.floor(Math.random() * 3); // 2-4
  const grass = on.kind === 'grass';
  // up and down they come out to both sides of the shoes, else the body hides them
  const wide = dy > 0 ? 1.9 : 1; // running down, the hair hides more
  const out = (i: number) => (i % 2 ? 1 : -1) * wide * (1 + Math.floor(i / 2) * 0.6);
  // sand is pale already: some of its grains are a shade darker instead
  const pale = parseInt(on.c.slice(1, 3), 16) > 215;
  const dust = (i: number) => (pale && i % 2 === 0 ? mixHex(on.c, themeSwatch('sand.glyph'), 0.38) : mixHex(on.c, '#fff0cf', pale ? 0.75 : i % 2 ? 0.34 : 0.5));
  return Array.from({ length: n }, (_, i) => ({
    x: x - dx * rnd(0.3, 0.9) + (dx ? 0 : out(i)),
    y: y - rnd(0, 0.25) - dy * 0.1,
    vx: -dx * rnd(0.7, 1.9) + (dx ? 0 : Math.sign(out(i)) * wide * rnd(0.4, 1)),
    up: rnd(0.35, 0.8) + (dy > 0 ? 0.3 : 0),
    sink: dy < 0 ? 0.35 : -0.1,
    sway: 0,
    w: 1,
    h: grass && i % 2 === 0 ? 2 : 1,
    c: grass ? mixHex(on.c, themeSwatch('grass.glyph'), i % 2 ? 0.65 : 0.9) : dust(i),
    life: rnd(260, 380),
    t0: now,
    alpha: grass ? 0.9 : 0.85,
  }));
}

// a small leaf coming loose at (x, y); it is gone within `life` ms
export function leafBit(x: number, y: number, dx: number, c: string, now: number, life: number, fall: number): Bit {
  return { x, y, vx: dx * 1.2, up: 0, sink: fall, sway: 0.7, w: 2, h: 1, c, life, t0: now, alpha: 0.95 };
}

// where it is and how strong, `now`; null once it's gone
export function bitAt(b: Bit, now: number): { x: number; y: number; a: number } | null {
  const t = (now - b.t0) / b.life;
  if (t >= 1) return null;
  if (t < 0) return { x: b.x, y: b.y, a: 0 };
  const out = 1 - (1 - t) * (1 - t); // quick off the shoe, then slower
  const x = b.x + b.vx * out + (b.sway ? Math.sin(t * Math.PI * 2.5) * b.sway : 0);
  const y = b.y - b.up * 4 * t * (1 - t) + b.sink * t;
  // fades in three steps, not a smooth blur
  const a = b.alpha * (t < 0.45 ? 1 : t < 0.72 ? 0.65 : 0.3);
  return { x: Math.round(x / PX) * PX, y: Math.round(y / PY) * PY, a };
}
