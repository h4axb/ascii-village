// ASCIIA BAY → Figma, Page 9 · re-entry through the inventory + scrollable crafting chat
// (run in Scripter, on Page 9, after wire-page9-prototype.js). Safe to run again.
//
// 1. Leaving the workshop goes back to the HUD; from there the inventory leads back in:
//    HUD → avatar → INVENTORY (or the I key) → click a craft token → the workshop.
//    The first token of each variant opens a fresh session, the second one the session
//    with earlier crafts in the history (as the game does with your next token).
//    Keys on the HUD, as in the game: I inventory, O settings, M map.
// 2. The crafting chat scrolls (Present mode). Earlier messages sit above the visible part,
//    so the content is moved down into the scroll area and each screen scrolls to the
//    captured spot when it opens. In edit mode those chats now show from their first message.
//    Screens that move on by themselves after a moment (loading, results) keep their fixed view:
//    a frame can have only one "after delay" interaction.

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { links: 0, keys: 0, scrollable: 0, keptFixed: [], missing: [] };
const tr = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.2 };
const nav = (dest) => ({ type: 'NODE', destinationId: dest, navigation: 'NAVIGATE', transition: tr, preserveScrollPosition: false });
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const get = async (id) => { const n = await figma.getNodeByIdAsync(id); return n && n.type === 'FRAME' ? n : null; };
async function onClick(node, destId) {
  const keep = (node.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_CLICK');
  await setReactions(node, [...keep, { trigger: { type: 'ON_CLICK' }, actions: [nav(destId)] }]);
  report.links++;
}

const HUD = '316:7722', AVATAR_MENU = '316:7777', SETTINGS = '316:7949', MAP = '316:8570';
const INVENTORY = ['316:8776', '316:8944', '316:9112'];
const A01 = '316:1096', A20 = '316:3991', B01 = '316:4498', B20 = '316:6961';
const A19 = '316:3726', B19 = '316:6757', A22 = '316:4326', B22 = '316:7244';

// ---- 1 · exit → HUD → inventory → token → workshop
for (const id of [A19, B19, A22, B22]) {
  const f = await get(id);
  const b = f && f.findAll(n => n.type === 'FRAME' && /^btn · Leave the workshop/.test(n.name)).pop();
  if (b) await onClick(b, HUD); else report.missing.push(id + ' leave');
}
const hud = await get(HUD), avatarMenu = await get(AVATAR_MENU);
if (hud) {
  const keep = (hud.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_KEY_DOWN');
  await setReactions(hud, [...keep,
    { trigger: { type: 'ON_KEY_DOWN', device: 'KEYBOARD', keyCodes: [73] }, actions: [nav(INVENTORY[0])] }, // I
    { trigger: { type: 'ON_KEY_DOWN', device: 'KEYBOARD', keyCodes: [79] }, actions: [nav(SETTINGS)] },     // O
    { trigger: { type: 'ON_KEY_DOWN', device: 'KEYBOARD', keyCodes: [77] }, actions: [nav(MAP)] },          // M
  ]);
  report.keys += 3;
}
if (avatarMenu) {
  const inv = avatarMenu.findAll(n => n.type === 'FRAME' && /^btn · INVENTORY/.test(n.name)).pop();
  if (inv) await onClick(inv, INVENTORY[0]);
}
// tokens in slot order: Variant 1 (A, Pre) first, then Variant 2 (B, Post)
for (const id of INVENTORY) {
  const f = await get(id);
  if (!f) { report.missing.push(id + ' inventory'); continue; }
  const tokens = f.findAll(n => n.type === 'FRAME' && /^btn · .*TOKEN/.test(n.name));
  const dest = [A01, A20, A01, B01, B20, B01];
  for (let i = 0; i < tokens.length && i < dest.length; i++) await onClick(tokens[i], dest[i]);
  if (tokens.length < 6) report.missing.push(f.name.slice(0, 4) + ' tokens:' + tokens.length);
}

// ---- 2 · scrollable crafting chat
const screens = page.children
  .filter(n => n.type === 'SECTION' && /^(01|02|08) — /.test(n.name))
  .flatMap(s => s.children.filter(c => c.type === 'FRAME'));
for (const screen of screens) {
  const chat = screen.findOne(n => n.type === 'FRAME' && n.name === 'cw3-chat');
  if (!chat) continue;
  if (chat.overflowDirection === 'VERTICAL') { report.scrollable++; continue; } // done on an earlier run
  const kids = chat.children.filter(c => c.name !== 'scroll anchor (captured view)');
  if (!kids.length) continue;
  const minY = Math.min(...kids.map(c => c.y));
  const maxY = Math.max(...kids.map(c => c.y + c.height));
  const hasTimer = (screen.reactions || []).some(r => r.trigger && r.trigger.type === 'AFTER_TIMEOUT');
  if (minY < -0.5 && hasTimer) { report.keptFixed.push(screen.name.slice(0, 4)); continue; }
  const d = minY < 0 ? -minY : 0;
  for (const c of kids) c.y += d;
  chat.clipsContent = true;
  chat.overflowDirection = 'VERTICAL';
  if (d > 0) {
    // jump to the captured view when the screen opens
    const anchor = figma.createRectangle();
    anchor.name = 'scroll anchor (captured view)';
    anchor.resize(1, 1); anchor.fills = []; anchor.opacity = 0;
    chat.appendChild(anchor); anchor.x = 0; anchor.y = d;
    const keep = (screen.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'AFTER_TIMEOUT');
    await setReactions(screen, [...keep, { trigger: { type: 'AFTER_TIMEOUT', timeout: 0.01 },
      actions: [{ type: 'NODE', destinationId: anchor.id, navigation: 'SCROLL_TO', transition: null, preserveScrollPosition: false }] }]);
  }
  if (maxY + d > chat.height || d > 0) report.scrollable++;
}
print(report);
