// Craft Lab: measuring a model picture against the style goals. These only
// measure (nothing in the picture is changed); they make the versions of the
// style test comparable.
import type { Img } from '../glyph/bake';

export interface StyleMetrics {
  outline: number; // share of the silhouette's edge pixels that are dark
  dark: number; // share of the object's pixels that are near black
  shadow: number; // dark half-transparent pixels + grey dark pixels at the bottom, per object pixel
  colours: number; // colours covering at least 0.5 % of the object
  alpha: boolean;
}
export const GOALS = { outline: 0.1, dark: 0.02, shadow: 0.02 };

const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

export function measure(img: Img, alpha: boolean): StyleMetrics {
  const { w, h, data: d } = img;
  const A = (i: number) => d[i * 4 + 3] > 127;
  const L = (i: number) => luma(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  let n = 0, top = h, bottom = 0;
  const ls: number[] = [];
  for (let i = 0; i < w * h; i++)
    if (A(i)) {
      n++;
      ls.push(L(i));
      const y = (i / w) | 0;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  if (!n) return { outline: 0, dark: 0, shadow: 0, colours: 0, alpha };
  ls.sort((a, b) => a - b);
  const median = ls[ls.length >> 1];
  const darkEdge = Math.min(80, median * 0.55);
  let edge = 0, edgeDark = 0, dark = 0, shadow = 0;
  const bins = new Map<number, number>();
  const yBottom = bottom - (bottom - top) * 0.15;
  for (let i = 0; i < w * h; i++) {
    const a = d[i * 4 + 3];
    const x = i % w, y = (i / w) | 0;
    const l = L(i);
    if (a > 16 && a <= 200 && l < 110) shadow++; // a soft painted shadow
    if (!A(i)) continue;
    if (l < 60) dark++;
    const out = x === 0 || y === 0 || x === w - 1 || y === h - 1 || !A(i - 1) || !A(i + 1) || !A(i - w) || !A(i + w);
    if (out) {
      edge++;
      if (l < darkEdge) edgeDark++;
    }
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    if (y >= yBottom && Math.max(r, g, b) - Math.min(r, g, b) < 25 && l < median && l < 140) shadow++; // a grey ground shadow
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    bins.set(k, (bins.get(k) ?? 0) + 1);
  }
  const colours = [...bins.values()].filter((c) => c >= n * 0.005).length;
  return { outline: edge ? edgeDark / edge : 0, dark: dark / n, shadow: shadow / n, colours, alpha };
}
