// Craft Lab, tab "Bild-Prompt-Labor": try your own prompts (JSON or text) for
// the image model of logic C and see the end result in the game's look.
// Placeholders: {{wish}} (the wish), {{parts}} and {{colours}} (from the shared
// interpretation call, made only when the prompt uses them), {{palette}} (the
// game's harmony colours). Every run is kept below, newest first.
import { useEffect, useState } from 'react';
import { chatImage, imageModelIds, isOpenAIImage, type CallStat } from './api';
import { cutBackground, forModel } from './imagegen';
import { DEFAULT_STYLE, currentStyle, saveStyle, writeImagePrompt } from './promptwriter';
import { interpret } from './intent';
import { LADDER, imgFromUrl, renderS2, checkSprite, type S2Sprite, type Checks } from './s2';
import { Scene } from './Scene';
import { RefNote } from './RefNote';

// the game's colour families (.claude/skills/glyph-asset/registers.md "Farbharmonie")
export const PALETTE = ['#afc765', '#7ea15b', '#c9d77a', '#eac48c', '#58b9c8', '#8fd7d8', '#f9ecda', '#efddc8', '#c67b53', '#eb9263', '#9f6b4c', '#4f7f6e', '#dbeccb', '#f3c76b', '#f09ab5', '#a98bc0', '#ee4e4e', '#ff7164'];

export const PRESETS: { name: string; text: string }[] = [
  {
    name: 'Text · wie Variante C',
    text: 'Pixel art game sprite of {{wish}}. Visible parts: {{parts}}. Colours: {{colours}}. One single object, side view, centred, filling most of the image, on a solid flat magenta (#FF00FF) background filling the whole image; no transparency, no checkerboard, no gradient; never use magenta in the object. No shadow, no ground, no text, no frame, no black outline. Cute chibi proportions, soft warm muted colours, light from the top left, clean readable silhouette, about 64 x 64 pixels.',
  },
  {
    name: 'JSON · Spielstil',
    text: JSON.stringify(
      {
        task: 'single game sprite',
        subject: '{{wish}}',
        parts: '{{parts}}',
        colours: '{{colours}}',
        style: { medium: 'pixel art', resolution: '64x64', palette: '{{palette}}', shading: 'soft, 3 tones per material, light from the top left', outline: 'none, edges in a darker tone of the same colour', proportions: 'cute chibi, big main shape' },
        view: 'side view',
        composition: 'one object, centred, filling about 80 % of the canvas',
        background: 'a solid flat magenta (#FF00FF) background filling the whole image; no transparency, no checkerboard, no gradient; never use magenta in the object',
        avoid: ['shadow', 'ground', 'text', 'frame', 'black outline', 'several objects', 'photo realism', '3D render'],
      },
      null,
      2,
    ),
  },
  {
    name: 'JSON · groß & einfach',
    text: JSON.stringify(
      {
        task: 'single game sprite, very readable at small size',
        subject: '{{wish}}',
        style: { medium: 'pixel art', resolution: '32x32', colours: 'at most 8 flat colours from {{palette}}', detail: 'only the big defining shapes, no tiny details', outline: 'none' },
        view: 'side view',
        composition: 'one object, centred, filling the canvas',
        background: 'a solid flat magenta (#FF00FF) background filling the whole image; no transparency, no checkerboard, no gradient; never use magenta in the object',
        avoid: ['shadow', 'ground', 'text', 'gradients', 'black outline'],
      },
      null,
      2,
    ),
  },
  {
    name: 'JSON · Silhouette zuerst',
    text: JSON.stringify(
      {
        task: 'game sprite for a cozy island game',
        subject: '{{wish}}',
        steps: ['first a bold, instantly recognizable silhouette', 'then 2-3 flat colour areas per part', 'then a few highlights top left and darker edges bottom right'],
        parts: '{{parts}}',
        colours: '{{colours}}',
        style: { medium: 'pixel art', resolution: '64x64', palette: '{{palette}}', outline: 'none' },
        view: 'side view, slightly from above',
        background: 'a solid flat magenta (#FF00FF) background filling the whole image; no transparency, no checkerboard, no gradient; never use magenta in the object',
        avoid: ['shadow', 'ground', 'text', 'black outline', 'busy texture'],
      },
      null,
      2,
    ),
  },
];

// image models from the provider's list (Requesty, Dec 2026) to pick quickly;
// "Liste laden" reads the ids this key can really call
const KNOWN_MODELS = ['vertex/gemini-3.1-flash-image', 'vertex/gemini-3-pro-image', 'vertex/gemini-2.5-flash-image', 'azure/openai/gpt-image-1.5', 'azure/openai/gpt-image-1', 'azure/openai/gpt-image-2'];
const splitModels = (v: string) => [...new Set(v.split(/[\s,;]+/).map((m) => m.trim()).filter(Boolean))];

// not a template: an LLM writes the image prompt from the wish + the style guide
export const LLM_PRESET = 'LLM schreibt den Prompt (+ Stil-Anhang)';

interface Run {
  id: number;
  model: string;
  alpha?: boolean;
  preset: string;
  wish: string;
  slot: string;
  sent: string;
  reference?: string | null;
  status: 'running' | 'done' | 'error';
  error?: string;
  url?: string;
  sprite?: S2Sprite;
  checks?: Checks;
  stats: CallStat[];
  ms?: number;
}

const load = (k: string, d: string) => {
  try {
    return localStorage.getItem('craftlab.' + k) ?? d;
  } catch {
    return d;
  }
};
const keep = (k: string, v: string) => {
  try {
    localStorage.setItem('craftlab.' + k, v);
  } catch {
    /* fine */
  }
};
const fmt = (stats: CallStat[]) => {
  const ms = stats.reduce((a, s) => a + s.ms, 0);
  const cost = stats.filter((s) => typeof s.cost === 'number').reduce((a, s) => a + (s.cost ?? 0), 0);
  const tok = stats.reduce((a, s) => a + (s.completionTokens ?? 0), 0);
  return `${stats.length} Aufruf(e) · ${Math.round(ms)} ms · ${tok} Ausgabe-Tokens · ${stats.some((s) => typeof s.cost === 'number') ? `$${cost.toFixed(4)}` : 'Kosten nicht gemeldet'}`;
};

export function PromptLab({ imageModel, textModel, css }: { imageModel: string; textModel: string; css: Record<string, React.CSSProperties> }) {
  const [wish, setWish] = useState(() => load('pl.wish', 'a pirate ship with red sails'));
  const [slot, setSlot] = useState(() => load('pl.slot', 'Palme'));
  const [own, setOwn] = useState<{ name: string; text: string }[]>(() => {
    try {
      return JSON.parse(load('pl.own', '[]'));
    } catch {
      return [];
    }
  });
  const all = [...PRESETS, ...own];
  const [preset, setPreset] = useState(() => load('pl.preset', LLM_PRESET));
  const [style, setStyle] = useState(currentStyle);
  useEffect(() => saveStyle(style), [style]);
  const llm = preset === LLM_PRESET;
  const [text, setText] = useState(() => load('pl.text', PRESETS[1].text));
  const [models, setModels] = useState(() => load('pl.models', imageModel));
  const [transparent, setTransparent] = useState(() => load('pl.transparent', '1') === '1');
  const [listed, setListed] = useState<string[] | null>(null);
  const [listMsg, setListMsg] = useState('');
  const [tolerance, setTolerance] = useState(48);
  const [tones, setTones] = useState(12);
  const [runs, setRuns] = useState<Run[]>([]);
  const [nextId, setNextId] = useState(1);

  useEffect(() => keep('pl.wish', wish), [wish]);
  useEffect(() => keep('pl.slot', slot), [slot]);
  useEffect(() => keep('pl.text', text), [text]);
  useEffect(() => keep('pl.preset', preset), [preset]);
  useEffect(() => keep('pl.own', JSON.stringify(own)), [own]);
  useEffect(() => keep('pl.models', models), [models]);
  useEffect(() => keep('pl.transparent', transparent ? '1' : '0'), [transparent]);
  const picked = splitModels(models);
  const toggleModel = (m: string) => setModels((v) => (splitModels(v).includes(m) ? splitModels(v).filter((x) => x !== m) : [...splitModels(v), m]).join(', '));

  async function loadList() {
    setListMsg('Lade …');
    const ids = await imageModelIds(200);
    if (ids === null) setListMsg('Liste nicht lesbar (Schlüssel oder Netz prüfen).');
    else setListMsg(ids.length ? `${ids.length} Bildmodelle für deinen Schlüssel:` : 'Keine Bildmodelle gefunden.');
    setListed(ids);
  }

  const jsonError = (() => {
    const t = text.trim();
    if (!t.startsWith('{') && !t.startsWith('[')) return null;
    try {
      JSON.parse(t);
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  })();

  // one run per entered model, all at the same time (shared interpretation)
  function generateAll() {
    const ms = picked.length ? picked : [imageModel];
    setNextId(nextId + ms.length);
    const shared = !llm && /\{\{(parts|colours)\}\}/.test(text) ? interpret(textModel, wish, false) : null;
    ms.forEach((m, k) => void generate(m, nextId + k, shared, k === 0));
  }

  async function generate(model: string, id: number, shared: ReturnType<typeof interpret> | null, first: boolean) {
    const base: Run = { id, model, preset, wish, slot, sent: '', status: 'running', stats: [] };
    setRuns((rs) => [base, ...rs]);
    const upd = (p: Partial<Run>) => setRuns((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
    const t0 = performance.now();
    try {
      const stats: CallStat[] = [];
      let parts = '', colours = '';
      if (shared) {
        const it = await shared;
        if (first) stats.push(it.stat); // the shared call is counted once
        parts = it.intent.parts.map((p) => (p.count > 1 ? `${p.count} ${p.name}` : p.name)).join(', ');
        colours = it.intent.colours.map((c) => `${c.text} (${c.scope === 'part' ? 'only those parts' : c.scope === 'whole' ? 'the whole object' : 'as the main colour'})`).join(', ') || 'natural colours';
      }
      if (llm) {
        // per model: a GPT-Image model is told "transparent", the others "magenta"
        const w = await writeImagePrompt(textModel, model, wish, style, transparent);
        stats.push(w.stat);
        upd({ sent: w.prompt, reference: w.reference });
        const r = await chatImage('Bild-Prompt-Labor', model, w.prompt, { transparent });
        stats.push(r.stat);
        const { img, alpha } = cutBackground(await imgFromUrl(r.url, 256), tolerance);
        const sprite = renderS2(img, { slot: LADDER.find((s) => s.name === slot) ?? LADDER[6], tones });
        upd({ status: 'done', alpha, url: r.url, sprite, checks: checkSprite(sprite), stats, ms: performance.now() - t0 });
        return;
      }
      // placeholders, JSON-safe (quotes in the wish are escaped)
      const esc = (v: string) => JSON.stringify(v).slice(1, -1);
      const filled = text
        .replace(/\{\{wish\}\}/g, esc(wish))
        .replace(/\{\{parts\}\}/g, esc(parts))
        .replace(/\{\{colours\}\}/g, esc(colours))
        .replace(/"\{\{palette\}\}"/g, JSON.stringify(PALETTE))
        .replace(/\{\{palette\}\}/g, PALETTE.join(', '));
      const sent = forModel(model, filled, transparent);
      upd({ sent });
      const r = await chatImage('Bild-Prompt-Labor', model, sent, { transparent });
      stats.push(r.stat);
      const { img, alpha } = cutBackground(await imgFromUrl(r.url, 256), tolerance);
      const ladder = LADDER.find((s) => s.name === slot) ?? LADDER[6];
      const sprite = renderS2(img, { slot: ladder, tones });
      upd({ status: 'done', alpha, url: r.url, sprite, checks: checkSprite(sprite), stats, ms: performance.now() - t0 });
    } catch (e) {
      upd({ status: 'error', error: e instanceof Error ? e.message : String(e), ms: performance.now() - t0 });
    }
  }

  return (
    <div>
      <div style={{ ...css.card, display: 'grid', gap: 12, marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
          <label style={{ flex: '1 1 260px' }}>
            <span style={css.label}>Wunsch ({'{{wish}}'})</span>
            <input style={css.input} value={wish} maxLength={80} onChange={(e) => setWish(e.target.value)} />
          </label>
          <label>
            <span style={css.label}>Größe auf der Leiter</span>
            <select style={css.input} value={slot} onChange={(e) => setSlot(e.target.value)}>
              {LADDER.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name} · {s.h} px
                </option>
              ))}
            </select>
          </label>
          <label>
            <span style={css.label}>Vorlage</span>
            <select
              style={css.input}
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value);
                if (e.target.value === LLM_PRESET) return;
                const p = all.find((x) => x.name === e.target.value);
                if (p) setText(p.text);
              }}
            >
              <option value={LLM_PRESET}>{LLM_PRESET}</option>
              {all.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {llm ? (
          <label>
            <span style={css.label}>
              Stil-Anhang (src/craftlab/image-style.md): geht im Hintergrund an das Text-LLM ({textModel}), das aus dem Wunsch einen kurzen Bild-Prompt schreibt. Spieler sehen ihn nie. Änderungen hier gelten in diesem Browser; dauerhaft für alle: die Datei ändern.
              {style.trim() !== DEFAULT_STYLE.trim() && (
                <button type="button" style={{ ...css.chip, marginLeft: 8 }} onClick={() => setStyle(DEFAULT_STYLE)}>
                  Auf Datei-Stand zurücksetzen
                </button>
              )}
            </span>
            <textarea style={{ ...css.input, ...css.mono, minHeight: 280, maxHeight: 'none', resize: 'vertical' }} value={style} spellCheck={false} onChange={(e) => setStyle(e.target.value)} />
          </label>
        ) : (
        <label>
          <span style={css.label}>
            Prompt fürs Bildmodell (JSON oder Text). Platzhalter: {'{{wish}}'}, {'{{parts}}'}, {'{{colours}}'} (aus der Interpretation, kostet einen Aufruf mehr), {'{{palette}}'} (Spielfarben). {'{{wish}}'} geht unverändert ans Modell, auch mit Namen von Serien oder Marken; nur die LLM-Vorlage macht daraus ein allgemeines Objekt.
          </span>
          <textarea style={{ ...css.input, ...css.mono, minHeight: 280, maxHeight: 'none', resize: 'vertical' }} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} />
        </label>
        )}
        <div style={{ display: 'grid', gap: 6 }}>
          <label>
            <span style={css.label}>Bildmodell(e): ein Name oder mehrere, mit Komma getrennt. Jedes Modell wird mit demselben Prompt getestet, nebeneinander unten.</span>
            <input style={{ ...css.input, ...css.mono }} value={models} spellCheck={false} placeholder={imageModel} onChange={(e) => setModels(e.target.value)} />
          </label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {[...new Set([...KNOWN_MODELS, ...(listed ?? [])])].map((m) => (
              <button
                key={m}
                type="button"
                style={{ ...css.chip, ...(picked.includes(m) ? { background: '#c67b53', color: '#fff', borderColor: '#c67b53' } : {}), fontSize: 12 }}
                onClick={() => toggleModel(m)}
                title={isOpenAIImage(m) ? 'kann echte Transparenz liefern' : 'malt auf Magenta, der Code schneidet aus'}
              >
                {picked.includes(m) ? '✓ ' : '+ '}
                {m}
                {isOpenAIImage(m) ? ' ◌' : ''}
              </button>
            ))}
            <button type="button" style={{ ...css.chip, fontSize: 12 }} onClick={() => void loadList()}>
              Liste vom Anbieter laden
            </button>
            {listMsg && <span style={css.small}>{listMsg}</span>}
          </div>
          <label style={{ ...css.small, display: 'flex', gap: 6, alignItems: 'center' }}>
            <input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} />
            Echte Transparenz anfordern (nur GPT-Image-Modelle, ◌): ihr Prompt bekommt statt Magenta „transparent background“, Anfrage mit background: transparent.
          </label>
          <div style={css.small}>
            Gemini-Modelle können keine echte Transparenz: bei „kein Hintergrund“ malen sie ein Schachbrett. Für sie bleibt der Magenta-Hintergrund (#FF00FF), den der Code herausschneidet. Kommt ein Bild mit echter Transparenz zurück, wird nichts ausgeschnitten.
          </div>
        </div>
        {!llm && jsonError && <div style={{ color: '#b44', fontSize: 12 }}>JSON ungültig: {jsonError} (wird trotzdem so gesendet)</div>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" style={css.btn} onClick={generateAll}>
            {picked.length > 1 ? `${picked.length} Modelle testen` : 'Generieren'}
          </button>
          <button
            type="button"
            style={css.chip}
            onClick={() => {
              const name = window.prompt('Name der Vorlage?', `Eigene ${own.length + 1}`)?.trim();
              if (!name) return;
              setOwn((o) => [...o.filter((x) => x.name !== name), { name, text }]);
              setPreset(name);
            }}
          >
            Als Vorlage speichern
          </button>
          {own.some((o) => o.name === preset) && (
            <button type="button" style={css.chip} onClick={() => setOwn((o) => o.filter((x) => x.name !== preset))}>
              Vorlage löschen
            </button>
          )}
          <label style={css.small}>
            Hintergrund-Toleranz{' '}
            <input type="number" min={0} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} style={{ ...css.input, width: 64, display: 'inline-block' }} />
          </label>
          <label style={css.small}>
            Töne{' '}
            <input type="number" min={3} max={24} value={tones} onChange={(e) => setTones(Number(e.target.value))} style={{ ...css.input, width: 56, display: 'inline-block' }} />
          </label>
        </div>
      </div>

      {!runs.length && <p style={{ ...css.small, textAlign: 'center', padding: 40 }}>Noch nichts generiert. Jeder Versuch erscheint hier, der neueste oben.</p>}
      {runs.map((r) => (
        <section key={r.id} style={{ ...css.card, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap', marginBottom: 8 }}>
            <b>„{r.wish}“</b>
            <code style={{ ...css.mono, fontSize: 12, background: '#f3ece4', padding: '1px 6px', borderRadius: 4 }}>{r.model}</code>
            <span style={css.small}>
              {r.preset} · Größe {r.slot}
              {r.ms ? ` · ${Math.round(r.ms)} ms gesamt` : ''}
            </span>
            {r.sent && (
              <button
                type="button"
                style={{ ...css.chip, marginLeft: 'auto' }}
                onClick={() => {
                  setWish(r.wish);
                  setSlot(r.slot);
                  setModels(r.model);
                  const p = all.find((x) => x.name === r.preset);
                  if (p) setText(p.text);
                }}
              >
                Einstellungen übernehmen
              </button>
            )}
          </div>
          {r.reference && <RefNote css={css} reference={r.reference} />}
          {r.status === 'running' && <p style={css.small}>Läuft …</p>}
          {r.status === 'error' && <p style={{ color: '#b44', wordBreak: 'break-word' }}>Fehler: {r.error}</p>}
          {r.status === 'done' && r.sprite && (
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <figure style={{ margin: 0 }}>
                <img src={r.url} alt="" style={{ width: 180, imageRendering: 'pixelated', background: '#eee', borderRadius: 8, display: 'block' }} />
                <figcaption style={css.small}>Rohbild · {r.alpha ? 'echte Transparenz ✓' : 'Hintergrund ausgeschnitten'}</figcaption>
              </figure>
              <figure style={{ margin: 0, minWidth: 0, flex: '1 1 360px' }}>
                <Scene sprite={r.sprite} withPalm />
                <figcaption style={css.small}>
                  Im Spiel neben Spieler und Palme · {r.sprite.lines.length}×{Math.max(...r.sprite.lines.map((x) => x.length))} Zeichen · {r.sprite.heightPx} Spielpixel hoch · {r.checks?.parts} Stück(e) · Abdeckung {Math.round((r.checks?.coverage ?? 0) * 100)} % · {fmt(r.stats)}
                </figcaption>
              </figure>
            </div>
          )}
          {r.sent && (
            <details style={{ marginTop: 8 }}>
              <summary style={css.small}>Gesendeter Prompt</summary>
              <pre style={css.mono}>{r.sent}</pre>
            </details>
          )}
        </section>
      ))}
    </div>
  );
}
