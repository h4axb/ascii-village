// "Something went wrong": only when the game could not repair itself, or when a
// game file didn't arrive. Says when the progress was saved and what to do.
import { useEffect, useState } from 'react';
import { downloadSaveFile, loadSave, liveSnapshot } from '../save';
import { BackupHint } from './Notes';
import { Signs } from './Signs';
import { savedParts } from './time';

export type ErrorKind = 'saved' | 'unsaved' | 'load';

// what is newer: the running game's state, else the save
export function downloadNewest() {
  const s = liveSnapshot() ?? loadSave();
  if (s) downloadSaveFile(s);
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
  const [offline, setOffline] = useState(false);
  const has = !!(liveSnapshot() ?? loadSave());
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

  const p = savedParts(savedAt);
  const when = p && (
    <>
      {p.day && `${p.day} `}at <b>{p.time}</b>
    </>
  );
  const backup = <BackupHint onBackup={downloadNewest} before={{ keys: ', or press ', link: ' or ' }} after="." />;
  const button = (label: string, run: () => void, first: boolean) => (
    <button className={'full-btn' + (first ? ' first' : '')} onClick={run}>
      {label}
    </button>
  );
  return (
    <div className="full-screen" role="alert">
      <div>
        <Signs />
        <h2>Something went wrong</h2>
        {offline ? (
          <p>You’re offline. The game loads by itself once you’re connected again.</p>
        ) : kind === 'unsaved' ? (
          <p>
            {p ? (
              <>
                Your progress since {p.day && `${p.day} `}
                <b>{p.time}</b> could not be saved.
              </>
            ) : (
              'Your progress could not be saved.'
            )}{' '}
            Download a backup before you reload, so nothing is lost.
          </p>
        ) : (
          <p>
            {kind === 'load' && 'An unexpected error interrupted your game. '}
            {has && (when ? <>Your progress was saved {when}. </> : 'Your progress is saved. ')}
            {kind === 'load' || !has ? 'Reload to continue' : 'Reload the game to continue where you left off'}
            {has ? backup : '.'}
          </p>
        )}
        {!offline && (
          <div className="full-btns">
            {kind === 'unsaved' ? (
              <>
                {button('Download backup', downloadNewest, true)}
                {button('Reload game', () => void reload(), false)}
              </>
            ) : (
              button('Reload game', () => void reload(), true)
            )}
          </div>
        )}
      </div>
    </div>
  );
}
