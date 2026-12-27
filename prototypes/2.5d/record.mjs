// The preview film, frame by frame with a fixed step (so it is smooth however slow the machine is).
//   node record.mjs outDir [part parts]   then ffmpeg over outDir/%05d.jpg
import { mkdirSync } from 'node:fs';
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const [out, part = 0, parts = 1, every = 1] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const FPS = 30, LEN = 34, N = FPS * LEN;
const STOPS = [[33, 29], [44, 33], [37, 45], [47, 60], [55, 63], [46, 66], [27, 72], [12, 60], [12, 47], [20, 42], [31, 46]];
// second, pitch, yaw, dist, fov, caption
const CAMERA = [
  [0, 40, 0, 32, 30, 'Kamera wie in Don’t Starve'], [7, 40, 0, 32, 30, 'Kamera wie in Don’t Starve'],
  [9, 25, 0, 27, 38, 'Flacher Blick'], [12.5, 25, 0, 27, 38, 'Flacher Blick'],
  [15, 36, 32, 30, 30, 'Kamera gedreht'], [17, 36, 32, 30, 30, 'Kamera gedreht'], [20, 36, -32, 30, 30, 'Kamera gedreht'],
  [22.5, 76, 0, 40, 15, 'Fast wie heute von oben'], [25, 76, 0, 40, 15, 'Fast wie heute von oben'],
  [28.5, 44, 18, 92, 30, 'Übersicht'], [31, 44, 14, 92, 30, 'Übersicht'], [34, 40, 0, 32, 30, 'Kamera wie in Don’t Starve'],
];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('!', e.message));
await p.addInitScript(() => { window.__DEMO = true; });
await p.goto(new URL('./dist/asciia-bay-2-5d.html', import.meta.url).href);
await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 60000 });
await p.addStyleTag({ content: '#panel{display:none} #cap{position:fixed;left:32px;bottom:28px;padding:10px 16px;border-radius:12px;background:#fffaf0;color:#4b3a30;font:600 22px ui-rounded,Nunito,system-ui,sans-serif}' });
const info = await p.evaluate(([stops, camera, FPS]) => {
  const q = window.__p, cap = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'cap' }));
  q.S.p = [31, 17]; q.S.c = [33, 17]; let at = q.S.p; const ends = [];
  for (const s of stops) { const r = q.route(at, s); q.S.path.push(...r.slice(1)); at = r[r.length - 1]; ends.push(at); }
  const held = q.S.path; let len = 0, was = q.S.p; for (const c of held) { len += Math.hypot((c[0] - was[0]) * 1.1, c[1] - was[1]); was = c; }
  q.S.path = [];
  window.__frame = (i, show) => {
    const t = i / FPS; if (i === FPS) q.S.path = held;
    let k = 0; while (k < camera.length - 2 && camera[k + 1][0] <= t) k++;
    const A = camera[k], B = camera[k + 1], u = Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))), e = u * u * (3 - 2 * u);
    ['pitch', 'yaw', 'dist', 'fov'].forEach((n, j) => { q.view[n] = A[j + 1] + (B[j + 1] - A[j + 1]) * e; });
    cap.textContent = u > 0.4 ? B[5] : A[5]; q.view.skip = !show; q.tick(1 / FPS); q.draw(1 / FPS);
  };
  return { ends, seconds: len / 6.2 };
}, [STOPS, CAMERA, FPS]);
if (+part === 0) console.log(JSON.stringify(info));
const from = Math.floor((N * part) / parts), to = Math.floor((N * (+part + 1)) / parts);
await p.evaluate((n) => { for (let i = 0; i < n; i++) window.__frame(i, false); }, from);
for (let i = from; i < to; i++) {
  const show = (i - from) % every === 0;
  await p.evaluate(([n, s]) => window.__frame(n, s), [i, show]);
  if (show) await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 95 });
}
await b.close(); console.log('part', part, 'done');
