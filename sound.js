// Дуу: эффектүүдийг Web Audio-оор кодоор үүсгэнэ (файлгүй); ая — өөрсдийн зохиосон assets/music/lab-aya.mp3.
// Сонголт (эффект/ая асаалттай эсэх) зөвхөн энэ төхөөрөмжид хадгалагдана.
const SKEY = 'lab6-duu-v2';   // v2: ая анхдагчаар асаалттай
const LOOP = 40;                       // аяны давталтын урт, секунд (lab-aya.mp3)
const pref = { sfx: true, music: true };
try { Object.assign(pref, JSON.parse(localStorage.getItem(SKEY)) || {}); } catch (e) { /* хадгалах сан хаалттай */ }
const save = () => { try { localStorage.setItem(SKEY, JSON.stringify(pref)); } catch (e) { /* алгасна */ } };

let ctx = null, sfxBus = null, musicBus = null, noiseBuf = null;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    const comp = ctx.createDynamicsCompressor();
    comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(comp);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(comp);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
function noise(c) {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
// Нэг аялгуу: давтамж f (f2 руу гулсаж болно), дуусах хүртэл бөхнө.
function tone({ f = 440, f2 = 0, type = 'sine', t = 0, dur = 0.15, vol = 0.15, a = 0.004 }) {
  if (!pref.sfx) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + t, o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(sfxBus);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
// Шуугиан (шүүлтүүртэй): шүргэх, гулсах, салхи.
function burst({ t = 0, dur = 0.2, vol = 0.12, freq = 1200, f2 = 0, q = 1, type = 'bandpass' }) {
  if (!pref.sfx) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + t, s = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise(c);
  flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(freq, t0);
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(flt); flt.connect(g); g.connect(sfxBus);
  s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.03);
}

// Сонсголын туршилт. Дахин дарахад хоёр дуу давхардахгүй.
let sample;
function hush() {
  if (!sample) return;
  const { o, g } = sample, t = ctx.currentTime;
  if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(t);
  else g.gain.cancelScheduledValues(t);
  g.gain.setTargetAtTime(0, t, 0.003);
  o.stop(t + 0.02);
  sample = null;
}
function listen(f, pan = 0, kind = -1) {
  hush();
  if (!pref.sfx) return 'Дууны эффект унтраалттай байна.';
  if (!(f >= 80 && f <= 12000)) return 'Энэ дууг утас, компьютерийн чанга яригч гаргаж чадахгүй.';
  const c = ac();
  if (!c || f >= c.sampleRate / 2) return 'Энэ төхөөрөмжид дуу гарахгүй байна.';
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = kind === 2 ? 'triangle' : 'sine';
  o.frequency.setValueAtTime(f, t);
  if (kind === 1 || kind === 2) {
    o.frequency.linearRampToValueAtTime(f * (kind === 1 ? 1.6 : 1.15), t + 0.25);
    o.frequency.linearRampToValueAtTime(f, t + 0.44);
  }
  const a = g.gain;
  a.value = 0;
  a.setValueAtTime(0, t);
  a.linearRampToValueAtTime(0.032, t + 0.08);
  if (kind === 0) a.exponentialRampToValueAtTime(0.001, t + 0.72);
  else a.setValueAtTime(0.032, t + 0.72);
  a.linearRampToValueAtTime(0, t + 0.8);
  o.connect(g);
  if (kind >= 0 && c.createStereoPanner) {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    g.connect(p); p.connect(sfxBus);
  } else g.connect(sfxBus);
  sample = { o, g };
  o.onended = () => { if (sample?.o === o) sample = null; };
  o.start(t); o.stop(t + 0.8);
  return '';
}

export const sfx = {
  listen, hush,
  click: () => tone({ f: 1250, f2: 900, type: 'triangle', dur: 0.045, vol: 0.06 }),
  ok: () => { tone({ f: 784, type: 'triangle', dur: 0.16, vol: 0.14 }); tone({ f: 1175, t: 0.09, type: 'triangle', dur: 0.3, vol: 0.13 }); },
  bad: () => tone({ f: 260, f2: 190, type: 'triangle', dur: 0.26, vol: 0.16 }),
  star: () => [1047, 1319, 1568, 2093].forEach((f, i) => tone({ f, t: i * 0.075, dur: 0.4, vol: 0.09 })),
  fanfare: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone({ f, t: i * 0.11, dur: 0.22, vol: 0.11, type: 'triangle' }));
    [523, 659, 784].forEach(f => tone({ f, t: 0.48, dur: 0.9, vol: 0.07, type: 'triangle' }));
  },
  pop: () => tone({ f: 520, f2: 1100, dur: 0.09, vol: 0.12 }),
  whoosh: () => burst({ dur: 0.38, vol: 0.16, freq: 500, f2: 2600, q: 0.8 }),
  thud: () => { tone({ f: 140, f2: 55, dur: 0.2, vol: 0.26 }); burst({ dur: 0.07, vol: 0.12, freq: 350, q: 0.7, type: 'lowpass' }); },
  tick: () => tone({ f: 1800, dur: 0.025, vol: 0.035, type: 'square' }),
  switch: () => { burst({ dur: 0.03, vol: 0.22, freq: 3200, q: 3 }); tone({ f: 2200, dur: 0.035, vol: 0.05, type: 'square' }); },
  glass: () => { tone({ f: 2637, dur: 1.1, vol: 0.07 }); tone({ f: 3951, t: 0.005, dur: 0.8, vol: 0.045 }); tone({ f: 5274, t: 0.01, dur: 0.5, vol: 0.025 }); },
  paper: () => burst({ dur: 0.18, vol: 0.1, freq: 3500, q: 0.6, type: 'highpass' }),
  cloth: () => burst({ dur: 0.25, vol: 0.08, freq: 1400, q: 0.5 }),
  knock: () => { tone({ f: 420, f2: 300, dur: 0.09, vol: 0.16, type: 'triangle' }); tone({ f: 420, f2: 300, t: 0.13, dur: 0.09, vol: 0.13, type: 'triangle' }); },
  metal: () => [880, 1320, 2190].forEach((f, i) => tone({ f, dur: 0.6 - i * 0.15, vol: 0.05 })),
  beep: (p = 0.5) => tone({ f: 500 + 900 * p, dur: 0.09, vol: 0.07 }),
};

// Тасралтгүй гулсах/шүргэх чимээ: set(хүч 0–0.3, давтамж, Q), stop().
export function scraper() {
  let s = null, flt = null, g = null;
  return {
    set(level, freq = 1500, q = 0.8) {
      if (!pref.sfx) { this.stop(); return; }
      const c = ac(); if (!c) return;
      if (!s) {
        s = c.createBufferSource(); s.buffer = noise(c); s.loop = true;
        flt = c.createBiquadFilter(); flt.type = 'bandpass';
        g = c.createGain(); g.gain.value = 0;
        s.connect(flt); flt.connect(g); g.connect(sfxBus); s.start();
      }
      const now = c.currentTime;
      flt.frequency.setTargetAtTime(freq, now, 0.05);
      flt.Q.setTargetAtTime(q, now, 0.05);
      g.gain.setTargetAtTime(Math.max(0, Math.min(0.3, level)), now, 0.04);
    },
    stop() {
      if (!s) return;
      try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); s.stop(ctx.currentTime + 0.2); } catch (e) { /* аль хэдийн зогссон */ }
      s = flt = g = null;
    },
  };
}

// ── ая: сэдэв бүр өөрийн аятай (нүүр — лаборатори, физик, биологи, хими), хуудас солиход зөөлөн солигдоно ──
const TRACKS = { lab: 'assets/music/lab-aya.mp3', fizik: 'assets/music/fizik-aya.mp3', biologi: 'assets/music/biologi-aya.mp3', himi: 'assets/music/himi-aya.mp3', matematik: 'assets/music/matematik-aya.mp3' };
const bufs = {}, loads = {};
let want = 'lab', playing = null;            // playing = { name, src, gain }
function loadTrack(c, name) {
  if (bufs[name]) return Promise.resolve(bufs[name]);
  if (!loads[name]) loads[name] = fetch(TRACKS[name]).then(r => r.arrayBuffer())
    .then(b => new Promise((res, rej) => c.decodeAudioData(b, res, rej))).then(buf => (bufs[name] = buf));
  return loads[name];
}
// mp3-ийн эхэнд кодлогч чимээгүй хэсэг нэмдэг — давталт тасрахгүйн тулд жинхэнэ эхлэлийг олно.
function firstSound(buf) {
  const d = buf.getChannelData(0), n = Math.min(d.length, buf.sampleRate);
  for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 1e-4) return i / buf.sampleRate;
  return 0;
}
function fadeOut(p, sec = 1) {
  if (!p) return;
  try { p.gain.gain.cancelScheduledValues(ctx.currentTime); p.gain.gain.setTargetAtTime(0, ctx.currentTime, sec / 3); p.src.stop(ctx.currentTime + sec + 0.3); } catch (e) { /* зогссон */ }
}
async function play() {
  const c = ac(); if (!c) return;
  const name = want;
  if (playing && playing.name === name) return;
  try {
    const buf = await loadTrack(c, name);
    if (!pref.music || want !== name || (playing && playing.name === name)) return;
    fadeOut(playing);
    const s = c.createBufferSource(), g = c.createGain(), off = firstSound(buf);
    s.buffer = buf; s.loop = true; s.loopStart = off; s.loopEnd = Math.min(buf.duration, off + LOOP);
    g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(1, c.currentTime + 1.2);
    s.connect(g); g.connect(musicBus); s.start(c.currentTime + 0.05, off);
    musicBus.gain.setTargetAtTime(0.3, c.currentTime, 0.2);
    playing = { name, src: s, gain: g };
  } catch (e) { console.warn('Ая ачаалсангүй', e); }
}
export function setMusic(on) {
  pref.music = on; save();
  if (on) { play(); return; }
  fadeOut(playing, 1.2); playing = null;
}
// Хуудас солигдоход дуудна: 'lab' | 'fizik' | 'himi'.
export function setTrack(name) {
  if (!TRACKS[name]) name = 'lab';
  want = name;
  if (pref.music && ctx && ctx.state !== 'closed' && unlocked) play();
}
export function setSfx(on) { pref.sfx = on; if (!on) hush(); save(); }
export const prefs = () => ({ ...pref });

// Утсан дээр хуудас нуугдахад дууг түр зогсооно.
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
});
// Хөтөч эхний товшилтоос өмнө дуу тоглуулахыг хориглодог — ая асаалттай бол эхний товшилтоор эхэлнэ.
let unlocked = false;
window.addEventListener('pointerdown', () => { unlocked = true; if (pref.music) play(); }, { once: true });
window.addEventListener('keydown', () => { unlocked = true; if (pref.music) play(); }, { once: true });
