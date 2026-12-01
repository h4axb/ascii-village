// "ASCIIA BAY" in 16x8Pxl Sans (SIL OFL, corne2plum3; design/fonts/16x8pxl) as a white SVG title,
// one line, as on the reference start screen: 176 px, letter spacing 3 px. Glyphs as outlines.
// Run: node make-pixel-title.cjs <16x8pxl-sans.ttf> <outdir>   (needs opentype.js)
const fs = require('fs'), path = require('path');
const opentype = require(require.resolve('opentype.js', { paths: [process.cwd(), __dirname] }));
const font = opentype.parse(fs.readFileSync(process.argv[2]).buffer); const OUT = process.argv[3];
const FS = 176, LS = 3, TEXT = 'ASCIIA BAY', k = FS / font.unitsPerEm;
let x = 0, d = '';
for (const g of font.stringToGlyphs(TEXT)) { d += g.getPath(x, 0, FS).toPathData(2); x += g.advanceWidth * k + LS; }
const cap = font.tables.os2.sCapHeight * k, W = Math.ceil(x - LS), H = Math.ceil(cap);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" shape-rendering="crispEdges">
  <!-- ASCIIA BAY - 16x8Pxl Sans by corne2plum3 (SIL Open Font License 1.1), as outlines -->
  <path transform="translate(0 ${H})" fill="#ffffff" d="${d}"/>
</svg>
`;
fs.writeFileSync(path.join(OUT, 'titel-asciia-bay-pixel.svg'), svg); console.log(W, H);
