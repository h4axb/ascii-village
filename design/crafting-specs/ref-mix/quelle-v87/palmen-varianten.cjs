// Mockup: the palm recoloured to the start screen's colours - three variants + the current one,
// on the real start screen (dev server on :5199) with the yellow buttons and one palm placed beside
// the player. The palm's colours are theme swatches (src/data/theme.json palm.*); they and the
// extra palm are swapped in the browser only - the game's files stay as they are.
// Run from the repo root: node design/crafting-specs/ref-mix/quelle-v87/palmen-varianten.cjs <outdir>
const { chromium } = require('playwright');
const out = process.argv[2];
const K = ['frondLit', 'frond', 'curtain', 'curtainLit', 'trunkLit', 'trunk', 'trunkShade', 'date', 'dateLit', 'stem'];
const V = {
  aktuell: null,
  'a-wiese': ['#b8dc84', '#9cc46e', '#e9c46a', '#f0a050', '#e8b878', '#c98a58', '#f2ca90', '#f5c451', '#ffda6e', '#b08a48'],
  'b-sonne': ['#e4ef96', '#c8dc72', '#ffda6e', '#f0913f', '#f2ca90', '#e8a060', '#ffe39a', '#f6bf55', '#ffda6e', '#c09048'],
  'c-lagune': ['#a8ecc8', '#8cdfb4', '#ffe39a', '#f28c6a', '#f2ca90', '#d49a6a', '#fff0b0', '#ffda6e', '#fff0b0', '#b89060'],
};
// the palm's cell backing: 55 % darker today (every sprite's default) - lighter in the variants,
// like the player's fix, so the new colours carry instead of a dark olive block
const PALM_SHADE = 0.2;
const PALM = { id: 'mock-palm', asset: 'palm', x: 50.1, y: 41, scale: 1 };
// the yellow buttons (startscreen-gelb-mockup.cjs), title kept
const CSS = `@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600&display=swap');
.landing-actions.landing-actions{gap:14px!important}
.ds-option.landing-option.landing-option{background:#ffda6e!important;border:0!important;border-radius:16px!important;box-shadow:2px 3px 0 #8a6a24!important;color:#8a6a24!important;font-family:Fredoka,sans-serif!important;font-weight:500!important;font-size:20px!important;letter-spacing:.2px!important;outline:none!important}
.ds-option.landing-option.landing-option *{font-family:Fredoka,sans-serif!important;color:inherit!important}
.ds-option.landing-option.landing-option::before,.ds-option.landing-option.landing-option::after{display:none!important}
.landing-option .landing-mark{display:none!important}
.ds-option.landing-option.landing-option:disabled{background:#f8e8b8!important;color:#c2a66c!important;box-shadow:none!important;opacity:1!important}`;
(async () => {
  const b = await chromium.launch();
  for (const [name, cols] of Object.entries(V)) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.route(/\/src\/(data\/(theme|world)\.json|App\.tsx)/, async (route) => {
      const r = await route.fetch(); let t = await r.text();
      if (route.request().url().includes('App.tsx')) { if (cols) t = t.replace('shade: kind === "bench" ? FURNITURE_SHADE : void 0', `shade: kind === "bench" ? FURNITURE_SHADE : kind === "palm" ? ${PALM_SHADE} : void 0`); }
      else if (route.request().url().includes('theme.json')) { if (cols) K.forEach((k, i) => { t = t.replace(new RegExp(`"palm\\.${k}":\\s*"#[0-9a-fA-F]{6}"`, 'g'), `"palm.${k}": "${cols[i]}"`); }); }
      else t = t.replace('export const added = [', `export const added = [${JSON.stringify(PALM)},`);
      await route.fulfill({ response: r, body: t });
    });
    await p.goto('http://localhost:5199/'); await p.waitForTimeout(3000);
    await p.addStyleTag({ content: CSS }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/palme-${name}.png` });
    await ctx.close();
  }
  await b.close();
})();
