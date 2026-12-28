// Checks the plants' poses (src/envReact.ts) for every reacting asset, in all
// four directions:  node scripts/test-env-reactions.mjs
//  - the base row never moves; before and after a reaction there is no pose
//    (the sprite at rest is drawn), the visible motion lasts as long as asked
//  - every drawn cell is a cell of the sprite, a mass of leaves has no holes
//  - sideways the art above the base moves the way the player goes
import { transformWithEsbuild } from 'vite';
import { readFileSync } from 'node:fs';
const out = await transformWithEsbuild(readFileSync('src/envReact.ts', 'utf8'), 'envReact.ts');
const E = await import('data:text/javascript;base64,' + Buffer.from(out.code).toString('base64'));
const file = (n) => ({ asset: n, kind: 'decor', ...JSON.parse(readFileSync(`src/data/assets/${n}.json`)) });
const things = ['grass-new-meadow-a', 'grass-new-meadow-b', 'grass-new-meadow-c', 'bush-simple', 'palm-coconut'].map(file);
things.push({ asset: 'flowerplus', kind: 'flowerplus', sprite: ['  ██  ', '██████', '  ██  '] });
const RANGE = { tuft: [200, 350], bush: [350, 500], flower: [350, 500], crown: [400, 600] };
let bad = 0;
const check = (name, ok, more = '') => { if (!ok) bad++; if (!ok || process.argv.includes('-v')) console.log(ok ? 'ok  ' : 'FAIL', name, more); };
for (const a of things) {
  const f = E.familyOf(a), h = a.sprite.length, w = Math.max(...a.sprite.map((l) => l.length));
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const name = `${a.asset} ${dx},${dy}`;
    let last = 0, lean = 0, base = true, real = true, holes = 0;
    for (let ms = 0; ms < 1000; ms += 5) {
      const p = E.poseOf(f, { sprite: a.sprite, bg: a.bg, dx, dy, at: w / 2 }, ms);
      if (!p) continue;
      let moved = false;
      for (let y = 0; y < p.h; y++) {
        const run = [];
        for (let x = 0; x < p.w; x++) {
          const s = p.src[y * p.w + x], sx = x - p.px, sy = y - p.py;
          const drawn = (X, Y) => { const b = a.bg?.[Y]?.[X]; return (a.sprite[Y]?.[X] ?? ' ') !== ' ' || (!!b && b !== '.' && b !== ' '); };
          const rest = sx >= 0 && sx < w && sy >= 0 && drawn(sx, sy) ? sy * w + sx : -1;
          if (s !== rest) { moved = true; if (sy === h - 1) base = false; }
          if (s >= 0) { run.push(x); if (!drawn(s % w, Math.floor(s / w))) real = false; if (ms < 180 && sy < h - 1 && Math.floor(s / w) === sy) lean += sx - (s % w); }
        }
        if (f === 'bush' && run.length && run.at(-1) - run[0] + 1 !== run.length) holes++;
      }
      if (moved) last = ms + 5;
    }
    check(`${name}: base stays`, base);
    check(`${name}: only its own cells`, real);
    check(`${name}: no holes`, !holes);
    check(`${name}: visible motion in range`, last >= RANGE[f][0] && last <= RANGE[f][1], `${last} ms, wanted ${RANGE[f]}`);
    if (dx && f !== 'crown' && f !== 'bush') check(`${name}: bends the way you go`, Math.sign(lean) === dx, `${lean}`);
    console.log(name, 'visible', last, 'ms, lean', lean);
  }
}
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
