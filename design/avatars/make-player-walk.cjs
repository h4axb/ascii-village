// The player's walk cycles as SVG, drawn like the fixed in-game look (start screen, world, HUD):
// every coloured cell gets a backing only 10 % darker than its own colour, the eye cells a dark
// brown, then the ASCII glyph in the cell's own colour on top - no dark glyph ring.
// Glyphs are real outlines (Asciia Mono, Sarasa Mono for the few it lacks), so no font is needed.
// Run: node make-player-walk.cjs <asciia-mono-400.ttf> <sarasa-mono-regular.ttf> [outdir]
const fs = require('fs'), path = require('path');
const opentype = require(require.resolve('opentype.js', { paths: [process.cwd(), __dirname] }));
const main = opentype.parse(fs.readFileSync(process.argv[2]).buffer);
const fb = opentype.parse(fs.readFileSync(process.argv[3]).buffer);
const OUT = process.argv[4] || path.join(__dirname, 'player-walk');
const DATA = path.join(__dirname, '../../src/data');
const SHADE = 0.1, EYE_BG = '#4A3028', FRAME_MS = 170;
const LINE = 20, CHW = LINE * 0.6; // one cell: 0.6em wide, 1em tall
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const darken = (h, k) => '#' + hexToRgb(h).map((v) => Math.round(v * (1 - k)).toString(16).padStart(2, '0')).join('');
const warm = (h) => { const [r, g, b] = hexToRgb(h); return r - g >= 40 && r - g <= 90 && g - b >= 5 && g - b <= 40 && r < 220; };
const EYES = { down: { rows: [12, 16], cols: [0, 99], warm: true }, left: { rows: [11, 14], cols: [12, 17] }, right: { rows: [11, 14], cols: [26, 31] } };
// the game's look on top of the raw palette, baked into the colours: the player filter
// (.player-sprite: saturate(--player-sat) brightness(1.08), --player-sat 1.28 in the active
// theme preset) and the scene grade (saturate 1.05, brightness 1.03), as CSS computes them
const satM = (s) => [[.2126 + .7874 * s, .7152 - .7152 * s, .0722 - .0722 * s], [.2126 - .2126 * s, .7152 + .2848 * s, .0722 - .0722 * s], [.2126 - .2126 * s, .7152 - .7152 * s, .0722 + .9278 * s]];
const filt = (rgb, s, b) => satM(s).map((r) => Math.min(255, Math.max(0, (r[0] * rgb[0] + r[1] * rgb[1] + r[2] * rgb[2]) * b)));
const look = (h) => '#' + filt(filt(hexToRgb(h), 1.28, 1.08), 1.05, 1.03).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const f1 = (v) => (+v.toFixed(2)).toString();
const glyphCache = {};
function glyph(ch) {
  if (glyphCache[ch]) return glyphCache[ch];
  const font = main.charToGlyphIndex(ch) ? main : fb;
  const g = font.charToGlyph(ch), k = LINE / font.unitsPerEm;
  const os2 = font.tables.os2; const mid = ((os2.sTypoAscender + os2.sTypoDescender) / 2) * k; // canvas 'middle' baseline
  const p = g.getPath(-(g.advanceWidth * k) / 2, mid, LINE);
  return (glyphCache[ch] = { id: 'g' + ch.codePointAt(0).toString(16), d: p.toPathData(2) });
}
// glyph outlines once, as <defs>; every cell <use>s one
const defs = (used) => `<defs>${[...used].map((ch) => `<path id="${glyph(ch).id}" d="${glyph(ch).d}"/>`).join('')}</defs>`;
function frameSvg(fr, pal, dir, used) {
  const z = EYES[dir]; const eyes = new Set();
  if (z) for (let y = z.rows[0]; y <= z.rows[1] && y < fr.sprite.length; y++) for (let x = z.cols[0]; x <= z.cols[1] && x < fr.sprite[y].length; x++) { const h = pal[fr.colors[y]?.[x]]; if (fr.sprite[y][x] === '·' && h && (!z.warm || warm(h))) eyes.add(`${x},${y}`); }
  let bg = '', gl = '';
  fr.sprite.forEach((line, y) => [...line].forEach((ch, x) => {
    const h = pal[fr.colors[y]?.[x]]; const eye = eyes.has(`${x},${y}`);
    if (ch === ' ' && !eye) return;
    if (eye || h) bg += `<rect x="${f1(x * CHW)}" y="${y * LINE}" width="${f1(CHW + .02)}" height="${LINE + .02}" fill="${eye ? look(EYE_BG) : look(darken(h, SHADE))}"/>`;
    if (!eye && ch !== ' ' && h) { used.add(ch); gl += `<use href="#${glyph(ch).id}" x="${f1((x + .5) * CHW)}" y="${f1((y + .5) * LINE)}" fill="${look(h)}"/>`; }
  }));
  return bg + gl;
}
// the player's pixel shadow (src/PlayerShadow.tsx): a 12 x 4 oval of half ground squares,
// 6ch x 2 ground rows in the world, colour theme player.shadow at 30 %, under the feet.
// The sprite is drawn at playerK of its cell size, so in sprite cells the shadow is 1/playerK bigger.
const SHADOW_ROWS = [[3, 6], [1, 10], [1, 10], [3, 6]], SHADOW = '#1c1c26', A = 1 / 0.6;
// proportions as on the start screen: world.ts PLAYER_SCALE x the start screen's player.scale (world.json)
const STAND_ROWS = 28, PLAYER_SCALE = 0.15 * 1.35; // src/data/player.json rows
const half = (v) => Math.round(v * 2) / 2;
function shadow(cols, rows, padTop) {
  const k = (PLAYER_SCALE * STAND_ROWS) / (rows - padTop); // App.tsx / world.ts startPlayerK
  const cx = (k * cols) / 2, footEm = k * rows;
  const x0 = half(cx - 3) / k * CHW, y0 = (half(footEm * A - 1.35) / A) / k * LINE; // in svg units
  const pw = (6 / 12) / k * CHW, ph = (2 / A / 4) / k * LINE; // one shadow pixel
  return { y1: y0 + 4 * ph, svg: `<g fill="${SHADOW}" fill-opacity=".3">${SHADOW_ROWS.map(([a, n], r) => `<rect x="${f1(x0 + a * pw)}" y="${f1(y0 + r * ph)}" width="${f1(n * pw)}" height="${f1(ph)}"/>`).join('')}</g>` };
}
fs.mkdirSync(OUT, { recursive: true });
for (const dir of ['down', 'up', 'left', 'right']) {
  const d = JSON.parse(fs.readFileSync(path.join(DATA, `walk${dir[0].toUpperCase() + dir.slice(1)}.json`)));
  const cols = Math.max(...d.frames.flatMap((f) => f.sprite.map((l) => l.length))), rows = Math.max(...d.frames.map((f) => f.sprite.length));
  const sh = shadow(cols, rows, d.padTop ?? 0);
  const W = f1(cols * CHW), H = Math.ceil(Math.max(rows * LINE, sh.y1)), head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" shape-rendering="crispEdges">`;
  const usedAll = new Set();
  const frames = d.frames.map((fr) => { const u = new Set(); const f = sh.svg + frameSvg(fr, d.palette, dir, u); u.forEach((c) => usedAll.add(c)); return { f, u }; });
  frames.forEach(({ f, u }, i) => fs.writeFileSync(path.join(OUT, `walk-${dir}-${i + 1}.svg`), `${head}\n${defs(u)}\n${f}\n</svg>\n`));
  const n = frames.length, dur = (n * FRAME_MS) / 1000;
  // each frame shows for FRAME_MS, then waits for the cycle to come round again
  const anim2 = frames.map(({ f }, i) => `<g visibility="hidden">${f}<animate attributeName="visibility" values="hidden;visible;hidden" keyTimes="0;${f1(i / n)};${f1((i + 1) / n)}" calcMode="discrete" dur="${dur}s" repeatCount="indefinite"/></g>`);
  fs.writeFileSync(path.join(OUT, `walk-${dir}.svg`), `${head}\n<!-- walk cycle, ${n} frames × ${FRAME_MS} ms -->\n${defs(usedAll)}\n${anim2.join('\n')}\n</svg>\n`);
  console.log(dir, n, 'frames', W + 'x' + H);
}
