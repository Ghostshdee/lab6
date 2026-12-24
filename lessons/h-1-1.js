// Хими · Бүлэг 1 · Бодис (сурах бичиг, х. 92).
// 3D лаборатори: (1) 🔬 Бөөмс — ижил бодисын (ус) хатуу, шингэн, хий төлөвийг бөөмсөөр нь үзэж, сав солих ба бүлүүрээр дарах туршилт хийнэ.
//   Шингэний бөөмсийг жинхэнэ таталцал-түлхэлцлийн хүчээр (Леннард-Жонс), хийг харимхай мөргөлдөөнөөр тооцно; хатуу нь байрандаа чичирнэ.
// (2) 🧂 Ангилах — боолт, давс, сүү, зөгийн бал, бөмбөлөг доторх агаар, ундааны бөмбөлгийг гурван төлөвт ангилна.
import { THREE, makeStage, h, button, bench, pedestal } from './kit.js';

const D0 = 0.19, R0 = D0 / 2, NS = 91, NG = 30;                    // бөөмийн голч, радиус; хатуу/шингэний ба хийн бөөмийн тоо
const TOP = 1.92, RN = 0.6, RW = 0.9, VL = 0.86;                  // савны өндөр, нарийн ба өргөн савны радиус, шингэний эзлэхүүн
const STATES = {
  s: { name: 'Хатуу', eg: 'мөс', icon: '🧊', css: '#9fe3ff', col: 0x9fe3ff },
  l: { name: 'Шингэн', eg: 'ус', icon: '💧', css: '#2f8dff', col: 0x2f8dff },
  g: { name: 'Хий', eg: 'усны уур', icon: '💨', css: '#c4b0ff', col: 0xcdbcff },
};
const FACT = {   // сав солиход ба дарахад юу болох
  s: ['Хэвээрээ', 'Хэвээрээ', 'Үгүй'], l: ['Савны хэлбэр', 'Хэвээрээ', 'Бараг үгүй'], g: ['Савыг дүүргэнэ', 'Савыг дагана', 'Тийм'],
};
const VIEWS = {
  wide: { pos: [0.5, 2.05, 5.3], target: [0, 1.13, 0] },
  narrow: { pos: [0.45, 2.5, 6.5], target: [0, 1.42, 0] },
};
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const glassy = (color, op, o = {}) => std(color, { transparent: true, opacity: op, roughness: 0.04, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide, ...o });
const put = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const cyl = (r1, r2, H, mat, n = 40) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, H, n), mat);
const lathe = (pts, mat, n = 64) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), mat);

// ── Бөөмсийн загвар (дэлгэцээс хамааралгүй) ──
// Мөсний талст: 4×4 ба 3×3 давхарга ээлжилнэ. Ус хөлдөхдөө тэлдэг тул эгнээ нь шингэнийхээс үл мэдэг сийрэг (мөс 100 мл, ус 90 мл)
const GX = 0.21, GY = 0.185;
const SITES = [];
for (let k = 0; k < 7; k++) { const n = k % 2 ? 3 : 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) SITES.push([(i - (n - 1) / 2) * GX, R0 + k * GY, (j - (n - 1) / 2) * GX]); }
const BLOCK = { w: GX * 3 + D0, h: GY * 6 + D0 };
function particles() {
  const r = rng(4242), gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
  const p = SITES.map(s => [...s]), v = SITES.map(() => [0, 0, 0]), size = SITES.map(() => 1), ph = SITES.map(() => [r() * 6, r() * 6, r() * 6]), f = SITES.map(() => [0, 0, 0]);
  const S = { p, v, size, state: 's', R: RN, lid: TOP, t: 0 };
  S.go = to => {
    const from = S.state; S.state = to;
    for (let i = 0; i < NS; i++) {
      if (to === 'g' && i < NG) { const a = r() * 6.283, z = r() * 2 - 1, q = Math.sqrt(1 - z * z), u = 0.8 + 0.7 * r(); v[i] = [u * q * Math.cos(a), u * z, u * q * Math.sin(a)]; }
      if (to === 'l') {   // хийнээс шингэрэхэд бөөмс дээрээс дусал шиг бууна
        v[i] = [gauss() * 0.2, gauss() * 0.2, gauss() * 0.2];
        if (from === 'g' && i >= NG) { const k = i - NG; p[i] = [((k % 4) - 1.5) * 0.2, 0.6 + Math.floor(k / 16) * 0.21, ((Math.floor(k / 4) % 4) - 1.5) * 0.2]; size[i] = 0.01; }
      }
    }
  };
  function walls(i, bounce) {
    const a = p[i], b = v[i], m = S.R - R0 - 0.012, q = Math.hypot(a[0], a[2]);
    if (q > m) { const x = a[0] / q, z = a[2] / q, d = b[0] * x + b[2] * z; a[0] = x * m; a[2] = z * m; if (d > 0) { b[0] -= (1 + bounce) * d * x; b[2] -= (1 + bounce) * d * z; } }
    if (a[1] < R0) { a[1] = R0; if (b[1] < 0) b[1] *= -bounce; }
    if (a[1] > S.lid - R0) { a[1] = S.lid - R0; if (b[1] > 0) b[1] *= -bounce; }
  }
  const SIG2 = (D0 / 1.12246) ** 2, EPS = 0.0926, CUT = 6.25 * SIG2;
  function forces() {
    for (const q of f) { q[0] = 0; q[1] = -1; q[2] = 0; }
    for (let i = 0; i < NS; i++) for (let j = i + 1; j < NS; j++) {
      const x = p[i][0] - p[j][0], y = p[i][1] - p[j][1], z = p[i][2] - p[j][2]; let d2 = x * x + y * y + z * z;
      if (d2 > CUT) continue;
      d2 = Math.max(d2, 0.72 * SIG2); const s6 = (SIG2 / d2) ** 3, k = (24 * EPS * (2 * s6 * s6 - s6)) / d2;
      f[i][0] += k * x; f[i][1] += k * y; f[i][2] += k * z; f[j][0] -= k * x; f[j][1] -= k * y; f[j][2] -= k * z;
    }
  }
  S.step = dt => {
    S.t += dt;
    const n = S.state === 'g' ? NG : NS;
    for (let i = 0; i < NS; i++) size[i] += ((i < n ? 1 : 0) - size[i]) * Math.min(1, dt * 4);
    if (S.state === 's') {
      const k = Math.min(1, dt * 4.5), A = 0.013;
      for (let i = 0; i < NS; i++) for (let c = 0; c < 3; c++) p[i][c] += (SITES[i][c] + A * Math.sin(S.t * (15 + c * 2.3 + (i % 5)) + ph[i][c]) - p[i][c]) * k;
    } else if (S.state === 'l') {
      const m = Math.max(1, Math.ceil(dt / 0.003)), q = dt / m, gam = 0.9, kick = Math.sqrt(2 * gam * 0.072 * q);
      for (let s = 0; s < m; s++) {
        forces();
        for (let i = 0; i < NS; i++) { for (let c = 0; c < 3; c++) { v[i][c] = Math.max(-2.2, Math.min(2.2, v[i][c] * (1 - gam * q) + f[i][c] * q + kick * gauss())); p[i][c] += v[i][c] * q; } walls(i, 0.4); }
      }
    } else {
      for (let i = 0; i < NG; i++) { for (let c = 0; c < 3; c++) p[i][c] += v[i][c] * dt; walls(i, 1); }
      for (let i = 0; i < NG; i++) for (let j = i + 1; j < NG; j++) {   // харимхай мөргөлдөөн: төв шулууны дагуух хурдаа солино
        const d = [0, 1, 2].map(c => p[i][c] - p[j][c]), l = Math.hypot(...d); if (l >= D0 || l < 1e-6) continue;
        const e = d.map(c => c / l), u = [0, 1, 2].reduce((a, c) => a + (v[i][c] - v[j][c]) * e[c], 0);
        for (let c = 0; c < 3; c++) { const o = ((D0 - l) / 2) * e[c]; p[i][c] += o; p[j][c] -= o; if (u < 0) { v[i][c] -= u * e[c]; v[j][c] += u * e[c]; } }
      }
    }
  };
  return S;
}

// ── Ангилах зүйлс ──
const THINGS = [
  { k: 'bolt', name: 'Төмөр боолт', icon: '🔩', st: 's', ok: 'Боолт ямар ч саванд хэлбэр, эзлэхүүнээ хадгална.', no: 'Боолтыг аяганд хийвэл аяганы хэлбэртэй болох уу?' },
  { k: 'milk', name: 'Сүү', icon: '🥛', st: 'l', ok: 'Сүү савныхаа хэлбэрийг авна, эзлэхүүн нь хэвээрээ.', no: 'Сүүг шилнээс тавгад хийвэл хэлбэр нь яах вэ? Хэмжээ нь өөрчлөгдөх үү?' },
  { k: 'air', name: 'Бөмбөлөг доторх агаар', icon: '🎈', st: 'g', ok: 'Агаар бөмбөлгийн дотор талыг бүхэлд нь дүүргэнэ, дарахад шахагдана.', no: 'Бөмбөлгийг дарж үз: доторх нь шахагдаж байна уу?' },
  { k: 'salt', name: 'Давс', icon: '🧂', st: 's', ok: 'Давс урсаж байгаа юм шиг асгардаг ч ширхэг бүр нь хатуу талст, хэлбэрээ хадгална.', no: 'Давс усан дусал шиг нийлж урсах уу? Нэг ширхгийг нь томруулж хар.' },
  { k: 'honey', name: 'Зөгийн бал', icon: '🍯', st: 'l', ok: 'Бал өтгөн, удаан ч урсдаг: савныхаа хэлбэрийг авна.', no: 'Балтай шилийг хазайлгаад хүлээ. Бал хэлбэрээ хадгалах уу?' },
  { k: 'soda', name: 'Ундааны бөмбөлгүүд', icon: '🥤', st: 'g', ok: 'Бөмбөлөг доторх нь нүүрсхүчлийн хий. Хөнгөн тул дээш хөөрнө.', no: 'Ундаа нь шингэн, харин бөмбөлөг ДОТОР юу байна вэ?' },
];
function buildThings() {
  const M = {}, tick = [], r = rng(99), steel = std(0xc8d0da, { metalness: 0.85, roughness: 0.28 });
  { // боолт, эрэг
    const g = new THREE.Group(), head = cyl(0.3, 0.3, 0.2, steel, 6); g.add(put(head, 0, 0.98, 0), put(cyl(0.21, 0.27, 0.05, steel, 48), 0, 1.1, 0));
    const pts = [[0, 0.02], [0.1, 0.02]]; for (let y = 0.06; y < 0.6; y += 0.05) pts.push([0.15, y], [0.118, y + 0.025]); pts.push([0.14, 0.62], [0.14, 0.9], [0, 0.9]); g.add(lathe(pts, steel, 40));
    const s = new THREE.Shape(); for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](0.29 * Math.cos(i * 1.0472), 0.29 * Math.sin(i * 1.0472)); s.closePath(); s.holes.push(new THREE.Path().absarc(0, 0, 0.14, 0, 6.2832, true));
    const nut = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 24 }), std(0xd9a94a, { metalness: 0.85, roughness: 0.3 })); nut.rotation.x = -Math.PI / 2; g.add(put(nut, 0, 0.26, 0));
    g.rotation.z = -0.22; g.position.y = 0.1; M.bolt = new THREE.Group(); M.bolt.add(g);
  }
  const cup = (R, H, op = 0.18) => lathe([[0, 0], [R * 0.86, 0], [R, H], [R - 0.022, H], [R * 0.86 - 0.02, 0.05], [0, 0.05]], glassy(0xdff1ff, op));
  { const g = new THREE.Group(); g.add(lathe([[0, 0.055], [0.345, 0.055], [0.392, 0.8], [0, 0.8]], std(0xfffaf0, { roughness: 0.35 })), cup(0.42, 1.1)); M.milk = g; }
  { // бөмбөлөг
    const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 36), std(0xff4d6d, { transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0.05 }));
    const q = b.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i) / 0.46, k = y < 0 ? 1 - 0.24 * y * y : 1; q.setXYZ(i, q.getX(i) * k, q.getY(i) * 1.18, q.getZ(i) * k); } b.geometry.computeVertexNormals();
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 20), std(0xd92f52)); const body = new THREE.Group(); body.add(b, put(knot, 0, -0.56, 0)); body.position.y = 1.12;
    const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.54, 0], [0.05, 0.36, 0.02], [-0.04, 0.18, 0], [0.03, 0.01, 0.05]].map(a => new THREE.Vector3(...a))), 24, 0.006, 6), std(0xffffff)); g.add(body, st); M.air = g;
    tick.push(t => { body.position.y = 1.12 + 0.02 * Math.sin(t * 1.6); body.rotation.z = 0.05 * Math.sin(t * 1.1); });
  }
  { // давс: жижиг шоонууд
    const g = new THREE.Group(), n = 900, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std(0xffffff, { roughness: 0.22, transparent: true, opacity: 0.93 }), n), d = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const q = Math.sqrt(r()) * 0.52, a = r() * 6.283, s = 0.028 + 0.026 * r(); d.position.set(q * Math.cos(a), 0.07 + 0.5 * Math.max(0, 1 - q / 0.54) ** 1.15 * (0.55 + 0.45 * r()), q * Math.sin(a)); d.rotation.set(r() * 3, r() * 3, r() * 3); d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
    g.add(lathe([[0, 0], [0.5, 0], [0.72, 0.13], [0.7, 0.15], [0.49, 0.045], [0, 0.045]], std(0x3c6fd1, { roughness: 0.25 })), im); M.salt = g;
    const big = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), glassy(0xffffff, 0.55, { depthWrite: true })); big.add(new THREE.LineSegments(new THREE.EdgesGeometry(big.geometry), new THREE.LineBasicMaterial({ color: 0xffffff }))); g.add(put(big, 0, 0.98, 0)); tick.push(t => { big.rotation.set(0.5, t * 0.7, 0.2); });   // нэг ширхэг, томруулсан
  }
  { // балны сав, модон халбага, дусал
    const g = new THREE.Group(), honey = std(0xf0a010, { transparent: true, opacity: 0.88, roughness: 0.08, emissive: 0x7a3c00, emissiveIntensity: 0.35 }), wood = std(0xb9834a, { roughness: 0.7 });
    g.add(lathe([[0, 0.03], [0.4, 0.03], [0.45, 0.1], [0.45, 0.5], [0, 0.5]], honey), lathe([[0, 0], [0.42, 0], [0.475, 0.08], [0.475, 0.62], [0.4, 0.7], [0.4, 0.78], [0.38, 0.78], [0.38, 0.69], [0.455, 0.61], [0.455, 0.09], [0.4, 0.025], [0, 0.025]], glassy(0xfff3d6, 0.2)));
    const dip = new THREE.Group(); dip.add(put(cyl(0.022, 0.028, 0.85, wood, 16), 0, 0.5, 0)); for (let i = 0; i < 6; i++) dip.add(put(cyl(0.1 - 0.012 * Math.abs(i - 2.5), 0.1 - 0.012 * Math.abs(i - 2.5), 0.022, wood, 28), 0, i * 0.036 - 0.02, 0)); const coat = new THREE.Mesh(new THREE.SphereGeometry(0.108, 28, 18), honey); coat.scale.y = 1.15; dip.add(put(coat, 0, 0.06, 0)); g.add(put(dip, 0, 1.02, 0)); dip.rotation.z = -0.35;
    const strand = cyl(0.02, 0.011, 1, honey, 14), drop = new THREE.Mesh(new THREE.SphereGeometry(0.036, 18, 14), honey); g.add(strand, drop); M.honey = g;
    tick.push(t => { const k = (t * 0.16) % 1, L = 0.42 * Math.min(1, k * 1.5); strand.scale.set(1.2 - 0.5 * k, Math.max(0.01, L), 1.2 - 0.5 * k); strand.position.set(0, 0.95 - L / 2, 0); drop.position.set(0, Math.max(0.5, 0.95 - L), 0); });
  }
  { // ундаа: дээш хөөрөх бөмбөлгүүд
    const g = new THREE.Group(), liq = lathe([[0, 0.055], [0.345, 0.055], [0.392, 0.85], [0, 0.85]], std(0xff7a10, { transparent: true, opacity: 0.62, roughness: 0.05, depthWrite: false, emissive: 0xb84300, emissiveIntensity: 0.55 })), n = 70;
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), std(0xffffff, { transparent: true, opacity: 0.75, roughness: 0.05, emissive: 0xffffff, emissiveIntensity: 0.25 }), n), d = new THREE.Object3D(), b = Array.from({ length: n }, () => [Math.sqrt(r()) * 0.32, r() * 6.283, r(), 0.012 + 0.02 * r(), 0.09 + 0.12 * r()]);
    const straw = cyl(0.03, 0.03, 1.35, std(0xff5a6a), 18); straw.rotation.z = -0.24; g.add(im, liq, cup(0.42, 1.1), put(straw, 0.09, 0.76, 0)); M.soda = g;
    tick.push(t => { b.forEach((q, i) => { const y = (q[2] + t * q[4]) % 1, s = q[3] * (0.6 + 0.6 * y); d.position.set(q[0] * Math.cos(q[1]) + 0.01 * Math.sin(t * 4 + i), 0.08 + y * 0.77, q[0] * Math.sin(q[1])); d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; });
  }
  return { M, tick };
}

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'];
  const S = makeStage(stage, { pos: VIEW.pos, target: VIEW.target, minDist: 2.6, maxDist: 9, bg: 0x1a1440, fov: 38 });
  const { scene } = S, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.fog = null;
  scene.add(put(bench(6.4, 4.2, { r: 0.3, base: '#241d52' }), 0, -0.19, -0.35), put(pedestal(1.16, { h: 0.15, base: '#3a2d7a', glow: 0xb79bff }), 0, -0.077, 0));
  { // ар талын тавиур: өнгөт уусмалтай колбонууд
    const wood = std(0x4b3d92, { roughness: 0.6 }), flask = [[0, 0], [0.2, 0], [0.225, 0.03], [0.075, 0.36], [0.075, 0.52], [0.095, 0.54]], fill = [[0, 0.015], [0.195, 0.015], [0.21, 0.035], [0.145, 0.2], [0, 0.2]];
    const fg = new THREE.LatheGeometry(flask.map(p => new THREE.Vector2(...p)), 36), lg = new THREE.LatheGeometry(fill.map(p => new THREE.Vector2(...p)), 36), gm = glassy(0xdfe6ff, 0.24);
    for (const y of [0.55, 1.45]) scene.add(put(new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.05, 0.5), wood), 0, y, -2.05));
    for (const x of [-2.55, 2.55]) scene.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.2, 0.5), wood), x, 0.95, -2.05));
    [0xff6b8a, 0xffc145, 0x4be0a0, 0x49b6ff, 0xc77dff, 0xff8f4a, 0x7ef0e0, 0xf472d0].forEach((c, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(fg, gm), new THREE.Mesh(lg, std(c, { roughness: 0.2, emissive: c, emissiveIntensity: 0.25 }))); scene.add(put(g, [-2.1, -1.45, 1.45, 2.1][i % 4], i < 4 ? 0.575 : 1.475, -2.05)); });
  }

  // ══ 1) БӨӨМС ══
  const G1 = new THREE.Group(), G2 = new THREE.Group(); scene.add(G1, G2);
  const P = particles(), jar = new THREE.Group(); G1.add(jar);   // сав: радиус 1-ээр зурж, x/z-ээр сунгана
  const jarGlass = lathe([[0, -0.05], [0.97, -0.05], [1.03, -0.02], [1.035, 2.2], [1.065, 2.23], [1.035, 2.25], [1, 2.22], [1, 0], [0, 0]], glassy(0xd8ecff, 0.15), 80); jarGlass.renderOrder = 3; jar.add(jarGlass);
  const rimM = new THREE.MeshBasicMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.6 });
  for (const y of [-0.035, 2.235]) { const t = new THREE.Mesh(new THREE.TorusGeometry(1.045, 0.009, 8, 90), rimM); t.rotation.x = Math.PI / 2; t.raycast = () => {}; jar.add(put(t, 0, y, 0)); }
  const piston = new THREE.Group(), steel = std(0xd6dde8, { metalness: 0.85, roughness: 0.25 }), disc = new THREE.Group(); G1.add(piston); piston.add(disc);
  disc.add(put(cyl(0.985, 0.985, 0.07, std(0x2a2f45, { roughness: 0.7 }), 64), 0, 0.035, 0), put(cyl(0.9, 0.9, 0.05, steel, 64), 0, 0.09, 0)); piston.add(put(cyl(0.05, 0.05, 1.5, steel, 24), 0, 0.85, 0), put(cyl(0.24, 0.24, 0.06, std(0xff7a4a, { roughness: 0.35 }), 40), 0, 1.6, 0));
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(R0 * 1.05, 26, 18), std(0xffffff, { roughness: 0.16, metalness: 0.02 }), NS), d = new THREE.Object3D(), tint = new THREE.Color(STATES.s.col), C = new THREE.Color(); balls.frustumCulled = false; balls.castShadow = true; G1.add(balls); balls.userData.k = 'balls';
  const shade = Array.from({ length: NS }, (_, i) => 0.86 + 0.2 * ((i * 37) % 17) / 17);
  // Нүдэнд харагдах байдал: тунгалаг мөс, ус, уур
  const ice = new THREE.Mesh(new THREE.BoxGeometry(BLOCK.w + 0.04, BLOCK.h + 0.03, BLOCK.w + 0.04), glassy(0xd6f4ff, 0.2)), iceE = new THREE.LineSegments(new THREE.EdgesGeometry(ice.geometry), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); ice.position.y = BLOCK.h / 2 + 0.005; ice.add(iceE);
  const water = cyl(0.985, 0.985, 1, glassy(0x3f9bff, 0.004), 64), surf = new THREE.Mesh(new THREE.CircleGeometry(0.985, 64), glassy(0xa8d6ff, 0.004)); surf.rotation.x = -Math.PI / 2;
  const mist = cyl(0.985, 0.985, 1, glassy(0xd9cfff, 0.004), 64);
  for (const m of [ice, water, surf, mist]) { m.raycast = () => {}; m.renderOrder = 2; G1.add(m); }
  iceE.raycast = () => {};

  // ══ 2) АНГИЛАХ ══
  const { M: MODELS, tick: LIVE } = buildThings(), turn = new THREE.Group(); turn.scale.setScalar(1.18); G2.add(turn);
  for (const x of THINGS) { MODELS[x.k].userData.k = x.k; turn.add(MODELS[x.k]); }
  // Томруулдаг шил: зөв хариулахад бөөмсийг харуулна
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const lensTex = new THREE.CanvasTexture(cv); lensTex.colorSpace = THREE.SRGBColorSpace;
  const lens = new THREE.Group(), face = new THREE.Mesh(new THREE.CircleGeometry(0.42, 56), new THREE.MeshBasicMaterial({ map: lensTex })), ringL = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.035, 14, 64), std(0xf0c14a, { metalness: 0.8, roughness: 0.25 })), hand = cyl(0.045, 0.055, 0.55, std(0x5a3320, { roughness: 0.5 }), 20);
  hand.position.set(0.5, -0.56, 0); hand.rotation.z = 0.73; lens.add(face, ringL, hand); G2.add(put(lens, 1.14, 1.12, 0.5)); lens.rotation.y = -0.18; lens.userData.k = 'lens';
  const R1 = rng(7), dots = { s: [], l: [], g: [] };
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) dots.s.push([32 + x * 32, 32 + y * 32, R1() * 6]);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) dots.l.push([16 + x * 33 + (y % 2) * 15 + (R1() - 0.5) * 13, 18 + y * 31 + (R1() - 0.5) * 13, R1() * 6]);
  for (let i = 0; i < 8; i++) dots.g.push([R1() * 256, R1() * 256, R1() * 6]);
  function drawLens(k, t) {
    const g = cv.getContext('2d'); g.fillStyle = k ? '#1c1650' : '#2a2168'; g.fillRect(0, 0, 256, 256);
    if (!k) { g.fillStyle = '#d9ccff'; g.font = 'bold 150px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 128, 138); }
    else for (const [x, y, q] of dots[k]) {
      const X = k === 's' ? x + 1.8 * Math.sin(t * 19 + q) : k === 'l' ? x + 9 * Math.sin(t * 1.3 + q) + 4 * Math.sin(t * 2.9 + q * 2) : ((x + t * 95 * Math.cos(q)) % 256 + 256) % 256;
      const Y = k === 's' ? y + 1.8 * Math.cos(t * 17 + q) : k === 'l' ? y + 8 * Math.cos(t * 1.1 + q * 1.7) : ((y + t * 95 * Math.sin(q)) % 256 + 256) % 256;
      const gr = g.createRadialGradient(X - 5, Y - 5, 1, X, Y, 15); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, STATES[k].css); gr.addColorStop(1, '#223a8c'); g.fillStyle = gr; g.beginPath(); g.arc(X, Y, 14.5, 0, 7); g.fill();
    }
    lensTex.needsUpdate = true;
  }

  // ── төлөв ──
  let mode = 'atoms', wide = false, act = '', st = 's', clock = 0, level = VL / (Math.PI * RN * RN), held = 0, cur = 'bolt', msg2 = '', msgA = '', why = false, cheer = false, lensT = 0;
  const seen = { s: {}, l: {}, g: {} }, sorted = {};
  const ml = () => (st === 's' ? 100 : st === 'l' ? Math.round((VL * 100) / 10) * 10 : Math.round((Math.PI * P.R * P.R * P.lid * 100) / 10) * 10);

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' }), big = h('div', { class: 'stage-big' }, h('small'), h('b'));
  overlay.append(chip, big);
  const say = t => { if (chip.textContent !== t) chip.textContent = t; };
  const tabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Туршилтын горим' });
  const stGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Төлөв' }), thGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Ангилах зүйл' });
  const jarB = button('🔄 Сав солих', () => swap()), pressB = button('⬇ Бүлүүрээр дарах', () => press());
  const row = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, jarB, pressB);
  const ask = h('div', { class: 'classify' }), tableBox = h('div', { class: 'disc' });

  function drawTabs() {
    tabs.replaceChildren(...[['atoms', '🔬 Бөөмс', 'гурван төлөв'], ['sort', '🧂 Ангилах', 'аль төлөв вэ?']].map(([k, t, sub]) => h('button', { class: 'seg' + (mode === k ? ' on' : ''), role: 'tab', 'aria-selected': String(mode === k), type: 'button',
      onclick: () => { if (mode === k) return; mode = k; sfx.whoosh(); show(); } }, t, h('small', null, sub))));
  }
  function drawStates() {
    stGrid.replaceChildren(...Object.entries(STATES).map(([k, x]) => h('button', { class: 'mat' + (st === k ? ' on' : ''), type: 'button', 'aria-pressed': String(st === k), onclick: () => { if (st !== k) setState(k); } }, h('i', { style: `background:${x.css}` }), `${x.name} (${x.eg})`)));
  }
  function drawThings() {
    thGrid.replaceChildren(...THINGS.map(x => h('button', { class: 'mat' + (cur === x.k ? ' on' : ''), type: 'button', 'aria-pressed': String(cur === x.k), onclick: () => { if (cur === x.k) return; cur = x.k; msg2 = ''; sfx.pop(); show2(); } }, `${sorted[x.k] ? '✓ ' : ''}${x.icon} ${x.name}`)));
  }
  const ready = () => Object.values(seen).every(x => x.jar && x.press);
  function question(q, opts, msg, ok, on) {
    ask.style.display = ''; ask.replaceChildren(...[h('p', { class: 'classify-q' }, q), h('div', { class: 'classify-row' }, ...opts.map(([k, t]) => h('button', { class: 'choice' + (ok === k ? ' ok' : ''), type: 'button', disabled: ok ? true : null, onclick: () => on(k) }, t))), msg ? h('p', { class: msg[0] === '✓' ? 'good-line' : 'bad-line' }, msg) : null].filter(Boolean));
  }
  function draw() {
    if (mode === 'atoms') {
      if (ready()) question('Хийг шахаж болдог атал шингэнийг бараг шахаж болдоггүй. Яагаад вэ?', [['a', 'Хийн бөөмс зөөлөн'], ['b', 'Хийн бөөмсийн хооронд зай их'], ['c', 'Хийн бөөм жижигхэн']], msgA, why ? 'b' : '', k => {
        if (k === 'b') { why = true; sfx.ok(); msgA = '✓ Зөв! Хийн бөөмсийн хооронд их зай бий, дарахад тэр зай багасна. Шингэн, хатуу бодист тийм чөлөөтэй зай бараг байдаггүй.'; draw(); completeLab(); }
        else { sfx.bad(); msgA = k === 'a' ? '✗ Мөс, ус, уур гурвуулаа ижил бөөмтэй. Тэдний хоорондох зайг харьцуул.' : '✗ Усны бөөмийн хэмжээ төлөвөөс хамаарахгүй. Юу нь өөр байна вэ?'; draw(); }
      }); else ask.style.display = 'none';
      const n = Object.values(seen).filter(x => x.jar && x.press).length;
      tableBox.replaceChildren(h('table', null, h('thead', null, h('tr', null, h('th', null, `Төлөв (${n}/3)`), h('th', null, 'Хэлбэр'), h('th', null, 'Эзлэхүүн'), h('th', null, 'Шахагдах уу?'))),
        h('tbody', null, ...Object.entries(STATES).map(([k, x]) => h('tr', { class: k === st ? 'on' : null }, h('td', null, `${x.icon} ${x.name}`), h('td', null, seen[k].jar ? FACT[k][0] : '?'), h('td', null, seen[k].jar ? FACT[k][1] : '?'), h('td', null, seen[k].press ? FACT[k][2] : '?'))))),
        h('p', { class: 'disc-note' }, why ? '🎉 Гайхалтай! Бөөмс нь ижил, ялгаа нь зай ба хөдөлгөөнд. Одоо «🧂 Ангилах» горимыг үз.' : 'Төлөв бүрд сав сольж, бүлүүрээр дарж үзээд хүснэгтийг бөглө.'));
    } else {
      const x = THINGS.find(q => q.k === cur), n = THINGS.filter(q => sorted[q.k]).length;
      question(`${x.icon} ${x.name} аль төлөвт байна вэ?`, Object.entries(STATES).map(([k, s]) => [k, s.name]), msg2 || (sorted[cur] ? `✓ ${x.ok}` : ''), sorted[cur] ? x.st : '', k => {
        if (k === x.st) { sorted[cur] = true; sfx.ok(); msg2 = `✓ ${x.ok}`; say(`${x.icon} ${x.name}: ${STATES[k].name.toLowerCase()}. Томруулдаг шилээр бөөмсийг нь хар!`); } else { sfx.bad(); msg2 = `✗ ${x.no}`; }
        drawThings(); draw(); score();
      });
      if (n === 6 && !cheer) { cheer = true; sfx.star(); }
      tableBox.replaceChildren(h('table', null, h('thead', null, h('tr', null, h('th', null, 'Төлөв'), h('th', null, `Ангилсан (${n}/6)`))), h('tbody', null, ...Object.entries(STATES).map(([k, s]) => h('tr', null, h('td', null, `${s.icon} ${s.name}`), h('td', null, THINGS.filter(q => sorted[q.k] && q.st === k).map(q => q.name).join(', ')))))),
        h('p', { class: 'disc-note' }, n === 6 ? '🎉 Зургууланг нь зөв ангиллаа! Урсах эсэхээр нь биш, ширхэг бүр нь хэлбэрээ хадгалж байгаа эсэхээр нь шийддэг.' : 'Давс, зөгийн бал хоёр хууртаж магадгүй. Сайн бод!'));
    }
  }
  function score() { const n = THINGS.filter(q => sorted[q.k]).length; big.firstChild.textContent = 'Ангилсан'; big.lastChild.textContent = `${n}/6`; }
  const SAY = { s: '🧊 Хатуу: бөөмс эгнээгээ хадгалж, байрандаа чичирнэ.', l: '💧 Шингэн: бөөмс ойрхон ч бие биеэ тойрон гулсаж урсана.', g: '💨 Хий: бөөмс хол хол, бүх зүгт чөлөөтэй нисэж савыг дүүргэнэ.' };
  function setState(k) {
    st = k; act = ''; P.go(k); pressB.textContent = '⬇ Бүлүүрээр дарах'; if (P.lid < TOP) act = 'up';
    sfx[k === 's' ? 'glass' : k === 'l' ? 'pop' : 'whoosh'](); say(SAY[k]); drawStates(); draw();
  }
  function swap() { wide = !wide; held = 1.5; sfx.glass(); say(wide ? 'Савыг өргөн болгож байна. Хэлбэр, эзлэхүүнийг ажигла…' : 'Савыг нарийн болгож байна. Хэлбэр, эзлэхүүнийг ажигла…'); }
  function press() { if (act === 'down' || P.lid < TOP - 0.01) { act = 'up'; pressB.textContent = '⬇ Бүлүүрээр дарах'; sfx.click(); say('Бүлүүрийг суллалаа.'); } else { act = 'down'; pressB.textContent = '⬆ Суллах'; sfx.thud(); say('Бүлүүр доошилж байна…'); } }
  const JAR = { s: 'Мөсний хэлбэр ч, эзлэхүүн ч өөрчлөгдсөнгүй: 100 мл хэвээрээ.', l: 'Ус шинэ савныхаа хэлбэрийг авлаа, эзлэхүүн нь хэвээрээ.', g: 'Уур шинэ савыг бүхэлд нь дүүргэлээ. Эзлэхүүн нь савны эзлэхүүнтэй тэнцэнэ.' };
  const PRESS = { s: 'Мөс шахагдсангүй: бөөмс эгнээгээ хатуу барьж, ойртох зай алга.', l: 'Ус бараг шахагдсангүй: бөөмсийн хооронд зай бараг алга.', g: 'Уур шахагдлаа! Бөөмсийн хоорондох зай багасав.' };
  function show2() { for (const x of THINGS) MODELS[x.k].visible = x.k === cur; const x = THINGS.find(q => q.k === cur); say(sorted[cur] ? `${x.icon} ${x.name}: ${STATES[x.st].name.toLowerCase()}.` : `${x.icon} ${x.name}. Хэлбэрээ хадгалах уу, урсах уу, савыг дүүргэх үү?`); drawLens(sorted[cur] ? x.st : null, clock); drawThings(); draw(); score(); }
  function show() {
    const A = mode === 'atoms'; G1.visible = A; G2.visible = !A;
    for (const [e, on, dsp] of [[stGrid, A, ''], [row, A, 'flex'], [thGrid, !A, '']]) e.style.display = on ? dsp : 'none';
    drawTabs(); if (A) { big.firstChild.textContent = 'Эзлэхүүн'; say(SAY[st]); drawStates(); draw(); } else show2();
  }
  panel.append(tabs, stGrid, row, thGrid, ask, tableBox);
  show();

  S.onPick(() => (mode === 'atoms' ? [balls, jarGlass] : [MODELS[cur], lens]), hit => {
    sfx.pop();
    if (mode === 'atoms') say(SAY[st]);
    else { let o = hit.object; while (o && !o.userData.k && o.parent) o = o.parent; if (o && o.userData.k === 'lens') say(sorted[cur] ? SAY[THINGS.find(q => q.k === cur).st] : 'Томруулдаг шил: зөв хариулбал бөөмс харагдана.'); }
  });

  S.onTick(raw => {
    clock += raw;
    if (mode === 'sort') {
      if (!reduced) { turn.rotation.y = 0.35 * Math.sin(clock * 0.5); for (const f of LIVE) f(clock); }
      const x = THINGS.find(q => q.k === cur); lensT += raw; if (sorted[cur] && lensT > 0.06 && !reduced) { lensT = 0; drawLens(x.st, clock); }
      return;
    }
    const goalR = wide ? RW : RN; P.R += Math.max(-raw * 0.35, Math.min(raw * 0.35, goalR - P.R));
    const lvl = VL / (Math.PI * P.R * P.R); level = lvl;
    const stopY = st === 's' ? BLOCK.h + 0.02 : st === 'l' ? lvl + 0.03 : 0.64;
    if (act === 'down') {
      P.lid = Math.max(stopY, P.lid - raw * 0.95);
      if (P.lid <= stopY + 1e-4) { act = 'held'; sfx.thud(); say(PRESS[st]); if (!seen[st].press) { seen[st].press = true; draw(); } }
    } else if (act === 'up') { P.lid = Math.min(TOP, P.lid + raw * 1.3); if (P.lid >= TOP) act = ''; }
    else if (act === 'held') P.lid = st === 'g' ? P.lid : Math.max(P.lid, stopY);
    if (held > 0) { held -= raw; if (held <= 0 && Math.abs(P.R - goalR) > 0.002) held = 0.1; else if (held <= 0) { say(JAR[st]); sfx.pop(); if (!seen[st].jar) { seen[st].jar = true; draw(); } } }
    P.step(raw);
    tint.lerp(C.set(STATES[st].col), Math.min(1, raw * 3));
    for (let i = 0; i < NS; i++) { d.position.set(...P.p[i]); d.scale.setScalar(Math.max(0.0001, P.size[i])); d.updateMatrix(); balls.setMatrixAt(i, d.matrix); balls.setColorAt(i, C.copy(tint).multiplyScalar(shade[i])); }
    balls.instanceMatrix.needsUpdate = true; balls.instanceColor.needsUpdate = true;
    jar.scale.set(P.R, 1, P.R); disc.scale.set(P.R, 1, P.R); piston.position.y = P.lid;
    const fade = (o, on, to) => { const m = o.material; m.opacity += ((on ? to : 0) - m.opacity) * Math.min(1, raw * 3); o.visible = m.opacity > 0.004; };
    fade(ice, st === 's', 0.2); fade(iceE, st === 's', 0.55); fade(water, st === 'l', 0.17); fade(surf, st === 'l', 0.3); fade(mist, st === 'g', 0.07);
    const w = P.R * 0.99; water.scale.set(w, lvl, w); water.position.y = lvl / 2; surf.scale.set(w, w, 1); surf.position.y = lvl; mist.scale.set(w, P.lid, w); mist.position.y = P.lid / 2;
    const t = `${ml()}\u00a0мл`; if (big.lastChild.textContent !== t) big.lastChild.textContent = t;
  });
  return () => S.dispose();
}

// ── Бодлогын туслахууд ──
const NAMES = ['Хатуу', 'Шингэн', 'Хий'];
const LIST = [['Мөс', 0], ['Чулуу', 0], ['Алтан бөгж', 0], ['Элсний нэг ширхэг', 0], ['Элсэн чихрийн талст', 0], ['Модон ширээ', 0], ['Сүү', 1], ['Ургамлын тос', 1], ['Бензин', 1], ['Зөгийн бал', 1], ['Борооны дусал', 1], ['Термометрийн спирт', 1],
  ['Агаар', 2], ['Бөмбөлөг доторх гели', 2], ['Амьсгалын хүчилтөрөгч', 2], ['Ундааны бөмбөлөг доторх нүүрсхүчлийн хий', 2], ['Дугуйн доторх агаар', 2]];
const PROPS = [
  { q: 'Хэлбэр нь ч, эзлэхүүн нь ч тогтмол', a: 0 }, { q: 'Савныхаа хэлбэрийг авдаг, эзлэхүүн нь тогтмол', a: 1 }, { q: 'Савыг бүхэлд нь дүүргэдэг, эзлэхүүн нь савыг дагана', a: 2 }, { q: 'Амархан шахагддаг', a: 2 }, { q: 'Урсдаг боловч бараг шахагддаггүй', a: 1 }, { q: 'Урсдаггүй, саванд хийхэд хэлбэр нь өөрчлөгддөггүй', a: 0 },
];
const PARTS = [
  { q: 'Бөөмс ойрхон эгнэж, байрандаа чичирнэ', a: 0 }, { q: 'Бөөмс ойрхон, бие биеэ тойрон гулсана', a: 1 }, { q: 'Бөөмс хоорондоо маш хол, бүх зүгт чөлөөтэй нисэнэ', a: 2 },
  { q: 'Бөөмсийн байрлал тогтмол эмх цэгцтэй', a: 0 }, { q: 'Бөөмс ойрхон ч байраа байнга сольдог', a: 1 }, { q: 'Бөөмсийн хоорондох зай нь бөөмийн хэмжээнээс олон дахин их', a: 2 },
];
const which = (R, pool, title, hint) => () => { const x = R.pick(pool); return { type: 'choice', q: `**${x.q}.** ${title}`, choices: NAMES, answer: NAMES[x.a], hints: hint, solution: [`${x.q}: энэ бол ${NAMES[x.a].toLowerCase()} төлөвийн шинж.`] }; };

export default {
  id: 'h-1-1',
  chapter: 'Бүлэг 1. Бодисын төлөв, төлөвийн шилжилт',
  title: 'Бодис',
  intro: 'Залуу минь, мөс, ус, уур гурав нэг л бодис гэвэл итгэх үү? Ялгаа нь нүдэнд харагдахгүй жижиг бөөмс нь хэрхэн байрлаж, яаж хөдөлж байгаад л оршдог. Өнөөдөр бөөмсийг томруулж, сав сольж, бүлүүрээр дарж туршъя!',
  goals: [
    'Бодис маш жижиг бөөмсөөс тогтдогийг тайлбарлах',
    'Хатуу, шингэн, хий төлөвийг хэлбэр, эзлэхүүн, шахагдах чанараар нь ялгах',
    'Гурван төлөвийн ялгааг бөөмсийн зай, хөдөлгөөнөөр тайлбарлах',
  ],
  lab: {
    alt: 'Шилэн саванд бөөмс хатуу үед эгнэж чичрэх, шингэн үед урсах, хий үед чөлөөтэй нисэхийг харуулж, бүлүүрээр дардаг 3D загвар',
    hint: '**🔬 Бөөмс:** төлөв бүрийг сонгоод сав сольж, бүлүүрээр дарж үзээд хүснэгтийг бөглө. Дараа нь асуултад хариулбал од авна. **🧂 Ангилах:** зургаан зүйлийг хатуу, шингэн, хий гэж ангил. Давс, бал хоёрт болгоомжтой!',
    mount,
  },
  concepts: [
    { icon: '⚛️', title: 'Бодис ба бөөмс', text: 'Биднийг хүрээлсэн бүх биет **бодисоос** тогтоно: халбага нь төмрөөс, цонх нь шилнээс. Бодис бүр нүдэнд харагдахгүй маш жижиг **бөөмсөөс** тогтдог, тэд хэзээ ч зогсдоггүй.' },
    { icon: '🧊', title: 'Хатуу', text: 'Бөөмс ойрхон, **эмх цэгцтэй эгнэж**, байрандаа **чичирнэ**. Тиймээс хатуу бодисын **хэлбэр ч, эзлэхүүн ч** тогтмол, бараг шахагдахгүй.' },
    { icon: '💧', title: 'Шингэн', text: 'Бөөмс **ойрхон** ч бие биеэ тойрон **гулсана**. Тиймээс шингэн урсаж, **савныхаа хэлбэрийг** авна. **Эзлэхүүн** нь тогтмол, бараг шахагдахгүй.' },
    { icon: '💨', title: 'Хий', text: 'Бөөмс **хол хол**, бүх зүгт **чөлөөтэй нисэнэ**. Хий савыг **бүхэлд нь дүүргэнэ**, зайтай учраас амархан **шахагдана**.' },
    { icon: '🔁', title: 'Бөөм нь ижил', text: 'Мөс, ус, усны уур гурвуулаа **ижил бөөмсөөс** тогтоно. Төлөв солигдоход бөөм нь өөрчлөгдөхгүй, зөвхөн **зай ба хөдөлгөөн** нь өөрчлөгдөнө. Ус онцгой: хөлдөхдөө бага зэрэг тэлдэг, тиймээс мөс усан дээр хөвдөг.' },
    { icon: '🧂', title: 'Хуурмаг шингэн', text: 'Элс, давс, гурил асгарахдаа урсах мэт боловч **ширхэг бүр нь хатуу**. Харин зөгийн бал өтгөн ч бүхлээрээ урсдаг тул **шингэн**.' },
  ],
  facts: [
    { label: 'Нэг дусал ус', text: 'Ганц дусал усанд **тэрбумыг тэрбум дахин** авснаас ч олон бөөм бий. Дэлхийн бүх хүн секундэд нэгийг тоолсон ч дуусгахад **хэдэн мянган жил** хэрэгтэй.', note: 'Бөөмс тийм жижиг учраас бид бодисыг цул юм шиг хардаг.' },
    { label: 'Уур хэр их зай эзлэх вэ?', text: '**1 литр** ус бүгд уурших үед **1700 орчим литр** уур болно. Бөөм нь нэмэгдээгүй, хоорондох зай нь л ихэссэн.', note: 'Тиймээс буцалж буй данхны таг тогшиж хөдөлдөг.' },
    { label: 'Хамгийн удаан дусал', text: '1927 онд Австралид **давирхайг** юүлүүрт хийж дусаах туршилт эхлүүлжээ. Алхаар цохиход хагардаг ч давирхай үнэндээ маш өтгөн шингэн: эхний 90 орчим жилд ердөө **9 дусал** унасан.', note: 'Нар, аянгын цахилгаанд бодис дөрөв дэх төлөв болох **плазм** хэлбэртэй байдаг.' },
  ],
  examples: [
    { title: 'Чулууны эзлэхүүнийг усаар хэмжих', steps: [
      '**Өгөгдсөн:** хэмжээст саванд 120 мл ус байна. Чулуу живүүлэхэд ус 155 мл хүртэл өгсөв.',
      '**Олох:** чулууны эзлэхүүн.',
      '**Санаа:** хатуу биетийн эзлэхүүн өөрчлөгдөхгүй: чулуу өөрийнхөө эзлэхүүнтэй тэнцүү усыг түрнэ. 1 мл = 1 см³.',
      '**Бодох:** 155 − 120 = 35.',
      '**Хариу:** чулууны эзлэхүүн **35 см³**.',
    ] },
    { title: 'Нууц бодис аль төлөвт байна вэ?', steps: [
      '**Өгөгдсөн:** бодисыг том саванд хийхэд хэлбэр нь өөрчлөгдөв, эзлэхүүн нь 200 мл хэвээр байв.',
      '**Олох:** бодисын төлөв.',
      '**Санаа:** хэлбэр ба эзлэхүүнийг тус тусад нь шалга.',
      '**Бодох:** хэлбэр өөрчлөгдсөн → хатуу биш. Эзлэхүүн хэвээрээ → хий биш.',
      '**Хариу:** **шингэн**.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Аль төлөв вэ?', gen: R => {
        const [n, a] = R.pick(LIST);
        return { type: 'choice', q: `**${n}** ${n === 'Мөс' ? 'хөлдөөгчид' : 'тасалгааны энгийн нөхцөлд'} аль төлөвт байдаг вэ?`, choices: NAMES, answer: NAMES[a],
          hints: ['Хэлбэрээ хадгалдаг уу, урсдаг уу, савыг дүүргэдэг үү?', 'Хэлбэрээ хадгалбал хатуу, урсаад савны хэлбэр авбал шингэн, савыг бүхэлд нь дүүргэвэл хий.'],
          solution: [`${n}: ${['хэлбэрээ хадгалдаг', 'урсаж, савныхаа хэлбэрийг авдаг', 'савыг бүхэлд нь дүүргэдэг'][a]}.`, `Хариу: ${NAMES[a].toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Шинжээр нь таних', gen: R => which(R, PROPS, 'Энэ аль төлөвийн шинж вэ?', ['Сав солиход хэлбэр, эзлэхүүн нь яах вэ?', 'Лабын хүснэгтээ сана.'])() },
      { key: 'e3', title: 'Бөөмсөөр нь таних', gen: R => which(R, PARTS, 'Энэ аль төлөв вэ?', ['Бөөмс хэр ойрхон, яаж хөдөлж байна вэ?', 'Чичирнэ, гулсана, нисэнэ: гурвын аль нь вэ?'])() },
    ],
    mid: [
      { key: 'm1', title: 'Сав солиход', gen: R => {
        const v = R.int(3, 18) * 50, b = R.pick([1, 2, 3, 5]);
        return { type: 'num', unit: 'мл', answer: v, q: `**${v} мл** сүүг **${b} литрийн** саванд хийв. Сүүний эзлэхүүн одоо хэдэн мл вэ?`,
          hints: ['Сүү шингэн: хэлбэр нь өөрчлөгдөнө.', 'Шингэний эзлэхүүн савнаас хамаардаг уу?'], solution: ['Шингэний эзлэхүүн тогтмол, зөвхөн хэлбэр нь савыг дагана.', `Хариу: ${v} мл.`] };
      } },
      { key: 'm2', title: 'Аягануудад хуваах', gen: R => {
        const c = R.pick([100, 150, 200, 250]), n = R.int(3, 9);
        return { type: 'num', unit: 'аяга', answer: n, q: `Данханд **${c * n} мл** цай байна. **${c} мл**-ийн аягыг дүүргэвэл хэдэн аяга гарах вэ?`,
          hints: ['Цай хэдэн аяганд хуваагдсан ч нийт эзлэхүүн нь өөрчлөгдөхгүй.', `${c * n} ÷ ${c} = ?`], solution: [`${c * n} ÷ ${c} = ${n} аяга.`] };
      } },
      { key: 'm3', title: 'Хий хаашаа багтах вэ?', gen: R => {
        const a = R.int(1, 5), b = R.int(a + 2, 20);
        return { type: 'num', unit: 'л', answer: b, q: `**${a} литрийн** баллоны доторх хийг бүгдийг нь хоосон **${b} литрийн** саванд шилжүүлэв. Хий одоо хэдэн литр эзлэхүүнтэй вэ?`,
          hints: ['Хий савыг хэрхэн дүүргэдэг вэ?', 'Хийн эзлэхүүн савны эзлэхүүнтэй тэнцүү.'], solution: ['Хий савыг бүхэлд нь дүүргэнэ.', `Хариу: ${b} л.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Живүүлж хэмжих', gen: R => {
        const a = R.int(8, 30) * 10, v = R.int(12, 78);
        return { type: 'num', unit: 'см³', answer: v, q: `Хэмжээст саванд **${a} мл** ус байв. Төмөр түлхүүр живүүлэхэд **${a + v} мл** болов. Түлхүүрийн эзлэхүүн хэдэн см³ вэ? (1 мл = 1 см³)`,
          hints: ['Түлхүүр өөрийнхөө эзлэхүүнтэй тэнцүү усыг дээш түрнэ.', `${a + v} − ${a} = ?`], solution: [`${a + v} − ${a} = ${v} мл = ${v} см³.`] };
      } },
      { key: 'h2', title: 'Шавраар баримал хийх', gen: R => {
        const x = R.int(2, 6), y = R.int(2, 6), z = R.int(2, 8), s = R.pick(['бөмбөлөг', 'туулай', 'могой', 'аяга']);
        return { type: 'num', unit: 'см³', answer: x * y * z, q: `**${x} см × ${y} см × ${z} см** хэмжээтэй баримлын шаврыг бүтнээр нь ашиглан ${s} хийв. Баримлын эзлэхүүн хэдэн см³ вэ?`,
          hints: ['Шавар хатуу: хэлбэрийг нь гараараа өөрчилсөн ч эзлэхүүн нь хэвээрээ.', `${x} × ${y} × ${z} = ?`], solution: [`Анхны эзлэхүүн: ${x} × ${y} × ${z} = ${x * y * z} см³.`, 'Хэлбэр өөрчлөгдсөн ч эзлэхүүн өөрчлөгдөөгүй.'] };
      } },
      { key: 'h3', title: 'Нууц бодис', gen: R => {
        const a = R.int(0, 2), v = R.int(2, 9) * 100, w = v + R.int(2, 9) * 100;
        const q = [`Хаалттай саванд байсан бодисыг ${w} мл саванд шилжүүлэхэд хэлбэр нь ч, ${v} мл эзлэхүүн нь ч өөрчлөгдсөнгүй.`, `Бодисыг ${w} мл саванд шилжүүлэхэд хэлбэр нь өөрчлөгдөв. Эзлэхүүн нь ${v} мл хэвээр байв.`, `Бодис ${v} мл савыг дүүргэж байв. ${w} мл хоосон саванд шилжүүлэхэд ${w} мл болов.`][a];
        return { type: 'choice', q: `${q} Бодис аль төлөвт байна вэ?`, choices: NAMES, answer: NAMES[a],
          hints: ['Эхлээд хэлбэрийг, дараа нь эзлэхүүнийг шалга.', 'Хоёулаа хэвээрээ бол хатуу. Зөвхөн хэлбэр өөрчлөгдвөл шингэн. Хоёулаа өөрчлөгдвөл хий.'],
          solution: [['Хэлбэр, эзлэхүүн хоёулаа хэвээрээ.', 'Хэлбэр өөрчлөгдсөн, эзлэхүүн хэвээрээ.', 'Хэлбэр, эзлэхүүн хоёулаа савыг дагасан.'][a], `Хариу: ${NAMES[a].toLowerCase()}.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Мөс, ус, усны уур гурвын бөөм яаж ялгаатай вэ?', choices: ['Бөөм нь ижил, зай ба хөдөлгөөн нь өөр', 'Мөсний бөөм хатуу, усных зөөлөн', 'Уурын бөөм хамгийн том', 'Ус бөөмгүй'], answer: 'Бөөм нь ижил, зай ба хөдөлгөөн нь өөр', explain: 'Төлөв солигдоход бөөм нь өөрчлөгддөггүй. Бөөмсийн хоорондох зай, хөдөлгөөн нь л өөрчлөгдөнө.' },
    { type: 'choice', q: 'Аль төлөвийг **хамгийн амархан** шахаж болох вэ?', choices: ['Хий', 'Шингэн', 'Хатуу', 'Бүгд адилхан'], answer: 'Хий', explain: 'Хийн бөөмсийн хооронд их зай байдаг тул дарахад ойртож чадна.' },
    { type: 'choice', q: 'Давс яагаад **хатуу** бодис вэ?', choices: ['Ширхэг бүр нь хэлбэрээ хадгалдаг', 'Цагаан өнгөтэй', 'Асгахад урсдаг', 'Усанд уусдаг'], answer: 'Ширхэг бүр нь хэлбэрээ хадгалдаг', explain: 'Олон ширхэг хамтдаа урсах мэт боловч нэг ширхэг давс шоо хэлбэрээ хадгална.' },
    { type: 'num', q: '300 мл усыг 1 литрийн саванд хийв. Усны эзлэхүүн хэдэн мл вэ?', answer: 300, unit: 'мл', explain: 'Шингэний эзлэхүүн савнаас хамаардаггүй: 300 мл хэвээрээ.' },
    { type: 'choice', q: 'Хатуу бодисын бөөмс юу хийдэг вэ?', choices: ['Байрандаа чичирнэ', 'Огт хөдөлдөггүй', 'Чөлөөтэй нисдэг', 'Бие биеэ тойрон гулсана'], answer: 'Байрандаа чичирнэ', explain: 'Хатуу бодисын бөөмс ч зогсдоггүй: байраа орхихгүй чичирч байдаг.' },
  ],
  summary: [
    'Бүх бодис нүдэнд харагдахгүй жижиг, байнга хөдлөх **бөөмсөөс** тогтоно.',
    '**Хатуу:** бөөмс ойрхон эгнэж, байрандаа чичирнэ; хэлбэр, эзлэхүүн нь тогтмол.',
    '**Шингэн:** бөөмс ойрхон, гулсана; савны хэлбэр авна, эзлэхүүн нь тогтмол.',
    '**Хий:** бөөмс хол, чөлөөтэй нисэнэ; савыг дүүргэнэ, амархан шахагдана.',
    'Төлөв өөр ч нэг бодисын **бөөм нь ижил**: зөвхөн зай ба хөдөлгөөн нь өөр.',
  ],
  links: [
    { title: 'PhET: Бодисын төлөв (үндэс)', url: 'https://phet.colorado.edu/sims/html/states-of-matter-basics/latest/states-of-matter-basics_mn.html', note: 'бөөмсийг халааж, хөргөж, гурван төлөвт оруулж үзнэ' },
  ],
  glossary: [
    ['Бодис', 'Биетийг бүрдүүлж байгаа зүйл: ус, төмөр, агаар г.м.'],
    ['Биет', 'Хэлбэр, хэмжээтэй юм: халбага, аяга, чулуу г.м.'],
    ['Бөөмс', 'Бодисыг бүрдүүлдэг, нүдэнд харагдахгүй маш жижиг хэсгүүд.'],
    ['Төлөв', 'Бодисын орших хэлбэр: хатуу, шингэн, хий.'],
    ['Эзлэхүүн', 'Биет, бодисын эзлэх зай. Литр, миллилитр, см³-ээр хэмжинэ.'],
    ['Шахагдах чанар', 'Дарахад эзлэхүүн багасах шинж.'],
    ['Талст', 'Бөөмс нь эмх цэгцтэй эгнэсэн хатуу бодис: мөс, давс г.м.'],
    ['Плазм', 'Нар, аянгад байдаг бодисын дөрөв дэх төлөв.'],
  ],
};
