// ---------------------------------------------------------------------------
// CLOUD SHADOWS — the shadows of a few clouds drifting slowly over the island.
//
// Every cloud is its own little pixel canvas in world space (one canvas pixel
// = one ground block: 1ch wide, 1/WORLD_ASPECT em tall), multiplied over
// everything below it. Nothing tiles or repeats:
//
// - Shape: one of 8 hand-made cumulus silhouettes (3-5 round lobes, never a
//   flat bottom), each cloud with its own mirroring, a small fixed tilt,
//   proportions and lobe jitter. The lobes drift and swell very slowly, each on
//   its own long period, and a slowly moving noise roughens the outline, so a
//   cloud changes its shape over its crossing without ever pulsing or looping.
//   The edge is soft in three pixel steps; the core is ~14 % (theme: clouds.*).
// - Size: about 4 player widths (28 blocks), log-normal, ~0.7x-1.4x.
// - Movement: one wind for all (default 15° below east), each cloud 0.88x-1.12x
//   of its speed, no acceleration, no rotation.
// - Spawning: random gaps (exponential, with a slow "weather" that brings
//   busier and quiet spells, quiet enough for a while without any cloud),
//   sometimes a pair close together. Clouds are born upwind outside the world
//   and leave downwind outside it, so none appears or vanishes on screen. At
//   the normal zoom ~1 shows on average: often 0-2, sometimes 3.
// - All of it runs in world space on wall-clock time, so it does not care
//   where the player walks or how far the camera zooms. The world is
//   pre-warmed on load, so clouds are already on their way.
// ---------------------------------------------------------------------------
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { GROUND_W, GROUND_H } from './world';
import { WORLD_ASPECT } from './font';
import { hideOffscreen } from './offscreen';
import { cloudLook, onThemeChange, themeRevision, hexToRgb, type CloudLook } from './theme';

// the world in blocks
const WW = GROUND_W;
const WH = GROUND_H * WORLD_ASPECT;

// ---- the design's base values; the editor's Theme tab scales them (theme.ts CloudLook) ----
const BASE_W = 28; // average cloud width in blocks at size 1 (player ≈ 7 blocks)
const SPEED = 2.2; // blocks a second at speed 1
// mean clouds per block² at density 1: ~1 cloud on a 108 x 67-block screen
const AREA_DENSITY = 7.5e-5;
const STEPS = [0, 0.05, 0.095, 0.14]; // the soft edge: three steps of shade
const REDRAW_MS = 220; // shape changes are slow; redraw a few times a second

// 8 base silhouettes: lobes [x, y, r] in cloud widths, centred. Deliberately
// lopsided, with lobes hanging below the middle too (no flat bottoms).
const SHAPES: [number, number, number][][] = [
  [[-0.28, 0.05, 0.2], [-0.05, -0.08, 0.27], [0.22, 0.0, 0.22], [0.06, 0.14, 0.18]],
  [[-0.3, 0.08, 0.16], [-0.12, -0.04, 0.22], [0.1, -0.1, 0.25], [0.3, 0.06, 0.17], [0.0, 0.13, 0.19]],
  [[-0.22, -0.02, 0.25], [0.12, -0.07, 0.21], [0.3, 0.09, 0.15]],
  [[-0.32, 0.04, 0.14], [-0.12, -0.02, 0.21], [0.1, -0.12, 0.2], [0.22, 0.1, 0.2], [-0.04, 0.14, 0.15]],
  [[-0.18, 0.0, 0.27], [0.16, -0.04, 0.21], [0.04, 0.17, 0.15], [0.34, 0.07, 0.12]],
  [[-0.3, -0.06, 0.15], [-0.08, 0.0, 0.24], [0.18, -0.1, 0.19], [0.24, 0.12, 0.16]],
  [[-0.25, 0.1, 0.18], [-0.06, -0.1, 0.22], [0.15, 0.04, 0.25]],
  [[-0.34, 0.0, 0.13], [-0.16, -0.08, 0.2], [0.06, 0.02, 0.26], [0.3, -0.04, 0.16], [0.12, 0.18, 0.14]],
];

// smooth value noise (not tiling), for the outline's slow roughness
function hash(x: number, y: number, s: number) {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
}
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s);
  const b = hash(xi + 1, yi, s);
  const c = hash(xi, yi + 1, s);
  const d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function gauss() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

interface Lobe {
  x: number; // blocks, from the cloud's centre
  y: number;
  r: number;
  ax: number; // slow drift amplitude (blocks)
  ay: number;
  wx: number; // its angular speeds (rad/s): periods of ~40-110 s
  wy: number;
  wr: number;
  px: number; // phases
  py: number;
  pr: number;
}
interface Cloud {
  x: number; // centre, blocks
  y: number;
  speed: number; // 0.88-1.12 of the wind
  lobes: Lobe[];
  seed: number;
  half: number; // half the canvas size (blocks): the farthest a lobe can reach
  cv: HTMLCanvasElement;
  age: number; // seconds alive
  shape: number; // the shape's own clock (age x morph): drives its slow change
  drawn: number; // age when last drawn (-1 = never)
  near: boolean; // on screen or close to it: only then is it redrawn (offscreen.ts)
  unwatch?: () => void;
}

// how far a lobe can reach, in radii: farther with a softer or rougher edge than designed
const reachOf = (look: CloudLook) => (look.softness > 1 || look.roughness > 1 ? 1.75 : 1.4);

function makeCloud(look: CloudLook, x: number, y: number, k?: number): Cloud {
  const reach = reachOf(look);
  const spread = look.sizeSpread;
  const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  // ~0.7x-1.4x (at spread 1), most near 1
  const scale = k ?? Math.min(1.4 ** spread, Math.max(0.7 ** spread, Math.exp(gauss() * 0.18 * spread)));
  const W = BASE_W * look.size * scale;
  const sx = Math.random() < 0.5 ? -1 : 1;
  const sy = Math.random() < 0.35 ? -1 : 1;
  const squash = 0.78 + Math.random() * 0.2; // a little wider than tall
  const tilt = (Math.random() - 0.5) * 0.5; // ±14°, fixed for its life
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  let half = 0;
  const lobes: Lobe[] = shape.map(([lx, ly, lr]) => {
    const bx = (lx + (Math.random() - 0.5) * 0.06) * sx * W;
    const by = (ly + (Math.random() - 0.5) * 0.06) * sy * W * squash;
    const r = lr * W * (0.92 + Math.random() * 0.2);
    const x0 = bx * ct - by * st;
    const y0 = bx * st + by * ct;
    const per = () => (2 * Math.PI) / (40 + Math.random() * 70);
    const lobe = {
      x: x0,
      y: y0,
      r,
      ax: r * (0.08 + Math.random() * 0.08),
      ay: r * (0.06 + Math.random() * 0.07),
      wx: per(),
      wy: per(),
      wr: per(),
      px: Math.random() * 6.28,
      py: Math.random() * 6.28,
      pr: Math.random() * 6.28,
    };
    half = Math.max(half, Math.abs(x0) + r * reach + lobe.ax, Math.abs(y0) + r * reach + lobe.ay);
    return lobe;
  });
  half = Math.ceil(half) + 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = half * 2;
  cv.className = 'cloud-shadow';
  cv.style.width = `${half * 2}ch`;
  cv.style.height = `${(half * 2) / WORLD_ASPECT}em`;
  return { x, y, speed: 1 + (Math.random() - 0.5) * 0.24 * look.speedSpread, lobes, seed: Math.random() * 1000, half, cv, age: 0, shape: 0, drawn: -1, near: false };
}

function drawCloud(c: Cloud, look: CloudLook) {
  const rgb = hexToRgb(look.colour);
  const n = c.half * 2;
  const ctx = c.cv.getContext('2d');
  if (!ctx) return;
  const img = ctx.createImageData(n, n);
  const t = c.shape;
  // where the three shades begin, spread round the outline's middle
  const [e1, e2, e3] = [0.36, 0.48, 0.62].map((e) => 0.48 + (e - 0.48) * look.softness);
  // the lobes where they are now: slow drifts and swells, each its own period
  const L = c.lobes.map((l) => ({
    x: l.x + Math.sin(t * l.wx + l.px) * l.ax + c.half,
    y: l.y + Math.sin(t * l.wy + l.py) * l.ay + c.half,
    r: l.r * (1 + 0.07 * Math.sin(t * l.wr + l.pr)),
  }));
  const drift = t * 0.05; // the outline's roughness moves slowly through it
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      // the strongest lobe, plus a little of the next one: the necks where
      // two lobes meet fill in (one cloud, not a bunch of balls), while each
      // lobe keeps its round bump on the outline
      let f1 = 0;
      let f2 = 0;
      for (const l of L) {
        const dd = ((x + 0.5 - l.x) ** 2 + (y + 0.5 - l.y) ** 2) / (l.r * l.r);
        if (dd >= 3) continue;
        const g = Math.exp(-dd * 0.9);
        if (g > f1) [f1, f2] = [g, f1];
        else if (g > f2) f2 = g;
      }
      const f = f1 + f2 * 0.4;
      if (f < 0.15) continue;
      const v = f + ((vnoise(x / 4 + drift, y / 3.5, c.seed) - 0.5) * 0.24 + (vnoise(x / 1.8, y / 1.8 - drift, c.seed + 7) - 0.5) * 0.1) * look.roughness;
      const lv = v > e3 ? 3 : v > e2 ? 2 : v > e1 ? 1 : 0;
      if (!lv) continue;
      const i = (y * n + x) * 4;
      img.data[i] = rgb[0];
      img.data[i + 1] = rgb[1];
      img.data[i + 2] = rgb[2];
      img.data[i + 3] = Math.round(255 * Math.min(1, STEPS[lv] * look.strength));
    }
  ctx.putImageData(img, 0, 0);
  c.drawn = c.age;
}

// ---- the sky: spawning, drift and leaving, all in world blocks ----
class Sky {
  clouds: Cloud[] = [];
  nextIn = 0; // seconds to the next spawn
  clock = Math.random() * 1000; // drives the slow "weather"
  constructor(public onAdd: (c: Cloud) => void, public onRemove: (c: Cloud) => void) {}

  // how busy the sky is right now: 0.15-1.85 (at swing 1), changing over several minutes
  weather(swing: number) {
    const t = this.clock;
    const w = 0.6 * Math.sin(t / 97) + 0.4 * Math.sin(t / 211 + 1.7) + 0.25 * Math.sin(t / 43 + 4.1);
    return Math.max(0.15, 1 + w * 0.7 * swing);
  }

  step(dt: number, look: CloudLook) {
    this.clock += dt;
    const a = (look.direction * Math.PI) / 180;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const v = SPEED * look.speed;
    for (const c of this.clouds) {
      c.age += dt;
      c.shape += dt * look.morph;
      c.x += dx * v * c.speed * dt;
      c.y += dy * v * c.speed * dt;
    }
    // leave once wholly past the world's downwind edges, never on screen
    // (or, after a change of wind, once far outside it)
    const far = BASE_W * 6;
    this.clouds = this.clouds.filter((c) => {
      const out =
        (dx >= 0 ? c.x - c.half > WW + 4 : c.x + c.half < -4) ||
        (dy >= 0 ? c.y - c.half > WH + 4 : c.y + c.half < -4) ||
        c.x < -far || c.x > WW + far || c.y < -far || c.y > WH + far;
      if (out) this.onRemove(c);
      return !out;
    });
    if (v <= 0) return;
    // spawn rate so the area density stays at AREA_DENSITY: flux across the
    // upwind edges (their length across the wind) times the speed
    const across = WH * Math.abs(dx) + WW * Math.abs(dy);
    const rate = AREA_DENSITY * look.density * v * across * this.weather(look.weather) / (1 + look.pairs);
    this.nextIn -= dt;
    while (this.nextIn <= 0) {
      this.spawn(look, dx, dy, across);
      // exponential gaps: short and long ones mixed, no fixed rhythm
      this.nextIn += -Math.log(1 - Math.random()) / Math.max(1e-4, rate);
    }
  }

  spawn(look: CloudLook, dx: number, dy: number, across: number) {
    // a point on the upwind edges, weighted by how much wind crosses each
    const m = BASE_W * look.size * 1.6 * Math.max(1, 1.4 ** (look.sizeSpread - 1)); // far enough outside the world
    let x: number;
    let y: number;
    if (Math.random() * across < WH * Math.abs(dx)) {
      x = dx >= 0 ? -m : WW + m;
      y = Math.random() * (WH + 2 * m) - m - dy * m;
    } else {
      y = dy >= 0 ? -m : WH + m;
      x = Math.random() * (WW + 2 * m) - m - dx * m;
    }
    const c = makeCloud(look, x, y);
    this.add(c);
    if (Math.random() < look.pairs) {
      // a companion: smaller, close by, a little behind or beside
      const d = c.half * (0.9 + Math.random() * 0.5);
      const side = Math.random() < 0.5 ? -1 : 1;
      const along = -(0.3 + Math.random() * 0.5);
      const c2 = makeCloud(look, c.x + (dx * along - dy * side * 0.8) * d, c.y + (dy * along + dx * side * 0.8) * d, 0.6 + Math.random() * 0.3);
      c2.speed = c.speed * (0.97 + Math.random() * 0.06); // keeps company a while
      this.add(c2);
    }
  }

  add(c: Cloud) {
    this.clouds.push(c);
    this.onAdd(c);
  }
}

const subscribe = (fn: () => void) => onThemeChange(fn);
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function place(c: Cloud) {
  // canvas pixel = block: width in ch, height in em
  c.cv.style.transform = `translate3d(${c.x - c.half}ch, ${(c.y - c.half) / WORLD_ASPECT}em, 0)`;
}

export function CloudShadows() {
  useSyncExternalStore(subscribe, themeRevision);
  const L = cloudLook();
  const ref = useRef<HTMLDivElement>(null);
  const look = useRef(L);
  look.current = L;
  const skyRef = useRef<Sky | null>(null);

  // the look of the shade and its edge: redraw every cloud when it changes
  useEffect(() => {
    const sky = skyRef.current;
    if (!sky) return;
    for (const c of sky.clouds) c.drawn = -1; // (painted on the next frame, off screen when it comes near)
    if (reducedMotion()) for (const c of sky.clouds) drawCloud(c, look.current);
  }, [L.colour, L.strength, L.softness, L.roughness]);

  // what a cloud gets when it is born, and how they are spread: a change (only
  // the editor makes one) starts a new sky, so it shows at once and not only
  // when the clouds on screen have left
  const born = [L.size, L.sizeSpread, L.speedSpread, L.density, L.direction, L.weather, L.pairs, reachOf(L)].join();

  useEffect(() => {
    const host = ref.current;
    if (!L.on || !host) return;
    const still = reducedMotion(); // drawn once, all of them
    const sky = new Sky(
      (c) => {
        host.appendChild(c.cv);
        // (its shape goes by its age, so nothing is lost while it isn't drawn)
        if (!still) c.unwatch = hideOffscreen(c.cv, (near) => (c.near = near));
      },
      (c) => {
        c.unwatch?.();
        c.cv.remove();
      },
    );
    skyRef.current = sky;
    // pre-warm: run the sky for one crossing of the world, so clouds are
    // already spread over it (and on their way) when the game starts
    // (at speed 0 too: still clouds, not an empty sky)
    const warm = { ...look.current, speed: Math.max(0.15, look.current.speed) };
    const crossing = (WW + WH) / (SPEED * warm.speed);
    for (let t = 0; t < crossing; t += 1) sky.step(1, warm);
    const paint = () => {
      for (const c of sky.clouds) {
        if (still || (c.near && (c.drawn < 0 || (c.age - c.drawn) * 1000 >= REDRAW_MS))) drawCloud(c, look.current);
        place(c);
      }
    };
    paint();
    const end = () => {
      skyRef.current = null;
      for (const c of sky.clouds) c.unwatch?.();
      host.replaceChildren();
    };
    if (still) return end;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      // wall-clock time, capped so a hidden tab doesn't jump the sky
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      sky.step(dt, look.current);
      paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      end();
    };
  }, [L.on, born]);

  if (!L.on) return null;
  return <div ref={ref} className="cloud-shadows" aria-hidden style={{ width: `${GROUND_W}ch`, height: `${GROUND_H}em` }} />;
}
