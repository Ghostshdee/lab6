// Физик · Бүлэг 1 · Энерги ба хөдөлгөөн (сурах бичиг, х. 7).
// 3D лаборатори: (1) 🛹 Тэшүүрийн налуу — туулай хагас хоолойд гулсана. Байрлалын (цэнхэр), хөдөлгөөний (улбар шар), дулааны (улаан)
//   энергийг шилэн хоолойд амьдаар харуулна; замын гэрлэн цэгүүд тухайн газрын хурдаар өнгөө олно.
// (2) 📦 Түлхэх — налуугаас өнхөрсөн бөмбөлөг хайрцгийг түлхэнэ: өндөр ба масс энергид хэрхэн нөлөөлөхийг хэмжинэ.
// Хөдөлгөөнийг жинхэнэ тоогоор тооцно (g = 10 Н/кг, гурван энергийн нийлбэр үргэлж тэнцүү).
import { THREE, makeStage, h, slider, button, bench, canvasTexture } from './kit.js';
import { rabbit, halo } from './bio3d.js';
import { release } from './sculpt.js';

const G = 10, FLAT = 0.55, RAD = 2.6, TOP = 2.2, HALF = 0.75;      // хүндийн хүч, тэгш ёроолын хагас, нумын радиус, ирмэгийн өндөр, налуугийн хагас өргөн
const SMAX = FLAT + RAD * Math.acos(1 - TOP / RAD);
const COL = { p: '#3f8cff', k: '#ff9a1f', q: '#ff3f3f' };
const KINDS = [['p', 'Байрлал', '#a9ccff'], ['k', 'Хөдөлгөөн', '#ffd29a'], ['q', 'Дулаан', '#ffaaa6']];
const GROUND = [
  { k: 'ice', name: 'Гөлгөр', css: '#bfe8ff', mu: 0 },
  { k: 'wood', name: 'Мод', css: '#c98a4b', mu: 0.03 },
  { k: 'rug', name: 'Хивс', css: '#b8323f', mu: 0.12 },
];
const cm = v => String(v).replace('.', ',');
// Замын s (ёроолын голоос хэмжсэн урт, м) → байрлал, налуугийн өнцөг
function at(s) {
  const a = Math.abs(s), g = Math.sign(s) || 1;
  if (a <= FLAT) return { x: s, y: 0, phi: 0 };
  const f = (a - FLAT) / RAD;
  return { x: g * (FLAT + RAD * Math.sin(f)), y: RAD * (1 - Math.cos(f)), phi: g * f };
}
const sOf = y => FLAT + RAD * Math.acos(1 - y / RAD);              // өндрөөс замын урт
// Нэг алхам. Үрэлт нь даралтын хүчинд (жин + муруйн шахалт) пропорционал; маш удаан үед зөөлөн бууж ёроолд зогсоно.
function step(b, mu, dt) {
  const acc = (s, v) => {
    const { phi } = at(s), N = G * Math.cos(phi) + (phi ? (v * v) / RAD : 0);
    return -G * Math.sin(phi) - mu * N * Math.max(-1, Math.min(1, v / 0.12));
  };
  const v2 = b.v + acc(b.s, b.v) * dt * 0.5;
  b.s += v2 * dt;
  b.v = v2 + acc(b.s, v2) * dt * 0.5;
}
const VIEWS = {
  wide: { pos: [0.5, 2.35, 7.0], target: [0, 1.02, 0] },
  narrow: { pos: [0.4, 2.9, 9.4], target: [0, 1.62, 0] },
};
// Хайрцагны туршилт: бөмбөлөг (m кг) 2 кг хайрцгийг мөргөөд хамт гулсана. Түлхэгдэх зам — м
const BOX = 0.42, BX = 0.1, BM = 2, MU2 = 5 / 12;
const push = (m, y) => (m * m * y) / ((m + BM) * MU2 * BM);

function label(w = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = 64;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.renderOrder = 10; sp.raycast = () => {};
  sp.write = (txt, color = '#ffffff', size = 0.26) => {
    const g = c.getContext('2d'); g.clearRect(0, 0, w, 64);
    g.font = 'bold 40px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(7,11,31,.92)'; g.strokeText(txt, w / 2, 34);
    g.fillStyle = color; g.fillText(txt, w / 2, 34); tex.needsUpdate = true;
    sp.scale.set((size * w) / 64, size, 1);
  };
  return sp;
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const put = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Фанер: дөрвөн хавтан, судал, боолт
function plywood() {
  return canvasTexture(512, 256, (g, w, H) => {
    const r = rng(5);
    for (let k = 0; k < 4; k++) {
      g.fillStyle = ['#d9a869', '#cf9a58', '#e0b277', '#c99250'][k]; g.fillRect((k * w) / 4, 0, w / 4, H);
      for (let i = 0; i < 46; i++) {
        g.strokeStyle = `rgba(110,62,20,${0.06 + r() * 0.16})`; g.lineWidth = 0.6 + r() * 1.8;
        const x = ((k + r()) * w) / 4, q = r() * 9; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + q, H * 0.3, x - q, H * 0.7, x + q * 0.4, H); g.stroke();
      }
      g.fillStyle = 'rgba(40,22,8,.65)'; g.fillRect((k * w) / 4, 0, 2.5, H);
      for (const y of [14, H - 14]) for (const x of [12, w / 4 - 10]) for (const [q, c, d] of [[3.2, '#6f6a66', 0], [1.2, '#d8d8d8', 1]]) { g.fillStyle = c; g.beginPath(); g.arc((k * w) / 4 + x - d, y - d, q, 0, 7); g.fill(); }
    }
  });
}
// Зам дагасан хуудас: s0…s1, z0…z1
function sheet(s0, s1, z0, z1, lift = 0, n = 90) {
  const pos = [], uv = [], nor = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n, p = at(s), nx = -Math.sin(p.phi), ny = Math.cos(p.phi);
    for (const z of [z0, z1]) { pos.push(p.x + nx * lift, p.y + ny * lift, z); nor.push(nx, ny, 0); uv.push((s - s0) / 2, z === z0 ? 0 : 1); }
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
// Налуугийн хажуугийн хана: замын муруйг дагасан өнгөт зурвастай
function wall(s0, s1) {
  const pts = []; for (let i = 0; i <= 60; i++) { const p = at(s0 + ((s1 - s0) * i) / 60); pts.push(new THREE.Vector2(p.x, p.y - 0.012)); }
  const a = pts[0], b = pts[60], shape = new THREE.Shape(), l = a.y > 1 ? -0.16 : 0, r = b.y > 1 ? 0.16 : 0;
  shape.moveTo(a.x + l, -0.06); shape.lineTo(a.x + l, a.y); pts.forEach(p => shape.lineTo(p.x, p.y)); shape.lineTo(b.x + r, b.y); shape.lineTo(b.x + r, -0.06); shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false, curveSegments: 4 });
  const X0 = -3.3, W = 6.6, Y0 = -0.1, HH = 2.5;
  const t = canvasTexture(1024, 388, (c, w, H) => {
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#27408f'); gr.addColorStop(1, '#141f4e'); c.fillStyle = gr; c.fillRect(0, 0, w, H);
    c.lineJoin = 'round';
    for (const [lw, col] of [[1.02, '#e23d4f'], [0.74, '#ff8a2b'], [0.46, '#ffd24a'], [0.2, '#fff4d6']]) {
      c.strokeStyle = col; c.lineWidth = (lw / W) * w; c.beginPath();
      for (let i = 0; i <= 80; i++) { const p = at(-SMAX + (SMAX * i) / 40); c.lineTo(((p.x - X0) / W) * w, H - ((p.y - Y0) / HH) * H); } c.stroke();
    }
  });
  t.repeat.set(1 / W, 1 / HH); t.offset.set(-X0 / W, -Y0 / HH);
  return new THREE.Mesh(g, std(0xffffff, { map: t, roughness: 0.5 }));
}
// Тэшүүр: хоёр үзүүр нь гэдийсэн тавцан, 4 дугуй
function skateboard() {
  const g = new THREE.Group(), s = new THREE.Shape(), L = 0.36, W = 0.12;
  s.moveTo(-L, -W); s.lineTo(L, -W); s.absarc(L, 0, W, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-L, W); s.absarc(-L, 0, W, Math.PI / 2, Math.PI * 1.5, false);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 14 });
  geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = Math.max(0, Math.abs(p.getX(i)) - 0.3); p.setY(i, p.getY(i) + 0.074 + q * q * 1.7); }
  geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, std(0x1ec7a6, { roughness: 0.35 })));
  const wheels = [], met = std(0xc9d2dd, { metalness: 0.9, roughness: 0.25 });
  for (const x of [-0.25, 0.25]) {
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 10), met); ax.rotation.x = Math.PI / 2; g.add(put(ax, x, 0.036, 0));
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), met), x, 0.056, 0));
    for (const z of [-0.09, 0.09]) {
      const box = new THREE.Group(), w = new THREE.Group(); box.rotation.x = Math.PI / 2; box.add(w);
      w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.036, 22), std(0xfff3d1, { roughness: 0.4 })));
      for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.0372, 0.009), std(0xe23d4f)); d.rotation.y = (k * Math.PI) / 3; w.add(d); }
      g.add(put(box, x, 0.036, z)); wheels.push(w);
    }
  }
  g.userData.wheels = wheels;
  return g;
}
// Тэшүүрчин туулай: хамгаалалтын малгай, салхинд хийсэх ороолттой. +z рүү харна
function rider(color) {
  const r = rabbit(), u = r.userData; u.busy = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.112, 36, 18, 0, Math.PI * 2, 0, 1.28), std(color, { roughness: 0.22, metalness: 0.05 }));
  cap.scale.set(0.98, 0.86, 1.12); cap.position.set(0, 0.032, -0.02); cap.rotation.x = -0.12; u.head.add(cap);
  const line = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.006, 8, 48), std(0xffffff, { roughness: 0.4 })); line.rotation.x = Math.PI / 2 - 0.12; line.scale.set(0.98, 1.12, 1); line.position.set(0, 0.058, -0.022); u.head.add(line);
  const m = std(color, { roughness: 0.9, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.03, 12, 40), m); ring.position.set(0, 0.395, 0.09); ring.rotation.x = Math.PI / 2 - 0.45; r.add(ring);
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.34, 1, 12), m); tail.geometry.translate(0, -0.17, 0); tail.position.set(0.05, 0.41, 0); r.add(tail);
  const base = tail.geometry.attributes.position.array.slice();
  // sp — хурд 0…1: чих, ороолт хойшоо хийснэ
  u.wind = (t, sp) => {
    u.live(t);
    u.ears.forEach((e, i) => { const q = e.userData.rest; e.rotation.set(q.x - 0.85 * sp + 0.05 * sp * Math.sin(t * 24 + i), q.y, q.z * (1 - 0.35 * sp)); });
    const p = tail.geometry.attributes.position, back = 0.25 + 1.15 * sp;
    for (let i = 0; i < p.count; i++) { const y = -base[i * 3 + 1]; p.setXYZ(i, base[i * 3], -y * Math.cos(back), -0.09 - y * Math.sin(back) - y * (0.05 + 0.18 * sp) * Math.sin(t * (6 + 12 * sp) - y * 16)); }
    p.needsUpdate = true; tail.geometry.computeVertexNormals();
  };
  return r;
}

// Оройн цэцэрлэг: зүлэг, уулсын гурван давхар дүрс, од, хоёр дэнлүү
function park(scene) {
  const grass = canvasTexture(256, 256, (g, w) => { g.fillStyle = '#16324a'; g.fillRect(0, 0, w, w); const r = rng(21); for (let i = 0; i < 5200; i++) { g.fillStyle = ['#1d4658', '#123048', '#245a5c', '#0f2740'][i % 4]; g.globalAlpha = 0.5; g.fillRect(r() * w, r() * w, 1.4, 4); } });
  grass.repeat.set(16, 16);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(19, 72), std(0xffffff, { map: grass, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(put(ground, 0, -0.142, 0)); ground.raycast = () => {};
  [[18.6, 5.2, '#2c3f86', '#7f97d8', 1], [17.6, 3.4, '#1f2f6c', '#4a62ab', 4], [16.6, 1.8, '#172455', '#2c4185', 8]].forEach(([R, H, lo, hi, q]) => {
    const n = 240, pos = [], col = [], idx = [], a = new THREE.Color(lo), b = new THREE.Color(hi), c = new THREE.Color();
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2, k = 0.18 + 0.5 * (1 - Math.abs(Math.sin(t * 3.5 + q))) + 0.24 * (1 - Math.abs(Math.sin(t * 8 + q * 2))) + 0.08 * (1 - Math.abs(Math.sin(t * 21 + q)));
      for (const y of [-0.2, H * k]) { pos.push(Math.cos(t) * R, y, Math.sin(t) * R); c.copy(a); if (y > 0) c.lerp(b, k); col.push(c.r, c.g, c.b); }
      if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.raycast = () => {}; scene.add(m);
  });
  const r = rng(77), pts = []; for (let i = 0; i < 320; i++) { const a = r() * 6.283, e = 0.16 + r() * 0.9; pts.push(new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)).multiplyScalar(40)); }
  scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: 0xdfe8ff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8, toneMapped: false })));
  const pole = std(0x3a4678, { metalness: 0.7, roughness: 0.35 });
  for (const x of [-3.85, 3.85]) {
    const g = new THREE.Group(); scene.add(put(g, x, -0.06, -1.75));
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 2.9, 14), pole), 0, 1.45, 0), put(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.1, 20), pole), 0, 0.05, 0), put(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.13, 24), pole), 0, 3.12, 0));
    g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), glow(0xffe2a6)), 0, 2.98, 0));
    const h = new THREE.Sprite(halo); h.scale.setScalar(1.5); h.raycast = () => {}; g.add(put(h, 0, 2.98, 0));
    const l = new THREE.PointLight(0xffc877, 9, 7, 1.6); g.add(put(l, 0, 2.7, 0.3));
  }
}

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'];
  const S = makeStage(stage, { pos: VIEW.pos, target: VIEW.target, minDist: 3.5, maxDist: 11, bg: 0x101a45, fov: 38 });
  const { scene } = S, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.fog = null;
  scene.add(put(bench(8.2, 4.4, { r: 0.3 }), 0, -0.1, 0)); park(scene);

  // ══ 1) ТЭШҮҮРИЙН НАЛУУ ══
  const G1 = new THREE.Group(), G2 = new THREE.Group(); scene.add(G1, G2);
  const deckMat = std(0xffffff, { map: plywood(), roughness: 0.5, side: THREE.DoubleSide });
  const steel = std(0xdfe6ee, { metalness: 1, roughness: 0.18 }), flags = [];
  G1.add(new THREE.Mesh(sheet(-SMAX, SMAX, HALF, -HALF), deckMat));
  for (const z of [-HALF - 0.05, HALF]) G1.add(put(wall(-SMAX, SMAX), 0, 0, z));
  for (const g of [-1, 1]) {   // ирмэгийн ган хоолой, тавцан, туг
    const e = at(g * SMAX), c = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, HALF * 2 + 0.12, 16), steel); c.rotation.x = Math.PI / 2; G1.add(put(c, e.x, e.y + 0.01, 0));
    G1.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, HALF * 2 + 0.1), deckMat), e.x + g * 0.085, e.y - 0.025, 0));
    G1.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.62, 10), steel), e.x + g * 0.11, e.y + 0.3, -HALF));
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2, 10, 1), std(g < 0 ? 0xffc93c : 0xff5a4a, { side: THREE.DoubleSide, roughness: 0.8 })); fl.geometry.translate(0.17, 0, 0);
    G1.add(put(fl, e.x + g * 0.11, e.y + 0.5, -HALF)); flags.push(fl);
  }
  // Гадаргуугийн бүрээс (мөс мэт гөлгөр / хивс)
  const rugTex = canvasTexture(256, 256, (g, w) => {
    g.fillStyle = '#a92a38'; g.fillRect(0, 0, w, w); g.strokeStyle = '#f0c667'; g.lineWidth = 5; g.strokeRect(-6, 14, w + 12, w - 28); g.strokeRect(-6, 30, w + 12, w - 60);
    const dia = (x, a, b) => { g.beginPath(); g.moveTo(x, 128 - b); g.lineTo(x + a, 128); g.lineTo(x, 128 + b); g.lineTo(x - a, 128); g.closePath(); };
    for (const x of [64, 192]) { dia(x, 50, 66); g.stroke(); g.fillStyle = '#20407e'; dia(x, 28, 38); g.fill(); }
    const r = rng(3); for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.13)' : 'rgba(255,220,180,.10)'; g.fillRect(r() * w, r() * w, 1.5, 3); }
  });
  const cover = {
    ice: new THREE.Mesh(sheet(-SMAX, SMAX, HALF - 0.03, -HALF + 0.03, 0.006), std(0xd8f3ff, { roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.55 })),
    rug: new THREE.Mesh(sheet(-SMAX, SMAX, HALF - 0.12, -HALF + 0.12, 0.012), std(0xffffff, { map: rugTex, roughness: 1 })),
  };
  G1.add(cover.ice, cover.rug);
  // Замын гэрлэн цэгүүд: туулай өнгөрөхөд тухайн газрын хурдаар өнгөө олно
  const NL = 84, leds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.021, 12, 8), glow(0xffffff), NL), D = new THREE.Object3D(), C = new THREE.Color();
  const dim = new THREE.Color('#31407f'), cSlow = new THREE.Color(COL.p), cFast = new THREE.Color(COL.k), ledI = s => Math.min(NL - 1, Math.max(0, Math.floor(((s + SMAX) / (2 * SMAX)) * NL)));
  for (let i = 0; i < NL; i++) { const p = at(-SMAX + (2 * SMAX * (i + 0.5)) / NL); D.position.set(p.x - Math.sin(p.phi) * 0.012, p.y + Math.cos(p.phi) * 0.012, HALF + 0.075); D.updateMatrix(); leds.setMatrixAt(i, D.matrix); }
  leds.raycast = () => {}; G1.add(leds);
  const clearLeds = () => { for (let i = 0; i < NL; i++) leds.setColorAt(i, dim); leds.instanceColor.needsUpdate = true; };
  // Эхэлсэн өндрийн шугам: туулай үүнээс дээш хэзээ ч гарахгүй
  const dash = new THREE.LineDashedMaterial({ color: 0x9fd0ff, dashSize: 0.09, gapSize: 0.06, transparent: true, opacity: 0.9 });
  const level = (x0, x1, z, g) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, 0, 0), new THREE.Vector3(x1, 0, 0)]), dash); l.computeLineDistances(); l.position.z = z; l.raycast = () => {}; g.add(l); return l; };
  const hLine = level(-3.3, 3.3, -HALF - 0.08, G1), hLab = label(192); G1.add(hLab);
  const pins = ['А', 'Б', 'В'].map(t => { const l = label(64); l.write(t, '#ffe27a', 0.34); G1.add(l); return l; });

  // Энергийн гурван шилэн хоолой
  const TH = 1.42, TY = 0.52, tubes = {}, rack = new THREE.Group(); G1.add(put(rack, 0, 0, -1.25));
  rack.add(put(new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.5, 0.42), std(0x26336b, { roughness: 0.4, metalness: 0.3 })), 0, 0.21, 0));
  const glass = std(0xcfe6ff, { transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  KINDS.forEach(([k, name, tint], i) => {
    const g = new THREE.Group(), c = new THREE.Color(COL[k]); rack.add(put(g, (i - 1) * 0.9, 0, 0));
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, TH, 40, 1, true), glass), 0, TY + TH / 2, 0));
    for (const y of [TY - 0.02, TY + TH + 0.02]) g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.07, 40), steel), 0, y, 0));
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 1, 36), std(COL[k], { emissive: c, emissiveIntensity: 0.55, roughness: 0.25 })); liq.userData.noShadow = true; g.add(liq);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.165, 36), glow(c.clone().lerp(new THREE.Color(0xffffff), 0.45))); cap.rotation.x = -Math.PI / 2; g.add(cap);
    const lab = label(320); lab.write(name, tint, 0.225); g.add(put(lab, 0, TY + TH + 0.24, 0));
    g.userData.k = k; tubes[k] = { g, set(v) { const y = Math.max(0.004, Math.min(1, v)) * TH; liq.scale.y = y; liq.position.y = TY + y / 2; cap.position.y = TY + y + 0.002; } };
  });

  // Тэшүүрчин, хурдны сум
  const skater = new THREE.Group(), board = skateboard(), riders = new THREE.Group(), r1 = rider(0xff5a3c); let r2 = null;
  riders.add(r1); skater.add(board, riders); skater.userData.k = 'rab'; G1.add(skater);
  const arrow = new THREE.Group(), aMat = glow(COL.k), aBar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 12), aMat), aTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 18), aMat);
  aBar.rotation.z = aTip.rotation.z = -Math.PI / 2; arrow.add(aBar, aTip); skater.add(arrow);
  // Үрэлтийн дулаан: дугуйны доороос гарах улаан оч
  const NP = 40, sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), glow(0xff5a3a, { transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }), NP);
  const sp = Array.from({ length: NP }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0 })); let spi = 0, due = 0;
  sparks.raycast = () => {}; sparks.frustumCulled = false; G1.add(sparks);

  // ══ 2) ТҮЛХЭХ ══
  G2.add(new THREE.Mesh(sheet(-SMAX, -FLAT, 0.42, -0.42, 0, 60), deckMat));
  G2.add(put(new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.02, 0.84), deckMat), -FLAT + 1.95, -0.01, 0));
  for (const z of [-0.47, 0.42]) G2.add(put(wall(-SMAX, -FLAT), 0, 0, z));
  { const e = at(-SMAX), c = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.94, 16), steel); c.rotation.x = Math.PI / 2; G2.add(put(c, e.x, e.y + 0.01, 0)); }
  const ruler = canvasTexture(2048, 192, (g, w, H) => {
    g.fillStyle = '#ffe9a8'; g.fillRect(0, 0, w, H); g.fillStyle = '#2a2140'; g.font = 'bold 104px Nunito, Arial, sans-serif'; g.textAlign = 'center';
    for (let c = 0; c <= 200; c += 5) { const x = 24 + (c / 200) * (w - 48), big = c % 50 === 0; g.fillRect(x - 2, 0, big ? 6 : 4, big ? 60 : c % 10 ? 22 : 38); if (big) g.fillText(String(c), Math.max(40, Math.min(w - 100, x)), 168); }
    g.font = 'bold 72px Nunito, Arial, sans-serif'; g.fillText('см', 270, 164);
  });
  { const y = std(0xe0c070), r = new THREE.Mesh(new THREE.BoxGeometry(2.048, 0.02, 0.27), [y, y, std(0xffffff, { map: ruler, roughness: 0.6 }), y, y, y]); r.rotation.x = 0.5; G2.add(put(r, BX + BOX + 1, 0.03, 0.62)); }
  const crateTex = canvasTexture(256, 256, (g, w) => {
    g.fillStyle = '#7a4a20'; g.fillRect(0, 0, w, w); const r = rng(9);
    for (let k = 0; k < 4; k++) { g.fillStyle = ['#c4854a', '#b87636', '#c98d52', '#ae6d30'][k]; g.fillRect(0, k * 64, w, 62); for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(80,42,12,${0.08 + r() * 0.16})`; g.fillRect(0, k * 64 + r() * 60, w, 1 + r() * 1.6); } }
    g.fillStyle = '#8d5526'; for (const a of [[0, 0, w, 30], [0, w - 30, w, 30], [0, 0, 30, w], [w - 30, 0, 30, w]]) g.fillRect(...a);
    g.save(); g.translate(w / 2, w / 2); g.rotate(-Math.PI / 4); g.fillRect(-150, -15, 300, 30); g.restore();
    g.fillStyle = '#e8d6b8'; for (const x of [15, w - 15]) for (const y of [15, w - 15]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(BOX, BOX, BOX), std(0xffffff, { map: crateTex, roughness: 0.75 })); crate.userData.k = 'crate'; G2.add(crate);
  const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(BOX, BOX, BOX)), new THREE.LineBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.6 })); ghost.raycast = () => {}; G2.add(put(ghost, BX + BOX / 2, BOX / 2, 0));
  const ball = new THREE.Group(); ball.userData.k = 'ball'; ball.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), std(0xc4ced9, { metalness: 0.72, roughness: 0.2 })));
  for (let k = 0; k < 2; k++) { const b = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 10, 64), std(0xff8a2b, { roughness: 0.4 })); b.rotation.y = (k * Math.PI) / 2; ball.add(b); }
  const ballLab = label(128), h2Line = level(-3.3, -0.2, -0.5, G2), h2Lab = label(192); G2.add(ball, ballLab, h2Lab);

  // ── төлөв ──
  let mode = 'ramp', H0 = 1, M = 2, gnd = 'ice', slow = false, run = false, E0 = 20, b = { s: -sOf(1), v: 0 }, passes = 0, face = 1, clock = 0;
  let H2 = 0.5, M2 = 1, run2 = null, cheer1 = false, cheer2 = false, ask1 = '', ask2 = '', lastMsg = '';
  const goal = { fast: false, twice: false, heat: false }, runs = {}, res = {}, mu = () => GROUND.find(x => x.k === gnd).mu, rad2 = () => 0.15 * Math.cbrt(M2);

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' }), big = h('div', { class: 'stage-big' }, h('small'), h('b'));
  overlay.append(chip, big);
  const say = t => { if (t !== lastMsg) { chip.textContent = t; lastMsg = t; } };
  const tabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Туршилтын горим' });
  const hS = slider({ label: 'Хөөрөх өндөр', min: 0.5, max: 2, step: 0.5, value: H0, unit: 'м', fmtv: cm, onInput: v => { H0 = v; sfx.tick(); reset(); say(`Туулайг ${cm(v)} м өндөрт гаргалаа. Байрлалын энерги ${E0} Ж болов.`); } });
  const mGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Тэшүүр дээрх масс' }), gGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Налуугийн гадаргуу' });
  const mBox = h('div', null, h('p', { class: 'muted small' }, 'Масс:'), mGrid), gBox = h('div', null, h('p', { class: 'muted small' }, 'Гадаргуу:'), gGrid);
  const goB = button('▶ Хөөргөх', () => (run ? stop() : go()), 'btn primary');
  const slowB = button('🐢 Удаан', () => { slow = !slow; sfx.click(); slowB.setAttribute('aria-pressed', String(slow)); slowB.textContent = slow ? '🐇 Хэвийн хурд' : '🐢 Удаан'; });
  const row = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, goB, slowB);
  const bars = h('div', { style: 'display:grid;gap:6px' }), bar = {};
  for (const [k, n] of KINDS) {
    const fill = h('i', { style: `display:block;height:100%;width:0;border-radius:8px;background:${COL[k]}` }), val = h('b', { style: 'text-align:right' }, '0 Ж');
    bars.append(h('div', { style: 'display:grid;grid-template-columns:108px 1fr 52px;gap:8px;align-items:center;font-size:.9rem' }, h('span', null, n), h('div', { style: 'height:14px;border-radius:8px;background:rgba(60,70,110,.16);overflow:hidden' }, fill), val));
    bar[k] = { fill, val };
  }
  const ask = h('div', { class: 'classify' }), tableBox = h('div', { class: 'disc' });
  const h2S = slider({ label: 'Налуугийн өндөр', min: 0.5, max: 1.5, step: 0.5, value: H2, unit: 'м', fmtv: cm, onInput: v => { H2 = v; sfx.tick(); reset2(); } });
  const bGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Бөмбөлгийн масс' }), bBox = h('div', null, h('p', { class: 'muted small' }, 'Төмөр бөмбөлөг:'), bGrid);
  const rollB = button('▶ Өнхрүүлэх', () => roll(), 'btn primary');

  const pick = (grid, items, cur, on) => grid.replaceChildren(...items.map(o => h('button', { class: 'mat' + (cur() === o.v ? ' on' : ''), type: 'button', 'aria-pressed': String(cur() === o.v),
    onclick: () => { if (cur() === o.v) return; on(o.v); pick(grid, items, cur, on); } }, o.css ? h('i', { style: `background:${o.css}` }) : null, o.t)));
  pick(mGrid, [{ v: 2, t: '🐇 Нэг туулай, 2 кг' }, { v: 4, t: '🐇🐇 Хоёр туулай, 4 кг' }], () => M, v => {
    M = v; sfx.pop(); if (v === 4 && !r2) { r2 = rider(0x2f7bff); riders.add(r2); }
    reset(); say(`Масс ${v} кг боллоо: ${cm(H0)} м өндөрт байрлалын энерги ${E0} Ж.`);
  });
  pick(gGrid, GROUND.map(g => ({ v: g.k, t: g.name, css: g.css })), () => gnd, v => {
    gnd = v; sfx.cloth(); reset();
    say(v === 'ice' ? 'Гөлгөр гадаргуу: үрэлт алга гэж тооцно.' : v === 'wood' ? 'Модон гадаргуу: үрэлт бага. Хөөргөөд улаан хоолойг ажигла.' : 'Хивс: үрэлт их. Туулай хаана зогсох бол?');
  });
  pick(bGrid, [{ v: 1, t: 'Жижиг, 1 кг' }, { v: 2, t: 'Том, 2 кг' }], () => M2, v => { M2 = v; sfx.metal(); reset2(); });

  function drawTabs() {
    tabs.replaceChildren(...[['ramp', '🛹 Тэшүүрийн налуу', 'энергийн хувирал'], ['push', '📦 Түлхэх', 'өндөр ба масс']].map(([k, t, sub]) =>
      h('button', { class: 'seg' + (mode === k ? ' on' : ''), role: 'tab', 'aria-selected': String(mode === k), type: 'button',
        onclick: () => { if (mode === k) return; mode = k; sfx.whoosh(); show(); } }, t, h('small', null, sub))));
  }
  const question = (q, opts, msg, on) => [h('p', { class: 'classify-q' }, q), h('div', { class: 'classify-row' }, ...opts.map(t => h('button', { class: 'choice', type: 'button', onclick: () => on(t) }, t))), msg ? h('p', { class: 'bad-line' }, msg) : null].filter(Boolean);
  function drawAsk() {
    const pair = Object.keys(runs).map(k => k.split('|').map(Number)).find(([m, y]) => runs[`${m}|${y * 2}`]);
    let kids = null;
    if (mode === 'ramp') {
      if (passes >= 2 && !goal.fast) kids = question('Туулай хаана хамгийн хурдан байв? Замын гэрлийн өнгө, сумны уртыг ажигла.', ['А: дээд цэгт', 'Б: дунд замд', 'В: доод цэгт'], ask1, t => {
        if (t[0] === 'В') { goal.fast = true; sfx.ok(); ask1 = '✓ Зөв! Доод цэгт байрлалын энерги бүгд хөдөлгөөний энерги болж, хурд хамгийн их болдог.'; }
        else { sfx.bad(); ask1 = t[0] === 'А' ? '✗ Дээд цэгт туулай эргэхдээ хоромхон зогсдог. Тэнд цэнхэр хоолой дүүрэн байна.' : '✗ Дунд замд энерги хоёр хоолойд хуваагдсан байна. Улбар шар хоолой хаана дүүрч байна вэ?'; }
        draw();
      });
      else if (pair && !goal.twice) {
        const [m, y] = pair, e = m * G * y;
        kids = question(`${cm(y)} м-ээс ${e} Ж, ${cm(y * 2)} м-ээс ${e * 2} Ж. Өндөр 2 дахин ихсэхэд энерги хэд дахин ихсэв?`, ['Өөрчлөгдсөнгүй', '2 дахин', '4 дахин'], ask2, t => {
          if (t === '2 дахин') { goal.twice = true; sfx.ok(); ask2 = '✓ Зөв! Өндөр 2 дахин ихсэхэд байрлалын энерги 2 дахин ихэснэ. Масс ч мөн адил.'; }
          else { sfx.bad(); ask2 = `✗ ${e * 2} ÷ ${e} = ? гэж бодоорой.`; }
          draw();
        });
      } else if (goal.twice && !goal.heat) kids = [h('p', { class: 'good-line' }, ask2)];
      else if (goal.fast && !goal.twice) kids = [h('p', { class: 'good-line' }, ask1)];
    }
    ask.style.display = kids ? '' : 'none';
    ask.replaceChildren(...(kids || []));
  }
  function drawTable() {
    if (mode === 'ramp') {
      const rows = [['fast', '🏁 Хамгийн хурдан цэгийг олох'], ['twice', '📏 Нэг өндрөөс, дараа нь 2 дахин өндрөөс хөөргөх'], ['heat', '🔥 Мод эсвэл хивсэн дээр зогстол нь гулсуулах']], n = rows.filter(([k]) => goal[k]).length;
      tableBox.replaceChildren(h('table', null, h('thead', null, h('tr', null, h('th', null, 'Зорилт'), h('th', null, `Болсон (${n}/3)`))), h('tbody', null, ...rows.map(([k, t]) => h('tr', null, h('td', null, t), h('td', null, goal[k] ? '✓' : ''))))),
        h('p', { class: 'disc-note' }, n === 3 ? '🎉 Гайхалтай! Энерги алга болдоггүй: байрлалын энерги хөдөлгөөний энерги болж, үрэлтээс дулаан болж хувирдаг. Одоо «📦 Түлхэх» горимыг үз.' : 'Цэнхэр, улбар шар, улаан гурвын нийлбэр үргэлж ижил байгааг ажигла.'));
      if (n === 3 && !cheer1) { cheer1 = true; completeLab(); }
    } else {
      const hs = [0.5, 1, 1.5], got = (m, y) => res[`${m}|${y}`], all = [1, 2].some(m => got(m, 0.5) && got(m, 1)) && hs.some(y => got(1, y) && got(2, y));
      if (all && !cheer2) { cheer2 = true; sfx.ok(); }
      tableBox.replaceChildren(h('table', null, h('thead', null, h('tr', null, h('th', null, 'Түлхэгдсэн зам'), ...hs.map(y => h('th', null, `${cm(y)} м`)))),
        h('tbody', null, ...[1, 2].map(m => h('tr', { class: m === M2 ? 'on' : null }, h('td', null, `${m} кг бөмбөлөг`), ...hs.map(y => h('td', null, got(m, y) ? h('b', null, `${got(m, y)} см`) : '?')))))),
        h('p', { class: 'disc-note' }, all ? '🎉 Олж мэдлээ: өндрийг 2 дахин ихэсгэхэд хайрцаг 2 дахин хол түлхэгдэнэ. Хүнд бөмбөлөг ч илүү хол түлхэнэ. Энерги их бол илүү их ажил хийж чадна.' : 'Ижил бөмбөлгийг 0,5 м ба 1 м-ээс, дараа нь ижил өндрөөс хоёр өөр бөмбөлгийг өнхрүүлж жиш.'));
    }
  }
  const draw = () => { drawAsk(); drawTable(); };

  function place(dt) {
    const p = at(b.s), sgn = Math.sign(b.v), v = Math.abs(b.v), vmax = Math.sqrt(2 * G * H0), q = reduced ? 0 : Math.min(1, v / 6.4);
    skater.position.set(p.x - Math.sin(p.phi) * 0.01, p.y + Math.cos(p.phi) * 0.01, 0); skater.rotation.z = p.phi;
    if (v > 0.25) face += (sgn - face) * Math.min(1, dt * 9);
    riders.position.y = 0.092 + 0.14 * Math.max(0, 1 - Math.abs(face)); riders.rotation.y = face * (M === 4 ? 1.5 : 1.12);   // эргэхдээ үл мэдэг үсэрнэ
    r1.userData.wind(clock, q); if (M === 4) r2.userData.wind(clock + 1.3, q);
    for (const w of board.userData.wheels) w.rotation.y = b.s / 0.036;
    const L = (v / 6.4) * 1.15; arrow.visible = v > 0.3; aBar.scale.y = Math.max(0.01, L); aBar.position.x = L / 2; aTip.position.x = L + 0.07; arrow.rotation.y = sgn < 0 ? Math.PI : 0; arrow.position.set(sgn * (M === 4 ? 0.78 : 0.52), 0.46, 0.1);
    aMat.color.copy(cSlow).lerp(cFast, Math.min(1, v / vmax));
    const ep = M * G * p.y, ek = Math.max(0, Math.min(E0 - ep, 0.5 * M * v * v)), qh = mu() ? Math.max(0, E0 - ep - ek) : 0;
    for (const [k, e] of [['p', ep], ['k', ek], ['q', qh]]) { tubes[k].set(e / E0); bar[k].fill.style.width = `${Math.min(100, (e / E0) * 100).toFixed(1)}%`; const t = `${Math.round(e)} Ж`; if (bar[k].val.textContent !== t) bar[k].val.textContent = t; }
    const vt = `${v.toFixed(1).replace('.', ',')}\u00a0м/с`; if (big.lastChild.textContent !== vt) big.lastChild.textContent = vt;
  }
  function reset() {
    run = false; goB.textContent = '▶ Хөөргөх'; E0 = M * G * H0; passes = 0; b = { s: -sOf(H0), v: 0 }; face = 1; clearLeds();
    cover.ice.visible = gnd === 'ice'; cover.rug.visible = gnd === 'rug';
    hLine.position.y = H0; hLab.write(`${cm(H0)} м`, '#bfe0ff', 0.24); hLab.position.set(at(b.s).x - 0.62, H0 + 0.02, -HALF + 0.2);
    r1.position.z = M === 4 ? 0.27 : 0.03; if (r2) { r2.visible = M === 4; r2.position.z = -0.27; } board.scale.x = M === 4 ? 1.45 : 1.05;
    [-sOf(H0), -sOf(H0 / 2), 0].forEach((s, i) => { const p = at(s); pins[i].position.set(p.x, p.y - 0.22, HALF + 0.12); });
    place(0); draw();
  }
  function go() { reset(); run = true; goB.textContent = '⏹ Буцаах'; sfx.whoosh(); runs[`${M}|${H0}`] = true; say('Хөдөллөө! Цэнхэр хоолой багасаж, улбар шар хоолой дүүрч байна.'); }
  function stop() { sfx.click(); reset(); say('Туулай эхлэх цэгтээ буцлаа.'); }
  function place2(x, spin) {   // x — замын s; тэгш хэсэгт ижил утгатай
    const r = rad2(), p = x > -FLAT ? { x, y: 0, phi: 0 } : at(x);
    ball.scale.setScalar(r); ball.position.set(p.x - Math.sin(p.phi) * r, p.y + Math.cos(p.phi) * r, 0); ball.rotation.z = -spin;
    ballLab.position.set(ball.position.x, ball.position.y + r + 0.17, 0);
  }
  function reset2() {
    run2 = null; ballLab.write(`${M2} кг`, '#ffe2b8', 0.2); place2(-sOf(H2), 0); crate.position.set(BX + BOX / 2, BOX / 2, 0);
    h2Line.position.y = H2; h2Lab.write(`${cm(H2)} м`, '#bfe0ff', 0.24); h2Lab.position.set(at(-sOf(H2)).x - 0.6, H2 + 0.02, 0.1); big.lastChild.textContent = '—'; draw();
  }
  function roll() { reset2(); run2 = { s: -sOf(H2), v: 0, hit: false, d: 0, spin: 0 }; sfx.whoosh(); say(`${M2} кг бөмбөлөг ${cm(H2)} м-ээс өнхөрч байна…`); }
  function show() {
    const A = mode === 'ramp'; G1.visible = A; G2.visible = !A;
    for (const [e, on, d] of [[hS, A, ''], [mBox, A, ''], [gBox, A, ''], [row, A, 'flex'], [bars, A, 'grid'], [h2S, !A, ''], [bBox, !A, ''], [rollB, !A, '']]) e.style.display = on ? d : 'none';
    drawTabs(); big.firstChild.textContent = A ? 'Хурд' : 'Түлхсэн зам';
    if (A) { reset(); say('Өндрөө сонгоод «Хөөргөх» дар. Гурван хоолой энергийг харуулна.'); }
    else { reset2(); say('Бөмбөлөг, өндрөө сонгоод «Өнхрүүлэх» дар. Хайрцаг хэр хол түлхэгдэх бол?'); }
  }
  panel.append(tabs, hS, mBox, gBox, row, h2S, bBox, rollB, bars, ask, tableBox);
  show();

  const TELL = {
    p: '🔵 Байрлалын энерги: биет өндөрт байх тусам их. Доод цэгт тэг болно.', k: '🟠 Хөдөлгөөний энерги: биет хурдан байх тусам их. Зогсоход тэг болно.',
    q: '🔴 Дулаан: үрэлт энергийг дулаан болгоно. Гөлгөр дээр энэ хоолой хоосон үлдэнэ.', ball: 'Төмөр бөмбөлөг: өндөрт гаргахад байрлалын энергитэй болно.', crate: '2 кг хайрцаг. Бөмбөлгийн энерги түүнийг хөдөлгөж, үрэлтээр дулаан болно.',
  };
  S.onPick(() => (mode === 'ramp' ? [skater, ...KINDS.map(([k]) => tubes[k].g)] : [ball, crate]), hit => {
    let o = hit.object; while (o && !o.userData.k && o.parent) o = o.parent;
    const k = o && o.userData.k; if (!k) return;
    sfx.pop(); say(k === 'rab' ? (run ? 'Доошоо гулсахад хурдасна, дээшээ гарахад удааширна.' : 'Туулай өндөрт байгаа учраас байрлалын энергитэй. «Хөөргөх» дар!') : TELL[k]);
  });

  S.onTick(raw => {
    const dt = raw * (slow && mode === 'ramp' ? 0.3 : 1); clock += dt;
    if (!reduced) flags.forEach((f, i) => { const p = f.geometry.attributes.position; for (let j = 0; j < p.count; j++) p.setZ(j, 0.15 * p.getX(j) * Math.sin(clock * 6 - p.getX(j) * 14 + i)); p.needsUpdate = true; });
    const n = Math.max(1, Math.ceil(dt / 0.002));
    if (mode === 'ramp') {
      if (run) {
        const s0 = b.s, m = mu(), side = Math.sign(b.s);
        for (let i = 0; i < n; i++) step(b, m, dt / n);
        const v = Math.abs(b.v), vmax = Math.sqrt(2 * G * H0);
        if (side !== Math.sign(b.s) && ++passes === 2) { drawAsk(); say(goal.fast ? 'Туулай эхэлсэн өндрөө давж чадахгүй: энерги нэмэгдээгүй.' : 'Аль цэгт хамгийн хурдан байв? Доорх асуултад хариул.'); }
        C.copy(cSlow).lerp(cFast, Math.min(1, v / vmax));
        for (let i = ledI(Math.min(s0, b.s)); i <= ledI(Math.max(s0, b.s)); i++) leds.setColorAt(i, C);
        leds.instanceColor.needsUpdate = true;
        if (m && !reduced) for (due += dt * m * G * v * 14; due > 1; due--) {
          const p = at(b.s), q = sp[spi = (spi + 1) % NP];
          Object.assign(q, { l: 1, x: p.x + (((spi * 37) % 20) / 20 - 0.5) * 0.5, y: p.y + 0.03, z: (spi % 2 ? 1 : -1) * 0.1, vx: -Math.sign(b.v) * 0.3, vy: 0.5 + (spi % 5) * 0.09 });
        }
        if (m && v < 0.025 && Math.abs(b.s) <= FLAT) {
          run = false; b.v = 0; goB.textContent = '▶ Дахин хөөргөх'; sfx.thud();
          if (!goal.heat) { goal.heat = true; sfx.ok(); }
          say(`Зогслоо. ${E0} Ж энерги бүгд дулаан болж, дугуй, гадаргуу, агаарт тархлаа.`); draw();
        }
      }
      sp.forEach((q, i) => { if (q.l > 0) { q.l -= dt * 1.4; q.x += q.vx * dt; q.y += q.vy * dt; } D.position.set(q.x, q.y, q.z); D.scale.setScalar(Math.max(0.0001, q.l)); D.updateMatrix(); sparks.setMatrixAt(i, D.matrix); });
      sparks.instanceMatrix.needsUpdate = true; place(dt);
    } else if (run2) {
      const u = run2, r = rad2(), s0 = u.s, full = push(M2, H2);
      if (!u.hit) {
        for (let i = 0; i < n && !u.hit; i++) { step(u, 0, dt / n); if (u.s + r >= BX) { u.s = BX - r; u.hit = true; u.v = Math.sqrt((2 * MU2 * BM * G * full) / (M2 + BM)); sfx.thud(); } }
      } else {
        const nv = Math.max(0, u.v - (MU2 * BM * G * dt) / (M2 + BM));
        u.d = nv ? Math.min(full, u.d + ((u.v + nv) / 2) * dt) : full; u.v = nv; u.s = BX - r + u.d;
        big.lastChild.textContent = `${Math.round(u.d * 100)}\u00a0см`;
      }
      u.spin += (u.s - s0) / r; place2(u.s, u.spin); crate.position.x = BX + BOX / 2 + u.d;
      if (u.hit && !u.v) { const c = Math.round(full * 100); run2 = null; res[`${M2}|${H2}`] = c; sfx.pop(); say(`Хайрцаг ${c} см түлхэгдлээ. Бөмбөлөг ${M2 * G * H2} Ж энергитэй эхэлсэн.`); drawTable(); }
    }
  });
  return () => { S.dispose(); release(); };
}

// ── Бодлогын туслахууд ──
const TOP_E = 'Байрлалын энерги', KIN_E = 'Хөдөлгөөний энерги', HEAT_E = 'Дулааны энерги';
const THINGS = [
  { n: 'Тавиур дээр байгаа хүнд ном', a: TOP_E }, { n: 'Уулын оройд тогтсон чулуу', a: TOP_E }, { n: 'Дээш өргөөд барьсан алх', a: TOP_E }, { n: 'Далангийн ард өндөрт тогтсон ус', a: TOP_E },
  { n: 'Тал дээгүүр давхиж буй морь', a: KIN_E }, { n: 'Мөсөн дээр гулсаж буй шайб', a: KIN_E }, { n: 'Салхинд эргэж буй сэнс', a: KIN_E }, { n: 'Тэгш замаар явж буй дугуйчин', a: KIN_E },
  { n: 'Хоорондоо үрж халсан хоёр алга', a: HEAT_E }, { n: 'Тоормослоход халсан дугуй', a: HEAT_E },
];
const TO_K = 'Байрлалын → хөдөлгөөний', TO_P = 'Хөдөлгөөний → байрлалын', TO_Q = 'Хөдөлгөөний → дулаан';

export default {
  id: 'f-1-1',
  chapter: 'Бүлэг 1. Бидний эргэн тойрон дахь энерги',
  title: 'Энерги ба хөдөлгөөн',
  intro: 'Залуу минь, чаргаа чирээд толгод дээр гармагц чи хөдлөөгүй атлаа энергитэй болсон байдаг! Гулсангуут тэр энерги чинь хурд болж хувирна. Өнөөдөр тэшүүртэй туулайтай хамт энерги хаанаас гарч, хаашаа одохыг нүдээрээ харъя.',
  goals: [
    'Байрлалын ба хөдөлгөөний энергийг жишээгээр ялгах',
    'Өндөр, масс, хурд энергид хэрхэн нөлөөлөхийг тайлбарлах',
    'Энерги алга болдоггүй, нэг хэлбэрээс нөгөөд хувирдгийг харуулах',
  ],
  lab: {
    alt: 'Туулай тэшүүртэй хагас хоолой хэлбэртэй налуугаар гулсаж, байрлалын, хөдөлгөөний, дулааны энергийн гурван шилэн хоолой дүүрч хоосрох 3D загвар',
    hint: '**🛹 Тэшүүрийн налуу:** туулайг хөөргөж хамгийн хурдан цэгийг ол, дараа нь өндрийг 2 дахин ихэсгэ, эцэст нь хивсэн дээр зогстол нь гулсуул. Энэ гурвыг хийвэл од авна. **📦 Түлхэх:** бөмбөлөг хайрцгийг хэр хол түлхэхийг хэмж!',
    mount,
  },
  concepts: [
    { icon: '⚡', title: 'Энерги гэж юу вэ?', text: '**Энерги** бол ажил хийх чадвар: юмыг хөдөлгөх, өргөх, халаах, гэрэлтүүлэх. Нэгж нь **жоуль (Ж)**. Нэг алимыг нэг метр өргөхөд ойролцоогоор 1 Ж хэрэгтэй.' },
    { icon: '🔵', title: 'Байрлалын энерги', text: 'Өндөрт байгаа биет **байрлалын (потенциал) энергитэй**. Биет **өндөр** байх тусам, **хүнд** байх тусам энэ энерги их. 1 кг биетийг 1 м өргөхөд ойролцоогоор 10 Ж нэмэгдэнэ.' },
    { icon: '🟠', title: 'Хөдөлгөөний энерги', text: 'Хөдөлж буй биет **хөдөлгөөний (кинетик) энергитэй**. **Хурд** ба **масс** их бол энерги их. Зогсож байгаа биетийн хөдөлгөөний энерги тэг.' },
    { icon: '🔄', title: 'Хувирал', text: 'Туулай доошоо гулсахад байрлалын энерги **хөдөлгөөний** энерги болно. Дээшээ гарахад эргээд **байрлалын** энерги болно. Савлуур ч яг ингэж ажилладаг.' },
    { icon: '🔥', title: 'Үрэлт ба дулаан', text: 'Үрэлт хөдөлгөөний энергийн хэсгийг **дулаан** болгоно. Тиймээс тэшүүр яваандаа зогсдог. Алгаа хурдан үрээд үзээрэй: халж байна уу?' },
    { icon: '⚖️', title: 'Энерги хадгалагдана', text: 'Энерги **өөрөө үүсэхгүй, алга ч болохгүй**. Зөвхөн хэлбэрээ өөрчилнө. Байрлалын, хөдөлгөөний, дулааны энергийн **нийлбэр үргэлж ижил** байна.' },
  ],
  facts: [
    { label: 'Хурдны хүч', text: 'Хурд **2 дахин** ихсэхэд хөдөлгөөний энерги **4 дахин** ихэсдэг. Тийм учраас 80 км/ц хурдтай машин 40 км/ц хурдтайгаас хавьгүй урт замд зогсдог.', note: 'Зам хөндлөн гарахдаа машины хурдыг бүү дутуу үнэл.' },
    { label: 'Нум сум', text: 'Нумын хөвчийг татахад гарын чинь энерги нуманд **нөөцлөгдөнө**. Тавимагц тэр энерги сумны **хөдөлгөөний** энерги болж, сум нисдэг.', note: 'Сунгасан резин, шахсан пүрш ч энерги нөөцөлдөг.' },
    { label: 'Галзуу хулгана', text: 'Галзуу хулганы тэргийг хөдөлгүүр зөвхөн **эхний** толгод дээр гаргадаг. Цаашдын толгодыг тэрэг нөөцөлсөн энергиэрээ давдаг тул эхний толгод нь **хамгийн өндөр** байдаг.', note: 'Лабын цэнхэр тасархай шугам яг үүнийг харуулна.' },
  ],
  examples: [
    { title: 'Чарга толгодын бэлд хэдэн жоультой ирэх вэ?', steps: [
      '**Өгөгдсөн:** чаргатай хүүхдийн нийт масс 30 кг, толгодын өндөр 5 м. Цас маш гөлгөр.',
      '**Олох:** толгодын доод талд хөдөлгөөний энерги хэд вэ?',
      '**Санаа:** 1 кг биетийг 1 м өргөхөд 10 Ж. Үрэлтгүй бол байрлалын энерги бүгд хөдөлгөөний энерги болно.',
      '**Бодох:** 10 × 30 × 5 = 1500 Ж.',
      '**Хариу:** доод талд хөдөлгөөний энерги **1500 Ж**.',
    ] },
    { title: 'Дулаан болсон хэсгийг олъё', steps: [
      '**Өгөгдсөн:** тэшүүрчин 600 Ж байрлалын энергитэй эхэлж, доор ирэхдээ 520 Ж хөдөлгөөний энергитэй байв.',
      '**Олох:** хэдэн жоуль дулаан болсон бэ?',
      '**Санаа:** энерги алга болдоггүй: эхний энерги = хөдөлгөөний + дулаан.',
      '**Бодох:** 600 − 520 = 80 Ж.',
      '**Хариу:** үрэлтээс болж **80 Ж** дулаан болжээ.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Ямар энерги вэ?', gen: R => {
        const o = R.pick(THINGS);
        return { type: 'choice', q: `**${o.n}**: энд голчлон аль энерги илэрч байна вэ?`, choices: [TOP_E, KIN_E, HEAT_E], answer: o.a,
          hints: ['Өндөрт байна уу, хөдөлж байна уу, халсан байна уу?', 'Өндөрт бол байрлалын, хөдөлж байвал хөдөлгөөний, халсан бол дулааны.'],
          solution: [o.a === TOP_E ? 'Хөдлөхгүй ч өндөрт байна.' : o.a === KIN_E ? 'Хөдөлж байна.' : 'Үрэлтээс болж халсан.', `Хариу: ${o.a.toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Аль нь илүү вэ?', gen: R => {
        const ys = R.shuffle([1, 2, 3, 4, 5, 6, 8, 10]).slice(0, 3), m = R.pick([2, 5, 10]), most = Math.max(...ys);
        return { type: 'choice', q: `Ижил ${m} кг гурван чулуу ${ys[0]} м, ${ys[1]} м, ${ys[2]} м өндөрт байна. Алиных нь байрлалын энерги **хамгийн их** вэ?`, choices: ys.map(y => `${y} м өндөрт байгаа`), answer: `${most} м өндөрт байгаа`,
          hints: ['Масс нь ижил тул зөвхөн өндрийг жиш.', 'Өндөр байх тусам байрлалын энерги их.'], solution: ['Масс ижил үед өндөр нь шийднэ.', `Хамгийн өндөр нь ${most} м.`] };
      } },
      { key: 'e3', title: 'Энерги яаж хувирав?', gen: R => {
        const it = R.pick([
          { q: 'Чарга толгодоос **доошоо** гулсаж хурдаллаа.', a: TO_K }, { q: 'Савлуур доод цэгээс **дээшээ** гарч удаашрав.', a: TO_P }, { q: 'Дугуйчин тэгш замд **тоормослоод** зогслоо.', a: TO_Q },
          { q: 'Алим модноосоо **унаж** байна.', a: TO_K }, { q: 'Дээш шидсэн бөмбөг **өгсөж** удааширч байна.', a: TO_P }, { q: 'Тэгш шалан дээр гулссан хайрцаг **үрэлтээс болж** зогслоо.', a: TO_Q },
        ]);
        return { type: 'choice', q: `${it.q} Энерги голчлон яаж хувирав?`, choices: [TO_K, TO_P, TO_Q], answer: it.a,
          hints: ['Өндөр нь өөрчлөгдсөн үү? Хурд нь яасан бэ?', 'Доошоо явбал хурд нэмэгдэнэ, дээшээ явбал өндөр нэмэгдэнэ, үрэлт дулаан үүсгэнэ.'], solution: [`Хариу: ${it.a}.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Байрлалын энергийг бодъё', gen: R => {
        const m = R.int(2, 12), y = R.int(2, 9);
        return { type: 'num', unit: 'Ж', answer: 10 * m * y, q: `**${m} кг** биет **${y} м** өндөрт байна. Байрлалын энерги нь хэдэн жоуль вэ? (1 кг-ыг 1 м өргөхөд 10 Ж)`,
          hints: [`Эхлээд ${m} кг-ыг 1 м өргөх энергийг ол: 10 × ${m}.`, `Дараа нь үр дүнг ${y} дахин авна.`], solution: [`10 × ${m} × ${y} = ${10 * m * y} Ж.`] };
      } },
      { key: 'm2', title: 'Нийлбэр нь ижил', gen: R => {
        const e = R.int(6, 30) * 10, p = R.int(1, e / 10 - 1) * 10;
        return { type: 'num', unit: 'Ж', answer: e - p, q: `Тэшүүрчин гөлгөр налуугийн дээд цэгт **${e} Ж** байрлалын энергитэй байв. Дунд замд байрлалын энерги нь **${p} Ж** үлдэв. Хөдөлгөөний энерги нь хэд вэ?`,
          hints: ['Үрэлтгүй бол байрлалын + хөдөлгөөний = эхний энерги.', `${e} − ${p} = ?`], solution: [`${e} − ${p} = ${e - p} Ж.`] };
      } },
      { key: 'm3', title: 'Хэд дахин ихсэх вэ?', gen: R => {
        const n = R.pick([2, 3, 4, 5]), e = R.int(2, 12) * 10, byH = R.pick([true, false]);
        return { type: 'num', unit: 'Ж', answer: e * n, q: `Биетийн байрлалын энерги **${e} Ж**. ${byH ? `Массыг нь хэвээр үлдээж, өндрийг **${n} дахин**` : `Өндрийг нь хэвээр үлдээж, массыг **${n} дахин**`} ихэсгэвэл энерги нь хэдэн жоуль болох вэ?`,
          hints: [`${byH ? 'Өндөр' : 'Масс'} хэд дахин ихэсвэл байрлалын энерги мөн төдий дахин ихэснэ.`, `${e} × ${n} = ?`], solution: [`${e} × ${n} = ${e * n} Ж.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Гурван хоолой', gen: R => {
        const p = R.int(2, 12) * 10, k = R.int(3, 20) * 10, q = R.int(1, 8) * 10, e = p + k + q;
        return { type: 'num', unit: 'Ж', answer: q, q: `Тэшүүрчин **${e} Ж** энергитэй эхэлсэн. Одоо байрлалын энерги нь **${p} Ж**, хөдөлгөөний энерги нь **${k} Ж**. Хэдэн жоуль дулаан болсон бэ?`,
          hints: ['Гурвын нийлбэр эхний энергитэй тэнцүү.', `${e} − ${p} − ${k} = ?`], solution: [`${p} + ${k} = ${p + k} Ж.`, `${e} − ${p + k} = ${q} Ж дулаан болжээ.`] };
      } },
      { key: 'h2', title: 'Хэр өндөрт байсан бэ?', gen: R => {
        const m = R.int(2, 9), y = R.int(2, 12), e = 10 * m * y;
        return { type: 'num', unit: 'м', answer: y, q: `**${m} кг** чулуу унаж, газарт хүрэх агшинд **${e} Ж** хөдөлгөөний энергитэй байв. Агаарын үрэлтийг тооцохгүй бол хэдэн метрээс унасан бэ?`,
          hints: ['Эхэнд байрлалын энерги нь мөн адил байсан.', `10 × ${m} × өндөр = ${e}.`], solution: [`10 × ${m} = ${10 * m} Ж нь нэг метрт ногдоно.`, `${e} ÷ ${10 * m} = ${y} м.`] };
      } },
      { key: 'h3', title: 'Нөгөө талд хэр өндөрт гарах вэ?', gen: R => {
        const m = R.pick([2, 4, 5]), y = R.int(3, 9), y2 = R.int(1, y - 1), e = 10 * m * y, q = 10 * m * (y - y2);
        return { type: 'num', unit: 'м', answer: y2, q: `**${m} кг** тэшүүр **${y} м** өндрөөс гулсав. Замд **${q} Ж** нь дулаан болсон бол нөгөө талд хамгийн ихдээ хэдэн метр өндөрт гарах вэ?`,
          hints: [`Эхний энерги: 10 × ${m} × ${y} = ${e} Ж. Үүнээс дулааныг хас.`, `Нэг метрт ${10 * m} Ж ногдоно. Үлдсэн энерги хэдэн метрт хүрэх вэ?`], solution: [`Эхэнд ${e} Ж.`, `${e} − ${q} = ${e - q} Ж үлдэнэ.`, `${e - q} ÷ ${10 * m} = ${y2} м.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Уулын оройд тогтсон чулуу ямар энергитэй вэ?', choices: ['Байрлалын энергитэй', 'Хөдөлгөөний энергитэй', 'Энергигүй', 'Зөвхөн дулаантай'], answer: 'Байрлалын энергитэй', explain: 'Чулуу хөдлөхгүй ч өндөрт байгаа тул байрлалын энергитэй. Өнхөрвөл хөдөлгөөний энерги болно.' },
    { type: 'choice', q: 'Гөлгөр налуугаар гулсаж буй туулайн хурд хаана **хамгийн их** вэ?', choices: ['Доод цэгт', 'Дээд цэгт', 'Дунд замд', 'Бүх газарт ижил'], answer: 'Доод цэгт', explain: 'Доод цэгт байрлалын энерги бүгд хөдөлгөөний энерги болсон байдаг.' },
    { type: 'choice', q: 'Тэшүүр яагаад яваандаа зогсдог вэ?', choices: ['Үрэлт энергийг дулаан болгодог', 'Энерги алга болдог', 'Масс нь багасдаг', 'Өндөр нь нэмэгддэг'], answer: 'Үрэлт энергийг дулаан болгодог', explain: 'Энерги алга болоогүй, дулаан болж дугуй, гадаргуу, агаарт тархсан.' },
    { type: 'num', q: '3 кг ном 2 м өндөр тавиур дээр байна. Байрлалын энерги нь хэд вэ? (1 кг-ыг 1 м өргөхөд 10 Ж)', answer: 60, unit: 'Ж', explain: '10 × 3 × 2 = 60 Ж.' },
    { type: 'choice', q: 'Гөлгөр налуугийн 1 м өндрөөс гулссан туулай нөгөө талд 2 м өндөрт гарч чадах уу?', choices: ['Чадахгүй, энерги нь хүрэхгүй', 'Чадна, хурд нь хангалттай', 'Чадна, хөнгөн бол', 'Чадна, хүнд бол'], answer: 'Чадахгүй, энерги нь хүрэхгүй', explain: 'Энерги өөрөө нэмэгддэггүй тул туулай эхэлсэн өндрөөсөө дээш гарахгүй.' },
  ],
  summary: [
    '**Энерги** бол ажил хийх чадвар, нэгж нь **жоуль (Ж)**.',
    '**Байрлалын** энерги өндөр ба массаас, **хөдөлгөөний** энерги хурд ба массаас хамаарна.',
    'Доошоо гулсахад байрлалын энерги хөдөлгөөний энерги болно, дээшээ гарахад эргэж хувирна.',
    '**Үрэлт** энергийн хэсгийг **дулаан** болгодог.',
    'Энерги үүсэхгүй, алга болохгүй: хэлбэрүүдийн **нийлбэр үргэлж ижил**.',
  ],
  links: [
    { title: 'PhET: Энергийн тэшүүрийн талбай', url: 'https://phet.colorado.edu/sims/html/energy-skate-park-basics/latest/energy-skate-park-basics_mn.html', note: 'налууг сольж, тэшүүрчний энергийг дугуй диаграммаар үзнэ' },
  ],
  glossary: [
    ['Энерги', 'Ажил хийх чадвар: хөдөлгөх, өргөх, халаах.'],
    ['Жоуль (Ж)', 'Энергийн нэгж.'],
    ['Байрлалын энерги', 'Биет өндөрт байгаагаас үүдэлтэй нөөц энерги (потенциал энерги).'],
    ['Хөдөлгөөний энерги', 'Хөдөлж буй биетийн энерги (кинетик энерги).'],
    ['Масс', 'Биет хэр их бодисоос тогтсоныг илэрхийлэх хэмжигдэхүүн, килограммаар хэмжинэ.'],
    ['Үрэлт', 'Хоёр гадаргуу шүргэлцэхэд хөдөлгөөнийг саатуулах үзэгдэл.'],
    ['Энергийн хувирал', 'Энерги нэг хэлбэрээс нөгөөд шилжих үзэгдэл.'],
    ['Энерги хадгалагдах хууль', 'Энерги үүсэхгүй, устахгүй, зөвхөн хэлбэрээ өөрчилнө.'],
  ],
};
