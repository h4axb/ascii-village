// ---------------------------------------------------------------------------
// THE WORLD EDITOR (dev only) — press E in `pnpm dev`.
//
// One editor for everything about the world's layout:
//   - select any object on the map and move / scale / rotate / delete /
//     duplicate it,
//   - place new objects from the asset list (src/assets.ts),
//   - place scene markers (src/sceneMarkers.ts),
//   - paint colliders per asset.
//
// While it's open the game is frozen: a transparent layer over the map takes
// every click (see App.tsx), and the keyboard drives the editor instead of
// the player — WASD pans the camera.
//
// Nothing is written until you save (Ctrl+S or the Save button): then
// src/data/world.json, src/data/sceneMarkers.json and
// src/data/assets.meta.json are written in one request (vite.config.ts),
// which refuses if one of them changed on disk since this page loaded them.
// Commit + push those files and the deployed game shows the same world.
// ---------------------------------------------------------------------------
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAP_W,
  MAP_H,
  TILE_CH,
  TILE_LN,
  WORLD_DOC,
  BASE_ENTS,
  STRUCT_ENTS,
  buildStructEnts,
  spriteTiles,
  footprint,
  setLiveStructEnts,
  applyMitchyLook,
  startScreenOf,
  startFrame,
  START_DESIGN2_DEFAULT,
  startPlayerBox,
  cleanLook,
  placedBoxes,
  nearestIsland,
  setIslandOffsets,
} from '../world';
import type { IslandOffsets } from '../world';
import type { Ent, EntityKind, WorldDoc, WorldPose, WorldAdded, StartScreen, ColliderBox, WorldGroup } from '../world';
import type { SignSettings } from '../wayfinder';
import { canGrowWater, cleanPondWater, isleShift, type PondWater } from '../pondWater';
import { RAW_ASSETS, FIXED_ASSETS, ASSET_META, assetOf } from '../assets';
import type { AssetDef, AssetMeta } from '../assets';
import type { CustomMask, MaskMode } from '../collision';

import { resetTerrainStructs } from '../terrain';
import { beginStroke, endStroke, strokeTo, groundDirty, groundDoc, markGroundSaved, onGroundEdit, onLandEdit } from '../ground';
import { setTerrainStrokes, strokesOf } from '../terrainStrokes';
import { brushState, changePaths, eraseAlong, finishPath, plantAlong, terrainStroke, type BrushState } from './plantBrush';
import { beginElevationStroke, elevationDirty, elevationDoc, elevationStrokeTo, endElevationStroke, markElevationSaved, redoElevation, undoElevation } from '../elevation';
import { NEW_LAYOUT, markerData, saveUrl } from '../layout';
import { ALL_MARKER_IDS } from '../sceneMarkers';
import type { MarkerPositions } from '../sceneMarkers';
import type { CamSnapshot } from '../coords';
import { docHash } from './docHash';
import { START_EDITOR, START_MAP_CHANNEL } from '../mapSource';
import { NEW_DESIGN } from '../design';

// what a custom mask belongs to: one object, or every copy of an asset
export type MaskTarget = { object: string } | { group: string };

// the islands by index (world.ts ISLANDS), for the Islands tab
export const ISLAND_NAMES = ['Main island', 'Shop island', 'East islet', 'South-east islet', 'South island'];

export type EditorTab = 'objects' | 'assets' | 'markers' | 'colliders' | 'intro' | 'ground' | 'elevation' | 'brushes' | 'start' | 'islands';

// The kinds a placed asset can be given in the inspector, with what each
// one does in the game. (Built-in kinds like 'palm' or 'pond' carry
// behaviour tied to their own art, so they aren't offered.)
export const PLACEABLE_KINDS: { kind: EntityKind; label: string }[] = [
  { kind: 'decor', label: 'decor — just drawn' },
  { kind: 'boulder', label: 'boulder — drawn solid (rocks)' },
  { kind: 'grasshalm', label: 'ground — drawn under everything' },
  { kind: 'cliff', label: 'landscape — drawn under everything, even ground' },
  { kind: 'bridge', label: 'bridge — drawn over water' },
  { kind: 'flowerplus', label: 'collectable flower' },
  { kind: 'stone', label: 'collectable stone' },
  { kind: 'cactus', label: 'collectable cactus' },
  { kind: 'fern', label: 'collectable fern' },
  { kind: 'iceflower', label: 'collectable ice flower' },
  { kind: 'date', label: 'collectable dates' },
  { kind: 'bench', label: 'bench — F sits on its seat' },
];

// What the game needs to stay itself: Mitchy and the garden are wired by id
// all over App.tsx, so they can be moved but not removed, and the garden's
// plot follows its bed's scale. The house's hotspots follow it, so it doesn't rotate.
interface Locks {
  remove?: boolean;
  scale?: boolean;
  rotate?: boolean;
  duplicate?: boolean;
}
const LOCKS: Record<string, Locks> = {
  cat: { remove: true, duplicate: true, rotate: true },
  'garden-bed': { remove: true, duplicate: true, rotate: true },
  house: { rotate: true },
};
const r1 = (v: number) => Math.round(v * 10) / 10;
export function locksOf(id: string): Locks {
  return LOCKS[id] ?? {};
}

// Objects the editor lists and can select: not the house's invisible
// hotspots and stair blockers, which follow the house, and not Mitchy — the
// editor changes the world, never the characters (she stays where the game
// has her; see App.tsx's ents).
export function isEditable(e: Ent): boolean {
  return e.kind !== 'hotspot' && e.kind !== 'blocker' && e.kind !== 'cat';
}

export interface EditorStatus {
  kind: 'ok' | 'error' | 'info';
  text: string;
}

export interface EditorGhost {
  slug: string;
  x: number;
  y: number;
  sprite: string[];
  colors?: string[];
  bg?: string[];
  palette?: Record<string, string>;
  scale: number;
}

interface Snapshot {
  doc: WorldDoc;
  markers: MarkerPositions;
  meta: Record<string, AssetMeta>;
}

export interface WorldEditor {
  enabled: boolean; // false in a production build: everything below is inert
  open: boolean;
  setOpen(open: boolean): void;
  tab: EditorTab;
  setTab(tab: EditorTab): void;

  doc: WorldDoc;
  markers: MarkerPositions;
  meta: Record<string, AssetMeta>;
  assets: AssetDef[]; // the placeable list, with live meta applied
  structEnts: Ent[]; // the world as edited — what App.tsx draws and collides with
  structKey: number; // bumps (debounced) when the layout changed, for the terrain
  // the Islands tab: drag an island to move it; with `islandCarry` everything
  // standing on it (objects, scene markers, free collider boxes) moves along
  islandCarry: boolean;
  setIslandCarry(v: boolean): void;
  resetIsland(i: number): void;
  islandDrag: number | null; // the island being dragged

  selected: string | null; // an object id, or `marker:<id>` (null while several are selected)
  select(id: string | null): void;
  // every selected object: [selected] for one, or several (Shift+click, a group)
  selection: string[];
  // the group the selection is exactly (whole group selected), if any
  selGroup: WorldGroup | null;
  group(): void; // Ctrl+G: the selected objects become one group
  ungroup(): void; // Ctrl+Shift+G: the groups touching the selection dissolve
  removeSelection(): void;
  armed: { type: 'asset' | 'marker'; id: string } | null;
  arm(type: 'asset' | 'marker', id: string): void;
  disarm(): void;
  ghost: EditorGhost | null;
  cursor: { x: number; y: number } | null;
  // the exact pointer position on the map (ch / em), for the ground brush
  pointerAt: { wx: number; wy: number } | null;
  showIds: boolean;
  setShowIds(v: boolean): void;
  // the collision overlay (every collidable pixel) outside the Colliders tab too
  showColliders: boolean;
  setShowColliders(v: boolean): void;
  // collision on/off: some objects' own override (null = follow the group
  // again), or whole groups (asset types)
  setCollision(ids: string[], on: boolean | null): void;
  setGroupCollision(groups: string[], on: boolean): void;
  // the Collision Mask Editor: hand edits on a group's automatic mask
  // (null = back to automatic); `record` false merges into the last undo step
  // custom masks: one object's own, or its asset type's (null removes it);
  // `record` false merges into the last undo step (a stroke being painted)
  setCustomMask(t: MaskTarget, cm: CustomMask | null, record?: boolean): void;
  setMaskMode(t: MaskTarget, mode: MaskMode, opts: { groupOn: boolean; init?: CustomMask }): void;
  maskEditFor: string | null; // the object open in the Collision Mask Editor
  setMaskEditFor(id: string | null): void;

  setPose(id: string, patch: Partial<WorldPose>): void;
  setAdded(id: string, patch: Partial<Pick<WorldAdded, 'kind' | 'interactable' | 'asset'>>): void;
  resetPose(id: string): void;
  remove(id: string): void;
  restore(id: string): void; // bring a removed built-in back
  duplicate(id: string): void;
  setMarker(id: string, pos: { x: number; y: number } | null): void;
  setMeta(slug: string, patch: AssetMeta): void;
  resetCollider(slug: string): void;
  clearBlockedTiles(): void; // remove every painted map tile
  // the Colliders tab's collider boxes: drawn, moved, resized on the map
  colliderMode: 'boxes' | 'tiles';
  setColliderMode(m: 'boxes' | 'tiles'): void;
  boxes: ColliderBox[]; // where they stand now (an owner's live spot)
  selBox: string | null;
  selectBox(id: string | null): void;
  removeBox(id: string): void;
  clearBoxes(): void;
  // Mitchy's look: an asset of kind 'cat' ('mitchy' = his original art)
  mitchyLook: string;
  setMitchyLook(slug: string): void;
  // the start screen's layout (Start screen tab) and its own objects
  startScreen: StartScreen;
  setStartScreen(patch: Partial<StartScreen>): void;
  // the whole map at once (the start editor loading a saved layout); undoable
  loadDoc(doc: WorldDoc): void;
  setStartOnly(id: string, on: boolean): void;
  // a sign of parts (the wayfinder): the whole sign flipped, each board's
  // direction and tilt (null = back to as drawn)
  setSign(id: string, sign: SignSettings | null): void;
  setPondWater(id: string, water: PondWater | null): void;

  // the Brushes tab: the last stroke again, with the values as they are now
  repaintStroke(): void;
  canRepaintStroke: boolean;
  undo(): void;
  redo(): void;
  canUndo: boolean;
  canRedo: boolean;

  dirty: boolean;
  saving: boolean;
  status: EditorStatus | null;
  recovered: number; // old-editor changes brought in as unsaved edits
  save(): Promise<void>;
  discard(): void;

  // wiring for App.tsx
  onKey(ev: KeyboardEvent): void; // every keydown while open
  onWheelScale(deltaY: number): boolean; // Alt+wheel; true = consumed
  pointer: {
    onPointerDown(ev: React.PointerEvent): void;
    onPointerMove(ev: React.PointerEvent): void;
    onPointerUp(ev: React.PointerEvent): void;
    onPointerLeave(): void;
  };
}

// ---- the documents as loaded, and their fingerprints for the save check ----
const LOADED_MARKERS = markerData as MarkerPositions;
const LOADED: Snapshot = {
  doc: WORLD_DOC,
  markers: LOADED_MARKERS,
  meta: ASSET_META,
};

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const round2 = (v: number) => Math.round(v * 100) / 100;
// placing and moving objects snaps to an eighth of a tile (half a glyph on a
// 0.125-scale fence piece), so pieces can sit right next to each other;
// Shift snaps to whole tiles
const FINE = 8;
const snapTo = (v: number, coarse: boolean) => (coarse ? Math.round(v) : Math.round(v * FINE) / FINE);
// an asset's exact size in tiles (spriteTiles rounds up); `foot`: grass rows
// below it that don't count (a fence piece's, src/fence.ts)
const exactTiles = (sprite: string[], scale = 1, foot = 0) => ({
  w: (Math.max(...sprite.map((l) => l.length)) * scale) / TILE_CH,
  h: ((sprite.length - foot) * scale) / TILE_LN,
});
const SCALE_MIN = 0.05;
const SCALE_MAX = 4;

// The assets with the editor's (possibly unsaved) meta applied.
function resolveAssets(meta: Record<string, AssetMeta>): Map<string, AssetDef> {
  const m = new Map<string, AssetDef>();
  for (const a of [...RAW_ASSETS, ...FIXED_ASSETS]) {
    const live = meta[a.slug];
    m.set(a.slug, live ? { ...a, ...live } : a);
  }
  return m;
}

// buildStructEnts resolves assets through the saved meta; re-apply the live
// meta on top so a kind/label change in the inspector shows at once.
function buildLive(doc: WorldDoc, assets: Map<string, AssetDef>, which: 'world' | 'all'): Ent[] {
  const ents = buildStructEnts(doc, which);
  const addedById = new Map(doc.added.map((a) => [a.id, a]));
  return ents.map((e) => {
    const a = addedById.get(e.id);
    if (!a) return e;
    const def = assets.get(a.asset);
    if (!def) return e;
    return {
      ...e,
      kind: a.kind ?? def.kind,
      interactable: a.interactable ?? def.interactable,
      scale: def.fixedScale ? def.scale : (a.scale ?? def.scale),
    };
  });
}

// The next free `<slug>-N` id: one above the highest N used by anything —
// on the map, removed, or placed — so a new object never takes an id that
// something else has (or had).
function nextId(slug: string, doc: WorldDoc): string {
  const re = new RegExp(`^${slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d+)$`);
  let max = 0;
  for (const id of [...BASE_ENTS.map((e) => e.id), ...doc.added.map((a) => a.id), ...doc.removed]) {
    const m = re.exec(id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${slug}-${max + 1}`;
}

// Same stacking the map uses (App.tsx's entity zIndex), so a click selects
// what's drawn on top.
function stackOf(e: Ent): number {
  const row = Math.round(footprint(e).row);
  if (e.kind === 'bridge' || e.kind === 'cliff' || e.kind === 'gardenslot') return 1;
  if (e.kind === 'gardenbed') return e.y;
  if (e.kind === 'grasshalm') return Math.max(2, row - 500);
  if (e.kind === 'cat') return row + 200;
  return row;
}

// Is world point (wx ch, wy em) on a drawn cell of `e` (a glyph or a fill of
// its own)? Within one cell, so
// thin sprites (a grass blade) are still easy to grab.
function hitsGlyph(e: Ent, wx: number, wy: number): boolean {
  const k = e.scale ?? 1;
  const r = e.rotation ?? 0;
  const { wT, hT } = spriteTiles(e.sprite, k, r);
  const left = e.x * TILE_CH;
  const top = e.y * TILE_LN;
  if (wx < left || wy < top || wx >= left + wT * TILE_CH || wy >= top + hT * TILE_LN) return false;
  if (r % 2 === 1 || r === 2) return true; // rotated: the box is close enough
  const col = Math.floor((wx - left) / k);
  const row = Math.floor((wy - top) / k);
  for (let y = row - 1; y <= row + 1; y++) {
    const line = e.sprite[y];
    if (!line) continue;
    const fill = e.bg?.[y];
    for (let x = col - 1; x <= col + 1; x++) {
      const ch = line[x];
      if (ch !== undefined && ch !== ' ') return true;
      // a cell drawn by its own fill colour only (a garden slot's soil)
      const k = fill?.[x];
      if (k !== undefined && k !== '.' && k !== ' ') return true;
    }
  }
  return false;
}

// Old editor state left in this browser's localStorage by the previous tools
// (devLayout.ts's alt+drag moves, devWorldAssets.ts's placements). Brought in
// ONCE as unsaved edits so nothing done with them is lost; the keys are
// cleared after the next save or discard.
const OLD_KEYS = ['ascii-village-dev-layout', 'ascii-village-dev-worldassets', 'ascii-village-dev-removed-structs'];
function recoverOldEdits(doc: WorldDoc): { doc: WorldDoc; count: number } {
  let count = 0;
  const next = clone(doc);
  const known = new Map(buildStructEnts(doc).map((e) => [e.id, e]));
  try {
    const layout = JSON.parse(localStorage.getItem(OLD_KEYS[0]) ?? 'null') as {
      version?: number;
      place?: Record<string, { x: number; y: number }>;
    } | null;
    if (layout?.version === 1) {
      for (const [id, p] of Object.entries(layout.place ?? {})) {
        const e = known.get(id);
        if (!e || (e.x === p.x && e.y === p.y) || id.startsWith('house-')) continue;
        const added = next.added.find((a) => a.id === id);
        if (added) Object.assign(added, { x: p.x, y: p.y });
        else next.moved[id] = { ...next.moved[id], x: p.x, y: p.y };
        count++;
      }
    }
    const drafts = JSON.parse(localStorage.getItem(OLD_KEYS[1]) ?? 'null') as {
      version?: number;
      drafts?: { id: string; slug: string; x: number; y: number; scale: number; rotation: 0 | 1 | 2 | 3 }[];
    } | null;
    if (drafts?.version === 1) {
      for (const d of drafts.drafts ?? []) {
        const slug = d.slug.replace(/^built-/, '');
        if (!assetOf(slug)) continue;
        // already on the map at that spot (it made it into the old file)
        if (next.added.some((a) => a.asset === slug && a.x === d.x && a.y === d.y)) continue;
        next.added.push({ id: nextId(slug, next), asset: slug, x: d.x, y: d.y, scale: d.scale, rotation: d.rotation || undefined });
        count++;
      }
    }
  } catch {
    // unreadable old state: nothing to recover
  }
  return { doc: next, count };
}

function screenToWorld(
  clientX: number,
  clientY: number,
  el: HTMLElement | null,
  cam: CamSnapshot,
): { wx: number; wy: number } | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const fx = (clientX - r.left) / cam.dims.scale / cam.dims.charW;
  const fy = (clientY - r.top) / cam.dims.scale / cam.dims.lineH;
  return { wx: cam.camX + fx / cam.zoom, wy: cam.camY + fy / cam.zoom };
}

type Drag =
  | { type: 'object'; id: string; startX: number; startY: number; wx0: number; wy0: number; moved: boolean }
  // several objects at once (a group, a Shift+click selection), relative positions kept
  // `drill`: let go without moving and only this one stays selected (a click
  // on a member of the selected group)
  | { type: 'objects'; items: { id: string; x: number; y: number }[]; wx0: number; wy0: number; moved: boolean; drill?: string }
  | { type: 'marker'; id: string; moved: boolean }
  | { type: 'pan'; px0: number; py0: number; pan0: { x: number; y: number } }
  | { type: 'paint'; solid: boolean; done: Set<string> }
  | { type: 'ground' }
  | { type: 'brush'; b: BrushState; pts: [number, number][]; done: number; first: boolean }
  | { type: 'elevation' }
  // the Start screen tab's frame: moved by its handle, zoomed by its corner;
  // the title + buttons box and the player dragged inside it
  | { type: 'startView'; wx0: number; wy0: number; view0: { x: number; y: number }; moved: boolean }
  | { type: 'startZoom'; left: number; top: number; moved: boolean }
  | { type: 'startUi'; dx: number; dy: number; moved: boolean; v2?: boolean }
  | { type: 'startTitle'; dx: number; dy: number; moved: boolean; v2?: boolean }
  | { type: 'startSub'; dx: number; dy: number; moved: boolean }
  | { type: 'startPlayer'; dx: number; dy: number; moved: boolean }
  // the Colliders tab's boxes (in tiles): drawn from a corner, moved by the
  // grab point, resized by a corner against the opposite one
  | { type: 'boxDraw'; x0: number; y0: number; id: string; owner?: string; moved: boolean }
  | { type: 'boxMove'; id: string; dx: number; dy: number; moved: boolean }
  | { type: 'boxResize'; id: string; fx: number; fy: number; moved: boolean }
  // Shift-drag with a fence piece armed: a row of it, as long as the drag,
  // along whichever way the drag goes furthest (pieces end to end)
  | { type: 'row'; slug: string; x0: number; y0: number; wT: number; hT: number; ids: string[]; n: number; horiz: boolean; sign?: number; moved: boolean }
  | {
      type: 'island';
      idx: number;
      wx0: number;
      wy0: number;
      off0: { dx: number; dy: number };
      carry: { id: string; x: number; y: number }[];
      marks: { id: string; x: number; y: number }[];
      boxes: { id: string; x: number; y: number }[];
      dx: number;
      dy: number;
      moved: boolean;
    };

export function useWorldEditor(opts: {
  fieldRef: React.RefObject<HTMLElement | null>;
  camRef: React.MutableRefObject<CamSnapshot>;
  setPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  // true while something else owns the screen (a cinematic, a modal): E
  // doesn't open the editor then
  blocked: () => boolean;
}): WorldEditor {
  const { fieldRef, camRef, setPan } = opts;
  const blockedRef = useRef(opts.blocked);
  blockedRef.current = opts.blocked;

  // /start-editor: open from the start, on the Start screen tab
  const [open, setOpenState] = useState(START_EDITOR);
  const [tab, setTab] = useState<EditorTab>(START_EDITOR ? 'start' : 'objects');
  const [state, setState] = useState<Snapshot>(() => ({ ...clone(LOADED) }));
  const [saved, setSaved] = useState<Snapshot>(LOADED); // what's on disk, as far as we know
  const [recovered, setRecovered] = useState(0);
  const [undoStack, setUndoStack] = useState<Snapshot[]>([]);
  const [redoStack, setRedoStack] = useState<Snapshot[]>([]);
  const [selected, setSelectedOne] = useState<string | null>(null);
  // several objects selected: their ids (then `selected` is null)
  const [multi, setMulti] = useState<string[]>([]);
  const setSelected = (id: string | null) => {
    setMulti([]);
    setSelectedOne(id);
  };
  // the selection as a list (one or many objects; never markers)
  const selection: string[] = multi.length ? multi : selected && !selected.startsWith('marker:') ? [selected] : [];
  const setSelection = (ids: string[]) => {
    const uniq = [...new Set(ids)];
    if (uniq.length > 1) {
      setSelectedOne(null);
      setMulti(uniq);
    } else setSelected(uniq[0] ?? null);
  };
  const [armed, setArmed] = useState<WorldEditor['armed']>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number; wx: number; wy: number } | null>(null);
  const [showIds, setShowIds] = useState(false);
  const [showColliders, setShowColliders] = useState(false);
  const [maskEditFor, setMaskEditFor] = useState<string | null>(null);
  const [colliderMode, setColliderMode] = useState<'boxes' | 'tiles'>('boxes');
  const [selBox, setSelBox] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<EditorStatus | null>(null);
  const [structKey, setStructKey] = useState(0);
  const [islandCarry, setIslandCarry] = useState(true);
  const [islandDrag, setIslandDrag] = useState<number | null>(null);
  const dragRef = useRef<Drag | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  // /start-editor: every change goes straight to the start screens open in
  // other tabs (App.tsx useStartMap), unsaved — the layout and objects at
  // once, the ground paint a moment after a stroke
  const chanRef = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (!START_EDITOR || typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(START_MAP_CHANNEL);
    chanRef.current = ch;
    // a start screen that opens asks for the current state
    ch.onmessage = (ev: MessageEvent<{ ask?: boolean }>) => {
      if (ev.data?.ask) ch.postMessage({ doc: stateRef.current.doc, ground: groundDoc() });
    };
    let t = 0;
    const send = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => ch.postMessage({ ground: groundDoc() }), 300);
    };
    const off = onGroundEdit(send);
    const offLand = onLandEdit(send);
    return () => {
      off();
      offLand();
      window.clearTimeout(t);
      ch.close();
      chanRef.current = null;
    };
  }, []);
  useEffect(() => {
    chanRef.current?.postMessage({ doc: state.doc });
  }, [state.doc]);

  // bring in the old tools' unsaved work, once (the game's world only)
  useEffect(() => {
    if (START_EDITOR) return;
    const { doc, count } = recoverOldEdits(stateRef.current.doc);
    if (count > 0) {
      setState((s) => ({ ...s, doc }));
      setRecovered(count);
    }
  }, []);

  const assetMap = useMemo(() => resolveAssets(state.meta), [state.meta]);
  // the start screen's own objects are on the map only in its tab (the game
  // never has them)
  const withStart = open && tab === 'start' && state.doc.added.some((a) => a.startOnly);
  const structEnts = useMemo(
    () =>
      state.doc === LOADED.doc && state.meta === LOADED.meta && !withStart
        ? STRUCT_ENTS
        : buildLive(state.doc, assetMap, withStart ? 'all' : 'world'),
    // (not the whole doc: painting a transition changes no object)
    [state.doc.added, state.doc.moved, state.doc.removed, state.doc.colliders, state.doc.mitchyLook, state.meta, assetMap, withStart], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const structRef = useRef(structEnts);
  structRef.current = structEnts;

  // The terrain keeps its ground glyphs off every structure; repaint it once
  // the layout settles (not on every frame of a drag).
  useEffect(() => {
    if (structEnts === STRUCT_ENTS && structKey === 0) return;
    const t = window.setTimeout(() => {
      if (dragRef.current) return; // the drop re-runs this
      setLiveStructEnts(structEnts);
      resetTerrainStructs();
      setStructKey((k) => k + 1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [structEnts]); // eslint-disable-line react-hooks/exhaustive-deps

  // islands moved by undo / redo / discard: the world follows (a drag does
  // this on its drop instead, the ground being slow to redraw)
  const lastIslands = useRef(JSON.stringify(WORLD_DOC.islands ?? {}));
  useEffect(() => {
    const key = JSON.stringify(state.doc.islands ?? {});
    if (key === lastIslands.current || dragRef.current?.type === 'island') return;
    lastIslands.current = key;
    setIslandOffsets(state.doc.islands);
    resetTerrainStructs();
    setStructKey((k) => k + 1);
  }, [state.doc.islands]);

  // painted transitions: the ground follows the document (a stroke, undo, discard)
  useEffect(() => {
    if (!START_EDITOR) setTerrainStrokes(strokesOf(state.doc));
  }, [state.doc.strokes]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = useMemo(
    () =>
      JSON.stringify(state.doc) !== JSON.stringify(saved.doc) ||
      JSON.stringify(state.markers) !== JSON.stringify(saved.markers) ||
      JSON.stringify(state.meta) !== JSON.stringify(saved.meta),
    [state, saved],
  );
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  // closing the tab with unsaved changes asks first
  useEffect(() => {
    if (!dirty) return;
    const warn = (ev: BeforeUnloadEvent) => {
      ev.preventDefault();
      ev.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // status toasts fade on their own (errors stay until the next action)
  useEffect(() => {
    if (!status || status.kind === 'error') return;
    const t = window.setTimeout(() => setStatus(null), 3500);
    return () => window.clearTimeout(t);
  }, [status]);

  // Mitchy's look follows the edited doc at once (and back on undo / discard),
  // in the world and in every portrait of him
  const lookSlug = state.doc.mitchyLook;
  useEffect(() => applyMitchyLook(lookSlug), [lookSlug]);

  // ---- editing: every change goes through commit() ----
  const commit = useCallback((fn: (s: Snapshot) => Snapshot, record = true) => {
    const prev = stateRef.current;
    const next = fn(prev);
    if (next === prev) return;
    if (record) {
      setUndoStack((u) => [...u.slice(-199), prev]);
      setRedoStack([]);
    }
    stateRef.current = next;
    setState(next);
  }, []);

  const updateDoc = (fn: (d: WorldDoc) => void, record = true) =>
    commit((s) => {
      const doc = clone(s.doc);
      fn(doc);
      return { ...s, doc };
    }, record);

  const entOf = (id: string) => structRef.current.find((e) => e.id === id);

  function setPoseRaw(doc: WorldDoc, id: string, patch: Partial<WorldPose>) {
    const added = doc.added.find((a) => a.id === id);
    const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)) as Partial<WorldPose>;
    if (clean.rotation === 0) clean.rotation = undefined;
    // a look back at the drawing's own colours: none at all
    const lookSet = 'look' in patch;
    const look = cleanLook(patch.look);
    delete clean.look;
    if (added) {
      Object.assign(added, clean);
      if (added.rotation === undefined) delete added.rotation;
      if (lookSet) {
        if (look) added.look = look;
        else delete added.look;
      }
      return;
    }
    const base = BASE_ENTS.find((e) => e.id === id);
    if (!base) return;
    const cur = doc.moved[id] ?? { x: base.x, y: base.y };
    const pose: WorldPose = { ...cur, ...clean };
    if (lookSet) {
      if (look) pose.look = look;
      else delete pose.look;
    }
    if (pose.rotation === undefined) delete pose.rotation;
    if (pose.scale === undefined || pose.scale === base.scale) delete pose.scale;
    // back where it started: no entry at all
    if (pose.x === base.x && pose.y === base.y && pose.scale === undefined && !pose.rotation && !pose.look) delete doc.moved[id];
    else doc.moved[id] = pose;
  }

  function setPose(id: string, patch: Partial<WorldPose>, record = true) {
    updateDoc((d) => setPoseRaw(d, id, clampPose(id, patch)), record);
  }

  function setAdded(id: string, patch: Partial<Pick<WorldAdded, 'kind' | 'interactable' | 'asset'>>) {
    updateDoc((d) => {
      const a = d.added.find((x) => x.id === id);
      if (!a) return;
      // another design in the same place: it takes that design's own size
      if (patch.asset && patch.asset !== a.asset && assetMap.get(patch.asset)) {
        delete a.scale;
        delete a.water;
      }
      Object.assign(a, patch);
      const def = assetMap.get(a.asset);
      if (a.kind === undefined || a.kind === def?.kind) delete a.kind;
      if (a.interactable === undefined || a.interactable === def?.interactable) delete a.interactable;
    });
  }

  function resetPose(id: string) {
    updateDoc((d) => {
      const a = d.added.find((x) => x.id === id);
      if (a) {
        delete a.scale;
        delete a.rotation;
      } else delete d.moved[id];
    });
  }

  function remove(id: string) {
    if (id.startsWith('marker:')) {
      setMarker(id.slice(7), null);
      return;
    }
    if (locksOf(id).remove) {
      setStatus({ kind: 'info', text: `${id} can be moved, but the game needs it — it can't be removed.` });
      return;
    }
    updateDoc((d) => removeRaw(d, id));
    if (selected === id) setSelected(null);
  }
  function removeRaw(d: WorldDoc, id: string) {
    if (d.added.some((a) => a.id === id)) {
      d.added = d.added.filter((a) => a.id !== id);
    } else {
      const ids = id === 'house' ? BASE_ENTS.filter((e) => e.id === 'house' || e.id.startsWith('house-')).map((e) => e.id) : [id];
      for (const x of ids) {
        if (!d.removed.includes(x)) d.removed.push(x);
        delete d.moved[x];
      }
    }
    // a removed object leaves its group (a group of one is no group)
    if (d.groups) {
      d.groups = d.groups.map((g) => ({ ...g, members: g.members.filter((m) => m !== id) })).filter((g) => g.members.length > 1);
      if (!d.groups.length) delete d.groups;
    }
  }

  // ---- several objects: Shift+click selections and groups ----
  // the group `id` belongs to (members still on the map), if any
  function groupOf(id: string): WorldGroup | null {
    const g = (stateRef.current.doc.groups ?? []).find((x) => x.members.includes(id));
    if (!g) return null;
    const members = g.members.filter((m) => entOf(m));
    return members.length > 1 ? { ...g, members } : null;
  }
  const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  function removeSelection() {
    const ids = selection.filter((id) => {
      if (!locksOf(id).remove) return true;
      setStatus({ kind: 'info', text: `${id} can be moved, but the game needs it — it can't be removed.` });
      return false;
    });
    if (!ids.length) return;
    updateDoc((d) => ids.forEach((id) => removeRaw(d, id)));
    setSelected(null);
  }
  // Ctrl+G: the selection becomes one group (taking its members out of any
  // group they were in)
  function group() {
    const ids = selection;
    if (ids.length < 2) {
      setStatus({ kind: 'info', text: 'Select two or more objects to group (Shift+click).' });
      return;
    }
    let gid = '';
    updateDoc((d) => {
      const rest = (d.groups ?? []).map((g) => ({ ...g, members: g.members.filter((m) => !ids.includes(m)) })).filter((g) => g.members.length > 1);
      let n = 0;
      for (const g of d.groups ?? []) {
        const m = /^group-(\d+)$/.exec(g.id);
        if (m) n = Math.max(n, Number(m[1]));
      }
      gid = `group-${n + 1}`;
      d.groups = [...rest, { id: gid, members: [...ids] }];
    });
    setStatus({ kind: 'ok', text: `Grouped ${ids.length} objects (${gid}). Click one to select the group, click again for just that one.` });
  }
  // Ctrl+Shift+G: every group the selection touches dissolves
  function ungroup() {
    const ids = selection;
    const hit = (stateRef.current.doc.groups ?? []).filter((g) => g.members.some((m) => ids.includes(m)));
    if (!hit.length) {
      setStatus({ kind: 'info', text: 'Nothing grouped is selected.' });
      return;
    }
    updateDoc((d) => {
      d.groups = (d.groups ?? []).filter((g) => !hit.some((h) => h.id === g.id));
      if (!d.groups.length) delete d.groups;
    });
    setStatus({ kind: 'ok', text: `Ungrouped ${hit.map((g) => g.id).join(', ')}.` });
  }
  // a pose patch kept on the map, within its locks (setPose's rules)
  function clampPose(id: string, patch: Partial<WorldPose>): Partial<WorldPose> {
    const lock = locksOf(id);
    if (lock.scale) delete patch.scale;
    if (lock.rotate) delete patch.rotation;
    if (patch.scale !== undefined) patch.scale = round2(Math.min(SCALE_MAX, Math.max(SCALE_MIN, patch.scale)));
    if (patch.x !== undefined) patch.x = round2(Math.min(MAP_W - 1, Math.max(0, patch.x)));
    if (patch.y !== undefined) patch.y = round2(Math.min(MAP_H - 1, Math.max(0, patch.y)));
    // the garden keeps to whole tiles (its fence and gate collide tile by tile)
    if (id === 'garden-bed') {
      if (patch.x !== undefined) patch.x = Math.round(patch.x);
      if (patch.y !== undefined) patch.y = Math.round(patch.y);
    }
    return patch;
  }
  // move several objects by (dx, dy) tiles from where they were, in one edit
  function moveMany(items: { id: string; x: number; y: number }[], dx: number, dy: number, record: boolean) {
    updateDoc((d) => {
      for (const it of items) setPoseRaw(d, it.id, clampPose(it.id, { x: it.x + dx, y: it.y + dy }));
    }, record);
  }

  function restore(id: string) {
    updateDoc((d) => {
      const back = id === 'house' ? (x: string) => x === 'house' || x.startsWith('house-') : (x: string) => x === id;
      d.removed = d.removed.filter((x) => !back(x));
    });
    setSelected(id);
  }

  function duplicate(id: string) {
    const e = entOf(id);
    if (!e || locksOf(id).duplicate || !e.asset || !assetMap.get(e.asset)) {
      setStatus({ kind: 'info', text: `${id} can't be duplicated.` });
      return;
    }
    const slug = e.asset;
    let newId = '';
    updateDoc((d) => {
      newId = nextId(slug, d);
      const src = d.added.find((a) => a.id === id);
      d.added.push({
        ...(src ? clone(src) : {}),
        id: newId,
        asset: slug,
        x: Math.min(MAP_W - 1, e.x + 2),
        y: Math.min(MAP_H - 1, e.y + 1),
        scale: e.scale,
        ...(e.rotation ? { rotation: e.rotation } : {}),
      });
    });
    setSelected(newId);
  }

  // (re)lay a fence row: its pieces replace the ones it laid before, in one
  // undo step for the whole drag
  function layRow(d: Extract<Drag, { type: 'row' }>, n: number, first: boolean) {
    const def = assetMap.get(d.slug);
    if (!def) return;
    const ids: string[] = [];
    updateDoc((doc) => {
      doc.added = doc.added.filter((a) => !d.ids.includes(a.id));
      for (let i = 0; i < n; i++) {
        const id = nextId(d.slug, doc);
        ids.push(id);
        const x = d.horiz ? d.x0 + (d.sign ?? 1) * i * d.wT : d.x0;
        const y = d.horiz ? d.y0 : d.y0 + (d.sign ?? 1) * i * d.hT;
        if (x < 0 || y < 0) continue;
        doc.added.push({ id, asset: d.slug, x, y, scale: def.scale, ...(tab === 'start' && !START_EDITOR ? { startOnly: true as const } : {}) });
      }
    }, first);
    d.ids = ids;
    d.n = n;
    d.moved = !first;
    if (ids.length) setSelected(ids[ids.length - 1]);
  }

  function place(slug: string, x: number, y: number) {
    const def = assetMap.get(slug);
    if (!def) return;
    let newId = '';
    updateDoc((d) => {
      newId = nextId(slug, d);
      // placed in the Start screen tab: the start screen's own
      d.added.push({ id: newId, asset: slug, x, y, scale: def.scale, ...(tab === 'start' && !START_EDITOR ? { startOnly: true as const } : {}) });
    });
    setSelected(newId);
  }

  // ---- the start screen ----
  const startScreen = useMemo(() => startScreenOf(state.doc), [state.doc]);
  function loadDoc(doc: WorldDoc) {
    commit((s) => ({ ...s, doc: clone(doc) }));
    setSelected(null);
  }
  function setStartScreen(patch: Partial<StartScreen>, record = true) {
    updateDoc((d) => {
      const cur = startScreenOf(d);
      d.startScreen = {
        ...cur,
        ...patch,
        ui: { ...cur.ui, ...patch.ui },
        title: { ...cur.title, ...patch.title },
        subtitle: { ...cur.subtitle, ...patch.subtitle },
        design2: patch.design2 ?? cur.design2,
      };
    }, record);
  }
  function setSign(id: string, sign: SignSettings | null) {
    updateDoc((d) => {
      const a = d.added.find((x) => x.id === id);
      if (!a) return;
      // keep only what differs from the drawing
      const panels = (sign?.panels ?? []).map((p) => {
        const q: { flip?: boolean; tilt?: number } = {};
        if (p?.flip) q.flip = true;
        if (p?.tilt) q.tilt = Math.round(p.tilt);
        return q;
      });
      while (panels.length && !panels[panels.length - 1].flip && !panels[panels.length - 1].tilt) panels.pop();
      const clean: SignSettings = {};
      if (sign?.flip) clean.flip = true;
      if (panels.length) clean.panels = panels;
      if (clean.flip || clean.panels) a.sign = clean;
      else delete a.sign;
    });
  }
  // more water for a pond; the islet stays where it is on the map
  function setPondWater(id: string, water: PondWater | null) {
    updateDoc((d) => {
      const a = d.added.find((x) => x.id === id);
      const def = a && assetMap.get(a.asset);
      if (!a || !def || !canGrowWater(def)) return;
      const fine = (v: number) => Math.round(v * 1e4) / 1e4;
      const was = isleShift(def, cleanPondWater(a.water));
      const size = cleanPondWater(water);
      const now = isleShift(def, size);
      const k = def.fixedScale ? def.scale : (a.scale ?? def.scale);
      a.x = fine(a.x - ((now.ch - was.ch) * k) / TILE_CH); // (finer than round2: it adds up along the slider)
      a.y = fine(a.y - ((now.ln - was.ln) * k) / TILE_LN);
      if (size) a.water = size;
      else delete a.water;
    });
  }
  function setStartOnly(id: string, on: boolean) {
    updateDoc((d) => {
      const a = d.added.find((x) => x.id === id);
      if (!a) return;
      if (on) a.startOnly = true;
      else delete a.startOnly;
    });
  }
  // what the pointer is over in the Start screen tab, checked before objects
  function hitStart(wx: number, wy: number): 'view' | 'zoom' | 'ui' | 'title' | 'sub' | 'player' | null {
    const f = startFrame(startScreen);
    if (wx >= f.x - 1 && wx <= f.x + 26 && wy >= f.y - 2.5 && wy <= f.y + 0.5) return 'view';
    if (Math.abs(wx - (f.x + f.w)) <= 2.5 && Math.abs(wy - (f.y + f.h)) <= 1.5) return 'zoom';
    const p = startScreen.player;
    const px = p.x * TILE_CH, py = p.y * TILE_LN; // the sprite's top-left
    const pb = startPlayerBox(startScreen);
    if (wx >= px && wx <= px + pb.w && wy >= py && wy <= py + pb.h) return 'player';
    // the new design: the real title and buttons drawn in the frame
    // (EditorLayers LiveStartUi), hit where the page has them
    if (NEW_DESIGN) {
      const live = document.querySelector('.wed-start-live');
      if (!live) return null;
      const lr = live.getBoundingClientRect();
      if (!lr.width || !lr.height) return null;
      const inBox = (sel: string) => {
        const el = live.querySelector(sel);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        const x0 = f.x + ((r.left - lr.left) / lr.width) * f.w, x1 = f.x + ((r.right - lr.left) / lr.width) * f.w;
        const y0 = f.y + ((r.top - lr.top) / lr.height) * f.h, y1 = f.y + ((r.bottom - lr.top) / lr.height) * f.h;
        return wx >= x0 && wx <= x1 && wy >= y0 && wy <= y1;
      };
      if (inBox('.landing-actions')) return 'ui';
      if (inBox('.landing-pixeltitle')) return 'title';
      return null;
    }
    // the subtitle (a thin line: a little slack round it)
    if (Math.abs(wx - f.sub.cx) <= f.sub.w / 2 + 1 && Math.abs(wy - f.sub.cy) <= f.sub.h / 2 + 0.5) return 'sub';
    if (wx >= f.ui.x && wx <= f.ui.x + f.ui.w && wy >= f.ui.y && wy <= f.ui.y + f.ui.h) return 'ui';
    // the title picture (its unturned box)
    const t = f.title;
    if (Math.abs(wx - t.cx) <= t.w / 2 && Math.abs(wy - t.cy) <= t.h / 2) return 'title';
    return null;
  }

  function setMarker(id: string, pos: { x: number; y: number } | null, record = true) {
    if (!ALL_MARKER_IDS.has(id)) return;
    commit((s) => {
      const markers = { ...s.markers };
      if (pos) markers[id] = { x: Math.round(pos.x), y: Math.round(pos.y) };
      else delete markers[id];
      return { ...s, markers };
    }, record);
  }

  function setMeta(slug: string, patch: AssetMeta) {
    commit((s) => {
      const cur = { ...s.meta[slug], ...patch };
      for (const k of Object.keys(cur) as (keyof AssetMeta)[]) if (cur[k] === undefined || cur[k] === '') delete cur[k];
      const meta = { ...s.meta };
      if (Object.keys(cur).length) meta[slug] = cur;
      else delete meta[slug];
      return { ...s, meta };
    });
  }

  // ---- colliders ----
  // The Colliders tab's tiles: invisible walls on the map, nothing else. An
  // object collides by its own pixels (src/collision.ts); whether it does is
  // its collision switch (setCollision / setGroupCollision below).
  function toggleTile(tx: number, ty: number, solid: boolean, record: boolean) {
    const key = `${tx},${ty}`;
    const wall = (stateRef.current.doc.blockedTiles ?? []).includes(key);
    if (solid === wall) return; // already that way
    updateDoc((d) => {
      const tiles = new Set(d.blockedTiles ?? []);
      if (solid) tiles.add(key);
      else tiles.delete(key);
      if (tiles.size) d.blockedTiles = [...tiles].sort();
      else delete d.blockedTiles;
    }, record);
  }

  // ---- collision switches (src/collision.ts) ----
  // on/off for some objects (their own override), or null: back to their group
  function setCollision(ids: string[], on: boolean | null) {
    if (!ids.length) return;
    updateDoc((d) => {
      const c = (d.collision ??= {});
      const objects = { ...(c.objects ?? {}) };
      for (const id of ids) {
        if (on === null) delete objects[id];
        else objects[id] = on;
      }
      if (Object.keys(objects).length) c.objects = objects;
      else delete c.objects;
      if (!c.groups && !c.objects) delete d.collision;
    });
  }
  // on/off for a whole group (every copy of an asset); objects with their own
  // override keep it
  function setGroupCollision(groups: string[], on: boolean) {
    if (!groups.length) return;
    updateDoc((d) => {
      const c = (d.collision ??= {});
      c.groups = { ...(c.groups ?? {}) };
      for (const g of groups) c.groups[g] = on;
    });
  }

  // ---- custom collision masks (the Collision Mask Editor) ----
  // write one custom mask (null removes it) for one object or a whole asset type
  function putMask(d: WorldDoc, t: MaskTarget, cm: CustomMask | null) {
    const c = (d.collision ??= {});
    const key = 'object' in t ? 'objectMasks' : 'masks';
    const id = 'object' in t ? t.object : t.group;
    const map = { ...(c[key] ?? {}) };
    if (cm) map[id] = cm;
    else delete map[id];
    if (Object.keys(map).length) c[key] = map;
    else delete c[key];
  }
  function tidyCollision(d: WorldDoc) {
    const c = d.collision;
    if (c && !c.groups && !c.objects && !c.masks && !c.objectMasks) delete d.collision;
  }
  function setCustomMask(t: MaskTarget, cm: CustomMask | null, record = true) {
    const c = stateRef.current.doc.collision;
    const cur = 'object' in t ? c?.objectMasks?.[t.object] : c?.masks?.[t.group];
    if (!cur && !cm) return;
    updateDoc((d) => {
      putMask(d, t, cm);
      tidyCollision(d);
    }, record);
  }
  // Auto / Custom / Off for one object or a whole asset type, in one undo
  // step. Auto and Custom switch collision on (Off is the existing switch);
  // Custom starts from `init` (the mask in force) the first time.
  function setMaskMode(t: MaskTarget, mode: MaskMode, opts: { groupOn: boolean; init?: CustomMask }) {
    updateDoc((d) => {
      const c = (d.collision ??= {});
      if ('object' in t) {
        const objects = { ...(c.objects ?? {}) };
        if (mode === 'off') objects[t.object] = false;
        else if (objects[t.object] === false) {
          if (opts.groupOn) delete objects[t.object];
          else objects[t.object] = true;
        } else if (!opts.groupOn && objects[t.object] === undefined) objects[t.object] = true;
        if (Object.keys(objects).length) c.objects = objects;
        else delete c.objects;
        if (mode === 'auto') putMask(d, t, null);
        if (mode === 'custom' && !c.objectMasks?.[t.object] && opts.init) putMask(d, t, opts.init);
      } else {
        const groups = { ...(c.groups ?? {}) };
        if (mode === 'off') groups[t.group] = false;
        else if (!opts.groupOn) groups[t.group] = true;
        if (Object.keys(groups).length) c.groups = groups;
        else delete c.groups;
        if (mode === 'auto') putMask(d, t, null);
        if (mode === 'custom' && !c.masks?.[t.group] && opts.init) putMask(d, t, opts.init);
      }
      tidyCollision(d);
    });
  }

  // ---- collider boxes (Colliders tab) ----
  const BOX_MIN = 0.25;
  const boxesNow = () => placedBoxes(stateRef.current.doc, structRef.current);
  // set a box from where it stands on the map (back to its owner's frame)
  function putBox(doc: WorldDoc, b: ColliderBox) {
    const list = (doc.colliderBoxes ??= []);
    const o = b.owner ? structRef.current.find((e) => e.id === b.owner) : undefined;
    const stored: ColliderBox = { id: b.id, x: round2(b.x - (o?.x ?? 0)), y: round2(b.y - (o?.y ?? 0)), w: round2(b.w), h: round2(b.h) };
    if (o) stored.owner = o.id;
    const i = list.findIndex((x) => x.id === b.id);
    if (i >= 0) list[i] = stored;
    else list.push(stored);
  }
  function removeBox(id: string) {
    updateDoc((d) => {
      d.colliderBoxes = (d.colliderBoxes ?? []).filter((b) => b.id !== id);
      if (!d.colliderBoxes.length) delete d.colliderBoxes;
    });
    setSelBox((cur) => (cur === id ? null : cur));
  }
  function clearBoxes() {
    updateDoc((d) => {
      delete d.colliderBoxes;
    });
    setSelBox(null);
  }
  // the box rectangle between two points, snapped (q per tile), at least BOX_MIN
  function rectOf(ax: number, ay: number, bx: number, by: number, q: number) {
    const sn = (v: number) => Math.round(v * q) / q;
    let x0 = sn(Math.min(ax, bx)), x1 = sn(Math.max(ax, bx));
    let y0 = sn(Math.min(ay, by)), y1 = sn(Math.max(ay, by));
    if (x1 - x0 < BOX_MIN) x1 = x0 + BOX_MIN;
    if (y1 - y0 < BOX_MIN) y1 = y0 + BOX_MIN;
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  // what's under the pointer (in tiles): the selected box's x / a corner /
  // inside, else any box
  function hitBox(px: number, py: number): { id: string; part: 'x' | 'corner' | 'inside'; fx?: number; fy?: number } | null {
    const all = boxesNow();
    const sel = all.find((b) => b.id === selBox);
    if (sel) {
      const r = 0.35;
      if (Math.abs(px - (sel.x + sel.w + 0.3)) <= r && Math.abs(py - (sel.y - 0.3)) <= r) return { id: sel.id, part: 'x' };
      for (const [cx, cy, fx, fy] of [
        [sel.x, sel.y, sel.x + sel.w, sel.y + sel.h],
        [sel.x + sel.w, sel.y, sel.x, sel.y + sel.h],
        [sel.x, sel.y + sel.h, sel.x + sel.w, sel.y],
        [sel.x + sel.w, sel.y + sel.h, sel.x, sel.y],
      ])
        if (Math.abs(px - cx) <= 0.25 && Math.abs(py - cy) <= 0.25) return { id: sel.id, part: 'corner', fx, fy };
    }
    for (let i = all.length - 1; i >= 0; i--) {
      const b = all[i];
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return { id: b.id, part: 'inside' };
    }
    return null;
  }

  function clearBlockedTiles() {
    updateDoc((d) => {
      delete d.blockedTiles;
    });
  }

  function resetCollider(slug: string) {
    updateDoc((d) => {
      delete d.colliders[slug];
    });
  }

  // ---- the Brushes tab ----
  // Paints what the stroke has gained since the last call. The plants of the
  // edge brush come last, when the line they stand along is settled.
  const lastStroke = useRef<{ tool: BrushState['tool']; pts: [number, number][]; after: WorldDoc } | null>(null);
  const [, brushDone] = useState(0);
  function brushMore(d: Extract<Drag, { type: 'brush' }>, end: boolean) {
    const t = terrainStroke(d.b);
    const plantsNow = d.b.tool === 'grass' || d.b.tool === 'bush' || d.b.erase || end;
    const from = d.b.tool === 'edge' && !d.b.erase ? 0 : d.done;
    commit((s) => {
      let { doc } = s;
      if (t && (d.done < d.pts.length || d.first)) {
        const strokes = strokesOf(doc);
        // (a path's last point is only there once it is long enough to have a direction)
        const now = { ...t, pts: d.pts.slice(), ...(t.tool === 'path' ? { w: d.pts.map(() => d.b.values.path.width) } : {}) };
        doc = { ...doc, strokes: [...(d.first ? strokes : strokes.slice(0, -1)), now] };
        setTerrainStrokes(strokesOf(doc));
      }
      if (d.b.tool === 'path') {
        const strokes = strokesOf(doc);
        if (!t) {
          // the eraser and the width tool work on the paths that are there
          const next = d.done < d.pts.length ? changePaths(d.b, strokes, d.pts, d.done) : null;
          if (next) doc = { ...doc, strokes: next };
        } else if (end && !d.first && d.pts.length > 1) {
          doc = { ...doc, strokes: [...strokes.slice(0, -1), finishPath(strokes[strokes.length - 1], d.b, structRef.current)] };
        } else if (end && !d.first) doc = { ...doc, strokes: strokes.slice(0, -1) }; // a click draws no path
        if (strokesOf(doc) !== strokes) setTerrainStrokes(strokesOf(doc));
      } else if (plantsNow) {
        const added = d.b.erase
          ? eraseAlong(d.b, d.pts, from, doc.added, assetMap)
          : [...doc.added, ...plantAlong(d.b, d.pts, from, doc.added, structRef.current, assetMap)];
        if (added.length !== doc.added.length) {
          const left = new Set(added.map((a) => a.id));
          doc = { ...doc, added, ...(d.b.erase && doc.groups ? { groups: doc.groups.map((g) => ({ ...g, members: g.members.filter((m) => left.has(m) || !doc.added.some((a) => a.id === m)) })).filter((g) => g.members.length > 1) } : {}) };
        }
      }
      if (doc === s.doc) return s;
      if (d.first) firstRef.current = true;
      return { ...s, doc };
    }, d.first);
    if (firstRef.current) d.first = false;
    firstRef.current = false;
    d.done = d.pts.length;
    if (end) {
      lastStroke.current = d.first ? null : { tool: d.b.tool, pts: d.pts, after: stateRef.current.doc };
      brushDone((n) => n + 1);
    }
  }
  const firstRef = useRef(false); // the stroke changed something: later parts join its undo step
  const canRepaintStroke = !!lastStroke.current && lastStroke.current.after === state.doc && undoStack.length > 0;
  function repaintStroke() {
    const l = lastStroke.current;
    if (!l || !canRepaintStroke) return;
    undo();
    setTerrainStrokes(strokesOf(stateRef.current.doc));
    brushMore({ type: 'brush', b: clone({ ...brushState, tool: l.tool }), pts: l.pts, done: 0, first: true }, true);
  }

  // ---- undo / redo ----
  function undo() {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    // the state now, read before stateRef moves on (the updater runs later)
    const cur = stateRef.current;
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, cur]);
    stateRef.current = prev;
    setState(prev);
  }
  function redo() {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    const cur = stateRef.current;
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, cur]);
    stateRef.current = next;
    setState(next);
  }

  // ---- save / discard ----
  async function save() {
    if (saving) return;
    // /start-editor: Ctrl+S saves the start map's ground paint too
    if (START_EDITOR && groundDirty()) {
      try {
        const res = await fetch('/__dev/save-startground', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(groundDoc()),
        });
        if (!res.ok) throw new Error(await res.text());
        markGroundSaved();
        if (!dirtyRef.current) return setStatus({ kind: 'ok', text: 'Saved src/data/startground.json — commit & push to update the start screen.' });
      } catch (err) {
        return setStatus({ kind: 'error', text: `Ground not saved: ${String(err)}` });
      }
    }
    // the cliff brush's ground
    let cliffs = false;
    if (NEW_LAYOUT && elevationDirty()) {
      try {
        const res = await fetch(saveUrl('/__dev/save-elevation'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(elevationDoc()) });
        if (!res.ok) throw new Error(await res.text());
        markElevationSaved();
        cliffs = true;
      } catch (err) {
        return setStatus({ kind: 'error', text: `Cliffs not saved: ${String(err)}` });
      }
    }
    if (!dirtyRef.current) {
      setStatus(cliffs ? { kind: 'ok', text: 'Saved the cliffs (elevation.json) — commit & push to update the game.' } : { kind: 'info', text: 'Nothing to save.' });
      return;
    }
    setSaving(true);
    const s = stateRef.current;
    try {
      const res = await fetch(saveUrl('/__dev/save-world'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // /start-editor writes the start map (startmap.json), never world.json
          docs: START_EDITOR ? { startmap: s.doc, meta: s.meta } : { world: s.doc, markers: s.markers, meta: s.meta },
          base: START_EDITOR
            ? { startmap: docHash(saved.doc), meta: docHash(saved.meta) }
            : { world: docHash(saved.doc), markers: docHash(saved.markers), meta: docHash(saved.meta) },
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; files?: string[]; saved?: string[] };
      if (res.status === 409) {
        setStatus({
          kind: 'error',
          text: `Not saved: ${(body.files ?? []).join(', ')} changed on disk since this page loaded. Reload to get the new version (your unsaved edits here will be lost), or discard.`,
        });
      } else if (!res.ok) {
        setStatus({
          kind: 'error',
          text:
            res.status === 404
              ? 'Not saved: saving only works under `pnpm dev`.'
              : `Not saved: ${body.error ?? res.statusText}`,
        });
      } else {
        setSaved(s);
        setRecovered(0);
        for (const k of OLD_KEYS) localStorage.removeItem(k);
        setStatus({ kind: 'ok', text: `Saved ${(body.saved ?? []).join(', ')} — commit & push to update the game.` });
      }
    } catch (err) {
      setStatus({ kind: 'error', text: `Not saved: ${String(err)}` });
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    if (!dirtyRef.current && !recovered) return;
    if (!window.confirm('Throw away every change since the last save?')) return;
    commit(() => clone(saved));
    setRecovered(0);
    for (const k of OLD_KEYS) localStorage.removeItem(k);
    setSelected(null);
    setStatus({ kind: 'info', text: 'Changes discarded.' });
  }

  // ---- open / close ----
  function setOpen(v: boolean) {
    if (START_EDITOR && !v) return; // the start editor is only the editor
    setOpenState(v);
    if (!v) {
      dragRef.current = null;
      setArmed(null);
      setCursor(null);
    }
  }

  // E toggles the editor (not while typing, or while a cinematic/modal owns
  // the screen)
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key.toLowerCase() !== 'e' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const el = document.activeElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el as HTMLElement).isContentEditable)) return;
      if (!openRef.current && blockedRef.current()) return;
      ev.preventDefault();
      setOpen(!openRef.current);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const openRef = useRef(open);
  openRef.current = open;

  // ---- keyboard, while open (App.tsx forwards every keydown here) ----
  function onKey(ev: KeyboardEvent) {
    const k = ev.key.toLowerCase();
    const el = document.activeElement;
    const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
    const mod = ev.ctrlKey || ev.metaKey;
    if (mod && k === 's') {
      ev.preventDefault();
      if (!ev.repeat) void save();
      return;
    }
    if (typing) return;
    if (mod && k === 'z') {
      ev.preventDefault();
      if (tab === 'brushes' && brushState.tool === 'cliff') ev.shiftKey ? redoElevation() : undoElevation();
      else if (ev.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && k === 'y') {
      ev.preventDefault();
      if (tab === 'brushes' && brushState.tool === 'cliff') redoElevation();
      else redo();
      return;
    }
    // Ctrl+G groups the selection, Ctrl+Shift+G ungroups (Cmd on a Mac)
    if (mod && k === 'g') {
      ev.preventDefault();
      if (ev.repeat) return;
      if (ev.shiftKey) ungroup();
      else group();
      return;
    }
    if (mod && k === 'd') {
      ev.preventDefault();
      if (selected && !selected.startsWith('marker:')) duplicate(selected);
      return;
    }
    if (k === 'escape' && selBox) {
      setSelBox(null);
      return;
    }
    if ((k === 'delete' || k === 'backspace') && selBox) {
      ev.preventDefault();
      removeBox(selBox);
      return;
    }
    if (k === 'escape') {
      if (armed) setArmed(null);
      else if (selected || multi.length) setSelected(null);
      else setOpen(false);
      return;
    }
    if (k === 'delete' || k === 'backspace') {
      ev.preventDefault();
      if (multi.length) removeSelection();
      else if (selected) remove(selected);
      return;
    }
    if (k === 'r' && selected && !selected.startsWith('marker:')) {
      const e = entOf(selected);
      if (e) setPose(selected, { rotation: ((((e.rotation ?? 0) + (ev.shiftKey ? 3 : 1)) % 4) as 0 | 1 | 2 | 3) });
      return;
    }
    if ((k === '+' || k === '=' || k === '-') && selected && !selected.startsWith('marker:')) {
      const e = entOf(selected);
      if (e) setPose(selected, { scale: (e.scale ?? 1) * (k === '-' ? 1 / 1.1 : 1.1) });
      return;
    }
    // arrows nudge the selection by an eighth of a tile (Shift: a whole
    // tile; markers whole tiles, Shift 5); with nothing selected
    // they pan like WASD
    const arrows: Record<string, [number, number]> = {
      arrowleft: [-1, 0],
      arrowright: [1, 0],
      arrowup: [0, -1],
      arrowdown: [0, 1],
    };
    const wasd: Record<string, [number, number]> = { a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
    if (arrows[k] && multi.length) {
      ev.preventDefault();
      const [dx, dy] = arrows[k];
      const step = ev.shiftKey ? 1 : 1 / FINE;
      const items = multi.map((id) => entOf(id)).filter((e): e is Ent => !!e).map((e) => ({ id: e.id, x: e.x, y: e.y }));
      moveMany(items, dx * step, dy * step, true);
      return;
    }
    if (arrows[k] && selected) {
      ev.preventDefault();
      const [dx, dy] = arrows[k];
      if (selected.startsWith('marker:')) {
        const step = ev.shiftKey ? 5 : 1;
        const id = selected.slice(7);
        const p = stateRef.current.markers[id];
        if (p) setMarker(id, { x: p.x + dx * step, y: p.y + dy * step });
      } else {
        const step = ev.shiftKey ? 1 : 1 / FINE;
        const e = entOf(selected);
        if (e) setPose(selected, { x: snapTo(e.x + dx * step, false), y: snapTo(e.y + dy * step, false) });
      }
      return;
    }
    const pan = wasd[k] ?? arrows[k];
    if (pan) {
      ev.preventDefault();
      const cam = camRef.current;
      const step = (ev.shiftKey ? 40 : 12) / cam.zoom;
      setPan((p) => ({ x: p.x + pan[0] * step * 2, y: p.y + pan[1] * step }));
    }
  }

  function onWheelScale(deltaY: number): boolean {
    if (!selected || selected.startsWith('marker:')) return false;
    const e = entOf(selected);
    if (!e) return false;
    setPose(selected, { scale: (e.scale ?? 1) * Math.exp(-deltaY * 0.0015) });
    return true;
  }

  // ---- mouse on the map (App.tsx's editor layer) ----
  const toWorld = (ev: { clientX: number; clientY: number }) =>
    screenToWorld(ev.clientX, ev.clientY, fieldRef.current, camRef.current);

  function hitMarker(wx: number, wy: number): string | null {
    let hit: string | null = null;
    for (const [id, p] of Object.entries(stateRef.current.markers)) {
      const cx = (p.x + 0.5) * TILE_CH;
      const cy = (p.y + 0.5) * TILE_LN;
      if (Math.abs(wx - cx) <= TILE_CH && Math.abs(wy - cy) <= TILE_LN * 1.5) hit = id;
    }
    return hit;
  }

  function hitObject(wx: number, wy: number): Ent | null {
    let best: Ent | null = null;
    let bestZ = -Infinity;
    for (const e of structRef.current) {
      if (!isEditable(e) || !hitsGlyph(e, wx, wy)) continue;
      const z = stackOf(e);
      if (z >= bestZ) {
        best = e;
        bestZ = z;
      }
    }
    return best;
  }

  function ghostFor(slug: string, wx: number, wy: number): EditorGhost | null {
    const def = assetMap.get(slug);
    if (!def) return null;
    const { w: wT, h: hT } = exactTiles(def.sprite, def.scale, def.footRows);
    // the asset's base sits on the cursor, centred
    return {
      slug,
      x: Math.max(0, snapTo(wx / TILE_CH - wT / 2, false)),
      y: Math.max(0, snapTo(wy / TILE_LN - hT + 0.5, false)),
      sprite: def.sprite,
      colors: def.colors,
      bg: def.bg,
      palette: def.palette,
      scale: def.scale,
    };
  }

  const pointer: WorldEditor['pointer'] = {
    onPointerDown(ev) {
      if (ev.button !== 0) return;
      const w = toWorld(ev);
      if (!w) return;
      (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
      const tx = Math.floor(w.wx / TILE_CH);
      const ty = Math.floor(w.wy / TILE_LN);

      if (armed?.type === 'asset') {
        const g = ghostFor(armed.id, w.wx, w.wy);
        // a fence piece with Shift: drag out a row of it (see 'row' below)
        const def = assetMap.get(armed.id);
        if (g && def && ev.shiftKey && (def.kind === 'fence' || def.kind === 'gate')) {
          // end to end by their exact size (to the eighth of a tile)
          const ex = exactTiles(def.sprite, def.scale, def.footRows);
          const wT = snapTo(ex.w, false), hT = snapTo(ex.h, false);
          dragRef.current = { type: 'row', slug: g.slug, x0: g.x, y0: g.y, wT, hT, ids: [], n: 0, horiz: true, moved: false };
          layRow(dragRef.current, 1, true);
          return;
        }
        if (g) place(g.slug, g.x, g.y);
        if (!ev.shiftKey) setArmed(null); // Shift keeps stamping
        return;
      }
      if (armed?.type === 'marker') {
        setMarker(armed.id, { x: tx, y: ty });
        setSelected(`marker:${armed.id}`);
        setArmed(null);
        return;
      }
      // Islands tab: grab an island (its land or the sea right round it)
      if (tab === 'islands') {
        const hit = nearestIsland(w.wx / TILE_CH, w.wy / TILE_LN);
        if (hit.nd > 1.15) return;
        const idx = hit.idx;
        const off0 = stateRef.current.doc.islands?.[idx] ?? { dx: 0, dy: 0 };
        // what stands on it (or just off its shore, like a boat): its centre
        // tile's nearest island is this one
        const onIt = (x: number, y: number) => {
          const n = nearestIsland(x, y);
          return n.idx === idx && n.nd < 1.3;
        };
        const carry = islandCarry
          ? structRef.current
              .filter((e) => !e.id.startsWith('house-') && e.kind !== 'hotspot')
              .filter((e) => {
                const { wT, hT } = spriteTiles(e.sprite, e.scale, e.rotation);
                return onIt(e.x + wT / 2, e.y + hT / 2);
              })
              .map((e) => ({ id: e.id, x: e.x, y: e.y }))
          : [];
        const marks = islandCarry
          ? Object.entries(stateRef.current.markers)
              .filter(([, p]) => p && onIt(p.x, p.y))
              .map(([id, p]) => ({ id, x: p!.x, y: p!.y }))
          : [];
        const boxes = islandCarry
          ? (stateRef.current.doc.colliderBoxes ?? []).filter((b) => !b.owner && onIt(b.x + b.w / 2, b.y + b.h / 2)).map((b) => ({ id: b.id, x: b.x, y: b.y }))
          : [];
        dragRef.current = { type: 'island', idx, wx0: w.wx, wy0: w.wy, off0: { dx: off0.dx, dy: off0.dy }, carry, marks, boxes, dx: 0, dy: 0, moved: false };
        setIslandDrag(idx);
        return;
      }
      // Ground tab: drag paints with the brush (ground.ts)
      if (tab === 'ground') {
        beginStroke(w.wx, w.wy);
        dragRef.current = { type: 'ground' };
        return;
      }
      // Brushes tab: cliffs, paths, grass, transitions, bushes (plantBrush.ts)
      if (tab === 'brushes' && brushState.tool === 'cliff') {
        beginElevationStroke(w.wx, w.wy);
        dragRef.current = { type: 'elevation' };
        return;
      }
      if (tab === 'brushes') {
        const d: Drag = { type: 'brush', b: clone(brushState), pts: [[r1(w.wx), r1(w.wy)]], done: 0, first: true };
        dragRef.current = d;
        brushMore(d, false);
        return;
      }
      // Elevation tab: drag paints levels, stairs or slopes (elevation.ts)
      if (tab === 'elevation') {
        beginElevationStroke(w.wx, w.wy);
        dragRef.current = { type: 'elevation' };
        return;
      }
      // Colliders tab, boxes: draw, select, move, resize, delete
      if (tab === 'colliders' && colliderMode === 'boxes') {
        const px = w.wx / TILE_CH;
        const py = w.wy / TILE_LN;
        const h = hitBox(px, py);
        if (h?.part === 'x') {
          removeBox(h.id);
          return;
        }
        if (h?.part === 'corner') {
          dragRef.current = { type: 'boxResize', id: h.id, fx: h.fx!, fy: h.fy!, moved: false };
          return;
        }
        if (h) {
          const b = boxesNow().find((x) => x.id === h.id)!;
          setSelBox(h.id);
          dragRef.current = { type: 'boxMove', id: h.id, dx: px - b.x, dy: py - b.y, moved: false };
          return;
        }
        setSelBox(null);
        // a new box: on an object it belongs to that object (moves with it)
        const owner = hitObject(w.wx, w.wy) ?? undefined;
        const q = ev.shiftKey ? 1 : 4;
        dragRef.current = {
          type: 'boxDraw',
          x0: Math.round(px * q) / q,
          y0: Math.round(py * q) / q,
          id: `box-${Date.now().toString(36)}`,
          owner: owner?.id,
          moved: false,
        };
        return;
      }
      // Colliders tab: every click toggles the tile under it
      if (tab === 'colliders') {
        const solid = !(stateRef.current.doc.blockedTiles ?? []).includes(`${tx},${ty}`);
        dragRef.current = { type: 'paint', solid, done: new Set([`${tx},${ty}`]) };
        toggleTile(tx, ty, solid, true);
        return;
      }
      if (tab === 'start') {
        const h = hitStart(w.wx, w.wy);
        const ss = startScreen;
        if (h === 'view') {
          dragRef.current = { type: 'startView', wx0: w.wx, wy0: w.wy, view0: ss.view, moved: false };
          return;
        }
        if (h === 'zoom') {
          const f = startFrame(ss);
          dragRef.current = { type: 'startZoom', left: f.x, top: f.y, moved: false };
          return;
        }
        if (h === 'player') {
          dragRef.current = { type: 'startPlayer', dx: w.wx / TILE_CH - ss.player.x, dy: w.wy / TILE_LN - ss.player.y, moved: false };
          return;
        }
        // objects in front of the title box win the click
        const e = hitObject(w.wx, w.wy);
        if (h === 'sub' && !e) {
          const f = startFrame(ss);
          dragRef.current = { type: 'startSub', dx: (w.wx - f.x) / f.w - ss.subtitle.x, dy: (w.wy - f.y) / f.h - ss.subtitle.y, moved: false };
          return;
        }
        if (NEW_DESIGN && (h === 'title' || h === 'ui') && !e) {
          // the new design's title / buttons: their x / y (startScreen.design2)
          const f = startFrame(ss);
          const cur = h === 'title' ? { ...START_DESIGN2_DEFAULT.title, ...ss.design2.title } : { ...START_DESIGN2_DEFAULT.buttons, ...ss.design2.buttons };
          const dx = (w.wx - f.x) / f.w - cur.x, dy = (w.wy - f.y) / f.h - cur.y;
          dragRef.current = h === 'title' ? { type: 'startTitle', dx, dy, moved: false, v2: true } : { type: 'startUi', dx, dy, moved: false, v2: true };
          return;
        }
        if (h === 'title' && !e) {
          const f = startFrame(ss);
          dragRef.current = { type: 'startTitle', dx: (w.wx - f.x) / f.w - ss.title.x, dy: (w.wy - f.y) / f.h - ss.title.y, moved: false };
          return;
        }
        if (h === 'ui' && !e) {
          const f = startFrame(ss);
          dragRef.current = { type: 'startUi', dx: (w.wx - f.x) / f.w - ss.ui.x, dy: (w.wy - f.y) / f.h - ss.ui.y, moved: false };
          return;
        }
      }
      const m = tab === 'markers' || tab === 'objects' ? hitMarker(w.wx, w.wy) : null;
      if (m) {
        setSelected(`marker:${m}`);
        dragRef.current = { type: 'marker', id: m, moved: false };
        return;
      }
      const e = hitObject(w.wx, w.wy);
      if (e) {
        const cur = selection;
        const g = groupOf(e.id);
        let next: string[];
        let drill: string | undefined;
        if (ev.shiftKey) {
          // Shift+click adds / takes away the object (its whole group, unless
          // the selection is already inside that group)
          const inside = g && cur.length > 0 && cur.every((id) => g.members.includes(id)) && !sameSet(cur, g.members);
          const unit = g && !inside ? g.members : [e.id];
          next = unit.every((id) => cur.includes(id)) ? cur.filter((id) => !unit.includes(id)) : [...cur, ...unit.filter((id) => !cur.includes(id))];
        } else if (cur.length > 1 && cur.includes(e.id) && !(g && sameSet(cur, g.members))) {
          next = cur; // part of a Shift+click selection: drag them all
        } else if (g && sameSet(cur, g.members)) {
          // the group is selected: a drag moves it, a click picks just this one
          next = cur;
          drill = e.id;
        } else if (g) {
          // first click: the whole group; already inside it: just this one
          const drilled = cur.length === 1 && g.members.includes(cur[0]);
          next = drilled ? [e.id] : g.members;
        } else next = [e.id];
        setSelection(next);
        if (!next.includes(e.id)) return; // Shift+click took it away
        if (next.length === 1) {
          dragRef.current = { type: 'object', id: e.id, startX: e.x, startY: e.y, wx0: w.wx, wy0: w.wy, moved: false };
        } else {
          const items = next.map((id) => entOf(id)).filter((x): x is Ent => !!x).map((x) => ({ id: x.id, x: x.x, y: x.y }));
          dragRef.current = { type: 'objects', items, wx0: w.wx, wy0: w.wy, moved: false, drill };
        }
        return;
      }
      if (ev.shiftKey && selection.length) return; // Shift+click beside: keep the selection
      setSelected(null);
      dragRef.current = { type: 'pan', px0: ev.clientX, py0: ev.clientY, pan0: { x: camRef.current.panX, y: camRef.current.panY } };
    },
    onPointerMove(ev) {
      const w = toWorld(ev);
      if (!w) return;
      const tx = Math.floor(w.wx / TILE_CH);
      const ty = Math.floor(w.wy / TILE_LN);
      setCursor((c) =>
        c && c.x === tx && c.y === ty && armed?.type !== 'asset' && tab !== 'ground' && tab !== 'elevation' && tab !== 'brushes' ? c : { x: tx, y: ty, wx: w.wx, wy: w.wy },
      );
      const d = dragRef.current;
      if (!d) return;
      if (d.type === 'pan') {
        const cam = camRef.current;
        const k = cam.dims.scale * cam.zoom;
        setPan({
          x: d.pan0.x - (ev.clientX - d.px0) / k / cam.dims.charW,
          y: d.pan0.y - (ev.clientY - d.py0) / k / cam.dims.lineH,
        });
      } else if (d.type === 'object') {
        // eighth-tile steps from where it started (keeps a fractional anchor
        // like the house's 27.85); Shift = whole tiles
        const q = ev.shiftKey ? 1 : FINE;
        const dx = Math.round(((w.wx - d.wx0) / TILE_CH) * q) / q;
        const dy = Math.round(((w.wy - d.wy0) / TILE_LN) * q) / q;
        if (!d.moved && dx === 0 && dy === 0) return;
        setPose(d.id, { x: d.startX + dx, y: d.startY + dy }, !d.moved);
        d.moved = true;
      } else if (d.type === 'objects') {
        const q = ev.shiftKey ? 1 : FINE;
        const dx = Math.round(((w.wx - d.wx0) / TILE_CH) * q) / q;
        const dy = Math.round(((w.wy - d.wy0) / TILE_LN) * q) / q;
        if (!d.moved && dx === 0 && dy === 0) return;
        moveMany(d.items, dx, dy, !d.moved);
        d.moved = true;
      } else if (d.type === 'marker') {
        const p = stateRef.current.markers[d.id];
        if (p && p.x === tx && p.y === ty) return;
        setMarker(d.id, { x: tx, y: ty }, !d.moved);
        d.moved = true;
      } else if (d.type === 'startView') {
        const q = ev.shiftKey ? 4 : 1;
        const dx = Math.round(((w.wx - d.wx0) / TILE_CH) * q) / q;
        const dy = Math.round(((w.wy - d.wy0) / TILE_LN) * q) / q;
        if (!d.moved && dx === 0 && dy === 0) return;
        setStartScreen({ view: { x: d.view0.x + dx, y: d.view0.y + dy } }, !d.moved);
        d.moved = true;
      } else if (d.type === 'startZoom') {
        // the corner follows the pointer, the top-left corner stays put
        const z1 = startFrame({ ...startScreen, zoom: 1 }).w;
        const zoom = Math.round(Math.min(3, Math.max(0.4, z1 / Math.max(8, w.wx - d.left))) * 100) / 100;
        const f = startFrame({ ...startScreen, zoom });
        setStartScreen({ zoom, view: { x: round2((d.left + f.w / 2) / TILE_CH), y: round2((d.top + f.h / 2) / TILE_LN) } }, !d.moved);
        d.moved = true;
      } else if (d.type === 'startPlayer') {
        const q = ev.shiftKey ? 4 : 1;
        const x = Math.round((w.wx / TILE_CH - d.dx) * q) / q;
        const y = Math.round((w.wy / TILE_LN - d.dy) * q) / q;
        const p = startScreen.player;
        if (p.x === x && p.y === y) return;
        setStartScreen({ player: { ...p, x, y } }, !d.moved);
        d.moved = true;
      } else if ((d.type === 'startUi' || d.type === 'startTitle') && d.v2) {
        const f = startFrame(startScreen);
        const r = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 400) / 400;
        const x = r((w.wx - f.x) / f.w - d.dx);
        const y = r((w.wy - f.y) / f.h - d.dy);
        const d2 = startScreen.design2;
        const part = d.type === 'startTitle' ? 'title' : 'buttons';
        const cur = d2[part];
        if (cur?.x === x && cur?.y === y) return;
        setStartScreen({ design2: { ...d2, [part]: { ...cur, x, y } } }, !d.moved);
        d.moved = true;
      } else if (d.type === 'startUi') {
        const f = startFrame(startScreen);
        const r = (v: number) => Math.round(Math.min(0.95, Math.max(0, v)) * 200) / 200;
        const x = r((w.wx - f.x) / f.w - d.dx);
        const y = r((w.wy - f.y) / f.h - d.dy);
        if (x === startScreen.ui.x && y === startScreen.ui.y) return;
        setStartScreen({ ui: { ...startScreen.ui, x, y } }, !d.moved);
        d.moved = true;
      } else if (d.type === 'startSub') {
        const f = startFrame(startScreen);
        const r = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 400) / 400;
        const x = r((w.wx - f.x) / f.w - d.dx);
        const y = r((w.wy - f.y) / f.h - d.dy);
        if (x === startScreen.subtitle.x && y === startScreen.subtitle.y) return;
        setStartScreen({ subtitle: { ...startScreen.subtitle, x, y } }, !d.moved);
        d.moved = true;
      } else if (d.type === 'startTitle') {
        const f = startFrame(startScreen);
        const r = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 200) / 200;
        const x = r((w.wx - f.x) / f.w - d.dx);
        const y = r((w.wy - f.y) / f.h - d.dy);
        if (x === startScreen.title.x && y === startScreen.title.y) return;
        setStartScreen({ title: { ...startScreen.title, x, y } }, !d.moved);
        d.moved = true;
      } else if (d.type === 'row') {
        const g = ghostFor(d.slug, w.wx, w.wy);
        if (!g) return;
        const dx = g.x - d.x0;
        const dy = g.y - d.y0;
        // across or down, by how many whole pieces the drag covers
        const horiz = Math.abs(dx) / d.wT >= Math.abs(dy) / d.hT;
        const n = horiz ? Math.floor(Math.abs(dx) / d.wT) + 1 : Math.floor(Math.abs(dy) / d.hT) + 1;
        const sign = horiz ? Math.sign(dx) || 1 : Math.sign(dy) || 1;
        if (n === d.n && horiz === d.horiz && sign === (d.sign ?? 1)) return;
        d.horiz = horiz;
        d.sign = sign;
        layRow(d, n, false);
      } else if (d.type === 'island') {
        // whole tiles; the outline follows live, the ground is redrawn on the drop
        const dx = Math.round((w.wx - d.wx0) / TILE_CH);
        const dy = Math.round((w.wy - d.wy0) / TILE_LN);
        if (dx === d.dx && dy === d.dy) return;
        d.dx = dx;
        d.dy = dy;
        commit((st) => {
          const doc = clone(st.doc);
          const islands: IslandOffsets = { ...doc.islands };
          const off = { dx: d.off0.dx + dx, dy: d.off0.dy + dy };
          if (off.dx || off.dy) islands[d.idx] = off;
          else delete islands[d.idx];
          if (Object.keys(islands).length) doc.islands = islands;
          else delete doc.islands;
          for (const c of d.carry) setPoseRaw(doc, c.id, { x: round2(c.x + dx), y: round2(c.y + dy) });
          if (d.boxes.length)
            doc.colliderBoxes = (doc.colliderBoxes ?? []).map((b) => {
              const o = d.boxes.find((x) => x.id === b.id);
              return o ? { ...b, x: o.x + dx, y: o.y + dy } : b;
            });
          let markers = st.markers;
          if (d.marks.length) {
            markers = { ...st.markers };
            for (const m of d.marks) markers[m.id] = { x: m.x + dx, y: m.y + dy };
          }
          return { ...st, doc, markers };
        }, !d.moved);
        d.moved = true;
      } else if (d.type === 'ground') {
        strokeTo(w.wx, w.wy);
      } else if (d.type === 'brush') {
        const [x, y] = d.pts[d.pts.length - 1];
        // a point every quarter of the brush is enough for an even stroke
        const far = d.b.values[d.b.tool].size * (d.b.tool === 'path' ? 4 : 1); // (a path's line stays easy to bend)
        if (Math.hypot(w.wx - x, (w.wy - y) * 1.67) < Math.max(1, far)) return;
        d.pts.push([r1(w.wx), r1(w.wy)]);
        brushMore(d, false);
      } else if (d.type === 'elevation') {
        elevationStrokeTo(w.wx, w.wy);
      } else if (d.type === 'boxDraw' || d.type === 'boxResize' || d.type === 'boxMove') {
        const px = w.wx / TILE_CH;
        const py = w.wy / TILE_LN;
        const q = ev.shiftKey ? 1 : 4;
        const cur = boxesNow().find((b) => b.id === d.id);
        let next: ColliderBox;
        if (d.type === 'boxDraw') {
          if (!d.moved && Math.abs(px - d.x0) < 0.2 && Math.abs(py - d.y0) < 0.2) return;
          next = { id: d.id, owner: d.owner, ...rectOf(d.x0, d.y0, px, py, q) };
        } else if (d.type === 'boxResize') {
          if (!cur) return;
          next = { ...cur, ...rectOf(d.fx, d.fy, px, py, q) };
        } else {
          if (!cur) return;
          const sn = (v: number) => Math.round(v * q) / q;
          next = { ...cur, x: sn(px - d.dx), y: sn(py - d.dy) };
        }
        if (cur && cur.x === next.x && cur.y === next.y && cur.w === next.w && cur.h === next.h) return;
        updateDoc((doc) => putBox(doc, next), !d.moved);
        if (d.type === 'boxDraw' && !d.moved) setSelBox(d.id);
        d.moved = true;
      } else if (d.type === 'paint') {
        // a drag keeps doing what its first tile did (adding or clearing)
        const key = `${tx},${ty}`;
        if (d.done.has(key)) return;
        d.done.add(key);
        toggleTile(tx, ty, d.solid, false);
      }
    },
    onPointerUp() {
      const d = dragRef.current;
      dragRef.current = null;
      if (d?.type === 'ground') {
        endStroke();
        return;
      }
      if (d?.type === 'elevation') {
        endElevationStroke();
        return;
      }
      if (d?.type === 'brush') {
        brushMore(d, true);
        if (d.b.tool === 'height' || d.b.tool === 'path') return; // (no object changed)
      }
      if (d?.type === 'objects' && !d.moved && d.drill) {
        setSelected(d.drill);
        return;
      }
      if (d?.type === 'island') {
        setIslandDrag(null);
        if (!d.moved) return;
        // the island stands where it was dropped: redraw the ground round it
        setIslandOffsets(stateRef.current.doc.islands);
        lastIslands.current = JSON.stringify(stateRef.current.doc.islands ?? {});
      }
      if (d && d.type !== 'pan' && !d.type.startsWith('start')) {
        // the layout settled: let the terrain catch up
        setLiveStructEnts(structRef.current);
        resetTerrainStructs();
        setStructKey((k) => k + 1);
      }
    },
    onPointerLeave() {
      if (!dragRef.current) setCursor(null);
    },
  };

  const ghost = armed?.type === 'asset' && cursor ? ghostFor(armed.id, cursor.wx, cursor.wy) : null;

  const assets = useMemo(
    () => RAW_ASSETS.map((a) => assetMap.get(a.slug) ?? a),
    [assetMap],
  );

  return {
    enabled: true,
    open,
    setOpen,
    tab,
    setTab,
    doc: state.doc,
    markers: state.markers,
    meta: state.meta,
    assets,
    structEnts,
    structKey,
    selected,
    select: setSelected,
    selection,
    selGroup: (() => {
      if (selection.length < 2) return null;
      const g = groupOf(selection[0]);
      return g && sameSet(selection, g.members) ? g : null;
    })(),
    group,
    ungroup,
    removeSelection,
    armed,
    arm(type, id) {
      setArmed({ type, id });
      setSelected(null);
    },
    disarm: () => setArmed(null),
    ghost,
    cursor: cursor ? { x: cursor.x, y: cursor.y } : null,
    pointerAt: cursor ? { wx: cursor.wx, wy: cursor.wy } : null,
    showIds,
    setShowIds,
    showColliders,
    setShowColliders,
    setCollision,
    setGroupCollision,
    setCustomMask,
    setMaskMode,
    maskEditFor,
    setMaskEditFor,
    setPose: (id, patch) => setPose(id, { ...patch }),
    setAdded,
    resetPose,
    remove,
    restore,
    duplicate,
    setMarker: (id, pos) => setMarker(id, pos),
    setMeta,
    resetCollider,
    clearBlockedTiles,
    colliderMode,
    setColliderMode: (m) => {
      setColliderMode(m);
      setSelBox(null);
    },
    boxes: placedBoxes(state.doc, structEnts),
    selBox,
    selectBox: setSelBox,
    removeBox,
    clearBoxes,
    islandCarry,
    setIslandCarry,
    islandDrag,
    resetIsland: (i) =>
      updateDoc((d) => {
        if (!d.islands?.[i]) return;
        const islands = { ...d.islands };
        delete islands[i];
        if (Object.keys(islands).length) d.islands = islands;
        else delete d.islands;
      }),
    mitchyLook: state.doc.mitchyLook ?? 'mitchy',
    startScreen,
    setStartScreen: (patch) => setStartScreen(patch),
    loadDoc,
    setStartOnly,
    setSign,
    setPondWater,
    setMitchyLook: (slug) =>
      updateDoc((d) => {
        if (slug === 'mitchy') delete d.mitchyLook;
        else d.mitchyLook = slug;
      }),
    undo,
    repaintStroke,
    canRepaintStroke,
    redo,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    dirty: dirty || recovered > 0,
    saving,
    status,
    recovered,
    save: () => save(),
    discard,
    onKey,
    onWheelScale,
    pointer,
  };
}
