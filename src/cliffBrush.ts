// ---------------------------------------------------------------------------
// CLIFF BRUSH — draws the rock wall round high ground (the new layout, /1c).
//
// You only paint which ground is high (elevation.ts); everything here follows
// from that shape, one value per ground block (terrain.ts's square blocks):
//   · the outline is worn into coves and noses, like the island's coast
//   · below it a wall of even height: soft round buttresses in five calm tones,
//     the same wall seen edge on at the sides, a thin rock line at the back
//   · one even block of light grass over the rock, no dark fringe
//   · towards an open end (a slope) the wall gets lower, its buttresses smaller,
//     its shadow weaker, and it ends softly rounded
//   · stone stairs in a cut through the rock
// Every noise is read at the block's place in the world, so painting on never
// changes what is already there. Pure: no imports from the game.
// ---------------------------------------------------------------------------

// what a block is (CliffSheet.mark)
export const CLIFF_NONE = 0;
export const CLIFF_ROCK = 1; // 1 … 5: the five rock tones, dark → light
export const CLIFF_RIM = 6; // light grass: over the rock and along the edge
export const CLIFF_RIM_SOFT = 7; // ... fading into the lawn
export const CLIFF_CLIMB = 8; // the lower meadow growing up the foot
export const CLIFF_STEP = 9; // 9 … 13: stairs, a tread · its joints, a front, tread · front in the cut's shadow

export interface CliffLook {
  height: number; // blocks of rock below the edge
  side: number; // blocks of rock at the sides
  taper: number; // over how many blocks it runs out towards an open end
  sway: number; // how far the outline swings in broad coves, blocks
  ripple: number; // ... and in small ones
}
export interface CliffStairs { x0: number; x1: number; y: number } // blocks: columns [x0, x1), y somewhere on the edge
export interface CliffInput {
  // read at a block (any place; off the map: false)
  high(x: number, y: number): boolean; // painted as high ground
  open(x: number, y: number): boolean; // the edge runs out here, no wall
  land(x: number, y: number): boolean; // not the sea
  meadow(x: number, y: number): boolean; // grass
  stairs: CliffStairs[];
}
export interface CliffSheet {
  x0: number; y0: number; w: number; h: number;
  mark: Uint8Array;
  shade: Float32Array; // the wall's shadow on the ground, 0 … 1
  high: Uint8Array; // high ground, with its worn outline
  wall: Uint8Array; // rock you can't walk through
}
// how far a change reaches, blocks
export const cliffReach = (L: CliffLook) => L.taper + L.height + 12;

export const h2 = (x: number, y: number, s = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
// smooth noise 0 … 1 at a place in the world
export function noise(x: number, y: number, s: number): number {
  const i = Math.floor(x), j = Math.floor(y);
  const f = x - i, g = y - j;
  const u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v;
}

// the exact distance (blocks) of every spot to the nearest set one
export function distanceTo(set: ArrayLike<number>, w: number, h: number): Float32Array {
  const INF = 1e7;
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = set[i] ? 0 : INF;
  const n = Math.max(w, h);
  const f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1);
  const line = (at: number, step: number, len: number) => {
    let any = false;
    for (let q = 0; q < len; q++) if ((f[q] = d[at + q * step]) < INF) any = true;
    if (!any) return;
    let k = 0;
    v[0] = 0;
    z[0] = -INF;
    z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s: number;
      for (;;) {
        const p = v[k];
        s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p));
        if (s <= z[k] && k > 0) k--;
        else break;
      }
      if (s <= z[k]) v[k] = q;
      else {
        k++;
        v[k] = q;
        z[k] = s;
      }
      z[k + 1] = INF;
    }
    for (let q = 0, j = 0; q < len; q++) {
      while (z[j + 1] < q) j++;
      d[at + q * step] = (q - v[j]) ** 2 + f[v[j]];
    }
  };
  for (let x = 0; x < w; x++) line(x, w, h);
  for (let y = 0; y < h; y++) line(y * w, 1, w);
  for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
  return d;
}
function blur(a: Float32Array, w: number, h: number, sig: number): Float32Array {
  const r = Math.ceil(sig * 3), k: number[] = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) sum += k[i + r] = Math.exp((-i * i) / (2 * sig * sig));
  const pass = (src: Float32Array, dx: number) => {
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = 0;
        for (let i = -r; i <= r; i++) {
          const xx = dx ? Math.min(w - 1, Math.max(0, x + i)) : x, yy = dx ? y : Math.min(h - 1, Math.max(0, y + i));
          v += src[yy * w + xx] * k[i + r];
        }
        out[y * w + x] = v / sum;
      }
    return out;
  };
  return pass(pass(a, 1), 0);
}
// the pieces of a mask: calls fn with the blocks of each
function pieces(m: Uint8Array, w: number, h: number, diag: boolean, fn: (list: number[], border: boolean) => void) {
  const seen = new Uint8Array(w * h);
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || seen[s]) continue;
    const list = [s];
    seen[s] = 1;
    let border = false;
    for (let q = 0; q < list.length; q++) {
      const x = list[q] % w, y = (list[q] - x) / w;
      if (!x || !y || x === w - 1 || y === h - 1) border = true;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if ((!dx && !dy) || (!diag && dx && dy)) continue;
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (m[j] && !seen[j]) (seen[j] = 1), list.push(j);
        }
    }
    fn(list, border);
  }
}

// The wall round the high ground in the window [x0, x0 + w) x [y0, y0 + h).
// Blocks nearer than cliffReach() to the window's border may be unfinished.
export function drawCliff(inp: CliffInput, L: CliffLook, x0: number, y0: number, w: number, h: number): CliffSheet {
  const n = w * h;
  const out: CliffSheet = { x0, y0, w, h, mark: new Uint8Array(n), shade: new Float32Array(n), high: new Uint8Array(n), wall: new Uint8Array(n) };
  const raw = new Uint8Array(n), op = new Uint8Array(n);
  let any = false;
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (inp.high(x0 + x, y0 + y)) (raw[i] = 1), (any = true);
      if (inp.open(x0 + x, y0 + y)) op[i] = 1;
    }
  if (!any) return out;

  // ---- the outline: swung in and out like a coast, but held in place at the stairs
  const no = raw.map((v) => 1 - v);
  const inside = distanceTo(no, w, h), outside = distanceTo(raw, w, h);
  const sd = new Float32Array(n);
  for (let i = 0; i < n; i++) sd[i] = Math.max(-60, Math.min(60, inside[i] - outside[i]));
  const at = (x: number, y: number) => {
    x = Math.max(0, Math.min(w - 1.001, x));
    y = Math.max(0, Math.min(h - 1.001, y));
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, k = j * w + i;
    return (sd[k] * (1 - f) + sd[k + 1] * f) * (1 - g) + (sd[k + w] * (1 - f) + sd[k + w + 1] * f) * g;
  };
  const stairs = inp.stairs.filter((s) => s.x1 > x0 - 20 && s.x0 < x0 + w + 20 && s.y > y0 - 20 && s.y < y0 + h + 20);
  let field: Float32Array = new Float32Array(n);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      const X = x0 + x, Y = y0 + y;
      let keep = 1;
      for (const s of stairs) {
        const dx = Math.max(0, s.x0 - X, X - s.x1);
        keep *= Math.max(0, Math.min(1, (Math.hypot(dx, (Y - s.y) * 1.3) - 5) / 10));
      }
      if (Math.abs(sd[i]) > 14) {
        field[i] = sd[i];
        continue;
      }
      const a = (f: number, s: number) => (noise(X * f, Y * f, s) - 0.5) * 3.4;
      field[i] = at(x + keep * (L.sway * a(0.055, 3) + L.ripple * a(0.13, 5)), y + keep * (L.sway * a(0.055, 4) + L.ripple * a(0.13, 6)));
    }
  field = blur(field, w, h, 1.8);
  const M = out.high;
  for (let i = 0; i < n; i++) M[i] = field[i] > 0 && (raw[i] || inp.land(x0 + (i % w), y0 + Math.floor(i / w))) ? 1 : 0;
  // no islets, no holes
  pieces(M.slice(), w, h, false, (l, b) => { if (!b && l.length < 60) for (const i of l) M[i] = 0; });
  pieces(M.map((v) => 1 - v), w, h, false, (l, b) => { if (!b && l.length < 60) for (const i of l) M[i] = 1; });
  // the edge runs straight across the stairs
  const gate = new Uint8Array(n);
  const steps: { x0: number; x1: number; y: number }[] = [];
  for (const s of stairs) {
    const a = s.x0 - x0, b = s.x1 - x0, mid = Math.floor((a + b) / 2);
    if (a < 1 || b > w - 1) continue;
    let y = Math.max(1, s.y - y0 - 9);
    while (y < h - 1 && !(M[(y - 1) * w + mid] && !M[y * w + mid])) y++;
    if (y >= h - 1 || Math.abs(y + y0 - s.y) > 14) continue;
    for (let x = a - 2; x < b + 2; x++)
      for (let k = 1; k <= 6; k++) {
        if (x < 0 || x >= w) continue;
        if (y - k >= 0) M[(y - k) * w + x] = 1;
        if (y + k - 1 < h) M[(y + k - 1) * w + x] = 0;
      }
    steps.push({ x0: a, x1: b, y });
    for (let yy = Math.max(0, y - 1); yy < Math.min(h, y + L.height); yy++) for (let x = a; x < b; x++) gate[yy * w + x] = 1;
  }

  // ---- towards an open end: k eases 1 → 0, p is the share of the height left, rounded off over the last blocks
  const anyOpen = op.some((v) => v);
  const away = anyOpen ? distanceTo(op, w, h) : new Float32Array(n).fill(99);
  const K = new Float32Array(n), p = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = Math.min(1, away[i] / L.taper), tip = Math.min(1, away[i] / 4);
    K[i] = t * t * (3 - 2 * t);
    p[i] = (0.4 + 0.6 * K[i]) * Math.sqrt(1 - (1 - tip) ** 2);
  }
  // every column: m carried on by as many rows as `rows` says at its edge (dir -1: upwards)
  const sweep = (m: Uint8Array, rows: (i: number) => number, dir = 1) => {
    const o = m.slice();
    for (let x = 0; x < w; x++) {
      let run = 0;
      for (let k = 1; k < h; k++) {
        const y = dir > 0 ? k : h - 1 - k, i = y * w + x, u = i - dir * w;
        if (m[i]) run = 0;
        else run = m[u] ? rows(u) : run - 1;
        if (run > 0) o[i] = 1;
      }
    }
    return o;
  };
  // the sides are the same wall seen edge on: the shape widened, then dropped, so both blend round the curve
  const wide = M.slice();
  for (let d = 1; d <= L.side; d++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!wide[i] && d <= L.side * p[i] + 1.4 && away[i] > 1 && ((x >= d && M[i - d]) || (x + d < w && M[i + d]))) wide[i] = 1;
      }
  let wall = sweep(wide, (i) => Math.round(L.height * p[i]));
  const under = sweep(M, () => L.height + 3), over = sweep(M, () => 4, -1);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (M[i]) wall[i] = 0;
      else if (wall[i] && !under[i] && over[i] && !(x >= L.side && M[i - L.side]) && !(x + L.side < w && M[i + L.side])) wall[i] = 0;
    }
  { // no wall thinner than two blocks
    const s = new Uint8Array(n), o = new Uint8Array(n);
    const full = (i: number) => M[i] || wall[i];
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; s[i] = full(i) && full(i + 1) && full(i + w) && full(i + w + 1) ? 1 : 0; }
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const i = y * w + x; if (s[i]) o[i] = o[i + 1] = o[i + w] = o[i + w + 1] = 1; }
    for (let i = 0; i < n; i++) wall[i] = wall[i] && o[i] && !gate[i] && away[i] > 0 ? 1 : 0;
  }

  // ---- where in the wall: rows below the edge, rows above the foot, how near the outside
  const up = new Uint8Array(n), dn = new Uint8Array(n), solid = new Uint8Array(n);
  for (let i = w; i < n; i++) up[i] = wall[i] ? up[i - w] + 1 : 0;
  for (let i = n - w - 1; i >= 0; i--) dn[i] = wall[i] ? dn[i + w] + 1 : 0;
  for (let i = 0; i < n; i++) solid[i] = wall[i] || M[i] || gate[i] ? 0 : 1;
  const low = distanceTo(solid, w, h);
  const drop = sweep(M, () => L.height + 2);
  const face = (i: number) => wall[i] === 1 && drop[i] === 1;
  // buttresses: centres along the middle of the wall, 6 to 12 blocks apart, so they turn with the curve
  const cand: { x: number; y: number; k: number; o: number }[] = [];
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (!wall[i] || !(face(i) ? up[i] === Math.max((up[i] + dn[i]) >> 1, 1) : low[i] > 1 && low[i] <= 2.3)) continue;
      const X = x0 + x, Y = y0 + y, cx = Math.floor(X / 4), cy = Math.floor(Y / 4);
      cand.push({ x, y, k: K[i], o: ((((cx * 7919 + cy * 104729) % 97) + 97) % 97) + h2(cx, cy, 2) });
    }
  cand.sort((a, b) => a.o - b.o || a.y - b.y || a.x - b.x);
  const C: { x: number; y: number; z: number; k: number }[] = [];
  for (const [lo, vary] of [[0.4 * L.height + 5.8, 3], [0.3 * L.height + 4.1, 0]]) // the second round fills what stayed flat
    for (const c of cand) {
      const gap = (lo + vary * h2(Math.floor((x0 + c.x) / 5), Math.floor((y0 + c.y) / 5), 0)) * (0.5 + 0.5 * c.k);
      if (C.every((q) => (c.x - q.x) ** 2 + ((c.y - q.y) * 0.9) ** 2 > gap * gap)) C.push({ x: c.x, y: c.y, z: h2(x0 + c.x, y0 + c.y, 1), k: c.k });
    }
  const mark = out.mark;
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (!wall[i]) continue;
      let d = 9, d2 = 9;
      for (const c of C) {
        if (Math.abs(c.x - x) > 22 || Math.abs(c.y - y) > 22) continue;
        const u = (x - c.x + 0.8 * c.k) / ((0.25 * L.height + 3.4 + 2 * c.z) * (0.5 + 0.5 * c.k));
        const v = (y - c.y + 0.09 * L.height * c.k) / ((0.62 * L.height + 0.6 + c.z) * (0.35 + 0.65 * c.k));
        const r = Math.sqrt(Math.max(0, Math.abs(u) ** 2.3 + Math.abs(v) ** 2.3 + 0.9 * u * v * (c.z - 0.5)));
        if (r < d) (d2 = d), (d = r);
        else if (r < d2) d2 = r;
      }
      // calm steps of light round each middle; creases, foot and outside fall into shade
      let t = d < 0.4 ? 4 : d < 0.66 ? 3 : d < 0.93 ? 2 : 1;
      if (d2 - d < 0.16 && d > 0.4) t = Math.min(t, 2);
      if (face(i)) { if (dn[i] <= 1 + Math.floor(L.height / 6)) t = Math.min(t, 2); }
      else if (low[i] <= 1) t = 1;
      else if (low[i] <= 2) t = Math.min(t, 2);
      t = Math.min(t, K[i] < 0.12 ? 2 : K[i] < 0.45 ? 3 : 4); // calmer light where it runs out
      mark[i] = CLIFF_ROCK + t;
    }

  // ---- the edge: light grass, one even block over the rock, a line of shade under it
  const body = M.slice();
  for (let y = 0; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (wall[i] && (M[i - 1] || M[i + 1])) body[i] = 1; }
  const turf = sweep(body, (i) => (away[i] > 1 ? 1 : 0));
  for (let i = 0; i < n; i++) turf[i] = M[i] || (turf[i] && wall[i] && !gate[i]) ? 1 : 0;
  for (let i = w; i < n; i++) if (wall[i] && !turf[i] && turf[i - w]) mark[i] = CLIFF_ROCK + 1;
  const rock = new Uint8Array(n);
  const toM = distanceTo(M, w, h), din = distanceTo(M.map((v) => 1 - v), w, h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (turf[i] && !M[i]) mark[i] = CLIFF_RIM;
      else if (M[i] && !gate[i]) {
        // the same light grass just inside the edge, now and then fading out over one more block
        if (din[i] <= 1 && away[i] > 2) mark[i] = CLIFF_RIM;
        else if (din[i] > 1 && din[i] <= 2 && K[i] > 0.12 && h2(Math.floor((x0 + x) / 6), Math.floor((y0 + y) / 5), 6) > 0.38) mark[i] = CLIFF_RIM_SOFT;
      } else if (!M[i] && !wall[i] && !gate[i] && toM[i] <= 1.5 && K[i] > 0.2) (mark[i] = CLIFF_ROCK + 1), (rock[i] = 1);
      if (wall[i] && !turf[i]) rock[i] = 1;
    }
  // no loose crumbs where it runs out, and no sliver of wall between two open ends
  pieces(rock, w, h, true, (l, b) => { if (!b && (l.length < 8 || l.every((i) => K[i] < 0.5))) for (const i of l) if (K[i] < 1) (mark[i] = 0), (wall[i] = 0); });
  // ... and no light edge where the wall has gone
  const left = distanceTo(rock.map((v, i) => (v && mark[i] ? 1 : 0)), w, h);
  for (let i = 0; i < n; i++) if ((mark[i] === CLIFF_RIM || mark[i] === CLIFF_RIM_SOFT) && left[i] > 5) mark[i] = 0;
  // the meadow grows a little up the foot
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (wall[i] && !turf[i] && !wall[i + w] && !M[i + w] && !gate[i + w] && !gate[i - 1] && !gate[i + 1] && K[i] > 0.6 && h2(Math.floor((x0 + x) / 4), 5, 0) > 0.6 && inp.meadow(x0 + x, y0 + y + 1)) mark[i] = CLIFF_CLIMB;
    }
  // the stairs lie in a cut through the rock and nowhere beyond it: from the dark
  // line under the edge down to the wall's foot. Every step is a dark front and a
  // light tread. Rock stands on both sides, the left in shade, the right in the
  // light; and as it rises higher over the lower steps, the left one's shadow gets
  // broader towards the foot.
  for (const s of steps)
    for (let j = 1; j < L.height; j++) {
      const y = s.y + j, tread = j % 2 === 0, dark = 1 + Math.floor(((j - 1) * 3) / (L.height - 1)); // the shadow's columns
      if (y >= h) break;
      for (let x = s.x0; x < s.x1; x++) {
        const i = y * w + x, c = x - s.x0;
        if (c === 0 || x === s.x1 - 1) {
          mark[i] = CLIFF_ROCK + (j === 1 || !c ? 0 : j < L.height - 2 ? 4 : 3);
          wall[i] = 1;
          continue;
        }
        const joint = (c + j) % 4 === 0 && c > dark + 1 && x < s.x1 - 3; // between two slabs
        mark[i] = CLIFF_STEP + (tread ? (c <= dark ? 3 : joint ? 1 : 0) : c <= dark ? 4 : 2);
      }
    }
  // the shadow on the ground, down and to the right
  const high = (x: number, y: number) => x >= 0 && y >= 0 && (wall[y * w + x] || (gate[y * w + x] && !M[y * w + x]));
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      if (M[i] || mark[i]) continue;
      const s = high(x - 1, y - 1) || high(x, y - 1) ? 0.22 : high(x - 1, y - 2) || high(x - 2, y - 2) || high(x - 2, y - 1) ? 0.11 : 0;
      out.shade[i] = s * K[i];
    }
  return ((out.wall = wall), out);
}
