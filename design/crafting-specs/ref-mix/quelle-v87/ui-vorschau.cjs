// Preview (not in the game): the rest of the UI in the new design system, before/after.
// /test link (no intro), dev server on :5199; designsystem-ui.css is laid over the real screens.
// States: world HUD (clock, quest panel, F prompt, avatar, coins), avatar menu, inventory,
// Mitchy's choice panel, Sell Items, and the dialogue box (its real markup, see src/ui/Dialogue.tsx).
// Run from the repo root: node design/crafting-specs/ref-mix/quelle-v87/ui-vorschau.cjs <outdir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const out = process.argv[2];
const BAG = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(__dirname, '../../../icons/coin-bag.svg')).toString('base64');
const MITCHY = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(__dirname, '../../../avatars/mitchy.svg')).toString('base64');
const COIN = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(__dirname, '../../../icons/coin.svg')).toString('base64');
const NEW = fs.readFileSync(path.join(__dirname, 'designsystem-ui.css'), 'utf8').replace(/url\(BAG\)/g, `url("${BAG}")`).replace(/url\(COIN\)/g, `url("${COIN}")`).replace(/url\(MITCHY\)/g, `url("${MITCHY}")`);
const DIALOGUE = `<div class="ds-dialogue-wrap mk-dialogue"><div class="ds-dialogue"><div class="ds-dialogue-name">Mitchy</div><span class="ds-bracket tl"></span><span class="ds-bracket tr"></span><span class="ds-bracket bl"></span><span class="ds-bracket br"></span><div class="ds-dialogue-text">Oh, you're awake! Want me to show you around the island? There's a garden bed right next to you.</div></div><div class="ds-options" role="listbox"><button class="ds-option sel" role="option">Sure, show me!</button><button class="ds-option" role="option">Maybe later</button></div></div>`;
(async () => {
  const b = await chromium.launch();
  for (const mode of ['aktuell', 'neu']) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    const look = async () => { if (mode === 'neu') { await p.addStyleTag({ content: NEW }); await p.evaluate(() => { const a = document.querySelector('.hud-coin-amount'); if (a) a.textContent = a.textContent.replace(/^[:\s]+/, ''); }); } await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700); };
    const shot = (n) => p.screenshot({ path: `${out}/ui-${n}-${mode}.png` });
    await p.goto('http://localhost:5199/test'); await p.waitForTimeout(2500); await p.click('.landing-option'); await p.waitForTimeout(3000); await look();
    await shot('1-welt');
    await p.evaluate((h) => { document.querySelector('.app').insertAdjacentHTML('beforeend', h); }, DIALOGUE); await look(); await shot('2-dialog');
    await p.evaluate(() => document.querySelector('.mk-dialogue').remove());
    await p.click('.hud-avatar'); await p.waitForTimeout(800); await shot('3-menue');
    await p.click('.hud-orbit-btn[aria-label="INVENTORY"]'); await p.waitForTimeout(1200);
    // new: the inventory in the same frame as crafting and shop (Sheet's `fill`: top of the screen to the bottom)
    if (mode === 'neu') await p.evaluate(() => { const s = document.querySelector('.ds-sheet'); s.classList.add('fill'); s.style.transform = ''; const st = document.createElement('style'); st.textContent = '.ds-sheet.fill{transform:none!important}'; document.head.appendChild(st);
    });
    await look(); await shot('4-inventar');
    // to Mitchy: move the saved player next to him and come back
    await p.keyboard.press('Escape'); await p.waitForTimeout(400); await p.keyboard.press('Control+s'); await p.waitForTimeout(1200);
    await p.evaluate(() => { const k = Object.keys(localStorage).find((k) => k.includes('ascii-village-save')); const s = JSON.parse(localStorage.getItem(k)); s.player = { x: 47, y: 57 }; localStorage.setItem(k, JSON.stringify(s)); });
    await p.reload(); await p.waitForTimeout(2500); await p.click('.landing-option').catch(() => {}); await p.waitForTimeout(2500);
    await p.keyboard.press('ArrowUp'); await p.waitForTimeout(600); await p.keyboard.press('f'); await p.waitForTimeout(1000); await look(); await shot('5-mitchy');
    await p.click('.ds-option:nth-of-type(3)').catch(async () => { await p.locator('.ds-option', { hasText: 'Sell Items' }).click(); }); await p.waitForTimeout(1200); await look(); await shot('6-verkaufen');
    await ctx.close();
  }
  await b.close();
})();
