// ASCIIA BAY → Figma, Page 9 · avatar menu everywhere the HUD is in front (run in Scripter, on Page 9)
// Safe to run again; best after wire-page9-prototype.js and page9-inventory-entry-and-scroll.js.
//
// - Clicking the avatar opens the avatar menu, on every screen without an open panel
//   (HUD, quest/key panels, world prompts, toasts, dialogue boxes); clicking it again closes it.
// - The three options are clickable as a whole (round button + its label):
//   SETTINGS → Settings · INVENTORY → Inventory · HAND SLOT → the Equip / Unequip menu.
// - In the hand-slot menu: Equip → pick an item to equip · Unequip → back to the HUD.

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { avatars: 0, options: 0, missing: [] };
const tr = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.2 };
const nav = (dest) => ({ type: 'NODE', destinationId: dest, navigation: 'NAVIGATE', transition: tr, preserveScrollPosition: false });
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
async function onClick(node, destId) {
  const keep = (node.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_CLICK');
  await setReactions(node, [...keep, { trigger: { type: 'ON_CLICK' }, actions: [nav(destId)] }]);
}
const get = async (id) => { const n = await figma.getNodeByIdAsync(id); return n && n.type === 'FRAME' ? n : null; };

const HUD = '316:7722', MENU = '316:7777', HAND = '316:7860';
const SETTINGS = '316:7949', INVENTORY = '316:8776', EQUIP_PICK = '316:9280';

// every captured screen (top-level frames in the 01–12 sections)
const screens = page.children
  .filter(n => n.type === 'SECTION' && /^(0[1-9]|1[0-2]) — /.test(n.name))
  .flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[A-Z]\d/.test(c.name)));
const hasOpenPanel = (f) => !!f.findOne(n => n.type === 'FRAME' && /^overlay/.test(n.name));

// avatar → menu (or menu → closed)
for (const f of screens) {
  if (hasOpenPanel(f)) continue;
  const avatar = f.findAll(n => n.type === 'FRAME' && /^btn · player menu/.test(n.name)).pop();
  if (!avatar) continue;
  const open = f.id === MENU || f.id === HAND;
  await onClick(avatar, open ? HUD : MENU);
  report.avatars++;
}

// the three options: the whole item (button + label) is the hotspot
for (const id of [MENU, HAND]) {
  const f = await get(id);
  if (!f) { report.missing.push(id); continue; }
  const items = f.findAll(n => n.type === 'FRAME' && n.name === 'hud-orbit-item');
  const targets = { 'SETTINGS': SETTINGS, 'INVENTORY': INVENTORY, 'HAND SLOT': id === HAND ? MENU : HAND };
  for (const [label, dest] of Object.entries(targets)) {
    const btn = f.findAll(n => n.type === 'FRAME' && n.name === 'btn · ' + label).pop();
    if (!btn) { report.missing.push(f.name.slice(0, 4) + ' ' + label); continue; }
    const item = items.find(it => it.findOne(n => n === btn)) || btn;
    await onClick(item, dest);
    if (item !== btn) await setReactions(btn, (btn.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_CLICK'));
    report.options++;
  }
}

// hand-slot menu buttons
{
  const f = await get(HAND);
  const equip = f && f.findAll(n => n.type === 'FRAME' && /^btn · Equip$/.test(n.name)).pop();
  const unequip = f && f.findAll(n => n.type === 'FRAME' && /^btn · Unequip$/.test(n.name)).pop();
  if (equip) { await onClick(equip, EQUIP_PICK); report.options++; } else report.missing.push('Equip');
  if (unequip) { await onClick(unequip, HUD); report.options++; } else report.missing.push('Unequip');
}
print(report);
