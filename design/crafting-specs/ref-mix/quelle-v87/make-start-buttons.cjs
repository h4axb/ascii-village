// The start screen's three yellow buttons as standalone SVGs (not in the game), sized as measured on the
// desktop start screen (startscreen-teile/buttons-mass.json): 254 x 52.5, radius 16, Fredoka 500 20 px
// (text as outlines, no font needed), hard edge 2px 3px 0 #8a6a24; the inactive one pale, no edge.
// Also the tilted, larger versions from the reference (images/39.png): 308 x 66, 22 px, tilted
// +2° / -0.8° / +1.5° (Start / Upload Save / Export Save) -> button-*-gekippt.svg.
// Run: node make-start-buttons.cjs <Fredoka-500.ttf> <outdir>   (needs opentype.js)
const fs = require('fs'), path = require('path');
const opentype = require(require.resolve('opentype.js', { paths: [process.cwd(), __dirname] }));
const font = opentype.parse(fs.readFileSync(process.argv[2]).buffer); const OUT = process.argv[3];
const RX = 16, LS = 0.2, SX = 2, SY = 3;
const SIZES = [{ suffix: '', W: 254, H: 52.5, FS: 20, tilt: [0, 0, 0] }, { suffix: '-gekippt', W: 308, H: 66, FS: 22, tilt: [2, -0.8, 1.5] }];
const BTN = [
  ['start', 'Start', { bg: '#ffda6e', fg: '#8a6a24', edge: '#8a6a24' }],
  ['upload-save', 'Upload Save', { bg: '#ffda6e', fg: '#8a6a24', edge: '#8a6a24' }],
  ['export-save-inaktiv', 'Export Save', { bg: '#f8e8b8', fg: '#c2a66c', edge: null }],
];
for (const { suffix, W, H, FS, tilt } of SIZES) BTN.forEach(([file, label, c], bi) => {
  const a = tilt[bi], rad = (Math.abs(a) * Math.PI) / 180;
  // the rotated box's bounds, so the tilted button fits its viewBox
  const BW = Math.ceil((W + SX) * Math.cos(rad) + (H + SY) * Math.sin(rad)) + 2, BH = Math.ceil((W + SX) * Math.sin(rad) + (H + SY) * Math.cos(rad)) + 2;
  // lay out the glyphs with the letter spacing, then centre the ink box in the button
  let x = 0, d = ''; const k = FS / font.unitsPerEm;
  for (const g of font.stringToGlyphs(label)) { d += g.getPath(x, 0, FS).toPathData(2); x += g.advanceWidth * k + LS; }
  const asc = font.tables.os2.sCapHeight * k; // centre on the cap height, as the eye reads it
  const tx = (W - (x - LS)) / 2, ty = H / 2 + asc / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${BW} ${BH}" width="${BW}" height="${BH}">
  <!-- ASCIIA BAY start screen button "${label}"${a ? `, tilted ${a}°` : ''} - Fredoka 500 (SIL OFL) as outlines -->
  <g transform="translate(${BW / 2} ${BH / 2}) rotate(${a}) translate(${-(W + SX) / 2} ${-(H + SY) / 2})">
${c.edge ? `  <rect x="${SX}" y="${SY}" width="${W}" height="${H}" rx="${RX}" fill="${c.edge}"/>\n` : ''}  <rect width="${W}" height="${H}" rx="${RX}" fill="${c.bg}"/>
  <path transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)})" fill="${c.fg}" d="${d}"/>
  </g>
</svg>
`;
  fs.writeFileSync(path.join(OUT, `button-${file}${suffix}.svg`), svg);
});
console.log('ok');
