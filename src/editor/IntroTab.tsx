// The world editor's Intro tab. The intro is ONE simulation: the cinematic
// (src/cinematic/), driven by one clock. Here it plays in a preview
// (/intro-player?embed=1 in an iframe): the whole intro, or one sequence
// picked from SHOT_LIST, frame by frame with a slider or like a video. Below:
// the stills (replaceable), the texts, the stylesheet, and — folded away —
// the old laptop/MYLL clips the game no longer plays.
import { useEffect, useMemo, useRef, useState } from 'react';
import { SHOT_LIST, T, FRAMES, CLOCK_DEFAULT, STAGE_W, STAGE_H } from '../cinematic/config';
import { EMAILS_DEFAULT, TOAST_DEFAULT, type Email } from '../cinematic/emails';
import { INTRO_DRAFT_KEY, INTRO_TEXT_SAVED, type IntroText } from '../cinematic/overrides';
import { seqLabel, type PlayerMsg, type PlayerState } from '../cinematic/IntroPlayer';
import cssOnDisk from '../cinematic/cinematic.css?raw';
import { DevIntroTab } from '../DevIntroTab';
import type { IntroNarrationTool } from '../devIntroNarration';

const FPS = 30;
// the stills' version, as saved (a replaced still bumps it)
let imageVersionNow = INTRO_TEXT_SAVED.imageVersion;
const FRAME = 1000 / FPS;
const fmt = (ms: number) => (ms / 1000).toFixed(2) + ' s';

// ---- the texts: the full set the editor shows (defaults + saved overrides) ----
interface TextDraft {
  title: string;
  toast: { from: string; text: string };
  clock: { time: string; date: string }[];
  emails: Email[];
}
const DEFAULTS: TextDraft = {
  title: 'Six months earlier',
  toast: { ...TOAST_DEFAULT },
  clock: CLOCK_DEFAULT.map(([time, date]) => ({ time, date })),
  emails: EMAILS_DEFAULT.map((e) => ({ ...e, body: [...e.body], sign: [...e.sign] })),
};
function fromSaved(o: IntroText): TextDraft {
  return {
    title: o.title ?? DEFAULTS.title,
    toast: { from: o.toast?.from ?? DEFAULTS.toast.from, text: o.toast?.text ?? DEFAULTS.toast.text },
    clock: DEFAULTS.clock.map((c, i) => ({ time: o.clock?.[i]?.time ?? c.time, date: o.clock?.[i]?.date ?? c.date })),
    emails: DEFAULTS.emails.map((e, i) => ({ ...e, ...(Object.fromEntries(Object.entries(o.emails?.[i] ?? {}).filter(([, v]) => v !== undefined)) as Partial<Email>) })),
  };
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
// only what differs from the hand-written defaults goes into the file
function toOverrides(d: TextDraft, imageVersion?: number): IntroText {
  const o: IntroText = {};
  if (d.title !== DEFAULTS.title) o.title = d.title;
  if (!same(d.toast, DEFAULTS.toast)) o.toast = d.toast;
  if (!same(d.clock, DEFAULTS.clock)) o.clock = d.clock.map((c, i) => (same(c, DEFAULTS.clock[i]) ? null : c));
  if (!same(d.emails, DEFAULTS.emails))
    o.emails = d.emails.map((e, i) => {
      const def = DEFAULTS.emails[i];
      const diff: Partial<Email> = {};
      (['from', 'subject', 'body', 'sign'] as const).forEach((k) => {
        if (!same(e[k], def[k])) (diff as Record<string, unknown>)[k] = e[k];
      });
      return Object.keys(diff).length ? diff : null;
    });
  if (imageVersion) o.imageVersion = imageVersion;
  return o;
}

export function IntroTab({ tool }: { tool: IntroNarrationTool }) {
  return (
    <div className="wed-intro">
      <CinematicEditor />
      <details className="wed-intro-sec wed-intro-old">
        <summary>Alte Clips (nicht verwendet)</summary>
        <div className="wed-hint">Der frühere Laptop-/MYLL-Prolog. Das Spiel spielt ihn nicht mehr ab, nur noch /intro-old.</div>
        <DevIntroTab tool={tool} />
      </details>
    </div>
  );
}

function CinematicEditor() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seq, setSeq] = useState<number>(-1); // -1: the whole intro
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [reload, setReload] = useState(0);
  const startT = useRef(0);
  const ready = useRef(false);
  const send = (m: PlayerMsg) => frameRef.current?.contentWindow?.postMessage(m, window.location.origin);
  const range = seq < 0 ? { a: 0, b: T.end } : { a: SHOT_LIST[seq].at, b: SHOT_LIST[seq].end };

  // the preview's clock comes back here
  useEffect(() => {
    const onMsg = (e: MessageEvent<PlayerState | { type: 'intro-ready' }>) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      if (e.data?.type === 'intro-state') {
        setT(e.data.t);
        setPlaying(e.data.playing);
      } else if (e.data?.type === 'intro-ready') {
        ready.current = true;
        pushState();
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  });
  // after a reload of the preview: the same sequence, speed and draft CSS again
  const cssDraft = useRef<string | null>(null);
  function pushState() {
    send({ type: 'intro-speed', v: speed });
    if (seq >= 0) send({ type: 'intro-range', a: range.a, b: range.b, loop });
    if (cssDraft.current !== null) send({ type: 'intro-css', css: cssDraft.current });
  }
  const pickSeq = (i: number) => {
    setSeq(i);
    if (i < 0) {
      send({ type: 'intro-range-clear' });
      send({ type: 'intro-seek', t: 0, play: false });
    } else {
      const s = SHOT_LIST[i];
      send({ type: 'intro-range', a: s.at, b: s.end, loop });
      send({ type: 'intro-seek', t: s.at, play: false });
    }
  };
  useEffect(() => {
    if (seq >= 0) send({ type: 'intro-range', a: range.a, b: range.b, loop });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop]);
  const seek = (v: number, play = false) => send({ type: 'intro-seek', t: Math.max(range.a, Math.min(range.b, v)), play });
  const step = (n: number) => seek(Math.round(t / FRAME + n) * FRAME);
  const togglePlay = () => {
    if (!playing && t >= range.b - 1) seek(range.a, true);
    else send({ type: 'intro-play', play: !playing });
  };
  const reloadPreview = () => {
    startT.current = t;
    ready.current = false;
    setReload((n) => n + 1);
  };
  const cur = [...SHOT_LIST].reverse().find((s) => t >= s.at) ?? SHOT_LIST[0];

  return (
    <div className="wed-cin">
      <div className="wed-intro-head">Intro-Cinematic · eine Simulation · {fmt(T.end)}</div>
      <div className="wed-cin-preview">
        <iframe
          key={reload}
          ref={frameRef}
          title="Intro-Vorschau"
          src={`/intro-player?embed=1&draft=1&t=${Math.round(startT.current)}`}
        />
      </div>
      {/* the whole intro, the sequences as segments; click one to pick it */}
      <div className="wed-cin-tl" role="group" aria-label="Sequenzen">
        {SHOT_LIST.map((s, i) => (
          <button
            key={s.id}
            className={'wed-cin-seg' + (i === seq ? ' on' : '') + (cur.id === s.id ? ' now' : '')}
            style={{ flexGrow: s.end - s.at }}
            title={`${seqLabel(s.id, s.label)} · ${fmt(s.at)}–${fmt(s.end)}`}
            onClick={() => pickSeq(i === seq ? -1 : i)}
          >
            <span>{seqLabel(s.id, s.label)}</span>
          </button>
        ))}
        <div className="wed-cin-head" style={{ left: `${(t / T.end) * 100}%` }} />
      </div>
      <div className="wed-cin-range">
        {seq < 0 ? (
          <>Ganzes Intro · 0–{fmt(T.end)}</>
        ) : (
          <>
            Sequenz „{seqLabel(SHOT_LIST[seq].id, SHOT_LIST[seq].label)}“ · {fmt(range.a)}–{fmt(range.b)} · Bild für Bild
          </>
        )}
      </div>
      <input
        className="wed-cin-slider"
        type="range"
        min={range.a}
        max={range.b}
        step={FRAME}
        value={Math.max(range.a, Math.min(range.b, t))}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label="Bild wählen"
      />
      <div className="wed-row wed-cin-ctrl">
        <button onClick={() => seek(range.a)} title="an den Anfang">
          ⏮
        </button>
        <button onClick={() => step(-1)} title="ein Bild zurück">
          ◀ 1 Bild
        </button>
        <button className="wed-save" onClick={togglePlay}>
          {playing ? '❚❚ Pause' : '▶ Abspielen'}
        </button>
        <button onClick={() => step(1)} title="ein Bild weiter">
          1 Bild ▶
        </button>
        <button onClick={() => seek(range.b)} title="ans Ende">
          ⏭
        </button>
        {seq >= 0 && (
          <button className={loop ? 'on' : ''} onClick={() => setLoop((l) => !l)} title="die Sequenz wiederholen">
            ↻ wiederholen
          </button>
        )}
        {[0.25, 0.5, 1].map((v) => (
          <button
            key={v}
            className={speed === v ? 'on' : ''}
            onClick={() => {
              setSpeed(v);
              send({ type: 'intro-speed', v });
            }}
          >
            {v}×
          </button>
        ))}
        <span className="wed-grow" />
        <span className="wed-cin-time">
          {fmt(t)} · Bild {Math.round(t / FRAME)}
        </span>
      </div>
      <div className="wed-cin-seqs">
        <button className={seq < 0 ? 'on' : ''} onClick={() => pickSeq(-1)}>
          Ganzes Intro <i>{fmt(T.end)}</i>
        </button>
        {SHOT_LIST.map((s, i) => (
          <button key={s.id} className={i === seq ? 'on' : ''} onClick={() => pickSeq(i)}>
            {seqLabel(s.id, s.label)} <i>{((s.end - s.at) / 1000).toFixed(1)} s</i>
          </button>
        ))}
      </div>
      <div className="wed-row">
        <button className="wed-save" onClick={() => window.open('/intro-player', '_blank')}>
          ⧉ Ganzes Intro im neuen Tab abspielen
        </button>
        <button onClick={reloadPreview} title="die Vorschau neu laden (an derselben Stelle)">
          ↻ Vorschau neu laden
        </button>
      </div>
      <ImagesSection onSaved={reloadPreview} />
      <TextsSection onDraft={reloadPreview} />
      <CssSection
        onDraft={(css) => {
          cssDraft.current = css;
          send({ type: 'intro-css', css: css ?? '' });
        }}
      />
    </div>
  );
}

// ---- the stills: replace one with a picture of your own ----------------------
function ImagesSection({ onSaved }: { onSaved(): void }) {
  const [status, setStatus] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [version, setVersion] = useState(INTRO_TEXT_SAVED.imageVersion ?? 0);
  const fileRef = useRef<HTMLInputElement>(null);
  const target = useRef(0);
  async function replace(file: File) {
    const name = `${String(target.current + 1).padStart(2, '0')}-shot.webp`;
    setStatus({ kind: 'info', text: `${file.name} → ${name} …` });
    try {
      // every still is 1672 × 643 (the laptop's place in it is measured in
      // those pixels): the picture is fitted to cover that, then saved as WebP
      const bmp = await createImageBitmap(file);
      const c = document.createElement('canvas');
      c.width = STAGE_W;
      c.height = STAGE_H;
      const k = Math.max(STAGE_W / bmp.width, STAGE_H / bmp.height);
      const w = bmp.width * k;
      const h = bmp.height * k;
      c.getContext('2d')!.drawImage(bmp, (STAGE_W - w) / 2, (STAGE_H - h) / 2, w, h);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.9));
      if (!blob) throw new Error('could not encode the picture');
      const res = await fetch(`/__dev/intro-image?name=${name}`, { method: 'POST', body: blob });
      if (!res.ok) throw new Error(await res.text());
      const r = (await res.json()) as { imageVersion: number };
      setVersion(r.imageVersion);
      imageVersionNow = r.imageVersion;
      const odd = Math.abs(bmp.width / bmp.height - STAGE_W / STAGE_H) > 0.02;
      setStatus({
        kind: 'ok',
        text: `Ersetzt: public/intro/cinematic/${name}${odd ? ` (auf ${STAGE_W} × ${STAGE_H} zugeschnitten)` : ''}. Der Laptop-Bildschirm sitzt an der gemessenen Stelle des alten Bildes.`,
      });
      onSaved();
    } catch (err) {
      setStatus({ kind: 'error', text: `Nicht ersetzt: ${String(err)}` });
    }
  }
  return (
    <details className="wed-intro-sec">
      <summary>Bilder ({FRAMES.length} Standbilder)</summary>
      <div className="wed-hint">PNG, JPG oder WebP. Wird auf {STAGE_W} × {STAGE_H} eingepasst und als WebP gespeichert; der alte Stand bleibt im Verlauf.</div>
      <div className="wed-cin-imgs">
        {FRAMES.map((f, i) => (
          <figure key={i}>
            <img src={f.src.replace(/\?.*$/, '') + (version ? `?v=${version}` : '')} alt={`Standbild ${i + 1}`} loading="lazy" />
            <figcaption>
              {i + 1} · {f.time}
              <button
                onClick={() => {
                  target.current = i;
                  fileRef.current?.click();
                }}
              >
                ersetzen
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) replace(f);
        }}
      />
      {status && <div className={'wed-status ' + status.kind}>{status.text}</div>}
    </details>
  );
}

// ---- the texts ---------------------------------------------------------------
function TextsSection({ onDraft }: { onDraft(): void }) {
  const [saved, setSaved] = useState<TextDraft>(() => fromSaved(INTRO_TEXT_SAVED));
  const [d, setD] = useState<TextDraft>(saved);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const dirty = !same(d, saved);
  // the preview reads the draft (overrides.ts, ?draft=1), shortly after typing stops
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      try {
        localStorage.removeItem(INTRO_DRAFT_KEY);
      } catch {
        /* nothing kept */
      }
      return;
    }
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(INTRO_DRAFT_KEY, JSON.stringify(toOverrides(d, imageVersionNow)));
      } catch {
        /* no preview of the draft */
      }
      onDraft();
    }, 700);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);
  const setMail = (i: number, patch: Partial<Email>) => setD((x) => ({ ...x, emails: x.emails.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
  async function save() {
    try {
      const body = toOverrides(d);
      const res = await fetch('/__dev/save-intro-text', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(await res.text());
      setSaved(d);
      setStatus({ kind: 'ok', text: 'Gespeichert: src/data/introCinematic.json (im Verlauf abgelegt). Das Spiel zeigt die Texte nach dem Neuladen.' });
    } catch (err) {
      setStatus({ kind: 'error', text: `Nicht gespeichert: ${String(err)}` });
    }
  }
  const lines = (v: string[]) => v.join('\n');
  const unlines = (v: string) => v.split('\n');
  return (
    <details className="wed-intro-sec">
      <summary>
        Texte {dirty && <span className="wed-dirty" title="ungespeichert" />}
      </summary>
      <div className="wed-hint">
        Die Vorschau zeigt Änderungen nach kurzer Pause. In den Mails: <code>*Wörter*</code> = sanft markiert, <code>[Wörter]</code> = Schlüsselwort, das in Buchstaben zerfällt (nur in
        der letzten Mail).
      </div>
      <label className="wed-field wed-cin-field">
        <span>Titel</span>
        <input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
      </label>
      <div className="wed-cin-pair">
        <label className="wed-field wed-cin-field">
          <span>Hinweis: von</span>
          <input value={d.toast.from} onChange={(e) => setD({ ...d, toast: { ...d.toast, from: e.target.value } })} />
        </label>
        <label className="wed-field wed-cin-field">
          <span>Hinweis: Text</span>
          <input value={d.toast.text} onChange={(e) => setD({ ...d, toast: { ...d.toast, text: e.target.value } })} />
        </label>
      </div>
      <details className="wed-cin-sub">
        <summary>Uhr auf dem Laptop (je Standbild)</summary>
        {d.clock.map((c, i) => (
          <div key={i} className="wed-cin-pair">
            <span className="wed-dim">{i + 1}</span>
            <input value={c.time} onChange={(e) => setD({ ...d, clock: d.clock.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)) })} />
            <input value={c.date} onChange={(e) => setD({ ...d, clock: d.clock.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)) })} />
          </div>
        ))}
      </details>
      {d.emails.map((e, i) => (
        <details key={i} className="wed-cin-sub">
          <summary>
            Mail {i + 1} · {e.from}
          </summary>
          <label className="wed-field wed-cin-field">
            <span>von</span>
            <input value={e.from} onChange={(ev) => setMail(i, { from: ev.target.value })} />
          </label>
          <label className="wed-field wed-cin-field">
            <span>Betreff</span>
            <input value={e.subject} onChange={(ev) => setMail(i, { subject: ev.target.value })} />
          </label>
          <label className="wed-field wed-cin-field">
            <span>Text (ein Absatz pro Zeile)</span>
            <textarea rows={5} value={lines(e.body)} onChange={(ev) => setMail(i, { body: unlines(ev.target.value) })} />
          </label>
          <label className="wed-field wed-cin-field">
            <span>Gruß (eine Zeile pro Zeile)</span>
            <textarea rows={2} value={lines(e.sign)} onChange={(ev) => setMail(i, { sign: unlines(ev.target.value) })} />
          </label>
        </details>
      ))}
      <div className="wed-row wed-theme-foot">
        <button className="wed-save" onClick={save} disabled={!dirty}>
          Texte speichern
        </button>
        <button onClick={() => setD(saved)} disabled={!dirty}>
          zurücksetzen
        </button>
        <button onClick={() => setD(DEFAULTS)} disabled={same(d, DEFAULTS)} title="die ursprünglichen Texte aus dem Code">
          Originaltexte
        </button>
      </div>
      {status && <div className={'wed-status ' + status.kind}>{status.text}</div>}
    </details>
  );
}

// ---- the stylesheet ---------------------------------------------------------
function CssSection({ onDraft }: { onDraft(css: string | null): void }) {
  const [saved, setSaved] = useState(cssOnDisk);
  const [css, setCss] = useState(cssOnDisk);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const dirty = css !== saved;
  const lineCount = useMemo(() => css.split('\n').length, [css]);
  useEffect(() => {
    const id = window.setTimeout(() => onDraft(dirty ? css : null), 300);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [css]);
  async function save() {
    try {
      const res = await fetch('/__dev/save-intro-css', { method: 'POST', headers: { 'Content-Type': 'text/css' }, body: css });
      if (!res.ok) throw new Error(await res.text());
      setSaved(css);
      onDraft(null);
      setStatus({ kind: 'ok', text: 'Gespeichert: src/cinematic/cinematic.css (im Verlauf abgelegt).' });
    } catch (err) {
      setStatus({ kind: 'error', text: `Nicht gespeichert: ${String(err)}` });
    }
  }
  return (
    <details className="wed-intro-sec">
      <summary>
        CSS · cinematic.css {dirty && <span className="wed-dirty" title="ungespeichert" />}
      </summary>
      <div className="wed-hint">Wirkt sofort in der Vorschau (als Ebene über dem gespeicherten Stand). Speichern schreibt die Datei; das Spiel übernimmt sie direkt.</div>
      <textarea
        className="wed-cin-css"
        spellCheck={false}
        value={css}
        onChange={(e) => setCss(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation(); // the editor's keys (Del, arrows, WASD) stay out of the text
          if (e.key === 'Tab') {
            e.preventDefault();
            const el = e.currentTarget;
            const a = el.selectionStart;
            setCss(css.slice(0, a) + '  ' + css.slice(el.selectionEnd));
            requestAnimationFrame(() => el.setSelectionRange(a + 2, a + 2));
          }
        }}
        rows={18}
      />
      <div className="wed-row wed-theme-foot">
        <button className="wed-save" onClick={save} disabled={!dirty}>
          CSS speichern
        </button>
        <button onClick={() => setCss(saved)} disabled={!dirty}>
          zurücksetzen
        </button>
        <span className="wed-dim">{lineCount} Zeilen</span>
      </div>
      {status && <div className={'wed-status ' + status.kind}>{status.text}</div>}
    </details>
  );
}
