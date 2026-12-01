// Sheet of the player variants. Run: node spieler-varianten-sheet.cjs <shot-dir> <out.png> [--mono]
const { chromium } = require('playwright'); const fs = require('fs');
const S = process.argv[2], out = process.argv[3], MONO = process.argv.includes('--mono');
const items = [['aktuell','Aktuell · Schatten 30 % + dunkler Rand'],['ohne-rand','Ohne dunklen Rand'],['ohne-rand-hell','Ohne Rand · Schatten 10 %'],['flach','Flach · nur Farbflächen']];
const img = (n) => 'data:image/png;base64,' + fs.readFileSync(`${S}/${n}-zoom.png`).toString('base64');
const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap" rel="stylesheet"><style>
body{margin:0;background:#fafafa;font-family:Inter,sans-serif}.w{display:flex;gap:40px;padding:48px}
figure{margin:0}img{width:300px;display:block;border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,.08);${MONO ? 'filter:grayscale(1);' : ''}}
figcaption{color:#9a9a9a;font-size:13px;margin-bottom:10px}</style></head><body><div class="w">${items.map(([n,c])=>`<figure><figcaption>${c}</figcaption><img src="${img(n)}"></figure>`).join('')}</div></body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({deviceScaleFactor:2,viewport:{width:1416,height:500}});await p.setContent(html);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
const e=await p.$('.w');await e.screenshot({path:out});await b.close();})();
