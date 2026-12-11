// Craft Lab (/craft-lab): the proof of concept of the crafting-generator
// architectures (docs/crafting-generator-architecture-proposals.md §7).
// A crafting interface: every wish runs through logic A (part graph + procedural), B (LLM
// vector drawing + check) and C (image model + S2 pipeline); one shared
// interpretation per prompt (LLM-I), one shared renderer (S2). Live model calls,
// nothing is made up: a failed call shows its error.
import { useEffect, useRef, useState } from 'react';
import { GAME_FONT } from '../font';
import player from '../data/player.json';
import { LAB_BASE, LAB_HAS_KEY, LAB_IMG_KEY, type CallStat } from './api';
import { interpret, type Intent } from './intent';
import { compose, drawComposition } from './procedural';
import { drawVector } from './vector';
import { paint } from './imagegen';
import { renderS2, ladderSlot, checkSprite, type S2Sprite, type Checks } from './s2';

type Logic = 'A' | 'B' | 'C';
const LOGICS: { id: Logic; title: string; text: string }[] = [
  { id: 'A', title: 'A · Teile-Graph + prozedural', text: 'LLM nennt nur Teile, Code baut die Form' },
  { id: 'B', title: 'B · LLM-Vektor + Prüfung', text: 'LLM zeichnet ein SVG, Code prüft und lässt einmal reparieren' },
  { id: 'C', title: 'C · Bildmodell + S2-Pipeline', text: 'Bildmodell malt Pixel-Art, Code zieht sie in den Spielstil' },
];

interface CellResult {
  status: 'idle' | 'running' | 'done' | 'error';
  sprite?: S2Sprite;
  checks?: Checks;
  stats: CallStat[];
  wallMs?: number;
  error?: string;
  detail?: Record<string, unknown>;
  preview?: string; // the raw picture before S2 (data URL)
}
interface RowState {
  intent?: Intent;
  intentRaw?: string;
  intentStat?: CallStat;
  intentError?: string;
  cells: Record<Logic, CellResult>;
}

const store = (k: string, d: string) => {
  try {
    return localStorage.getItem('craftlab.' + k) ?? d;
  } catch {
    return d;
  }
};
const save = (k: string, v: string) => {
  try {
    localStorage.setItem('craftlab.' + k, v);
  } catch {
    /* private mode: fine */
  }
};

function canvasUrl(img: { w: number; h: number; data: Uint8ClampedArray }) {
  const cv = document.createElement('canvas');
  cv.width = img.w;
  cv.height = img.h;
  cv.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.w, img.h), 0, 0);
  return cv.toDataURL();
}

// ---- the scene: the sprite on the game's grass grid next to the player ----------------
const F = 22; // px per text line at scale 1 (one ground pixel = 0.6 F)
function Scene({ sprite }: { sprite: S2Sprite }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const CW = F * 0.6;
    const pl = player as { sprite: string[]; colors: string[]; palette: Record<string, string> };
    const ps = 0.15;
    const pW = Math.max(...pl.sprite.map((r) => [...r].length)) * CW * ps, pH = pl.sprite.length * F * ps;
    const sW = Math.max(...sprite.lines.map((r) => [...r].length)) * CW * sprite.scale, sH = sprite.lines.length * F * sprite.scale;
    const pad = CW * 2, gap = CW * 3;
    const W = Math.ceil((pad * 2 + pW + gap + sW) / CW) * CW, H = Math.ceil((pad * 2 + Math.max(pH, sH)) / CW) * CW;
    const dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr;
    cv.height = H * dpr;
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    const g = cv.getContext('2d')!;
    g.scale(dpr, dpr);
    for (let y = 0; y < H; y += CW) for (let x = 0; x < W; x += CW) {
      g.fillStyle = (x / CW + y / CW) % 2 ? '#a9c464' : '#afc765';
      g.fillRect(x, y, CW, CW);
    }
    const base = H - pad;
    // the player (as the game draws it: glyphs on a darkened backing of their colour)
    const dk = (h: string, f: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - f)).toString(16).padStart(2, '0')).join('');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `500 ${F * ps}px ${GAME_FONT}`;
    pl.sprite.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === ' ') return;
      const hex = pl.palette[pl.colors[r]?.[c] ?? ''];
      if (!hex) return;
      const x = pad + c * CW * ps, y = base - pH + r * F * ps;
      g.fillStyle = dk(hex, 0.1);
      g.fillRect(x, y, CW * ps + 0.3, F * ps + 0.3);
      g.fillStyle = hex;
      g.fillText(ch, x + (CW * ps) / 2, y + (F * ps) / 2);
    }));
    // the crafted sprite
    const s = sprite.scale, x0 = pad + pW + gap, y0 = base - sH;
    g.font = `500 ${F * s}px ${GAME_FONT}`;
    sprite.lines.forEach((row, r) => [...row].forEach((ch, c) => {
      const bg = sprite.bg[r][c], fg = sprite.fg[r][c];
      if (!bg) return;
      const x = x0 + c * CW * s, y = y0 + r * F * s;
      g.fillStyle = bg;
      g.fillRect(x, y, CW * s + 0.3, F * s + 0.3);
      if (fg && ch !== ' ') {
        g.fillStyle = fg;
        g.fillText(ch, x + (CW * s) / 2, y + (F * s) / 2);
      }
    }));
  }, [sprite]);
  return <canvas ref={ref} style={{ borderRadius: 10, display: 'block', maxWidth: '100%', height: 'auto' }} />;
}

const fmtCost = (stats: CallStat[]) => {
  const known = stats.filter((s) => typeof s.cost === 'number');
  if (!known.length) return 'Kosten: nicht gemeldet';
  const sum = known.reduce((a, s) => a + (s.cost ?? 0), 0);
  return `Kosten: $${sum.toFixed(4)}${known.length < stats.length ? ' (teilweise)' : ''}`;
};
const fmtTokens = (stats: CallStat[]) => {
  const p = stats.reduce((a, s) => a + (s.promptTokens ?? 0), 0), c = stats.reduce((a, s) => a + (s.completionTokens ?? 0), 0);
  return p || c ? `${p} → ${c} Tokens` : 'Tokens: –';
};

interface Entry {
  id: number;
  prompt: string;
  sizeStep: number;
  surprise: boolean;
  row: RowState;
}
const IMAGE_MODEL = 'vertex/google/gemini-nano-banana-3';
const IMG_KEY_TEXT = { own: 'Bild-Schlüssel: VITE_LLM_API_KEY_IMG ✓', text: 'Bild-Schlüssel: VITE_LLM_API_KEY_IMG fehlt, nutze VITE_LLM_API_KEY', none: 'Bild-Schlüssel fehlt', proxy: 'Bild-Schlüssel: der des Servers (Proxy)' };
const SIZE_LABEL: Record<number, string> = { [-1]: 'Klein', 0: 'Natürlich', 1: 'Groß' };
const EXAMPLES = ['a blue watering can', 'a pirate ship with red sails', 'a sleepy corgi', 'a dragon teapot', 'a mushroom house', 'a hot air balloon'];

export default function CraftLab() {
  const [textModel, setTextModel] = useState(() => store('text', 'google/gemini-2.5-flash-lite'));
  const [vectorModel, setVectorModel] = useState(() => store('vector', 'google/gemini-2.5-flash-lite'));
  const [imageModel, setImageModel] = useState(() => {
    // earlier defaults move to the current one
    const v = store('image', IMAGE_MODEL);
    return v === 'google/gemini-2.5-flash-image' || v === 'vertex/google/gemini-2.5-flash-image' ? IMAGE_MODEL : v;
  });
  const [prompt, setPrompt] = useState('');
  const [sizeStep, setSizeStep] = useState(0);
  const [surprise, setSurprise] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const nextId = useRef(1);

  useEffect(() => save('text', textModel), [textModel]);
  useEffect(() => save('vector', vectorModel), [vectorModel]);
  useEffect(() => save('image', imageModel), [imageModel]);

  const patch = (id: number, f: (r: RowState) => RowState) => setEntries((es) => es.map((e) => (e.id === id ? { ...e, row: f(e.row) } : e)));
  const patchCell = (id: number, l: Logic, c: Partial<CellResult>) =>
    patch(id, (r) => ({ ...r, cells: { ...r.cells, [l]: { ...r.cells[l], ...c } } }));

  async function craft(text: string) {
    const p = text.trim().slice(0, 80);
    if (!p) return;
    const id = nextId.current++;
    const step = sizeStep, surp = surprise;
    const running: RowState = { cells: { A: { status: 'running', stats: [] }, B: { status: 'running', stats: [] }, C: { status: 'running', stats: [] } } };
    setEntries((es) => [{ id, prompt: p, sizeStep: step, surprise: surp, row: running }, ...es]);
    let intent: Intent;
    try {
      const r = await interpret(textModel, p, surp);
      intent = r.intent;
      patch(id, (row) => ({ ...row, intent: r.intent, intentRaw: r.raw, intentStat: r.stat }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const err: CellResult = { status: 'error', stats: [], error: 'Interpretation (LLM-I) fehlgeschlagen' };
      patch(id, (row) => ({ ...row, intentError: msg, cells: { A: err, B: err, C: err } }));
      return;
    }
    const slot = ladderSlot(intent.ladder, step);
    const run = async (l: Logic, f: () => Promise<Omit<CellResult, 'status' | 'wallMs'>>) => {
      const t0 = performance.now();
      try {
        const res = await f();
        patchCell(id, l, { ...res, status: 'done', wallMs: performance.now() - t0 });
      } catch (e) {
        patchCell(id, l, { status: 'error', error: e instanceof Error ? e.message : String(e), wallMs: performance.now() - t0 });
      }
    };
    await Promise.all([
      run('A', async () => {
        const it = structuredClone(intent);
        const comp = compose(it);
        const a = drawComposition(it, comp, 180, 180 / slot.h);
        const sprite = renderS2(a.img, { slot, materialAt: a.materialAt });
        return { sprite, checks: checkSprite(sprite), stats: [], detail: { layout: a.checks }, preview: canvasUrl(a.img) };
      }),
      run('B', async () => {
        const b = await drawVector(vectorModel, intent);
        const sprite = renderS2(b.img, { slot });
        return { sprite, checks: checkSprite(sprite), stats: b.stats, detail: { svgChecks: b.checks, svg: b.svg }, preview: canvasUrl(b.img) };
      }),
      run('C', async () => {
        const c = await paint(imageModel, intent, p);
        const sprite = renderS2(c.img, { slot });
        return { sprite, checks: checkSprite(sprite), stats: c.stats, detail: { imagePrompt: c.prompt }, preview: c.url };
      }),
    ]);
  }

  const css = {
    // its own scroll container: the game's stylesheet locks the page (body overflow: hidden)
    page: { position: 'fixed' as const, inset: 0, overflowY: 'auto' as const, WebkitOverflowScrolling: 'touch' as const, background: '#f6f4ef', color: '#3d3a35', font: '14px/1.45 Inter, system-ui, sans-serif', padding: '24px 16px 60px', boxSizing: 'border-box' as const },
    wrap: { maxWidth: 1320, margin: '0 auto' },
    card: { background: '#fff', borderRadius: 14, boxShadow: '0 4px 18px rgba(60,50,30,.07)', padding: 16 },
    input: { font: 'inherit', padding: '7px 10px', border: '1px solid #ddd6c8', borderRadius: 8, background: '#fffdf8', minWidth: 0, width: '100%', boxSizing: 'border-box' as const },
    label: { fontSize: 12, color: '#8a8273', display: 'block', marginBottom: 4 },
    btn: { font: '600 15px Inter, system-ui, sans-serif', padding: '11px 20px', borderRadius: 10, border: 'none', background: '#c67b53', color: '#fff', cursor: 'pointer' },
    chip: { font: '12px Inter, system-ui, sans-serif', padding: '4px 10px', borderRadius: 999, border: '1px solid #e4dccb', background: '#fffdf8', color: '#6b6457', cursor: 'pointer' },
    small: { fontSize: 12, color: '#8a8273' },
    mono: { font: '12px ui-monospace, SFMono-Regular, Menlo, monospace', whiteSpace: 'pre-wrap' as const, wordBreak: 'break-word' as const, background: '#faf7f0', padding: 8, borderRadius: 8, maxHeight: 260, overflow: 'auto' },
  };

  return (
    <div style={css.page}>
      <div style={css.wrap}>
        <h1 style={{ margin: '0 0 4px', font: '700 26px Inter, system-ui, sans-serif' }}>Craft Lab</h1>
        <p style={{ ...css.small, margin: '0 0 16px', fontSize: 14 }}>
          Beschreib, was gecraftet werden soll. Jeder Wunsch wird einmal interpretiert und dann in drei Varianten gebaut: A (Teile-Graph + prozedural), B (LLM-Vektor + Prüfung), C (Bildmodell + S2-Pipeline). Alle Ergebnisse sind echte Modellantworten.
        </p>

        <form
          style={{ ...css.card, marginBottom: 16, display: 'grid', gap: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            void craft(prompt);
          }}
        >
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
            <label style={{ flex: '1 1 320px' }}>
              <span style={css.label}>Was soll gecraftet werden? (max. 80 Zeichen, Farben und Teile einfach dazuschreiben)</span>
              <input style={{ ...css.input, fontSize: 16, padding: '10px 12px' }} value={prompt} maxLength={80} placeholder="z. B. a pirate ship with red sails" onChange={(e) => setPrompt(e.target.value)} autoFocus />
            </label>
            <label>
              <span style={css.label}>Größe</span>
              <select style={{ ...css.input, padding: '10px 12px' }} value={sizeStep} onChange={(e) => setSizeStep(Number(e.target.value))}>
                <option value={-1}>Klein (−1 Stufe)</option>
                <option value={0}>Natürlich</option>
                <option value={1}>Groß (+1 Stufe)</option>
              </select>
            </label>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center', paddingBottom: 12 }}>
              <input type="checkbox" checked={surprise} onChange={(e) => setSurprise(e.target.checked)} /> Überraschung
            </label>
            <button type="submit" style={{ ...css.btn, opacity: prompt.trim() ? 1 : 0.5 }} disabled={!prompt.trim()}>
              Craften
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={css.small}>Beispiele:</span>
            {EXAMPLES.map((x) => (
              <button key={x} type="button" style={css.chip} onClick={() => setPrompt(x)}>
                {x}
              </button>
            ))}
          </div>
          <details>
            <summary style={css.small}>Modelle und Verbindung</summary>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: 8 }}>
              <label>
                <span style={css.label}>Text-LLM (Interpretation, A)</span>
                <input style={css.input} value={textModel} onChange={(e) => setTextModel(e.target.value)} />
              </label>
              <label>
                <span style={css.label}>Vektor-LLM (B)</span>
                <input style={css.input} value={vectorModel} onChange={(e) => setVectorModel(e.target.value)} />
              </label>
              <label>
                <span style={css.label}>Bildmodell (C)</span>
                <input style={css.input} value={imageModel} onChange={(e) => setImageModel(e.target.value)} />
              </label>
            </div>
            <p style={{ ...css.small, margin: '8px 0 0' }}>
              Anfragen gehen an <b>{LAB_BASE}</b>. {IMG_KEY_TEXT[LAB_IMG_KEY]}. D (eigenes Modell) ist nicht enthalten: braucht einen eigenen Server.
            </p>
          </details>
          {!LAB_HAS_KEY && <div style={{ color: '#b44' }}>Kein Schlüssel gefunden: VITE_LLM_API_KEY in .env eintragen und pnpm dev neu starten.</div>}
        </form>

        {!entries.length && <p style={{ ...css.small, textAlign: 'center', padding: 40 }}>Noch nichts gecraftet. Die Ergebnisse erscheinen hier, das neueste oben.</p>}

        {entries.map((en) => {
          const row = en.row;
          const it = row.intent;
          return (
            <section key={en.id} style={{ ...css.card, marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap', marginBottom: 6 }}>
                <b style={{ fontSize: 17 }}>„{en.prompt}“</b>
                <span style={css.small}>
                  Größe: {SIZE_LABEL[en.sizeStep]} · Überraschung: {en.surprise ? 'an' : 'aus'}
                </span>
                <button type="button" style={{ ...css.chip, marginLeft: 'auto' }} onClick={() => setPrompt(en.prompt)}>
                  Prompt übernehmen
                </button>
              </div>
              {row.intentError && <p style={{ color: '#b44', margin: '0 0 8px', wordBreak: 'break-word' }}>Interpretation: {row.intentError}</p>}
              {!it && !row.intentError && <p style={{ ...css.small, margin: '0 0 8px' }}>Interpretiere den Wunsch …</p>}
              {it && (
                <details style={{ marginBottom: 10 }}>
                  <summary style={css.small}>
                    Interpretation: <b>{it.name}</b> · {it.kind} · Größe „{ladderSlot(it.ladder, en.sizeStep).name}“ · {it.parts.length} Teile
                    {it.colours.length ? ` · Farben: ${it.colours.map((c) => `${c.text} → ${c.scope}`).join(', ')}` : ''}
                    {it.extras.length ? ` · Extra: ${it.extras.map((e) => e.name).join(', ')}` : ''}
                    {row.intentStat ? ` · ${Math.round(row.intentStat.ms)} ms · ${fmtTokens([row.intentStat])} · ${fmtCost([row.intentStat])}` : ''}
                  </summary>
                  <pre style={css.mono}>{JSON.stringify(it, null, 1)}</pre>
                </details>
              )}
              <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
                {LOGICS.map((l) => {
                  const c = row.cells[l.id];
                  return (
                    <div key={l.id} style={{ border: '1px solid #eee6d8', borderRadius: 12, padding: 12, minWidth: 0 }}>
                      <div style={{ fontWeight: 600 }}>{l.title}</div>
                      <div style={{ ...css.small, marginBottom: 8 }}>{l.text}</div>
                      {c.status === 'running' && <div style={{ ...css.small, padding: '30px 0' }}>Läuft …</div>}
                      {c.status === 'error' && <div style={{ color: '#b44', padding: '12px 0', wordBreak: 'break-word' }}>Fehler: {c.error}</div>}
                      {c.status === 'done' && c.sprite && (
                        <>
                          <Scene sprite={c.sprite} />
                          <div style={{ ...css.small, marginTop: 8, display: 'grid', gap: 2 }}>
                            <span>
                              {c.stats.length} Aufruf(e) + Interpretation · {Math.round(c.wallMs ?? 0)} ms · {fmtTokens(c.stats)} · {fmtCost(c.stats)}
                            </span>
                            <span>
                              {c.sprite.lines.length}×{Math.max(...c.sprite.lines.map((x) => x.length))} Zeichen · {c.sprite.heightPx} Spielpixel hoch · {c.checks?.parts} Stück(e) · Abdeckung {Math.round((c.checks?.coverage ?? 0) * 100)} % · {c.checks?.tones} Töne
                            </span>
                          </div>
                          <details style={{ marginTop: 6 }}>
                            <summary style={css.small}>Rohbild und Details</summary>
                            {c.preview && <img src={c.preview} alt="" style={{ maxWidth: 160, imageRendering: 'pixelated', background: '#eee', borderRadius: 6, margin: '6px 0' }} />}
                            <pre style={css.mono}>{JSON.stringify({ calls: c.stats, ...c.detail }, null, 1)}</pre>
                          </details>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
