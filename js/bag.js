// Cookie bag station: 3D treat bags, ribbons, greeting tags
import * as THREE from 'three';
import { clamp, lerp, smoothstep, circle, rbox, star, heart, smin, capsule, poly, fbm, vnoise, rng, buildPillow } from './sdf.js';
import { SHAPE, cookieBody } from './cookies.js';
import { sweep, rectProf } from './sweep.js';
import { starShape } from './toppings.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const HB = 1.12, HN = 1.36, HT = 1.72;

// ---------- bag geometry ----------
export function bagGeometry() {
  const U = 96, Vn = 72;
  const pos = [], uv = [], idx = [];
  const prof = (y) => {
    if (y <= HB) { const b = Math.sin(Math.PI * y / HB) * 0.025; return { a: 0.45 + b, b: 0.25 + b, n: 5, g: 0 }; }
    if (y <= HN) { const f = (y - HB) / (HN - HB), e = f * f * (3 - 2 * f); return { a: lerp(0.45, 0.07, e), b: lerp(0.25, 0.07, e), n: lerp(5, 2, f), g: f * 0.3 }; }
    const f = (y - HN) / (HT - HN); const r = lerp(0.07, 0.3, Math.sqrt(f)); return { a: r, b: r * 0.9, n: 2, g: 0.18 };
  };
  for (let j = 0; j <= Vn; j++) {
    const v = j / Vn; let y = v * HT;
    const p = prof(y);
    for (let i = 0; i <= U; i++) {
      const th = i / U * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const ex = 2 / p.n;
      let x = p.a * Math.sign(c) * Math.pow(Math.abs(c), ex), z = p.b * Math.sign(s) * Math.pow(Math.abs(s), ex);
      const fold = 1 + p.g * (0.6 * Math.sin(th * 14) + 0.4 * Math.sin(th * 9 + 1));
      const wr = 1 + 0.012 * vnoise(th * 5, y * 6) * (y < HB ? 1 : 0.3);
      x *= fold * wr; z *= fold * wr;
      let yy = y;
      if (y > HN) yy += 0.035 * Math.sin(th * 11) * ((y - HN) / (HT - HN)) ** 2;
      pos.push(x, yy, z); uv.push(0, v);
    }
    // u by arc length so prints are not stretched on the flat front
    const o = j * (U + 1); let cum = 0; const L = [0];
    for (let i = 1; i <= U; i++) { const a = (o + i - 1) * 3, b = (o + i) * 3; cum += Math.hypot(pos[b] - pos[a], pos[b + 2] - pos[a + 2]); L.push(cum); }
    for (let i = 0; i <= U; i++) uv[(o + i) * 2] = cum > 0 ? L[i] / cum : i / U;
  }
  for (let j = 0; j < Vn; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + 1, c = a + U + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  // bottom
  const cb = pos.length / 3; pos.push(0, 0, 0); uv.push(0.5, 0);
  for (let i = 0; i < U; i++) idx.push(cb, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- prints ----------
export function drawSnowflake(c, x, y, r, col, lw = 3) {
  c.save(); c.translate(x, y); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
  for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(0, -r * 0.55); c.lineTo(-r * 0.25, -r * 0.8); c.moveTo(0, -r * 0.55); c.lineTo(r * 0.25, -r * 0.8); c.stroke(); }
  c.restore();
}
export function drawStar(c, x, y, r, col, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = col; c.fill(); c.restore(); }
export function drawHeart(c, x, y, r, col) { c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, r * 0.9); c.bezierCurveTo(-r * 1.6, 0, -r * 0.9, -r * 1.25, 0, -r * 0.45); c.bezierCurveTo(r * 0.9, -r * 1.25, r * 1.6, 0, 0, r * 0.9); c.fillStyle = col; c.fill(); c.restore(); }
export function drawTree(c, x, y, r, col) { c.save(); c.translate(x, y); c.fillStyle = col; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(0, -r + k * r * 0.45); c.lineTo(-r * (0.45 + k * 0.18), -r * 0.2 + k * r * 0.5); c.lineTo(r * (0.45 + k * 0.18), -r * 0.2 + k * r * 0.5); c.fill(); } c.fillRect(-r * 0.1, r * 0.75, r * 0.2, r * 0.25); c.restore(); }

const W = 1536, H = 1024;
function windowPath(c, kind) {
  // front of bag is around u = 0.25, v ~ 0.4
  const cx = W * 0.25, cy = H * (1 - 0.38), s = 150;
  c.beginPath();
  if (kind === 'heart') { c.moveTo(cx, cy + s); c.bezierCurveTo(cx - s * 1.9, cy - s * 0.1, cx - s, cy - s * 1.5, cx, cy - s * 0.55); c.bezierCurveTo(cx + s, cy - s * 1.5, cx + s * 1.9, cy - s * 0.1, cx, cy + s); }
  else if (kind === 'circle') c.ellipse(cx, cy, s * 1.05, s * 1.0, 0, 0, Math.PI * 2);
  else if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.62 : s * 1.35; c.lineTo(cx + Math.cos(a) * rr, cy + 0.1 * s + Math.sin(a) * rr); } c.closePath(); }
  else if (kind === 'tree') { c.moveTo(cx, cy - s * 1.35); c.lineTo(cx - s * 1.1, cy + s * 1.0); c.lineTo(cx + s * 1.1, cy + s * 1.0); c.closePath(); }
}
export function printTex(d) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const r = rng(d.seed || 5);
  if (d.kind === 'paper') {
    c.fillStyle = d.base; c.fillRect(0, 0, W, H);
    if (d.kraft) for (let i = 0; i < 1400; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? '90,60,30' : '255,240,210'},${0.05 + r() * 0.08})`; c.lineWidth = 1 + r() * 2; c.beginPath(); const x = r() * W, y = r() * H; c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 8); c.stroke(); }
  } else c.clearRect(0, 0, W, H);
  // motifs
  const draw = d.motif;
  const n = d.count || 70;
  for (let i = 0; i < n; i++) {
    const x = (i % 10 + ((Math.floor(i / 10) % 2) * 0.5)) * W / 10 + (r() - 0.5) * 30, y = (Math.floor(i / 10) + 0.5) * H / (n / 10) + (r() - 0.5) * 30;
    if (y < H * 0.16) continue; // neck area
    const col = d.colors[i % d.colors.length];
    if (draw === 'dots') { c.fillStyle = col; c.beginPath(); c.arc(x, y, d.size || 14, 0, 7); c.fill(); }
    if (draw === 'snow') drawSnowflake(c, x, y, d.size || 26, col, 4);
    if (draw === 'stars') drawStar(c, x, y, d.size || 22, col, r());
    if (draw === 'hearts') drawHeart(c, x, y, d.size || 18, col);
    if (draw === 'trees') drawTree(c, x, y, d.size || 26, col);
  }
  if (d.stripes) { c.fillStyle = d.stripes; for (let i = -6; i < 24; i++) { c.save(); c.translate(i * W / 16, 0); c.transform(1, 0, 0.45, 1, 0, 0); c.fillRect(0, 0, W / 40, H); c.restore(); } }
  if (d.window) {
    c.save(); windowPath(c, d.window); c.lineWidth = 26; c.strokeStyle = d.windowRim || '#ffffff'; c.stroke(); c.globalCompositeOperation = 'destination-out'; c.fill(); c.restore();
  }
  // label band near the bottom for paper bags
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export const BAGS = [
  { id: 'clear-dots', kind: 'film', motif: 'dots', colors: ['#ffffff'], size: 13, tint: '#ffffff' },
  { id: 'clear-snow', kind: 'film', motif: 'snow', colors: ['#e8344a', '#2fa35a'], size: 24, tint: '#ffffff' },
  { id: 'clear-stars', kind: 'film', motif: 'stars', colors: ['#f2c14e', '#ffffff'], size: 22, tint: '#fff8e0' },
  { id: 'pink-hearts', kind: 'film', motif: 'hearts', colors: ['#ff6f9a', '#ffffff'], size: 18, tint: '#ffd6e4' },
  { id: 'mint-stripe', kind: 'film', motif: 'dots', colors: ['#ffffff'], size: 0.01, stripes: 'rgba(255,255,255,0.85)', tint: '#c9f5e6' },
  { id: 'kraft', kind: 'paper', kraft: true, base: '#c99a63', motif: 'snow', colors: ['#ffffff'], size: 24, window: 'heart' },
  { id: 'red', kind: 'paper', base: '#d42a3c', motif: 'snow', colors: ['#ffffff', '#ffd6dc'], size: 22, window: 'tree' },
  { id: 'pink', kind: 'paper', base: '#ffc6d9', motif: 'dots', colors: ['#ffffff'], size: 14, window: 'circle' },
  { id: 'navy', kind: 'paper', base: '#2c4a8a', motif: 'stars', colors: ['#f2c14e', '#ffffff'], size: 20, window: 'star', windowRim: '#f2c14e' },
  { id: 'green', kind: 'paper', base: '#2f8f57', motif: 'trees', colors: ['#ffffff', '#bfe8cf'], size: 26, window: 'circle', windowRim: '#f2c14e' },
];
export const RIBBONS = [
  { c: '#d62839' }, { c: '#1f8a4c' }, { c: '#e9b949', metal: true }, { c: '#ff8fb1' }, { c: '#4a90e2' }, { c: '#ffffff' }, { c: '#c8ccd4', metal: true }, { c: '#8e5cd9' }, { c: '#c9a36a', twine: true },
];

// ---------- tags ----------
export const TAG_SHAPES = [
  { id: 'round', bbox: [-0.5, -0.5, 0.5, 0.5], sdf: (x, y) => circle(x, y, 0, 0, 0.46), text: [0, -0.05, 0.62, 0.48], hole: [0, 0.33] },
  { id: 'scallop', bbox: [-0.52, -0.52, 0.52, 0.52], sdf: (x, y) => { const a = Math.atan2(y, x); return Math.hypot(x, y) - 0.43 - 0.035 * Math.abs(Math.sin(a * 6)); }, text: [0, -0.05, 0.6, 0.46], hole: [0, 0.32] },
  { id: 'heart', bbox: [-0.58, -0.5, 0.58, 0.54], sdf: (x, y) => heart(x, y, 0, -0.46, 0.88), text: [0, 0.02, 0.62, 0.36], hole: [0, 0.3] },
  { id: 'star', bbox: [-0.56, -0.5, 0.56, 0.56], sdf: (x, y) => star(x, y, 0, -0.02, 0.52, 5, 2.6) - 0.04, text: [0, -0.05, 0.46, 0.3], hole: [0, 0.36] },
  { id: 'tree', bbox: [-0.5, -0.56, 0.5, 0.58], sdf: (x, y) => smin(smin(poly(x, y, [[0, 0.52], [-0.42, -0.32], [0.42, -0.32]]) - 0.05, rbox(x, y, 0, -0.42, 0.09, 0.09, 0.02), 0.03), 1, 0.01), text: [0, -0.12, 0.5, 0.3], hole: [0, 0.32] },
  { id: 'label', bbox: [-0.58, -0.38, 0.58, 0.38], sdf: (x, y) => Math.max(rbox(x, y, 0, 0, 0.55, 0.34, 0.06), poly(x, y, [[-0.6, 0.12], [-0.44, 0.36], [-0.6, 0.6]]) * -1, poly(x, y, [[-0.6, -0.12], [-0.6, -0.6], [-0.44, -0.36]]) * -1), text: [0.06, 0, 0.84, 0.5], hole: [-0.43, 0], side: true },
  { id: 'mitten', bbox: [-0.48, -0.55, 0.42, 0.5], sdf: (x, y) => SHAPE.mitten.sdf(x / 1.1, y / 1.1) * 1.1, text: [0.03, 0.06, 0.42, 0.42], hole: [0.03, 0.36] },
  { id: 'ginger', bbox: [-0.5, -0.57, 0.5, 0.54], sdf: SHAPE.ginger.sdf, text: [0, 0.02, 0.36, 0.3], hole: [0, 0.38] },
  { id: 'ornament', bbox: [-0.41, -0.47, 0.41, 0.55], sdf: SHAPE.ornament.sdf, text: [0, -0.08, 0.56, 0.4], hole: [0, 0.43], ring: true },
  { id: 'cloud', bbox: [-0.6, -0.42, 0.6, 0.42], sdf: (x, y) => smin(smin(smin(circle(x, y, -0.3, -0.06, 0.24), circle(x, y, 0.3, -0.06, 0.24), 0.08), circle(x, y, 0, 0.1, 0.3), 0.08), rbox(x, y, 0, -0.14, 0.42, 0.16, 0.14), 0.08), text: [0, -0.04, 0.8, 0.42], hole: [0, 0.3] },
];
export const TAG_STYLES = [
  { bg: '#ffffff', ink: '#ef7fa5', border: '#ffc2d4', deco: 'hearts' },
  { bg: '#ffe3ec', ink: '#e0789c', border: '#ffffff', deco: 'snow' },
  { bg: '#dff6ec', ink: '#4fa58a', border: '#ffffff', deco: 'stars' },
  { bg: '#ece5ff', ink: '#8a72d6', border: '#ffffff', deco: 'snow' },
  { bg: '#fff3c9', ink: '#c99a3a', border: '#ffffff', deco: 'stars' },
  { bg: '#dcefff', ink: '#5b8fc9', border: '#ffffff', deco: 'snow' },
  { bg: '#ffe6d6', ink: '#e08a6a', border: '#ffffff', deco: 'hearts' },
  { bg: 'plaid', ink: '#f28fb0', border: '#ffffff', deco: 'holly' },
  { bg: '#d9b58a', ink: '#ffffff', border: '#ffffff', deco: 'snow', kraft: true },
];
export const FONTS = ['PG Soft Cream', 'Mali', 'Itim', 'Sriracha', 'Pacifico'];

function drawHolly(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#2f8f57';
  for (const sg of [-1, 1]) { c.save(); c.rotate(sg * 0.5); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sg * 18, -14, sg * 42, -4); c.quadraticCurveTo(sg * 20, 10, 0, 0); c.fill(); c.restore(); }
  c.fillStyle = '#e8344a'; [[0, -4], [-8, 4], [8, 4]].forEach(([a, b]) => { c.beginPath(); c.arc(a, b, 7, 0, 7); c.fill(); });
  c.restore();
}

function segmentWords(text) {
  try { if (Intl.Segmenter) return [...new Intl.Segmenter('th', { granularity: 'word' }).segment(text)].map(s => s.segment); } catch (e) { }
  return text.split(/(\s+)/);
}
function wrap(c, text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    const words = segmentWords(para); let line = '';
    for (const w of words) {
      const t = line + w;
      if (c.measureText(t).width > maxW && line.trim()) { out.push(line.trim()); line = w.trimStart(); }
      else line = t;
      while (c.measureText(line).width > maxW && line.length > 1) { let k = line.length - 1; while (k > 1 && c.measureText(line.slice(0, k)).width > maxW) k--; out.push(line.slice(0, k)); line = line.slice(k); }
    }
    out.push(line.trim());
  }
  return out.filter((l, i, a) => l || a.length === 1);
}

export function tagTexture(shape, style, text, font) {
  const [x0, y0, x1, y1] = shape.bbox; const aspect = (y1 - y0) / (x1 - x0);
  const TW = 1024, TH = Math.round(1024 * aspect);
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const c = cv.getContext('2d');
  const X = (x) => (x - x0) / (x1 - x0) * TW, Y = (y) => (1 - (y - y0) / (y1 - y0)) * TH, S = TW / (x1 - x0);
  // background
  if (style.bg === 'plaid') {
    c.fillStyle = '#ffc2d4'; c.fillRect(0, 0, TW, TH);
    c.globalAlpha = 0.45; c.fillStyle = '#c6f0e1'; for (let i = 0; i < TW; i += 120) { c.fillRect(i, 0, 46, TH); c.fillRect(0, i, TW, 46); }
    c.globalAlpha = 0.5; c.fillStyle = '#ffffff'; for (let i = 60; i < TW; i += 120) { c.fillRect(i, 0, 6, TH); c.fillRect(0, i, TW, 6); }
    c.globalAlpha = 1;
  } else { c.fillStyle = style.bg; c.fillRect(0, 0, TW, TH); }
  if (style.kraft) { const r = rng(9); for (let i = 0; i < 900; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? '90,60,30' : '255,240,210'},${0.06 + r() * 0.08})`; c.lineWidth = 1 + r() * 2; c.beginPath(); const x = r() * TW, y = r() * TH; c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 10); c.stroke(); } }
  // border following the shape (raster)
  const img = c.getImageData(0, 0, TW, TH); const bc = new THREE.Color(style.border); const br = bc.r, bg = bc.g, bb = bc.b;
  const B = style.border.replace('#', ''); const BR = parseInt(B.slice(0, 2), 16), BG = parseInt(B.slice(2, 4), 16), BB = parseInt(B.slice(4, 6), 16);
  const step = 2;
  for (let j = 0; j < TH; j += step) for (let i = 0; i < TW; i += step) {
    const x = x0 + (i + 1) / S, y = y1 - (j + 1) / S; const d = shape.sdf(x, y);
    const inset = 0.045, w = 0.009;
    const a = clamp(1 - (Math.abs(d + inset) - w) * S / 2, 0, 1);
    if (a <= 0) continue;
    for (let dj = 0; dj < step; dj++) for (let di = 0; di < step; di++) { const k = ((j + dj) * TW + i + di) * 4; if (k >= img.data.length) continue; img.data[k] = lerp(img.data[k], BR, a); img.data[k + 1] = lerp(img.data[k + 1], BG, a); img.data[k + 2] = lerp(img.data[k + 2], BB, a); }
  }
  c.putImageData(img, 0, 0);
  // white label panel for plaid
  const [tx, ty, tw, th] = shape.text;
  if (style.bg === 'plaid') { c.fillStyle = '#fffaf2'; const pw = tw * S * 1.06, ph = th * S * 1.1; c.beginPath(); c.roundRect(X(tx) - pw / 2, Y(ty) - ph / 2, pw, ph, 40); c.fill(); }
  // corner decorations
  const deco = style.deco, dc = style.bg === 'plaid' ? '#ffffff' : style.border;
  const spots = [[x0 + 0.17, y1 - 0.2], [x1 - 0.17, y1 - 0.2], [x0 + 0.17, y0 + 0.2], [x1 - 0.17, y0 + 0.2]].filter(([x, y]) => shape.sdf(x, y) < -0.08);
  c.globalAlpha = 0.9;
  for (const [x, y] of spots) {
    if (deco === 'snow') drawSnowflake(c, X(x), Y(y), 22, dc, 4);
    if (deco === 'stars') drawStar(c, X(x), Y(y), 22, dc);
    if (deco === 'hearts') drawHeart(c, X(x), Y(y), 18, dc);
  }
  c.globalAlpha = 1;
  // hole + holly
  const [hx, hy] = shape.hole;
  if (deco === 'holly' && !shape.side) drawHolly(c, X(hx), Y(hy) + 60, 1.3);
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.arc(X(hx), Y(hy), 30, 0, 7); c.fill();
  c.fillStyle = '#f2c14e'; c.beginPath(); c.arc(X(hx), Y(hy), 26, 0, 7); c.fill();
  c.fillStyle = '#5b4a3a'; c.beginPath(); c.arc(X(hx), Y(hy), 15, 0, 7); c.fill();
  // text
  const maxW = tw * S, maxH = th * S;
  let size = 150, lines = [];
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const fam = `"${font}", "Mali", sans-serif`;
  const segs = segmentWords(text || ' ').map(w => w.trim()).filter(Boolean);
  for (; size > 26; size -= 4) {
    c.font = `${font === 'Mali' ? 700 : 400} ${size}px ${fam}`;
    if (size > 40 && segs.some(w => c.measureText(w).width > maxW)) continue;
    lines = wrap(c, text || ' ', maxW);
    const lh = size * (font === 'Pacifico' || font === 'Charmonman' ? 1.35 : 1.18);
    if (lines.length * lh <= maxH) break;
  }
  c.font = `${font === 'Mali' ? 700 : 400} ${size}px ${fam}`; lines = wrap(c, text || ' ', maxW);
  const lh = size * (font === 'Pacifico' || font === 'Charmonman' ? 1.35 : 1.18);
  c.fillStyle = style.bg === 'plaid' ? style.ink : style.ink;
  const cy = Y(ty) - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => {
    c.save(); c.shadowColor = 'rgba(0,0,0,0.12)'; c.shadowOffsetY = 4; c.shadowBlur = 4; c.fillText(l, X(tx), cy + i * lh); c.restore();
  });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function tagGeometry(shape) {
  const g = buildPillow({ sdf: shape.sdf, bbox: shape.bbox, cell: 0.008, top: () => 0.012, bot: () => -0.012 });
  return g;
}

// ---------- station ----------
export class BagStation {
  constructor(sfx) {
    this.sfx = sfx;
    this.group = new THREE.Group();
    this.turn = new THREE.Group(); this.group.add(this.turn);
    this.geo = bagGeometry();
    this.bagIndex = 0; this.ribbonIndex = 0; this.tagShape = 0; this.tagStyle = 1; this.font = 'Mali'; this.text = 'Merry Christmas';
    this.cookieGroup = new THREE.Group(); this.turn.add(this.cookieGroup);
    this.bagMeshes = new THREE.Group(); this.turn.add(this.bagMeshes);
    this.ribbon = new THREE.Group(); this.turn.add(this.ribbon);
    this.tagPivot = new THREE.Group(); this.turn.add(this.tagPivot);
    this.tag = new THREE.Group(); this.tagPivot.add(this.tag);
    this.string = null;
    this.turnVel = 0; this.wobble = 0; this.squish = 0;
    this.knot = V(0, HN + 0.01, 0.1);
    this.matCache = {};
    this.buildBag(); this.buildRibbon(); this.buildTag();
    this.setCookies(['ginger', 'tree', 'star']);
    // base board
    const board = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 0.06, 64), new THREE.MeshStandardMaterial({ color: '#f3e6d2', roughness: 0.6 }));
    board.position.y = 0.012; board.receiveShadow = true; this.group.add(board); this.turn.position.y = 0.042;
  }
  radius() { return 1.05; }
  bagMaterials(d) {
    if (this.matCache[d.id]) return this.matCache[d.id];
    const tex = printTex(d); let out;
    if (d.kind === 'film') {
      out = [
        new THREE.MeshPhysicalMaterial({ color: d.tint, roughness: 0.06, transparent: true, opacity: 0.27, clearcoat: 1, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false }),
        new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.05, roughness: 0.35, side: THREE.DoubleSide, depthWrite: false }),
      ];
    } else out = [new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: d.kraft ? 0.9 : 0.6, side: THREE.DoubleSide })];
    return this.matCache[d.id] = out;
  }
  buildBag() {
    this.bagMeshes.clear();
    const d = BAGS[this.bagIndex];
    for (const [i, m] of this.bagMaterials(d).entries()) {
      const mesh = new THREE.Mesh(this.geo, m); mesh.renderOrder = d.kind === 'film' ? 5 + i : 0; mesh.castShadow = d.kind === 'paper'; mesh.receiveShadow = d.kind === 'paper';
      this.bagMeshes.add(mesh);
    }
  }
  ribbonMat() {
    const r = RIBBONS[this.ribbonIndex];
    const k = 'rib' + this.ribbonIndex;
    if (!this.matCache[k]) {
      if (r.twine) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = r.c; c.fillRect(0, 0, 64, 64); c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 6; for (let i = -64; i < 128; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, 64); c.stroke(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(20, 1); this.matCache[k] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); }
      else this.matCache[k] = new THREE.MeshPhysicalMaterial({ color: r.c, roughness: r.metal ? 0.25 : 0.38, metalness: r.metal ? 0.8 : 0, sheen: r.metal ? 0 : 1, sheenColor: new THREE.Color(r.c).lerp(new THREE.Color('#ffffff'), 0.5), sheenRoughness: 0.3, clearcoat: 0.4, side: THREE.DoubleSide });
    }
    return this.matCache[k];
  }
  buildRibbon() {
    this.ribbon.traverse(o => o.geometry && o.geometry.dispose()); this.ribbon.clear();
    const m = this.ribbonMat(); const twine = RIBBONS[this.ribbonIndex].twine;
    const k = this.knot;
    const prof = twine ? rectProf(0.012, 0.012, 1) : rectProf(0.006, 0.036, 0.5);
    // band around neck
    const band = [];
    for (let i = 0; i <= 48; i++) { const a = Math.PI / 2 + i / 48 * Math.PI * 2; band.push(V(Math.cos(a) * 0.1, HN + 0.01, Math.sin(a) * 0.1)); }
    const add = (pts, up = V(0, 1, 0)) => { const g = sweep(prof, pts, { up, capF: 0.05 }); const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; this.ribbon.add(mesh); };
    add(band);
    const curve = (arr, n = 40) => new THREE.CatmullRomCurve3(arr.map(([x, y, z]) => V(k.x + x, k.y + y, k.z + z)), false, 'catmullrom', 0.5).getPoints(n);
    for (const s of [-1, 1]) {
      add(curve([[0, 0, 0.02], [s * 0.1, 0.05, 0.07], [s * 0.22, 0.1, 0.04], [s * 0.27, 0.06, -0.02], [s * 0.2, 0.0, -0.04], [s * 0.08, -0.01, 0.0], [0, 0, 0.02]]));
      add(curve([[0, -0.01, 0.03], [s * 0.05, -0.1, 0.06], [s * 0.05, -0.2, 0.05], [s * 0.1, -0.3, 0.07], [s * 0.12, -0.38, 0.06]], 30));
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m); knot.scale.set(0.045, 0.042, 0.032); knot.position.copy(k).add(V(0, 0, 0.02)); knot.castShadow = true; this.ribbon.add(knot);
  }
  buildTag() {
    this.tag.traverse(o => { if (!o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (m.map && m.map.isTexture) m.map.dispose(); m.dispose(); } });
    this.tag.clear();
    const shape = TAG_SHAPES[this.tagShape], style = TAG_STYLES[this.tagStyle];
    shape._geo ||= tagGeometry(shape);
    const tex = tagTexture(shape, style, this.text, this.font);
    const back = style.bg === 'plaid' ? '#ffc2d4' : style.bg;
    const mats = [new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }), new THREE.MeshStandardMaterial({ color: back, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: back, roughness: 0.8 })];
    const mesh = new THREE.Mesh(shape._geo, mats); mesh.castShadow = true;
    const S = 0.6;
    mesh.scale.setScalar(S);
    const [hx, hy] = shape.hole;
    mesh.position.set(-hx * S, -hy * S, 0);
    this.tag.add(mesh);
    // string from knot to pivot
    if (this.string) { this.turn.remove(this.string); this.string.geometry.dispose(); }
    const piv = V(0.27, HN - 0.1, 0.32);
    this.tagPivot.position.copy(piv);
    const twine = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([this.knot.clone().add(V(0.02, -0.02, 0.03)), V(0.17, HN - 0.03, 0.27), piv.clone().add(V(0, 0.005, 0))]), 20, 0.006, 6);
    this.string = new THREE.Mesh(twine, new THREE.MeshStandardMaterial({ color: '#f6efe2', roughness: 0.9 })); this.turn.add(this.string);
    this.tagPivot.rotation.set(0, -0.25, 0.12);
    this.tagMesh = mesh;
  }
  setCookies(ids) {
    this.cookieGroup.clear();
    if (!ids.length) ids = ['ginger', 'tree', 'star'];
    const n = ids.length, sc = n <= 2 ? 0.62 : 0.52;
    ids.forEach((id, i) => {
      const b = cookieBody(id); const w = new THREE.Group(); w.add(b); b.scale.setScalar(sc);
      const t = n === 1 ? 0.5 : i / (n - 1);
      const back = n - 1 - i;
      w.rotation.x = Math.PI / 2 - 0.08 - 0.05 * t; w.rotation.y = (i % 2 ? 1 : -1) * 0.12;
      b.rotation.y = (i % 2 ? -1 : 1) * 0.18;
      w.position.set((i % 2 ? 1 : -1) * (n > 1 ? 0.1 : 0) * (1 - 0.3 * t), 0.36 + back * 0.075, lerp(-0.12, 0.13, t));
      this.cookieGroup.add(w);
    });
    this.cookieGroup.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }
  set(kind, v) {
    if (kind === 'bag') { this.bagIndex = v; this.buildBag(); this.sfx.crinkle(); this.squish = 1; }
    if (kind === 'ribbon') { this.ribbonIndex = v; this.buildRibbon(); this.sfx.pop(0.9); this.wobble = 1; }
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
    this.tagPivot.rotation.z = 0.12 + Math.sin(time * 1.4) * 0.05 + Math.sin(time * 9) * 0.25 * this.wobble;
    this.tagPivot.rotation.x = Math.sin(time * 1.1) * 0.04;
    const s = 1 + Math.sin(time * 20) * 0.04 * this.squish;
    this.bagMeshes.scale.set(s, 2 - s, s);
  }
}
