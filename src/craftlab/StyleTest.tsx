// Craft Lab, tab "Stil-Test": do the style aids reach the goals (no outline,
// no dark colours, no shadow, cute and simple)? Several wishes, each painted in
// up to three versions, every picture measured (metrics.ts, nothing is changed)
// and rated by you:
//   1 · your prompt (the prompt tab's current text, placeholders filled)
//   2 · an LLM writes the prompt from the wish + the style guide (image-style.md)
//   3 · as 2, plus the style reference image sent to the image model
import { useEffect, useRef, useState } from 'react';
import { chatImage, imageWithRef, isOpenAIImage, type CallStat } from './api';
import { interpret } from './intent';
import { cutBackground, forModel } from './imagegen';
import { DEFAULT_STYLE, currentStyle, neutralRefs, saveStyle, setNeutralRefs, writeImagePrompt } from './promptwriter';
import { currentRef, isCustomRef, replaceRef, resetRef } from './refstore';
import { GOALS, measure, type StyleMetrics } from './metrics';
import { LADDER, imgFromUrl, type S2Sprite } from './s2';
import { loadArt, renderPixelArt } from './pixelArt';
import type { Img } from '../glyph/bake';
import { PALETTE, PRESETS, LLM_PRESET } from './PromptLab';
import { Scene } from './Scene';
import { craftModels } from '../craftModels';
import { researchDesign, type Research } from './research';
import { RefNote } from './RefNote';

type Version = 'own' | 'llm' | 'ref';
const VERSIONS: { k: Version; name: string }[] = [
  { k: 'own', name: '1 · Dein Prompt' },
  { k: 'llm', name: '2 · LLM-Prompt + Stil-MD' },
  { k: 'ref', name: '3 · LLM-Prompt + Stil-MD + Referenzbild' },
];
// the style guides shipped in src/craftlab/styles/ (plus the default image-style.md)
const GUIDES: { name: string; text: string }[] = [
  { name: 'Standard (image-style.md)', text: DEFAULT_STYLE },
  ...Object.entries(import.meta.glob('./styles/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>).map(([path, text]) => ({
    name: path.replace('./styles/', ''),
    text,
  })),
];
const TONES = [4, 6, 8, 12];

const REF_NOTE =
  ' The attached image is a STYLE REFERENCE ONLY: match its proportions, rounded toy-like shapes, soft colours and low level of detail. Do not copy its objects, its scene, its ground, its grass or its shadows; paint only the object described, alone.';

interface Cell {
  status: 'wait' | 'running' | 'done' | 'error';
  error?: string;
  prompt?: string;
  reference?: string | null;
  research?: Research;
  url?: string;
  img?: Img; // the cut picture; the game look is rendered from it with the current size / tones
  m?: StyleMetrics;
  stats: CallStat[];
  rating?: number;
}
const key = (wish: string, v: Version) => `${wish}\u0000${v}`;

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
const pct = (v: number) => `${Math.round(v * 100)} %`;

// a name that is an image model, typed where a text model belongs
export const looksLikeImageModel = (m: string) => /image|banana|gpt-image|dall-e/i.test(m);

export function StyleTest({ imageModel, textModel: labTextModel, css }: { imageModel: string; textModel: string; css: Record<string, React.CSSProperties> }) {
  // the text model of the Stil-Test (reading, the image prompt): its own field; default the game's setting
  const gameText = craftModels().text.model || labTextModel;
  const [textModel, setTextModel] = useState(() => load('st.textModel', gameText));
  useEffect(() => keep('st.textModel', textModel), [textModel]);
  const [wishes, setWishes] = useState(() => load('st.wishes', 'a pirate ship with red sails\na teapot\na wooden bench\na bicycle\na lantern'));
  const [model, setModel] = useState(() => load('st.model', imageModel));
  const [use, setUse] = useState<Record<Version, boolean>>(() => {
    try {
      return { own: true, llm: true, ref: true, ...JSON.parse(load('st.use', '{}')) };
    } catch {
      return { own: true, llm: true, ref: true };
    }
  });
  const [slot, setSlot] = useState(() => load('st.slot', 'Spieler–Palme'));
  const [style, setStyle] = useState(currentStyle);
  const [ref, setRef] = useState('');
  const [refOwn, setRefOwn] = useState(isCustomRef);
  const [msg, setMsg] = useState('');
  const [cells, setCells] = useState<Record<string, Cell>>({});
  const [busy, setBusy] = useState(false);
  const [neutral, setNeutral] = useState(neutralRefs);
  useEffect(() => setNeutralRefs(neutral), [neutral]);
  // web lookup of a named design (only with neutral off), once per wish and run
  const [lookup, setLookup] = useState(() => load('st.lookup', '1') === '1');
  const [searchModel, setSearchModel] = useState(() => load('st.searchModel', 'perplexity/sonar'));
  useEffect(() => keep('st.lookup', lookup ? '1' : '0'), [lookup]);
  useEffect(() => keep('st.searchModel', searchModel), [searchModel]);
  const researched = useRef(new Map<string, Promise<Research>>());
  const researchOf = (wish: string) => {
    let r = researched.current.get(wish);
    if (!r) {
      r = researchDesign(searchModel, wish);
      researched.current.set(wish, r);
      r.catch(() => researched.current.delete(wish)); // a failure is retried next time
    }
    return r;
  };

  useEffect(() => keep('st.wishes', wishes), [wishes]);
  useEffect(() => keep('st.model', model), [model]);
  useEffect(() => keep('st.slot', slot), [slot]);
  const [tones, setTones] = useState(() => Number(load('st.tones', '12')) || 12);
  useEffect(() => keep('st.tones', String(tones)), [tones]);
  // the game look per picture, re-rendered when size or tones change (no new model call)
  // cached per picture object (a new picture of the same size is a new key), then per size / tones
  const spriteCache = useRef(new WeakMap<Img, Map<string, S2Sprite>>());
  const spriteOf = (img: Img) => {
    let m = spriteCache.current.get(img);
    if (!m) spriteCache.current.set(img, (m = new Map()));
    const ck = `${slot}\u0000${tones}`;
    let sp = m.get(ck);
    if (!sp) m.set(ck, (sp = renderPixelArt(img, LADDER.find((s) => s.name === slot) ?? LADDER[5], Math.max(tones, 4))));
    return sp;
  };
  useEffect(() => keep('st.use', JSON.stringify(use)), [use]);
  useEffect(() => saveStyle(style), [style]);
  useEffect(() => {
    void currentRef().then(setRef);
  }, [refOwn]);

  const list = [...new Set(wishes.split('\n').map((w) => w.trim()).filter(Boolean))].slice(0, 10);
  const vs = VERSIONS.filter((v) => use[v.k]);
  const transparent = isOpenAIImage(model);

  // the prompt tab's text (its LLM mode has none: then the tab's default template)
  const ownTemplate = () => {
    const preset = load('pl.preset', '');
    return preset === LLM_PRESET ? PRESETS[1].text : load('pl.text', PRESETS[1].text);
  };

  async function one(wish: string, v: Version) {
    const k = key(wish, v);
    const upd = (p: Partial<Cell>) => setCells((c) => ({ ...c, [k]: { ...(c[k] ?? { status: 'wait', stats: [] }), ...p } }));
    upd({ status: 'running', error: undefined, rating: undefined });
    const stats: CallStat[] = [];
    try {
      let prompt: string, reference: string | null = null;
      if (v === 'own') {
        let text = ownTemplate(), parts = '', colours = '';
        if (/\{\{(parts|colours)\}\}/.test(text)) {
          const it = await interpret(textModel, wish, false, neutral);
          stats.push(it.stat);
          parts = it.intent.parts.map((p) => (p.count > 1 ? `${p.count} ${p.name}` : p.name)).join(', ');
          colours = it.intent.colours.map((c) => c.text).join(', ') || 'natural colours';
        }
        const esc = (s: string) => JSON.stringify(s).slice(1, -1);
        text = text
          .replace(/\{\{wish\}\}/g, esc(wish))
          .replace(/\{\{parts\}\}/g, esc(parts))
          .replace(/\{\{colours\}\}/g, esc(colours))
          .replace(/"\{\{palette\}\}"/g, JSON.stringify(PALETTE))
          .replace(/\{\{palette\}\}/g, PALETTE.join(', '));
        prompt = forModel(model, text);
      } else {
        let facts: string | undefined;
        if (!neutral && lookup) {
          const first = !researched.current.has(wish);
          const rs = await researchOf(wish);
          if (first) stats.push(rs.stat); // the shared lookup is counted once
          upd({ research: rs });
          if (rs.features.length) facts = `${rs.reference ? `${rs.reference}: ` : ''}${rs.features.map((f) => `- ${f}`).join('\n')}`;
        }
        const w = await writeImagePrompt(textModel, model, wish, style, true, neutral, facts);
        stats.push(w.stat);
        prompt = v === 'ref' ? w.prompt + REF_NOTE : w.prompt;
        reference = w.reference;
      }
      upd({ prompt, reference });
      const r = v === 'ref' ? await imageWithRef('Stil-Test', model, prompt, ref || (await currentRef()), { transparent: true }) : await chatImage('Stil-Test', model, prompt, { transparent: true });
      stats.push(r.stat);
      // the metrics on the cut picture; the game look from the faithful converter (pixelArt.ts), as in the game
      const { img, alpha } = cutBackground(await imgFromUrl(r.url, 256));
      const art = await loadArt(r.url);
      upd({ status: 'done', url: r.url, img: art.grid, m: measure(img, alpha), stats });
    } catch (e) {
      upd({ status: 'error', error: e instanceof Error ? e.message : String(e), stats });
    }
  }

  async function runAll() {
    setBusy(true);
    researched.current.clear(); // a new run looks the designs up again
    const jobs = list.flatMap((w) => vs.map((v) => () => one(w, v.k)));
    setCells((c) => {
      const n = { ...c };
      for (const w of list) for (const v of vs) n[key(w, v.k)] = { status: 'wait', stats: [] };
      return n;
    });
    // three at a time
    let i = 0;
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        while (i < jobs.length) await jobs[i++]();
      }),
    );
    setBusy(false);
  }

  const rate = (k: string, r: number) => setCells((c) => ({ ...c, [k]: { ...c[k], rating: c[k].rating === r ? undefined : r } }));

  // per version: how many pictures meet each goal, the mean rating, the cost
  const summary = vs.map((v) => {
    const done = list.map((w) => cells[key(w, v.k)]).filter((c): c is Cell => !!c && c.status === 'done' && !!c.m);
    const ok = (f: (m: StyleMetrics) => boolean) => `${done.filter((c) => f(c.m!)).length}/${done.length}`;
    const rated = done.filter((c) => c.rating);
    const cost = done.flatMap((c) => c.stats).reduce((a, s) => a + (s.cost ?? 0), 0);
    return {
      v,
      n: done.length,
      outline: ok((m) => m.outline <= GOALS.outline),
      dark: ok((m) => m.dark <= GOALS.dark),
      shadow: ok((m) => m.shadow <= GOALS.shadow),
      alpha: ok((m) => m.alpha),
      colours: done.length ? Math.round(done.reduce((a, c) => a + c.m!.colours, 0) / done.length) : 0,
      rating: rated.length ? (rated.reduce((a, c) => a + (c.rating ?? 0), 0) / rated.length).toFixed(1) : '–',
      cost,
    };
  });

  const goalTag = (val: number, goal: number, label: string) => (
    <span style={{ color: val <= goal ? '#4f7f6e' : '#b44', whiteSpace: 'nowrap' }}>
      {val <= goal ? '✓' : '✗'} {label} {pct(val)}
    </span>
  );

  return (
    <div>
      <div style={{ ...css.card, display: 'grid', gap: 14, marginBottom: 16 }}>
        <p style={{ ...css.small, margin: 0, fontSize: 13 }}>
          Prüft, ob die Hilfen das Ziel erreichen: kein Umriss, keine dunklen Farben, keine Schatten, niedlich und einfach. Jeder Wunsch wird in den gewählten Fassungen gemalt. Der Code <b>misst</b> jedes Bild nur (er ändert nichts); dazu kommt deine Note 1–5.
        </p>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          <label>
            <span style={css.label}>Wünsche, einer pro Zeile (höchstens 10)</span>
            <textarea style={{ ...css.input, minHeight: 130, resize: 'vertical' }} value={wishes} onChange={(e) => setWishes(e.target.value)} />
          </label>
          <div style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
            <label>
              <span style={css.label}>Bildmodell</span>
              <input style={{ ...css.input, ...css.mono }} value={model} spellCheck={false} onChange={(e) => setModel(e.target.value)} />
            </label>
            <label>
              <span style={css.label}>
                Text-Modell (liest den Wunsch, schreibt den Bild-Prompt)
                {textModel !== gameText && (
                  <button type="button" style={{ ...css.chip, marginLeft: 6, padding: '1px 8px' }} onClick={() => setTextModel(gameText)} title={gameText}>
                    wie im Spiel
                  </button>
                )}
              </span>
              <input list="st-text-models" style={{ ...css.input, ...css.mono }} value={textModel} spellCheck={false} onChange={(e) => setTextModel(e.target.value.trim())} />
              <datalist id="st-text-models">
                {[...new Set([gameText, 'google/gemini-2.5-flash-lite', 'google/gemini-2.5-flash'])].map((m) => (
                  <option key={m} value={m} />
                ))}
              </datalist>
              {looksLikeImageModel(textModel) && (
                <span style={{ ...css.small, color: '#b44', display: 'block', marginTop: 4 }}>Das ist ein Bildmodell – als Text-Modell teurer und unzuverlässiger (JSON-Antworten).</span>
              )}
            </label>
            <label>
              <span style={css.label}>Größe auf der Leiter (Spiel-Look)</span>
              <select style={css.input} value={slot} onChange={(e) => setSlot(e.target.value)}>
                {LADDER.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} · {s.h} px
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span style={css.label}>Farbtöne im Spiel-Look (ändert nur die Ansicht, kein neuer Aufruf)</span>
              <select style={css.input} value={tones} onChange={(e) => setTones(Number(e.target.value))}>
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t} Töne{t === 12 ? ' (Standard)' : ''}
                  </option>
                ))}
              </select>
            </label>
            <div style={{ display: 'grid', gap: 4 }}>
              <span style={css.label}>Fassungen</span>
              {VERSIONS.map((v) => (
                <label key={v.k} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
                  <input type="checkbox" checked={use[v.k]} onChange={(e) => setUse({ ...use, [v.k]: e.target.checked })} />
                  {v.name}
                </label>
              ))}
            </div>
            <label style={{ display: 'flex', gap: 6, alignItems: 'flex-start', fontSize: 13 }}>
              <input type="checkbox" checked={neutral} onChange={(e) => setNeutral(e.target.checked)} style={{ marginTop: 3 }} />
              <span>
                Bezüge auf Serien und Marken neutralisieren (fürs Spiel empfohlen)
                <span style={{ ...css.small, display: 'block' }}>Aus: „ship like in One Piece“ behält seine Erkennungsmerkmale, nur zum Testen.</span>
              </span>
            </label>
            <div style={{ display: 'grid', gap: 4, opacity: neutral ? 0.5 : 1 }}>
              <label style={{ display: 'flex', gap: 6, alignItems: 'flex-start', fontSize: 13 }}>
                <input type="checkbox" checked={lookup} disabled={neutral} onChange={(e) => setLookup(e.target.checked)} style={{ marginTop: 3 }} />
                <span>
                  Im Netz nachschlagen (nur wenn der Schalter oben aus ist)
                  <span style={{ ...css.small, display: 'block' }}>Ein Modell mit Websuche sucht die Merkmale des genannten Designs; sie gehen an den Prompt-Schreiber (Fassungen 2 und 3). Einmal pro Wunsch und Lauf.</span>
                </span>
              </label>
              <label>
                <span style={css.label}>Such-Modell (mit Websuche, z. B. perplexity/sonar oder ein „…:online“-Modell)</span>
                <input style={{ ...css.input, ...css.mono }} value={searchModel} disabled={neutral || !lookup} spellCheck={false} onChange={(e) => setSearchModel(e.target.value)} />
              </label>
            </div>
            <span style={css.small}>
              {transparent ? 'GPT-Image: echte Transparenz.' : 'Kein GPT-Image-Modell: Magenta-Hintergrund, der Code schneidet aus.'} Text-LLM für den Prompt: {textModel}.
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          <div>
            <span style={css.label}>Referenzbild (Fassung 3, für alle Objekte gleich, Spieler sehen es nie){refOwn ? ' · eigenes Bild' : ' · Standard (src/craft/image/ref.webp, auch im Spiel /1b)'}</span>
            {ref && <img src={ref} alt="Referenzbild" style={{ width: '100%', maxWidth: 360, borderRadius: 10, display: 'block', marginBottom: 8 }} />}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <label style={{ ...css.chip, display: 'inline-block' }}>
                Bild ersetzen …
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    try {
                      setRef(await replaceRef(f));
                      setRefOwn(true);
                      setMsg(`Referenzbild ersetzt: ${f.name}`);
                    } catch (err) {
                      setMsg(err instanceof Error ? err.message : String(err));
                    }
                  }}
                />
              </label>
              {refOwn && (
                <button
                  type="button"
                  style={css.chip}
                  onClick={() => {
                    resetRef();
                    setRefOwn(false);
                    setMsg('Standard-Referenzbild wiederhergestellt.');
                  }}
                >
                  Standard wiederherstellen
                </button>
              )}
            </div>
          </div>
          <div>
            <span style={css.label}>
              Stil-MD (Fassungen 2 und 3: geht im Hintergrund an das Text-LLM){style.trim() === DEFAULT_STYLE.trim() ? ' · Standard (src/craftlab/image-style.md)' : ' · geändert'}
            </span>
            <textarea style={{ ...css.input, ...css.mono, minHeight: 220, resize: 'vertical', fontSize: 12 }} value={style} spellCheck={false} onChange={(e) => setStyle(e.target.value)} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
              <select
                style={{ ...css.input, width: 'auto', fontSize: 12, padding: '4px 8px' }}
                value={GUIDES.find((g) => g.text.trim() === style.trim())?.name ?? ''}
                onChange={(e) => {
                  const g = GUIDES.find((x) => x.name === e.target.value);
                  if (g) (setStyle(g.text), setMsg(`Stil-MD: ${g.name}`));
                }}
              >
                <option value="" disabled>
                  eigene (hochgeladen oder bearbeitet)
                </option>
                {GUIDES.map((g) => (
                  <option key={g.name} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </select>
              <label style={{ ...css.chip, display: 'inline-block' }}>
                MD-Datei hochladen und ersetzen …
                <input
                  type="file"
                  accept=".md,.markdown,.txt,text/markdown,text/plain"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    const t = await f.text();
                    if (!t.trim()) return setMsg('Die Datei ist leer.');
                    setStyle(t);
                    setMsg(`Stil-MD ersetzt: ${f.name} (${t.length} Zeichen)`);
                  }}
                />
              </label>
              {style.trim() !== DEFAULT_STYLE.trim() && (
                <button type="button" style={css.chip} onClick={() => (setStyle(DEFAULT_STYLE), setMsg('Standard-Stil-MD wiederhergestellt.'))}>
                  Standard wiederherstellen
                </button>
              )}
            </div>
          </div>
        </div>
        {msg && <div style={css.small}>{msg}</div>}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" style={{ ...css.btn, opacity: busy || !list.length || !vs.length ? 0.6 : 1 }} disabled={busy || !list.length || !vs.length} onClick={() => void runAll()}>
            {busy ? 'Läuft …' : `Test starten · ${list.length * vs.length} Bilder`}
          </button>
          <span style={css.small}>Ziele: Umriss ≤ {pct(GOALS.outline)} der Kante dunkel · dunkle Pixel ≤ {pct(GOALS.dark)} · Schatten ≤ {pct(GOALS.shadow)}</span>
        </div>
      </div>

      {summary.some((s) => s.n) && (
        <div style={{ ...css.card, marginBottom: 16, overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 13, minWidth: 560 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#8a8273' }}>
                {['Fassung', 'Bilder', 'ohne Umriss', 'ohne Dunkles', 'ohne Schatten', 'transparent', 'Farben Ø', 'deine Note Ø', 'Kosten'].map((h) => (
                  <th key={h} style={{ padding: '4px 8px', fontWeight: 500 }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {summary.map((s) => (
                <tr key={s.v.k} style={{ borderTop: '1px solid #eee5d6' }}>
                  <td style={{ padding: '6px 8px', fontWeight: 600 }}>{s.v.name}</td>
                  <td style={{ padding: '6px 8px' }}>{s.n}</td>
                  <td style={{ padding: '6px 8px' }}>{s.outline}</td>
                  <td style={{ padding: '6px 8px' }}>{s.dark}</td>
                  <td style={{ padding: '6px 8px' }}>{s.shadow}</td>
                  <td style={{ padding: '6px 8px' }}>{s.alpha}</td>
                  <td style={{ padding: '6px 8px' }}>{s.colours}</td>
                  <td style={{ padding: '6px 8px' }}>{s.rating}</td>
                  <td style={{ padding: '6px 8px' }}>{s.cost ? `$${s.cost.toFixed(4)}` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {list.map((w) =>
        vs.some((v) => cells[key(w, v.k)]) ? (
          <section key={w} style={{ ...css.card, marginBottom: 16 }}>
            <b>„{w}“</b>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', marginTop: 8 }}>
              {vs.map((v) => {
                const k = key(w, v.k), c = cells[k];
                return (
                  <div key={v.k} style={{ border: '1px solid #eee5d6', borderRadius: 10, padding: 10, minWidth: 0 }}>
                    <div style={{ ...css.small, fontWeight: 600, marginBottom: 6 }}>{v.name}</div>
                    {c?.reference && neutral && <RefNote css={css} reference={c.reference} />}
                    {c?.research && (
                      <details style={{ marginBottom: 6 }}>
                        <summary style={{ ...css.small, color: '#4f7f6e' }}>
                          Nachgeschlagen: {c.research.reference ?? 'kein bestimmtes Design'} · {c.research.features.length} Merkmale{c.research.sources.length ? ` · ${c.research.sources.length} Quellen` : ''}
                        </summary>
                        <ul style={{ ...css.small, margin: '4px 0', paddingLeft: 18 }}>
                          {c.research.features.map((f) => (
                            <li key={f}>{f}</li>
                          ))}
                        </ul>
                        {c.research.sources.map((u) => (
                          <a key={u} href={u} target="_blank" rel="noreferrer" style={{ ...css.small, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {u}
                          </a>
                        ))}
                      </details>
                    )}
                    {!c || c.status === 'wait' ? (
                      <p style={css.small}>Wartet …</p>
                    ) : c.status === 'running' ? (
                      <p style={css.small}>Läuft …</p>
                    ) : c.status === 'error' ? (
                      <p style={{ color: '#b44', fontSize: 12, wordBreak: 'break-word' }}>Fehler: {c.error}</p>
                    ) : (
                      <>
                        <img
                          src={c.url}
                          alt=""
                          style={{ width: '100%', height: 200, objectFit: 'contain', borderRadius: 8, display: 'block', background: 'repeating-conic-gradient(#eee 0 25%, #fff 0 50%) 0 0 / 16px 16px' }}
                        />
                        {c.img && (
                          <div style={{ marginTop: 6 }}>
                            <Scene sprite={spriteOf(c.img)} withPalm={(LADDER.find((s) => s.name === slot)?.h ?? 0) >= 10} />
                          </div>
                        )}
                        {c.m && (
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12, marginTop: 6 }}>
                            {goalTag(c.m.outline, GOALS.outline, 'Umriss')}
                            {goalTag(c.m.dark, GOALS.dark, 'dunkel')}
                            {goalTag(c.m.shadow, GOALS.shadow, 'Schatten')}
                            <span style={css.small}>
                              {c.m.colours} Farben · {c.m.alpha ? 'transparent' : 'ausgeschnitten'}
                            </span>
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center', marginTop: 6 }}>
                          <span style={css.small}>Deine Note:</span>
                          {[1, 2, 3, 4, 5].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => rate(k, r)}
                              style={{ ...css.chip, padding: '2px 8px', ...(c.rating === r ? { background: '#c67b53', color: '#fff', borderColor: '#c67b53' } : {}) }}
                            >
                              {r}
                            </button>
                          ))}
                          <button type="button" style={{ ...css.chip, padding: '2px 8px', marginLeft: 'auto' }} onClick={() => void one(w, v.k)} title="Nur dieses Bild neu erzeugen">
                            ↻
                          </button>
                        </div>
                      </>
                    )}
                    {c?.prompt && (
                      <details style={{ marginTop: 6 }}>
                        <summary style={css.small}>Gesendeter Prompt</summary>
                        <pre style={{ ...css.mono, whiteSpace: 'pre-wrap', fontSize: 11 }}>{c.prompt}</pre>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ) : null,
      )}
    </div>
  );
}
