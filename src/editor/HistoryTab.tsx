// The world editor's Verlauf (history) tab: every save of every tab (objects,
// markers, start screen, theme, ground, Wasser, intro, …) as kept by the dev
// server in editor-history/ (vite.config.ts saveTracked). Any entry can be
// put back — as it was right after that save, or right before it. A restore
// is itself saved as a new entry, so it can be undone the same way.
import { useEffect, useMemo, useState } from 'react';

interface Entry {
  id: string;
  at: string;
  area: string;
  label?: string;
  files: string[];
  missingBefore: string[];
  missingAfter: string[];
}

const day = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const time = (iso: string) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const short = (f: string) => f.replace(/^src\/data\//, '').replace(/^public\//, 'public/');

export function HistoryTab({ dirty }: { dirty: boolean }) {
  const [list, setList] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [area, setArea] = useState<string>('alle');
  const [busy, setBusy] = useState<string | null>(null);
  const load = () =>
    fetch('/__dev/history')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((l: Entry[]) => setList(l), (e) => setError(String(e)));
  useEffect(() => {
    load();
  }, []);
  const areas = useMemo(() => ['alle', ...new Set((list ?? []).map((e) => e.area))], [list]);
  const shown = (list ?? []).filter((e) => area === 'alle' || e.area === area);
  const byDay = new Map<string, Entry[]>();
  for (const e of shown) byDay.set(day(e.at), [...(byDay.get(day(e.at)) ?? []), e]);

  async function restore(e: Entry, which: 'after' | 'before') {
    const what = `${e.area}: Stand ${which === 'before' ? 'vor' : 'nach'} dem Speichern vom ${day(e.at)}, ${time(e.at)}`;
    if (!window.confirm(`${what} wiederherstellen?${dirty ? '\n\nUngespeicherte Änderungen im Editor gehen dabei verloren.' : ''}\n\nDie Seite lädt danach neu.`)) return;
    setBusy(e.id + which);
    try {
      const res = await fetch('/__dev/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ restore: e.id, which }) });
      if (!res.ok) throw new Error(await res.text());
      window.location.reload();
    } catch (err) {
      setError(`Nicht wiederhergestellt: ${String(err)}`);
      setBusy(null);
    }
  }

  return (
    <div className="wed-history">
      <div className="wed-hint">
        Jedes Speichern in jedem Tab wird hier abgelegt (lokal in <code>editor-history/</code>). „Zu diesem Stand“ setzt die Dateien so, wie sie nach
        dem Speichern waren; „Stand davor“ wie direkt davor. Auch ein Wiederherstellen landet wieder im Verlauf.
      </div>
      <div className="wed-row wed-hist-areas">
        {areas.map((a) => (
          <button key={a} className={a === area ? 'on' : ''} onClick={() => setArea(a)}>
            {a}
          </button>
        ))}
        <span className="wed-grow" />
        <button onClick={load} title="neu laden">
          ↻
        </button>
      </div>
      {error && <div className="wed-status error">{error}</div>}
      {!list && !error && <div className="wed-dim">lädt…</div>}
      {list && !shown.length && <div className="wed-dim">Noch nichts gespeichert. Der Verlauf beginnt mit dem nächsten Speichern.</div>}
      {[...byDay].map(([d, entries]) => (
        <details key={d} className="wed-hist-group" open>
          <summary>
            {d} <span className="wed-dim">· {entries.length}</span>
          </summary>
          {entries.map((e) => (
            <div key={e.id} className="wed-hist-entry">
              <div className="wed-row">
                <b className="wed-hist-time">{time(e.at)}</b>
                <span className="wed-hist-area">{e.area}</span>
              </div>
              {e.label && <div className="wed-dim">{e.label}</div>}
              <div className="wed-dim wed-hist-files">
                {e.files.map((f) => (
                  <span key={f}>
                    {short(f)}
                    {e.missingBefore.includes(f) ? ' (neu)' : e.missingAfter.includes(f) ? ' (gelöscht)' : ''}
                  </span>
                ))}
              </div>
              <div className="wed-row">
                <button disabled={!!busy} onClick={() => restore(e, 'after')} title="die Dateien so, wie sie nach diesem Speichern waren">
                  {busy === e.id + 'after' ? '…' : 'zu diesem Stand'}
                </button>
                <button disabled={!!busy} onClick={() => restore(e, 'before')} title="die Dateien so, wie sie direkt vor diesem Speichern waren">
                  {busy === e.id + 'before' ? '…' : 'Stand davor'}
                </button>
              </div>
            </div>
          ))}
        </details>
      ))}
    </div>
  );
}
