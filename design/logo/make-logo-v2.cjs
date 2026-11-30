// "Asciia bay" title in the style of the "Orange beans" palette sheet: a script capital, rounded
// lowercase (Fredoka 600), the palette's four colours, one white outline round the whole title,
// light grain, and a few flat decorations (sparkles, rays, a hammer in the 2D grain style).
// Run: node make-logo-v2.cjs <fredoka600.ttf> <pacifico.ttf> [outdir]   (needs opentype.js)
const fs = require('fs'), path = require('path');
const opentype = require(require.resolve('opentype.js', { paths: [process.cwd(), __dirname] }));
const fred = opentype.parse(fs.readFileSync(process.argv[2]).buffer), pac = opentype.parse(fs.readFileSync(process.argv[3]).buffer);
const OUT = process.argv[4] || __dirname;
const f = (v) => (+v.toFixed(1)).toString();
const C = { blue: '#9bb7d7', green: '#c6cf97', red: '#ea3f1c', orange: '#ffa42f' };
// one glyph run -> path data at (x, baseline), returns width
const run = (font, text, x, y, size, ls = 0) => { let d = '', cx = x; for (const ch of text) { const g = font.charToGlyph(ch); d += g.getPath(cx, y, size).toPathData(1); cx += g.advanceWidth / font.unitsPerEm * size + ls; } return { d, w: cx - x }; };
const SZ = 190;
const A = run(pac, 'A', 70, 255, 260);                       // script capital, red
const sciia = run(fred, 'sciia', 70 + A.w + 6, 255, SZ, 6);  // orange
const bay = run(fred, 'bay', 250, 450, SZ, 6);                // green
const bang = { x: 250 + bay.w + 40, y: 450 };                 // a tilted blue "!"
let W = 0; const H = 560;
// decorations
const spark = (x, y, r, col) => `<path d="M${x} ${y - r} Q${x + r * .18} ${y - r * .18} ${x + r} ${y} Q${x + r * .18} ${y + r * .18} ${x} ${y + r} Q${x - r * .18} ${y + r * .18} ${x - r} ${y} Q${x - r * .18} ${y - r * .18} ${x} ${y - r}Z" fill="${col}"/>`;
const hx = bang.x + 60, hy = 330; W = Math.ceil(Math.max(70 + A.w + 6 + sciia.w + 50, hx + 200)); // hammer, flat, in the reference's teal/orange with a dotted face
const hammer = `<g transform="translate(${hx} ${hy}) rotate(-14) scale(.56)">
  <path d="M-32 -14 L32 -14 Q60 220 40 290 Q0 330 -40 290 Q-60 220 -32 -14 Z" fill="#ff7a1f"/><rect x="-36" y="-16" width="72" height="12" fill="#17605c"/>
  <path d="M-130 -40 Q-130 -80 -95 -80 L-40 -80 Q-20 -95 10 -80 L60 -80 Q150 -80 200 0 Q215 30 190 30 Q150 -15 60 -10 L40 -10 Q10 20 -40 -10 L-95 -10 Q-130 -10 -130 -40Z" fill="#1f7f7a"/>
  <ellipse cx="-128" cy="-45" rx="22" ry="38" fill="#fff3e2"/>
  <g fill="#ffa42f">${[-62, -44, -26, -8, 10, 28].map((yy) => [-138, -126, -114].map((xx) => `<circle cx="${xx}" cy="${yy - 0}" r="3.2"/>`).join('')).join('')}</g>
</g>`;
const rays = `<g stroke="${C.orange}" stroke-width="11" stroke-linecap="round" fill="none"><path d="M${hx + 95} ${hy - 80} l14 -30"/><path d="M${hx + 120} ${hy - 55} l32 -14"/><path d="M${hx + 125} ${hy - 20} l34 4"/></g>`;
const deco = spark(60, 70, 26, C.red) + spark(W - 60, 90, 18, C.orange) + spark(250, 520, 16, C.red) + spark(W - 40, 500, 22, C.blue);
const bangPath = `<g transform="translate(${bang.x} ${bang.y}) rotate(14)"><path d="M-14 -150 L18 -150 L8 -45 L-6 -45 Z" fill="${C.blue}"/><rect x="-10" y="-30" width="20" height="22" rx="4" fill="${C.blue}"/></g>`;
const body = `<path d="${A.d}" fill="${C.red}"/><path d="${sciia.d}" fill="url(#gOr)"/><path d="${bay.d}" fill="url(#gGr)"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <!-- "Asciia bay": Pacifico + Fredoka (SIL OFL) as paths; palette 9BB7D7 C6CF97 EA3F1C FFA42F; one white outline round it all -->
  <defs>
    <linearGradient id="gOr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#ff9420"/></linearGradient>
    <linearGradient id="gGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd7a2"/><stop offset="1" stop-color="#b9c385"/></linearGradient>
    <filter id="outline" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="20" result="d"/><feGaussianBlur in="d" stdDeviation="3"/><feComponentTransfer><feFuncA type="discrete" tableValues="0 1"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite operator="in" in2="d"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.3 -.6"/><feComposite operator="in" in2="SourceGraphic"/></filter>
  </defs>
  <g filter="url(#outline)">${body}${hammer}${rays}</g>
  <g filter="url(#grain)" opacity=".35">${body}${hammer}</g>
  ${deco}
</svg>
`;
fs.writeFileSync(path.join(OUT, 'asciia-bay-title.svg'), svg);
console.log('written', W, H);
