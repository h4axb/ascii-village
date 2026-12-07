// ASCIIA BAY → Figma, Page 9 · rebuild crafting A + B from the real game ("a pirate ship")
// (run in Scripter, on Page 9). Needs the two uploaded carriers on Page 9 (layers usually named "kPA" /
// "kPB"; found by their content, wherever they sit on the page). They hold the captured screens; the
// script removes them when it is done.
//
// What you get in 01 — Crafting Variant A (Pre) and 02 — Crafting Variant B (Post):
// - A asks size, colour and surprise like the game (Medium · You decide · Yes, surprise me), then the plan.
// - Results: the regular-colour pirate ship (A with its stars surprise), after "make it blue" the blue one.
// - After "There it is. What do you think?": "Adjust the design" is selected (▶).
// - Adjusting: click the input → the prompt "make it blue" is typed → press "Craft it!" (or Enter, or
//   "Adjust it") → the end result. On these screens "Never mind, keep this one." is the selected option.
// - Keeping it: "Into my inventory." → the inventory; closing it → the HUD.
// - Player bubbles: ear mirrored at the right edge, green name tag tilted 3.5°.
// - World background: the meadow by the pond; prototype flows "Crafting · Variant A (Pre)" / "… B (Post)".

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const report = { built: 0, cards: 0, thumbs: 0, markers: 0, ears: 0, tags: 0, links: 0, keys: 0, timers: 0, scroll: 0, missing: [] };

// ---------- 1 · build from the carriers ----------
// the carriers are uploaded SVGs: a frame with one long text that starts with "CARRIER:"
const carrierTexts = page.findAll(n => n.type === 'TEXT' && n.characters.startsWith('CARRIER:'));
const SECS = ['01 — Crafting Variant A (Pre)', '02 — Crafting Variant B (Post)'];
const bySection = {};
for (const t of carrierTexts) {
  let data;
  try { data = JSON.parse(decodeURIComponent(escape(atob(t.characters.slice(8))))); } catch (e) { continue; }
  const sec = data.payload && data.payload.screens && data.payload.screens[0] && data.payload.screens[0].sec;
  if (!SECS.includes(sec)) continue;
  let holder = t; while (holder.parent && holder.parent.type !== 'PAGE' && holder.parent.type !== 'SECTION') holder = holder.parent;
  if (!bySection[sec]) bySection[sec] = { data, holders: [] };
  bySection[sec].holders.push(holder);
}
const missingSecs = SECS.filter(s => !bySection[s]);
if (missingSecs.length) throw new Error('Carrier missing for: ' + missingSecs.join(', ') + ' — found ' + carrierTexts.length + ' carrier text(s) on this page.');
for (const s of page.children.filter(n => n.type === 'SECTION' && SECS.includes(n.name))) {
  for (const c of [...s.children]) c.remove(); // the old A/B screens and their captions
}
let BUILD = null;
for (const sec of SECS) {
  const { data, holders } = bySection[sec];
  if (!BUILD) BUILD = new Function('figma', data.src + '\nreturn BUILD;')(figma);
  const res = await BUILD(data.payload);
  report.built += res.results.length;
  for (const h of holders) if (!h.removed) h.remove();
}
// other carrier copies left on the page
for (const t of page.findAll(n => n.type === 'TEXT' && n.characters.startsWith('CARRIER:'))) {
  let holder = t; while (holder.parent && holder.parent.type !== 'PAGE' && holder.parent.type !== 'SECTION') holder = holder.parent;
  if (holder.parent && holder.parent.type === 'PAGE') holder.remove();
}

// ---------- helpers ----------
const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const tr = { type: 'DISSOLVE', easing: { type: 'EASE_OUT' }, duration: 0.2 };
const nav = (dest) => ({ type: 'NODE', destinationId: dest, navigation: 'NAVIGATE', transition: tr, preserveScrollPosition: false });
async function setReactions(node, reactions) {
  if (typeof node.setReactionsAsync === 'function') await node.setReactionsAsync(reactions);
  else node.reactions = reactions;
}
const sections = page.children.filter(n => n.type === 'SECTION' && SECS.includes(n.name));
const screens = sections.flatMap(s => s.children.filter(c => c.type === 'FRAME' && /^[AB]\d/.test(c.name)));
const S = (code) => screens.find(f => f.name.startsWith(code + ' ')) || null;

// ---------- 2 · world background (meadow) ----------
const MEADOW = 'c0ae14e777b9ea0df4a29e5426c079405cf95bc9';
for (const f of screens) {
  for (const bd of f.findAll(n => n.type === 'RECTANGLE' && n.name === 'game world (backdrop)')) bd.fills = [{ type: 'IMAGE', imageHash: MEADOW, scaleMode: 'FILL' }];
  for (const pop of f.findAll(n => n.type === 'FRAME' && n.name === 'fpop')) pop.visible = false;
}

// ---------- 3 · result images ----------
const IMG = {
  aFirst: ['9938c121d6bee8b7d69b525b96147a4dace115fc', 'pirate ship · regular colours, stars surprise'],
  aBlue: ['c7279353baded1121b7b58e15fa9969dbc4ce197', 'pirate ship · blue, stars surprise (variante-a-sterne)'],
  bFirst: ['661fbd3a223300a2b6c9e38a0c26dd72ab3df1d7', 'pirate ship · regular colours (variante-b-standard)'],
  bBlue: ['3b66910c5626b18a8ca75d095af34a198d52a648', 'pirate ship · blue (variante-a-clarify)'],
};
function card(target, [hash, label]) {
  const parent = target.parent, i = parent.children.indexOf(target);
  const f = figma.createFrame(); f.resize(target.width, target.height);
  parent.insertChild(i, f); f.x = target.x; f.y = target.y; target.remove();
  f.name = 'craft result · ' + label;
  f.fills = [{ type: 'SOLID', color: hex('#fffdf8') }];
  f.strokes = [{ type: 'SOLID', color: hex('#f3ddd5') }]; f.strokeWeight = 2; f.strokeAlign = 'INSIDE';
  f.cornerRadius = 14; f.clipsContent = true;
  const art = figma.createRectangle(); art.name = label;
  art.resize(f.width - 16, f.height - 16);
  art.fills = [{ type: 'IMAGE', imageHash: hash, scaleMode: 'FIT' }];
  f.appendChild(art); art.x = 8; art.y = 8;
}
for (const f of screens) {
  const isA = f.name.startsWith('A');
  const cards = f.findAll(n => n.type === 'RECTANGLE' && /^img\/.*cw3-art/.test(n.name));
  cards.forEach((c, i) => { card(c, isA ? (i ? IMG.aBlue : IMG.aFirst) : (i ? IMG.bBlue : IMG.bFirst)); report.cards++; });
  for (const th of f.findAll(n => n.type === 'FRAME' && n.name === 'cw3-hthumb')) {
    for (const ch of [...th.children]) ch.remove();
    const [hash, label] = isA ? IMG.aBlue : IMG.bBlue;
    const art = figma.createRectangle(); art.name = label;
    art.resize(th.width * 0.92, th.height * 0.92);
    art.fills = [{ type: 'IMAGE', imageHash: hash, scaleMode: 'FIT' }];
    th.appendChild(art); art.x = th.width * 0.04; art.y = th.height * 0.04;
    report.thumbs++;
  }
}

// ---------- 4 · texts ----------
for (const f of screens) {
  for (const t of f.findAll(n => n.type === 'TEXT' && /^Pirate ship, but /.test(n.characters))) {
    for (const font of t.getRangeAllFontNames(0, t.characters.length)) await figma.loadFontAsync(font);
    t.characters = 'Pirate ship'; t.name = 'Pirate ship';
  }
}

// ---------- 5 · ▶ next to the selected option ----------
const YELLOW = hex('#ffda6e');
const isYellow = (o) => Array.isArray(o.fills) && o.fills.some(p => p.type === 'SOLID' && Math.abs(p.color.r - YELLOW.r) < 0.02 && Math.abs(p.color.g - YELLOW.g) < 0.03 && Math.abs(p.color.b - YELLOW.b) < 0.04);
for (const f of screens) {
  for (const list of f.findAll(n => n.type === 'FRAME' && /^ds-options/.test(n.name))) {
    const sel = list.children.find(c => c.type === 'FRAME' && /^btn · /.test(c.name) && isYellow(c));
    if (!sel) continue;
    for (const m of list.children.filter(c => c.name === 'sel marker ▶')) m.remove();
    const m = figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="12" height="16" viewBox="0 0 12 16"><path d="M0 0L12 8L0 16Z" fill="#ffffff"/></svg>');
    m.name = 'sel marker ▶'; list.appendChild(m);
    m.x = sel.x - 24; m.y = sel.y + sel.height / 2 - 8; list.clipsContent = false;
    report.markers++;
  }
}

// ---------- 6 · "Craft it!" active on the typed adjustment (you press it to get the end result) ----------
{
  const ref = S('A07') && S('A07').findAll(n => n.type === 'FRAME' && n.name === 'btn · Craft it!').pop();
  for (const code of ['A13', 'B14']) {
    const b = S(code) && S(code).findAll(n => n.type === 'FRAME' && n.name === 'btn · Craft it!').pop();
    if (!ref || !b) { report.missing.push(code + ' craft button'); continue; }
    b.fills = JSON.parse(JSON.stringify(ref.fills)); b.effects = JSON.parse(JSON.stringify(ref.effects)); b.opacity = ref.opacity;
    const rt = ref.findAll(n => n.type === 'TEXT')[0];
    for (const t of b.findAll(n => n.type === 'TEXT')) if (rt) t.fills = JSON.parse(JSON.stringify(rt.fills));
  }
}

// ---------- 7 · player bubbles: ear + tag from the CSS ----------
{
  const PHI = -3.5 * Math.PI / 180, C = Math.cos(PHI), SN = Math.sin(PHI);
  for (const msg of sections.flatMap(s => s.findAll(n => n.type === 'FRAME' && n.name === 'ds-msg.right'))) {
    for (const b of msg.findAll(n => n.type === 'FRAME' && n.name === 'ds-bubble')) {
      const bw = b.width; b.clipsContent = false;
      const ear = b.findChild(n => n.name === 'ds-bubble-ear');
      if (ear) { ear.relativeTransform = [[-1, 0, bw], [0, 1, -10.8]]; report.ears++; }
      const tag = b.findChild(n => n.name === 'ds-bubble-tag');
      if (tag) {
        const w = tag.width, h = tag.height, cx = bw - 22 - w / 2, cy = -17 + h / 2;
        tag.relativeTransform = [[C, SN, cx - (C * w / 2 + SN * h / 2)], [-SN, C, cy - (-SN * w / 2 + C * h / 2)]];
        report.tags++;
      }
    }
  }
}

// ---------- 8 · prototype ----------
const HUD = '316:7722', INVENTORY = ['316:8776', '316:8944', '316:9112'];
const LETTERS = Array.from({ length: 26 }, (_, i) => 65 + i), ENTER = [13];
async function click(code, pick, to) {
  const f = S(code), dest = typeof to === 'string' && /^\d+:\d+$/.test(to) ? to : (S(to) && S(to).id);
  if (!f || !dest) { report.missing.push(code + '→' + to); return; }
  const test = typeof pick === 'function' ? pick : (n) => pick.test(n.name);
  const node = f.findAll(n => (n.type === 'FRAME' || n.type === 'INSTANCE') && test(n)).pop();
  if (!node) { report.missing.push(code + ' ' + String(pick).slice(0, 40)); return; }
  const keep = (node.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'ON_CLICK');
  await setReactions(node, [...keep, { trigger: { type: 'ON_CLICK' }, actions: [nav(dest)] }]);
  report.links++;
}
async function key(code, codes, to) {
  const f = S(code), d = S(to);
  if (!f || !d) { report.missing.push(code + ' key→' + to); return; }
  await setReactions(f, [...(f.reactions || []), { trigger: { type: 'ON_KEY_DOWN', device: 'KEYBOARD', keyCodes: codes }, actions: [nav(d.id)] }]);
  report.keys++;
}
const TIMED = new Set();
async function after(code, to, s) {
  const f = S(code), d = S(to);
  if (!f || !d) { report.missing.push(code + ' ⏱' + to); return; }
  TIMED.add(code);
  await setReactions(f, [...(f.reactions || []).filter(r => !r.trigger || r.trigger.type !== 'AFTER_TIMEOUT'), { trigger: { type: 'AFTER_TIMEOUT', timeout: s }, actions: [nav(d.id)] }]);
  report.timers++;
}
const PROMPT = /cw3-prompt$|^cw3-input$/;
const row = (n) => n.type === 'FRAME' && !!n.children && n.children.some(c => c.name === 'cw3-hrow-text');

// A · Pre
await click('A01', /^btn · show chat history/, 'A02'); await click('A02', /^btn · hide chat history/, 'A01');
await click('A01', PROMPT, 'A03'); await key('A01', LETTERS, 'A03');
await click('A03', /^btn · Craft it!/, 'A04'); await key('A03', ENTER, 'A04');
for (const a of ['Small', 'Medium', 'Large', '✦ You decide']) await click('A04', new RegExp('^btn · ' + a + '$'), 'A05');
for (const a of ['Red', 'Orange', 'Yellow', 'Green', 'Sky blue', 'Blue', 'Purple', 'Pink', 'Black', 'White', '✦ You decide']) await click('A05', new RegExp('^btn · ' + a + '$'), 'A06');
for (const a of ['Yes, surprise me', 'Keep it classic', '✦ You decide']) await click('A06', new RegExp('^btn · ' + a + '$'), 'A07');
await click('A07', /^btn · Craft it!/, 'A08'); await key('A07', ENTER, 'A08');
await after('A08', 'A09', 1.5); await after('A09', 'A10', 2.5);
await click('A10', /^btn · Adjust the design/, 'A12');
await click('A10', /^btn · Into my inventory/, 'A16'); await click('A10', /^btn · Equip it/, HUD);
await click('A10', /^btn · close$/, 'A11'); await click('A11', /^btn · Stay$/, 'A10'); await click('A11', /^btn · Leave$/, HUD);
await click('A12', PROMPT, 'A13'); await key('A12', LETTERS, 'A13');
await click('A12', /^btn · Never mind/, 'A10');
await click('A13', /^btn · Craft it!/, 'A14'); await key('A13', ENTER, 'A14');
await click('A13', /^btn · Adjust it \(/, 'A14'); await click('A13', /^btn · Never mind/, 'A10');
await after('A14', 'A15', 2.5);
await click('A15', /^btn · Into my inventory/, INVENTORY[0]); await click('A15', /^btn · Equip it/, HUD);
await click('A16', /^btn · Leave the workshop/, HUD);
await click('A17', row, 'A18'); await click('A18', /^btn · back to the current chat/, 'A17');
// B · Post
await click('B01', /^btn · show chat history/, 'B02'); await click('B02', /^btn · hide chat history/, 'B01');
await click('B01', PROMPT, 'B03'); await key('B01', LETTERS, 'B03');
await click('B03', /^btn · Craft it!/, 'B04'); await key('B03', ENTER, 'B04');
await after('B04', 'B05', 1.5); await after('B05', 'B06', 2.5);
await click('B06', /^btn · Adjust the design/, 'B13');
await click('B06', /^btn · Tune future crafts/, 'B08');
await click('B06', /^btn · Into my inventory/, 'B17'); await click('B06', /^btn · Equip it/, HUD);
await click('B06', /^btn · close$/, 'B07'); await click('B07', /^btn · Stay$/, 'B06'); await click('B07', /^btn · Leave$/, HUD);
await click('B08', /^btn · (Draws|The usual)/, 'B09'); await click('B08', /^btn · Skip this question/, 'B09');
await click('B09', /^btn · (Less|The usual|More) /, 'B10'); await click('B09', /^btn · Skip this question/, 'B10');
await click('B10', /^btn · Used /, 'B11');
await click('B11', /^btn · Back to the workshop/, 'B12');
await click('B12', /^btn · Adjust it with these/, 'B13'); await click('B12', /^btn · Into my inventory/, 'B17');
await click('B13', PROMPT, 'B14'); await key('B13', LETTERS, 'B14');
await click('B13', /^btn · Never mind/, 'B06');
await click('B14', /^btn · Craft it!/, 'B15'); await key('B14', ENTER, 'B15');
await click('B14', /^btn · Adjust it \(/, 'B15'); await click('B14', /^btn · Never mind/, 'B06');
await after('B15', 'B16', 2.5);
await click('B16', /^btn · Into my inventory/, INVENTORY[0]); await click('B16', /^btn · Equip it/, HUD);
await click('B17', /^btn · Leave the workshop/, HUD);
await click('B18', row, 'B19'); await click('B19', /^btn · back to the current chat/, 'B18');
// every other close / back → HUD
for (const f of screens) {
  for (const b of f.findAll(n => n.type === 'FRAME' && /^btn · (close|back)$/.test(n.name))) {
    if ((b.reactions || []).some(r => r.trigger && r.trigger.type === 'ON_CLICK')) continue;
    await setReactions(b, [{ trigger: { type: 'ON_CLICK' }, actions: [nav(HUD)] }]); report.links++;
  }
}
// inventory: close → HUD; tokens → the workshops (2nd token: next session with history)
for (const id of INVENTORY) {
  const inv = await figma.getNodeByIdAsync(id);
  if (!inv || inv.type !== 'FRAME') { report.missing.push(id + ' inventory'); continue; }
  for (const b of inv.findAll(n => n.type === 'FRAME' && /^btn · (close|back)$/.test(n.name))) await setReactions(b, [{ trigger: { type: 'ON_CLICK' }, actions: [nav(HUD)] }]);
  const tokens = inv.findAll(n => n.type === 'FRAME' && /^btn · .*TOKEN/.test(n.name));
  const dest = ['A01', 'A17', 'A01', 'B01', 'B18', 'B01'];
  for (let i = 0; i < tokens.length && i < 6; i++) await setReactions(tokens[i], [{ trigger: { type: 'ON_CLICK' }, actions: [nav(S(dest[i]).id)] }]);
}
// flows
{
  const flows = [['Crafting · Variant A (Pre)', S('A01')], ['Crafting · Variant B (Post)', S('B01')]].filter(x => x[1]);
  const rest = [];
  for (const fp of page.flowStartingPoints || []) {
    if (flows.some(x => x[0] === fp.name)) continue;
    if (await figma.getNodeByIdAsync(fp.nodeId)) rest.push(fp);
  }
  // one flow per screen: Figma refuses two flows that start on the same frame
  const seen = new Set(), list = [];
  for (const fp of [...flows.map(([name, n]) => ({ name, nodeId: n.id })), ...rest]) {
    if (seen.has(fp.nodeId)) continue; seen.add(fp.nodeId); list.push(fp);
  }
  page.flowStartingPoints = list;
}

// ---------- 9 · scrollable chat (screens that don't move on by themselves) ----------
for (const f of screens) {
  if (TIMED.has(f.name.slice(0, 3).trim())) continue;
  const chat = f.findOne(n => n.type === 'FRAME' && n.name === 'cw3-chat');
  if (!chat || !chat.children.length) continue;
  const minY = Math.min(...chat.children.map(c => c.y));
  const d = minY < 0 ? -minY : 0;
  for (const c of chat.children) c.y += d;
  chat.clipsContent = true; chat.overflowDirection = 'VERTICAL';
  if (d > 0) {
    const anchor = figma.createRectangle(); anchor.name = 'scroll anchor (captured view)';
    anchor.resize(1, 1); anchor.fills = []; anchor.opacity = 0;
    chat.appendChild(anchor); anchor.x = 0; anchor.y = d;
    await setReactions(f, [...(f.reactions || []), { trigger: { type: 'AFTER_TIMEOUT', timeout: 0.01 },
      actions: [{ type: 'NODE', destinationId: anchor.id, navigation: 'SCROLL_TO', transition: null, preserveScrollPosition: false }] }]);
  }
  report.scroll++;
}

// leftover upload helper layers
for (const n of page.children.filter(n => /^(res-[ab]-|[0-9a-f]{12}(\.png)?$)/.test(n.name))) n.remove();
print(report);
