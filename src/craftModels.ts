// The crafting's models, one setting for every link (src/data/craftModels.json):
//   text   the one text model of all crafting calls (llmClient.ts MODELS)
//   image  the image model of /1b's image crafting (craft/imageCraft.ts) and
//          how it is asked (quality, size, transparency, reference picture)
//   prices $ per million tokens per model, for the cost estimate
// Edited in the world editor's Models tab (editor/ModelsTab.tsx): changes
// apply at once in that dev session; "save" writes the file, which reaches
// the live game with the next deploy. The server's proxies also allow the
// models named here (functions/api/*).
import data from './data/craftModels.json';

export type ImageQuality = 'low' | 'medium' | 'high';
export interface Price {
  in?: number; // text input
  out?: number; // text output
  imageIn?: number; // picture input (the reference picture)
  imageOut?: number; // picture output
  check?: boolean; // not verified yet (shown as "bitte prüfen")
}
export interface CraftModels {
  text: { model: string };
  image: { model: string; quality: ImageQuality; size: string; transparent: boolean; reference: boolean };
  prices: Record<string, Price>;
}

const clone = (v: CraftModels): CraftModels => JSON.parse(JSON.stringify(v));
export const SAVED_CRAFT_MODELS = data as CraftModels;
let current: CraftModels = clone(SAVED_CRAFT_MODELS);
const listeners = new Set<() => void>();

export const craftModels = (): CraftModels => current;
export function setCraftModels(next: CraftModels) {
  current = next;
  listeners.forEach((f) => f());
}
export function onCraftModels(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

// ---- the cost estimate ----------------------------------------------------------
// GPT-Image output tokens for a square 1024 picture by quality (OpenAI's
// published counts for gpt-image-1; other sizes scale by area). Estimates.
const IMAGE_OUT_TOKENS: Record<ImageQuality, number> = { low: 272, medium: 1056, high: 4160 };
const GEMINI_IMAGE_TOKENS = 1290; // a Gemini picture, about (no quality setting)
const REF_IN_TOKENS = 800; // the reference picture as input, about
// typical tokens of the text calls of one /1b craft (read the prompt, read the
// wish, write the image prompt), from the prompts' sizes
export const TEXT_CALLS_1B = [
  { name: 'read the prompt (readPrompt)', in: 400, out: 80 },
  { name: 'read the wish (interpret)', in: 1300, out: 500 },
  { name: 'write the image prompt (promptwriter)', in: 1100, out: 220 },
];
const isGpt = (m: string) => /gpt-image|dall-e/i.test(m);
const area = (size: string) => {
  const [w, h] = size.split('x').map(Number);
  return w && h ? (w * h) / (1024 * 1024) : 1;
};

export interface CostLine { name: string; usd: number | null; note: string }
export function estimate1b(c: CraftModels = current): { lines: CostLine[]; total: number | null } {
  const lines: CostLine[] = [];
  const tp = c.prices[c.text.model];
  for (const t of TEXT_CALLS_1B) {
    const usd = tp?.in !== undefined && tp?.out !== undefined ? (t.in * tp.in + t.out * tp.out) / 1e6 : null;
    lines.push({ name: t.name, usd, note: `${c.text.model}: ~${t.in} in / ~${t.out} out tokens` });
  }
  const ip = c.prices[c.image.model];
  const outTok = isGpt(c.image.model) ? Math.round(IMAGE_OUT_TOKENS[c.image.quality] * area(c.image.size)) : GEMINI_IMAGE_TOKENS;
  const outUsd = ip?.imageOut !== undefined ? (outTok * ip.imageOut) / 1e6 : null;
  lines.push({ name: 'paint the picture', usd: outUsd, note: `${c.image.model}: ~${outTok} image tokens${isGpt(c.image.model) ? ` (${c.image.quality}, ${c.image.size})` : ' (Gemini: no quality setting)'}` });
  const promptUsd = ip?.in !== undefined ? (250 * ip.in) / 1e6 : 0;
  const refUsd = c.image.reference ? (ip?.imageIn !== undefined ? (REF_IN_TOKENS * ip.imageIn) / 1e6 : null) : 0;
  lines.push({ name: 'image prompt + reference picture (input)', usd: refUsd === null ? null : promptUsd + refUsd, note: c.image.reference ? `~250 text + ~${REF_IN_TOKENS} image tokens` : '~250 text tokens, no reference picture' });
  const total = lines.some((l) => l.usd === null) ? null : lines.reduce((a, l) => a + (l.usd ?? 0), 0);
  return { lines, total };
}
// one text call of the other links' crafting, and a craft's typical number of them
export function estimateTextCall(c: CraftModels = current, tin = 1500, tout = 400): number | null {
  const p = c.prices[c.text.model];
  return p?.in !== undefined && p?.out !== undefined ? (tin * p.in + tout * p.out) / 1e6 : null;
}

// ---- measured: the last /1b crafts in this browser ------------------------------
export interface Measured { at: number; model: string; quality: string; calls: { label: string; model: string; in?: number; out?: number; cost?: number }[] }
const MKEY = 'asciia-craft-measured';
export function recordMeasured(m: Measured) {
  try {
    const list = JSON.parse(sessionStorage.getItem(MKEY) ?? '[]') as Measured[];
    sessionStorage.setItem(MKEY, JSON.stringify([m, ...list].slice(0, 8)));
  } catch {
    /* fine */
  }
}
export function measured(): Measured[] {
  try {
    return JSON.parse(sessionStorage.getItem(MKEY) ?? '[]') as Measured[];
  } catch {
    return [];
  }
}
