// Хими · Бүлэг 2 · Материалын шинж: гэрэл нэвтрүүлэх (сурах бичиг, х. 102).
// 3D лаборатори: гар чийдэн → материал → дэлгэц. Гэрлийн мэдрэгчийн хувь, цаана нь харагдах эсэх, ангилах даалгавар.
// Хувь нь 6-р ангид тохирсон загварын тоо (бодит хэмжилт материал, зузаанаас хамаарч өөр байна).
import { THREE, makeStage, h, slider, button, canvasTexture, bench } from './kit.js';

const KIND = { tun: 'Тунгалаг', hagas: 'Хагас тунгалаг', bus: 'Тунгалаг бус' };
const MATS = {
  none:    { name: 'Хоосон (агаар)', t: 100, kind: null, dot: '#22304f' },
  glass:   { name: 'Цонхны шил', t: 90, kind: 'tun', snd: 'glass', dot: '#cfefff' },
  plastic: { name: 'Тунгалаг хуванцар', t: 85, kind: 'tun', snd: 'glass', dot: '#e8fbff' },
  frosted: { name: 'Царцсан шил', t: 55, kind: 'hagas', snd: 'glass', dot: '#f2f4f6' },
  paper:   { name: 'Тослог цаас', t: 50, kind: 'hagas', snd: 'paper', dot: '#fff0c9', layers: true },
  cloth:   { name: 'Нимгэн даавуу', t: 35, kind: 'hagas', snd: 'cloth', dot: '#fafafa' },
  card:    { name: 'Картон', t: 0, kind: 'bus', snd: 'paper', dot: '#b98a55' },
  wood:    { name: 'Мод', t: 0, kind: 'bus', snd: 'knock', dot: '#9a6234' },
  metal:   { name: 'Төмөр хавтан', t: 0, kind: 'bus', snd: 'metal', dot: '#a9b3c2' },
};
const ORDER = ['none', 'glass', 'plastic', 'frosted', 'paper', 'cloth', 'card', 'wood', 'metal'];
const TESTS = ORDER.filter(k => k !== 'none');
const VIEW = {
  all: { pos: [-0.4, 2.9, 6.0], target: [0.1, 0.55, 0] },
  eye: { pos: [-1.9, 0.62, -0.18], target: [1.05, 0.55, -0.4] },
};

// Материал бүрийн гадаргуугийн хээ
function weaveMap() {
  return canvasTexture(128, 128, (g, w, hh) => {
    g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, w, hh);
    g.strokeStyle = 'rgba(150,150,150,.35)'; g.lineWidth = 1;
    for (let i = 0; i < w; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, hh); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  });
}
function cardMap() {
  return canvasTexture(128, 128, (g, w, hh) => {
    g.fillStyle = '#b98a55'; g.fillRect(0, 0, w, hh);
    g.fillStyle = 'rgba(90,60,25,.25)';
    for (let x = 0; x < w; x += 10) g.fillRect(x, 0, 3, hh);
  });
}
function woodMap() {
  return canvasTexture(256, 256, (g, w, hh) => {
    g.fillStyle = '#9a6234'; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(60,30,10,${0.1 + (i % 7) * 0.04})`; g.lineWidth = 1 + (i % 3);
      const y = (i * 37) % hh;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 6, w * 0.6, y - 6, w, y + 2); g.stroke();
    }
  });
}
function spotMap(soft) {
  return canvasTexture(256, 256, (g, w, hh) => {
    const grd = g.createRadialGradient(128, 128, soft ? 6 : 96, 128, 128, 128);
    grd.addColorStop(0, 'rgba(255,246,220,1)');
    grd.addColorStop(soft ? 0.45 : 0.97, `rgba(255,236,190,${soft ? 0.55 : 1})`);
    grd.addColorStop(1, 'rgba(255,230,180,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, hh);
  });
}

function mount({ stage, overlay, panel, completeLab, fmt, sfx }) {
  const S = makeStage(stage, { pos: VIEW.all.pos, target: VIEW.all.target, minDist: 1.5, maxDist: 12, bg: 0x070b1f, fov: 42 });
  const { scene, camera, controls } = S;
  scene.fog = null;

  // ── ширээ, дэлгэц ──
  const table = bench(7.2, 2.6);
  table.position.y = -0.04; scene.add(table);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.7, 1.9), new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.95 }));
  screen.position.set(2.72, 0.85, 0); scene.add(screen);
  const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.26), new THREE.MeshStandardMaterial({ color: 0x2b3350, roughness: 0.5 }));
  sensor.position.set(2.66, 0.2, 0); scene.add(sensor);
  const sensorLed = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0x3dff9a }));
  sensorLed.rotation.y = -Math.PI / 2; sensorLed.position.set(2.615, 0.22, 0); scene.add(sensorLed);

  // ── гар чийдэн ──
  const torch = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3a4a8c, roughness: 0.4, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 24), bodyMat);
  body.rotation.z = -Math.PI / 2; body.position.x = -2.95;
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.12, 0.2, 24), bodyMat);
  head.rotation.z = -Math.PI / 2; head.position.x = -2.6;
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.17, 32), lensMat);
  lens.rotation.y = Math.PI / 2; lens.position.x = -2.495;
  const btnMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.05), new THREE.MeshStandardMaterial({ color: 0xff5a5a }));
  btnMesh.position.set(-2.95, 0.12, 0);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.44, 16), new THREE.MeshStandardMaterial({ color: 0x2a3150 }));
  foot.position.set(-2.8, -0.33, 0);
  torch.add(body, head, lens, btnMesh, foot);
  torch.position.y = 0.6; scene.add(torch);

  // ── туяа: чийдэн → материал, материал → дэлгэц (тод/сарнисан) ──
  const beamMat = op => new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam1 = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.17, 2.46, 40, 1, true), beamMat(0.13));
  beam1.rotation.z = -Math.PI / 2; beam1.position.set(-1.27, 0.6, 0); scene.add(beam1);
  const beamSharp = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.33, 2.58, 40, 1, true), beamMat(0.12));
  beamSharp.rotation.z = -Math.PI / 2; beamSharp.position.set(1.33, 0.6, 0); scene.add(beamSharp);
  const beamSoft = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.33, 2.58, 40, 1, true), beamMat(0.08));
  beamSoft.rotation.z = -Math.PI / 2; beamSoft.position.set(1.33, 0.6, 0); scene.add(beamSoft);
  const spotMat = soft => new THREE.MeshBasicMaterial({ map: spotMap(soft), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
  const spotSharp = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), spotMat(false));
  const spotSoft = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), spotMat(true));
  [spotSharp, spotSoft].forEach(sp => { sp.rotation.y = -Math.PI / 2; sp.position.set(2.69, 0.75, 0); scene.add(sp); });

  // ── дээж барих тавиур ба хавтан ──
  const holderMat = new THREE.MeshStandardMaterial({ color: 0x8b95b8, roughness: 0.5, metalness: 0.4 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 1.15), holderMat); base.position.set(0, 0.025, 0); scene.add(base);
  for (const z of [-0.55, 0.55]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.15, 0.03), holderMat); p.position.set(0, 0.6, z); scene.add(p); }
  const mats = {
    glass: new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transmission: 1, roughness: 0.02, thickness: 0.04, ior: 1.5 }),
    plastic: new THREE.MeshPhysicalMaterial({ color: 0xf0fbff, transmission: 0.95, roughness: 0.1, thickness: 0.05, ior: 1.45 }),
    frosted: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.6, thickness: 0.05, ior: 1.5 }),
    paper: new THREE.MeshPhysicalMaterial({ color: 0xfff0c9, transmission: 0.6, roughness: 0.9, thickness: 0.02 }),
    cloth: new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: weaveMap(), transmission: 0.45, roughness: 1, thickness: 0.02 }),
    card: new THREE.MeshStandardMaterial({ map: cardMap(), roughness: 0.95 }),
    wood: new THREE.MeshStandardMaterial({ map: woodMap(), roughness: 0.8 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xa9b3c2, roughness: 0.28, metalness: 0.9 }),
  };
  mats.cloth.map.repeat.set(4, 4);
  // Утсан дээр (хуруугаар удирддаг) энгийн тунгалаг материал: зарим утсанд «transmission» гацдаг, мөн хөнгөн.
  if (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) {
    const tm = (color, opacity, extra = {}) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.2, depthWrite: false, ...extra });
    mats.glass = tm(0xcfefff, 0.18, { metalness: 0.1 });
    mats.plastic = tm(0xe8fbff, 0.25);
    mats.frosted = tm(0xf4f6f8, 0.72, { roughness: 0.8 });
    mats.paper = tm(0xfff0c9, 0.7, { roughness: 0.9 });
    mats.cloth = tm(0xffffff, 0.78, { roughness: 1, map: weaveMap() });
    mats.cloth.map.repeat.set(4, 4);
  }
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 1.0), mats.glass);
  sheet.position.set(0, 0.62, 0); scene.add(sheet);

  // ── цаана нь байх шар од ──
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.09 : 0.21, a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }),
    new THREE.MeshStandardMaterial({ color: 0xffc83d, roughness: 0.35, emissive: 0x5a3a00 }));
  star.rotation.y = -Math.PI / 2; star.position.set(1.05, 0.58, -0.4); scene.add(star);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8), holderMat); stick.position.set(1.09, 0.2, -0.4); scene.add(stick);

  // ── төлөв ──
  let key = 'none', layers = 1, on = true, view = 'all', shown = 100;
  let anim = null;                    // камерын шилжилт
  const sorted = {};                  // зөв ангилсан материал
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const trans = () => {
    const M = MATS[key];
    if (!M.layers) return M.t;
    return 100 * Math.pow(M.t / 100, layers);
  };
  const pct = v => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : fmt(v, 1));

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small', null, 'Гэрлийн мэдрэгч'), h('b'));
  overlay.append(chip, big);
  const matGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Материал' });
  const layerS = slider({ label: 'Тослог цаасны давхарга', min: 1, max: 3, step: 1, value: 1, unit: 'давхар', onInput: v => { layers = v; apply(true); } });
  const torchBtn = button('🔦 Гэрэл унтраах', () => { on = !on; sfx.switch(); apply(true); }, 'btn ghost');
  const viewBtn = button('👁 Цаанаас нь харах', () => { goView(view === 'all' ? 'eye' : 'all'); }, 'btn ghost');
  const ask = h('div', { class: 'classify' });
  const tableBox = h('div', { class: 'disc' });

  function drawMats() {
    matGrid.replaceChildren(...ORDER.map(k => h('button', { class: 'mat' + (k === key ? ' on' : '') + (sorted[k] ? ' done' : ''), type: 'button', 'aria-pressed': String(k === key),
      onclick: () => { key = k; if (MATS[k].snd) sfx[MATS[k].snd](); drawMats(); apply(true); } },
      h('i', { style: `background:${MATS[k].dot}` }), MATS[k].name, sorted[k] ? ' ✓' : '')));
  }
  function drawAsk(msg) {
    const M = MATS[key];
    if (!M.kind) { ask.replaceChildren(h('p', { class: 'muted small' }, 'Материал сонгоод «Энэ ямар материал вэ?» гэсэн асуултад хариулаарай.')); return; }
    ask.replaceChildren(...[
      h('p', { class: 'classify-q' }, `«${M.name}» ямар материал вэ?`),
      h('div', { class: 'classify-row' }, ...Object.entries(KIND).map(([k, t]) => h('button', { class: 'choice' + (sorted[key] && M.kind === k ? ' ok' : ''), type: 'button', disabled: sorted[key] ? true : null,
        onclick: () => {
          if (!on) { drawAsk('Эхлээд гэрлээ асааж, мэдрэгчийн заалтыг ажиглаарай.'); return; }
          if (k === M.kind) {
            sorted[key] = true; sfx.ok(); drawMats(); drawTable();
            drawAsk(`✓ Зөв! ${M.name} — ${KIND[k].toLowerCase()}.`);
          } else {
            sfx.bad();
            drawAsk(`✗ Дахин бод: мэдрэгч ${pct(trans())}% заасан. ${M.t >= 80 ? 'Бараг бүх гэрэл нэвтэрсэн.' : M.t > 0 ? 'Гэрлийн зарим нь л нэвтэрсэн.' : 'Гэрэл огт нэвтэрсэнгүй.'}`);
          }
        } }, t))),
      msg ? h('p', { class: msg.startsWith('✓') ? 'good-line' : 'bad-line' }, msg) : null].filter(Boolean));   // null «null» бичвэр болдог
  }
  function drawTable() {
    const rows = TESTS.map(k => h('tr', { class: k === key ? 'on' : null },
      h('td', null, h('i', { style: `background:${MATS[k].dot}` }), MATS[k].name),
      h('td', null, !on ? '—' : MATS[k].layers ? '50% (1 давхар)' : `${MATS[k].t}%`),
      h('td', null, sorted[k] ? `✓ ${KIND[MATS[k].kind]}` : '?')));
    const n = TESTS.filter(k => sorted[k]).length;
    if (n === TESTS.length) completeLab();
    tableBox.replaceChildren(
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Материал'), h('th', null, 'Гэрэл'), h('th', null, `Бүлэг (${n}/${TESTS.length})`))), h('tbody', null, ...rows)),
      h('p', { class: 'disc-note' }, n === TESTS.length
        ? '🎉 Бүгдийг зөв ангиллаа! Тунгалаг — тод, хагас тунгалаг — бүдэг, тунгалаг бус — сүүдэр.'
        : !on ? 'Гэрлээ асаагаад материал бүрийг шалгаарай.' : 'Энэ туршилтад: 80%-иас их — тунгалаг; 0%-иас их, 80%-иас бага — хагас тунгалаг; 0% — тунгалаг бус. Цаана нь хэр харагдахыг «👁»-ээр шалгаарай.'));
  }

  function goView(v) {
    view = v;
    viewBtn.textContent = v === 'eye' ? '↩ Ерөнхий харагдац' : '👁 Цаанаас нь харах';
    const to = VIEW[v];
    anim = { t: reduced ? 1 : 0, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: new THREE.Vector3(...to.pos), toT: new THREE.Vector3(...to.target) };
    sfx.whoosh();
  }

  let lastMsg = '';
  function apply(beep) {
    const M = MATS[key];
    layerS.hidden = !M.layers;
    sheet.visible = key !== 'none';
    if (key !== 'none') {
      sheet.material = mats[key];
      sheet.scale.x = M.layers ? layers : 1;
      if (M.layers) {
        if (mats.paper.isMeshPhysicalMaterial) mats.paper.transmission = [0.6, 0.38, 0.2][layers - 1];
        else mats.paper.opacity = [0.7, 0.82, 0.9][layers - 1];
      }
    }
    lensMat.color.set(on ? 0xfff3c4 : 0x555a6a);
    torchBtn.textContent = on ? '🔦 Гэрэл унтраах' : '🔦 Гэрэл асаах';
    let msg;
    const T = trans();
    if (!on) {
      shown = 0;
      big.lastChild.textContent = '—';
      msg = 'Гэрэл унтарсан байна. «🔦 Гэрэл асаах» дараарай.';
    } else if (key === 'none') msg = 'Материалгүй: мэдрэгч 100% заана. Материал сонгоод гэрлийн замд тавиарай.';
    else if (M.kind === 'tun') msg = `${M.name}: гэрлийн ${pct(T)}% нэвтэрлээ — цаана нь тод харагдана.`;
    else if (M.kind === 'hagas') msg = `${M.name}: гэрлийн ${pct(T)}% нэвтэрлээ — цаана нь бүдэг харагдана.`;
    else msg = `${M.name}: гэрэл нэвтэрсэнгүй (0%) — ард нь сүүдэр үүслээ.`;
    if (msg !== lastMsg) { chip.textContent = msg; lastMsg = msg; }
    drawAsk(); drawTable();
    if (beep && on) setTimeout(() => sfx.beep(T / 100), 160);
  }

  panel.append(matGrid, layerS, h('div', { class: 'row' }, torchBtn, viewBtn), ask, tableBox);
  drawMats(); apply(false);

  S.onPick(() => [sheet, star, torch, sensor], hit => {
    const o = hit.object;
    if (o === star || o === stick) { chip.textContent = view === 'eye' ? 'Шар од: материалын цаана байна. Тод харагдаж байна уу?' : 'Шар од материалын цаана байна — «👁 Цаанаас нь харах» дараад шалга.'; }
    else if (o === sensor) chip.textContent = on ? `Дэлгэцэнд гэрлийн ${pct(trans())}% хүрлээ.` : 'Мэдрэгчийн заалтыг харахын тулд гэрлээ асаагаарай.';
    else if (torch.children.includes(o)) { on = !on; sfx.switch(); apply(true); return; }
    else if (o === sheet && MATS[key].snd) sfx[MATS[key].snd]();
    lastMsg = chip.textContent;
  });

  S.onTick(dt => {
    // мэдрэгчийн тоо зөөлөн өөрчлөгдөнө, туяа ба толбо түүнийг дагана
    const target = on ? trans() : 0;
    shown += (target - shown) * Math.min(1, dt * 8);
    if (Math.abs(target - shown) < 0.5) shown = target;   // ойртвол шууд тогтоно
    big.lastChild.textContent = !on ? '—' : `${shown === target ? pct(target) : Math.round(shown)}%`;
    const k = shown / 100, M = MATS[key], soft = M.kind === 'hagas';
    beam1.visible = on;
    beamSharp.visible = on && !soft && k > 0.01; beamSharp.material.opacity = 0.12 * k;
    beamSoft.visible = on && soft && k > 0.01; beamSoft.material.opacity = 0.09 * k;
    spotSharp.visible = on && !soft && k > 0.01; spotSharp.material.opacity = k;
    spotSoft.visible = on && soft && k > 0.01; spotSoft.material.opacity = 0.95 * k;
    sensorLed.material.color.setHSL(0.38, 1, 0.12 + 0.45 * k);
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
  id: 'h-2-1',
  chapter: 'Бүлэг 2. Материалын шинж чанар',
  title: 'Материалын гэрэл нэвтрүүлэх шинж',
  intro: 'Залуу минь, яагаад цонхыг шилээр, хөшгийг зузаан даавуугаар хийдэг вэ? Өнөөдөр материал гэрлийг хэрхэн нэвтрүүлдгийг туршъя!',
  goals: [
    'Материалыг гэрэл нэвтрүүлэх шинжээр нь тунгалаг, хагас тунгалаг, тунгалаг бус гэж ангилах',
    'Гэрлийн мэдрэгчийн заалтаар хэдэн хувь гэрэл нэвтэрснийг харьцуулах',
    'Материалыг хэрэглээнд нь тохируулан сонгох (цонх, хөшиг, чийдэнгийн бүрхүүл)',
  ],
  lab: {
    alt: 'Гар чийдэнгийн гэрэл янз бүрийн материалаар нэвтэрч дэлгэцэнд тусах 3D загвар',
    hint: 'Материал сонгоод дэлгэц дээрх толбо, мэдрэгчийн хувийг ажиглаарай. **«👁 Цаанаас нь харах»** дараад шар од хэр тод харагдахыг шалгаарай. Гэрэл асаалттай үед найман материалыг зөв ангилбал од авна!',
    mount,
  },
  concepts: [
    { icon: '💡', title: 'Гэрэл нэвтрүүлэх шинж', text: 'Материал гэрлийг хэр сайн нэвтрүүлж байгааг **гэрэл нэвтрүүлэх шинж** гэнэ. Үүгээр материалыг гурав ангилна.' },
    { icon: '🪟', title: 'Тунгалаг', text: 'Гэрлийн бараг бүгдийг нэвтрүүлнэ — цаана нь байгаа зүйл **тод** харагдана. Жишээ: цонхны шил, тунгалаг хуванцар, цэвэр ус, агаар.' },
    { icon: '🌫️', title: 'Хагас тунгалаг', text: 'Гэрлийн **зарим хэсгийг** нэвтрүүлж, сарниулна — цаана нь байгаа зүйл **бүдэг** харагдана. Жишээ: царцсан шил, тослог цаас, нимгэн даавуу.' },
    { icon: '🧱', title: 'Тунгалаг бус', text: 'Гэрлийг **огт нэвтрүүлэхгүй** — ард нь **сүүдэр** үүснэ. Жишээ: мод, картон, төмөр, чулуу.' },
    { icon: '📏', title: 'Зузаан чухал', text: 'Нимгэн цаас хагас тунгалаг ч, олон давхарлавал гэрэл бараг нэвтрэхгүй болно. Материалын **зузаан** гэрэл нэвтрэлтэд нөлөөлнө.' },
  ],
  facts: [
    { label: 'Хэрэглээ', text: '**Цонх** — тунгалаг шил (гэрэл орж, гадна харагдана). **Угаалгын өрөөний цонх** — царцсан шил (гэрэл ордог ч дотор харагдахгүй). **Хөшиг** — тунгалаг бус даавуу (гэрлийг хаадаг).', note: 'Материалыг хэрэглээнд нь тохируулан сонгодог.' },
    { label: 'Сонирхолтой', text: 'Цэвэр мөс тунгалаг байдаг ч дотроо агаарын **бөмбөлөгтэй** мөс цагаан, хагас тунгалаг харагддаг — бөмбөлөг гэрлийг сарниулдаг.', note: 'Нарны шил тунгалаг ч гэрлийн нэг хэсгийг шингээж, бараан харагдуулдаг.' },
  ],
  examples: [
    { title: 'Мэдрэгчийн заалтаар ангилах', steps: [
      '**Өгөгдсөн:** материалгүй үед мэдрэгч 100% заасан. Хуванцар хавтан тавихад 85%, тослог цаас тавихад 50%, картон тавихад 0% заажээ.',
      '**Олох:** материал бүр аль бүлэгт хамаарах вэ?',
      '**Санаа:** бараг бүгдийг нэвтрүүлбэл — тунгалаг, зарим хэсгийг — хагас тунгалаг, огт нэвтрүүлэхгүй бол — тунгалаг бус.',
      '**Бодох:** хуванцар 85% → тунгалаг; тослог цаас 50% → хагас тунгалаг; картон 0% → тунгалаг бус.',
      '**Хариу:** хуванцар — тунгалаг, тослог цаас — хагас тунгалаг, картон — тунгалаг бус.',
    ] },
    { title: 'Давхар цаас', steps: [
      '**Өгөгдсөн:** нэг давхар тослог цаас гэрлийн талыг нэвтрүүлдэг. Чийдэнгийн гэрэл 80 нэгж.',
      '**Олох:** 2 давхар цаасаар хэдэн нэгж гэрэл нэвтрэх вэ?',
      '**Санаа:** давхарга бүр гэрлийг тал болгоно.',
      '**Бодох:** 1-р давхарга: 80-ийн тал = 40. 2-р давхарга: 40-ийн тал = 20.',
      '**Хариу:** 20 нэгж. Давхарга нэмэгдэх тусам гэрэл багасна.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Материалыг ангилах', gen: R => {
        const it = R.pick([['Цонхны шил', 'Тунгалаг'], ['Тунгалаг хуванцар сав', 'Тунгалаг'], ['Цэвэр ус', 'Тунгалаг'], ['Царцсан шил', 'Хагас тунгалаг'],
          ['Тослог цаас', 'Хагас тунгалаг'], ['Нимгэн цагаан даавуу', 'Хагас тунгалаг'], ['Модон банз', 'Тунгалаг бус'], ['Картон хайрцаг', 'Тунгалаг бус'], ['Төмөр хавтан', 'Тунгалаг бус'], ['Ном', 'Тунгалаг бус']]);
        return { type: 'choice', q: `**${it[0]}** ямар материал вэ?`, choices: ['Тунгалаг', 'Хагас тунгалаг', 'Тунгалаг бус'], answer: it[1],
          hints: ['Цаана нь байгаа зүйл тод, бүдэг, эсвэл огт харагдахгүй юу гэж бод.', 'Тод — тунгалаг, бүдэг — хагас тунгалаг, харагдахгүй — тунгалаг бус.'],
          solution: [`${it[0]} — ${it[1].toLowerCase()} материал.`] };
      } },
      { key: 'e2', title: 'Бүлгийн нэрийг таних', gen: R => {
        const it = R.pick([['Цаана нь байгаа зүйл **тод** харагддаг материалыг юу гэдэг вэ?', 'Тунгалаг'], ['Цаана нь байгаа зүйл **бүдэг** харагддаг материалыг юу гэдэг вэ?', 'Хагас тунгалаг'], ['Гэрэл огт нэвтрүүлэхгүй, **сүүдэр** үүсгэдэг материалыг юу гэдэг вэ?', 'Тунгалаг бус']]);
        return { type: 'choice', q: it[0], choices: ['Тунгалаг', 'Хагас тунгалаг', 'Тунгалаг бус'], answer: it[1],
          hints: ['Гэрэл хэр их нэвтэрч байна вэ?', 'Бүгдийг — тунгалаг, хэсгийг — хагас тунгалаг, огт үгүй — тунгалаг бус.'], solution: [`Хариу: ${it[1]}.`] };
      } },
      { key: 'e3', title: 'Сүүдэр үүсгэх материал', gen: R => {
        const opq = R.pick(['Модон банз', 'Картон', 'Төмөр хавтан', 'Ном']);
        return { type: 'choice', q: 'Гар чийдэнгийн гэрэлд аль нь **сүүдэр** үүсгэх вэ?', choices: [opq, 'Цонхны шил', 'Тунгалаг хуванцар'], answer: opq,
          hints: ['Сүүдэр нь гэрэл нэвтэрч чадаагүй газарт үүснэ.', 'Тунгалаг бус материалыг ол.'], solution: [`${opq} гэрэл нэвтрүүлэхгүй — ард нь сүүдэр үүснэ.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Нэвтрээгүй гэрэл', gen: R => {
        const it = R.pick([['цонхны шил', R.int(85, 95)], ['хуванцар хавтан', R.int(82, 90)], ['царцсан шил', R.int(45, 65)], ['тослог цаас', R.int(40, 60)], ['нимгэн даавуу', R.int(25, 45)]]);
        return { type: 'num', unit: '%', answer: 100 - it[1],
          q: `Материалгүй үед мэдрэгч 100% заав. ${it[0][0].toUpperCase()}${it[0].slice(1)} тавихад ${it[1]}% заажээ. Хэдэн хувь гэрэл **нэвтэрсэнгүй** вэ?`,
          hints: ['Анхны 100%-иас нэвтэрсэн хувийг хас.', `100 − ${it[1]} = ?`], solution: [`100 − ${it[1]} = ${100 - it[1]}%.`, 'Энэ хэсэг нь материалд шингэсэн эсвэл буцаж ойсон.'] };
      } },
      { key: 'm2', title: 'Хэрэглээнд тохирох материал', gen: R => {
        const it = R.pick([
          ['Угаалгын өрөөний цонхонд (гэрэл орох ч дотор харагдахгүй) аль нь тохирох вэ?', 'Царцсан шил', ['Цонхны тунгалаг шил', 'Төмөр хавтан']],
          ['Өглөө нарны гэрэл оруулахгүй харанхуй хөшигт аль нь тохирох вэ?', 'Зузаан даавуу', ['Нимгэн цагаан хөшиг', 'Тунгалаг хуванцар']],
          ['Дэлгүүрийн цонхонд (бараа сайн харагдах) аль нь тохирох вэ?', 'Цонхны тунгалаг шил', ['Царцсан шил', 'Модон банз']],
          ['Гэрлийг зөөлөн тараах чийдэнгийн бүрхүүлд аль нь тохирох вэ?', 'Цагаан хагас тунгалаг хуванцар', ['Төмөр', 'Цонхны тунгалаг шил']],
        ]);
        return { type: 'choice', q: it[0], choices: [it[1], ...it[2]], answer: it[1],
          hints: ['Гэрэл хэр их орох ёстой вэ, цаана нь харагдах ёстой юу гэж бод.', 'Тунгалаг, хагас тунгалаг, тунгалаг бусаас аль нь хэрэгтэй вэ?'], solution: [`Хариу: ${it[1]}.`] };
      } },
      { key: 'm3', title: 'Хамгийн их гэрэл нэвтрүүлэх', gen: R => {
        const set = R.pick([['Цонхны шил', 'Тослог цаас', 'Картон'], ['Тунгалаг хуванцар', 'Нимгэн даавуу', 'Мод'], ['Цэвэр ус', 'Царцсан шил', 'Төмөр хавтан']]);
        return { type: 'choice', q: 'Аль нь хамгийн **их** гэрэл нэвтрүүлэх вэ?', choices: set.slice(), answer: set[0],
          hints: ['Тунгалаг материал хамгийн их гэрэл нэвтрүүлнэ.', 'Цаана нь хамгийн тод харагдах нь аль вэ?'], solution: [`${set[0]} — тунгалаг, хамгийн их гэрэл нэвтрүүлнэ.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Олон давхар цаас', gen: R => {
        const n = R.pick([2, 3]), L = n === 2 ? R.pick([40, 80, 120, 160]) : R.pick([40, 80, 160]);
        return { type: 'num', unit: 'нэгж', answer: L / Math.pow(2, n),
          q: `Нэг давхар тослог цаас гэрлийн **талыг** нэвтрүүлдэг. ${L} нэгж гэрэл ${n} давхар цаасаар хэдэн нэгж нэвтрэх вэ?`,
          hints: ['Давхарга бүр гэрлийг тал болгоно.', `${L} → ${L / 2}${n === 3 ? ` → ${L / 4}` : ''} → ?`],
          solution: n === 2 ? [`${L}-ийн тал = ${L / 2}.`, `${L / 2}-ийн тал = ${L / 4}.`, `Хариу: ${L / 4} нэгж.`] : [`${L} → ${L / 2} → ${L / 4} → ${L / 8}.`, `Хариу: ${L / 8} нэгж.`] };
      } },
      { key: 'h2', title: 'Хоёр материалыг харьцуулах', gen: R => {
        const a = R.int(84, 95), b = R.int(35, 65);
        return { type: 'num', unit: 'нэгж', answer: a - b,
          q: `Цонхны шил гэрлийн ${a}%-ийг, царцсан шил ${b}%-ийг нэвтрүүлдэг. Хоёр шилэнд тус бүр **100 нэгж** гэрэл тусгавал цонхны шил хэдэн нэгж **илүү** нэвтрүүлэх вэ?`,
          hints: [`100 нэгжийн ${a}% нь ${a} нэгж, ${b}% нь ${b} нэгж.`, `${a} − ${b} = ?`], solution: [`Цонхны шил ${a} нэгж, царцсан шил ${b} нэгж гэрэл нэвтрүүлнэ.`, `${a} − ${b} = ${a - b} нэгж илүү.`] };
      } },
      { key: 'h3', title: 'Яагаад?', gen: R => {
        const it = R.pick([
          { q: 'Тослог цаас гэрэл нэвтрүүлдэг. Тэгэхээр тунгалаг материал уу?', a: 'Үгүй — цаана нь бүдэг харагддаг тул хагас тунгалаг', w: ['Тийм — гэрэл нэвтэрдэг бол бүгд тунгалаг', 'Үгүй — тунгалаг бус', 'Тийм — бүх цаас тунгалаг'] },
          { q: 'Цэвэр мөс тунгалаг ч бөмбөлөгтэй мөс цагаан харагддаг. Яагаад?', a: 'Бөмбөлөг гэрлийг сарниулдаг тул хагас тунгалаг болдог', w: ['Мөс хайлдаг тул', 'Бөмбөлөг гэрэл гаргадаг тул', 'Мөс өнгөө алддаг тул'] },
          { q: 'Яагаад нимгэн цаас хагас тунгалаг ч, зузаан ном тунгалаг бус байдаг вэ?', a: 'Зузаан болох тусам гэрэл нэвтрэх нь багасдаг', w: ['Ном өөр өнгөтэй тул', 'Цаас гэрэл гаргадаг тул', 'Ном хүнд тул'] },
          { q: 'Яагаад гэрлийн замд модон банз тавихад дэлгэц дээр сүүдэр үүсдэг вэ?', a: 'Мод гэрэл огт нэвтрүүлэхгүй', w: ['Мод гэрлийг хурдасгадаг', 'Мод гэрлийг өнгөтэй болгодог', 'Мод тунгалаг материал'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Гэрэл материалаар хэр нэвтэрч байна вэ?', 'Гэрэл сарних, шингэх, хаагдахыг бод.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Цонхны шил ямар материал вэ?', choices: ['Тунгалаг', 'Хагас тунгалаг', 'Тунгалаг бус'], answer: 'Тунгалаг', explain: 'Цонхны шил гэрлийн бараг бүгдийг нэвтрүүлж, цаана нь тод харагдана.' },
    { type: 'choice', q: 'Аль нь **хагас тунгалаг** материал вэ?', choices: ['Царцсан шил', 'Төмөр хавтан', 'Цонхны шил', 'Модон банз'], answer: 'Царцсан шил', explain: 'Царцсан шил гэрлийн хэсгийг нэвтрүүлж, цаана нь бүдэг харагдана.' },
    { type: 'choice', q: 'Тунгалаг бус материалын ард юу үүсэх вэ?', choices: ['Сүүдэр', 'Солонго', 'Тод гэрлийн толбо', 'Юу ч үүсэхгүй'], answer: 'Сүүдэр', explain: 'Гэрэл нэвтэрч чадахгүй тул ард нь сүүдэр үүснэ.' },
    { type: 'num', q: 'Материалгүй үед мэдрэгч 100% заав. Даавуу тавихад 35% заав. Хэдэн хувь гэрэл нэвтэрсэнгүй вэ?', answer: 65, unit: '%', explain: '100 − 35 = 65%.' },
    { type: 'choice', q: 'Унтлагын өрөөний харанхуй хөшигт ямар материал тохирох вэ?', choices: ['Тунгалаг бус зузаан даавуу', 'Тунгалаг хуванцар', 'Цонхны шил', 'Нимгэн цагаан хөшиг'], answer: 'Тунгалаг бус зузаан даавуу', explain: 'Гэрлийг бүрэн хаахын тулд тунгалаг бус материал хэрэгтэй.' },
  ],
  summary: [
    'Материал гэрлийг хэр нэвтрүүлж байгааг **гэрэл нэвтрүүлэх шинж** гэнэ.',
    '**Тунгалаг** — гэрлийн бараг бүгдийг нэвтрүүлж, цаана нь тод харагдана (шил, ус, агаар).',
    '**Хагас тунгалаг** — гэрлийн хэсгийг нэвтрүүлж, цаана нь бүдэг харагдана (царцсан шил, тослог цаас).',
    '**Тунгалаг бус** — гэрэл нэвтрүүлэхгүй, ард нь сүүдэр үүснэ (мод, картон, төмөр).',
    'Материалын зузаан гэрэл нэвтрэлтэд нөлөөлнө; материалыг хэрэглээнд нь тохируулан сонгоно.',
  ],
  links: [
    { title: 'PhET: Өнгөний үзэгдэл', url: 'https://phet.colorado.edu/sims/html/color-vision/latest/color-vision_mn.html', note: 'өнгөт шүүлтүүр гэрлийн зарим өнгийг л нэвтрүүлдгийг туршиж үзнэ' },
  ],
  glossary: [
    ['Гэрэл нэвтрүүлэх шинж', 'Материал гэрлийг хэр сайн нэвтрүүлж байгааг илэрхийлэх шинж.'],
    ['Тунгалаг', 'Гэрлийн бараг бүгдийг нэвтрүүлж, цаана нь тод харагддаг.'],
    ['Хагас тунгалаг', 'Гэрлийн хэсгийг нэвтрүүлж, цаана нь бүдэг харагддаг.'],
    ['Тунгалаг бус', 'Гэрэл нэвтрүүлэхгүй, сүүдэр үүсгэдэг.'],
    ['Тослог цаас', 'Гэрэл нэвтрүүлдэг нимгэн цаас (калька цаас) — хагас тунгалаг.'],
    ['Сүүдэр', 'Гэрэл хаагдсан газарт үүсэх харанхуй хэсэг.'],
    ['Гэрлийн мэдрэгч', 'Тусах гэрлийн хэмжээг хэмждэг багаж.'],
    ['Сарниулах', 'Гэрлийг олон тийш тараах.'],
  ],
};
