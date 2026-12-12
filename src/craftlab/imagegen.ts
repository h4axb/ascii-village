// Craft Lab, logic C: an image model paints the object as pixel art, code turns
// it into the game's look (proposals §3 C). The interpreter's parts, colour
// scopes and surprise extras go into a fixed prompt template; the picture is
// cut from its background and handed to the shared S2 renderer.
import { chatImage, isOpenAIImage, type CallStat } from './api';
import type { Intent } from './intent';
import { currentStyle, writeImagePrompt } from './promptwriter';
import { imgFromUrl, removeBackground } from './s2';
import type { Img } from '../glyph/bake';

export function imagePrompt(it: Intent, prompt: string): string {
  const colours = it.colours.map((c) => `${c.text} (${c.scope === 'part' ? 'only those parts' : c.scope === 'whole' ? 'the whole object' : 'as the main colour'})`).join(', ');
  const extras = it.extras.map((e) => e.name).join(' and ');
  return [
    `Pixel art game sprite of ${it.subject}: "${prompt}".`,
    `Visible parts: ${it.parts.map((p) => (p.count > 1 ? `${p.count} ${p.name}` : p.name)).join(', ')}.`,
    colours ? `Colours: ${colours}.` : '',
    extras ? `Add a small fitting extra: ${extras}.` : '',
    'One single object, side view, centred, filling most of the image, on a solid flat magenta (#FF00FF) background filling the whole image; no transparency, no checkerboard, no gradient; never use magenta in the object.',
    'No shadow, no ground, no text, no frame, no black outline.',
    'Cute chibi proportions, soft warm muted colours, light from the top left, clean readable silhouette, about 64 x 64 pixels.',
  ]
    .filter(Boolean)
    .join(' ');
}

// the magenta background rule of the prompts; with a model that can return real
// transparency it is swapped for a transparent background
export const MAGENTA_RULE = 'a solid flat magenta (#FF00FF) background filling the whole image; no transparency, no checkerboard, no gradient; never use magenta in the object';
export const TRANSPARENT_RULE = 'a fully transparent background (alpha 0), nothing drawn behind or around the object';
export const forModel = (model: string, prompt: string, transparent = true) =>
  transparent && isOpenAIImage(model) ? prompt.split(MAGENTA_RULE).join(TRANSPARENT_RULE) : prompt;

// share of the picture that is really transparent (alpha channel)
export function alphaShare(img: Img): number {
  let n = 0;
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] < 128) n++;
  return n / (img.w * img.h);
}

// cut the background: a picture with real transparency is kept as it is (the
// colour keying would only risk eating object pixels); otherwise magenta /
// border colours are removed
export function cutBackground(raw: Img, tolerance = 48): { img: Img; alpha: boolean } {
  const alpha = alphaShare(raw) > 0.05;
  return { img: alpha ? raw : removeBackground(raw, tolerance), alpha };
}

export interface CResult {
  img: Img;
  url: string;
  prompt: string;
  stats: CallStat[];
  alpha: boolean;
  reference: string | null; // what the prompt writer removed (a franchise name)
}

// textModel set: an LLM writes the image prompt from the wish and the game's
// aesthetic (image-style.md); otherwise the fixed template above
export async function paint(model: string, it: Intent, prompt: string, textModel?: string): Promise<CResult> {
  const stats: CallStat[] = [];
  let p: string, reference: string | null = null;
  if (textModel) {
    const w = await writeImagePrompt(textModel, model, prompt, currentStyle());
    stats.push(w.stat);
    p = w.prompt;
    reference = w.reference;
  } else p = forModel(model, imagePrompt(it, prompt));
  const r = await chatImage('C paint', model, p, { transparent: true });
  stats.push(r.stat);
  const { img, alpha } = cutBackground(await imgFromUrl(r.url, 256));
  return { img, alpha, reference, url: r.url, prompt: p, stats };
}
