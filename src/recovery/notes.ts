// The short notes at the top of the screen (Notes.tsx): what was restored, the
// connection, saving, discoveries. One at a time, in the order they came.
import { useSyncExternalStore, type ReactNode } from 'react';

import type { BackupOf } from '../ui';

export type NoteIcon = 'ok' | 'back' | 'off' | 'on' | 'disk' | 'star' | 'pencil' | 'down' | 'load';
export interface Note {
  id: string;
  icon: NoteIcon;
  title: string;
  lines?: ReactNode[]; // one paragraph each
  backup?: BackupOf; // the last row is the backup action
  timed?: boolean; // goes 3 seconds after it came, without waiting for the player
  // stays until it is taken away; other notes show in between
  stay?: boolean;
}
let list: readonly Note[] = [];
const subs = new Set<() => void>();
const set = (l: readonly Note[]) => {
  list = l;
  subs.forEach((f) => f());
};
// (the same note twice: the new one replaces it)
export const addNote = (n: Note) => set([...list.filter((x) => x.id !== n.id), n]);
export const dropNote = (id: string) => list.some((n) => n.id === id) && set(list.filter((n) => n.id !== id));
export const clearNotes = () => set([]);
const get = () => list;
export const useNotes = () =>
  useSyncExternalStore((f) => {
    subs.add(f);
    return () => void subs.delete(f);
  }, get);

export const OFFLINE_NOTE: Note = {
  id: 'offline',
  icon: 'off',
  title: 'Connection lost',
  lines: ['The game is still playable. Crafting and Mitchy’s horoscope need an internet connection.'],
  stay: true,
};

// The browser says nothing about a finished download, so the note only says
// that it started (never "downloaded")
export const backupNote = () => addNote({ id: 'backup', icon: 'down', title: 'Backup download started', timed: true });
