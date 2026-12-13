// Gingerbread cookies: shapes, royal icing, candies, cracking & shattering
import * as THREE from 'three';
import { clamp, lerp, smoothstep, smin, circle, capsule, rbox, star, heart, poly, arc, polyline, fbm, vnoise, rng, buildPillow } from './sdf.js';

export const IC = { WHITE: '#fffaf2', RED: '#e8344a', GREEN: '#2fa35a', PINK: '#ff9ec0', YELLOW: '#ffcf3a', BLUE: '#8fd3ff', DARK: '#3a2016', ORANGE: '#ff8a2a', MINT: '#79dcc0', MINT2: '#4fc4a5', GOLD: '#f4c542', LILAC: '#c6a8ff' };
const FH = 0.011; // flood height

// ---------- dough surface ----------
function makeTop(sdf) {
  return (x, y) => {
    const din = -sdf(x, y); if (din <= 0) return 0;
    const e = Math.min(din / 0.07, 1);
    return 0.075 * Math.sqrt(1 - (1 - e) * (1 - e)) + 0.02 * smoothstep(0.05, 0.35, din) + 0.0035 * fbm(x * 14, y * 14) * smoothstep(0, 0.05, din);
  };
}
const bottomZ = (din) => { if (din <= 0) return 0; const e = Math.min(din / 0.035, 1); return -0.03 * Math.sqrt(1 - (1 - e) * (1 - e)); };

const DOUGH = {
  ginger: { center: '#c8803f', edge: '#8a461b', bottom: '#74391a', crumb: '#b8763c' },
  sugar: { center: '#efc27c', edge: '#c88a43', bottom: '#ad6d33', crumb: '#f0cf93' },
  choco: { center: '#6e4128', edge: '#4a2817', bottom: '#3c2013', crumb: '#7a4a2e' },
  velvet: { center: '#c0524a', edge: '#8f302b', bottom: '#7a2622', crumb: '#cf6a5e' },
};
export const DOUGHS = ['ginger', 'sugar', 'choco', 'velvet'];
export const DOUGH_COL = Object.fromEntries(Object.entries(DOUGH).map(([k, v]) => [k, v.center]));
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const DL = {}; for (const k in DOUGH) { DL[k] = {}; for (const j in DOUGH[k]) DL[k][j] = lin(DOUGH[k][j]); }

function doughColor(kind) {
  const d = DL[kind];
  return (x, y, din, side) => {
    const n = fbm(x * 6 + 3, y * 6) * 0.05;
    if (side === 1) return d.bottom.map(v => v * (1 + n));
    if (side === 2) return d.crumb.map(v => v * (1 + n * 2));
    const f = smoothstep(0.0, 0.12, din);
    return [0, 1, 2].map(i => lerp(d.edge[i], d.center[i], f) * (1 + n + 0.03 * vnoise(x * 30, y * 30)));
  };
}

let _tex = null;
function doughTextures() {
  if (_tex) return _tex;
  const S = 512;
  const a = document.createElement('canvas'); a.width = a.height = S; const c = a.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, S, S);
  const r = rng(7);
  for (let i = 0; i < 2600; i++) { const s = r() * 1.6 + 0.4; c.fillStyle = `rgba(${70 + r() * 40},${30 + r() * 20},${10},${0.25 + r() * 0.4})`; c.beginPath(); c.arc(r() * S, r() * S, s, 0, 7); c.fill(); }
  for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(255,240,215,${0.3 + r() * 0.4})`; c.fillRect(r() * S, r() * S, 1.5, 1.5); }
  const b = document.createElement('canvas'); b.width = b.height = 256; const bc = b.getContext('2d'); const im = bc.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const v = 128 + 70 * fbm(i / 9, j / 9) + 40 * vnoise(i / 2.5, j / 2.5); const k = (j * 256 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = clamp(v, 0, 255); im.data[k + 3] = 255; }
  bc.putImageData(im, 0, 0);
  const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  _tex = { map, bump };
  return _tex;
}
let _doughMat = null;
export function doughMat() {
  if (_doughMat) return _doughMat;
  const t = doughTextures();
  _doughMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: t.map, bumpMap: t.bump, bumpScale: 2.2, roughness: 0.84 });
  return _doughMat;
}
const icingMats = {};
function icingMat(col) {
  if (!icingMats[col]) icingMats[col] = new THREE.MeshPhysicalMaterial({ color: col, roughness: col === IC.DARK ? 0.28 : 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4, sheen: 0.3, sheenColor: new THREE.Color('#ffffff') });
  return icingMats[col];
}
const candyMats = {};
function candyMat(col, kind) {
  const k = col + kind;
  if (!candyMats[k]) candyMats[k] = kind === 'pearl'
    ? new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.18, metalness: 0.1, clearcoat: 1, iridescence: 0.4 })
    : new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  return candyMats[k];
}
const SPH = new THREE.SphereGeometry(1, 20, 14);

// ---------- decoration helpers ----------
const outline = (sdf, inset = 0.045, w = 0.011) => (x, y) => Math.abs(sdf(x, y) + inset) - w;
function face(cx, cy, s = 1, onFlood = false) {
  return {
    icing: [
      { color: IC.DARK, kind: 'line', onFlood, w: 0.009 * s, sdf: (x, y) => arc(x, y, cx, cy + 0.005 * s, 0.038 * s, Math.PI * 1.18, Math.PI * 1.82, 0.0085 * s) },
      { color: IC.PINK, kind: 'dot', onFlood, sdf: (x, y) => Math.min(circle(x, y, cx - 0.105 * s, cy - 0.012 * s, 0.024 * s), circle(x, y, cx + 0.105 * s, cy - 0.012 * s, 0.024 * s)) },
    ],
    candies: [
      { x: cx - 0.068 * s, y: cy + 0.035 * s, r: 0.026 * s, color: IC.DARK, kind: 'eye', onFlood },
      { x: cx + 0.068 * s, y: cy + 0.035 * s, r: 0.026 * s, color: IC.DARK, kind: 'eye', onFlood },
    ],
  };
}
function merge(...ds) { const o = { icing: [], candies: [] }; for (const d of ds) { if (d.icing) o.icing.push(...d.icing); if (d.candies) o.candies.push(...d.candies); } return o; }
const zig = (x0, x1, y, amp, n) => { const p = []; for (let i = 0; i <= n; i++) p.push([lerp(x0, x1, i / n), y + (i % 2 ? -amp : amp)]); return p; };
const zigV = (x, y0, y1, amp, n) => { const p = []; for (let i = 0; i <= n; i++) p.push([x + (i % 2 ? -amp : amp), lerp(y0, y1, i / n)]); return p; };
const garland = (x0, x1, y0, sag, n = 10) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([lerp(x0, x1, t), y0 - sag * (1 - (2 * t - 1) ** 2)]); } return p; };
const line = (color, pts, w = 0.011, onFlood = false) => ({ color, kind: 'line', onFlood, w, sdf: (x, y) => polyline(x, y, pts, w) });

// ---------- shapes ----------
export const SHAPES = [
  {
    id: 'ginger', dough: 'ginger', bbox: [-0.5, -0.57, 0.5, 0.54],
    sdf: (x, y) => {
      let d = circle(x, y, 0, 0.31, 0.19);
      d = smin(d, rbox(x, y, 0, 0.01, 0.165, 0.17, 0.12), 0.06);
      d = smin(d, capsule(x, y, -0.36, 0.04, 0, 0.12, 0.085), 0.05);
      d = smin(d, capsule(x, y, 0.36, 0.04, 0, 0.12, 0.085), 0.05);
      d = smin(d, capsule(x, y, -0.04, -0.05, -0.2, -0.43, 0.1), 0.05);
      return smin(d, capsule(x, y, 0.04, -0.05, 0.2, -0.43, 0.1), 0.05);
    },
    deco(s) {
      return merge(
        { icing: [{ color: IC.WHITE, kind: 'line', sdf: outline(s.sdf) }] },
        face(0, 0.3, 1),
        {
          icing: [
            { color: IC.RED, kind: 'flood', sdf: (x, y) => Math.min(poly(x, y, [[0, 0.155], [-0.07, 0.19], [-0.07, 0.12]]) - 0.012, poly(x, y, [[0, 0.155], [0.07, 0.12], [0.07, 0.19]]) - 0.012, circle(x, y, 0, 0.155, 0.022)) },
            line(IC.WHITE, zigV(-0.3, 0.1, 0.0, 0.013, 4), 0.009), line(IC.WHITE, zigV(0.3, 0.1, 0.0, 0.013, 4), 0.009),
            line(IC.WHITE, [[-0.24, -0.33], [-0.205, -0.36], [-0.175, -0.33], [-0.145, -0.36], [-0.115, -0.33]], 0.009),
            line(IC.WHITE, [[0.24, -0.33], [0.205, -0.36], [0.175, -0.33], [0.145, -0.36], [0.115, -0.33]], 0.009),
          ],
          candies: [{ x: 0, y: 0.055, r: 0.03, color: '#3fbf7f', kind: 'candy' }, { x: 0, y: -0.045, r: 0.03, color: '#ff5a6e', kind: 'candy' }],
        });
    },
  },
  {
    id: 'tree', dough: 'ginger', bbox: [-0.5, -0.52, 0.5, 0.68],
    sdf: (x, y) => {
      let d = poly(x, y, [[0, 0.47], [-0.22, 0.2], [0.22, 0.2]]) - 0.035;
      d = smin(d, poly(x, y, [[0, 0.33], [-0.32, -0.03], [0.32, -0.03]]) - 0.035, 0.02);
      d = smin(d, poly(x, y, [[0, 0.14], [-0.41, -0.29], [0.41, -0.29]]) - 0.035, 0.02);
      d = smin(d, rbox(x, y, 0, -0.37, 0.08, 0.09, 0.025), 0.03);
      return smin(d, star(x, y, 0, 0.5, 0.13, 5, 2.4) - 0.02, 0.03);
    },
    deco(s) {
      return {
        icing: [
          { color: IC.WHITE, kind: 'line', sdf: (x, y) => Math.max(outline(s.sdf)(x, y), -(star(x, y, 0, 0.5, 0.15, 5, 2.4) - 0.02) ) },
          { color: IC.YELLOW, kind: 'flood', sdf: (x, y) => star(x, y, 0, 0.5, 0.115, 5, 2.4) - 0.01 },
          line(IC.WHITE, garland(-0.13, 0.13, 0.25, 0.03), 0.01), line(IC.WHITE, garland(-0.2, 0.2, 0.07, 0.04), 0.01), line(IC.WHITE, garland(-0.26, 0.26, -0.15, 0.045), 0.01),
        ],
        candies: [[0, 0.355, IC.RED], [-0.1, 0.14, '#5aa9ff'], [0.11, 0.155, IC.PINK], [-0.17, -0.06, IC.YELLOW], [0.17, -0.06, IC.RED], [0.0, -0.03, '#c58bff'], [0, -0.23, IC.YELLOW]].map(([x, y, c]) => ({ x, y, r: 0.024, color: c, kind: 'candy' })),
      };
    },
  },
  {
    id: 'star', dough: 'sugar', bbox: [-0.56, -0.5, 0.56, 0.56],
    sdf: (x, y) => star(x, y, 0, -0.02, 0.5, 5, 2.3) - 0.04,
    deco(s) {
      const cs = [IC.PINK, IC.MINT, IC.YELLOW, IC.BLUE, IC.LILAC];
      return merge({ icing: [{ color: IC.WHITE, kind: 'line', sdf: outline(s.sdf) }] }, face(0, -0.02, 1.15),
        { candies: cs.map((c, k) => { const a = Math.PI / 2 + k * Math.PI * 2 / 5; return { x: Math.cos(a) * 0.32, y: -0.02 + Math.sin(a) * 0.32, r: 0.024, color: c, kind: 'pearl' }; }) });
    },
  },
  {
    id: 'cane', dough: 'sugar', bbox: [-0.4, -0.6, 0.25, 0.46],
    sdf: (x, y) => {
      let d = capsule(x, y, 0.12, -0.48, 0.12, 0.15, 0.09);
      let h = y >= 0.15 ? Math.abs(Math.hypot(x + 0.07, y - 0.15) - 0.19) - 0.09 : Math.min(circle(x, y, 0.12, 0.15, 0.09), capsule(x, y, -0.26, 0.15, -0.26, 0.05, 0.09));
      return Math.min(d, h);
    },
    deco(s) {
      return {
        icing: [
          { color: IC.WHITE, kind: 'line', sdf: outline(s.sdf, 0.034, 0.01) },
          { color: IC.RED, kind: 'flood', sdf: (x, y) => { const t = (x - y) * 0.7071, P = 0.15; const m = ((t % P) + P) % P; return Math.max(s.sdf(x, y) + 0.056, Math.abs(m - P / 2) - P * 0.22); } },
        ],
        candies: [],
      };
    },
  },
  {
    id: 'stocking', dough: 'ginger', bbox: [-0.3, -0.48, 0.4, 0.56],
    sdf: (x, y) => smin(smin(rbox(x, y, -0.03, 0.12, 0.155, 0.27, 0.1), capsule(x, y, -0.03, -0.2, 0.2, -0.28, 0.15), 0.05), rbox(x, y, -0.03, 0.43, 0.21, 0.09, 0.05), 0.04),
    deco(s) {
      return {
        icing: [
          { color: IC.WHITE, kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.03, 0.34 - y) },
          { color: IC.RED, kind: 'flood', sdf: (x, y) => Math.min(Math.max(s.sdf(x, y) + 0.03, circle(x, y, 0.28, -0.3, 0.13)), Math.max(s.sdf(x, y) + 0.03, circle(x, y, -0.18, -0.29, 0.11))) },
          { color: IC.WHITE, kind: 'line', sdf: (x, y) => Math.max(outline(s.sdf)(x, y), y - 0.33) },
          line(IC.RED, zig(-0.15, 0.09, 0.08, 0.02, 6), 0.009),
        ],
        candies: [[-0.08, 0.22, IC.WHITE], [0.04, 0.17, '#3fbf7f'], [-0.07, -0.05, IC.WHITE], [0.07, -0.12, IC.YELLOW]].map(([x, y, c]) => ({ x, y, r: 0.022, color: c, kind: 'pearl' }))
          .concat([[-0.12, 0.43], [0.0, 0.47], [0.12, 0.43]].map(([x, y]) => ({ x, y, r: 0.018, color: IC.RED, kind: 'pearl', onFlood: true }))),
      };
    },
  },
  {
    id: 'bell', dough: 'ginger', bbox: [-0.45, -0.47, 0.45, 0.5],
    sdf: (x, y) => smin(smin(smin(circle(x, y, 0, 0.1, 0.25), rbox(x, y, 0, -0.2, 0.36, 0.085, 0.07), 0.22), circle(x, y, 0, -0.34, 0.075), 0.03), circle(x, y, 0, 0.39, 0.065), 0.04),
    deco(s) {
      return merge({
        icing: [
          { color: IC.WHITE, kind: 'line', sdf: outline(s.sdf) },
          { color: IC.RED, kind: 'flood', sdf: (x, y) => Math.max(Math.min(circle(x, y, -0.08, 0.27, 0.052), circle(x, y, 0.08, 0.27, 0.052), circle(x, y, 0, 0.27, 0.032), capsule(x, y, -0.02, 0.26, -0.07, 0.2, 0.02), capsule(x, y, 0.02, 0.26, 0.07, 0.2, 0.02)), s.sdf(x, y) + 0.06) },
          line(IC.WHITE, zig(-0.27, 0.27, -0.17, 0.022, 8), 0.01),
        ], candies: [{ x: 0, y: -0.34, r: 0.035, color: IC.GOLD, kind: 'pearl' }],
      }, face(0, 0.05, 1));
    },
  },
  {
    id: 'mitten', dough: 'ginger', bbox: [-0.43, -0.46, 0.33, 0.44],
    sdf: (x, y) => smin(smin(rbox(x, y, 0.03, 0.1, 0.2, 0.28, 0.19), capsule(x, y, -0.19, 0.0, -0.29, 0.17, 0.085), 0.05), rbox(x, y, 0.03, -0.3, 0.235, 0.1, 0.05), 0.04),
    deco(s) {
      return {
        icing: [
          { color: IC.WHITE, kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.03, y + 0.21) },
          { color: IC.WHITE, kind: 'line', sdf: (x, y) => Math.max(outline(s.sdf)(x, y), -0.2 - y) },
          { color: IC.RED, kind: 'flood', sdf: (x, y) => heart(x, y, 0.04, -0.02, 0.22) },
          line(IC.WHITE, zig(-0.1, 0.17, 0.27, 0.015, 6), 0.008),
        ],
        candies: [[-0.1, -0.3], [0.03, -0.3], [0.16, -0.3]].map(([x, y]) => ({ x, y, r: 0.02, color: IC.RED, kind: 'pearl', onFlood: true })),
      };
    },
  },
  {
    id: 'heart', dough: 'sugar', bbox: [-0.6, -0.52, 0.6, 0.56],
    sdf: (x, y) => heart(x, y, 0, -0.47, 0.9),
    deco(s) {
      return merge({ icing: [{ color: '#ff7aa6', kind: 'line', sdf: outline(s.sdf) }] }, face(0, 0.07, 1.25),
        { candies: [[-0.3, 0.3], [0.3, 0.3], [-0.2, -0.12], [0.2, -0.12]].map(([x, y]) => ({ x, y, r: 0.02, color: IC.WHITE, kind: 'pearl' })) });
    },
  },
  {
    id: 'snowman', dough: 'ginger', bbox: [-0.34, -0.53, 0.34, 0.6],
    sdf: (x, y) => smin(smin(circle(x, y, 0, -0.2, 0.28), circle(x, y, 0, 0.16, 0.2), 0.06), Math.min(rbox(x, y, 0, 0.34, 0.2, 0.032, 0.02), rbox(x, y, 0, 0.45, 0.13, 0.1, 0.025)), 0.02),
    deco(s) {
      return merge({
        icing: [
          { color: IC.WHITE, kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.028, y - 0.3) },
          { color: '#3b3346', kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.028, 0.315 - y) },
          { color: IC.RED, kind: 'flood', onFlood: true, sdf: (x, y) => rbox(x, y, 0, 0.395, 0.125, 0.022, 0.01) },
          { color: IC.ORANGE, kind: 'flood', onFlood: true, sdf: (x, y) => poly(x, y, [[0.0, 0.175], [0.0, 0.135], [0.1, 0.15]]) - 0.008 },
          { color: IC.RED, kind: 'flood', onFlood: true, sdf: (x, y) => Math.min(capsule(x, y, -0.15, 0.0, 0.15, 0.0, 0.035), capsule(x, y, 0.08, 0.0, 0.12, -0.14, 0.03)) },
          { color: IC.PINK, kind: 'dot', onFlood: true, sdf: (x, y) => Math.min(circle(x, y, -0.1, 0.13, 0.022), circle(x, y, 0.1, 0.13, 0.022)) },
        ],
        candies: [
          { x: -0.06, y: 0.205, r: 0.024, color: IC.DARK, kind: 'eye', onFlood: true }, { x: 0.06, y: 0.205, r: 0.024, color: IC.DARK, kind: 'eye', onFlood: true },
          ...[[-0.055, 0.1], [-0.028, 0.087], [0, 0.083], [0.028, 0.087], [0.055, 0.1]].map(([x, y]) => ({ x, y, r: 0.011, color: IC.DARK, kind: 'candy', onFlood: true })),
          { x: 0, y: -0.13, r: 0.024, color: IC.DARK, kind: 'candy', onFlood: true }, { x: 0, y: -0.25, r: 0.024, color: IC.DARK, kind: 'candy', onFlood: true },
        ],
      });
    },
  },
  {
    id: 'ornament', dough: 'ginger', bbox: [-0.41, -0.47, 0.41, 0.55],
    sdf: (x, y) => Math.min(smin(circle(x, y, 0, -0.06, 0.36), rbox(x, y, 0, 0.33, 0.11, 0.06, 0.02), 0.02), Math.abs(circle(x, y, 0, 0.43, 0.055)) - 0.022),
    deco(s) {
      return merge({
        icing: [
          { color: IC.RED, kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.028, y - 0.27) },
          { color: IC.GOLD, kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.028, 0.285 - y, y - 0.39) },
          line(IC.WHITE, zig(-0.3, 0.3, -0.19, 0.025, 10), 0.01, true),
          line(IC.WHITE, garland(-0.26, 0.26, 0.2, -0.03), 0.009, true),
        ],
        candies: [[-0.16, -0.28], [0, -0.3], [0.16, -0.28]].map(([x, y]) => ({ x, y, r: 0.02, color: IC.WHITE, kind: 'pearl', onFlood: true })),
      }, face(0, 0.03, 1.1, true));
    },
  },
  {
    id: 'snowflake', dough: 'sugar', bbox: [-0.54, -0.54, 0.54, 0.54],
    sdf: (x, y) => {
      let d = circle(x, y, 0, 0, 0.12);
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 2 + k * Math.PI / 3, cx = Math.cos(a), cy = Math.sin(a);
        d = smin(d, capsule(x, y, 0, 0, cx * 0.4, cy * 0.4, 0.07), 0.03);
        for (const sg of [-1, 1]) { const b = a + sg * 0.85; d = smin(d, capsule(x, y, cx * 0.24, cy * 0.24, cx * 0.24 + Math.cos(b) * 0.12, cy * 0.24 + Math.sin(b) * 0.12, 0.05), 0.03); }
      }
      return d;
    },
    deco() {
      const segs = [];
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 2 + k * Math.PI / 3, cx = Math.cos(a), cy = Math.sin(a);
        segs.push([[cx * 0.06, cy * 0.06], [cx * 0.38, cy * 0.38]]);
        for (const sg of [-1, 1]) { const b = a + sg * 0.85; segs.push([[cx * 0.24, cy * 0.24], [cx * 0.24 + Math.cos(b) * 0.11, cy * 0.24 + Math.sin(b) * 0.11]]); }
      }
      return {
        icing: [{ color: IC.WHITE, kind: 'line', w: 0.012, sdf: (x, y) => { let d = Math.abs(circle(x, y, 0, 0, 0.075)) - 0.011; for (const sg of segs) d = Math.min(d, capsule(x, y, sg[0][0], sg[0][1], sg[1][0], sg[1][1], 0.012)); return d; } }],
        candies: [{ x: 0, y: 0, r: 0.04, color: '#6fc3ff', kind: 'pearl' }, ...Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 2 + k * Math.PI / 3; return { x: Math.cos(a) * 0.4, y: Math.sin(a) * 0.4, r: 0.02, color: '#a8dcff', kind: 'pearl' }; })],
      };
    },
  },
  {
    id: 'gift', dough: 'ginger', bbox: [-0.42, -0.44, 0.42, 0.54],
    sdf: (x, y) => smin(smin(rbox(x, y, 0, -0.1, 0.33, 0.29, 0.05), rbox(x, y, 0, 0.22, 0.37, 0.075, 0.04), 0.02), Math.min(circle(x, y, -0.11, 0.39, 0.1), circle(x, y, 0.11, 0.39, 0.1)), 0.04),
    deco(s) {
      return {
        icing: [
          { color: IC.MINT, kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.028, y - 0.125) },
          { color: IC.MINT2, kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.028, 0.16 - y, y - 0.285) },
          { color: IC.RED, kind: 'flood', onFlood: true, sdf: (x, y) => Math.max(rbox(x, y, 0, -0.06, 0.045, 0.34, 0.01), s.sdf(x, y) + 0.04) },
          { color: IC.RED, kind: 'flood', sdf: (x, y) => Math.max(s.sdf(x, y) + 0.028, 0.31 - y) },
        ],
        candies: [{ x: 0, y: 0.33, r: 0.035, color: IC.GOLD, kind: 'pearl' }, ...[[-0.2, -0.01], [0.2, -0.01], [-0.2, -0.24], [0.2, -0.24], [-0.12, -0.13], [0.12, -0.13]].map(([x, y]) => ({ x, y, r: 0.018, color: IC.WHITE, kind: 'pearl', onFlood: true }))],
      };
    },
  },
];
export const SHAPE = Object.fromEntries(SHAPES.map(s => [s.id, s]));

// ---------- mesh building ----------
const KIND = { line: { h: 0.013, w: 0.012 }, flood: { h: FH, w: 0.022 }, dot: { h: 0.006, w: 0.02 } };
function prepare(def) {
  if (def._prep) return def._prep;
  const top = makeTop(def.sdf);
  const deco = def.deco(def);
  // group icing by colour+kind+layer
  const groups = {};
  for (const ic of deco.icing) {
    const k = ic.color + ic.kind + (ic.onFlood ? 1 : 0);
    (groups[k] ||= { color: ic.color, kind: ic.kind, onFlood: !!ic.onFlood, list: [], w: 0 }).list.push(ic.sdf);
    if (ic.w) groups[k].w = Math.max(groups[k].w, ic.w);
  }
  def._prep = { top, groups: Object.values(groups), candies: deco.candies };
  return def._prep;
}

// cellSdf: optional fragment mask (negative inside fragment)
export function cookieTop(def) { return def._top ||= makeTop(def.sdf); }
export function buildCookie(def, cellSdf = null, opt = {}) {
  const plain = opt.plain !== false, dough = opt.dough || def.dough;
  const top = cookieTop(def);
  const { groups, candies } = plain ? { groups: [], candies: [] } : prepare(def);
  const g = new THREE.Group();
  const sdf = cellSdf ? (x, y) => Math.max(def.sdf(x, y), cellSdf(x, y)) : def.sdf;
  const body = buildPillow({ sdf, bbox: def.bbox, cell: 0.014, top: (x, y) => top(x, y), bot: (x, y) => bottomZ(-def.sdf(x, y)), color: doughColor(dough) });
  if (!body) return null;
  body.rotateX(-Math.PI / 2);
  const bm = new THREE.Mesh(body, doughMat()); bm.castShadow = bm.receiveShadow = true; g.add(bm);
  // bbox of this piece (for icing grid)
  body.computeBoundingBox();
  const bb = body.boundingBox;
  const bbox = cellSdf ? [bb.min.x - 0.01, -bb.max.z - 0.01, bb.max.x + 0.01, -bb.min.z + 0.01] : def.bbox;
  for (const gr of groups) {
    const kd = KIND[gr.kind]; const h = kd.h, w = gr.kind === 'line' ? Math.max(gr.w, 0.008) : kd.w;
    const base = (x, y) => top(x, y) + (gr.onFlood ? FH : 0);
    const isdf = (x, y) => { let d = 1e9; for (const f of gr.list) d = Math.min(d, f(x, y)); d = Math.max(d, def.sdf(x, y) + 0.012); if (cellSdf) d = Math.max(d, cellSdf(x, y)); return d; };
    const geo = buildPillow({ sdf: isdf, bbox, cell: 0.0072, top: (x, y, din) => base(x, y) + h * Math.sqrt(1 - (1 - Math.min(din / w, 1)) ** 2), bot: (x, y) => base(x, y) - 0.004 });
    if (!geo) continue;
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, icingMat(gr.color)); m.castShadow = true; m.receiveShadow = true; g.add(m);
  }
  for (const c of candies) {
    if (cellSdf && cellSdf(c.x, c.y) > 0) continue;
    const base = top(c.x, c.y) + (c.onFlood ? FH : 0);
    const flat = c.kind === 'pearl' ? 0.8 : c.kind === 'eye' ? 0.5 : 0.5;
    const m = new THREE.Mesh(SPH, candyMat(c.color, c.kind));
    m.scale.set(c.r, c.r * flat, c.r); m.position.set(c.x, base + c.r * flat * 0.45, -c.y); m.castShadow = true; g.add(m);
    if (c.kind === 'eye') {
      const hl = new THREE.Mesh(SPH, candyMat('#ffffff', 'candy'));
      hl.scale.set(c.r * 0.32, c.r * 0.2, c.r * 0.32); hl.position.set(c.x - c.r * 0.35, base + c.r * flat * 0.9, -c.y - c.r * 0.35); g.add(hl);
    }
  }
  return g;
}

const bodyCache = {};
export function cookieBody(id, dough, plain = true) { dough ||= SHAPE[id].dough; const k = id + '|' + dough + '|' + plain; if (!bodyCache[k]) bodyCache[k] = buildCookie(SHAPE[id], null, { dough, plain }); return bodyCache[k].clone(); }

// fragments for a break
export function buildFragments(def, seed, opt = {}) {
  const r = rng(seed);
  const [x0, y0, x1, y1] = def.bbox;
  const seeds = [];
  const n = 3 + Math.floor(r() * 2);
  let guard = 0;
  while (seeds.length < n && guard++ < 400) {
    const x = lerp(x0, x1, r()), y = lerp(y0, y1, r());
    if (def.sdf(x, y) > -0.06) continue;
    if (seeds.some(s => Math.hypot(s[0] - x, s[1] - y) < 0.26)) continue;
    seeds.push([x, y]);
  }
  if (seeds.length < 2) seeds.push([x0 + 0.1, y0 + 0.1], [x1 - 0.1, y1 - 0.1]);
  const sx = seed * 0.37;
  const warp = (x, y) => [x + 0.045 * vnoise(x * 9 + sx, y * 9) + 0.015 * vnoise(x * 27, y * 27 + sx), y + 0.045 * vnoise(x * 9 + 11, y * 9 + sx) + 0.015 * vnoise(x * 27 + 5, y * 27)];
  const frags = [];
  for (let i = 0; i < seeds.length; i++) {
    const si = seeds[i];
    const cell = (x, y) => {
      const [wx, wy] = warp(x, y); let d = -1e9;
      for (let j = 0; j < seeds.length; j++) {
        if (j === i) continue; const sj = seeds[j];
        const dd = ((wx - si[0]) ** 2 + (wy - si[1]) ** 2 - (wx - sj[0]) ** 2 - (wy - sj[1]) ** 2) / (2 * Math.hypot(si[0] - sj[0], si[1] - sj[1]));
        d = Math.max(d, dd);
      }
      return d + 0.004;
    };
    const g = buildCookie(def, cell, opt);
    if (!g) continue;
    // recentre
    const box = new THREE.Box3().setFromObject(g); const c = box.getCenter(new THREE.Vector3()); c.y = 0;
    g.children.forEach(m => m.position.sub(c));
    const wrap = new THREE.Group(); wrap.add(g); g.position.copy(c);
    frags.push({ group: wrap, inner: g, center: c, size: box.getSize(new THREE.Vector3()) });
  }
  return frags;
}

// ---------- station ----------
function heartTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.translate(64, 70); c.beginPath();
  c.moveTo(0, 36); c.bezierCurveTo(-60, -6, -36, -52, 0, -22); c.bezierCurveTo(36, -52, 60, -6, 0, 36); c.closePath();
  c.lineWidth = 12; c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#ff4d6d'; c.fill();
  c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-18, -20, 9, 6, -0.6, 0, 7); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function paperTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  c.fillStyle = '#f6efe2'; c.fillRect(0, 0, 512, 512);
  const r = rng(3);
  for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(160,130,90,${0.05 + r() * 0.06})`; c.lineWidth = 1 + r() * 2; c.beginPath(); const x = r() * 512, y = r() * 512; c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 300, y + (r() - 0.5) * 300); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class CookieStation {
  constructor(sfx, dough = 'ginger') {
    this.sfx = sfx; this.dough = dough;
    this.group = new THREE.Group();
    this.cookies = [];
    this.press = null;
    this.trayTop = 0.1;
    this.heartMat = new THREE.SpriteMaterial({ map: heartTex(), depthTest: true });
    this.paper = new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.95 });
    this.metal = new THREE.MeshStandardMaterial({ color: '#d7dde3', metalness: 0.85, roughness: 0.32 });
    this.fragments = [];
    this.crumbs = { mesh: null, list: [] };
    const cm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#b26f36', roughness: 0.9 }), 120);
    cm.count = 0; cm.castShadow = true; cm.frustumCulled = false; this.crumbs.mesh = cm; this.group.add(cm);
    this.sparks = [];
    this.layoutKey = '';
    SHAPES.forEach((def, i) => {
      const root = new THREE.Group();
      const body = cookieBody(def.id, this.dough);
      root.add(body);
      root.userData.cookie = i;
      const heartS = new THREE.Sprite(this.heartMat); heartS.scale.set(0.3, 0.3, 1); heartS.visible = false; root.add(heartS);
      const ck = { def, root, body, heart: heartS, state: 'ok', selected: false, squash: 0, lift: 0, pop: 1, timer: 0, yaw: (Math.random() - 0.5) * 0.3, target: new THREE.Vector3(), crackGroup: null, frags: null };
      root.rotation.y = ck.yaw;
      this.cookies.push(ck); this.group.add(root);
    });
    this.layout(4, 3, true);
  }
  layout(cols, rows, snap = false) {
    const key = cols + 'x' + rows; if (key === this.layoutKey) return; this.layoutKey = key;
    const sp = 1.22, w = cols * sp + 0.35, d = rows * sp + 0.35;
    if (this.tray) { this.group.remove(this.tray); this.tray.traverse(o => o.geometry && o.geometry.dispose()); }
    const tray = new THREE.Group();
    const shape = (W, D, r) => { const s = new THREE.Shape(); const x = -W / 2, y = -D / 2; s.moveTo(x + r, y); s.lineTo(x + W - r, y); s.quadraticCurveTo(x + W, y, x + W, y + r); s.lineTo(x + W, y + D - r); s.quadraticCurveTo(x + W, y + D, x + W - r, y + D); s.lineTo(x + r, y + D); s.quadraticCurveTo(x, y + D, x, y + D - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
    const base = new THREE.ExtrudeGeometry(shape(w + 0.3, d + 0.3, 0.22), { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 6 });
    base.rotateX(-Math.PI / 2);
    const bm = new THREE.Mesh(base, this.metal); bm.receiveShadow = true; bm.castShadow = true; tray.add(bm);
    const rimS = shape(w + 0.3, d + 0.3, 0.22); rimS.holes.push(shape(w + 0.12, d + 0.12, 0.16));
    const rim = new THREE.ExtrudeGeometry(rimS, { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 6 });
    rim.rotateX(-Math.PI / 2); const rm = new THREE.Mesh(rim, this.metal); rm.castShadow = true; rm.receiveShadow = true; tray.add(rm);
    const pg = new THREE.PlaneGeometry(w, d, 8, 8); pg.rotateX(-Math.PI / 2);
    const pa = pg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, 0.003 * Math.sin(pa.getX(i) * 5 + pa.getZ(i) * 3));
    pg.computeVertexNormals();
    const pm = new THREE.Mesh(pg, this.paper); pm.position.y = 0.095; pm.receiveShadow = true; tray.add(pm);
    this.tray = tray; this.group.add(tray);
    this.trayTop = 0.1; this.size = { w: w + 0.4, d: d + 0.4 };
    this.cookies.forEach((ck, i) => {
      const cx = i % cols, cy = Math.floor(i / cols);
      ck.target.set((cx - (cols - 1) / 2) * sp, this.trayTop + 0.03, (cy - (rows - 1) / 2) * sp);
      if (snap) ck.root.position.copy(ck.target);
    });
  }
  radius() { return Math.hypot(this.size.w, this.size.d) / 2; }
  pick(raycaster) {
    const hits = raycaster.intersectObjects(this.cookies.map(c => c.root), true);
    for (const h of hits) { let o = h.object; while (o && o.userData.cookie === undefined) o = o.parent; if (o) return { ck: this.cookies[o.userData.cookie], point: h.point }; }
    return null;
  }
  down(raycaster, force) {
    const p = this.pick(raycaster); if (!p) return false;
    const ck = p.ck; if (ck.state === 'broken') return true;
    this.press = { ck, t: 0, force: force || 0, moved: 0 };
    this.sfx.squish && this.sfx.squish();
    return true;
  }
  move(dist, force) { if (this.press) { this.press.moved += dist; if (force) this.press.force = force; } }
  up() {
    const pr = this.press; if (!pr) return; this.press = null;
    const ck = pr.ck;
    if (ck.state === 'cracked' && pr.t < 0.25) { this.shatter(ck); return; }
    if (ck.state === 'ok' && pr.t < 0.3) { ck.pop = 0.55; this.sfx.boing(); this.onPick && this.onPick(ck); }
  }
  popOut(ck) { ck.out = 0.0001; }
  setDough(d) {
    if (d === this.dough) return; this.dough = d;
    const col = new THREE.Color(DOUGH[d].crumb); this.crumbs.mesh.material.color.copy(col);
    this.cookies.forEach((ck, i) => {
      if (ck.crackGroup) { ck.root.remove(ck.crackGroup); ck.crackGroup = null; }
      ck.root.remove(ck.body); ck.body = cookieBody(ck.def.id, d); ck.root.add(ck.body);
      ck.state = 'ok'; ck.spawn = Math.max(0, -i * 0.06); ck.squash = 0;
    });
    this.sfx.sparkle();
  }
  toggle(ck) {
    if (!ck.selected && this.cookies.filter(c => c.selected).length >= 6) { ck.pop = 0.75; this.sfx.bonk(); return; }
    ck.selected = !ck.selected; ck.pop = 0.6; ck.heart.visible = ck.selected;
    ck.selected ? this.sfx.boing() : this.sfx.pop(0.7);
    this.onChange && this.onChange();
  }
  selectedIds() { return this.cookies.filter(c => c.selected).map(c => c.def.id); }
  crack(ck) {
    ck.state = 'cracked';
    ck.frags = buildFragments(ck.def, (Math.random() * 1e6) | 1, { dough: this.dough, plain: true });
    const cg = new THREE.Group(); ck.frags.forEach(f => cg.add(f.group)); ck.crackGroup = cg; ck.root.add(cg); ck.body.visible = false;
    ck.selected = false; ck.heart.visible = false; this.onChange && this.onChange();
    this.sfx.crack();
    this.puff(ck, 10);
  }
  shatter(ck) {
    if (ck.state !== 'cracked') this.crack(ck);
    ck.state = 'broken'; ck.timer = 2.8;
    ck.root.updateMatrixWorld(true);
    for (const f of ck.frags) {
      const wp = new THREE.Vector3(); f.inner.getWorldPosition(wp); this.group.worldToLocal(wp);
      const q = new THREE.Quaternion(); f.inner.getWorldQuaternion(q);
      const holder = new THREE.Group(); holder.position.copy(wp); holder.quaternion.copy(q);
      f.inner.position.set(0, 0, 0); holder.add(f.inner); this.group.add(holder);
      const dir = new THREE.Vector3(f.center.x, 0, f.center.z); dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), ck.root.rotation.y);
      if (dir.lengthSq() < 1e-4) dir.set(Math.random() - 0.5, 0, Math.random() - 0.5); dir.normalize();
      this.fragments.push({ obj: holder, ck, v: new THREE.Vector3(dir.x * (1.2 + Math.random()), 2.2 + Math.random() * 1.4, dir.z * (1.2 + Math.random())), w: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9), rest: false, life: 0 });
    }
    ck.root.remove(ck.crackGroup); ck.crackGroup = null;
    this.sfx.crunch();
    this.puff(ck, 40);
    this.onShake && this.onShake();
  }
  puff(ck, n) {
    const L = this.crumbs.list;
    for (let i = 0; i < n; i++) {
      if (L.length >= 120) L.shift();
      const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 2;
      L.push({ p: ck.root.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.08, (Math.random() - 0.5) * 0.5)), v: new THREE.Vector3(Math.cos(a) * s, 1 + Math.random() * 2.5, Math.sin(a) * s), s: 0.012 + Math.random() * 0.022, life: 2.5 + Math.random(), r: Math.random() * 6 });
    }
  }
  respawn(ck) {
    for (const f of this.fragments) if (f.ck === ck) f.fade = 0.0001;
    ck.state = 'ok'; ck.body.visible = true; ck.pop = 1; ck.spawn = 0; ck.squash = 0;
    this.sfx.sparkle();
    this.onSpark && this.onSpark(ck.root.position);
  }
  rebakeAll() { for (const ck of this.cookies) if (ck.state !== 'ok') { if (ck.crackGroup) { ck.root.remove(ck.crackGroup); ck.crackGroup = null; } if (ck.state === 'cracked') { ck.state = 'broken'; } this.respawn(ck); } }
  update(dt, time) {
    const pr = this.press;
    if (pr) {
      const k = 1 + (pr.force > 0.55 ? (pr.force - 0.55) * 8 : 0);
      pr.t += dt * k;
      const p = clamp(pr.t / 1.35, 0, 1);
      pr.p = p;
      if (pr.ck.state === 'ok' && p > 0.5) this.crack(pr.ck);
      if (pr.ck.state === 'cracked' && p >= 1) { this.shatter(pr.ck); this.press = null; }
    }
    for (const ck of this.cookies) {
      ck.root.position.lerp(ck.target, 1 - Math.exp(-dt * 8));
      const sq = pr && pr.ck === ck && ck.state !== 'broken' ? clamp(pr.t / 1.35, 0, 1) : 0;
      ck.squash += (sq - ck.squash) * (1 - Math.exp(-dt * (sq ? 10 : 14)));
      ck.pop += (1 - ck.pop) * (1 - Math.exp(-dt * 9));
      const bounce = 1 + Math.sin((1 - ck.pop) * Math.PI * 2) * (1 - ck.pop) * 0.6;
      const lift = ck.selected ? 0.07 + Math.sin(time * 3 + ck.yaw * 10) * 0.012 : 0;
      ck.lift += (lift - ck.lift) * (1 - Math.exp(-dt * 8));
      const tgt = ck.crackGroup || ck.body;
      const shake = ck.squash > 0.3 ? (Math.random() - 0.5) * ck.squash * 0.05 : 0;
      ck.spawn = Math.min(1, (ck.spawn ?? 1) + dt * 2.2);
      const sp = ck.spawn <= 0 ? 0.0001 : ck.spawn < 1 ? 1 + 2.70158 * Math.pow(ck.spawn - 1, 3) + 1.70158 * Math.pow(ck.spawn - 1, 2) : 1;
      tgt.scale.set((1 + ck.squash * 0.08) * bounce * sp, (1 - ck.squash * 0.35) / bounce * sp, (1 + ck.squash * 0.08) * bounce * sp);
      if (ck.out) { ck.out += dt * 2.6; const k = Math.sin(Math.PI * Math.min(ck.out, 1)); tgt.scale.multiplyScalar(1 + 0.6 * k); ck.lift = k * 0.9; tgt.rotation.y = k * 0.8; if (ck.out >= 1) { ck.out = 0; tgt.rotation.y = 0; } }
      tgt.position.set(shake, ck.lift, shake * 0.7);
      ck.heart.position.set(0, 0.42 + Math.sin(time * 4 + ck.yaw * 5) * 0.03, 0);
      ck.heart.rotation && (ck.heart.material.rotation = 0);
      if (ck.state === 'broken') { ck.timer -= dt; if (ck.timer <= 0) this.respawn(ck); }
    }
    // fragments physics
    const floor = this.trayTop + 0.02;
    for (let i = this.fragments.length - 1; i >= 0; i--) {
      const f = this.fragments[i];
      if (f.fade) {
        f.fade += dt * 3; const s = Math.max(0, 1 - f.fade); f.obj.scale.setScalar(s);
        if (s <= 0) { this.group.remove(f.obj); f.obj.traverse(o => { if (o.geometry && o.geometry !== SPH) o.geometry.dispose(); }); this.fragments.splice(i, 1); }
        continue;
      }
      if (f.rest) continue;
      f.v.y -= 9.8 * dt;
      f.obj.position.addScaledVector(f.v, dt);
      f.obj.rotation.x += f.w.x * dt; f.obj.rotation.y += f.w.y * dt; f.obj.rotation.z += f.w.z * dt;
      const hw = this.size.w / 2 - 0.3, hd = this.size.d / 2 - 0.3;
      if (Math.abs(f.obj.position.x) > hw) { f.obj.position.x = Math.sign(f.obj.position.x) * hw; f.v.x *= -0.4; }
      if (Math.abs(f.obj.position.z) > hd) { f.obj.position.z = Math.sign(f.obj.position.z) * hd; f.v.z *= -0.4; }
      if (f.obj.position.y < floor) {
        f.obj.position.y = floor; f.v.y = Math.abs(f.v.y) * 0.32; f.v.x *= 0.6; f.v.z *= 0.6; f.w.multiplyScalar(0.5);
        f.life++;
        const flatten = (a) => { const t = Math.round(a / Math.PI) * Math.PI; return lerp(a, t, 0.5); };
        f.obj.rotation.x = flatten(f.obj.rotation.x); f.obj.rotation.z = flatten(f.obj.rotation.z);
        if (f.life > 3 || f.v.y < 0.25) { f.rest = true; f.obj.rotation.x = Math.round(f.obj.rotation.x / Math.PI) * Math.PI; f.obj.rotation.z = Math.round(f.obj.rotation.z / Math.PI) * Math.PI; f.obj.position.y = floor + (Math.abs(Math.round(f.obj.rotation.x / Math.PI)) % 2 ^ Math.abs(Math.round(f.obj.rotation.z / Math.PI)) % 2 ? 0.08 : 0); }
      }
    }
    // crumbs
    const L = this.crumbs.list, M = this.crumbs.mesh, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let n = 0;
    for (let i = L.length - 1; i >= 0; i--) {
      const c = L[i]; c.life -= dt; if (c.life <= 0) { L.splice(i, 1); continue; }
      c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt);
      if (c.p.y < this.trayTop + 0.01) { c.p.y = this.trayTop + 0.01; c.v.y *= -0.3; c.v.x *= 0.5; c.v.z *= 0.5; }
    }
    for (const c of L) { e.set(c.r, c.r * 1.3, 0); q.setFromEuler(e); const s = c.s * Math.min(1, c.life * 2); m4.compose(c.p, q, new THREE.Vector3(s, s * 0.7, s)); M.setMatrixAt(n++, m4); }
    M.count = n; M.instanceMatrix.needsUpdate = true;
  }
  pressure() { return this.press ? this.press.p || 0 : 0; }
}
