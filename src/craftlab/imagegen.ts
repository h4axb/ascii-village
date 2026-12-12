// Craft Lab, logic C: an image model paints the object as pixel art, code turns
// it into the game's look (proposals §3 C). The interpreter's parts, colour
// scopes and surprise extras go into a fixed prompt template; the picture is
// cut from its background and handed to the shared S2 renderer.
import { chatImage, type CallStat } from './api';
import type { Intent } from './intent';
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

export interface CResult {
  img: Img;
  url: string;
  prompt: string;
  stats: CallStat[];
}

export async function paint(model: string, it: Intent, prompt: string): Promise<CResult> {
  const p = imagePrompt(it, prompt);
  const r = await chatImage('C paint', model, p);
  const raw = await imgFromUrl(r.url, 256);
  return { img: removeBackground(raw, 48), url: r.url, prompt: p, stats: [r.stat] };
}
