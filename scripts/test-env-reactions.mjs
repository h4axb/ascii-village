// Checks the plants' poses (src/envReact.ts) for every reacting asset, in all
// four directions:  node scripts/test-env-reactions.mjs
//  - the base row never moves (a flower: its heart); before and after a reaction there is no pose
//    (the sprite at rest is drawn), the visible motion lasts as long as asked
//  - every drawn cell is a cell of the sprite, a mass of leaves has no holes
//  - sideways the art above the base moves the way the player goes
import { transformWithEsbuild } from 'vite';
import { readFileSync } from 'node:fs';
const url = async (f, fix = (s) => s) => 'data:text/javascript;base64,' + Buffer.from(fix((await transformWithEsbuild(readFileSync(f, 'utf8'), f)).code)).toString('base64');
const phys = await url('src/treePhysics.ts');
const T = await import(phys);
const E = await import(await url('src/envReact.ts', (s) => s.replace('./treePhysics', phys)));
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
      const p = E.poseOf(f, { sprite: a.sprite, bg: a.bg, dx, dy, at: w / 2, v: 5.6, scale: 0.25 }, ms);
      if (!p) continue;
      let moved = false;
      if (p.rects) { // a flower: its heart (the last one) stays, the petals always touch it
        const [up, down, left, right, heart] = p.rects;
        if (heart.x !== 2 || heart.y !== 1 || heart.w !== 2 || heart.h !== 1) base = false;
        const near = (a, b) => Math.abs(a - b) < 1e-9;
        if (!near(up.y + up.h, 1) || down.y !== 2 || !near(left.x + left.w, 2) || right.x !== 4) holes++;
        if (up.h !== 1 || left.w !== 2) last = ms + 5;
        continue;
      }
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
    if (dx && f === 'tuft') check(`${name}: bends the way you go`, Math.sign(lean) === dx, `${lean}`);
    console.log(name, 'visible', last, 'ms, lean', lean);
  }
}
// trees: how hard decides (walking 5.6 m/s, running 9.6 m/s in the game's scale)
const peakOf = (v) => Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(T.swayAt(v, i * 5))));
const turns = (v) => Array.from({ length: 118 }, (_, i) => (T.swayAt(v, i * 5 + 5) > 0) !== (T.swayAt(v, i * 5 + 10) > 0)).filter(Boolean).length;
for (const v of [T.SHOVE, 5.6, 9.6]) {
  let peak = 0;
  for (let ms = 0; ms < 2000; ms += 5) peak = Math.max(peak, Math.abs(T.swayAt(v, ms)));
  console.log(`bump ${v} m/s: ${(peak * 100).toFixed(0)} cm, ${turns(v)} turns, coconut ${T.tearsFruit(v)}`);
}
check('walking keeps the coconuts', !T.tearsFruit(5.9) && !T.tearsFruit(T.SHOVE));
check('running tears one off', T.tearsFruit(9));
check('running swings it further and faster', peakOf(9.6) > 2 * peakOf(5.6) && turns(9.6) > turns(5.6));
check('free fall: 2 m in 0.64 s, then the bounce', Math.abs(T.fallMs(5) / 1.5 - 638.6) < 1);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
