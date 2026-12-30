// When the game was last saved, in the player's own local time: "14:05", or
// with its date when it wasn't today. Never "3 minutes ago" or "yesterday": a
// standing screen would soon be wrong. The sentences around it: text.ts.
const two = (n: number) => String(n).padStart(2, '0');
export const clockOf = (ms: number) => {
  const d = new Date(ms);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// day: "" for today, else "on 28 Dec 2026".
// null: no time known (a save from before autosave), or one in the future (the
// device's clock was changed): then nothing is shown.
export function savedParts(ms: number | null | undefined, now = Date.now()): { day: string; time: string } | null {
  if (!ms || ms > now + 60_000) return null;
  const d = new Date(ms);
  const t = new Date(now);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const day = same(d, t) ? '' : `on ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  return { day, time: clockOf(ms) };
}
