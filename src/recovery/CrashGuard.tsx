// The game repairs itself after a crash (an error while drawing). It saves its
// last working state, starts again under the loading animation and says so in a
// note. If the newest save is what makes it crash, the one before is loaded. It
// gives up after a few tries (ErrorScreen.tsx), so it never restarts forever.
import { Component, Fragment, type ReactNode } from 'react';
import { showLoader } from '../boot';
import { lastSavedAt, liveSnapshot, restorePrevious, setLiveSnapshot, writeSave } from '../save';
import { ErrorScreen, type ErrorKind } from './ErrorScreen';
import { addNote, clearNotes } from './notes';
import { UNTIMED, saveTime } from '../text';

const LOADER_MS = 1200; // the loading animation shows at least this long
const EARLY_MS = 8000; // a crash this soon after the start is the save's own
const WINDOW_MS = 3 * 60_000;
const MAX_RESTARTS = 3;

let startedAt: number | null = null; // the running game's start (null: the start screen)
export const gameStarted = () => {
  startedAt = performance.now();
};
export const gameLeft = () => {
  startedAt = null;
};
let crashes: number[] = [];
let usedPrevious = false;

export const restoredNote = (at: number | null) => {
  const t = saveTime(at);
  addNote({
    id: 'restored',
    icon: 'back',
    title: 'Progress restored',
    lines: [t ? `The game resumed from the last save at ${t}.` : `The game resumed from the last save. ${UNTIMED}`],
  });
};
export const previousNote = (at: number | null) => {
  const t = saveTime(at);
  addNote({
    id: 'restored',
    icon: 'back',
    title: 'Earlier save restored',
    lines: [t ? `The game resumed from the save at ${t}. More recent changes may be missing.` : `${UNTIMED} Some recent changes may be missing.`],
  });
};

export class CrashGuard extends Component<{ children: ReactNode }, { n: number; crashed: boolean; error: { kind: ErrorKind; at: number | null } | null }> {
  state = { n: 0, crashed: false, error: null as { kind: ErrorKind; at: number | null } | null };
  static getDerivedStateFromError() {
    return { crashed: true };
  }
  componentDidCatch(err: Error) {
    // to the run log (quest/runlog.ts listens for page errors)
    window.reportError?.(err);
    const now = performance.now();
    const inGame = startedAt !== null;
    const early = startedAt === null || now - startedAt < EARLY_MS;
    startedAt = null;
    crashes = [...crashes.filter((t) => now - t < WINDOW_MS), now];
    if (crashes.length === 1) usedPrevious = false;

    // the last working state, unless the game had only just loaded it
    let lost = false;
    const live = liveSnapshot();
    if (live && !early) lost = !writeSave(live).ok;
    const at = lastSavedAt();
    clearNotes();
    if (early && crashes.length > 1) {
      const prev = usedPrevious ? null : restorePrevious();
      if (!prev) return this.giveUp(lost, at);
      usedPrevious = true;
      previousNote(prev.savedAt ?? null);
      return this.restart();
    }
    // (progress that couldn't be saved would be gone after a restart)
    if (lost || crashes.length > MAX_RESTARTS) return this.giveUp(lost, at);
    // (that state was broken itself: the last good save it is)
    if (inGame && at !== null) (live || early ? restoredNote : previousNote)(at);
    this.restart();
  }
  giveUp(lost: boolean, at: number | null) {
    this.setState({ error: { kind: lost ? 'unsaved' : 'saved', at } });
  }
  restart = () => {
    setLiveSnapshot(null);
    const loader = showLoader();
    window.setTimeout(() => {
      this.setState((s) => ({ n: s.n + 1, crashed: false, error: null }));
      // it goes once the world is drawn under it
      const t0 = performance.now();
      const check = () => {
        if (document.querySelector('.player-rig, .landing, .full-screen') || performance.now() - t0 > 8000)
          requestAnimationFrame(() => requestAnimationFrame(() => void loader.done()));
        else requestAnimationFrame(check);
      };
      check();
    }, LOADER_MS);
  };
  render() {
    const { n, crashed, error } = this.state;
    if (error)
      return (
        <ErrorScreen
          kind={error.kind}
          savedAt={error.at}
          onRetry={() => {
            crashes = [];
            this.restart();
          }}
        />
      );
    if (crashed) return null; // under the loading animation
    return <Fragment key={n}>{this.props.children}</Fragment>;
  }
}
