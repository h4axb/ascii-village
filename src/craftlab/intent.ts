// Craft Lab: the shared semantic interpreter "LLM-I" (proposals §3).
// The cheap LLM does language only: what the object is, its parts (named from a
// generic part vocabulary), its natural size on the ladder, which colour words
// belong to which part (scope: part / scheme / whole), and — only when the
// player asked for a surprise — one or two fitting extras. Never geometry.
import { chatJSON, type CallStat } from './api';
import { LADDER, shift } from './s2';
import { fitToGame } from '../craft/colours';
import { rgbOf, hexOf } from './s2';

// generic part archetypes the procedural generator (A) can draw; kept generic
// on purpose (a hull is a hull for any boat), never one per object
export const ARCHETYPES: Record<string, string> = {
  'body-round': 'a round or oval main body (an animal body, a pot, a fruit)',
  'body-box': 'a boxy main body with soft corners (a chest, a cart, a house)',
  'body-tall': 'a tall upright body (a bottle, a tower, a lamp post)',
  hull: 'a boat hull: wide on top, curved narrower bottom',
  cylinder: 'an upright can or cup shape',
  dome: 'a half circle cap (a roof, a hat crown, a mushroom cap)',
  cone: 'a pointed triangle shape (a roof, a hat, a tree top)',
  'head-round': 'a round head (creatures)',
  'ear-pointed': 'a pointed ear (cat, fox, dog)',
  'ear-floppy': 'a hanging floppy ear',
  eye: 'a small eye dot (always a pair on a head)',
  nose: 'a small nose or beak dot',
  leg: 'a short leg or table leg',
  arm: 'an arm or branch',
  tail: 'a curved tail',
  wing: 'a wing',
  wheel: 'a round wheel',
  pole: 'a thin upright pole, mast, stem or handle stick',
  sail: 'a ship sail (a slightly curved rectangle)',
  flag: 'a small flag or pennant',
  'handle-loop': 'a loop handle on the side or top (a can, a basket, a cup)',
  spout: 'a long tapered spout or nozzle sticking out',
  leaf: 'a single leaf',
  petals: 'a flower head of petals',
  flame: 'a flame or drop shape',
  star: 'a five-point star',
  heart: 'a heart',
  window: 'a small window or porthole',
  band: 'a thin stripe or band across the parent (a rim, a belt, a stripe)',
  blob: 'any other soft organic lump',
};
export const ATTACH = ['center', 'top', 'bottom', 'left', 'right', 'sides', 'top-left', 'top-right', 'face', 'front', 'behind'] as const;
export type Attach = (typeof ATTACH)[number];
export const SIZES = ['tiny', 'small', 'medium', 'large', 'huge'] as const;
export const MATERIALS = ['wood', 'stone', 'metal', 'leaf', 'water', 'cloth', 'fur', 'painted', 'glass', 'skin', 'dark'] as const;

export interface IntentPart {
  id: string;
  name: string;
  archetype: string;
  parent: string | null;
  attach: Attach;
  size: (typeof SIZES)[number];
  count: number;
  material: string;
  colour?: string; // resolved hex (code), from the colour scope
}
export interface ColourPhrase { text: string; scope: 'part' | 'scheme' | 'whole'; parts: string[]; colour: string; hex?: string }
export interface Intent {
  subject: string;
  name: string;
  kind: string;
  ladder: string;
  aspect: number; // width / height of the whole object
  parts: IntentPart[];
  colours: ColourPhrase[];
  extras: IntentPart[]; // the surprise (only when asked)
  description: string;
  reference: string | null; // a named franchise / brand the wish referred to (removed: the object is generic)
  suggestions: string[]; // 6-8 short ideas the player could add (colours, details, size, mood)
}

// a wish that names an existing work ("one piece ship") becomes a generic object of that type
export const FRANCHISE_RULE =
  'If the wish refers to a named franchise, character, brand or a specific existing design (anime, film, game, toy, logo), treat it as a generic object of the same type: keep the object type and the player\'s plain wishes (colours, size, simple added parts), leave out that design\'s signature features (named figureheads, emblems, logos, jolly rogers, characteristic shapes) and never name it.';

const SYSTEM = `You read a player's crafting wish for a cozy pixel-art island game and turn it into structured data. You do NOT draw and you give NO coordinates.
Reply with JSON only:
{"subject": the main object in 1-3 words,
 "name": a short charming item name,
 "kind": "plant" | "pets" | "clothing" | "vehicle" | "food" | "utensils",
 "ladder": its natural size in the game, one of ${LADDER.map((s) => `"${s.name}"`).join(', ')} (Blume = a flower, Zaun = a fence, Spieler = the player, a person; Palme = a palm tree; Haus = a house; "A–B" = in between). The game's sizes: things you ride or sail (a ship, a boat, a cart, a hot-air balloon) are as big as a palm: "Palme"; a bike or a scooter "Spieler"; pets and animals "Spieler" (small ones "Zaun–Spieler"); things you hold (a can, a tool, food, a hat) "Zaun–Spieler" or "Zaun"; furniture "Zaun" to "Spieler"; trees "Palme"; buildings "Haus",
 "aspect": width divided by height of the whole object seen from the side (e.g. 2.2 for a ship, 0.6 for a bottle),
 "parts": 3-9 parts, the main body first, each {"id": short id, "name": what it is, "archetype": one of the list below, "parent": the id it is attached to (null for the main body), "attach": one of ${ATTACH.map((a) => `"${a}"`).join(', ')}, "size": one of ${SIZES.map((s) => `"${s}"`).join(', ')} relative to its parent, "count": how many (1-4), "material": one of ${MATERIALS.map((m) => `"${m}"`).join(', ')}},
 "colours": the colour words of the wish, each {"text": the words, "scope": "part" if it names a part ("red sails"), "whole" if it says the whole thing is that colour ("all red", "completely red"), "scheme" if it colours the object in general ("a red ship"), "parts": the part ids it applies to (for part scope), "colour": the colour as a plain word, "hex": a soft, not neon "#rrggbb" for it},
 "extras": [],
 "description": one cozy sentence under 20 words,
 "reference": the named franchise, character, brand or existing design the wish refers to, in a few words (e.g. "One Piece"), or null,
 "suggestions": 6-8 short ideas (2-4 words each, lower case, no full sentences) the player could add to THIS object: a colour change, a fitting detail, a size, a mood; never what the wish already says}
Part archetypes (use the closest, generic ones; combine them for unusual objects):
${Object.entries(ARCHETYPES).map(([k, v]) => `- ${k}: ${v}`).join('\n')}
Rules: every part the wish names must appear. Creatures get a head-round with a pair of eyes (archetype eye, attach face, count 2). Keep the player's words; never add colours they did not say.`;
const NEUTRAL = `\n${FRANCHISE_RULE} The subject, name, parts and description then describe only the generic object.`;
// with the rule off (lab only): the design's look is kept, described in plain words
export const FAITHFUL_RULE =
  'If the wish refers to a named franchise, character or existing design, keep what makes it recognisable (its shape, colours and characteristic parts), described in plain words, without writing the name.';
const FAITHFUL = `\n${FAITHFUL_RULE} Put the name in "reference".`;

const SURPRISE = `
SURPRISE is on: add 1-2 small fitting extras to "extras" (same shape as parts, attached to a fitting part), e.g. a little flag, a flower, a pattern band, a tiny companion. They must suit the object and never change its main shape or colours.`;

const ARCH = new Set(Object.keys(ARCHETYPES));
function cleanPart(p: Record<string, unknown>, i: number, ids: Set<string>): IntentPart {
  let id = String(p.id ?? `p${i}`).replace(/\s+/g, '_').slice(0, 24) || `p${i}`;
  while (ids.has(id)) id += '_';
  ids.add(id);
  const arch = String(p.archetype ?? '');
  const attach = String(p.attach ?? 'center');
  const size = String(p.size ?? 'medium');
  const mat = String(p.material ?? 'painted');
  return {
    id,
    name: String(p.name ?? id).slice(0, 40),
    archetype: ARCH.has(arch) ? arch : 'blob',
    parent: p.parent == null || p.parent === '' ? null : String(p.parent),
    attach: (ATTACH as readonly string[]).includes(attach) ? (attach as Attach) : 'center',
    size: (SIZES as readonly string[]).includes(size) ? (size as IntentPart['size']) : 'medium',
    count: Math.max(1, Math.min(4, Math.round(Number(p.count) || 1))),
    material: (MATERIALS as readonly string[]).includes(mat) ? mat : 'painted',
  };
}

export async function interpret(model: string, prompt: string, surprise: boolean, neutral = true): Promise<{ intent: Intent; raw: string; stat: CallStat }> {
  const { data, raw, stat } = await chatJSON<Record<string, unknown>>(
    'LLM-I interpret',
    model,
    [
      { role: 'system', content: SYSTEM + (neutral ? NEUTRAL : FAITHFUL) + (surprise ? SURPRISE : '') },
      { role: 'user', content: `The wish: "${prompt}"` },
    ],
    { temperature: 0.2, maxTokens: 1400 },
  );
  const ids = new Set<string>();
  const parts = (Array.isArray(data.parts) ? data.parts : []).slice(0, 10).map((p, i) => cleanPart(p as Record<string, unknown>, i, ids));
  if (!parts.length) throw new Error('the interpreter returned no parts');
  // exactly one root: the first part without a known parent
  const known = new Set(parts.map((p) => p.id));
  parts.forEach((p, i) => {
    if (i === 0) p.parent = null;
    else if (!p.parent || !known.has(p.parent) || p.parent === p.id) p.parent = parts[0].id;
  });
  const extras = surprise
    ? (Array.isArray(data.extras) ? data.extras : []).slice(0, 2).map((p, i) => {
        const e = cleanPart(p as Record<string, unknown>, 100 + i, ids);
        if (!e.parent || !known.has(e.parent)) e.parent = parts[0].id;
        return e;
      })
    : [];
  const colours = (Array.isArray(data.colours) ? data.colours : []).slice(0, 6).map((c) => {
    const o = c as Record<string, unknown>;
    const scope = o.scope === 'part' || o.scope === 'whole' ? o.scope : 'scheme';
    const hex = typeof o.hex === 'string' && /^#[0-9a-f]{6}$/i.test(o.hex) ? hexOf(fitToGame(rgbOf(o.hex))) : undefined;
    return { text: String(o.text ?? ''), scope, parts: Array.isArray(o.parts) ? o.parts.map(String).filter((x) => known.has(x)) : [], colour: String(o.colour ?? ''), hex } as ColourPhrase;
  });
  let ladder = LADDER.some((s) => s.name === data.ladder) ? String(data.ladder) : 'Spieler';
  // a guard for the rule the model most often misses: what you sail is palm-sized
  if (/\b(ship|boat|galleon|sailboat|yacht|canoe|raft|balloon|airship)\b/i.test(`${data.subject ?? ''} ${prompt}`) && LADDER.findIndex((s) => s.name === ladder) < LADDER.findIndex((s) => s.name === 'Palme')) ladder = 'Palme';
  const intent: Intent = {
    subject: String(data.subject ?? prompt).slice(0, 40),
    name: String(data.name ?? data.subject ?? prompt).slice(0, 30),
    kind: String(data.kind ?? 'utensils'),
    ladder,
    aspect: Math.max(0.3, Math.min(4, Number(data.aspect) || 1)),
    parts,
    colours,
    extras,
    description: String(data.description ?? '').slice(0, 200),
    suggestions: (Array.isArray(data.suggestions) ? data.suggestions : []).map((x) => String(x).trim().toLowerCase()).filter((x) => x && x.length <= 32).slice(0, 8),
    reference: typeof data.reference === 'string' && data.reference.trim() && !/^(null|none)$/i.test(data.reference.trim()) ? data.reference.trim().slice(0, 60) : null,
  };
  resolveColours(intent);
  return { intent, raw, stat };
}

// ---- colour (decision 4): code applies the scopes the LLM found ----------------------
// natural material colours from the game's harmony families (registers.md)
export const MATERIAL_COLOUR: Record<string, string> = {
  wood: '#b07a52',
  stone: '#9c9488',
  metal: '#a9b7bd',
  leaf: '#7fae4e',
  water: '#58b9c8',
  cloth: '#efddc8',
  fur: '#e39a5c',
  painted: '#f3c76b',
  glass: '#8fd7d8',
  skin: '#ffe6cf',
  dark: '#6b5048',
};
export function resolveColours(it: Intent) {
  const all = [...it.parts, ...it.extras];
  for (const p of all) p.colour = MATERIAL_COLOUR[p.material] ?? '#c8b89a';
  const root = it.parts[0];
  for (const c of it.colours) {
    if (!c.hex) continue;
    if (c.scope === 'whole') for (const p of all) if (p.archetype !== 'eye') p.colour = c.hex;
    if (c.scope === 'scheme') {
      // the lead colour on the main body and its big parts, a lighter partner on details
      root.colour = c.hex;
      for (const p of it.parts.slice(1))
        if (p.parent === root.id && (p.size === 'large' || p.size === 'huge') && p.archetype !== 'eye') p.colour = shift(c.hex, -0.12);
        else if (p.archetype === 'band' || p.archetype === 'flag') p.colour = shift(c.hex, 0.35);
    }
  }
  // part colours last: they win over the scheme and the whole colour
  for (const c of it.colours) if (c.scope === 'part' && c.hex) for (const id of c.parts) for (const p of all) if (p.id === id) p.colour = c.hex;
  for (const p of all) if (p.archetype === 'eye' || p.archetype === 'nose') p.colour = MATERIAL_COLOUR.dark;
}

// the part list as plain words, for the drawing prompts of B and C
export function describeIntent(it: Intent): string {
  const parts = [...it.parts, ...it.extras]
    .map((p) => `${p.count > 1 ? p.count + ' × ' : ''}${p.name} (${p.archetype}${p.parent ? `, ${p.attach} of ${it.parts.find((q) => q.id === p.parent)?.name ?? p.parent}` : ''}, colour ${p.colour})`)
    .join('; ');
  return `${it.subject}. Parts: ${parts}.`;
}
