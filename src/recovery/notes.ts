// The short notes at the top of the screen (Notes.tsx): what was restored, the
// connection, saving, discoveries. One at a time, in the order they came.
import { useSyncExternalStore } from 'react';

export type NoteIcon = 'ok' | 'back' | 'off' | 'on' | 'disk' | 'star';
export interface Note {
  id: string;
  icon: NoteIcon;
  title: string;
  lines?: string[];
  backup?: boolean; // the last line offers the backup (Ctrl S, or a link on phones)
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
  title: 'You’re offline',
  lines: ['Crafting and Mitchy’s horoscope are temporarily unavailable.'],
  stay: true,
};
