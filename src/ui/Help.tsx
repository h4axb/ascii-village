// Terms with an explanation: a subtle dotted underline, the explanation in a
// small bubble on hover, keyboard focus or touch. Escape and a tap outside
// close it. Opening the help never does anything else (no download, no craft).
//
//   <Term title="…" help="…">crafting token</Term>          a word in a text
//   <BackupLink of="live" onBackup={…} />         the backup action and a "?" whose help says
//                                                 what the file holds and how to use it
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { SAVE_KEYS, isTouch } from '../text';

const EDGE = 12; // the bubble keeps this far from the screen's edge
const WIDTH = 320;
const GAP = 6; // from the underline to the bubble
const ROOM = 200; // what the longest bubble needs

function useHelp() {
  const [at, setAt] = useState<DOMRect | null>(null);
  const ref = useRef<HTMLElement | null>(null);
  const closing = useRef(0);
  const id = useId();
  const open = () => {
    window.clearTimeout(closing.current);
    if (ref.current) setAt(ref.current.getBoundingClientRect());
  };
  const close = () => {
    window.clearTimeout(closing.current);
    setAt(null);
  };
  // (a moment, so the mouse can move onto the bubble)
  const closeSoon = () => {
    window.clearTimeout(closing.current);
    closing.current = window.setTimeout(() => setAt(null), 120);
  };
  useEffect(() => () => window.clearTimeout(closing.current), []);
  const shown = !!at;
  useEffect(() => {
    if (!shown) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation(); // only the bubble closes, not the panel under it
      close();
    };
    const down = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!ref.current?.contains(t) && !t?.closest?.('.ds-help, .ds-help-mark')) close(); // (the "?" closes by its own click)
    };
    // (only what carries the word: a tap on a phone also scrolls the text field behind the panel)
    const scroll = (e: Event) => (e.target as Node).contains(ref.current) && close();
    window.addEventListener('keydown', key, true);
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', scroll, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', scroll, true);
    };
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  const bubble = (title: string, help: ReactNode) => {
    if (!at) return null;
    const w = Math.min(WIDTH, window.innerWidth - 2 * EDGE);
    // right under the underlined word, starting with it; above it where there's no room
    const left = Math.max(EDGE, Math.min(at.left, window.innerWidth - w - EDGE));
    const above = window.innerHeight - at.bottom < ROOM && at.top > ROOM;
    return createPortal(
      <span
        className="ds-help"
        role="tooltip"
        id={id}
        style={{ width: w, left, ...(above ? { bottom: window.innerHeight - at.top + GAP } : { top: at.bottom + GAP }) }}
        onPointerEnter={open}
        onPointerLeave={(e) => e.pointerType === 'mouse' && closeSoon()}
        onClick={(e) => e.stopPropagation()}
      >
        <b className="ds-help-title">{title}</b>
        {help}
      </span>,
      document.body,
    );
  };
  // hover and focus; a touch opens it by its own click
  const on = {
    onPointerEnter: (e: React.PointerEvent) => e.pointerType === 'mouse' && open(),
    onPointerLeave: (e: React.PointerEvent) => e.pointerType === 'mouse' && closeSoon(),
    onFocus: (e: React.FocusEvent) => e.target.matches(':focus-visible') && open(),
    onBlur: close,
    'aria-describedby': shown ? id : undefined,
  };
  return { ref, open, close, shown, bubble, on };
}

export function Term({ title, help, children }: { title: string; help: ReactNode; children: ReactNode }) {
  const h = useHelp();
  return (
    <>
      <button
        type="button"
        ref={(el) => void (h.ref.current = el)}
        className="ds-term"
        {...h.on}
        onClick={(e) => {
          e.stopPropagation();
          h.open();
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.stopPropagation(); // (Enter picks the panel's option otherwise)
          e.preventDefault();
          h.open();
        }}
      >
        {children}
      </button>
      {h.bubble(title, <span className="ds-help-text">{help}</span>)}
    </>
  );
}

// ---- crafting token ----
const TOKEN_HELP = {
  connection: 'Once the connection is back, review the description, make any changes and send it again.',
  service: 'When crafting is available, edit the description if needed, then resend it.',
};
export const TokenTerm = ({ cause }: { cause: keyof typeof TOKEN_HELP }) => <Term title="Crafting token" help={TOKEN_HELP[cause]}>crafting token</Term>;

// ---- the backup ----
// what the file would hold: the running game, the last save, or what a crash left
export type BackupOf = 'live' | 'stored' | 'crash';
const WHAT: Record<BackupOf, string> = {
  live: 'to download a copy of the current game.',
  stored: 'to download a copy of the last save.',
  crash: 'to download the last recoverable game state.',
};
export function BackupHelp({ of }: { of: BackupOf }) {
  return (
    <>
      <span className="ds-help-text">
        {isTouch() ? (
          'Tap the backup link to save a copy on this device.'
        ) : (
          <>
            Press{' '}
            {SAVE_KEYS.split(' + ').map((k, i) => (
              <Fragment key={k}>
                {i > 0 && ' + '}
                <kbd className="ds-kbd">{k}</kbd>
              </Fragment>
            ))}{' '}
            {WHAT[of]}
          </>
        )}
      </span>
      <span className="ds-help-text">
        To restore it, choose <b>Import save</b> on the start screen and select the downloaded .json file.
      </span>
    </>
  );
}
export function BackupLink({
  of,
  onBackup,
  className = 'ds-backup',
}: {
  of: BackupOf;
  onBackup: () => void;
  className?: string; // a full button: its own class
}) {
  const h = useHelp();
  return (
    <span className="ds-backup-wrap">
      <button
        type="button"
        ref={(el) => void (h.ref.current = el)}
        className={className}
        onClick={(e) => {
          e.stopPropagation();
          h.close();
          onBackup();
        }}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.stopPropagation()}
      >
        <span className="ds-backup-word">Download a backup</span>
      </button>
      {/* the link only downloads; the "?" explains, on hover, focus or tap */}
      <button
        type="button"
        className="ds-help-mark"
        aria-label="About backups"
        {...h.on}
        onClick={(e) => {
          e.stopPropagation();
          // (a mouse has opened it by hovering already)
          if (h.shown && (e.nativeEvent as PointerEvent).pointerType !== 'mouse') h.close();
          else h.open();
        }}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.stopPropagation()}
      >
        ?
      </button>
      {h.bubble('Download a backup', <BackupHelp of={of} />)}
    </span>
  );
}
