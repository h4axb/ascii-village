// /1b's crafting with a plan (CraftModal `imagePlan`):
//   readPlan   the wish read by the text LLM: object, size, colours, parts,
//              suggestions to add (cheap text call)
//   sketch     the plan drawn locally (procedural parts → game look), free
//   drafts     3 pictures at quality low (one prompt, 3 image calls)
//   finishDraft the chosen draft redrawn at quality medium (the draft as input)
//   revise     a change typed after the craft → a new image prompt and the
//              list of what changes (text call, free for the player)
//   applyEdit  the current picture edited with that prompt (medium)
// Model, size, transparency and the reference picture come from the
// editor's Models tab (src/craftModels.ts).
import { chatJSON, imageWithRef, chatImage, isOpenAIImage, type CallStat } from '../craftlab/api';
import { interpret, type Intent } from '../craftlab/intent';
import { writeImagePrompt } from '../craftlab/promptwriter';
import { fidelity, loadArt, renderPixelArt } from '../craftlab/pixelArt';
import { compose, drawComposition } from '../craftlab/procedural';
import { LADDER, renderS2 } from '../craftlab/s2';
import { KINDS, REF_NOTE, imageSettings, refDataUrl, spriteToItem, type ImageCraft, type ImageKind } from './imageCraft';
import { MODELS } from '../llmClient';
import { recordMeasured } from '../craftModels';
import type { SpriteLook } from '../ui';
import STYLE from './image/style.md?raw';

export interface Plan {
  prompt: string; // what the player typed (plus the details they added)
  intent: Intent;
  removed: string[]; // chips the player took out: part ids, or `colour:<text>`
}
export interface Draft {
  url: string; // the model's picture
  look: SpriteLook; // in the game look
  prompt: string; // the image prompt it was painted from
}

const slotOf = (it: Intent) => LADDER.find((s) => s.name === it.ladder) ?? LADDER[4];
const lookOf = (x: ReturnType<typeof spriteToItem>): SpriteLook => ({ sprite: x.sprite, colors: x.colors, bg: x.bg, palette: x.palette, color: x.color });

export async function readPlan(prompt: string): Promise<Plan> {
  const r = await interpret(MODELS.fast, prompt, false, true);
  return { prompt, intent: r.intent, removed: [] };
}

// the plan without the removed chips
function kept(plan: Plan): Intent {
  const it: Intent = JSON.parse(JSON.stringify(plan.intent));
  const gone = new Set(plan.removed);
  // a removed part takes its children along
  const drop = new Set<string>();
  for (const p of it.parts) if (gone.has(p.id) || (p.parent && drop.has(p.parent))) drop.add(p.id);
  it.parts = it.parts.filter((p, i) => i === 0 || !drop.has(p.id));
  it.colours = it.colours.filter((c) => !gone.has(`colour:${c.text}`));
  return it;
}

// the wish the prompt writer gets: what was typed, and what the player took out
export function planWish(plan: Plan): string {
  const it = plan.intent;
  const parts = it.parts.filter((p) => plan.removed.includes(p.id)).map((p) => p.name);
  const colours = it.colours.filter((c) => plan.removed.includes(`colour:${c.text}`)).map((c) => c.text);
  return [plan.prompt, parts.length ? `without ${parts.join(', ')}` : '', colours.length ? `not ${colours.join(', ')}` : ''].filter(Boolean).join('; ');
}

// the plan drawn locally from its parts, in the game look (free, instant)
export function sketch(plan: Plan): SpriteLook | null {
  try {
    const it = kept(plan);
    const slot = slotOf(it);
    const a = drawComposition(it, compose(it), 180, 180 / slot.h);
    return lookOf(spriteToItem(renderS2(a.img, { slot, materialAt: a.materialAt })));
  } catch (err) {
    console.warn('[craft] sketch failed:', err);
    return null;
  }
}

// the picture in the game look, faithfully (craftlab/pixelArt.ts)
async function toLook(url: string, it: Intent) {
  const art = await loadArt(url);
  const sp = renderPixelArt(art.grid, slotOf(it));
  if (sp.cells < 4) throw new Error('the picture had no object');
  const f = fidelity(art.grid, sp);
  console.info(`[craft] fidelity aspect ${f.aspectArt.toFixed(2)}→${f.aspectSprite.toFixed(2)} · shape ${f.shape.toFixed(2)} · details ${sp.details.kept}/${sp.details.found} · ${sp.lines.length}x${sp.lines[0]?.length ?? 0} cells · art pixel ${art.pixelSize || 'none'} (${art.grid.w}x${art.grid.h})`);
  return { sp, item: spriteToItem(sp) };
}

// 3 drafts at quality low (one image prompt, 3 pictures side by side)
export async function drafts(plan: Plan, n = 3): Promise<Draft[]> {
  const im = imageSettings();
  const transparent = im.transparent && isOpenAIImage(im.model);
  const w = await writeImagePrompt(MODELS.fast, im.model, planWish(plan), STYLE, transparent, true);
  const ref = im.reference ? await refDataUrl() : null;
  const opts = { transparent, quality: 'low' as const, size: im.size };
  const one = async (): Promise<Draft> => {
    const r = ref ? await imageWithRef('draft', im.model, w.prompt + REF_NOTE, ref, opts) : await chatImage('draft', im.model, w.prompt, opts);
    const { item } = await toLook(r.url, plan.intent);
    return { url: r.url, look: lookOf(item), prompt: w.prompt };
  };
  const got = await Promise.allSettled(Array.from({ length: n }, one));
  const ok = got.flatMap((g) => (g.status === 'fulfilled' ? [g.value] : []));
  got.forEach((g) => g.status === 'rejected' && console.warn('[craft] a draft failed:', g.reason));
  if (!ok.length) throw new Error('no draft could be painted');
  console.info(`[craft] ${ok.length} drafts · ${im.model} · low`);
  return ok;
}

const FINISH_NOTE =
  ' The attached image is the chosen draft: redraw exactly this object (same design, shape, colours and parts) cleanly and with care, in the same style. Keep it alone, centred, with no outline and no shadow.';
const EDIT_NOTE =
  ' The attached image is the current object: change only what this prompt asks for and keep everything else (design, shape, colours, parts, style) the same. No outline, no shadow, alone, centred.';

async function paintFrom(label: string, prompt: string, from: string, it: Intent, stats: CallStat[] = []): Promise<ImageCraft> {
  const im = imageSettings();
  const transparent = im.transparent && isOpenAIImage(im.model);
  const r = await imageWithRef(label, im.model, prompt, from, { transparent, quality: 'medium', size: im.size });
  stats.push(r.stat);
  console.info(`[craft] ${label} via`, r.stat.label.replace(new RegExp(`^${label} `), ''), `· ${im.model} · medium`);
  recordMeasured({ at: Date.now(), model: im.model, quality: 'medium', calls: stats.map((s) => ({ label: s.label, model: s.model, in: s.promptTokens, out: s.completionTokens, cost: s.cost })) });
  const { sp, item } = await toLook(r.url, it);
  const kind = (KINDS as string[]).includes(it.kind) ? (it.kind as ImageKind) : 'utensils';
  return { name: it.name, kind, ...item, scale: sp.scale, refImage: r.url, reference: it.reference, stats };
}

// the chosen draft, finished at quality medium
export function finishDraft(plan: Plan, d: Draft): Promise<ImageCraft> {
  return paintFrom('finish', d.prompt + FINISH_NOTE, d.url, plan.intent);
}

// a change typed after the craft: the new image prompt and what changes
export async function revise(prompt: string, change: string): Promise<{ prompt: string; changes: string[]; keeps: string }> {
  const { data } = await chatJSON<{ prompt?: string; changes?: unknown; keeps?: string }>(
    'revise',
    MODELS.fast,
    [
      {
        role: 'system',
        content:
          'You revise an image prompt for a game object. Apply the player\'s change and nothing else. Keep every hard rule of the prompt (no outline, no shadow, background, one object). Never name an existing franchise, brand or artist. Reply with JSON only: {"prompt": the full revised prompt, "changes": 1-4 short lines of what changes, each starting with what is new (e.g. "red sails instead of white"), "keeps": one short line of what stays (e.g. "shape, size and everything else")}.',
      },
      { role: 'user', content: `Current prompt: ${prompt}\n\nThe player's change: ${change}` },
    ],
    { temperature: 0.3, maxTokens: 700 },
  );
  const p = typeof data.prompt === 'string' && data.prompt.trim().length > 20 ? data.prompt.trim() : `${prompt} Change: ${change}.`;
  const changes = (Array.isArray(data.changes) ? data.changes : []).map(String).filter(Boolean).slice(0, 4);
  return { prompt: p, changes: changes.length ? changes : [change], keeps: data.keeps?.trim() || 'everything else' };
}

// the current picture edited with the revised prompt (medium)
export function applyEdit(plan: Plan, currentUrl: string, prompt: string): Promise<ImageCraft> {
  return paintFrom('edit', prompt + EDIT_NOTE, currentUrl, plan.intent);
}

// a draft as it is (no call): the fallback when finishing it fails
export async function fromDraft(plan: Plan, d: Draft): Promise<ImageCraft> {
  const it = plan.intent;
  const { sp, item } = await toLook(d.url, it);
  const kind = (KINDS as string[]).includes(it.kind) ? (it.kind as ImageKind) : 'utensils';
  return { name: it.name, kind, ...item, scale: sp.scale, refImage: d.url, reference: it.reference, stats: [] };
}

// the plan's size on the ladder in words
export const SIZE_WORDS: Record<string, string> = {
  Blume: 'flower-sized',
  'Blume–Zaun': 'small',
  Zaun: 'fence-high',
  'Zaun–Spieler': 'knee-high',
  Spieler: 'as tall as you',
  'Spieler–Palme': 'taller than you',
  Palme: 'palm-sized',
  'Palme–Haus': 'big',
  Haus: 'house-sized',
};
// ideas on an empty prompt field
export const STARTER_TAGS = ['a cozy lantern', 'a little sailboat', 'a flower hat', 'a teapot', 'a sleepy cat', 'red', 'tiny', 'glowing', 'wooden'];

// ---- the chat plan and the direct craft (/1b) ----------------------------------------
// Mitchy's casual summary and the plan's details as chat lines
export function planLines(plan: Plan): { summary: string; details: string[] } {
  const it = plan.intent;
  const size = SIZE_WORDS[it.ladder] ?? it.ladder;
  const colours = it.colours.map((c) => c.text);
  const parts = it.parts.slice(1).map((p) => (p.count > 1 ? `${p.count} ${p.name}` : p.name));
  const details = [
    `Size: ${size}`,
    ...(colours.length ? [`Colours: ${colours.join(', ')}`] : []),
    ...(parts.length ? [`Parts: ${parts.join(', ')}`] : []),
    ...(it.description ? [`Feel: ${it.description}`] : []),
  ];
  return { summary: `So you'd like ${/^(a|an|the|some)\b/i.test(it.subject) ? '' : /^[aeiou]/i.test(it.subject) ? 'an ' : 'a '}${it.subject}, right? Here's what I'm picturing:`, details };
}

// one finished picture right away (quality from the editor's setting, medium by default)
export async function craftNow(plan: Plan): Promise<{ craft: ImageCraft; prompt: string }> {
  const im = imageSettings();
  const transparent = im.transparent && isOpenAIImage(im.model);
  const stats: CallStat[] = [];
  const w = await writeImagePrompt(MODELS.fast, im.model, planWish(plan), STYLE, transparent, true);
  stats.push(w.stat);
  const opts = { transparent, quality: im.quality, size: im.size };
  const r = im.reference
    ? await imageWithRef('craft', im.model, w.prompt + REF_NOTE, await refDataUrl(), opts)
    : await chatImage('craft', im.model, w.prompt, opts);
  stats.push(r.stat);
  console.info('[craft] craft via', r.stat.label.replace(/^craft /, ''), `· ${im.model} · ${im.quality}`);
  recordMeasured({ at: Date.now(), model: im.model, quality: im.quality, calls: stats.map((s) => ({ label: s.label, model: s.model, in: s.promptTokens, out: s.completionTokens, cost: s.cost })) });
  const it = plan.intent;
  const { sp, item } = await toLook(r.url, it);
  const kind = (KINDS as string[]).includes(it.kind) ? (it.kind as ImageKind) : 'utensils';
  return { craft: { name: it.name, kind, ...item, scale: sp.scale, refImage: r.url, reference: it.reference, stats }, prompt: w.prompt };
}
