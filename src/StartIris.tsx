// From the start screen into the game (new design): a soft cream circle opens
// from the middle of the screen until it fills it (like the loading signs' own
// closing circle), the loading screen's signs play in the corner
// (gardenLoader.ts) while the game mounts underneath, then the circle closes
// back to the middle and shows the game.
//   phase 'in'   the circle opens from the middle (IRIS_MS)
//   phase 'hold' the loading screen; the game mounts under it, then HOLD_MS more
//   phase 'out'  the circle closes to the middle onto the game (OUT_MS), then it is gone
import { useEffect, useRef, useState } from 'react';
import { LOADER_BG, mountGardenLoader } from './gardenLoader';

export const IRIS_MS = 700;
// after the game has mounted (the page runs smoothly again), the loading screen
// stays this long before it closes onto the game
const HOLD_MS = 900;
const OUT_MS = 650;

type Phase = 'in' | 'hold' | 'out' | 'gone';

const inOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

export function StartIris({ onCovered }: { onCovered: () => void }) {
  const [phase, setPhase] = useState<Phase>('in');
  const boxRef = useRef<HTMLDivElement>(null);
  const loaderRef = useRef<HTMLSpanElement>(null);
  const covered = useRef(onCovered);
  covered.current = onCovered;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  // the circle's radius (with its soft edge) runs from 0 to past the corners, or back
  useEffect(() => {
    if (phase !== 'in' && phase !== 'out') return;
    const box = boxRef.current;
    if (!box) return;
    const far = Math.hypot(window.innerWidth, window.innerHeight) / 2;
    const soft = Math.max(80, far * 0.25); // the width of the soft edge
    const full = far + soft;
    const dur = reduced ? 1 : phase === 'in' ? IRIS_MS : OUT_MS;
    box.style.setProperty('--soft', `${soft}px`);
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = inOut(k);
      box.style.setProperty('--r', `${(phase === 'in' ? e : 1 - e) * full}px`);
      if (k < 1) raf = requestAnimationFrame(step);
      else if (phase === 'in') {
        setPhase('hold');
        covered.current();
      } else setPhase('gone');
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [phase, reduced]);

  // the game mounts under the loading screen and keeps the page busy for a
  // moment: wait until frames come smoothly again (3 in a row under 50 ms),
  // then hold a little and close
  useEffect(() => {
    if (phase !== 'hold') return;
    let raf = 0;
    let last = performance.now();
    let smooth = 0;
    let timer = 0;
    const tick = (now: number) => {
      smooth = now - last < 50 ? smooth + 1 : 0;
      last = now;
      if (smooth >= 3) {
        timer = window.setTimeout(() => setPhase('out'), HOLD_MS);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [phase]);

  // the signs start once the circle has covered the screen, so the ~ is seen coming in
  const loading = phase !== 'in';
  useEffect(() => {
    if (!loading || !loaderRef.current) return;
    return mountGardenLoader(loaderRef.current);
  }, [loading]);

  if (phase === 'gone') return null;
  return (
    <div ref={boxRef} className="start-iris" aria-hidden="true" style={{ background: LOADER_BG }}>
      <span ref={loaderRef} className="start-iris-loader" />
    </div>
  );
}
