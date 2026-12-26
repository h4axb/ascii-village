// The small parts shared by the Case studies page and the Research summary.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { productColor } from './caseData';
import { fileBlobUrl } from './store';
import type { CaseStudy } from './types';
import { Icon } from './ui';

export const tint = (c?: string) => ({ '--cs-tint': c ?? 'var(--jr-soft)' }) as CSSProperties;

export function CompanyTag({ c }: { c: CaseStudy }) {
  return (
    <span className="cs-tag" style={tint(productColor(c.category))} data-tip={c.category || undefined}>
      {c.company || 'New company'}
    </span>
  );
}

export function Heart({ company, on, toggle }: { company: string; on: boolean; toggle: (company: string) => void }) {
  return (
    <button type="button" className="cs-heart" aria-pressed={on} aria-label={`Favorite ${company}`} onClick={() => toggle(company)}>
      <Icon name="heart" />
    </button>
  );
}

// a chip whose knob slides over and shows the check
export function Shortlist({ on, company, toggle }: { on: boolean; company: string; toggle: () => void }) {
  return (
    <button type="button" className="cs-switch" role="switch" aria-checked={on} aria-label={`Shortlist ${company}`} data-tip="Shortlist" onClick={toggle}>
      <i>
        <Icon name="check" />
      </i>
    </button>
  );
}

// a field that looks like text; stored when it is left
export function Field({ value, onSave, label, placeholder = '–', single, id, list, autoFocus }: { value: string; onSave: (v: string) => void; label: string; placeholder?: string; single?: boolean; id?: string; list?: string; autoFocus?: boolean }) {
  const [v, setV] = useState(value);
  const live = useRef({ v, onSave });
  live.current = { v, onSave };
  const stored = useRef(value); // so that leaving and then closing never stores twice
  useEffect(() => {
    stored.current = value;
    setV(value);
  }, [value]);
  const store = () => {
    const now = live.current.v.trim();
    if (now === stored.current) return;
    stored.current = now;
    live.current.onSave(now);
  };
  // closing the panel with Esc leaves no blur behind
  useEffect(() => () => store(), []);
  const props = { id, value: v, placeholder, 'aria-label': id ? undefined : label, autoFocus, className: 'cs-field', onBlur: store };
  return single ? <input {...props} list={list} onChange={(e) => setV(e.target.value)} /> : <textarea {...props} rows={1} onChange={(e) => setV(e.target.value)} />;
}

// screenshots are fetched with the password, once, and only when in view
const shots = new Map<string, Promise<string>>();
export const shotUrl = (id: string) => {
  let u = shots.get(id);
  if (!u) {
    u = fileBlobUrl(id);
    shots.set(id, u);
    u.catch(() => shots.delete(id));
  }
  return u;
};
export const dropShot = (id: string) => {
  void shots.get(id)?.then(URL.revokeObjectURL, () => undefined);
  shots.delete(id);
};
export function Shot({ file, onOpen }: { file: string; onOpen: (src: string) => void }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const el = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let gone = false;
    setSrc(null);
    setFailed(false);
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((x) => x.isIntersecting)) return;
        io.disconnect();
        shotUrl(file).then(
          (u) => !gone && setSrc(u),
          () => !gone && setFailed(true),
        );
      },
      { rootMargin: '200px' },
    );
    if (el.current) io.observe(el.current);
    return () => {
      gone = true;
      io.disconnect();
    };
  }, [file]);
  return (
    <button type="button" ref={el} className="cs-shot" aria-label="Open screenshot" disabled={!src} onClick={() => src && onOpen(src)}>
      {src ? <img src={src} alt="Screenshot" /> : failed ? <span className="jr-muted jr-small">not available</span> : null}
    </button>
  );
}

export function BigShot({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <button type="button" className="cs-big" aria-label="Close full size" autoFocus onClick={onClose}>
      <img src={src} alt="Screenshot, full size" />
    </button>
  );
}

// one tooltip for everything inside that carries data-tip
export function CaseRoot({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; up: boolean } | null>(null);
  const show = (t: EventTarget) => {
    const el = (t as Element).closest?.('[data-tip]');
    if (!el) return setTip(null);
    const r = el.getBoundingClientRect();
    const up = r.bottom + 60 > innerHeight;
    setTip({ text: el.getAttribute('data-tip')!, x: Math.max(8, Math.min(r.left, innerWidth - 258)), y: up ? r.top - 8 : r.bottom + 6, up });
  };
  return (
    <div className={`jr-cs jr-cs2 ${className}`} onPointerOver={(e) => e.pointerType === 'mouse' && show(e.target)} onPointerLeave={() => setTip(null)} onClick={() => setTip(null)} onFocus={(e) => e.target.matches(':focus-visible') && show(e.target)} onBlur={() => setTip(null)}>
      {children}
      {tip && (
        <span className="cs-tip" role="tooltip" style={{ left: tip.x, top: tip.y, transform: tip.up ? 'translateY(-100%)' : undefined }}>
          {tip.text}
        </span>
      )}
    </div>
  );
}
