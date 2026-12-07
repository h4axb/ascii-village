// ASCIIA BAY → Figma, Page 9 · wider fade-out for the crafting panel's square grid (run in Scripter, on Page 9)
// The grid fades out sooner toward the edges and corners: fully covered from 70 % of the way out,
// so no lines show behind the "Craft it!" button (bottom right) or along the panel border.
// Before: 0 → 0 · 40 % → 0.2 · 75 % → 0.6 · 100 % → 0.92
// After:  0 → 0 · 35 % → 0.25 · 55 % → 0.7 · 70 % → 1 · 100 % → 1

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const sections = page.children.filter(n => n.type === 'SECTION' && /^\d\d — /.test(n.name));
const C = { r: 246 / 255, g: 241 / 255, b: 227 / 255 };
const stops = [
  { position: 0, color: { ...C, a: 0 } },
  { position: 0.35, color: { ...C, a: 0.25 } },
  { position: 0.55, color: { ...C, a: 0.7 } },
  { position: 0.7, color: { ...C, a: 1 } },
  { position: 1, color: { ...C, a: 1 } },
];
let updated = 0;
for (const f of sections.flatMap(s => s.findAll(n => n.type === 'FRAME' && n.name === 'ds-frame.cw3'))) {
  const fills = (f.fills as Paint[]).map(p => p.type === 'GRADIENT_RADIAL' ? { ...p, gradientStops: stops } : p);
  f.fills = fills;
  updated++;
}
print({ 'crafting panels: wider fade': updated });
