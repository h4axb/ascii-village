// Research summary (/journal/research-summary): what the case studies do well,
// by country, counted from the strengths and weaknesses written on the Case
// studies page. Nothing is typed here except one's own summary.
//
//   analyzed   a case study with at least one strength or weakness
//   positive   in a category: more strengths than weaknesses there
//   quality    good / partly good / weak: more / as many / fewer strengths
//              than weaknesses, over all its categories
import { useEffect, useState } from 'react';
import './cases.css';
import { CASE_COUNTRIES, INSIGHT_CATEGORIES, KINDS, PRODUCT_CATEGORIES, useCases } from './caseData';
import { CaseRoot, CompanyTag, Heart } from './caseParts';
import type { JournalStore } from './store';
import type { CaseInsight, CaseStudy } from './types';
import { Icon, IconBtn } from './ui';

const TOP_CATEGORIES = 5;
const TOP_TYPES = 4;
type Verdict = 'good' | 'mixed' | 'bad' | 'none';
const verdict = (insights: CaseInsight[]): Verdict => {
  const ps = insights.flatMap((i) => i.points);
  const s = ps.filter((p) => p.kind === 'strength').length;
  const w = ps.length - s;
  return !ps.length ? 'none' : s > w ? 'good' : s === w ? 'mixed' : 'bad';
};
export function countCases(xs: CaseStudy[], category?: string) {
  const n = { good: 0, mixed: 0, bad: 0, none: 0 };
  for (const c of xs) n[verdict(category ? c.insights.filter((i) => i.category === category) : c.insights)]++;
  return { ...n, all: xs.length, share: xs.length ? n.good / xs.length : 0 };
}
const pct = (share: number) => Math.round(share * 100);

export function CaseSummary({ store, title, openCase, toCases }: { store: JournalStore; title: string; openCase: (id: string) => void; toCases: () => void }) {
  const cases = useCases(store);
  const [off, setOff] = useState<string[]>([]); // countries and categories left out
  const [pin, setPin] = useState('');
  const [pop, setPop] = useState<'' | 'filter' | 'favorites'>('');
  const [allCategories, setAllCategories] = useState(false);
  const [allTypes, setAllTypes] = useState(false);
  const [found, setFound] = useState<{ category: string; country: string } | null>(null);
  const own = (store.docs.settings.caseSummary as { text?: string } | undefined)?.text ?? '';
  const [text, setText] = useState<string | null>(null); // while writing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (found) setFound(null);
      else if (pop) setPop('');
      else setPin('');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [found, pop]);

  const analyzed = cases.list.filter((c) => verdict(c.insights) !== 'none');
  const countries = CASE_COUNTRIES.filter((c) => !off.includes(c));
  const chosen = analyzed.filter((c) => countries.includes(c.country));
  const by = Object.fromEntries(countries.map((c) => [c, chosen.filter((x) => x.country === c)]));
  const rows = INSIGHT_CATEGORIES.filter((c) => !off.includes(c))
    .map((name) => ({ name, total: countCases(chosen, name), each: countries.map((c) => ({ country: c, ...countCases(by[c], name) })) }))
    .sort((a, b) => b.total.share - a.total.share);
  const best = countries.map((_, i) => Math.max(...rows.map((r) => r.each[i].share)));
  const types = PRODUCT_CATEGORIES.map((t) => ({ ...t, ...countCases(chosen.filter((c) => c.category === t.name)) }))
    .filter((t) => t.all)
    .sort((a, b) => b.share - a.share);
  const quality = countCases(chosen);
  const progress = cases.list.length ? analyzed.length / cases.list.length : 0;
  const tip = (n: ReturnType<typeof countCases>) => `${n.good} of ${n.all} positive · ${n.mixed} mixed · ${n.bad} negative · ${n.none} not shown`;
  const toggle = (x: string, group: string[]) => {
    const next = off.includes(x) ? off.filter((y) => y !== x) : [...off, x];
    if (group.some((g) => !next.includes(g))) setOff(next); // one always stays
  };
  const saveOwn = () => {
    if (text !== null && text.trim() !== own) void store.commit([{ coll: 'settings', id: 'caseSummary', data: { text: text.trim() } }]).catch(() => undefined);
    setText(null);
  };

  return (
    <CaseRoot className="cs-sum">
      <header className="cs-head">
        <h1>{title}</h1>
        <span className="cs-progress" role="img" aria-label={`${analyzed.length} of ${cases.list.length} case studies analyzed`} data-tip={`${analyzed.length} of ${cases.list.length} case studies analyzed`}>
          <i>
            <b style={{ width: `${progress * 100}%` }} />
          </i>
          {progress > 0 && progress < 0.01 ? '<1' : pct(progress)}%
        </span>
        <span className="cs-tools">
          <button type="button" aria-label="My summary" data-tip="My summary" onClick={() => setText(own)}>
            <Icon name="edit" />
          </button>
          <button type="button" aria-label="Countries and categories" data-tip="Countries & categories" aria-expanded={pop === 'filter'} onClick={() => setPop(pop === 'filter' ? '' : 'filter')}>
            <Icon name="sliders" />
          </button>
          <button type="button" aria-label={`${cases.favorites.length} company favorites`} data-tip="Company favorites" aria-expanded={pop === 'favorites'} onClick={() => setPop(pop === 'favorites' ? '' : 'favorites')}>
            <Icon name="heart" />
            {cases.favorites.length}
          </button>
        </span>
        {pop && <div className="cs-popbg" onClick={() => setPop('')} />}
        {pop === 'filter' && (
          <div className="cs-pop is-filter">
            {[
              { name: 'Countries', items: CASE_COUNTRIES },
              { name: 'Categories', items: INSIGHT_CATEGORIES },
            ].map((g) => (
              <fieldset key={g.name}>
                <legend>{g.name}</legend>
                {g.items.map((x) => (
                  <label key={x}>
                    <input type="checkbox" checked={!off.includes(x)} onChange={() => toggle(x, g.items)} />
                    {x}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        )}
        {pop === 'favorites' && (
          <div className="cs-pop">
            {cases.favorites.map((f) => {
              const c = cases.list.find((x) => x.company === f);
              return (
                <div key={f} className="cs-company">
                  <Heart company={f} on toggle={cases.toggleFavorite} />
                  {c ? (
                    <button type="button" className="cs-open" onClick={() => openCase(c.id)}>
                      <CompanyTag c={c} />
                    </button>
                  ) : (
                    f
                  )}
                  <span className="jr-muted jr-small">{c?.country}</span>
                </div>
              );
            })}
            {!cases.favorites.length && <p className="jr-muted">No favorites</p>}
          </div>
        )}
      </header>
      {text !== null ? <textarea className="cs-own" rows={2} autoFocus aria-label="My summary" placeholder="What does this mean for ASCIIA BAY?" value={text} onChange={(e) => setText(e.target.value)} onBlur={saveOwn} /> : own && <p className="cs-own">{own}</p>}
      {!analyzed.length ? (
        <p className="cs-none">
          Add a strength or weakness to a{' '}
          <button type="button" className="cs-link" onClick={toCases}>
            case study
          </button>{' '}
          first
        </p>
      ) : (
        <div className={`cs-grid${pin ? ' has-pin' : ''}`} style={{ '--cs-n': countries.length } as React.CSSProperties}>
          <div className="cs-line is-head">
            <span className="jr-muted">Strengths</span>
            {countries.map((c) => (
              <b key={c}>{c}</b>
            ))}
          </div>
          {rows.slice(0, allCategories ? undefined : TOP_CATEGORIES).map((r) => (
            <div key={r.name} className={`cs-line is-category${pin === r.name ? ' is-pinned' : ''}`}>
              <button type="button" className="cs-name" aria-pressed={pin === r.name} data-tip={tip(r.total)} onClick={() => setPin(pin === r.name ? '' : r.name)}>
                {r.name}
              </button>
              {r.each.map((x, i) => (
                <button key={x.country} type="button" className={`cs-cell${x.share && x.share === best[i] ? ' is-best' : ''}`} data-tip={`${x.country} · ${tip(x)}`} aria-label={`${r.name}, ${x.country}: ${pct(x.share)}%`} onClick={() => setFound({ category: r.name, country: x.country })}>
                  <Bar share={x.share} />
                  <span>{pct(x.share)}</span>
                </button>
              ))}
              <button type="button" className="cs-total" aria-label={`${r.name}, overall ${pct(r.total.share)}%`} onClick={() => setFound({ category: r.name, country: '' })}>
                {pct(r.total.share)}%
              </button>
            </div>
          ))}
          {rows.length > TOP_CATEGORIES && <More on={allCategories} toggle={() => setAllCategories(!allCategories)} />}
          <div className="cs-line is-quality">
            <span className="jr-muted">Quality</span>
            {countries.map((c) => {
              const n = countCases(by[c]);
              const say = `${c} · ${n.good} good · ${n.mixed} partly good · ${n.bad} weak`;
              return (
                <span key={c} className="cs-quality" role="img" aria-label={say} data-tip={say}>
                  {n.all ? [n.good, n.mixed, n.bad].map((x, i) => (x ? <i key={i} className={`is-${i}`} style={{ flex: x }} /> : null)) : null}
                </span>
              );
            })}
            <b className="cs-total" data-tip="Case studies rated good, overall">
              {pct(quality.share)}%
            </b>
          </div>
          {types.length > 0 && (
            <div className="cs-types">
              <span className="jr-muted">Company types</span>
              {types.slice(0, allTypes ? undefined : TOP_TYPES).map((t) => (
                <div key={t.name} className="cs-line" data-tip={`${t.name} · ${t.good} of ${t.all} rated good`}>
                  <span>{t.short}</span>
                  <Bar share={t.share} />
                  <b className="cs-total">{pct(t.share)}%</b>
                </div>
              ))}
              {types.length > TOP_TYPES && <More on={allTypes} toggle={() => setAllTypes(!allTypes)} />}
            </div>
          )}
        </div>
      )}
      {found && <Found {...found} list={found.country ? by[found.country] : chosen} onClose={() => setFound(null)} openCase={openCase} />}
    </CaseRoot>
  );
}

const Bar = ({ share }: { share: number }) => (
  <span className="cs-bargraph">
    <i style={{ width: `${share * 100}%` }} />
  </span>
);
const More = ({ on, toggle }: { on: boolean; toggle: () => void }) => (
  <button type="button" className="cs-icon cs-arrow cs-more" aria-expanded={on} aria-label={on ? 'Show fewer' : 'Show all'} onClick={toggle}>
    <Icon name="down" />
  </button>
);

// what a bar was counted from: every strength and weakness behind it
function Found({ category, country, list, onClose, openCase }: { category: string; country: string; list: CaseStudy[]; onClose: () => void; openCase: (id: string) => void }) {
  const n = countCases(list, category);
  const points = list.flatMap((c) => c.insights.filter((i) => i.category === category).flatMap((i) => i.points.map((p) => ({ c, p }))));
  useEffect(() => {
    document.body.classList.add('jr-noscroll');
    return () => document.body.classList.remove('jr-noscroll');
  }, []);
  return (
    <>
      <div className="jr-drawer-scrim" onClick={onClose} />
      <aside className="jr-drawer cs-panel" role="dialog" aria-modal="true" aria-label={category}>
        <header className="cs-phead">
          <div className="cs-ptop">
            <h2>{category}</h2>
            <IconBtn icon="x" label="Close" onClick={onClose} />
          </div>
          <p className="jr-muted">
            {country || 'All countries'} · {pct(n.share)}% · {n.good} of {n.all}
          </p>
        </header>
        <div className="cs-pbody">
          {KINDS.map((k) => {
            const xs = points.filter((x) => x.p.kind === k.id);
            return (
              xs.length > 0 && (
                <section key={k.id} className="cs-found">
                  <span className={`cs-verdict is-${k.id}`}>{k.label}</span>
                  {xs.map(({ c, p }) => (
                    <button key={c.id + p.id} type="button" onClick={() => openCase(c.id)}>
                      <CompanyTag c={c} />
                      <span>{p.text || (p.file ? 'Screenshot' : 'Link')}</span>
                    </button>
                  ))}
                </section>
              )
            );
          })}
          {!points.length && <p className="cs-none">Not shown in any case study</p>}
        </div>
      </aside>
    </>
  );
}
