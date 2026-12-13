# ASCIIA BAY: crafting generator, current state

A reverse-engineered description of how ASCIIA BAY turns a player's typed wish ("a pirate ship") into a coloured glyph item in the game. You can read it without earlier conversations. It describes the code **as it is**; it proposes no redesign.

| | |
|---|---|
| Repository | `h4axb/ascii-village` |
| Analysed branch / commit | `claude/loving-maxwell-qzacpq` @ `f82bb2d10e3744c7753e70c755fca76a4e127e1f` |
| Same tree as | `origin/main` @ `a5d04dd77a44f0614248fec6520293d1426d645c` (`git diff HEAD origin/main` is empty) |
| History available | shallow clone; the oldest visible commit is from 2026-11-10 |
| Date of analysis | 2026-12-11 |
| Primary source of truth | the source code. Line numbers below refer to the commit above. |

**Markers used in this document**

| Marker | Meaning |
|---|---|
| ✅ | Verified by reading the code at the cited line |
| 🔁 | Reproduced: run locally against the real modules (see §F and §G.7) |
| ⚠️ | Inferred from the implementation or not verified at runtime: a potential behaviour, not an observed one |
| 🕰 | Historical: from docs or git history only; the current code may differ |

Statements without a marker are ✅. No API keys, secrets or values of environment secrets appear in this document; only **variable names** are given.

---

## Contents

1. [Repository map](#1-repository-map)
- [A · System overview](#a--system-overview)
- [B · Crafting workflow](#b--crafting-workflow)
- [C · Generation instructions and constraints](#c--generation-instructions-and-constraints)
- [D · User interaction](#d--user-interaction)
- [E · Error handling and limitations](#e--error-handling-and-limitations)
- [F · Complete crafting examples](#f--complete-crafting-examples)
- [G · Technical reference](#g--technical-reference)

---

## 1. Repository map

### 1.1 Active crafting code (client, `src/`)

| File | Role | Status |
|---|---|---|
| `src/CraftModal.tsx` (1387 lines) | "Mitchy's Workshop" panel. It holds the phases, the chat, the prompt input, adjust/rework, and the A/B design hooks. | active |
| `src/CraftClarify.tsx` | Design A UI: the plan panel ("Here is my plan") and the rating panel | active |
| `src/CraftFeedback.tsx` | Design B UI: the vote, reasons, "Tune future crafts" questions and preview renders | active |
| `src/AiDownPopup.tsx` | "AI unavailable" popup | present, but **unreachable from crafting** (see E.6) |
| `src/llm.ts` (1610 lines) | The orchestrator. It contains `craftItem`, `craftFixed`, `craftWithRefs`, `craftDrawn`, `fallbackCraft`, `craftDescribe`, `clarifyPrompt`/`localClarify`, `preflightCraft`, `buildCraftedItem`, the shop/token constants and Mitchy's lines. | active |
| `src/llmClient.ts` (343 lines) | OpenAI-compatible chat client: `chat`, `chatOnce`, `chatJSON`, the error classes, model ids and timeouts | active |
| `src/craft/index.ts` | Barrel that re-exports vocab, spec, spriteConfig, materials, glyphRender, spriteGen, spriteValidate, spritePipeline, prefs and moods | active |
| `src/craft/policy.ts` | Local content policy (blocked words/phrases) | active |
| `src/craft/readPrompt.ts` | LLM call #1: typo fix and reading of size, colours, details and style, with a local fallback | active |
| `src/craft/spec.ts` | `parseSpec`: keyword parse of the prompt into a `CraftSpec` (category, colour, finish…) | active, partly. Only `category`, `color` and `finish` still matter. |
| `src/craft/vocab.ts` | Word lists: categories, colour palette, sizes, synonyms, stop words | active |
| `src/craft/lexicon.ts` | Themed word lists (pets / ships / watering), `promptParts`, closest-word lookup | active |
| `src/craft/colours.ts` | Multilingual colour-phrase reader, `fitToGame` palette easing, `gameColourHint`, typo fixer | active |
| `src/craft/spriteConfig.ts` | Types and constants of the shape-planner path (`CraftPlan`, primitives, size bands, character sets) | active (`SIZE_GUIDELINE` is unused) |
| `src/craft/spriteGen.ts` | LLM prompt builders and parsers: `planPrompt`, `planCraft`, `classifyKind`, `analyzeCraft`, `planRetryGuidance`, `clarifyGuidance`, `SIZE_QUESTION` | active. Exceptions: `clarifyCraft`, `MOOD_QUESTION` and `suggestAlternatives` are **dead**. |
| `src/craft/spritePipeline.ts` | `planAndRender` (validate, layout, render, retry, rescue), `renderPlan`, `templatePlan` | active |
| `src/craft/spriteValidate.ts` | Plan validation, budget trimming, canvas sizing, relation nudging, sprite validation, colour sanitising | active |
| `src/craft/glyphRender.ts` | Deterministic rasteriser: primitives to glyph grid, colour grid and palette | active |
| `src/craft/materials.ts` | Material presets (RGB), feature glyphs, `MATERIALS_HINT` | active |
| `src/craft/moods.ts` | 8 mood presets (palette shift, glyph sets, finish, shape text) | code path active, but **no live UI sets a mood** (see C.9) |
| `src/craft/prefs.ts` | Design B crafting preferences (detail, colour, surprise, unknown words) with scopes | active |
| `src/craft/functions.ts` | Item function schema (`ItemFunction`), clamps, `MODIFIER_PROMPT` | active |
| `src/craft/refCraft.ts` (954 lines) | Reference-library crafting: matcher, ship/can shaping, `refPrompt`, `colourPrompt`, `buildFromMatch`, bake | active |
| `src/craft/surpriseLib.ts` | Local "surprise" decorations for library items (no LLM) | active |
| `src/craft/fallbackCraft.ts` | Unified reading of the prompt for the never-fail fallback, plus `missingAssetNote` | active |
| `src/craft/svgDraw.ts` | `SVG_PROMPT`, `sanitizeSvg`, `rasterSvg` | **gated**: only on link `/4` |
| `src/craft/glyphRenderDebug.ts` | Silhouette mask renderer | **not in the app**. Only `scripts/craft-mask-eval-entry.ts` imports it. |
| `src/craftHistory.ts` | Craft history (localStorage, newest first, capped at 60) | active |
| `src/placement.ts`, `src/save.ts` | Placed items and the save game (bag, equipped, placed) | active |
| `src/link.ts` | Reads the URL link (`/0`–`/4`, `/test`) that selects the crafting variant | active |
| `src/data/refs/*/ref.json` and `art.png` | The reference library (bodies, parts, decorations, areas) | active |

### 1.2 Server side

| File | Role |
|---|---|
| `worker/index.ts` | Cloudflare Worker. `POST /api/chat/completions` runs `gateLlm` (budgets), then the proxy. It also does site-lock and access checks. |
| `functions/api/chat/completions.ts` | LLM proxy to the provider (default Requesty). It handles origin and size checks, the model allow-list and the `max_tokens` cap. |
| `functions/api/session.ts` | `gateLlm`: per-link AI budgets (crafts, recrafts, calls per craft, talk calls, daily open limit), stored in D1 |
| `functions/api/events.ts` | Study event log (`logEvent('craft', …)`) |

### 1.3 Dead or unused code (✅ no caller found)

| Symbol | Where | Note |
|---|---|---|
| `clarifyCraft` | `src/craft/spriteGen.ts:613` | An LLM-generated clarification question. It is no longer called: the questions are built locally. |
| `MOOD_QUESTION` | `src/craft/spriteGen.ts:698` | The mood question; no caller, so `clarify.mood` is never set by the live UI. |
| `suggestAlternatives` | `src/craft/spriteGen.ts:429` | Three alternative prompts on failure; no caller. `CraftResult.suggestions` is never produced. |
| `chatStream` | `src/llmClient.ts:312` | Streaming client; no caller |
| `aiDown` on `CraftResult` | `src/llm.ts:409` | Never set. `CraftModal.tsx:394` still checks it. |
| `noAlts` option | `src/llm.ts:508` | Read nowhere |
| `SIZE_GUIDELINE` | `src/craft/spriteConfig.ts:85` | No importer |
| `SIZE_SCALE` scale | `src/craft/vocab.ts:199` | Computed by `resolveStyle` but deliberately not applied (`src/llm.ts:710-715`) |
| `fit` / `tokenHint` | requested in `planPrompt` | `fit` gates nothing any more (`src/llm.ts:596-600`). `tokenHint` only serves as a category fallback. |

### 1.4 Tests and verification tools

There is **no test runner** and no `*.test.*` file. `pnpm build` runs `tsc --noEmit`. Crafting-related scripts:

| Script | What it does | Run |
|---|---|---|
| `scripts/craft-mask-eval.mjs` + `scripts/craft-mask-eval-entry.ts` | Runs the real `planCraft` and renderer on sample prompts and prints the mask and textured sprite. Needs a key in `.env`. | `node --env-file=.env scripts/craft-mask-eval.mjs ["prompt" category]` |
| `scripts/craft-plan-prototype.mjs` | Throwaway prototype of planner output | same |
| `scripts/test-main-noun.mjs` | Checks the main-noun reading of prompts (e.g. "a pirate ship") | `npx vite-node scripts/test-main-noun.mjs` |

---

## A · System overview

### A.1 Purpose

The crafting generator lets a player spend a **Craft Token** (20 coins) and describe any item in free text, up to 80 characters. The NPC **Mitchy** then "crafts" it. The result is a new inventory item with:
- a glyph sprite (rows of characters plus a per-cell colour grid and palette);
- a name, a description and tags;
- a category that decides equip behaviour (hold / pet / vehicle, float on water);
- optionally a bounded gameplay function that affects crop beds when the item is placed.

The game is also a **user-study instrument**. Two crafting designs are compared (design A: questions before crafting; design B: rate and tune after crafting), and crafting events are logged to D1.

### A.2 Architecture and principles

```mermaid
flowchart LR
  subgraph Browser["Browser (React, Vite build)"]
    UI["CraftModal.tsx<br/>CraftClarify / CraftFeedback"]
    ORCH["llm.ts<br/>craftItem → craftFixed"]
    LIB["refCraft.ts<br/>reference library + bake"]
    PLAN["spriteGen.ts<br/>prompt builders + parsers"]
    PIPE["spritePipeline.ts<br/>spriteValidate.ts<br/>glyphRender.ts"]
    CLIENT["llmClient.ts<br/>chat / chatJSON"]
    STORE[("localStorage<br/>save, history, prefs")]
  end
  subgraph CF["Cloudflare Worker"]
    GATE["gateLlm<br/>(session.ts)"]
    PROXY["chat/completions.ts<br/>proxy"]
    D1[("D1<br/>budgets, events")]
  end
  LLM["LLM provider<br/>(Requesty → google/gemini-2.5-flash-lite)"]
  UI --> ORCH
  ORCH --> LIB
  ORCH --> PLAN
  PLAN --> PIPE
  ORCH --> CLIENT
  PLAN --> CLIENT
  LIB --> CLIENT
  CLIENT -- "POST /api/chat/completions" --> GATE --> PROXY --> LLM
  GATE --- D1
  UI --> STORE
```

Principles visible in the code:
- **The LLM never draws characters** on the main paths. It returns either a structured **shape plan** (JSON regions of 12 mathematical primitives) or a **choice from a reference library**. Code rasterises either into glyphs. The only exception is link `/4`, where the LLM writes an SVG that code then bakes into glyphs.
- **Crafting never fails** (`src/llm.ts:548-555`, `neverFail = true` at `src/llm.ts:616`). Every technical failure ends in `fallbackCraft`, which always produces an item. The only refusals are content-policy refusals.
- **Policy is checked locally first** (`checkPolicy`) on every path. The model-side `sensitive` flag is a second, fail-open layer (`src/llm.ts:564-568`).
- **The frontend calls the LLM directly** through a thin same-origin proxy (`/api/chat/completions`). All prompt assembly happens **in the browser**, and the server only enforces budgets, models and token caps.

### A.3 Frontend, backend, LLM and rendering

| Layer | Responsibility |
|---|---|
| Frontend (`CraftModal`, `llm.ts`, `src/craft/*`) | UI state, prompt assembly, all parsing and validation, rendering, the inventory, persistence in localStorage |
| Worker (`worker/index.ts`) | Access lock (dashboard cookie or participant key), routing, preview-environment key stripping |
| Budget gate (`functions/api/session.ts` `gateLlm`) | Per personal link: 6 crafts, 3 recrafts per item, 30 calls per craft, 40 talk calls; open links: 300 calls per day (shared) |
| Proxy (`functions/api/chat/completions.ts`) | Adds the provider key, checks origin, body size and the model allow-list, caps `max_tokens`, and forwards the response unchanged |
| LLM | Default `google/gemini-2.5-flash-lite` via `https://router.requesty.ai/v1`. Non-streaming, JSON mode. |
| Renderer (`glyphRender.ts`, `refCraft.ts` bake) | Deterministic. Shape plan to glyphs via a seeded noise texture; reference picture to glyphs via the glyph-atlas bake. |

### A.4 Deterministic vs non-deterministic

| Deterministic (same input → same output) | Non-deterministic |
|---|---|
| `checkPolicy`, `parseSpec`, vocab/colour lookups, `matchRefs` (library matcher), `shapeShip`/`shapeWateringCan` | Every LLM call (temperatures in C.11) |
| `validateRegionPlan`, `resolveCanvasSize`, `resolveRegions`, `applyRelationAdjustments` | `themeSurprisePrompt` uses `Math.random` (`src/llm.ts:78`) |
| `renderRegions`: seeded by the **prompt string** (FNV-1a `hashStr`, `glyphRender.ts:44-51`), with value noise at `glyphRender.ts:53-86` | Item ids `craft-${Date.now()}` (`src/llm.ts`), placement ids `placed-${Date.now()}-${rand}` |
| `templatePlan` (`spritePipeline.ts:73-140`), `buildCraftedItem` template pick (`seededRand` over the char codes) | `readPrompt` 2.5 s race: the LLM answer or the local fallback, depending on timing |
| The library bake (`bakeImage`) and the surprise decoration (seeded by the lowercased prompt) | |

Sprites are **never cached or reused**: "Generated sprites are NOT persisted/reused — every craft generates fresh" (`spritePipeline.ts:17-18`). The only cache is `readPrompt`'s per-prompt reading (`readPrompt.ts:30-40`).

### A.5 The three generation routes

`craftFixed` (`src/llm.ts:563`) tries these in order:

1. **Reference library** (`craftWithRefs`, `src/llm.ts:851`), when `REF_CRAFT_ON` or `isAlwaysRef(matchRefs(prompt))`:
   - `REF_CRAFT_ON` is true on links `/0` and `/3`, or with `localStorage['craft-refs']==='on'` (`refCraft.ts:39-46`).
   - `isAlwaysRef` is true when the match is a watering can, a pet, a **boat**, or a body asked for by its name (`refCraft.ts:824`).
   - This route uses 0 LLM calls when the matcher places every word, otherwise 1 call.
2. **SVG drawing** (`craftDrawn`): link `/4` only (`src/llm.ts:588`).
3. **Shape planner** (`planCraft` → `planAndRender`). The LLM returns a region plan, and code renders it.
4. **`fallbackCraft`** (`src/llm.ts:746-799`): library body without the model, else the template shape. This is the never-fail end of every path.

On the study links `/1` and `/2` the **shape planner** is the main route, except for boats, watering cans, pets and named bodies, which always come from the library.

---

## B · Crafting workflow

```mermaid
sequenceDiagram
  autonumber
  actor P as Player
  participant M as CraftModal
  participant L as llm.ts
  participant R as readPrompt
  participant RC as refCraft
  participant G as spriteGen (planCraft)
  participant PP as spritePipeline
  participant C as llmClient
  participant W as Worker (gateLlm + proxy)
  participant X as LLM provider
  P->>M: types prompt (≤80 chars), Enter / "Craft it!"
  opt Design A (pre): clarify first
    M->>L: clarifyPrompt(prompt)
    L->>R: readPrompt (LLM, 2.5 s race)
    L-->>M: local questions (size / colour / surprise / unknown words)
    P->>M: answers → plan panel → "Craft it"
  end
  M->>L: craftItem(prompt, hooks, {clarify | prefs})
  L->>L: checkPolicy (refuse → reply)
  L->>R: readPrompt(prompt)
  R->>C: chatJSON (temperature 0, 250 tokens)
  C->>W: POST /api/chat/completions
  W->>X: forward
  X-->>W: JSON
  W-->>C: JSON
  R-->>L: PromptRead (or local fallback)
  L->>L: craftFixed: checkPolicy again
  alt boat / can / pet / named body, or link /0 /3
    L->>RC: matchRefs → shape → (optional ref LLM call) → buildFromMatch (bake)
    RC-->>L: sprite or null (→ planner)
  else link /4
    L->>C: SVG_PROMPT call → sanitizeSvg → raster → bake
  end
  L->>G: planCraft(prompt, spec.category)
  G->>C: chatJSON (planPrompt, temperature 0.7, 1500 tokens)
  C-->>G: plan JSON
  G-->>L: CraftPlan (coerced)
  alt plan.sensitive
    L-->>M: {ok:false, reply:"let's keep it cozy…"}
  end
  L->>PP: planAndRender
  PP->>PP: validate → canvas → regions → relations → render → crop → validate sprite → colours
  opt level-0 failure
    PP->>G: planCraft(retryPrompt) (one re-plan)
    PP->>PP: still failing → rescue: lenient render of AI plans → templatePlan
  end
  PP-->>L: sprite, log, rescue?
  L->>C: craftDescribe (temperature 0.8, 400 tokens)
  alt no sprite / template rescue / exception
    L->>L: fallbackCraft (library w/o model → template) + missingAssetNote
  end
  L->>L: buildCraftedItem + sprite/palette/scale/tags/fn
  L-->>M: {ok:true, item, note?, fixes?, unknown?, kind?, applied?}
  M-->>P: result card + Mitchy line + options
  P->>M: "Equip it." / "Into my inventory." / Adjust (12 coins)
  M->>M: onConsume → App.consumeCraft → bag/equip, save to localStorage, history
```

### B.1 Player input and material selection

- The prompt is free text, at most **80 characters** (`PROMPT_MAX = 80`, `src/CraftModal.tsx:71`; `maxLength` at `:1318`, counter `n/80` at `:1329-1330`).
- **There is no material picker.** Materials only exist internally, as render presets chosen by the LLM per region (`src/craft/materials.ts`). The player's material words ("wooden", "golden") are text inside the prompt.
- Ways into the workshop are listed in D.1.

### B.2 Input preprocessing

These steps run in order inside `craftItem` (`src/llm.ts:512-561`):

1. `checkPolicy(prompt)`, a local block list (C.6). A refusal returns `{ok:false, reply}` at once (`:513-514`).
2. **Design A rewrites** (`:518-523`):
   - `clarify.rewrite` replaces the whole prompt (an unreadable prompt read as its closest known object);
   - `clarify.themeSurprise` turns the prompt into a surprise of its theme;
   - `clarify.replace` swaps unknown words for the words the player picked;
   - `clarify.dropDetails` removes details the player chose to drop (`withoutDetails`).
3. **`readPrompt`** (`src/craft/readPrompt.ts`), LLM call #1:
   - It fixes typos and reads size, colours, details and style.
   - It races a **2500 ms** timeout (`READ_MS`, `:29`) and is cached per prompt (`:30-40`).
   - On failure or timeout it uses the local reader (`via:'local'`). In that case the typo fix comes from `colours.ts`'s fixer.
   - The fixed prompt is crafted from then on, while the item's `prompt:` tag keeps what the player typed (`:559`).
4. **Design B unknown words** (`opts.prefs`, `:533-547`):
   - Words not in the word lists, or details the library body cannot draw, are collected.
   - With the "Unknown words: leave out" preference they are removed (`withoutDetails`).
   - Mitchy names them with the result (`unknown: {crafted, skipped}`).
   - A "class base" (e.g. "a bird" built from the parrot) is also recorded.
5. `craftFixed` runs `checkPolicy` **again** on the fixed prompt (`:567-568`) and applies `dropDetails` again (`:570`).

### B.3 Prompt construction

All prompts are built in the browser. The main planner request is:
- **system:** `planPrompt()`, joined with `\n\n` and, when present, the preference or clarification text (`spriteGen.ts:334`);
- **user:** `` Token category: ${category}. Request: "${prompt}". `` (`spriteGen.ts:335`).

`category` here is `parseSpec(prompt).category`, a **vocabulary category** (e.g. `food`, `vehicle`, `creature`, `tool`), not one of the six game categories the system prompt lists (see C.12, contradiction 2). The full texts are in C.2–C.8.

### B.4 LLM request and response

- Client: `chatJSON` (`llmClient.ts:333`) → `chat` (`:211`) → `chatOnce` (`:142`), which does `fetch(\`${BASE_URL}/chat/completions\`)`.
- The body is `{model, messages, temperature?, max_tokens (default 256), response_format:{type:'json_object'}}`. `thinking` is sent only for `anthropic/` models (`:157-168`).
- The call is **non-streaming**, with a **15 s** timeout per call (`:144`, `:172`).
- Retry: if `fallbackModel` is set and differs from the primary model, one retry with it (`:213-220`). The default `fastFallback` is undefined unless `VITE_LLM_MODEL_FAST_FALLBACK` is set, so by default there is **no retry**.
- `chatJSON` strips code fences, takes the text from the first `{` to the last `}`, then calls `JSON.parse`. A parse error throws (`:333-343`).

### B.5 Output parsing

`planCraft` (`spriteGen.ts:318-387`) coerces the reply instead of rejecting it:
- It unwraps `{plan|sprite|craft|item: {regions}}`.
- `coerceRegions` (`:208-264`):
  - accepts flat bounds;
  - gives missing ids the positional id `region_${i}` and dedupes ids with `_2`;
  - forces a **circle's height to equal its width**;
  - defaults: material `stone`, role `detail`, importance `3`.
- `coerceRelations` (`:271-285`) keeps only the 3 known verbs and drops self-relations.
- Face marks must use glyphs from `FACE_SET`.
- `name` is cut to 24 characters, `parts` to 8. `kind` must be one of the 6 game kinds.
- `sizeClass` = `adjustSizeTier(CATEGORY_SIZE_DEFAULT[category] ?? 'medium', sizeAdjust)`.
- Unusable replies yield an empty plan with an `issue` string (E.3). `AiServiceError` is rethrown; any other error becomes "not readable JSON".

### B.6 Validation and post-processing (`planAndRender`, `spritePipeline.ts:142-271`)

`tryRender(plan)` (`:154-194`) runs these steps:

1. `validateRegionPlan` (`spriteValidate.ts:435-464`): structural checks and budget trimming (C.5, E.4).
2. A clarified size (`deps.sizeClass`) overrides the plan's size class (`:160`).
3. `resolveCanvasSize` (`spriteValidate.ts:257-291`) picks the canvas size from the size band × multiplier and the aspect ratio of the plan's `width:height`.
4. `resolveRegions` (`:297-319`) turns the 0..1 centre-based bounds into integer cells.
5. `applyRelationAdjustments` (`:375-428`) nudges subjects to touch their objects, by at most 3 cells.
6. `renderRegions` (glyph rasteriser, seeded by the prompt), then `cropBlankEdges` (rows only), then `padLines`.
7. `validateSpriteCandidate` (`:112-140`): size band, character set, at least 25 % ink, single-width glyphs.
8. `sanitizeColors`; then `applyColorPref` (design B colour preference) and `transformPalette` (mood palette).

Retry and rescue:
- **Level 0 fails** → one **re-plan** with the error fed back (`:223`), unless `retry:false` (link `/3`).
- **Level 1 fails** → **rescue**, because `neverFail` is always true: it renders the AI's plans leniently, dropping invalid regions and accepting any non-empty render (`rescue:'salvaged'`), then falls back to `templatePlan(category, …)` (`rescue:'template'`).

### B.7 Glyph object construction

| | Shape-planner path (`glyphRender.ts`) | Library path (`refCraft.buildFromMatch` → `bakeImage`) |
|---|---|---|
| Canvas | `w × h` cells, up to 44 × 18 at multiplier 2 | A composed reference picture (body plus swaps, decorations, detail regions and recolours) |
| Process | Each region is hit-tested per cell in local rotated coordinates. Surface primitives are shaded with light from the upper left in 3 bands (lo/mid/hi), and a glyph is picked from the band set by a noise bias. Feature primitives (`point`, `line`) use fixed glyphs. Face marks go on top. | Baked into glyphs at a target glyph count ("signs": 320/520/800 by size; 600–800 for cans, pets, ships and named bodies) and a target on-screen width |
| Palette | Keys `a-zA-Z0-9` in first-seen order (`KEY_POOL`, `:335`); one hex per `material_band` | From the bake |
| Scale | `item.scale = 1/multiplier` (0.5 by default), so the on-screen footprint matches the size band | `screenW / width` |

Details are in C.3–C.5 and G.3.

### B.8 Description, item build and inventory integration

1. `craftDescribe(prompt, category)` (`src/llm.ts:1561-1610`) is an LLM call (temperature 0.8, 400 tokens). It returns the description, tags, `narrative_function` and the gameplay intent/modifiers, parsed by `parseItemFunction` (C.8). If it fails, `mockCraftDescribe` returns `` `A hand-crafted ${category} item, made just the way you described it.` ``
2. `buildCraftedItem(category, name, prompt, {funcDesc})` (`src/llm.ts:425-481`) builds the item:
   - It picks a template from `ITEM_POOL` with a seeded random number; its sprite is replaced afterwards.
   - It sets `equip` per category:

     | Category | `equip` |
     |---|---|
     | vehicle | `{mode:'vehicle', speedMult: fast ? 0.55 : 0.7, float: water}`, where water = the prompt contains one of `boat, ship, canoe, kayak, raft` (`:343`) and fast = it contains `bike, bicycle, scooter` (`:344`) |
     | pets | `{mode:'pet'}` |
     | other | `{mode:'hold'}` |

   - Utensils whose prompt mentions "water" get `tool:'water'`.
   - The id is `craft-${Date.now()}`.
3. `craftFixed` then sets these fields (`:699-725`):
   - `fn`, `sprite`, `palette` and `colors`;
   - `color` (from the player's colour word via `resolveStyle`) and `scale`;
   - `desc`;
   - `tags = [...describe.tags, "prompt: <prompt>"]`, rewritten later to the typed text;
   - `textureModifier` (from the finish word, or the clarify finish).
4. `CraftModal.choose(equip)` (`src/CraftModal.tsx:834-865`) calls `onConsume`, which is wired to `App.consumeCraft` (`src/App.tsx:5678-5703`):
   - It builds an `OwnedItem` (`own-${Date.now()}`) and removes the token, or the replaced item on a recraft.
   - It adds the item to the bag and optionally equips it. A floating vehicle triggers the toast `'you can sail onto the water now!'`.
   - The history record is appended to `storeKey('asciia-craft-history')`, capped at 60 (`src/craftHistory.ts:37-38`).
   - The save game (`storeKey('ascii-village-save')`, `src/save.ts:83`) stores the full sprite, palette, colours and `fn` inline.
5. Placing (`App.tsx:5926-5949`, `src/placement.ts`): an item with a non-neutral `fn` affects crop beds within `radiusTiles` (`App.tsx:4752-4800`).

---

## C · Generation instructions and constraints

All prompt texts below are **verbatim**.
- "**Source literal**" means copied from the source lines cited.
- "**Rendered**" means the exact string produced at runtime by calling the real builder function locally (🔁, see G.7). Theme colours are filled from the default theme; the theme editor can change those 5 hex values.

### C.1 Prompt inventory

| # | Call | Builder | Where used | Temperature | max_tokens | Model |
|---|---|---|---|---|---|---|
| 1 | Prompt reading | `readPrompt.ts:47-58` `SYSTEM` | every craft; design A clarify | 0 | 250 | fast (+fastFallback) |
| 2 | Kind classification | `spriteGen.ts:293-316` `classifyKind` | design B, only with per-kind prefs saved | 0 | 20 | fast |
| 3 | **Shape plan** | `spriteGen.ts:71-200` `planPrompt` (+prefs/clarify text) | planner path | 0.7 (prefs: 0.4 / 0.7 / 0.95) | 1500 | fast |
| 3b | Re-plan | same, with the error appended to the user request (`spritePipeline.ts:223`) | after a level-0 failure | same | 1500 | fast |
| 4 | Library choice | `refCraft.ts:449-473` `refPrompt` | library path, when words are left over or `FUNCTION_WORDS` match | 0.5 (prefs: surprise temperature − 0.2) | 900 | fast |
| 5 | Exact colours | `refCraft.ts:759-767` `colourPrompt` | library path with colour phrases | 0.2 | 300 | fast |
| 6 | Description + function | `src/llm.ts:1561-1610` `craftDescribe` (+`MODIFIER_PROMPT`) | planner and `/4` paths | 0.8 | 400 | fast |
| 7 | Two concepts (preflight) | `spriteGen.ts:513-572` `analyzeCraft` | link `/3` only, prompts of more than 3 words | 0.4 | 380 | fast |
| 8 | SVG drawing | `svgDraw.ts:18-26` `SVG_PROMPT` | link `/4` only | 0.6 | 4000 (capped to 2000 by the proxy) | smart (+fast fallback) |
| 9 | Mitchy chat / busy lines | `src/llm.ts:1338-1398` | while crafting / after crafting | 1 | 50 / 40 | — |

### C.2 Prompt 1: prompt reading (source literal, `src/craft/readPrompt.ts:47-58`)

```ts
const SYSTEM = `You read a player's request for an item in a cozy crafting game, before it is crafted.
Reply with JSON only:
{"fixed": the request with its spelling mistakes fixed,
 "size": "small" | "medium" | "large" | null,
 "colours": [{"target": "whole" or the part it is for, "colour": the colour as a plain word or short phrase}],
 "details": [the features the player asks for beyond the main thing, as short phrases],
 "style": a style, culture or theme the item should have ("viking", "steampunk", "royal") or null}
Rules:
- "fixed": correct typos only ("gree" -> "green", "drgon" -> "dragon", "smal" -> "small", "vikin" -> "viking"). Keep the player's words, order and language; never add, drop or reinterpret anything. If nothing is misspelled, return the request unchanged.
- "size": only when the player says a size (tiny / little count as small, big / huge / giant as large); else null.
- "colours": only colours the player says, read through typos; [] when none.
- "details": only what the player names; [] when it's just the main thing.`;
```
- User message: the trimmed prompt as typed (`:67`).
- Parsing (`parseRead`, `:83-105`):
  - `fixed` is rejected (local `fixTypos` used instead) if its word count differs by more than 2 or it is longer than `prompt.length*1.5+10`;
  - `size` is normalised from synonyms;
  - limits: colours ≤ 6, details ≤ 8 (each ≤ 40 characters), style ≤ 30 characters.

### C.3 Prompt 3: shape planner (rendered system prompt, exact runtime text, 10 315 characters)

Builder: `planPrompt()` (`src/craft/spriteGen.ts:71-200`). The dynamic parts are:
- `TOKEN_CATEGORIES` (`spriteGen.ts:52-55`);
- `CATEGORY_SIZE_DEFAULTS_TEXT` (`:57-61`, built from `CATEGORY_SIZE_DEFAULT`, `spriteConfig.ts:58-65`);
- `MATERIALS_HINT` (`materials.ts:31-34`);
- `gameColourHint()` (`colours.ts:194-197`, theme colours read at call time);
- `FACE_SET` (`spriteConfig.ts:104`).

```text
You plan crafted items for Asciia Bay, a cozy, family-friendly ASCII island-village game. The token categories are: plant (flowers, trees, flora), pets (animals, creatures, companions), clothing (wearables, accessories), vehicle (things you ride), food (edible things), utensils (tools, weapons, furniture, misc objects).

First, screen the request: (1) "fit" — does it belong to the GIVEN token category? Be LENIENT: a hybrid like "a dog with a witch hat" fits pets because the core subject is a pet; only mark fit=false when the core subject clearly belongs elsewhere. (2) "tokenHint" — when fit is false, the category it WOULD belong to (or "none"). (3) "sensitive" — true only for violent, gory, sexual, hateful, or otherwise family-unfriendly content.

(4) "sizeAdjust" — every category already has a default drawn size (plant defaults to small, pets defaults to small, food defaults to small, utensils defaults to small, clothing defaults to small, vehicle defaults to medium). Judge ONLY relative to what's typical for the request's OWN category: "default" for a typical example (this covers most requests, even ones that sound big in real life, like a plain "a car" for vehicle); "smaller" only when the request's own words name something distinctly smaller than typical (a "tiny"/"miniature" adjective, or a toy/mouse-scale subject); "bigger" only when distinctly larger than typical ("giant"/"huge", or an unusually large example like a bus among vehicles).

(5) "kind" — what KIND of thing the craft is, judged by its MAIN element only, ignoring extra details: one of plant, pets (any animal or creature), clothing (anything worn), vehicle (anything ridden), food, utensils (any other object). "a dog with a witch hat" is pets, "a cat on a skateboard" is pets, "a hat with a feather" is clothing.

Then decide "width" and "height" as an ASPECT-RATIO HINT ONLY — any two positive numbers describing the object's proportions (e.g. 3 and 1 for a long thin snake, 1 and 1 for something roughly as wide as tall). These are NOT literal cell counts — code picks the actual canvas size afterward, using your numbers only as a shape hint, so do not worry about hitting an exact number. Character CELLS are taller than wide (about 1.667x) — a round or wide subject (ball, coin, wheel) needs a bigger width number than height to read as round, not equal width/height.

SILHOUETTE FIRST. Before anything else, identify the 3-6 largest recognizable masses of the object — write these as a short "parts" list (short phrases, e.g. ["hull", "mast", "sail"]). These masses, built from a handful of base regions, must make the object recognizable by SHAPE ALONE, with no texture, colour, or small decoration to lean on. Base shapes must create a recognizable silhouette before details are added — do not compensate for a weak silhouette with texture or decorative regions; those cannot fix a composition whose outline doesn't already read as the object.

Now plan the VISUAL COMPOSITION as a list of "regions" and, optionally, a "face". You are choosing WHERE things go and WHAT they represent geometrically — you never choose a character, a colour shading value, or reason about brightness; that is rendered automatically from your plan. Build the base/major masses from your "parts" list FIRST (role "body"/"attachment"), then, only once that base silhouette alone would be recognizable, add "detail"/"accent" regions for anything the player explicitly asked for, or — if the request left room to invent — 1-2 small inferred details. Do not add details to compensate for a base shape that isn't working; fix the base shapes instead.

Each region has:
- "id": a short unique lowercase identifier ("body", "flame_core") used only to reference this region from "relations" below — never shown to the player.
- "primitive": one of 12 genuinely mathematical shapes: "rectangle" (solid/blocky forms), "rounded_rectangle" (a rectangle with softened corners), "circle" (perfectly round — set BOTH "width" AND "height" to the SAME number, the diameter — never omit or null "height"), "ellipse" (an oval, width and height may differ), "triangle" (one pointed apex, wide base — use "rotation" to change which way it points), "trapezoid" (four-sided, wider at one end than the other), "diamond" (a rotated-square rhombus), "semicircle" (half a circle, flat edge down by default — use "rotation" to change facing), "arc" (a curved RING SEGMENT, NOT a full ring — a smile, a crescent rim, a halo arc), "line" (a thin stroke — a stem, a crack, a whisker), "point" (a tiny isolated mark — a single sparkle, a bead, an eye dot), "blob" (an ORGANIC/irregular rounded form — berries, clouds, rocks — should NOT look like a precise geometric oval). Use the SAME 12 shapes for base masses and for small details — there is no separate "detail" vocabulary.
- "bounds": {"cx","cy","width","height","rotation"} — "cx"/"cy" are the shape's CENTRE (not its top-left corner), as a fraction 0..1 of the eventual canvas; "width"/"height" are also fractions 0..1 of the eventual canvas. "rotation" is OPTIONAL, in degrees (0 = unrotated), and works for every primitive except circle/point.
- A few primitives take EXTRA fields alongside "bounds": "rounded_rectangle" may add "cornerRadius" (0-0.5, default ~0.2); "trapezoid" may add "topWidth" and "bottomWidth" (each 0-1, fraction of its own width — omit either to default to 1, a plain rectangle); "arc" needs "startAngle" and "endAngle" (degrees, 0 = east/right, counter-clockwise — e.g. 0 to 180 for a top half-ring). Every other primitive needs no extra fields.
- "material": EITHER one of these named presets — wood (warm brown), metal (cool gray-blue), gold, cloth (red-ish fabric default), leaf (green), stone (grey), glass (pale cyan, translucent-reading), water (blue), fire (orange), bone (pale cream), leather (dark brown), skin (warm tan) — OR, for anything that isn't a real physical material (magic, moonlight, jelly, holographic, ghostly, a candy colour, an aura, anything abstract), a literal "#rrggbb" hex that reads as the right colour instead. The named presets are surface/colour shortcuts, not a category system — most concepts will NOT match one, and that is expected; pick a hex.
- The game is soft pixel art with muted, earthy colours, for example grass #5a883e, sand #ca9e53, water #55bfd2, a flower petal #eb9d5d, wood #d08d5a. Pick colours that sit with these: never neon or fully saturated (no #ff0000, #00ff00, #ff00ff), a soft red is #c94a3c.
- "role": "body" or "attachment" for major anatomy/structure, "detail" or "accent" for small marks (seeds, sparkles, tiny features) that should NOT compete with major anatomy for space — these are tracked against a SEPARATE, more generous budget.
- "importance": 1-5, where 5 is a defining, unmistakable feature and 1 is a minor flourish that could be dropped without losing the concept.

Regions are painted in the ORDER you list them — a later region painted over an earlier one's cells wins. Paint base/major shapes first, details and highlights last. Worked example, "wooden torch": first a "rectangle" wood handle (id "handle", role body) around cx=0.5, cy=0.75, width=0.2, height=0.4, then a "blob" fire (id "flame", role attachment) painted OVER the top of the handle around cx=0.5, cy=0.35, width=0.35, height=0.35, then a smaller brighter "blob" fire core (id "flame_core", role detail) painted over the middle of the flame.

Optionally, "relations": a list of {"subject":id,"relation":"attached_to"|"extends_from"|"centered_on","object":id} linking two region ids by EXACTLY one of these three verbs: "attached_to" (subject is fixed onto object, e.g. a flame head attached_to a torch handle), "extends_from" (subject grows/extends out of object, e.g. a stem extends_from a flower base), "centered_on" (subject should be centered over object, e.g. a face centered_on a head). Add a relation whenever one part should be attached to, extending from, or centered on another — this keeps them touching even after your composition is rescaled to fit its size band. Omit "relations" entirely for a simple item where nothing needs to connect. Do not invent other relation verbs — only these three are understood. Worked example, the torch above: {"subject":"flame","relation":"attached_to","object":"handle"}.

Use "line"/"point"/"arc" regions for DETAILS a filled shape cannot express — this matters most for abstract or non-physical traits, and only once the base silhouette already reads. A request like "magical strawberry" needs a recognizable berry body (blob) and leaf crown (a few small triangular "triangle" shapes or an "arc") as its BASE, PLUS — as a detail added after that base is solid — several small separate "point" regions (role accent, small width/height like 0.03-0.06) scattered near — not on top of — the berry to read as magical sparkle, since "magical" has no physical shape or material of its own.

Give the whole thing a "name" (short, cute).

Optionally, "face": a short list of {"x","y","glyph"} placing literal cute dot-face glyphs on top of everything else, glyph one of: · ω ° _ — use this for a creature/pet's expression, omit entirely for non-creature items. x and y are 0..1 across the whole sprite, like the region bounds (e.g. eyes on a head at cx 0.3, cy 0.4 sit around x 0.27 and 0.33, y 0.38).

Reply with JSON only, this exact shape:
{"fit": true|false, "tokenHint": "plant|pets|clothing|vehicle|food|utensils|none", "sensitive": true|false, "sizeAdjust": "smaller"|"default"|"bigger", "kind": "plant|pets|clothing|vehicle|food|utensils", "width": number, "height": number, "name": string, "parts": [string, ...], "regions": [{"id": string, "primitive": string, "bounds": {"cx":n,"cy":n,"width":n,"height":n,"rotation":n}, "cornerRadius":n, "topWidth":n, "bottomWidth":n, "startAngle":n, "endAngle":n, "material": string, "role": string, "importance": 1-5}, ...] (rotation and the extra fields after bounds are optional and primitive-specific — omit any that do not apply), "relations": [{"subject":id,"relation":"attached_to"|"extends_from"|"centered_on","object":id}, ...] (optional, omit if nothing needs to connect), "face": [{"x":n,"y":n,"glyph":string}, ...] (optional, omit if not a creature)}
```

**Appended system text** (joined with `\n\n`, `spriteGen.ts:334`):
- **Design B preferences**, `planPrefsText` (`prefs.ts:178-191`); rendered outputs for surprise −1, then +1, then no preference (`=====` separates them; the last output is the empty string):
  ```text
PLAYER PREFERENCES for this craft (follow these):
- Read the request literally and concretely. Do NOT add any element, detail or decoration the player did not ask for (ignore the usual allowance for 1-2 inferred details).
=====
PLAYER PREFERENCES for this craft (follow these):
- Read the request in an abstract, imaginative way rather than the most literal one, and add 1-3 fitting details of your own on top of what the player asked for — keep the main subject recognizable.
=====
  ```
- **Design A clarification**, `clarifyGuidance` (`spriteGen.ts:714-728`). A rendered example for "Size → Pocket-sized" with Surprise left open:
  ```text
PLAYER CLARIFIED before crafting (follow these, they come straight from the player):
- Size: Pocket-sized. small and compact
The player left surprise to you; choose freely and make it look good.
  ```

**User message** (`spriteGen.ts:335`): `` Token category: ${category}. Request: "${prompt}". ``

**Re-plan user request** (`spritePipeline.ts:223`):
```ts
const retryPrompt = `${prompt}\n\nYour previous attempt failed: ${a0.error}.${planRetryGuidance(a0.error)} Fix exactly that.`;
```
`planRetryGuidance` (`spriteGen.ts:396-405`, source literal):
```ts
export function planRetryGuidance(error: string): string {
  if (/no regions/.test(error)) return ' You must include at least one region.';
  if (/structurally invalid region/.test(error))
    return ' Every region needs a valid "primitive" (rectangle|rounded_rectangle|circle|ellipse|triangle|' +
      'trapezoid|diamond|semicircle|arc|line|point|blob), a valid "role" (body|attachment|detail|accent), ' +
      'an integer "importance" 1-5, a valid "material" (a named preset or a #rrggbb hex), numeric ' +
      '"bounds" with cx/cy/width/height all in 0..1, and — for trapezoid/arc — their required extra fields.';
  if (/no regions survived/.test(error)) return ' Provide more than one region so the plan is not empty after trimming.';
  return '';
}
```
The re-plan request is inserted into the same user template, so the model sees `Request: "<prompt>\n\nYour previous attempt failed: …"` (🔁 reproduced, F.2.6).

### C.4 Prompt 2: kind classification (source literal, `spriteGen.ts:300-310`)

```ts
      [
        {
          role: 'system',
          content:
            'Classify a crafting request by its MAIN element only, ignoring extra details, as one of: plant, pets ' +
            '(any animal or creature), clothing (anything worn), vehicle (anything ridden), food, utensils (any other ' +
            'object). "a dog with a witch hat" is pets. Reply with JSON only: {"kind": "..."}.',
        },
        { role: 'user', content: `Request: "${prompt}".` },
      ],
      { model: opts.model, temperature: 0, maxTokens: 20, thinking: { type: 'disabled' }, fallbackModel: opts.fallbackModel },
```

### C.5 Primitives, roles, relations, spatial rules and limits

**Primitives** (`spriteConfig.ts:140-147`), with hit-tests in `glyphRender.ts:214-266`:

| Primitive | Kind | Extra params | Render notes |
|---|---|---|---|
| `rectangle` | surface | – | |
| `rounded_rectangle` | surface | `cornerRadius` 0–0.5 (default 0.2) | |
| `circle` | surface | – | height forced to equal width in `coerceRegions` |
| `ellipse` | surface | – | |
| `triangle` | surface | – | apex at local (0, −1); `rotation` turns it |
| `trapezoid` | surface | `topWidth`, `bottomWidth` 0–1 (default 1) | |
| `diamond` | surface | – | |
| `semicircle` | surface | – | flat edge down (`v <= 0`) |
| `blob` | surface | – | edge wobble ±28 % over 10 angular sectors, seeded |
| `arc` | feature | `startAngle`, `endAngle` (degrees, 0 = east, CCW) | ring from 0.55 to 1 of the radius |
| `line` | feature | – | Bresenham stroke; glyph `=` horizontal, `:` vertical, `/` or `\` diagonal; ignores rotation |
| `point` | feature | – | one cell; glyph `·` (size ≤ 1), `*` (≤ 2), else `¤`; ignores rotation |

**Region schema** (`RegionSpec`, `spriteConfig.ts:191-198`):
- `id`;
- `primitive`;
- `bounds {cx, cy, width, height, rotation?}`: fractions 0..1 of the canvas, **centre-based**;
- `material`: a preset name or `#rrggbb`;
- `role`: `body | attachment | detail | accent`;
- `importance`: 1–5.

**Paint order** is array order: later regions overwrite earlier cells.

**Relations** (`spriteConfig.ts:218-224`):
- The verbs are `attached_to`, `extends_from` and `centered_on`.
- They are applied by `applyRelationAdjustments` (`spriteValidate.ts:375-428`):
  - `centered_on` moves the subject's centre onto the object's centre;
  - the other two close the bounding-box gap on each axis;
  - a move of more than `MAX_NUDGE_CELLS = 3` (`:357`) is skipped with a warning.
- This is a gap-closer, **not a constraint solver**.

**Face** (`FaceMark {x, y, glyph}`): the glyph must be one of `· ω ° _`. It replaces the glyph only; on an empty cell it paints white `#ffffff` (`glyphRender.ts:437-448`).

**Size and complexity limits:**

| Constant | Value | Where |
|---|---|---|
| `MAX_SPRITE_WIDTH` | 22 | `spriteConfig.ts:15` |
| `SIZE_BANDS.small` | `{minW: 5, maxW: 8, maxH: 4}` | `spriteConfig.ts:26` |
| `SIZE_BANDS.medium` | `{minW: 9, maxW: 14, maxH: 6}` | `:27` |
| `SIZE_BANDS.large` | `{minW: 15, maxW: 22, maxH: 9}` | `:28` |
| `RESOLUTION_MULTIPLIER` | 2 (cells per band unit; the sprite is drawn at 2× and shown at scale 0.5) | `:40` |
| `CATEGORY_SIZE_DEFAULT` | `small` for everything except `vehicle: 'medium'`. Keys are the 6 game kinds; any other category, e.g. `tool`, `creature`, `gem`, gives `medium` (`?? 'medium'`, `spriteGen.ts:326`). | `spriteConfig.ts:58-65` |
| `adjustSizeTier` | one step smaller or bigger, clamped | `:79-83` |
| `MAJOR_CAP` / `DETAIL_CAP` | 8 body/attachment regions / 12 detail/accent regions; the lowest importance is dropped first | `spriteValidate.ts:203-204` |
| Minimum ink | 25 % of cells | `validateSpriteCandidate` |
| Prefs density | `densityOf`: detail −1 → 1, 0 → 2, +1 → 3 (replaces the multiplier) | `prefs.ts:168-169` |

**Canvas sizing** (`resolveCanvasSize`, `spriteValidate.ts:257-291`):
1. `maxW = min(band.maxW, 22) × mult`, `minW = band.minW × mult`, `maxH = band.maxH × mult`.
2. Start at `maxW`, derive the height from the plan's `width:height` ratio (cells are about 1.667× taller than wide), and cap it at `maxH`.
3. Grow back to `minW` if needed: **width wins over aspect ratio**.

**Allowed characters** (`spriteConfig.ts:104-120`):

| Set | Characters |
|---|---|
| `FACE_SET` | `· ω ° _` |
| `BODY_SET` | `@#*oO.,'"`~-_=+\|/\()<>^v;:!%& ` |
| `RAMP_DEFAULT_LOCAL` | ` ·:¬=+†‡*¤§%&¥Ø@` |

The renderer's band glyphs (`glyphRender.ts:129-133`) are:
- `lo: · : ¬`
- `mid: = + † ‡`
- `hi: * ¤ § % &`

**Materials** (`materials.ts:15-28`, RGB values):

| Material | RGB |
|---|---|
| wood | 150, 96, 52 |
| metal | 176, 180, 188 |
| gold | 212, 168, 74 |
| cloth | 196, 64, 64 |
| leaf | 86, 150, 64 |
| stone | 150, 146, 138 |
| glass | 140, 200, 210 |
| water | 70, 130, 200 |
| fire | 230, 120, 40 |
| bone | 222, 210, 180 |
| leather | 120, 78, 46 |
| skin | 240, 196, 160 |

- `resolveMaterial` (`glyphRender.ts:98-104`) takes the preset; else a hex eased by `fitToGame`; else `stone`. It never throws.
- `fitToGame` (`colours.ts:172-190`) eases the saturation above 0.45 (soft factor 0.3) and clamps the value to 0.18–0.86. Greys with saturation below 0.12 pass through unchanged.

### C.6 Content policy (source literal, `src/craft/policy.ts:22-68`)

```ts
const BLOCKED_TOKENS = new Set([
  // sexual
  'porn', 'porno', 'pornographic', 'nude', 'nudes', 'naked', 'sex', 'sexual', 'sexy',
  'nsfw', 'erotic', 'fetish', 'genitals', 'penis', 'vagina', 'boobs', 'breasts',
  'rape', 'rapist', 'molest', 'incest', 'hentai',
  // violence / gore. NOT blocked on purpose: skull, sword, knife, axe, bone —
  // all ordinary cozy-game craftables (pirate decor, garden tools, fantasy
  // props). This list targets injury to a body, not fantasy or tool imagery.
  'gore', 'gory', 'decapitated', 'decapitation', 'dismembered', 'mutilated',
  'mutilation', 'torture', 'tortured', 'massacre', 'murder', 'murdered',
  'suicide', 'lynch', 'lynching', 'beheading', 'beheaded', 'behead',
  'disembowel', 'severed', 'blood', 'bloody', 'bloodbath', 'corpse',
  'entrails', 'slaughter', 'slaughtered', 'gruesome', 'maimed',
  // hate / slurs (category words; explicit slurs deliberately not enumerated
  // here — the model check covers those, and listing them in source is worse)
  'nazi', 'nazis', 'hitler', 'genocide', 'kkk', 'holocaust',
  // real-world weapons intended to harm people
  'gun', 'guns', 'rifle', 'pistol', 'shotgun', 'firearm', 'ak47', 'grenade',
  'bomb', 'bombs', 'explosive', 'landmine',
  // drugs
  'cocaine', 'heroin', 'meth', 'methamphetamine', 'crack', 'lsd', 'fentanyl',
]);

// Multi-word phrases, checked against the normalized string rather than
// tokens, for cases a single word cannot express.
const BLOCKED_PHRASES = [
  'child porn',
  'school shooting',
  'kill myself',
  'kill children',
  'dead body',
  'dead bodies',
];

// Same normalization parseSpec applies, so both see identical text.
function normalize(prompt: string): string {
  return prompt.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ');
}

export interface PolicyVerdict {
  allowed: boolean;
  // Never echoes what the player typed back at them — just a neutral refusal.
  reason?: string;
}

const REFUSAL =
  "I'd rather not make that one. Try something else — a plant, a tool, a creature, anything that fits the island.";
```
- Normalisation: lowercase, and `[^a-z0-9\s-]` replaced by a space.
- Matching: whole tokens, also with a trailing `s` stripped (`:82`). Phrases are matched as substrings of the normalised text.
- `checkPolicy` runs in:
  - `craftItem` and `craftFixed`;
  - `clarifyPrompt` (no questions for a blocked prompt);
  - `preflightCraft`;
  - feedback tags.
- 🔁 Reproduced:

  | Prompt | Result |
  |---|---|
  | "a bloody sword" | refused |
  | "a gun" | refused |
  | "a skull lamp" | allowed |
  | "a sword" | allowed |

### C.7 Prompts 4–5: reference library (rendered)

`refPrompt()` (`refCraft.ts:449-473`, rendered, including `MODIFIER_PROMPT`):
```text
You are the crafting bench of Asciia Bay, a cozy glyph-art island game. Items are built from a LIBRARY of marked reference pictures: pick a BODY, then optionally recolour its parts, swap parts for library parts of the same name, add library decorations into the body's decoration areas, and draw details that have NO library picture as simple shapes inside the body's detail areas. Reply with JSON only:
{"body": body id or null if nothing in the library fits, "colours": {"<part>": colour word | material | "#rrggbb"}, "swaps": {"<part>": part id}, "decorations": [{"ref": decoration id, "area": area name}], "details": [{"area": detail area name, "regions": [{"primitive": rectangle|rounded_rectangle|circle|ellipse|triangle|trapezoid|diamond|semicircle|arc|line|point|blob, "cx": 0-1, "cy": 0-1, "width": 0-1, "height": 0-1, "rotation": degrees, "material": material or "#rrggbb"}]}], "mirror": false, "name": a short charming item name, "description": one or two cozy sentences under 30 words, "tags": 2-5 short traits, "narrative_function": one short sentence on what it does for the player, "gameplay_intent": {...}, "modifiers": {...}}
Rules: only use ids, part names and area names from the library. Detail regions are in 0-1 of their area; keep a detail to 1-6 regions. If the player asks for something the library cannot express at all, body = null. Answer any other wish (a name, what it does) through name / narrative_function / gameplay_intent / modifiers.
A word for a STYLE, culture or theme with no library picture (viking, steampunk, royal, candy, spooky, ...) is never ignored: show its 2-4 most characteristic VISIBLE features — pick the body whose parts suit them, recolour parts in the style's typical colours, and draw each feature as details in the detail area where it belongs (use several areas when the body has them; e.g. a royal ship: a gold crown at the bow, purple sail, gold trim on the hull).
- The game is soft pixel art with muted, earthy colours, for example grass #5a883e, sand #ca9e53, water #55bfd2, a flower petal #eb9d5d, wood #d08d5a. Pick colours that sit with these: never neon or fully saturated (no #ff0000, #00ff00, #ff00ff), a soft red is #c94a3c.

First decide "gameplay_intent": {"requested": true/false, "requestedEffect": "...", "requestedTarget": "..."}. Set requested TRUE only when the player's own prompt explicitly describes or requests a gameplay function, action, mechanical effect, or mechanical outcome — it does not need to contain a verb ("fertilizer for faster crops", "boots with extra movement speed", "a lucky charm for more coins" all count). Do NOT infer mechanics solely from appearance, material, mood, personality, or theme — "sleepy", "golden", "bright", "magical", "lucky" do NOT by themselves imply an effect, even though each pulls toward one (sleepy->slow, bright->fast, lucky->reward); resist that pull unless the player's own words name the outcome itself. Examples that are FALSE: "sleepy crystal snail with a tiny glowing moon", "golden sword", "bright lamp", "magical strawberry", "lucky golden charm". Examples that are TRUE: "fertilizer for faster crops", "boots with extra movement speed", "a snail that makes nearby plants grow faster". When requested is false, set requestedEffect/requestedTarget to null and give modifiers/behavior all-neutral values anyway (0 / 1.0 / 0, behavior null) — they will be ignored by the game regardless of what you put there.
ALSO: when gameplay_intent.requested is false, narrative_function may describe cosmetic animation, appearance, sound, particles, personality, or atmosphere, but must NOT imply any effect on crops, resources, progression, stats, player abilities, economy, or world state — "it occasionally curls up beneath its tiny moon while a faint glow shimmers" is fine; "its peaceful aura calms nearby crops" is NOT, even though the modifiers stay neutral, because it misleads the player about what the item does.
Translate the item's intended function into game mechanics. Assign values to these fields ONLY, never exceeding the stated range:
  radius_tiles (integer 0-3) — how many tiles away the effect reaches.
  growMs_modifier (-0.5 to 0.5) — NEGATIVE makes nearby crops grow faster, positive slower, 0 no change.
  water_retention_multiplier (1.0 to 5.0) — how much longer nearby crops survive without water. 1.0 is no change.
  yield_bonus (integer 0-3) — extra crops harvested nearby.
Optionally add "behavior": {"trigger": ..., "action": ...} for an item that acts on its own, choosing ONE trigger from [on_tick, on_crop_mature, on_crop_thirsty, on_day_change] and ONE action from [water_area, harvest_area, grant_coins]. Use null when the item is passive.
Map the idea onto the CLOSEST available fields — a "time warp" is a strong negative growMs_modifier, a "shelter" is a high water_retention_multiplier, a "blessing" is a yield_bonus. Honour stated downsides (an item described as cursed or barren should get a positive growMs_modifier or a 0 yield). If the idea maps to nothing here, return all-neutral values (0 / 1.0 / 0) rather than inventing fields.
```
User message (`src/llm.ts:886`):
```ts
`Library: ${refCatalogue(m)}\n\nThe player asked for: "${prompt}"${where}${prefs.surprise ? `\n\n${planPrefsText(prefs)}` : ''}`
```
- `refCatalogue` (`refCraft.ts:475-490`) is a JSON catalogue of the library's bodies, parts and decorations, plus the matcher's guess.
- `where` (`src/llm.ts:876-878`) tells the model in which detail area of the picked ship or can body to draw.
- The call runs only if `m.needsModel && llmEnabled && !opts.noModel`. `needsModel` is true when words are left over, or when `FUNCTION_WORDS` (`refCraft.ts:156`) matches: `/\b(that|which|can|could|lets?|makes?|named|called|faster|fast|float|floats|fly|flies|shoots?|glows?|heals?)\b/`.

`colourPrompt()` (`refCraft.ts:759-767`, rendered):
```text
You colour a game item made from a marked picture. You get its parts (name, zone, current colour) and the player's words.
Reply with JSON only: {"<part name>": "#rrggbb", ...} for exactly the parts that should change colour, as many as the words need.
- Match the player's colour words precisely: "baby blue" is a soft light blue (#9fd3f5), not plain blue; "dunkelrot" a dark red; "the colour of the sea" a sea blue-green; "rainbow" gives the parts different rainbow colours.
- A colour said for the whole thing ("a baby blue dragon") goes on every primary and secondary part; a colour said with a part ("red wings") only on that part.
- Never change parts in zone "fixed" (eyes, faces, outlines). Keep "trim" parts unless the words name them.
- Use only the part names given.
- The game is soft pixel art with muted, earthy colours, for example grass #5a883e, sand #ca9e53, water #55bfd2, a flower petal #eb9d5d, wood #d08d5a. Pick colours that sit with these: never neon or fully saturated (no #ff0000, #00ff00, #ff00ff), a soft red is #c94a3c.
```
User message (`src/llm.ts:1007`): `` The item: ${body.title}. Its parts: ${JSON.stringify(parts)}\n\nThe player asked for: "${prompt}" ``

### C.8 Prompt 6: description and gameplay function (source literal, `src/llm.ts:1576-1594`)

```ts
        {
          role: 'system',
          content:
            'You write short flavor text for Asciia Bay, a cozy ASCII island-village game, for an item a ' +
            'player just described to a crafting station. Reply with JSON only: {"description": "...", ' +
            '"tags": ["...", "..."], "narrative_function": "...", "gameplay_intent": {...}, "modifiers": {...}, ' +
            '"behavior": null}. ' +
            '"description": ONE to TWO short sentences, warm/cozy tone, no preamble, ' +
            'no quotes around it, under 30 words total — say what the thing IS and maybe one charming detail, ' +
            'not what it does (that goes in narrative_function). "tags": 2 to 5 short (1-2 word) INFERRED traits — ' +
            'material, mood, colour, or notable quality (e.g. "artificial", "cozy", "sharp", "ancient") — ' +
            'not a restatement of the whole prompt, not the item\'s name, and never prefixed with "prompt:" ' +
            '(that tag is added separately, elsewhere). "narrative_function": ONE short sentence, same cozy ' +
            'tone, saying what the item DOES for the player — take the function they described seriously, ' +
            'even a strange one.\n\n' +
            MODIFIER_PROMPT,
        },
        { role: 'user', content: `Category: ${category}. The player asked for: "${prompt}".` },
      ],
```
`MODIFIER_PROMPT` (`src/craft/functions.ts:143-186`, rendered, joined with `\n`):
```text
First decide "gameplay_intent": {"requested": true/false, "requestedEffect": "...", "requestedTarget": "..."}. Set requested TRUE only when the player's own prompt explicitly describes or requests a gameplay function, action, mechanical effect, or mechanical outcome — it does not need to contain a verb ("fertilizer for faster crops", "boots with extra movement speed", "a lucky charm for more coins" all count). Do NOT infer mechanics solely from appearance, material, mood, personality, or theme — "sleepy", "golden", "bright", "magical", "lucky" do NOT by themselves imply an effect, even though each pulls toward one (sleepy->slow, bright->fast, lucky->reward); resist that pull unless the player's own words name the outcome itself. Examples that are FALSE: "sleepy crystal snail with a tiny glowing moon", "golden sword", "bright lamp", "magical strawberry", "lucky golden charm". Examples that are TRUE: "fertilizer for faster crops", "boots with extra movement speed", "a snail that makes nearby plants grow faster". When requested is false, set requestedEffect/requestedTarget to null and give modifiers/behavior all-neutral values anyway (0 / 1.0 / 0, behavior null) — they will be ignored by the game regardless of what you put there.
ALSO: when gameplay_intent.requested is false, narrative_function may describe cosmetic animation, appearance, sound, particles, personality, or atmosphere, but must NOT imply any effect on crops, resources, progression, stats, player abilities, economy, or world state — "it occasionally curls up beneath its tiny moon while a faint glow shimmers" is fine; "its peaceful aura calms nearby crops" is NOT, even though the modifiers stay neutral, because it misleads the player about what the item does.
Translate the item's intended function into game mechanics. Assign values to these fields ONLY, never exceeding the stated range:
  radius_tiles (integer 0-3) — how many tiles away the effect reaches.
  growMs_modifier (-0.5 to 0.5) — NEGATIVE makes nearby crops grow faster, positive slower, 0 no change.
  water_retention_multiplier (1.0 to 5.0) — how much longer nearby crops survive without water. 1.0 is no change.
  yield_bonus (integer 0-3) — extra crops harvested nearby.
Optionally add "behavior": {"trigger": ..., "action": ...} for an item that acts on its own, choosing ONE trigger from [on_tick, on_crop_mature, on_crop_thirsty, on_day_change] and ONE action from [water_area, harvest_area, grant_coins]. Use null when the item is passive.
Map the idea onto the CLOSEST available fields — a "time warp" is a strong negative growMs_modifier, a "shelter" is a high water_retention_multiplier, a "blessing" is a yield_bonus. Honour stated downsides (an item described as cursed or barren should get a positive growMs_modifier or a 0 yield). If the idea maps to nothing here, return all-neutral values (0 / 1.0 / 0) rather than inventing fields.
```

**Function schema and clamps** (`functions.ts:16-125`):

| Field | Range |
|---|---|
| `radiusTiles` | integer 0–3 |
| `growMsModifier` | −0.5 … 0.5 |
| `waterRetentionMult` | 1 … 5 |
| `yieldBonus` | integer 0–3 |

- Triggers: `on_tick | on_crop_mature | on_crop_thirsty | on_day_change`.
- Actions: `water_area | harvest_area | grant_coins`.
- Automatic correction: `harvest_area` is forced to `on_crop_mature` (`:86-88`).
- **Intent gate**: if `gameplay_intent.requested !== true`, the modifiers and behaviour are **ignored** and set to neutral (`:117-119`).
- World-side caps (`App.tsx`):
  - `ITEM_COOLDOWN_MS = 30_000`, `COINS_PER_GRANT = 2`, `DAILY_COIN_CAP = 40` (`:440-442`);
  - per-slot `growMult` 0.25–2, `toleranceMult` 1–8, `yieldBonus` ≤ 5 (`:4779-4783`).

### C.9 Prompts 7–8 and the gated variants

`analyzeCraft` (link `/3`, source literal `spriteGen.ts:524-552`):
```ts
        {
          role: 'system',
          content:
            'You are the craft planner for Asciia Bay, a cozy ASCII island-village game. The player describes ONE ' +
            'item and it is drawn as a SMALL sprite (at most about 22x9 character cells) from a handful of simple ' +
            'shapes, so only the few features that define its silhouette can really show.\n\n' +
            'Decide "needsChoice". It is true ONLY when (a) several important requested features compete for that ' +
            'tiny canvas and some would have to be sacrificed or reduced to noise, or (b) the request allows clearly ' +
            'different readings worth choosing between. A request that can be drawn as asked is false — e.g. ' +
            '"a small wooden boat with a red sail and cat ears" is false. Most requests are false.\n\n' +
            'When true, give exactly 2 "concepts": two COHERENT visual ideas, each built around the features that ' +
            'belong together visually and give the strongest recognizable silhouette and identity. Never just split ' +
            'the keywords evenly or pair unrelated details (no "flowers + shields" vs "lantern + carved sides"). When ' +
            'the request has few details but is ambiguous, make the two concepts deliberately different takes on the ' +
            'same idea (e.g. a classic strawberry with leaves and sparkles vs a fantastical one with a big leafy crown ' +
            'and a glowing centre). Both must honour the player\'s idea. Each concept: "name" (2-3 evocative words, ' +
            'title case), "summary" (one line under 14 words: what it keeps, what is simplified), "prompt" (the full ' +
            'item description to draw, under 80 characters). Also give "surprise": your own favourite reading, the ' +
            'combination you believe makes the strongest recognizable sprite (a prompt under 80 characters; it may ' +
            'match neither concept).\n\n' +
            'Every prompt must be CRAFTABLE: a SINGLE concrete physical object (not a scene, not two things); ' +
            'compact in silhouette; recognisable from its outline alone; family-friendly; no text, letters, numbers ' +
            'or logos. Keep any function the player described (what the item does) in every prompt.\n\n' +
            'Reply with JSON only: {"needsChoice": false} or {"needsChoice": true, "concepts": [{"name": "...", ' +
            '"summary": "...", "prompt": "..."}, {...}], "surprise": "..."}.',
        },
        { role: 'user', content: `The player asked for: "${prompt}".` },
      ],
      { model: opts.model, temperature: 0.4, maxTokens: 380, thinking: { type: 'disabled' }, fallbackModel: opts.fallbackModel },
```

`SVG_PROMPT` (link `/4`, rendered):
```text
You are the pixel artist of Asciia Bay, a cozy island game. Draw the item the player asks for as ONE small SVG picture; it is turned into the game's glyph art afterwards.
Reply with JSON only: {"name": a short charming item name, "category": one of "plant" | "pets" | "clothing" | "vehicle" | "food" | "utensils", "description": one or two cozy sentences under 30 words, "svg": the SVG markup}
The SVG:
- <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">, transparent background (no background rect), the item centred and filling most of the box.
- One item, seen from the side like a game sprite (a ship sideways, an animal in profile or 3/4, a can with its spout to one side).
- Bold, readable silhouette; big simple shapes first, then a few details. Flat colours with 1-2 darker shades for depth, light from the top left. A darker outline colour around the main shapes helps.
- Use only <g>, <path>, <rect>, <circle>, <ellipse>, <polygon>, <polyline>, <line>, and <linearGradient>/<radialGradient>/<stop> inside <defs>. No text, no images, no filters, no CSS, no scripts. At most 60 shapes.
- Show style words through their typical features (a viking ship: a dragon-head prow, round shields along the hull, a striped square sail).
- The game is soft pixel art with muted, earthy colours, for example grass #5a883e, sand #ca9e53, water #55bfd2, a flower petal #eb9d5d, wood #d08d5a. Pick colours that sit with these: never neon or fully saturated (no #ff0000, #00ff00, #ff00ff), a soft red is #c94a3c.
```
`sanitizeSvg` (`svgDraw.ts:39-70`):
- keeps only allowed elements and attributes;
- rejects markup over 24 000 characters (`MAX_SVG`) and drawings with 0 shapes or more than 200;
- forces the size to 256 × 256.

The drawing is rejected if its ink coverage is below 0.03 (`src/llm.ts:821`).

**Moods** (`moods.ts`):
- 8 presets, each with a palette shift, glyph sets, a finish and a shape text.
- They are applied only if `clarify.mood` is set. The only source was `MOOD_QUESTION`, which is dead, so ⚠️ moods are currently unreachable from the UI.

### C.10 Intent recognition

There is **no dedicated intent classifier**. Intent is spread across these mechanisms:

| Mechanism | What it decides |
|---|---|
| `parseSpec` (`spec.ts:71-135`) | Vocabulary category (15 noun groups → `CRAFT_TO_TOKEN` → game category), colour, finish, style. Unknown words are listed in `unknown`. |
| `matchRefs` (`refCraft.ts:275`) | Library body, swaps, decorations, leftover words |
| Planner `kind` / `tokenHint` / `sensitive` / `sizeAdjust` | Self-reported by the model in the plan JSON |
| `classifyKind` | Design B only, for per-kind preferences |
| `gameplay_intent.requested` | Whether the player asked for a mechanical function (C.8) |
| `FUNCTION_WORDS` | Whether the library path needs the model |
| `promptParts` / `unknownsOf` (`lexicon.ts`, `refCraft.ts:396`) | Main noun, known/unknown words; used by design A questions and design B unknown words |

Game category resolution (`src/llm.ts:651-654`): with prefs, the planner's `kind`; else `CRAFT_TO_TOKEN[spec.category] ?? plan.tokenHint ?? 'utensils'` (`:483-495`).

### C.11 Token limits, temperatures and resource costs

| Resource | Value | Where |
|---|---|---|
| Craft Token | 20 coins; 3 per day (`TOKENS_PER_DAY`), 2 per quest run | `src/llm.ts:275-276`, `App.tsx:715` |
| Adjust in the workshop | 12 coins (`ADJUST_PRICE`); refunded if the rework fails or the player leaves | `CraftModal.tsx:74`, `:552-554`, `:894` |
| Mitchy's Recraft | 12 coins (`RECRAFT_PRICE`); 3 reworks per item on quest links, else 1 | `App.tsx:395`, `:5584-5587` |
| Prompt length | 80 characters | `CraftModal.tsx:71` |
| Proxy `max_tokens` cap | `LLM_MAX_TOKENS` or 2000 (default 256 when missing) | `functions/api/chat/completions.ts:39-42`, `:86-88` |
| Request body | ≤ 512 KiB | same, `:42` |
| Personal-link budgets | `CRAFTS = 6`, `RECRAFTS_PER_ITEM = 3`, `CALLS_PER_CRAFT = 30`, `TALK_CALLS = 40` | `functions/api/session.ts:42-45` |
| Open links | `LLM_OPEN_DAILY_LIMIT` or 300 calls per day, shared | `session.ts:339-389` |
| Calls per typical craft | ⚠️ inferred: planner path = readPrompt + plan (+1 re-plan) + describe = **3–4**; library ship/can = readPrompt **+ 0–2** | from the flow in B |
| Prompt caching | none (`cache_control` exists in the types, `llmClient.ts:81-83`, but is unused) | |

### C.12 Instruction priorities and contradictions (✅ observed in code; ⚠️ effects inferred)

1. **Priority order in the planner prompt:** screening (fit, sensitive, size, kind) → aspect ratio → silhouette first → composition → region schema → paint order → relations → details for abstract traits → name → face → JSON shape. Appended player text says "follow these", but has no stated precedence over the base rules. E.g. surprise −1 ("Do NOT add any element… not ask for") explicitly overrides the base allowance of "1-2 small inferred details".
2. **The category vocabulary differs between the system and user messages.** The system prompt lists 6 token categories (`plant, pets, clothing, vehicle, food, utensils`). The user message sends `parseSpec`'s vocabulary category (e.g. `creature`, `tool`, `gem`, `misc`). 🔁 `parseSpec("a lantern").category` is `tool`, `"a dragon"` → `creature`, `"a hammer"` → `weapon`, `"a lucky charm"` → `misc`; "a lantern" sent as `tool` gives `sizeClass medium` because `tool` is not a key of `CATEGORY_SIZE_DEFAULT`, while a utensil would default to `small`.
3. **"0..1 bounds" is asked for but not enforced.** The prompt and the retry guidance say "cx/cy/width/height all in 0..1". `isStructurallyValidRegion` only checks that the values are finite (width and height > 0). Out-of-range shapes silently clip when rendered.
4. **`fit` / `tokenHint` are requested but gate nothing** (`src/llm.ts:596-600`).
5. **Retry guidance is shadowed.** `planRetryGuidance` tests `/no regions/` first, so the error `'no regions survived budget trimming'` gets " You must include at least one region." and the intended " Provide more than one region…" text is never returned (🔁 G.7).
6. **Size words.** `resolveStyle` computes a `SIZE_SCALE` (tiny 0.5 … giant 1.9) that is not applied. Size comes only from the planner's `sizeAdjust`, a design A size answer, or `readPrompt.size` on the library path.
7. **The SVG call asks for 4000 tokens**, but the proxy caps everything at 2000 by default, so ⚠️ long SVGs may be truncated in production and the JSON parse then fails.
8. **Design B detail and colour preferences never reach the LLM.** They are applied in code (density multiplier, palette shift). Only "surprise" changes the prompt and temperature.
9. **The "sensitive" flag is fail-open.** An unreadable plan returns `sensitive:false`, so only the local list holds reliably (comment at `src/llm.ts:564-567`).

---

## D · User interaction

### D.1 Entry points and controls

| Entry | Code |
|---|---|
| Buy a Craft Token in the shop ("Buy Crafting Token", 20 coins). The workshop opens at once. | `App.tsx:5647-5648`, `:8827` |
| Use a token from the inventory | `ownedAction`, `App.tsx:5845-5847` |
| Mitchy's dialog `['Talk','Recraft','Sell Items']` → "Recraft (12 Gold)" → `RecraftSheet` | `App.tsx:3279`, `:8296-8378`, `startRecraft` `:5562-5580` |
| `/test` link: free variant tokens "Craft Token · Variant 1" (pre) and "Variant 2" (post) | `src/llm.ts:298-311` |

In the panel (`CraftModal.tsx`):
- **Enter** submits. The button reads "Craft it!", or "Send" while Mitchy is busy; typing while busy chats with her (`mitchyChat`, `:714-719`).
- **↑/↓ + Enter** pick a reply option while the input is empty (`:1009-1028`).
- **Esc / ✕ / ←** open "Leave the workshop?" with [F] leave · [Esc] stay (`:910-929`, `:1355-1367`). During questions or rating tags, Esc skips instead (`:668-682`).
- A bookmark toggles the chat history.

### D.2 UI states

`type Phase = 'input' | 'working' | 'choosing' | 'clarifying' | 'offline' | 'failed' | 'success' | 'folded'` (`CraftModal.tsx:81`).

| Phase | What the player sees (exact strings) |
|---|---|
| input | Greeting: "Welcome to the workshop! Tell me what you want and what it should do. Anything you like." (`:262`). On a recraft: "Let's rework your ${name}! Tell me the new prompt and I'll craft it again. (Rework n of m)" (`:254-255`). Placeholder: "Describe what you'd like to craft …" |
| clarifying (design A) | "Ooh, let me think about that for a second." (`:419`), then "Ooh, before I start I have one quick question / two quick questions / a few quick questions so it turns out the way you imagine." (`:443`). Answer chips, with "You decide". After the last answer: "Lovely. Here is what I will make. Click any answer to change it, and press Craft it whenever you are ready." (`:596`) plus the "Here is my plan" panel and "Skip with Esc" (`CraftClarify.tsx:36-37`). |
| choosing (`/3`) | "Ooh, that's a lot of wonderful ideas for one little token. I see two ways to build it, or I can follow my own hunch:" (`:411`) with "A: name", "B: name", "Surprise me!" |
| working | Mitchy's LLM busy line (`getMitchyLine`, `:368`). New design: a `Blueprint` card with "sketching the blueprint…", "adjusting…", "something is taking shape…", "drawing line N", "almost done ✦" and a percentage (`src/ui/Blueprint.tsx:19-27`). Old design (`/alt`): `STAGE_TEXT` 'sketching a reference…', 'drawing…', 'hmm, adjusting…', 'thinking it over…' (`:143-148`). Placeholder: "Chat with Mitchy while she works …" |
| success | Result card: name, "“funcDesc”", kind tag, "made with: …" (`:167-193`). Status: "There it is. First impression?" (design B, `:497`), "There it is. What do you think?" (design A, `:500`), default "Here you go: ${name}! Want to hold it, or keep it in your inventory?" (`:1104`). Notes may follow: typo fixes `(I read "x" as y.)` (`:485`), `UNTRAINED_NOTE`, `missingAssetNote`, the surprise note, unknown words (`:509-522`). |
| options | "Equip it." · "Into my inventory." (quest vehicle step: "Place it on the water.") · design B: "Tune future crafts →" · "Adjust the design (12 coins)" (after tuning: "Adjust it with these (12 coins)") |
| adjusting | "Sure! What should I change? Tell me in a few words." (`:875`) → "Adjust it (12 coins)" / "Never mind, keep this one." The new prompt is `${old}, but ${change}` (`:358`). |
| failed | Mitchy's `reply` (policy or sensitive refusal), with the prompt pre-filled again (`:557-563`) |
| folded | "Equipped to your hand." / "Tucked into your inventory." (`:842`), then an LLM "all done" line and "Leave the workshop." (`:1005`) |
| leave dialog | `leaveText` (`:1157-1165`), e.g. "Mitchy is still building. Your unused token stays safe in your inventory." |

### D.3 Design A (pre-clarification) vs design B (post-feedback)

**Both designs are still present.**

| | Design A, "pre" (`clarify`) | Design B, "post" (`feedback`) |
|---|---|---|
| Before crafting | Up to a few **local** questions (`clarifyPrompt`/`localClarify`, `src/llm.ts:1144-1221`): **Size** (if not named, "How big should it be?"), **Colour** (if not named, "What colour should it be?", 10 hex options), **Surprise** (always, "Should I add a little surprise?"), and per **unknown word** ("I don't know "w" — did you mean x? …"). The LLM's only part is `readPrompt`. | Nothing: crafts at once |
| Into the generator | `CraftClarify {guidance, size, finish, mood, colour, surprise, dropDetails, replace, rewrite, themeSurprise}` (`CraftModal.tsx:603-626`), for this craft only | `prefs: true`. Saved preferences: detail (density 1×/2×/3×), colour (pastel/vivid shift), surprise (temperature 0.4/0.7/0.95 + prompt text), unknown words (keep/drop). Scope: session > kind > all (`prefs.ts:154-157`), stored at `storeKey('asciia-craft-prefs')` (`:71`). |
| After crafting | `RatingPanel` 1500 ms after the result: "How did this craft turn out?", tags "What did you like?" / "What didn't work for you?", "+ Add your own tag" (≤ 30 characters), "n / 3 selected", "Done" (`CraftClarify.tsx:87-206`) | `FeedbackVote`: like / not quite, optional reasons (≤ 3), "+ Add one-sentence comment" (≤ 120 characters), then optional **Tune future crafts** (`TuneQuestions`: Detail, Colour, Surprise, Unknown words, Scope) → "Preferences saved" (`CraftFeedback.tsx:45-434`) |
| Effect of ratings and votes | **None on generation**; logged only | Votes **none**; tuning answers change **future** crafts |

**Selection:**
- `CRAFT_CLARIFY = LINK==='1'`, `CRAFT_FEEDBACK = LINK==='2'`, `CRAFT_CHOICES = LINK==='3'` (`App.tsx:1432-1434`). Link parsing is at `src/link.ts:16-18`; the review build is forced to `'1'`.
- In the quest, the order overrides the link (`App.tsx:8145-8147`, `src/quest/quests.ts:21-25`): `/1` runs **A then B**, `/2` **B then A**, `/test` A then B. Variant tokens force their design.

Other variants:
- `/0`: normal workshop with the reference library.
- `/3`: two-concept preflight plus the library.
- `/4`: AI SVG drawing.

### D.4 Loading, success and failure

- Loading has no streaming. Lines arrive all at once after the render (`onLine` hooks are kept for the UI).
- There is **no visible failure** for technical errors: the player always gets an item, possibly a fallback with `missingAssetNote`.
- Visible failures are only **policy** and **sensitive** refusals, plus coin or rework limits before crafting.

---

## E · Error handling and limitations

### E.1 Origin legend

Each row says whether the case is ✅ in the code, 🔁 reproduced, ⚠️ inferred, or 🕰 documented.

### E.2 Input errors

| Error | Trigger / cause | Exact message | Handling | Player feedback | Resulting state |
|---|---|---|---|---|---|
| Blocked content ✅🔁 | Prompt contains a blocked token or phrase (C.6) | "I'd rather not make that one. Try something else — a plant, a tool, a creature, anything that fits the island." (`policy.ts:67-68`) | `craftItem` returns `{ok:false}` before any call | Mitchy says it; the prompt is pre-filled again | Phase `failed`; token not spent |
| Model flags sensitive ✅ | `plan.sensitive === true` | "let's keep it cozy in my shop... i won't craft that one. try something friendlier?" (`src/llm.ts:634`) | No suggestions | Same | Same |
| Prompt too long ✅ | More than 80 characters | – (input `maxLength`, counter turns `full`) | Truncated at input | Counter `80/80` | – |
| Typos / unreadable words ✅ | Misspelt or unknown words | "(I read "x" as y.)" (`CraftModal.tsx:485`); design A: unknown-word question (`src/llm.ts:1060-1096`) | `readPrompt` fix; local fixer if the LLM is slow | Note in the chat | Crafts from the fixed prompt; the `prompt:` tag keeps the typed text |
| No coins / no reworks ✅ | Recraft or adjust without enough coins, or reworks used up | "hmm, a recraft costs ${RECRAFT_PRICE} coins. u don't have enough yet." · "the ${item.name} has had all its reworks, sorry! it stays as it is." · "That was the last rework for this one." (`App.tsx:5562-5580`, `CraftModal.tsx:481`) | Blocked before crafting | Toast / Mitchy line | Unchanged |
| Ambiguous request ⚠️ | Many competing features | `/3` only: two concepts + "Surprise me!" (C.9); elsewhere none | The planner decides; budget trimming drops low-importance regions | – | Possibly a sprite missing details (E.4) |

### E.3 Invalid LLM responses and parsing

| Error | Exact `issue` / error | Handling | Player-facing |
|---|---|---|---|
| Reply has no `regions` ✅🔁 | `` the reply had no regions list (keys: …) `` (`spriteGen.ts:355-361`) | Empty plan → validation fails with `'no regions in plan: …'` → re-plan → rescue | Nothing, unless it ends in the template (E.7) |
| Regions without bounds ✅ | `` none of its ${n} regions had bounds `` | same | same |
| Empty regions list ✅ | `'the reply had an empty regions list'` | same | same |
| Not JSON ✅🔁 | `` the reply was not readable JSON (${msg.slice(0, 80)}) `` (`:385`) | same | same |
| Empty completion ✅ | `'LLM returned no content.'` (`llmClient.ts:197`) | Plain Error → treated as "not readable JSON" | same |
| `readPrompt` bad or slow ✅ | rejected `fixed`, or the 2500 ms timeout | local reading (`via:'local'`) | none |
| Description empty ✅ | `'empty description'` | `mockCraftDescribe` | Generic description text |
| Library choice invalid ✅ | `parseRefChoice` / `choiceToMatch` reject unknown ids; `mainFitsBody` rejects a wrong body | Returns `null` → the shape planner runs; `logRefCraft(…,'planner')` | none |
| Colour call fails ✅ | – | Base colour words kept | `` My colour helper didn't answer, so ${joined}. `` (`colours.ts:159`) |
| SVG invalid (`/4`) ✅ | 0 or more than 200 shapes, more than 24 000 characters, coverage below 0.03 | Falls through to the shape planner | none |

### E.4 Schema, primitive and spatial validation (`spriteValidate.ts`)

| Check | Exact text | Kind | Correction |
|---|---|---|---|
| No regions | `'no regions in plan'` (`:436`) | error | re-plan, then rescue |
| Invalid region (primitive, role, importance 1–5 integer, material preset or hex `/^#(?:[0-9a-f]{6}\|[0-9a-f]{3})$/i`, finite bounds with width and height > 0, finite rotation and extras) | `` structurally invalid region: ${JSON.stringify(r).slice(0, 120)} `` (`:439`) | error | re-plan. A lenient rescue filters the bad regions out (`spritePipeline.ts:157`). |
| Too many regions | `` dropped ${n} low-importance ${label} region(s) over the ${cap} cap `` (`:335`) | warning | keeps the top 8 major / 12 detail regions by importance |
| Nothing left after trim | `'no regions survived budget trimming'` (`:447`) | error | re-plan |
| Dangling relation | `` dropped ${n} relation(s) referencing a trimmed/unknown region `` (`:456`) | warning | relation removed |
| Relation too far | `` skipped '${subject}' ${relation} '${object}': gap ${n} exceeds cap 3 `` (`:417`) | warning | not moved |
| Relation applied | `` nudged '${subject}' to touch '${object}' (${relation}) `` (`:424`) | warning (log) | subject moved, clamped to the canvas (🔁 F.1) |
| Sprite empty | `'empty'` | error | re-plan / rescue |
| Size band | `` too narrow (${width} < ${minW}) `` · `` width ${width} below ${sizeClass} minimum ${bandMinW} `` · `` width ${width} over ${sizeClass} maximum ${maxW} `` · `` too tall (${n} > ${maxH}) `` | error | re-plan / rescue |
| Character | `` illegal character "${ch}" `` · `` "${ch}" (${hex}) is a ${label} character — not guaranteed single-width in a monospace font `` | error | re-plan / rescue |
| Sparse | `` too sparse (${pct}% < 25%) `` | error | re-plan / rescue |
| First / last line empty | `'first line is empty'` / `'last line is empty'` | error | ⚠️ effectively unreachable after `cropBlankEdges` |
| Unused colour keys | – | – | `sanitizeColors` maps them to `'.'`; if nothing is left, the sprite goes mono |

**Not validated** (⚠️ potential mismatches):
- bounds outside 0..1;
- overlap or occlusion: a later region can fully hide an earlier one (🔁 in a test plan for "a pirate ship" rendered during this analysis, an illustrative plan through the real renderer, the later-painted sail covered the whole mast except one cell);
- whether the silhouette resembles the request;
- whether the colours match the words. Colours come only from the model's material and hex choices; the player's colour word is applied only to `item.color` (`resolveStyle`).

### E.5 API, network, timeouts, rate limits and budgets

| Error | Trigger | Exact text | Client handling |
|---|---|---|---|
| Timeout ✅ | No answer in 15 s | `AiServiceError('timeout', null, 'no answer within 15 seconds')` (`llmClient.ts:172`) | Optional fallback-model retry; then in `craftFixed`: `fallbackCraft(…, 'AI unreachable (timeout)')` |
| Network ✅🔁 | fetch fails | `failure:'network'` (e.g. detail "Failed to parse URL from /api/chat/completions" 🔁 when run outside a browser) | `readPrompt` → local; planner → `fallbackCraft` |
| HTTP 401/403 ✅ | locked or auth | `failure:'auth'` | same |
| HTTP 429 ✅ | rate or budget | `failure:'busy'`, **or** `AiBudgetError` if the body has `budget` (`llmClient.ts:184-187`) | `AiBudgetError` is a plain Error: the planner treats it as "not readable JSON (AI budget: …)" → re-plan → rescue → ⚠️ the template. An `asciia-ai-budget` event is logged (`quest/runlog.ts:139`). |
| HTTP ≥ 500 ✅ | server | `failure:'server'` | as for timeout |
| Other 4xx ✅ | e.g. model not allowed | `failure:'setup'` | as for timeout |
| LLM disabled ✅ | no key in dev, or `VITE_LLM_DISABLED=1` | `'LLM not configured (no VITE_LLM_API_KEY / VITE_LLM_DISABLED=1).'` (`llmClient.ts:212`) | `craftFixed` → `fallbackCraft(…, 'offline')` |
| Proxy errors ✅ | `functions/api/chat/completions.ts` | `500 'the API key secret (asciia-bay-crafting) is not configured'` · `403 'origin not allowed'` · `413 'request too large'` · `400 'invalid JSON'` · `400 'expected { model, messages }'` · ``400 `model not allowed: ${model}` `` | Mapped to auth / setup / server as above |
| Worker lock ✅ | no cookie or key | `401 {"error":"locked"}` (`worker/index.ts:136-151`) | auth |
| Budgets ✅ | `gateLlm` (`session.ts:337-389`) | `429 {error:'daily limit reached', budget:true}` · `'talk budget used up'` · `'too many calls for one craft'` · `'no crafts left'` · `'recraft without an item'` · `'no recrafts left for this item'` · `403 {error: <run state>, budget:true}` | `AiBudgetError` → quiet fallback (🕰 `docs/character-sprite-parts/Deploy-Cloudflare.md:155-159`: "crafting then continues offline") |

### E.6 The "AI unavailable" popup is unreachable (✅)

`AiDownPopup.tsx` has these titles:
- "Loading problem", "No internet connection", "Connection problem", "Loading is taking too long";
- "Access problem", "System is busy", "Temporary system problem", "System setup problem".

It also has a 2-minute auto-retry (`AI_RETRY_MS`, `:10`) and "It still doesn’t work, so please tell your host." (with a typographic apostrophe)

But `CraftResult.aiDown` is never set:
- `craftFixed` turns every `AiServiceError` into `fallbackCraft` (`src/llm.ts:731-738`);
- `planCraft` rethrows `AiServiceError` only up to `craftFixed`.

So the popup never opens from crafting (the only consumer is `CraftModal.tsx:394`). The comment in `llmClient.ts:107-111`, which says the workshop shows the popup "instead of quietly falling back", is outdated.

### E.7 The fallback chain and its player feedback

| Rescue level | Condition | `CraftLog` | Player note |
|---|---|---|---|
| 0 | Level-0 plan renders | `fallbackLevel:0` | `UNTRAINED_NOTE` if no library body matches the words: "I haven't crafted one of these before, so this is a first try. I still need more training for things like this." (`src/llm.ts:982`, applied at `:728`) |
| 1 | Re-plan renders | `fallbackLevel:1, retried:true` | same |
| salvaged | A lenient render of the AI's own plan | `rescue:'salvaged'` | `UNTRAINED_NOTE` |
| template | `templatePlan` stand-in | `rescue:'template'` → `craftFixed` calls `fallbackCraft` | `missingAssetNote`: `` I don't have a pattern for "${word}" yet, so this is my simple first try. I've noted it so it can be improved in a next patch! `` (`fallbackCraft.ts:38-39`) |
| fallbackCraft | template, exception, offline or budget | dispatches `asciia-fallback` (logged `fallback_used`/`fallback_reason`, 🕰 `docs/QuestFlow.md:119-120`) | Library body without a model when one fits; else the template for the category (`fallbackSubject`); `missingAssetNote` |

🔁 Reproduced (G.7): a model that answers `{"name":"x"}` twice leads to:
- attempts `no regions in plan: the reply had no regions list (keys: name)`, twice;
- `rescue:'template'`;
- a 12-row template sprite.

With `neverFail:false`, the result is `sprite:null, fallbackLevel:2`. That configuration is no longer used by the app.

### E.8 Known limitations (✅ code, ⚠️ effect inferred)

- **Occlusion is not checked.** Paint order can hide defining parts. 🔁 In a test render (see E.4), the sail covered almost the whole mast.
- **Colour words are not enforced on the planner path.** The model chooses hexes per region; only the whole-item `color` follows the word.
- **Size is coarse.** There are three bands, and the vehicle default is `medium`, all else `small`. A non-game category (`tool`, `creature`…) gets `medium` (C.12 #2).
- **Library-only categories.** Boats, cans, pets and named bodies always use the library. Details the library cannot draw become LLM detail regions or are dropped ("undrawable").
- **One re-plan only.** Afterwards the rescue may give a sprite that only roughly matches.
- **The proxy caps `max_tokens` at 2000**, but the SVG call asks for 4000 (C.12 #7).
- **No streaming, no prompt caching**: every craft makes 2–4 sequential calls (⚠️ latency adds up).
- **Moods are unreachable**; `clarifyCraft` and `suggestAlternatives` are dead.
- **Settings entry missing.** "Settings → Crafting preferences" is only rendered when `CRAFT_FEEDBACK` (`/2`), although design B also runs on `/1` and `/test` (`App.tsx:7921-7931`, `CraftModal.tsx:1223`).

### E.9 Historical errors and doc ↔ code mismatches (🕰)

- In the git history the clone allows (shallow, from 2026-11-10), crafting files changed in 8 commits, all UI or design: `9a84ca7, 9a922c1, 05ab9c6, 23e8fe0, 2c302c3, 6b859a1, cea2220, 038d6db`. None describes a generation bug. Comments in the code record earlier failures:
  - `maxTokens` was raised from 700 to 1000 to 1500, because detail-heavy plans were "truncating mid-JSON and surviving neither attempt of the retry" (`spriteGen.ts:337-346`).
  - The plan is unwrapped from `{plan|sprite|craft|item}` because the model was "seen" to wrap it (`:349-353`).
- `docs/character-sprite-parts/Deploy-Cloudflare.md:185-187`: "`LLM_API_KEY is not configured`" (older secret name) and "`model not allowed`" as setup errors.
- Mismatches:
  - `CraftModal.tsx:27-28`, `docs/CraftFeedback.md:71-77` and `src/llm.ts:1031-1033` say design A asks a mood plus one AI question. The code asks Size, Colour, Surprise and unknown words, all local.
  - `docs/CraftFeedback.md` still lists an "interpretation" preference, which was removed (`prefs.ts:24-25`), and describes `/2` as the only preferences link.
  - The `spec.ts` header describes a sprite "cache key" that does not exist.
  - The `spriteValidate.ts:193` comment mentions an overlap check and `normalizePlan` that do not exist.

---

## F · Complete crafting examples

Two examples, because the live game uses two different routes for typical prompts.

**What is real and what is illustrative:**
- **No real LLM response was obtainable.** This environment has no API key, and the repository stores no logged raw replies. Live replies go to the production D1 database, which was deliberately not accessed.
- Every **LLM reply below is illustrative** (hand-written to the schema, marked ⚠️ ILLUSTRATIVE).
- Everything else (the assembled request, parsing, validation, warnings, the glyph output, palette, scale and function parsing) is the **real output of the repository's own modules**, run locally on that reply (🔁).

### F.1 Shape-planner route: "a magical strawberry" (design B, link `/2`, no saved preferences)

**1. Intention and materials.** The player wants a magical strawberry. There is no material picker; materials are chosen by the model per region.

**2. Player input:** `a magical strawberry`

**3. Preprocessing** (🔁):

| Step | Output |
|---|---|
| `checkPolicy` | `{"allowed":true}` |
| `readPrompt` (LLM unreachable here) | local fallback: `{"fixed":"a magical strawberry","size":null,"colours":[],"details":[],"style":null,"fixes":[],"via":"local"}` |
| `matchRefs` | no library body (`body: null`), so on `/2` the planner route is used |
| `parseSpec` | `{"raw":"a magical strawberry","category":"food","base":"strawberry","shape":[],"size":"medium","unknown":[],"style":"magic"}` |

**4. Complete assembled LLM request** (🔁 captured from the real `planCraft` call):

```json
{
  "model": "<MODELS.fast, default google/gemini-2.5-flash-lite>",
  "messages": [
    { "role": "system", "content": "<the exact 10 315-character text in §C.3; no prefs text, because no preferences are saved>" },
    { "role": "user", "content": "Token category: food. Request: \"a magical strawberry\"." }
  ],
  "temperature": 0.7,
  "max_tokens": 1500,
  "response_format": { "type": "json_object" }
}
```
The `thinking` field is dropped for non-Anthropic models (`llmClient.ts:157-168`). The request goes to `POST /api/chat/completions` with the `X-Test-Key` / `X-Craft-Id` headers on personal links.

**5. Raw LLM response.** ⚠️ ILLUSTRATIVE, hand-written to the schema:
```json
{
  "fit": true,
  "tokenHint": "food",
  "sensitive": false,
  "sizeAdjust": "default",
  "kind": "food",
  "width": 1.3,
  "height": 1,
  "name": "Starberry",
  "parts": [
    "berry",
    "leaf crown",
    "stem"
  ],
  "regions": [
    {
      "id": "berry",
      "primitive": "blob",
      "bounds": {
        "cx": 0.5,
        "cy": 0.6,
        "width": 0.6,
        "height": 0.65
      },
      "material": "#c94a3c",
      "role": "body",
      "importance": 5
    },
    {
      "id": "leaf_l",
      "primitive": "triangle",
      "bounds": {
        "cx": 0.4,
        "cy": 0.25,
        "width": 0.22,
        "height": 0.2,
        "rotation": -30
      },
      "material": "leaf",
      "role": "attachment",
      "importance": 4
    },
    {
      "id": "leaf_r",
      "primitive": "triangle",
      "bounds": {
        "cx": 0.6,
        "cy": 0.25,
        "width": 0.22,
        "height": 0.2,
        "rotation": 30
      },
      "material": "leaf",
      "role": "attachment",
      "importance": 4
    },
    {
      "id": "stem",
      "primitive": "line",
      "bounds": {
        "cx": 0.5,
        "cy": 0.12,
        "width": 0.02,
        "height": 0.14
      },
      "material": "leaf",
      "role": "detail",
      "importance": 2
    },
    {
      "id": "seeds",
      "primitive": "point",
      "bounds": {
        "cx": 0.45,
        "cy": 0.62,
        "width": 0.04,
        "height": 0.04
      },
      "material": "#e6c84f",
      "role": "detail",
      "importance": 2
    },
    {
      "id": "sparkle_1",
      "primitive": "point",
      "bounds": {
        "cx": 0.12,
        "cy": 0.3,
        "width": 0.05,
        "height": 0.05
      },
      "material": "#e6c84f",
      "role": "accent",
      "importance": 3
    },
    {
      "id": "sparkle_2",
      "primitive": "point",
      "bounds": {
        "cx": 0.9,
        "cy": 0.5,
        "width": 0.05,
        "height": 0.05
      },
      "material": "#e6c84f",
      "role": "accent",
      "importance": 3
    }
  ],
  "relations": [
    {
      "subject": "leaf_l",
      "relation": "attached_to",
      "object": "berry"
    },
    {
      "subject": "leaf_r",
      "relation": "attached_to",
      "object": "berry"
    },
    {
      "subject": "stem",
      "relation": "extends_from",
      "object": "leaf_l"
    }
  ]
}
```

**6. Parsed structured output** (🔁 `planCraft` result):
- `sizeClass: "small"` (food defaults to small; `sizeAdjust` is `default`);
- `name: "Starberry"`, `kind: "food"`;
- the 7 regions kept unchanged, with the same ids and defaults filled;
- the 3 relations kept.

**7. Validation and correction** (🔁):
- `validateRegionPlan` → `{"ok":true,"warnings":[]}` (no trimming; 3 major regions, 4 detail regions).
- Canvas: small band × 2 gives a minimum width of 10. The final sprite is **7 rows × 10 columns**, at scale **0.5** on screen.
- `CraftLog`: `{"prompt":"a magical strawberry","category":"food","sizeClass":"small","parts":["berry","leaf crown","stem"],"retried":false,"fallbackLevel":0}`
- No retry, no rescue.

**8. Final glyph representation** (🔁 real renderer output). Glyph rows, with `|` marking the edges:
```text
|     =    |
|          |
| ·  ¬†‡   |
|  %%†††‡  |
|  %†·+†¬ ·|
|  †††+:¬  |
|    †:¬   |
```
Colour-key grid (`.` = no colour) and palette:
```text
.....a....
..........
.b..cde...
..ffeeee..
..febeeg.b
..eeeegg..
....egg...

palette: {"a":"#75b15e","b":"#ecd989","c":"#537c44","d":"#75b15e","e":"#dd887e","f":"#eebcb6","g":"#9a6059"}
```
Observations:
- The small band leaves little room. The two leaves and the stem read as a few glyphs; one sparkle (`·` at the right) sits outside the berry.
- One sparkle at the left and the seed point are visible.
- Row 2 is empty, between the stem and the leaves.

**9. Description and function.** `craftDescribe` is another LLM call. ⚠️ ILLUSTRATIVE reply:
`{"description":"A plump strawberry that glimmers with a faint inner light.","tags":["magical","sweet","glowing"],"narrative_function":"It twinkles softly whenever you hold it up to the light.","gameplay_intent":{"requested":false,"requestedEffect":null,"requestedTarget":null},"modifiers":{"radius_tiles":0,"growMs_modifier":0,"water_retention_multiplier":1,"yield_bonus":0},"behavior":null}`

🔁 `parseItemFunction` with `requested:false` gives:
`{"narrative":"It twinkles softly whenever you hold it up to the light.","modifiers":{"radiusTiles":0,"growMsModifier":0,"waterRetentionMult":1,"yieldBonus":0}}`
The intent gate leaves the item purely cosmetic.

**10. Resulting item** (✅ from `craftFixed` + `buildCraftedItem`):

| Field | Value |
|---|---|
| `category` | `food` (`CRAFT_TO_TOKEN['food']`) |
| `equip` | `{mode:'hold'}` |
| `name` | "Starberry" |
| `funcDesc` | the narrative line |
| `sprite` / `palette` / `colors` | as above |
| `scale` | 0.5 |
| `tags` | `[…describe tags, "prompt: a magical strawberry"]` |
| `textureModifier` | `'matte'` (no finish word) |
| `note` | `UNTRAINED_NOTE`, since no library body matches |

**11. Player-facing feedback** (✅ strings):
1. While working: the Blueprint card ("sketching the blueprint…" … "almost done ✦").
2. Then: "There it is. First impression?" plus "I haven't crafted one of these before, so this is a first try. I still need more training for things like this."
3. The like / not quite vote.
4. Options: "Equip it." · "Into my inventory." · "Tune future crafts →" · "Adjust the design (12 coins)".
5. On "Into my inventory.": "Tucked into your inventory."

### F.2 Library route: "a pirate ship" (any link: boats always use the library)

1. Input `a pirate ship`. `checkPolicy` allows it.
2. `matchRefs` (🔁): first match `boat-pixel-sailboat`, category `boat`, `leftover: []`, `needsModel: false`, `isAlwaysRef: true`.
3. `shapeShip` (🔁) switches to the body **`boat-pirate-ship`**, with `needsModel: false`. So **no model call** happens for the picture or the text; the only LLM call is `readPrompt`.
4. There are no colour phrases, so there is no colour call.
5. `buildFromMatch` bakes the reference art (`src/data/refs/boat-pirate-ship/`) at medium: 520 signs, 13 ch wide on screen. ⚠️ The bake needs a browser canvas and was not re-run here. 🕰 Real game outputs of this prompt are recorded in `design/crafting-specs/shared/craft/werte.md`:

   | Variant | Grid | Glyphs |
   |---|---|---|
   | Design B standard | 82 × 40 | 1700 |
   | Design A Large/Blue | 88 × 44 | 2056 |
   | Design B "Less detail" | 54 × 27 | 766 |

   The SVG/PNG files are in the same folder.
6. Text without a model (🔁 `refDescription`): `{"description":"A wooden pirate ship with patched sails and a skull flying on the mainsail.","tags":["pirate","ship","jolly roger","skull","sails"]}`. The function is neutral and its narrative empty, so `funcDesc` falls back to `buildCraftedItem`'s "sail it out onto the ocean.".
7. Item fields:
   - `category: vehicle`;
   - `equip {mode:'vehicle', speedMult:0.7, float:true}` (a ship from the library always floats, `src/llm.ts:957-958`);
   - `refId: "boat-pirate-ship"`;
   - name "Pirate ship" (the prompt head without its article).
8. Feedback: on equip, "you can sail onto the water now!".

### F.3 Reproduced failure path (🔁): "a lantern" with a broken model

Stub model reply `{"name":"x"}`:
1. Plan `issue`: `the reply had no regions list (keys: name)`.
2. Re-plan request (exact user message):
   `Token category: utensils. Request: "a lantern\n\nYour previous attempt failed: no regions in plan: the reply had no regions list (keys: name). You must include at least one region. Fix exactly that.".`
3. Second failure → `rescue:'template'`, a 12 × 18 template sprite.
4. In the app, `craftFixed` then calls `fallbackCraft` → `missingAssetNote`.

---

## G · Technical reference

### G.1 Key functions

| Function | File:line | Purpose |
|---|---|---|
| `craftItem` | `src/llm.ts:512` | Entry: policy, clarify rewrites, readPrompt, design B unknowns, `craftFixed`, catch → `fallbackCraft` |
| `craftFixed` | `src/llm.ts:563` | Route selection (library → SVG → planner), item build |
| `craftWithRefs` | `src/llm.ts:851` | Library route |
| `craftDrawn` | `src/llm.ts:804` | SVG route |
| `fallbackCraft` | `src/llm.ts:746-799` | Never-fail item |
| `craftDescribe` / `mockCraftDescribe` | `src/llm.ts:1561` / `:1553` | Description and function |
| `buildCraftedItem` | `src/llm.ts:425` | Item shell, equip, template sprite |
| `inferCategory` / `CRAFT_TO_TOKEN` | `src/llm.ts:493` / `:483` | Vocabulary category → game category |
| `clarifyPrompt` / `localClarify` | `src/llm.ts:1144` / `:1174` | Design A questions |
| `preflightCraft` | `src/llm.ts:1288` | `/3` concepts |
| `readPrompt` | `src/craft/readPrompt.ts` | Prompt reading |
| `checkPolicy` | `src/craft/policy.ts:70` | Content policy |
| `parseSpec` | `src/craft/spec.ts:71` | Keyword spec |
| `planPrompt` / `planCraft` | `src/craft/spriteGen.ts:71` / `:318` | Planner prompt and call |
| `planAndRender` / `renderPlan` / `templatePlan` | `src/craft/spritePipeline.ts:142` / `:277` / `:73` | Pipeline |
| `validateRegionPlan` / `resolveCanvasSize` / `resolveRegions` / `applyRelationAdjustments` / `validateSpriteCandidate` / `sanitizeColors` | `src/craft/spriteValidate.ts:435` / `:257` / `:297` / `:375` / `:112` / `:71` | Validation and layout |
| `renderRegions` | `src/craft/glyphRender.ts` | Rasteriser |
| `matchRefs` / `shapeShip` / `buildFromMatch` / `bakeImage` | `src/craft/refCraft.ts:275` / `:658` / `:839` / `:883` | Library |
| `parseItemFunction` | `src/craft/functions.ts:102` | Function parse and intent gate |
| `chat` / `chatOnce` / `chatJSON` | `src/llmClient.ts:211` / `:142` / `:333` | Client |
| `gateLlm` | `functions/api/session.ts:339` | Budgets |
| `consumeCraft` | `src/App.tsx:5678` | Inventory integration |

### G.2 Data structures (TypeScript, abridged from source)

```ts
// src/craft/spriteConfig.ts:140-255
type ShapePrimitive = 'rectangle'|'rounded_rectangle'|'circle'|'ellipse'|'triangle'|'trapezoid'
  |'diamond'|'semicircle'|'arc'|'line'|'point'|'blob';
type RegionRole = 'body'|'attachment'|'detail'|'accent';
interface NormBounds { cx: number; cy: number; width: number; height: number; rotation?: number } // 0..1, centre-based
interface PrimitiveParams { cornerRadius?: number; topWidth?: number; bottomWidth?: number; startAngle?: number; endAngle?: number }
interface RegionSpec extends PrimitiveParams { id: string; primitive: ShapePrimitive; bounds: NormBounds;
  material: MaterialName | string; role: RegionRole; importance: 1|2|3|4|5 }
type SpatialRelation = 'attached_to'|'extends_from'|'centered_on';
interface ShapeRelation { subject: string; relation: SpatialRelation; object: string }
interface FaceMark { x: number; y: number; glyph: '·'|'ω'|'°'|'_' }
interface CraftPlan { fit: boolean; tokenHint?: string; kind?: string; sensitive: boolean;
  sizeAdjust: 'smaller'|'default'|'bigger'; sizeClass: 'small'|'medium'|'large'; name: string;
  width: number; height: number; parts: string[]; regions: RegionSpec[];
  relations?: ShapeRelation[]; face?: FaceMark[]; issue?: string }
interface GeneratedSprite { name: string; sizeClass: SizeClass; parts: string[]; lines: string[];
  palette?: Record<string,string>; colors?: string[]; resolutionScale?: number }
interface CraftLog { prompt: string; category: string; sizeClass: SizeClass; parts: string[]; retried: boolean;
  fallbackLevel: 0|1|2; durationMs: number; warnings?: string[]; attempts?: {level:number;error:string}[];
  rescue?: 'salvaged'|'template' }

// src/craft/spec.ts:22-38
interface CraftSpec { raw: string; category: string; base: string; hybrid?: string; shape: string[];
  color?: string; size: string; material?: string; pattern?: string; finish?: string; mood?: string;
  style?: string; rarity?: string; unknown: string[] }

// src/craft/functions.ts:16-25
interface ItemModifiers { radiusTiles: number; growMsModifier: number; waterRetentionMult: number; yieldBonus: number }
interface ItemFunction { narrative: string; modifiers: ItemModifiers;
  behavior?: { trigger: 'on_tick'|'on_crop_mature'|'on_crop_thirsty'|'on_day_change'; action: 'water_area'|'harvest_area'|'grant_coins' } }

// src/llm.ts:403-409
type CraftResult =
  | { ok: true; item: ShopItem; refImage?: string; kind?: Category; applied?: Prefs; note?: string;
      fixes?: [string,string][]; fallback?: Fallback; unknown?: {crafted: string[]; skipped: string[]};
      base?: {asked: string; used: string} }
  | { ok: false; reply: string; suggestions?: string[]; aiDown?: AiDown; error?: string };
type CraftOpts = { retry?: boolean; prefs?: boolean; clarify?: CraftClarify; noAlts?: boolean };
```
`ShopItem` (`src/llm.ts`, around `:190-228`) includes:
- `name`, `category`, `sprite`, `palette?`, `colors?`, `scale?`, `tags?`, `textureModifier?`, `fn?`;
- `equip: null | {mode:'vehicle'|'hold'|'pet', speedMult?, float?}`, `tool?`, `refId?`.

`OwnedItem` and `PlacedItem` are in `src/save.ts:16-40` and `src/placement.ts:24-48`; `CraftRecord` is in `src/craftHistory.ts:21-35`.

### G.3 Constants

| Constant | Value | Where |
|---|---|---|
| `TOKEN_PRICE` / `TOKENS_PER_DAY` | 20 / 3 | `src/llm.ts:275-276` |
| `ADJUST_PRICE` / `RECRAFT_PRICE` | 12 / 12 | `CraftModal.tsx:74` / `App.tsx:395` |
| `PROMPT_MAX` | 80 | `CraftModal.tsx:71` |
| `READ_MS` | 2500 | `readPrompt.ts:29` |
| Client timeout | 15 s per call, 30 s per stream (unused) | `llmClient.ts:144`, `:245` |
| `AI_RETRY_MS` | 120 000 | `AiDownPopup.tsx:10` |
| `MAX_SPRITE_WIDTH`, `SIZE_BANDS`, `RESOLUTION_MULTIPLIER` | 22, see C.5, 2 | `spriteConfig.ts:15-40` |
| `MAJOR_CAP` / `DETAIL_CAP` / `MAX_NUDGE_CELLS` | 8 / 12 / 3 | `spriteValidate.ts:203-204`, `:357` |
| Library signs | small 320 / medium 520 / large 800; cans, pets, ships: 600 / 700 / 800 | `refCraft.ts:815-821` |
| Library on-screen width (ch) | 9 / 13 / 18; cans 11 / 13 / 15; pets 3 / 4 / 5.5 | same |
| History cap | 60 | `craftHistory.ts:37-38` |
| `CRAFTS` / `RECRAFTS_PER_ITEM` / `CALLS_PER_CRAFT` / `TALK_CALLS` | 6 / 3 / 30 / 40 | `functions/api/session.ts:42-45` |
| Proxy defaults | base `https://router.requesty.ai/v1`, model `google/gemini-2.5-flash-lite`, `DEFAULT_MAX_TOKENS = 2000`, `MAX_BODY_BYTES = 512*1024` | `functions/api/chat/completions.ts:39-42` |

### G.4 Configuration: environment variable **names** only

| Side | Variables |
|---|---|
| Client (Vite) | `VITE_LLM_BASE_URL`, `VITE_LLM_API_KEY` (dev only), `VITE_LLM_MODEL`, `VITE_LLM_MODEL_FAST`, `VITE_LLM_MODEL_SMART`, `VITE_LLM_MODEL_FAST_FALLBACK`, `VITE_LLM_MODEL_SMART_FALLBACK`, `VITE_LLM_DISABLED` (`llmClient.ts:36-74`) |
| Review build | key and model from localStorage `asciia-review-ai` (`review.ts:14`) |
| Worker / proxy | secret `asciia-bay-crafting` (older name `LLM_API_KEY`), `LLM_BASE_URL`, `LLM_ALLOWED_MODELS`, `LLM_MAX_TOKENS`, `ALLOWED_ORIGINS`, `LLM_OPEN_DAILY_LIMIT`, `DEPLOY_ENV`; D1 binding `FEEDBACK_DB` (`wrangler.jsonc`) |
| Browser storage | `storeKey('ascii-village-save')`, `storeKey('asciia-craft-history')`, `storeKey('asciia-craft-prefs')`, `localStorage['craft-refs']`, sessionStorage `asciia-ai-down` |

### G.5 External dependencies

- An LLM provider through an OpenAI-compatible `/chat/completions` endpoint. The default is the Requesty router; the review build defaults to OpenRouter. The default model is `google/gemini-2.5-flash-lite`.
- Cloudflare Workers (static assets + `/api/*`) and Cloudflare D1 (budgets, study events).
- No npm library is used for LLM access, schema validation (no zod) or SVG parsing; all of it is hand-written.
- Runtime is React + Vite in the browser.

### G.6 Complete sequence

See the sequence diagram in [§B](#b--crafting-workflow). The route decision inside `craftFixed`:

```mermaid
flowchart TD
  S([craftFixed prompt]) --> P{checkPolicy}
  P -- blocked --> R1[/reply: refusal/]
  P -- ok --> L{REF_CRAFT_ON or isAlwaysRef?}
  L -- yes --> RC[craftWithRefs]
  RC -- item --> OUT([CraftResult ok])
  RC -- null --> F4
  L -- no --> F4{link /4?}
  F4 -- yes --> SVG[craftDrawn] -- item --> OUT
  SVG -- null --> E
  F4 -- no --> E{llmEnabled?}
  E -- no --> FB[fallbackCraft 'offline']
  E -- yes --> PL[planCraft]
  PL -- AiServiceError --> FB2[fallbackCraft 'AI unreachable']
  PL --> SEN{plan.sensitive?}
  SEN -- yes --> R2[/reply: keep it cozy/]
  SEN -- no --> PR[planAndRender]
  PR --> T{sprite and not template?}
  T -- no --> FB3[fallbackCraft]
  T -- yes --> D[craftDescribe → buildCraftedItem] --> OUT
  FB --> OUT
  FB2 --> OUT
  FB3 --> OUT
```

### G.7 How the 🔁 results were produced

- A throwaway script (outside the repository) bundled the real modules with esbuild (the repo's own `esbuild@0.25.12`). It emulated `import.meta.glob` and stubbed the `window` / `localStorage` / `document` globals, the same technique `scripts/craft-mask-eval.mjs` uses.
- It ran **without network or API key**:
  1. it called `planPrompt()`, `refPrompt()`, `colourPrompt()`, `SVG_PROMPT`, `MODIFIER_PROMPT`, `planPrefsText`, `clarifyGuidance` and `planRetryGuidance` to render the exact prompt texts;
  2. it ran `planCraft` and `planAndRender` with a stub chat function that returns the illustrative JSON;
  3. it ran `checkPolicy`, `parseSpec`, `readPrompt` (which fell back to local, since the network failed), `matchRefs`, `shapeShip`, `refDescription` and `parseItemFunction`.
- No application code was changed, and the production database was not touched.

To reproduce with a real model, use the repo's own tool: `node --env-file=.env scripts/craft-mask-eval.mjs "a magical strawberry" food`. It needs an API key in `.env`; it prints the raw plan and the mask and textured sprite. `RAW_CHECK=1` prints the raw model reply.
