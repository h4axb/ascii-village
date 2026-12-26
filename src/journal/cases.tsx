// Case studies (/journal/case-studies): the portfolio research in the
// spreadsheet's layout: one table per country and the ASCIIA BAY Insights of
// the shortlisted ones. A row opens the case study beside it (?case=<id>).
import { useState } from 'react';
import './cases.css';
import { CASE_COUNTRIES, INSIGHT_CATEGORIES, PRODUCT_CATEGORIES, hostOf, insightColor, insightsOf, newId, shortUrl, titleOf, toUrl, useCases, type Cases } from './caseData';
import { BigShot, CaseRoot, CompanyTag, Field, Heart, Shortlist, Shot, dropShot, tint } from './caseParts';
import { CasePanel } from './casePanel';
import type { JournalStore } from './store';
import type { CaseInsight, CasePoint, CaseStudy } from './types';
import { Icon } from './ui';

const IMPORT_STEP = 20; // case studies stored per request

export function CategorySelect({ i, onChange }: { i: CaseInsight; onChange: (c: string) => void }) {
  return (
    <select className="cs-cat" aria-label="Category" value={i.category} style={tint(insightColor(i.category))} onChange={(e) => onChange(e.target.value)}>
      <option value="">Category</option>
      {INSIGHT_CATEGORIES.map((c) => (
        <option key={c}>{c}</option>
      ))}
    </select>
  );
}

// a point without its last content goes, with its screenshot
export const withoutPoint = (i: CaseInsight, id: string): CaseInsight => ({ ...i, points: i.points.filter((p) => p.id !== id) });

export function CasesPage({ store, title, openId, open, close }: { store: JournalStore; title: string; openId: string | null; open: (id: string) => void; close: () => void }) {
  const cases = useCases(store);
  const [tab, setTab] = useState(() => (openId && cases.get(openId)?.country) || CASE_COUNTRIES[0]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const [onlyShort, setOnlyShort] = useState(false);
  const [big, setBig] = useState<string | null>(null);
  const insights = tab === 'insights';
  const short = cases.list.filter((c) => c.shortlist);
  const needle = q.trim().toLowerCase();
  const match = (c: CaseStudy) =>
    (!needle || [c.company, c.title, c.category, c.url].some((x) => x.toLowerCase().includes(needle))) && (!category || c.category === category) && (!onlyFav || cases.favorites.includes(c.company));
  const rows = (insights ? short : cases.list.filter((c) => c.country === tab && (!onlyShort || c.shortlist))).filter(match);
  const shown = openId ? cases.get(openId) : undefined;
  const importing = (store.docs.settings.caseImport as { done?: boolean } | undefined)?.done === false;

  return (
    <CaseRoot>
      <h1>{title}</h1>
      {(!cases.list.length || importing) && <Import store={store} again={importing} />}
      <div className="cs-tabs" role="tablist" aria-label="Country">
        {[...CASE_COUNTRIES, 'insights'].map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t === 'insights' ? 'ASCIIA BAY Insights' : t}
            <span>{t === 'insights' ? short.length : cases.list.filter((c) => c.country === t).length}</span>
          </button>
        ))}
      </div>
      <div className="cs-bar">
        <label className="cs-search">
          <Icon name="search" />
          <input type="search" value={q} placeholder="Search" aria-label="Search" onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="cs-select" aria-label="Product Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Product Category</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
        <button type="button" className="cs-pill" aria-pressed={onlyFav} aria-label="Only company favorites" data-tip="Company favorites" onClick={() => setOnlyFav(!onlyFav)}>
          <Icon name="heart" />
        </button>
        {!insights && (
          <>
            <button type="button" className="cs-pill" aria-pressed={onlyShort} aria-label="Only shortlist" data-tip="Shortlist" onClick={() => setOnlyShort(!onlyShort)}>
              <Icon name="check" />
            </button>
          </>
        )}
        {cases.list.length > 0 && <Export cases={cases} />}
        {!insights && (
          <>
            <button type="button" className="cs-pill cs-new" aria-label="New case study" onClick={() => open(cases.fresh(tab).id)}>
              + New
            </button>
          </>
        )}
      </div>
      {insights ? (
        <InsightTable store={store} cases={cases} rows={rows} any={!!short.length} open={open} enlarge={setBig} />
      ) : (
        <div className="cs-table">
          <div className="cs-row is-head">
            <span>Company</span>
            <span>Case Study</span>
            <span className="cs-short" role="img" aria-label="Shortlist" data-tip="Shortlist">
              <Icon name="check" />
            </span>
            <span className="cs-product">Product Category</span>
          </div>
          {rows.map((c) => (
            <div key={c.id} className="cs-row" onClick={(e) => !(e.target as Element).closest('a, .cs-heart, .cs-switch') && open(c.id)}>
              <span className="cs-company">
                {c.company && <Heart company={c.company} on={cases.favorites.includes(c.company)} toggle={cases.toggleFavorite} />}
                <button type="button" className="cs-open" aria-label={`Open ${c.company || 'case study'}`}>
                  <CompanyTag c={c} />
                </button>
              </span>
              <CaseTitle c={c} />
              <span className="cs-short">
                <Shortlist on={c.shortlist} company={c.company} toggle={() => void cases.update(c.id, (x) => ({ ...x, shortlist: !x.shortlist })).catch(() => undefined)} />
              </span>
              <span className="cs-product">{c.category}</span>
            </div>
          ))}
          {!rows.length && <p className="cs-none">{cases.list.length ? 'No match' : 'No case studies yet'}</p>}
        </div>
      )}
      {shown && <CasePanel key={shown.id} store={store} cases={cases} c={shown} onClose={close} />}
      {big && <BigShot src={big} onClose={() => setBig(null)} />}
    </CaseRoot>
  );
}

// every case study with its insights, as a file for Google Sheets or as a PDF
function Export({ cases }: { cases: Cases }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (kind: 'sheet' | 'pdf') => {
    setOpen(false);
    setBusy(true);
    setError('');
    try {
      const { downloadSheet, printCases } = await import('./caseExport');
      if (kind === 'sheet') downloadSheet(cases.list, cases.favorites);
      else await printCases(cases.list, cases.favorites);
    } catch (e) {
      setError(`Not exported: ${String((e as Error).message)}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className="cs-export" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" className="cs-pill" aria-label="Export" data-tip={open ? undefined : 'Export'} aria-expanded={open} disabled={busy} onClick={() => setOpen(!open)}>
        <Icon name="download" />
      </button>
      {open && (
        <>
          <div className="cs-popbg" onClick={() => setOpen(false)} />
          <div className="cs-pop">
            <button type="button" onClick={() => void run('sheet')}>
              Google Sheets
            </button>
            <button type="button" onClick={() => void run('pdf')}>
              PDF
            </button>
          </div>
        </>
      )}
      {error && <span role="alert">{error}</span>}
    </span>
  );
}

function CaseTitle({ c }: { c: CaseStudy }) {
  const t = titleOf(c);
  const url = toUrl(c.url);
  return (
    <span className="cs-title">
      {t.kind && <span className="cs-kind">{t.kind}</span>}
      {!t.text ? (
        <button type="button" className="cs-link">
          Add link
        </button>
      ) : url ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          {t.text}
        </a>
      ) : (
        <span>{t.text}</span>
      )}
    </span>
  );
}

// the sheet "ASCIIA BAY Insights": every insight of the shortlisted case studies, written in place
function InsightTable({ store, cases, rows, any, open, enlarge }: { store: JournalStore; cases: Cases; rows: CaseStudy[]; any: boolean; open: (id: string) => void; enlarge: (src: string) => void }) {
  if (!rows.length) return <p className="cs-none">{any ? 'No match' : 'Check a case study first'}</p>;
  return (
    <div className="cs-table is-insights">
      <div className="cs-row is-head">
        {['Case Study', 'Category', 'Essence', 'Strengths', 'Weaknesses', 'Takeaway for ASCIIA BAY'].map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      {rows.flatMap((c) =>
        insightsOf(c).map((i) => {
          const set = (change: (x: CaseInsight) => CaseInsight) => void cases.updateInsight(c.id, i.id, change).catch(() => undefined);
          const setText = (p: CasePoint, text: string) => {
            if (text || p.file || p.url) set((x) => ({ ...x, points: x.points.map((y) => (y.id === p.id ? { ...y, text } : y)) }));
            else set((x) => withoutPoint(x, p.id));
          };
          const points = (kind: CasePoint['kind'], label: string) => {
            const ps = i.points.filter((p) => p.kind === kind);
            return (
              <div data-label={label}>
                {ps.map((p) => (
                  <div key={p.id} className="cs-cellpoint">
                    {p.file && store.docs.files[p.file] ? (
                      <Shot file={p.file} onOpen={enlarge} />
                    ) : p.url ? (
                      <a className="cs-shot" href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${hostOf(p.url)}`} data-tip={shortUrl(p.url)}>
                        <Icon name="link" />
                      </a>
                    ) : null}
                    <Field value={p.text} label={label} placeholder="Note" onSave={(v) => setText(p, v)} />
                  </div>
                ))}
                {!ps.length && <Field key="new" value="" label={label} onSave={(text) => set((x) => ({ ...x, points: [...x.points, { id: newId(), kind, text }] }))} />}
              </div>
            );
          };
          return (
            <div key={c.id + i.id} className="cs-row">
              <div className="cs-who">
                <span className="cs-company">
                  {c.company && <Heart company={c.company} on={cases.favorites.includes(c.company)} toggle={cases.toggleFavorite} />}
                  <CompanyTag c={c} />
                </span>
                <button type="button" onClick={() => open(c.id)}>
                  {titleOf(c).text || 'Add link'}
                </button>
              </div>
              <div className="cs-catcell">
                <CategorySelect i={i} onChange={(v) => set((x) => ({ ...x, category: v }))} />
              </div>
              <div data-label="Essence">
                <Field value={i.essence} label="Essence" onSave={(v) => set((x) => ({ ...x, essence: v }))} />
              </div>
              {points('strength', 'Strengths')}
              {points('weakness', 'Weaknesses')}
              <div data-label="Takeaway for ASCIIA BAY">
                <Field value={i.takeaway} label="Takeaway for ASCIIA BAY" onSave={(v) => set((x) => ({ ...x, takeaway: v }))} />
              </div>
            </div>
          );
        }),
      )}
    </div>
  );
}

// once, on an empty page: the spreadsheet's rows. Stored in steps; when it is
// interrupted, choosing the file again adds only what is missing.
function Import({ store, again }: { store: JournalStore; again: boolean }) {
  const [state, setState] = useState<{ n: number; of: number } | null>(null);
  const [error, setError] = useState('');
  const run = async (file: File) => {
    setError('');
    try {
      const { readCases } = await import('./caseImport');
      const rows = (await readCases(file)).filter((c) => !store.docs.cases[c.id]);
      const mark = (done: boolean) => ({ coll: 'settings' as const, id: 'caseImport', data: { done } });
      setState({ n: 0, of: rows.length });
      for (let i = 0; i < rows.length; i += IMPORT_STEP) {
        await store.commit([...(i ? [] : [mark(false)]), ...rows.slice(i, i + IMPORT_STEP).map((c) => ({ coll: 'cases' as const, id: c.id, data: c }))]);
        setState({ n: Math.min(i + IMPORT_STEP, rows.length), of: rows.length });
      }
      await store.commit([mark(true)]);
    } catch (e) {
      setError(`Not imported: ${String((e as Error).message)}`);
    } finally {
      setState(null);
    }
  };
  return (
    <div className="cs-import">
      {state ? (
        <span role="status">
          {state.n} of {state.of}
        </span>
      ) : (
        <label className="cs-pill">
          {again ? 'Continue import' : 'Import spreadsheet'}
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void run(f);
            }}
          />
        </label>
      )}
      {error && <span role="alert">{error}</span>}
    </div>
  );
}

// a removed screenshot's file goes too
export const removeShot = (store: JournalStore, file?: string) => {
  if (!file) return;
  dropShot(file);
  void store.removeFile(file).catch(() => undefined);
};
