// The island's ground for the tilted view. From the game's map it takes what lies where (water, sand,
// grass, paths, hill levels, colours); the shapes are made here: contours without the map's stair-steps,
// a beach that rises gently out of the sea, a bank up to the grass, land that swells inland, rock faces
// where the map has cliffs and easy slopes where it has ramps.
import * as THREE from 'three';
export const AX = 1.2; // units per tile across (1 per tile down the map)
const HILL = 2.3, T = 10, G = 0.2, PX = 2; // height of a hill level; ground texels per unit; mesh step in units; texels per visible pixel
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
// distance (in texels) from every texel to the nearest one that is set
function reach(set, w, h) {
  const d = new Float32Array(w * h), D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = set[i] ? 0 : 1e6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let m = d[i]; if (x) m = Math.min(m, d[i - 1] + 1); if (y) { m = Math.min(m, d[i - w] + 1); if (x) m = Math.min(m, d[i - w - 1] + D); if (x < w - 1) m = Math.min(m, d[i - w + 1] + D); } d[i] = m; }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let m = d[i]; if (x < w - 1) m = Math.min(m, d[i + 1] + 1); if (y < h - 1) { m = Math.min(m, d[i + w] + 1); if (x) m = Math.min(m, d[i + w - 1] + D); if (x < w - 1) m = Math.min(m, d[i + w + 1] + D); } d[i] = m; }
  return d;
}
function blur(a, w, h, r) { // box, twice
  const b = new Float32Array(a.length);
  for (let k = 0; k < 2; k++) {
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += a[o + Math.max(0, Math.min(w - 1, x))]; for (let x = 0; x < w; x++) { b[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.max(0, Math.min(h - 1, y)) * w + x]; for (let y = 0; y < h; y++) { a[y * w + x] = s / (2 * r + 1); s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
  }
  return a;
}

// W: baked world; cells: ImageData of the ground, one pixel per cell; pond: {data, cols, rows, x, y, w, h}
// (ImageData, one pixel per art cell, the tree taken out); photo(x, y): the ground's colour at a tile, in full detail; pads: level places [x, y, w, h] in tiles
export function makeTerrain(W, cells, pond, pads, time, deepColor, photo) {
  const { cw, ch } = W, N = cw * ch, C = cells.data;
  const [WATER, SAND, GRASS, DIRT] = [0, 1, 2, 3];
  // ---- what every cell is; rock faces and stairs become the ground around them
  const kind = new Int8Array(N), hill = new Float32Array(N), src = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    const r = C[i * 4], g = C[i * 4 + 1], b = C[i * 4 + 2], grey = Math.max(r, g, b) - Math.min(r, g, b) < 42 && r < 165;
    kind[i] = b > r - 6 && !grey ? WATER : g > r ? GRASS : r - b > 78 && r < 214 && g < 172 ? DIRT : SAND;
    if (W.face[i] >= 0 || grey || W.conn[i] === 1) kind[i] = -1;
    hill[i] = W.h[i] > 5 ? 1 : 0; src[i] = i;
  }
  const stairs = [];
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (W.conn[y * cw + x] === 1) { const s = stairs.find((q) => x < q.x1 + 6 && x > q.x0 - 6 && y < q.y1 + 6); if (s) { s.x0 = Math.min(s.x0, x); s.x1 = Math.max(s.x1, x + 1); s.y1 = Math.max(s.y1, y + 1); } else stairs.push({ x0: x, x1: x + 1, y0: y, y1: y + 1 }); }
  for (const s of stairs) { const full = (y) => { let n = 0; for (let x = s.x0; x < s.x1; x++) n += W.conn[y * cw + x] === 1; return n > (s.x1 - s.x0) * 0.8; }; while (s.y1 > s.y0 + 1 && !full(s.y1 - 1)) s.y1--; while (s.y0 < s.y1 - 1 && !full(s.y0)) s.y0++; }
  { // fill from the nearest known cell, from below the hill for the faces
    let q = []; for (let i = 0; i < N; i++) if (kind[i] >= 0) q.push(i);
    const low = (i) => !hill[i];
    for (const pass of [low, () => true]) { let f = q.filter(pass); while (f.length) { const n = []; for (const i of f) for (const d of [cw, -cw, 1, -1]) { const j = i + d; if (j < 0 || j >= N || kind[j] >= 0 || (hill[j] && pass === low)) continue; kind[j] = kind[i]; src[j] = src[i]; n.push(j); } f = n; } }
  }
  for (const s of stairs) for (let y = s.y0; y < s.y1; y++) for (let x = s.x0; x < s.x1; x++) kind[y * cw + x] = DIRT;
  // hill height 0..1: ramps eased between their ends, stairs an even climb
  for (let i = 0; i < N; i++) if (W.face[i] >= 0) hill[i] = 0;
  for (let k = 0; k < 160; k++) for (let y = 1; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) { const i = y * cw + x; if (W.conn[i] === 2) hill[i] = (hill[i - 1] + hill[i + 1] + 2 * hill[i - cw] + 2 * hill[i + cw]) / 6; }
  for (const s of stairs) for (let y = s.y0; y < s.y1; y++) for (let x = s.x0; x < s.x1; x++) hill[y * cw + x] = 1 - (y - s.y0 + 0.5) / (s.y1 - s.y0);

  // ---- texels: the kind most cells around vote for, with a little unrest so that no edge is ruled
  const tw = Math.round(W.TW * AX * T), th = W.TH * T, M = tw * th, kt = new Uint8Array(M), cx = (4 / AX) / T, cy = 2 / T;
  const vote = [0, 0, 0, 0];
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const wx = x / T, wy = y / T, fx = (x + 0.5) * cx - 0.5 + (noise(wx * 1.3, wy * 1.3) - 0.5) * 1.5, fy = (y + 0.5) * cy - 0.5 + (noise(wx * 1.3 + 40, wy * 1.3) - 0.5) * 0.9;
    const ix = Math.round(fx), iy = Math.round(fy); vote[0] = vote[1] = vote[2] = vote[3] = 0; let first = -1, same = true;
    for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) { const X = ix + i, Y = iy + j; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const k = kind[Y * cw + X]; if (first < 0) first = k; else if (k !== first) same = false; const dx = (X - fx) * 0.3, dy = (Y - fy) * 0.5; vote[k] += Math.exp(-(dx * dx + dy * dy) * 3.6); }
    kt[y * tw + x] = same ? first : vote.indexOf(Math.max(...vote));
  }
  const hillT = new Float32Array(M), rampT = new Float32Array(M);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    let X = Math.min(cw - 1, Math.floor((x + 0.5) * cx)), Y = Math.min(ch - 1, Math.max(0, Math.floor((y - 6.5) * cy)));
    const near = stairs.some((s) => X > s.x0 - 3 && X < s.x1 + 2 && Y > s.y0 - 4 && Y < s.y1 + 3);
    if (near) Y = Math.min(ch - 1, Math.floor((y + 0.5) * cy)); else { X = Math.max(0, Math.min(cw - 1, Math.round(X + (noise(x / 9, y / 9) - 0.5) * 3.4))); Y = Math.max(0, Math.min(ch - 1, Math.round(Y + (noise(x / 9 + 70, y / 9) - 0.5) * 2))); }
    hillT[y * tw + x] = hill[Y * cw + X]; rampT[y * tw + x] = W.conn[Y * cw + X] ? 1 : 0;
  }
  for (let i = 0; i < M; i++) if (kt[i] === WATER && hillT[i] > 0.02) kt[i] = GRASS;
  const isW = kt.map((k) => (k === WATER ? 1 : 0)), isG = kt.map((k) => (k >= GRASS ? 1 : 0));
  const inv = (a) => a.map((v) => 1 - v);
  const land = reach(isW, tw, th), sea = reach(inv(isW), tw, th), inG = reach(inv(isG), tw, th), outG = reach(isG, tw, th);
  const top = reach(hillT.map((v) => (v > 0.9 ? 0 : 1)), tw, th); blur(hillT, tw, th, 2);
  for (let i = 0; i < M; i++) if (kt[i] === WATER && hillT[i] > 0.03) kt[i] = GRASS;
  blur(rampT, tw, th, 5);

  // ---- heights
  const H = new Float32Array(M);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = y * tw + x, d = land[i] / T; if (!d && hillT[i] < 0.02) continue;
    const g = (inG[i] - outG[i]) / T, wx = x / T, wy = y / T;
    const beach = d ? 0.05 + 0.5 * (1 - Math.exp(-d / 4.5)) + (noise(wx * 0.6, wy * 0.8) - 0.5) * 0.12 * smooth(0.4, 2, d) : 0;
    const bank = 0.72 * smooth(-0.55, 0.95, g + (noise(wx * 0.9, wy * 0.9 + 9) - 0.5) * 0.5);
    const swell = g > 0 ? 0.6 * (1 - Math.exp(-g / 6)) + (noise(wx * 0.17, wy * 0.2) - 0.45) * 0.9 * smooth(0.5, 5, g) + (noise(wx * 0.5, wy * 0.6) - 0.5) * 0.16 * smooth(0.5, 3, g) : 0;
    H[i] = Math.max(0, beach + (bank + swell) * smooth(0, 1.1, d)) + hillT[i] * HILL + 0.4 * (1 - Math.exp(-top[i] / T / 4));
  }
  blur(H, tw, th, 1);
  const level = (inside, to, soft, off) => { // press an area flat, easing into what is around it
    const d = reach(inside, tw, th); let s = 0, n = 0; for (let i = 0; i < M; i++) if (d[i] > 0 && d[i] < 6 && kt[i] !== WATER) { s += H[i]; n++; }
    const y0 = (to ?? s / n) + off; for (let i = 0; i < M; i++) if (d[i] < soft * T && kt[i] !== WATER) H[i] += (y0 - H[i]) * (1 - smooth(0, soft, d[i] / T)); return y0;
  };
  const box = (x, y, w, h) => { const m = new Uint8Array(M); for (let j = Math.floor(y * T); j < (y + h) * T; j++) for (let i = Math.floor(x * AX * T); i < (x + w) * AX * T; i++) if (i >= 0 && j >= 0 && i < tw && j < th) m[j * tw + i] = 1; return m; };
  for (const p of pads) level(box(...p), null, 1.2, 0);

  for (const s of stairs) { // one even slope, so their picture lies flat
    const X0 = Math.round(s.x0 / cx), X1 = Math.round(s.x1 / cx), Y0 = s.y0 * 5 - 4, Y1 = Math.min(th - 1, s.y1 * 5 + 3), m = (X0 + X1) >> 1, a = H[Y0 * tw + m], b = H[Y1 * tw + m];
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x < X1; x++) H[y * tw + x] = a + ((b - a) * (y - Y0)) / (Y1 - Y0);
  }

  // ---- colours
  const cv = Object.assign(document.createElement('canvas'), { width: tw, height: th }), c2 = cv.getContext('2d'), out = c2.createImageData(tw, th), O = out.data;
  // the water keeps to a few flat tones, averaged from the picture's own
  const tone = (r, g, b) => Math.max(0, Math.min(7, Math.floor((r + g + b - 330) / 34))), tones = Array.from({ length: 8 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < N; i++) if (kind[i] === WATER && src[i] === i) { const c = [C[i * 4], C[i * 4 + 1], C[i * 4 + 2]], k = tones[tone(...c)]; c.forEach((v, q) => (k[q] += v)); k[3]++; }
  const water = tones.map((k, i) => (k[3] > 20 ? k.slice(0, 3).map((v) => v / k[3]) : null)); for (let i = 0; i < 8; i++) water[i] ??= water.find((w, j) => w && j > i) ?? water.findLast((w) => w);
  const pale = (i) => C[i * 4] > 150; // foam and beach light in the picture's water: drawn by the shader instead
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = y * tw + x, k = kt[i], fx = (x + 0.5) * cx - 0.5, fy = (y + 0.5) * cy - 0.5; let r = 0, g = 0, b = 0;
    if (k === WATER) {
      let n = 0; const X = Math.floor(fx), Y = Math.floor(fy);
      for (let R = 1; R < 9 && n < 0.2; R += 2) { r = g = b = n = 0; for (let q = 1 - R; q <= R; q++) for (let p = 1 - R; p <= R; p++) { const a = X + p, e = Y + q; if (a < 0 || e < 0 || a >= cw || e >= ch) continue; const j = e * cw + a; if (kind[j] !== WATER || src[j] !== j || pale(j)) continue; const w = Math.max(0.001, 1 - Math.abs(a - fx) / R) * Math.max(0.001, 1 - Math.abs(e - fy) / R); r += w * C[j * 4]; g += w * C[j * 4 + 1]; b += w * C[j * 4 + 2]; n += w; } }
      if (n) { r /= n; g /= n; b /= n; } else { r = 126; g = 222; b = 238; }
      const s = 1 - smooth(0, 1.5, sea[i] / T); r += (150 - r) * s; g += (229 - g) * s; b += (232 - b) * s;
      const grain = (hash(x >> 1, y >> 1) - 0.5) * 9 + (noise(x / 26, y / 11) - 0.5) * 34; [r, g, b] = water[tone(r + grain, g + grain, b + grain)];
    } else {
      let j = -1; for (let t = 0; t < 14 && j < 0; t++) { const R = 0.6 + t * 0.45, a = Math.round(fx + (hash(x * 3 + t, y) - 0.5) * 2 * R), e = Math.round(fy + (hash(x, y * 3 + t) - 0.5) * 2 * R); if (a >= 0 && e >= 0 && a < cw && e < ch && kind[e * cw + a] === k && src[e * cw + a] === e * cw + a) j = e * cw + a; }
      if (j >= 0) { r = C[j * 4]; g = C[j * 4 + 1]; b = C[j * 4 + 2]; } else [r, g, b] = k === GRASS ? [134, 176, 86] : k === DIRT ? [199, 155, 101] : [240, 218, 172];
      const e = (inG[i] - outG[i]) / T; let m = 1 + (Math.floor(hash(x >> 1, y >> 1) * 4) / 3 - 0.5) * 0.075;
      if (k === GRASS && e < 0.34) m *= hash(x >> 1, y) < 0.5 ? 0.9 : 0.97; if (k === SAND && e > -0.42) m *= 0.93; // grass hangs over the sand a little
      r *= m; g *= m; b *= m;
    }
    O[i * 4] = r; O[i * 4 + 1] = g; O[i * 4 + 2] = b; O[i * 4 + 3] = 255;
  }
  // the stairs' own picture, lying on the slope
  for (const s of stairs) for (let y = s.y0 * 5; y < s.y1 * 5; y++) for (let x = Math.round(s.x0 / cx); x < s.x1 / cx; x++) O.set(photo(Math.min(s.x1 / 4 - 0.02, ((x + 0.5) * cx) / 4), (y + 0.5) / T), (y * tw + x) * 4);
  // the pond in its own art: every colour's outline eased the same way, the water sunk a little into the grass
  const inPond = new Uint8Array(M), islet = new Uint8Array(M), P = pond.data.data;
  const x0 = Math.floor(pond.x * AX * T), y0 = Math.floor(pond.y * T), pw = pond.w * AX * T, ph = pond.h * T, tally = new Map();
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const fx = ((x + 0.5) / pw) * pond.cols - 0.5, fy = ((y + 0.5) / ph) * pond.rows - 0.5, X = Math.round(fx), Y = Math.round(fy); tally.clear(); let best = -1, bw = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = X + i, e = Y + j, o = a < 0 || e < 0 || a >= pond.cols || e >= pond.rows ? -1 : (e * pond.cols + a) * 4, key = o < 0 || P[o + 3] < 128 ? -1 : (P[o] << 16) | (P[o + 1] << 8) | P[o + 2]; const w = (tally.get(key) ?? 0) + Math.exp(-((a - fx) ** 2 + (e - fy) ** 2) * 1.5); tally.set(key, w); if (w > bw) { bw = w; best = key; } }
    const i = (y0 + y) * tw + x0 + x; if (best < 0 || x0 + x >= tw || y0 + y >= th) continue;
    const r = best >> 16, g = (best >> 8) & 255, b = best & 255; O[i * 4] = r; O[i * 4 + 1] = g; O[i * 4 + 2] = b; inPond[i] = 1; if (b < r + 12 && b < 180) islet[i] = 1;
  }
  const rim = reach(inv(inPond), tw, th), pondY = level(inPond, null, 2.6, -0.32);
  const isl = islet.map((v, i) => (v && rim[i] > 26 ? 1 : 0)), up = reach(inv(isl), tw, th);
  for (let i = 0; i < M; i++) if (isl[i]) H[i] += 0.42 * smooth(0, 1, up[i] / T);
  // soft shade in hollows and at the foot of slopes
  const wide = blur(Float32Array.from(H), tw, th, 7);
  for (let i = 0; i < M; i++) if (kt[i] !== WATER && !inPond[i]) { const m = 1 - Math.max(-0.07, Math.min(0.24, (wide[i] - H[i]) * 0.34)) - (hash(i % tw >> 1, Math.floor(i / tw) >> 1) - 0.5) * 0.03, s = Math.round(m * 16) / 16; for (let q = 0; q < 3; q++) O[i * 4 + q] *= s; }
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = (y * tw + x) * 4, j = ((y - (y % PX)) * tw + x - (x % PX)) * 4; if (i !== j) { O[i] = O[j]; O[i + 1] = O[j + 1]; O[i + 2] = O[j + 2]; } } // visible pixels
  c2.putImageData(out, 0, 0);

  // ---- for the shader: shore distance, and where rock may show (steep, but no ramp and no stairs)
  const info = new Uint8Array(M * 4);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = y * tw + x, a = H[i + (x < tw - 2 ? 2 : 0)] - H[i - (x > 1 ? 2 : 0)], b = H[Math.min(th - 1, y + 2) * tw + x] - H[Math.max(0, y - 2) * tw + x], o = ((th - 1 - y) * tw + x) * 4;
    info[o] = Math.max(0, Math.min(255, 128 + ((sea[i] - land[i]) / T) * 32)); info[o + 1] = 255 * Math.min(1, Math.hypot(a, b) / 0.4 / 3) * (1 - smooth(0.05, 0.3, rampT[i])) * (hillT[i] > 0.005 ? 1 : 0); info[o + 2] = 255 * Math.min(1, hillT[i]); info[o + 3] = inPond[i] && !islet[i] ? 0 : 255;
  }
  const infoT = new THREE.DataTexture(info, tw, th); infoT.minFilter = infoT.magFilter = THREE.LinearFilter; infoT.needsUpdate = true;

  // ---- mesh: fine on land, wide tiles on the open sea (flat, so nothing gapes between them)
  const st = Math.round(G * T), nx = Math.floor((tw - 1) / st) + 1, ny = Math.floor((th - 1) / st) + 1, B = 12, id = new Int32Array(nx * ny).fill(-1), pos = [], uv = [], parts = new Map(); let idx;
  const v = (a, b) => { a = Math.min(nx - 1, a); b = Math.min(ny - 1, b); const k = b * nx + a; if (id[k] < 0) { id[k] = pos.length / 3; const x = a * st, y = b * st; pos.push(x / T, H[y * tw + x], y / T); uv.push((x + 0.5) / tw, 1 - (y + 0.5) / th); } return id[k]; };
  const quad = (a, b, s) => { const p = v(a, b), q = v(a + s, b), r = v(a, b + s), t = v(a + s, b + s); idx.push(p, r, q, q, r, t); };
  for (let b = 0; b < ny - 1; b += B) for (let a = 0; a < nx - 1; a += B) {
    const part = `${Math.floor(a / 96)},${Math.floor(b / 96)}`; if (!parts.has(part)) parts.set(part, []); idx = parts.get(part);
    let flat = true; for (let j = -1; j <= B + 1 && flat; j++) for (let i = -1; i <= B + 1; i++) if (H[Math.max(0, Math.min(th - 1, (b + j) * st)) * tw + Math.max(0, Math.min(tw - 1, (a + i) * st))] > 0) { flat = false; break; }
    if (flat) quad(a, b, B); else for (let j = 0; j < B && b + j < ny - 1; j++) for (let i = 0; i < B && a + i < nx - 1; i++) quad(a + i, b + j, 1);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex([...parts.values()].flat()); geo.computeVertexNormals();
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.anisotropy = 8;
  const mat = new THREE.MeshLambertMaterial({ map });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uT = time; s.uniforms.uDeep = { value: deepColor }; s.uniforms.uInfo = { value: infoT };
    s.vertexShader = 'varying vec3 vP; varying vec3 vNo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position; vNo = normal;');
    s.fragmentShader = `uniform float uT; uniform vec3 uDeep; uniform sampler2D uInfo; varying vec3 vP; varying vec3 vNo;
      float hs(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 17.); }
      float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }
      vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
      ` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 px = (floor(vP.xz * ${T / PX}.) + .5) / ${T / PX}.; vec2 sz = vec2(${(tw / T).toFixed(1)}, ${(th / T).toFixed(1)});
      vec4 inf = texture2D(uInfo, vec2(px.x / sz.x, 1. - px.y / sz.y));
      vec4 smo = texture2D(uInfo, vMapUv); float shore = (inf.r - .502) * 7.97;
      float wet = step(.04, shore);
      // swell: rows of water pixels slide by whole pixels
      vec2 rip = step(.75, shore) * floor(vec2(sin(uT * .9 + px.y * 1.3 + px.x * .25), sin(uT * .7 + px.x * .8 + px.y * .3)) * vec2(1.9, 1.3) + .5) / ${T / PX}.;
      diffuseColor *= texture2D(map, vec2((px.x + rip.x) / sz.x, 1. - (px.y + rip.y) / sz.y));
      // the sea laps at the beach: a foam edge that comes and goes, a second line behind it, wet sand after it
      float lap = sin(uT * .9 + ns(px * .35) * 6.) * .5 + .5, wob = (ns(px * 1.7 + uT * .15) - .5) * .32;
      float s1 = shore + wob * .6;
      float edge = mix(.05, -.32, lap), cliff = step(.06, smo.g);
      if ((cliff < .5 || shore > 0.) && smo.b < .02) {
        if (s1 > edge && shore <= .04) diffuseColor.rgb = mix(diffuseColor.rgb, lin(vec3(.62, .89, .9)), .85);
        else if (s1 > -.62 && shore <= .04) diffuseColor.rgb *= vec3(.84, .8, .76);
        float foam = step(abs(s1 - edge - .07), .1); foam = max(foam, step(abs(s1 - .75 - .22 * lap), .045 + .05 * (1. - lap)) * step(.4, ns(px * 1.1 + 7.)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .98, .97), foam * .86);
      }
      vec2 b = floor(vP.xz * vec2(1.6, 4.)); float gl = sin(b.x * 1.7 + b.y * 2.3 + uT * 1.4) * sin(b.x * .37 - b.y * 1.1 + uT * .6) * sin(b.y * .7 + b.x * .21);
      diffuseColor.rgb += step(.72, gl) * step(1.6, shore) * .12;
      // rock: layered stones on the steep parts, seen from the side they face
      float side = step(abs(vNo.z), abs(vNo.x)); float along = mix(vP.x, vP.z, side);
      float rough = (ns(vec2(along * 2.3, vP.y * 2.6)) - .5) * .2;
      if (smo.g + rough > .4 && smo.b > .015 && smo.b < .84 + (hs(vec2(floor(along * ${T / PX}.), 2.)) - .5) * .3) {
        vec2 q = floor(vec2(along, vP.y) * ${T / PX}.) / ${T / PX}.; float lift = ns(vec2(q.x * .45, 3.)) * .5, row = floor(q.y / .72 + lift), wd = 1.1 + hs(vec2(row, 5.)) * .9;
        float cell = q.x / wd + hs(vec2(row, 1.)) * 9., f = fract(cell), g = fract(q.y / .72 + lift), id = hs(vec2(floor(cell), row));
        vec3 rock = mix(vec3(.53, .49, .42), vec3(.69, .64, .55), floor(id * 4.) / 3.) * (.94 + .1 * step(.5, ns(q * 3.1))); rock *= 1. + step(.78, g) * .13 - step(g, .2) * .2 - step(f, .13) * .17; rock *= .97 + .06 * hs(q * 10.);
        diffuseColor.rgb = lin(rock * (.8 + .22 * floor(smo.b * 4.) / 4.));
      }
      vec2 e = min(px, sz - px); float rim = floor((1. - smoothstep(0., 9., min(e.x, e.y))) * 7. + hs(px * 3.) * .6) / 7.; rim = min(rim, 1.);`)
      .replace('#include <opaque_fragment>', 'vec3 lit = outgoingLight / max(diffuseColor.rgb, vec3(.001)); float lum = dot(lit, vec3(.333)); outgoingLight *= floor(lum * 9. + .5) / 9. / max(lum, .001); // light in steps too\noutgoingLight = mix(outgoingLight, uDeep, rim);\n#include <opaque_fragment>');
  };
  const mesh = new THREE.Group(); // in pieces, so that only what is in view gets drawn
  for (const list of parts.values()) {
    const g = new THREE.BufferGeometry(), bounds = new THREE.Box3(), p = new THREE.Vector3(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(list);
    for (const i of list) bounds.expandByPoint(p.fromArray(pos, i * 3)); g.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
    const q = new THREE.Mesh(g, mat); q.receiveShadow = q.castShadow = true; mesh.add(q);
  }
  const at = (x, z) => { // height at a point in units
    const fx = Math.max(0, Math.min(tw - 1.01, x * T)), fy = Math.max(0, Math.min(th - 1.01, z * T)), X = fx | 0, Y = fy | 0, a = fx - X, b = fy - Y, i = Y * tw + X;
    return (H[i] * (1 - a) + H[i + 1] * a) * (1 - b) + (H[i + tw] * (1 - a) + H[i + tw + 1] * a) * b;
  };
  return { mesh, at, pondY };
}
