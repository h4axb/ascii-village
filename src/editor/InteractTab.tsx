// ---------------------------------------------------------------------------
// The world editor's Interact tab: the interaction outline and F badge
// (src/interactLook.ts). Global values on top; below, the gallery (drawn by
// App.tsx with the game's own renderer: every interactable asset with its
// outline, shadow and F). Drag an F to nudge it for that asset; pick an asset
// for its outline / shadow overrides. "save" writes
// src/data/interactLook.json (dev server), which the game reads.
// ---------------------------------------------------------------------------
import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { iaDirty, iaForSave, iaItem, iaLook, iaMarkSaved, iaRevert, iaRevision, onIaLook, resetIaItem, setIaGlobal, setIaItem, type IaGlobal } from '../interactLook';

const SLIDERS: { key: keyof IaGlobal; label: string; min: number; max: number; step: number }[] = [
  { key: 'fY', label: 'F height above', min: 0, max: 40, step: 0.5 },
  { key: 'fRing', label: 'F ring', min: 0, max: 8, step: 0.1 },
  { key: 'fScale', label: 'F size', min: 0.4, max: 2.5, step: 0.05 },
  { key: 'outline', label: 'outline thickness', min: 0.5, max: 8, step: 0.1 },
  { key: 'objShadow', label: 'object shadow', min: 0, max: 6, step: 0.1 },
];

export function InteractTab({ gallery }: { gallery?: (sel: string | null, onSel: (id: string) => void) => ReactNode }) {
  useSyncExternalStore(onIaLook, iaRevision);
  const g = iaLook().global;
  const [sel, setSel] = useState<string | null>(null);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const it = sel ? iaItem(sel) : null;
  const own = sel ? (iaLook().items[sel] ?? {}) : {};

  async function save() {
    setStatus(null);
    try {
      const res = await fetch('/__dev/save-interact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: iaForSave() });
      if (!res.ok) throw new Error(await res.text());
      iaMarkSaved();
      setStatus({ kind: 'ok', text: 'Saved src/data/interactLook.json (the game uses it).' });
    } catch (err) {
      setStatus({ kind: 'error', text: `Not saved: ${String(err)}` });
    }
  }
  async function copy() {
    await navigator.clipboard?.writeText(iaForSave());
    setStatus({ kind: 'ok', text: 'JSON copied.' });
  }
  const slider = (label: string, v: number, min: number, max: number, step: number, set: (n: number) => void, key?: string) => (
    <label key={key ?? label} className="wed-theme-slider">
      <span>
        {label} <span className="wed-dim">{v.toFixed(1)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(ev) => set(Number(ev.target.value))} />
    </label>
  );

  return (
    <div className="wed-ia">
      <details open>
        <summary>Global</summary>
        {SLIDERS.map((s) => slider(s.label, g[s.key] as number, s.min, s.max, s.step, (n) => setIaGlobal({ [s.key]: n }), s.key))}
        <label className="wed-theme-slider">
          <span>outline colour</span>
          <input type="color" value={g.color} onChange={(ev) => setIaGlobal({ color: ev.target.value })} />
        </label>
      </details>
      <div className="wed-dim">Drag an F to nudge it for that asset; click an asset for its own values.</div>
      {gallery?.(sel, setSel)}
      {sel && it && (
        <div className="wed-ia-item">
          <b>{sel}</b>
          {slider(`outline${own.outline == null ? ' (global)' : ''}`, it.outline, 0.5, 8, 0.1, (n) => setIaItem(sel, { outline: n }))}
          {slider(`object shadow${own.objShadow == null ? ' (global)' : ''}`, it.objShadow, 0, 6, 0.1, (n) => setIaItem(sel, { objShadow: n }))}
          {it.region &&
            (['x', 'y', 'w', 'h'] as const).map((k, i) =>
              slider(`door ${k}`, it.region![i], 0, 120, 1, (n) => {
                const r = [...it.region!] as [number, number, number, number];
                r[i] = n;
                setIaItem(sel, { region: r });
              }, k),
            )}
          <div className="wed-row">
            F offset {it.fOff.map((n) => n.toFixed(1)).join(', ')}
            <button onClick={() => resetIaItem(sel)} disabled={!Object.keys(own).filter((k) => k !== 'region').length}>
              reset
            </button>
          </div>
        </div>
      )}
      <div className="wed-row wed-theme-foot">
        <button className="wed-save" onClick={save} disabled={!iaDirty()}>
          save
        </button>
        <button onClick={copy}>copy JSON</button>
        <button onClick={iaRevert} disabled={!iaDirty()}>
          revert
        </button>
        {iaDirty() && <span className="wed-dim">unsaved changes</span>}
      </div>
      {status && <div className={'wed-status ' + status.kind}>{status.text}</div>}
    </div>
  );
}
