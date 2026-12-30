// Биологи · Бүлэг 2 · Микроскопын бүтэц, үүрэг, амьтан ургамлын эс (сурах бичиг, х. 62).
// 3D лаборатори: (1) 🔬 Микроскоп — хэсэг бүрийг үүргээр нь олно. (2) 👁️ Харах — сонгины хальс, хацрын эсийг 40×, 100×, 400×-аар үзэж, шургаар тодруулна.
// (3) 🧫 Эс — ургамлын ба амьтны эсийг зүсэж, аль бүтэц хаана байдгийг ялгана. Бэлдэцийн зургийг томруулалт бүрд шинээр, вектороор зурдаг тул ойртоход ч тод.
import { THREE, makeStage, h, slider, bench, pedestal } from './kit.js';
import { std, glow, glassy, put, V, rng, mesh, box, cyl, ball, lathe, tube, quiet, label, flyer, tabsUI, gridUI, askUI, tableUI, showEl } from './parts.js';

const PARTS = [
  { k: 'eye', name: 'Окуляр', job: 'Нүдээрээ хардаг дээд шил', q: 'Аль хэсгээр нь НҮДЭЭРЭЭ хардаг вэ?', at: [0.72, 2.06, 0.5], sh: 'нүдээр харах, томруулах' },
  { k: 'obj', name: 'Объектив', job: 'Дээжид ойр байрлах, хамгийн их томруулдаг шил', q: 'Дээжид хамгийн ОЙР байрлаж, томруулдаг шил аль нь вэ?', at: [-0.62, 1.2, 0.35], sh: 'дээжийг томруулах' },
  { k: 'stage', name: 'Тавцан', job: 'Бэлдэцийг тавьж хавчдаг хавтан', q: 'Бэлдэцийг (дээжийг) аль хэсэг дээр ТАВИХ вэ?', at: [-0.88, 0.86, 0.2], sh: 'бэлдэц тавих' },
  { k: 'light', name: 'Гэрлийн эх үүсвэр', job: 'Дээжийг доороос нь гэрэлтүүлнэ', q: 'Дээжийг доороос нь юу ГЭРЭЛТҮҮЛДЭГ вэ?', at: [-0.82, 0.32, 0.45], sh: 'доороос гэрэлтүүлэх' },
  { k: 'knob', name: 'Тохируулах шураг', job: 'Тавцанг дээш доош хөдөлгөж дүрсийг тод болгоно', q: 'Дүрс бүрхэг байвал юуг ЭРГҮҮЛЖ тод болгох вэ?', at: [0.98, 0.52, -0.5], sh: 'дүрсийг тод болгох' },
  { k: 'arm', name: 'Бариул', job: 'Микроскопыг зөөхдөө барьдаг хэсэг', q: 'Микроскопыг зөөхдөө аль хэсгээс нь БАРИХ вэ?', at: [0.62, 1.5, -0.75], sh: 'зөөхдөө барих' },
];
const SLIDES = {
  onion: { name: 'Сонгины хальс', icon: '🧅', a: 'plant', ok: 'Ургамлын эс: тоосго шиг эгнэсэн, зузаан ханатай.' },
  cheek: { name: 'Хацрын эс', icon: '👄', a: 'animal', ok: 'Амьтны (хүний) эс: ханагүй, жигд бус дугуй хэлбэртэй.' },
};
const LENS = { 4: { f: 2, s: 0.4, w: 46 }, 10: { f: -3, s: 0.6, w: 18.4 }, 40: { f: 5, s: 0.85, w: 4.6 } };      // тод болох байрлал, мэдрэмж, харагдах өргөн
const ORG = [
  { k: 'wall', name: 'Эсийн хана', a: 'p', ok: 'Хатуу хана ургамлын эсийг хэлбэртэй нь барьдаг. Ургамал араг ясгүй ч эгц зогсдог шалтгаан.', no: 'Аль эс нь тоосго шиг өнцөгтэй, хатуу харагдаж байна вэ?' },
  { k: 'memb', name: 'Эсийн бүрхүүл', a: 'b', ok: 'Нимгэн бүрхүүл (мембран) юуг оруулж, юуг гаргахыг хянадаг. Бүх эсэд бий.', no: 'Хоёр эсийг хоёуланг нь ямар нэг юм хүрээлж байна уу?' },
  { k: 'cyto', name: 'Цитоплазм', a: 'b', ok: 'Эсийн доторх өтгөн шингэн. Дотор нь бүх үйл явц явагдана.', no: 'Эсийн дотор хоосон уу, дүүрэн үү? Нөгөөд нь?' },
  { k: 'nuc', name: 'Бөөм', a: 'b', ok: 'Бөөм эсийг удирдаж, удамшлын мэдээллийг хадгалдаг.', no: 'Нил ягаан бөмбөлөг хоёр эсийн алинд нь байна вэ?' },
  { k: 'vac', name: 'Том вакуоль', a: 'p', ok: 'Ургамлын эсийн том вакуоль ус, шим хадгалж, эсийг дүүрэн чинэрүү байлгадаг.', no: 'Эсийн ихэнхийг эзэлсэн том усан хөөс алинд нь байна вэ?' },
  { k: 'chl', name: 'Хлоропласт', a: 'p', ok: 'Ногоон хлоропласт дотор нарны гэрлээр хоол бэлтгэдэг. Амьтан хоолоо идэж авдаг тул хэрэггүй.', no: 'Аль нь нарны гэрлээр хоолоо өөрөө бэлтгэдэг вэ?' },
];
const VIEWS = {
  wide: { mic: [[2.25, 1.95, 3.95], [0, 1.2, 0]], eye: [[0, 1.24, 4.05], [0, 1.19, 0]], cell: [[0, 1.75, 4.6], [0, 0.98, 0]] },
  narrow: { mic: [[2.45, 2.25, 4.45], [0.06, 1.42, 0]], eye: [[0, 1.4, 4.5], [0, 1.37, 0]], cell: [[0, 2.05, 5.7], [0, 1.4, 0]] },
};

// ── Бэлдэцийн зураг ──
function drawSlide(kind, wUnits) {
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), k = S / wUnits, X = v => S / 2 + v * k, fine = wUnits < 8, mid = wUnits < 20, H = wUnits / 2 + 3;
  const seedOf = (i, j) => { let q = Math.imul(i + 700, 374761393) + Math.imul(j + 700, 668265263); q = Math.imul(q ^ (q >>> 13), 1274126177); return rng(((q ^ (q >>> 16)) >>> 1) % 2147483000 + 1); };
  if (kind === 'onion') {
    c.fillStyle = '#f3e7c6'; c.fillRect(0, 0, S, S); const W = 2.7, HH = 0.92;
    for (let j = Math.floor(-H / HH) - 1; j <= H / HH + 1; j++) for (let i = Math.floor(-H / W) - 2; i <= H / W + 2; i++) {
      const jit = (a, b) => { const q = seedOf(a, b); q(); return (q() - 0.5) * 0.55; }, x0 = i * W + (j % 2 ? W / 2 : 0) + jit(i, j) - 1.0, x1 = (i + 1) * W + (j % 2 ? W / 2 : 0) + jit(i + 1, j) - 1.0, y0 = j * HH - 0.42 + 0.05 * Math.sin(i * 2 + j), y1 = y0 + HH, r = seedOf(i, j); r();
      const p = () => { c.beginPath(); c.moveTo(X(x0 + 0.24), X(y0)); c.lineTo(X(x1 - 0.24), X(y0)); c.quadraticCurveTo(X(x1 - 0.04), X(y0 + 0.06), X(x1 + 0.03), X((y0 + y1) / 2)); c.quadraticCurveTo(X(x1 - 0.04), X(y1 - 0.06), X(x1 - 0.24), X(y1)); c.lineTo(X(x0 + 0.24), X(y1)); c.quadraticCurveTo(X(x0 + 0.04), X(y1 - 0.06), X(x0 + 0.03), X((y0 + y1) / 2)); c.quadraticCurveTo(X(x0 + 0.04), X(y0 + 0.06), X(x0 + 0.24), X(y0)); c.closePath(); };
      p(); const g = c.createLinearGradient(0, X(y0), 0, X(y1)); g.addColorStop(0, '#e6c98e'); g.addColorStop(0.3, '#f6e8bf'); g.addColorStop(0.7, '#f8edca'); g.addColorStop(1, '#e2c284'); c.fillStyle = g; c.fill();
      if (mid) { c.save(); p(); c.clip(); c.fillStyle = 'rgba(150,100,40,.33)'; for (let n = 0; n < (fine ? 130 : 26); n++) { const t = r(), e = r() < 0.72 ? (r() < 0.5 ? y0 + 0.05 + 0.1 * r() : y1 - 0.05 - 0.1 * r()) : y0 + HH * r(); c.beginPath(); c.arc(X(x0 + (x1 - x0) * t), X(e), (0.008 + 0.014 * r()) * k, 0, 7); c.fill(); } if (fine) { c.strokeStyle = 'rgba(170,120,60,.25)'; c.lineWidth = 0.02 * k; for (let n = 0; n < 3; n++) { c.beginPath(); c.moveTo(X(x0), X(y0 + HH * r())); c.quadraticCurveTo(X((x0 + x1) / 2), X(y0 + HH * r()), X(x1), X(y0 + HH * r())); c.stroke(); } } c.restore(); }
      const nx = x0 + (x1 - x0) * (0.3 + 0.4 * r()), ny = (y0 + y1) / 2 + (r() - 0.5) * 0.34; const ng = c.createRadialGradient(X(nx - 0.04), X(ny - 0.04), 0.01 * k, X(nx), X(ny), 0.19 * k); ng.addColorStop(0, '#c98236'); ng.addColorStop(1, '#8d4c1c'); c.fillStyle = ng; c.beginPath(); c.ellipse(X(nx), X(ny), 0.19 * k, 0.145 * k, 0.2, 0, 7); c.fill(); if (fine) { c.fillStyle = '#5a2b0e'; for (const q of [-0.06, 0.05]) { c.beginPath(); c.arc(X(nx + q), X(ny + q * 0.4), 0.035 * k, 0, 7); c.fill(); } }
      p(); c.strokeStyle = '#8a5a2a'; c.lineWidth = 0.085 * k; c.stroke(); if (mid) { p(); c.strokeStyle = '#e9cf98'; c.lineWidth = 0.026 * k; c.stroke(); }
    }
  } else {
    c.fillStyle = '#e9f1f8'; c.fillRect(0, 0, S, S); const G = 3.1;
    for (let j = Math.floor(-H / G) - 1; j <= H / G + 1; j++) for (let i = Math.floor(-H / G) - 1; i <= H / G + 1; i++) {
      const r = seedOf(i * 3 + 1, j * 5 + 2); r(); const here = !i && !j; if (!here && r() < 0.3) continue; const cx = here ? 0 : i * G + (j % 2) * 1.3 + (r() - 0.5) * 2.1, cy = here ? 0.05 : j * G + (r() - 0.5) * 2.1, R = 1.05 + 0.4 * r(), n = 11, P = []; for (let q = 0; q < n; q++) { const a = (q / n) * 6.283 + r() * 0.3, l = R * (0.8 + 0.34 * r()); P.push([cx + Math.cos(a) * l, cy + Math.sin(a) * l * 0.86]); }
      const p = () => { c.beginPath(); for (let q = 0; q < n; q++) { const a = P[q], b = P[(q + 1) % n]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!q) { const z = P[n - 1]; c.moveTo(X((z[0] + a[0]) / 2), X((z[1] + a[1]) / 2)); } c.quadraticCurveTo(X(a[0]), X(a[1]), X(mx), X(my)); } c.closePath(); };
      p(); const g = c.createRadialGradient(X(cx), X(cy), 0.1 * k, X(cx), X(cy), R * 1.1 * k); g.addColorStop(0, 'rgba(128,172,222,.62)'); g.addColorStop(1, 'rgba(160,196,232,.42)'); c.fillStyle = g; c.fill();
      if (mid) { c.save(); p(); c.clip(); for (let q = 0; q < (fine ? 260 : 45); q++) { c.fillStyle = r() < 0.6 ? 'rgba(66,110,180,.3)' : 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(X(cx + (r() - 0.5) * 2.4 * R), X(cy + (r() - 0.5) * 2.2 * R), (0.008 + 0.018 * r()) * k, 0, 7); c.fill(); } c.strokeStyle = 'rgba(80,120,180,.35)'; c.lineWidth = 0.02 * k; for (let q = 0; q < 3; q++) { const a = r() * 6.28; c.beginPath(); c.moveTo(X(cx + Math.cos(a) * R), X(cy + Math.sin(a) * R)); c.quadraticCurveTo(X(cx + (r() - 0.5) * 0.8), X(cy + (r() - 0.5) * 0.8), X(cx + Math.cos(a + 2) * R), X(cy + Math.sin(a + 2) * R)); c.stroke(); } c.restore(); }
      p(); c.strokeStyle = 'rgba(58,98,165,.85)'; c.lineWidth = 0.03 * k; c.stroke(); const nx = cx + (r() - 0.5) * 0.3, ny = cy + (r() - 0.5) * 0.3, ng = c.createRadialGradient(X(nx - 0.05), X(ny - 0.05), 0.02 * k, X(nx), X(ny), 0.27 * k); ng.addColorStop(0, '#5a63c8'); ng.addColorStop(1, '#27307f'); c.fillStyle = ng; c.beginPath(); c.ellipse(X(nx), X(ny), 0.27 * k, 0.22 * k, r() * 3, 0, 7); c.fill(); if (fine) { c.fillStyle = '#141a55'; c.beginPath(); c.arc(X(nx + 0.05), X(ny), 0.055 * k, 0, 7); c.fill(); }
    }
    if (mid) { const r = rng(8); c.fillStyle = '#2b3a80'; for (let q = 0; q < (fine ? 40 : 90); q++) { const x = r() * S, y = r() * S, a = r() * 3; c.beginPath(); c.ellipse(x, y, 0.05 * k, 0.017 * k, a, 0, 7); c.fill(); } }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; return t;
}

// ── Микроскоп ──
function microscope() {
  const g = new THREE.Group(), P = {}, white = std(0xeef1f5, { roughness: 0.28, metalness: 0.05 }), dark = std(0x23283a, { roughness: 0.42, metalness: 0.35 }), brass = std(0xd3a64c, { metalness: 0.92, roughness: 0.26 }), chrome = std(0xd5dce6, { metalness: 0.95, roughness: 0.18 });
  const part = k => { const q = new THREE.Group(); q.userData.k = k; g.add(q); P[k] = q; return q; };
  const slab = (w, d, H, r, mat) => { const s = new THREE.Shape(), a = -w / 2, b = -d / 2; s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.absarc(a + w - r, b + r, r, -Math.PI / 2, 0); s.lineTo(a + w, b + d - r); s.absarc(a + w - r, b + d - r, r, 0, Math.PI / 2); s.lineTo(a + r, b + d); s.absarc(a + r, b + d - r, r, Math.PI / 2, Math.PI); s.lineTo(a, b + r); s.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5); const e = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 12 }); e.rotateX(-Math.PI / 2); return new THREE.Mesh(e, mat); };
  const base = slab(0.92, 1.25, 0.1, 0.2, white); g.add(put(base, 0, 0.02, -0.08), put(slab(0.96, 1.29, 0.02, 0.21, dark), 0, 0.0, -0.08));
  const arm = part('arm'), sh = new THREE.Shape(); sh.moveTo(-0.46, 0.12); sh.bezierCurveTo(-0.62, 0.6, -0.72, 1.1, -0.42, 1.52); sh.lineTo(0.12, 1.62); sh.lineTo(0.12, 1.38); sh.bezierCurveTo(-0.3, 1.34, -0.42, 1.05, -0.32, 0.72); sh.lineTo(-0.2, 0.12); sh.closePath();
  const ag = new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 24 }); ag.translate(0, 0, -0.1); ag.rotateY(-Math.PI / 2); arm.add(new THREE.Mesh(ag, white));      // дүрсийн x → z
  const st = part('stage'); st.add(put(slab(0.86, 0.72, 0.04, 0.05, dark), 0, 0.8, 0.12), box(0.3, 0.1, 0.26, dark, 0, 0.75, -0.3)); for (const x of [-0.27, 0.27]) { const c = tube([[x, 0.86, -0.14], [x * 0.95, 0.885, 0], [x * 0.72, 0.872, 0.16]], 0.013, chrome, 16, 8); st.add(c, cyl(0.025, 0.025, 0.04, chrome, x, 0.87, -0.14, 16)); }
  const slide = new THREE.Group(); st.add(put(slide, 0, 0.866, 0.12)); slide.add(box(0.56, 0.012, 0.19, glassy(0xe6f6ff, 0.45)), box(0.17, 0.006, 0.17, glassy(0xf4fbff, 0.6), 0, 0.01, 0)); const smear = cyl(0.05, 0.05, 0.004, std(0xd98b3a, { transparent: true, opacity: 0.8 }), 0, 0.009, 0, 24); slide.add(smear);
  const li = part('light'); li.add(cyl(0.2, 0.24, 0.13, dark, 0, 0.2, 0.12), cyl(0.15, 0.15, 0.02, chrome, 0, 0.275, 0.12)); const bulb = cyl(0.125, 0.125, 0.012, glow(0xfff3c4), 0, 0.287, 0.12); li.add(bulb); const cond = cyl(0.1, 0.13, 0.16, chrome, 0, 0.66, 0.12); g.add(cond, cyl(0.135, 0.135, 0.025, dark, 0, 0.62, 0.12));
  const beam = mesh(new THREE.CylinderGeometry(0.035, 0.12, 0.92, 28, 1, true), glow(0xfff0b8, { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0, 0.75, 0.12); quiet(beam); g.add(beam);
  const ob = part('obj'); ob.add(cyl(0.17, 0.17, 0.05, chrome, 0, 1.36, 0.12), cyl(0.19, 0.15, 0.07, dark, 0, 1.31, 0.12)); const turret = new THREE.Group(); turret.position.set(0, 1.29, 0.12); ob.add(turret); [[0, 0.33, 0x3f8cff], [2.094, 0.24, 0xffc93c], [4.189, 0.18, 0xff5a4a]].forEach(([a, l, c]) => { const q = new THREE.Group(), t = new THREE.Group(); t.rotation.x = a ? 0.55 : 0; q.rotation.y = a; q.add(t); t.position.z = a ? 0.1 : 0; t.add(cyl(0.056, 0.056, l * 0.6, chrome, 0, -l * 0.3, 0), cyl(0.056, 0.03, l * 0.35, chrome, 0, -l * 0.77, 0), cyl(0.0575, 0.0575, 0.018, glow(c), 0, -l * 0.42, 0), cyl(0.02, 0.02, 0.01, std(0x9fd0ff, { roughness: 0.05 }), 0, -l * 0.95, 0)); turret.add(q); });
  const body = cyl(0.15, 0.16, 0.24, white, 0, 1.5, 0.12); g.add(body); const ey = part('eye'), tb = new THREE.Group(); tb.position.set(0, 1.6, 0.14); tb.rotation.x = 0.72; ey.add(tb); tb.add(cyl(0.1, 0.115, 0.42, white, 0, 0.2, 0), cyl(0.088, 0.088, 0.16, dark, 0, 0.48, 0), cyl(0.105, 0.092, 0.07, dark, 0, 0.58, 0), cyl(0.09, 0.09, 0.02, brass, 0, 0.41, 0), cyl(0.066, 0.066, 0.012, std(0x8fc4ff, { roughness: 0.03, metalness: 0.4, emissive: 0x3f7fd0, emissiveIntensity: 0.5 }), 0, 0.615, 0));
  const kn = part('knob'), wheels = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.19, 0.5, -0.4); const a = cyl(0.13, 0.13, 0.09, dark, 0, 0, 0, 40), b = cyl(0.075, 0.075, 0.09, chrome, s * 0.08, 0, 0, 32); for (const m of [a, b]) m.rotation.z = Math.PI / 2; w.add(a, b); for (let i = 0; i < 18; i++) { const t = (i / 18) * 6.283; w.add(box(0.092, 0.012, 0.012, std(0x3a4158), 0, Math.cos(t) * 0.131, Math.sin(t) * 0.131)); } kn.add(w); wheels.push(w); }
  return { g, P, turret, wheels, stage: st, bulb, beam, smear };
}

// ── Эсийн загвар ──
function cells() {
  const g = new THREE.Group(), O = {}, tick = [], r = rng(17), rect = (w, H, q) => { const s = new THREE.Shape(), a = -w / 2, b = -H / 2; s.moveTo(a + q, b); s.lineTo(a + w - q, b); s.absarc(a + w - q, b + q, q, -Math.PI / 2, 0); s.lineTo(a + w, b + H - q); s.absarc(a + w - q, b + H - q, q, 0, Math.PI / 2); s.lineTo(a + q, b + H); s.absarc(a + q, b + H - q, q, Math.PI / 2, Math.PI); s.lineTo(a, b + q); s.absarc(a + q, b + q, q, Math.PI, Math.PI * 1.5); return s; };
  const reg = (k, ...m) => m.forEach(o => { o.userData.k = k; (O[k] = O[k] || []).push(o); }), ring = (w, H, q, t, d, mat) => { const s = rect(w, H, q); s.holes.push(new THREE.Path(rect(w - 2 * t, H - 2 * t, Math.max(0.03, q - t)).getPoints(16))); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 16 }), mat); };
  const nucleus = () => { const q = new THREE.Group(); q.add(ball(0.19, std(0x8a55d8, { roughness: 0.3 }), 0, 0, 0), ball(0.075, std(0x4d2596), 0.06, 0.05, 0.145)); const pr = std(0xb58cf0); for (let i = 0; i < 26; i++) { const y = 1 - (2 * (i + 0.5)) / 26, a = i * 2.4, e = Math.sqrt(1 - y * y); q.add(ball(0.012, pr, Math.cos(a) * e * 0.19, y * 0.19, Math.sin(a) * e * 0.19)); } return q; };
  const mito = () => { const q = new THREE.Group(), m = ball(0.06, std(0xff8a4a, { roughness: 0.4 }), 0, 0, 0); m.scale.set(1.7, 0.85, 0.85); q.add(m); for (let i = -2; i <= 2; i++) { const t = mesh(new THREE.TorusGeometry(0.05 * Math.sqrt(1 - (i / 3.4) ** 2), 0.006, 6, 20), std(0xc8501c), i * 0.032, 0, 0); t.rotation.y = Math.PI / 2; q.add(t); } return q; };
  // ургамлын эс
  const A = put(new THREE.Group(), -1.06, 1.0, 0); g.add(A); const wall = ring(1.62, 1.42, 0.16, 0.095, 0.5, std(0x5fa83f, { roughness: 0.55 })), back = mesh(new THREE.ShapeGeometry(rect(1.58, 1.38, 0.15), 16), std(0x79bf55, { roughness: 0.7 }), 0, 0, -0.27); wall.position.z = -0.27; reg('wall', wall, back); const mb = ring(1.41, 1.21, 0.12, 0.028, 0.44, std(0xffe08a, { roughness: 0.4 })); mb.position.z = -0.25; reg('memb', mb); const cy = mesh(new THREE.ExtrudeGeometry(rect(1.34, 1.14, 0.1), { depth: 0.3, bevelEnabled: false, curveSegments: 14 }), std(0xc9efa8, { transparent: true, opacity: 0.5, roughness: 0.2, depthWrite: false }), 0, 0, -0.24); reg('cyto', cy); A.add(back, wall, mb, cy);
  const vac = ball(0.4, std(0x6cc4ff, { transparent: true, opacity: 0.62, roughness: 0.05, depthWrite: false }), 0.08, -0.02, 0.02); vac.scale.set(1.12, 0.98, 0.62); reg('vac', vac); const n1 = put(nucleus(), -0.47, 0.3, 0.06); reg('nuc', n1); A.add(vac, n1);
  const chl = []; for (let i = 0; i < 12; i++) { const q = new THREE.Group(), m = ball(0.085, std(0x2f9a35, { roughness: 0.4 }), 0, 0, 0); m.scale.set(1.35, 0.8, 0.7); q.add(m); for (let j = -1; j <= 1; j++) q.add(put(cyl(0.032, 0.032, 0.016, std(0x7fe05c), j * 0.055, 0, 0.055, 14), j * 0.055, 0, 0.056)); reg('chl', q); A.add(q); chl.push({ q, u: i / 12 }); }
  const path = u => { const a = u * 6.283, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c) / 0.575, Math.abs(s) / 0.475, 0.0001), e = 1 / Math.hypot(c / 0.62, s / 0.52), m = k * 0.45 + e * 0.55; return [c * m, s * m, a]; };
  tick.push(t => chl.forEach((o, i) => { const [x, y, a] = path(o.u + t * 0.012), nx = x + 0.47, ny = y - 0.3, l = Math.hypot(nx, ny), push = l < 0.3 ? (0.3 - l) * 0.9 : 0; o.q.position.set(x + (nx / (l || 1)) * push, y + (ny / (l || 1)) * push, 0.1 + 0.03 * Math.sin(t * 0.7 + i)); o.q.rotation.z = a + Math.PI / 2; }));
  // амьтны эс
  const B = put(new THREE.Group(), 1.06, 1.0, 0); g.add(B); const blob = (R, a) => R * (1 + 0.07 * Math.sin(a * 3 + 0.6) + 0.045 * Math.sin(a * 5 + 2)), shell = (k, d0, mat) => { const pos = [], idx = [], nu = 72, nv = 16; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = (i / nu) * 6.283, f = (j / nv) * (Math.PI / 2), R = blob(k, a); pos.push(Math.cos(a) * R * Math.cos(f), Math.sin(a) * R * 0.86 * Math.cos(f), d0 - Math.sin(f) * 0.42); if (i < nu && j < nv) { const e = j * (nu + 1) + i; idx.push(e, e + 1, e + nu + 1, e + 1, e + nu + 2, e + nu + 1); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return new THREE.Mesh(q, mat); };
  const s1 = shell(0.8, 0.12, std(0xff9fb0, { roughness: 0.45, side: THREE.DoubleSide })), rimP = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283, R = blob(0.8, a); rimP.push(V(Math.cos(a) * R, Math.sin(a) * R * 0.86, 0.12)); } const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimP, true), 120, 0.032, 12, true), std(0xff7f95, { roughness: 0.35 })); reg('memb', s1, rim);
  const cs = new THREE.Shape(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.283, R = blob(0.77, a); cs[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R * 0.86); } const cb = mesh(new THREE.ShapeGeometry(cs, 8), std(0xffd9c4, { transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0.03); reg('cyto', cb); const n2 = put(nucleus(), -0.06, 0.05, 0.08); n2.scale.setScalar(1.2); reg('nuc', n2); B.add(s1, rim, cb, n2); for (const [x, y, s] of [[0.42, -0.3, 0.055], [-0.46, -0.22, 0.045], [0.35, 0.36, 0.04]]) B.add(ball(s, glassy(0x9ad6ff, 0.75), x, y, 0.1));
  const ms = [[B, 0.44, 0.08, 0.5], [B, -0.45, 0.2, -0.7], [B, 0.1, -0.42, 0.1], [B, -0.24, 0.44, 0.4], [B, -0.3, -0.42, 1.0], [A, 0.5, 0.42, 0.2], [A, -0.52, -0.4, 0.9]].map(([p, x, y, a]) => { const m = put(mito(), x, y, 0.1); m.rotation.z = a; p.add(m); return { m, x, y, a }; }); tick.push(t => ms.forEach((o, i) => { o.m.position.x = o.x + 0.02 * Math.sin(t * 0.6 + i); o.m.position.y = o.y + 0.02 * Math.cos(t * 0.5 + i * 2); o.m.rotation.z = o.a + 0.15 * Math.sin(t * 0.4 + i); }));
  return { g, O, tick, A, B };
}

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'], S = makeStage(stage, { pos: VIEW.mic[0], target: VIEW.mic[1], minDist: 2, maxDist: 9, bg: 0x123c46, fov: 38 }), { scene } = S, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches, fly = flyer(S, reduced);
  scene.fog = null; const G1 = new THREE.Group(), G2 = new THREE.Group(), G3 = new THREE.Group(), table = put(bench(6.6, 4.4, { r: 0.3, base: '#1b4d58' }), 0, -0.2, -0.2); scene.add(table, G1, G2, G3);
  G1.add(put(pedestal(1.15, { h: 0.14, base: '#1f6a66', glow: 0x7dffd6 }), 0, -0.07, 0)); const MS = microscope(), labs = {}; MS.g.scale.setScalar(1.02); G1.add(MS.g); for (const p of PARTS) { const l = label(512).write(p.name, '#d8fff0', window.innerWidth < 700 ? 0.23 : 0.17); l.position.set(...p.at); l.visible = false; G1.add(l); labs[p.k] = l; }
  // харах цонх
  const TX = {}, tex = (s, o) => TX[s + o] || (TX[s + o] = drawSlide(s, LENS[o].w)), vm = new THREE.ShaderMaterial({ uniforms: { m: { value: tex('onion', 4) }, b: { value: 5 }, l: { value: 1 }, o: { value: new THREE.Vector2() }, z: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D m; uniform float b, l, z; uniform vec2 o; void main(){ vec2 q = (u - .5) * z + .5 + o; float r = length(u - .5) * 2.; vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, d = sqrt(float(i) / 12.) * b * .0042; c += texture2D(m, q + d * vec2(cos(a), sin(a)), b * .62).rgb; w += 1.; } c /= w; c *= l * (1.04 - .42 * pow(r, 3.)); c = mix(c, vec3(.004), smoothstep(.985, 1., r)); gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
    }` });
  vm.fragmentShader = vm.fragmentShader.replace(' #include <colorspace_fragment>', '\n#include <colorspace_fragment>'); const eyeV = mesh(new THREE.CircleGeometry(1.0, 96), vm, 0, 1.08, 0); eyeV.userData.k = 'view'; const rubber = std(0x12161f, { roughness: 0.6 }); G2.add(eyeV, mesh(new THREE.TorusGeometry(1.05, 0.085, 20, 110), rubber, 0, 1.08, 0.02), mesh(new THREE.TorusGeometry(1.155, 0.03, 12, 110), std(0xd3a64c, { metalness: 0.9, roughness: 0.25 }), 0, 1.08, -0.02)); { const c = mesh(new THREE.CylinderGeometry(1.14, 1.3, 0.7, 72, 1, true), rubber, 0, 1.08, -0.38); c.rotation.x = Math.PI / 2; G2.add(c); }
  const pointer = box(0.62, 0.008, 0.004, glow(0x1a1a1a), 0.72, 1.08, 0.01); G2.add(pointer);
  const CE = cells(); G3.add(CE.g, label(320).write('Ургамлын эс', '#c9ffb0', 0.2).translateX(-1.06).translateY(0.12).translateZ(0.5), label(320).write('Амьтны эс', '#ffd0d8', 0.2).translateX(1.06).translateY(0.12).translateZ(0.5));

  // ── төлөв ──
  let mode = 'mic', task = 0, sl = 'onion', ob = 4, foc = 0, blur = 5, clock = 0, sel = 'wall', msg = '', msgV = '', msgC = '', cheer = false, big2 = '', turn = 0; const found = {}, sharp = {}, named = {}, sorted = {};
  const chip = h('div', { class: 'stage-chip' }), big = h('div', { class: 'stage-big' }, h('small'), h('b')); overlay.append(chip, big); const say = t => { if (chip.textContent !== t) chip.textContent = t; }, setBig = (a, b) => { if (a + b !== big2) { big2 = a + b; big.firstChild.textContent = a; big.lastChild.textContent = b; } };
  const tabs = h('div', { class: 'seg-tabs', style: 'grid-template-columns:1.5fr 1.1fr .8fr', role: 'tablist', 'aria-label': 'Туршилтын горим' }), pG = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Микроскопын хэсэг' }), sG = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Бэлдэц' }), oG = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Объектив' }), cG = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Эсийн бүтэц' }), ask = h('div', { class: 'classify' }), tbl = h('div', { class: 'disc' });
  const fS = slider({ label: 'Тохируулах шураг', min: -10, max: 10, step: 1, value: foc, fmtv: v => (v > 0 ? `+${v}` : String(v).replace('-', '−')), onInput: v => { foc = v; sfx.tick(); look(); } });
  const off = () => Math.abs(foc - LENS[ob].f), done = () => { if (!cheer && named.onion && named.cheek && ORG.every(o => sorted[o.k])) { cheer = true; completeLab(); } };
  function part(k) {
    if (task >= PARTS.length) { say(`${PARTS.find(p => p.k === k).name}: ${PARTS.find(p => p.k === k).job.toLowerCase()}.`); return; } const p = PARTS.find(x => x.k === k), want = PARTS[task];
    if (k === want.k) { found[k] = true; labs[k].visible = true; task++; sfx.ok(); msg = `✓ ${p.name}: ${p.job.toLowerCase()}.`; say(task < 6 ? PARTS[task].q : '🎉 Бүгдийг оллоо! Одоо «👁️ Харах» горимыг нээ.'); if (task === 6) sfx.star(); } else { sfx.bad(); msg = `✗ Энэ бол ${p.name.toLowerCase()}: ${p.job.toLowerCase()}. Дахин ол.`; } draw();
  }
  function look() { vm.uniforms.m.value = tex(sl, ob); const d = off(); if (d === 0) { if (!sharp[sl + ob]) { sharp[sl + ob] = true; sfx.ok(); } say(ob === 40 ? (named[sl] ? `${SLIDES[sl].icon} ${SLIDES[sl].ok}` : 'Маш тод! Хэлбэр, хилийг нь ажиглаад доор хариул.') : ob === 10 ? 'Тод боллоо! Одоо 40× объектив сонгож ойрт.' : 'Тод боллоо! Дараагийн объективоо сонго.'); } else say(d > 6 ? 'Юу ч ялгарахгүй байна. Шургийг эргүүл.' : d > 2 ? 'Арай бүрхэг. Үргэлжлүүлэн эргүүл.' : 'Бараг тод боллоо, ялимгүй л дутуу.'); draw(); }
  function draw() {
    tabsUI(tabs, [['mic', '🔬 Микроскоп', 'бүтэц'], ['eye', '👁️ Харах', '400 дахин'], ['cell', '🧫 Эс', 'хоёр эс']], mode, k => { mode = k; sfx.whoosh(); show(); });
    if (mode === 'mic') {
      gridUI(pG, PARTS.map(p => ({ k: p.k, t: `${found[p.k] ? '✓ ' : ''}${p.name}` })), '', part); setBig('Олсон', `${task}/6`); if (task < 6) askUI(ask, PARTS[task].q, [], { msg }); else askUI(ask, 'Бүх хэсгийг оллоо!', [], { msg });
      tableUI(tbl, [`Хэсэг (${task}/6)`, 'Үүрэг'], PARTS.map(p => ({ cells: [found[p.k] ? p.name : '?', found[p.k] ? p.sh : '?'] })), 'Загвар дээр шууд дарж эсвэл товчоор хариулж болно.');
    } else if (mode === 'eye') {
      gridUI(sG, Object.entries(SLIDES).map(([k, s]) => ({ k, t: `${named[k] ? '✓ ' : ''}${s.icon} ${s.name}` })), sl, k => { sl = k; msgV = ''; sfx.glass(); look(); }); gridUI(oG, [4, 10, 40].map(o => ({ k: o, t: `${o}× объектив`, css: { 4: '#ff5a4a', 10: '#ffc93c', 40: '#3f8cff' }[o] })), ob, k => { ob = k; sfx.metal(); turn = 1; look(); }); setBig('Томруулалт', `${ob * 10}×`);
      if (ob === 40 && off() === 0 || named[sl]) askUI(ask, `${SLIDES[sl].name}: энэ ямар эс вэ?`, [['plant', 'Ургамлын эс'], ['animal', 'Амьтны эс'], ['none', 'Эс биш']], { msg: msgV || (named[sl] ? `✓ ${SLIDES[sl].ok}` : ''), ok: named[sl] ? SLIDES[sl].a : '', on: k => { if (k === SLIDES[sl].a) { named[sl] = true; sfx.ok(); msgV = `✓ ${SLIDES[sl].ok}`; done(); } else { sfx.bad(); msgV = '✗ Хил нь зузаан, тоосго шиг эгнэсэн үү, эсвэл нимгэн, жигд бус уу?'; } draw(); } }); else showEl(ask, false);
      tableUI(tbl, ['Бэлдэц', '40×', '100×', '400×'], Object.entries(SLIDES).map(([k, s]) => ({ on: k === sl, cells: [s.name, ...[4, 10, 40].map(o => (sharp[k + o] ? '✓' : ''))] })), named.onion && named.cheek ? (cheer ? '🎉 Гайхалтай! Хоёр эсийг нүдээрээ ялгалаа.' : 'Хоёр эсийг ялгалаа. Одоо «🧫 Эс» горимд дотор нь ор.') : 'Томруулалт = окуляр (10×) × объектив. Эхлээд 4×-ээр хайж, дараа нь ойрт. Объектив солих бүрд дахин тодруул.');
    } else {
      const o = ORG.find(x => x.k === sel), n = ORG.filter(x => sorted[x.k]).length; gridUI(cG, ORG.map(x => ({ k: x.k, t: `${sorted[x.k] ? '✓ ' : ''}${x.name}` })), sel, k => { sel = k; msgC = ''; sfx.pop(); say(`${ORG.find(x => x.k === k).name}: гялалзаж байгаа хэсгийг ажигла.`); draw(); }); setBig('Ангилсан', `${n}/6`);
      askUI(ask, `${o.name} энэ хоёрын аль эсэд бий вэ?`, [['p', 'Ургамлынхад'], ['b', 'Хоёуланд нь'], ['a', 'Амьтныхад']], { msg: msgC || (sorted[sel] ? `✓ ${o.ok}` : ''), ok: sorted[sel] ? o.a : '', on: k => { if (k === o.a) { sorted[sel] = true; sfx.ok(); msgC = `✓ ${o.ok}`; done(); } else { sfx.bad(); msgC = `✗ ${o.no}`; } draw(); } });
      tableUI(tbl, [`Бүтэц (${n}/6)`, 'Ургамал', 'Амьтан'], ORG.map(x => ({ on: x.k === sel, cells: [x.name, sorted[x.k] ? '✓' : '?', sorted[x.k] ? (x.a === 'b' ? '✓' : '—') : '?'] })), n === 6 ? (cheer ? '🎉 Бүгдийг оллоо! Хана, том вакуоль, хлоропласт гурав ургамлын эсэд бий, амьтныхад байхгүй.' : '🎉 Зөв ангиллаа! Од авахын тулд «👁️ Харах» горимд хоёр бэлдэцийг 400×-аар үзэж таниарай.') : 'Бүтцээ сонгоод гялалзах хэсгийг хоёр эсээс хай.');
    }
  }
  function show() { G1.visible = mode === 'mic'; G2.visible = mode === 'eye'; G3.visible = mode === 'cell'; table.visible = mode !== 'eye'; showEl(pG, mode === 'mic'); showEl(sG, mode === 'eye'); showEl(oG, mode === 'eye'); showEl(fS, mode === 'eye'); showEl(cG, mode === 'cell'); fly.to(VIEW[mode]); if (mode === 'eye') look(); else { say(mode === 'mic' ? (task < 6 ? PARTS[task].q : 'Хэсэг дээр дарж үүргийг нь дахин хар.') : 'Хоёр эсийг зүсээд харуулж байна. Бүтцээ сонгоод хаана байгааг нь ол.'); draw(); } }
  panel.append(tabs, sG, oG, fS, cG, ask, pG, tbl); show();

  S.onPick(() => (mode === 'mic' ? Object.values(MS.P) : mode === 'eye' ? [eyeV] : [CE.g]), hit => { let o = hit.object; while (o && !o.userData.k && o.parent) o = o.parent; const k = o && o.userData.k; if (!k) return; if (mode === 'mic') part(k); else if (mode === 'cell') { sel = k; msgC = ''; sfx.pop(); say(`${ORG.find(x => x.k === k).name}: аль эсэд байгааг ол.`); draw(); } else say('Шургийг эргүүлж дүрсийг тодруул.'); });
  const base = new Map(); for (const k in CE.O) for (const o of CE.O[k]) o.traverse(m => { if (m.isMesh && !base.has(m.material)) base.set(m.material, { e: m.material.emissive.clone(), k }); });
  S.onTick(dt => {
    clock += dt; fly.tick(dt); const t = reduced ? 0 : clock;
    if (mode === 'mic') { MS.wheels.forEach(w => { w.rotation.x = 0.4 * Math.sin(t * 0.5); }); MS.stage.position.y = 0.012 * Math.sin(t * 0.5); MS.beam.material.opacity = 0.17 + 0.03 * Math.sin(t * 2); }
    else if (mode === 'eye') { blur += (off() * LENS[ob].s * 1.25 - blur) * Math.min(1, dt * 7); turn = Math.max(0, turn - dt * 1.6); const u = vm.uniforms; u.b.value = Math.min(7, blur); u.l.value = 1 - 0.85 * Math.sin(turn * Math.PI); u.o.value.set(0.006 * Math.sin(t * 0.5), 0.005 * Math.cos(t * 0.37)); }
    else { for (const f of CE.tick) f(t); const p = 0.5 + 0.5 * Math.sin(clock * 4); for (const [m, b] of base) { if (b.k === sel) m.emissive.copy(b.e).lerp(new THREE.Color(0xffffff), 0.12 + 0.2 * p); else m.emissive.copy(b.e); } }
  });
  return () => { for (const k in TX) TX[k].dispose(); S.dispose(); };
}

// ── Бодлогын туслахууд ──
const MP = [['Окуляр', 'Нүдээрээ хардаг шил'], ['Объектив', 'Дээжид ойр, томруулдаг шил'], ['Тавцан', 'Бэлдэц тавьдаг хэсэг'], ['Гэрлийн эх үүсвэр', 'Дээжийг доороос гэрэлтүүлдэг'], ['Тохируулах шураг', 'Дүрсийг тод болгодог'], ['Бариул', 'Зөөхдөө барьдаг хэсэг']];
const CO = [['Эсийн хана', 0], ['Хлоропласт', 0], ['Том вакуоль', 0], ['Бөөм', 1], ['Цитоплазм', 1], ['Эсийн бүрхүүл', 1]], WH = ['Ургамлын эсэд бий, амьтныхад байхгүй', 'Хоёуланд нь бий', 'Амьтны эсэд бий, ургамлынхад байхгүй'];
const STEPS = ['Микроскопыг тэгш ширээн дээр тавина', 'Гэрлийг асаана', 'Бэлдэцээ тавцан дээр тавьж хавчина', 'Хамгийн бага (4×) объективоор хайж олно', 'Шургаар дүрсийг тод болгоно', 'Их томруулалттай объективт шилжинэ'];
const some = (R, ans, pool, n = 3) => [ans, ...R.shuffle(pool.filter(x => x !== ans)).slice(0, n)];

export default {
  id: 'b-2-4',
  chapter: 'Бүлэг 2. Амьд биеийн бүтэц, амьдралын үйл ажиллагаа',
  title: 'Микроскопын бүтэц, үүрэг, амьтан ургамлын эс',
  intro: 'Залуу минь, чиний гарын хуруунд хэдэн тэрбум жижиг «өрөө» бий. Тэднийг эс гэдэг ч нүдээр харагдахгүй. Өнөөдөр микроскопоо танилцаад, сонгины хальс, хацрын эсээ 400 дахин томруулж хараад, эсийн дотор орж үзье!',
  goals: ['Микроскопын хэсгүүд, тэдгээрийн үүргийг нэрлэх', 'Томруулалтыг тооцож, дүрсийг тодруулж харах', 'Ургамал ба амьтны эсийн ижил, ялгаатай бүтцийг ялгах'],
  lab: {
    alt: 'Микроскопын 3D загвар, окуляраар харагдах сонгины хальс ба хацрын эс, зүсэж харуулсан ургамлын ба амьтны эсийн загвар',
    hint: '**🔬 Микроскоп:** хэсэг бүрийг үүргээр нь ол. **👁️ Харах:** хоёр бэлдэцийг 40× объективоор тодруулж, ямар эс болохыг тань. **🧫 Эс:** зургаан бүтэц аль эсэд байдгийг ол. Сүүлийн хоёрыг бүрэн хийвэл од авна!',
    mount,
  },
  concepts: [
    { icon: '🔬', title: 'Микроскоп', text: 'Нүдэнд харагдахгүй жижиг биетийг **томруулж** харуулдаг багаж. Гэрэл доороос дээжийг нэвтэрч, **объектив**, дараа нь **окуляр**аар дамжин нүдэнд хүрнэ.' },
    { icon: '✖️', title: 'Томруулалт', text: '**Нийт томруулалт = окуляр × объектив.** Окуляр 10×, объектив 40× бол 10 × 40 = **400 дахин**. Эхлээд хамгийн багаас нь эхэлж хайна.' },
    { icon: '🧱', title: 'Эс', text: 'Бүх амьд бие **эсээс** тогтоно. Эс бол амьд биеийн хамгийн жижиг амьд хэсэг: шим тэжээл авч, өсөж, хуваагдан олширдог.' },
    { icon: '🟣', title: 'Хоёуланд нь байдаг', text: '**Бөөм** эсийг удирдана. **Цитоплазм** дотор үйл явц явагдана. **Бүрхүүл** орох гарахыг хянана. Ургамал, амьтны **ихэнх** эсэд энэ гурав бий.' },
    { icon: '🌿', title: 'Амьтныхаас ялгаатай нь', text: 'Ургамлын эсэд үүнээс гадна: хатуу **эсийн хана**, ус хадгалдаг **том вакуоль**. Навч шиг ногоон хэсгийнх нь эсэд нарны гэрлээр хоол бэлтгэдэг **хлоропласт** ч бий.' },
    { icon: '🧅', title: 'Бэлдэц хийх нь', text: 'Сонгины дотор талын **нимгэн хальсыг** хуулж шилэн дээр тавиад, иод дусааж будна. Будвал бөөм **тодорно**. Хацрын эсийг цэвэр чихний хөвөнгөөр зөөлөн арчиж авдаг.' },
  ],
  facts: [
    { label: 'Анхны эс', text: '1665 онд **Роберт Хук** үйсний нимгэн зүсмэлийг микроскопоор хараад жижиг өрөөнүүд үзэж, тэднийг **«cell»** (өрөө) гэж нэрлэжээ. Монголоор бид «эс» гэдэг.', note: 'Түүний харсан нь үхсэн эсийн хоосон хана байсан.' },
    { label: 'Сонгинд хлоропласт байхгүй', text: 'Сонгины хальс ургамлын эс мөртлөө **хлоропластгүй**. Газар доор, харанхуйд ургадаг тул гэрлээр хоол бэлтгэх шаардлагагүй. Ногоон навчийг нь харвал хлоропласт тод үзэгдэнэ.', note: 'Тиймээс амьтны эсээс ялгах хамгийн найдвартай шинж бол хана. Хана мөөг, бактерид ч бий.' },
    { label: 'Чи хэдэн эстэй вэ?', text: 'Хүний биед ойролцоогоор **30 их наяд** (30 000 000 000 000) эс бий. Ихэнх нь цусны улаан эс, тэдэнд бөөм байдаггүй. Арьсны эс чинь бараг сар тутам шинэчлэгддэг.', note: 'Хамгийн том эс: тэмээн хяруулын өндөгний шар.' },
  ],
  examples: [
    { title: 'Нийт томруулалтыг ол', steps: ['**Өгөгдсөн:** окуляр 15×, объектив 40×.', '**Олох:** нийт томруулалт.', '**Санаа:** хоёр шил дараалан томруулдаг тул үржүүлнэ.', '**Бодох:** 15 × 40 = 600.', '**Хариу:** **600 дахин** томруулна.'] },
    { title: 'Эсийн жинхэнэ хэмжээ', steps: ['**Өгөгдсөн:** 400× томруулалтад сонгины эсийн урт 80 мм харагдав.', '**Олох:** жинхэнэ урт.', '**Санаа:** харагдах хэмжээг томруулалтад хуваана. 1 мм = 1000 мкм (микрометр).', '**Бодох:** 80 ÷ 400 = 0,2 мм = 200 мкм.', '**Хариу:** **200 мкм**, өөрөөр хэлбэл миллиметрийн тавны нэг.'] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Ямар үүрэгтэй вэ?', gen: R => { const [n, a] = R.pick(MP); return { type: 'choice', q: `Микроскопын **${n.toLowerCase()}** ямар үүрэгтэй вэ?`, choices: some(R, a, MP.map(x => x[1])), answer: a, hints: ['Гэрэл доороос дээш явах замыг төсөөл.', 'Дээрээс доош: окуляр, объектив, тавцан, гэрэл.'], solution: [`${n}: ${a.toLowerCase()}.`] }; } },
      { key: 'e2', title: 'Аль хэсэг вэ?', gen: R => { const [n, a] = R.pick(MP); return { type: 'choice', q: `**${a}** гэж аль хэсгийг хэлэх вэ?`, choices: some(R, n, MP.map(x => x[0])), answer: n, hints: ['Лабад энэ хэсгийг хаанаас олсноо сана.', 'Нүдэнд ойр нь окуляр, дээжид ойр нь объектив.'], solution: [`${a}: ${n.toLowerCase()}.`] }; } },
      { key: 'e3', title: 'Аль эсэд байдаг вэ?', gen: R => { const [n, i] = R.pick(CO); return { type: 'choice', q: `Ургамал, амьтны эсийг харьцуулъя. **${n}** хаана нь бий вэ?`, choices: WH, answer: WH[i], hints: ['Ургамал хатуу, ногоон, хоолоо өөрөө бэлтгэдэг.', 'Амьтны эсэд байхгүй гурав: хана, том вакуоль, хлоропласт.'], solution: [`${n}: ${WH[i].toLowerCase()}.`] }; } },
    ],
    mid: [
      { key: 'm1', title: 'Нийт томруулалт', gen: R => { const a = R.pick([5, 8, 10, 12, 15, 20]), b = R.pick([4, 10, 20, 40, 60, 100]); return { type: 'num', unit: 'дахин', answer: a * b, q: `Окуляр **${a}×**, объектив **${b}×**. Нийт хэд дахин томруулах вэ?`, hints: ['Нэмэх биш, үржүүлнэ.', `${a} × ${b} = ?`], solution: [`${a} × ${b} = ${a * b} дахин.`] }; } },
      { key: 'm2', title: 'Объективыг ол', gen: R => { const a = R.pick([5, 10, 15, 20]), b = R.pick([4, 10, 20, 40, 60]); return { type: 'num', unit: '×', answer: b, q: `**${a * b}** дахин томруулах хэрэгтэй. Окуляр **${a}×** бол ямар объектив сонгох вэ?`, hints: ['Нийт = окуляр × объектив.', `${a * b} ÷ ${a} = ?`], solution: [`${a * b} ÷ ${a} = ${b}×.`] }; } },
      { key: 'm3', title: 'Дараагийн алхам', gen: R => { const i = R.int(0, 4), a = STEPS[i + 1]; return { type: 'choice', q: `**${STEPS[i]}.** Үүний **яг дараа** юу хийх вэ?`, choices: some(R, a, STEPS.filter((_, j) => j !== i)), answer: a, hints: ['Гэрэлгүйгээр юу ч харагдахгүй.', 'Үргэлж бага томруулалтаас их рүү явна.'], solution: [`Дараалал: ${STEPS.map((s, j) => `${j + 1}) ${s.toLowerCase()}`).join('; ')}.`] }; } },
    ],
    hard: [
      { key: 'h1', title: 'Жинхэнэ хэмжээ', gen: R => { const m = R.pick([40, 100, 400]), s = R.pick(m === 40 ? [100, 150, 200, 250] : m === 100 ? [20, 50, 80, 100, 200] : [10, 20, 50, 100, 200]), mm = (s * m) / 1000; return { type: 'num', unit: 'мкм', answer: s, q: `**${m}×** томруулалтад эс **${String(mm).replace('.', ',')} мм** урт харагдав. Жинхэнэ урт нь хэдэн мкм вэ? (1 мм = 1000 мкм)`, hints: [`Эхлээд мкм болго: ${String(mm).replace('.', ',')} × 1000 = ${mm * 1000}.`, `${mm * 1000} ÷ ${m} = ?`], solution: [`${mm * 1000} ÷ ${m} = ${s} мкм.`] }; } },
      { key: 'h2', title: 'Харааны талбай', gen: R => { const n = R.pick([4, 5, 8, 10, 20]), s = R.pick([50, 100, 200, 250]), w = (n * s) / 1000; return { type: 'num', unit: 'мкм', answer: s, q: `Микроскопоор **${String(w).replace('.', ',')} мм** өргөн талбай харагдав. Түүний голоор **${n}** ижил эс эгнэсэн байна. Нэг эс хэдэн мкм урт вэ?`, hints: [`${String(w).replace('.', ',')} мм = ${w * 1000} мкм.`, `${w * 1000} ÷ ${n} = ?`], solution: [`${w * 1000} ÷ ${n} = ${s} мкм.`] }; } },
      { key: 'h3', title: 'Нууц эс', gen: R => { const it = R.pick([{ q: 'Зузаан ханатай, дотроо олон ногоон биетэй, том вакуольтой эс харагдав.', a: 'Навчны эс' }, { q: 'Зузаан ханатай, эгнэсэн, гэхдээ ногоон биегүй эс харагдав. Ургамал газар доор ургадаг.', a: 'Сонгины хальсны эс' }, { q: 'Ханагүй, жигд бус хэлбэртэй, голдоо бөөмтэй хавтгай эс харагдав.', a: 'Хацрын эс' }, { q: 'Зөвхөн хоосон хана үлдсэн, дотор нь юу ч алга. Хук 1665 онд үүнийг харжээ.', a: 'Үйсний үхсэн эс' }]); return { type: 'choice', q: `${it.q} Энэ юу вэ?`, choices: ['Навчны эс', 'Сонгины хальсны эс', 'Хацрын эс', 'Үйсний үхсэн эс'], answer: it.a, hints: ['Эхлээд хана байна уу гэдгийг шалга.', 'Ногоон биетэй бол хлоропласттай, гэрэлд ургадаг хэсэг.'], solution: [`Хариу: ${it.a.toLowerCase()}.`] }; } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Микроскопын аль хэсэг дээр бэлдэцээ тавьдаг вэ?', choices: ['Тавцан', 'Окуляр', 'Бариул', 'Объектив'], answer: 'Тавцан', explain: 'Бэлдэцийг тавцан дээр тавьж хавчаад, доороос нь гэрэлтүүлнэ.' },
    { type: 'num', q: 'Окуляр 10×, объектив 40× бол хэд дахин томруулах вэ?', answer: 400, unit: 'дахин', explain: '10 × 40 = 400.' },
    { type: 'choice', q: 'Аль нь ургамлын эсэд бий, харин амьтны эсэд **байхгүй** вэ?', choices: ['Эсийн хана', 'Бөөм', 'Цитоплазм', 'Эсийн бүрхүүл'], answer: 'Эсийн хана', explain: 'Хана, том вакуоль, хлоропласт нь ургамлын эсийн онцлог.' },
    { type: 'choice', q: 'Бөөм ямар үүрэгтэй вэ?', choices: ['Эсийг удирдаж, удамшлын мэдээлэл хадгална', 'Хоол бэлтгэнэ', 'Ус хадгална', 'Эсийг хатуу болгоно'], answer: 'Эсийг удирдаж, удамшлын мэдээлэл хадгална', explain: 'Бөөм эсийн үйл ажиллагааг удирдах төв юм.' },
    { type: 'choice', q: 'Дүрс бүрхэг байвал юу хийх вэ?', choices: ['Тохируулах шургийг эргүүлнэ', 'Гэрлийг унтраана', 'Микроскопыг сэгсэрнэ', 'Бэлдэцийг авна'], answer: 'Тохируулах шургийг эргүүлнэ', explain: 'Шураг дээж ба объективын хоорондох зайг өөрчилж, дүрсийг тод болгодог.' },
  ],
  summary: ['Микроскоп: **окуляр, объектив, тавцан, гэрэл, тохируулах шураг, бариул**.', '**Нийт томруулалт = окуляр × объектив.**', 'Бүх амьд бие **эсээс** тогтоно.', 'Ургамал, амьтны ихэнх эсэд: **бөөм, цитоплазм, бүрхүүл**.', 'Ургамлын эсэд бий, амьтныхад байхгүй: **хана, том вакуоль**, ногоон хэсэгт нь **хлоропласт**.'],
  links: [],
  glossary: [['Микроскоп', 'Маш жижиг биетийг томруулж харуулдаг багаж.'], ['Окуляр', 'Нүдэнд ойр байрлах томруулдаг шил.'], ['Объектив', 'Дээжид ойр байрлах томруулдаг шил.'], ['Бэлдэц', 'Харахаар шилэн дээр бэлтгэсэн нимгэн дээж.'], ['Эс', 'Амьд биеийн хамгийн жижиг амьд хэсэг.'], ['Бөөм', 'Эсийг удирдаж, удамшлын мэдээлэл хадгалдаг хэсэг.'], ['Цитоплазм', 'Эсийг дүүргэсэн өтгөн шингэн.'], ['Вакуоль', 'Ус, шим хадгалдаг хөөс. Ургамлын эсэд том.'], ['Хлоропласт', 'Нарны гэрлээр хоол бэлтгэдэг ногоон хэсэг.'], ['Микрометр (мкм)', 'Миллиметрийн мянганы нэг.']],
};
