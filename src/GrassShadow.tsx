// The grass tuft's ground shadow (new design): a flat pixel oval in dark
// grass green under its foot, with a few darker pixel blades round it, so the
// tuft sits IN the grass instead of on top of it (like the dark clumps under
// light grass in pixel-art meadows). Drawn on the ground's own pixel grid
// (half a ground square, like PlayerShadow), just under the tuft.
import { TILE_CH, TILE_LN, type Ent } from './world';
import { WORLD_ASPECT } from './font';

const CELL_ASPECT = WORLD_ASPECT; // ground blocks per text line
const COLS = 14; // half-squares across
const OVAL: [number, number][] = [
  [3, 8], // row 0: first pixel, width
  [1, 12],
  [1, 12],
  [3, 8],
];
// darker blades round the foot: x, y (rows above the oval are negative), w, h
const BLADES: [number, number, number, number][] = [
  [0, 1, 1, 2],
  [2, 0, 1, 1],
  [11, 0, 1, 2],
  [13, 1, 1, 1],
  [4, -1, 1, 1],
  [9, -1, 1, 1],
  [2, -2, 1, 2],
  [11, -2, 1, 2],
];
const OVAL_FILL = '#3f6a30';
const OVAL_OPACITY = 0.21; // softened ~35 % (was 0.32)
const BLADE_FILLS = ['#3d6430', '#4d7c3a'];
const BLADE_OPACITY = 0.75;

export function GrassShadow({ e }: { e: Ent }) {
  const k = e.scale ?? 1;
  const cw = Math.max(...e.sprite.map((l) => l.length));
  // the drawn tuft's foot (App.tsx entPlacement: its box starts at x, y)
  const footX = e.x * TILE_CH + (k * cw) / 2; // ch
  const footY = (e.y * TILE_LN + k * e.sprite.length) * CELL_ASPECT; // ground blocks
  const half = (v: number) => Math.round(v * 2) / 2;
  const bx0 = half(footX - COLS / 4);
  const by0 = half(footY - 1.4);
  return (
    <svg
      className="grass-shadow"
      viewBox={`0 -3 ${COLS} 7`}
      shapeRendering="crispEdges"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: `${bx0}ch`,
        top: `${(by0 - 1.5) / CELL_ASPECT}em`,
        width: `${COLS / 2}ch`,
        height: `${3.5 / CELL_ASPECT}em`,
        overflow: 'visible',
        pointerEvents: 'none',
        zIndex: 1,
      }}
    >
      {OVAL.map(([x0, n], row) => (
        <rect key={`o${row}`} x={x0} y={row} width={n} height={1} fill={OVAL_FILL} fillOpacity={OVAL_OPACITY} />
      ))}
      {BLADES.map(([x, y, w, h], i) => (
        <rect key={`b${i}`} x={x} y={y} width={w} height={h} fill={BLADE_FILLS[i % 2]} fillOpacity={BLADE_OPACITY} />
      ))}
    </svg>
  );
}
