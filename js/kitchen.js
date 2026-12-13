// Gingham table + softly blurred Christmas kitchen backdrop + table props
import * as THREE from 'three';
import { rng } from './sdf.js';
import { starShape } from './toppings.js';

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function paintKitchen() {
  const W = 2048, H = 768, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const r = rng(21);
  // wall
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fbe8ee'); g.addColorStop(1, '#f6dfe6'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  // backsplash tiles
  c.fillStyle = '#fffafc'; c.fillRect(0, 330, W, 380);
  c.strokeStyle = 'rgba(225,185,205,.55)'; c.lineWidth = 3;
  for (let y = 330; y < 710; y += 38) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = ((y / 38) % 2) * 38; x < W; x += 76) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 38); c.stroke(); } }
  // fridge (left)
  c.fillStyle = '#cdeee2'; rr(c, 10, 40, 230, 690, 30); c.fill(); c.fillStyle = '#b5e2d1'; c.fillRect(10, 300, 230, 10); c.fillStyle = '#e8e8e8'; c.fillRect(205, 120, 14, 120); c.fillRect(205, 340, 14, 160);
  ['#ffb3c8', '#fff0a8', '#c6b8ff', '#b8dcff'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(70 + i * 35, 200 + (i % 2) * 30, 14, 0, 7); c.fill(); });
  c.fillStyle = '#fff'; c.fillRect(80, 380, 90, 110); c.fillStyle = '#ffc2d4'; c.fillRect(92, 395, 66, 50);
  // upper cabinets
  for (let x = 280; x < W - 20; x += 235) {
    if (x > 520 && x < 1000) continue; // window gap
    c.fillStyle = '#cbeee0'; rr(c, x, 20, 215, 250, 16); c.fill();
    c.strokeStyle = '#b3e0cf'; c.lineWidth = 10; rr(c, x + 22, 42, 171, 206, 10); c.stroke();
    c.fillStyle = '#f2cf7a'; c.beginPath(); c.arc(x + 190, 230, 9, 0, 7); c.fill();
  }
  // window with snowy night
  g = c.createLinearGradient(0, 60, 0, 600); g.addColorStop(0, '#a9b6f2'); g.addColorStop(1, '#e3d3ff'); c.fillStyle = g; rr(c, 560, 70, 420, 520, 20); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(560, 520); c.quadraticCurveTo(700, 470, 820, 520); c.quadraticCurveTo(900, 490, 980, 510); c.lineTo(980, 590); c.lineTo(560, 590); c.fill();
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; c.beginPath(); c.arc(570 + r() * 400, 80 + r() * 440, 2 + r() * 4, 0, 7); c.fill(); }
  // snowy trees outside
  for (const [x, s] of [[640, 1], [700, 0.7], [900, 1.2]]) { c.fillStyle = '#9fd6bf'; c.beginPath(); c.moveTo(x, 520 - 160 * s); c.lineTo(x - 60 * s, 530); c.lineTo(x + 60 * s, 530); c.fill(); }
  c.strokeStyle = '#ffffff'; c.lineWidth = 22; rr(c, 560, 70, 420, 520, 20); c.stroke(); c.lineWidth = 14; c.beginPath(); c.moveTo(770, 70); c.lineTo(770, 590); c.moveTo(560, 330); c.lineTo(980, 330); c.stroke();
  // curtains (red gingham)
  for (const [x0, dir] of [[520, 1], [1020, -1]]) {
    c.save(); c.beginPath(); c.moveTo(x0, 40); c.lineTo(x0 + dir * 120, 40); c.quadraticCurveTo(x0 + dir * 30, 300, x0 + dir * 90, 620); c.lineTo(x0 - dir * 10, 620); c.closePath(); c.clip();
    c.fillStyle = '#fff7f9'; c.fillRect(x0 - 160, 0, 320, 700); c.fillStyle = 'rgba(255,160,190,.45)'; for (let i = -200; i < 200; i += 36) { c.fillRect(x0 + i, 0, 18, 700); } for (let j = 0; j < 700; j += 36) c.fillRect(x0 - 200, j, 400, 18); c.restore();
  }
  // wreath on window
  c.strokeStyle = '#9fd6bf'; c.lineWidth = 34; c.beginPath(); c.arc(770, 200, 70, 0, 7); c.stroke(); for (let i = 0; i < 10; i++) { const a = i / 10 * 7; c.fillStyle = '#ffb3c8'; c.beginPath(); c.arc(770 + Math.cos(a) * 70, 200 + Math.sin(a) * 70, 8, 0, 7); c.fill(); }
  c.fillStyle = '#ffb3c8'; c.beginPath(); c.moveTo(770, 270); c.lineTo(730, 250); c.lineTo(730, 290); c.fill(); c.beginPath(); c.moveTo(770, 270); c.lineTo(810, 250); c.lineTo(810, 290); c.fill();
  // range hood + stove
  c.fillStyle = '#e8e4f0'; c.beginPath(); c.moveTo(1190, 300); c.lineTo(1450, 300); c.lineTo(1400, 180); c.lineTo(1240, 180); c.fill(); c.fillRect(1280, 0, 80, 180);
  c.fillStyle = '#fff6f8'; rr(c, 1170, 560, 300, 208, 14); c.fill(); c.fillStyle = '#c9a9b8'; rr(c, 1200, 610, 240, 120, 12); c.fill();
  g = c.createRadialGradient(1320, 670, 10, 1320, 670, 120); g.addColorStop(0, '#fff0c2'); g.addColorStop(1, '#ffb59a'); c.fillStyle = g; rr(c, 1212, 622, 216, 96, 8); c.fill();
  c.fillStyle = '#b9b2a8'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(1205 + i * 75, 585, 10, 0, 7); c.fill(); }
  // shelves right with jars, plates, mugs
  c.fillStyle = '#e9c9ab';
  for (const y of [400, 520, 640]) c.fillRect(1560, y, 460, 16);
  const jars = ['#ffb3c8', '#fff0a8', '#c6f0e1', '#d9ccff', '#ffffff', '#ffd6c2'];
  for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, 1580 + i * 72, 330, 52, 70, 10); c.fill(); c.fillStyle = jars[i]; rr(c, 1584 + i * 72, 355, 44, 42, 8); c.fill(); c.fillStyle = '#f2cf7a'; c.fillRect(1584 + i * 72, 322, 44, 12); }
  for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ffc2d4'; c.beginPath(); c.arc(1610 + i * 85, 470, 42, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 6; c.stroke(); }
  for (let i = 0; i < 6; i++) { c.fillStyle = ['#ffb3c8', '#c6f0e1', '#ffffff', '#d9ccff', '#b8dcff', '#fff0a8'][i]; rr(c, 1590 + i * 70, 580, 48, 58, 10); c.fill(); }
  // counter
  c.fillStyle = '#f1d6c0'; c.fillRect(0, 700, W, 68); c.fillStyle = '#e6c4aa'; c.fillRect(0, 700, W, 10);
  // counter items: stand mixer, cookie jar, poinsettia
  c.fillStyle = '#ffb8cc'; rr(c, 300, 560, 140, 140, 40); c.fill(); rr(c, 330, 520, 130, 60, 26); c.fill(); c.fillStyle = '#eef0f5'; rr(c, 300, 640, 90, 60, 20); c.fill();
  c.fillStyle = 'rgba(255,255,255,.7)'; rr(c, 1060, 580, 90, 120, 26); c.fill(); c.fillStyle = '#c8803f'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(1080 + (i % 3) * 25, 640 + Math.floor(i / 3) * 30, 14, 0, 7); c.fill(); }
  c.fillStyle = '#ffd6c2'; rr(c, 1500, 630, 70, 70, 10); c.fill();
  for (let i = 0; i < 9; i++) { const a = i / 9 * 7; c.fillStyle = '#ff9fbb'; c.beginPath(); c.ellipse(1535 + Math.cos(a) * 40, 600 + Math.sin(a) * 26, 30, 14, a, 0, 7); c.fill(); }
  c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(1535, 600, 10, 0, 7); c.fill();
  // pendant lights
  for (const x of [400, 1100, 1780]) { c.strokeStyle = '#333'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 110); c.stroke(); c.fillStyle = '#ffc2d4'; c.beginPath(); c.moveTo(x - 60, 170); c.quadraticCurveTo(x, 90, x + 60, 170); c.fill(); }
  // garland over cabinets
  c.strokeStyle = '#a8dcc4'; c.lineWidth = 26; c.beginPath(); for (let x = 0; x <= W; x += 20) { const y = 290 + 22 * Math.sin(x / 130); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  // ---- blur by successive down/up sampling ----
  const step = (src, w, h) => { const d = document.createElement('canvas'); d.width = w; d.height = h; const dc = d.getContext('2d'); dc.imageSmoothingEnabled = true; dc.imageSmoothingQuality = 'high'; dc.drawImage(src, 0, 0, w, h); return d; };
  let s = step(cv, 512, 192); s = step(s, 192, 72); s = step(s, 96, 36); s = step(s, 192, 72); s = step(s, 384, 144); s = step(s, 1024, 384);
  const out = s, oc = out.getContext('2d');
  // warm wash
  oc.fillStyle = 'rgba(255,220,232,0.14)'; oc.fillRect(0, 0, 1024, 384);
  // bokeh from lights
  const bok = (x, y, rad, col, a) => { const gg = oc.createRadialGradient(x, y, 0, x, y, rad); gg.addColorStop(0, `rgba(${col},${a})`); gg.addColorStop(0.65, `rgba(${col},${a * 0.8})`); gg.addColorStop(1, `rgba(${col},0)`); oc.fillStyle = gg; oc.beginPath(); oc.arc(x, y, rad, 0, 7); oc.fill(); };
  const cols = ['255,236,170', '255,180,205', '190,225,255', '255,255,245', '200,245,225'];
  oc.globalCompositeOperation = 'lighter';
  for (let x = 0; x < 1024; x += 26) bok(x + r() * 10, 145 + 11 * Math.sin(x * 2 / 130) + (r() - 0.5) * 8, 7 + r() * 7, cols[(x / 26 | 0) % 5], 0.55);
  for (const x of [200, 550, 890]) bok(x, 88, 46, '255,220,150', 0.5);
  bok(660, 335, 70, '255,170,90', 0.35);
  for (let i = 0; i < 26; i++) bok(r() * 1024, 40 + r() * 300, 10 + r() * 22, cols[i % 5], 0.18);
  oc.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(out); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function ginghamTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#fffafb'; c.fillRect(0, 0, 256, 256);
  c.fillStyle = 'rgba(255,160,190,0.5)'; for (let i = 0; i < 256; i += 64) { c.fillRect(i, 0, 32, 256); c.fillRect(0, i, 256, 32); }
  c.fillStyle = 'rgba(250,135,170,0.26)'; for (let i = 0; i < 256; i += 64) for (let j = 0; j < 256; j += 64) c.fillRect(i, j, 32, 32);
  const r = rng(11); for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.12})`; c.fillRect(r() * 256, r() * 256, 1, 2); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 12); t.anisotropy = 8; return t;
}

const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, ...o });
function rollingPin() {
  const g = new THREE.Group(), wood = mat('#d9a86c', { roughness: 0.6, clearcoat: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.9, 32), wood); body.rotation.z = Math.PI / 2; g.add(body);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.5, 18), wood); h.rotation.z = Math.PI / 2; h.position.x = s * 1.2; g.add(h); const k = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), wood); k.position.x = s * 1.47; g.add(k); }
  g.position.y = 0.17; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function cutter(shape, color) {
  const outer = shape(0.5), inner = shape(0.44);
  const s = new THREE.Shape(outer.getPoints(4)); s.holes.push(new THREE.Path(inner.getPoints(4)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat(color, { metalness: 0.9, roughness: 0.25 })); m.castShadow = true; return m;
}
const starCut = (r) => starShape(r, 0.5);
const treeCut = (r) => { const s = new THREE.Shape(); s.moveTo(0, r); s.lineTo(-r * 0.55, r * 0.1); s.lineTo(-r * 0.3, r * 0.1); s.lineTo(-r * 0.7, -r * 0.55); s.lineTo(-r * 0.12, -r * 0.55); s.lineTo(-r * 0.12, -r * 0.85); s.lineTo(r * 0.12, -r * 0.85); s.lineTo(r * 0.12, -r * 0.55); s.lineTo(r * 0.7, -r * 0.55); s.lineTo(r * 0.3, r * 0.1); s.lineTo(r * 0.55, r * 0.1); s.closePath(); return s; };
function sprinkleJar() {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 128);
  const r = rng(5), cols = ['#ff5a7a', '#ffd23f', '#5ad1ff', '#7ee081', '#b78cff', '#ff9f43'];
  for (let i = 0; i < 700; i++) { c.save(); c.translate(r() * 256, r() * 128); c.rotate(r() * 6); c.fillStyle = cols[i % 6]; c.fillRect(-4, -1.5, 8, 3); c.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.55, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); fill.position.y = 0.29; g.add(fill);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.8, 32, 1, true), mat('#ffffff', { transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); glass.position.y = 0.4; g.add(glass);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 32), mat('#ffb8cc', { roughness: 0.3, clearcoat: 1 })); lid.position.y = 0.85; g.add(lid);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function candyBowl() {
  const g = new THREE.Group();
  const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push(new THREE.Vector2(0.15 + 0.4 * Math.sin(t * Math.PI / 2), 0.32 * (1 - Math.cos(t * Math.PI / 2)))); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(p, 40), mat('#ffffff', { roughness: 0.2, clearcoat: 1, side: THREE.DoubleSide })); g.add(bowl);
  const sg = new THREE.SphereGeometry(0.06, 14, 10), cols = ['#ffb3c8', '#c6f0e1', '#ffffff', '#d9ccff'];
  const r = rng(8); for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(sg, mat(cols[i % 4], { roughness: 0.15, clearcoat: 1 })); const a = r() * 6.28, rad = r() * 0.38; m.position.set(Math.cos(a) * rad, 0.14 + r() * 0.12, Math.sin(a) * rad); m.scale.set(1, 0.55, 1); g.add(m); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
function gift(s, a, b) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.8, s), mat(a, { roughness: 0.45, clearcoat: 0.4 })); box.position.y = s * 0.4; box.castShadow = box.receiveShadow = true; g.add(box);
  const rm = mat(b, { roughness: 0.35, sheen: 1 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 0.82, s * 0.16), rm); r1.position.y = s * 0.4; g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.16, s * 0.82, s * 1.02), rm); r2.position.y = s * 0.4; g.add(r2);
  for (const sg of [-1, 1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(s * 0.14, s * 0.045, 8, 18), rm); l.position.set(sg * s * 0.12, s * 0.88, 0); l.rotation.set(0, Math.PI / 2, sg * 0.6); l.scale.set(1, 1.3, 1); g.add(l); }
  return g;
}

export function buildKitchen(scene) {
  const tg = new THREE.PlaneGeometry(70, 13.8); tg.rotateX(-Math.PI / 2);
  const table = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: ginghamTex(), roughness: 0.92 }));
  table.position.set(8, 0, 2.3); table.receiveShadow = true; scene.add(table);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(70, 0.5, 0.25), new THREE.MeshStandardMaterial({ color: '#f4dbe3', roughness: 0.8 })); lip.position.set(8, -0.25, -4.6); scene.add(lip);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(70, 0.6, 0.3), new THREE.MeshStandardMaterial({ color: '#fbe0e8', roughness: 0.8 })); edge.position.set(8, -0.3, 9.1); scene.add(edge);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(96, 36), new THREE.MeshBasicMaterial({ map: paintKitchen(), toneMapped: false, fog: false }));
  back.position.set(8, 5.75, -5.0); back.scale.set(0.5, 0.39, 1); scene.add(back);
  const props = [
    [rollingPin(), -3.6, 2.6, 0.5], [cutter(starCut, '#ffb3c8'), 3.4, 2.4, 0.3], [cutter(treeCut, '#c8ccd4'), -3.8, -2.6, -0.4], [sprinkleJar(), 3.6, -2.9, 0],
    [candyBowl(), 11.2, -1.8, 0], [sprinkleJar(), 5.6, -2.0, 0], [cutter(starCut, '#a9e6cf'), 11.4, 1.2, 0.6],
    [gift(0.8, '#ffc2d4', '#ffffff'), 14.2, -2.2, 0.4], [gift(0.6, '#c6f0e1', '#ffb3c8'), 19.8, -1.9, -0.3], [gift(0.5, '#fff0b3', '#c9b8ff'), 20.2, -0.6, 0.5], [candyBowl(), 13.4, 1.6, 0],
  ];
  for (const [o, x, z, ry] of props) { o.position.x = x; o.position.z = z; o.rotation.y = ry; scene.add(o); }
  return { back };
}
