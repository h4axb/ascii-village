// Which map this page edits. The game always plays world.json + ground.json.
// /start-editor (dev only) opens the world editor on the START SCREEN's own
// map instead — src/data/startmap.json (a world document of its own: the
// objects, the start screen's layout) + src/data/startground.json (its
// ground paint) — which the game never loads. In a production build
// START_EDITOR is false and these two files are tree-shaken out of the game;
// the start screen loads them on its own (startmapData.ts, a separate chunk).
import startmapData from './data/startmap.json';
import startgroundData from './data/startground.json';

export const START_EDITOR: boolean =
  import.meta.env.DEV && typeof window !== 'undefined' && /^\/start-editor\/?$/.test(window.location.pathname);

// the start map's documents, only on /start-editor
export const START_EDITOR_MAP: unknown = START_EDITOR ? startmapData : null;
export const START_EDITOR_GROUND: unknown = START_EDITOR ? startgroundData : null;

// live updates from /start-editor to open start screens (dev only)
export const START_MAP_CHANNEL = 'asciia-startmap';
