// The new design's loading panel while Mitchy crafts (UMSETZUNGSPLAN 3, mockup bauplan-silhouette.html):
// a blue blueprint between two rolls. The paper's grid builds up, then a quiet placeholder outline is
// drawn round and round with a pen tip until the drawing's lines arrive; they appear row by row on the
// paper. Status and a progress bar under the drawing area.
// A craft that is still running after SLOW_MS says so on the blue sheet itself (never outside it):
// the sheet blurs and a reload icon turns, nothing else (the sentence is for screen readers); on hover and focus it is a × and the text says what cancelling
// does. A click asks for the confirmation (CraftModal's panel).
import { useEffect, useRef, useState } from 'react';

const TICK = 100; // ms, one tick of the mockup's timeline
const PAPER_TICKS = 12; // phase 1: the grid builds up
const EXPECT_ROWS = 40; // a drawing's usual height, for the progress bar
const SLOW_MS = 45_000; // longer than a craft usually takes
const slowMs = () => (import.meta.env.DEV && Number(new URLSearchParams(window.location.search).get('slowcraft'))) || SLOW_MS; // (/?slowcraft=3000: to look at it)

export function Blueprint({
  lines,
  stage,
  sending = false,
  cancelNote,
  asking = false,
  onCancel,
}: {
  lines: string[];
  stage: string | null;
  sending?: boolean; // the player sent it again after a failure
  cancelNote?: string; // what cancelling does, shown on hover and focus
  asking?: boolean; // that question is open
  onCancel?: () => void; // asks whether to stop this craft
}) {
  const [t, setT] = useState(0);
  const born = useRef(Date.now());
  const slow = !!onCancel && Date.now() - born.current >= slowMs();
  useEffect(() => {
    const id = window.setInterval(() => setT((x) => x + 1), TICK);
    return () => window.clearInterval(id);
  }, []);
  const drawing = lines.length > 0;
  const status =
    t < 16
      ? sending
        ? 'Sending description…'
        : 'Sketching your idea…'
      : drawing
        ? 'Drawing your creation…'
        : stage === 'retrying' || stage === 'thinking'
          ? 'Working on your design…'
          : 'Shaping your design…';
  // the bar: up to 35 % while waiting (slowing down), the rest with the drawing's rows
  const wait = 0.35 * (1 - Math.exp(-t / 120));
  const prog = drawing ? Math.max(wait, 0.35 + 0.65 * Math.min(1, lines.length / EXPECT_ROWS)) : wait;
  const grid = Math.min(1, t / PAPER_TICKS); // phase 1: share of the grid shown
  // the placeholder outline: a rounded rectangle traced by the pen, one lap every 6 s
  const lap = ((t * TICK) % 6000) / 6000;
  return (
    <div className="cw3-card bp">
      <svg className="bp-plan" viewBox="105 120 1215 845" aria-hidden="true">
        <defs>
          <pattern id="bp-grid" x="260" y="205" width="33.32" height="33" patternUnits="userSpaceOnUse">
            <path d="M33.32 0 H0 V33" fill="none" stroke="#ffffff" strokeOpacity=".09" strokeWidth="2" />
          </pattern>
          <clipPath id="bp-rhalf">
            <rect x="1100" y="100" width="116" height="900" />
          </clipPath>
          <clipPath id="bp-gridclip">
            <rect x="263" y="207" width="827" height={756 * grid} />
          </clipPath>
          <linearGradient id="bp-rl" x1="0" x2="1">
            <stop offset="0" stopColor="#7fc0fb" />
            <stop offset="1" stopColor="#5a9ff5" />
          </linearGradient>
        </defs>
        <rect x="226" y="205" width="900" height="760" fill="#3a74e0" />
        <rect x="263" y="207" width="827" height="756" fill="url(#bp-grid)" clipPath="url(#bp-gridclip)" />
        <rect x="226" y="205" width="34" height="760" fill="#3467d6" />
        <rect x="1093" y="205" width="33" height="760" fill="#3467d6" />
        <path d="M1093 840 H1221 V965 H1093 Z" fill="#3467d6" />
        <path d="M105 886 Q105 760 200 760 H260 V965 H195 Q105 965 105 886 Z" fill="#3463cb" />
        <path d="M105 215 Q105 120 205 120 H212 Q232 120 232 142 V780 Q232 802 210 802 C160 804 112 830 105 886 Z" fill="url(#bp-rl)" />
        <path d="M1120 215 Q1120 120 1215 120 H1225 Q1320 120 1320 215 V884 H1120 Z" fill="#5a9bf4" />
        <path d="M1120 215 Q1120 120 1215 120 H1225 Q1320 120 1320 215 V884 H1120 Z" fill="#7abbfa" clipPath="url(#bp-rhalf)" />
        <ellipse cx="1221" cy="885" rx="101" ry="80" fill="#3566cf" />
        <path d="M1213 805.2 A100 80 0 1 0 1268 955.2 Q1296 935 1294 905 Q1291 872 1258 870 H1226 Q1213 870 1213 858 Z" fill="#2c55b5" />
      </svg>
      <div className="bp-paper">
        <div className={'bp-art' + (drawing ? ' drawing' : '')}>
          {drawing ? (
            // anchored at the paper's top, one size until it would overflow: new rows never move
            // the rows already there (centred, every new row shifted the drawing by half a row)
            <pre className="bp-lines" style={{ fontSize: `${Math.min(6, 150 / Math.max(lines.length, 1)).toFixed(2)}px` }}>
              {lines.join('\n')}
            </pre>
          ) : (
            t >= PAPER_TICKS && (
              <svg className="bp-outline" viewBox="0 0 296 168" aria-hidden="true">
                <rect x="40" y="26" width="216" height="116" rx="22" pathLength="1" strokeDasharray={`${lap} 1`} />
                <PenTip lap={lap} />
              </svg>
            )
          )}
        </div>
        <div className="bp-status">
          <span role="status">{status}</span>
          <span>{Math.round(prog * 100)} %</span>
        </div>
        <div className="bp-bar">
          <i style={{ width: `${(prog * 100).toFixed(1)}%` }} />
        </div>
      </div>
      {slow && <Slow note={cancelNote} asking={asking} onCancel={onCancel!} />}
    </div>
  );
}

// Over the blue sheet only: still working, and the way to stop it
function Slow({ note, asking, onCancel }: { note?: string; asking: boolean; onCancel: () => void }) {
  return (
    <div className={'bp-slow' + (asking ? ' asking' : '')}>
      {/* the whole sheet is the button */}
      <button
        type="button"
        className="bp-stop"
        onClick={onCancel}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.stopPropagation()}
        aria-label="Cancel crafting"
        aria-describedby="bp-slow-why"
      >
        <span className="bp-dial">
          <svg className="bp-turn" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5.2 9.2a7.3 7.3 0 1 1-.3 5M4.6 4.6v5h5" />
          </svg>
          <svg className="bp-x" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
          </svg>
        </span>
        <span className="bp-slow-why" id="bp-slow-why">
          {note}
        </span>
      </button>
      <span className="ds-sr" role="status">
        Crafting is taking longer than usual.
      </span>
    </div>
  );
}

// where the pen is on the placeholder's rounded rectangle (0..1 along it), as a dot
function PenTip({ lap }: { lap: number }) {
  const x0 = 40, y0 = 26, w = 216, h = 116;
  const per = 2 * (w + h);
  let d = lap * per, x = x0, y = y0;
  if (d < w) x = x0 + d;
  else if ((d -= w) < h) (x = x0 + w), (y = y0 + d);
  else if ((d -= h) < w) (x = x0 + w - d), (y = y0 + h);
  else (d -= w), (y = y0 + h - d);
  return <circle cx={x} cy={y} r="5" className="bp-pen" />;
}
