// ASCIIA BAY → Figma, Page 9 · option buttons + library boat as the craft result
// (run in Scripter, on Page 9; safe to run again)
//
// 1. Option lists (Mitchy's replies, Leave/Stay …) look like the game before you move the mouse:
//    the first option is selected (yellow, ochre 2/3 px shadow, white ▶ marker on its left),
//    the others pale. The captures had the hovered option selected instead, and the ▶ was missing.
//    Kept as captured: "D02 Mitchy · menu, Recraft focused" (it shows a focus state on purpose).
// 2. Craft results show the library asset boat-wooden-sailing-vessel, drawn like the game:
//    the first result "a small wooden boat with a red sail" → red sail; the adjusted one
//    "make the sail blue" → blue sail. History thumbnails show the kept (blue) boat.
//    The lantern sessions (A22, B22) stay as they are.

const BOAT_RED = 'c84a77d5cf3504222d930717692cba606093466d';
const BOAT_BLUE = 'd6227ec48e93f16a4612a4295b1d2610256d75ec';
const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { optionLists: 0, markers: 0, results: 0, thumbs: 0 };
const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const sections = page.children.filter(n => n.type === 'SECTION' && /^(0[1-9]|1[0-2]) — /.test(n.name));
const screens = sections.flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[A-Z]\d/.test(c.name)));

// ---- 1 · option lists
const YELLOW = hex('#ffda6e'), PALE = hex('#f8e8b8'), EDGE = hex('#8a6a24'), PALE_INK = hex('#c2a66c');
const shadow = { type: 'DROP_SHADOW', color: { ...EDGE, a: 1 }, offset: { x: 2, y: 3 }, radius: 0, spread: 0, visible: true, blendMode: 'NORMAL' };
function paint(opt, sel) {
  opt.fills = [{ type: 'SOLID', color: sel ? YELLOW : PALE }];
  opt.effects = sel ? [shadow] : [];
  const ink = sel ? EDGE : PALE_INK;
  for (const t of opt.findAll(n => n.type === 'TEXT')) t.fills = [{ type: 'SOLID', color: ink }];
  for (const v of opt.findAll(n => n.type === 'VECTOR')) {
    if (Array.isArray(v.strokes) && v.strokes.length) v.strokes = [{ type: 'SOLID', color: ink }];
    if (Array.isArray(v.fills) && v.fills.length) v.fills = [{ type: 'SOLID', color: ink }];
  }
}
for (const screen of screens) {
  if (/^D02/.test(screen.name)) continue;
  for (const list of screen.findAll(n => n.type === 'FRAME' && /^ds-options/.test(n.name) && !/landing/.test(n.name))) {
    const opts = list.children.filter(c => c.type === 'FRAME' && /^btn · /.test(c.name));
    if (opts.length < 2) continue;
    opts.forEach((o, i) => paint(o, i === 0));
    for (const m of list.children.filter(c => c.name === 'sel marker ▶')) m.remove();
    const first = opts[0];
    const m = figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="12" height="16" viewBox="0 0 12 16"><path d="M0 0L12 8L0 16Z" fill="#ffffff"/></svg>');
    m.name = 'sel marker ▶';
    list.appendChild(m);
    m.x = first.x - 24; m.y = first.y + first.height / 2 - 8;
    list.clipsContent = false;
    report.optionLists++; report.markers++;
  }
}

// ---- 2 · library boat in the craft results
function resultCard(rect, hash, label) {
  const parent = rect.parent, i = parent.children.indexOf(rect);
  const card = figma.createFrame();
  card.name = 'craft result · ' + label;
  card.resize(rect.width, rect.height);
  card.fills = [{ type: 'SOLID', color: hex('#fffdf8') }];
  card.strokes = [{ type: 'SOLID', color: hex('#f3ddd5') }]; card.strokeWeight = 2; card.strokeAlign = 'INSIDE';
  card.cornerRadius = 14; card.clipsContent = true;
  const art = figma.createRectangle();
  art.name = 'boat-wooden-sailing-vessel · ' + label;
  const pad = Math.round(Math.min(rect.width, rect.height) * 0.1);
  art.resize(rect.width - pad * 2, rect.height - pad * 2);
  art.fills = [{ type: 'IMAGE', imageHash: hash, scaleMode: 'FIT' }];
  card.appendChild(art); art.x = pad; art.y = pad;
  parent.insertChild(i, card); card.x = rect.x; card.y = rect.y;
  rect.remove();
}
for (const screen of screens) {
  if (!/^[AB]\d/.test(screen.name) || /^[AB]22/.test(screen.name)) continue;
  const cards = screen.findAll(n => (n.type === 'RECTANGLE' && n.name.startsWith('img/cw3-art')) ||
    (n.type === 'FRAME' && n.name.startsWith('craft result · ')));
  cards.forEach((c, i) => {
    const blue = i > 0;
    if (c.type === 'FRAME') return; // done on an earlier run
    resultCard(c, blue ? BOAT_BLUE : BOAT_RED, blue ? 'blue sail (adjusted)' : 'red sail');
    report.results++;
  });
  for (const th of screen.findAll(n => n.type === 'FRAME' && n.name === 'cw3-hthumb')) {
    if (th.findChild(n => n.name.startsWith('boat-wooden-sailing-vessel'))) continue;
    for (const ch of [...th.children]) ch.remove();
    const art = figma.createRectangle();
    art.name = 'boat-wooden-sailing-vessel · blue sail';
    art.resize(th.width * 0.9, th.height * 0.9);
    art.fills = [{ type: 'IMAGE', imageHash: BOAT_BLUE, scaleMode: 'FIT' }];
    th.appendChild(art); art.x = th.width * 0.05; art.y = th.height * 0.05;
    report.thumbs++;
  }
}
for (const n of page.children.filter(n => /^boat-(red|blue)/.test(n.name))) n.remove();
print(report);
