// ASCIIA BAY → Figma, Page 9 · crafting results from the design runs + fixes
// (run in Scripter, on Page 9, after page9-crafting-flow.js; safe to run again)
//
// 1. Results = the pirate-ship crafts from design/crafting-specs/shared/craft (werte.md), crafted with
//    the game's renderer from the library ref boat-pirate-ship:
//    A (Pre): "a pirate ship" + "Yes, surprise me" → variante-a-sterne (blue ship, stars sparkling around it)
//             adjust "remove the stars" → variante-a-clarify (the same ship, classic)
//    B (Post): "a pirate ship" → variante-b-standard
//             after tuning (pastel colours), adjust "add polka dots" → variante-b-pastell-punkte
//    History thumbnails show the kept result. Mitchy's surprise line: "stars sparkling around the ship".
// 2. After the adjusted result, "Into my inventory." opens the inventory; closing it goes back to the HUD.
// 3. Hand slot with nothing equipped: "Equip" is active (yellow, leads to "pick an item to equip"),
//    "Unequip" stays disabled (pale, no click).
// 4. Player bubbles (right side): ear and green name tag placed from the game's CSS
//    (ear: right 0, top -10.8, mirrored; tag: right 22, top -17, tilted 3.5°).

const IMG = {
  aStars: 'c7279353baded1121b7b58e15fa9969dbc4ce197',
  aClassic: '3b66910c5626b18a8ca75d095af34a198d52a648',
  bStandard: '661fbd3a223300a2b6c9e38a0c26dd72ab3df1d7',
  bPastel: '461bf4b1de0a29a217031ce3b1b74b8ae4921eea',
};
const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { texts: 0, cards: 0, thumbs: 0, ears: 0, tags: 0, links: 0, missing: [] };
const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const tr = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.2 };
const nav = (dest) => ({ type: 'NODE', destinationId: dest, navigation: 'NAVIGATE', transition: tr, preserveScrollPosition: false });
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const get = async (id) => { const n = await figma.getNodeByIdAsync(id); return n && n.type === 'FRAME' ? n : null; };
const sections = page.children.filter(n => n.type === 'SECTION' && /^(0[1-9]|1[0-2]) — /.test(n.name));
const screensOf = (re) => sections.filter(s => re.test(s.name)).flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[A-Z]\d/.test(c.name)));
const craftA = screensOf(/^01 — /).filter(f => !/^A22/.test(f.name));
const craftB = screensOf(/^02 — /).filter(f => !/^B22/.test(f.name));

// ---- texts (bubbles resize around the new text; the player's bubble keeps its right edge)
const COMMON = [
  ['a small wooden boat with a red sail', 'a pirate ship'], ['34/80', '13/80'],
  ['Small wooden boat', 'Pirate ship'],
];
const SURPRISE = /^I added a little surprise: .*/;
const TEXTS_A = [...COMMON, ['make the sail blue', 'remove the stars'], ['18/80', '16/80']];
const TEXTS_B = [...COMMON, ['make the sail blue', 'add polka dots'], ['18/80', '14/80']];
async function replaceText(t, to) {
  for (const f of t.getRangeAllFontNames(0, t.characters.length)) await figma.loadFontAsync(f);
  const w0 = t.width, x0 = t.x;
  t.characters = to; t.name = to;
  t.textAutoResize = 'WIDTH_AND_HEIGHT';
  const delta = w0 - t.width;
  report.texts++;
  if (Math.abs(delta) < 0.5) return;
  const parent = t.parent;
  // siblings after the text in its row move with it (e.g. the "Vehicle" chip after the name)
  if (parent && parent.type === 'FRAME' && !/^ds-bubble$/.test(parent.name)) {
    for (const sib of parent.children) if (sib !== t && sib.x >= x0 + w0 - 1) sib.x -= delta;
  }
  // grow/shrink the bubble and the frames between it and the text
  let n = parent;
  while (n && n.type === 'FRAME' && !/^ds-bubble$/.test(n.name) && !/^ds-msg/.test(n.name)) {
    if (/cw3-card|cw3-input|cw3-prompt/.test(n.name)) return; // not a bubble
    n.resize(Math.max(1, n.width - delta), n.height); n = n.parent;
  }
  if (!n || n.name !== 'ds-bubble') return;
  let msg = n.parent;
  while (msg && msg.type === 'FRAME' && !/^ds-msg\./.test(msg.name)) msg = msg.parent;
  const right = n.x + n.width;
  n.resize(Math.max(1, n.width - delta), n.height);
  if (msg && /right/.test(msg.name)) n.x = right - n.width;
}
for (const [screens, texts] of [[craftA, TEXTS_A], [craftB, TEXTS_B]]) {
  for (const s of screens) {
    for (const t of s.findAll(n => n.type === 'TEXT')) {
      const pair = texts.find(([from]) => t.characters === from);
      if (pair) await replaceText(t, pair[1]);
      else if (SURPRISE.test(t.characters) && t.characters !== 'I added a little surprise: stars sparkling around the ship.')
        await replaceText(t, 'I added a little surprise: stars sparkling around the ship.');
    }
  }
}

// ---- result cards and history thumbnails
function card(target, hash, label) {
  let f = target;
  if (target.type !== 'FRAME') {
    const parent = target.parent, i = parent.children.indexOf(target);
    f = figma.createFrame(); f.resize(target.width, target.height);
    parent.insertChild(i, f); f.x = target.x; f.y = target.y; target.remove();
  }
  f.name = 'craft result · ' + label;
  f.fills = [{ type: 'SOLID', color: hex('#fffdf8') }];
  f.strokes = [{ type: 'SOLID', color: hex('#f3ddd5') }]; f.strokeWeight = 2; f.strokeAlign = 'INSIDE';
  f.cornerRadius = 14; f.clipsContent = true;
  for (const ch of [...f.children]) ch.remove();
  const art = figma.createRectangle();
  art.name = label;
  art.resize(f.width - 16, f.height - 16);
  art.fills = [{ type: 'IMAGE', imageHash: hash, scaleMode: 'FIT' }];
  f.appendChild(art); art.x = 8; art.y = 8;
}
function thumb(th, hash, label) {
  for (const ch of [...th.children]) ch.remove();
  const art = figma.createRectangle(); art.name = label;
  art.resize(th.width * 0.92, th.height * 0.92);
  art.fills = [{ type: 'IMAGE', imageHash: hash, scaleMode: 'FIT' }];
  th.appendChild(art); art.x = th.width * 0.04; art.y = th.height * 0.04;
}
const RESULTS = [
  [craftA, [IMG.aStars, 'variante-a-sterne · stars around the ship'], [IMG.aClassic, 'variante-a-clarify · stars removed'], IMG.aClassic],
  [craftB, [IMG.bStandard, 'variante-b-standard'], [IMG.bPastel, 'variante-b-pastell-punkte · pastel, polka dots'], IMG.bPastel],
];
for (const [screens, first, adjusted, kept] of RESULTS) {
  for (const s of screens) {
    const cards = s.findAll(n => (n.type === 'RECTANGLE' && /^img\/.*cw3-art/.test(n.name)) ||
      (n.type === 'FRAME' && n.name.startsWith('craft result · ')));
    cards.forEach((c, i) => { const [h, l] = i === 0 ? first : adjusted; card(c, h, l); report.cards++; });
    for (const th of s.findAll(n => n.type === 'FRAME' && n.name === 'cw3-hthumb')) { thumb(th, kept, 'kept result'); report.thumbs++; }
  }
}

// ---- player bubbles: ear + tag from the CSS
const PHI = -3.5 * Math.PI / 180, C = Math.cos(PHI), S = Math.sin(PHI);
for (const msg of sections.flatMap(s => s.findAll(n => n.type === 'FRAME' && n.name === 'ds-msg.right'))) {
  for (const b of msg.findAll(n => n.type === 'FRAME' && n.name === 'ds-bubble')) {
    const bw = b.width;
    b.clipsContent = false;
    const ear = b.findChild(n => n.name === 'ds-bubble-ear');
    if (ear) { ear.relativeTransform = [[-1, 0, bw], [0, 1, -10.8]]; report.ears++; }
    const tag = b.findChild(n => n.name === 'ds-bubble-tag');
    if (tag) {
      const w = tag.width, h = tag.height, cx = bw - 22 - w / 2, cy = -17 + h / 2;
      tag.relativeTransform = [[C, S, cx - (C * w / 2 + S * h / 2)], [-S, C, cy - (-S * w / 2 + C * h / 2)]];
      report.tags++;
    }
  }
}

// ---- after the adjusted result: Into my inventory → inventory → close → HUD
const HUD = '316:7722', INVENTORY = '316:8776', HAND = '316:7860', EQUIP_PICK = '316:9280';
async function click(fromId, re, toId) {
  const f = await get(fromId);
  const node = f && f.findAll(n => n.type === 'FRAME' && re.test(n.name)).pop();
  if (!node) { report.missing.push(fromId + ' ' + re); return null; }
  const keep = (node.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_CLICK');
  await setReactions(node, toId ? [...keep, { trigger: { type: 'ON_CLICK' }, actions: [nav(toId)] }] : keep);
  report.links++;
  return node;
}
await click('316:3466', /^btn · Into my inventory/, INVENTORY); // A18
await click('316:6554', /^btn · Into my inventory/, INVENTORY); // B18
for (const id of ['316:8776', '316:8944', '316:9112']) { await click(id, /^btn · close$/, HUD); await click(id, /^btn · back$/, HUD); }

// ---- hand slot, nothing equipped: Equip active, Unequip disabled
{
  const equip = await click(HAND, /^btn · Equip$/, EQUIP_PICK);
  const unequip = await click(HAND, /^btn · Unequip$/, null);
  const paint = (o, active) => {
    if (!o) return;
    o.fills = [{ type: 'SOLID', color: hex(active ? '#ffda6e' : '#f8e8b8') }];
    o.effects = active ? [{ type: 'DROP_SHADOW', color: { ...hex('#8a6a24'), a: 1 }, offset: { x: 2, y: 3 }, radius: 0, spread: 0, visible: true, blendMode: 'NORMAL' }] : [];
    for (const t of o.findAll(n => n.type === 'TEXT')) t.fills = [{ type: 'SOLID', color: hex(active ? '#8a6a24' : '#c2a66c') }];
  };
  paint(equip, true); paint(unequip, false);
  if (unequip) unequip.opacity = 0.7;
}
for (const n of page.children.filter(n => /^variante-[ab]-/.test(n.name))) n.remove();
print(report);
