// Exports what the 2.5D prototype needs from the running game: the ground picture, every asset on its
// own, the player's walk frames, and heights / water / free tiles as data.
//   npx vite --port 5199 (repo root), then: node bake.mjs
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const BASE = process.env.BASE ?? 'http://127.0.0.1:5199';
const OUT = new URL('./baked/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const TW = 100, TH = 92; // the part of the map used, in tiles
const now = Date.now();
const save = (x, y) => ({ version: 1, anchor: now, anchorReal: now, timeScale: 1, player: { x, y }, inv: {}, money: 0, storages: [], bag: [], equippedId: null, removedIds: [], shaken: [], plantedCrops: [], introDone: true, quest: { part: 'q1', step: 0, gathered: 0 } });
const b = await chromium.launch();
async function open(W, H, dpr, x, y) {
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
  await c.addInitScript((s) => localStorage.setItem('ascii-village-save-1', JSON.stringify(s)), save(x, y));
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('!', e.message));
  // no object shadows painted into the ground: the 3D light casts its own
  await p.route('**/src/terrain.ts*', async (r) => { const q = await r.fetch(); await r.fulfill({ response: q, body: (await q.text()).replace(/groundShadow\(\)/g, '0') }); });
  await p.goto(BASE + '/1');
  await p.waitForFunction(() => document.documentElement.dataset.font);
  await p.waitForTimeout(800);
  await p.click('button.start').catch(() => {});
  await p.waitForFunction(() => window.__qt?.().state, null, { timeout: 20000 });
  await p.waitForTimeout(3500);
  return p;
}
const only = (p, sel) => p.addStyleTag({ content: `html,body,#root,#root *:not(${sel}):not(${sel} *){background-color:transparent!important} body *{visibility:hidden!important} ${sel},${sel} *{visibility:visible!important}` });

async function world() {
  const W = 1560, H = 1450, p = await open(W, H, 3, 40, 47);
  await p.mouse.move(W / 2, H / 2);
  for (let i = 0; i < 36; i++) { await p.mouse.wheel(0, 200); await p.waitForTimeout(25); }
  await p.waitForTimeout(2500);
  const data = await p.evaluate(async ([TW, TH]) => {
    const w = await import('/src/world.ts'), e = await import('/src/elevation.ts');
    const cw = TW * 4, ch = TH * 2, h = [], conn = [], face = [], faceN = [], water = [], free = [];
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = e.elevIndex(x, y);
      h.push(e.elevHeight(i)); conn.push(e.elevConn(i)); face.push(e.elevFace(i)); faceN.push(e.elevFaceN(i));
    }
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { water.push(w.isOpenWater(x, y) ? 2 : w.isWater(x, y) ? 1 : 0); free.push(window.__qt().blocked(x, y) ? 0 : 1); }
    const r = document.querySelector('.world').getBoundingClientRect();
    const els = [...document.querySelectorAll('.world .ent')].map((el, i) => {
      el.dataset.bk = i; const q = el.getBoundingClientRect(), s = r.width / w.GROUND_W; // px per ch
      const ly = r.height / w.GROUND_H;
      return { i, cls: el.className.baseVal ?? el.className, x: (q.x - r.x) / s / 4, y: (q.y - r.y) / ly / 2, w: q.width / s / 4, h: q.height / ly / 2, rect: [q.x, q.y, q.width, q.height] };
    });
    return { cw, ch, h, conn, face, faceN, water, free, els, box: [r.x, r.y, r.width, r.height], G: [w.GROUND_W, w.GROUND_H] };
  }, [TW, TH]);
  const [bx, by, bw, bh] = data.box, tx = (bw / data.G[0]) * 4, ty = (bh / data.G[1]) * 2;
  console.log('px per tile', tx, ty, 'elements', data.els.length, 'box', data.box);
  // the assets, one picture per look
  const placed = JSON.parse(readFileSync(new URL('../../src/data/world.json', import.meta.url))).added;
  await only(p, '.bk-on');
  const looks = new Map(), items = [];
  for (const el of data.els) {
    const a = placed.filter((q) => Math.abs(q.x - el.x) < 0.3 && Math.abs(q.y - el.y) < 0.3).sort((m, n) => Math.hypot(m.x - el.x, m.y - el.y) - Math.hypot(n.x - el.x, n.y - el.y))[0];
    const name = a?.asset ?? el.cls;
    const key = a ? [a.asset, JSON.stringify(a.look ?? 0), a.rotation ?? 0].join('|') : `${el.cls}|${el.i}`;
    items.push({ name, key, x: el.x, y: el.y, w: el.w, h: el.h });
    const old = looks.get(key);
    if (!old || el.w > old.w) looks.set(key, el);
  }
  await p.addStyleTag({ content: '.bk-on.palm, .bk-on[class*=decor] { -webkit-text-fill-color: transparent }' }); // colour blocks only: the fine glyph lines shimmer in perspective
  let n = 0; const files = {};
  for (const [key, el] of looks) {
    const [x, y, w, h] = el.rect; const pad = 0;
    if (w < 1 || h < 1) continue;
    await p.evaluate((i) => { document.querySelectorAll('.bk-on').forEach((e) => e.classList.remove('bk-on')); document.querySelector(`[data-bk="${i}"]`).classList.add('bk-on'); }, el.i);
    const f = `a${n++}.png`;
    try { await p.screenshot({ path: OUT + f, omitBackground: true, clip: { x: Math.max(0, x - pad), y: Math.max(0, y - pad), width: w, height: h } }); files[key] = f; } catch (err) { console.log('skip', key, el.rect, err.message.split('\n')[0]); }
  }
  // the ground alone
  await p.evaluate(() => { document.querySelectorAll('.bk-on').forEach((e) => e.classList.remove('bk-on')); });
  const pond = JSON.parse(readFileSync(new URL('../../src/data/assets/pond-island-large.json', import.meta.url))).bg;
  const tree = pond.map((l) => [...l].map((c) => ('WXxyNOP'.includes(c) ? '#' : '.')).join('')); // the pond's tree: stands on its own
  const layers = await p.evaluate(() => [...document.querySelector('.world').children].slice(0, 14).map((e) => `${e.tagName}.${e.className} z${getComputedStyle(e).zIndex}`));
  console.log(layers.join('\n'));
  await p.evaluate(() => document.querySelectorAll('.terrain canvas').forEach((c) => c.classList.add('bk-on')));
  await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + 'ground.png', clip: { x: Math.max(0, bx), y: Math.max(0, by), width: tx * TW, height: ty * TH } });
  const { els, box, G, ...grid } = data;
  writeFileSync(OUT + 'world.json', JSON.stringify({ TW, TH, tx, ty, ...grid, tree, items, files }));
  console.log(items.length, 'items', n, 'pictures');
}
async function walk() {
  const p = await open(500, 400, 3, 36, 43);
  await only(p, '.player-rig');
  const out = {};
  for (const [k, dir] of [['idle', null], ['d', 'right'], ['a', 'left'], ['w', 'up'], ['s', 'down']]) {
    if (dir) await p.keyboard.down(k);
    const seq = [], shots = new Map();
    for (let i = 0; i < (dir ? 16 : 1); i++) {
      const buf = await p.screenshot({ omitBackground: true, clip: { x: 190, y: 130, width: 120, height: 130 } });
      const id = createHash('md5').update(buf).digest('hex').slice(0, 6);
      if (!shots.has(id)) { shots.set(id, `p-${dir ?? 'idle'}-${shots.size}.png`); writeFileSync(OUT + shots.get(id), buf); }
      seq.push(shots.get(id));
    }
    if (dir) await p.keyboard.up(k);
    out[dir ?? 'idle'] = seq; await p.waitForTimeout(200);
    console.log(dir ?? 'idle', seq.join(' '));
  }
  writeFileSync(OUT + 'walk.json', JSON.stringify(out));
}
await Promise.all([world(), walk()]);
await b.close();
