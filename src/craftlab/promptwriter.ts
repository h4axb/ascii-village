// Craft Lab: the prompt writer. A text LLM turns the player's wish into one
// text prompt for the image model, following the game's aesthetic
// (image-style.md, attached in the background, never shown to players).
// The image model then gets only that short prompt: image models follow a
// short, concrete description better than a long style guide.
import { chatText, isOpenAIImage, parseJSONText, type CallStat } from './api';
import { FRANCHISE_RULE } from './intent';
import STYLE from './image-style.md?raw';

export const DEFAULT_STYLE = STYLE;

const WRITER = (transparent: boolean, neutral: boolean | 'features') => `You write prompts for an image generation model that paints single game objects.
You get the game's aesthetic guide and a player's wish. Write ONE prompt in English that makes the image model paint the wished object in exactly this aesthetic.

Rules for the prompt you write:
- 60 to 120 words, one paragraph, plain text, no lists, no markdown, no quotes around it.
- The GUIDE decides the look: the medium, the proportions, how much detail, which parts to keep or drop, the colours. Follow it exactly and describe that look positively.
- Start with what the object is and its defining parts as the guide asks; name concrete colours for each part (as hex codes where the guide gives a palette); keep the player's colour wishes.
- State the hard rules explicitly: no outline or contour lines (shapes separated only by colour), no shadow of any kind, no ground, no text, one single object, centred, side view slightly from above.
- Background: ${transparent ? 'a fully transparent background' : 'a solid flat magenta (#FF00FF) background filling the whole image, never magenta in the object'}.
${
  neutral === 'features'
    ? `- Never name an existing franchise, game, brand, character or artist, and no lettering. When the wish describes the signature features of a known design (a figurehead, the motif on a sail, its colours and shapes), keep every one of them, described in plain words and drawn big enough to stay readable when the object is shown small.\n- Keep every detail the wish lists; do not simplify or drop any.`
    : neutral
    ? `- Do not name any existing game, brand or artist.\n- ${FRANCHISE_RULE}`
    : `- If the wish refers to a named franchise, character or existing design, NAME it in the prompt so the image model knows it (e.g. "the lion-head pirate ship from One Piece"), and describe its 2 to 3 signature features, drawn big enough to stay readable when the object is shown very small.`
}
- If the wish is not a physical object, paint the closest fitting object.
Answer with JSON only: {"prompt": the prompt, "reference": the named franchise, character, brand or existing design the wish referred to (e.g. "One Piece"), or null}.`;

export async function writeImagePrompt(
  textModel: string,
  imageModel: string,
  wish: string,
  style: string,
  transparent = true,
  neutral: boolean | 'features' = neutralRefs(),
  facts?: string, // looked up on the web (research.ts), only when not neutralising
): Promise<{ prompt: string; reference: string | null; stat: CallStat }> {
  const t = transparent && isOpenAIImage(imageModel);
  const { text, stat } = await chatText('Prompt-Schreiber', textModel, [
    { role: 'system', content: `${WRITER(t, neutral)}\n\n--- AESTHETIC GUIDE ---\n${style}` },
    { role: 'user', content: `Player's wish: ${wish}${facts ? `\n\nLooked up on the web, the design's visual features (use the ones that fit the guide):\n${facts}` : ''}` },
  ]);
  // JSON {prompt, reference}; a plain-text answer is taken as the prompt
  let prompt = '', reference: string | null = null;
  try {
    const j = parseJSONText<{ prompt?: unknown; reference?: unknown }>(text);
    prompt = typeof j.prompt === 'string' ? j.prompt : '';
    const r = typeof j.reference === 'string' ? j.reference.trim() : '';
    reference = r && !/^(null|none)$/i.test(r) ? r.slice(0, 60) : null;
  } catch {
    prompt = text;
  }
  prompt = prompt.replace(/^["'`]+|["'`]+$/g, '').trim();
  if (prompt.length < 20) throw new Error(`the prompt writer gave no usable prompt: ${text.slice(0, 120)}`);
  return { prompt, reference, stat };
}

// the lab may edit the guide (kept in this browser); the file stays the default
const KEY = 'craftlab.style';
export function currentStyle(): string {
  try {
    return localStorage.getItem(KEY) || DEFAULT_STYLE;
  } catch {
    return DEFAULT_STYLE;
  }
}
export function saveStyle(v: string) {
  try {
    if (v.trim() === DEFAULT_STYLE.trim()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, v);
  } catch {
    /* fine */
  }
}

// "Bezüge neutralisieren": a franchise / brand wish becomes a generic object
// (default, and what the game should do). Off only for tests in the lab.
const NKEY = 'craftlab.neutral';
export function neutralRefs(): boolean {
  try {
    return localStorage.getItem(NKEY) !== '0';
  } catch {
    return true;
  }
}
export function setNeutralRefs(on: boolean) {
  try {
    if (on) localStorage.removeItem(NKEY);
    else localStorage.setItem(NKEY, '0');
  } catch {
    /* fine */
  }
}
