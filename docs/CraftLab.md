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

## Tab "Bild-Prompt-Labor (C)"

This tab tunes the prompt of the image model (logic C).

- Edit the prompt as JSON or plain text, choose the size on the ladder (default: Palme, the size of a ship), and press **Generieren**.
- Each run shows two pictures, kept in a list with the newest first:
  - the model's raw picture;
  - the end result in the game's look, next to the player and the palm.
- Placeholders:
  - `{{wish}}`: the wish;
  - `{{parts}}`, `{{colours}}`: from the interpretation call, which costs one call more;
  - `{{palette}}`: the game's harmony colours.
- Templates:
  - *Text · wie Variante C*, *JSON · Spielstil*, *JSON · groß & einfach* and *JSON · Silhouette zuerst* come with the tab.
  - *Als Vorlage speichern* keeps your own templates in this browser.
- *Hintergrund-Toleranz* (background cut) and *Töne* (palette size) tune the S2 step.
- *Bildmodell(e)*: type one model id, or several separated by commas. *Generieren* then runs the same prompt on each model at the same time, one result per model, each labelled with its id.
  - The chips add or remove a model. *Liste vom Anbieter laden* adds the image model ids this key can really call (GET `/models`).
  - The field is kept in this browser; *Einstellungen übernehmen* on a run puts its model back in.
- *Echte Transparenz anfordern* (on by default) applies to the GPT-Image models (`gpt-image-*`, marked ◌):
  - they are asked on `/images/generations` with `background: "transparent"`, `output_format: "png"`, `quality: "low"`;
  - their prompt gets "a fully transparent background" instead of the magenta rule;
  - if the router refuses those fields, the call is retried without them.
  - A picture that comes back with a real alpha channel is not cut at all ("echte Transparenz ✓" under the raw picture). Logic C does the same.

Sizes: the interpretation now puts what you ride or sail (ships, boats, carts, balloons) at palm size. A ship that comes out smaller is moved up to palm size.

## Background: why "no background" fails, and the magenta key

Image models cannot write transparency. Asked for "no background", they paint the grey and white **checkerboard** they know from pictures of transparent images. The templates therefore ask for **a solid flat magenta background (#FF00FF)**, and the code cuts it out (`removeBackground` in `src/craftlab/s2.ts`):
- The background colours are read from the whole image border (up to 4; a checkerboard has two). Everything connected to the border in those colours goes.
- Magenta goes everywhere, even in enclosed gaps, and so does its pink fringe at the object's edge.
- Enclosed patches that show both checkerboard colours go too.
- An enclosed patch of one plain colour stays, because it may be a white sail. With a white background, holes such as the gaps in a ship's rigging therefore stay white. Magenta avoids that.
