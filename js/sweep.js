// Cross-section profiles and a generic sweep (extrude a 2D profile along a 3D path)
import * as THREE from 'three';

export function circleProf(seg = 20, r = 1) {
  const p = []; for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p;
}
export function starProf(n, inner, seg = 6, sharp = 1) {
  const p = [], tot = n * seg;
  for (let k = 0; k < tot; k++) {
    const th = k / tot * Math.PI * 2 + Math.PI / 2;
    const f = 0.5 + 0.5 * Math.cos(n * (th - Math.PI / 2));
    const r = inner + (1 - inner) * Math.pow(f, sharp);
    p.push([Math.cos(th) * r, Math.sin(th) * r]);
  }
  return p;
}
// flat band; ridges along the top edge (basket / ruffle tips)
export function bandProf(t, ridges, bump, samples = 36) {
  const p = [];
  for (let k = 0; k <= 6; k++) p.push([-0.92 + 1.84 * k / 6, -t]);
  p.push([1, -t * 0.55], [1.04, 0], [1, t * 0.55]);
  for (let k = 0; k <= samples; k++) {
    const u = 0.92 - 1.84 * k / samples;
    const f = 0.5 + 0.5 * Math.cos(Math.PI * 2 * ridges * (u + 0.92) / 1.84);
    p.push([u, t + bump * Math.pow(f, 1.4)]);
  }
  p.push([-1, t * 0.55], [-1.04, 0], [-1, -t * 0.55]);
  return p;
}
// teardrop blade (petal tip 104): thick end at u=-1
export function petalProf() {
  const p = [], N = 12;
  for (let k = 0; k <= N; k++) { const s = k / N; p.push([-1 + 2 * s, -(0.035 + 0.17 * Math.pow(1 - s, 1.25))]); }
  for (let k = N; k >= 0; k--) { const s = k / N; p.push([-1 + 2 * s, (0.035 + 0.17 * Math.pow(1 - s, 1.25))]); }
  for (let k = 1; k < 6; k++) { const a = Math.PI / 2 + k / 6 * Math.PI; p.push([-1 + Math.cos(a) * 0.205, Math.sin(a) * 0.205]); }
  // reorder so that it is CCW: bottom edge goes +u, top edge goes -u, cap at u=-1
  return p;
}
// leaf tip 69: lens with a centre groove
export function leafProf() {
  return [[-1, 0.02], [-0.72, -0.1], [-0.4, -0.2], [0, -0.27], [0.4, -0.2], [0.72, -0.1], [1, 0.02], [0.8, 0.09], [0.5, 0.14], [0.22, 0.16], [0, 0.07], [-0.22, 0.16], [-0.5, 0.14], [-0.8, 0.09]];
}
// U-shaped crescent (tip 80)
export function uProf() {
  const p = [], N = 12, cy = 0.62, a0 = Math.PI * 1.12, a1 = Math.PI * 1.88;
  const capPts = (th, from, to) => {
    const dx = Math.cos(th), dy = Math.sin(th), tx = -dy, ty = dx, ex = dx * 0.81, ey = cy + dy * 0.81;
    for (let k = 1; k < 4; k++) { const f = from + (to - from) * k / 4; const sg = th === a1 ? 1 : -1; p.push([ex + 0.19 * (Math.cos(f) * dx + sg * Math.sin(f) * tx), ey + 0.19 * (Math.cos(f) * dy + sg * Math.sin(f) * ty)]); }
  };
  for (let k = 0; k <= N; k++) { const a = a0 + (a1 - a0) * k / N; p.push([Math.cos(a), cy + Math.sin(a)]); }
  capPts(a1, 0, Math.PI);
  for (let k = N; k >= 0; k--) { const a = a0 + (a1 - a0) * k / N; p.push([Math.cos(a) * 0.62, cy + Math.sin(a) * 0.62]); }
  capPts(a0, Math.PI, 0);
  return p;
}
export function rectProf(hu, hv, r = 0.3) {
  const p = []; const cs = [[hu, hv], [-hu, hv], [-hu, -hv], [hu, -hv]]; const rr = Math.min(hu, hv) * r;
  for (let c = 0; c < 4; c++) {
    const [x, y] = cs[c]; const sx = Math.sign(x), sy = Math.sign(y);
    const a0 = Math.atan2(sy, sx) - Math.PI / 4;
    for (let k = 0; k <= 3; k++) { const a = a0 + k / 3 * Math.PI / 2; p.push([x - sx * rr + Math.cos(a) * rr, y - sy * rr + Math.sin(a) * rr]); }
  }
  return p;
}
export function rotProf(p, ang) { const c = Math.cos(ang), s = Math.sin(ang); return p.map(([u, v]) => [u * c - v * s, u * s + v * c]); }
export function mirrorU(p) { return p.map(([u, v]) => [-u, v]).reverse(); }
export function profBounds(p) {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [u, v] of p) { a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); } return { minU: a, maxU: b, minV: c, maxV: d };
}

// colours per profile vertex: mode = {list:[hex...], bands:n}
const _c = new THREE.Color();
export function profColors(prof, mode, useAO = false) {
  let cx = 0, cy = 0; for (const [u, v] of prof) { cx += u; cy += v; } cx /= prof.length; cy /= prof.length;
  const cols = mode.list.map(h => { _c.set(h); return [_c.r, _c.g, _c.b]; });
  // fake ambient occlusion in grooves so ridges read clearly
  const rs = prof.map(([u, v]) => Math.hypot(u - cx, v - cy)); const r0 = Math.min(...rs), r1 = Math.max(...rs);
  const ao = (k) => !useAO || r1 - r0 < 1e-6 ? 1 : 0.74 + 0.26 * Math.pow((rs[k] - r0) / (r1 - r0), 0.8);
  const bands = mode.bands || cols.length * 2;
  return prof.map(([u, v], k) => {
    const a = (Math.atan2(v - cy, u - cx) / (Math.PI * 2) + 1.0) % 1;
    const c = cols.length === 1 ? cols[0] : cols[Math.floor(a * bands) % cols.length];
    const s = ao(k); return [c[0] * s, c[1] * s, c[2] * s];
  });
}

const UP = new THREE.Vector3(0, 1, 0);
export function sweep(prof, P, o = {}) {
  const n = P.length, m = prof.length;
  if (n < 2) return null;
  const S = o.scale, L = o.lat, R = o.rot, up = o.up || UP, caps = o.caps !== false;
  const nv = n * m + (caps ? 2 : 0);
  const pos = new Float32Array(nv * 3), col = o.colors ? new Float32Array(nv * 3) : null;
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), prevN = new THREE.Vector3();
  const T0 = new THREE.Vector3(), T1 = new THREE.Vector3();
  let hasPrev = false, lastT = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    T.subVectors(P[Math.min(i + 1, n - 1)], P[Math.max(i - 1, 0)]);
    if (T.lengthSq() < 1e-14) T.copy(lastT); T.normalize(); lastT.copy(T);
    if (i === 0) T0.copy(T); if (i === n - 1) T1.copy(T);
    const dUp = T.dot(up);
    if (Math.abs(dUp) < 0.9 || !hasPrev) {
      N.copy(up).addScaledVector(T, -dUp);
      if (N.lengthSq() < 1e-4) { N.set(1, 0, 0); if (Math.abs(T.x) > 0.9) N.set(0, 0, 1); N.addScaledVector(T, -T.dot(N)); }
    } else N.copy(prevN).addScaledVector(T, -T.dot(prevN));
    N.normalize(); prevN.copy(N); hasPrev = true;
    B.crossVectors(T, N).normalize();
    const s = S ? S[i] : 1, lat = L ? L[i] : 0, rot = R ? R[i] : 0;
    const cr = Math.cos(rot), sr = Math.sin(rot), p = P[i];
    for (let k = 0; k < m; k++) {
      const u0 = prof[k][0], v0 = prof[k][1];
      const u = (u0 * cr - v0 * sr) * s + lat, v = (u0 * sr + v0 * cr) * s;
      const q = (i * m + k) * 3;
      pos[q] = p.x + B.x * u + N.x * v; pos[q + 1] = p.y + B.y * u + N.y * v; pos[q + 2] = p.z + B.z * u + N.z * v;
      if (col) { const c = o.colors[k]; col[q] = c[0]; col[q + 1] = c[1]; col[q + 2] = c[2]; }
    }
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < m; k++) {
    const a = i * m + k, b = (i + 1) * m + k, c = (i + 1) * m + (k + 1) % m, d = i * m + (k + 1) % m;
    idx.push(a, b, c, a, c, d);
  }
  if (caps) {
    const cs = n * m, ce = n * m + 1;
    let pr = 0; for (const [u, v] of prof) pr = Math.max(pr, Math.hypot(u, v));
    const capF = (o.capF ?? 0.35) * pr;
    const s0 = (S ? S[0] : 1) * capF, s1 = (S ? S[n - 1] : 1) * capF;
    const cen = (i, j) => { let x = 0, y = 0, z = 0; for (let k = 0; k < m; k++) { const q = (i * m + k) * 3; x += pos[q]; y += pos[q + 1]; z += pos[q + 2]; } return [x / m, y / m, z / m]; };
    const a = cen(0), b = cen(n - 1);
    const sc = o.capScale ?? 1;
    pos[cs * 3] = a[0] - T0.x * s0 * sc; pos[cs * 3 + 1] = a[1] - T0.y * s0 * sc; pos[cs * 3 + 2] = a[2] - T0.z * s0 * sc;
    pos[ce * 3] = b[0] + T1.x * s1 * sc; pos[ce * 3 + 1] = b[1] + T1.y * s1 * sc; pos[ce * 3 + 2] = b[2] + T1.z * s1 * sc;
    if (col) { const c = o.colors[0]; for (const v of [cs, ce]) { col[v * 3] = c[0]; col[v * 3 + 1] = c[1]; col[v * 3 + 2] = c[2]; } }
    for (let k = 0; k < m; k++) { idx.push(cs, k, (k + 1) % m); idx.push(ce, (n - 1) * m + (k + 1) % m, (n - 1) * m + k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}
