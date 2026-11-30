// crop each SVG's viewBox to what is drawn (+ a small margin), so it fills the space it is placed in
const { chromium } = require('playwright'); const fs = require('fs'); const D = process.argv[2];
(async () => { const b = await chromium.launch(); const p = await b.newPage();
 for (const f of fs.readdirSync(D).filter((x) => x.endsWith('.svg'))) {
  const src = fs.readFileSync(D + '/' + f, 'utf8'); await p.setContent(`<body style="margin:0">${src}</body>`);
  const bb = await p.evaluate(() => { const s = document.querySelector('svg'); let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; const sr = s.getBoundingClientRect(); for (const e of s.querySelectorAll('path,rect,circle,ellipse,line,text,svg svg')) { if (e.closest('defs,clipPath,pattern,filter')) continue; const r = e.getBoundingClientRect(); if (!r.width && !r.height) continue; x1 = Math.min(x1, r.left); y1 = Math.min(y1, r.top); x2 = Math.max(x2, r.right); y2 = Math.max(y2, r.bottom); } return [x1 - sr.left, y1 - sr.top, x2 - x1, y2 - y1]; });
  const m = 24, vb = [bb[0] - m, bb[1] - m, bb[2] + 2 * m, bb[3] + 2 * m].map((v) => Math.round(v));
  fs.writeFileSync(D + '/' + f, src.replace(/viewBox="[^"]*" width="\d+" height="\d+"/, `viewBox="${vb.join(' ')}" width="${vb[2]}" height="${vb[3]}"`));
 } await b.close(); })();
