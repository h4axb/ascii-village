// ASCIIA BAY → Figma, Page 9 · crafting prototype, start to finish + player bubble fix
// (run in Scripter, on Page 9; safe to run again; run it after the other page9 scripts)
//
// A · rewires crafting A (Pre) and B (Post) from scratch, so the prototype runs
//     prompt → craft → result → adjust with a new prompt → adjusted result:
//   A: click the prompt field (or press any letter) → prompt typed → Craft it! / Enter → Mitchy's
//      question → any answer → plan → Craft it! / Enter → drawing (1.5 s) → result (2.5 s) → options
//      → Adjust the design → click the field / any letter → change typed → Adjust it (12 coins) / Enter
//      → Mitchy asks again → any answer / Craft it! / Enter → adjusted result (2.5 s) → options
//   B: the same without the questions before crafting; after the result also "Tune future crafts"
//      (5 questions → Preferences saved → Back to the workshop → Adjust it with these).
//   Also: history bookmark + rows, close → Leave? (Leave / Stay), Into my inventory / Equip it,
//   Leave the workshop → HUD, Never mind. The "Crafting · Variant A/B" flows start at A01 / B01.
//   Screens that move on by themselves keep a fixed chat view (one "after delay" per frame).
// B · player bubble (right side): the ear is mirrored like the game (it was upside down) and the
//     green name tag is tilted 3.5°, mirroring Mitchy's orange tag.

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { cleared: 0, links: 0, keys: 0, timers: 0, ears: 0, tags: 0, missing: [] };
const tr = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.2 };
const nav = (dest) => ({ type: 'NODE', destinationId: dest, navigation: 'NAVIGATE', transition: tr, preserveScrollPosition: false });
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const get = async (id) => { const n = await figma.getNodeByIdAsync(id); return n && n.type === 'FRAME' ? n : null; };

const A = { '01': '316:1096', '02': '316:1196', '03': '316:1302', '04': '316:1402', '05': '316:1542', '06': '316:1715', '07': '316:1947', '08': '316:2141', '09': '316:2342', '15': '316:2556', '16': '316:2762', '16b': '316:2968', '17': '316:3211', '18': '316:3466', '19': '316:3726', '20': '316:3991', '21': '316:4104', '22': '316:4326' };
const B = { '01': '316:4498', '02': '316:4598', '03': '316:4704', '06': '316:4804', '07': '316:4940', '08': '316:5075', '09': '316:5221', '10': '316:5380', '11': '316:5511', '12': '316:5644', '13': '316:5771', '14': '316:5903', '15': '316:6052', '16': '316:6206', '17': '316:6360', '18': '316:6554', '19': '316:6757', '20': '316:6961', '21': '316:7074', '22': '316:7244' };
const HUD = '316:7722';
const LETTERS = Array.from({ length: 26 }, (_, i) => 65 + i); // A–Z
const ENTER = [13];

// ---- 0 · start clean: drop clicks/keys/timers on the crafting screens (keep scroll-on-open)
const craftIds = [...Object.values(A), ...Object.values(B)];
for (const id of craftIds) {
  const f = await get(id);
  if (!f) { report.missing.push(id + ' screen'); continue; }
  for (const n of [f, ...f.findAll(() => true)]) {
    const rs = n.reactions || [];
    if (!rs.length) continue;
    const keep = rs.filter(r => r.actions && r.actions.some(a => a.navigation === 'SCROLL_TO'));
    if (keep.length !== rs.length) { await setReactions(n, keep); report.cleared++; }
  }
}

// ---- helpers
function hotspot(f, pick) {
  const test = typeof pick === 'function' ? pick : (n) => pick.test(n.name);
  const hits = f.findAll(n => (n.type === 'FRAME' || n.type === 'INSTANCE') && test(n));
  return hits[hits.length - 1] || null;
}
async function click(fromId, pick, toId) {
  const f = await get(fromId);
  const node = f && hotspot(f, pick);
  if (!node) { report.missing.push((f ? f.name.slice(0, 4) : fromId) + ' ' + String(pick).slice(0, 40)); return; }
  const keep = (node.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_CLICK');
  await setReactions(node, [...keep, { trigger: { type: 'ON_CLICK' }, actions: [nav(toId)] }]);
  report.links++;
}
async function key(fromId, codes, toId) {
  const f = await get(fromId);
  if (!f) return;
  await setReactions(f, [...(f.reactions || []), { trigger: { type: 'ON_KEY_DOWN', device: 'KEYBOARD', keyCodes: codes }, actions: [nav(toId)] }]);
  report.keys++;
}
async function after(fromId, toId, s) {
  const f = await get(fromId);
  if (!f) return;
  // a screen that moves on by itself can't also scroll on open: put its chat back to the captured view
  const chat = f.findOne(n => n.type === 'FRAME' && n.name === 'cw3-chat');
  const anchor = chat && chat.findChild(n => n.name === 'scroll anchor (captured view)');
  if (anchor) {
    const d = anchor.y;
    anchor.remove();
    for (const c of chat.children) c.y -= d;
    chat.overflowDirection = 'NONE';
  }
  const keep = (f.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'AFTER_TIMEOUT');
  await setReactions(f, [...keep, { trigger: { type: 'AFTER_TIMEOUT', timeout: s }, actions: [nav(toId)] }]);
  report.timers++;
}
const PROMPT = /cw3-prompt$|^cw3-input$/;
const historyRow = (n) => n.type === 'FRAME' && !!n.children && n.children.some(c => c.name === 'cw3-hrow-text');

// ---- A · Variant A (Pre)
await click(A['01'], PROMPT, A['03']); await key(A['01'], LETTERS, A['03']);
await click(A['03'], /^btn · Craft it!/, A['04']); await key(A['03'], ENTER, A['04']);
for (const re of [/^btn · Yes, surprise me/, /^btn · Keep it classic/, /^btn · ✦ You decide/]) await click(A['04'], re, A['05']);
await click(A['05'], /^btn · Craft it!/, A['06']); await key(A['05'], ENTER, A['06']);
await after(A['06'], A['07'], 1.5);
await after(A['07'], A['08'], 2.5);
await click(A['08'], /^btn · Adjust the design/, A['15']);
await click(A['15'], PROMPT, A['16']); await key(A['15'], LETTERS, A['16']);
await click(A['15'], /^btn · Never mind/, A['08']);
await click(A['16'], /^btn · Adjust it \(12/, A['16b']); await key(A['16'], ENTER, A['16b']);
await click(A['16'], /^btn · Never mind/, A['08']);
// the newest question's answers sit last in the chat, so the last match is the live one
for (const re of [/^btn · Yes, surprise me/, /^btn · Keep it classic/, /^btn · ✦ You decide/, /^btn · Craft it!/]) await click(A['16b'], re, A['17']);
await key(A['16b'], ENTER, A['17']);
await after(A['17'], A['18'], 2.5);
// options, leaving, history
await click(A['08'], /^btn · Into my inventory/, A['19']); await click(A['08'], /^btn · Equip it/, A['22']);
await click(A['18'], /^btn · Into my inventory/, '316:8776'); await click(A['18'], /^btn · Equip it/, A['22']);
await click(A['08'], /^btn · close$/, A['09']); await click(A['09'], /^btn · Stay$/, A['08']); await click(A['09'], /^btn · Leave$/, HUD);
await click(A['19'], /^btn · Leave the workshop/, HUD); await click(A['22'], /^btn · Leave the workshop/, HUD);
await click(A['01'], /^btn · show chat history/, A['02']); await click(A['02'], /^btn · hide chat history/, A['01']);
await click(A['20'], historyRow, A['21']); await click(A['21'], /^btn · back to the current chat/, A['20']);
await click(A['20'], /^btn · hide chat history/, A['22']); await click(A['22'], /^btn · show chat history/, A['20']);

// ---- B · Variant B (Post)
await click(B['01'], PROMPT, B['03']); await key(B['01'], LETTERS, B['03']);
await click(B['03'], /^btn · Craft it!/, B['06']); await key(B['03'], ENTER, B['06']);
await after(B['06'], B['07'], 1.5);
await after(B['07'], B['08'], 2.5);
await click(B['08'], /^btn · Adjust the design/, B['15']);
await click(B['08'], /^btn · Tune future crafts/, B['10']);
await click(B['10'], /^btn · (Draws|The usual)/, B['11']); await click(B['10'], /^btn · Skip this question/, B['11']);
await click(B['11'], /^btn · (Less|The usual|More) /, B['12']); await click(B['11'], /^btn · Skip this question/, B['12']);
await click(B['12'], /^btn · Used /, B['13']);
await click(B['13'], /^btn · Back to the workshop/, B['14']);
await click(B['14'], /^btn · Adjust it with these/, B['15']);
await click(B['15'], PROMPT, B['16']); await key(B['15'], LETTERS, B['16']);
await click(B['15'], /^btn · Never mind/, B['08']);
await click(B['16'], /^btn · Adjust it \(12/, B['17']); await key(B['16'], ENTER, B['17']);
await click(B['16'], /^btn · Never mind/, B['08']);
await after(B['17'], B['18'], 2.5);
await click(B['08'], /^btn · Into my inventory/, B['19']); await click(B['08'], /^btn · Equip it/, B['22']);
await click(B['14'], /^btn · Into my inventory/, B['19']);
await click(B['18'], /^btn · Into my inventory/, '316:8776'); await click(B['18'], /^btn · Equip it/, B['22']);
await click(B['08'], /^btn · close$/, B['09']); await click(B['09'], /^btn · Stay$/, B['08']); await click(B['09'], /^btn · Leave$/, HUD);
await click(B['19'], /^btn · Leave the workshop/, HUD); await click(B['22'], /^btn · Leave the workshop/, HUD);
await click(B['01'], /^btn · show chat history/, B['02']); await click(B['02'], /^btn · hide chat history/, B['01']);
await click(B['20'], historyRow, B['21']); await click(B['21'], /^btn · back to the current chat/, B['20']);
await click(B['20'], /^btn · hide chat history/, B['22']); await click(B['22'], /^btn · show chat history/, B['20']);

// every other close / back on these screens → HUD
for (const id of craftIds) {
  const f = await get(id);
  if (!f) continue;
  for (const b of f.findAll(n => n.type === 'FRAME' && /^btn · (close|back)$/.test(n.name))) {
    if ((b.reactions || []).some(r => r.trigger && r.trigger.type === 'ON_CLICK')) continue;
    await setReactions(b, [{ trigger: { type: 'ON_CLICK' }, actions: [nav(HUD)] }]);
    report.links++;
  }
}

// flows
{
  const flows = [['Crafting · Variant A (Pre)', A['01']], ['Crafting · Variant B (Post)', B['01']]];
  const rest = (page.flowStartingPoints || []).filter(f => !flows.some(x => x[1] === f.nodeId || x[0] === f.name));
  page.flowStartingPoints = [...flows.map(([name, nodeId]) => ({ name, nodeId })), ...rest];
}

// ---- B · player bubbles: mirrored ear, tilted name tag
const sections = page.children.filter(n => n.type === 'SECTION' && /^(0[1-9]|1[0-2]) — /.test(n.name));
for (const msg of sections.flatMap(s => s.findAll(n => n.type === 'FRAME' && n.name === 'ds-msg.right'))) {
  for (const ear of msg.findAll(n => n.type === 'FRAME' && n.name === 'ds-bubble-ear')) {
    const m = ear.relativeTransform;
    if (m[1][1] < 0) { // upside down (read as a 180° turn): mirror it left–right instead
      ear.relativeTransform = [[-1, 0, m[0][2]], [0, 1, m[1][2] - ear.height]];
      report.ears++;
    }
  }
  for (const tag of msg.findAll(n => n.type === 'FRAME' && n.name === 'ds-bubble-tag')) {
    if (Math.abs(tag.rotation) > 0.1) continue;
    const w = tag.width, h = tag.height, cx = tag.x + w / 2, cy = tag.y + h / 2;
    const phi = -3.5 * Math.PI / 180, c = Math.cos(phi), s = Math.sin(phi);
    tag.relativeTransform = [[c, s, cx - (c * w / 2 + s * h / 2)], [-s, c, cy - (-s * w / 2 + c * h / 2)]];
    report.tags++;
  }
}
print(report);
