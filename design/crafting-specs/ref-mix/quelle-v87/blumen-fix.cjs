// Mockup: the flowers without the grey seams, on the real start screen (dev server :5199), yellow buttons,
// plus transparent PNGs of the pink flower (fixed) and of the palm in variant A.
// The flower's '█' glyphs don't fill their 1ch x 1em cell, so a thin seam of ground shows between them
// and greys the colour. Fix: each cell's span painted in its own colour (background: currentColor).
// Browser-only overrides - the game's files stay as they are.
// Run from the repo root: node design/crafting-specs/ref-mix/quelle-v87/blumen-fix.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs');
const out = process.argv[2];
const FLOWER_FIX = '.ent.flowerplus span{background:currentColor}';
const YELLOW = fs.readFileSync(__dirname + '/palmen-varianten.cjs', 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1];
const K = ['frondLit', 'frond', 'curtain', 'curtainLit', 'trunkLit', 'trunk', 'trunkShade', 'date', 'dateLit', 'stem'];
const A = ['#b8dc84', '#9cc46e', '#e9c46a', '#f0a050', '#e8b878', '#c98a58', '#f2ca90', '#f5c451', '#ffda6e', '#b08a48'];
const PALM = { id: 'mock-palm', asset: 'palm', x: 50.1, y: 41, scale: 1 };
async function page(b, { fix, palm }) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  if (palm) await p.route(/\/src\/(data\/(theme|world)\.json|App\.tsx)/, async (route) => {
    const r = await route.fetch(); let t = await r.text(); const u = route.request().url();
    if (u.includes('App.tsx')) t = t.replace('shade: kind === "bench" ? FURNITURE_SHADE : void 0', 'shade: kind === "bench" ? FURNITURE_SHADE : kind === "palm" ? 0.2 : void 0');
    else if (u.includes('theme.json')) K.forEach((k, i) => { t = t.replace(new RegExp(`"palm\\.${k}":\\s*"#[0-9a-fA-F]{6}"`, 'g'), `"palm.${k}": "${A[i]}"`); });
    else t = t.replace('export const added = [', `export const added = [${JSON.stringify(PALM)},`);
    await route.fulfill({ response: r, body: t });
  });
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: YELLOW + (fix ? FLOWER_FIX : '') }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  return { p, ctx };
}
// only `sel` stays painted, on a transparent page
async function isolate(p, sel, file) {
  const el = await p.evaluateHandle((sel) => { const vis = [...document.querySelectorAll(sel)].find((e) => { const r = e.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight; });
    document.querySelectorAll('*').forEach((e) => (e.style.visibility = 'hidden')); document.documentElement.style.background = document.body.style.background = 'transparent';
    vis.style.visibility = 'visible'; vis.querySelectorAll('*').forEach((e) => (e.style.visibility = 'visible')); return vis; }, sel);
  await el.asElement().screenshot({ path: file, omitBackground: true });
}
(async () => {
  const b = await chromium.launch();
  for (const [name, fix] of [['aktuell', false], ['neu', true]]) { const { p, ctx } = await page(b, { fix }); await p.screenshot({ path: `${out}/blume-${name}.png` });
    const fl = await p.evaluate(() => { const e = [...document.querySelectorAll('.ent.flowerplus')].find((e) => { const r = e.getBoundingClientRect(); return r.left > 300 && r.left < 900 && r.top > 0 && r.top < 900; }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    await p.screenshot({ path: `${out}/blume-${name}-zoom.png`, clip: { x: fl.x - 24, y: fl.y - 18, width: fl.w + 48, height: fl.h + 36 } });
    if (fix) await isolate(p, '.ent.flowerplus', `${out}/blume-pink.png`);
    await ctx.close(); }
  { const { p, ctx } = await page(b, { fix: true, palm: true }); await p.screenshot({ path: `${out}/palme-a-blume-neu.png` }); await isolate(p, '.ent.palm', `${out}/palme-a.png`); await ctx.close(); }
  await b.close();
})();
