// Before/after of the grass tufts: start screen + close-up. Run from ref-mix/: node quelle-v87/gras-sheet.cjs
const { chromium } = require('playwright'); const fs = require('fs');
const src = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const fig = (f, c, w) => `<figure><img src="${src(f)}" style="width:${w}px"><figcaption>${c}</figcaption></figure>`;
const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap" rel="stylesheet"><style>
body{margin:0;background:#fafafa;font-family:Inter,sans-serif}.w{display:grid;grid-template-columns:640px 300px;gap:32px 28px;padding:36px;width:max-content;align-items:start}
figure{margin:0}img{display:block;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.08);image-rendering:pixelated}
figcaption{color:#9a9a9a;font-size:12px;margin-top:12px}</style></head><body><div class="w">
${fig('gras/gras-aktuell.png', 'Aktuell · Grasbüschel dunkler Olivblock, helle Zeichen', 640)}${fig('gras/gras-aktuell-zoom.png', 'Aktuell · Nahansicht', 300)}
${fig('gras/gras-neu.png', 'Neu · eine Stufe dunkler als die Wiese, sauber', 640)}${fig('gras/gras-neu-zoom.png', 'Neu · Nahansicht', 300)}
</div></body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1100, height: 1000 } }); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await (await p.$('.w')).screenshot({ path: 'sheet-gras-fix.png' }); await b.close(); })();
