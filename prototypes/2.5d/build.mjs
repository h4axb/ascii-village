// One self-contained page from baked/ and src/: dist/asciia-bay-2-5d.html
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const here = (p) => new URL(p, import.meta.url).pathname;
const world = JSON.parse(readFileSync(here('baked/world.json'))), walk = {};
const used = new Set(['ground.png', ...Object.values(world.files), 'p-idle-0.png', ...[0, 1].flatMap((n) => [`p-right-${n}.png`, `p-left-${n}.png`]), ...[0, 1, 9, 2].map((n) => `p-up-${n}.png`), ...[0, 1, 5, 3].map((n) => `p-down-${n}.png`)]);
const img = Object.fromEntries([...used].map((f) => [f, 'data:image/png;base64,' + readFileSync(here('baked/' + f)).toString('base64')]));
const r = await build({ entryPoints: [here('src/main.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false });
const safe = (s) => s.replace(/<\/script/g, '<\\/script');
const page = readFileSync(here('src/page.html'), 'utf8').replace('<!--APP-->', () => `<script>window.__BAKED=${safe(JSON.stringify({ world, walk, img }))}</script>\n<script type="module">${safe(r.outputFiles[0].text)}</script>`);
mkdirSync(here('dist'), { recursive: true });
writeFileSync(here('dist/asciia-bay-2-5d.html'), page);
console.log((page.length / 1e6).toFixed(1), 'MB');
