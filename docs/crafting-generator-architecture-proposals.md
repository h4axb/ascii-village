# ASCIIA BAY: crafting generator, architecture proposals

This is an investigation and decision paper. **It changes no code.** It builds on `docs/crafting-generator-current-state.md` (the as-is analysis), the `/glyph-asset` skill (`.claude/skills/glyph-asset/`), the reference library (`src/data/refs/`, `docs/GlyphRefMaker.md`) and a style experiment run in this session.

**Evidence markers**

| Marker | Meaning |
|---|---|
| ✅ verified | read in the code or docs |
| 🧪 demonstrated | shown experimentally in this session (sheets in the scratchpad, see §0.3) |
| 📐 expectation | a theoretical, reasoned expectation, not tested |
| ❓ unverified | an assumption, especially prices and provider features, to be checked in the PoC |

---

## 0. Requirements as clarified

### 0.1 Decisions taken (one question at a time)

| # | Topic | Decision |
|---|---|---|
| 1 | Visual target | **S2 "richer"**:<br>• the `/glyph-asset` look (no black outline, colour areas first, material glyphs);<br>• plus *edges in a darker tone of the same material*, stronger light→shadow depth, and the full material ramp. |
| 2 | Size range | **By the size ladder** (Blume < Zaun < Spieler < Palme < Haus, `registers.md`). Animals are about player-sized; ships sit between the player and the palm. Glyph density per size follows `ANCHORS` / `RAMPS`. |
| 3 | Budget | **Test all tiers** (T0 ≤ ~$0.005 / ≤ 10 s text LLM only; T1 ≤ ~$0.02 / 15 s; T2 ≤ ~$0.05 / 20 s; T3 open). The choice is made by experiment. |
| 4 | Colour | **Scope-dependent, read from the prompt by the LLM:**<br>• a named part ("red sails") → only that part;<br>• an object colour ("a red pirate ship") → a colour scheme led by that colour;<br>• "the whole ship red" → the whole object.<br>The LLM must return *which words relate to which part*. |
| 5 | Size | **One step around the ladder**: natural size from the ladder; small / large shift one step down / up; density follows the ladder neighbour. |
| 6 | Surprise | **A fitting extra**: 1–2 small details that suit the object (flag, pattern, decoration). The core idea, shape, colour and size are kept. |
| 7 | Execution | **Test all**: E1 browser + existing API proxy (today); E2 extra logic in the Cloudflare Worker; E3 own server (GPU / Python). The browser stays home of the never-fail fallback. |
| 8 | Quality judgment | **The project owner judges** comparison sheets: in-game scene + zoom, like the style sheet in §0.3. |

### 0.2 Fixed constraints (not relaxed without approval)
- Open-ended natural-language prompts, up to 80 characters (`PROMPT_MAX`).
- Glyph output in the game's art direction (S2).
- Original assets: no retrieval or assembly of premade object images.
- Minimal manual asset production and library maintenance.
- Size / Colour / Surprise as defined above.

### 0.3 The style experiment (🧪)
The same three source pictures from the library (pirate ship, corgi, watering can) were rendered as:
- **S1** unified, via `/glyph-asset` (`trace.cjs` → `build.py`, `fill: detail`);
- **S2** richer (same, plus darker material edges, lit rims and the full ramp);
- **S3** library look (the game's own baker `src/glyph/bake.ts`, as crafting uses it today);
- **S4** flat (flower/coconut style).

They were shown in the real game scene next to the island, the water and the player.

Findings:
- All styles read well **when the source picture is good**. The quality of a glyph asset is decided by the picture it is rendered from, not by the glyph step.
- Without a dark outline, a complex organic subject (the corgi) loses its face and body separation at player size. S2 has to compensate with stronger material edges and contrast. This is a hard requirement for any generator, and a validation criterion.
- The `/glyph-asset` render path (`build.py`) and the game's baker (`bake.ts`) **can both render S2 from any raster**. The renderer is not the bottleneck.

---

## 1. Root-cause analysis of the current generator

Today's main path is the shape planner (`spriteGen.ts` → `spritePipeline.ts` → `glyphRender.ts`):
1. The cheap LLM (`gemini-2.5-flash-lite`) returns ≤ 8 major + ≤ 12 detail **primitives** with 0..1 bounds.
2. Code rasterises them into a noise-textured glyph grid of 10–44 × 4–18 cells.

Root causes, by layer:

| # | Root cause | Layer | Evidence |
|---|---|---|---|
| R1 | **Information bottleneck.** A plan of ~6–20 primitives carries a few hundred numbers. A library picture carries 126 × 102 hand-drawn pixels (thousands of decisions about contour, overlap, shading and accents). No renderer can recover shape knowledge that is not in the plan. | IR | ✅ `spriteConfig.ts` caps; ✅ `refs/boat-pirate-ship/art.png` 126 × 102; 🧪 the strawberry render is 7 × 10 cells (current-state doc F.1) |
| R2 | **Wrong division of labour.** The cheap LLM decides *geometry*: exact centres, sizes, rotations and paint order. Small text LLMs are weak at 2D spatial reasoning. It has to imagine a picture it cannot see and encode it as numbers. | LLM ↔ IR | ✅ `planPrompt` asks for cx/cy/w/h/rotation per region; 📐 known weakness of small LLMs |
| R3 | **The IR has no structure.** Regions are a flat list. There is no part hierarchy, symmetry, skeleton, joints, typical proportions or "which side faces the viewer". Relations only close bounding-box gaps (≤ 3 cells), so occlusion and attachment are not modelled. | IR | ✅ `applyRelationAdjustments`, `spriteValidate.ts:375-428` |
| R4 | **Primitives are too generic for silhouettes.** 12 mathematical shapes form a "geometric" vocabulary. Organic silhouettes (animals, leaves, sails, spouts) need curves, tapering, bending and overlaps, and a cheap LLM cannot author those from ellipses. | IR / generator | ✅ primitive list; 🧪 the S1–S4 sheets read only because the source is drawn pixel art |
| R5 | **The renderer textures, it does not draw.** Glyphs are chosen by band noise plus a bounding-box light gradient (`glyphRender.ts`). There are no material edges, no inner contours, no shape-normal shading and no glyph-shape matching. The library baker has the last one. | Renderer | ✅ `glyphRender.ts:395-429` vs `bake.ts` (dominant colour, shape-matched edges) |
| R6 | **Resolution and size don't follow the ladder.** Three bands with vehicle `medium`, everything else `small`. Vocabulary categories (`tool`, `creature`) fall back to `medium`. Most items render at 10 × 7 cells, too few for the details the prompt asks for. | Generator | ✅ `CATEGORY_SIZE_DEFAULT`; 🧪 the "a lantern" → `tool` → medium reproduction |
| R7 | **Validation is structural only.** It checks that regions are valid and the sprite fits the band. It never checks whether the result **looks like the request**: silhouette, part visibility, occlusion, contrast between parts. Retries are blind: same prompt, different temperature roll. | Validation | ✅ `validateRegionPlan`, `validateSpriteCandidate`; ✅ only 1 re-plan |
| R8 | **Colour is unscoped.** The LLM picks a hex per region; the player's colour word only sets the item's base `color`. Part-scoped colour (requirement 4) does not exist on this path. | LLM ↔ IR | ✅ `craftFixed` `resolveStyle` |
| R9 | **Never-fail hides quality failures.** Rescues and template fallbacks keep the game going, but they also hide bad results from any measurement. | Pipeline | ✅ `neverFail = true` |
| R10 | **Generalisation is left to the LLM.** Hybrid, fictional and abstract prompts ("a dragon teapot", "a cozy feeling") have no structural support. The model must improvise a decomposition, and errors compound with R2–R4. | LLM / IR | 📐 |

**Why the library assets are better.**
- Their pictures were drawn by an artist or an image model (`docs/GlyphRefMaker.md`: "From an image AI: ask for pixel art…").
- An image model has *learned* millions of object silhouettes, proportions, overlaps and shading conventions. That knowledge is exactly what R1–R4 lack.
- The baker then preserves it cell by cell. The library's advantage is **the prior in the source picture**, not the glyph step.

**What is algorithmically reproducible without such a prior** (📐):
- **Reproducible:** palette quantisation into the harmony families, light-from-top-left shading, material edge darkening (S2), material glyph ramps, glyph-shape matching on edges, size-ladder scaling, and checks for connectivity, contrast and occlusion. These are the S2 look and the renderer side.
- **Partly reproducible:** silhouettes of objects made of rigid parts (cans, boxes, tools, furniture, simple vehicles). This needs a generic part vocabulary with good parametric shapes.
- **Hard to reproduce:** organic and characterful silhouettes (animals, plants with personality, faces), unusual hybrids, and anything whose identity lives in subtle contour details. A text LLM plus procedural geometry can approximate these, but not reliably at library quality.

---

## 2. Feasibility assessment

**The question:** can a low-budget LLM, high library-like quality, open-ended prompts, glyph output, minimal manual production and reliable recognisability all coexist?

**Assessment (📐, to be confirmed by the PoC):**

| Combination | Realistic? |
|---|---|
| Cheap text LLM + procedural generator → **clearly better than today**, consistent S2 style, recognisable for **rigid, common objects** | **Yes**, likely |
| Cheap text LLM + procedural generator → **library quality for open-ended prompts incl. animals and hybrids, reliably** | **No**, not consistently. The shape prior is missing (R1, R4), and a cheap LLM cannot supply it as geometry (R2). Individual good results are possible; consistency is not. |
| Cheap LLM as interpreter + **image model** as shape prior + procedural S2 rendering | **Yes, closest to library quality**, because the library itself is image-model pixel art. It needs T1/T2 budget and an image-capable route through the proxy (❓). |
| Library quality **and** T0 budget **and** no image model **and** open-ended | **Only with a long-term investment**: an own small pixel-art model (E3, see D). This moves cost from per-craft to upfront. |

**Bottom line:** under the strict current constraints (T0, text LLM only, no manual library), the reachable target is "*clearly recognisable, consistent S2 style, simpler than the library*", not "*library quality*". Reaching library quality requires relaxing **one** constraint: budget/model type (image model, T1–T2) or execution/upfront effort (own model, E3).

---

## 3. Architectural proposals

All four share **one new renderer stage (R-S2)**, which this session demonstrated is sufficient for S2 from any raster (🧪):
1. Raster at ladder resolution.
2. Palette quantisation into the harmony families of `registers.md`.
3. Material segmentation by colour.
4. S2 pass (darker material edges, lit rims, depth gradient).
5. Glyph assignment: material ramp per area plus shape-matched edge glyphs (`src/glyph/bake.ts` atlas).
6. Game sprite.

This replaces `glyphRender.ts` (R5) in every proposal. Size uses the ladder (decision 2), so the raster resolution is known before generation.

All four also share **one semantic interpreter call (LLM-I)**. The cheap LLM does only language work. It returns a structured *Object Intent*:

```jsonc
{
  "subject": "pirate ship",              // the main object (the core identity)
  "kind": "vehicle", "ladderSize": "between Spieler and Palme",
  "sizeStep": 0,                          // -1 / 0 / +1 from the player's size choice or words
  "parts": [                              // semantic parts, coarse to fine, max ~8
    {"name": "hull", "role": "body", "material": "wood"},
    {"name": "sails", "role": "major", "material": "cloth", "count": 2},
    {"name": "mast", "role": "support", "material": "wood"},
    {"name": "flag", "role": "detail", "material": "cloth", "motif": "skull"}
  ],
  "colour": {                             // decision 4: scope per phrase
    "phrases": [{"text": "red sails", "scope": "part", "parts": ["sails"], "colour": "red"}],
    "schemeLead": null, "whole": null
  },
  "style": ["pirate"], "functionText": "…", "sensitive": false,
  "surpriseExtra": [{"what": "small parrot on the mast", "attachTo": "mast"}]   // decision 6, only if requested
}
```

Cost of LLM-I (❓ prices to verify): ~1.5k tokens in, ~300 out on `flash-lite` ≈ **$0.0003**, ~1–2 s. It replaces today's `readPrompt` + planner calls. The text call `craftDescribe` can be merged into it.

### A. Semantic part graph + procedural archetype generator ("LLM interprets, code draws")

- **Principle:** the LLM never gives geometry. It names parts from a **generic part vocabulary** (~40–80 archetypes such as `body-round`, `body-box`, `hull`, `limb-leg`, `ear-pointed`, `tail-curl`, `wheel`, `sail-square`, `handle-loop`, `spout`, `leaf-blade`, `canopy`), with relations (attached-to / on-top / either-side / inside), counts, symmetry and coarse proportions (`long / short / thin / round`). A procedural layout engine places the archetypes on the ladder canvas and draws them as smooth vector shapes (SDF/Bezier, with parameters for taper, bend and roundness). R-S2 renders the result.
- **IR:** a part graph (a tree with attachments), a semantic archetype per node, qualitative proportions, symmetry flags and per-part materials.
- **LLM vs code:** LLM-I plus an archetype choice per part (1 call). Code does all geometry, occlusion order, symmetry, silhouette and chibi proportions (head and canopy enlarged, as `/glyph-asset` asks).
- **Silhouette:** archetypes carry hand-tuned, *generic* shape knowledge (a "hull" is a hull for any boat). A constraint layout keeps parts attached and visible. Chibi rules are global.
- **Size / colour / surprise:**
  - ladder sets the canvas and `sizeStep` shifts it;
  - colour scope maps onto part nodes; a scheme is spread by role (body = lead colour, details = harmony partners);
  - surprise adds 1–2 extra nodes from a small "extras" vocabulary attached to a fitting part.
- **Unfamiliar / hybrid objects:** they are decomposed into known archetypes ("dragon teapot" = body-round + spout + wing ×2 + tail-curl). This works for compositional hybrids; it is weak where identity depends on a *specific* contour (a particular dog breed's face).
- **Validation:** fully deterministic. It checks:
  - connectivity and part visibility (each named part ≥ N px visible);
  - contrast between neighbouring parts (ΔE), which is the corgi lesson;
  - silhouette compactness and size-band fit.

  Automatic repair re-orders, enlarges or recolours parts. No LLM is needed.
- **Expected quality (📐):**

  | Subject | Quality |
  |---|---|
  | Rigid, common objects | good |
  | Vehicles | fair–good |
  | Animals / characters | fair (generic "cute critter", species cues limited) |
  | Abstract | weak |

  Very consistent style.
- **Cost:** T0. 1 call ≈ $0.0003–0.001, 1–3 s; rendering < 100 ms in the browser (E1).
- **Complexity:** medium–high (layout engine, archetype set, validator).
- **Manual work:** the archetype set (~40–80 *generic* parts, not objects), built once and extended slowly. This is library-like work, but per *part type*, not per object.
- **Scalability:** good for compositional variety; plateaus on organic identity.
- **Likely failures:** "generic blob animal"; wrong part chosen for unusual objects; abstract prompts.

### B. Vector program by LLM + render-and-critique loop ("LLM sketches, code checks")

- **Principle:** extend today's `/4` idea. The LLM writes a **constrained vector program**: SVG paths on a fixed grid, max N shapes, palette slots instead of hex, named parts. Code rasterises it at ladder resolution and renders it with R-S2. A critique loop runs deterministic metrics (as in A) plus, in T1, a **vision model** that answers "what is this? which requested parts are visible?". On failure the LLM repairs its program. Optionally best-of-n.
- **IR:** SVG/path program with part labels and palette slots.
- **LLM vs code:** the LLM does both shape and layout (as today, but with curves instead of 12 primitives, and with visual feedback). Code does render, metrics and colour scope.
- **Silhouette:** quality depends on the LLM's drawing skill. Cheap text LLMs draw crude SVGs (📐; the `/4` path exists but was never evaluated, so measure it in the PoC). Vision feedback closes part of the gap.
- **Size / colour / surprise:** as in A (palette slots make colour scope exact). Surprise is an extra labelled group in the program.
- **Unfamiliar / hybrid objects:** better than A for one-offs, since there is no vocabulary limit. Worse consistency.
- **Validation:** deterministic metrics plus a vision check (T1), with ≤ 2 repair rounds.
- **Expected quality (📐):** high variance.
  - With `flash-lite`: fair, often below A for animals.
  - With a mid-tier LLM and vision critique: fair–good.
- **Cost:**
  - T0 without vision: 1–2 calls, ~$0.002, 3–8 s.
  - T1 with vision critique and 1–2 repairs: ~$0.005–0.015, 8–20 s (❓).
- **Complexity:** medium; parts already exist (`svgDraw.ts`, `sanitizeSvg`, raster, bake).
- **Manual work:** low (prompts plus metrics).
- **Scalability:** open-ended, but quality stays tied to the LLM.
- **Likely failures:** malformed or off-centre paths, wrong proportions, "clip-art" look, repair loops that don't converge, latency.

### C. Image model as shape prior + procedural S2 pipeline ("model paints, code styles")

- **Principle:** the library's own recipe, made on demand.
  1. LLM-I writes a **controlled image prompt**: "pixel art, single object, side view, plain background, no shadow, soft palette…", the subject, the part colours resolved from the colour scope, and the surprise extra.
  2. A low-cost **image model** paints a 64–128 px picture.
  3. Code cleans it (background removal and crop, as `tools/glyph-ref/clean.ts` already does), snaps it to the ladder grid and palette-quantises it into the harmony families.
  4. Code enforces colour scope by recolouring segmented areas: palette clusters mapped to parts, with an optional vision-assisted part mask (as the GlyphRefMaker auto-marking does).
  5. R-S2 renders it.
- **IR:** the Object Intent → image prompt → raster.
- **LLM vs code:** LLM-I = semantics; the image model = shape knowledge; code = style unification (palette, edges, glyphs, size) and guarantees.
- **Silhouette:** inherited from the image model's learned prior. 🧪 Library pictures from this source bake well in S2. Risks: shadows or backgrounds, perspective, too much detail, inconsistent style across crafts. These are mitigated by the fixed prompt template, palette lock and grid snapping.
- **Size / colour / surprise:**
  - ladder sets the target grid;
  - colour scope goes into the prompt *and* is enforced by recolouring;
  - surprise is one extra clause in the image prompt ("with a small parrot on the mast"); a vision check verifies the core object is still the subject.
- **Unfamiliar / hybrid objects:** the strongest of all options (image models handle "dragon teapot"). Abstract prompts become an object the model associates with them; the LLM-I can pick a concrete carrier object.
- **Validation:**
  - deterministic: single object, coverage, connectivity, part contrast, size fit, palette distance;
  - T2: a cheap vision check ("is this a ⟨subject⟩? are ⟨parts⟩ visible?");
  - on failure, one regeneration (best-of-2).
- **Expected quality (📐):** closest to library quality across categories, including animals, but **less deterministic style** than A. Exact part-colour control is good for clear parts, weaker for intricate ones.
- **Cost (❓ prices from memory, to verify):**
  - cheap image models ≈ $0.003–0.04 per image, 3–15 s;
  - plus LLM-I $0.0003;
  - plus optional vision check ~$0.001.

  That lands in **T1–T2** (T2 with best-of-2 and vision).
- **Execution:**
  - E1 works only if the proxy can forward image generation. ❓ Some OpenAI-compatible routers expose image output through chat completions; this needs checking for the current provider. Otherwise a small Worker route is needed (E2).
  - Clean, quantise and bake run in the browser.
- **Complexity:** medium; most pieces exist (clean, bake, atlas, recolour by zones).
- **Manual work:** very low (prompt template, palette families).
- **Scalability:** best.
- **Likely failures:** wrong style (3D, photo); several objects; text or watermarks; prompt drift on long hybrids; moderation refusals; provider outages (→ fallback to A); higher latency.

### D. Own small pixel-art model (long-term, quality and cost at scale)

- **Principle:** fine-tune a small open text-to-image model (LoRA) on pixel art in the S2 target style. Training data comes from the existing library (82 refs), assets made with `/glyph-asset`, and a few hundred curated generations from C. It is served from an own GPU endpoint (E3). The pipeline is otherwise identical to C.
- **Trade-off:** the most consistent style at the lowest per-craft cost at volume (❓ ~$0.001–0.005 on own or serverless GPU). But it needs upfront ML work, hosting, maintenance and moderation of its own, and its quality depends on the training set.
- **When it makes sense:** after C has proven the pipeline and the target style, if craft volume is high or provider dependency is a risk.

### Rejected or merged ideas
- **"More primitives / longer prompt / pricier LLM for the current planner":** this attacks the symptoms of R2 and R4, not the cause. Expect marginal gains (📐), as the user suspected.
- **The LLM drawing pixel or glyph grids directly:** cheap LLMs are poor at consistent 2D grids. The output is worse than B (📐).
- **Per-object templates or recipes:** this is the manual-library trap the brief excludes. A keeps it to *generic part types*.

---

## 4. Comparison matrix

Quality and reliability ratings are 📐 expectations, to be replaced by PoC measurements.

| Criterion | Today (planner) | A Part graph + archetypes | B Vector program + critique | C Image model + S2 pipeline | D Own model |
|---|---|---|---|---|---|
| Recognisability, rigid objects | low–fair | **good** | fair–good | **good** | good |
| Recognisability, animals / characters | low | fair | low–fair | **good** | good |
| Hybrid / unfamiliar | low | fair | fair | **good** | fair–good |
| Abstract | low | weak | fair | fair | fair |
| Silhouette quality | low | good (generic) | variable | **high** | high |
| Spatial coherence | low | **high** (solver) | variable | high | high |
| Style consistency (S2) | fair | **very high** | high (R-S2) | high (R-S2; source varies) | **very high** |
| Colour-scope accuracy | low | **high** | high | good (recolour) | good |
| Surprise (fitting extra) | weak | good (extras vocab) | good | **good** | good |
| Creative variation | fair | fair | high | **high** | high |
| Reliability (never broken) | high (via fallback) | **very high** | medium | medium–high (needs fallback) | high |
| Cost per craft | ~$0.001–0.003 ❓ | **~$0.0003–0.001** | $0.002–0.015 | $0.005–0.05 | ~$0.001–0.005 + hosting |
| Latency | 3–8 s | **1–3 s** | 3–20 s | 5–20 s | 3–10 s |
| Budget tier | T0 | **T0** | T0–T1 | T1–T2 | T0 per craft, high upfront |
| Execution | E1 | **E1** | E1 (+E2 for vision) | E1/E2 | E3 |
| Implementation complexity | – | medium–high | medium | medium | high |
| Manual work / maintenance | low | medium (part set, once) | low | **very low** | high upfront, then low |
| Provider dependency | LLM | LLM | LLM (+vision) | image provider | own infra |

---

## 5. Recommendation under the current constraints (T0, cheap text LLM, E1)

**A**: semantic part graph + procedural archetype generator, with the shared R-S2 renderer and LLM-I.

Reasons:
- It is the only option that fixes R1–R4 and R7 **without** a stronger model: the LLM does language only, geometry becomes deterministic code, and validation can check what matters.
- It gives the most consistent S2 style and the cheapest, fastest crafts.
- The manual part is bounded: generic part types, not objects.

**Honest limit:** it will not reach library quality on animals, characters and unusual hybrids. Expect "clearly recognisable, cute, simpler than the library" there. A also stays the never-fail fallback for any later option.

## 6. Recommendation if visual quality comes first

**C**: image model as shape prior + LLM-I + the procedural S2 pipeline, with **A as fallback** (outage, refusal, failed validation). If volume grows, consider D.

Reasons:
- It reproduces the library's actual source of quality (an image-model pixel-art prior) per prompt, open-ended.
- Code still guarantees the game's look: palette families, S2 edges, ladder size, glyph vocabulary.
- Requirements relaxed:
  - **budget** (T1–T2 instead of T0);
  - **"LLM only"** (adds an image model);
  - probably **E2** (a Worker route for image generation, if the proxy cannot forward it, ❓).
- It still fully supports open-ended creation and needs almost no manual assets.

---

## 7. Proof of concept and evaluation plan

The goal is to decide between A, B and C (and whether D is worth planning) on evidence before any production change. Everything runs as offline scripts and sheets in the scratchpad. The game code stays unchanged until approval.

### 7.1 Benchmark: 30 prompts, 5 classes × 6

| Class | Examples |
|---|---|
| Simple | a watering can, a wooden chair, a lantern, an apple, a bucket, a straw hat |
| Complex | a pirate ship with two sails, a hot-air balloon, a wheelbarrow with flowers, a treehouse, an acoustic guitar, a bicycle |
| Hybrid | a dragon teapot, a turtle boat, a cat on a skateboard, a mushroom house, a rocket-shaped watering can, a dog with a witch hat |
| Unfamiliar / fictional | a griffin, a moon jellyfish lamp, an axolotl, a steampunk owl, a capybara, a bonsai with lanterns |
| Abstract | a cozy feeling, something lucky, the sound of rain, a sleepy afternoon, a tiny storm, friendship |

Each prompt is also tested with the customisation matrix:
- Size −1 / 0 / +1;
- Colour as part ("red sails"), scheme ("a red ship") and whole ("the whole ship red");
- Surprise on / off.

That gives about 30 × 3 targeted variants instead of the full cross product.

### 7.2 Harness
- `poc/` scripts in the scratchpad call the real modules (as done in this session with the esbuild bundle) and produce, per prompt:
  - the Object Intent;
  - the raster;
  - the S2 sprite;
  - cost, latency, call count and errors.
- **Sheets:** per prompt one row with A / B / C side by side, at zoom and in the real game scene (as `szene.png`), plus size, colour and surprise variants. Judged by the project owner (decision 8).
- **Scoring card (1–5 each):**
  1. recognisability without the prompt;
  2. silhouette;
  3. semantic accuracy;
  4. spatial coherence;
  5. S2 style fit;
  6. size, colour and surprise fidelity;
  7. creative variation.

  Logged automatically: reliability (failures, fallbacks), cost, latency.

### 7.3 Phases
1. **R-S2 renderer** (shared):
   - TS port of trace → S2 build (or `bake.ts` with S2 options);
   - proven on 10 library refs;
   - done when the sheets match `/glyph-asset` S2.
2. **LLM-I:**
   - prompt and schema;
   - accuracy of colour scope and part extraction on the 30 prompts (text check, no images).
3. **A-min:** 25 archetypes, the layout engine, the deterministic validator. Run the benchmark.
4. **B:** the vector program with `flash-lite` (T0) and one mid model plus vision critique (T1).
5. **C:** two cheap image models via the provider (E1 if possible, else a Worker route E2), with and without best-of-2 + vision check (T1 / T2).
6. **Review:** sheets plus a cost/latency table → decision. If C wins, also decide on A as fallback and on D as a later step.

### 7.4 What the project owner provides
- API access for the image and vision models to test. Keys are set up by the owner in the environment; they are never handled in chat.
- The judgment session on the sheets.

### 7.5 Exit criteria (proposal, to be confirmed by the owner)
A candidate is "good enough" if the owner rates:
- ≥ 4/5 recognisability on simple + complex;
- ≥ 3/5 on hybrid + unfamiliar;
- ≥ 4/5 S2 style fit;
- ≥ 95 % generation reliability;

all within its budget tier.

---

## 8. Open points before implementation
- ❓ Exact provider prices and whether the current proxy and provider can return images through OpenAI-compatible chat completions (checked in PoC phase 5).
- The decision for interactive or collectible crafted items (category C in `/glyph-asset`, flat style). Today they would follow S2 like every crafted item; to be confirmed if crafted fruit or collectibles come up.
- Whether the never-fail rule stays as is, or a visible "try again" is acceptable when validation fails. This affects how much fallback A is needed.
