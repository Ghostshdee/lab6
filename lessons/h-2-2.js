// Хими · Бүлэг 2 · Металл, металл биш шинжтэй материал (сурах бичиг, х. 107).
// 3D лаборатори: 9 материалыг ⚡ хэлхээ (чийдэн асах уу), 🧲 соронз, 🔨 алхаар шалгаж, металл / металл биш гэж ангилна.
// Харандааны бал (графит) — металл биш ч цахилгаан дамжуулдаг «урхи»: материалыг нэг биш, олон шинжээр ангилна.
import { THREE, makeStage, h, button, canvasTexture, bench } from './kit.js';

const KIND = { metal: 'Металл', bish: 'Металл биш' };
const MATS = {
  nail:     { name: 'Төмөр хадаас', kind: 'metal', cond: 1, mag: true, ham: 'flat', snd: 'metal', dot: '#9aa3ad', len: 0.62 },
  copper:   { name: 'Зэс утас', kind: 'metal', cond: 1, mag: false, ham: 'flat', snd: 'metal', dot: '#c8733d', len: 0.66 },
  foil:     { name: 'Хөнгөн цагаан тугалган цаас', kind: 'metal', cond: 1, mag: false, ham: 'flat', snd: 'paper', dot: '#d9dde3', len: 0.6 },
  clip:     { name: 'Ган хавчаар', kind: 'metal', cond: 1, mag: true, ham: 'flat', snd: 'metal', dot: '#b8c2cc', len: 0.36 },
  wood:     { name: 'Модон савх', kind: 'bish', cond: 0, mag: false, ham: 'dent', snd: 'knock', dot: '#9a6234', len: 0.66 },
  plastic:  { name: 'Хуванцар шугам', kind: 'bish', cond: 0, mag: false, ham: 'bend', snd: 'knock', dot: '#5aa7ff', len: 0.66 },
  rubber:   { name: 'Резин баллуур', kind: 'bish', cond: 0, mag: false, ham: 'bend', snd: 'cloth', dot: '#ff8fa3', len: 0.34 },
  glass:    { name: 'Шилэн саваа', kind: 'bish', cond: 0, mag: false, ham: 'break', snd: 'glass', dot: '#cfefff', len: 0.6 },
  graphite: { name: 'Харандааны бал (графит)', kind: 'bish', cond: 0.45, mag: false, ham: 'break', snd: 'tick', dot: '#4a4f59', len: 0.5 },
};
const ORDER = Object.keys(MATS);
const volt = c => (c >= 1 ? 'асав' : c > 0 ? 'бүдэг асав' : 'асаагүй');
const HAM = { flat: 'хавтгайрав', break: 'хагарав', bend: 'нугараад буцав', dent: 'хонхойв' };
const CX = 0.3, CY = 0.14, CZ = 0.4;              // туршилтын цэг (хоёр хавчаарын дунд)
const MAG_UP = 1.3, MAG_DOWN = 0.72, HAM_UP = -1.0, HAM_HIT = -0.17;

function woodMap() {
  return canvasTexture(128, 32, (g, w, hh) => {
    g.fillStyle = '#a8703c'; g.fillRect(0, 0, w, hh);
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(70,35,10,${0.15 + (i % 4) * 0.06})`; g.beginPath(); g.moveTo(0, (i * 7) % hh); g.lineTo(w, ((i * 7) % hh) + 2); g.stroke(); }
  });
}
function rulerMap() {
  return canvasTexture(256, 32, (g, w, hh) => {
    g.fillStyle = '#5aa7ff'; g.fillRect(0, 0, w, hh);
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let x = 6; x < w; x += 10) g.fillRect(x, 0, 2, x % 50 === 6 ? 16 : 9);
  });
}
function glowMap() {
  return canvasTexture(128, 128, (g, w, hh) => {
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,248,210,1)'); grd.addColorStop(0.35, 'rgba(255,214,120,.55)'); grd.addColorStop(1, 'rgba(255,190,80,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, hh);
  });
}
function sign(txt) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d'); g.font = 'bold 52px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 8; g.strokeStyle = 'rgba(7,11,31,.9)'; g.strokeText(txt, 32, 34); g.fillStyle = '#ffffff'; g.fillText(txt, 32, 34);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(0.18, 0.18, 1); sp.renderOrder = 10;
  return sp;
}
const tube = (pts, r, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 48, r, 8), mat);

function mount({ stage, overlay, panel, touched, sfx }) {
  const S = makeStage(stage, { pos: [-0.25, 2.7, 3.7], target: [-0.4, 0.25, 0.05], minDist: 1.8, maxDist: 10, bg: 0x0b1030, fov: 42 });
  const { scene } = S;
  scene.fog = null;
  const touch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

  const table = bench(5.6, 2.8);
  table.position.y = -0.04; scene.add(table);
  const M = {
    steel: new THREE.MeshStandardMaterial({ color: 0xb4bcc6, roughness: 0.3, metalness: 0.85 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xd07a45, roughness: 0.28, metalness: 0.9 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xe4e8ee, roughness: 0.22, metalness: 0.9 }),
    wood: new THREE.MeshStandardMaterial({ map: woodMap(), roughness: 0.8 }),
    plastic: new THREE.MeshStandardMaterial({ map: rulerMap(), transparent: true, opacity: 0.85, roughness: 0.25 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0xff8fa3, roughness: 0.95 }),
    glass: touch ? new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false })
      : new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transmission: 1, roughness: 0.05, thickness: 0.05, ior: 1.5 }),
    graphite: new THREE.MeshStandardMaterial({ color: 0x4a4f59, roughness: 0.55, metalness: 0.25 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2a3150, roughness: 0.6 }),
    red: new THREE.MeshStandardMaterial({ color: 0xd93b3b, roughness: 0.45 }),
    wireR: new THREE.MeshStandardMaterial({ color: 0xe0453f, roughness: 0.5 }),
    wireB: new THREE.MeshStandardMaterial({ color: 0x2f3a66, roughness: 0.5 }),
  };

  // ── батарей ──
  const battery = new THREE.Group();
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 28), new THREE.MeshStandardMaterial({ color: 0x24306a, roughness: 0.4 })); bBody.rotation.z = Math.PI / 2;
  const bBand = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.16, 28), new THREE.MeshStandardMaterial({ color: 0xe0a93a, roughness: 0.35, metalness: 0.4 })); bBand.rotation.z = Math.PI / 2; bBand.position.x = 0.2;
  const bTip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), M.steel); bTip.rotation.z = Math.PI / 2; bTip.position.x = 0.32;
  battery.add(bBody, bBand, bTip); battery.position.set(-1.75, 0.16, -0.35); scene.add(battery);
  const plus = sign('+'), minus = sign('−'); plus.position.set(-1.42, 0.42, -0.35); minus.position.set(-2.08, 0.42, -0.35); scene.add(plus, minus);

  // ── чийдэн ──
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.13, 20), M.steel); socket.position.set(-0.6, 0.065, -0.6); scene.add(socket);
  const bulbGlass = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 20), touch
    ? new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false })
    : new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.05, thickness: 0.02, ior: 1.4 }));
  bulbGlass.position.set(-0.6, 0.33, -0.6); scene.add(bulbGlass);
  const filMat = new THREE.MeshStandardMaterial({ color: 0x664422, emissive: 0xffb347, emissiveIntensity: 0 });
  const filament = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.006, 8, 24), filMat); filament.position.copy(bulbGlass.position); scene.add(filament);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.copy(bulbGlass.position); scene.add(glow);
  const bulbLight = new THREE.PointLight(0xffd27a, 0, 3, 1.5); bulbLight.position.copy(bulbGlass.position); scene.add(bulbLight);

  // ── унтраалга ──
  const swBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.15), M.dark); swBase.position.set(-1.15, 0.018, 0.4); scene.add(swBase);
  const lever = new THREE.Group(); lever.position.set(-1.3, 0.06, 0.4);
  const leverBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.05), M.steel); leverBar.position.x = 0.16;
  const leverKnob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), M.red); leverKnob.position.x = 0.32;
  lever.add(leverBar, leverKnob); scene.add(lever);

  // ── утас ──
  scene.add(tube([[-1.42, 0.16, -0.35], [-1.15, 0.04, -0.5], [-0.85, 0.03, -0.64], [-0.7, 0.03, -0.6]], 0.016, M.wireR));
  scene.add(tube([[-2.08, 0.16, -0.35], [-2.18, 0.03, 0.05], [-1.7, 0.03, 0.42], [-1.32, 0.04, 0.4]], 0.016, M.wireB));
  let wireL = null, wireR = null;
  const clipL = new THREE.Group(), clipR = new THREE.Group();
  for (const [c, mat] of [[clipL, M.wireB], [clipR, M.wireR]]) {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.06), mat);
    const jaw2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.06), M.steel); jaw2.position.y = -0.035;
    c.add(jaw, jaw2); scene.add(c);
  }
  function placeClips(len) {
    const lx = CX - len / 2 + 0.035, rx = CX + len / 2 - 0.035;
    clipL.position.set(lx, CY + 0.03, CZ); clipR.position.set(rx, CY + 0.03, CZ);
    for (const w of [wireL, wireR]) if (w) { scene.remove(w); w.geometry.dispose(); }
    wireL = tube([[-0.99, 0.04, 0.4], [-0.6, 0.03, 0.55], [lx - 0.32, 0.03, CZ + 0.14], [lx - 0.05, CY + 0.03, CZ]], 0.016, M.wireB);
    wireR = tube([[-0.5, 0.03, -0.6], [0.25, 0.03, -0.35], [rx + 0.35, 0.03, CZ - 0.18], [rx + 0.05, CY + 0.03, CZ]], 0.016, M.wireR);
    scene.add(wireL, wireR);
  }

  // ── соронз ба алх ──
  const magnet = new THREE.Group();
  const arcM = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 12, 24, Math.PI), M.red);
  magnet.add(arcM);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.09), M.red); leg.position.set(sx * 0.14, -0.1, 0);
    const tipM = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.05, 0.092), M.steel); tipM.position.set(sx * 0.14, -0.225, 0);
    magnet.add(leg, tipM);
  }
  magnet.position.set(CX, MAG_UP, CZ); scene.add(magnet);
  const hammer = new THREE.Group(); hammer.position.set(CX + 0.8, 0.12, CZ);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.75, 12), M.wood); handle.rotation.z = Math.PI / 2; handle.position.x = -0.375;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.22), M.steel); head.position.x = -0.75;
  hammer.add(handle, head); hammer.rotation.z = HAM_UP; scene.add(hammer);

  // ── дээж ──
  function build(key) {
    const g = new THREE.Group(), L = MATS[key].len;
    const add = (geo, mat, f) => { const m = new THREE.Mesh(geo, mat); if (f) f(m); g.add(m); return m; };
    const along = m => { m.rotation.z = Math.PI / 2; };
    if (key === 'nail') {
      add(new THREE.CylinderGeometry(0.022, 0.022, L - 0.1, 12), M.steel, m => { along(m); m.position.x = -0.03; });
      add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 20), M.steel, m => { along(m); m.position.x = -L / 2 + 0.01; });
      add(new THREE.ConeGeometry(0.022, 0.08, 12), M.steel, m => { m.rotation.z = -Math.PI / 2; m.position.x = L / 2 - 0.04; });
    } else if (key === 'copper') {
      const pts = []; for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector3(-L / 2 + (L * i) / 8, 0, 0.018 * Math.sin(i * 1.6)));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.018, 8), M.copper);
    } else if (key === 'foil') {
      const geo = new THREE.BoxGeometry(L, 0.016, 0.16, 18, 1, 5), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + 0.012 * Math.sin(x * 31 + z * 17) + 0.008 * Math.cos(x * 53)); }
      geo.computeVertexNormals(); add(geo, M.alu);
    } else if (key === 'clip') {
      add(new THREE.TorusGeometry(0.055, 0.009, 8, 32), M.steel, m => { m.rotation.x = Math.PI / 2; m.scale.set(L / 0.12, 1, 1); });
      add(new THREE.TorusGeometry(0.034, 0.009, 8, 32), M.steel, m => { m.rotation.x = Math.PI / 2; m.scale.set((L - 0.12) / 0.08, 1, 1); m.position.x = -0.03; });
    } else if (key === 'wood') {
      add(new THREE.CylinderGeometry(0.026, 0.04, L, 14), M.wood, along);
    } else if (key === 'plastic') {
      add(new THREE.BoxGeometry(L, 0.022, 0.12), M.plastic);
    } else if (key === 'rubber') {
      add(new THREE.BoxGeometry(L, 0.08, 0.13), M.rubber);
    } else if (key === 'glass') {
      add(new THREE.CylinderGeometry(0.032, 0.032, L, 18), M.glass, along);
    } else {
      add(new THREE.CylinderGeometry(0.014, 0.014, L, 10), M.graphite, along);
    }
    return g;
  }

  // ── төлөв ──
  let key = null, sample = null, closed = false, broken = false, lifted = false, busy = false, flatK = 1, bright = 0, celebrated = false;
  const res = {}, sorted = {};
  ORDER.forEach(k => { res[k] = {}; });
  let shards = [], anims = [];
  const after = (sec, fn) => anims.push({ t: 0, d: sec, step: null, end: fn });
  const tween = (sec, step, end) => anims.push({ t: 0, d: sec, step, end });

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small', null, 'Чийдэн'), h('b', { style: 'font-size:1.2rem' }));   // үг багтахаар жижиг
  overlay.append(chip, big);
  const matGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Материал' });
  const swBtn = button('⚡ Залгах', () => { touched(); toggleSwitch(); }, 'btn');
  const magBtn = button('🧲 Соронз', () => { touched(); magnetTest(); }, 'btn ghost');
  const hamBtn = button('🔨 Алх', () => { touched(); hammerTest(); }, 'btn ghost');
  const ask = h('div', { class: 'classify' });
  const tableBox = h('div', { class: 'disc' });
  const say = t => { chip.textContent = t; };

  function drawMats() {
    matGrid.replaceChildren(...ORDER.map(k => h('button', { class: 'mat' + (k === key ? ' on' : '') + (sorted[k] ? ' done' : ''), type: 'button', 'aria-pressed': String(k === key),
      onclick: () => { touched(); if (!busy) select(k); } }, h('i', { style: `background:${MATS[k].dot}` }), MATS[k].name, sorted[k] ? ' ✓' : '')));
  }
  function drawAsk(msg) {
    if (!key) { ask.replaceChildren(h('p', { class: 'muted small' }, 'Материал сонгоод ⚡ 🧲 🔨 туршилтаар шалгаарай.')); return; }
    const m = MATS[key];
    ask.replaceChildren(...[
      h('p', { class: 'classify-q' }, `«${m.name}» — металл уу, металл биш үү?`),
      h('div', { class: 'classify-row' }, ...Object.entries(KIND).map(([k, t]) => h('button', { class: 'choice' + (sorted[key] && m.kind === k ? ' ok' : ''), type: 'button', disabled: sorted[key] ? true : null,
        onclick: () => {
          touched();
          if (k === m.kind) { sorted[key] = true; sfx.ok(); drawMats(); drawTable(); drawAsk(`✓ Зөв! ${m.name} — ${t.toLowerCase()}.`); }
          else { sfx.bad(); drawAsk(wrong(key)); }
        } }, t))),
      msg ? h('p', { class: msg.startsWith('✓') ? 'good-line' : 'bad-line' }, msg) : null].filter(Boolean));   // null «null» бичвэр болдог
  }
  function wrong(k) {
    const m = MATS[k], r = res[k];
    if (k === 'graphite') return '✗ Дахин бод: бал цахилгаан дамжуулсан ч цохиход хэврэг хагардаг, металл шиг хавтгайрдаггүй, соронзонд ч татагддаггүй. Металлыг ганц шинжээр биш, олон шинжээр нь таньдаг!';
    const seen = [r.volt && `⚡ чийдэн ${r.volt}`, r.mag && `🧲 ${r.mag}`, r.ham && `🔨 ${r.ham}`].filter(Boolean).join(', ');
    const tip = m.kind === 'metal' ? 'Металл цахилгаан дамжуулж, цохиход хагаралгүй хавтгайрдаг.' : 'Металл биш материал ихэвчлэн цахилгаан дамжуулдаггүй, цохиход хагардаг эсвэл уян.';
    return `✗ Дахин бод${seen ? ': ' + seen : ' — эхлээд туршилтаар шалга'}. ${tip}`;
  }
  function drawTable() {
    const n = ORDER.filter(k => sorted[k]).length;
    if (n === ORDER.length && !celebrated) { celebrated = true; setTimeout(() => sfx.star(), 250); }
    tableBox.replaceChildren(
      // утсанд багтахаар 3 багана: туршилтын дүн нэг нүдэнд
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Материал'), h('th', null, 'Туршилтын дүн'), h('th', null, `Бүлэг (${n}/${ORDER.length})`))),
        h('tbody', null, ...ORDER.map(k => h('tr', { class: k === key ? 'on' : null },
          h('td', null, h('i', { style: `background:${MATS[k].dot}` }), MATS[k].name),
          h('td', null, [res[k].volt && `⚡ ${res[k].volt}`, res[k].mag && `🧲 ${res[k].mag}`, res[k].ham && `🔨 ${res[k].ham}`].filter(Boolean).join(' · ') || '?'),
          h('td', null, sorted[k] ? `✓ ${KIND[MATS[k].kind]}` : '?'))))),
      h('p', { class: 'disc-note' }, n === ORDER.length
        ? '🎉 Бүгдийг зөв ангиллаа! Металл: гялалзсан, дамжуулагч, давтахад хавтгайрдаг. Металл биш: тусгаарлагч, ихэвчлэн хэврэг эсвэл уян — графит онцгой.'
        : 'Чийдэн асвал — дамжуулагч. Гэхдээ нэг шинжээр шийдэх хэрэггүй: 🧲 ба 🔨-ийн дүнг ч хар.'));
  }

  function select(k) {
    if (sample) { scene.remove(sample); sample.traverse(o => o.geometry && o.geometry.dispose()); }
    for (const s of shards) { scene.remove(s.m); s.m.geometry.dispose(); }
    shards = [];
    key = k; broken = false; lifted = false; closed = false; flatK = 1;
    sample = build(k); sample.position.set(CX, CY, CZ); scene.add(sample);
    placeClips(MATS[k].len);
    if (MATS[k].snd) sfx[MATS[k].snd](); else sfx.pop();
    say(`${MATS[k].name} хэлхээнд холбогдлоо. «⚡ Залгах» дарж чийдэн асах эсэхийг шалга.`);
    drawMats(); refresh();
  }
  const connected = () => closed && sample && !broken && !lifted;
  function refresh() {
    lever.rotation.z = closed ? 0 : 0.6;
    swBtn.textContent = closed ? '⚡ Салгах' : '⚡ Залгах';
    magBtn.disabled = hamBtn.disabled = !key || busy || broken;
    swBtn.disabled = !key || busy;
    drawAsk(); drawTable();
  }
  function toggleSwitch() {
    if (!key || busy) return;
    closed = !closed; sfx.switch();
    if (closed) {
      if (broken) say('Материал хагарсан тул хэлхээ тасархай — чийдэн асахгүй. Материалаа дахин сонго.');
      else {
        const m = MATS[key]; res[key].volt = volt(m.cond);
        if (m.cond >= 1) { say(`💡 Чийдэн асав! ${m.name} цахилгаан дамжуулна — дамжуулагч.`); setTimeout(() => sfx.beep(1), 150); }
        else if (m.cond > 0) { say(`💡 Чийдэн бүдэг асав — ${m.name} цахилгаан дамжуулна, гэхдээ металлаас муу.`); setTimeout(() => sfx.beep(0.5), 150); }
        else say(`Чийдэн асахгүй байна — ${m.name} цахилгаан дамжуулдаггүй (тусгаарлагч).`);
      }
    } else say('Хэлхээ салсан — гүйдэл гүйхгүй, чийдэн унтарлаа.');
    refresh();
  }
  function magnetTest() {
    if (!key || busy || broken) return;
    busy = true; refresh(); sfx.whoosh();
    const m = MATS[key];
    tween(0.5, k => { magnet.position.y = MAG_UP + (MAG_DOWN - MAG_UP) * k; }, () => {
      res[key].mag = m.mag ? 'татагдав' : 'үгүй';
      if (m.mag) {
        lifted = true; sfx.tick();
        tween(0.15, k => { sample.position.y = CY + (MAG_DOWN - 0.225 - 0.03 - CY) * k; }, () => { sfx.metal(); say(`🧲 ${m.name} соронзонд татагдаж наалдлаа!`); refresh(); });
      } else say(`🧲 ${m.name} соронзонд татагдсангүй.${m.kind === 'metal' ? ' Бүх металл соронзонд татагддаггүй!' : ''}`);
      drawTable();
      after(1.3, () => {
        if (lifted) { tween(0.25, k => { sample.position.y = MAG_DOWN - 0.255 + (CY - (MAG_DOWN - 0.255)) * k * k; }, () => { lifted = false; sfx.thud(); }); }
        tween(0.6, k => { magnet.position.y = MAG_DOWN + (MAG_UP - MAG_DOWN) * k; }, () => { busy = false; refresh(); });
      });
    });
  }
  function hammerTest() {
    if (!key || busy || broken) return;
    busy = true; refresh();
    const m = MATS[key];
    tween(0.16, k => { hammer.rotation.z = HAM_UP + (HAM_HIT - HAM_UP) * k * k; }, () => {
      sfx.thud(); res[key].ham = HAM[m.ham];
      if (m.ham === 'flat') {
        flatK = Math.max(0.3, flatK * 0.5); sample.scale.set(1.08, flatK, 1 + (1 - flatK) * 0.8); sfx.metal();
        say(`🔨 ${m.name} хагарсангүй — хавтгайрлаа. Металл уян хатан: алхаар цохиход хагаралгүй хэлбэрээ өөрчилдөг.`);
      } else if (m.ham === 'break') {
        broken = true; sample.visible = false; (sfx[m.snd] || sfx.glass)();
        const mat = sample.children[0].material;
        for (let i = 0; i < 9; i++) {
          const s = new THREE.Mesh(new THREE.BoxGeometry(0.02 + Math.random() * 0.04, 0.02 + Math.random() * 0.03, 0.02 + Math.random() * 0.04), mat);
          s.position.set(CX + (Math.random() - 0.5) * m.len * 0.8, CY, CZ + (Math.random() - 0.5) * 0.06); scene.add(s);
          shards.push({ m: s, v: new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 0.9, (Math.random() - 0.5) * 1.2), r: new THREE.Vector3(Math.random() * 9, Math.random() * 9, 0) });
        }
        say(`🔨 ${m.name} хагарлаа — хэврэг! ${key === 'graphite' ? 'Бал цахилгаан дамжуулдаг ч металл шиг хавтгайрдаггүй.' : 'Хатуу металл биш материал хэврэг байдаг.'}`);
      } else if (m.ham === 'bend') {
        (sfx[m.snd] || sfx.knock)();
        tween(0.45, k => { sample.scale.set(1, 1 - 0.45 * Math.sin(k * Math.PI), 1 + 0.2 * Math.sin(k * Math.PI)); });
        say(`🔨 ${m.name} дарагдаад буцаж хэлбэрээ авлаа — уян, гэхдээ металл шиг хавтгайрсангүй.`);
      } else {
        sfx.knock(); sample.scale.y = Math.max(0.8, sample.scale.y * 0.92);
        say(`🔨 ${m.name} бага зэрэг хонхойлоо — хагарсангүй, хавтгайрсангүй.`);
      }
      drawTable();
      tween(0.4, k => { hammer.rotation.z = HAM_HIT + (HAM_UP - HAM_HIT) * k; }, () => { busy = false; refresh(); });
    });
  }

  panel.append(matGrid, h('div', { class: 'row' }, swBtn, magBtn, hamBtn), ask, tableBox);
  drawMats(); placeClips(0.6); refresh();
  say('Материал сонгоод хэлхээнд холбож, ⚡ 🧲 🔨 туршилтаар шалгаарай.');
  big.lastChild.textContent = 'Унтарсан';

  S.controls.addEventListener('start', touched);
  S.onPick(() => [lever, swBase, magnet, hammer, bulbGlass, battery, sample].filter(Boolean), hit => {
    touched();
    const o = hit.object, inG = g => { let p = o; while (p) { if (p === g) return true; p = p.parent; } return false; };
    if (inG(lever) || o === swBase) toggleSwitch();
    else if (inG(magnet)) magnetTest();
    else if (inG(hammer)) hammerTest();
    else if (o === bulbGlass) say('Чийдэн: хэлхээ тасархайгүй, материал цахилгаан дамжуулбал асна.');
    else if (inG(battery)) say('Батарей (1,5 В): хэлхээнд цахилгаан гүйдэл үүсгэнэ. «+» ба «−» туйлтай.');
    else if (sample && inG(sample) && key) { const s = MATS[key].snd; if (s) sfx[s](); say(`${MATS[key].name}: ⚡ 🧲 🔨-оор шалгаад ангилаарай.`); }
  });

  S.onTick(dt => {
    for (let i = anims.length - 1; i >= 0; i--) {   // нэг удаагийн шилжилтүүд
      const a = anims[i]; a.t = Math.min(a.d, a.t + dt);
      if (a.step) a.step(a.t / a.d);
      if (a.t >= a.d) { anims.splice(i, 1); if (a.end) a.end(); }
    }
    for (const s of shards) {                         // хагархай унана
      if (s.m.position.y <= 0.015 && s.v.y <= 0) continue;
      s.v.y -= 4.5 * dt; s.m.position.addScaledVector(s.v, dt);
      s.m.rotation.x += s.r.x * dt; s.m.rotation.y += s.r.y * dt;
      if (s.m.position.y < 0.015) { s.m.position.y = 0.015; s.v.set(0, 0, 0); }
    }
    const target = connected() ? MATS[key].cond : 0;
    bright += (target - bright) * Math.min(1, dt * 8);
    if (Math.abs(target - bright) < 0.01) bright = target;
    filMat.emissiveIntensity = bright * 3.2;
    bulbLight.intensity = bright * 2.2;
    glow.visible = bright > 0.02; glow.scale.setScalar(0.25 + 0.75 * bright); glow.material.opacity = Math.min(1, bright * 1.2);
    const txt = target >= 1 ? 'Асав' : target > 0 ? 'Бүдэг' : 'Унтарсан';
    if (big.lastChild.textContent !== txt) big.lastChild.textContent = txt;
  });

  return () => { for (const w of [wireL, wireR]) if (w) w.geometry.dispose(); S.dispose(); };
}

export default {
  id: 'h-2-2',
  chapter: 'Бүлэг 2. Материалын шинж чанар',
  title: 'Металл, металл биш шинжтэй материал',
  intro: 'Залуу минь, тогоог яагаад төмрөөр, бариулыг нь яагаад мод эсвэл хуванцараар хийдэг вэ? Өнөөдөр материалыг металл, металл биш гэж ялгаж сурцгаая!',
  goals: [
    'Металл ба металл биш материалын шинжийг (гялалзах, дамжуулах, уян хатан, хэврэг) харьцуулах',
    'Цахилгааны хэлхээ, соронз, алхаар туршиж материалыг ангилах',
    'Материалыг шинжид нь тохируулан хэрэглэдгийг тайлбарлах (утас, тогоо, бариул)',
  ],
  lab: {
    alt: 'Батарей, чийдэн бүхий хэлхээ, соронз, алхаар 9 материалыг туршиж металл, металл биш гэж ангилах 3D загвар',
    hint: 'Материал сонгоод **⚡ Залгах** — чийдэн асах уу? **🧲 Соронз**, **🔨 Алх**-аар ч шалга. Дараа нь «металл уу, металл биш үү?» гэсэн асуултад хариулаарай. Анхаар: нэг материал чамайг төөрөгдүүлж магадгүй!',
    mount,
  },
  concepts: [
    { icon: '✨', title: 'Металлын шинж', text: 'Металл **гялалзсан** өнгөтэй, **цахилгаан ба дулааныг сайн дамжуулна**. **Алхаар цохиж давтахад** хагардаггүй, **хавтгайрна**; татаж **утас** болгож болно. Цохиход хангинаж дуугарна.' },
    { icon: '🪵', title: 'Металл бишийн шинж', text: 'Металл биш материал ихэвчлэн **гялалздаггүй**, цахилгаан ба дулааныг **муу дамжуулна**. Хатуу металл биш (шил, хүхэр) **хэврэг** — цохиход хагарна.' },
    { icon: '⚡', title: 'Дамжуулагч ба тусгаарлагч', text: 'Цахилгааныг сайн дамжуулдаг материал — **дамжуулагч** (зэс, төмөр, хөнгөн цагаан). Муу дамжуулдаг — **тусгаарлагч** (хуванцар, резин, мод, шил).' },
    { icon: '🧲', title: 'Соронз', text: '**Төмөр, никель, кобальт** ба ган соронзонд татагдана. **Зэс, хөнгөн цагаан, алт** татагдахгүй — бүх металл соронзонд татагддаггүй!' },
    { icon: '✏️', title: 'Онцгой тохиолдол', text: '**Харандааны бал (графит)** металл биш ч цахилгаан дамжуулна. **Мөнгөн ус** металл ч өрөөний температурт шингэн. Тиймээс материалыг **олон шинжээр** нь ангилдаг.' },
  ],
  facts: [
    { label: 'Хэрэглээ', text: '**Цахилгааны утас** — дотор нь зэс (дамжуулагч), гадна нь хуванцар (тусгаарлагч). **Тогоо** — металл (дулааныг сайн дамжуулж хоолыг хурдан болгоно), **бариул** нь мод эсвэл хуванцар (гар түлэхгүй).', note: 'Материалыг шинжид нь тохируулан сонгодог.' },
    { label: 'Монголд', text: 'Монгол Улс **зэс**-ээр баян: Эрдэнэт, Оюу толгойн уурхайгаас зэсийн хүдэр олборлодог. Зэсийг цахилгааны утас, хоолойд хэрэглэдэг.', note: 'Зэсийн баяжмал — Монголын экспортын гол бүтээгдэхүүний нэг.' },
    { label: 'Сонирхолтой', text: '**Алт**-ыг цааснаас мянга орчим дахин нимгэн хуудас болтол давтаж болдог. Металл ийм **уян хатан** байдаг.', note: 'Шилийг давтвал хагарна — хэврэг.' },
  ],
  examples: [
    { title: 'Хэлхээгээр шалгах', steps: [
      '**Өгөгдсөн:** батарей, чийдэнтэй хэлхээний завсарт ээлжлэн зэс утас, модон савх, төмөр хадаас, хуванцар шугам холбов.',
      '**Олох:** аль үед чийдэн асах вэ?',
      '**Санаа:** чийдэн асвал материал цахилгаан дамжуулж байна — дамжуулагч.',
      '**Бодох:** зэс утас — асна, модон савх — асахгүй, төмөр хадаас — асна, хуванцар шугам — асахгүй.',
      '**Хариу:** зэс, төмөр (металл) дамжуулна; мод, хуванцар (металл биш) дамжуулахгүй.',
    ] },
    { title: 'Шинжээр нь ангилах', steps: [
      '**Өгөгдсөн:** нэг материал гялалзсан, давтахад хавтгайрсан, чийдэн асаасан, соронзонд татагдаагүй.',
      '**Олох:** металл уу, металл биш үү? Ямар материал байж болох вэ?',
      '**Санаа:** гялалзах, хавтгайрах, цахилгаан дамжуулах — металлын шинж. Соронзонд татагдахгүй металл ч бий.',
      '**Бодох:** гурван шинж нь металлынх; соронзонд татагдаагүй тул төмөр биш — зэс эсвэл хөнгөн цагаан байж болно.',
      '**Хариу:** металл (жишээ нь зэс).',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Металл уу, металл биш үү?', gen: R => {
        const it = R.pick([['Төмөр хадаас', 'Металл'], ['Зэс утас', 'Металл'], ['Хөнгөн цагаан халбага', 'Металл'], ['Алтан бөгж', 'Металл'], ['Мөнгөн аяга', 'Металл'], ['Ган хайч', 'Металл'],
          ['Модон халбага', 'Металл биш'], ['Хуванцар сав', 'Металл биш'], ['Шилэн аяга', 'Металл биш'], ['Резин бөмбөг', 'Металл биш'], ['Цаасан хайрцаг', 'Металл биш'], ['Хүхрийн хэсэг', 'Металл биш']]);
        return { type: 'choice', q: `**${it[0]}** металл уу, металл биш үү?`, choices: ['Металл', 'Металл биш'], answer: it[1],
          hints: ['Гялалздаг уу? Цахилгаан дамжуулдаг уу?', 'Гялалзаж, цахилгаан дамжуулж, давтахад хавтгайрдаг бол — металл.'], solution: [`${it[0]} — ${it[1].toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Чийдэн асах уу?', gen: R => {
        const yes = R.pick(['Зэс утас', 'Төмөр хадаас', 'Хөнгөн цагаан тугалган цаас', 'Ган хавчаар']);
        const no = R.shuffle(['Модон савх', 'Хуванцар шугам', 'Резин баллуур', 'Шилэн саваа']).slice(0, 2);
        return { type: 'choice', q: 'Хэлхээнд аль нь холбогдоход чийдэн **асах** вэ?', choices: [yes, ...no], answer: yes,
          hints: ['Цахилгаан дамжуулагч материалыг ол.', 'Металл цахилгаан сайн дамжуулдаг.'], solution: [`${yes} — металл, цахилгаан дамжуулна.`] };
      } },
      { key: 'e3', title: 'Шинжээр нь таних', gen: R => {
        const it = R.pick([
          ['Гялалзсан, давтахад хавтгайрдаг, цахилгаан дамжуулдаг материал аль бүлэгт хамаарах вэ?', 'Металл'],
          ['Гялалздаггүй, цохиход хагардаг, цахилгаан дамжуулдаггүй материал аль бүлэгт хамаарах вэ?', 'Металл биш'],
          ['Цахилгаан ба дулааныг сайн дамжуулдаг нь аль бүлэг вэ?', 'Металл'],
          ['Тусгаарлагч (цахилгаан дамжуулдаггүй) материал ихэвчлэн аль бүлэгт хамаардаг вэ?', 'Металл биш'],
        ]);
        return { type: 'choice', q: it[0], choices: ['Металл', 'Металл биш'], answer: it[1],
          hints: ['Металлын шинжийг сана: гялалзах, дамжуулах, хавтгайрах.', 'Металл биш нь ихэвчлэн гялалздаггүй, тусгаарлагч, хэврэг.'], solution: [`Хариу: ${it[1]}.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Чийдэн хэдэн удаа асах вэ?', gen: R => {
        const pool = [['зэс утас', 1], ['төмөр хадаас', 1], ['хөнгөн цагаан тугалган цаас', 1], ['ган хавчаар', 1], ['модон савх', 0], ['хуванцар шугам', 0], ['резин баллуур', 0], ['шилэн саваа', 0], ['цаас', 0]];
        const set = R.shuffle(pool.slice()).slice(0, 5), on = set.filter(x => x[1]);
        if (!on.length) set[0] = pool[0];
        const yes = set.filter(x => x[1]).map(x => x[0]);
        return { type: 'num', unit: 'удаа', answer: yes.length, q: `Хэлхээнд дараах материалуудыг ээлжлэн холбов: ${set.map(x => x[0]).join(', ')}. Чийдэн хэдэн удаа асах вэ?`,
          hints: ['Металл цахилгаан дамжуулж, чийдэнг асаана.', 'Жагсаалтаас металлыг тоол.'], solution: [`Металл: ${yes.join(', ')}.`, `Чийдэн ${yes.length} удаа асна.`] };
      } },
      { key: 'm2', title: 'Яагаад ийм материалаар хийдэг вэ?', gen: R => {
        const it = R.pick([
          { q: 'Тогооны бариулыг яагаад мод эсвэл хуванцараар хийдэг вэ?', a: 'Металл биш дулаан муу дамжуулдаг тул гар түлэхгүй', w: ['Мод металлаас хүнд тул', 'Хуванцар гялалздаг тул', 'Мод цахилгаан сайн дамжуулдаг тул'] },
          { q: 'Цахилгааны утсыг дотор нь зэс, гадна нь хуванцараар яагаад хийдэг вэ?', a: 'Зэс цахилгаан дамжуулж, хуванцар тусгаарладаг', w: ['Хуванцар цахилгаан сайн дамжуулдаг', 'Зэс соронзонд татагддаг', 'Хуванцар утсыг гялалзуулдаг'] },
          { q: 'Тогоог яагаад металлаар хийдэг вэ?', a: 'Металл дулааныг сайн дамжуулдаг', w: ['Металл хэврэг', 'Металл дулаан дамжуулдаггүй', 'Металл гэрэл нэвтрүүлдэг'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Дамжуулагч уу, тусгаарлагч уу гэдгийг бод.', 'Халуун, цахилгааныг аль материал сайн дамжуулдаг вэ?'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
      { key: 'm3', title: 'Соронзонд татагдах', gen: R => {
        const yes = R.pick(['Төмөр хадаас', 'Ган хавчаар']);
        const no = R.shuffle(['Зэс утас', 'Хөнгөн цагаан халбага', 'Алтан бөгж', 'Модон савх']).slice(0, 3);
        return { type: 'choice', q: 'Соронзонд аль нь **татагдах** вэ?', choices: [yes, ...no], answer: yes,
          hints: ['Төмөр болон ган соронзонд татагддаг.', 'Зэс, хөнгөн цагаан, алт металл ч татагддаггүй.'], solution: [yes === 'Төмөр хадаас' ? 'Төмөр хадаас төмрөөр хийгдсэн тул соронзонд татагдана.' : 'Ган хавчаар гангаар (төмрийн хайлш) хийгдсэн тул соронзонд татагдана.'] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Онцгой тохиолдол', gen: R => {
        const it = R.pick([
          { q: 'Харандааны бал (графит) хэлхээнд холбоход чийдэн асав. Тэгэхээр бал металл уу?', a: 'Үгүй — графит металл биш ч цахилгаан дамжуулдаг', w: ['Тийм — цахилгаан дамжуулдаг бүхэн металл', 'Тийм — бал харандаанд ордог', 'Үгүй — бал цахилгаан дамжуулдаггүй'] },
          { q: 'Аль шинж **бүх** металлд байдаг вэ?', a: 'Цахилгаан дамжуулах', w: ['Соронзонд татагдах', 'Хатуу байх', 'Мөнгөлөг өнгөтэй байх'] },
          { q: 'Өрөөний температурт **шингэн** байдаг металл аль вэ?', a: 'Мөнгөн ус', w: ['Төмөр', 'Зэс', 'Хөнгөн цагаан'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Онцгой тохиолдлуудыг сана: графит, мөнгөн ус, зэс.', 'Материалыг ганц биш, олон шинжээр нь ангилдаг.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
      { key: 'h2', title: 'Тусгаарлагчийн хувь', gen: R => {
        const total = R.pick([10, 20, 25]), lit = R.int(2, total === 10 ? 8 : total === 20 ? 16 : 20), non = total - lit;
        return { type: 'num', unit: '%', answer: (non * 100) / total, q: `${total} материалыг хэлхээнд ээлжлэн холбоход ${lit} нь чийдэн асаасан, бусад нь асаагаагүй. **Тусгаарлагч** материал хэдэн хувь вэ?`,
          hints: [`Тусгаарлагч (чийдэн асаагаагүй): ${total} − ${lit} = ${non}.`, `${non} ÷ ${total} × 100 = ?`], solution: [`Тусгаарлагч: ${total} − ${lit} = ${non}.`, `${non} ÷ ${total} × 100 = ${(non * 100) / total}%.`, 'Анхаар: чийдэн асаасан материал заавал металл байх албагүй — графитыг сана.'] };
      } },
      { key: 'h3', title: 'Ямар материал вэ?', gen: R => {
        const it = R.pick([
          { q: 'Нэг материал гялалзсан, чийдэн асаасан, давтахад хавтгайрсан, соронзонд **татагдсан**. Энэ юу байж болох вэ?', a: 'Төмөр', w: ['Зэс', 'Шил', 'Мод'] },
          { q: 'Нэг материал гялалзсан, чийдэн асаасан, соронзонд **татагдаагүй**, улаан шаргал өнгөтэй. Энэ юу вэ?', a: 'Зэс', w: ['Төмөр', 'Резин', 'Хуванцар'] },
          { q: 'Нэг материал тунгалаг, чийдэн асаагаагүй, цохиход **хагарсан**. Энэ юу байж болох вэ?', a: 'Шил', w: ['Зэс', 'Хөнгөн цагаан', 'Төмөр'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Шинж бүрийг металл, металл бишийн шинжтэй харьцуул.', 'Соронзонд төмөр, ган (мөн никель, кобальт) татагдана; зэс, хөнгөн цагаан татагддаггүй.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Аль нь **металл** вэ?', choices: ['Зэс', 'Мод', 'Хуванцар', 'Шил'], answer: 'Зэс', explain: 'Зэс гялалзсан, цахилгаан сайн дамжуулдаг металл.' },
    { type: 'choice', q: 'Аль нь металлын шинж **биш** вэ?', choices: ['Цохиход хагардаг', 'Гялалзсан', 'Цахилгаан дамжуулдаг', 'Давтахад хавтгайрдаг'], answer: 'Цохиход хагардаг', explain: 'Цохиход хагардаг (хэврэг) нь металл бишийн шинж; металл давтахад хавтгайрдаг.' },
    { type: 'choice', q: 'Хэлхээнд аль нь холбогдоход чийдэн **асахгүй** вэ?', choices: ['Резин баллуур', 'Зэс утас', 'Төмөр хадаас', 'Хөнгөн цагаан тугалган цаас'], answer: 'Резин баллуур', explain: 'Резин тусгаарлагч — цахилгаан дамжуулдаггүй.' },
    { type: 'choice', q: 'Соронзонд аль нь **татагдах** вэ?', choices: ['Төмөр хадаас', 'Зэс утас', 'Хөнгөн цагаан халбага', 'Модон савх'], answer: 'Төмөр хадаас', explain: 'Төмөр соронзонд татагдана; зэс, хөнгөн цагаан металл ч татагддаггүй.' },
    { type: 'num', q: 'Хэлхээнд зэс утас, төмөр хадаас, модон савх, хуванцар шугам, хөнгөн цагаан тугалган цаасыг ээлжлэн холбов. Чийдэн хэдэн удаа асах вэ?', answer: 3, unit: 'удаа', explain: 'Зэс, төмөр, хөнгөн цагаан — 3 металл цахилгаан дамжуулна.' },
  ],
  summary: [
    '**Металл** — гялалзсан, цахилгаан ба дулааныг сайн дамжуулдаг, давтахад хавтгайрдаг (уян хатан).',
    '**Металл биш** — ихэвчлэн гялалздаггүй, цахилгаан ба дулааныг муу дамжуулдаг; хатуу нь хэврэг.',
    'Цахилгаан дамжуулдаг материал — **дамжуулагч**, дамжуулдаггүй — **тусгаарлагч**.',
    'Төмөр, ган соронзонд татагдана; зэс, хөнгөн цагаан татагдахгүй — **бүх металл соронзонд татагддаггүй**.',
    'Графит металл биш ч цахилгаан дамжуулдаг — материалыг **олон шинжээр** нь ангилна.',
  ],
  links: [
    { title: 'PhET: Цахилгаан хэлхээ угсрах', url: 'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_mn.html', note: 'батарей, чийдэн, утсаар өөрөө хэлхээ угсарч үзнэ' },
  ],
  glossary: [
    ['Металл', 'Гялалзсан, цахилгаан ба дулааныг сайн дамжуулдаг, давтахад хавтгайрдаг материал (төмөр, зэс, хөнгөн цагаан).'],
    ['Металл биш', 'Ихэвчлэн гялалздаггүй, цахилгаан ба дулааныг муу дамжуулдаг материал (мод, хуванцар, шил, хүхэр).'],
    ['Дамжуулагч', 'Цахилгаан эсвэл дулааныг сайн дамжуулдаг материал.'],
    ['Тусгаарлагч', 'Цахилгаан эсвэл дулааныг муу дамжуулдаг материал.'],
    ['Цахилгааны хэлхээ', 'Батарей, утас, чийдэн зэргийг холбосон тойрог зам — тасархайгүй бол гүйдэл гүйнэ.'],
    ['Уян хатан', 'Давтахад хагаралгүй хэлбэрээ өөрчилдөг шинж.'],
    ['Хэврэг', 'Цохиход амархан хагардаг шинж.'],
    ['Соронз', 'Төмөр, никель, кобальтыг татдаг бие.'],
    ['Графит', 'Харандааны бал — цахилгаан дамжуулдаг металл биш материал.'],
    ['Мөнгөн ус', 'Өрөөний температурт шингэн байдаг металл.'],
  ],
};
