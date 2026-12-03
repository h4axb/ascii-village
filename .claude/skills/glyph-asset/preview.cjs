// Preview sheet: 3 (or more) built assets on the game's grass grid, next to
// the size references (flower, player, palm, house), at the game's own cell
// proportions and font. No dev server needed.
//
// usage: node .claude/skills/glyph-asset/preview.cjs <out.png> <a.json> [b.json] [c.json] ...
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const rd = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const font = fs.readFileSync(path.join(ROOT, 'src/fonts/asciia-mono-500.woff2')).toString('base64');
const fallback = fs.readFileSync(path.join(ROOT, 'src/fonts/sarasa-mono-regular.woff2')).toString('base64');

// the in-game backing: a cell without its own bg is filled with its glyph
// colour darkened by the kind's shade (App.tsx EntSprite, ColoredSprite darken)
const PLAYER_SHADE = 0.1;
const [out, ...files] = process.argv.slice(2);
const refs = [
  { name: 'Blume', scale: 0.5, shade: 0.3, sprite: ['  ██  ', '██████', '  ██  '], colors: ['..aa..', 'aabbaa', '..aa..'], palette: { a: '#f09ab5', b: '#f3c76b' } },
  { name: 'Spieler', scale: 0.15, shade: PLAYER_SHADE, ...rd('src/data/player.json') },
  { name: 'Palme', scale: 0.25, shade: 0.2, ...rd('src/data/assets/palm-coconut.json') },
  { name: 'Haus', scale: 0.36, shade: 0.3, ...rd('src/data/house.json') },
];
const items = files.map((f, i) => ({ name: `Variante ${i + 1} · ${path.basename(f, '.json')}`, ...JSON.parse(fs.readFileSync(f, 'utf8')) }));

const html = `<!doctype html><html><head><style>
@font-face{font-family:G;src:url(data:font/woff2;base64,${font})}
@font-face{font-family:F;src:url(data:font/woff2;base64,${fallback})}
body{margin:0;background:#fafafa;font:500 13px Inter,system-ui,sans-serif;color:#9a9a9a}
#wrap{padding:24px;width:max-content}
canvas{border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.08);display:block}
p{margin:0 0 8px}
</style></head><body><div id="wrap"><p id="cap"></p><canvas id="c"></canvas></div><script>
const refs=${JSON.stringify(refs)}, items=${JSON.stringify(items)};
const dk=(h,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*(1-f)).toString(16).padStart(2,'0')).join('');
const F=14, CW=F*0.6, PX=CW; // one character, one line = F, one ground pixel = CW square
const size=(a)=>({w:Math.max(...a.sprite.map(r=>[...r].length))*CW*a.scale, h:a.sprite.length*F*a.scale});
const all=[...refs.map(r=>({...r,ref:true})),...items];
const gap=56, pad=48, labelH=26;
let W=pad, H=0; for(const a of all){const s=size(a); a._x=W; W+=s.w+gap; H=Math.max(H,s.h);} W+=pad-gap; H+=pad*2+labelH;
W=Math.ceil(W/PX)*PX; H=Math.ceil(H/PX)*PX;
document.fonts.ready.then(()=>{
 const c=document.getElementById('c'); c.width=W*2; c.height=H*2; c.style.width=W+'px'; c.style.height=H+'px';
 const g=c.getContext('2d'); g.scale(2,2);
 for(let y=0;y<H;y+=PX)for(let x=0;x<W;x+=PX){g.fillStyle=((x/PX+y/PX)%2)?'#8fbf63':'#93c367'; g.fillRect(x,y,PX,PX);} // the ground grid
 for(const a of all){
  const s=size(a), x0=Math.round(a._x/PX)*PX, y0=H-pad-s.h, cw=CW*a.scale, ch=F*a.scale;
  g.font='500 '+(F*a.scale)+'px G, F, monospace'; g.textBaseline='middle'; g.textAlign='center';
  const drawOv=(o)=>{ // a big single glyph (fruit), centred on a cell
   g.font='500 '+(o.s*F*a.scale)+'px G, F, monospace'; g.textAlign='center'; g.textBaseline='middle';
   g.fillStyle=(a.palette&&a.palette[o.c])||o.c; g.save(); g.translate(x0+(o.x+0.5)*cw,y0+(o.y+0.5)*ch); if(o.clip){const u=F*a.scale; g.beginPath(); g.arc(o.clip[0]*u,o.clip[1]*u,o.clip[2]*u,0,Math.PI*2); g.clip();} if(o.r) g.rotate(o.r*Math.PI/180); g.fillText(o.ch,0,0); g.restore();
  };
  for(const o of (a.overlay||[])) if((o.z||0)<0) drawOv(o); // behind the cells
  g.font='500 '+(F*a.scale)+'px G, F, monospace'; g.textBaseline='middle'; g.textAlign='center';
  a.sprite.forEach((row,r)=>{[...row].forEach((glyph,ci)=>{
   if(glyph===' '&&!(a.bg&&a.bg[r]&&a.bg[r][ci]&&a.bg[r][ci]!=='.'))return; // a blank cell with its own fill still draws (coarse fruit pixels)
   const bk=a.bg&&a.bg[r]&&a.bg[r][ci]; const fk=a.colors&&a.colors[r]&&a.colors[r][ci];
   const pal=a.palette||{};
   const fh=fk&&pal[fk];
   if(bk&&bk!=='.'&&pal[bk]){g.fillStyle=pal[bk]; g.fillRect(x0+ci*cw,y0+r*ch,cw+0.4,ch+0.4);}
   else if(fh&&a.shade!=null){g.fillStyle=dk(fh,a.shade); g.fillRect(x0+ci*cw,y0+r*ch,cw+0.4,ch+0.4);}
   if(glyph!==' '){g.fillStyle=(fk&&pal[fk])||'#333'; g.fillText(glyph,x0+ci*cw+cw/2,y0+r*ch+ch/2);}
  });});
  for(const o of (a.overlay||[])) if((o.z||0)>=0) drawOv(o);
  g.font='600 11px Inter, system-ui, sans-serif'; g.fillStyle='rgba(255,255,255,.92)'; g.textAlign='left';
  g.fillText(a.name, x0, H-pad+14); g.fillText('scale '+(+a.scale).toFixed(2), x0, H-pad+28);
 }
 document.getElementById('cap').textContent='Glyph-Assets · Referenzen (Blume, Spieler, Palme, Haus) und Varianten auf dem Spielraster';
 document.title='done';
});
</script></body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ deviceScaleFactor: 2, viewport: { width: 2400, height: 1200 } });
  await p.setContent(html);
  await p.waitForFunction(() => document.title === 'done');
  await (await p.$('#wrap')).screenshot({ path: out });
  await b.close();
  console.log(out);
})();
