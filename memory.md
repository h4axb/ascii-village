# memory.md: every change, briefly

All commits of the project, newest first, grouped by day (times in UTC).
Merged pull requests are marked **PR**. Generated from git by
`node scripts/update-memory.mjs` and refreshed after every push, so it
always matches the history: to go back to any state, use its hash
(`git show <hash>`, `git checkout <hash> -- <file>`).

61 commits, 32 merged pull requests, 8 days.

## 2026-12-22

| Time | Commit | Change |
|---|---|---|
| 12:44 | `f83753e` | Editor: all cloud shadow parameters, live |
| 12:31 | `dc30972` | **PR #80** merged (h4axb/claude/cloud-shadows-1797940448): Cloud shadows: single drifting clouds |
| 12:23 | `6f4a989` | **PR #79** merged (h4axb/claude/serene-cray-xpves9): No black button hover, smooth coconut fall, refresh stays in the game |
| 12:22 | `f68dc7e` | No black button hover, smooth coconut fall, refresh stays in the game |
| 12:02 | `461e9b0` | Cloud shadows: single drifting clouds with random spawns instead of a tiled texture |
| 11:33 | `f6fa07b` | **PR #78** merged (h4axb/claude/quest-paper-stack-1797937392): Quest panel: paper stack with a peeking middle sheet |
| 11:32 | `f705c28` | Quest panel: no dog-ear, middle sheet runs to the card's right edge |
| 11:25 | `7d143ab` | Quest panel: middle sheet less tilted, subtle dog-ear on the card |
| 11:03 | `afc4378` | Quest panel: thicker paper stack with a peeking middle sheet |
| 00:49 | `293c36d` | **PR #77** merged (h4axb/claude/collision-slide-1797859936): Merge pull request #76 from h4axb/main |
| 00:48 | `d3f7665` | **PR #76** merged (h4axb/main): Merge pull request #74 from h4axb/claude/collision-slide-1797859936 |
| 00:45 | `158a077` | **PR #74** merged (h4axb/claude/collision-slide-1797859936): Claude/collision slide 1797859936 |
| 00:44 | `e94159a` | **PR #75** merged (h4axb/claude/cloud-shadows-1797894299): Merge claude/cloud-shadows-1797894299 |
| 00:39 | `aeead80` | **PR #73** merged (h4axb/claude/mitchy-redesign-1797622554): Mitchy: new vest look with reference proportions and ears |
| 00:38 | `6dd0ac8` | Mitchy: ears from the ear reference, eyes from the first aspect-corrected trace |
| 00:35 | `4c620b5` | Mitchy: new vest look with the reference's proportions and ears |

## 2026-12-21

| Time | Commit | Change |
|---|---|---|
| 23:08 | `3f8ace2` | Cloud shadows: soft clouds drifting slowly over the island |
| 13:54 | `dd89020` | Gliding along a collider: no more back-and-forth, slower, straight to the edge |
| 13:39 | `28b1d33` | house collision change |
| 13:32 | `be285e8` | **PR #72** merged (h4axb/claude/collision-mask-editor-1797858315): Claude/collision mask editor 1797858315 |
| 13:30 | `b05f42f` | Collision Mask Editor: Auto / Custom / Off, brush, eraser, rect, zoom and pan |
| 13:11 | `fe01706` | Collision Mask Editor: paint an asset's collision mask pixel by pixel without touching its sprite |
| 13:10 | `4a11478` | Garden: fence as single pieces, dirt slots movable in the editor |
| 12:55 | `ec2efcf` | **PR #71** merged (h4axb/claude/pixel-collision-1797856299): Claude/pixel collision 1797856299 |
| 12:53 | `f1cf5e1` | Pixel-precise collision: masks from sprite pixels, feet collider, cliff rock cells, editor switches and overlay |

## 2026-12-20

| Time | Commit | Change |
|---|---|---|
| 12:25 | `89b7fc3` | **PR #70** merged (h4axb/claude/garden-dirt-1797767838): Garden: brown picket fence open top and bottom, placeable dirt slots |
| 12:23 | `dbdde85` | **PR #69** merged (h4axb/claude/house-ground-1797622126): Style guide §0a, refined bench, house/shop shadows, house ground |
| 12:15 | `9086fa5` | Garden slots: rounded squares with square pixel details, grass-only transition |
| 12:04 | `53779ee` | Garden: brown picket fence open top and bottom, placeable dirt slots |

## 2026-12-18

| Time | Commit | Change |
|---|---|---|
| 19:33 | `45b9df0` | House: natural ground round its base (earth, pebbles, meadow-toned grass tufts, a softer shadow) |
| 19:27 | `fb1d1c9` | House and shop: cast shadows and a grass transition at their foot |
| 19:10 | `27e457c` | Bench: refined style (§0a), grass at its feet, a cast shadow |
| 15:20 | `a8d4bd4` | Style guide: one-pass refinement recipe from the pond (§0a) |
| 15:15 | `33de0a7` | **PR #68** merged (h4axb/claude/pond-refine-1797606705): Claude/pond refine 1797606705 |
| 15:15 | `43e90b7` | **PR #67** merged (h4axb/claude/loving-maxwell-qzacpq): Merge pull request #66 from h4axb/main |
| 15:11 | `04a8230` | Pond: island tree, lilies and shore refined |
| 14:43 | `f05b8f2` | **PR #66** merged (h4axb/main): , |
| 14:13 | `095dedf` | new island elevation |
| 14:01 | `30ec7f4` | **PR #65** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 13:57 | `fdf4b1b` | Elevation tab: paint levels on any island, cliffs by hand, erase levels |
| 13:42 | `62455d5` | Terrain: three terraced levels with rock faces, stairs and slopes |

## 2026-12-16

| Time | Commit | Change |
|---|---|---|
| 14:16 | `68fb27a` | Loading screens: the reload screen plays the looping signs video too (the script-driven signs froze after their first stroke) and fades out over the game's first screen; the iris shows the signs at once and opens while they fade (no beige-only moment) |
| 14:07 | `bebe8c5` | Interaction F: the same gap above every object (an object's drawn box includes its overlay glyphs: the coconut's nut) |
| 14:04 | `70b2e60` | Interaction F centred above the object (height, ring and size controls, no shadow, per-asset nudge); palm and coconut in the editor gallery; doors as one rectangle round the whole door; the iris loading signs as a looping video so they keep moving while the game mounts |
| 13:35 | `5c39832` | Quest panel grows with its step (fixed gap to the bookmark); loading signs loop until the next screen is ready; interaction outline for every interactable (doors as rings, gate wings, crops per look, pond, boat), all of the F under the object; world editor Interact tab (global look, gallery with drag-to-place F, per-asset overrides, save/copy JSON) |

## 2026-12-15

| Time | Commit | Change |
|---|---|---|
| 15:25 | `c49b75f` | Interaction badge: its ring lies under the object, only the key on top; quest panel buttons don't take focus on click (no browser focus frame) |
| 15:22 | `e1597d4` | Interaction outline: flat and tight to the object's shape; the object casts a hard shadow on it right and below (light from the top left); no edge round the F ring |
| 15:16 | `f15ed35` | Interaction outline: a hard edge in its darker tone right and below (light from the top left), the F badge's ring too |
| 15:13 | `76d7e77` | Interaction outline: a light-yellow outline round the shape of what's under the mouse or in reach, and in reach an F badge on its top-right (new design) |
| 14:54 | `65545f4` | Quest panel: task text in the preview's proportion, no dark hover on its buttons, a hovered bookmark stays under the paper, paper and bookmarks fold as one |
| 14:35 | `54b98a4` | Quest panel: the tear-off notepad in the new design (post-it bookmarks, fold to the screen edge, a finished step torn off with its bookmark) |
| 13:02 | `3571c76` | Start → game: the loading signs play one full round from the first beige frame, then the game mounts and the iris opens (the intro film now starts on its title card) |
| 12:09 | `80c7884` | **PR #64** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 12:05 | `1086133` | Start → game: a classic iris (closes to the middle 600 ms, beige until the game is ready, opens from the player 700 ms; the intro film starts directly); loading screens beige instead of black, the signs play a full round once shown |
| 00:06 | `a170a47` | **PR #63** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 00:01 | `66a80db` | Loading screen: the Garten loader (~ v + * on cream) from the first moment the page loads; Start/Continue/New Game open a soft circle from the middle onto it and close back onto the game |

## 2026-12-14

| Time | Commit | Change |
|---|---|---|
| 22:58 | `fe30848` | Journal: Files sub page under Project Log (every file by month, grid/list, type filter, search, a link to where each is used) |
| 21:34 | `9b19d4a` | Start screen: no flash of the finished title on load; the page opens from black |
| 21:30 | `165068f` | Water: waves at the grey stones - foam round a stone as soon as a slanted wave touches it, spray, a trail behind, drips as it falls back |
| 21:16 | `597d29a` | **PR #62** merged (h4axb/main): Merge pull request #61 from h4axb/claude/loving-maxwell-qzacpq |
| 17:43 | `ff2a656` | **PR #61** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 17:39 | `c74b65a` | Start screen: the title emerges pixel by pixel like the intro's door, then keeps boiling on a loop; the menu fades in after it |
| 17:36 | `81bfeba` | **PR #60** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 17:31 | `36c7e34` | memory.md: every change briefly, generated from git (scripts/update-memory.mjs); CLAUDE.md rule to refresh it with every push |
| 17:14 | `73f72b2` | Docs: the in-game UI/UX design system |
| 16:56 | `d6fd808` | **PR #59** merged (h4axb/main): Merge pull request #58 from h4axb/claude/loving-maxwell-qzacpq |
| 16:53 | `d5ff66a` | **PR #58** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 16:52 | `22e14f8` | Editor: a movable window, a save history, a Wasser tab and an intro editor with player |
| 16:23 | `0b791db` | **PR #57** merged (h4axb/main): Merge pull request #56 from h4axb/claude/loving-maxwell-qzacpq |
| 16:22 | `4e9610c` | **PR #56** merged (h4axb/claude/loving-maxwell-qzacpq): Water: one wave field for swell crests, swash, foam and wet sand (Was… |
| 16:21 | `26d8878` | Water: one wave field for swell crests, swash, foam and wet sand (Wasser-Labor values) |

## 2026-12-13

| Time | Commit | Change |
|---|---|---|
| 23:32 | `fce680b` | **PR #55** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 23:31 | `f6a8549` | Side walk: the frames painted in the Sprite-Werkstatt (side-view straw hat), frames 2/3 repeat 0/1; right eye zone one cell wider |
| 22:47 | `60e0c8c` | **PR #54** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 22:43 | `117c673` | Walk down: sprinting (Shift) uses the frames with the lifted leg cut off completely, walking keeps the peeking grey sole |
| 22:13 | `92cfcf2` | Walk down: two grey sole pixels centred under the three (frames 1 and 3) |
| 22:10 | `e54b0f2` | Walk down: the peeking shoe row is the grey sole instead of the white |
| 22:09 | `fabe892` | Walk down: a row of the lifted shoe's white peeks out under the shorts (frames 1 and 3) |
| 22:06 | `5f0b718` | Merge remote-tracking branch 'origin/main' into claude/loving-maxwell-qzacpq |
| 21:47 | `89b663e` | **PR #53** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 21:46 | `01c8ba1` | Craft Lab: api.ts header punctuation |
| 21:46 | `87e52ae` | Craft Lab: tidy the api.ts header comment |
| 21:46 | `ddb3523` | Remove references to the deleted crafting-generator docs |
| 21:45 | `d3b6309` | Docs: remove the outdated crafting-generator analysis and proposals (they predate the /1b image crafting) |
| 21:37 | `288b433` | **PR #52** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 21:33 | `4aac2f1` | Craft Lab: post-processing of a model picture (cleanRaster: outer outline, inner lines, holes, specks) |
| 21:29 | `1de3253` | Companion follows the player's path from the same rAF loop as the player: smooth at walking and dash speed, shadow in the same frame |
| 21:18 | `2a3a157` | **PR #51** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 21:14 | `2d6a0c9` | Paint workshop: write the save right after saving a painted item, so a reload keeps the paint |
| 21:04 | `2efc366` | Merge remote-tracking branch 'origin/main' into claude/loving-maxwell-qzacpq |
| 20:50 | `a804207` | **PR #50** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 20:41 | `c8b80f4` | Merge remote-tracking branch 'origin/main' into claude/loving-maxwell-qzacpq |
| 18:35 | `104b5b0` | **PR #49** merged (h4axb/claude/loving-maxwell-qzacpq) |
