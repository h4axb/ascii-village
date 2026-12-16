// The interaction outline and F badge (App.tsx iaOutlineDefs / iaBadge), its look: global values and
// per-asset overrides, edited live in the world editor's Interact tab and saved to
// src/data/interactLook.json (dev server, /__dev/save-interact), which the game reads at build time.
// Lengths are world px (a flower cell is about 16.7).
import data from './data/interactLook.json';

export type IaGlobal = {
  fSize: number; // the F ring's diameter (the yellow key is 0.76 of it)
  fFont: number; // the letter
  color: string; // the outline and the ring
  outline: number; // how far the outline grows round the shape
  objShadow: number; // the object's hard shadow on the outline, down (right: 0.6 of it)
  outlineShadow: number; // the outline's own edge, down (0: flat)
  fShadow: number; // the yellow key's hard edge, down
  fShadowOn: boolean;
  fPos: [number, number]; // the badge's centre, as a fraction of the object's drawn box
};
export type IaItem = {
  fPos?: [number, number];
  outline?: number;
  objShadow?: number;
  region?: [number, number, number, number]; // a door's box in its building's sprite cells (x, y, w, h)
};
export type IaLook = { global: IaGlobal; items: Record<string, IaItem> };

const clone = (v: IaLook): IaLook => JSON.parse(JSON.stringify(v));
let look: IaLook = clone(data as unknown as IaLook);
let saved = JSON.stringify(look);
let rev = 0;
const subs = new Set<() => void>();
const emit = () => {
  rev++;
  subs.forEach((f) => f());
};

export const iaLook = () => look;
export const iaRevision = () => rev;
export const onIaLook = (f: () => void) => (subs.add(f), () => void subs.delete(f));
export const iaDirty = () => JSON.stringify(look) !== saved;
export const iaForSave = () => JSON.stringify(look, null, 2) + '\n';
export function iaMarkSaved() {
  saved = JSON.stringify(look);
  emit();
}
export function iaRevert() {
  look = JSON.parse(saved);
  emit();
}
export function setIaGlobal(p: Partial<IaGlobal>) {
  look = { ...look, global: { ...look.global, ...p } };
  emit();
}
export function setIaItem(id: string, p: Partial<IaItem>) {
  look = { ...look, items: { ...look.items, [id]: { ...look.items[id], ...p } } };
  emit();
}
export function resetIaItem(id: string) {
  const items = { ...look.items };
  delete items[id];
  look = { ...look, items };
  emit();
}
// one asset's values: its overrides over the global ones
export function iaItem(id: string) {
  const g = look.global;
  const it = look.items[id] ?? {};
  return { fPos: it.fPos ?? g.fPos, outline: it.outline ?? g.outline, objShadow: it.objShadow ?? g.objShadow, region: it.region };
}
