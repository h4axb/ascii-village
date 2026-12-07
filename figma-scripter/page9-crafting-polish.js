// ASCIIA BAY → Figma, Page 9 · crafting polish (run in Scripter, on Page 9, after the rebuild + finish)
// Safe to run again.
// 1. After "Adjust the design" (A12, A13, B13, B14): no option buttons; you click the input
//    (the prompt "make it blue" appears) and press "Craft it!" for the end result.
// 2. Option buttons are never cut off: each chat opens scrolled so its option list (with the selected
//    button's shadow) sits fully inside the chat, 12 px above its bottom edge and the input field.
// 3. Money pill: the white frame becomes the game's highlight (top + right edge, top half only),
//    and the coin bag sits in front of it — on every screen of Page 9.

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { optionListsRemoved: 0, chatsAdjusted: 0, rims: 0, bags: 0 };
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const sections = page.children.filter(n => n.type === 'SECTION' && /^(0[1-9]|1[0-2]) — /.test(n.name));
const craftSecs = sections.filter(s => /^(01|02) — /.test(s.name));
const screens = craftSecs.flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[AB]\d/.test(c.name)));
const S = (code) => screens.find(f => f.name.startsWith(code + ' ')) || null;

// ---- 1 · adjust screens without option buttons
for (const code of ['A12', 'A13', 'B13', 'B14']) {
  const f = S(code);
  if (!f) continue;
  const chat = f.findOne(n => n.type === 'FRAME' && n.name === 'cw3-chat');
  for (const list of f.findAll(n => n.type === 'FRAME' && /^ds-options/.test(n.name))) {
    if (chat && !chat.findOne(n => n === list)) continue; // only the replies in the chat
    list.remove(); report.optionListsRemoved++;
  }
}

// ---- 2 · option lists fully above the input
const absY = (n) => n.absoluteTransform[1][2];
const TIMED = new Set(['A08', 'A09', 'A14', 'B04', 'B05', 'B15']);
for (const f of screens) {
  const chat = f.findOne(n => n.type === 'FRAME' && n.name === 'cw3-chat');
  const input = f.findOne(n => n.type === 'FRAME' && /cw3-prompt$/.test(n.name));
  if (!chat || !input) continue;
  const lists = chat.findAll(n => n.type === 'FRAME' && /^ds-options/.test(n.name));
  if (!lists.length) continue;
  const anchor = chat.findChild(n => n.name === 'scroll anchor (captured view)');
  const offset = anchor ? anchor.y : 0;                       // current scroll position in the chat
  // lowest y (in the chat's view) an option may reach: above the chat's own bottom edge (it clips there)
  // and above the input field, with room for the selected button's 3 px shadow
  const limit = Math.min(chat.height, absY(input) - absY(chat)) - 12 - 3;
  const bottom = Math.max(...lists.map(l => absY(l) - absY(chat) + l.height)); // in chat content coordinates
  // what the chat shows = content minus the scroll offset
  const viewBottom = bottom - offset;
  if (viewBottom <= limit) continue;
  const need = offset + (viewBottom - limit);                  // scroll this far so the list clears the input
  if (TIMED.has(f.name.slice(0, 3))) continue;                 // screens that move on by themselves keep their view
  // make sure the content is tall enough to scroll that far
  const contentBottom = Math.max(...chat.children.map(c => c.y + c.height));
  if (contentBottom < need + chat.height) {
    const pad = figma.createRectangle(); pad.name = 'scroll spacer'; pad.fills = []; pad.opacity = 0;
    pad.resize(1, need + chat.height - contentBottom); chat.appendChild(pad); pad.x = 0; pad.y = contentBottom;
  }
  chat.clipsContent = true; chat.overflowDirection = 'VERTICAL';
  let a = anchor;
  if (!a) {
    a = figma.createRectangle(); a.name = 'scroll anchor (captured view)';
    a.resize(1, 1); a.fills = []; a.opacity = 0; chat.appendChild(a); a.x = 0;
    const keep = (f.reactions || []).filter(r => !(r.trigger && r.trigger.type === 'AFTER_TIMEOUT'));
    await setReactions(f, [...keep, { trigger: { type: 'AFTER_TIMEOUT', timeout: 0.01 },
      actions: [{ type: 'NODE', destinationId: a.id, navigation: 'SCROLL_TO', transition: null, preserveScrollPosition: false }] }]);
  }
  a.y = need;
  report.chatsAdjusted++;
}

// ---- 3 · money pill: highlight rim + bag in front
for (const pill of sections.flatMap(s => s.findAll(n => n.type === 'FRAME' && /hud-coins|ds-currency/.test(n.name)))) {
  for (const f of pill.children.filter(c => c.type === 'FRAME' && c.name === 'span' && Array.isArray(c.strokes) && c.strokes.length)) {
    const w = f.width, h = f.height, t = 2.5, r = h / 2 - t / 2, cx = w - h / 2;
    const v = figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<path d="M0 ' + t / 2 + 'H' + cx + 'A' + r + ' ' + r + ' 0 0 1 ' + (w - t / 2) + ' ' + h / 2 + '" fill="none" stroke="#fffbe9" stroke-opacity="0.95" stroke-width="' + t + '"/></svg>');
    v.name = 'highlight rim (top + right)';
    f.strokes = []; f.appendChild(v); v.x = 0; v.y = 0;
    report.rims++;
  }
  const bag = pill.children.find(c => c.type === 'FRAME' && (c.findChild(x => x.type === 'INSTANCE' && x.name === 'Coin bag') ||
    c.findChild(x => x.type === 'RECTANGLE' && x.name.startsWith('img/background'))));
  if (bag && pill.children[pill.children.length - 1] !== bag) { pill.appendChild(bag); report.bags++; }
}
print(report);
