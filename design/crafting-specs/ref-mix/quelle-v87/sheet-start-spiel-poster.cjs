// Sheet: start screen (no title, yellow buttons) · game scene · poster. Run from ref-mix/: node quelle-v87/sheet-start-spiel-poster.cjs
const { chromium } = require('playwright'); const fs = require('fs');
const items = [['startscreen-ohne-titel-gelb.png', 'Startbildschirm · ohne Titel · Buttons gelb'], ['ref-spielszene-profil-neu.png', 'Spiel'], ['ref-poster-ohne-titel.png', 'Poster']];
const src = (f) => `data:image/${f.endsWith('webp') ? 'webp' : 'png'};base64,` + fs.readFileSync(f).toString('base64');
const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap" rel="stylesheet"><style>
body{margin:0;background:#fafafa;font-family:Inter,sans-serif}.w{display:flex;gap:26px;padding:32px 32px 40px;align-items:flex-start;width:max-content}
figure{margin:0}img{height:360px;display:block;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.08)}
figcaption{color:#9a9a9a;font-size:12px;margin-top:12px}</style></head><body><div class="w">${items.map(([f, c]) => `<figure><img src="${src(f)}"><figcaption>${c}</figcaption></figure>`).join('')}</div></body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 3, viewport: { width: 2200, height: 500 } }); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await (await p.$('.w')).screenshot({ path: 'sheet-start-spiel-poster.png' }); await b.close(); })();
