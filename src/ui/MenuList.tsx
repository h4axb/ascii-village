// Rows of a menu panel (Settings): icon, name, a line saying what it does.
// One row is always the picked one; mouse, arrows and Enter move and use it.
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface MenuRow {
  name: string;
  sub?: ReactNode;
  icon?: ReactNode;
  opens?: boolean; // leads to a page of its own: a chevron on the right
  go: () => void;
}

export function MenuList({ rows }: { rows: readonly MenuRow[] }) {
  const [sel, setSel] = useState(0);
  const onKey = useRef<(e: KeyboardEvent) => void>(() => {});
  onKey.current = (e) => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === 'ArrowDown') setSel((sel + 1) % rows.length);
    else if (e.key === 'ArrowUp') setSel((sel + rows.length - 1) % rows.length);
    else if (e.key === 'Enter' && !e.repeat) rows[sel]?.go();
    else return;
    e.preventDefault();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  return (
    <div className="ds-options ds-menu" role="listbox">
      {rows.map((r, i) => (
        <button
          key={i}
          role="option"
          aria-selected={i === sel}
          className={'ds-option ds-menu-row' + (i === sel ? ' sel' : '')}
          onMouseEnter={() => setSel(i)}
          onFocus={() => setSel(i)}
          onClick={r.go}
        >
          <span className="ds-menu-icon">{r.icon}</span>
          <span className="ds-menu-text">
            <span className="ds-menu-name">{r.name}</span>
            {r.sub && <span className="ds-menu-sub">{r.sub}</span>}
          </span>
          {r.opens && (
            <svg className="ds-menu-chev" viewBox="0 0 12 18" aria-hidden>
              <path d="M2.5 2.5 9.5 9l-7 6.5" />
            </svg>
          )}
        </button>
      ))}
    </div>
  );
}
