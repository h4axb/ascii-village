// ASCIIA BAY → Figma, Page 9 · HUD controls on every screen where the HUD is in front
// (run in Scripter, on Page 9; safe to run again, best after the other page9 scripts)
//
// On the HUD, the quest/key panels, world prompts, toasts and dialogue boxes:
// - avatar → avatar menu → SETTINGS / INVENTORY / HAND SLOT
// - keys as in the game: I inventory · O settings · M map
// - the two bookmarks: quest tab ↔ key (controls) tab
// In the key panel, its rows are clickable too: Inventory → Inventory, Settings → Settings, Map → Map.

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { screens: 0, avatar: 0, keys: 0, bookmarks: 0, keyRows: 0, missing: [] };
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
const lastBtn = (f, re) => f.findAll(n => n.type === 'FRAME' && re.test(n.name)).pop();

const HUD = '316:7722', MENU = '316:7777', HAND = '316:7860';
const QUEST = '316:7397', KEYS = '316:7452';
const SETTINGS = '316:7949', INVENTORY = '316:8776', MAP = '316:8570';

const screens = page.children
  .filter(n => n.type === 'SECTION' && /^(0[1-9]|1[0-2]) — /.test(n.name))
  .flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[A-Z]\d/.test(c.name)));
const hasOpenPanel = (f) => !!f.findOne(n => n.type === 'FRAME' && (/^overlay/.test(n.name) || /map/i.test(n.name) && n.width > 900));

for (const f of screens) {
  if (hasOpenPanel(f)) continue;
  report.screens++;

  // avatar → menu (on the menu screens: closes it)
  const avatar = lastBtn(f, /^btn · player menu/);
  if (avatar) { await onClick(avatar, f.id === MENU || f.id === HAND ? HUD : MENU); report.avatar++; }

  // keys I / O / M
  if (f.id !== INVENTORY) {
    const keep = (f.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_KEY_DOWN');
    await setReactions(f, [...keep,
      { trigger: { type: 'ON_KEY_DOWN', device: 'KEYBOARD', keyCodes: [73] }, actions: [nav(INVENTORY)] },
      { trigger: { type: 'ON_KEY_DOWN', device: 'KEYBOARD', keyCodes: [79] }, actions: [nav(SETTINGS)] },
      { trigger: { type: 'ON_KEY_DOWN', device: 'KEYBOARD', keyCodes: [77] }, actions: [nav(MAP)] },
    ]);
    report.keys += 3;
  }

  // bookmarks: key tab / quest tab
  const keysTab = lastBtn(f, /^btn · controls$/);
  if (keysTab && f.id !== KEYS) { await onClick(keysTab, KEYS); report.bookmarks++; }
  const questTab = lastBtn(f, /^btn · show the quest$/);
  if (questTab) { await onClick(questTab, QUEST); report.bookmarks++; }
}

// key panel rows: Inventory / Settings / Map
{
  const f = await figma.getNodeByIdAsync(KEYS);
  if (!f || f.type !== 'FRAME') report.missing.push('key panel');
  else {
    const rows = { 'Inventory': INVENTORY, 'Settings': SETTINGS, 'Map': MAP };
    for (const [label, dest] of Object.entries(rows)) {
      const t = f.findAll(n => n.type === 'TEXT' && n.characters.trim() === label).pop();
      if (!t) { report.missing.push('row ' + label); continue; }
      // the row is the text's nearest frame that also holds the key cap
      let row = t.parent;
      while (row && row.type === 'FRAME' && row.findAll(n => n.type === 'TEXT').length < 2 && row.parent && row.parent.type === 'FRAME') row = row.parent;
      await onClick(row && row.type === 'FRAME' ? row : t, dest);
      report.keyRows++;
    }
  }
}
print(report);
