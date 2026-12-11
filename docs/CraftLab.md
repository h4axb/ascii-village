# Craft Lab (`/craft-lab`)

The proof of concept for the crafting-generator architectures (see `docs/crafting-generator-architecture-proposals.md`). It is a page of its own; the game is unchanged.

## Run it

1. In `.env`, set the same variables the game's crafting uses:
   - `VITE_LLM_API_KEY`: your key;
   - `VITE_LLM_API_KEY_IMG`: the key for the image model of logic C (in Requesty: "asciia img gen"). Without it, C uses `VITE_LLM_API_KEY`. The default image model is `vertex/gemini-3.1-flash-image` (others the key can call: `vertex/gemini-2.5-flash-image`, `vertex/gemini-3-pro-image`, with `@eu` / `@<region>` variants; Requesty's API ids have no `google/` after `vertex/`, so a pasted `vertex/google/…` is corrected). When a model is "not found", the error lists the image models the key can call (from the provider's `/models`);
   - `VITE_LLM_BASE_URL`: optional. It defaults to `https://router.requesty.ai/v1`. Set `https://openrouter.ai/api/v1` if your key is an OpenRouter key.
2. Run `pnpm dev` and open `http://localhost:5173/craft-lab`.
3. Type any wish (up to 80 characters; say colours and parts in the words), choose the size (small / natural / large) and surprise, then press **Craften** or Enter.
   - The wish is interpreted once and built in three variants side by side: A, B and C.
   - Every craft stays in the list below, newest on top, so results can be compared.
   - Example chips fill in a prompt; *Prompt übernehmen* reuses an earlier one.
   - The models can be changed under *Modelle und Verbindung*.

Deployed, the page uses the game's proxy and its key. An image model must then be added to `LLM_ALLOWED_MODELS`, and the provider must support image output.

## What each column does

| | Logic | Model calls per prompt |
|---|---|---|
| shared | **LLM-I**: the cheap LLM reads the wish into parts, size, colour scopes and the surprise extra (no geometry) | 1 |
| A | Part graph + procedural: code places generic part shapes, checks visibility and contrast, draws them | 0 more |
| B | The LLM draws an SVG of the given parts; code checks its coverage and asks once for a repair | 1–2 more |
| C | An image model paints pixel art of the given parts and colours; code removes the background | 1 more |

All three results go through the same S2 renderer (`src/craftlab/s2.ts`):
- size from the size ladder;
- soft palette, darker material edges, lit rims;
- material glyphs.

Each result is shown on grass next to the player, for scale.

The figures under each result:
- calls, time and tokens;
- cost (when the provider reports it);
- glyph size, height in game pixels, number of separate pieces, coverage, tones.

Not included: D (an own model). It needs its own server.

## Files

`src/craftlab/`:
- `CraftLab.tsx`: the page;
- `api.ts`: the calls;
- `intent.ts`: LLM-I and the colour scopes;
- `procedural.ts`: A;
- `vector.ts`: B;
- `imagegen.ts`: C;
- `s2.ts`: the renderer.

The route is in `src/main.tsx`.
