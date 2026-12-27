# asciia-bay in 2.5D (prototype)

A look at the island with a tilted 3D camera and the game's own 2D assets standing on it. It is separate
from the game: nothing in `src/` uses it, and three.js is a dependency of this folder only.

```bash
npm install
npx vite --port 5199        # in the repo root, only needed for the bake
npm run bake                # ground, assets, walk frames, heights and free tiles out of the running game -> baked/
npm run build               # dist/asciia-bay-2-5d.html, one self-contained page
node record.mjs frames      # the preview film, frame by frame
```

`src/main.js`: height field from the game's elevation levels, cut-outs that turn to the camera (plants, the
player, Mitchy), solid shapes from the outline (house, shop, fences, bushes), piers as boards with posts.
Walking uses the game's free tiles; levels change only by stairs and slopes. No quests, menus, sailing or
collecting. The shop island is visible but not reachable.
