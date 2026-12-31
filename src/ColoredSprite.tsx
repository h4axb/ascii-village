// Renders an ASCII sprite with optional PER-REGION colour ("paint by number").
// Given a `colors` grid + `palette` (from the LLM craft pipeline), each glyph is
// coloured by its palette key; cells marked '.' (or with no/invalid key) fall
// back to the base `color`. With no colour data it's just a mono <pre>, so it's
// a drop-in replacement for `<pre style={{ color }}>{sprite.join('\n')}</pre>`.
import React from 'react';
import type { Pose } from './envReact';
import { hideOffscreen } from './offscreen';
import { type AssetLook, type CellRect, simplifyStructure, patchNoise, cellHash, materialOf, materialGlyph, glyphTone } from './artDirection';

// The four crafting "finish" effects a player's prompt can imply (see
// craft/spec.ts's textureModifierFor, derived from the SAME finish
// vocabulary — shiny/glowing/metallic/matte — parseSpec already extracts).
// 'matte' (and anything unmapped) is the default: no CSS effect at all.
export type TextureModifier = 'shiny' | 'neon' | 'metallic' | 'matte';

// Glyphs eligible for the shiny highlight — small, deliberately generic
// "glint" characters rather than anything structural, so the effect reads as
// a light catching an edge, not a random colour swap. Plain ASCII, so no
// width-safety concern.
const SHINY_GLINTS = new Set(['*', "'"]);
const SHINY_HEX = '#ffffff';

function hexToRgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
// A darkened version of a cell's OWN colour, used as that cell's background
// in `solidCells` mode — see the Props.solidCells comment for why this (not
// a single flat colour) is what makes each cell's backing automatically
// belong to its own region (hair backing is dark hair-red, shirt backing is
// dark shirt-white, etc.) without this component having to know what body
// part any given cell is.
export function darken(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  const d = (v: number) => Math.max(0, Math.round(v * (1 - factor)));
  return `#${d(r).toString(16).padStart(2, '0')}${d(g).toString(16).padStart(2, '0')}${d(b).toString(16).padStart(2, '0')}`;
}
// Matches docs/character-sprite-parts's own is_warm_brown eye predicate
// (same repo, same convention) — used by `eyeRow` below to find the
// intentionally-empty-looking eye cells within a known row by their colour,
// rather than by hand-picked coordinates.
export function isWarmBrown(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  return r - g >= 40 && r - g <= 90 && g - b >= 5 && g - b <= 40 && r < 220;
}
const EYE_BG = '#4A3028';

// A big single glyph drawn over a sprite, centred on cell (x, y), `s` sprite
// rows tall, in palette colour `c` — fruit that should read at a glance
// (bigger and fewer than the sprite's own glyphs).
export interface Overlay {
  x: number;
  y: number;
  ch: string;
  c: string;
  s: number;
  r?: number; // rotation in degrees (clockwise)
  // keep only the part inside this circle: centre (cx, cy) and radius r in
  // the sprite's em, relative to the glyph's centre (a coconut's eye cut
  // along the coconut's own rim)
  clip?: [number, number, number];
  g?: number; // the fruit this glyph belongs to (falls as one on a shake)
  z?: number; // -1: behind the sprite's own cells (e.g. a fruit behind the leaves)
  cl?: string; // its colour once the fruit has fallen
  // a stroked arc instead of a glyph (canvas only, see renderSolid): from
  // arc[0] to arc[1] degrees (0 = right, clockwise), diameter s lines, line
  // width w lines, round ends — e.g. the bridge of Mitchy's glasses
  arc?: [number, number];
  w?: number;
  // a stroked straight bar instead of a glyph (canvas only): s lines long,
  // `bar` lines wide, round ends, turned by r about its centre (o.x, o.y)
  bar?: number;
}
function overlayNodes(overlay: Overlay[] | undefined, palette: Record<string, string> | undefined): React.ReactNode {
  if (!overlay?.length) return null;
  // one cell is 0.6em wide and 1em tall at the sprite's own font size
  // (arcs and bars are canvas-only: SolidSpriteCanvas draws them)
  return overlay.filter((o) => !o.arc && !o.bar).map((o, i) => (
    // the outer span is placed in the sprite's own em (its font size), the
    // inner one carries the big glyph's size — em on one element would mean
    // the glyph's own size for both
    <span
      key={'ov' + i}
      aria-hidden
      style={{ position: 'absolute', left: `${(o.x + 0.5) * 0.6}em`, top: `${o.y + 0.5}em`, width: 0, height: 0, pointerEvents: 'none', zIndex: o.z }}
    >
      <span
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transform: `translate(-50%, -50%)${o.r ? ` rotate(${o.r}deg)` : ''}`,
          fontSize: `${o.s}em`,
          lineHeight: 1,
          color: palette?.[o.c] ?? o.c,
          ...(o.clip
            ? { clipPath: `circle(${o.clip[2] / o.s}em at calc(50% + ${o.clip[0] / o.s}em) calc(50% + ${o.clip[1] / o.s}em))` }
            : {}),
        }}
      >
        {o.ch}
      </span>
    </span>
  ));
}

interface Props {
  sprite: string[];
  colors?: string[]; // same shape as sprite; each cell a palette key or '.'
  // optional, same shape: each cell's own background colour (a palette key;
  // '.' = the usual darkened backing). Solid cells only; a cell with a
  // background and no glyph is a plain coloured square.
  bg?: string[];
  overlay?: Overlay[];
  palette?: Record<string, string>; // key → hex
  color?: string; // base colour for uncoloured cells / mono sprites
  className?: string;
  style?: React.CSSProperties;
  // One <span> per glyph instead of one per colour run. Costs far more DOM, so
  // it is opt-in — but it lets CSS pin every glyph to exactly one cell width,
  // which is the only way to use characters the font renders double-width
  // without the row shearing. See the .ent.pond rule in styles.css.
  perCell?: boolean;
  // Per-cell OPAQUE backgrounds (a darkened version of each cell's own
  // colour), so occupied cells read as a solid sprite instead of letting
  // whatever's behind them (terrain, another entity) show through. Only
  // genuinely empty (' ', uncoloured) cells stay transparent. Deliberately
  // opt-in and currently only used by the player (see .player-sprite in
  // App.tsx) — this is NOT the same thing as `color`/`perCell`, and applying
  // it to every sprite in the game would change how everything looks, not
  // just fix the one reported case.
  solidCells?: boolean;
  // With `solidCells`, the row (0-indexed into `sprite`) to scan for the
  // player's eye cells: any cell in this row whose resolved colour is
  // "warm brown" (isWarmBrown above) gets forced to an opaque dark-brown
  // background with NO glyph drawn, instead of the normal own-colour
  // backing — the eyes are represented by colour+absence-of-visible-ink at
  // this render scale, not by an actually-empty sprite cell, so they'd
  // otherwise get the same (wrong) treatment as a real gap. Omit for sprites/
  // frames where the eye row hasn't been verified (e.g. walk-cycle frames
  // with different crop/padding — see docs/character-sprite-parts/README.md).
  eyeRow?: number;
  // further eye cells ("x,y" keys, space-separated): a walk frame's (playerEyes.ts)
  eyes?: string;
  // palette keys whose glyphs sway left and right (solidCells only): the
  // glyph moves, its cell's backing stays, so no gap opens
  sway?: string;
  // palette keys drawn without a backing (solidCells only): the ground shows
  // between those glyphs, so an edge melts into it
  blend?: string;
  onClick?: (e: React.MouseEvent) => void;
  onMouseEnter?: (e: React.MouseEvent) => void;
  onMouseLeave?: (e: React.MouseEvent) => void;
  // Crafted-item visual finish. 'shiny' forces per-glyph rendering (like
  // perCell) so the glint characters can be individually forced bright white;
  // 'neon'/'metallic' are pure CSS (text-shadow / grayscale filter, see
  // styles.css) added as a class — no rendering-path change needed for them.
  texture?: TextureModifier;
}

function ColoredSpriteImpl({
  sprite,
  colors,
  bg,
  overlay,
  palette,
  color,
  className,
  style,
  perCell,
  solidCells,
  eyeRow,
  eyes,
  sway,
  blend,
  onClick,
  onMouseEnter,
  onMouseLeave,
  texture,
}: Props) {
  // a single-colour sprite (a craft without a palette) still gets its
  // per-cell backing: its colour as a one-key palette
  if (solidCells && !(colors && palette && Object.keys(palette).length) && color) {
    palette = { a: color };
    colors = sprite.map((l) => l.replace(/[^ ]/g, 'a'));
  }
  const hasColour = !!colors && !!palette && Object.keys(palette).length > 0;
  const preStyle: React.CSSProperties = color ? { color, ...style } : { ...style };
  // overlay glyphs behind the cells (z -1) stay inside this sprite
  if (overlay?.length) preStyle.isolation = 'isolate';
  const texClass = texture && texture !== 'matte' ? ` tex-${texture}` : '';
  const fullClassName = (className ?? '') + texClass;

  // SOLID CELLS: every OCCUPIED cell gets an opaque background (a darkened
  // version of its own colour) so the terrain/whatever's behind it can't
  // show through — only genuinely empty cells stay transparent. The eye row
  // (if given) gets a fixed dark-brown background with no glyph instead,
  // since those cells are visually "empty" (a tiny low-contrast dot at this
  // render scale) but still belong to the character — see the Props comment.
  if (solidCells && hasColour) {
    return (
      <pre className={fullClassName} style={preStyle} onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
        {sprite.map((line, y) => {
          const crow = colors![y] ?? '';
          const isEyeRow = eyeRow === y;
          const eyeSet = eyes ? new Set(eyes.split(' ')) : null;
          const cells: React.ReactNode[] = [];
          let gap = '';
          for (let x = 0; x < line.length; x++) {
            const ch = line[x];
            const key = crow[x];
            const hex = key ? palette![key] : undefined;
            const bk = bg?.[y]?.[x];
            const bgHex = bk && bk !== '.' ? palette![bk] : undefined;
            const eyeHere = (isEyeRow && !!hex && isWarmBrown(hex)) || !!eyeSet?.has(`${x},${y}`);
            if (ch === ' ' && !eyeHere && bgHex) {
              if (gap) {
                cells.push(gap);
                gap = '';
              }
              cells.push(
                <span key={x} style={{ background: bgHex }}>
                  {' '}
                </span>,
              );
              continue;
            }
            if (ch === ' ' && !eyeHere) {
              gap += ' ';
              continue;
            }
            if (gap) {
              cells.push(gap);
              gap = '';
            }
            if (eyeHere) {
              cells.push(
                <span key={x} style={{ background: EYE_BG }}>
                  {' '}
                </span>,
              );
              continue;
            }
            cells.push(
              <span key={x} style={hex ? (blend && key && blend.includes(key) ? { color: hex } : { color: hex, background: bgHex ?? darken(hex, 0.55) }) : undefined}>
                {ch}
              </span>,
            );
          }
          if (gap) cells.push(gap);
          return (
            <React.Fragment key={y}>
              {cells}
              {y < sprite.length - 1 ? '\n' : ''}
            </React.Fragment>
          );
        })}
        {overlayNodes(overlay, palette)}
      </pre>
    );
  }

  // SHINY: always per-glyph, whether or not the sprite has its own colour
  // data, so the glint override can win over both a palette colour and the
  // plain base colour. Everything else here mirrors the perCell branch below.
  if (texture === 'shiny') {
    return (
      <pre className={fullClassName} style={preStyle} onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
        {sprite.map((line, y) => {
          const crow = colors?.[y] ?? '';
          const cells: React.ReactNode[] = [];
          let gap = '';
          for (let x = 0; x < line.length; x++) {
            const ch = line[x];
            if (ch === ' ') {
              gap += ch;
              continue;
            }
            if (gap) {
              cells.push(gap);
              gap = '';
            }
            const glint = SHINY_GLINTS.has(ch);
            const hex = glint ? SHINY_HEX : palette?.[crow[x]];
            cells.push(
              <span key={x} style={hex ? { color: hex } : undefined}>
                {ch}
              </span>,
            );
          }
          if (gap) cells.push(gap);
          return (
            <React.Fragment key={y}>
              {cells}
              {y < sprite.length - 1 ? '\n' : ''}
            </React.Fragment>
          );
        })}
      </pre>
    );
  }

  // no colour data → plain mono sprite (identical to the old render path)
  if (!hasColour) {
    return (
      <pre className={fullClassName} style={preStyle} onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
        {sprite.join('\n')}
        {/* a sprite drawn only by its big glyphs (a fallen coconut) */}
        {overlayNodes(overlay, palette)}
      </pre>
    );
  }

  // PER-CELL: every glyph gets its own span so CSS can force it into a
  // one-cell box. Blank cells stay plain text — a space is single-width in any
  // monospace font, so it needs no pinning and would only add DOM.
  if (perCell) {
    return (
      <pre className={fullClassName} style={preStyle} onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
        {sprite.map((line, y) => {
          const crow = colors![y] ?? '';
          const cells: React.ReactNode[] = [];
          let gap = '';
          for (let x = 0; x < line.length; x++) {
            const ch = line[x];
            if (ch === ' ') {
              gap += ch;
              continue;
            }
            if (gap) {
              cells.push(gap);
              gap = '';
            }
            const hex = palette![crow[x]];
            cells.push(
              <span key={x} style={hex ? { color: hex } : undefined}>
                {ch}
              </span>,
            );
          }
          if (gap) cells.push(gap);
          return (
            <React.Fragment key={y}>
              {cells}
              {y < sprite.length - 1 ? '\n' : ''}
            </React.Fragment>
          );
        })}
      </pre>
    );
  }

  // group each row into runs of the same effective colour → one <span> per run,
  // so a full sprite is only a handful of spans, not one per character
  const rows: React.ReactNode[] = [];
  for (let y = 0; y < sprite.length; y++) {
    const line = sprite[y];
    const crow = colors![y] ?? '';
    const spans: React.ReactNode[] = [];
    let run = '';
    let runHex: string | undefined;
    let sk = 0;
    const flush = () => {
      if (!run) return;
      spans.push(
        runHex ? (
          <span key={sk++} style={{ color: runHex }}>
            {run}
          </span>
        ) : (
          run
        ),
      );
      run = '';
    };
    for (let x = 0; x < line.length; x++) {
      const ch = line[x];
      const key = crow[x];
      const hex = ch !== ' ' && key ? palette![key] : undefined; // spaces never coloured
      if (hex !== runHex) {
        flush();
        runHex = hex;
      }
      run += ch;
    }
    flush();
    rows.push(
      <React.Fragment key={y}>
        {spans}
        {y < sprite.length - 1 ? '\n' : ''}
      </React.Fragment>,
    );
  }

  return (
    <pre className={fullClassName} style={preStyle} onClick={onClick} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
      {rows}
      {overlayNodes(overlay, palette)}
    </pre>
  );
}

// Shallow-compares `style`'s own VALUES rather than its reference — callers
// (App.tsx's world-entity map, most of all) rebuild `style={{ left, top,
// zIndex, ... }}` as a fresh object literal every render, so a plain
// React.memo would see "changed" every time regardless of whether the
// numbers inside actually moved. This is what makes memoizing worthwhile at
// all: for an entity whose data hasn't changed (the common case — `ents` in
// App.tsx is itself memoized and doesn't depend on player position), every
// value in here comes out identical even though the wrapping object is new.
export function styleEqual(a?: React.CSSProperties, b?: React.CSSProperties): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const aKeys = Object.keys(a) as (keyof React.CSSProperties)[];
  const bKeys = Object.keys(b) as (keyof React.CSSProperties)[];
  if (aKeys.length !== bKeys.length) return false;
  for (const k of aKeys) {
    if (a[k] !== b[k]) return false;
  }
  return true;
}

// onClick/onMouseEnter/onMouseLeave: callers build these as fresh closures
// every render, but each one only closes over that entity's own stable id
// and calls a stable outer setter, so a new closure behaves exactly like the
// one already mounted — comparing identity would defeat the memo. What DOES
// matter is whether a handler exists at all: App passes `undefined` while an
// entity is out of interaction range and a handler once the player walks up
// to it. Ignoring that switch kept the handler-less version mounted, so
// Mitchy, the shop or a house hotspot stayed unclickable for anyone who
// loaded the game away from them.
function propsAreEqual(prev: Props, next: Props): boolean {
  return (
    prev.sprite === next.sprite &&
    prev.colors === next.colors &&
    prev.palette === next.palette &&
    prev.color === next.color &&
    prev.className === next.className &&
    prev.perCell === next.perCell &&
    prev.solidCells === next.solidCells &&
    prev.eyeRow === next.eyeRow &&
    prev.eyes === next.eyes &&
    prev.sway === next.sway &&
    prev.blend === next.blend &&
    prev.texture === next.texture &&
    // the big glyphs move on their own (a shaken tree's falling fruit)
    prev.overlay === next.overlay &&
    !prev.onClick === !next.onClick &&
    !prev.onMouseEnter === !next.onMouseEnter &&
    !prev.onMouseLeave === !next.onMouseLeave &&
    styleEqual(prev.style, next.style)
  );
}

export const ColoredSprite = React.memo(ColoredSpriteImpl, propsAreEqual);

// The `solidCells` look drawn on ONE canvas instead of one <span> per cell.
// Used for the player: its walk cycle swaps the whole sprite several times a
// second, and as ~400 styled spans (each with a background and a 4-way text
// shadow) every swap rewrote thousands of DOM styles and repainted the
// screen — measured as the biggest cost of walking. Same colours, same eye
// cells, same 1px outline as the span version.
interface SolidCanvasProps {
  sprite: string[];
  colors: string[];
  bg?: string[]; // each cell's own background (see Props.bg)
  palette: Record<string, string>;
  eyeRow?: number;
  // further eye cells ("x,y" keys, space-separated): a walk frame's, whose
  // eyes aren't on one known row (App.tsx's eyesOf)
  eyes?: string;
  className?: string;
  style?: React.CSSProperties;
  charW: number; // px per cell at the sprite's own font size
  lineH: number;
  res: number; // backing pixels per CSS px (screen scale x devicePixelRatio)
  outline?: string | null; // CSS var holding the outline colour; null = none
  solid?: boolean; // opaque darkened backing per cell (ColoredSprite's solidCells)
  shade?: number; // how much darker that backing is than the glyph's own colour (0..1)
  bare?: string; // palette keys drawn without the backing (a pond's soft grass edge)
  // the art direction's texture parameters for this object (artDirection.ts)
  look?: AssetLook;
  // big single glyphs over the cells (flat vector shapes, see Overlay)
  overlay?: Overlay[];
  // a plant's reaction (envReact.ts): the same cells, each drawn where the
  // pose puts it — every cell keeps the glyph and colours it has at rest
  pose?: Pose | null;
  cull?: boolean; // hidden while far off the screen (offscreen.ts): an object in the world
  onClick?: (e: React.MouseEvent) => void;
  onMouseEnter?: (e: React.MouseEvent) => void;
  onMouseLeave?: (e: React.MouseEvent) => void;
}

// Rendering a sprite costs ~2,000 fillText calls (every glyph plus its 4-way
// outline), so each look is rendered once and kept: a walk frame the player
// has already shown is one drawImage the next time round. Keyed by the
// sprite/colours/palette objects themselves (applyOutfit hands back new ones
// when the outfit changes, which retires the old entries) and then by
// resolution + style; only the current resolution is kept per look.
type SolidLook = { key: string; img: HTMLCanvasElement };
const solidCache = new WeakMap<string[], WeakMap<string[], WeakMap<object, SolidLook>>>();

function renderSolid(
  sprite: string[],
  colors: string[],
  palette: Record<string, string>,
  eyeRow: number | undefined,
  eyes: string,
  charW: number,
  lineH: number,
  r: number,
  font: string,
  base: string,
  ring: string | null,
  solid: boolean,
  shade: number,
  bare = '',
  bg?: string[],
  look?: AssetLook,
  overlay?: Overlay[],
  pose?: Pose | null,
): HTMLCanvasElement {
  const cols = Math.max(0, ...sprite.map((l) => l.length));
  const rows = sprite.length;
  const c = document.createElement('canvas');
  // a pose may reach past the sprite: whole backing pixels round it, so the
  // cells that don't move land on exactly the pixels they have at rest
  const ox = pose ? Math.ceil(pose.px * charW * r) : 0;
  const oy = pose ? Math.ceil(pose.py * lineH * r) : 0;
  c.width = Math.max(1, Math.ceil(cols * charW * r)) + 2 * ox;
  c.height = Math.max(1, Math.ceil(rows * lineH * r)) + oy;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.font = `${lineH * r}px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // The art direction's texture parameters (src/artDirection.ts): calmer
  // colour clusters, a material's own glyphs, fewer and softer glyphs, flat
  // interaction components. Collectible cells ('●', the dates) are never
  // touched: they stay flat graphical shapes in full colour.
  const G = look && look.category !== 'C' ? look.glyph : undefined;
  const collectible = new Set<string>();
  if (G) {
    for (let y = 0; y < rows; y++) for (let x = 0; x < sprite[y].length; x++) if (sprite[y][x] === '●') collectible.add(colors[y]?.[x] ?? '');
    ({ colors, palette } = simplifyStructure(colors, palette, G.structure, (k) => collectible.has(k) || bare.includes(k)));
    shade = G.contrast;
  }
  const inRect = (rs: CellRect[] | undefined, x: number, y: number) => !!rs?.some((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
  // cells in paint order: every background first, then every glyph's
  // outline, then the glyphs — the order the browser paints the spans in
  const glyphs: [string, number, number, string][] = [];
  const fixed: [string, number, number, string][] = []; // collectible glyphs, as drawn
  const eyeSet = new Set(eyes ? eyes.split(' ') : []);
  // ty, tx: where a cell is drawn; y, x: which cell of the sprite it is
  const top = pose ? -pose.py : 0, left = pose ? -pose.px : 0;
  for (let ty = top; ty < rows; ty++) {
    const y0 = oy + Math.floor(ty * lineH * r);
    const y1 = oy + Math.floor((ty + 1) * lineH * r);
    for (let tx = left; tx < cols - left; tx++) {
      const from = pose ? pose.src[(ty - top) * pose.w + tx - left] : ty * cols + tx;
      if (from < 0) continue;
      const y = Math.floor(from / cols), x = from % cols;
      const line = sprite[y];
      if (x >= line.length) continue;
      const crow = colors[y] ?? '';
      const ch = line[x];
      const key = crow[x];
      const hex = key ? palette[key] : undefined;
      const eye = (eyeRow === y && !!hex && isWarmBrown(hex)) || eyeSet.has(`${x},${y}`);
      const bk = bg?.[y]?.[x];
      const bgHex = bk && bk !== '.' ? palette[bk] : undefined;
      if (ch === ' ' && !eye && !bgHex) continue;
      const x0 = ox + Math.floor(tx * charW * r);
      const x1 = ox + Math.floor((tx + 1) * charW * r);
      let back: string | undefined;
      if (solid && bgHex && !eye) {
        // the cell's own background colour
        back = bgHex;
      } else if (solid && (eye || hex) && !(key && bare.includes(key))) {
        back = eye ? EYE_BG : darken(hex!, shade);
      }
      // the graphical interactive component: flat and clean, no glyph
      const flat = !!G && !!hex && inRect(look!.flat, x, y);
      if (flat) back = bgHex ?? darken(hex!, shade * 0.45);
      if (back) {
        ctx.fillStyle = back;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      if (eye || ch === ' ' || flat) continue;
      const at: [number, number] = [(x0 + x1) / 2, (y0 + y1) / 2];
      if (!G || !hex || collectible.has(key) || (key && bare.includes(key))) {
        (G && collectible.has(key) ? fixed : glyphs).push([ch, at[0], at[1], hex ?? base]);
        continue;
      }
      // texture: only inside the covered patches, at the given density —
      // a little richer along the edges of colour clusters (the details)
      const edge = crow[x - 1] !== key || crow[x + 1] !== key || colors[y - 1]?.[x] !== key || colors[y + 1]?.[x] !== key;
      const zone = patchNoise(x, y) < 0.22 + G.coverage * 0.56;
      const p = cellHash(x, y);
      if (!(zone ? p < G.density : edge && p < G.density * 0.5)) continue;
      const mat = look!.material ?? materialOf(hex);
      const gch = materialGlyph(mat, ch, G.variation);
      if (gch === ' ') continue;
      glyphs.push([gch, at[0], at[1], glyphTone(back ?? hex, G.opacity)]);
    }
  }
  if (G) {
    // the interaction accents (a door handle, a latch): flat colour cells
    for (const a of look!.accents ?? []) {
      ctx.fillStyle = a.c;
      const ax0 = Math.floor(a.x * charW * r), ax1 = Math.floor((a.x + a.w) * charW * r);
      const ay0 = Math.floor(a.y * lineH * r), ay1 = Math.floor((a.y + a.h) * lineH * r);
      ctx.fillRect(ax0, ay0, ax1 - ax0, ay1 - ay0);
    }
    ctx.font = `${lineH * r * G.size}px ${font}`;
  }
  if (ring) {
    const o = r; // the CSS ring is 1px at the sprite's own scale
    ctx.fillStyle = ring;
    for (const [ch, x, y] of glyphs) {
      ctx.fillText(ch, x + o, y);
      ctx.fillText(ch, x - o, y);
      ctx.fillText(ch, x, y + o);
      ctx.fillText(ch, x, y - o);
    }
  }
  let last = '';
  for (const [ch, x, y, hex] of glyphs) {
    if (hex !== last) ctx.fillStyle = last = hex;
    ctx.fillText(ch, x, y);
  }
  if (fixed.length) {
    ctx.font = `${lineH * r}px ${font}`;
    for (const [ch, x, y, hex] of fixed) {
      if (hex !== last) ctx.fillStyle = last = hex;
      ctx.fillText(ch, x, y);
    }
  }
  // flat vector shapes over the cells: big single glyphs (overlayNodes' look,
  // drawn on the canvas), e.g. Mitchy's round glasses
  for (const o of overlay ?? []) {
    ctx.save();
    ctx.translate((o.x + 0.5) * charW * r, (o.y + 0.5) * lineH * r);
    if (o.r) ctx.rotate((o.r * Math.PI) / 180);
    if (o.arc) {
      ctx.beginPath();
      ctx.arc(0, 0, (o.s / 2) * lineH * r, (o.arc[0] * Math.PI) / 180, (o.arc[1] * Math.PI) / 180);
      ctx.lineWidth = (o.w ?? 0.15) * lineH * r;
      ctx.lineCap = 'round';
      ctx.strokeStyle = palette[o.c] ?? o.c;
      ctx.stroke();
    } else if (o.bar) {
      const h = (o.s / 2) * lineH * r;
      ctx.beginPath();
      ctx.moveTo(-h, 0);
      ctx.lineTo(h, 0);
      ctx.lineWidth = o.bar * lineH * r;
      ctx.lineCap = 'round';
      ctx.strokeStyle = palette[o.c] ?? o.c;
      ctx.stroke();
    } else {
      ctx.font = `${lineH * r * o.s}px ${font}`;
      ctx.fillStyle = palette[o.c] ?? o.c;
      ctx.fillText(o.ch, 0, 0);
    }
    ctx.restore();
  }
  return c;
}

export function SolidSpriteCanvas({
  sprite,
  colors,
  bg,
  palette,
  eyeRow,
  eyes = '',
  className,
  style,
  charW,
  lineH,
  res,
  outline = '--player-outline',
  solid = true,
  shade = 0.55,
  bare = '',
  look,
  overlay,
  pose,
  cull,
  onClick,
  onMouseEnter,
  onMouseLeave,
}: SolidCanvasProps) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => (cull && ref.current ? hideOffscreen(ref.current) : undefined), [cull]);
  const cols = Math.max(0, ...sprite.map((l) => l.length));
  const rows = sprite.length;
  const r = Math.min(3, Math.max(0.5, Math.ceil(res * 4) / 4));
  React.useLayoutEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const cs = getComputedStyle(c);
    const base = cs.color || '#fff';
    const ring = outline ? cs.getPropertyValue(outline).trim() || '#000' : null;
    const font = cs.fontFamily || 'monospace';
    const key = `${r}|${charW}|${lineH}|${eyeRow}|${eyes}|${font}|${base}|${ring}|${solid}|${shade}|${bare}|${bg ? 'bg' : ''}|${look ? look.category + JSON.stringify(look.glyph) : ''}|${overlay ? JSON.stringify(overlay) : ''}`;
    let byColors = solidCache.get(sprite);
    if (!byColors) solidCache.set(sprite, (byColors = new WeakMap()));
    let byPalette = byColors.get(colors);
    if (!byPalette) byColors.set(colors, (byPalette = new WeakMap()));
    let cached = byPalette.get(palette);
    // a pose is on show for a few frames only: drawn, never kept
    if (pose) cached = { key: '', img: renderSolid(sprite, colors, palette, eyeRow, eyes, charW, lineH, r, font, base, ring, solid, shade, bare, bg, look, overlay, pose) };
    else if (!cached || cached.key !== key) {
      if (cached) cached.img.width = cached.img.height = 0; // old resolution: free it now
      cached = { key, img: renderSolid(sprite, colors, palette, eyeRow, eyes, charW, lineH, r, font, base, ring, solid, shade, bare, bg, look, overlay) };
      byPalette.set(palette, cached);
    }
    const { img } = cached;
    if (c.width !== img.width || c.height !== img.height) {
      c.width = img.width;
      c.height = img.height;
    } else ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0);
  }, [sprite, colors, palette, eyeRow, eyes, charW, lineH, r, outline, solid, shade, bare, bg, look, overlay, pose]);
  // the canvas grows round the resting one, which stays where it is: in px of
  // the sprite's own scale, and turning (scale) about the same foot
  const grown = (): React.CSSProperties => {
    const W = Math.max(1, Math.ceil(cols * charW * r)), H = Math.max(1, Math.ceil(rows * lineH * r));
    const kx = (cols * charW) / W, ky = (rows * lineH) / H;
    const ox = Math.ceil(pose!.px * charW * r) * kx, oy = Math.ceil(pose!.py * lineH * r) * ky;
    return {
      width: `${cols * charW + 2 * ox}px`,
      height: `${rows * lineH + oy}px`,
      marginLeft: `${-ox}px`,
      marginTop: `${-oy}px`,
    };
  };
  return (
    <canvas
      ref={ref}
      className={className}
      style={{ position: 'absolute', width: `${cols}ch`, height: `${rows}em`, ...style, ...(pose ? grown() : {}) }}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
}
