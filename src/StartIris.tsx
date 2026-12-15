// From the start screen into the game (new design): a classic iris, like
// closing and reopening a storybook.
//   closing  a crisp circle closes from the edges to the middle of the screen
//            (CLOSE_MS); the start screen keeps playing under it
//   covered  the screen is all beige (--screen-bg): the game mounts under it
//            (onCovered) and the screen stays covered until it is ready. Ready
//            quickly: only beige. Not ready within one round of the loading
//            signs (5.95 s): the signs appear (gardenLoader.ts) and play one
//            full round before it opens.
//   opening  the circle opens from the player (OPEN_MS). When the game starts
//            with the intro film instead (New Game), there is no opening: the
//            film starts at once, on its own first frame.
// Reduced motion: short fades instead of the circle.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { bezier, LOADER_ROUND_S, mountGardenLoader } from './gardenLoader';

const CLOSE_MS = 600;
const OPEN_MS = 700;
const FADE_MS = 200; // reduced motion
const ease = bezier(0.65, 0, 0.35, 1); // gentle in, gentle out, no overshoot

type Phase = 'closing' | 'covered' | 'opening' | 'gone';
type Pt = { x: number; y: number };

// the radius that covers the whole viewport from (x, y): to the farthest corner
const fullRadius = ({ x, y }: Pt) => Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 2;
const middle = (): Pt => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

// what the game shows once it has mounted: the intro (film, old intro, or the
// wake-up cover) or the player in the world
function gameView(): { film: true } | { film: false; player: Pt } | null {
  if (document.querySelector('.cin-root, [data-introa-cursor], .cinematic-blackout')) return { film: true };
  const rig = document.querySelector('.player-rig');
  if (!rig) return null;
  const r = rig.getBoundingClientRect();
  return { film: false, player: { x: r.left + r.width / 2, y: r.top + r.height / 2 } };
}

export function StartIris({ onCovered }: { onCovered: () => void }) {
  const [phase, setPhase] = useState<Phase>('closing');
  const [signs, setSigns] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLSpanElement>(null);
  const covered = useRef(onCovered);
  covered.current = onCovered;
  const center = useRef<Pt>(middle());
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  // the hole in the beige: radius r at the centre (r = 0: all covered)
  const setHole = (r: number) => {
    const box = boxRef.current;
    if (!box) return;
    box.style.setProperty('--x', `${center.current.x}px`);
    box.style.setProperty('--y', `${center.current.y}px`);
    box.style.setProperty('--r', `${Math.max(0, r)}px`);
  };

  // closing / opening: one tween of the radius (or of the opacity, reduced motion)
  useLayoutEffect(() => {
    if (phase !== 'closing' && phase !== 'opening') return;
    const box = boxRef.current;
    if (!box) return;
    const closing = phase === 'closing';
    // the first frame is set before it is painted: no jump
    if (reduced) {
      setHole(0);
      box.style.opacity = closing ? '0' : '1';
    } else setHole(closing ? fullRadius(center.current) : 0);
    const dur = reduced ? FADE_MS : closing ? CLOSE_MS : OPEN_MS;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = ease(k);
      // the full radius is measured each frame, so a resize never uncovers a corner
      if (reduced) box.style.opacity = String(closing ? e : 1 - e);
      else setHole((closing ? 1 - e : e) * fullRadius(center.current));
      if (k < 1) raf = requestAnimationFrame(step);
      else if (closing) {
        setHole(0);
        // switch only once the all-beige frame is on screen: mounting the game
        // keeps the page busy, and whatever was painted last stays up meanwhile
        raf = requestAnimationFrame(() =>
          (raf = requestAnimationFrame(() => {
            setPhase('covered');
            covered.current();
          })),
        );
      } else setPhase('gone');
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, reduced]);

  // covered: wait until the game is ready (its mount has finished: 3 smooth
  // frames in a row, and the player or the intro is there). No waiting beyond
  // that, unless the loading signs came up: then they finish their round first.
  useEffect(() => {
    if (phase !== 'covered') return;
    let raf = 0;
    let last = performance.now();
    let smooth = 0;
    let view: ReturnType<typeof gameView> = null;
    let shown = false;
    let roundDone = false;
    let stopSigns: (() => void) | null = null;
    const t0 = performance.now();
    const open = () => {
      stopSigns?.();
      if (!view || view.film) return setPhase('gone'); // the film starts on its own first frame
      center.current = view.player;
      setPhase('opening');
    };
    const tick = (now: number) => {
      smooth = now - last < 50 ? smooth + 1 : 0;
      last = now;
      // the intro film takes over as soon as it is there (its clock is running);
      // play waits until the page runs smoothly, so the opening is fluid
      if (!view) {
        const v = gameView();
        if (v && (v.film || smooth >= 3)) view = v;
      }
      // taking longer than one round of the signs: show them, one full round
      if (!view && !shown && now - t0 > LOADER_ROUND_S * 1000 && loaderRef.current) {
        shown = true;
        setSigns(true);
        stopSigns = mountGardenLoader(loaderRef.current, { onRound: () => (roundDone = true) });
      }
      if (view && (!shown || roundDone)) return open();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      stopSigns?.();
    };
  }, [phase]);

  if (phase === 'gone') return null;
  return (
    <div ref={boxRef} className={'start-iris' + (reduced ? ' is-reduced' : '')} aria-hidden="true">
      <span ref={loaderRef} className="start-iris-loader" style={{ opacity: signs ? 1 : 0 }} />
    </div>
  );
}
