// "ASCIIA BAY" logo v3: art-directed lettering. Every letter is placed by hand (scale, tilt, lift, gap),
// two motifs live inside the letter shapes: the first I is a palm (stem + leaf crown) and the B's lower
// counter is a four-point star. One shared white sticker outline, fine paper grain, transparent ground.
// Run: node make-logo-v3.cjs <TitanOne.ttf> [outdir] [--mono]   (needs opentype.js)
const fs = require('fs'), path = require('path');
const opentype = require(require.resolve('opentype.js', { paths: [process.cwd(), __dirname] }));
const font = opentype.parse(fs.readFileSync(process.argv[2]).buffer);
const OUT = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : __dirname;
const MONO = process.argv.includes('--mono');
const f = (v) => (+(+v).toFixed(1)).toString();
const S = 200; // base cap size

// palette: warm cream, peach-orange, buttery yellow, sage
const C = { peach: ['#ffc08f', '#f3925a'], peachD: '#d8743f', butter: ['#ffe39a', '#f6bf55'], butterD: '#d39a3a', sage: '#9dbb7c', sageD: '#7a9a5c', cream: '#fff6e4' };

// hand placement: [char, scale, rotation°, lift (× S, up is negative), gap before (× S)]
// deliberate rhythm: the big A leans in, S tucks close, C sits low, the palm-I stands tall after a wide gap,
// the second I ducks, the last A leans out. BAY sits right, nesting under the gap of ASCIIA.
const ROW1 = [['A', 1.3, -9, .02, 0], ['S', .92, 7, .1, -.06], ['C', 1.0, -4, .03, .015], ['PALM', 1.16, 4, -.1, .14], ['I', .94, -8, .08, .1], ['A', 1.1, 9, -.01, .035]];
const ROW2 = [['B', 1.22, -6, 0, 0], ['A', .9, 9, .13, -.07], ['Y', 1.12, -5, -.05, .1]];
const ROW2_X = .96, ROW2_Y = 1.04; // where BAY starts (× S) relative to ASCIIA's left / baseline

const glyph = (ch, size) => { const p = font.getPath(ch, 0, 0, size); const bb = p.getBoundingBox(); return { d: p.toPathData(2), bb, w: bb.x2 - bb.x1, h: bb.y2 - bb.y1, p }; };

// the palm-I: a slightly bent stem with a crown of three leaves, all one silhouette
function palmI(size) {
  const w = size * .3, h = size * .74;
  const stem = `M${f(-w / 2)} 0 L${f(-w / 2 + w * .06)} ${f(-h + w * .5)} Q${f(-w / 2 + w * .1)} ${f(-h)} ${f(w * .06)} ${f(-h)} Q${f(w / 2 + w * .02)} ${f(-h)} ${f(w / 2 - w * .02)} ${f(-h + w * .5)} L${f(w / 2)} 0 Q${f(w / 2)} ${f(w * .34)} 0 ${f(w * .34)} Q${f(-w / 2)} ${f(w * .34)} ${f(-w / 2)} 0Z`;
  const L = size * .42; // leaf length
  // one frond pointing right with a drooping tip; mirrored for the left side
  const frond = `M0 0 C${f(L * .28)} ${f(-L * .26)} ${f(L * .74)} ${f(-L * .24)} ${f(L)} ${f(L * .16)} C${f(L * .7)} ${f(L * .02)} ${f(L * .32)} ${f(L * .12)} 0 0Z`;
  const leaf = (a, s) => { const left = a < -90; const ang = left ? -180 - a : a; return `<path transform="${left ? 'scale(-1 1) ' : ''}rotate(${ang}) scale(${s})" d="${frond}"/>`; };
  const top = -h + w * .1;
  const crown = `<g transform="translate(${f(w * .04)} ${f(top)})">${[[-168, 1.0], [-132, .86], [-48, .9], [-12, 1.04], [-92, .58]].map(([a, s]) => leaf(a, s)).join('')}<circle r="${f(w * .3)}"/></g>`;
  return { stem, crown, w: w + L * 1.2, h: h + L * .7, bb: { x1: -w / 2 - L * .9, y1: -h - L * .55, x2: w / 2 + L * .9, y2: w * .34 } };
}

// split a path into subpaths, so the B's counters can be changed
const subpaths = (d) => d.split(/(?=M)/).filter(Boolean);
const bbox = (d) => { const n = d.match(/-?\d+\.?\d*/g).map(Number); const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1); return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) }; };
const star = (cx, cy, r) => `M${f(cx)} ${f(cy - r)}Q${f(cx + r * .14)} ${f(cy - r * .14)} ${f(cx + r)} ${f(cy)}Q${f(cx + r * .14)} ${f(cy + r * .14)} ${f(cx)} ${f(cy + r)}Q${f(cx - r * .14)} ${f(cy + r * .14)} ${f(cx - r)} ${f(cy)}Q${f(cx - r * .14)} ${f(cy - r * .14)} ${f(cx)} ${f(cy - r)}Z`;

// lay out
const items = [];
function row(spec, x0, base) {
  let x = x0;
  for (const [ch, sc, rot, lift, gap] of spec) {
    x += gap * S;
    if (ch === 'PALM') { const pm = palmI(S * sc); const stemW = S * sc * .3; const cx = x + stemW / 2; items.push({ kind: 'palm', pm, cx, base: base + lift * S, rot, sc }); x += stemW; continue; }
    const g = glyph(ch, S * sc);
    items.push({ kind: 'glyph', ch, g, cx: x + g.w / 2, cy: base + lift * S - g.bb.y2 - g.h / 2 + g.bb.y2, rot, sc, gb: g.bb });
    x += g.w;
  }
  return x;
}
const endTop = row(ROW1, 0, 0);
row(ROW2, ROW2_X * S, ROW2_Y * S);

// build paths (in layout units; translate later)
let shapes = '', shade = '', hl = '';
const rowOf = (it) => (ROW2.some(() => false) ? 0 : 0);
items.forEach((it, i) => {
  const top = i < ROW1.length; const fill = MONO ? '#000' : top ? 'url(#gPeach)' : 'url(#gButter)'; const dkc = MONO ? '#000' : top ? C.peachD : C.butterD;
  if (it.kind === 'palm') {
    const t = `translate(${f(it.cx)} ${f(it.base)}) rotate(${it.rot})`;
    shade += `<g transform="translate(5 7)"><g transform="${t}" fill="${dkc}"><path d="${it.pm.stem}"/></g></g>`;
    shapes += `<g transform="${t}"><path d="${it.pm.stem}" fill="${fill}"/><g fill="${MONO ? '#000' : C.sage}">${it.pm.crown}</g></g>`;
    if (!MONO) shade += `<g transform="translate(4 6)"><g transform="${t}" fill="${C.sageD}">${it.pm.crown}</g></g>`;
    return;
  }
  const g = it.g; const cxl = g.bb.x1 + g.w / 2, cyl = g.bb.y1 + g.h / 2;
  const t = `translate(${f(it.cx)} ${f(it.cy)}) rotate(${it.rot}) translate(${f(-cxl)} ${f(-cyl)})`;
  let d = g.d, extra = '';
  if (it.ch === 'B') {
    // the lower counter becomes a four-point star (negative space)
    const sp = subpaths(g.d).map((s) => ({ s, b: bbox(s) })).sort((a, b) => (b.b.x2 - b.b.x1) * (b.b.y2 - b.b.y1) - (a.b.x2 - a.b.x1) * (a.b.y2 - a.b.y1));
    const outer = sp[0], counters = sp.slice(1).sort((a, b) => a.b.y1 - b.b.y1);
    const low = counters[counters.length - 1].b;
    d = outer.s + counters.slice(0, -1).map((c) => c.s).join('') + star((low.x1 + low.x2) / 2 + 2, (low.y1 + low.y2) / 2, Math.max(low.x2 - low.x1, low.y2 - low.y1) * 1.05);
  }
  shade += `<g transform="translate(5 7)"><path transform="${t}" d="${d}" fill="${dkc}" fill-rule="evenodd"/></g>`;
  shapes += `<path transform="${t}" d="${d}" fill="${fill}" fill-rule="evenodd"/>`;
  if (!MONO) hl += `<path transform="${t}" d="${d}" fill="none" stroke="${C.cream}" stroke-width="5" stroke-opacity=".55" fill-rule="evenodd" clip-path="none" style="mix-blend-mode:screen"/>`;
});

// bounds: generous, then the outline radius
let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
for (const it of items) { const r = it.kind === 'palm' ? it.pm.bb : { x1: -it.g.w / 2, x2: it.g.w / 2, y1: -it.g.h / 2, y2: it.g.h / 2 }; const cx = it.kind === 'palm' ? it.cx : it.cx, cy = it.kind === 'palm' ? it.base : it.cy; x1 = Math.min(x1, cx + r.x1); x2 = Math.max(x2, cx + r.x2); y1 = Math.min(y1, cy + r.y1); y2 = Math.max(y2, cy + r.y2); }
const PAD = 46, W = Math.ceil(x2 - x1 + PAD * 2), H = Math.ceil(y2 - y1 + PAD * 2), TX = PAD - x1, TY = PAD - y1;
const OUTLINE = 17;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <!-- ASCIIA BAY · logo v3. Letters: Titan One (SIL OFL) as paths, placed and reshaped by hand; palm-I and star counter in the B are part of the letter shapes. -->
  <defs>
    <linearGradient id="gPeach" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.peach[0]}"/><stop offset="1" stop-color="${C.peach[1]}"/></linearGradient>
    <linearGradient id="gButter" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.butter[0]}"/><stop offset="1" stop-color="${C.butter[1]}"/></linearGradient>
    <filter id="sticker" x="-10%" y="-10%" width="120%" height="125%"><feMorphology in="SourceAlpha" operator="dilate" radius="${OUTLINE}" result="d"/><feGaussianBlur in="d" stdDeviation="2.2" result="db"/><feComponentTransfer in="db" result="ds"><feFuncA type="linear" slope="6" intercept="-2.5"/></feComponentTransfer><feFlood flood-color="#fffdf8"/><feComposite operator="in" in2="ds" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".95" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 .18  0 0 0 1.6 -.75"/><feComposite operator="in" in2="SourceGraphic"/></filter>
  </defs>
  <g transform="translate(${f(TX)} ${f(TY)})">
    <g filter="url(#sticker)">${shade}${shapes}</g>
    ${MONO ? '' : `<g filter="url(#grain)" opacity=".5">${shapes}</g>`}
  </g>
</svg>
`;
fs.writeFileSync(path.join(OUT, MONO ? 'asciia-bay-logo-v3-silhouette.svg' : 'asciia-bay-logo-v3.svg'), svg);
console.log('written', W, H);
