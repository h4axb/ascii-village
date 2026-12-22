// ---------------------------------------------------------------------------
// CLOUD SHADOWS — soft shadows of clouds drifting slowly over the island.
//
// One tileable pixel texture on the ground's block grid (one texture pixel =
// one ground block: 1ch wide, 1/WORLD_ASPECT em tall), laid over the whole
// world and multiplied over everything below it, terrain and objects alike.
// It is drawn once (again only when its look changes) and then only moved:
// one GPU transform per frame, wrapped every texture tile, so the drift is
// smooth and costs nothing per frame.
//
// The shapes: flat, lumpy clouds, each 4-6 overlapping puffs along a slightly
// tilted line, about 24 x 15 blocks (3x the player's width, 1.5x his height,
// about a quarter of the screen's width at the normal zoom), +-25 %. They sit
// on a jittered grid, so one to three show at a time and they never pile up.
// The edge is soft in three pixel steps; the colour is a muted deep green,
// never black (theme: clouds.*, the editor's Theme tab → Cloud shadows).
// ---------------------------------------------------------------------------
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { GROUND_W, GROUND_H } from './world';
import { WORLD_ASPECT } from './font';
import { cloudLook, onThemeChange, themeRevision, hexToRgb, type CloudLook } from './theme';

// a small seeded random (mulberry32): the same clouds on every load
function rnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// value noise that tiles every px x py lattice cells
function pnoise(x: number, y: number, px: number, py: number, seed: number) {
  const h = (a: number, b: number) => {
    a = ((a % px) + px) % px;
    b = ((b % py) + py) % py;
    const s = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = h(xi, yi);
  const b = h(xi + 1, yi);
  const c = h(xi, yi + 1);
  const d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// the texture: TW x TH blocks, tiling seamlessly
const TW = 476;
const TH = 336;
const BASE_W = 24; // a cloud's width in blocks at size 1
const BASE_H = 15;
const STEPS = [0, 0.07, 0.13, 0.2]; // the soft edge: three pixel steps of shade

function makeTexture(L: CloudLook): string {
  const r = rnd(11);
  const f = new Float32Array(TW * TH);
  // one cloud per cell of a jittered grid: about 7 x 7 at density 1
  const g = Math.max(1, Math.round(7 * Math.sqrt(Math.max(0.05, L.density))));
  const cw = TW / g;
  const ch = TH / g;
  for (let j = 0; j < g; j++)
    for (let i = 0; i < g; i++) {
      const k = (0.75 + r() * 0.5) * L.size; // +-25 %
      const W = BASE_W * k;
      const H = BASE_H * k;
      const cx = (i + 0.5 + (r() - 0.5) * 0.45) * cw;
      const cy = (j + 0.5 + (r() - 0.5) * 0.45) * ch;
      // 4-6 puffs along a soft, slightly tilted line: a flat, lumpy cloud
      const n = 4 + Math.floor(r() * 3);
      const tilt = (r() - 0.5) * 0.5;
      for (let p = 0; p < n; p++) {
        const t = p / (n - 1) - 0.5;
        const px = cx + t * W * 0.62 + (r() - 0.5) * W * 0.12;
        const py = cy + t * W * tilt * 0.3 + (r() - 0.5) * H * 0.35;
        const pr = (0.5 - Math.abs(t) * 0.45) * H * (0.85 + r() * 0.35);
        const rx = pr * 1.25;
        const ry = pr * 0.9;
        for (let y = Math.floor(py - ry * 2); y <= py + ry * 2; y++)
          for (let x = Math.floor(px - rx * 2); x <= px + rx * 2; x++) {
            const dd = ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2;
            if (dd > 4) continue;
            const xi = ((x % TW) + TW) % TW;
            const yi = ((y % TH) + TH) % TH;
            f[yi * TW + xi] = Math.max(f[yi * TW + xi], Math.exp(-dd * 0.9));
          }
      }
    }
  const cv = document.createElement('canvas');
  cv.width = TW;
  cv.height = TH;
  const ctx = cv.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(TW, TH);
  const [cr, cg, cb] = hexToRgb(L.colour);
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) {
      const i = y * TW + x;
      // a little lumpiness on the outline, then three steps of shade
      const v = f[i] + (pnoise(x / 5, y / 4, TW / 5, TH / 4, 3) - 0.5) * 0.28 + (pnoise(x / 2, y / 2, TW / 2, TH / 2, 5) - 0.5) * 0.12;
      const lv = v > 0.62 ? 3 : v > 0.48 ? 2 : v > 0.36 ? 1 : 0;
      if (!lv) continue;
      img.data[i * 4] = cr;
      img.data[i * 4 + 1] = cg;
      img.data[i * 4 + 2] = cb;
      img.data[i * 4 + 3] = Math.round(255 * Math.min(1, STEPS[lv] * L.strength));
    }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL();
}

const subscribe = (fn: () => void) => onThemeChange(fn);
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function CloudShadows() {
  useSyncExternalStore(subscribe, themeRevision);
  const L = cloudLook();
  // the texture follows only what changes its pixels
  const url = useMemo(() => (L.on ? makeTexture(L) : ''), [L.on, L.colour, L.strength, L.size, L.density]); // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useRef<HTMLDivElement>(null);
  const motion = useRef({ speed: L.speed, direction: L.direction });
  motion.current = { speed: L.speed, direction: L.direction };
  useEffect(() => {
    if (!L.on || reducedMotion()) return;
    const tileX = TW; // ch
    const tileY = TH / WORLD_ASPECT; // em
    let x = 0;
    let y = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      // a gentle drift: 2.5 blocks a second at speed 1
      const a = (motion.current.direction * Math.PI) / 180;
      const v = 2.5 * motion.current.speed;
      x = (((x + Math.cos(a) * v * dt) % tileX) + tileX) % tileX;
      y = (((y + (Math.sin(a) * v * dt) / WORLD_ASPECT) % tileY) + tileY) % tileY;
      const el = ref.current;
      if (el) el.style.transform = `translate3d(${x - tileX}ch, ${y - tileY}em, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [L.on]);
  if (!L.on || !url) return null;
  return (
    <div
      ref={ref}
      className="cloud-shadows"
      aria-hidden
      style={{
        // one texture tile larger than the world on each side, so the
        // drifting layer always covers it while it wraps
        width: `${GROUND_W + TW}ch`,
        height: `${GROUND_H + TH / WORLD_ASPECT}em`,
        backgroundImage: `url(${url})`,
        backgroundSize: `${TW}ch ${TH / WORLD_ASPECT}em`,
      }}
    />
  );
}
