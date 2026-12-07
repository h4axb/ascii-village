// ASCIIA BAY → Figma, Page 9 · crafting example from the new-UI preview (Ref-Mix v90)
// (run in Scripter, on Page 9; safe to run again)
//
// Crafting A and B use the example chosen for the new design (crafting-panel-ref-mix-v90.png):
// - prompt "a pirate ship" (instead of "a small wooden boat with a red sail"), counter 13/80
// - result "Pirate ship" with the preview's ship image (the glyph drawing of the library ref
//   boat-pirate-ship, taken from the v90 mockup)
// - after "make the sail blue": the same ship with blue sails
// - Mitchy's surprise line: "a skull on the sail" (the ship has a skull sail, no hearts)
// - history thumbnails: the kept ship (blue sails)
// The lantern sessions (A22, B22) stay as they are.

const SHIP = '6403202d67e68e9da2fd5c788ed554727b93ec43';
const SHIP_BLUE = '7b46017c314ba9d33d2685e3253a8b00d7e8dbad';
const TEXTS = [
  ['a small wooden boat with a red sail', 'a pirate ship'],
  ['Small wooden boat', 'Pirate ship'],
  ['34/80', '13/80'],
  ['I added a little surprise: hearts on the sail.', 'I added a little surprise: a skull on the sail.'],
];

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { texts: 0, cards: 0, thumbs: 0 };
const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const screens = page.children
  .filter(n => n.type === 'SECTION' && /^(01|02|08) — /.test(n.name))
  .flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[A-Z]\d/.test(c.name) && !/^[AB]22/.test(c.name)));

// ---- texts: replace, then close the gap the shorter text leaves
async function loadFonts(t) {
  const fonts = t.getRangeAllFontNames(0, t.characters.length);
  for (const f of fonts) await figma.loadFontAsync(f);
}
for (const s of screens) {
  for (const t of s.findAll(n => n.type === 'TEXT')) {
    const pair = TEXTS.find(([from]) => t.characters === from);
    if (!pair) continue;
    await loadFonts(t);
    const w0 = t.width, x0 = t.x, parent = t.parent;
    t.characters = pair[1];
    t.textAutoResize = 'WIDTH_AND_HEIGHT';
    const delta = w0 - t.width;
    t.name = pair[1];
    report.texts++;
    if (!parent || parent.type !== 'FRAME' || Math.abs(delta) < 0.5) continue;
    // siblings to the right of the old text move left (e.g. the "Vehicle" chip after the name)
    for (const sib of parent.children) if (sib !== t && sib.x >= x0 + w0 - 1) sib.x -= delta;
    // a player bubble (right side) shrinks from the left, like the game's right-aligned bubble
    let bubble = parent;
    while (bubble && bubble.type === 'FRAME' && !/^ds-bubble/.test(bubble.name)) bubble = bubble.parent;
    let msg = bubble && bubble.parent;
    while (msg && msg.type === 'FRAME' && !/^ds-msg/.test(msg.name)) msg = msg.parent;
    if (bubble && bubble.type === 'FRAME' && /^ds-bubble/.test(bubble.name) && msg && /right/.test(msg.name)) {
      const right = bubble.x + bubble.width;
      for (const c of bubble.children) if (c !== t && c !== parent && c.x > x0 + w0 * 0.5) c.x -= delta;
      bubble.resize(bubble.width - delta, bubble.height);
      bubble.x = right - bubble.width;
    } else if (/^cw3-input|^cw3-prompt|value/.test(parent.name) || t.name === 'value') {
      // input value: nothing else to move
    }
  }
}

// ---- result cards: the preview's ship (first result), blue sails after the adjustment
function card(target, hash, label) {
  const parent = target.parent, i = parent.children.indexOf(target);
  const f = figma.createFrame();
  f.name = 'craft result · ' + label;
  f.resize(target.width, target.height);
  f.fills = [{ type: 'SOLID', color: hex('#fffdf8') }];
  f.strokes = [{ type: 'SOLID', color: hex('#f3ddd5') }]; f.strokeWeight = 2; f.strokeAlign = 'INSIDE';
  f.cornerRadius = 14; f.clipsContent = true;
  const art = figma.createRectangle();
  art.name = 'boat-pirate-ship (v90 preview) · ' + label;
  art.resize(target.width - 4, target.height - 4);
  art.fills = [{ type: 'IMAGE', imageHash: hash, scaleMode: 'FILL' }];
  f.appendChild(art); art.x = 2; art.y = 2;
  parent.insertChild(i, f); f.x = target.x; f.y = target.y;
  target.remove();
}
for (const s of screens) {
  if (!/^[ABM]\d/.test(s.name)) continue;
  const cards = s.findAll(n => (n.type === 'RECTANGLE' && n.name.startsWith('img/cw3-art')) ||
    (n.type === 'FRAME' && n.name.startsWith('craft result · ')));
  cards.forEach((c, i) => {
    const blue = i > 0;
    const label = blue ? 'blue sails (adjusted)' : 'pirate ship';
    if (c.type === 'FRAME' && c.name === 'craft result · ' + label && c.findChild(n => n.name.startsWith('boat-pirate-ship'))) return;
    card(c, blue ? SHIP_BLUE : SHIP, label);
    report.cards++;
  });
  for (const th of s.findAll(n => n.type === 'FRAME' && n.name === 'cw3-hthumb')) {
    if (th.findChild(n => n.name.startsWith('boat-pirate-ship'))) continue;
    for (const ch of [...th.children]) ch.remove();
    const art = figma.createRectangle();
    art.name = 'boat-pirate-ship (v90 preview) · blue sails';
    art.resize(th.width * 0.92, th.height * 0.92);
    art.fills = [{ type: 'IMAGE', imageHash: SHIP_BLUE, scaleMode: 'FIT' }];
    th.appendChild(art); art.x = th.width * 0.04; art.y = th.height * 0.04;
    report.thumbs++;
  }
}
for (const n of page.children.filter(n => /^pirate-v90/.test(n.name))) n.remove();
print(report);
