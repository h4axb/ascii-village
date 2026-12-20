// All sprites are arrays of strings (one per line) so whitespace and
// backslashes are preserved exactly. Render with .join('\n') in a <pre>.

import playerData from './data/player.json';
import mitchyData from './data/mitchy.json';
import walkDownData from './data/walkDown.json';
import walkUpData from './data/walkUp.json';
import walkLeftData from './data/walkLeft.json';
import walkRightData from './data/walkRight.json';
import waterRightData from './data/waterRight.json';
import palmData from './data/palm.json';
import houseData from './data/house.json';
import shopData from './data/shop.json';
import gardenBedData from './data/gardenBed.json';
import cliffData from './data/cliff.json';
import pondData from './data/pond-a.json';
import { onThemeChange, themeColor, themeMix } from './theme';
import type { PalmAnim } from './palmAnim';
import type { PondAnim } from './pondAnim';

// ---------------------------------------------------------------------------
// PLAYER — a girl in a straw hat.
//
// Parsed exactly from a reference SVG (straw-hat-still (1).svg — supersedes
// straw-hat-still.svg, the same standing-still pose re-baked; earlier still
// straw-hat-v6[-dark].svg / -glyphs.svg / -v2 / -v4 are differently-sized
// superseded passes at the same "girl in a straw hat" character), the same
// <text x y fill>glyph</text>-per-cell technique as HOUSE, but with a
// twist: instead of a small shared class palette, this reference gives every
// one of its 423 cells its OWN inline fill — 286 near-unique hexes, a
// photo-like gradient rather than a flat-colour "paint by number." Storing
// that many raw keys would bloat the palette for no visual gain, so the
// colours were k-means-clustered down to 40 (a small deterministic JS
// k-means++, no deps) — glyphs themselves are kept exact, only colour is
// approximated. As with HOUSE, this SVG's cells are square (20x20,
// centre-anchored), so every column is doubled to correct for this game's
// own non-square ~1.667:1 (tall:wide) character cell.
//
// At 48x28 characters (post-doubling) it's still too big to draw at native
// size (see PLAYER_SCALE, world.ts) — every place that draws the player (the
// world sprite, the HUD avatar, the crafting-chat portrait) goes through
// ColoredSprite, not a bare <pre>.
export const PLAYER: string[] = playerData.sprite;
export const PLAYER_COLORS: string[] = playerData.colors;
export const PLAYER_PALETTE: Record<string, string> = playerData.palette;
// Which cells are the shirt/shorts — see WalkFrame's own comment below.
export const PLAYER_SHIRT_MASK: string[] | undefined = (playerData as { shirtMask?: string[] }).shirtMask;
export const PLAYER_SHORTS_MASK: string[] | undefined = (playerData as { shortsMask?: string[] }).shortsMask;

// ---------------------------------------------------------------------------
// WALK CYCLES — four-directional walking animation, played while W/A/S/D is
// held (see App.tsx). All four bake down to the same shape (4 discrete
// frames + one shared palette per direction), but the source SVGs used two
// different animation techniques, so they're parsed differently:
//
//   walk-left/-right-cycle (3).svg   FOUR whole <g style="animation:...">
//                              frame blocks, opacity-toggled — each is just
//                              its own complete glyph+colour cell list,
//                              transcribed as-is. (Superseded earlier passes:
//                              walk-left/-right-cycle (1).svg and (2).svg —
//                              same technique, different art each time. Both
//                              directions have since moved off this technique
//                              entirely — see below.)
//
//   walk-left, current bake — the filenames have been reused across passes,
//   so listed by upload order rather than name (all superseding walk-left-
//   cycle (3).svg's old whole-frame technique above):
//     1. walk-left-cycle.svg        introduced the head+body split technique
//     2. walk-left-cycle (1).svg    new art pass, same technique, renamed
//                                   groups (body0..3/head -> leftb0..3/
//                                   lefthead)
//     3. walk-left-cycle.svg        another new art pass (2nd file with this
//                                   name), same leftb/lefthead technique
//     4. walk-left-cycle (1).svg    eye-position fix inside lefthead only
//                                   (2nd file with this name), per an
//                                   explicit "essentially the eye position"
//                                   note; not a new pose/technique
//     5. walk-left-cycle (1).svg    CURRENT (3rd file with this name) — new
//                                   art pass; lefthead's own @keyframes bob
//                                   -20,0,-20,0px this time, the OPPOSITE
//                                   phase from every earlier pass (0,-20,0,
//                                   -20px) — read straight off the file's own
//                                   keyframe rule, not hand-corrected
//   All five use the same two-part technique: a single always-visible
//                              <g class="lefthead"> (hat down through the
//                              shoulders/upper torso) that bobs via its own
//                              @keyframes translateY, painted OVER four
//                              opacity-toggled
//                              <g style="animation: leftb0..3 ..."> frame
//                              blocks (legs + lower torso, fixed position,
//                              never translate — only which one is visible
//                              changes per quarter). Unlike walk-down-cycle
//                              (4).svg's 8-way limb split, "lefthead" here
//                              already covers the WHOLE upper figure rather
//                              than a head-only stub, so bobbing it as one
//                              piece keeps head and torso moving together
//                              with no seam — no "body follows head" override
//                              needed. Both lefthead's own bottom row and the
//                              top row of each leftb group draw an identical
//                              duplicate collar line, so that seam has valid
//                              content whether or not the head is bobbed up
//                              out of the way. No ground-normalization
//                              needed either: the legs never change vertical
//                              position, only which pre-drawn pose is
//                              showing. Carries PAD_TOP: 1 for the head's
//                              one-row upward bob (see walkLeft.json's own
//                              "source" field for this pass's exact colour
//                              count and every other per-bake detail).
//
//   walk-right-cycle (1).svg  Current walk-right bake — the SECOND file with
//                              this name; supersedes walk-right-cycle.svg
//                              (the first righthead/rightb bake, which itself
//                              replaced walk-right-cycle (3).svg's old
//                              whole-frame technique). New art pass; like
//                              walk-left's own latest update, righthead's
//                              @keyframes now bob -20,0,-20,0px — the
//                              OPPOSITE phase from the first walk-right-
//                              cycle.svg bake (0,-20,0,-20px), read straight
//                              off this file's own keyframe rule. Otherwise
//                              the SAME two-part technique walk-left uses,
//                              mirrored group names: <g class="righthead">
//                              (bobs, whole upper figure) painted over four
//                              opacity-toggled
//                              <g style="animation: rightb0..3 ..."> leg
//                              frames. Same reasoning throughout as walk-
//                              left's current bake above (no ground-
//                              normalization needed, collar seam duplicated
//                              in both righthead and every rightb group).
//                              Carries PAD_TOP: 1 for the head's one-row
//                              upward bob (see walkRight.json's own "source"
//                              field).
//
//   walk-up-cycle.svg (HYBRID) — a HYBRID bake, unlike every other direction.
//                              The head/hat (rows 0-11) is kept from the
//                              ORIGINAL walk-up-cycle.svg (the plain
//                              4-whole-frame, opacity-toggle technique above)
//                              — untouched by the newer reference. Only the
//                              body (rows 12-19: legs + lower torso) was
//                              replaced, per an explicit "replace only the
//                              body part" request, with a NEWER walk-up-
//                              cycle.svg that uses a different, mixed
//                              technique of its own: FOUR opacity-toggled
//                              <g style="animation: upbody0..3 ..."> frame
//                              blocks for the legs (read the same way as the
//                              left/right technique above), plus a separate,
//                              always-visible <g class="uphead"> with its own
//                              translateY @keyframes bob — that uphead group
//                              was deliberately NOT used, so the character's
//                              head keeps its original non-bobbing motion and
//                              only the legs actually animate. The newer
//                              file's body groups draw a brown bag strap
//                              diagonally across the back at the same columns
//                              in all four frames — reproduced verbatim, so it
//                              stays on one consistent side through the whole
//                              cycle rather than drifting or flipping.
//                              Row 12 (the collar) is identical across all
//                              four of the newer file's body groups (and
//                              matches its own uphead group's own duplicate of
//                              that row), so it acts as a static, non-animated
//                              seam between the kept head and the new body.
//                              Because the colour source changed (old head
//                              pixels + new body pixels), the palette was
//                              re-clustered from scratch across both — its 40
//                              keys do NOT correspond to the previous
//                              walkUp.json's palette letter-for-letter. See
//                              walkUp.json's own "source" field for the full
//                              detail.
//
//   walk-down-cycle (4).svg   ONE picture split into EIGHT
//                          <g class="body|head|armL|armR|legL|legR|
//                          shoeL|shoeR"> groups — head finally split out from
//                          body (and bobs on its own), plus a dedicated shoe
//                          layer per foot. Each group is independently
//                          translateY-shifted per quarter-step via its own
//                          @keyframes block (animation-name equals the class
//                          name, so the parser reads offsets straight out of
//                          each group's own keyframe rule rather than
//                          hand-transcribing them), and shoeL/shoeR ALSO
//                          toggle opacity per quarter — a shoe sits at a
//                          FIXED position (0px, never translates) and simply
//                          disappears for the one quarter its own leg is
//                          lifted, which is how this reference avoids ever
//                          drawing a shoe floating disconnected below a
//                          shortened leg. The parser reads both the
//                          translateY AND opacity keyframe values directly,
//                          skipping a group's cells entirely for any frame
//                          its opacity is 0. Baked into the same 4-frame
//                          shape by sampling every group at t=0/25/50/75% and
//                          compositing in the SVG's own paint order (body ->
//                          head -> armL -> armR -> legL -> legR -> shoeL ->
//                          shoeR) into one grid per frame, padded at the top
//                          for the biggest upward shift. Still
//                          ground-normalized for consistency with every
//                          walk-down bake so far, though this reference never
//                          actually needs the correction: only one leg lifts
//                          at a time, so a foot (or its still-visible
//                          opposite shoe) is always on the ground row —
//                          unlike (2)/(3), which both required it. Like (1),
//                          frames 0 and 2 are full-rest poses with both feet
//                          down (head/arms still move a little in between,
//                          unlike (1)'s dead-flat rest frames); (3) remains
//                          the only walk-down bake where every one of the 4
//                          frames has leg motion. Three even earlier
//                          references — walk-down-cycle.svg (opacity-frame
//                          style, like the other three directions),
//                          walk-down-cycle (1).svg's original bake, and (3)
//                          — are also superseded.
//
// All four are cross-frame k-means-clustered to one shared 40-key palette per
// direction (so a given body part keeps the same hue frame-to-frame instead
// of each frame quantising its colours separately), then column-doubled for
// this game's non-square character cell exactly like PLAYER. All four are
// also a different reference pass from PLAYER's own straw-hat art — grid
// size and proportions don't match it exactly (left/right's 23x28 comes
// close to PLAYER's own 24x28, row-for-row, but isn't identical) — so
// App.tsx rescales whichever walk frame is showing to match PLAYER's
// on-screen height rather than sharing PLAYER_SCALE directly, regardless of
// how close a given direction's grid happens to already be.
//
// WALK_DOWN's frames carry PAD_TOP: blank rows reserved at the top of every
// frame's grid so the legL/legR groups have headroom to translate upward
// into (see the walkDown.json "source" field) — they're real rows in the
// array, just empty ones, not part of the drawn character. The height-match
// rescale above has to divide those back out (App.tsx's `contentRows`), or
// it would size the CHARACTER as if it were taller than it actually is and
// visibly shrink it relative to the static portrait. The other three
// directions predate this padding scheme, so their PAD_TOP is 0 — every one
// of their rows is real content, and the plain height-match already handles
// it correctly.
export interface WalkFrame {
  sprite: string[];
  colors: string[];
  // Which cells are the shirt/shorts, marked directly at bake time from the
  // source SVG's own group membership + colour (not guessed from palette
  // keys afterwards) — see outfit.ts's recolorGarment. Same shape as
  // sprite/colors, non-space = that garment.
  shirtMask?: string[];
  shortsMask?: string[];
}
export const WALK_DOWN_FRAMES: WalkFrame[] = walkDownData.frames;
// Sprinting (Shift) down: the same frames, but on the lifted-leg frames (1: the
// right leg, 3: the left) the lifted leg is cut off under the shorts completely —
// the grey sole that peeks out while walking goes too (read as a faster stride).
function cutLiftedLeg(f: WalkFrame, side: 'L' | 'R'): WalkFrame {
  const w = Math.max(...f.sprite.map((l) => l.length));
  const last = Math.max(...(f.shortsMask ?? []).map((l, y) => (l.trim() ? y : -1)));
  if (last < 0) return f;
  const cut = (rows?: string[]) =>
    rows?.map((l, y) => (y <= last ? l : [...l].map((ch, x) => ((side === 'R' ? x >= w / 2 : x < w / 2) ? ' ' : ch)).join('')));
  return { sprite: cut(f.sprite)!, colors: cut(f.colors)!, shirtMask: cut(f.shirtMask), shortsMask: cut(f.shortsMask) };
}
export const WALK_DOWN_SPRINT_FRAMES: WalkFrame[] = WALK_DOWN_FRAMES.map((f, i) => (i === 1 ? cutLiftedLeg(f, 'R') : i === 3 ? cutLiftedLeg(f, 'L') : f));
export const WALK_DOWN_PALETTE: Record<string, string> = walkDownData.palette;
export const WALK_DOWN_PAD_TOP: number = walkDownData.padTop ?? 0;
export const WALK_UP_FRAMES: WalkFrame[] = walkUpData.frames;
export const WALK_UP_PALETTE: Record<string, string> = walkUpData.palette;
export const WALK_UP_PAD_TOP: number = (walkUpData as { padTop?: number }).padTop ?? 0;
export const WALK_LEFT_FRAMES: WalkFrame[] = walkLeftData.frames;
export const WALK_LEFT_PALETTE: Record<string, string> = walkLeftData.palette;
export const WALK_LEFT_PAD_TOP: number = (walkLeftData as { padTop?: number }).padTop ?? 0;
export const WALK_RIGHT_FRAMES: WalkFrame[] = walkRightData.frames;
export const WALK_RIGHT_PALETTE: Record<string, string> = walkRightData.palette;
export const WALK_RIGHT_PAD_TOP: number = (walkRightData as { padTop?: number }).padTop ?? 0;

// SITTING (on the bench, App.tsx sitDown): drop src/data/sit.json in, the
// same shape as walkDown.json (frames + palette, optional padTop), facing
// the viewer. Its frames play once as the player sits down and the last one
// stays while seated. Until the file exists the player sits in their idle
// frame.
const SIT_FILES = import.meta.glob<{ default: { frames: WalkFrame[]; palette: Record<string, string>; padTop?: number } }>('./data/sit.json', { eager: true });
const sitData = Object.values(SIT_FILES)[0]?.default;
export const SIT_ANIM = sitData?.frames?.length ? { frames: sitData.frames, palette: sitData.palette, padTop: sitData.padTop ?? 0 } : null;

// The hands in a frame (walk frame or the idle portrait): skin-coloured
// blobs from the shirt's top row down to a little below it (lower ones are
// the knees), as cell centres [col, row], left to right. What a held item
// hangs from, so it moves with the hand as the walk cycle swings it.
const handCache = new WeakMap<object, [number, number][]>();
const isSkin = (hex: string | undefined) => {
  if (!hex) return false;
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return r >= 235 && g >= 185 && g <= 235 && b >= 150 && b <= 215 && r - b > 25;
};
export function handsOf(f: { sprite: string[]; colors?: string[]; shirtMask?: string[] }, palette: Record<string, string>): [number, number][] {
  const hit = handCache.get(f);
  if (hit) return hit;
  const top = f.shirtMask?.findIndex((l) => /[^ .]/.test(l)) ?? -1;
  const out: [number, number][] = [];
  if (top >= 0 && f.colors) {
    const cells = new Set<string>();
    f.sprite.forEach((l, r) => {
      if (r < top) return;
      for (let c = 0; c < l.length; c++) if (l[c] !== ' ' && isSkin(palette[f.colors![r]?.[c] ?? ''])) cells.add(`${r},${c}`);
    });
    for (const start of [...cells]) {
      if (!cells.has(start)) continue;
      cells.delete(start);
      const stack = [start], comp: [number, number][] = [];
      while (stack.length) {
        const [r, c] = stack.pop()!.split(',').map(Number);
        comp.push([r, c]);
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const k = `${r + dr},${c + dc}`;
            if (cells.has(k)) {
              cells.delete(k);
              stack.push(k);
            }
          }
      }
      const row = comp.reduce((a, p) => a + p[0], 0) / comp.length + 0.5;
      const col = comp.reduce((a, p) => a + p[1], 0) / comp.length + 0.5;
      if (comp.length >= 2 && row <= top + 5) out.push([col, row]);
    }
  }
  out.sort((a, b) => a[0] - b[0]);
  handCache.set(f, out);
  return out;
}

// ---------------------------------------------------------------------------
// WATERING — player_watering_right.svg (frames ready, extend, pour; the walk
// frames' 22x28 canvas, see waterRight.json's "source"). Each frame carries
// `hand`: where the hand is, in the sprite's own chars/rows, for the
// watering tool held behind it. Facing left is the right side mirrored (the
// glyphs that face a way swapped), until it has its own art; up and down use
// the side the plant is on (App.tsx's waterAnimFor).
// ---------------------------------------------------------------------------
export interface WaterFrame extends WalkFrame {
  pose: 'ready' | 'extend' | 'pour';
  hand: [number, number];
}
export interface WaterAnim {
  frames: WaterFrame[]; // ready, extend, pour
  palette: Record<string, string>;
  facing: 'right' | 'left';
}
const MIRROR_GLYPH: Record<string, string> = { '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '[': ']', ']': '[', '{': '}', '}': '{', '«': '»', '»': '«' };
const mirrorRows = (rows: string[] | undefined, glyphs = false) =>
  rows?.map((r) => [...r].reverse().map((ch) => (glyphs ? (MIRROR_GLYPH[ch] ?? ch) : ch)).join(''));
export const WATER_RIGHT: WaterAnim = {
  frames: waterRightData.frames as WaterFrame[],
  palette: waterRightData.palette,
  facing: 'right',
};
export const WATER_LEFT: WaterAnim = {
  frames: WATER_RIGHT.frames.map((f) => {
    const w = Math.max(...f.sprite.map((l) => l.length));
    return {
      ...f,
      sprite: mirrorRows(f.sprite, true)!,
      colors: mirrorRows(f.colors)!,
      shirtMask: mirrorRows(f.shirtMask),
      shortsMask: mirrorRows(f.shortsMask),
      hand: [w - f.hand[0], f.hand[1]] as [number, number],
    };
  }),
  palette: WATER_RIGHT.palette,
  facing: 'left',
};

// ---------------------------------------------------------------------------
// MITCHY — baked from cat3_sized.svg the same way as the player (player.json):
// glyph + colour per cell, columns doubled, drawn with the player's solid
// per-cell backing and outline (SolidSpriteCanvas). MITCHY_FACE is the head
// crop for portraits (map, menus), like the player's `face`.
// ---------------------------------------------------------------------------
//
// His LOOK can be swapped: the world editor's Assets tab makes any asset of
// kind 'cat' (src/data/assets/*.json) his art (world.json `mitchyLook`, see
// applyMitchyLook in world.ts). The bindings below are `let` and reassigned
// by setMitchyArt, so every importer reads the current look; components
// re-render through useMitchyLook().
// The original art, as shipped
export const MITCHY_ORIGINAL = { sprite: mitchyData.sprite as string[], colors: mitchyData.colors as string[], palette: mitchyData.palette as Record<string, string>, headRows: 29 }; // rows 0-28: ears to glasses and chin, above the collar line
export let MITCHY: string[] = MITCHY_ORIGINAL.sprite;
export let MITCHY_COLORS: string[] = MITCHY_ORIGINAL.colors;
export let MITCHY_PALETTE: Record<string, string> = MITCHY_ORIGINAL.palette;
export let MITCHY_FACE: string[] = MITCHY.slice(0, MITCHY_ORIGINAL.headRows);
export let MITCHY_FACE_COLORS: string[] = MITCHY_COLORS.slice(0, MITCHY_ORIGINAL.headRows);

// His happy slow-blink (shown when a sale closes): the eye cells (the yellow
// iris, the pupils and the highlight) turn into fur, with a '^' across the
// iris row — eyes squeezed shut in a smile. Derived from the art rather than
// hand-drawn, so it always matches the baked sprite; the glasses
// (rows 23-25) are left alone.
const MITCHY_EYE_ROWS = [20, 21, 22, 23, 24];
const MITCHY_BLINK_ROW = 22;
// the pupils, and the pale highlights in the iris (the grey glasses stay)
const isEyeDetail = (hex: string | undefined) => {
  if (!hex) return false;
  if (hex === '#120c10') return true;
  const n = parseInt(hex.slice(1), 16);
  return n >> 16 > 240 && ((n >> 8) & 255) > 220;
};
const isWarm = (hex: string | undefined) => {
  if (!hex) return false;
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return r > 200 && g > 120 && b < 110;
};
const MITCHY_FUR_KEY = (() => {
  const counts = new Map<string, number>();
  for (const row of MITCHY_COLORS) for (const k of row) if (k !== ' ') counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
})();
function mitchyBlink(): { sprite: string[]; colors: string[] } {
  const sprite = MITCHY.map((l) => [...l]);
  const colors = MITCHY_COLORS.map((l) => [...l]);
  for (const y of MITCHY_EYE_ROWS) {
    for (let x = 0; x < colors[y].length; x++) {
      const hex = MITCHY_PALETTE[colors[y][x]];
      if (!isWarm(hex) && !isEyeDetail(hex)) continue;
      const line = y === MITCHY_BLINK_ROW && isWarm(hex);
      sprite[y][x] = line ? '^' : '¬';
      colors[y][x] = line ? MITCHY_BLINK_KEY : MITCHY_FUR_KEY;
    }
  }
  return { sprite: sprite.map((l) => l.join('')), colors: colors.map((l) => l.join('')) };
}
const MITCHY_BLINK_KEY = '~'; // the closed-eye line: added to the palette below
export const MITCHY_BLINK_PALETTE: Record<string, string> = { ...MITCHY_PALETTE, [MITCHY_BLINK_KEY]: '#ffcd4b' };
export const MITCHY_HAPPY = mitchyBlink();

export const CAT = [
 '   /\\_/\\',
 '  ( -.- )',
 ' / > ^ < \\',
 '~   ~   ~',
];

// ---------------------------------------------------------------------------
// THE CAT'S SLOW BLINK
//
// Cats slow-blink at people they trust, so Mitchy does it when you sell him
// something. Row 1 of CAT is "  ( -.- )"; the animated part is the three-cell
// FACE between the cheeks, at indices 4-6. Two states, alternating:
//
//   -.-   rest    neutral, eyes open
//   ^-^   happy   eyes squeezed shut in a smile
//
// It's the whole triplet and not just the eyes, because `^-^` moves the middle
// cell too — a smiling cat's muzzle flattens from `.` to `-` as the cheeks come
// up. Both glyphs are plain ASCII, so unlike a block character there's no
// ambiguous-width risk in any font on the stack.
// ---------------------------------------------------------------------------
const CAT_FACE_ROW = 1;
const CAT_FACE_X = 4; // first of the three face cells

// The resting face — matches the `-.-` already drawn into CAT above, so the
// idle sprite and the animated one are the same picture.
export const CAT_FACE_REST = '-.-';
export const CAT_FACE_HAPPY = '^-^';

// One frame per tick. A single squint, held, then back to rest — the hold is
// what makes it read as a deliberate slow blink rather than a twitch. Edit this
// array to change the beat; anything referencing it follows.
export const CAT_HAPPY_BLINK: string[] = [
  CAT_FACE_HAPPY, // eyes squeeze shut — the thank-you, then back to rest
];

// CAT redrawn with a given three-character face. Pure — returns a new array,
// so it's safe to call straight from render.
export function catWithFace(face: string): string[] {
  return CAT.map((line, y) => {
    if (y !== CAT_FACE_ROW) return line;
    const cells = [...line];
    for (let i = 0; i < face.length; i++) cells[CAT_FACE_X + i] = face[i];
    return cells.join('');
  });
}

export const FLOWER = [
  '__)',
  '.-(  (=:',
  '     \\)',
  '(\\__       |',
  ':=)  )-|    __)',
  ' (/     |-(  (=:',
  '____      |   \\)',
];

export const STONE = [
  ' .--.',
  '(    )',
  " '--'",
];

// ---------------------------------------------------------------------------
// FLOWER PLUS — a tiny pixel-art flower: four pink petal blocks in a plus
// shape around a single yellow '@' centre. Hand-transcribed from a
// fully-specified pixel-art reference image (a 3x3 grid — the four petal
// cells are flat colour squares, the centre cell is specifically an '@'
// glyph, not just another coloured square), not the same bouquet as FLOWER
// above — a second, much simpler flower motif for ground dressing.
//
// Each conceptual cell is drawn 2 CHARACTERS WIDE, not 1: a single glyph is
// half as wide as it is tall (the same 2:1 char aspect TILE_CH/TILE_LN uses
// everywhere else), so one character per petal read as a thin bar, not the
// reference's flat square. Doubling the width per cell (and doubling every
// glyph so a petal/centre is solid across both of its own characters, no
// gap) is what makes the petals actual squares, equal to each other and to
// the centre, with no empty space inside the flower's own plus shape — the
// remaining blanks are the four OUTER corners, which are genuinely outside
// the flower (background), matching the reference exactly.
//
// Petal glyph is '█' (a genuinely SOLID filled square, U+2588 FULL BLOCK) —
// '#' was a step up from the round 'o' but is still a hollow/hashed glyph,
// not a filled one. Block characters are East-Asian ambiguous width, so
// without help this font would render them double-width and shear the row
// (see the GLYPH STYLE note above and the waterfall's own block glyphs) —
// this entity is rendered with ColoredSprite's `perCell` prop (App.tsx) plus
// a matching `.ent.flowerplus span` CSS rule (styles.css) that pins every
// glyph to exactly 1ch, the same fix the waterfall tile uses.
export const FLOWER_PLUS = [
  '  ██  ',
  '██████',
  '  ██  ',
];
export const FLOWER_PLUS_COLORS = [
  '..aa..',
  'aabbaa',
  '..aa..',
];
// colours: the theme's flower.petal (a) and flower.centre (b) — see
// themeSprites() below
export const FLOWER_PLUS_PALETTE: Record<string, string> = {};
// the same flower in other colours (editor assets): the theme's
// flower.whitePetal / purplePetal / orangePetal, same centre
export const FLOWER_PLUS_WHITE_PALETTE: Record<string, string> = {};
export const FLOWER_PLUS_PURPLE_PALETTE: Record<string, string> = {};
export const FLOWER_PLUS_ORANGE_PALETTE: Record<string, string> = {};

// ---------------------------------------------------------------------------
// GRASS HALM — a pair of grass blades, each drawn as a diagonal run of leaf
// nodes ('o' pairs) leaning away from a central gap. Hand-transcribed
// cell-for-cell from a fully-specified glyph-art reference (exact glyphs and
// per-cell colours were given, not a photo needing interpretation) — same
// situation as HOUSE. Decorative only, drawn small (see GRASS_SCALE, world.ts).
export const GRASS_HALM = [
  '             o   ',
  '             o   ',
  '   o         oo  ',
  '   o        oo   ',
  '     oo   oo      ',
  '     oo  oo    o ',
  '     oo  oo   o  ',
];
export const GRASS_HALM_COLORS = [
  '.............a...',
  '.............b...',
  '...c.........de..',
  '...f........gh...',
  '.....ij...kl......',
  '.....mn..op....q.',
  '.....rs..tu...v..',
];

// Light, slightly yellow greens, tips brightest, so the tufts stand out on
// the olive ground instead of fading into it.
// how far each key sits from the tip (0) to the base (6) of the blade;
// the colours run from the theme's grassTuft.tip through grassTuft.mid to
// grassTuft.base (editor: Theme tab, "Grass halm")
const GRASS_HALM_LEVEL: Record<string, number> = {
  a: 0, b: 1, c: 0, d: 1, e: 2, f: 1, g: 2, h: 3, i: 2, j: 3, k: 3,
  l: 4, m: 3, n: 4, o: 4, p: 5, q: 4, r: 5, s: 5, t: 6, u: 5, v: 6,
};
export const GRASS_HALM_PALETTE: Record<string, string> = {};

// ---------------------------------------------------------------------------
// GLYPH STYLE — depth from a DENSITY RAMP, not from more outline.
//
// The line-art sprites carry shape but no weight: every glyph is worth the same
// amount of ink, so a canopy reads as flat as a fence. The glyph style borrows
// the trick a stippled drawing uses — pick the character by how much ink that
// cell should hold, and let colour tier on top of it:
//
//   .  :  o  *  8  @      sparse ....................... dense
//
// So a frond's lit edge is `.`/`o` and its shadowed core is `8`/`@`, and the
// same shape gains a near side and a far side without a single extra stroke.
// All ASCII, deliberately: the block and geometric-shape characters that would
// give a smoother ramp are East-Asian ambiguous width and shear in a CJK-aware
// monospace font (the same trap documented in craft/spriteConfig.ts).
// ---------------------------------------------------------------------------

// The date palm is GENERATED, not hand-drawn — it is far too dense to author
// by hand (31x23 = 713 cells, each with its own glyph and palette key). The
// model lives in scripts/lib/palm.mjs and is baked to src/data/palm.json by:
//
//   node scripts/build-palm.mjs            # or --seed N / --cols N / --ascii
//
// It is deterministic: same flags, byte-identical file. Edit the generator and
// re-bake; do not hand-edit palm.json.
//
// Unlike the buildings, the palm's colours are FIXED HEX rather than derived
// from --c-plant. The reference look is built on a specific olive-to-rust
// gradient, and re-deriving ten tiers from one themed hue would flatten exactly
// the thing that gives it depth. The trade is that the palm does not shift
// through the day/night cycle the way the other plants do.
export const PALM: string[] = palmData.sprite;
export const PALM_COLORS: string[] = palmData.colors;
export const PALM_PALETTE: Record<string, string> = palmData.palette;
// Collision mask, same shape/crop as PALM: a glyph only over the trunk and
// the hanging date bundles — the crown's leaves are left blank here even
// though PALM draws them, so the player can walk through the canopy but
// still bumps the trunk or a dangling bunch. See entityBlocksTile (world.ts)
// and toSolidMask (scripts/lib/palm.mjs).
export const PALM_SOLID: string[] = palmData.solid;
// Everything needed to redraw the palm per frame while it's being shaken —
// see palmAnim.ts. Baked alongside the static frame by the same generator.
export const PALM_ANIM = palmData.anim as unknown as PalmAnim;

// The tree WITHOUT its date bundles. The animation's base layer doubles as the
// picked-clean palm: once you've shaken a tree this growth window its dates are
// on the ground, so returning to the full static sprite would grow them back
// instantly in front of you.
export const PALM_BARE: string[] = palmData.anim.base;
export const PALM_BARE_COLORS: string[] = palmData.anim.baseColors;

// ---------------------------------------------------------------------------
// POND — a standalone glyph-transcribed garden pond (shore/reed glyphs
// mechanically decoded from a reference SVG; the water body is a fitted
// ellipse, animated at runtime by its own pondFrame() formula — see
// scripts/build-pond.mjs and src/pondAnim.ts). Do not hand-edit pond-a.json;
// re-run the build script against the reference SVG instead.
export const POND: string[] = pondData.sprite;
export const POND_COLORS: string[] = pondData.colors;
export const POND_PALETTE: Record<string, string> = pondData.palette;
export const POND_SOLID: string[] = pondData.solid;
export const POND_ANIM = pondData.anim as unknown as PondAnim;

// What the palm drops — GENERATED, not hand-drawn. It is one of the tree's own
// date bundles, lifted straight out of the same model, so the bunch that falls
// during the shake and the bunch lying on the ground are the same picture. It
// shares the palm's palette (the gold `m`/`n` and stem `p` keys), and is drawn
// at PALM_SCALE so it matches the size it landed at.
export const DATE_FRUIT: string[] = palmData.bunch.sprite;
export const DATE_COLORS: string[] = palmData.bunch.colors;
export const DATE_PALETTE: Record<string, string> = palmData.palette;

// ---------------------------------------------------------------------------
// ARCHITECTURE — buildings are drawn as MASS + SIGNS, not outlines.
//
// The village's other sprites are pure contour, which is right for a tree but
// makes a building read as a wireframe: nothing has weight, so nothing sits in
// front of or behind anything else. Buildings instead get a three-step value
// ramp — the classic ASCII one — carried BOTH by the glyph and by the colour:
//
//   `.`  roof fill   sparse → the lightest plane, it faces the sky
//   `:`  wall fill   mid    → the shaded mass; recedes from the outline
//   `#` `[]` `()` `*` `O`   dense → windows, doors, lenses, signage: the
//                             "signs" punched into the mass, and the only
//                             thing lit from inside
//
// Glyphs alone keep it readable if the colours never load; the ARCH_PALETTE
// below does the rest. Every fill character replaces a SPACE the outline
// already enclosed, so silhouettes — and therefore collision boxes — are
// byte-for-byte what they were before the fill was added.
// ---------------------------------------------------------------------------

// Paint-by-number palette for SHOP (HOUSE has its own fixed-hex HOUSE_PALETTE
// below, same reasoning as the palm/pond/bridge: an exotic design reads
// best in specific colours, not ones derived from a shared day/night base).
//
// The three tiers are all mixed from ONE base colour (#cfb08a, matching
// .ent.shop), so they keep their spacing relative to each other: change the
// base and the roof/wall/lit relationship survives. These used to derive
// from a --c-arch day/night var; that palette is gone, so the base is
// written out directly.
const ARCH_BASE = '#cfb08a';
export const ARCH_PALETTE: Record<string, string> = {
  // roof: lifted toward white — the plane catching the sky
  r: `color-mix(in srgb, ${ARCH_BASE} 70%, #ffffff 30%)`,
  // wall: dropped in alpha so the mass sits BACK from the crisp outline
  w: `color-mix(in srgb, ${ARCH_BASE} 55%, transparent)`,
  // lit: windows/doors/signage, warm and near-white — the brightest note
  L: `color-mix(in srgb, ${ARCH_BASE} 35%, #fff6d8 65%)`,
};

// THE PLAYER'S COTTAGE — a porch scene: an upholstered armchair, a laundry
// line (cream shorts + purple/yellow/green shirts), white porch railings and
// the wooden deck+stairs below. GENERATED, like the palm: parsed straight
// from a glyph-grid reference SVG (house_simplified.svg — one
// <text x y fill>glyph</text> per grid cell, same technique as PLAYER),
// then k-means-clustered to 62 colours with pinned centroids for
// rare-but-real hue families (same technique as CLIFF) — this reference gives
// near-unique colour per cell, like PLAYER's own photo-like gradient.
//
// REPLACES the earlier house_taller.svg-derived house — a different source
// image, same role. Baked at FULL fidelity (not downsampled the way this
// session's cliff/garden-bed were): the accompanying
// house_simplified_regions.json marks every hotspot/collider box in this
// source's own raw col/row units, and world.ts's anchor formula depends on
// those units matching this sprite 1:1.
//
// The WHOLE reference is one sprite: roof, walls, windows, the clothesline,
// the chair, the deck and its stairs. The parts you can interact with get
// invisible 'hotspot' entities instead (see STRUCT_ENTS in world.ts).
export const HOUSE: string[] = houseData.sprite;
export const HOUSE_COLORS: string[] = houseData.colors;
export const HOUSE_PALETTE: Record<string, string> = houseData.palette;
// per-cell fills: the grass blades at its foot (scripts/grass-transition.mjs)
export const HOUSE_BG: string[] | undefined = (houseData as { bg?: string[] }).bg;
// Collision mask over that same grid, per house_simplified_regions.json's
// own wooden_floor_and_stairs region:
//   rows  0-41  roof, walls, windows, clothesline, chair, railings — solid,
//               blocks the whole body
//   rows 42-51  the deck + stairs — walkable, feet-only (paired with the
//               feet-only check in App.tsx's blocked()), the same treatment
//               the old house's deck got. No separate solid flanking piers
//               this time — the region spans the full width uniformly.
export const HOUSE_SOLID: string[] = houseData.solid;

// THE CLIFF — a grass-topped bluff, baked the same way as the house from a
// glyph-grid reference (cliff.svg, 107x55, columns doubled to 214 for the
// non-square character cell). It sits below the cottage, so the house reads as
// standing at the top of a drop.
export const CLIFF: string[] = cliffData.sprite;
export const CLIFF_COLORS: string[] = cliffData.colors;
export const CLIFF_PALETTE: Record<string, string> = cliffData.palette;
// Collision mask over that same grid, and NOT a crop of the art:
//   rows  0-18  the green crown and the crumbling lip below it — NO collider,
//               this is the walkable ledge
//   rows 19-54  the rock face — solid, classified per cell from the source
//               hues so the odd grass tuft growing out of the face is skipped
//
// Row 19 is where the bake measured rock first passing 90% of the row (the
// profile runs 0, 4, 6, 22, 53, 76, 97%), and the lip above it is deliberately
// left walkable rather than classified per cell. Collision resolves per TILE
// and a tile blocks if any single cell in it is solid, so honouring every rock
// speck in that interleaved band walled off a whole tile-row of visible green —
// the player stopped about a tile short of the edge they could see. Letting the
// lip count as ledge puts the brink where the eye puts it.
//
// Paired with the feet-only check in App.tsx's blocked() — the same treatment
// the house's deck gets — this is what lets you walk the green right up to the
// brink and no further, while the rock face stays a wall.
export const CLIFF_SOLID: string[] = cliffData.solid;

// THE GARDEN BED — a fenced plot of bare soil, baked from a glyph-grid
// reference (garden-fence.svg, 157x115) but DOWNSAMPLED to the 44x16 grid it is
// actually drawn on rather than traced cell-for-cell and shrunk with CSS. See
// GARDEN_BED_SCALE in world.ts for why, and gardenBed.json's `generated.note`
// for how. Replaces the old procedurally drawn `+=|.` fence from farm.ts.
export const GARDEN_BED: string[] = gardenBedData.sprite;
export const GARDEN_BED_COLORS: string[] = gardenBedData.colors;
// Brightened: the baked colours read too dark on the island, especially
// behind solidCells' own darkened per-cell backing. Scaling the channels
// (rather than mixing toward white) keeps the wood and soil saturated.
const GARDEN_BED_LIFT = 1.3;
const lift = (hex: string, t: number) =>
  '#' +
  [1, 3, 5]
    .map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16);
      return Math.min(255, Math.round(c * t + 6))
        .toString(16)
        .padStart(2, '0');
    })
    .join('');
export const GARDEN_BED_PALETTE: Record<string, string> = Object.fromEntries(
  Object.entries(gardenBedData.palette as Record<string, string>).map(([k, v]) => [k, lift(v, GARDEN_BED_LIFT)]),
);

// The reference draws the gate OPEN — a hole in the near fence — so the shut
// state has to be synthesised.
//
// The opening is FOUND in the art rather than written down as row/column
// constants. It used to be six hardcoded indices into the old 314x115 bake, and
// those silently became meaningless the moment the asset was re-baked at a
// different resolution: nothing would have failed, the gate would just have
// stopped closing. Detecting it means the shut state keeps working across
// re-bakes. A gate reads as a run of BLANK cells in the lower part of the
// picture with drawn fence on both sides of it — a hole in an otherwise solid
// near rail — so that is exactly what this looks for, ignoring runs shorter
// than MIN_GAP so ordinary gaps between pickets aren't mistaken for the gate.
const MIN_GAP = 3;

function findGate(rows: string[]): { r: number; c0: number; c1: number }[] {
  const found: { r: number; c0: number; c1: number }[] = [];
  for (let r = Math.floor(rows.length * 0.7); r < rows.length; r++) {
    const line = rows[r];
    const first = line.search(/\S/);
    const last = line.replace(/\s+$/, '').length - 1;
    if (first < 0) continue;
    for (let c = first; c <= last; ) {
      if (line[c] !== ' ') { c++; continue; }
      let end = c;
      while (end <= last && line[end] === ' ') end++;
      if (end - c >= MIN_GAP) found.push({ r, c0: c, c1: end - 1 });
      c = end;
    }
  }
  return found;
}

// Fill the opening by continuing the fence's own run from immediately left of
// it — copy the cell one opening-width back, which repeats whatever rhythm the
// near rail already has without inventing pickets. Falls back to the nearest
// drawn cell to the left when that lands on another blank.
function shutGate(rows: string[], gate = findGate(rows)): string[] {
  const out = rows.slice();
  for (const { r, c0, c1 } of gate) {
    const line = out[r];
    const cells = line.padEnd(c1 + 1, ' ').split('');
    const width = c1 - c0 + 1;
    for (let c = c0; c <= c1; c++) {
      let src = c - width;
      while (src >= 0 && (cells[src] ?? ' ') === ' ') src--;
      if (src >= 0) cells[c] = cells[src];
    }
    out[r] = cells.join('').replace(/\s+$/, '');
  }
  return out;
}

// Detected once off the ART, then applied to the colour grid at the SAME cells —
// the two grids share a shape, and running the detector separately on the
// palette keys would find different holes and tint the wrong cells.
const GATE_GAP = findGate(gardenBedData.sprite);

export const GARDEN_BED_SHUT: string[] = shutGate(GARDEN_BED, GATE_GAP);
export const GARDEN_BED_SHUT_COLORS: string[] = shutGate(GARDEN_BED_COLORS, GATE_GAP);

// THE SHOP — the original shop drawing as a glyph asset (.claude/skills/
// glyph-asset): scripts/data/shop-recolor.gen.py (its header holds the
// analysis) recolours it into the reference families and rebuilds it with
// build.py at the house's density and height (39 x 32 game pixels). Every
// cell carries its pixel's colour as `bg`; the door is drawn flat with an
// ochre handle (artDirection.ts KIND_LOOK.shop). SHOP_SOLID is the collision
// mask: the building; the deck in front is walkable (feet-only check in
// App.tsx's blocked(), like the house).
export const SHOP: string[] = shopData.sprite;
export const SHOP_COLORS: string[] = shopData.colors;
export const SHOP_PALETTE: Record<string, string> = shopData.palette;
export const SHOP_BG: string[] = shopData.bg;
export const SHOP_SOLID: string[] = shopData.solid;

export const CACTUS = [
  ' _|_',
  '( | )',
  ' |_|',
];

export const FERN = [
  '\\\\|//',
  ' \\|/',
  '  |',
];

export const ICEFLOWER = [
  '\\*/',
  '-*-',
  '/ \\',
];

// A seed (dropped by wildflowers) and the Sunbloom it grows into
export const SEED = [' . ', '(o)'];
export const SUNBLOOM = ['\\|/', '-@-', '/|\\', ' | '];
// Mitchy's gift seeds grow into one of these (quests.ts's SEED_CHOICES):
// placeholder art, a strawberry plant with its berries and a pumpkin on its vine
export const STRAWBERRY = [' \\v/ ', '(o)(o)', ' \\|/ '];
export const PUMPKIN = ['  _/_ ', ' (@@@)', '(@@@@@)'];

// Landing banner: "ASCIIA" over "BAY", in the same figlet "standard"
// letterforms as before. Letters carry their own padding and are simply
// concatenated (no smushing), so every row of a block is the same length.
export const TITLE = [
  '    _     ____    ____  ___  ___     _    ',
  '   / \\   / ___|  / ___||_ _||_ _|   / \\   ',
  '  / _ \\  \\___ \\ | |     | |  | |   / _ \\  ',
  ' / ___ \\  ___) || |___  | |  | |  / ___ \\ ',
  '/_/   \\_\\|____/  \\____||___||___|/_/   \\_\\',
  '',
  ' ____      _    __   __',
  '| __ )    / \\   \\ \\ / /',
  '|  _ \\   / _ \\   \\ V / ',
  '| |_) | / ___ \\   | |  ',
  '|____/ /_/   \\_\\  |_|  ',
];

// Ready-made looks (sprite + colours + palette) for Mitchy's portraits.
export let MITCHY_LOOK: { sprite: string[]; colors: string[]; palette: Record<string, string>; overlay?: MitchyArt['overlay'] } = { sprite: MITCHY, colors: MITCHY_COLORS, palette: MITCHY_PALETTE };
export let MITCHY_FACE_LOOK = { sprite: MITCHY_FACE, colors: MITCHY_FACE_COLORS, palette: MITCHY_PALETTE };
// The chat portrait: a close-up from the brow down to the top of the
// shoulders, the ear tips and the cheeks' outer edge cut off (for cat8: rows
// 3-22, columns 6-41). Shown with `cover` so it fills the face box.
function portraitCrop(sprite: string[], colors: string[], headRows: number) {
  const w = Math.max(...sprite.map((l) => l.length));
  const top = Math.round(headRows * 0.18);
  const bottom = Math.min(sprite.length - 1, Math.round(headRows * 1.3));
  const left = Math.round(w * 0.125);
  const cut = (rows: string[]) => rows.slice(top, bottom + 1).map((l) => l.padEnd(w, ' ').slice(left, w - left));
  return { sprite: cut(sprite), colors: cut(colors) };
}
export let MITCHY_PORTRAIT_LOOK = { ...portraitCrop(MITCHY, MITCHY_COLORS, MITCHY_ORIGINAL.headRows), palette: MITCHY_PALETTE };

// Swap Mitchy's art (world.ts applyMitchyLook). headRows: how many rows from
// the top make his portrait crop (the head).
export interface MitchyArt {
  sprite: string[];
  colors: string[];
  palette: Record<string, string>;
  headRows: number;
  // big single glyphs over the cells (flat vector shapes: his glasses)
  overlay?: import('./ColoredSprite').Overlay[];
}
let mitchyRev = 0;
const mitchyListeners = new Set<() => void>();
export function setMitchyArt(a: MitchyArt) {
  if (a.sprite === MITCHY && a.colors === MITCHY_COLORS && a.palette === MITCHY_PALETTE) return;
  MITCHY = a.sprite;
  MITCHY_COLORS = a.colors;
  MITCHY_PALETTE = a.palette;
  MITCHY_FACE = a.sprite.slice(0, a.headRows);
  MITCHY_FACE_COLORS = a.colors.slice(0, a.headRows);
  MITCHY_LOOK = { sprite: MITCHY, colors: MITCHY_COLORS, palette: MITCHY_PALETTE, overlay: a.overlay };
  MITCHY_FACE_LOOK = { sprite: MITCHY_FACE, colors: MITCHY_FACE_COLORS, palette: MITCHY_PALETTE };
  MITCHY_PORTRAIT_LOOK = { ...portraitCrop(a.sprite, a.colors, a.headRows), palette: MITCHY_PALETTE };
  mitchyRev += 1;
  for (const fn of [...mitchyListeners]) fn();
}
export function onMitchyLook(fn: () => void): () => void {
  mitchyListeners.add(fn);
  return () => mitchyListeners.delete(fn);
}
export const mitchyRevision = () => mitchyRev;
export const MITCHY_HAPPY_LOOK = { sprite: MITCHY_HAPPY.sprite, colors: MITCHY_HAPPY.colors, palette: MITCHY_BLINK_PALETTE };

// ---------------------------------------------------------------------------
// THEMED NATURE COLOURS — the palm (and its dates), the collectable flower and
// the grass tuft take their colours from the environment theme (src/theme.ts),
// filled into the palette objects above and refilled in place whenever the
// world editor's Theme tab changes the theme. (palm.json keeps the generator's
// own colours; these override them.)
const PALM_SWATCH: Record<string, string> = {
  a: 'palm.frondLit',
  b: 'palm.frond',
  d: 'palm.curtain',
  g: 'palm.curtainLit',
  j: 'palm.trunkLit',
  k: 'palm.trunk',
  l: 'palm.trunkShade',
  m: 'palm.date',
  n: 'palm.dateLit',
  p: 'palm.stem',
};
function themeSprites() {
  for (const [k, sw] of Object.entries(PALM_SWATCH)) if (k in PALM_PALETTE) PALM_PALETTE[k] = themeColor(sw);
  FLOWER_PLUS_PALETTE.a = themeColor('flower.petal');
  FLOWER_PLUS_PALETTE.b = themeColor('flower.centre');
  for (const [pal, petal] of [
    [FLOWER_PLUS_WHITE_PALETTE, 'flower.whitePetal'],
    [FLOWER_PLUS_PURPLE_PALETTE, 'flower.purplePetal'],
    [FLOWER_PLUS_ORANGE_PALETTE, 'flower.orangePetal'],
  ] as const) {
    pal.a = themeColor(petal);
    pal.b = themeColor('flower.centre');
  }
  // tip -> middle over levels 0-3, middle -> base over 3-6
  for (const [k, lvl] of Object.entries(GRASS_HALM_LEVEL))
    GRASS_HALM_PALETTE[k] = lvl <= 3 ? themeMix('grassTuft.tip', 'grassTuft.mid', lvl / 3) : themeMix('grassTuft.mid', 'grassTuft.base', (lvl - 3) / 3);
}
themeSprites();
onThemeChange(themeSprites);
