const { chromium } = require('playwright');
const out = process.argv[2];
const V = [
  ['aktuell', null, null],
  ['ohne-rand', null, null, true],
  ['ohne-rand-hell', '0.1', null, true],
  ['flach', '-1', null, true],
];
(async () => {
  const b = await chromium.launch();
  for (const [name, shade, _, noRing] of V) { globalThis.noRing = noRing; {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.route(/\/src\/(App|ColoredSprite)\.tsx/, async (route) => {
      const r = await route.fetch(); let t = await r.text();
      if (shade) t = t.replace('const PLAYER_SHADE = 0.3;', `const PLAYER_SHADE = ${shade};`);
      if (globalThis.noRing) t = t.replace('const ring = outline ?', 'const ring = outline && !(shade < 0.5) ?');
      t = t.replace('darken(hex, shade);', 'shade < 0 ? hex : darken(hex, shade);')
           .replace('if (!eye && ch !== " ") glyphs.push(', 'if (!eye && ch !== " " && shade >= 0) glyphs.push(');
      await route.fulfill({ response: r, body: t });
    });
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(3500);
    void 0;
    await p.evaluate(() => window.dispatchEvent(new Event('resize'))); await p.waitForTimeout(1200);
    await p.screenshot({ path: `${out}/${name}.png` });
    const el = await p.$('.player-sprite'); const bb = el && await el.boundingBox();
    if (bb) await p.screenshot({ path: `${out}/${name}-zoom.png`, clip: { x: bb.x - 30, y: bb.y - 30, width: bb.width + 60, height: bb.height + 60 } });
    console.log(name, JSON.stringify(bb));
    await ctx.close(); }
  }
  await b.close();
})();
