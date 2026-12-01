// Mockup: the grass tufts (grasshalm) in a darker, clean green - a shade darker than the meadow,
// no dark olive block behind each cell - on the start screen with everything decided so far
// (yellow buttons, palm variant A, flowers without seams). Browser-only overrides.
// Run from the repo root: node design/crafting-specs/ref-mix/quelle-v87/gras-fix.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs');
const out = process.argv[2];
const YELLOW = fs.readFileSync(__dirname + '/palmen-varianten.cjs', 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1];
const FLOWER_FIX = '.ent.flowerplus span{background:currentColor}';
const PK = ['frondLit', 'frond', 'curtain', 'curtainLit', 'trunkLit', 'trunk', 'trunkShade', 'date', 'dateLit', 'stem'];
const PA = ['#b8dc84', '#9cc46e', '#e9c46a', '#f0a050', '#e8b878', '#c98a58', '#f2ca90', '#f5c451', '#ffda6e', '#b08a48'];
// meadow on the start screen ~ #87ac5e; the tufts sit one step darker, tip lightest
const GRASS = { tip: '#76a24e', mid: '#689446', base: '#5a843d' };
const GRASS_SHADE = 0.1; // like the player: backing only 10 % darker than the blade
const PALM = { id: 'mock-palm', asset: 'palm', x: 50.1, y: 41, scale: 1 };
async function shot(b, grass, file) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
  await p.route(/\/src\/(data\/(theme|world)\.json|App\.tsx)/, async (route) => {
    const r = await route.fetch(); let t = await r.text(); const u = route.request().url();
    if (u.includes('App.tsx')) t = t.replace('shade: kind === "bench" ? FURNITURE_SHADE : void 0', `shade: kind === "bench" ? FURNITURE_SHADE : kind === "palm" ? 0.2 : ${grass ? `kind === "grasshalm" ? ${GRASS_SHADE} : ` : ''}void 0`);
    else if (u.includes('theme.json')) {
      PK.forEach((k, i) => { t = t.replace(new RegExp(`"palm\\.${k}":\\s*"#[0-9a-fA-F]{6}"`, 'g'), `"palm.${k}": "${PA[i]}"`); });
      if (grass) for (const [k, v] of Object.entries(GRASS)) t = t.replace(new RegExp(`"grassTuft\\.${k}":\\s*"#[0-9a-fA-F]{6}"`, 'g'), `"grassTuft.${k}": "${v}"`);
    } else t = t.replace('export const added = [', `export const added = [${JSON.stringify(PALM)},`);
    await route.fulfill({ response: r, body: t });
  });
  await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: YELLOW + FLOWER_FIX }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/${file}.png` });
  const g = await p.evaluate(() => { const e = [...document.querySelectorAll('.ent.grasshalm')].find((e) => { const r = e.getBoundingClientRect(); return r.left > 380 && r.left < 900 && r.top > 500 && r.top < 860; }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await p.screenshot({ path: `${out}/${file}-zoom.png`, clip: { x: g.x - 30, y: g.y - 20, width: g.w + 60, height: g.h + 40 } });
  if (grass) {
    await p.evaluate(() => { const vis = [...document.querySelectorAll('.ent.grasshalm')].find((e) => { const r = e.getBoundingClientRect(); return r.left > 380 && r.left < 900 && r.top > 500 && r.top < 860; });
      document.querySelectorAll('*').forEach((e) => (e.style.visibility = 'hidden')); document.documentElement.style.background = document.body.style.background = 'transparent'; vis.style.visibility = 'visible'; vis.id = 'iso'; });
    await (await p.$('#iso')).screenshot({ path: `${out}/gras-halm.png`, omitBackground: true });
  }
  await ctx.close();
}
(async () => { const b = await chromium.launch(); await shot(b, false, 'gras-aktuell'); await shot(b, true, 'gras-neu'); await b.close(); })();
