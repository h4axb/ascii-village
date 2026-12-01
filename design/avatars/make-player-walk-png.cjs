// PNGs of the player's walk-down cycle from the SVGs (transparent background): each frame,
// plus a horizontal sprite strip of all four. Run from the repo root: node design/avatars/make-player-walk-png.cjs [scale]
const { chromium } = require('playwright'); const fs = require('fs');
const D = 'design/avatars/player-walk/', K = +(process.argv[2] || 1), W = 576, H = 580;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W * 4, height: H }, deviceScaleFactor: K });
  const im = (n) => 'data:image/svg+xml;base64,' + fs.readFileSync(D + n).toString('base64');
  await p.setContent(`<body style="margin:0;background:transparent;display:flex">${[1, 2, 3, 4].map((i) => `<img id="f${i}" src="${im(`walk-down-${i}.svg`)}" width="${W}" height="${H}">`).join('')}</body>`);
  await p.waitForTimeout(500);
  for (const i of [1, 2, 3, 4]) await (await p.$(`#f${i}`)).screenshot({ path: `${D}walk-down-${i}.png`, omitBackground: true });
  await p.screenshot({ path: `${D}walk-down-strip.png`, omitBackground: true });
  await b.close();
})();
