# Craft Lab (`/craft-lab`)

The proof of concept for the crafting-generator architectures. It is a page of its own; the game is unchanged.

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

## LLM prompt writer and style guide

- An LLM can write the image prompt (`src/craftlab/promptwriter.ts`). The text LLM gets:
  - the player's wish;
  - the game's aesthetic guide `src/craftlab/image-style.md`, attached in the background (players never see it).
- It answers with one short prompt of 60–120 words, with concrete palette colours and the hard rules: no outline, no shadow, no dark colours. It never names an existing game.
- Where it is used:
  - logic C in the crafting tab always uses it;
  - in the prompt tab, it is the template "LLM schreibt den Prompt (+ Stil-Anhang)".
- The guide can be edited or replaced in the lab, and the change is kept in this browser. To change it for everyone, edit the file.

## Wishes with franchise names

A wish that names a franchise, character, brand or specific existing design (for example "one piece ship") becomes a **generic object of the same type**: a cute pirate ship.
- What stays: the player's plain wishes (colours, size, simple added parts).
- What goes: the design's signature features (figureheads, emblems, logos, jolly rogers) and its name.
- Where the rule is applied: the interpretation (`FRANCHISE_RULE` in `src/craftlab/intent.ts`) and the prompt writer (`src/craftlab/promptwriter.ts`) both follow it.
- Both answer with `reference` (what they removed, or null). The lab then shows "Bezug entfernt: … → allgemein …" in the crafting tab, in the prompt tab's LLM mode and in the Stil-Test.
- The prompt tab's own templates send `{{wish}}` unchanged, names included. They are the raw test tool.
- The Stil-Test can switch this off: *Bezüge auf Serien und Marken neutralisieren* (on by default; kept in this browser).
  - Off is for tests only. The interpretation and the writer then keep what makes the design recognisable, in plain words and without its name.
  - For the game, it stays on.
- With the switch off, the prompt writer may **name** the original in the image prompt (e.g. "the lion-head pirate ship from One Piece"), so the image model knows the design. It also describes its 2–3 signature features, big enough to read at small size.
- *Im Netz nachschlagen* (Stil-Test, only with the switch off) looks a named design up on the web first (`src/craftlab/research.ts`).
  - The model is your choice, e.g. `perplexity/sonar` or a router's `…:online` model. It must be one with web search.
  - It returns the design's name and up to 8 visual features, plus its sources when the model reports them. The prompt writer gets these features.
  - The lookup runs once per wish and run, shared by versions 2 and 3.
  - Each cell shows "Nachgeschlagen: …" with the features and links.
- The guide decides the look. The writer's own rules only keep the hard ones: no outline, no shadow, one object, background.
- Style guides in `src/craftlab/styles/` can be chosen in the Stil-Test's dropdown next to the upload:
  - `in-game-simple.md`: at most 4 big parts, 2–3 big signature features, nothing small, flat 2-tone colour areas;
  - `pixel-faithful.md`: see below.
- *Farbtöne im Spiel-Look* (4 / 6 / 8 / 12) and the ladder size re-render the game look of every picture without a new model call.
- `src/craftlab/styles/pixel-faithful.md` is a second style guide to upload in the Stil-Test: faithful pixel art of exactly the wish, but without any outline. It is the look of your own prompt minus the outline.

## Tab "Stil-Test"

Checks whether the style aids reach the goals.

- Enter up to 10 wishes. Each wish is painted in up to three versions:
  1. your prompt (the prompt tab's text);
  2. LLM prompt + style guide;
  3. as 2, plus the style reference image.
- The reference image:
  - the default is `src/craft/image/ref.webp` (the one the game uses on /1b), and *Bild ersetzen* swaps it (kept in this browser, scaled to 768 px);
  - GPT-Image gets it on `/images/edits` as an input file;
  - other models get it as an image part of the chat message;
  - the prompt says it is a style reference only.
- The style guide: *MD-Datei hochladen und ersetzen* swaps it; *Standard wiederherstellen* goes back to the file.
- Every picture is **measured, not changed** (`src/craftlab/metrics.ts`):
  - outline: share of the silhouette's edge pixels that are dark (goal ≤ 10 %);
  - near-black pixels (goal ≤ 2 %);
  - shadow: dark half-transparent pixels, plus grey dark pixels at the bottom (goal ≤ 2 %);
  - the number of colours;
  - whether the picture came back transparent.
- You rate each picture 1–5. A table sums up each version: how many pictures meet each goal, the mean rating, and the cost.

## Background: why "no background" fails, and the magenta key

Image models cannot write transparency. Asked for "no background", they paint the grey and white **checkerboard** they know from pictures of transparent images. The templates therefore ask for **a solid flat magenta background (#FF00FF)**, and the code cuts it out (`removeBackground` in `src/craftlab/s2.ts`):
- The background colours are read from the whole image border (up to 4; a checkerboard has two). Everything connected to the border in those colours goes.
- Magenta goes everywhere, even in enclosed gaps, and so does its pink fringe at the object's edge.
- Enclosed patches that show both checkerboard colours go too.
- An enclosed patch of one plain colour stays, because it may be a white sail. With a white background, holes such as the gaps in a ship's rigging therefore stay white. Magenta avoids that.

## In the game: link /1b

`/1b` is `/1` (same quests, clarify questions, intro) with its own save. `/1c` is `/1b` on the new island layout, again with its own save (docs/Editor.md). Its crafting is version 3 of the Stil-Test (`src/craft/imageCraft.ts`, called first by `craftItem` in `src/llm.ts`):
1. The game's text model reads the wish (size on the ladder, kind, name; franchise names are always made generic) and writes the image prompt from `src/craft/image/style.md`.
2. The image model gets the prompt with the reference picture `src/craft/image/ref.webp` (`/images/edits`, transparent background). The model is `VITE_LLM_IMAGE_MODEL`, by default `azure/openai/gpt-image-1.5` (Requesty's id; the plain `openai/…` id answers 404). If the provider takes no picture for the model, it is asked on `/images/generations` without the reference picture (the console says `[craft] image via …`).
3. The background is cut and the picture rendered in the game look (S2), sized by the ladder. The item keeps its cell fills (`ShopItem.bg`); held, ridden, placed and inventory views draw them.
4. If any step fails, the normal crafting takes over.

Deployed build: the worker routes `/api/images/edits` and `/api/images/generations` (`functions/api/images.ts`) with the same AI budgets as the chat proxy. Cloudflare settings:
- `LLM_IMAGE_MODELS`: the allowed image models (default `azure/openai/gpt-image-1.5`).
- `LLM_API_KEY_IMG` (secret, optional): its own key; otherwise the crafting key is used.

The text model must be allowed in `LLM_ALLOWED_MODELS`, as for the normal crafting.

## The crafting models: world editor, tab "Models"

`src/data/craftModels.json` (read through `src/craftModels.ts`) holds:
- the **text model** of every crafting call on every link;
- the **image model** of /1b and how it is asked: quality low / medium / high (GPT-Image only), size, transparency, reference picture;
- **prices** per model ($ per million tokens).

How it is used:
- Precedence:
  - the text model: the review build's own model, then this file, then `VITE_LLM_MODEL`;
  - the image model: `VITE_LLM_IMAGE_MODEL` / `VITE_LLM_IMAGE_QUALITY` (tests), then this file.
- The server's proxies always allow the models named in the file, so a model saved there works after the next deploy without a Cloudflare change.
- The world editor (E) → **Models**:
  - edit both models and their settings;
  - see what the calls send and the estimated cost of one /1b craft (and of a text call on the other links);
  - see the measured tokens / cost of the last /1b crafts in this browser.
- Changes apply at once in the dev session. **save models** writes the file; saving restarts the dev server, so the page reloads. The live game uses the file after commit, merge and deploy.

The cost estimate uses typical token counts:
- GPT-Image output at 1024²: low ≈ 272, medium ≈ 1,056, high ≈ 4,160 tokens.
- The reference picture as input: ≈ 800 tokens.

Prices marked "bitte prüfen" are not verified.

## /1b: crafting in the chat (CraftModal `imagePlan`, `src/craft/imagePlan.ts`)

On /1b this replaces /1's clarify questions:
1. **Ideas on focus.** Focusing the empty prompt field shows idea tags.
2. **The plan in chat.** Enter reads the wish (one text call, `readPlan`). The text LLM writes:
   - the full description for the image prompt. It holds every detail the player asked for. A named design (e.g. "One Piece ship") gets its signature features in plain words, such as the figurehead, the sail motif and the colours, never the franchise's name.
   - the details that must show. The prompt writer gets them as hard requirements (mode `'features'`: keep the features, no names, no lettering).
   - Mitchy's answer in 2–3 casual bubbles: a varied reaction, one flowing sentence of what goes into the picture (size, colours, details, no labels, nothing technical), and a question.

   Typed additions are read again together with the plan so far. The style guide (`src/craft/image/style.md`) asks for about 128 px, fine enough for faces, figureheads and emblems.
3. **Other players' crafts.** Shown only if there are liked /1b crafts of the same object type: `GET /api/feedback/crafts`, anonymous, newest 60 with `vote = up`.
   - Mitchy mentions them.
   - A fixed-size bubble lists them, with tabs by object type and pages.
   - Clicking one shows that craft and its prompt.
   - Options: "Iterate on my idea" / "Craft it anyway".
4. **Craft it!** paints one picture right away. The quality comes from the editor's Models tab (medium by default). The button counts **"Craft it! n/3": 3 crafts per token**, and the first craft and every executed iteration use one. A failed craft gives it back.
5. **After a craft**, the options are:
   - equip / inventory;
   - **Iterate**: the player types a change, Mitchy proposes "New / Stays" (free), and "Do it!" edits the picture (uses a craft);
   - **Paint it yourself**;
   - back to the previous version.
6. **The paint workshop** (`src/craft/PaintWorkshop.tsx`) replaces the chat inside the panel:
   - paint, erase and undo cells;
   - colours: the item's own, the game palette, or any colour;
   - "Back to the chat": Mitchy shows the painted asset and asks what next;
   - "Save & leave the workshop": the item goes into the inventory.
   - In the inventory, "Paint" on an image-crafted item opens the same workshop; saving changes that item.

The text model is guarded: an image model set as the text model (e.g. "…banana…") is never used for text. The default text model is used instead, with a console warning.

Cost, estimated: one craft ≈ 4 ct (gpt-image, medium); each iteration ≈ 4 ct. Planning, the other players' crafts and painting are free.

## From picture to game look: the faithful converter (`src/craftlab/pixelArt.ts`)

Every image craft (/1b: drafts, finish, edits; the Stil-Test) is converted in three steps:
1. **`loadArt`** loads the picture at full size with **no smoothing** and cuts the background.
2. It **detects the art-pixel size** from the runs of one colour and reads the picture back to its own small grid, one colour per art pixel.
   - A picture that is not pixel art gets an area-averaged grid with 16 colours.
3. **`renderPixelArt`** puts the grid onto the game's cells, sized by the ladder.
   - The columns follow the art's own aspect.
   - Each cell takes the most common exact colour of the art pixels it covers.
   - It adds no extra shading, darkening or palette pull, and a soft glyph from the material ramp.

The earlier S2 renderer shrank the 1024 px picture to 256 px with smoothing and quantised the blurred colours. Stripes turned into a camouflage pattern, and the colours went dull.

`fidelity` logs the aspect (art → sprite) and the silhouette match:

    [craft] fidelity aspect 1.71→1.71 · shape 0.97 · art pixel 7 (108x63)

The local plan sketch (procedural) still uses S2.
