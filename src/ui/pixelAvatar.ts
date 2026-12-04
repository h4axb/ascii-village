// The chat avatars of the new design as pixel SVGs (UMSETZUNGSPLAN 2): one square per sprite pixel
// (the sprites draw each pixel as two glyphs), in the sprite's own colours, on a pastel square.
// The logic of design/avatars/make-avatars.cjs with its parameters {"l0":0,"lk":1,"sk":1,"sa":0,"smax":1}
// (colours unchanged); built at run time from the current sprite, so the player's outfit shows.
import type { CSSProperties } from 'react';
import type { SpriteLook } from './FitSprite';
import * as S from '../sprites';

const cache = new WeakMap<string[], Map<string, string>>();

// head: the rows that make the head (they set its size); the rest of the sprite is drawn below and
// runs out of the square. headOnly: the head's height in the 100-unit square. chest: smaller and near
// the top, so collar and overalls show under it.
export function pixelAvatarUrl(look: SpriteLook, bg: string, { head = 20, headOnly = (56 * 20) / 18, chest = 0.95, aspect = 1.2 } = {}): string {
  const key = `${bg}|${head}|${headOnly}|${chest}|${aspect}`;
  let byLook = cache.get(look.sprite);
  const hit = byLook?.get(key);
  if (hit) return hit;
  const rows = look.sprite, cols = look.colors ?? [], pal = look.palette ?? {};
  const w = Math.max(...rows.slice(0, head).map((l) => l.length)) / 2;
  let ph = headOnly / head;
  let y0 = (100 - headOnly) / 2;
  if (chest) {
    ph *= chest;
    y0 = 12;
  }
  const pw = ph * aspect;
  const x0 = (100 - pw * w) / 2;
  const wide = Math.max(...rows.map((l) => l.length)) / 2;
  let cells = '';
  for (let y = 0; y < rows.length; y++)
    for (let x = 0; x < wide; x++) {
      const a = rows[y][2 * x] ?? ' ', b = rows[y][2 * x + 1] ?? ' ';
      if (a === ' ' && b === ' ') continue;
      const hex = pal[cols[y]?.[a !== ' ' ? 2 * x : 2 * x + 1] ?? ''] ?? look.color;
      if (!hex) continue;
      cells += `<rect x="${(x0 + x * pw).toFixed(2)}" y="${(y0 + y * ph).toFixed(2)}" width="${(pw + 0.06).toFixed(2)}" height="${(ph + 0.06).toFixed(2)}" fill="${hex}"/>`;
    }
  // the look's flat vector shapes (overlay: x in characters, y and s in
  // rows; a character is half a sprite pixel): circles, bars, arcs
  let shapes = '';
  for (const o of look.overlay ?? []) {
    const cx = x0 + ((o.x + 0.5) / 2) * pw, cy = y0 + (o.y + 0.5) * ph;
    const fill = pal[o.c] ?? o.c;
    if (o.arc) {
      const rr = (o.s / 2) * ph, a0 = (o.arc[0] * Math.PI) / 180, a1 = (o.arc[1] * Math.PI) / 180;
      const p = (a: number) => `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
      shapes += `<path d="M${p(a0)} A${rr.toFixed(2)} ${rr.toFixed(2)} 0 0 1 ${p(a1)}" fill="none" stroke="${fill}" stroke-width="${((o.w ?? 0.15) * ph).toFixed(2)}" stroke-linecap="round"/>`;
    } else if (o.ch === '●') {
      shapes += `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${((o.s * 0.66 * ph) / 2).toFixed(2)}" fill="${fill}"/>`;
    } else if (o.ch === '━') {
      const len = 0.6 * o.s * ph, th = 0.14 * o.s * ph;
      shapes += `<rect x="${(-len / 2).toFixed(2)}" y="${(-th / 2).toFixed(2)}" width="${len.toFixed(2)}" height="${th.toFixed(2)}" rx="${(th / 2).toFixed(2)}" fill="${fill}" transform="translate(${cx.toFixed(2)} ${cy.toFixed(2)}) rotate(${o.r ?? 0})"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" shape-rendering="crispEdges"><rect width="100" height="100" fill="${bg}"/>${cells}<g shape-rendering="geometricPrecision">${shapes}</g></svg>`;
  const url = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
  if (!byLook) cache.set(look.sprite, (byLook = new Map()));
  byLook.set(key, url);
  return url;
}

// Mitchy's avatar from his current look (world.json mitchyLook): his whole
// sprite, the head (MITCHY_FACE) setting the size, on his pastel square
export const MITCHY_AVATAR_BG = '#fbc08f';
export const mitchyAvatarUrl = (): string => pixelAvatarUrl(S.MITCHY_LOOK, MITCHY_AVATAR_BG, { head: S.MITCHY_FACE.length });
// for a .ds-panel-face (design-v2.css), which draws Mitchy as its background
export const mitchyAvatarStyle = (): CSSProperties =>
  ({ '--mitchy-face': mitchyAvatarUrl(), '--mitchy-face-size': '100% 100%' }) as CSSProperties;
