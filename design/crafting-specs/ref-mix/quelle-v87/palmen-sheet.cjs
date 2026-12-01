// 2 x 2 sheet of the palm variants. Run from ref-mix/: node quelle-v87/palmen-sheet.cjs
const { chromium } = require('playwright'); const fs = require('fs');
const items = [['aktuell', 'Aktuell'], ['a-wiese', 'A · Wiese (Grasgrün, Sandstamm)'], ['b-sonne', 'B · Sonne (Gelbgrün, warmer Stamm)'], ['c-lagune', 'C · Lagune (Mintgrün wie Wasserkante)']];
const src = (n) => 'data:image/png;base64,' + fs.readFileSync(`palme/palme-${n}.png`).toString('base64');
const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap" rel="stylesheet"><style>
body{margin:0;background:#fafafa;font-family:Inter,sans-serif}.w{display:grid;grid-template-columns:repeat(2,640px);gap:36px 28px;padding:36px;width:max-content}
figure{margin:0}img{width:640px;display:block;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.08)}
figcaption{color:#9a9a9a;font-size:12px;margin-top:12px}</style></head><body><div class="w">${items.map(([n, c]) => `<figure><img src="${src(n)}"><figcaption>${c}</figcaption></figure>`).join('')}</div></body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 1000 } }); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await (await p.$('.w')).screenshot({ path: 'sheet-palmen-varianten.png' }); await b.close(); })();
