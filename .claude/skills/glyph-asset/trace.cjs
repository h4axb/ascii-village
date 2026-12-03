// Trace a (pixel-art) reference image into a key map + palette for build.py.
//
// usage: node .claude/skills/glyph-asset/trace.cjs <image> <out.json> [--colors 14] [--px N]
//
// 1. reads the pixels (any format the browser decodes: png, webp, jpg)
// 2. finds the art's pixel grid (size + offset; --px forces the size)
// 3. samples each grid cell (median), drops the background (the border colour)
// 4. clusters the rest into --colors tones (k-means), one key each
// 5. OUTLINES: tones darker than luma 60 are outline. Outline on the outer
//    edge is removed; inner outline becomes the darker shade of the material
//    next to it — no black or very dark lines (the skill's rule).
// Output: { palette: {key: hex}, detail: [rows], px, note } — `detail` is one
// char per reference pixel ('.' empty). Print it and fix by hand where the
// clustering merged two materials (e.g. fruit shade vs. trunk).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [img, out] = process.argv.slice(2);
const opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? +process.argv[i + 1] : d; };
const K = opt('colors', 14);
const FORCE_PX = opt('px', 0);
const KEYS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const mime = { '.png': 'png', '.webp': 'webp', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.gif': 'gif' }[path.extname(img).toLowerCase()] || 'png';
  const src = `data:image/${mime};base64,` + fs.readFileSync(img).toString('base64');
  const { w, h, d } = await p.evaluate(async (s) => {
    const im = new Image(); im.src = s; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    return { w: im.width, h: im.height, d: Array.from(g.getImageData(0, 0, im.width, im.height).data) };
  }, src);
  await b.close();

  const px = (x, y) => { const i = (Math.min(h - 1, y) * w + Math.min(w - 1, x)) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const diff = (a, c) => Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) + Math.abs(a[2] - c[2]);

  // ---- grid size: from the run lengths of flat colour along rows -----------
  // (pixel art upscaled by S has runs of S, 2S, 3S ...; pick the largest S
  // that explains them nearly as well as the best one)
  const runs = [];
  for (let y = 0; y < h; y += 3) {
    let start = 0, prev = px(0, y);
    for (let x = 1; x < w; x++) {
      const c = px(x, y);
      if (diff(c, prev) > 40) { if (x - start >= 5) runs.push(x - start); start = x; }
      prev = c;
    }
  }
  let S = FORCE_PX;
  if (!S) {
    const fit = (s) => runs.reduce((acc, r) => { const n = Math.round(r / s); return n < 1 ? acc - 1 : acc + 1 - 2 * Math.abs(r / s - n); }, 0);
    const cands = [];
    for (let s = 5; s <= 40; s += 0.1) cands.push([s, fit(s)]);
    const top = Math.max(...cands.map((c) => c[1]));
    S = Math.max(...cands.filter((c) => c[1] >= top * 0.97).map((c) => c[0]));
  }
  // offset: where cells are most uniform at that size
  let best = null;
  for (let ox = 0; ox < S; ox += S / 8) for (let oy = 0; oy < S; oy += S / 8) {
    let err = 0;
    for (let gy = 2; gy < (h - oy) / S - 2; gy += 2) for (let gx = 2; gx < (w - ox) / S - 2; gx += 2) {
      err += diff(px(Math.floor(ox + gx * S + S * 0.15), Math.floor(oy + gy * S + S * 0.15)), px(Math.floor(ox + gx * S + S * 0.85), Math.floor(oy + gy * S + S * 0.85)));
    }
    if (!best || err < best.err) best = { err, S, ox, oy };
  }
  const { ox, oy } = best;
  const GW = Math.floor((w - ox) / S), GH = Math.floor((h - oy) / S);
  const cell = (gx, gy) => {
    const vs = [];
    for (const fx of [0.3, 0.5, 0.7]) for (const fy of [0.3, 0.5, 0.7]) vs.push(px(Math.floor(ox + (gx + fx) * S), Math.floor(oy + (gy + fy) * S)));
    return [0, 1, 2].map((i) => vs.map((v) => v[i]).sort((a, c) => a - c)[4]);
  };
  const cells = Array.from({ length: GH }, (_, gy) => Array.from({ length: GW }, (_, gx) => cell(gx, gy)));

  // ---- background: the commonest border colour -----------------------------
  const border = [...cells[0], ...cells[GH - 1], ...cells.map((r) => r[0]), ...cells.map((r) => r[GW - 1])];
  const bg = border.reduce((acc, c) => (border.filter((o) => diff(o, c) < 30).length > border.filter((o) => diff(o, acc) < 30).length ? c : acc), border[0]);
  const isBg = (c) => diff(c, bg) < 45;

  // ---- k-means on the rest -----------------------------------------------------
  const pts = cells.flat().filter((c) => !isBg(c));
  let cent = Array.from({ length: K }, (_, i) => pts[Math.floor(((i + 0.5) / K) * pts.length)]);
  // spread the seeds by luma so dark/light tones each get a cluster
  const luma = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const sorted = [...pts].sort((a, c) => luma(a) - luma(c));
  cent = Array.from({ length: K }, (_, i) => sorted[Math.floor(((i + 0.5) / K) * sorted.length)]);
  const near = (c) => { let bi = 0, bd = 1e9; cent.forEach((m, i) => { const dd = (c[0] - m[0]) ** 2 + (c[1] - m[1]) ** 2 + (c[2] - m[2]) ** 2; if (dd < bd) { bd = dd; bi = i; } }); return bi; };
  for (let it = 0; it < 30; it++) {
    const acc = cent.map(() => [0, 0, 0, 0]);
    for (const c of pts) { const i = near(c); acc[i][0] += c[0]; acc[i][1] += c[1]; acc[i][2] += c[2]; acc[i][3]++; }
    cent = cent.map((m, i) => (acc[i][3] ? [acc[i][0] / acc[i][3], acc[i][1] / acc[i][3], acc[i][2] / acc[i][3]] : m));
  }
  const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const outline = cent.map((m) => luma(m) < 40);
  let grid = cells.map((r) => r.map((c) => (isBg(c) ? '.' : outline[near(c)] ? '#' : KEYS[near(c)])));
  const palette = {};
  cent.forEach((m, i) => { if (!outline[i]) palette[KEYS[i]] = hex(m); });

  // ---- outlines: outer removed, inner -> shade of the neighbouring material ----
  const at = (x, y) => (grid[y] && grid[y][x] !== undefined ? grid[y][x] : '.');
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let pass = 0; pass < 2; pass++) {
    grid = grid.map((r, y) => r.map((k, x) => (k === '#' && N4.some(([dx, dy]) => at(x + dx, y + dy) === '.') ? '.' : k)));
  }
  const shadeKey = {};
  let next = cent.length;
  const shadeOf = (k) => {
    if (!shadeKey[k]) {
      const c = palette[k].match(/\w\w/g).map((v) => parseInt(v, 16));
      const key = KEYS[next++];
      palette[key] = hex(c.map((v) => v * 0.72)); // a darker tone of the same hue, never black
      shadeKey[k] = key;
    }
    return shadeKey[k];
  };
  for (let pass = 0; pass < 4; pass++) {
    grid = grid.map((r, y) => r.map((k, x) => {
      if (k !== '#') return k;
      const cnt = {};
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = at(x + dx, y + dy); if (n !== '#' && n !== '.' && !Object.values(shadeKey).includes(n)) cnt[n] = (cnt[n] || 0) + 1; }
      const keys = Object.keys(cnt);
      return keys.length ? shadeOf(keys.sort((a, c) => cnt[c] - cnt[a])[0]) : k;
    }));
  }
  grid = grid.map((r) => r.map((k) => (k === '#' ? '.' : k)));
  // stray specks (antialiasing, shadow fringes): drop cells with no filled neighbour
  for (let pass = 0; pass < 2; pass++) {
    grid = grid.map((r, y) => r.map((k, x) => (k !== '.' && N4.every(([dx, dy]) => at(x + dx, y + dy) === '.') ? '.' : k)));
  }

  // ---- no very dark tones: lift everything below HSL L 0.32 (order kept) ----
  const lift = (h) => {
    let [r, g, b] = h.match(/\w\w/g).map((v) => parseInt(v, 16) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    let L = (mx + mn) / 2, Sat = 0, Hue = 0;
    if (mx !== mn) {
      const dd = mx - mn;
      Sat = L > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn);
      Hue = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4;
      Hue /= 6;
    }
    if (L >= 0.32) return h;
    L = 0.32 - (0.32 - L) * 0.6; // near-black -> a deep tone of its own hue
    const q = L < 0.5 ? L * (1 + Sat) : L + Sat - L * Sat, pp = 2 * L - q;
    const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? pp + (q - pp) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? pp + (q - pp) * (2 / 3 - t) * 6 : pp; };
    return hex([f(Hue + 1 / 3), f(Hue), f(Hue - 1 / 3)].map((v) => v * 255));
  };
  for (const k of Object.keys(palette)) palette[k] = lift(palette[k]);

  // ---- crop --------------------------------------------------------------------
  let rows = grid.map((r) => r.join(''));
  const ys = rows.map((r, i) => (/[^.]/.test(r) ? i : -1)).filter((i) => i >= 0);
  rows = rows.slice(ys[0], ys[ys.length - 1] + 1);
  const xs = rows.flatMap((r) => [...r].map((c, i) => (c !== '.' ? i : -1)).filter((i) => i >= 0));
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  rows = rows.map((r) => r.slice(x0, x1 + 1));
  const used = new Set(rows.join(''));
  for (const k of Object.keys(palette)) if (!used.has(k)) delete palette[k];

  fs.writeFileSync(out, JSON.stringify({ px: S, size: [rows[0].length, rows.length], palette, detail: rows, note: 'traced by .claude/skills/glyph-asset/trace.cjs; outlines removed' }, null, 1));
  console.log(`grid ${S}px -> ${rows[0].length}x${rows.length}, ${Object.keys(palette).length} tones`);
  console.log(rows.join('\n'));
})();
