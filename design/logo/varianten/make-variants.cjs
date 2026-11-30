// 20 very different "ASCIIA BAY" title designs (shape, colour, font, details).
// Run: node make-variants.cjs <fontdir> [outdir]   (needs opentype.js; fonts: Google Fonts, SIL OFL, see FONTS)
// Each design is one entry in DESIGNS; the engine below lays out the letters, outlines, fills and decorations.
const fs = require('fs'), path = require('path');
const opentype = require(require.resolve('opentype.js', { paths: [process.cwd(), __dirname] }));
const FD = process.argv[2], OUT = process.argv[3] || __dirname;
const fonts = {};
const font = (n) => (fonts[n] ??= opentype.parse(fs.readFileSync(path.join(FD, n + '.ttf')).buffer));
const f = (v) => (+(+v).toFixed(1)).toString();
// a seeded random, so every run gives the same tilts
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const W = 900, H = 560;

// ---------- decorations (x, y in canvas units) ----------
const D = {
  flower: (x, y, r, c = '#f08a3c', m = '#e2412c') => { let s = ''; for (let i = 0; i < 5; i++) { const a = (i * 72 - 90) * Math.PI / 180; s += `<circle cx="${f(x + Math.cos(a) * r * .6)}" cy="${f(y + Math.sin(a) * r * .6)}" r="${f(r * .52)}" fill="${c}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="${f(r * .38)}" fill="${m}"/>`; },
  star: (x, y, r, c = '#f4c84a', rot = 0) => { let p = ''; for (let i = 0; i < 10; i++) { const a = (rot + i * 36 - 90) * Math.PI / 180, rr = i % 2 ? r * .48 : r; p += (i ? 'L' : 'M') + f(x + Math.cos(a) * rr) + ' ' + f(y + Math.sin(a) * rr); } return `<path d="${p}Z" fill="${c}" stroke="${c}" stroke-width="${f(r * .25)}" stroke-linejoin="round"/>`; },
  sparkle: (x, y, r, c = '#fff') => `<path d="M${x} ${y - r}Q${f(x + r * .16)} ${f(y - r * .16)} ${x + r} ${y}Q${f(x + r * .16)} ${f(y + r * .16)} ${x} ${y + r}Q${f(x - r * .16)} ${f(y + r * .16)} ${x - r} ${y}Q${f(x - r * .16)} ${f(y - r * .16)} ${x} ${y - r}Z" fill="${c}"/>`,
  sprout: (x, y, s, c = '#7cc35a') => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><path d="M0 0 V-22" stroke="#5a9a3e" stroke-width="5" stroke-linecap="round"/><path d="M0 -18 C-24 -34 -34 -14 -30 -8 C-18 -6 -6 -10 0 -18Z" fill="${c}"/><path d="M0 -20 C20 -40 34 -22 30 -14 C18 -10 6 -12 0 -20Z" fill="${c}"/></g>`,
  ladybug: (x, y, s) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><circle cx="0" cy="-2" r="7" fill="#3a2a2a"/><ellipse cx="0" cy="10" rx="13" ry="12" fill="#e23b35"/><path d="M0 -1V22" stroke="#3a2a2a" stroke-width="2"/><circle cx="-6" cy="8" r="2.6" fill="#3a2a2a"/><circle cx="6" cy="13" r="2.6" fill="#3a2a2a"/><circle cx="5" cy="4" r="2" fill="#3a2a2a"/></g>`,
  hammer: (x, y, s, rot = -14) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s})"><path d="M-32 -14 L32 -14 Q60 220 40 290 Q0 330 -40 290 Q-60 220 -32 -14Z" fill="#ff7a1f"/><rect x="-36" y="-16" width="72" height="12" fill="#17605c"/><path d="M-130 -40Q-130 -80 -95 -80L-40 -80Q-20 -95 10 -80L60 -80Q150 -80 200 0Q215 30 190 30Q150 -15 60 -10L40 -10Q10 20 -40 -10L-95 -10Q-130 -10 -130 -40Z" fill="#1f7f7a"/><ellipse cx="-118" cy="-45" rx="20" ry="34" fill="#fff3e2"/>${[-66, -50, -34, -18].map((yy) => [-126, -112].map((xx) => `<circle cx="${xx}" cy="${yy}" r="3.4" fill="#ffa42f"/>`).join('')).join('')}</g>`,
  coin: (x, y, r) => `<circle cx="${x}" cy="${f(y + r * .14)}" r="${r}" fill="#d98e22"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f7c74f"/><circle cx="${x}" cy="${y}" r="${f(r * .76)}" fill="#ffe27a"/><g stroke="#fff3c8" stroke-width="${f(r * .14)}" stroke-linecap="round"><path d="M${x} ${f(y - r * .42)}V${f(y + r * .42)}"/><path d="M${f(x - r * .36)} ${f(y - r * .21)}L${f(x + r * .36)} ${f(y + r * .21)}"/><path d="M${f(x - r * .36)} ${f(y + r * .21)}L${f(x + r * .36)} ${f(y - r * .21)}"/></g>`,
  ascii: (x, y, ch, size, c, rot = 0) => `<text x="${f(x)}" y="${f(y)}" font-family="'Courier New',monospace" font-weight="700" font-size="${size}" fill="${c}" text-anchor="middle" transform="rotate(${rot} ${f(x)} ${f(y)})">${ch.replace('&', '&amp;').replace('<', '&lt;')}</text>`,
  bubble: (x, y, r, c = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${f(r * .22)}"/><circle cx="${f(x - r * .35)}" cy="${f(y - r * .35)}" r="${f(r * .18)}" fill="${c}"/>`,
  rays: (x, y, len, c, w = 9, a0 = -70, n = 3, step = 35) => { let s = `<g stroke="${c}" stroke-width="${w}" stroke-linecap="round">`; for (let i = 0; i < n; i++) { const a = (a0 + i * step) * Math.PI / 180; s += `<path d="M${f(x + Math.cos(a) * len * .35)} ${f(y + Math.sin(a) * len * .35)}L${f(x + Math.cos(a) * len)} ${f(y + Math.sin(a) * len)}"/>`; } return s + '</g>'; },
  wave: (x, y, w, c, sw = 8) => { let p = `M${x} ${y}`; for (let i = 0; i < w / 40; i++) p += ` q10 -14 20 0 t20 0`; return `<path d="${p}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"/>`; },
  leaf: (x, y, s, rot, c = '#5fae4c') => `<path transform="translate(${f(x)} ${f(y)}) rotate(${rot}) scale(${s})" d="M0 0C10 -24 34 -28 46 -22C40 -6 22 8 0 0Z" fill="${c}"/>`,
  heart: (x, y, s, c) => `<path transform="translate(${f(x)} ${f(y)}) scale(${s})" d="M0 6C-14 -6 -10 -18 0 -10C10 -18 14 -6 0 6Z" fill="${c}"/>`,
  nail: (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#8a6a44"/><circle cx="${x - 1.5}" cy="${y - 1.5}" r="2" fill="#c9a77a"/>`,
  palm: (x, y, s) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><path d="M0 0 C6 -40 4 -80 14 -110" stroke="#9a6b3f" stroke-width="10" fill="none" stroke-linecap="round"/>${[-150, -110, -60, -20, 20].map((a) => `<path transform="translate(14 -110) rotate(${a})" d="M0 0C20 -14 46 -12 62 0C42 -2 20 4 0 0Z" fill="#4aa564"/>`).join('')}</g>`,
};

// ---------- the 20 designs ----------
// rows: [[text, colourIndexStart]], layout: 'two' | 'one' | 'arc' | 'stack'
const P = { apple: ['#d8343a', '#e94a3f'], green: ['#62b84f', '#4c9e3e'] };
const DESIGNS = [
  { name: 'Apfel-Sticker', note: 'Lilita One · Rot/Grün · Glanzpunkte, Spiralen, Blumen · weiß + blau', font: 'LilitaOne', size: 190, layout: 'two', upper: true, tilt: 7, gap: 10,
    rowColors: ['#d8343a', '#5fb44c'], shine: true, spiral: { every: 3, c: '#f2c13d' }, outline: [['#ffffff', 16], ['#5b93c7', 26]],
    deco: (b) => D.flower(b.x - 14, b.y + 30, 18) + D.star(b.x + b.w * .45, b.y + b.h * .42, 14) + D.sprout(b.x + b.w * .38, b.y + 14, 1.1) + D.ladybug(b.x + b.w - 50, b.y + 4, 1) + D.flower(b.x + b.w + 6, b.y + b.h * .72, 16) + D.star(b.x + 24, b.y + b.h - 10, 13) + D.hammer(b.x + 70, b.y + b.h * .78, .3, -30) },
  { name: 'Kantig schräg', note: 'Dela Gothic · Koralle/Petrol · Kontur pro Buchstabe mit Spitzen', font: 'DelaGothicOne', size: 150, layout: 'two', upper: true, tilt: 9, gap: 34,
    rowColors: [['#ff6b5a', '#ff9a5a'], ['#2a9d8f', '#4cc3b1']], perLetterOutline: ['#ffffff', 18, 'miter'], bg: 'none',
    deco: (b) => D.sparkle(b.x - 10, b.y + 10, 22, '#ffb703') + D.sparkle(b.x + b.w + 10, b.y + b.h - 20, 18, '#ff6b5a') + D.rays(b.x + b.w - 20, b.y + b.h * .55, 70, '#ffb703', 9, -40) },
  { name: 'Pixel-ASCII', note: 'Press Start 2P · Grün/Cyan · Pixel-Treppe, ASCII-Zeichen', font: 'PressStart2P', size: 72, layout: 'two', upper: true, tilt: 0, gap: 8,
    rowColors: ['#7bd88f', '#5bc0eb'], pixelShadow: '#1f3a2c', outline: [['#1f3a2c', 7]], crisp: true,
    deco: (b) => ['@', '#', '*', '~', '%', '&', '+', '$'].map((c, i) => D.ascii(b.x - 30 + (i % 4) * (b.w + 60) / 3, i < 4 ? b.y - 18 : b.y + b.h + 44, c, 30, ['#7bd88f', '#5bc0eb', '#f4c84a', '#ff7aa2'][i % 4])).join('') },
  { name: 'Kaugummi', note: 'Chewy · Pastell je Buchstabe · Blasen · weiß + rosa', font: 'Chewy', size: 200, layout: 'two', upper: false, tilt: 8, gap: 6,
    letterColors: ['#ff8fb1', '#8ec5ff', '#ffd36e', '#a8e6a1', '#c9a7ff', '#ff9e7a'], outline: [['#ffffff', 14], ['#ff8fb1', 24]], shine: true,
    deco: (b) => D.bubble(b.x - 20, b.y + 40, 20, '#8ec5ff') + D.bubble(b.x + b.w + 14, b.y + 30, 14, '#ff8fb1') + D.bubble(b.x + b.w * .8, b.y + b.h + 8, 18, '#c9a7ff') + D.heart(b.x + 30, b.y + b.h + 4, 1.6, '#ff8fb1') },
  { name: 'Retro 70er', note: 'Shrikhand · Bogen · Streifen-Schatten in Orange/Gelb/Braun · Sonne', font: 'Shrikhand', size: 120, layout: 'arc', arc: 520, upper: false, tilt: 0, gap: 2,
    rowColors: ['#f9e3b4', '#f9e3b4'], extrude: [['#f2a93b', 5], ['#e0662f', 10], ['#7a3b1e', 15]], outline: [['#7a3b1e', 5]],
    bgShape: (b) => `<circle cx="${b.x + b.w / 2}" cy="${b.y + b.h + 40}" r="${b.w * .32}" fill="#f6c453"/>` + [0, 1, 2].map((i) => `<rect x="${b.x + b.w * .18}" y="${b.y + b.h + 10 + i * 22}" width="${b.w * .64}" height="10" fill="#fdf3e1"/>`).join('') },
  { name: 'Holzschild', note: 'Rammetto One · Brett mit Nägeln · Creme-Schrift · Hammer', font: 'RammettoOne', size: 120, layout: 'two', upper: true, tilt: 2, gap: 6,
    rowColors: ['#fff3dc', '#fff3dc'], outline: [['#5b3a22', 8]], extrude: [['#5b3a22', 6]],
    bgShape: (b) => `<rect x="${b.x - 50}" y="${b.y - 40}" width="${b.w + 100}" height="${b.h + 80}" rx="18" fill="#b9814d"/>${[0, 1, 2, 3].map((i) => `<rect x="${b.x - 50}" y="${b.y - 40 + i * (b.h + 80) / 4}" width="${b.w + 100}" height="${(b.h + 80) / 4 - 4}" rx="10" fill="${i % 2 ? '#a8723f' : '#c08a55'}"/>`).join('')}` + D.nail(b.x - 30, b.y - 20) + D.nail(b.x + b.w + 30, b.y - 20) + D.nail(b.x - 30, b.y + b.h + 20) + D.nail(b.x + b.w + 30, b.y + b.h + 20),
    deco: (b) => D.hammer(b.x + b.w + 40, b.y + b.h * .25, .34, 24) },
  { name: 'Meeresbucht', note: 'Baloo 2 · Blau-Verlauf mit Wellen · weiß + Navy · Palme', font: 'Baloo2', size: 200, layout: 'two', upper: true, tilt: 4, gap: 4,
    rowColors: [['#5ec8f2', '#2a7fd4'], ['#2a7fd4', '#1d4f9c']], waves: '#ffffff', outline: [['#ffffff', 14], ['#163a6b', 22]],
    deco: (b) => D.palm(b.x + b.w + 20, b.y + b.h + 10, .7) + D.wave(b.x - 30, b.y + b.h + 34, b.w * .6, '#5ec8f2') + D.sparkle(b.x - 8, b.y + 6, 16, '#ffd166') },
  { name: 'Kreidetafel', note: 'Gochi Hand · Kreide auf Tafel · wackelige Linien', font: 'GochiHand', size: 170, layout: 'two', upper: false, tilt: 5, gap: 10,
    rowColors: ['#fffbe8', '#ffd6e0'], chalk: true,
    bgShape: (b) => `<rect x="${b.x - 60}" y="${b.y - 50}" width="${b.w + 120}" height="${b.h + 100}" rx="14" fill="#9a6b3f"/><rect x="${b.x - 46}" y="${b.y - 36}" width="${b.w + 92}" height="${b.h + 72}" rx="8" fill="#2f5a46"/>`,
    deco: (b) => `<g filter="url(#chalk)">${D.star(b.x - 10, b.y + 10, 14, 'none').replace('fill="none"', 'fill="none" ')}${D.rays(b.x + b.w + 6, b.y + 20, 50, '#fffbe8', 4, -80)}${D.heart(b.x + b.w * .2, b.y + b.h + 16, 1.4, '#ffd6e0')}${D.ascii(b.x + b.w - 10, b.y + b.h + 24, '★', 26, '#fff3a8')}</g>` },
  { name: 'Bonbon', note: 'Baloo 2 · Zuckerstangen-Streifen · weiß + kirschrot', font: 'Baloo2', size: 190, layout: 'two', upper: false, tilt: 6, gap: 6,
    rowColors: ['#ff4d6d', '#ff4d6d'], stripes: ['rgba(255,255,255,.5)', 9], outline: [['#ffffff', 10], ['#c9184a', 18]],
    deco: (b) => D.sparkle(b.x - 14, b.y + 20, 20, '#ffb3c1') + D.sparkle(b.x + b.w + 10, b.y + b.h * .6, 14, '#ff4d6d') + D.heart(b.x + b.w * .85, b.y - 4, 2, '#ff4d6d') },
  { name: 'Briefmarke', note: 'Mochiy Pop One · bunte Buchstaben · Etikett mit Zackenrand', font: 'MochiyPopOne', size: 140, layout: 'two', upper: true, tilt: 6, gap: 8,
    letterColors: ['#ef5b4c', '#e7a429', '#2aa39a', '#ef5b4c', '#e7a429', '#2aa39a'], outline: [['#fff8ea', 14]],
    bgShape: (b) => { const x = b.x - 60, y = b.y - 40, w = b.w + 120, h = b.h + 80; let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#f6e3c4" transform="rotate(-3 ${x + w / 2} ${y + h / 2})"/>`; s += `<rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="${h - 24}" rx="8" fill="none" stroke="#e98a7d" stroke-width="4" stroke-dasharray="10 8" transform="rotate(-3 ${x + w / 2} ${y + h / 2})"/>`; return s; },
    deco: (b) => D.flower(b.x + b.w + 30, b.y + b.h * .3, 22, '#ffd36e', '#e7a429') + D.flower(b.x - 30, b.y + b.h - 10, 18, '#8fc9e8', '#fff') + `<circle cx="${b.x + b.w - 20}" cy="${b.y - 6}" r="40" fill="none" stroke="#e98a7d" stroke-width="4" opacity=".7"/>` },
  { name: 'Neon-Nacht', note: 'Bungee · nur Linien mit Leuchten · dunkler Grund', font: 'Bungee', size: 120, layout: 'two', upper: true, tilt: 0, gap: 10,
    neon: ['#ff4fd8', '#3df5ff'],
    bgShape: (b) => `<rect x="${b.x - 60}" y="${b.y - 50}" width="${b.w + 120}" height="${b.h + 100}" rx="28" fill="#1b1430"/>`,
    deco: (b) => `<g filter="url(#glow)">${D.sparkle(b.x - 20, b.y, 14, '#fff36b')}${D.sparkle(b.x + b.w + 16, b.y + b.h, 12, '#3df5ff')}</g>` },
  { name: '3D-Block', note: 'Titan One · Gelb mit tiefer Orange-Extrusion · weiße Kontur', font: 'TitanOne', size: 160, layout: 'two', upper: true, tilt: 5, gap: 8,
    rowColors: [['#ffe066', '#ffc93c'], ['#ffe066', '#ffc93c']], extrude: [['#ff8a00', 4], ['#e06100', 8], ['#c24e00', 12]], outline: [['#ffffff', 14]],
    deco: (b) => D.star(b.x - 18, b.y + 30, 20, '#ffc93c', 12) + D.star(b.x + b.w + 12, b.y + b.h - 30, 16, '#ff8a00', -8) + D.coin(b.x + b.w * .82, b.y - 10, 22) },
  { name: 'Garten', note: 'Fredoka · Grüntöne · Blätter, Sprossen, Marienkäfer', font: 'Fredoka', size: 190, layout: 'two', upper: false, tilt: 6, gap: 4,
    letterColors: ['#6fbf5b', '#8fcf64', '#5aa84a', '#7cc35a', '#6fbf5b', '#4c9e3e'], outline: [['#fffdf2', 14], ['#3f7d34', 20]], shine: true,
    deco: (b) => D.sprout(b.x + b.w * .58, b.y + 6, 1.3) + D.leaf(b.x - 30, b.y + b.h * .5, 1.2, -30) + D.leaf(b.x + b.w + 8, b.y + b.h * .3, 1, 200) + D.ladybug(b.x + b.w * .2, b.y - 6, 1.1) + D.flower(b.x + b.w + 10, b.y + b.h - 6, 18, '#ffd36e', '#f08a3c') + D.flower(b.x - 10, b.y + b.h, 14, '#ff8fb1', '#fff') },
  { name: 'Goldmünze', note: 'Luckiest Guy · Gold-Verlauf · dunkelbraune Kontur · Münzen', font: 'LuckiestGuy', size: 170, layout: 'two', upper: true, tilt: 7, gap: 6,
    rowColors: [['#fff1a8', '#f2b705'], ['#fff1a8', '#f2b705']], outline: [['#7a4a12', 12], ['#ffffff', 22]], shine: true,
    deco: (b) => D.coin(b.x - 24, b.y + b.h - 20, 26) + D.coin(b.x + b.w + 20, b.y + 30, 20) + D.sparkle(b.x + b.w * .5, b.y - 12, 16, '#fff1a8') + D.sparkle(b.x + b.w + 6, b.y + b.h, 12, '#f2b705') },
  { name: 'Papierschnitt', note: 'Paytone One · zwei versetzte Papierlagen · Körnung, weicher Schatten', font: 'PaytoneOne', size: 170, layout: 'two', upper: true, tilt: 3, gap: 8,
    rowColors: ['#f7f1e3', '#f7f1e3'], paper: [['#ef8354', 7], ['#4f5d75', 13]], grain: .4, softShadow: true,
    deco: (b) => D.leaf(b.x - 26, b.y + 20, 1.1, -20, '#ef8354') + D.leaf(b.x + b.w + 10, b.y + b.h - 30, 1, 160, '#4f5d75') },
  { name: 'Minimal Mono', note: 'Rubik Mono One · eine Farbe · Unterstrich mit ASCII-Cursor', font: 'RubikMonoOne', size: 96, layout: 'stack', upper: true, tilt: 0, gap: 6,
    rowColors: ['#1d3557', '#e63946'],
    deco: (b) => `<rect x="${b.x}" y="${b.y + b.h + 22}" width="${b.w * .72}" height="8" fill="#1d3557"/>` + `<rect x="${b.x + b.w * .76}" y="${b.y + b.h + 4}" width="22" height="26" fill="#e63946"><animate attributeName="opacity" values="1;0;1" dur="1.2s" repeatCount="indefinite"/></rect>` },
  { name: 'Polka', note: 'Coiny · Punktmuster · schwarze + weiße Kontur · Comic', font: 'Coiny', size: 170, layout: 'two', upper: true, tilt: 9, gap: 8,
    letterColors: ['#ff5e5b', '#00cecb', '#ffed66', '#ff5e5b', '#00cecb', '#ffed66'], dots: '#ffffff', outline: [['#222222', 8], ['#ffffff', 18]],
    deco: (b) => D.rays(b.x - 10, b.y + 10, 60, '#222', 7, 180, 3, 30) + D.star(b.x + b.w + 16, b.y + b.h * .4, 18, '#ffed66') + D.ascii(b.x + b.w * .6, b.y + b.h + 50, '!?', 40, '#ff5e5b', 8) },
  { name: 'Sonnenuntergang', note: 'Lilita One · eine Zeile im Bogen · Verlauf Lila → Orange · Sonne', font: 'LilitaOne', size: 150, layout: 'arc', arc: 460, upper: true, tilt: 0, gap: 6, oneLine: true,
    wordGradient: ['#7b2cbf', '#ff6d00'], outline: [['#ffffff', 14]],
    bgShape: (b) => `<circle cx="${b.x + b.w / 2}" cy="${b.y + b.h + 30}" r="${b.w * .26}" fill="#ffb347"/>` + D.wave(b.x + b.w * .25, b.y + b.h + 40, b.w * .5, '#ff6d00', 7) + D.wave(b.x + b.w * .3, b.y + b.h + 62, b.w * .4, '#7b2cbf', 7),
    deco: (b) => D.ascii(b.x + b.w * .5, b.y + b.h + 120, 'a cozy island', 30, '#7b2cbf') },
  { name: 'Doodle', note: 'Sniglet · nur Umriss, handgezeichnet · Pastell-Doodles', font: 'Sniglet', size: 190, layout: 'two', upper: false, tilt: 7, gap: 8,
    doodle: ['#f28482', '#84a59d'], fillSoft: ['#fde2e4', '#e2ece9'],
    deco: (b) => `<g filter="url(#chalk)">${D.rays(b.x - 4, b.y + 20, 60, '#f6bd60', 7, 190, 3, 30)}${D.rays(b.x + b.w + 10, b.y + b.h - 40, 60, '#f28482', 7, -30, 3, 30)}${D.bubble(b.x + b.w * .9, b.y - 2, 14, '#84a59d')}${D.heart(b.x + b.w * .3, b.y + b.h + 20, 1.6, '#f6bd60')}</g>` },
  { name: 'Wappen-Abzeichen', note: 'Bowlby One · rundes Abzeichen · Band mit „BAY“', font: 'BowlbyOne', size: 78, layout: 'badge', upper: true, tilt: 0, gap: 10,
    rowColors: ['#fefae0', '#fefae0'], outline: [['#283618', 6]] },
    { name: '3D-Block · Garten', note: 'Titan One · 3D-Block (Nr. 12) in den Farben von Garten (Nr. 13) · Blätter, Spross, Marienkäfer', font: 'TitanOne', size: 160, layout: 'two', upper: true, tilt: 5, gap: 8,
    rowColors: [['#a8dc7c', '#6fbf5b'], ['#8fcf64', '#4c9e3e']], extrude: [['#4c9e3e', 4], ['#3f7d34', 8], ['#2f5f28', 12]], outline: [['#fffdf2', 14], ['#3f7d34', 20]], shine: true,
    deco: (b) => D.sprout(b.x + b.w * .56, b.y + 4, 1.3) + D.leaf(b.x - 30, b.y + b.h * .45, 1.2, -30) + D.leaf(b.x + b.w + 8, b.y + b.h * .3, 1, 200) + D.ladybug(b.x + b.w * .18, b.y - 8, 1.1) + D.flower(b.x + b.w + 12, b.y + b.h - 6, 18, '#ffd36e', '#f08a3c') + D.flower(b.x - 12, b.y + b.h, 14, '#ff8fb1', '#fff') },
  { name: '3D-Block · Orange', note: 'Titan One · 3D-Block (Nr. 12) in den Farben des orangen Logos · Körnung, Blumen, gelbe Strahlen', font: 'TitanOne', size: 160, layout: 'two', upper: true, tilt: 5, gap: 8,
    rowColors: [['#ff8a4c', '#ff5233'], ['#fbbf72', '#f39a3c']], extrude: [['#e8562c', 4], ['#cf4423', 8], ['#a9361c', 12]], outline: [['#ffffff', 14]], grain: .3,
    deco: (b) => D.flower(b.x - 4, b.y - 6, 26, '#f6b21c', '#f6b21c') + D.flower(b.x - 34, b.y + b.h * .42, 20, '#f47a5c', '#f47a5c') + D.flower(b.x + b.w + 6, b.y + b.h - 4, 20, '#f47a5c', '#f47a5c') + D.rays(b.x + b.w - 6, b.y + b.h * .66, 70, '#f6b21c', 12, -85, 3, 42) },
];

// ---------- engine ----------
function glyph(fontName, ch, size) { const p = font(fontName).getPath(ch, 0, 0, size); const bb = p.getBoundingBox(); return { d: p.toPathData(1), bb, w: bb.x2 - bb.x1, h: bb.y2 - bb.y1, adv: font(fontName).charToGlyph(ch).advanceWidth / font(fontName).unitsPerEm * size }; }
function build(ds, idx) {
  const r = rng(idx * 97 + 13);
  const words = ds.oneLine || ds.layout === 'arc' && ds.oneLine ? ['ASCIIA BAY'] : ['ASCIIA', 'BAY'];
  const txt = (w) => (ds.upper ? w : w[0] + w.slice(1).toLowerCase());
  const L = []; // {d, cx, cy (glyph centre in layout units), rot, row, i, w, h, bb}
  let li = 0;
  if (ds.layout === 'arc' || ds.layout === 'badge') {
    const word = ds.layout === 'badge' ? 'ASCIIA' : txt(words.join(' ')).replace('  ', ' ');
    const gl = [...word].map((ch) => (ch === ' ' ? { space: true, adv: ds.size * .3 } : glyph(ds.font, ch, ds.size)));
    const total = gl.reduce((s, g) => s + (g.space ? g.adv : g.w + ds.gap), 0);
    const R = ds.layout === 'badge' ? 230 : ds.arc; let s = -total / 2;
    for (const g of gl) { if (g.space) { s += g.adv; continue; } const a = (s + g.w / 2) / R; L.push({ ...g, cx: Math.sin(a) * R, cy: -Math.cos(a) * R + R, rot: a * 180 / Math.PI, row: 0, i: li++ }); s += g.w + ds.gap; }
    if (ds.layout === 'badge') { const g = 'BAY'; let x = 0; const gs = [...g].map((ch) => glyph(ds.font, ch, ds.size * .8)); const tw = gs.reduce((s2, q) => s2 + q.w + 10, -10); x = -tw / 2; for (const q of gs) { L.push({ ...q, cx: x + q.w / 2, cy: 250, rot: 0, row: 1, i: li++ }); x += q.w + 10; } }
  } else {
    let y = 0;
    words.forEach((w, row) => {
      const chars = [...txt(w)], n = chars.length;
      // ds.place(k, n, row) -> { rot, dy (in letter heights), s (size factor), dx (in letter widths) } lets a design place every letter
      const pl = chars.map((ch, k) => (ds.place ? { rot: 0, dy: 0, s: 1, dx: 0, ...ds.place(k, n, row) } : null));
      const gl = chars.map((ch, k) => glyph(ds.font, ch, ds.size * (pl[k]?.s ?? 1)));
      const rowW = gl.reduce((s2, g) => s2 + g.w + ds.gap, -ds.gap);
      let x = ds.center ? -rowW / 2 : ds.layout === 'stack' ? 0 : row === 1 ? (ds.layout === 'two' ? ds.size * 1.1 : 0) : 0;
      const rowH = Math.max(...gl.map((g) => g.h));
      gl.forEach((g, k) => {
        let rot, dy;
        if (pl[k]) { rot = pl[k].rot; dy = pl[k].dy * ds.size; x += (pl[k].dx || 0) * g.w; } else { rot = ds.tilt ? (r() * 2 - 1) * ds.tilt : 0; dy = ds.tilt ? (r() * 2 - 1) * ds.size * .05 : 0; }
        L.push({ ...g, ch: chars[k], cx: x + g.w / 2, cy: y + dy - g.h / 2, rot, row, i: li++, base: y + dy }); x += g.w + ds.gap;
      });
      y += rowH + ds.size * (ds.rowGap ?? .22);
    });
  }
  // bounding box in layout units (approx. by glyph boxes)
  let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9;
  for (const g of L) { x1 = Math.min(x1, g.cx - g.w / 2); x2 = Math.max(x2, g.cx + g.w / 2); y1 = Math.min(y1, g.cy - g.h / 2); y2 = Math.max(y2, g.cy + g.h / 2); }
  const lw = x2 - x1, lh = y2 - y1, maxW = ds.layout === 'badge' ? 420 : 640, maxH = ds.layout === 'badge' ? 330 : 330;
  const sc = Math.min(maxW / lw, maxH / lh), ox = W / 2 - (x1 + lw / 2) * sc, oy = H / 2 - (y1 + lh / 2) * sc - (ds.layout === 'arc' ? 20 : 0);
  const b = { x: x1 * sc + ox, y: y1 * sc + oy, w: lw * sc, h: lh * sc };
  // every letter in canvas units, for decorations that sit on a letter
  const LP = L.map((g) => ({ x: ox + g.cx * sc, y: oy + g.cy * sc, w: g.w * sc, h: g.h * sc, rot: g.rot, row: g.row }));
  // the transform that puts glyph (bbox centred) at its place
  const tf = (g, dx = 0, dy = 0) => `translate(${f(ox + dx)} ${f(oy + dy)}) scale(${f(sc)}) translate(${f(g.cx)} ${f(g.cy)}) rotate(${f(g.rot)}) translate(${f(-(g.bb.x1 + g.w / 2))} ${f(-(g.bb.y1 + g.h / 2))})`;
  // fills
  let defs = '';
  const grad = (id, a, c, horiz) => `<linearGradient id="${id}" x1="0" y1="0" x2="${horiz ? 1 : 0}" y2="${horiz ? 0 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  const fillOf = (g) => {
    if (ds.wordGradient) return 'url(#gw)';
    if (ds.letterColors) return ds.letterColors[g.i % ds.letterColors.length];
    const rc = ds.rowColors?.[g.row] ?? '#333';
    return Array.isArray(rc) ? `url(#gr${g.row})` : rc;
  };
  if (ds.wordGradient) defs += `<linearGradient id="gw" gradientUnits="userSpaceOnUse" x1="${f(b.x)}" y1="0" x2="${f(b.x + b.w)}" y2="0"><stop offset="0" stop-color="${ds.wordGradient[0]}"/><stop offset="1" stop-color="${ds.wordGradient[1]}"/></linearGradient>`;
  (ds.rowColors || []).forEach((rc, i) => { if (Array.isArray(rc)) defs += grad('gr' + i, rc[0], rc[1]); });
  defs += `<filter id="grainF"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.3 -.6"/><feComposite operator="in" in2="SourceGraphic"/></filter>`;
  defs += `<filter id="chalk" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter>`;
  defs += `<filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  defs += `<filter id="stick" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="4" result="d"/><feFlood flood-color="#fff"/><feComposite operator="in" in2="d"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  defs += `<filter id="soft" x="-10%" y="-10%" width="130%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#3a2a1a" flood-opacity=".28"/></filter>`;
  if (ds.stripes) defs += `<pattern id="pStripe" width="${ds.stripes[1] * 2}" height="${ds.stripes[1] * 2}" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="${ds.stripes[1]}" height="${ds.stripes[1] * 2}" fill="${ds.stripes[0]}"/></pattern>`;
  if (ds.dots) defs += `<pattern id="pDots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="4" fill="${ds.dots}" opacity=".7"/><circle cx="14" cy="14" r="4" fill="${ds.dots}" opacity=".7"/></pattern>`;
  if (ds.waves) defs += `<pattern id="pWave" width="40" height="22" patternUnits="userSpaceOnUse"><path d="M0 14q10 -10 20 0t20 0" fill="none" stroke="${ds.waves}" stroke-width="3" opacity=".55"/></pattern>`;
  // outlines: one shared outline round all letters (dilate), several rings
  if (ds.outline) {
    let fe = '', merge = '', k = 0; const rings = [...ds.outline].sort((a, c) => c[1] - a[1]);
    for (const [col, rad] of rings) { fe += `<feMorphology in="SourceAlpha" operator="dilate" radius="${rad}" result="d${k}"/><feFlood flood-color="${col}"/><feComposite operator="in" in2="d${k}" result="o${k}"/>`; merge += `<feMergeNode in="o${k}"/>`; k++; }
    defs += `<filter id="ring" x="-15%" y="-20%" width="130%" height="140%">${fe}<feMerge>${merge}<feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  }
  // letters
  const clip = (g, k) => `<clipPath id="c${k}"><path transform="${tf(g)}" d="${g.d}"/></clipPath>`;
  let letters = '', extr = '', over = '', perLine = '';
  // per-letter treatment: { fill, ex (extrude colours), pat, patC, replace (asset instead of the letter), rw, inside (asset in the letter), iw, io: [dx, dy], line (stroke inside) }
  const PAT = { dots: (c) => `<circle cx="5" cy="5" r="3.6" fill="${c}"/><circle cx="14" cy="14" r="3.6" fill="${c}"/>`, stripes: (c) => `<rect width="9" height="18" fill="${c}"/>`, check: (c) => `<rect width="9" height="9" fill="${c}"/><rect x="9" y="9" width="9" height="9" fill="${c}"/>`, pixel: (c) => `<rect width="6" height="6" fill="${c}"/><rect x="12" y="6" width="6" height="6" fill="${c}"/><rect x="6" y="12" width="6" height="6" fill="${c}"/>`, waves: (c) => `<path d="M0 12q4.5 -7 9 0t9 0" fill="none" stroke="${c}" stroke-width="2.6"/>`, grid: (c) => `<path d="M0 .8H18M.8 0V18" stroke="${c}" stroke-width="1.6"/>`, hstripe: (c) => `<rect width="18" height="7" fill="${c}"/>` };
  L.forEach((g, k) => {
    const pv = ds.perLetter ? ds.perLetter(g.i, g.ch, g.row) || {} : {};
    const fill = pv.fill ?? fillOf(g);
    const ccx = ox + g.cx * sc, ccy = oy + g.cy * sc, cgw = g.w * sc, cgh = g.h * sc;
    if (pv.replace) { perLine += G(pv.replace, ccx + (pv.ro?.[0] ?? 0) * cgw, ccy + (pv.ro?.[1] ?? 0) * cgh, cgw * (pv.rw ?? 1.6), g.rot + (pv.rr ?? 0)); return; }
    if (pv.inside) over += G(pv.inside, ccx + (pv.io?.[0] ?? 0) * cgw, ccy + (pv.io?.[1] ?? 0) * cgh, cgw * (pv.iw ?? .45), g.rot + (pv.ir ?? 0));
    if (pv.pat) {
      const pid = 'pp' + idx + '_' + k; defs += `<pattern id="${pid}" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(${pv.patR ?? (pv.pat === 'stripes' ? 40 : 0)})">${PAT[pv.pat](pv.patC)}</pattern>`; defs += clip(g, k + 'p');
      over += `<g clip-path="url(#c${k}p)"><rect x="${f(ccx - cgw)}" y="${f(ccy - cgh)}" width="${f(cgw * 2)}" height="${f(cgh * 2)}" fill="url(#${pid})" opacity="${pv.patO ?? 1}"/></g>`;
    }
    if (pv.line) { defs += clip(g, k + 'l'); over += `<g clip-path="url(#c${k}l)"><path transform="${tf(g)}" d="${g.d}" fill="none" stroke="${pv.line}" stroke-width="${f(7 / sc)}" stroke-dasharray="${f(10 / sc)} ${f(9 / sc)}" stroke-linecap="round" opacity=".9"/></g>`; }
    const exs = pv.ex ? pv.ex.map((c, j) => [c, (j + 1) * 4]) : ds.extrude;
    if (exs) for (const [col, off] of [...exs].reverse()) extr += `<path transform="${tf(g, off * .6, off)}" d="${g.d}" fill="${col}"/>`;
    if (ds.paper) for (const [col, off] of [...ds.paper].reverse()) extr += `<path transform="${tf(g, off, off)}" d="${g.d}" fill="${col}"/>`;
    if (ds.pixelShadow) for (let s = 6; s >= 2; s -= 2) extr += `<path transform="${tf(g, s, s)}" d="${g.d}" fill="${ds.pixelShadow}"/>`;
    if (ds.perLetterOutline) perLine += `<path transform="${tf(g)}" d="${g.d}" fill="${ds.perLetterOutline[0]}" stroke="${ds.perLetterOutline[0]}" stroke-width="${f(ds.perLetterOutline[1] * 2 / sc)}" stroke-linejoin="${ds.perLetterOutline[2]}" stroke-miterlimit="2.2"/>`;
    if (ds.neon) { const c = ds.neon[g.row % 2]; letters += `<path transform="${tf(g)}" d="${g.d}" fill="none" stroke="${c}" stroke-width="${f(4 / sc)}" filter="url(#glow)"/>`; return; }
    if (ds.doodle) { const c = ds.doodle[g.row % 2]; letters += `<path transform="${tf(g, 6, 6)}" d="${g.d}" fill="${ds.fillSoft[g.row % 2]}"/><path transform="${tf(g)}" d="${g.d}" fill="none" stroke="${c}" stroke-width="${f(6 / sc)}" stroke-linejoin="round" filter="url(#chalk)"/>`; return; }
    if (ds.chalk) { letters += `<path transform="${tf(g)}" d="${g.d}" fill="${fill}" opacity=".92" filter="url(#chalk)"/>`; return; }
    letters += `<path transform="${tf(g)}" d="${g.d}" fill="${fill}"/>`;
    const needClip = ds.stripes || ds.dots || ds.waves || ds.shine || ds.spiral;
    if (needClip) {
      defs += clip(g, k);
      const cx = ox + g.cx * sc, cy = oy + g.cy * sc, gw = g.w * sc, gh = g.h * sc;
      let inner = '';
      if (ds.stripes) inner += `<rect x="${f(cx - gw)}" y="${f(cy - gh)}" width="${f(gw * 2)}" height="${f(gh * 2)}" fill="url(#pStripe)"/>`;
      if (ds.dots) inner += `<rect x="${f(cx - gw)}" y="${f(cy - gh)}" width="${f(gw * 2)}" height="${f(gh * 2)}" fill="url(#pDots)"/>`;
      if (ds.waves) inner += `<rect x="${f(cx - gw)}" y="${f(cy - gh)}" width="${f(gw * 2)}" height="${f(gh * 2)}" fill="url(#pWave)"/>`;
      if (ds.spiral && k % ds.spiral.every === 1) { let p = `M${f(cx)} ${f(cy)}`; for (let t = 0; t < 22; t++) { const a = t * .6, rr = 2 + t * gw * .022; p += `L${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}`; } inner += `<path d="${p}" fill="none" stroke="${ds.spiral.c}" stroke-width="${f(gw * .07)}" stroke-linecap="round" stroke-linejoin="round"/>`; }
      if (ds.shine) inner += `<ellipse cx="${f(cx - gw * .26)}" cy="${f(cy - gh * .3)}" rx="${f(gw * .09)}" ry="${f(gh * .07)}" fill="#fff" opacity=".85" transform="rotate(-30 ${f(cx - gw * .26)} ${f(cy - gh * .3)})"/>`;
      over += `<g clip-path="url(#c${k})">${inner}</g>`;
    }
  });
  if (ds.grain) over += `<g filter="url(#grainF)" opacity="${ds.grain}">${letters}</g>`;
  let bgShape = ds.bgShape ? ds.bgShape(b) : '';
  // badge: circle and ribbon
  if (ds.layout === 'badge') {
    const cx = W / 2, cy = b.y + b.h * .52;
    bgShape = `<circle cx="${cx}" cy="${f(cy)}" r="250" fill="#283618"/><circle cx="${cx}" cy="${f(cy)}" r="238" fill="#606c38"/><circle cx="${cx}" cy="${f(cy)}" r="226" fill="none" stroke="#fefae0" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>` +
      `<path d="M${cx - 230} ${f(b.y + b.h - 40)}L${cx + 230} ${f(b.y + b.h - 40)}L${cx + 200} ${f(b.y + b.h + 6)}L${cx + 230} ${f(b.y + b.h + 52)}L${cx - 230} ${f(b.y + b.h + 52)}L${cx - 200} ${f(b.y + b.h + 6)}Z" fill="#bc6c25"/>` + D.star(cx, f(cy - 30), 26, '#dda15e') + D.hammer(cx - 150, cy - 40, .22, -40) + D.coin(cx + 150, cy - 20, 22);
  }
  const deco = ds.deco ? ds.deco(b, LP) : '';
  const back = ds.back ? ds.back(b, LP) : '';
  const lettersGroup = `<g${ds.softShadow ? ' filter="url(#soft)"' : ''}>${extr}${letters}</g>`;
  const core = ds.outline ? `<g filter="url(#ring)">${perLine}${lettersGroup}</g>` : `${perLine}${lettersGroup}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"${ds.crisp ? ' shape-rendering="crispEdges"' : ''}>
  <!-- ASCIIA BAY · Variante ${idx + 1}: ${ds.name} — ${ds.note}. Font: ${ds.font} (Google Fonts, SIL OFL) as paths -->
  <defs>${defs}</defs>
  ${bgShape}${back}${core}${over}${deco}
</svg>
`;
}
fs.mkdirSync(OUT, { recursive: true });
// --set orange3d: 20 placements of design 22 (3D-Block · Orange), both lines centred
const base22 = DESIGNS[21];
const deg = (k, n) => (n > 1 ? k / (n - 1) : .5); // 0..1 along the row
const PLACES = [
  ['Gerade', 'alle Buchstaben gerade, auf einer Linie', () => ({})],
  ['Wechsel hoch/tief', 'abwechselnd höher und tiefer', (k) => ({ dy: k % 2 ? .08 : -.06 })],
  ['Wechsel gekippt', 'abwechselnd links und rechts gekippt', (k) => ({ rot: k % 2 ? 8 : -8 })],
  ['Hüpfend', 'hoch/tief und gekippt im Wechsel', (k) => ({ rot: k % 2 ? 10 : -7, dy: k % 2 ? .1 : -.05 })],
  ['Bogen oben', 'Buchstaben auf einem Bogen nach oben', (k, n) => { const t = deg(k, n) * 2 - 1; return { dy: t * t * .22, rot: t * 14 }; }],
  ['Bogen unten', 'ein Lächeln: Mitte hoch, Ränder tief', (k, n) => { const t = deg(k, n) * 2 - 1; return { dy: -t * t * .22 + .1, rot: -t * 14 }; }],
  ['Welle', 'eine Sinuswelle durch beide Zeilen', (k, n, row) => { const a = (k + row * 2) * 1.1; return { dy: Math.sin(a) * .1, rot: Math.cos(a) * 10 }; }],
  ['Treppe auf', 'jeder Buchstabe etwas höher', (k, n) => ({ dy: (.5 - deg(k, n)) * .3, rot: -6 })],
  ['Treppe ab', 'jeder Buchstabe etwas tiefer', (k, n) => ({ dy: (deg(k, n) - .5) * .3, rot: 6 })],
  ['Fächer', 'zur Mitte hin gerade, außen stark gekippt', (k, n) => ({ rot: (deg(k, n) * 2 - 1) * 20 })],
  ['Fächer innen', 'außen gerade, zur Mitte geneigt', (k, n) => ({ rot: -(deg(k, n) * 2 - 1) * 16, dy: Math.abs(deg(k, n) * 2 - 1) * -.08 })],
  ['Groß-Klein', 'abwechselnd größer und kleiner', (k) => ({ s: k % 2 ? .86 : 1.08, dy: k % 2 ? -.04 : 0 })],
  ['Erster groß', 'Anfangsbuchstaben groß, Rest kleiner', (k) => ({ s: k ? .9 : 1.3, rot: k ? 0 : -8 })],
  ['Mitte groß', 'zur Mitte hin größer', (k, n) => ({ s: 1.12 - Math.abs(deg(k, n) * 2 - 1) * .24 })],
  ['Schief', 'ganze Zeilen schräg wie ein Schild', (k, n, row) => ({ rot: -7, dy: (.5 - deg(k, n)) * .28 + 0 })],
  ['Gegenläufig', 'obere Zeile steigt, untere fällt', (k, n, row) => ({ rot: row ? 6 : -6, dy: (row ? 1 : -1) * (deg(k, n) - .5) * .24 })],
  ['Zufällig wild', 'starke zufällige Drehung', (k, n, row) => { const v = Math.sin((k + 1) * 12.9898 + row * 78.233) * 43758.5453; const q = v - Math.floor(v); return { rot: (q * 2 - 1) * 16, dy: (q - .5) * .14 }; }],
  ['Eng verzahnt', 'Buchstaben überlappen leicht, gekippt', (k) => ({ rot: k % 2 ? 6 : -6, dx: -.08 })],
  ['Weit gesperrt', 'viel Abstand, leicht gekippt', (k) => ({ rot: k % 2 ? -4 : 4, dx: .14 })],
  ['Kaskade', 'jeder Buchstabe tiefer und stärker gedreht', (k, n) => ({ dy: deg(k, n) * .18 - .09, rot: -10 + deg(k, n) * 20 })],
];
// ---------- game assets, embedded as they are (only placed, scaled and rotated) ----------
const ROOT = path.join(__dirname, '../../..');
// only SVGs the game itself uses (index.html: favicons, palm, player)
const ASSETS = { palm: 'public/palm.svg', flower: 'public/favicon-flower.svg', flowerW: 'public/favicon-flower-white.svg', player: 'public/player.svg', mini: 'public/favicon-player.svg' };
let embedN = 0;
// put asset `name` with its centre at (x, y), `w` wide, rotated `rot` degrees
function G(name, x, y, w, rot = 0, extra = '') {
  let src = fs.readFileSync(path.join(ROOT, ASSETS[name]), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<title>[\s\S]*?<\/title>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const vb = (src.match(/viewBox="([^"]+)"/) || [])[1].split(/[\s,]+/).map(Number);
  const h = w * vb[3] / vb[2], k = 'a' + embedN++ + '_';
  src = src.replace(/id="([^"]+)"/g, `id="${k}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${k}$1)`).replace(/href="#([^"]+)"/g, `href="#${k}$1"`);
  const sr = (src.match(/shape-rendering="([^"]+)"/) || [])[1];
  const inner = src.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"${extra}><svg x="${f(-w / 2)}" y="${f(-h / 2)}" width="${f(w)}" height="${f(h)}" viewBox="${vb.join(' ')}"${sr ? ` shape-rendering="${sr}"` : ''} overflow="visible">${inner}</svg></g>`;
}
// a white sticker edge round an asset (for the pixel art on the green)
const GS = (name, x, y, w, rot = 0) => `<g filter="url(#stick)">${G(name, x, y, w, rot)}</g>`;
const first = (LP, row) => LP.find((l) => l.row === row), last = (LP, row) => [...LP].reverse().find((l) => l.row === row);
// the title: design 22's 3D block, letters placed as orange3d 13 ("Erster groß"), recoloured for the poster's green
const P13 = (k) => ({ s: k ? .9 : 1.3, rot: k ? 0 : -8 });
const T = { ...DESIGNS[21], center: true, place: P13, rowGap: .26, rowColors: [['#fff7e0', '#ffe3a6'], ['#fff7e0', '#ffe3a6']], extrude: [['#f2b45e', 4], ['#e0913f', 8], ['#c4742c', 12]], outline: [['#ffffff', 12], ['#5f7f33', 17]], grain: .22 };
const ring = (b, n, k, name, base, rx = .56, ry = .66) => { let s = ''; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + k; s += G(name[i % name.length], b.x + b.w / 2 + Math.cos(a) * b.w * rx, b.y + b.h / 2 + Math.sin(a) * b.h * ry, base + (i % 3) * 5, i * 23); } return s; };
const GAME = [
  ['Pixel-Blumen', 'rosa Pixel-Blumen, gedreht verstreut', (b) => G('flower', b.x - 30, b.y + 20, 34, -14) + G('flower', b.x + b.w + 20, b.y + b.h * .35, 28, 18) + G('flower', b.x + b.w * .3, b.y + b.h + 24, 24, 8) + G('flower', b.x + b.w * .92, b.y - 12, 20, -24)],
  ['Palme links', 'Palme hinter dem Titel, leicht geneigt', null, (b) => G('palm', b.x - 6, b.y + b.h * .5, 230, -10)],
  ['Palme + Blumen', 'Palme rechts, rosa Blumen links', (b) => G('flower', b.x - 26, b.y + b.h * .6, 30, 12) + G('flower', b.x + 10, b.y + b.h + 20, 22, -10), (b) => G('palm', b.x + b.w + 10, b.y + b.h * .45, 210, 8)],
  ['Weiße Blumen', 'weiße Pixel-Blumen, gedreht', (b) => G('flowerW', b.x - 28, b.y + 30, 32, 16) + G('flowerW', b.x + b.w + 18, b.y + b.h * .6, 28, -12) + G('flowerW', b.x + b.w * .62, b.y + b.h + 20, 22, 30)],
  ['Spieler auf dem Y', 'Spielerfigur sitzt auf dem Y', (b, LP) => { const Y = last(LP, 1); return GS('player', Y.x + Y.w * .5, Y.y - Y.h * .92, 92, 8); }],
  ['Spieler neben BAY', 'Spielerfigur steht rechts neben BAY', (b, LP) => { const Y = last(LP, 1); return GS('player', Y.x + Y.w * 1.25, Y.y - 4, 96, 6); }],
  ['Blumen gemischt', 'rosa und weiße Blumen im Wechsel', (b) => [[b.x - 30, b.y + 10, 30, 'flower', -12], [b.x - 14, b.y + b.h * .7, 22, 'flowerW', 20], [b.x + b.w + 22, b.y + 20, 24, 'flowerW', -18], [b.x + b.w + 10, b.y + b.h * .8, 32, 'flower', 14]].map(([x, y, w, n, r]) => G(n, x, y, w, r)).join('')],
  ['Zwei Palmen', 'zwei Palmen rahmen den Titel wie eine Insel', null, (b) => G('palm', b.x - 20, b.y + b.h * .55, 190, -12) + G('palm', b.x + b.w + 20, b.y + b.h * .55, 170, 12)],
  ['Blumenkranz', 'rosa und weiße Blumen rund um den Titel', (b) => ring(b, 9, .3, ['flower', 'flowerW'], 22)],
  ['Palme & Spieler', 'Palme hinten links, Spieler sitzt rechts am Y', (b, LP) => { const Y = last(LP, 1); return GS('player', Y.x + Y.w * 1.15, Y.y + Y.h * .05, 80, 6); }, (b) => G('palm', b.x - 10, b.y + b.h * .45, 200, -8)],
  ['Mini-Spieler', 'kleiner Spieler (Favicon) gekippt am großen A', (b, LP) => { const a = first(LP, 0); return GS('mini', a.x - a.w * .72, a.y - a.h * .45, 64, -16) + G('flower', b.x + b.w + 16, b.y + b.h * .6, 26, 14); }],
  ['Blumen als i-Punkte', 'Blumen ersetzen die Punkte über den I', (b, LP) => LP.filter((l, i) => l.row === 0 && (i === 3 || i === 4)).map((l, i) => G(i ? 'flowerW' : 'flower', l.x, l.y - l.h * .66, 30, i ? 18 : -14)).join('')],
  ['Spieler auf dem A', 'Spielerfigur sitzt auf der Spitze des großen A', (b, LP) => { const a = first(LP, 0); return GS('player', a.x + 6, a.y - a.h * .84, 78, -10); }],
  ['Palme rechts groß', 'große Palme rechts, stark geneigt, weiße Blumen', (b) => G('flowerW', b.x - 24, b.y + b.h * .3, 28, -10) + G('flowerW', b.x + b.w * .2, b.y + b.h + 16, 20, 22), (b) => G('palm', b.x + b.w - 10, b.y + b.h * .5, 260, 16)],
  ['Große Ecken', 'zwei große gedrehte Blumen in den Ecken', null, (b) => G('flower', b.x - 10, b.y + 6, 70, -18) + G('flowerW', b.x + b.w + 4, b.y + b.h - 6, 62, 22)],
  ['Blumenregen', 'viele kleine Blumen fallen um den Titel', (b) => { let s = ''; for (let i = 0; i < 14; i++) { const t = (i * 0.618) % 1, side = i % 2; s += G(i % 3 ? 'flower' : 'flowerW', side ? b.x + b.w + 10 + t * 40 : b.x - 50 + t * 40, b.y - 10 + (i / 14) * (b.h + 30), 12 + (i % 4) * 4, i * 31); } return s; }],
  ['Spieler läuft', 'Spieler links, geneigt wie im Lauf, mit Blumen', (b, LP) => { const B = first(LP, 1); return GS('player', B.x - B.w * 1.3, B.y - 4, 88, -14) + G('flower', b.x + b.w + 16, b.y + b.h * .3, 26, 16); }],
  ['Palme mittig hinten', 'Palme mittig hinter BAY', null, (b, LP) => { const A = LP.filter((l) => l.row === 1)[1]; return G('palm', A.x, A.y - A.h * .5, 220, 4); }],
  ['Spieler & Mini', 'große Figur rechts, kleine links, gespiegelt gedreht', (b, LP) => { const B = first(LP, 1), Y = last(LP, 1); return GS('mini', B.x - B.w * 1.2, B.y, 60, -14) + GS('player', Y.x + Y.w * 1.2, Y.y - 6, 84, 10); }],
  ['Alles drin', 'Palme, Spieler, rosa und weiße Blumen', (b, LP) => { const Y = last(LP, 1); return GS('player', Y.x + Y.w * 1.15, Y.y + 2, 74, 8) + G('flower', b.x - 26, b.y + b.h * .6, 26, -12) + G('flowerW', b.x + b.w * .5, b.y - 22, 22, 18) + G('flower', b.x + b.w + 14, b.y + 8, 20, 30); }, (b) => G('palm', b.x - 4, b.y + b.h * .4, 170, -10)],
];
// ---------- set game13b: 20 variants in colour, letters treated one by one, game details worked into the letters ----------
const dk = (hex, a) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - a))).toString(16).padStart(2, '0')).join('');
const ex3 = (c) => [dk(c, .12), dk(c, .24), dk(c, .36)];
const pick = (arr, i) => arr[i % arr.length];
const wobble = (w) => (k) => { const p = P13(k); return { ...p, rot: p.rot + (k ? (k % 2 ? 1 : -1) * w : 0), dy: k ? (k % 2 ? 1 : -1) * w * .006 : 0 }; };
const OUT2 = (c) => [['#ffffff', 12], [c, 17]];
const nth = (LP, i) => LP[i];
// letters: 0 A, 1 S, 2 C, 3 I, 4 I, 5 A | 6 B, 7 A, 8 Y
const GAME2 = [
  ['Erdbeermilch', 'Rosa/Creme im Wechsel · Blume im A · Punkte in S und B', { place: wobble(4), outline: OUT2('#5f7f33'),
    perLetter: (i) => { const c = i % 2 ? '#fff1e6' : '#ff8fb1'; return { fill: c, ex: ex3(i % 2 ? '#f2b8a0' : '#e8648d'), ...(i === 1 || i === 6 ? { pat: 'dots', patC: '#ffffff', patO: .8 } : {}), ...(i === 0 || i === 7 ? { inside: 'flowerW', iw: .28, io: [0, .16] } : {}) }; },
    deco: (b) => G('flower', b.x - 26, b.y + b.h * .62, 28, -12) + G('flower', b.x + b.w + 14, b.y + 14, 22, 18) }],
  ['Palmen-I', 'Creme und Himmelblau · ein I ist die Palme · Wellen im Y', { place: wobble(3), outline: OUT2('#2f6f7a'),
    perLetter: (i, ch, row) => i === 4 ? { replace: 'palm', rw: 4.2, ro: [0, -.14] } : { fill: row ? '#bfe6ff' : '#fff3d6', ex: ex3(row ? '#6fb3e0' : '#f0c27a'), ...(i === 8 ? { pat: 'waves', patC: '#ffffff', patO: .9 } : {}) } }],
  ['Pixel-Garten', 'jedes Grün anders, Pixelmuster · Blumen auf den I · Spieler auf dem Y', { place: wobble(5), outline: [['#fffbe8', 12], ['#3a5a22', 17]],
    perLetter: (i) => { const c = pick(['#9fd36f', '#7cc35a', '#b6e07e', '#6fbf5b', '#8fcf64', '#a8dc7c', '#7cc35a', '#9fd36f', '#6fbf5b'], i); return { fill: c, ex: ex3(dk(c, .25)), pat: 'pixel', patC: dk(c, .12), ...(i === 3 || i === 4 ? { inside: i === 3 ? 'flower' : 'flowerW', iw: 1.6, io: [0, -.72] } : {}) }; },
    deco: (b, LP) => { const Y = last(LP, 1); return GS('player', Y.x + Y.w * .45, Y.y - Y.h * 1.05, 130, 8); } }],
  ['Sonnenschein', 'Gelb/Orange · Querstreifen in den A · weiße Blume im C', { place: wobble(3), outline: OUT2('#5f7f33'),
    perLetter: (i) => { const c = i % 2 ? '#ffb340' : '#ffd84d'; return { fill: c, ex: ex3('#e08a2a'), ...(i === 0 || i === 5 || i === 7 ? { pat: 'hstripe', patC: '#fff3b8', patO: .7, patR: -12 } : {}), ...(i === 2 ? { inside: 'flowerW', iw: .42, io: [.12, 0] } : {}) }; },
    deco: (b) => G('flowerW', b.x + b.w + 16, b.y + b.h * .7, 26, 14) }],
  ['Beere & Creme', 'Beerenlila und Creme · Karomuster in den I', { place: wobble(4), outline: OUT2('#5f7f33'),
    perLetter: (i, ch, row) => { const c = (i + row) % 2 ? '#fff4e0' : '#b5389e'; return { fill: c, ex: ex3((i + row) % 2 ? '#e7c08f' : '#7d1f6b'), ...(ch === 'I' ? { pat: 'check', patC: '#ffd6f0', patO: .9 } : {}) }; },
    deco: (b) => G('flower', b.x - 22, b.y + 18, 26, -16) + G('flower', b.x + b.w + 10, b.y + b.h - 4, 22, 20) }],
  ['Meer', 'Blautöne je Buchstabe · Wellen · Palme als I · kleiner Spieler am Y', { place: wobble(3), outline: [['#ffffff', 12], ['#1d4f7a', 17]],
    perLetter: (i) => { if (i === 3) return { replace: 'palm', rw: 4.2, ro: [0, -.14] }; const c = pick(['#9ad7ff', '#7cc8fb', '#5fb6f2', '#7cc8fb', '#9ad7ff', '#5fb6f2', '#6cc0f5', '#9ad7ff', '#5fb6f2'], i); return { fill: c, ex: ex3('#2a6fb0'), pat: 'waves', patC: '#ffffff', patO: .55 }; },
    deco: (b, LP) => { const Y = last(LP, 1); return GS('mini', Y.x + Y.w * 1.2, Y.y, 90, 10); } }],
  ['Genäht', 'Pastell je Buchstabe mit Stichnaht wie Aufnäher', { place: wobble(6), outline: [['#ffffff', 12], ['#e7849b', 17]],
    perLetter: (i) => { const c = pick(['#ffb3c6', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#bdb2ff', '#ffc6ff', '#ffd6a5', '#caffbf'], i); return { fill: c, ex: ex3(dk(c, .15)), line: '#ffffff' }; },
    deco: (b) => G('flowerW', b.x - 24, b.y + b.h * .5, 26, 12) + G('flower', b.x + b.w + 14, b.y + 20, 24, -14) }],
  ['Koralle & Minze', 'Koralle und Minze im Wechsel, jede mit eigener Tiefe · Gitter', { place: wobble(4), outline: OUT2('#2f5f48'),
    perLetter: (i) => { const c = i % 2 ? '#8fe3c8' : '#ff7b6b'; return { fill: c, ex: ex3(i % 2 ? '#3fa784' : '#cf4a3c'), pat: 'grid', patC: '#ffffff', patO: .45 }; },
    deco: (b) => G('flower', b.x + b.w + 12, b.y + b.h * .55, 26, 12) }],
  ['Holz', 'Karamell mit Maserung · Palme hinten', { place: wobble(3), outline: OUT2('#5a3a1e'),
    perLetter: (i) => ({ fill: i % 2 ? '#e7b07a' : '#d99a5e', ex: ex3('#9a6234'), pat: 'stripes', patC: '#c4844a', patO: .35, patR: 82 }),
    back: (b) => G('palm', b.x + b.w - 20, b.y + b.h * .45, 210, 10) }],
  ['Blumen auf den I', 'Rosa Pixel · auf jedem I sitzt eine Blume', { place: wobble(4), outline: OUT2('#5f7f33'),
    perLetter: (i, ch) => ({ fill: '#ffb3c8', ex: ex3('#e07796'), pat: 'pixel', patC: '#ffd3df', ...(ch === 'I' ? { inside: i === 3 ? 'flower' : 'flowerW', iw: 1.7, io: [0, -.74], ir: i * 10 } : {}) }) }],
  ['Sternennacht', 'Nachtblau mit gelben Punkten · Creme-Kontur', { place: wobble(4), outline: [['#fff3d6', 12], ['#5f7f33', 17]],
    perLetter: (i) => ({ fill: i % 2 ? '#34558f' : '#2a4677', ex: ex3('#1b2f55'), pat: 'dots', patC: '#ffe08a', patO: .75 }),
    deco: (b) => G('flowerW', b.x - 24, b.y + 18, 24, 20) + G('flowerW', b.x + b.w + 14, b.y + b.h - 10, 20, -12) }],
  ['Tomate & Basilikum', 'oben Tomatenrot, unten Basilikumgrün · Glanz', { place: wobble(4), outline: OUT2('#3f6a2a'), shine: true,
    perLetter: (i, ch, row) => ({ fill: row ? '#6fbf5b' : '#e5483b', ex: ex3(row ? '#3f8a32' : '#a82a20') }),
    deco: (b) => G('flower', b.x - 24, b.y + b.h * .4, 26, -10) + G('flowerW', b.x + b.w + 10, b.y + b.h * .8, 22, 16) }],
  ['Lavendel', 'Fliedertöne je Buchstabe · weißes Karo', { place: wobble(5), outline: OUT2('#5f7f33'),
    perLetter: (i) => { const c = pick(['#c9b6ff', '#b39dfb', '#d8c8ff', '#a88ef5', '#c9b6ff', '#b39dfb', '#d8c8ff', '#c9b6ff', '#a88ef5'], i); return { fill: c, ex: ex3('#7a5fc0'), pat: 'check', patC: '#ffffff', patO: .25 }; },
    deco: (b) => G('flowerW', b.x + b.w + 14, b.y + 14, 26, 18) }],
  ['Pfirsich-Aufnäher', 'Pfirsich mit brauner Stichnaht · weiße Blumen in den A', { place: wobble(5), outline: [['#ffffff', 12], ['#b8794a', 17]],
    perLetter: (i, ch) => ({ fill: pick(['#ffc8a2', '#ffb98a', '#ffd3b4'], i), ex: ex3('#d98a5a'), line: '#9a5a32', ...(ch === 'A' ? { inside: 'flowerW', iw: .28, io: [0, .16] } : {}) }) }],
  ['Honig', 'Goldgelb mit dunklen Punkten · Blume auf dem großen A', { place: wobble(3), outline: OUT2('#7a5212'),
    perLetter: (i) => ({ fill: i % 2 ? '#ffd65c' : '#ffc53a', ex: ex3('#c98a12'), pat: 'dots', patC: '#e8a51e', patO: .55, ...(i === 0 ? { inside: 'flower', iw: .5, io: [.05, -.62], ir: -12 } : {}) }) }],
  ['Weiß & Regenbogen', 'weiße Buchstaben, jede Tiefe in einer anderen Farbe', { place: wobble(5), outline: [['#5f7f33', 8]],
    perLetter: (i) => { const c = pick(['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac', '#ffa94d', '#4dabf7'], i); return { fill: '#ffffff', ex: [c, dk(c, .15), dk(c, .3)] }; },
    deco: (b) => G('flower', b.x - 22, b.y + b.h * .6, 24, -12) }],
  ['Kirsche', 'Kirschrot mit weißen Tupfen · Spieler sitzt auf dem B', { place: wobble(4), outline: OUT2('#5f7f33'),
    perLetter: (i) => ({ fill: '#e23b4a', ex: ex3('#a01e2c'), pat: 'dots', patC: '#ffffff', patO: .9 }),
    deco: (b, LP) => { const B = first(LP, 1); return GS('player', B.x - B.w * .05, B.y - B.h * 1.05, 120, -8); } }],
  ['Avocado', 'Hell- und Dunkelgrün im Wechsel · Blume im A · Palme als I', { place: wobble(4), outline: [['#fffbe8', 12], ['#3a5a22', 17]],
    perLetter: (i) => { if (i === 4) return { replace: 'palm', rw: 4.2, ro: [0, -.14] }; const c = i % 2 ? '#c9e36b' : '#5d9a3a'; return { fill: c, ex: ex3(i % 2 ? '#8aa83a' : '#3c6a24'), ...(i === 0 || i === 7 ? { inside: 'flowerW', iw: .28, io: [0, .16] } : {}) }; } }],
  ['Strand', 'oben Sand mit Körnern, unten Meer mit Wellen · Palme und Mini-Spieler', { place: wobble(3), outline: OUT2('#2f6f7a'),
    perLetter: (i, ch, row) => row ? { fill: '#6cc0f5', ex: ex3('#2a7fc0'), pat: 'waves', patC: '#ffffff', patO: .75 } : { fill: '#f6deb0', ex: ex3('#d4a868'), pat: 'dots', patC: '#e3c387', patO: .6 },
    back: (b) => G('palm', b.x + b.w * .02, b.y + b.h * .45, 190, -8), deco: (b, LP) => { const Y = last(LP, 1); return GS('mini', Y.x + Y.w * 1.25, Y.y, 88, 12); } }],
  ['Konfetti', 'jeder Buchstabe eigene Farbe und eigenes Muster · Blumen · Spieler', { place: wobble(7), outline: OUT2('#5f7f33'),
    perLetter: (i) => { const c = pick(['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa', '#f783ac', '#20c997', '#ff922b'], i); return { fill: c, ex: ex3(dk(c, .2)), pat: pick(['dots', 'stripes', 'check', 'waves', 'pixel', 'grid', 'hstripe', 'dots', 'stripes'], i), patC: '#ffffff', patO: .5 }; },
    deco: (b, LP) => { const Y = last(LP, 1); return G('flower', b.x - 24, b.y + 20, 26, -14) + G('flowerW', b.x + b.w + 14, b.y + 14, 22, 20) + GS('player', Y.x + Y.w * 1.3, Y.y - 6, 120, 8); } }],
];
const set = process.argv.includes('--set') ? process.argv[process.argv.indexOf('--set') + 1] : 'all';
const LIST = set === 'game13b' ? GAME2.map(([name, note, cfg]) => ({ ...T, extrude: undefined, grain: undefined, deco: undefined, back: undefined, name, note: 'Nr. 13 · ' + note, ...cfg })) : set === 'game13' ? GAME.map(([name, note, deco, back]) => ({ ...T, name, note: 'Nr. 13 · ' + note, deco: deco || undefined, back: back || undefined })) : set === 'orange3d' ? PLACES.map(([name, note, place], i) => ({ ...base22, name, note: 'Nr. 22 · ' + note, center: true, place, rowGap: .26 })) : DESIGNS;
const prefix = set === 'game13b' ? 'bunt' : set === 'game13' ? 'spiel' : set === 'orange3d' ? 'orange3d' : 'titel';
LIST.forEach((ds, i) => fs.writeFileSync(path.join(OUT, `${prefix}-${String(i + 1).padStart(2, '0')}.svg`), build(ds, set === 'orange3d' || set === 'game13' ? 21 : set === 'game13b' ? 100 + i : i)));
fs.writeFileSync(path.join(OUT, set === 'orange3d' ? 'index.json' : 'index.json'), JSON.stringify(LIST.map((d, i) => ({ n: i + 1, name: d.name, note: d.note, file: `${prefix}-${String(i + 1).padStart(2, '0')}.svg` })), null, 1));
console.log('written', LIST.length);
