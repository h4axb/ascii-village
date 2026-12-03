// ---------------------------------------------------------------------------
// BUILD-TIME — bake the date palm into src/data/palm.json
//
//   node scripts/build-palm.mjs [--cols 48] [--rows 45] [--seed 9] [--ascii]
//   node scripts/build-palm.mjs --shape canary [--rows 69] [--seed 9] [--out file]
//   node scripts/build-palm.mjs --shape chibi [--rows 32] [--style veins|dots] [--colors game|ref] [--out file]
//
// --shape chibi: the broad-leaf cartoon palm (scripts/lib/palm-chibi.mjs),
// between the player and the house in size, scale 1/3.
//
// --shape canary: the fountain-crown Canary date palm (scripts/lib/palm-canary.mjs),
// chibi proportions, meant for scale 1/3 (3 glyphs per character cell).
//
// Offline and deterministic (no model call, unlike the other two build scripts)
// — the seed alone decides the tree, so re-running with the same flags gives a
// byte-identical file. Re-roll the look with --seed, resize with --cols/--rows,
// or swap the ambiguous-width glyphs for an ASCII ramp with --ascii.
//
// Defaults are 88x82 (-> 57x44 chars, drawn at PALM_SCALE 0.25: denser glyphs,
// same size in the world as the earlier 48x45 bake at 0.47). Before that:
// 48x45 (-> 31x23 chars cropped, 8x12 tiles in-game): the size
// the tree had been at, confirmed against `place-palms.mjs` output recorded
// earlier in this session. A plain rebake with no flags had silently drifted
// this back up to a since-abandoned 64x60 (-> 41x32, 11x16 tiles) at some
// point; if you deliberately want that bigger tree back, pass the size
// explicitly rather than relying on the defaults.
// ---------------------------------------------------------------------------

import { writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { buildModel, parseLeaves, render, crop, toSprite, toSolidMask, toAnim, toBunch, PALETTE as BASE_PALETTE } from './lib/palm.mjs';
import { buildCanaryModel, CANARY_PALETTE } from './lib/palm-canary.mjs';
import { buildChibiModel, CHIBI_PALETTES } from './lib/palm-chibi.mjs';

const arg = (name, dflt) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? Number(process.argv[i + 1]) : dflt;
};
const cols = arg('cols', 88);
const rows = arg('rows', 82);
const seed = arg('seed', 9);
const ascii = process.argv.includes('--ascii');
const shapeAt = process.argv.indexOf('--shape');
const shape = shapeAt >= 0 ? process.argv[shapeAt + 1] : 'classic';
const outAt = process.argv.indexOf('--out');
const outFile = outAt >= 0 ? process.argv[outAt + 1] : null;
const strArg = (name, dflt) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
};
const style = strArg('style', 'veins');
const colorway = strArg('colors', 'game');
const PALETTE = { ...BASE_PALETTE, ...(shape === 'chibi' ? CHIBI_PALETTES[colorway] : CANARY_PALETTE) };

const model =
  shape === 'chibi'
    ? buildChibiModel({ rows: arg('rows', 32), seed, style, colors: colorway })
    : shape === 'canary'
      ? buildCanaryModel({ rows: arg('rows', 69), seed })
      : buildModel({ cols, rows, seed, ascii, crown: strArg('crown', 'classic'), fronds: arg('fronds', 7), drip: arg('drip', 3),
          leaves: strArg('crown', 'classic') === 'ref' ? parseLeaves(readFileSync(new URL('./data/palm-leaves-ref.txt', import.meta.url), 'utf8')) : null,
          leafScale: arg('leafscale', 1.4) });
const { grid, dx, dy } = crop(render(model, ascii));
const { sprite, colors } = toSprite(grid);
// Per request: the crown's leaves don't block movement, only the trunk and
// the hanging date bundles (fruit) do — see toSolidMask()/render() in
// lib/palm.mjs and entityBlocksTile in world.ts, which reads this instead
// of `sprite` for any entity that ships one.
const solid = toSolidMask(grid);

// The trunk's column range, in the CROPPED sprite's own coordinates. Baked
// for reference/debugging — the actual collision box is `solid` above now,
// not this rectangle (an earlier version of the game used a trunk-only
// collision box; world.ts moved to the precise per-glyph `solid` mask).
const trunk = { x0: model.trunk.x0 - dx, x1: model.trunk.x1 - dx };

// what the runtime needs to redraw frames itself (sway, flicker, falling dates)
const anim = toAnim(model, { dx, dy, w: sprite[0].length, h: sprite.length }, ascii);

// the collectible: one bundle, exactly as the animation drops it
const bunch = toBunch(model, 0, ascii);

// only ship palette entries the grids actually use
const used = new Set(
  [...colors, ...anim.baseColors, ...bunch.colors].flatMap((r) => [...r]).filter((k) => k !== '.'),
);
const palette = Object.fromEntries(Object.entries(PALETTE).filter(([k]) => used.has(k)));

const out = { generated: shape === 'chibi' ? { shape, rows: model.rows, seed, style, colors: colorway, scale: 1 / 3 } : shape === 'canary' ? { shape, rows: model.rows, seed, scale: 1 / 3 } : { cols, rows, seed, ascii, ...(strArg('crown', 'classic') === 'pixel' ? { crown: 'pixel', fronds: arg('fronds', 7), drip: arg('drip', 3) } : {}),
      ...(strArg('crown', 'classic') === 'ref' ? { crown: 'ref', leaves: 'scripts/data/palm-leaves-ref.txt', leafScale: arg('leafscale', 1.4) } : {}) }, trunk, palette, sprite, colors, solid, bunch, anim };
const json = JSON.stringify(out, null, 2);
await writeFile(outFile ?? new URL('../src/data/palm.json', import.meta.url), json);

const w = sprite[0].length;
const solidCells = solid.reduce((n, r) => n + [...r].filter((c) => c !== ' ').length, 0);
console.log(
  `Wrote ${outFile ?? 'src/data/palm.json'} — ${w}x${sprite.length} chars ` +
    `= ${Math.ceil(w / 4)}x${Math.ceil(sprite.length / 2)} tiles, ` +
    `trunk cols ${trunk.x0}-${trunk.x1}, ${Object.keys(palette).length} palette keys, ` +
    `${anim.fronds.length} animated fronds, ${anim.bundles.length} date bundles, ` +
    `bunch ${bunch.sprite[0].length}x${bunch.sprite.length}, ${solidCells} solid (trunk+fruit) cells, ` +
    `${(json.length / 1024).toFixed(1)}kB` +
    (ascii ? ', ASCII ramp' : ''),
);
