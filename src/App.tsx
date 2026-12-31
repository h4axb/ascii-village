import { StartIris } from './StartIris';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useMitchyLook } from './useMitchyLook';
import { mitchyAvatarStyle } from './ui/pixelAvatar';
import * as S from './sprites';
import {
  TILE_CH,
  TILE_LN,
  MAP_W,
  MAP_H,
  GROUND_W,
  GROUND_H,
  isWater,
  isOpenWater,
  STRUCT_ENTS,
  setLiveStructEnts,
  buildStructEnts,
  startScreenOf,
  startDesign2Vars,
  VIEW_W,
  VIEW_H,
  clampCam,
  type StartScreen,
  START_PLAYER_FRAME,
  placedBoxes,
  boxBlocksTile,
  startPlayerK,
  startFrame,
  startTitleUrl,
  startUiScale,
  START_UI_PX,
  startSubtitleBox,
  wildSpawns,
  PLAYER_SPAWN,
  PLAYER_T,
  PLAYER_SCALE,
  footprint,
  collisionBox,
  entityBlocksTile,
  tileBoxesOverlap,
  near,
  nearestIsland,
  spriteTiles,
  PALM_SCALE,
} from './world';
import TerrainCanvas from './TerrainCanvas';
import { CloudShadows } from './CloudShadows';
import { resetTerrainStructs, rectOverWater } from './terrain';
import { pierFront, pierHitsRect, piersOf } from './pier';
import { footSpot, footWalk, type Nudge } from './footing';
import { canStand, lengthOf, touches, walkStep, type Ground, type Hold, type Pos } from './walk';
import type { Hull } from './waterRipples';
import { PlayerShadow } from './PlayerShadow';
import { GrassShadow } from './GrassShadow';
import { SHADOW, SHADOW_SHAPES, shadowShapeOf, shadowRects } from './shadows';
import type { Ent, ItemType, EntityKind, WorldDoc } from './world';
import {
  getFunFact,
  basePrice,
  TOKEN_PRICE,
  universalToken,
  variantToken,
  TOKENS_PER_DAY,
} from './llm';
import type { Category, ShopItem, OwnedItem } from './llm';
import type { TextureModifier } from './craft';
import { isCosmetic, type ItemFunction } from './craft/functions';
import {
  gardenFromPlaced,
  inGarden,
  createCrop,
  seedCrop,
  cropStatus,
  advanceStage,
  cropLook,
  CROP_ART,
  waterLevel,
  isFillCrop,
  POUR_FILL_MS,
  DRY_MS,
  tileDist,
  NO_EFFECT,
  slotsOf,
  PLANTABLE_BASE,
} from './farm';
import type { PlantedCrop, Doors, DoorId, SlotEffect, GardenPlot } from './farm';
import {
  defaultTimeConfig,
  worldTime,
  hourSeedOf,
  growthWindowOf,
  formatWorldTime,
  isNightOf,
  daySeedOf,
} from './time';
import type { TimeConfig } from './time';
import { loadSave, loadSaveForLink, loadSaveFrom, writeSave, writeSaveForLink, lastSavedAt, replaceSave, parseSave, downloadSaveFile, deleteSave, tabInGame, setTabInGame, setLiveSnapshot, wasCutOff, markOpen, claimSave, type PaintLook } from './save';
import { gameLeft, gameStarted, previousNote, restoredNote } from './recovery/CrashGuard';
import { Notes } from './recovery/Notes';
import { OFFLINE_NOTE, addNote, backupNote, clearNotes, dropNote } from './recovery/notes';
import { useOffline } from './recovery/online';
import { Signs } from './recovery/Signs';
import { TabPanel } from './recovery/TabPanel';
import { askOtherTabs, lostToOtherTab, onTabRole, setTabSave, startPlaying, tabRole, waitForChoice } from './recovery/tabs';
import { NO_SAVE, SAVE_KEYS, UNTIMED, UNTIMED_SAVE, coins, plural, saveTime, timeLeft } from './text';
import type { SaveState } from './save';
import { askFor, moveCloser, describeInteraction, runInteraction } from './interact';
import type { InteractRef, InteractCtx, InteractActions } from './interact';
import { applyOutfit } from './outfit';
import type { Outfit } from './outfit';
import { SunIcon, MoonIcon, CoinIcon, CheckIcon, SaveIcon, SaveExitIcon, KeysIcon, SlidersIcon } from './icons';
import { ColoredSprite, SolidSpriteCanvas, darken, type Overlay } from './ColoredSprite';
import { GATE_OPEN, GATE_OPEN_SOLID } from './fence';
import { assetOf } from './assets';
import { eyesOf } from './playerEyes';
import { SPEECH_BUBBLE, SPEECH_BUBBLE_COLORS, SPEECH_BUBBLE_PALETTE } from './speechBubble';
import { onThemeChange, themeRevision, pondLook } from './theme';
import { flushRunLog, logEvent, setRunWhere, watchErrors } from './quest/runlog';
import {
  completeInviteRun,
  retryInviteFinish,
  sendSeen,
  currentRun,
  INVITE_KEY,
  inviteDoneHere,
  inviteHeaders,
  linkOfOrder,
  RECRAFTS_PER_ITEM,
  recraftsLeft,
  setCraftContext,
  refreshRun,
  PERSONAL_LINK,
  requestTestSession,
  setCurrentTestSession,
  startInviteRun,
  surveyUrl,
  studySession,
  type InviteState,
  type TestSession,
} from './quest/session';
import { groundBare, showGround, type GroundDoc } from './ground';
import { trodden } from './terrainStrokes';
import { elevationOn, elevStepBlocked, showElevation } from './elevation';
import { PLAYER_FEET, feetRect, pixelBlocked, sweptFeet } from './collision';
import { START_EDITOR, START_MAP_CHANNEL } from './mapSource';
import { Sheet, Frame, Split, SlotGrid, DetailPanel, Panel, ChoicePanel, MenuList, PanelCloseContext, BackupLink, Row, Stepper, FitSprite, IconGear, IconCoin, IconBag, IconHand, IconSprout, IconMap, IconSpark, IconSell, IconBuy, IconBack, IconBrush, ShopFlags, type Slot, type Action } from './ui';
import { useIntroNarrationTool } from './devIntroNarration';
import { getMarkerPosition } from './sceneMarkers';
import { useWorldEditor } from './editor';
import { EditorPanel } from './editor/EditorPanel';
import { EditorWorldLayers } from './editor/EditorLayers';
import { CollisionOverlay } from './editor/CollisionOverlay';
import DialogueBox from './DialogueBox';
import type { DialogueLine } from './DialogueBox';
import NameEntryPanel from './NameEntryPanel';
import ReviewAi from './ReviewAi';
import { REVIEW } from './review';
import Letterbox from './Letterbox';
import IntroA, { type IntroAHandle } from './IntroA';
import IntroCinematic from './cinematic/IntroCinematic';
import { SHOT_LIST } from './cinematic/config';
import GameMap from './GameMap';
import type { MapCharacterEntry } from './GameMap';
import {
  MARKER_PLAYER_START,
  MARKER_MITCHY_START,
  MARKER_MITCHY_EXIT,
  BLACK_SCREEN_MS,
  EYE_OPEN_MS,
  MITCHY_JUMP_MS,
  POST_EXIT_DELAY_MS,
  LETTERBOX_TRANSITION_MS,
  MITCHY_ENTRANCE_SPEED,
  MITCHY_EXIT_SPEED,
  MITCHY_JUMP_HEIGHT_EM,
  MITCHY_ENTRANCE_OFFSET,
  UNKNOWN_SPEAKER,
  WAKE_LINE,
  MITCHY_INTRO_LINES,
  MITCHY_POST_NAME_LINES,
  TUTORIAL_CHOICES,
  CHOICE_EXPLORE_LINES,
  DEPARTURE_LINES,
  MITCHY_NAME,
  MAP_KEY,
  DEFAULT_PLAYER_NAME,
  substitutePlayerName,
} from './introPartB';
import {
  type IntroStage,
  isPartC,
  type PartCLine,
  PART_C_SPEAKER,
  PART_C_PAUSE_MS,
  RETURN_GREETING,
  RETURN_CHOICES,
  OBJECTIVE_REMINDER,
  TOKEN_EXPLANATION,
  PAYMENT_RESUME,
  PAYMENT_CHOICES,
  COLLECT_MORE,
  TOKEN_PRICE_PART_C,
  PAYMENT_REMINDER,
  HANDOFF_BEFORE,
  HANDOFF_AFTER,
} from './introPartC';
import { screenToTile } from './coords';
import { ownedToPlaced, placedToOwned, placedToEnt, placementFits, waterPlacementFits } from './placement';
import type { PlacedItem } from './placement';
import { BOUNCE_HEIGHT, fallMs } from './treePhysics';
import { palmFrame, bundleLandingX, fruitLanded, SHAKE_FRAMES, SHAKE_FRAME_MS, SHAKE_MS } from './palmAnim';
import { pondFrame, waterFrame, POND_FRAME_MS } from './pondAnim';
import { pondOutline } from './pondOutline';
import CraftModal, { RECRAFT_COINS } from './CraftModal';
import { flushFeedbackOutbox, newFeedbackId, playerId, sendFeedback, SESSION } from './feedback/client';
import { CraftPrefsSettings } from './CraftFeedback';
import { LINK, IS_LINK1, IMAGE_CRAFT } from './link';
import { PaintWorkshop, type PaintHandle } from './craft/PaintWorkshop';
import { PaintLeave, type PaintWay } from './craft/PaintLeave';
import type { PaintWorld } from './craft/PaintFrame';
import { loadHistory, ago, type CraftRecord, type ChatLine } from './craftHistory';
import { NEW_DESIGN } from './design';
import { iaItem, iaLook, iaRevision, onIaLook, setIaItem } from './interactLook';
import { PixelTitle, MENU_ENTER } from './PixelTitle';
import { assetLook } from './artDirection';
import { MitchyTalk, hasBirthDate, saidNoBirthDate, forgetBirthDate } from './MitchyTalk';
import { QUEST_ENABLED, GATHER_TARGET, EXPLORE_TILES, SEED_CHOICES, type SeedKind, type HintTarget, LINES as QL, FINAL_SURVEY_URL, CONSENT, QUESTLINE_1, DISCOVERIES, objectiveById, type StepId, type DiscoveryId } from './quest/quests';
import { boatReachable, boatRoute, seaRoute, pathLength, pointAt, smoothBoatPath, type Pt } from './quest/route';
import { QuestPanel, type QuestView } from './quest/QuestPanel';
import { HintSparkles } from './HintSparkles';
import { EnvReactions } from './EnvReactions';
import { envFx, onEnvFx, poseRows, type Pose } from './envReact';
import { seatsFor, type SeatKey } from './shipSeats';
import { seatOf } from './seats';
import { QuestComplete, RatingSequence, TestTransition } from './quest/TestScreens';
import { resetPrefs } from './craft/prefs';
import { CH_EM, WORLD_ASPECT } from './font';
import {
  advance,
  condOf,
  freshQuest,
  isStep,
  objectiveOf,
  questlineOf,
  type QuestState,
  type QuestSnapshot,
  type QuestBoat,
} from './quest/state';

// Playable characters. More can be added later; the profile circle in the
// header always renders the face of the currently selected character.
// `face`/`faceColors` are the head portion of the sprite (hat down to the
// chin) — the shirt/overalls rows below aren't part of a face portrait.
type Character = {
  id: string;
  name: string;
  sprite: string[];
  colors: string[];
  palette: Record<string, string>;
  face: string[];
  faceColors: string[];
  shirtMask?: string[];
  shortsMask?: string[];
};
const CHARACTERS: Character[] = [
  {
    id: 'villager',
    name: 'Villager',
    sprite: S.PLAYER,
    colors: S.PLAYER_COLORS,
    palette: S.PLAYER_PALETTE,
    shirtMask: S.PLAYER_SHIRT_MASK,
    shortsMask: S.PLAYER_SHORTS_MASK,
    // The HUD circle only ever shows the vertically-CENTRED ~17 rows of
    // whatever's passed here (.hud-avatar pre is 6px/row, the circle is
    // 104px — see styles.css). Checked against a rendered PNG of the
    // straw-hat-v4 reference: there's no separate "face" region to crop to —
    // the wide brim IS most of the portrait, with only a sliver of visible
    // skin below it before a dotted blouse collar starts (~row 29 of 38).
    // Passing the FULL sprite centres the visible window on that brim/skin
    // boundary (~row 19), which reads as hat-plus-a-hint-of-face without
    // dipping into the dotted collar below.
    face: S.PLAYER,
    faceColors: S.PLAYER_COLORS,
  },
];

// the gift seed's hint name and description (quests.ts's SEED_CHOICES), or null
let seedHint: { name: string; desc: string } | null = null;
const ITEM_INFO: Record<ItemType, { name: string; desc: string }> = {
  flower: { name: 'Wildflower', desc: 'A messy bunch of meadow blooms.' },
  stone: { name: 'Stone', desc: 'A small, satisfyingly smooth rock.' },
  date: { name: 'Dates', desc: 'A sticky-sweet bunch, freshly shaken off a palm.' },
  coconut: { name: 'Coconut', desc: 'A heavy brown nut, shaken down from a coconut palm.' },
  cactus: { name: 'Cactus', desc: 'A prickly little desert survivor.' },
  fern: { name: 'Fern', desc: 'A feathery frond from the deep jungle.' },
  iceflower: { name: 'Ice Flower', desc: 'A frost-hardened bloom from the tundra.' },
  // while Mitchy's gift is in play it's named by its hint (seedHint, set in Game)
  get seed() {
    return seedHint ?? { name: 'Seed', desc: 'A tiny seed. Plant it and water it.' };
  },
  bloom: { name: 'Sunbloom', desc: 'A big golden bloom grown from a seed. Mitchy pays well for these.' },
  strawberry: { name: 'Strawberries', desc: 'Small, red and sweet - grown from Mitchy’s gift. Mitchy pays well for these.' },
  pumpkin: { name: 'Pumpkin', desc: 'Big, round and orange - grown from Mitchy’s gift. Mitchy pays well for these.' },
};

// an item in a sentence, counted: "1 pumpkin", "3 strawberries"
const ITEM_WORDS: Record<ItemType, [string, string]> = {
  flower: ['wildflower', 'wildflowers'],
  stone: ['stone', 'stones'],
  date: ['date', 'dates'],
  coconut: ['coconut', 'coconuts'],
  cactus: ['cactus', 'cacti'],
  fern: ['fern', 'ferns'],
  iceflower: ['ice flower', 'ice flowers'],
  seed: ['seed', 'seeds'],
  bloom: ['Sunbloom', 'Sunblooms'],
  strawberry: ['strawberry', 'strawberries'],
  pumpkin: ['pumpkin', 'pumpkins'],
};
const itemCount = (n: number, it: ItemType) => plural(n, ...ITEM_WORDS[it]);
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
// an amount in a button: the coin and the number, read out as "20 coins"
const Price = ({ n }: { n: number }) => (
  <>
    <IconCoin size={16} /> {n}
    <span className="ds-sr">{n === 1 ? ' coin' : ' coins'}</span>
  </>
);

const ITEM_SPRITES: Record<ItemType, string[]> = {
  flower: S.FLOWER,
  stone: S.STONE,
  date: S.DATE_FRUIT,
  coconut: ['●'],
  cactus: S.CACTUS,
  fern: S.FERN,
  iceflower: S.ICEFLOWER,
  seed: S.SEED,
  bloom: S.SUNBLOOM,
  strawberry: S.STRAWBERRY,
  pumpkin: S.PUMPKIN,
};

// resources Mitchy doesn't buy (shown greyed on the shop's Sell side)
// an open gate: its own open look (a gate asset drawn from a picture; it
// blocks only what its `solid` marks, nothing without), else the code gate's
// leaves swung in, only its posts blocking
function openGateLook(e: Ent): Ent {
  const open = e.asset ? assetOf(e.asset)?.open : undefined;
  if (open) return { ...e, sprite: open.sprite, colors: open.colors ?? e.colors, bg: open.bg ?? (e.bg && open.sprite.map((l) => '.'.repeat(l.length))), solidMask: open.solid ?? open.sprite.map((l) => ' '.repeat(l.length)) };
  return { ...e, sprite: GATE_OPEN.sprite, colors: GATE_OPEN.colors, solidMask: GATE_OPEN_SOLID };
}
const UNSELLABLE = new Set<ItemType>(['seed']);

// A resource as the inventory, shop and storage show it: in its world
// colours (dates and the wildflower in their own palettes, the rest one
// colour each), drawn on a per-cell fill by the slots (FitSprite cells).
const BASE_COLOUR: Partial<Record<ItemType, string>> = {
  stone: '#8a8a8a',
  coconut: '#a8734b', // the coconut palm's nut (palm-coconut.spec.json recolor.nut)
  cactus: '#8dae59',
  fern: '#8dae59',
  iceflower: '#bfe3f0',
  seed: '#c9a46a',
  bloom: '#f5c542',
  strawberry: '#e0514a',
  pumpkin: '#e8892f',
};
function baseLook(it: ItemType): { sprite: string[]; colors?: string[]; palette?: Record<string, string>; color?: string } {
  if (it === 'date') return { sprite: S.DATE_FRUIT, colors: S.DATE_COLORS, palette: S.DATE_PALETTE };
  // the harvests in their pixel art (farm.ts CROP_ART)
  if (it === 'strawberry') return CROP_ART.strawberry;
  if (it === 'pumpkin') return CROP_ART.pumpkin;
  if (it === 'flower' && Object.keys(S.FLOWER_PLUS_PALETTE).length)
    return { sprite: S.FLOWER_PLUS, colors: S.FLOWER_PLUS_COLORS, palette: S.FLOWER_PLUS_PALETTE };
  return { sprite: ITEM_SPRITES[it], color: BASE_COLOUR[it] ?? '#8dae59' };
}

// a fruit tree's overlay without its fruit (once shaken), one stable array per
// tree so the sprite's memo still holds between renders
const bareOverlays = new WeakMap<Overlay[], Overlay[]>();
function bareOverlay(o: Overlay[]): Overlay[] {
  let b = bareOverlays.get(o);
  if (!b) bareOverlays.set(o, (b = o.filter((x) => x.g === undefined)));
  return b;
}
// the fruit (overlay groups) still hanging on a tree: `shaken` holds
// "tree@window" once all are down, "tree#group@window" for one knocked off
const fruitKey = (id: string, g: number, win: number | string) => `${id}#${g}@${win}`;
function hangingFruit(tree: Ent, shaken: Set<string>, win: number | string): number[] {
  if (shaken.has(`${tree.id}@${win}`)) return [];
  return [...new Set((tree.overlay ?? []).flatMap((o) => (o.g === undefined ? [] : [o.g])))].filter((g) => !shaken.has(fruitKey(tree.id, g, win)));
}
const partOverlays = new WeakMap<Overlay[], Map<string, Overlay[]>>();
function hangingOverlay(tree: Ent, shaken: Set<string>, win: number | string): Overlay[] {
  const all = tree.overlay!, left = hangingFruit(tree, shaken, win);
  if (!left.length) return bareOverlay(all);
  let m = partOverlays.get(all);
  if (!m) partOverlays.set(all, (m = new Map()));
  const k = left.join();
  let o = m.get(k);
  if (!o) m.set(k, (o = all.every((x) => x.g === undefined || left.includes(x.g)) ? all : all.filter((x) => x.g === undefined || left.includes(x.g))));
  return o;
}

// ---- the interaction outline (new design; look in interactLook.ts, edited in the Interact tab) ----
// the kinds that never get it
const IA_SKIP_KINDS = new Set(['house', 'player', 'pet', 'bridge', 'grasshalm']);
// the assets whose outline is a ring round a door drawn on a building (not the building's shape)
const IA_DOORS = new Set(['house-door', 'shop-door']);
type IaFilt = { id: string; asset: string; k: number; ring: boolean };
type IaBox = { x: number; y: number; w: number; h: number }; // ch, em
// a filter for this asset at this scale (one per pair), collected and drawn by iaDefs
function iaFilterUrl(col: IaFilt[], asset: string, k: number, ring = false) {
  const id = `ia-${asset}-${Math.round(k * 1000)}${ring ? '-r' : ''}`;
  if (!col.some((f) => f.id === id)) col.push({ id, asset, k, ring });
  return `url(#${id})`;
}
function iaDarker(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (sh: number) => Math.round(((n >> sh) & 255) * f);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}
// The filters: the shape grown by the outline (blocky as drawn, corners softened by a small blur
// and a hard threshold) in the outline colour; on it the object's own hard shadow, right and below
// (the light comes from the top left). A ring (a door on a
// building) leaves the shape itself out: the building shows through it.
function iaDefs(col: IaFilt[]) {
  if (!col.length) return null;
  const g = iaLook().global;
  return (
    <svg className="ia-defs" width="0" height="0" aria-hidden>
      <defs>
        {col.map((f) => {
          const it = iaItem(f.asset);
          const o = it.outline / f.k;
          const sh = it.objShadow / f.k;
          return (
            <filter key={f.id} id={f.id} x="-50%" y="-50%" width="200%" height="200%" colorInterpolationFilters="sRGB">
              <feMorphology in="SourceAlpha" operator="dilate" radius={o} result="d" />
              <feGaussianBlur in="d" stdDeviation={o * 0.12} result="b" />
              <feComponentTransfer in="b" result="m">
                <feFuncA type="linear" slope="20" intercept="-9.5" />
              </feComponentTransfer>
              <feFlood floodColor={g.color} />
              <feComposite in2="m" operator="in" result="pale" />
              <feOffset in="SourceAlpha" dx={sh * 0.6} dy={sh} result="so" />
              <feFlood floodColor={iaDarker(g.color, 0.86)} />
              <feComposite in2="so" operator="in" result="c0" />
              <feComposite in="c0" in2="m" operator="in" result="cast" />
              {f.ring && <feComposite in="pale" in2="SourceAlpha" operator="out" result="paleR" />}
              {f.ring && <feComposite in="cast" in2="SourceAlpha" operator="out" result="castR" />}
              <feMerge>
                <feMergeNode in={f.ring ? 'paleR' : 'pale'} />
                <feMergeNode in={f.ring ? 'castR' : 'cast'} />
                {!f.ring && <feMergeNode in="SourceGraphic" />}
              </feMerge>
            </filter>
          );
        })}
      </defs>
    </svg>
  );
}
// The F badge: the yellow key centred in a ring of the outline's colour, centred over the object at
// one height above its drawn top (interactLook.ts fY), nudged per asset (fOff). It keeps the
// object's depth: where they meet, the object and its shadow lie on it.
// `px`: stage px per world px (the editor's gallery draws smaller)
function iaBadgeEl(key: string, box: IaBox, asset: string, z: React.CSSProperties['zIndex'], px = 1, drag?: (ev: React.PointerEvent) => void) {
  const g = iaLook().global;
  const [dx, dy] = iaItem(asset).fOff;
  const kd = 13.6 * g.fScale * px;
  const d = kd + 2 * g.fRing * g.fScale * px;
  return (
    <div
      key={key}
      className={'ia-badge' + (drag ? ' drag' : '')}
      style={{
        left: `calc(${box.x + box.w / 2}ch + ${dx * px}px)`,
        top: `calc(${box.y}em - ${(g.fY - dy) * px}px)`,
        zIndex: z,
        width: d,
        height: d,
        margin: -d / 2,
        background: g.color,
      }}
      onPointerDown={drag}
      aria-hidden
    >
      <span className="ia-key" style={{ width: kd, height: kd, fontSize: 7.8 * g.fScale * px }}>
        F
      </span>
    </div>
  );
}
// what an object draws (its sprite's non-blank cells), in ch / em from where it is placed
function iaEntBox(e: Ent): IaBox {
  const k = e.scale ?? 1;
  // a pond with a tree on it: the F on top of the crown, as over any other object
  const crown = pondOutline(e)?.crown;
  if (crown) return { x: e.x * TILE_CH + k * crown.x, y: e.y * TILE_LN + k * crown.y, w: k * crown.w, h: k * crown.h };
  const rows = e.sprite.map((l, i) => [l, i] as const).filter(([l]) => l.trim());
  let x0 = 0, x1 = Math.max(...e.sprite.map((l) => l.length)), y0 = 0, y1 = e.sprite.length;
  if (!e.rotation) {
    // the glyphs, and the big overlay glyphs (a coconut is only a ● over blank cells): what is drawn
    const xs: number[] = [], ys: number[] = [];
    if (rows.length) {
      xs.push(Math.min(...rows.map(([l]) => l.length - l.trimStart().length)), Math.max(...rows.map(([l]) => l.trimEnd().length)));
      ys.push(rows[0][1], rows[rows.length - 1][1] + 1);
    }
    for (const o of e.overlay ?? []) {
      // a glyph of size s (em) round (x, y): its ink about 0.66 of it, a cell 0.6 em wide
      const rx = (o.s * 0.33) / 0.6, ry = o.s * 0.33;
      xs.push(o.x - rx, o.x + rx);
      ys.push(o.y - ry, o.y + ry);
    }
    if (xs.length) [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  }
  return { x: e.x * TILE_CH + k * x0, y: e.y * TILE_LN + k * y0, w: k * (x1 - x0), h: k * (y1 - y0) };
}
// a door's ring: its cells laid out like the building (same placement and scale), filtered to a ring
function iaDoorEl(key: string, host: Ent, rects: [number, number, number, number][], asset: string, z: number, col: IaFilt[], kEff?: number) {
  const cw = Math.max(...host.sprite.map((l) => l.length));
  return (
    <div
      key={key}
      className="ia-door"
      style={{ ...entPlacement(host), width: `${cw}ch`, height: `${host.sprite.length}em`, transformOrigin: '50% 100%', zIndex: z, filter: iaFilterUrl(col, asset, kEff ?? host.scale ?? 1, true) }}
      aria-hidden
    >
      {rects.map(([c, r, w, h]) => (
        <i key={`${c}-${r}`} style={{ left: `${c}ch`, top: `${r}em`, width: `${w + 0.02}ch`, height: `${h + 0.02}em` }} />
      ))}
    </div>
  );
}
// a pond's ring: along the edge of its water, over the bank (src/pondOutline.ts)
function iaPondEl(key: string, e: Ent, place: React.CSSProperties, col: IaFilt[], kEff?: number) {
  const o = pondOutline(e);
  if (!o) return null;
  return (
    <div key={key} className="ia-door" style={{ transformOrigin: '50% 100%', ...place, width: `${o.w}ch`, height: `${o.h}em`, clipPath: o.clip }} aria-hidden>
      <svg
        viewBox={`0 0 ${o.w} ${o.h}`}
        preserveAspectRatio="none"
        shapeRendering="crispEdges"
        style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible', filter: iaFilterUrl(col, 'pond', kEff ?? e.scale ?? 1, true) }}
      >
        <path d={o.water} />
      </svg>
    </div>
  );
}
function iaRectsBox(host: Ent, rects: [number, number, number, number][]): IaBox {
  const k = host.scale ?? 1;
  const x0 = Math.min(...rects.map((r) => r[0])), y0 = Math.min(...rects.map((r) => r[1]));
  const x1 = Math.max(...rects.map((r) => r[0] + r[2])), y1 = Math.max(...rects.map((r) => r[1] + r[3]));
  return { x: host.x * TILE_CH + k * x0, y: host.y * TILE_LN + k * y0, w: k * (x1 - x0), h: k * (y1 - y0) };
}

// A shaken fruit tree's fruit, lying where their fall leaves them: collectables (App dropFruit; the
// editor's gallery shows one). `falling`: they fall there from the crown first (fallFrom).
// `only`: just these (overlay groups).
function fruitEnts(tree: Ent, falling = false, only?: number[]): Ent[] {
  const scale = tree.scale ?? 1;
  const { overlay: landed, drops } = fruitLanded(tree.overlay ?? [], tree.sprite.length);
  const groups = [...new Set(landed.filter((o) => o.g !== undefined).map((o) => o.g as number))].filter((g) => !only || only.includes(g));
  const fruit: Ent[] = groups.map((g) => {
    const parts = landed.filter((o) => o.g === g);
    const body = parts.reduce((a, b) => (b.s > a.s ? b : a));
    // a box round the fruit, in the tree's sprite cells (a cell is 0.6 em wide)
    const W = Math.ceil((body.s * 0.66) / 0.6) + 2;
    const H = Math.ceil(body.s * 0.66) + 2;
    const bx = body.x - W / 2;
    const by = body.y - H / 2;
    return {
      id: `coconut-${Date.now()}-${g}`,
      kind: 'coconut' as const,
      x: tree.x + (bx * scale) / TILE_CH,
      y: tree.y + (by * scale) / TILE_LN,
      sprite: Array.from({ length: H }, () => ' '.repeat(W)),
      interactable: true,
      scale,
      ...(falling ? { fallFrom: drops.get(g) } : {}),
      overlay: parts.map(({ g: _g, z: _z, cl: _cl, ...o }) => ({ ...o, x: o.x - bx, y: o.y - by })),
    };
  });
  return fruit;
}

const ITEM_TYPES: ItemType[] = ['flower', 'stone', 'date', 'coconut', 'cactus', 'fern', 'iceflower', 'seed', 'bloom', 'strawberry', 'pumpkin'];

// The translated modifiers, in words. The model's own narrative already sits
// in funcDesc; this is the honest mechanical readout underneath it, so a
// player can tell a real effect from flavour text.
const BEHAVIOR_WORDS: Record<string, string> = {
  water_area: 'waters nearby crops',
  harvest_area: 'harvests nearby ripe crops',
  grant_coins: 'earns a few coins',
};

function describeEffect(fn: ItemFunction): string {
  const m = fn.modifiers;
  const bits: string[] = [];
  if (m.growMsModifier < 0) bits.push(`crops grow ${Math.round(-m.growMsModifier * 100)}% faster`);
  if (m.growMsModifier > 0) bits.push(`crops grow ${Math.round(m.growMsModifier * 100)}% slower`);
  if (m.waterRetentionMult > 1) bits.push(`stay watered ${m.waterRetentionMult.toFixed(1)}x longer`);
  if (m.yieldBonus > 0) bits.push(`+${m.yieldBonus} per harvest`);
  if (fn.behavior) bits.push(BEHAVIOR_WORDS[fn.behavior.action] ?? 'acts on its own');
  const range = m.radiusTiles === 0 ? 'the bed it sits on' : `${m.radiusTiles} tiles around it`;
  return bits.length > 0 ? `${bits.join(', ')}, within ${range}.` : 'purely decorative.';
}

const emptyInv = (): Record<ItemType, number> =>
  Object.fromEntries(ITEM_TYPES.map((t) => [t, 0])) as Record<ItemType, number>;

// collect()'s inventory key for a given entity kind — identity for every
// gatherable whose EntityKind already IS its ItemType, except flowerplus:
// that kind stays distinct from the plain ItemType 'flower' because its
// entity needs its own CSS (.ent.flowerplus, the block-glyph perCell fix —
// see sprites.ts) and its own decorative sprite/placement in world.ts, but
// it collects into the SAME 'flower' inventory slot/sell price as any other
// wildflower rather than needing a whole second catalog entry for one more
// bloom shape.
const COLLECT_AS: Partial<Record<EntityKind, ItemType>> = { flowerplus: 'flower' };

// The player-rig's stacking order is fixed, not row-sorted like every other
// entity (see the ColoredSprite map's `zIndex: footprint(e).row` and the
// bridge's own `+ 1000` bump) — the player should never be tucked BEHIND a
// tree, building or bridge it's standing in front of just because that
// entity's footprint row happens to be numerically later. Comfortably above
// any footprint row (MAP_H tops out well under 1000), so nothing in the
// world can ever out-rank it.
const PLAYER_Z_INDEX = 100000;

// Held-key movement: one tile step per interval while a direction is held.
// Walking is deliberately unhurried; holding Shift dashes at the fast pace.
// last transform the walk loop wrote to .world / .player-rig (see setMotion)
const lastMotion = new WeakMap<HTMLElement, string>();

// what Mitchy's Recraft costs (coins)
const RECRAFT_PRICE = RECRAFT_COINS;
// a held item's box, in shares of the player's width / height, and where
// the left hand is (share of the width from the left edge)
const HELD_BOX = { w: 0.38, h: 0.26 };
const LEFT_HAND_FRAC = 0.37;
// how long the checkpoint save chip shows (a new quest part)
const CHECKPOINT_MS = 1600;
// Intro Part C: how long the crafting token takes to fly to the player
const TOKEN_FX_MS = 900;
// the quest flow (src/quest/): how long QUEST COMPLETE stays, boat speed (tiles/s)
const QUEST_DONE_MS = 3800;
// a hint's camera (runHint): the glide to the objective and back, and the hold
const HINT_GLIDE_MS = 700;
const HINT_HOLD_MS = 1400;
const HINT_BLINK_MS = 5000;
// what counts as a resource for LITTLE THINGS ADD UP's hint
const RESOURCE_KINDS = new Set<EntityKind>(['flower', 'flowerplus', 'stone', 'date', 'cactus', 'fern', 'iceflower']);
const SAVE_SCREEN_MS = 1600; // the black saving screen stays at least this long
const QUEST_SAIL_SPEED = 4;
// the sail eases up to speed over this many tiles, and down again at the end
const SAIL_RAMP_TILES = 3;
const MARKER_BOAT_LAUNCH = 'quest.boatLaunch'; // sceneMarkers.ts
const MARKER_SHOP_LANDING = 'quest.shopLanding'; // where the boat trips go ashore on the shop island
const LAND_REACH = 2.5;
const DECK_REACH = 3.5; // the same onto a pier's boards, whose posts keep the boat a little off
const POND_REACH = 1; // tiles from the player's feet to a pond's box to fill at it
// the old animated pond, or a glyph pond (an editor asset with water keys)
const isPond = (e: Ent) => e.kind === 'pond' || !!e.sway;
// the water kept between a sailing boat's hull and the sand: ~2-3 px each way
// (a ch is 8.4 px, an em 14)
const BOAT_SHORE_GAP = { ch: 0.3, em: 0.2 };
const BOARD_REACH = 3; // tiles from the player to the boat's edge to climb in // tiles from the boat to a shore click that lands
const BOAT_SCALE = 1.9;
// cinematic walking speeds (tiles/s): a calm stroll, slower than the player's own walk
const WALK_SPEED_MITCHY = 2.6;
const WALK_SPEED_PLAYER = 3;

const WALK_MS = 170;
const DASH_MS = 100;
// How long you need to hold a direction into a placed item before it slides.
const PUSH_HOLD_MS = 1000;
// ---- caps on placed-item behaviors (see the trigger effect below) --------
// The world clock ticks once a second; nothing an item does may run at that
// rate. One fire per item per cooldown, and coins are capped for the whole
// day across every item — 40/day can fund two of the three daily tokens, so
// a coin-granting gadget is a bonus, never a replacement for farming.
const ITEM_COOLDOWN_MS = 30_000;
const COINS_PER_GRANT = 2;
const DAILY_COIN_CAP = 40;

// How long the Ctrl+S "Saving…" indicator stays up (and movement/interact
// stay locked). writeSave() itself is a synchronous localStorage.setItem —
// effectively instant — so this is purely cosmetic: long enough to read as
// "a thing happened," short enough not to feel like lag. The CSS animation
// duration (styles.css, .hud-tc) is matched to this exact value.
const SAVE_INDICATOR_MS = 550;
// the autosave (the new design; the start editor only borrows a save)
const AUTOSAVE = NEW_DESIGN && !START_EDITOR;
const AUTOSAVE_WAIT_MS = 900;
const AUTOSAVE_EVERY_MS = 60_000;
const SAVED_TICK_MS = 2000; // the tick on "Save game"
const OFFLINE_NOTE_MS = 3000; // no connection for this long: the note
let firstStart = true; // no game has run on this page yet
// How much earlier than a full WALK_MS/DASH_MS the very first left/right step
// off idle fires, so it lands safely before that direction's walk-frame timer
// flips off frame 1 (see freshStartDirRef in the component below) instead of
// racing it. Comfortably under either interval without shortening the pause
// enough to feel snappier.
const FRESH_START_FRAME_MARGIN_MS = 30;
// step cadence + transition are multiplied by this while gliding along a
// collider, so wall-hugging is noticeably gentler than open-field movement
const GLIDE_SLOW = 2.2;
// Physical shape of one character cell in this font (font.ts WORLD_ASPECT: a
// line is ~1.667x the width of a character). A tile is
// TILE_CH chars wide but TILE_LN lines tall, so a vertical-only step and a
// diagonal step cover MORE true pixels than a horizontal one — without this,
// they'd finish in the exact same fixed duration and so visibly move at a
// different true speed (diagonals fastest, vertical slowest). speedScale()
// below normalizes every direction to the horizontal case's true px/sec.
const CELL_ASPECT = WORLD_ASPECT;
function speedScale(dx: number, dy: number): number {
  if (!dx && !dy) return 1;
  const dist = Math.hypot(dx * TILE_CH, dy * TILE_LN * CELL_ASPECT);
  return dist / TILE_CH;
}
const DIRS: Record<string, [number, number]> = {
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

// One entry per held-key walk direction — see walkDir/walkAnim in Game().
const WALK_CYCLES = {
  up: { frames: S.WALK_UP_FRAMES, palette: S.WALK_UP_PALETTE, padTop: S.WALK_UP_PAD_TOP },
  down: { frames: S.WALK_DOWN_FRAMES, palette: S.WALK_DOWN_PALETTE, padTop: S.WALK_DOWN_PAD_TOP },
  left: { frames: S.WALK_LEFT_FRAMES, palette: S.WALK_LEFT_PALETTE, padTop: S.WALK_LEFT_PAD_TOP },
  right: { frames: S.WALK_RIGHT_FRAMES, palette: S.WALK_RIGHT_PALETTE, padTop: S.WALK_RIGHT_PAD_TOP },
} as const;

// The watering animation (see `watering` in Game): how long each frame
// holds (ms, the SVG's own 1.8 s loop: ready 25%, extend 20%, pour 30%,
// extend 25%), and which frame each phase shows.
type WaterPhase = 'ready' | 'extend' | 'pour' | 'done';
const WATER_MS = { ready: 450, extend: 360, pourMin: 540, done: 450 };
const WATER_POSE: Record<WaterPhase, number> = { ready: 0, extend: 1, pour: 2, done: 1 };
// One watering animation per side the plant can be on. Only facing right has
// its own art so far (player_watering_right.svg) and left is it mirrored;
// add 'up' / 'down' here when they have theirs - until then waterAnimFor uses
// the side the plant leans to.
const WATER_ANIMS: Partial<Record<'right' | 'left' | 'up' | 'down', S.WaterAnim>> = {
  right: S.WATER_RIGHT,
  left: S.WATER_LEFT,
};

// Per-direction multiplier on the walk-FRAME interval only (see the effect
// below) — purely cosmetic leg cadence, independent of how fast the character
// actually crosses tiles (that's still WALK_MS/DASH_MS everywhere). <1 cycles
// the frames faster than the tile-step pace; 1 keeps them in lockstep. Down's
// 4-frame bake (see WALK_DOWN's comment in sprites.ts) reads a little
// sluggish at the normal cadence, so it's nudged up; the others are untouched.
const WALK_FRAME_SPEED: Record<'up' | 'down' | 'left' | 'right', number> = {
  up: 1,
  down: 1,
  left: 1,
  right: 1,
};

const STORAGE_SLOTS = 5;

// ---------------------------------------------------------------------------
// HUD geometry. Proportions taken from the design sketch and kept in ONE place
// (CSS reads the sizes back out as custom properties), so the whole planetary
// menu rescales from these four numbers:
//   sketch: avatar 145, button 70 (0.48x), orbit radius ~228 (3.17x avatar-r),
//           buttons at -81 / -36 / +14 degrees.
// ---------------------------------------------------------------------------
const HUD_AVATAR = 104; // avatar diameter (px)
const HUD_BTN = 50; //     orbit button diameter (px)
const ORBIT_R = 165; //    orbit radius, avatar centre -> button centre (px)
const ORBIT_ANGLES = [-80, -36, 14]; // degrees, 0 = right, negative = up

const rad = (deg: number) => (deg * Math.PI) / 180;
const ORBIT_POS = ORBIT_ANGLES.map((a) => ({
  x: Math.cos(rad(a)) * ORBIT_R,
  y: Math.sin(rad(a)) * ORBIT_R,
}));

// Arc connectors between consecutive buttons. Each segment is pulled in by the
// angular half-width of a button (plus a little air) so the dashes stop at the
// rims instead of running underneath them.
const ORBIT_BOX = 2 * (ORBIT_R + HUD_BTN); // svg is centred on the avatar
const ORBIT_C = ORBIT_BOX / 2;
const ORBIT_VIEWBOX = `0 0 ${ORBIT_BOX} ${ORBIT_BOX}`;
const ARC_GAP = (Math.asin((HUD_BTN / 2 + 7) / ORBIT_R) * 180) / Math.PI;
const ORBIT_ARCS = ORBIT_ANGLES.slice(0, -1).map((a, i) => {
  const from = a + ARC_GAP;
  const to = ORBIT_ANGLES[i + 1] - ARC_GAP;
  const p = (deg: number) =>
    `${ORBIT_C + Math.cos(rad(deg)) * ORBIT_R} ${ORBIT_C + Math.sin(rad(deg)) * ORBIT_R}`;
  return `M ${p(from)} A ${ORBIT_R} ${ORBIT_R} 0 0 1 ${p(to)}`;
});


// Reference camera viewport in world units (ch / lines) — the "design view".
// It is fitted to the screen with a COVER rule: scaled up until it covers the
// whole viewport, cropping whatever overflows on the longer axis. So every
// player sees the same amount of world (never more), the game always runs
// edge-to-edge, and no black letterbox bars are ever drawn.
// (the design view, VIEW_W x VIEW_H, and clampCam live in world.ts)
const MAX_ZOOM = 1;
// Zoom is MULTIPLICATIVE (z *= e^(-delta*k)) rather than a fixed +/- step, so
// each notch changes the view by the same PERCENTAGE at any zoom level — that
// is what makes it feel even instead of accelerating as you zoom out. The
// raw wheel delta is used (not Math.sign), so a trackpad's small deltas give
// fine control and a mouse notch a bigger jump, naturally.
const ZOOM_SENSITIVITY = 0.0018; // ~17% per 100px notch
const ZOOM_MS = 110; // tween length for the camera transform
// Each wheel notch pulls the world point under the cursor this far toward the
// screen CENTRE, so a few notches bring whatever you pointed at to the middle
// (1 = jump straight there, 0 = ignore the mouse entirely).
const ZOOM_RECENTRE = 0.45;
const RECENTRE_MS = 280; // glide back to the player (Space / double-tap)

type StorEntry = { where: 'store' | 'inv'; item: ItemType };

// Selectable items in the storage modal: chest items first, then inventory.
function storageList(
  storage: Record<ItemType, number>,
  inv: Record<ItemType, number>,
): StorEntry[] {
  return [
    ...ITEM_TYPES.filter((t) => storage[t] > 0).map((item) => ({ where: 'store' as const, item })),
    ...ITEM_TYPES.filter((t) => inv[t] > 0).map((item) => ({ where: 'inv' as const, item })),
  ];
}


type Modal =
  // equipPick: opened from the hand slot's "Equip" — non-equippable slots are
  // greyed out and a click equips instead of opening details.
  // plantSlot: opened with [F] at the garden bed's free spot (plant mode);
  // sel: what's picked there
  | { t: 'inventory'; equipPick?: boolean; plantSlot?: number; sel?: string }
  // page: one of the sub-pages Settings opens (Controls, Crafting preferences)
  | { t: 'settings'; page?: 'controls' | 'prefs' }
  | { t: 'detail'; item: ItemType }
  | { t: 'detailOwned'; ownedId: string; sel: number }
  | { t: 'dialog'; sel: number }
  | { t: 'talk'; first: boolean }
  // sailing the quest's boat: go ashore at the clicked shore tile?
  | { t: 'land'; x: number; y: number; sel: number }
  | {
      t: 'shop';
      tab: 'sell' | 'buy';
      cat: Category;
      // Sell: the selected resource (null = the first one), how many to sell
      // and Mitchy's line (null = his default question)
      pick: ItemType | null;
      amount: number;
      line: string | null;
      confirm: ShopItem | null;
      csel: number;
      poor: boolean;
      limited?: boolean; // tried to buy a token after today's 3 are gone
      sellOnly?: boolean; // opened from Mitchy's Sell Items: no Buy switch
    }
  // carry the whole token object (not just its id) so the modal survives the
  // token being consumed into an item during the success→folded flow
  // `recraft`: reworking a crafted item (Mitchy's Recraft, 12 coins paid):
  // its old chat comes back, and the new result replaces that item
  | { t: 'craft'; token: OwnedItem; confirmClose?: boolean; recraft?: { replaces: string; name: string; chat: ChatLine[]; item?: OwnedItem; prompt?: string } }
  | { t: 'recraft'; line?: string }
  // (/1b) the paint workshop on an owned crafted item (craft/PaintWorkshop.tsx)
  | { t: 'paint'; ownedId: string; ask?: PaintWay } // ask: leaving, not confirmed yet
  | { t: 'houseMenu'; sel: number }
  | { t: 'storage'; slot: number; sel: number; menuOpen: boolean }
  | { t: 'crop'; slot: number; sel?: number }
  // Universal click-to-interact confirm (see interact.ts) — replaces the old
  // proximity `[F]` dispatch for every collectible/palm/cat/shop/house/
  // laundry/crop/garden-door interaction.
  | { t: 'interact'; ref: InteractRef; sel: number }
  // a clicked placed item: back into the inventory (the quest's boat: enter it)
  | { t: 'placed'; id: string; sel: number }
  // Intro Part C: the Inventory in resource-payment mode (Mitchy's crafting
  // token). `offer` is the temporary selection: nothing leaves the
  // inventory until the purchase is confirmed. `help` shows the "What am I
  // buying again?" reminder without touching the offer.
  | { t: 'pay'; sel: ItemType | null; offer: Partial<Record<ItemType, number>>; help: boolean }
  | null;

// The modals a click in the world opens: [F] is their yes
const F_MODALS = new Set<string>(['interact', 'placed', 'crop', 'land']);

// Mitchy's "!" bubble: shown within this many tiles of him; its drawn height
// in em (the .mitchy-bubble-art scale x its rows), for lifting his label over it
const MITCHY_BUBBLE_TILES = 6;
const MITCHY_BUBBLE_SCALE = 0.3;
const MITCHY_BUBBLE_H = SPEECH_BUBBLE.length * MITCHY_BUBBLE_SCALE + 0.4;
// the big ones: offered from a little further away
// (dates: they lie at the palm's foot, its trunk keeps the player back)
const PROMPT_WIDE_KINDS = new Set<EntityKind>(['cat', 'house', 'shop', 'hotspot', 'date']);
// The F label's bottom-left goes on an object's top-right corner, except for
// these kinds: there it's beside the drawn shape this far down (of its height)
const LABEL_BESIDE: Partial<Record<EntityKind, number>> = { palm: 0.78 };

// The players' links /intro/1 and /intro/2 keep the camera at the closest
// zoom, on the player: the mouse wheel does nothing there (cinematics and
// hints still move it)
const ZOOM_LOCKED = /^\/intro\/[12]\/?$/.test(window.location.pathname) || REVIEW;

// O (options) opens Settings, like the profile menu's Settings, and closes it
const SETTINGS_KEY = 'o';
// a key typed into a text field is text, not a shortcut
const typing = (ev: KeyboardEvent) => !!(ev.target as Element | null)?.closest?.('input, textarea, [contenteditable="true"]');

// Settings > Controls: every key the game listens to (the handler is
// handlerRef further down), in the order a new player needs them.
const CONTROLS: [string, string[]][] = [
  ['Move', ['W', 'A', 'S', 'D']],
  ['Interact / menus', ['Click']],
  ['Dash', ['Shift']],
  ['Interact nearby or confirm', ['F']],
  ['Return a nearby boat to your inventory', ['B']],
  ['Inventory', ['I']],
  ['Map', ['M']],
  ['Settings', ['O']],
  ...(ZOOM_LOCKED ? [] : [['Zoom', ['Mouse wheel']] as [string, string[]]]),
  ['Choose in menus', ['↑', '↓', 'Enter']],
  ['Back / close', ['Esc']],
  ['Download a backup', SAVE_KEYS.split(' + ')],
];

// Modals drawn as a full-screen <Sheet> (with its own back / close buttons)
const SHEET_MODALS = new Set<NonNullable<Modal>['t']>(['craft', 'recraft', 'inventory', 'detail', 'detailOwned', 'pay', 'shop', 'storage', 'talk']);

const FRESH_SHOP: Modal = {
  t: 'shop',
  tab: 'buy', // the shop opens on Buy
  cat: 'plant',
  pick: null,
  amount: 1,
  line: null,
  confirm: null,
  csel: 0,
  poor: false,
};

type Bubble = { text: string; width: number } | null;

// The "Save game" button's second line (Settings): "Last saved at 14:05"
const lastSavedLabel = (at: number | null) => {
  const t = saveTime(at);
  return t && `Last saved at ${t}`;
};

// A first-discovery toast (see discover in Game): floats in at the top
// centre, holds 2 s, floats out, then hands over to the next one.
const DISCOVERY_MS = 200 + 3000 + 300;
function DiscoveryToast({ title, sub, onDone }: { title: string; sub: string; onDone(): void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, DISCOVERY_MS);
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="discovery-toast" role="status" style={{ animationDuration: `${DISCOVERY_MS}ms` }}>
      <div className="discovery-title">{title}</div>
      <div className="discovery-sub">{sub}</div>
    </div>
  );
}

// crafting tokens the shop sells: per design on the quest links, else a day
const SHOP_TOKENS = QUEST_ENABLED ? 2 : TOKENS_PER_DAY;


// What a personal link shows instead of the game (quest/session.ts)
const INVITE_TEXT: Record<Exclude<InviteState, 'ok' | 'consent'>, { title: string; text: string }> = {
  finished: { title: 'Playtest complete', text: 'Thank you for taking part. This tab can now be closed.' },
  expired: { title: 'This link has expired', text: 'Please request a new link from the playtest organiser.' },
  'other-device': { title: 'Playtest already started', text: 'Continue in the original browser on the same device, or contact the playtest organiser.' },
  unknown: { title: 'Invalid playtest link', text: 'Open the full link from the invitation.' },
  'no-key': { title: 'Personal link required', text: 'Open the personal link in the playtest invitation.' },
};
function InviteBlocked({ state }: { state: Exclude<InviteState, 'ok' | 'consent'> }) {
  const t = INVITE_TEXT[state];
  if (NEW_DESIGN)
    return (
      <div className="full-screen" role="alert">
        <div>
          <Signs />
          <h2>{t.title}</h2>
          <p>{t.text}</p>
        </div>
      </div>
    );
  return (
    <div className="invite-block">
      <div className="ds-panel" role="alert">
        <h2>{t.title}</h2>
        <p>{t.text}</p>
      </div>
    </div>
  );
}

// A personal link's first start: what is recorded, and the participant's
// consent (quests.ts CONSENT). Nothing is sent before they agree.
function Consent({ onAgree, onDecline }: { onAgree: () => void; onDecline: () => void }) {
  const [ok, setOk] = useState(false);
  return (
    <div className={NEW_DESIGN ? 'full-screen consent-page' : 'invite-block'}>
      <div className={NEW_DESIGN ? 'consent' : 'ds-panel consent'} role="dialog" aria-labelledby="consent-title">
        <h2 id="consent-title">{CONSENT.title}</h2>
        {CONSENT.intro.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <ul>
          {CONSENT.recorded.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {CONSENT.notes.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <label className="consent-check">
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /> {CONSENT.agree}
        </label>
        {NEW_DESIGN ? (
          <div className="full-btns">
            {/* (Start can't work before the box is ticked: it comes with it) */}
            {ok && (
              <button className="full-btn first" onClick={onAgree}>
                {CONSENT.start}
              </button>
            )}
            <button className="full-btn" onClick={onDecline}>
              {CONSENT.decline}
            </button>
          </div>
        ) : (
          <div className="consent-actions">
            <button className="ds-action go" disabled={!ok} onClick={onAgree}>
              <span>{CONSENT.start}</span>
            </button>
            <button className="ds-action" onClick={onDecline}>
              <span>{CONSENT.decline}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  // /start-editor (dev) goes straight to the map, with the editor open
  // a refresh while playing goes straight back into the game (save.ts
  // tabInGame); a personal link's run is resumed on the server first
  const [resuming, setResuming] = useState(() => !START_EDITOR && PERSONAL_LINK && tabInGame());
  const [started, setStarted] = useState(() => START_EDITOR || (!PERSONAL_LINK && tabInGame()));
  useEffect(() => {
    if (started && !START_EDITOR) setTabInGame(true);
  }, [started]);
  // a personal link that never started asks for consent on Start
  const [fresh, setFresh] = useState(false);
  const [consent, setConsent] = useState<'ask' | 'declined' | null>(null);
  // a personal link: checked before anything else shows
  const [invite, setInvite] = useState<InviteState | 'checking'>(PERSONAL_LINK ? 'checking' : 'ok');
  useEffect(() => {
    if (!PERSONAL_LINK) return;
    if (!INVITE_KEY) return setInvite('no-key');
    if (inviteDoneHere()) {
      void retryInviteFinish(); // in case the server never heard it
      return setInvite('finished');
    }
    fetch('/api/session/check', { headers: inviteHeaders() })
      .then((r) => r.json())
      .then((d: { state?: string }) => {
        const st = d.state;
        setFresh(st === 'not-started');
        setInvite(st === 'finished' || st === 'expired' || st === 'other-device' || st === 'unknown' ? st : 'ok');
      })
      .catch(() => setInvite('ok')); // offline: play (crafting goes offline too)
  }, []);
  // the survey's "finished" until the server has it (quest/session.ts)
  useEffect(() => {
    if (!PERSONAL_LINK) return;
    const iv = window.setInterval(() => void retryInviteFinish(), 20000);
    return () => window.clearInterval(iv);
  }, []);
  // the game closing (or hidden) before the survey: when, for the dashboard
  // (a run without the survey ends there) and the run log
  useEffect(() => {
    if (!PERSONAL_LINK || !started) return;
    const close = () => {
      sendSeen();
      logEvent('session', { what: 'close' });
    };
    const hidden = () => {
      if (document.visibilityState === 'hidden') sendSeen();
    };
    window.addEventListener('pagehide', close);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('pagehide', close);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [started]);
  // crafting feedback waiting from an earlier visit goes out now
  useEffect(() => {
    if (CRAFT_FEEDBACK || CRAFT_CLARIFY || QUEST_ENABLED) flushFeedbackOutbox();
  }, []);
  // Start fades the landing to black (0.5 s), then the game (and the intro
  // cinematic, which opens on black) takes over: no hard cut
  const [leaving, setLeaving] = useState(false);
  // the start screen's own map (its own chunk; live from /start-editor in dev)
  const startMap = useStartMap(!started && !resuming);
  // a personal link: starts (or resumes) the run on the server; false = the
  // game can't start (consent, a blocked link, or on to the other link)
  const enterRun = async (agreed: boolean): Promise<boolean> => {
    const st = fresh && !agreed ? 'consent' : await startInviteRun(agreed);
    if (st !== 'ok') {
      if (st === 'consent') setConsent('ask');
      else setInvite(st);
      return false;
    }
    setConsent(null);
    const r = currentRun();
    // the key belongs to the other design order's link
    if (r && r.link !== window.location.pathname.replace(/\/$/, '')) {
      window.location.replace(`${r.link}?k=${encodeURIComponent(INVITE_KEY ?? '')}`);
      return false;
    }
    return true;
  };
  useEffect(() => {
    if (!resuming || invite !== 'ok') return;
    void enterRun(false).then((ok) => {
      if (ok) setStarted(true);
      setResuming(false);
    });
  }, [resuming, invite]); // eslint-disable-line react-hooks/exhaustive-deps
  // ---- one tab plays (recovery/tabs.ts) ----
  // the game is drawn once this tab may play; `run` counts its starts from the
  // save (after another tab played, that tab's save is loaded)
  const [role, setRole] = useState(tabRole);
  const [run, setRun] = useState(() => (!TAB_GUARD || tabRole() === 'play' ? 1 : 0));
  const go = useRef<(() => void) | null>(null); // what waits for the player's choice
  useEffect(
    () =>
      onTabRole((r) => {
        setRole((was) => {
          if (r === 'play' && was !== 'hold' && was !== 'play') setRun((n) => n + 1);
          return r;
        });
        if (r === 'play') {
          go.current?.();
          go.current = null;
        }
      }),
    [],
  );
  // straight into the game (a refresh, a personal link's run)
  useEffect(() => {
    if (!started || START_EDITOR) return;
    if (!TAB_GUARD) return claimSave();
    if (tabRole() !== 'out') return;
    void askOtherTabs().then((other) => (other ? waitForChoice() : startPlaying()));
  }, [started]);
  const asking = useRef(false);
  const consentBefore = useRef<(() => boolean | void) | undefined>(undefined);
  // before: what else happens once this tab may play (New game, Import save);
  // false: that failed, the start screen stays
  const leave = async (agreed = false, before?: () => boolean | void) => {
    if (leaving || asking.current) return;
    if (PERSONAL_LINK) {
      consentBefore.current = before;
      const ok = await enterRun(agreed);
      if (!ok) return;
    }
    if (TAB_GUARD) {
      asking.current = true;
      const other = await askOtherTabs();
      asking.current = false;
      go.current = () => {
        if (before?.() !== false) openGame();
      };
      return other ? waitForChoice() : startPlaying();
    }
    if (before?.() !== false) openGame();
  };
  const openGame = () => {
    setLeaving(true);
    // the new design: the iris (StartIris.tsx) closes onto beige, starts the
    // game once the screen is covered and opens again from the player
    if (NEW_DESIGN) return setIris(true);
    window.setTimeout(() => setStarted(true), LANDING_FADE_MS);
  };
  const [iris, setIris] = useState(false);
  const irisEl = iris && <StartIris onCovered={() => setStarted(true)} />;
  if (invite !== 'ok' && invite !== 'checking' && invite !== 'consent') return <InviteBlocked state={invite} />;
  if (consent === 'declined' && NEW_DESIGN)
    return (
      <div className="full-screen" role="status">
        <div>
          <Signs />
          <p>{CONSENT.declined}</p>
        </div>
      </div>
    );
  if (consent === 'declined')
    return (
      <div className="invite-block">
        <div className="ds-panel" role="status">
          <p>{CONSENT.declined}</p>
        </div>
      </div>
    );
  if (consent === 'ask') return <Consent onAgree={() => void leave(true, consentBefore.current)} onDecline={() => setConsent('declined')} />;
  if (resuming) return null; // the loading screen stays up (main.tsx)
  // one tree for both, so the circle (and its loading screen) stays mounted
  // while the game takes over underneath it
  return (
    <>
      {started ? (
        run > 0 && <Game key={run} />
      ) : (
        <>
          {startMap && <Landing map={startMap} onStart={(before) => void leave(false, before)} />}
          {!NEW_DESIGN && <div className="landing-fade" style={{ opacity: leaving ? 1 : 0, transition: `opacity ${LANDING_FADE_MS}ms ease` }} />}
        </>
      )}
      {irisEl}
      {TAB_GUARD && (role === 'ask' || role === 'hold' || role === 'gone' || role === 'closed') && <TabPanel role={role} />}
    </>
  );
}
const LANDING_FADE_MS = 500;
// the new design asks when the game is open twice (the start editor is no game)
const TAB_GUARD = NEW_DESIGN && !START_EDITOR;

// Where a structure is drawn and how it's stacked: its box (a scaled sprite
// shrinks about its bottom-centre, so the offsets keep (x, y) the top-left of
// what you actually SEE, which is what every footprint and collision test
// assumes; a rotated one turns about the art's own centre on the centre of its
// rotated tile box, the box collision and footprint use) and its depth. Used
// by the game's entity map and the start screen's live view alike.
// the terrain's ground rows per text line (font.ts WORLD_ASPECT): a ground
// square is 1ch wide and a fixed 1/GROUND_PER_LINE em tall
const GROUND_PER_LINE = WORLD_ASPECT;
function entPlacement(e: Ent): React.CSSProperties {
  const k = e.scale ?? 1;
  const cw = Math.max(...e.sprite.map((l) => l.length));
  const offX = ((1 - k) * cw) / 2;
  const offY = (1 - k) * e.sprite.length;
  const rot = e.rotation ?? 0;
  const rotBox = rot ? spriteTiles(e.sprite, k, rot) : null;
  return {
    left: rotBox ? `${(e.x + rotBox.wT / 2) * TILE_CH - cw / 2}ch` : `${e.x * TILE_CH - offX}ch`,
    top: rotBox ? `${(e.y + rotBox.hT / 2) * TILE_LN - e.sprite.length / 2}em` : `${e.y * TILE_LN - offY}em`,
    ...(rotBox ? { rotate: `${rot * 90}deg`, transformOrigin: '50% 50%' } : {}),
    // A bridge is meant to read as sitting OVER whatever
    // water/pond it straddles regardless of its own
    // (typically short) footprint row, so it's forced to a
    // flat +1000 bump above the normal depth sort rather
    // than competing on row alone.
    //
    // z-index only accepts integers — footprint(e).row is
    // fractional for anything sub-tile-aligned (the house
    // sits at x 27.85), so every branch here must round or
    // the browser silently drops the whole property (falls
    // back to `auto`, which then loses to any sibling that
    // DOES have an integer z-index).
    //
    // `grasshalm` (ambient ground decoration — the "signs on
    // the ground") is clamped to a small POSITIVE floor
    // rather than pushed negative: `.ground` has no z-index
    // of its own (computed `auto`, i.e. stacking level 0), so
    // a negative value would sink it BELOW the grass/sand
    // layer — invisible, not just "behind everything". 1
    // stays under every other ent (all positive footprint
    // rows) while still beating ground's level 0.
    //
    // 'hotspot' is forced in front so its invisible hit-box
    // still wins the click over the house picture it covers.
    zIndex:
      e.kind === 'bridge'
        ? // a pier lies flat: whoever walks on it, and a boat beside it, draws over it
          1
        : // The cliff is LANDSCAPE, not an object standing in
          // it: everything on the bluff — the cottage above,
          // any decor on the grass crown, the player — has to
          // draw over it, so it takes the lowest level that
          // still beats `.ground` (level 0) rather than its
          // own footprint row. By row it would be the
          // FURTHEST-forward thing in the village (its base is
          // ~9 tiles below the house's) and would paint right
          // over the building it's supposed to be underneath.
          // What lies flat lies as low: a bridge placed after it covers it.
          e.kind === 'cliff' || e.kind === 'gardenslot' || assetOf(e.asset)?.flat
          ? 1
          : pondOutline(e)
            ? // a glyph pond is ground too: whatever stands on its bank (reeds, a
              // palm, the player) draws over it, not only what stands south of it
              Math.max(1, Math.floor(e.y))
          : e.kind === 'grasshalm'
            ? // 2, not 1: ground tufts still lose to every
              // real entity (all positive footprint rows) but
              // must beat the cliff, which they sit on top of.
              Math.max(2, Math.round(footprint(e).row) - 500)
            : e.kind === 'hotspot'
              ? Math.round(footprint(e).row) + 500
              : // Mitchy is a character like the player: always
                // drawn (and clickable) above the scenery he
                // stands in, e.g. palm3, which covers his
                // east-coast waiting spot (MITCHY EXIT)
                e.kind === 'cat'
                ? Math.round(footprint(e).row) + 200
                : Math.round(footprint(e).row),
    ...(k !== 1 ? { scale: `${k}` } : {}),
  };
}

// The player's backing under each glyph: this much darker than the glyph's
// own colour (other sprites use 0.55). Kept very light, and the player is drawn
// without the dark glyph ring (outline={null}) everywhere - start screen, world
// and HUD profile - so the character sits in the island's light tone instead of
// reading as a grey, grimy blob
const PLAYER_SHADE = 0.1;
// furniture's lighter backing (was shared with the player before it went lighter)
const FURNITURE_SHADE = 0.3;
// the new design: the house and the fences on a lighter backing (30 %), so
// they keep their colours instead of a grey veil
const HOUSE_SHADE = 0.3;
const HUD_AVATAR_FONT = 6; // px per row of the HUD head (.hud-avatar-art)

// The start screen's backdrop: a live view of the island's east coast, drawn
// by the game's own layers - the terrain (its ocean shimmers and its foam
// rolls), the structures as world.json has them now (moved or added objects
// show up here too; animated ponds keep moving), and the player standing on
// the grass by the shore with their pixel shadow. A fixed camera, the game's
// own cover fit of the design view, nothing clickable. Mitchy wanders in the
// game, so he isn't pinned here. The layout (camera, zoom, the player's spot,
// the title's place and size) and the start-screen-only objects come from
// world.json, laid out in the editor's Start screen tab.
// The start screen's own map: src/data/startmap.json (a world document: its
// objects and the start screen's layout) + startground.json (its ground
// paint), edited on /start-editor. A chunk of its own (startmapData.ts): the
// game never loads or uses it. Under `pnpm dev` an open start screen follows
// /start-editor live, unsaved (useWorldEditor's broadcast).
export interface StartMap {
  doc: WorldDoc;
  ground: GroundDoc | null; // null: the ground already showing (the editor's own preview)
}
function useStartMap(wanted: boolean): StartMap | null {
  const [map, setMap] = useState<StartMap | null>(null);
  useEffect(() => {
    if (!wanted) return;
    let alive = true;
    void import('./startmapData').then((m) => {
      if (alive) setMap((cur) => cur ?? { doc: m.START_MAP_DOC, ground: m.START_MAP_GROUND });
    });
    let ch: BroadcastChannel | null = null;
    if (import.meta.env.DEV && typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel(START_MAP_CHANNEL);
      ch.onmessage = (ev: MessageEvent<{ doc?: WorldDoc; ground?: GroundDoc; ask?: boolean }>) => {
        const d = ev.data;
        if (!d || d.ask) return;
        setMap((cur) =>
          cur ? { doc: d.doc ?? cur.doc, ground: d.ground ?? cur.ground } : d.doc && d.ground ? { doc: d.doc, ground: d.ground } : cur,
        );
      };
      ch.postMessage({ ask: true }); // an open /start-editor answers with its unsaved state
    }
    return () => {
      alive = false;
      ch?.close();
    };
  }, [wanted]);
  return map;
}

const LANDING_SKIP = new Set(['hotspot', 'blocker', 'cat']);
// `live`: the start editor's preview — the editor already shows this map's
// objects and ground, so nothing is swapped
function LandingWorld({ portrait, map, live = false }: { portrait: boolean; map: StartMap; live?: boolean }) {
  const L = useMemo(() => startScreenOf(map.doc), [map.doc]);
  const fieldRef = useRef<HTMLDivElement>(null);
  const allEnts = useMemo(() => buildStructEnts(map.doc), [map.doc]);
  // Its own objects and ground paint shape the terrain while it's showing
  // (glyphs kept clear, the shade under plants), set before the terrain is
  // drawn; the game gets its own back after. A live update repaints.
  const applied = useRef<{ ents: Ent[] | null; ground: GroundDoc | null; key: number }>({ ents: null, ground: null, key: 0 });
  if (!live) {
    const a = applied.current;
    if (a.ents !== allEnts) {
      setLiveStructEnts(allEnts);
      resetTerrainStructs();
      if (a.ents) a.key += 1;
      a.ents = allEnts;
    }
    if (map.ground && a.ground !== map.ground) {
      showGround(map.ground);
      showElevation(false);
      a.ground = map.ground;
    }
  }
  useEffect(
    () => () => {
      if (live) return;
      setLiveStructEnts(STRUCT_ENTS);
      showGround(null);
      showElevation(true);
      resetTerrainStructs();
    },
    [live],
  );
  const [dims, setDims] = useState({ w: 940, h: 560, scale: 1, viewW: VIEW_W, viewH: VIEW_H, charW: 14 * CH_EM, lineH: 14 });
  useLayoutEffect(() => {
    // the same measuring and COVER fit as the game's (see Game's dims)
    const compute = () => {
      const el = fieldRef.current;
      const box = el?.parentElement?.parentElement;
      if (!el || !box) return;
      const probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;visibility:hidden;top:0;left:0;width:100ch;height:100em;line-height:1;';
      el.appendChild(probe);
      const charW = probe.offsetWidth / 100;
      const lineH = probe.offsetHeight / 100;
      el.removeChild(probe);
      const availW = box.clientWidth;
      const availH = box.clientHeight;
      if (!charW || !lineH || !availW || !availH) return;
      const scale = Math.max(availW / (VIEW_W * charW), availH / (VIEW_H * lineH));
      const w = availW / scale;
      const h = availH / scale;
      setDims({ w, h, scale, viewW: w / charW, viewH: h / lineH, charW, lineH });
    };
    compute();
    window.addEventListener('resize', compute);
    return () => window.removeEventListener('resize', compute);
  }, []);
  // upright screens (phones) see only a narrow strip: centre it on the player
  // and the shore beside them, the player low, below the buttons
  const zoom = portrait ? 1 : L.zoom;
  const view = portrait ? { x: L.player.x - 1, y: L.player.y - 6 } : L.view;
  const viewW = dims.viewW / zoom;
  const viewH = dims.viewH / zoom;
  const camX = clampCam(view.x * TILE_CH, viewW, GROUND_W);
  const camY = clampCam(view.y * TILE_LN, viewH, GROUND_H);
  const res = dims.scale * zoom * (window.devicePixelRatio || 1);
  const ents = useMemo(() => allEnts.filter((e) => !LANDING_SKIP.has(e.kind)), [allEnts]);
  const frame = START_PLAYER_FRAME; // the player mid-step (world.ts)
  const playerK = startPlayerK(L); // the editor's size slider included
  const playerW = Math.max(...frame.sprite.map((l) => l.length));
  return (
    <div className="landing-world" aria-hidden>
      <div style={{ transform: `scale(${dims.scale})`, transformOrigin: '0 0' }}>
        <div className="field" ref={fieldRef} style={{ width: dims.w, height: dims.h }}>
          <div className="sky-bg" />
          <div
            className="world"
            style={{
              width: `${GROUND_W}ch`,
              height: `${GROUND_H}em`,
              transform: `translate3d(${-camX * zoom}ch, ${-camY * zoom}em, 0) scale(${zoom})`,
            }}
          >
            <TerrainCanvas
              camX={camX}
              camY={camY}
              viewW={viewW}
              viewH={viewH}
              zoom={zoom}
              scale={dims.scale}
              charW={dims.charW}
              lineH={dims.lineH}
              growthWindow={0}
              structKey={applied.current.key}
            />
            {/* the objects' contact shadows, as in the game (src/shadows.ts):
                the start screen drew none, so its bench and palms floated */}
            <div className="fence-shadows" style={{ '--fence-shadow': SHADOW.colour(), opacity: SHADOW.opacity.object } as React.CSSProperties}>
              {ents.flatMap((e) => {
                const shape = shadowShapeOf(e);
                if (!shape) return [];
                return shadowRects(e, shape, TILE_CH, TILE_LN, GROUND_PER_LINE).map((r, i) => (
                  <i key={`${e.id}-${i}`} style={{ left: `${r.left}ch`, width: `${r.width}ch`, top: `${r.top / GROUND_PER_LINE}em` }} />
                ));
              })}
            </div>
            {ents.map((e) =>
              e.kind === 'pond' ? (
                <PondLayer key={e.id} ent={e} charW={dims.charW} lineH={dims.lineH} res={res} />
              ) : (
                <Fragment key={e.id}>
                {NEW_DESIGN && e.kind === 'grasshalm' && <GrassShadow e={e} />}
                <EntSprite
                  kind={e.kind}
                  asset={e.asset}
                  charW={dims.charW}
                  lineH={dims.lineH}
                  res={res * (e.scale ?? 1)}
                  className={'ent ' + e.kind}
                  style={entPlacement(e)}
                  sprite={e.sprite}
                  colors={e.colors}
                  bg={e.bg}
                  overlay={e.overlay}
                  palette={e.palette}
                  perCell={e.kind === 'flowerplus' || e.kind === 'house' || e.kind === 'cliff'}
                  sway={e.sway}
                  blend={e.blend}
                  // an asset with its own cell fills (bg) is drawn solid too, so the fills show
                  solidCells={['house', 'bridge', 'shop', 'palm', 'boulder', 'grasshalm', 'fence', 'gate', 'date', 'bench'].includes(e.kind) || !!e.bg}
                />
                </Fragment>
              ),
            )}
            <div
              className="player-rig"
              style={{
                transform: `translate3d(${L.player.x * TILE_CH}ch, ${L.player.y * TILE_LN}em, 0)`,
                zIndex: PLAYER_Z_INDEX,
              }}
            >
              <PlayerShadow x={L.player.x} y={L.player.y} cx={(playerK * playerW) / 2} footEm={playerK * frame.sprite.length} />
              <SolidSpriteCanvas
                className="player-sprite"
                style={{
                  left: `${-((1 - playerK) * playerW) / 2}ch`,
                  top: `${-(1 - playerK) * frame.sprite.length}em`,
                  scale: `${playerK}`,
                }}
                sprite={frame.sprite}
                colors={frame.colors}
                palette={S.WALK_DOWN_PALETTE}
                eyes={eyesOf('down', frame)}
                shade={PLAYER_SHADE}
                outline={null}
                charW={dims.charW}
                lineH={dims.lineH}
                res={res * playerK}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// the window's width, and whether it's upright (phones: the start screen
// keeps its own phone layout)
function useScreen(): { w: number; portrait: boolean } {
  const q = '(max-aspect-ratio: 9/10)';
  const read = () => ({ w: window.innerWidth, portrait: window.matchMedia(q).matches });
  const [scr, setScr] = useState(read);
  useEffect(() => {
    const on = () => setScr(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return scr;
}

// `preview`: the start editor's full-window preview (its map is already
// showing); `uiOnly`: just the title and the buttons, drawn in the start
// editor's frame on the map (EditorLayers StartLayer) — not clickable
type ImportProblem = 'invalid' | 'unread' | 'unwritten';
const IMPORT_PROBLEM: Record<ImportProblem, { title: string; text: string }> = {
  invalid: { title: 'Invalid save file', text: 'Choose an ASCIIA BAY backup (.json). The current game state hasn’t changed.' },
  unread: { title: 'Couldn’t read this file', text: 'Choose the file again or select another backup.' },
  unwritten: { title: 'Couldn’t import save', text: 'This browser couldn’t store the selected file. The current game state hasn’t changed.' },
};

// a question on the start screen: arrows and Enter pick, Esc is the last option (back)
function LandingChoice({ title, text, note, backup, options, onPick }: { title: string; text: React.ReactNode; note?: React.ReactNode; backup?: React.ReactNode; options: string[]; onPick: (i: number) => void }) {
  const [sel, setSel] = useState(0);
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') setSel((s) => (s + (ev.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length);
      else if (ev.key === 'Escape') onPick(options.length - 1);
      else if (ev.key === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) onPick(sel);
      else return;
      ev.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onPick(options.length - 1)}>
      <ChoicePanel title={title} question={text} note={note} backup={backup} options={options} sel={sel} onSel={setSel} onPick={onPick} />
    </div>
  );
}

function Landing({ onStart, map, preview = false, uiOnly = false }: { onStart: (before?: () => boolean | void) => void; map: StartMap; preview?: boolean; uiOnly?: boolean }) {
  const START_SCREEN: StartScreen = useMemo(() => startScreenOf(map.doc), [map.doc]);
  const [problem, setProblem] = useState<ImportProblem | null>(null);
  // the file that was read: waits for a yes when it would replace a save, and for Retry
  const [picked, setPicked] = useState<SaveState | null>(null);
  const [confirmImport, setConfirmImport] = useState<SaveState | null>(null); // the save it would replace
  const fileRef = useRef<HTMLInputElement>(null);
  // Computed once at mount — Landing only ever shows before Game exists, so
  // there's no live game state to react to here, just whatever's already in
  // localStorage from a previous session.
  const [hasSave] = useState(() => loadSave() !== null);
  // New Game is destructive (deletes the persistent save), so it's gated
  // behind an explicit confirmation rather than firing on the first click.
  const [confirmNewGame, setConfirmNewGame] = useState(false);
  const { w: screenW, portrait } = useScreen();
  const ui = START_SCREEN.ui;
  const title = START_SCREEN.title;
  const sub = START_SCREEN.subtitle;
  const titleSrc = startTitleUrl(title);

  function handleImportFile(file: File) {
    setProblem(null);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseSave(String(reader.result));
      if (!parsed) return setProblem('invalid');
      setPicked(parsed);
      const target = importTarget(parsed);
      const old = target ? loadSaveForLink(target) : loadSave();
      if (old) setConfirmImport(old);
      else importSave(parsed);
    };
    reader.onerror = () => setProblem('unread');
    reader.readAsText(file);
  }
  // a user-test run continues on the link of its design order: a "BA"
  // save imported on /1 moves to /2 (and the other way round)
  function importTarget(s: SaveState) {
    const target = s.testSession ? linkOfOrder(s.testSession.order) : null;
    return target && target !== LINK ? target : null;
  }
  function importSave(s: SaveState) {
    setConfirmImport(null);
    setProblem(null);
    const target = importTarget(s);
    if (target) {
      if (!writeSaveForLink(target, s)) return setProblem('unwritten');
      const intro = window.location.pathname.startsWith('/intro') ? '/intro' : '';
      window.location.assign(`${intro}/${target}`);
      return;
    }
    onStart(() => {
      const ok = replaceSave(s);
      if (!ok) setProblem('unwritten');
      return ok;
    });
  }

  // the start screen's choices, top to bottom
  const actions: { label: string; run: () => void }[] = [
    ...(hasSave
      ? [
          { label: 'Continue', run: () => onStart() },
          { label: 'New game', run: () => setConfirmNewGame(true) },
        ]
      : [{ label: 'Start', run: () => onStart() }]),
    { label: 'Import save', run: () => fileRef.current?.click() },
  ];
  const [sel, setSel] = useState(0);
  const covered = confirmNewGame || !!confirmImport || !!problem;
  const keysRef = useRef({ actions, sel, covered });
  keysRef.current = { actions, sel, covered };
  useEffect(() => {
    if (uiOnly) return; // the editor's frame: the keys are the editor's
    const onKey = (ev: KeyboardEvent) => {
      const k = keysRef.current;
      if (k.covered) return;
      const step = ev.key === 'ArrowDown' ? 1 : ev.key === 'ArrowUp' ? -1 : 0;
      if (step) {
        ev.preventDefault();
        setSel((k.sel + step + k.actions.length) % k.actions.length);
      } else if (ev.key === 'Enter' || ev.key === ' ') {
        if (document.activeElement instanceof HTMLButtonElement) return; // its own click
        ev.preventDefault();
        k.actions[k.sel]?.run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [uiOnly]);

  // Ctrl + S: a backup of the save (of the one about to be replaced, while that is asked)
  function handleBackup() {
    const s = confirmImport ?? loadSave();
    if (!s) return;
    downloadSaveFile(s);
    backupNote();
  }
  const backupRef = useRef(handleBackup);
  backupRef.current = handleBackup;
  useEffect(() => {
    if (uiOnly) return;
    const onKey = (ev: KeyboardEvent) => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.shiftKey || ev.key.toLowerCase() !== 's') return;
      ev.preventDefault();
      if (!ev.repeat) backupRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [uiOnly]);
  // what a new game or an import would replace
  const from = (s: SaveState | null) => {
    const t = saveTime(s?.savedAt);
    return t ? ` from ${t}.` : `. ${UNTIMED}`;
  };
  const backupFirst = {
    note: 'To keep your current progress, back it up first.',
    backup: <BackupLink of="stored" onBackup={handleBackup} />,
  };

  // Takes ONLY the gameplay save away (see save.ts's replaceSave: the old game
  // stays as a copy of its own, and every piece of developer/editor persistence
  // survives untouched), then starts a genuinely fresh runtime game. Nothing writes a new save
  // to localStorage here — the new game stays unsaved until the player
  // explicitly uses Settings -> Save Game, so Intro Part B (gated on
  // SaveState.introDone) correctly runs again.
  function handleStartNewGame() {
    setConfirmNewGame(false);
    onStart(() => {
      replaceSave(null);
    });
  }

  return (
    // behind it a live view of the island's east coast (LandingWorld); the
    // title image and the buttons where the editor's Start screen tab put
    // them (phones: one column, the title on top)
    <div
      className={'landing' + (uiOnly ? ' landing-in-frame' : NEW_DESIGN ? ' landing-enter' : '')}
      // the new design's title and buttons as the start editor set them; the
      // menu fades in after the title starts emerging (PixelTitle.tsx)
      style={NEW_DESIGN ? ({ ...startDesign2Vars(START_SCREEN.design2), ...MENU_ENTER } as React.CSSProperties) : undefined}
    >
      {!uiOnly && <LandingWorld portrait={portrait} map={map} live={preview} />}
      {/* the page opens from black: a short fade once the start screen is
          there (design-v2.css .landing-fadein) */}
      {NEW_DESIGN && !uiOnly && <div className="landing-fadein" aria-hidden="true" />}
      {/* the new design: the title in 16x8 Pxl Sans, one line, no subtitle
          (UMSETZUNGSPLAN 1b); /alt keeps the title image and the subtitle */}
      {NEW_DESIGN && !portrait && <PixelTitle animate={!uiOnly} />}
      {!NEW_DESIGN && !portrait && (
        <img
          className="landing-logo"
          src={titleSrc}
          alt="ASCII Bay"
          draggable={false}
          style={{
            left: `${title.x * 100}%`,
            top: `${title.y * 100}%`,
            width: `${title.width * 100}%`,
            transform: `translate(-50%, -50%) rotate(${title.rotation}deg)`,
          }}
        />
      )}
      {!NEW_DESIGN && !portrait && (
        // the subtitle, placed and sized on its own (the editor's Start screen tab)
        <div
          className="landing-subtitle"
          style={{
            left: `${sub.x * 100}%`,
            top: `${sub.y * 100}%`,
            fontSize: `${startSubtitleBox(START_SCREEN, screenW).px}px`,
          }}
        >
          {sub.text}
        </div>
      )}
      <div
        className="landing-col"
        // laid out for a 1920-wide screen, scaled with the window like the
        // title, so it keeps the proportions the editor shows
        style={
          portrait || NEW_DESIGN
            ? undefined
            : // anchored by its top: where a 3-button column's top is
              // (START_UI_PX), so an extra button (New Game) goes below and
              // the first one never moves
              {
                left: `${ui.x * 100}%`,
                top: `${ui.y * 100}%`,
                transformOrigin: 'left top',
                transform: `translateY(${-(START_UI_PX.h / 2) * startUiScale(START_SCREEN, screenW)}px) scale(${startUiScale(START_SCREEN, screenW)})`,
              }
        }
      >
        {portrait && NEW_DESIGN && <PixelTitle portrait animate={!uiOnly} />}
        {portrait && !NEW_DESIGN && <img className="landing-logo portrait" src={titleSrc} alt="ASCII Bay" draggable={false} />}
        {portrait && !NEW_DESIGN && <div className="subtitle">{sub.text}</div>}
        {/* the in-game dialogue choices' look (src/ui .ds-option): one
            highlighted (the ▸), moved by hovering or ↑/↓, Enter picks it */}
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="landing-file-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = ''; // (the same file can be picked again)
            if (f) handleImportFile(f);
          }}
        />
        <div className="ds-options landing-actions" role="listbox">
          {actions.map((a, i) => (
            <button
              key={a.label}
              role="option"
              aria-selected={i === sel}
              className={'ds-option landing-option' + (i === 0 ? ' start' : '') + (i === sel ? ' sel' : '')}
              onMouseEnter={() => setSel(i)}
              onClick={a.run}
            >
              {/* ◆ name ◆ on the highlighted one (hover / ↑↓); always laid
                  out, so the words never shift */}
              <span className="landing-mark" aria-hidden>
                ◆
              </span>
              <span className="ds-option-text">{a.label}</span>
              <span className="landing-mark" aria-hidden>
                ◆
              </span>
            </button>
          ))}
        </div>
        {/* the review build: the developer's own AI key (review.ts) */}
        {REVIEW && <ReviewAi compact />}
      </div>

      {problem && (
        <LandingChoice
          title={IMPORT_PROBLEM[problem].title}
          text={IMPORT_PROBLEM[problem].text}
          options={problem === 'unwritten' ? (picked ? ['Retry', 'Back'] : ['Back']) : ['Choose another file', 'Back']}
          onPick={(i) => {
            const again = i === 0;
            if (problem === 'unwritten' && again && picked) return importSave(picked);
            setProblem(null);
            if (problem !== 'unwritten' && again) fileRef.current?.click();
          }}
        />
      )}
      {confirmImport && (
        <LandingChoice
          title="Replace the current save?"
          text={`Importing this file will replace the save${from(confirmImport)}`}
          {...backupFirst}
          options={['Import save', 'Cancel']}
          onPick={(i) => (i === 0 && picked ? importSave(picked) : setConfirmImport(null))}
        />
      )}
      {confirmNewGame && (
        <LandingChoice
          title="Start a new game?"
          text={`Starting over will replace the save${from(loadSave())}`}
          {...backupFirst}
          options={['Start new game', 'Cancel']}
          onPick={(i) => (i === 0 ? handleStartNewGame() : setConfirmNewGame(false))}
        />
      )}
      {!uiOnly && !preview && <Notes ready onBackup={handleBackup} />}
    </div>
  );
}

// Synchronous marker lookup for Intro Part B — sceneMarkers.json is a static
// import, so all three positions (or the fact that one's missing) are known
// before the very first render, letting Game()'s initial state (player
// position, `cinematic`, `blackout`) start correct immediately instead of
// flashing one frame of normal gameplay before a mount effect catches up.
function readIntroBMarkers(): {
  playerStart: { x: number; y: number };
  mitchyStart: { x: number; y: number };
  mitchyExit: { x: number; y: number };
} | null {
  const ps = getMarkerPosition(MARKER_PLAYER_START);
  const ms = getMarkerPosition(MARKER_MITCHY_START);
  const me = getMarkerPosition(MARKER_MITCHY_EXIT);
  if (!ps.found || !ms.found || !me.found) return null;
  return {
    playerStart: { x: ps.x!, y: ps.y! },
    mitchyStart: { x: ms.x!, y: ms.y! },
    mitchyExit: { x: me.x!, y: me.y! },
  };
}

// Which link opened the game (each test link also has an /intro/… version
// that always plays the intro; the plain one skips it):
//   /          the save decides whether the intro plays
//   /0         the standard workshop            /intro, /intro/0
//   /1         crafting panel 1, pre-clarification: Mitchy asks 1-2 short
//              questions before crafting, then each result is rated (see
//              CraftModal's `clarify`, CraftClarify.tsx)     /intro/1
//   /2         crafting panel 2, post-reflection: rate each result, tune
//              future crafts (see CraftFeedback.tsx)          /intro/2
//   /3         crafting panel 3, alternatives: preflight + concepts (see
//              CraftModal's `choices`)                       /intro/3
//   /2/feedback  the feedback dashboard instead of the game (see main.tsx)
// Each link keeps its own save and craft history (link.ts).
const PATH = window.location.pathname;
const CRAFT_CLARIFY = IS_LINK1;
const CRAFT_FEEDBACK = LINK === '2';
const CRAFT_CHOICES = LINK === '3';
// /test, the testing link: the /1 quests (order AB, no intro), plus free
// tokens of both crafting variants that open their own design and never
// count for a quest (variantToken); nothing goes to the study's data
const TEST_LINK = LINK === 'test';
const TEST_START_TOKENS = 3; // per variant, in a new /test save
const TEST_START_MONEY = 999;
// Intro part 1 is the intro cinematic (src/cinematic/: the laptop, the
// rejections, the falling letters, the door), then the wake-up scene.
// /cinematic always plays it, for testing; ?shot=<id> (or ?t=<ms>) starts it
// at a shot, see SHOT_LIST. The previous part 1 (the laptop/MYLL prologue,
// IntroA.tsx) is kept: /intro-old always plays the intro with it.
const INTRO_CINEMATIC = /^\/cinematic\/?$/.test(PATH);
const INTRO_OLD = /^\/intro-old\/?$/.test(PATH);
const CINEMATIC_START = (() => {
  if (!INTRO_CINEMATIC) return 0;
  const q = new URLSearchParams(window.location.search);
  const t = Number(q.get('t'));
  if (Number.isFinite(t) && t > 0) return t;
  return SHOT_LIST.find((x) => x.id === q.get('shot'))?.at ?? 0;
})();
// The test links /1 and /2 (not the players' /intro/1, /intro/2) can skip
// the intro, in the live game too
const SKIP_INTRO_LINK = /^\/([12]|1[bc])\/?$/.test(PATH) || /^\/intro\/1[bc]\/?$/.test(PATH) || REVIEW; // (the review build too)
// the review build's last words instead of the survey (review.ts)
const REVIEW_END = ['Thank you for playing!', 'Finishing will clear this playthrough and return to the title screen.'];
// /1 and /2 (the study orders) play it like / does: once for a new save,
// never again once it's done (quest steps autosave)
const INTRO_LINK: 'skip' | 'force' | 'default' = /^\/([034]|test|start-editor)\/?$/.test(PATH)
  ? 'skip'
  : /^\/intro(\/([0-4]|1[bc]))?\/?$/.test(PATH) || INTRO_CINEMATIC || INTRO_OLD
    ? 'force'
    : 'default';

function Game() {
  // load once; all initial state comes from the save blob when present
  const [loaded] = useState(loadSaveFrom);
  const saved: SaveState | null = loaded?.save ?? null;
  // The unified intro (18 stages: laptop/MYLL prologue -> wake up on the
  // island -> meet Mitchy) auto-triggers for a brand-new save, per spec: no
  // reload, no separate start button, no manual action anywhere in the
  // middle of it — it's ONE continuous sequence from stage 1 to stage 18.
  // "Part A"/"Part B" were only ever names used during development for two
  // sections that got built separately before being unified here; there is
  // only one trigger decision point now. (During earlier debugging this was
  // temporarily forced off — an unrelated ?introB=1 URL-param experiment and
  // a stray second dev server process were both making it hard to tell real
  // bugs from environment noise. Both are resolved now; this is back to the
  // spec'd always-on behavior.)
  const INTRO_AUTO_TRIGGER = true;
  // Whether the intro should run THIS mount: only when auto-trigger is on
  // (see above), and only for either a brand-new save (no save at all yet)
  // or an EXISTING save that was interrupted mid-intro (introDone explicitly
  // false — a reload landed between the intro starting and finishing). An
  // already-completed save (introDone undefined/true) never re-runs it.
  // Getting the saved-vs-pending check wrong previously meant: any save at
  // all forced `introBMarkersAtMount` to null regardless of introDone, so a
  // reload mid-cinematic rendered one frame of full normal gameplay
  // (Mitchy at his static STRUCT_ENTS spot near the house, no blackout)
  // before the mount effect below caught up and restarted the cinematic —
  // exactly the "flash of the wrong scene, then black again" glitch. This
  // logic is kept intact (just gated off) so re-enabling later is a
  // one-line change, not a rewrite.
  // The link that was opened can override that (the Worker serves the game
  // for any path, see not_found_handling in wrangler.jsonc):
  //   /0      never plays the intro, straight onto the island
  //   /intro  plays it for a new save or one interrupted mid-intro, but
  //           never again once it was watched to the end
  //   /       the default above
  const introPending =
    INTRO_AUTO_TRIGGER &&
    INTRO_LINK !== 'skip' &&
    (INTRO_LINK === 'force'
      ? !saved || saved.introDone === false
      : saved
        ? saved.introDone === false && !isPartC(saved.introStage)
        : true);
  // Computed once, synchronously, at mount — every marker present, given
  // the above. Read again (fresh) inside the mount effect below, since a
  // DEV replay re-triggers it later in the session when this initial value
  // is long stale.
  const [introBMarkersAtMount] = useState(() => (introPending ? readIntroBMarkers() : null));
  // Stage 1-14 (the old HTML-prototype "laptop/MYLL prologue" stages) run
  // BEFORE stage 15's wake-up cinematic — see the <IntroA/> render below and
  // the runIntro-triggering effect further down, which is gated on this
  // being false so the wake-up cinematic never starts underneath the early
  // stages. Starts true exactly when the whole intro is pending; flips to
  // false once IntroA calls its onComplete.
  const [introAActive, setIntroAActive] = useState(introPending);
  const introARef = useRef<IntroAHandle>(null);
  // the intro cinematic (/cinematic) just ended with the island in view
  const portalHandoffRef = useRef(false);
  const timeCfgRef = useRef<TimeConfig>(
    saved
      ? { anchor: saved.anchor, anchorReal: saved.anchorReal, timeScale: saved.timeScale }
      : defaultTimeConfig(),
  );

  const [player, setPlayer] = useState(() => {
    // The intro is about to run (fresh save OR resuming mid-intro after an
    // interrupted reload, see introPending above) — start at PLAYER START,
    // not wherever the save/spawn would otherwise put them, so the player
    // never visibly "jumps" there once stage 15's cinematic begins.
    if (introBMarkersAtMount) return introBMarkersAtMount.playerStart;
    if (saved) {
      return {
        x: Math.min(Math.max(0, saved.player.x), MAP_W - PLAYER_T.wT),
        y: Math.min(Math.max(0, saved.player.y), MAP_H - PLAYER_T.hT),
      };
    }
    // No save, and a marker's missing: the cinematic is skipped entirely,
    // fall back to the ordinary spawn.
    return PLAYER_SPAWN;
  });
  const playerRef = useRef(player);
  playerRef.current = player;
  // The CURRENT in-flight step's visual interpolation window — updated by
  // tryMove on every successful step (see below), read every rAF tick by
  // applyWalkTransform to compute a continuously-interpolated position
  // instead of relying on a CSS transition to smooth the discrete jump.
  // Zero-duration at start: with fromX===toX===spawn, progress is 1
  // immediately, so the very first render is just the settled spawn point.
  // `path` (on foot): the corners of the way the feet take, in world ch /
  // lines, instead of the straight line from tile to tile.
  const stepAnimRef = useRef<{ fromX: number; fromY: number; toX: number; toY: number; t0: number; durMs: number; path?: Pos[] }>({
    fromX: player.x,
    fromY: player.y,
    toX: player.x,
    toY: player.y,
    t0: 0,
    durMs: 0,
  });
  // true while gliding ALONG a collider (a sideways slide, not a free move) —
  // slows the step cadence + the glide transition so wall-hugging feels gentler
  const [sliding, setSliding] = useState(false);
  const slidingRef = useRef(sliding);
  slidingRef.current = sliding;
  // The ACTUAL last step's displacement (not the raw key input — resolveMove
  // can turn a diagonal press into a single-axis slide), so glideDur below can
  // scale to the true distance this specific step covers. See CELL_ASPECT.
  const [lastDelta, setLastDelta] = useState<[number, number]>([1, 0]);
  const [money, setMoney] = useState(() => saved?.money ?? (TEST_LINK ? TEST_START_MONEY : 0));
  const [inv, setInv] = useState<Record<ItemType, number>>(() => ({
    ...emptyInv(),
    ...(saved?.inv ?? {}),
  }));
  const invRef = useRef(inv); // read by async flows (Intro Part C's trade)
  invRef.current = inv;
  const [storages, setStorages] = useState<Record<ItemType, number>[]>(() =>
    Array.from({ length: STORAGE_SLOTS }, (_, i) => ({
      ...emptyInv(),
      ...(saved?.storages?.[i] ?? {}),
    })),
  );
  const [bag, setBag] = useState<OwnedItem[]>(
    () =>
      saved?.bag ??
      (TEST_LINK
        ? (['pre', 'post'] as const).flatMap((v) =>
            Array.from({ length: TEST_START_TOKENS }, (_, i): OwnedItem => ({ ...variantToken(v, 0), ownedId: `own-test-${v}-${i}` })),
          )
        : // /1b (the image crafting): a new save starts with one blank token to craft with
          IMAGE_CRAFT
          ? [{ ...universalToken(0), ownedId: 'own-1b-start' }]
          : []),
  );
  const [equipped, setEquipped] = useState<OwnedItem | null>(() =>
    saved?.equippedId ? (saved.bag.find((o) => o.ownedId === saved.equippedId) ?? null) : null,
  );
  const [removed, setRemoved] = useState<Set<string>>(() => new Set(saved?.removedIds ?? []));
  const [shaken, setShaken] = useState<Set<string>>(() => new Set(saved?.shaken ?? []));
  // fallen fruit, still there while its growth window lasts
  const [dynamicEnts, setDynamicEnts] = useState<Ent[]>(() =>
    saved?.ground && saved.ground.window === growthWindowOf(worldTime(timeCfgRef.current)) ? saved.ground.ents : [],
  );
  const [crops, setCrops] = useState<PlantedCrop[]>(() => saved?.plantedCrops ?? []);
  // Pre-gate saves carried {top, bottom}; save.ts's migrate() folds those into
  // the single {gate} this expects, so nothing legacy-shaped reaches here.
  const [doors, setDoors] = useState<Doors>(() => saved?.doors ?? { gate: false });
  // the fence gates standing open (src/fence.ts): F opens and closes one
  const [openGates, setOpenGates] = useState<ReadonlySet<string>>(() => new Set(saved?.openGates ?? []));
  // the bench the player sits on (src/seats.ts; sitDown below) and the spot
  // in front of it they get up to. Not saved: a reload starts standing.
  const [sitting, setSitting] = useState<{ id: string; front: { x: number; y: number } } | null>(null);
  const sittingRef = useRef(sitting);
  sittingRef.current = sitting;
  const sitBusyRef = useRef(false); // walking onto the seat
  const [sitFrame, setSitFrame] = useState(0);
  const toggleGate = (id: string) =>
    setOpenGates((g) => {
      const n = new Set(g);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  // The player's outfit colours: the sprite's own (the clothesline swap is
  // gone, so an older save's swapped colours aren't carried over)
  const [outfit] = useState<Outfit>({});
  // First discoveries (quests.ts's DISCOVERIES): the ones already shown, and
  // the toasts waiting to show (one at a time, top centre)
  const [discoveries, setDiscoveries] = useState<string[]>(() => saved?.discoveries ?? []);
  const discoveriesRef = useRef(discoveries);
  const [discoveryQueue, setDiscoveryQueue] = useState<DiscoveryId[]>([]);
  // a crafting "error" the player found (an object the game doesn't know
  // yet, reported for a next patch): the same toast, as a bug report
  // ---- daily allowances (see time.ts daySeedOf) ----
  // Stored with the day they belong to; a stale day just reads as zero, so
  // nothing has to actively reset them — same idiom as removedIds/shaken.
  const [tokenBuys, setTokenBuys] = useState<{ day: number; n: number }>(
    () => saved?.tokenBuys ?? { day: 0, n: 0 },
  );
  const [coinGrants, setCoinGrants] = useState<{ day: number; total: number }>(
    () => saved?.coinGrants ?? { day: 0, total: 0 },
  );
  // ---- free-form world placement (see placement.ts) ----
  const [placedItems, setPlacedItems] = useState<PlacedItem[]>(() => saved?.placed ?? []);
  const placedItemsRef = useRef(placedItems);
  placedItemsRef.current = placedItems;
  const [placing, setPlacing] = useState<{
    owned: OwnedItem;
    x: number;
    y: number;
    rotation: 0 | 1 | 2 | 3;
  } | null>(null);
  const placingRef = useRef(placing);
  placingRef.current = placing;
  // ---- manual save (Ctrl+S): top-center indicator + brief input lock ----
  const [saving, setSaving] = useState<string | false>(false); // (/alt's HUD line)
  const savingRef = useRef(saving);
  savingRef.current = saving;
  const savingTimeoutRef = useRef<number | null>(null);
  const [pushCharge, setPushCharge] = useState<{ id: string; frac: number } | null>(null);
  const pushRef = useRef<{ id: string; dx: number; dy: number; startedAt: number } | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [bubble, setBubble] = useState<Bubble>(null);
  const [shaking, setShaking] = useState<string | null>(null);
  const [nothingId, setNothingId] = useState<string | null>(null);
  const [nothingText, setNothingText] = useState('oh nothing...');
  const [zoom, setZoom] = useState(MAX_ZOOM);
  // camera offset from the player-centred position, set by zoom-to-cursor.
  // Deliberately NOT limited to keeping the player on screen — you can zoom
  // off to look anywhere on the map; Space (or double-tap) brings it back.
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [camTween, setCamTween] = useState<'zoom' | 'recentre' | 'hint' | null>(null);
  const camTweenRef = useRef(camTween);
  camTweenRef.current = camTween;
  // planetary menu around the player avatar (bottom-left HUD)
  const [orbitOpen, setOrbitOpen] = useState(false);
  const [handMenu, setHandMenu] = useState(false); // equip/unequip popup
  // a press anywhere but the avatar, an orbit button or the hand popup
  // folds the orbit back in (the press still does its own thing)
  useEffect(() => {
    if (!orbitOpen) return;
    const onDown = (ev: PointerEvent) => {
      if ((ev.target as Element | null)?.closest?.('.hud-avatar, .hud-orbit-btn, .hud-hand-menu, .hud-hand-btn')) return;
      setOrbitOpen(false);
      setHandMenu(false);
    };
    window.addEventListener('pointerdown', onDown, true);
    return () => window.removeEventListener('pointerdown', onDown, true);
  }, [orbitOpen]);

  // ---- stages 15-18: the "wake up, meet Mitchy" in-world cinematic ----
  // See src/introPartB.ts for every tunable and src/DialogueBox.tsx/
  // NameEntryPanel.tsx/Letterbox.tsx/GameMap.tsx for the pieces it drives.
  // `introDone` mirrors SaveState.introDone: undefined on a PRE-EXISTING
  // save reads as already-done (never retroactively forced); a brand-new
  // save, or one resuming mid-intro (introBMarkersAtMount truthy either
  // way — see introPending above), starts false until the FULL intro
  // (stages 1-18) completes. This is the ONLY place other than
  // finishIntro()'s natural completion / Skip Intro's late-stage path that
  // ever flips it — see the runIntro() function below.
  const [introDone, setIntroDone] = useState<boolean>(() => {
    if (introBMarkersAtMount) return false;
    // /0: a save interrupted mid-intro must not restart the cinematic either
    if (INTRO_LINK === 'skip') return true;
    if (saved) return saved.introDone ?? true;
    return true; // no save, and a marker's missing: skip, never soft-lock
  });
  // Where in the unified intro we are once past Part B (introPartC.ts).
  // State for rendering, plus a ref the async Part C controller reads so a
  // long-running conversation never acts on a stale value.
  const [introStage, setIntroStageState] = useState<IntroStage>(() =>
    introBMarkersAtMount ? 'partB' : (saved?.introStage ?? 'partB'),
  );
  const introStageRef = useRef(introStage);
  function setIntroStage(s: IntroStage) {
    introStageRef.current = s;
    setIntroStageState(s);
  }
  // Non-null while the cinematic owns the world — gates held-key movement
  // (holdStart), the walk rAF loop, world click/hover interaction
  // (canInteract) and the map (M can't open early just because Mitchy's
  // dialogue mentions it). Starts already 'introB' (not null-then-flipped-
  // by-an-effect) when Part B is about to run, so there's no frame of
  // normal, ungated gameplay before the mount effect below catches up.
  const [cinematic, setCinematic] = useState<'introB' | 'introC' | 'quest' | null>(() =>
    introBMarkersAtMount ? 'introB' : null,
  );
  const cinematicRef = useRef(cinematic);
  cinematicRef.current = cinematic;
  // full-screen black cover
  const [blackout, setBlackout] = useState(() => !!introBMarkersAtMount);
  const [letterboxVisible, setLetterboxVisible] = useState(false);
  const [letterboxOpen, setLetterboxOpen] = useState(false); // bars sliding away (the very end only)
  const [dialogue, setDialogue] = useState<DialogueLine | null>(null);
  // Test-mode only. Read once, synchronously, at mount from a plain window
  // global. Historically set by intro-shots-1-2-3.html's now-retired iframe
  // harness before that file's iframe embedded and auto-started the real
  // game (see that file's own superseded-notice comment) — the unified
  // intro controller has no iframe boundary any more, so nothing sets this
  // for a normal player/browser visit; it stays false there and every
  // dialogue/name panel stays normally clickable. Still settable manually
  // (e.g. from an automated test) right before calling the DEV-only
  // `__replayIntro()` console function.
  const [autoAdvanceMode, setAutoAdvanceMode] = useState(
    () => !!(window as unknown as { __introBAuto?: boolean }).__introBAuto,
  );
  const dialogueAdvanceRef = useRef<(() => void) | null>(null);
  const dialogueChoiceRef = useRef<((i: number) => void) | null>(null);
  const [nameEntryOpen, setNameEntryOpen] = useState(false);
  const nameEntryResolveRef = useRef<((name: string) => void) | null>(null);
  const [playerName, setPlayerName] = useState<string>(() => saved?.playerName ?? (TEST_LINK ? 'Tester' : DEFAULT_PLAYER_NAME));
  // Mitchy's live world position (tile units, same grid as player.x/y and
  // every scene marker). null = render him at his STRUCT_ENTS static spot
  // (x:35,y:33) — the ordinary, pre-Part-B-and-unaffected-by-it case for
  // every returning player. Set once Part B computes his off-camera
  // entrance start, and kept up to date by tweenMitchyTo() through the rest
  // of the cinematic and (via SaveState.mitchyPos) forever after.
  const [mitchyPos, setMitchyPos] = useState<{ x: number; y: number } | null>(() =>
    // Resuming Part B mid-cinematic (introBMarkersAtMount truthy): ignore
    // any stale saved.mitchyPos from the interrupted run (a half-finished
    // tween position, meaningless to resume from) — null renders him at
    // his ordinary STRUCT_ENTS spot for the one frame before the mount
    // effect below (hidden behind the synchronous `blackout` cover either
    // way) computes a fresh off-camera entrance start.
    introBMarkersAtMount ? null : (saved?.mitchyPos ?? null),
  );
  const mitchyPosRef = useRef(mitchyPos);
  mitchyPosRef.current = mitchyPos;
  const [mitchyHopEm, setMitchyHopEm] = useState(0); // live jump/hop translateY offset
  // Intro Part C: the crafting token flying from Mitchy to the player
  const [tokenFx, setTokenFx] = useState<{
    sprite: string[];
    from: { x: number; y: number };
    to: { x: number; y: number };
    go: boolean;
  } | null>(null);
  // ---- the guided quests and user test (quest/), on the links that run them ----
  // `quest` is saved; the rest is transient presentation state.
  const [quest, setQuestState] = useState<QuestState | null>(() => (QUEST_ENABLED ? (saved?.quest ?? null) : null));
  // the user test's participant id + design order for this run (quest/session.ts)
  const [testSession, setTestSession] = useState<TestSession | null>(() =>
    QUEST_ENABLED ? (saved?.testSession ?? null) : null,
  );
  const questRef = useRef(quest);
  function setQuest(q: QuestState | null) {
    questRef.current = q;
    setQuestState(q);
  }
  // the black "saving your progress" screen between the two parts
  const [saveScreen, setSaveScreen] = useState<'saving' | 'saved' | null>(null);
  const [questHidden, setQuestHidden] = useState(false); // the panel waits out cinematics and popups
  const [questComplete, setQuestComplete] = useState<{ title: string; text: string } | null>(null);
  const questBusyRef = useRef(false); // a quest cinematic is running
  const [mapOpen, setMapOpen] = useState(false);
  const mapOpenRef = useRef(mapOpen);
  mapOpenRef.current = mapOpen;

  // snap the camera back to the player (Space / double-tap)
  const recentre = useCallback(() => {
    setPan((p) => (p.x === 0 && p.y === 0 ? p : { x: 0, y: 0 }));
    setCamTween('recentre');
    window.setTimeout(() => setCamTween(null), RECENTRE_MS + 40);
  }, []);
  const [charIdx] = useState(0); // future: character select screen
  const [petPos, setPetPos] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [wt, setWt] = useState(() => worldTime(timeCfgRef.current));
  const nothingTimer = useRef<number | undefined>(undefined);
  const toastTimer = useRef<number | undefined>(undefined);
  const talkedRef = useRef(false); // the first talk with Mitchy plugs the crafting tokens (MitchyTalk)
  const craftBusyRef = useRef(false); // true while a craft generation is in flight
  const craftDoneRef = useRef(false); // true once the craft is finished (token spent) → exit is free
  const recraftDoneRef = useRef(false); // a paid recraft produced its item (else leaving refunds it)

  const character = CHARACTERS[charIdx];
  const equippedRef = useRef(equipped);
  equippedRef.current = equipped;

  // Today's remaining allowances. Reading through daySeedOf is what makes a
  // stored counter from a previous day self-invalidate.
  const today = daySeedOf(wt);
  // the quest links: 2 tokens from the shop per crafting design (Mitchy gives
  // the first one; the three crafts each design needs); otherwise 3 a day
  // (/test: no limit)
  const tokensLeftToday = TEST_LINK ? Infinity : SHOP_TOKENS - (QUEST_ENABLED || tokenBuys.day === today ? tokenBuys.n : 0);
  const coinsGrantedToday = coinGrants.day === today ? coinGrants.total : 0;

  // ---- the world clock (worldTime) ticks once per second ----
  useEffect(() => {
    const iv = window.setInterval(() => setWt(worldTime(timeCfgRef.current)), 1000);
    return () => window.clearInterval(iv);
  }, []);

  // ---- palm shake animation --------------------------------------------------
  // null = static (the baked sprite). Otherwise the frame index being drawn;
  // palmFrame() is pure in that number, so this one integer IS the whole
  // animation state — no physics to keep in sync.
  const [shakeFrame, setShakeFrame] = useState<number | null>(null);
  useEffect(() => {
    if (shakeFrame === null || shakeFrame >= SHAKE_FRAMES) return;
    const t = window.setTimeout(() => setShakeFrame((f) => (f === null ? null : f + 1)), SHAKE_FRAME_MS);
    return () => window.clearTimeout(t);
  }, [shakeFrame]);

  // ---- dev-only clock scrubber (open the browser console) --------------------
  //   time.hour(19)  → freeze the clock at 19:00 to preview that tint
  //   time.speed(1440) → run a fast cycle (24h in ~1 min); pass a big number
  //   time.real()    → back to real local time
  // Stripped from production builds.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const setCfg = (cfg: TimeConfig) => {
      timeCfgRef.current = cfg;
      setWt(worldTime(cfg));
    };
    (window as unknown as { time: unknown }).time = {
      hour(h: number, m = 0) {
        const d = new Date();
        d.setHours(h, m, 0, 0);
        setCfg({ anchor: d.getTime(), anchorReal: Date.now(), timeScale: 0 }); // frozen
        console.info(`[time] frozen at ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      },
      speed(scale = 720) {
        setCfg({ anchor: worldTime(timeCfgRef.current), anchorReal: Date.now(), timeScale: scale });
        console.info(`[time] running ${scale}x (a full day every ${(1440 / scale).toFixed(1)} min)`);
      },
      real() {
        setCfg(defaultTimeConfig());
        console.info('[time] back to real local time');
      },
    };
    return () => {
      delete (window as unknown as { time?: unknown }).time;
    };
  }, []);

  // These are all read by listeners AT EVENT TIME rather than at render, so
  // they're declared up here — ahead of the layout tool and the world below,
  // both of which need them — and refreshed further down each render.
  const fieldRef = useRef<HTMLDivElement>(null);
  // Imperative escape hatch for the two elements that need to move EVERY
  // rendered frame while walking (see the rAF loop's applyWalkTransform,
  // below player/camTween state) rather than only on React state changes —
  // see that function's own comment for why.
  const worldRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef(modal);
  modalRef.current = modal;
  // Everything the wheel and drag handlers need, so they can bind once without
  // ever capturing stale values. camX/camY are the CLAMPED view origin: the
  // wheel handler derives its own pre-zoom copy, but the layout tool needs the
  // current one to turn a screen pixel back into a map tile.
  const camRef = useRef({
    zoom: 1,
    minZoom: 0,
    pcx: 0,
    pcy: 0,
    panX: 0,
    panY: 0,
    camX: 0,
    camY: 0,
    dims: { scale: 1, charW: 14 * CH_EM, lineH: 14, viewW: VIEW_W, viewH: VIEW_H, w: 940, h: 560 },
  });

  // dev-only: the world editor (press E; see src/editor/ and docs/Editor.md).
  // In a production build this is a stub whose structEnts is STRUCT_ENTS.
  // The environment theme (src/theme.ts): bumped live by the editor's Theme
  // tab. Sprites take a fresh copy of their (refilled) palette per revision —
  // ColoredSprite only redraws when the palette object changes — and the
  // terrain repaints.
  const themeRev = useSyncExternalStore(onThemeChange, themeRevision);
  // Mitchy's look (the editor can swap it): his portraits re-render with it
  const mitchyRev = useMitchyLook();
  const themedPalettes = useMemo(() => new WeakMap<Record<string, string>, Record<string, string>>(), [themeRev]); // eslint-disable-line react-hooks/exhaustive-deps
  const themedPalette = (p: Record<string, string> | undefined) => {
    if (!p || themeRev === 0) return p;
    let c = themedPalettes.get(p);
    if (!c) themedPalettes.set(p, (c = { ...p }));
    return c;
  };

  const editor = useWorldEditor({
    fieldRef,
    camRef,
    setPan,
    blocked: () => !!(cinematicRef.current || modalRef.current || mapOpenRef.current),
  });
  const editorRef = useRef(editor);
  editorRef.current = editor;
  // /start-editor: the start screen's real title + buttons in the frame, and
  // its full-window preview (Esc closes it)
  const [startPreview, setStartPreview] = useState(false);
  const focusEditorTargetRef = useRef<((id: string) => void) | null>(null);
  const startEditMap = useMemo<StartMap>(() => ({ doc: editor.doc, ground: null }), [editor.doc]);
  const startUi = START_EDITOR ? <Landing map={startEditMap} uiOnly onStart={() => {}} /> : undefined;
  // /start-editor opens on the start screen's frame
  useEffect(() => {
    if (!START_EDITOR) return;
    const t = window.setTimeout(() => focusEditorTargetRef.current?.('start'), 400);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!startPreview) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setStartPreview(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [startPreview]);
  const editorOpen = editor.open;
  const editorOpenRef = useRef(editorOpen);
  editorOpenRef.current = editorOpen;
  // The structures as they stand: saved (STRUCT_ENTS), or as being edited.
  const structEnts = editor.structEnts;
  // single map tiles painted as walls in the editor's Colliders tab
  const blockedTiles = useMemo(() => new Set(editor.doc.blockedTiles ?? []), [editor.doc.blockedTiles]);
  const blockedTilesRef = useRef(blockedTiles);
  blockedTilesRef.current = blockedTiles;
  // the editor's collider boxes, where they stand now (an owner's live spot)
  const colliderBoxes = useMemo(() => placedBoxes(editor.doc, structEnts), [editor.doc, structEnts]);
  const colliderBoxesRef = useRef(colliderBoxes);
  colliderBoxesRef.current = colliderBoxes;
  // collision on/off per asset type and per object (the editor; src/collision.ts)
  const collisionDocRef = useRef(editor.doc.collision);
  collisionDocRef.current = editor.doc.collision;
  // The garden is what is placed: its fence pieces and its slots (the world
  // editor's live copy in dev), so moving them in the editor moves the plot.
  const livePlaced = useMemo(() => structEnts.filter((e) => !removed.has(e.id)), [structEnts, removed]);
  // the planting spots: the garden slots placed with the world editor
  const slots = useMemo(() => slotsOf(livePlaced), [livePlaced]);
  const plot: GardenPlot = useMemo(() => gardenFromPlaced(livePlaced, slots), [livePlaced, slots]);
  const plotRef = useRef(plot);
  plotRef.current = plot;

  const sailingBoatId = quest?.riding ? quest.boat?.id : undefined;
  // ---- derived world: structures + windowed wild spawns − exceptions ----
  const growthWindow = growthWindowOf(wt);
  const ents = useMemo(
    () => [
      // The structures (the editor's live copy in dev), filtered by `removed`
      // too: STRUCT_ENTS is otherwise permanent (buildings, the palm,
      // decorations), but a collectable placed there (the flowerplus
      // decorations) needs to actually disappear once picked — see collect()
      // below. Nothing else in STRUCT_ENTS is ever collected, so this is a
      // no-op for everything else.
      // 'gardenbed' is skipped: it sits in STRUCT_ENTS so the editor can
      // select and move it, and the garden block further down draws it
      // itself (the picture it shows depends on the gate).
      ...structEnts.filter((e) => !removed.has(e.id) && e.kind !== 'gardenbed').map((e) =>
        // Mitchy's live position (Intro Part B's entrance/exit tweens, then
        // his post-cinematic resting spot) overrides his saved spot — see
        // mitchyPos's own comment above for why null means "leave him where
        // he was". The world editor leaves him there too: it changes the
        // world, never the characters.
        e.id === 'cat' && mitchyPos
          ? { ...e, x: mitchyPos.x, y: mitchyPos.y }
          : // an open gate: its leaves swung in, only its posts block
            e.kind === 'gate' && openGates.has(e.id)
            ? openGateLook(e)
            : e,
      ),
      // wild spawns skip the garden footprint so nothing sprouts inside the
      // fence — measured against where the bed actually is, so a dragged plot
      // doesn't end up with flora growing through it
      ...wildSpawns(growthWindow, plot.rect).filter(
        // nothing grows on painted dirt, stone ground or stepping stones
        (e) => !removed.has(e.id) && !inGarden(e.x, e.y, plot) && !groundBare(e.x, e.y) && !trodden(e.x, e.y),
      ),
      ...dynamicEnts.filter((e) => !removed.has(e.id)),
      // player-placed decorations — permanent, NOT subject to the growth-window
      // reset dynamicEnts gets (see the useEffect below); this is what makes
      // blocked() treat them as solid "for free," with no changes inside it.
      // (the quest's boat travels under the player while it is sailed)
      ...placedItems.filter((p) => p.id !== sailingBoatId).map(placedToEnt),
    ],
    [growthWindow, removed, dynamicEnts, structEnts, placedItems, plot, mitchyPos, sailingBoatId, openGates],
  );


  // dev-only: INTRO narration/timing editor ("E" panel's third tab) — see
  // src/devIntroNarration.ts/DevIntroTab.tsx. Self-contained (no fieldRef/
  // camRef dependency, unlike the two tools above), since it edits plain
  // data + previews via its own <IntroA/>/<IntroNarration/> instances.
  const introNarrationTool = useIntroNarrationTool();

  // The world editor's "go to": pan the camera so an object (or a
  // `marker:<id>`) sits in the middle of the screen.
  // (for the start editor's first focus, before this is declared)
  focusEditorTargetRef.current = (id: string) => focusEditorTarget(id);
  function focusEditorTarget(id: string) {
    let cx: number;
    let cy: number;
    if (id === 'start') {
      // the Start screen tab's frame, zoomed out until it fits with a margin
      // in the part of the screen the editor panel leaves free (its right)
      const f = startFrame(editor.startScreen);
      const panel = document.querySelector('.wed-panel')?.getBoundingClientRect().width ?? 0;
      const free = Math.max(0.4, 1 - panel / Math.max(1, window.innerWidth));
      const z = Math.min(MAX_ZOOM, Math.max(minZoom, Math.min((dims.viewW * free) / (f.w * 1.15), dims.viewH / (f.h * 1.2))));
      setZoom(z);
      cx = f.x + f.w / 2 + ((1 - free) / 2) * (dims.viewW / z);
      cy = f.y + f.h / 2;
    } else if (id.startsWith('marker:')) {
      const p = editor.markers[id.slice(7)];
      if (!p) return;
      cx = (p.x + 0.5) * TILE_CH;
      cy = (p.y + 0.5) * TILE_LN;
    } else {
      const e = structEnts.find((x) => x.id === id);
      if (!e) return;
      const { wT, hT } = spriteTiles(e.sprite, e.scale, e.rotation);
      cx = (e.x + wT / 2) * TILE_CH;
      cy = (e.y + hT / 2) * TILE_LN;
    }
    const c = camRef.current;
    setPan({ x: cx - c.pcx, y: cy - c.pcy });
  }

  // when the growth window rolls over: loose apples despawn, stale
  // exceptions (from old windows) are pruned so the save doesn't grow forever
  const windowSeen = useRef(growthWindow);
  useEffect(() => {
    if (windowSeen.current !== growthWindow) setDynamicEnts([]);
    windowSeen.current = growthWindow;
    setRemoved((s) => new Set([...s].filter((id) => id.includes(`-${growthWindow}-`))));
    setShaken((s) => new Set([...s].filter((k) => k.endsWith(`@${growthWindow}`))));
  }, [growthWindow]);

  // ---- save snapshot builder ----
  // snapRef is the single source of truth for "what does the current runtime
  // state look like as a SaveState", built fresh on every read so it's never
  // stale by the time a save happens (saveNow, the autosave below).
  const snapRef = useRef<() => SaveState>(() => null as never);
  snapRef.current = () => ({
    version: 1,
    ...timeCfgRef.current,
    player: { x: player.x, y: player.y },
    inv,
    // a token or coins are only used up together with their result: what an
    // unfinished craft took in advance is still the player's
    money: money + craftPaid(),
    storages,
    bag,
    equippedId: equipped?.ownedId ?? null,
    removedIds: [...removed],
    shaken: [...shaken],
    plantedCrops: crops,
    doors,
    openGates: [...openGates],
    placed: placedItems,
    tokenBuys,
    coinGrants,
    outfit,
    discoveries,
    playerName,
    introDone,
    introStage,
    mitchyPos: mitchyPos ?? undefined,
    quest: quest ?? undefined,
    testSession: testSession ?? undefined,
    bonusGiven: bonusGiven || undefined,
    runClock: runClockRef.current ?? undefined,
    ground: fallen.length ? { window: growthWindow, ents: fallen } : undefined,
    drafts: draftsRef.current.idea || draftsRef.current.paint ? { ...draftsRef.current } : undefined,
  });
  const fallen = dynamicEnts.filter((e) => !removed.has(e.id)).map(({ fallFrom: _, ...e }) => e);
  // coins paid in the open crafting panel whose result isn't there yet
  const craftSpentRef = useRef(0);
  const craftPaid = () => (modal?.t !== 'craft' ? 0 : (modal.recraft && !recraftDoneRef.current ? RECRAFT_PRICE : 0) + craftSpentRef.current);
  // unfinished work: the typed idea, a painting before Save. They are there
  // again when the workshop opens after a crash
  const draftsRef = useRef<{ idea?: string; paint?: { ownedId: string; look: PaintLook } }>({ ...saved?.drafts });
  function setDraft(d: { idea?: string; paint?: { ownedId: string; look: PaintLook } }) {
    draftsRef.current = { ...draftsRef.current, ...d };
    queueSave();
  }

  // ---- saving ----
  const [lastSaved, setLastSaved] = useState<number | null>(saved?.savedAt ?? null);
  const writtenRef = useRef<string | null>(null); // the state as it was last written
  const saveFailedRef = useRef(false);
  const [saveFailed, setSaveFailed] = useState(false); // the pill next to the clock says so, and shows the note again
  function saveFailedNote() {
    const lost = <b>haven’t been saved</b>;
    const at = lastSavedAt();
    const t = saveTime(at);
    addNote({
      id: 'cannot-save',
      icon: 'disk',
      title: 'Couldn’t save progress',
      lines: [
        t ? (
          <>
            Changes since {t} {lost}. Closing the game may erase them.
          </>
        ) : loadSave() ? (
          <>
            Recent changes {lost}. {UNTIMED_SAVE}
          </>
        ) : (
          <>
            Recent changes {lost}. {NO_SAVE}
          </>
        ),
      ],
      backup: 'live',
    });
  }
  const leftRef = useRef(false); // the game is over for this page: nothing is saved any more
  // Writes the save (checked, save.ts writeSave). `manual`: the player asked,
  // so it also writes when nothing changed, and a failure is said again.
  // 'saved': written now; 'same': nothing had changed; false: it failed
  function saveNow(manual = false): 'saved' | 'same' | false {
    if (leftRef.current) return 'same';
    const s = snapRef.current();
    const state = JSON.stringify(s);
    if (!manual && state === writtenRef.current) return 'same';
    const res = writeSave(s);
    if (res.ok) {
      writtenRef.current = state;
      saveFailedRef.current = false;
      dropNote('cannot-save');
      setSaveFailed(false);
      setLastSaved(res.at);
      return 'saved';
    }
    if (res.why === 'other-tab') {
      lostToOtherTab();
      return false;
    }
    if (NEW_DESIGN && (manual || !saveFailedRef.current)) saveFailedNote();
    setSaveFailed(true);
    saveFailedRef.current = true;
    return false;
  }
  const saveNowRef = useRef(saveNow);
  saveNowRef.current = saveNow;

  // Autosave (the new design): within a second of every lasting action,
  // several in a row together; every minute if anything changed, walking too;
  // and when the tab is hidden or closed. Never in the middle of a scene.
  const saveTimer = useRef(0);
  const inSceneRef = useRef(false);
  const introRunningRef = useRef(introPending); // the intro starts over after a reload: nothing to save in it
  function queueSave() {
    if (!AUTOSAVE || saveTimer.current) return;
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = 0;
      if (inSceneRef.current) queueSave();
      else if (tabRole() === 'play') saveNowRef.current();
    }, AUTOSAVE_WAIT_MS);
  }
  useEffect(() => {
    if (writtenRef.current === null) {
      // the first look: what was loaded, nothing to save yet
      writtenRef.current = JSON.stringify(snapRef.current());
      return;
    }
    queueSave();
  }, [inv, money, storages, bag, equipped, removed, shaken, dynamicEnts, crops, doors, openGates, placedItems, tokenBuys, coinGrants, discoveries, playerName, introDone, introStage, quest, testSession]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!AUTOSAVE) return;
    const save = () => tabRole() === 'play' && saveNowRef.current();
    const hide = () => document.visibilityState === 'hidden' && !introRunningRef.current && save();
    const close = () => {
      if (!introRunningRef.current) save();
      if (tabRole() === 'play') markOpen(false);
    };
    // (back from the browser's page cache)
    const back = (e: PageTransitionEvent) => e.persisted && markOpen(true);
    const iv = window.setInterval(() => !inSceneRef.current && save(), AUTOSAVE_EVERY_MS);
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', close);
    window.addEventListener('pageshow', back);
    setTabSave(() => !introRunningRef.current && saveNowRef.current());
    return () => {
      window.clearInterval(iv);
      window.clearTimeout(saveTimer.current);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', close);
      window.removeEventListener('pageshow', back);
      setTabSave(() => {});
    };
  }, []);
  // for a crash (recovery/CrashGuard.tsx): the last state that was drawn
  const lastGoodRef = useRef(snapRef.current);
  useEffect(() => {
    lastGoodRef.current = snapRef.current;
  });
  useEffect(() => {
    if (!AUTOSAVE) return;
    setLiveSnapshot(() => lastGoodRef.current());
    gameStarted();
    // the first start on this page: how did the last visit end?
    if (firstStart) {
      if (saved && loaded!.from === 'previous') previousNote(saved.savedAt ?? null);
      else if (saved && wasCutOff()) restoredNote(saved.savedAt ?? null);
    }
    firstStart = false;
    markOpen(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- the connection ----
  const offline = useOffline();
  const offlineShown = useRef(false);
  useEffect(() => {
    if (!NEW_DESIGN) return;
    if (offline) {
      // (a short drop says nothing)
      const t = window.setTimeout(() => {
        offlineShown.current = true;
        addNote(OFFLINE_NOTE);
      }, OFFLINE_NOTE_MS);
      return () => window.clearTimeout(t);
    }
    dropNote('offline');
    if (offlineShown.current) addNote({ id: 'online', icon: 'on', title: 'Connection restored' });
    offlineShown.current = false;
  }, [offline]);

  // Settings -> Start screen: the only way back to it while the tab is open
  // (a refresh stays in the game). Saves first, so nothing is lost.
  function backToStartScreen() {
    if (!saveNow(true)) {
      setModal(null); // the note says why
      return;
    }
    setTabInGame(false);
    clearNotes();
    markOpen(false);
    gameLeft();
    window.location.reload();
  }

  // Shared by both explicit save actions below — just the "Saving…" HUD
  // indicator's on/auto-off timing, factored out so neither action
  // duplicates the timeout bookkeeping.
  function flashSavingIndicator(label = 'Saving…') {
    setSaving(label);
    if (savingTimeoutRef.current !== null) window.clearTimeout(savingTimeoutRef.current);
    savingTimeoutRef.current = window.setTimeout(() => {
      setSaving(false);
      savingTimeoutRef.current = null;
    }, SAVE_INDICATOR_MS);
  }
  useEffect(() => {
    return () => {
      if (savingTimeoutRef.current !== null) window.clearTimeout(savingTimeoutRef.current);
    };
  }, []);

  // ---- Settings -> Save Game ----
  // Writes the persistent gameplay SaveState to localStorage (the autosave
  // does so too). Does not touch developer/editor persistence (the
  // world editor's files), which live elsewhere entirely.
  // The new design says it in the button itself: Saving…, then a tick. If it
  // failed, the button goes back and the note says what to do.
  const [saveButton, setSaveButton] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveButtonTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(saveButtonTimer.current), []);
  function saveGameToStorage() {
    if (!NEW_DESIGN) {
      if (savingRef.current) return;
      saveNow(true);
      return flashSavingIndicator();
    }
    if (saveButton === 'saving') return;
    window.clearTimeout(saveButtonTimer.current);
    setSaveButton('saving');
    saveButtonTimer.current = window.setTimeout(() => {
      const ok = saveNowRef.current(true);
      setSaveButton(ok ? 'saved' : 'idle');
      if (!ok) setModal(null);
      else saveButtonTimer.current = window.setTimeout(() => setSaveButton('idle'), SAVED_TICK_MS);
    }, SAVE_INDICATOR_MS);
  }

  // ---- Ctrl+S: download-only backup ----
  // Deliberately does NOT call writeSave — per the save-system spec, this
  // is a local .json download only (Safari's ITP wipes localStorage after
  // 7 days of no interaction on a site; this file is the player's own
  // recovery path, re-imported via the start screen's Import save), never
  // a browser-storage write. !shiftKey in the keydown handler below leaves
  // Ctrl+Shift+S ("Save As") to the browser.
  const backupAtRef = useRef(-1000);
  function downloadBackup() {
    if (savingRef.current || performance.now() - backupAtRef.current < 1000) return; // a double press is one backup
    backupAtRef.current = performance.now();
    downloadSaveFile(snapRef.current());
    if (NEW_DESIGN) backupNote();
    else flashSavingIndicator('Backup download started');
  }

  // a restored pet needs a position to walk from
  useEffect(() => {
    if (equipped?.equip?.mode === 'pet' && !petPos) {
      { resetPetPath(); setPetPos({ x: Math.max(0, player.x - 2), y: player.y }); }
    }
  }, [equipped]); // eslint-disable-line react-hooks/exhaustive-deps

  // the shop's token (its look follows the worldTime hour)
  const hourSeed = hourSeedOf(wt);
  const hourSeedRef = useRef(hourSeed);
  hourSeedRef.current = hourSeed;

  function showToast(text: string, ms = 2200) {
    window.clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }

  // read from `ents`, not STRUCT_ENTS, so Mitchy's talk range and speech bubble
  // follow him when the dev layout tool drags him somewhere new
  const catDef = ents.find((e) => e.id === 'cat')!;

  // Interaction gate on top of the static `interactable` flag on each Ent:
  // - Different island than the player: never interactable. Islands aren't
  //   walkable to today (isWater blocks movement between them — see
  //   world.ts), but nothing stopped a zoomed-out/panned camera from
  //   clicking a distant entity on another island anyway, since the click
  //   handler itself never checked distance or reachability at all.
  // - Mitchy and the buildings (house/shop, plus 'hotspot' — the invisible
  //   hit-boxes for the door/clothesline are literally part of the
  //   house's own picture) go further: CLOSE range only, same distance
  //   Mitchy's own greet-bubble already uses below, so you can't open the
  //   shop or talk to the cat from across the map just because it's on
  //   screen.
  const CLOSE_RANGE_KINDS = new Set<EntityKind>(['cat', 'house', 'shop', 'hotspot']);
  const CLOSE_RANGE_TILES = 4;
  function canInteract(e: Ent): boolean {
    if (cinematic || mapOpen || editorOpen) return false;
    if (!e.interactable || e.fallFrom) return false; // (a fruit still falling)
    if (nearestIsland(player.x, player.y).idx !== nearestIsland(e.x, e.y).idx) return false;
    if (CLOSE_RANGE_KINDS.has(e.kind) && near(e, player) > CLOSE_RANGE_TILES) return false;
    return true;
  }

  // ---- viewport sizing: fill the screen edge-to-edge, on any aspect ----
  // The old version scaled a FIXED 112ch x 40em field with min(availW/w,
  // availH/h) — a "contain" fit, so any screen whose aspect didn't match the
  // field's ~1.68 got black pillar/letterbox bars. Instead we COVER: scale the
  // design view up until it covers the box (max instead of min), then size the
  // field to the FULL available box — the overflow is simply cropped, so the
  // screen is always filled and nobody sees extra world.
  const stageRef = useRef<HTMLDivElement>(null);
  // w/h are the field's UNSCALED px size; viewW/viewH are the same box in
  // world units (ch / em) and drive the camera clamp + zoom-out limit.
  const [dims, setDims] = useState({
    w: 940,
    h: 560,
    scale: 1,
    viewW: VIEW_W,
    viewH: VIEW_H,
    charW: 14 * CH_EM, // measured px size of one character cell — the wheel handler
    lineH: 14, //  needs it to turn a cursor pixel into a world coordinate
  });
  useLayoutEffect(() => {
    const compute = () => {
      const el = fieldRef.current;
      const stage = stageRef.current;
      if (!el || !stage) return;
      // measure one character cell in the field's own font (1ch x 1em)
      const probe = document.createElement('div');
      probe.style.cssText =
        'position:absolute;visibility:hidden;top:0;left:0;width:100ch;height:100em;line-height:1;';
      el.appendChild(probe);
      const charW = probe.offsetWidth / 100;
      const lineH = probe.offsetHeight / 100;
      el.removeChild(probe);
      if (!charW || !lineH) return;

      // the stage is laid out below the fixed header / above the controls, so
      // its own box is the true free space (no window.innerHeight guessing)
      const availW = stage.clientWidth;
      const availH = stage.clientHeight;
      if (!availW || !availH) return;

      // COVER: scale up until the design view covers the box on BOTH axes
      // (max, not min) — the excess on the longer axis gets cropped...
      const scale = Math.max(availW / (VIEW_W * charW), availH / (VIEW_H * lineH));
      // ...then let the field occupy the entire box: after transform: scale()
      // an unscaled w of availW/scale renders exactly availW px wide.
      const w = availW / scale;
      const h = availH / scale;
      setDims({ w, h, scale, viewW: w / charW, viewH: h / lineH, charW, lineH });
    };
    compute();
    window.addEventListener('resize', compute);
    // catches header/control height changes and mobile URL-bar show/hide,
    // which a window 'resize' event alone can miss
    const ro = new ResizeObserver(compute);
    if (stageRef.current) ro.observe(stageRef.current);
    return () => {
      window.removeEventListener('resize', compute);
      ro.disconnect();
    };
  }, []);

  // zoom-out floor: never past the whole map (depends on the measured view)
  const minZoom = Math.min(1, Math.max(dims.viewW / GROUND_W, dims.viewH / GROUND_H));

  // ---- movement & collision ----
  // Would the player's tile box at (nx, ny) collide with anything?
  // excludeId: skip one entity's collision entirely — used by the push-to-move
  // mechanic to ask "is anything ELSE blocking this tile" without the item
  // being pushed counting as its own obstacle.
  // where the move being tested starts (resolveMove, the path search): the
  // terraces allow a step between two levels only over stairs or a slope
  const stepFromRef = useRef<{ x: number; y: number } | null>(null);
  function blocked(nx: number, ny: number, excludeId?: string, landing = false): boolean {
    if (nx < 0 || ny < 0 || nx + PLAYER_T.wT > MAP_W || ny + PLAYER_T.hT > MAP_H) return true;
    // the player's whole tile box (the map edge, water, Mitchy, hand-drawn walls)
    const pbox = { x0: nx, y0: ny, x1: nx + PLAYER_T.wT - 1, y1: ny + PLAYER_T.hT - 1 };
    // the bottom tile row of that box (Mitchy, the painted map tiles and boxes)
    const feetY = ny + PLAYER_T.hT - 1;
    // Pixel-precise (src/collision.ts): the player's small feet box, swept
    // over the step being taken, against every solid pixel of every object
    // whose collision is on, and every rock pixel of the cliffs. The rest of
    // the (taller) body never collides: overlapping art above the feet is
    // depth, drawn in front or behind by the row sort.
    for (const e of entsRef.current) {
      if (e.id === excludeId) continue;
      // 'cat': Mitchy collides like the player does — feet against feet, so
      // you can pass in front of or behind him (depth sorting draws the
      // right one on top) but never stand on the spot where he stands.
      if (e.kind === 'cat') {
        if (!tileBoxesOverlap(pbox, collisionBox(e))) continue;
        const f = footprint(e);
        if (feetY === f.row && pbox.x0 <= f.x1 && pbox.x1 >= f.x0) return true;
        continue;
      }
      // 'blocker': an invisible wall drawn by hand (the house's deck edges),
      // not art — it keeps stopping the whole body, tile by tile, as before.
      if (e.kind === 'blocker') {
        const cbox = collisionBox(e);
        if (!tileBoxesOverlap(pbox, cbox)) continue;
        for (let ty = Math.max(pbox.y0, cbox.y0); ty <= Math.min(pbox.y1, cbox.y1); ty++)
          for (let tx = Math.max(pbox.x0, cbox.x0); tx <= Math.min(pbox.x1, cbox.x1); tx++) if (entityBlocksTile(e, tx, ty)) return true;
      }
    }
    // every other object's solid pixels (where its collision is on) and the
    // cliffs' rock (the terraces' faces, else the baked map's), against the
    // feet swept over this step
    // (on foot: from where the shoes stand to where they come to stand, right
    // beside a solid object if need be, footing.ts footWalk, below)
    const floating = equippedRef.current?.equip?.mode === 'vehicle' && !!equippedRef.current.equip.float;
    const feet = sweptFeet(stepFromRef.current, nx, ny);
    if ((floating || ridingRef.current) && pixelBlocked(entsRef.current, collisionDocRef.current, feet, { excludeId, riding: ridingRef.current })) return true;
    if (elevationOn()) {
      // up or down a level only by stairs or a slope (the step from where the
      // move starts, see stepFrom; at the middle of the feet)
      const from = stepFromRef.current;
      const mid = Math.floor(PLAYER_T.wT / 2);
      if (from && !ridingRef.current && elevStepBlocked(from.x + mid, from.y + PLAYER_T.hT - 1, nx + mid, feetY)) return true;
    }
    // painted map tiles (the editor's Colliders tab): walls for the feet, like
    // the buildings
    // (not for a boat: on the water it only keeps to open water, below)
    if (!ridingRef.current) {
      for (let tx = pbox.x0; tx <= pbox.x1; tx++) {
        if (blockedTilesRef.current.has(`${tx},${feetY}`)) return true;
      }
      // and the collider boxes drawn there: the same, for the feet
      for (const b of colliderBoxesRef.current)
        for (let tx = pbox.x0; tx <= pbox.x1; tx++) if (boxBlocksTile(b, tx, feetY)) return true;
    }
    // sailing the quest's boat: only open water (landing goes through
    // questLand, which tests the shore spot with `landing`)
    if (ridingRef.current && !landing) {
      // the WHOLE boat (centred under the player) stays on open water: its
      // drawn hull, plus a hair of water round it (BOAT_SHORE_GAP), over
      // nothing but water-coloured blocks, so it never touches the sand
      const box = sailingBoatBox(nx, ny);
      if (!box) {
        for (let ty = ny; ty < ny + PLAYER_T.hT; ty++)
          for (let tx = nx; tx < nx + PLAYER_T.wT; tx++) if (!isOpenWater(tx, ty)) return true;
        return false;
      }
      const k = box.b.scale ?? 1;
      const cx0 = box.x0 * TILE_CH;
      const cy0 = box.y0 * TILE_LN;
      const cx1 = cx0 + k * Math.max(...box.b.sprite.map((l) => l.length));
      const cy1 = cy0 + k * box.b.sprite.length;
      // nor through a pier (a boat already lying against one may still sail off)
      const now = sailingBoatBox(playerRef.current.x, playerRef.current.y)!;
      if (
        pierHitsRect(entsRef.current, { x0: cx0, y0: cy0, x1: cx1, y1: cy1 }) &&
        !pierHitsRect(entsRef.current, { x0: now.x0 * TILE_CH, y0: now.y0 * TILE_LN, x1: now.x0 * TILE_CH + cx1 - cx0, y1: now.y0 * TILE_LN + cy1 - cy0 })
      )
        return true;
      return !rectOverWater(cx0 - BOAT_SHORE_GAP.ch, cy0 - BOAT_SHORE_GAP.em, cx1 + BOAT_SHORE_GAP.ch, cy1 + BOAT_SHORE_GAP.em);
    }
    // the sea blocks unless riding something that floats (a boat): the feet
    // stand on any pixel drawn as land or on a pier's boards (footing.ts); the
    // body may reach over the water
    if (!floating && !footWalk(entsRef.current, collisionDocRef.current, stepFromRef.current, nx, ny, excludeId)) return true;
    return false;
  }

  // Is a placed item the (sole) thing blocking the player's next step in this
  // direction, and would sliding it one further tile actually be legal? Used
  // by the push-to-move charge-up in the movement rAF loop below. Excluding
  // the candidate item from blocked() and checking that this UNBLOCKS the
  // tile is what tells a placed item apart from "the real obstacle is a
  // building/tree/water" — excluding an unrelated entity never changes the
  // outcome in that case.
  function findPushTarget(p: { x: number; y: number }, dx: number, dy: number) {
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (onFoot()) {
      // on foot: the item the shoes stand against
      const at = footPos(p);
      const g = footGround(p);
      const item = placedItemsRef.current.find((i) => touches(g, at, dx, dy, i.id));
      if (!item || !placementFits({ ...item, x: item.x + dx, y: item.y + dy }, entsRef.current, item.id, plotRef.current)) return null;
      return { item, toX: item.x + dx, toY: item.y + dy };
    }
    if (!blocked(nx, ny)) return null; // nothing in the way at all
    for (const item of placedItemsRef.current) {
      if (blocked(nx, ny, item.id)) continue; // excluding this item didn't unblock — not the blocker
      const toX = item.x + dx;
      const toY = item.y + dy;
      if (!placementFits({ ...item, x: toX, y: toY }, entsRef.current, item.id, plotRef.current)) return null;
      return { item, toX, toY };
    }
    return null;
  }

  // Gliding along an obstacle (the player ran into it): slide sideways, at a
  // slower pace, to its nearer edge, then walk on past it. Objects collide by
  // their pixels, so an outline has steps; a shallow notch on the way is not
  // the edge (stepping into it and out again made the player — and the camera
  // — zigzag): a gap counts as the edge only once SLIDE_CLEAR steps forward
  // are free. The side chosen is kept for as long as the same direction is
  // held, so the slide never turns back and forth.
  const SLIDE_SCAN = 24; // tiles; covers any building/tree, capped so a long wall doesn't scan forever
  const SLIDE_CLEAR = 3; // free steps forward that make a gap the obstacle's edge
  // the side the current glide runs to, for the direction being pushed
  const slideRef = useRef<{ dx: number; dy: number; ox: number; oy: number } | null>(null);
  // is the step from `from` to (x, y) blocked (the feet swept over that step)
  function stepBlocked(from: { x: number; y: number }, x: number, y: number): boolean {
    const keep = stepFromRef.current;
    stepFromRef.current = from;
    try {
      return blocked(x, y);
    } finally {
      stepFromRef.current = keep;
    }
  }
  // how many steps forward are free from `s` (up to `max`)
  function forwardRun(s: { x: number; y: number }, dx: number, dy: number, max = SLIDE_CLEAR): number {
    let c = s;
    for (let k = 0; k < max; k++) {
      const n = { x: c.x + dx, y: c.y + dy };
      if (stepBlocked(c, n.x, n.y)) return k;
      c = n;
    }
    return max;
  }
  // Steps sideways (ox, oy) to the obstacle's edge for a (dx, dy) push:
  // Infinity if that side is walled off, SLIDE_SCAN+1 beyond the scan.
  function edgeDist(p: { x: number; y: number }, dx: number, dy: number, ox: number, oy: number): number {
    let prev = p;
    for (let k = 1; k <= SLIDE_SCAN; k++) {
      const s = { x: p.x + ox * k, y: p.y + oy * k };
      if (stepBlocked(prev, s.x, s.y)) return Infinity; // solid all the way along this side
      if (forwardRun(s, dx, dy) >= SLIDE_CLEAR) return k; // the way forward opens up here
      prev = s;
    }
    return SLIDE_SCAN + 1;
  }

  // Where the player ends up for a requested move. `glide` is true when it
  // slid sideways along a collider (vs. moving freely): the caller slows the
  // pace for it.
  //   full move → take it (unless it's a shallow notch met mid-glide)
  //   diagonal blocked → slide on whichever axis is free
  //   cardinal blocked → glide sideways toward the NEARER edge of the object
  function resolveMove(p: { x: number; y: number }, dx: number, dy: number) {
    stepFromRef.current = { x: p.x, y: p.y };
    try {
      return resolveMoveFrom(p, dx, dy);
    } finally {
      stepFromRef.current = null;
    }
  }
  function resolveMoveFrom(p: { x: number; y: number }, dx: number, dy: number) {
    const sl = slideRef.current && slideRef.current.dx === dx && slideRef.current.dy === dy ? slideRef.current : null;
    if (!sl) slideRef.current = null;
    const glideTo = (ox: number, oy: number) => {
      slideRef.current = { dx, dy, ox, oy };
      return { x: p.x + ox, y: p.y + oy, glide: true };
    };
    if (!blocked(p.x + dx, p.y + dy)) {
      // mid-glide, a notch in the outline: keep gliding to the real edge
      if (sl && forwardRun(p, dx, dy) < SLIDE_CLEAR && !stepBlocked(p, p.x + sl.ox, p.y + sl.oy)) return glideTo(sl.ox, sl.oy);
      slideRef.current = null;
      return { x: p.x + dx, y: p.y + dy, glide: false };
    }
    if (dx && dy) {
      slideRef.current = null;
      if (!blocked(p.x + dx, p.y)) return { x: p.x + dx, y: p.y, glide: true };
      if (!blocked(p.x, p.y + dy)) return { x: p.x, y: p.y + dy, glide: true };
      return { x: p.x, y: p.y, glide: false };
    }
    // already gliding this way: keep the side (no turning back and forth)
    if (sl && !stepBlocked(p, p.x + sl.ox, p.y + sl.oy)) return glideTo(sl.ox, sl.oy);
    // the two ways to slide "sideways" relative to the pushed direction
    const [a, b]: [number, number][] = dx
      ? [
          [0, -1],
          [0, 1],
        ]
      : [
          [-1, 0],
          [1, 0],
        ];
    const da = edgeDist(p, dx, dy, a[0], a[1]);
    const db = edgeDist(p, dx, dy, b[0], b[1]);
    if (da === Infinity && db === Infinity) {
      slideRef.current = null;
      return { x: p.x, y: p.y, glide: false }; // boxed in
    }
    // toward whichever edge is nearer; on a tie, the first steppable side
    const pick = da < db ? a : db < da ? b : !stepBlocked(p, p.x + a[0], p.y + a[1]) ? a : b;
    return glideTo(pick[0], pick[1]);
  }

  // Returns whether the player's position actually changed — a bump into a
  // wall/entity is a no-op, and callers use this to avoid resetting the step
  // timer on a move that didn't happen (see lastStepRef below).
  function tryMove(dx: number, dy: number): boolean {
    if (wateringRef.current || hintLockRef.current) return false; // standing still while watering / a hint plays
    // seated: a move key gets up first (the next step, key still held, walks)
    if (sitBusyRef.current) return false;
    if (sittingRef.current) {
      void standUp();
      return false;
    }
    const p = playerRef.current;
    if (onFoot()) return walkOn(p, dx, dy);
    const n = resolveMove(p, dx, dy);
    const moved = n.x !== p.x || n.y !== p.y;
    if (moved) {
      countStep();
      // Arm this step's visual interpolation window BEFORE setPlayer: the
      // rAF loop applies it imperatively (see applyWalkTransform) in this
      // same tick, synchronously — it doesn't wait for React's own re-render
      // of the discrete position, which is what let the two drift apart
      // (see that function's comment for the full story).
      const eq = equippedRef.current;
      const mult = eq?.equip?.mode === 'vehicle' ? (eq.equip.speedMult ?? 1) : 1;
      const stepMs =
        (dashRef.current ? DASH_MS : WALK_MS) *
        mult *
        (n.glide ? GLIDE_SLOW : 1) *
        speedScale(n.x - p.x, n.y - p.y);
      // Start from where the player is DRAWN right now, not from the last
      // tile: each glide runs 25ms past the step cadence, so when the next
      // step lands the previous one is still ~80% done (running) — starting
      // from p.x snapped the camera forward by the missing 20% every step,
      // the running judder. (A position set some other way, e.g. a
      // cinematic teleport, isn't continuous: that starts from p.)
      const now = performance.now();
      const prev = stepAnimRef.current;
      const cont = prev.toX === p.x && prev.toY === p.y;
      const pr = prev.durMs > 0 ? Math.min(1, (now - prev.t0) / prev.durMs) : 1;
      stepAnimRef.current = {
        fromX: cont ? prev.fromX + (prev.toX - prev.fromX) * pr : p.x,
        fromY: cont ? prev.fromY + (prev.toY - prev.fromY) * pr : p.y,
        toX: n.x,
        toY: n.y,
        t0: now,
        // Same +25ms the old CSS glideDur used, for the same reason: stay
        // slightly "in flight" past the nominal cadence so a slow tick
        // doesn't read as an early finish-and-pause.
        durMs: stepMs + 25,
      };
      setPlayer({ x: n.x, y: n.y });
      if (slidingRef.current !== n.glide) setSliding(n.glide);
      slidingRef.current = n.glide;
      // The RESULTING displacement, not the raw (dx,dy) input — a diagonal
      // press that got turned into a sideways slide only moved one axis.
      setLastDelta([n.x - p.x, n.y - p.y]);
    }
    return moved;
  }

  // YOUR FIRST STEPS: done after walking a little
  function countStep() {
    const q0 = questRef.current;
    if (!q0 || !isStep(q0, 'explore')) return;
    const walked = (q0.walked ?? 0) + 1;
    if (walked >= EXPLORE_TILES) questDone('explore', { walked });
    else setQuest({ ...q0, walked });
  }

  // ---- on foot (src/walk.ts): the shoes' own steps, off the tile grid ----
  // The player's tile (interactions, quests, the save) is the one nearest to
  // the shoes; how far they stand off it is footOffRef.
  const holdRef = useRef<Hold | null>(null);
  function footGround(p: { x: number; y: number }, excludeId?: string): Ground {
    const mid = Math.floor(PLAYER_T.wT / 2);
    const low = PLAYER_T.hT - 1;
    const over = (f: { x0: number; y0: number; x1: number; y1: number }, x0: number, y0: number, x1: number, y1: number) =>
      f.x1 > x0 * TILE_CH && f.x0 < x1 * TILE_CH && f.y1 > y0 * TILE_LN && f.y0 < y1 * TILE_LN;
    // Mitchy (the row he stands on) and hand-drawn walls
    const boxes: [number, number, number, number][] = colliderBoxesRef.current.map((b) => [b.x, b.y, b.x + b.w, b.y + b.h]);
    for (const e of entsRef.current) {
      if (e.id === excludeId) continue;
      if (e.kind === 'cat') {
        const f = footprint(e);
        boxes.push([f.x0, f.row, f.x1 + 1, f.row + 1]);
      } else if (e.kind === 'blocker') {
        const c = collisionBox(e);
        for (let ty = c.y0; ty <= c.y1; ty++) for (let tx = c.x0; tx <= c.x1; tx++) if (entityBlocksTile(e, tx, ty)) boxes.push([tx, ty, tx + 1, ty + 1]);
      }
    }
    return {
      ents: entsRef.current,
      doc: collisionDocRef.current,
      excludeId,
      wall: (feet) => {
        // (a tile's row is where the feet stand in it: their upper edge, from
        // the row's top on)
        const drop = low * TILE_LN - PLAYER_FEET.y0;
        const f = { ...feet, y0: feet.y0 + drop, y1: feet.y1 + drop };
        const x = f.x0 / TILE_CH - PLAYER_FEET.x0 / TILE_CH;
        const y = feet.y0 / TILE_LN - PLAYER_FEET.y0 / TILE_LN;
        if (x < 0 || y < 0 || x + PLAYER_T.wT > MAP_W || y + PLAYER_T.hT > MAP_H) return true;
        for (let ty = Math.floor(f.y0 / TILE_LN); ty * TILE_LN < f.y1; ty++)
          for (let tx = Math.floor(f.x0 / TILE_CH); tx * TILE_CH < f.x1; tx++) if (blockedTilesRef.current.has(`${tx},${ty}`)) return true;
        if (boxes.some((b) => over(f, ...b))) return true;
        // a level up or down only by stairs or a slope
        const tx = Math.round(x);
        const ty = Math.round(y);
        return elevationOn() && (tx !== p.x || ty !== p.y) && elevStepBlocked(p.x + mid, p.y + low, tx + mid, ty + low);
      },
    };
  }
  // where the player is (world ch / lines): the tile and the shoes' offset
  function footPos(p: { x: number; y: number }): Pos {
    const off = playerNudge(p.x, p.y);
    return { x: p.x * TILE_CH + off.x, y: p.y * TILE_LN + off.y };
  }
  // the tile for a place: the nearest one with room for the shoes
  function tileAt(q: Pos): { x: number; y: number } {
    const fx = q.x / TILE_CH;
    const fy = q.y / TILE_LN;
    const near = [Math.floor(fx), Math.ceil(fx)]
      .flatMap((x) => [Math.floor(fy), Math.ceil(fy)].map((y) => ({ x, y })))
      .sort((a, b) => Math.hypot(a.x - fx, a.y - fy) - Math.hypot(b.x - fx, b.y - fy));
    return near.find((t) => !blocked(t.x, t.y)) ?? near[0];
  }
  function walkOn(p: { x: number; y: number }, dx: number, dy: number): boolean {
    if (!holdRef.current || holdRef.current.dx !== dx || holdRef.current.dy !== dy) holdRef.current = { dx, dy, side: 0, axis: null };
    const from = footPos(p);
    const g = footGround(p);
    let path: Pos[];
    let length: number;
    if (canStand(g, from)) {
      ({ path, length } = walkStep(g, from, dx, dy, holdRef.current));
    } else {
      // something came to stand on the player (an object placed, a gate
      // closed): out of it, onto the next tile with room
      const t = [
        { x: p.x + dx, y: p.y + dy },
        { x: p.x + dx, y: p.y },
        { x: p.x, y: p.y + dy },
      ].find((q) => (q.x !== p.x || q.y !== p.y) && !blocked(q.x, q.y));
      footOffRef.current = null;
      path = t ? [footPos(t)] : [];
      length = t ? lengthOf(from, path[0]) : 0;
    }
    if (length < 0.005) return false;
    const end = path[path.length - 1];
    const tile = tileAt(end);
    const eq = equippedRef.current;
    const mult = eq?.equip?.mode === 'vehicle' ? (eq.equip.speedMult ?? 1) : 1;
    // go on from where the player is DRAWN right now (each glide runs a little
    // past the step cadence), round the corners it hasn't passed yet
    const now = performance.now();
    const prev = stepAnimRef.current;
    const drawn = drawnRef.current;
    const cont = !!drawn && prev.toX === p.x && prev.toY === p.y && lengthOf(drawn, from) < 2;
    const ahead = cont && prev.path ? pathRest(prev, now) : [];
    const way = [cont ? drawn : from, ...(ahead.length ? ahead : [from]), ...path];
    footOffRef.current = { x: tile.x, y: tile.y, off: { x: end.x - tile.x * TILE_CH, y: end.y - tile.y * TILE_LN } };
    stepAnimRef.current = {
      fromX: p.x,
      fromY: p.y,
      toX: tile.x,
      toY: tile.y,
      t0: now,
      // (a whole step up or down is shorter to the eye: spread over the cadence,
      // so the feet never pause between steps)
      durMs: (dashRef.current ? DASH_MS : WALK_MS) * mult * (length > 0.8 ? Math.max(1, length) : length) + 25,
      path: way,
    };
    if (tile.x !== p.x || tile.y !== p.y) countStep();
    playerRef.current = tile;
    setPlayer({ ...tile });
    if (slidingRef.current) setSliding(false);
    slidingRef.current = false;
    setLastDelta([dx, dy]);
    return true;
  }

  const entsRef = useRef(ents);
  entsRef.current = ents;
  const doorsRef = useRef(doors);
  doorsRef.current = doors;

  // ---- held-key movement loop ----
  // Keys currently held (wasd). Movement is driven by a fixed-interval loop
  // instead of OS key auto-repeat, so holding a key glides smoothly.
  const heldRef = useRef<Set<string>>(new Set());
  const lastStepRef = useRef(0);
  const [dash, setDash] = useState(false);
  const dashRef = useRef(dash);
  dashRef.current = dash;

  function heldDelta(): [number, number] {
    const h = heldRef.current;
    let dx = 0;
    let dy = 0;
    if (h.has('a')) dx--;
    if (h.has('d')) dx++;
    if (h.has('w')) dy--;
    if (h.has('s')) dy++;
    return [dx, dy];
  }

  // ---- walk animation: which of the four cycles (if any) is playing -------
  // All four of W/A/S/D have a walk cycle (see WALK_*_FRAMES in sprites.ts).
  // Driven straight off the held-key set, not off whether a step actually
  // landed, so bumping a wall while holding a direction still animates
  // (you're visibly trying to walk into it, not idle). On a diagonal (e.g.
  // W+D), vertical wins — up/down read as a full front/back turn, so they
  // take priority over the side-profile left/right cycle.
  type WalkDir = 'up' | 'down' | 'left' | 'right' | null;
  const [walkDir, setWalkDir] = useState<WalkDir>(null);
  const walkDirRef = useRef<WalkDir>(null);
  const [walkFrame, setWalkFrame] = useState(0);
  // Watering a plant (F next to a planted seed, the watering tool in hand):
  // the watering frames play - ready, extend, then pour for as long as F is
  // held (the water lands as the pour starts), then extend and back to
  // standing. `anim` is the side the plant is on (waterAnimFor).
  const [watering, setWatering] = useState<{ anim: S.WaterAnim; slot: number; phase: WaterPhase; held: boolean } | null>(null);
  const wateringRef = useRef(watering);
  wateringRef.current = watering;
  // Set by holdStart, read by the rAF loop below: which direction (left/right
  // only) is waiting on its very first, frame-gated step off idle. See the
  // loop's threshold calc for why only left/right need this.
  const freshStartDirRef = useRef<WalkDir>(null);

  function syncWalkDir() {
    const [dx, dy] = heldDelta();
    const dir: WalkDir = dy < 0 ? 'up' : dy > 0 ? 'down' : dx < 0 ? 'left' : dx > 0 ? 'right' : null;
    if (walkDirRef.current !== dir) {
      // Any direction change invalidates whatever first step was pending —
      // holdStart re-arms it fresh right after this call when appropriate.
      freshStartDirRef.current = null;
      walkDirRef.current = dir;
      setWalkDir(dir);
      // Start at frame 1, not 0: an earlier WALK_DOWN reference had a
      // flat-footed CONTACT pose at frame 0 — visually identical to the
      // static portrait — so a fresh press showed a frame indistinguishable
      // from idle for one full interval tick before the first visible lift,
      // reading as sliding into place rather than stepping off immediately.
      // The current WALK_DOWN no longer has that problem (see its comment in
      // sprites.ts — every frame now has a leg raised), but starting one
      // frame in remains a harmless, cheap guard against any direction whose
      // frame 0 happens to be a similarly neutral pose.
      setWalkFrame(1);
    }
  }

  function holdStart(k: string) {
    if (modalRef.current || placingRef.current || savingRef.current || cinematicRef.current || mapOpenRef.current)
      return;
    const h = heldRef.current;
    if (h.has(k)) return;
    h.add(k);
    slideRef.current = null; // a new press picks its glide side afresh
    holdRef.current = null;
    const [dx, dy] = heldDelta();
    // Starting fresh from a standstill (no walk cycle already playing): don't
    // take the usual instant step. The walk animation still starts at once
    // (syncWalkDir below sets frame 1 synchronously), but the character's
    // TILE stays put until that first frame has actually had its turn to
    // play — arming lastStepRef here just lets the normal rAF loop's
    // WALK_MS/DASH_MS throttle (below) take the first step on its regular
    // cadence (the leg cadence itself may run faster or slower per direction
    // — see WALK_FRAME_SPEED — but the tile-step pace this waits on doesn't).
    // Without this, the old "step immediately on press" snappiness made the
    // character glide a full tile while still showing the very first
    // lifted-leg frame, instead
    // of the lift visibly leading the step. Redirecting or continuing to
    // move while ALREADY walking (walkDirRef.current set) keeps the old
    // instant step — this delay is only for the initial press off idle.
    const startingFromIdle = walkDirRef.current === null;
    if (dx || dy) {
      if (startingFromIdle) {
        lastStepRef.current = performance.now();
      } else if (tryMove(dx, dy)) {
        // Only stamp the timer on an actual step — bumping a wall on the
        // opening press shouldn't cost the first tick's worth of held-move delay.
        lastStepRef.current = performance.now();
      }
    }
    syncWalkDir();
    // left/right's walk-FRAME interval runs at the SAME cadence as the
    // tile-step gate below (WALK_FRAME_SPEED is 1 for them, unlike up/down's
    // fast 0.2 flutter — see that constant's comment), so the deferred first
    // step and the frame-advance timer are racing for the same ~170ms mark.
    // Depending on scheduling jitter that lets the step land on frame 1 (the
    // lift — correct) or frame 2 (already mid-stride) inconsistently between
    // presses. Arming this tells the rAF loop to use a shorter, frame-safe
    // threshold for JUST this one step, so it reliably fires while frame 1 is
    // still the one showing.
    if (startingFromIdle && (walkDirRef.current === 'left' || walkDirRef.current === 'right')) {
      freshStartDirRef.current = walkDirRef.current;
    }
  }

  function holdEnd(k: string) {
    heldRef.current.delete(k);
    syncWalkDir();
  }

  // Continuously-interpolated position for .world/.player-rig, replacing the
  // CSS transition previously used to smooth a step's discrete jump. That
  // transition retargeted every ~170ms (however long a step takes) and works
  // fine as a MODEL, but in practice a step's React state commit doesn't
  // necessarily land in the SAME paint as the rAF tick that triggered it —
  // stepAnimRef/playerRef are updated synchronously in tryMove, but React's
  // own re-render (which is what actually pushes the new transform+
  // transition to the DOM today) happens on its own schedule. If a later
  // paint gets delayed for any reason (a slow ocean redraw, GC, anything),
  // the CSS transition can finish EARLY relative to when its target value
  // visually lands, leaving the camera holding dead still for a stretch
  // before the next step's value catches up all at once. Measured directly
  // (sampling the rendered transform every rAF tick while holding a
  // direction): up to ~70% of frames showing zero movement, even well clear
  // of any wall. Recomputing the position from elapsed real time every
  // single frame — instead of asking the browser to interpolate between two
  // React-driven style commits — removes that failure mode entirely: there's
  // nothing to retarget, just "where should this be right now," written
  // straight to the DOM via ref, bypassing React's render for these two
  // elements while walking.
  //
  // Skipped during a camTween (zoom/recentre): those already run their own
  // from/to + duration + easing through the normal React-driven transition,
  // and the rig and camera must stay on that SAME curve (see
  // worldTransition's comment) — this only ever drives the plain walking
  // glide, never fights the tween for ownership of the transform.
  const nudgeRef = useRef({ t0: -1, fromX: 0, fromY: 0, x: 0, y: 0 });
  // Where the shoes stand off the player's tile (walkOn); a tile come to some
  // other way (a teleport, a cinematic): footSpot's
  const footOffRef = useRef<{ x: number; y: number; off: Nudge } | null>(null);
  function onFoot() {
    return !ridingRef.current && !(equippedRef.current?.equip?.mode === 'vehicle' && equippedRef.current.equip.float);
  }
  function playerNudge(x: number, y: number): Nudge {
    const whole = Number.isInteger(x) && Number.isInteger(y); // mid-ride spots are not steps
    const own = footOffRef.current;
    if (own && own.x === x && own.y === y && onFoot()) return own.off;
    return (onFoot() && whole && footSpot(entsRef.current, collisionDocRef.current, x, y)) || { x: 0, y: 0 };
  }
  // a path's point at `now`, and the corners after it
  function pathAt(a: { t0: number; durMs: number; path?: Pos[] }, now: number): { at: Pos; next: number } {
    const w = a.path!;
    const total = w.reduce((l, q, i) => l + (i ? lengthOf(w[i - 1], q) : 0), 0);
    let l = (a.durMs > 0 ? Math.min(1, (now - a.t0) / a.durMs) : 1) * total;
    for (let i = 1; i < w.length; i++) {
      const d = lengthOf(w[i - 1], w[i]);
      if (l < d) return { at: { x: w[i - 1].x + ((w[i].x - w[i - 1].x) * l) / d, y: w[i - 1].y + ((w[i].y - w[i - 1].y) * l) / d }, next: i };
      l -= d;
    }
    return { at: w[w.length - 1], next: w.length };
  }
  const pathRest = (a: { t0: number; durMs: number; path?: Pos[] }, now: number) => a.path!.slice(pathAt(a, now).next);
  // where the player is drawn this frame, world ch / lines
  const drawnRef = useRef<Pos | null>(null);
  function drawPlayer(now: number): Pos {
    const anim = stepAnimRef.current;
    if (anim.path) {
      const { at } = pathAt(anim, now);
      const x = at.x - anim.toX * TILE_CH;
      const y = at.y - anim.toY * TILE_LN;
      nudgeRef.current = { t0: anim.t0, fromX: x, fromY: y, x, y };
      return (drawnRef.current = at);
    }
    const progress = anim.durMs > 0 ? Math.min(1, (now - anim.t0) / anim.durMs) : 1;
    // at a coast's or an object's edge the feet are drawn moved right beside it
    const to = playerNudge(anim.toX, anim.toY);
    const last = nudgeRef.current;
    if (last.t0 !== anim.t0) nudgeRef.current = { t0: anim.t0, fromX: last.x, fromY: last.y, x: last.x, y: last.y };
    const nu = nudgeRef.current;
    nu.x = nu.fromX + (to.x - nu.fromX) * progress;
    nu.y = nu.fromY + (to.y - nu.fromY) * progress;
    return (drawnRef.current = {
      x: (anim.fromX + (anim.toX - anim.fromX) * progress) * TILE_CH + nu.x,
      y: (anim.fromY + (anim.toY - anim.fromY) * progress) * TILE_LN + nu.y,
    });
  }
  function applyWalkTransform(now: number, force = false) {
    const at = drawPlayer(now);
    if (camTweenRef.current) return;
    const c = camRef.current;
    const pcxVis = at.x + (PLAYER_T.wT / 2) * TILE_CH;
    const pcyVis = at.y + (PLAYER_T.hT / 2) * TILE_LN;
    const camXVis = clampCam(pcxVis + c.panX, c.dims.viewW / c.zoom, GROUND_W);
    const camYVis = clampCam(pcyVis + c.panY, c.dims.viewH / c.zoom, GROUND_H);
    setMotion(worldRef.current, `translate3d(${-camXVis * c.zoom}ch, ${-camYVis * c.zoom}em, 0) scale(${c.zoom})`, force);
    setMotion(rigRef.current, `translate3d(${at.x}ch, ${at.y}em, 0)`, force);
  }

  // Writes only what changed. Re-writing `transition` (or an identical
  // transform) every frame still marks the element's style dirty, so the
  // browser re-ran style + layer building for the whole world every frame,
  // even standing still. The last value written is remembered (reading
  // style.transform back gives a normalised string); `force` is for right
  // after a React commit, which may have overwritten both properties.
  function setMotion(el: HTMLElement | null, transform: string, force: boolean) {
    if (!el) return;
    if (force || lastMotion.get(el) !== transform) {
      el.style.transition = 'none';
      el.style.transform = transform;
      lastMotion.set(el, transform);
    }
  }

  // Every React commit rewrites .world/.player-rig's style prop with the
  // DISCRETE step target plus a CSS transition. Re-apply the interpolated
  // position straight after the commit (before the browser paints) so that
  // value never reaches the screen — otherwise it fought the rAF loop on
  // every step, showing as the camera stalling one frame, then jumping.
  useLayoutEffect(() => {
    applyWalkTransform(performance.now(), true);
    petTick(performance.now(), true);
  });
  // the companion on the player's visual place this frame (also during a camera tween)
  const petT0Ref = useRef(0);
  function petTick(now: number, force = false) {
    const at = drawPlayer(now);
    const dt = petT0Ref.current ? Math.min(0.1, (now - petT0Ref.current) / 1000) : 0.016;
    petT0Ref.current = now;
    updatePet(at.x / TILE_CH, at.y / TILE_LN, dt, force);
  }

  useEffect(() => {
    let raf = requestAnimationFrame(function tick() {
      raf = requestAnimationFrame(tick);
      applyWalkTransform(performance.now());
      petTick(performance.now());
      if (
        modalRef.current ||
        placingRef.current ||
        savingRef.current ||
        cinematicRef.current ||
        mapOpenRef.current ||
        editorOpenRef.current ||
        heldRef.current.size === 0
      ) {
        if (slidingRef.current) {
          slidingRef.current = false;
          setSliding(false);
        }
        return;
      }
      const now = performance.now();
      // Push-to-move: read every frame (not throttled by WALK_MS/DASH_MS
      // below) so the charge-up wiggle/bar feels smooth at 60fps even though
      // actual player STEPS stay on their usual cadence.
      {
        const [pdx, pdy] = heldDelta();
        const cardinalOnly = (pdx || pdy) && !(pdx && pdy); // no diagonal pushing
        const target = cardinalOnly ? findPushTarget(playerRef.current, pdx, pdy) : null;
        const pr = pushRef.current;
        if (target) {
          if (pr && pr.id === target.item.id && pr.dx === pdx && pr.dy === pdy) {
            const elapsed = now - pr.startedAt;
            if (elapsed >= PUSH_HOLD_MS) {
              const { id, toX, toY } = { id: target.item.id, toX: target.toX, toY: target.toY };
              setPlacedItems((ps) => ps.map((p) => (p.id === id ? { ...p, x: toX, y: toY } : p)));
              pushRef.current = null;
              setPushCharge(null);
            } else {
              setPushCharge({ id: target.item.id, frac: elapsed / PUSH_HOLD_MS });
            }
          } else {
            pushRef.current = { id: target.item.id, dx: pdx, dy: pdy, startedAt: now };
            setPushCharge({ id: target.item.id, frac: 0 });
          }
        } else if (pr) {
          pushRef.current = null;
          setPushCharge(null);
        }
      }
      const eq = equippedRef.current;
      const mult = eq?.equip?.mode === 'vehicle' ? (eq.equip.speedMult ?? 1) : 1;
      const slow = slidingRef.current ? GLIDE_SLOW : 1;
      const baseThreshold = (dashRef.current ? DASH_MS : WALK_MS) * mult * slow;
      // The one deferred first step off idle, left/right only: land a beat
      // BEFORE the walk-frame timer would flip away from frame 1, not at the
      // same instant (see freshStartDirRef's comment above / holdStart).
      const threshold = freshStartDirRef.current
        ? baseThreshold - FRESH_START_FRAME_MARGIN_MS
        : baseThreshold;
      if (now - lastStepRef.current < threshold) return;
      const [dx, dy] = heldDelta();
      if (!dx && !dy) return;
      // Blocked bumps must NOT reset the timer — otherwise walking into
      // something and immediately redirecting eats up to one full interval
      // of dead time before the new direction is even tried.
      if (tryMove(dx, dy)) {
        lastStepRef.current = now;
        freshStartDirRef.current = null;
      }
    });
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'shift') setDash(false);
      else holdEnd(k);
      if (k === 'f') releaseWatering();
    };
    const clear = () => {
      heldRef.current.clear();
      setDash(false);
      slideRef.current = null;
      slidingRef.current = false;
      setSliding(false);
      syncWalkDir();
    };
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Advances the walk cycle while a direction is playing — a fixed interval
  // rather than tied to actual tile steps, so it keeps animating smoothly
  // even mid-slide or bumped against a wall. Matches the current move cadence
  // (dash speeds it up) so the legs don't look out of sync with the glide,
  // then applies WALK_FRAME_SPEED on top for any direction whose bake wants
  // its own cadence — this only changes how fast the LEGS cycle, not how
  // fast the character actually crosses tiles (still WALK_MS/DASH_MS, see the
  // rAF loop above).
  useEffect(() => {
    if (!walkDir) return;
    const ms = (dash ? DASH_MS : WALK_MS) * WALK_FRAME_SPEED[walkDir];
    const n = WALK_CYCLES[walkDir].frames.length;
    const iv = window.setInterval(() => setWalkFrame((f) => (f + 1) % n), ms);
    return () => window.clearInterval(iv);
  }, [walkDir, dash]);

  // =========================================================================
  // Stages 15-18 (wake up -> meet Mitchy) — orchestration. A single linear
  // async function drives the whole cinematic (black screen -> wake line ->
  // eyes open + Mitchy runs in -> hop -> intro dialogue -> name entry ->
  // post-name dialogue -> tutorial choice -> departure -> Mitchy runs off,
  // silently teleported to MITCHY EXIT once off-camera -> letterbox opens ->
  // control restored -> map hint). Each dialogue/name-entry beat awaits a
  // promise that the corresponding UI component resolves via the ref
  // callbacks below, so the sequence reads top-to-bottom instead of being
  // spread across a phase enum + reducer.
  //
  // `skipCinematicRef`: set true by the DEV-only Skip Intro control (see
  // below) when it's used during stage 15 onward. Every await point in
  // runIntro() checks it and resolves immediately with a sensible default
  // (a sleep resolves at once, a tween snaps straight to its target, a
  // dialogue/choice/name wait resolves without waiting for a real UI event)
  // — so setting the flag and nudging whichever single promise is currently
  // pending (see skipCinematicToEnd()) fast-forwards the SAME function
  // through its own real completion path (mitchyPos -> MITCHY EXIT,
  // letterbox opens, setCinematic(null), finishIntro()) rather than
  // duplicating that logic in a separate "finalize" function.
  const skipCinematicRef = useRef(false);

  function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      if (skipCinematicRef.current) {
        resolve();
        return;
      }
      window.setTimeout(resolve, ms);
    });
  }

  // A timed line (no waiting for the player) that the next arrow / Enter can
  // still cut short.
  function sleepOrAdvance(ms: number): Promise<void> {
    return new Promise((resolve) => {
      if (skipCinematicRef.current) {
        resolve();
        return;
      }
      const done = () => {
        window.clearTimeout(id);
        if (dialogueAdvanceRef.current === done) dialogueAdvanceRef.current = null;
        resolve();
      };
      const id = window.setTimeout(done, ms);
      dialogueAdvanceRef.current = done;
    });
  }

  function waitForDialogueAdvance(): Promise<void> {
    return new Promise((resolve) => {
      if (skipCinematicRef.current) {
        resolve();
        return;
      }
      dialogueAdvanceRef.current = () => {
        dialogueAdvanceRef.current = null;
        resolve();
      };
    });
  }

  function waitForDialogueChoice(): Promise<number> {
    return new Promise((resolve) => {
      if (skipCinematicRef.current) {
        resolve(1); // "I think I'm good!" — same default runIntro() itself falls back to
        return;
      }
      dialogueChoiceRef.current = (i) => {
        dialogueChoiceRef.current = null;
        resolve(i);
      };
    });
  }

  function waitForName(): Promise<string> {
    return new Promise((resolve) => {
      if (skipCinematicRef.current) {
        resolve(playerName || DEFAULT_PLAYER_NAME);
        return;
      }
      setNameEntryOpen(true);
      nameEntryResolveRef.current = (name) => {
        nameEntryResolveRef.current = null;
        setNameEntryOpen(false);
        resolve(name);
      };
    });
  }

  // Generic reusable NPC tween — no pathing/animation framework, just a
  // rAF loop advancing linearly toward `target` at `speed` world-tile-
  // units/sec, writing into both the ref (read every frame by off-camera
  // detection) and React state (so the ents map — and, once open, the map
  // overlay — render Mitchy's live position; see mitchyPos's own comment).
  // `stopWhen` lets the exit run stop the INSTANT Mitchy clears the visible
  // camera bounds, rather than requiring him to travel all the way to
  // MITCHY EXIT on screen (see runIntro's exit leg).
  function tweenMitchyTo(
    target: { x: number; y: number },
    speed: number,
    opts?: { stopWhen?: () => boolean },
  ): Promise<void> {
    return new Promise((resolve) => {
      if (skipCinematicRef.current) {
        mitchyPosRef.current = target;
        setMitchyPos(target);
        resolve();
        return;
      }
      const start = mitchyPosRef.current ?? target;
      const dx = target.x - start.x;
      const dy = target.y - start.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.001) {
        mitchyPosRef.current = target;
        setMitchyPos(target);
        resolve();
        return;
      }
      const ux = dx / dist;
      const uy = dy / dist;
      const t0 = performance.now();
      const tick = () => {
        if (skipCinematicRef.current) {
          mitchyPosRef.current = target;
          setMitchyPos(target);
          resolve();
          return;
        }
        const elapsedSec = (performance.now() - t0) / 1000;
        const travelled = Math.min(dist, speed * elapsedSec);
        const next = { x: start.x + ux * travelled, y: start.y + uy * travelled };
        mitchyPosRef.current = next;
        setMitchyPos(next);
        if (opts?.stopWhen?.() || travelled >= dist) {
          resolve();
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // The jump/hop: one small tween of a translateY offset (see the cat's
  // render style above), not a new animation system. Simple sine arc so it
  // eases in and out instead of moving at a constant rate.
  function mitchyHop(): Promise<void> {
    return new Promise((resolve) => {
      if (skipCinematicRef.current) {
        setMitchyHopEm(0);
        resolve();
        return;
      }
      const t0 = performance.now();
      const tick = () => {
        const p = Math.min(1, (performance.now() - t0) / MITCHY_JUMP_MS);
        setMitchyHopEm(Math.sin(Math.PI * p) * MITCHY_JUMP_HEIGHT_EM);
        if (p < 1) {
          requestAnimationFrame(tick);
        } else {
          setMitchyHopEm(0);
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });
  }

  // Off-camera test straight from the spec: x < camX || x > camX+viewW ||
  // y < camY || y > camY+viewH, using camRef's own live snapshot (the
  // player is stationary at PLAYER START throughout Part B, so the camera
  // itself never moves during this check).
  function isMitchyOffCamera(pos: { x: number; y: number }): boolean {
    const c = camRef.current;
    const px = pos.x * TILE_CH;
    const py = pos.y * TILE_LN;
    const viewWCh = c.dims.viewW / c.zoom;
    const viewHEm = c.dims.viewH / c.zoom;
    return px < c.camX || px > c.camX + viewWCh || py < c.camY || py > c.camY + viewHEm;
  }

  // finishIntro() is the ONE place (other than the missing-marker skip
  // below, which never soft-locks) that sets `introDone = true` — reached
  // only once the full in-world sequence (Mitchy dialogue -> orientation ->
  // departure -> off-camera reposition -> letterbox close) has genuinely
  // finished, whether that happened naturally or via a late-stage Skip
  // Intro fast-forward through the same runIntro() function. The effect on
  // introDone below saves the moment it flips, so a reload after the intro
  // never replays it (one before it does).
  function finishIntro() {
    if (sittingRef.current) void standUp(true); // a skip mid-intro
    setIntroDone(true);
  }
  // The bench the intro starts on: the nearest one to PLAYER START, within
  // 10 tiles (none: the player starts standing there, as before)
  function introBench(at: Pt): Ent | null {
    let best: { e: Ent; d: number } | null = null;
    for (const e of entsRef.current) {
      if (e.kind !== 'bench' || !seatOf(e.asset ?? e.kind)) continue;
      const d = Math.hypot(e.x - at.x, e.y - at.y);
      if (d <= 10 && (!best || d < best.d)) best = { e, d };
    }
    return best?.e ?? null;
  }

  async function runIntro(markers: {
    playerStart: { x: number; y: number };
    mitchyStart: { x: number; y: number };
    mitchyExit: { x: number; y: number };
  }) {
    // after the intro cinematic's portal the island is already in view: no
    // black screen to wake up from (the wake line plays over the world)
    const fromPortal = portalHandoffRef.current;
    portalHandoffRef.current = false;
    setCinematic('introB');
    setBlackout(!fromPortal);
    setLetterboxVisible(fromPortal);
    setLetterboxOpen(false);

    // Mitchy's temporary off-camera entrance start: derived from the
    // camera's bounds at cinematic start (never a new manually-placed
    // marker) plus MITCHY_ENTRANCE_OFFSET, at MITCHY START's own y. The
    // player is already sitting at PLAYER START (see the player-state
    // initializer above), so camRef's current snapshot is exactly the
    // cinematic's camera. mitchyStart.x (30) sits well left of the camera's
    // right edge, so running him in from further right toward it reads as
    // "arriving", and later exiting further right still toward MITCHY EXIT
    // (66) continues in the same direction — see the module comment.
    const c = camRef.current;
    const viewWTiles = c.dims.viewW / c.zoom / TILE_CH;
    const entranceStart = {
      x: c.camX / TILE_CH + viewWTiles + MITCHY_ENTRANCE_OFFSET,
      y: markers.mitchyStart.y,
    };
    mitchyPosRef.current = entranceStart;
    setMitchyPos(entranceStart);
    // the player wakes up sitting on the bench by PLAYER START
    const bench = introBench(markers.playerStart);
    if (bench) seatAt(bench);

    setDialogue({ speaker: UNKNOWN_SPEAKER, text: WAKE_LINE });
    await sleepOrAdvance(BLACK_SCREEN_MS);

    // Eyes open: letterbox bars appear, the black cover starts fading (CSS
    // transition, EYE_OPEN_MS — see the .cinematic-blackout style), and
    // Mitchy is already mid-run toward MITCHY START by the time the world
    // is visible again.
    setLetterboxVisible(true);
    setBlackout(false);
    setDialogue(null);
    const entrancePromise = tweenMitchyTo(markers.mitchyStart, MITCHY_ENTRANCE_SPEED);
    await sleep(EYE_OPEN_MS);
    await entrancePromise;
    await mitchyHop();
    // Mitchy's here: the player gets up off the bench to talk
    if (sittingRef.current) await standUp(skipCinematicRef.current);

    for (const line of MITCHY_INTRO_LINES) {
      setDialogue({ speaker: line.speaker, text: line.text });
      await waitForDialogueAdvance();
    }
    setDialogue(null);

    const rawName = await waitForName();
    const name = rawName.trim() || DEFAULT_PLAYER_NAME;
    setPlayerName(name);

    let choiceIdx = 1; // default to "I think I'm good!" if somehow skipped
    for (let i = 0; i < MITCHY_POST_NAME_LINES.length; i++) {
      const line = MITCHY_POST_NAME_LINES[i];
      const isLast = i === MITCHY_POST_NAME_LINES.length - 1;
      setDialogue({
        speaker: line.speaker,
        text: substitutePlayerName(line.text, name),
        choices: isLast ? TUTORIAL_CHOICES : undefined,
      });
      if (isLast) choiceIdx = await waitForDialogueChoice();
      else await waitForDialogueAdvance();
    }

    if (choiceIdx === 0) {
      for (const line of CHOICE_EXPLORE_LINES) {
        setDialogue({ speaker: line.speaker, text: line.text });
        await waitForDialogueAdvance();
      }
    }
    for (const line of DEPARTURE_LINES) {
      setDialogue({ speaker: line.speaker, text: line.text });
      await waitForDialogueAdvance();
    }
    setDialogue(null);

    // Mitchy runs toward MITCHY EXIT, but the run only needs to carry him
    // clear of the visible camera — once it does, stop immediately and
    // silently snap him to the EXACT exit position (he's off-camera, so the
    // jump is never seen), rather than making him actually travel the full
    // world distance on screen.
    await tweenMitchyTo(markers.mitchyExit, MITCHY_EXIT_SPEED, {
      stopWhen: () => isMitchyOffCamera(mitchyPosRef.current!),
    });
    mitchyPosRef.current = markers.mitchyExit;
    setMitchyPos(markers.mitchyExit); // persistent position + map marker now match MITCHY EXIT

    await sleep(POST_EXIT_DELAY_MS);
    setLetterboxOpen(true);
    await sleep(LETTERBOX_TRANSITION_MS);
    setLetterboxVisible(false);
    setCinematic(null); // movement/interaction/map restored as this lands
    // The intro is NOT over: guided exploration begins, and Part C picks up
    // when the player comes back to Mitchy (introDone stays false). A DEV
    // Skip Intro that fast-forwarded through here still ends it outright.
    // On the quest links the guided quests take over from here instead.
    if (skipCinematicRef.current || QUEST_ENABLED) finishIntro();
    else setIntroStage('partC:explore');
  }


  // ===== Intro Part C (step 1 of 3): return to Mitchy → pay → token =====
  // Runs on the same DialogueBox/choice/cinematic machinery as runIntro()
  // above; progression lives in introStage (introPartC.ts). The conversation
  // holds the cinematic lock ('introC'); the payment Inventory is a modal,
  // which blocks movement and world input by itself.
  const partCBusyRef = useRef(false); // one conversation at a time
  const partCPurchasedRef = useRef(false); // the trade happens exactly once

  async function sayPartC(lines: PartCLine[]) {
    for (const l of lines) {
      if (l.pause) await sleep(PART_C_PAUSE_MS);
      setDialogue({ speaker: PART_C_SPEAKER, text: l.text });
      await waitForDialogueAdvance();
    }
  }

  async function askPartC(line: PartCLine, choices: readonly string[]): Promise<number> {
    if (line.pause) await sleep(PART_C_PAUSE_MS);
    setDialogue({ speaker: PART_C_SPEAKER, text: line.text, choices });
    return waitForDialogueChoice();
  }

  function endPartCTalk() {
    setDialogue(null);
    setCinematic(null);
    partCBusyRef.current = false;
  }

  // Talking to Mitchy while Part C is waiting on the player.
  async function talkToMitchyPartC() {
    if (partCBusyRef.current) return;
    partCBusyRef.current = true;
    setModal(null);
    setBubble(null);
    setCinematic('introC');
    let pay: number;
    if (introStageRef.current === 'partC:explore') {
      if ((await askPartC(RETURN_GREETING, RETURN_CHOICES)) === 0) {
        await sayPartC(OBJECTIVE_REMINDER);
        return endPartCTalk();
      }
      await sayPartC(TOKEN_EXPLANATION.slice(0, -1));
      // explained from here on: coming back later resumes at the payment
      setIntroStage('partC:payment');
      pay = await askPartC(TOKEN_EXPLANATION[TOKEN_EXPLANATION.length - 1], PAYMENT_CHOICES);
    } else {
      pay = await askPartC(PAYMENT_RESUME, PAYMENT_CHOICES);
    }
    if (pay === 0) {
      openPartCPayment();
      return;
    }
    await sayPartC(COLLECT_MORE);
    endPartCTalk();
  }

  function openPartCPayment() {
    setDialogue(null);
    setCinematic(null); // the modal takes over the input lock
    partCBusyRef.current = false;
    const first = ITEM_TYPES.find((t) => invRef.current[t] > 0) ?? null;
    setModal({ t: 'pay', sel: first, offer: {}, help: false });
  }

  // Cancel (button, ✕, Esc): the offer is simply dropped, nothing is taken.
  async function cancelPartCPayment() {
    if (partCBusyRef.current) return;
    partCBusyRef.current = true;
    setModal(null);
    setCinematic('introC');
    await sayPartC(COLLECT_MORE);
    endPartCTalk();
  }

  // The trade, all at once: only a valid offer of at least the price, only
  // once (a second click, a repeated callback or a re-render can't charge
  // twice), and resources + token change in the same update.
  function buyPartCToken(offer: Partial<Record<ItemType, number>>) {
    if (partCPurchasedRef.current || introStageRef.current !== 'partC:payment') return;
    const have = invRef.current;
    const lines = ITEM_TYPES.map((t) => [t, Math.floor(offer[t] ?? 0)] as const).filter(([, n]) => n > 0);
    if (lines.some(([t, n]) => n > have[t])) return; // offers more than owned: refuse, change nothing
    const value = lines.reduce((sum, [t, n]) => sum + n * basePrice(t), 0);
    if (value < TOKEN_PRICE_PART_C) return;
    partCPurchasedRef.current = true;
    setInv((v) => {
      const next = { ...v };
      for (const [t, n] of lines) next[t] = v[t] - n;
      return next;
    });
    const token: OwnedItem = { ...universalToken(hourSeed), ownedId: `own-${Date.now()}-quest` };
    setBag((b) => [...b, token]);
    setIntroStage('partC:questCraft');
    setModal(null);
    void handOverPartCToken(token);
  }

  // Mitchy hands the token over; stops at the step 2 handoff.
  async function handOverPartCToken(token: OwnedItem) {
    partCBusyRef.current = true;
    setCinematic('introC');
    const hop = mitchyHop();
    await sayPartC(HANDOFF_BEFORE);
    await hop;
    setDialogue(null);
    // the token flies from Mitchy to the player
    const from = mitchyPosRef.current ?? { x: catDef.x, y: catDef.y };
    const to = playerRef.current;
    setTokenFx({ sprite: token.sprite, from, to, go: false });
    await sleep(40);
    setTokenFx((f) => (f ? { ...f, go: true } : f));
    await sleep(TOKEN_FX_MS);
    setTokenFx(null);
    showToast('Crafting token received!');
    await sayPartC(HANDOFF_AFTER);
    // ---- Part C step 1 ends here. ----
    // Stage 'partC:questCraft' + one unused token in the bag is the handoff:
    // step 2 (the quest craft) starts from this point. Until it exists,
    // control simply returns to the player.
    endPartCTalk();
  }

  // ===== Guided quests + the two-condition user test (src/quest/) =====
  // GAMEPLAY steps complete on the player's own actions (the hooks in
  // collect/storeItem/consumeCraft/… call questDone). CINEMATIC steps hold
  // `cinematic = 'quest'` (input locked) and only show the next objective
  // once they have fully finished. DIALOGUE uses the same DialogueBox as the
  // intro. The test transition is a full-screen overlay with the game paused.
  const questCond = QUEST_ENABLED ? condOf(quest?.part ?? 'q1') : null;
  const questLine = quest ? questlineOf(quest.part) : null;
  const questObjective = objectiveOf(quest);
  const [questOpen, setQuestOpen] = useState(true);
  const [questView, setQuestView] = useState<QuestView>('quest');
  // the crafted boat waits in the bag until it is placed on the water
  const questBoatInBag = isStep(quest, 'vehicle') && bag.some((o) => o.kind !== 'token' && !o.free && o.equip?.float);
  // the gift seed's name in the bag (ITEM_INFO.seed)
  seedHint = quest?.seedKind ? (SEED_CHOICES.find((c) => c.kind === quest.seedKind) ?? null) : null;
  const questTask = questBoatInBag ? 'Place it on the water' : undefined;
  const questSub = questBoatInBag
    ? 'Open your inventory, choose your vehicle and Place in world, then set it on the water near the shore.'
    : undefined;
  // the rating questions and the test transition pause the game
  const questPaused = quest?.part === 'rate1' || quest?.part === 'transition' || quest?.part === 'rate2' || quest?.part === 'end';
  useEffect(() => {
    if (questPaused) {
      setModal(null);
      setCinematic('quest');
    } else if (cinematicRef.current === 'quest' && !questBusyRef.current) setCinematic(null);
  }, [questPaused]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mitchy's menu; "I'm done." only while reporting back
  // Mitchy's menu: Talk, Recraft (12 coins), Sell Items (+ the quest's "done")
  const dialogOptions = isStep(quest, 'report') ? ['Talk', 'Recraft', 'Sell items', QL.doneOption] : ['Talk', 'Recraft', 'Sell items'];
  const dialogDetails = [
    { sub: 'Chat with Mitchy about anything.' },
    {
      label: (
        <>
          Recraft <Price n={RECRAFT_PRICE} />
        </>
      ),
      sub: 'Describe a new version of an item.',
    },
    { sub: 'Exchange collected items for coins.' },
    { sub: 'Tell Mitchy you’ve finished.' },
  ];

  // the next objective, or nothing if `id` isn't the current one
  function questDone(id: StepId, patch: Partial<QuestState> = {}) {
    const q = questRef.current;
    if (!q || !isStep(q, id)) return;
    const next = advance({ ...q, ...patch });
    if (next) setQuest(next);
  }

  async function questSay(lines: string[]) {
    for (const text of lines) {
      setDialogue({ speaker: PART_C_SPEAKER, text });
      await waitForDialogueAdvance();
    }
  }

  // Cinematic A: back at Mitchy, she hands over the crafting token
  async function questHandover() {
    if (questBusyRef.current) return;
    questBusyRef.current = true;
    setModal(null);
    setBubble(null);
    setCinematic('quest');
    await letterboxIn();
    const hop = mitchyHop();
    await questSay(QL.handoverBefore);
    await hop;
    setDialogue(null);
    const token: OwnedItem = { ...universalToken(hourSeed), ownedId: `own-${Date.now()}-quest` };
    const from = mitchyPosRef.current ?? { x: catDef.x, y: catDef.y };
    setTokenFx({ sprite: token.sprite, from, to: playerRef.current, go: false });
    await sleep(40);
    setTokenFx((f) => (f ? { ...f, go: true } : f));
    await sleep(TOKEN_FX_MS);
    setTokenFx(null);
    setBag((b) => [...b, token]);
    showToast('Crafting token received!');
    await questSay(QL.handoverAfter);
    setDialogue(null);
    // condition 2 starts again from exactly this point (with a fresh token)
    const s = snapRef.current();
    const snapshot: QuestSnapshot = {
      player: s.player,
      inv: s.inv,
      money: s.money,
      storages: s.storages,
      bag: s.bag.filter((o) => o.ownedId !== token.ownedId),
      removedIds: s.removedIds,
      shaken: s.shaken,
      plantedCrops: s.plantedCrops,
      placed: s.placed,
      mitchyPos: s.mitchyPos,
    };
    await letterboxOut();
    questDone('mitchy', { snapshot });
    setCinematic(null);
    questBusyRef.current = false;
  }

  // The crafted item, made to fit the objective it was crafted for: crafting
  // stays permissive (whatever the player describes counts), only how it
  // behaves is set.
  function questCraftFit(item: ShopItem): ShopItem {
    const id = objectiveOf(questRef.current)?.id;
    if (id === 'vehicle') {
      const e = item.equip?.mode === 'vehicle' ? item.equip : { mode: 'vehicle' as const, speedMult: 0.8 };
      // a boat big enough to carry the player and Mitchy
      return { ...item, equip: { ...e, float: true }, scale: (item.scale ?? 1) * BOAT_SCALE };
    }
    if (id === 'tool') return { ...item, tool: 'water' };
    if (id === 'companion') return { ...item, equip: { mode: 'pet' } };
    return item;
  }

  // after a quest craft: the tool step is done at once; the vehicle waits for
  // its placement on the water, the companion for being equipped
  function questCrafted(owned: OwnedItem, equipNow: boolean) {
    const id = objectiveOf(questRef.current)?.id;
    if (id === 'tool') questDone('tool', { waterTool: owned.ownedId, filled: false });
    if (id === 'vehicle') lastCraftedRef.current = owned;
    if (id === 'companion' && equipNow && owned.equip?.mode === 'pet') questDone('companion');
  }

  // The crafted water vehicle goes onto the water at the BOAT LAUNCH scene
  // marker (its centre), the same spot in both conditions; then the trip
  const lastCraftedRef = useRef<OwnedItem | null>(null);
  function questLaunch(owned: OwnedItem | null = lastCraftedRef.current) {
    if (!owned || !isStep(questRef.current, 'vehicle')) return;
    const { wT, hT } = spriteTiles(owned.sprite, owned.scale, 0);
    const m = getMarkerPosition(MARKER_BOAT_LAUNCH);
    if (!m.found) console.warn(`[quest] scene marker "${MARKER_BOAT_LAUNCH}" is not placed; using the water nearest Mitchy`);
    const c = m.found ? { x: m.x!, y: m.y! } : (mitchyPosRef.current ?? playerRef.current);
    // the free spot of open water nearest the marker (or Mitchy), ring by
    // ring, from which the boat can also sail all the way to the shop island
    const probe = ownedToPlaced(owned, Math.round(c.x - wT / 2), Math.round(c.y - hT / 2), 0, 'probe');
    const reach = boatReachable(questShopRoute(probe, false).goal, wT, hT, (x, y) => boatFloats(probe, x, y));
    let at: Pt | null = null;
    const x0 = Math.round(c.x - wT / 2);
    const y0 = Math.round(c.y - hT / 2);
    for (let r = 0; r <= 80 && !at; r++)
      for (let dy = -r; dy <= r && !at; dy++)
        for (let dx = -r; dx <= r && !at; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = x0 + dx;
          const y = y0 + dy;
          if (reach(x, y) && waterPlacementFits({ x, y, sprite: owned.sprite, scale: owned.scale, rotation: 0 }, entsRef.current, { x, y }, 999))
            at = { x, y };
        }
    if (!at) {
      setModal(null); // (it stays in the bag: from the workshop it was put there before)
      showToast('No clear route across the bay. Your creation is in your inventory.', 5000);
      return;
    }
    const placed = ownedToPlaced(owned, at.x, at.y, 0, `placed-${Date.now()}-boat`);
    setModal(null);
    setBag((b) => b.filter((x) => x.ownedId !== owned.ownedId));
    if (equippedRef.current?.ownedId === owned.ownedId) unequip();
    setPlacedItems((ps) => [...ps, placed]);
    placedItemsRef.current = [...placedItemsRef.current, placed];
    void questTravel(placed);
  }

  // Moves the player one tile at a time during a cinematic (no collision),
  // with the same eased step the walk uses
  function questStepPlayer(x: number, y: number, durMs: number) {
    const p = playerRef.current;
    if (p.x === x && p.y === y) return;
    const now = performance.now();
    stepAnimRef.current = { fromX: p.x, fromY: p.y, toX: x, toY: y, t0: now, durMs };
    playerRef.current = { x, y };
    setPlayer({ x, y });
  }

  // Everyone along `path` at `speed` tiles/s: the boat at the point, the
  // player and Mitchy riding on it. The path's corners are rounded (where the
  // whole boat still floats), the speed eases in and out, and the riders are
  // glued to the boat's exact (fractional) spot every frame - the player's
  // drawn position goes straight through stepAnimRef, so nothing steps in
  // whole tiles while the boat glides.
  // `seats`: where the player and Mitchy stand, relative to the boat's
  // top-left (the ship's final seats); without, the top-left and the right
  function questSail(boatId: string, path: Pt[], speed: number, withMitchy: boolean, seats?: { p: Pt; m: Pt }): Promise<void> {
    const boat = placedItemsRef.current.find((p) => p.id === boatId);
    const { wT } = boat ? spriteTiles(boat.sprite, boat.scale, boat.rotation) : { wT: 4 };
    const pOff = seats?.p ?? { x: 0, y: 0 };
    const mOff = seats?.m ?? { x: Math.max(1.5, wT - 1.5), y: 0 };
    const route = boat ? smoothBoatPath(path, (x, y) => boatFloats(boat, x, y)) : path;
    const total = pathLength(route);
    // a trapezoid speed profile: up to speed over RAMP tiles, down again
    const R = Math.min(SAIL_RAMP_TILES, total / 2);
    const acc = R > 0 ? (speed * speed) / (2 * R) : Infinity;
    const ta = R > 0 ? (2 * R) / speed : 0;
    const T = total / speed + ta;
    const distAt = (t: number) =>
      t <= 0 ? 0 : t < ta ? 0.5 * acc * t * t : t < T - ta ? R + speed * (t - ta) : t < T ? total - 0.5 * acc * (T - t) ** 2 : total;
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = () => {
        const now = performance.now();
        const d = distAt((now - t0) / 1000);
        const at = pointAt(route, d);
        setPlacedItems((ps) => ps.map((p) => (p.id === boatId ? { ...p, x: at.x, y: at.y } : p)));
        // the player on their seat, drawn at its exact spot
        const px = at.x + pOff.x, py = at.y + pOff.y;
        stepAnimRef.current = { fromX: px, fromY: py, toX: px, toY: py, t0: now, durMs: 0 };
        const rx = Math.round(px);
        const ry = Math.round(py);
        if (playerRef.current.x !== rx || playerRef.current.y !== ry) {
          playerRef.current = { x: rx, y: ry };
          setPlayer({ x: rx, y: ry });
        }
        if (withMitchy) {
          const m = { x: at.x + mOff.x, y: at.y + mOff.y };
          mitchyPosRef.current = m;
          setMitchyPos(m);
        }
        if (d >= total) {
          // settle the drawn player onto its whole tile
          stepAnimRef.current = { fromX: px, fromY: py, toX: rx, toY: ry, t0: now, durMs: 120 };
          return resolve();
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // The player follows Mitchy on her trail (where she was ~0.9 s ago, their
  // feet lined up) until `done`, a tile at a time with the walk cycle
  async function questFollowMitchy(done: () => boolean, catT: { wT: number; hT: number }) {
    const trail: { t: number; p: Pt }[] = [];
    const ms = 1000 / WALK_SPEED_PLAYER;
    let last = performance.now();
    while (!done()) {
      const now = performance.now();
      const m = mitchyPosRef.current;
      if (m) trail.push({ t: now, p: { x: m.x, y: m.y } });
      const back = trail.find((e) => e.t >= now - 900) ?? trail[0];
      await sleep(16);
      if (!back || now - last < ms) continue;
      last = now;
      const to = { x: Math.round(back.p.x + catT.wT / 2 - PLAYER_T.wT / 2), y: Math.round(back.p.y + catT.hT - PLAYER_T.hT) };
      const p = playerRef.current;
      if (p.x === to.x && p.y === to.y) continue;
      const sx = Math.sign(to.x - p.x);
      const sy = Math.sign(to.y - p.y);
      const dir: WalkDir = sy < 0 ? 'up' : sy > 0 ? 'down' : sx < 0 ? 'left' : 'right';
      if (walkDirRef.current !== dir) {
        walkDirRef.current = dir;
        setWalkDir(dir);
      }
      questStepPlayer(p.x + sx, p.y + sy, ms + 25);
    }
  }

  // Walks the player to `to` a tile at a time, playing the walk cycle for
  // each step's direction (vertical wins, as with the keys)
  async function questWalkPlayer(to: Pt, tilesPerSec = 6) {
    let p = playerRef.current;
    const ms = 1000 / tilesPerSec;
    const face = (dir: WalkDir) => {
      if (walkDirRef.current === dir) return;
      walkDirRef.current = dir;
      setWalkDir(dir);
      if (dir) setWalkFrame(1);
    };
    while (p.x !== to.x || p.y !== to.y) {
      const sx = Math.sign(to.x - p.x);
      const sy = Math.sign(to.y - p.y);
      face(sy < 0 ? 'up' : sy > 0 ? 'down' : sx < 0 ? 'left' : 'right');
      questStepPlayer(p.x + sx, p.y + sy, ms + 25);
      await sleep(ms);
      p = playerRef.current;
    }
    face(null);
  }

  // Cinematics B and C: board, sail to the shop island, walk up to the shop,
  // Mitchy's line, she heads for the door. Identical for both conditions
  // apart from her (equally long) line.
  // Every quest cinematic runs between the same letterbox bars as the intro
  // (sliding in and out); the quest panel and the profile corner hide meanwhile.
  async function letterboxIn() {
    setLetterboxOpen(true); // mounted off-screen…
    setLetterboxVisible(true);
    await sleep(40);
    setLetterboxOpen(false); // …then slid in
    await sleep(LETTERBOX_TRANSITION_MS);
  }
  async function letterboxOut() {
    setLetterboxOpen(true);
    await sleep(LETTERBOX_TRANSITION_MS);
    setLetterboxVisible(false);
    setLetterboxOpen(false);
  }

  // A jump: a hop arc while moving to `to` (Mitchy / the player)
  async function mitchyJumpTo(to: Pt) {
    const from = mitchyPosRef.current ?? to;
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    await Promise.all([mitchyHop(), tweenMitchyTo(to, Math.max(1, dist / (MITCHY_JUMP_MS / 1000)))]);
  }
  // `exact`: land on the fractional spot (a ship's seat), not a whole tile
  async function playerJumpTo(to: Pt, exact = false) {
    const hop = playerHop();
    questStepPlayer(exact ? to.x : Math.round(to.x), exact ? to.y : Math.round(to.y), 420);
    await hop;
  }
  // The player walks (walk cycle on) in a straight line to a fractional
  // spot: on a ship's deck, from the landing seat to the final one
  async function questGlidePlayer(to: Pt, tilesPerSec: number) {
    let p = playerRef.current;
    const ms = 1000 / tilesPerSec;
    while (Math.hypot(to.x - p.x, to.y - p.y) > 0.01) {
      const dx = to.x - p.x, dy = to.y - p.y;
      const d = Math.hypot(dx, dy);
      const k = Math.min(1, d) / d;
      const dir: WalkDir = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : dx < 0 ? 'left' : 'right';
      if (walkDirRef.current !== dir) {
        walkDirRef.current = dir;
        setWalkDir(dir);
        setWalkFrame(1);
      }
      const step = Math.min(1, d);
      questStepPlayer(p.x + dx * k, p.y + dy * k, ms * step + 25);
      await sleep(ms * step);
      p = playerRef.current;
    }
    walkDirRef.current = null;
    setWalkDir(null);
  }
  // ---- sitting on a bench ----
  // Where the player sits on `e`: in the middle of its marked seat
  // (src/seats.ts), the bottom of their shorts on the seat's front edge, the
  // legs hanging below it
  function seatSpot(e: Ent): Pt | null {
    const a = seatOf(e.asset ?? e.kind);
    if (!a) return null;
    const k = e.scale ?? 1;
    const wT = (Math.max(...e.sprite.map((l) => l.length)) * k) / TILE_CH;
    const hT = (e.sprite.length * k) / TILE_LN;
    // the DRAWN player (as PlayerShadow measures it): its middle and its
    // feet from the rig's top-left, in tiles
    const half = (PLAYER_SCALE * Math.max(...character.sprite.map((l) => l.length))) / 2 / TILE_CH;
    const feet = (PLAYER_SCALE * character.sprite.length) / TILE_LN;
    // the sit frame is drawn as tall as the standing player: the part of it
    // below the shorts (legs, shoes) hangs over the seat's edge
    const frame = S.SIT_ANIM?.frames[S.SIT_ANIM.frames.length - 1];
    const lastShorts = frame?.shortsMask ? frame.shortsMask.reduce((r, l, i) => (l.trim() ? i : r), -1) : -1;
    const below = frame && lastShorts >= 0 ? (feet * (frame.sprite.length - lastShorts - 1)) / frame.sprite.length : 0;
    const cx = e.x + ((a.x0 + a.x1) / 2) * wT;
    return { x: cx - half, y: e.y + a.y1 * hT - feet + below };
  }
  // Where the player stands in front of `e` to sit down (and lands when
  // getting up): the first row below the bench, right under the seat spot
  // (the nearest free one along it)
  function benchFront(e: Ent, seat: Pt): Pt {
    const hT = (e.sprite.length * (e.scale ?? 1)) / TILE_LN;
    const y = Math.ceil(e.y + hT) - PLAYER_T.hT + 1;
    const x = Math.round(seat.x);
    for (const dx of [0, -1, 1, -2, 2, -3, 3]) if (!blocked(x + dx, y, e.id)) return { x: x + dx, y };
    return { x, y };
  }
  // A walk on free tiles (breadth-first, 4-way, within `range` tiles): the
  // steps from the player's tile (or `start`) to `to`, or null when there's
  // no way
  function walkPath(to: Pt, ignore?: string, start?: Pt, range = 20): Pt[] | null {
    const p = start ?? playerRef.current;
    const from = { x: Math.round(p.x), y: Math.round(p.y) };
    const key = (q: Pt) => `${q.x},${q.y}`;
    const prev = new Map<string, Pt | null>([[key(from), null]]);
    const queue: Pt[] = [from];
    while (queue.length) {
      const q = queue.shift()!;
      if (q.x === to.x && q.y === to.y) {
        const path: Pt[] = [];
        for (let c: Pt | null = q; c && key(c) !== key(from); c = prev.get(key(c)) ?? null) path.unshift(c);
        return path;
      }
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const n = { x: q.x + dx, y: q.y + dy };
        if (prev.has(key(n)) || Math.abs(n.x - from.x) > range || Math.abs(n.y - from.y) > range) continue;
        stepFromRef.current = q;
        const stop = blocked(n.x, n.y, ignore);
        stepFromRef.current = null;
        if (stop && !(n.x === to.x && n.y === to.y)) continue;
        prev.set(key(n), q);
        queue.push(n);
      }
    }
    return null;
  }
  // Sit on a bench: walk (the walk cycle, unhurried) round to the spot
  // in front of its seat, turn to it, then hop up onto the seat; seated
  // again: get up
  async function sitDown(e: Ent) {
    if (sittingRef.current) return standUp();
    const seat = seatSpot(e);
    if (!seat || sitBusyRef.current) return;
    sitBusyRef.current = true;
    const front = benchFront(e, seat);
    const path = walkPath(front, e.id);
    if (path) {
      for (const step of path) {
        const p = playerRef.current;
        const dir: WalkDir = step.y < p.y ? 'up' : step.y > p.y ? 'down' : step.x < p.x ? 'left' : 'right';
        if (walkDirRef.current !== dir) {
          walkDirRef.current = dir;
          setWalkDir(dir);
          setWalkFrame(1);
        }
        // an unhurried walk: the cinematics' walking pace
        const ms = (1000 / WALK_SPEED_PLAYER) * speedScale(step.x - p.x, step.y - p.y);
        questStepPlayer(step.x, step.y, ms + 25);
        await sleep(ms);
      }
    } else await questGlidePlayer(front, WALK_SPEED_PLAYER);
    // in front of the seat: face it a moment, then up onto it
    walkDirRef.current = 'up';
    setWalkDir('up');
    setWalkFrame(0);
    await sleep(200);
    walkDirRef.current = null;
    setWalkDir(null);
    await playerJumpTo(seat, true);
    // seated: the sit frames (sprites.ts SIT_ANIM) play once, the last stays
    const s = { id: e.id, front };
    sittingRef.current = s;
    setSitting(s);
    setSitFrame(0);
    sitBusyRef.current = false;
    const n = S.SIT_ANIM?.frames.length ?? 0;
    for (let i = 1; i < n && sittingRef.current === s; i++) {
      await sleep(120);
      if (sittingRef.current === s) setSitFrame(i);
    }
  }
  // Get up: a hop down to the bench's front (instant when `now`)
  async function standUp(now = false) {
    const s = sittingRef.current;
    if (!s || sitBusyRef.current) return;
    sittingRef.current = null;
    setSitting(null);
    if (now) questStepPlayer(s.front.x, s.front.y, 0);
    else await playerJumpTo(s.front);
  }
  // Seated on `e` at once, no walk (the intro's start)
  function seatAt(e: Ent) {
    const seat = seatSpot(e);
    if (!seat) return false;
    const s = { id: e.id, front: benchFront(e, seat) };
    sittingRef.current = s;
    setSitting(s);
    setSitFrame(Math.max(0, (S.SIT_ANIM?.frames.length ?? 1) - 1));
    questStepPlayer(seat.x, seat.y, 0);
    return true;
  }

  // Is the tile over a pier's boards? They carry whoever boards or lands there
  function onDeck(x: number, y: number): boolean {
    const cx = (x + 0.5) * TILE_CH, cy = (y + 0.5) * TILE_LN;
    return piersOf(entsRef.current).some(({ strips }) => strips.some((d) => cx > d.x0 && cx < d.x1 && cy > d.y0 && cy < d.y1));
  }
  // Do the feet (the bottom row) of a w×h footprint stand on a pier's boards?
  function feetOnDeck(x: number, y: number, w: number, h: number): boolean {
    for (let tx = Math.round(x); tx < Math.round(x) + w; tx++) if (!onDeck(tx, Math.round(y) + h - 1)) return false;
    return true;
  }

  // The walkable spot (a w×h footprint on land or with its feet on a pier,
  // clear for the player) right
  // at the water's edge nearest `target` (a spot on the ship): where someone
  // stands to jump aboard
  function shoreEdgeNear(target: Pt, w: number, h: number, player: boolean): Pt | null {
    const cx = Math.round(target.x), cy = Math.round(target.y);
    let best: { p: Pt; d: number } | null = null;
    for (let y = cy - 14; y <= cy + 14; y++)
      for (let x = cx - 14; x <= cx + 14; x++) {
        let dry = true;
        for (let ty = y; ty < y + h && dry; ty++) for (let tx = x; tx < x + w && dry; tx++) if (isWater(tx, ty)) dry = false;
        if ((!dry && !feetOnDeck(x, y, w, h)) || (player && blocked(x, y, undefined, true))) continue;
        const d = Math.hypot(x - target.x, y - target.y);
        if (!best || d < best.d) best = { p: { x, y }, d };
      }
    return best?.p ?? null;
  }

  // The boat's tile box when its top-left is at (x, y)
  function boatBox(b: PlacedItem, x = b.x, y = b.y) {
    const { wT, hT } = spriteTiles(b.sprite, b.scale, b.rotation);
    return { x0: Math.round(x), y0: Math.round(y), x1: Math.round(x) + wT - 1, y1: Math.round(y) + hT - 1, wT, hT };
  }
  // Is every tile of the boat over open water (never on the drawn sand)?
  function boatFloats(b: PlacedItem, x: number, y: number) {
    const bb = boatBox(b, x, y);
    for (let ty = bb.y0; ty <= bb.y1; ty++)
      for (let tx = bb.x0; tx <= bb.x1; tx++) if (!isOpenWater(tx, ty)) return false;
    // (nor over a pier)
    return !pierHitsRect(entsRef.current, { x0: bb.x0 * TILE_CH, y0: bb.y0 * TILE_LN, x1: (bb.x1 + 1) * TILE_CH, y1: (bb.y1 + 1) * TILE_LN });
  }
  // The nearest spot to `near` where the whole boat floats
  function boatSpotNear(b: PlacedItem, near: Pt): Pt {
    for (let r = 0; r <= 16; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const c = { x: Math.round(near.x) + dx, y: Math.round(near.y) + dy };
          if (boatFloats(b, c.x, c.y)) return c;
        }
    return near;
  }
  // Is a w×h footprint at (x, y) all on land, or its feet on a pier?
  function onLand(x: number, y: number, w: number, h: number) {
    if (feetOnDeck(x, y, w, h)) return true;
    for (let ty = Math.round(y); ty < Math.round(y) + h; ty++) for (let tx = Math.round(x); tx < Math.round(x) + w; tx++) if (isOpenWater(tx, ty)) return false;
    return true;
  }

  // The trip from where boat `b` lies to the shop island: the ring around the
  // home island as the fallback, and wherever possible a route on which every
  // tile of the boat stays on open water the whole way. The route is for the
  // boat's centre (so all of it stays off the land); the boat itself is drawn
  // from its top-left corner, so the path is in top-left spots.
  function questShopRoute(b: PlacedItem, warn = true) {
    const shop = entsRef.current.find((e) => e.kind === 'shop');
    const shopT = shop ? spriteTiles(shop.sprite, shop.scale) : { wT: 8, hT: 6 };
    const shopAt = shop ? { x: shop.x + shopT.wT / 2, y: shop.y + shopT.hT / 2 } : { x: 105, y: 22 };
    const pb = boatBox(b);
    const half = { x: pb.wT / 2, y: pb.hT / 2 };
    const route = seaRoute({ x: b.x + half.x, y: b.y + half.y }, shopAt, Math.max(half.x, half.y));
    // the landing marker (a beach tile): go ashore there, the boat stopping
    // in the nearest water off it, rather than on whatever coast faces home
    const lm = getMarkerPosition(MARKER_SHOP_LANDING);
    if (lm.found) {
      const land = { x: lm.x!, y: lm.y! };
      let water: Pt | null = null;
      // on a pier: off its end, the one out in open water
      const at = { x: (land.x + 0.5) * TILE_CH, y: (land.y + 0.5) * TILE_LN };
      const pier = piersOf(entsRef.current).find(({ deck: d }) => at.x > d.x0 && at.x < d.x1 && at.y > d.y0 && at.y < d.y1);
      if (pier) {
        const b = { x0: pier.bounds.x0 / TILE_CH, x1: pier.bounds.x1 / TILE_CH, y0: pier.bounds.y0 / TILE_LN, y1: pier.bounds.y1 / TILE_LN };
        const mid = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
        const ends: { edge: Pt; dock: Pt }[] =
          pier.deck.x1 - pier.deck.x0 > (pier.deck.y1 - pier.deck.y0) * (TILE_CH / TILE_LN)
            ? [
                { edge: { x: b.x0 - 1.5, y: mid.y }, dock: { x: b.x0 - half.x, y: mid.y } },
                { edge: { x: b.x1 + 1.5, y: mid.y }, dock: { x: b.x1 + half.x, y: mid.y } },
              ]
            : [
                { edge: { x: mid.x, y: b.y1 + 1.5 }, dock: { x: mid.x, y: b.y1 + half.y } },
                { edge: { x: mid.x, y: b.y0 - 1.5 }, dock: { x: mid.x, y: b.y0 - half.y } },
              ];
        water = ends.find(({ edge }) => isOpenWater(Math.floor(edge.x), Math.floor(edge.y)))?.dock ?? null;
      }
      for (let r = 1; r <= 8 && !water; r++)
        for (let dy = -r; dy <= r && !water; dy++)
          for (let dx = -r; dx <= r && !water; dx++)
            if (Math.max(Math.abs(dx), Math.abs(dy)) === r && isOpenWater(land.x + dx, land.y + dy)) water = { x: land.x + dx, y: land.y + dy };
      if (water) {
        route.land = land;
        route.dock = water;
      }
    }
    route.path = route.path.map((pt) => ({ x: pt.x - half.x, y: pt.y - half.y }));
    route.path[0] = { x: b.x, y: b.y };
    // the boat stops where all of it floats, right off the shop island's shore
    const goal = boatSpotNear(b, { x: route.dock.x - half.x, y: route.dock.y - half.y });
    route.path[route.path.length - 1] = goal;
    const sure = boatRoute(route.path[0], goal, pb.wT, pb.hT, (x, y) => boatFloats(b, x, y));
    if (sure) route.path = sure;
    else if (warn) console.warn('[quest] no all-water route for the boat; sailing the ring', route.path[0], goal);
    return { ...route, goal };
  }

  // The walk of a w×h footprint from `from` to `to` round whatever stands in
  // the way (the player's own free tiles, the feet lined up): its corners.
  // Straight there when no way is found.
  function wayRound(from: Pt, to: Pt, w: number, h: number): Pt[] {
    const dx = Math.floor((w - PLAYER_T.wT) / 2), dy = h - PLAYER_T.hT;
    const foot = (q: Pt) => ({ x: Math.round(q.x) + dx, y: Math.round(q.y) + dy });
    const steps = walkPath(foot(to), 'cat', foot(from), Math.max(MAP_W, MAP_H));
    if (!steps) return [to];
    const turns = steps.filter((q, i) => {
      const a = steps[i - 1], b = steps[i + 1];
      return !!a && !!b && (b.x - q.x !== q.x - a.x || b.y - q.y !== q.y - a.y);
    });
    return [...turns.map((q) => ({ x: q.x - dx, y: q.y - dy })), to];
  }
  async function questMitchyWay(to: Pt, catT: { wT: number; hT: number }) {
    for (const q of wayRound(mitchyPosRef.current ?? to, to, catT.wT, catT.hT)) await tweenMitchyTo(q, WALK_SPEED_MITCHY);
  }
  async function questPlayerWay(to: Pt) {
    for (const q of wayRound(playerRef.current, to, PLAYER_T.wT, PLAYER_T.hT)) await questWalkPlayer(q, WALK_SPEED_PLAYER);
  }

  // Cinematics B and C: board, sail to the shop island, Mitchy jumps ashore
  // first, then the player; Mitchy walks ahead to the shop (on the player's
  // right) and the player follows; Mitchy's line. Identical for both
  // conditions apart from her (equally long) line.
  async function questTravel(placed: PlacedItem) {
    if (questBusyRef.current) return;
    questBusyRef.current = true;
    const q = questRef.current!;
    setModal(null);
    setCinematic('quest');
    setQuestHidden(true);
    if (q.part === 'q1') {
      setQuestComplete(QUESTLINE_1.done);
      await sleep(QUEST_DONE_MS);
      setQuestComplete(null);
    }
    unequip();
    await letterboxIn();
    const route = questShopRoute(placed);
    const shop = entsRef.current.find((e) => e.kind === 'shop');
    const shopT = shop ? spriteTiles(shop.sprite, shop.scale) : { wT: 8, hT: 6 };
    const cat = entsRef.current.find((e) => e.id === 'cat');
    const catT = cat ? spriteTiles(cat.sprite, cat.scale) : { wT: 4, hT: 4 };
    // board, Mitchy first: each walks to the very edge of the shore nearest
    // their landing marker on the ship (shipSeats.ts, set in the editor),
    // jumps onto it, then walks on deck to their final marker
    const startB = boatBox(placed);
    const seats = seatsFor(placed.refId);
    const seatAt = (k: SeatKey, t: { wT: number; hT: number }): Pt | null => {
      const st = seats[k];
      if (!st) return null;
      const fx = placed.refMirror ? 1 - st.x : st.x;
      // the marker is the feet: the character's top-left from there
      return { x: placed.x + fx * startB.wT - t.wT / 2, y: placed.y + st.y * startB.hT - t.hT };
    };
    const mitchyLand = seatAt('mitchyLand', catT) ?? { x: startB.x0 + Math.max(1.5, startB.wT - 1.5), y: startB.y0 };
    const playerLand = seatAt('playerLand', PLAYER_T) ?? { x: startB.x0, y: startB.y0 };
    const mitchyFinal = seatAt('mitchyFinal', catT) ?? mitchyLand;
    const playerFinal = seatAt('playerFinal', PLAYER_T) ?? playerLand;
    const mShore = shoreEdgeNear(mitchyLand, catT.wT, catT.hT, false);
    if (mShore) await questMitchyWay(mShore, catT);
    await mitchyJumpTo(mitchyLand);
    if (mitchyFinal !== mitchyLand) await tweenMitchyTo(mitchyFinal, WALK_SPEED_MITCHY * 0.8);
    const pShore = shoreEdgeNear(playerLand, PLAYER_T.wT, PLAYER_T.hT, true);
    if (pShore) await questPlayerWay(pShore);
    await playerJumpTo(playerLand, true);
    if (playerFinal !== playerLand) await questGlidePlayer(playerFinal, WALK_SPEED_PLAYER * 0.8);
    await sleep(300);
    await questSail(placed.id, route.path, QUEST_SAIL_SPEED, true, {
      p: { x: playerFinal.x - placed.x, y: playerFinal.y - placed.y },
      m: { x: mitchyFinal.x - placed.x, y: mitchyFinal.y - placed.y },
    });
    // disembark: both jump from the boat straight onto the land, Mitchy first
    const landP = landingSpotNear(route.land.x, route.land.y) ?? route.land;
    const landM =
      [PLAYER_T.wT + 1, -catT.wT - 1, PLAYER_T.wT + 3, 0]
        .map((dx) => ({ x: landP.x + dx, y: landP.y + PLAYER_T.hT - catT.hT }))
        .find((m) => onLand(m.x, m.y, catT.wT, catT.hT)) ?? { x: landP.x + 2, y: landP.y };
    await mitchyJumpTo(landM);
    await sleep(150);
    await playerJumpTo(landP);
    // up to the shop: Mitchy first, the player behind her on her trail, then
    // a step up-left to stand on her left with a tile between them
    const mStand = shop
      ? { x: Math.round(shop.x + shopT.wT / 2 - catT.wT / 2) + 2, y: Math.round(shop.y + shopT.hT) + 1 }
      : landM;
    // both on free ground: where a cliff or stairs begin right in front of the
    // shop, closer to it
    const free = (x: number) => !blocked(x, mStand.y + catT.hT - PLAYER_T.hT, 'cat');
    for (let i = 0; shop && i < 4 && !(free(mStand.x) && free(mStand.x - PLAYER_T.wT - 1)); i++) mStand.y--;
    const behind = { x: Math.round(mStand.x + catT.wT / 2 - PLAYER_T.wT / 2), y: mStand.y + catT.hT + 1 };
    const beside = { x: mStand.x - PLAYER_T.wT - 1, y: mStand.y + catT.hT - PLAYER_T.hT };
    let mDone = false;
    await Promise.all([
      questMitchyWay(mStand, catT).then(() => (mDone = true)),
      (async () => {
        await sleep(600);
        await questFollowMitchy(() => mDone, catT);
        // (not where that is down a cliff)
        if (free(mStand.x) && !blocked(behind.x, behind.y, 'cat')) await questPlayerWay(behind);
      })(),
    ]);
    await sleep(200);
    await questPlayerWay(beside);

    await questSay([q.part === 'q1' ? QL.arrive1 : QL.arrive2]);
    setDialogue(null);
    // the first trip ends NEW BEGINNINGS
    if (q.part === 'q1') {
      setQuestHidden(true);
      setQuestComplete(QUESTLINE_1.done);
      await sleep(QUEST_DONE_MS);
      setQuestComplete(null);
    }
    // Mitchy's housewarming gift: a seed, picked by its hint
    const seedKind = await questGiftSeed(q.part === 'q1');
    if (shop) await tweenMitchyTo({ x: mStand.x + 1, y: Math.min(mStand.y, Math.round(shop.y + shopT.hT)) }, WALK_SPEED_MITCHY);
    await letterboxOut();
    // the boat waits at the shore; from now on the player sails it themselves
    const boat: QuestBoat = { id: placed.id };
    const cur = questRef.current!;
    setQuest(
      cur.part === 'q1'
        ? { ...cur, part: 'q2', step: 0, boat, seedKind }
        : { ...(advance(cur) ?? cur), boat, seedKind },
    );
    setCinematic(null);
    setQuestHidden(false);
    questBusyRef.current = false;
  }

  // The housewarming gift at the shop: two seeds named only by a hint
  // (SEED_CHOICES); the one picked goes into the bag.
  async function questGiftSeed(first: boolean): Promise<SeedKind> {
    setDialogue({ speaker: PART_C_SPEAKER, text: first ? QL.giftOffer : QL.giftOfferAgain, choices: SEED_CHOICES.map((c) => c.option) });
    const i = await waitForDialogueChoice();
    const pick = SEED_CHOICES[i] ?? SEED_CHOICES[0];
    await questSay([QL.giftThanks]);
    setDialogue(null);
    setInv((v) => ({ ...v, seed: v.seed + 1 }));
    showToast(`${pick.name} added to the inventory.`);
    return pick.kind;
  }

  // Outside the cinematics the player sails the boat themselves: click it →
  // Board (a hop on), WASD over the water (blocked() keeps the boat off
  // land), click the shore close by → "Disembark ship?" → onto the land.
  const [hopEm, setHopEm] = useState(0); // the player's jump on and off the boat
  function playerHop(): Promise<void> {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / 420);
        setHopEm(Math.sin(Math.PI * k) * 1.6);
        if (k < 1) requestAnimationFrame(tick);
        else {
          setHopEm(0);
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });
  }
  const riding = !!quest?.riding && !!quest.boat;
  const ridingRef = useRef(riding);
  ridingRef.current = riding;
  const rideBoat = riding ? placedItems.find((p) => p.id === quest!.boat!.id) ?? null : null;
  const rideBoatT = rideBoat ? spriteTiles(rideBoat.sprite, rideBoat.scale, rideBoat.rotation) : { wT: 0, hT: 0 };

  // The boats on the water as they are drawn right now (the sailed one glides
  // with the player), for the water round their hulls (waterRipples.ts)
  const floatingBoats = useCallback((): Hull[] => {
    const out: Hull[] = [];
    for (const p of placedItemsRef.current) {
      const { wT, hT } = spriteTiles(p.sprite, p.scale, p.rotation);
      let { x, y } = p;
      if (ridingRef.current && p.id === questRef.current?.boat?.id) {
        const a = stepAnimRef.current;
        const k = a.durMs > 0 ? Math.min(1, (performance.now() - a.t0) / a.durMs) : 1;
        x = a.fromX + (a.toX - a.fromX) * k + Math.round(PLAYER_T.wT / 2 - wT / 2);
        y = a.fromY + (a.toY - a.fromY) * k + Math.round(PLAYER_T.hT / 2 - hT / 2);
      } else if (p.rotation || !isOpenWater(Math.floor(x + wT / 2), Math.floor(y + hT / 2))) continue;
      out.push({ id: p.id, x: x * TILE_CH, y: y * TILE_LN, scale: p.scale ?? 1, sprite: p.sprite, bg: p.bg });
    }
    return out;
  }, []);
  const piers = useMemo(() => piersOf(ents), [ents]);
  const rigNudge = playerNudge(player.x, player.y);

  // Put back in inventory: the boat leaves the water
  function questStowBoat(id: string) {
    const q = questRef.current;
    if (!q || q.riding) return;
    pickupPlaced(id);
    setQuest({ ...q, boat: undefined });
  }

  // Place it on the water (outside the boat objective): the nearest open
  // water within reach of the player, and it's the sailing boat again
  function questDropBoat(owned: OwnedItem) {
    const q = questRef.current;
    if (!q) return;
    const p = playerRef.current;
    let at: Pt | null = null;
    for (let r = 1; r <= 10 && !at; r++)
      for (let dy = -r; dy <= r && !at; dy++)
        for (let dx = -r; dx <= r && !at; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; // the ring at distance r
          const x = p.x + dx;
          const y = p.y + dy;
          const me = { ...p, w: PLAYER_T.wT, h: PLAYER_T.hT };
          if (waterPlacementFits({ x, y, sprite: owned.sprite, scale: owned.scale, rotation: 0 }, entsRef.current, me, BOARD_REACH))
            at = { x, y };
        }
    if (!at) {
      setModal(null);
      showToast('Find an open spot by the shore.');
      return;
    }
    const placed = ownedToPlaced(owned, at.x, at.y, 0, `placed-${Date.now()}-boat`);
    setBag((b) => b.filter((x) => x.ownedId !== owned.ownedId));
    if (equippedRef.current?.ownedId === owned.ownedId) unequip();
    setPlacedItems((ps) => [...ps, placed]);
    setModal(null);
    setQuest({ ...q, boat: { id: placed.id } });
    showToast(`${owned.name} is ready to sail.`);
  }

  async function questBoard(id: string) {
    const q = questRef.current;
    const b = placedItemsRef.current.find((p) => p.id === id);
    if (!q || !b || q.riding || questBusyRef.current) return;
    const { wT, hT } = spriteTiles(b.sprite, b.scale, b.rotation);
    // from the player's footprint to the boat's nearest edge
    const gx = Math.max(b.x - (player.x + PLAYER_T.wT - 1), 0, player.x - (b.x + wT - 1));
    const gy = Math.max(b.y - (player.y + PLAYER_T.hT - 1), 0, player.y - (b.y + hT - 1));
    if (Math.hypot(gx, gy) > BOARD_REACH) {
      showToast('Move closer to the boat.');
      return;
    }
    questBusyRef.current = true;
    setCinematic('quest');
    // jump into the middle of the boat (where it carries the player)
    const to = { x: Math.round(b.x + wT / 2 - PLAYER_T.wT / 2), y: Math.round(b.y + hT / 2 - PLAYER_T.hT / 2) };
    await playerJumpTo(to);
    setQuest({ ...questRef.current!, riding: true, boat: { id } });
    setCinematic(null);
    questBusyRef.current = false;
  }

  // While sailing, the boat sits centred under the player: its tile box for
  // a player at (px, py)
  function sailingBoatBox(px: number, py: number) {
    const b = placedItemsRef.current.find((it) => it.id === questRef.current?.boat?.id);
    if (!b) return null;
    const { wT, hT } = spriteTiles(b.sprite, b.scale, b.rotation);
    const x0 = Math.round(px + PLAYER_T.wT / 2 - wT / 2);
    const y0 = Math.round(py + PLAYER_T.hT / 2 - hT / 2);
    return { b, x0, y0, x1: x0 + wT - 1, y1: y0 + hT - 1 };
  }

  // a click on the world while sailing: the shore (sand included) within
  // reach of the boat asks to land
  function questShoreClick(clientX: number, clientY: number) {
    const t = screenToTile(clientX, clientY, fieldRef.current, camRef.current);
    if (!t || (isOpenWater(t.x, t.y) && !onDeck(t.x, t.y))) return;
    const p = playerRef.current;
    const box = sailingBoatBox(p.x, p.y) ?? { x0: p.x, y0: p.y, x1: p.x + PLAYER_T.wT - 1, y1: p.y + PLAYER_T.hT - 1 };
    const dx = Math.max(box.x0 - t.x, 0, t.x - box.x1);
    const dy = Math.max(box.y0 - t.y, 0, t.y - box.y1);
    if (Math.hypot(dx, dy) > (onDeck(t.x, t.y) ? DECK_REACH : LAND_REACH)) {
      showToast(QL.landFar);
      return;
    }
    setModal({ t: 'land', x: t.x, y: t.y, sel: 0 });
  }

  // the nearest free land spot for the player around a shore tile (null: no room)
  function landingSpotNear(x: number, y: number): Pt | null {
    for (let r = 0; r <= 4; r++)
      for (let oy = -r; oy <= r; oy++)
        for (let ox = -r; ox <= r; ox++) {
          if (Math.max(Math.abs(ox), Math.abs(oy)) !== r) continue;
          const nx = x + ox - Math.floor(PLAYER_T.wT / 2);
          const ny = y + oy - (PLAYER_T.hT - 1);
          if (!blocked(nx, ny, undefined, true)) return { x: nx, y: ny };
        }
    return null;
  }

  // Go ashore at (x, y): the player walks to the boat's edge facing the
  // shore and jumps off; the boat stays on the water where it is
  async function questLand(x: number, y: number) {
    const q = questRef.current;
    if (!q?.riding || !q.boat) return;
    setModal(null);
    const spot = landingSpotNear(x, y);
    if (!spot) {
      showToast('No room to land here. Try another spot.');
      return;
    }
    questBusyRef.current = true;
    setCinematic('quest');
    // the boat stays where it carried the player
    const p = playerRef.current;
    const box = sailingBoatBox(p.x, p.y);
    let boat: PlacedItem | null = null;
    if (box) {
      boat = { ...box.b, x: box.x0, y: box.y0 };
      setPlacedItems((ps) => ps.map((it) => (it.id === boat!.id ? boat! : it)));
      placedItemsRef.current = placedItemsRef.current.map((it) => (it.id === boat!.id ? boat! : it));
    }
    setQuest({ ...questRef.current!, riding: false });
    // straight from the boat onto the land
    await playerJumpTo(spot);
    setCinematic(null);
    questBusyRef.current = false;
  }

  // The pond: fills the watering tool in hand
  function fillAtPond() {
    const tool = equippedRef.current;
    if (tool?.tool !== 'water') {
      showToast('Equip a watering tool first.');
      return;
    }
    const pond = nearestPond();
    if (!pond || pond.gap > POND_REACH) {
      showToast('Move closer to the pond.');
      return;
    }
    const q = questRef.current;
    if (q && q.waterTool === tool.ownedId) {
      // the quest's tool keeps track of its water
      if (q.filled) {
        showToast('Your watering tool is already full.');
        return;
      }
      setQuest({ ...q, filled: true });
      showToast(`${tool.name} filled with water.`);
      questDone('fill', { filled: true });
      return;
    }
    showToast(`${tool.name} filled with water.`);
  }

  // "I'm done." while reporting back: Mitchy's line, QUEST COMPLETE, then the
  // rating questions. One after the other, never at the same time.
  async function questReportDone() {
    if (questBusyRef.current) return;
    questBusyRef.current = true;
    setModal(null);
    setBubble(null);
    setCinematic('quest');
    await letterboxIn();
    await questSay([QL.doneReply]);
    setDialogue(null);
    await letterboxOut();
    const q = questRef.current!;
    setQuestHidden(true);
    setQuestComplete(questlineOf(q.part)!.done);
    await sleep(QUEST_DONE_MS);
    setQuestComplete(null);
    setQuest({ ...q, part: q.part === 'q2' ? 'rate1' : 'rate2', step: 0 });
    setQuestHidden(false);
    setCinematic(null);
    questBusyRef.current = false;
  }

  // One rating record per condition, updated after every answer
  const ratingRef = useRef<{ id: string; answers: Record<string, number | null> } | null>(null);
  function questRate(qid: string, value: number | null) {
    const q = questRef.current;
    const cond = q ? condOf(q.part) : null;
    if (!cond) return;
    if (!ratingRef.current) ratingRef.current = { id: newFeedbackId(), answers: {} };
    const r = ratingRef.current;
    r.answers[qid] = value;
    sendFeedback({
      v: 1,
      id: r.id,
      at: Date.now(),
      player: playerId(),
      session: SESSION,
      link: window.location.pathname,
      prompt: '',
      name: '',
      kind: '',
      adjusted: false,
      vote: null,
      reasons: [],
      positive: [],
      tags: [],
      clarify: null,
      comment: '',
      applied: {},
      answers: null,
      scope: null,
      sprite: { lines: [] },
      cond,
      rating: { ...r.answers },
    });
  }

  // Continue → the black test-transition screen (Mitchy and the player are
  // moved to their second-part spots underneath it)
  // A black "saving" screen comes first: underneath it the world is set up
  // for the second part and that state is saved on this device, then the
  // transition screen shows.
  async function questToTransition() {
    if (saveScreen) return;
    ratingRef.current = null;
    const q = questRef.current!;
    const t0 = performance.now();
    setSaveScreen('saving');
    await sleep(300); // the screen is black before anything moves
    setQuest({ ...q, part: 'transition', step: 0, riding: false });
    if (q.snapshot) questPlaceForSecond(q.snapshot);
    await sleep(120); // let the new state render, so the save holds it
    const ok = saveNow();
    await sleep(Math.max(0, SAVE_SCREEN_MS - (performance.now() - t0)));
    if (ok) {
      setSaveScreen('saved');
      await sleep(700);
    }
    setSaveScreen(null);
  }

  // Condition 2's starting spot: Mitchy where she stood for the hand-over (at
  // the shore), the player right in front of her. Done as soon as the black
  // transition screen covers the world, so nothing visibly jumps.
  function questPlaceForSecond(s: QuestSnapshot) {
    // Mitchy waits where she stood for the hand-over (at the shore), and the
    // player starts right in front of her, ready to craft the boat again
    const cat = STRUCT_ENTS.find((e) => e.id === 'cat')!;
    const m = s.mitchyPos ?? { x: cat.x, y: cat.y };
    const ct = spriteTiles(cat.sprite, cat.scale);
    const front = { x: Math.round(m.x + ct.wT / 2 - PLAYER_T.wT / 2), y: Math.round(m.y + ct.hT) };
    let start = s.player;
    search: for (let r = 0; r <= 4; r++)
      for (const [dx, dy] of [[0, r], [-r, r], [r, r], [-r, 0], [r, 0], [0, -r]] as const) {
        const c = { x: front.x + dx, y: front.y + dy };
        if (!blocked(c.x, c.y, 'cat')) {
          start = c;
          break search;
        }
      }
    // a teleport: the walk interpolation starts and ends on the new spot
    stepAnimRef.current = { fromX: start.x, fromY: start.y, toX: start.x, toY: start.y, t0: performance.now(), durMs: 0 };
    playerRef.current = start;
    setPlayer(start);
    recentre();
    mitchyPosRef.current = s.mitchyPos ?? null;
    setMitchyPos(s.mitchyPos ?? null);
  }


  // Begin second part: the controlled starting state of condition 2, right
  // before crafting the water vehicle (no intro, no early tutorial, no
  // hand-over), with one crafting token and nothing carried over.
  function questBeginSecond() {
    const q = questRef.current;
    const s = q?.snapshot;
    if (!q || !s) return;
    const token: OwnedItem = { ...universalToken(hourSeed), ownedId: `own-${Date.now()}-quest2` };
    questPlaceForSecond(s);
    setInv(s.inv);
    setMoney(s.money);
    setStorages(s.storages);
    setBag([...s.bag, token]);
    setRemoved(new Set(s.removedIds));
    // palms stay as part 1 left them (bare stays bare), and the dates shaken
    // off them go: `removed` is back at the snapshot, so a date picked up
    // after it would otherwise lie on the ground again
    setShaken((cur) => new Set([...s.shaken, ...cur]));
    setDynamicEnts((es) => es.filter((e) => e.kind !== 'date'));
    setCrops(s.plantedCrops);
    setPlacedItems(s.placed ?? []);
    mitchyPosRef.current = s.mitchyPos ?? null;
    setMitchyPos(s.mitchyPos ?? null);
    setEquipped(null);
    setPetPos(null);
    setTokenBuys({ day: daySeedOf(wt), n: 0 });
    resetPrefs(); // the post-reflection panel's preferences start empty
    setModal(null);
    setQuest({ part: 'c2', step: 0, gathered: q.gathered, snapshot: s });
  }

  // DEV-only test hooks for the quest flow (an automated run can't walk
  // the island): each one calls the same function a click would.
  const questTestRef = useRef<Record<string, (...a: never[]) => unknown>>({});
  if (import.meta.env.DEV) {
    questTestRef.current = {
      state: () => ({ quest: questRef.current, inv, money, bag: bag.map((o) => `${o.name}|${o.kind}|${o.ownedId}`), cinematic, crops: crops.map((c) => `${c.name}:${c.stage}${c.dormant ? ':dormant' : ''}${c.fill !== undefined ? ':' + waterLevel(c, worldTime(timeCfgRef.current)).bar.toFixed(2) + '/' + waterLevel(c, worldTime(timeCfgRef.current)).drop.toFixed(2) : ''}`), player, mitchyPos, equipped: equipped?.name ?? null, placed: placedItems.map((p) => `${p.name}@${p.x.toFixed(1)},${p.y.toFixed(1)}`) }),
      collect: () => {
        const e = ents.find((x) => !removed.has(x.id) && (COLLECT_AS[x.kind] || ITEM_TYPES.includes(x.kind as ItemType)));
        if (e) collect(e);
        return e?.kind;
      },
      store: () => {
        const it = ITEM_TYPES.find((t) => inv[t] > 0);
        if (it) storeItem(0, it);
      },
      talk: () => interactActions.openDialog(),
      teleport: (x: number, y: number) => {
        playerRef.current = { x, y };
        setPlayer({ x, y });
      },
      // (tests) is the player blocked at this spot (a headless browser moves no keys)
      blocked: (x: number, y: number) => blocked(x, y),
      // (tests) the steps on foot from one tile to another (null: no way)
      way: (from: Pt, to: Pt) => walkPath(to, 'cat', from, Math.max(MAP_W, MAP_H))?.length ?? null,
      // (tests) what [F] offers at the boat, and landing there
      boat: () => boatPrompt,
      // (tests) where the shoes stand off the player's tile (ch, lines)
      foot: () => ({ ...playerRef.current, off: playerNudge(playerRef.current.x, playerRef.current.y) }),
      place: (ownedId: string) => {
        const o = bag.find((b) => b.ownedId === ownedId);
        if (o) startPlacement(o);
      },
      ghost: (x: number, y: number) => setPlacing((g) => (g ? { ...g, x, y } : g)),
      pond: () => fillAtPond(),
      plantSeed: () => plantBase('seed'),
      // (tests) the garden bed's spots, and the free one [F] would plant into
      slots: () => plot.slots,
      bed: () => bedPrompt?.slot ?? null,
      setPart: (part: QuestState['part']) => questRef.current && setQuest({ ...questRef.current, part, step: 0 }),
      // (tests) jump to a step, run its hint, and what the hint did
      setStep: (part: QuestState['part'], step: number) => questRef.current && setQuest({ ...questRef.current, part, step }),
      hint: () => runHint(),
      hintState: () => ({ pan, marks: hintMarks, card: hintCard, toast }),
      equip: (ownedId: string) => {
        const o = bag.find((b) => b.ownedId === ownedId);
        if (o) equipOwned(o);
      },
      // (tests) put an item in the bag
      give: (item: OwnedItem) => setBag((b) => [...b, item]),
      // (tests) an extra entity in the world (not saved), and what the [F]
      // prompt offers right now
      addEnt: (e: Ent) => setDynamicEnts((es) => [...es, e]),
      prompt: () => {
        const t = promptTarget?.ref;
        return t ? (describeInteraction(t, interactCtx)?.action ?? null) : null;
      },
      sitting: () => sittingRef.current?.id ?? null,
      // (tests) plant one of Mitchy's gift seeds, and harvest one bed slot
      plantGift: (kind: 'strawberry' | 'pumpkin') => {
        const slot = freeSlot();
        if (slot >= 0) setCrops((cs) => [...cs, seedCrop(slot, ITEM_SPRITES[kind], wt, kind)]);
      },
      harvestSlot: (slot: number) => harvestCrop(slot),
      water: () => waterCrops(),
      harvest: () => {
        const c = crops.find((x) => x.id === questRef.current?.seedCrop);
        if (c) harvestCrop(c.slot);
      },
      shopSell: (it: ItemType) => setModal({ ...(FRESH_SHOP as Extract<Modal, { t: 'shop' }>), pick: it, amount: 1 }),
      sell: () => sellPick(),
      shopToken: () =>
        setModal({ ...(FRESH_SHOP as Extract<Modal, { t: 'shop' }>), tab: 'buy', confirm: universalToken(hourSeed) }),
      buy: () => buyConfirm(),
      openModal: (m: Modal) => setModal(m),
      board: () => questBoard(questRef.current?.boat?.id ?? ''),
      launch: (id?: string) => questLaunch(id ? (bag.find((x) => x.ownedId === id) ?? null) : lastCraftedRef.current),
      land: (x: number, y: number) => questLand(x, y),
      move: (dx: number, dy: number) => tryMove(dx, dy),
      shore: (x: number, y: number) => {
        const p = playerRef.current;
        return { player: p, water: isWater(x, y) };
      },
      waterNear: () => {
        // a free water spot within reach, for placing the boat
        for (let r = 2; r < 8; r++)
          for (let dy = -r; dy <= r; dy++)
            for (let dx = -r; dx <= r; dx++) {
              const x = player.x + dx;
              const y = player.y + dy;
              const o = bag.find((b) => b.equip?.float);
              if (o && waterPlacementFits({ x, y, sprite: o.sprite, scale: o.scale, rotation: 0 }, ents, player)) return { x, y };
            }
        return null;
      },
    };
  }
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __qt?: () => unknown }).__qt = () => questTestRef.current;
  }, []);

  // Extra crafting tokens granted on the dashboard (an emergency during an
  // online session): asked for every 20 s, each one lands in the bag
  const [bonusGiven, setBonusGiven] = useState(saved?.bonusGiven ?? 0);
  const bonusGivenRef = useRef(bonusGiven);
  useEffect(() => {
    if (!INVITE_KEY || !QUEST_ENABLED) return;
    const tick = async () => {
      const r = await refreshRun();
      // a participant id rewritten on the dashboard: from now on under it
      setTestSession((s) => studySession(s));
      const extra = (r?.bonusTokens ?? 0) - bonusGivenRef.current;
      if (!r || extra <= 0) return;
      bonusGivenRef.current = r.bonusTokens;
      setBonusGiven(r.bonusTokens);
      const tokens = Array.from({ length: extra }, (_, i): OwnedItem => ({ ...universalToken(hourSeedRef.current), ownedId: `own-${Date.now()}-bonus${i}` }));
      setBag((b) => [...b, ...tokens]);
      logEvent('session', { what: 'extra-token', count: extra });
      showToast(extra > 1 ? `${extra} extra crafting tokens from Mitchy!` : 'An extra crafting token from Mitchy!');
    };
    void tick();
    const iv = window.setInterval(() => void tick(), 20000);
    return () => window.clearInterval(iv);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (bonusGiven) saveNow();
  }, [bonusGiven]);

  // ---- the run log (quest/runlog.ts): where the player is, each finished
  // step with its time and hints, session moments ----
  // the run's clock survives reloads in the save
  const runClockRef = useRef(saved?.runClock ?? null);
  useEffect(() => {
    if (!QUEST_ENABLED) return;
    watchErrors();
    void flushRunLog();
  }, []);
  const stepKey = quest ? `${quest.part}:${quest.step}` : '';
  const prevStepRef = useRef<{ key: string; id: string | null; part: string } | null>(null);
  useEffect(() => {
    if (!QUEST_ENABLED || !quest) return;
    const obj = objectiveOf(quest);
    setRunWhere({ cond: condOf(quest.part) ?? undefined, part: quest.part, step: obj?.id });
    const now = Date.now();
    const clock = (runClockRef.current ??= { start: now, step: now, hints: 0 });
    const prev = prevStepRef.current;
    prevStepRef.current = { key: stepKey, id: obj?.id ?? null, part: quest.part };
    // the first look after a load: the step goes on, nothing finished
    if (!prev || prev.key === stepKey) return;
    if (prev.id) {
      logEvent('step', { step: prev.id, part: prev.part, ms: now - clock.step, sinceStart: now - clock.start, hints: clock.hints });
    }
    clock.step = now;
    clock.hints = 0;
  }, [stepKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // the quest starts as soon as the intro has finished
  useEffect(() => {
    if (QUEST_ENABLED && introDone && !questRef.current) setQuest(freshQuest());
  }, [introDone]); // eslint-disable-line react-hooks/exhaustive-deps
  // the intro was watched to the end: saved right away (every link), so a
  // reload never replays it; a reload before this point still does
  const introDoneAtMountRef = useRef(introDone);
  useEffect(() => {
    if (!introDone || introDoneAtMountRef.current) return;
    introDoneAtMountRef.current = true;
    saveNow();
  }, [introDone]);
  // a painted item (inventory → Paint → Save) is saved at once, like a quest
  // step: otherwise a reload brings back the last saved, unpainted look
  const [paintSaved, setPaintSaved] = useState(0);
  useEffect(() => {
    if (paintSaved) saveNow();
  }, [paintSaved]);
  const prevPartRef = useRef(quest?.part);
  // a user test shouldn't depend on remembering to save: every quest step
  // (and every first discovery) is written straight away
  useEffect(() => {
    // (a new part: the checkpoint below writes it)
    if (QUEST_ENABLED && quest && prevPartRef.current === quest.part) saveNow();
  }, [quest, discoveries]); // eslint-disable-line react-hooks/exhaustive-deps

  // Checkpoints: a new quest part (questline 1 -> 2, the ratings, the end) is
  // saved with a note at the top centre: Saving… while it is written, then
  // Progress saved. Nothing new to write or a failed save: no such note.
  // (Steps themselves save silently; the switch to the second crafting design
  // has its own black screen, questToTransition.)
  const [checkpoint, setCheckpoint] = useState<string | null>(null); // (/alt's chip)
  const checkpointSave = useRef<(() => void) | null>(null);
  useEffect(() => {
    const prev = prevPartRef.current;
    prevPartRef.current = quest?.part;
    if (!QUEST_ENABLED || !quest || prev === undefined || prev === quest.part) return;
    if (quest.part === 'transition') return void saveNow();
    if (JSON.stringify(snapRef.current()) === writtenRef.current) return;
    const say = (icon: 'load' | 'ok', title: string) =>
      NEW_DESIGN ? addNote({ id: 'checkpoint', icon, title, timed: icon === 'ok' }) : setCheckpoint(title);
    say('load', 'Saving…');
    let t = 0;
    const write = () => {
      window.clearTimeout(t);
      checkpointSave.current = null;
      if (saveNowRef.current()) {
        say('ok', 'Progress saved');
        t = window.setTimeout(() => setCheckpoint(null), CHECKPOINT_MS);
      } else {
        dropNote('checkpoint');
        setCheckpoint(null);
      }
    };
    checkpointSave.current = write;
    t = window.setTimeout(write, SAVE_INDICATOR_MS);
    return () => {
      window.clearTimeout(t);
      checkpointSave.current?.(); // (the next part came first)
    };
  }, [quest?.part]); // eslint-disable-line react-hooks/exhaustive-deps

  // The first time the player does one of the basics during the quests, a
  // toast says so (once each; saved, so a reload doesn't repeat it)
  function discover(id: DiscoveryId) {
    if (!QUEST_ENABLED || !questRef.current || discoveriesRef.current.includes(id)) return;
    discoveriesRef.current = [...discoveriesRef.current, id];
    setDiscoveries(discoveriesRef.current);
    if (NEW_DESIGN) addNote({ id, icon: 'star', title: DISCOVERIES[id].title, lines: [DISCOVERIES[id].sub] });
    else setDiscoveryQueue((q) => [...q, id]);
  }
  useEffect(() => {
    if (modal?.t === 'settings') discover('settings');
    if ((modal?.t === 'settings' && modal.page === 'controls') || (questOpen && questView === 'controls')) discover('controls');
    if (modal?.t === 'houseMenu') discover('home');
    // the companion hint's "!" on the shop goes once the shop is open
    if (modal?.t === 'shop') setHintMarks((m) => (m.includes('shop') ? m.filter((x) => x !== 'shop') : m));
    if (mapOpen) discover('map');
  }, [modal, mapOpen, questOpen, questView]); // eslint-disable-line react-hooks/exhaustive-deps
  // A run gets its participant id when its quests start (a new player, or
  // after New Game); it stays in the save, so a reload keeps it. Feedback
  // records are tagged with it (feedback/client.ts).
  const sessionAskedRef = useRef(false);
  useEffect(() => {
    // a personal link's run carries the registered id: a different one
    // (an older save) is replaced
    if (QUEST_ENABLED && testSession && studySession(testSession) !== testSession) return setTestSession(studySession(testSession));
    if (!QUEST_ENABLED || !quest || testSession || sessionAskedRef.current) return;
    sessionAskedRef.current = true;
    void requestTestSession().then((s) => setTestSession(s));
  }, [quest, testSession]);
  const sessionLoggedRef = useRef(false);
  useEffect(() => {
    setCurrentTestSession(testSession);
    if (QUEST_ENABLED && testSession && !sessionLoggedRef.current) {
      sessionLoggedRef.current = true;
      const r = currentRun();
      logEvent('session', {
        what: sessionAskedRef.current ? 'start' : 'resume',
        personal: !!INVITE_KEY,
        ...(r ? { expiresAt: r.expiresAt, crafts: r.crafts } : {}),
        screen: `${window.innerWidth}x${window.innerHeight}`,
        agent: navigator.userAgent.slice(0, 160),
      });
    }
    if (QUEST_ENABLED && testSession && questRef.current) saveNow();
  }, [testSession]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kicks off once IntroA (stages 1-14) has finished AND we're still "not
  // done" — on mount for a brand-new save (once introAActive flips false,
  // see the IntroA render below), and again whenever the DEV-only replay
  // console function resets introDone back to false. Scene markers are read
  // synchronously (sceneMarkers.json is a static import), so there's no
  // loading state to gate on. Gating on `introAActive` here is what makes
  // stage 15 wait for stage 14 to actually finish instead of auto-starting
  // underneath it — the one thing the old two-system split got wrong.
  useEffect(() => {
    // Part C is driven by talking to Mitchy, not by this mount effect
    if (introDone || introAActive || introStage !== 'partB') return;
    const ps = getMarkerPosition(MARKER_PLAYER_START);
    const ms = getMarkerPosition(MARKER_MITCHY_START);
    const me = getMarkerPosition(MARKER_MITCHY_EXIT);
    if (!ps.found || !ms.found || !me.found) {
      if (import.meta.env.DEV) {
        const missing = [
          !ps.found && MARKER_PLAYER_START,
          !ms.found && MARKER_MITCHY_START,
          !me.found && MARKER_MITCHY_EXIT,
        ].filter(Boolean);
        console.error(
          '[intro] missing scene marker(s), skipping the cinematic (never fabricating a fallback position):',
          missing,
        );
      }
      finishIntro(); // skip straight to normal gameplay, not a soft-lock
      return;
    }
    runIntro({
      playerStart: { x: ps.x!, y: ps.y! },
      mitchyStart: { x: ms.x!, y: ms.y! },
      mitchyExit: { x: me.x!, y: me.y! },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introDone, introAActive, introStage]);

  // DEV-only Skip Intro — see the render below for the actual button.
  // Stages 1-14 (IntroA): tell it to clean up its own timers and jump
  // straight to stage 15 via its onComplete callback; introDone is NOT
  // touched, exactly like natural completion of stage 14 wouldn't touch it
  // either. Stage 15 onward: flips skipCinematicRef so every await inside
  // the in-flight runIntro() resolves immediately (see sleep/
  // waitForDialogueAdvance/waitForDialogueChoice/waitForName/tweenMitchyTo
  // above), then nudges whichever single promise is CURRENTLY pending
  // (already-registered ref callbacks don't retroactively notice the flag
  // flip on their own) so the fast-forward actually starts — the rest of
  // runIntro() then runs its own normal completion path, just instantly,
  // ending in finishIntro() exactly like a natural finish.
  function skipIntro() {
    if (introAActive) {
      introARef.current?.skip();
      return;
    }
    if (introDone) return;
    if (isPartC(introStageRef.current)) {
      // Part C: fast-forward whatever conversation is open, then end the intro
      skipCinematicRef.current = true;
      dialogueAdvanceRef.current?.();
      dialogueChoiceRef.current?.(1);
      setModal(null);
      setDialogue(null);
      setCinematic(null);
      finishIntro();
      return;
    }
    skipCinematicRef.current = true;
    dialogueAdvanceRef.current?.();
    dialogueChoiceRef.current?.(1);
    nameEntryResolveRef.current?.(playerName || DEFAULT_PLAYER_NAME);
  }

  // Dev-only manual retrigger — a console function instead of an
  // on-screen button. The button used to sit visibly in the corner during
  // ordinary gameplay and turned out to be too easy to click by accident
  // (mistaken for part of the game), which is exactly what kept making the
  // intro "start itself" for real players testing normal gameplay. A
  // console-only function needs a deliberate devtools action, never an
  // accidental click. Usage: open devtools, run `__replayIntro()`. Replays
  // only stages 15-18 (the in-world Mitchy sequence) — matching what the
  // old `__replayIntroB()` did — since stages 1-14 have no in-world state
  // to rewind and are already fully covered by DEV Skip Intro / just
  // reloading with a cleared save.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __replayIntro?: () => void }).__replayIntro = () => {
      const markers = readIntroBMarkers();
      if (!markers) {
        console.error('[intro] __replayIntro(): a scene marker is missing, see MARKER_* in introPartB.ts');
        return;
      }
      setModal(null);
      setMapOpen(false);
      setDialogue(null);
      setNameEntryOpen(false);
      setMitchyPos(null);
      setPlayer(markers.playerStart);
      skipCinematicRef.current = false;
      setIntroAActive(false); // stages 1-14 aren't part of a manual replay
      // Optional automated-testing hook (not set by any normal gameplay
      // session): a caller may set window.__introBAuto = true just before
      // calling this, to make DialogueBox/NameEntryPanel auto-advance on a
      // timer instead of waiting for real clicks.
      setAutoAdvanceMode(!!(window as unknown as { __introBAuto?: boolean }).__introBAuto);
      setIntroStage('partB');
      setIntroDone(false);
    };
    return () => {
      delete (window as unknown as { __replayIntro?: () => void }).__replayIntro;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The companion follows the player's PATH, a fixed distance behind, from the
  // same rAF loop that moves the player and the camera (updatePet below): it
  // takes the player's route at the player's pace, walking or dashing, and its
  // shadow moves in the same frame. It keeps half a tile clear of the player on
  // every side, whatever its size (petClearDistance): walking right it trails on
  // the left, walking up below, walking down above the player's hat.
  const petPathRef = useRef<{ x: number; y: number }[]>([]); // the player's visual places, oldest first
  const petDRef = useRef(2); // the current distance behind (eased towards the target)
  const petLastRef = useRef<{ x: number; y: number } | null>(null);
  const petFlipRef = useRef(false);
  const petWrapRef = useRef<HTMLDivElement>(null);
  const petShadowRef = useRef<HTMLDivElement>(null);
  const petDimsRef = useRef({ petW: 1, petH: 1, small: false });
  const playerWT = (PLAYER_SCALE * Math.max(...character.sprite.map((l) => l.length))) / TILE_CH;
  const playerHT = (PLAYER_SCALE * character.sprite.length) / TILE_LN;
  if (equipped?.equip?.mode === 'pet') {
    const small = !!equipped.scale && equipped.scale < 0.4;
    const k = small ? equipped.scale! : 1;
    petDimsRef.current = {
      petW: (Math.max(1, ...equipped.sprite.map((l) => l.length)) * k) / TILE_CH,
      petH: (Math.max(1, equipped.sprite.length) * k) / TILE_LN,
      small,
    };
  }
  const playerWTRef = useRef(playerWT);
  playerWTRef.current = playerWT;
  const playerHTRef = useRef(playerHT);
  playerHTRef.current = playerHT;
  function resetPetPath() {
    petPathRef.current = [];
    petLastRef.current = null;
  }
  // walking right the companion is mirrored (it faces the way it goes); it keeps
  // that side until it moves left again
  const [petFlip, setPetFlip] = useState(false);
  function petClearDistance(path: { x: number; y: number }[], x: number, y: number) {
    const { petW, petH, small } = petDimsRef.current;
    const pw = playerWTRef.current;
    const ph = playerHTRef.current;
    const gap = 0.5 - 1e-6;
    // a small pet stands on the player's foot row, a big one hangs from its top row
    const offY = small ? ph - petH : 0;
    const clear = (px: number, py: number) =>
      px + petW + gap <= x || px >= x + pw + gap || py + offY + petH + gap <= y || py + offY >= y + ph + gap;
    let len = 0;
    for (let i = path.length - 1; i > 0; i--) {
      const a = path[i], b = path[i - 1];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (clear(b.x, b.y)) {
        // where on this segment it becomes clear
        let lo = 0, hi = 1;
        for (let n = 0; n < 12; n++) {
          const t = (lo + hi) / 2;
          if (clear(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) hi = t;
          else lo = t;
        }
        return len + seg * hi;
      }
      len += seg;
    }
    return len;
  }
  function updatePet(visX: number, visY: number, dt: number, force = false) {
    const eq = equippedRef.current;
    if (!eq || eq.equip?.mode !== 'pet') return;
    const { petW, small } = petDimsRef.current;
    const path = petPathRef.current;
    const last = path[path.length - 1];
    const moved = last ? Math.hypot(visX - last.x, visY - last.y) : Infinity;
    if (moved > 3) {
      // a start or a jump (boat, scene, load): beside the player, on its left
      petPathRef.current = [{ x: visX - petW - 0.5, y: visY }, { x: visX, y: visY }];
      petDRef.current = petW + 0.5;
    } else if (moved > 0.02) {
      path.push({ x: visX, y: visY });
      // the nearest place back along the path where the two don't overlap. The
      // companion waits while that lies behind it (it never walks backwards)
      // and catches up smoothly when it lies ahead.
      const target = petClearDistance(path, visX, visY);
      const d = petDRef.current;
      petDRef.current = d < target ? Math.min(d + moved, target) : target + (d - target) * Math.exp(-dt * 8);
      // keep about 30 tiles of path
      let len = 0;
      for (let i = path.length - 1; i > 0; i--) {
        len += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
        if (len > 30) {
          path.splice(0, i - 1);
          break;
        }
      }
    }
    // the point D back along the path from the player
    const pts = petPathRef.current;
    let left = petDRef.current;
    let px = pts[0].x, py = pts[0].y;
    let cx = visX, cy = visY;
    for (let i = pts.length - 1; i >= 0; i--) {
      const seg = Math.hypot(cx - pts[i].x, cy - pts[i].y);
      if (seg >= left) {
        const t = seg ? left / seg : 0;
        px = cx + (pts[i].x - cx) * t;
        py = cy + (pts[i].y - cy) * t;
        break;
      }
      left -= seg;
      cx = pts[i].x;
      cy = pts[i].y;
    }
    // facing from its own movement
    const prev = petLastRef.current;
    if (prev && Math.abs(px - prev.x) > 0.004) {
      const f = px > prev.x;
      if (f !== petFlipRef.current) {
        petFlipRef.current = f;
        setPetFlip(f);
      }
    }
    petLastRef.current = { x: px, y: py };
    const tf = `translate3d(${px * TILE_CH}ch, ${py * TILE_LN}em, 0)`;
    setMotion(petWrapRef.current, tf, force);
    setMotion(petShadowRef.current, tf, force);
    if (petWrapRef.current) petWrapRef.current.style.zIndex = String(Math.floor(py) + (small ? PLAYER_T.hT : 1));
  }
  // the companion as an ent for the shadow layer: where its sprite is drawn
  // (a small-scale pet stands with its feet on the player's ground row)
  const petShadowEnt = (it: OwnedItem, pos: { x: number; y: number }, flip: boolean) => {
    const small = !!it.scale && it.scale < 0.4;
    const k = small ? it.scale! : 1;
    const y = small ? pos.y + (character.sprite.length * PLAYER_SCALE - it.sprite.length * k) / TILE_LN : pos.y;
    // mirrored with the pet (its foot columns flip too)
    const cols = Math.max(...it.sprite.map((l) => l.length));
    const sprite = flip ? it.sprite.map((l) => [...l.padEnd(cols)].reverse().join('')) : it.sprite;
    return { id: 'pet-shadow', kind: 'placed', x: pos.x, y, sprite, scale: k };
  };
  // ---- zoom (mouse wheel): smooth, and anchored under the cursor ----
  // (camRef, the handler's snapshot, is declared with the other event-time refs
  // near the top — the layout tool needs it before this point.)
  const zoomTimer = useRef(0);
  // the world point a zoom gesture is aiming at, latched on the first notch
  const gestureRef = useRef({ wx: 0, wy: 0, cx: -1e9, cy: -1e9, until: 0 });
  // last touch, for the double-tap-to-recentre detector
  const tapRef = useRef({ at: 0, x: 0, y: 0 });

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (modalRef.current) return; // let modals scroll normally
      // no zooming during a cinematic
      if (cineLockRef.current) {
        e.preventDefault();
        return;
      }
      // The world editor: its panel scrolls normally, and Alt+scroll scales
      // the selected object instead of zooming the camera.
      if (import.meta.env.DEV && editorOpenRef.current) {
        if ((e.target as Element | null)?.closest?.('.wed-panel')) return;
        if (e.altKey) {
          e.preventDefault();
          const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
          if (editorRef.current.onWheelScale(e.deltaY * unit)) return;
        }
      }
      e.preventDefault();
      if (ZOOM_LOCKED) return; // /intro/1, /intro/2: the camera stays put
      const el = fieldRef.current;
      const c = camRef.current;
      if (!el) return;

      // normalise the delta across devices: 0 = px, 1 = lines, 2 = pages
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
      const z1 = c.zoom;
      const z2 = Math.min(
        MAX_ZOOM,
        Math.max(c.minZoom, z1 * Math.exp(-e.deltaY * unit * ZOOM_SENSITIVITY)),
      );
      if (Math.abs(z2 - z1) < 1e-6) return;

      // cursor position inside the field, in the field's own unscaled units
      // (ch across / em down) — getBoundingClientRect is post-transform, so
      // divide the pixel offset back down by the fit scale first.
      const r = el.getBoundingClientRect();
      const fx = (e.clientX - r.left) / c.dims.scale / c.dims.charW;
      const fy = (e.clientY - r.top) / c.dims.scale / c.dims.lineH;

      const viewW1 = c.dims.viewW / z1;
      const viewH1 = c.dims.viewH / z1;
      const camX1 = clampCam(c.pcx + c.panX, viewW1, GROUND_W);
      const camY1 = clampCam(c.pcy + c.panY, viewH1, GROUND_H);

      // LATCH the world point under the cursor when a zoom gesture STARTS, and
      // keep aiming at that same point for the rest of the gesture. Re-reading
      // it every notch would drift forever: once the target reaches the middle,
      // a stationary (still off-centre) cursor is over a NEW point, and the
      // camera would set off chasing that one, and so on.
      const g = gestureRef.current;
      const now = e.timeStamp || performance.now();
      const mouseMoved = Math.abs(e.clientX - g.cx) > 8 || Math.abs(e.clientY - g.cy) > 8;
      if (now > g.until || mouseMoved) {
        g.wx = camX1 + fx / z1;
        g.wy = camY1 + fy / z1;
      }
      g.cx = e.clientX;
      g.cy = e.clientY;
      g.until = now + 250; // continuous scrolling counts as one gesture

      // Pull that latched point toward the screen CENTRE a bit per notch, so a
      // few notches land it in the middle; once it IS centred the term goes to
      // zero and it settles. (camX + view/2 is the world point actually at the
      // centre now — from the CLAMPED camera, so map edges don't skew the aim.)
      const centreX = camX1 + viewW1 / 2;
      const centreY = camY1 + viewH1 / 2;
      const panX = centreX + (g.wx - centreX) * ZOOM_RECENTRE - c.pcx;
      const panY = centreY + (g.wy - centreY) * ZOOM_RECENTRE - c.pcy;
      // Only bound the FOCUS to the map itself (no "keep the player framed"
      // limit) — the camera is free to leave the player behind. This also
      // stops the offset winding up to absurd values at the map edges.
      const lim = (v: number, pc: number, ground: number) =>
        Math.min(Math.max(v, -pc), ground - pc);

      setZoom(z2);
      setPan({ x: lim(panX, c.pcx, GROUND_W), y: lim(panY, c.pcy, GROUND_H) });

      // use the zoom tween until it settles
      setCamTween('zoom');
      window.clearTimeout(zoomTimer.current);
      zoomTimer.current = window.setTimeout(() => setCamTween(null), ZOOM_MS + 40);
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.clearTimeout(zoomTimer.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ghost cursor: while placing, track the mouse and snap to the tile under
  // it. Dedupe to actual tile changes (not every pixel of motion), same
  // convention the world editor's drag tracking uses.
  useEffect(() => {
    if (!placing) return;
    const onMove = (ev: PointerEvent) => {
      const t = screenToTile(ev.clientX, ev.clientY, fieldRef.current, camRef.current);
      if (!t) return;
      setPlacing((s) => (s && (s.x !== t.x || s.y !== t.y) ? { ...s, x: t.x, y: t.y } : s));
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [placing !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  // a resize can raise the floor above the current zoom — pull it back in
  useEffect(() => {
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(minZoom, z)));
  }, [minZoom]);

  // ---- click interaction (see interact.ts): a click asks yes/no; walking
  // up to something names it with the F key (promptTarget) ----
  // Opening the world editor freezes the game where it stands: drop any held
  // walk keys, so nothing carries on underneath it.
  useEffect(() => {
    if (!editorOpen) return;
    heldRef.current.clear();
    syncWalkDir();
  }, [editorOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // is the ghost's current spot a legal placement? drives both the tint and
  // whether Enter is allowed to commit.
  // On the quest links a floating vehicle is launched on the water instead
  const placingOnWater = !!placing && QUEST_ENABLED && !!placing.owned.equip?.float;
  const placingValid = useMemo(
    () =>
      placing && placingOnWater
        ? waterPlacementFits(
            { x: placing.x, y: placing.y, sprite: placing.owned.sprite, scale: placing.owned.scale, rotation: placing.rotation },
            ents,
            player,
          )
        : placing
        ? placementFits(
            { x: placing.x, y: placing.y, sprite: placing.owned.sprite, scale: placing.owned.scale, rotation: placing.rotation },
            ents,
            undefined,
            plot,
          )
        : false,
    [placing, placingOnWater, ents, plot, player],
  );
  const placingValidRef = useRef(placingValid);
  placingValidRef.current = placingValid;

  // ---- placed-item effects on the crop beds -------------------------------
  // Each crafted item placed near the garden contributes its (already clamped)
  // modifiers to every slot inside its radius. Distance is measured from the
  // item's FOOTPRINT, not its origin tile, so a big sprite doesn't read as
  // further away than it looks.
  //
  // The final clamp is per-SLOT and deliberately applied after aggregation:
  // stacking ten -0.5 items would otherwise multiply out to ~0.001x grow time.
  // Capping the total is what makes "place more stuff" stop paying off.
  // Keyed on the items that have a function only, never a floating vehicle
  // (it sits on the water, away from the beds): a boat sailing (moved every
  // frame) must not re-run the crop update below on every frame
  const affectsBeds = (p: PlacedItem) => !!p.fn && !p.equip?.float;
  const fnItemsKey = placedItems
    .filter(affectsBeds)
    .map((p) => `${p.id}@${p.x},${p.y},${p.scale ?? 1},${p.rotation}`)
    .join('|');
  const slotEffects = useMemo<SlotEffect[]>(() => {
    const acc = plot.slots.map(() => ({ growMult: 1, toleranceMult: 1, yieldBonus: 0 }));
    for (const p of placedItems) {
      if (!affectsBeds(p) || !p.fn) continue;
      const m = p.fn.modifiers;
      const { wT, hT } = spriteTiles(p.sprite, p.scale, p.rotation);
      for (let i = 0; i < plot.slots.length; i++) {
        if (tileDist(p.x, p.y, wT, hT, plot.slots[i].x, plot.slots[i].y) > m.radiusTiles) continue;
        acc[i].growMult *= 1 + m.growMsModifier;
        acc[i].toleranceMult *= m.waterRetentionMult;
        acc[i].yieldBonus += m.yieldBonus;
      }
    }
    return acc.map((e) => ({
      growMult: Math.min(2, Math.max(0.25, e.growMult)), // at most 4x faster / 2x slower
      toleranceMult: Math.min(8, Math.max(1, e.toleranceMult)),
      yieldBonus: Math.min(5, e.yieldBonus),
    }));
  }, [fnItemsKey, plot]); // eslint-disable-line react-hooks/exhaustive-deps

  const fxFor = (slot: number): SlotEffect => slotEffects[slot] ?? NO_EFFECT;

  // Which crop beds a placed item's radius covers.
  function slotsInRange(p: PlacedItem): number[] {
    if (!p.fn) return [];
    const { wT, hT } = spriteTiles(p.sprite, p.scale, p.rotation);
    const out: number[] = [];
    for (let i = 0; i < plot.slots.length; i++) {
      const s = plot.slots[i];
      if (tileDist(p.x, p.y, wT, hT, s.x, s.y) <= p.fn.modifiers.radiusTiles) out.push(i);
    }
    return out;
  }

  // grow / wilt crops on every world-clock tick
  useEffect(() => {
    setCrops((cs) => {
      let changed = false;
      const next = cs.map((c) => {
        const st = advanceStage(c, wt, fxFor(c.slot));
        if (st !== c.stage) {
          changed = true;
          return { ...c, stage: st };
        }
        return c;
      });
      return changed ? next : cs;
    });
    // slotEffects is a dep so placing/removing an item re-evaluates stages
    // immediately rather than waiting out the rest of the second.
  }, [wt, slotEffects]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- placed-item behaviors (trigger → action) ---------------------------
  // Every cap here exists to stop an item becoming an exploit. The world clock
  // ticks once a SECOND, so an ungated on_tick + grant_coins would mint money
  // forever; ungated auto-harvest would play the game for you.
  //
  //   · one fire per item per ITEM_COOLDOWN_MS, whatever the trigger
  //   · granted coins are capped per DAY across every item, not per item
  //   · harvest_area is pinned to on_crop_mature at parse time
  //     (craft/functions.ts), so its pace is bounded by real grow times
  //
  // Cooldowns live in a ref and are deliberately NOT persisted — losing a
  // 30-second timer across a reload is harmless. The daily coin total IS
  // persisted, because that's the one a reload could otherwise farm.
  const itemCooldownRef = useRef<Map<string, number>>(new Map());
  const prevStageRef = useRef<Map<string, string>>(new Map());
  const prevThirstyRef = useRef<Map<string, boolean>>(new Map());
  const prevDayRef = useRef(today);

  useEffect(() => {
    const dayChanged = prevDayRef.current !== today;
    prevDayRef.current = today;

    // Edge detection: a trigger fires on the TRANSITION, not while the
    // condition merely holds, or it would re-fire every single tick.
    const becameReady = new Set<number>();
    const becameThirsty = new Set<number>();
    for (const c of crops) {
      const prevStage = prevStageRef.current.get(c.id);
      if (prevStage !== undefined && prevStage !== 'ready' && c.stage === 'ready') {
        becameReady.add(c.slot);
      }
      prevStageRef.current.set(c.id, c.stage);

      const thirsty = c.stage === 'growing' && cropStatus(c, wt, fxFor(c.slot)).thirsty;
      const prevThirsty = prevThirstyRef.current.get(c.id);
      if (prevThirsty === false && thirsty) becameThirsty.add(c.slot);
      prevThirstyRef.current.set(c.id, thirsty);
    }
    // drop bookkeeping for crops that no longer exist
    const live = new Set(crops.map((c) => c.id));
    for (const id of [...prevStageRef.current.keys()]) if (!live.has(id)) prevStageRef.current.delete(id);
    for (const id of [...prevThirstyRef.current.keys()]) if (!live.has(id)) prevThirstyRef.current.delete(id);

    const toWater = new Set<string>();
    const toHarvest: number[] = [];
    let coinsToGrant = 0;
    let coinBudget = Math.max(0, DAILY_COIN_CAP - coinsGrantedToday);

    for (const p of placedItems) {
      const b = p.fn?.behavior;
      if (!b) continue;
      const last = itemCooldownRef.current.get(p.id) ?? -Infinity;
      if (wt - last < ITEM_COOLDOWN_MS) continue;

      const slots = slotsInRange(p);
      const fired =
        b.trigger === 'on_tick'
          ? true
          : b.trigger === 'on_day_change'
            ? dayChanged
            : b.trigger === 'on_crop_mature'
              ? slots.some((s) => becameReady.has(s))
              : slots.some((s) => becameThirsty.has(s)); // on_crop_thirsty
      if (!fired) continue;

      if (b.action === 'water_area') {
        const targets = crops.filter((c) => c.stage === 'growing' && slots.includes(c.slot));
        if (targets.length === 0) continue; // nothing to do — don't burn the cooldown
        for (const c of targets) toWater.add(c.id);
      } else if (b.action === 'harvest_area') {
        const ready = crops.filter((c) => c.stage === 'ready' && slots.includes(c.slot));
        if (ready.length === 0) continue;
        toHarvest.push(...ready.map((c) => c.slot));
      } else {
        // grant_coins — the only action that creates value from nothing
        if (coinBudget <= 0) continue;
        const pay = Math.min(COINS_PER_GRANT, coinBudget);
        coinsToGrant += pay;
        coinBudget -= pay;
      }
      itemCooldownRef.current.set(p.id, wt);
    }

    if (toWater.size > 0) soakCrops(toWater);
    if (toHarvest.length > 0) {
      // reapCrop, not harvestCrop — no per-crop toast, no modal close
      for (const slot of toHarvest) reapCrop(slot);
      showToast(`Your gadgets harvested ${plural(toHarvest.length, 'plant')}.`);
    }
    if (coinsToGrant > 0) {
      setMoney((mo) => mo + coinsToGrant);
      setCoinGrants((g) =>
        g.day === today ? { day: today, total: g.total + coinsToGrant } : { day: today, total: coinsToGrant },
      );
    }
  }, [wt]); // eslint-disable-line react-hooks/exhaustive-deps

  function collect(e: Ent) {
    // wild spawns are derived, so collecting = recording an exception
    setRemoved((s) => new Set(s).add(e.id));
    discover('resource');
    const item = COLLECT_AS[e.kind] ?? (e.kind as ItemType);
    setInv((v) => ({ ...v, [item]: v[item] + 1 }));
    const q = questRef.current;
    if (q && isStep(q, 'gather')) {
      const gathered = q.gathered + 1;
      if (gathered >= GATHER_TARGET) questDone('gather', { gathered });
      else setQuest({ ...q, gathered });
    }
  }

  function showNothing(id: string, text = 'oh nothing...', ms = 1600) {
    window.clearTimeout(nothingTimer.current);
    setNothingId(id);
    setNothingText(text);
    nothingTimer.current = window.setTimeout(() => setNothingId(null), ms);
  }

  // Where the shaken bundles come to rest. MUST match where palmFrame()
  // (palmAnim.ts) actually leaves them at the end of the fall — the bundles
  // hang from their normal attach points, but drift sideways as they fall
  // (two left, one right, clear of the trunk — see DRIFT_X_FRAC and
  // bundleLandingX() in palmAnim.ts) and settle EXACTLY on bundleLandingX(),
  // no residual sway. Using that same function here means the ground item
  // appears exactly where the fall just left it, not somewhere else.
  //
  // No `fallFrom` — the shake animation already showed them fall and land, so a
  // second CSS drop would replay it.
  function dropDates(tree: Ent) {
    const palmT = spriteTiles(S.PALM, PALM_SCALE);
    const bunchT = spriteTiles(S.DATE_FRUIT, PALM_SCALE);
    const dy = Math.max(0, palmT.hT - bunchT.hT);
    const dateW = Math.max(...S.DATE_FRUIT.map((l) => l.length));
    // one bunch on the ground for every bunch the animation dropped, centred
    // on the column it landed on (the cell's middle) - no rounding, so it
    // lies exactly where it was seen to land, the right one on the right
    const dates: Ent[] = S.PALM_ANIM.bundles.map((_, i) => {
      const landX = bundleLandingX(S.PALM_ANIM, i);
      return {
        id: `date-${Date.now()}-${i}`,
        kind: 'date',
        x: tree.x + ((landX + 0.5 - dateW / 2) * PALM_SCALE) / TILE_CH,
        y: tree.y + dy,
        sprite: S.DATE_FRUIT,
        interactable: true,
        // drawn at the palm's scale, so a bunch on the ground is exactly the size
        // it was when it landed
        scale: PALM_SCALE,
        palette: S.DATE_PALETTE,
        colors: S.DATE_COLORS,
      };
    });
    setDynamicEnts((es) => [...es, ...dates]);
  }

  // A shaken fruit tree's fruit (the coconut palm): one collectable per fruit,
  // drawn with the fruit's own glyphs, picked up one by one like the dates.
  // They leave the crown at once as the very objects that end up on the
  // ground, so nothing is swapped when they land; the tree shows bare until it
  // regrows (shaken set). Returns how long the longest fall takes (ms).
  // `lower`: rows a fruit hangs lower as it comes off (the crown is swinging).
  function dropFruit(tree: Ent, only: number[], lower = 0): number {
    const fruit = fruitEnts(tree, true, only).map((f) => ({ ...f, fallFrom: Math.max(0.1, (f.fallFrom ?? 0) - lower) }));
    const ids = new Set(fruit.map((f) => f.id));
    setDynamicEnts((es) => [...es, ...fruit]);
    const ms = Math.max(...fruit.map((f) => fallMs(f.fallFrom * (f.scale ?? 1))));
    // landed: they can be picked up, and don't fall again if redrawn
    window.setTimeout(() => setDynamicEnts((es) => es.map((e) => (ids.has(e.id) ? { ...e, fallFrom: undefined } : e))), ms + 60);
    return ms;
  }

  // Run into: one coconut comes off, the outermost on the side the bump went
  // (EnvReactions decides whether it was hard enough).
  function knockTree(tree: Ent, dx: number, drop: number[] | undefined) {
    if (shaking === tree.id) return;
    const left = hangingFruit(tree, shaken, growthWindow);
    if (!left.length) return;
    const mid = Math.max(...tree.sprite.map((l) => l.length)) / 2;
    const at = (g: number) => tree.overlay!.reduce((a, b) => (b.g === g && (a.g !== g || b.s > a.s) ? b : a)).x;
    const out = (g: number) => (dx ? dx * (at(g) - mid) : Math.abs(at(g) - mid));
    const g = left.reduce((a, b) => (out(b) > out(a) ? b : a));
    setShaken((s) => new Set(s).add(left.length === 1 ? `${tree.id}@${growthWindow}` : fruitKey(tree.id, g, growthWindow)));
    dropFruit(tree, [g], drop?.[Math.round(at(g))] ?? 0);
  }

  function shakeTree(tree: Ent) {
    if (shaking) return;
    setShaking(tree.id);
    // A palm runs the generator's own fall animation — fronds sway, leaf tips
    // flicker, and the date bundles drop — but only the FIRST shake each
    // growth window, while there are still dates to drop. A palm already
    // picked clean this window has nothing left to fall, so it gets the same
    // short CSS wobble every other tree uses, plus a message explaining why.
    const isPalm = tree.kind === 'palm';
    // an asset tree with fruit (the coconut palm): its fruit fall on their own (dropFruit)
    const hasFruit = !!tree.overlay?.some((o) => o.g !== undefined);
    // palms regrow their dates each growth window
    const shakeKey = `${tree.id}@${growthWindow}`;
    const hasDates = (isPalm || hasFruit) && !shaken.has(shakeKey);
    if (hasFruit && hasDates) {
      setShaken((s) => new Set(s).add(shakeKey));
      const ms = dropFruit(tree, hangingFruit(tree, shaken, growthWindow));
      window.setTimeout(() => {
        setShaking(null);
      }, ms + 60);
      return;
    }
    if (hasDates) setShakeFrame(0);
    window.setTimeout(
      () => {
        setShaking(null);
        setShakeFrame(null); // back to the static baked sprite
        if (hasDates) {
          setShaken((s) => new Set(s).add(shakeKey));
          dropDates(tree);
        } else if (isPalm || hasFruit) {
          showNothing(tree.id, 'I already picked them up. They have to grow again.', 2400);
        } else {
          showNothing(tree.id);
        }
      },
      hasDates ? SHAKE_MS : 620,
    );
  }

  // Shared by the keyboard [F] handler and TouchControls' on-screen F button:
  // "yes" while an interact confirm is open; otherwise do what the prompt
  // offers (the nearest thing in reach, see promptTarget), or dismiss a
  // speech bubble.
  // ---- hints (the quest panel's light bulb; quests.ts's Hint) ----
  // hintLock: the player stands still while the camera shows the way;
  // hintMarks: "!" bubbles over objectives (until the step changes);
  // hintSparkles: resources twinkling; hintCard: a picture hint's modal.
  const [hintLock, setHintLock] = useState(false);
  const hintLockRef = useRef(false);
  hintLockRef.current = hintLock;
  // a cinematic (quest boarding / sailing / landing, intro A/B/C) or the
  // hint's camera glide: nothing can be clicked, hovered, zoomed or pressed
  const cineLock = !!cinematic || introAActive || hintLock;
  const cineLockRef = useRef(false);
  cineLockRef.current = cineLock;
  inSceneRef.current = cineLock;
  introRunningRef.current = introAActive || cinematic === 'introB';
  const [hintMarks, setHintMarks] = useState<HintTarget[]>([]);
  const [hintSparkles, setHintSparkles] = useState<string[]>([]);
  const [blinkControls, setBlinkControls] = useState(false);
  const [blinkQuest, setBlinkQuest] = useState(false);
  // the step the player last saw in the quest panel (QuestPanel plays a
  // finished step's beat when it comes back to a newer one); the current
  // one at the start, so nothing plays on load
  const [seenStep, setSeenStep] = useState<string | null>(null);
  useEffect(() => {
    if (questObjective && seenStep === null) setSeenStep(questObjective.id);
  }, [questObjective, seenStep]);
  const [hintCard, setHintCard] = useState<string | null>(null);
  const hintCardRef = useRef(hintCard);
  hintCardRef.current = hintCard;
  const hintRun = hintLock || !!hintCard;
  // a new step: the last one's marks and sparkles go
  useEffect(() => {
    setHintMarks([]);
    setHintSparkles([]);
  }, [quest?.part, quest?.step]);
  // Mitchy's waiting "!" once talked to, by what he was waiting on (see bubbleCat)
  const [mitchySeen, setMitchySeen] = useState<string | null>(null);
  // Interacting with something a "!" stands over clears that "!" (a hint's
  // mark, Mitchy's waiting bubble) - it's done its job.
  function seenMark(ref: InteractRef) {
    let t: HintTarget | null = null;
    if (ref.kind === 'crop') t = 'crop';
    else if (ref.kind === 'door') t = 'garden';
    else {
      const e = ents.find((x) => x.id === ref.id);
      if (e?.id === 'house') t = 'house';
      else if (e?.id === 'cat') t = 'mitchy';
      else if (e?.kind === 'shop') t = 'shop';
      else if (e && isPond(e)) t = 'pond';
      else if (e?.kind === 'gardenbed') t = 'garden';
      else if (e && RESOURCE_KINDS.has(e.kind)) t = 'resource';
      if (e?.id === 'cat') setMitchySeen(mitchyWaitKey);
    }
    if (t) setHintMarks((m) => m.filter((x) => x !== t));
  }
  function doInteraction(ref: InteractRef) {
    if (cineLockRef.current) return; // nothing is interactable in a cinematic
    seenMark(ref);
    runInteraction(ref, interactCtx, interactActions);
  }
  // An objective on the map: its top centre (tiles, for a "!") and centre
  // (ch/em, for the camera).
  function hintSpot(t: HintTarget): { id: string; top: { x: number; y: number }; c: { x: number; y: number } } | null {
    const of = (e: Ent | undefined) => {
      if (!e) return null;
      const { wT, hT } = spriteTiles(e.sprite, e.scale, e.rotation);
      return { id: e.id, top: { x: e.x + wT / 2, y: e.y }, c: { x: (e.x + wT / 2) * TILE_CH, y: (e.y + hT / 2) * TILE_LN } };
    };
    if (t === 'house') return of(ents.find((e) => e.id === 'house'));
    if (t === 'mitchy') return of(ents.find((e) => e.id === 'cat'));
    if (t === 'shop') return of(ents.find((e) => e.kind === 'shop'));
    if (t === 'pond') return of(nearestPond()?.e ?? ents.find(isPond));
    // the bed isn't in `ents` (the garden block draws it), so its spot comes
    // from the plot itself
    const bed = () => {
      const r = plot.rect;
      const cx = (r.x0 + r.x1 + 1) / 2;
      return { id: 'garden', top: { x: cx, y: r.y0 }, c: { x: cx * TILE_CH, y: ((r.y0 + r.y1 + 1) / 2) * TILE_LN } };
    };
    if (t === 'garden') return bed();
    if (t === 'crop') {
      const c = crops.find((x) => x.id === quest?.seedCrop) ?? crops[0];
      const sl = c ? plot.slots[c.slot] : null;
      if (!sl) return bed();
      return { id: `crop-${c!.slot}`, top: { x: sl.x + 0.5, y: sl.y }, c: { x: (sl.x + 0.5) * TILE_CH, y: (sl.y + 0.5) * TILE_LN } };
    }
    return of(nearestResources(1)[0]);
  }
  // the resources nearest the player (on this island)
  function nearestResources(n: number): Ent[] {
    return ents
      .filter((e) => RESOURCE_KINDS.has(e.kind) && canInteract(e))
      .map((e) => ({ e, d: Math.hypot(e.x - player.x, e.y - player.y) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, n)
      .map((x) => x.e);
  }
  const HINT_NAMES: Record<HintTarget, string> = {
    resource: 'a resource',
    house: 'your house',
    mitchy: 'Mitchy',
    shop: 'Mitchy’s shop',
    pond: 'the pond',
    garden: 'the garden',
    crop: 'your plant',
  };
  async function runHint() {
    const obj = objectiveOf(questRef.current);
    if (!obj || hintLockRef.current || hintCardRef.current || cinematic || modal) return;
    const h = obj.hint;
    if (runClockRef.current) runClockRef.current.hints++;
    logEvent('hint', { step: obj.id, shows: h.card ? 'card' : h.focus ? `focus:${h.focus}` : h.blink ? 'blink' : 'none' });
    if (h.card) {
      setHintCard(h.card);
      return;
    }
    if (h.blink) {
      setQuestOpen(true);
      setBlinkControls(true);
      window.setTimeout(() => setBlinkControls(false), HINT_BLINK_MS);
    }
    if (!h.focus) return;
    const spot = hintSpot(h.focus);
    if (!spot) {
      showToast(h.focus === 'resource' ? 'No resources found here. Try another area.' : `Couldn’t locate ${HINT_NAMES[h.focus]} nearby.`);
      return;
    }
    // lock, glide there, mark it, hold, glide back, unlock
    setHintLock(true);
    heldRef.current.clear();
    syncWalkDir();
    const c = camRef.current;
    setCamTween('hint');
    setPan({ x: spot.c.x - c.pcx, y: spot.c.y - c.pcy });
    await sleep(HINT_GLIDE_MS);
    if (h.bubble) setHintMarks((m) => (m.includes(h.focus!) ? m : [...m, h.focus!]));
    if (h.sparkles) setHintSparkles(nearestResources(3).map((e) => e.id));
    await sleep(HINT_HOLD_MS);
    setPan({ x: 0, y: 0 });
    await sleep(HINT_GLIDE_MS);
    setCamTween(null);
    setHintLock(false);
  }

  // ---- watering (see `watering` above) ----
  const canWater = (c: PlantedCrop) => equipped?.tool === 'water' && c.stage === 'growing';
  // The plant's side: right/left by where it is from the player's middle,
  // up/down when it's more above/below than beside; a side without its own
  // animation yet uses the one it leans to (right when straight on).
  function waterAnimFor(slot: number): S.WaterAnim {
    const s = plot.slots[slot];
    const dx = s.x + 0.5 - (player.x + PLAYER_T.wT / 2);
    const dy = s.y + 0.5 - (player.y + PLAYER_T.hT - 0.5);
    const side = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    return WATER_ANIMS[side] ?? (dx < 0 ? S.WATER_LEFT : S.WATER_RIGHT);
  }
  function startWatering(slot: number) {
    const q = questRef.current;
    if (q && equipped && q.waterTool === equipped.ownedId && !q.filled) {
      showToast(QL.needFill);
      return;
    }
    setWatering({ anim: waterAnimFor(slot), slot, phase: 'ready', held: true });
    // the on-screen F button: letting go of it ends the pour too
    window.addEventListener('pointerup', releaseWatering, { once: true });
  }
  function releaseWatering() {
    setWatering((w) => (w && w.held ? { ...w, held: false } : w));
  }
  useEffect(() => {
    if (!watering) return;
    const { phase, held, slot } = watering;
    if (phase === 'pour' && held) return; // pours until F is let go
    const ms = phase === 'ready' ? WATER_MS.ready : phase === 'extend' ? WATER_MS.extend : phase === 'pour' ? WATER_MS.pourMin : WATER_MS.done;
    const next: WaterPhase | null = phase === 'ready' ? 'extend' : phase === 'extend' ? 'pour' : phase === 'pour' ? 'done' : null;
    const t = window.setTimeout(() => {
      if (next === 'pour') waterCrops(slot); // the water lands
      setWatering((w) => (w ? (next ? { ...w, phase: next } : null) : w));
    }, ms);
    return () => window.clearTimeout(t);
  }, [watering?.phase, watering?.held]); // eslint-disable-line react-hooks/exhaustive-deps

  // While the pour is held, the plant's water bar rises (POUR_FILL_MS for an
  // empty bar); letting go stops it, and a full bar ends the pour: grown.
  useEffect(() => {
    if (!watering || watering.phase !== 'pour' || !watering.held) return;
    const slot = watering.slot;
    const STEP = 100;
    const iv = window.setInterval(() => {
      const now = worldTime(timeCfgRef.current);
      let full = false;
      setCrops((cs) =>
        cs.map((c) => {
          if (c.slot !== slot || c.stage !== 'growing' || !isFillCrop(c)) return c;
          const fill = Math.min(1, waterLevel(c, now).bar + STEP / POUR_FILL_MS);
          full = fill >= 1;
          return { ...c, lastWateredAt: now, fill, fillAt: now, ...(full ? { stage: 'ready' as const } : {}) };
        }),
      );
      if (full) {
        setWatering((w) => (w ? { ...w, held: false } : w));
        showToast('Ready to harvest! Press F.');
      }
    }, STEP);
    return () => window.clearInterval(iv);
  }, [watering?.phase, watering?.held, watering?.slot]); // eslint-disable-line react-hooks/exhaustive-deps

  function pressF() {
    if (cinematic || mapOpen || wateringRef.current || hintLockRef.current) return;
    if (modal && F_MODALS.has(modal.t)) {
      const oi = optInfo(modal);
      if (oi) oi.go(0);
      return;
    }
    if (!modal && pondPrompt) {
      fillAtPond(); // with nothing to fill: says it needs a container
      return;
    }
    if (!modal && boatPrompt) {
      if (boatPrompt.kind === 'board') void questBoard(boatPrompt.id);
      else void questLand(boatPrompt.x, boatPrompt.y);
      return;
    }
    if (!modal && bedPrompt) {
      setModal({ t: 'inventory', plantSlot: bedPrompt.slot });
      return;
    }
    if (!modal && promptTarget) {
      setBubble(null);
      // a plant in reach with the watering tool in hand: water it
      if (promptTarget.ref.kind === 'crop') {
        const slot = promptTarget.ref.slot;
        seenMark(promptTarget.ref);
        const stage = crops.find((c) => c.slot === slot)?.stage;
        if (stage === 'ready') harvestCrop(slot);
        else if (stage === 'failed') clearCrop(slot);
        else startWatering(slot);
        return;
      }
      doInteraction(promptTarget.ref);
      return;
    }
    if (bubble) setBubble(null);
  }

  // Read-only context + the "yes" action bag for interact.ts's
  // describeInteraction/runInteraction — built fresh each render (cheap
  // object literals over values already computed this render, not worth
  // memoizing) and used by the hover tooltip, the confirm modal's question
  // text, and the confirm modal's Yes handler.
  const interactCtx: InteractCtx = { ents, crops, wt, fxFor, doors, openGates, sittingOn: sitting?.id ?? null };
  // the new design's interaction outline (design-v2.css .ia-out, IaOutlineDefs): the object under
  // the mouse gets a light-yellow outline round its shape; the one in reach also its F badge
  const [hoverEnt, setHoverEnt] = useState<string | null>(null);
  // "Move closer to …" over the thing clicked from too far away (worldClick)
  const [farNote, setFarNote] = useState<{ key: string; text: string } | null>(null);
  const farTimer = useRef<number>();
  const worldClickRef = useRef<(key: string) => void>(() => {});
  const iaAnchorRef = useRef<HTMLDivElement>(null);
  useSyncExternalStore(onIaLook, iaRevision); // the Interact tab's live edits

  // The tile gap between the player's box and an object's drawn box (its
  // blank sprite margins left out)
  function boxGap(e: Ent): number {
    const k = e.scale ?? 1;
    let x0 = e.x;
    let x1: number;
    let y0 = e.y;
    let y1: number;
    if (e.rotation) {
      const t = spriteTiles(e.sprite, e.scale, e.rotation);
      x1 = e.x + t.wT - 1;
      y1 = e.y + t.hT - 1;
    } else {
      const rows = e.sprite.map((l, i) => [l, i] as const).filter(([l]) => l.trim());
      if (!rows.length) return Infinity;
      const lead = Math.min(...rows.map(([l]) => l.length - l.trimStart().length));
      const end = Math.max(...rows.map(([l]) => l.trimEnd().length));
      x0 = e.x + Math.floor((k * lead) / TILE_CH);
      x1 = e.x + Math.ceil((k * end) / TILE_CH) - 1;
      y0 = e.y + Math.floor((k * rows[0][1]) / TILE_LN);
      y1 = e.y + Math.ceil((k * (rows[rows.length - 1][1] + 1)) / TILE_LN) - 1;
    }
    // out to the whole tiles it touches: a thing lying between tiles (a
    // dropped date bunch) is as near as the tiles it covers
    x0 = Math.floor(x0);
    y0 = Math.floor(y0);
    x1 = Math.ceil(x1 + 1) - 1;
    y1 = Math.ceil(y1 + 1) - 1;
    const gx = Math.max(x0 - (player.x + PLAYER_T.wT - 1), 0, player.x - x1);
    const gy = Math.max(y0 - (player.y + PLAYER_T.hT - 1), 0, player.y - y1);
    return Math.max(gx, gy);
  }

  // How far the player is from an object, and from how far it can be used: the F prompt and a click
  // go by the same two
  const entGap = (e: Ent) => Math.min(near(e, player), boxGap(e));
  const entReach = (e: Ent) => (e.kind === 'shop' ? 3 : PROMPT_WIDE_KINDS.has(e.kind) ? 2 : 1);
  // beside any part of the body (a seed level with the head counts: in a small bed the feet can't
  // get near the top row)
  const slotGap = (s: { x: number; y: number }) =>
    Math.max(Math.max(0, s.x - (player.x + PLAYER_T.wT - 1), player.x - s.x), Math.max(0, s.y - (player.y + PLAYER_T.hT - 1), player.y - s.y));

  // The thing in reach, named over it with the F key (the hover label): every interactable within
  // a tile of the player's feet (2 for Mitchy and the buildings), the nearest
  // one winning - by tile gap, then by the distance between the two feet.
  const promptTarget = (() => {
    if (modal || cinematic || mapOpen || editorOpen || placing || riding || watering || hintLock || hintCard) return null;
    // seated: only getting up
    if (sitting) return { ref: { kind: 'entity', id: sitting.id } as InteractRef, gap: 0, dist: 0 };
    const pcx = player.x + PLAYER_T.wT / 2;
    const pcy = player.y + PLAYER_T.hT;
    let best: { ref: InteractRef; gap: number; dist: number } | null = null;
    for (const e of ents) {
      if (!canInteract(e)) continue;
      // from any side, all the way round: the nearer of the feet-to-base gap
      // and the gap between the player's whole box and the object's drawn box
      // (so the top of a palm's crown counts too)
      const reach = entGap(e);
      if (reach > entReach(e)) continue;
      const ref: InteractRef = { kind: 'entity', id: e.id };
      if (!describeInteraction(ref, interactCtx)) continue;
      // a tree already shaken this window yields to the fruit lying at its
      // foot: the coconuts land right by the trunk, so the tree is always
      // at least as near as they are
      const picked = (e.kind === 'palm' || !!e.overlay?.some((o) => o.g !== undefined)) && shaken.has(`${e.id}@${growthWindow}`);
      const gap = reach + (picked ? 1.5 : 0);
      const f = footprint(e);
      const dist = Math.hypot((f.x0 + f.x1 + 1) / 2 - pcx, f.row + 1 - pcy);
      if (!best || gap < best.gap || (gap === best.gap && dist < best.dist)) best = { ref, gap, dist };
    }
    // a planted seed in reach, with the watering tool in hand: water it
    for (const c of crops) {
      if (!canWater(c) && c.stage !== 'ready' && c.stage !== 'failed') continue; // water it, harvest it once grown, pluck it once dried
      const s = plot.slots[c.slot];
      if (!s) continue;
      const gap = slotGap(s);
      if (gap > 1) continue;
      const dist = Math.hypot(s.x + 0.5 - pcx, s.y + 1 - pcy);
      if (!best || gap < best.gap || (gap === best.gap && dist < best.dist)) best = { ref: { kind: 'crop', slot: c.slot }, gap, dist };
    }
    return best;
  })();
  // The quest's boat in reach: [F] climb in / [B] pack it away; while
  // sailing with land in reach: [F] go ashore there (the nearest shore tile
  // the player has room to land on). Wins over anything farther away.
  const boatPrompt = (() => {
    if (!quest?.boat || modal || cinematic || mapOpen || editorOpen || placing || hintLock || hintCard) return null;
    if (riding) {
      const box = sailingBoatBox(player.x, player.y);
      if (!box) return null;
      const R = Math.ceil(DECK_REACH);
      let best: { x: number; y: number; d: number } | null = null;
      for (let y = box.y0 - R; y <= box.y1 + R; y++)
        for (let x = box.x0 - R; x <= box.x1 + R; x++) {
          const d = Math.hypot(Math.max(box.x0 - x, 0, x - box.x1), Math.max(box.y0 - y, 0, y - box.y1));
          if (d > DECK_REACH || (best && d >= best.d)) continue;
          if (d > LAND_REACH || isOpenWater(x, y) ? !onDeck(x, y) : false) continue;
          best = { x, y, d };
        }
      // the same landing questLand makes there
      if (best && !landingSpotNear(best.x, best.y)) best = null;
      if (!best) return null;
      // the label on the side of the shore it lands on
      const side: 'left' | 'right' | 'up' | 'down' =
        best.x < box.x0 ? 'left' : best.x > box.x1 ? 'right' : best.y < box.y0 ? 'up' : 'down';
      const at =
        side === 'left'
          ? { right: box.x0 * TILE_CH, top: box.y0 * TILE_LN, side }
          : side === 'right'
            ? { right: (box.x1 + 1) * TILE_CH, top: box.y0 * TILE_LN, side }
            : { right: ((box.x0 + box.x1 + 1) / 2) * TILE_CH, top: (side === 'up' ? box.y0 : box.y1 + 1) * TILE_LN, side };
      return { kind: 'land' as const, x: best.x, y: best.y, at };
    }
    const b = placedItems.find((p) => p.id === quest.boat!.id);
    if (!b) return null;
    const { wT, hT } = spriteTiles(b.sprite, b.scale, b.rotation);
    const gx = Math.max(b.x - (player.x + PLAYER_T.wT - 1), 0, player.x - (b.x + wT - 1));
    const gy = Math.max(b.y - (player.y + PLAYER_T.hT - 1), 0, player.y - (b.y + hT - 1));
    const gap = Math.hypot(gx, gy);
    // something else nearer (a flower on the shore) keeps its own label
    if (gap > BOARD_REACH || (promptTarget && promptTarget.gap < gap)) return null;
    const onLeft = labelLeft(b.x, wT);
    return { kind: 'board' as const, id: b.id, at: { right: (onLeft ? b.x : b.x + wT) * TILE_CH, top: b.y * TILE_LN, side: onLeft ? ('left' as const) : ('right' as const) } };
  })();
  // The pond nearest the player (on this island), by the gap between the
  // player's feet and the pond's whole box (near() measures from an object's
  // bottom row only, which doesn't suit a wide pond)
  function nearestPond(): { e: Ent; gap: number } | null {
    const feet = player.y + PLAYER_T.hT - 1;
    let best: { e: Ent; gap: number } | null = null;
    for (const e of ents) {
      if (!isPond(e)) continue;
      const { wT, hT } = spriteTiles(e.sprite, e.scale, e.rotation);
      const gx = Math.max(e.x - (player.x + PLAYER_T.wT - 1), 0, player.x - (e.x + wT - 1));
      const gy = Math.max(e.y - feet, 0, feet - (e.y + hT - 1));
      const gap = Math.max(gx, gy);
      if (!best || gap < best.gap) best = { e, gap };
    }
    return best;
  }
  // Next to a pond: [F] fill water (with nothing to fill in hand, F says it
  // needs a container). Something nearer keeps its own label.
  const pondPrompt = (() => {
    if (boatPrompt || riding || modal || cinematic || mapOpen || editorOpen || placing || watering || hintLock || hintCard) return null;
    const p = nearestPond();
    if (!p || p.gap > POND_REACH || (promptTarget && promptTarget.gap < p.gap)) return null;
    // by the player (top-right of the head): a pond is wide, its own corner
    // is often off screen
    return { e: p.e, at: { right: (player.x + PLAYER_T.wT) * TILE_CH, top: player.y * TILE_LN } };
  })();
  // The garden bed's free spot in reach: [F] plant seed opens the inventory
  // in plant mode (only plantable things, and their Plant button). It shows
  // with or without a seed carried; planting happens only here, so nothing
  // is planted far away and left to dry out.
  const bedPrompt = (() => {
    if (boatPrompt || pondPrompt || riding || modal || cinematic || mapOpen || editorOpen || placing || watering || hintLock || hintCard) return null;
    const feetY = player.y + PLAYER_T.hT - 1;
    let best: { slot: number; gap: number; dist: number } | null = null;
    plot.slots.forEach((s, i) => {
      if (crops.some((c) => c.slot === i)) return;
      // the same reach as watering a planted one
      const gap = Math.max(Math.max(0, s.x - (player.x + PLAYER_T.wT - 1), player.x - s.x), Math.max(0, s.y - feetY, player.y - s.y));
      if (gap > 1) return;
      const dist = Math.hypot(s.x + 0.5 - (player.x + PLAYER_T.wT / 2), s.y + 1 - (player.y + PLAYER_T.hT / 2));
      if (!best || gap < best.gap || (gap === best.gap && dist < best.dist)) best = { slot: i, gap, dist };
    });
    const b = best as { slot: number; gap: number; dist: number } | null;
    if (!b || (promptTarget && promptTarget.gap <= b.gap)) return null;
    return { slot: b.slot, at: { right: (player.x + PLAYER_T.wT) * TILE_CH, top: player.y * TILE_LN } };
  })();
  // Mitchy's "!" bubble: while something with him is still open (the intro's
  // part C, bringing him the gathered things, reporting back) and the player
  // is within a few tiles of him - the same states openDialog branches on.
  const mitchyWaiting =
    introStage === 'partC:explore' || introStage === 'partC:payment' || isStep(quest, 'mitchy') || isStep(quest, 'report');
  // what he's waiting on; once talked to about it his bubble goes, until
  // the next thing he waits on
  const mitchyWaitKey = `${introStage}|${quest?.part}|${quest?.step}`;
  const bubbleCat = (() => {
    if (!mitchyWaiting || mitchySeen === mitchyWaitKey || modal || cinematic || mapOpen || editorOpen) return null;
    const cat = ents.find((e) => e.id === 'cat');
    if (!cat || nearestIsland(player.x, player.y).idx !== nearestIsland(cat.x, cat.y).idx) return null;
    return near(cat, player) <= MITCHY_BUBBLE_TILES ? cat : null;
  })();
  const interactActions: InteractActions = {
    collect,
    shakeTree,
    openDialog: () =>
      introStageRef.current === 'partC:explore' || introStageRef.current === 'partC:payment'
        ? void talkToMitchyPartC()
        : isStep(questRef.current, 'mitchy')
          ? void questHandover()
          : setModal({ t: 'dialog', sel: 0 }),
    // the shop building skips Mitchy's dialog and opens the shop directly
    openShop: () => setModal(FRESH_SHOP),
    openHouseMenu: () => setModal({ t: 'houseMenu', sel: 0 }),
    openCropPanel: (slot) => setModal({ t: 'crop', slot }),
    toggleDoor,
    toggleGate,
    sit: (e) => void sitDown(e),
    say: showToast,
  };

  // ---- house storage actions ----
  function storeItem(slot: number, item: ItemType) {
    if (inv[item] <= 0) return;
    setInv((v) => ({ ...v, [item]: v[item] - 1 }));
    setStorages((ss) => ss.map((s, i) => (i === slot ? { ...s, [item]: s[item] + 1 } : s)));
    questDone('store');
  }

  function takeItem(slot: number, item: ItemType) {
    if (storages[slot][item] <= 0) return;
    setStorages((ss) => ss.map((s, i) => (i === slot ? { ...s, [item]: s[item] - 1 } : s)));
    setInv((v) => ({ ...v, [item]: v[item] + 1 }));
  }

  function storageActAll(slot: number, entry: StorEntry) {
    const n = entry.where === 'inv' ? inv[entry.item] : storages[slot][entry.item];
    if (n <= 0) return;
    if (entry.where === 'inv') {
      setInv((v) => ({ ...v, [entry.item]: 0 }));
      setStorages((ss) => ss.map((st, i) => (i === slot ? { ...st, [entry.item]: st[entry.item] + n } : st)));
      questDone('store');
    } else {
      setStorages((ss) => ss.map((st, i) => (i === slot ? { ...st, [entry.item]: 0 } : st)));
      setInv((v) => ({ ...v, [entry.item]: v[entry.item] + n }));
    }
  }

  function storageAct(slot: number, entry: StorEntry) {
    if (entry.where === 'inv') storeItem(slot, entry.item);
    else takeItem(slot, entry.item);
    setModal((m) => (m && m.t === 'storage' ? { ...m, menuOpen: false } : m));
  }

  function toggleInventory() {
    if (savingRef.current || cineLockRef.current || mapOpen) return;
    setModal((m) => (m === null ? { t: 'inventory' } : m.t === 'inventory' ? null : m));
  }

  // ---- dialog / shop actions ----
  function confirmDialog(sel: number) {
    if (sel === 3 && isStep(questRef.current, 'report')) {
      void questReportDone();
      return;
    }
    if (sel === 1) {
      setModal({ t: 'recraft' });
    } else if (sel === 2) {
      // Sell Items: straight to the sell side, without the Buy switch
      setModal({ ...(FRESH_SHOP as Extract<Modal, { t: 'shop' }>), tab: 'sell', sellOnly: true });
    } else {
      // Talk opens the chat window (MitchyTalk.tsx); her world speech
      // bubble would only show blurred behind it
      setBubble(null);
      setModal({ t: 'talk', first: !talkedRef.current });
      talkedRef.current = true;
    }
  }

  // ---- Mitchy's Recraft: pay 12, back into that item's chat ----
  function startRecraft(item: OwnedItem, rec: CraftRecord | null) {
    if (reworksLeft(item) <= 0) {
      setModal({ t: 'recraft', line: `I’ve made the last adjustment I can to ${item.name}.` });
      return;
    }
    if (money < RECRAFT_PRICE) {
      setModal({ t: 'recraft', line: `Recrafting costs ${coins(RECRAFT_PRICE)}. You’re ${coins(RECRAFT_PRICE - money)} short.` });
      return;
    }
    setMoney((mo) => mo - RECRAFT_PRICE);
    recraftDoneRef.current = false;
    // a free item (/test) stays free and in its own design
    const token: OwnedItem = {
      ...(item.variant ? variantToken(item.variant, hourSeed) : universalToken(hourSeed)),
      ownedId: `own-${Date.now()}-recraft`,
    };
    const chat: ChatLine[] = rec?.chat ?? (rec ? [{ who: 'me', text: rec.prompt }] : []);
    setModal({ t: 'craft', token, recraft: { replaces: item.ownedId, name: item.name, chat, item, prompt: rec?.prompt } });
  }
  // Reworks of one crafted item (the in-panel Adjust and Mitchy's Recraft
  // together): 3 on the quest links, plus any granted on the dashboard
  const chainOf = (item: OwnedItem) => item.chain ?? item.ownedId;
  function reworksOf(chain: string): number {
    if (!QUEST_ENABLED) return 1;
    return RECRAFTS_PER_ITEM + (currentRun()?.itemExtras[chain] ?? 0);
  }
  function reworksLeft(item: OwnedItem): number {
    const chain = chainOf(item);
    return Math.min(reworksOf(chain) - (item.recrafts ?? 0), recraftsLeft(chain, item.recrafts ?? 0));
  }
  // the open crafting panel's item chain and reworks so far; also which
  // craft its AI calls count against (quest/session.ts setCraftContext)
  const craftModalToken = modal?.t === 'craft' ? modal.token.ownedId : null;
  const craftPanel = useMemo(() => {
    const m = modal;
    if (!m || m.t !== 'craft') return null;
    if (m.recraft) {
      const old = bag.find((b) => b.ownedId === m.recraft!.replaces);
      return { chain: old ? chainOf(old) : m.recraft.replaces, used: (old?.recrafts ?? 0) + 1 }; // this recraft is one
    }
    return { chain: m.token.ownedId, used: 0 };
  }, [craftModalToken]); // eslint-disable-line react-hooks/exhaustive-deps
  const craftPanelRef = useRef(craftPanel);
  craftPanelRef.current = craftPanel;
  useEffect(() => {
    const p = craftPanel;
    if (!p) setCraftContext(null);
    else if (p.used) setCraftContext({ id: `rc:${p.chain}:${p.used}`, kind: 'recraft', item: p.chain });
    else setCraftContext({ id: `tok:${p.chain}`, kind: 'craft' });
  }, [craftPanel]);
  function onRework(n: number) {
    const p = craftPanelRef.current;
    if (!p) return;
    p.used = n;
    setCraftContext({ id: `rc:${p.chain}:${n}`, kind: 'recraft', item: p.chain });
  }

  function closeCraft() {
    const m = modalRef.current;
    setDraft({ idea: undefined });
    if (m?.t === 'craft' && m.recraft && !recraftDoneRef.current) {
      setMoney((mo) => mo + RECRAFT_PRICE);
      showToast(`Recraft cancelled. ${coins(RECRAFT_PRICE)} refunded.`);
    }
    craftSpentRef.current = 0;
    setModal(null);
  }

  // What the shop's buy side offers (the new design): what can't work isn't
  // shown, the way that does work takes its place
  function buyActions(m: Extract<Modal, { t: 'shop' }>): ShopAction[] {
    const bye = { label: 'Cancel', run: () => setModal(null) };
    const it = m.confirm;
    if (!it) return [bye];
    if (it.kind === 'token' && tokensLeftToday <= 0) return [bye];
    if (money < it.price) return [{ label: 'Sell items', run: () => setModal({ ...m, tab: 'sell', pick: null, amount: 1, line: null, csel: 0, confirm: null }) }, bye];
    return [{ label: <>Buy for <Price n={it.price} /></>, run: buyConfirm }, bye];
  }
  function buyLine(m: Extract<Modal, { t: 'shop' }>): string | null {
    const it = m.confirm;
    if (!it) return m.line;
    if (it.kind === 'token' && tokensLeftToday <= 0)
      return QUEST_ENABLED ? 'That was my last crafting token for this part of your journey.' : 'I’m out of crafting tokens for today. I’ll have more tomorrow.';
    const short = it.price - money;
    return short > 0 ? `You’re ${coins(short)} short. Would you like to sell something?` : m.line;
  }

  // ---- buy / craft / equip ----
  function buyConfirm() {
    const m = modal;
    if (!m || m.t !== 'shop' || !m.confirm) return;
    const it = m.confirm;
    if (it.kind === 'token' && tokensLeftToday <= 0) {
      setModal({ ...m, limited: true });
      return;
    }
    if (money < it.price) {
      setModal({ ...m, poor: true });
      return;
    }
    const owned: OwnedItem = { ...it, ownedId: `own-${Date.now()}` };
    setMoney((mo) => mo - it.price);
    setBag((b) => [...b, owned]);
    if (it.kind === 'token') {
      const day = daySeedOf(wt);
      setTokenBuys((t) => (QUEST_ENABLED || t.day === day ? { day, n: t.n + 1 } : { day, n: 1 }));
      // a bought token immediately asks what to craft
      setModal({ t: 'craft', token: owned });
    } else {
      setModal({ ...m, confirm: null, poor: false, limited: false, line: `You’ll find ${it.name} in your inventory. Enjoy!` });
    }
  }

  function equipOwned(owned: OwnedItem) {
    if (!owned.equip) return;
    // a boat goes on the water, not in the hand
    if (owned.equip.float && questRef.current) return;
    if (owned.equip.mode === 'pet') {
      { resetPetPath(); setPetPos({ x: Math.max(0, player.x - 2), y: player.y }); }
    }
    setEquipped(owned);
    setModal(null);
    if (owned.equip.mode === 'vehicle' && owned.equip.float) {
      showToast('You can sail now!');
    }
    if (owned.equip.mode === 'pet' && !owned.free) questDone('companion');
  }

  function unequip() {
    setEquipped(null);
    setPetPos(null);
  }

  // A successful craft consumes the token and yields the new item. Does NOT
  // close the modal — the workshop stays open on its folded/"done" screen, and
  // the player closes it themselves. (equip here mirrors equipOwned WITHOUT the
  // setModal(null), so the modal survives.)
  function consumeCraft(tokenId: string, crafted: ShopItem, equip: boolean, replaces?: string) {
    // a free token (/test, variantToken): no quest shapes or counts it
    const m = modalRef.current;
    const tok = bag.find((x) => x.ownedId === tokenId) ?? (m?.t === 'craft' && m.token.ownedId === tokenId ? m.token : null);
    const free = tok?.free ? { free: true, variant: tok.variant } : null;
    const item = free ? crafted : questCraftFit(crafted);
    const panel = craftPanelRef.current;
    const owned: OwnedItem = {
      ...item,
      ...free,
      ownedId: `own-${Date.now()}`,
      ...(panel ? { chain: panel.chain, recrafts: panel.used } : {}),
    };
    craftSpentRef.current = 0;
    setDraft({ idea: undefined });
    if (!free) questCrafted(owned, equip);
    // a recraft: the new item takes the old one's place
    if (replaces) {
      recraftDoneRef.current = true;
      draftsRef.current.paint = undefined; // (an old painting of it would undo the recraft)
      if (equippedRef.current?.ownedId === replaces) unequip();
    }
    setBag((b) => [...b.filter((x) => x.ownedId !== tokenId && x.ownedId !== replaces), owned]);
    if (equip && owned.equip) {
      if (owned.equip.mode === 'pet') { resetPetPath(); setPetPos({ x: Math.max(0, player.x - 2), y: player.y }); }
      setEquipped(owned);
      if (owned.equip.mode === 'vehicle' && owned.equip.float) showToast('You can sail now!');
    }
  }

  // Sell `amount` of the shop's selected resource at its fixed price — the
  // same coin value the inventory shows for it (basePrice).
  function sellPick() {
    const m = modalRef.current;
    if (!m || m.t !== 'shop' || m.tab !== 'sell') return;
    const item = m.pick ?? ITEM_TYPES.find((t) => inv[t] > 0 && !UNSELLABLE.has(t));
    if (!item || inv[item] <= 0 || UNSELLABLE.has(item)) return;
    const n = Math.max(1, Math.min(m.amount, inv[item]));
    const total = n * basePrice(item);
    setInv((v) => ({ ...v, [item]: Math.max(0, v[item] - n) }));
    setMoney((mo) => mo + total);
    const left = inv[item] - n;
    setModal((cur) =>
      cur && cur.t === 'shop'
        ? {
            ...cur,
            // sold out: fall back to the first resource still in the bag
            pick: left > 0 ? item : null,
            amount: 1,
            line: `Thank you! That’s ${coins(total)} for ${itemCount(n, item)}.`,
          }
        : cur,
    );
  }

  function escClose() {
    // Payment Inventory: Esc closes the reminder first, otherwise it cancels
    const cur = modalRef.current;
    if (cur?.t === 'pay' && !cur.help) {
      void cancelPartCPayment();
      return;
    }
    setModal((m) => {
      if (!m) return m;
      if (m.t === 'detail' || m.t === 'detailOwned') return { t: 'inventory' };
      if (m.t === 'shop' && m.confirm) return { ...m, confirm: null, poor: false };
      if (m.t === 'storage') {
        return m.menuOpen ? { ...m, menuOpen: false } : { t: 'houseMenu', sel: m.slot };
      }
      if (m.t === 'pay') return { ...m, help: false };
      if (m.t === 'settings' && m.page) return { t: 'settings' };
      if (m.t === 'craft') {
        // Leaving the workshop always asks ([F] leave, Esc again = stay)
        return { ...m, confirmClose: !m.confirmClose };
      }
      if (m.t === 'paint') return { ...m, ask: m.ask ? undefined : 'close' }; // (so does the paint workshop)
      return null;
    });
  }

  function xClose() {
    if (modalRef.current?.t === 'pay') {
      void cancelPartCPayment(); // ✕ on the payment Inventory = Cancel
      return;
    }
    setModal((m) => {
      if (!m) return m;
      if (m.t === 'detail' || m.t === 'detailOwned') return { t: 'inventory' };
      if (m.t === 'craft') return { ...m, confirmClose: true };
      return null;
    });
  }

  // ---- unified option-window logic ----
  // Every modal that shows a selectable option list describes itself here, so
  // arrow-key/enter handling (and future option windows) stay consistent.
  function optInfo(
    m: Exclude<Modal, null>,
  ): { sel: number; n: number; upd: (sel: number) => Modal; go: (sel: number) => void } | null {
    if (m.t === 'dialog') {
      return { sel: m.sel, n: dialogOptions.length, upd: (s) => ({ ...m, sel: s }), go: confirmDialog };
    }
    if (m.t === 'crop') {
      const c = crops.find((x) => x.slot === m.slot);
      if (!c) return null;
      return { sel: m.sel ?? 0, n: cropOptions(c).length, upd: (s) => ({ ...m, sel: s }), go: (s) => cropPick(c, s) };
    }
    if (m.t === 'placed') {
      const p = placedItems.find((x) => x.id === m.id);
      if (!p) return null;
      return { sel: m.sel, n: placedOptions(p).length, upd: (s) => ({ ...m, sel: s }), go: (s) => placedPick(p, s) };
    }
    if (m.t === 'land') {
      return {
        sel: m.sel,
        n: 2,
        upd: (s) => ({ ...m, sel: s }),
        go: (s) => (s === 0 ? void questLand(m.x, m.y) : setModal(null)),
      };
    }
    if (m.t === 'houseMenu') {
      return {
        sel: m.sel,
        n: STORAGE_SLOTS,
        upd: (s) => ({ ...m, sel: s }),
        go: (s) => setModal({ t: 'storage', slot: s, sel: 0, menuOpen: false }),
      };
    }
    if (m.t === 'shop' && m.tab === 'buy') {
      if (NEW_DESIGN) {
        const a = buyActions(m);
        return { sel: Math.min(m.csel, a.length - 1), n: a.length, upd: (s) => ({ ...m, csel: s }), go: (s) => a[s]?.run() };
      }
      // 0 = Buy for …, 1 = Cancel
      return {
        sel: m.csel,
        n: 2,
        upd: (s) => ({ ...m, csel: s }),
        go: (s) => (s === 0 ? buyConfirm() : setModal(null)),
      };
    }
    if (m.t === 'shop' && m.tab === 'sell') {
      // (nothing to sell: only Cancel)
      if (NEW_DESIGN && !ITEM_TYPES.some((it) => inv[it] > 0 && !UNSELLABLE.has(it)))
        return { sel: 0, n: 1, upd: () => m, go: () => setModal(null) };
      // 0 = Sell for …, 1 = Cancel
      return {
        sel: m.csel,
        n: 2,
        upd: (s) => ({ ...m, csel: s }),
        go: (s) => (s === 0 ? sellPick() : setModal(null)),
      };
    }
    if (m.t === 'detailOwned') {
      const owned = bag.find((o) => o.ownedId === m.ownedId);
      if (!owned) return null;
      const { labels, pick } = ownedOptList(owned);
      if (labels.length === 0) return null;
      return {
        sel: m.sel,
        n: labels.length,
        upd: (s) => ({ ...m, sel: s }),
        go: (s) => pick(s),
      };
    }
    if (m.t === 'interact') {
      return {
        sel: m.sel,
        n: 2, // 0 = the action, 1 = Cancel
        upd: (s) => ({ ...m, sel: s }),
        // Close FIRST, then act: several interactions (the house's storage
        // menu, the shop, Mitchy's dialog) open a modal of their own, and
        // closing afterwards would immediately wipe it out again — both
        // setModal calls land in the same React batch, so the last one wins.
        go: (s) => {
          setModal(null);
          if (s === 0) doInteraction(m.ref);
        },
      };
    }
    return null;
  }

  function ownedAction(owned: OwnedItem) {
    if (owned.kind === 'token') {
      setModal({ t: 'craft', token: owned });
    } else if (equipped?.ownedId === owned.ownedId) {
      unequip();
      setModal({ t: 'inventory' });
    } else {
      equipOwned(owned);
    }
  }

  // Options for an owned item's detail panel (shared by keyboard + click).
  function ownedOptList(owned: OwnedItem): { labels: string[]; pick: (i: number) => void } {
    const isEquipped = equipped?.ownedId === owned.ownedId;
    // Any owned item can be placed in the world, except tokens (same
    // exclusion "Plant in garden" already uses — a token isn't a real object).
    const canPlace = owned.kind !== 'token';
    const labels: string[] = [];
    // the quest's water vehicle goes straight onto the water (a boat is
    // never held in the hand)
    const launchIt = canPlace && !!owned.equip?.float && !!questRef.current;
    if (owned.kind === 'token') labels.push('Use token');
    else if (owned.equip && !launchIt) labels.push(isEquipped ? 'Put away' : 'Equip');
    if (launchIt) labels.push(QL.launch);
    else if (canPlace) labels.push('Place on island');
    // (/1b) an image-crafted item can be painted by hand
    if (IMAGE_CRAFT && owned.bg) labels.push('Paint');
    return {
      labels,
      pick: (i) => {
        const label = labels[i];
        if (label === 'Plant in garden') return plantOwned(owned);
        if (label === 'Place on island') return startPlacement(owned);
        if (label === 'Paint') return setModal({ t: 'paint', ownedId: owned.ownedId });
        if (label === QL.launch) return isStep(questRef.current, 'vehicle') && !owned.free ? questLaunch(owned) : questDropBoat(owned);
        return ownedAction(owned);
      },
    };
  }

  // ---- farming ----
  function freeSlot(): number {
    for (let i = 0; i < plot.slots.length; i++) if (!crops.some((c) => c.slot === i)) return i;
    return -1;
  }

  function plantBase(it: ItemType, at?: number) {
    if (inv[it] <= 0) return;
    const slot = at !== undefined && !crops.some((c) => c.slot === at) ? at : freeSlot();
    if (slot < 0) {
      setModal(null);
      showToast('Garden bed full. Clear a spot to plant more.');
      return;
    }
    setInv((v) => ({ ...v, [it]: v[it] - 1 }));
    const crop =
      it === 'seed'
        ? (() => {
            // Mitchy's gift grows what was picked; any other seed a Sunbloom
            const kind = questRef.current?.seedKind ?? 'bloom';
            return seedCrop(slot, ITEM_SPRITES[kind], wt, kind);
          })()
        : createCrop(slot, ITEM_INFO[it].name, ITEM_SPRITES[it], 'plant', { kind: 'base', it }, wt);
    setCrops((cs) => [...cs, crop]);
    setModal(null);
    showToast(`${ITEM_INFO[it].name} planted!`);
    if (it === 'seed') questDone('plant', { seedCrop: crop.id });
  }

  function plantOwned(o: OwnedItem, at?: number) {
    const slot = at !== undefined && !crops.some((c) => c.slot === at) ? at : freeSlot();
    if (slot < 0) {
      setModal(null);
      showToast('Garden bed full. Clear a spot to plant more.');
      return;
    }
    setBag((b) => b.filter((x) => x.ownedId !== o.ownedId));
    if (equipped?.ownedId === o.ownedId) unequip();
    setCrops((cs) => [...cs, createCrop(slot, o.name, o.sprite, o.category, { kind: 'owned', item: o }, wt)]);
    setModal(null);
    showToast(`${o.name} planted!`);
  }

  // ---- free-form world placement (ghost cursor, mouse-driven) ----
  // The paint workshop's preview (craft/PaintFrame.tsx): the game behind the
  // panel, with the item set down on the free spot nearest to the player, at
  // the size it has when it is placed. A floating vehicle goes on the water
  // when there is some in reach.
  const paintRef = useRef<PaintHandle>(null);
  function paintSpot(it: ShopItem): Pt {
    const { wT, hT } = spriteTiles(it.sprite, it.scale, 0);
    const foot = player.y + PLAYER_T.hT;
    // feet level with the player's, a tile of air between them; right first
    const right = { x: player.x + PLAYER_T.wT + 1, y: foot - hT };
    const near = (ok: (c: Pt & { sprite: string[]; scale?: number; rotation: 0 }) => boolean) => {
      let best: Pt | null = null, bestCost = Infinity;
      for (let y = foot - hT - 6; y <= foot - hT + 6; y++)
        for (let x = player.x - wT - 8; x <= player.x + PLAYER_T.wT + 8; x++) {
          const gapX = Math.max(x - (player.x + PLAYER_T.wT), player.x - (x + wT));
          if (gapX < 1 && y < foot + 1 && y + hT > player.y - 1) continue; // on the player
          // outside the part of the world on screen: only when nothing else is free
          const off = x * TILE_CH < camX || (x + wT) * TILE_CH > camX + viewW || y * TILE_LN < camY || (y + hT) * TILE_LN > camY + viewH;
          const cost = (off ? 100 : 0) + Math.abs(gapX - 1) + 1.5 * Math.abs(y + hT - foot) + (x < player.x ? 0.5 : 0);
          if (cost < bestCost && ok({ x, y, sprite: it.sprite, scale: it.scale, rotation: 0 })) (best = { x, y }), (bestCost = cost);
        }
      return best;
    };
    return (
      (it.equip?.float ? near((c) => waterPlacementFits(c, ents, player)) : null) ??
      near((c) => placementFits(c, ents, undefined, plot)) ??
      right
    );
  }
  const paintWorld: PaintWorld = {
    el: () => stageRef.current,
    place: (it) => {
      const at = paintSpot(it);
      const wet = isWater(Math.floor(at.x + spriteTiles(it.sprite, it.scale).wT / 2), at.y + spriteTiles(it.sprite, it.scale).hT - 1);
      return (
        <>
          {!wet && (
            <div className="fence-shadows" style={{ '--fence-shadow': SHADOW.colour(), opacity: SHADOW.opacity.object } as React.CSSProperties}>
              {shadowRects({ ...at, sprite: it.sprite, bg: it.bg, scale: it.scale }, SHADOW_SHAPES.placed, TILE_CH, TILE_LN, GROUND_PER_LINE).map((r, i) => (
                <i key={i} style={{ left: `${r.left}ch`, width: `${r.width}ch`, top: `${r.top / GROUND_PER_LINE}em` }} />
              ))}
            </div>
          )}
          <PlacedItemView {...at} sprite={it.sprite} scale={it.scale} rotation={0} palette={it.palette} colors={it.colors} bg={it.bg} color={it.color} texture={it.textureModifier} shadow={wet} />
        </>
      );
    },
  };

  function startPlacement(o: OwnedItem) {
    setModal(null);
    // seed at the player's own tile so a valid-looking ghost exists before
    // the first mousemove ever fires
    setPlacing({ owned: o, x: player.x, y: player.y, rotation: 0 });
  }

  function cancelPlacement() {
    setPlacing(null);
  }

  function rotatePlacement() {
    setPlacing((s) => (s ? { ...s, rotation: (((s.rotation + 1) % 4) as 0 | 1 | 2 | 3) } : s));
  }

  function commitPlacement() {
    const p = placingRef.current;
    if (!p) return;
    const placed = ownedToPlaced(p.owned, p.x, p.y, p.rotation, `placed-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    setPlacedItems((ps) => [...ps, placed]);
    setBag((b) => b.filter((x) => x.ownedId !== p.owned.ownedId));
    if (equipped?.ownedId === p.owned.ownedId) unequip();
    setPlacing(null);
    showToast(`${p.owned.name} placed.`);
  }

  function pickupPlaced(id: string) {
    const p = placedItems.find((x) => x.id === id);
    if (!p) return;
    setPlacedItems((ps) => ps.filter((x) => x.id !== id));
    setBag((b) => [...b, placedToOwned(p, `own-${Date.now()}-${Math.floor(Math.random() * 1000)}`)]);
    showToast(`${p.name} returned to your inventory.`);
  }

  function toggleDoor(d: DoorId) {
    setDoors((ds) => ({ ...ds, [d]: !ds[d] }));
  }

  // The watering itself, with no tool check — shared by the player's can and
  // by a placed item's water_area action (which has no equipment to check).
  // A water-grown crop (its water bar) gets `add` on top of its live level
  // and its drop refilled; the player's pour adds through pourTick instead.
  function soakCrops(ids: Set<string>, add = 0.25) {
    const now = worldTime(timeCfgRef.current);
    setCrops((cs) =>
      cs.map((c) => {
        if (!ids.has(c.id)) return c;
        if (isFillCrop(c)) {
          const fill = Math.min(1, waterLevel(c, now).bar + add);
          const peak = Math.max(c.peak ?? c.fill ?? 0, fill);
          return { ...c, lastWateredAt: now, fill, fillAt: now, peak, ...(fill >= 1 ? { stage: 'ready' as const } : {}) };
        }
        // a dormant seed (an old save) starts growing now
        return { ...c, lastWateredAt: now, ...(c.dormant ? { dormant: false, plantedAt: now, care: { ...c.care, waterEveryMs: 10 * 60_000 } } : {}) };
      }),
    );
  }

  // Water crops (all growing ones, or just the given slot). Needs the can.
  function waterCrops(slot?: number) {
    if (equipped?.tool !== 'water') {
      showToast('Equip a watering tool first.');
      return;
    }
    const q = questRef.current;
    if (q && q.waterTool === equipped.ownedId && !q.filled) {
      showToast(QL.needFill);
      return;
    }
    const targets = crops.filter(
      (c) => c.stage === 'growing' && (slot === undefined || c.slot === slot),
    );
    if (targets.length === 0) {
      showToast('No plants need water here.');
      return;
    }
    soakCrops(new Set(targets.map((c) => c.id)), slot === undefined ? 0.25 : 0);
    if (slot === undefined || !targets.some(isFillCrop)) showToast(`Watered ${plural(targets.length, 'plant')}!`);
    // (a free watering can from /test waters, but doesn't count for the quest)
    if (q?.seedCrop && !equipped.free && targets.some((c) => c.id === q.seedCrop)) questDone('water');
  }

  // The harvest itself, with no UI side effects — shared by the player's own
  // harvest and by a placed item's harvest_area action, which fires for
  // several beds at once and must not stack a toast (or close a modal) per
  // crop. Returns what it yielded so the caller can word its own message.
  function reapCrop(slot: number): { text: string; it?: ItemType; n: number } | null {
    const c = crops.find((x) => x.slot === slot);
    if (!c || c.stage !== 'ready') return null;
    // Extra crops from any placed item covering this bed (already clamped).
    const bonus = fxFor(slot).yieldBonus;
    setCrops((cs) => cs.filter((x) => x.slot !== slot));
    if (c.harvest.kind === 'base') {
      const it = c.harvest.it;
      // a seed grows into ONE Sunbloom (20 coins, one crafting token), one
      // pumpkin (21) or three strawberries (7 each)
      const n = (it === 'strawberry' ? 3 : it === 'bloom' || it === 'pumpkin' ? 1 : 2) + bonus;
      setInv((v) => ({ ...v, [it]: v[it] + n }));
      return { text: itemCount(n, it), it, n };
    }
    const item = c.harvest.item;
    const n = 1 + bonus;
    // suffixed — Date.now() alone repeats when several land in one ms
    const copies = Array.from({ length: n }, (_, i) => ({
      ...item,
      ownedId: `own-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`,
    }));
    setBag((b) => [...b, ...copies]);
    return { text: `${item.name} × ${n}`, n };
  }

  function harvestCrop(slot: number) {
    const seed = crops.find((c) => c.slot === slot)?.id === questRef.current?.seedCrop;
    const yielded = reapCrop(slot);
    if (!yielded) return;
    if (seed) {
      questDone('harvest');
      // what the harvest fetches at the shop, and whether that is a crafting token
      if (yielded.it && !UNSELLABLE.has(yielded.it)) {
        const worth = yielded.n * basePrice(yielded.it);
        const tip = worth >= TOKEN_PRICE ? `Sell your harvest for ${coins(worth)}. That’s enough for a crafting token.` : `Sell your harvest for ${coins(worth)} at Mitchy’s shop.`;
        window.setTimeout(() => showToast(tip, 5000), 1800);
      }
    }
    showToast(`Harvested ${yielded.text}!`);
    setModal(null);
  }

  // A plant's choices: its one action (water / harvest / remove), then Back
  // a clicked placed item: what can be done with it, its yes first
  function placedOptions(p: PlacedItem): { label: string; key?: string; go?: () => void }[] {
    const back = { label: 'Cancel', key: 'Esc' };
    return quest?.boat?.id === p.id
      ? // the quest's boat: enter it, or take it back
        [
          { label: QL.boardYes, key: 'F', go: () => void questBoard(p.id) },
          { label: QL.stowYes, key: 'B', go: () => questStowBoat(p.id) },
          back,
        ]
      : [{ label: 'Return', key: 'F', go: () => pickupPlaced(p.id) }, back];
  }
  function placedPick(p: PlacedItem, i: number) {
    setModal(null);
    placedOptions(p)[i]?.go?.();
  }

  function cropOptions(c: PlantedCrop): string[] {
    return [c.stage === 'ready' ? 'Harvest' : c.stage === 'failed' ? 'Remove' : 'Water', 'Cancel'];
  }
  function cropPick(c: PlantedCrop, i: number) {
    if (i === 1) return setModal(null);
    if (c.stage === 'ready') harvestCrop(c.slot);
    else if (c.stage === 'failed') clearCrop(c.slot);
    else {
      waterCrops(c.slot);
      setModal(null);
    }
  }

  function clearCrop(slot: number) {
    setCrops((cs) => cs.filter((x) => x.slot !== slot));
    setModal(null);
    // the quest's own seed dried out: it comes back, and planting is the
    // step again, so the quest can always be finished
    const q = questRef.current;
    const wasQuestSeed = !!q?.seedCrop && crops.find((c) => c.slot === slot)?.id === q.seedCrop;
    const line = q ? questlineOf(q.part) : null;
    const plantStep = line ? line.steps.findIndex((st) => st.id === 'plant') : -1;
    if (q && wasQuestSeed && plantStep >= 0 && q.step > plantStep) {
      setInv((v) => ({ ...v, seed: v.seed + 1 }));
      setQuest({ ...q, step: plantStep, seedCrop: undefined });
      showToast('Dried plant removed. Your seed is back in your inventory.');
      return;
    }
    showToast('Dried plant removed.');
  }

  // ---- keyboard ----
  const handlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  handlerRef.current = (ev: KeyboardEvent) => {
    const k = ev.key.toLowerCase();
    // Ctrl+S: download-only backup — a true global shortcut, checked before
    // every other mode so it always works regardless of what else is going
    // on (same precedence reasoning as the ghost-mode check right below
    // it). !shiftKey leaves Ctrl+Shift+S ("Save As") to the browser.
    // The world editor (dev) owns the keyboard while it's open — WASD pans
    // the camera there instead of walking — and its Ctrl+S saves the world
    // files instead of downloading a backup. With it closed but unsaved
    // changes pending, Ctrl+S still saves those rather than the backup.
    if (import.meta.env.DEV && (editorOpenRef.current || (editorRef.current.dirty && (ev.ctrlKey || ev.metaKey) && k === 's'))) {
      editorRef.current.onKey(ev);
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && k === 's') {
      ev.preventDefault(); // stop the browser's native "Save Page" dialog
      if (!ev.repeat) downloadBackup();
      return;
    }
    // a hint: its picture modal takes Enter/F/Space (next) and Esc (close);
    // while the camera shows the way, nothing else
    if (hintCardRef.current) {
      if (!ev.repeat && (k === 'enter' || k === 'f' || k === ' ' || k === 'escape')) {
        ev.preventDefault();
        setHintCard(null);
      }
      return;
    }
    if (hintLockRef.current) return;
    // Full input lock while the save indicator is showing — the write/
    // download itself already completed synchronously inside
    // downloadBackup()/saveGameToStorage() above; this is purely honoring
    // "can't move nor interact" for the indicator's cosmetic duration.
    if (savingRef.current) return;
    // Intro Part B owns every key while it's running — including M, so
    // Mitchy's dialogue mentioning it only teaches the control, it doesn't
    // unlock it early. The cinematic's own dialogue box/name entry have
    // their own separate keydown listeners for advancing/choosing/typing.
    if (cinematicRef.current) return;
    // The map blocks world interaction while open, but M (and Esc) still
    // close it.
    if (mapOpenRef.current) {
      if (k === MAP_KEY || k === 'escape') {
        ev.preventDefault();
        setMapOpen(false);
      }
      return;
    }
    // Placement mode is deliberately NOT a Modal — the world stays visible
    // and interactive-looking behind the ghost — so it's checked first, ahead
    // of the modal branch below, and swallows every other key while active
    // (mouse-driven, not WASD).
    if (placingRef.current) {
      if (k === 'escape') { cancelPlacement(); return; }
      if (k === 'f') { rotatePlacement(); return; }
      if (k === 'enter') { if (placingValidRef.current) commitPlacement(); return; }
      return;
    }
    if (modal) {
      if (k === 'escape') {
        ev.preventDefault();
        escClose();
        return;
      }
      if (modal.t === 'storage') {
        const list = storageList(storages[modal.slot], inv);
        const n = list.length;
        const sel = Math.min(modal.sel, Math.max(0, n - 1));
        if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
          ev.preventDefault();
          if (n > 0) {
            const step = ev.key === 'ArrowDown' ? 1 : n - 1;
            setModal({ ...modal, sel: (sel + step) % n, menuOpen: false });
          }
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          if (n === 0) return;
          storageAct(modal.slot, list[sel]);
        }
        return;
      }
      // a question over an object doesn't hold the player: walking on closes it (the arrows pick)
      if (askAt && DIRS[k] && !k.startsWith('arrow')) {
        modalRef.current = null;
        setModal(null);
        if (!ev.repeat) holdStart(k);
        return;
      }
      const oi = optInfo(modal);
      if (oi) {
        if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
          ev.preventDefault();
          const step = ev.key === 'ArrowDown' ? 1 : oi.n - 1;
          setModal(oi.upd((oi.sel + step) % oi.n));
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          oi.go(oi.sel);
        } else if (modal.t === 'placed' && k === 'b' && oi.n === 3) {
          oi.go(1); // (the boat: B takes it back, as in the world)
        } else if (F_MODALS.has(modal.t) && k === 'f') {
          // [F] always means "yes" here, regardless of which option is
          // currently highlighted — not "confirm the highlighted one".
          ev.preventDefault();
          pressF();
        }
      } else if (
        (modal.t === 'inventory' || modal.t === 'detail' || modal.t === 'detailOwned') &&
        k === 'i'
      ) {
        setModal(null);
      } else if (modal.t === 'settings' && k === SETTINGS_KEY && !typing(ev)) {
        setModal(null);
      }
      return;
    }
    if (DIRS[k]) {
      if (!ev.repeat) holdStart(k);
    } else if (k === 'shift') setDash(true);
    else if (k === 'f') pressF();
    else if (k === 'b') {
      // the boat in reach goes back into the bag
      if (boatPrompt?.kind === 'board' && !cinematic && !hintLockRef.current) questStowBoat(boatPrompt.id);
    } else if (k === 'i') setModal({ t: 'inventory' });
    else if (k === SETTINGS_KEY) {
      if (!ev.repeat && !typing(ev)) setModal({ t: 'settings' });
    }
    else if (k === MAP_KEY) {
      if (!ev.repeat && !modal && !cineLockRef.current) setMapOpen(true);
    } else if (k === ' ') {
      ev.preventDefault(); // don't let the page scroll
      if (!ev.repeat) recentre(); // snap the camera back to the player
    }
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => handlerRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // ---- world-layer bubble/popup positions ----
  let bubbleEl = null;
  if (bubble) {
    // a plain rounded box above Mitchy's head, the same light surface as the
    // world's hover labels (.fpop), the text wrapped inside it
    const w = Math.min(bubble.width, bubble.text.length) + 2;
    const left = Math.max(0, Math.min(catDef.x * TILE_CH - 3, GROUND_W - w));
    bubbleEl = (
      <div className="bubble" style={{ left: `${left}ch`, top: `${Math.max(0, catDef.y * TILE_LN)}em`, maxWidth: `${bubble.width + 2}ch` }}>
        {bubble.text}
      </div>
    );
  }

  const nothingEnt = nothingId ? ents.find((e) => e.id === nothingId) : null;

  // ---- a click on something in the world (new design) ----
  // In reach: its question, over it. From farther away: only "Move closer to …" there. `key` names
  // the clicked thing for its box and outline: an entity's or a placed item's id, or slot-<n>.
  function worldClick(key: string) {
    if (cinematic || mapOpen || editorOpen || placing) return;
    const far = (name: string) => {
      if (riding) return; // (sailing: the click is the shore's, questShoreClick)
      window.clearTimeout(farTimer.current);
      setFarNote({ key, text: moveCloser(name) });
      farTimer.current = window.setTimeout(() => setFarNote(null), 2200);
    };
    const ask = (m: Modal) => {
      setFarNote(null);
      setModal(m);
    };
    const slot = /^slot-(\d+)$/.exec(key);
    if (slot) {
      const i = Number(slot[1]);
      const c = crops.find((x) => x.slot === i);
      if (!c || !plot.slots[i]) return;
      if (slotGap(plot.slots[i]) > 1) far(`the ${c.name.toLowerCase()}`);
      else ask({ t: 'crop', slot: i, sel: 0 });
      return;
    }
    const p = placedItems.find((x) => x.id === key);
    if (p) {
      const { wT, hT } = spriteTiles(p.sprite, p.scale, p.rotation);
      const gx = Math.max(p.x - (player.x + PLAYER_T.wT - 1), 0, player.x - (p.x + wT - 1));
      const gy = Math.max(p.y - (player.y + PLAYER_T.hT - 1), 0, player.y - (p.y + hT - 1));
      const boat = quest?.boat?.id === p.id;
      // (an item placed on another island can't be walked to: it comes back from here)
      const away = !boat && nearestIsland(player.x, player.y).idx !== nearestIsland(p.x, p.y).idx;
      if (Math.hypot(gx, gy) > BOARD_REACH && !away) far(boat ? 'the boat' : p.name);
      else ask({ t: 'placed', id: p.id, sel: 0 });
      return;
    }
    const e = ents.find((x) => x.id === key);
    if (!e) return;
    if (isPond(e)) {
      const pond = nearestPond();
      if (pond?.e.id === e.id && pond.gap <= POND_REACH) {
        setFarNote(null);
        fillAtPond();
      } else far('the pond');
      return;
    }
    const ref: InteractRef = { kind: 'entity', id: e.id };
    const copy = describeInteraction(ref, interactCtx);
    if (!copy) return;
    if (sitting?.id !== e.id && (!canInteract(e) || entGap(e) > entReach(e))) far(copy.name);
    // no "talk to Mitchy?" confirm: straight to his menu
    else if (e.kind === 'cat') {
      setFarNote(null);
      doInteraction(ref);
    } else ask({ t: 'interact', ref, sel: 0 });
  }
  // (the sprites are memoised and may keep an old render's handler: always through this ref)
  worldClickRef.current = worldClick;
  const hoverOn = (key: string) => (NEW_DESIGN ? { onMouseEnter: () => setHoverEnt(key), onMouseLeave: () => setHoverEnt((h) => (h === key ? null : h)) } : {});
  // what the open question or the note belongs to
  const askKey = !NEW_DESIGN || !modal ? null : modal.t === 'interact' && modal.ref.kind === 'entity' ? modal.ref.id : modal.t === 'placed' ? modal.id : modal.t === 'crop' ? `slot-${modal.slot}` : null;
  const askAt = NEW_DESIGN && !!modal && F_MODALS.has(modal.t);
  const heldKey = askKey ?? farNote?.key ?? null;
  // its drawn box in the world (ch / em): the question and the note stand over it
  function worldBox(key: string | null): IaBox | null {
    if (modal?.t === 'land') return { x: modal.x * TILE_CH, y: modal.y * TILE_LN, w: TILE_CH, h: TILE_LN };
    if (!key) return null;
    const slot = /^slot-(\d+)$/.exec(key);
    if (slot) {
      const i = Number(slot[1]);
      const s = plot.slots[i];
      const c = crops.find((x) => x.slot === i);
      if (!s || !c) return null;
      const look = cropLook(c, wt, fxFor(i));
      const cols = Math.max(...look.sprite.map((l) => l.length));
      const h = look.palette ? (look.sprite.length * (look === CROP_ART.sprout ? 1 : 1.75) * TILE_CH) / cols : TILE_LN;
      // over its water bar or badge too
      const top = Math.min((s.y + 1) * TILE_LN - h, s.y * TILE_LN - 1.65);
      return { x: s.x * TILE_CH, y: top, w: TILE_CH, h: (s.y + 1) * TILE_LN - top };
    }
    const p = placedItems.find((x) => x.id === key);
    if (p) {
      const { wT, hT } = spriteTiles(p.sprite, p.scale, p.rotation);
      return { x: p.x * TILE_CH, y: p.y * TILE_LN, w: wT * TILE_CH, h: hT * TILE_LN };
    }
    const e = ents.find((x) => x.id === key);
    if (!e) return null;
    const a = iaAsset(e);
    const door = a && IA_DOORS.has(a) ? iaDoorOf(e, a) : null;
    return door ? iaRectsBox(door.host, door.rects) : iaEntBox(e);
  }

  // ---- the interaction outline (new design) ----
  // what is in reach (its outline and F) and what is under the mouse (its outline); the filters
  // used this render are collected in iaCol and drawn once at the end of the world (iaDefs)
  const iaCol: IaFilt[] = [];
  function iaAsset(e: Ent): string | null {
    if (e.kind === 'gate') return openGates.has(e.id) ? 'gate-open' : 'gate-closed';
    if (isPond(e)) return 'pond';
    if (!e.interactable || IA_SKIP_KINDS.has(e.kind)) return null;
    if (e.id === 'house-door') return 'house-door';
    if (e.kind === 'shop') return 'shop-door';
    if (e.kind === 'hotspot') return null;
    // a placed asset (the coconut palm…): by its slug
    return e.kind === 'decor' && e.asset ? e.asset : e.kind;
  }
  const iaOn = NEW_DESIGN && !cineLock && !nothingEnt && !modal;
  const iaRef = promptTarget?.ref;
  const iaNearEnt =
    iaOn && !sitting && iaRef
      ? iaRef.kind === 'entity'
        ? ents.find((e) => e.id === iaRef.id)
        : iaRef.kind === 'door'
          ? ents.find((e) => e.kind === 'gate')
          : undefined
      : undefined;
  const iaNearPond = iaOn && pondPrompt ? pondPrompt.e.id : null;
  // (a glyph pond is drawn with the other objects; the old pond kind by PondLayer)
  const iaNearId = iaNearEnt && iaAsset(iaNearEnt) ? iaNearEnt.id : iaNearPond && pondPrompt?.e.kind !== 'pond' ? iaNearPond : null;
  const iaNearSlot = iaOn && iaRef?.kind === 'crop' ? iaRef.slot : null;
  const iaNearBoat = iaOn && boatPrompt?.kind === 'board' ? (quest?.boat?.id ?? null) : null;
  // under the mouse, from any distance; and what the open question or the note belongs to
  const iaHoverId = iaOn && !mapOpen && !editorOpen && hoverEnt && !ents.some((e) => e.id === hoverEnt && e.fallFrom) ? hoverEnt : null;
  const anchorBox = askAt || farNote ? worldBox(heldKey) : null;
  const fruitFalling = ents.some((e) => e.fallFrom);
  const iaOutlined = new Set<string>([iaNearId, iaHoverId, heldKey].filter((x): x is string => !!x));
  // a door drawn on a building: its ring (and, in reach, its F) over the building
  function iaDoorOf(e: Ent, asset: string): { host: Ent; rects: [number, number, number, number][] } | null {
    // (its box, interactLook.ts region: a rectangle round the whole door)
    const host = asset === 'house-door' && e.kind !== 'house' ? ents.find((x) => x.kind === 'house') : e;
    const r = iaItem(asset).region;
    return host && r ? { host, rects: [r] } : null;
  }
  // the editor's gallery (Interact tab): one of each asset, drawn by the game's own sprites with its
  // outline and F always on; drag an F to place it for that asset
  function iaGallery(sel: string | null, onSel: (id: string) => void) {
    const col: IaFilt[] = [];
    const cells: ReactNode[] = [];
    const MAXW = 150, MAXH = 96;
    // dragging an F nudges it for that asset (fOff, world px)
    const drag = (id: string, px: number) => (ev: React.PointerEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      onSel(id);
      const [ox, oy] = iaItem(id).fOff;
      const sx = ev.clientX, sy = ev.clientY;
      const move = (m: PointerEvent) =>
        setIaItem(id, { fOff: [Math.round((ox + (m.clientX - sx) / px) * 10) / 10, Math.round((oy + (m.clientY - sy) / px) * 10) / 10] });
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    };
    // a cell: the stage's font size fits the sample in; px = stage px per world px
    const cell = (id: string, wCh: number, hEm: number, body: (px: number, kEff: (k: number) => number) => { node: ReactNode; box: IaBox }, fz = 0) => {
      // (room above for the F)
      const g = iaLook().global;
      const f = Math.min(14, MAXW / (wCh * CH_EM), (MAXH - g.fY - 12) / hEm);
      const px = f / 14;
      const { node, box } = body(px, (k) => k / px);
      cells.push(
        <div key={id} className={'ia-cell' + (sel === id ? ' on' : '')} onClick={() => onSel(id)} title={id}>
          <div className="ia-stage" style={{ fontSize: f, width: `${wCh}ch`, height: `${hEm}em`, marginTop: (g.fY + 12) * px }}>
            {node}
            {iaBadgeEl('f', box, id, fz, px, drag(id, px))}
          </div>
          <span>{id}</span>
        </div>,
      );
    };
    const at0 = (e: Ent): Ent => ({ ...e, x: 0, y: 0 });
    const entCell = (id: string, src: Ent | undefined) => {
      if (!src) return;
      const e = at0(src);
      const k = e.scale ?? 1;
      const cw = Math.max(...e.sprite.map((l) => l.length));
      const door = IA_DOORS.has(id) ? iaDoorOf(e, id) : null;
      const box = door ? iaRectsBox(door.host, door.rects) : iaEntBox(e);
      // a door: a cut-out round it, so it shows at a readable size (not the whole building)
      const m = 8 * k;
      const view: IaBox = door ? { x: box.x - m, y: box.y - m, w: box.w + 2 * m, h: box.h + 2 * m } : { x: 0, y: 0, w: cw * k, h: e.sprite.length * k };
      cell(id, view.w, view.h, (px, kEff) => ({
        node: (
          <div className="ia-clip" style={{ width: `${view.w}ch`, height: `${view.h}em`, overflow: door ? 'hidden' : 'visible' }}>
            <div style={{ position: 'absolute', left: `${-view.x}ch`, top: `${-view.y}em` }}>
              <EntSprite
                kind={e.kind}
                className={'ent ' + e.kind}
                style={{ ...entPlacement(e), zIndex: 1, ...(door || pondOutline(e) ? {} : { filter: iaFilterUrl(col, id, kEff(k)) }) }}
                sprite={e.sprite}
                colors={e.colors}
                palette={themedPalette(e.palette)}
                bg={e.bg}
                overlay={e.overlay}
                solidCells={!!e.bg || ['house', 'cat', 'shop', 'gate', 'bench'].includes(e.kind)}
                perCell={e.kind === 'flowerplus' || e.kind === 'house'}
                charW={dims.charW}
                lineH={dims.lineH}
                res={dims.scale * k * (window.devicePixelRatio || 1)}
              />
              {iaPondEl('pond', e, { ...entPlacement(e), zIndex: 2 }, col, kEff(k))}
              {door && iaDoorEl('door', door.host, door.rects, id, 2, col, kEff(k))}
            </div>
          </div>
        ),
        box: { ...box, x: box.x - view.x, y: box.y - view.y },
      }), pondOutline(e)?.crown ? 3 : door ? 2 : 0); // a door's F lies over the building, as in the game
    };
    const first = (pred: (e: Ent) => boolean) => ents.find(pred) ?? structEnts.find(pred);
    entCell('flowerplus', first((e) => e.kind === 'flowerplus'));
    // the coconut palm, and one of its coconuts as it lies once shaken down
    const palm = first((e) => e.asset === 'palm-coconut');
    if (palm) entCell('palm-coconut', palm);
    entCell('coconut', first((e) => e.kind === 'coconut') ?? (palm ? fruitEnts(palm)[0] : undefined));
    entCell('bench', first((e) => e.kind === 'bench'));
    entCell('cat', first((e) => e.kind === 'cat'));
    const gate = structEnts.find((e) => e.kind === 'gate');
    entCell('gate-closed', gate);
    entCell('gate-open', gate && openGateLook(gate));
    const house = first((e) => e.kind === 'house');
    if (house) entCell('house-door', house);
    entCell('shop-door', first((e) => e.kind === 'shop'));
    const pond = first((e) => isPond(e));
    if (pond && pond.kind !== 'pond') entCell('pond', pond);
    else if (pond) {
      const e = at0(pond);
      const k = e.scale ?? 1;
      const cw = Math.max(...e.sprite.map((l) => l.length));
      cell('pond', cw * k, e.sprite.length * k, (px, kEff) => ({
        node: <PondLayer ent={e} charW={dims.charW} lineH={dims.lineH} res={dims.scale * (window.devicePixelRatio || 1)} iaStyle={{ zIndex: 1, filter: iaFilterUrl(col, 'pond', kEff(k)) }} />,
        box: iaEntBox(e),
      }));
    }
    for (const [name, look] of Object.entries(CROP_ART)) {
      if (!look.palette) continue;
      const id = `crop-${name}`;
      const cols = Math.max(...look.sprite.map((l) => l.length));
      const rows = look.sprite.length;
      const k = ((look === CROP_ART.sprout ? 1 : 1.75) * TILE_CH) / cols;
      cell(id, cols * k, rows * k, (px, kEff) => ({
        node: (
          <SolidSpriteCanvas
            className="crop-art"
            style={{ left: 0, top: 0, zIndex: 1, scale: `${k}`, transformOrigin: '0 0', filter: iaFilterUrl(col, id, kEff(k)) }}
            sprite={look.sprite}
            colors={look.colors ?? []}
            palette={look.palette}
            charW={dims.charW}
            lineH={dims.lineH}
            res={dims.scale * k * (window.devicePixelRatio || 1)}
            outline={null}
          />
        ),
        box: { x: 0, y: 0, w: cols * k, h: rows * k },
      }));
    }
    const boat = quest?.boat ? placedItems.find((p) => p.id === quest.boat!.id) : undefined;
    if (boat) {
      const k = boat.scale ?? 1;
      const cw = Math.max(...boat.sprite.map((l) => l.length));
      cell('boat', cw * k, boat.sprite.length * k, (px, kEff) => ({
        node: <PlacedItemView x={0} y={0} sprite={boat.sprite} scale={boat.scale} rotation={0} palette={boat.palette} colors={boat.colors} bg={boat.bg} color={boat.color} iaStyle={{ filter: iaFilterUrl(col, 'boat', kEff(k)) }} />,
        box: { x: 0, y: 0, w: cw * k, h: boat.sprite.length * k },
      }));
    }
    return (
      <div className="ia-gal">
        {cells}
        {iaDefs(col)}
      </div>
    );
  }
  // where an object's F label hangs (ch, em): its top-right corner, or, for
  // kinds in LABEL_BESIDE, beside the drawn shape partway down (a palm: at the
  // top of its trunk, under the crown), right of what's drawn there
  // `left`: the mirrored spot on its left side instead (its `right` is then
  // where the label's right edge goes - see labelLeft / .fpop.left)
  function entLabelAnchor(ent: Ent, left = false): { right: number; top: number } {
    const k = ent.scale ?? 1;
    const side = !ent.rotation ? LABEL_BESIDE[ent.kind] : undefined;
    if (side) {
      const r = Math.round(side * ent.sprite.length);
      const rows = ent.sprite.slice(Math.max(0, r - 3), r).filter((l) => l.trim());
      const top = ent.y * TILE_LN + k * r;
      if (left) return { right: ent.x * TILE_CH + k * (Math.min(...rows.map((l) => l.length - l.trimStart().length)) - 1), top };
      return { right: ent.x * TILE_CH + k * (Math.max(...rows.map((l) => l.trimEnd().length)) + 1), top };
    }
    if (left) return { right: ent.x * TILE_CH, top: ent.y * TILE_LN };
    return {
      right: ent.rotation
        ? (ent.x + spriteTiles(ent.sprite, k, ent.rotation).wT) * TILE_CH
        : ent.x * TILE_CH + k * Math.max(...ent.sprite.map((l) => l.length)),
      top: ent.y * TILE_LN,
    };
  };
  // Is the player right of this span (tiles)? Then an F label goes on its
  // left, away from the player.
  function labelLeft(x0: number, wT: number) {
    return player.x + PLAYER_T.wT / 2 > x0 + wT / 2;
  }
  // (by what's drawn: a sprite's blank margins don't count)
  function entLabelLeft(e: Ent) {
    if (e.rotation) return labelLeft(e.x, spriteTiles(e.sprite, e.scale, e.rotation).wT);
    const k = e.scale ?? 1;
    const rows = e.sprite.filter((l) => l.trim());
    const lead = Math.min(...rows.map((l) => l.length - l.trimStart().length));
    const end = Math.max(...rows.map((l) => l.trimEnd().length));
    return labelLeft(e.x + (k * lead) / TILE_CH, (k * (end - lead)) / TILE_CH);
  }

  // ---- camera: follows the player, clamped to the map edges ----
  const viewW = dims.viewW / zoom; // world chars visible (measured, not fixed)
  const viewH = dims.viewH / zoom; // world lines visible
  const pcx = (player.x + PLAYER_T.wT / 2) * TILE_CH + rigNudge.x;
  const pcy = (player.y + PLAYER_T.hT / 2) * TILE_LN + rigNudge.y;
  // The camera follows the player, plus whatever pan the zoom introduced. The
  // pan is free (the player may be off screen); only the map edges clamp it.
  const panX = pan.x;
  const panY = pan.y;
  const camX = clampCam(pcx + panX, viewW, GROUND_W);
  const camY = clampCam(pcy + panY, viewH, GROUND_H);
  // keep the wheel handler's snapshot current (read at event time, not render)
  camRef.current = { zoom, minZoom, pcx, pcy, panX, panY, camX, camY, dims };
  const speedMult = equipped?.equip?.mode === 'vehicle' ? (equipped.equip.speedMult ?? 1) : 1;
  // step cadence in seconds; slowed while gliding along a collider so the
  // transition matches the (also-slowed) step rate and stays continuous.
  // Scaled by the LAST step's actual direction so a vertical or diagonal step
  // takes proportionally longer, covering more true pixels in the same time
  // as a horizontal one — see speedScale/CELL_ASPECT above.
  const stepDur =
    (((dash ? DASH_MS : WALK_MS) * speedMult) / 1000) *
    (sliding ? GLIDE_SLOW : 1) *
    speedScale(lastDelta[0], lastDelta[1]);
  // The glide runs slightly LONGER than the step cadence so the tween is still
  // in flight when the next step lands — otherwise the sprite finishes early
  // and pauses for the frame-quantised gap before the next step, a stutter
  // that's worst while sprinting (shortest cadence). +25ms clears a ~16ms
  // frame of jitter with margin. Rig and camera share it to stay in lockstep.
  const glideDur = stepDur + 0.025;
  // Shared by the camera AND the player-rig. While a camTween override is
  // running (zoom/recentre), the rig must use the SAME duration+easing —
  // otherwise moving during that ~150-320ms window makes the rig glide on
  // glideDur/linear while the camera re-centers on a different curve, a
  // visible desync between the two that reads as the player lagging behind
  // (or ahead of) the camera. Outside a tween, both fall back to glideDur.
  const worldTransition =
    camTween === 'zoom'
      ? `transform ${ZOOM_MS}ms ease-out`
      : camTween === 'recentre'
        ? `transform ${RECENTRE_MS}ms ease-in-out`
        : camTween === 'hint'
          ? `transform ${HINT_GLIDE_MS}ms ease-in-out`
          : `transform ${glideDur}s linear`;

  // The current walk-cycle frame, if any (see walkDir/walkFrame above) —
  // swapped in for the static portrait while W/A/S/D is held, with its own
  // palette. It's a different reference pass from PLAYER's own straw-hat art
  // (see the WALK CYCLES comment in sprites.ts) with a different character
  // grid, so it's rescaled below to match PLAYER's on-screen height rather
  // than reusing PLAYER_SCALE as-is — otherwise the character would visibly
  // grow or shrink the instant you start/stop walking.
  // sailing the boat: the player stands still in it, no walk cycle
  // walking down sprinting (Shift): the frames without the peeking sole (sprites.ts)
  const cycle =
    walkDir && !(quest?.riding && quest.boat) && !watering
      ? walkDir === 'down' && dash
        ? { ...WALK_CYCLES.down, frames: S.WALK_DOWN_SPRINT_FRAMES }
        : WALK_CYCLES[walkDir]
      : null;
  // seated on a bench (once there): the sit frames, when they exist
  const sit = sitting && !walkDir && S.SIT_ANIM ? S.SIT_ANIM : null;
  const walkAnim = sit
    ? { frame: sit.frames[Math.min(sitFrame, sit.frames.length - 1)], palette: sit.palette, padTop: sit.padTop }
    : cycle
      ? { frame: cycle.frames[walkFrame], palette: cycle.palette, padTop: cycle.padTop }
      : null;
  // watering: its frame instead (same canvas as the walk frames)
  const waterFrame = watering ? watering.anim.frames[WATER_POSE[watering.phase]] : null;
  const baseSprite = waterFrame ? waterFrame.sprite : walkAnim ? walkAnim.frame.sprite : character.sprite;
  const baseColors = waterFrame ? waterFrame.colors : walkAnim ? walkAnim.frame.colors : character.colors;
  const basePalette = waterFrame ? watering!.anim.palette : walkAnim ? walkAnim.palette : character.palette;
  // Which cells are the shirt/shorts for whatever's currently on screen —
  // baked directly into each walk frame / the static portrait (see
  // sprites.ts's WalkFrame and PLAYER_SHIRT_MASK/PLAYER_SHORTS_MASK), not
  // looked up from a hand-maintained table.
  const baseShirtMask = waterFrame ? waterFrame.shirtMask : walkAnim ? walkAnim.frame.shirtMask : character.shirtMask;
  const baseShortsMask = waterFrame ? waterFrame.shortsMask : walkAnim ? walkAnim.frame.shortsMask : character.shortsMask;
  // Outfit recolor (see outfit.ts) — a no-op passthrough (same objects back)
  // when nothing's been picked yet, so this costs nothing for most players.
  const recolored = useMemo(
    () => applyOutfit(baseSprite, baseColors, basePalette, baseShirtMask, baseShortsMask, outfit),
    [baseSprite, baseColors, basePalette, baseShirtMask, baseShortsMask, outfit],
  );
  const displaySprite = recolored.sprite;
  const displayColors = recolored.colors;
  const displayPalette = recolored.palette;
  // The HUD avatar (bottom-left) always shows the STATIC portrait, even
  // while walking (it's not animated), so it needs its own recolor rather
  // than reusing `recolored` above — that one follows whichever walk frame
  // is currently on screen. Same outfit, same masks, just always applied to
  // character.face/faceColors instead of baseSprite/baseColors.
  const avatarRecolored = useMemo(
    () =>
      applyOutfit(
        character.face,
        character.faceColors,
        character.palette,
        character.shirtMask,
        character.shortsMask,
        outfit,
      ),
    [character.face, character.faceColors, character.palette, character.shirtMask, character.shortsMask, outfit],
  );

  // The player sprite is drawn at PLAYER_SCALE (world.ts), same trick as the
  // palm/house/bridge: keep the full sampled character grid and shrink it
  // with CSS `scale`, pivoting on the bottom-centre (see .player-sprite in
  // styles.css) so the player's FEET stay planted at its tile position
  // instead of the render's top-left corner. offX/offY are what keep the
  // shrunk sprite's visual top-left lined up with that pivot math — same
  // formula the generic Ent renderer uses for every other scaled entity.
  //
  // The height-match ratio below is over CONTENT rows only (displaySprite's
  // length minus its padTop) — a walk frame's array can be taller than what
  // it actually draws, padded with blank rows to give a limb room to
  // translate upward (see WALK_DOWN_PAD_TOP's comment in sprites.ts).
  // Dividing by the full padded length would size the character as if it
  // were that much taller than it really is and shrink it below the static
  // portrait the instant you start walking.
  const contentRows = displaySprite.length - (walkAnim?.padTop ?? 0);
  const playerK = walkAnim || waterFrame ? (PLAYER_SCALE * character.sprite.length) / contentRows : PLAYER_SCALE;
  const playerW = Math.max(...displaySprite.map((l) => l.length));
  const playerOffX = ((1 - playerK) * playerW) / 2;
  // Anchor math uses the FULL padded height, not contentRows — the padding
  // is real empty rows at the top of the rendered box, and scale() shrinks
  // the whole box uniformly, so the bottom-anchor offset must match what's
  // actually on screen or the feet drift off their tile.
  const playerOffY = (1 - playerK) * displaySprite.length;

  // Attachment sockets, in the SPRITE's own unscaled char grid — roughly the
  // right shoulder/hand, where the overalls meet the shirt. Proportional to
  // the sprite's own size (not a fixed magic number) so they track future
  // art changes, but this is still an approximation for a 44x22 portrait,
  // not a precise joint the way the old 8x6 sprite's rows were. Pinned to the
  // STATIC portrait's own grid (not displaySprite) so an equipped item's
  // socket doesn't jump around as the walk cycle swaps in differently-sized
  // frames.
  const idleW = Math.max(...character.sprite.map((l) => l.length));
  const HAND_X = Math.round(idleW * 0.73);
  const HAND_Y = Math.round(character.sprite.length * 0.82);

  // The three planetary buttons, in orbit order (top -> right). Order matches
  // ORBIT_ANGLES / ORBIT_POS. `keep` = don't collapse the orbit on click
  // (the hand slot opens its own popup right next to itself).
  // `tint` fills the button's circle (no outline — see .hud-orbit-btn), one
  // colour per slot so each reads at a glance the way the design sketch does.
  // Hue follows the sketch; LIGHTNESS is set against each icon's own art,
  // which has its colours baked in: the gear is light (median luminance ~196)
  // so it needs a deep disc, the bag is dark (~106) so it needs a pale one,
  // and the hand is near-white (~238) and sits on the sketch's orange as-is.
  // Matching the sketch's lightness instead made the gear and bag vanish.
  const ORBIT_ITEMS = [
    {
      id: 'settings',
      label: 'SETTINGS',
      tint: '#6b6b94',
      node: <IconGear size={28} />,
      keep: false,
      run: () => setModal({ t: 'settings' }),
    },
    {
      id: 'inventory',
      label: 'INVENTORY',
      tint: '#e0a9b0',
      node: <IconBag size={28} />,
      keep: false,
      run: () => setModal({ t: 'inventory' }),
    },
    {
      id: 'hand',
      label: 'HAND SLOT',
      tint: '#e2894a',
      // shows the equipped item itself, scaled whole into the disc; falls back
      // to the hand icon when empty
      node: equipped ? (
        <FitSprite
          className="hud-orbit-fit"
          look={{ sprite: equipped.sprite, colors: equipped.colors, palette: equipped.palette, bg: equipped.bg, color: equipped.color, texture: equipped.textureModifier }}
          fill={1}
          maxScale={1.2}
          cells={!!equipped.bg}
        />
      ) : (
        <IconHand size={28} />
      ),
      keep: true,
      run: () => setHandMenu((v) => !v),
    },
  ];

  // Avatar art: the FACE crop, not the full body — at 44x22 the full sampled
  // player sprite is far too big to fit a 104px circle at any legible font
  // size, the way the old 7x3 sprite comfortably could. Every row padded to
  // the same width so the <pre> box is exactly the sprite's grid (no
  // max-content slack to drift inside of).
  const avatarCols = Math.max(...character.face.map((l) => l.length));
  const avatarSprite = character.face.map((l) => l.padEnd(avatarCols, ' '));

  const timeStr = formatWorldTime(wt);

  // ---- GameMap's character registry (player + Mitchy today) ----
  // A future NPC is added here — id, display name, a live-position getter,
  // a head representation (sprite/colors/palette or a plain `color` for a
  // mono sprite like Mitchy's) and nothing else needs to change in
  // GameMap.tsx itself.
  const mapCharacters: MapCharacterEntry[] = useMemo(
    () => [
      {
        id: 'player',
        name: playerName,
        getPos: () => playerRef.current,
        sprite: avatarSprite,
        colors: avatarRecolored.colors,
        palette: avatarRecolored.palette,
        // drawn like the HUD avatar: solid, the eyes dark
        solid: true,
        eyeRow: 14,
        ringColor: 'var(--ui-accent)',
        // the map draws them as they stand in the world
        body: { sprite: displaySprite, colors: displayColors, palette: displayPalette, scale: playerK, solid: true },
      },
      {
        id: 'cat',
        name: MITCHY_NAME,
        // `catDef` (from `ents`) already reflects mitchyPos — see the ents
        // useMemo's 'cat' override above — so this is always his true
        // current position, cinematic or not.
        getPos: () => catDef,
        sprite: S.MITCHY_FACE,
        colors: S.MITCHY_FACE_COLORS,
        palette: S.MITCHY_PALETTE,
        solid: true,
        ringColor: 'var(--ui-petal-core)',
        body: { sprite: catDef.sprite, colors: catDef.colors, palette: catDef.palette, scale: catDef.scale ?? 1 },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mitchyRev: his look changed
    [playerName, avatarSprite, avatarRecolored, catDef, mitchyRev, displaySprite, displayColors, displayPalette, playerK],
  );

  return (
    <div className={'app' + (cineLock ? ' cine-lock' : '') + (START_EDITOR ? ' start-editor' : '')}>
      {/* HUD overlay — floats above the world; only its controls take clicks */}
      <div
        className="hud"
        style={{ '--hud-avatar': `${HUD_AVATAR}px`, '--hud-btn': `${HUD_BTN}px` } as React.CSSProperties}
      >
        <div className="hud-tl">
          <div className="hud-time">
          <div className={'hud-clock' + (isNightOf(wt) ? ' night' : '')}>
            {isNightOf(wt) ? (
              <MoonIcon className="hud-clock-icon" />
            ) : (
              <SunIcon className="hud-clock-icon" />
            )}
            <span className="hud-clock-time">{timeStr}</span>
          </div>
          {NEW_DESIGN && saveFailed && (
            <button className="hud-saved" onClick={saveFailedNote}>
              <SaveIcon className="hud-saved-icon" />
              Couldn’t save progress
            </button>
          )}
          {NEW_DESIGN && !saveFailed && lastSavedLabel(lastSaved) && (
            <div className="hud-saved">
              <SaveIcon className="hud-saved-icon" />
              {lastSavedLabel(lastSaved)}
            </div>
          )}
          </div>
          {questObjective && questLine && !questHidden && !cinematic && (
            <QuestPanel
              objective={questObjective}
              onHint={runHint}
              hintBusy={!!hintRun}
              blinkControls={blinkControls}
              blinkQuest={blinkQuest}
              seen={seenStep ? objectiveById(seenStep) : null}
              onSeen={setSeenStep}
              task={questTask}
              sub={questSub}
              progress={questObjective.target ? { n: quest!.gathered, of: questObjective.target } : undefined}
              open={questOpen}
              view={questView}
              controls={CONTROLS}
              onToggle={() => {
                setBlinkQuest(false);
                if (questView === 'quest') setQuestOpen((o) => !o);
                else {
                  setQuestView('quest');
                  setQuestOpen(true);
                }
              }}
              onControls={() => {
                if (questView === 'controls' && questOpen) {
                  // the new design: the picked bookmark folds the paper in (as the quest one does)
                  if (NEW_DESIGN) setQuestOpen(false);
                  else setQuestView('quest');
                  setBlinkQuest(false);
                } else {
                  setQuestView('controls');
                  setQuestOpen(true);
                  // points the way back to the quest - only on the first step
                  setBlinkQuest(!!quest && isStep(quest, 'explore'));
                }
              }}
            />
          )}
        </div>

        {saving && (
          <div className="hud-tc">
            <SaveIcon className="hud-tc-icon" />
            <span className="hud-tc-label">{saving}</span>
          </div>
        )}

        <div className="hud-bl" style={letterboxVisible ? { visibility: 'hidden' } : undefined}>
          <div className="hud-avatar-wrap">
            <button
              className="hud-avatar"
              title={character.name}
              aria-expanded={orbitOpen}
              aria-label="player menu"
              onClick={() => {
                setOrbitOpen((o) => !o);
                setHandMenu(false);
              }}
            >
              {/* The face crop fills (and slightly overflows) the circle —
                  .hud-avatar clips it with overflow:hidden. Rows are padded
                  to one width and the box is pinned to an exact `ch` count:
                  with ragged rows the <pre> is sized by max-content, and any
                  slack in that box makes flex centre the BOX while the ink
                  sits off to one side. */}
              {/* drawn exactly like the player in the world (same canvas,
                  light shade, no glyph ring and .player-sprite filter), so the Theme's
                  player saturation, the outfit colours etc. show here too */}
              <SolidSpriteCanvas
                className="player-sprite hud-avatar-art"
                style={{ position: 'relative', width: `${avatarCols}ch` }}
                sprite={avatarSprite}
                colors={avatarRecolored.colors}
                palette={avatarRecolored.palette}
                eyeRow={14}
                shade={PLAYER_SHADE}
                outline={null}
                charW={HUD_AVATAR_FONT * CH_EM}
                lineH={HUD_AVATAR_FONT}
                res={2 * (window.devicePixelRatio || 1)}
              />
            </button>

            <div className={'hud-orbit' + (orbitOpen ? ' open' : '')} aria-hidden={!orbitOpen}>
              {/* dashed connectors, trimmed so they stop at the button rims */}
              <svg
                className="hud-orbit-arcs"
                viewBox={ORBIT_VIEWBOX}
                width={ORBIT_BOX}
                height={ORBIT_BOX}
                style={{ left: -ORBIT_C, top: -ORBIT_C }}
              >
                {ORBIT_ARCS.map((d, i) => (
                  <path key={i} d={d} />
                ))}
              </svg>

              {ORBIT_ITEMS.map((it, i) => (
                <div
                  key={it.id}
                  className="hud-orbit-item"
                  style={
                    {
                      '--tx': `${ORBIT_POS[i].x}px`,
                      '--ty': `${ORBIT_POS[i].y}px`,
                      '--btn-tint': it.tint,
                      transitionDelay: `${i * 45}ms`,
                    } as React.CSSProperties
                  }
                >
                  <button
                    className="hud-orbit-btn"
                    aria-label={it.label}
                    tabIndex={orbitOpen ? 0 : -1}
                    onClick={() => {
                      if (!it.keep) {
                        setOrbitOpen(false);
                        setHandMenu(false);
                      }
                      it.run();
                    }}
                  >
                    {it.node}
                  </button>
                  {/* (new design) clicked, the hand slot's label gives way to the
                      one thing that can be done with it */}
                  {NEW_DESIGN && it.id === 'hand' && handMenu ? (
                    <button
                      className="hud-hand-btn"
                      onClick={() => {
                        setHandMenu(false);
                        if (equipped) return unequip();
                        setOrbitOpen(false);
                        setModal({ t: 'inventory', equipPick: true });
                      }}
                    >
                      {equipped ? 'Unequip' : 'Equip'}
                    </button>
                  ) : (
                    <span className="hud-orbit-label">{it.label}</span>
                  )}

                  {/* /alt: equip/unequip popup — a flex sibling, so it sits directly
                      to the right of the hand slot at the icon's height */}
                  {!NEW_DESIGN && it.id === 'hand' && handMenu && (
                    <div className="hud-hand-menu">
                      {/* already holding something -> nothing to equip */}
                      <button
                        className="ds-option"
                        disabled={!!equipped}
                        onClick={() => {
                          setHandMenu(false);
                          setOrbitOpen(false);
                          setModal({ t: 'inventory', equipPick: true });
                        }}
                      >
                        Equip
                      </button>
                      {/* hand empty -> nothing to take off */}
                      <button
                        className="ds-option"
                        disabled={!equipped}
                        onClick={() => {
                          unequip();
                          setHandMenu(false);
                        }}
                      >
                        Unequip
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="hud-coins" title="money">
            <CoinIcon className="hud-coin-icon" />
            <span className="hud-coin-amount">{NEW_DESIGN ? money : `: ${money}`}</span>
          </div>
        </div>

      </div>

      <div
        className="stage"
        ref={stageRef}
        // double-tap anywhere on the world = recentre on the player (mobile
        // equivalent of Space). Tracked manually rather than via dblclick,
        // which is unreliable on touch.
        onClick={(e) => {
          // sailing: a click on the shore close by asks to land
          if (ridingRef.current && !modalRef.current && !cinematicRef.current) questShoreClick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (e.pointerType === 'mouse') return; // mouse uses Space
          const now = e.timeStamp || performance.now();
          const t = tapRef.current;
          const near = Math.abs(e.clientX - t.x) < 40 && Math.abs(e.clientY - t.y) < 40;
          if (now - t.at < 320 && near) {
            recentre();
            t.at = 0; // consume, so a third tap starts fresh
          } else {
            t.at = now;
            t.x = e.clientX;
            t.y = e.clientY;
          }
        }}
      >
        {/* the world editor (dev only; press E) — see src/editor/ */}
        {import.meta.env.DEV && editor.open && (
          <>
            <EditorPanel
              ed={editor}
              introTool={introNarrationTool}
              onFocus={focusEditorTarget}
              onStartPreview={START_EDITOR ? () => setStartPreview(true) : undefined}
              iaGallery={NEW_DESIGN ? iaGallery : undefined}
            />
            {START_EDITOR && startPreview && (
              <div className="start-preview">
                <Landing map={startEditMap} preview onStart={() => setStartPreview(false)} />
                <button className="start-preview-close" onClick={() => setStartPreview(false)}>
                  close preview (Esc)
                </button>
              </div>
            )}
            {editor.cursor && (
              <div className="layout-readout">
                {editor.cursor.x}, {editor.cursor.y}
                {editor.armed ? ` · placing ${editor.armed.id} (Esc cancels)` : ''}
              </div>
            )}
          </>
        )}
        <div
          className="scale-box"
          style={{ width: dims.w * dims.scale, height: dims.h * dims.scale }}
        >
          <div style={{ transform: `scale(${dims.scale})`, transformOrigin: '0 0' }}>
            <div
              className="field"
              ref={fieldRef}
              style={{ width: dims.w, height: dims.h }}
            >
              {/* Dark backdrop — same as the starting page (#0a0a0a, in CSS).
                  The world is ASCII signs on this dark canvas; only the signs
                  themselves switch colour with the day/night palette. */}
              <div className="sky-bg" />
              {/* While the world editor is open this layer takes every
                  click, so nothing in the game underneath can be clicked
                  or hovered: the editor selects/drags/places instead. */}
              {import.meta.env.DEV && editor.open && (
                <div
                  className={'wed-capture' + (editor.armed ? ' armed' : '')}
                  onPointerDown={editor.pointer.onPointerDown}
                  onPointerMove={editor.pointer.onPointerMove}
                  onPointerUp={editor.pointer.onPointerUp}
                  onPointerCancel={editor.pointer.onPointerUp}
                  onPointerLeave={editor.pointer.onPointerLeave}
                />
              )}
              <div
                className="world"
                ref={worldRef}
                style={{
                  width: `${GROUND_W}ch`,
                  height: `${GROUND_H}em`,
                  // The camera is ONE composited transform — pan included —
                  // instead of animating left/top. Animating left/top re-ran
                  // layout across the whole 320x200-char world every frame and
                  // put glyphs on fractional baselines: that was the up/down
                  // shake. translate3d keeps it on the GPU.
                  // The translate is the PRE-MULTIPLIED product (-cam*zoom),
                  // not translate(-cam) scale(zoom): interpolating the product
                  // stays affine in zoom, so the tween can't bow sideways.
                  transform: `translate3d(${-camX * zoom}ch, ${-camY * zoom}em, 0) scale(${zoom})`,
                  transition: worldTransition, // matches the rig, keeps lockstep
                }}
              >
              <TerrainCanvas
                structKey={editor.structKey * 100000 + themeRev}
                camX={camX}
                camY={camY}
                viewW={viewW}
                viewH={viewH}
                zoom={zoom}
                scale={dims.scale}
                charW={dims.charW}
                lineH={dims.lineH}
                growthWindow={growthWindow}
                piers={piers}
                boats={floatingBoats}
              />


              {/* garden: the fence is placed piece by piece (assets
                  'garden-fence-*', drawn with the other objects), the slots
                  too; here only what grows on them */}
              {plot.slots.map((s, i) => {
                const c = crops.find((cr) => cr.slot === i);
                // the pixel-art stages (the sprout, the strawberry plant, the
                // pumpkin): standing on the slot, sized to the bed
                const look = c ? cropLook(c, wt, fxFor(i)) : null;
                if (c && look?.palette) {
                  const cols = Math.max(...look.sprite.map((l) => l.length));
                  const rows = look.sprite.length;
                  const wide = (look === CROP_ART.sprout ? 1 : 1.75);
                  const k = (wide * TILE_CH) / cols;
                  // in reach: its outline and F (an asset per growth look: crop-<art>)
                  const iaA = iaNearSlot === i || iaOutlined.has(`slot-${i}`) ? `crop-${Object.keys(CROP_ART).find((n) => CROP_ART[n as keyof typeof CROP_ART] === look) ?? c.stage}` : null;
                  return (
                    <Fragment key={`slot-${i}`}>
                    {iaA && iaNearSlot === i &&
                      iaBadgeEl('ia-f', { x: (s.x + 0.5) * TILE_CH - (cols * k) / 2, y: (s.y + 1) * TILE_LN - rows * k, w: cols * k, h: rows * k }, iaA, s.y + 1)}
                    <SolidSpriteCanvas
                      className="crop-art"
                      style={{
                        ...(iaA ? { filter: iaFilterUrl(iaCol, iaA, k) } : {}),
                        left: `${(s.x + 0.5) * TILE_CH - cols / 2}ch`,
                        top: `${(s.y + 1) * TILE_LN - rows}em`,
                        zIndex: s.y + 1,
                        scale: `${k}`,
                        transformOrigin: '50% 100%',
                      }}
                      sprite={look.sprite}
                      colors={look.colors ?? []}
                      palette={look.palette}
                      charW={dims.charW}
                      lineH={dims.lineH}
                      res={dims.scale * zoom * k * (window.devicePixelRatio || 1)}
                      outline={null}
                      onClick={() => (NEW_DESIGN ? worldClickRef.current(`slot-${i}`) : setModal({ t: 'crop', slot: i, sel: 0 }))}
                      {...hoverOn(`slot-${i}`)}
                    />
                    </Fragment>
                  );
                }
                // an empty slot: its soil is the placed garden slot itself
                if (!look) return null;
                const spr = look.sprite;
                const thirsty = c && c.stage === 'growing' && cropStatus(c, wt, fxFor(i)).thirsty;
                return (
                  <pre
                    key={`slot-${i}`}
                    className={
                      'crop-slot' + (c ? ' ' + c.stage : ' empty') + (thirsty ? ' thirsty' : '')
                    }
                    style={{
                      left: `${s.x * TILE_CH}ch`,
                      top: `${s.y * TILE_LN}em`,
                      zIndex: s.y + 1,
                    }}
                    onClick={
                      // straight to the plant's own choices (no yes/no confirm first)
                      c ? () => (NEW_DESIGN ? worldClickRef.current(`slot-${i}`) : setModal({ t: 'crop', slot: i, sel: 0 })) : undefined
                    }
                  >
                    {spr.join('\n')}
                  </pre>
                );
              })}
              {crops.map((c) => {
                if (c.stage !== 'growing' || !isFillCrop(c)) return null;
                const s = plot.slots[c.slot];
                if (!s) return null;
                return (
                  <WaterBar
                    key={`bar-${c.id}`}
                    level={waterLevel(c, wt)}
                    style={{ left: `${(s.x + 0.5) * TILE_CH}ch`, top: `${s.y * TILE_LN - 1.65}em`, zIndex: 450 }}
                  />
                );
              })}
              {crops.map((c) => {
                const st = cropStatus(c, wt, fxFor(c.slot));
                // no "water!" badge on a thirsty plant (taken out on request)
                const badge = c.stage === 'ready' ? 'ready!' : c.stage === 'failed' ? 'x' : '';
                if (!badge) return null;
                const s = plot.slots[c.slot];
                return (
                  <div
                    key={`badge-${c.id}`}
                    className={'crop-badge ' + c.stage + (st.thirsty ? ' thirsty' : '')}
                    style={{
                      left: `${s.x * TILE_CH}ch`,
                      top: `${Math.max(0, s.y * TILE_LN - 1)}em`,
                      zIndex: 450,
                    }}
                  >
                    {badge}
                  </div>
                );
              })}

              {/* The pond animates continuously, so it renders through its own
                  component — that keeps its redraw from re-rendering every
                  other entity. It still lives in STRUCT_ENTS, so collision,
                  spawn exclusion and layout checks all see it. */}
              {ents
                .filter((e) => e.kind === 'pond')
                .map((e) => (
                  <Fragment key={e.id}>
                  {iaNearPond === e.id && iaBadgeEl('ia-f', iaEntBox(e), 'pond', footprint(e).row)}
                  <PondLayer
                    ent={e}
                    iaStyle={iaNearPond === e.id || iaOutlined.has(e.id) ? { filter: iaFilterUrl(iaCol, 'pond', e.scale ?? 1) } : undefined}
                    onClick={!cinematic ? () => (NEW_DESIGN ? worldClickRef.current(e.id) : fillAtPond()) : undefined}
                    {...hoverOn(e.id)}
                    charW={dims.charW}
                    lineH={dims.lineH}
                    res={dims.scale * zoom * (window.devicePixelRatio || 1)}
                  />
                  </Fragment>
                ))}

              {ents.map((e) => {
                if (e.kind === 'pond' || e.kind === 'placed') return null; // drawn below, own component
                // A scaled sprite (the palm) keeps its full character grid and
                // is only DRAWN smaller. It shrinks about its bottom-centre —
                // the same origin .shaking rotates about, so a shaken palm
                // can't jump — which means its visible box no longer starts at
                // the element's own left/top. Shift both back by the shrinkage
                // so (x,y) stays the top-left of what you actually SEE, which
                // is what every footprint and collision test assumes.
                //
                // `scale` is the standalone CSS property, not transform:
                // scale(). Individual transform properties compose with
                // `transform`, so the shake and fall animations still work.
                // (the box and depth: entPlacement, shared with the start screen)
                const k = e.scale ?? 1;
                // A shaking palm draws a live frame instead of its baked one.
                // Same grid size either way, so nothing about its footprint,
                // offset or z-order changes mid-animation.
                const anim =
                  e.kind === 'palm' && shaking === e.id && shakeFrame !== null
                    ? palmFrame(S.PALM_ANIM, shakeFrame)
                    : null;
                // a palm already shaken this growth window stands bare until
                // its dates regrow, so the animation's ending state persists
                const bare =
                  !anim && e.kind === 'palm' && shaken.has(`${e.id}@${growthWindow}`);
                const place = entPlacement(e);
                return (
                  <Fragment key={e.id}>
                  {/* the new design: the tuft's pixel shadow in the grass (GrassShadow.tsx) */}
                  {NEW_DESIGN && e.kind === 'grasshalm' && <GrassShadow e={e} />}
                  {(() => {
                    // in reach: its F, under it (a door on a building: see below)
                    const a = iaNearId === e.id ? iaAsset(e) : null;
                    const box = iaEntBox(e);
                    return a && !IA_DOORS.has(a) && !pondOutline(e)?.crown ? iaBadgeEl('ia-f', box, a, place.zIndex) : null;
                  })()}
                  <EntSprite
                    key={e.id}
                    envId={anim || bare || shaking === e.id ? undefined : e.id}
                    kind={e.kind}
                    asset={e.asset}
                    charW={dims.charW}
                    lineH={dims.lineH}
                    res={dims.scale * zoom * k * (window.devicePixelRatio || 1)}
                    className={
                      'ent ' +
                      e.kind +
                      // the palm's motion IS the animation; the CSS wobble on
                      // top of it would just fight the sway. A fruit tree
                      // stands still too while its fruit drop
                      (shaking === e.id && !anim && !fruitFalling ? ' shaking' : '') +
                      (e.fallFrom ? ' falling' : '') +
                      (iaOutlined.has(e.id) ? ' ia-out' : '')
                    }
                    style={{
                      ...place,
                      ...(assetOf(e.asset)?.sunk ? { opacity: 0.28 } : {}),
                      ...(iaOutlined.has(e.id) && !IA_DOORS.has(iaAsset(e) ?? '') && !pondOutline(e) ? { filter: iaFilterUrl(iaCol, iaAsset(e)!, k) } : {}),
                      ...(e.fallFrom
                        ? ({ '--fall-from': `${-e.fallFrom}em`, '--fall-ms': `${fallMs(e.fallFrom * k)}ms`, '--fall-bounce': BOUNCE_HEIGHT } as React.CSSProperties)
                        : {}),
                      // Intro Part B's arrival hop — a plain translateY tween
                      // (see mitchyHop() below), not a new animation
                      // framework. Only ever non-zero for 'cat' (Mitchy).
                      ...(e.id === 'cat' && mitchyHopEm
                        ? { transform: `translateY(${-mitchyHopEm}em)` }
                        : {}),
                    }}
                    sprite={anim ? anim.sprite : bare ? S.PALM_BARE : e.sprite}
                    colors={
                      anim
                        ? anim.colors
                        : bare
                          ? S.PALM_BARE_COLORS
                          : e.colors
                    }
                    bg={anim || bare ? undefined : e.bg}
                    overlay={
                      anim || bare
                        ? undefined
                        : e.overlay?.some((o) => o.g !== undefined)
                          ? // fruit that came down are objects of their own (dropFruit)
                            hangingOverlay(e, shaken, growthWindow)
                          : e.overlay
                    }
                    palette={themedPalette(e.palette)}
                    // the flower's '█' petals are ambiguous-width — pin each
                    // to one cell, same fix as the waterfall tile's glyphs.
                    // The house and the cliff use the same density-ramp glyphs
                    // (†·¤‡¬§Ø etc.) baked straight from their reference SVGs —
                    // same fix, same reason.
                    perCell={
                      e.kind === 'flowerplus' || e.kind === 'house' || e.kind === 'cliff'
                    }
                    // Per-cell opaque backgrounds (same mechanism as the
                    // player — see ColoredSprite's solidCells) instead of the
                    // old rectangular `.ent.house { background: var(--sky-bg) }`
                    // occlusion: every drawn cell gets a background derived
                    // from its own colour, so the entity reads as solid along
                    // its actual silhouette rather than inside a box, and
                    // correctly occludes whatever VisualTerrain band it's
                    // standing on instead of only matching one hardcoded
                    // ground colour. Bridge never had a rectangular
                    // background to begin with — this just stops terrain
                    // showing through its own glyph gaps, same principle.
                    sway={e.sway}
                    blend={e.blend}
                    solidCells={
                      e.kind === 'house' ||
                      e.kind === 'bridge' ||
                      e.kind === 'cat' ||
                      e.kind === 'shop' ||
                      e.kind === 'palm' ||
                      e.kind === 'boulder' ||
                      e.kind === 'grasshalm' ||
                      e.kind === 'fence' ||
                      e.kind === 'gate' ||
                      e.kind === 'date' ||
                      e.kind === 'bench' ||
                      // an asset with its own cell fills (bg) is drawn solid too, so the fills show
                      !!e.bg
                    }
                    onClick={
                      NEW_DESIGN
                        ? (e.interactable && !e.fallFrom) || isPond(e)
                          ? () => worldClickRef.current(e.id)
                          : undefined
                        : canInteract(e)
                        ? e.kind === 'cat'
                          ? // no "talk to Mitchy?" confirm: straight to his menu
                            () => doInteraction({ kind: 'entity', id: e.id })
                          : () => setModal({ t: 'interact', ref: { kind: 'entity', id: e.id }, sel: 0 })
                        : undefined
                    }
                    {...(iaAsset(e) ? hoverOn(e.id) : {})}
                  />
                  {iaOutlined.has(e.id) && iaPondEl('ia-pond', e, place, iaCol)}
                  {iaNearId === e.id && pondOutline(e)?.crown && iaBadgeEl('ia-f', iaEntBox(e), 'pond', place.zIndex)}
                  {(() => {
                    // a pier's front posts again, over the player standing behind them
                    const front = pierFront(e, feetRect(player.x, player.y).y1 + rigNudge.y);
                    const pier = front && piersOf([e])[0];
                    if (!front || !pier || feetRect(player.x, player.y).y1 + rigNudge.y > pier.foot) return null;
                    return (
                      <EntSprite
                        kind={e.kind}
                        asset={e.asset}
                        charW={dims.charW}
                        lineH={dims.lineH}
                        res={dims.scale * zoom * k * (window.devicePixelRatio || 1)}
                        className="ent bridge"
                        style={{ ...place, zIndex: PLAYER_Z_INDEX + 1, pointerEvents: 'none' }}
                        sprite={front.sprite}
                        colors={front.colors}
                        bg={front.bg}
                        palette={themedPalette(e.palette)}
                        solidCells
                      />
                    );
                  })()}
                  {(() => {
                    // a door on a building (the house's, the shop's): a ring round the door only, over the building
                    const a = iaOutlined.has(e.id) ? iaAsset(e) : null;
                    const door = a && IA_DOORS.has(a) ? iaDoorOf(e, a) : null;
                    if (!door || !a) return null;
                    const z = Number(entPlacement(door.host).zIndex ?? 0) + 1;
                    return (
                      <>
                        {iaNearId === e.id && iaBadgeEl('ia-f', iaRectsBox(door.host, door.rects), a, z)}
                        {iaDoorEl('ia-door', door.host, door.rects, a, z, iaCol)}
                      </>
                    );
                  })()}
                  </Fragment>
                );
              })}

              {placedItems.filter((p) => p.id !== sailingBoatId).map((p) => (
                <Fragment key={p.id}>
                {iaNearBoat === p.id &&
                  iaBadgeEl('ia-f', { x: p.x * TILE_CH, y: p.y * TILE_LN, w: (p.scale ?? 1) * Math.max(...p.sprite.map((l) => l.length)), h: (p.scale ?? 1) * p.sprite.length }, 'boat', Math.floor(p.y))}
                <PlacedItemView
                  iaStyle={iaNearBoat === p.id || iaOutlined.has(p.id) ? { filter: iaFilterUrl(iaCol, quest?.boat?.id === p.id ? 'boat' : 'placed', p.scale ?? 1) } : undefined}
                  {...hoverOn(p.id)}
                  x={p.x}
                  y={p.y}
                  sprite={p.sprite}
                  scale={p.scale}
                  rotation={p.rotation}
                  palette={p.palette}
                  colors={p.colors}
                  bg={p.bg}
                  color={p.color}
                  texture={p.textureModifier}
                  chargeFrac={pushCharge?.id === p.id ? pushCharge.frac : null}
                  shadow={!!p.equip?.float}
                  onClick={(e) => {
                    if (placing || cinematic || mapOpen || editorOpen) return;
                    e.stopPropagation();
                    if (NEW_DESIGN) worldClickRef.current(p.id);
                    else setModal({ t: 'placed', id: p.id, sel: 0 });
                  }}
                />
                </Fragment>
              ))}

              {placing && (
                <PlacedItemView
                  x={placing.x}
                  y={placing.y}
                  sprite={placing.owned.sprite}
                  scale={placing.owned.scale}
                  rotation={placing.rotation}
                  ghost={placingValid ? 'valid' : 'invalid'}
                />
              )}

              {/* drifting cloud shadows over the world (the new design; src/CloudShadows.tsx) */}
              {NEW_DESIGN && <CloudShadows />}
              {/* plants answer the feet, running steps kick up the ground (src/EnvReactions.tsx) */}
              <EnvReactions
                ents={ents}
                doc={collisionDocRef.current}
                drawn={drawnRef}
                held={heldDelta}
                off={!!rideBoat || !!sitting || equipped?.equip?.mode === 'vehicle'}
                step={{ dir: cycle ? walkDir : null, frame: walkFrame, run: dash, shoe: shoeCentre(displaySprite) * playerK }}
                playerZ={PLAYER_Z_INDEX}
                onKnock={knockTree}
              />
              {iaDefs(iaCol)}
              {/* where the question or the note stands (AtObject) */}
              {anchorBox && (
                <div ref={iaAnchorRef} className="ia-anchor" style={{ left: `${anchorBox.x}ch`, top: `${anchorBox.y}em`, width: `${anchorBox.w}ch`, height: `${anchorBox.h}em` }} />
              )}

              {/* The world editor's layers (dev only): the tile grid, what's
                  being placed, the selection, colliders, ids and scene
                  markers. Children of .world, so they share the camera's
                  pan/zoom with everything they point at. */}
              {import.meta.env.DEV && editor.open && (
                <EditorWorldLayers ed={editor} ents={structEnts} startUi={startUi} />
              )}
              {/* every collidable pixel (the Colliders tab, or its "show"
                  switch): the live entities, so an open gate or a crop shows
                  as it collides right now */}
              {import.meta.env.DEV && editor.open && (editor.showColliders || editor.tab === 'colliders') && (
                <CollisionOverlay ents={ents} doc={editor.doc.collision} player={{ x: player.x + rigNudge.x / TILE_CH, y: player.y + rigNudge.y / TILE_LN }} />
              )}

              {equipped?.equip?.mode === 'pet' && petPos && (
                // placed by updatePet (rAF) on the player's path; React never sets its transform
                <div className="pet-wrap" ref={petWrapRef}>
                <ColoredSprite
                  className="ent pet"
                  style={{
                    left: 0,
                    top: 0,
                    // a fine reference-built pet (a dog) is drawn at its own
                    // small scale, standing on its tile
                    // feet on the player's ground row
                    ...(equipped.scale && equipped.scale < 0.4
                      ? {
                          // mirrored about its left edge: shifted right by its drawn width
                          scale: petFlip ? `${-equipped.scale} ${equipped.scale}` : `${equipped.scale}`,
                          transformOrigin: '0 100%',
                          translate: `${petFlip ? `${Math.max(1, ...equipped.sprite.map((l) => l.length)) * equipped.scale}ch` : '0'} ${character.sprite.length * PLAYER_SCALE - equipped.sprite.length}em`,
                        }
                      : petFlip
                        ? { scale: '-1 1' }
                        : {}),
                  }}
                  sprite={equipped.sprite}
                  colors={equipped.colors}
                  palette={equipped.palette}

                  bg={equipped.bg}
                  color={equipped.color}
                  texture={equipped.textureModifier}
                  solidCells
                />
                </div>
              )}

              {/* Player rig: the ONLY element positioned in world space. The
                  player sprite and any attached gear/held items are children
                  with fixed offsets in the rig's own grid, so they can never
                  desync from the player or from each other. Only the rig moves;
                  visual sizing is done with transform, never font-size. */}
              {/* Intro Part C: the crafting token flying from Mitchy to the player */}
              {tokenFx && (
                <ColoredSprite
                  className="token-fx"
                  sprite={tokenFx.sprite}
                  style={{
                    left: `${tokenFx.from.x * TILE_CH + 2}ch`,
                    top: `${tokenFx.from.y * TILE_LN - 2}em`,
                    transform: tokenFx.go
                      ? `translate(${(tokenFx.to.x - tokenFx.from.x) * TILE_CH}ch, ${(tokenFx.to.y - tokenFx.from.y) * TILE_LN}em)`
                      : 'none',
                    transition: `transform ${TOKEN_FX_MS}ms ease-in-out`,
                  }}
                />
              )}

              <div
                className="player-rig"
                ref={rigRef}
                style={{
                  // composited transform (not left/top) so the player glides in
                  // lockstep with the camera instead of janking behind it —
                  // same fix as the .world camera. ch/em translate is proven
                  // here (the camera uses it too).
                  transform: `translate3d(${player.x * TILE_CH + rigNudge.x}ch, ${player.y * TILE_LN + rigNudge.y}em, 0)`,
                  zIndex: PLAYER_Z_INDEX,
                  transition: worldTransition,
                }}
              >
                {/* One canvas, not ~400 styled spans: every walk frame swaps
                    the whole sprite, and as spans each swap restyled
                    thousands of nodes and repainted the screen. Occupied
                    cells still get an opaque backing (terrain never shows
                    through the character) and the 1px outline. The eyes
                    are drawn dark: the idle portrait's on its row 14
                    (character.face, docs/character-sprite-parts's eye colour
                    predicate), a walk frame's at the cells eyesOf finds. */}
                {rideBoat && (
                  // its soft shadow on the water
                  <div
                    className="boat-shadow"
                    style={{
                      left: `${(Math.round(PLAYER_T.wT / 2 - rideBoatT.wT / 2) - rideBoatT.wT * 0.04) * TILE_CH}ch`,
                      top: `${(Math.round(PLAYER_T.hT / 2 - rideBoatT.hT / 2) + rideBoatT.hT * 0.72) * TILE_LN}em`,
                      width: `${rideBoatT.wT * 1.08 * TILE_CH}ch`,
                      height: `${Math.max(1.2, rideBoatT.hT * 0.4) * TILE_LN}em`,
                    }}
                  />
                )}
                {rideBoat && (
                  // the quest's boat, carried along under the player while sailing
                  <ColoredSprite
                    className="rig-boat"
                    style={{
                      // the same tile box blocked() keeps on open water
                      // (sailingBoatBox): centred on the player
                      left: `${(Math.round(PLAYER_T.wT / 2 - rideBoatT.wT / 2)) * TILE_CH}ch`,
                      top: `${(Math.round(PLAYER_T.hT / 2 - rideBoatT.hT / 2)) * TILE_LN}em`,
                      scale: `${rideBoat.scale ?? 1}`,
                      transformOrigin: '0 0',
                    }}
                    sprite={rideBoat.sprite}
                    colors={rideBoat.colors}
                    palette={rideBoat.palette}

                    bg={rideBoat.bg}
                    color={rideBoat.color}
                    texture={rideBoat.textureModifier}
                    solidCells
                  />
                )}
                {/* a small pixel shadow on the ground under the feet, on the
                    ground's own squares (not while on the boat) */}
                {!rideBoat && (
                  <PlayerShadow x={player.x + rigNudge.x / TILE_CH} y={player.y + rigNudge.y / TILE_LN} cx={(playerK * playerW) / 2} footEm={playerK * displaySprite.length} />
                )}
                {/* a held item: in the hand by its handle, behind the player so
                    the hand shows on top of it, every item fitted into the same
                    box (about a third of the player wide, a quarter tall). It
                    hangs from the hand of the frame on screen (sprites.ts
                    handsOf), so it swings with the walk: facing right it's
                    flipped into the front hand, facing left in the front hand
                    as drawn, walking up on the right side, down (and idle) in
                    the hand its handle asks for */}
                {equipped?.equip?.mode === 'hold' &&
                  !waterFrame &&
                  (() => {
                    const cols = Math.max(1, ...equipped.sprite.map((l) => l.length));
                    const rows = Math.max(1, equipped.sprite.length);
                    const H = character.sprite.length;
                    const s = Math.min((HELD_BOX.w * idleW * playerK) / cols, (HELD_BOX.h * H * playerK) / rows);
                    // which way it reaches out from the hand as drawn (a
                    // handle on its right reaches left), and which way now
                    const natural: 'L' | 'R' = equipped.grip === 'right' ? 'L' : 'R';
                    const frame = walkAnim ? walkAnim.frame : character;
                    const hands = S.handsOf(frame, basePalette);
                    const fw = Math.max(...frame.sprite.map((l) => l.length));
                    const dir = walkAnim ? walkDir : null;
                    let reach: 'L' | 'R' = natural;
                    let hand: [number, number] | undefined;
                    if (dir === 'right') (reach = 'R'), (hand = hands[hands.length - 1]);
                    else if (dir === 'left') (reach = 'L'), (hand = hands[0]);
                    else if (dir === 'up') (reach = 'R'), (hand = hands[0] ? [fw - hands[0][0], hands[0][1]] : undefined);
                    else hand = natural === 'L' ? hands[0] : hands[hands.length - 1];
                    const [hx, hy] = hand ?? (natural === 'L' ? [idleW * LEFT_HAND_FRAC - 1.8, HAND_Y - 2] : [HAND_X + 1.8, HAND_Y - 2]);
                    // the handle overlaps the hand a little; it hangs just below it
                    const x = reach === 'L' ? (hx + 1.8) * playerK - cols * s : (hx - 1.8) * playerK;
                    const y = (hy + 2) * playerK - (rows * s) / 2 - hopEm;
                    const flip = reach !== natural;
                    return (
                      <ColoredSprite
                        className="rig-held"
                        style={{
                          left: `${x}ch`,
                          top: `${y}em`,
                          transform: flip ? `translateX(${cols * s}ch) scale(${-s}, ${s})` : `scale(${s})`,
                          transformOrigin: '0 0',
                        }}
                        sprite={equipped.sprite}
                        colors={equipped.colors}
                        palette={equipped.palette}

                        bg={equipped.bg}
                        color={equipped.color}
                        texture={equipped.textureModifier}
                        solidCells
                      />
                    );
                  })()}
                {/* watering: the tool in hand, behind the hand (drawn first),
                    held at the frame's hand and tipped as it pours; about 9
                    rows of the player's art tall, at most 16 chars wide */}
                {waterFrame &&
                  equipped &&
                  (() => {
                    const tw = Math.max(1, ...equipped.sprite.map((l) => l.length));
                    const th = Math.max(1, equipped.sprite.length);
                    const s = Math.min(9 / th, 16 / tw);
                    const [hx, hy] = waterFrame.hand;
                    const tilt = watering!.phase === 'pour' ? 35 : watering!.phase === 'ready' ? 0 : 12;
                    const flip = watering!.anim.facing === 'left' ? -1 : 1;
                    return (
                      <div
                        className="rig-water-tool"
                        style={{
                          left: `${hx * playerK}ch`,
                          top: `${hy * playerK - hopEm}em`,
                          transform: `scaleX(${flip}) rotate(${tilt}deg) scale(${playerK})`,
                        }}
                      >
                        <ColoredSprite
                          style={{ transform: `scale(${s}) translate(-15%, -55%)` }}
                          sprite={equipped.sprite}
                          colors={equipped.colors}
                          palette={equipped.palette}

                          bg={equipped.bg}
                          color={equipped.color}
                          texture={equipped.textureModifier}
                          solidCells
                        />
                      </div>
                    );
                  })()}
                <SolidSpriteCanvas
                  className="player-sprite"
                  style={{
                    left: `${-playerOffX}ch`,
                    top: `${-playerOffY - hopEm}em`,
                    scale: `${playerK}`,
                  }}
                  sprite={displaySprite}
                  colors={displayColors}
                  palette={displayPalette}
                  eyeRow={walkAnim || waterFrame ? undefined : 14}
                  eyes={
                    waterFrame
                      ? eyesOf(watering!.anim.facing === 'right' ? 'waterRight' : 'waterLeft', waterFrame)
                      : walkAnim && walkDir
                        ? eyesOf(walkDir, walkAnim.frame)
                        : ''
                  }
                  shade={PLAYER_SHADE}
                  outline={null}
                  charW={dims.charW}
                  lineH={dims.lineH}
                  res={dims.scale * zoom * playerK * (window.devicePixelRatio || 1)}
                />

                {equipped?.equip?.mode === 'vehicle' && (
                  <ColoredSprite
                    className="rig-gear"
                    style={{
                      left: '-1ch',
                      top: '2em',
                      // crafts from the reference library (craft/refCraft.ts)
                      // are fine-grained grids drawn at their own small scale;
                      // the older shape crafts keep their look
                      ...(equipped.scale && equipped.scale < 0.4 ? { scale: `${equipped.scale}`, transformOrigin: '0 0' } : {}),
                    }}
                    sprite={equipped.sprite}
                    colors={equipped.colors}
                    palette={equipped.palette}

                    bg={equipped.bg}
                    color={equipped.color}
                    texture={equipped.textureModifier}
                    solidCells
                  />
                )}

              </div>

              {toast && (
                <div
                  className="saypop"
                  style={{
                    // its bottom on the top of the player's head, so a longer
                    // message grows upward instead of under the player
                    left: `${player.x * TILE_CH}ch`,
                    top: `${player.y * TILE_LN}em`,
                    transform: 'translateY(calc(-100% - 0.3em))',
                    width: 'max-content',
                    zIndex: 700,
                  }}
                >
                  <span>{toast}</span>
                </div>
              )}

              {bubbleCat && (
                <div
                  className="mitchy-bubble"
                  style={{
                    left: `${bubbleCat.x * TILE_CH + ((bubbleCat.scale ?? 1) * Math.max(...bubbleCat.sprite.map((l) => l.length))) / 2}ch`,
                    top: `${bubbleCat.y * TILE_LN - mitchyHopEm - 0.4}em`,
                  }}
                >
                  <ColoredSprite
                    className="mitchy-bubble-art"
                    sprite={SPEECH_BUBBLE}
                    colors={SPEECH_BUBBLE_COLORS}
                    palette={SPEECH_BUBBLE_PALETTE}
                    perCell
                  />
                </div>
              )}

              {/* a hint's "!" over each objective it pointed at (Mitchy's
                  own waiting bubble already covers him) */}
              {hintMarks.map((t) => {
                if (t === 'mitchy' && bubbleCat) return null;
                const spot = hintSpot(t);
                if (!spot) return null;
                return (
                  <div
                    key={`mark-${t}`}
                    className="mitchy-bubble"
                    style={{ left: `${spot.top.x * TILE_CH}ch`, top: `${spot.top.y * TILE_LN - 0.4}em` }}
                  >
                    <ColoredSprite
                      className="mitchy-bubble-art"
                      sprite={SPEECH_BUBBLE}
                      colors={SPEECH_BUBBLE_COLORS}
                      palette={SPEECH_BUBBLE_PALETTE}
                      perCell
                    />
                  </div>
                );
              })}
              {/* the objects' contact shadows (src/shadows.ts, the one shadow
                  system): pixel ovals like the player's, under the foot of
                  the functional objects left with one — shop, palms,
                  benches — all in one layer (one opacity) so overlapping
                  ones stay even. The house, fences and gates have none: the
                  terrain shades the ground round their foot (terrain.ts AO) */}
              <div className="fence-shadows" style={{ '--fence-shadow': SHADOW.colour(), opacity: SHADOW.opacity.object } as React.CSSProperties}>
                {ents.flatMap((e) => {
                  const shape = shadowShapeOf(e);
                  if (!shape) return [];
                  // a crafted object on the water (a boat) has none
                  if (e.kind === 'placed' && isWater(Math.floor(e.x + spriteTiles(e.sprite, e.scale).wT / 2), e.y + spriteTiles(e.sprite, e.scale).hT - 1)) return [];
                  // vertically in the terrain's own ground rows: GROUND_PER_LINE
                  // of them per text line whatever the font, so tops go in em
                  return shadowRects(e, shape, TILE_CH, TILE_LN, GROUND_PER_LINE).map((r, i) => (
                    <i key={`${e.id}-${i}`} style={{ left: `${r.left}ch`, width: `${r.width}ch`, top: `${r.top / GROUND_PER_LINE}em` }} />
                  ));
                })}
                {/* the companion's shadow: its own box, moved by updatePet in the
                    same frame as the companion */}
                {equipped?.equip?.mode === 'pet' &&
                  petPos &&
                  (() => {
                    const e = petShadowEnt(equipped, petPos, petFlip);
                    return (
                      <div className="pet-shadow" ref={petShadowRef}>
                        {shadowRects({ ...e, x: 0, y: e.y - petPos.y }, SHADOW_SHAPES.placed, TILE_CH, TILE_LN, GROUND_PER_LINE).map((r, i) => (
                          <i key={i} style={{ left: `${r.left}ch`, width: `${r.width}ch`, top: `${r.top / GROUND_PER_LINE}em` }} />
                        ))}
                      </div>
                    );
                  })()}
              </div>
              {/* a hint's sparkles round the nearest resources */}
              {hintSparkles.length > 0 && (
                <HintSparkles
                  boxes={hintSparkles.flatMap((id) => {
                    const e = ents.find((x) => x.id === id);
                    if (!e) return [];
                    const { wT, hT } = spriteTiles(e.sprite, e.scale, e.rotation);
                    return [{ key: id, x: e.x * TILE_CH, y: e.y * TILE_LN, w: wT * TILE_CH, h: hT * TILE_LN }];
                  })}
                />
              )}

              {/* walking up to something: its name over the nearest thing in
                  reach, with the F key that does it (see promptTarget / pressF) */}
              {!modal &&
                !cineLock &&
                promptTarget &&
                !boatPrompt &&
                !pondPrompt &&
                !(nothingEnt && promptTarget.ref.kind === 'entity' && promptTarget.ref.id === nothingEnt.id) &&
                !iaNearId &&
                iaNearSlot == null &&
                (() => {
                  const ref = promptTarget.ref;
                  const copy = describeInteraction(ref, interactCtx);
                  if (!copy) return null;
                  // its top-right corner: an object's drawn box, a crop or the gate
                  // one tile
                  const ent = ref.kind === 'entity' ? ents.find((e) => e.id === ref.id) : undefined;
                  const tile =
                    ref.kind === 'crop' ? plot.slots[ref.slot] : ref.kind === 'entity' ? undefined : { x: plot.door.c0, y: plot.rect.y1 }; // the one gate, in the near rail
                  if (!ent && !tile) return null;
                  let right: number; // ch
                  let top: number; // em
                  const onLeft = ent ? entLabelLeft(ent) : labelLeft(tile!.x, ref.kind === 'door' ? plot.door.c1 - plot.door.c0 + 1 : 1);
                  if (ent?.kind === 'shop') {
                    // a wide building: by the player's head, its corners are
                    // often off screen
                    right = (onLeft ? player.x : player.x + PLAYER_T.wT) * TILE_CH;
                    top = player.y * TILE_LN;
                  } else if (ent) {
                    ({ right, top } = entLabelAnchor(ent, onLeft));
                  } else {
                    right = (onLeft ? tile!.x : tile!.x + 1) * TILE_CH;
                    top = tile!.y * TILE_LN;
                    // over a plant's water bar, not on it
                    if (ref.kind === 'crop' && crops.some((c) => c.slot === ref.slot && c.stage === 'growing' && isFillCrop(c))) top -= 1.7;
                  }
                  // over Mitchy's "!" bubble, not on it
                  const lift = bubbleCat && ref.kind === 'entity' && ref.id === 'cat' ? MITCHY_BUBBLE_H : 0;
                  return (
                    <div
                      className={'fpop' + (onLeft ? ' left' : '')}
                      // the label's bottom-left on the object's top-right corner
                      // (transform in .fpop), so it never covers the object
                      style={{
                        left: `${right}ch`,
                        top: `${Math.max(0, top - lift)}em`,
                      }}
                    >
                      <kbd className="fpop-key">F</kbd>
                      <span className="fpop-name">
                        {/* (with the can in hand, water is poured for as long as F is held) */}
                        {ref.kind === 'crop' && copy.yes === 'Water' && equipped?.tool === 'water' ? `hold to ${copy.action}` : copy.action}
                      </span>
                    </div>
                  );
                })()}

              {nothingEnt && (
                <div
                  className="saypop"
                  style={{
                    // in the F label's own spot (it stands in for that label
                    // meanwhile), its bottom-left on the label's anchor
                    left: `${entLabelAnchor(nothingEnt, entLabelLeft(nothingEnt)).right}ch`,
                    top: `${entLabelAnchor(nothingEnt, entLabelLeft(nothingEnt)).top}em`,
                    transform: entLabelLeft(nothingEnt) ? 'translate(calc(-100% - 0.3em), calc(-100% - 0.3em))' : 'translateY(calc(-100% - 0.3em))',
                  }}
                >
                  <span>{nothingText}</span>
                </div>
              )}

              {/* at the pond (see pondPrompt) */}
              {pondPrompt && !iaNearPond && (
                <div className="fpop" style={{ left: `${pondPrompt.at.right}ch`, top: `${pondPrompt.at.top}em` }}>
                  <kbd className="fpop-key">F</kbd>
                  <span className="fpop-name">fill water</span>
                </div>
              )}
              {bedPrompt && (
                <div className="fpop" style={{ left: `${bedPrompt.at.right}ch`, top: `${bedPrompt.at.top}em` }}>
                  <kbd className="fpop-key">F</kbd>
                  <span className="fpop-name">plant seed</span>
                </div>
              )}

              {/* the boat's keys (see boatPrompt) */}
              {boatPrompt && (
                <div className={'fpop' + (boatPrompt.at.side !== 'right' ? ' ' + boatPrompt.at.side : '')} style={{ left: `${boatPrompt.at.right}ch`, top: `${boatPrompt.at.top}em` }}>
                  {!iaNearBoat && (
                    <>
                      <kbd className="fpop-key">F</kbd>
                      <span className="fpop-name">{boatPrompt.kind === 'board' ? QL.board : QL.land}</span>
                    </>
                  )}
                  {boatPrompt.kind === 'board' && (
                    <>
                      <kbd className="fpop-key">B</kbd>
                      <span className="fpop-name">{QL.stow}</span>
                    </>
                  )}
                </div>
              )}

              {bubbleEl}
              </div>
            </div>
          </div>
        </div>
      </div>

      {!cinematic && <TouchControls onHold={holdStart} onRelease={holdEnd} onF={pressF} onI={toggleInventory} />}

      {/* a picture hint (the light bulb): placeholder text until the art is
          drawn - the [bracketed] line says what the picture will show */}
      {hintCard && (
        <div className="overlay hint-overlay" onClick={(e) => e.target === e.currentTarget && setHintCard(null)}>
          <div className="ds-panel hint-card" role="dialog" aria-label="hint">
            <div className="ds-panel-title">Hint</div>
            {hintCard.split('\n').map((line, j) => (
              <p key={j} className={line.startsWith('[') ? 'hint-pic' : 'ds-panel-text'}>
                {line}
              </p>
            ))}
            <div className="hint-foot">
              <button className="ds-action go" onClick={() => setHintCard(null)}>
                <span>Got it</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {NEW_DESIGN && <Notes ready={!introAActive && cinematic !== 'introB'} onBackup={downloadBackup} />}
      {/* a first discovery: top centre, one at a time (the new design: a note) */}
      {!NEW_DESIGN && discoveryQueue[0] && (
        <DiscoveryToast
          key={discoveryQueue[0]}
          title={DISCOVERIES[discoveryQueue[0]].title}
          sub={DISCOVERIES[discoveryQueue[0]].sub}
          onDone={() => setDiscoveryQueue((q) => q.slice(1))}
        />
      )}

      {/* ---- unified intro overlay stack ----
          Stages 1-14 (IntroA) render on top of everything else, including
          stage 15's own cinematic-blackout below — that div starts already
          fully opaque (blackout=true from mount), so the instant IntroA
          unmounts (right as its final 3s black hold ends and it calls
          onComplete -> setIntroAActive(false)) there is no visible seam:
          black hands off to black, one frame apart, same as the retired
          prototype's own reveal-while-already-black handoff. */}
      {introAActive &&
        (!INTRO_OLD ? (
          <IntroCinematic
            ref={introARef}
            devTimeline={import.meta.env.DEV && INTRO_CINEMATIC}
            startAt={CINEMATIC_START}
            // the cinematic ends on 3 s of black: the wake-up starts from black
            onComplete={() => setIntroAActive(false)}
          />
        ) : (
          <IntroA ref={introARef} onComplete={() => setIntroAActive(false)} />
        ))}
      {/* Mounted for the cinematic's whole run (not just while `blackout` is
          true) so the opacity:1->0 transition below actually gets to play
          instead of the div vanishing the instant blackout flips false. */}
      {cinematic === 'introB' && (
        <div
          className="cinematic-blackout"
          style={{ transition: `opacity ${EYE_OPEN_MS}ms ease`, opacity: blackout ? 1 : 0 }}
        />
      )}
      {/* Letterbox bars are stage-15+ only (the in-world wake-up/Mitchy
          cinematic) — Stage A's prologue (IntroA) has its own bottom-center
          narration box instead (IntroNarration.tsx) and no letterbox at
          all, so its full-bleed 16:9 art never gets pillarboxed/cropped by
          bars sized for a different purpose. */}
      <Letterbox visible={letterboxVisible} open={letterboxOpen} />
      {(import.meta.env.DEV || SKIP_INTRO_LINK) && !introDone && (
        <button
          type="button"
          onClick={skipIntro}
          style={{
            position: 'fixed',
            right: 14,
            bottom: 14,
            // Topmost of the whole intro stack — above IntroA (10000),
            // Letterbox (10001) and .introb-dialogue-wrap (10005, both
            // styles.css/Letterbox.tsx) — it must stay clickable through
            // every stage, never covered by the letterbox bars it now also
            // renders during.
            zIndex: 10010,
            // the design system's option look (ui.css .ds-option)
            font: '13px var(--game-font, ui-monospace, monospace)',
            color: 'var(--ds-text, #deddb6)',
            background: 'var(--ds-dialogue, rgba(28, 32, 20, 0.88))',
            border: '1px solid var(--ds-line, rgba(222, 221, 182, 0.3))',
            borderRadius: 'var(--ds-radius-sm, 7px)',
            padding: '8px 16px',
            cursor: 'pointer',
          }}
        >
          Skip intro
        </button>
      )}
      {dialogue && (
        <DialogueBox
          line={dialogue}
          onAdvance={() => dialogueAdvanceRef.current?.()}
          onChoice={(i) => dialogueChoiceRef.current?.(i)}
          locked={autoAdvanceMode}
        />
      )}
      {questComplete && <QuestComplete title={questComplete.title} text={questComplete.text} />}
      {(quest?.part === 'rate1' || quest?.part === 'rate2' || quest?.part === 'end') && (
        <RatingSequence
          key={quest.part === 'rate1' ? 'rate1' : 'rate2'}
          intro={QL.ratingIntro}
          onAnswer={(rq, v) => questRate(rq.id, v)}
          end={
            quest.part === 'rate1' ? (
              <div className="rq-end">
                <button
                  className="ds-action go"
                  onClick={questToTransition}
                  title="Continue to the next part of the playtest."
                >
                  <span>Continue</span>
                </button>
              </div>
            ) : (
              <div className="rq-end">
                {(REVIEW ? REVIEW_END : QL.end).map((t) => (
                  <p key={t} className="ds-panel-text">
                    {t}
                  </p>
                ))}
                {/* the review build: no survey; back to the start screen, a new game */}
                {REVIEW && (
                  <button
                    className="ds-action go"
                    onClick={() => {
                      leftRef.current = true;
                      deleteSave();
                      setTabInGame(false);
                      window.location.assign('/');
                    }}
                  >
                    <span>Finish game</span>
                  </button>
                )}
                {!REVIEW && (
                <button
                  className="ds-action go"
                  onClick={() => {
                    // the survey knows who answers and in which order they played
                    const survey = FINAL_SURVEY_URL ? surveyUrl(FINAL_SURVEY_URL, studySession(testSession)) : null;
                    if (survey) window.open(survey, '_blank', 'noopener');
                    else console.warn('[quest] FINAL_SURVEY_URL is not set (src/quest/quests.ts)');
                    setQuest({ ...questRef.current!, part: 'end' });
                    // a personal link is done for good: no second run
                    logEvent('session', { what: 'survey', url: survey, totalMs: runClockRef.current ? Date.now() - runClockRef.current.start : null });
                    void completeInviteRun();
                  }}
                >
                  <span>Open final survey</span>
                </button>
                )}
                <p className="ds-muted">{quest.part === 'end' ? 'Please complete the survey in the new tab. If it didn’t open, try opening it again.' : 'The survey opens in a new tab.'}</p>
              </div>
            )
          }
        />
      )}
      {quest?.part === 'transition' && <TestTransition onBegin={questBeginSecond} />}
      {checkpoint && (
        <div className="checkpoint-chip" role="status">
          <SaveIcon className="hud-tc-icon" />
          <span className="hud-tc-label">{checkpoint}</span>
        </div>
      )}
      {saveScreen && (
        <div className="save-screen" role="status" aria-live="polite">
          {saveScreen === 'saving' ? (
            <p>
              Saving progress<span className="save-screen-dots" aria-hidden />
            </p>
          ) : (
            <p>Progress saved in this browser.</p>
          )}
        </div>
      )}
      {nameEntryOpen && (
        <NameEntryPanel onSubmit={(n) => nameEntryResolveRef.current?.(n)} locked={autoAdvanceMode} />
      )}
      {/* ---- the M map overlay ---- */}
      <GameMap open={mapOpen} onClose={() => setMapOpen(false)} characters={mapCharacters} ents={ents} />

      {farNote && !modal && anchorBox && (
        <AtObject key={farNote.key} anchor={iaAnchorRef}>
          <div className="ia-note" role="status">
            {farNote.text}
          </div>
        </AtObject>
      )}
      {modal && (
        // the small centred panels draw their own X inside (ui/Panel.tsx);
        // the full-screen sheets carry theirs
        <PanelCloseContext.Provider value={SHEET_MODALS.has(modal.t) ? null : xClose}>
        <div
          className={'overlay' + (askAt ? ' at-object' : '')}
          onClick={(e) => {
            if (e.target === e.currentTarget) escClose();
          }}
        >
          {/* Inventory — grid on the left, a detail sidebar on the right for
              whichever item is selected (base item via 'detail', an owned/bag
              item via 'detailOwned'), matching the reference layout: one
              panel, not a click-through to a second screen. equipPick mode
              (opened from the HUD hand slot) skips the sidebar entirely —
              there's nothing to inspect, a click just equips. */}
          {(modal.t === 'inventory' || modal.t === 'detail' || modal.t === 'detailOwned') && (
            <InventorySheet
              inv={inv}
              bag={bag}
              money={money}
              equippedId={equipped?.ownedId ?? null}
              equipPick={modal.t === 'inventory' && !!modal.equipPick}
              plantPick={plantSlotOf(modal) !== null}
              selected={
                modal.t === 'detail' ? modal.item : modal.t === 'detailOwned' ? modal.ownedId : modal.t === 'inventory' ? (modal.sel ?? null) : null
              }
              onSelectBase={(it) =>
                setModal((m) => (plantSlotOf(m) !== null ? { ...(m as Extract<Modal, { t: 'inventory' }>), sel: it } : { t: 'detail', item: it }))
              }
              onSelectOwned={(o) =>
                setModal((m) =>
                  plantSlotOf(m) !== null ? { ...(m as Extract<Modal, { t: 'inventory' }>), sel: o.ownedId } : { t: 'detailOwned', ownedId: o.ownedId, sel: 0 },
                )
              }
              onEquipPick={equipOwned}
              onPlantBase={(it) => plantBase(it, plantSlotOf(modal) ?? undefined)}
              onPlantOwned={(o) => plantOwned(o, plantSlotOf(modal) ?? undefined)}
              ownedOptList={ownedOptList}
              onBack={escClose}
              onClose={() => setModal(null)}
            />
          )}

          {modal.t === 'pay' && (
            <InventorySheet
              inv={inv}
              bag={bag}
              money={money}
              equippedId={equipped?.ownedId ?? null}
              equipPick={false}
              selected={modal.sel}
              onSelectBase={(it) => setModal((m) => (m && m.t === 'pay' ? { ...m, sel: it } : m))}
              onSelectOwned={() => {}}
              onEquipPick={() => {}}
              onPlantBase={() => {}}
              ownedOptList={ownedOptList}
              onBack={escClose}
              onClose={() => void cancelPartCPayment()}
              pay={{
                offer: modal.offer,
                price: TOKEN_PRICE_PART_C,
                help: modal.help,
                reminder: PAYMENT_REMINDER,
                onOffer: (it, n) =>
                  setModal((m) => (m && m.t === 'pay' ? { ...m, offer: { ...m.offer, [it]: n } } : m)),
                onHelp: (open) => setModal((m) => (m && m.t === 'pay' ? { ...m, help: open } : m)),
                onCancel: () => void cancelPartCPayment(),
                onBuy: () => buyPartCToken(modal.offer),
              }}
            />
          )}

          {modal.t === 'settings' && !modal.page && (
            <Panel title="Settings" className="ds-settings">
              <MenuList
                rows={[
                  {
                    name: saving || saveButton === 'saving' ? 'Saving…' : saveButton === 'saved' ? 'Saved' : 'Save game',
                    sub: (
                      <>
                        Saves progress in this browser.
                        {NEW_DESIGN && lastSavedLabel(lastSaved) && <span className="saved-line">{lastSavedLabel(lastSaved)}</span>}
                      </>
                    ),
                    icon: saveButton === 'saved' ? <CheckIcon /> : <SaveIcon />,
                    go: () => !saving && saveGameToStorage(),
                  },
                  ...(START_EDITOR
                    ? []
                    : [
                        {
                          name: 'Return to title',
                          sub: 'Progress is saved automatically before returning to the title screen.',
                          icon: <SaveExitIcon />,
                          go: backToStartScreen,
                        },
                      ]),
                  { name: 'Controls', icon: <KeysIcon />, opens: true, go: () => setModal({ t: 'settings', page: 'controls' }) },
                  // crafting panel 2 only: the preferences it crafts with
                  ...(CRAFT_FEEDBACK
                    ? [{ name: 'Crafting preferences', icon: <SlidersIcon />, opens: true, go: () => setModal({ t: 'settings', page: 'prefs' }) }]
                    : []),
                  // Mitchy's saju reading (MitchyTalk.tsx) keeps the birthday in this browser
                  ...(hasBirthDate()
                    ? [
                        {
                          name: saidNoBirthDate() ? 'Reset preference for Mitchy’s horoscope' : 'Forget my birthday',
                          sub: saidNoBirthDate() ? undefined : 'Mitchy will ask again next time.',
                          go: () => {
                            const said = saidNoBirthDate() ? 'Mitchy will ask again next time.' : 'Mitchy forgot your birthday.';
                            forgetBirthDate();
                            showToast(said);
                            setModal({ t: 'settings' });
                          },
                        },
                      ]
                    : []),
                ]}
              />
              {/* the review build: the developer's own AI key (review.ts) */}
              {REVIEW && (
                <>
                  <div className="ds-settings-section">AI</div>
                  <ReviewAi />
                </>
              )}
            </Panel>
          )}

          {modal.t === 'settings' && modal.page && (
            <Panel className={'ds-settings ds-settings-page ' + modal.page}>
              <div className="ds-settings-head">
                <button className="ds-iconbtn" onClick={() => setModal({ t: 'settings' })} aria-label="back to settings">
                  <IconBack />
                </button>
                <div className="ds-panel-title">{modal.page === 'controls' ? 'Controls' : 'Crafting preferences'}</div>
              </div>
              {modal.page === 'controls' ? (
                <div className="ds-controls">
                  {CONTROLS.map(([what, keys]) => (
                    <Row
                      key={what}
                      label={what}
                      value={keys.map((k) => (
                        <kbd key={k} className="ds-kbd">
                          {k}
                        </kbd>
                      ))}
                    />
                  ))}
                  {/* the user test's id for this run (quest/session.ts) */}
                  {testSession && !REVIEW && (
                    <div className="ds-muted ds-settings-note">
                      Test ID {testSession.participantId} · order {testSession.order}
                    </div>
                  )}
                </div>
              ) : (
                <CraftPrefsSettings />
              )}
            </Panel>
          )}

          {modal.t === 'dialog' && (
            <ChoicePanel
              title="Mitchy"
              art={
                <div className="ds-portrait-box ds-panel-face" style={mitchyAvatarStyle()}>
                  <FitSprite look={S.MITCHY_FACE_LOOK} solid={{}} fill={0.92} maxScale={3} />
                </div>
              }
              options={dialogOptions}
              details={dialogDetails}
              sel={modal.sel}
              onSel={(i) => setModal({ t: 'dialog', sel: i })}
              onPick={confirmDialog}
            />
          )}

          {modal.t === 'placed' &&
            (() => {
              const p = placedItems.find((x) => x.id === modal.id);
              if (!p) return null;
              const opts = placedOptions(p);
              return (
                <AtObject anchor={iaAnchorRef}>
                <ChoicePanel
                  title={quest?.boat?.id === p.id ? askFor(QL.board) : `Return ${p.name} to inventory?`}
                  options={opts.map((o) => o.label)}
                  sel={modal.sel}
                  onSel={(i) => setModal({ ...modal, sel: i })}
                  onPick={(i) => placedPick(p, i)}
                  keys={opts.map((o) => o.key)}
                />
                </AtObject>
              );
            })()}

          {modal.t === 'land' && (
            <AtObject anchor={iaAnchorRef}>
            <ChoicePanel
              title={askFor(QL.land)}
              options={[QL.landYes, QL.landNo]}
              sel={modal.sel}
              onSel={(i) => setModal({ ...modal, sel: i })}
              onPick={(i) => (i === 0 ? void questLand(modal.x, modal.y) : setModal(null))}
              keys={['F', 'Esc']}
            />
            </AtObject>
          )}

          {modal.t === 'talk' && (
            <MitchyTalk
              first={modal.first}
              player={{
                name: playerName || DEFAULT_PLAYER_NAME,
                look: { sprite: avatarSprite, colors: avatarRecolored.colors, palette: avatarRecolored.palette },
                solid: { eyeRow: 14 },
                cover: true,
              }}
              money={money}
              onClose={() => setModal(null)}
            />
          )}

          {modal.t === 'houseMenu' && (
            <ChoicePanel
              title="Home storage"
              options={storages.map((s, i) => {
                const n = ITEM_TYPES.reduce((sum, t) => sum + s[t], 0);
                return `Storage ${i + 1} (${n ? plural(n, 'item') : 'empty'})`;
              })}
              sel={modal.sel}
              onSel={(i) => setModal({ t: 'houseMenu', sel: i })}
              onPick={(i) => setModal({ t: 'storage', slot: i, sel: 0, menuOpen: false })}
              enter
            />
          )}

          {modal.t === 'storage' && (
            <StoragePanel
              slot={modal.slot}
              storage={storages[modal.slot]}
              inv={inv}
              money={money}
              sel={modal.sel}
              onSelect={(i) => setModal((m) => (m && m.t === 'storage' ? { ...m, sel: i, menuOpen: false } : m))}
              onAct={(entry) => storageAct(modal.slot, entry)}
              onActAll={(entry) => storageActAll(modal.slot, entry)}
              onBack={() => setModal({ t: 'houseMenu', sel: modal.slot })}
              onClose={() => setModal(null)}
            />
          )}

          {modal.t === 'shop' && (
            <ShopSheet
              tab={modal.tab}
              sellOnly={!!modal.sellOnly}
              inv={inv}
              money={money}
              pick={modal.pick}
              amount={modal.amount}
              line={modal.line}
              sel={modal.csel}
              onTab={(tb) => setModal({ ...modal, tab: tb, pick: null, amount: 1, line: null, csel: 0, confirm: null, poor: false, limited: false })}
              onPick={(it) => setModal((m) => (m && m.t === 'shop' ? { ...m, pick: it, amount: 1 } : m))}
              onAmount={(n) => setModal((m) => (m && m.t === 'shop' ? { ...m, amount: n } : m))}
              onSel={(i) => setModal((m) => (m && m.t === 'shop' ? { ...m, csel: i } : m))}
              onSell={sellPick}
              onClose={() => setModal(null)}
              buy={{
                tokens: TEST_LINK
                  ? [universalToken(hourSeed), variantToken('pre', hourSeed), variantToken('post', hourSeed)]
                  : [universalToken(hourSeed)],
                tokensLeft: tokensLeftToday,
                daily: !QUEST_ENABLED,
                picked: modal.confirm,
                actions: NEW_DESIGN ? buyActions(modal) : undefined,
                line: NEW_DESIGN
                  ? buyLine(modal)
                  : modal.limited || modal.poor
                    ? buyLine(modal)
                    : modal.line,
                onPick: (it) =>
                  setModal((m) => (m && m.t === 'shop' ? { ...m, confirm: it, csel: 0, poor: false, limited: false, line: null } : m)),
                onBuy: buyConfirm,
              }}
            />
          )}

          {modal.t === 'interact' &&
            (() => {
              const copy = describeInteraction(modal.ref, interactCtx);
              if (!copy) return null;
              return (
                <AtObject anchor={iaAnchorRef}>
                <ChoicePanel
                  title={askFor(copy.action)}
                  options={[copy.yes, copy.no ?? 'Cancel']}
                  sel={modal.sel}
                  onSel={(i) => setModal({ ...modal, sel: i })}
                  onPick={(i) => {
                    // close before acting — see the 'interact' case in
                    // optInfo() for why the order matters
                    setModal(null);
                    if (i === 0) doInteraction(modal.ref);
                  }}
                  keys={['F', 'Esc']}
                />
                </AtObject>
              );
            })()}

          {modal.t === 'paint' &&
            (() => {
              const o = bag.find((x) => x.ownedId === modal.ownedId);
              if (!o) return null;
              const ask = (way?: PaintWay) => setModal({ ...modal, ask: way });
              return (
                <Sheet label="Paint workshop" onBack={() => ask('back')} onClose={() => ask('close')} money={money} fill>
                  <Frame className="cw3">
                    <PaintWorkshop
                      ref={paintRef}
                      world={paintWorld}
                      item={o}
                      title={`Paint your ${o.name}`}
                      savedNote={`Changes saved to ${o.name}.`}
                      covered={!!modal.ask}
                      onBack={() => ask('back')}
                      draft={draftsRef.current.paint?.ownedId === o.ownedId ? draftsRef.current.paint.look : undefined}
                      onDraft={(look) => setDraft({ paint: look ? { ownedId: o.ownedId, look } : undefined })}
                      onSave={(edited) => {
                        const look = { sprite: edited.sprite, colors: edited.colors, bg: edited.bg, palette: edited.palette, color: edited.color };
                        setBag((b) => b.map((x) => (x.ownedId === o.ownedId ? { ...x, ...look } : x)));
                        setEquipped((e) => (e?.ownedId === o.ownedId ? { ...e, ...look } : e));
                        // written to the save right away (after this render, so the
                        // snapshot has the painted look): a reload keeps the paint
                        setPaintSaved((n) => n + 1);
                      }}
                    />
                  </Frame>
                  {modal.ask && (
                    <PaintLeave
                      key={modal.ask}
                      way={modal.ask}
                      paint={paintRef}
                      onGo={() => {
                        setDraft({ paint: undefined });
                        setModal(modal.ask === 'back' ? { t: 'detailOwned', ownedId: o.ownedId, sel: 0 } : null);
                      }}
                      onStay={() => ask(undefined)}
                    />
                  )}
                </Sheet>
              );
            })()}
          {modal.t === 'recraft' && (
            <RecraftSheet
              items={bag.filter((o) => o.kind !== 'token')}
              placed={placedItems}
              money={money}
              line={modal.line ?? null}
              onRecraft={startRecraft}
              onBack={() => setModal({ t: 'dialog', sel: 1 })}
              onClose={() => setModal(null)}
            />
          )}

          {modal.t === 'craft' && (
            <CraftModal
              key={`${modal.token.ownedId}-${modal.token.variant ?? questCond ?? ''}`}
              token={modal.token}
              world={paintWorld}
              choices={CRAFT_CHOICES}
              // a variant token (/test) opens its own design, whatever the quest's
              feedback={modal.token.variant ? modal.token.variant === 'post' : questCond ? questCond === 'post' : CRAFT_FEEDBACK}
              clarify={modal.token.variant ? modal.token.variant === 'pre' : questCond ? questCond === 'pre' : CRAFT_CLARIFY}
              imagePlan={IMAGE_CRAFT}
              cond={modal.token.variant ?? questCond ?? undefined}
              launch={isStep(quest, 'vehicle') && !modal.token.free ? { label: QL.launch, go: () => questLaunch() } : undefined}
              player={{
                name: playerName || DEFAULT_PLAYER_NAME,
                look: { sprite: avatarSprite, colors: avatarRecolored.colors, palette: avatarRecolored.palette },
                solid: { eyeRow: 14 },
                cover: true,
              }}
              money={money}
              onSpend={(n) => {
                craftSpentRef.current += n;
                setMoney((mo) => mo - n);
              }}
              draft={modal.recraft ? undefined : draftsRef.current.idea}
              onDraft={modal.recraft ? undefined : (idea) => setDraft({ idea })}
              onDraftLost={() =>
                addNote({ id: 'draft-lost', icon: 'pencil', title: 'Description unavailable', lines: ['The last description couldn’t be restored. Enter it again to continue.'] })
              }
              savedAt={lastSaved}
              hasSave={lastSaved !== null || !!loadSave()}
              onBackup={downloadBackup}
              resume={modal.recraft ? { name: modal.recraft.name, chat: modal.recraft.chat, item: modal.recraft.item, prompt: modal.recraft.prompt } : undefined}
              reworks={
                QUEST_ENABLED && !modal.token.free && craftPanelRef.current
                  ? { used: craftPanelRef.current.used, of: reworksOf(craftPanelRef.current.chain), chain: craftPanelRef.current.chain, onRework }
                  : undefined
              }
              onConsume={(equip, item) => consumeCraft(modal.token.ownedId, item, equip, modal.recraft?.replaces)}
              onClose={closeCraft}
              confirmClose={!!modal.confirmClose}
              onConfirmChange={(v) =>
                setModal((m) => (m && m.t === 'craft' ? { ...m, confirmClose: v } : m))
              }
              onBusyChange={(b) => {
                craftBusyRef.current = b;
              }}
              onDoneChange={(d) => {
                craftDoneRef.current = d;
              }}
            />
          )}

          {modal.t === 'crop' &&
            (() => {
              const c = crops.find((x) => x.slot === modal.slot);
              if (!c) return null;
              const st = cropStatus(c, wt, fxFor(c.slot));
              const status =
                c.stage === 'ready'
                  ? null // (the title says it)
                  : c.stage === 'failed'
                    ? 'This plant dried out.'
                    : isFillCrop(c)
                      ? (() => {
                          const { bar, drop } = waterLevel(c, wt);
                          return bar > 0
                            ? `Water bar at ${Math.round(bar * 100)}%. Keep watering until it’s full.`
                            : `Water within ${timeLeft(drop * DRY_MS)} to keep this plant from drying out.`;
                        })()
                      : c.dormant
                        ? 'Water this seed to help it grow.'
                        : `${Math.round(st.progress * 100)}% grown. Ready in about ${timeLeft(st.msToMature)}. ${
                            st.thirsty ? `Water within ${timeLeft(st.msToFail)}.` : `Water again in about ${timeLeft(st.msToDue)}.`
                          }`;
              return (
                <AtObject anchor={iaAnchorRef}>
                <ChoicePanel
                  title={askFor(describeInteraction({ kind: 'crop', slot: c.slot }, interactCtx)?.action ?? c.name)}
                  art={
                    <div className="ds-panel-plant">
                      {(() => {
                        const look = cropLook(c, wt, fxFor(c.slot));
                        return <FitSprite look={look} fill={0.8} maxScale={3} cells={!!look.palette} />;
                      })()}
                    </div>
                  }
                  question={status}
                  options={cropOptions(c)}
                  sel={modal.sel ?? 0}
                  onSel={(i) => setModal({ ...modal, sel: i })}
                  onPick={(i) => cropPick(c, i)}
                  keys={['F', 'Esc']}
                />
                </AtObject>
              );
            })()}
        </div>
        </PanelCloseContext.Provider>
      )}
    </div>
  );
}

// A plant's water bar (pixel art): the drop on the left - its own level,
// draining once the bar is empty - then 4 segments that fill with water
// while it's poured (full = grown). See waterLevel in farm.ts.
const DROP_PX = ['...oo...', '..oiio..', '..oiio..', '.oiiiio.', '.oiiiio.', 'oiiiiiio', 'oiiiiiio', 'oiiiiiio', '.oiiiio.', '..oooo..'];
const WB = { line: '#3a2117', empty: '#241713', hi: '#a9e0ff', mid: '#4ea6e3', deep: '#2b6fb3', glint: '#e8f7ff', rim: 'rgba(242, 234, 217, 0.85)' };
function WaterBar({ level, style }: { level: { bar: number; drop: number }; style: React.CSSProperties }) {
  // drawn into a pixel grid (1px margin for the light rim around it all)
  const grid = new Map<string, string>();
  const dot = (x: number, y: number, fill: string, w = 1, h = 1) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) grid.set(`${xx + 1},${yy + 1}`, fill);
  };
  // the drop: interior rows 1..8 fill from the bottom
  const dropRows = Math.round(level.drop * 8);
  DROP_PX.forEach((row, y) =>
    row.split('').forEach((ch, x) => {
      if (ch === 'o') dot(x, y, WB.line);
      else if (ch === 'i') {
        const wet = y >= 9 - dropRows;
        dot(x, y, wet ? (y === 9 - dropRows ? WB.hi : y >= 7 ? WB.deep : WB.mid) : WB.empty);
      }
    }),
  );
  if (dropRows >= 4) dot(2, 6, WB.glint);
  // the bar: outline, then 4 segments of 6px with 1px dividers
  const X0 = 10;
  dot(X0, 1, WB.line, 29, 1);
  dot(X0, 8, WB.line, 29, 1);
  dot(X0, 1, WB.line, 1, 8);
  dot(X0 + 28, 1, WB.line, 1, 8);
  for (let i = 0; i < 4; i++) {
    const sx = X0 + 1 + i * 7;
    if (i > 0) dot(sx - 1, 2, WB.line, 1, 6);
    dot(sx, 2, WB.empty, 6, 6);
    const w = Math.round(Math.max(0, Math.min(1, level.bar * 4 - i)) * 6);
    if (w > 0) {
      dot(sx, 2, WB.hi, w, 1);
      dot(sx, 3, WB.mid, w, 3);
      dot(sx, 6, WB.deep, w, 2);
    }
  }
  // the light rim: every free pixel touching a drawn one
  const rim: string[] = [];
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 41; x++) {
      if (grid.has(`${x},${y}`)) continue;
      let touch = false;
      for (let dy = -1; dy <= 1 && !touch; dy++) for (let dx = -1; dx <= 1 && !touch; dx++) touch = grid.has(`${x + dx},${y + dy}`);
      if (touch) rim.push(`${x},${y}`);
    }
  return (
    <svg className="water-bar" viewBox="0 0 41 12" shapeRendering="crispEdges" style={style} aria-hidden>
      {rim.map((k) => {
        const [x, y] = k.split(',').map(Number);
        return <rect key={'r' + k} x={x} y={y} width={1} height={1} fill={WB.rim} />;
      })}
      {[...grid].map(([k, fill]) => {
        const [x, y] = k.split(',').map(Number);
        return <rect key={k} x={x} y={y} width={1} height={1} fill={fill} />;
      })}
    </svg>
  );
}

// Mitchy's Recraft: the crafted items in the bag, laid out like the
// workshop's chat history (picture, prompt, when), each with its Recraft
// button: 12 coins, then back into that item's chat to give a new prompt.
function RecraftSheet({
  items,
  placed,
  money,
  line,
  onRecraft,
  onBack,
  onClose,
}: {
  items: OwnedItem[];
  placed: PlacedItem[]; // in the world: listed greyed (pick it up to recraft it)
  money: number;
  line: string | null;
  onRecraft: (item: OwnedItem, rec: CraftRecord | null) => void;
  onBack: () => void;
  onClose: () => void;
}) {
  const history = useMemo(() => loadHistory(), []);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const recOf = (o: { name: string; sprite: string[] }) =>
    history.find((r) => r.name === o.name && r.sprite.join('\n') === o.sprite.join('\n')) ??
    history.find((r) => r.name === o.name) ??
    null;
  return (
    <Sheet label="Recraft" money={money} onBack={onBack} onClose={onClose}>
      <div className="ds-panel-title recraft-title">Recraft</div>
      <div className="recraft">
        <p className="ds-muted recraft-sub">Describe a new version of an item. The finished design will replace the original.</p>
        <div className="recraft-list">
          {items.length === 0 && placed.length === 0 &&
            (NEW_DESIGN ? (
              <Empty icon={<IconSpark size={40} />} title="Nothing to recraft yet" text="Use a crafting token to make something first." />
            ) : (
              <div className="ds-muted recraft-empty">Nothing to recraft yet. Use a crafting token to make something first.</div>
            ))}
          {items.map((o) => {
            const rec = recOf(o);
            return (
              <div key={o.ownedId} className="recraft-row">
                <span className="recraft-thumb">
                  <FitSprite look={{ sprite: o.sprite, color: o.color, palette: o.palette, colors: o.colors, bg: o.bg }} fill={0.8} maxScale={1.6} cells />
                </span>
                <span className="recraft-text">
                  <span className="recraft-name">{o.name}</span>
                  <span className="recraft-prompt">{rec ? `“${rec.prompt}”` : o.desc}</span>
                  {rec && <span className="ds-muted">{ago(rec.at)}</span>}
                </span>
                <button className="ds-option recraft-btn" onClick={() => onRecraft(o, rec)}>
                  Recraft <Price n={RECRAFT_PRICE} />
                </button>
              </div>
            );
          })}
          {placed.map((o) => {
            const rec = recOf(o);
            return (
              <div
                key={o.id}
                className="recraft-row away"
                onMouseEnter={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setTip({ x: r.left + r.width / 2, y: r.top });
                }}
                onMouseLeave={() => setTip(null)}
              >
                <span className="recraft-thumb">
                  <FitSprite look={{ sprite: o.sprite, color: o.color, palette: o.palette, colors: o.colors, bg: o.bg }} fill={0.8} maxScale={1.6} cells />
                </span>
                <span className="recraft-text">
                  <span className="recraft-name">{o.name}</span>
                  <span className="recraft-prompt">{rec ? `“${rec.prompt}”` : o.desc}</span>
                  <span className="ds-muted">Placed in the world</span>
                </span>
                <button className="ds-option recraft-btn" disabled aria-disabled>
                  Recraft <Price n={RECRAFT_PRICE} />
                </button>
              </div>
            );
          })}
        </div>
        {tip &&
          createPortal(
            <div className="ds-slot-tip" role="tooltip" style={{ left: tip.x, top: tip.y }}>
              Return this item to your inventory to recraft it.
            </div>,
            document.body,
          )}
        {line && <p className="recraft-line">{line}</p>}
      </div>
    </Sheet>
  );
}

// An empty window (the new design): what is missing, and how to get it
const Empty = ({ icon, title, text }: { icon: ReactNode; title: string; text: string }) => (
  <div className="empty">
    {icon}
    <b>{title}</b>
    <span>{text}</span>
  </div>
);
const IconCoinLine = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v8M14.2 9.6c-.5-.6-1.2-.9-2.2-.9-1.3 0-2.2.6-2.2 1.5 0 2.2 4.5.9 4.5 3.2 0 1-.9 1.6-2.3 1.6-1 0-1.8-.3-2.3-1" />
  </svg>
);

// A resource's description, as the Inventory shows it — the shop's sell
// screen shows the very same text for the same item.
function BaseItemText({ item, fact }: { item: ItemType; fact: string | null }) {
  return (
    <>
      <p>{ITEM_INFO[item].desc}</p>
      <p className="ds-muted">Fun fact: {fact ?? '…'}</p>
    </>
  );
}

// The shop, on the shared UI design system: Sell lists your resources in the
// Inventory's slots, the selected one's details on the right (same text as
// the Inventory), Mitchy's line under the slots and the amount / Sell / Never
// mind column under the details. Prices are fixed: the coin value the
// Inventory shows (basePrice). The rail under the back button switches to
// Buy, which renders `children`.
// The shop's Buy side, laid out like its Sell side: just the crafting token
// in the slots, the picked item's details on the right, her line and Buy /
// Cancel underneath.
interface ShopBuyProps {
  tokens: ShopItem[]; // the token, or (/test) also both variant tokens
  tokensLeft: number; // tokens the shop still sells (3 in all, or 3 a day; Infinity on /test)
  daily: boolean; // the limit is per day (not the quest links)
  picked: ShopItem | null;
  line: string | null;
  onPick: (it: ShopItem) => void;
  onBuy: () => void;
  actions?: ShopAction[]; // the new design's buttons (App buyActions)
}
interface ShopAction {
  label: ReactNode;
  run: () => void;
}
function ShopBuy({
  tokens,
  tokensLeft,
  daily,
  picked,
  line,
  onPick,
  onBuy,
  actions,
  sel,
  onSel,
  onClose,
}: ShopBuyProps & { sel: number; onSel: (i: number) => void; onClose: () => void }) {
  const items = tokens;
  const isToken = picked?.kind === 'token';
  const unlimited = !Number.isFinite(tokensLeft);
  return (
    <>
      <Split>
        <div className="ds-buy">
          {!NEW_DESIGN && <div className="ds-buy-head">
            <span className="ds-sec-label">Mitchy’s stock</span>
            <span className="ds-muted">{unlimited ? 'unlimited tokens' : `${Math.max(0, tokensLeft)} token${tokensLeft === 1 ? '' : 's'} left${daily ? ' today' : ''}`}</span>
          </div>}
          <SlotGrid
            slots={items.map((it) => ({
              key: it.id,
              look: { sprite: it.sprite, color: it.color, palette: it.palette, colors: it.colors, bg: it.bg },
              tag: it.kind === 'token' ? 'TOKEN' : undefined,
              label: `${it.name}, ${it.price} coins`,
            }))}
            selected={picked?.id ?? null}
            onSelect={(sl) => {
              const it = items.find((x) => x.id === sl.key);
              if (it) onPick(it);
            }}
            minSlots={NEW_DESIGN ? 20 : 15}
          />
        </div>
        {picked ? (
          <DetailPanel
            faded={NEW_DESIGN && isToken && tokensLeft <= 0}
            look={{ sprite: picked.sprite, color: picked.color, palette: picked.palette, colors: picked.colors, bg: picked.bg }}
            title={picked.name}
            tag={{
              price: picked.price,
              amount: isToken && !unlimited ? `${Math.max(0, tokensLeft)} left${daily ? ' today' : ''}` : undefined,
            }}
            stats={[
              { icon: <IconCoin />, value: picked.price, label: 'Price' },
              ...(isToken && !unlimited ? [{ icon: <IconBag />, value: Math.max(0, tokensLeft), label: daily ? 'Left today' : 'Left' }] : []),
            ]}
          >
            <p>{picked.desc}</p>
            <p className="ds-muted">{picked.funcDesc}</p>
          </DetailPanel>
        ) : (
          <DetailPanel empty="Select an item to see its details." />
        )}
      </Split>
      <div className="ds-shop-bottom">
        <div className="ds-dialogue ds-shop-talk">
          <div className="ds-dialogue-name">Mitchy</div>
          <span className="ds-bracket tl" />
          <span className="ds-bracket tr" />
          <span className="ds-bracket bl" />
          <span className="ds-bracket br" />
          <div className="ds-dialogue-text">
            {line ??
              (picked
                ? isToken
                  ? 'A crafting token. Such a small thing for so many possibilities.'
                  : `Ah, you’ve spotted ${picked.name}. You have a good eye.`
                : 'Looking for a crafting token? Bring me an idea and I’ll see what I can make.')}
          </div>
        </div>
        <div className="ds-shop-actions">
          <div className="ds-options" role="listbox">
            {actions?.map((a, i) => (
              <button
                key={i}
                role="option"
                aria-selected={sel === i || actions.length === 1}
                className={'ds-option ds-shop-sell' + (sel === i || actions.length === 1 ? ' sel' : '')}
                onMouseEnter={() => onSel(i)}
                onClick={a.run}
              >
                {a.label}
              </button>
            ))}
            {!actions && <>
            <button
              role="option"
              aria-selected={sel === 0}
              className={'ds-option ds-shop-sell' + (sel === 0 ? ' sel' : '')}
              disabled={!picked}
              onMouseEnter={() => onSel(0)}
              onClick={onBuy}
            >
              Buy for <Price n={picked?.price ?? 0} />
            </button>
            <button
              role="option"
              aria-selected={sel === 1}
              className={'ds-option' + (sel === 1 ? ' sel' : '')}
              onMouseEnter={() => onSel(1)}
              onClick={onClose}
            >
              Cancel
            </button>
            </>}
          </div>
        </div>
      </div>
    </>
  );
}

function ShopSheet({
  tab,
  inv,
  money,
  pick,
  amount,
  line,
  sel,
  onTab,
  onPick,
  onAmount,
  onSel,
  onSell,
  onClose,
  buy,
  sellOnly = false,
}: {
  tab: 'sell' | 'buy';
  sellOnly?: boolean;
  inv: Record<ItemType, number>;
  money: number;
  pick: ItemType | null;
  amount: number;
  line: string | null;
  sel: number; // 0 = Sell, 1 = Cancel (keyboard)
  onTab: (tab: 'sell' | 'buy') => void;
  onPick: (it: ItemType) => void;
  onAmount: (n: number) => void;
  onSel: (i: number) => void;
  onSell: () => void;
  onClose: () => void;
  buy: ShopBuyProps;
}) {
  const owned = ITEM_TYPES.filter((t) => inv[t] > 0 && !UNSELLABLE.has(t));
  // what can't be sold (seeds) is still shown, greyed, after the rest
  const unsellable = ITEM_TYPES.filter((t) => inv[t] > 0 && UNSELLABLE.has(t));
  const item = pick && inv[pick] > 0 ? pick : (owned[0] ?? null);
  const fact = useFunFact(tab === 'sell' ? item : null);
  const price = item ? basePrice(item) : 0;
  const n = item ? Math.max(1, Math.min(amount, inv[item])) : 0;

  const rail = sellOnly ? undefined : NEW_DESIGN ? (
    <ShopFlags tab={tab} onTab={onTab} />
  ) : (
    <>
      {(['buy', 'sell'] as const).map((t) => (
        <button
          key={t}
          className={'ds-iconbtn ds-rail-btn' + (tab === t ? ' on' : '')}
          onClick={() => onTab(t)}
          aria-label={t === 'sell' ? 'Sell' : 'Buy'}
          aria-pressed={tab === t}
          title={t === 'sell' ? 'Sell' : 'Buy'}
        >
          {t === 'sell' ? <IconSell /> : <IconBuy />}
        </button>
      ))}
    </>
  );

  return (
    <Sheet label={tab === 'sell' ? 'Sell to Mitchy' : 'Buy from Mitchy'} onClose={onClose} onBack={onClose} money={money} rail={rail} fill>
      {tab === 'buy' ? (
        <ShopBuy {...buy} sel={sel} onSel={onSel} onClose={onClose} />
      ) : (
        <>
          <Split>
            <SlotGrid
              slots={[
                ...owned.map((it) => ({
                  key: it,
                  look: baseLook(it),
                  count: inv[it],
                  label: ITEM_INFO[it].name,
                })),
                ...unsellable.map((it) => ({
                  key: it,
                  look: baseLook(it),
                  count: inv[it],
                  label: ITEM_INFO[it].name,
                  disabled: true,
                  note: 'This item can’t be sold.',
                })),
              ]}
              selected={item}
              onSelect={(s) => onPick(s.key as ItemType)}
            />
            {item ? (
              <DetailPanel
                look={baseLook(item)}
                title={ITEM_INFO[item].name}
                tag={{ price, amount: `×${inv[item]}` }}
                stats={[
                  { icon: <IconCoin />, value: price, label: 'Sell price' },
                  { icon: <IconBag />, value: inv[item], label: 'In inventory' },
                ]}
              >
                <BaseItemText item={item} fact={fact} />
              </DetailPanel>
            ) : (
              <DetailPanel empty={<Empty icon={<IconCoinLine />} title="Nothing to sell yet" text="Gather resources or harvest a crop to sell here." />} />
            )}
          </Split>
          <div className="ds-shop-bottom">
            <div className="ds-dialogue ds-shop-talk">
              <div className="ds-dialogue-name">Mitchy</div>
              <span className="ds-bracket tl" />
              <span className="ds-bracket tr" />
              <span className="ds-bracket bl" />
              <span className="ds-bracket br" />
              <div className="ds-dialogue-text">
                {line ?? (item ? 'What would you like to sell?' : 'I’m always happy to buy flowers. Bring me a few next time you’re passing by.')}
              </div>
            </div>
            <div className="ds-shop-actions">
              {(item || !NEW_DESIGN) && <div className="ds-shop-amount" role="group" aria-label="Amount to sell">
                {/* back from 1 wraps round to everything you have */}
                <button
                  disabled={!item || inv[item] <= 1}
                  onClick={() => item && onAmount(n <= 1 ? inv[item] : n - 1)}
                  aria-label={n <= 1 ? 'Select all' : 'Fewer'}
                  title={n <= 1 ? 'Select all' : undefined}
                >
                  <svg viewBox="0 0 12 14" width="12" height="14" aria-hidden>
                    <path d="M11 1L2 7l9 6z" fill="currentColor" />
                  </svg>
                </button>
                <span aria-live="polite">{n}</span>
                {/* …and forward from everything wraps back to 1 */}
                <button
                  disabled={!item || inv[item] <= 1}
                  onClick={() => item && onAmount(n >= inv[item] ? 1 : n + 1)}
                  aria-label={n >= (item ? inv[item] : 0) ? 'One' : 'More'}
                >
                  <svg viewBox="0 0 12 14" width="12" height="14" aria-hidden>
                    <path d="M1 1l9 6-9 6z" fill="currentColor" />
                  </svg>
                </button>
              </div>}
              <div className="ds-options" role="listbox">
                {(item || !NEW_DESIGN) && <button
                  role="option"
                  aria-selected={sel === 0}
                  className={'ds-option ds-shop-sell' + (sel === 0 ? ' sel' : '')}
                  disabled={!item}
                  onMouseEnter={() => onSel(0)}
                  onClick={onSell}
                >
                  Sell for <Price n={n * price} />
                </button>}
                <button
                  role="option"
                  aria-selected={sel === 1}
                  className={'ds-option' + (sel === 1 || (NEW_DESIGN && !item) ? ' sel' : '')}
                  onMouseEnter={() => onSel(1)}
                  onClick={onClose}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </Sheet>
  );
}

// The inventory, on the shared UI design system (src/ui): the items in equal
// slots on the left, the selected one's details and actions on the right.
// equipPick (opened from the HUD hand slot) greys out whatever can't be held
// and equips on click instead of showing details.
//
// `pay` turns the same inventory into Intro Part C's resource-payment mode:
// only resources can be picked, the detail panel gains − n + for the amount
// to give, and the running offer, the reminder, Cancel and Buy sit under it.
// The offer lives in the caller's state, so switching items or opening the
// reminder never loses it.
export interface PayMode {
  offer: Partial<Record<ItemType, number>>;
  price: number;
  help: boolean;
  reminder: { title: string; price: string; goal: string; payment: string };
  onOffer: (it: ItemType, n: number) => void;
  onHelp: (open: boolean) => void;
  onCancel: () => void;
  onBuy: () => void;
}

const coinValue = (n: number) => (
  <>
    <IconCoin size={18} /> {n}
  </>
);

// the garden bed spot an inventory opened in plant mode plants into
const plantSlotOf = (m: Modal | null): number | null => (m && m.t === 'inventory' && m.plantSlot !== undefined ? m.plantSlot : null);

// a crafted thing that can go in the garden bed (a plant or food)
const canPlantOwned = (o: OwnedItem) => o.kind !== 'token' && (o.category === 'plant' || o.category === 'food');

function InventorySheet({
  inv,
  bag,
  money,
  equippedId,
  equipPick,
  plantPick = false,
  onPlantOwned,
  selected,
  onSelectBase,
  onSelectOwned,
  onEquipPick,
  onPlantBase,
  ownedOptList,
  onBack,
  onClose,
  pay,
}: {
  inv: Record<ItemType, number>;
  bag: OwnedItem[];
  money: number;
  equippedId: string | null;
  equipPick: boolean;
  // opened with [F] at the garden bed: only what can be planted, and its Plant
  plantPick?: boolean;
  onPlantOwned?: (o: OwnedItem) => void;
  selected: string | null;
  onSelectBase: (it: ItemType) => void;
  onSelectOwned: (o: OwnedItem) => void;
  onEquipPick: (o: OwnedItem) => void;
  onPlantBase: (it: ItemType) => void;
  ownedOptList: (o: OwnedItem) => { labels: string[]; pick: (i: number) => void };
  onBack: () => void;
  onClose: () => void;
  pay?: PayMode;
}) {
  const bases = ITEM_TYPES.filter((t) => inv[t] > 0);
  const slots: Slot[] = [
    ...bases.map((it) => ({
      key: it,
      look: baseLook(it),
      count: inv[it],
      label: ITEM_INFO[it].name,
      disabled: equipPick || (plantPick && !PLANTABLE_BASE.includes(it)), // raw materials can't be held
    })),
    ...bag.map((o) => ({
      key: o.ownedId,
      look: { sprite: o.sprite, colors: o.colors, bg: o.bg, palette: o.palette, color: o.color, texture: o.textureModifier },
      tag: o.kind === 'token' ? 'TOKEN' : equippedId === o.ownedId ? 'EQ' : undefined,
      label: o.name,
      // payment takes resources only; equip-pick only what can be held
      disabled: !!pay || (equipPick && (o.kind === 'token' || !o.equip || !!o.equip.float)) || (plantPick && !canPlantOwned(o)),
    })),
  ];
  // Nothing picked yet: show the first item, like the reference does.
  const shown = selected ?? (equipPick ? null : plantPick ? (slots.find((x) => !x.disabled)?.key ?? null) : (slots[0]?.key ?? null));
  const base = bases.find((b) => b === shown) ?? null;
  const owned = base || pay ? null : (bag.find((o) => o.ownedId === shown) ?? null);
  const fact = useFunFact(base);

  // ---- payment mode: the running offer ----
  const offered = pay
    ? ITEM_TYPES.reduce((sum, t) => sum + Math.min(pay.offer[t] ?? 0, inv[t]) * basePrice(t), 0)
    : 0;
  const enough = !!pay && offered >= pay.price;
  const payBlock = pay && (
    <div className="ds-pay">
      {pay.help ? (
        <div className="ds-reminder">
          <div className="ds-reminder-title">{pay.reminder.title}</div>
          <Row label="Price" value={pay.reminder.price} />
          <p>
            <span className="ds-muted">Goal: </span>
            {pay.reminder.goal}
          </p>
          <p>
            <span className="ds-muted">Payment: </span>
            {pay.reminder.payment}
          </p>
        </div>
      ) : (
        <>
          {base && (
            <>
              <Row
                label="Amount to give"
                value={
                  <Stepper
                    label="Amount to give"
                    value={pay.offer[base] ?? 0}
                    max={inv[base]}
                    onChange={(n) => pay.onOffer(base, n)}
                  />
                }
              />
              <Row label="Value from this item" value={coinValue((pay.offer[base] ?? 0) * basePrice(base))} />
            </>
          )}
          <div className="ds-pay-total">
            <Row label="Current offer" value={`${offered} / ${pay.price}`} strong />
            <div className={'ds-pay-status' + (enough ? ' ok' : '')}>
              {offered < pay.price
                ? `You need ${pay.price - offered} more ${pay.price - offered === 1 ? 'coin' : 'coins'}.`
                : offered > pay.price
                  ? `Your offer exceeds the price by ${coins(offered - pay.price)}. You won’t get change.`
                  : 'Exact amount'}
            </div>
          </div>
        </>
      )}
    </div>
  );
  const payActions: Action[] = pay
    ? pay.help
      ? [{ label: 'Back to my offer', onClick: () => pay.onHelp(false) }]
      : [
          { label: 'Review trade', onClick: () => pay.onHelp(true), variant: 'link' },
          { label: 'Cancel', onClick: pay.onCancel },
          { icon: <IconSpark />, label: 'Trade for a crafting token', onClick: pay.onBuy, disabled: !enough, variant: 'go' },
        ]
    : [];

  let detail: ReactNode;
  if (equipPick) {
    detail = <DetailPanel empty={slots.some((x) => !x.disabled) ? 'Choose an item to equip.' : <Empty icon={<IconHand size={40} />} title="Nothing to equip" text="You don’t have an item you can hold yet." />} />;
  } else if (base) {
    detail = (
      <DetailPanel
        look={baseLook(base)}
        title={ITEM_INFO[base].name}
        titleAside={coinValue(basePrice(base))}
        tag={{ price: basePrice(base), amount: `×${inv[base]}` }}
        stats={[{ icon: <IconBag />, value: inv[base], label: pay ? 'Owned' : 'In inventory' }]}
        extra={payBlock}
        actions={
          pay
            ? payActions
            : plantPick && PLANTABLE_BASE.includes(base)
              ? [{ icon: <IconSprout />, label: base === 'seed' ? 'Plant seed' : 'Plant', onClick: () => onPlantBase(base), variant: 'go' }]
              : []
        }
      >
        {!pay?.help && (pay ? <p>{ITEM_INFO[base].desc}</p> : <BaseItemText item={base} fact={fact} />)}
      </DetailPanel>
    );
  } else if (plantPick && !owned && !base) {
    detail = <DetailPanel empty={<Empty icon={<IconSprout size={40} />} title="Nothing to plant yet" text="You can plant seeds and suitable plants from your inventory." />} />;
  } else if (owned) {
    const { labels, pick } = plantPick
      ? canPlantOwned(owned)
        ? { labels: ['Plant in garden'], pick: () => onPlantOwned?.(owned) }
        : { labels: [] as string[], pick: () => {} }
      : ownedOptList(owned);
    const iconFor = (l: string) =>
      l === 'Plant in garden' ? <IconSprout /> : l === 'Place on island' ? <IconMap /> : l === 'Use token' ? <IconSpark /> : NEW_DESIGN && l === 'Paint' ? <IconBrush /> : <IconHand />;
    // the new design shows no tags, only the prompt, folded away (DetailPanel prompt)
    const promptTag = owned.tags?.find((t) => t.startsWith('prompt: '));
    const chips = NEW_DESIGN ? [] : (owned.tags ?? []);
    detail = (
      <DetailPanel
        look={{ sprite: owned.sprite, colors: owned.colors, bg: owned.bg, palette: owned.palette, color: owned.color, texture: owned.textureModifier }}
        title={owned.name}
        titleAside={coinValue(owned.price)}
        tag={{ price: owned.price, amount: equippedId === owned.ownedId ? 'In hand' : '×1' }}
        prompt={promptTag?.slice('prompt: '.length)}
        stats={[{ icon: <IconBag />, value: 1, label: equippedId === owned.ownedId ? 'In hand' : 'In inventory' }]}
        actions={labels.map((l, i) => ({ icon: iconFor(l), label: l, onClick: () => pick(i) }))}
      >
        {NEW_DESIGN ? (
          <p>{[owned.desc, owned.funcDesc].filter(Boolean).join(' ')}</p>
        ) : (
          <>
            <p>{owned.desc}</p>
            {owned.funcDesc && <p className="ds-muted">{owned.funcDesc}</p>}
          </>
        )}
        {/* A crafted item's effect only applies once it's PLACED near the
            beds; without saying so, a magical-sounding item looks broken. */}
        {owned.fn && !isCosmetic(owned.fn) && (
          <p>
            {capital(describeEffect(owned.fn))} Place it near your crops to activate it.
          </p>
        )}
        {chips.length > 0 && (
          <div className="ds-chips">
            {chips.map((t) => (
              <span key={t} className={'ds-chip' + (t.startsWith('prompt: ') ? ' ds-chip-prompt' : '')}>
                {t}
              </span>
            ))}
          </div>
        )}
      </DetailPanel>
    );
  } else if (pay) {
    // nothing to trade yet: still show the offer, the reminder and Cancel
    detail = (
      <aside className="ds-detail">
        <p className="ds-muted">Gather resources to trade with Mitchy.</p>
        {payBlock}
        <div className="ds-actions">
          {payActions.map((a) => (
            <button
              key={a.label}
              className={a.variant === 'link' ? 'ds-link' : 'ds-action' + (a.variant === 'go' ? ' go' : '')}
              onClick={a.onClick}
              disabled={a.disabled}
            >
              {a.icon && a.variant !== 'link' && <span className="ds-action-icon">{a.icon}</span>}
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      </aside>
    );
  } else {
    detail = (
      <DetailPanel
        empty={<Empty icon={<IconBag size={40} />} title="Your inventory is empty" text="Pick wildflowers or shake a palm tree to collect your first items." />}
      />
    );
  }

  return (
    <Sheet
      label={pay ? 'Trade with Mitchy' : equipPick ? 'Choose an item to equip' : plantPick ? 'Choose what to plant' : 'Inventory'}
      onBack={onBack}
      onClose={onClose}
      money={money}
      footer={equipPick ? 'Choose an item to equip' : plantPick ? 'Choose what to plant' : undefined}
      // the new design: the same frame as the crafting and shop windows (UMSETZUNGSPLAN 1g)
      fill={NEW_DESIGN}
    >
      <Split>
        <SlotGrid
          slots={slots}
          selected={shown}
          onSelect={(s) => {
            const o = bag.find((b) => b.ownedId === s.key);
            if (equipPick) {
              if (o) onEquipPick(o);
            } else if (o) onSelectOwned(o);
            else onSelectBase(s.key as ItemType);
          }}
        />
        {detail}
      </Split>
    </Sheet>
  );
}

// The fun-fact line for a base item, fetched once per item shown.
// One fact per item for the session, so the Inventory and the shop's sell
// screen tell the same one for the same item.
const FUN_FACTS = new Map<ItemType, Promise<string>>();
function useFunFact(item: ItemType | null): string | null {
  const [fact, setFact] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setFact(null);
    if (item) {
      let f = FUN_FACTS.get(item);
      if (!f) {
        f = getFunFact(item);
        FUN_FACTS.set(item, f);
        f.catch(() => FUN_FACTS.delete(item)); // a failed fetch may retry
      }
      f.then((v) => {
        if (alive) setFact(v);
      }).catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [item]);
  return fact;
}

// Storage (UI design system, like the Inventory): the chest's contents and
// the player's inventory as two slot grids, the selected item on the right
// with its move actions. Arrows + Enter move the selection and act.
function StoragePanel({
  slot,
  storage,
  inv,
  money,
  sel,
  onSelect,
  onAct,
  onActAll,
  onBack,
  onClose,
}: {
  slot: number;
  storage: Record<ItemType, number>;
  inv: Record<ItemType, number>;
  money: number;
  sel: number;
  onSelect: (i: number) => void;
  onAct: (entry: StorEntry) => void;
  onActAll: (entry: StorEntry) => void;
  onBack: () => void;
  onClose: () => void;
}) {
  const list = storageList(storage, inv);
  const effSel = Math.min(sel, Math.max(0, list.length - 1));
  const entry = list.length ? list[effSel] : null;
  const toSlot = (e: StorEntry, i: number): Slot => ({
    key: `${e.where}:${e.item}`,
    look: baseLook(e.item),
    count: e.where === 'store' ? storage[e.item] : inv[e.item],
    label: `${ITEM_INFO[e.item].name}${e.where === 'store' ? ' in storage' : ''}`,
    ...({ index: i } as object),
  });
  const storeSlots = list.map((e, i) => [e, i] as const).filter(([e]) => e.where === 'store');
  const invSlots = list.map((e, i) => [e, i] as const).filter(([e]) => e.where === 'inv');
  const pick = (key: string) => {
    const i = list.findIndex((e) => `${e.where}:${e.item}` === key);
    if (i >= 0) onSelect(i);
  };
  const selKey = entry ? `${entry.where}:${entry.item}` : null;
  const n = entry ? (entry.where === 'store' ? storage[entry.item] : inv[entry.item]) : 0;
  return (
    <Sheet label={`Storage ${slot + 1}`} onBack={onBack} onClose={onClose} money={money}>
      <Split>
        <div className="ds-storage-cols">
          <div className="ds-sec-label">Storage {slot + 1}</div>
          <SlotGrid slots={storeSlots.map(([e, i]) => toSlot(e, i))} selected={selKey} onSelect={(s) => pick(s.key)} minSlots={10} />
          <div className="ds-sec-label">Your inventory</div>
          <SlotGrid slots={invSlots.map(([e, i]) => toSlot(e, i))} selected={selKey} onSelect={(s) => pick(s.key)} minSlots={10} />
        </div>
        {entry ? (
          <DetailPanel
            look={baseLook(entry.item)}
            title={ITEM_INFO[entry.item].name}
            stats={[
              { icon: <IconBag size={18} />, value: inv[entry.item], label: 'in your inventory' },
              { icon: <IconSprout size={18} />, value: storage[entry.item], label: 'in this storage' },
            ]}
            actions={[
              { label: entry.where === 'inv' ? 'Store one' : 'Take one', key: 'Enter', onClick: () => onAct(entry), variant: 'go' },
              ...(n > 1
                ? [{ label: entry.where === 'inv' ? `Store all (${n})` : `Take all (${n})`, onClick: () => onActAll(entry) }]
                : []),
            ]}
          >
            <p>{ITEM_INFO[entry.item].desc}</p>
          </DetailPanel>
        ) : (
          <DetailPanel empty={<Empty icon={<IconBag size={40} />} title="Nothing to store yet" text="Gather resources and bring them home." />} />
        )}
      </Split>
    </Sheet>
  );
}

// A player-placed decoration/furniture item — real (in `placedItems`) or a
// ghost preview while placement mode is active. Same scale-shrink offset
// every other entity uses, PLUS a rotation-aware shift: the DOM sprite text
// itself stays unrotated (rotating individual glyphs would make them
// unreadable), and is spun purely via a CSS `transform: rotate()` around the
// element's own centre — so the UNrotated layout box has to be pre-shifted
// such that its POST-rotation top-left still lands on (x,y), the same
// top-left every collision/z-order check assumes. This offset is a tile-unit
// approximation of a rotation happening in non-square pixel space (TILE_CH
// chars ≠ TILE_LN lines) — verified against the rendered game, see the
// rotation callout in the placement feature's plan.
// Stands over a thing in the world (its box: the .ia-anchor drawn there), follows the camera, and
// keeps inside the window: under the thing when there is no room above it. /alt: just its content.
const AT_GAP = 14;
const AT_EDGE = 12;
function AtObject({ anchor, children }: { anchor: React.RefObject<HTMLElement>; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let raf = 0;
    const put = () => {
      const el = ref.current;
      const a = anchor.current?.getBoundingClientRect();
      if (el && a) {
        const w = el.offsetWidth, h = el.offsetHeight;
        const fit = (v: number, size: number, room: number) => Math.max(AT_EDGE, Math.min(v, room - size - AT_EDGE));
        const above = a.top - AT_GAP - h, below = a.bottom + AT_GAP;
        const y = above < AT_EDGE && below + h <= window.innerHeight - AT_EDGE ? below : above;
        el.style.transform = `translate(${Math.round(fit(a.left + a.width / 2 - w / 2, w, window.innerWidth))}px, ${Math.round(fit(y, h, window.innerHeight))}px)`;
      }
      raf = requestAnimationFrame(put);
    };
    if (NEW_DESIGN) put();
    return () => cancelAnimationFrame(raf);
  }, [anchor]);
  return NEW_DESIGN ? (
    <div ref={ref} className="at-object-box">
      {children}
    </div>
  ) : (
    <>{children}</>
  );
}

function PlacedItemView({
  x,
  y,
  sprite,
  scale,
  rotation,
  palette,
  colors,
  bg,
  color,
  texture,
  ghost,
  chargeFrac,
  shadow,
  onClick,
  onMouseEnter,
  onMouseLeave,
  iaStyle,
}: {
  iaStyle?: React.CSSProperties; // the interaction outline's filter (App iaFilterUrl)
  x: number;
  y: number;
  sprite: string[];
  scale?: number;
  rotation: 0 | 1 | 2 | 3;
  palette?: Record<string, string>;
  colors?: string[];
  bg?: string[]; // an image-crafted item's cell fills (ShopItem.bg)
  color?: string;
  texture?: TextureModifier;
  ghost?: 'valid' | 'invalid' | 'warn';
  chargeFrac?: number | null;
  shadow?: boolean; // a boat: its soft shadow on the water under the hull
  onClick?: (e: React.MouseEvent) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const k = scale ?? 1;
  const cw = Math.max(...sprite.map((l) => l.length));
  // .ent.placed scales round its centre (its rotation's pivot), so the drawn
  // box's top-left lands on (x, y) when shifted by half the shrink each way
  const offX = ((1 - k) * cw) / 2;
  const offY = ((1 - k) * sprite.length) / 2;
  // The CSS transform rotates the element around ITS OWN centre (which is
  // fixed by its unrotated width/height). At 0°/180° a rectangle maps back
  // onto the SAME bounding box (no shift needed at all — 180° is point
  // symmetry about the centre). Only at 90°/270° does the visible box swap
  // to hT-wide × wT-tall, still centred on that same point, which is what
  // this offset corrects for. Gating by rotation parity (not just reusing
  // the unrotated box unconditionally) is the fix — applying it at 0°/180°
  // too silently mis-shifted every non-square-footprint sprite there.
  const { wT: uwT, hT: uhT } = spriteTiles(sprite, scale, 0); // unrotated tile box
  const odd = rotation % 2 === 1;
  const rotOffX = odd ? ((uhT - uwT) * TILE_CH) / 2 : 0;
  const rotOffY = odd ? ((uwT - uhT) * TILE_LN) / 2 : 0;
  const { wT, hT } = spriteTiles(sprite, scale, rotation); // on-screen (rotated) tile box
  return (
    <>
      {shadow && !ghost && (
        <div
          className="boat-shadow"
          style={{
            left: `${(x - wT * 0.04) * TILE_CH}ch`,
            top: `${(y + hT * 0.72) * TILE_LN}em`,
            width: `${wT * 1.08 * TILE_CH}ch`,
            height: `${Math.max(1.2, hT * 0.4) * TILE_LN}em`,
            zIndex: y + hT - 1,
          }}
        />
      )}
      <ColoredSprite
        className={'ent placed' + (ghost ? ` ghost ${ghost}` : '') + (chargeFrac != null ? ' pushing' : '')}
        style={{
          left: `${x * TILE_CH - offX + rotOffX}ch`,
          top: `${y * TILE_LN - offY + rotOffY}em`,
          zIndex: y + hT,
          ...(k !== 1 ? { scale: `${k}` } : {}),
          ...({ '--place-rot': `${rotation * 90}deg` } as React.CSSProperties),
          ...iaStyle,
        }}
        sprite={sprite}
        colors={ghost ? undefined : colors}
        palette={ghost ? undefined : palette}
        bg={ghost ? undefined : bg}
        color={ghost ? undefined : color}
        // ghost stays a plain valid/invalid tint — a shiny/neon/metallic
        // effect would fight the red/green readability the ghost exists for.
        texture={ghost ? undefined : texture}
        // crafted items read as solid objects, like the buildings and palms
        solidCells={!ghost}
        onClick={onClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      />
      {chargeFrac != null && (
        <div
          className="push-bar"
          style={{ left: `${x * TILE_CH}ch`, top: `${(y + hT) * TILE_LN}em`, width: `${wT * TILE_CH}ch` }}
        >
          <div className="push-bar-fill" style={{ width: `${Math.round(chargeFrac * 100)}%` }} />
        </div>
      )}
    </>
  );
}

// the middle column of the shoe standing on the ground (a sprite's last drawn row)
function shoeCentre(sprite: string[]): number {
  const row = [...sprite].reverse().find((l) => l.trim()) ?? '';
  return (row.length - row.trimStart().length + row.trimEnd().length) / 2;
}

// The big static sprites — house (~3,400 DOM nodes as spans), garden bed
// (~2,500), bridge (~1,200), palms (~160 each) — drawn on one canvas each.
// As spans they were ~8,000 of the world's ~8,300 nodes, and every camera
// move made the browser rebuild its layer list over all of them (measured:
// ~12ms of every frame while moving; ~1.5ms with these four on canvas).
// Same props as ColoredSprite, so the entity map needs no other change;
// anything else (or a sprite without colour data) stays a ColoredSprite.
// 'cat': Mitchy is drawn like the player — solid per-cell backing plus the
// player's outline ring (every other canvas kind has no ring). 'boulder': the
// editor's solid assets (stones, bushes, the glyph ponds) — hundreds of cells
// each, so a canvas too. 'grasshalm': the grass tuft, filled like them (still
// walked through: its collision mask is blank).
const CANVAS_KINDS = new Set(['house', 'bridge', 'palm', 'gardenbed', 'gardenslot', 'cat', 'shop', 'boulder', 'grasshalm', 'fence', 'gate', 'date', 'bench']);
// The sprite at rest, or in the pose of its reaction to the player
// (envReact.ts); with the player wading through it, its lower rows once more
// over the shoes.
function EntSprite({ envId, ...p }: React.ComponentProps<typeof EntSpriteAt> & { envId?: string }) {
  const { pose, front } = useSyncExternalStore(
    useCallback((f: () => void) => onEnvFx(envId, f), [envId]),
    () => envFx(envId),
  );
  if (!pose && front === null) return <EntSpriteAt {...p} />;
  return (
    <>
      <EntSpriteAt {...p} pose={pose} />
      {front !== null && (
        <EntSpriteAt
          {...p}
          pose={pose}
          onClick={undefined}
          onMouseEnter={undefined}
          onMouseLeave={undefined}
          style={{ ...p.style, zIndex: PLAYER_Z_INDEX + 1, pointerEvents: 'none', clipPath: `inset(${(pose ? (pose.py + front * (pose.h - pose.py)) / pose.h : front) * 100}% 0 0 0)` }}
        />
      )}
    </>
  );
}
function EntSpriteAt({
  pose,
  kind,
  asset,
  charW,
  lineH,
  res,
  ...p
}: React.ComponentProps<typeof ColoredSprite> & { kind: string; asset?: string; charW: number; lineH: number; res: number; pose?: Pose | null }) {
  // a sprite with water (a glyph pond): the old pond's animated water, on a canvas
  if (p.sway && p.colors && p.palette) {
    return (
      <WaterSprite
        className={p.className}
        style={p.style}
        sprite={p.sprite}
        colors={p.colors}
        palette={p.palette}
        bg={p.bg}
        water={p.sway}
        bare={p.blend}
        charW={charW}
        lineH={lineH}
        res={res}
        onClick={p.onClick}
        onMouseEnter={p.onMouseEnter}
        onMouseLeave={p.onMouseLeave}
      />
    );
  }
  // the art direction's texture parameters (src/artDirection.ts; /alt keeps the old look)
  const look = NEW_DESIGN ? assetLook(kind, asset) : undefined;
  // editor decor (grass tufts, small props) is drawn on a canvas too, so it
  // follows the same texture parameters; with big overlay glyphs it stays DOM
  // (an empty overlay too: a palm shaken bare must not change renderer, its
  // texture would change with it)
  const canvas = CANVAS_KINDS.has(kind) || (NEW_DESIGN && kind === 'decor' && !p.overlay && !!p.bg);
  if (canvas && p.colors && p.palette && !p.texture) {
    return (
      <SolidSpriteCanvas
        className={p.className}
        style={p.style}
        sprite={p.sprite}
        colors={p.colors}
        bg={p.bg}
        palette={p.palette}
        solid={!!p.solidCells}
        // keys drawn without a backing (a fence's bare grass tips)
        bare={p.blend}
        // furniture: a lighter backing, so its painted colours don't sink into
        // darkness; in the new design the palm (20 %) and the grass tufts (10 %)
        // too, so their new colours carry (UMSETZUNGSPLAN 1d, 1f)
        // Mitchy (kind 'cat') is drawn like the player: the same light backing
        // and no dark glyph ring, so the two read as one rendering system
        shade={kind === 'cat' ? PLAYER_SHADE : kind === 'bench' ? FURNITURE_SHADE : NEW_DESIGN && kind === 'palm' ? 0.2 : NEW_DESIGN && kind === 'grasshalm' ? 0.1 : NEW_DESIGN && (kind === 'house' || kind === 'fence' || kind === 'gate') ? HOUSE_SHADE : undefined}
        outline={null}
        look={look}
        pose={pose}
        // Mitchy's vector details (his glasses); other kinds keep their
        // overlays on the DOM path
        overlay={kind === 'cat' ? p.overlay : undefined}
        charW={charW}
        lineH={lineH}
        res={res}
        onClick={p.onClick}
        onMouseEnter={p.onMouseEnter}
        onMouseLeave={p.onMouseLeave}
      />
    );
  }
  // drawn as text: the pose as rows of its own (the grid grows evenly round
  // the sprite, so its foot stays)
  if (pose?.rects && p.style) {
    const w0 = pose.w0;
    return (
      <pre className={p.className} style={{ ...p.style, width: `${w0}ch`, height: `${p.sprite.length}em` }} onClick={p.onClick} onMouseEnter={p.onMouseEnter} onMouseLeave={p.onMouseLeave}>
        {pose.rects.map((r, i) => {
          const x = r.of % w0, y = Math.floor(r.of / w0), bg = p.bg?.[y]?.[x];
          return <span key={i} style={{ position: 'absolute', left: `${r.x}ch`, top: `${r.y}em`, width: `${r.w}ch`, height: `${r.h}em`, background: p.palette?.[bg && bg !== '.' ? bg : (p.colors?.[y]?.[x] ?? '')] ?? p.color }} />;
        })}
      </pre>
    );
  }
  if (pose && p.style) {
    // fruit goes along with the leaves it hangs on, each as one
    const hang = (o: Overlay) => pose.drop?.[Math.round(p.overlay!.reduce((a, b) => (b.g === o.g && b.s > a.s ? b : a), o).x)] ?? 0;
    return (
      <ColoredSprite
        {...p}
        sprite={poseRows(pose, p.sprite, ' ')!}
        colors={poseRows(pose, p.colors, '.')}
        bg={poseRows(pose, p.bg, '.')}
        overlay={p.overlay?.map((o) => ({ ...o, x: o.x + pose.px, y: o.y + pose.py + hang(o) }))}
        style={{ ...p.style, left: `calc(${p.style.left} - ${pose.px}ch)`, top: `calc(${p.style.top} - ${pose.py}em)` }}
      />
    );
  }
  return <ColoredSprite {...p} />;
}

// Its own component with its own redraw interval, so a continuously-animating
// pond doesn't re-render every other entity on the map.
// Drawn on a canvas: the pond re-colours most of its cells every frame, and
// as one <span> per cell (each with its own opaque background) that forced
// the browser to re-layout and repaint hundreds of elements 9x a second —
// measured as the single biggest frame cost in the game. Same frames, same
// colours as ColoredSprite's solidCells path: each occupied cell gets its
// palette colour on a background darkened by 55%.
function PondLayer({
  ent,
  charW,
  lineH,
  res,
  onClick,
  onMouseEnter,
  onMouseLeave,
  iaStyle,
}: {
  iaStyle?: React.CSSProperties; // the interaction outline's filter (App iaFilterUrl)
  ent: Ent;
  charW: number;
  lineH: number;
  res: number;
  onClick?: () => void; // the quest's "fill your watering tool"
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const t = usePondTick();
  const k = ent.scale ?? 1;
  const cw = Math.max(...ent.sprite.map((l) => l.length));
  const rows = ent.sprite.length;
  // backing store at the resolution the pond is actually shown at
  const r = Math.min(3, Math.max(0.5, Math.ceil(res * k * 4) / 4));
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const { sprite, colors } = pondFrame(S.POND, S.POND_COLORS, S.POND_ANIM, t);
    const w = Math.ceil(cw * charW * r);
    const h = Math.ceil(rows * lineH * r);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    } else ctx.clearRect(0, 0, w, h);
    const palette = ent.palette ?? {};
    const font = getComputedStyle(c).fontFamily || 'monospace';
    ctx.font = `${lineH * r}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let y = 0; y < sprite.length; y++) {
      const line = sprite[y];
      const crow = colors[y] ?? '';
      // whole device pixels, so neighbouring cell backgrounds never leave a hairline gap
      const y0 = Math.floor(y * lineH * r);
      const y1 = Math.floor((y + 1) * lineH * r);
      for (let x = 0; x < line.length; x++) {
        const ch = line[x];
        if (ch === ' ') continue;
        const hex = palette[crow[x]] ?? '#6a7078';
        const x0 = Math.floor(x * charW * r);
        const x1 = Math.floor((x + 1) * charW * r);
        ctx.fillStyle = darken(hex, 0.55);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.fillStyle = hex;
        ctx.fillText(ch, (x0 + x1) / 2, (y0 + y1) / 2);
      }
    }
  }, [t, r, cw, rows, charW, lineH, ent.palette]);
  return (
    <canvas
      ref={ref}
      className={'ent pond' + (onClick ? ' clickable' : '')}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={
        onClick
          ? (ev) => {
              ev.stopPropagation();
              onClick();
            }
          : undefined
      }
      title={onClick ? 'Pond' : undefined}
      style={{
        left: `${ent.x * TILE_CH - ((1 - k) * cw) / 2}ch`,
        top: `${ent.y * TILE_LN - (1 - k) * rows}em`,
        width: `${cw}ch`,
        height: `${rows}em`,
        zIndex: footprint(ent).row,
        ...(k !== 1 ? { scale: `${k}` } : {}),
        ...iaStyle,
      }}
    />
  );
}

// A glyph pond's water, animated like the old pond (pondAnim.ts waterFrame):
// a new frame every POND_FRAME_MS, drawn by the same canvas as every solid
// sprite. Its water tones are its `water` keys, darkest first; its glyphs are

// The ponds' water clock: a frame every POND_FRAME_MS, scaled by the Theme
// tab's pond water speed (0 = still)
function usePondTick(): number {
  useSyncExternalStore(onThemeChange, themeRevision);
  const speed = pondLook().speed ?? 1;
  const [t, setT] = useState(0);
  useEffect(() => {
    if (speed <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const iv = window.setInterval(() => setT((v) => v + 1), POND_FRAME_MS / speed);
    return () => window.clearInterval(iv);
  }, [speed]);
  return t;
}

// the old pond's.
function WaterSprite({
  water,
  sprite,
  colors,
  palette,
  ...p
}: Omit<React.ComponentProps<typeof SolidSpriteCanvas>, 'outline' | 'solid'> & { water: string }) {
  const t = usePondTick();
  // the water keys, darkest first (they map the currents' low to high)
  const tones = useMemo(() => {
    const lum = (k: string) => {
      const h = palette[k] ?? '#000000';
      return 0.299 * parseInt(h.slice(1, 3), 16) + 0.587 * parseInt(h.slice(3, 5), 16) + 0.114 * parseInt(h.slice(5, 7), 16);
    };
    return [...water].sort((a, b) => lum(a) - lum(b)).join('');
  }, [water, palette]);
  const frame = useMemo(() => waterFrame(sprite, colors, tones, S.POND_ANIM.pondG, t), [sprite, colors, tones, t]);
  return <SolidSpriteCanvas {...p} sprite={frame.sprite} colors={frame.colors} palette={palette} outline={null} solid />;
}

function TouchControls({
  onHold,
  onRelease,
  onF,
  onI,
}: {
  onHold: (k: string) => void;
  onRelease: (k: string) => void;
  onF: () => void;
  onI: () => void;
}) {
  const dir = (k: string) => ({
    onPointerDown: () => onHold(k),
    onPointerUp: () => onRelease(k),
    onPointerLeave: () => onRelease(k),
    onPointerCancel: () => onRelease(k),
  });
  return (
    <div className="touch" onContextMenu={(e) => e.preventDefault()}>
      <div className="dpad">
        <button className="tb up" {...dir('w')}>
          &#9650;
        </button>
        <button className="tb left" {...dir('a')}>
          &#9664;
        </button>
        <button className="tb down" {...dir('s')}>
          &#9660;
        </button>
        <button className="tb right" {...dir('d')}>
          &#9654;
        </button>
      </div>
      <div className="abtns">
        <button className="tb big" onPointerDown={onF}>
          F
        </button>
        <button className="tb big" onPointerDown={onI}>
          I
        </button>
      </div>
    </div>
  );
}
