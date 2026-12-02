// The start screen's own map (src/data/startmap.json + startground.json),
// loaded by the start screen on demand (import('./startmapData')), so it is a
// chunk of its own: the game never downloads or uses it.
import doc from './data/startmap.json';
import ground from './data/startground.json';
import type { WorldDoc } from './world';
import type { GroundDoc } from './ground';

export const START_MAP_DOC = doc as unknown as WorldDoc;
export const START_MAP_GROUND = ground as unknown as GroundDoc;
