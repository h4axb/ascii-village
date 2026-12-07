// ASCIIA BAY → Figma, Page 9 · money after the recraft (run in Scripter, on Page 9; safe to run again)
//
// The adjustment ("Adjust it", 12 coins) takes the money from 999 to 987:
// 1. Loading screens A08 and B04 come before any payment: back to 999.
// 2. New screens after the recraft, in 01 — Crafting Variant A (Pre), next to A18:
//    "A19 Inventory · after recraft (987)" and "A20 HUD · after recraft (987)" — copies of the
//    inventory and the default HUD with the money at 987.
//    A15 / B16 "Into my inventory." → A19; closing it → A20. A16 / B17 "Leave the workshop." → A20.
//    The copies keep their own links (avatar menu, bookmarks, tokens, …).

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { amounts: 0, copies: [], links: 0, missing: [] };
const tr = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.2 };
const nav = (dest) => ({ type: 'NODE', destinationId: dest, navigation: 'NAVIGATE', transition: tr, preserveScrollPosition: false });
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const secA = page.children.find(n => n.type === 'SECTION' && n.name.startsWith('01 — '));
const secB = page.children.find(n => n.type === 'SECTION' && n.name.startsWith('02 — '));
if (!secA || !secB) throw new Error('Sections 01 / 02 not found.');
const screensOf = (s) => s.children.filter(c => c.type === 'FRAME' && /^[A-Z]\d/.test(c.name));
const S = (code) => [...screensOf(secA), ...screensOf(secB)].find(f => f.name.startsWith(code + ' ')) || null;

// set the money shown in a screen (HUD pill and the panel's money pill)
async function setMoney(frame, value) {
  for (const t of frame.findAll(n => n.type === 'TEXT' && /^\d{1,5}$/.test(n.characters.trim()))) {
    let p = t.parent, isMoney = false;
    while (p && p !== frame) { if (/hud-coins|ds-currency|coin-amount/.test(p.name)) { isMoney = true; break; } p = p.parent; }
    if (!isMoney || t.characters === value) continue;
    for (const f of t.getRangeAllFontNames(0, t.characters.length)) await figma.loadFontAsync(f);
    t.characters = value; report.amounts++;
  }
}

// 1 · before paying
for (const c of ['A08', 'B04']) { const f = S(c); if (f) await setMoney(f, '999'); else report.missing.push(c); }

// 2 · copies after the recraft
async function copyAfter(srcId, name, col) {
  let f = screensOf(secA).find(x => x.name === name);
  if (!f) {
    const src = await figma.getNodeByIdAsync(srcId);
    if (!src || src.type !== 'FRAME') { report.missing.push(srcId); return null; }
    f = src.clone(); f.name = name;
    secA.appendChild(f);
    f.x = 160 + col * 1560; f.y = 240 + 4 * 1120;
    await figma.loadFontAsync({ family: 'Inter', style: 'Semi Bold' });
    const cap = figma.createText(); cap.fontName = { family: 'Inter', style: 'Semi Bold' }; cap.fontSize = 36;
    cap.characters = name; cap.fills = [{ type: 'SOLID', color: { r: 0.2, g: 0.2, b: 0.22 } }];
    cap.name = 'caption · ' + name; secA.appendChild(cap); cap.x = f.x; cap.y = f.y - 64;
    report.copies.push(name);
  }
  await setMoney(f, '987');
  return f;
}
const inv = await copyAfter('316:8776', 'A19 Inventory · after recraft (987)', 2);
const hud = await copyAfter('316:7722', 'A20 HUD · after recraft (987)', 3);

async function click(frame, re, dest) {
  if (!frame || !dest) return;
  const node = frame.findAll(n => n.type === 'FRAME' && re.test(n.name)).pop();
  if (!node) { report.missing.push(frame.name.slice(0, 4) + ' ' + re); return; }
  const keep = (node.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_CLICK');
  await setReactions(node, [...keep, { trigger: { type: 'ON_CLICK' }, actions: [nav(dest.id)] }]);
  report.links++;
}
await click(S('A15'), /^btn · Into my inventory/, inv);
await click(S('B16'), /^btn · Into my inventory/, inv);
await click(S('A16'), /^btn · Leave the workshop/, hud);
await click(S('B17'), /^btn · Leave the workshop/, hud);
if (inv) { await click(inv, /^btn · close$/, hud); await click(inv, /^btn · back$/, hud); }
if (secA.height < 240 + 5 * 1120) secA.resizeWithoutConstraints(secA.width, 240 + 5 * 1120);
print(report);
