// Mockup (not in the game): the start screen with the title "ASCIIA BAY" in 16x8Pxl Sans (SIL OFL,
// design/fonts/16x8pxl), sizes and places as in the reference (images/39.png, scaled to 1440 x 900),
// the yellow buttons larger and slightly tilted, no subtitle, no palm; flower and grass fixes applied.
// The game's logo and buttons are hidden and drawn again on top. Browser-only overrides.
// Run from the repo root (dev server on :5199): node design/crafting-specs/ref-mix/quelle-v87/startscreen-pixeltitel.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const out = process.argv[2];
const FONT = fs.readFileSync(path.join(__dirname, '../../../fonts/16x8pxl/16x8pxl-sans.ttf')).toString('base64');
const GRASS = { tip: '#76a24e', mid: '#689446', base: '#5a843d' };
// measured on the reference, in px of a 1440 x 900 screen
const L = {
  desktop: { title: { left: 55, top: 58, size: 176, ls: 3, align: 'left' }, btn: { left: 65, top: 342, w: 308, h: 66, gap: 22, fs: 22 } },
  mobile: { title: { left: 0, top: 120, size: 86, ls: 1.5, align: 'center' }, btn: { left: 43, top: 330, w: 304, h: 64, gap: 20, fs: 22 } },
};
const TILT = [2, -0.8, 1.5]; // Start, Upload Save, Export Save (degrees, + = clockwise)
const css = (l) => `@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500&display=swap');
@font-face{font-family:'16x8 Pxl Sans';src:url(data:font/ttf;base64,${FONT})}
.landing-actions{display:none!important}
.landing-logo,.landing-subtitle,.subtitle,.landing-actions,.landing-option,.ent.palm{visibility:hidden!important}
.ent.flowerplus span{background:currentColor}
#mk-title{position:fixed;left:${l.title.left}px;top:${l.title.top}px;${l.title.align === 'center' ? 'right:0;' : ''}text-align:${l.title.align};font:${l.title.size}px/1 '16x8 Pxl Sans';letter-spacing:${l.title.ls}px;color:#fff;z-index:50;white-space:nowrap;-webkit-font-smoothing:none}
.mk-btn{position:fixed;left:${l.btn.left}px;width:${l.btn.w}px;height:${l.btn.h}px;border-radius:16px;background:#ffda6e;color:#8a6a24;box-shadow:2px 3px 0 #8a6a24;font:500 ${l.btn.fs}px/${l.btn.h}px Fredoka,sans-serif;letter-spacing:.2px;text-align:center;z-index:50}
.mk-btn.off{background:#f8e8b8;color:#c2a66c;box-shadow:none}`;
(async () => {
  const b = await chromium.launch();
  for (const [name, vw, vh] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const l = L[name];
    const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.route(/\/src\/(data\/theme\.json|App\.tsx)/, async (route) => {
      const r = await route.fetch(); let t = await r.text();
      if (route.request().url().includes('App.tsx')) t = t.replace('shade: kind === "bench" ? FURNITURE_SHADE : void 0', 'shade: kind === "bench" ? FURNITURE_SHADE : kind === "grasshalm" ? 0.1 : void 0');
      else for (const [k, v] of Object.entries(GRASS)) t = t.replace(new RegExp(`"grassTuft\\.${k}":\\s*"#[0-9a-fA-F]{6}"`, 'g'), `"grassTuft.${k}": "${v}"`);
      await route.fulfill({ response: r, body: t });
    });
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
    await p.addStyleTag({ content: css(l) });
    await p.evaluate(({ l, TILT }) => {
      const t = document.createElement('div'); t.id = 'mk-title'; t.textContent = 'ASCIIA BAY'; document.body.appendChild(t);
      ['Start', 'Upload Save', 'Export Save'].forEach((s, i) => { const e = document.createElement('div'); e.className = 'mk-btn' + (i === 2 ? ' off' : ''); e.textContent = s;
        e.style.top = `${l.btn.top + i * (l.btn.h + l.btn.gap)}px`; e.style.transform = `rotate(${TILT[i]}deg)`; document.body.appendChild(e); });
    }, { l, TILT });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/startscreen-pixeltitel-${name}.png` });
    await ctx.close();
  }
  await b.close();
})();
