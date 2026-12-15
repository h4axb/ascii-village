// The start screen's title "ASCIIA BAY" (16x8 Pxl Sans), emerging pixel by
// pixel the way the door does in the intro cinematic (src/cinematic/scene.ts):
// a front with uneven lobes runs through the letters from a few seeds at
// their foot (a flood fill whose every step costs a little noise); each font
// pixel comes up first as flickering water (≈ / ~ in the water's colours),
// then sets into its white block with a brief brighten. Afterwards the title
// keeps "boiling" (the door's displacement filter, its grain jumping every
// boilStep), on a loop, while it otherwise stands still.
//
// The <h1> keeps the text (for layout and screen readers); the canvas draws
// over it. The numbers are src/data/startTitle.json (tuned in the
// Titel-Labor preview). prefers-reduced-motion: the plain title, no motion.
import { useEffect, useRef } from 'react';
import { GAME_FONT } from './font';
import { themeColor } from './theme';
import CFG from './data/startTitle.json';

const TEXT = 'ASCIIA BAY';
const FONT = "'16x8 Pxl Sans'";
const BOIL = ['0.01', '0.025', '0.015', '0.03'];
let boilIds = 0;

interface Cell {
  x: number; // css px, from the h1's left / top
  y: number;
  gx: number; // grid position (font pixels)
  gy: number;
  li: number; // which letter
  born: number; // ms after mount
}

// ---- noise (the same as the cinematic's) ----
const fract = (v: number) => v - Math.floor(v);
const hash = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
function vnoise(x: number, y: number) {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    u = x - xi,
    v = y - yi;
  const su = u * u * (3 - 2 * u),
    sv = v * v * (3 - 2 * v);
  const a = hash(xi, yi),
    b = hash(xi + 1, yi),
    c = hash(xi, yi + 1),
    d = hash(xi + 1, yi + 1);
  return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
}
const fbm = (x: number, y: number) => vnoise(x, y) * 0.6 + vnoise(x * 2.1 + 5, y * 2.1 + 3) * 0.3 + vnoise(x * 4.3 + 9, y * 4.3 + 1) * 0.1;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (k: number) => k * k * (3 - 2 * k);
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);

// The title's font pixels: each letter drawn crisp at 20 px (one canvas
// pixel per font pixel), placed like the browser lays the text out.
function buildCells(fs: number, spacing: number): Cell[] {
  const PX = fs / 20;
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 30;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.font = `20px ${FONT}`;
  // where CSS puts the em box: the line box is fs tall (line-height 1), the
  // content area (ascent + descent) centred in it
  const m = g.measureText('A');
  const asc = m.fontBoundingBoxAscent || 16;
  const desc = m.fontBoundingBoxDescent || 4;
  const top = ((20 - (asc + desc)) / 2) * PX; // half-leading, in css px
  const out: Cell[] = [];
  let adv = 0;
  [...TEXT].forEach((ch, li) => {
    g.clearRect(0, 0, 40, 30);
    g.fillStyle = '#000';
    g.textBaseline = 'alphabetic';
    g.fillText(ch, 0, asc);
    const d = g.getImageData(0, 0, 40, 30).data;
    const lx = adv * PX + li * spacing;
    for (let y = 0; y < 30; y++)
      for (let x = 0; x < 40; x++)
        if (d[(y * 40 + x) * 4 + 3] > 127) out.push({ x: lx + x * PX, y: top + y * PX, gx: Math.round(adv + x + (li * spacing) / PX), gy: y, li, born: 0 });
    adv += Math.round(g.measureText(ch).width);
  });
  return out;
}

// When each pixel is born: the cinematic's growFrom, over the title (seeds at
// the letters' foot; the front can jump the small gaps between letters, and
// what it can't reach - across the space - starts from the nearest pixel it did).
function computeBorn(cells: Cell[]) {
  const n = cells.length;
  if (!n) return;
  const key = new Map<string, number>();
  cells.forEach((c, i) => key.set(c.gx + ',' + c.gy, i));
  const xs = cells.map((c) => c.gx),
    ys = cells.map((c) => c.gy);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    maxY = Math.max(...ys);
  let rs = 7;
  const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const idx = [...cells.keys()];
  const pick = (arr: number[], k: number) => {
    const a = [...arr];
    const o: number[] = [];
    while (a.length && o.length < k) o.push(a.splice(Math.floor(rnd() * a.length), 1)[0]);
    return o;
  };
  const seeds: { i: number; t: number }[] = [];
  if (CFG.origin === 'left') idx.filter((i) => cells[i].gx <= minX + 1).forEach((i) => seeds.push({ i, t: 0 }));
  else if (CFG.origin === 'letters') {
    const L = Math.max(...cells.map((c) => c.li)) + 1;
    for (let li = 0; li < L; li++) {
      const own = idx.filter((i) => cells[i].li === li);
      if (!own.length) continue;
      const bottom = Math.max(...own.map((j) => cells[j].gy));
      pick(own.filter((i) => cells[i].gy >= bottom - 1), Math.max(1, Math.min(3, CFG.seeds))).forEach((i) => seeds.push({ i, t: li * CFG.stagger }));
    }
  } else pick(idx.filter((i) => cells[i].gy >= maxY - 1), Math.max(1, CFG.seeds)).forEach((i) => seeds.push({ i, t: 0 }));
  const guess = CFG.dur / (Math.max(1, maxX - minX) * 1.2);
  const dist = new Float64Array(n).fill(Infinity);
  const heap: [number, number][] = [];
  const push = (d: number, i: number) => {
    heap.push([d, i]);
    let j = heap.length - 1;
    while (j > 0) {
      const p = (j - 1) >> 1;
      if (heap[p][0] <= heap[j][0]) break;
      [heap[p], heap[j]] = [heap[j], heap[p]];
      j = p;
    }
  };
  const pop = () => {
    const top = heap[0],
      last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let j = 0;
      for (;;) {
        const a = 2 * j + 1,
          b = a + 1;
        let m = j;
        if (a < heap.length && heap[a][0] < heap[m][0]) m = a;
        if (b < heap.length && heap[b][0] < heap[m][0]) m = b;
        if (m === j) break;
        [heap[m], heap[j]] = [heap[j], heap[m]];
        j = m;
      }
    }
    return top;
  };
  for (const s of seeds) {
    const d = s.t / guess;
    if (d < dist[s.i]) {
      dist[s.i] = d;
      push(d, s.i);
    }
  }
  const cost = (c: Cell) => 0.35 + CFG.noise * Math.pow(fbm(c.gx * CFG.noiseScale + 3.1, c.gy * CFG.noiseScale + 7.7), 1.6);
  const flood = () => {
    while (heap.length) {
      const [d, i] = pop();
      if (d > dist[i]) continue;
      const c = cells[i];
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          if (!dx && !dy) continue;
          const j = key.get(c.gx + dx + ',' + (c.gy + dy));
          if (j === undefined) continue;
          if (CFG.origin === 'letters' && cells[j].li !== c.li) continue;
          const step = Math.hypot(dx, dy);
          if (step > 1.5 && cells[j].li === c.li) continue;
          const nd = d + cost(cells[j]) * step;
          if (nd < dist[j]) {
            dist[j] = nd;
            push(nd, j);
          }
        }
    }
  };
  flood();
  for (let guard = 0; guard < 50; guard++) {
    const un = idx.filter((i) => dist[i] === Infinity);
    if (!un.length) break;
    let best: [number, number] | null = null;
    for (const i of un)
      for (const j of idx) {
        if (dist[j] === Infinity) continue;
        const dd = dist[j] + Math.hypot(cells[i].gx - cells[j].gx, cells[i].gy - cells[j].gy) * 0.8;
        if (!best || dd < best[0]) best = [dd, i];
      }
    dist[best![1]] = best![0];
    push(best![0], best![1]);
    flood();
  }
  const dMax = Math.max(1e-6, ...dist);
  const span = Math.max(0, CFG.dur - CFG.emerge - CFG.jitter);
  // half by distance (the front keeps its lobes), half by rank (an even pace)
  const order = idx.slice().sort((a, b) => dist[a] - dist[b]);
  const rank = new Float64Array(n);
  order.forEach((i, r) => (rank[i] = r / Math.max(1, n - 1)));
  cells.forEach((c, i) => (c.born = CFG.delay + (0.5 * dist[i] / dMax + 0.5 * rank[i]) * span + hash(c.gx * 1.7, c.gy * 3.1) * CFG.jitter));
}

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const rgb = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`;
const WHITE = [255, 255, 255];
// one frame of the title at time t (ms); returns true once every pixel has set
function draw(g: CanvasRenderingContext2D, cells: Cell[], PX: number, t: number): boolean {
  const water = hex(themeColor('water.shallow'));
  const foam = hex(themeColor('water.foam'));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `${PX * 1.45 * CFG.glyph}px ${GAME_FONT}`;
  let done = true;
  for (const c of cells) {
    if (t < c.born) {
      done = false;
      continue;
    }
    const e = (t - c.born) / CFG.emerge;
    const cx = c.x + PX / 2,
      cy = c.y + PX / 2;
    if (e >= 1) {
      g.globalAlpha = 1;
      g.fillStyle = '#fff';
      g.fillRect(c.x, c.y, PX + 0.35, PX + 0.35);
      const k = CFG.settle > 0 ? clamp01(1 - (t - c.born - CFG.emerge) / CFG.settle) : 0;
      if (k > 0) {
        done = false;
        g.globalAlpha = 0.55 * k;
        g.fillStyle = '#fffbe6';
        g.fillRect(c.x - PX * 0.18 * k, c.y - PX * 0.18 * k, PX * (1 + 0.36 * k), PX * (1 + 0.36 * k));
      }
      continue;
    }
    done = false;
    const ws = CFG.wetShare;
    if (e < ws) {
      // the wet front: water, shimmering, coming up
      const w = e / ws;
      g.globalAlpha = easeOut(w);
      g.fillStyle = rgb(mix(water, foam, 0.35 * (1 - w)));
      g.fillText(hash(c.gx + Math.floor(t / CFG.flicker), c.gy) > 0.5 ? '≈' : '~', cx, cy);
    } else {
      // the water sets into the white pixel
      const w = smooth((e - ws) / (1 - ws));
      g.globalAlpha = w;
      g.fillStyle = rgb(mix(mix(water, foam, 0.2), WHITE, w));
      g.fillRect(c.x, c.y, PX + 0.35, PX + 0.35);
      g.globalAlpha = 1 - w;
      g.fillStyle = rgb(mix(water, foam, 0.2));
      g.fillText('≈', cx, cy);
    }
  }
  g.globalAlpha = 1;
  return done;
}

export function PixelTitle({ portrait = false, animate = true }: { portrait?: boolean; animate?: boolean }) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const turb = useRef<SVGFETurbulenceElement>(null);
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const id = useRef(`pt-boil-${++boilIds}`).current;
  // the start editor's frame shows it still; so does reduced motion
  const reduced = !animate || (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    if (reduced) return;
    const el = h1.current,
      c = cv.current;
    if (!el || !c) return;
    let raf = 0,
      boilTimer = 0,
      gone = false;
    const t0 = performance.now();
    let geo: { cells: Cell[]; PX: number; pad: number } | null = null;
    let finished = false;
    const layout = () => {
      const s = getComputedStyle(el);
      const fs = parseFloat(s.fontSize);
      const spacing = parseFloat(s.letterSpacing) || 0;
      const PX = fs / 20;
      const pad = Math.ceil(PX * 3);
      const cells = buildCells(fs, spacing);
      // the same seeds and noise every time: the born times don't depend on the size
      computeBorn(cells);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = el.offsetWidth + pad * 2,
        h = el.offsetHeight + pad * 2;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      c.style.left = `${-pad}px`;
      c.style.top = `${-pad}px`;
      geo = { cells, PX, pad };
      if (disp.current) disp.current.setAttribute('scale', String(Math.max(1, CFG.boil * PX)));
      paint(performance.now() - t0, dpr);
    };
    const paint = (t: number, dpr = Math.min(2, window.devicePixelRatio || 1)) => {
      if (!geo) return true;
      const g = c.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.setTransform(dpr, 0, 0, dpr, geo.pad * dpr, geo.pad * dpr);
      return draw(g, geo.cells, geo.PX, t);
    };
    const frame = () => {
      if (gone) return;
      finished = paint(performance.now() - t0);
      if (!finished) raf = requestAnimationFrame(frame);
    };
    // the boil: its grain jumps every boilStep, on a loop (only while the tab shows)
    let step = 0;
    const boil = () => {
      if (gone) return;
      if (!document.hidden) turb.current?.setAttribute('baseFrequency', BOIL[step++ % BOIL.length]);
      if (CFG.boilLoop || performance.now() - t0 < CFG.delay + CFG.dur + 1000) boilTimer = window.setTimeout(boil, CFG.boilStep);
      else c.style.filter = 'none';
    };
    const onResize = () => {
      layout();
      if (finished) paint(1e9);
    };
    // the text is transparent from the first frame (class "drawn"), so it
    // never flashes before the pixels take over; if the font never comes,
    // it shows as plain text after all
    const showText = () => !gone && el.classList.remove('drawn');
    const fallback = window.setTimeout(showText, 4000);
    document.fonts.load(`20px ${FONT}`).then(
      () => {
        window.clearTimeout(fallback);
        if (gone) return;
        layout();
        raf = requestAnimationFrame(frame);
        if (CFG.boil > 0) boil();
      },
      () => {
        window.clearTimeout(fallback);
        showText();
      },
    );
    window.addEventListener('resize', onResize);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(boilTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [reduced]);

  return (
    <h1 ref={h1} className={'landing-pixeltitle' + (portrait ? ' portrait' : '') + (reduced ? '' : ' drawn')}>
      {TEXT}
      {!reduced && (
        <>
          <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
            <filter id={id} x="-5%" y="-20%" width="110%" height="140%">
              <feTurbulence ref={turb} type="turbulence" baseFrequency="0.01" numOctaves={2} seed={1} result="noise" />
              <feDisplacementMap ref={disp} in="SourceGraphic" in2="noise" scale={3} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>
          <canvas ref={cv} className="landing-pixeltitle-canvas" aria-hidden="true" style={{ filter: CFG.boil > 0 ? `url(#${id})` : undefined }} />
        </>
      )}
    </h1>
  );
}

// the menu's entrance (design-v2.css .landing-enter): CSS variables from the same file
export const MENU_ENTER = {
  '--menu-delay': `${CFG.delay + CFG.mDelay}ms`,
  '--menu-fade': `${CFG.mFade}ms`,
  '--menu-stagger': `${CFG.mStagger}ms`,
  '--menu-rise': `${CFG.mRise}px`,
} as Record<string, string>;
