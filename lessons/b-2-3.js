// Биологи · Бүлэг 2 · Ургамлын эрхтэн тогтолцоо, үүрэг (сурах бичиг, х. 58).
// 3D лаборатори: (1) 🌻 Эрхтнүүд — хөрсний зүсэлттэй наранцэцгийн үндэс, иш, навч, цэцэг, үрийг ойроос харж, үүргийг нь олно.
// (2) 💧 Урсгал — усалгаа, нарыг асааж унтраагаад ус (цэнхэр) дээшээ, сахар (шар) бүх эрхтэн рүү хэрхэн зөөгдөхийг, хатахад юу болохыг ажиглана.
import { THREE, makeStage, h, button, pedestal, canvasTexture } from './kit.js';
import { sunflower, lawn, halo } from './bio3d.js';
import { release } from './sculpt.js';

const TOP = 0.95, K = 2.5;      // хөрсний өндөр; ургамлын томруулга
const ORGANS = [
  { k: 'root', name: 'Үндэс', icon: '🫚', css: '#d9b98a', sys: 'Үндэсний', job: 'Ус, эрдэс сорж, ургамлыг тогтооно', short: 'ус, эрдэс сорох, тогтоох',
    wrong: ['Нарны гэрлээр хоол бэлтгэнэ', 'Зөгий, эрвээхэй татна'], see: 'Үндэс: нарийн үсэнцрүүд хөрснөөс ус сорж байна.', no: 'Үндэс газар доор, харанхуйд байдаг. Тэнд юу байгаа вэ?' },
  { k: 'stem', name: 'Иш', icon: '🎋', css: '#6fb04a', sys: 'Найлзуурын', job: 'Ус, шим тэжээлийг зөөж, навчийг тулна', short: 'зөөх, тулах',
    wrong: ['Хөрснөөс ус сорно', 'Үр үүсгэнэ'], see: 'Иш: цэнхэр гуурсаар ус дээшээ, шар гуурсаар сахар зөөгдөж байна.', no: 'Ишний доторх хоёр гуурсыг хар: юу хаашаа явж байна вэ?' },
  { k: 'leaf', name: 'Навч', icon: '🍃', css: '#3f9f4c', sys: 'Найлзуурын', job: 'Нарны гэрлээр хоол бэлтгэж, амьсгална', short: 'хоол бэлтгэх, амьсгалах',
    wrong: ['Ургамлыг хөрсөнд тогтооно', 'Үрийг хамгаална'], see: 'Навч: нүүрсхүчлийн хий (CO₂) орж, хүчилтөрөгч (O₂) гарч байна.', no: 'Навч хавтгай, өргөн, нар руу харсан байдаг. Яагаад бол?' },
  { k: 'flower', name: 'Цэцэг', icon: '🌼', css: '#ffcf33', sys: 'Найлзуурын', job: 'Үржинэ: тоос хүртэж, үр үүсгэнэ', short: 'үржих, үр үүсгэх',
    wrong: ['Ус, эрдэс сорно', 'Ус, шим тэжээлийг зөөнө'], see: 'Цэцэг: тод өнгө, үнэрээрээ зөгий татаж тоосоо хүргүүлнэ.', no: 'Зөгий цэцэг дээр юу хийж байна вэ? Дараа нь юу үүсэх вэ?' },
  { k: 'seed', name: 'Үр', icon: '🌱', css: '#8b6b45', sys: 'Найлзуурын', job: 'Шинэ ургамал болж ургана', short: 'шинэ ургамал ургуулах',
    wrong: ['Нарны гэрлээр хоол бэлтгэнэ', 'Навчийг тулна'], see: 'Үр: дотор нь жижигхэн ургамал нөөц тэжээлтэйгээ нуугдаж байдаг.', no: 'Хөрсөн дэх үрийг ажигла: эхлээд үндэс, дараа нь юу гарч байна вэ?' },
];
const VIEWS = {   // эрхтэн бүрийн ойрын харагдац: [камер, төв]
  wide: { all: [[0.85, 2.1, 5.25], [0, 1.52, 0]], root: [[0.5, 1.0, 2.9], [0, 0.56, 0]], stem: [[0.75, 1.75, 2.25], [0.05, 1.62, 0]], leaf: [[1.35, 2.1, 2.3], [0.22, 1.62, 0.1]], flower: [[0.75, 2.6, 2.4], [0, 2.38, 0.05]], seed: [[1.15, 1.15, 1.9], [0.86, 0.78, 0]] },
  narrow: { all: [[0.85, 2.5, 6.7], [0, 1.88, 0]], root: [[0.5, 1.3, 3.8], [0, 0.85, 0]], stem: [[0.75, 2.0, 2.7], [0.05, 1.85, 0]], leaf: [[1.35, 2.35, 2.8], [0.22, 1.88, 0.1]], flower: [[0.75, 2.8, 3.0], [0, 2.68, 0.05]], seed: [[1.1, 1.4, 2.2], [0.86, 0.98, 0]] },
};
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const put = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const V = (...a) => new THREE.Vector3(...a);
const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : V(...p))));
// Нарийсдаг гуурс: үндэс, соёо
function taper(c, n, r0, r1, seg, mat) {
  const g = new THREE.TubeGeometry(c, n, 1, seg), p = g.attributes.position, q = V();
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * (i / n) ** 0.8; for (let j = 0; j <= seg; j++) { const a = i * (seg + 1) + j; q.fromBufferAttribute(p, a).sub(o).multiplyScalar(r).add(o); p.setXYZ(a, q.x, q.y, q.z); } }
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
function tag(txt, color, size) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
  g.font = 'bold 60px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,22,30,.9)'; g.strokeText(txt, 128, 50); g.fillStyle = color; g.fillText(txt, 128, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.scale.set(size * 2.67, size, 1); s.renderOrder = 12; s.raycast = () => {}; return s;
}

// Хөрсний зүсэлт: ялзмагт, шавранцар, хайргат давхарга
function soilTex(dry) {
  return canvasTexture(1024, 384, (g, w, H) => {
    const r = rng(31), L = dry ? [['#6d5640', 0], ['#8a6d4d', 0.3], ['#a3855f', 0.68]] : [['#2f2016', 0], ['#4a3020', 0.3], ['#68452c', 0.68]];
    g.fillStyle = L[0][0]; g.fillRect(0, 0, w, H);
    for (const [c, y] of L.slice(1)) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= w; x += 8) g.lineTo(x, H * y + 9 * Math.sin(x * 0.012 + y * 9) + 5 * Math.sin(x * 0.05 + y * 20)); g.lineTo(w, H); g.fill(); }
    for (let i = 0; i < 5200; i++) { const y = r() * H; g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.05 + r() * 0.2})` : `rgba(255,220,170,${0.03 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * w, y, 0.8 + r() * 2.6, 0.7 + r() * 1.8, r() * 3, 0, 7); g.fill(); }
    if (dry) { g.strokeStyle = 'rgba(50,32,18,.65)'; for (let i = 0; i < 18; i++) { let x = r() * w, y = 0; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x, 0); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 34; y += 8 + r() * 16; g.lineTo(x, y); } g.stroke(); } }
  });
}
// Услагч сав
function canModel() {
  const g = new THREE.Group(), m = std(0x2fa8d8, { metalness: 0.35, roughness: 0.3 }), lat = pts => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 40);
  g.add(new THREE.Mesh(lat([[0, 0], [0.2, 0], [0.21, 0.02], [0.19, 0.3], [0.17, 0.33], [0.1, 0.34], [0.1, 0.32], [0.16, 0.3]]), m));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve([[0.18, 0.07, 0], [0.33, 0.2, 0], [0.45, 0.37, 0]]), 20, 0.028, 14), m));
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.03, 0.07, 28), m); rose.rotation.z = -0.95; g.add(put(rose, 0.475, 0.4, 0));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve([[-0.17, 0.08, 0], [-0.36, 0.2, 0], [-0.26, 0.4, 0], [-0.08, 0.36, 0]]), 24, 0.019, 12), m));
  return g;
}
function bee() {
  const g = new THREE.Group(), y = std(0xffc21a, { roughness: 0.85 }), b = std(0x241a12, { roughness: 0.7 }), sp = (r, m, x, yy, z, sx = 1, sy = 1, sz = 1) => { const q = put(new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), m), x, yy, z); q.scale.set(sx, sy, sz); g.add(q); return q; };
  sp(0.045, y, -0.045, 0, 0, 1.5, 1, 1); for (const x of [-0.075, -0.04, -0.005]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.0425 - Math.abs(x + 0.04) * 0.12, 0.007, 8, 28), b); t.rotation.y = Math.PI / 2; g.add(put(t, x, 0, 0)); }
  sp(0.034, y, 0.035, 0.004, 0); sp(0.026, b, 0.075, 0.004, 0); for (const s of [-1, 1]) sp(0.009, std(0xffffff, { roughness: 0.1 }), 0.088, 0.012, s * 0.017);
  const wm = std(0xeaf6ff, { transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }), wings = [-1, 1].map(s => { const p = new THREE.Group(), q = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), wm); q.scale.set(0.62, 1.25, 1); q.rotation.x = Math.PI / 2; q.position.z = s * 0.06; p.add(q); g.add(put(p, 0.02, 0.034, 0)); return p; });
  g.userData.fly = t => wings.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * (0.35 + 0.65 * Math.sin(t * 60)); });
  return g;
}

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'];
  const S = makeStage(stage, { pos: VIEW.all[0], target: VIEW.all[1], minDist: 1.4, maxDist: 10, bg: 0x2a6ea6, fov: 38 });
  const { scene, camera, controls } = S, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.fog = null;
  const lights = scene.children.filter(o => o.isLight).map(l => ({ l, i: l.intensity })), R = rng(5);
  lights[2].l.color.set(0xfff0d0); lights[2].i = 0.5;   // ар талын гэрэл нарных шиг дулаан (хөх бол навч хөхөрнө)

  // ── орчин: нуга, толгод, үүл, нар ──
  const field = canvasTexture(256, 256, (g, w) => { g.fillStyle = '#3d8a4a'; g.fillRect(0, 0, w, w); const r = rng(12); for (let i = 0; i < 5000; i++) { g.fillStyle = ['#4c9a50', '#347a42', '#5fae58', '#2f6f3e'][i % 4]; g.globalAlpha = 0.55; g.fillRect(r() * w, r() * w, 1.6, 4.5); } });
  field.repeat.set(12, 12);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 64), std(0xffffff, { map: field, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.raycast = () => {}; scene.add(put(ground, 0, -0.16, 0));
  [[-6, -9.5, 5.2, 2.0, 0x3f8f63], [5.5, -10, 6.2, 2.6, 0x37805c], [0, -12, 8, 3.1, 0x5a93a8], [-11, -5, 5, 1.8, 0x46986a], [11, -4, 5, 1.7, 0x46986a]].forEach(([x, z, r, y, c]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), std(c, { roughness: 1 })); m.scale.set(r, y, r * 0.6); m.userData.noShadow = true; m.raycast = () => {}; scene.add(put(m, x, -0.2, z)); });
  const clouds = [[-3.4, 4.0, -6.5, 0.8], [3.9, 4.5, -7.5, 1], [-6.5, 3.3, -6, 0.6]].map(([x, y, z, s]) => { const g = new THREE.Group(), m = std(0xffffff, { roughness: 1, emissive: 0x9fc4e6, emissiveIntensity: 0.35 }); for (const [a, b, r] of [[-0.8, 0, 0.45], [-0.25, 0.2, 0.62], [0.4, 0.1, 0.55], [0.95, -0.03, 0.36]]) { const q = put(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m), a, b, 0); q.scale.y = 0.72; q.userData.noShadow = true; g.add(q); } g.scale.setScalar(s); scene.add(put(g, x, y, z)); g.userData.x = x; return g; });
  const sunG = new THREE.Group(), sunM = new THREE.MeshBasicMaterial({ color: 0xffe27a }), glowS = new THREE.Sprite(halo); glowS.scale.setScalar(2.6); glowS.raycast = () => {}; sunG.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 36, 24), sunM), glowS); sunG.userData.k = 'sun'; scene.add(put(sunG, 1.55, 3.05, -0.9));
  scene.add(put(pedestal(1.62, { h: 0.16, base: '#23604a', glow: 0x9dffb8 }), 0, -0.08, -0.15));

  // ── хөрсний зүсэлт ──
  const wet = soilTex(false), dryT = soilTex(true), side = std(0x3d2819, { roughness: 1 }), faceM = std(0xffffff, { map: wet, roughness: 0.95 }), dryM = std(0xffffff, { map: dryT, roughness: 1, transparent: true, opacity: 0 });
  for (const t of [wet, dryT]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const block = new THREE.Mesh(new THREE.BoxGeometry(2.5, TOP, 0.95), [side, side, std(0x4a3420, { roughness: 1 }), side, faceM, side]); block.raycast = () => {}; scene.add(put(block, 0, TOP / 2, -0.475));
  const dryFace = new THREE.Mesh(new THREE.PlaneGeometry(2.5, TOP), dryM); dryFace.raycast = () => {}; scene.add(put(dryFace, 0, TOP / 2, 0.002));
  const turf = lawn(1, 1500, 0.06); turf.scale.set(1.2, 1.25, 0.44); scene.add(put(turf, 0, TOP, -0.47));
  const rockM = std(0x9a948a, { roughness: 0.9 });
  for (const [x, y, r] of [[-1.0, 0.16, 0.1], [-0.72, 0.09, 0.06], [0.52, 0.13, 0.075], [1.05, 0.2, 0.11], [-1.08, 0.55, 0.05], [0.3, 0.07, 0.05]]) { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(p.getX(i) * 40 + r * 90) * Math.cos(p.getY(i) * 37); p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.8, p.getZ(i) * k * 0.7); } g.computeVertexNormals(); scene.add(put(new THREE.Mesh(g, rockM), x, y, 0)); }
  // шороон хорхой
  const worm = new THREE.Mesh(new THREE.BufferGeometry(), std(0xe39a8a, { roughness: 0.4 })); worm.raycast = () => {}; scene.add(worm);
  const wormAt = t => { const p = []; for (let i = 0; i < 9; i++) p.push(V(-0.98 + i * 0.042 + 0.012 * Math.sin(t * 1.4), 0.37 + 0.024 * Math.sin(i * 0.95 - t * 1.7), 0.018)); worm.geometry.dispose(); worm.geometry = new THREE.TubeGeometry(curve(p), 26, 0.017, 10); };
  wormAt(0);

  // ── үндэс ──
  const rootG = new THREE.Group(), rm = std(0xecd6a8, { roughness: 0.75 }), tips = []; rootG.userData.k = 'root'; scene.add(rootG);
  const tap = curve([[0, TOP + 0.03, 0.005], [0.025, 0.72, 0.022], [-0.03, 0.44, 0.02], [0.02, 0.1, 0.015]]); rootG.add(taper(tap, 40, 0.055, 0.008, 12, rm)); tips.push([tap]);
  const hairs = [];
  for (let i = 0; i < 9; i++) {
    const u = 0.1 + i * 0.088, s = i % 2 ? 1 : -1, o = tap.getPointAt(u), L = (0.98 - u * 0.62) * (0.82 + 0.25 * R()), drop = 0.12 + 0.2 * R();
    const c = curve([o, V(o.x + s * L * 0.32, o.y - drop * 0.3, 0.03), V(o.x + s * L * 0.68, o.y - drop * 0.85 + 0.03 * Math.sin(i), 0.026), V(o.x + s * L, Math.max(0.05, o.y - drop * 1.35), 0.016)]);
    rootG.add(taper(c, 26, 0.022 - i * 0.0011, 0.004, 9, rm)); tips.push([tap, u, c]);
    for (const t of [0.42, 0.7]) { const a = c.getPointAt(t), q = R() < 0.5 ? 1 : -1, e = curve([a, V(a.x + s * 0.1, a.y + q * 0.055 - 0.03, 0.026), V(a.x + s * 0.23, Math.max(0.04, Math.min(0.88, a.y + q * 0.1 - 0.05)), 0.014)]); rootG.add(taper(e, 12, 0.009, 0.003, 6, rm)); }
    for (let k = 0; k < 34; k++) { const t = 0.3 + 0.7 * (k / 34), a = c.getPointAt(t), an = R() * 6.283, l = 0.02 + 0.028 * R(); hairs.push(a, V(a.x + Math.cos(an) * l, a.y + Math.sin(an) * l, a.z + 0.006)); }
  }
  const hairL = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(hairs), new THREE.LineBasicMaterial({ color: 0xf6e7c4, transparent: true, opacity: 0.65 })); hairL.raycast = () => {}; rootG.add(hairL);

  // ── газрын дээд хэсэг ──
  const sf = sunflower(), U = sf.userData, plant = U.plant; plant.scale.setScalar(K); scene.add(put(plant, 0, TOP - 0.01, 0));
  sf.traverse(o => { if (o.geometry) o.geometry.dispose(); });   // вааз хэрэггүй
  const stemC = curve([[0, 0, 0], [0.012, 0.17, 0.004], [-0.008, 0.36, -0.004], [0, 0.5, 0], [0, 0.535, 0.018]]), stemM = std(0x69ad48, { roughness: 0.6, transparent: true, opacity: 1 });
  const stem = plant.children[0]; stem.geometry = new THREE.TubeGeometry(stemC, 44, 0.0205, 20); stem.material = stemM; stem.userData.k = 'stem';
  const vessel = (dx, col) => { const m = new THREE.Mesh(new THREE.TubeGeometry(curve(stemC.getPoints(12).map(p => V(p.x + dx, p.y, p.z))), 40, 0.0058, 10), std(col, { emissive: col, emissiveIntensity: 0.4 })); m.userData.noShadow = true; m.raycast = () => {}; plant.add(m); return m; };
  const vessels = [vessel(-0.0085, 0x1f8fe0), vessel(0.0085, 0xf0a020)];
  U.leaves.forEach(l => { l.userData.k = 'leaf'; }); U.head.userData.k = 'flower';
  const leafM = U.leaves.map(l => l.children[0].material); leafM.forEach(m => { m.roughness = 0.82; m.envMapIntensity = 0.5; });
  const B = bee(); scene.add(B);

  // ── соёолж буй үр ──
  const seedG = new THREE.Group(); seedG.userData.k = 'seed'; scene.add(put(seedG, 0.86, 0.72, 0.03));
  { const t = canvasTexture(64, 64, (g, w) => { g.fillStyle = '#2a211c'; g.fillRect(0, 0, w, w); g.fillStyle = '#e9e0d2'; for (let i = 0; i < 6; i++) g.fillRect(i * 11 + 2, 0, 3.6, w); }); const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 28, 20), std(0xffffff, { map: t, roughness: 0.5 })); s.scale.set(0.62, 1.1, 0.42); s.rotation.z = 0.35; seedG.add(s); }
  const shoot = new THREE.Group(), radicle = new THREE.Group(), gm = std(0x9bd45a, { roughness: 0.55, side: THREE.DoubleSide }); seedG.add(shoot, radicle);
  shoot.add(taper(curve([[0, 0.03, 0], [0.03, 0.12, 0.008], [0.01, 0.22, 0.004], [0, 0.3, 0]]), 20, 0.013, 0.009, 10, gm)); radicle.add(taper(curve([[0, -0.04, 0], [-0.02, -0.14, 0.004], [0.02, -0.25, 0], [0, -0.34, 0]]), 20, 0.011, 0.003, 8, rm));
  const coty = [-1, 1].map(s => { const p = new THREE.Group(), l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 22, 14), gm); l.scale.set(1.15, 0.16, 0.62); l.position.x = s * 0.052; p.add(l); shoot.add(put(p, 0, 0.3, 0)); return p; });

  // ── урсгалууд: зам бүрийг 48 цэгээр урьдчилан тооцно ──
  plant.updateMatrixWorld(true);
  const LEAF = [[0.2, 0.07, 0.09], [0.22, 0.09, 0.15], [0.19, 0.06, 0.25], [0.17, 0.05, 0.31]], NP = 48;
  const stemW = y => { const p = stemC.getPoint(Math.min(1, y / 0.535)); return plant.localToWorld(p.clone()); };
  const rootPath = t => { const [m, u, c] = t, a = []; if (c) { for (let i = 10; i >= 0; i--) a.push(c.getPointAt(i / 10)); for (let i = 5; i >= 0; i--) a.push(m.getPointAt((u * i) / 6)); } else for (let i = 14; i >= 0; i--) a.push(m.getPointAt(i / 14)); return a; };
  const up = (y0, y1) => { const a = []; for (let i = 0; i <= 12; i++) a.push(stemW(y0 + ((y1 - y0) * i) / 12)); return a; };
  const leafPath = i => { const [L, d] = LEAF[i], m = U.leaves[i].children[0], a = []; for (let k = 0; k <= 8; k++) { const v = (k / 8) * 0.86; a.push(m.localToWorld(V(0, v * L, -d * v * v + 0.004))); } return a; };
  const pack = pts => curve(pts).getSpacedPoints(NP - 1), headW = plant.localToWorld(U.head.position.clone());
  const dx = (pts, d) => pts.map(p => V(p.x + d, p.y, p.z));
  const WATER = tips.map((t, i) => pack([...rootPath(t), ...dx(up(0.01, LEAF[i % 4][2]), -0.021), ...leafPath(i % 4)]));
  const SUGAR = [0, 1, 2, 3].map(i => pack([...leafPath(i).reverse(), ...dx(up(0.01, LEAF[i][2]).reverse(), 0.021), ...rootPath(tips[1 + i * 2]).reverse()])).concat([2, 3].map(i => pack([...leafPath(i).reverse(), ...dx(up(LEAF[i][2], 0.52), 0.021), headW])));
  const flow = (n, r, col, paths, sp) => {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 9), new THREE.MeshBasicMaterial({ color: col, depthTest: false, transparent: true, opacity: 0.95 }), n); im.renderOrder = 8; im.frustumCulled = false; im.raycast = () => {}; scene.add(im);
    const it = Array.from({ length: n }, (_, i) => ({ p: i % paths.length, u: (i * 0.618) % 1, s: sp * (0.85 + 0.3 * R()) })), d = new THREE.Object3D(); let vis = 0;
    return (dt, rate, on) => {
      vis += ((on ? 1 : 0) - vis) * Math.min(1, dt * 3); im.visible = vis > 0.02; if (!im.visible) return;
      it.forEach((q, i) => { q.u += q.s * rate * dt; if (q.u >= 1) { q.u -= 1; q.p = (q.p + 3) % paths.length; } const P = paths[q.p], f = q.u * (NP - 1), k = Math.min(NP - 2, Math.floor(f)); d.position.lerpVectors(P[k], P[k + 1], f - k); d.scale.setScalar(vis * Math.min(1, q.u * 14, (1 - q.u) * 9)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true;
    };
  };
  const waterF = flow(90, 0.0135, 0x4cc3ff, WATER, 0.17), sugarF = flow(54, 0.0145, 0xffc23d, SUGAR, 0.14);
  // хий: CO₂ навч руу орж, O₂ гарна; усны уур
  const gas = []; for (let i = 0; i < 4; i++) for (const [t, c, dir] of [['CO₂', '#e6edf5', -1], ['O₂', '#8dffc4', 1]]) { const s = tag(t, c, 0.13), q = leafPath(i)[5]; scene.add(s); gas.push({ s, q, dir, a: i * 1.7 + (dir > 0 ? 2.6 : 0), u: (i * 0.27 + (dir > 0 ? 0.5 : 0)) % 1 }); }
  const rays = new THREE.Group(); scene.add(rays); { const m = new THREE.MeshBasicMaterial({ color: 0xffe58a, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); for (let i = 0; i < 4; i++) { const a = sunG.position.clone(), b = leafPath(i)[5], l = a.distanceTo(b), c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.17, l, 20, 1, true), m); c.position.copy(a).lerp(b, 0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize()); c.raycast = () => {}; rays.add(c); } }
  // услагч, дуслууд
  const can = canModel(); can.userData.k = 'can'; scene.add(put(can, -1.32, 1.72, 0.1));
  const ND = 34, dropM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 10, 8), std(0x7fd4ff, { transparent: true, opacity: 0.85, roughness: 0.05 }), ND), dd = new THREE.Object3D(); dropM.frustumCulled = false; dropM.raycast = () => {}; scene.add(dropM);

  // ── төлөв ──
  let mode = 'organ', cur = '', sun = true, water = true, moist = 1, wilt = 0, day = 1, clock = 0, anim = null, msg = '', hold = 0, cheer = false, pour = 0, big2 = '';
  const known = {}, tried = {};

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' }), big = h('div', { class: 'stage-big' }, h('small'), h('b'));
  overlay.append(chip, big);
  const say = t => { if (chip.textContent !== t) chip.textContent = t; };
  const tabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Туршилтын горим' });
  const grid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Ургамлын эрхтэн' });
  const allB = button('🌻 Бүтнээр харах', () => { sfx.whoosh(); choose(''); });
  const sunB = button('', () => { sun = !sun; sfx.switch(); hold = 0; flowUI(); }), waterB = button('', () => { water = !water; sfx[water ? 'pop' : 'switch'](); hold = 0; flowUI(); });
  const row = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, sunB, waterB);
  const ask = h('div', { class: 'classify' }), tableBox = h('div', { class: 'disc' });

  function goView(k) { const [p, t] = VIEW[k || 'all']; anim = { t: reduced ? 1 : 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: V(...p), t1: V(...t) }; }
  function drawTabs() {
    tabs.replaceChildren(...[['organ', '🌻 Эрхтнүүд', 'бүтэц ба үүрэг'], ['flow', '💧 Урсгал', 'ус, нар, шим']].map(([k, t, sub]) => h('button', { class: 'seg' + (mode === k ? ' on' : ''), role: 'tab', 'aria-selected': String(mode === k), type: 'button',
      onclick: () => { if (mode === k) return; mode = k; sfx.whoosh(); show(); } }, t, h('small', null, sub))));
  }
  function drawGrid() { grid.replaceChildren(...ORGANS.map(o => h('button', { class: 'mat' + (cur === o.k ? ' on' : ''), type: 'button', 'aria-pressed': String(cur === o.k), onclick: () => choose(o.k) }, h('i', { style: `background:${o.css}` }), `${known[o.k] ? '✓ ' : ''}${o.name}`))); }
  function choose(k) {
    if (k === cur && k) return; cur = k; msg = ''; if (k) sfx.pop(); goView(k); drawGrid(); draw();
    say(k ? ORGANS.find(o => o.k === k).see : 'Эрхтэн сонгох эсвэл ургамал дээр дар. Үүргийг нь олоорой!');
  }
  const order = { root: [1, 0, 2], stem: [0, 2, 1], leaf: [2, 1, 0], flower: [1, 2, 0], seed: [0, 1, 2] };   // хариултын байрлал эрхтэн бүрд өөр
  function drawAsk() {
    const o = mode === 'organ' && ORGANS.find(x => x.k === cur); ask.style.display = o ? '' : 'none'; if (!o) return;
    const opts = [o.job, ...o.wrong], done = known[o.k], m = msg || (done ? `✓ ${o.name}: ${o.job.toLowerCase()}.` : '');
    ask.replaceChildren(...[h('p', { class: 'classify-q' }, `${o.name} ямар үүрэгтэй вэ?`), h('div', { class: 'classify-row' }, ...order[o.k].map(i => opts[i]).map(t => h('button', { class: 'choice' + (done && t === o.job ? ' ok' : ''), type: 'button', disabled: done ? true : null, onclick: () => {
      if (t === o.job) { known[o.k] = true; sfx.ok(); msg = `✓ Зөв! ${o.name}: ${o.job.toLowerCase()}.`; } else { sfx.bad(); msg = `✗ ${o.no}`; }
      drawGrid(); draw();
    } }, t))), m ? h('p', { class: m[0] === '✓' ? 'good-line' : 'bad-line' }, m) : null].filter(Boolean));
  }
  const CASES = [['11', '☀️ Нартай, 💧 устай', 'Ус дээшилж, сахар бүх эрхтэнд хүрнэ'], ['01', '🌙 Харанхуй, 💧 устай', 'Сахар үүсэхгүй, ус удаан урсана'], ['10', '☀️ Нартай, 🏜️ усгүй', 'Навч унжина, хоол бэлтгэхгүй']];
  function drawTable() {
    if (mode === 'organ') {
      const n = ORGANS.filter(o => known[o.k]).length;
      tableBox.replaceChildren(h('table', null, h('thead', null, h('tr', null, h('th', null, `Эрхтэн (${n}/5)`), h('th', null, 'Тогтолцоо'), h('th', null, 'Үүрэг'))), h('tbody', null, ...ORGANS.map(o => h('tr', { class: o.k === cur ? 'on' : null }, h('td', null, o.name), h('td', null, known[o.k] ? o.sys : '?'), h('td', null, known[o.k] ? o.short : '?'))))),
        h('p', { class: 'disc-note' }, n === 5 ? '🎉 Гайхалтай! Үндэсний тогтолцоо газар доор, найлзуурын тогтолцоо газар дээр: хоёулаа хамтран ажилладаг. Одоо «💧 Урсгал» горимыг үз.' : 'Эрхтэн бүрийг ойроос хараад үүргийг нь ол.'));
      if (n === 5 && !cheer) { cheer = true; completeLab(); }
    } else {
      const n = CASES.filter(c => tried[c[0]]).length;
      tableBox.replaceChildren(h('table', null, h('thead', null, h('tr', null, h('th', null, `Нөхцөл (${n}/3)`), h('th', null, 'Юу болов?'))), h('tbody', null, ...CASES.map(([k, t, r]) => h('tr', { class: k === `${+sun}${+water}` ? 'on' : null }, h('td', null, t), h('td', null, tried[k] ? r : '?'))))),
        h('p', { class: 'disc-note' }, n === 3 ? '🎉 Олж мэдлээ: навч хоолоо бэлтгэхэд нар, ус, нүүрсхүчлийн хий гурвуулаа хэрэгтэй. Аль нэг нь дутвал бүх ургамал зовно.' : 'Нар, усыг ээлжлэн унтрааж, ургамал хэрхэн өөрчлөгдөхийг хэдэн секунд ажигла.'));
    }
  }
  const draw = () => { drawAsk(); drawTable(); };
  function flowUI() {
    sunB.textContent = sun ? '☀️ Нар: асаалттай' : '🌙 Нар: унтарсан'; waterB.textContent = water ? '💧 Усалгаа: асаалттай' : '🏜️ Усалгаа: унтарсан'; sunB.setAttribute('aria-pressed', String(sun)); waterB.setAttribute('aria-pressed', String(water));
    say(sun && water ? 'Цэнхэр: ус үндсээс навч руу. Шар: сахар навчнаас бүх эрхтэн рүү.' : sun ? 'Усалгаа зогслоо. Хөрс хатаж байна, навчийг ажигла…' : water ? 'Харанхуй болов. Навч сахар бэлтгэж чадах болов уу?' : 'Нар ч, ус ч алга: ургамалд хамгийн хэцүү үе.'); drawTable();
  }
  function show() {
    const A = mode === 'organ'; for (const [e, on, d] of [[grid, A, ''], [allB, A, ''], [row, !A, 'flex']]) e.style.display = on ? d : 'none';
    drawTabs(); sun = water = true; hold = 0; big.firstChild.textContent = A ? 'Олсон үүрэг' : 'Хоол бэлтгэлт'; big2 = '';
    if (A) { choose(''); } else { cur = ''; goView(''); draw(); flowUI(); }
  }
  panel.append(tabs, grid, allB, row, ask, tableBox);
  drawGrid(); show();

  S.onPick(() => [rootG, stem, ...U.leaves, U.head, seedG, ...(mode === 'flow' ? [can, sunG] : [])], hit => {
    let o = hit.object; while (o && !o.userData.k && o.parent) o = o.parent; const k = o && o.userData.k; if (!k) return;
    if (k === 'can') waterB.click(); else if (k === 'sun') sunB.click(); else if (mode === 'organ') choose(k); else { sfx.pop(); say(ORGANS.find(x => x.k === k).see); }
  });

  let wormT = 0;
  S.onTick(dt => {
    clock += dt; const t = reduced ? 0 : clock, ease = (v, to, k) => v + (to - v) * Math.min(1, dt * k);
    if (anim) { anim.t = Math.min(1, anim.t + dt / 0.9); const e = anim.t < 0.5 ? 2 * anim.t * anim.t : 1 - (-2 * anim.t + 2) ** 2 / 2; camera.position.lerpVectors(anim.p0, anim.p1, e); controls.target.lerpVectors(anim.t0, anim.t1, e); if (anim.t >= 1) anim = null; }
    // ус, гэрлийн төлөв
    moist = Math.max(0, Math.min(1, moist + (water ? 0.45 : -0.3) * dt)); wilt = ease(wilt, moist < 0.35 ? 1 : 0, 1.1); day = ease(day, sun ? 1 : 0, 2.2);
    lights.forEach(x => { x.l.intensity = x.i * (0.22 + 0.78 * day); }); S.ambient(0.35 + 0.65 * day); scene.backgroundIntensity = 0.22 + 0.78 * day;
    sunM.color.setHex(0x9fb4d8).lerp(new THREE.Color(0xffe27a), day); glowS.scale.setScalar(0.01 + 2.6 * day); glowS.visible = day > 0.05; rays.children[0].material.opacity = 0.06 * day; rays.visible = (mode === 'flow' || cur === 'leaf') && day > 0.05;
    dryM.opacity = 1 - moist; dryFace.visible = dryM.opacity > 0.01;
    // ургамал: найгалт, унжилт
    U.live(t); U.leaves.forEach((l, i) => { l.children[0].rotation.x = 1.02 + 1.05 * wilt; leafM[i].color.setRGB(1, 1 - 0.12 * wilt, 1 - 0.45 * wilt); }); U.head.rotation.x = -0.12 + 0.95 * wilt; plant.rotation.x = 0.05 * wilt;
    turf.userData.wind.value = t; const clear = mode === 'flow' || cur === 'stem'; stemM.opacity = ease(stemM.opacity, clear ? 0.34 : 1, 4); stemM.depthWrite = stemM.opacity > 0.9; vessels.forEach(v => { v.visible = stemM.opacity < 0.95; });
    const F = mode === 'flow', live = wilt < 0.5;
    waterF(dt, F ? (moist > 0.3 ? (sun ? 1 : 0.35) : 0) : 1, F ? moist > 0.3 : cur === 'root' || cur === 'stem'); sugarF(dt, 1, F ? sun && live : cur === 'stem' || cur === 'leaf');
    const gs = (F ? sun && live : cur === 'leaf') ? 1 : 0;
    for (const g of gas) { g.u = (g.u + dt * 0.33) % 1; const r = 0.08 + 0.42 * (g.dir > 0 ? g.u : 1 - g.u); g.s.position.set(g.q.x + Math.cos(g.a) * r, g.q.y + 0.1 + r * 0.7, g.q.z + 0.12 + Math.abs(Math.sin(g.a)) * r * 0.6); g.s.material.opacity = ease(g.s.material.opacity, gs * Math.min(1, g.u * 5, (1 - g.u) * 5), 8); g.s.visible = g.s.material.opacity > 0.01; }
    // услагч
    pour = ease(pour, F && water ? 1 : 0, 3); can.visible = F; can.rotation.z = -0.62 * pour; dropM.visible = F && pour > 0.4;
    if (dropM.visible) { for (let i = 0; i < ND; i++) { const u = (clock * 1.35 + i / ND) % 1, k = (i * 0.618) % 1; dd.position.set(-0.72 + 0.1 * (k - 0.5) + 0.3 * u, 1.72 - (1.72 - TOP) * u * u - 0.04 * u, 0.1 + 0.1 * (((i * 7) % 11) / 11 - 0.5) - 0.12 * u); dd.scale.set(1, 1.5, 1); dd.updateMatrix(); dropM.setMatrixAt(i, dd.matrix); } dropM.instanceMatrix.needsUpdate = true; }
    // зөгий: цэцгийг тойрч, бууна
    { const a = t * 0.9, near = 0.5 + 0.5 * Math.sin(t * 0.45), r = 0.2 + 0.34 * near; B.visible = day > 0.4; B.position.set(headW.x + Math.cos(a) * r, headW.y + 0.08 + Math.sin(a * 1.7) * r * 0.7, headW.z + 0.17 + 0.2 * near + 0.05 * Math.sin(a * 2)); B.rotation.set(0, -a - Math.PI / 2, 0.15 * Math.sin(t * 3)); B.userData.fly(t); B.scale.setScalar(1.15); }
    // үр соёолох: 9 секундын мөчлөг (эхлээд үндэс, дараа нь найлзуур)
    { const q = reduced ? 1 : Math.min(1, ((clock * 0.11) % 1) * 1.35), a = Math.min(1, q * 2), b = Math.max(0, Math.min(1, q * 2 - 0.8)); radicle.scale.setScalar(Math.max(0.001, a)); shoot.scale.setScalar(Math.max(0.001, b)); coty.forEach((c, i) => { c.rotation.z = (i ? 1 : -1) * (1.35 - 1.05 * b); }); }
    clouds.forEach((c, i) => { c.position.x = c.userData.x + 0.35 * Math.sin(t * 0.08 + i); });
    if (!reduced && (wormT += dt) > 0.05) { wormT = 0; wormAt(clock); }
    // ажиглалт бүртгэх
    if (F) {
      hold += dt; const k = `${+sun}${+water}`, ok = k === '10' ? wilt > 0.8 : k === '01' ? hold > 2.6 : k === '11' ? hold > 2.6 && wilt < 0.2 : false;
      if (ok && !tried[k]) { tried[k] = true; sfx.ok(); say(k === '11' ? 'Ус, нар хоёулаа байна: навч хоол бэлтгэж, ургамал өсөж байна.' : k === '01' ? 'Харанхуйд сахар үүссэнгүй: навч хоол бэлтгэхдээ нарны энергийг ашигладаг.' : 'Ус дууссанаас навч унжив. Дахин усалбал сэргэнэ!'); drawTable(); if (CASES.every(c => tried[c[0]])) sfx.star(); }
      const v = `${sun && live ? 100 : 0}%`; if (v !== big2) big.lastChild.textContent = big2 = v;
    } else { const v = `${ORGANS.filter(o => known[o.k]).length}/5`; if (v !== big2) big.lastChild.textContent = big2 = v; }
  });
  return () => { S.dispose(); wet.dispose(); dryT.dispose(); release(); };
}

// ── Бодлогын туслахууд ──
const JOBS = [['Үндэс', 'Хөрснөөс ус, эрдэс бодис сорох'], ['Иш', 'Ус, шим тэжээлийг зөөх'], ['Навч', 'Нарны гэрлээр хоол бэлтгэх'], ['Цэцэг', 'Тоос хүртэж, үр үүсгэх'], ['Үр', 'Шинэ ургамал болж ургах']];
const FOOD = [['Лууван', 'Үндэс'], ['Манжин', 'Үндэс'], ['Байцаа', 'Навч'], ['Салат', 'Навч'], ['Өргөст хэмх', 'Үр жимс'], ['Алим', 'Үр жимс'], ['Улаан лооль', 'Үр жимс'], ['Цэцэгт байцаа', 'Цэцэг'], ['Бууцай', 'Навч'], ['Улаан лууван', 'Үндэс']];
const CUT = [['Үндсийг нь тайрчихвал', 'Ус, эрдэс бодис авч чадахгүй'], ['Бүх навчийг нь тасалчихвал', 'Хоолоо бэлтгэж чадахгүй'], ['Ишийг нь чанга боож хавчвал', 'Ус, шим тэжээл зөөгдөхгүй'], ['Бүх цэцгийг нь тасалчихвал', 'Үр үүсгэж чадахгүй']];
const some = (R, ans, pool, n = 3) => [ans, ...R.shuffle(pool.filter(x => x !== ans)).slice(0, n)];

export default {
  id: 'b-2-3',
  chapter: 'Бүлэг 2. Амьд биеийн бүтэц, амьдралын үйл ажиллагаа',
  title: 'Ургамлын эрхтэн тогтолцоо, үүрэг',
  intro: 'Залуу минь, ургамалд ам, ходоод, зүрх байхгүй. Тэгвэл яаж идэж, ууж, томордог вэ? Өнөөдөр хөрсийг нь зүсээд, ишийг нь тунгалаг болгоод, том наранцэцгийн дотор юу болж байгааг харъя!',
  goals: [
    'Үндэс, иш, навч, цэцэг, үр тус бүрийн үүргийг нэрлэх',
    'Үндэсний ба найлзуурын тогтолцоог ялгах',
    'Ус, шим тэжээл ургамлын биеэр хэрхэн зөөгддөгийг тайлбарлах',
  ],
  lab: {
    alt: 'Хөрсний зүсэлттэй наранцэцгийн үндэс, тунгалаг иш, навч, цэцэг, соёолж буй үр; ус цэнхэр, сахар шар дуслаар урсах 3D загвар',
    hint: '**🌻 Эрхтнүүд:** үндэс, иш, навч, цэцэг, үр тус бүрийг ойроос хараад үүргийг нь ол. Тавууланг нь олбол од авна. **💧 Урсгал:** нар, усыг ээлжлэн унтраагаад ургамал яахыг ажигла!',
    mount,
  },
  concepts: [
    { icon: '🌻', title: 'Хоёр тогтолцоо', text: 'Ургамлын эрхтнүүд хоёр тогтолцоонд нэгддэг. Газар доорх **үндэсний тогтолцоо**, газар дээрх **найлзуурын тогтолцоо** (иш, навч, цэцэг, үр жимс).' },
    { icon: '🫚', title: 'Үндэс', text: 'Үндэс **ус, эрдэс бодис** сорж, ургамлыг хөрсөнд **тогтооно**. Нарийн **үсэнцрүүд** нь ус сорох талбайг олон дахин ихэсгэдэг.' },
    { icon: '🎋', title: 'Иш', text: 'Ишинд хоёр төрлийн нарийн гуурс бий. Нэгээр нь **ус дээшээ**, нөгөөгөөр нь навчинд үүссэн **сахар бүх эрхтэн рүү** зөөгдөнө. Иш навч, цэцгийг **тулж** нар руу өргөнө.' },
    { icon: '🍃', title: 'Навч', text: 'Навч бол ургамлын **гал тогоо**. **Нарны гэрэл + ус + нүүрсхүчлийн хий → сахар + хүчилтөрөгч.** Үүнийг **фотосинтез** гэнэ. Навч мөн амьсгалж, усны уур гаргадаг.' },
    { icon: '🐝', title: 'Цэцэг', text: 'Цэцэг **үржих** эрхтэн. Тод өнгө, үнэрээрээ шавж татна. Тоос хүртсэний дараа цэцгээс **үр, жимс** үүсдэг.' },
    { icon: '🌱', title: 'Үр', text: 'Үрийн дотор **жижигхэн ургамал** ба нөөц тэжээл нь байдаг. Ус, дулаан, агаартай болмогц эхлээд **үндэс**, дараа нь **найлзуур** гарна.' },
  ],
  facts: [
    { label: 'Үндэс хэр урт вэ?', text: 'Эрдэмтэд ганц хөх тарианы бүх үндсийг хэмжиж үзэхэд нийлбэр урт нь **600 гаруй км** гарчээ. Энэ нь Улаанбаатараас Дархан хүрээд буцах замаас ч урт.', note: 'Үсэнцрийг оруулаагүй тооцоо шүү!' },
    { label: 'Төмс үндэс биш!', text: 'Төмс газар доор ургадаг ч **иш** юм: дээр нь нахиа («нүд») байдаг, тэндээс шинэ найлзуур ургадаг. Харин лууван, манжин бол жинхэнэ **үндэс**.', note: 'Хуучин төмсний нүднээс соёо гарсныг харсан уу?' },
    { label: 'Наранцэцгийн нууц', text: '**Залуу** наранцэцэг өдөржин нар дагаж эргээд, шөнөдөө буцаж зүүн зүг рүү харна. Томорсон наранцэцэг ихэвчлэн **зүүн зүг** рүү хараад тогтдог: өглөөний наранд халсан цэцэгт зөгий илүү ирдэг.', note: 'Навч авсан усныхаа бараг бүгдийг уур болгон гаргадаг. Энэ нь усыг дээш татдаг.' },
  ],
  examples: [
    { title: 'Ургамал хэдэн мл ус үлдээх вэ?', steps: [
      '**Өгөгдсөн:** ургамал үндсээрээ 400 мл ус сорсон. 100 мл тутмаас 98 мл нь навчаар ууршина.',
      '**Олох:** биедээ үлдээсэн ус.',
      '**Санаа:** 100 мл тутмаас 100 − 98 = 2 мл үлдэнэ.',
      '**Бодох:** 400 ÷ 100 = 4; 4 × 2 = 8 мл.',
      '**Хариу:** ердөө **8 мл** ус үлдэнэ.',
    ] },
    { title: 'Цэцэг яагаад хөх болов?', steps: [
      '**Өгөгдсөн:** иштэй цагаан цэцгийг хөх будагтай усанд тавив. Маргааш нь дэлбээ нь хөхөрсөн байв.',
      '**Олох:** будаг дэлбээнд яаж хүрсэн бэ?',
      '**Санаа:** ус ишний нарийн гуурсаар дээшилдэг.',
      '**Бодох:** ус → ишний гуурс → дэлбээ. Будаг устай хамт явсан.',
      '**Хариу:** ишний **ус зөөх гуурсаар** дээшилжээ.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Ямар үүрэгтэй вэ?', gen: R => {
        const [n, a] = R.pick(JOBS);
        return { type: 'choice', q: `**${n}** ургамалд ямар үүрэгтэй вэ?`, choices: some(R, a, JOBS.map(x => x[1])), answer: a,
          hints: ['Энэ эрхтэн хаана байрладаг вэ?', 'Лабад үүнийг ойроос хараад юу хөдөлж байсныг сана.'], solution: [`${n}: ${a.toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Аль эрхтэн бэ?', gen: R => {
        const [n, a] = R.pick(JOBS);
        return { type: 'choice', q: `Аль эрхтний үүрэг вэ: **${a.toLowerCase()}**?`, choices: some(R, n, JOBS.map(x => x[0])), answer: n,
          hints: ['Үүргийг нь гүйцэтгэхэд хаана байх нь тохиромжтой вэ?', 'Хөрсөнд үү, наранд уу, хоёрын дунд уу?'], solution: [`${a}: ${n.toLowerCase()}.`] };
      } },
      { key: 'e3', title: 'Бид юуг нь иддэг вэ?', gen: R => {
        const [n, a] = R.pick(FOOD);
        return { type: 'choice', q: `**${n}** идэхдээ бид ургамлын аль эрхтнийг иддэг вэ?`, choices: ['Үндэс', 'Навч', 'Цэцэг', 'Үр жимс'], answer: a,
          hints: ['Газар доор ургадаг уу, дээр үү? Дотор нь үр бий юу?', 'Дотроо үртэй бол үр жимс, хавтгай ногоон бол навч.'], solution: [`${n}: ургамлын ${a.toLowerCase()}.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Усны аялал', gen: R => {
        const P = ['Хөрс', 'Үндэс', 'Иш', 'Навч', 'Агаар'], i = R.int(0, 3), ans = P[i + 1];
        return { type: 'choice', q: `Ус ургамлын биеэр аялна. **${P[i]}** гэдгийн **дараа** хаана хүрэх вэ?`, choices: some(R, ans, P.filter(x => x !== P[i])), answer: ans,
          hints: ['Ус доороос дээшээ явна.', 'Хамгийн сүүлд ус уур болж навчнаас гардаг.'], solution: [`Дараалал: ${P.join(' → ').toLowerCase()}.`, `Хариу: ${ans.toLowerCase()}.`] };
      } },
      { key: 'm2', title: 'Наранцэцгийн талбай', gen: R => {
        const n = R.int(3, 12), d = R.int(3, 9);
        return { type: 'num', unit: 'л', answer: n * d, q: `Нэг том наранцэцэг өдөрт ойролцоогоор **1 литр** ус ууршуулдаг. **${n}** наранцэцэг **${d}** өдөрт хэдэн литр ус ууршуулах вэ?`,
          hints: [`Нэг өдөрт ${n} наранцэцэг ${n} л ус ууршуулна.`, `${n} × ${d} = ?`], solution: [`${n} × ${d} = ${n * d} л.`] };
      } },
      { key: 'm3', title: 'Юу болох вэ?', gen: R => {
        const [c, a] = R.pick(CUT);
        return { type: 'choice', q: `Ургамлын **${c[0].toLowerCase()}${c.slice(1)}** юу болох вэ?`, choices: some(R, a, CUT.map(x => x[1])), answer: a,
          hints: ['Энэ эрхтэн ямар үүрэгтэй байсан бэ?', 'Үүрэг нь зогсоход ургамалд юу дутах вэ?'], solution: [`${a}.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Туршилтыг тайлбарлая', gen: R => {
        const it = R.pick([
          { q: 'Навчийг тунгалаг уутаар битүүлээд наранд тавихад уутны дотор **дусал** үүсжээ. Яагаад вэ?', a: 'Навч усны уур гаргадаг', w: ['Навч шөнө усалдаг', 'Уут ус нэвтрүүлдэг', 'Үндэс уут руу ургасан'] },
          { q: 'Хоёр ижил ургамлын нэгийг нь харанхуй шүүгээнд 2 долоо хоног байлгахад **шарлаж суларчээ**. Юу дутсан бэ?', a: 'Нарны гэрэл', w: ['Хөрс', 'Үндэс', 'Зөгий'] },
          { q: 'Цагаан цэцгийг хөх будагтай усанд тавихад дэлбээ нь **хөхөрчээ**. Будаг юугаар дамжсан бэ?', a: 'Ишний ус зөөх гуурсаар', w: ['Агаараар', 'Навчны гадаргуугаар', 'Цэцгийн тоосоор'] },
          { q: 'Ургамал шилжүүлэхдээ нарийн үсэнцрүүдийг нь гэмтээхэд навч нь **унжжээ**. Яагаад вэ?', a: 'Ус сорох чадвар нь буурсан', w: ['Нарны гэрэл ихэссэн', 'Цэцэг нь хүндэрсэн', 'Иш нь ургахаа больсон'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a, hints: ['Аль эрхтэн энэ үзэгдэлд оролцож байна вэ?', 'Тэр эрхтний үүргийг сана.'], solution: [`Хариу: ${it.a.toLowerCase()}.`] };
      } },
      { key: 'h2', title: 'Үндэс ургана', gen: R => {
        const s = R.int(2, 9) * 10, v = R.int(3, 12), d = R.int(4, 10);
        return { type: 'num', unit: 'мм', answer: s + v * d, q: `Соёолсон үрийн үндэс **${s} мм** урттай байв. Өдөрт **${v} мм** ургадаг бол **${d}** хоногийн дараа хэдэн мм болох вэ?`,
          hints: [`${d} хоногт ${v} × ${d} мм нэмэгдэнэ.`, 'Эхний уртыг нэмэхээ бүү март.'], solution: [`${v} × ${d} = ${v * d} мм нэмэгдэнэ.`, `${s} + ${v * d} = ${s + v * d} мм.`] };
      } },
      { key: 'h3', title: 'Биедээ үлдээх ус', gen: R => {
        const n = R.int(2, 15);
        return { type: 'num', unit: 'мл', answer: 2 * n, q: `Ургамлын сорсон **100 мл** ус тутмаас **98 мл** нь навчаар ууршдаг. Ургамал **${n * 100} мл** ус сорвол хэдэн мл нь биед нь үлдэх вэ?`,
          hints: ['100 мл тутмаас 2 мл үлдэнэ.', `${n * 100} мл-д 100 мл хэдэн удаа багтах вэ?`], solution: ['100 − 98 = 2 мл.', `${n * 100} ÷ 100 = ${n}; ${n} × 2 = ${2 * n} мл.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Ургамлын аль эрхтэн нарны гэрлээр хоол бэлтгэдэг вэ?', choices: ['Навч', 'Үндэс', 'Цэцэг', 'Үр'], answer: 'Навч', explain: 'Навч нарны гэрэл, ус, нүүрсхүчлийн хийгээр сахар бэлтгэдэг. Үүнийг фотосинтез гэнэ.' },
    { type: 'choice', q: 'Найлзуурын тогтолцоонд аль нь **ордоггүй** вэ?', choices: ['Үндэс', 'Иш', 'Навч', 'Цэцэг'], answer: 'Үндэс', explain: 'Үндэс газар доорх үндэсний тогтолцоонд хамаарна.' },
    { type: 'choice', q: 'Ус ургамалд ямар дарааллаар явдаг вэ?', choices: ['Үндэс → иш → навч', 'Навч → иш → үндэс', 'Цэцэг → навч → иш', 'Иш → үндэс → навч'], answer: 'Үндэс → иш → навч', explain: 'Үндэс хөрснөөс ус сорж, ишээр дамжуулан навчинд хүргэдэг.' },
    { type: 'choice', q: 'Цэцэг яагаад тод өнгө, сайхан үнэртэй байдаг вэ?', choices: ['Тоос хүргэх шавж татахын тулд', 'Ус сорохын тулд', 'Хоол бэлтгэхийн тулд', 'Ургамлыг тулахын тулд'], answer: 'Тоос хүргэх шавж татахын тулд', explain: 'Зөгий, эрвээхэй цэцгээс цэцэгт тоос зөөж, үр үүсэхэд тусалдаг.' },
    { type: 'num', q: '100 мл уснаас 98 мл нь ууршвал хэдэн мл нь ургамалд үлдэх вэ?', answer: 2, unit: 'мл', explain: '100 − 98 = 2 мл.' },
  ],
  summary: [
    'Ургамал **үндэсний** ба **найлзуурын** гэсэн хоёр тогтолцоотой.',
    '**Үндэс** ус, эрдэс сорж, ургамлыг тогтооно.',
    '**Иш** усыг дээш, сахрыг бүх эрхтэн рүү зөөж, навчийг тулна.',
    '**Навч** нарны гэрэл, ус, нүүрсхүчлийн хийгээр сахар бэлтгэж, хүчилтөрөгч гаргана.',
    '**Цэцэг** үржиж үр үүсгэнэ, **үр** шинэ ургамал болж ургана.',
  ],
  links: [],
  glossary: [
    ['Эрхтэн', 'Тодорхой үүрэгтэй биеийн хэсэг: үндэс, навч г.м.'],
    ['Үндэсний тогтолцоо', 'Ургамлын газар доорх бүх үндэс.'],
    ['Найлзуурын тогтолцоо', 'Ургамлын газар дээрх хэсэг: иш, навч, цэцэг, үр жимс.'],
    ['Үсэнцэр', 'Үндэсний гадаргуугийн маш нарийн ургацаг. Ус сордог.'],
    ['Фотосинтез', 'Навч нарны гэрлээр ус, нүүрсхүчлийн хийгээс сахар бэлтгэх үйл явц.'],
    ['Эрдэс бодис', 'Хөрсөнд байдаг, ургамал өсөхөд хэрэгтэй давслаг бодис.'],
    ['Тоос хүртэх', 'Цэцгийн тоос нөгөө цэцгийн үр үүсгэх хэсэгт хүрэх үзэгдэл.'],
    ['Соёолох', 'Үрээс үндэс, найлзуур цухуйж эхлэх үе.'],
  ],
};
