// The paint workshop's preview: a bit of the island's shore for the painted
// item to stand on. The game's own art, not a drawing of it: the terrain's
// colours in its square blocks (terrain.ts), and the bushes, palm and flowers
// of the world as they are drawn there. Made up, not a place on the map, so
// it stays the same however the island is laid out.
import { memo, useLayoutEffect, useRef } from 'react';
import { SolidSpriteCanvas } from '../ColoredSprite';
import { assetLook } from '../artDirection';
import { assetOf } from '../assets';
import { CH_EM } from '../font';
import { TERRAIN_PALETTE as P, hash2, vnoise } from '../terrain';

const BLOCK = 7; // one ground block = one character of the scenery, CSS px

// where things stand: the middle of their foot, in parts of the scene. The
// middle stays free for the item
const PLANTS: { asset: string; x: number; y: number }[] = [
  { asset: 'bush-simple', x: 0.03, y: 0.12 },
  { asset: 'bush-simple', x: 0.15, y: 0.07 },
  { asset: 'bush-simple', x: 0.96, y: 0.1 },
  { asset: 'grass-new-meadow-a', x: 0.24, y: 0.2 },
  { asset: 'grass-new-meadow-b', x: 0.8, y: 0.16 },
  { asset: 'flowerplus-purple', x: 0.77, y: 0.24 },
  { asset: 'flowerplus', x: 0.2, y: 0.35 },
  { asset: 'flowerplus-white', x: 0.235, y: 0.39 },
  { asset: 'palm-coconut', x: 0.09, y: 0.6 },
  { asset: 'palm-coconut', x: 0.9, y: 0.52 },
  { asset: 'flowerplus-orange', x: 0.82, y: 0.6 },
  { asset: 'grass-new-meadow-c', x: 0.17, y: 0.68 },
  { asset: 'flowerplus-white', x: 0.79, y: 0.7 },
  { asset: 'flowerplus-purple', x: 0.05, y: 0.78 },
  { asset: 'flowerplus', x: 0.2, y: 0.86 },
  { asset: 'bush-simple', x: 0.07, y: 0.95 },
  { asset: 'grass-new-meadow-a', x: 0.3, y: 0.94 },
];

// half a shadow's width, in blocks
const SHADOW_RX: Record<string, number> = { 'palm-coconut': 3, 'bush-simple': 5.5 };

export const PaintScene = memo(
  function PaintScene({ w, h, px, foot }: { w: number; h: number; px: number; foot: { x: number; y: number; w: number } | null }) {
    const ground = useRef<HTMLCanvasElement>(null);
    const cols = Math.ceil(w / BLOCK), rows = Math.ceil(h / BLOCK);
    const fx = foot?.x ?? 0, fy = foot?.y ?? 0, fw = foot?.w ?? 0;
    useLayoutEffect(() => {
      const cv = ground.current;
      const ctx = cv?.getContext('2d');
      if (!cv || !ctx) return;
      cv.width = cols;
      cv.height = rows;
      const img = ctx.createImageData(cols, rows);
      // the shadows: a low oval under the item's foot, and under the palms and bushes
      const oval = (x: number, y: number, rx: number, ry: number) => ({ x: x / BLOCK, y: y / BLOCK, rx, ry });
      const shadows = PLANTS.flatMap((p) => (SHADOW_RX[p.asset] ? [oval(p.x * w, p.y * h - BLOCK / 2, SHADOW_RX[p.asset], 1.3)] : []));
      if (fw) shadows.push(oval(w / 2 + fx, h / 2 + fy, (fw / BLOCK) * 0.56, Math.max(1.2, (fw / BLOCK) * 0.095)));
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          // the beach curls round the lower right corner
          const u = (x + 0.5) / cols, v = (y + 0.5) / rows;
          const edge = 1.03 - 0.3 * Math.max(0, (u - 0.66) / 0.34) ** 2 + (vnoise(x * 0.09, 3, 11) - 0.5) * 0.05;
          const d = (v - edge) * rows + (hash2(x, y) - 0.5) * 1.2;
          let c = P.grass;
          if (d > 9) c = P.water;
          else if (d > 6.5) c = P.shallow2;
          else if (d > 5) c = P.shallow1;
          else if (d > 4) c = P.wetSand;
          else if (d > 0) c = P.sand;
          else if (d > -2) c = P.rimGrass;
          else {
            const n = vnoise(x * 0.11, y * 0.11, 5) + (hash2(x + 31, y + 7) - 0.5) * 0.22;
            if (n > 0.68) c = P.grassLight;
            else if (n < 0.27) c = P.grassDark;
          }
          const soft = c === P.grassLight || c === P.grassDark ? 0.45 : 1; // patches, not spots
          const jit = (hash2(x + 101, y + 53) - 0.5) * 7;
          const shade = shadows.some((o) => ((x + 0.5 - o.x) / o.rx) ** 2 + ((y + 0.5 - o.y) / o.ry) ** 2 < 1) ? 0.82 : 1;
          for (let k = 0; k < 3; k++) img.data[(y * cols + x) * 4 + k] = (P.grass[k] * (1 - soft) + c[k] * soft + jit) * shade;
          img.data[(y * cols + x) * 4 + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
    }, [cols, rows, w, h, fx, fy, fw]);

    const lineH = BLOCK / CH_EM;
    return (
      <div className="pw-scene-in" style={{ fontSize: lineH }}>
        <canvas ref={ground} className="pw-ground" style={{ width: cols * BLOCK, height: rows * BLOCK }} />
        {PLANTS.map((p, i) => {
          const a = assetOf(p.asset);
          if (!a?.colors || !a.palette) return null;
          const k = a.scale ?? 1;
          const aw = Math.max(...a.sprite.map((l) => l.length)) * k * BLOCK, ah = a.sprite.length * k * lineH;
          return (
            <SolidSpriteCanvas
              key={i}
              style={{ left: p.x * w - aw / 2, top: p.y * h - ah, scale: `${k}`, transformOrigin: '0 0' }}
              sprite={a.sprite}
              colors={a.colors}
              bg={a.bg}
              palette={a.palette}
              look={assetLook(a.kind, a.slug)}
              outline={null}
              charW={BLOCK}
              lineH={lineH}
              res={k * px}
            />
          );
        })}
      </div>
    );
  },
  (a, b) => a.w === b.w && a.h === b.h && a.px === b.px && a.foot?.x === b.foot?.x && a.foot?.y === b.foot?.y && a.foot?.w === b.foot?.w,
);
