// The collision overlay (world editor): every pixel that stops the player,
// drawn over the map where the game tests it — red for objects whose
// collision is on, a faint grey for objects switched off, orange for the
// cliffs' rock, green for drawn pixels a custom mask made walkable. Placed exactly like the art (App.tsx entPlacement), so it
// covers the drawn pixels one for one, rotations included. It follows every
// change at once: a switch, a move, a redrawn sprite, a terrace edit.
import { useEffect, useMemo, useState } from 'react';
import { GROUND_W, GROUND_H, TILE_CH, TILE_LN, spriteTiles, footprint, type Ent } from '../world';
import { collisionState, customMaskOf, entMask, visibleMask, cliffCell, feetRect, type CollisionDoc, type PixelMask } from '../collision';
import { onElevationEdit } from '../elevation';

const ON = [235, 40, 60, 120];
const OFF = [150, 150, 150, 55];
const ROCK = [255, 140, 0, 110];
const WALK = [40, 220, 120, 95];

// drawn but walkable cells of a custom mask (the terrace you opened)
const WALKABLE = new WeakMap<PixelMask, { vis: PixelMask; m: PixelMask }>();
function walkable(m: PixelMask, vis: PixelMask): PixelMask {
  const hit = WALKABLE.get(m);
  if (hit && hit.vis === vis) return hit.m;
  const bits = new Uint8Array(m.w * m.h);
  let solid = 0;
  if (vis.w === m.w && vis.h === m.h)
    for (let i = 0; i < bits.length; i++)
      if (vis.bits[i] && !m.bits[i]) {
        bits[i] = 1;
        solid++;
      }
  const out = { w: m.w, h: m.h, bits, solid };
  WALKABLE.set(m, { vis, m: out });
  return out;
}

// one image per mask and colour (masks are cached per sprite, so this is too)
const IMAGES = new WeakMap<PixelMask, Map<string, string>>();
function maskImage(m: PixelMask, rgba: number[]): string {
  let per = IMAGES.get(m);
  if (!per) IMAGES.set(m, (per = new Map()));
  const key = rgba.join(',');
  let url = per.get(key);
  if (url) return url;
  const c = document.createElement('canvas');
  c.width = Math.max(1, m.w);
  c.height = Math.max(1, m.h);
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(c.width, c.height);
  for (let i = 0; i < m.bits.length; i++)
    if (m.bits[i]) img.data.set(rgba, i * 4);
  ctx.putImageData(img, 0, 0);
  url = c.toDataURL();
  per.set(key, url);
  return url;
}

function cliffImage(): string {
  const c = document.createElement('canvas');
  c.width = GROUND_W;
  c.height = GROUND_H;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(GROUND_W, GROUND_H);
  for (let y = 0; y < GROUND_H; y++)
    for (let x = 0; x < GROUND_W; x++) if (cliffCell(x, y)) img.data.set(ROCK, (y * GROUND_W + x) * 4);
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

const pix: React.CSSProperties = { position: 'absolute', imageRendering: 'pixelated', pointerEvents: 'none', maxWidth: 'none' };

function placeOf(e: Ent, m: PixelMask): React.CSSProperties {
  const k = e.scale ?? 1;
  const rot = e.rotation ?? 0;
  const w = m.w * k;
  const h = m.h * k;
  if (!rot) return { left: `${e.x * TILE_CH}ch`, top: `${e.y * TILE_LN}em`, width: `${w}ch`, height: `${h}em` };
  const rb = spriteTiles(e.sprite, k, rot);
  const cx = (e.x + rb.wT / 2) * TILE_CH;
  const cy = (e.y + rb.hT / 2) * TILE_LN;
  return { left: `${cx - w / 2}ch`, top: `${cy - h / 2}em`, width: `${w}ch`, height: `${h}em`, rotate: `${rot * 90}deg`, transformOrigin: '50% 50%' };
}

export function CollisionOverlay({ ents, doc, player }: { ents: Ent[]; doc: CollisionDoc | undefined; player: { x: number; y: number } }) {
  // the cliffs: redrawn when the terraces change
  const [rev, setRev] = useState(0);
  useEffect(() => onElevationEdit(() => setRev((r) => r + 1)), []);
  const rock = useMemo(() => cliffImage(), [rev]); // eslint-disable-line react-hooks/exhaustive-deps
  const f = feetRect(player.x, player.y);
  return (
    <div className="collision-overlay" style={{ position: 'absolute', left: 0, top: 0, zIndex: 6000, pointerEvents: 'none' }}>
      <img alt="" src={rock} style={{ ...pix, left: 0, top: 0, width: `${GROUND_W}ch`, height: `${GROUND_H}em` }} />
      {ents.map((e) => {
        if (e.kind === 'hotspot') return null;
        // Mitchy and the hand-drawn walls collide by tiles, not pixels
        if (e.kind === 'cat') {
          const fp = footprint(e);
          return <div key={e.id} style={{ ...pix, left: `${fp.x0 * TILE_CH}ch`, top: `${fp.row * TILE_LN}em`, width: `${(fp.x1 - fp.x0 + 1) * TILE_CH}ch`, height: `${TILE_LN}em`, background: 'rgba(235,40,60,0.3)' }} />;
        }
        const m = entMask(e, doc);
        const on = e.kind === 'blocker' || collisionState(e, doc).on;
        // a custom mask: its drawn-but-walkable cells in green too
        const wk = on && customMaskOf(e, doc) ? walkable(m, visibleMask(e)) : null;
        if (!m.solid && !wk?.solid) return null;
        return (
          <span key={e.id}>
            {m.solid > 0 && <img alt="" src={maskImage(m, on ? ON : OFF)} style={{ ...pix, ...placeOf(e, m) }} />}
            {wk && wk.solid > 0 && <img alt="" src={maskImage(wk, WALK)} style={{ ...pix, ...placeOf(e, wk) }} />}
          </span>
        );
      })}
      {/* the player's feet: the only part of them that collides */}
      <div style={{ ...pix, left: `${f.x0}ch`, top: `${f.y0}em`, width: `${f.x1 - f.x0}ch`, height: `${f.y1 - f.y0}em`, outline: '1px solid #00e0ff', background: 'rgba(0,224,255,0.35)' }} />
    </div>
  );
}
