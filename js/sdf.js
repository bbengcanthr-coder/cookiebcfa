// 2D signed-distance helpers + "pillow" mesher (marching-squares triangulation)
import * as THREE from 'three';

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function smin(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); }

export const circle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
export function capsule(x, y, ax, ay, bx, by, r) {
  const pax = x - ax, pay = y - ay, bax = bx - ax, bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay || 1e-9), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h) - r;
}
export function rbox(x, y, cx, cy, hx, hy, r) {
  const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}
// n-point star, r outer radius, m in [2,n] (iq)
export function star(x, y, cx, cy, r, n, m, rot = 0) {
  let px = x - cx, py = y - cy;
  if (rot) { const c = Math.cos(rot), s = Math.sin(rot); const tx = c * px + s * py; py = -s * px + c * py; px = tx; }
  const an = Math.PI / n, en = Math.PI / m;
  const acx = Math.cos(an), acy = Math.sin(an), ecx = Math.cos(en), ecy = Math.sin(en);
  let bn = Math.atan2(px, py); bn = ((bn % (2 * an)) + 2 * an) % (2 * an) - an;
  const l = Math.hypot(px, py);
  let qx = l * Math.cos(bn) - r * acx, qy = l * Math.abs(Math.sin(bn)) - r * acy;
  const t = clamp(-(qx * ecx + qy * ecy), 0, r * acy / ecy);
  qx += ecx * t; qy += ecy * t;
  return Math.hypot(qx, qy) * Math.sign(qx);
}
// heart: bottom tip at (cx,cy), height ~ s
export function heart(x, y, cx, cy, s) {
  let px = Math.abs(x - cx) / s, py = (y - cy) / s;
  let d;
  if (py + px > 1) d = Math.hypot(px - 0.25, py - 0.75) - Math.SQRT2 / 4;
  else {
    const a = (px) ** 2 + (py - 1) ** 2;
    const m = 0.5 * Math.max(px + py, 0);
    const b = (px - m) ** 2 + (py - m) ** 2;
    d = Math.sqrt(Math.min(a, b)) * Math.sign(px - py);
  }
  return d * s;
}
// polygon [[x,y],...]
export function poly(x, y, v) {
  let d = (x - v[0][0]) ** 2 + (y - v[0][1]) ** 2, s = 1;
  for (let i = 0, j = v.length - 1; i < v.length; j = i, i++) {
    const ex = v[j][0] - v[i][0], ey = v[j][1] - v[i][1];
    const wx = x - v[i][0], wy = y - v[i][1];
    const h = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
    const bx = wx - ex * h, by = wy - ey * h;
    d = Math.min(d, bx * bx + by * by);
    const c1 = y >= v[i][1], c2 = y < v[j][1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s *= -1;
  }
  return s * Math.sqrt(d);
}
// arc segment (ring between angles a0..a1, radians, CCW), half-width w
export function arc(x, y, cx, cy, R, a0, a1, w) {
  const dx = x - cx, dy = y - cy;
  let a = Math.atan2(dy, dx);
  while (a < a0) a += Math.PI * 2;
  while (a > a0 + Math.PI * 2) a -= Math.PI * 2;
  if (a <= a1) return Math.abs(Math.hypot(dx, dy) - R) - w;
  const e0 = Math.hypot(dx - R * Math.cos(a0), dy - R * Math.sin(a0));
  const e1 = Math.hypot(dx - R * Math.cos(a1), dy - R * Math.sin(a1));
  return Math.min(e0, e1) - w;
}
export function polyline(x, y, pts, w) {
  let d = 1e9;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, capsule(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w));
  return d;
}

// ---------- noise ----------
function hash(i, j) { let h = (i * 374761393 + j * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}
export const fbm = (x, y) => vnoise(x, y) * 0.6 + vnoise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + vnoise(x * 4.3 + 1, y * 4.3 + 9) * 0.1;

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

// ---------- pillow mesher ----------
// Builds a closed slab from an SDF region (negative inside) in the XY plane, thickness in Z.
// top(x,y,din) / bot(x,y,din) give z. Returns BufferGeometry with groups [top, bottom, walls].
export function buildPillow({ sdf, bbox, cell, top, bot, color }) {
  const [x0, y0, x1, y1] = bbox;
  const nx = Math.max(2, Math.ceil((x1 - x0) / cell)), ny = Math.max(2, Math.ceil((y1 - y0) / cell));
  const dx = (x1 - x0) / nx, dy = (y1 - y0) / ny, W = nx + 1, H = ny + 1;
  const val = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) val[j * W + i] = sdf(x0 + i * dx, y0 + j * dy);
  const px = [], py = [], pd = [];
  const cI = new Int32Array(W * H).fill(-1), hI = new Int32Array(nx * H).fill(-1), vI = new Int32Array(W * ny).fill(-1);
  const corner = (i, j) => { const k = j * W + i; if (cI[k] < 0) { cI[k] = px.length; px.push(x0 + i * dx); py.push(y0 + j * dy); pd.push(-val[k]); } return cI[k]; };
  const hedge = (i, j) => { const k = j * nx + i; if (hI[k] < 0) { const a = val[j * W + i], b = val[j * W + i + 1]; const t = a / (a - b); hI[k] = px.length; px.push(x0 + (i + t) * dx); py.push(y0 + j * dy); pd.push(0); } return hI[k]; };
  const vedge = (i, j) => { const k = j * W + i; if (vI[k] < 0) { const a = val[j * W + i], b = val[(j + 1) * W + i]; const t = a / (a - b); vI[k] = px.length; px.push(x0 + i * dx); py.push(y0 + (j + t) * dy); pd.push(0); } return vI[k]; };
  const tris = [], segs = [];
  const P = [], E = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const i0 = val[j * W + i] < 0, i1 = val[j * W + i + 1] < 0, i2 = val[(j + 1) * W + i + 1] < 0, i3 = val[(j + 1) * W + i] < 0;
    if (!(i0 || i1 || i2 || i3)) continue;
    P.length = 0; E.length = 0;
    if (i0) { P.push(corner(i, j)); E.push(0); }
    if (i0 !== i1) { P.push(hedge(i, j)); E.push(1); }
    if (i1) { P.push(corner(i + 1, j)); E.push(0); }
    if (i1 !== i2) { P.push(vedge(i + 1, j)); E.push(1); }
    if (i2) { P.push(corner(i + 1, j + 1)); E.push(0); }
    if (i2 !== i3) { P.push(hedge(i, j + 1)); E.push(1); }
    if (i3) { P.push(corner(i, j + 1)); E.push(0); }
    if (i3 !== i0) { P.push(vedge(i, j)); E.push(1); }
    const n = P.length;
    for (let k = 1; k < n - 1; k++) tris.push(P[0], P[k], P[k + 1]);
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; if (E[k] && E[k2]) segs.push(P[k], P[k2]); }
  }
  const nv = px.length;
  if (!nv) return null;
  const nWall = segs.length / 2 * 4;
  const total = nv * 2 + nWall;
  const pos = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  const col = color ? new Float32Array(total * 3) : null;
  const zt = new Float32Array(nv), zb = new Float32Array(nv);
  for (let v = 0; v < nv; v++) { zt[v] = top(px[v], py[v], pd[v]); zb[v] = bot(px[v], py[v], pd[v]); }
  const put = (o, x, y, z, side, d) => {
    pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z;
    uv[o * 2] = (x - x0) / (x1 - x0); uv[o * 2 + 1] = (y - y0) / (y1 - y0);
    if (col) { const c = color(x, y, d, side); col[o * 3] = c[0]; col[o * 3 + 1] = c[1]; col[o * 3 + 2] = c[2]; }
  };
  for (let v = 0; v < nv; v++) { put(v, px[v], py[v], zt[v], 0, pd[v]); put(nv + v, px[v], py[v], zb[v], 1, pd[v]); }
  const idx = [];
  for (let t = 0; t < tris.length; t += 3) idx.push(tris[t], tris[t + 1], tris[t + 2]);
  const nTop = idx.length;
  for (let t = 0; t < tris.length; t += 3) idx.push(nv + tris[t], nv + tris[t + 2], nv + tris[t + 1]);
  const nBot = idx.length - nTop;
  let o = nv * 2;
  for (let s = 0; s < segs.length; s += 2) {
    const a = segs[s], b = segs[s + 1];
    put(o, px[a], py[a], zt[a], 2, 0); put(o + 1, px[a], py[a], zb[a], 2, 0);
    put(o + 2, px[b], py[b], zt[b], 2, 0); put(o + 3, px[b], py[b], zb[b], 2, 0);
    idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    o += 4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(total > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.addGroup(0, nTop, 0); g.addGroup(nTop, nBot, 1); g.addGroup(nTop + nBot, idx.length - nTop - nBot, 2);
  g.computeVertexNormals();
  return g;
}

export function hexRGB(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
// rasterize an SDF into a canvas alpha mask (for icons)
export function sdfIcon(sdf, bbox, size, fill, stroke) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size);
  const [x0, y0, x1, y1] = bbox; const span = Math.max(x1 - x0, y1 - y0) * 1.12;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const f = hexRGB(fill), s = hexRGB(stroke || fill);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = cx + ((i + 0.5) / size - 0.5) * span, y = cy - ((j + 0.5) / size - 0.5) * span;
    const d = sdf(x, y); const px = span / size;
    const a = clamp(0.5 - d / px, 0, 1);
    const edge = stroke ? clamp(1.6 - Math.abs(d + px * 3) / px, 0, 1) : 0;
    const k = (j * size + i) * 4;
    for (let c = 0; c < 3; c++) img.data[k + c] = lerp(f[c], s[c], edge);
    img.data[k + 3] = a * 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
