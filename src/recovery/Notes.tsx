// Shows the notes (notes.ts), 10% below the top. A note comes once the world is
// there, waits until the player moves or uses the mouse (so it is never missed),
// stays 3 more seconds and fades. The offline note stays until the connection is
// back; on phones, where it lies over the quest title, 6 seconds.
import { useEffect, useState } from 'react';
import { BackupLink } from '../ui';
import { dropNote, useNotes, type NoteIcon } from './notes';

const STAY_MS = 3000;
const PHONE_STAY_MS = 6000;
const FADE_MS = 250;
export const isPhone = () => window.matchMedia('(max-width: 640px)').matches;

const PATHS: Record<NoteIcon, string> = {
  ok: 'M5 12.5l4.5 4.5L19 7.5',
  back: 'M5 6v4h4M5.6 10a7 7 0 1 1-.6 4M12 8v4.5l3 1.5',
  off: 'M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.5a3 3 0 0 1 4 0M4 4l16 16',
  on: 'M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.5a3 3 0 0 1 4 0',
  disk: 'M6 4h10l3 3v13H5V5a1 1 0 0 1 1-1zM9 4v5h6V4M9.5 13.5l5 4M14.5 13.5l-5 4',
  star: 'M12 4l2.4 5 5.4.7-4 3.8 1 5.5-4.8-2.7L7.2 19l1-5.5-4-3.8 5.4-.7z',
  pencil: 'M5 19l1-4L16 5l3 3L9 18zM14 7l3 3',
  down: 'M12 4v10M8 10.5l4 4 4-4M5 15v4h14v-4',
  load: 'M19.5 12a7.5 7.5 0 1 1-2.6-5.7M17.5 3v3.8h-3.8',
};

// the player moves, clicks, taps or presses a key (a mouse event the browser
// sends on its own, the mouse standing still, doesn't count)
function onceActive(f: () => void): () => void {
  let at: { x: number; y: number } | null = null;
  const move = (e: PointerEvent) => {
    if (at && (at.x !== e.screenX || at.y !== e.screenY)) go();
    else at = { x: e.screenX, y: e.screenY };
  };
  const off = () => {
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerdown', go, true);
    window.removeEventListener('keydown', go, true);
  };
  const go = () => {
    off();
    f();
  };
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerdown', go, true);
  window.addEventListener('keydown', go, true);
  return off;
}

// the world is there: no loading screen and no closing circle over it
const worldShown = () => !document.querySelector('.boot-gate, .start-iris');

export function Notes({ ready, onBackup }: { ready: boolean; onBackup: () => void }) {
  const notes = useNotes();
  const [shown, setShown] = useState(false);
  const [out, setOut] = useState(false);
  const [held, setHeld] = useState(false); // the mouse or the focus is on it: it waits
  // (one that says what just happened first, then the others, then those that stay)
  const note = notes.find((n) => n.timed || n.icon === 'load') ?? notes.find((n) => !n.stay) ?? notes[0];
  const id = note?.id;
  useEffect(() => {
    if (shown || !ready || !id) return;
    const iv = window.setInterval(() => worldShown() && setShown(true), 100);
    return () => window.clearInterval(iv);
  }, [shown, ready, id]);
  useEffect(() => {
    if (!shown || !note) return;
    setOut(false);
    if (held) return;
    let t = 0;
    const leave = (ms: number) => {
      t = window.setTimeout(() => {
        setOut(true);
        t = window.setTimeout(() => dropNote(note.id), FADE_MS);
      }, ms);
    };
    let off = () => {};
    if (note.timed) leave(STAY_MS);
    else if (!note.stay) off = onceActive(() => leave(STAY_MS));
    else if (isPhone()) leave(PHONE_STAY_MS);
    return () => {
      off();
      window.clearTimeout(t);
    };
  }, [shown, note, held]);
  useEffect(() => setHeld(false), [id]);
  if (!note || !shown || !ready) return null;
  return (
    <div
      className={'note' + (out ? ' out' : '')}
      key={note.id}
      role="status"
      onPointerEnter={() => note.backup && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`note-icon-${note.icon}`}>
        <path d={PATHS[note.icon]} />
      </svg>
      <div className="note-text">
        <b>{note.title}</b>
        {note.lines?.map((l, i) => (
          <small key={i}>{l}</small>
        ))}
        {note.backup && <BackupLink of={note.backup} onBackup={onBackup} />}
      </div>
    </div>
  );
}
