// The preview film, frame by frame with a fixed step (so it is smooth however slow the machine is).
//   node record.mjs outDir [part parts]   then ffmpeg over outDir/%05d.jpg
import { mkdirSync } from 'node:fs';
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const [out, part = 0, parts = 1, every = 1] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const FPS = 30, LEN = 32, N = FPS * LEN;
const STOPS = [[33, 29], [44, 33], [37, 45], [47, 60], [55, 63], [45, 66], [36, 72], [27, 72], [12, 60], [12, 47], [15, 28], [21, 21], [31, 17]];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('!', e.message));
await p.addInitScript(() => { window.__DEMO = true; });
await p.goto(new URL('./dist/asciia-bay-2-5d.html', import.meta.url).href);
await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 60000 });
await p.addStyleTag({ content: '#panel{display:none}' });
const info = await p.evaluate(([stops, FPS]) => {
  const q = window.__p;
  q.S.p = [31, 17]; q.S.c = [33, 17]; let at = q.S.p; const ends = [];
  for (const s of stops) { const r = q.route(at, s); q.S.path.push(...r.slice(1)); at = r[r.length - 1]; ends.push(at); }
  const held = q.S.path; let len = 0, was = q.S.p; for (const c of held) { len += Math.hypot((c[0] - was[0]) * 1.1, c[1] - was[1]); was = c; }
  q.S.path = [];
  window.__frame = (i, show) => {
    if (i === FPS) q.S.path = held; q.view.skip = !show; q.tick(1 / FPS); q.draw(1 / FPS);
  };
  return { ends, seconds: len / 6.2 };
}, [STOPS, FPS]);
if (+part === 0) console.log(JSON.stringify(info));
const from = Math.floor((N * part) / parts), to = Math.floor((N * (+part + 1)) / parts);
await p.evaluate((n) => { for (let i = 0; i < n; i++) window.__frame(i, false); }, from);
for (let i = from; i < to; i++) {
  const show = (i - from) % every === 0;
  await p.evaluate(([n, s]) => window.__frame(n, s), [i, show]);
  if (show) await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 95 });
}
await b.close(); console.log('part', part, 'done');
