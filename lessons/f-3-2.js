// Физик · Бүлэг 3 · Гэрлийн өнгө (сурах бичиг, х. 42).
// 3D лаборатори: (1) 🔺 Призм — цагаан гэрлийг гурвалжин шилээр 7 өнгөнд задалж дэлгэцэнд буулгах, өнгөт шүүлтүүр тавих.
//   Цацрагийг хугарлын хуулиар жинхэнээр тооцно; өнгө хоорондын хугарлын ялгааг нүдэнд харагдахаар томруулсан.
// (2) 🍎 Биетийн өнгө — алим, навч, цаас, гадилыг цагаан, улаан, ногоон, хөх гэрлээр гэрэлтүүлэх:
//   биет өөрийн өнгийн гэрлийг ойлгож, бусдыг шингээдэг — ойлгох гэрэл нь алга бол хар харагдана.
import { THREE, makeStage, h, slider, bench } from './kit.js';

const RAD = Math.PI / 180;
const COLORS = [   // улаанаас ягаан хүртэл; n — шилний хугарлын илтгэгч
  { k: 'r', name: 'Улаан', css: '#ff3b30', n: 1.5 },
  { k: 'o', name: 'Улбар шар', css: '#ff9500', n: 1.515 },
  { k: 'y', name: 'Шар', css: '#ffd60a', n: 1.53 },
  { k: 'g', name: 'Ногоон', css: '#30d158', n: 1.545 },
  { k: 'c', name: 'Цэнхэр', css: '#40c8ff', n: 1.56 },
  { k: 'b', name: 'Хөх', css: '#3a5bff', n: 1.575 },
  { k: 'v', name: 'Ягаан', css: '#b05cff', n: 1.59 },
];
const FILTERS = [
  { k: 'none', name: 'Шүүлтүүргүй', css: '#e9ecf5' },
  { k: 'r', name: 'Улаан', css: '#ff3b30', icon: '🟥' },
  { k: 'g', name: 'Ногоон', css: '#30d158', icon: '🟩' },
  { k: 'b', name: 'Хөх', css: '#3a5bff', icon: '🟦' },
];
const LAMPS = [
  { k: 'w', name: 'Цагаан', css: '#ffffff', rgb: [1, 1, 1], hex: 0xffffff },
  { k: 'r', name: 'Улаан', css: '#ff3b30', rgb: [1, 0, 0], hex: 0xff0000 },
  { k: 'g', name: 'Ногоон', css: '#30d158', rgb: [0, 1, 0], hex: 0x00ff00 },
  { k: 'b', name: 'Хөх', css: '#3a5bff', rgb: [0, 0, 1], hex: 0x0000ff },
];
const OBJS = [
  { k: 'apple', name: 'Алим', emoji: '🍎', rgb: [1, 0, 0], own: 'зөвхөн улаан гэрлийг' },
  { k: 'leaf', name: 'Навч', emoji: '🍃', rgb: [0, 1, 0], own: 'зөвхөн ногоон гэрлийг' },
  { k: 'paper', name: 'Цаас', emoji: '📄', rgb: [1, 1, 1], own: 'бүх өнгийн гэрлийг' },
  { k: 'banana', name: 'Гадил', emoji: '🍌', rgb: [1, 1, 0], own: 'улаан ба ногоон гэрлийг (тэдгээр нийлээд шар)' },
];
const CNAME = { 100: 'улаан', '010': 'ногоон', '001': 'хөх', 110: 'шар', '011': 'цэнхэр', 101: 'ягаан', 111: 'цагаан', '000': 'хар' };
const seen = (o, L) => CNAME[o.rgb.map((v, i) => v * L.rgb[i]).join('')];
const LAMP_MSG = {
  w: '⚪ Цагаан гэрэлд бүх өнгө бий — биет бүр өөрийн өнгөөрөө харагдана.',
  r: '🔴 Улаан гэрэлд ногоон навч ХАР болов — ойлгох ногоон гэрэл алга!',
  g: '🟢 Ногоон гэрэлд улаан алим ХАР болов. Шар гадил ногоон харагдав.',
  b: '🔵 Хөх гэрэлд алим, навч, гадил ХАР! Цагаан цаас л хөх харагдав.',
};

// ── Призмийн оптик (дээрээс харсан 2D: [x, z]; three.js-ийн y тэнхлэгийн эргэлттэй ижил) ──
const PR = 0.55, PH = 0.9, BY = 0.45;                                       // призмийн хүрээний радиус, өндөр; цацрагийн өндөр
const LOC = [[0, -PR], [0.866 * PR, 0.5 * PR], [-0.866 * PR, 0.5 * PR]];    // орой хойш, суурь камер тал
const LAMP = [-1.7, 0], BASE = -18, S0 = 17;                                // гэрлийн хайрцаг; гулсуур 0 ↔ призм −18°
const SCR_D = 2.1, SCR_W = 0.45, FIL_D = 1.2, FIL_W = 0.4;
const rot2 = (p, a) => [p[0] * Math.cos(a) + p[1] * Math.sin(a), -p[0] * Math.sin(a) + p[1] * Math.cos(a)];
const sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]], dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
const unit2 = a => { const l = Math.hypot(a[0], a[1]); return [a[0] / l, a[1] / l]; };
function hitSeg(o, d, a, b) {   // цацраг o + t·d ба хэрчим a–b
  const e = sub2(b, a), den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-9) return null;
  const w = sub2(a, o), t = (w[0] * e[1] - w[1] * e[0]) / den, s = (w[0] * d[1] - w[1] * d[0]) / den;
  return t > 1e-6 && s >= 0 && s <= 1 ? { t, p: [o[0] + t * d[0], o[1] + t * d[1]] } : null;
}
function refract(d, n, eta) {   // n — гадаргуугийн нормал (d-ийн эсрэг); eta = n1 / n2
  const ci = -dot2(n, d), k = 1 - eta * eta * (1 - ci * ci);
  if (k < 0) return null;       // бүрэн дотоод ойлт
  const f = eta * ci - Math.sqrt(k);
  return unit2([eta * d[0] + f * n[0], eta * d[1] + f * n[1]]);
}
// Нэг өнгийн цацрагийг призмээр дамжуулна → { entry, exit, dir } (гарсан) эсвэл { entry, exit } (дотор ойсон)
function trace(turnDeg, nGlass) {
  const V = LOC.map(p => rot2(p, turnDeg * RAD)), E = [[0, 1], [1, 2], [2, 0]];
  const outN = k => {
    const [i, j] = E[k], m = [(V[i][0] + V[j][0]) / 2, (V[i][1] + V[j][1]) / 2], e = unit2(sub2(V[j], V[i]));
    const n = [e[1], -e[0]];
    return dot2(n, m) < 0 ? [-n[0], -n[1]] : n;
  };
  let a = null;
  E.forEach(([i, j], k) => { const r = hitSeg(LAMP, [1, 0], V[i], V[j]); if (r && (!a || r.t < a.t)) a = { ...r, k }; });
  if (!a) return null;
  const t1 = refract([1, 0], outN(a.k), 1 / nGlass);
  if (!t1) return { entry: a.p, exit: a.p };
  let b = null;
  E.forEach(([i, j], k) => { if (k === a.k) return; const r = hitSeg(a.p, t1, V[i], V[j]); if (r && (!b || r.t < b.t)) b = { ...r, k }; });
  if (!b) return { entry: a.p, exit: a.p };
  const n2 = outN(b.k), t2 = refract(t1, [-n2[0], -n2[1]], nGlass);
  return t2 ? { entry: a.p, exit: b.p, dir: t2 } : { entry: a.p, exit: b.p };
}
// u-д перпендикуляр, P0-оор дайрах хавтгайтай огтлолцол (хагас өргөн W дотор бол)
function plane(e, d, P0, u, W) {
  const dn = dot2(d, u);
  if (dn <= 1e-6) return null;
  const lam = dot2(sub2(P0, e), u) / dn;
  if (lam <= 0) return null;
  const p = [e[0] + lam * d[0], e[1] + lam * d[1]], s = dot2(sub2(p, P0), [-u[1], u[0]]);
  return Math.abs(s) <= W ? { p, s } : null;
}
const U = trace(BASE - 2, 1.545).dir;                       // дэлгэц ногоон цацрагийн чиглэлд харна
const SC = [U[0] * SCR_D, U[1] * SCR_D], FC = [U[0] * FIL_D, U[1] * FIL_D];
const VIEWS = {
  wide: { prizm: { pos: [-0.1, 4.3, 4.0], target: [-0.05, 0.85, 0.7] }, obj: { pos: [0, 1.4, 2.35], target: [0, 0.55, 0.1] } },
  // утсанд мэдэгдэл тайзны дээд хагасыг эзэлдэг тул загварыг доош нь, бага зэрэг холоос харуулна
  narrow: { prizm: { pos: [0.15, 4.9, 4.6], target: [0.1, 1.25, 0.8] }, obj: { pos: [0, 1.6, 2.8], target: [0, 0.75, 0.1] } },
};

function label(size = 0.5) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 64;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(size, size / 3, 1); sp.renderOrder = 10;
  sp.write = (txt, color = '#ffffff') => {
    const g = c.getContext('2d'); g.clearRect(0, 0, 192, 64);
    g.font = 'bold 38px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 8; g.strokeStyle = 'rgba(7,11,31,.9)'; g.strokeText(txt, 96, 34);
    g.fillStyle = color; g.fillText(txt, 96, 34); tex.needsUpdate = true;
  };
  return sp;
}

function mount({ stage, overlay, panel, touched, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'];
  const S = makeStage(stage, { pos: VIEW.prizm.pos, target: VIEW.prizm.target, minDist: 2, maxDist: 12, bg: 0x070b1f, fov: 42 });
  const { scene, camera, controls } = S;
  scene.fog = null;
  const lights = scene.children.filter(o => o.isLight).map(l => ({ l, i: l.intensity, c: l.color.clone(), g: l.groundColor ? l.groundColor.clone() : null }));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v3 = (p, y = BY) => new THREE.Vector3(p[0], y, p[1]);
  const UP = new THREE.Vector3(0, 1, 0);
  const between = (m, a, b) => {
    const d = b.clone().sub(a), len = Math.max(1e-4, d.length());
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(UP, d.divideScalar(len));
    m.scale.set(1, len, 1);
  };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
  const glowMat = (color, op) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  const beamGeo = r => new THREE.CylinderGeometry(r, r, 1, 10, 1, true);
  const metal = std(0x8b95b8, { roughness: 0.5, metalness: 0.4 });

  const table = bench(7.4, 4.6);
  table.position.set(0, -0.04, 0.3); scene.add(table);

  // ══ 1) ПРИЗМ ══
  const G1 = new THREE.Group(); scene.add(G1);
  const box = new THREE.Group(); box.userData.k = 'box';
  const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.36), std(0x3a4a8c, { roughness: 0.45, metalness: 0.25 }));
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.22), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  slit.rotation.y = Math.PI / 2; slit.position.x = 0.252;
  const boxLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, BY - 0.18, 10), metal); boxLeg.position.y = -(BY - 0.18) / 2 - 0.18;
  box.add(boxBody, slit, boxLeg);
  box.position.set(LAMP[0] - 0.25, BY, LAMP[1]); G1.add(box);

  const shape = new THREE.Shape(LOC.map(p => new THREE.Vector2(p[0], -p[1])));
  const pGeo = new THREE.ExtrudeGeometry(shape, { depth: PH, bevelEnabled: false });
  pGeo.rotateX(-Math.PI / 2);                               // дүрсийн (x, −z) → ертөнцийн (x, z), өндөр нь y
  const prism = new THREE.Group(); prism.userData.k = 'prism'; G1.add(prism);
  prism.add(new THREE.Mesh(pGeo, std(0xbfe6ff, { transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.1, depthWrite: false })));
  const pEdges = new THREE.LineSegments(new THREE.EdgesGeometry(pGeo), new THREE.LineBasicMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.85 }));
  pEdges.raycast = () => {}; prism.add(pEdges);

  const ang = Math.atan2(-U[1], U[0]);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, SCR_W * 2 + 0.12), std(0xf4f1ea, { roughness: 0.95 }));
  screen.position.set(SC[0] + U[0] * 0.022, 0.5, SC[1] + U[1] * 0.022); screen.rotation.y = ang; screen.userData.k = 'screen'; G1.add(screen);
  const filMat = std(0xff3b30, { transparent: true, opacity: 0.5, roughness: 0.2, depthWrite: false });
  const filter = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, FIL_W * 2), filMat);
  filter.position.set(FC[0], BY, FC[1]); filter.rotation.y = ang; filter.userData.k = 'filter'; G1.add(filter);
  const filLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, BY - 0.28, 8), metal);
  filLeg.position.set(FC[0], (BY - 0.28) / 2, FC[1]); G1.add(filLeg);

  const whiteCore = new THREE.Mesh(beamGeo(0.022), glowMat(0xffffff, 0.95)), whiteGlow = new THREE.Mesh(beamGeo(0.06), glowMat(0xffffff, 0.16));
  G1.add(whiteCore, whiteGlow);
  const rays = COLORS.map(c => {
    const col = new THREE.Color(c.css);
    const r = { c, inner: new THREE.Mesh(beamGeo(0.01), glowMat(col, 0.5)), core: new THREE.Mesh(beamGeo(0.012), glowMat(col, 0.95)),
      glow: new THREE.Mesh(beamGeo(0.035), glowMat(col, 0.2)), spot: new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.22), glowMat(col, 0.95)) };
    r.spot.rotation.y = Math.atan2(-U[0], -U[1]);
    for (const m of [r.inner, r.core, r.glow, r.spot]) { m.raycast = () => {}; G1.add(m); }
    return r;
  });
  whiteCore.raycast = whiteGlow.raycast = () => {};

  // ══ 2) БИЕТИЙН ӨНГӨ ══
  const G2 = new THREE.Group(); scene.add(G2);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 6), std(0x222842)); cord.position.set(0, 1.98, 0);
  const shadeM = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 32, 1, true), std(0x3a4a8c, { side: THREE.DoubleSide })); shadeM.position.set(0, 1.46, 0);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), bulbMat); bulb.position.set(0, 1.34, 0);
  const lampG = new THREE.Group(); lampG.userData.k = 'lamp'; lampG.add(cord, shadeM, bulb); G2.add(lampG);
  const spot2 = new THREE.SpotLight(0xffffff, 7, 0, 0.9, 0.55, 0); spot2.position.set(0, 1.34, 0); spot2.target.position.set(0, 0, 0.15);
  G2.add(spot2, spot2.target);
  const objs = {};
  {
    const apple = new THREE.Group();
    const ab = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), std(0xd41414, { roughness: 0.4 })); ab.scale.set(1, 0.92, 1); ab.position.y = 0.157;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.09, 8), std(0x5a3a1a)); stem.position.y = 0.33;
    apple.add(ab, stem); objs.apple = apple;
    const leaf = new THREE.Group();
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 12), std(0x1aa83a, { roughness: 0.5 })); lb.scale.set(1.25, 0.07, 0.6); lb.position.y = 0.03; lb.rotation.y = 0.45;
    const lv = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 6), std(0x1aa83a)); lv.rotation.z = Math.PI / 2; lv.rotation.y = 0.45; lv.position.set(0, 0.06, 0);
    leaf.add(lb, lv); objs.leaf = leaf;
    const paper = new THREE.Group();
    const pb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.3), std(0xf4f4f4, { roughness: 0.9 })); pb.position.y = 0.006; pb.rotation.y = -0.2;
    paper.add(pb); objs.paper = paper;
    const banana = new THREE.Group();
    const bb = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 12, 28, Math.PI * 0.68), std(0xf2d22a, { roughness: 0.5 }));
    bb.rotation.x = -Math.PI / 2; bb.rotation.z = Math.PI * 0.16; bb.position.set(0.02, 0.05, 0.1);
    banana.add(bb); objs.banana = banana;
  }
  OBJS.forEach((o, i) => {
    const g = objs[o.k]; g.userData.k = o.k; g.position.set(-0.96 + i * 0.64, 0, 0.15); G2.add(g);
    const lab = label(0.42); lab.position.set(g.position.x, 0.52, 0.15); lab.write(`${o.emoji} ${o.name}`); G2.add(lab);
  });

  // ── төлөв ──
  let mode = 'prizm', s = S0, fil = 'none', lamp = 'w', anim = null;
  const goal = { spec: false, most: false, fil: false }, tried = {}, cheered = {};
  let askMsg = '';

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small'), h('b'));
  overlay.append(chip, big);
  const tabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Туршилтын горим' });
  const turnS = slider({ label: 'Призмийг эргүүлэх', min: -12, max: 17, step: 1, value: s, unit: '°', fmtv: v => (v > 0 ? '+' : '') + v,
    onInput: v => { touched(); s = v; if (v % 3 === 0) sfx.tick(); apply(); } });
  const filGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Өнгөт шүүлтүүр' });
  const lampGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Гэрлийн өнгө' });
  const filBox = h('div', null, h('p', { class: 'muted small' }, 'Өнгөт шүүлтүүр:'), filGrid);
  const lampBox = h('div', null, h('p', { class: 'muted small' }, 'Гэрлийн өнгө:'), lampGrid);
  const ask = h('div', { class: 'classify' });
  const tableBox = h('div', { class: 'disc' });

  function drawTabs() {
    tabs.replaceChildren(...[['prizm', '🔺 Призм', 'гэрлийг задлах'], ['obj', '🍎 Биетийн өнгө', 'өнгөт гэрэлд']].map(([k, t, sub]) =>
      h('button', { class: 'seg' + (mode === k ? ' on' : ''), role: 'tab', 'aria-selected': String(mode === k), type: 'button',
        onclick: () => { if (mode === k) return; touched(); mode = k; drawTabs(); goView(k); apply(); } }, t, h('small', null, sub))));
  }
  function drawFil() {
    filGrid.replaceChildren(...FILTERS.map(f => h('button', { class: 'mat' + (fil === f.k ? ' on' : ''), type: 'button', 'data-f': f.k, 'aria-pressed': String(fil === f.k),
      onclick: () => { touched(); if (fil === f.k) return; fil = f.k; sfx.glass(); drawFil(); apply(); } },
    h('i', { style: `background:${f.css}` }), f.k === 'none' ? 'Байхгүй' : f.name)));
  }
  function drawLamps() {
    lampGrid.replaceChildren(...LAMPS.map(L => h('button', { class: 'mat' + (lamp === L.k ? ' on' : ''), type: 'button', 'data-l': L.k, 'aria-pressed': String(lamp === L.k),
      onclick: () => { touched(); if (lamp === L.k) return; lamp = L.k; sfx.switch(); drawLamps(); apply(); } },
    h('i', { style: `background:${L.css}` }), L.name)));
  }
  function drawAsk() {
    const show = mode === 'prizm' && goal.spec;
    ask.style.display = show ? '' : 'none';
    if (!show) return;
    const right = 'Ягаан';
    ask.replaceChildren(...[
      h('p', { class: 'classify-q' }, 'Аль өнгө призмд хамгийн их хазайв (гэрлийн анхны чиглэлээсээ хамгийн их эргэв)?'),
      h('div', { class: 'classify-row' }, ...['Улаан', 'Ногоон', 'Ягаан'].map(t => h('button', { class: 'choice' + (goal.most && t === right ? ' ok' : ''), type: 'button', disabled: goal.most ? true : null,
        onclick: () => {
          touched();
          if (t === right) { goal.most = true; sfx.ok(); askMsg = '✓ Зөв! Ягаан хамгийн их, улаан хамгийн бага хазайдаг. Өнгө бүр өөр хэмжээгээр хугардаг тул цагаан гэрэл задардаг.'; apply(); }
          else {
            sfx.bad();
            askMsg = t === 'Улаан' ? '✗ Улаан хамгийн БАГА хазайдаг — гэрлийн анхны чиглэлд хамгийн ойр байна. Эсрэг захын өнгийг хар.'
              : '✗ Ногоон дунд нь байна. Дэлгэцийн нөгөө захад, анхны чиглэлээсээ хамгийн хол эргэсэн өнгийг ол.';
            drawAsk();
          }
        } }, t))),
      askMsg ? h('p', { class: askMsg.startsWith('✓') ? 'good-line' : 'bad-line' }, askMsg) : null].filter(Boolean));
  }
  function drawTable() {
    if (mode === 'prizm') {
      const rows = [['spec', '🌈 Цагаан гэрлийг 7 өнгөнд задлах'], ['most', '↗️ Хамгийн их хазайдаг өнгийг олох'], ['fil', '🟥 Шүүлтүүрээр ганц өнгө үлдээх']];
      const n = rows.filter(([k]) => goal[k]).length;
      if (n === 3 && !cheered.p) { cheered.p = true; setTimeout(() => sfx.star(), 250); }
      tableBox.replaceChildren(
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'Зорилт'), h('th', null, `Болсон (${n}/3)`))),
          h('tbody', null, ...rows.map(([k, t]) => h('tr', null, h('td', null, t), h('td', null, goal[k] ? '✓' : ''))))),
        h('p', { class: 'disc-note' }, n === 3
          ? '🎉 Гайхалтай! Цагаан гэрэл 7 өнгийн холимог; өнгө бүр призмд өөр хэмжээгээр хугардаг; шүүлтүүр өөрийн өнгөө л нэвтрүүлдэг.'
          : 'Призмийг эргүүлж бүх 7 өнгийг цагаан дэлгэцэнд гарга. Дараа нь асуултад хариулаад өнгөт шүүлтүүр сонго.'));
    } else {
      const n = ['r', 'g', 'b'].filter(k => tried[k]).length;
      if (n === 3 && !cheered.o) { cheered.o = true; setTimeout(() => sfx.star(), 250); }
      tableBox.replaceChildren(
        h('table', null, h('thead', null, h('tr', null, h('th', null, `Гэрэл (${n}/3)`), ...OBJS.map(o => h('th', { title: o.name }, o.emoji)))),
          h('tbody', null, ...LAMPS.map(L => h('tr', { class: L.k === lamp ? 'on' : null }, h('td', null, h('i', { style: `background:${L.css}` }), L.name),
            ...OBJS.map(o => { const c = seen(o, L); return h('td', null, tried[L.k] ? (c === 'хар' ? h('b', null, 'хар') : c) : '?'); }))))),
        h('p', { class: 'disc-note' }, n === 3
          ? '🎉 Олж мэдлээ: биет тусаж буй гэрлээс зөвхөн өөрийн ойлгодог өнгийг л авна. Тэр өнгө гэрэлд алга бол биет хар харагдана!'
          : 'Улаан, ногоон, хөх гэрлийг ээлжлэн асааж, биет бүр ямар өнгөтэй харагдахыг хүснэгтэд бөглө.'));
    }
  }
  function goView(v) {
    const to = VIEW[v];
    anim = { t: reduced ? 1 : 0, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: new THREE.Vector3(...to.pos), toT: new THREE.Vector3(...to.target) };
    sfx.whoosh();
  }
  function setLights() {
    const L = LAMPS.find(x => x.k === lamp), c = new THREE.Color(L.hex), on2 = mode === 'obj';
    for (const x of lights) {
      x.l.color.copy(on2 ? c : x.c);
      if (x.g) x.l.groundColor.copy(on2 ? c.clone().multiplyScalar(0.3) : x.g);
      x.l.intensity = x.i * (on2 ? 0.45 : 0.6);
    }
    spot2.color.copy(c); bulbMat.color.copy(c); spot2.visible = on2;
    S.ambient(on2 ? 0 : 0.8);   // өнгөт гэрлийн туршилтад цагаан студийн тусгал хэрэггүй (навч ногоон «гэрэлтэхгүй»)
  }

  let lastMsg = '';
  function apply() {
    G1.visible = mode === 'prizm'; G2.visible = mode === 'obj';
    // .mat-grid, слайдерыг display-ээр нууна (.btn-ийн CSS «hidden»-ийг дардаг)
    for (const [el, show] of [[turnS, mode === 'prizm'], [filBox, mode === 'prizm'], [lampBox, mode === 'obj']]) el.style.display = show ? '' : 'none';
    setLights();
    let msg;
    if (mode === 'prizm') {
      const turn = BASE + s;
      prism.rotation.y = turn * RAD;
      let onScr = 0, inside = 0, entry = null, last = null;
      for (const r of rays) {
        const t = trace(turn, r.c.n);
        if (!t) { r.inner.visible = r.core.visible = r.glow.visible = r.spot.visible = false; continue; }
        entry = t.entry;
        between(r.inner, v3(t.entry), v3(t.exit)); r.inner.visible = true;
        if (!t.dir) { inside++; r.core.visible = r.glow.visible = r.spot.visible = false; continue; }
        const block = fil !== 'none' && fil !== r.c.k ? plane(t.exit, t.dir, FC, U, FIL_W) : null;
        const hit = block ? null : plane(t.exit, t.dir, SC, U, SCR_W);
        const end = block ? block.p : hit ? hit.p : [t.exit[0] + t.dir[0] * 2.6, t.exit[1] + t.dir[1] * 2.6];
        between(r.core, v3(t.exit), v3(end)); between(r.glow, v3(t.exit), v3(end));
        r.core.visible = r.glow.visible = true;
        r.spot.visible = !!hit;
        if (hit) { r.spot.position.set(hit.p[0] - U[0] * 0.012, BY, hit.p[1] - U[1] * 0.012); onScr++; last = r.c; }
      }
      const tip = entry || [LAMP[0] + 4, LAMP[1]];
      between(whiteCore, v3(LAMP), v3(tip)); between(whiteGlow, v3(LAMP), v3(tip));
      filter.visible = filLeg.visible = fil !== 'none';
      const F = FILTERS.find(f => f.k === fil);
      if (fil !== 'none') filMat.color.set(F.css);
      big.firstChild.textContent = 'Дэлгэцэнд';
      big.lastChild.textContent = `${onScr} өнгө`;
      if (fil === 'none') {
        if (onScr === 7) {
          if (!goal.spec) { goal.spec = true; sfx.ok(); }
          msg = goal.most ? '🌈 7 өнгө дэлгэцэнд. Одоо өнгөт шүүлтүүр сонгоод хараарай!'
            : '🌈 Цагаан гэрэл 7 өнгөнд задарлаа! Аль өнгө хамгийн их хазайв? Доор хариул.';
        } else if (inside) msg = `Дэлгэцэнд ${onScr} өнгө. ${inside} өнгө призмээс гарч чадсангүй — дотроо ойлоо. Призмийг эргүүл.`;
        else msg = `Дэлгэцэнд ${onScr} өнгө. Призмийг эргүүлж бүх 7 өнгийг гарга.`;
      } else {
        const low = F.name.toLowerCase();
        if (onScr === 1 && last && last.k === fil) {
          if (goal.spec) {
            if (!goal.fil) { goal.fil = true; sfx.ok(); }
            msg = `${F.icon} ${F.name} шүүлтүүр зөвхөн ${low} гэрлийг нэвтрүүлж, бусдыг шингээлээ!`;
          } else msg = 'Эхлээд шүүлтүүргүйгээр 7 өнгийг дэлгэцэнд гарга.';
        } else msg = `${F.name} гэрэл дэлгэцэнд хүрсэнгүй — призмийг эргүүл.`;
      }
    } else {
      const L = LAMPS.find(x => x.k === lamp);
      if (!tried[lamp]) { tried[lamp] = true; if (lamp !== 'w') sfx.ok(); }
      big.firstChild.textContent = 'Гэрэл';
      big.lastChild.textContent = L.name;
      msg = LAMP_MSG[lamp];
    }
    if (msg !== lastMsg) { chip.textContent = msg; lastMsg = msg; }
    drawAsk(); drawTable();
  }

  panel.append(tabs, turnS, filBox, ask, lampBox, tableBox);
  drawTabs(); drawFil(); drawLamps(); apply();

  controls.addEventListener('start', touched);
  // three.js нуугдсан биетийг ч «онох» тул зөвхөн одоогийн горимын харагдах биетүүдийг өгнө
  S.onPick(() => (mode === 'prizm' ? [prism, box, screen, ...(fil !== 'none' ? [filter] : [])] : [lampG, ...OBJS.map(o => objs[o.k])]), hitObj => {
    touched();
    let o = hitObj.object;
    while (o && !o.userData.k && o.parent) o = o.parent;
    const k = o && o.userData.k, L = LAMPS.find(x => x.k === lamp);
    if (k === 'prism') { sfx.glass(); chip.textContent = 'Призм — гурвалжин шил. Гэрэл орохдоо ба гарахдаа хугардаг. Ягаан хамгийн их, улаан хамгийн бага хугардаг тул өнгөнүүд салж задардаг.'; }
    else if (k === 'box') chip.textContent = 'Гэрлийн хайрцаг нарийн ангархайгаар нарны гэрэл шиг цагаан гэрэл цацруулна.';
    else if (k === 'screen') chip.textContent = 'Цагаан дэлгэц бүх өнгийг ойлгодог — тиймээс ямар ч өнгө түүн дээр тод харагдана.';
    else if (k === 'filter') { const F = FILTERS.find(f => f.k === fil); chip.textContent = `${F.name} шүүлтүүр — зөвхөн ${F.name.toLowerCase()} гэрлийг нэвтрүүлж, бусдыг шингээдэг өнгөт шил.`; }
    else if (k === 'lamp') { const i = LAMPS.findIndex(x => x.k === lamp); lamp = LAMPS[(i + 1) % LAMPS.length].k; sfx.switch(); drawLamps(); apply(); return; }
    else if (k) {
      const ob = OBJS.find(x => x.k === k), c = seen(ob, L);
      chip.textContent = `${ob.emoji} ${ob.name} ${ob.own} ойлгодог. ${L.name} гэрэлд ${c === 'хар' ? 'ойлгох гэрэл алга тул ХАР' : c} харагдаж байна.`;
    }
    lastMsg = chip.textContent;
  });

  S.onTick(dt => {
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / 0.8);
      const e = anim.t < 0.5 ? 2 * anim.t * anim.t : 1 - Math.pow(-2 * anim.t + 2, 2) / 2;
      camera.position.lerpVectors(anim.fromP, anim.toP, e);
      controls.target.lerpVectors(anim.fromT, anim.toT, e);
      if (anim.t >= 1) anim = null;
    }
  });

  return () => S.dispose();
}

// ── Бодлогын туслахууд ──
const RAIN = COLORS.map(c => c.name);
const PICK_OBJ = [
  { n: 'Улаан алим', acc: 'улаан алимыг', rgb: [1, 0, 0], own: 'улаан гэрлийг' },
  { n: 'Ногоон навч', acc: 'ногоон навчийг', rgb: [0, 1, 0], own: 'ногоон гэрлийг' },
  { n: 'Цагаан цаас', acc: 'цагаан цаасыг', rgb: [1, 1, 1], own: 'бүх өнгийн гэрлийг' },
  { n: 'Шар гадил', acc: 'шар гадилыг', rgb: [1, 1, 0], own: 'улаан ба ногоон гэрлийг' },
  { n: 'Хөх аяга', acc: 'хөх аягыг', rgb: [0, 0, 1], own: 'хөх гэрлийг' },
];
const LIGHT = [{ n: 'улаан', rgb: [1, 0, 0] }, { n: 'ногоон', rgb: [0, 1, 0] }, { n: 'хөх', rgb: [0, 0, 1] }];
const FIL2 = [{ n: 'улаан', rgb: [1, 0, 0] }, { n: 'ногоон', rgb: [0, 1, 0] }, { n: 'хөх', rgb: [0, 0, 1] }, { n: 'шар', rgb: [1, 1, 0] }, { n: 'цэнхэр', rgb: [0, 1, 1] }];
const cap = s => s[0].toUpperCase() + s.slice(1);
const mix = (a, b) => CNAME[a.map((v, i) => v * b[i]).join('')];
const others = (R, ans, pool, n = 3) => R.shuffle(pool.filter(x => x !== ans)).slice(0, n);

export default {
  id: 'f-3-2',
  chapter: 'Бүлэг 3. Бидний эргэн тойрон дахь гэрэл',
  title: 'Гэрлийн өнгө',
  intro: 'Залуу минь, бороо орсны дараа тэнгэрт солонго яаж гардаг вэ? Цагаан гэрэл дотор долоон өнгө нуугдаж байдаг! Өнөөдөр призмээр тэдгээрийг задалж, гэрлийн өнгө биетийн өнгийг хэрхэн өөрчилдгийг туршиж үзье.',
  goals: [
    'Цагаан гэрэл олон өнгийн гэрлээс тогтдогийг призмээр харуулах',
    'Солонгын долоон өнгийг дарааллаар нь нэрлэж, солонго хэрхэн үүсдгийг тайлбарлах',
    'Биет яагаад тодорхой өнгөтэй харагддагийг ойлт, шингээлтээр тайлбарлах',
  ],
  lab: {
    alt: 'Гурвалжин шилэн призмээр цагаан гэрлийг 7 өнгөнд задалж дэлгэцэнд буулгах, алим, навч, цаас, гадилыг өнгөт гэрлээр гэрэлтүүлэх 3D загвар',
    hint: '**🔺 Призм:** призмийг эргүүлж бүх 7 өнгийг дэлгэцэнд гарга, хамгийн их хазайсан өнгийг ол, дараа нь өнгөт шүүлтүүр тавь. **🍎 Биетийн өнгө:** гэрлийн өнгийг сольж, аль биет хар болохыг ажигла!',
    mount,
  },
  concepts: [
    { icon: '⚪', title: 'Цагаан гэрэл', text: 'Нар, чийдэнгийн **цагаан гэрэл** нэг өнгө биш — олон **өнгөт гэрлийн холимог**. Тэд нийлээд цагаан харагддаг.' },
    { icon: '🔺', title: 'Призм ба гэрлийн задрал', text: '**Призм** — гурвалжин шил. Гэрэл призмд орохдоо ба гарахдаа **хугарна**. Өнгө бүр өөр хэмжээгээр хугардаг: **улаан хамгийн бага, ягаан хамгийн их**. Тиймээс цагаан гэрэл өнгөнүүдэд **задарна**.' },
    { icon: '🌈', title: 'Солонгын долоон өнгө', text: '**Улаан, улбар шар, шар, ногоон, цэнхэр, хөх, ягаан.** Борооны дусал бүр жижиг призм болж нарны гэрлийг задалснаар солонго үүснэ. Солонго харахад **нар ард чинь**, бороо урд чинь байна.' },
    { icon: '🍎', title: 'Биетийн өнгө', text: 'Биет өөрийн өнгийн гэрлийг **ойлгож**, бусад өнгийг **шингээдэг**. Улаан алим улаан гэрлийг ойлгоно — тэр гэрэл нүдэнд хүрч бид алимыг улаан гэж хардаг.' },
    { icon: '⚫', title: 'Цагаан ба хар', text: '**Цагаан** биет бүх өнгийг ойлгоно, **хар** биет бүх өнгийг шингээнэ. Шингээсэн гэрэл дулаан болдог тул хар хувцас наранд илүү халдаг.' },
    { icon: '🟥', title: 'Өнгөт шүүлтүүр', text: 'Өнгөт шил буюу **шүүлтүүр** зөвхөн өөрийн өнгийн гэрлийг **нэвтрүүлж**, бусдыг шингээнэ. Цагаан гэрэл улаан шүүлтүүрээс улаан болж гарна.' },
  ],
  facts: [
    { label: 'Ньютоны туршилт', text: '1666 онд **Исаак Ньютон** харанхуй өрөөнд нарны нарийн туяаг призмээр задалж, өнгөнүүдийг хоёр дахь призмээр дахин **нийлүүлж цагаан** гэрэл болгосон. Ингэж цагаан гэрэл өнгөнүүдийн холимог гэдгийг баталсан.', note: 'Өнгийг долоо гэж Ньютон хуваасан — хөгжмийн долоон авиатай адилтгажээ.' },
    { label: 'Утасны дэлгэц', text: 'Утас, зурагтын дэлгэц маш жижиг **улаан, ногоон, хөх** цэгүүдээс тогтоно. Улаан ба ногоон гэрэл нийлбэл **шар**, ногоон ба хөх — **цэнхэр**, улаан ба хөх — **ягаан**, гурвуулаа — **цагаан** болно.', note: 'Томруулдаг шилээр дэлгэцийг хараарай — гурван өнгийн цэг харагдана.' },
    { label: 'Тэнгэр яагаад цэнхэр вэ?', text: 'Нарны гэрлийн **хөх, цэнхэр** хэсэг агаарын жижиг бөөмсөд бусдаасаа илүү **сарнидаг**. Сарнисан хөх гэрэл тэнгэрийн бүх талаас нүдэнд ирдэг тул тэнгэр цэнхэр харагдана.', note: 'Нар жаргахад гэрэл агаарт урт зам туулж, хөх нь сарниад дуусдаг тул тэнгэр улаавтар болдог.' },
  ],
  examples: [
    { title: 'Өнгөт гэрэлд биет ямар харагдах вэ?', steps: [
      '**Өгөгдсөн:** шар гадил улаан ба ногоон гэрлийг ойлгож, хөх гэрлийг шингээдэг. Гадилыг **хөх** гэрлээр гэрэлтүүлэв.',
      '**Олох:** гадил ямар өнгөтэй харагдах вэ?',
      '**Санаа:** биет зөвхөн **тусаж буй** гэрлээс өөрийн ойлгодог өнгийг л ойлгоно.',
      '**Бодох:** тусаж буй гэрэл — зөвхөн хөх. Гадил хөхийг шингээнэ → ойлгох гэрэл алга.',
      '**Хариу:** гадил **хар** харагдана.',
    ] },
    { title: 'Ньютоны дугуй', steps: [
      '**Өгөгдсөн:** цаасан дугуйг 6 тэнцүү өнгөт хэсэгт хуваана.',
      '**Олох:** нэг хэсгийн төв өнцөг.',
      '**Санаа:** бүтэн эргэлт 360°.',
      '**Бодох:** 360° ÷ 6 = 60°.',
      '**Хариу:** 60°. Дугуйг хурдан эргүүлбэл өнгөнүүд нүдэнд нийлж, цайвар цагаавтар харагдана.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Солонгын дараалал', gen: R => {
        const i = R.int(0, 5), ans = RAIN[i + 1];
        return { type: 'choice', q: `Солонгод **${RAIN[i].toLowerCase()}** өнгийн **дараа** ямар өнгө орох вэ?`, choices: [ans, ...others(R, ans, RAIN.filter(x => x !== RAIN[i]))], answer: ans,
          hints: ['Улаан, улбар шар, шар, ногоон, цэнхэр, хөх, ягаан.', 'Улаанаас ягаан хүртэл дарааллаар нь хэлээд үз.'],
          solution: [`Дараалал: ${RAIN.join(', ').toLowerCase()}.`, `${RAIN[i]} өнгийн дараа — ${ans.toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Биетийн өнгө', gen: R => {
        const o = R.pick([{ n: 'Улаан алим', c: 'улаан' }, { n: 'Ногоон навч', c: 'ногоон' }, { n: 'Хөх бөмбөг', c: 'хөх' }, { n: 'Шар нимбэг', c: 'шар' }]);
        const ans = `${cap(o.c)} гэрлийг ойлгож, бусдыг шингээдэг`;
        return { type: 'choice', q: `${o.n} цагаан гэрэлд яагаад ${o.c} харагддаг вэ?`, choices: [ans, `${cap(o.c)} гэрлийг шингээж, бусдыг ойлгодог`, 'Өөрөө гэрэл цацруулдаг', 'Бүх өнгийг шингээдэг'], answer: ans,
          hints: ['Бид биетээс ойсон гэрлийг хардаг.', 'Нүдэнд хүрч буй гэрэл ямар өнгөтэй вэ?'],
          solution: [`${o.n} ${o.c} гэрлийг ойлгодог — тэр гэрэл нүдэнд хүрнэ.`, 'Бусад өнгийг шингээдэг.'] };
      } },
      { key: 'e3', title: 'Цагаан гэрэл ба солонго', gen: R => {
        const it = R.pick([
          { q: 'Призм цагаан гэрлийг юу болгож задалдаг вэ?', a: 'Солонгын өнгөнүүд', w: ['Хар ба цагаан', 'Зөвхөн улаан гэрэл', 'Дулаан'] },
          { q: 'Хар хувцас наранд яагаад илүү халдаг вэ?', a: 'Бүх өнгийн гэрлийг шингээдэг тул', w: ['Бүх гэрлийг ойлгодог тул', 'Өөрөө гэрэл цацруулдаг тул', 'Агаар нэвтрүүлдэггүй тул'] },
          { q: 'Солонгыг харахад нар хаана байх ёстой вэ?', a: 'Ард чинь', w: ['Урд чинь', 'Яг толгой дээр', 'Нар огт хэрэггүй'] },
          { q: 'Цагаан цаас яагаад цагаан харагддаг вэ?', a: 'Бүх өнгийн гэрлийг ойлгодог тул', w: ['Бүх гэрлийг шингээдэг тул', 'Зөвхөн хөх гэрлийг ойлгодог тул', 'Өөрөө гэрэлтдэг тул'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Цагаан гэрэл олон өнгийн холимог гэдгийг сана.', 'Ойлт ба шингээлтийн тухай бод.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Өнгөт гэрэлд', gen: R => {
        const o = R.pick(PICK_OBJ), l = R.pick(LIGHT), ans = cap(mix(o.rgb, l.rgb));
        const pool = ['Улаан', 'Ногоон', 'Хөх', 'Шар', 'Цагаан', 'Хар'];
        return { type: 'choice', q: `${o.n} **${l.n}** гэрлээр гэрэлтүүлбэл ямар өнгөтэй харагдах вэ?`, choices: [ans, ...others(R, ans, pool)], answer: ans,
          hints: ['Биет ойлгох гэрлээ зөвхөн тусаж буй гэрлээс авна.', `${o.n} ${o.own} ойлгодог.`],
          solution: [`${o.n} ${o.own} ойлгодог.`, `Тусаж буй гэрэл — зөвхөн ${l.n}.`, ans === 'Хар' ? 'Ойлгох гэрэл алга — хар харагдана.' : `Тиймээс ${ans.toLowerCase()} харагдана.`] };
      } },
      { key: 'm2', title: 'Ньютоны дугуй', gen: R => {
        const n = R.pick([3, 4, 5, 6, 8, 9, 10, 12]);
        return { type: 'num', unit: '°', answer: 360 / n, q: `Ньютоны дугуйг **${n}** тэнцүү өнгөт хэсэгт хуваав. Нэг хэсгийн төв өнцөг хэдэн градус вэ?`,
          hints: ['Бүтэн дугуй 360°.', `360° ÷ ${n} = ?`], solution: [`360° ÷ ${n} = ${360 / n}°.`] };
      } },
      { key: 'm3', title: 'Аль нь их хазайх вэ?', gen: R => {
        const idx = R.shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, 3), most = R.pick([true, false]);
        const ans = RAIN[most ? Math.max(...idx) : Math.min(...idx)];
        return { type: 'choice', q: `Призмд эдгээрээс аль өнгө **хамгийн ${most ? 'их' : 'бага'}** хазайх вэ?`, choices: idx.map(i => RAIN[i]), answer: ans,
          hints: ['Улаан хамгийн бага, ягаан хамгийн их хазайдаг.', 'Солонгын дараалалд ягаан руу ойр байх тусам илүү хазайна.'],
          solution: [`Хазайлтын дараалал: ${RAIN.join(' < ').toLowerCase()}.`, `Хариу: ${ans.toLowerCase()}.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Гэрэл холих', gen: R => {
        const it = R.pick([
          { q: '**улаан** ба **ногоон**', a: 'Шар' }, { q: '**ногоон** ба **хөх**', a: 'Цэнхэр' }, { q: '**улаан** ба **хөх**', a: 'Ягаан' },
          { q: '**улаан**, **ногоон**, **хөх** гурван', a: 'Цагаан' },
        ]);
        return { type: 'choice', q: `Цагаан хана дээр ${it.q} гэрлийг давхцуулж тусгавал ямар өнгө гарах вэ?`, choices: [it.a, ...others(R, it.a, ['Шар', 'Цэнхэр', 'Ягаан', 'Цагаан', 'Хар', 'Хүрэн'])], answer: it.a,
          hints: ['Гэрлийг холиход өнгө **цайвар** болдог — будаг холихоос өөр.', 'Утасны дэлгэцийн улаан, ногоон, хөх цэгүүдийг сана.'],
          solution: ['Улаан + ногоон = шар; ногоон + хөх = цэнхэр; улаан + хөх = ягаан; гурвуулаа = цагаан.', `Хариу: ${it.a.toLowerCase()}.`] };
      } },
      { key: 'h2', title: 'Хоёр шүүлтүүр', gen: R => {
        const [f1, f2] = R.shuffle([...FIL2]).slice(0, 2), res = mix(f1.rgb, f2.rgb);
        const ans = res === 'хар' ? 'Гэрэл гарахгүй (харанхуй)' : `${cap(res)} гэрэл`;
        const pool = ['Гэрэл гарахгүй (харанхуй)', 'Улаан гэрэл', 'Ногоон гэрэл', 'Хөх гэрэл', 'Цагаан гэрэл', 'Шар гэрэл'];
        return { type: 'choice', q: `Цагаан гэрлийг эхлээд **${f1.n}**, дараа нь **${f2.n}** шүүлтүүрээр нэвтрүүлбэл юу гарах вэ?`, choices: [ans, ...others(R, ans, pool)], answer: ans,
          hints: ['Шүүлтүүр бүр зөвхөн өөрийн өнгийг нэвтрүүлнэ. Шар шүүлтүүр улаан ба ногооныг, цэнхэр нь ногоон ба хөхийг нэвтрүүлдэг.', 'Хоёр шүүлтүүрийг хоёуланг нь давах өнгө байна уу?'],
          solution: [`1-р шүүлтүүрийн дараа: ${f1.n} гэрэл.`, `2-р шүүлтүүр (${f2.n}) үүнээс зөвхөн өөрийн өнгийг нэвтрүүлнэ.`, `Хариу: ${ans.toLowerCase()}.`] };
      } },
      { key: 'h3', title: 'Шилээр харах', gen: R => {
        const o = R.pick(PICK_OBJ), f = R.pick(LIGHT), ans = cap(mix(o.rgb, f.rgb));
        return { type: 'choice', q: `Цагаан гэрэлд байгаа ${o.acc} **${f.n}** өнгийн шилээр (шүүлтүүрээр) харвал ямар өнгөтэй харагдах вэ?`, choices: [ans, ...others(R, ans, ['Улаан', 'Ногоон', 'Хөх', 'Хар', 'Цагаан', 'Шар'])], answer: ans,
          hints: [`${o.n} ${o.own} ойлгодог.`, `${cap(f.n)} шил зөвхөн ${f.n} гэрлийг нэвтрүүлнэ.`],
          solution: [`${o.n} ${o.own} ойлгодог.`, `Шил зөвхөн ${f.n} гэрлийг нүдэнд хүргэнэ.`, ans === 'Хар' ? 'Хоёулаа давах өнгө алга — хар харагдана.' : `Хариу: ${ans.toLowerCase()}.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Призм цагаан гэрлийг юу болгодог вэ?', choices: ['Олон өнгөнд задалдаг', 'Хар болгодог', 'Дулаан болгодог', 'Зөвхөн улаан болгодог'], answer: 'Олон өнгөнд задалдаг', explain: 'Өнгө бүр призмд өөр хэмжээгээр хугардаг тул цагаан гэрэл солонгын өнгөнүүдэд задардаг.' },
    { type: 'choice', q: 'Солонгын өнгөнүүдийн аль нь призмд **хамгийн бага** хазайдаг вэ?', choices: ['Улаан', 'Ногоон', 'Хөх', 'Ягаан'], answer: 'Улаан', explain: 'Улаан хамгийн бага, ягаан хамгийн их хазайдаг.' },
    { type: 'choice', q: 'Ногоон навч цагаан гэрэлд яагаад ногоон харагддаг вэ?', choices: ['Ногоон гэрлийг ойлгож, бусдыг шингээдэг', 'Ногоон гэрлийг шингээдэг', 'Өөрөө ногоон гэрэл цацруулдаг', 'Бүх гэрлийг ойлгодог'], answer: 'Ногоон гэрлийг ойлгож, бусдыг шингээдэг', explain: 'Биет өөрийн өнгийн гэрлийг ойлгоно — тэр гэрэл нүдэнд хүрч бид өнгийг хардаг.' },
    { type: 'choice', q: 'Ногоон навчийг **улаан** гэрлээр гэрэлтүүлбэл ямар харагдах вэ?', choices: ['Хар', 'Ногоон', 'Улаан', 'Шар'], answer: 'Хар', explain: 'Навч зөвхөн ногоон гэрлийг ойлгоно. Улаан гэрэлд ногоон алга тул юу ч ойлгохгүй — хар харагдана.' },
    { type: 'num', q: 'Солонгыг хэдэн өнгөтэй гэж ярьдаг вэ?', answer: 7, unit: 'өнгө', explain: 'Улаан, улбар шар, шар, ногоон, цэнхэр, хөх, ягаан — долоо.' },
  ],
  summary: [
    'Цагаан гэрэл — олон **өнгөт гэрлийн холимог**.',
    '**Призм** гэрлийг хугалж задална: улаан хамгийн бага, ягаан хамгийн их хазайна.',
    'Солонгын 7 өнгө: **улаан, улбар шар, шар, ногоон, цэнхэр, хөх, ягаан**; борооны дусал призм шиг гэрлийг задалж солонго үүсгэнэ.',
    'Биет өөрийн өнгийн гэрлийг **ойлгож**, бусдыг **шингээнэ**: цагаан — бүгдийг ойлгоно, хар — бүгдийг шингээнэ.',
    'Ойлгох өнгө нь тусаж буй гэрэлд алга бол биет **хар** харагдана; шүүлтүүр өөрийн өнгөө л нэвтрүүлнэ.',
  ],
  links: [
    { title: 'PhET: Өнгөт хараа', url: 'https://phet.colorado.edu/sims/html/color-vision/latest/color-vision_mn.html', note: 'улаан, ногоон, хөх гэрлийг холиход ямар өнгө харагдахыг туршина' },
    { title: 'PhET: Гэрлийн хугарал', url: 'https://phet.colorado.edu/sims/html/bending-light/latest/bending-light_mn.html', note: '«Призм» хэсэгт цагаан гэрлийг өнгөнд задалж үзнэ' },
  ],
  glossary: [
    ['Цагаан гэрэл', 'Олон өнгийн гэрлийн холимог (нарны гэрэл).'],
    ['Призм', 'Гэрлийг хугалж өнгөнд задалдаг гурвалжин шил.'],
    ['Гэрлийн задрал', 'Өнгө бүр өөр хэмжээгээр хугарснаар цагаан гэрэл өнгөнүүдэд салах үзэгдэл.'],
    ['Спектр', 'Задарсан гэрлийн өнгөнүүдийн зурвас — улаанаас ягаан хүртэл.'],
    ['Солонго', 'Борооны дуслууд нарны гэрлийг задалснаар тэнгэрт үүсэх өнгөт нум.'],
    ['Ойлт', 'Биет гэрлийг буцааж ойлгох үзэгдэл — бид ойсон гэрлийг хардаг.'],
    ['Шингээлт', 'Биет гэрлийг өөртөө авч, ихэвчлэн дулаан болгох үзэгдэл.'],
    ['Шүүлтүүр', 'Зөвхөн өөрийн өнгийн гэрлийг нэвтрүүлдэг өнгөт шил эсвэл хальс.'],
    ['Ньютоны дугуй', 'Өнгөт хэсгүүдтэй дугуй; хурдан эргэхэд өнгөнүүд нийлж цайвар харагдана.'],
  ],
};
