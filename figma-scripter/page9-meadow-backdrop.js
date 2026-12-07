// ASCIIA BAY → Figma, Page 9 · new game-world background: the open meadow by the pond
// (run in Scripter, on Page 9; safe to run again)
//
// - Every screen's world layer ("game world (backdrop)") shows the meadow by the pond, without the
//   signpost, instead of the spot in front of the garden bed.
// - Kept as they are: 10 — Start Screen (its own island view) and 11 — World Interaction UI (their
//   prompts point at objects in that scene).
// - The garden-bed prompt ("plant seed") is hidden on the swapped screens, since there is no garden bed
//   in the meadow. It stays visible in section 11.
// - Removes the uploaded image's helper layer "meadow-backdrop.png" from the page.

const MEADOW = 'c0ae14e777b9ea0df4a29e5426c079405cf95bc9';
const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { backgrounds: 0, promptsHidden: 0 };

const sections = page.children.filter(n => n.type === 'SECTION' && /^(0[1-9]|1[0-2]) — /.test(n.name) && !/^(10|11) — /.test(n.name));
for (const sec of sections) {
  for (const bd of sec.findAll(n => n.type === 'RECTANGLE' && n.name === 'game world (backdrop)')) {
    bd.fills = [{ type: 'IMAGE', imageHash: MEADOW, scaleMode: 'FILL' }];
    report.backgrounds++;
  }
  for (const pop of sec.findAll(n => n.type === 'FRAME' && n.name === 'fpop')) {
    if (pop.visible) { pop.visible = false; report.promptsHidden++; }
  }
}
for (const n of page.children.filter(n => n.name.startsWith('meadow-backdrop'))) n.remove();
print(report);
