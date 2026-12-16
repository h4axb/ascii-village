// From the start screen into the game (new design): a classic iris, like
// closing and reopening a storybook.
//   closing  a crisp circle closes from the edges to the middle of the screen
//            (CLOSE_MS); the start screen keeps playing under it
//   covered  the screen is all beige (--screen-bg): from that frame the loading
//            signs (gardenLoader.ts) play one full round (5.95 s); then the
//            game mounts under the beige (onCovered) and the screen stays
//            covered until it is ready
//   opening  the circle opens from the player (OPEN_MS). When the game starts
//            with the intro film instead (New Game), there is no opening: the
//            film starts at once, on its own first frame.
// Reduced motion: short fades instead of the circle.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { bezier } from './gardenLoader';

const SIGNS_FADE_MS = 200; // the signs fade out before the screen opens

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
  // (the start screen has its own player in its live world: not the game yet)
  if (document.querySelector('.landing')) return null;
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
  const videoRef = useRef<HTMLVideoElement>(null);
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
        // all beige: the loading signs start right away (the covered phase)
        setHole(0);
        setPhase('covered');
      } else setPhase('gone');
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, reduced]);

  // covered: the loading signs play from the first fully covered frame and the game starts mounting
  // under the beige right after (one painted frame later). The signs are a looping video
  // (public/loader.webm, recorded from gardenLoader.ts): it keeps playing while the game's mount
  // keeps the page busy, which froze the script-driven signs. Once the game is ready (its mount
  // has finished: 3 smooth frames in a row, and the player is there; the intro film at once) they
  // fade out and the screen opens. No minimum time, no waiting on a round.
  useEffect(() => {
    if (phase !== 'covered') return;
    let raf = 0;
    let last = 0;
    let smooth = 0;
    let done = 0;
    const video = videoRef.current;
    if (video) {
      if (reduced) {
        video.currentTime = 4.85; // the four signs, still
        video.pause();
      } else void video.play().catch(() => {});
    }
    setSigns(true);
    // the signs fade out while the circle already opens: no beige-only moment in between
    const open = (view: ReturnType<typeof gameView>) => {
      setSigns(false); // fades out (.start-iris-loader transition)
      if (view && !view.film) {
        center.current = view.player;
        setPhase('opening');
        return;
      }
      // the film starts on its own first frame, once the signs have gone
      done = window.setTimeout(() => setPhase('gone'), reduced ? 0 : SIGNS_FADE_MS);
    };
    const tick = (now: number) => {
      smooth = now - last < 50 ? smooth + 1 : 0;
      last = now;
      const v = gameView();
      if (v && (v.film || smooth >= 3)) return open(v);
      raf = requestAnimationFrame(tick);
    };
    // let the signs paint first, then mount the game
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        covered.current();
        last = performance.now();
        raf = requestAnimationFrame(tick);
      });
    });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(done);
    };
  }, [phase]);

  if (phase === 'gone') return null;
  return (
    <div ref={boxRef} className={'start-iris' + (reduced ? ' is-reduced' : '')} aria-hidden="true">
      {/* shown at once (a fade-in would stall while the game mounts), faded out */}
      <span className="start-iris-loader" style={{ opacity: signs ? 1 : 0, transition: signs ? 'none' : undefined }}>
        <video ref={videoRef} muted loop playsInline preload="auto" aria-hidden="true">
          <source src="/loader.webm" type="video/webm" />
          <source src="/loader.mp4" type="video/mp4" />
        </video>
      </span>
    </div>
  );
}
