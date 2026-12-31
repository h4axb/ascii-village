// The quest overlay under the clock (top-left): the questline, the current
// objective (icon, title, optional counter) and one line of subtext. It
// slides closed to a bookmark tab; a second bookmark under it opens the
// game's controls in the same sliding card. Presentational; App.tsx owns the
// state and decides when it shows.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { Objective } from './quests';
import { PixelIcon } from '../ui/PixelIcon';
import { NEW_DESIGN } from '../design';
import { bezier } from '../gardenLoader';

// A finished step's beat (see QuestPanel): crossed out, then slid out, then
// the next step slides in. Played only while the quest view is showing.
export const STEP_DONE_MS = 2200;
const STEP_SLIDE_MS = 350;

export type QuestView = 'quest' | 'controls';

// The keys of one control: letters / words as key caps, 'Mouse' and
// 'Click' as a small mouse drawing
export function KeyCaps({ keys }: { keys: string[] }) {
  return (
    <span className="qp-keys">
      {keys.map((k, i) =>
        k === 'Mouse' || k === 'Click' || k === 'Mouse wheel' ? (
          <MouseIcon key={i} wheel={k === 'Mouse wheel'} />
        ) : (
          <kbd key={i} className={'qp-key' + (k.length > 2 ? ' wide' : '')}>
            {k}
          </kbd>
        ),
      )}
    </span>
  );
}

function MouseIcon({ wheel }: { wheel?: boolean }) {
  return (
    <svg className="qp-mouse" viewBox="0 0 16 22" width="16" height="22" aria-label={wheel ? 'mouse wheel' : 'mouse'}>
      <rect x="1.5" y="1.5" width="13" height="19" rx="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 1.5v6.5M1.5 8h13" stroke="currentColor" strokeWidth="1.1" />
      {wheel ? (
        <rect x="6.6" y="3.4" width="2.8" height="3.6" rx="1.3" fill="currentColor" />
      ) : (
        <path d="M2 8V7.5A6 6 0 0 1 8 2v6z" fill="currentColor" opacity="0.55" />
      )}
    </svg>
  );
}

// The quest bookmark: a clipboard with its list ticked off in green
const CLIPBOARD = [
  '......OOOOO......',
  '......OgOgO......',
  '.OOOOOgggggOOOOO.',
  '.OBBBOGGGGGOBBBO.',
  '.OBOOOOOOOOOOOBO.',
  '.OBOPPPPPPPPPOBO.',
  '.OBOPPPPCPPPPOBO.',
  '.OBOPCPCPPKKKOBO.',
  '.OBOPPCPPPPPPOBO.',
  '.OBOPPPPPPPPPOBO.',
  '.OBOPPPPCPPPPOBO.',
  '.OBOPCPCPPKKKOBO.',
  '.OBOPPCPPPPPPOBO.',
  '.OBOPPPPPPPPPOBO.',
  '.OBOPPPPCPPPPOBO.',
  '.OBOPCPCPPKKKOBO.',
  '.OBOPPCPPPPPPOBO.',
  '.OBOPPPPPPPPPOBO.',
  '.OBOOOOOOOOOOOBO.',
  '.OBBBBBBBBBBBBBO.',
  '.OOOOOOOOOOOOOOO.',
];
const CLIPBOARD_COLORS = {
  O: '#2a1f17',
  B: '#8a5a35',
  G: '#5f5f5c',
  g: '#8f8f8a',
  P: 'var(--ds-select)',
  K: '#2a1f17',
  C: 'var(--ds-go)',
};
function ClipboardIcon() {
  return <PixelIcon map={CLIPBOARD} colors={CLIPBOARD_COLORS} />;
}

// The controls bookmark: the W A S D keycaps, bevelled like real keys, in
// the panel's own olive and cream (ui.css .qp-tab sets the --qp-key-*)
const WASD = [
  '........OOOOO........',
  '.......OLLLLLO.......',
  '.......OTFFFTO.......',
  '.......OTFFFTO.......',
  '.......OTFTFTO.......',
  '.......OTTFTTO.......',
  '.......OTFFFTO.......',
  '.......ODDDDDO.......',
  '........OOOOO........',
  '.OOOOO..OOOOO..OOOOO.',
  'OLLLLLOOLLLLLOOLLLLLO',
  'OFFTFFOOFTTTFOOFTTFFO',
  'OFTFTFOOFTFFFOOFTFTFO',
  'OFTTTFOOFTTTFOOFTFTFO',
  'OFTFTFOOFFFTFOOFTFTFO',
  'OFTFTFOOFTTTFOOFTTFFO',
  'ODDDDDOODDDDDOODDDDDO',
  '.OOOOO..OOOOO..OOOOO.',
];
const WASD_COLORS = {
  O: 'var(--qp-key-out)',
  L: 'var(--qp-key-light)',
  F: 'var(--qp-key-face)',
  D: 'var(--qp-key-dark)',
  T: 'var(--qp-key-letter)',
};
function WasdIcon() {
  return <PixelIcon map={WASD} colors={WASD_COLORS} />;
}
function BulbIcon() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.2 1.1 2v.7h5v-.7c0-.8.4-1.5 1.1-2A6 6 0 0 0 12 3.5z" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
function QuestPanelV1({
  objective,
  task,
  sub,
  progress,
  open,
  view,
  controls,
  onToggle,
  onControls,
  onHint,
  hintBusy,
  blinkControls,
  blinkQuest,
  seen,
  onSeen,
}: {
  onHint?: () => void; // the light bulb: play this step's hint
  hintBusy?: boolean; // a hint is playing
  blinkControls?: boolean; // the Controls bookmark blinks (a hint)
  blinkQuest?: boolean; // the Quest bookmark blinks (the way back from the controls)
  // the step the player last saw in the quest view; when it isn't the current
  // one, it was finished meanwhile: its beat plays, then onSeen(current)
  seen?: Objective | null;
  onSeen?: (id: string) => void;
  objective: Objective;
  task?: string; // overrides objective.task (e.g. once the boat is crafted)
  sub?: string; // overrides objective.sub
  progress?: { n: number; of: number };
  open: boolean;
  view: QuestView;
  controls: [string, string[]][];
  onToggle: () => void; // the quest bookmark
  onControls: () => void; // the controls bookmark
}) {
  // the finished step's beat: 'done' (crossed out) → 'out' → 'in' (the next)
  const [phase, setPhase] = useState<'idle' | 'done' | 'out' | 'in'>('idle');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const showing = open && view === 'quest';
  const pending = !!seen && seen.id !== objective.id;
  useEffect(() => {
    if (!showing || !pending || phase !== 'idle') return;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    setPhase('done');
    at(STEP_DONE_MS, () => setPhase('out'));
    at(STEP_DONE_MS + STEP_SLIDE_MS, () => {
      setPhase('in');
      onSeen?.(objective.id);
    });
    at(STEP_DONE_MS + 2 * STEP_SLIDE_MS, () => setPhase('idle'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showing, pending, phase]);
  // what the card shows: the finished step during its beat, else the current
  const finished = (phase === 'done' || phase === 'out') && seen ? seen : null;
  const shown = finished ?? objective;

  let body: ReactNode;
  if (view === 'controls')
    body = (
      <>
        <div className="qp-line">CONTROLS</div>
        <ul className="qp-controls">
          {controls.map(([label, keys]) => (
            <li key={label}>
              <KeyCaps keys={keys} />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </>
    );
  else
    body = (
      <div className={'qp-body' + (finished ? ' done' : '') + (phase === 'out' ? ' out' : phase === 'in' ? ' in' : '')}>
        {/* the step's title (the questline's own title and intro aren't
            shown in the panel), the hint's light bulb on its right */}
        <div className="qp-head">
          <div className="qp-title">
            {finished && <span className="qp-check">✓ </span>}
            {shown.title}
          </div>
          {onHint && (
            <button className="qp-hint" onClick={onHint} disabled={hintBusy} aria-label="hint" title="Hint">
              <BulbIcon />
            </button>
          )}
        </div>
        <div className="qp-task">
          {shown.icon && <span className="qp-icon">{shown.icon}</span>}
          <span className="qp-strike">{finished ? shown.task : (task ?? objective.task)}</span>
        </div>
        {progress && !finished && (
          <div className="qp-progress">
            <span>
              {Math.min(progress.n, progress.of)} / {progress.of}
            </span>
            <span className="qp-bar">
              <span style={{ width: `${(Math.min(progress.n, progress.of) / progress.of) * 100}%` }} />
            </span>
          </div>
        )}
        <p className="qp-sub">
          <span className="qp-strike">{finished ? shown.sub : (sub ?? objective.sub)}</span>
        </p>
      </div>
    );

  return (
    <div className={'qp' + (open ? ' open' : '')}>
      <div className="qp-card" aria-hidden={!open}>
        {body}
      </div>
      <div className="qp-tabs">
        <button
          className={'qp-tab' + (open && view === 'quest' ? ' on' : '') + (blinkQuest ? ' blink' : '')}
          onClick={onToggle}
          aria-label={open && view === 'quest' ? 'hide the quest' : 'show the quest'}
          title="Quest"
        >
          <ClipboardIcon />
        </button>
        <button
          className={'qp-tab' + (open && view === 'controls' ? ' on' : '') + (blinkControls ? ' blink' : '')}
          onClick={onControls}
          aria-label="controls"
          title="Controls"
        >
          <WasdIcon />
        </button>
      </div>
    </div>
  );
}

type QuestPanelProps = Parameters<typeof QuestPanelV1>[0];

// The new design (html.ds-v2) gets the tear-off notepad (QuestPanelV2), /alt the old card.
export function QuestPanel(props: QuestPanelProps) {
  return NEW_DESIGN ? <QuestPanelV2 {...props} /> : <QuestPanelV1 {...props} />;
}

// ---- the new design: a tear-off notepad ------------------------------------------------------
// An orange head, a dashed tear line under it, the step below; the sheet's bottom right corner
// lifts off the pages under it (StackArt). The bookmarks are post-its at its right edge: the picked one lies on the paper
// (no bottom edge), the other one under it. Clicking the picked one folds the paper off to the
// left: the bookmarks stay at the screen edge, the hint pops up above them.
// A finished step: its title and icon are struck through, then the sheet (with the picked
// bookmark stuck on it) is torn off at the dashed line, down to the right in an arc; under it
// the darker page, then a fresh page with a new bookmark, then the next step fades in.
const V2_STRIKE_MS = 300; // the line through icon + title
const V2_HOLD_MS = 180; // a breath before the rip
const V2_FRESH_AT = 380; // after the rip starts: the fresh page lays on
const V2_FRESH_MS = 140;
const V2_IN_MS = 200; // the next step fades in
const V2_FOLD_MS = 240; // folding the paper in or out, and gliding between quest and controls
const pageEase = bezier(0.65, 0, 0.35, 1); // the bookmarks' curve (design-v2.css .qn --ease)
// the post-it: 90 x 42, a notch at the end; out of the card 48 px, picked 66 px
const TAB_PATH = 'M3 0H87.4Q90 0 89 2.4L80.7 19.5Q80 21 80.7 22.5L89 39.6Q90 42 87.4 42H3Q0 42 0 39V3Q0 0 3 0Z';
const KEYBOARD_PATH =
  'M4.4 3h15.2a3.4 3.4 0 0 1 3.4 3.4v9.2a3.4 3.4 0 0 1 -3.4 3.4h-15.2a3.4 3.4 0 0 1 -3.4 -3.4v-9.2a3.4 3.4 0 0 1 3.4 -3.4z' +
  [4.9, 8.2, 11.5, 14.8, 18.1].map((x) => `M${x} 6.4h0.8a0.6 0.6 0 0 1 0.6 0.6v0.8a0.6 0.6 0 0 1 -0.6 0.6h-0.8a0.6 0.6 0 0 1 -0.6 -0.6v-0.8a0.6 0.6 0 0 1 0.6 -0.6z`).join('') +
  [6.55, 9.85, 13.15, 16.45].map((x) => `M${x} 9.7h0.8a0.6 0.6 0 0 1 0.6 0.6v0.8a0.6 0.6 0 0 1 -0.6 0.6h-0.8a0.6 0.6 0 0 1 -0.6 -0.6v-0.8a0.6 0.6 0 0 1 0.6 -0.6z`).join('') +
  'M8.5 13.3h7a1 1 0 0 1 1 1v0a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-0a1 1 0 0 1 1 -1z';
function TabArt({ kind }: { kind: 'quest' | 'controls' }) {
  // the icon always at the same place in the post-it (centre x 61), in the part that shows
  return (
    <svg width="94" height="45" viewBox="0 0 94 45" aria-hidden>
      <path className="qn-tab-edge" d={TAB_PATH} />
      <path className="qn-tab-face" d={TAB_PATH} />
      {kind === 'quest' ? (
        <svg x="50" y="10" width="22" height="22" viewBox="0 0 22 22" className="qn-tab-icon">
          {[5.5, 11, 16.5].map((y) => (
            <g key={y}>
              <circle cx="4.6" cy={y} r="1.9" />
              <rect x="8.6" y={y - 1.6} width="10.4" height="3.2" rx="1.6" />
            </g>
          ))}
        </svg>
      ) : (
        <svg x="49" y="10" width="24" height="22" viewBox="0 0 24 22" className="qn-tab-icon">
          <path fillRule="evenodd" d={KEYBOARD_PATH} />
        </svg>
      )}
    </svg>
  );
}
// the notepad's sheets, drawn as one picture so no edge of one shows beside another: the top sheet
// (w x h) ends in a corner that bends up and a little out to the right; the pages under it are
// straight, their right edge PAGE_IN px inside the card's, stacked as in PAGES
const LIFT = 9; // the corner's tip, above the sheet's bottom edge
const LIFT_OUT = 3.5; // ... and right of its right edge
const PAGE_IN = 3;
// top to bottom: how much of each page shows (closer together further down, as in perspective) and
// its colour, a little warmer each
const PAGES: [number, string][] = [
  [4, '#f7f2e5'],
  [4, '#f6ecd9'],
  [3, '#f4e6cc'],
  [2, '#f3e0c0'],
];
const pageY = (i: number) => PAGES.slice(0, i).reduce((y, [gap]) => y + gap, 0);
const TEAR_Y = 71; // the dashed line: a finished sheet is torn off here
// right edge, tip, bottom edge back to the left; from the point (w, top) on
const liftPath = (w: number, h: number) =>
  `V${h - 52}C${w} ${h - 34} ${w + 1.2} ${h - 22} ${w + LIFT_OUT} ${h - LIFT}C${w - 18} ${h - 2.6} ${w - 42} ${h} ${w - 76} ${h}H0Z`;
function StackArt({ w, h }: { w: number; h: number }) {
  if (!w) return null;
  const r = w - PAGE_IN;
  return (
    <svg className="qn-stack" width={w + 4} height={h + pageY(PAGES.length)} aria-hidden>
      {PAGES.map(([gap, fill], i) => (
        <g key={fill}>
          <rect y={h + pageY(i)} width={r} height={gap} fill={fill} />
          {i > 0 && <rect className="qn-line" y={h + pageY(i)} width={r} height="1" />}
        </g>
      ))}
      {/* the shade in the gap under the lifted corner, running out as the line under the sheet */}
      <path className="qn-shade" d={`M0 ${h - 14}H${r}V${h + 1}H0Z`} />
      <path className="qn-sheet" d={`M0 40H${w}${liftPath(w, h)}`} />
    </svg>
  );
}
// the torn-off sheet's outline: teeth along the top, the lifted corner at the bottom
const tornPath = (w: number, h: number) => {
  let d = 'M0 2';
  for (let x = 0; x < w; x += 6) d += `L${x} ${(x / 6) % 2 ? 0 : 3}`;
  return `path('${d}L${w} 0${liftPath(w, h)}')`;
};

// a click on the panel's buttons doesn't take the keyboard's focus: the game's keys keep working,
// and the browser draws no focus frame round the bookmark once you walk on
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

function QuestPanelV2({
  objective,
  task,
  sub,
  progress,
  open,
  view,
  controls,
  onToggle,
  onControls,
  onHint,
  hintBusy,
  blinkControls,
  blinkQuest,
  seen,
  onSeen,
}: QuestPanelProps) {
  const [phase, setPhase] = useState<'idle' | 'strike' | 'rip' | 'fresh' | 'in'>('idle');
  const timers = useRef<number[]>([]);
  const cardRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // the card's size (one width, its height follows its text): what hangs on its right edge follows it (--cw), the
  // sheets are drawn to it
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const card = cardRef.current;
    const root = rootRef.current;
    if (!card || !root) return;
    const measure = () => {
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      root.style.setProperty('--cw', w + 'px');
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(card);
    return () => ro.disconnect();
  }, []);
  // quest <-> controls: the page glides to its new height and its text fades in while the
  // bookmarks slide; nothing else moves
  const viewWas = useRef(view);
  const glide = useRef(0);
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card || viewWas.current === view) return;
    viewWas.current = view;
    window.cancelAnimationFrame(glide.current);
    card.style.height = '';
    const from = size.h; // (as last drawn: the new text is already in)
    const to = card.offsetHeight;
    if (!open || !from || from === to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    card.style.height = from + 'px';
    const t0 = performance.now();
    card.querySelectorAll('.qn-title, .qn-body, .qn-controls').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: V2_FOLD_MS, easing: 'ease-out' }));
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / V2_FOLD_MS));
      const h = Math.round(from + (to - from) * pageEase(k));
      card.style.height = k < 1 ? h + 'px' : '';
      flushSync(() => setSize((z) => ({ ...z, h }))); // the drawn page in the same frame as its text
      if (k < 1) glide.current = window.requestAnimationFrame(step);
    };
    glide.current = window.requestAnimationFrame(step);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.cancelAnimationFrame(glide.current), []);
  const fxRef = useRef<HTMLDivElement>(null);
  const questTabRef = useRef<HTMLButtonElement>(null);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const showing = open && view === 'quest';
  const pending = !!seen && seen.id !== objective.id;

  // the finished step's beat
  useEffect(() => {
    if (!showing || !pending || phase !== 'idle') return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    const ripAt = reduce ? 0 : V2_STRIKE_MS + V2_HOLD_MS;
    const freshAt = ripAt + (reduce ? 120 : V2_FRESH_AT);
    const inAt = freshAt + (reduce ? 120 : V2_FRESH_MS);
    setPhase('strike');
    at(ripAt, () => {
      const card = cardRef.current;
      const fx = fxRef.current;
      if (!card || !fx) return;
      const w = card.offsetWidth;
      const h = Math.max(0, card.offsetHeight - TEAR_Y);
      const sheet = document.createElement('div');
      sheet.className = 'qn-rip';
      sheet.style.height = h + 'px';
      const paper = document.createElement('div');
      paper.className = 'qn-rip-paper';
      paper.style.clipPath = tornPath(w, h);
      const copy = card.cloneNode(true) as HTMLElement;
      copy.className = 'qn-card qn-rip-copy';
      copy.style.width = w + 'px';
      copy.removeAttribute('aria-hidden');
      paper.appendChild(copy);
      sheet.appendChild(paper);
      // the picked bookmark is stuck on the sheet and goes with it
      const tab = questTabRef.current?.cloneNode(true) as HTMLElement | undefined;
      if (tab) {
        tab.className = 'qn-tab qn-tab-q on qn-rip-tab';
        tab.removeAttribute('aria-label');
        sheet.appendChild(tab);
      }
      fx.replaceChildren(sheet);
      setPhase('rip');
      if (reduce) sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      else
        sheet.animate(
          [
            { transform: 'translate(0,0) rotate(0deg)', opacity: 1, offset: 0 },
            { transform: 'translate(6px,6px) rotate(5deg)', opacity: 1, offset: 0.16 },
            { transform: 'translate(16px,22px) rotate(13deg)', opacity: 1, offset: 0.48 },
            { transform: 'translate(18px,26px) rotate(14deg)', opacity: 1, offset: 0.7 },
            { transform: 'translate(22px,34px) rotate(16deg)', opacity: 0, offset: 1 },
          ],
          { duration: 540, easing: 'cubic-bezier(.3,0,.25,1)', fill: 'forwards' },
        );
    });
    at(freshAt, () => setPhase('fresh')); // the page under it lightens to a fresh sheet (CSS)
    at(inAt, () => {
      fxRef.current?.replaceChildren();
      setPhase('in');
      onSeen?.(objective.id);
    });
    at(inAt + V2_IN_MS, () => setPhase('idle'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showing, pending, phase]);

  // the hint: hides at once when the paper folds in or out, pops up at its new place once there
  const [hintEdge, setHintEdge] = useState(!open);
  const [hintHidden, setHintHidden] = useState(false);
  const firstFold = useRef(true);
  useEffect(() => {
    if (firstFold.current) {
      firstFold.current = false;
      return;
    }
    setHintHidden(true);
    const t = window.setTimeout(() => {
      setHintEdge(!open);
      setHintHidden(false);
    }, V2_FOLD_MS);
    return () => window.clearTimeout(t);
  }, [open]);

  const finished = (phase === 'strike' || phase === 'rip' || phase === 'fresh') && seen ? seen : null;
  const shown = finished ?? objective;
  const controlsView = view === 'controls';
  // the quest bookmark blinks softly while a finished step waits to be seen (or as a hint)
  const nudgeQuest = blinkQuest || (pending && !showing);

  return (
    <div ref={rootRef} className={'qn' + (open ? '' : ' col') + (phase !== 'idle' ? ' beat-' + phase : '')}>
      <div className="qn-slide">
      <div className="qn-paper">
        <div className="qn-head-bg" />
        <StackArt w={size.w} h={size.h} />
        <div className="qn-card" ref={cardRef} aria-hidden={!open}>
          <div className="qn-head">
            <span className="qn-title">{controlsView ? 'Controls' : shown.title}</span>
          </div>
          <div className="qn-tear" />
          {controlsView ? (
            <ul className="qn-controls">
              {controls.map(([label, keys]) => (
                <li key={label}>
                  <KeyCaps keys={keys} />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="qn-body">
              <div className="qn-task">
                <span className={'qn-tt' + (finished ? ' struck' : '')}>
                  {shown.icon && <span className="qn-icon">{shown.icon}</span>}
                  {finished ? shown.task : (task ?? objective.task)}
                </span>
              </div>
              {progress && !finished && (
                <div className="qn-progress">
                  <span>
                    {Math.min(progress.n, progress.of)} / {progress.of}
                  </span>
                  <span className="qn-bar">
                    <span style={{ width: `${(Math.min(progress.n, progress.of) / progress.of) * 100}%` }} />
                  </span>
                </div>
              )}
              <p className="qn-sub">{finished ? shown.sub : (sub ?? objective.sub)}</p>
            </div>
          )}
        </div>
        <div className="qn-fx" ref={fxRef} />
        <div className="qn-ring" />
      </div>
      <button
        ref={questTabRef}
        className={'qn-tab qn-tab-q' + (open && !controlsView ? ' on' : '') + (nudgeQuest ? ' nudge' : '')}
        onClick={onToggle}
        onMouseDown={keepFocus}
        aria-label={open && !controlsView ? 'hide the quest' : 'show the quest'}
        title="Quest"
      >
        <TabArt kind="quest" />
      </button>
      <button
        className={'qn-tab qn-tab-c' + (open && controlsView ? ' on' : '') + (blinkControls ? ' nudge' : '')}
        onClick={onControls}
        onMouseDown={keepFocus}
        aria-label={open && controlsView ? 'hide the controls' : 'controls'}
        title="Controls"
      >
        <TabArt kind="controls" />
      </button>
      </div>
      {onHint && (
        <button
          className={'qn-hint' + (hintEdge ? ' edge' : '') + (hintHidden ? ' hidden' : '')}
          onClick={onHint}
          onMouseDown={keepFocus}
          disabled={hintBusy}
          aria-label="hint"
          title="Hint"
        >
          <BulbIcon />
        </button>
      )}
    </div>
  );
}
