// The birthday field in Mitchy's chat (new design; MitchyTalk.tsx): typed as
// 05.04.1996. Only digits go in, the dots set themselves after the day and the
// month. A date that can't be right shakes the field and stays in it, so the
// player can correct it.
import { forwardRef, useLayoutEffect, useRef, useState } from 'react';

// "05041996" → "05.04.1996"; `typing`: the dot already follows a finished pair
const dotted = (digits: string, typing: boolean) => {
  const [d, m, y] = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)];
  return d + (m || (typing && d.length === 2) ? '.' : '') + m + (y || (typing && m.length === 2) ? '.' : '') + y;
};

// "05.04.1996" → "1996-04-05"; null = not a full or not a real date (31.02.)
export function birthIso(text: string): string | null {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T12:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : null;
}

export const BirthField = forwardRef<HTMLInputElement, {
  value: string;
  invalid: boolean;
  describedBy?: string;
  onChange: (text: string) => void;
  onLeave: () => void;
}>(function BirthField({ value, invalid, describedBy, onChange, onLeave }, ref) {
  const own = useRef<HTMLInputElement | null>(null);
  const caret = useRef<number | null>(null); // digits before the caret, kept while the dots move
  const [, redraw] = useState(0);
  useLayoutEffect(() => {
    const el = own.current;
    if (caret.current === null || !el) return;
    let at = 0;
    for (let n = caret.current; n > 0 && at < el.value.length; at++) if (/\d/.test(el.value[at])) n--;
    if (el.value[at] === '.' && el.value.length > value.replace(/\D/g, '').length && at === el.value.length - 1) at++;
    caret.current = null;
    el.setSelectionRange(at, at);
  });
  return (
    <input
      ref={(el) => {
        own.current = el;
        if (typeof ref === 'function') ref(el);
        else if (ref) ref.current = el;
      }}
      type="text"
      aria-label="Birthday: day, month, year"
      inputMode="numeric"
      autoComplete="off"
      placeholder="DD.MM.YYYY"
      value={value}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onChange={(e) => {
        const el = e.target;
        let raw = el.value;
        let before = raw.slice(0, el.selectionStart ?? raw.length).replace(/\D/g, '').length;
        // "5." is the 5th: the zero comes by itself
        raw = raw.replace(/^(\d)\.$/, (_, d: string) => (before++, `0${d}.`)).replace(/^(\d{2}\.)(\d)\.$/, (_, d: string, m: string) => (before++, `${d}0${m}.`));
        const digits = raw.replace(/\D/g, '');
        if (digits.length > 8) return redraw((n) => n + 1); // full: take something out first
        const typing = digits.length > value.replace(/\D/g, '').length;
        caret.current = before;
        onChange(dotted(digits, typing));
        redraw((n) => n + 1);
      }}
      onBlur={onLeave}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') e.stopPropagation(); // typing stays out of the world
      }}
    />
  );
});
