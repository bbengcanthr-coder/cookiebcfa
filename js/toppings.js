// Cute 3D toppings
import * as THREE from 'three';
import { cookieBody } from './cookies.js';
import { sweep, starProf } from './sweep.js';

const C = {};
const once = (k, f) => (C[k] ||= f());
const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15, ...o });
const M = (k, color, o) => once('m' + k + color, () => mat(color, o));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function starShape(r, ri = 0.48, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * ri : r; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath(); return s;
}
export function heartShape(r) {
  const s = new THREE.Shape();
  s.moveTo(0, -r * 0.9); s.bezierCurveTo(-r * 1.6, -r * 0.1, -r * 0.9, r * 1.25, 0, r * 0.45); s.bezierCurveTo(r * 0.9, r * 1.25, r * 1.6, -r * 0.1, 0, -r * 0.9);
  return s;
}
const ext = (shape, depth, bevel) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 }); g.center(); return g; };
function stripeTex(a, b, n = 6, diag = true) {
  return once('st' + a + b + n, () => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const c = cv.getContext('2d');
    c.fillStyle = a; c.fillRect(0, 0, 256, 64); c.fillStyle = b;
    for (let i = -2; i < n * 2; i++) { const x = i * 256 / n; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 256 / n / 2, 0); c.lineTo(x + 256 / n / 2 + (diag ? 64 : 0), 64); c.lineTo(x + (diag ? 64 : 0), 64); c.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  });
}
function swirlTex() {
  return once('swirl', () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
    for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(60, -20, 120, 10); c.quadraticCurveTo(70, 20, 0, 0); c.fillStyle = i % 2 ? '#e8344a' : '#ff8fa0'; c.fill(); }
    c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fillStyle = '#fff'; c.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
function seedTex() {
  return once('seeds', () => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#ff3b4e'); g.addColorStop(1, '#e0122e'); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 10; i++) { const x = (i + (j % 2) * 0.5) * 25.6, y = 20 + j * 28; c.fillStyle = '#ffe27a'; c.beginPath(); c.ellipse(x, y, 2.5, 4, 0, 0, 7); c.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}

const RAINBOW = ['#ff5a7a', '#ffd23f', '#5ad1ff', '#7ee081', '#b78cff', '#ffffff', '#ff9f43'];
const PASTEL = ['#ffd1dc', '#fff4b8', '#c8f2e0', '#cfe3ff', '#e5d4ff', '#ffffff'];

export const TOPPINGS = [
  {
    id: 'sprinkles', scatter: 16, spread: 0.14, lie: true, make() {
      const g = new THREE.Group(); const m = new THREE.Mesh(once('spr', () => new THREE.CapsuleGeometry(0.0075, 0.03, 4, 8)), M('spr', pick(RAINBOW), { roughness: 0.35 }));
      m.rotation.z = Math.PI / 2; m.position.y = 0.007; g.add(m); return g;
    },
  },
  {
    id: 'pearls', scatter: 12, spread: 0.13, lie: true, make() {
      const g = new THREE.Group(); const m = new THREE.Mesh(once('prl', () => new THREE.SphereGeometry(0.012, 12, 8)), M('prl', pick(PASTEL), { roughness: 0.2, iridescence: 0.5 })); m.position.y = 0.009; g.add(m); return g;
    },
  },
  {
    id: 'dragee', scatter: 7, spread: 0.11, lie: true, make() {
      const g = new THREE.Group(); const m = new THREE.Mesh(once('drg', () => new THREE.SphereGeometry(0.018, 16, 12)), M('drg', pick(['#f0c75e', '#f0c75e', '#e2e6ee']), { metalness: 1, roughness: 0.18 })); m.position.y = 0.014; g.add(m); return g;
    },
  },
  {
    id: 'stars', scatter: 7, spread: 0.13, lie: true, make() {
      const g = new THREE.Group(); const m = new THREE.Mesh(once('stg', () => ext(starShape(0.028), 0.006, 0.004)), M('stg', pick(['#ffd23f', '#ffffff', '#ff8fb1', '#f0c75e']), { roughness: 0.3 }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.008; g.add(m); return g;
    },
  },
  {
    id: 'hearts', scatter: 7, spread: 0.13, lie: true, make() {
      const g = new THREE.Group(); const m = new THREE.Mesh(once('hrt', () => ext(heartShape(0.022), 0.006, 0.005)), M('hrt', pick(['#ff4d6d', '#ff8fb1', '#ffc2d4', '#e8344a']), { roughness: 0.28 }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.008; g.add(m); return g;
    },
  },
  {
    id: 'snowflakes', scatter: 4, spread: 0.13, lie: true, make() {
      const geo = once('snf', () => {
        const parts = [];
        for (let k = 0; k < 6; k++) {
          const a = k * Math.PI / 3;
          const arm = new THREE.BoxGeometry(0.075, 0.005, 0.009); arm.translate(0.0375, 0, 0); arm.rotateY(a); parts.push(arm);
          for (const s of [-1, 1]) { const b = new THREE.BoxGeometry(0.026, 0.005, 0.007); b.translate(0.013, 0, 0); b.rotateY(s * 0.8); b.translate(0.045, 0, 0); b.rotateY(a); parts.push(b); }
        }
        return mergeAll(parts);
      });
      const g = new THREE.Group(); const m = new THREE.Mesh(geo, M('snf', '#ffffff', { roughness: 0.25, sheen: 1, sheenColor: new THREE.Color('#bfe6ff') })); m.position.y = 0.006; g.add(m); return g;
    },
  },
  {
    id: 'marsh', scatter: 4, spread: 0.11, lie: true, make() {
      const geo = once('msh', () => { const p = []; const r = 0.026, h = 0.034, b = 0.008; for (let i = 0; i <= 4; i++) { const a = -Math.PI / 2 + i / 4 * Math.PI / 2; p.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b)); } for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; p.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b)); } p.unshift(new THREE.Vector2(0, 0)); p.push(new THREE.Vector2(0, h)); const g = new THREE.LatheGeometry(p, 20); g.translate(0, -h / 2, 0); return g; });
      const g = new THREE.Group(); const m = new THREE.Mesh(geo, M('msh', pick(['#ffffff', '#ffd1e0', '#d9f5ea', '#fff1c9']), { roughness: 0.75, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color('#ffffff') }));
      if (Math.random() < 0.5) { m.rotation.z = Math.PI / 2; m.position.y = 0.024; } else m.position.y = 0.017; g.add(m); return g;
    },
  },
  {
    id: 'chips', scatter: 5, spread: 0.11, lie: true, make() {
      const geo = once('chp', () => { const p = []; for (let i = 0; i <= 10; i++) { const t = i / 10; p.push(new THREE.Vector2(0.022 * Math.pow(1 - t, 1.4) + 0.0001, t * 0.032)); } p.unshift(new THREE.Vector2(0, 0)); return new THREE.LatheGeometry(p, 18); });
      const g = new THREE.Group(); g.add(new THREE.Mesh(geo, M('chp', pick(['#4a2618', '#4a2618', '#f3e3c8']), { roughness: 0.25 }))); return g;
    },
  },
  {
    id: 'cherry', up: true, make() {
      const g = new THREE.Group();
      const b = new THREE.Mesh(once('chb', () => new THREE.SphereGeometry(0.055, 28, 20)), M('chb', '#d3122b', { roughness: 0.12, clearcoat: 1 })); b.scale.set(1, 0.92, 1); b.position.y = 0.05; g.add(b);
      const st = new THREE.Mesh(once('chs', () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.09, 0), new THREE.Vector3(0.005, 0.15, 0), new THREE.Vector3(0.04, 0.19, 0)), 12, 0.0055, 6)), M('chs', '#5b7a2a', { roughness: 0.6 })); g.add(st);
      return g;
    },
  },
  {
    id: 'strawberry', up: true, make() {
      const g = new THREE.Group();
      const geo = once('stw', () => new THREE.LatheGeometry([[0, 0], [0.045, 0.004], [0.058, 0.03], [0.053, 0.065], [0.037, 0.1], [0.014, 0.126], [0, 0.132]].map(([x, y]) => new THREE.Vector2(x, y)), 26));
      const m = new THREE.Mesh(geo, once('stwm', () => mat('#ffffff', { map: seedTex(), roughness: 0.25 }))); m.position.y = 0.012; g.add(m);
      const lv = new THREE.Mesh(once('stl', () => { const e = ext(starShape(0.06, 0.32, 6), 0.004, 0.003); e.rotateX(-Math.PI / 2); return e; }), M('stl', '#3fa34d', { roughness: 0.4 })); lv.position.y = 0.012; g.add(lv);
      return g;
    },
  },
  {
    id: 'cane', up: true, lift: -0.05, make() {
      const geo = once('cn', () => { const pts = []; for (let i = 0; i <= 6; i++) pts.push(new THREE.Vector3(0, i / 6 * 0.17, 0)); for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI; pts.push(new THREE.Vector3(-0.04 + Math.cos(a) * 0.04, 0.17 + Math.sin(a) * 0.04, 0)); } pts.push(new THREE.Vector3(-0.08, 0.15, 0)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.014, 12); });
      const t = stripeTex('#ffffff', '#e8344a', 4, true); const m = new THREE.Mesh(geo, once('cnm', () => { const tt = t.clone(); tt.repeat.set(5, 1); tt.needsUpdate = true; return mat('#ffffff', { map: tt, roughness: 0.15, clearcoat: 1 }); }));
      const g = new THREE.Group(); g.add(m); return g;
    },
  },
  {
    id: 'peppermint', up: true, lift: -0.012, make() {
      const g = new THREE.Group();
      const m = new THREE.Mesh(once('ppm', () => { const c = new THREE.CylinderGeometry(0.048, 0.048, 0.02, 32); c.rotateX(Math.PI / 2); return c; }), once('ppmm', () => [mat('#ffffff', { roughness: 0.15 }), mat('#ffffff', { map: swirlTex(), roughness: 0.12, clearcoat: 1 }), mat('#ffffff', { map: swirlTex(), roughness: 0.12, clearcoat: 1 })]));
      m.position.y = 0.048; g.add(m); return g;
    },
  },
  {
    id: 'gingerman', up: true, lift: -0.06, make() {
      const g = new THREE.Group(); const b = cookieBody('ginger'); b.scale.setScalar(0.21); b.rotation.x = Math.PI / 2 - 0.12; b.position.y = 0.115; g.add(b); return g;
    },
  },
  {
    id: 'santahat', up: true, make() {
      const g = new THREE.Group();
      const cone = once('sh', () => { const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push(new THREE.Vector2(0.048 * (1 - t) + 0.002, t * 0.13)); } const l = new THREE.LatheGeometry(p, 24); const a = l.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), t = y / 0.13; a.setX(i, a.getX(i) + t * t * 0.05); a.setY(i, y * (1 - t * t * 0.18)); } l.computeVertexNormals(); return l; });
      g.add(new THREE.Mesh(cone, M('shr', '#d61f36', { roughness: 0.7, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color('#ff6b7a') })));
      const fluffy = M('fluff', '#ffffff', { roughness: 1, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color('#ffffff') });
      const br = new THREE.Mesh(once('shb', () => { const t = new THREE.TorusGeometry(0.048, 0.017, 10, 28); t.rotateX(Math.PI / 2); return t; }), fluffy); br.position.y = 0.008; g.add(br);
      const pm = new THREE.Mesh(once('shp', () => new THREE.SphereGeometry(0.02, 14, 10)), fluffy); pm.position.set(0.05, 0.107, 0); g.add(pm);
      g.position.y = 0.01; return g;
    },
  },
  {
    id: 'holly', lie: true, make() {
      const g = new THREE.Group();
      const leaf = once('hl', () => { const s = new THREE.Shape(); const N = 7; s.moveTo(-0.06, 0); for (let i = 1; i <= N; i++) { const x = -0.06 + 0.12 * i / N, xm = -0.06 + 0.12 * (i - 0.5) / N; const w = 0.028 * Math.sin(Math.PI * i / N), wm = 0.028 * Math.sin(Math.PI * (i - 0.5) / N) * 0.62; s.quadraticCurveTo(xm, wm, x, w + (i === N ? 0 : 0.004)); } for (let i = N - 1; i >= 0; i--) { const x = -0.06 + 0.12 * i / N, xm = -0.06 + 0.12 * (i + 0.5) / N; const w = -0.028 * Math.sin(Math.PI * i / N), wm = -0.028 * Math.sin(Math.PI * (i + 0.5) / N) * 0.62; s.quadraticCurveTo(xm, wm, x, w - (i === 0 ? 0 : 0.004)); } return ext(s, 0.004, 0.002); });
      const lm = M('hlm', '#1f7a3d', { roughness: 0.2, clearcoat: 1 });
      for (const s of [-1, 1]) { const l = new THREE.Mesh(leaf, lm); l.rotation.x = -Math.PI / 2 + 0.25; l.rotation.z = s * 0.5; l.position.set(s * 0.05, 0.012, 0.012); g.add(l); }
      const bg = once('hb', () => new THREE.SphereGeometry(0.016, 14, 10)); const bm = M('hbm', '#d6142e', { roughness: 0.1, clearcoat: 1 });
      [[0, 0.02, -0.005], [-0.017, 0.016, 0.012], [0.017, 0.016, 0.012]].forEach(p => { const b = new THREE.Mesh(bg, bm); b.position.set(...p); g.add(b); });
      return g;
    },
  },
  {
    id: 'tree', up: true, make() {
      const g = new THREE.Group(); const gm = M('trg', '#2f9e5b', { roughness: 0.45 });
      [[0.055, 0.075, 0.035], [0.043, 0.065, 0.08], [0.031, 0.055, 0.12]].forEach(([r, h, y]) => { const c = new THREE.Mesh(once('cone' + r, () => new THREE.ConeGeometry(r, h, 18)), gm); c.position.y = y; g.add(c); });
      const st = new THREE.Mesh(once('trs', () => ext(starShape(0.025), 0.008, 0.004)), M('trs', '#ffd23f', { metalness: 0.4, roughness: 0.25 })); st.position.y = 0.165; g.add(st);
      const dg = once('trd', () => new THREE.SphereGeometry(0.0075, 8, 6));
      const cols = ['#ff4d6d', '#ffd23f', '#5ad1ff', '#ffffff'];
      for (let i = 0; i < 12; i++) { const y = 0.02 + (i / 12) * 0.12, r = 0.055 - (y / 0.15) * 0.035, a = i * 2.4; const d = new THREE.Mesh(dg, M('trd', cols[i % 4], { roughness: 0.2 })); d.position.set(Math.cos(a) * r * 0.78, y, Math.sin(a) * r * 0.78); g.add(d); }
      return g;
    },
  },
  {
    id: 'snowman', up: true, make() {
      const g = new THREE.Group(); const w = M('snw', '#ffffff', { roughness: 0.6, clearcoat: 0.2, sheen: 1, sheenColor: new THREE.Color('#dff1ff') });
      const sg = once('sp1', () => new THREE.SphereGeometry(1, 20, 14));
      const b1 = new THREE.Mesh(sg, w); b1.scale.setScalar(0.045); b1.position.y = 0.04; g.add(b1);
      const b2 = new THREE.Mesh(sg, w); b2.scale.setScalar(0.033); b2.position.y = 0.106; g.add(b2);
      const hat = new THREE.Mesh(once('smh', () => new THREE.CylinderGeometry(0.022, 0.022, 0.035, 16)), M('smh', '#2b2433', { roughness: 0.5 })); hat.position.y = 0.152; g.add(hat);
      const brim = new THREE.Mesh(once('smb', () => new THREE.CylinderGeometry(0.034, 0.034, 0.006, 18)), M('smh', '#2b2433', { roughness: 0.5 })); brim.position.y = 0.136; g.add(brim);
      const nose = new THREE.Mesh(once('smn', () => { const c = new THREE.ConeGeometry(0.008, 0.035, 10); c.rotateX(Math.PI / 2); return c; }), M('smn', '#ff8a2a')); nose.position.set(0, 0.105, 0.045); g.add(nose);
      const eg = once('sme', () => new THREE.SphereGeometry(0.0055, 8, 6)); const em = M('sme', '#1d1420');
      for (const s of [-1, 1]) { const e = new THREE.Mesh(eg, em); e.position.set(s * 0.012, 0.115, 0.03); g.add(e); }
      const sc = new THREE.Mesh(once('sms', () => { const t = new THREE.TorusGeometry(0.03, 0.009, 8, 22); t.rotateX(Math.PI / 2); return t; }), M('sms', '#e8344a', { roughness: 0.7, clearcoat: 0 })); sc.position.y = 0.078; g.add(sc);
      return g;
    },
  },
  {
    id: 'stick', up: true, lift: -0.07, tilt: 0.35, make() {
      const g = new THREE.Group();
      const bis = new THREE.Mesh(once('stb', () => new THREE.CylinderGeometry(0.011, 0.011, 0.08, 14)), M('stb', '#e2ad69', { roughness: 0.7, clearcoat: 0 })); bis.position.y = 0.04; g.add(bis);
      const ch = new THREE.Mesh(once('stc', () => new THREE.CapsuleGeometry(0.014, 0.19, 4, 14)), M('stc', '#4a2618', { roughness: 0.25 })); ch.position.y = 0.175; g.add(ch);
      const sp = once('sts', () => new THREE.CapsuleGeometry(0.003, 0.01, 2, 5));
      for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(sp, M('spr', pick(RAINBOW))); const a = Math.random() * Math.PI * 2, y = 0.09 + Math.random() * 0.17; s.position.set(Math.cos(a) * 0.016, y, Math.sin(a) * 0.016); s.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); g.add(s); }
      return g;
    },
  },
  {
    id: 'goldstar', up: true, lift: -0.035, make() {
      const g = new THREE.Group(); const m = new THREE.Mesh(once('gst', () => ext(starShape(0.075, 0.47), 0.016, 0.008)), M('gst', '#f2c14e', { metalness: 1, roughness: 0.2 })); m.position.y = 0.075; g.add(m); return g;
    },
  },
  {
    id: 'lentils', scatter: 6, spread: 0.13, lie: true, make() {
      const g = new THREE.Group(); const m = new THREE.Mesh(once('len', () => new THREE.SphereGeometry(0.03, 20, 12)), M('len', pick(['#e8343f', '#2fa35a', '#ffd23f', '#4a90e2', '#ff8a2a', '#8a5a44']), { roughness: 0.12, clearcoat: 1 }));
      m.scale.set(1, 0.48, 1); m.position.y = 0.014; g.add(m); return g;
    },
  },
  {
    id: 'gumdrop', scatter: 3, spread: 0.11, make() {
      const geo = once('gum', () => { const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push(new THREE.Vector2(0.034 * Math.pow(Math.cos(t * Math.PI / 2), 0.7) + 0.0001, 0.05 * Math.sin(t * Math.PI / 2) * (1 - 0.1 * t))); } p.unshift(new THREE.Vector2(0, 0)); return new THREE.LatheGeometry(p, 22); });
      const g = new THREE.Group(); g.add(new THREE.Mesh(geo, M('gum', pick(['#ff5a6e', '#4fd08a', '#ffd23f', '#b78cff', '#ff9f43']), { roughness: 0.85, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color('#ffffff'), transmission: 0, thickness: 0.2 }))); return g;
    },
  },
  {
    id: 'raspberry', up: true, make() {
      const g = new THREE.Group(); const dg = once('rsd', () => new THREE.SphereGeometry(0.011, 10, 8)); const mm = M('rsp', '#d61f4d', { roughness: 0.3, clearcoat: 0.8 });
      for (let j = 0; j < 6; j++) { const y = 0.012 + j * 0.011, r = 0.03 * Math.sin(Math.PI * (j + 1) / 7.5) + 0.004, n = Math.max(3, Math.round(r * 260)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + j * 0.5; const d = new THREE.Mesh(dg, mm); d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(d); } }
      const core = new THREE.Mesh(once('rsc', () => new THREE.SphereGeometry(0.026, 14, 10)), mm); core.scale.set(1, 1.3, 1); core.position.y = 0.04; g.add(core); return g;
    },
  },
  {
    id: 'blueberry', scatter: 3, spread: 0.1, lie: true, make() {
      const g = new THREE.Group(); const b = new THREE.Mesh(once('blu', () => new THREE.SphereGeometry(0.026, 18, 14)), M('blu', '#3b4a8f', { roughness: 0.55, clearcoat: 0.3, sheen: 1, sheenColor: new THREE.Color('#9fb2ff') })); b.scale.set(1, 0.9, 1); b.position.y = 0.023; g.add(b);
      const cr = new THREE.Mesh(once('blc', () => { const e = ext(starShape(0.009, 0.45, 5), 0.003, 0.001); e.rotateX(-Math.PI / 2); return e; }), M('blc', '#2b2f55', { roughness: 0.7 })); cr.position.y = 0.046; g.add(cr); return g;
    },
  },
  {
    id: 'mint', lie: true, make() {
      const g = new THREE.Group();
      const leaf = once('mnt', () => { const s = new THREE.Shape(); s.moveTo(0, -0.045); s.bezierCurveTo(0.04, -0.02, 0.035, 0.03, 0, 0.05); s.bezierCurveTo(-0.035, 0.03, -0.04, -0.02, 0, -0.045); const e = ext(s, 0.003, 0.002); e.rotateX(-Math.PI / 2); return e; });
      const lm = M('mnt', '#3fae5f', { roughness: 0.35, clearcoat: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#bfffcf') });
      for (const sg of [-1, 1]) { const l = new THREE.Mesh(leaf, lm); l.rotation.y = sg * 0.6; l.rotation.z = sg * 0.25; l.position.set(sg * 0.022, 0.012, 0); g.add(l); }
      return g;
    },
  },
  {
    id: 'anise', lie: true, make() {
      const g = new THREE.Group(); const geo = once('ans', () => { const e = ext(starShape(0.05, 0.25, 8), 0.016, 0.006); e.rotateX(-Math.PI / 2); return e; });
      const m = new THREE.Mesh(geo, M('ans', '#6b3a22', { roughness: 0.8, clearcoat: 0.1 })); m.position.y = 0.012; g.add(m);
      const sd = once('ansd', () => new THREE.SphereGeometry(0.006, 8, 6));
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 2; const d = new THREE.Mesh(sd, M('ansd', '#c99a63', { roughness: 0.3 })); d.position.set(Math.cos(a) * 0.022, 0.022, Math.sin(a) * 0.022); d.scale.set(1.4, 0.8, 1); g.add(d); }
      return g;
    },
  },
  {
    id: 'meringue', scatter: 3, spread: 0.1, make() {
      const geo = once('mer', () => { const P = [], S = []; for (let i = 0; i < 22; i++) { const u = i / 21; P.push(new THREE.Vector3(0, u * 0.07, 0)); S.push(Math.max(0.038 * Math.pow(1 - Math.pow(u, 1.5), 0.9), 0.002)); } return sweep(starProf(8, 0.55, 5, 1), P, { scale: S, rot: P.map((_, i) => i * 0.03), capF: 0.1 }); });
      const g = new THREE.Group(); g.add(new THREE.Mesh(geo, M('mer', pick(['#fffaf2', '#ffd6e2', '#dff5ea']), { roughness: 0.75, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color('#ffffff') }))); return g;
    },
  },
  {
    id: 'glitter', scatter: 22, spread: 0.15, lie: true, make() {
      const g = new THREE.Group(); const m = new THREE.Mesh(once('glt', () => { const p = new THREE.CircleGeometry(0.011, 5); p.rotateX(-Math.PI / 2); return p; }), M('glt', pick(['#f2c14e', '#f6d77a', '#e6e9f0']), { metalness: 1, roughness: 0.15, side: THREE.DoubleSide, clearcoat: 0 }));
      m.position.y = 0.004; m.rotation.set((Math.random() - 0.5) * 0.6, 0, (Math.random() - 0.5) * 0.6); g.add(m); return g;
    },
  },
];

function mergeAll(geos) {
  // simple merge of non-indexed / indexed geometries with position+normal only
  let total = 0; const nonIdx = geos.map(g => g.index ? g.toNonIndexed() : g);
  for (const g of nonIdx) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3); let o = 0;
  for (const g of nonIdx) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out;
}
