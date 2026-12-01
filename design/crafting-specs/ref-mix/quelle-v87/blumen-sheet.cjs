// Before/after of the flower seam fix. Run from ref-mix/: node quelle-v87/blumen-sheet.cjs
const { chromium } = require('playwright'); const fs = require('fs');
const src = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const items = [['blume/blume-aktuell-zoom.png', 'Aktuell · Fugen zwischen den Zellen'], ['blume/blume-neu-zoom.png', 'Neu · jede Zelle ganz in ihrer Farbe']];
const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap" rel="stylesheet"><style>
body{margin:0;background:#fafafa;font-family:Inter,sans-serif}.w{display:flex;gap:28px;padding:36px;width:max-content}
figure{margin:0}img{width:360px;display:block;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.08);image-rendering:pixelated}
figcaption{color:#9a9a9a;font-size:12px;margin-top:12px}</style></head><body><div class="w">${items.map(([f, c]) => `<figure><img src="${src(f)}"><figcaption>${c}</figcaption></figure>`).join('')}</div></body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 900, height: 500 } }); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  await (await p.$('.w')).screenshot({ path: 'sheet-blumen-fix.png' }); await b.close(); })();
