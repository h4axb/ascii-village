// asciia-bay in 2.5D: the game's own ground picture on a height field, its assets standing on it as
// cut-outs. World units: 1 = 10 px of the 2D view (a tile is 1.2 wide, 1 deep). y is up.
import * as THREE from 'three';
const { world: W, walk: WALK, img: IMG } = window.__BAKED;
const AX = 1.2, HILL = 2.1; // units per tile across; height of one hill level
const RD = { willReadFrequently: true };
const DEMO = new URLSearchParams(location.search).has('demo') || window.__DEMO;
const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = IMG[n]; });
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// ---- heights: hills from the game's levels, eased over stairs and slopes, cliffs steep ----
const { cw, ch } = W, N = cw * ch;
const isSea = (cx, cy) => W.water[Math.min(W.TH - 1, cy >> 1) * W.TW + Math.min(W.TW - 1, cx >> 2)] > 0;
const H = new Float32Array(N), DZ = new Float32Array(N), SEA = new Float32Array(N);
for (let i = 0; i < N; i++) H[i] = W.h[i] > 5 ? HILL : 0;
const fixed = Float32Array.from(H);
for (let k = 0; k < 90; k++)
  for (let y = 1; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) {
    const i = y * cw + x;
    if (W.conn[i]) H[i] = (H[i - 1] + H[i + 1] + 2 * H[i - cw] + 2 * H[i + cw]) / 6;
  }
for (let y = 6; y < ch; y++) for (let x = 0; x < cw; x++) {
  const i = y * cw + x, k = W.face[i];
  if (k < 0 || W.conn[i]) continue;
  const top = fixed[Math.max(0, i - (k + 1) * cw)] || HILL, t = (k + 0.5) / W.faceN[i];
  H[i] = top * (1 - t);
  DZ[i] = (0.5 - t) * 0.5 * W.faceN[i] * 0.62; // the face's rows drawn together, so the rock stands up
}
for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
  const i = y * cw + x;
  if (isSea(x, y) && W.face[i] < 0) { SEA[i] = 1; H[i] = -0.12; }
}
// bilinear height at (x, z) in tiles
function ground(tx, ty) {
  const fx = Math.max(0, Math.min(cw - 1.01, tx * 4 - 0.5)), fy = Math.max(0, Math.min(ch - 1.01, ty * 2 - 0.5));
  const x = fx | 0, y = fy | 0, a = fx - x, b = fy - y, i = y * cw + x;
  return (H[i] * (1 - a) + H[i + 1] * a) * (1 - b) + (H[i + cw] * (1 - a) + H[i + cw + 1] * a) * b;
}
const DECKS = [
  { x0: 31.37, y0: 21.3, x1: 34.44, y1: 28.95, up: false },
  { x0: 52.09, y0: 63.77, x1: 58.23, y1: 67.45, up: true },
  { x0: 75.42, y0: 16.46, x1: 81.56, y1: 20.14, up: true },
];
const DECK_Y = 0.42;
const onDeck = (tx, ty) => DECKS.some((d) => tx > d.x0 && tx < d.x1 && ty > d.y0 && ty < d.y1);
const floor = (tx, ty) => (onDeck(tx, ty) ? Math.max(DECK_Y, ground(tx, ty)) : Math.max(0, ground(tx, ty)));

// ---- where one can walk (the game's own free tiles, and levels only by stairs or slopes) ----
const free = (x, y) => x >= 0 && y >= 0 && x < W.TW && y < W.TH && W.free[y * W.TW + x] === 1;
const lvl = (x, y) => { // the tile under the feet of a player at (x, y)
  let conn = false; const cx = (x + 1) * 4, cy = (y + 2) * 2;
  for (let b = 0; b < 2; b++) for (let a = 0; a < 4; a++) if (W.conn[(cy + b) * cw + cx + a]) conn = true;
  return { h: fixed[(cy + 1) * cw + cx + 2], conn };
};
const step = (ax, ay, bx, by) => {
  if (!free(bx, by)) return false;
  const a = lvl(ax, ay), b = lvl(bx, by);
  return a.h === b.h || a.conn || b.conn;
};
function route(from, to) {
  const s = [Math.round(from[0]), Math.round(from[1])], prev = new Map([[s.join(), null]]), q = [s];
  let best = s, bd = 1e9;
  while (q.length) {
    const c = q.shift(), d = Math.hypot(c[0] - to[0], c[1] - to[1]);
    if (d < bd) { bd = d; best = c; if (d < 0.5) break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const n = [c[0] + dx, c[1] + dy], k = n.join();
      if (prev.has(k) || !step(...c, ...n)) continue;
      if (dx && dy && !(step(...c, n[0], c[1]) && step(...c, c[0], n[1]))) continue;
      prev.set(k, c); q.push(n);
    }
  }
  const path = []; for (let c = best; c; c = prev.get(c.join())) path.unshift(c);
  return path;
}

// ---- scene ----
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: DEMO });
renderer.setPixelRatio(DEMO ? 1 : Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const SKY = new THREE.Color('#2f9fd6'), DEEP = SKY;
scene.background = SKY; scene.fog = new THREE.Fog(SKY, 60, 140);
const cam = new THREE.PerspectiveCamera(30, 1, 1, 400);
scene.add(new THREE.AmbientLight('#eaf0ff', Math.PI * 0.66));
const sun = new THREE.DirectionalLight('#fff0d2', Math.PI * 0.46);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 120 });
scene.add(sun, sun.target);
const SUN = new THREE.Vector3(-0.62, 1, -0.5).normalize();
const time = { value: 0 };
const trees = []; const cut = []; // cut-outs that turn to the camera

function tex(src, near = true) {
  const t = src instanceof HTMLCanvasElement ? new THREE.CanvasTexture(src) : new THREE.Texture(src);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.anisotropy = 8;
  t.magFilter = near ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
// a sprite's material; `sway`: how far its top moves in the wind
function spriteMat(map, sway = 0, vertexColors = false) {
  const m = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors });
  if (sway) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = time;
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 o = modelMatrix * vec4(0., 0., 0., 1.); float hh = max(0., position.y);
         transformed.x += (sin(uT * 1.7 + o.x * .35 + o.z * .2) * .7 + sin(uT * 3.9 + o.x) * .3) * ${sway.toFixed(3)} * hh * hh;`);
    };
    m.customProgramCacheKey = () => 'sway' + sway;
  }
  return m;
}

async function build() {
  const names = Object.keys(IMG), images = Object.fromEntries(await Promise.all(names.map(async (n) => [n, await load(n)])));
  // -- the ground picture, with what lies flat on it
  const g = images['ground.png'], gc = canvasOf(g.width, g.height), c = gc.getContext('2d', RD);
  c.drawImage(g, 0, 0);
  const px = g.width / W.TW, py = g.height / W.TH;
  const pondIt = W.items.find((i) => i.name === 'pond-island-large'), pondImg = images[W.files[pondIt.key]];
  const cols = W.tree[0].length, rows = W.tree.length, qx = pondImg.width / cols, qy = pondImg.height / rows;
  const flat = canvasOf(pondImg.width, pondImg.height), fc = flat.getContext('2d', RD); fc.drawImage(pondImg, 0, 0);
  const treeC = canvasOf(pondImg.width, pondImg.height), tc = treeC.getContext('2d', RD);
  W.tree.forEach((l, y) => [...l].forEach((k, x) => {
    if (k !== '#') return;
    const R = [Math.floor(x * qx), Math.floor(y * qy), Math.ceil(qx), Math.ceil(qy)];
    tc.drawImage(pondImg, ...R, ...R);
    // what the tree hid: water behind the crown, then the islet's shore and grass (the pond's own colours)
    fc.fillStyle = y < 17 ? '#3b93b2' : y < 18 ? '#eac48c' : y < 20 ? '#c9d77a' : '#8aa55a'; fc.fillRect(...R);
  }));
  c.imageSmoothingEnabled = false;
  c.drawImage(flat, pondIt.x * px, pondIt.y * py, pondIt.w * px, pondIt.h * py);
  for (const i of W.items) if (i.name === 'garden-slot') c.drawImage(images[W.files[i.key]], i.x * px, i.y * py, i.w * px, i.h * py);

  // -- the height field
  const pos = new Float32Array(N * 3), uv = new Float32Array(N * 2), idx = [];
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = y * cw + x, tx = (x + 0.5) / 4, ty = (y + 0.5) / 2;
    pos.set([tx * AX, H[i], ty + DZ[i]], i * 3); uv.set([tx / W.TW, 1 - ty / W.TH], i * 2);
    if (x < cw - 1 && y < ch - 1) idx.push(i, i + cw, i + 1, i + 1, i + cw, i + cw + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('sea', new THREE.BufferAttribute(SEA, 1)); geo.setIndex(idx); geo.computeVertexNormals();
  const gm = new THREE.MeshLambertMaterial({ map: tex(gc) });
  gm.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.vertexShader = 'uniform float uT; attribute float sea; varying float vSea; varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vSea = sea; vW = position.xz; transformed.y += sea * (sin(uT * 1.3 + position.x * .55) + sin(uT * 1.05 + position.z * .7 + position.x * .2)) * .05;');
    s.fragmentShader = 'uniform float uT; varying float vSea; varying vec2 vW;\n' + s.fragmentShader.replace('#include <map_fragment>',
      `vec2 w = vSea * vec2(sin(uT * 1.1 + vW.y * 1.9), cos(uT * .9 + vW.x * 1.6)) * .0016;
       vec4 t = texture2D(map, vMapUv + w); diffuseColor *= t;
       vec2 b = floor(vW * vec2(1.6, 4.)); float gl = sin(b.x * 1.7 + b.y * 2.3 + uT * 1.4) * sin(b.x * .37 - b.y * 1.1 + uT * .6) * sin(b.y * .7 + b.x * .21);
       diffuseColor.rgb += step(.72, gl) * step(.95, vSea) * .13;
       vec2 e = min(vW, vec2(${(W.TW * AX).toFixed(1)}, ${W.TH.toFixed(1)}) - vW); float rim = 1. - smoothstep(0., 9., min(e.x, e.y));`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, uDeep, rim);\n#include <opaque_fragment>').replace('uniform float uT;', 'uniform float uT; uniform vec3 uDeep;');
    s.uniforms.uDeep = { value: DEEP };
  };
  const land = new THREE.Mesh(geo, gm); land.receiveShadow = true; land.castShadow = false; scene.add(land);
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: DEEP }));
  deep.position.set(60, -0.3, 46); scene.add(deep);

  // -- the assets
  const art = {}; // key -> picture cut to what is drawn
  const artOf = (key, image) => (art[key] ??= (() => {
    const cv = canvasOf(image.width, image.height), x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(image, 0, 0);
    const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) if (a[(j * cv.width + i) * 4 + 3] > 127) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
    const out = canvasOf(x1 - x0 + 1, y1 - y0 + 1); out.getContext('2d', RD).drawImage(cv, -x0, -y0);
    return { cv: out, map: tex(out), x0: x0 / cv.width, x1: (x1 + 1) / cv.width, y0: y0 / cv.height, y1: (y1 + 1) / cv.height, geos: {}, mats: {} };
  })());
  // a cut-out with thickness: front and back, and between them the outline's sides in its own colours
  function slab(a, cell, depth) {
    return (a.geos[depth] ??= (() => {
      const c2 = a.cv.getContext('2d', RD), d = c2.getImageData(0, 0, a.cv.width, a.cv.height).data;
      const nx = Math.round(a.cv.width / cell), ny = Math.round(a.cv.height / cell), P = [], U = [], C = [], I = [];
      const at = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= ny) return null; const o = (Math.min(a.cv.height - 1, Math.floor((j + 0.5) * a.cv.height / ny)) * a.cv.width + Math.min(a.cv.width - 1, Math.floor((i + 0.5) * a.cv.width / nx))) * 4; return d[o + 3] > 127 ? o : null; };
      const quad = (v, o, k, i, j) => { const b = P.length / 3; P.push(...v.flat()); const u = (i + 0.5) / nx, w = 1 - (j + 0.5) / ny; for (let q = 0; q < 4; q++) { U.push(u, w); C.push(k, k, k); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const o = at(i, j); if (o === null) continue;
        const l = i / nx - 0.5, r = (i + 1) / nx - 0.5, t = 1 - j / ny, b = 1 - (j + 1) / ny;
        if (at(i, j - 1) === null) quad([[l, t, 0], [r, t, 0], [r, t, -depth], [l, t, -depth]], o, 0.96, i, j);
        if (at(i - 1, j) === null) quad([[l, b, 0], [l, t, 0], [l, t, -depth], [l, b, -depth]], o, 0.84, i, j);
        if (at(i + 1, j) === null) quad([[r, b, 0], [r, t, 0], [r, t, -depth], [r, b, -depth]], o, 0.66, i, j);
      }
      for (const z of [0, -depth]) { const b = P.length / 3; P.push(-0.5, 0, z, 0.5, 0, z, 0.5, 1, z, -0.5, 1, z); U.push(0, 0, 1, 0, 1, 1, 0, 1); for (let q = 0; q < 4; q++) C.push(...(z ? [0.7, 0.7, 0.7] : [1, 1, 1])); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const ge = new THREE.BufferGeometry();
      ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); ge.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); ge.setIndex(I);
      return ge;
    })());
  }
  const card = new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
  function stand(a, it, { depth = 0, cell = 4, sway = 0, tall = 1.12, y } = {}) {
    const w = (a.x1 - a.x0) * it.w * AX, h = (a.y1 - a.y0) * it.h * tall;
    const tx = it.x + ((a.x0 + a.x1) / 2) * it.w, ty = it.y + a.y1 * it.h;
    const m = new THREE.Mesh(depth ? slab(a, cell, depth) : card, (a.mats[depth ? 1 : 0] ??= spriteMat(a.map, sway / Math.max(1, h), !!depth)));
    m.scale.set(w, h, 1); m.position.set(tx * AX, y ?? floor(tx, ty - 0.15) - 0.03, ty); m.castShadow = true;
    if (!depth) cut.push(m);
    scene.add(m); return m;
  }
  // trees: each with its own material, so one standing in front of the player can fade
  const tall = (...q) => { const t = stand(...q); t.material = t.material.clone(); t.material.onBeforeCompile = q[0].mats[0].onBeforeCompile; t.material.customProgramCacheKey = q[0].mats[0].customProgramCacheKey; t.material.transparent = true; t.material.alphaTest = 0.2; trees.push(t); };
  for (const it of W.items) {
    const n = it.name, f = W.files[it.key];
    if (!f || /hotspot|badge|garden-slot|pond|boardwalk|bridge/.test(n)) continue;
    if (/ent cat/.test(n)) continue;
    const a = artOf(it.key, images[f]);
    if (n === 'ent house') stand(a, it, { depth: 5.2, cell: 7 / 2 });
    else if (n === 'ent shop') stand(a, it, { depth: 4.6, cell: 7 / 2 });
    else if (/bench/.test(n)) stand(a, it, { depth: 0.9 });
    else if (/fence/.test(n)) stand(a, it, { depth: 0.16, cell: 5 });
    else if (/wayfinder/.test(n)) stand(a, it, { depth: 0.22 });
    else if (/stone/.test(n)) stand(a, it, { depth: 0.45, cell: 6 });
    else if (/bush/.test(n)) stand(a, it, { depth: 0.55, cell: 6 });
    else if (/palm/.test(n)) tall(a, it, { sway: 0.35, tall: 1.3 });
    else if (/flower/.test(n)) stand(a, it, { sway: 0.06, tall: 1.1 });
    else if (/grass/.test(n)) stand(a, it, { sway: 0.22, tall: 1.25 });
    else console.log('left out', n);
  }
  tall(artOf('pondtree', treeC), pondIt, { sway: 0.16, tall: 1.15, y: 0 });

  // -- piers and the bridge: boards lying flat, posts standing in the water
  const wood = new THREE.MeshLambertMaterial({ color: '#8f6a4c' }), pale = new THREE.MeshLambertMaterial({ color: '#d9c3a0' });
  const decks = [W.items.find((i) => i.name === 'boardwalk-tiles'), ...W.items.filter((i) => i.name === 'ent bridge' || /boardwalk-tiles-mirr/.test(i.name))];
  DECKS.forEach((d, n) => {
    const it = decks.find((q) => q && d.x0 >= q.x - 0.5 && d.x1 <= q.x + q.w + 0.5 && d.y0 >= q.y - 0.5 && d.y1 <= q.y + q.h + 0.5), im = images[W.files[it.key]];
    const y0 = Math.max(d.y0, it.y), sx = ((d.x0 - it.x) / it.w) * im.width, sy = ((y0 - it.y) / it.h) * im.height, sw = ((d.x1 - d.x0) / it.w) * im.width, sh = ((Math.min(d.y1, it.y + it.h) - y0) / it.h) * im.height;
    const cv = canvasOf(Math.round(sw), Math.round(sh)); const k = cv.getContext('2d', RD); k.fillStyle = '#b08a64'; k.fillRect(0, 0, cv.width, cv.height); k.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    // the front posts painted over the boards: covered with boards from beside them
    if (d.up) for (const p of [0.2, 0.52, 0.85].map((q) => (n === 2 ? 1 - q : q))) k.drawImage(cv, (p + 0.07) * cv.width, cv.height * 0.6, cv.width * 0.075, cv.height * 0.4, (p - 0.04) * cv.width, cv.height * 0.6, cv.width * 0.09, cv.height * 0.4);
    const w = (d.x1 - d.x0) * AX, h = d.y1 - d.y0, X = ((d.x0 + d.x1) / 2) * AX, Z = (d.y0 + d.y1) / 2;
    const top = new THREE.MeshLambertMaterial({ map: tex(cv) });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, h), [wood, wood, top, wood, wood, wood]);
    b.position.set(X, DECK_Y - 0.11, Z); b.castShadow = b.receiveShadow = true; scene.add(b);
    for (const s of [0.07, 0.5, 0.93]) for (const e of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.5, 0.42), wood), cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.48), pale);
      const along = s - 0.5; post.position.set(d.up ? X + along * w : X + e * (w / 2 + 0.12), 0.25, d.up ? Z + e * (h / 2 + 0.12) : Z + along * h);
      cap.position.copy(post.position).setY(1.04); post.castShadow = true; scene.add(post, cap);
    }
  });

  // -- the player and Mitchy
  const FR = { idle: [0], right: [0, 1], left: [1, 0], up: [0, 1, 9, 2], down: [0, 1, 5, 3] };
  const frames = {};
  for (const [dir, list] of Object.entries(FR)) frames[dir] = list.map((n) => {
    const im = images[`p-${dir}-${n}.png`]; const cv = canvasOf(im.width, im.height), x = cv.getContext('2d', RD); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, cv.width, cv.height); for (let i = 3; i < d.data.length; i += 4) if (d.data[i] < 235) d.data[i] = 0; x.putImageData(d, 0, 0); return cv;
  });
  let box = [1e9, 1e9, -1, -1];
  for (const cv of Object.values(frames).flat()) { const d = cv.getContext('2d', RD).getImageData(0, 0, cv.width, cv.height).data; for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) if (d[(j * cv.width + i) * 4 + 3]) box = [Math.min(box[0], i), Math.min(box[1], j), Math.max(box[2], i + 1), Math.max(box[3], j + 1)]; }
  const [bx0, by0, bx1, by1] = box;
  for (const k in frames) frames[k] = frames[k].map((cv) => { const o = canvasOf(bx1 - bx0, by1 - by0); o.getContext('2d', RD).drawImage(cv, -bx0, -by0); return tex(o); });
  const hero = new THREE.Mesh(card, spriteMat(frames.idle[0])); const hh = 3.5; hero.scale.set((hh * (bx1 - bx0)) / (by1 - by0), hh, 1); hero.castShadow = true; scene.add(hero); cut.push(hero);
  const catIt = W.items.find((i) => i.name === 'ent cat'), ca = artOf(catIt.key, images[W.files[catIt.key]]);
  const cat = new THREE.Mesh(card, spriteMat(ca.map)); cat.scale.set((2.5 * ca.cv.width) / ca.cv.height, 2.5, 1); cat.castShadow = true; scene.add(cat); cut.push(cat);
  return { hero, cat, frames };
}

// ---- running it ----
const view = { pitch: 40, yaw: 0, dist: 34, fov: 30 };
const S = { p: [31, 17], dir: 'down', moving: false, phase: 0, path: [], c: [33, 17], cPhase: 0, look: null, trail: [] };
const keys = new Set(); let stick = null, parts;
const SPEED = 6.2;
function move(dx, dy, dt) {
  const n = Math.hypot(dx, dy); if (!n) return false;
  const tryTo = (x, y) => { const a = S.p.map(Math.round), b = [Math.round(x), Math.round(y)]; if ((a[0] === b[0] && a[1] === b[1]) || step(...a, ...b)) { S.p = [x, y]; return true; } return false; };
  const sx = (dx / n) * SPEED * dt / 1.1, sy = (dy / n) * SPEED * dt;
  return tryTo(S.p[0] + sx, S.p[1] + sy) || (sx && tryTo(S.p[0] + sx, S.p[1])) || (sy && tryTo(S.p[0], S.p[1] + sy)) || false;
}
function tick(dt) {
  time.value += dt;
  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx--; if (keys.has('d') || keys.has('arrowright')) mx++;
  if (keys.has('w') || keys.has('arrowup')) my--; if (keys.has('s') || keys.has('arrowdown')) my++;
  if (stick) { mx = stick[0]; my = stick[1]; }
  S.moving = false;
  if (mx || my) {
    S.path = []; const r = (view.yaw * Math.PI) / 180, X = mx * Math.cos(r) + my * Math.sin(r), Y = -mx * Math.sin(r) + my * Math.cos(r);
    S.moving = !!move(X, Y, dt); S.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 'left' : 'right') : my < 0 ? 'up' : 'down';
  } else if (S.path.length) {
    let left = SPEED * dt;
    while (left > 0 && S.path.length) {
      const [x, y] = S.path[0], dx = x - S.p[0], dy = y - S.p[1], d = Math.hypot(dx * 1.1, dy);
      if (d <= left) { S.p = [x, y]; S.path.shift(); left -= d; }
      else { S.p = [S.p[0] + (dx / d) * left, S.p[1] + (dy / d) * left]; left = 0; }
      if (d > 0.01) { const r = (view.yaw * Math.PI) / 180, vx = dx * Math.cos(r) - dy * Math.sin(r), vy = dx * Math.sin(r) + dy * Math.cos(r); const nd = Math.abs(vx) > Math.abs(vy) * 0.95 ? (vx < 0 ? 'left' : 'right') : vy < 0 ? 'up' : 'down'; if (nd === S.want) { if ((S.wantT += dt) > 0.12) S.dir = nd; } else { S.want = nd; S.wantT = 0; } }
    }
    S.moving = true;
  }
  if (S.moving) S.phase += dt * 7.5; else S.phase = 0;
  // Mitchy keeps a little behind, on the same way
  const last = S.trail[S.trail.length - 1]; if (!last || Math.hypot(last[0] - S.p[0], last[1] - S.p[1]) > 0.15) S.trail.push([...S.p]);
  const far = Math.hypot(S.c[0] - S.p[0], S.c[1] - S.p[1]); let cm = false;
  if (far > 2.6 && S.trail.length) { let left = SPEED * 1.08 * dt; while (left > 0 && S.trail.length > 1) { const [x, y] = S.trail[0], d = Math.hypot(x - S.c[0], y - S.c[1]); if (d <= left) { S.c = [x, y]; S.trail.shift(); left -= d; } else { S.c = [S.c[0] + ((x - S.c[0]) / d) * left, S.c[1] + ((y - S.c[1]) / d) * left]; left = 0; } } cm = true; }
  S.cPhase = cm ? S.cPhase + dt * 9 : 0;
}
function place(obj, p, hop) { const tx = p[0] + 1, ty = p[1] + 2.75; obj.position.set(tx * AX, floor(tx, ty) + hop, ty); }
const v = new THREE.Vector3();
function draw(dt) {
  const { hero, cat, frames } = parts, f = S.moving ? frames[S.dir] : frames.idle;
  const map = f[Math.floor(S.phase) % f.length]; if (hero.material.map !== map) hero.material.map = map;
  place(hero, S.p, S.moving ? Math.abs(Math.sin(S.phase * Math.PI / 2)) * 0.12 : 0); place(cat, S.c, Math.abs(Math.sin(S.cPhase)) * 0.28);
  const breathe = S.moving ? 1 : 1 + Math.sin(time.value * 2.6) * 0.012; hero.scale.y = 3.5 * breathe; cat.scale.y = 2.5 * (1 + Math.sin(time.value * 2.2 + 1) * 0.015);
  const at = v.set(hero.position.x, floor(S.p[0] + 1, S.p[1] + 2.75) + 1.2, hero.position.z);
  if (view.free) at.copy(view.free);
  S.look = S.look ? S.look.lerp(at, 1 - Math.exp(-dt * 5)) : at.clone();
  const a = (view.pitch * Math.PI) / 180, b = (view.yaw * Math.PI) / 180;
  cam.fov = view.fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  const D = view.dist * (cam.aspect < 1 ? 1.65 : 1) * (Math.tan((15 * Math.PI) / 180) / Math.tan((view.fov * Math.PI) / 360));
  cam.position.set(S.look.x + Math.sin(b) * Math.cos(a) * D, S.look.y + Math.sin(a) * D, S.look.z + Math.cos(b) * Math.cos(a) * D); cam.lookAt(S.look);
  scene.fog.near = D + 30; scene.fog.far = D + 130;
  // cut-outs turn to the camera and lean back a little, the more so the steeper it looks down
  const lean = -Math.max(0, a - 0.35) * 0.62 - Math.max(0, a - 1.05) * 0.8;
  for (const m of cut) { m.rotation.set(lean, b, 0, 'YXZ'); }
  const mid = v.copy(hero.position).setY(hero.position.y + 1.6).clone(), R = [Math.cos(b), -Math.sin(b)];
  for (const t of trees) { // in front of the player, and covering them on screen?
    const dx = t.position.x - mid.x, dz = t.position.z - mid.z, front = dx * Math.sin(b) + dz * Math.cos(b), side = dx * R[0] + dz * R[1], up = front * Math.tan(a);
    const hid = front > 0.2 && Math.abs(side) < t.scale.x / 2 + 0.6 && up < t.scale.y * 1.05 + 1;
    t.material.opacity += ((hid ? 0.38 : 1) - t.material.opacity) * (1 - Math.exp(-dt * 8)); t.material.depthWrite = t.material.opacity > 0.97;
  }
  sun.target.position.copy(S.look); sun.position.copy(S.look).addScaledVector(SUN, 60);
  const ext = Math.min(80, 20 + view.dist * 0.6); if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); sun.shadow.camera.updateProjectionMatrix(); }
  if (!view.skip) renderer.render(scene, cam);
}
const size = () => renderer.setSize(innerWidth, innerHeight); addEventListener('resize', size); size();
parts = await build();
window.__p = { view, S, route, tick, draw, step, info: renderer.info, THREE };

if (!DEMO) {
  const $ = (id) => document.getElementById(id);
  const put = () => { for (const k of ['pitch', 'yaw', 'dist', 'fov']) { $(k).value = view[k]; $(k + 'V').textContent = Math.round(view[k]) + (k === 'dist' ? '' : '°'); } };
  let goal = null;
  const PRE = { dst: { pitch: 40, yaw: 0, dist: 34, fov: 30 }, flach: { pitch: 24, yaw: 0, dist: 30, fov: 40 }, zwei: { pitch: 78, yaw: 0, dist: 42, fov: 14 }, weit: { pitch: 46, yaw: 22, dist: 95, fov: 30 } };
  document.querySelectorAll('[data-pre]').forEach((b) => b.addEventListener('click', () => (goal = { ...PRE[b.dataset.pre] })));
  for (const k of ['pitch', 'yaw', 'dist', 'fov']) $(k).addEventListener('input', (e) => { goal = null; view[k] = +e.target.value; put(); });
  $('toggle').addEventListener('click', () => { const o = $('panel').classList.toggle('shut'); $('toggle').setAttribute('aria-expanded', String(!o)); });
  addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT' && /^Arrow/.test(e.key)) return; keys.add(e.key.toLowerCase()); if (/^Arrow| /.test(e.key)) e.preventDefault(); });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
  // drag on the picture: turn the camera; a tap: walk there
  const el = renderer.domElement, ray = new THREE.Raycaster(); let drag = null;
  el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, far: 0 }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); if (drag.far > 8) { goal = null; view.yaw = Math.max(-45, Math.min(45, drag.yaw - dx * 0.2)); view.pitch = Math.max(18, Math.min(80, drag.pitch + dy * 0.15)); put(); } });
  el.addEventListener('pointerup', (e) => {
    if (drag && drag.far <= 8) { ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam); const o = ray.ray.origin, d = ray.ray.direction; let t = 0; for (let i = 0; i < 4000; i++) { t += 0.1; if (o.y + d.y * t <= floor((o.x + d.x * t) / AX, o.z + d.z * t)) break; } S.path = route(S.p, [(o.x + d.x * t) / AX - 1, o.z + d.z * t - 2.75]).slice(1); }
    drag = null;
  });
  el.addEventListener('pointercancel', () => (drag = null));
  el.addEventListener('wheel', (e) => { e.preventDefault(); goal = null; view.dist = Math.max(14, Math.min(120, view.dist * (1 + e.deltaY * 0.001))); put(); }, { passive: false });
  put(); let was = performance.now(), n = 0, since = was;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - was) / 1000); was = now;
    if (keys.has('q')) { goal = null; view.yaw = Math.max(-45, view.yaw - 60 * dt); put(); } if (keys.has('e')) { goal = null; view.yaw = Math.min(45, view.yaw + 60 * dt); put(); }
    if (goal) { let d = 0; for (const k in goal) { view[k] += (goal[k] - view[k]) * (1 - Math.exp(-dt * 4)); d += Math.abs(goal[k] - view[k]); } put(); if (d < 0.3) goal = null; }
    tick(dt); draw(dt);
    if (++n && now - since > 500) { $('fps').textContent = Math.round((n * 1000) / (now - since)) + ' Bilder/s'; n = 0; since = now; }
  });
}
document.documentElement.dataset.ready = '1';
