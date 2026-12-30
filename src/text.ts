// Shared wording helpers: counts, money, times, keys. Every place that names an
// amount or a save's time builds it here, so the same thing always reads the same.
// The voices themselves: docs/voice/System.md, Gameplay.md, Mitchy.md.
import { savedParts } from './recovery/time';

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const coins = (n: number) => plural(n, 'coin');
export const tokens = (n: number) => plural(n, 'crafting token');

// A save's time as it stands in a sentence: "14:05", or with its date when it
// isn't from today: "14:05 on 28 Dec 2026". null: no reliable time.
export function saveTime(ms: number | null | undefined, now?: number): string | null {
  const p = savedParts(ms, now);
  return p && p.time + (p.day && ` ${p.day}`);
}

// What a screen says about the save: its time, that the time is unknown, or that there is none
export const NO_SAVE = 'No progress has been saved in this browser yet.';
export const UNTIMED_SAVE = 'The previous save is available, but its time is unknown.';
export const UNTIMED = 'The save time is unavailable.';
export function lastSavedLine(at: number | null | undefined, hasSave: boolean, none = NO_SAVE): string {
  const t = saveTime(at);
  return t ? `Last saved at ${t}.` : hasSave ? UNTIMED_SAVE : none;
}

// "2 minutes", "1 minute", "40 seconds": never rounded up (no "1 minute" with 40 seconds left)
export function timeLeft(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return plural(Math.max(1, s), 'second');
  const m = Math.floor(s / 60);
  if (m < 60) return plural(m, 'minute');
  const h = Math.floor(m / 60);
  return m % 60 ? `${plural(h, 'hour')} ${plural(m % 60, 'minute')}` : plural(h, 'hour');
}

// how this player acts: the key's name on a Mac, tapping without a mouse
const nav = typeof navigator === 'undefined' ? null : navigator;
export const isMac = !!nav && /mac/i.test(nav.platform || nav.userAgent) && !(nav.maxTouchPoints > 1);
export const SAVE_KEYS = isMac ? '⌘ + S' : 'Ctrl + S';
export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches;
// a hint that names a key, and the same without a keyboard
export const byInput = (keys: string, touch: string) => (isTouch() ? touch : keys);
