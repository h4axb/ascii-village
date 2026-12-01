// The game-scene reference with ONLY the HUD profile swapped for the fixed in-game render
// (light backing, no dark glyph ring). Run from ref-mix/: node quelle-v87/spielszene-profil-fix.cjs [cx cy d]
const { chromium } = require('playwright'); const fs = require('fs');
const [cx, cy, d] = (process.argv.slice(2).length ? process.argv.slice(2) : ['93', '707', '128']).map(Number);
const u = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const out = await p.evaluate(async ([ref, hud, cx, cy, d]) => {
    const L = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; };
    const R = await L(ref), H = await L(hud);
    const c = document.createElement('canvas'); c.width = R.width; c.height = R.height; const x = c.getContext('2d');
    x.drawImage(R, 0, 0);
    // hud-profil-neu.png: the 104 css-px circle at 2x with 10 css px around it -> circle at 20..228
    x.save(); x.beginPath(); x.arc(cx, cy, d / 2, 0, Math.PI * 2); x.clip();
    x.imageSmoothingQuality = 'high'; x.drawImage(H, 20, 20, 208, 208, cx - d / 2, cy - d / 2, d, d); x.restore();
    return c.toDataURL('image/png');
  }, [u('ref-spielszene.png'), u('quelle-v87/hud-profil-neu.png'), cx, cy, d]);
  fs.writeFileSync('ref-spielszene-profil-neu.png', Buffer.from(out.split(',')[1], 'base64')); await b.close();
})();
