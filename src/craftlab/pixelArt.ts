// A faithful converter for image crafts (/1b, the Craft Lab's Stil-Test): the
// image model's pixel-art picture → the game's glyph cells, keeping its shape,
// proportions and colours.
//   1. loadArt     the picture at full size, no smoothing, background cut; its
//                  art-pixel size detected and read back to its own small grid
//                  (one colour per art pixel), or, for a picture that is not
//                  pixel art, an area-averaged grid with a limited palette
//   2. renderPixelArt  the grid onto the game's cells, sized by the ladder; the
//                  cols follow the art's own aspect; each cell takes the most
//                  common exact colour of the art pixels it covers; no extra
//                  shading (the art has its own), a soft glyph from the
//                  material ramp
//   3. fidelity    aspect art → sprite, and how well the silhouettes match
// The older S2 renderer (s2.ts renderS2) shrank the 1024 px picture to 256 px
// with smoothing and quantised the blurred colours: shapes went soft and
// stripes turned into a camouflage pattern.
import { medianCut, type Img, type RGB } from '../glyph/bake';
import { cutBackground } from './imagegen';
import { CH_EM, MATERIAL_RAMP, cropToObject, imgFromCanvas, luma, materialOfColour, shift, type LadderSlot, type S2Sprite } from './s2';

const hexOf = (c: RGB) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const near = (d: Uint8ClampedArray, i: number, j: number, tol = 10) =>
  Math.abs(d[i] - d[j]) <= tol && Math.abs(d[i + 1] - d[j + 1]) <= tol && Math.abs(d[i + 2] - d[j + 2]) <= tol;

// the picture at (up to) its own size, pixels kept sharp
async function loadSharp(url: string, maxSide = 1024): Promise<Img> {
  const im = new Image();
  im.src = url;
  await im.decode();
  const k = Math.min(1, maxSide / Math.max(im.width, im.height));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(im.width * k));
  cv.height = Math.max(1, Math.round(im.height * k));
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = false;
  g.drawImage(im, 0, 0, cv.width, cv.height);
  return imgFromCanvas(cv);
}

// ---- the art-pixel size --------------------------------------------------------------
// Runs of (nearly) one colour along rows and columns: in upscaled pixel art
// their lengths are multiples of the art-pixel size b. The largest b that
// explains most runs wins; its phase is where most runs start.
interface Grid { b: number; ox: number; oy: number; score: number }
function detectGrid(img: Img): Grid | null {
  const { w, h, data: d } = img;
  const runs: { len: number; start: number; axis: 0 | 1 }[] = [];
  const scan = (axis: 0 | 1) => {
    const outer = axis === 0 ? h : w, inner = axis === 0 ? w : h;
    for (let o = 0; o < outer; o += 2) {
      let start = -1;
      for (let k = 0; k <= inner; k++) {
        const i = k < inner ? (axis === 0 ? (o * w + k) * 4 : (k * w + o) * 4) : -1;
        const opaque = i >= 0 && d[i + 3] > 127;
        if (start >= 0) {
          const s = axis === 0 ? (o * w + start) * 4 : (start * w + o) * 4;
          if (!opaque || !near(d, i, s)) {
            const len = k - start;
            if (len >= 3 && len <= inner / 2) runs.push({ len, start, axis });
            start = opaque ? k : -1;
          }
        } else if (opaque) start = k;
      }
    }
  };
  scan(0);
  scan(1);
  if (runs.length < 40) return null;
  const fit = (b: number) => runs.filter((r) => r.len >= b && Math.abs(r.len - Math.round(r.len / b) * b) <= Math.max(1, b * 0.12)).length / runs.length;
  let best = { b: 0, s: 0 };
  const scores: [number, number][] = [];
  for (let b = 3; b <= 48; b++) {
    const s = fit(b);
    scores.push([b, s]);
    if (s > best.s) best = { b, s };
  }
  if (best.s < 0.45) return null;
  // the largest size that still explains (almost) as many runs as the best
  const b = Math.max(...scores.filter(([, s]) => s >= best.s * 0.85).map(([x]) => x));
  // the phase: the commonest run start, per axis
  const phase = (axis: 0 | 1) => {
    const n = new Array(b).fill(0);
    for (const r of runs) if (r.axis === axis && r.len >= b) n[r.start % b]++;
    return n.indexOf(Math.max(...n));
  };
  return { b, ox: phase(0), oy: phase(1), score: fit(b) };
}

export interface Art {
  grid: Img; // one pixel per art pixel (alpha 0 = empty)
  pixelSize: number; // the detected art-pixel size in the picture, 0 = not pixel art
  aspect: number; // width / height of the object
}

// the art pixels: each block's centre colour, opaque when most of the block is
function readGrid(img: Img, g: Grid): Img {
  const { w, h, data: d } = img;
  const W = Math.ceil((w - g.ox) / g.b) + (g.ox > 0 ? 1 : 0), H = Math.ceil((h - g.oy) / g.b) + (g.oy > 0 ? 1 : 0);
  const out = new Uint8ClampedArray(W * H * 4);
  for (let gy = 0; gy < H; gy++)
    for (let gx = 0; gx < W; gx++) {
      const x0 = g.ox + (gx - (g.ox > 0 ? 1 : 0)) * g.b, y0 = g.oy + (gy - (g.oy > 0 ? 1 : 0)) * g.b;
      let n = 0, opaque = 0;
      const colours = new Map<string, { c: number; n: number }>();
      for (let y = Math.max(0, y0); y < Math.min(h, y0 + g.b); y += Math.max(1, g.b >> 2))
        for (let x = Math.max(0, x0); x < Math.min(w, x0 + g.b); x += Math.max(1, g.b >> 2)) {
          n++;
          const i = (y * w + x) * 4;
          if (d[i + 3] <= 127) continue;
          opaque++;
          const k = `${d[i] >> 3},${d[i + 1] >> 3},${d[i + 2] >> 3}`;
          const e = colours.get(k);
          if (e) e.n++;
          else colours.set(k, { c: i, n: 1 });
        }
      if (!n || opaque * 2 < n) continue;
      const top = [...colours.values()].sort((a, b) => b.n - a.n)[0];
      const o = (gy * W + gx) * 4;
      out[o] = d[top.c];
      out[o + 1] = d[top.c + 1];
      out[o + 2] = d[top.c + 2];
      out[o + 3] = 255;
    }
  return cropToObject({ w: W, h: H, data: out });
}

// not pixel art: an area-averaged grid about `cells` wide, palette limited
function averagedGrid(img: Img, cells = 96): Img {
  const k = Math.min(1, cells / img.w);
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(img.w * k));
  cv.height = Math.max(1, Math.round(img.h * k));
  const src = document.createElement('canvas');
  src.width = img.w;
  src.height = img.h;
  src.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.w, img.h), 0, 0);
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, cv.width, cv.height);
  const out = imgFromCanvas(cv);
  const sample: RGB[] = [];
  for (let i = 0; i < out.data.length; i += 4) if (out.data[i + 3] > 127) sample.push([out.data[i], out.data[i + 1], out.data[i + 2]]);
  const tone = medianCut(sample, 16);
  for (let i = 0; i < out.data.length; i += 4) {
    if (out.data[i + 3] <= 127) {
      out.data[i + 3] = 0;
      continue;
    }
    const t = tone([out.data[i], out.data[i + 1], out.data[i + 2]]);
    out.data[i] = t[0];
    out.data[i + 1] = t[1];
    out.data[i + 2] = t[2];
    out.data[i + 3] = 255;
  }
  return out;
}

export async function loadArt(url: string, tolerance = 48): Promise<Art> {
  const raw = await loadSharp(url);
  const obj = cropToObject(cutBackground(raw, tolerance).img);
  const g = detectGrid(obj);
  const pixel = !!g && obj.w / g.b >= 6 && obj.h / g.b >= 4;
  const grid = pixel ? readGrid(obj, g!) : averagedGrid(obj);
  return { grid, pixelSize: pixel ? g!.b : 0, aspect: grid.w / grid.h };
}

// ---- the render ------------------------------------------------------------------------
// ---- details: eyes, a mouth, a nose, buttons ------------------------------------------
// Small patches of one colour that differ clearly from what is around them.
// Each cell takes its commonest colour, so they would be outvoted by the
// surface around them; the render gives them priority instead.
interface Details { of: Int32Array; colour: string[]; centre: [number, number][]; size: number[] }
function findDetails(art: Img): Details {
  const { w, h, data: d } = art;
  const A = (i: number) => d[i * 4 + 3] > 127;
  const dist = (i: number, j: number) => Math.hypot(d[i * 4] - d[j * 4], d[i * 4 + 1] - d[j * 4 + 1], d[i * 4 + 2] - d[j * 4 + 2]);
  let opaque = 0;
  for (let i = 0; i < w * h; i++) if (A(i)) opaque++;
  // a candidate: clearly unlike most of its opaque neighbours
  const cand = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!A(i)) continue;
      let n = 0, far = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const j = yy * w + xx;
          if (!A(j)) continue;
          n++;
          if (dist(i, j) >= 60) far++;
        }
      if (n >= 3 && far * 2 >= n) cand[i] = 1;
    }
  // patches of near-equal candidate colours; only small ones are details
  const maxSize = Math.max(3, Math.round(opaque * 0.012));
  const of = new Int32Array(w * h).fill(-1);
  const colour: string[] = [], centre: [number, number][] = [], size: number[] = [];
  const seen = new Uint8Array(w * h);
  for (let s0 = 0; s0 < w * h; s0++) {
    if (!cand[s0] || seen[s0]) continue;
    const comp: number[] = [], st = [s0];
    seen[s0] = 1;
    while (st.length) {
      const i = st.pop()!;
      comp.push(i);
      const x = i % w, y = (i / w) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1, x > 0 && y > 0 ? i - w - 1 : -1, x < w - 1 && y > 0 ? i - w + 1 : -1, x > 0 && y < h - 1 ? i + w - 1 : -1, x < w - 1 && y < h - 1 ? i + w + 1 : -1])
        if (j >= 0 && cand[j] && !seen[j] && dist(j, s0) < 48) (seen[j] = 1), st.push(j);
    }
    if (comp.length > maxSize) continue;
    const id = colour.length;
    let sx = 0, sy = 0;
    for (const i of comp) (of[i] = id), (sx += i % w), (sy += (i / w) | 0);
    colour.push(hexOf([d[comp[0] * 4], d[comp[0] * 4 + 1], d[comp[0] * 4 + 2]]));
    centre.push([sx / comp.length, sy / comp.length]);
    size.push(comp.length);
  }
  return { of, colour, centre, size };
}

// ---- the render ------------------------------------------------------------------------
// density: cells per ladder cell along each axis (2 = cells half the size, the
// in-game size unchanged: item.scale = the sprite's scale). Capped so a big
// object stays light (every cell is drawn) and never finer than the art.
export interface PixelArtOptions { maxTones?: number; density?: number; maxCells?: number }
export function renderPixelArt(art: Img, slot: LadderSlot, opts: PixelArtOptions | number = {}): S2Sprite & { details: { found: number; kept: number } } {
  const o = typeof opts === 'number' ? { maxTones: opts } : opts;
  const maxTones = o.maxTones ?? 20;
  const heightPx = slot.h;
  const widthPx = Math.max(1, (heightPx * art.w) / art.h);
  const cols0 = widthPx / slot.scale, rows0 = (heightPx * CH_EM) / slot.scale;
  const density = Math.max(0.5, Math.min(o.density ?? 2, Math.sqrt((o.maxCells ?? 6000) / Math.max(1, cols0 * rows0)), art.w / cols0, art.h / rows0));
  const s = slot.scale / density;
  const cols = Math.max(1, Math.round(widthPx / s));
  const rows = Math.max(1, Math.round((heightPx * CH_EM) / s));
  // the palette: the art's own colours; merged only when there are too many
  const sample: RGB[] = [];
  for (let i = 0; i < art.data.length; i += 4) if (art.data[i + 3] > 127) sample.push([art.data[i], art.data[i + 1], art.data[i + 2]]);
  const distinct = new Set(sample.map((c) => c.join(','))).size;
  const tone = distinct > maxTones ? medianCut(sample, maxTones) : (c: RGB) => c;
  const det = findDetails(art);
  // each detail keeps at least the cell under its centre
  const forced = new Map<string, number>();
  det.centre.forEach(([x, y], id) => forced.set(`${Math.min(rows - 1, Math.floor(((y + 0.5) * rows) / art.h))},${Math.min(cols - 1, Math.floor(((x + 0.5) * cols) / art.w))}`, id));
  const key: (string | null)[][] = [];
  const isDetail: boolean[][] = [];
  for (let r = 0; r < rows; r++) {
    key.push([]);
    isDetail.push([]);
    const ay0 = Math.floor((r * art.h) / rows), ay1 = Math.max(ay0 + 1, Math.floor(((r + 1) * art.h) / rows));
    for (let c = 0; c < cols; c++) {
      const ax0 = Math.floor((c * art.w) / cols), ax1 = Math.max(ax0 + 1, Math.floor(((c + 1) * art.w) / cols));
      const count = new Map<string, number>();
      const dcount = new Map<number, number>();
      let opaque = 0, n = 0;
      // every art pixel the cell covers (the centre ones count double)
      for (let ay = ay0; ay < Math.min(art.h, ay1); ay++)
        for (let ax = ax0; ax < Math.min(art.w, ax1); ax++) {
          const i = (ay * art.w + ax) * 4;
          const wgt = ax > ax0 && ax < ax1 - 1 && ay > ay0 && ay < ay1 - 1 ? 2 : 1;
          n += wgt;
          if (art.data[i + 3] <= 127) continue;
          opaque += wgt;
          const dn = det.of[ay * art.w + ax];
          if (dn >= 0) dcount.set(dn, (dcount.get(dn) ?? 0) + wgt);
          const hx = hexOf(tone([art.data[i], art.data[i + 1], art.data[i + 2]]));
          count.set(hx, (count.get(hx) ?? 0) + wgt);
        }
      if (opaque * 2 < n) {
        key[r].push(null);
        isDetail[r].push(false);
        continue;
      }
      // a detail wins its centre cell, and any cell it covers a fair share of
      const f = forced.get(`${r},${c}`);
      const top = [...dcount.entries()].sort((a, b) => b[1] - a[1])[0];
      const dn = f !== undefined ? f : top && top[1] >= opaque * 0.3 ? top[0] : -1;
      key[r].push(dn >= 0 ? det.colour[dn] : [...count.entries()].sort((a, b) => b[1] - a[1])[0][0]);
      isDetail[r].push(dn >= 0);
    }
  }
  const lines: string[] = [], fg: (string | null)[][] = [], bg: (string | null)[][] = [];
  let cells = 0;
  const tones = new Set<string>();
  for (let r = 0; r < rows; r++) {
    let line = '';
    fg.push([]);
    bg.push([]);
    for (let c = 0; c < cols; c++) {
      const k = key[r][c];
      if (!k) {
        line += ' ';
        fg[r].push(null);
        bg[r].push(null);
        continue;
      }
      cells++;
      tones.add(k);
      const L = luma(k) / 255;
      bg[r].push(k);
      if (isDetail[r][c]) {
        // a detail: its own colour, a quiet glyph of a mid tone of it
        line += '·';
        fg[r].push(L > 0.5 ? shift(k, -0.12) : shift(k, 0.14));
        continue;
      }
      // a soft glyph: the material's ramp, lighter cells take the lighter mark
      const ramp = MATERIAL_RAMP[materialOfColour(k)] ?? '·';
      line += ramp[Math.min(ramp.length - 1, Math.floor((1 - L) * ramp.length))];
      fg[r].push(L > 0.6 ? shift(k, -0.16) : shift(k, 0.2));
    }
    lines.push(line);
  }
  // the check: is each detail's colour still in a cell near it?
  let kept = 0;
  det.centre.forEach(([x, y], id) => {
    const r = Math.min(rows - 1, Math.floor(((y + 0.5) * rows) / art.h)), c = Math.min(cols - 1, Math.floor(((x + 0.5) * cols) / art.w));
    let ok = false;
    for (let dr = -1; dr <= 1 && !ok; dr++) for (let dc = -1; dc <= 1 && !ok; dc++) if (key[r + dr]?.[c + dc] === det.colour[id]) ok = true;
    if (ok) kept++;
  });
  return { lines, fg, bg, scale: s, heightPx, widthPx, slot: slot.name, tones: tones.size, cells, details: { found: det.colour.length, kept } };
}

// how faithful the sprite is to the art: aspect, and the silhouettes' overlap
export function fidelity(art: Img, sp: S2Sprite): { aspectArt: number; aspectSprite: number; shape: number } {
  const rows = sp.lines.length, cols = Math.max(...sp.lines.map((l) => l.length));
  let inter = 0, union = 0;
  for (let y = 0; y < art.h; y++)
    for (let x = 0; x < art.w; x++) {
      const a = art.data[(y * art.w + x) * 4 + 3] > 127;
      const r = Math.min(rows - 1, Math.floor(((y + 0.5) * rows) / art.h)), c = Math.min(cols - 1, Math.floor(((x + 0.5) * cols) / art.w));
      const b = !!sp.bg[r]?.[c];
      if (a && b) inter++;
      if (a || b) union++;
    }
  return { aspectArt: art.w / art.h, aspectSprite: (cols * CH_EM) / rows, shape: union ? inter / union : 1 };
}
