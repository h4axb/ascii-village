// Craft Lab (/craft-lab): the model calls of the architecture proof of concept
// (docs/crafting-generator-architecture-proposals.md §7). Not part of the game.
//
// Where the calls go: exactly like the game's crafting (src/llmClient.ts):
//   - `pnpm dev`: straight to the provider with the key from `.env`,
//       VITE_LLM_API_KEY, VITE_LLM_BASE_URL (default https://router.requesty.ai/v1)
//   - deployed: the game's own proxy /api/chat/completions (its key, its model
//     allow-list: an image model needs adding to LLM_ALLOWED_MODELS there).
// No key is ever stored by the page.

const env = import.meta.env;
const DEV = env.DEV;
export const LAB_BASE = DEV ? (env.VITE_LLM_BASE_URL?.trim() || 'https://router.requesty.ai/v1').replace(/\/$/, '') : '/api';
const LAB_KEY = DEV ? (env.VITE_LLM_API_KEY?.trim() ?? '') : '';
export const LAB_HAS_KEY = !DEV || !!LAB_KEY;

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

async function post(body: Record<string, unknown>, timeoutMs: number): Promise<{ json: Record<string, unknown>; ms: number }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    const res = await fetch(`${LAB_BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(LAB_KEY ? { Authorization: `Bearer ${LAB_KEY}` } : {}) },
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

// An image model through the same chat route (OpenRouter style: modalities
// ["image","text"], the picture comes back as a data URL in message.images).
// Other shapes some providers use are read too.
export async function chatImage(label: string, model: string, prompt: string): Promise<{ url: string; stat: CallStat; text: string }> {
  const { json, ms } = await post({ model, messages: [{ role: 'user', content: prompt }], modalities: ['image', 'text'] }, 90000);
  const msg = messageOf(json);
  const imgs = msg.images as { image_url?: { url?: string }; url?: string }[] | undefined;
  let url = imgs?.[0]?.image_url?.url ?? imgs?.[0]?.url ?? '';
  if (!url && Array.isArray(msg.content))
    for (const p of msg.content as Record<string, unknown>[]) {
      const u = (p.image_url as { url?: string } | undefined)?.url;
      if (u) url = u;
    }
  if (!url) {
    const m = /data:image\/[a-z]+;base64,[A-Za-z0-9+/=]+/.exec(textOf(msg));
    if (m) url = m[0];
  }
  if (!url) throw new Error(`no image in the reply (${textOf(msg).slice(0, 160) || 'empty'})`);
  return { url, stat: statOf(label, model, json, ms), text: textOf(msg) };
}
