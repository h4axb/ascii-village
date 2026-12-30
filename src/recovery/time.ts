// When the game was last saved, in the player's own local time: "at 14:05",
// "yesterday at 14:05", "on 28 Dec 2026 at 14:05". Never "3 minutes ago": a
// standing screen would soon be wrong.
const two = (n: number) => String(n).padStart(2, '0');
export const clockOf = (ms: number) => {
  const d = new Date(ms);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// day: what stands before the time ("", "yesterday", "on 28 Dec 2026").
// null: no time known (a save from before autosave), or one in the future (the
// device's clock was changed): then nothing is shown.
export function savedParts(ms: number | null | undefined, now = Date.now()): { day: string; time: string } | null {
  if (!ms || ms > now + 60_000) return null;
  const d = new Date(ms);
  const t = new Date(now);
  const y = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const day = same(d, t) ? '' : same(d, y) ? 'yesterday' : `on ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return { day, time: clockOf(ms) };
}
export function lastSavedText(ms: number | null | undefined, now?: number): string | null {
  const p = savedParts(ms, now);
  return p && `Last saved ${p.day ? p.day + ' ' : ''}at ${p.time}`;
}
