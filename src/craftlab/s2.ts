// Craft Lab: the shared renderer "R-S2" (docs/crafting-generator-architecture-proposals.md §3).
// Any raster (procedural drawing, SVG, image model) -> a glyph sprite in the
// chosen style S2 "richer" of the /glyph-asset skill:
//   - sized by the size ladder (.claude/skills/glyph-asset/registers.md):
//     height in game pixels + the ladder neighbour's density (scale);
//   - the colours eased into the game's soft palette (fitToGame), a few tones;
//   - no black outline: edges in a darker tone of the same material (bottom /
//     right and where two materials meet), a lit rim top / left;
//   - glyphs from the material vocabulary (wood · — =, cloth · + × …),
//     chosen by light (top left) and edge, as build.py does.
// A port of the steps used for the style preview in this investigation
// (.claude/skills/glyph-asset/build.py `fill: detail` + the S2 pass).
import { medianCut, type Img, type RGB } from '../glyph/bake';
import { fitToGame } from '../craft/colours';

export const CH_EM = 0.6; // a game pixel is 1 character wide and 0.6 lines tall

// ---- the size ladder ------------------------------------------------------------
export interface LadderSlot { name: string; h: number; scale: number }
export const LADDER: LadderSlot[] = [
  { name: 'Blume', h: 2.5, scale: 0.5 },
  { name: 'Blume–Zaun', h: 3.5, scale: 0.42 },
  { name: 'Zaun', h: 4.5, scale: 1 / 3 },
  { name: 'Zaun–Spieler', h: 5.75, scale: 0.24 },
  { name: 'Spieler', h: 7, scale: 0.15 },
  { name: 'Spieler–Palme', h: 12, scale: 0.2 },
  { name: 'Palme', h: 18, scale: 0.25 },
  { name: 'Palme–Haus', h: 24, scale: 0.3 },
  { name: 'Haus', h: 31, scale: 0.36 },
];
export function ladderSlot(name: string, step: number): LadderSlot {
  const i = Math.max(0, LADDER.findIndex((s) => s.name.toLowerCase() === name.toLowerCase().replace('-', '–')));
  return LADDER[Math.max(0, Math.min(LADDER.length - 1, i + step))];
}

// ---- colour helpers (as build.py: shading keeps the hue, never black) ---------------
export const rgbOf = (h: string): RGB => {
  const n = parseInt(h.replace('#', '').padEnd(6, '0').slice(0, 6), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
export const hexOf = (c: RGB) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function shift(hex: string, amt: number): string {
  const c = rgbOf(hex);
  if (amt > 0) {
    const t = [255, 246, 228];
    return hexOf(c.map((v, i) => v + (t[i] - v) * amt) as RGB);
  }
  const t = [c[0] * 0.55, c[1] * 0.45, c[2] * 0.4];
  return hexOf(c.map((v, i) => v + (t[i] - v) * -amt) as RGB);
}
export const luma = (h: string) => {
  const [r, g, b] = rgbOf(h);
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
function hsl([r, g, b]: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

// ---- the material vocabulary (SKILL.md "Material-Vokabular"), S2: full ramp -----------
export const MATERIAL_RAMP: Record<string, string> = {
  wood: '·—=',
  stone: '·:∘',
  metal: '·:∘',
  leaf: '·/+',
  water: '·~∘',
  cloth: '·+×',
  fur: '·∘+',
  painted: '·',
  glass: '·∘',
  skin: '·',
  dark: '·',
};
// a material guessed from a colour, for rasters without labels (B, C)
export function materialOfColour(hex: string): string {
  const [h, s, l] = hsl(rgbOf(hex));
  if (l > 0.84) return 'painted';
  if (s < 0.16) return 'cloth';
  if (h >= 15 && h <= 45 && l < 0.6) return 'wood';
  if (h > 40 && h <= 65) return 'painted';
  if (h > 65 && h <= 160) return 'leaf';
  if (h > 160 && h <= 260) return 'cloth';
  return 'wood';
}

const hash01 = (x: number, y: number, seed = 0) => {
  let n = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

// ---- raster helpers -------------------------------------------------------------------
// the bounding box of opaque pixels (alpha > 127)
export function cropToObject(img: Img): Img {
  let x0 = img.w, y0 = img.h, x1 = -1, y1 = -1;
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++)
      if (img.data[(y * img.w + x) * 4 + 3] > 127) {
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
  if (x1 < 0) throw new Error('the picture is empty');
  const w = x1 - x0 + 1, h = y1 - y0 + 1, data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) data.set(img.data.subarray(((y + y0) * img.w + x0) * 4, ((y + y0) * img.w + x0 + w) * 4), y * w * 4);
  return { w, h, data };
}
// The background made transparent. Image models cannot write transparency:
// asked for "no background" they paint the grey / white checkerboard they know
// from screenshots of transparent pictures. So:
//   - the background colours are read from the whole border (up to 4 common
//     ones: a checkerboard has two), and the border-connected pixels close to
//     any of them go (white sails inside the object stay);
//   - the key colour magenta #ff00ff (the templates ask for it) goes
//     everywhere, also in enclosed gaps, and so does its pink fringe at the
//     object's edge.
const dist3 = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const isKey = (c: RGB, tol: number) => dist3(c, [255, 0, 255]) <= tol * 2.2;
// magenta-tinted: red and blue well above green (the key colour blended into an edge)
const isFringe = (c: RGB) => c[0] - c[1] > 70 && c[2] - c[1] > 70 && Math.abs(c[0] - c[2]) < 90;
export function borderColours(img: Img): RGB[] {
  const { w, h, data } = img;
  const counts = new Map<string, { c: RGB; n: number }>();
  let total = 0;
  const add = (i: number) => {
    if (data[i * 4 + 3] <= 127) return;
    total++;
    const c: RGB = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
    const k = c.map((v) => v >> 4).join(','); // 16 levels per channel
    const e = counts.get(k);
    if (e) e.n++;
    else counts.set(k, { c, n: 1 });
  };
  for (let x = 0; x < w; x++) add(x), add((h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) add(y * w), add(y * w + w - 1);
  return [...counts.values()]
    .filter((e) => e.n >= total * 0.05)
    .sort((a, b) => b.n - a.n)
    .slice(0, 4)
    .map((e) => e.c);
}
export function removeBackground(img: Img, tolerance = 40): Img {
  const { w, h } = img;
  const data = new Uint8ClampedArray(img.data);
  const px = (i: number): RGB => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  const refs = borderColours(img);
  const gone = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (data[i * 4 + 3] <= 127 || isKey(px(i), tolerance)) gone[i] = 1;
  // flood from the border over the background colours
  const near = (i: number) => refs.some((r) => dist3(px(i), r) <= tolerance);
  const stack: number[] = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  const seen = new Uint8Array(w * h);
  while (stack.length) {
    const i = stack.pop()!;
    if (seen[i]) continue;
    seen[i] = 1;
    if (!gone[i] && !near(i)) continue;
    gone[i] = 1;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) stack.push(i - 1);
    if (x < w - 1) stack.push(i + 1);
    if (y > 0) stack.push(i - w);
    if (y < h - 1) stack.push(i + w);
  }
  // enclosed bits of a checkerboard (gaps in rigging, a handle's hole): a patch
  // not touching the border that holds BOTH board colours is background too;
  // a patch of one plain colour stays (it may be a white sail)
  if (refs.length >= 2) {
    const which = (i: number) => {
      let best = -1, bd = Infinity;
      refs.forEach((r, k) => {
        const d = dist3(px(i), r);
        if (d <= tolerance && d < bd) (bd = d), (best = k);
      });
      return best;
    };
    const done = new Uint8Array(w * h);
    for (let s = 0; s < w * h; s++) {
      if (gone[s] || done[s] || which(s) < 0) continue;
      const patch: number[] = [], kinds = new Set<number>(), st = [s];
      done[s] = 1;
      while (st.length) {
        const i = st.pop()!;
        patch.push(i);
        kinds.add(which(i));
        const x = i % w, y = (i / w) | 0;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
          if (j >= 0 && !done[j] && !gone[j] && which(j) >= 0) (done[j] = 1), st.push(j);
      }
      if (kinds.size >= 2) for (const i of patch) gone[i] = 1;
    }
  }
  // the key colour's fringe: magenta-tinted pixels touching the background
  for (let pass = 0; pass < 2; pass++) {
    const drop: number[] = [];
    for (let i = 0; i < w * h; i++) {
      if (gone[i] || !isFringe(px(i))) continue;
      const x = i % w, y = (i / w) | 0;
      if ((x > 0 && gone[i - 1]) || (x < w - 1 && gone[i + 1]) || (y > 0 && gone[i - w]) || (y < h - 1 && gone[i + w])) drop.push(i);
    }
    for (const i of drop) gone[i] = 1;
  }
  for (let i = 0; i < w * h; i++) if (gone[i]) data[i * 4 + 3] = 0;
  return { w, h, data };
}

// ---- the render ------------------------------------------------------------------------
export interface S2Sprite {
  lines: string[];
  fg: (string | null)[][];
  bg: (string | null)[][];
  scale: number;
  heightPx: number; // game pixels
  widthPx: number;
  slot: string;
  tones: number;
  cells: number; // drawn cells
}
export interface S2Options {
  slot: LadderSlot;
  tones?: number; // palette size (default 12)
  // per raster pixel: a material name (procedural drawings know their parts)
  materialAt?: (x: number, y: number) => string | null;
}

export function renderS2(src: Img, o: S2Options): S2Sprite {
  const img = cropToObject(src);
  const s = o.slot.scale;
  const heightPx = o.slot.h;
  const widthPx = Math.max(1, (heightPx * img.w) / img.h);
  const cols = Math.max(1, Math.round(widthPx / s));
  const rows = Math.max(1, Math.round((heightPx * CH_EM) / s));
  // the palette: a few tones, eased into the game's soft colours
  const sample: RGB[] = [];
  for (let i = 0; i < img.w * img.h; i += 3) if (img.data[i * 4 + 3] > 127) sample.push([img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2]]);
  const tone = medianCut(sample, o.tones ?? 12);
  const toneHex = new Map<string, string>();
  const hexAt = (c: RGB) => {
    const t = tone(c), k = t.join(',');
    let h = toneHex.get(k);
    if (!h) toneHex.set(k, (h = hexOf(fitToGame(t))));
    return h;
  };
  // one colour per cell: the commonest tone among its opaque pixels
  const key: (string | null)[][] = [], mat: (string | null)[][] = [];
  for (let r = 0; r < rows; r++) {
    key.push([]);
    mat.push([]);
    for (let c = 0; c < cols; c++) {
      const px0 = Math.floor((c * img.w) / cols), px1 = Math.max(px0 + 1, Math.floor(((c + 1) * img.w) / cols));
      const py0 = Math.floor((r * img.h) / rows), py1 = Math.max(py0 + 1, Math.floor(((r + 1) * img.h) / rows));
      const count = new Map<string, number>();
      let opaque = 0, total = 0;
      for (let y = py0; y < py1; y++)
        for (let x = px0; x < px1; x++) {
          total++;
          const i = (y * img.w + x) * 4;
          if (img.data[i + 3] <= 127) continue;
          opaque++;
          const h = hexAt([img.data[i], img.data[i + 1], img.data[i + 2]]);
          count.set(h, (count.get(h) ?? 0) + 1);
        }
      if (opaque < total * 0.38) {
        key[r].push(null);
        mat[r].push(null);
        continue;
      }
      const h = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
      key[r].push(h);
      const cx = Math.min(img.w - 1, Math.floor(((c + 0.5) * img.w) / cols)), cy = Math.min(img.h - 1, Math.floor(((r + 0.5) * img.h) / rows));
      mat[r].push(o.materialAt?.(cx + 0, cy + 0) ?? materialOfColour(h));
    }
  }
  const at = (r: number, c: number) => (r >= 0 && r < rows && c >= 0 && c < cols ? key[r][c] : null);
  const lines: string[] = [], fg: (string | null)[][] = [], bg: (string | null)[][] = [];
  let cells = 0;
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
      // S2: material edges (darker tone of the same material) bottom / right and
      // where materials meet; a lit rim top / left against the outside
      const shadeEdge = at(r, c + 1) !== k || at(r + 1, c) !== k;
      const litEdge = !at(r, c - 1) || !at(r - 1, c);
      const base = shadeEdge ? shift(k, -0.3) : litEdge ? shift(k, 0.2) : k;
      // depth: a soft gradient from the lit top left to the shaded bottom right
      const fx = (c + 0.5) / cols, fy = (r + 0.5) / rows;
      const light = 1 - (0.6 * fy + 0.4 * fx);
      const cell = light < 0.35 && !shadeEdge ? shift(base, -0.1) : light > 0.8 && !litEdge ? shift(base, 0.06) : base;
      const edge = [at(r, c + 1), at(r, c - 1), at(r + 1, c), at(r - 1, c)].filter((x) => x !== k).length;
      const ramp = MATERIAL_RAMP[mat[r][c] ?? 'painted'] ?? '·';
      const v = 0.55 + 0.35 * (1 - light) - 0.25 * (Math.min(edge, 2) / 2) + 0.25 * (hash01(c, r, 7) - 0.5);
      const ch = ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v * ramp.length)))];
      line += ch;
      bg[r].push(cell);
      fg[r].push(luma(cell) > 150 ? shift(cell, -0.28) : shift(cell, 0.35));
    }
    lines.push(line);
  }
  return { lines, fg, bg, scale: s, heightPx, widthPx, slot: o.slot.name, tones: toneHex.size, cells };
}

// ---- simple checks that need no model (validation, §3) ----------------------------
export interface Checks {
  coverage: number; // share of the bounding box that is drawn
  parts: number; // separate pieces (4-connected cells)
  tones: number;
}
export function checkSprite(sp: S2Sprite): Checks {
  const rows = sp.bg.length, cols = sp.bg[0]?.length ?? 0;
  const seen = new Uint8Array(rows * cols);
  let parts = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (!sp.bg[r][c] || seen[r * cols + c]) continue;
      parts++;
      const stack = [[r, c]];
      seen[r * cols + c] = 1;
      while (stack.length) {
        const [y, x] = stack.pop()!;
        for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const yy = y + dy, xx = x + dx;
          if (yy < 0 || yy >= rows || xx < 0 || xx >= cols || seen[yy * cols + xx] || !sp.bg[yy][xx]) continue;
          seen[yy * cols + xx] = 1;
          stack.push([yy, xx]);
        }
      }
    }
  return { coverage: sp.cells / Math.max(1, rows * cols), parts, tones: sp.tones };
}

// ---- image helpers -------------------------------------------------------------------
export function imgFromCanvas(cv: HTMLCanvasElement): Img {
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  return { w: cv.width, h: cv.height, data: g.getImageData(0, 0, cv.width, cv.height).data };
}
export async function imgFromUrl(url: string, maxSide = 256): Promise<Img> {
  const im = new Image();
  im.src = url;
  await im.decode();
  const k = Math.min(1, maxSide / Math.max(im.width, im.height));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(im.width * k));
  cv.height = Math.max(1, Math.round(im.height * k));
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = k < 1;
  g.drawImage(im, 0, 0, cv.width, cv.height);
  return imgFromCanvas(cv);
}
