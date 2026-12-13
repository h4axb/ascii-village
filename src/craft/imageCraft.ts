// The image crafting of /1b (link.ts IMAGE_CRAFT): version 3 of the Craft
// Lab's style test, in the game.
//   1. the wish read by the cheap text LLM (size on the ladder, kind, name;
//      franchise names are always made generic: craftlab/intent.ts)
//   2. an LLM writes the image prompt from the wish and the style guide
//      (craft/image/style.md, never shown to players)
//   3. the image model (default azure/openai/gpt-image-1.5, Requesty's id) paints it, with the
//      reference picture (craft/image/ref.webp) as the style to follow and a
//      transparent background
//   4. the background is cut and the picture rendered in the game's glyph
//      look (craftlab/s2.ts), sized by the ladder
// Any failure returns null: craftItem (llm.ts) then crafts the normal way.
import { chatImage, imageWithRef, isOpenAIImage, type CallStat } from '../craftlab/api';
import { interpret } from '../craftlab/intent';
import { writeImagePrompt } from '../craftlab/promptwriter';
import { loadArt, renderPixelArt } from '../craftlab/pixelArt';
import { LADDER, type S2Sprite } from '../craftlab/s2';
import STYLE from './image/style.md?raw';
import REF from './image/ref.webp';
import { MODELS } from '../llmClient';
import { craftModels, recordMeasured, type ImageQuality } from '../craftModels';

// the image model and its settings: the editor's Models tab (src/data/craftModels.json);
// VITE_LLM_IMAGE_MODEL / VITE_LLM_IMAGE_QUALITY override them (tests)
export const imageSettings = () => {
  const s = craftModels().image;
  return {
    ...s,
    model: import.meta.env.VITE_LLM_IMAGE_MODEL?.trim() || s.model || 'azure/openai/gpt-image-1.5',
    quality: ((import.meta.env.VITE_LLM_IMAGE_QUALITY?.trim() as ImageQuality | undefined) || s.quality || 'medium') as ImageQuality,
  };
};
export const REF_NOTE =
  ' The attached image is a STYLE REFERENCE ONLY: match its pixel-art look, proportions, colours and level of detail. Do not copy its objects; paint only the object described, alone.';

export type ImageKind = 'plant' | 'pets' | 'clothing' | 'vehicle' | 'food' | 'utensils';
export interface ImageCraft {
  name: string;
  kind: ImageKind;
  sprite: string[];
  colors: string[];
  bg: string[];
  palette: Record<string, string>;
  color: string; // the commonest cell colour (the item's base colour)
  scale: number;
  refImage: string; // the model's picture (data URL)
  reference: string | null; // a franchise name the wish used (made generic)
  stats: CallStat[];
}

// the reference picture as a JPEG data URL of at most 768 px (sent as a file)
let refUrl: Promise<string> | null = null;
export function refDataUrl(): Promise<string> {
  refUrl ??= (async () => {
    const im = new Image();
    im.src = REF;
    await im.decode();
    const k = Math.min(1, 768 / Math.max(im.width, im.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(im.width * k);
    cv.height = Math.round(im.height * k);
    const g = cv.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(im, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.9);
  })();
  return refUrl;
}

// palette keys: one character each, never ' ' or '.' (ColoredSprite's "empty" / "base colour")
const KEYS = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].concat(Array.from({ length: 400 }, (_, i) => String.fromCharCode(0x100 + i)));

// an S2 sprite as the game's item grids: glyphs, glyph colours, cell fills
export function spriteToItem(sp: S2Sprite): Pick<ImageCraft, 'sprite' | 'colors' | 'bg' | 'palette' | 'color'> {
  const keyOf = new Map<string, string>();
  const palette: Record<string, string> = {};
  const count = new Map<string, number>();
  const k = (hex: string) => {
    let c = keyOf.get(hex);
    if (!c) {
      c = KEYS[keyOf.size] ?? KEYS[KEYS.length - 1];
      keyOf.set(hex, c);
      palette[c] = hex;
    }
    return c;
  };
  const colors: string[] = [], bg: string[] = [];
  sp.lines.forEach((line, r) => {
    let cr = '', br = '';
    for (let c = 0; c < line.length; c++) {
      const f = sp.fg[r]?.[c], b = sp.bg[r]?.[c];
      cr += f ? k(f) : '.';
      br += b ? k(b) : '.';
      if (b) count.set(b, (count.get(b) ?? 0) + 1);
    }
    colors.push(cr);
    bg.push(br);
  });
  const color = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '#c67b53';
  return { sprite: sp.lines, colors, bg, palette, color };
}

export const KINDS: ImageKind[] = ['plant', 'pets', 'clothing', 'vehicle', 'food', 'utensils'];

export async function craftImage(wish: string, onStage?: (s: 'drawing') => void): Promise<ImageCraft> {
  onStage?.('drawing');
  const stats: CallStat[] = [];
  const text = MODELS.fast;
  // the reading and the prompt writing run side by side (both only need the wish)
  const im = imageSettings();
  const transparent = im.transparent && isOpenAIImage(im.model);
  const [it, w] = await Promise.all([interpret(text, wish, false, true), writeImagePrompt(text, im.model, wish, STYLE, transparent, true)]);
  stats.push(it.stat, w.stat);
  const opts = { transparent, quality: im.quality, size: im.size };
  const r = im.reference
    ? await imageWithRef('craft image', im.model, w.prompt + REF_NOTE, await refDataUrl(), opts)
    : await chatImage('craft image', im.model, w.prompt, opts);
  stats.push(r.stat);
  console.info('[craft] image via', r.stat.label.replace(/^craft image /, ''), `· ${im.model} · ${im.quality} · ${im.size}`);
  recordMeasured({ at: Date.now(), model: im.model, quality: im.quality, calls: stats.map((s) => ({ label: s.label, model: s.model, in: s.promptTokens, out: s.completionTokens, cost: s.cost })) });
  // the picture in the game look, faithfully (craftlab/pixelArt.ts)
  const art = await loadArt(r.url);
  const slot = LADDER.find((s) => s.name === it.intent.ladder) ?? LADDER[4];
  const sp = renderPixelArt(art.grid, slot);
  if (sp.cells < 4) throw new Error('the picture had no object');
  const kind = (KINDS as string[]).includes(it.intent.kind) ? (it.intent.kind as ImageKind) : 'utensils';
  return { name: it.intent.name, kind, ...spriteToItem(sp), scale: sp.scale, refImage: r.url, reference: w.reference ?? it.intent.reference, stats };
}
