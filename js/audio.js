// Tiny synth: squeezes, crunches, pops and a music-box Jingle Bells (public domain, 1857)
export function createAudio() {
  let ctx = null, master, sfxG, musG, noise;
  const st = { music: true, sfx: true };
  try { const s = JSON.parse(localStorage.getItem('xbcfa-sound') || 'null'); if (s) Object.assign(st, s); } catch (e) { }
  const save = () => { try { localStorage.setItem('xbcfa-sound', JSON.stringify(st)); } catch (e) { } };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    sfxG = ctx.createGain(); sfxG.gain.value = st.sfx ? 1 : 0; sfxG.connect(master);
    musG = ctx.createGain(); musG.gain.value = st.music ? 0.55 : 0; musG.connect(master);
    const len = ctx.sampleRate * 2; noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    startMusic();
  }
  const now = () => ctx.currentTime;
  function tone(f, t0, dur, vol, type = 'sine', f2 = null, dest = sfxG) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function burst(t0, dur, vol, type, freq, q = 1, dest = sfxG) {
    const s = ctx.createBufferSource(); s.buffer = noise; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
  }
  // ---- squeeze ----
  let sq = null;
  function squeezeStart() {
    if (!ctx) return; squeezeStop(true);
    const t = now();
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 1.3;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.06);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9; const lg = ctx.createGain(); lg.gain.value = 260; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(sfxG); s.start();
    // squelchy start "pfft"
    burst(t, 0.12, 0.25, 'bandpass', 1400, 0.8);
    tone(260, t, 0.1, 0.12, 'sine', 140);
    const bubbles = setInterval(() => { if (!sq) return; const tt = now(); const f = 170 + Math.random() * 330; tone(f, tt, 0.05 + Math.random() * 0.05, 0.05 + 0.1 * sq.level, 'sine', f * 0.55); lfo.frequency.value = 6 + Math.random() * 8; }, 85);
    sq = { s, g, lfo, bubbles, level: 0.7, bp };
  }
  function squeezeLevel(v) { if (!sq || !ctx) return; sq.level = v; sq.g.gain.setTargetAtTime(0.08 + 0.2 * v, now(), 0.05); sq.bp.frequency.setTargetAtTime(520 + v * 350, now(), 0.08); }
  function squeezeStop(silent) {
    if (!sq || !ctx) return; const t = now(); const q = sq; sq = null;
    clearInterval(q.bubbles); q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0.0001, t, 0.03); q.s.stop(t + 0.2); q.lfo.stop(t + 0.2);
    if (!silent) { tone(330, t + 0.02, 0.13, 0.13, 'sine', 120); burst(t, 0.06, 0.12, 'bandpass', 900, 1.2); }
  }
  const S = {
    init, squeezeStart, squeezeStop, squeezeLevel,
    pop(p = 1) { if (!ctx) return; const t = now(); tone(520 * p, t, 0.09, 0.18, 'sine', 900 * p); tone(1400 * p, t, 0.03, 0.05, 'triangle'); },
    boing() { if (!ctx) return; const t = now(); tone(300, t, 0.25, 0.2, 'sine', 900); tone(600, t + 0.05, 0.18, 0.08, 'triangle', 1300); },
    bonk() { if (!ctx) return; const t = now(); tone(180, t, 0.15, 0.2, 'square', 110); },
    squish() { if (!ctx) return; const t = now(); burst(t, 0.08, 0.06, 'lowpass', 600); },
    crack() { if (!ctx) return; const t = now(); for (let i = 0; i < 4; i++) burst(t + i * 0.025 + Math.random() * 0.02, 0.05, 0.35, 'highpass', 2500 + Math.random() * 2000, 1); tone(140, t, 0.08, 0.15, 'triangle', 70); },
    crunch() { if (!ctx) return; const t = now(); burst(t, 0.3, 0.5, 'bandpass', 1800, 0.7); for (let i = 0; i < 14; i++) burst(t + Math.random() * 0.35, 0.03 + Math.random() * 0.04, 0.25 + Math.random() * 0.2, 'highpass', 2000 + Math.random() * 4000, 1); tone(110, t, 0.18, 0.3, 'sine', 50); for (let i = 0; i < 10; i++) tone(3000 + Math.random() * 2000, t + 0.25 + Math.random() * 0.4, 0.03, 0.03, 'sine'); },
    tink() { if (!ctx) return; const t = now(); for (let i = 0; i < 3; i++) { const f = 1500 + Math.random() * 1600; tone(f, t + i * 0.035, 0.18, 0.07, 'sine'); tone(f * 2.01, t + i * 0.035, 0.08, 0.02, 'sine'); } },
    crinkle() { if (!ctx) return; const t = now(); for (let i = 0; i < 22; i++) burst(t + Math.random() * 0.4, 0.02 + Math.random() * 0.03, 0.12 + Math.random() * 0.15, 'bandpass', 3000 + Math.random() * 5000, 2); },
    sparkle() { if (!ctx) return; const t = now(); [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.06, 0.35, 0.06, 'sine')); },
    whoosh() { if (!ctx) return; const t = now(); const s = ctx.createBufferSource(); s.buffer = noise; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.35); f.frequency.exponentialRampToValueAtTime(500, t + 0.7); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); s.stop(t + 0.8); [880, 1175, 1568].forEach((fr, i) => tone(fr, t + 0.1 + i * 0.07, 0.4, 0.035, 'sine')); },
    shutter() { if (!ctx) return; const t = now(); burst(t, 0.04, 0.4, 'highpass', 3000); burst(t + 0.07, 0.05, 0.3, 'highpass', 2500); [1568, 2093, 2637].forEach((f, i) => tone(f, t + 0.15 + i * 0.08, 0.5, 0.06, 'sine')); },
    toggle(kind) { st[kind] = !st[kind]; save(); if (ctx) { if (kind === 'sfx') sfxG.gain.setTargetAtTime(st.sfx ? 1 : 0, now(), 0.05); else musG.gain.setTargetAtTime(st.music ? 0.55 : 0, now(), 0.2); } return st[kind]; },
    state: st,
  };
  // ---- music box ----
  const N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, C3: 130.81, D3: 146.83, F3: 174.61, G3: 196, E3: 164.81 };
  const A = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4], ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5]];
  const B1 = [['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2]];
  const B2 = [['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4]];
  const MEL = [...A, ...B1, ...A, ...B2, ['R', 4]];
  const BASS = ['C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'D3', 'G3', 'C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'G3', 'C3', 'R'];
  const beat = 0.42;
  let mi = 0, nextT = 0, bar = 0, beatCount = 0, timer = null;
  function box(f, t, vol) { tone(f, t, 1.4, vol, 'sine', null, musG); tone(f * 2, t, 0.5, vol * 0.25, 'sine', null, musG); tone(f * 3.01, t, 0.25, vol * 0.08, 'triangle', null, musG); }
  function startMusic() {
    nextT = now() + 0.3;
    timer = setInterval(() => {
      if (!ctx) return;
      while (nextT < now() + 0.5) {
        const [n, d] = MEL[mi];
        if (n !== 'R') box(N[n], nextT, 0.07);
        // bass on each full bar
        if (beatCount % 4 === 0) { const b = BASS[bar % BASS.length]; if (b !== 'R') { tone(N[b] * 2, nextT, 1.2, 0.05, 'triangle', null, musG); tone(N[b] * 3, nextT + beat * 2, 0.8, 0.03, 'sine', null, musG); } bar++; }
        beatCount += d; nextT += d * beat;
        mi = (mi + 1) % MEL.length; if (mi === 0) { bar = 0; beatCount = 0; }
      }
    }, 120);
  }
  return S;
}
