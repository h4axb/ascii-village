# memory.md: every change, briefly

All commits of the project, newest first, grouped by day (times in UTC).
Merged pull requests are marked **PR**. Generated from git by
`node scripts/update-memory.mjs` and refreshed after every push, so it
always matches the history: to go back to any state, use its hash
(`git show <hash>`, `git checkout <hash> -- <file>`).

455 commits, 69 merged pull requests, 27 days.

## 2026-12-21

| Time | Commit | Change |
|---|---|---|
| 23:08 | `3f8ace2` | Cloud shadows: soft clouds drifting slowly over the island |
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
