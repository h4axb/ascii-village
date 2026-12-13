// ---------------------------------------------------------------------------
// The world editor's Models tab: the crafting's models for every link
// (src/craftModels.ts, saved in src/data/craftModels.json):
//   - the text model of all crafting calls, and the parameters they send;
//   - the image model of /1b's image crafting and how it is asked;
//   - prices per model and the estimated cost of one craft, next to the
//     measured cost of the last /1b crafts in this browser.
// Changes apply at once in this dev session; "save" writes the file, which
// reaches the live game with the next commit + deploy.
// ---------------------------------------------------------------------------
import { useState, useSyncExternalStore } from 'react';
import {
  SAVED_CRAFT_MODELS,
  TEXT_CALLS_1B,
  craftModels,
  estimate1b,
  estimateTextCall,
  measured,
  onCraftModels,
  setCraftModels,
  type CraftModels,
  type ImageQuality,
  type Price,
} from '../craftModels';

const TEXT_SUGGEST = ['google/gemini-2.5-flash-lite', 'google/gemini-2.5-flash'];
const IMAGE_SUGGEST = ['azure/openai/gpt-image-1.5', 'azure/openai/gpt-image-1', 'azure/openai/gpt-image-2', 'google/gemini-nano-banana-3', 'vertex/gemini-3-pro-image', 'vertex/gemini-3.1-flash-image'];
const SIZES = ['1024x1024', '1024x1536', '1536x1024'];
// the main text calls and what they send (from the code; temperature / max tokens)
const TEXT_PARAMS: [string, string, string][] = [
  ['read the prompt', 'craft/readPrompt.ts', 'temperature 0 · max 250 tokens · JSON'],
  ['read the wish (/1b)', 'craftlab/intent.ts interpret', 'temperature 0.2 · max 1400 · JSON'],
  ['write the image prompt (/1b)', 'craftlab/promptwriter.ts', 'temperature 0.5 · max 600 · JSON {prompt, reference}'],
  ['plan / draw the item (other links)', 'llm.ts craftFixed', 'per step, see llm.ts (JSON, low temperature)'],
];
const isGpt = (m: string) => /gpt-image|dall-e/i.test(m);
const usd = (v: number | null | undefined) => (v == null ? '–' : v < 0.01 ? `$${v.toFixed(4)}` : `$${v.toFixed(3)}`);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

let rev = 0;
onCraftModels(() => rev++);

export function ModelsTab() {
  useSyncExternalStore(onCraftModels, () => rev);
  const c = craftModels();
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [measuredList] = useState(measured);
  const dirty = !same(c, SAVED_CRAFT_MODELS);
  const set = (f: (d: CraftModels) => void) => {
    const d: CraftModels = JSON.parse(JSON.stringify(c));
    f(d);
    setCraftModels(d);
  };
  const price = (model: string): Price => c.prices[model] ?? {};
  const setPrice = (model: string, key: keyof Price, v: string) =>
    set((d) => {
      const p = { ...(d.prices[model] ?? {}) };
      if (v.trim() === '') delete p[key];
      else (p as Record<string, number | boolean>)[key] = Number(v);
      delete p.check;
      d.prices[model] = p;
    });
  const est = estimate1b(c);
  const textCall = estimateTextCall(c);

  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/__dev/save-craft-models', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) });
      if (!res.ok) throw new Error(await res.text());
      Object.assign(SAVED_CRAFT_MODELS, JSON.parse(JSON.stringify(c)));
      setCraftModels(craftModels());
      setStatus({ kind: 'ok', text: 'Saved src/data/craftModels.json. The live game uses it after commit, merge and deploy.' });
    } catch (err) {
      setStatus({ kind: 'error', text: `Not saved: ${String(err)}` });
    } finally {
      setSaving(false);
    }
  }

  const priceRow = (model: string, keys: (keyof Price)[]) => (
    <div className="wed-row" style={{ flexWrap: 'wrap', gap: 6 }}>
      {keys.map((k) => (
        <label key={k} className="wed-field" style={{ width: 92 }}>
          <span>{k === 'in' ? 'text in' : k === 'out' ? 'text out' : k === 'imageIn' ? 'image in' : 'image out'} $/M</span>
          <input type="number" min={0} step={0.01} value={(price(model)[k] as number | undefined) ?? ''} onChange={(e) => setPrice(model, k, e.target.value)} />
        </label>
      ))}
      {price(model).check && <span className="wed-hint" style={{ color: '#d9a441' }}>price not checked yet (bitte prüfen)</span>}
    </div>
  );

  return (
    <div className="wed-theme">
      <div className="wed-hint">
        The crafting&apos;s models on every link. Changes apply at once in this dev session; <b>save models</b> writes src/data/craftModels.json, which the live game
        uses after commit, merge and deploy (the server then allows these models too). Saving restarts the dev server, so the page reloads.
      </div>

      <div className="wed-group">
        <div className="wed-group-name">Text model · all links</div>
        <label className="wed-field wed-grow">
          <span>model</span>
          <input list="wed-text-models" value={c.text.model} spellCheck={false} onChange={(e) => set((d) => (d.text.model = e.target.value.trim()))} />
          <datalist id="wed-text-models">
            {TEXT_SUGGEST.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </label>
        {/image|banana|gpt-image|dall-e/i.test(c.text.model) && (
          <div className="wed-hint" style={{ color: '#e77' }}>
            This looks like an image model. As the text model it is slower, dearer and less reliable with JSON answers.
          </div>
        )}
        {priceRow(c.text.model, ['in', 'out'])}
        <div className="wed-hint">One model for every call of the crafting (reading, questions, planning, drawing, Mitchy). What the calls send:</div>
        <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
          <tbody>
            {TEXT_PARAMS.map(([what, where, params]) => (
              <tr key={what} style={{ borderTop: '1px solid rgba(255,255,255,.08)' }}>
                <td style={{ padding: '3px 4px' }}>{what}</td>
                <td style={{ padding: '3px 4px', opacity: 0.7 }}>{where}</td>
                <td style={{ padding: '3px 4px' }}>{params}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {import.meta.env.VITE_LLM_MODEL && import.meta.env.VITE_LLM_MODEL !== c.text.model && (
          <div className="wed-hint">VITE_LLM_MODEL in .env ({import.meta.env.VITE_LLM_MODEL}) is ignored: this setting wins.</div>
        )}
      </div>

      <div className="wed-group">
        <div className="wed-group-name">Image model · /1b</div>
        <label className="wed-field wed-grow">
          <span>model</span>
          <input list="wed-image-models" value={c.image.model} spellCheck={false} onChange={(e) => set((d) => (d.image.model = e.target.value.trim()))} />
          <datalist id="wed-image-models">
            {IMAGE_SUGGEST.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </label>
        <div className="wed-row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <label className="wed-field" style={{ minWidth: 100 }}>
            <span>quality{isGpt(c.image.model) ? '' : ' (GPT-Image only)'}</span>
            <select style={{ minWidth: 92 }} value={c.image.quality} disabled={!isGpt(c.image.model)} onChange={(e) => set((d) => (d.image.quality = e.target.value as ImageQuality))}>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </label>
          <label className="wed-field" style={{ minWidth: 120 }}>
            <span>size</span>
            <select style={{ minWidth: 112 }} value={c.image.size} disabled={!isGpt(c.image.model)} onChange={(e) => set((d) => (d.image.size = e.target.value))}>
              {SIZES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="wed-field" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <input type="checkbox" checked={c.image.transparent} onChange={(e) => set((d) => (d.image.transparent = e.target.checked))} />
            <span>transparent</span>
          </label>
          <label className="wed-field" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <input type="checkbox" checked={c.image.reference} onChange={(e) => set((d) => (d.image.reference = e.target.checked))} />
            <span>reference picture</span>
          </label>
        </div>
        {priceRow(c.image.model, ['in', 'imageIn', 'imageOut'])}
        <div className="wed-hint">The request as it goes out:</div>
        <pre style={{ fontSize: 10.5, whiteSpace: 'pre-wrap', margin: 0, opacity: 0.85 }}>
          {isGpt(c.image.model)
            ? `${c.image.reference ? 'POST /images/edits (multipart, the reference picture craft/image/ref.webp as "image")\n  fallback: POST /images/generations without the picture' : 'POST /images/generations'}\n  model=${c.image.model}\n  quality=${c.image.quality} · size=${c.image.size}${c.image.transparent ? ' · background=transparent · output_format=png' : ''}\n  prompt = the LLM's image prompt (style guide craft/image/style.md)${c.image.reference ? ' + "style reference only" note' : ''}`
            : `POST /chat/completions with modalities ["image","text"]${c.image.reference ? ' and the reference picture as an image part' : ''}\n  model=${c.image.model}\n  no quality / size / transparency setting: the picture is painted on magenta and cut out`}
        </pre>
      </div>

      <div className="wed-group">
        <div className="wed-group-name">Cost per craft · estimate</div>
        <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
          <tbody>
            {est.lines.map((l) => (
              <tr key={l.name} style={{ borderTop: '1px solid rgba(255,255,255,.08)' }}>
                <td style={{ padding: '3px 4px' }}>{l.name}</td>
                <td style={{ padding: '3px 4px', opacity: 0.7 }}>{l.note}</td>
                <td style={{ padding: '3px 4px', textAlign: 'right' }}>{usd(l.usd)}</td>
              </tr>
            ))}
            <tr style={{ borderTop: '1px solid rgba(255,255,255,.25)', fontWeight: 600 }}>
              <td style={{ padding: '3px 4px' }}>one /1b craft</td>
              <td />
              <td style={{ padding: '3px 4px', textAlign: 'right' }}>{est.total == null ? 'a price is missing' : usd(est.total)}</td>
            </tr>
          </tbody>
        </table>
        <div className="wed-hint">
          Other links: one text call ≈ {usd(textCall)} (~1,500 in / ~400 out tokens); a craft makes about 3–6 calls ≈ {textCall == null ? '–' : `${usd(textCall * 3)}–${usd(textCall * 6)}`}.
          Estimates from typical token counts ({TEXT_CALLS_1B.length} text calls on /1b; image tokens: GPT-Image low ≈ 272, medium ≈ 1,056, high ≈ 4,160 at 1024²).
        </div>
      </div>

      <div className="wed-group">
        <div className="wed-group-name">Measured · the last /1b crafts in this browser</div>
        {!measuredList.length && <div className="wed-hint">No /1b craft in this tab yet.</div>}
        {measuredList.map((m) => {
          const cost = m.calls.reduce((a, x) => a + (x.cost ?? 0), 0);
          const known = m.calls.some((x) => typeof x.cost === 'number');
          return (
            <details key={m.at} style={{ fontSize: 11 }}>
              <summary>
                {new Date(m.at).toLocaleTimeString()} · {m.model} · {m.quality} · {known ? usd(cost) : 'cost not reported'}
              </summary>
              {m.calls.map((x, i) => (
                <div key={i} style={{ paddingLeft: 10, opacity: 0.85 }}>
                  {x.label} · {x.model} · {x.in ?? '?'} in / {x.out ?? '?'} out{typeof x.cost === 'number' ? ` · ${usd(x.cost)}` : ''}
                </div>
              ))}
            </details>
          );
        })}
      </div>

      <div className="wed-row">
        <span className="wed-btns">
          <button onClick={() => void save()} disabled={saving || !dirty}>
            {saving ? 'saving …' : 'save models'}
          </button>
          <button disabled={!dirty} onClick={() => setCraftModels(JSON.parse(JSON.stringify(SAVED_CRAFT_MODELS)))}>
            revert
          </button>
        </span>
        {dirty && <span className="wed-hint">unsaved</span>}
      </div>
      {status && <div className="wed-hint" style={{ color: status.kind === 'ok' ? '#9c6' : '#e77' }}>{status.text}</div>}
    </div>
  );
}
