// asciia-bay in 2.5D: the game's own ground picture on a height field, its assets standing on it as
// cut-outs. World units: 1 = 10 px of the 2D view (a tile is 1.2 wide, 1 deep). y is up.
import * as THREE from 'three';
import { AX, makeTerrain } from './terrain.js';
const { world: W, walk: WALK, img: IMG } = window.__BAKED;
const RD = { willReadFrequently: true };
const DEMO = new URLSearchParams(location.search).has('demo') || window.__DEMO;
const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = IMG[n]; });
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

const { cw, ch } = W, hillTop = W.h.map((h, i) => (h > 5 && W.face[i] < 0 ? 1 : 0));
let land; // the ground, made in build()
const ground = (tx, ty) => land.at(tx * AX, ty);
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
  return { h: hillTop[(cy + 1) * cw + cx + 2], conn };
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
renderer.shadowMap.type = THREE.BasicShadowMap; // hard, stepped edges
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
const SUN = new THREE.Vector3(-0.6, 1, 0.72).normalize();
const time = { value: 0 };
const trees = []; const cut = []; // cut-outs that turn to the camera

function tex(src, near = true) {
  const t = src instanceof HTMLCanvasElement ? new THREE.CanvasTexture(src) : new THREE.Texture(src);
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.anisotropy = 8;
  t.magFilter = near ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
// a sprite's material; `sway`: how far its top moves in the wind
function spriteMat(map, sway = 0) {
  const m = new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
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
  // -- the ground: one pixel per cell of the map, and the pond's art without its tree
  const cellsOf = (im, w, h) => { const c = canvasOf(im.width, im.height).getContext('2d', RD); c.drawImage(im, 0, 0); const o = new ImageData(w, h), d = c.getImageData(0, 0, im.width, im.height).data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Math.floor(((y + 0.5) / h) * im.height) * im.width + Math.floor(((x + 0.5) / w) * im.width)) * 4; o.data.set(d.subarray(i, i + 4), (y * w + x) * 4); } return o; };
  const pondIt = W.items.find((i) => i.name === 'pond-island-large'), pondImg = images[W.files[pondIt.key]];
  const cols = W.tree[0].length, rows = W.tree.length, qx = pondImg.width / cols, qy = pondImg.height / rows, pondCells = cellsOf(pondImg, cols, rows);
  const treeC = canvasOf(pondImg.width, pondImg.height), tc = treeC.getContext('2d', RD);
  W.tree.forEach((l, y) => [...l].forEach((k, x) => {
    if (k !== '#') return;
    const R = [Math.floor(x * qx), Math.floor(y * qy), Math.ceil(qx), Math.ceil(qy)]; tc.drawImage(pondImg, ...R, ...R);
    // what the tree hid: water behind the crown, then the islet's shore and grass (the pond's own colours)
    pondCells.data.set(y < 17 ? [59, 147, 178, 255] : y < 18 ? [234, 196, 140, 255] : y < 20 ? [201, 215, 122, 255] : [138, 165, 90, 255], (y * cols + x) * 4);
  }));
  const solid = W.items.filter((i) => /ent house|ent shop|^bench/.test(i.name)).map((i) => [i.x, i.y + i.h * 0.35, i.w, i.h * 0.65]);
  const gi = images['ground.png'], gk = canvasOf(gi.width, gi.height).getContext('2d', RD); gk.drawImage(gi, 0, 0); const gd = gk.getImageData(0, 0, gi.width, gi.height).data;
  land = makeTerrain(W, cellsOf(images['ground.png'], cw, ch), { data: pondCells, cols, rows, x: pondIt.x, y: pondIt.y, w: pondIt.w, h: pondIt.h }, solid, time, DEEP, (x, y) => gd.subarray((Math.floor((y / W.TH) * gi.height) * gi.width + Math.floor((x / W.TW) * gi.width)) * 4).subarray(0, 4));
  scene.add(land.mesh);
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: DEEP }));
  deep.position.set(60, -0.05, 46); scene.add(deep);

  // -- the assets
  const art = {}; // key -> picture cut to what is drawn
  const artOf = (key, image) => (art[key] ??= (() => {
    const cv = canvasOf(image.width, image.height), x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(image, 0, 0);
    const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) if (a[(j * cv.width + i) * 4 + 3] > 127) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
    const out = canvasOf(x1 - x0 + 1, y1 - y0 + 1); out.getContext('2d', RD).drawImage(cv, -x0, -y0);
    return { cv: out, map: tex(out), x0: x0 / cv.width, x1: (x1 + 1) / cv.width, y0: y0 / cv.height, y1: (y1 + 1) / cv.height, };
  })());
  const card = new THREE.PlaneGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
  // everything that stands is its flat picture, upright in the space; depth comes from the ground, the
  // overlap and the shadows alone
  function stand(a, it, { sway = 0, tall = 1.12, y } = {}) {
    const w = (a.x1 - a.x0) * it.w * AX, h = (a.y1 - a.y0) * it.h * tall;
    const tx = it.x + ((a.x0 + a.x1) / 2) * it.w, ty = it.y + a.y1 * it.h;
    const m = new THREE.Mesh(card, (a.mat ??= spriteMat(a.map, sway / Math.max(1, h))));
    m.scale.set(w, h, 1); m.position.set(tx * AX, y ?? floor(tx, ty - 0.15) - 0.03, ty); m.castShadow = true;
    cut.push(m); scene.add(m); return m;
  }
  // trees: each with its own material, so one standing in front of the player can fade
  const tall = (...q) => { const t = stand(...q); t.material = t.material.clone(); t.material.onBeforeCompile = q[0].mat.onBeforeCompile; t.material.customProgramCacheKey = q[0].mat.customProgramCacheKey; t.material.transparent = true; t.material.alphaTest = 0.2; trees.push(t); };
  // flowers and garden beds lie on the ground, tilted with it
  function lay(a, it, size = 1) {
    const w = (a.x1 - a.x0) * it.w * AX * size, h = (a.y1 - a.y0) * it.h * size * 1.15, x = (it.x + ((a.x0 + a.x1) / 2) * it.w) * AX, z = it.y + ((a.y0 + a.y1) / 2) * it.h, e = 0.35;
    a.flat ??= new THREE.MeshLambertMaterial({ map: a.map, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), a.flat), n = new THREE.Vector3((land.at(x - e, z) - land.at(x + e, z)) / (2 * e), 1, (land.at(x, z - e) - land.at(x, z + e)) / (2 * e)).normalize();
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); m.position.set(x, land.at(x, z), z).addScaledVector(n, 0.05); m.receiveShadow = true; scene.add(m);
  }
  for (const it of W.items) {
    const n = it.name, f = W.files[it.key];
    if (!f || /hotspot|badge|pond|boardwalk|bridge/.test(n)) continue;
    if (/ent cat/.test(n)) continue;
    const a = artOf(it.key, images[f]);
    if (/flower|garden-slot/.test(n)) lay(a, it, /flower/.test(n) ? 1.1 : 1);
    else if (/palm/.test(n)) tall(a, it, { sway: 0.35, tall: 1.3 });
    else if (/grass/.test(n)) stand(a, it, { sway: 0.22, tall: 1.25 });
    else stand(a, it);
  }
  tall(artOf('pondtree', treeC), pondIt, { sway: 0.16, tall: 1.15, y: land.pondY + 0.35 });

  // -- piers and the bridge: boards lying flat, posts standing in the water
  const wood = new THREE.MeshBasicMaterial({ color: '#7a5840' });
  const postIt = W.items.filter((i) => i.name === 'ent bridge')[1], posts = artOf(postIt.key, images[W.files[postIt.key]]).cv; // the game's own picture of the front posts
  const pd = posts.getContext('2d', RD).getImageData(0, 0, posts.width, posts.height).data; let pw = 0; while (pd[(Math.floor(posts.height / 2) * posts.width + pw) * 4 + 3] > 127) pw++;
  const one = canvasOf(pw, Math.round(posts.height * 0.8)); one.getContext('2d', RD).drawImage(posts, 0, 0); const postMat = spriteMat(tex(one));
  const decks = [W.items.find((i) => i.name === 'boardwalk-tiles'), ...W.items.filter((i) => i.name === 'ent bridge' || /boardwalk-tiles-mirr/.test(i.name))];
  DECKS.forEach((d, n) => {
    const it = decks.find((q) => q && d.x0 >= q.x - 0.5 && d.x1 <= q.x + q.w + 0.5 && d.y0 >= q.y - 0.5 && d.y1 <= q.y + q.h + 0.5), im = images[W.files[it.key]];
    const y0 = Math.max(d.y0, it.y), sx = ((d.x0 - it.x) / it.w) * im.width, sy = ((y0 - it.y) / it.h) * im.height, sw = ((d.x1 - d.x0) / it.w) * im.width, sh = ((Math.min(d.y1, it.y + it.h) - y0) / it.h) * im.height;
    const cv = canvasOf(Math.round(sw), Math.round(sh)); const k = cv.getContext('2d', RD); k.fillStyle = '#b08a64'; k.fillRect(0, 0, cv.width, cv.height); k.drawImage(im, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    // the front posts painted over the boards: covered with boards from beside them
    if (d.up) for (const p of [0.2, 0.52, 0.85].map((q) => (n === 2 ? 1 - q : q))) k.drawImage(cv, (p + 0.07) * cv.width, cv.height * 0.6, cv.width * 0.075, cv.height * 0.4, (p - 0.04) * cv.width, cv.height * 0.6, cv.width * 0.09, cv.height * 0.4);
    const w = (d.x1 - d.x0) * AX, h = d.y1 - d.y0, X = ((d.x0 + d.x1) / 2) * AX, Z = (d.y0 + d.y1) / 2;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex(cv) }));
    b.position.set(X, DECK_Y, Z); b.castShadow = b.receiveShadow = true; scene.add(b);
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.24), wood); edge.position.set(X, DECK_Y - 0.12, d.y1); scene.add(edge);
    for (const s of [0.07, 0.5, 0.93]) for (const e of [-1, 1]) {
      const post = new THREE.Mesh(card, postMat), along = s - 0.5; post.scale.set(0.5, 1.45, 1);
      post.position.set(d.up ? X + along * w : X + e * (w / 2 + 0.12), -0.35, d.up ? Z + e * (h / 2 + 0.06) : Z + along * h); post.castShadow = true; cut.push(post); scene.add(post);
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
const view = { pitch: 40, yaw: 0, dist: 32, fov: 30 }; // fixed angle; only the distance changes, a little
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
function place(obj, p, hop) { const tx = p[0] + 1, ty = p[1] + 2.75; const a = (view.pitch * Math.PI) / 180; obj.position.set(tx * AX, floor(tx, ty) + hop + Math.sin(a) * 0.7, ty + Math.cos(a) * 0.7); } // a step towards the camera: same place on screen, never cut by the slope behind
const v = new THREE.Vector3();
function draw(dt) {
  const { hero, cat, frames } = parts, f = S.moving ? frames[S.dir] : frames.idle;
  const map = f[Math.floor(S.phase) % f.length]; if (hero.material.map !== map) hero.material.map = map;
  place(hero, S.p, S.moving ? Math.abs(Math.sin(S.phase * Math.PI / 2)) * 0.12 : 0); place(cat, S.c, Math.abs(Math.sin(S.cPhase)) * 0.28);
  const breathe = S.moving ? 1 : 1 + Math.sin(time.value * 2.6) * 0.012; hero.scale.y = 3.5 * breathe; cat.scale.y = 2.5 * (1 + Math.sin(time.value * 2.2 + 1) * 0.015);
  const at = v.set(hero.position.x, floor(S.p[0] + 1, S.p[1] + 2.75) + 1.2, hero.position.z - 2.6); // the player a little below the middle: more of what lies ahead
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
const t0 = performance.now(); parts = await build(); console.log('ready in', Math.round(performance.now() - t0), 'ms');
window.__p = { view, S, route, tick, draw, step, info: renderer.info, THREE };

if (!DEMO) {
  const fps = document.getElementById('fps'), near = (d) => (view.dist = Math.max(24, Math.min(46, d)));
  addEventListener('keydown', (e) => { keys.add(e.key.toLowerCase()); if (/^Arrow| /.test(e.key)) e.preventDefault(); });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
  // tap: walk there; two fingers or the wheel: a little nearer or further
  const el = renderer.domElement, ray = new THREE.Raycaster(), down = new Map(); let pinch = null, tap = null;
  const span = () => { const [a, b] = [...down.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  el.addEventListener('pointerdown', (e) => { down.set(e.pointerId, { x: e.clientX, y: e.clientY }); tap = down.size === 1 ? { x: e.clientX, y: e.clientY } : null; pinch = down.size === 2 ? { s: span(), d: view.dist } : null; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!down.has(e.pointerId)) return; down.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch && down.size === 2) near((pinch.d * pinch.s) / Math.max(20, span())); });
  el.addEventListener('pointerup', (e) => {
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12) { ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam); const o = ray.ray.origin, d = ray.ray.direction; let t = 0; for (let i = 0; i < 4000; i++) { t += 0.1; if (o.y + d.y * t <= floor((o.x + d.x * t) / AX, o.z + d.z * t)) break; } S.path = route(S.p, [(o.x + d.x * t) / AX - 1, o.z + d.z * t - 2.75]).slice(1); }
    down.delete(e.pointerId); tap = pinch = null;
  });
  el.addEventListener('pointercancel', (e) => { down.delete(e.pointerId); tap = pinch = null; });
  el.addEventListener('wheel', (e) => { e.preventDefault(); near(view.dist * (1 + e.deltaY * 0.001)); }, { passive: false });
  let was = performance.now(), n = 0, since = was;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - was) / 1000); was = now;
    tick(dt); draw(dt);
    if (++n && now - since > 500) { fps.textContent = Math.round((n * 1000) / (now - since)) + ' Bilder/s'; n = 0; since = now; }
  });
}
document.documentElement.dataset.ready = '1';
