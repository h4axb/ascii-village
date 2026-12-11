// Craft Lab, logic A: semantic part graph -> procedural composition (proposals §3 A).
// The LLM only named the parts (intent.ts); this file decides all geometry:
// sizes from the qualitative size words, places from the attach words, drawing
// order (what hides behind what), chibi head boost for creatures, a visibility
// check (every named part must show) and a contrast check between touching
// parts. The drawing is a raster that the shared S2 renderer turns into glyphs.
import type { Img } from '../glyph/bake';
import type { Intent, IntentPart } from './intent';
import { imgFromCanvas, rgbOf, shift, luma } from './s2';

interface Box { cx: number; cy: number; w: number; h: number; flip?: boolean }
interface Placed { part: IntentPart; box: Box; order: number; extra: boolean }

// default width / height of each archetype
const ASPECT: Record<string, number> = {
  'body-round': 1.3, 'body-box': 1.4, 'body-tall': 0.55, hull: 2.6, cylinder: 0.85, dome: 2, cone: 1.1,
  'head-round': 1.1, 'ear-pointed': 0.8, 'ear-floppy': 0.6, eye: 0.9, nose: 1.2, leg: 0.42, arm: 0.35, tail: 1.2,
  wing: 1.6, wheel: 1, pole: 0.07, sail: 0.85, flag: 1.5, 'handle-loop': 0.9, spout: 1.6, leaf: 1.8, petals: 1,
  flame: 0.7, star: 1, heart: 1.1, window: 1, band: 8, blob: 1.2,
};
const SIZE: Record<string, number> = { tiny: 0.16, small: 0.3, medium: 0.48, large: 0.72, huge: 1 };
// drawn over their parent (everything else attached around a part tucks behind it)
const OVER = new Set(['dome', 'cone', 'flag', 'band', 'window', 'eye', 'nose', 'star', 'heart', 'head-round', 'sail', 'petals', 'flame']);

function boxesFor(p: IntentPart, parent: Box, kind: string): Box[] {
  const a = ASPECT[p.archetype] ?? 1;
  let major = SIZE[p.size] * Math.max(parent.w, parent.h);
  if (p.archetype === 'eye') major = 0.13 * Math.max(parent.w, parent.h);
  if (p.archetype === 'nose') major = 0.12 * Math.max(parent.w, parent.h);
  if (p.archetype === 'band') major = parent.w * 0.98;
  if (p.archetype === 'head-round' && kind === 'pets') major *= 1.25; // chibi: a big head
  const w = a >= 1 ? major : major * a;
  const h = a >= 1 ? major / a : major;
  const ov = p.attach === 'left' || p.attach === 'right' || p.attach === 'sides' ? 0.36 : 0.28;
  const L = parent.cx - parent.w / 2, R = parent.cx + parent.w / 2, T = parent.cy - parent.h / 2, B = parent.cy + parent.h / 2;
  const n = p.count;
  const spread = (span: number) => Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i / (n - 1) - 0.5) * span));
  switch (p.attach) {
    case 'top':
      return spread(parent.w * 0.55).map((dx) => ({ cx: parent.cx + dx, cy: T - h / 2 + ov * h, w, h }));
    case 'bottom':
      return spread(parent.w * 0.62).map((dx) => ({ cx: parent.cx + dx, cy: B + h / 2 - ov * h, w, h }));
    case 'left':
      return spread(parent.h * 0.5).map((dy) => ({ cx: L - w / 2 + ov * w, cy: parent.cy + dy, w, h, flip: false }));
    case 'right':
      return spread(parent.h * 0.5).map((dy) => ({ cx: R + w / 2 - ov * w, cy: parent.cy + dy, w, h, flip: true }));
    case 'sides':
      return [
        { cx: L - w / 2 + ov * w, cy: parent.cy, w, h, flip: false },
        { cx: R + w / 2 - ov * w, cy: parent.cy, w, h, flip: true },
      ];
    case 'top-left':
      return [{ cx: L + w * 0.35, cy: T - h / 2 + ov * h * 1.4, w, h }];
    case 'top-right':
      return [{ cx: R - w * 0.35, cy: T - h / 2 + ov * h * 1.4, w, h, flip: true }];
    case 'face': {
      const dy = parent.cy - parent.h * 0.04;
      if (p.archetype === 'eye' || n >= 2) return [-1, 1].map((sx) => ({ cx: parent.cx + sx * parent.w * 0.2, cy: dy, w, h }));
      return [{ cx: parent.cx, cy: parent.cy + parent.h * 0.15, w, h }];
    }
    default: // center, front, behind
      return spread(parent.w * 0.5).map((dx) => ({ cx: parent.cx + dx, cy: parent.cy, w, h }));
  }
}

export interface Composition {
  placed: Placed[];
  bounds: { x0: number; y0: number; x1: number; y1: number };
}

export function compose(it: Intent): Composition {
  const root = it.parts[0];
  const ra = ['hull', 'body-box', 'body-round'].includes(root.archetype) ? Math.max(ASPECT[root.archetype] * 0.7, Math.min(it.aspect * 1.05, ASPECT[root.archetype] * 1.4)) : (ASPECT[root.archetype] ?? 1);
  const rootBox: Box = { cx: 0, cy: 0, w: ra >= 1 ? ra : 1, h: ra >= 1 ? 1 : 1 / ra };
  const placed: Placed[] = [];
  const boxOf = new Map<string, Box>([[root.id, rootBox]]);
  // children by parent, in list order
  const all = [...it.parts, ...it.extras.map((e) => ({ ...e }))];
  const isExtra = new Set(it.extras.map((e) => e.id));
  let order = 0;
  const visit = (p: IntentPart, boxes: Box[]) => {
    const kids = all.filter((k) => k.parent === p.id && k !== p);
    const behind: [IntentPart, Box[]][] = [], over: [IntentPart, Box[]][] = [];
    for (const k of kids) {
      const kb = boxesFor(k, boxes[0], it.kind);
      boxOf.set(k.id, kb[0]);
      (OVER.has(k.archetype) || k.attach === 'face' || k.attach === 'front' ? over : behind).push([k, kb]);
    }
    for (const [k, kb] of behind) if (k.attach === 'behind' || k.attach !== 'center') visit(k, kb);
    for (const b of boxes) placed.push({ part: p, box: b, order: order++, extra: isExtra.has(p.id) });
    for (const [k, kb] of behind) if (!(k.attach === 'behind' || k.attach !== 'center')) visit(k, kb);
    for (const [k, kb] of over) visit(k, kb);
  };
  visit(root, [rootBox]);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const { box } of placed) {
    x0 = Math.min(x0, box.cx - box.w / 2); x1 = Math.max(x1, box.cx + box.w / 2);
    y0 = Math.min(y0, box.cy - box.h / 2); y1 = Math.max(y1, box.cy + box.h / 2);
  }
  return { placed, bounds: { x0, y0, x1, y1 } };
}

// ---- drawing one archetype into its box ----------------------------------------------
function path(g: CanvasRenderingContext2D, arch: string, b: Box, seed: number) {
  const { cx, cy, w, h } = b;
  const L = cx - w / 2, T = cy - h / 2, R = cx + w / 2, B = cy + h / 2;
  const f = b.flip ? -1 : 1;
  const X = (u: number) => cx + f * u * w / 2; // u in -1..1, mirrored when flipped
  const Y = (v: number) => cy + v * h / 2;
  g.beginPath();
  switch (arch) {
    case 'body-box': case 'window': case 'cylinder':
      g.roundRect(L, T, w, h, Math.min(w, h) * (arch === 'cylinder' ? 0.18 : 0.25)); break;
    case 'body-tall': case 'leg': case 'arm': case 'pole':
      g.roundRect(L, T, w, h, Math.min(w, h) * 0.45); break;
    case 'hull':
      g.moveTo(L, T); g.lineTo(R, T); g.lineTo(R - w * 0.08, cy);
      g.quadraticCurveTo(cx + w * 0.3, B, cx, B); g.quadraticCurveTo(cx - w * 0.36, B, L + w * 0.04, cy + h * 0.05); g.closePath(); break;
    case 'dome':
      g.ellipse(cx, B, w / 2, h, 0, Math.PI, 2 * Math.PI); g.closePath(); break;
    case 'cone': case 'ear-pointed':
      g.moveTo(cx, T); g.quadraticCurveTo(cx + w * 0.3, cy, R, B); g.lineTo(L, B); g.quadraticCurveTo(cx - w * 0.3, cy, cx, T); g.closePath(); break;
    case 'ear-floppy':
      g.ellipse(cx, cy, w / 2, h / 2, f * 0.35, 0, 2 * Math.PI); break;
    case 'tail':
      g.moveTo(X(-1), Y(0.6)); g.quadraticCurveTo(X(0.2), Y(0.9), X(0.6), Y(-0.9));
      g.quadraticCurveTo(X(1), Y(-0.6), X(0.8), Y(-0.2)); g.quadraticCurveTo(X(0.3), Y(0.5), X(-0.9), Y(0.95)); g.closePath(); break;
    case 'wing': case 'leaf':
      g.moveTo(X(-1), Y(0.3)); g.quadraticCurveTo(X(-0.2), Y(-1.1), X(1), Y(-0.6)); g.quadraticCurveTo(X(0.4), Y(0.9), X(-1), Y(0.3)); g.closePath(); break;
    case 'sail':
      g.moveTo(L, T); g.lineTo(R - w * 0.1, T); g.quadraticCurveTo(R + w * 0.12, cy, R - w * 0.1, B); g.lineTo(L, B); g.closePath(); break;
    case 'flag':
      g.moveTo(X(-1), Y(-1)); g.lineTo(X(1), Y(-1)); g.lineTo(X(0.55), Y(0)); g.lineTo(X(1), Y(1)); g.lineTo(X(-1), Y(1)); g.closePath(); break;
    case 'spout':
      // a thick tapered nozzle: wide where it joins the body, still a game pixel wide at the tip
      g.moveTo(X(1.15), Y(1)); g.lineTo(X(1.15), Y(-0.15)); g.lineTo(X(-0.75), Y(-0.95)); g.lineTo(X(-1), Y(-1)); g.lineTo(X(-1), Y(-0.45)); g.lineTo(X(-0.7), Y(-0.4)); g.closePath(); break;
    case 'handle-loop':
      g.ellipse(cx, cy, w / 2, h / 2, 0, 0, 2 * Math.PI); g.ellipse(cx, cy, w * 0.28, h * 0.3, 0, 0, 2 * Math.PI, true); break;
    case 'wheel':
      g.ellipse(cx, cy, w / 2, h / 2, 0, 0, 2 * Math.PI); break;
    case 'petals':
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        g.moveTo(cx + Math.cos(a) * w * 0.3 + w * 0.22, cy + Math.sin(a) * h * 0.3);
        g.ellipse(cx + Math.cos(a) * w * 0.3, cy + Math.sin(a) * h * 0.3, w * 0.22, h * 0.22, 0, 0, 2 * Math.PI);
      }
      break;
    case 'flame':
      g.moveTo(cx, T); g.quadraticCurveTo(R + w * 0.1, cy + h * 0.1, cx, B); g.quadraticCurveTo(L - w * 0.1, cy + h * 0.1, cx, T); g.closePath(); break;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.45 : 1;
        g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * w / 2, cy + Math.sin(a) * r * h / 2);
      }
      g.closePath(); break;
    case 'heart':
      g.moveTo(cx, B); g.bezierCurveTo(L - w * 0.1, cy, L + w * 0.1, T - h * 0.1, cx, T + h * 0.3);
      g.bezierCurveTo(R - w * 0.1, T - h * 0.1, R + w * 0.1, cy, cx, B); g.closePath(); break;
    case 'band':
      g.rect(L, T, w, h); break;
    case 'blob': {
      const n = 10;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, k = 1 + 0.14 * Math.sin(seed * 7.1 + i * 2.3);
        g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * w / 2 * k, cy + Math.sin(a) * h / 2 * k);
      }
      g.closePath(); break;
    }
    default: // body-round, head-round, eye, nose
      g.ellipse(cx, cy, w / 2, h / 2, 0, 0, 2 * Math.PI);
  }
}

export interface AResult {
  img: Img;
  materialAt: (x: number, y: number) => string | null;
  checks: { visibility: { part: string; visible: number }[]; contrastFixes: string[]; reordered: string[] };
}

// draws the composition at `pxH` raster pixels height; checks visibility of each
// named part and the contrast between touching parts, fixes them, draws again
// minPx: raster pixels per game pixel; eyes, noses and other tiny marks are kept
// at least one game pixel big so they survive the glyph grid (a correction)
export function drawComposition(it: Intent, comp: Composition, pxH = 180, minPx = 0): AResult {
  const { x0, y0, x1, y1 } = comp.bounds;
  const k = pxH / (y1 - y0);
  const W = Math.max(8, Math.ceil((x1 - x0) * k) + 4), H = pxH + 4;
  const toPx = (b: Box, arch = ''): Box => {
    const tiny = arch === 'eye' || arch === 'nose' || arch === 'window' || arch === 'star' || arch === 'heart';
    const m = tiny ? minPx * 1.1 : 0;
    return { cx: (b.cx - x0) * k + 2, cy: (b.cy - y0) * k + 2, w: Math.max(m, b.w * k), h: Math.max(m, b.h * k), flip: b.flip };
  };
  let placed = [...comp.placed];
  const contrastFixes: string[] = [], reordered: string[] = [];

  const idCanvas = (list: Placed[]) => {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    list.forEach((pl, i) => {
      g.fillStyle = `rgb(${(i + 1) & 255},${((i + 1) >> 8) & 255},7)`;
      path(g, pl.part.archetype, toPx(pl.box, pl.part.archetype), i);
      g.fill('evenodd');
    });
    return g.getImageData(0, 0, W, H).data;
  };
  const areaAlone = (pl: Placed, i: number) => {
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#fff';
    path(g, pl.part.archetype, toPx(pl.box, pl.part.archetype), i);
    g.fill('evenodd');
    const d = g.getImageData(0, 0, W, H).data;
    let n = 0;
    for (let j = 3; j < d.length; j += 4) if (d[j] > 200) n++;
    return n;
  };
  // visibility: a part mostly hidden by later parts is moved to the front (once)
  const visibleShare = (list: Placed[]) => {
    const d = idCanvas(list);
    const cnt = new Map<number, number>();
    for (let j = 0; j < d.length; j += 4) if (d[j + 3] > 200 && d[j + 2] === 7) cnt.set(d[j] + (d[j + 1] << 8), (cnt.get(d[j] + (d[j + 1] << 8)) ?? 0) + 1);
    return list.map((pl, i) => (cnt.get(i + 1) ?? 0) / Math.max(1, areaAlone(pl, i)));
  };
  let share = visibleShare(placed);
  const hidden = placed.filter((pl, i) => share[i] < 0.35 && pl.part.archetype !== 'band');
  if (hidden.length) {
    placed = [...placed.filter((pl) => !hidden.includes(pl)), ...hidden];
    hidden.forEach((pl) => reordered.push(pl.part.name));
    share = visibleShare(placed);
  }
  // contrast: a part too close in colour to its parent gets a lighter / darker tone
  const byId = new Map([...it.parts, ...it.extras].map((p) => [p.id, p]));
  for (const p of byId.values()) {
    const par = p.parent ? byId.get(p.parent) : null;
    if (!par || !p.colour || !par.colour) continue;
    const a = rgbOf(p.colour), b = rgbOf(par.colour);
    const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    if (d < 45) {
      p.colour = luma(par.colour) > 140 ? shift(p.colour, -0.3) : shift(p.colour, 0.3);
      contrastFixes.push(`${p.name} ↔ ${par.name}`);
    }
  }
  // the final drawing + a material map from the id buffer
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  placed.forEach((pl, i) => {
    g.fillStyle = pl.part.colour ?? '#c8b89a';
    path(g, pl.part.archetype, toPx(pl.box, pl.part.archetype), i);
    g.fill('evenodd');
  });
  const ids = idCanvas(placed);
  const materialAt = (x: number, y: number) => {
    const j = (y * W + x) * 4;
    if (ids[j + 3] < 200 || ids[j + 2] !== 7) return null;
    return placed[ids[j] + (ids[j + 1] << 8) - 1]?.part.material ?? null;
  };
  const seen = new Map<string, number>();
  placed.forEach((pl, i) => seen.set(pl.part.name, Math.max(seen.get(pl.part.name) ?? 0, share[i] ?? 0)));
  return {
    img: imgFromCanvas(cv),
    materialAt,
    checks: { visibility: [...seen.entries()].map(([part, visible]) => ({ part, visible })), contrastFixes, reordered },
  };
}
