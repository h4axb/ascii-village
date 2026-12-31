// Everything the player can hover/click on funnels through this file: what to
// call it, what question to ask, and what happens on "yes". Replaces the old
// proximity-gated `[F]` model (fTarget/gTarget/cropSlot + PRIO + doF()'s
// switch in App.tsx) — see the session plan for why: hover shows a name from
// anywhere on screen; a click in reach asks a question (its action / Cancel) over the object, from
// farther away it only says to move closer (App.tsx worldClick).
import type { Ent, EntityKind } from './world';
import type { PlantedCrop, Doors, DoorId } from './farm';
import type { SlotEffect } from './farm';

export type InteractRef =
  | { kind: 'entity'; id: string }
  | { kind: 'crop'; slot: number }
  | { kind: 'door'; door: DoorId };

// The one wording: the F prompt says "open shop", the modal a click opens asks "Open shop?"
export const askFor = (action: string) => `${action[0].toUpperCase()}${action.slice(1)}?`;

// A click on something out of reach
export const moveCloser = (name: string) => `Move closer to ${name}.`;

export interface InteractionCopy {
  action: string; // the F prompt, verb first: "open shop" (as the modal's title: askFor)
  yes: string; // the options: what it does, and the way out
  no?: string; // (Cancel)
  name: string; // what it is, for a click from too far away: "the shop" (moveCloser)
}

// What each invisible 'hotspot' entity over the house picture is: the front
// door (house_simplified_regions.json's front_door region) opens the 5-slot
// home storage menu.
export type HotspotInfo = InteractionCopy & { act: 'house' };

export const HOTSPOT_INFO: Record<string, HotspotInfo> = {
  'house-door': {
    action: 'open home storage',
    yes: 'Open',
    name: 'the house',
    act: 'house',
  },
};

const COLLECT_NAME: Partial<Record<EntityKind, string>> = {
  flower: 'flower',
  stone: 'stone',
  date: 'date',
  coconut: 'coconut',
  cactus: 'cactus',
  fern: 'fern',
  iceflower: 'ice flower',
  flowerplus: 'flower',
};

export interface InteractCtx {
  ents: Ent[];
  crops: PlantedCrop[];
  wt: number;
  fxFor: (slot: number) => SlotEffect;
  doors: Doors;
  // the fence gates standing open (by entity id)
  openGates: ReadonlySet<string>;
  // the bench the player is sitting on (by entity id), if any
  sittingOn?: string | null;
}

// Pure — given a ref and read-only world state, what should hover/click show?
// Returns null for anything not actually interactable (hover/click no-ops).
export function describeInteraction(ref: InteractRef, ctx: InteractCtx): InteractionCopy | null {
  if (ref.kind === 'door') {
    // one gate now, so it needs no top/bottom qualifier in its name
    const isOpen = ctx.doors[ref.door];
    return {
      action: isOpen ? 'close the gate' : 'open the gate',
      yes: isOpen ? 'Close' : 'Open',
      name: 'the gate',
    };
  }
  if (ref.kind === 'crop') {
    const c = ctx.crops.find((cr) => cr.slot === ref.slot);
    if (!c) return null;
    const yes = c.stage === 'ready' ? 'Harvest' : c.stage === 'failed' ? 'Remove' : 'Water';
    return { action: `${yes.toLowerCase()} ${c.name.toLowerCase()}`, yes, name: `the ${c.name.toLowerCase()}` };
  }
  // ref.kind === 'entity'
  const e = ctx.ents.find((x) => x.id === ref.id);
  if (!e || !e.interactable) return null;
  // an asset tree with fruit (the coconut palm) is shaken like a palm
  if (e.overlay?.some((o) => o.g !== undefined)) return { action: 'shake palm tree', yes: 'Shake', name: 'the palm tree' };
  switch (e.kind) {
    case 'flower':
    case 'stone':
    case 'date':
    case 'coconut':
    case 'cactus':
    case 'fern':
    case 'iceflower':
    case 'flowerplus': {
      const name = COLLECT_NAME[e.kind] ?? e.kind;
      return { action: `collect ${name}`, yes: 'Collect', name: `the ${name}` };
    }
    case 'palm':
      return { action: 'shake palm tree', yes: 'Shake', name: 'the palm tree' };
    case 'gate': {
      const open = ctx.openGates.has(e.id);
      return { action: open ? 'close the gate' : 'open the gate', yes: open ? 'Close' : 'Open', name: 'the gate' };
    }
    case 'bench':
      return ctx.sittingOn === e.id
        ? { action: 'stand up', yes: 'Stand up', no: 'Stay seated', name: 'the bench' }
        : { action: 'sit on the bench', yes: 'Sit', name: 'the bench' };
    case 'cat':
      return { action: 'talk to Mitchy', yes: 'Talk', name: 'Mitchy' };
    case 'shop':
      return { action: 'open shop', yes: 'Open', name: 'the shop' };
    case 'hotspot': {
      const info = HOTSPOT_INFO[e.id];
      if (!info) return null;
      return info;
    }
    default:
      return null;
  }
}

// The "yes" dispatcher — everything doF()'s switch used to call directly,
// now reachable by ref instead of only through a proximity-computed target.
export interface InteractActions {
  collect: (e: Ent) => void;
  shakeTree: (e: Ent) => void;
  openDialog: () => void;
  openShop: () => void;
  openHouseMenu: () => void;
  openCropPanel: (slot: number) => void;
  toggleDoor: (d: DoorId) => void;
  toggleGate: (id: string) => void; // a fence gate (src/fence.ts)
  sit: (e: Ent) => void; // sit down on a bench, or stand up from it
  say: (text: string) => void;
}

export function runInteraction(ref: InteractRef, ctx: InteractCtx, actions: InteractActions): void {
  if (ref.kind === 'door') {
    actions.toggleDoor(ref.door);
    return;
  }
  if (ref.kind === 'crop') {
    actions.openCropPanel(ref.slot);
    return;
  }
  const e = ctx.ents.find((x) => x.id === ref.id);
  if (!e || !e.interactable) return;
  if (e.overlay?.some((o) => o.g !== undefined)) {
    actions.shakeTree(e);
    return;
  }
  switch (e.kind) {
    case 'flower':
    case 'stone':
    case 'date':
    case 'coconut':
    case 'cactus':
    case 'fern':
    case 'iceflower':
    case 'flowerplus':
      actions.collect(e);
      break;
    case 'palm':
      actions.shakeTree(e);
      break;
    case 'gate':
      actions.toggleGate(e.id);
      break;
    case 'bench':
      actions.sit(e);
      break;
    case 'cat':
      actions.openDialog();
      break;
    case 'shop':
      actions.openShop();
      break;
    case 'hotspot': {
      const info = HOTSPOT_INFO[e.id];
      if (!info) break;
      if (info.act === 'house') actions.openHouseMenu();
      break;
    }
  }
}
