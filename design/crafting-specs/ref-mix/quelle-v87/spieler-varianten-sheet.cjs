const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const files = fs.readdirSync('cp').filter(f => f.endsWith('.png')).sort();
  const imgs = files.map(f => `<figure><img src="data:image/png;base64,${fs.readFileSync('cp/' + f).toString('base64')}"><figcaption>${f}</figcaption></figure>`).join('');
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 800 } });
  await p.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;font:12px sans-serif}img{width:100%}</style>${imgs}`);
  await p.screenshot({ path: 'cp-review.png', fullPage: true }); await b.close();
})();
