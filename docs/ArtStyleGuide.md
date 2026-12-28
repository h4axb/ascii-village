# Art & Sprite Design System

A reference guide to how ascii-village's world art is built, distilled from the
five assets that are furthest along: **ocean**, **flower** (`FLOWER_PLUS`),
**grass** (`GRASS_HALM`), **player**, and the **date palm** (`PALM`). Use this
when authoring a new entity so it sits comfortably next to what's already
there. Source of truth is always the code — this doc summarizes the
conventions documented inline in `src/sprites.ts` and `src/world.ts`; if the
two ever disagree, the code wins and this file should be updated.

## 0. Art direction: visual hierarchy (read this first)

> **Texture communicates material. Colour communicates importance. Shape
> communicates identity. Graphical accents communicate interaction.**

The goal is a graphical cozy game with *selective* ASCII detailing — not a
dense ASCII world with graphics on top. The shared tokens live in
**`src/artDirection.ts`**; the canvas sprite renderer
(`ColoredSprite.tsx` → `renderSolid`, via `EntSprite`'s `look` prop) and the
terrain (`terrain.ts` → `computeCell`) read them. Tune there, not per asset.
(`/alt` keeps the old sprite look; the terrain tokens apply everywhere.)

### Three visual categories

| Category | Examples | Rules |
|---|---|---|
| **A — environment** | terrain, grass tufts, stones, bushes, static fences, water | low structure, low colour/brightness contrast, sparse subtle glyphs, big coherent clusters, visually subordinate |
| **B — functional** | house, palms, gates, shop, bench, garden bed | moderate structure, controlled glyphs, clear silhouette; the **interactive component is flat and separate** from the textured body (`flat` cells, `accents`, e.g. the house door + ochre handle, the gate latch) |
| **C — collectible** | flowers, dates, coconuts, crops | flat graphical shapes, **no glyphs**, 1–3 tones, highest contrast against the ground |

The player stays above all three (own sprite, untouched). A world kind gets
its category in `KIND_LOOK` (per-slug overrides in `SLUG_LOOK`).

### Glyph parameters (`GlyphParams`, per category, overridable per kind)

| Parameter | Meaning |
|---|---|
| `structure` | how strongly near tones merge into larger clusters and lone cells are absorbed (`simplifyStructure`) |
| `density` | share of textured cells that keep a glyph |
| `opacity` | glyph tone vs. its surface: a step lighter on dark, darker on light (`glyphTone`) |
| `size` | glyph size relative to the cell |
| `variation` | how many glyphs of the material set may be used (1–3) |
| `contrast` | how much darker a cell's backing is than its colour (old `shade`) |
| `coverage` | share of the surface, in broad patches, that may carry texture at all |

Visual complexity is **never derived from asset size**. Rules:
- Colour clusters carry the form first; every asset must read with glyphs off.
- Glyphs describe the material; few different glyphs per material.
- Leave surfaces untextured; texture concentrates along cluster edges (details).
- Lower glyph contrast on big environmental surfaces.
- Collectible cells (`●`, overlays) are never processed.

### Material glyph vocabulary (`MATERIAL_GLYPHS`, light → heavy)

| Material | Glyphs | Reads as |
|---|---|---|
| wood | `· — =` | horizontal grain |
| stone | `· : ∘` | irregular surface |
| foliage | `· / +` | subtle organic texture |
| water | `· ~ ∘` | gentle movement |
| fabric | `· + ×` | fine weave |
| painted surfaces | `·` | minimal |
| collectibles | — | no glyphs |

Without a fixed `material`, a cell's material follows its colour
(`materialOf`: browns → wood, greens → foliage, greys → stone, light/blue →
paint). A drawn glyph is mapped by its ink weight (`inkOf`) to the set.

### Target complexity (0–5, relative guideline, not fixed numbers)

| Asset | Structure | Glyph | Contrast |
|---|---:|---:|---:|
| Player | 4 | 3 | 5 |
| House | 3 | 2 | 3 |
| Palm | 3 | 2 | 3 |
| Gate | 2 | 1 | 4 |
| Static fence | 2 | 1 | 2 |
| Stone | 2 | 2 | 2 |
| Flowers, fruit | 1 | 0 | 4 |
| Grass, terrain | 1 | 1 | 1 |
| Ocean | 1 | 1 | 1 |

### Colour hierarchy (`COLOUR_HIERARCHY`, existing palette redistributed)

- **Background** (subdued, low contrast): `#AFC765 #7EA15B #8FD7D8 #58B9C8 #C9D77A`
- **Environmental structure** (moderate): `#C67B53 #EFDDC8 #9F6B4C #88A257 #4F7F6E`
- **Interaction & character accents** (strongest): `#EE4E4E #FF7164 #F3C76B #F09AB5 #A98BC0`

No new colour families. Handles/latches use `ACCENT.handle` `#F3C76B`.
Shadows are a darker tone of the same material — no outlines, no black.

### Terrain and sea (`TERRAIN_GLYPHS`, `TERRAIN_LOOK`)

Per terrain material a `density` (share of cells with a glyph), `opacity` and
glyph set. The island grass keeps its own blade texture (`v , ' \``, sparse,
tufts over the darker patches) — a deliberate exception to the foliage set. Patches
are broader and lower contrast (`grassPatchFreq`, `grassPatchContrast`),
cliffs and stepping stones are calmer (`rockContrast`, `slabBlend`). The sea
is no longer a dot on every cell: sparse marks in slow bands, softer and
sparser caustics (`causticAlpha`, `causticSparsity`).

### Composition and placement

Order of attention: 1 player & interaction → 2 collectibles → 3 functional
objects/landmarks → 4 decoration → 5 terrain and water.
- **Cluster** flowers, tufts, bushes in organic groups; vary the gaps; don't
  spread decoration evenly.
- **Negative space**: keep large plain grass and water areas; don't fill
  space just because it looks empty.
- **Functional spacing**: keep entrances, gates and paths free; no decor
  right against interaction points; give collectibles room. The terrain
  keeps a plain ring (`TERRAIN_LOOK.quietMargin`) round house, gates, palms
  and collectibles.
- Gameplay, collision and navigation never change for composition.
  Placements live in `src/data/world.json` (only change after asking).

## 0a. Converting an asset to the refined style (one pass)

This section is the recipe for bringing **any** existing or new asset into
the refined look in one pass. It is distilled from the pond iteration; the
reference result is **`src/data/assets/pond-island.json`** (its
`generated.refined` note lists what changed). Where this section is more
specific than §0, it wins.

### Principles

1. **Preserve first.** Before changing anything, name what already works
   (composition, proportions, colour atmosphere, outline, how it sits in the
   meadow) and keep it. Refine; don't redesign. For the pond that was the
   composition, the palette, the organic shoreline and the meadow transition.
2. **Shared vegetation palette.** Trees, bushes and palms draw from one
   colour family (table below). Species differ by **silhouette, foliage
   structure, proportions and the distribution of tones**, not by unrelated
   palettes.
3. **Grounding.** Every asset relates to the ground: a tight **contact
   shadow** where it touches it, a restrained **cast shadow** that shows its
   volume and extent, both lit from the **upper left** (shadow falls lower
   right), both a darker tone of the terrain underneath — never black, grey or
   an outline. The pond tree is the reference.
4. **Shape-driven richness.** Richness comes from intentional pixel clusters,
   overlapping forms, structural shading and characteristic details — not
   from texture density. When texture is removed, move that detail into
   structure (folds, planks, puffs, roots); the asset must not get poorer.
5. **Selective ASCII.** Characters are accents, not a surface treatment:
   material-specific, in small local clusters, subordinate to silhouette and
   shading, never a repeating pattern over a recognisable form.
6. **Breathing room.** Balance a detailed focal feature with quiet flat
   surfaces around it. Calm areas are part of the mellow, restorative mood.

### Numbers to hit

| Rule | Target |
|---|---|
| cells with a glyph | **≤ ~10 %** of drawn cells (pond: 164 of ~1,900 ≈ 7 %, before 1,736); category C: none |
| fill | **every drawn cell has its own `bg`**; the asset reads with all glyphs off |
| tones per material | 3–4: highlight (upper left), light, mid, shade (lower right) |
| darkest tone | a deep tone of the material (wood `#6e4b38`, leaf `#4a7766`, trunk `#8c5f52`), never near-black |
| glyph tone | one step off its own `bg` (lighter on dark, darker on light) |
| glyph set | only the material's set (§0 table); max 2 different glyphs per material |
| grid | rows and columns unchanged when refining (painted colliders in `world.json` are dropped if the row count changes) |

### Shared vegetation palette

| Role | Leaves (palm sage family) | Trunk / wood of plants | Ground under a plant |
|---|---|---|---|
| highlight | `#8ab797` | `#d6a688` | — |
| light | `#6f9f84` | — | contact edge `#a5c063` |
| mid | `#5a8a75` | `#b8806a` | shadow pool `#8aa55a` |
| shade | `#4a7766` | `#8c5f52` | — |

The leaf ramp is the coconut palm's foliage (`palm-coconut.json`: `q #8ab797`,
`r #76a58a`, `n #5e8e7a`, `D #4f7f6e`); the trunk ramp is the palm's trunk
(`E #8c5f52`). A new plant takes these hexes (or a ±1-step variant) and
gets its identity from its shape. Leaves must still contrast with the
lime island grass (`#c9d77a`) — they do, by value.

### Structure: build forms from overlapping clusters

- Break a mass into **clusters** (leaf puffs, planks, blanket folds, stones).
  Each cluster: light rim upper left, mid body, a **dark crescent lower
  right**. Draw back-to-front (upper/back clusters first) so each front
  cluster cuts into the crescent of the one behind it — that draws the
  internal arcs that make the form read.
- Silhouette: rounded, bumpy where organic (no straight vertical sides on a
  crown), a flat scalloped underside in shade. The pond crown: a dome, widest
  in its lower third, side lobes, tiers of puffs (small lit ones on top, broad
  ones in the middle, dark ones below).
- Keep the outline free of stray off-material pixels (no brown "branch"
  pixels poking through a crown unless they read clearly as branches).
- **Small elements** (lilies, handles, flowers) get a characteristic
  silhouette and colour cluster: the lily = pink petals with white tips round
  a gold heart, on a round pad with a notch, separated from the water by a
  ring of calm, darker, glyph-free water.

### Grounding: contact, cast shadow, roots

- **Contact**: the base flares into the ground (roots as wedges reaching out
  diagonally, a bench's feet widening by a pixel), with a pixel or two of
  grass/blades overlapping the base so it is not "floating".
- **Cast shadow**: a clean oval of one darker terrain tone under the object,
  offset slightly down-right, a pixel lighter at its rim; keep it smaller than
  the object's footprint.
- **Where it lives**: a standalone world object (bench, palm, shop) keeps the
  one shared ground-shadow system (§5a, `SHADOW_SHAPES` / terrain `AO`) — do
  not paint a shadow into its sprite. Only an asset that **carries its own
  ground** (the pond's island) paints contact and cast shadows into that
  ground, as terrain tones.

### Edges: blend into the surroundings with pixels, not letters

- An asset with its own ground edge (pond, garden patch) melts into the
  meadow through **ragged, clustered filled pixels**, dense at the edge and
  thinning out over 2–3 pixels, plus a few small tufts of blades — not a ring
  of `'"` glyphs.
- Use **blend keys** for those pixels: the game pulls a pond's blend palette
  entries halfway toward the ground's grass (`assets.ts`, pond look), so pick
  the raw hex by checking the rendered colour in game (pond: `w #88a862`
  renders ≈ `#a1c67d` next to ground `#a4bd72`–`#a9c376`).

### ASCII pass (last)

- Start from blank; add glyphs only where they explain material or edge:
  ripples (`~`) on light/dark water seams, a few `·` glints; wood grain (`—` /
  `=`) along plank seams; fabric (`·` / `+`) along folds; a bark `|` or two;
  a few leaf `+` on lit puffs; grass tufts at shores and object bases.
- Replace the dense legacy glyphs (`¤ ¥ § & Ø @ % * ‡ † ¬`) with a material
  glyph or a blank cell.
- Check the count against the 10 % target.

### Renderer facts to respect (verified in game)

- `simplifyStructure` (category look `structure`) merges `bg` tones that are
  close in RGB: a sage/teal tone next to water collapsed into the water's
  colour in game. Keep materials apart in colour, and always check in game.
- Canvas renderer (`renderSolid`): a blank cell with a `bg` is still filled;
  a blank cell without one is transparent. Blend keys draw no backing only in
  the DOM fallback.
- Glyph-free calm cells next to animated water stay still; sway only moves
  glyphs of the `sway` keys.

### Procedure

1. **Analyse** the original next to its references: preview sheet
   (`.claude/skills/glyph-asset/preview.cjs`, shows flower, player, palm,
   house) **and** an in-game shot (`/start-editor` → set centre x/y → "preview
   (full window)", never save). Write down: keep / weak (silhouette,
   recognisability, volume, material, texture density, ground relation).
2. **Refine with a script** in the scratchpad that starts from the original
   JSON: material map → tone ramps → per-cell `bg`; hand-drawn overlays for
   the key features (crown, lilies, blanket folds); grounding; edges; ASCII
   pass last.
3. **Check** glyph count, the preview sheet next to the house, and the
   in-game shot; iterate. Show before / after (original vs refined vs house,
   at game scale) and wait for the OK before installing.
4. **Install**: keep grid size, collider, `sway`/`blend` keys, `kind`,
   `scale`, `interactable`, seats/overlays; describe the refinement in
   `generated.refined`; commit only the asset's path.

## 0b. Perspective and embedding (every asset that stands in the world)

An asset is finished when it stands IN the island, not when it looks good on
its sheet. Reference: `boardwalk-tiles` as the bridge and the docks.

### One perspective

- **Seen from the front and from above** (3/4 view). Uprights are drawn
  upright: a post shows its cut top and its front, never a side wall, never an
  isometric diagonal. A reference drawn isometrically (or from the side) is
  turned into this view: keep its parts, proportions and character, not its
  angles.
- **Higher on the screen = further away.** Far parts are drawn first, near
  posts last; the player walks behind the near posts (`front` rects).
- **A bridge that bows** (`stone-bridge`, `scripts/build-stone-bridge.mjs`):
  the near side shows its wall, tall where it stands square to the eye and
  narrowing to an edge where it turns away. `strips` are the walkable rows
  between the rails, `solid` the rails' feet; a fifth number in a `front` rect
  is the row that piece stands on, and it covers only who stands behind it. The
  end towards us is wider.
- **Stairs** in a cliff (src/cliffBrush.ts) lie in a cut through the rock and
  nowhere beyond it: from the dark line under the edge to the wall's foot. Light
  treads, dark fronts; the left rock in shade, the right one lit, and the left
  one's shadow broader towards the foot, where the rock stands higher.
- The **bridge's stone** is cool and pale, the sand and earth round it warm.
  Its rails run on past the paving in the same curve, so that the end posts stand in the ground.
- **Flat stones** by the bridge (`scripts/build-river-stones.mjs`): round, no
  outline, no glyphs. `river-stones-*` are only shadows on the river's bed, drawn
  faintly (`sunk`), so the water moves over them; `shore-stones-*` lie in the
  bank in the sand's tones. Together they lead from the sand into the river.
- What **slopes** changes its depth, not its direction: boards sloping towards
  us look deeper, boards rising towards us shallower. What **sags** moves down
  on the screen, a little outwards, and is a pixel narrower and darker.
- **Light from the upper left**: light left edge and top, dark right edge.
- **One pixel size**: 5 x 3 characters at `scale` .1 with `fixedScale` (half a
  ground block, square on screen).

### Every foot meets what is under it

Decide it foot by foot, from the map, before drawing:

| Under the foot | Drawn | Where |
|---|---|---|
| water | wood turns dark, then takes the water's colour row by row; collar and rings come from the game | asset, plus the foot in `legs` |
| sand | a low heap of sand hides the foot, lit upper left, broken lower edge | `mound(..., SANDY)` |
| soil, path | the same in soil | `mound(..., SOIL)` |
| grass | soil heap or a few blades in front of the foot | `mound` / `tuft` |

- **No foot ends in a straight cut line** on the ground.
- **Ends of bridges and piers lie in the ground**: the way's soil runs up over
  the last board, highest where people walk, with a broken edge. No straight
  edge between boards and terrain.
- The ground's colours in an asset are the terrain's **as seen on screen**
  (pick them from a screenshot), and the asset gets `structure: 0` in
  `SLUG_LOOK`, or merging paints the soil in the wood's colour.

### The ground comes to meet it

- The **path aims at the middle** of the bridge and is as wide there as its
  deck; bridge and stairs share one axis.
- Both ends stand on **firm land** (a small bank reaches out if the shore is
  too far), only the middle is over water.
- A shore under a pier runs on unbroken; rocks, reeds and bushes stand beside
  the ends, never on them.
- What lies flat (a pond) sorts by its upper edge, so plants and the player on
  its bank are drawn over it.

### Check

1. `python3 scripts/check-embedding.py`: legs in the water, ends on land,
   `structure: 0`, pixel size.
2. In-game screenshots at 2x: every end alone, and one with the player on it
   and behind its near posts. Look at each foot and ask: what is it standing in?

## 1. The grid

Everything is drawn on a monospace character grid, and the grid is **not
square**:

- `TILE_CH = 4`, `TILE_LN = 2` — one world tile is 4 characters wide, 2 lines
  tall (`src/world.ts`).
- `CELL_ASPECT ≈ 14 / 8.4 ≈ 1.667` — a single character cell renders about
  1.667x **taller than it is wide** (`src/App.tsx`).

That ratio drives the single most important transcription rule in the
codebase:

> **If a reference image (SVG, pixel-art) was drawn on square cells, double
> every column** — both the glyph and its colour key — before transcribing it.
> One square reference cell = two characters wide, one character tall.
> `FLOWER_PLUS` and the player sprite both apply this. Skipping it
> visibly squishes the art ~1.67x too narrow.

Each entity is then drawn at its own authored resolution and shown in-world at
a per-entity `*_SCALE` constant (`src/world.ts`). Scale is independent of
authored grid size — it decouples "how much detail is in the source art" from
"how big it looks on screen":

| Constant | Value |
|---|---|
| `PLAYER_SCALE` | 0.15 |
| `PALM_SCALE` | 1 |
| `GRASS_SCALE` | 0.2 |
| `FLOWER_PLUS_SCALE` | 0.5 |

A dense, generated sprite (palm) can stay near its native size; a huge,
photo-derived one (player, 48×28 post-doubling) gets scaled way down and is
never drawn as a bare `<pre>` — always through `ColoredSprite`.

### Unified size tiers

Every asset — hand-authored, generated-and-baked, or LLM-crafted (§11) —
belongs to one of three real-world-scale tiers, anchored to specific existing
assets so "how big should this be" always has a concrete answer instead of
being tuned by eye per asset. The numbers below are **measured on-screen
widths** (`authored sprite width × its Ent scale`, or the raw authored width
for the two assets below that use the default scale of 1) — not authored-grid
width, and not the same as the numbers in a couple of older code comments,
which had drifted from the live baked assets (see the callout under the
table):

| Tier | Anchors | On-screen width × height (chars) |
|---|---|---|
| small | flower (`FLOWER_PLUS`, 6×3 authored ×0.5) ≈ 3×1.5; grass (`GRASS_HALM`, 18×7 ×0.2) ≈ 3.6×1.4; dates (`DATE_FRUIT`, scale 1) ≈ 7×7 | |
| medium | player (48×28 authored ×0.15) ≈ 7×4; shopkeeper (`CAT`, scale 1) ≈ 10×4 | |
| large | date palm (`PALM`, scale 1) ≈ 31×23; shop (scale 1) ≈ 29×17; house (≈60×0.35) ≈ 21×15 | |

Width alone isn't a perfectly clean proxy — the player is drawn narrow-but-tall
(7 wide, 4 tall) precisely because it's a standing figure, so its raw width
lands close to a small item's (dates, ~7 wide) even though the two are very
different real-world scales. Judge a new asset's tier by the anchors' overall
*silhouette footprint* (both axes, and the subject's real-world size relative
to a person), not by width in isolation.

For a **hand-authored or generated-and-baked** asset: pick the tier first,
then choose an authored grid size and a `*_SCALE` constant (`world.ts`)
together so `authored width × scale` lands near that tier's anchors — don't
tune scale by eye in isolation from the other assets already in its tier.

For an **LLM-crafted item**: the tier maps directly to a `SIZE_BANDS` size
class (§11) — this on-screen footprint never changes. The rendered glyph
grid itself, however, is bigger than that footprint by `RESOLUTION_MULTIPLIER`
(`spriteConfig.ts`) for extra internal detail, and `ShopItem.scale`
(`src/llm.ts`) is set to compensate 1:1 so the two stay decoupled — see
`spriteConfig.ts`'s `RESOLUTION_MULTIPLIER` comment. `resolveStyle()`'s own
size-word scale (a *player*-chosen display multiplier used elsewhere) is
deliberately NOT applied to crafted items, to avoid the two scale concerns
compounding.

> **A note on the numbers above, for whoever edits this table next:** two of
> them contradict an older anchor comment that used to live in
> `src/craft/spriteConfig.ts` (`"PALM 12×8"`, `"CAT 7×3"`) — those were stale
> relative to the live baked/authored assets (`PALM` bakes at `--cols 48`
> today, `src/data/palm.json`, not the size that produced "12×8"; `CAT` is 10
> wide, not 7). The numbers here were re-measured directly from
> `src/sprites.ts`, `src/data/*.json`, and `world.ts`'s scale constants at the
> time this section was written. If an asset's authored art or scale changes,
> re-measure rather than hand-adjusting this table by feel.

## 2. Anatomy of a sprite

Every static entity is the same triple:

- **sprite** — `string[]`, one row of glyphs per line.
- **colors** — parallel `string[]`, one palette-key character per glyph cell
  (`.` conventionally means "no fill / background").
- **palette** — `Record<string, string>` mapping each key to a colour (hex, or
  a CSS `color-mix()` expression — see §5).

This split lets shape and colour be edited independently and is what
`ColoredSprite` renders. A `perCell` rendering mode exists for sprites that
need every glyph pinned to exactly `1ch` (see §4).

## 3. Two authoring techniques — pick based on density

**Hand-transcribed**, cell-for-cell from a fully-specified reference (an SVG
with exact per-glyph fills, or a pixel-art image with a clear grid): used for
`PLAYER`, `FLOWER_PLUS`, `GRASS_HALM`, `HOUSE`. Practical for anything you can
eyeball and copy by hand — roughly up to a few hundred cells. No bake script;
re-authoring means re-parsing the reference by hand again.

**Generated + baked to JSON**, for anything too dense to hand-author (the palm
is 31×23 = 713 cells, each with its own glyph *and* palette key). The model
lives in `scripts/lib/*.mjs` and a `scripts/build-*.mjs`
script bakes it to `src/data/*.json`, which `sprites.ts` just imports —
**never hand-edit the baked JSON**, edit the generator and re-bake. Generation
is deterministic (same flags → byte-identical output), which is what makes
`--seed`, `--cols`, etc. useful for iterating on the look.

Rule of thumb: if you can count the cells and mentally place each one, hand
transcribe it. If the source is dense/procedural or you want tunable
variations, write a generator instead.

A third technique exists for content that isn't authored ahead of time at
all — the in-game LLM sprite crafting feature generates a sprite live, per
player request. It has its own deliberate constraints; see §11.

## 4. Glyph charset — stay single-width

Prefer plain ASCII (`. : , ' " ~ * # o ^ &` etc.) or Unicode glyphs you've
verified are single-width. **Block/geometric-shape characters (`█ ▪ ∘ ▫`
etc.) are East-Asian-ambiguous-width** and render double-width in CJK-aware
monospace fonts, which shears the whole row.

If an asset's look genuinely needs a solid block glyph (flat "paint by
numbers" fills — `FLOWER_PLUS` and `POND` both do this deliberately),
pair it with:
1. `ColoredSprite`'s `perCell` prop, and
2. a matching `.ent.<kind> span { width: 1ch }` rule in `styles.css`.

This pins every glyph to exactly one character width regardless of the font's
own ambiguous-width table. Don't reach for block glyphs without this pairing.

## 5. Depth without extra outline

Two different depth techniques are in use, chosen by subject:

**Organic / line-art (ferns, palm fronds)** — a sparse→dense **density ramp**,
the same trick a stippled drawing uses. Pick the glyph by how much "ink" a
cell should hold; colour tiers on top of it:

```
.  :  o  *  8  @      sparse ......................... dense
```

A lit edge gets `.`/`o`; a shadowed core gets `8`/`@`. This gives a shape a
near side and a far side with zero extra strokes. All-ASCII deliberately —
same East-Asian-width trap as §4.

**Architecture (buildings)** — buildings are pure contour otherwise, which
reads as a flat wireframe with nothing in front of/behind anything else. So
instead they get **mass + signs**, a 3-step value ramp carried by *both* glyph
and colour:

| Glyph | Role | Density |
|---|---|---|
| `.` | roof fill | sparse — lightest plane, faces the sky |
| `:` | wall fill | mid — the shaded mass, recedes from the outline |
| `#` `[]` `()` `*` `O` | windows/doors/signage | dense — the only thing "lit from inside" |

Every fill character replaces a space the outline already enclosed, so the
silhouette (and collision box) is unchanged by adding fill.

**Ocean** — a third technique again, see §7: four *hard-cutoff* brightness
tiers rather than a smooth gradient, because the crisp edges are what make the
caustics pop.

LLM-crafted items (§11) deliberately skip the density-ramp technique above —
a documented divergence, not an oversight.

## 5a. Shadows — one system (`src/shadows.ts`)

Two different things are both called "shadow"; keep them apart:

- **Shading inside a sprite** (§5): a darker tone of the same material, light
  from the upper left. Never black, never an outline.
- **The ground shadow under an object**: one shared design for everything
  that stands on the ground, defined once in `src/shadows.ts`.

The ground shadow is always:

- a flat **pixel shape on the ground's grid**: pixels of half a ground square,
  snapped to that grid, stepped in at the ends — no blur, no gradient;
- **one colour**, the theme's `player.shadow`;
- **one opacity per layer**, by visual category (§0), never by size;
- **under the foot only** (the drawn extent of the sprite's bottom rows), a
  little wider than it, the foot in the shape's upper row; small — it grounds
  the object, it is not a cast shadow.

| Category | Shadow | Opacity | Where |
|---|---|---|---|
| Player | contact oval, 4 rows | 0.3 (`SHADOW.opacity.player`) | `PlayerShadow.tsx` |
| B functional — shop, palms, bench | one stepped oval (rows `[1,0,1]`) under the whole foot | 0.2 (`SHADOW.opacity.object`) | `SHADOW_SHAPES` |
| A environment — stones, bushes, plants, the house, fences and gates (a lone stake or sign post: round its wood only) | no oval: the terrain darkens the ground round the foot in a narrow ragged ring, 1 ground pixel for small things up to 2 for big ones (by foot width: ≤ ~10 blocks 1 px, ≥ ~24 blocks 2 px; `AO.ring` / `AO.size`) | `AO.dark` × theme `groundShadow` | `terrain.ts` `AO` |
| A environment — grass tufts | their own dark oval with blades | 0.21 | `GrassShadow.tsx` |
| C collectible | none | — | — |

A new functional asset gets a shadow by adding its kind (or slug) to
`SHADOW_SHAPES` with `rows`, `pad`, `foot` (share of the sprite that is its
foot: low for a palm, whose fronds hang beside the trunk) and `lift`. Do not
draw a shadow into the sprite itself, and do not add another shadow layer.
(Where one shape under a foot will not do, as along the stone bridge's rails, the
asset's file brings its rows along as `shade`; they go in the same layer.)
(Only an asset that carries its own ground, like the pond's island, paints
contact and cast shadows into that ground as terrain tones — §0a.)

## 6. Palette policy — fixed hex is the default now

Nearly everything now uses **fixed, hand-chosen hex values**, not colours
derived from a shared day/night variable. An earlier `--c-arch` /
day-night-derived palette scheme existed for architecture and was removed —
the comment trail in `sprites.ts` explicitly notes this. Current policy:

- **Default: fixed hex**, chosen deliberately for the asset (player, flower,
  grass, palm, pond, bridge, house are all fixed hex).
- **Architecture's exception-within-the-default**: `ARCH_PALETTE` (used by
  the shop) derives its 3 tiers from **one** base hex via CSS `color-mix()`,
  so the roof/wall/lit relationship survives if the base colour is ever
  changed — but the base itself is still a fixed, chosen value, not a
  day/night variable.
- **The palm is a documented, deliberate outlier**: its olive-to-rust gradient
  is fixed hex and does **not** shift with the day/night cycle at all, because
  re-deriving that specific look from one themed hue would flatten exactly
  what gives it depth. This is the precedent for future exceptions: it's fine
  to opt an asset out of a shared scheme, but say so in a comment and explain
  the tradeoff — don't let it happen by accident.

## 7. Ocean — a special case, not a static sprite

The ocean isn't a sprite at all; it's generated per animation frame
(`oceanCaustics()`, `src/world.ts`) because caustic drift never wraps/loops.
Notable choices worth reusing for other "living surface" effects:

- **Viewport-bounded compute** — the expensive per-cell noise pass only runs
  within camera bounds (+ a small margin), not the whole map, so cost scales
  with what's on screen. A cheap full-grid clear pass still runs everywhere.
- **One `<pre>` per colour tone**, not a `<span>` per character — six DOM
  elements total for the whole sea instead of one per cell.
- **Hard cutoffs between brightness tiers**, not a gradient — each tier is a
  solid region with a crisp edge, which is what makes the caustics read as
  glints rather than a haze.
- **Saturated, not dark**, as the design intent: "the sea should read as alive
  edge to edge, not as gloom with bright spots on it." Since the art
  direction (§0) it is also **calm**: the base lattice is sparse and banded,
  the caustics softer — the sea is background (category A), not a pattern.

Current ocean palette:

| Layer | Hex | Role |
|---|---|---|
| base lattice | `#50ae93` | body of the water |
| base lattice (lit) | `#225a6e` | shadow tone in the two-tone base |
| caustic tier 0 | `#3d8c96` | darkest tier |
| caustic tier 1 | `#57b3b3` | |
| caustic tier 2 | `#66cdc1` | |
| caustic tier 3 | `#98e6d4` | brightest glints — deliberately the smallest slice of the range |
| shore foam (both bands) | `#a0e1e6` | density (glyph), not colour, separates the two foam bands |

## 8. Collision mask ≠ visual sprite

A sprite's walkable footprint can — and often should — be simpler than its
silhouette. The palm's `PALM_SOLID` mask only has a glyph over the trunk and
the hanging date bundles; the leafy crown is left blank even though `PALM`
draws it, so the player can walk under the canopy but still bumps the trunk.
Don't assume collision has to match the visual outline pixel-for-pixel —
design the mask for how the *space* should feel to walk through.

## 9. Reference: the five current assets

| Asset | Technique | Authored grid | Scale | Palette | Notes |
|---|---|---|---|---|---|
| **Ocean** | Generated per-frame (not a static sprite) | full map, viewport-bounded compute | n/a | 6 fixed hex tones (§7) | 4 hard-cutoff caustic tiers over a 2-tone base + 2-band foam |
| **Flower** (`FLOWER_PLUS`) | Hand-transcribed, column-doubled | 6×3 | 0.5 | 2 keys, fixed hex — petals `#E27E8F`, centre `#f5ec5a` | Solid `█` glyph → needs `perCell` + `1ch` CSS pin (§4) |
| **Grass** (`GRASS_HALM`) | Hand-transcribed, column-doubled | 18×7 | 0.2 | 22 keys, fixed hex, sage→olive ramp | Decorative accent, distinct from the per-region ground-scatter characters (`SCATTER` table, world.ts) |
| **Player** | Hand-transcribed from a reference SVG, colours k-means-reduced from 286 near-unique hexes to 40 | 48×28 (post-doubling) | 0.15 | 40 keys, fixed hex, near-photo gradient | Always drawn via `ColoredSprite`, never a bare `<pre>` — too big for native size |
| **Date palm** (`PALM`) | Generated (`scripts/lib/palm.mjs` → `src/data/palm.json`) | 31×23 | 1 | Fixed hex, olive→rust gradient — **does not** shift with day/night (§6) | Separate cropped `PALM_SOLID` collision mask (§8) + baked `PALM_ANIM` shake animation data |

## 10. Checklist for a new asset

0. **Follow §0a** (refined style, one pass): preserve what works, shared
   vegetation palette, clusters over texture, ≤ ~10 % glyph cells, grounding,
   pixel edges, check in game. Then **§0b**: perspective, every foot in its
   ground, `python3 scripts/check-embedding.py`.
1. **Pick a technique.** Small and fully-specified reference → hand-transcribe.
   Large/dense (hundreds of cells) or you want tunable variants → write a
   generator under `scripts/lib/` and a `scripts/build-*.mjs` baker.
2. **Column-double** if the source was drawn on square cells (§1).
3. **Build the sprite/colors/palette triple** (§2). Reuse an existing palette
   key scheme where the new asset is visually related to one (e.g. share the
   grass ramp for another ground plant).
4. **Choose fixed hex colours** deliberately (§6) — don't wire into a shared
   day/night variable unless one actually still exists and applies. If the
   asset should be an intentional outlier (like the palm), say so in a
   comment.
5. **Pick a depth technique** matching the subject: density ramp for organic
   line-art, mass+signs for solid structures (§5).
6. **Check every glyph for ambiguous width** (§4); add the `perCell` + `1ch`
   CSS pin if you used any block/geometric characters.
7. **Set a `*_SCALE` constant** in `world.ts` sized to how it should look
   in-world, independent of the authored grid.
8. **Give it its ground shadow** from the one shadow system (§5a): a kind
   or slug in `SHADOW_SHAPES` for a functional object, nothing for a
   collectible; never a shadow drawn into the sprite.
9. **Design the collision mask** (if solid) for how the space should feel to
   walk around, not as a copy of the visual silhouette (§8).
10. Document the technique and any deliberate exceptions inline, the way
   `sprites.ts` does for every existing asset — the comment trail here *is*
   the style guide's living source.

## 11. LLM-crafted items — a third authoring technique (deliberately divergent)

> **Since the reference library:** on `/0` and `/3`, crafting first builds items from marked pixel-art references (`src/craft/refCraft.ts`, made with the Glyph Generator; see `docs/GlyphRefMaker.md`). The shape planner below is the fallback, used when no reference fits. The quest test links `/1` and `/2` use only the shape planner.

The in-game crafting feature (`src/craft/spriteGen.ts`, `spriteValidate.ts`,
`spritePipeline.ts`) is a third technique alongside hand-transcription and
generate-and-bake (§3): a small/fast LLM generates a fresh sprite live from
the player's text description, validated and retried on the way to the
player — never persisted or reused as a template. Its constraints diverge
from the rest of this guide in a few specific, deliberate ways, each chosen
for **reliability on a small/fast model** over strict stylistic conformance:

- **No density-shading depth in the LLM's OWN output (diverges from §5) —
  but density-ramp shading now happens anyway, deterministically.** The
  crafting system prompt still forbids the LLM from reasoning about relative
  local ink density itself, for the reliability reason below — but as of the
  region-plan architecture (`spriteGen.ts`'s `planCraft`/`CraftPlan`), the
  LLM never emits glyphs or density at all; it only plans WHERE geometric
  regions go (`RegionSpec`). A local, deterministic renderer
  (`glyphRender.ts`) applies 3-band shading, a ramp, and — per-band —
  texture-glyph variety independently of the shading itself (see
  `glyphRender.ts`'s own header note on why glyph choice and colour/shading
  are deliberately decoupled). So the ORIGINAL reliability argument below
  (a model juggling density reasoning + everything else at once) no longer
  applies to that part of the pipeline; it's kept as policy for what the
  MODEL is asked to do, not a limit on what the final sprite looks like.
  Original tradeoff, still true of the model's own task: a model capable
  enough to reliably reason about relative local ink density *while* holding
  the rest of the grammar together is a bigger/more expensive model than
  this feature's budget allows; silhouette/region-only output is simpler and
  measurably more reliable at this model tier.
- **Stricter than §4's baseline charset policy, not looser.** §4 permits
  block/ambiguous-width glyphs *if* paired with `ColoredSprite`'s `perCell`
  mode and a `1ch` CSS pin. Crafted sprites ban ambiguous-width glyphs
  outright and never use `perCell` — there's no human authoring/review step
  before a crafted sprite reaches the player, so there's no point in the
  pipeline to catch a missed pairing the way a human author would.
  `ALLOWED_CHARS` (`spriteConfig.ts`) is pure ASCII plus a hand-verified
  four-glyph `FACE_SET`; anything else is rejected by
  `spriteValidate.ts`'s codepoint-based `checkChar`.
- **Fixed, small hex palette per part — matches §6, no divergence.** 2-5
  `#rrggbb` keys, assigned per anatomical part, exactly the "fixed hex is the
  default" policy in §6.
- **Size bands anchored to the hand-made world, same principle as
  everywhere else in this doc** — `SIZE_BANDS`/`MAX_SPRITE_WIDTH`
  (`spriteConfig.ts`) are derived directly from the PLAYER/CAT/PALM/HOUSE/SHOP
  hand sprites' own on-screen dimensions, so "duck < player < tree/house"
  falls out by construction instead of being hand-tuned in a vacuum. `
  sizeClass` also starts from a `CATEGORY_SIZE_DEFAULT` prior tied to the
  same small/medium/large tier table defined in §1's "Unified size tiers" —
  Stage 0 (`screenPrompt`) uses it as a strong default and only moves off it
  when the request's own words (a size adjective, an obviously-wrong-scale
  subject) call for something bigger or smaller.
- **Collision is a known future extension point, not implemented.** The
  `solidMask` mechanism (§8, `Ent.solidMask`) has no consumer for crafted
  items today — a crafted item currently only ever becomes inventory, an
  equipped pet/accessory, or a planted crop (a fixed-slot array with no `x`/
  `y`/`Ent`, bypassing world collision entirely). Add mask generation to the
  crafting pipeline only alongside an actual "place a crafted item in the
  world" feature — there is nothing to design against yet.
