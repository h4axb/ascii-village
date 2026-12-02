// Overview of the UI preview: each state before / after. Run from ref-mix/: node quelle-v87/ui-vorschau-sheet.cjs
const { chromium } = require('playwright'); const fs = require('fs');
const S = [['1-welt', 'Welt · Uhr, Quest-Panel, F-Hinweis, Avatar, Münzen'], ['2-dialog', 'Dialogbox mit Antworten'], ['3-menue', 'Avatar-Menü'], ['4-inventar', 'Inventar'], ['5-mitchy', 'Mitchys Auswahl'], ['6-verkaufen', 'Verkaufen'], ['7-crafting', 'Crafting-Panel (Mockup)', 'Vorher · v87', 'Neu · v90: Geld-Kante, Craft-Kante, Chat läuft hinter der Eingabe weiter']];
const src = (f) => 'data:image/png;base64,' + fs.readFileSync(`ui-vorschau/${f}`).toString('base64');
const html = `<html><head><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap" rel="stylesheet"><style>
body{margin:0;background:#fafafa;font-family:Inter,sans-serif}.w{display:grid;grid-template-columns:repeat(2,640px);gap:14px 28px;padding:36px;width:max-content}
h3{grid-column:1/-1;margin:22px 0 0;color:#8a8a8a;font-weight:500;font-size:14px}
figure{margin:0}img{width:640px;display:block;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.08)}
figcaption{color:#9a9a9a;font-size:12px;margin-top:10px}</style></head><body><div class="w">${S.map(([n, c, ca = 'Aktuell', cn = 'Neu · Designsystem']) => `<h3>${c}</h3><figure><img src="${src(`ui-${n}-aktuell.png`)}"><figcaption>${ca}</figcaption></figure><figure><img src="${src(`ui-${n}-neu.png`)}"><figcaption>${cn}</figcaption></figure>`).join('')}</div></body></html>`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 1000 } }); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  await (await p.$('.w')).screenshot({ path: 'sheet-ui-designsystem.png' }); await b.close(); })();
