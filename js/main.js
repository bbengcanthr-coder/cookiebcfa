import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CookieStation, SHAPES, cookieBody, DOUGHS, DOUGH_COL } from './cookies.js';
import { DecorStation, TIPS, CREAMS, holdGeometry, creamMat } from './decor.js';
import { TOPPINGS } from './toppings.js';
import { PackStation, CONTAINERS, RIBBON_COLORS, BOWS, TAG_SHAPES, TAG_STYLES, FONTS, containerPreview, buildBow } from './pack.js';
import { buildKitchen } from './kitchen.js';
import { createAudio } from './audio.js';
import { sdfIcon } from './sdf.js';

const $ = (s) => document.querySelector(s);
const frame = () => new Promise(r => requestAnimationFrame(() => r()));
const progress = () => { };
const isTouch = matchMedia('(pointer:coarse)').matches;
const MAX_COOKIES = 6;

// ---------------- renderer / scene ----------------
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const basePR = Math.min(devicePixelRatio || 1, 2);
let curPR = basePR;
renderer.setPixelRatio(basePR); renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#fbe4ea');
scene.fog = new THREE.Fog('#fbe6ec', 22, 46);
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 200);
const sfx = createAudio();

const hemi = new THREE.HemisphereLight('#fff4f8', '#b88fa3', 0.7);
const sun = new THREE.DirectionalLight('#fff3ea', 2.1);
const fill = new THREE.DirectionalLight('#e3d8ff', 0.6);
sun.castShadow = true; sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(hemi, sun, sun.target, fill);

const STX = [0, 8.5, 17];
let picker, decor, pack;
const done = []; // finished cookie states (max 6)

// ---------------- camera framing ----------------
const zoom = [1, 1, 1];
const VIEWS = [
  () => { const c = picker.size, el = innerWidth / innerHeight < 0.9 ? 0.64 : 0.46; return { elev: el, ty: 0.05, ext: [c.w / 2 + 0.05, (c.d / 2) * Math.sin(el) + 0.4] }; },
  () => ({ elev: 1.15, ty: 0.05, ext: [0.98, 0.98 * Math.sin(1.15) + 0.08] }),
  () => pack.view(),
];
let stage = 0;
const cam = { pos: new THREE.Vector3(), tgt: new THREE.Vector3(), from: null, to: null, t: 1 };
function layoutMetrics(full = false) {
  const w = innerWidth, h = innerHeight;
  const top = full ? 0 : $('#top').getBoundingClientRect().bottom + 4;
  const bottom = full ? 0 : h - $('#dock').getBoundingClientRect().top + 6;
  const avH = Math.max(120, h - top - bottom), yc = top + avH / 2;
  return { w, h, avH, H: yc <= h / 2 ? 2 * (h - yc) : 2 * yc, y0: yc <= h / 2 ? h - 2 * yc : 0 };
}
function viewFor(i, full = false) {
  const v = VIEWS[i](), m = layoutMetrics(full);
  const [hw, hh] = v.ext;
  const f = (m.H / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const margin = full ? 0.88 : 0.94;
  const d = Math.max(hw * f / (m.w / 2 * margin), hh * f / (m.avH / 2 * margin)) * (full ? 1 : zoom[i]);
  const tgt = new THREE.Vector3(STX[i], v.ty, 0);
  return { pos: tgt.clone().add(new THREE.Vector3(0, Math.sin(v.elev), Math.cos(v.elev)).multiplyScalar(d)), tgt, m };
}
function applyViewOffset(m) {
  camera.aspect = m.w / m.h;
  if (m.H !== m.h) camera.setViewOffset(m.w, m.H, 0, m.y0, m.w, m.h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
function setLight(i) {
  const x = STX[i], r = i === 0 ? 4.4 : 2.2;
  sun.position.set(x + 3, 8, 5); sun.target.position.set(x, 0, 0);
  const sc = sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 22; sc.updateProjectionMatrix();
  fill.position.set(x - 4, 3, 3); fill.target = sun.target;
}
function frameNow(snap) {
  const v = viewFor(stage); applyViewOffset(v.m);
  if (snap) { cam.pos.copy(v.pos); cam.tgt.copy(v.tgt); cam.t = 1; cam.to = v; }
  else { cam.from = { pos: cam.pos.clone(), tgt: cam.tgt.clone() }; cam.to = v; cam.t = 0; }
}
function updateCamera(dt) {
  if (cam.t < 1 && cam.to) {
    cam.t = Math.min(1, cam.t + dt / 1.1);
    const e = cam.t < 0.5 ? 4 * cam.t ** 3 : 1 - (-2 * cam.t + 2) ** 3 / 2;
    cam.pos.lerpVectors(cam.from.pos, cam.to.pos, e); cam.tgt.lerpVectors(cam.from.tgt, cam.to.tgt, e);
    cam.pos.y += Math.sin(Math.PI * e) * 1.1;
  }
  camera.position.copy(cam.pos); camera.lookAt(cam.tgt);
}

// ---------------- icons ----------------
const ic = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const ICON = {
  cookie: `<svg viewBox="0 0 48 48"><path d="M24 5a7 7 0 017 7c0 1.5-.5 3-1.3 4.1H37a4.6 4.6 0 010 9.2h-4.3l3.7 11.3a4.7 4.7 0 01-8.9 3L24 33.6l-3.5 6a4.7 4.7 0 01-8.9-3l3.7-11.3H11a4.6 4.6 0 010-9.2h7.3A7 7 0 0124 5z" fill="#c8803f" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><circle cx="21.4" cy="11" r="1.4" fill="#3a2016"/><circle cx="26.6" cy="11" r="1.4" fill="#3a2016"/><path d="M21.6 14.6q2.4 1.8 4.8 0" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>`,
  pipe: `<svg viewBox="0 0 48 48"><path d="M10 8c8-2 20 2 26 10l-9 9C19 21 13 15 10 8z" fill="#ffc6d6" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M27 27l9-9 3 3-8 8z" fill="#dfe5ec" stroke="#fff" stroke-width="2"/><path d="M33 31l4 4" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M30 40c0-3 3-4 5-3 1-3 5-3 6 0 2 0 3 3 1 4z" fill="#fffaf3" stroke="#ff8fab" stroke-width="1.8"/><circle cx="16" cy="36" r="7" fill="#c8803f" stroke="#fff" stroke-width="2"/></svg>`,
  box: `<svg viewBox="0 0 48 48"><path d="M7 20h34v19a3 3 0 01-3 3H10a3 3 0 01-3-3z" fill="#ffb8cc" stroke="#fff" stroke-width="2"/><rect x="5" y="14" width="38" height="8" rx="2" fill="#ffd0de" stroke="#fff" stroke-width="2"/><path d="M24 14v28" stroke="#c9b8ff" stroke-width="4"/><path d="M24 14c-3-6-11-8-11-3s8 3 11 3zM24 14c3-6 11-8 11-3s-8 3-11 3z" fill="#c9b8ff" stroke="#fff" stroke-width="1.6"/></svg>`,
  tip: ic('<path d="M8 3h8l-2.4 13h-3.2z" fill="#dfe5ec"/><path d="M10.4 16l1.6 5 1.6-5"/><path d="M9 7h6"/>'),
  palette: ic('<path d="M12 3a9 9 0 100 18c1.4 0 2-1 1.6-2-.6-1.4.4-2.6 1.8-2.6H18a3 3 0 003-3c0-5.5-4-10.4-9-10.4z" fill="#fff3f6"/><circle cx="7.5" cy="11" r="1.5" fill="#ff6b81" stroke="none"/><circle cx="10" cy="7" r="1.5" fill="#ffd166" stroke="none"/><circle cx="15" cy="7.4" r="1.5" fill="#7fd6c2" stroke="none"/><circle cx="17.4" cy="11" r="1.5" fill="#b8a4ff" stroke="none"/>'),
  sprinkle: ic('<path d="M5 8l3-2M10 15l3 2M15 6l1 3.4M6 17l1.4 3M17 15l3-1"/><circle cx="11.5" cy="10" r="1.6" fill="#ff6b81" stroke="none"/><circle cx="18" cy="9" r="1.3" fill="#7fd6ff" stroke="none"/><circle cx="8" cy="12" r="1.2" fill="#ffd166" stroke="none"/>'),
  undo: ic('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>'),
  trash: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>', 'stroke-width="3"'),
  bake: ic('<path d="M20 12a8 8 0 11-2.4-5.7"/><path d="M20 4v4h-4"/>'),
  boxT: ic('<path d="M4 10h16v9a1 1 0 01-1 1H5a1 1 0 01-1-1z" fill="#ffd3df"/><path d="M3 7h18v3H3z" fill="#fff"/><path d="M12 7v13"/>'),
  ribbon: ic('<path d="M12 11c-3-4-8-5-8-1s5 3 8 1zM12 11c3-4 8-5 8-1s-5 3-8 1z" fill="#ff8fab"/><path d="M11 12l-3 8M13 12l3 8"/>'),
  tagT: ic('<path d="M3 12l6-7h11a1 1 0 011 1v12a1 1 0 01-1 1H9z" fill="#fff3d6"/><circle cx="9" cy="12" r="1.6"/>'),
  text: ic('<path d="M4 19l5-14 5 14M6 14h6"/><path d="M17 11.5c2.5-1 4 0 4 2v5.5M21 16c-3-.4-4.5.4-4.5 2s2.4 2 4.5-.6"/>'),
  small: ic('<path d="M9 6h6l-1.6 9h-2.8z" fill="#dfe5ec"/>'),
  large: ic('<path d="M6 3h12l-3.2 16H9.2z" fill="#dfe5ec"/>'),
  x: ic('<path d="M7 7l10 10M17 7L7 17"/>', 'stroke-width="3.2"'),
};

// ---------------- UI ----------------
const nav = $('#nav'), tabs = $('#tabs'), row = $('#row'), sizeRow = $('#sizeRow'), sizeIn = $('#size');
nav.innerHTML = [ICON.cookie, ICON.pipe, ICON.box].map((s, i) => `<button class="nv${i === 0 ? ' on' : ''}" data-i="${i}" aria-label="step ${i + 1}">${s}${i === 2 ? '<span class="badge" id="badge">0</span>' : ''}</button>`).join('');
nav.addEventListener('click', (e) => { const b = e.target.closest('.nv'); if (b) { sfx.init(); go(+b.dataset.i); } });
$('#sm').innerHTML = ICON.small; $('#lg').innerHTML = ICON.large;
const thumbs = {};
const ui = { tab1: 0, tab2: 0 };
const TABS1 = [['tip', ICON.tip], ['color', ICON.palette], ['top', ICON.sprinkle]];
const TABS2 = [['cont', ICON.boxT], ['bow', ICON.ribbon], ['shape', ICON.tagT], ['style', ICON.palette], ['text', ICON.text]];
const swatchBg = (m) => m.list.length === 1 ? m.list[0] : `conic-gradient(${m.list.concat(m.list).map((c, i, a) => `${c} ${i / a.length * 100}% ${(i + 1) / a.length * 100}%`).join(',')})`;
const img = (key) => thumbs[key] ? `<img src="${thumbs[key]}" alt="">` : '';
const it = (key, k, v, on, extra = '') => `<button class="it${thumbs[key] ? '' : ' ph'}${on ? ' on' : ''}" data-k="${k}" data-v="${v}">${img(key)}${extra}</button>`;

function packList() { return done.slice(); }
function decorated(st) { return st && st.actions.length > 0; }
function commitCurrent() {
  const c = decor.cur; if (!c || done.includes(c) || !decorated(c)) return true;
  if (done.length >= MAX_COOKIES) { sfx.bonk(); return false; }
  decor.settle(); done.push(c); refreshThumb(c); updateBadge(); return true;
}
function updateBadge() { const n = done.length + (decor.cur && !done.includes(decor.cur) && decorated(decor.cur) ? 1 : 0); const b = $('#badge'); b.textContent = n; b.classList.toggle('show', n > 0); }

function renderPanel() {
  sizeRow.hidden = !(stage === 1 && ui.tab1 !== 1);
  row.classList.toggle('wrap', stage === 2 && TABS2[ui.tab2][0] === 'text');
  if (stage === 0) {
    tabs.innerHTML = DOUGHS.map(d => `<button class="dough${picker.dough === d ? ' on' : ''}" data-d="${d}" aria-label="${d}" style="background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.45),${DOUGH_COL[d]} 55%)"></button>`).join('') + `<span class="sp"></span><button class="act" id="rebake" aria-label="bake">${ICON.bake}</button>`;
    let h = '';
    for (let i = 0; i < MAX_COOKIES; i++) {
      const st = done[i];
      h += st ? `<div class="slot full" data-s="${i}">${thumbs['st-' + st.id] ? `<img src="${thumbs['st-' + st.id]}" alt="">` : ''}<button class="del" data-del="${i}" aria-label="remove">${ICON.x}</button></div>` : `<div class="slot"></div>`;
    }
    row.innerHTML = h;
    $('#rebake').onclick = () => { sfx.init(); picker.rebakeAll(); sfx.sparkle(); };
  } else if (stage === 1) {
    tabs.innerHTML = TABS1.map(([k, s], i) => `<button class="tab${ui.tab1 === i ? ' on' : ''}" data-t="${i}" aria-label="${k}">${s}</button>`).join('') + `<span class="sp"></span><button class="act" id="undo" aria-label="undo">${ICON.undo}</button><button class="act" id="clear" aria-label="clear">${ICON.trash}</button><button class="act add" id="add" aria-label="add cookie">${ICON.plus}</button>`;
    const t = TABS1[ui.tab1][0];
    if (t === 'tip') row.innerHTML = TIPS.map((tp, i) => it('tip-' + i, 'tip', i, decor.toppingIndex < 0 && decor.tipIndex === i, tp.num ? `<b>${tp.num}</b>` : '')).join('');
    if (t === 'color') row.innerHTML = CREAMS.map((m, i) => `<button class="sw${decor.colorIndex === i ? ' on' : ''}" data-k="color" data-v="${i}" style="background:${swatchBg(m)}"></button>`).join('');
    if (t === 'top') row.innerHTML = TOPPINGS.map((tp, i) => it('top-' + i, 'top', i, decor.toppingIndex === i)).join('');
    $('#undo').onclick = () => { sfx.init(); decor.undo(); };
    $('#clear').onclick = () => { sfx.init(); if (decor.cur && decor.cur.actions.length) { decor.clear(); sfx.crinkle(); } };
    $('#add').onclick = () => { sfx.init(); if (commitCurrent()) { sfx.sparkle(); go(0); } };
  } else {
    tabs.innerHTML = TABS2.map(([k, s], i) => `<button class="tab${ui.tab2 === i ? ' on' : ''}" data-t="${i}" aria-label="${k}">${s}</button>`).join('');
    const t = TABS2[ui.tab2][0];
    if (t === 'cont') row.innerHTML = CONTAINERS.map((c, i) => it('cont-' + i, 'cont', i, pack.ci === i)).join('');
    if (t === 'bow') row.innerHTML = BOWS.map((b, i) => it('bow-' + i, 'bow', i, pack.bowStyle === i)).join('') + '<i class="div"></i>' + RIBBON_COLORS.map((r, i) => `<button class="sw${pack.ribbonIndex === i ? ' on' : ''}" data-k="ribbon" data-v="${i}" style="background:${r.twine ? 'repeating-linear-gradient(45deg,#c9a36a 0 5px,#a47c46 5px 8px)' : r.metal ? `radial-gradient(circle at 35% 30%,#fff,${r.c} 45%,${r.c})` : `radial-gradient(circle at 35% 30%,rgba(255,255,255,.7),${r.c} 50%)`}"></button>`).join('');
    if (t === 'shape') row.innerHTML = TAG_SHAPES.map((s, i) => it('shape-' + i, 'shape', i, pack.tagShape === i)).join('');
    if (t === 'style') row.innerHTML = TAG_STYLES.map((s, i) => it('style-' + i, 'style', i, pack.tagStyle === i)).join('');
    if (t === 'text') {
      row.innerHTML = `<input id="txt" maxlength="60" enterkeyhint="done" autocomplete="off">` + FONTS.map(f => `<button class="font${pack.font === f ? ' on' : ''}" data-k="font" data-v="${f}" style="font-family:'${f}','Mali';${f === 'Mali' ? 'font-weight:700' : ''}">Aa ก</button>`).join('');
      const inp = $('#txt'); inp.value = pack.text; inp.placeholder = 'Merry Christmas';
      let tm = 0; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => pack.set('text', inp.value), 120); };
      inp.onkeydown = (e) => { if (e.key === 'Enter') inp.blur(); };
    }
  }
  if (!row.classList.contains('wrap')) requestAnimationFrame(() => { const on = row.querySelector('.on'); on && on.scrollIntoView({ block: 'nearest', inline: 'center' }); });
}
tabs.addEventListener('click', (e) => {
  sfx.init();
  const d = e.target.closest('.dough'); if (d) { picker.setDough(d.dataset.d); renderPanel(); return; }
  const b = e.target.closest('.tab'); if (!b) return; sfx.pop(1.2);
  if (stage === 1) ui.tab1 = +b.dataset.t; else ui.tab2 = +b.dataset.t; renderPanel();
});
row.addEventListener('click', (e) => {
  sfx.init();
  const del = e.target.closest('[data-del]');
  if (del) { const st = done.splice(+del.dataset.del, 1)[0]; if (st && st === decor.cur) { /* keep editing it as current */ } sfx.crinkle(); updateBadge(); renderPanel(); return; }
  const slot = e.target.closest('.slot.full');
  if (slot) { const st = done[+slot.dataset.s]; if (st) { if (decor.cur !== st) { commitCurrent(); decor.load(st); } sfx.boing(); go(1); } return; }
  const b = e.target.closest('[data-k]'); if (!b) return;
  const k = b.dataset.k, v = b.dataset.v;
  if (k === 'tip') { decor.setTip(+v); sfx.pop(1); }
  if (k === 'color') { decor.setColor(+v); sfx.pop(0.8 + v * 0.04); }
  if (k === 'top') { decor.setTopping(+v); sfx.tink(); }
  if (['cont', 'bow', 'ribbon', 'shape', 'style'].includes(k)) { pack.set(k, +v); if (k === 'cont') requestAnimationFrame(() => frameNow(false)); }
  if (k === 'font') pack.set('font', v);
  const sameGroup = k === 'ribbon' ? '[data-k="ribbon"]' : k === 'bow' ? '[data-k="bow"]' : '[data-k]';
  row.querySelectorAll(sameGroup + '.on').forEach(x => x.classList.remove('on')); b.classList.add('on');
});
sizeIn.addEventListener('input', () => { decor.setSize(+sizeIn.value); });
sizeIn.addEventListener('change', () => sfx.pop(0.7 + +sizeIn.value * 0.3));

function ensureCurrent() { if (!decor.cur) { decor.load(decor.newCookie(SHAPES[0], picker.dough)); } }
function pickCookie(ck) {
  if (!commitCurrent()) return;
  picker.popOut(ck);
  const st = decor.newCookie(ck.def, picker.dough); decor.load(st, 0.95); updateBadge();
  setTimeout(() => go(1), 380);
}
function go(i) {
  if (i === stage && cam.t >= 1) return;
  if (stage === 1 && decor.cur) { decor.cancel(); refreshThumb(decor.cur); }
  if (i === 1) ensureCurrent();
  if (i === 2) { decor.settle(); commitCurrent(); const list = packList(); pack.setCookies((list.length ? list : decor.cur ? [decor.cur] : []).map(s => s.root)); }
  stage = i; sfx.whoosh();
  nav.querySelectorAll('.nv').forEach((b, j) => b.classList.toggle('on', j === i));
  setLight(i); renderPanel(); frameNow(false);
}
function syncSound() { $('#bMusic').classList.toggle('off', !sfx.state.music); $('#bMusic .x').setAttribute('opacity', sfx.state.music ? 0 : 1); $('#bSfx').classList.toggle('off', !sfx.state.sfx); }
$('#bMusic').onclick = () => { sfx.init(); sfx.toggle('music'); syncSound(); };
$('#bSfx').onclick = () => { sfx.init(); sfx.toggle('sfx'); syncSound(); };
syncSound();

// ---------------- input (with pinch / wheel zoom) ----------------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const pts = new Map();
let ptr = null, pinch = null;
const ring = $('#ring'), ringP = $('#ringP');
function setRay(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); }
function force(e) { if (e.pointerType === 'pen') return e.pressure; if (e.pointerType === 'touch' && e.pressure > 0 && e.pressure !== 0.5 && e.pressure !== 1) return e.pressure; return 0; }
const dist2 = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.addEventListener('pointerdown', (e) => {
  sfx.init();
  try { canvas.setPointerCapture(e.pointerId); } catch (er) { }
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (document.activeElement && document.activeElement.id === 'txt') document.activeElement.blur();
  if (pts.size === 2) {
    if (ptr) { if (ptr.mode === 'cream') decor.cancel(); if (ptr.mode === 'cookie') picker.up(); }
    ptr = null; pinch = { d0: dist2(), z0: zoom[stage] }; return;
  }
  if (pts.size > 2 || cam.t < 1) return;
  setRay(e);
  ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, mode: 'spin' };
  if (stage === 0) { if (picker.down(ray, force(e))) { ptr.mode = 'cookie'; ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; } }
  else if (stage === 1) { if (decor.down(ray, camera.position)) ptr.mode = 'cream'; }
  else if (stage === 2) { if (pack.pickTag(ray)) { pack.wobble = 1; sfx.pop(1.4); } }
});
canvas.addEventListener('pointermove', (e) => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size === 2) { zoom[stage] = THREE.MathUtils.clamp(pinch.z0 * pinch.d0 / Math.max(10, dist2()), 0.4, 1.35); frameNow(true); return; }
  if (!ptr || e.pointerId !== ptr.id) return;
  const dx = e.clientX - ptr.x; ptr.x = e.clientX; ptr.y = e.clientY;
  if (ptr.mode === 'cookie') { picker.move(Math.abs(dx), force(e)); ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px'; }
  else if (ptr.mode === 'cream') { const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const ce of (ev.length ? ev : [e])) { setRay(ce); decor.move(ray); } }
  else if (ptr.mode === 'spin') { const k = 0.012; if (stage === 1) decor.spin(dx * k); if (stage === 2) pack.spin(dx * k); }
});
const endPtr = (e) => {
  pts.delete(e.pointerId);
  if (pinch) { if (pts.size < 2) pinch = null; return; }
  if (!ptr || e.pointerId !== ptr.id) return;
  if (ptr.mode === 'cookie') picker.up();
  if (ptr.mode === 'cream') decor.up();
  ptr = null;
};
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom[stage] = THREE.MathUtils.clamp(zoom[stage] * Math.exp(e.deltaY * 0.0012), 0.4, 1.35); frameNow(true); }, { passive: false });
addEventListener('contextmenu', (e) => { if (e.target.id !== 'shotImg') e.preventDefault(); });
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'ArrowRight') go(Math.min(2, stage + 1)); if (e.key === 'ArrowLeft') go(Math.max(0, stage - 1));
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && stage === 1) decor.undo();
});

// ---------------- photo ----------------
let dl = null, lastBlob = null;
try { window.claude && window.claude.use && window.claude.use('downloads').then(d => { dl = d; }).catch(() => { }); } catch (e) { }
$('#bShot').onclick = async () => {
  sfx.init(); sfx.shutter();
  const fl = $('#flash'); fl.style.transition = 'none'; fl.style.opacity = 0.9; requestAnimationFrame(() => { fl.style.transition = 'opacity .6s'; fl.style.opacity = 0; });
  decor.hideBag(true); ring.style.opacity = 0;
  const v = viewFor(stage, true), w = innerWidth, h = innerHeight, long = Math.max(w, h);
  const gl = renderer.getContext();
  const maxDim = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0], gl.getParameter(gl.MAX_VIEWPORT_DIMS)[1]);
  const pr = Math.min(isTouch ? 2600 : 3600, maxDim * 0.98) / long;
  let out;
  try {
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    camera.clearViewOffset(); camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.position.copy(v.pos); camera.lookAt(v.tgt);
    renderer.render(scene, camera);
    out = document.createElement('canvas'); out.width = renderer.domElement.width; out.height = renderer.domElement.height;
    const c = out.getContext('2d'); c.drawImage(renderer.domElement, 0, 0);
    const fs = Math.round(out.width * (w > h ? 0.026 : 0.045));
    c.font = `400 ${fs}px "PG Soft Cream", "Mali", sans-serif`; c.textAlign = 'right'; c.textBaseline = 'bottom';
    c.shadowColor = 'rgba(210,110,150,.55)'; c.shadowBlur = fs * 0.25; c.fillStyle = '#fff';
    c.fillText('ChristmasBCFA', out.width - fs * 0.8, out.height - fs * 0.6);
  } finally { renderer.setPixelRatio(curPR); renderer.setSize(w, h, false); decor.hideBag(false); frameNow(true); }
  out.toBlob((b) => { if (!b) return; lastBlob = b; const im = $('#shotImg'); if (im.src) URL.revokeObjectURL(im.src); im.src = URL.createObjectURL(b); $('#dlBtn').hidden = !dl; $('#shot').classList.add('show'); }, 'image/png');
};
$('#closeShot').onclick = () => { $('#shot').classList.remove('show'); sfx.pop(0.8); };
$('#shot').addEventListener('click', (e) => { if (e.target.id === 'shot') $('#shot').classList.remove('show'); });
$('#dlBtn').onclick = async () => {
  if (!dl || !lastBlob) return;
  const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
  try { await dl.save({ filename: `ChristmasBCFA-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.png`, data: lastBlob }); sfx.sparkle(); }
  catch (err) { if (err && err.code && !['declined', 'rate_limited'].includes(err.code)) $('#dlBtn').hidden = true; }
};

// ---------------- thumbnails ----------------
let thumbR = null, thumbScene = null, thumbCam = null;
function thumbSetup() {
  if (thumbR) return;
  const cv = document.createElement('canvas');
  thumbR = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
  thumbR.setPixelRatio(1); thumbR.setSize(160, 160, false);
  thumbR.toneMapping = THREE.ACESFilmicToneMapping; thumbR.toneMappingExposure = 1.15; thumbR.outputColorSpace = THREE.SRGBColorSpace;
  thumbScene = new THREE.Scene();
  thumbScene.environment = new THREE.PMREMGenerator(thumbR).fromScene(new RoomEnvironment(), 0.04).texture; thumbScene.environmentIntensity = 0.6;
  thumbScene.add(new THREE.HemisphereLight('#fff', '#9a7a80', 0.8));
  const d = new THREE.DirectionalLight('#fff4ea', 2.2); d.position.set(2, 4, 3); thumbScene.add(d);
  thumbCam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
}
function shoot(obj, elev = 0.6, pad = 1.08, az = 0) {
  thumbSetup(); thumbScene.add(obj); obj.updateMatrixWorld(true);
  const sph = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
  const d = sph.radius / Math.sin(THREE.MathUtils.degToRad(15)) * pad;
  thumbCam.position.copy(sph.center).add(new THREE.Vector3(Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev)).multiplyScalar(d));
  thumbCam.lookAt(sph.center); thumbR.render(thumbScene, thumbCam);
  const url = thumbR.domElement.toDataURL('image/png'); thumbScene.remove(obj); return url;
}
function refreshThumb(st) {
  if (!st) return;
  try { const c = st.root.clone(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); thumbs['st-' + st.id] = shoot(c, 1.2, 0.98); } catch (e) { console.warn(e); }
}
function styleSwatch(s) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.beginPath(); c.roundRect(14, 22, 100, 84, 18);
  if (s.bg === 'plaid') { c.save(); c.clip(); c.fillStyle = '#c8202f'; c.fillRect(0, 0, 128, 128); c.globalAlpha = .4; c.fillStyle = '#1b5e3a'; for (let i = 0; i < 128; i += 30) { c.fillRect(i, 0, 12, 128); c.fillRect(0, i, 128, 12); } c.restore(); c.fillStyle = '#fffaf2'; c.beginPath(); c.roundRect(34, 46, 60, 36, 10); c.fill(); }
  else { c.fillStyle = s.bg; c.fill(); }
  c.lineWidth = 5; c.strokeStyle = s.border; c.beginPath(); c.roundRect(22, 30, 84, 68, 12); c.stroke();
  c.fillStyle = s.ink; c.font = '400 32px "PG Soft Cream", "Mali"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Aa', 64, 66);
  return cv.toDataURL();
}
let thumbsBusy = true;
async function makeThumbs() {
  thumbSetup();
  const job = async (key, fn) => { try { thumbs[key] = fn(); } catch (e) { console.warn(key, e); } await frame(); };
  const tipT = { basket: 0.6, round: 0.9, ruffle: 0.7, '16': 0.9, '21': 1.7, '199': 0.8, '104': 1.5, '69': 0.7, '80': 1.6 };
  const mode = { list: ['#ff9fbe'] };
  for (let i = 0; i < TIPS.length; i++) await job('tip-' + i, () => {
    const tp = TIPS[i]; tp._alt = false;
    const r = holdGeometry(tp, tipT[tp.id], new THREE.Vector3(), new THREE.Vector3(0, 0, 1), mode, true);
    const m = new THREE.Mesh(r.geo, creamMat()); const url = shoot(m, tp.id === 'basket' || tp.id === 'ruffle' ? 0.75 : 0.55); r.geo.dispose(); return url;
  });
  if (stage === 1) renderPanel();
  for (let i = 0; i < TOPPINGS.length; i++) { await job('top-' + i, () => shoot(TOPPINGS[i].make(), 0.5, 1.1)); if (i === 9 && stage === 1) renderPanel(); }
  if (stage === 1) renderPanel();
  for (let i = 0; i < CONTAINERS.length; i++) await job('cont-' + i, () => { const g = containerPreview(i); const kind = CONTAINERS[i].kind; return shoot(g, kind === 'bag' ? 0.25 : 0.75, kind === 'bag' ? 1.0 : 0.92); });
  for (let i = 0; i < BOWS.length; i++) await job('bow-' + i, () => shoot(buildBow(BOWS[i], 0), 0.2, 1.0));
  for (let i = 0; i < TAG_SHAPES.length; i++) await job('shape-' + i, () => sdfIcon(TAG_SHAPES[i].sdf, TAG_SHAPES[i].bbox, 96, '#fff6f9', '#f597b4').toDataURL());
  for (let i = 0; i < TAG_STYLES.length; i++) await job('style-' + i, () => styleSwatch(TAG_STYLES[i]));
  thumbsBusy = false;
  renderPanel();
}

// ---------------- sparkles ----------------
function glowTex(col) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const sparkTex = glowTex('rgba(255,236,170,1)'), sparks = [];
function sparkle(pos) {
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.position.copy(pos).add(new THREE.Vector3(0, 0.25, 0)); s.scale.setScalar(0.3); const a = Math.random() * Math.PI * 2; scene.add(s);
    sparks.push({ s, v: new THREE.Vector3(Math.cos(a) * 1.2, 1 + Math.random() * 1.5, Math.sin(a) * 1.2), life: 0.8 });
  }
}

// ---------------- loop ----------------
let last = performance.now(), time = 0; const perf = { t: 0, n: 0 };
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  updateCamera(dt);
  if (picker && (stage === 0 || cam.t < 1)) picker.update(dt, time);
  if (decor && (stage === 1 || cam.t < 1)) decor.update(dt, time);
  if (pack && (stage === 2 || cam.t < 1)) pack.update(dt, time);
  const p = picker && stage === 0 ? picker.pressure() : 0;
  if (p > 0.05) { ring.style.opacity = 1; ringP.setAttribute('stroke-dashoffset', 213.6 * (1 - p)); ringP.setAttribute('stroke', p > 0.5 ? '#f28fb0' : '#ffd36b'); } else ring.style.opacity = 0;
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.life -= dt; s.v.y -= 2 * dt; s.s.position.addScaledVector(s.v, dt); s.s.material.opacity = Math.max(0, s.life / 0.8); s.s.scale.setScalar(0.3 * (s.life / 0.8) + 0.05); if (s.life <= 0) { scene.remove(s.s); s.s.material.dispose(); sparks.splice(i, 1); } }
  if (time > 6 && !thumbsBusy) { perf.t += dt; perf.n++; if (perf.t > 2.5) { const fps = perf.n / perf.t; if (fps < 38 && curPR > 1.01) { curPR = Math.max(1, curPR - 0.25); renderer.setPixelRatio(curPR); renderer.setSize(innerWidth, innerHeight, false); } perf.t = 0; perf.n = 0; } }
  renderer.render(scene, camera);
}
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight, false);
  if (picker) { picker.layout(innerWidth / innerHeight < 0.9 ? 3 : 4, innerWidth / innerHeight < 0.9 ? 4 : 3); frameNow(true); }
});

// ---------------- boot ----------------
(async function boot() {
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6;
  buildKitchen(scene);
  setLight(0);
  cam.pos.set(0, 9, 12); cam.tgt.set(0, 0, 0); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  loop();
  await frame();
  for (let i = 0; i < SHAPES.length; i++) cookieBody(SHAPES[i].id, 'ginger');
  picker = new CookieStation(sfx, 'ginger'); picker.group.position.x = STX[0]; scene.add(picker.group);
  picker.layout(innerWidth / innerHeight < 0.9 ? 3 : 4, innerWidth / innerHeight < 0.9 ? 4 : 3, true);
  picker.onPick = pickCookie; picker.onSpark = (p) => sparkle(p.clone().add(picker.group.position));
  picker.cookies.forEach((ck, i) => { ck.spawn = -i * 0.07; });
  renderPanel();
  const v = viewFor(0); applyViewOffset(v.m); cam.from = { pos: cam.pos.clone(), tgt: cam.tgt.clone() }; cam.to = v; cam.t = 0;
  await frame();
  decor = new DecorStation(sfx); decor.group.position.x = STX[1]; scene.add(decor.group);
  decor.onChange = () => updateBadge();
  sizeIn.value = decor.sizeK;
  await frame();
  pack = new PackStation(sfx); pack.group.position.x = STX[2]; scene.add(pack.group); pack.setCookies([]);
  try { await Promise.race([Promise.all([document.fonts.load('40px "PG Soft Cream"', 'abcกขค'), document.fonts.load('700 40px "Mali"', 'กAa'), document.fonts.ready]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  pack.buildTag();
  setTimeout(() => makeThumbs(), 200);
  window.__game = { THREE, sfx, picker, decor, pack, done, go, renderer, scene, camera, cam, zoom, commitCurrent,
    get stage() { return stage; },
    rayAt(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera); return r; },
    snap() { cam.t = 1; if (cam.to) { cam.pos.copy(cam.to.pos); cam.tgt.copy(cam.to.tgt); } updateCamera(0); camera.updateMatrixWorld(); },
    proj(obj, x, y, z) { const p = obj.localToWorld(new THREE.Vector3(x, y, z)).project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; } };
})();
