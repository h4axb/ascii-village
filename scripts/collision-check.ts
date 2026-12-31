// The scenarios behind scripts/test-collision.mjs (run that, not this).
// Every check drives the same functions the game's blocked() uses
// (src/collision.ts): pixelBlocked, feetRect / sweptFeet, collisionState.
import {
  pixelBlocked,
  feetRect,
  sweptFeet,
  cliffCell,
  cliffHitsRect,
  collisionState,
  entMask,
  maskBuilds,
  autoMask,
  customFromMask,
  fitCustomMask,
  maskMode,
  maskStatus,
  spriteBounds,
  spriteFingerprint,
  MASK_FREE,
  MASK_SOLID,
  type CustomMask,
  PLAYER_FEET,
  type CollisionDoc,
  type Rect,
} from '../src/collision';
import { PLAYER } from '../src/sprites';
import { PLAYER_SCALE, GROUND_H, STRUCT_ENTS, WORLD_DOC, buildStructEnts, isCliffTile, PLAYER_T, TILE_CH, TILE_LN, type Ent, type WorldDoc } from '../src/world';
import { showElevation, elevTileBlocked, elevTileControlled } from '../src/elevation';
import { pierFront, pierHitsRect, piersOf } from '../src/pier';
import { footNudge } from '../src/footing';
import { FRAME_PARTS, along, canStand, walkStep, wayLength, type Ground, type Hold, type Pos } from '../src/walk';
import { terrainField, KIND_SAND } from '../src/terrain';
import { gardenFromPlaced, slotsOf } from '../src/farm';

let failed = 0;
function check(name: string, ok: boolean, info = '') {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? `  (${info})` : ''}`);
}

// a test object at scale 1 (one sprite cell = 1ch x 1 line)
// (x, y: tiles from the clear area's corner)
const obj = (id: string, x: number, y: number, sprite: string[], extra: Partial<Ent> = {}): Ent => ({
  id,
  kind: 'decor',
  asset: `test-${id}`,
  x: BX + x,
  y: BY + y,
  sprite,
  interactable: false,
  ...extra,
});

// a rect in ch / lines from the clear area's corner
const R = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0: x0 + BX * TILE_CH, y0: y0 + BY * TILE_LN, x1: x1 + BX * TILE_CH, y1: y1 + BY * TILE_LN });
const P = (x: number, y: number) => ({ x: BX + x, y: BY + y });

// The game's movement (App.tsx resolveMove): a step, else a slide along the
// obstacle toward its nearer edge. Same rules, over pixelBlocked only.
function mover(ents: Ent[], doc?: CollisionDoc) {
  let from: { x: number; y: number } | null = null;
  const blocked = (x: number, y: number) => pixelBlocked(ents, doc, sweptFeet(from, x, y));
  const edgeDist = (p: { x: number; y: number }, dx: number, dy: number, ox: number, oy: number) => {
    for (let k = 1; k <= 24; k++) {
      const sx = p.x + ox * k;
      const sy = p.y + oy * k;
      if (blocked(sx, sy)) return Infinity;
      if (!blocked(sx + dx, sy + dy)) return k;
    }
    return 25;
  };
  return (p: { x: number; y: number }, dx: number, dy: number) => {
    from = p;
    try {
      if (!blocked(p.x + dx, p.y + dy)) return { x: p.x + dx, y: p.y + dy };
      const [a, b]: [number, number][] = dx ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
      const da = edgeDist(p, dx, dy, a[0], a[1]);
      const db = edgeDist(p, dx, dy, b[0], b[1]);
      const pick = da < db ? a : db < da ? b : !blocked(p.x + a[0], p.y + a[1]) ? a : b;
      if (blocked(p.x + pick[0], p.y + pick[1])) return p;
      return { x: p.x + pick[0], y: p.y + pick[1] };
    } finally {
      from = null;
    }
  };
}
// hold one direction for n steps; where it ends up
function hold(ents: Ent[], start: { x: number; y: number }, dx: number, dy: number, n: number, doc?: CollisionDoc) {
  const step = mover(ents, doc);
  let p = start;
  for (let i = 0; i < n; i++) p = step(p, dx, dy);
  return p;
}
// the tile x whose feet lie wholly inside world columns [c0, c1)
// (c0, c1: ch from the clear area's corner; the result in absolute tiles)
const pxInside = (c0: number, c1: number) => {
  for (let px = 0; px < 400; px++) {
    const f = feetRect(px, 0);
    f.x0 -= BX * TILE_CH;
    f.x1 -= BX * TILE_CH;
    if (f.x0 >= c0 && f.x1 <= c1) return px;
  }
  return -1;
};

// Synthetic objects go where the map has no cliff rock for 40 tiles around,
// so only they can block there.
let BX = 0;
let BY = 0;
function findClearArea() {
  for (let ty = 0; ty < 100; ty += 5)
    for (let tx = 0; tx < 80; tx += 5) {
      let clear = true;
      for (let y = ty * TILE_LN; y < (ty + 45) * TILE_LN && clear; y++)
        for (let x = tx * TILE_CH; x < (tx + 45) * TILE_CH && clear; x++) if (cliffCell(x, y)) clear = false;
      if (clear) return { tx, ty };
    }
  throw new Error('no cliff-free area');
}

export async function run(): Promise<number> {
  showElevation(true);
  ({ tx: BX, ty: BY } = findClearArea());
  console.log(`synthetic objects at tile ${BX},${BY} and beyond (no cliffs there)`);
  {
    // the shoes: 12 x 3 pixels of the idle sprite, every one of them drawn
    const rows = PLAYER.slice(-3).map((l) => l.trimEnd());
    const c0 = PLAYER_FEET.x0 / PLAYER_SCALE, c1 = PLAYER_FEET.x1 / PLAYER_SCALE;
    check('player: the collider is exactly the shoes', rows.every((l) => l.length === Math.round(c1) && l.search(/\S/) === Math.round(c0) && !/\s/.test(l.trim())) && Math.abs((PLAYER_FEET.y1 - PLAYER_FEET.y0) / PLAYER_SCALE - 3) < 1e-6);
  }
  console.log(`player feet: ${(PLAYER_FEET.x1 - PLAYER_FEET.x0).toFixed(2)}ch x ${(PLAYER_FEET.y1 - PLAYER_FEET.y0).toFixed(2)} lines, tile box ${PLAYER_T.wT}x${PLAYER_T.hT}`);

  // ---- 1. irregular silhouettes ---------------------------------------------
  {
    // an arch: open to the south, its inside is free ground
    const arch = obj('arch', 20, 20, ['##############', '##############', '###        ###', '###        ###']);
    const ents = [arch];
    const notchPx = pxInside(80 + 3, 80 + 11);
    const legPx = pxInside(80 - 4, 80 + 2); // feet over the left leg, not the opening
    // straight north, no slide: how far up do the feet get?
    const reach = (px: number) => {
      let y = BY + 30;
      while (y > BY && !pixelBlocked(ents, undefined, sweptFeet({ x: px, y }, px, y - 1))) y--;
      return feetRect(px, y).y0 - BY * TILE_LN;
    };
    const top = reach(notchPx);
    check('irregular: the arch\'s inside is walkable (feet stop at its pixels, not its box)', top >= 40 + 2 && top < 40 + 4, `feet top at line ${top.toFixed(1)}, arch rows 40-44, inside from 42`);
    check('irregular: under a leg the feet stop lower than in the opening', reach(legPx) > top, `leg stop line ${reach(legPx).toFixed(1)}, opening ${top.toFixed(1)}`);

    // a round blob (a tree crown): walking north into its slanted edge glides off it
    const blob = obj('blob', 20, 20, [
      '    ######    ',
      '  ##########  ',
      ' ############ ',
      '##############',
      '##############',
      ' ############ ',
      '  ##########  ',
      '    ######    ',
    ]);
    const start = { x: pxInside(80, 200) + 1, y: BY + 30 }; // feet under the blob's left flank
    const end = hold([blob], start, 0, -1, 25);
    check('irregular: no snag on a slanted edge (glides round the blob and on north)', end.y < BY + 20 - PLAYER_T.hT, `from ${start.x},${start.y} to ${end.x},${end.y}`);
  }

  // ---- 2. gaps ---------------------------------------------------------------
  {
    const posts = (gap: number) => {
      const row = '##' + ' '.repeat(gap) + '##';
      return [obj(`posts${gap}`, 20, 20, [row, row, row, row])];
    };
    const through = (gap: number) => {
      const ents = posts(gap);
      for (let px = BX + 15; px < BX + 30; px++) {
        const f = feetRect(px, 0);
        const rel = (v: number) => v - BX * TILE_CH;
        if (rel(f.x1) <= 80 || rel(f.x0) >= 80 + 4 + gap) continue; // feet clear of the posts: proves nothing
        const end = hold(ents, { x: px, y: BY + 30 }, 0, -1, 15);
        if (end.y < BY + 18 && end.x === px) return true; // straight through, no detour
      }
      return false;
    };
    check('gap: a gap wider than the feet (8ch) can be walked through', through(8));
    check('gap: a gap narrower than the feet (2ch) cannot', !through(2));
    // the gap's own transparent cells never collide
    const ents = posts(8);
    check('gap: transparent cells inside a sprite never collide', !pixelBlocked(ents, undefined, R(83, 40.2, 89, 43.8)));
  }

  // ---- 3. thin barriers --------------------------------------------------------
  {
    // a one-line rail between two feet positions of consecutive steps
    const A = P(20, 20);
    const feetA = feetRect(A.x, A.y);
    const feetB = feetRect(A.x, A.y + 1);
    const line = feetA.y1 + 0.1; // a one-line rail just past the feet at y 20
    const between = line >= feetA.y1 && line + 1 <= feetB.y0;
    const rail = obj('rail', -40, line / TILE_LN - BY, ['#'.repeat(400)]); // longer than any slide looks ahead
    check('thin: a 1-line rail lies wholly between two step positions', between, `rail line ${line}, feet ${feetA.y0.toFixed(1)}-${feetA.y1.toFixed(1)} / ${feetB.y0.toFixed(1)}-${feetB.y1.toFixed(1)}`);
    check('thin: without the sweep the feet would jump it', !pixelBlocked([rail], undefined, feetB));
    check('thin: the swept step is stopped by it', pixelBlocked([rail], undefined, sweptFeet(A, A.x, A.y + 1)));
    check('thin: walking south never crosses it', hold([rail], { x: A.x, y: A.y - 5 }, 0, 1, 20).y <= A.y);
    // a one-column post between two feet positions sideways
    const fa = feetRect(A.x, A.y);
    const fb = feetRect(A.x + 1, A.y);
    const col = fa.x1 + 0.05;
    if (col + 1 <= fb.x0) {
      const post = obj('post', col / TILE_CH - BX, 0, Array.from({ length: 80 }, () => '#'));
      check('thin: a 1-column post is not jumped sideways', pixelBlocked([post], undefined, sweptFeet(A, A.x + 1, A.y)) && !pixelBlocked([post], undefined, fb));
    } else check('thin: feet steps overlap sideways (no column fits between)', true, `feet ${fa.x0.toFixed(1)}-${fa.x1.toFixed(1)} / ${fb.x0.toFixed(1)}`);
  }

  // ---- 4. transforms: scale, rotation, decorative cells -------------------------
  {
    const base = obj('t', 20, 20, ['#   ', '#   ', '####']);
    // scale 2: the cell (3,2) covers ch 86..88, lines 44..46
    const big = { ...base, scale: 2 };
    check('scale: a scaled pixel collides where it is drawn', pixelBlocked([big], undefined, R(86.5, 44.5, 87.5, 45.5)));
    check('scale: next to it is free', !pixelBlocked([big], undefined, R(82.5, 40.5, 87.5, 41.5)));
    // 90°: the L turns clockwise; its long leg (column 0) becomes the top row
    const rot = { ...base, rotation: 1 as const };
    const m = entMask(rot);
    let solid = 0;
    // probe every cell centre around it: the hits must be exactly the L's
    // 6 cells turned a quarter (in em space a cell is CH_EM wide, so a turned
    // cell covers 1/0.6 ch by 0.6 lines: count the probes, not the cells)
    let hitsRot = 0;
    let hitsFlat = 0;
    const flat = { ...base };
    for (let y = 30; y < 55; y += 0.1)
      for (let x = 70; x < 100; x += 0.1) {
        const r = R(x, y, x + 0.01, y + 0.01);
        if (pixelBlocked([rot], undefined, r)) hitsRot++;
        if (pixelBlocked([flat], undefined, r)) hitsFlat++;
      }
    // same area of art either way (a quarter turn keeps the area in em²)
    check('rotation: a rotated sprite collides by its pixels only, same area', hitsFlat > 0 && Math.abs(hitsRot - hitsFlat) / hitsFlat < 0.08, `${hitsRot} vs ${hitsFlat} probe hits, mask ${m.solid} cells`);
    // decorative grass (deco keys), blend keys, a fence's grass foot
    const deco = obj('deco', 20, 20, ['ab', 'ab', 'gg'], { colors: ['ab', 'ab', 'gg'], deco: 'g' });
    check('decor: decorative grass cells never collide', !pixelBlocked([deco], undefined, R(80.1, 44.1, 81.9, 44.9)) && pixelBlocked([deco], undefined, R(80.1, 40.1, 80.9, 40.9)));
    const foot = obj('foot', 20, 20, ['##', '##', '##'], { foot: 1 });
    check('decor: a fence piece\'s grass foot never collides', !pixelBlocked([foot], undefined, R(80.1, 44.1, 81.9, 44.9)));
    const fill = obj('fill', 20, 20, ['  '], { bg: ['p.'], palette: { p: '#888888' } });
    check('fill: a cell with only a fill colour is solid, a plain one is not', pixelBlocked([fill], undefined, R(80.1, 40.1, 80.9, 40.9)) && !pixelBlocked([fill], undefined, R(81.1, 40.1, 81.9, 40.9)));
  }

  // ---- 5. cliffs ---------------------------------------------------------------
  {
    let total = 0;
    let missedBefore = 0;
    let isolated: { x: number; y: number } | null = null;
    let gapCell: { x: number; y: number } | null = null;
    let edge: { x: number; y: number } | null = null; // a rock cell with free ground right of it
    for (let y = 0; y < 290; y++)
      for (let x = 0; x < 520; x++) {
        if (!cliffCell(x, y)) {
          if (!gapCell && cliffCell(x - 1, y) && cliffCell(x + 1, y)) gapCell = { x, y };
          continue;
        }
        total++;
        if (!edge && !cliffCell(x + 1, y) && !cliffCell(x + 2, y)) edge = { x, y };
        const tx = Math.floor(x / TILE_CH);
        const ty = Math.floor(y / TILE_LN);
        const oldWall = elevTileControlled(tx, ty) ? elevTileBlocked(tx, ty) : isCliffTile(tx, ty);
        if (!oldWall) missedBefore++;
        if (!isolated && !cliffCell(x - 1, y) && !cliffCell(x + 1, y) && !cliffCell(x, y - 1) && !cliffCell(x, y + 1)) isolated = { x, y };
      }
    check('cliff: there are rock pixels to test', total > 0, `${total} rock cells, ${missedBefore} of them did not block under the old half-a-tile rule`);
    const probe = (c: { x: number; y: number }): Rect => ({ x0: c.x + 0.3, y0: c.y + 0.3, x1: c.x + 0.7, y1: c.y + 0.7 });
    if (isolated) {
      check('cliff: a single isolated stone pixel blocks', cliffHitsRect(probe(isolated)), `at ${isolated.x},${isolated.y}`);
      check('cliff: the free cell beside it does not', !cliffHitsRect(probe({ x: isolated.x + 1, y: isolated.y })));
    } else console.log('info  cliff: this map has no isolated single stone pixel');
    if (edge) {
      check('cliff: one rock pixel at a face\'s edge blocks on its own', cliffHitsRect(probe(edge)), `at ${edge.x},${edge.y}`);
      check('cliff: the ground pixel right beside it does not', !cliffHitsRect(probe({ x: edge.x + 1, y: edge.y })));
    }
    if (gapCell) check('cliff: a free cell between two stones stays free', !cliffHitsRect(probe(gapCell)), `at ${gapCell.x},${gapCell.y}`);
  }

  // ---- 6. the switches on real trees -------------------------------------------
  {
    const palms = STRUCT_ENTS.filter((e) => e.asset === 'palm-coconut');
    check('switches: the map has at least two coconut palms', palms.length >= 2, `${palms.length}`);
    // a feet position that only this palm blocks
    const spotFor = (p: Ent): Rect | null => {
      for (let y = Math.floor(p.y); y < p.y + 20; y++)
        for (let x = Math.floor(p.x) - 2; x < p.x + 10; x++) {
          const f = feetRect(x, y);
          if (pixelBlocked([p], undefined, f) && !pixelBlocked(STRUCT_ENTS.filter((e) => e.id !== p.id), undefined, f)) return f;
        }
      return null;
    };
    const [a, b] = palms;
    const fa = spotFor(a);
    const fb = spotFor(b);
    if (fa && fb) {
      check('switches: by default both palms collide', pixelBlocked(STRUCT_ENTS, undefined, fa) && pixelBlocked(STRUCT_ENTS, undefined, fb));
      const one: CollisionDoc = { objects: { [a.id]: false } };
      check('switches: one tree off: it lets you through, the other still blocks', !pixelBlocked(STRUCT_ENTS, one, fa) && pixelBlocked(STRUCT_ENTS, one, fb));
      const group: CollisionDoc = { groups: { 'palm-coconut': false } };
      check('switches: the group off: every palm lets you through', !pixelBlocked(STRUCT_ENTS, group, fa) && !pixelBlocked(STRUCT_ENTS, group, fb));
      const override: CollisionDoc = { groups: { 'palm-coconut': false }, objects: { [a.id]: true } };
      check('switches: an object\'s own setting beats its group', pixelBlocked(STRUCT_ENTS, override, fa) && !pixelBlocked(STRUCT_ENTS, override, fb));
      const reset: CollisionDoc = { groups: { 'palm-coconut': false }, objects: {} };
      check('switches: reset, the tree follows its group again', !pixelBlocked(STRUCT_ENTS, reset, fa) && collisionState(a, reset).source === 'group');
    } else check('switches: found a spot only one palm blocks', false);
  }

  // ---- 7. new objects, mask updates ----------------------------------------------
  {
    const doc = JSON.parse(JSON.stringify(WORLD_DOC)) as WorldDoc;
    doc.collision = { groups: { 'palm-coconut': false } };
    doc.added.push({ id: 'palm-coconut-999', asset: 'palm-coconut', x: 60, y: 60 } as WorldDoc['added'][number]);
    doc.added.push({ id: 'stone-1-999', asset: 'stone-1', x: 70, y: 60 } as WorldDoc['added'][number]);
    const ents = buildStructEnts(doc);
    const np = ents.find((e) => e.id === 'palm-coconut-999')!;
    const ns = ents.find((e) => e.id === 'stone-1-999')!;
    check('new: a new palm inherits its group (off)', !collisionState(np, doc.collision).on && collisionState(np, doc.collision).source === 'group');
    check('new: an object of a group never switched starts on', collisionState(ns, doc.collision).on);
    check('new: a new object gets its mask from its pixels', entMask(np).solid > 0 && entMask(ns).solid > 0, `${entMask(np).solid} / ${entMask(ns).solid} cells`);
    ents.forEach((e) => entMask(e)); // every mask once
    const before = maskBuilds();
    buildStructEnts(doc).forEach((e) => entMask(e)); // a rebuild of the world (an editor change)
    check('new: unchanged art is never re-masked', maskBuilds() === before, `${maskBuilds() - before} rebuilt`);
    const edited = { ...np, sprite: np.sprite.map((r, i) => (i === 0 ? '#' + r.slice(1) : r)) };
    const m2 = entMask(edited);
    check('new: an edited sprite gets a new mask at once', maskBuilds() === before + 1 && m2 !== entMask(np));
  }

  // ---- 7b. custom masks (the Collision Mask Editor) -----------------------------
  {
    const palms = STRUCT_ENTS.filter((e) => e.asset === 'palm-coconut' && !e.rotation);
    const [p, q] = palms;
    const base = autoMask(p);
    const fp = spriteFingerprint(p);
    const probeOn = (e: Ent, cx: number, cy: number): Rect => {
      const k = e.scale ?? 1;
      const x = e.x * TILE_CH + (cx + 0.5) * k;
      const y = e.y * TILE_LN + (cy + 0.5) * k;
      return { x0: x - 0.1 * k, y0: y - 0.1 * k, x1: x + 0.1 * k, y1: y + 0.1 * k };
    };
    let free: { x: number; y: number } | null = null;
    let solid: { x: number; y: number } | null = null;
    for (let y = 3; y < base.h && (!free || !solid); y++)
      for (let x = 0; x < base.w; x++) {
        const bit = base.bits[y * base.w + x];
        if (!bit && !free) free = { x, y };
        if (bit && !solid) solid = { x, y };
      }
    if (!p || !q || !free || !solid) check('custom: found two unrotated palms with a free and a solid cell', false);
    else {
      const start = customFromMask(base, fp);
      check('custom: a first Custom mask starts as the automatic one', fitCustomMask(base, start).bits.every((b, i) => b === base.bits[i]));
      const edit = (cm: CustomMask, c: { x: number; y: number }, v: string): CustomMask => ({
        ...cm,
        rows: cm.rows.map((r, y) => (y === c.y ? r.slice(0, c.x) + v + r.slice(c.x + 1) : r)),
      });
      const cm = edit(edit(start, solid, MASK_FREE), free, MASK_SOLID);
      const doc: CollisionDoc = { masks: { 'palm-coconut': cm } };
      check('modes: auto by default, custom with a mask, off when switched off',
        maskMode(p, undefined) === 'auto' && maskMode(p, doc) === 'custom' && maskMode(p, { ...doc, groups: { 'palm-coconut': false } }) === 'off');
      check('custom: an erased pixel is walkable', pixelBlocked([p], undefined, probeOn(p, solid.x, solid.y)) && !pixelBlocked([p], doc, probeOn(p, solid.x, solid.y)));
      check('custom: a painted pixel collides', !pixelBlocked([p], undefined, probeOn(p, free.x, free.y)) && pixelBlocked([p], doc, probeOn(p, free.x, free.y)));
      check('custom: the asset\'s mask reaches every copy', !pixelBlocked([q], doc, probeOn(q, solid.x, solid.y)) || autoMask(q) !== base);
      const own: CollisionDoc = { ...doc, objectMasks: { [q.id]: start } };
      check('custom: an object\'s own mask beats its asset\'s', pixelBlocked([q], own, probeOn(q, solid.x, solid.y)) && !pixelBlocked([p], own, probeOn(p, solid.x, solid.y)));
      check('custom: the sprite is never touched', p.sprite === STRUCT_ENTS.find((e) => e.id === p.id)!.sprite && autoMask(p) === base);
      check('custom: the fitted mask is cached', entMask(p, doc) === entMask(p, doc));
      check('custom: other assets are untouched', STRUCT_ENTS.filter((e) => e.asset !== 'palm-coconut').every((e) => entMask(e, doc) === entMask(e)));
      // the sprite redrawn, same size: the mask is kept, flagged
      const redrawn = { ...p, sprite: p.sprite.map((r, i) => (i === solid!.y ? r.slice(0, solid!.x) + '@' + r.slice(solid!.x + 1) : r)) };
      check('sprite change: same size, the custom mask is kept as it was', maskStatus(redrawn, cm) === 'changed' && !pixelBlocked([redrawn], doc, probeOn(p, solid.x, solid.y)));
      // the sprite resized: laid on at its anchor, auto beyond it, flagged
      const grown = { ...p, sprite: [...p.sprite, 'X'.repeat(base.w), 'X'.repeat(base.w)] };
      const gm = entMask(grown, doc);
      const gAuto = autoMask(grown);
      check('sprite change: resized is flagged', maskStatus(grown, cm) === 'resized');
      check('sprite change: resized, top-left: the mask where it was, auto in the new rows',
        gm.h === base.h + 2 && gm.bits[solid.y * gm.w + solid.x] === 0 && gm.bits[(base.h + 1) * gm.w] === gAuto.bits[(base.h + 1) * gm.w]);
      const bc = entMask(grown, { masks: { 'palm-coconut': { ...cm, anchor: 'bottom-center' } } });
      check('sprite change: bottom-centre anchor shifts the mask down', bc.bits[(solid.y + 2) * bc.w + solid.x] === 0 && bc.bits[0] === gAuto.bits[0]);
      const reloaded = JSON.parse(JSON.stringify(own)) as CollisionDoc;
      check('custom: masks survive a save and reload', !pixelBlocked([p], reloaded, probeOn(p, solid.x, solid.y)) && pixelBlocked([q], reloaded, probeOn(q, solid.x, solid.y)));
    }
  }

  // ---- 7c. the house: walls stay, terrace and stairs walkable --------------------
  {
    const house = STRUCT_ENTS.find((e) => e.id === 'house');
    if (!house) check('house: on the map', false);
    else {
      const base = autoMask(house);
      const cm = customFromMask(base, spriteFingerprint(house));
      // the terrace (sprite rows 43-48) and its stairs (rows 49-51), between the bushes
      const open = (r0: number, r1: number, c0: number, c1: number) => {
        for (let y = r0; y <= r1; y++) cm.rows[y] = cm.rows[y].slice(0, c0) + MASK_FREE.repeat(c1 - c0 + 1) + cm.rows[y].slice(c1 + 1);
      };
      open(43, 48, 24, 59);
      open(49, 51, 26, 59);
      const doc: CollisionDoc = { masks: { house: cm } };
      const others = STRUCT_ENTS.filter((e) => e.id !== 'house');
      const step = (d: CollisionDoc | undefined, a: { x: number; y: number }, b: { x: number; y: number }) => pixelBlocked(STRUCT_ENTS, d, sweptFeet(a, b.x, b.y));
      // where the stairs meet the ground, below the house
      const hx = Math.round(house.x + 3);
      const below = { x: hx, y: 13 };
      const path = [below, { x: hx, y: 12 }, { x: hx, y: 11 }, { x: hx - 1, y: 11 }, { x: hx + 1, y: 11 }];
      check('house: before, the terrace and stairs block', step(undefined, path[0], path[1]) || step(undefined, path[1], path[2]));
      let ok = !pixelBlocked(STRUCT_ENTS, doc, feetRect(below.x, below.y));
      const walked: string[] = [];
      for (let i = 1; i < path.length; i++) {
        const prev = i === 4 ? path[2] : path[i - 1];
        const blockedHere = step(doc, prev, path[i]);
        walked.push(`${path[i].x},${path[i].y}${blockedHere ? '✗' : '✓'}`);
        ok &&= !blockedHere;
      }
      check('house: up the stairs, onto the terrace and across it', ok, walked.join(' '));
      check('house: the wall above the terrace still blocks', step(doc, path[2], { x: hx, y: 10 }));
      check('house: the bushes / sides beside the terrace still block', step(doc, { x: hx - 1, y: 11 }, { x: hx - 2, y: 11 }) && step(doc, { x: hx + 1, y: 11 }, { x: hx + 2, y: 11 }));
      // nothing else changed: every feet spot away from the house blocks as before
      const hb = spriteBounds(house);
      let diff = 0;
      let n = 0;
      for (let y = 0; y < 140; y++)
        for (let x = 0; x < 128; x++) {
          const f = feetRect(x, y);
          if (f.x1 > hb.x0 && f.x0 < hb.x1 && f.y1 > hb.y0 && f.y0 < hb.y1) continue;
          n++;
          if (pixelBlocked(STRUCT_ENTS, doc, f) !== pixelBlocked(STRUCT_ENTS, undefined, f)) diff++;
        }
      check('house: other objects and the cliffs collide exactly as before', diff === 0, `${n} spots compared`);
      check('house: the other objects keep their masks', others.every((e) => entMask(e, doc) === entMask(e)));
      const m = entMask(house, doc);
      check('house: only terrace and stairs changed', m.solid < base.solid && m.bits.every((b, i) => b === base.bits[i] || (Math.floor(i / base.w) >= 43)), `${base.solid} → ${m.solid} solid px`);
    }
  }

  // ---- 8. save and reload -----------------------------------------------------------
  {
    const doc = JSON.parse(JSON.stringify(WORLD_DOC)) as WorldDoc;
    const palm = STRUCT_ENTS.find((e) => e.asset === 'palm-coconut')!;
    doc.collision = { groups: { 'bush-simple': false }, objects: { [palm.id]: false } };
    const reloaded = JSON.parse(JSON.stringify(doc)) as WorldDoc;
    const ents = buildStructEnts(reloaded);
    const same = ents.every((e) => collisionState(e, reloaded.collision).on === collisionState(e, doc.collision).on);
    check('save: settings survive a save and reload', same && !collisionState(palm, reloaded.collision).on);
  }

  // ---- 9. performance -----------------------------------------------------------------
  {
    const ents = STRUCT_ENTS;
    const N = 20000;
    let hits = 0;
    const t0 = performance.now();
    for (let i = 0; i < N; i++) {
      const x = (i * 7) % 120;
      const y = (i * 13) % 135;
      if (pixelBlocked(ents, WORLD_DOC.collision, sweptFeet({ x, y }, x, y + 1))) hits++;
    }
    const us = ((performance.now() - t0) * 1000) / N;
    // a held key tests well under a hundred positions per step (the slide's look-ahead)
    check('perf: one step test is cheap', us < 60, `${us.toFixed(1)} µs per test over ${ents.length} objects, ${hits} blocked`);
  }

  // ---- 10. the map as it is ---------------------------------------------------------------
  {
    const blockedTiles = (doc: CollisionDoc | undefined) => {
      let n = 0;
      for (let y = 0; y < 140; y++) for (let x = 0; x < 128; x++) if (pixelBlocked(STRUCT_ENTS, doc, feetRect(x, y))) n++;
      return n;
    };
    const objs = STRUCT_ENTS.filter((e) => e.kind !== 'hotspot' && e.kind !== 'cat' && e.kind !== 'blocker');
    const on = objs.filter((e) => collisionState(e, WORLD_DOC.collision).on).length;
    console.log(`info  map: ${objs.length} objects, ${on} collide by default; ${blockedTiles(WORLD_DOC.collision)} feet spots blocked`);
    console.log(`info  tiles are ${TILE_CH}ch x ${TILE_LN} lines`);
  }

  // ---- 11. the garden: its fence in single pieces, its slots ------------------------------
  {
    const pieces = STRUCT_ENTS.filter((e) => e.asset?.startsWith('garden-fence-'));
    const slots = STRUCT_ENTS.filter((e) => e.asset === 'garden-slot');
    const plot = gardenFromPlaced(STRUCT_ENTS, slotsOf(STRUCT_ENTS));
    const { x0, y0, x1, y1 } = plot.rect;
    check('garden: the fence is placed as single pieces, the baked bed is gone', pieces.length === 20 && !STRUCT_ENTS.some((e) => e.id === 'garden-bed'), `${pieces.length} pieces`);
    check('garden: every piece collides by default', pieces.every((e) => collisionState(e, WORLD_DOC.collision).on));
    check('garden: the plot is the pieces\' box, the entrance the gap in the near row', x0 === 24 && y0 === 20 && x1 === 32 && y1 === 25 && plot.door.c0 === 27 && plot.door.c1 === 29, `rect ${x0},${y0}-${x1},${y1}, door ${plot.door.c0}-${plot.door.c1}`);
    const mid = Math.floor(PLAYER_T.wT / 2);
    // from inside, walking south (right below the garden the terraces' rock
    // face begins, so the way out ends there)
    const doorX = Math.round((plot.door.c0 + plot.door.c1) / 2);
    const start = (tx: number) => ({ x: tx - mid, y: y0 + 2 - PLAYER_T.hT + 1 });
    const feetBottom = (p: { x: number; y: number }) => feetRect(p.x, p.y).y1;
    const outNear = hold(STRUCT_ENTS, start(doorX), 0, 1, 12, WORLD_DOC.collision);
    check('garden: the near entrance can be walked through', feetBottom(outNear) > (y1 + 1) * TILE_LN, `feet bottom ${feetBottom(outNear).toFixed(1)}, past the near row at ${(y1 + 1) * TILE_LN}`);
    const atRail = hold(STRUCT_ENTS, start(x0 + 2), 0, 1, 12, WORLD_DOC.collision);
    check('garden: the pickets stop the feet', feetBottom(atRail) <= y1 * TILE_LN + 1, `feet bottom ${feetBottom(atRail).toFixed(1)}, near row from ${y1 * TILE_LN}`);
    // inside, walking west into the side
    const inside = { x: x0 + 2, y: y0 + 2 - PLAYER_T.hT + 2 };
    const atSide = hold(STRUCT_ENTS, inside, -1, 0, 8, WORLD_DOC.collision);
    check('garden: the side stops the feet', feetRect(atSide.x, atSide.y).x0 > x0 * TILE_CH + 1, `feet x ${feetRect(atSide.x, atSide.y).x0.toFixed(1)}`);
    // the far entrance from inside, walking north
    const outFar = hold(STRUCT_ENTS, { x: doorX - mid, y: y0 + 3 - PLAYER_T.hT + 1 }, 0, -1, 10, WORLD_DOC.collision);
    check('garden: the far entrance can be walked through', feetRect(outFar.x, outFar.y).y1 <= y0 * TILE_LN, `feet bottom ${feetRect(outFar.x, outFar.y).y1.toFixed(1)}`);
    // the grass foot below a piece
    const rail = pieces.find((e) => e.y === y1 && e.asset === 'garden-fence-rail')!;
    const fy = (rail.y + 1) * TILE_LN;
    check('garden: a piece\'s grass foot never collides', !pixelBlocked([rail], undefined, { x0: rail.x * TILE_CH + 0.1, y0: fy + 0.05, x1: (rail.x + 1) * TILE_CH - 0.1, y1: fy + 0.6 }));
    const s0 = slots[0];
    check('garden: a slot is walkable', !!s0 && !pixelBlocked(slots, WORLD_DOC.collision, feetRect(s0.x - mid, s0.y - PLAYER_T.hT + 1)));
  }

  // the pier: its boards carry the player over the water, its art never blocks
  {
    const pier = STRUCT_ENTS.find((e) => piersOf([e]).length)!;
    const { deck, legs } = piersOf([pier])[0];
    // where the feet come to stand, for every tile round the pier
    const spots: Rect[] = [];
    for (let y = Math.floor(deck.y0 / TILE_LN) - 5; y <= deck.y1 / TILE_LN + 2; y++)
      for (let x = Math.floor(deck.x0 / TILE_CH) - 2; x <= deck.x1 / TILE_CH + 3; x++) {
        const n = footNudge(STRUCT_ENTS, x, y);
        const f = feetRect(x, y);
        if (n && !pixelBlocked(STRUCT_ENTS, WORLD_DOC.collision, f)) spots.push({ x0: f.x0 + n.x, x1: f.x1 + n.x, y0: f.y0 + n.y, y1: f.y1 + n.y });
      }
    const on = spots.filter((r) => r.x1 > deck.x0 + 5 && r.y1 > deck.y0 && r.y0 < deck.y1);
    const edge = (v: number, want: number, eps: number) => Math.abs(v - want) <= eps;
    check('pier: its boards are walkable to their very edges', edge(Math.max(...on.map((r) => r.x1)), deck.x1, 0.5) && edge(Math.min(...on.map((r) => r.y0)), deck.y0, 0.1) && edge(Math.max(...on.map((r) => r.y1)), deck.y1, 0.1));
    check('pier: no walking off it into the sea', on.length > 20 && on.every((r) => r.x1 <= deck.x1 + 1e-3 && r.y0 >= deck.y0 - 1e-3 && r.y1 <= deck.y1 + 1e-3));
    check('pier: its front posts are cut out to draw over the player', (pierFront(pier)?.bg ?? []).filter((l) => /[^.]/.test(l)).length === 30); // 3 posts x 10 px
    check('pier: its posts are within its picture', legs.length === 6 && legs.every((l) => l.x > deck.x0 && l.x < deck.x1));
    check('pier: a boat cannot pass through it', pierHitsRect(STRUCT_ENTS, deck) && !pierHitsRect(STRUCT_ENTS, { ...deck, x0: deck.x1 + 8, x1: deck.x1 + 20 }));
  }

  // walking (src/walk.ts): the game's own steps, on the real map
  {
    const g: Ground = { ents: STRUCT_ENTS, doc: WORLD_DOC.collision, wall: () => false };
    const walk = (p: Pos, dx: number, dy: number, n: number) => {
      const hold: Hold = { dx, dy, side: 0, axis: null };
      const way = [p];
      for (let i = 0; i < n; i++) way.push(...walkStep(g, way[way.length - 1], dx, dy, hold).path);
      return way;
    };
    const last = (w: Pos[]) => w[w.length - 1];
    const near = (p: Pos, dx: number, dy: number) => !canStand(g, { x: p.x + dx * 0.1, y: p.y + dy * 0.06 });
    const free = walk({ x: 200, y: 100 }, 1, 0, 1);
    check('walk: a free step is one tile long', Math.abs(last(free).x - 200 - TILE_CH) < 1e-6 && last(free).y === 100);
    // the house's steps
    const house = STRUCT_ENTS.find((e) => e.kind === 'house')!;
    const step0 = { x: Math.round(house.x + 3.1) * TILE_CH, y: 24 };
    const r = last(walk(step0, 1, 0, 6)), l = last(walk(step0, -1, 0, 6));
    check('walk: up to the post on both sides of the house steps, and still there', near(r, 1, 0) && near(l, -1, 0) && r.y === step0.y && l.y === step0.y, `shoes ${(l.x + PLAYER_FEET.x0).toFixed(2)} to ${(r.x + PLAYER_FEET.x1).toFixed(2)} ch`);
    const up = last(walk(r, 1, -1, 8));
    check('walk: right and up from there leads along the post onto the terrace', up.y < r.y - 2 && near(up, 0, -1), `lines ${r.y} to ${up.y.toFixed(2)}`);
    // the beach, one key held: down the squares of the water's edge, always at it
    const beach = walk(last(walk({ x: 188, y: 92 }, 1, 0, 3)), 1, 0, 10);
    const inside = beach.every((p) => canStand(g, p));
    const at = beach.filter((p) => near(p, 1, 0) || near(p, 0, -1) || near(p, 1, -1)).length;
    check('walk: along the beach the shoes follow its pixel squares', inside && last(beach).x > beach[0].x + 12 && last(beach).y > beach[0].y + 4 && at > beach.length * 0.8, `${at} of ${beach.length} corners at the water, ${beach[0].x.toFixed(1)},${beach[0].y.toFixed(1)} to ${last(beach).x.toFixed(1)},${last(beach).y.toFixed(1)}`);
    // the game walks a tenth of a tile at a time: the same places
    const small = (p: Pos, dx: number, dy: number, n: number) => {
      const hold: Hold = { dx, dy, side: 0, axis: null };
      const way = [p];
      for (let i = 0; i < n * 10; i++) way.push(...walkStep(g, way[way.length - 1], dx, dy, hold, FRAME_PARTS).path);
      return way;
    };
    const apart = (a: Pos, b: Pos) => Math.hypot(a.x - b.x, a.y - b.y);
    let worst = 0;
    for (const [p, dx, dy, n] of [[{ x: 200, y: 100 }, 1, 0, 1], [step0, 1, 0, 6], [step0, -1, 0, 6], [r, 1, -1, 8], [last(walk({ x: 188, y: 92 }, 1, 0, 3)), 1, 0, 10]] as [Pos, number, number, number][])
      worst = Math.max(worst, apart(last(walk(p, dx, dy, n)), last(small(p, dx, dy, n))));
    check('walk: in small parts it leads to the same places', worst < 1, `${worst.toFixed(3)} ch apart at most`);
    check('walk: in small parts never into the water', small({ x: 188, y: 92 }, 1, 0, 13).every((p) => canStand(g, p)));
    // drawn along the way: exactly as far as asked, to the end and no further
    const way = small({ x: 200, y: 100 }, 1, 0, 3);
    const cut = along(way, 1.23);
    check('walk: along a way by the length asked', Math.abs(wayLength(way) - wayLength(cut) - 1.23) < 1e-6 && along(way, 99).length === 1 && apart(along(way, 99)[0], last(way)) < 1e-9);
    // anywhere: never into anything
    let seed = 5, bad = 0, steps = 0;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (const s of [{ x: 200, y: 100 }, { x: 136, y: 28 }, { x: 120, y: 60 }, { x: 76, y: 84 }, { x: 248, y: 104 }]) {
      let p: Pos = s;
      for (let i = 0; i < 60; i++) {
        const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]][rnd(8)];
        const w = i % 2 ? small(p, dx, dy, 4) : walk(p, dx, dy, 4);
        steps += 4;
        if (canStand(g, p)) bad += w.filter((q) => !canStand(g, q)).length;
        p = last(w);
      }
    }
    check('walk: never into an object or the water', !bad, `${steps} steps`);
  }

  // the beach: the feet reach the sand's last squares, and never the water
  {
    const f = terrainField();
    let dry = true, stand = 0, edge = 0;
    for (let y = 40; y < 62; y++)
      for (let x = 44; x < 60; x++) {
        const n = footNudge([], x, y);
        if (!n) continue;
        stand++;
        const r = feetRect(x, y);
        const k = f.bgH / GROUND_H;
        for (let by = Math.floor((r.y0 + n.y) * k + 1e-6); by <= Math.ceil((r.y1 + n.y) * k - 1e-6) - 1; by++)
          for (let bx = Math.floor(r.x0 + n.x + 1e-6); bx <= Math.ceil(r.x1 + n.x - 1e-6) - 1; bx++) {
            if (f.blockWater[by * f.bgW + bx]) dry = false;
            if (f.blockWater[by * f.bgW + bx + 1] && !f.blockWater[by * f.bgW + bx]) edge++;
          }
      }
    check('beach: the feet never stand in the water', dry && stand > 100, `${stand} spots`);
    check('beach: they reach the last square before it', edge > 5 && f.kind.includes(KIND_SAND), `${edge} at the edge`);
  }

  console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
  return failed;
}
