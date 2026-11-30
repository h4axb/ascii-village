// mockup: the start screen's buttons in the crafting panel's design system (not in the game)
const { chromium } = require('playwright');
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600&display=swap');
.landing-actions.landing-actions{gap:14px!important}
.ds-option.landing-option.landing-option{background:#ffda6e!important;border:0!important;border-radius:16px!important;box-shadow:2px 3px 0 #8a6a24!important;color:#8a6a24!important;font-family:Fredoka,sans-serif!important;font-weight:500!important;font-size:20px!important;letter-spacing:.2px!important;outline:none!important}
.ds-option.landing-option.landing-option *{font-family:Fredoka,sans-serif!important;color:inherit!important}
.ds-option.landing-option.landing-option::before,.ds-option.landing-option.landing-option::after{display:none!important}
.landing-option .landing-mark{display:none!important}
.ds-option.landing-option.start.start{background:#f0913f!important;color:#ffffff!important;box-shadow:2px 3px 0 #b8621f!important}
.ds-option.landing-option.landing-option:disabled{background:#f8e8b8!important;color:#c2a66c!important;box-shadow:none!important;opacity:1!important}
`;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
 await p.goto('http://localhost:5199/'); await p.waitForTimeout(3500);
 await p.addStyleTag({ content: CSS }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
 console.log(await p.evaluate(() => { const e = document.querySelector('.landing-option'); const s = getComputedStyle(e); return [s.fontFamily, s.background.slice(0, 40), s.borderRadius].join(' | '); }));
 await p.screenshot({ path: 'bc/start-new.png' }); await b.close(); })();
