# memory.md: every change, briefly

All commits of the project, newest first, grouped by day (times in UTC).
Merged pull requests are marked **PR**. Generated from git by
`node scripts/update-memory.mjs` and refreshed after every push, so it
always matches the history: to go back to any state, use its hash
(`git show <hash>`, `git checkout <hash> -- <file>`).

1115 commits, 96 merged pull requests, 80 days.

## 2026-12-31

| Time | Commit | Change |
|---|---|---|
| 14:50 | `7ec3eb8` | Hand slot: a click turns its label into Equip or Unequip, no box |
| 14:38 | `7e0e50b` | Birthday: the workshop's text field beside Read it, resting |
| 14:27 | `86d7865` | Rating: Done in Craft it's place, at least one tag; birthday field without words around it |
| 14:20 | `b8cffe2` | Birthday typed as DD.MM.YYYY with a shake, larger part 2 page, Done rests while a tag is typed |
| 14:09 | `49ba23e` | New look for rating, birthday, quest complete, part 2 page and map pins |
| 01:18 | `d214250` | Walking moves every frame: starts and stops at once, one speed in every direction; far-off objects and clouds cost nothing |
| 00:42 | `539d5b9` | **PR #99** merged (h4axb/claude/dazzling-pascal-f5993s): Click panels in the F prompt’s words, no map hint after the intro |
| 00:39 | `3bb31e5` | Click panels: the F prompt's wording as the question, one panel for all; no map hint after the intro |
| 00:05 | `a6edd43` | **PR #98** merged (h4axb/claude/dazzling-pascal-f5993s): English text review: new game texts, safer crafting, unified notices |
| 00:03 | `d7772f0` | Help bubble flat and cream, one yellow key cap everywhere |

## 2026-12-30

| Time | Commit | Change |
|---|---|---|
| 23:54 | `2d2d985` | Backup is one line everywhere, explained by its "?"; workshop questions use the game's one blur layer |
| 23:44 | `341ce91` | White panels without shadow, help bubble without outline, 32 px above the buttons |
| 23:38 | `d343bc0` | Workshop questions: even blur without sharp edges; help bubble right under its word |
| 23:32 | `6729808` | White panels without any line (achievements keep theirs), smaller "?" beside the backup |
| 23:15 | `1f95a3e` | Panels: no outline, buttons in line with the title, help bubble under the panel |
| 22:52 | `cc633cd` | New notices, bubble and craft panel use the design system's own units |
| 22:26 | `a180ce2` | Game texts after the English review; crafting never resends on its own |
| 16:22 | `e225954` | **PR #97** merged (h4axb/claude/hopeful-cori-twtquf): Quest panel: lifted page corner and page stack; UI/UX checklist |
| 16:13 | `7b0e500` | Quest panel: the two lowest pages closer together, as in perspective |
| 16:11 | `a31f797` | **PR #96** merged (h4axb/claude/autosave-recovery): Design system: one-page summary and corrections |
| 16:09 | `904fd8d` | Design system: outdated lines corrected to the live look |
| 16:08 | `14f4499` | Design system summed up on one page |
| 16:06 | `4943bed` | Quest panel: two more pages in the stack |
| 16:00 | `04bbac7` | Quest panel: lifted page corner and a clean page stack |
| 15:30 | `bf4d716` | **PR #95** merged (h4axb/claude/autosave-recovery): Autosave, self-repair and the missing states |
| 15:27 | `f128150` | Design system: the button table with its two states |
| 15:26 | `42ecf5c` | Autosave, self-repair and the missing states; two button states everywhere |
| 15:13 | `cdc95d8` | Finished look: missing states and four open screens in one list |
| 14:16 | `936bb5c` | UI/UX checklist for game changes, linked from CLAUDE.md |
| 01:07 | `959b2a2` | **PR #94** merged (h4axb/claude/paint-mode-redesign): Paint mode, calmer panels and one design system for the windows |
| 01:06 | `7485eb9` | New look for inventory, shop, dialogue answers, Recraft and map |

## 2026-12-29

| Time | Commit | Change |
|---|---|---|
| 20:12 | `b216e5e` | One blur behind every panel: map, rating, name entry and workshop questions too |
| 19:59 | `ad0531b` | Panels: unselected buttons quiet (lighter text and icons, no box) |
| 19:53 | `d7578d5` | Panels: dark text on the selected yellow button |
| 19:11 | `633c460` | Small panels on the game's own tokens: ink, hard edge, line icons, type scale |
| 19:02 | `5763a8a` | Settings as menu rows, one hover for all panel buttons, one page per hint |
| 18:44 | `a4a3ec4` | Small panels on paper: no orange bar, one yellow button, inline key hints, key words semibold |
| 18:04 | `a3068df` | Crafting chat: Mitchy types message by message, start tags, orange panel tops, keys in the buttons |
| 17:36 | `11fd495` | **PR #93** merged (h4axb/claude/paint-mode-redesign): Paint mode redesign |
| 17:35 | `d017870` | Paint panel: save button, a question before leaving, grid and zoom under the picture, divider between the colors |
| 17:03 | `253e0af` | Paint panel: colors sorted by hue (OKLCH), bigger picture, clearer grid, percentage between - and + |
| 16:54 | `16fe0fd` | Paint panel: soft, round sidebar (tools and extra colors in trays), grid switch beside the zoom |
| 16:47 | `d12bc3e` | Workshop: the usual gap between the header icons and the card |
| 16:43 | `a0e70dd` | Paint panel: zoom in the header, beside the eye |
| 16:39 | `d3afdf6` | Paint panel: zoom under the eye, at the same place in both modes |
| 16:29 | `46e57aa` | Workshop: card at centre height with room to the header icons; small round zoom buttons |
| 16:25 | `b63d09f` | Paint panel: the picked color first, then all of the item's, no rainbow swatch |
| 16:22 | `77d3c4d` | Paint panel: zoom buttons without a box around them |
| 16:17 | `9fcc384` | Paint panel: zoom in the picture's corner, more room beside the tools |
| 16:05 | `dcced2a` | Paint panel: preview in the real game, zoom, back above the card |
| 15:45 | `3d1442a` | Paint panel: new layout with preview, workshop at 125 % |

## 2026-12-28

| Time | Commit | Change |
|---|---|---|
| 21:48 | `3de3a5b` | **PR #92** merged (h4axb/claude/cliff-path-brush): /1c: house further north, a winding path and fewer plants |
| 21:43 | `390905f` | Layout 1c: house and fence five tiles further north, a winding way to the bridge, about half the plants |
| 21:30 | `1eedc61` | **PR #91** merged (h4axb/claude/cliff-path-brush): New island layout on /1c with stone bridge, movement effects and the 2.5D prototype |
| 21:16 | `28f03e8` | Layout 1c: stones instead of grass tufts in the sand around the stone bridge |
| 21:10 | `8672402` | Stone bridge: a gap between the rails' two bars, no shade on the water |
| 21:02 | `8b89a0d` | Stone bridge: no rail shadow again; the posts all alike, evenly smaller towards the far end |
| 20:58 | `0318d92` | Stone bridge: its rails cast the game's object shadow on deck and ground (an asset can bring its own shadow rows) |
| 20:50 | `3ef84f8` | Stone bridge and cliff stairs moved east, low end posts clear of the rock; fuller side shade, fainter river stones |
| 20:42 | `c89fc4f` | Stone bridge: rails run on in the curve into the ground, the boardwalk's wood, a shade of flat streaks on the water |
| 20:23 | `1bc54e1` | Cliff stairs: cut into the rock, light treads and dark fronts; paler bridge stone; the house steps' posts reach into the ground |
| 20:06 | `e5c4e90` | Stones under the river's water in place of the plants; a bigger bank of sand with stones at the bridge's far end |
| 19:33 | `dda6c8f` | River green: depth by colour, light in front and dark by the bridge |
| 19:30 | `69fbfdd` | River green: clover floats on under the bridge, one big two-lobed leaf, waves break round them |
| 19:20 | `96b8a9b` | River grass: small blades, clover and a sprout in place of the big leaves |
| 19:18 | `b54c58e` | River leaves: stems half as long, leaves as they were |
| 19:17 | `06045d1` | River leaves: three small plants stand in the water beside the bridge and sway |
| 18:57 | `7d0b7a8` | Stone bridge: sand under its far end, single heart leaves hang from its side |
| 18:49 | `254659e` | Stone bridge: a subtler bow, four posts a side |
| 18:46 | `ea8a211` | Stone bridge: wider far end; its shoots dangle and swing, with their shade below the water |
| 18:39 | `b7f2628` | Stone bridge: calmer bow, wider near end, narrow side wall, shoots hanging into the water with ripples, grass at its feet |
| 18:30 | `22ead5a` | Stone bridge: plants of broad heart leaves in three tiers, the rail stands in front of them |
| 18:23 | `87a7785` | Stone bridge below the house on /1c: paved bow, brick arch, wooden rails, river running under it |
| 18:09 | `ce75cea` | Cliff and path brushes in the editor, new cliffs and paths on /1c |
| 16:20 | `f927092` | Reference picture for the stone bridge at the house |
| 15:34 | `bb1a017` | New island layout on its own link /1c, terrain brushes in the editor |
| 14:25 | `a8bac8b` | Island: natural neck of land from the beach to the bed |
| 14:18 | `966aa2a` | Preview: pond water in the editor |
| 14:16 | `9581330` | Island: north coast by the house, rope bridge, own dock for the shop, boulders, posts and organic planting |
| 14:16 | `6678407` | Style guide: perspective and embedding (§0b), mandatory step in glyph-asset, check-embedding.py |
| 14:16 | `c2af0c2` | Editor: water surface of a pond can be enlarged by hand (islet, lilies and edge keep their size) |
| 13:35 | `4732b36` | Palme: beim Gehen langsamer mit schnellem Ende, beim Rennen stärker und schneller |
| 13:29 | `734c39e` | Palme: Schwung und Fall nach Physik, beim Dagegenrennen fällt eine Kokosnuss |
| 13:21 | `ac065a6` | Pflanzen: neue Bewegungen nach den Vorlagen (Blume, Busch, Gras, Palme) |
| 12:32 | `38d4f1a` | Bewegung: Gras, Büsche, Blumen und Palmen reagieren auf die Spielfigur, Laufstaub nach Untergrund |
| 12:03 | `3cac137` | 2.5D prototype: water, ground and light on a visible pixel raster |

## 2026-12-27

| Time | Commit | Change |
|---|---|---|
| 14:19 | `996cc28` | 2.5D prototype: fixed camera, flat assets, natural ground |
| 14:00 | `5b0090e` | 2.5D prototype: camera panel at the bottom on phones |
| 13:59 | `af40674` | 2.5D prototype: the island with a tilted camera and the game's own assets |
| 02:16 | `2bee64c` | Island: fewer flowers, the pond in its original style, F above its tree, the shop's dock mirrored |
| 01:50 | `689181f` | Island: the boat goes from the Steg to the shop's dock and back |
| 01:34 | `5a031f2` | Island: rebuilt after the reference picture (big pond, open lawn, plant groups) |

## 2026-12-26

| Time | Commit | Change |
|---|---|---|
| 22:38 | `1e49083` | Island: plants and meadow grow from one habitat map |
| 22:24 | `c6fe01c` | Island: looser terrain and planting on the new layout |
| 21:56 | `458d863` | Island: a small way in the west from the beach to the garden bed |
| 21:51 | `60bb7ff` | Island: house and bed on one plateau, a smaller fence round the house |
| 21:48 | `15fa962` | Island: new layout from the sketch, as a preview |
| 03:24 | `41f15a1` | **PR #90** merged (h4axb/claude/quirky-keller-fl2byt): Journal: export the case studies for Google Sheets and as PDF |
| 03:21 | `652008a` | Journal: export the case studies for Google Sheets and as PDF |
| 03:06 | `5c837a0` | **PR #89** merged (h4axb/claude/quirky-keller-fl2byt): Journal: Case studies and Research summary |
| 03:03 | `2c87d74` | Journal: Case studies and Research summary |

## 2026-12-24

| Time | Commit | Change |
|---|---|---|
| 20:51 | `e91aba7` | **PR #88** merged (h4axb/claude/youthful-wozniak-g14z3n): Claude/youthful wozniak g14z3n |
| 16:02 | `66c92ce` | Pier: moss small again, in the meadow grass's greens |
| 16:00 | `1bacfdc` | Pier: moss as small cushions in the island's greens |
| 13:54 | `1afa324` | Pier: darker underside below the boards, no shade line beside the posts |
| 13:50 | `a324868` | Pier: the posts in their own darker wood, apart from calmer boards |
| 13:48 | `7156e39` | Pier: weathered, sun-bleached wood on a coarser pixel, about 22% less contrast |

## 2026-12-23

| Time | Commit | Change |
|---|---|---|
| 15:24 | `7786663` | Walking counts from the shoes and follows every outline pixel by pixel |
| 14:30 | `833e68d` | A refused step still brings the shoes right up to what is in the way |
| 14:19 | `638b0e0` | slowed the steg water ripples vfx |
| 13:32 | `777cb29` | Walk right up to solid objects from every side: the house's steps reach both posts |
| 13:15 | `8f7a286` | Pond: the F badge in the middle of the tree's crown |
| 13:09 | `758ed59` | Pond: the interaction outline runs along the water's pixels, behind the tree |
| 13:01 | `6310662` | Walk by the pixel: all of the Steg's boards and all of the sand, the shoes as collider, behind the front posts |
| 13:01 | `ee511ea` | World editor: sliders for the ripples round the Steg's posts and the boat |
| 13:01 | `df7bf2f` | Quest panel: the sheets under it end in one line with its orange head |
| 00:42 | `7314b08` | Pier: no moss on the boards |

## 2026-12-22

| Time | Commit | Change |
|---|---|---|
| 15:06 | `b86aeb7` | Beach edges: wet-sand bands and a foam line at the water, soft grain and shells, grass runs into sand in contours |
| 15:02 | `56634b7` | Flowers: candy pink, butter yellow, sugar blue and lilac petals |
| 14:54 | `e090d62` | Beach: creamy sand, softer cloud shadows, sand and grass run into each other |
| 14:49 | `94fbbac` | Pier: redrawn in the bench's style, walkable, on a sandy point; ripples round its posts and round boats |
| 14:27 | `d264afc` | adjusted f btn position + cloud amount |
| 14:20 | `ac70ea7` | **PR #87** merged (h4axb/claude/sweet-lamport-vj4nmo): World colours: gentle coastal palette, new flower colours |
| 14:14 | `8b9086d` | World colours: gentle coastal palette, new flower colours |
| 14:09 | `6739947` | **PR #86** merged (h4axb/claude/admiring-albattani-9laz3q): Hand slot fits the item, companion keeps clear of the player, sticks fully rectangular |
| 14:01 | `6bf06fa` | Hand slot fits the item, companion keeps clear of the player, sticks fully rectangular |
| 13:45 | `f45df02` | **PR #85** merged (h4axb/claude/exciting-clarke-bm4ivz): Journal: uploads in Cloudflare KV instead of R2, up to 25 MB |
| 13:42 | `b8565e0` | Journal: uploads in Cloudflare KV instead of R2, up to 25 MB |
| 13:10 | `be73495` | **PR #84** merged (h4axb/claude/exciting-clarke-bm4ivz): Merge pull request #83 from h4axb/main |
| 13:07 | `06cc603` | **PR #83** merged (h4axb/main): Merge pull request #82 from h4axb/claude/exciting-clarke-bm4ivz |
| 13:07 | `f3516b3` | **PR #82** merged (h4axb/claude/exciting-clarke-bm4ivz): Claude/exciting clarke bm4ivz |
| 13:02 | `a4c3959` | Journal: connect the R2 buckets (uploads up to 100 MB) |
| 13:01 | `3a7691f` | Journal: uploads in R2, up to 100 MB (8 MB until the bucket is connected) |
| 12:48 | `f9fa58d` | **PR #81** merged (h4axb/claude/serene-cray-xpves9): Editor: all cloud shadow parameters, live |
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
| 22:06 | `c15094b` | Walk down: the lifted leg is cut off under the shorts (frames 1 and 3) for depth, also on the start screen |
| 21:47 | `89b663e` | **PR #53** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 21:46 | `01c8ba1` | Craft Lab: api.ts header punctuation |
| 21:46 | `87e52ae` | Craft Lab: tidy the api.ts header comment |
| 21:46 | `ddb3523` | Remove references to the deleted crafting-generator docs |
| 21:45 | `d3b6309` | Docs: remove the outdated crafting-generator analysis and proposals (they predate the /1b image crafting) |
| 21:44 | `da707a6` | Docs: crafting generator, current state and architecture proposals |
| 21:37 | `288b433` | **PR #52** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 21:33 | `4aac2f1` | Craft Lab: post-processing of a model picture (cleanRaster: outer outline, inner lines, holes, specks) |
| 21:29 | `1de3253` | Companion follows the player's path from the same rAF loop as the player: smooth at walking and dash speed, shadow in the same frame |
| 21:18 | `2a3a157` | **PR #51** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 21:14 | `2d6a0c9` | Paint workshop: write the save right after saving a painted item, so a reload keeps the paint |
| 21:04 | `6df2187` | Inventory: one scroll area for slots and preview; scroll bars show only while scrolling; prompt tag as plain text; companion glides with its shadow in sync |
| 20:50 | `a804207` | **PR #50** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 20:41 | `f737a4b` | Crafting/inventory/world fixes: bookmark under the panel, scrolling inventory details, game font for sprites in boxes, no model picture, recraft shows the item, faster coconuts, companion gap/hop/mirror, shadows for placed objects and the companion |
| 18:35 | `104b5b0` | **PR #49** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 16:50 | `7bbc778` | /1b: the text LLM reads the wish for the image (all details, signature features of named designs), Mitchy says it back casually in 2-3 bubbles; style guide drops the 64 px limit |
| 16:45 | `41f4a27` | **PR #48** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 16:41 | `419a52c` | Crafting panel: hover on back/X, mirrored player tag tilt, bookmark behind the panel, prompt row over the chat, steady blueprint |
| 16:33 | `a494d01` | Image crafts: half-size cells, keep small details (eyes, mouth) |
| 16:19 | `69ed76c` | **PR #47** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 16:16 | `da4455c` | /1b: plan in chat, other players' crafts, one result right away, 3 crafts per token, paint workshop |
| 16:08 | `cfea317` | **PR #46** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 15:30 | `731fe6e` | Stil-Test: its own text model field (default: the game's setting), warning when an image model is used as the text model |
| 15:25 | `6c82755` | new text model (gemini 2,5 flash lite) |
| 15:22 | `e4ac388` | **PR #45** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 15:17 | `e375f63` | Image crafts: a faithful pixel-art converter keeps shape, proportions and colours |
| 15:00 | `56c7918` | new text model (gemini nano banana 2.5) |
| 14:47 | `06bd5b6` | new text model |
| 14:45 | `0eb11b8` | **PR #44** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 14:42 | `f573115` | /1b: crafting with a plan — idea tags, plan chips with a free sketch, 3 drafts, refining with 2 energy per token |
| 14:19 | `13e0197` | new img model in link /1b |
| 14:16 | `147bc01` | World editor: Models tab for the crafting models (all links), with request parameters and cost per craft |
| 13:41 | `012076c` | **PR #43** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 13:35 | `48954fc` | /1b: image model azure/openai/gpt-image-1.5 (Requesty's id), no chat tries for GPT-Image, generations without the picture as fallback |
| 13:25 | `1eda03e` | **PR #42** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |

## 2026-12-12

| Time | Commit | Change |
|---|---|---|
| 15:43 | `22c3ca2` | /1b: intro skippable (also /intro/1b), a new save starts with one craft token |
| 15:37 | `0fa44c6` | Game link /1b: the code and files of 17d15e1 (only the old reference picture's removal went into that commit) |
| 15:37 | `17d15e1` | Game link /1b: crafting with the image model (style guide + reference picture), items with cell fills |
| 15:12 | `c3ab147` | Craft Lab: Stil-Test re-renders the game look of a new picture (cache per picture, not per size) |
| 15:05 | `28cae2e` | Craft Lab: Stil-Test looks a named design up on the web before writing the prompt |
| 15:01 | `c8026db` | Craft Lab: in-game style guide, writer may name the original when not neutralising, tones and size re-render the style test |
| 14:53 | `7e0baaf` | Craft Lab: switch for neutralising franchise wishes, faithful pixel-art style guide without outline |
| 14:46 | `4d84c4d` | Craft Lab: wishes naming a franchise become a generic object |
| 14:25 | `8b55c66` | Craft Lab: style test tab, LLM prompt writer with style guide, style reference image |
| 14:00 | `f200f86` | Craft Lab: list all callable image models on a failed call, GPT-Image first |
| 13:56 | `64b6df1` | Craft Lab: test several image models in the prompt tab, real transparency for GPT-Image |
| 13:39 | `ea6663c` | Craft Lab: cut the image model's fake transparency (checkerboard), magenta key background in the templates |
| 13:25 | `25300f6` | Craft Lab: preview scales in proportion (no fixed CSS height on the scene canvas) |

## 2026-12-11

| Time | Commit | Change |
|---|---|---|
| 19:15 | `162e85f` | Craft Lab: Bild-Prompt-Labor tab (own JSON / text prompts for the image model, end result next to player and palm), ships at palm size |
| 19:08 | `8452be4` | Craft Lab: image model vertex/gemini-3.1-flash-image (Requesty's API id), correct pasted vertex/google/ ids |
| 19:07 | `ff3d66d` | Craft Lab: try three ways to get a picture (chat + modalities, chat, /images/generations), list every failed try |
| 19:05 | `34d4e65` | Craft Lab: image model vertex/google/gemini-nano-banana-3, list callable image models on 404 |
| 18:59 | `d617136` | Craft Lab: image model with its own key, scrolling |
| 18:45 | `0a943c1` | **PR #41** merged (h4axb/claude/loving-maxwell-qzacpq): Claude/loving maxwell qzacpq |
| 18:44 | `91c73d5` | Craft Lab: a crafting interface, any wish built in the three variants A, B, C |
| 18:43 | `6c6f050` | **PR #40** merged (h4axb/claude/loving-maxwell-qzacpq): Craft Lab (/craft-lab): proof of concept of the crafting-generator ar… |
| 18:41 | `dfef6d5` | Craft Lab (/craft-lab): proof of concept of the crafting-generator architectures A, B, C |

## 2026-12-08

| Time | Commit | Change |
|---|---|---|
| 15:18 | `a5d04dd` | **PR #39** merged (h4axb/claude/loving-maxwell-qzacpq): Ground shadow: house, fences and gates get the narrow terrain ring in… |
| 15:15 | `f82bb2d` | Ground shadow: house, fences and gates get the narrow terrain ring instead of an oval |
| 14:44 | `739cb49` | CLAUDE.md: push order of unmerged branches, ask each time whether the last commit was merged |
| 14:19 | `eecb8d8` | **PR #38** merged (h4axb/claude/coconut-pickup): Coconuts fall slowly and are picked up one by one, like the dates |
| 14:06 | `d6e5311` | **PR #37** merged (h4axb/claude/smaller-ground-shadows): Merge pull request #36 from h4axb/main |
| 13:53 | `841f38a` | **PR #36** merged (h4axb/main): merge smaller shadows to main |

## 2026-12-07

| Time | Commit | Change |
|---|---|---|
| 23:23 | `3e6fb19` | **PR #35** merged (h4axb/claude/figma-scripter): Claude/figma scripter |
| 23:22 | `f0f9510` | **PR #34** merged (h4axb/claude/smaller-ground-shadows): Smaller ground shadows: 1–2 ground pixels round objects, by size |
| 23:18 | `37a97dd` | Smaller ground shadows: 1–2 ground pixels round objects, by size |
| 22:59 | `848f857` | Scripter: money after the recraft (987), loading screens at 999 |
| 22:56 | `2273c78` | Scripter: square grid background on every crafting panel (self-contained) |
| 22:52 | `d7da9a2` | Scripter: option buttons fully visible without scroll-on-open, no options after Adjust the design |
| 22:46 | `50a2c8d` | Scripter polish: keep option lists inside the chat's own bottom edge, shadow included |
| 22:42 | `f9858ba` | Scripter: wiring script keeps only flows with an existing start screen; README with run order |
| 22:38 | `38748e6` | Scripter: no options after Adjust the design, options clear of the input, money pill rim |
| 22:31 | `1ee1e26` | Scripter: no duplicate flows; finish script for a rebuild that stopped at the flows |
| 22:25 | `6ffb918` | Scripter rebuild: find the carriers by their content anywhere on Page 9 |
| 22:12 | `d115e8e` | Scripter: rebuild crafting A and B from the real game (a pirate ship) |
| 21:40 | `21a6c2d` | Scripter: crafting results from the design runs, inventory after adjust, Equip active |
| 21:24 | `44ff8b2` | Scripter: crafting prototype start to finish, player bubble ear and tag |
| 21:08 | `77d98ad` | Scripter: grid fade script as plain JavaScript |
| 21:08 | `19cf41c` | Scripter: match result images named img/ds-frame.cw3-art |
| 21:07 | `7fed117` | Scripter: self-contained pirate ship result images |
| 20:56 | `87b428b` | Scripter: crafting example from the new-UI preview (a pirate ship) |
| 20:41 | `c8a3fdd` | Scripter: first option selected with ▶ marker; library boat as craft result |
| 20:34 | `a2cd095` | Scripter: meadow-by-the-pond world background for the Page 9 screens |
| 20:28 | `5945e63` | Scripter: HUD controls on quest/key panels and every HUD screen |
| 20:26 | `92ed9c8` | Scripter: avatar menu clickable on every HUD screen |
| 20:23 | `a1ca059` | Scripter: re-enter crafting through the inventory, scrollable chat |
| 20:19 | `241b395` | Scripter: prototype wiring for the Page 9 transfer |
| 20:18 | `db45e11` | Crafting panel: wider fade-out of the square grid |
| 20:14 | `53bbed6` | Scripter: wider fade-out of the crafting panel grid |
| 20:10 | `132b7a4` | Scripter follow-up: coin bag as transparent raster, bag above the pill rim |
| 20:03 | `51ff3b6` | Add Scripter script that fixes Page 9 visuals in the Figma transfer |
| 14:48 | `3dd6aa9` | Coconuts fall slowly and are picked up one by one, like the dates |
| 14:15 | `c805766` | Coconut holes halfway between the original and 1.7x (holeScale 1.35) |
| 14:11 | `e9b3345` | Coconut holes: a ring of nut before the rim, a little smaller |
| 14:09 | `7c5e56c` | Coconut holes twice the size |
| 14:08 | `f19e40a` | Coconuts fall like the dates, same size; grass without slashes |
| 13:59 | `de72230` | Waymarker stick as a straight rectangle; shop corner back as it was |
| 13:52 | `8d51517` | Shop corner, chat tag tilt, brown coconuts and warm stone |

## 2026-12-06

| Time | Commit | Change |
|---|---|---|
| 22:02 | `267d74a` | **PR #33** merged (h4axb/claude/preview-test): Docs: why old branches still fail with "missing a previews block" |
| 21:42 | `04a39d5` | Docs: why old branches still fail with "missing a previews block" |
| 21:19 | `9674aa1` | **PR #32** merged (h4axb/claude/brown-sticks): Merge pull request #24 from h4axb/main |
| 21:18 | `9cf8fa7` | **PR #27** merged (h4axb/claude/mitchy-glyph): Claude/mitchy glyph |
| 00:05 | `6f7d810` | **PR #31** merged (h4axb/claude/preview-env-config): Worker Previews: previews block, isolated Preview database and schema migration |

## 2026-12-05

| Time | Commit | Change |
|---|---|---|
| 23:59 | `f0828f5` | Preview database: bind asciia-feedback-preview and add its schema migration |
| 23:20 | `aa38985` | Move feature-branch previews to Cloudflare Worker Previews |
| 21:25 | `4fda477` | Isolated preview environment for feature-branch Worker builds |
| 20:32 | `c4337ba` | **PR #30** merged (h4axb/claude/softer-object-shadows): Merge pull request #29 from h4axb/main |
| 20:07 | `c50900b` | **PR #29** merged (h4axb/main): asset(shadow): softened the contrast of assets shadow |
| 19:35 | `9e36e41` | **PR #28** merged (h4axb/claude/start-screen-layout-pick): Merge pull request #20 from h4axb/main |
| 17:42 | `33c53c3` | Mitchy: round head outline below the ears |
| 17:34 | `8c955bb` | Mitchy: fill the gap under the ears, symmetric arms |
| 17:31 | `de45b0f` | Mitchy: head scaled up to the player's head-to-body ratio |
| 17:29 | `87e18f5` | Mitchy: fill the eye cell beside the pupil, round the right sleeve |
| 12:26 | `6a872d5` | Mitchy from the in-game mock-up: new head, previous body and eyes |

## 2026-12-04

| Time | Commit | Change |
|---|---|---|
| 19:27 | `d497156` | Mitchy variant: pupils only |
| 17:00 | `2829fd1` | start screen layout |
| 16:20 | `5b7517f` | **PR #26** merged (h4axb/claude/softer-object-shadows): Merge pull request #19 from h4axb/main |
| 16:19 | `931dded` | **PR #25** merged (h4axb/claude/editor-grouping): Merge pull request #8 from h4axb/main |
| 16:18 | `81aedb1` | **PR #8** merged (h4axb/main): feature (editor): added new group and select feature |
| 16:15 | `4b2f2a5` | **PR #24** merged (h4axb/main): asset(fence stick) reverted the brown sticks |
| 16:11 | `ae96374` | **PR #23** merged (h4axb/claude/assets-rework): Merge pull request #22 from h4axb/main |
| 16:10 | `61b7fa0` | **PR #22** merged (h4axb/main): asset(environment): new assets |
| 16:08 | `a4ec17e` | **PR #21** merged (h4axb/claude/loving-maxwell-qzacpq): Merge pull request #10 from h4axb/main |
| 16:07 | `88f0ff5` | **PR #10** merged (h4axb/main): asset(environment): new bush |
| 16:07 | `b97efa4` | **PR #20** merged (h4axb/main): editor(startscreen): feature to change start screen layouts |
| 16:04 | `ba52b1e` | **PR #19** merged (h4axb/main): Merge pull request #18 from h4axb/claude/softer-object-shadows |
| 16:02 | `cb4ec11` | **PR #18** merged (h4axb/claude/softer-object-shadows): Merge pull request #11 from h4axb/main |
| 16:00 | `e509ccf` | **PR #11** merged (h4axb/main): asset(environment): lowered contrast of shadow |
| 15:58 | `9dd9d81` | **PR #15** merged (h4axb/claude/mitchy-glyph): Claude/mitchy glyph |
| 15:51 | `4b50d21` | Mitchy: rounder chin |
| 15:48 | `532eeb2` | Mitchy: whiskers, pupil-side tone, outward boots, centred asterisk |
| 15:42 | `a898c60` | asset(env): moved the fence around the house |
| 15:35 | `1de4bb1` | Mitchy rebuilt from the reference sheet, with vector glasses, logo and buttons |
| 15:26 | `d2cd07b` | **PR #16** merged (h4axb/claude/start-screen-layout-pick): Start editor: pick which saved layout the start screen uses |
| 15:22 | `b3a422f` | **PR #14** merged (h4axb/claude/brown-sticks): Claude/brown sticks |
| 15:21 | `a573741` | Start editor: pick which saved layout the start screen uses |
| 15:16 | `ad9dbbb` | Mitchy redrawn in the glyph art direction, on the player's grid |
| 15:00 | `18bd895` | Add Mitchy cat reference image for the glyph-asset redesign |
| 14:52 | `247a3b1` | One shadow system: small ground shadows for house, shop and palms |
| 14:52 | `2b964eb` | Shop as tall as the house, reworked with the glyph-asset art direction |
| 14:47 | `00b0152` | Make loose cream fence uprights brown (garden fence stays cream) |
| 14:35 | `3b4a499` | Original shop recoloured, brown fence upright, lighter pond texture |
| 14:41 | `cea096c` | **PR #12** merged (h4axb/claude/assets-rework): Art direction: unified glyph texture system (categories A/B/C) |
| 14:39 | `1237549` | Art direction: unified glyph texture system (categories A/B/C) |
| 14:03 | `eabb9d5` | **PR #7** merged (h4axb/claude/glyph-shop-pond-post): Glyph shop, pond in the glyph colours, brown post in the south-east |
| 13:45 | `a40f0ac` | **PR #6** merged (h4axb/claude/editor-grouping): Editor: multi-select and grouping of placed objects |
| 13:41 | `acc0b72` | Glyph shop, pond in the glyph colours, brown post in the south-east |
| 13:36 | `cd4aaf5` | Editor: multi-select and grouping of placed objects |
| 13:34 | `d2bdc02` | new start screen |
| 13:29 | `4eca032` | Soften the shadows under objects by ~35 % |
| 13:27 | `e7e673f` | **PR #5** merged (h4axb/claude/assets-rework): Merge pull request #4 from h4axb/main |
| 12:59 | `ac6564b` | new start screen |
| 10:59 | `1200d23` | **PR #4** merged (h4axb/main): Merge pull request #3 from h4axb/claude/assets-rework |
| 10:26 | `a31a487` | **PR #3** merged (h4axb/claude/assets-rework): Place the coconut palm: the four palms in the world use palm-coconut |
| 10:15 | `822295a` | Place the coconut palm: the four palms in the world use palm-coconut |
| 10:09 | `3e9f644` | Start screen: taller primary button, selected option label grows |
| 09:56 | `1187b1c` | **PR #2** merged (h4axb/main): merge grass asset push with main |
| 09:53 | `485d4f8` | **PR #1** merged (h4axb/claude/assets-rework): Claude/assets rework |
| 09:43 | `bc44db7` | Start screen: replace grass tufts with the new meadow grass |
| 09:41 | `fff879a` | HUD: centre the profile avatar over the coins display |
| 09:41 | `86cf22b` | Garden fence round the house: cream modular fence, no grass at the gate |
| 09:37 | `aa565d5` | Modular fence: pastel garden-fence design with a sparse grass foot |
| 09:32 | `c5379f6` | Replace placed grass tufts in the world with the new meadow grass |
| 09:24 | `def131b` | Add new meadow grass asset (3 shapes) |
| 09:13 | `169ca0c` | Bush (simple): reworked with glyph-asset, variant Pastell (sage green like the coconut palm, 10x6 game px, density 0.3) |
| 09:11 | `d5e1ba1` | Picket fence set: honey-wood glyph pieces with grass foot |

## 2026-12-03

| Time | Commit | Change |
|---|---|---|
| 18:09 | `bee579e` | Rework mossy stones 3/7/9/10 as pastel glyph boulders |
| 16:59 | `ada1143` | glyph-asset skill: interactive objects simplified in a flat 2D vector style; colour harmony with player, house, palm, water, island and flowers as references |
| 16:56 | `011b15f` | Coconut palm: final colours, variant Pastell (recolor in the spec); coconut SVGs re-exported |
| 16:49 | `e47b7f0` | Export the three coconuts as separate SVGs |
| 16:47 | `f5020dd` | Coconut palm: the back coconut is as light as the others from the start (still behind the leaves) |
| 16:45 | `fdb5037` | Coconut palm: right coconuts touch the leaves, the dark one sits behind them; shaking drops the coconuts with the dates' fall, landed ones turn light |
| 16:34 | `cb0ac78` | Coconut palm: visible gap between the holes and the rim, holes moved down |
| 16:32 | `430e4b4` | Coconut palm: holes sized and placed as measured on the reference — eyes clipped along the rim with a hairline gap (overlay glyphs can be clipped to a circle) |
| 16:29 | `1d3e275` | Coconut palm: eye holes' upper edge follows the coconut's curve (concentric ring mask), holes on the top |
| 16:25 | `cf342ac` | Coconut palm: holes on the top of each coconut along its curve, eyes tilted with it (overlay glyphs can rotate) |
| 16:23 | `d3e0fec` | Coconut palm: coconut holes like the reference (two half-moon eyes, one round hole) in the outline tone |
| 16:20 | `5d9d36e` | Coconut palm: one big circle per coconut with a small light square shine |
| 16:18 | `bcb4461` | glyph-asset build.py: few-glyph fruit looks (shine, eyes, ring, fisheye, holes) |
| 16:13 | `6230cc4` | glyph-asset build.py: one big circle per fruit with three square holes holding a small circle |
| 15:59 | `881d54f` | glyph-asset build.py: simple fruit with a fixed count of big squares (4 = 2x2, 5 = plus, 6), same outer size |
| 15:44 | `a125df3` | glyph-asset build.py: 'simple' fruit — clean discs of squares in two tones, no eye holes |
| 15:41 | `9cf6c02` | glyph-asset build.py: 'separate' draws a seam in the fruit's outline tone between touching fruit |
| 15:39 | `73012c9` | glyph-asset build.py: pixel mode can fill the fruit squares with square glyphs (ch ■, fill 1.0) |
| 15:37 | `10b793d` | glyph-asset build.py: interactiveBig size 'pixel' — round fruit pixels on a square grid (one sized ● per square, traced tone), no fill, holes keep their fill |
| 14:35 | `f056cec` | Coconut palm: smaller date balls (0.7), 17 instead of 12, same coconut size |
| 14:32 | `d428e17` | Coconut palm: coconuts as date-sized circles (asset overlay of big glyphs); decor assets with cell fills draw them in game |
| 14:27 | `c099436` | Coconut palm: date-style coconuts without cell fill |
| 14:25 | `ae69b7a` | Coconut palm: coconuts drawn like the old palm dates (random ● / o, lit side brighter, 20 % darker fill) |
| 14:24 | `f448759` | glyph-asset build.py: interactiveNoFill draws fruit as unfilled circle glyphs (blend keys) |
| 14:23 | `50fe502` | glyph-asset: interactiveBlock draws fruit coarser (fewer, bigger pixels, one circle each); preview draws blank filled cells |
| 14:04 | `0bf61f5` | glyph-asset build.py: interactiveScale redraws fruit as larger round discs (lit, shaded, eyes), splits touching pairs |
| 14:01 | `6445b94` | Coconut palm asset (glyph-asset, variant 2): coconuts in circle glyphs; glyph density and ramp per size recorded, circles reserved for interactive things |
| 13:48 | `8c0111e` | glyph-asset: trace.cjs pixel analysis, detail fill keeps shape and details, sparse glyphs, no dark lines |
| 13:42 | `1c6d53c` | glyph-asset build.py: detail mode (traced reference on the game-pixel fill), solidKeys |
| 13:12 | `3692438` | House: lift near-black tones (f 0.35) so shadows stay readable without clashing |
| 13:11 | `8096dce` | Add house dark-tone lift script (palette only, repeatable) |
| 12:48 | `60ebe16` | Palm generator: ref crown, the reference's traced leaf pixels stamped on the classic trunk and dates |
| 12:44 | `ced8cec` | Palm generator: pixel crown option (two-tone fronds with hanging tips over the classic trunk and dates) |
| 11:55 | `9abb710` | Palm glyph density between player and house: rebake 88x82 at scale 0.25, same size in the world |
| 11:48 | `c45c25b` | Palm sized between player and house (scale 0.47), placed palms keep their trunk foot |
| 11:42 | `687cbf5` | Chibi broad-leaf palm generator (between player and house, scale 1/3); leaf cells may carry their own glyph |
| 11:36 | `e903cd3` | Canary date palm generator (chibi proportions, scale 1/3, same anim payload); glyph-asset skill: analyse references before drawing |
| 11:28 | `3608ad8` | glyph-asset skill: size relative to reference objects, density from size-ladder neighbours, ask with preview when unsure |
| 11:20 | `315b199` | Add /glyph-asset skill: reference image to 3 chibi glyph asset variants on unified size registers |

## 2026-12-02

| Time | Commit | Change |
|---|---|---|
| 17:37 | `24abb7d` | Wooden fence builder script; open gate look can carry its own cell bg |
| 17:15 | `2ebb286` | Add picket fence rebake script (block downsampling to coarser glyph density) |
| 15:05 | `290c7ba` | Startbildschirm-Entwurf 6 nach Referenz: Titel, Buttons, Figur zentriert in klarer Hierarchie |
| 15:00 | `67d930c` | Startbildschirm: Entwurf 1 nach Referenz (Haus oben rechts, geschwungener Weg, Figur läuft hinunter), live geschaltet |
| 14:57 | `4dc2ce4` | Haus und Zaun: hellerer Zellhintergrund (30 %) im neuen Design, kein Grauschleier |
| 14:54 | `32981b4` | Startbildschirm-Entwürfe 1, 6, 9, 10 ausgearbeitet |
| 14:52 | `8f9a24c` | Startbildschirm: 10 Layout-Entwürfe als ladbare Layouts (entwurf-01…10) |
| 14:44 | `97416bc` | Startbildschirm Version 4: harmonische Komposition |
| 14:40 | `2cf1726` | new start screen versions |
| 14:39 | `260f44a` | Grastextur: Schrägstriche entfernt |
| 13:58 | `b5cf7a1` | new start screen layout |
| 13:57 | `5a4dac5` | Start-Editor: Layouts speichern, laden, aktualisieren, löschen |
| 13:55 | `a8fa86a` | Grasbüschel: grüner Pixel-Schatten mit dunklen Halmen (neues Design) |
| 13:49 | `2b8cdb4` | Inselgras: Halm-Zeichen (v , ' / \ `) statt Blätter-Zeichen im neuen Design |
| 13:49 | `dff3466` | start map |
| 13:47 | `6907e45` | Startbildschirm: nicht gewählte Buttons blass wie im Spiel |
| 13:39 | `61e1d64` | added broadwalk asset |
| 13:30 | `d0bb5a4` | Asset: Boardwalk (tiles) mit eigener Hintergrundfarbe pro Zelle |
| 13:23 | `10be8a4` | new start screen layout |
| 13:09 | `77625ad` | Asset: Boardwalk (aus boardwalk-glyphs.svg, 62 Töne, Art bridge) |
| 13:05 | `42a246e` | Start-Editor: Insel per Pinsel erweitern, Gras/Sand/Stein überall malen, Titel und Buttons einstellbar |
| 12:44 | `6f43526` | Start-Editor (/start-editor): eigene Startkarte, echter Titel und Buttons live im Rahmen |
| 00:22 | `b86b5cd` | UI-Sheet: Crafting-Panel im alten dunkelgrünen Design als Aktuell |
| 00:19 | `cb73fcf` | Crafting-Mockup v90 (Chat läuft hinter der Eingabe weiter, Craft-Kante, inaktiv abgeschwächt), UI-Sheet neu aus dem Spiel |
| 00:13 | `1536e9d` | Crafting-Mockup v89: Hintergrund aus dem aktuellen Spiel (HUD-Avatar ohne grauen Filter) |
| 00:11 | `ebc8739` | Crafting-Mockup v89: nächste Nachricht läuft hinter die Eingabe statt Streifen darunter |
| 00:08 | `5266d9f` | Geld-Kante als Drop-Shadow um Pille und Beutel, Namensschild in Mitchys Auswahl gerade, Crafting-Mockup v88 |

## 2026-12-01

| Time | Commit | Change |
|---|---|---|
| 19:03 | `a093035` | Crafting-Generator: ausführliche Erklärung als PDF |
| 18:53 | `d6d3190` | Neues Design: harte Kante am Craft-Button (aktiv) und an allen Geldanzeigen |
| 18:44 | `9a84ca7` | Neues Design (3b): Lade-Bauplan beim Craften, Mobil-Anpassungen im Crafting-Panel; Umsetzungsplan Abschnitt 6 (neu überall, alt auf /alt) |
| 16:19 | `0da7ded` | Neues Design (3a): Crafting-Panel v87 – Rahmen, Lesezeichen, Pixel-Avatare (Spieler zur Laufzeit), Bubbles mit Ohr und Namensschild, Ergebnis-Karte, Eingabe und Craft-Button; helle Design-Tokens |
| 16:12 | `80fc0d3` | Neues Design (2/3): restliche UI im Designsystem – HUD, Quest-Panel, Dialog, Menü, Inventar/Shop im gemeinsamen Rahmen, Mitchys Auswahl, neue Münze |
| 16:09 | `935d494` | Neues Design (1/3): Schalter ds-v2 / Alt-Link /alt, Palmen- und Grasfarben, Blumen ohne Fugen, Startbildschirm mit Pixeltitel und gekippten gelben Buttons |
| 16:04 | `323ef09` | Design: Umsetzungsplan – Abschnitt 1g, restliche UI im neuen Designsystem |
| 16:01 | `77860ac` | Design: UI-Vorschau final – Auswahlpfeil weiß, Avatar/Geld wieder an alter Position; finales Vergleichs-Sheet |
| 15:57 | `5470caa` | Design: UI-Vorschau – Auswahl: gewählte Option gelb, übrige im abgewählten Look, Pfeil hellbeige |
| 15:55 | `821cfbe` | Design: UI-Vorschau – Inventar-Rahmen kürzer (560 px), gleiche Breite und Oberkante wie Crafting/Shop |
| 15:54 | `1d6713b` | Design: UI-Vorschau – Mitchys Auswahl mit Avatar wie im Crafting-Panel und Namensschild darunter; Quest-Tabs als Lesezeichen, Panel so hoch wie beide |
| 15:49 | `bed5cc3` | Design: UI-Vorschau – Inventar wieder 4 Reihen, Vorschau oben bündig mit den Feldern; neue Münze aus dem Beutel (design/icons/coin.svg) statt Pixelmünze |
| 15:44 | `c819f21` | Design: UI-Vorschau – Shop/Inventar mittig im Rahmen, mehr Abstand im Shop, Inventar 5 Reihen mit mittiger Vorschau, Quest-Titel gerade |
| 15:42 | `71761e1` | Design: UI-Vorschau – Feldraster im Inventar/Shop nicht mehr angeschnitten |
| 15:40 | `9dbb58b` | Design: UI-Vorschau – HUD-Avatar wie im Spiel; Inventar im selben Rahmen wie Crafting und Shop (1100 px, bis unten) |
| 15:34 | `51c771b` | Design: UI-Vorschau – Zurück, X und Geld in allen Sheet-Fenstern wie im Crafting-Panel (Leiste frei über der Karte, bündig, oben) |
| 15:31 | `df5bff4` | Design: UI-Vorschau – keine Neigung bei Optionen/Feldern im Spiel, Namensschild auf der Dialogkante, Geldanzeige wie v87 |
| 15:25 | `fde44b3` | Design: Vorschau – restliche UI im neuen Designsystem (HUD, Quest-Panel, Dialog, Menü, Inventar, Mitchy, Verkaufen) |
| 15:19 | `c164ac4` | Design: Umsetzungsplan – Pixeltitel (16x8Pxl Sans) und gekippte Startbuttons |
| 15:18 | `46fc00a` | Design: Startbildschirm mit Pixeltitel (16x8Pxl Sans, OFL) und gekippten gelben Buttons nach Ref; Titel + Buttons als SVG |
| 15:00 | `fb70982` | Design: Gras-Fix im Umsetzungsplan; Startbildschirm in Teilen (ohne Untertitel, Figur, Palmen) + gelbe Buttons als SVG |
| 14:55 | `19cf013` | Design: Grasbüschel dunkler als die Wiese und ohne Olivblock (Mockup) |
| 14:50 | `32ab7dc` | Design: finales Sheet – Poster-Panel durch neues Referenzbild ersetzt |
| 14:02 | `1aba07e` | Design: Umsetzungsplan – gelbe Startbuttons, Palmen Variante A, Blumen ohne Fugen; PNGs von Blume und Palme |
| 13:57 | `7ff908b` | Design: Spieler-Farbfix im Umsetzungsplan; Palmen-Farbvarianten (Mockup, gelbe Buttons) |
| 13:50 | `845bed0` | Design: Spieler-Lauf-SVGs/PNGs mit Spielerschatten (Proportion wie Startbildschirm) |
| 13:46 | `8bfe17e` | Design: Sheet – im Original-Spielmotiv nur das Profilbild repariert; Lauf-nach-unten als PNG |
| 13:43 | `c2603ae` | Design: Spieler-Lauf-SVGs im neuen sauberen Look; Sheet wieder mit Original-Spielmotiv |
| 13:40 | `4f841bd` | Spieler überall ohne Grauschleier: Welt + Profilbild wie Startbildschirm; Sheet mit neuer Spielszene |
| 13:37 | `3dfc568` | Design: Sheet Startbildschirm/Spiel/Poster neu mit sauberer Spielerfigur |
| 13:35 | `f5c339b` | Startbildschirm: Spieler ohne dunklen Glyph-Rand und mit hellerem Hintergrund (10 %) |
| 13:32 | `f1aa11f` | Design: Spieler-Varianten in Graustufen (Tonwert-Vergleich), Sheet-Skript korrigiert |
| 13:31 | `833f973` | Design: Startbildschirm-Spieler – Varianten ohne dunklen Rand / heller / flach (Mockup) |
| 13:09 | `24baf65` | Design: Sheet Startbildschirm ohne Titel mit gelben Buttons, Spielszene und Poster |

## 2026-11-30

| Time | Commit | Change |
|---|---|---|
| 22:21 | `30c74ae` | Design: Logo v3 ASCIIA BAY – handgesetzte Buchstaben, Palmen-I und Stern-Punze im B, weiße Sticker-Kontur |
| 22:18 | `ce9507b` | Design: 20 bunte Titel-Varianten (Nr. 13), Buchstaben einzeln gestaltet, Spiel-Details in den Buchstaben |
| 21:02 | `fed5c50` | Design: 20 Titel-Varianten (Nr. 13) mit Spiel-SVGs (Palme, Blumen, Spieler), Farben passend zum Poster-Grün |
| 20:54 | `a69c085` | Design: 20 Buchstaben-Anordnungen für Titel 22 (3D-Block · Orange), beide Zeilen mittig |
| 20:49 | `e58ad86` | Design: Titel 22 – 3D-Block in den Farben des orangen Logos |
| 20:47 | `78c6bfc` | Design: Titel 21 – 3D-Block in den Garten-Farben |
| 20:38 | `115f9ac` | Design: 20 Titel-Varianten ASCIIA BAY in sehr unterschiedlichen Stilen, mit Übersicht |
| 20:31 | `b993483` | Design: Titel-Variante 2 (Schreibschrift-A, Fredoka, Palette Orange beans, gemeinsame weiße Kontur, Hammer) |
| 20:27 | `36e76e0` | Design: Logo ASCIIA BAY mit kantigen, gedrehten Buchstaben und weißer Kontur; Startbildschirm-Vorschau |
| 20:01 | `8439fc3` | Design: Startbildschirm-Buttons im Designsystem des Crafting-Panels (Mockup + Umsetzungsplan) |
| 20:00 | `14c93fc` | Umsetzungsplan Version 3: Stand Panel v87 mit allen Werten, Quellen in quelle-v87/ |
| 19:57 | `f9afd73` | Design: Kante an Zurück, X und Lesezeichen wieder da (v87) |
| 19:45 | `142bf69` | Design: Münzzahl in Fredoka 500 wie der Chattext (v86) |
| 19:32 | `2a44a70` | Design: Variante mit Punktmuster statt Karo (v84-punkte) |
| 19:31 | `2602b35` | Design: v85 zurückgenommen, Geldanzeige wieder wie v84 |
| 19:31 | `48c72a1` | Design: weiße Innenkante der Geldanzeige rundum geschlossen (v85) |
| 19:28 | `dabf695` | Design: Variante mit Streifenmuster statt Karo (v84-streifen) |
| 19:23 | `116e73d` | Design: Spielertext im selben Dunkelbraun wie Mitchy (v84) |
| 19:19 | `3e187e9` | Design: ganzer Chat ohne Anschnitt über der Eingabe, Panel ohne Konturen (v83) |
| 19:17 | `8429ee8` | Design: über der Eingabe nie angeschnitten, nächste Nachricht nur darunter (v82) |
| 19:14 | `aa34afb` | Design: Vorschau ab Mitchys erster Nachricht oben (v81) |
| 19:12 | `30e0517` | Design: Spacing v80 nachjustiert (Avatar-Bubble 10, letzte Nachricht-Eingabe 16+) |
| 19:12 | `ca27235` | Design: einheitliches Spacing-System im Chat (v80) |
| 19:06 | `be3d52c` | Design: Glanzlinie bis zur halben Höhe, harter Abschluss (v79) |
| 19:04 | `0aac412` | Design: Beutel-Kante hinter der Pille, Glanzlinie höher, bis hinter den Beutel, rechts kürzer (v78) |
| 19:01 | `b8213a8` | Design: Glanzlinie durchgehend bis zur Rundung, Beutel-Kante gleich der Pillen-Kante (v77) |
| 18:56 | `a236a45` | Design: Geldanzeige mit rundem Glanzbogen, Münzbeutel mit Kante unten (v76) |
| 18:53 | `cca5cba` | Design: Münzzahl-Kante in Weiß (v75) |
| 18:52 | `2c2b080` | Design: Münzzahl in Fredoka 400 mit Kante rechts und unten (v74) |
| 18:51 | `cfac0e5` | Design: Münzzahl in Ocker mit dunkler Kontur (v73) |
| 18:49 | `e261b4c` | Design: Münzzahl mit weißem Glanzlicht oben links (v72) |
| 18:48 | `2e40087` | Design: Zahl ohne weiße Kontur, Eingabefeld heller mit feinem Rand wie Ref (v71) |
| 18:45 | `24bfe18` | Design: Geldanzeige mit Münzbeutel, Zahl mit Kontur, Kante wie Zurück/X (v70) |
| 18:43 | `4bc76ed` | Design: Namensschild über der Eingabe ganz sichtbar, Bubble läuft hinter der Eingabe weiter (v69) |
| 18:25 | `dac36a6` | Design: Namensschild der nächsten Bubble unter der Eingabe ganz sichtbar (v69) |
| 18:21 | `f2d56e3` | Design: Spieler-Avatar mit Oberkörper, Avatare 10 % kleiner, enger an der Bubble (v68) |
| 17:18 | `159c536` | Design: Avatar-SVGs mit eingebetteter Pixel-Art statt Bild-Verweis |
| 17:14 | `f13ac91` | Design: Lesezeichen-Kante an der ganzen Seite sichtbar (v67) |
| 17:13 | `be819b6` | Design: Avatar, Chat-Bubble mit Text und Hintergrund-Textur als SVG (Stand v66) |
| 17:11 | `5bfae80` | Design: Lesezeichen mit Kante in Münz-Braun wie Zurück/X (v66) |
| 15:42 | `6f03b14` | Design: ohne weichen Schatten, Zurück/X-Kante in Münz-Braun (v65) |
| 15:39 | `686d53d` | Design: Zurück, X und Craft mit Schatten unten rechts statt Kontur (v64) |
| 15:38 | `2f593d8` | Design: Chat-Rahmen mit Schatten rechts und unten statt Kontur (v64) |
| 15:34 | `41fcdf9` | Design: Chat-Rahmen ohne weiße Kontur (v63) |
| 15:33 | `728913f` | Design: Kontur an Zurück/X, Lesezeichen-Schatten rechts, alle Konturen 2 px (v62) |
| 15:22 | `d8408ee` | Design: Chat unter der Eingabe ohne Weichzeichner, nur Ausblendung (v61) |
| 15:21 | `131765f` | Design: Chat unter der Eingabe ab deren Rand sichtbar, Unschärfe nimmt nach unten zu (v60) |
| 15:18 | `e28fd51` | Design: nächste Bubble unter der Eingabe angeschnitten und verschwommen (v59) |
| 15:15 | `ac3d902` | Design: nächste Bubble über der Eingabe angeschnitten und weich verschwommen (v58) |
| 15:05 | `8b73977` | Design: größeres Icon im Lesezeichen (v57) |
| 15:02 | `d2b86a1` | Design: Craft-Schrift in der Stärke des Chat-Texts (v56) |
| 14:58 | `b3ca7e2` | Design: Avatare zeigen den Körper unter dem Kopf (abgeschnitten), Ohrspitze auf Avatar-Mitte (v55) |
| 14:56 | `46906dd` | Design: Spieler-Avatar mit gefülltem Hals (v54) |
| 14:52 | `aa5372e` | Design: Spieler-Avatar vertikal mittig (v53) |
| 14:50 | `bc1f468` | Design: Spieler-Avatar noch näher am Gesicht (v52) |
| 14:49 | `581cbb0` | Design: Spieler-Avatar mit Haarspitzen, ohne untere Gesichtskante (v51) |
| 14:48 | `e2843b8` | Design: Spieler-Avatar ohne Pixel unter dem Kinn, mittig (v50) |
| 14:45 | `c7a433b` | Design: Avatare näher ans Gesicht, Kopf füllt rund 70 % (v49) |
| 14:43 | `3cc2644` | Design: Münzanzeige als Pille mit großer Münze als linker Rand (v48) |
| 14:39 | `062fcef` | Design: Namensschild im Größenverhältnis zur Bubble wie Ref (v47) |
| 14:35 | `9b82a68` | Design: Namensschild in Größe und Neigung wie Ref, Spieler gespiegelt rechts (v46) |
| 14:32 | `b3088dd` | Design: Chat-Bubbles mit der neuen SVG-Form (Ohr, Radius 24) (v45) |
| 14:29 | `1fef7a3` | Design: Bubble-Ohr als zwei glatte Kurven an die abgetastete Referenz angepasst |
| 14:28 | `e98f28f` | Design: Bubble-Ohr aus der Referenz abgetastet und als Kurve angepasst (Abweichung ≤ 0,22 px) |
| 14:25 | `dc8fd5b` | Design: Bubble-Ohr spitzer, engere Kurve |
| 14:22 | `d951d52` | Design: Bubble-Körper als durchgehendes Rundrechteck (r 26), Ohr sitzt auf der Eckkurve |
| 14:21 | `0acbf7d` | Design: Ohr-Detail Referenz neben SVG |
| 14:20 | `4d82d67` | Design: Bubble-Ohr tiefer, Übergänge wie in der Referenz |
| 14:18 | `51aee0a` | Design: Chat-Bubble nach Ref als SVG (Ohr oben links, starke Rundung, ohne Biss) |
| 14:14 | `1ae7242` | Design: Bubble-Form mit Spitze oben, Schild oben links/rechts, Münze mit weißer Kontur (v44) |
| 14:08 | `cd3f7f6` | Design: Namensschild wieder als Pille, leicht schräg (v43) |
| 14:02 | `ad01086` | Design: Wolken-Namensschilder schräg, Spieler-Avatar grün, Raster blendet zum Rand aus (v42) |
| 14:00 | `d248b3b` | Design: Karo-Linien statt Punktmuster im Chat (v41) |
| 13:52 | `c287522` | Design: Spieler-Bubble ohne Kontur (v40) |
| 13:50 | `bf16605` | Design: Mitchy-Schild orange, Spieler-Bubble weiß mit grüner Kontur und Schrift (v39) |
| 13:47 | `e137db1` | Design: Avatare mit dicker weißer Kontur, weicherer Ecke und Schatten wie Ref (v38) |
| 13:44 | `6022209` | Design: Live-Editor für das Crafting-Panel (Konturen, Muster, Farben) |
| 13:37 | `95cf92e` | Design: Punktmuster im Chat etwa 22 % schwächer (v37) |
| 13:26 | `4446356` | Design: Punktmuster im Chat etwas kräftiger (v36) |
| 12:21 | `376e914` | Design: folgende Bubble im Chat angeschnitten, Rahmen bei 1440 × 900 (v35) |
| 12:20 | `49399b7` | Design: ganzer Chat mit folgender Mitchy-Bubble und Antworten im neuen Stil (v34) |
| 12:19 | `5ac184f` | Design: größeres Lesezeichen (v33) |
| 12:13 | `4b7dca9` | Design: Punktmuster blendet nach unten wieder aus (v32) |
| 12:12 | `7a2660f` | Design: Spieler-Schild links, ohne weiße Kanten, Craft inaktiv (v31) |
| 12:11 | `2ea3faa` | Design: Namensschild und Schweif an jeder Bubble, kein Verlauf über der Eingabe (v30) |
| 12:08 | `53990ee` | Design: Craft-Button in Butter wie die Münzanzeige (v29) |
| 12:08 | `b62a574` | Design: Namensschild nur mit Kontur (v28) |
| 12:06 | `4dfb555` | Design: Namensschild als gerade Pille, ohne Weichzeichner (v27) |
| 12:05 | `c707bc0` | Design: Namens-Banner oben rechts an der Bubble, nicht am Ergebnis (v26) |
| 12:03 | `d1979ff` | Design: Namen wieder wie vorher, weiße Kante an Eingabe und Craft-Button (v25) |
| 12:01 | `e9adffd` | Design: Eingabe schwebt über weichgezeichnetem Chat, ohne Ringe und Schatten, Avatare mittig (v24) |
| 11:58 | `38ac6ec` | Design: Avatare wieder wie vorher, Banner-Namensschild bleibt (v23) |
| 11:55 | `fa6cadf` | Design: Namensschild als gewölbtes Banner (v22) |
| 11:54 | `6b891ec` | Design: breitere Avatare mit nach oben gewölbter Oberkante (v21) |
| 11:52 | `33d7a60` | Design: Glas-Kanten, Squircle-Avatare mit Gesichts-Zoom, Namens-Pillen (v20) |
| 11:49 | `8aad103` | Design: glatte weiße 5-px-Kante an Craft-Button und Eingabe (v19) |
| 11:47 | `8210a68` | Design: Craft-Button mit 5 px Papierkante (v18) |
| 11:46 | `e06edfd` | Design: Craft-Button ohne Schatten, Zurück/X/Lasche mit Schatten (v17) |
| 11:44 | `685098d` | Design: Craft-Button nur mit Text, ohne Icon (v16) |
| 11:44 | `badcff6` | Design: Craft-Button dunkelorange mit heller Schrift (v15) |
| 11:43 | `8522ade` | Design: Craft-Button-Experiment (Creme, Orange, harter Schatten, Papierkante) |

## 2026-11-25

| Time | Commit | Change |
|---|---|---|
| 11:32 | `a24425d` | Design: style guide sheet of the new crafting interface (panel v13 + blueprint loading) - every value at an arrow's end, named colours with hex |

## 2026-11-24

| Time | Commit | Change |
|---|---|---|
| 22:27 | `14534f5` | Design: implementation plan version 2 - the crafting panel (v13) and the blueprint loading as one new version, with all values, timings and build steps |
| 22:17 | `367ecf6` | Design: ref mix v13 - new hammer and coin vector icons, the player avatar without neck; plan updated; mockup only |
| 22:13 | `c590235` | Design: ref mix v12 - back, close and coins in the bookmark's yellow; the player avatar shows the hair's ends; plan updated; mockup only |
| 22:05 | `8936bb9` | Design: ref mix v11 - thin white outline on the chat frame; back, close and coins in the panel's cream palette; plan updated; mockup only |
| 22:00 | `581c245` | Design: ref mix v10 - a subtle dot pattern on the chat frame; added to the implementation plan; mockup only |
| 21:55 | `cf49dec` | Design: implementation plan for the crafting panel redesign (look, avatars, blueprint loading) - to be built in one go later |
| 21:53 | `8de7145` | Design: silhouette loading - the plan inside the result card's box; when done, the plan fades out and the result card (drawing, name, tag, line) fades in; re-rendered; mockup only |
| 21:44 | `ed734c2` | Design: silhouette loading - the outline drawn half as fast (12.8 s); re-rendered; mockup only |
| 21:37 | `0f4f17d` | Design: blueprint loading - no bubble above the card; silhouette: the glyphs only fill the drawn line (no flying), drawn more slowly; re-rendered; mockups only |
| 21:32 | `2f8bf17` | Design: blueprint loading - the paper's bottom runs under the right curl, one continuous bottom edge; re-rendered; mockups only |
| 21:26 | `91e2704` | Design: blueprint loading - the right curl as in the reference (core to its left and bottom edge), no dimension lines; silhouette variant draws the outline as a line with glyphs flying in; re-rendered; mockups only |
| 21:21 | `637a837` | Design: blueprint loading - dimension lines drawn stroke by stroke like a pen; the right roll and curl meet as in the reference; both variants re-rendered; mockups only |
| 21:14 | `bb70b0a` | Design: blueprint loading card - no seam at the rolls, a wider curl core; new silhouette variant (random glyphs assemble the object's outline, then the asset loads into it); mockups only |
| 21:06 | `aca04aa` | Design: blueprint loading card - the right roll in two flat tones (no light seam), the grid clear of the edges, the drawing centred on the paper; re-rendered; mockup only |
| 21:03 | `d4efa19` | Design: blueprint loading card - the left roll curves into its curl, no gap; re-rendered; mockup only |
| 21:01 | `af02ef2` | Design: blueprint loading card as one vector plan like the reference (rolls joined to the paper, curled ends), square grid units; re-rendered; mockup only |
| 20:59 | `b9ca39b` | Design: blueprint loading card - the paper joined to its rolls, a thin white frame around the drawing; re-rendered; mockup only |
| 20:57 | `120a8ab` | Design: the loading card is the blueprint itself - blue grid paper between vector rolls, white bold Fredoka; GIF, MP4 and frames re-rendered; mockup only |
| 20:51 | `ff060b5` | Design: the crafting loading card as an animated ASCII blueprint (HTML, GIF, MP4, key frames); mockup only, not in the game |
| 20:42 | `04b5360` | Design: avatars show only the head, centred, both heads the same height; v9 re-rendered |
| 20:40 | `9aba28b` | Design: both avatars zoomed in a little (two fewer pixel rows at the bottom); v9 re-rendered |
| 20:38 | `1987b64` | Design: player avatar head matched to Mitchy's (same height and top); v9 re-rendered |
| 20:36 | `d8fc970` | Design: player avatar SVG with the game's pixel proportions (1.2 wide to 1 high), Mitchy unchanged; v9 re-rendered |
| 20:33 | `7e70050` | Design: the avatar SVGs in the in-game sprite colours, ref mix v9 with them; mockup only, not in the game |
| 20:30 | `8f249e1` | Design: Mitchy and player avatars as pastel pixel SVGs, and ref mix v8 with them; mockup only, not in the game |
| 20:24 | `42fd781` | Design: ref mix v7 - the v4 bubble shape with the v6 colours; mockup only, not in the game |
| 20:21 | `767c761` | Design: ref mix v6 - app-icon avatars (white 3px edge, orange/pink), cyan player bubble, bookmark lower; mockup only, not in the game |
| 14:17 | `a86e766` | Design: ref mix v5 - chat-style bubbles (Mitchy light, player blue), round avatars, warm names; mockup only, not in the game |
| 14:07 | `f2a9b6f` | Design: ref mix v4 - corner buttons and bookmark as in the reference, the whole screen blurred; mockup only, not in the game |
| 13:45 | `ea8ee65` | Design: ref mix v3 - vibrant avatars, Mitchy's portrait uncut, the crafted result as a bright panel; not in the game |
| 13:40 | `2250e78` | Design: ref mix v2 - tinted sheet, blue Fredoka bubbles, whole-head avatars, round corners, reference input colours; not in the game |
| 13:34 | `c5be42e` | Design: the current crafting panel with chosen parts of a reference (avatars, frame colour, sheet, corner buttons, Craft green, bright drawing background); not in the game |
| 13:23 | `b93cb9f` | Design: the blue and cream crafting panel see-through over the game, default view as PNG; not in the game |
| 13:21 | `b0f0868` | Design: a flower coin as SVG, flat style with soft gradients, the pixel flower as motif |
| 13:18 | `5cb5668` | Design: the crafting panel in blue and cream (Fredoka), default view as PNG; not in the game |
| 12:08 | `795441a` | Design: light crafting panel (help tags above the input), the flow as one vertical PNG |
| 00:01 | `d21b1c3` | Coaching Questions: the categories shown are chosen by hand |

## 2026-11-23

| Time | Commit | Change |
|---|---|---|
| 23:58 | `6e8ec56` | Journal: Coaching Questions, a sub page of the Project Log |
| 23:55 | `f4d8421` | Deadlines: the date is a draft until Save; a move counts only on saving |
| 23:15 | `432936d` | Screenshot: method I01 drawer with its figure |
| 20:09 | `50af236` | Screenshot: method I01 (Zotero) with its drawer open |
| 16:51 | `86a4a42` | Journal methods: figures with captions, Zotero optional |
| 16:17 | `c200a9b` | Journal methods: method sources and content sources, any number of each |
| 15:50 | `5ef3f65` | Journal-Methoden: Quelle aus Zotero wählen oder neu in Zotero anlegen, oder frei tippen |

## 2026-11-20

| Time | Commit | Change |
|---|---|---|
| 20:52 | `9c3b3cd` | Glyph-Icons: PNGs direkt aus dem Spiel, SVGs mit fester Position je Zeichen |
| 20:38 | `64ce4b5` | V2 Durchlauf mit Maßen: Slides bündig über den Maß-Screenshots, Figma-Farbnamen, fehlende Maße ergänzt (PNG + SVG) |
| 20:30 | `4f71475` | Preferences saved: die vier Vorschaubilder als PNG in Spielgröße, Glyph-Icons auch als 11-px-SVG |
| 20:15 | `9a922c1` | Ergebnis-Karte fest 300 breit; made with bricht nur nach dem Punkt um; V2-Slides neu |
| 18:41 | `7ffbced` | Variante 2: Recraft-Ablauf im Chat (R1–R5) als Bildablauf |
| 16:13 | `32264a5` | Präferenz-Icons Detail als PNG (4×, transparent) |
| 12:22 | `05ab9c6` | Tune future crafts: Pfeil als eigenes Icon mit Gap 10 statt Textzeichen; V2-Slides neu |
| 12:11 | `488fad8` | Icons: Textzeichen (✦ ▲ ▼ →) nicht als SVG, sondern in der README zum Kopieren |
| 11:57 | `6a04adf` | Icons V2 als SVG: Präferenz-Bilder, Auswahl-Dreieck, ✦, ▲▼, →, Fortschrittspunkte |
| 11:49 | `0d38ecd` | Preferences saved: Glyph-Icons in derselben 64×52-Box wie die Sprites; V2-Durchlauf und Maße als SVG |
| 11:46 | `ded6645` | Variante 2: Durchlauf und Durchlauf mit Maßen vertikal |
| 11:44 | `f6f7c97` | Variante 2: Maß-Seiten für alle 5 Slides, Durchlauf mit Maßen, Unknown words in der Zusammenfassung |
| 11:39 | `409871d` | Variante 2: Slide 1 mit Optionen statt Bewertung; Standard-Piratenschiff als SVG |
| 11:34 | `c7b488b` | Variante 2: Durchlauf in 5 Slides (Ergebnis, Tune, gespeichert, Recraft-Option, Recraft-Ergebnis) |
| 11:30 | `c847375` | Asset Piratenschiff: Farben aus der Spiel-Referenz, zweites Auge, Zahnlücken |
| 11:25 | `db0e1c4` | Asset Piratenschiff: weiche Pastellfarben, Totenkopf mit zweitem Auge, ohne Zähne |
| 11:19 | `4cf6146` | Asset Piratenschiff: Less-Version des Spiels in Pastell, Totenkopf mit zwei Augen, Punkte auf beiden vorderen Fahnen |
| 11:17 | `23e8fe0` | Ergebnisbild ohne Eckwinkel; Asset Piratenschiff pastell mit Punkten |

## 2026-11-19

| Time | Commit | Change |
|---|---|---|
| 17:38 | `61261f1` | Variante 2: Screenshots aktualisiert, Maß-Bild der Ergebnis-Karte |
| 14:09 | `ce62201` | Styleguide: Plan-Chips (Chip, Zustände, Farbpunkte, Zeile, Panel) ergänzen |
| 11:21 | `2c302c3` | Craft surprise: pixel sparkles like the reference (orange rays, yellow core, no outline); variant A ship with sparkles as SVG |
| 11:11 | `a7c0812` | Design (crafting specs): v1 size question file name without the broken ß |
| 11:11 | `6b859a1` | Craft surprise: stars sparkle around the ship (sail and skull stay); variant A run-through with size, colour and surprise |

## 2026-11-18

| Time | Commit | Change |
|---|---|---|
| 19:15 | `838b0ed` | Design (crafting specs): V1 + V2 from the current panel with the discussed spacing |
| 18:53 | `784258b` | Journal process model: the legend under the colour coding in an even two-column grid |
| 18:29 | `167248b` | Journal methods: reconcile the catalogue with the WDHA list, instruments, IDs and sources |
| 16:27 | `e112e30` | Journal: track methods in tasks, a methods table and the methodical process model |
| 16:17 | `fe8455f` | Design (journal): method type as a tone-on-tone tag in the process model rows |
| 15:50 | `a3268c9` | Design (journal): proposal for method tracking in logs, a methods table and the process model |
| 15:17 | `cea2220` | Workshop: prompt without corner brackets, Mitchy's close-up portrait in chats, phone layout fits |
| 15:10 | `f8517da` | Design (crafting specs): frame vs chat-area padding, drawn on the real panel |
| 14:36 | `01595ec` | Design (crafting specs): chat history bookmark as SVG (normal + hover/open) |
| 13:46 | `e8c3a21` | Design (crafting specs): hammer icon in the active Craft button colour |
| 13:10 | `21bdd30` | Design (crafting specs): close-ups from Mitchy's current look (cat8), tighter face crop |
| 12:27 | `367444e` | Design (crafting specs): face close-ups of Mitchy and the player (SVG, PNG, portrait box) |
| 11:59 | `be57dc1` | Design (crafting specs): variant A's pirate ship in blue (blue flag and sails, dark blue hull), same cells |
| 11:44 | `8991fa0` | Design (crafting specs): back to the game's own chat bubble, as SVG and as Figma steps |
| 11:41 | `a16fe38` | Design (crafting specs): measurement pages name every element's colours (style-guide name + hex) and radius |
| 11:39 | `9fdb854` | Design (crafting specs): soft chat bubbles as SVG and three crafted pirate ships (variant A, variant B before and after tuning) |

## 2026-11-17

| Time | Commit | Change |
|---|---|---|
| 13:31 | `94ff894` | Journal: reorder the tasks of an entry by dragging, only where the times still fit |
| 12:19 | `b24e7e3` | Design (crafting specs): the panel's icons as SVGs (close, back, history, hammer, pixel coin) and how to set the font |
| 11:22 | `3275f55` | Design (crafting specs): corner marks 3.5 · 6.5 · 3.5 · 2.5 on both arms (10er: 3.5 · 6.5) |
| 11:02 | `a39ca88` | Design (crafting specs): corner marks with one dash length (6) on both arms |
| 10:53 | `feb2391` | Design (crafting specs): corner marks as single strokes (sizes and SVGs per corner) |
| 10:51 | `13a5ef2` | Design (crafting specs): every colour of the panel, grouped (text, accents, surfaces, states, lines, coin icon) |
| 10:48 | `de03065` | Design (crafting specs): the chat frame's background colour, its exact width and corner marks |
| 10:47 | `35c71c9` | Journal: plan a time for a task and run a floating timer |

## 2026-11-16

| Time | Commit | Change |
|---|---|---|
| 14:21 | `d1b07b3` | Design: crafting panel specs for variants 1 and 2 (measurements, style guide, flow states) |

## 2026-11-10

| Time | Commit | Change |
|---|---|---|
| 14:38 | `d54306d` | Journal (Zotero): keep PDFs and files on their own, count what is left out |
| 13:36 | `038d6db` | Journal: sources from Zotero (sync, pick, add new, match older links) |

## 2026-11-09

| Time | Commit | Change |
|---|---|---|
| 14:59 | `9bc64d5` | Design (crafting panel): no empty-state text, tags only for new ideas and adjusting, a growing field |
| 14:50 | `45655e3` | Design (crafting panel): layout after the lo-fi |
| 11:43 | `39056ba` | Design (crafting panel): the detail settings as a popover above their tag, no dim or blur |

## 2026-11-08

| Time | Commit | Change |
|---|---|---|
| 22:03 | `eeeabb2` | Design (crafting panel): detail tags above the prompt (size, colour, atmosphere, density) |
| 19:19 | `b29397c` | Design (crafting panel): back, title, coins and close as a header inside the box; transparent outside |
| 17:19 | `db62ef1` | Design (crafting panel): a light, warm palette (cream, butter yellow, apple red, maroon, leaf green) |
| 17:15 | `0380c27` | Design (crafting panel): bubble tail at the top on the speaker's side, no name tag, Mitchy's portrait round |
| 17:11 | `68a68ae` | Design (crafting panel): coins next to the close button, names under the portraits again, seamless bubble tail |
| 17:08 | `7c246b9` | Design (crafting panel): coins as a filled round pill, the close button as a circle |
| 17:04 | `e1aa73b` | Design (crafting panel): chat bubbles as round speech bubbles with a name tag and a curled tail |
| 16:58 | `9124a56` | Design: the default crafting panel as one interactive HTML file for UI/UX iterations |

## 2026-11-06

| Time | Commit | Change |
|---|---|---|
| 23:37 | `2d15d02` | A/B comparison: Einzelbewertungen and Hypothesen & Belege can be folded |
| 22:10 | `04c35d4` | Dashboard A/B: each classification tile lists its people on hover (P-ID, Tally, In-Game) |
| 22:01 | `722a1ea` | Dashboard A/B: people per combined classification of Tally and In-Game |
| 12:08 | `6423219` | Hypotheses: a button to order them first created first or last created first |
| 09:49 | `338c647` | A/B Gesamtbewertung: the timing question (Teil 2) counts as a Tally criterion |
| 09:13 | `ce47d54` | A/B Gesamtbewertung: new tile and popup design; every Tally criterion listed |

## 2026-11-05

| Time | Commit | Change |
|---|---|---|
| 15:26 | `5a22c7f` | A/B comparison: the Gesamtbewertung counts the criteria each variant won |
| 15:12 | `d97dc11` | A/B comparison: show which Tally question decides the Gesamtbewertung |
| 15:00 | `5b14a5e` | A/B comparison: Teil 2's timing question as a row, and how telling each result is |
| 14:54 | `920b78a` | A/B comparison: the Gesamtbewertung tiles (Tally, In-Game) explain their result on hover |
| 14:49 | `080ab23` | A/B comparison: the Tally rows explain their result on hover (votes per person, test) |
| 14:38 | `9fd140e` | Hypotheses: link a selected word to a figure or a Beleg |
| 14:21 | `c70ec57` | Figure links: name every figure by page, category, title and number |
| 14:17 | `c07966b` | Hypothesis editor: a Beleg from a statement shows its P-ID, not editable; only the colour is chosen |
| 13:56 | `0f4a5a6` | Hypothesis editor: Abbrechen and Speichern at the top, Löschen stays at the bottom |
| 13:52 | `66d8cfc` | Hypotheses: survey question on a Beleg in italics, as in Qualitatives Feedback |
| 13:50 | `55bc980` | Hypotheses: P-ID on each Beleg, the question for survey free-text Belege |
| 13:46 | `aaec88b` | Figure links: add the Übersicht sections, group the picker by page |
| 13:31 | `b8ca85e` | Hypothesen editor: the interpretation's test person as a dropdown, Allgemein by default |
| 13:21 | `3e35a26` | Hypothesen: the person chip in a row of its own above the interpretation; no P-ID on its Belege |
| 13:14 | `becc38b` | A/B-Vergleich: several interpretations per hypothesis, each for a test person with its own Belege |
| 13:06 | `300e9de` | Feedback dashboard: one design system – cool greys, one green, blue and orange, a type scale |
| 12:48 | `275e991` | A/B-Vergleich: Hypothesen & Belege in the new layout, the in-game scale only in the popup |
| 12:32 | `cd72262` | Feedback dashboard: no Journal colours – the one green is the dashboard's own |
| 12:24 | `ba61056` | Feedback dashboard: no list icon before the section chips in the page head |

## 2026-11-04

| Time | Commit | Change |
|---|---|---|
| 23:31 | `c070504` | Journal Methods & Methodology: titled by the method block, the log's title below |
| 23:04 | `579adc9` | Journal timeline: beams hold their whole title, items out of view shown at the edge |
| 22:58 | `255a26d` | A/B-Vergleich In-Game: the 1–5 scale inside the calculation popup |
| 22:45 | `bd61014` | A/B-Vergleich In-Game: 1–5 scale per question, calculation on hovering the variant |
| 22:12 | `841bc5f` | A/B-Vergleich: Gesamtbewertung from Tally and in-game, Einzelbewertungen per source |
| 19:44 | `2c29af9` | Feedback dashboard: magnifier-check icon for Klassifizierung, fix A/B edit card overflow |
| 19:33 | `b380a67` | Qualitatives Feedback: Zu prüfen folded, no filter chips, room under the search |
| 19:19 | `c65f416` | Qualitatives Feedback dashboard: show / hide only under the problem figures |
| 17:48 | `ddb2f4a` | Qualitatives Feedback dashboard: three tabs, no title in the card |
| 17:45 | `ce47fcc` | Qualitatives Feedback: the dashboard as one card with tabs |
| 17:32 | `c53374b` | A/B-Vergleich: the variant colours of the rest of the dashboard (A dark grey, B orange) |
| 17:28 | `af0a7f4` | Qualitatives Feedback: Klassifizierung des Feedbacks and A/B-Vergleich & Gestaltungsableitung |
| 15:35 | `73562a3` | Qualitatives Feedback: Beobachtungen & Feedback, Tally answers apart, one search row |
| 15:14 | `22c8165` | Qualitatives Feedback: shorter page – foldable parts, one statement per person |
| 14:31 | `d552e9d` | Crafting UX: rate each person's problems (A · S · W), top three central automatically |
| 14:13 | `a4ef7cb` | Neue Spieldaten: not accept them, or hide the notice |
| 14:05 | `094891c` | Journal timeline: every deadline in a row of its own, titles always inside the beam |
| 14:04 | `2613ba1` | Crafting UX: UX-Problemanalyse & Lösungsentwicklung |
| 13:40 | `3a124a7` | Journal: milestone timeline on a fixed week scale with coloured beams |
| 13:26 | `47121a8` | Crafting UX: shared problems in the reference layout; one green everywhere |
| 12:34 | `b44b307` | Survey statements follow the live Tally matching, with their tags |

## 2026-11-03

| Time | Commit | Change |
|---|---|---|
| 15:14 | `a8e6b9d` | Crafting UX: shared problems as groups of their own, apart from the recurring findings |
| 14:46 | `cc657dc` | Crafting UX: the Crafting-Bezug alone decides; every affected statement listed |
| 14:05 | `ae2b9cb` | Journal: own block categories (new, rename, recolour, delete) |
| 13:24 | `f6cd0b1` | Feedback dashboard: Crafting UX page (classification, main problem per person, shared problems) |
| 12:22 | `0cdacee` | Journal entry as an activity log: icon node, tasks on a timeline, coloured block cards |
| 11:49 | `d4cd215` | Journal: tasks documented on their own; one edit session; entry overlay on every page |
| 10:16 | `ae18572` | Journal: new entry as a drawer with tasks, daily check-in, tags, Tuesday weekly review |
| 09:45 | `aefc469` | Journal Project Log: table with filters and pages, the entry beside it in a panel |
| 09:33 | `92c5e5b` | Review windows: question and wording editable, reset per side with a confirmation |
| 09:14 | `0ace50d` | Journal Overview as a dashboard: tiles, milestone timeline, three cards |

## 2026-11-02

| Time | Commit | Change |
|---|---|---|
| 22:43 | `2f26f28` | Journal dialogs: typing no longer loses the field after each letter |
| 22:41 | `3b3b8ae` | Journal deadlines: a moved deadline asks why, in one short sentence |
| 22:38 | `40337aa` | Project Journal at /journal: editable Overview, one Project Log, synced section pages |
| 20:23 | `a8b131b` | Daten hochladen: import a tag coding file through the review window |
| 18:04 | `3c72c69` | Exports: names only from the notes header, not from survey answers |
| 17:48 | `b3b2016` | Exports: placeholders in the survey's name field are not names |
| 17:33 | `90aedd8` | Exports: pseudonymise everything, not only the notes header |

## 2026-11-01

| Time | Commit | Change |
|---|---|---|
| 14:38 | `61d9c42` | Phones: one title row with menu icon and participants picker; search higher |
| 14:28 | `b8923ec` | Phones: the page title in the top bar, not twice |
| 13:50 | `801378d` | Qualitatives Feedback: Alle / Ungeprüft / Geprüft as tabs above the statements |
| 13:42 | `c1e69a9` | Sidebar line over the whole page; previews as scrolled viewport shots |
| 13:32 | `b053944` | Aktionen: mark the selected statements as checked or unchecked |
| 13:16 | `9dec143` | Qualitatives Feedback: the AI buttons the same size on phones |
| 13:12 | `dfac217` | Qualitatives Feedback: the statement rows as they were |
| 13:03 | `7025577` | Qualitatives Feedback: filter and selection on one line, counts back |
| 12:55 | `81fb997` | Remember: before/after portfolio previews for dashboard UI changes |
| 12:55 | `e4ad57a` | Qualitatives Feedback: one 'Aussagen' card, as in the reference |
| 12:45 | `ab234a8` | Qualitatives Feedback: participant card and a calmer statement list |

## 2026-10-31

| Time | Commit | Change |
|---|---|---|
| 09:42 | `7ef8bda` | Remove the Deutsch/Original/Beides switch |
| 09:33 | `23f7b6a` | Qualitatives Feedback: filter-first overview; sticky page head with section links |
| 09:02 | `cfa2c70` | Page head: the participants picker always in the top right corner |

## 2026-10-30

| Time | Commit | Change |
|---|---|---|
| 12:46 | `66d766b` | Dashboard: phone and tablet pass |
| 11:36 | `6209a50` | Tags page: Sichtbarkeit folds with an arrow beside its title |
| 11:33 | `8afa461` | Tags page: an arrow folds the visibility condition open and shut by hand |
| 11:28 | `ff03c02` | Tags page: Sichtbarkeit with two checkboxes; only the condition on a darker ground |
| 11:26 | `5085d1c` | Tags page: Sichtbarkeit with 'Immer anzeigen' ticked by default; unticking unfolds the condition |
| 11:23 | `d705976` | Tags page: Sichtbarkeit as one checkbox 'Nur anzeigen, wenn …' |
| 11:17 | `cc3b332` | Tags page: Sichtbarkeit folds open; the two choices as chips |
| 11:07 | `872cec8` | Tags page: Sichtbarkeit as a summary line with a pen; editing shows the options on a darker ground |
| 11:03 | `66e6a94` | Tags page: the whole Sichtbarkeit block on a slightly darker ground |
| 11:02 | `e120265` | Tags page: visibility as a dropdown (default 'Immer anzeigen') on a slightly darker ground |
| 10:59 | `26c46d0` | Tags page: the visibility condition (category = tag) in one row |
| 10:57 | `dab09d6` | Tags page: category card in the new layout |
| 10:51 | `16f37de` | Tag editor with sub-tags in a box, Variante under Crafting, foldable Übersicht, game behaviour stats |
| 10:31 | `77d7334` | Tags: categories shown only when they apply; even spacing in the tag cards |
| 10:02 | `f1f1faf` | Tags: editable meanings, own meanings that count, order by drag and drop |

## 2026-10-29

| Time | Commit | Change |
|---|---|---|
| 21:07 | `3c8f13b` | Several Befunde per statement; each page keeps its own scroll place |
| 12:40 | `c046fc3` | Dashboard font: Inter instead of ABeeZee |
| 12:27 | `0edb656` | Dashboard redesign: ABeeZee, light rounded UI, section cards, export menu, valid n |
| 12:04 | `2c193f0` | Qualitatives Feedback: editable participant header with links, click to correct, undo Geprüft |

## 2026-10-28

| Time | Commit | Change |
|---|---|---|
| 15:12 | `f0d6e32` | Qualitatives Feedback: edit several selected statements at once |
| 13:22 | `716999d` | pnpm-lock.yaml: drop @anthropic-ai/sdk, in step with package.json again |
| 13:17 | `ba1c939` | Checking a statement keeps only the tags chosen |
| 13:12 | `441853f` | pnpm update |
| 13:04 | `13d4243` | Revert "Study dashboard AI on the Claude API" |
| 12:54 | `9f9ba2d` | Study dashboard AI on the Claude API |
| 12:26 | `9a4d5d6` | KI-Umformulierung: one statement regenerated by a short hint |
| 12:11 | `930a8cc` | AI rewording of statements with criteria; AI tags checked and edited in a review window |
| 12:03 | `e9660ed` | AI recurring findings, tidier Qualitatives Feedback, Daten & Validierung in sub-pages |
| 11:44 | `49abe8e` | Tags on all selected statements, AI suggestions reviewed first, changes preselected |
| 11:34 | `dc2a6f7` | Qualitatives Feedback: a statement's section can be changed |
| 11:25 | `8781e9b` | Qualitatives Feedback: a question can be added to any statement |

## 2026-10-27

| Time | Commit | Change |
|---|---|---|
| 23:27 | `b9c1cfd` | Teil 4: count each answer once per participant |
| 23:13 | `c720203` | Teil 1 answers per participant, set by hand |
| 22:27 | `a54a075` | Single-link stats, profiles follow the filter, times worked out while typing |
| 21:49 | `7e27307` | Participants with several links: attempts and three duration metrics |
| 19:10 | `b4165a3` | Survey statements in Qualitatives Feedback follow the pairing |
| 18:38 | `6114614` | "Von Hand" is a movable rule; the hand picks are editable in the settings |
| 18:25 | `637f814` | Re-upload asks about rows held by hand; settings list them; the sidebar shows the build |
| 18:11 | `95a5a58` | Settings at the top of Daten & Validierung: rule order, time window, order, time zone |
| 17:41 | `c99898a` | Survey rows can be swapped between two participants; the pairing table shows each row's test ID |
| 17:23 | `d5fefdb` | A final confirmation before any import is stored, showing new, kept and unchanged |
| 17:06 | `51ec6f7` | Survey times normalised to UTC, every conflict asked, game data never taken over unasked |
| 13:11 | `e363786` | Every dashboard feature fits phones, tablets and desktops |
| 12:39 | `38ca22c` | Leave participants out by checkbox, in the participants menu and in figures |
| 12:33 | `2505f75` | Imports never overwrite: every change is checked first, every state is saved |
| 11:15 | `bc3a4c5` | Fix the single-link view (P005.1, P005.2) showing no data |
| 11:11 | `69793d3` | Tag several statements at once |
| 10:38 | `ded2521` | A reload of /feedback comes back to the same scroll position |
| 09:58 | `2c4ec63` | Every figure can leave out single participants |

## 2026-10-26

| Time | Commit | Change |
|---|---|---|
| 20:13 | `7ced431` | Count only participants who played a user-testing link |
| 18:10 | `bc0df54` | Follow-up questions in the notes are editable |
| 16:42 | `95bb40a` | Original korrigieren opens the original for editing at once |
| 16:29 | `0e854cb` | /feedback: a new statement opens ready to type |
| 16:11 | `d7a1861` | /feedback: each participant question once in Abb. 4 |
| 15:52 | `2139e63` | /feedback: Tally questions exported as one column per option |
| 15:41 | `eb74f48` | /feedback: participant details as one chart, filterable by answer |
| 15:33 | `73dae6f` | /feedback: single-choice survey questions evaluated per option |
| 15:26 | `8a4ff0d` | /feedback: editable duration, whole minutes; survey parts by position |
| 15:22 | `9dae12c` | /feedback: raw and analysis exports |
| 15:20 | `c712599` | /feedback: whole dashboard in German or English |
| 15:11 | `611b33c` | /feedback: qualitative codes with a Codes view |
| 15:09 | `a00cc0c` | /feedback: German versions of notes and survey texts, editable |
| 14:54 | `7c28606` | /feedback: three duration measures, choosable, with interruptions |
| 12:21 | `9d9ef04` | /feedback: chart labels wrap instead of being cut off |
| 12:14 | `4f82db5` | /feedback: Teil 4 answers of all participants with an answer filter |
| 12:10 | `c7ef6ae` | /feedback: survey submission times shown in German time |
| 12:07 | `e53aca7` | /feedback: survey rows paired strictly by order unless time matching is chosen |
| 12:02 | `92a43d7` | /feedback: crafting results by run, every result; free text by participant |
| 11:43 | `f84d5ea` | /feedback: participant details in one figure with a question filter |
| 11:41 | `58a189d` | /feedback: crafting and game flow on the overview, English survey parts, Eingriff tag |
| 11:12 | `a806e31` | /feedback: notes in any field order, survey rows matched without an id |
| 10:44 | `24e5b06` | /feedback: page scrolls, one highlighted sidebar entry |
| 10:26 | `7f168e5` | /feedback: study evaluation dashboard for the thesis |

## 2026-10-24

| Time | Commit | Change |
|---|---|---|
| 10:03 | `07b7907` | Review link: no password |
| 09:33 | `49d01b2` | Lock the main site with the dashboard password; a separate review build and Worker for a developer |

## 2026-10-23

| Time | Commit | Change |
|---|---|---|
| 16:11 | `07e897a` | Evaluation: the participant selector splits people with several links |
| 14:25 | `fbd53de` | A run without the survey ends when the game was closed; several links read P009.1, P009.2 |
| 12:47 | `0afae9d` | Participants: set a link's finish time; ids without a link can be deleted or moved |
| 12:41 | `6d36c94` | Survey link carries the participant id as tallyid; dashboard shows the next id |
| 10:48 | `df9d485` | The final survey always ends the run: finished links can't fall back to expired |

## 2026-10-22

| Time | Commit | Change |
|---|---|---|
| 17:59 | `ec928e8` | Dashboard: choose which participants the evaluation includes |
| 17:56 | `d4a4647` | Dashboard: a changed participant id replaces the old one everywhere |
| 17:31 | `c963c3c` | Participants: tracking survives id changes, numbering counts people, links grouped |
| 17:17 | `3487f35` | Dashboard: save all participants as one JSON file each, in a ZIP |

## 2026-10-21

| Time | Commit | Change |
|---|---|---|
| 13:12 | `9052f04` | Dashboard: rewrite a link's participant id, the counter goes on from the highest id |
| 13:09 | `1f2bf2d` | Add the /test link: the /1 quests plus free tokens of both crafting variants |

## 2026-10-19

| Time | Commit | Change |
|---|---|---|
| 21:00 | `a86be32` | Library picks: any dog for a plain dog word, birds from the parrot, varied ship bases |
| 20:21 | `1d1a665` | Survey link: a personal link's test_id is always the dashboard's participant id |
| 20:15 | `e6e6d11` | Playtest fixes: companion hint at the shop, design A always asks, unknown-word setting covers undrawable details |
| 19:22 | `c8a5200` | Design B: name unknown words with the result; a setting to craft or leave them out |
| 19:14 | `005909f` | Ask about every unknown word; library pictures only for the thing asked for |
| 18:53 | `5d937b7` | Playtest fixes: fresh state per personal link, AI & data notice, dialogue by arrow, planting at the bed |
| 17:55 | `eb1fc30` | Delete links and edit notes on the Participants tab |
| 17:31 | `bb2af58` | docs reorganizing |
| 17:00 | `414b5dc` | usertesting protocol update |
| 16:58 | `6c62de2` | Order, condition, design and fallback as explicit data columns |
| 15:38 | `3d29a81` | Consent step on the personal links; start/end time per participant |
| 14:40 | `fae2153` | project log update |
| 14:39 | `7433dec` | Personal invite links, AI budgets, run log and per-participant dashboard |

## 2026-10-18

| Time | Commit | Change |
|---|---|---|
| 22:49 | `e286751` | Profile menu folds back in on a click elsewhere |
| 22:46 | `69aac5d` | O opens and closes Settings |
| 22:41 | `18d9a64` | No camera zoom on /intro/1 and /intro/2 |
| 22:36 | `f9fe1cb` | project log update |
| 22:35 | `e3cefe5` | Intro never replays once finished; map discovery toast above the map |
| 21:47 | `e769aaa` | Crafting fixes from a 2x50 stress test (designs A and B) |
| 21:25 | `f7d61bf` | Map: palms, garden and other backed sprites in their in-game tone |
| 21:19 | `22c13ab` | Map: framed on the home islands, solid sprites, edges fade into the panel |
| 21:15 | `ee97b5a` | Map: back to the in-game picture, fully zoomed out, with arrows |
| 21:11 | `cb9fc6c` | Illustrated map: the whole island at once, drawn in a cozy map style |
| 20:55 | `946570f` | Skip intro on the test links /1 and /2, in the live game too |
| 16:15 | `1d01c39` | Teal dragon: neck and body gaps filled |
| 16:13 | `7bd25ec` | Teal dragon and bunny in the pet library; names follow the main object |
| 15:32 | `77881c0` | Fallback note: 'improved' in a next patch |
| 15:31 | `1536be1` | Crafting never fails: one unified fallback on every link and design |
| 15:09 | `6e5421d` | new ship assets |
| 15:07 | `8598d97` | Capybara in the pet library; repeat copies removed |
| 14:55 | `ff0a4a9` | new pet assets |
| 14:49 | `e520fda` | Remove the second upload's duplicate refs (identical copies of the first) |
| 14:46 | `f6765f3` | New pets in the library: cat, fox, cow, moose, parrot, snail |
| 14:45 | `6ca6b9d` | new animal assets |
| 14:41 | `6246640` | new pet assets |
| 14:33 | `0eda032` | Hints, dates, intro on /1 & /2, Mitchy's Sell Items |
| 10:38 | `d2d931d` | Surprises by category, placed on the item's own marks |
| 10:24 | `00f3a22` | A universal surprise library, placed from the item's silhouette |
| 10:11 | `06b23ef` | Crafting: small boats find the library boats; Surprise me keeps the player's colour |
| 09:44 | `5054f08` | Pre-clarification fallback: one question per unknown word |
| 09:43 | `60d4c38` | Bug-report toast when the game doesn't know an object yet |
| 09:42 | `03b98a8` | Crafting fallback: themed word lists, a grammar-aware reader, unsure questions; /4 AI drawing |
| 09:02 | `3f1b33c` | Pre-clarification: unknown words get the two closest known words to pick |
| 08:27 | `907f335` | Crafting reads the prompt first: typos fixed, size/colour/details as tags |

## 2026-10-17

| Time | Commit | Change |
|---|---|---|
| 22:29 | `74fc5aa` | project docs |
| 22:28 | `83d8425` | Quest panel: a larger hint button (34 px, 21 px bulb) |
| 22:24 | `68729c0` | Post-craft preferences: detail, colour, surprise, scope with true previews; viking ships |
| 22:15 | `68d4041` | Pre-clarification crafting: rainbow colours, and a craft that never fails |
| 20:49 | `5541d65` | Crafting colours in the game's palette; quest bookmarks flush with the edge |
| 19:59 | `be25ea9` | Shop: pixel cart and clover-coin bookmarks; the new coin everywhere |
| 19:37 | `a24e2aa` | new bench collider |
| 19:36 | `99a1f11` | Bench: walk slowly to the seat's front, then sit |
| 19:29 | `9b820e6` | new usertesting protocol doc |
| 19:26 | `0d44829` | Seated player: rest on the seat's front edge, keep the standing colours |
| 19:09 | `3a555fa` | new env asset placed |
| 19:03 | `2b09180` | organized docs |
| 19:00 | `2101491` | Bench: no black outline, the game's colours, a contact shadow |
| 18:53 | `6c31dba` | Sitting pose, walk to the bench to sit, intro starts on the bench |
| 18:30 | `70971c5` | organized files |
| 18:22 | `ff692b3` | Cascadia Code as the game's font, Sarasa Mono only as its fallback |
| 18:12 | `00b3a7b` | Widen the bundled font to the 0.6em cell the game was drawn for |
| 18:07 | `f69992c` | Quest panel bookmarks: pixel-art clipboard and WASD icons, bigger tabs |
| 17:51 | `6a5b30c` | Square ground: the world ratio follows the bundled font (2:1) |
| 17:45 | `a87d587` | Crop art: sprout, strawberry plant, pumpkin; 3 berries per harvest |
| 17:31 | `0503f94` | Required name, date and garden prompt reach, sittable bench |
| 16:49 | `a2a8fd1` | project log update |
| 12:17 | `23f5373` | Bundle Sarasa Mono and take font metrics from one module |
| 11:02 | `49d802d` | Shadows on the terrain's real grid in any font |
| 10:51 | `88bb078` | Fence shadows built like the player's shadow |
| 08:44 | `44efed3` | Fence shadows visible under every piece |
| 08:35 | `3f75ef2` | repoisitoned house fence |
| 08:31 | `bbce705` | repositioned bushed |
| 08:31 | `3a370c9` | repositioned assets |
| 08:29 | `dc44641` | Fence shadow: one full ground square at the piece's feet |

## 2026-10-16

| Time | Commit | Change |
|---|---|---|
| 22:34 | `4bad2df` | Fence shadow at the piece's bottom edge |
| 22:28 | `bec6f24` | Fence shadows as one even row of ground pixels |
| 22:24 | `7f12733` | Small contact shadows under fence pieces and gates |
| 22:22 | `430bc9f` | ground painting |
| 22:15 | `299d1db` | bed collider |
| 22:14 | `07c984c` | Scalable garden bed, and its door from both sides |
| 22:10 | `7639325` | Walk through the open picket gate |
| 22:06 | `9d07009` | new fence placement |
| 21:54 | `7774b95` | Picket side sticks as straight upright slats |
| 21:50 | `10ff1d4` | new fence |
| 21:49 | `8336ec5` | Fence editing in eighth tiles, and side sticks for enclosures |
| 21:42 | `4945fcf` | Modular picket fence from the reference sheet |
| 21:39 | `55552d3` | project log update |
| 21:32 | `ca0d1b1` | Hint sparkles, cinematic lock, can in hand, ship seats, boat shadows |
| 15:21 | `f44434a` | Named library assets and exact colours from the AI |
| 14:55 | `e59ad17` | Four ships as a modular reference system |
| 12:54 | `224c8f8` | 37 dog references from the pixel-art sheet, found by breed in any language |
| 12:30 | `d4d47b3` | Held items by their handle at one size, behind the hand; surprise always asked |
| 12:11 | `de3921c` | Crafting: cell fill for crafted items, watering cans from the references, pre-preference questions from what's open |
| 11:28 | `669a62d` | Coloured slot icons, unsellable items and placed items greyed with a hover note |
| 11:19 | `9935a54` | fixed house collider |
| 11:03 | `6466bc3` | F prompts from all round an object, Mitchy's Recraft and Sell Items |
| 10:59 | `de0c218` | moved bed |
| 10:51 | `0e1f5bc` | Water bar rim, F labels away from the player, shop F label, boat jumps, smooth sailing, follow Mitchy to the shop |
| 10:22 | `63b7fc6` | new watering can assets |
| 10:13 | `b04af29` | Plant water bar with drying out, token-only shop (max 3), checkpoint saves, filled fallen dates |
| 09:49 | `9da1f14` | resized quest panel |

## 2026-10-15

| Time | Commit | Change |
|---|---|---|
| 23:11 | `743fa7e` | Start screen: the button column is anchored by its first button, so an added New Game goes below and Start/Continue never moves |
| 22:40 | `74ea8dd` | new env asset placed |
| 22:38 | `1285741` | SVG of the palm with its ground shadow (the game's ground-shadow steps under the trunk) |
| 22:36 | `87ca8b6` | env ground paint |
| 22:20 | `9a62700` | Ground tab: a Sand brush (beach sand like the coast, frayed edge, no wild flora on it) |
| 22:18 | `3126b4d` | fav icon upload |
| 22:10 | `f828446` | vite update |
| 22:10 | `e912379` | vite update |
| 22:02 | `2a0fa2a` | start screen edits |
| 22:01 | `c608e3a` | new palm fav icon + start screen edits |
| 21:58 | `64f248c` | 32x32 SVG of the player's head in the in-game colours (theme saturation x1.28, brightness 1.08) |
| 21:53 | `45a1c5d` | new fav icon test |
| 21:53 | `44fcf47` | new fav icon |
| 21:48 | `7d0b98e` | crafting lib |
| 21:46 | `af25841` | Square (1:1) SVGs of the player and the palm, drawn from the game's own sprites like the solid canvas |
| 21:26 | `fa7d257` | Quest panel: a finished step is crossed out and slides out for the next (played when the quest view is next seen); each feedback a second longer; panel taller and lower; FIRST DISCOVERY notes with the new texts |
| 15:42 | `e2e8ef0` | ground painting + start screen |
| 15:27 | `eac6080` | scene marker placement |
| 13:39 | `ad45985` | Modular glyph fences: rail/upright/post/gate in two woods plus sign boards (editor Assets → Fences); Shift-drag lays a row; gates open/close with F (open art, posts-only collision, saved) |
| 13:23 | `ee7baf4` | Shop island baked from the reference map's right island like the main island (coast, beaches, cliffs, stones); baked-island code shared; shop on its terrace; boat trips land at the new quest.shopLanding marker on its south beach |
| 13:20 | `83b354f` | new marker location |
| 13:19 | `09653f2` | island repositioned |
| 13:15 | `dd49005` | env asset placed |
| 13:15 | `d4cf908` | Editor Islands tab: drag islands to move them (whole tiles), optionally taking everything on them along; offsets saved in world.json, ground redrawn on drop, undoable |
| 13:07 | `ae96511` | Main island reshaped from the reference map: baked cell classes (coast, sand, cliff faces that block walking, stones in the water); placed decor and old painted ground cleared; house, garden, Mitchy, spawn, intro/boat markers and start screen moved onto the new island |
| 12:40 | `9d54eeb` | pond water speed adjsuted |
| 12:36 | `1b50cad` | Pond: always [F] fill water; F with nothing to fill says it needs a container |
| 12:30 | `13f5bc7` | Ponds: the current (glyph) pond fills the watering tool in hand ([F] fill water, or 'needs a container to fill'); pond hint/marks find it; Theme tab water speed slider for every pond's animation |
| 12:01 | `698bec6` | start screen |
| 10:57 | `20a8fd4` | start screen |
| 10:56 | `4e7e36a` | Start screen buttons: ◆ name ◆ on the highlighted (hovered / ↑↓) one |
| 10:52 | `d245faf` | White flower favicon (the game's white flower colours), now the tab icon |
| 10:52 | `7dccfef` | start screen edit |
| 10:41 | `391efed` | start screen title size adjusted |
| 10:34 | `912fb0d` | 16x16 SVG favicons from the game's own sprites: the pink flower (now the tab icon) and the static player |
| 10:28 | `69f060c` | start screen edit |
| 10:25 | `cdc27de` | start screen edit |
| 10:23 | `fa98d41` | Grass tuft drawn filled like the stones and bushes (solid canvas, opaque backing per cell); still walked through |
| 10:13 | `131dbd1` | Start screen player size slider in the editor; HUD head drawn with the in-game player's own canvas, shade and filter (theme saturation, outfit colours follow) |
| 10:11 | `3b5b38c` | start screen changes |

## 2026-10-14

| Time | Commit | Change |
|---|---|---|
| 14:50 | `ce786b2` | new title |
| 14:45 | `7219465` | Ground signs on land down to ~2% of cells on every ground kind (one shared gate; the kind only picks the sign) |
| 14:42 | `2102609` | No 'water!' badge over thirsty plants; a sailing boat's drawn hull keeps a few px of water from the sand (checked against the painted water blocks, not one point per tile) |
| 14:40 | `3c3ce2c` | new title font |
| 14:39 | `b1efd6f` | Quest panel without questline title/intro, quest bookmark blinks after Controls, gate prompt from inside the bed, ! bubbles clear once interacted with, ocean sparkle layer actually clears (no dots over land), seed names, toasts and Mitchy bubble in the design system, boat prompts (F enter / B pack, F disembark near land), flowers drop no seeds |
| 14:17 | `1f5099e` | Palm: 'already picked' message in the design system in the F label's spot, replacing it; all three shaken date bunches land where they fell |
| 14:14 | `a8f8fb7` | new collider fixes |
| 14:06 | `dc1f289` | wrote case study notes |
| 13:59 | `e2d2dc7` | Quests rewritten with a hint system; seed gift; harvest F prompt |
| 13:21 | `68196bf` | Garden gate F prompt; first-discovery toasts in the quests |
| 13:07 | `4a0b5e8` | Watering animation: F next to a planted seed with the watering tool |
| 12:57 | `4ed9a95` | No armchair interaction: the house's door is what's left |
| 12:54 | `ce970e0` | edited house collider |
| 12:43 | `455d14e` | Collider boxes in the editor: draw, move, resize, delete |
| 12:34 | `3390737` | relocated positiong of an asset |
| 11:18 | `4d12231` | The player's dark eyes everywhere: start screen, editor, map |
| 11:12 | `aba6773` | The player's dark eyes while walking too |
| 11:05 | `55908b1` | Sign boards: wood under each picture, so a flipped board stays whole |
| 11:04 | `fd81f37` | relocated wayfinder |
| 10:51 | `f3e0904` | Wooden Directional Sign 3: boards that flip and tilt |
| 10:48 | `9e58c41` | new wayfinder |
| 10:32 | `eb6b10e` | relocated wayfinder |
| 10:32 | `e76dd1f` | relocated wayfinder |
| 09:48 | `50ae589` | new wayfinder |
| 09:47 | `5010d97` | Colour sliders for every object: saturation, brightness, tint |
| 09:39 | `9d22113` | Wooden Directional Sign 10: boards that flip and tilt |
| 09:35 | `7291590` | new wayfinder |
| 09:26 | `833789a` | Wayfinder (v4): the new signpost, with flippable and tilting boards |

## 2026-10-13

| Time | Commit | Change |
|---|---|---|
| 19:07 | `9b863a3` | new wayfinder |
| 18:59 | `925b744` | title changes |
| 18:57 | `c622dbe` | Palm tree's F label beside its trunk; the house stair blocks paintable |
| 18:55 | `b3856fe` | collider fix |
| 18:52 | `6bd5a5f` | house collider edit |
| 18:51 | `7c873cd` | No label on hover: only the nearest thing in reach is named, with F |
| 18:35 | `1859172` | Intro door: the beach view scaled down into the open part |
| 18:31 | `ae271fd` | The F label sits above an object's top-right corner, still |
| 18:26 | `01eab6d` | Drop Mitchy's greeting text bubble; his F label is back |
| 18:12 | `1435a9e` | No name label over Mitchy |
| 18:08 | `70f134d` | Mitchy's "!" bubble while he's waiting for the player |
| 17:48 | `b255c55` | The interact label in the design system's look |
| 17:44 | `92d14f7` | Interact prompt: the old hover label instead of the bottom panel |
| 17:40 | `3067fa9` | placed new asset |
| 17:38 | `f3b5532` | Interact prompt: walk up to something, [F] and what it does show, F does it |
| 17:02 | `522c33c` | The Glyph Generator's wooden directional sign gets the wayfinder's sign controls |
| 17:01 | `db8cf65` | placed one stone |
| 16:57 | `221b65a` | new bush |
| 16:54 | `1233ca7` | painted ground |
| 16:47 | `5732b03` | new env changes |
| 16:41 | `eab20c7` | Wayfinder: new sign art; each board points either way and tilts, the sign flips, the pictures stay readable |
| 16:34 | `b698e72` | env assets repositioned |
| 16:24 | `60c4504` | new wayfinder |
| 16:20 | `cc6cae6` | Glyph Generator: sending to the assets or crafting library never overwrites |
| 16:17 | `281cdd6` | A new look for Mitchy: grey cat with gold glasses, brown vest and purple tie |
| 16:04 | `621f76b` | Start screen: centred button text; the subtitle its own piece in the editor |
| 16:00 | `13db57c` | start screen change |
| 15:47 | `7eaae1a` | Start screen buttons in the in-game dialogue choices' look, taller |
| 15:47 | `d3b35d1` | new changes in start screen |
| 15:21 | `1c9e061` | Start screen: the editor's layout comes out the same on every window |
| 15:02 | `16d4a51` | new start screen layout |
| 15:01 | `b174a6d` | new title font |
| 14:48 | `e56f690` | Start screen: the new ASCII Bay logo as its title, uploadable and placeable in the editor |
| 14:43 | `36eeeb7` | Fewer signs on the base ground |
| 14:35 | `24cb6cc` | start screen positioning |
| 14:23 | `fb40687` | Editor: a Start screen tab to lay out the start screen |
| 13:07 | `c0b44e8` | Start screen: a live in-game view instead of a screenshot; no flowers by the title |
| 11:31 | `0fcd784` | Ground shade only under trees, bushes and stones, back to the first ragged look |
| 11:28 | `4e1ccf0` | Ground shade: rectangle round whole buildings, 360° ring round ponds, thin arc in front of plants and stones |
| 11:21 | `cfaf3ab` | new pond collider |
| 11:20 | `5a7b00b` | Ponds use the old pond's water; ground shade follows each object's shape |
| 11:06 | `cee5685` | Ponds: theme sliders, livelier water on every pond, a soft grass edge |
| 10:57 | `04481bb` | Pond with island tree (animated water), and a pond design picker in the editor |
| 10:57 | `969f15d` | Ground shade around every object, baked into the terrain |
| 10:29 | `618040b` | Player shadow: half-square pixels, a smaller, rounder oval |
| 10:21 | `0d99b1d` | Player shadow: see-through dark grey on the ground's own squares |
| 09:59 | `759f7b6` | Player: a pixel drop shadow under the feet |

## 2026-10-12

| Time | Commit | Change |
|---|---|---|
| 16:23 | `ad3d473` | stone color change |
| 16:15 | `b11ba28` | Editor assets: the ten mossy stones of stylized-stone-plant.svg, one asset each |
| 16:14 | `66cbe51` | stones removed |
| 16:09 | `c343e4b` | Theme tab: the stones' colours, saturation and brightness |
| 16:08 | `a0cbc9d` | new stones placed |
| 16:06 | `dea3fbb` | Editor assets: five more stones (monolith, split boulder, leaning shard, stacked blocks, flat slab) |
| 16:04 | `ebb7c82` | Editor assets: four standing stones (left, top, right, bottom) |
| 16:01 | `b337ce9` | wayfinder placed |
| 15:54 | `0140b84` | new decoration |
| 15:34 | `4bf9a63` | new grass halm colors |
| 15:23 | `b59453e` | Intro title: the game's own monospace |
| 15:22 | `3452d83` | Intro montage: a smooth pull back, only the first notification, a calmer second half |
| 15:19 | `ac0792e` | readjusted asset positions |
| 15:10 | `1180a6a` | Intro part 1: eight new desk shots, a CSS desktop, an accelerating pull back |
| 09:47 | `c3341d0` | Intro door: the right half of the animated door-view.svg, playing its own animation |
| 09:40 | `49b41e6` | color change |
| 09:31 | `53967f6` | Painted ground: no white specks in meadow, fewer signs, own signs per ground type |
| 09:31 | `e455d05` | Editor Theme tab: a Grass halm group (tip, middle, base) for the grass tuft asset |

## 2026-10-11

| Time | Commit | Change |
|---|---|---|
| 22:33 | `4148561` | Start screen: an in-game shot of the island's east coast, the player on the grass |
| 22:23 | `b1c94a8` | Start screen: the shore on the right, the player higher, four pink flowers |
| 22:19 | `e3611d1` | Start screen: player higher and mid-step, four flowers by the title; a lighter player |
| 22:14 | `71cd611` | Start screen: title and buttons on one left edge, the player in the corner, a flower trail |
| 21:47 | `b5cd953` | Intro: the two added shots reuse the midday desk, its light going down |
| 21:37 | `ec84ef9` | Intro: bigger mail app, inbox and mail windows so the text reads |
| 21:05 | `d99d2a6` | Intro door: the beach view inside, with a calm tide |
| 20:39 | `b780f37` | Intro: two more rejection shots, a longer notification, no dots, smooth falling water |
| 20:32 | `72ebf60` | Player walk cycles: legs stay attached walking down; no dark specks |

## 2026-10-10

| Time | Commit | Change |
|---|---|---|
| 21:08 | `07741f5` | Editor asset: the wayfinder signpost (house, shop, pond) |
| 20:35 | `6e603bf` | new scene marking positions |
| 20:27 | `0c63614` | Intro part 1: hard cuts between stills; the clock and open mail appear at their new place |
| 20:14 | `45d7079` | Intro part 1: opening black, letterbox bars, highlights only in opened mails |
| 19:46 | `ab0e449` | Name entry: make the panel clickable again |
| 19:32 | `7617f26` | Intro: thank-you then six already-open rejections, one a shot; clock beside each still's battery; smoother fall camera; no highlights |
| 19:18 | `45a003b` | Make the intro cinematic intro part 1; keep the old laptop/MYLL prologue at /intro-old |
| 19:12 | `ec70f32` | Intro: place the last mail so its keywords sit straight above the door; the letters fall straight down onto it |
| 19:03 | `526d585` | Intro ending: a smooth, linear push in toward the door instead of a walking bob |
| 19:02 | `6aac101` | Intro fall: staggered waves, a camera that keeps the falling letters centred; a steady desktop-blue clock |
| 18:34 | `0d0b800` | Intro opening: aligned stills, a bigger clock, a held first shot, an accelerating pull-back |
| 18:28 | `522d04b` | Intro: a slower fade to the keywords and a longer fall |
| 18:24 | `794e136` | Intro: the water drifts only subtly toward the door |
| 18:18 | `b99f9b1` | Intro: a longer fall and a smoother convergence of the water |
| 18:13 | `41843d0` | Intro: all letters fall at once and their water converges to the door's centre |
| 18:07 | `3821d63` | Intro: step the door's boil on the cinematic's clock |
| 18:07 | `05bf1ba` | Intro: the door boils like the reference SVG filter |
| 18:03 | `36f02e2` | Intro: letters fall with the camera following, turn to water, and the door emerges |
| 17:31 | `a9b7688` | Intro: letters fall into a heap, then rise into the door's outline |
| 17:22 | `70f4422` | Intro: the door grows out of the letters that land on its foot |
| 17:19 | `b96f963` | Intro: letters fall straight without bouncing; those beside the door vanish |
| 17:16 | `46e41a2` | Intro: letters bounce together to the middle; the door's glyphs drop as themselves |
| 17:10 | `4b7e7fe` | Intro: letters drop straight down and bounce; the door rises from the centre |
| 16:52 | `2331605` | docs: the opening's camera pulls back |
| 16:52 | `106af76` | Intro: camera pulls back over the stills; letters drop under real gravity |
| 16:43 | `313d991` | Intro opening: deep-night still, slow zoom in, still camera for the keywords |
| 15:22 | `7884d78` | Intro cinematic: four phases of rejection, then the keywords build a glyph door |
| 13:17 | `867f65c` | updated project log |
| 11:24 | `649cc43` | Intro cinematic: water drops pour a glyph door onto the island |

## 2026-10-07

| Time | Commit | Change |
|---|---|---|
| 14:38 | `6788eb0` | Glyph Generator batch workflow and crafting from marked references |
| 15:05 | `217c66c` | added favicon |
| 15:03 | `7de9390` | added favicon |
| 13:21 | `5c3a96a` | Glyph Ref Maker: PNG to glyph sheet tool, no LLM |
| 12:33 | `ce82a5a` | decorated env |
| 12:19 | `ef23b0f` | Glyph ponds, cat look for Mitchy, Mitchy's look picker, solid assets on canvas |
| 11:19 | `74ec069` | Mitchy bubble as rounded box, glyph bush asset, character saturation sliders |

## 2026-10-08

| Time | Commit | Change |
|---|---|---|
| 22:16 | `f07a03a` | cleaned .env file |
| 22:03 | `f0567b1` | new intro implementation start |

## 2026-10-06

| Time | Commit | Change |
|---|---|---|
| 16:56 | `0dba10e` | project log update |
| 16:14 | `fded948` | Final survey: the Tally link |
| 16:11 | `e7b0ea6` | Upload Save follows the save's design order to its link |
| 15:26 | `a8bfc9f` | Ground paint in the editor; user test sessions (participant id + design order) |
| 13:12 | `c7681a0` | adjusted the env |
| 11:02 | `28cfbfb` | Palm backing back; white, purple and orange flowers; stones collide at the feet |
| 10:57 | `e5f4edf` | Softer coast edges; palms that stand out from the grass |
| 10:57 | `f77061e` | added stones |
| 10:49 | `5c09fb6` | No backing behind the palm; the world editor leaves Mitchy alone |
| 10:47 | `87cb7b7` | changed colors |
| 10:24 | `739009d` | Environment theme: named colours, a grade and presets, live in the editor |
| 10:23 | `4cc2072` | changed style.css |
| 10:23 | `6ffb978` | editing project log |
| 10:09 | `2c07338` | Six stones from the stone sheet in the world editor |
| 09:46 | `df39b4e` | Undo the scene palette except the water |
| 09:40 | `961cd38` | One muted scene palette for the world, after the art-direction reference |
| 09:03 | `3fc981a` | Saving screen after part one; start screen over the island's meadow |

## 2026-10-05

| Time | Commit | Change |
|---|---|---|
| 12:44 | `7927769` | Move the remaining old UI onto the design system; birthday shared by all links |
| 11:20 | `844760b` | Quest polish: design-system panels, boat cinematics, sailing fixes |

## 2026-10-04

| Time | Commit | Change |
|---|---|---|
| 20:25 | `4aa5392` | Crafted items get a solid background in the world |
| 20:20 | `c2de7bd` | Quest boat stays on the water: Sail or Put back in inventory |
| 20:05 | `87fd7d4` | Second test part starts in front of Mitchy at the shore |
| 19:45 | `acca812` | Fix pet crafts crashing on fractional face positions |
| 19:37 | `f31e380` | Quest boat: launched at a scene marker, sailed by the player, bigger |
| 19:21 | `15cf9db` | relocated date palm tree |
| 19:13 | `d459fd5` | Palms get a solid background; editor-placed flowers pickable again |
| 19:02 | `804b083` | /1: guided quests and a two-condition crafting user test |
| 18:18 | `714b46c` | relocated shop |

## 2026-10-03

| Time | Commit | Change |
|---|---|---|
| 20:35 | `96eab29` | Mitchy reads a daily saju from the player's birthday |
| 20:24 | `1eb9e68` | Talk to Mitchy chat window; separate save per link |
| 11:57 | `7f11ea0` | Crafting: say why a plan came back empty |
| 11:03 | `31f0ef0` | /1: always ask the mood with all eight moods |
| 10:54 | `25a6dce` | /1: show the finished craft before the rating |
| 10:47 | `a7b5a1a` | Crafting: AI error popup that names the cause |
| 10:04 | `3af75e8` | /1: Mitchy always asks before crafting |
| 09:25 | `a857f7b` | LLM proxy reads the asciia-bay-crafting secret |
| 09:05 | `29bf7af` | vite update |

## 2026-10-02

| Time | Commit | Change |
|---|---|---|
| 21:18 | `a052181` | Feedback store accepts the asciia_feedback binding |
| 21:11 | `e23a2f8` | research material added |
| 20:19 | `a84be6a` | Done button, 8 moods, feedback binding name |
| 16:31 | `b9e90ba` | Connect the crafting feedback database |
| 16:15 | `ee7994d` | Live links 0-3: pre-clarification on /1, alternatives on /3 |

## 2026-10-01

| Time | Commit | Change |
|---|---|---|
| 16:28 | `a9bd204` | usertesting comparison md |
| 16:28 | `8ac2e86` | Crafting panel 2: craft feedback, preferences, dashboard |
| 11:22 | `2821372` | Settings controls, full-height crafting and shop |
| 11:05 | `70ca346` | Shop sell screen |
| 10:22 | `d98e322` | collider fix |
| 10:15 | `d5ab4cb` | Collider fix |
| 10:05 | `7db070e` | Collider click to flip |
| 09:51 | `c23b188` | World editor |
| 09:42 | `a1e6ba1` | replaced assets |

## 2026-09-30

| Time | Commit | Change |
|---|---|---|
| 21:58 | `0d0bc73` | sorted project structure |
| 19:55 | `363c6bf` | env design + scene marker placement |
| 19:32 | `62f2b01` | New shop sprite + Mitchy with glasses |
| 11:35 | `928ef6c` | sorted file structure |
| 11:02 | `9b308e6` | Workshop chat, panel 1 links, new Mitchy sprite |

## 2026-09-29

| Time | Commit | Change |
|---|---|---|
| 13:14 | `83a3f81` | Design system: confirm prompts, menus, settings, HUD |
| 13:06 | `145f442` | Fix: interactables clickable after walking up to them |
| 12:59 | `5b93dd2` | Square terrain blocks |
| 12:57 | `f3ee3ed` | Intro Part C step 1: pay Mitchy for a crafting token |
| 12:18 | `a202746` | Dialogue design + sheet alignment |
| 10:32 | `29ce714` | UI design system + inventory |
| 09:42 | `636daa5` | Only one Mitchy |

## 2026-09-28

| Time | Commit | Change |
|---|---|---|
| 14:47 | `f21711f` | Links: /0 skips intro, /intro always plays it |
| 14:35 | `3b53d84` | Intro link, camera + canvas sprites, workshop redesign |
| 12:51 | `307b1b0` | Grass clears along sprite silhouettes; brighter tufts and garden bed |
| 08:58 | `22cd399` | Intro next arrow + auto-advance; player canvas; map glyphs |

## 2026-09-26

| Time | Commit | Change |
|---|---|---|
| 20:13 | `69afa59` | Free glyph tile canvas memory |
| 19:49 | `784ffe1` | Map overview with WASD, head markers, legend; glyph tile recovery |
| 19:27 | `f4ab61c` | Terrain: reference-style glyph texture |
| 19:19 | `f2182a8` | Terrain: glyph foliage, grass texture, stones in water |
| 18:46 | `6f5af6a` | Terrain: ASCII mosaic coast, canvas rendering |
| 16:18 | `a455666` | cloudflare deploy setup |
| 15:56 | `d7ab7f1` | Deploy as Cloudflare Worker |
| 15:37 | `1487c24` | Cloudflare deploy: API proxy, pnpm only |
| 15:24 | `760864c` | Cloudflare deploy: API proxy, pnpm only |

## 2026-09-25

| Time | Commit | Change |
|---|---|---|
| 15:00 | `f9fc30d` | prototype-introB-implemented |

## 2026-07-21

| Time | Commit | Change |
|---|---|---|
| 15:48 | `403500a` | updated log |
| 15:40 | `a3d5b3d` | feat dev logs |

## 2026-07-12

| Time | Commit | Change |
|---|---|---|
| 23:05 | `0d6020b` | feat player character movement, crafting and farming system, npc, shop (buy & sell), map, env generation, interaction logic with env |

## 2026-07-11

| Time | Commit | Change |
|---|---|---|
| 17:05 | `2834415` | first commit |
