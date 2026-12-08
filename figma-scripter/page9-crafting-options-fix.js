// ASCIIA BAY → Figma, Page 9 · option buttons fully visible + no options on the adjust screens
// (run in Scripter, on Page 9; safe to run again)
//
// 1. Screens that show option buttons in the chat no longer depend on scrolling when they open:
//    the chat shows the captured game view directly, moved up just enough that the whole option
//    list (with the selected button's 3 px shadow) sits 12 px inside the chat's bottom edge.
//    (Figma can't scroll past the end of the content, which left the last button cut off.)
// 2. After "Adjust the design" (A12, A13, B13, B14): every option button and ▶ marker in the chat
//    is removed; you click the input, the prompt appears, then "Craft it!".
// The report lists each screen it changed.

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { fixedView: [], removedOptions: [], skipped: [] };
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const screens = page.children
  .filter(n => n.type === 'SECTION' && /^(01|02) — /.test(n.name))
  .flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[AB]\d/.test(c.name)));
const code = (f) => f.name.split(' ')[0];

// ---- 2 first: the adjust screens lose their options
for (const f of screens.filter(f => ['A12', 'A13', 'B13', 'B14'].includes(code(f)))) {
  const chat = f.findOne(n => n.type === 'FRAME' && n.name === 'cw3-chat');
  if (!chat) { report.skipped.push(code(f) + ': no chat'); continue; }
  let n = 0;
  for (const x of chat.findAll(n => (n.type === 'FRAME' && (/^ds-options/.test(n.name) || /^btn · (Adjust it \(|Never mind)/.test(n.name))) || n.name === 'sel marker ▶')) {
    if (x.removed) continue;
    x.remove(); n++;
  }
  report.removedOptions.push(code(f) + ':' + n);
}

// ---- 1 · chats with option buttons: fixed captured view, list inside the bottom edge
for (const f of screens) {
  const chat = f.findOne(n => n.type === 'FRAME' && n.name === 'cw3-chat');
  if (!chat) continue;
  const lists = chat.findAll(n => n.type === 'FRAME' && /^ds-options/.test(n.name));
  if (!lists.length) continue;
  // undo the scroll setup: content back to where the game showed it
  const anchor = chat.findChild(n => n.name === 'scroll anchor (captured view)');
  const d = anchor ? anchor.y : 0;
  if (anchor) anchor.remove();
  for (const s of chat.children.filter(c => c.name === 'scroll spacer')) s.remove();
  if (d) for (const c of chat.children) c.y -= d;
  chat.overflowDirection = 'NONE';
  chat.clipsContent = true;
  const rs = (f.reactions || []).filter(r => !(r.actions || []).some(a => a.navigation === 'SCROLL_TO'));
  if (rs.length !== (f.reactions || []).length) await setReactions(f, rs);
  // how far the option list reaches below the chat's visible bottom (shadow + 12 px air)
  const top = chat.absoluteTransform[1][2];
  const bottom = Math.max(...lists.map(l => l.absoluteTransform[1][2] - top + l.height)) + 3 + 12;
  const over = bottom - chat.height;
  if (over > 0) for (const c of chat.children) c.y -= over;
  report.fixedView.push(code(f) + (over > 0 ? ' ↑' + Math.round(over) : ''));
}
print(report);
