// One case study beside the table: its insights, each a category with points
// (a screenshot and/or link, one sentence, strength or weakness) and the
// takeaway. The plus opens the form for a point; a pasted screenshot or link
// opens it filled in.
import { useEffect, useRef, useState } from 'react';
import { KINDS, PRODUCT_CATEGORIES, blankInsight, hostOf, insightsOf, isFilled, newId, shortUrl, titleOf, toUrl, type Cases } from './caseData';
import { BigShot, CompanyTag, Field, Heart, Shortlist, Shot, shotUrl } from './caseParts';
import { CategorySelect, removeShot, withoutPoint } from './cases';
import type { JournalStore } from './store';
import type { CasePoint, CaseStudy } from './types';
import { Icon } from './ui';

interface Draft {
  insight: string;
  id: string | null; // the point being edited; null: a new one
  kind: CasePoint['kind'];
  text: string;
  url: string;
  file?: string; // the stored screenshot
  added?: { file: File; src: string }; // a new one, uploaded on saving
}
const hasContent = (d: Draft) => !!(d.text.trim() || d.url.trim() || d.file || d.added);

export function CasePanel({ store, cases, c, onClose }: { store: JournalStore; cases: Cases; c: CaseStudy; onClose: () => void }) {
  const [details, setDetails] = useState(!c.title || !c.url);
  const [draft, setDraftState] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [badUrl, setBadUrl] = useState(false);
  const [big, setBig] = useState<string | null>(null);
  const [over, setOver] = useState('');
  const live = useRef(draft); // the draft as it is right now, for paste and close
  const setDraft = (d: Draft | null) => {
    if (live.current?.added && live.current.added !== d?.added) URL.revokeObjectURL(live.current.added.src);
    live.current = d;
    setDraftState(d);
    setBadUrl(false);
    setError('');
  };
  const insights = insightsOf(c);
  const title = titleOf(c);
  const url = toUrl(c.url);
  const set = (change: (x: CaseStudy) => CaseStudy) => void cases.update(c.id, change).catch(() => undefined);

  const start = (insight: string, p?: CasePoint) => setDraft(p ? { insight, id: p.id, kind: p.kind, text: p.text, url: p.url ?? '', file: p.file } : { insight, id: null, kind: 'strength', text: '', url: '' });

  // stores the open form; false: something is wrong and it stays open
  const commit = async (): Promise<boolean> => {
    const d = live.current;
    if (!d) return true;
    if (busy) return false;
    if (!hasContent(d)) {
      if (!d.id) setDraft(null);
      return !d.id;
    }
    const link = toUrl(d.url);
    if (d.url.trim() && !link) {
      setBadUrl(true);
      return false;
    }
    setBusy(true);
    try {
      let file = d.file;
      if (d.added) {
        // a pasted image is always called image.png: named after the company instead
        const f = d.added.file;
        file = (await store.upload(/^image\.\w+$/i.test(f.name) && c.company ? new File([f], `${c.company}.${f.name.split('.').pop()}`, { type: f.type }) : f)).id;
      }
      const before = insights.flatMap((i) => i.points).find((p) => p.id === d.id)?.file;
      const p: CasePoint = { id: d.id ?? newId(), kind: d.kind, text: d.text.trim(), ...(file ? { file } : {}), ...(link ? { url: link } : {}) };
      setDraft(null);
      await cases.updateInsight(c.id, d.insight, (i) => ({ ...i, points: d.id ? i.points.map((x) => (x.id === d.id ? p : x)) : [p, ...i.points] }));
      if (before && before !== file) removeShot(store, before);
      return true;
    } catch (e) {
      setError(`Not saved: ${String((e as Error).message)}`);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const remove = (d: Draft) => {
    if (d.file && !confirm('Delete this point and its screenshot?')) return;
    setDraft(null);
    cases.updateInsight(c.id, d.insight, (i) => withoutPoint(i, d.id!)).then(
      () => removeShot(store, d.file),
      () => undefined,
    );
  };
  const close = async () => {
    if (!(await commit())) return;
    // insights added but left empty are not kept
    const cur = cases.get(c.id);
    if (cur && cur.insights.length > 1 && cur.insights.some((i) => !isFilled(i))) set((x) => ({ ...x, insights: x.insights.filter(isFilled) }));
    onClose();
  };

  // several at once: the first goes into the form, the others become points of their own
  const addShots = async (files: Iterable<File>, insight: string) => {
    const [first, ...more] = [...files].filter((f) => f.type.startsWith('image/'));
    if (!first) return;
    if (!live.current) start(insight);
    const d = live.current!;
    setDraft({ ...d, added: { file: first, src: URL.createObjectURL(first) } });
    try {
      for (const f of more) {
        const { id } = await store.upload(f);
        await cases.updateInsight(c.id, d.insight, (i) => ({ ...i, points: [...i.points, { id: newId(), kind: d.kind, text: '', file: id }] }));
      }
    } catch (e) {
      setError(`Not saved: ${String((e as Error).message)}`);
    }
  };

  const panel = useRef<HTMLElement>(null);
  const near = () => document.activeElement?.closest('[data-insight]')?.getAttribute('data-insight') ?? insights[insights.length - 1].id;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (big) setBig(null);
      else if (live.current) !busy && setDraft(null);
      else void close();
    }
    if (e.key === 'Tab' && panel.current && !big) {
      const f = [...panel.current.querySelectorAll<HTMLElement>('button:not(:disabled), a, input, textarea, select')];
      const out = !panel.current.contains(document.activeElement);
      if (out || document.activeElement === (e.shiftKey ? f[0] : f[f.length - 1])) {
        e.preventDefault();
        f[e.shiftKey ? f.length - 1 : 0].focus();
      }
    }
  };
  const onPaste = (e: ClipboardEvent) => {
    if (busy) return;
    const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
    if (files.length) {
      e.preventDefault();
      void addShots(files, near());
      return;
    }
    const link = toUrl(e.clipboardData?.getData('text') ?? '');
    if (!link || (e.target as Element).matches('input, textarea')) return;
    e.preventDefault();
    if (!live.current) start(near());
    setDraft({ ...live.current!, url: link });
  };
  const handlers = useRef({ onKey, onPaste });
  handlers.current = { onKey, onPaste };
  useEffect(() => {
    const key = (e: KeyboardEvent) => handlers.current.onKey(e);
    const paste = (e: ClipboardEvent) => handlers.current.onPaste(e);
    const back = document.activeElement as HTMLElement | null;
    window.addEventListener('keydown', key);
    document.addEventListener('paste', paste);
    document.body.classList.add('jr-noscroll');
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    return () => {
      window.removeEventListener('keydown', key);
      document.removeEventListener('paste', paste);
      document.body.classList.remove('jr-noscroll');
      back?.focus({ preventScroll: true });
    };
  }, []);

  const companies = [...new Set(cases.list.map((x) => x.company).filter(Boolean))];
  // a known company brings its category along
  const setCompany = (company: string) =>
    set((x) => ({ ...x, company, category: cases.list.find((y) => y.id !== x.id && y.category && y.company.toLowerCase() === company.toLowerCase())?.category ?? x.category }));

  return (
    <>
      <div className="jr-drawer-scrim" onClick={() => void close()} />
      <aside className="jr-drawer cs-panel" role="dialog" aria-modal="true" aria-label={`Case study: ${c.company || 'new'}`} tabIndex={-1} ref={panel}>
        <header className="cs-phead">
          <div className="cs-ptop">
            <span className="cs-company">
              {c.company && <Heart company={c.company} on={cases.favorites.includes(c.company)} toggle={cases.toggleFavorite} />}
              <CompanyTag c={c} />
            </span>
            <Shortlist on={c.shortlist} company={c.company} toggle={() => set((x) => ({ ...x, shortlist: !x.shortlist }))} />
            <button type="button" className="cs-icon" aria-label="Close" onClick={() => void close()}>
              <Icon name="x" />
            </button>
          </div>
          <h2>{title.text || 'New case study'}</h2>
          <div className="cs-purl">
            {url && (
              <a className="cs-link" href={url} target="_blank" rel="noopener noreferrer">
                {hostOf(url)} ↗
              </a>
            )}
            <button type="button" className="cs-icon cs-arrow" aria-label="Details" data-tip="Details" aria-expanded={details} onClick={() => setDetails(!details)}>
              <Icon name="down" />
            </button>
          </div>
        </header>
        <div className="cs-pbody">
          {details && (
            <section className="cs-details">
              <label htmlFor="cs-url">URL</label>
              <Field single id="cs-url" label="URL" value={c.url} autoFocus={!c.url} onSave={(v) => set((x) => ({ ...x, url: toUrl(v) || v }))} />
              <label htmlFor="cs-name">Case Study</label>
              <Field id="cs-name" label="Case Study" value={c.title} onSave={(v) => set((x) => ({ ...x, title: v }))} />
              <label htmlFor="cs-company">Company</label>
              <Field single id="cs-company" label="Company" value={c.company} list="cs-companies" onSave={setCompany} />
              <datalist id="cs-companies">
                {companies.map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
              <label htmlFor="cs-product">Product Category</label>
              <select id="cs-product" className="cs-select" value={c.category} onChange={(e) => set((x) => ({ ...x, category: e.target.value }))}>
                <option value="" />
                {PRODUCT_CATEGORIES.map((x) => (
                  <option key={x.name}>{x.name}</option>
                ))}
              </select>
            </section>
          )}
          {insights.map((i) => {
            const adding = draft?.insight === i.id && !draft.id;
            const form = draft && draft.insight === i.id && <PointForm draft={draft} setDraft={setDraft} busy={busy} badUrl={badUrl} error={error} save={() => void commit()} remove={() => remove(draft)} addShots={(f) => void addShots(f, i.id)} />;
            return (
              <section
                key={i.id}
                className={`cs-insight${over === i.id ? ' is-over' : ''}`}
                data-insight={i.id}
                onDragOver={(e) => (e.preventDefault(), setOver(i.id))}
                onDragLeave={() => setOver('')}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver('');
                  void addShots(e.dataTransfer.files, i.id);
                }}
              >
                <div className="cs-ihead">
                  <CategorySelect i={i} onChange={(v) => void cases.updateInsight(c.id, i.id, (x) => ({ ...x, category: v })).catch(() => undefined)} />
                  <button
                    type="button"
                    className="cs-icon cs-plus"
                    aria-expanded={adding}
                    aria-label={adding ? 'Cancel' : 'Add point'}
                    disabled={busy}
                    onClick={async () => {
                      if (adding) setDraft(null);
                      else if (await commit()) start(i.id);
                    }}
                  >
                    <Icon name="plus" />
                  </button>
                </div>
                {adding && form}
                {i.points.map((p) => (draft?.id === p.id ? <div key={p.id}>{form}</div> : <Point key={p.id} p={p} hasFile={!!p.file && !!store.docs.files[p.file]} enlarge={setBig} edit={async () => (await commit()) && start(i.id, p)} />))}
                <div className="cs-takeaway">
                  <label htmlFor={`cs-t-${i.id}`}>Takeaway for ASCIIA BAY</label>
                  <Field id={`cs-t-${i.id}`} label="Takeaway for ASCIIA BAY" value={i.takeaway} onSave={(v) => void cases.updateInsight(c.id, i.id, (x) => ({ ...x, takeaway: v })).catch(() => undefined)} />
                </div>
              </section>
            );
          })}
          <button type="button" className="cs-add" onClick={() => set((x) => ({ ...x, insights: [...insightsOf(x), blankInsight()] }))}>
            + Insight
          </button>
        </div>
      </aside>
      {big && <BigShot src={big} onClose={() => setBig(null)} />}
    </>
  );
}

function Point({ p, hasFile, enlarge, edit }: { p: CasePoint; hasFile: boolean; enlarge: (src: string) => void; edit: () => void }) {
  return (
    <div className={`cs-point${hasFile ? ' has-shot' : ''}`}>
      {hasFile && <Shot file={p.file!} onOpen={enlarge} />}
      <div>
        <div className="cs-pointhead">
          <span className={`cs-verdict is-${p.kind}`}>{KINDS.find((k) => k.id === p.kind)!.label}</span>
          {p.url && (
            <a className="cs-icon" href={p.url} target="_blank" rel="noopener noreferrer" data-tip={shortUrl(p.url)} aria-label={`Open link ${shortUrl(p.url)}`}>
              <Icon name="link" />
            </a>
          )}
          <button type="button" className="cs-icon cs-edit" aria-label="Edit point" onClick={edit}>
            <Icon name="edit" />
          </button>
        </div>
        {p.text && <p>{p.text}</p>}
      </div>
    </div>
  );
}

function PointForm({ draft: d, setDraft, busy, badUrl, error, save, remove, addShots }: { draft: Draft; setDraft: (d: Draft) => void; busy: boolean; badUrl: boolean; error: string; save: () => void; remove: () => void; addShots: (f: File[]) => void }) {
  const [stored, setStored] = useState('');
  useEffect(() => {
    if (d.file) shotUrl(d.file).then(setStored, () => undefined);
  }, [d.file]);
  const src = d.added?.src ?? (d.file ? stored : '');
  const enter = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (hasContent(d)) save();
  };
  return (
    <div className="cs-form" role="group" aria-label={d.id ? 'Edit point' : 'New point'}>
      <div className={`cs-slot${src ? '' : ' is-empty'}`}>
        {src ? <img src={src} alt="Screenshot" /> : <Icon name="image" />}
        <input
          type="file"
          accept="image/*"
          aria-label={src ? 'Replace screenshot' : 'Add screenshot'}
          onChange={(e) => {
            const f = [...(e.target.files ?? [])];
            e.target.value = '';
            addShots(f);
          }}
        />
        {src && (
          <button type="button" aria-label="Remove screenshot" onClick={() => setDraft({ ...d, file: undefined, added: undefined })}>
            <Icon name="x" />
          </button>
        )}
      </div>
      <div className="cs-fbody">
        <textarea className="cs-field" rows={1} autoFocus aria-label="One sentence" placeholder="One sentence" value={d.text} onChange={(e) => setDraft({ ...d, text: e.target.value })} onKeyDown={enter} />
        <label className="cs-flink">
          <Icon name="link" />
          <input className="cs-field" type="url" aria-label="Link" placeholder="Link" aria-invalid={badUrl || undefined} value={d.url} onChange={(e) => setDraft({ ...d, url: e.target.value })} onKeyDown={enter} />
        </label>
        <div className="cs-ffoot">
          {KINDS.map((k) => (
            <button key={k.id} type="button" className={`cs-verdict${d.kind === k.id ? ` is-${k.id}` : ''}`} aria-pressed={d.kind === k.id} onClick={() => setDraft({ ...d, kind: k.id })}>
              {k.label}
            </button>
          ))}
          <span className="jr-spacer" />
          {d.id && (
            <button type="button" className="cs-link" disabled={busy} onClick={remove}>
              Delete
            </button>
          )}
          <button type="button" className="cs-pill cs-new" disabled={busy || !hasContent(d)} onClick={save}>
            {busy ? 'Saving …' : d.id ? 'Save' : 'Add'}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
    </div>
  );
}
