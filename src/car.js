import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const TILT = 0.62, SY = Math.sin(TILT);        // camera angle; screen y = ground z * SY
const COLORS = { red: 0xff5a52, blue: 0x4fb3ff, mint: 0x4fd6a8, pink: 0xff8fc0, yellow: 0xffc933 };
const INK = 0x3b2a35, CREAM = 0xfff4e0;
const { PI, sin, cos, min, max, abs, hypot, exp } = Math;
const clamp = (v, a, b) => min(b, max(a, v));
const wrap = a => Math.atan2(sin(a), cos(a));

// Every screen has its own window, and each window runs this same simulation from the same
// ticks and the same random numbers, so they always agree on where the car is.
let seed = 1;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let screens = [{ x: 0, y: 0, width: innerWidth, height: innerHeight }], me = 0;
// Screens often don't line up. If the straight line to (tx, ty) would leave them, returns the
// spot on the shared edge to drive through instead.
function doorway(tx, ty) {
  const a = carScreen(), b = carScreen(tx, ty); if (a === b) return null;
  const x = st.x * scale, y = st.z * SY * scale, right = b.x >= a.x + a.width - 2, left = b.x + b.width <= a.x + 2;
  const fit = (v, lo, hi) => lo < hi ? clamp(v, lo, hi) : (lo + hi) / 2, past = 40;
  if (right || left) {
    const edge = right ? b.x : b.x + b.width, at = y + (ty - y) * clamp((edge - x) / (tx - x || 1), 0, 1);
    const lo = max(a.y, b.y), hi = min(a.y + a.height, b.y + b.height), go = fit(at, lo + 90 * scale, hi - 40 * scale);
    // line up on this side first, then cross
    const step = (y > lo && y < hi ? past : -past) * (right ? 1 : -1);
    return abs(go - at) > 1 ? { x: edge + step, y: go } : null;
  }
  const down = b.y >= a.y, edge = down ? b.y : b.y + b.height, at = x + (tx - x) * clamp((edge - y) / (ty - y || 1), 0, 1);
  const lo = max(a.x, b.x), hi = min(a.x + a.width, b.x + b.width), go = fit(at, lo + 60 * scale, hi - 60 * scale);
  const step = (x > lo && x < hi ? past : -past) * (down ? 1 : -1);
  return abs(go - at) > 1 ? { x: go, y: edge + step } : null;
}
// the screen the car is on, or the closest one
function carScreen(x = st.x * scale, y = st.z * SY * scale) {
  const off = d => hypot(x - clamp(x, d.x, d.x + d.width), y - clamp(y, d.y, d.y + d.height));
  return screens.reduce((a, b) => off(b) < off(a) ? b : a);
}

const canvas = document.getElementById('car');
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setClearColor(0, 0);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
scene.add(new THREE.HemisphereLight(0xffffff, 0xd9c2d6, 2.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.9); sun.position.set(-60, 120, 70); scene.add(sun);

const ramp = new THREE.DataTexture(new Uint8Array([150, 215, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const toon = color => new THREE.MeshToonMaterial({ color, gradientMap: ramp });
const flat = color => new THREE.MeshBasicMaterial({ color });
// Dark outline so the car reads on any wallpaper
const outline = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
outline.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 1.5;'); };
// White sticker edge: drawn first and ignoring depth, so it only shows around the silhouette
const sticker = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, depthTest: false, depthWrite: false });
sticker.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 4.2;'); };
sticker.customProgramCacheKey = () => 'sticker';

function add(parent, geo, mat, x, y, z, line = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m);
  if (line) { const e = new THREE.Mesh(geo, sticker); e.renderOrder = -1; m.add(new THREE.Mesh(geo, outline), e); }
  return m;
}
const box = (w, h, l, r) => new RoundedBoxGeometry(w, h, l, 5, r);
const ball = r => new THREE.SphereGeometry(r, 24, 16);

// ---------- the car (front faces +z) ----------
const car = new THREE.Group(), body = new THREE.Group(); scene.add(car); car.add(body);
const paint = toon(COLORS.red), cream = toon(CREAM), rubber = toon(0x4a3c4a), glass = toon(0x9fe0f5);
add(body, box(44, 19, 60, 9), paint, 0, 17, 0);
add(body, box(46, 6, 62, 3), cream, 0, 11, 0);
add(body, box(38, 25, 36, 10), paint, 0, 34, -5);
add(body, box(31, 17, 5, 2.4), glass, 0, 34, 12);
add(body, box(28, 12, 4, 2), glass, 0, 35, -22.5);
for (const s of [-1, 1]) add(body, box(4, 12, 20, 2), glass, s * 18.6, 35, -4);
add(body, box(9, 2, 26, 1), cream, 0, 46.6, -5, false);
add(body, box(36, 3.5, 9, 1.7), cream, 0, 34, -34);
for (const s of [-1, 1]) add(body, box(3.5, 9, 4, 1.5), paint, s * 11, 29, -32);

// face
const eyes = [], pupils = [], lids = [];
for (const s of [-1, 1]) {
  const e = new THREE.Group(); e.position.set(s * 7.4, 34.5, 14.6); body.add(e);
  const white = add(e, ball(6.4), flat(0xffffff), 0, 0, 0, false); white.scale.set(1, 1.14, 0.3);
  const p = new THREE.Group(); p.position.z = 1.7; e.add(p);
  add(p, ball(4), flat(INK), 0, 0, 0, false).scale.set(1, 1.15, 0.3);
  add(p, ball(1.5), flat(0xffffff), -1.2, 1.7, 1.2, false).scale.z = 0.3;
  const shut = add(body, new THREE.TorusGeometry(4.6, 1.15, 8, 16, PI), flat(INK), s * 7.4, 36, 16.4, false); shut.rotation.z = PI; shut.scale.y = 0.6; lids.push(shut);
  eyes.push(e); pupils.push(p);
  const lamp = add(body, ball(5), flat(0xfff0a0), s * 14.5, 19, 28.5); lamp.scale.z = 0.5;
  add(body, ball(3.2), flat(0xff9db0), s * 7.6, 15.6, 29.8, false).scale.set(1, 0.65, 0.3);
  add(body, box(7, 5, 3, 1.4), flat(0xff3b4e), s * 14, 19, -29.5);
}
const smile = add(body, new THREE.TorusGeometry(3.6, 0.95, 8, 16, PI), flat(INK), 0, 19.6, 30.6, false); smile.rotation.z = PI;
const gasp = add(body, ball(3.4), flat(INK), 0, 17.6, 30.4, false); gasp.scale.set(0.85, 1.15, 0.3); gasp.visible = false;
add(gasp, ball(1.9), flat(0xff7d8c), 0, -1.2, 2.4, false);

// wheels
const wheels = [];
const profile = [[0, -5], [7, -5], [9.6, -4.3], [11, -2.2], [11, 2.2], [9.6, 4.3], [7, 5], [0, 5]].map(p => new THREE.Vector2(...p));
const tyre = new THREE.LatheGeometry(profile, 28).rotateZ(PI / 2), hub = new THREE.CylinderGeometry(5.6, 5.6, 11.4, 6).rotateZ(PI / 2);
for (const z of [18, -18]) for (const x of [-22, 22]) {
  const pivot = new THREE.Group(); pivot.position.set(x, 11, z); car.add(pivot);
  const w = new THREE.Group(); pivot.add(w); add(w, tyre, rubber, 0, 0, 0); add(w, hub, cream, 0, 0, 0, false);
  wheels.push({ pivot, w, front: z > 0 });
}

// antenna: a springy rod with a glowing ball
const BASE = new THREE.Vector3(-13, 45, -16), ROD = 40;
add(body, ball(3.6), cream, BASE.x, BASE.y, BASE.z);
const rod = new THREE.Mesh(new THREE.BufferGeometry(), flat(INK)); body.add(rod);
const rodEdge = new THREE.Mesh(rod.geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false })); rodEdge.renderOrder = -1; body.add(rodEdge);
const tip = new THREE.Group(); body.add(tip);
const tipMat = toon(0xffd84a); add(tip, ball(7), tipMat, 0, 0, 0);
add(tip, ball(1.8), flat(0xffffff), -2, 3.2, 5, false);
const bend = { x: 0, z: 0, vx: 0, vz: 0 };

// ---------- sprites ----------
function tex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.lineCap = g.lineJoin = 'round'; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const T = {
  shadow: tex(g => { const r = g.createRadialGradient(64, 64, 18, 64, 64, 62); r.addColorStop(0, 'rgba(40,25,45,.42)'); r.addColorStop(1, 'rgba(40,25,45,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }),
  dust: tex(g => { g.fillStyle = '#fff8ec'; g.strokeStyle = '#b9a6ad'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.stroke(); }),
  heart: tex(g => { g.fillStyle = '#ff5f8f'; g.strokeStyle = '#3b2a35'; g.lineWidth = 9; g.beginPath(); g.moveTo(64, 108); g.bezierCurveTo(-14, 56, 26, 6, 64, 42); g.bezierCurveTo(102, 6, 142, 56, 64, 108); g.fill(); g.stroke(); }),
  z: tex(g => { g.beginPath(); g.moveTo(34, 32); g.lineTo(94, 32); g.lineTo(34, 96); g.lineTo(94, 96); g.strokeStyle = '#3b2a35'; g.lineWidth = 30; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 14; g.stroke(); }),
  star: tex(g => { g.fillStyle = '#ffd84a'; g.strokeStyle = '#3b2a35'; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? 25 : 54; g.lineTo(64 + cos(a) * q, 66 + sin(a) * q); } g.closePath(); g.fill(); g.stroke(); }),
  bang: tex(g => { g.beginPath(); g.moveTo(64, 26); g.lineTo(64, 70); g.moveTo(64, 101); g.lineTo(64, 102); g.strokeStyle = '#3b2a35'; g.lineWidth = 36; g.stroke(); g.strokeStyle = '#ffd84a'; g.lineWidth = 19; g.stroke(); }),
  drop: tex(g => { g.fillStyle = '#7fd0ff'; g.strokeStyle = '#3b2a35'; g.lineWidth = 9; g.beginPath(); g.moveTo(64, 14); g.quadraticCurveTo(108, 70, 98, 88); g.arc(64, 82, 34, 0.15, PI - 0.15); g.quadraticCurveTo(20, 66, 64, 14); g.fill(); g.stroke(); }),
  wave: tex(g => { for (const [w, c] of [[17, '#3b2a35'], [8, '#ffd84a']]) for (const m of [0, PI]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(64, 64, 48, m - .65, m + .65); g.stroke(); } }),
};
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(86, 104).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: T.shadow, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
shadow.position.y = 0.2; shadow.renderOrder = -2; scene.add(shadow);

// battery sign that floats beside the antenna
const batteryTex = (fill, w, bolt) => tex(g => {
  g.fillStyle = '#fff'; g.strokeStyle = '#3b2a35'; g.lineWidth = 8;
  g.beginPath(); g.roundRect(104, 50, 14, 28, 5); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(8, 32, 98, 64, 16); g.fill(); g.stroke();
  g.fillStyle = fill; g.beginPath(); g.roundRect(20, 44, w, 40, 7); g.fill();
  if (bolt) { g.fillStyle = '#ffd84a'; g.lineWidth = 6; g.beginPath(); [[64, 14], [34, 70], [56, 70], [48, 114], [82, 54], [60, 54]].forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); g.stroke(); }
});
T.low = batteryTex('#ff3b4e', 20); T.charge = batteryTex('#4fd67a', 74, true);
const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.low, transparent: true, depthWrite: false })); sign.visible = false; scene.add(sign);

// break reminder board
const NOTES = [['Drink water!', '#4fb3ff'], ['Time to stretch!', '#4fd6a8'], ['Rest your eyes!', '#ff8fc0']];
const boardTex = NOTES.map(([text, color]) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 144; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(2, 2, 508, 140, 50); g.fill();
  g.fillStyle = '#fff8ec'; g.strokeStyle = '#3b2a35'; g.lineWidth = 9; g.beginPath(); g.roundRect(16, 16, 480, 112, 38); g.fill(); g.stroke();
  g.fillStyle = color; g.strokeStyle = '#3b2a35'; g.lineWidth = 7; g.beginPath(); g.arc(70, 72, 22, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#3b2a35'; g.font = '800 46px "Segoe UI", sans-serif'; g.textBaseline = 'middle'; g.fillText(text, 110, 72, 366);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
});
const board = new THREE.Sprite(new THREE.SpriteMaterial({ map: boardTex[0], transparent: true, depthWrite: false, depthTest: false })); board.visible = false; board.renderOrder = 5; scene.add(board);
let note = -1;
function remind() { note = (note + 1) % NOTES.length; board.material.map = boardTex[note]; st.remind = 20; st.still = 0; st.nudge = 0; }

// ---------- fuel cans: modelled in 3D, photographed once, then shown as pictures anywhere on screen ----------
const canModel = new THREE.Group(); canModel.rotation.y = 0.45;
const orange = toon(0xff9a3c);
add(canModel, box(28, 32, 15, 5), orange, 0, 17, 0);
add(canModel, box(17, 4, 6, 1.8), orange, -3, 39, 0);
for (const x of [-9.5, 3.5]) add(canModel, box(4, 9, 6, 1.6), orange, x, 35, 0);
add(canModel, new THREE.CylinderGeometry(3.4, 3.4, 9, 16).rotateZ(-0.55), cream, 12, 36, 0);
add(canModel, box(19, 19, 3, 1.2), cream, 0, 17, 7.2, false);
add(canModel, ball(4.6), flat(0xff5a52), 0, 14.5, 9, false).scale.z = 0.25;
add(canModel, new THREE.ConeGeometry(4.1, 8.5, 20), flat(0xff5a52), 0, 20.6, 9, false).scale.z = 0.25;
let canPic = ''; const cans = [];
function photographCan() {
  const seen = scene.children.filter(o => o.visible && !o.isLight); seen.forEach(o => { o.visible = false; });
  scene.add(canModel); renderer.render(scene, camera); canPic = canvas.toDataURL();
  scene.remove(canModel); seen.forEach(o => { o.visible = true; });
}
function dropCan(x, y) {
  if (cans.length >= 5) return;
  const d0 = x === undefined ? screens[Math.floor(rnd() * screens.length)] : carScreen(x, y), m = 90 * scale, L = d0.x + m, R = d0.x + d0.width - m, U = d0.y + m, D = d0.y + d0.height - m;
  // falls on a random screen; if he's on another one he has to go and get it
  if (x === undefined && d0 !== carScreen()) { x = L + rnd() * (R - L); y = U + rnd() * (D - U); }
  if (x === undefined) {
    const a = rnd() * 2 * PI, d = 220 + rnd() * 220;
    x = st.x * scale + cos(a) * d; y = st.z * SY * scale + sin(a) * d;
    if (x < L || x > R) x = 2 * st.x * scale - x;
    if (y < U || y > D) y = 2 * st.z * SY * scale - y;
  }
  x = clamp(x, L, R); y = clamp(y, U, D + 50 * scale);
  const el = document.createElement('div'), img = new Image(), sh = document.createElement('i');
  img.src = canPic; el.className = 'can'; el.append(sh, img); document.body.append(el);
  cans.push({ el, img, sh, x: x / scale, z: y / SY / scale, up: (y - d0.y) / scale / cos(TILT) + 60, v: 0, eaten: 0 });
  drawCans(); // place it now, or it flashes in the corner for a frame
  st.still = 0;
}
function drawCans() {
  for (const c of cans) {
    const s = scale * (1 - c.eaten), sx = c.x * scale, sy = c.z * SY * scale, o = screens[me];
    c.el.style.transform = `translate(${sx - o.x}px, ${sy - o.y}px)`; c.el.style.zIndex = sy > st.z * SY * scale ? 3 : 1;
    // the can stands 25 units below the picture's centre
    c.img.style.cssText = `width:${S}px;height:${S}px;left:${-S / 2}px;top:${-S / 2 - 25 * cos(TILT) * scale}px;transform-origin:50% ${S / 2 + 25 * cos(TILT) * scale}px;transform:translateY(${-c.up * cos(TILT) * scale}px) rotate(${c.eaten * 50 * (c.x > st.x ? -1 : 1)}deg) scale(${s / scale})`;
    c.sh.style.cssText = `width:${50 * s}px;height:${24 * s}px;margin:${-12 * s}px ${-25 * s}px;opacity:${clamp(1 - c.up / 350, 0.15, 1)}`;
  }
}

const bits = [];
function emit(kind, x, y, z, o) {
  if (bits.length > 50) return;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T[kind], transparent: true, depthWrite: false }));
  scene.add(s); bits.push({ s, x, y, z, vx: 0, vy: 0, vz: 0, life: 1, from: 8, to: 20, t: 0, ...o });
}

// ---------- behaviour ----------
const VIEW = 440;                              // car-sized units visible across the canvas
let scale = 1, S = VIEW, mode = 'follow', parked = false;
const st = { x: 200, z: 300, h: 0, v: 0, steer: 0, hop: 0, vhop: 0, spin: 0, still: 0, t: 0, near: true, dustT: 0, waveT: 0, zT: 0, blink: 2, pitch: 0, roll: 0, sleep: 0, dizzy: 0, turbo: 0, low: false, tired: 0, charge: 0, cough: 2, remind: 0, nudge: 0, held: null, dropped: false, slide: null, sway: 0, vsway: 0, ex: null, called: 0, notice: 0, shrug: 0, lift: 0, squish: 0, vsquish: 0, sweatT: 0 };
const cur = { x: 200, y: 200, dir: 0, flips: 0, flipT: 0, idle: 9 };

function resize() {
  S = Math.round(VIEW * scale);
  renderer.setPixelRatio(min(2, window.devicePixelRatio || 1) * (window.devicePixelRatio > 1.4 ? 1 : 1.5));
  renderer.setSize(S, S);
  const h = VIEW / 2; Object.assign(camera, { left: -h, right: h, top: h, bottom: -h });
  camera.position.set(0, sin(TILT) * 600 + 25, cos(TILT) * 600); camera.lookAt(0, 25, 0); camera.updateProjectionMatrix();
}
function setCursor(p) {
  const dx = p.x - cur.x;
  if (abs(dx) > 14 && Math.sign(dx) !== cur.dir) { cur.dir = Math.sign(dx); cur.flips++; cur.flipT = 0.35; }
  if (hypot(dx, p.y - cur.y) > 2) st.still = 0;
  if (dx || p.y !== cur.y) cur.idle = 0;
  cur.x = p.x; cur.y = p.y;
}
// ---------- exploring: he picks somewhere to go, drives there, looks around, repeats ----------
const newTrip = wait => ({ path: [], wait, nap: false, road: false, hopT: 2, look: { x: 0, z: 40 } });
function planTrip(ex) {
  const here = carScreen(), others = screens.filter(d => d !== here), roll = rnd(), m = 80 * scale;
  const spot = d => ({ x: d.x + m + rnd() * max(0, d.width - 2 * m), y: d.y + 110 * scale + rnd() * max(0, d.height - 150 * scale) });
  ex.nap = ex.road = false;
  if (roll < (st.low ? 0.35 : 0.1)) { ex.nap = true; ex.wait = 14 + rnd() * 12; return; }
  if (roll < 0.5) { // the bottom edge of the screen, which is the top of the taskbar
    const y = here.y + here.height - 17 * scale, x = clamp(st.x * scale, here.x + m, here.x + here.width - m), mid = here.x + here.width / 2;
    const far = x < mid ? mid + rnd() * (here.width / 2 - m) : mid - rnd() * (here.width / 2 - m);
    ex.path = [{ x: x + (far > x ? 50 : -50) * scale, y }, { x: far, y }];
    if (rnd() < 0.4) ex.path.push({ x, y });
    ex.road = true;
  } else if (others.length && roll < 0.68) ex.path = [spot(others[Math.floor(rnd() * others.length)])];
  else ex.path = [spot(here)];
}
function explore(dt) {
  const ex = st.ex || (st.ex = newTrip(0.8));
  if (!ex.path.length && (ex.wait -= dt) <= 0) planTrip(ex);
  // the mouse sitting still shouldn't put him to sleep here; only his own naps do
  st.still = ex.nap && ex.wait > 1 ? max(st.still, 14.1) : 0;
  if (ex.road && !st.near && st.v > 120 && (ex.hopT -= dt) < 0) { ex.hopT = 1.5 + rnd() * 3; if (!st.hop) st.vhop = 120; }
  return ex;
}
function arrived(ex) {
  ex.path.shift(); if (ex.path.length) return;
  ex.wait = 1.5 + rnd() * 3.5; ex.road = false; ex.look = { x: (rnd() - 0.5) * 500, z: (rnd() - 0.3) * 160 };
  if (rnd() < 0.25) emit('heart', st.x, 85, st.z, { vy: 40, from: 10, to: 20 });
}

// picking the car up with the mouse
function touching(p) {
  const x = (p.x - st.x * scale) / scale, y = (p.y - st.z * SY * scale) / scale;
  return abs(x) < 42 && y > -58 && y < 20 || abs(x) < 24 && y > -94 && y < 20;
}
function grab() {
  if (mode === 'follow' || st.held) return;
  st.held = { ox: st.x * scale - cur.x, oy: st.z * SY * scale - cur.y, x: cur.x, vx: 0 };
  st.slide = null; st.v = 0; st.vhop = 0; st.still = 0;
  st.vsquish = 5; st.sweatT = 0.5; emit('bang', st.x + 34, 74, st.z, { vy: 26, from: 16, to: 34, life: 0.7 });
}
function release() {
  if (!st.held) return;
  const d = carScreen(cur.x, cur.y); st.held = null; st.ex = newTrip(1.6); st.dropped = true; st.vhop = 0; st.still = 0;
  // land fully on the screen it was dropped on
  st.slide = { x: clamp(st.x * scale, d.x + 45 * scale, d.x + d.width - 45 * scale) / scale, z: clamp(st.z * SY * scale, d.y + 90 * scale, d.y + d.height - 18 * scale) / SY / scale };
}
function happy() {
  if (st.hop > 0 || st.spin) return;
  st.vhop = 190; st.spin = 2 * PI;
  for (let i = 0; i < 4; i++) emit('heart', st.x + (i - 1.5) * 16, 60, st.z, { vx: (i - 1.5) * 22, vy: 55 + (i % 2) * 20, from: 12, to: 20, life: 1.1 });
}

// dizzy stars orbit the roof after a hard shake
const stars = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.star, transparent: true, depthWrite: false })); s.scale.setScalar(17); s.visible = false; scene.add(s); return s; });
function dizzy() { if (!st.dizzy) { st.dizzy = 2.6; st.spin = 6 * PI; } }

// battery: tired at 20% or less, perks up when plugged in
let preview = 0;
function battery(level, charging) {
  const low = !charging && level <= (st.low ? 0.25 : 0.2);
  if (st.low && !low && charging) { st.charge = 5; happy(); }
  st.low = low;
}

function step(dt) {
  st.t += dt; st.still += dt; cur.idle += dt;
  const beside = mode !== 'explore' || hypot(cur.x / scale - st.x, cur.y / SY / scale - st.z) < 200;
  if (cur.flips >= 9 && beside) { cur.flips = 0; dizzy(); }                       // hard shake
  if ((cur.flipT -= dt) < 0) { if (cur.flips >= 4 && !st.dizzy) { if (!beside) st.called = 12; else happy(); } cur.flips = 0; } // gentle shake
  st.dizzy = max(0, st.dizzy - dt); const woozy = min(1, st.dizzy);

  // drive on the ground plane, stopping just short of the pointer
  let can = null;
  for (const c of cans) {
    if (c.up > 0 || c.v) { c.v -= 1500 * dt; c.up += c.v * dt; if (c.up <= 0) { c.up = 0; c.v = c.v < -160 ? -c.v * 0.32 : 0; } }
    const d = hypot(c.x - st.x, c.z - st.z); if (!can || c.eaten || (!can.eaten && d < can.d)) { can = c; } c.d = d;
  }
  if (st.held) can = null;
  // while exploring, a mouse shake or a break reminder brings him over for a bit
  if (st.called) { st.called = max(0, st.called - dt); if (!st.called) st.ex = newTrip(0.5); }
  const ex = mode === 'explore' && !can && !st.held && !st.called && !st.remind ? explore(dt) : null, trip = ex && ex.path[0];
  const stop = can ? 58 : ex ? 14 : 82, start = can ? 60 : ex ? 15 : 125;
  const tx = can ? can.x : trip ? trip.x / scale : cur.x / scale, tz = can ? can.z : trip ? trip.y / SY / scale : cur.y / SY / scale;
  let dx = tx - st.x, dz = tz - st.z, dist = hypot(dx, dz);
  const door = !st.near && screens.length > 1 && doorway(tx * scale, tz * SY * scale);
  if (door) { const gx = door.x / scale, gz = door.y / SY / scale; dx = gx - st.x; dz = gz - st.z; dist = hypot(dx, dz) + hypot(tx - gx, tz - gz); }
  if (ex && !trip) { dx = ex.look.x; dz = ex.look.z; }
  // a pointer moving up to him makes him stop and look, so he can be picked up; after a while he shrugs and drives on
  const wasNoticing = st.notice > 0; st.notice = max(0, st.notice - dt); st.shrug = max(0, st.shrug - dt);
  if (mode === 'explore' && !st.held) {
    const px = cur.x / scale - st.x, pz = cur.y / SY / scale - st.z;
    if (touching(cur) && cur.idle < 6) st.notice = max(st.notice, 0.5);
    else if (ex && !wasNoticing && !st.shrug && cur.idle < 0.3 && hypot(px, pz + 40) < 130) st.notice = 2.5;
    if (wasNoticing && !st.notice) st.shrug = 5;
    if (st.notice) { dx = px; dz = pz; }
  } else st.notice = 0;
  const stay = st.held || parked && !can || ex && !trip || st.notice > 0;
  if (can) st.still = 0;
  if (can && (can.eaten || (st.near && dist <= start && can.up === 0 && st.v < 60 && !st.dizzy))) {
    can.eaten += dt / 1.1;                                    // glug glug
    if ((st.dustT -= dt) < 0) { st.dustT = 0.16; emit('dust', can.x, 34, can.z, { vy: 38, vx: (rnd() - 0.5) * 40, from: 4, to: 10, life: 0.5 }); }
    if (can.eaten >= 1) { can.el.remove(); cans.splice(cans.indexOf(can), 1); st.turbo = 6; happy(); }
  }
  const eating = !!(can && can.eaten);
  if (eating) st.near = true;
  else if (!stay && dist > (st.near ? start : stop)) st.near = false;
  else if (!st.near && (stay || dist <= stop)) { st.near = true; if (st.notice) st.v *= 0.5; else if (trip) arrived(ex); else if (!stay && !can && st.v > 140) { st.vhop = 85; emit('heart', st.x, 85, st.z, { vy: 40, from: 10, to: 20 }); } }
  const v0 = st.v; let turn = 0;
  if (st.dizzy) st.v *= exp(-dt * 8);
  else if (!st.near) {
    const err = wrap(Math.atan2(dx, dz) - st.h);
    turn = clamp(err * 7, -6.5, 6.5);
    const top = trip ? (st.turbo ? 620 : ex.road ? 330 : 270) : (st.turbo ? 1700 : 1100) + clamp(dist - 700, 0, 1300) * 0.8;
    const want = clamp((dist - stop + 22) * 3.4, 70, top) * (1 - 0.6 * st.tired) * max(0.16, cos(err));
    st.v += (want - st.v) * (1 - exp(-dt * (want > st.v ? 4.5 : 9)));
  } else {
    st.v *= exp(-dt * 11);
    // once stopped, swing round so its face looks at you
    if (st.v < 25) turn = clamp(wrap((can ? Math.atan2(dx, dz) : clamp(dx / 260, -0.6, 0.6)) - st.h) * 5, -5, 5);
  }
  st.h = wrap(st.h + turn * dt);
  st.x += sin(st.h) * st.v * dt; st.z += cos(st.h) * st.v * dt;
  let tug = 0;
  if (st.held) {
    const g = st.held, vx = g.vx + ((cur.x - g.x) / scale / max(dt, 0.004) - g.vx) * (1 - exp(-dt * 16));
    tug = clamp((vx - g.vx) / max(dt, 0.004), -9000, 9000); g.vx = vx; g.x = cur.x;
    st.x = (cur.x + g.ox) / scale; st.z = (cur.y + g.oy) / SY / scale; st.v = 0; st.still = 0;
  } else if (st.slide) {
    const k = 1 - exp(-dt * 14); st.x += (st.slide.x - st.x) * k; st.z += (st.slide.z - st.z) * k;
    if (hypot(st.slide.x - st.x, st.slide.z - st.z) < 0.5) st.slide = null;
  }
  // stretches as it leaves the ground, squishes when it lands
  st.lift += ((st.held ? 1 : 0) - st.lift) * (1 - exp(-dt * (st.held ? 12 : 20)));
  st.vsquish += (((st.held ? 0.13 : 0) - st.squish) * 260 - st.vsquish * 11) * dt; st.squish = clamp(st.squish + st.vsquish * dt, -0.32, 0.32);
  if (!st.held && abs(st.squish) < 0.002 && abs(st.vsquish) < 0.03) st.squish = st.vsquish = 0;
  if (st.held && abs(st.held.vx) > 260 && (st.sweatT -= dt) < 0) { const s = -Math.sign(st.held.vx); st.sweatT = 0.16; emit('drop', st.x + s * 24, 72, st.z, { vx: s * 70, vy: 34, from: 9, to: 15, life: 0.5 }); }
  // dangles like a toy held by its roof
  st.vsway += ((st.held ? clamp(-st.held.vx / 1500, -0.5, 0.5) - st.sway : -st.sway * 2.5) * 130 - st.vsway * (st.held ? 7 : 16)) * dt; st.sway += st.vsway * dt;
  if (!st.held && abs(st.sway) < 0.002 && abs(st.vsway) < 0.02) st.sway = st.vsway = 0;
  const acc = clamp((st.v - v0) / max(dt, 1e-3), -2500, 2500), side = turn * st.v;
  st.steer += (clamp(turn * 0.22, -0.55, 0.55) - st.steer) * (1 - exp(-dt * 14));

  // squishy suspension
  st.pitch += (clamp(-acc / 9000, -0.16, 0.16) - st.pitch) * (1 - exp(-dt * 10));
  st.roll += (clamp(side / 26000, -0.17, 0.17) - st.roll) * (1 - exp(-dt * 10));
  if (st.held) st.hop += (32 - st.hop) * (1 - exp(-dt * 14));
  else if (st.vhop || st.hop > 0) { st.hop += st.vhop * dt; st.vhop -= 620 * dt; if (st.hop <= 0) {
      st.hop = 0; st.vhop = 0;
      if (st.dropped) { st.dropped = false; st.vhop = 75; st.vsquish = -7; for (const s of [-1, 1]) for (const k of [0, 1]) emit('dust', st.x + s * 26, 5, st.z + 8, { vx: s * (40 + k * 35), vy: 12 + k * 14, from: 7, to: 20, life: 0.45 }); }
    } }
  if (st.spin) st.spin = max(0, st.spin - dt * 10.5);
  const drowsy = st.near && st.still > 7 && !st.dizzy, asleep = drowsy && st.still > 14; st.sleep += ((asleep ? 1 : drowsy ? 0.45 : 0) - st.sleep) * (1 - exp(-dt * (drowsy ? 2 : 8)));
  preview = max(0, preview - dt); st.turbo = max(0, st.turbo - dt); st.charge = max(0, st.charge - dt);
  const low = st.low || preview > 0; st.tired += ((low && !st.turbo ? 1 : 0) - st.tired) * (1 - exp(-dt * 3));
  sign.visible = low || st.charge > 0;
  if (sign.visible) {
    sign.material.map = low ? T.low : T.charge; sign.material.opacity = low ? 0.65 + 0.35 * sin(st.t * 5) : min(1, st.charge);
    sign.scale.setScalar(38); sign.position.set(30, 86 + sin(st.t * 2.5) * 3 + st.hop, 0);
  }
  if (low && (st.cough -= dt) < 0) { st.cough = 3 + rnd() * 3; if (!st.hop && !asleep) st.vhop = 45; for (let i = 0; i < 3; i++) emit('dust', st.x - sin(st.h) * 36, 14, st.z - cos(st.h) * 36, { vy: 26 + i * 12, vx: (i - 1) * 16, from: 6, to: 20, life: 0.8 }); }
  st.remind = max(0, st.remind - dt); board.visible = st.remind > 0;
  if (board.visible) {
    st.still = 0;
    const pop = min(1, (20 - st.remind) * 4, st.remind * 4), d = carScreen(), L = d.x / scale + 88, R = (d.x + d.width) / scale - 88;
    board.scale.set(170 * pop + 0.01, 48 * pop + 0.01, 1);
    // keep the board on screen: slide sideways near edges, go underneath near the top
    board.position.set(clamp(st.x, L, max(L, R)) - st.x, st.z * SY - d.y / scale < 165 ? -52 : 142 + sin(st.t * 2.2) * 2, 0);
    if ((st.nudge -= dt) < 0 && st.near) { st.nudge = 2.2; if (!st.hop) st.vhop = 110; }
  }
  const breathe = eating ? sin(st.t * 24) * 0.05 : st.near ? sin(st.t * (asleep ? 1.8 : 4.2)) * 0.022 : sin(st.t * 38) * 0.008 * min(1, st.v / 200);

  car.rotation.y = st.h + st.spin; car.position.y = st.hop; car.rotation.z = st.sway; car.position.x = sin(st.sway) * 50;
  body.rotation.set(st.pitch + (eating ? 0.1 : 0) + woozy * cos(st.t * 7) * 0.1, 0, st.roll + woozy * sin(st.t * 7) * 0.14); body.position.y = -3.5 * max(st.sleep, st.tired * 0.7); { const q = breathe + st.squish; body.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6); } gasp.visible = st.lift > 0.5; smile.visible = !gasp.visible;
  shadow.rotation.y = car.rotation.y; shadow.scale.setScalar(1 - min(0.35, st.hop / 90));
  for (const w of wheels) { w.w.rotation.x += (st.held ? 90 + 60 * sin(st.t * 9 + w.pivot.position.x) : st.v) * dt / 11; if (w.front) w.pivot.rotation.y = st.steer; w.pivot.position.y = 11 - 7 * st.lift + st.lift * 2 * sin(st.t * 11 + w.pivot.position.x + w.pivot.position.z); w.pivot.rotation.z = Math.sign(w.pivot.position.x) * 0.24 * st.lift; }

  // antenna spring reacts to acceleration, cornering and hops
  for (let i = 0, n = 4, d = dt / n; i < n; i++) {
    bend.vz += (-acc * 0.85 - bend.z * 210 - bend.vz * 5.2 + sin(st.t * 3) * 260) * d;
    bend.vx += (-side * 0.75 - tug * 0.25 - bend.x * 210 - bend.vx * 5.2 + st.vhop * 4) * d;
    bend.x = clamp(bend.x + bend.vx * d, -26, 26); bend.z = clamp(bend.z + bend.vz * d, -26, 26);
  }
  const droop = max(st.sleep, st.tired) * 14, bx = bend.x - droop, lean = hypot(bx, bend.z), up = Math.sqrt(max(100, ROD * ROD - lean * lean));
  const end = new THREE.Vector3(BASE.x + bx, BASE.y + up, BASE.z + bend.z);
  rod.geometry.dispose(); rodEdge.geometry.dispose();
  const curve = new THREE.QuadraticBezierCurve3(BASE, new THREE.Vector3(BASE.x, BASE.y + up * 0.6, BASE.z), end);
  rod.geometry = new THREE.TubeGeometry(curve, 12, 1.5, 6); rodEdge.geometry = new THREE.TubeGeometry(curve, 12, 4.2, 6);
  tip.position.copy(end);
  tipMat.color.setHex(low ? 0xff5a52 : st.charge ? 0x5fe08a : 0xffd84a); tipMat.emissive.setHex(low ? 0xff2030 : 0xffa020); tipMat.emissiveIntensity = st.near ? 0.12 : 0.25 + 0.25 * sin(st.t * 14);

  // eyes: look toward the pointer, blink, doze
  st.blink -= dt; if (st.blink < -0.13) st.blink = 1.6 + rnd() * 3;
  const lid = st.held ? 1.22 : min(st.blink < 0 ? 0.08 : 1, 1 - st.sleep * 0.9, 1 - st.tired * 0.42);
  const rel = wrap(Math.atan2(dx, dz) - st.h), lx = sin(rel) * 2.1, ly = st.near ? clamp(-dz / 90, -1, 1) * 2 : 0;
  stars.forEach((s, i) => { s.visible = st.dizzy > 0; const a = st.t * 5 + i * 2.1; s.position.set(cos(a) * 32, 68 + st.hop, sin(a) * 26); s.material.opacity = min(1, st.dizzy * 3); });
  if (st.dizzy) pupils.forEach((p, i) => { const a = st.t * 13 + i * PI; p.position.x = cos(a) * 2.4; p.position.y = sin(a) * 2.8; });
  eyes.forEach((e, i) => { lids[i].visible = e.scale.y < 0.3; e.visible = !lids[i].visible; e.scale.y += (lid - e.scale.y) * min(1, dt * 30); if (!st.dizzy) { pupils[i].position.x += (lx - pupils[i].position.x) * min(1, dt * 10); pupils[i].position.y += (ly - pupils[i].position.y) * min(1, dt * 10); } });

  // dust, radio waves, zzz
  const fx = sin(st.h), fz = cos(st.h);
  if (!eating && (st.dustT -= dt) < 0 && (st.v > 260 || abs(acc) > 900 && st.v > 60)) {
    st.dustT = 0.045; const s = rnd() < 0.5 ? -1 : 1;
    emit('dust', st.x - fx * 32 + fz * 18 * s, 5, st.z - fz * 32 - fx * 18 * s, { vx: -fx * 40, vz: -fz * 40, vy: 22, from: 7, to: 20 + rnd() * 8, life: 0.32 });
  }
  if ((st.waveT -= dt) < 0 && !st.near) { st.waveT = 0.42; emit('wave', 0, 0, 0, { tip: true, from: 18, to: 46, life: 0.6 }); }
  if ((st.zT -= dt) < 0 && asleep) { st.zT = 1.3; emit('z', st.x + 20, 62, st.z, { vx: 11, vy: 24, from: 8, to: 20, life: 2.2 }); }

  scene.updateMatrixWorld(); const tw = tip.getWorldPosition(new THREE.Vector3());
  for (let i = bits.length; i--;) {
    const b = bits[i]; b.t += dt; const k = b.t / b.life;
    if (k >= 1) { scene.remove(b.s); b.s.material.dispose(); bits.splice(i, 1); continue; }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.tip) b.s.position.copy(tw); else b.s.position.set(b.x - st.x, b.y, b.z - st.z);
    b.s.scale.setScalar(b.from + (b.to - b.from) * (1 - (1 - k) ** 2)); b.s.material.opacity = min(1, (1 - k) * 1.8) * (b.tip ? 1 : clamp((VIEW / 2 - 14 - hypot(b.s.position.x, b.s.position.z * SY)) / 50, 0, 1));
  }
}
function draw() {
  drawCans();
  // ground origin sits below canvas centre because the camera aims 25 units up
  const o = screens[me], x = st.x * scale - o.x - S / 2, y = st.z * SY * scale - o.y - S / 2 - 25 * cos(TILT) * scale;
  const seen = x > -S && y > -S && x < o.width && y < o.height;
  canvas.style.display = seen ? '' : 'none';
  if (!seen) return;
  renderer.render(scene, camera);
  canvas.style.transform = `translate(${x}px, ${y}px)`;
}
function settings(s) {
  paint.color.setHex(COLORS[s.color] || COLORS.red);
  const k = s.size || 1, old = scale; st.x *= scale / k; st.z *= scale / k; scale = k; 
  const next = s.mode || 'follow'; if (next !== mode) { release(); mode = next; st.ex = null; st.called = 0; }
  parked = mode === 'park'; resize(); photographCan();
  for (const c of cans) { c.x *= old / k; c.z *= old / k; c.img.src = canPic; }
}
settings({});
function world(w) {
  screens = w.screens; me = w.me; seed = w.seed; st.ex = null; st.held = null;
  st.x = w.start.x / scale; st.z = w.start.y / SY / scale; cur.x = w.start.x; cur.y = w.start.y;
}
window.pet = { world, cur, where: () => ({ x: st.x * scale, y: st.z * SY * scale }), step, draw, setCursor, settings, happy, dizzy, dropCan, remind, grab, release, touching, battery, showLow: () => { preview = 9; st.still = 0; st.turbo = 0; }, cans, st };

if (window.desk) {
  const busy = () => !st.near || st.v > 5 || st.hop || st.spin || st.dizzy || cans.length || preview || st.remind || st.held || st.slide || st.sway || st.squish || st.lift > 0.01;
  let owed = 0, dirty = false, hover = false, over = 0;
  window.desk.on('settings', settings);
  window.desk.on('world', world);
  window.desk.on('action', a => window.pet[a]());
  window.desk.on('battery', b => battery(b.level, b.charging));
  window.desk.on('tick', t => {
    if (t.x !== cur.x || t.y !== cur.y) setCursor(t);
    // this window only takes the mouse while the pointer is on a car you can pick up; otherwise clicks pass through
    // (when exploring, only once he has stopped for it, so he can't drive under a resting pointer and steal a click)
    over = touching(t) ? over + t.dt : 0;
    if (!st.held) { const on = over > 0 && (parked || mode === 'explore' && st.notice && st.v < 60) && carScreen(t.x, t.y) === screens[me]; if (on !== hover) window.desk.send('hover', hover = on); }
    document.documentElement.style.cursor = st.held ? 'grabbing' : hover ? 'grab' : '';
    // full speed while driving, about 30fps parked, 12fps asleep
    owed = min(owed + t.dt, 0.12);
    if (owed < (busy() ? 0 : st.sleep > 0.95 ? 0.075 : 0.025)) return;
    for (; owed > 1e-4; owed -= 0.03) step(min(owed, 0.03));
    owed = 0;
    if (!dirty) { dirty = true; requestAnimationFrame(() => { dirty = false; draw(); }); }
  });
  let mine = false;
  const letGo = () => { if (mine) { mine = false; window.desk.send('release'); } };
  addEventListener('pointerdown', e => { if (e.button === 0 && hover) { mine = true; document.documentElement.setPointerCapture(e.pointerId); window.desk.send('grab'); } });
  addEventListener('pointermove', e => { if (!(e.buttons & 1)) letGo(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(n, letGo);
  navigator.getBattery?.().then(b => { const f = () => window.desk.send('battery', { level: b.level, charging: b.charging }); f(); b.addEventListener('levelchange', f); b.addEventListener('chargingchange', f); });
}
