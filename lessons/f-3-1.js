// Физик · Бүлэг 3 · Гэрлийн үзэгдэл (сурах бичиг, х. 32).
// 3D лаборатори: (1) Ойлт — толийг эргүүлж, гар чийдэнгийн нарийн цацрагаар 3 одыг онох (тусгал = ойлт);
// (2) Сүүдэр — модыг чийдэн ба дэлгэцийн хооронд зөөж, сүүдрийн хэмжээ хэрхэн өөрчлөгдөхийг хэмжих.
// Тоо нь 6-р ангид тохирсон загвар: чийдэн → дэлгэц 240 см, мод 20 см өндөр.
import { THREE, makeStage, h, slider, button, canvasTexture, bench } from './kit.js';

const RAD = Math.PI / 180;
const B_IN = 25;                                   // ирж буй цацрагийн чиглэл (дээрээс харахад, градус)
const A0 = B_IN + 135;                             // толины нормалын анхны чиглэл: эргэлт 0 үед тусгал 45°
const STARS = [{ s: 25 }, { s: 0 }, { s: -25 }];   // од бүрийг онох толины эргэлт
const DIST = 240, OBJ = 20, CM = 0.02;             // см; 1 см = 0.02 нэгж
const GOALS = [{ k: 2, a: 120 }, { k: 3, a: 80 }, { k: 4, a: 60 }];
const VIEW = {
  oilt: { pos: [-0.55, 6.6, 3.0], target: [-0.65, 0.3, -0.95] },   // чийдэн, толь, 3 од бүгд харагдана (дээд самбарын доор)
  suuder: { pos: [-1.5, 2.6, 6.2], target: [0.35, 1.25, 0] },     // дэлгэцийн нүүрийг илүү шууд харна
};
const O = new THREE.Vector3(0, 0.45, 0), UP = new THREE.Vector3(0, 1, 0);
const dir = b => new THREE.Vector3(Math.cos(b * RAD), 0, -Math.sin(b * RAD));
const n180 = a => ((a % 360) + 540) % 360 - 180;
const incid = s => Math.abs(45 - s);               // тусгалын өнцөг
const outAng = s => B_IN + 90 + 2 * s;             // ойсон цацрагийн чиглэл

// Цацрагийг хоёр цэгийн хооронд сунгана (цилиндр нь y тэнхлэгийн дагуу, өндөр 1).
function between(m, a, b) {
  const d = b.clone().sub(a), len = d.length();
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.divideScalar(len));
  m.scale.set(1, len, 1);
}
// Өнцгийн тоо бичих жижиг шошго
function label(size = 0.46) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(size, size / 2, 1); sp.renderOrder = 10;
  sp.write = (txt, color) => {
    const g = c.getContext('2d'); g.clearRect(0, 0, 128, 64);
    g.font = 'bold 40px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 8; g.strokeStyle = 'rgba(7,11,31,.9)'; g.strokeText(txt, 64, 34);
    g.fillStyle = color; g.fillText(txt, 64, 34); tex.needsUpdate = true;
  };
  return sp;
}
function mirrorMap() {
  return canvasTexture(128, 128, (g, w, hh) => {
    const grd = g.createLinearGradient(0, 0, w, hh);
    grd.addColorStop(0, '#eaf4ff'); grd.addColorStop(0.5, '#b9cfe8'); grd.addColorStop(1, '#e3efff');
    g.fillStyle = grd; g.fillRect(0, 0, w, hh);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(w * 0.15, hh); g.lineTo(w * 0.55, 0); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.35, hh); g.lineTo(w * 0.75, 0); g.stroke();
  });
}
function starShape(r1, r2) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? r2 : r1, a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return shape;
}

function mount({ stage, overlay, panel, completeLab, fmt, sfx }) {
  const S = makeStage(stage, { pos: VIEW.oilt.pos, target: VIEW.oilt.target, minDist: 2, maxDist: 12, bg: 0x070b1f, fov: 42 });
  const { scene, camera, controls, renderer } = S;
  scene.fog = null;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const lights = scene.children.filter(o => o.isLight).map(l => [l, l.intensity]);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const table = bench(7.4, 4.6);
  table.position.y = -0.04; scene.add(table);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x8b95b8, roughness: 0.5, metalness: 0.4 });
  const beamMat = (op, color = 0xfff2a8) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false });
  const beamGeo = r => new THREE.CylinderGeometry(r, r, 1, 12, 1, true);

  // ══ 1) ОЙЛТ ══
  const G1 = new THREE.Group(); scene.add(G1);
  const mirror = new THREE.Group(); mirror.position.copy(O); G1.add(mirror);
  const frame = new THREE.MeshStandardMaterial({ color: 0x2b3350, roughness: 0.6 });
  const face = new THREE.MeshStandardMaterial({ map: mirrorMap(), roughness: 0.12, metalness: 0.15, emissive: 0x223355, emissiveIntensity: 0.5 });
  const pane = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.62, 0.05), [frame, frame, frame, frame, face, frame]);
  mirror.add(pane);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10), metalMat); post.position.y = -0.38; mirror.add(post);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.05, 40), new THREE.MeshStandardMaterial({ color: 0x3a4a8c, roughness: 0.5 }));
  disc.position.set(0, 0.025, 0); G1.add(disc);
  // нормал — толинд перпендикуляр тасархай шугам (толитой хамт эргэнэ)
  const normal = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.03), new THREE.Vector3(0, 0, 1.3)]),
    new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 0.07, gapSize: 0.05, transparent: true, opacity: 0.85 }));
  normal.computeLineDistances(); normal.raycast = () => {}; mirror.add(normal);   // шугам товшилтыг булаахгүй

  // гар чийдэн (+x чиглэлд гэрэлтэнэ)
  const torch = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3a4a8c, roughness: 0.4, metalness: 0.3 });
  const tBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 24), bodyMat); tBody.rotation.z = -Math.PI / 2; tBody.position.x = -0.33;
  const tHead = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.18, 24), bodyMat); tHead.rotation.z = -Math.PI / 2;
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 32), lensMat); lens.rotation.y = Math.PI / 2; lens.position.x = 0.095;
  const tBtn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.05), new THREE.MeshStandardMaterial({ color: 0xff5a5a })); tBtn.position.set(-0.33, 0.11, 0);
  const tFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0x2a3150 })); tFoot.position.set(-0.2, -0.25, 0);
  torch.add(tBody, tHead, lens, tBtn, tFoot);
  torch.position.copy(O).addScaledVector(dir(B_IN), -2.6); torch.rotation.y = B_IN * RAD; G1.add(torch);
  const tip = O.clone().addScaledVector(dir(B_IN), -2.5);

  const inCore = new THREE.Mesh(beamGeo(0.02), beamMat(0.95)), inGlow = new THREE.Mesh(beamGeo(0.06), beamMat(0.18));
  const outCore = new THREE.Mesh(beamGeo(0.02), beamMat(0.95)), outGlow = new THREE.Mesh(beamGeo(0.06), beamMat(0.18));
  G1.add(inCore, inGlow, outCore, outGlow);
  between(inCore, tip, O); between(inGlow, tip, O);

  // өнцгийн нум ба тоо
  const arcIn = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 8), new THREE.MeshBasicMaterial({ color: 0xffd84d, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }));
  const arcOut = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 8), new THREE.MeshBasicMaterial({ color: 0x5dff9b, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }));
  [arcIn, arcOut].forEach(m => { m.rotation.x = -Math.PI / 2; m.position.copy(O); G1.add(m); });   // цацрагтай ижил өндөрт
  const labIn = label(), labOut = label(); G1.add(labIn, labOut);
  function arc(m, from, span) { m.geometry.dispose(); m.geometry = new THREE.RingGeometry(0.5, 0.56, 40, 1, from * RAD, span * RAD); }

  // онох 3 од
  const stars = STARS.map((st, n) => {
    const b = outAng(st.s), p = O.clone().addScaledVector(dir(b), 2.3);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.35, emissive: 0x3a2600 });
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.2, 0.085), { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), mat);
    m.position.copy(p); m.lookAt(O); G1.add(m);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), metalMat); stick.position.set(p.x, 0.21, p.z); G1.add(stick);
    const num = label(0.34); num.position.set(p.x, 0.86, p.z); num.write(String(n + 1), '#ffffff'); G1.add(num);
    return { m, mat, pulse: 0 };
  });

  // ══ 2) СҮҮДЭР ══
  const G2 = new THREE.Group(); scene.add(G2);
  const LX = -DIST * CM / 2, SX = DIST * CM / 2, LY = 1.0;   // чийдэн −2.4, дэлгэц +2.4
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff1b0 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16), bulbMat); bulb.position.set(LX, LY, 0); G2.add(bulb);
  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, LY - 0.09, 10), metalMat); lampStand.position.set(LX, (LY - 0.09) / 2, 0); G2.add(lampStand);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 24), metalMat); lampBase.position.set(LX, 0.02, 0); G2.add(lampBase);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), beamMat(0.25, 0xffe9a0)); glow.position.copy(bulb.position); G2.add(glow);
  const spot = new THREE.SpotLight(0xfff2d0, 4, 0, 0.36, 0.15, 0);
  spot.position.set(LX, LY, 0); spot.target.position.set(SX, LY, 0);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.camera.near = 0.1; spot.shadow.camera.far = 6; spot.shadow.bias = -0.0006;
  G2.add(spot, spot.target);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 2.6), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.95 }));
  screen.position.set(SX + 0.03, 1.0, 0); screen.receiveShadow = true; G2.add(screen);
  // мод — 20 см өндөр хавтгай дүрс, чийдэн рүү харсан
  const ts = new THREE.Shape();
  ts.moveTo(-0.03, -0.2); ts.lineTo(0.03, -0.2); ts.lineTo(0.03, -0.1); ts.lineTo(0.15, -0.1); ts.lineTo(0.06, 0.02); ts.lineTo(0.11, 0.02);
  ts.lineTo(0, 0.2); ts.lineTo(-0.11, 0.02); ts.lineTo(-0.06, 0.02); ts.lineTo(-0.15, -0.1); ts.lineTo(-0.03, -0.1); ts.closePath();
  const treeGeo = new THREE.ExtrudeGeometry(ts, { depth: 0.03, bevelEnabled: false }); treeGeo.translate(0, 0, -0.015);
  const tree = new THREE.Mesh(treeGeo, new THREE.MeshStandardMaterial({ color: 0x3fae5a, roughness: 0.6 }));
  tree.rotation.y = Math.PI / 2; tree.castShadow = true; G2.add(tree);
  const treeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, LY - 0.2, 8), metalMat); treeStand.castShadow = true; G2.add(treeStand);
  const treeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 16), metalMat); G2.add(treeBase);
  const rayMat = new THREE.LineBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.6 });
  const rayTop = new THREE.Line(new THREE.BufferGeometry(), rayMat), rayBot = new THREE.Line(new THREE.BufferGeometry(), rayMat);
  rayTop.frustumCulled = rayBot.frustumCulled = false;   // цэг нь байнга өөрчлөгддөг
  G2.add(rayTop, rayBot);

  // ── төлөв ──
  let mode = 'oilt', s = 10, a = 160, on = true, lamp = true, view = 'oilt', anim = null;
  const hit = {}, got = {};
  const conclusion = h('div', { class: 'classify', hidden: true });
  function showConclusion() {
    if (!conclusion.hidden || !STARS.every((_, i) => hit[i]) || !GOALS.every(g => got[g.k])) return;
    conclusion.hidden = false;
    const feedback = h('p', { 'aria-live': 'polite' });
    conclusion.append(
      h('p', { class: 'classify-q' }, 'Хэмжилтээ харьцуулаарай. Модыг чийдэнд ойртуулахад сүүдэр яаж өөрчлөгдсөн бэ?'),
      h('div', { class: 'classify-row' }, ...['Багассан', 'Томорсон', 'Хэвээр'].map(t => button(t, () => {
        if (t === 'Томорсон') {
          conclusion.replaceChildren(h('p', { class: 'good-line' }, '✓ Зөв! Модыг чийдэнд ойртуулахад сүүдэр томорсон.'));
          completeLab();
        } else {
          feedback.className = 'bad-line';
          feedback.textContent = 'Мод чийдэнгээс 120 см, дараа нь 60 см зайд байхад сүүдэр хэд дахин том байсныг харьцуулаарай.';
          sfx.bad();
        }
      }, 'choice'))), feedback);
  }
  const shadowH = () => OBJ * DIST / a;
  const num = v => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : fmt(v, 1));

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small'), h('b'));
  overlay.append(chip, big);
  const tabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Туршилтын горим' });
  const mirrorS = slider({ label: 'Толийг эргүүлэх', min: -40, max: 40, step: 1, value: s, unit: '°', fmtv: v => (v > 0 ? '+' : '') + v,
    onInput: v => { s = v; if (v % 5 === 0) sfx.tick(); apply(); } });
  const distS = slider({ label: 'Чийдэнгээс мод хүртэл', min: 50, max: 230, step: 10, value: a, unit: 'см',
    onInput: v => { a = v; sfx.tick(); apply(); } });
  const torchBtn = button('🔦 Гэрэл унтраах', () => { on = !on; sfx.switch(); apply(); }, 'btn ghost');
  const lampBtn = button('💡 Чийдэн унтраах', () => { lamp = !lamp; sfx.switch(); apply(); }, 'btn ghost');
  const tableBox = h('div', { class: 'disc' });

  function drawTabs() {
    tabs.replaceChildren(...[['oilt', '🪞 Ойлт', 'толиор од онох'], ['suuder', '🌑 Сүүдэр', 'сүүдрийн хэмжээ']].map(([k, t, sub]) =>
      h('button', { class: 'seg' + (mode === k ? ' on' : ''), role: 'tab', 'aria-selected': String(mode === k), type: 'button',
        onclick: () => { if (mode === k) return; mode = k; drawTabs(); goView(k); apply(); } }, t, h('small', null, sub))));
  }
  function drawTable() {
    if (mode === 'oilt') {
      const n = STARS.filter((_, i) => hit[i]).length;
      tableBox.replaceChildren(
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'Од'), h('th', null, 'Тусгал'), h('th', null, 'Ойлт'), h('th', null, `Онов (${n}/3)`))),
          h('tbody', null, ...STARS.map((st, i) => h('tr', { class: s === st.s ? 'on' : null }, h('td', null, `★ ${i + 1}`),
            h('td', null, hit[i] ? `${incid(st.s)}°` : '?'), h('td', null, hit[i] ? `${incid(st.s)}°` : '?'), h('td', null, hit[i] ? '✓' : ''))))),
        h('p', { class: 'disc-note' }, n === STARS.length
          ? '🎉 Бүх гурван одыг онолоо! Ямар ч өнцгөөр тусгасан, ойлтын өнцөг тусгалын өнцөгтэйгээ тэнцүү байлаа.'
          : 'Өнцгийг толинд перпендикуляр тасархай шугам — нормалаас хэмждэг. Шар нум — тусгал, ногоон нум — ойлт.'));
    } else {
      const n = GOALS.filter(g => got[g.k]).length;
      tableBox.replaceChildren(
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'Зорилт'), h('th', null, 'Чийдэнгээс мод'), h('th', null, `Болсон (${n}/3)`))),
          h('tbody', null, ...GOALS.map(g => h('tr', { class: a === g.a ? 'on' : null }, h('td', null, `${g.k} дахин (${OBJ * g.k} см)`),
            h('td', null, got[g.k] ? `${g.a} см` : '?'), h('td', null, got[g.k] ? '✓' : ''))))),
        h('p', { class: 'disc-note' }, n === GOALS.length
          ? '🎉 Бүгдийг олов! Чийдэнгээс дэлгэц хүртэлх зай мод хүртэлхээс хэд дахин их бол сүүдэр ч яг тэр хэмжээгээр том.'
          : 'Сүүдрийг 2, 3, 4 дахин том болго. Санаа: дэлгэц хүртэл 240 см — мод хүртэлх зай хэд дахин бага байх вэ?'));
    }
  }
  function goView(v) {
    view = v;
    const to = VIEW[v];
    anim = { t: reduced ? 1 : 0, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: new THREE.Vector3(...to.pos), toT: new THREE.Vector3(...to.target) };
    sfx.whoosh();
  }

  let lastMsg = '';
  function apply() {
    G1.visible = mode === 'oilt'; G2.visible = mode === 'suuder';
    // .btn-ийн CSS «hidden»-ийг дардаг тул display-ээр нууна
    for (const [el, show] of [[mirrorS, mode === 'oilt'], [torchBtn, mode === 'oilt'], [distS, mode === 'suuder'], [lampBtn, mode === 'suuder']]) el.style.display = show ? '' : 'none';
    for (const [l, i0] of lights) l.intensity = i0 * (mode === 'suuder' ? 0.16 : 1);
    S.ambient(mode === 'suuder' ? 0.12 : 1);   // харанхуй өрөөнд студийн тусгал ч бүдгэрнэ
    let msg;
    if (mode === 'oilt') {
      const al = A0 + s, rho = B_IN + 180, bo = outAng(s), i = incid(s);
      mirror.rotation.y = Math.atan2(Math.cos(al * RAD), -Math.sin(al * RAD));
      const target = STARS.findIndex(st => st.s === s);
      const end = O.clone().addScaledVector(dir(bo), target >= 0 ? 2.22 : 3.4);
      between(outCore, O, end); between(outGlow, O, end);
      const d1 = n180(rho - al), d2 = n180(bo - al);
      arc(arcIn, d1 >= 0 ? al : al + d1, Math.abs(d1)); arc(arcOut, d2 >= 0 ? al : al + d2, Math.abs(d2));
      labIn.position.copy(O).addScaledVector(dir(al + d1 / 2), 0.86).setY(0.5); labIn.write(`${i}°`, '#ffd84d');
      labOut.position.copy(O).addScaledVector(dir(al + d2 / 2), 0.86).setY(0.5); labOut.write(`${i}°`, '#5dff9b');
      [inCore, inGlow, outCore, outGlow, arcIn, arcOut, labIn, labOut].forEach(o => { o.visible = on; });
      lensMat.color.set(on ? 0xfff3c4 : 0x555a6a);
      torchBtn.textContent = on ? '🔦 Гэрэл унтраах' : '🔦 Гэрэл асаах';
      stars.forEach((st, n) => { st.mat.emissive.set(on && STARS[n].s === s ? 0xffb000 : hit[n] ? 0x6a4a00 : 0x3a2600); });
      big.firstChild.textContent = 'Тусгал · Ойлт';
      big.lastChild.textContent = on ? `${i}° = ${i}°` : '—';
      if (!on) msg = 'Гэрэл унтарсан байна. «🔦 Гэрэл асаах» дараарай.';
      else if (target >= 0) {
        if (!hit[target]) { hit[target] = true; stars[target].pulse = 1; sfx.ok(); }
        msg = `🎯 ${target + 1}-р одыг онолоо! Тусгал ${i}°, ойлт ${i}° — тэнцүү.`;
      } else msg = `Тусгалын өнцөг ${i}°, ойлтын өнцөг ${i}°. Толийг эргүүлж ойсон цацрагийг одонд хүргээрэй.`;
    } else {
      const x = LX + a * CM, k = DIST / a, H = shadowH();
      tree.position.set(x, LY, 0); treeStand.position.set(x, (LY - 0.2) / 2, 0); treeBase.position.set(x, 0.015, 0);
      const top = new THREE.Vector3(SX, LY + 0.2 * k, 0), bot = new THREE.Vector3(SX, LY - 0.2 * k, 0);
      rayTop.geometry.setFromPoints([bulb.position, top]); rayBot.geometry.setFromPoints([bulb.position, bot]);
      spot.visible = lamp; rayTop.visible = rayBot.visible = glow.visible = lamp;
      bulbMat.color.set(lamp ? 0xfff1b0 : 0x55596a);
      lampBtn.textContent = lamp ? '💡 Чийдэн унтраах' : '💡 Чийдэн асаах';
      big.firstChild.textContent = 'Сүүдрийн өндөр';
      big.lastChild.textContent = lamp ? `${num(H)} см` : '—';
      const goal = GOALS.find(g => g.a === a);
      if (!lamp) msg = 'Чийдэн унтарсан — сүүдэр ч, гэрэл ч алга. «💡 Чийдэн асаах» дараарай.';
      else if (goal) {
        if (!got[goal.k]) { got[goal.k] = true; sfx.ok(); }
        msg = `🎯 Сүүдэр яг ${goal.k} дахин том — ${num(H)} см! 240 ÷ ${a} = ${goal.k}.`;
      } else msg = `Мод чийдэнгээс ${a} см, дэлгэц 240 см-т. 240 ÷ ${a} ≈ ${num(k)} → сүүдэр ${num(H)} см.`;
    }
    if (msg !== lastMsg) { chip.textContent = msg; lastMsg = msg; }
    drawTable(); showConclusion();
  }

  panel.append(tabs, mirrorS, distS, h('div', { class: 'row' }, torchBtn, lampBtn), tableBox, conclusion);
  drawTabs(); apply();

  S.onPick(() => [torch, mirror, ...stars.map(st => st.m), bulb, tree, screen], hitObj => {
    const o = hitObj.object;
    if (torch.children.includes(o)) { on = !on; sfx.switch(); apply(); return; }
    if (o === bulb) { lamp = !lamp; sfx.switch(); apply(); return; }
    const n = stars.findIndex(st => st.m === o);
    if (n >= 0) chip.textContent = hit[n] ? `${n + 1}-р од: тусгал ${incid(STARS[n].s)}° байхад онов.` : `${n + 1}-р од: толийг эргүүлж ойсон цацрагийг энд хүргээрэй!`;
    else if (mirror.children.includes(o)) { sfx.glass(); chip.textContent = 'Толь: гөлгөр гадаргуу гэрлийг нэг чиглэлд ойлгоно. Тасархай шугам — нормал.'; }
    else if (o === tree) chip.textContent = 'Мод 20 см өндөр, тунгалаг бус — гэрлийг хааж ард нь сүүдэр үүсгэнэ.';
    else if (o === screen) chip.textContent = 'Дэлгэц чийдэнгээс 240 см-т. Шар шугамууд — модны оройгоор ба ёроолоор өнгөрөх шулуун цацраг.';
    lastMsg = chip.textContent;
  });

  S.onTick(dt => {
    for (const st of stars) if (st.pulse > 0) { st.pulse = Math.max(0, st.pulse - dt * 1.6); st.m.scale.setScalar(1 + 0.35 * Math.sin(st.pulse * Math.PI)); }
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

export default {
  id: 'f-3-1',
  chapter: 'Бүлэг 3. Бидний эргэн тойрон дахь гэрэл',
  title: 'Гэрлийн үзэгдэл',
  intro: 'Залуу минь, бид яагаад толинд өөрийгөө хардаг вэ? Яагаад үд дунд сүүдэр богино байдаг вэ? Өнөөдөр гэрлийн нууцыг туршиж үзье!',
  goals: [
    'Гэрлийн эх үүсвэрийг таних, гэрэл шулуун тархдагийг ойлгох',
    'Сүүдэр хэрхэн үүсдэг, хэмжээ нь юунаас хамаардгийг туршилтаар тогтоох',
    'Гэрлийн ойлтын хуулийг хэрэглэх: тусгалын өнцөг = ойлтын өнцөг',
  ],
  lab: {
    alt: 'Толиор гар чийдэнгийн цацрагийг ойлгож од онох, чийдэн ба дэлгэцийн хооронд модны сүүдрийг хэмжих 3D загвар',
    hint: '**🪞 Ойлт:** толийг эргүүлж, цацрагаар 3 одыг оноорой — шар ба ногоон нумын тоог харьцуул. **🌑 Сүүдэр:** модыг чийдэнд ойртуулж, холдуулж сүүдрийг 2, 3, 4 дахин том болгоорой! Хоёр хүснэгтээ бөглөөд дүгнэлтээ зөв сонговол од авна.',
    mount,
  },
  concepts: [
    { icon: '💡', title: 'Гэрлийн эх үүсвэр', text: 'Өөрөө гэрэл цацруулдаг биеийг **гэрлийн эх үүсвэр** гэнэ: Нар, од, гал, асаалттай чийдэн. **Сар, толь** гэрлийн эх үүсвэр биш — тэд бусдын гэрлийг ойлгодог.' },
    { icon: '➡️', title: 'Гэрэл шулуун тархана', text: 'Гэрэл **шулуун** замаар тархана. Гэрлийн замыг сумтай шулуунаар зурж, **цацраг** гэнэ. Тоостой өрөөнд нарны туяа шулуун «зам» болж харагддаг.' },
    { icon: '🌑', title: 'Сүүдэр', text: 'Тунгалаг бус биет гэрлийн замыг хаахад ард нь **сүүдэр** үүснэ. Биетийг гэрлийн эх үүсвэрт **ойртуулах** тусам сүүдэр **томорно**, холдуулах тусам жижгэрнэ.' },
    { icon: '🪞', title: 'Гэрлийн ойлт', text: 'Гэрэл гадаргууд тусаад буцаж ойно. Өнцгийг толинд перпендикуляр шугам — **нормалаас** хэмжинэ: **тусгалын өнцөг = ойлтын өнцөг**.' },
    { icon: '👀', title: 'Бид яаж хардаг вэ?', text: 'Биетээс **ойсон гэрэл нүдэнд** орсноор бид түүнийг хардаг. Гөлгөр толь гэрлийг нэг чиглэлд, барзгар цаас олон тийш (сарниулж) ойлгоно.' },
    { icon: '🥄', title: 'Гэрлийн хугарал', text: 'Гэрэл нэг орчноос нөгөөд (агаараас ус руу, уснаас агаарт) шилжихдээ чиглэлээ өөрчилнө — үүнийг **хугарал** гэнэ. Халбаганаас ойсон гэрэл уснаас гарахдаа хугардаг тул усан дахь хэсэг нь **хугархай** харагдана.' },
  ],
  facts: [
    { label: 'Гэрлийн хурд', text: 'Гэрэл секундэд ойролцоогоор **300 000 км** туулна — Дэлхийг 7,5 удаа тойрох зай! Нарны гэрэл Дэлхийд **8 минут 20 секундэд**, Сарнаас ойсон гэрэл 1,3 секундэд хүрдэг.', note: 'Нар Дэлхийгээс 150 сая км зайтай.' },
    { label: 'Хэрэглээ', text: '**Машины арын толь** ар талыг харуулна. **Перископ** хоёр толиор далд газраас харуулна. **Дугуйн гэрэл ойлгогч** машины гэрлийг буцааж ойлгон, жолоочид харагдуулна.', note: 'Шүдний эмч жижиг толиор шүдний ар талыг хардаг.' },
    { label: 'Хиртэлт', text: 'Сар Нар, Дэлхий хоёрын хооронд нэг шулуун дээр орж, **сүүдэр нь Дэлхий дээр** тусахад **нар хиртэнэ**. Дэлхийн сүүдэр Сар дээр тусахад **сар хиртэнэ**.', note: 'Нар хиртэлтийг хэзээ ч нүцгэн нүдээр харж болохгүй — тусгай шил хэрэгтэй!' },
  ],
  examples: [
    { title: 'Ойлтын өнцөг', steps: [
      '**Өгөгдсөн:** цацраг толины гадаргуутай 30° өнцөг үүсгэж тусав.',
      '**Олох:** тусгалын ба ойлтын өнцөг.',
      '**Санаа:** өнцгийг толинд перпендикуляр **нормалаас** хэмжинэ. Нормал толины гадаргуутай 90° өнцөг үүсгэнэ.',
      '**Бодох:** тусгалын өнцөг = 90° − 30° = 60°. Ойлтын өнцөг тусгалын өнцөгтэй тэнцүү — 60°.',
      '**Хариу:** тусгал 60°, ойлт 60°.',
    ] },
    { title: 'Сүүдрийн хэмжээ', steps: [
      '**Өгөгдсөн:** 20 см өндөр модыг чийдэнгээс 60 см-т, дэлгэцийг чийдэнгээс 240 см-т тавив.',
      '**Олох:** дэлгэц дээрх сүүдрийн өндөр.',
      '**Санаа:** гэрэл шулуун тархдаг тул дэлгэц хүртэлх зай мод хүртэлхээс хэд дахин их бол сүүдэр ч яг тэр хэмжээгээр том болно.',
      '**Бодох:** 240 ÷ 60 = 4 дахин. Сүүдэр = 20 см × 4 = 80 см.',
      '**Хариу:** 80 см.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Ойлтын өнцөг', gen: R => {
        const i = R.pick([10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80]);
        return { type: 'num', unit: '°', answer: i, q: `Цацраг толинд **${i}°** тусгалын өнцгөөр тусав. Ойлтын өнцөг хэдэн градус вэ?`,
          hints: ['Гэрлийн ойлтын хуулийг сана.', 'Тусгалын өнцөг = ойлтын өнцөг.'], solution: [`Ойлтын өнцөг = тусгалын өнцөг = ${i}°.`] };
      } },
      { key: 'e2', title: 'Гэрлийн эх үүсвэр', gen: R => {
        const src = R.pick(['Нар', 'Лааны дөл', 'Асаалттай чийдэн', 'Гал', 'Од']);
        const other = R.shuffle(['Сар', 'Толь', 'Ном', 'Цас', 'Цонхны шил']).slice(0, 3);
        return { type: 'choice', q: 'Аль нь **гэрлийн эх үүсвэр** вэ?', choices: [src, ...other], answer: src,
          hints: ['Өөрөө гэрэл гаргадаг уу, эсвэл бусдын гэрлийг ойлгодог уу?', 'Сар, толь бусдын гэрлийг л ойлгодог.'],
          solution: [`${src} өөрөө гэрэл цацруулдаг — гэрлийн эх үүсвэр.`] };
      } },
      { key: 'e3', title: 'Гэрэл ба сүүдэр', gen: R => {
        const it = R.pick([
          { q: 'Гэрэл ямар замаар тархдаг вэ?', a: 'Шулуун замаар', w: ['Муруй замаар', 'Тойрог замаар', 'Зөвхөн дээшээ'] },
          { q: 'Сүүдэр яагаад үүсдэг вэ?', a: 'Тунгалаг бус биет гэрлийн замыг хаадаг тул', w: ['Биет харанхуй гэрэл гаргадаг тул', 'Гэрэл биетийг тойрч явдаг тул', 'Агаар гэрлийг шингээдэг тул'] },
          { q: 'Бид номыг яаж хардаг вэ?', a: 'Номоос ойсон гэрэл нүдэнд ордог', w: ['Нүднээс гэрэл гарч номд тусдаг', 'Ном өөрөө гэрэл гаргадаг', 'Харанхуйд ч адилхан хардаг'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Гэрэл шулуун тархдаг гэдгийг сана.', 'Гэрэл хаагдах, ойх үзэгдлийг бод.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Толины гадаргуугаас хэмжсэн өнцөг', gen: R => {
        const g = R.pick([10, 20, 25, 30, 35, 40, 50, 55, 60, 65, 70, 80]);
        return { type: 'num', unit: '°', answer: 90 - g, q: `Цацраг толины **гадаргуутай** ${g}° өнцөг үүсгэж тусав. Ойлтын өнцөг хэдэн градус вэ?`,
          hints: ['Өнцгийг толины гадаргуугаас биш, **нормалаас** (толинд перпендикуляр шугам) хэмжинэ.', `Тусгалын өнцөг = 90° − ${g}°.`],
          solution: [`Тусгалын өнцөг = 90° − ${g}° = ${90 - g}°.`, `Ойлтын өнцөг = ${90 - g}°.`] };
      } },
      { key: 'm2', title: 'Хоёр цацрагийн хоорондох өнцөг', gen: R => {
        const t = R.pick([20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 140, 160]);
        return { type: 'num', unit: '°', answer: t / 2, q: `Тусгасан ба ойсон цацрагийн **хоорондох** өнцөг ${t}° байв. Тусгалын өнцөг хэдэн градус вэ?`,
          hints: ['Нормал энэ өнцгийг яг **тэн хуваана**.', `${t}° ÷ 2 = ?`], solution: [`Тусгал = ойлт тул ${t}° ÷ 2 = ${t / 2}°.`] };
      } },
      { key: 'm3', title: 'Сүүдрийн өндөр', gen: R => {
        const [a, D] = R.pick([[40, 120], [50, 200], [60, 240], [80, 240], [30, 120], [100, 300]]), o = R.pick([10, 15, 20]);
        return { type: 'num', unit: 'см', answer: o * D / a, q: `${o} см өндөр биетийг чийдэнгээс ${a} см-т, дэлгэцийг чийдэнгээс ${D} см-т тавив. Сүүдэр хэдэн см өндөр болох вэ?`,
          hints: ['Дэлгэц хүртэлх зай биет хүртэлхээс хэд дахин их вэ?', `${D} ÷ ${a} = ${D / a} дахин.`],
          solution: [`${D} ÷ ${a} = ${D / a} дахин.`, `Сүүдэр = ${o} см × ${D / a} = ${o * D / a} см.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Гэрлийн хурд', gen: R => {
        const it = R.pick([
          { what: 'Нарнаас Дэлхий хүртэл', km: '150 000 000', ans: 500, sol: ['150 000 000 ÷ 300 000 = 500 с.', '500 с = 8 минут 20 секунд.'] },
          { what: 'Дэлхийгээс Сар хүртэл', km: '384 000', ans: 1.28, tol: 0.03, sol: ['384 000 ÷ 300 000 = 1,28 с.', 'Сартай ярихад радио долгион бараг 1,3 секундэд хүрнэ.'] },
          { what: 'Дэлхийгээс холбооны хиймэл дагуул хүртэл', km: '36 000', ans: 0.12, tol: 0.005, sol: ['36 000 ÷ 300 000 = 0,12 с.'] },
        ]);
        return { type: 'num', unit: 'с', answer: it.ans, tol: it.tol, q: `Гэрэл секундэд 300 000 км туулдаг. ${it.what} ${it.km} км. Гэрэл хэдэн секундэд хүрэх вэ?`,
          hints: ['Хугацаа = зай ÷ хурд.', `${it.km} ÷ 300 000 = ?`], solution: it.sol };
      } },
      { key: 'h2', title: 'Хоёр толь', gen: R => {
        const i = R.pick([20, 25, 30, 35, 40, 50, 55, 60, 65, 70]);
        return { type: 'num', unit: '°', answer: 90 - i, q: `Хоёр толийг хоорондоо **90°** өнцөгтэй тавив. Цацраг 1-р толинд ${i}° тусгалын өнцгөөр тусаж ойгоод 2-р толинд тусав. 2-р толинд тусгалын өнцөг хэдэн градус вэ?`,
          hints: ['Хоёр толины нормалууд хоорондоо 90° өнцөгтэй.', `Ойсон цацраг 1-р нормалаас ${i}° хазайсан бол 2-р нормалаас 90° − ${i}° хазайна.`],
          solution: [`1-р толиос ойлт = ${i}°.`, `2-р толинд тусгал = 90° − ${i}° = ${90 - i}°.`, 'Сонирхолтой: ингэж хоёр удаа ойсон цацраг ирсэн зүг рүүгээ буцдаг — дугуйн гэрэл ойлгогчийн нууц!'] };
      } },
      { key: 'h3', title: 'Биетийг хаана тавих вэ?', gen: R => {
        const k = R.pick([2, 3, 4, 5, 6]), D = k * R.pick([30, 40, 50, 60]);
        return { type: 'num', unit: 'см', answer: D / k, q: `Дэлгэц чийдэнгээс ${D} см-т байна. Сүүдрийг биетээс **${k} дахин** том болгохын тулд биетийг чийдэнгээс хэдэн см-т тавих вэ?`,
          hints: [`Сүүдэр ${k} дахин том бол чийдэнгээс дэлгэц хүртэлх зай биет хүртэлхээс ${k} дахин их.`, `${D} ÷ ${k} = ?`],
          solution: [`${D} ÷ ${k} = ${D / k} см.`, `Шалгах: ${D} ÷ ${D / k} = ${k} дахин.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Аль нь **гэрлийн эх үүсвэр** вэ?', choices: ['Нар', 'Сар', 'Толь', 'Цас'], answer: 'Нар', explain: 'Нар өөрөө гэрэл цацруулдаг. Сар, толь, цас Нарны гэрлийг ойлгодог.' },
    { type: 'choice', q: 'Гэрэл ямар замаар тархдаг вэ?', choices: ['Шулуун', 'Муруй', 'Тойрог', 'Зигзаг'], answer: 'Шулуун', explain: 'Гэрэл шулуун замаар тархдаг тул сүүдэр үүсдэг.' },
    { type: 'num', q: 'Тусгалын өнцөг 35° бол ойлтын өнцөг хэдэн градус вэ?', answer: 35, unit: '°', explain: 'Тусгалын өнцөг ойлтын өнцөгтэй үргэлж тэнцүү.' },
    { type: 'choice', q: 'Биетийг чийдэнд **ойртуулбал** дэлгэц дээрх сүүдэр яах вэ?', choices: ['Томорно', 'Жижгэрнэ', 'Өөрчлөгдөхгүй', 'Алга болно'], answer: 'Томорно', explain: 'Биет чийдэнд ойртох тусам гэрлийн илүү их хэсгийг хааж, сүүдэр томорно.' },
    { type: 'choice', q: 'Усанд дүрсэн халбага яагаад хугархай харагддаг вэ?', choices: ['Гэрэл уснаас агаарт гарахдаа хугардаг', 'Халбага усанд нугардаг', 'Ус гэрэл гаргадаг', 'Гэрэл усанд ойдоггүй'], answer: 'Гэрэл уснаас агаарт гарахдаа хугардаг', explain: 'Халбаганы усан доторх хэсгээс ирсэн гэрэл уснаас агаарт гарахдаа чиглэлээ өөрчилж нүдэнд хүрнэ. Тиймээс тэр хэсэг нь байрнаасаа шилжсэн мэт харагдана.' },
  ],
  summary: [
    'Өөрөө гэрэл цацруулдаг бие — **гэрлийн эх үүсвэр** (Нар, гал, чийдэн). Сар, толь гэрлийг л ойлгодог.',
    'Гэрэл **шулуун** тархана; тунгалаг бус биет гэрлийг хаахад **сүүдэр** үүснэ.',
    'Биет гэрэлд ойртох тусам сүүдэр **томорно**: дэлгэц хүртэлх зай биет хүртэлхээс 3 дахин их бол сүүдэр 3 дахин том.',
    'Гэрлийн ойлт: **тусгалын өнцөг = ойлтын өнцөг**, хоёуланг нь нормалаас хэмжинэ.',
    'Гэрэл нэг орчноос нөгөөд шилжихдээ **хугарна**; гэрлийн хурд ≈ 300 000 км/с.',
  ],
  links: [
    { title: 'PhET: Гэрлийн хугарал', url: 'https://phet.colorado.edu/sims/html/bending-light/latest/bending-light_mn.html', note: 'гэрэл агаараас ус, шил рүү орохдоо хэрхэн хугардгийг туршина' },
    { title: 'PhET: Геометр оптикийн үндэс', url: 'https://phet.colorado.edu/sims/html/geometric-optics-basics/latest/geometric-optics-basics_mn.html', note: 'толь ба линзээр цацраг хэрхэн явдгийг зурж харуулна' },
  ],
  glossary: [
    ['Гэрлийн эх үүсвэр', 'Өөрөө гэрэл цацруулдаг бие (Нар, гал, чийдэн).'],
    ['Цацраг', 'Гэрлийн замыг заах сумтай шулуун.'],
    ['Сүүдэр', 'Тунгалаг бус биет гэрлийг хаасан газарт үүсэх харанхуй хэсэг.'],
    ['Хагас сүүдэр', 'Гэрлийн эх үүсвэрийн зөвхөн нэг хэсэг хаагдсан газрын бүдэг сүүдэр.'],
    ['Ойлт', 'Гэрэл гадаргууд тусаад буцаж ойх үзэгдэл.'],
    ['Нормал', 'Гадаргууд перпендикуляр (90°) татсан шугам — өнцгийг түүнээс хэмждэг.'],
    ['Тусгалын өнцөг', 'Тусаж буй цацраг ба нормалын хоорондох өнцөг.'],
    ['Ойлтын өнцөг', 'Ойсон цацраг ба нормалын хоорондох өнцөг.'],
    ['Хугарал', 'Гэрэл нэг орчноос нөгөөд шилжихдээ чиглэлээ өөрчлөх үзэгдэл.'],
    ['Хиртэлт', 'Сар эсвэл Дэлхийн сүүдэр нөгөөдөө тусах үзэгдэл.'],
  ],
};
