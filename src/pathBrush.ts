// ---------------------------------------------------------------------------
// PATH BRUSH — a trodden earth path from its centre line (the new layout, /1c).
//
// You draw a line and say how wide it is at each point; this works out the
// ground from it, one value per ground block (terrain.ts's square blocks):
//   · two edges, each with its own slow swing (over 5 – 10 tiles) and its own
//     small bumps (over 2 – 4 tiles); a little wider in bends
//   · where paths meet, the corners fill up, so a crossing is wider by itself
//   · three zones: a light, trodden core; darker earth with small stones; a
//     broken rim of earthy grass, with tufts growing 1 – 3 blocks into the path
//   · how an end stops: rounded, broken up into paving stones (a bridge), or
//     running out in the sand (a pier)
// No outline and no lone blocks sticking out. Every noise is read at a place in
// the world, so drawing on never changes what is already there. No game state.
// ---------------------------------------------------------------------------
import { h2, noise } from './cliffBrush';

export const PATH_NONE = 0;
export const PATH_RIM = 1; // earthy grass beside it
export const PATH_SOIL = 2; // the transition: darker earth
export const PATH_CORE = 3; // trodden, light
export const PATH_PAVE = 4; // a paving stone
export const PATH_PAVE_EDGE = 5; // ... its shaded lower edge
export const PATH_DUST = 6; // thin earth on the sand, where it runs out

export type PathEnd = 'round' | 'stone' | 'sand';
export interface PathLook {
  vary: number; // slow swing of each edge, share of the width
  bumps: number; // small bumps of the edge, blocks
  tufts: number; // 0 … 1: how often grass grows into the path
  soil: number; // width of the darker zone, blocks
}
export interface PathLine {
  r: number; // half the normal width, blocks
  pts: [number, number][]; // the centre line, blocks
  w: number[]; // width at each point, 1 = normal
  ends: [PathEnd, PathEnd];
  look: PathLook;
}
// how far from its line a path can reach, blocks
export const pathReach = (l: PathLine) => Math.ceil(l.r * Math.max(1, ...l.w) * 1.35 + 5);
export const PAVE_LEN = 12;
export const SAND_LEN = 20;

interface Spot { x: number; y: number; tx: number; ty: number; l: number; r: number; a: number; b: number } // a, b: way to the start / the end
const SPOTS = new WeakMap<PathLine, Spot[]>();
// the line, smoothed, a spot every ~block with the reach of its two edges there
export function pathSpots(line: PathLine): Spot[] {
  const had = SPOTS.get(line);
  if (had) return had;
  // a curve that rounds the corners: every inner point pulled a little towards its neighbours
  const P = line.pts.map(([x, y], i) => {
    const a = line.pts[i - 1], b = line.pts[i + 1];
    return a && b ? [x * 0.6 + (a[0] + b[0]) * 0.2, y * 0.6 + (a[1] + b[1]) * 0.2] : [x, y];
  });
  const raw: { x: number; y: number; w: number }[] = [];
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] ?? P[i], b = P[i], c = P[i + 1], d = P[i + 2] ?? P[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1])));
    for (let k = 0; k < n; k++) {
      const t = k / n, e = t * t * (3 - 2 * t);
      raw.push({ x: cr(a[0], b[0], c[0], d[0], t), y: cr(a[1], b[1], c[1], d[1], t), w: line.w[i] + (line.w[i + 1] - line.w[i]) * e });
    }
  }
  const z = P.length - 1;
  raw.push({ x: P[z][0], y: P[z][1], w: line.w[z] });
  const m = raw.length, len = new Float32Array(m);
  for (let i = 1; i < m; i++) len[i] = len[i - 1] + Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
  const out = raw.map((q, i): Spot => {
    const a = raw[Math.max(0, i - 1)], b = raw[Math.min(m - 1, i + 1)];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const tx = m > 1 ? (b.x - a.x) / d : 1, ty = m > 1 ? (b.y - a.y) / d : 0;
    // how much it bends here, over about four tiles
    const A = raw[Math.max(0, i - 8)], B = raw[Math.min(m - 1, i + 8)];
    const u = Math.atan2(q.y - A.y, q.x - A.x), v = Math.atan2(B.y - q.y, B.x - q.x);
    const turn = i >= 4 && i < m - 4 ? Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) : 0;
    const bend = 0.95 + 0.1 * Math.min(1, turn / 0.9);
    // each edge swings on its own; only the place decides, not how the line was drawn
    const swing = (s: number) => (noise(q.x / 15, q.y / 15, s) - 0.5) * 2.4 * line.look.vary;
    return { x: q.x, y: q.y, tx, ty, l: line.r * q.w * (bend + swing(21)), r: line.r * q.w * (bend + swing(22)), a: len[i], b: len[m - 1] - len[i] };
  });
  SPOTS.set(line, out);
  return out;
}

export interface PathSheet {
  x0: number; y0: number; w: number; h: number;
  zone: Uint8Array;
  thin: Uint8Array; // 0 … 255: how much ground shows through (the sand end)
}
// The paths in the window [x0, x0 + w) x [y0, y0 + h); lines later in the list
// lie over earlier ones only where their zones meet, all of them are one ground.
export function drawPaths(lines: PathLine[], X0: number, Y0: number, W: number, H: number): PathSheet {
  const out: PathSheet = { x0: X0, y0: Y0, w: W, h: H, zone: new Uint8Array(W * H), thin: new Uint8Array(W * H) };
  // drawn a little larger, so the cleaning up at the window's border sees its neighbours
  const pad = 4, x0 = X0 - pad, y0 = Y0 - pad, w = W + 2 * pad, h = H + 2 * pad, n = w * h;
  const S = new Float32Array(n).fill(-99); // blocks inside the edge (+), outside (-)
  const soil = new Float32Array(n), tuft = new Float32Array(n), bump = new Float32Array(n);
  const pave = new Float32Array(n), sand = new Float32Array(n);
  let any = false;
  const s1 = new Float32Array(n), e1 = new Float32Array(n), e2 = new Float32Array(n);
  for (const L of lines) {
    const R = pathReach(L);
    const spots = pathSpots(L);
    let bx0 = w, by0 = h, bx1 = -1, by1 = -1;
    for (const q of spots) {
      const xa = Math.max(0, Math.floor(q.x - x0 - R)), xb = Math.min(w - 1, Math.ceil(q.x - x0 + R));
      const ya = Math.max(0, Math.floor(q.y - y0 - R)), yb = Math.min(h - 1, Math.ceil(q.y - y0 + R));
      if (xa > xb || ya > yb) continue;
      if (bx1 < 0) s1.fill(-99);
      bx0 = Math.min(bx0, xa); by0 = Math.min(by0, ya); bx1 = Math.max(bx1, xb); by1 = Math.max(by1, yb);
      for (let y = ya; y <= yb; y++)
        for (let x = xa; x <= xb; x++) {
          const dx = x + x0 + 0.5 - q.x, dy = y + y0 + 0.5 - q.y, d = Math.hypot(dx, dy);
          // left or right of the line, running into each other across its ends
          const side = d ? (q.tx * dy - q.ty * dx) / d : 0;
          const s = q.l + (q.r - q.l) * (0.5 + 0.5 * side) - d;
          const i = y * w + x;
          if (s > s1[i]) (s1[i] = s), (e1[i] = q.a), (e2[i] = q.b);
        }
    }
    if (bx1 < 0) continue;
    any = true;
    for (let y = by0; y <= by1; y++)
      for (let x = bx0; x <= bx1; x++) {
        const i = y * w + x, a = s1[i], b = S[i];
        if (a < -6) continue;
        // the corners between two paths fill up
        const k = b > -90 ? Math.max(0, 6 - Math.abs(a - b)) / 6 : 0;
        if (a > b) (soil[i] = L.look.soil), (tuft[i] = L.look.tufts), (bump[i] = L.look.bumps);
        S[i] = Math.max(a, b) + k * k * 1.5;
        for (const [end, way] of [[L.ends[0], e1[i]], [L.ends[1], e2[i]]] as const) {
          if (end === 'stone') pave[i] = Math.max(pave[i], 1 - way / PAVE_LEN);
          // (another path here stays whole)
          if (end === 'sand') sand[i] = b > 0 ? 0 : Math.max(sand[i], 1 - way / Math.min(SAND_LEN, (e1[i] + e2[i]) * 0.55));
        }
        if (b <= 0 && a > 0 && L.ends[0] !== 'sand' && L.ends[1] !== 'sand') sand[i] = 0;
      }
  }
  if (!any) return out;
  // ---- the edges' own small shape
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (S[i] < -6) continue;
      const X = x + x0, Y = y + y0;
      S[i] += bump[i] * ((noise(X / 5.5, Y / 5.5, 31) - 0.5) * 2 + (noise(X / 2.7, Y / 2.7, 32) - 0.5) * 0.7);
      if (sand[i] > 0) S[i] -= sand[i] ** 1.4 * (1.2 + 4.2 * noise(X / 4.5, Y / 3.2, 35));
      // tufts: clumps of grass here and there on the edge, at most three blocks into the path
      if (S[i] > 3.2 || S[i] < -2) continue;
      let cut = 0;
      const gx = Math.floor(X / 9), gy = Math.floor(Y / 9);
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const cx = gx + a, cy = gy + b;
          if (h2(cx, cy, 41) > tuft[i]) continue;
          const px = (cx + 0.15 + 0.7 * h2(cx, cy, 42)) * 9, py = (cy + 0.15 + 0.7 * h2(cx, cy, 43)) * 9;
          const rad = 2.3 + 1.8 * h2(cx, cy, 44), d = Math.hypot(X + 0.5 - px, (Y + 0.5 - py) * 1.15) / rad;
          if (d < 1) cut = Math.max(cut, (1.9 + 1.7 * h2(cx, cy, 45)) * Math.min(1, (1 - d) * 1.9));
        }
      // (the middle stays trodden: tufts from both sides never cut a path in two)
      S[i] = S[i] > 2.2 ? Math.max(S[i] - cut, Math.min(S[i], 0.6)) : S[i] - cut;
    }
  // ---- no lone blocks: what sticks out alone goes, a lone notch closes
  const clean = (m: Uint8Array, rounds: number) => {
    for (let r = 0; r < rounds; r++) {
      const o = m.slice();
      for (let y = 1; y < h - 1; y++)
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          const c = o[i - 1] + o[i + 1] + o[i - w] + o[i + w] + o[i - w - 1] + o[i - w + 1] + o[i + w - 1] + o[i + w + 1];
          if (o[i] ? c <= 3 : c >= 5) m[i] = o[i] ? 0 : 1;
        }
    }
    return m;
  };
  const path = new Uint8Array(n), core = new Uint8Array(n), rim = new Uint8Array(n);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (S[i] < -4) continue;
      const X = x + x0, Y = y + y0;
      if (S[i] > 0) path[i] = 1;
      // the zones' borders wander on their own, so the darker earth is no stripe along the edge
      if (S[i] > soil[i] * (-0.5 + 3 * noise(X / 7, Y / 7, 51)) + (h2(X, Y, 52) - 0.5) * 0.4) core[i] = 1;
      if (S[i] > -3.2 * noise(X / 5, Y / 5, 53) && noise(X / 4.6, Y / 4.6, 54) > 0.44) rim[i] = 1;
    }
  clean(path, 2);
  clean(core, 2);
  clean(rim, 1);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y + pad) * w + x + pad, o = y * W + x, X = X0 + x, Y = Y0 + y;
      if (!path[i]) {
        if (rim[i] && sand[i] < 0.3) out.zone[o] = PATH_RIM;
        continue;
      }
      out.zone[o] = core[i] ? PATH_CORE : PATH_SOIL;
      if (sand[i] > 0) {
        out.zone[o] = sand[i] > 0.12 && !core[i] ? PATH_DUST : out.zone[o];
        out.thin[o] = Math.round(255 * Math.min(0.8, Math.floor(sand[i] * 5 + noise(X / 3, Y / 3, 36) * 1.4) * 0.17));
      }
      if (pave[i] > 0 && S[i] > 0.3) {
        // the bridge's paving stones, more and more of them towards it, the last ones lone in the earth
        // (round-cornered stones of uneven size, pressed together)
        const u = X / 4.4, v = Y / 3.4;
        let d1 = 9, d2 = 9, id = 0, low = 0;
        for (let b = -1; b <= 1; b++)
          for (let a = -1; a <= 1; a++) {
            const cx = Math.floor(u) + a, cy = Math.floor(v) + b;
            const px = cx + 0.2 + 0.6 * h2(cx, cy, 61), py = cy + 0.2 + 0.6 * h2(cx, cy, 63), d = Math.hypot(u - px, v - py);
            if (d < d1) (d2 = d1), (d1 = d), (id = h2(cx, cy, 62)), (low = v - py);
            else if (d < d2) d2 = d;
          }
        if (id < pave[i] * 1.25 - 0.08 && d2 - d1 > 0.2) out.zone[o] = low > 0.3 ? PATH_PAVE_EDGE : PATH_PAVE;
      }
    }
  return out;
}

// How a path's line fits what it leads to: near an end it takes the width given
// there (stairs, a bridge), eased in over `over` blocks. Points in blocks.
export function fitWidth(pts: [number, number][], w: number[], atEnd: boolean, to: number, over = 14): number[] {
  const out = w.slice(), n = pts.length;
  let way = 0;
  for (let k = 0; k < n && way < over; k++) {
    const i = atEnd ? n - 1 - k : k, j = atEnd ? i + 1 : i - 1;
    if (k) way += Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
    const t = Math.max(0, 1 - way / over);
    out[i] = Math.round((w[i] + (to - w[i]) * t * t * (3 - 2 * t)) * 100) / 100;
  }
  return out;
}

// ---- working on lines (the editor) ---------------------------------------------
// a path's points under the eraser go; a path cut in the middle becomes two
export function cutLine<T extends { pts: [number, number][]; w: number[]; ends: [PathEnd, PathEnd] }>(l: T, gone: (x: number, y: number) => boolean): T[] | null {
  const out: T[] = [];
  let run: number[] = [];
  let hit = false;
  const flush = () => {
    if (run.length > 1) {
      const a = run[0], b = run[run.length - 1];
      out.push({ ...l, pts: run.map((i) => l.pts[i]), w: run.map((i) => l.w[i]), ends: [a === 0 ? l.ends[0] : 'round', b === l.pts.length - 1 ? l.ends[1] : 'round'] });
    }
    run = [];
  };
  l.pts.forEach(([x, y], i) => {
    if (gone(x, y)) (hit = true), flush();
    else run.push(i);
  });
  flush();
  return hit ? out : null;
}
