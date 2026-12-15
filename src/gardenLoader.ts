// The loading screen's animation ("Garten"): ~ v + * in a 2×2, one after the
// other on the cream ground, then all four close from their outside to their
// centre and it starts again (5.95 s a round). The shapes are Fredoka Bold
// outlines (src/data/gardenLoader.json); the timeline is here, as plain
// functions of time, so there is no animation library to load.
//   0.00 ~ flows in from left to right
//   1.25 v grows from its foot, leaning and straightening
//   2.45 + opens with a quarter turn
//   3.45 * appears and turns once around itself
//   4.90 all close to their centres (* + v ~, 80 ms apart), a short empty rest
// Plain DOM (no React): the page's first loading gate (main.tsx) uses it before
// React has mounted; GardenLoader (React) wraps it for the start transition.
import data from './data/gardenLoader.json';

export const LOADER_BG = data.bg;
export const LOADER_ROUND_S = 5.95;

// cubic-bezier easing, solved for x by Newton steps (as CSS does)
export function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (sx(t) - x) / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
// one easing family: flow (movement), settle (arriving), and the closing
const flow = bezier(0.45, 0, 0.2, 1);
const settle = bezier(0.16, 1, 0.3, 1);
const inOut = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
// progress of a tween that starts at `at` and lasts `dur` seconds
const prog = (t: number, at: number, dur: number) => Math.min(1, Math.max(0, (t - at) / dur));

let count = 0;

/** Puts the loader into `host` (it fills the host; the host sets the size) and
 *  starts it. `onRound` is called each time a full round has played (by the
 *  loader's own clock). Returns a function that stops and removes it. */
export function mountGardenLoader(host: HTMLElement, opts: { onRound?: (n: number) => void } = {}): () => void {
  const id = `gl${++count}-`;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', data.viewBox);
  svg.setAttribute('class', 'garden-loader');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = data.svg.replace(/GL-/g, id);
  host.append(svg);
  const $ = (k: string) => svg.querySelector<SVGElement>(`#${id}${k}`)!;
  const water = $('water'), grass = $('grass'), flower = $('flower'), coin = $('coin');
  const waterMask = $('water-mask'), grassMask = $('grass-mask');
  const iris = ['coin', 'flower', 'grass', 'water'].map((k) => $(`iris-${k}`));
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const foot = data.grassFootY;
  const tf = (el: SVGElement, x: number, rot: number, s: number, oy = 0) =>
    el.setAttribute('transform', `translate(${x.toFixed(2)} 0) translate(0 ${oy}) rotate(${rot.toFixed(2)}) scale(${s.toFixed(4)}) translate(0 ${-oy})`);

  function draw(t: number) {
    // 1 ~ flows in from the left, drifting along
    waterMask.setAttribute('width', String(lerp(0, data.waterMaskW, flow(prog(t, 0, 0.8)))));
    tf(water, lerp(-14, 0, settle(prog(t, 0, 0.9))), 0, 1);
    // 2 v grows from its foot, leaning and straightening
    const g = settle(prog(t, 1.25, 0.7));
    grassMask.setAttribute('y', String(lerp(24, data.grassMaskY, g)));
    grassMask.setAttribute('height', String(lerp(0, data.grassMaskH, g)));
    tf(grass, 0, lerp(-10, 0, settle(prog(t, 1.25, 0.85))), 1, foot);
    // 3 + opens with a quarter turn
    const f = settle(prog(t, 2.45, 0.65));
    flower.setAttribute('opacity', String(prog(t, 2.45, 0.18)));
    tf(flower, 0, lerp(-45, 0, f), lerp(0.3, 1, f));
    // 4 * appears and turns once
    coin.setAttribute('opacity', String(prog(t, 3.45, 0.16)));
    tf(coin, 0, 360 * flow(prog(t, 3.45, 1.4)), lerp(0.5, 1, settle(prog(t, 3.45, 0.55))));
    // 5 all close from their outside to their centre
    iris.forEach((el, i) => el.setAttribute('r', String(lerp(200, 0, inOut(prog(t, 4.9 + i * 0.08, 0.55))))));
  }
  // reduced motion: the four signs simply show one after the other, no movement
  function drawStill(t: number) {
    draw(4.85);
    [water, grass, flower, coin].forEach((el, i) => el.setAttribute('opacity', String(prog(t, i * 1.1, 0.4) * (1 - prog(t, 5.2, 0.4)))));
  }

  // its own clock: a frame never moves it more than 1/20 s, so when the page
  // is busy (the game mounting) it carries on where it stopped instead of jumping
  let clock = 0;
  let last = performance.now();
  let raf = 0;
  let stopped = false;
  const frame = (now: number) => {
    const before = Math.floor(clock / LOADER_ROUND_S);
    clock += Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    (reduced ? drawStill : draw)(clock % LOADER_ROUND_S);
    const rounds = Math.floor(clock / LOADER_ROUND_S);
    if (rounds > before) opts.onRound?.(rounds); // may stop it
    if (!stopped) raf = requestAnimationFrame(frame);
  };
  draw(0);
  raf = requestAnimationFrame(frame);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    svg.remove();
  };
}
