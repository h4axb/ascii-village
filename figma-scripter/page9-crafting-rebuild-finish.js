// ASCIIA BAY → Figma, Page 9 · finish page9-crafting-rebuild.js (run in Scripter, on Page 9)
// For a rebuild that stopped at "set_flowStartingPoints: Found duplicate input nodeIds".
// The screens, images, texts, ▶ markers, bubbles and links are already in place; this does the rest:
// 1. the prototype flows (one per start screen, no duplicates)
// 2. scrollable chats on the screens that don't move on by themselves
// 3. removes leftover upload layers. Safe to run again.

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { flows: 0, scroll: 0, removed: 0 };
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const SECS = ['01 — Crafting Variant A (Pre)', '02 — Crafting Variant B (Post)'];
const screens = page.children.filter(n => n.type === 'SECTION' && SECS.includes(n.name))
  .flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[AB]\d/.test(c.name)));
const S = (code) => screens.find(f => f.name.startsWith(code + ' ')) || null;
if (!S('A01') || !S('B01')) throw new Error('A01 / B01 not found: the rebuild did not finish building the screens.');

// 1 · flows
{
  const mine = [['Crafting · Variant A (Pre)', S('A01').id], ['Crafting · Variant B (Post)', S('B01').id]];
  const seen = new Set(), list = [];
  const candidates = [...mine.map(([name, nodeId]) => ({ name, nodeId })), ...(page.flowStartingPoints || [])];
  for (const fp of candidates) {
    if (seen.has(fp.nodeId)) continue;
    if (mine.some(m => m[0] === fp.name && m[1] !== fp.nodeId)) continue; // old copy of a crafting flow
    if (!(await figma.getNodeByIdAsync(fp.nodeId))) continue;              // start screen no longer exists
    seen.add(fp.nodeId); list.push(fp);
  }
  page.flowStartingPoints = list;
  report.flows = list.length;
}

// 2 · scrollable chats (not on screens that move on after a delay)
const TIMED = new Set(['A08', 'A09', 'A14', 'B04', 'B05', 'B15']);
for (const f of screens) {
  if (TIMED.has(f.name.slice(0, 3))) continue;
  const chat = f.findOne(n => n.type === 'FRAME' && n.name === 'cw3-chat');
  if (!chat || !chat.children.length || chat.overflowDirection === 'VERTICAL') continue;
  const minY = Math.min(...chat.children.map(c => c.y));
  const d = minY < 0 ? -minY : 0;
  for (const c of chat.children) c.y += d;
  chat.clipsContent = true; chat.overflowDirection = 'VERTICAL';
  if (d > 0) {
    const anchor = figma.createRectangle(); anchor.name = 'scroll anchor (captured view)';
    anchor.resize(1, 1); anchor.fills = []; anchor.opacity = 0;
    chat.appendChild(anchor); anchor.x = 0; anchor.y = d;
    const keep = (f.reactions || []).filter(r => !(r.trigger && r.trigger.type === 'AFTER_TIMEOUT'));
    await setReactions(f, [...keep, { trigger: { type: 'AFTER_TIMEOUT', timeout: 0.01 },
      actions: [{ type: 'NODE', destinationId: anchor.id, navigation: 'SCROLL_TO', transition: null, preserveScrollPosition: false }] }]);
  }
  report.scroll++;
}

// 3 · leftover upload layers
for (const n of page.children.filter(n => /^(res-[ab]-|kP[AB]|[0-9a-f]{12}(\.png)?$)/.test(n.name))) { n.remove(); report.removed++; }
print(report);
