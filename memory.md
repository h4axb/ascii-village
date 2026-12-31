# memory.md: every change, briefly

All commits of the project, newest first, grouped by day (times in UTC).
Merged pull requests are marked **PR**. Generated from git by
`node scripts/update-memory.mjs` and refreshed after every push, so it
always matches the history: to go back to any state, use its hash
(`git show <hash>`, `git checkout <hash> -- <file>`).

119 commits, 28 merged pull requests, 10 days.

## 2026-12-31

| Time | Commit | Change |
|---|---|---|
| 14:50 | `7ec3eb8` | Hand slot: a click turns its label into Equip or Unequip, no box |
| 14:38 | `7e0e50b` | Birthday: the workshop's text field beside Read it, resting |
| 14:27 | `86d7865` | Rating: Done in Craft it's place, at least one tag; birthday field without words around it |
| 14:20 | `b8cffe2` | Birthday typed as DD.MM.YYYY with a shake, larger part 2 page, Done rests while a tag is typed |
| 14:09 | `49ba23e` | New look for rating, birthday, quest complete, part 2 page and map pins |
| 00:57 | `603c55d` | Storage and Settings keep still: one size for the storage, one width and top edge for every Settings page |
| 00:51 | `708bef0` | Quest panel one width with a smooth switch, F badge centred over every asset, preferences stay in their panel |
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

## 2026-12-21

| Time | Commit | Change |
|---|---|---|
| 23:08 | `3f8ace2` | Cloud shadows: soft clouds drifting slowly over the island |
| 13:54 | `dd89020` | Gliding along a collider: no more back-and-forth, slower, straight to the edge |
| 13:39 | `28b1d33` | house collision change |
| 13:32 | `be285e8` | **PR #72** merged (h4axb/claude/collision-mask-editor-1797858315) |
