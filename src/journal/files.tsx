// Files (/journal/log/files), a sub page of the Project Log: every file kept in
// the journal in one place, grouped by the month it was added. Each file says
// where it is used (an entry, a task, the Overview, a method's figure); a click
// on that opens it there. It only reads: no entry or file is changed here.
import { useEffect, useMemo, useState } from 'react';
import { PageHead } from './pages';
import { fileBlobUrl, type JournalStore } from './store';
import type { FileMeta } from './types';
import { Icon } from './ui';

type Kind = 'image' | 'pdf' | 'figure' | 'other';
interface Origin {
  label: string;
  sub?: string;
  open?: () => void;
}
interface Item {
  meta: FileMeta;
  origins: Origin[];
  kind: Kind;
}
const KINDS: { id: Kind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'image', label: 'Images' },
  { id: 'pdf', label: 'PDFs' },
  { id: 'figure', label: 'Figures' },
  { id: 'other', label: 'Other' },
];
const VIEW_KEY = 'jr-files-view';

const fmtSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const extOf = (m: FileMeta) => (m.name.includes('.') ? m.name.split('.').pop()!.toUpperCase() : m.type.split('/').pop()?.toUpperCase() ?? 'FILE');
const monthOf = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

// an image's preview, fetched with the password only when it is close to the view
function Thumb({ meta }: { meta: FileMeta }) {
  const image = /^image\//.test(meta.type);
  const [url, setUrl] = useState<string | null>(null);
  const [el, setEl] = useState<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!image || !el) return;
    let u: string | null = null;
    let gone = false;
    const io = new IntersectionObserver(
      (es) => {
        if (!es.some((x) => x.isIntersecting)) return;
        io.disconnect();
        void fileBlobUrl(meta.id)
          .then((x) => (gone ? URL.revokeObjectURL(x) : setUrl((u = x))))
          .catch(() => undefined);
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => {
      gone = true;
      io.disconnect();
      if (u) URL.revokeObjectURL(u);
    };
  }, [meta.id, image, el]);
  return (
    <span ref={setEl} className="jr-fl-thumb">
      {url ? <img src={url} alt="" /> : <span className="jr-fl-ext">{extOf(meta)}</span>}
    </span>
  );
}

async function openFile(meta: FileMeta) {
  const u = await fileBlobUrl(meta.id);
  const a = document.createElement('a');
  a.href = u;
  a.target = '_blank';
  a.rel = 'noreferrer';
  if (!/^image\/|pdf$/.test(meta.type)) a.download = meta.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 60_000);
}

export function FilesPage({ store, openEntry, go }: { store: JournalStore; openEntry: (id: string, task?: string) => void; go: (path: string, search?: string) => void }) {
  const d = store.docs;
  const items = useMemo(() => {
    const by = new Map<string, Origin[]>();
    const add = (id: string, o: Origin) => (by.get(id) ?? by.set(id, []).get(id)!).push(o);
    const figures = new Set<string>();
    for (const e of Object.values(d.entries)) {
      for (const f of e.files ?? []) add(f, { label: e.title || 'Untitled entry', open: () => openEntry(e.id) });
      for (const t of e.tasks ?? []) for (const f of t.files ?? []) add(f, { label: e.title || 'Untitled entry', sub: t.title || 'Untitled task', open: () => openEntry(e.id, t.id) });
    }
    for (const s of Object.values(d.overview)) for (const f of s.files ?? []) add(f, { label: 'Overview', sub: s.title, open: () => go('/journal') });
    for (const m of Object.values(d.methods))
      for (const fg of m.figures ?? []) {
        figures.add(fg.file);
        add(fg.file, { label: m.name || 'Method', sub: fg.title ? `Figure · ${fg.title}` : 'Figure' });
      }
    for (const c of Object.values(d.cases)) for (const i of c.insights) for (const p of i.points) if (p.file) add(p.file, { label: c.company || 'Case study', sub: 'Case study', open: () => go('/journal/case-studies', `?case=${encodeURIComponent(c.id)}`) });
    const out: Item[] = Object.values(d.files).map((meta) => ({
      meta,
      origins: by.get(meta.id) ?? [],
      kind: figures.has(meta.id) ? 'figure' : /^image\//.test(meta.type) ? 'image' : /pdf$/.test(meta.type) ? 'pdf' : 'other',
    }));
    return out.sort((a, b) => b.meta.created - a.meta.created);
  }, [d.entries, d.overview, d.methods, d.cases, d.files, openEntry, go]);

  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [q, setQ] = useState('');
  const [view, setView] = useState<'grid' | 'list'>(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });
  const pickView = (v: 'grid' | 'list') => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* the choice just isn't remembered */
    }
  };
  const count = (k: Kind | 'all') => (k === 'all' ? items.length : items.filter((x) => x.kind === k).length);
  const needle = q.trim().toLowerCase();
  const list = items.filter((x) => (kind === 'all' || x.kind === kind) && (!needle || `${x.meta.name} ${x.origins.map((o) => `${o.label} ${o.sub ?? ''}`).join(' ')}`.toLowerCase().includes(needle)));
  const months: { m: string; items: Item[] }[] = [];
  for (const x of list) {
    const m = monthOf(x.meta.created);
    if (months[months.length - 1]?.m !== m) months.push({ m, items: [] });
    months[months.length - 1].items.push(x);
  }

  const where = (x: Item) =>
    x.origins.length ? (
      <span className="jr-fl-origins">
        {x.origins.slice(0, 2).map((o, i) =>
          o.open ? (
            <button key={i} type="button" className="jr-fl-origin" onClick={o.open} title={`Open ${o.label}${o.sub ? ` · ${o.sub}` : ''}`}>
              <Icon name="note" />
              <span>
                {o.label}
                {o.sub && <em> · {o.sub}</em>}
              </span>
            </button>
          ) : (
            <span key={i} className="jr-fl-origin is-static">
              <Icon name="book" />
              <span>
                {o.label}
                {o.sub && <em> · {o.sub}</em>}
              </span>
            </span>
          ),
        )}
        {x.origins.length > 2 && <span className="jr-muted jr-small">+{x.origins.length - 2} more</span>}
      </span>
    ) : (
      <span className="jr-fl-origins jr-muted jr-small">Not used anywhere</span>
    );

  return (
    <div className="jr-log jr-fl">
      <PageHead
        store={store}
        id="files"
        actions={
          <span className="jr-seg" role="radiogroup" aria-label="View">
            <button type="button" role="radio" aria-checked={view === 'grid'} className={view === 'grid' ? 'is-on' : ''} onClick={() => pickView('grid')}>
              <Icon name="grid" /> Grid
            </button>
            <button type="button" role="radio" aria-checked={view === 'list'} className={view === 'list' ? 'is-on' : ''} onClick={() => pickView('list')}>
              <Icon name="list" /> List
            </button>
          </span>
        }
      />
      <div className="jr-coach-bar">
        <div className="jr-chips" role="group" aria-label="File type">
          {KINDS.filter((k) => k.id === 'all' || count(k.id) > 0).map((k) => (
            <button key={k.id} type="button" className={`jr-chip${kind === k.id ? ' is-on' : ''}`} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>
              {k.label} <span className="jr-fl-n">{count(k.id)}</span>
            </button>
          ))}
        </div>
        <label className="jr-search">
          <Icon name="search" />
          <input type="search" value={q} placeholder="Search files …" aria-label="Search files" onChange={(x) => setQ(x.target.value)} />
        </label>
      </div>
      {!list.length ? (
        <p className="jr-muted">{items.length ? 'No file matches.' : 'No files yet. Files added to an entry, a task or the Overview show up here.'}</p>
      ) : (
        months.map(({ m, items: xs }) => (
          <section key={m} className="jr-fl-month" aria-label={m}>
            <h2 className="jr-fl-mhead">
              {m}
              <span className="jr-muted jr-small">
                {xs.length} {xs.length === 1 ? 'file' : 'files'} · {fmtSize(xs.reduce((n, x) => n + x.meta.size, 0))}
              </span>
            </h2>
            {view === 'grid' ? (
              <ul className="jr-fl-grid">
                {xs.map((x) => (
                  <li key={x.meta.id} className="jr-fl-card">
                    <button type="button" className="jr-fl-open" onClick={() => void openFile(x.meta).catch(() => undefined)} title={`Open ${x.meta.name}`}>
                      <Thumb meta={x.meta} />
                      <span className="jr-fl-name">{x.meta.name}</span>
                      <span className="jr-muted jr-small">
                        {x.kind === 'figure' ? 'Figure' : extOf(x.meta)} · {fmtSize(x.meta.size)}
                      </span>
                    </button>
                    {where(x)}
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="jr-fl-list">
                {xs.map((x) => (
                  <li key={x.meta.id} className="jr-fl-row">
                    <button type="button" className="jr-fl-open" onClick={() => void openFile(x.meta).catch(() => undefined)} title={`Open ${x.meta.name}`}>
                      <Thumb meta={x.meta} />
                      <span className="jr-fl-name">{x.meta.name}</span>
                      <span className="jr-muted jr-small">
                        {x.kind === 'figure' ? 'Figure' : extOf(x.meta)} · {fmtSize(x.meta.size)} · {new Date(x.meta.created).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                      </span>
                    </button>
                    {where(x)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))
      )}
    </div>
  );
}
