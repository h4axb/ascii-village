import type { IntroStage } from './introPartC';
// One save blob for everything — time anchor, player, world exceptions.
// World state and player state live in the same versioned object so they can
// never desync. Derived state (wild spawns, shop stock, weather) is NOT
// saved; it regenerates from worldTime seeds.

import type { Ent, ItemType } from './world';
import type { OwnedItem } from './llm';
import type { PlantedCrop, Doors } from './farm';
import type { PlacedItem } from './placement';
import type { Outfit } from './outfit';
import { linkKeyFor, type Link } from './link';
import { parseQuest, type QuestState } from './quest/state';
import { parseTestSession, storeKey, type TestSession } from './quest/session';

export interface SaveState {
  version: 1;
  // time config
  anchor: number;
  anchorReal: number;
  timeScale: number;
  // player
  player: { x: number; y: number };
  inv: Record<ItemType, number>;
  money: number;
  storages: Record<ItemType, number>[];
  bag: OwnedItem[];
  equippedId: string | null;
  // world exceptions (window-scoped ids self-invalidate when windows change)
  removedIds: string[];
  shaken: string[];
  // step 5 (farming): planted crops + garden door states
  plantedCrops: PlantedCrop[];
  doors?: Doors;
  // the fence gates (src/fence.ts) standing open, by entity id
  openGates?: string[];
  // player-placed decorations/furniture, anywhere on the map (see placement.ts)
  placed?: PlacedItem[];
  // Daily allowances, both keyed by daySeedOf(wt). Same self-invalidating
  // idiom as removedIds/shaken: a stale `day` reads as a fresh zero rather
  // than needing a reset pass anywhere.
  tokenBuys?: { day: number; n: number }; // craft tokens bought today (cap 3)
  coinGrants?: { day: number; total: number }; // coins granted by items today
  // Player outfit colours (outfit.ts); the clothesline swap is gone, so
  // always the defaults now
  outfit?: Outfit;
  // the first discoveries already shown (quests.ts's DISCOVERIES ids)
  discoveries?: string[];
  // Player's chosen display name, set during Intro Part B's name-entry
  // panel. Absent on pre-Part-B saves; falls back to a default elsewhere.
  playerName?: string;
  // Whether the unified onboarding intro (laptop/MYLL prologue -> wake up
  // on the island -> meet Mitchy) has already played. Absent means "not
  // yet" for a brand-new save, but existing saves written before the intro
  // existed are treated as already-done (see App.tsx) so returning players
  // are never forced through it retroactively. Was `introPartBDone` before
  // "Part A"/"Part B" were unified into one continuous intro controller —
  // see migrate()'s introPartBDoneToIntroDone().
  introDone?: boolean;
  // Where in the unified intro the player is, once past Part B (see
  // introPartC.ts's IntroStage). Absent = 'partB'. Only matters while
  // introDone is false; only ever written by the manual Save Game action.
  introStage?: IntroStage;
  // Mitchy's live world position once Intro Part B has moved him off his
  // STRUCT_ENTS static spot (he ends the cinematic waiting by MITCHY EXIT,
  // not his original x:35,y:33). Absent = still at the static position —
  // see world.ts's STRUCT_ENTS 'cat' entry / App.tsx's `ents` override.
  mitchyPos?: { x: number; y: number };
  // The guided quests and user test (quest/), on the links that run them
  quest?: QuestState;
  // The user test's participant id and design order for this run
  // (quest/session.ts); a new run (New Game) gets a new one
  testSession?: TestSession;
  // extra crafting tokens from the dashboard already put in the bag
  bonusGiven?: number;
  // the run log's clock (quest/runlog.ts): run start, current step's start,
  // hints used on it
  runClock?: { start: number; step: number; hints: number };
  // when it was written (ms, this device's clock); absent on saves from before autosave
  savedAt?: number;
  // fallen fruit still on the ground, and the growth window it fell in (it goes with it)
  ground?: { window: number; ents: Ent[] };
  // unfinished work: the idea typed in the workshop, a painting before Save
  drafts?: Drafts;
}
export interface Drafts {
  idea?: string;
  paint?: { ownedId: string; look: PaintLook };
}
export type PaintLook = Pick<OwnedItem, 'sprite' | 'colors' | 'bg' | 'palette' | 'color'>;

// one save per test link (see link.ts), and one per personal link
// (quest/session.ts storeKey); /0 keeps this name
const KEY = storeKey('ascii-village-save');

// The apple tree became a date palm, and the item id 'apple' became 'date'.
// Saves written before that swap still hold 'apple' counts, and the item ids
// are localStorage keys — without this, anyone with a save would silently lose
// their fruit (and end up with an undefined count in its place).
type Counts = Record<ItemType, number>;

function appleToDate(r: Counts | undefined): Counts | undefined {
  if (!r || !('apple' in r)) return r;
  const { apple, ...rest } = r as Counts & { apple?: number };
  return { ...rest, date: (rest.date ?? 0) + (apple ?? 0) } as Counts;
}

// The garden used to have two doorways ({top, bottom}); the bed art it now
// traces (see GARDEN_BED) draws a single centre gate, so Doors became {gate}.
// Saves written before that carry the old pair. The old BOTTOM door sat in the
// same rail the gate does, so it carries over; the top one is gone with the
// doorway it opened.
function doorsToGate(d: Doors | undefined): Doors | undefined {
  if (!d) return d;
  const legacy = d as Partial<Doors> & { top?: boolean; bottom?: boolean };
  if ('gate' in legacy && legacy.gate !== undefined) return { gate: legacy.gate };
  return { gate: legacy.bottom ?? false };
}

// Intro Part A/Part B were two separately-built systems that got unified
// into one continuous 18-stage intro controller (see App.tsx/IntroA.tsx).
// Saves written while the field was still called `introPartBDone` carry
// that name instead of `introDone` — migrate the value across once, then
// drop the old field so new saves only ever contain `introDone`.
function introPartBDoneToIntroDone(s: SaveState): SaveState {
  const legacy = s as SaveState & { introPartBDone?: boolean };
  if (legacy.introDone === undefined && legacy.introPartBDone !== undefined) {
    s.introDone = legacy.introPartBDone;
  }
  delete legacy.introPartBDone;
  return s;
}

// Item types added later (seed, bloom, the gift harvests) start at zero in older saves
// (and a count that got lost, null, is zero)
const withNewItems = (r: Counts | undefined): Counts | undefined =>
  r ? (Object.fromEntries(Object.entries({ ...{ seed: 0, bloom: 0, strawberry: 0, pumpkin: 0 }, ...r }).map(([k, n]) => [k, n ?? 0])) as Counts) : r;

function migrate(s: SaveState): SaveState {
  s.doors = doorsToGate(s.doors);
  s.inv = withNewItems(appleToDate(s.inv)) as Counts;
  if (Array.isArray(s.storages)) s.storages = s.storages.map((st) => withNewItems(appleToDate(st)) as Counts);
  // planted crops record which base item they yield
  if (Array.isArray(s.plantedCrops)) {
    for (const c of s.plantedCrops) {
      const h = c.harvest as { kind: string; it?: string };
      if (h && h.kind === 'base' && h.it === 'apple') h.it = 'date';
    }
  }
  s = introPartBDoneToIntroDone(s);
  s.quest = parseQuest(s.quest);
  s.testSession = parseTestSession(s.testSession);
  return s;
}

// ---- is a save sound? ----
// A save that parses can still hold values the game crashes on (a hand-edited
// file, a write that broke off). Checked before a save is loaded, uploaded or
// written. Only what the game needs to run: fields it has a default for may be
// missing, but what is there must have the right shape.
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const opt = (v: unknown, ok: (v: unknown) => boolean) => v === undefined || v === null || ok(v);
const listOf = (ok: (v: unknown) => boolean) => (v: unknown) => Array.isArray(v) && v.every(ok);
const isPos = (v: unknown) => isObj(v) && isNum(v.x) && isNum(v.y);
const isCounts = (v: unknown) => isObj(v) && Object.values(v).every((n) => n === null || isNum(n));
const isLines = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every(isStr);
const isArt = (v: unknown): v is Obj => isObj(v) && isLines(v.sprite) && opt(v.colors, listOf(isStr)) && opt(v.bg, listOf(isStr)) && opt(v.palette, isObj);
const isThing = (v: unknown): v is Obj => isArt(v) && isStr(v.name) && opt(v.equip, isObj) && opt(v.fn, isObj) && opt(v.tags, listOf(isStr)) && opt(v.scale, isNum);
const isOwned = (v: unknown) => isThing(v) && isStr(v.ownedId);
const isPlaced = (v: unknown) => isThing(v) && isStr(v.id) && isPos(v);
const isCrop = (v: unknown) => isThing(v) && isNum(v.slot) && isStr(v.stage) && isObj(v.harvest) && isObj(v.care);
const isEnt = (v: unknown) => isArt(v) && isStr(v.id) && isStr(v.kind) && isPos(v);
const isWorld = (s: Obj) =>
  isPos(s.player) &&
  opt(s.inv, isCounts) &&
  opt(s.money, isNum) &&
  opt(s.storages, listOf((x) => opt(x, isCounts))) &&
  opt(s.bag, listOf(isOwned)) &&
  opt(s.removedIds, listOf(isStr)) &&
  opt(s.shaken, listOf(isStr)) &&
  opt(s.plantedCrops, listOf(isCrop)) &&
  opt(s.placed, listOf(isPlaced)) &&
  opt(s.mitchyPos, isPos);
const isDay = (v: unknown) => isObj(v) && isNum(v.day);
export function isSound(v: unknown): v is SaveState {
  if (!isObj(v) || v.version !== 1) return false;
  return (
    isWorld(v) &&
    isNum(v.anchor) &&
    isNum(v.anchorReal) &&
    isNum(v.timeScale) &&
    v.timeScale > 0 &&
    opt(v.equippedId, isStr) &&
    (!v.equippedId || Array.isArray(v.bag)) &&
    opt(v.openGates, listOf(isStr)) &&
    opt(v.discoveries, listOf(isStr)) &&
    opt(v.tokenBuys, isDay) &&
    opt(v.coinGrants, isDay) &&
    opt(v.playerName, isStr) &&
    opt(v.quest, (q) => isObj(q) && opt(q.snapshot, (s) => isObj(s) && isWorld(s)))
  );
}

// Shared by loadSave() (localStorage) and the start screen's Upload Save
// import (a file's text) — the same JSON needs the same checks and
// migration either way.
export function parseSave(raw: string | null): SaveState | null {
  try {
    const s = JSON.parse(raw ?? 'null');
    // future schema changes: bump version, add a migration here
    if (!s || s.version !== 1) return null;
    const m = migrate(s as SaveState);
    if (!isSound(m)) return null;
    // the extras never cost the whole save
    if (!isNum(m.savedAt)) delete m.savedAt;
    if (m.ground && !(isNum(m.ground.window) && listOf(isEnt)(m.ground.ents))) delete m.ground;
    const d = m.drafts;
    if (d && !(isObj(d) && opt(d.idea, isStr) && opt(d.paint, (p) => isObj(p) && isStr(p.ownedId) && isArt(p.look)))) delete m.drafts;
    return m;
  } catch {
    return null;
  }
}

// ---- where it is kept: the newest save, the one before, and the game that a
// New Game or an uploaded file replaced (a copy of its own, so repairing never
// mixes two games) ----
const PREV = `${KEY}-prev`;
const REPLACED = `${KEY}-replaced`;
const ASIDE = `${KEY}-aside`; // a newest save the game kept crashing on
const OWNER = `${KEY}-tab`;
const OPEN = `${KEY}-open`;
// how much older the save before is kept: with a save after every action, the
// one right before would hold the same trouble as the newest
const PREV_MIN_AGE = 5 * 60_000;

const get = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const drop = (k: string) => {
  try {
    localStorage.removeItem(k);
  } catch {
    // storage blocked: nothing there
  }
};
// written, read back and complete? If not, what stood there before stays.
function put(k: string, raw: string): boolean {
  const before = get(k);
  try {
    localStorage.setItem(k, raw);
    if (localStorage.getItem(k) === raw) return true;
    if (before === null) drop(k);
    else localStorage.setItem(k, before);
  } catch {
    // full or blocked: setItem changes nothing then
  }
  return false;
}

// The newest save, or the one before when the newest is broken
// (or, where the browser can't keep anything, the file just uploaded)
let unkept: SaveState | null = null;
export function loadSaveFrom(): { save: SaveState; from: 'newest' | 'previous' } | null {
  if (unkept) return { save: unkept, from: 'newest' };
  const raw = get(KEY);
  const save = parseSave(raw);
  if (save) return { save, from: 'newest' };
  // (no newest at all: a deleted game must not come back)
  const prev = raw === null ? null : parseSave(get(PREV));
  return prev ? { save: prev, from: 'previous' } : null;
}
export const loadSave = (): SaveState | null => loadSaveFrom()?.save ?? null;
export const lastSavedAt = (): number | null => loadSave()?.savedAt ?? null;

// The newest save makes the game crash: the one before takes its place
export function restorePrevious(): SaveState | null {
  const raw = get(PREV);
  const prev = parseSave(raw);
  const cur = get(KEY);
  if (!prev || !raw) return null;
  if (cur) put(ASIDE, cur); // the newest one isn't thrown away
  return put(KEY, raw) ? prev : null;
}

// ---- one tab at a time (recovery/tabs.ts): only the tab that plays writes ----
export const TAB_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
export const claimSave = () => void put(OWNER, TAB_ID);
export const ownsSave = () => {
  const o = get(OWNER);
  return o === null || o === TAB_ID;
};

export type SaveResult = { ok: true; at: number } | { ok: false; why: 'other-tab' | 'broken' | 'failed' };
export function writeSave(s: SaveState): SaveResult {
  if (!ownsSave()) return { ok: false, why: 'other-tab' };
  const at = Date.now();
  let raw: string;
  try {
    raw = JSON.stringify({ ...s, savedAt: at });
    // never a broken state over a good one
    if (!parseSave(raw)) {
      console.error('[save] this state is broken, the last good save stays');
      return { ok: false, why: 'broken' };
    }
  } catch {
    return { ok: false, why: 'failed' };
  }
  // the save before moves up once it is old enough
  const cur = get(KEY);
  if (cur !== null) {
    const kept = parseSave(get(PREV));
    if ((!kept || at - (kept.savedAt ?? 0) > PREV_MIN_AGE) && parseSave(cur)) put(PREV, cur);
  }
  // no room: the set aside copies go first, the newest save matters more
  const makeRoom = (k: string) => get(k) !== null && (drop(k), put(KEY, raw));
  if (put(KEY, raw) || makeRoom(ASIDE) || makeRoom(REPLACED)) {
    unkept = null;
    return { ok: true, at };
  }
  return { ok: false, why: 'failed' };
}

// Another game takes this one's place (New Game: null; Upload Save: the file's):
// the old one stays as a copy of its own. false: no room, nothing changed.
export function replaceSave(next: SaveState | null): boolean {
  const ok = replaceAt(KEY, next);
  unkept = ok ? null : next;
  markOpen(false); // (this game wasn't cut off)
  return ok;
}
// Another link's save (Upload Save of a run that belongs to that link)
export function writeSaveForLink(link: Link, s: SaveState): boolean {
  return replaceAt(linkKeyFor('ascii-village-save', link), s);
}
function replaceAt(key: string, next: SaveState | null): boolean {
  const old = get(key);
  if (old !== null && parseSave(old)) put(`${key}-replaced`, old);
  if (next === null) drop(key);
  else {
    const raw = JSON.stringify(next);
    if (!put(key, raw)) {
      drop(`${key}-replaced`);
      if (!put(key, raw)) return false;
    }
  }
  drop(`${key}-prev`);
  return true;
}

// The review build's end: deletes ONLY the gameplay save, by its exact keys —
// never localStorage.clear(), which would also wipe unrelated
// developer/editor state that happens to live in the same origin's
// localStorage.
export function deleteSave() {
  drop(KEY);
  drop(PREV);
}

// ---- did the last visit end properly? ----
// Set while the game runs, cleared when the page closes. Still there on the
// next start: the browser or the computer went off in between.
export const wasCutOff = () => get(OPEN) !== null;
export const markOpen = (on: boolean) => void (on ? put(OPEN, '1') : drop(OPEN));

// ---- the running game's state, for a crash ----
// Game keeps it on its last state that was drawn without an error
let live: (() => SaveState) | null = null;
export const setLiveSnapshot = (f: (() => SaveState) | null) => {
  live = f;
};
export function liveSnapshot(): SaveState | null {
  try {
    const s = live?.();
    return s ? parseSave(JSON.stringify(s)) : null; // (null too if that state is broken itself)
  } catch {
    return null;
  }
}

// The name of the channel the tabs of one game talk on (recovery/tabs.ts)
export const SAVE_KEY = KEY;

// This tab is in the game: a refresh goes straight back into it, not to the
// start screen. sessionStorage lives as long as the tab, so a closed and
// reopened tab starts at the start screen again. Per path, so opening another
// link in the same tab shows that link's start screen.
const TAB_KEY = storeKey('asciia-in-game');
export function tabInGame(): boolean {
  try {
    return sessionStorage.getItem(TAB_KEY) === window.location.pathname;
  } catch {
    return false;
  }
}
export function setTabInGame(on: boolean) {
  try {
    if (on) sessionStorage.setItem(TAB_KEY, window.location.pathname);
    else sessionStorage.removeItem(TAB_KEY);
  } catch {
    // storage blocked: a refresh shows the start screen
  }
}

// Safari's ITP wipes script-writable storage (localStorage included) after 7
// days of Safari use with no interaction on the site — for a fully
// client-side game (no backend) this download is the recovery path: the
// player can re-import it via the start screen's Upload Save if their
// browser ever clears the real save.
export function downloadSaveFile(s: SaveState) {
  const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ascii-village-save.json';
  a.click();
  URL.revokeObjectURL(url);
}
