// ASCIIA BAY → Figma, Page 9 · prototype wiring (run in Scripter, on Page 9)
// Makes the transferred panels clickable in Present mode: each flow's buttons lead to the
// screen the game shows next, "Craft it!" waits and then shows the result, the history
// bookmark and its rows switch between the current and earlier crafts, the quest/key
// bookmarks switch tabs, and close/back buttons return to the default HUD.
// Adds named flows (Prototype tab → Flows). Safe to run again.
// NOTE: the crafting part (A/B) targets the old crafting screens; since page9-crafting-rebuild.js
// those links are made by the rebuild, and this script's crafting lines just report "missing".

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { links: 0, timers: 0, missing: [] };
const tr = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.2 };
const nav = (dest) => ({ type: 'NODE', destinationId: dest, navigation: 'NAVIGATE', transition: tr, preserveScrollPosition: false });
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const get = async (id) => { const n = await figma.getNodeByIdAsync(id); return n && n.type === 'FRAME' ? n : null; };
// pick: a regex on layer names, or a function; the topmost match wins
async function link(fromId, pick, toId) {
  const [from, to] = [await get(fromId), await get(toId)];
  if (!from || !to) { report.missing.push(fromId + '→' + toId); return; }
  const test = typeof pick === 'function' ? pick : (n) => pick.test(n.name);
  const hits = from.findAll(n => (n.type === 'FRAME' || n.type === 'INSTANCE') && test(n));
  const node = hits[hits.length - 1];
  if (!node) { report.missing.push(from.name.slice(0, 4) + ' ' + String(pick).slice(0, 30)); return; }
  const keep = (node.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_CLICK');
  await setReactions(node, [...keep, { trigger: { type: 'ON_CLICK' }, actions: [nav(to.id)] }]);
  report.links++;
}
async function after(fromId, toId, seconds) {
  const [from, to] = [await get(fromId), await get(toId)];
  if (!from || !to) { report.missing.push(fromId + '⏱' + toId); return; }
  await setReactions(from, [{ trigger: { type: 'AFTER_TIMEOUT', timeout: seconds }, actions: [nav(to.id)] }]);
  report.timers++;
}
const historyRow = (n) => n.type === 'FRAME' && !!n.children && n.children.some(c => c.name === 'cw3-hrow-text');
const input = /^cw3-prompt$|^cw3-input$/;

// store fix: M06 shows the workshop opening after a purchase; M07 repeats it
{
  const m6 = await get('316:11029'), m7 = await get('316:11129');
  if (m6 && m7 && m6.parent === m7.parent) {
    const sec = m6.parent;
    for (const c of [...sec.children]) if (c.name === 'caption · ' + m7.name) c.remove();
    m7.remove();
    const old = m6.name; m6.name = 'M06 Store · after purchase, the workshop opens';
    for (const c of sec.children) if (c.type === 'TEXT' && c.name === 'caption · ' + old) { await figma.loadFontAsync(c.fontName); c.characters = m6.name; c.name = 'caption · ' + m6.name; }
  }
}

const A = { '01': '316:1096', '02': '316:1196', '03': '316:1302', '04': '316:1402', '05': '316:1542', '06': '316:1715', '07': '316:1947', '08': '316:2141', '09': '316:2342', '15': '316:2556', '16': '316:2762', '16b': '316:2968', '17': '316:3211', '18': '316:3466', '19': '316:3726', '20': '316:3991', '21': '316:4104', '22': '316:4326' };
const B = { '01': '316:4498', '02': '316:4598', '03': '316:4704', '06': '316:4804', '07': '316:4940', '08': '316:5075', '09': '316:5221', '10': '316:5380', '11': '316:5511', '12': '316:5644', '13': '316:5771', '14': '316:5903', '15': '316:6052', '16': '316:6206', '17': '316:6360', '18': '316:6554', '19': '316:6757', '20': '316:6961', '21': '316:7074', '22': '316:7244' };
const HUD = '316:7722';

// ---- Crafting · Variant A (Pre): clarification before crafting
await link(A['01'], /^btn · show chat history/, A['02']); await link(A['02'], /^btn · hide chat history/, A['01']);
await link(A['01'], input, A['03']);
await link(A['03'], /^btn · Craft it!/, A['04']);
await link(A['04'], /^btn · Yes, surprise me/, A['05']);
await link(A['04'], /^btn · Keep it classic/, A['05']);
await link(A['04'], /^btn · ✦ You decide/, A['05']);
await link(A['05'], /^btn · Craft it!/, A['06']);
await after(A['06'], A['07'], 1.5);
await after(A['07'], A['08'], 2.5);
await link(A['08'], /^btn · close/, A['09']); await link(A['09'], /^btn · Stay/, A['08']); await link(A['09'], /^btn · Leave$/, HUD);
await link(A['08'], /^btn · Adjust the design/, A['15']);
await link(A['08'], /^btn · Into my inventory/, A['19']);
await link(A['08'], /^btn · Equip it/, A['22']);
await link(A['15'], input, A['16']);
await link(A['15'], /^btn · Never mind/, A['08']);
await link(A['16'], /^btn · Adjust it \(12/, A['16b']);
await link(A['16b'], /^btn · Craft it!/, A['17']);
await after(A['17'], A['18'], 2.5);
await link(A['18'], /^btn · Into my inventory/, A['19']);
await link(A['18'], /^btn · Equip it/, A['22']);
await link(A['19'], /^btn · Leave the workshop/, HUD);
await link(A['20'], historyRow, A['21']);
await link(A['20'], /^btn · hide chat history/, A['22']);
await link(A['21'], /^btn · back to the current chat/, A['20']);
await link(A['22'], /^btn · show chat history/, A['20']);
await link(A['22'], /^btn · Leave the workshop/, HUD);

// ---- Crafting · Variant B (Post): help after crafting (tuning, then adjust)
await link(B['01'], /^btn · show chat history/, B['02']); await link(B['02'], /^btn · hide chat history/, B['01']);
await link(B['01'], input, B['03']);
await link(B['03'], /^btn · Craft it!/, B['06']);
await after(B['06'], B['07'], 1.5);
await after(B['07'], B['08'], 2.5);
await link(B['08'], /^btn · close/, B['09']); await link(B['09'], /^btn · Stay/, B['08']); await link(B['09'], /^btn · Leave$/, HUD);
await link(B['08'], /^btn · Tune future crafts/, B['10']);
await link(B['08'], /^btn · Adjust the design/, B['15']);
await link(B['08'], /^btn · Into my inventory/, B['19']);
await link(B['08'], /^btn · Equip it/, B['22']);
await link(B['10'], /^btn · (Draws|The usual)/, B['11']);
await link(B['10'], /^btn · Skip this question/, B['11']);
await link(B['11'], /^btn · (Less|The usual|More) /, B['12']);
await link(B['12'], /^btn · Used /, B['13']);
await link(B['13'], /^btn · Back to the workshop/, B['14']);
await link(B['14'], /^btn · Adjust it with these/, B['15']);
await link(B['14'], /^btn · Into my inventory/, B['19']);
await link(B['15'], input, B['16']);
await link(B['15'], /^btn · Never mind/, B['14']);
await link(B['16'], /^btn · Adjust it \(12/, B['17']);
await after(B['17'], B['18'], 2.5);
await link(B['18'], /^btn · Into my inventory/, B['19']);
await link(B['18'], /^btn · Equip it/, B['22']);
await link(B['19'], /^btn · Leave the workshop/, HUD);
await link(B['20'], historyRow, B['21']);
await link(B['20'], /^btn · hide chat history/, B['22']);
await link(B['21'], /^btn · back to the current chat/, B['20']);
await link(B['22'], /^btn · show chat history/, B['20']);
await link(B['22'], /^btn · Leave the workshop/, HUD);

// ---- Quest & Key bookmarks
await link('316:7397', /^btn · controls/, '316:7452');
await link('316:7452', /^btn · show the quest/, '316:7397');
await link('316:7590', /^btn · controls/, '316:7452');
await link('316:7652', /^btn · controls/, '316:7452');

// ---- Default HUD: avatar menu, hand slot, and where each button leads
await link(HUD, /^btn · player menu/, '316:7777');
await link(HUD, /^btn · controls/, '316:7452');
await link('316:7777', /^btn · player menu/, HUD);
await link('316:7777', /^btn · HAND SLOT/, '316:7860');
await link('316:7777', /^btn · SETTINGS/, '316:7949');
await link('316:7777', /^btn · INVENTORY/, '316:8776');
await link('316:7860', /^btn · HAND SLOT/, '316:7777');
await link('316:7860', /^btn · Equip$/, '316:9280');
await link('316:7860', /^btn · player menu/, HUD);

// ---- Settings
await link('316:7949', /^btn · Controls/, '316:8045');
await link('316:8045', /^btn · back to settings/, '316:7949');
await link('316:8200', /^btn · back to settings/, '316:7949');

// ---- Inventory & storage: selecting slots, storing
const slot = (i) => (n) => n.type === 'FRAME' && /^ds-slot( |$)|^btn · .*(TOKEN|\d)$/.test(n.name) && n.parent && n.parent.children.filter(c => c.type === 'FRAME').indexOf(n) === i;
await link('316:8776', slot(1), '316:8944');
await link('316:8944', slot(0), '316:8776');
await link('316:8944', slot(14), '316:9112');
await link('316:9112', slot(0), '316:8776');
await link('316:9426', /^btn · Storage 1/, '316:9503');
await link('316:9503', /^btn · Store all/, '316:9667');
await link('316:9831', /^btn · \+$/, '316:10030');

// ---- Store
await link('316:10230', /^btn · more$/, '316:10407');
await link('316:10407', /^btn · Sell for/, '316:10584');
await link('316:10230', /^btn · Buy$/, '316:10761');
await link('316:10584', /^btn · Buy$/, '316:10761');
await link('316:10761', /^btn · Sell$/, '316:10230');
await link('316:10761', slot(0), '316:10886');
await link('316:10886', /^btn · Buy for/, '316:11029');
await link('316:10886', /^btn · Never mind/, '316:10761');

// ---- Mitchy
await link('316:11373', /^btn · Talk/, '316:11531');
await link('316:11373', /^btn · Recraft/, '316:11735');
await link('316:11373', /^btn · Sell Items/, '316:10230');
await link('316:11531', /^btn · Hey Mitchy/, '316:11621');
await link('316:11531', /^btn · See you later/, HUD);
await link('316:11878', /^btn · Sure/, B['01']);
await link('316:11878', /^btn · Maybe later/, HUD);
await link('316:11811', /^btn · next/, '316:11878');

// ---- World prompts → their confirms → panels
await link('316:12057', /^btn · No$/, HUD);
await link('316:12123', /^btn · Yes$/, '316:11373');
await link('316:12123', /^btn · No$/, HUD);
await link('316:8570', /^btn · close map/, HUD);

// ---- every close / back button in a panel returns to the HUD (unless wired above)
const panelScreens = page.children.filter(n => n.type === 'SECTION' && /^(0[1-9]|1[0-2]) — /.test(n.name))
  .flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[A-Z]\d/.test(c.name)));
for (const f of panelScreens) {
  for (const b of f.findAll(n => n.type === 'FRAME' && /^btn · (close|back)$/.test(n.name))) {
    if ((b.reactions || []).some(r => r.trigger && r.trigger.type === 'ON_CLICK')) continue;
    if (f.id === HUD) continue;
    await setReactions(b, [{ trigger: { type: 'ON_CLICK' }, actions: [nav(HUD)] }]);
    report.links++;
  }
}

// ---- named flows
const flows = [
  ['Crafting · Variant A (Pre)', A['01']], ['Crafting · Variant B (Post)', B['01']],
  ['Quest & Key panels', '316:7397'], ['Default HUD', HUD], ['Settings', '316:7949'],
  ['Inventory', '316:8776'], ['House storage', '316:9426'], ['Store', '316:10230'], ['Mitchy', '316:11373'],
];
// only flows whose start screen exists (the crafting screens were rebuilt with new ids), one per screen
const list = [], seen = new Set();
for (const fp of [...flows.map(([name, nodeId]) => ({ name, nodeId })), ...(page.flowStartingPoints || [])]) {
  if (seen.has(fp.nodeId) || list.some(x => x.name === fp.name)) continue;
  if (!(await figma.getNodeByIdAsync(fp.nodeId))) continue;
  seen.add(fp.nodeId); list.push(fp);
}
page.flowStartingPoints = list;
report.flows = page.flowStartingPoints.length;
print(report);
