// ---------------------------------------------------------------------------
// The Elevation tab's map overlay: each level tinted, rock faces dark, stairs
// and slopes in their own colours, one canvas pixel per ground cell laid over
// the world (ch × em), redrawn after every stroke.
// ---------------------------------------------------------------------------
import { useEffect, useRef } from 'react';
import { GROUND_W, GROUND_H } from '../world';
import { CONN_CLIFF, CONN_SLOPE, CONN_STAIRS, elevConn, elevFace, elevIndex, elevLevel, onElevationEdit } from '../elevation';

export const LEVEL_TINT: Record<number | 'stairs' | 'slope' | 'face' | 'cliff', string> = {
  0: 'transparent',
  1: '#f2c94c', // beach
  2: '#6fcf97', // L1
  3: '#56a0d3', // L2
  4: '#bb6bd9', // L3
  stairs: '#eb7a3c',
  slope: '#f6e05e',
  face: '#3b2f2a',
  cliff: '#b3402a', // painted by hand
};
const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

let on = true;
const toggles = new Set<() => void>();
export const elevationOverlayOn = () => on;
export function setElevationOverlay(v: boolean) {
  on = v;
  for (const fn of [...toggles]) fn();
}
export function onOverlayToggle(fn: () => void): () => void {
  toggles.add(fn);
  return () => toggles.delete(fn);
}

export function ElevationOverlay() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    if (!g) return;
    const draw = () => {
      const img = g.createImageData(GROUND_W, GROUND_H);
      const lv = [0, 1, 2, 3, 4].map((l) => rgb(LEVEL_TINT[l] === 'transparent' ? '#000000' : LEVEL_TINT[l]));
      const st = rgb(LEVEL_TINT.stairs);
      const sl = rgb(LEVEL_TINT.slope);
      const fc = rgb(LEVEL_TINT.face);
      const cl = rgb(LEVEL_TINT.cliff);
      for (let y = 0; y < GROUND_H; y++)
        for (let x = 0; x < GROUND_W; x++) {
          const i = elevIndex(x, y);
          const l = elevLevel(i);
          const f = elevFace(i);
          if (!l && f < 0) continue;
          const c = elevConn(i);
          const col = c === CONN_CLIFF ? cl : f >= 0 ? fc : c === CONN_STAIRS ? st : c === CONN_SLOPE ? sl : lv[l];
          const k = (y * GROUND_W + x) * 4;
          img.data[k] = col[0];
          img.data[k + 1] = col[1];
          img.data[k + 2] = col[2];
          img.data[k + 3] = f >= 0 ? 150 : c ? 190 : 95;
        }
      g.putImageData(img, 0, 0);
    };
    draw();
    let raf = 0;
    const off = onElevationEdit(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    });
    return () => {
      off();
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <canvas
      ref={ref}
      width={GROUND_W}
      height={GROUND_H}
      className="wed-elev-overlay"
      style={{ width: `${GROUND_W}ch`, height: `${GROUND_H}em` }}
    />
  );
}
