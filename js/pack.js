// Packaging station: realistic 3D cookie boxes, tins and paper bags + bows + greeting tags
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bagGeometry, printTex, TAG_SHAPES, TAG_STYLES, FONTS, tagTexture, tagGeometry, drawSnowflake, drawStar, drawHeart, drawTree, HN } from './bag.js';
import { sweep, rectProf } from './sweep.js';
import { rng, lerp } from './sdf.js';
import { cookieBody } from './cookies.js';

export { TAG_SHAPES, TAG_STYLES, FONTS };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const RIBBON_COLORS = [
  { c: '#ffb3c8' }, { c: '#cbbcff' }, { c: '#a9e6cf' }, { c: '#fff0a8' }, { c: '#b8dcff' }, { c: '#ffffff' }, { c: '#ffc9b0' }, { c: '#f2cf7a', metal: true }, { c: '#dcdfe6', metal: true }, { c: '#d9b58a', twine: true },
];
export const BOWS = ['classic', 'double', 'pompom', 'skinny'];

export const CONTAINERS = [
  { kind: 'box', lid: 'window', wall: { base: '#ffd3df', motif: 'dots', colors: ['#ffffff'] }, liner: '#ffffff', shred: ['#ffffff', '#ffb8cc', '#d9ccff'] },
  { kind: 'box', lid: 'lean', wall: { base: '#c6f0e1', motif: 'stars', colors: ['#ffffff', '#fff1b8'] }, liner: '#ffffff', shred: ['#ffffff', '#ffd3df'] },
  { kind: 'box', lid: 'window', wall: { base: '#e5dcff', motif: 'snow', colors: ['#ffffff'] }, liner: '#ffffff', shred: ['#ffffff', '#c6f0e1'] },
  { kind: 'box', lid: 'lean', wall: { base: '#fff1c4', motif: 'hearts', colors: ['#ffb8cc', '#ffffff'] }, liner: '#ffffff', shred: ['#ffffff', '#ffb8cc'] },
  { kind: 'box', lid: 'window', wall: { base: '#fffaf6', stripes: '#ffc2d4' }, liner: '#ffffff', shred: ['#c6f0e1', '#ffb8cc'] },
  { kind: 'box', lid: 'window', wall: { base: '#d9b58a', kraft: true, motif: 'snow', colors: ['#ffffff'] }, liner: '#f6ecdf', shred: ['#ffb8cc', '#ffffff', '#c6f0e1'] },
  { kind: 'tin', wall: { base: '#bfdcff', motif: 'snow', colors: ['#ffffff', '#e5f1ff'] }, rim: '#f2cf7a', shred: ['#ffffff', '#d9ccff'] },
  { kind: 'tin', wall: { base: '#ffc2d4', motif: 'trees', colors: ['#ffffff', '#c6f0e1'] }, rim: '#e6e9f0', shred: ['#ffffff', '#c6f0e1'] },
  { kind: 'bag', id: 'pink', paper: true, base: '#ffc6d9', motif: 'dots', colors: ['#ffffff'], size: 14, window: 'heart' },
  { kind: 'bag', id: 'lav', paper: true, base: '#ddd2ff', motif: 'stars', colors: ['#ffffff', '#fff1b8'], size: 20, window: 'star' },
  { kind: 'bag', id: 'mint', paper: true, base: '#bfeedd', motif: 'snow', colors: ['#ffffff'], size: 22, window: 'tree' },
  { kind: 'bag', id: 'peach', paper: true, base: '#ffd6c2', motif: 'hearts', colors: ['#ffffff', '#ffb3c8'], size: 18, window: 'circle' },
  { kind: 'bag', id: 'kraft', paper: true, kraft: true, base: '#d9b58a', motif: 'snow', colors: ['#ffffff'], size: 24, window: 'heart' },
  { kind: 'bag', id: 'clear', film: true, motif: 'dots', colors: ['#ffffff', '#ffd3df'], size: 13, tint: '#fff4f8' },
];

// ---------- textures ----------
const cache = {};
function tileTex(w) {
  const key = JSON.stringify(w);
  if (cache[key]) return cache[key];
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
  c.fillStyle = w.base; c.fillRect(0, 0, S, S);
  const r = rng(4);
  if (w.kraft) for (let i = 0; i < 500; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? '90,60,30' : '255,240,210'},${0.05 + r() * 0.08})`; c.lineWidth = 1 + r() * 1.5; c.beginPath(); const x = r() * S, y = r() * S; c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 6); c.stroke(); }
  if (w.stripes) { c.fillStyle = w.stripes; for (let i = -2; i < 6; i++) { c.beginPath(); const x = i * 64; c.moveTo(x, 0); c.lineTo(x + 22, 0); c.lineTo(x + 22 + S, S); c.lineTo(x + S, S); c.fill(); } }
  const draw = (x, y, s, col) => {
    if (w.motif === 'dots') { c.fillStyle = col; c.beginPath(); c.arc(x, y, s * 0.42, 0, 7); c.fill(); }
    if (w.motif === 'snow') drawSnowflake(c, x, y, s, col, 5);
    if (w.motif === 'stars') drawStar(c, x, y, s, col, 0.3);
    if (w.motif === 'hearts') drawHeart(c, x, y, s * 0.8, col);
    if (w.motif === 'trees') drawTree(c, x, y, s, col);
  };
  if (w.motif) {
    const a = w.colors[0], b = w.colors[1] || a;
    draw(S / 2, S / 2, 46, a);
    for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S]]) draw(x, y, 30, b);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return cache[key] = t;
}
function wallMat(w, rw, rh, extra = {}) {
  const t = tileTex(w).clone(); t.repeat.set(rw, rh); t.needsUpdate = true;
  return new THREE.MeshPhysicalMaterial({ map: t, roughness: w.kraft ? 0.85 : 0.45, clearcoat: w.kraft ? 0 : 0.35, clearcoatRoughness: 0.4, ...extra });
}
const T = 0.4; // pattern tile size in world units

// ---------- ribbon / bows ----------
const ribMats = {};
function ribbonMat(i) {
  if (ribMats[i]) return ribMats[i];
  const r = RIBBON_COLORS[i];
  if (r.twine) {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = r.c; c.fillRect(0, 0, 64, 64); c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 6; for (let k = -64; k < 128; k += 14) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 64, 64); c.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 1);
    return ribMats[i] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, side: THREE.DoubleSide });
  }
  return ribMats[i] = new THREE.MeshPhysicalMaterial({ color: r.c, roughness: r.metal ? 0.25 : 0.36, metalness: r.metal ? 0.8 : 0, sheen: r.metal ? 0 : 1, sheenColor: new THREE.Color(r.c).lerp(new THREE.Color('#ffffff'), 0.5), sheenRoughness: 0.3, clearcoat: 0.4, side: THREE.DoubleSide });
}
const bandProf = (twine) => twine ? rectProf(0.011, 0.011, 1) : rectProf(0.006, 0.038, 0.5);
function addSweep(g, pts, prof, mat, up) {
  const geo = sweep(prof, pts, { up, capF: 0.05 }); const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m;
}
const crv = (arr, n = 40, closed = false) => new THREE.CatmullRomCurve3(arr.map(([x, y, z]) => V(x, y, z)), closed, 'catmullrom', 0.5).getPoints(n);
// bow centred on the knot, facing +z
export function buildBow(style, colorIndex) {
  const g = new THREE.Group();
  const twine = !!RIBBON_COLORS[colorIndex].twine || style === 'skinny';
  const mat = ribbonMat(colorIndex);
  const prof = style === 'skinny' ? (RIBBON_COLORS[colorIndex].twine ? rectProf(0.009, 0.009, 1) : rectProf(0.004, 0.014, 0.5)) : bandProf(twine);
  const Y = V(0, 1, 0);
  const loop = (s, sx, sy, lift) => crv([[0, 0, 0.02], [s * 0.1 * sx, 0.05 * sy + lift * 0.5, 0.07], [s * 0.22 * sx, 0.1 * sy + lift, 0.04], [s * 0.27 * sx, 0.06 * sy + lift, -0.02], [s * 0.2 * sx, 0.0 + lift * 0.4, -0.04], [s * 0.08 * sx, -0.01, 0.0], [0, 0, 0.02]]);
  const tail = (s, len = 1) => crv([[0, -0.01, 0.03], [s * 0.05, -0.1 * len, 0.06], [s * 0.05, -0.2 * len, 0.05], [s * 0.1, -0.3 * len, 0.07], [s * 0.12, -0.38 * len, 0.06]], 30);
  if (style === 'classic' || style === 'skinny') {
    for (const s of [-1, 1]) { addSweep(g, loop(s, 1, 1, 0), prof, mat, Y); addSweep(g, tail(s, style === 'skinny' ? 1.3 : 1), prof, mat, Y); }
  } else if (style === 'double') {
    for (const s of [-1, 1]) { addSweep(g, loop(s, 1.15, 1.2, 0.03), prof, mat, Y); addSweep(g, loop(s, 0.9, -0.6, -0.05), prof, mat, Y); addSweep(g, tail(s, 1.1), prof, mat, Y); }
  } else if (style === 'pompom') {
    const layer = (n, R, z0, ph) => {
      for (let i = 0; i < n; i++) {
        const a = ph + i / n * Math.PI * 2, d = V(Math.cos(a), Math.sin(a), 0), sd = V(-Math.sin(a), Math.cos(a), 0);
        const P = (r, z, s) => [d.x * r + sd.x * s, d.y * r + sd.y * s, z0 + z];
        const pts = crv([P(0, 0, 0), P(R * 0.45, 0.05, 0.025), P(R, 0.025, 0), P(R * 0.45, -0.01, -0.025), P(0, 0, 0)], 30);
        addSweep(g, pts, prof, mat, sd);
      }
    };
    layer(10, 0.2, 0.0, 0); layer(7, 0.14, 0.04, 0.3); layer(4, 0.08, 0.075, 0.6);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat);
  knot.scale.set(style === 'skinny' ? 0.022 : 0.045, style === 'skinny' ? 0.02 : 0.042, 0.032); knot.position.set(0, 0, 0.02); knot.castShadow = true; g.add(knot);
  return g;
}
function beltRect(hx, hz, y, r = 0.03) {
  const pts = [], N = 10;
  const cs = [[hx - r, hz - r, 0], [-(hx - r), hz - r, 1], [-(hx - r), -(hz - r), 2], [hx - r, -(hz - r), 3]];
  // start at front centre, go around
  pts.push(V(0, y, hz));
  const corner = (cx, cz, a0) => { for (let i = 0; i <= N; i++) { const a = a0 + i / N * Math.PI / 2; pts.push(V(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r)); } };
  corner(-(hx - r), hz - r, Math.PI / 2); corner(-(hx - r), -(hz - r), Math.PI); corner(hx - r, -(hz - r), Math.PI * 1.5); corner(hx - r, hz - r, 0);
  pts.push(V(0, y, hz));
  return pts;
}

// ---------- shred bed ----------
let shredGeo = null;
function shredBed(colors, shape, H) {
  if (!shredGeo) { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(V(u * 0.14 - 0.07, 0.01 * Math.sin(u * 9), 0.012 * Math.cos(u * 7))); } shredGeo = sweep(rectProf(0.0025, 0.007, 0.2), pts, { capF: 0.02 }); }
  const n = 520, m = new THREE.InstancedMesh(shredGeo, new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 }), n);
  const r = rng(12), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    let x, z; do { x = (r() - 0.5) * shape.w; z = (r() - 0.5) * shape.d; } while (shape.round && x * x + z * z > (shape.w / 2) ** 2);
    o.position.set(x, 0.04 + r() * H, z); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.setScalar(0.8 + r() * 0.6); o.updateMatrix();
    m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(colors[i % colors.length]));
  }
  m.receiveShadow = true; return m;
}

// ---------- containers ----------
function boxContainer(def, cookies) {
  const g = new THREE.Group(), W = 2.3, D = 1.85, t = 0.035;
  const { sc, pos } = gridLayout(cookies.length, W - 0.3, D - 0.3);
  const cookieTopMax = cookies.reduce((m, ck) => { const b = new THREE.Box3().setFromObject(ck); return Math.max(m, b.max.y * sc); }, 0.12);
  const bedTop = 0.16;
  const H = def.lid === 'window' ? Math.max(0.45, bedTop + cookieTopMax + 0.08) : 0.45;
  const w = def.wall;
  const outer = (gw, gh, gd, rx, ry) => new THREE.Mesh(new RoundedBoxGeometry(gw, gh, gd, 2, 0.012), wallMat(w, rx, ry));
  const front = outer(W, H, t, W / T, H / T); front.position.set(0, H / 2, D / 2 - t / 2);
  const back = outer(W, H, t, W / T, H / T); back.position.set(0, H / 2, -D / 2 + t / 2);
  const left = outer(t, H, D, D / T, H / T); left.position.set(-W / 2 + t / 2, H / 2, 0);
  const right = outer(t, H, D, D / T, H / T); right.position.set(W / 2 - t / 2, H / 2, 0);
  const bottom = new THREE.Mesh(new RoundedBoxGeometry(W, t, D, 2, 0.01), new THREE.MeshStandardMaterial({ color: def.liner, roughness: 0.8 })); bottom.position.y = t / 2;
  [front, back, left, right, bottom].forEach(m => { m.castShadow = m.receiveShadow = true; g.add(m); });
  const linerM = new THREE.MeshStandardMaterial({ color: def.liner, roughness: 0.85, side: THREE.DoubleSide });
  const lp = (gw, gh, x, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), linerM); p.position.set(x, H / 2, z); p.rotation.y = ry; p.receiveShadow = true; g.add(p); };
  lp(W - 2 * t - 0.004, H - 0.01, 0, D / 2 - t - 0.002, Math.PI); lp(W - 2 * t - 0.004, H - 0.01, 0, -D / 2 + t + 0.002, 0);
  lp(D - 2 * t - 0.004, H - 0.01, -W / 2 + t + 0.002, 0, Math.PI / 2); lp(D - 2 * t - 0.004, H - 0.01, W / 2 - t - 0.002, 0, -Math.PI / 2);
  g.add(shredBed(def.shred, { w: W - 0.12, d: D - 0.12 }, bedTop - 0.06));
  placeFlat(g, cookies, pos, sc, bedTop);
  let beltY = H * 0.55, hx = W / 2 + 0.006, hz = D / 2 + 0.006;
  if (def.lid === 'window') {
    const L = new THREE.Group(), LW = W + 0.06, LD = D + 0.06, inset = 0.2;
    const rr = (x, y, ww, hh, r) => { const s = new THREE.Shape(); s.moveTo(x + r, y); s.lineTo(x + ww - r, y); s.quadraticCurveTo(x + ww, y, x + ww, y + r); s.lineTo(x + ww, y + hh - r); s.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh); s.lineTo(x + r, y + hh); s.quadraticCurveTo(x, y + hh, x, y + hh - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
    const sh = rr(-LW / 2, -LD / 2, LW, LD, 0.03); sh.holes.push(rr(-LW / 2 + inset, -LD / 2 + inset, LW - 2 * inset, LD - 2 * inset, 0.08));
    const tg = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 8 });
    tg.rotateX(-Math.PI / 2);
    const tex = tileTex(w).clone(); tex.repeat.set(1 / T, 1 / T); tex.needsUpdate = true;
    const topM = new THREE.Mesh(tg, new THREE.MeshPhysicalMaterial({ map: tex, roughness: w.kraft ? 0.85 : 0.45, clearcoat: w.kraft ? 0 : 0.35 })); topM.position.y = H + 0.012; topM.castShadow = topM.receiveShadow = true; L.add(topM);
    const sk = 0.14;
    const so = (gw, gd, x, z, rx) => { const m = new THREE.Mesh(new RoundedBoxGeometry(gw, sk, gd, 2, 0.01), wallMat(w, rx, sk / T)); m.position.set(x, H - sk / 2 + 0.03, z); m.castShadow = m.receiveShadow = true; L.add(m); };
    so(LW, t, 0, LD / 2 - t / 2, LW / T); so(LW, t, 0, -LD / 2 + t / 2, LW / T); so(t, LD, -LW / 2 + t / 2, 0, LD / T); so(t, LD, LW / 2 - t / 2, 0, LD / T);
    const film = new THREE.Mesh(new THREE.PlaneGeometry(LW - 2 * inset + 0.02, LD - 2 * inset + 0.02), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.13, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false }));
    film.rotation.x = -Math.PI / 2; film.position.y = H + 0.03; film.renderOrder = 4; L.add(film);
    g.add(L);
    beltY = H - 0.04; hx = LW / 2 + 0.006; hz = LD / 2 + 0.006;
  } else {
    const L = new THREE.Group(), LW = W + 0.06, LD = D + 0.06, sk = 0.14;
    const top = new THREE.Mesh(new RoundedBoxGeometry(LW, 0.035, LD, 2, 0.012), wallMat(w, LW / T, LD / T)); top.castShadow = true; L.add(top);
    const so = (gw, gd, x, z, rx) => { const m = new THREE.Mesh(new RoundedBoxGeometry(gw, sk, gd, 2, 0.01), wallMat(w, rx, sk / T)); m.position.set(x, -sk / 2, z); m.castShadow = true; L.add(m); };
    so(LW, t, 0, LD / 2 - t / 2, LW / T); so(LW, t, 0, -LD / 2 + t / 2, LW / T); so(t, LD, -LW / 2 + t / 2, 0, LD / T); so(t, LD, LW / 2 - t / 2, 0, LD / T);
    const a = 1.22; L.rotation.x = a; L.position.set(0, Math.sin(a) * LD / 2 + 0.02, -D / 2 - 0.12 - Math.cos(a) * LD / 2 + 0.1);
    g.add(L);
  }
  return { group: g, belt: beltRect(hx, hz, beltY), knot: V(0, beltY, hz + 0.012), lying: true, size: [W / 2 + 0.2, D / 2 + 0.6], H };
}
function tinContainer(def, cookies) {
  const g = new THREE.Group(), R = 1.2, H = 0.45, w = def.wall;
  const circ = 2 * Math.PI * R;
  const side = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 96, 1, true), wallMat(w, Math.round(circ / T), H / T, { metalness: 0.35, roughness: 0.3, clearcoat: 0.8 }));
  side.position.y = H / 2; side.castShadow = side.receiveShadow = true; g.add(side);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.015, R - 0.015, H, 96, 1, true), new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: 0.85, roughness: 0.3, side: THREE.BackSide })); inner.position.y = H / 2; g.add(inner);
  const bot = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshStandardMaterial({ color: '#dfe3ea', metalness: 0.8, roughness: 0.35 })); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.01; bot.receiveShadow = true; g.add(bot);
  const rimM = new THREE.MeshStandardMaterial({ color: def.rim, metalness: 1, roughness: 0.22 });
  for (const y of [H, 0.02]) { const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 10, 120), rimM); rim.rotation.x = Math.PI / 2; rim.position.y = y; g.add(rim); }
  g.add(shredBed(def.shred, { w: (R - 0.1) * 2, d: (R - 0.1) * 2, round: true }, 0.1));
  const n = cookies.length;
  const sc = n === 1 ? 0.95 : n <= 3 ? 0.78 : n <= 5 ? 0.64 : 0.56;
  const rin = R - 0.12, pos = [];
  if (n === 1) pos.push([0, 0]);
  else { const m = n >= 5 ? n - 1 : n, rr = rin - 0.58 * sc; for (let i = 0; i < m; i++) { const a = Math.PI / 2 + i / m * Math.PI * 2; pos.push([Math.cos(a) * rr, -Math.sin(a) * rr * 0.98]); } if (n >= 5) pos.push([0, 0]); }
  placeFlat(g, cookies, pos, sc, 0.16);
  // leaning lid
  const L = new THREE.Group();
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, 0.12, 96), [wallMat(w, Math.round(circ / T), 0.12 / T, { metalness: 0.35, roughness: 0.3, clearcoat: 0.8 }), wallMat(w, 2 * R / T, 2 * R / T, { metalness: 0.35, roughness: 0.3, clearcoat: 0.8 }), rimM]);
  lid.castShadow = true; L.add(lid);
  const lr = new THREE.Mesh(new THREE.TorusGeometry(R + 0.03, 0.02, 10, 120), rimM); lr.rotation.x = Math.PI / 2; lr.position.y = 0.06; L.add(lr);
  const a = 1.25; L.rotation.x = a; L.position.set(0, Math.sin(a) * (R + 0.03) + 0.02, -R - 0.15 - Math.cos(a) * R + 0.05); g.add(L);
  const belt = []; for (let i = 0; i <= 120; i++) { const t = Math.PI / 2 + i / 120 * Math.PI * 2; belt.push(V(Math.cos(t) * (R + 0.008), H * 0.55, Math.sin(t) * (R + 0.008))); }
  return { group: g, belt, knot: V(0, H * 0.55, R + 0.02), lying: true, size: [R + 0.2, R + 0.5], H };
}
const bagMatCache = {};
function bagMaterials(d) {
  if (bagMatCache[d.id]) return bagMatCache[d.id];
  const tex = printTex({ ...d, kind: d.film ? 'film' : 'paper' });
  return bagMatCache[d.id] = d.film
    ? [new THREE.MeshPhysicalMaterial({ color: d.tint, roughness: 0.06, transparent: true, opacity: 0.27, clearcoat: 1, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false }), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.05, roughness: 0.35, side: THREE.DoubleSide, depthWrite: false })]
    : [new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: d.kraft ? 0.9 : 0.6, side: THREE.DoubleSide })];
}
let _bagGeo = null;
function bagContainer(def, cookies) {
  const g = new THREE.Group();
  _bagGeo ||= bagGeometry();
  bagMaterials(def).forEach((m, i) => { const mesh = new THREE.Mesh(_bagGeo, m); mesh.renderOrder = def.film ? 5 + i : 0; mesh.castShadow = !def.film; mesh.receiveShadow = !def.film; g.add(mesh); });
  const n = cookies.length, sc = n <= 2 ? 0.6 : 0.5;
  cookies.forEach((ck, i) => {
    const w = new THREE.Group(); ck.scale.setScalar(sc); w.add(ck);
    const t = n === 1 ? 0.5 : i / (n - 1), back = n - 1 - i;
    w.rotation.x = Math.PI / 2 - 0.08 - 0.05 * t; w.rotation.y = (i % 2 ? 1 : -1) * 0.12; ck.rotation.y = (i % 2 ? -1 : 1) * 0.18;
    w.position.set((i % 2 ? 1 : -1) * (n > 1 ? 0.1 : 0) * (1 - 0.3 * t), 0.36 + back * 0.075, lerp(-0.12, 0.13, t));
    g.add(w);
  });
  const belt = []; for (let i = 0; i <= 48; i++) { const a = Math.PI / 2 + i / 48 * Math.PI * 2; belt.push(V(Math.cos(a) * 0.1, HN + 0.01, Math.sin(a) * 0.1)); }
  return { group: g, belt, knot: V(0, HN + 0.01, 0.1), lying: false, size: [0.85, 1.0], H: 1.75 };
}
function gridLayout(n, w, d) {
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
  const cw = w / cols, cd = d / rows, sc = Math.min(0.95, Math.min(cw, cd) / 1.15);
  const pos = [];
  for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), c = i % cols; pos.push([(c - (inRow - 1) / 2) * cw, (r - (rows - 1) / 2) * cd]); }
  return { sc, pos };
}
function placeFlat(g, cookies, pos, sc, y) {
  cookies.forEach((ck, i) => { ck.scale.setScalar(sc); ck.position.set(pos[i][0], y, pos[i][1]); ck.rotation.y = (i % 2 ? 1 : -1) * 0.08 + (Math.random() - 0.5) * 0.08; g.add(ck); });
}

// ---------- station ----------
export class PackStation {
  constructor(sfx) {
    this.sfx = sfx;
    this.group = new THREE.Group();
    this.turn = new THREE.Group(); this.group.add(this.turn);
    this.ci = 0; this.bowStyle = 0; this.ribbonIndex = 0; this.tagShape = 0; this.tagStyle = 0; this.font = 'PG Soft Cream'; this.text = 'Merry Christmas';
    this.cont = null; this.box = new THREE.Group(); this.turn.add(this.box);
    this.ribbon = new THREE.Group(); this.turn.add(this.ribbon);
    this.tagPivot = new THREE.Group(); this.turn.add(this.tagPivot);
    this.tag = new THREE.Group(); this.tagPivot.add(this.tag);
    this.string = null; this.turnVel = 0; this.wobble = 0; this.squish = 0;
    this.sources = [];
  }
  setCookies(srcs) { this.sources = srcs; this.build(); }
  cookieClones() {
    const list = this.sources.length ? this.sources : [cookieBody('ginger', 'ginger')];
    return list.map(s => { const c = s.clone(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); c.traverse(o => { if (o.isMesh) o.castShadow = true; }); return c; });
  }
  build() {
    this.box.clear();
    const def = CONTAINERS[this.ci], cookies = this.cookieClones();
    this.cont = def.kind === 'box' ? boxContainer(def, cookies) : def.kind === 'tin' ? tinContainer(def, cookies) : bagContainer(def, cookies);
    this.box.add(this.cont.group);
    this.buildRibbon(); this.buildTag();
  }
  buildRibbon() {
    this.ribbon.traverse(o => o.geometry && o.geometry.dispose()); this.ribbon.clear();
    const c = this.cont, twine = !!RIBBON_COLORS[this.ribbonIndex].twine;
    const m = ribbonMat(this.ribbonIndex);
    const belt = sweep(this.bowStyle === 3 ? (twine ? rectProf(0.009, 0.009, 1) : rectProf(0.004, 0.014, 0.5)) : bandProf(twine), c.belt, { up: V(0, 1, 0), capF: 0.02 });
    const bm = new THREE.Mesh(belt, m); bm.castShadow = true; this.ribbon.add(bm);
    const bow = buildBow(BOWS[this.bowStyle], this.ribbonIndex);
    bow.position.copy(c.knot); bow.scale.setScalar(c.lying ? 1.35 : 1);
    this.ribbon.add(bow);
  }
  buildTag() {
    this.tag.traverse(o => { if (!o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const mm of ms) { if (mm.map && mm.map.isTexture) mm.map.dispose(); mm.dispose(); } });
    this.tag.clear();
    const shape = TAG_SHAPES[this.tagShape], style = TAG_STYLES[this.tagStyle];
    shape._geo ||= tagGeometry(shape);
    const tex = tagTexture(shape, style, this.text, this.font);
    const back = style.bg === 'plaid' ? '#ffc2d4' : style.bg;
    const mats = [new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), new THREE.MeshStandardMaterial({ color: back, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: back, roughness: 0.8 })];
    const mesh = new THREE.Mesh(shape._geo, mats); mesh.castShadow = true;
    const c = this.cont, S = c.lying ? 0.72 : 0.6;
    mesh.scale.setScalar(S);
    const [hx, hy] = shape.hole; mesh.position.set(-hx * S, -hy * S, 0);
    this.tag.add(mesh);
    if (this.string) { this.turn.remove(this.string); this.string.geometry.dispose(); }
    const k = c.knot;
    const piv = c.lying ? k.clone().add(V(0.42, -0.02, 0.1)) : k.clone().add(V(0.27, -0.11, 0.22));
    this.tagPivot.position.copy(piv);
    this.baseRot = c.lying ? { x: -1.2, y: -0.15, z: 0.25 } : { x: 0, y: -0.25, z: 0.12 };
    const mid = k.clone().lerp(piv, 0.5).add(V(0, c.lying ? 0.03 : 0.04, 0.04));
    this.string = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([k.clone().add(V(0.02, -0.01, 0.03)), mid, piv.clone()]), 20, 0.006, 6), new THREE.MeshStandardMaterial({ color: '#f6efe2', roughness: 0.9 }));
    this.turn.add(this.string);
  }
  view() { const c = this.cont; return c.lying ? { elev: 0.88, ty: 0.25, ext: [c.size[0], c.size[1] * Math.sin(0.88) + 0.35] } : { elev: 0.22, ty: 0.9, ext: [0.74, 0.98] }; }
  set(kind, v) {
    if (kind === 'cont') { this.ci = v; this.build(); this.sfx.crinkle(); this.squish = 1; }
    if (kind === 'bow') { this.bowStyle = v; this.buildRibbon(); this.sfx.pop(0.9); this.wobble = 1; }
    if (kind === 'ribbon') { this.ribbonIndex = v; this.buildRibbon(); this.sfx.pop(1); this.wobble = 1; }
    if (kind === 'shape') { this.tagShape = v; this.buildTag(); this.sfx.pop(1.1); this.wobble = 1; }
    if (kind === 'style') { this.tagStyle = v; this.buildTag(); this.sfx.pop(1.2); this.wobble = 1; }
    if (kind === 'font') { this.font = v; this.buildTag(); this.sfx.pop(1.3); this.wobble = 0.6; try { document.fonts.load(`${v === 'Mali' ? 700 : 400} 40px "${v}"`, 'กAa').then(() => { if (this.font === v) this.buildTag(); }).catch(() => { }); } catch (e) { } }
    if (kind === 'text') { this.text = v; this.buildTag(); }
  }
  pickTag(raycaster) { return raycaster.intersectObject(this.tag, true).length > 0; }
  spin(dx) { this.turnVel = dx; this.turn.rotation.y += dx; }
  update(dt, time) {
    this.turn.rotation.y += this.turnVel; this.turnVel *= Math.exp(-dt * 5);
    this.wobble *= Math.exp(-dt * 2.2); this.squish *= Math.exp(-dt * 5);
    const b = this.baseRot || { x: 0, y: 0, z: 0 }, lying = this.cont && this.cont.lying;
    this.tagPivot.rotation.set(b.x + (lying ? 0 : Math.sin(time * 1.1) * 0.04), b.y, b.z + (lying ? 0.02 : 0.05) * Math.sin(time * 1.4) + Math.sin(time * 9) * 0.22 * this.wobble);
    const s = 1 + Math.sin(time * 20) * 0.04 * this.squish;
    this.box.scale.set(s, 2 - s, s);
  }
}
// thumbnails helpers
export function containerPreview(i) { const def = CONTAINERS[i]; const ck = [cookieBody('ginger', 'ginger'), cookieBody('star', 'sugar')]; const c = def.kind === 'box' ? boxContainer(def, ck) : def.kind === 'tin' ? tinContainer(def, ck) : bagContainer(def, ck.slice(0, 1)); return c.group; }
