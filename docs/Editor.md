# World editor

An in-game editor for the world's layout: where every building, plant and
prop stands, new objects from the asset list, scene markers, and colliders.
It runs only under `pnpm dev` and never ships in the build.

## Workflow

1. `pnpm dev`, open the game, press **E**. The game freezes: clicks go to the
   editor, WASD pans the camera, nothing in the game reacts.
2. Edit (see below).
3. **Ctrl+S** (or **save**). This writes:
   - `src/data/world.json` — moved / removed / placed objects and colliders
   - `src/data/sceneMarkers.json` — scene marker positions
   - `src/data/assets.meta.json` — per-asset settings (label, kind, default scale)
4. Commit and push those files. Cloudflare rebuilds and the live game shows
   the same world.

Nothing is written until you save. A yellow dot means unsaved changes, and
closing the tab with unsaved changes asks first. If one of the files changed on
disk since the page loaded (another tab, a `git pull`), the save is refused with
a message instead of overwriting it: reload to get the new version.

## On the map

| Action | How |
|---|---|
| Select | click an object (or a marker) |
| Move | drag it (whole tiles; hold Shift for ¼ tiles), or arrow keys (Shift: 5 tiles) |
| Pan the camera | drag empty ground, or WASD; the mouse wheel zooms |
| Scale | Alt+wheel, `+` / `-`, or the inspector |
| Rotate | R (Shift+R the other way) |
| Delete / duplicate | Del / Ctrl+D |
| Undo / redo | Ctrl+Z / Ctrl+Y |
| Deselect / cancel placing / close | Esc |

### Several objects and groups

| Action | How |
|---|---|
| Select several | Shift+click adds an object, Shift+click again takes it away (each one gets an outline, an amber box goes round them all) |
| Move / nudge / delete them all | drag any of them; arrows; Del |
| Group | Ctrl+G (Cmd+G on a Mac), or *group* in the panel |
| Ungroup | Ctrl+Shift+G, or *ungroup* |
| Select a group | click any of its objects: the whole group, drag to move it together |
| Just one of a group | click it again while the group is selected (a faint box still shows the group); then it moves on its own |
| Clear the selection | click empty ground, or Esc |

Groups are saved with the world (`groups` in `world.json`: `{ id, members }`) and only matter to the
editor; the game ignores them. Colliders move with their objects as always. Group moves undo in one step.

## Tabs

- **Objects** — every object on the map; click one to select it and jump to
  it. Removed built-in objects are listed at the bottom; click to bring one back.
- **Assets** — everything placeable. Click an asset, then click the map
  (Shift+click keeps placing). Each new object gets its own id (`grasshalm-3`).
- **Markers** — named positions cutscenes read by id. *place*/*move*, then
  click the map; drag them afterwards.
- **Colliders** — two modes, switched at the top of the tab:
  - **boxes** (default): drag on the map to draw a collider box (¼-tile steps,
    Shift: whole tiles). Click a box to select it: drag it to move, drag a
    corner to resize, click the red **×** at its top-right (or Del) to delete.
    Drawn on an object (the house), a box belongs to it and moves with it;
    anywhere else it's on the map. A box stops the player's feet on every tile
    it touches (the player still walks whole tiles). Saved as `colliderBoxes`
    in `world.json`; shown in cyan.
  - **tiles**: every collider is shown in red. Click a tile to flip it:
  a blocking tile stops blocking, an empty one starts. Drag to flip many (a
  drag keeps doing what its first tile did). A new blocking tile inside the
  *selected* object becomes part of that object's collider (it moves with it;
  stored per asset, so every copy gets it). Anywhere else it's a map tile of
  its own (orange), saved in `world.json` as `blockedTiles`. Blocking tiles
  stop the player's feet, like the buildings do.
  - **Object collision** (src/collision.ts): objects collide by their own
    sprite pixels. Select one: its Collision box switches it on / off (its own
    setting, or its whole asset type's). **mask…** opens the **Collision Mask
    Editor** (src/editor/MaskEditor.tsx), for *this object* or *all copies of
    its asset*:
    - modes **Auto** (generated from the sprite), **Custom** (hand-edited; the
      first time a copy of the mask in force), **Off** (no collision);
    - **brush** (B) adds collision, **eraser** (E) removes it, **pen** (P) or
      **rect** (R), size 1–16 (`[` `]`); right mouse does the opposite; a stroke
      is joined up however fast you drag (tablets too) and is one undo step;
    - wheel zooms at the pointer, Space-drag or the middle button pans; grid (G),
      collision overlay (V), sprite (S); **reset to auto** drops the mask;
    - red = collides, green hatched = drawn but walkable, checkerboard =
      transparent; outlined = differs from the automatic mask.
    Custom masks are saved apart from the sprite, in `world.json`
    `collision.masks` (per asset) and `collision.objectMasks` (per object; it
    beats the asset's). They are never regenerated: if the sprite is redrawn the
    mask stays and the editor (and the Colliders tab) asks you to keep it,
    regenerate it, or, for a new size, lay it on at the top left or the bottom
    centre (cells it doesn't reach use the automatic mask meanwhile).
- **Intro** — the intro narration editor (it has its own save button).
- **Ground** — paint dirt, meadow, stone ground, beach sand and stepping stones onto the land (its own save button). See docs/Theme.md.
- **Theme** — the environment colours (grass, sand, water, palms, flowers) and a colour grade, live, with presets; its own save button. See docs/Theme.md.
- The start screen is no longer edited here: it has its own map and its own
  editor, `/start-editor` (see below). The *start screen ↗* button in the
  editor's header opens it.

The inspector (shown when something is selected) edits x, y, scale and
rotation; for placed objects also their kind, and for new assets the
settings every copy shares.

Its **Colour** group recolours just that object: saturation and brightness
(100% = as drawn) and tint (turns the hue, −180°…180°); *reset colours*
puts it back. Saved per object (`look` in `world.json`), for placed and
built-in objects alike.

The wayfinder sign, the Wayfinder (v4) and the Glyph Generator's wooden directional sign are made
of parts (`src/wayfinder.ts`, `layers` in their asset files): the inspector has a
**Sign** group to flip the whole sign and, per board (top / middle / bottom),
point it the other way or tilt it (−30°…+30°). The pictures on the boards
(house, shop, pond) never mirror. Saved per placement (`sign` in `world.json`).

Mitchy and the garden can be moved but not removed (the game needs them);
moving the house brings its door, chair and clothesline hotspots along.

## The editor window

The editor is a window: drag it by its title bar, resize it from either lower
corner, `–` folds it to the title bar, `□` maximises it. Where it sits and how
big it is stays in `localStorage` (`wed-window`).

## Verlauf (history)

Every save from every tab (objects, markers, assets, start screen and its
layouts, theme, ground, seats, models, Wasser, the intro's texts, stylesheet
and stills, the old intro clips) goes through `saveTracked` in
`vite.config.ts`: the files' content before and after the save is copied to
`editor-history/<id>/before|after/`, with a `meta.json`. The **Verlauf** tab
lists them by day and area; **zu diesem Stand** writes the files back as they
were right after that save, **Stand davor** as they were right before it.
A restore is itself a new entry, and the page reloads afterwards.
`editor-history/` is git-ignored (the newest 400 entries are kept).

## Wasser tab

The shore water's numbers (`src/shoreWater.ts`), live while the sea moves
behind the window: the wave field, the swash on the beach, the foam, the
crests outside, wet sand, the glints, and the grey stones in the water
(foam round them as soon as a wave touches one, spray, a trail behind, drips
as the water falls back). Presets: Sommerbrise (the default),
Friedlich, Wie früher. **Wasser speichern** writes `src/data/shoreWater.json`.

## Intro tab

The intro cinematic as one simulation, in a preview (`/intro-player?embed=1`):
the timeline shows its sequences (`SHOT_LIST` in `src/cinematic/config.ts`).
Pick one and the slider covers only that sequence: step it frame by frame
(30 per second) or play it, looped if you like, at 0.25–1×. **Ganzes Intro im
neuen Tab abspielen** opens `/intro-player`: the whole intro like a video, its
bar fading out after 2 s without the mouse (Space play/pause, ←/→ 5 s, F full
screen). The player never hands over to the game and never touches a save.

- **Bilder**: replace any of the eight stills (PNG, JPG, WebP). The picture is
  fitted to 1672 × 643 and written as `public/intro/cinematic/0N-shot.webp`;
  the laptop screen stays where it was measured in the old still.
- **Texte**: the title, the notification, the laptop clock per still and every
  mail. The preview shows the draft after a short pause; **Texte speichern**
  writes only what differs from the code's texts to
  `src/data/introCinematic.json` (`src/cinematic/overrides.ts` lays it over
  `config.ts` / `emails.ts`).
- **CSS**: `src/cinematic/cinematic.css`, applied to the preview while typing;
  **CSS speichern** writes the file.
- **Alte Clips (nicht verwendet)**: the former laptop/MYLL prologue and its
  narration beats (only `/intro-old` plays it).

## Start editor (`/start-editor`)

The start screen shows a map of its own, not the game's world:
`src/data/startmap.json` (a world document: its objects and the start
screen's layout, `startScreen`) and `src/data/startground.json` (its ground
paint). It began as a copy of the game's world and is independent of it: the
game never loads these files (the start screen fetches them as a chunk of
its own, `src/startmapData.ts`), and nothing done here changes the game.

1. `pnpm dev`, open **`/start-editor`**. It opens straight on the map, on
   the Start screen tab's frame, without the game's HUD.
2. Edit:
   - **Start screen** — the yellow frame is what the start screen shows in
     this browser window, with its **real title and buttons** (the same
     component as the start screen itself, so they always look as they do
     there). Drag the frame's label to move it, its corner to zoom (or the
     zoom slider), and drag the player. *preview (full window)* shows the
     start screen exactly as players see it (Esc closes it). In the new
     design the title and the buttons are placed by `design-v2.css`; under
     `/alt` (old design) they're dragged in the frame as before.
     The **Title** and **Buttons** groups set, for the new design, the
     title's size, letter spacing, place and alignment (which point of it
     stands at x: left, centre, right), and the buttons' width, height, text
     size, padding (inside each button), gap between them, place, the
     column's alignment and the words' alignment; drag the title or the
     buttons in the frame to move them. *reset* goes back to the
     stylesheet's values. Saved in `startScreen.design2` (shares of the
     screen); phones keep their own layout.
   - **Assets** — click an asset, then the map (Shift+click keeps placing).
   - **Objects** — select, move, scale, rotate, delete anything on the map.
   - **Ground** — the island and its ground:
     - **Land** grows the island: paint land into the sea and the coast, its
       sand rim and the shallows follow. **Water** takes land away (the main
       and the shop island, and painted land). The coast is rebuilt when a
       stroke ends. Saved as `land` in `startground.json`.
     - **Grass**, **Sand**, **Stone** (and Dirt, Meadow, stepping stones)
       paint anywhere on land, the beach and the bushes included
       (`paintsSand` in `startground.json`; the game's ground paints grass
       only). Erase goes back to the ground as drawn, not the shape.
3. **Layouts** (top of the Start screen tab): *save as layout* keeps what the
   editor shows now — map, layout and ground — under a name in
   `src/data/startmaps/<name>.json`; *load* puts a layout back in the editor,
   *update* overwrites it with the current state, *delete* removes it. The
   live start screen is always the one saved with Ctrl+S, so switching is
   load, then Ctrl+S. Commit the layout files to keep them.
4. **Live:** a start screen open in another tab (`/`) follows every change at
   once, before saving.
5. **Ctrl+S** (or *save*) writes `startmap.json` and `startground.json`.
   Commit and push them to update the live start screen.

The islands' shapes start as the game's; Land and Water change them for the start map only.

## Adding a new asset

Put a sprite file into `src/data/assets/<slug>.json`:

```json
{ "sprite": ["..."], "colors": ["..."], "palette": { "a": "#rrggbb" },
  "solid": ["..."], "scale": 0.4, "label": "Oak", "kind": "decor" }
```

Only `sprite` is required (`colors`/`palette` colour it, `bg` optionally
gives each cell its own background colour — palette keys, `.` = the usual
darkened backing — for tile art like `boardwalk-tiles.json`; `solid` is its
collider; the rest are defaults you can also change in the editor). Reload and
it's in the **Assets** tab under **New**. `scripts/svg-glyph-to-asset.mjs` and
the "make an asset from an image" section of the Assets tab both produce these
files. See `docs/AssetTranscriptionWorkflow.md`.

Kinds a placed asset can have:
- **decor:** just drawn;
- **boulder:** drawn solid, with an opaque backing per cell, on one canvas; the player's feet stop at its drawn cells. Used for the stones, bushes and glyph ponds.
- **grasshalm** (the grass tuft): drawn filled the same way, but never blocks: you walk through it.
- **ground:** drawn under everything, like grass;
- **landscape:** like the cliff;
- **bridge:** drawn over water;
- one of the collectables.

Anything with new behaviour needs code.

## Mitchy's look

There is only one Mitchy, but his art can be swapped:

1. Give an asset file `"kind": "cat"` (and `"headRows"`: how many rows from the top make his portrait).
2. In the **Assets** tab, under **Mitchy's look**, click a look (**Original** is his first art).

The look changes at once everywhere he is drawn:
- in the world;
- the chat and menu portraits;
- the rating screens;
- the map.

He keeps his height: the scale follows the art's row count. A look is never placed on its own. The choice is saved with the world (`mitchyLook` in `world.json`). An asset of kind `cat` gets its own painted collider, like any other.

## Where it lives

- `src/editor/useWorldEditor.ts` — editor state, input, save
- `src/editor/EditorPanel.tsx`, `src/editor/EditorLayers.tsx` — panel and on-map overlays
- `src/assets.ts` — the asset registry
- `src/world.ts` (`buildStructEnts`) — applies `world.json` when the game loads
- `vite.config.ts` (`worldEditorSavePlugin`) — the dev-only save endpoint

## Brushes tab

Paints plants and transitions by dragging. Each brush has its own sliders, and *Erase* takes back only what
that brush painted. One drag is one undo step; *new seed* and *repaint last stroke* try the same stroke again.

- **Cliff** (new layout only, /1c): paint the ground that is *high*, take it down, let an edge *run out* (the wall gets
  lower and ends softly, and the player can walk up there), cut *stairs* into it or close it again. The worn outline, the
  wall, its light grass edge and its shadow follow by themselves (`src/cliffBrush.ts`, values in `artDirection.ts`
  `CLIFF_LOOK`), and walking follows what is drawn. It paints the levels of the Elevation tab: own undo, saved with Ctrl+S
  into `elevation.json`.
- **Path** (new layout only): drag the middle of a path. Its width is stored at every point; both edges swing on their
  own, bends and crossings get wider, and core, darker earth and grass tufts follow (`src/pathBrush.ts`, `PATH_LOOK`).
  *Width* changes a path that is there where you drag along it; *Erase* cuts it. Near stairs, a bridge or a pier the end
  takes their width; it can stop rounded, break up into paving stones or run out in the sand (*Auto* picks). Every noise
  is read at the place on the map, so drawing on never changes what is there.
- **Tall grass**: the meadow grass (`grass-new-meadow-a/b/c`) in loose groups.
- **Height blend**: how the light green of high ground runs into the middle green (softness, width, contrast, broken edge).
- **Grass → sand**: a clear edge between the two, with grass only close to the line.
- **Bushes**: `bush-simple` in groups, a big one with smaller ones beside it.

The brushes plant only assets that stand on /1b. Painted plants are ordinary objects (ids `paint-…`): select, move or
delete them as usual. The two transitions are saved as strokes in `world.json` → `strokes`
(`src/terrainStrokes.ts`, `src/editor/plantBrush.ts`).

## Two layouts: /1b and /1c

`/1c` is /1b with the new island and its own save. Its data lies in `src/data/1c/` and is picked in `src/layout.ts`;
every other link reads `src/data/`. To edit the new island, open `/test?layout=1c`: saving then writes to
`src/data/1c/` only. `python3 scripts/build-island-layout.py` rebuilds it and keeps painted plants and strokes, the
paths included (`--paths` lays the script's own paths anew).

## The main island's shape

The main island and the shop island are baked from a picture: `assets/refs/island-map-ref.webp` →
`python3 scripts/bake-island.py [main|shop]` (numpy, scipy, Pillow) → `src/data/mainIsland.json` /
`src/data/shopIsland.json` (the picture's left and right island).
Every ground cell gets one class: water, grass, sand, cliff face (blocks walking) or
a stone in the water. Trees, ponds, paths and buildings in the picture all count as
grass. `world.ts` turns the land into the coast field that walking, boats and sea
routes use. `terrain.ts` draws each cell by its class. To change an island, edit
the picture (or the script's per-island crop / origin / ignore boxes) and re-run the script. The boat trips go
ashore at the `quest.shopLanding` scene marker (the shop island's south beach).
The painted ground from before the new island is kept in
`assets/refs/ground-before-island-v2.json`.

## Islands tab

Drag an island on the map to move it, in whole tiles. Grab its land or the water right round it. A dashed outline
shows each island's bounds and follows the drag. The ground is redrawn when you let go.

- **take everything on it along** (on by default): objects on the island (or just off its shore), the scene markers
  there and its free collider boxes move with it. Off: they stay put and only the island moves.
- **reset** puts an island back where it was made. What stands on it stays where it is.
- Painted ground never moves.

Moves are saved with the world (`world.json` → `islands`, whole-tile offsets by island index) and undo like any
other edit.

## Fences

Assets → **Fences** has a modular glyph fence (`src/fence.ts`) in two woods (red-brown and light):

- **rail**: the fence seen from the front, one tile; rails join up end to end.
- **upright**: the fence running down the screen, one tile.
- **post**: a lone post for row ends and corners.
- **gate**: 4 tiles, a post at each end. In the game, walking up to it shows **[F] open the gate**. Opening it swaps in
  the open drawing (leaves swung in), and only its posts block, so the player walks through. F again closes it.
  Open gates are kept in the save.
- **sign board**: the wooden sign, plain or with a notice pinned on.

Click places one piece. **Shift + drag** with a fence piece armed lays a row of it as long as the drag, across or down,
whichever way you drag furthest. The row is one undo step. Fence pieces block the tile(s) they stand on (the open gate
only its two post tiles).

The look is one of three designs (`FENCE_DESIGN` in `src/fence.ts`): `latte` (picket fence after
`assets/refs/fence/picket-fence-sheet.webp`), `rustic` (round bark posts and sagging log rails) or `pastel` (painted
round-topped pickets in a scallop, rosé or cream). All pieces are drawn at scale 1/3, the fence's density on the
glyph-asset size ladder: a tile is 12 glyphs x 6 rows. A placed piece always draws at that scale (a scale an older
placement saved is ignored), because the pieces only join up on the tile grid.

**No two pieces alike, the same piece always alike.** Each placement gets one of 32 variants from its position:
`seed = h(round(8x), round(8y)) mod 32` (`h` a 32-bit integer hash). From the seed, every post and picket `k` leans by
`θ = (u(seed, 2k) − ½) · 2 · θmax` (row `r` shifts `round(tan θ · (rFoot − r) · 5/3)` glyphs, so the foot stays put)
and stands `floor(u(seed, 2k+1) · (hmax+1))` rows lower; every grass blade in column `c` gets its length, bend and tone
from `u(seed, 100 + c)`, `u(seed, 200 + c)`, `u(seed, 300 + c)` (`u = h / 2³²`), and grows grass at all only if
`u(seed, 600 + c) < ρ` (the design's grass cover; `pastel` keeps it to ~15 % of the foot). Rails stay on fixed rows and run to the
tile's edges, so a row still joins up. The full formula is in the header of `src/fence.ts`.

**The foot.** Below its tile every piece has two more rows of grass: blades in the theme's ground and grass-tuft greens
stand in front of the posts' feet, reach over the tile's edge, and thin out into a soft shade and single bare tips
(drawn without a backing). The terrain shades the ground round the foot (`terrain.ts` AO, like under palms and
stones), so the fence grows out of the grass instead of standing on it with a hard edge. Those rows never block and
don't count for the piece's size when placing or laying rows. The modular fence has no dark contact-shadow ovals.
