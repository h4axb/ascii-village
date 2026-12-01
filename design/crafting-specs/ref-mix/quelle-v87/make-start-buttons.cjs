// The start screen's three yellow buttons as standalone SVGs (not in the game), sized as measured on the
// desktop start screen (startscreen-teile/buttons-mass.json): 254 x 52.5, radius 16, Fredoka 500 20 px
// (text as outlines, no font needed), hard edge 2px 3px 0 #8a6a24; the inactive one pale, no edge.
// Run: node make-start-buttons.cjs <Fredoka-500.ttf> <outdir>   (needs opentype.js)
const fs = require('fs'), path = require('path');
const opentype = require(require.resolve('opentype.js', { paths: [process.cwd(), __dirname] }));
const font = opentype.parse(fs.readFileSync(process.argv[2]).buffer); const OUT = process.argv[3];
const W = 254, H = 52.5, RX = 16, FS = 20, LS = 0.2, SX = 2, SY = 3;
const BTN = [
  ['start', 'Start', { bg: '#ffda6e', fg: '#8a6a24', edge: '#8a6a24' }],
  ['upload-save', 'Upload Save', { bg: '#ffda6e', fg: '#8a6a24', edge: '#8a6a24' }],
  ['export-save-inaktiv', 'Export Save', { bg: '#f8e8b8', fg: '#c2a66c', edge: null }],
];
for (const [file, label, c] of BTN) {
  // lay out the glyphs with the letter spacing, then centre the ink box in the button
  let x = 0, d = ''; const k = FS / font.unitsPerEm;
  for (const g of font.stringToGlyphs(label)) { d += g.getPath(x, 0, FS).toPathData(2); x += g.advanceWidth * k + LS; }
  const asc = font.tables.os2.sCapHeight * k; // centre on the cap height, as the eye reads it
  const tx = (W - (x - LS)) / 2, ty = H / 2 + asc / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W + SX} ${H + SY}" width="${W + SX}" height="${H + SY}">
  <!-- ASCIIA BAY start screen button "${label}" - Fredoka 500 (SIL OFL) as outlines -->
${c.edge ? `  <rect x="${SX}" y="${SY}" width="${W}" height="${H}" rx="${RX}" fill="${c.edge}"/>\n` : ''}  <rect width="${W}" height="${H}" rx="${RX}" fill="${c.bg}"/>
  <path transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)})" fill="${c.fg}" d="${d}"/>
</svg>
`;
  fs.writeFileSync(path.join(OUT, `button-${file}.svg`), svg);
}
console.log('ok');
