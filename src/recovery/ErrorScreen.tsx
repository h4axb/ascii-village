// "The game stopped unexpectedly": only when the game could not repair itself, or
// "The game couldn't load" when a game file didn't arrive. Says when the progress was saved and what to do.
import { useEffect, useState, type ReactNode } from 'react';
import { downloadSaveFile, loadSave, liveSnapshot } from '../save';
import { NO_SAVE, UNTIMED_SAVE, lastSavedLine, saveTime } from '../text';
import { BackupLink } from '../ui';
import { Notes } from './Notes';
import { backupNote } from './notes';
import { Signs } from './Signs';

export type ErrorKind = 'saved' | 'unsaved' | 'load';

// what is newer: the running game's state, else the save
export function downloadNewest() {
  const s = liveSnapshot() ?? loadSave();
  if (!s) return;
  downloadSaveFile(s);
  backupNote();
}

// A reload without a connection would end on the browser's own error page
async function reachable(): Promise<boolean> {
  try {
    await fetch(window.location.pathname, { method: 'HEAD', cache: 'no-store' });
    return true;
  } catch {
    return false;
  }
}

export function ErrorScreen({ kind, savedAt, onRetry }: { kind: ErrorKind; savedAt: number | null; onRetry?: () => void }) {
  // (only while the game still has to load; a loaded game plays on offline)
  const [offline, setOffline] = useState(kind === 'load' && navigator.onLine === false);
  const reload = async () => {
    if (await reachable()) window.location.reload();
    else if (onRetry) onRetry(); // the game itself is loaded: start it again without the network
    else setOffline(true);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 's') return;
      e.preventDefault();
      if (!e.repeat) downloadNewest();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  // back online: it loads by itself
  useEffect(() => {
    if (!offline) return;
    const on = () => window.location.reload();
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [offline]);

  const t = saveTime(savedAt);
  const stored = loadSave() !== null;
  const can = stored || !!liveSnapshot(); // there is something a backup could hold
  const link = can && (
    <p>
      <BackupLink of={kind === 'load' ? 'stored' : 'crash'} onBackup={downloadNewest} />
    </p>
  );
  const button = (label: string, run: () => void, first = true) => (
    <button className={'full-btn' + (first ? ' first' : '')} onClick={run}>
      {label}
    </button>
  );
  const unsaved = kind === 'unsaved' && !offline;
  let title = 'The game stopped unexpectedly';
  let text: ReactNode;
  if (offline) {
    title = 'Connection lost';
    text = (
      <>
        <p>{lastSavedLine(savedAt, stored, 'No local save was found.')}</p>
        <p>The game will load automatically when the connection returns.</p>
      </>
    );
  } else if (kind === 'load') {
    title = 'The game couldn’t load';
    text = (
      <>
        <p>{lastSavedLine(savedAt, stored, 'No local save was found.')}</p>
        <p>Check the connection and reload the game.</p>
      </>
    );
  } else if (unsaved) {
    const lost = <b>haven’t been saved</b>;
    text = (
      <p>
        {t ? (
          <>
            Changes since {t} {lost}.
          </>
        ) : (
          <>
            Recent changes {lost}. {stored ? 'The last save time is unknown.' : NO_SAVE}
          </>
        )}{' '}
        Reloading may erase them.
      </p>
    );
  } else if (!stored) text = <p>No saved progress was found in this browser. Reload to start again or import a backup.</p>;
  else text = <p>{t ? `Progress was saved at ${t}. Reload to continue from this save.` : `${UNTIMED_SAVE} Reload to continue from this save.`}</p>;
  return (
    <div className="full-screen" role="alert">
      <div>
        <Signs />
        <h2>{title}</h2>
        {text}
        {!unsaved && link}
        {!offline && (
          <div className="full-btns">
            {unsaved && can && <BackupLink of="crash" onBackup={downloadNewest} className="full-btn first" />}
            {button(unsaved ? 'Reload anyway' : 'Reload game', () => void reload(), !(unsaved && can))}
          </div>
        )}
      </div>
      <Notes ready onBackup={downloadNewest} />
    </div>
  );
}
