// builds the crafting panel's avatar, chat bubble and background texture as standalone SVGs
// (values as in mockup v66). Run: node make.cjs
const fs = require('fs'), path = require('path');
const D = __dirname, AV = path.join(D, '../../avatars');
const f = (v) => (+v.toFixed(2)).toString();
const b64 = (s) => Buffer.from(s).toString('base64');

// the pixel art drawn inline (no embedded image, so every editor shows it)
const inner = (art) => art.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/id="r"/, 'id="art"').replace('url(#r)', 'url(#art)');
// ---------- avatars: white 4 px edge, radius 16, hard + soft shadow, art zoomed in and clipped ----------
function avatar(file, bg, zoom, posY, name, swap) {
  let art = fs.readFileSync(path.join(AV, file), 'utf8'); if (swap) art = art.replace(swap[0], swap[1]);
  // 68 px box, 3.5 px white edge (75 px outside), radius 14, at (4,4)
  const S = 68, E = 3.5, O = 4, I = O + E, z = S * zoom, x = I - (z - S) / 2, y = I + (S - z) * posY;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 88" width="168" height="176">
  <!-- ${name}: chat avatar (68 px box, 3.5 px white edge, radius 14, shadow), the pixel art zoomed ${Math.round(zoom * 100)} % and clipped -->
  <defs>
    <clipPath id="in"><rect x="${I}" y="${I}" width="${S}" height="${S}" rx="10.5"/></clipPath>
    <filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#786450" flood-opacity=".22"/></filter>
  </defs>
  <rect x="${O}" y="${O + 3}" width="${S + 2 * E}" height="${S + 2 * E}" rx="14" fill="#968270" fill-opacity=".14"/>
  <rect x="${O}" y="${O}" width="${S + 2 * E}" height="${S + 2 * E}" rx="14" fill="#ffffff" filter="url(#sh)"/>
  <g clip-path="url(#in)"><rect x="${I}" y="${I}" width="${S}" height="${S}" fill="${bg}"/>
    <svg x="${f(x)}" y="${f(y)}" width="${f(z)}" height="${f(z)}" viewBox="0 0 100 100" shape-rendering="crispEdges">${inner(art)}</svg></g>
</svg>
`;
}
fs.writeFileSync(path.join(D, 'avatar-mitchy.svg'), avatar('mitchy.svg', '#fbc08f', 1.25, 0.5, 'Mitchy'));
fs.writeFileSync(path.join(D, 'avatar-player.svg'), avatar('player.svg', '#a5d89a', 1.4, 0.08, 'Player', ['#fbb7cc', '#a5d89a']));

// ---------- chat bubble: rounded body (r 24) with the ear top left, name tag, text ----------
// the ear as fitted to the reference (design/crafting-specs/bubble), drawn around the corner circle C=(30,40.7) r=26
const C = [30, 40.7], R0 = 26, ear = [[9.75, 24.5], [6.02, 16.94], [4.95, 3.67], [9.01, 4.9], [13.55, 6.28], [12.49, 17.38], [25.5, 15.09]];
function bubblePath(W, H, r) {
  const k = r / R0, P = ear.map(([x, y]) => [r + (x - C[0]) * k, r + (y - C[1]) * k]);
  const p = (i) => `${f(P[i][0])} ${f(P[i][1])}`;
  return `M${p(0)} C${p(1)} ${p(2)} ${p(3)} C${p(4)} ${p(5)} ${p(6)} A${r} ${r} 0 0 1 ${r} 0 L${W - r} 0 A${r} ${r} 0 0 1 ${W} ${r} L${W} ${H - r} A${r} ${r} 0 0 1 ${W - r} ${H} L${r} ${H} A${r} ${r} 0 0 1 0 ${H - r} L0 ${r} A${r} ${r} 0 0 1 ${p(0)} Z`;
}
const FONT = `<style>@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600&amp;display=swap');text{font-family:Fredoka,'Fredoka One',system-ui,sans-serif}</style>`;
function bubble({ lines, W, fill, ink, tag, tagFill, mirror, name }) {
  const r = 24, H = 26 + lines.length * 24 + 4, pad = 22, top = 30, left = 8;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const tw = tag.length * 8.2 + 38, tagX = mirror ? W - 22 - tw : 22, rot = mirror ? 3.5 : -3.5;
  const body = `<g transform="translate(${left} ${top})${mirror ? ` translate(${W} 0) scale(-1 1)` : ''}"><path d="${bubblePath(W, H, r)}" fill="${fill}"/></g>`;
  const text = lines.map((l, i) => `<text x="${left + pad}" y="${top + 13 + 18 + i * 24}" font-size="16" font-weight="500" fill="${ink}">${esc(l)}</text>`).join('');
  const tagG = `<g transform="translate(${left + tagX + tw / 2} ${top}) rotate(${rot})"><rect x="${f(-tw / 2)}" y="-12.5" width="${f(tw)}" height="25" rx="12.5" fill="${tagFill}"/><text x="0" y="4.8" text-anchor="middle" font-size="13.5" font-weight="600" fill="#ffffff" letter-spacing=".3">${esc(tag)}</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W + 2 * left} ${top + H + 8}" width="${W + 2 * left}" height="${top + H + 8}">
  <!-- ${name}: chat bubble (radius 24, ear ${mirror ? 'top right' : 'top left'}), name tag tilted ${rot}°, Fredoka 500 16/24 -->
  ${FONT}
  ${body}${text}${tagG}
</svg>
`;
}
fs.writeFileSync(path.join(D, 'bubble-mitchy.svg'), bubble({ name: 'Mitchy', W: 482, lines: ['Welcome to the workshop! Tell me what you want and what', 'it should do. Anything you like.'], fill: '#fffdf8', ink: '#4a3a30', tag: 'Mitchy', tagFill: '#f0913f' }));
fs.writeFileSync(path.join(D, 'bubble-player.svg'), bubble({ name: 'Player', W: 132, lines: ['a pirate ship'], fill: '#ffffff', ink: '#2f6b2a', tag: 'Player', tagFill: '#6dbb5c', mirror: true }));

// ---------- background: cream frame with the square grid, fading towards the edges ----------
const grid = (id, a) => `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="1.5" fill="#d6a05c" fill-opacity="${a}"/><rect width="1.5" height="22" fill="#d6a05c" fill-opacity="${a}"/></pattern>`;
fs.writeFileSync(path.join(D, 'bg-texture.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 740" width="1100" height="740">
  <!-- chat frame background: cream (94 %), radius 24, square grid 22 px / 1.5 px in sand at 18 %, fading from the centre to the edges -->
  <defs>${grid('g', 0.18)}
    <radialGradient id="fade" cx="50%" cy="50%" r="70.7%"><stop offset="0" stop-color="#f6f1e3" stop-opacity="0"/><stop offset=".4" stop-color="#f6f1e3" stop-opacity=".2"/><stop offset=".75" stop-color="#f6f1e3" stop-opacity=".6"/><stop offset="1" stop-color="#f6f1e3" stop-opacity=".92"/></radialGradient>
    <clipPath id="c"><rect width="1100" height="740" rx="24"/></clipPath></defs>
  <g clip-path="url(#c)"><rect width="1100" height="740" fill="#f6f1e3" fill-opacity=".94"/><rect width="1100" height="740" fill="url(#g)"/><rect width="1100" height="740" fill="url(#fade)"/></g>
</svg>
`);
fs.writeFileSync(path.join(D, 'bg-texture-tile.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22" width="22" height="22">
  <!-- one repeat of the grid (tile it), on the cream -->
  <rect width="22" height="22" fill="#f6f1e3"/><rect width="22" height="1.5" fill="#d6a05c" fill-opacity=".18"/><rect width="1.5" height="22" fill="#d6a05c" fill-opacity=".18"/>
</svg>
`);
console.log(fs.readdirSync(D).join(' '));
