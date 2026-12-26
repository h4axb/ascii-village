// ASCIIA BAY · Project Journal (/journal): a hand-kept Overview, one Project
// Log, and pages that show the log's entries by the sections chosen for them.
// An entry is one record: opened from any page (?entry=<id>), edited once.
import { useCallback, useEffect, useState } from 'react';
import './journal.css';
import { useJournal, type Put } from './store';
import { PAGES } from './types';
import { AddEntryDrawer } from './AddEntry';
import { Overview } from './Overview';
import { pageConfig, Timeline } from './pages';
import { LogList } from './LogList';
import { EntryPanel } from './EntryPanel';
import { Icon, IconBtn } from './ui';
import { TimerProvider } from './timer';
import { CoachingPage } from './coaching';
import { FilesPage } from './files';
import { CasesPage } from './cases';
import { CaseSummary } from './caseSummary';

const BASE = '/journal';
const pageOfPath = (p: string) => {
  const seg = p.replace(/^\/journal\/?/, '').replace(/\/$/, '');
  return PAGES.find((x) => x.path === seg)?.id ?? 'overview';
};

export default function JournalApp() {
  const store = useJournal();
  const [loc, setLoc] = useState(() => ({ path: location.pathname, search: location.search }));
  const [menu, setMenu] = useState(false);
  const [editNav, setEditNav] = useState(false);
  const [adding, setAdding] = useState<{ section?: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const on = () => setLoc({ path: location.pathname, search: location.search });
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const go = useCallback((path: string, search = '') => {
    history.pushState(null, '', path + search);
    setLoc({ path, search });
    setMenu(false);
    if (!search) window.scrollTo(0, 0);
  }, []);
  const page = pageOfPath(loc.path);
  const params = new URLSearchParams(loc.search);
  const entryId = params.get('entry');
  const taskId = params.get('task');
  const openEntry = (id: string, task?: string) => go(loc.path, `?entry=${encodeURIComponent(id)}${task ? `&task=${encodeURIComponent(task)}` : ''}`);
  // (closing an entry stays where the page was scrolled to)
  const closeEntry = () => {
    history.pushState(null, '', loc.path);
    setLoc({ path: loc.path, search: '' });
  };

  const all = PAGES.map((p) => pageConfig(store, p.id)).sort((a, b) => a.order - b.order);
  const parentOf = (id: string) => PAGES.find((p) => p.id === id)?.parent;
  // the menu: the pages in their order, each sub page right under its page
  const nav = all.filter((p) => !parentOf(p.id));
  const subs = (id: string) => all.filter((p) => parentOf(p.id) === id);
  const title = all.find((p) => p.id === page)?.title ?? 'Overview';
  useEffect(() => {
    document.title = `${title} · ASCIIA BAY Journal`;
  }, [title]);

  if (store.state === 'locked') return <Login onSubmit={store.signIn} />;
  if (store.state === 'loading') return <div className="jr-root jr-center">Loading …</div>;
  if (store.state === 'error')
    return (
      <div className="jr-root jr-center">
        <p>{`The journal could not be loaded: ${store.error}`}</p>
        <button type="button" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    );

  const moveNav = (i: number, d: number) => {
    const a = nav[i],
      b = nav[i + d];
    if (!b) return;
    const put: Put[] = [
      { coll: 'pages', id: a.id, data: { ...a, order: b.order } },
      { coll: 'pages', id: b.id, data: { ...b, order: a.order } },
    ];
    void store.commit(put);
  };
  const entry = entryId ? store.docs.entries[entryId] : null;
  const pathOf = (id: string) => `${BASE}${PAGES.find((p) => p.id === id)?.path ? `/${PAGES.find((p) => p.id === id)!.path}` : ''}`;

  return (
    <TimerProvider store={store}>
    <div className={`jr-root${menu ? ' is-menu' : ''}`}>
      <header className="jr-topbar">
        <button type="button" className="jr-iconbtn jr-menubtn" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <Icon name="menu" />
        </button>
        <span className="jr-topbar-title">{title}</span>
      </header>
      <nav className="jr-side" aria-label="Journal">
        <a className="jr-brand" href={BASE} onClick={(e) => (e.preventDefault(), go(BASE))}>
          ASCIIA BAY
          <span>Project Journal</span>
        </a>
        <ul>
          {nav
            .flatMap((p) => [p, ...subs(p.id)])
            .filter((p) => editNav || !p.hidden)
            .map((p) => {
              const sub = !!parentOf(p.id);
              const i = nav.indexOf(p);
              return (
              <li key={p.id} className={`${p.id === page ? 'is-active' : ''}${p.hidden ? ' is-hidden' : ''}${sub ? ' is-sub' : ''}`}>
                <a href={pathOf(p.id)} onClick={(e) => (e.preventDefault(), go(pathOf(p.id)))} aria-current={p.id === page ? 'page' : undefined}>
                  {p.title}
                </a>
                {editNav && (
                  <span className="jr-navtools">
                    {!sub && <IconBtn icon="up" label={`Move ${p.title} up`} disabled={i === 0} onClick={() => moveNav(i, -1)} />}
                    {!sub && <IconBtn icon="down" label={`Move ${p.title} down`} disabled={i === nav.length - 1} onClick={() => moveNav(i, 1)} />}
                    {p.id !== 'overview' && <IconBtn icon={p.hidden ? 'eye' : 'eyeoff'} label={p.hidden ? `Show ${p.title}` : `Hide ${p.title}`} onClick={() => void store.commit([{ coll: 'pages', id: p.id, data: { ...p, hidden: !p.hidden } }])} />}
                  </span>
                )}
              </li>
              );
            })}
        </ul>
        <div className="jr-side-foot">
          <button type="button" className="jr-linkbtn" onClick={() => setEditNav(!editNav)}>
            {editNav ? 'Done' : 'Edit pages'}
          </button>
          <span className="jr-muted jr-small" role="status">
            {store.saving ? 'Saving …' : 'Saved'}
          </span>
          <a className="jr-muted jr-small" href="/feedback">
            Usertesting dashboard →
          </a>
        </div>
      </nav>
      {menu && <div className="jr-scrim" onClick={() => setMenu(false)} />}
      <main className="jr-main">
        {store.error && (
          <p className="jr-banner" role="alert">
            {store.error}
          </p>
        )}
        {page === 'overview' ? (
          <Overview store={store} openEntry={openEntry} newEntry={(s) => setAdding({ section: s })} go={go} />
        ) : page === 'timeline' ? (
          <Timeline store={store} openEntry={openEntry} />
        ) : page === 'coaching' ? (
          <CoachingPage store={store} openEntry={openEntry} />
        ) : page === 'files' ? (
          <FilesPage store={store} openEntry={openEntry} go={go} />
        ) : page === 'cases' ? (
          <CasesPage store={store} title={title} openId={params.get('case')} open={(id) => go(loc.path, `?case=${encodeURIComponent(id)}`)} close={closeEntry} />
        ) : page === 'summary' ? (
          <CaseSummary store={store} title={title} openCase={(id) => go(pathOf('cases'), `?case=${encodeURIComponent(id)}`)} toCases={() => go(pathOf('cases'))} />
        ) : (
          <LogList key={page} store={store} page={page} selected={entryId} selectedTask={taskId} openEntry={openEntry} newEntry={(s) => setAdding({ section: s })} />
        )}
      </main>
      {/* an entry opens in the overlay on every page, at its task if one is named */}
      {entry && <EntryPanel key={entry.id} store={store} entry={entry} focusTask={taskId} onClose={closeEntry} />}
      {entryId && !entry && (
        <div className="jr-banner is-floating" role="alert">
          This entry no longer exists.{' '}
          <button type="button" className="jr-linkbtn" onClick={closeEntry}>
            Close
          </button>
        </div>
      )}
      {adding && (
        <AddEntryDrawer
          store={store}
          section={adding.section}
          onClose={(kept) => {
            setAdding(null);
            if (kept) setToast('Draft kept – “New Entry” continues it.');
          }}
          onSaved={(e) => {
            setAdding(null);
            setToast(`Saved “${e.title}”.`);
            openEntry(e.id);
          }}
        />
      )}
      {toast && (
        <p className="jr-toast" role="status">
          <Icon name="check" />
          {toast}
        </p>
      )}
    </div>
    </TimerProvider>
  );
}

function Login({ onSubmit }: { onSubmit: (p: string) => Promise<void> }) {
  const [p, setP] = useState('');
  return (
    <div className="jr-root jr-center">
      <form
        className="jr-login"
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit(p);
        }}
      >
        <h1>ASCIIA BAY · Project Journal</h1>
        <p className="jr-muted">Sign in with the dashboard password.</p>
        <input type="password" value={p} onChange={(e) => setP(e.target.value)} aria-label="Password" autoFocus />
        <button type="submit" className="is-primary" disabled={!p.trim()}>
          Open journal
        </button>
      </form>
    </div>
  );
}
