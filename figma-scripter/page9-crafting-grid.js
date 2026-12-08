// ASCIIA BAY → Figma, Page 9 · square grid background on every crafting panel (run in Scripter, on Page 9)
// Same as the game's .ds-frame.cw3 background: cream base, 22 px squares (1.5 px lines, #D6A05C at 18 %)
// and a radial fade that covers the grid toward the edges (fully covered from 70 % out, so no lines
// behind "Craft it!"). The tile image is inside this script. Safe to run again.

const TILE_PNG = 'iVBORw0KGgoAAAANSUhEUgAAACwAAAAsCAYAAAAehFoBAAAAaElEQVR4nO3QoQ3AMBAEQcdKNQauKMClGaQig9QTapiA1eulXXZsdMczr14SVaMBf0sHPvfRxr2iIF9L97BgOsF0gukE0wmmE0wnmE4wnWA6wXSC6QTTCaYTTCeYTjCdYDrBdILp0oFfAOMEWjLxFY8AAAAASUVORK5CYII=';
const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const tile = figma.createImage(figma.base64Decode(TILE_PNG)).hash;
const C = { r: 246 / 255, g: 241 / 255, b: 227 / 255 };
const k = 1 / Math.SQRT2, o = 0.5 - 0.5 * k;
const fills = [
  { type: 'SOLID', color: C, opacity: 0.94 },
  { type: 'IMAGE', imageHash: tile, scaleMode: 'TILE', scalingFactor: 0.5 },
  { type: 'GRADIENT_RADIAL', gradientTransform: [[k, 0, o], [0, k, o]], gradientStops: [
    { position: 0, color: { ...C, a: 0 } }, { position: 0.35, color: { ...C, a: 0.25 } },
    { position: 0.55, color: { ...C, a: 0.7 } }, { position: 0.7, color: { ...C, a: 1 } }, { position: 1, color: { ...C, a: 1 } }] },
];
const panels = page.children.filter(n => n.type === 'SECTION')
  .flatMap(s => s.findAll(n => n.type === 'FRAME' && /^ds-frame\.cw3$/.test(n.name)));
for (const f of panels) f.fills = fills;
print({ 'crafting panels with grid': panels.length });
