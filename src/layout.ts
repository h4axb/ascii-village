// Which island this page shows. /1c plays the new layout: its own world data in
// src/data/1c/ (made by scripts/build-island-layout.py), its own colours (theme
// preset island_ref) and the calm transitions of terrain.ts. Every other link
// plays the island as before. While developing, ?layout=1c shows the new layout
// on any link (/test?layout=1c), and the world editor then saves into src/data/1c/.
import { LINK } from './link';
import { START_EDITOR } from './mapSource';
import world0 from './data/world.json';
import world1 from './data/1c/world.json';
import ground0 from './data/ground.json';
import ground1 from './data/1c/ground.json';
import elevation0 from './data/elevation.json';
import elevation1 from './data/1c/elevation.json';
import mainIsland0 from './data/mainIsland.json';
import mainIsland1 from './data/1c/mainIsland.json';
import shopIsland0 from './data/shopIsland.json';
import shopIsland1 from './data/1c/shopIsland.json';
import pierBeach0 from './data/pierBeach.json';
import pierBeach1 from './data/1c/pierBeach.json';
import markers0 from './data/sceneMarkers.json';
import markers1 from './data/1c/sceneMarkers.json';

export const NEW_LAYOUT: boolean =
  !START_EDITOR && (LINK === '1c' || (import.meta.env.DEV && new URLSearchParams(window.location.search).get('layout') === '1c'));
// the dev server's save endpoints write this layout's files (vite.config.ts)
export const saveUrl = (url: string) => (NEW_LAYOUT ? `${url}?layout=1c` : url);

const pick = <T,>(before: T, now: unknown): T => (NEW_LAYOUT ? (now as T) : before);
export const worldData = pick<unknown>(world0, world1);
export const groundData = pick<unknown>(ground0, ground1);
export const elevationData = pick<unknown>(elevation0, elevation1);
export const mainIslandData = pick<unknown>(mainIsland0, mainIsland1);
export const shopIslandData = pick<unknown>(shopIsland0, shopIsland1);
export const pierBeach = pick<{ west: number; east: number; coast: unknown }>(pierBeach0, pierBeach1);
// The start screen keeps the island (and colours: theme.ts showStartColours) its
// own map was made on, on every link: world.ts swaps these in while it's up.
export const startIslands: { main: unknown; shop: unknown; offsets: unknown } | null = NEW_LAYOUT
  ? { main: mainIsland0, shop: shopIsland0, offsets: (world0 as { islands?: unknown }).islands }
  : null;
export const markerData = pick(markers0, markers1);
