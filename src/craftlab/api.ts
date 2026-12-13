// Craft Lab (/craft-lab): the model calls of the architecture proof of concept
// (docs/crafting-generator-architecture-proposals.md §7). Not part of the game.
//
// Where the calls go: exactly like the game's crafting (src/llmClient.ts):
//   - `pnpm dev`: straight to the provider with the key from `.env`,
//       VITE_LLM_API_KEY, VITE_LLM_BASE_URL (default https://router.requesty.ai/v1);
//       the image model (logic C) uses its own key VITE_LLM_API_KEY_IMG
//       (falls back to VITE_LLM_API_KEY)
//   - deployed: the game's own proxy /api/chat/completions (its key, its model
//     allow-list: an image model needs adding to LLM_ALLOWED_MODELS there).
// No key is ever stored by the page.

// the personal links' session headers (their AI budgets; empty elsewhere)
import { aiHeaders } from '../quest/session';

const env = import.meta.env;
const DEV = env.DEV;
export const LAB_BASE = DEV ? (env.VITE_LLM_BASE_URL?.trim() || 'https://router.requesty.ai/v1').replace(/\/$/, '') : '/api';
const LAB_KEY = DEV ? (env.VITE_LLM_API_KEY?.trim() ?? '') : '';
const IMG_KEY = DEV ? (env.VITE_LLM_API_KEY_IMG?.trim() || LAB_KEY) : '';
export const LAB_HAS_KEY = !DEV || !!LAB_KEY;
// the image key: 'own' (VITE_LLM_API_KEY_IMG), 'text' (falls back), 'none', or 'proxy' (deployed)
export const LAB_IMG_KEY: 'own' | 'text' | 'none' | 'proxy' = !DEV ? 'proxy' : env.VITE_LLM_API_KEY_IMG?.trim() ? 'own' : LAB_KEY ? 'text' : 'none';

export interface CallStat {
  label: string;
  model: string;
  ms: number;
  promptTokens?: number;
  completionTokens?: number;
  cost?: number; // USD, when the provider reports it
  error?: string;
}

export type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

async function post(body: Record<string, unknown>, timeoutMs: number, key = LAB_KEY, path = '/chat/completions'): Promise<{ json: Record<string, unknown>; ms: number }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(`${LAB_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}), ...(DEV ? {} : aiHeaders()) },
      // usage.include: OpenRouter then reports the cost of the call
      body: JSON.stringify(/openrouter\.ai/.test(LAB_BASE) ? { ...body, usage: { include: true } } : body),
      signal: ctrl.signal,
    });
    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(text);
    } catch {
      /* not JSON: reported below */
    }
    if (!res.ok) {
      const e = (json.error as { message?: string } | string | undefined) ?? text.slice(0, 200);
      throw new Error(`HTTP ${res.status}: ${typeof e === 'string' ? e : (e?.message ?? JSON.stringify(e)).slice(0, 300)}`);
    }
    return { json, ms: performance.now() - t0 };
  } catch (err) {
    if (ctrl.signal.aborted) throw new Error(`no answer within ${Math.round(timeoutMs / 1000)} s`);
    throw err;
  } finally {
    clearTimeout(t);
  }
}

function statOf(label: string, model: string, json: Record<string, unknown>, ms: number): CallStat {
  const u = (json.usage ?? {}) as { prompt_tokens?: number; completion_tokens?: number; cost?: number };
  return { label, model, ms, promptTokens: u.prompt_tokens, completionTokens: u.completion_tokens, cost: typeof u.cost === 'number' ? u.cost : undefined };
}

const messageOf = (json: Record<string, unknown>) =>
  ((json.choices as { message?: Record<string, unknown> }[] | undefined)?.[0]?.message ?? {}) as Record<string, unknown>;

// the text of a reply (string content, or the text parts of a content list)
function textOf(msg: Record<string, unknown>): string {
  const c = msg.content;
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map((p) => (typeof p === 'string' ? p : ((p as { text?: string }).text ?? ''))).join('');
  return '';
}

export function parseJSONText<T>(text: string): T {
  const s = text.replace(/```(?:json)?/g, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error(`the reply was not JSON: ${text.slice(0, 120)}`);
  return JSON.parse(s.slice(a, b + 1)) as T;
}

export async function chatJSON<T>(
  label: string,
  model: string,
  messages: Msg[],
  opts: { temperature?: number; maxTokens?: number; timeoutMs?: number } = {},
): Promise<{ data: T; raw: string; stat: CallStat }> {
  const { json, ms } = await post(
    { model, messages, temperature: opts.temperature ?? 0.4, max_tokens: opts.maxTokens ?? 1200, response_format: { type: 'json_object' } },
    opts.timeoutMs ?? 45000,
  );
  const raw = textOf(messageOf(json));
  return { data: parseJSONText<T>(raw), raw, stat: statOf(label, model, json, ms) };
}

// a multipart request (the images edits endpoint takes files)
async function postForm(form: FormData, timeoutMs: number, key: string, path: string): Promise<{ json: Record<string, unknown>; ms: number }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(`${LAB_BASE}${path}`, { method: 'POST', headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...(DEV ? {} : aiHeaders()) }, body: form, signal: ctrl.signal });
    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(text);
    } catch {
      /* not JSON */
    }
    if (!res.ok) {
      const e = (json.error as { message?: string } | string | undefined) ?? text.slice(0, 200);
      throw new Error(`HTTP ${res.status}: ${typeof e === 'string' ? e : (e?.message ?? JSON.stringify(e)).slice(0, 300)}`);
    }
    return { json, ms: performance.now() - t0 };
  } catch (err) {
    if (ctrl.signal.aborted) throw new Error(`no answer within ${Math.round(timeoutMs / 1000)} s`);
    throw err;
  } finally {
    clearTimeout(t);
  }
}

const dataUrlToBlob = async (url: string) => (await fetch(url)).blob();

// A picture with a style reference image. GPT-Image: the edits endpoint with
// the reference as input file (multipart); every model: the chat route with
// the reference as an image part of the message. Every failed try is listed.
export async function imageWithRef(
  label: string,
  model: string,
  prompt: string,
  refUrl: string,
  opts: { transparent?: boolean; quality?: 'low' | 'medium' | 'high'; size?: string } = {},
): Promise<{ url: string; stat: CallStat; text: string }> {
  model = model.replace(/^vertex\/google\//, 'vertex/');
  type Try = { name: string; run: () => Promise<{ json: Record<string, unknown>; ms: number }> };
  const edits = (name: string, extra: Record<string, string>): Try => ({
    name,
    run: async () => {
      const f = new FormData();
      f.append('model', model);
      f.append('prompt', prompt);
      f.append('n', '1');
      for (const [k, v] of Object.entries(extra)) f.append(k, v);
      const blob = await dataUrlToBlob(refUrl);
      f.append('image', new File([blob], `reference.${blob.type.split('/')[1] || 'png'}`, { type: blob.type || 'image/png' }));
      return postForm(f, 150000, IMG_KEY, '/images/edits');
    },
  });
  const content = [
    { type: 'text', text: prompt },
    { type: 'image_url', image_url: { url: refUrl } },
  ];
  const chat: Try[] = [
    { name: 'chat + Bild + modalities', run: () => post({ model, messages: [{ role: 'user', content }], modalities: ['image', 'text'] }, 120000, IMG_KEY) },
    { name: 'chat + Bild', run: () => post({ model, messages: [{ role: 'user', content }] }, 120000, IMG_KEY) },
  ];
  const tries: Try[] = isOpenAIImage(model)
    ? [
        ...(opts.transparent ? [edits('edits · transparent', { size: opts.size ?? '1024x1024', quality: opts.quality ?? 'low', background: 'transparent', output_format: 'png' })] : []),
        edits('edits', { size: opts.size ?? '1024x1024', quality: opts.quality ?? 'low' }),
        // no chat tries (an OpenAI image model never answers there); if the
        // provider takes no picture for this model: the prompt alone
        {
          name: 'generations (ohne Referenzbild)',
          run: () => post({ model, prompt, n: 1, size: opts.size ?? '1024x1024', quality: opts.quality ?? 'low', ...(opts.transparent ? { background: 'transparent', output_format: 'png' } : {}) }, 120000, IMG_KEY, '/images/generations'),
        },
      ]
    : chat;
  const failed: string[] = [];
  for (const t of tries) {
    let reply: { json: Record<string, unknown>; ms: number };
    try {
      reply = await t.run();
    } catch (err) {
      failed.push(`${t.name}: ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    const { json, ms } = reply;
    const d = (json.data as { b64_json?: string; url?: string }[] | undefined)?.[0];
    const url = d?.b64_json ? `data:image/png;base64,${d.b64_json}` : (d?.url ?? findImage(json));
    if (url) return { url, stat: { ...statOf(label, model, json, ms), label: `${label} (${t.name})` }, text: textOf(messageOf(json)) };
    failed.push(`${t.name}: answered without a picture`);
  }
  throw new Error(`with reference image: ${failed.join(' | ')}`);
}

// a plain text answer (the prompt writer)
export async function chatText(
  label: string,
  model: string,
  messages: Msg[],
  opts: { temperature?: number; maxTokens?: number; timeoutMs?: number } = {},
): Promise<{ text: string; stat: CallStat; sources: string[] }> {
  const { json, ms } = await post({ model, messages, temperature: opts.temperature ?? 0.5, max_tokens: opts.maxTokens ?? 600 }, opts.timeoutMs ?? 45000);
  // web-search models list their sources (Perplexity: citations / search_results; others: url annotations)
  const sources = new Set<string>();
  for (const c of (json.citations as unknown[] | undefined) ?? []) if (typeof c === 'string') sources.add(c);
  for (const r of (json.search_results as { url?: string }[] | undefined) ?? []) if (r?.url) sources.add(r.url);
  for (const a of ((messageOf(json).annotations as { url_citation?: { url?: string } }[] | undefined) ?? [])) if (a?.url_citation?.url) sources.add(a.url_citation.url);
  return { text: textOf(messageOf(json)).trim(), stat: statOf(label, model, json, ms), sources: [...sources].slice(0, 8) };
}

// An image model through the same chat route (modalities ["image","text"]).
// Where the picture comes back differs between providers (OpenRouter:
// message.images[].image_url.url; others: content parts with image_url /
// inline_data / b64_json, or a data URL in the text), so all are read; if none
// is found the error names the reply's fields, to fix the reading quickly.
function findImage(json: Record<string, unknown>): string {
  const msg = messageOf(json);
  const imgs = msg.images as { image_url?: { url?: string } | string; url?: string; b64_json?: string }[] | undefined;
  for (const im of imgs ?? []) {
    const u = typeof im.image_url === 'string' ? im.image_url : (im.image_url?.url ?? im.url);
    if (u) return u;
    if (im.b64_json) return `data:image/png;base64,${im.b64_json}`;
  }
  if (Array.isArray(msg.content))
    for (const p of msg.content as Record<string, unknown>[]) {
      const iu = p.image_url as { url?: string } | string | undefined;
      const u = typeof iu === 'string' ? iu : iu?.url;
      if (u) return u;
      const inl = (p.inline_data ?? p.inlineData) as { data?: string; mime_type?: string; mimeType?: string } | undefined;
      if (inl?.data) return `data:${inl.mime_type ?? inl.mimeType ?? 'image/png'};base64,${inl.data}`;
      if (typeof p.b64_json === 'string') return `data:image/png;base64,${p.b64_json}`;
    }
  const all = JSON.stringify(json);
  const m = /data:image\/[a-z+.-]+;base64,[A-Za-z0-9+/=]+/.exec(all);
  if (m) return m[0];
  const b = /"(?:b64_json|data)"\s*:\s*"([A-Za-z0-9+/=]{200,})"/.exec(all);
  if (b) return `data:image/png;base64,${b[1]}`;
  return '';
}

// The models the provider offers this key whose id names "image" (GET /models),
// to show which image model ids exist when a call says "model not found".
export async function imageModelIds(limit = 25): Promise<string[] | null> {
  try {
    const res = await fetch(`${LAB_BASE}/models`, { headers: IMG_KEY ? { Authorization: `Bearer ${IMG_KEY}` } : {} });
    if (!res.ok) return null;
    const j = (await res.json()) as { data?: { id?: string }[] };
    return (j.data ?? []).map((m) => m.id ?? '').filter((id) => /image|dall-e|banana/i.test(id)).slice(0, limit);
  } catch {
    return null;
  }
}

// Three ways to ask for a picture, tried in order until one answers: the chat
// route with image output, the chat route without the modalities field (some
// routers refuse it), and the OpenAI images endpoint. Every failed try is
// listed in the error, with the image models the key can call.
// OpenAI's image models (gpt-image-*, dall-e) answer only on the images
// endpoint, and gpt-image can return a real alpha channel (background:
// "transparent"); for them that endpoint is tried first.
export const isOpenAIImage = (model: string) => /gpt-image|dall-e/i.test(model);

export async function chatImage(
  label: string,
  model: string,
  prompt: string,
  opts: { transparent?: boolean; quality?: 'low' | 'medium' | 'high'; size?: string } = {},
): Promise<{ url: string; stat: CallStat; text: string }> {
  // the model library's copy button gives `vertex/google/<model>`; the API's ids are `vertex/<model>`
  model = model.replace(/^vertex\/google\//, 'vertex/');
  type Try = { name: string; run: () => Promise<{ json: Record<string, unknown>; ms: number }> };
  const chat: Try[] = [
    { name: 'chat + modalities', run: () => post({ model, messages: [{ role: 'user', content: prompt }], modalities: ['image', 'text'] }, 90000, IMG_KEY) },
    { name: 'chat', run: () => post({ model, messages: [{ role: 'user', content: prompt }] }, 90000, IMG_KEY) },
  ];
  const gen = (name: string, extra: Record<string, unknown>): Try => ({ name, run: () => post({ model, prompt, n: 1, ...extra }, 120000, IMG_KEY, '/images/generations') });
  const tries: Try[] = isOpenAIImage(model)
    ? [
        ...(opts.transparent ? [gen('images · transparent', { size: opts.size ?? '1024x1024', quality: opts.quality ?? 'low', background: 'transparent', output_format: 'png' })] : []),
        gen('images', { size: opts.size ?? '1024x1024', quality: opts.quality ?? 'low' }),
        gen('images (plain)', {}),
        ...chat,
      ]
    : [...chat, gen('/images/generations', { response_format: 'b64_json' })];
  const failed: string[] = [];
  for (const t of tries) {
    let reply: { json: Record<string, unknown>; ms: number };
    try {
      reply = await t.run();
    } catch (err) {
      failed.push(`${t.name}: ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }
    const { json, ms } = reply;
    // the images endpoint answers {data: [{b64_json | url}]}
    const d = (json.data as { b64_json?: string; url?: string }[] | undefined)?.[0];
    const url = d?.b64_json ? `data:image/png;base64,${d.b64_json}` : (d?.url ?? findImage(json));
    if (url) return { url, stat: { ...statOf(label, model, json, ms), label: `${label} (${t.name})` }, text: textOf(messageOf(json)) };
    const msg = messageOf(json);
    failed.push(`${t.name}: answered without a picture (fields: ${Object.keys(json).join(', ') || 'none'}; message: ${Object.keys(msg).join(', ') || 'none'}; text: ${textOf(msg).slice(0, 100) || 'empty'})`);
  }
  // the full list, GPT-Image / DALL-E first (they were cut off at 25 before)
  const ids = (await imageModelIds(200))?.sort((x, y) => Number(isOpenAIImage(y)) - Number(isOpenAIImage(x))) ?? null;
  throw new Error(
    `${failed.join(' | ')} — ` +
      (ids === null
        ? 'the provider’s model list could not be read.'
        : ids.length
          ? `image models this key can call (${ids.length}${ids.some(isOpenAIImage) ? '' : ', none of them GPT-Image'}): ${ids.join(', ')}`
          : 'the provider lists no model with “image” in its id for this key.'),
  );
}
