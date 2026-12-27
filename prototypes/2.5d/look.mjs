// node look.mjs out.png pitch yaw dist fov px py  (one still, for checking)
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const jobs = process.argv.slice(2);
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('console', (m) => console.log('>', m.text().slice(0, 300))); p.on('pageerror', (e) => console.log('!', e.message));
await p.addInitScript(() => { window.__DEMO = true; });
await p.goto(new URL('./dist/asciia-bay-2-5d.html', import.meta.url).href);
await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 40000 });
await p.addStyleTag({ content: '#panel{display:none}' });
for (const j of jobs) {
  const [out, pitch, yaw, dist, fov, x, y, ...at] = j.split(':'); const t = Date.now();
  await p.evaluate((v) => { const q = window.__p; Object.assign(q.view, { pitch: +v[0], yaw: +v[1], dist: +v[2], fov: +v[3] }); q.S.p = [+v[4], +v[5]]; q.S.c = [+v[4] + 2, +v[5]]; q.S.trail = []; q.S.look = null; q.view.free = v[6] ? new q.THREE.Vector3(+v[6], +v[7], +v[8]) : null; q.tick(0.03); q.draw(0.03); }, [pitch, yaw, dist, fov, x, y, ...at]);
  await p.screenshot({ path: out }); console.log(out, Date.now() - t, 'ms', await p.evaluate(() => JSON.stringify(window.__p.info.render)));
}
await b.close();
