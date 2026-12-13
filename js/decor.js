// Decorating station: pipe whipped cream / place toppings onto ONE cookie
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smoothstep } from './sdf.js';
import { circleProf, starProf, bandProf, petalProf, leafProf, uProf, rotProf, mirrorU, profBounds, profColors, sweep } from './sweep.js';
import { TOPPINGS } from './toppings.js';
import { cookieBody, cookieTop, SHAPE } from './cookies.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), ZERO = V();

export const TIPS = [
  { id: 'basket', num: '', prof: bandProf(0.26, 4, 0.16), size: 0.082, hold: 'bar' },
  { id: 'round', num: '', prof: circleProf(22), size: 0.05, hold: 'kiss' },
  { id: 'ruffle', num: '', prof: bandProf(0.2, 7, 0.22), size: 0.1, hold: 'wave', drag: 'wave' },
  { id: '16', num: '16', prof: starProf(6, 0.48, 6, 1.0), size: 0.058, hold: 'stardrop', ao: true },
  { id: '21', num: '21', prof: starProf(8, 0.5, 6, 1.1), size: 0.07, hold: 'swirl', ao: true },
  { id: '199', num: '199', prof: starProf(12, 0.64, 5, 1.15), size: 0.085, hold: 'shell', drag: 'shells', ao: true },
  { id: '104', num: '104', prof: rotProf(petalProf(), 1.4), petal: mirrorU(petalProf()), size: 0.09, hold: 'flower', drag: 'ruffle' },
  { id: '69', num: '69', prof: leafProf(), size: 0.085, hold: 'leaf', drag: 'leafwave' },
  { id: '80', num: '80', prof: uProf(), size: 0.07, hold: 'mum' },
];
for (const t of TIPS) {
  const b = profBounds(t.prof);
  t.halfH = -b.minV * t.size; t.topH = b.maxV * t.size; t.halfW = Math.max(-b.minU, b.maxU) * t.size;
  t.sprof = t.prof.map(([u, v]) => [u * t.size, v * t.size]);
}
export const CREAMS = [
  { list: ['#fffaf4'] }, { list: ['#ffd1de'] }, { list: ['#ffb3c8'] }, { list: ['#ffd8c4'] }, { list: ['#fff1b0'] }, { list: ['#c6f0e1'] },
  { list: ['#bfe6c8'] }, { list: ['#c9e4ff'] }, { list: ['#ddd0ff'] }, { list: ['#f3c9ff'] }, { list: ['#ffefcc'] }, { list: ['#e8c9b0'] },
  { list: ['#ff8fab'] }, { list: ['#e8343f'] }, { list: ['#3fae6a'] }, { list: ['#8a5a44'] },
  { list: ['#ffb3c8', '#ffe1c4', '#fff4b8', '#c6f0e1', '#cfd8ff', '#e4d4ff'], bands: 12 },
  { list: ['#ffffff', '#ffb3c8'], bands: 8 },
  { list: ['#ffffff', '#c6f0e1'], bands: 8 },
  { list: ['#ffc2e2', '#d5c4ff', '#b8f2e6'], bands: 6 },
  { list: ['#ffffff', '#e8343f'], bands: 8 },
];
let _creamMat = null;
export function creamMat() {
  return _creamMat ||= new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff'), clearcoat: 0.12, clearcoatRoughness: 0.5, side: THREE.DoubleSide });
}

// ---------------- hold shapes (generated around the origin, base = surface point) ----------------
function genHold(tip, t, dir, cols, final) {
  const base = ZERO, w = tip.size, out = { geos: [], stamps: [] };
  const prof = (tip.hold === 'kiss' || tip.hold === 'stardrop') ? tip.prof : tip.sprof;
  const side = V().crossVectors(UP, dir).normalize();
  const add = (g) => g && out.geos.push(g);
  switch (tip.hold) {
    case 'kiss': case 'stardrop': {
      const kiss = tip.hold === 'kiss';
      const r = kiss ? Math.min(0.05 + t * 0.1, 0.14) : Math.min(0.055 + t * 0.065, 0.11);
      const H = kiss ? Math.min(0.065 + t * 0.17, 0.25) : Math.min(0.085 + t * 0.18, 0.24);
      const P = [], S = [], R = [], n = 28;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1); P.push(V(0, -0.006 + H * u, 0));
        const e = kiss ? Math.pow(Math.max(0, 1 - Math.pow(u, 2.2)), 0.62) : Math.pow(Math.max(0, 1 - Math.pow(u, 1.5)), 0.9);
        S.push(Math.max(r * e, 0.003)); R.push(kiss ? 0 : u * 0.35);
      }
      add(sweep(prof, P, { scale: S, rot: R, colors: cols, capF: 0.1 }));
      out.stamps.push([0, 0, r * 1.05, H * 0.55, H * 0.5]);
      break;
    }
    case 'swirl': {
      const turns = Math.min(0.3 + t * 1.25, 2.7), R0 = 0.14, rise = 1.45 * w;
      const a0 = Math.atan2(dir.z, dir.x);
      const n = Math.max(8, Math.ceil(turns * 40)), P = [], S = [];
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1), ang = f * turns * Math.PI * 2, tr = ang / (Math.PI * 2);
        const rad = Math.max(R0 * (1 - 0.3 * tr), 0.02);
        P.push(V(Math.cos(a0 + ang) * rad, tip.halfH + tr * rise, Math.sin(a0 + ang) * rad));
        S.push(lerp(0.6, 1, smoothstep(0, 0.25, ang)));
      }
      if (final) {
        const last = P[P.length - 1];
        for (let i = 1; i <= 8; i++) { const f = i / 8; P.push(V(lerp(last.x, 0, f), last.y + f * w * 1.4, lerp(last.z, 0, f))); S.push(lerp(1, 0.08, Math.pow(f, 0.8))); }
      }
      add(sweep(prof, P, { scale: S, colors: cols }));
      for (let i = 0; i < P.length; i += 3) out.stamps.push([P[i].x, P[i].z, tip.halfW * 1.1, P[i].y + tip.topH, tip.topH + tip.halfH]);
      break;
    }
    case 'shell': {
      const L = Math.min(0.07 + t * 0.28, 0.28), n = 30, P = [], S = [];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const s = u < 0.25 ? lerp(0.7, 1.35, smoothstep(0, 0.25, u)) : 1.35 * Math.pow(1 - smoothstep(0.25, 1, u), 0.85) + 0.04;
        S.push(s); P.push(V(dir.x * (u - 0.25) * L, tip.halfH * s * 0.9 + 0.006, dir.z * (u - 0.25) * L));
      }
      add(sweep(prof, P, { scale: S, colors: cols }));
      for (let i = 0; i < n; i += 4) out.stamps.push([P[i].x, P[i].z, tip.halfW * S[i] * 1.05, P[i].y + tip.topH * S[i], (tip.topH + tip.halfH) * S[i]]);
      break;
    }
    case 'bar': case 'wave': {
      const wave = tip.hold === 'wave';
      const L = wave ? Math.min(0.08 + t * 0.4, 0.4) : Math.min(0.06 + t * 0.4, 0.3);
      const d = wave ? side : (tip._alt ? side : dir);
      const n = Math.max(6, Math.ceil(L / 0.008)), P = [], S = [], La = [];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1); P.push(V(d.x * (u - 0.5) * L, tip.halfH + 0.004, d.z * (u - 0.5) * L));
        S.push(Math.min(1, 0.6 + 6 * Math.min(u, 1 - u) * L));
        La.push(wave ? 0.042 * Math.sin(Math.PI * 2 * u * L / 0.16) : 0);
      }
      add(sweep(prof, P, { scale: S, lat: La, colors: cols }));
      for (let i = 0; i < n; i += 3) out.stamps.push([P[i].x, P[i].z, tip.halfW + (wave ? 0.042 : 0), P[i].y + tip.topH, tip.topH + tip.halfH]);
      break;
    }
    case 'flower': {
      const pt = 0.2;
      for (let p = 0; p < 5; p++) {
        const pp = clamp((t - p * pt) / pt, 0, 1); if (pp <= 0) break;
        const a0 = Math.atan2(dir.z, dir.x) + p * Math.PI * 2 / 5 - 0.6, span = 1.45 * pp;
        const n = 3 + Math.ceil(16 * pp), P = [], R = [], La = [];
        for (let i = 0; i < n; i++) {
          const f = i / (n - 1), a = a0 + span * f;
          P.push(V(Math.cos(a) * 0.072, 0.018 + p * 0.005, Math.sin(a) * 0.072));
          R.push(-(0.32 + 0.4 * Math.sin(Math.PI * f))); La.push(0.003 * Math.sin(f * 26));
        }
        const S = P.map((_, i) => 0.085 * (0.75 + 0.25 * Math.sin(Math.PI * i / (n - 1))));
        add(sweep(tip.petal, P, { scale: S, rot: R, lat: La, colors: profColors(tip.petal, cols._mode), capF: 0.2 }));
      }
      if (t > 1.1) {
        const k = Math.min((t - 1.1) / 0.25, 1);
        const rp = circleProf(16), P = [], S = [];
        for (let i = 0; i < 12; i++) { const u = i / 11; P.push(V(0, 0.03 + u * 0.05 * k, 0)); S.push(Math.max(0.035 * k * Math.pow(1 - u * u, 0.6), 0.003)); }
        add(sweep(rp, P, { scale: S, colors: profColors(rp, cols._mode) }));
      }
      out.stamps.push([0, 0, 0.17, 0.07, 0.07]);
      break;
    }
    case 'leaf': {
      const L = Math.min(0.06 + t * 0.32, 0.22), n = 22, P = [], S = [];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const s = u < 0.18 ? lerp(0.6, 1, u / 0.18) : Math.max(0.03, 1 - Math.pow((u - 0.18) / 0.82, 1.6));
        S.push(s); P.push(V(dir.x * u * L, tip.halfH * s + 0.03 * u * u + 0.004, dir.z * u * L));
      }
      add(sweep(prof, P, { scale: S, colors: cols, capF: 0.1 }));
      for (let i = 0; i < n; i += 4) out.stamps.push([P[i].x, P[i].z, tip.halfW * S[i], P[i].y + tip.topH * S[i], (tip.topH + tip.halfH) * S[i]]);
      break;
    }
    case 'mum': {
      const layers = [{ n: 13, tilt: 0.22, len: 0.15, r0: 0.05, y: 0 }, { n: 10, tilt: 0.6, len: 0.125, r0: 0.035, y: 0.025 }, { n: 7, tilt: 0.95, len: 0.095, r0: 0.022, y: 0.05 }, { n: 4, tilt: 1.25, len: 0.06, r0: 0.01, y: 0.07 }];
      let idx = 0; const cnt = t * 24, a0 = Math.atan2(dir.z, dir.x);
      for (let li = 0; li < layers.length; li++) {
        const Ly = layers[li];
        for (let j = 0; j < Ly.n; j++, idx++) {
          const pr = clamp(cnt - idx, 0, 1); if (pr <= 0) continue;
          const phi = a0 + (j + (li % 2) * 0.5) * Math.PI * 2 / Ly.n;
          const hx = Math.cos(phi), hz = Math.sin(phi), ct = Math.cos(Ly.tilt), st = Math.sin(Ly.tilt);
          const len = Ly.len * (0.35 + 0.65 * pr), P = [], S = [];
          for (let i = 0; i < 8; i++) {
            const u = i / 7;
            P.push(V(hx * (Ly.r0 + ct * len * u), 0.02 + Ly.y + st * len * u + 0.25 * len * u * u * (1 - st), hz * (Ly.r0 + ct * len * u)));
            S.push(u < 0.75 ? 0.8 : lerp(0.8, 0.45, (u - 0.75) / 0.25));
          }
          add(sweep(prof, P, { scale: S, colors: cols, capF: 0.25 }));
        }
      }
      out.stamps.push([0, 0, 0.2, 0.1, 0.1]);
      break;
    }
  }
  return out;
}

export function holdGeometry(tip, t, base, dir, mode, final, k = 1) {
  const cols = profColors(tip.prof, mode, tip.ao); cols._mode = mode;
  const o = genHold(tip, t, dir, cols, final);
  let g = o.geos.length > 1 ? mergeGeometries(o.geos, false) : o.geos[0];
  if (o.geos.length > 1) o.geos.forEach(x => x.dispose());
  if (g) { g.scale(k, k, k); g.translate(base.x, base.y, base.z); }
  const stamps = o.stamps.map(([x, z, r, top, th]) => [base.x + x * k, base.z + z * k, r * k, base.y + top * k, th * k]);
  return { geo: g, stamps };
}

// ---------------- plate ----------------
const PLATE_Y = -0.03, HM_R = 1.0, HM_N = 180, HM_W = HM_N + 1, HM_D = 2 * HM_R / HM_N, R_MAX = 0.97;
function plateTex() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#fffaf4'; c.fillRect(0, 0, 1024, 64);
  c.fillStyle = '#e8343f'; c.fillRect(0, 44, 1024, 8);
  c.fillStyle = '#2f9e5b'; for (let i = 0; i < 24; i++) { const x = i * 1024 / 24 + 20; c.beginPath(); c.ellipse(x, 24, 10, 5, 0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 14, 24, 10, 5, -0.5, 0, 7); c.fill(); }
  c.fillStyle = '#e8343f'; for (let i = 0; i < 24; i++) { const x = i * 1024 / 24 + 27; c.beginPath(); c.arc(x, 20, 4, 0, 7); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function buildPlate() {
  const p = [[0, PLATE_Y - 0.045], [0.75, PLATE_Y - 0.045], [0.8, PLATE_Y - 0.02], [1.02, PLATE_Y - 0.001], [1.08, PLATE_Y + 0.02], [1.2, PLATE_Y + 0.075], [1.24, PLATE_Y + 0.085], [1.26, PLATE_Y + 0.075], [1.2, PLATE_Y + 0.05], [1.06, PLATE_Y - 0.015], [0.8, PLATE_Y - 0.05], [0, PLATE_Y - 0.05]];
  // top surface first: we want a flat top at PLATE_Y inside r<1.02
  const top = [[0, PLATE_Y], [1.02, PLATE_Y], [1.08, PLATE_Y + 0.02], [1.2, PLATE_Y + 0.075], [1.24, PLATE_Y + 0.085], [1.26, PLATE_Y + 0.075], [1.22, PLATE_Y + 0.045], [1.08, PLATE_Y - 0.03], [0.82, PLATE_Y - 0.05], [0.8, PLATE_Y - 0.07], [0, PLATE_Y - 0.07]];
  const g = new THREE.LatheGeometry(top.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 96);
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide }));
  m.receiveShadow = true; m.castShadow = true;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.17, 1.07, 0.06, 96, 1, true), new THREE.MeshPhysicalMaterial({ map: plateTex(), roughness: 0.2, clearcoat: 1, transparent: false }));
  rim.position.y = PLATE_Y + 0.045; rim.scale.set(1, 1, 1);
  const grp = new THREE.Group(); grp.add(m);
  // painted holly ring on rim: thin band
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.006, 6, 120), new THREE.MeshStandardMaterial({ color: '#e8343f', roughness: 0.3 })); band.rotation.x = Math.PI / 2; band.position.y = PLATE_Y + 0.07; grp.add(band);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(1.255, 0.008, 6, 120), new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 1, roughness: 0.25 })); band2.rotation.x = Math.PI / 2; band2.position.y = PLATE_Y + 0.083; grp.add(band2);
  return grp;
}

function buildTray() {
  const g = new THREE.Group(), w = 2.7, d = 2.3;
  const shape = (W, D, r) => { const s = new THREE.Shape(); const x = -W / 2, y = -D / 2; s.moveTo(x + r, y); s.lineTo(x + W - r, y); s.quadraticCurveTo(x + W, y, x + W, y + r); s.lineTo(x + W, y + D - r); s.quadraticCurveTo(x + W, y + D, x + W - r, y + D); s.lineTo(x + r, y + D); s.quadraticCurveTo(x, y + D, x, y + D - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const metal = new THREE.MeshStandardMaterial({ color: '#d7dde3', metalness: 0.85, roughness: 0.32 });
  const base = new THREE.ExtrudeGeometry(shape(w + 0.3, d + 0.3, 0.22), { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 6 }); base.rotateX(-Math.PI / 2);
  const bm = new THREE.Mesh(base, metal); bm.receiveShadow = bm.castShadow = true; g.add(bm);
  const rimS = shape(w + 0.3, d + 0.3, 0.22); rimS.holes.push(shape(w + 0.12, d + 0.12, 0.16));
  const rim = new THREE.ExtrudeGeometry(rimS, { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 6 }); rim.rotateX(-Math.PI / 2);
  const rm = new THREE.Mesh(rim, metal); rm.castShadow = rm.receiveShadow = true; g.add(rm);
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.fillStyle = '#f6efe2'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(160,130,90,${0.04 + Math.random() * 0.06})`; c.lineWidth = 1 + Math.random() * 2; c.beginPath(); const x = Math.random() * 512, y = Math.random() * 512; c.moveTo(x, y); c.lineTo(x + (Math.random() - 0.5) * 300, y + (Math.random() - 0.5) * 300); c.stroke(); }
  const pt = new THREE.CanvasTexture(cv); pt.colorSpace = THREE.SRGBColorSpace;
  const pg = new THREE.PlaneGeometry(w, d, 8, 8); pg.rotateX(-Math.PI / 2);
  const pa = pg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, 0.003 * Math.sin(pa.getX(i) * 5 + pa.getZ(i) * 3)); pg.computeVertexNormals();
  const pm = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: pt, roughness: 0.95 })); pm.position.y = 0.095; pm.receiveShadow = true; g.add(pm);
  return g;
}
const SLOT_SCALE = 1.35;

// ---------------- piping bag visual ----------------
function buildPipingBag() {
  const g = new THREE.Group();
  const noz = new THREE.LatheGeometry([[0.02, 0], [0.026, 0.01], [0.07, 0.17], [0.078, 0.18], [0.08, 0.19]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
  g.add(new THREE.Mesh(noz, new THREE.MeshStandardMaterial({ color: '#e9edf2', metalness: 1, roughness: 0.22, side: THREE.DoubleSide })));
  const bagP = [[0.075, 0.17], [0.13, 0.32], [0.22, 0.56], [0.25, 0.7], [0.2, 0.8], [0.09, 0.86], [0.05, 0.9], [0.05, 1.0]];
  const fill = new THREE.Mesh(new THREE.LatheGeometry(bagP.map(([x, y]) => new THREE.Vector2(x * 0.93, y)), 28), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.6, sheen: 1, sheenColor: new THREE.Color('#fff') }));
  const bag = new THREE.Mesh(new THREE.LatheGeometry(bagP.map(([x, y]) => new THREE.Vector2(x, y)), 28), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.15, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }));
  bag.renderOrder = 3;
  const inner = new THREE.Group(); inner.add(fill, bag); g.add(inner);
  g.userData = { fill, inner };
  g.rotation.z = -0.22; g.rotation.x = 0.12;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------- station ----------------
export class DecorStation {
  constructor(sfx) {
    this.sfx = sfx;
    this.group = new THREE.Group();
    this.turn = new THREE.Group(); this.group.add(this.turn);
    const tray = buildTray(); this.turn.add(tray);
    this.slot = new THREE.Group(); this.slot.scale.setScalar(SLOT_SCALE); this.slot.position.y = 0.095 - PLATE_Y * SLOT_SCALE; this.turn.add(this.slot);
    this.cur = null;
    this.tipIndex = 4; this.sizeK = 0.9; this.colorIndex = 0; this.toppingIndex = -1;
    this.bag = buildPipingBag(); this.group.add(this.bag);
    this.bagIdle = V(1.3, 1.6, 0.55); this.bag.position.copy(this.bagIdle); this.bagPos = this.bagIdle.clone();
    this.press = null; this.turnVel = 0; this.drops = [];
    this.camLocal = V(0, 1, 1);
    this.basketAlt = false;
    this.setColor(0);
  }
  radius() { return 1.25; }
  // ----- cookie states -----
  newCookie(def, dough) {
    const root = new THREE.Group();
    const body = cookieBody(def.id, dough); root.add(body);
    const cream = new THREE.Group(), tops = new THREE.Group(); root.add(cream, tops);
    const st = { def, dough, root, body, cream, tops, hm: new Float32Array(HM_W * HM_W), base: new Float32Array(HM_W * HM_W), actions: [], id: Math.random().toString(36).slice(2) };
    const top = cookieTop(def);
    for (let j = 0; j < HM_W; j++) for (let i = 0; i < HM_W; i++) {
      const x = -HM_R + i * HM_D, z = -HM_R + j * HM_D, k = j * HM_W + i;
      if (Math.hypot(x, z) > HM_R) { st.base[k] = -1e9; continue; }
      st.base[k] = def.sdf(x, -z) < 0 ? Math.max(top(x, -z), 0) : -1e9;
    }
    st.hm.set(st.base);
    return st;
  }
  load(st, delay = 0.9) {
    if (this.cur) this.slot.remove(this.cur.root);
    this.cur = st; st.root.position.set(0, 0, 0); st.root.rotation.set(0, 0, 0);
    this.slot.add(st.root); this.turn.rotation.y = 0;
    st.root.scale.setScalar(0.01); this.popIn = 0; this.popDelay = delay;
  }
  unload() { if (this.cur) this.slot.remove(this.cur.root); const c = this.cur; this.cur = null; return c; }
  get hm() { return this.cur.hm; }
  // ----- settings -----
  setTip(i) { this.tipIndex = i; this.toppingIndex = -1; }
  setColor(i) { this.colorIndex = i; this.toppingIndex = -1; this.bag.userData.fill.material.color.set(CREAMS[i].list[0]); }
  setTopping(i) { this.toppingIndex = i; }
  setSize(k) { this.sizeK = k; }
  get tip() { return TIPS[this.tipIndex]; }
  mode() { return CREAMS[this.colorIndex]; }
  // scaled tip used by strokes
  stip() {
    const t = this.tip, k = this.sizeK;
    if (!this._st || this._st.src !== t || this._st.k !== k) this._st = { src: t, k, drag: t.drag, sprof: t.sprof.map(([u, v]) => [u * k, v * k]), halfH: t.halfH * k, topH: t.topH * k, halfW: t.halfW * k };
    return this._st;
  }
  // ----- heightmap -----
  stamp(s) {
    const hm = this.hm, base = this.cur.base;
    const [x, z, r, top, thick] = s;
    const i0 = Math.max(0, Math.floor((x - r + HM_R) / HM_D)), i1 = Math.min(HM_N, Math.ceil((x + r + HM_R) / HM_D));
    const j0 = Math.max(0, Math.floor((z - r + HM_R) / HM_D)), j1 = Math.min(HM_N, Math.ceil((z + r + HM_R) / HM_D));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * HM_W + i; if (base[k] < -1e8) continue;
      const d = Math.hypot(-HM_R + i * HM_D - x, -HM_R + j * HM_D - z); if (d >= r) continue;
      const v = top - (d / r) ** 2 * thick; if (v > hm[k]) hm[k] = v;
    }
  }
  rebuildHM() { this.hm.set(this.cur.base); for (const a of this.cur.actions) for (const s of a.stamps) this.stamp(s); }
  sample(x, z) {
    const hm = this.hm, fx = (x + HM_R) / HM_D, fz = (z + HM_R) / HM_D;
    if (fx < 0 || fz < 0 || fx >= HM_N || fz >= HM_N) return -1e9;
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const a = hm[j * HM_W + i], b = hm[j * HM_W + i + 1], c = hm[(j + 1) * HM_W + i], d = hm[(j + 1) * HM_W + i + 1];
    if (a < -1e8 || b < -1e8 || c < -1e8 || d < -1e8) { const m = Math.max(a, b, c, d); return m < -1e8 ? -1e9 : m; }
    return lerp(lerp(a, b, tx), lerp(c, d, tx), tz);
  }
  // height under a footprint: the cream rests on the highest point beneath it (stable stacking)
  foot(x, z, r) {
    let m = this.sample(x, z), sum = m, n = 1;
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const h = this.sample(x + Math.cos(a) * r, z + Math.sin(a) * r); if (h > -1e8) { m = Math.max(m, h); sum += h; n++; } }
    return m < -1e8 ? -1e9 : m * 0.7 + (sum / n) * 0.3;
  }
  toLocalRay(ray) {
    ray = ray.ray || ray;
    this.slot.updateMatrixWorld();
    const inv = this.slot.matrixWorld.clone().invert();
    return { o: ray.origin.clone().applyMatrix4(inv), d: ray.direction.clone().transformDirection(inv) };
  }
  hit(ray) {
    if (!this.cur) return null;
    const { o, d } = this.toLocalRay(ray);
    if (d.y > -1e-3) return null;
    const yTop = 1.2, yBot = PLATE_Y - 0.02;
    let t = Math.max(0, (yTop - o.y) / d.y);
    const tEnd = (yBot - o.y) / d.y;
    const step = 0.003;
    for (; t <= tEnd; t += step) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (x * x + z * z > HM_R * HM_R) continue;
      const h = this.sample(x, z);
      if (h > -1e8 && y <= h) return V(x, h, z);
    }
    return null;
  }
  planeHit(ray, y) {
    const { o, d } = this.toLocalRay(ray); if (Math.abs(d.y) < 1e-4) return null;
    const t = (y - o.y) / d.y; if (t < 0) return null; const p = o.clone().addScaledVector(d, t);
    const r = Math.hypot(p.x, p.z); if (r > R_MAX) { p.x *= R_MAX / r; p.z *= R_MAX / r; } return p;
  }
  inside(x, z, m = 0.012) { return this.cur && this.cur.def.sdf(x, -z) < -m; }
  // push a point inward so a shape of radius `need` stays on the cookie
  inward(p, need) {
    const f = (x, z) => this.cur.def.sdf(x, -z), e = 0.004;
    for (let i = 0; i < 24; i++) {
      const d = f(p.x, p.z); if (d <= -need) break;
      const gx = (f(p.x + e, p.z) - f(p.x - e, p.z)) / (2 * e), gz = (f(p.x, p.z + e) - f(p.x, p.z - e)) / (2 * e), gl = Math.hypot(gx, gz) || 1;
      const st = Math.min(0.05, d + need + 0.002); p.x -= gx / gl * st; p.z -= gz / gl * st;
    }
    const y = this.sample(p.x, p.z); if (y > -1e8) p.y = y; return p;
  }
  holdNeed() {
    const k = this.sizeK, h = this.tip.hold;
    return k * ({ kiss: 0.1, stardrop: 0.09, swirl: 0.17, shell: 0.1, bar: 0.07, wave: 0.07, flower: 0.15, leaf: 0.06, mum: 0.17 }[h] || 0.08);
  }
  camDirLocal() { const d = this.camLocal.clone(); d.y = 0; if (d.lengthSq() < 1e-4) d.set(0, 0, 1); return d.normalize(); }
  setCamera(camPos) { this.slot.updateMatrixWorld(); this.camLocal = this.slot.worldToLocal(camPos.clone()); }
  // ----- input -----
  down(ray, camPos) {
    if (!this.cur || this.popIn < 1) return false;
    this.setCamera(camPos);
    const h = this.hit(ray);
    if (!h) {
      // pressed just off the cookie: start piping as soon as the nozzle reaches the cookie
      if (this.toppingIndex >= 0) return false;
      const { o, d } = this.toLocalRay(ray); if (d.y > -1e-3) return false;
      const q = o.clone().addScaledVector(d, (0.08 - o.y) / d.y); if (Math.hypot(q.x, q.z) > 0.9) return false;
      this.press = { mode: 'drag', t: 0, start: q.clone(), dir: this.camDirLocal(), cur: q.clone(), mesh: null, stroke: null, speed: 0, lastHit: q.clone() };
      this.sfx.squeezeStart(); return true;
    }
    if (this.toppingIndex >= 0) { this.press = { mode: 'top', last: h.clone(), action: { objs: [], stamps: [] } }; this.cur.actions.push(this.press.action); this.placeTopping(h, this.press.action); return true; }
    const tip = this.tip;
    let dir = this.camDirLocal();
    if (tip.hold === 'leaf') {
      let best = null, bd = 0.3 * this.sizeK + 0.05;
      for (const a of this.cur.actions) if (a.center) { const dd = Math.hypot(a.center.x - h.x, a.center.z - h.z); if (dd < bd) { bd = dd; best = a.center; } }
      if (best && bd > 0.02) dir = V(h.x - best.x, 0, h.z - best.z).normalize();
    }
    if (tip.hold === 'bar') { tip._alt = this.basketAlt; this.basketAlt = !this.basketAlt; }
    if (tip.hold === 'shell') dir = V().crossVectors(UP, dir).normalize().negate();
    this.inward(h, this.holdNeed());
    this.press = { mode: 'hold', t: 0, start: h.clone(), dir, cur: h.clone(), mesh: null, stroke: null, speed: 0, lastHit: h.clone() };
    this.sfx.squeezeStart();
    this.updateHold(false);
    return true;
  }
  updateHold(final) {
    const p = this.press;
    const res = holdGeometry(this.tip, Math.max(p.t, 0.12), p.start, p.dir, this.mode(), final, this.sizeK);
    if (!p.mesh) { p.mesh = new THREE.Mesh(res.geo, creamMat()); p.mesh.castShadow = p.mesh.receiveShadow = true; this.cur.cream.add(p.mesh); }
    else { p.mesh.geometry.dispose(); p.mesh.geometry = res.geo; }
    p.holdStamps = res.stamps;
  }
  move(ray) {
    const p = this.press; if (!p) return;
    let h = this.hit(ray);
    if (p.mode === 'top') {
      if (!h) return;
      const T = TOPPINGS[this.toppingIndex];
      if ((T.scatter || 1) > 1 && Math.hypot(h.x - p.last.x, h.z - p.last.z) > (T.spread || 0.1) * this.sizeK * 0.9) { p.last = h.clone(); this.placeTopping(h, p.action); }
      return;
    }
    if (!h) h = this.planeHit(ray, 0.08);
    if (!h) return;
    p.cur = h; p.lastHit = h.clone();
    if (p.mode === 'hold') {
      const d = Math.hypot(h.x - p.start.x, h.z - p.start.z);
      if (d > 0.035 * Math.max(0.7, this.sizeK)) {
        if (p.t < 0.22) { this.cur.cream.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh = null; }
        else this.commitHold();
        p.mode = 'drag';
        const sp = p.t < 0.22 ? p.start : h;
        p.stroke = this.inside(sp.x, sp.z, this.edgeM()) ? this.newStroke(sp) : null;
      }
    }
    if (p.mode === 'drag') {
      if (!p.stroke) { if (!this.inside(h.x, h.z, this.edgeM())) return; p.stroke = this.newStroke(h); }
      this.feed(p.stroke, h);
    }
  }
  commitHold() {
    const p = this.press; this.updateHold(true);
    for (const s of p.holdStamps) this.stamp(s);
    this.cur.actions.push({ objs: [p.mesh], stamps: p.holdStamps, center: p.start.clone() });
    p.mesh = null; this.onChange && this.onChange();
  }
  // ----- smooth, stable strokes -----
  newStroke(start, carry) {
    const tip = this.stip(), mode = this.mode();
    const st = { pts: [], arcs: [], scales: [], stamped: 0, mesh: null, dirty: true, brush: V(start.x, 0, start.z), cols: profColors(this.tip.prof, mode, this.tip.ao), allStamps: [], noRamp: !!carry, tip };
    if (carry) { st.pts.push(carry.clone()); st.arcs.push(0); st.scales.push(1); }
    else this.emit(st, start.x, start.z);
    return st;
  }
  edgeM() { return Math.min(0.045, this.stip().halfW * 0.55 + 0.006); }
  feed(st, h) {
    const tip = st.tip, LAZY = 0.012 + tip.halfW * 0.15, STEP = Math.max(0.0055, tip.halfW * 0.09);
    const dx = h.x - st.brush.x, dz = h.z - st.brush.z, d = Math.hypot(dx, dz);
    if (d > LAZY) { st.brush.x += dx * (d - LAZY) / d; st.brush.z += dz * (d - LAZY) / d; }
    this.advance(st, STEP);
  }
  advance(st, STEP) {
    let last = st.pts[st.pts.length - 1], moved = 0;
    const m = this.edgeM();
    for (let guard = 0; guard < 400; guard++) {
      const dx = st.brush.x - last.x, dz = st.brush.z - last.z, d = Math.hypot(dx, dz);
      if (d < STEP) break;
      const nx = last.x + dx / d * STEP, nz = last.z + dz / d * STEP;
      if (!this.inside(nx, nz, m)) { // leaving the cookie: end this piece cleanly, no spill
        if (st.pts.length > 1) this.finishStroke(st); else if (st.mesh) { this.cur.cream.remove(st.mesh); st.mesh.geometry.dispose(); }
        if (this.press && this.press.stroke === st) this.press.stroke = null;
        return;
      }
      this.emit(st, nx, nz); last = st.pts[st.pts.length - 1]; moved += STEP;
    }
    if (moved) {
      st.dirty = true; if (this.press) this.press.speed += moved;
      const tip = st.tip, cur = st.arcs[st.arcs.length - 1];
      while (st.stamped < st.pts.length && st.arcs[st.stamped] < cur - tip.halfW * 2.4 - 0.02) this.stampStrokePoint(st, st.stamped++);
      if (st.pts.length > 520) { this.finishStroke(st, true); const np = st.pts[st.pts.length - 1]; const ns = this.newStroke(np, np); ns.brush.copy(st.brush); this.press.stroke = ns; }
    }
  }
  emit(st, x, z) {
    const tip = st.tip, n = st.pts.length;
    const a = n ? st.arcs[n - 1] + Math.hypot(x - st.pts[n - 1].x, z - st.pts[n - 1].z) : 0;
    const s = this.scaleAt(a, st);
    let ys = this.foot(x, z, tip.halfW * 0.6); if (ys < -1e8) ys = n ? st.pts[n - 1].y - tip.halfH : PLATE_Y;
    let y = ys + tip.halfH * s + 0.003;
    if (n) { const py = st.pts[n - 1].y; const step = Math.hypot(x - st.pts[n - 1].x, z - st.pts[n - 1].z); const dy = clamp(y - py, -step * 1.6, step * 2.4); y = py + dy * 0.65; }
    st.pts.push(V(x, y, z)); st.arcs.push(a); st.scales.push(s);
  }
  scaleAt(a, st) {
    if (st.tip.drag === 'shells') { const f = a / (0.17 * this.sizeK), fr = f - Math.floor(f); return 0.6 + 0.75 * (fr < 0.3 ? smoothstep(0, 0.3, fr) : Math.pow(1 - (fr - 0.3) / 0.7, 1.3)); }
    return 1;
  }
  latAmp(st) { return { wave: 0.042, ruffle: 0.016, leafwave: 0.03 }[st.tip.drag] || 0; }
  latAt(a, st) {
    const k = this.sizeK;
    switch (st.tip.drag) {
      case 'wave': return 0.042 * k * Math.sin(Math.PI * 2 * a / (0.16 * k));
      case 'ruffle': return 0.016 * k * Math.sin(Math.PI * 2 * a / (0.1 * k));
      case 'leafwave': return 0.03 * k * Math.sin(Math.PI * 2 * a / (0.1 * k));
    }
    return 0;
  }
  stampStrokePoint(st, i) {
    const tip = st.tip, s = st.scales[i], p = st.pts[i];
    const sp = [p.x, p.z, tip.halfW * s + this.latAmp(st) * this.sizeK, p.y + tip.topH * s, (tip.topH + tip.halfH) * s];
    this.stamp(sp); st.allStamps.push(sp);
  }
  strokeGeo(st, final) {
    const n = st.pts.length; if (n < 2) return null;
    const total = st.arcs[n - 1];
    const S = st.scales.map((s, i) => { let k = s; const a = st.arcs[i]; if (!st.noRamp) k *= lerp(0.5, 1, smoothstep(0, 0.05, a)); if (final) k *= lerp(0.3, 1, smoothstep(0, 0.045, total - a)); return k; });
    return sweep(st.tip.sprof, st.pts, { scale: S, lat: st.arcs.map(a => this.latAt(a, st)), colors: st.cols, capF: final ? 0.35 : 0.05 });
  }
  finishStroke(st, split = false) {
    while (st.stamped < st.pts.length) this.stampStrokePoint(st, st.stamped++);
    const g = this.strokeGeo(st, !split);
    if (g) {
      if (!st.mesh) { st.mesh = new THREE.Mesh(g, creamMat()); st.mesh.castShadow = st.mesh.receiveShadow = true; this.cur.cream.add(st.mesh); }
      else { st.mesh.geometry.dispose(); st.mesh.geometry = g; }
      this.cur.actions.push({ objs: [st.mesh], stamps: st.allStamps });
    } else if (st.mesh) this.cur.cream.remove(st.mesh);
    this.onChange && this.onChange();
  }
  up() {
    const p = this.press; if (!p) return;
    if (p.mode === 'top') { this.press = null; if (!p.action.objs.length) this.cur.actions.splice(this.cur.actions.indexOf(p.action), 1); this.onChange && this.onChange(); return; }
    if (p.mode === 'hold') {
      this.updateHold(true);
      for (const s of p.holdStamps) this.stamp(s);
      this.cur.actions.push({ objs: [p.mesh], stamps: p.holdStamps, center: p.start.clone() });
      this.onChange && this.onChange();
    } else if (p.stroke) {
      const st = p.stroke; st.brush.set(p.lastHit.x, 0, p.lastHit.z);
      this.advance(st, Math.max(0.004, st.tip.halfW * 0.06));
      if (p.stroke === st) this.finishStroke(st);
    }
    this.press = null;
    this.sfx.squeezeStop();
  }
  cancel() { if (this.press) this.up(); }
  // ----- toppings -----
  placeTopping(h, action) {
    const T = TOPPINGS[this.toppingIndex], k = this.sizeK;
    const n = T.scatter || 1, cam = this.camDirLocal();
    let placed = 0;
    for (let i = 0; i < n; i++) {
      let x = h.x, z = h.z;
      if (n > 1) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * T.spread * k; x += Math.cos(a) * r; z += Math.sin(a) * r; }
      if (!this.inside(x, z, 0.02)) continue;
      const y = this.sample(x, z); if (y < -1e8) continue;
      const o = T.make(); o.scale.multiplyScalar(k);
      const e = 0.02; const nx = this.sample(x - e, z) - this.sample(x + e, z), nz = this.sample(x, z - e) - this.sample(x, z + e);
      const nrm = V(nx, 2 * e, nz).normalize();
      if (T.up) { o.rotation.order = 'YXZ'; o.rotation.y = Math.atan2(cam.x, cam.z) + (Math.random() - 0.5) * 0.5; o.rotation.x = -(T.tilt || 0) + (Math.random() - 0.5) * 0.15; o.rotation.z = (Math.random() - 0.5) * 0.2; }
      else { const q = new THREE.Quaternion().setFromUnitVectors(UP, nrm); o.quaternion.copy(q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * Math.PI * 2))); }
      o.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
      const ty = y + (T.lift || 0) * k;
      o.position.set(x, ty + 0.35 + i * 0.015, z);
      this.cur.tops.add(o); action.objs.push(o); placed++;
      this.drops.push({ o, ty, v: 0, delay: i * 0.02, bounce: 0, k });
    }
    if (placed) { this.sfx.tink(); this.onChange && this.onChange(); }
  }
  undo() {
    if (!this.cur) return false;
    const a = this.cur.actions.pop(); if (!a) return false;
    for (const o of a.objs) { if (!o) continue; o.parent && o.parent.remove(o); if (o.isMesh && o.material === creamMat()) o.geometry.dispose(); }
    this.rebuildHM(); this.sfx.pop(0.5); this.onChange && this.onChange(); return true;
  }
  clear() {
    if (!this.cur) return;
    while (this.cur.actions.length) { const a = this.cur.actions.pop(); for (const o of a.objs) { if (!o) continue; o.parent && o.parent.remove(o); if (o.isMesh && o.material === creamMat()) o.geometry.dispose(); } }
    this.drops.length = 0; this.hm.set(this.cur.base); this.onChange && this.onChange();
  }
  spin(dx) { this.turnVel = dx; this.turn.rotation.y += dx; }
  update(dt, time) {
    const p = this.press;
    if (!p) { this.turn.rotation.y += this.turnVel; this.turnVel *= Math.exp(-dt * 5); if (Math.abs(this.turnVel) < 1e-5) this.turnVel = 0; }
    if (this.cur && this.popIn < 1) {
      if (this.popDelay > 0) { this.popDelay -= dt; if (this.popDelay <= 0) this.sfx.boing(); this.cur.root.scale.setScalar(0.01); }
      else {
        this.popIn = Math.min(1, this.popIn + dt * 1.9); const x = this.popIn - 1;
        const e = 1 + 3.2 * x ** 3 + 2.2 * x ** 2; // springy overshoot
        this.cur.root.scale.setScalar(Math.max(0.01, 0.35 + 0.65 * e));
        this.cur.root.position.y = Math.sin(Math.PI * this.popIn) * 0.35;
        this.cur.root.rotation.y = (1 - this.popIn) * 1.4;
      }
      if (this.popIn >= 1) { this.cur.root.position.y = 0; this.cur.root.rotation.y = 0; this.cur.root.scale.setScalar(1); }
    }
    if (p && p.mode !== 'top') {
      p.t += dt;
      if (p.mode === 'hold') this.updateHold(false);
      else if (p.stroke && p.stroke.dirty) {
        const g = this.strokeGeo(p.stroke, false);
        if (g) { if (!p.stroke.mesh) { p.stroke.mesh = new THREE.Mesh(g, creamMat()); p.stroke.mesh.castShadow = p.stroke.mesh.receiveShadow = true; this.cur.cream.add(p.stroke.mesh); } else { p.stroke.mesh.geometry.dispose(); p.stroke.mesh.geometry = g; } }
        p.stroke.dirty = false;
      }
      const intensity = p.mode === 'hold' ? 0.75 : clamp(0.35 + p.speed * 8, 0.35, 1);
      p.speed *= Math.exp(-dt * 10);
      this.sfx.squeezeLevel(intensity);
    }
    // piping bag follows the nozzle
    let tgt = this.bagIdle.clone().add(V(0, Math.sin(time * 1.6) * 0.03, 0));
    const piping = p && p.mode !== 'top';
    if (piping) {
      let lp;
      if (p.mode === 'hold') lp = V(p.start.x, p.start.y + Math.min(0.08 + p.t * 0.2, 0.3) * this.sizeK, p.start.z);
      else if (p.stroke && p.stroke.pts.length) { const q = p.stroke.pts[p.stroke.pts.length - 1]; lp = V(q.x, q.y + p.stroke.tip.topH + 0.03, q.z); }
      else lp = V(p.cur.x, Math.max(p.cur.y, 0.1) + 0.06, p.cur.z);
      this.slot.updateMatrixWorld(); tgt = this.slot.localToWorld(lp); this.group.worldToLocal(tgt);
    }
    this.bagPos.lerp(tgt, 1 - Math.exp(-dt * (piping ? 25 : 6)));
    this.bag.position.copy(this.bagPos);
    const sq = piping ? 0.93 + Math.sin(time * 18) * 0.015 : 1;
    this.bag.userData.inner.scale.set(sq, 1 + (1 - sq) * 0.5, sq);
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      if (d.delay > 0) { d.delay -= dt; continue; }
      d.v -= 6 * dt; d.o.position.y += d.v * dt;
      if (d.o.position.y <= d.ty) {
        d.o.position.y = d.ty;
        if (d.bounce < 2 && Math.abs(d.v) > 0.3) { d.v = -d.v * 0.25; d.bounce++; } else { this.drops.splice(i, 1); d.o.scale.setScalar(d.k); continue; }
      }
      const sqz = 1 + Math.min(0.25, Math.abs(d.v) * 0.05);
      d.o.scale.set(d.k / Math.sqrt(sqz), d.k * sqz, d.k / Math.sqrt(sqz));
    }
  }
  settle() { for (const d of this.drops) { d.o.position.y = d.ty; d.o.scale.setScalar(d.k); } this.drops.length = 0; if (this.cur) { this.popIn = 1; this.popDelay = 0; this.cur.root.scale.setScalar(1); this.cur.root.position.y = 0; this.cur.root.rotation.y = 0; } }
  hideBag(v) { this.bag.visible = !v; }
}
