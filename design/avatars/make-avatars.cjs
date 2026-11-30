// the chat avatars as pixel SVGs: one square per sprite pixel (the sprites draw
// each pixel as two glyphs), colours lifted into the UI's pastel range, on a
// rounded pastel square
const fs = require('fs');
const d = JSON.parse(fs.readFileSync('sprites.json', 'utf8'));
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rgb2hsl = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const dd = mx - mn, s = l > 0.5 ? dd / (2 - mx - mn) : dd / (mx + mn); const h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; return [h / 6, s, l]; };
const hsl2hex = ([h, s, l]) => { const f = (n) => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join(''); };
const pastel = (hex, P) => { const [h, s, l] = rgb2hsl(hex2rgb(hex)); return hsl2hex([h, Math.min(P.smax, s * P.sk + P.sa), P.l0 + P.lk * l]); };
function build(who, rowsUsed, bg, P, name) {
  // the head (rowsUsed) sets size and position; with drawAll the rest of the sprite is drawn below
  // it too and simply runs out of the frame (clipped by the square)
  const s = d[who], nDraw = P.drawAll ? s.sprite.length : rowsUsed, rows = s.sprite.slice(0, nDraw), cols = s.colors.slice(0, nDraw);
  const w = Math.max(...rows.slice(0, rowsUsed).map((l) => l.length)) / 2, h = rowsUsed;
  const box = 100, top = P.top, side = P.side;
  // a sprite pixel is two glyphs wide and one line high: in the game about 1.2 times as wide as high
  const A = P.aspect ?? 1.2;
  let ph = Math.min((box - top) / h, (box - 2 * side) / (w * A));
  let y0 = box - ph * h; // anchored to the bottom: the body runs out of the frame
  // matched to another head: the head (headRows) as tall as `headSize`, its top at `headTop`
  if (P.headRows && P.headSize) {
    ph = P.headSize / P.headRows;
    y0 = P.headTop;
  }
  // zoomed in (the head's top stays where it is): the bottom rows run out of the frame
  ph *= P.zoom ?? 1;
  // the head only, in the middle of the square, as tall as `headOnly`
  if (P.headOnly) {
    ph = P.headOnly / h;
    y0 = (box - P.headOnly) / 2;
  }
  // down to the chest: the head smaller and near the top, the upper body below it in frame
  if (P.chest) {
    ph *= P.chest;
    y0 = 12;
  }
  const pw = ph * A;
  const x0 = (box - pw * w) / 2; // centred on the head's width
  let cells = '';
  const used = {};
  for (let y = 0; y < rows.length; y++) for (let x = 0; x < Math.max(...rows.map((l) => l.length)) / 2; x++) {
    const ch = rows[y][2 * x] ?? ' ', ch2 = rows[y][2 * x + 1] ?? ' ';
    if (ch === ' ' && ch2 === ' ') continue;
    const key = cols[y]?.[ch !== ' ' ? 2 * x : 2 * x + 1];
    const base = s.palette[key];
    if (!base) continue;
    // below the chin only the hair's ends: no neck, no collar (red hair hues only)
    let fill = base;
    if (P.hairFrom != null && y >= P.hairFrom) {
      const [hh, ss, ll] = rgb2hsl(hex2rgb(base));
      const hair = (hh < 0.06 || hh > 0.93) && ss > 0.45 && ll > 0.2 && ll < 0.75;
      // the neck filled: what is not hair (collar) takes the neck's skin colour
      if (!hair) { if (!P.neck) continue; fill = P.neck; }
    }
    const c = pastel(fill, P);
    used[c] = (used[c] || 0) + 1;
    cells += `<rect x="${(x0 + x * pw).toFixed(2)}" y="${(y0 + y * ph).toFixed(2)}" width="${(pw + 0.06).toFixed(2)}" height="${(ph + 0.06).toFixed(2)}" fill="${c}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200" shape-rendering="crispEdges">
<!-- ${name}: the chat avatar as pixel art (from the game sprite, one square per pixel, in-game sprite colours) -->
<defs><clipPath id="r"><rect width="100" height="100" rx="22"/></clipPath></defs>
<g clip-path="url(#r)"><rect width="100" height="100" fill="${bg}"/>${cells}</g>
</svg>
`;
  return svg;
}
const P = JSON.parse(process.argv[2] || '{}');
const def = { l0: 0.3, lk: 0.66, sk: 1.0, sa: 0.12, smax: 0.85, top: 8, side: 6 };
const p = { ...def, zoom: 24 / 22, ...P }; // zoom: two fewer pixel rows at the bottom
const out = process.argv[3] || '/home/user/ascii-village/design/avatars';
// the head only, centred: both heads the same height (the player's hat brim sets it: it must fit the width)
const HEAD = 56;
fs.writeFileSync(`${out}/mitchy.svg`, build('mitchy', d.mitchy.face, p.bgM || '#fbc08f', { ...p, aspect: 1, headOnly: HEAD, drawAll: true }, 'Mitchy'));
// the player: head as big as Mitchy's and centred; neck and body drawn below, cut by the square
fs.writeFileSync(`${out}/player.svg`, build('player', 20, p.bgP || '#fbb7cc', { ...p, headOnly: (HEAD * 20) / 18, drawAll: true, chest: 0.95 }, 'Player'));
