// The start screen in parts (not in the game): the background without the subtitle "a cozy island",
// the player (and shadow), the palms and the buttons, with the flower and grass fixes applied; plus the measured
// size/text position of the three yellow buttons (for make-start-buttons.cjs). Browser-only overrides.
// Run from the repo root (dev server on :5199): node design/crafting-specs/ref-mix/quelle-v87/startscreen-teile.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs');
const out = process.argv[2];
const YELLOW = fs.readFileSync(__dirname + '/palmen-varianten.cjs', 'utf8').match(/const CSS = `([\s\S]*?)`;/)[1];
const FIX = '.ent.flowerplus span{background:currentColor}';
const GRASS = { tip: '#76a24e', mid: '#689446', base: '#5a843d' };
const HIDE = '.landing-subtitle,.subtitle,.player-sprite,.player-shadow,.ent.palm{visibility:hidden!important}';
(async () => {
  const b = await chromium.launch();
  for (const [name, vw, vh] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.route(/\/src\/(data\/theme\.json|App\.tsx)/, async (route) => {
      const r = await route.fetch(); let t = await r.text();
      if (route.request().url().includes('App.tsx')) t = t.replace('shade: kind === "bench" ? FURNITURE_SHADE : void 0', 'shade: kind === "bench" ? FURNITURE_SHADE : kind === "grasshalm" ? 0.1 : void 0');
      else for (const [k, v] of Object.entries(GRASS)) t = t.replace(new RegExp(`"grassTuft\\.${k}":\\s*"#[0-9a-fA-F]{6}"`, 'g'), `"grassTuft.${k}": "${v}"`);
      await route.fulfill({ response: r, body: t });
    });
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
    await p.addStyleTag({ content: YELLOW + FIX + HIDE }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
    if (name === 'desktop') {
      const m = await p.evaluate(() => [...document.querySelectorAll('.landing-option')].map((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return { text: e.innerText.trim(), w: r.width, h: r.height, fs: cs.fontSize, ls: cs.letterSpacing, pad: cs.padding }; }));
      fs.writeFileSync(`${out}/buttons-mass.json`, JSON.stringify(m, null, 1)); console.log(JSON.stringify(m));
    }
    await p.screenshot({ path: `${out}/startscreen-${name}-mit-buttons.png` });
    await p.addStyleTag({ content: '.landing-actions,.landing-option{visibility:hidden!important}' }); await p.waitForTimeout(200);
    await p.screenshot({ path: `${out}/startscreen-${name}-hintergrund.png` });
    await ctx.close();
  }
  await b.close();
})();
