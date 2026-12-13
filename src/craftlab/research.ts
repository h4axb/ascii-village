// Craft Lab: look a named design up on the web ("one piece ship" -> the
// Thousand Sunny: a lion figurehead with a yellow mane, ...). A model with web
// search (e.g. Perplexity sonar, or a router's ":online" model) returns the
// visual features; the prompt writer then uses them. Lab only, and only when
// franchise wishes are NOT neutralised (StyleTest switch).
import { chatText, parseJSONText, type CallStat } from './api';

export interface Research {
  reference: string | null; // the design found, or null (the wish names none)
  features: string[]; // short visual features: shapes, colours, signature parts
  sources: string[];
  stat: CallStat;
}

const SYSTEM = `You look up what a specific, well-known design looks like, so an artist can draw it.
The user gives a player's wish for a game object. If it refers to a specific existing design (a named ship, vehicle, building, item or character's object from a series, film, game or brand), search the web for it and list its visual features.
Reply with JSON only: {"reference": the exact name of the design and where it is from (e.g. "Thousand Sunny (One Piece)"), or null if the wish names no specific design, "features": up to 8 short visual features, most recognisable first: overall shape and proportions, main colours, signature parts (figurehead, flag motif, emblem, special sail), each under 15 words}.
Only visual facts, no story, no history.`;

export async function researchDesign(model: string, wish: string): Promise<Research> {
  const { text, stat, sources } = await chatText('Websuche', model, [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: `The wish: "${wish}"` },
  ], { temperature: 0.1, maxTokens: 700, timeoutMs: 60000 });
  let j: { reference?: unknown; features?: unknown };
  try {
    j = parseJSONText(text);
  } catch {
    // a model that answered in prose: its lines are the features
    j = { reference: null, features: text.split(/\n+/).map((l) => l.replace(/^[-*\d.\s]+/, '').trim()).filter(Boolean) };
  }
  const ref = typeof j.reference === 'string' ? j.reference.trim() : '';
  const features = (Array.isArray(j.features) ? j.features : []).map((f) => String(f).replace(/\[\d+\]/g, '').trim()).filter(Boolean).slice(0, 8);
  return { reference: ref && !/^(null|none)$/i.test(ref) ? ref.slice(0, 80) : null, features, sources, stat };
}
