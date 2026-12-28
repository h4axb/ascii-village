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

- `src/terrain.js`: the ground. Kinds, colours and hill levels come from the map; contours, beach, banks, rolling
  land, rock faces and the shore's foam are made here.
- `src/main.js`: scene, every asset as its flat original picture standing in the space (no modelled bodies), flowers and beds lying on the ground, walking, camera.

The camera keeps one angle (40 degrees down, no turning); wheel or two fingers bring it a little nearer or further.
Walking uses the game's free tiles; levels change only by stairs and slopes. No quests, menus, sailing or
collecting. The shop island is visible but not reachable.
