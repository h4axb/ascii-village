// POST /api/images/edits and /api/images/generations: the image-model proxy
// for the image crafting of /1b (src/craft/imageCraft.ts). Like
// chat/completions.ts it adds the key server-side and allows only a few
// models, so the browser never sees a key.
//
// Settings (Cloudflare dashboard → Worker → Settings → Variables and Secrets):
//   LLM_IMAGE_MODELS   text    — comma list, default azure/openai/gpt-image-1.5 (Requesty's id)
//   LLM_API_KEY_IMG    secret  — optional own key for images; without it the
//                                crafting key (asciia-bay-crafting) is used
//   LLM_BASE_URL, ALLOWED_ORIGINS as for chat/completions.ts

// the editor's model setting (src/data/craftModels.json): its image model is
// always allowed too
import craftModels from '../../src/data/craftModels.json';

export interface ImageEnv {
  'asciia-bay-crafting'?: string;
  LLM_API_KEY?: string;
  LLM_API_KEY_IMG?: string;
  LLM_BASE_URL?: string;
  LLM_IMAGE_MODELS?: string;
  ALLOWED_ORIGINS?: string;
}

const DEFAULT_BASE_URL = 'https://router.requesty.ai/v1';
const DEFAULT_MODELS = 'azure/openai/gpt-image-1.5';
const MAX_BODY_BYTES = 6 * 1024 * 1024; // a reference picture of up to ~4 MB plus the prompt

const list = (v: string | undefined) =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const fail = (status: number, error: string) => new Response(JSON.stringify({ error }), { status, headers: { 'Content-Type': 'application/json' } });

// the fields an image request may carry (anything else is dropped)
const FIELDS = new Set(['model', 'prompt', 'n', 'size', 'quality', 'background', 'output_format', 'response_format']);

export async function handleImages(request: Request, env: ImageEnv): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
  const path = new URL(request.url).pathname;
  const kind = path === '/api/images/edits' ? 'edits' : path === '/api/images/generations' ? 'generations' : null;
  if (!kind) return fail(404, 'not found');
  const apiKey = env.LLM_API_KEY_IMG || env['asciia-bay-crafting'] || env.LLM_API_KEY;
  if (!apiKey) return fail(500, 'the API key secret is not configured');
  const origin = request.headers.get('Origin');
  const allowed = [new URL(request.url).origin, ...list(env.ALLOWED_ORIGINS)];
  if (!origin || !allowed.includes(origin)) return fail(403, 'origin not allowed');
  if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY_BYTES) return fail(413, 'request too large');
  const models = [...list(env.LLM_IMAGE_MODELS || DEFAULT_MODELS), craftModels.image.model];
  const base = (env.LLM_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');

  let body: BodyInit;
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}` };
  if (kind === 'edits') {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return fail(400, 'expected multipart form data');
    }
    const model = form.get('model');
    if (typeof model !== 'string' || !models.includes(model)) return fail(400, `model not allowed: ${String(model)}`);
    const out = new FormData();
    let size = 0;
    for (const [k, v] of form.entries()) {
      if (k === 'image' || k === 'image[]') {
        if (typeof v === 'string') continue;
        size += v.size;
        out.append(k, v);
      } else if (FIELDS.has(k) && typeof v === 'string') out.append(k, v.slice(0, 4000));
    }
    if (size > MAX_BODY_BYTES) return fail(413, 'request too large');
    body = out;
  } else {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return fail(413, 'request too large');
    let j: Record<string, unknown>;
    try {
      j = JSON.parse(raw);
    } catch {
      return fail(400, 'invalid JSON');
    }
    if (typeof j.model !== 'string' || !models.includes(j.model)) return fail(400, `model not allowed: ${String(j.model)}`);
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(j)) if (FIELDS.has(k)) clean[k] = typeof v === 'string' ? v.slice(0, 4000) : v;
    clean.n = 1;
    body = JSON.stringify(clean);
    headers['Content-Type'] = 'application/json';
  }
  const upstream = await fetch(`${base}/images/${kind}`, { method: 'POST', headers, body });
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { 'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json', 'Cache-Control': 'no-store' },
  });
}
