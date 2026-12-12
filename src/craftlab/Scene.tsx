// Craft Lab: a crafted sprite on the game's grass grid, next to the size
// references (the player, and the palm for big things) at the game's own cell
// proportions and font.
import { useEffect, useRef } from 'react';
import { GAME_FONT } from '../font';
import player from '../data/player.json';
import palm from '../data/assets/palm-coconut.json';
import type { S2Sprite } from './s2';

const F = 22; // px per text line at scale 1 (one ground pixel = 0.6 F)
const CW = F * 0.6;

interface RefArt {
  sprite: string[];
  colors: string[];
  bg?: string[];
  palette: Record<string, string>;
  scale: number;
  shade: number; // backing of a cell without its own fill: its glyph colour darkened
}
const PLAYER: RefArt = { ...(player as { sprite: string[]; colors: string[]; palette: Record<string, string> }), scale: 0.15, shade: 0.1 };
const PALM: RefArt = { ...(palm as { sprite: string[]; colors: string[]; bg: string[]; palette: Record<string, string> }), scale: 0.25, shade: 0.2 };

const dk = (h: string, f: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - f)).toString(16).padStart(2, '0')).join('');
const widthOf = (lines: string[]) => Math.max(1, ...lines.map((r) => [...r].length));

export function Scene({ sprite, withPalm = false }: { sprite: S2Sprite; withPalm?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const refs = withPalm ? [PLAYER, PALM] : [PLAYER];
    const size = (lines: string[], s: number) => ({ w: widthOf(lines) * CW * s, h: lines.length * F * s });
    const parts = [...refs.map((r) => size(r.sprite, r.scale)), size(sprite.lines, sprite.scale)];
    const pad = CW * 2, gap = CW * 3;
    const W = Math.ceil((pad * 2 + parts.reduce((a, p) => a + p.w, 0) + gap * (parts.length - 1)) / CW) * CW;
    const H = Math.ceil((pad * 2 + Math.max(...parts.map((p) => p.h))) / CW) * CW;
    const dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr;
    cv.height = H * dpr;
    // only the width: with max-width 100% the height follows (height: auto),
    // so a scene wider than its column shrinks in proportion, never squashed
    cv.style.width = W + 'px';
    const g = cv.getContext('2d')!;
    g.scale(dpr, dpr);
    for (let y = 0; y < H; y += CW)
      for (let x = 0; x < W; x += CW) {
        g.fillStyle = (x / CW + y / CW) % 2 ? '#a9c464' : '#afc765';
        g.fillRect(x, y, CW, CW);
      }
    const base = H - pad;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let x0 = pad;
    // the references, as the game draws them
    refs.forEach((r, i) => {
      const s = r.scale, h = parts[i].h;
      g.font = `500 ${F * s}px ${GAME_FONT}`;
      r.sprite.forEach((row, ri) =>
        [...row].forEach((ch, ci) => {
          const fgHex = r.palette[r.colors[ri]?.[ci] ?? ''];
          const bgKey = r.bg?.[ri]?.[ci];
          const bgHex = bgKey && bgKey !== '.' ? r.palette[bgKey] : undefined;
          if (!bgHex && (ch === ' ' || !fgHex)) return;
          const x = x0 + ci * CW * s, y = base - h + ri * F * s;
          g.fillStyle = bgHex ?? dk(fgHex!, r.shade);
          g.fillRect(x, y, CW * s + 0.3, F * s + 0.3);
          if (ch !== ' ' && fgHex) {
            g.fillStyle = fgHex;
            g.fillText(ch, x + (CW * s) / 2, y + (F * s) / 2);
          }
        }),
      );
      x0 += parts[i].w + gap;
    });
    // the crafted sprite
    const s = sprite.scale, y0 = base - parts[parts.length - 1].h;
    g.font = `500 ${F * s}px ${GAME_FONT}`;
    sprite.lines.forEach((row, r) =>
      [...row].forEach((ch, c) => {
        const bg = sprite.bg[r][c], fg = sprite.fg[r][c];
        if (!bg) return;
        const x = x0 + c * CW * s, y = y0 + r * F * s;
        g.fillStyle = bg;
        g.fillRect(x, y, CW * s + 0.3, F * s + 0.3);
        if (fg && ch !== ' ') {
          g.fillStyle = fg;
          g.fillText(ch, x + (CW * s) / 2, y + (F * s) / 2);
        }
      }),
    );
  }, [sprite, withPalm]);
  return <canvas ref={ref} style={{ borderRadius: 10, display: 'block', maxWidth: '100%', height: 'auto' }} />;
}
