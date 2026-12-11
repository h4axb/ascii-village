// Craft Lab (/craft-lab): the proof of concept of the crafting-generator
// architectures (docs/crafting-generator-architecture-proposals.md §7).
// The same three prompts run through logic A (part graph + procedural), B (LLM
// vector drawing + check) and C (image model + S2 pipeline); one shared
// interpretation per prompt (LLM-I), one shared renderer (S2). Live model calls,
// nothing is made up: a failed call shows its error.
import { useEffect, useRef, useState } from 'react';
import { GAME_FONT } from '../font';
import player from '../data/player.json';
import { LAB_BASE, LAB_HAS_KEY, type CallStat } from './api';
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
const DEFAULT_PROMPTS = ['a blue watering can', 'a pirate ship with red sails', 'a sleepy corgi'];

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
const emptyRow = (): RowState => ({ cells: { A: { status: 'idle', stats: [] }, B: { status: 'idle', stats: [] }, C: { status: 'idle', stats: [] } } });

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

export default function CraftLab() {
  const [textModel, setTextModel] = useState(() => store('text', 'google/gemini-2.5-flash-lite'));
  const [vectorModel, setVectorModel] = useState(() => store('vector', 'google/gemini-2.5-flash-lite'));
  const [imageModel, setImageModel] = useState(() => store('image', 'google/gemini-2.5-flash-image'));
  const [prompts, setPrompts] = useState<string[]>(() => DEFAULT_PROMPTS.map((p, i) => store('prompt' + i, p)));
  const [sizeStep, setSizeStep] = useState(0);
  const [surprise, setSurprise] = useState(false);
  const [rows, setRows] = useState<RowState[]>(() => DEFAULT_PROMPTS.map(emptyRow));
  const [busy, setBusy] = useState(false);

  useEffect(() => save('text', textModel), [textModel]);
  useEffect(() => save('vector', vectorModel), [vectorModel]);
  useEffect(() => save('image', imageModel), [imageModel]);
  useEffect(() => prompts.forEach((p, i) => save('prompt' + i, p)), [prompts]);

  const patch = (ri: number, f: (r: RowState) => RowState) => setRows((rs) => rs.map((r, i) => (i === ri ? f(r) : r)));
  const patchCell = (ri: number, l: Logic, c: Partial<CellResult>) =>
    patch(ri, (r) => ({ ...r, cells: { ...r.cells, [l]: { ...r.cells[l], ...c } } }));

  async function runRow(ri: number) {
    const prompt = prompts[ri].trim();
    if (!prompt) return;
    patch(ri, () => ({ ...emptyRow(), cells: { A: { status: 'running', stats: [] }, B: { status: 'running', stats: [] }, C: { status: 'running', stats: [] } } }));
    let intent: Intent;
    try {
      const r = await interpret(textModel, prompt, surprise);
      intent = r.intent;
      patch(ri, (row) => ({ ...row, intent: r.intent, intentRaw: r.raw, intentStat: r.stat }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      patch(ri, (row) => ({ ...row, intentError: msg, cells: { A: { status: 'error', stats: [], error: 'LLM-I fehlgeschlagen' }, B: { status: 'error', stats: [], error: 'LLM-I fehlgeschlagen' }, C: { status: 'error', stats: [], error: 'LLM-I fehlgeschlagen' } } }));
      return;
    }
    const slot = ladderSlot(intent.ladder, sizeStep);
    const run = async (l: Logic, f: () => Promise<Omit<CellResult, 'status' | 'wallMs'>>) => {
      const t0 = performance.now();
      try {
        const res = await f();
        patchCell(ri, l, { ...res, status: 'done', wallMs: performance.now() - t0 });
      } catch (e) {
        patchCell(ri, l, { status: 'error', error: e instanceof Error ? e.message : String(e), wallMs: performance.now() - t0 });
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
        const c = await paint(imageModel, intent, prompt);
        const sprite = renderS2(c.img, { slot });
        return { sprite, checks: checkSprite(sprite), stats: c.stats, detail: { imagePrompt: c.prompt }, preview: c.url };
      }),
    ]);
  }
  async function runAll() {
    setBusy(true);
    try {
      await Promise.all(prompts.map((_, i) => runRow(i)));
    } finally {
      setBusy(false);
    }
  }

  const css = {
    page: { minHeight: '100vh', background: '#f6f4ef', color: '#3d3a35', font: '14px/1.45 Inter, system-ui, sans-serif', padding: '24px 16px 60px' },
    wrap: { maxWidth: 1320, margin: '0 auto' },
    card: { background: '#fff', borderRadius: 14, boxShadow: '0 4px 18px rgba(60,50,30,.07)', padding: 16 },
    input: { font: 'inherit', padding: '7px 10px', border: '1px solid #ddd6c8', borderRadius: 8, background: '#fffdf8', minWidth: 0, width: '100%', boxSizing: 'border-box' as const },
    label: { fontSize: 12, color: '#8a8273', display: 'block', marginBottom: 4 },
    btn: { font: '600 14px Inter, system-ui, sans-serif', padding: '9px 16px', borderRadius: 10, border: 'none', background: '#c67b53', color: '#fff', cursor: 'pointer' },
    small: { fontSize: 12, color: '#8a8273' },
    mono: { font: '12px ui-monospace, SFMono-Regular, Menlo, monospace', whiteSpace: 'pre-wrap' as const, wordBreak: 'break-word' as const, background: '#faf7f0', padding: 8, borderRadius: 8, maxHeight: 260, overflow: 'auto' },
  };

  return (
    <div style={css.page}>
      <div style={css.wrap}>
        <h1 style={{ margin: '0 0 4px', font: '700 26px Inter, system-ui, sans-serif' }}>Craft Lab</h1>
        <p style={{ ...css.small, margin: '0 0 16px', fontSize: 14 }}>
          Proof of Concept der Crafting-Architekturen. Dieselben Prompts laufen durch A, B und C; eine gemeinsame Interpretation (LLM-I), ein gemeinsamer S2-Renderer. Alle Ergebnisse sind echte Modellantworten.
        </p>

        <div style={{ ...css.card, display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginBottom: 16 }}>
          <div>
            <span style={css.label}>Text-LLM (LLM-I, A)</span>
            <input style={css.input} value={textModel} onChange={(e) => setTextModel(e.target.value)} />
          </div>
          <div>
            <span style={css.label}>Vektor-LLM (B)</span>
            <input style={css.input} value={vectorModel} onChange={(e) => setVectorModel(e.target.value)} />
          </div>
          <div>
            <span style={css.label}>Bildmodell (C)</span>
            <input style={css.input} value={imageModel} onChange={(e) => setImageModel(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
            <label>
              <span style={css.label}>Größe</span>
              <select style={css.input} value={sizeStep} onChange={(e) => setSizeStep(Number(e.target.value))}>
                <option value={-1}>Klein (−1 Stufe)</option>
                <option value={0}>Natürlich</option>
                <option value={1}>Groß (+1 Stufe)</option>
              </select>
            </label>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center', paddingBottom: 8 }}>
              <input type="checkbox" checked={surprise} onChange={(e) => setSurprise(e.target.checked)} /> Überraschung
            </label>
          </div>
          <div style={{ gridColumn: '1 / -1', ...css.small }}>
            Anfragen gehen an <b>{LAB_BASE}</b>
            {LAB_HAS_KEY ? '' : ' · ⚠️ kein Schlüssel: VITE_LLM_API_KEY in .env eintragen und pnpm dev neu starten'} · Farbe steht im Prompt (Teil, Schema
            oder ganzes Objekt) · D (eigenes Modell) ist nicht enthalten: braucht einen eigenen Server.
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10, alignItems: 'center' }}>
            <button style={{ ...css.btn, opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={runAll}>
              {busy ? 'Läuft …' : 'Alle ausführen'}
            </button>
            <span style={css.small}>3 Prompts × 3 Logiken. Jede Logik bekommt dieselbe Interpretation.</span>
          </div>
        </div>

        {prompts.map((p, ri) => {
          const row = rows[ri];
          const it = row.intent;
          return (
            <section key={ri} style={{ ...css.card, marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
                <b style={{ fontSize: 16 }}>Prompt {ri + 1}</b>
                <input style={{ ...css.input, flex: '1 1 260px', width: 'auto' }} value={p} maxLength={80} onChange={(e) => setPrompts((ps) => ps.map((x, i) => (i === ri ? e.target.value : x)))} />
                <button style={{ ...css.btn, background: '#7ea15b', opacity: busy ? 0.6 : 1 }} disabled={busy} onClick={() => runRow(ri)}>
                  Nur diesen
                </button>
              </div>
              {row.intentError && <p style={{ color: '#b44', margin: '0 0 8px' }}>LLM-I: {row.intentError}</p>}
              {it && (
                <details style={{ marginBottom: 10 }}>
                  <summary style={css.small}>
                    LLM-I: <b>{it.name}</b> · {it.kind} · Größe „{ladderSlot(it.ladder, sizeStep).name}“ · {it.parts.length} Teile
                    {it.colours.length ? ` · Farben: ${it.colours.map((c) => `${c.text} → ${c.scope}`).join(', ')}` : ''}
                    {it.extras.length ? ` · Extra: ${it.extras.map((e) => e.name).join(', ')}` : ''}
                    {row.intentStat ? ` · ${Math.round(row.intentStat.ms)} ms · ${fmtTokens([row.intentStat])}` : ''}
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
                      {c.status === 'idle' && <div style={{ ...css.small, padding: '30px 0' }}>Noch nicht ausgeführt</div>}
                      {c.status === 'running' && <div style={{ ...css.small, padding: '30px 0' }}>Läuft …</div>}
                      {c.status === 'error' && <div style={{ color: '#b44', padding: '12px 0', wordBreak: 'break-word' }}>Fehler: {c.error}</div>}
                      {c.status === 'done' && c.sprite && (
                        <>
                          <Scene sprite={c.sprite} />
                          <div style={{ ...css.small, marginTop: 8, display: 'grid', gap: 2 }}>
                            <span>
                              {c.stats.length} Aufruf(e) + LLM-I · {Math.round(c.wallMs ?? 0)} ms · {fmtTokens(c.stats)} · {fmtCost(c.stats)}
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
