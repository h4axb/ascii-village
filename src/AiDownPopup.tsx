// The workshop's popup after a craft that didn't get through: the connection
// is down, or crafting can't be reached for another (or an unknown) reason.
// Nothing is ever sent again on its own: "Return to workshop" puts the
// description back to edit, and only the player's own send starts a new
// craft. From the third failed attempt on it says that it is still down.
// CraftModal owns the state.
import { useEffect, useRef, type ReactNode } from 'react';
import type { AiDown } from './llm';
import { BackupLink, Panel, TokenTerm } from './ui';
import { useOffline } from './recovery/online';
import { lastSavedLine } from './text';

// The failed attempts in a row, kept across a reload (this tab only)
const FLAG = 'asciia-ai-down';
let fails = 0; // (storage blocked: counted for this page)
export function noteAiDown(): number {
  fails += 1;
  try {
    fails = Math.max(fails, (Number(sessionStorage.getItem(FLAG)) || 0) + 1);
    sessionStorage.setItem(FLAG, String(fails));
  } catch {
    // counted above
  }
  return fails;
}
export function clearAiDown(): void {
  fails = 0;
  try {
    sessionStorage.removeItem(FLAG);
  } catch {
    // storage blocked: nothing to clear
  }
}

export interface Down {
  info: AiDown;
  attempt: number; // how many failed in a row
  offline: boolean; // the browser had no connection when it failed
  kept?: ReactNode; // what is safe, when it isn't an unused crafting token (a paid adjustment, a recraft)
}

export function AiDownPopup({
  down,
  savedAt,
  hasSave,
  onBackup,
  onReturn,
  onLeave,
}: {
  down: Down;
  savedAt: number | null;
  hasSave: boolean;
  onBackup: () => void;
  onReturn: () => void;
  onLeave: () => void;
}) {
  const offline = useOffline(); // (it may be back while this is open)
  const again = down.attempt >= 3;
  const lost = down.offline;
  const cause = lost ? 'connection' : 'service';
  const safe = down.kept ?? (
    <>
      The <TokenTerm cause={cause} /> is safe.
    </>
  );
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  return (
    <Panel title={again ? 'Crafting is still unavailable' : lost ? 'Crafting interrupted' : 'Crafting unavailable'} className="ai-down">
      <p className="ds-panel-text">
        {again ? (
          <>{safe} Other activities are still available.</>
        ) : lost ? (
          <>
            {offline && 'The connection is down. '}
            {safe}
            {offline && (
              <>
                <br />
                Reconnect to the internet, then try again.
              </>
            )}
          </>
        ) : (
          <>{safe} Please try again later.</>
        )}
      </p>
      <p className="ds-panel-text ds-panel-sub">{lastSavedLine(savedAt, hasSave)}</p>
      {again && <p className="ds-panel-text ds-panel-sub">Back up your progress before reloading.</p>}
      <p className="ds-panel-text ds-panel-sub">
        <BackupLink of="live" onBackup={onBackup} />
      </p>
      <div className="ds-options" onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.stopPropagation();
          if (e.repeat) e.preventDefault(); // (still held from the send)
        }}>
        <button ref={first} className="ds-option sel" onClick={onReturn}>
          Return to workshop
        </button>
        <button className="ds-option" onClick={onLeave}>
          Leave workshop
        </button>
      </div>
    </Panel>
  );
}
