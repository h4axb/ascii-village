// "ASCIIA BAY" logo: blocky sharp-edged letters (Dela Gothic One, as paths), each one tilted,
// a thick white mitred outline, the orange of the round reference and its flowers and rays.
// Run: node make-logo.cjs <font.ttf> [outdir]  (needs opentype.js)
const fs = require('fs'), path = require('path');
const opentype = require(require.resolve('opentype.js', { paths: [process.cwd(), __dirname] }));
const font = opentype.parse(fs.readFileSync(process.argv[2]).buffer);
const OUT = process.argv[3] || __dirname;
const SIZE = 170, OUTLINE = 20, GAP = 34;
const f = (v) => (+v.toFixed(1)).toString();
// letter: [char, rotation°, dy] — tune here
const ROWS = [
  { y: 230, x: 110, fill: 'gTop', letters: [['A', -8, 6], ['S', 5, -8], ['C', -4, 4], ['I', 7, -10], ['I', -6, 2], ['A', 6, -4]] },
  { y: 460, x: 300, fill: 'gBay', letters: [['B', -6, 0], ['A', 5, 10], ['Y', -7, -2]] },
];
let defs = '', under = '', over = '';
let maxX = 0; const ends = [];
for (const row of ROWS) {
  let x = row.x;
  for (const [ch, rot, dy] of row.letters) {
    const p = font.getPath(ch, 0, 0, SIZE); const bb = p.getBoundingBox();
    const w = bb.x2 - bb.x1, h = bb.y2 - bb.y1;
    const cx = x + w / 2, cy = row.y + dy - h / 2;
    const d = p.toPathData(1);
    const tr = `translate(${f(x - bb.x1)} ${f(row.y + dy)}) rotate(${rot} ${f(bb.x1 + w / 2)} ${f(-h / 2)})`;
    under += `<path transform="${tr}" d="${d}" fill="#fff" stroke="#fff" stroke-width="${OUTLINE * 2}" stroke-linejoin="miter" stroke-miterlimit="2.2"/>`;
    over += `<path transform="${tr}" d="${d}" fill="url(#${row.fill})"/><path transform="${tr}" d="${d}" fill="url(#grain)" opacity=".22"/>`;
    x += w + GAP + OUTLINE * 2 * 0.55;
    maxX = Math.max(maxX, x);
  }
  ends.push(x);
}
// flowers (five round petals) and rays, flat, with the same white outline
const flower = (cx, cy, r, col, rot = 0) => {
  let s = '';
  for (let i = 0; i < 5; i++) { const a = (rot + i * 72 - 90) * Math.PI / 180; s += `<circle cx="${f(cx + Math.cos(a) * r * 0.62)}" cy="${f(cy + Math.sin(a) * r * 0.62)}" r="${f(r * 0.5)}"/>`; }
  s += `<circle cx="${cx}" cy="${cy}" r="${f(r * 0.5)}"/>`;
  return { under: `<g fill="#fff" stroke="#fff" stroke-width="${OUTLINE * 1.2}">${s}</g>`, over: `<g fill="${col}">${s}</g>` };
};
const ray = (x1, y1, x2, y2, w) => ({ under: `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="${w + OUTLINE * 1.2}" stroke-linecap="square"/>`, over: `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f6b21c" stroke-width="${w}" stroke-linecap="square"/>` });
const rx = ends[1] - 10, ry = 290; // the rays: at the top right of BAY's Y, as in the reference
const deco = [flower(150, 75, 44, '#f6b21c', 10), flower(62, 215, 34, '#f47a5c', 30), flower(ends[1] + 60, 470, 34, '#f47a5c', 0),
  ray(rx + 10, ry + 10, rx + 22, ry - 40, 20), ray(rx + 45, ry + 30, rx + 92, ry + 2, 20), ray(rx + 55, ry + 72, rx + 112, ry + 70, 20)];
const W = Math.ceil(Math.max(maxX, ends[1] + 140) + 20), H = 540;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <!-- ASCIIA BAY logo: Dela Gothic One (SIL OFL) as paths, tilted letters, white mitred outline -->
  <defs>
    <linearGradient id="gTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a2a"/><stop offset="1" stop-color="#ff5233"/></linearGradient>
    <linearGradient id="gBay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8b55c"/><stop offset="1" stop-color="#f39a3c"/></linearGradient>
    <pattern id="grain" width="120" height="120" patternUnits="userSpaceOnUse"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -.55"/></filter><rect width="120" height="120" filter="url(#n)"/></pattern>
  </defs>
  <g>${deco.map((d) => d.under).join('')}${under}</g>
  <g>${deco.map((d) => d.over).join('')}${over}</g>
</svg>
`;
fs.writeFileSync(path.join(OUT, 'asciia-bay-logo.svg'), svg);
console.log('written', W, H);
