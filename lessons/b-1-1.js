// Биологи · Бүлэг 1 · Амьд биеийн үндсэн шинж (сурах бичиг, х. 49).
// 3D лаборатори «Амьд уу, амьгүй юу?»: 8 биетийг 7 шинжээр шалгаж (✓ тийм, ◐ адилхан мэт ч биш, ✗ үгүй), амьд / амьгүй гэж ангилна.
// Гал, робот, давсны талст зарим шинжтэй адилхан харагдах ч эсгүй, бүх шинжийг агуулдаггүй; үр амьгүй мэт ч амьд.
import { THREE, makeStage, h, pedestal as podium, canvasTexture } from './kit.js';
import { rabbit, sunflower, fish, seed, stone, candle, robot, crystal, carrot, lawn, pointer, halo } from './bio3d.js';
import { free, release } from './sculpt.js';

const SIGNS = [
  { k: 'eat', icon: '🍽', name: 'Хооллох' }, { k: 'breathe', icon: '💨', name: 'Амьсгалах' }, { k: 'excrete', icon: '💧', name: 'Ялгаруулах' },
  { k: 'grow', icon: '📏', name: 'Өсөх' }, { k: 'repro', icon: '🐣', name: 'Үржих' }, { k: 'move', icon: '🏃', name: 'Хөдлөх' }, { k: 'sense', icon: '👆', name: 'Мэдрэх' },
];
const MARK = ['✗', '✓', '◐'];
const OBJ = {
  rabbit: { name: 'Туулай', alive: true, build: rabbit, dot: '#c39c6c', res: {
    eat: [1, 'Өвс, лууван иднэ. Хоол нь энерги болно.'], breathe: [1, 'Уушгиараа агаар амьсгална.'], excrete: [1, 'Хэрэггүй бодисоо шээсээр, хоолны үлдэгдлээ хорголоор гадагшлуулна.'],
    grow: [1, 'Жижигхэн бүжин өсөж, том туулай болно.'], repro: [1, 'Бүжин төрүүлж үржинэ.'], move: [1, 'Харайж, гүйнэ.'], sense: [1, 'Хүрэхэд цочиж үсэрнэ.'] } },
  sun: { name: 'Наранцэцэг', alive: true, build: sunflower, dot: '#ffc83d', res: {
    eat: [1, 'Нарны гэрэл, ус, агаараар хоолоо өөрөө бүтээнэ.'], breathe: [1, 'Навчаараа агаар солилцож амьсгална.'], excrete: [1, 'Хүчилтөрөгч, усны уур ялгаруулна.'],
    grow: [1, 'Жижиг нахиагаас өндөр ургамал болно.'], repro: [1, 'Үр гаргаж үржинэ.'], move: [1, 'Залуу наранцэцэг ургахдаа нарыг дагаж эргэнэ. Цэцэглэсний дараа ихэвчлэн зүүн тийш харж тогтоно.'], sense: [1, 'Залуу наранцэцэг гэрлийг мэдэрч, нарны зүг эргэнэ.'] } },
  fish: { name: 'Загас', alive: true, build: fish, dot: '#ff8a1f', res: {
    eat: [1, 'Тэжээл иднэ.'], breathe: [1, 'Заламгайгаараа усан дахь хүчилтөрөгчийг авч амьсгална.'], excrete: [1, 'Хаягдлаа ус руу гадагшлуулна.'],
    grow: [1, 'Жижиг загаснаас том загас болж өснө.'], repro: [1, 'Түрс шахаж үржинэ.'], move: [1, 'Сүүл, сэрвээгээрээ сэлнэ.'], sense: [1, 'Шилийг тогшиход цочиж зугтана.'] } },
  seed: { name: 'Шошны үр', alive: true, build: seed, dot: '#8a5a33', res: {
    eat: [1, 'Дотроо шим тэжээлийн нөөцтэй — соёолохдоо хэрэглэнэ.'], breathe: [1, 'Маш бага амьсгална — амьд боловч «нойрсож» байна.'], excrete: [1, 'Бага хэмжээгээр ялгаруулна.'],
    grow: [1, 'Ус, дулаанд соёолж ургамал болно.'], repro: [1, 'Ургамал болж дахин үр гаргана.'], move: [1, 'Нахиа нь дээш, үндэс нь доош ургана.'], sense: [1, 'Ус, дулааныг мэдэрч соёолно.'] } },
  stone: { name: 'Чулуу', alive: false, build: stone, dot: '#8a8f99', res: {
    eat: [0, 'Хоол иддэггүй.'], breathe: [0, 'Амьсгалдаггүй.'], excrete: [0, 'Юу ч ялгаруулдаггүй.'], grow: [0, 'Өсдөггүй.'], repro: [0, 'Үрждэггүй.'], move: [0, 'Өөрөө хөдөлдөггүй.'], sense: [0, 'Хүрэхэд хариу үйлдэл үзүүлдэггүй.'] } },
  candle: { name: 'Лааны гал', alive: false, build: candle, dot: '#ffa733', res: {
    eat: [2, 'Лаваа шатаадаг ч хоол иддэггүй.'], breathe: [2, 'Хүчилтөрөгч хэрэглэдэг ч амьсгалдаггүй.'], excrete: [2, 'Утаа гаргадаг ч хаягдал ялгаруулдаггүй.'],
    grow: [2, 'Дөл томордог ч амьд өсөлт биш — эсгүй.'], repro: [0, 'Өөрөө төл гаргаж үрждэггүй.'], move: [2, 'Дүрэлздэг ч өөрөө хөдөлдөггүй.'], sense: [0, 'Мэдрэхгүй — хариу үйлдэл үзүүлдэггүй.'] } },
  robot: { name: 'Тоглоомон робот', alive: false, build: robot, dot: '#5a7bd8', res: {
    eat: [0, 'Хоол иддэггүй — батарей хэрэглэнэ.'], breathe: [0, 'Амьсгалдаггүй.'], excrete: [0, 'Ялгаруулдаггүй.'], grow: [0, 'Өсдөггүй.'], repro: [0, 'Үрждэггүй.'],
    move: [2, 'Батарей, механизмаар хөдөлнө — амьд учраас биш.'], sense: [0, 'Амьд бие шиг мэдэрдэггүй — хөдөлгөөн нь механизм.'] } },
  crystal: { name: 'Давсны талст', alive: false, build: crystal, dot: '#f4f7ff', res: {
    eat: [0, 'Хоол иддэггүй.'], breathe: [0, 'Амьсгалдаггүй.'], excrete: [0, 'Ялгаруулдаггүй.'], grow: [2, 'Давсны уусмалд томордог ч амьд өсөлт биш — эсгүй.'],
    repro: [0, 'Үрждэггүй.'], move: [0, 'Хөдөлдөггүй.'], sense: [0, 'Мэдрэхгүй.'] } },
};
const ORDER = Object.keys(OBJ);
const puffMap = () => canvasTexture(64, 64, (c, w) => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(0.5, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); });
const GLOW = [0xff6b6b, 0x4ee38a, 0xffc83d];        // ✗, ✓, ◐ — сканнерын гэрэл

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const S = makeStage(stage, { pos: [0.95, 1.3, 2.55], target: [0.1, 0.42, 0], minDist: 1.3, maxDist: 6, bg: 0x0b1a24, fov: 40 });
  const { scene } = S;
  scene.fog = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const floor = podium(2.2);
  floor.position.y = -0.03; scene.add(floor);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.64, 0.08, 72), new THREE.MeshStandardMaterial({ color: 0x2a6f5a, roughness: 0.5 }));
  pedestal.position.y = 0.04; scene.add(pedestal);
  const arcMat = new THREE.MeshStandardMaterial({ color: 0x9fe8c8, emissive: 0x1a5c44, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.4 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.022, 12, 72, Math.PI), arcMat); arc.position.y = 0.08; scene.add(arc);
  const turn = new THREE.Group(); turn.position.y = 0.08; scene.add(turn);
  const grass = lawn(0.585, 3200, 0.5); grass.visible = false; turn.add(grass);   // туулайн зүлэг

  // ── төлөв ──
  let key = null, obj = null, busy = false, spin = 0;
  const res = {}, sorted = {};
  ORDER.forEach(k => { res[k] = {}; });
  let anims = [], fx = [];
  const dotGeo = new THREE.SphereGeometry(1, 14, 10);
  const tween = (sec, step, end) => anims.push({ t: 0, d: reduced ? Math.min(sec, 0.25) : sec, step, end });
  const temp = m => { turn.add(m); fx.push(m); return m; };
  const clearFx = () => { for (const m of fx) { m.removeFromParent(); if (m.geometry !== dotGeo) free(m); m.traverse(o => { if (o.isSprite && o.material !== halo) { o.material.map.dispose(); o.material.dispose(); } }); } fx = []; };

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small', null, 'Шалгасан'), h('b'));
  overlay.append(chip, big);
  const say = t => { chip.textContent = t; };
  const objGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Биет' });
  const signRow = h('div', { class: 'row', role: 'group', 'aria-label': 'Шинж шалгах' });
  const ask = h('div', { class: 'classify' });
  const tableBox = h('div', { class: 'disc' });

  function drawObjs() {
    objGrid.replaceChildren(...ORDER.map(k => h('button', { class: 'mat' + (k === key ? ' on' : '') + (sorted[k] ? ' done' : ''), type: 'button', 'aria-pressed': String(k === key),
      onclick: () => { if (!busy) select(k); } }, h('i', { style: `background:${OBJ[k].dot}` }), OBJ[k].name, sorted[k] ? ' ✓' : '')));
  }
  function drawSigns() {
    signRow.replaceChildren(...SIGNS.map(s => h('button', { class: 'btn ghost', type: 'button', disabled: (!key || busy) ? true : null,
      onclick: () => { test(s.k); } }, `${s.icon} ${s.name}${key && res[key][s.k] !== undefined ? ' ' + MARK[res[key][s.k]] : ''}`)));
  }
  const counts = k => { const r = Object.values(res[k]); return { yes: r.filter(v => v === 1).length, like: r.filter(v => v === 2).length, no: r.filter(v => v === 0).length, n: r.length }; };
  function drawAsk(msg) {
    if (!key) { ask.replaceChildren(h('p', { class: 'muted small' }, 'Биет сонгоод шинжүүдийг нь шалгаарай.')); return; }
    const o = OBJ[key];
    ask.replaceChildren(...[
      h('p', { class: 'classify-q' }, `«${o.name}» — амьд уу, амьгүй юу?`),
      h('div', { class: 'classify-row' }, ...[['Амьд', true], ['Амьгүй', false]].map(([t, v]) => h('button', { class: 'choice' + (sorted[key] && o.alive === v ? ' ok' : ''), type: 'button', disabled: sorted[key] ? true : null,
        onclick: () => {
          if (!counts(key).n) { drawAsk('Эхлээд энэ биетийн аль нэг шинжийг шалгаад дүнг нь хараарай.'); return; }
          if (v === o.alive) { sorted[key] = true; sfx.ok(); drawObjs(); drawTable(); drawAsk(right(key)); }
          else { sfx.bad(); drawAsk(wrong(key)); }
        } }, t))),
      msg ? h('p', { class: msg.startsWith('✓') ? 'good-line' : 'bad-line' }, msg) : null].filter(Boolean));   // null «null» бичвэр болдог
  }
  function right(k) {
    const o = OBJ[k], like = SIGNS.filter(s => o.res[s.k][0] === 2).map(s => s.name.toLowerCase());
    if (o.alive) return `✓ Зөв! ${o.name} — амьд: бүх 7 шинжийг агуулдаг, эсээс тогтдог.`;
    return like.length ? `✓ Зөв! ${o.name} — амьгүй: ${like.join(', ')} шинжтэй адилхан мэт ч эсгүй, бүх шинжийг агуулдаггүй.` : `✓ Зөв! ${o.name} — амьгүй: нэг ч шинжгүй.`;
  }
  function wrong(k) {
    const o = OBJ[k];
    if (k === 'seed') return '✗ Дахин бод: үр амьгүй мэт харагдах ч ус, дулаанд соёолж ургамал болдог — амьд, зүгээр л «нойрсож» байна.';
    if (o.alive) return `✗ Дахин бод: ${o.name} бүх 7 шинжийг агуулдаг — шалгаад үзээрэй.`;
    const like = SIGNS.filter(s => o.res[s.k][0] === 2).map(s => s.name.toLowerCase());
    return like.length ? `✗ Дахин бод: ${o.name} ${like.join(', ')} шинжтэй адилхан мэт ч эсгүй, үрждэггүй, мэдэрдэггүй. Амьд бие бүх шинжийг агуулна!`
      : `✗ Дахин бод: ${o.name} нэг ч шинжгүй.`;
  }
  function drawTable() {
    const n = ORDER.filter(k => sorted[k]).length;
    if (n === ORDER.length) completeLab();
    tableBox.replaceChildren(
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Биет'), h('th', null, 'Шалгасан шинж'), h('th', null, `Бүлэг (${n}/${ORDER.length})`))),
        h('tbody', null, ...ORDER.map(k => { const c = counts(k); return h('tr', { class: k === key ? 'on' : null },
          h('td', null, h('i', { style: `background:${OBJ[k].dot}` }), OBJ[k].name),
          h('td', null, c.n ? `✓${c.yes} ◐${c.like} ✗${c.no} · ${c.n}/7` : '?'),
          h('td', null, sorted[k] ? (OBJ[k].alive ? '✓ Амьд' : '✓ Амьгүй') : '?')); }))),
      h('p', { class: 'disc-note' }, n === ORDER.length
        ? '🎉 Бүгдийг зөв ангиллаа! Амьд бие бүх 7 шинжийг агуулдаг; гал, робот, талст зарим нь л адилхан мэт.'
        : '✓ — тийм, ◐ — адилхан мэт ч биш, ✗ — үгүй. Амьд бие БҮХ 7 шинжийг агуулна.'));
  }
  function refreshBig() { big.lastChild.textContent = key ? `${counts(key).n}/7` : '—'; }   // дэлгэрэнгүй тоо хүснэгтэд

  function select(k) {
    clearFx();
    if (obj) { turn.remove(obj); free(obj); }
    anims = []; key = k; obj = OBJ[k].build(); turn.add(obj); grass.visible = k === 'rabbit'; pedestal.material.color.set(grass.visible ? 0x2f5f2a : 0x2a6f5a);
    arcMat.emissive.set(0x1a5c44);
    sfx.pop();
    say(`${OBJ[k].name} тавцан дээр ирлээ. Доорх 7 шинжийг нэг нэгээр нь шалгаарай.`);
    drawObjs(); drawSigns(); drawAsk(); drawTable(); refreshBig();
  }

  // ── шинж бүрийн үзэгдэл ──
  // Нэг үзэгдэл = дараалсан алхмууд [секунд, k => …, эхлэхэд]; юм бүр turn дотор — тавцантай хамт эргэнэ.
  const ease = k => k * k * (3 - 2 * k), back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, clamp = v => Math.min(1, Math.max(0, v));
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const dotMats = {};
  const dotMat = c => (dotMats[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, emissive: c, emissiveIntensity: 0.28 }));
  const dot = (c, r) => { const m = new THREE.Mesh(dotGeo, dotMat(c)); m.scale.setScalar(r); return m; };
  // Жижиг бичигтэй шошго
  function note(text, x, y, z, color = '#ffffff') {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), F = '700 44px "Segoe UI", system-ui, sans-serif'; g.font = F;
    const w = Math.ceil(g.measureText(text).width) + 48; cv.width = w; cv.height = 76; g.font = F;
    g.fillStyle = 'rgba(8,18,28,.82)'; g.beginPath(); g.roundRect(2, 2, w - 4, 72, 36); g.fill(); g.strokeStyle = color; g.lineWidth = 3; g.stroke();
    g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, 24, 40);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })), sx = (w / 76) * 0.092; s.renderOrder = 12;
    s.scale.set(0.001, 0.001, 1); s.position.set(x, y, z); temp(s);
    tween(0.25, k => { const q = 0.001 + back(k); s.scale.set(sx * q, 0.092 * q, 1); }); return s;
  }
  // Бөөмсийн урсгал: from(i) → to(i); дундаа lift өндөрт нумарна
  function flow(n, color, r, from, to, { lift = 0.05, spread = 0.55 } = {}) {
    let L = null;
    return k => {
      if (!L) L = Array.from({ length: n }, (_, i) => { const m = temp(dot(color, r)); m.userData.a = from(i); m.userData.b = to(i); return m; });
      L.forEach((m, i) => { const t = clamp((k - spread * (i / n)) / (1 - spread)), e = ease(t); m.position.lerpVectors(m.userData.a, m.userData.b, e); m.position.y += lift * Math.sin(e * Math.PI); m.scale.setScalar(r * Math.sin(Math.PI * Math.min(0.999, t)) ** 0.5 + 0.0001); });
    };
  }
  const both = (...fs) => k => fs.forEach(f => f(k));
  const jit = s => (Math.random() - 0.5) * s;
  // Биеийн дотуур явж буй хоол: үснээс цаагуур гэрэлтэж харагдана
  function inside(pts, c1, c2, parent) {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), a = new THREE.Color(c1), b = new THREE.Color(c2); let L = null;
    return k => {
      if (!L) L = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: c1, transparent: true, opacity: 0.9, depthTest: false })); m.userData.noShadow = true; m.renderOrder = 9; parent.add(m); fx.push(m); return m; });
      L.forEach((m, i) => { const t = clamp(k * 1.25 - i * 0.07); cv.getPoint(Math.min(1, t), m.position); m.material.color.copy(a).lerp(b, t); m.material.opacity = 0.9 * Math.sin(Math.PI * Math.min(0.98, t + 0.02)) ** 0.4; m.scale.setScalar(0.022 - i * 0.0035); });
    };
  }
  // Унаж, нэг үсрээд тогтох (t — унаж эхэлснээс хойших секунд)
  function drop(m, p0, v, floorY, t) {
    let y = p0.y + v.y * t - 2.4 * t * t, x = t;
    if (y < floorY) { const t1 = (v.y + Math.sqrt(v.y * v.y + 9.6 * (p0.y - floorY))) / 4.8, t2 = t - t1, u = 0.32 * Math.abs(v.y - 4.8 * t1); y = floorY + Math.max(0, u * t2 - 2.4 * t2 * t2); x = t1 + Math.min(t2, 0.5) * 0.45; } else { m.rotation.x += 0.12; m.rotation.z += 0.07; }
    m.position.set(p0.x + v.x * x, y, p0.z + v.z * x);
  }
  const yawTo = to => { let a = 0; return [k => { turn.rotation.y = a + (to - a) * ease(k); }, () => { a = turn.rotation.y; }]; };
  const CAM = 0.36;      // камерын өнцөг: CAM бол биет яг камер руу харна

  // Байрлалыг анхны төлөвт нь буцаана (хөдөлгөөн тасарсан ч эвдрэхгүй)
  function pose() {
    if (!obj) return;
    const u = obj.userData;
    obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1);
    if (key === 'rabbit') { u.head.rotation.set(0, 0, 0); u.jaw.rotation.set(0, 0, 0); u.tail.rotation.set(0, 0, 0); u.body.scale.setScalar(1); u.busy = false; u.ears.forEach(e => e.rotation.copy(e.userData.rest)); }
    if (key === 'fish') { u.fish.position.copy(u.home.p); u.fish.rotation.set(0, u.home.y, 0); u.fish.scale.setScalar(u.home.s); u.tailWave = 1; }
    if (key === 'sun') { u.head.visible = true; u.bud.visible = false; u.plant.scale.setScalar(1); leafGlow(0); }
    if (key === 'candle') { u.wax.scale.y = 1; u.flame.position.set(0.004, 0.395, 0); u.flame.rotation.set(0, 0, 0); u.flame.scale.set(1, 1, 1); }
    if (key === 'seed') u.bean.material.emissive.setHex(0);
    if (key === 'robot') u.key.rotation.z = 0;
  }

  const scan = () => {       // шинж байхгүй биет: сканнерын цагираг дээш доош гүйнэ — юу ч болохгүй
    const m = temp(new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.007, 8, 64), new THREE.MeshBasicMaterial({ color: 0x7fb2ff, transparent: true, opacity: 0.9 }))); m.rotation.x = Math.PI / 2; m.userData.noShadow = true;
    return [[1.0, k => { m.position.y = 0.04 + 0.62 * Math.sin(k * Math.PI); m.material.opacity = 0.9 * Math.sin(Math.min(0.999, k) * Math.PI) ** 0.3; }], [0.1, () => { m.visible = false; }]];
  };
  const hand = () => { const m = temp(pointer()); m.position.set(1.2, 0.42, 0.18); return m; };

  // ── туулай ──
  const RABBIT = {
    eat() {
      const u = obj.userData, c = temp(carrot()), crumbs = [], M = V(0, 0.462, 0.3), top = c.userData.top, [yf, yi] = yawTo(CAM - 1.12);
      c.position.set(0, 0.52, 1.15); c.rotation.x = 0.1; c.scale.setScalar(1.15);
      return [
        [0.65, k => { yf(k); c.position.lerpVectors(V(0, 0.52, 1.15), M, ease(k)); u.head.rotation.x = 0.06 * k; }, () => { yi(); u.busy = true; }],
        [1.5, k => {                                                                                          // дөрвөн хазалт: лууван амандаа орж богиносно
          const b = k * 4, i = Math.min(3, Math.floor(b)), q = b - i;
          c.position.z = 0.3 - 0.052 * (i + ease(clamp(q * 2.2)));
          u.jaw.rotation.x = 0.42 * Math.abs(Math.sin(b * Math.PI * 1.5)); u.head.rotation.x = 0.06 + 0.07 * Math.sin(q * Math.PI);
          while (crumbs.length < (i + 1) * 3) { const m = temp(dot(crumbs.length % 3 ? 0xff8a2a : 0xffb45e, 0.008)); m.userData.t0 = k * 1.5; m.userData.v = V(jit(0.35), 0.25, 0.12 + Math.random() * 0.25); crumbs.push(m); if (crumbs.length % 3 === 0) sfx.tick(); }
          for (const m of crumbs) drop(m, V(0, 0.44, 0.32), m.userData.v, 0.02, k * 1.5 - m.userData.t0);
        }],
        [0.35, k => { u.jaw.rotation.x = 0.2 * Math.abs(Math.sin(k * 9)); c.position.y = 0.462 - 0.42 * k * k; c.rotation.x = 0.1 + 1.1 * k; }, () => { c.userData.body.visible = false; }],
        [1.0, both(inside([[0, 0.46, 0.27], [0, 0.44, 0.12], [0, 0.34, 0.09], [0, 0.24, 0.0], [0, 0.21, -0.08]], 0xffa53a, 0xffe08a, obj), k => { u.jaw.rotation.x = 0.16 * Math.abs(Math.sin(k * 14)) * (1 - k); }), () => { note('хоол → ходоод', 0.02, 0.5, -0.36, '#ffd27a'); }],
        [0.45, k => { obj.scale.setScalar(1 + 0.035 * Math.sin(k * Math.PI)); }],
      ];
    },
    breathe() {
      const u = obj.userData, n = V(0, 0.5, 0.36), [yf, yi] = yawTo(CAM - 0.95), swell = k => { const q = 1 + 0.075 * k; u.body.scale.set(q, 1 + (q - 1) * 0.6, q); };
      return [
        [0.35, yf, () => { yi(); u.busy = true; }],
        [1.0, both(flow(12, 0x7fd4ff, 0.014, () => V(jit(0.35), 0.52 + jit(0.3), 0.95), () => n.clone()), k => swell(ease(k))), () => { note('хүчилтөрөгч', 0.05, 0.74, 0.66, '#8fdcff'); }],
        [1.0, both(flow(12, 0xb9c0c9, 0.013, () => n.clone(), () => V(jit(0.4), 0.34 + jit(0.25), 0.95)), k => swell(1 - ease(k))), () => { note('нүүрсхүчлийн хий', 0.05, 0.24, 0.72, '#d3dae2'); }],
      ];
    },
    excrete() {
      const u = obj.userData, [yf, yi] = yawTo(CAM + 2.2), pel = [], drops = [], T = 1.5, poo = new THREE.MeshStandardMaterial({ color: 0x5a3a1c, roughness: 0.9 }); let pud = null;
      return [
        [0.6, yf, () => { yi(); u.busy = true; }],
        [0.95, inside([[0, 0.24, 0.02], [0.05, 0.2, -0.06], [-0.05, 0.17, -0.12], [0.05, 0.15, -0.18], [0, 0.16, -0.25], [0, 0.15, -0.33]], 0xffd070, 0x9a5a24, obj), () => { note('хоолны үлдэгдэл', 0.1, 0.52, -0.2, '#ffd27a'); }],
        [T, k => {                                                                                            // сүүлээ өргөж хорголно: бөөрөнхий хорголууд унаж өнхөрнө
          u.tail.rotation.x = 0.75 * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (k > 0.85 ? (1 - k) / 0.15 : 1); obj.rotation.x = -0.05 * Math.sin(k * Math.PI);
          while (pel.length < Math.min(8, Math.floor(k * 11))) { const m = temp(new THREE.Mesh(dotGeo, poo)); m.scale.set(0.02, 0.018, 0.021); m.userData.t0 = k * T; m.userData.v = V(jit(0.5), 0.1, -0.12 - Math.random() * 0.22); pel.push(m); sfx.tick(); }
          for (const m of pel) drop(m, V(0, 0.145, -0.355), m.userData.v, 0.02, k * T - m.userData.t0);
        }, () => { note('хорголоо', -0.02, 0.36, -0.62, '#e6b98a'); }],
        [0.85, k => {                                                                                         // шээс: шар дуслууд, жижиг шалбааг
          while (drops.length < 9 && k * 12 > drops.length) { const m = temp(dot(0xf6d34a, 0.0095)); m.userData.t0 = k; drops.push(m); }
          for (const m of drops) { const t = (k - m.userData.t0) * 2.6; m.position.set(0.055, Math.max(0.012, 0.11 - t * 0.12 - t * t * 0.1), -0.27 - 0.05 * t); m.scale.set(0.008, m.position.y > 0.02 ? 0.015 : 0.004, 0.008); }
          pud.scale.set(0.001 + 0.1 * ease(k), 1, 0.001 + 0.07 * ease(k));
        }, () => { pud = temp(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.006, 40), new THREE.MeshStandardMaterial({ color: 0xf2cf4e, roughness: 0.05, transparent: true, opacity: 0.8 }))); pud.position.set(0.06, 0.022, -0.36); note('шээс', 0.36, 0.2, -0.42, '#ffe37a'); }],
      ];
    },
    grow() {
      const [yf, yi] = yawTo(CAM - 0.7); let a, b;
      return [[0.4, yf, () => { yi(); obj.scale.setScalar(0.32); a = note('бүжин', 0, 0.52, 0, '#ffe3b8'); }], [0.35, () => {}],
        [1.3, k => { obj.scale.setScalar(0.32 + 0.68 * back(k)); a.position.y = 0.52 + 0.55 * k; if (k > 0.5 && !b) { a.visible = false; b = note('том туулай', 0, 1.04, 0.05, '#ffe3b8'); } }], [0.3, () => {}]];
    },
    repro() {
      const [yf, yi] = yawTo(CAM - 0.45), kids = [[0.4, 0.2, -0.5], [-0.34, 0.33, 0.6], [0.1, 0.44, 0.15]].map(([x, z, r]) => { const b = temp(rabbit()); b.position.set(x, 0, z); b.rotation.y = r; b.scale.setScalar(0.001); return b; });
      return [[0.4, yf, yi], [1.6, k => kids.forEach((b, i) => { const t = clamp(k * 2.1 - i * 0.35); b.scale.setScalar(0.001 + 0.36 * back(t)); b.position.y = 0.11 * Math.abs(Math.sin(t * Math.PI * 2)) * (1 - t * 0.4); b.userData.live(performance.now() / 1000 + i * 3); }), () => { sfx.pop(); note('олон бүжин', 0.5, 0.5, 0.3, '#ffe3b8'); }], [0.4, () => {}]];
    },
    move() {
      const [yf, yi] = yawTo(CAM - 1.2), Rr = 0.17; let q0 = -1;
      return [[0.3, yf, yi], [2.0, k => {                                                                      // тойрог замаар дөрвөн харайлт
        const h = k * 4, i = Math.min(3, Math.floor(h)), q = clamp((h - i) * 1.15), a = ((i + ease(q)) / 4) * Math.PI * 2, up = Math.sin(q * Math.PI);
        obj.position.set(Rr * (1 - Math.cos(a)), 0.15 * up, Rr * Math.sin(a)); obj.rotation.set(up > 0.02 ? -0.34 * Math.cos(q * Math.PI) : 0, a, 0, 'YXZ'); obj.scale.set(1 - 0.05 * up, 1 - 0.04 * up, 1 + 0.12 * up);
        if (i !== q0) { q0 = i; sfx.tick(); }
      }], [0.15, () => { pose(); }]];
    },
    sense() {
      const u = obj.userData, f = hand(), [yf, yi] = yawTo(CAM - 0.55);
      return [[0.6, k => { yf(k); f.position.lerpVectors(V(1.2, 0.36, -0.02), V(0.2, 0.32, -0.06), ease(k)); }, () => { yi(); u.busy = true; }],
        [0.14, () => {}, () => { sfx.click(); }],
        [0.55, k => { const e = ease(k); obj.position.set(-0.2 * e, 0.17 * Math.sin(k * Math.PI), 0.06 * e); obj.rotation.y = 0.75 * e; u.ears.forEach(r => { r.rotation.x = r.userData.rest.x + 0.42 * Math.min(1, k * 4); r.rotation.z = r.userData.rest.z * 0.4; }); f.position.x = 0.2 + 0.12 * k; }, () => { note('цочлоо!', -0.5, 0.78, 0.1, '#ffb0a8'); }],
        [0.7, k => { f.position.x = 0.32 + 0.95 * ease(k); u.head.rotation.y = 0.5 * Math.sin(k * Math.PI); }],
        [0.4, k => { const e = 1 - ease(k); obj.position.set(-0.2 * e, 0, 0.06 * e); obj.rotation.y = 0.75 * e; }]];
    },
  };

  // ── загас ── at(): загасны биеийн цэгийг тавцангийн хэмжээс рүү шилжүүлнэ
  const at = (x, y, z) => { const p = obj.userData.fish; p.updateWorldMatrix(true, false); turn.updateWorldMatrix(true, false); return turn.worldToLocal(p.localToWorld(V(x, y, z))); };
  const FISH = {
    eat() {
      const u = obj.userData, H = u.home.p, fl = Array.from({ length: 9 }, (_, i) => { const m = temp(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.0035, 7), new THREE.MeshStandardMaterial({ color: [0xe2542a, 0x5aa84a, 0xe8b63a][i % 3], roughness: 0.8 }))); m.position.set(0.06 + jit(0.14), 0.85 + i * 0.03, 0.06 + jit(0.12)); m.userData.y = m.position.y; return m; });
      let eaten = 0;
      return [
        [0.7, k => { for (const m of fl) { m.position.y = Math.max(0.434, m.userData.y - 0.75 * k * k); m.rotation.x = m.position.y > 0.435 ? k * 6 : 0; } u.fish.rotation.z = 0.25 * k; }, () => { note('тэжээл', 0.34, 0.7, 0.1, '#ffd27a'); u.tailWave = 1.6; }],
        [1.7, k => {
          const b = k * 3, i = Math.min(2, Math.floor(b)), q = b - i, up = Math.sin(q * Math.PI);
          u.fish.position.set(H.x + 0.02 + 0.03 * Math.sin(b * 2), H.y + 0.035 + 0.045 * up, H.z + 0.02); u.fish.rotation.set(0, u.home.y + 0.5 * Math.sin(b * 1.6), 0.32 + 0.4 * up);
          if (q > 0.45 && eaten <= i) { eaten = i + 1; const p = at(0.14, 0, 0); fl.filter(m => m.visible).sort((a, c) => a.position.distanceTo(p) - c.position.distanceTo(p)).slice(0, 3).forEach(m => { m.visible = false; }); sfx.tick(); }
        }],
        [0.5, k => { const e = ease(k), p = u.fish; p.position.lerp(H, e); p.rotation.y += (u.home.y - p.rotation.y) * e; p.rotation.z *= 1 - e; }, () => { u.tailWave = 1; }],
      ];
    },
    breathe() {
      const u = obj.userData, m = at(0.155, -0.01, 0), g1 = at(0.03, -0.01, 0.06);
      return [[1.05, flow(10, 0x7fd4ff, 0.009, () => V(m.x + 0.09 + jit(0.03), m.y + jit(0.1), m.z + 0.05 + jit(0.06)), () => m.clone(), { lift: 0 }), () => { note('усан дахь хүчилтөрөгч', 0.3, 0.1, 0.42, '#8fdcff'); }],
        [1.05, both(flow(10, 0xc4ccd4, 0.008, () => g1.clone(), () => V(g1.x - 0.08 + jit(0.05), g1.y + 0.09 + jit(0.04), g1.z + 0.05), { lift: 0 }), k => { u.fish.scale.setScalar(u.home.s * (1 + 0.025 * Math.sin(k * Math.PI * 3))); }), () => { note('заламгайгаар гарна', -0.12, 0.7, 0.3, '#d3dae2'); }], [0.2, () => {}]];
    },
    excrete() {
      const u = obj.userData, p = at(-0.055, -0.075, 0.004), L = [], wm = new THREE.MeshStandardMaterial({ color: 0x6d4a28, roughness: 0.9 });
      return [[0.7, k => { while (L.length < 8 && k * 9 > L.length) { const m = temp(new THREE.Mesh(dotGeo, wm)); m.userData.t0 = k; m.scale.set(0.0065, 0.009, 0.0065); L.push(m); } for (const m of L) m.position.set(p.x, p.y - 0.07 * (k - m.userData.t0), p.z); }, () => { note('хаягдал', -0.36, 0.2, 0.3, '#e6b98a'); }],
        [1.2, k => { L.forEach((m, i) => { m.position.set(p.x + 0.014 * Math.sin(k * 6 + i * 0.6) * k, Math.max(0.098, p.y - 0.07 * (1 - m.userData.t0) - 0.17 * k), p.z + 0.01 * Math.cos(k * 5 + i) * k); }); u.fish.position.x = u.home.p.x + 0.05 * Math.sin(k * Math.PI); }], [0.25, () => {}]];
    },
    grow() { const u = obj.userData, f = u.fish; return [[0.35, () => {}, () => { f.scale.setScalar(0.35); note('жижиг загас', 0.1, 0.72, 0.1, '#ffe3b8'); }], [1.3, k => { f.scale.setScalar(0.35 + (u.home.s - 0.35) * back(k)); }], [0.2, () => {}]]; },
    repro() {
      const u = obj.userData, s = at(-0.05, -0.07, 0), em = new THREE.MeshStandardMaterial({ color: 0xffb35a, roughness: 0.1, transparent: true, opacity: 0.85, emissive: 0xff7a1a, emissiveIntensity: 0.2 });
      const eggs = Array.from({ length: 16 }, (_, i) => { const m = temp(new THREE.Mesh(dotGeo, em)), q = Math.sqrt(i / 16); m.scale.setScalar(0.0001); m.userData.to = V(0.03 + 0.075 * Math.cos(i * 2.4) * q, 0.105 + 0.006 * (i % 3), 0.12 + 0.05 * Math.sin(i * 2.4) * q); return m; });
      const fry = [0, 1, 2].map(() => { const b = temp(fish(false)); b.scale.setScalar(0.0001); return b; });
      return [[1.1, k => eggs.forEach((m, i) => { const t = clamp(k * 1.8 - i * 0.05); m.position.lerpVectors(s, m.userData.to, ease(t)); m.scale.setScalar(0.0001 + 0.0115 * Math.min(1, t * 3)); }), () => { note('түрс', 0.34, 0.14, 0.34, '#ffc98a'); u.tailWave = 1.5; }],
        [1.4, k => fry.forEach((b, i) => { const t = clamp(k * 1.6 - i * 0.2), a = k * 3 + i * 2.1; b.scale.setScalar(0.0001 + 0.19 * back(t)); b.position.set(0.03 + 0.1 * t * Math.cos(a), 0.1 + 0.08 * t + 0.02 * i, 0.12 + 0.06 * t * Math.sin(a)); b.rotation.y = -a + Math.PI; b.userData.live(k * 5 + i); if (t > 0.2) eggs.slice(i * 6, i * 6 + 6).forEach(e => { e.visible = false; }); }), () => { note('жараахай', -0.32, 0.5, 0.3, '#ffe3b8'); }], [0.4, () => {}]];
    },
    move() { const u = obj.userData, H = u.home.p; return [[2.0, k => { const a = k * Math.PI * 2; u.fish.position.set(H.x - 0.05 + 0.05 * Math.cos(a), H.y + 0.03 * Math.sin(a * 2), H.z - 0.06 * Math.sin(a)); u.fish.rotation.y = u.home.y + a + 1.2 * Math.sin(a / 2); u.fish.rotation.z = 0.12 * Math.sin(a * 2); }, () => { u.tailWave = 2.1; }]]; },
    sense() {
      const u = obj.userData, H = u.home.p, f = hand(), dart = e => { u.fish.position.set(H.x - 0.07 * e, H.y - 0.03 * e, H.z - 0.05 * e); u.fish.rotation.y = u.home.y + Math.PI * 0.85 * e; };
      return [[0.55, k => { f.position.lerpVectors(V(1.2, 0.33, 0.12), V(0.31, 0.31, 0.12), ease(k)); }], [0.3, k => { f.position.x = 0.275 + 0.035 * Math.abs(Math.cos(k * Math.PI * 2)); }, () => { sfx.click(); note('тог тог', 0.5, 0.56, 0.2, '#ffffff'); }],
        [0.45, k => dart(ease(k)), () => { u.tailWave = 3; }], [0.5, k => { f.position.x = 0.31 + 0.95 * ease(k); }, () => { u.tailWave = 1.3; }], [0.5, k => dart(1 - ease(k))]];
    },
  };

  // ── наранцэцэг ──
  const leafAt = i => { const l = obj.userData.leaves[i % 4]; l.updateWorldMatrix(true, false); turn.updateWorldMatrix(true, false); return turn.worldToLocal(l.localToWorld(V(0, 0.07, 0.12))); };
  const sunBall = (x, y, z) => { const g = temp(new THREE.Group()), b = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: 0xffd23f })), s = new THREE.Sprite(halo); b.scale.setScalar(0.085); b.userData.noShadow = true; s.scale.setScalar(0.55); g.add(s, b); g.position.set(x, y, z); return g; };
  function leafGlow(k) { obj.userData.leaves.forEach(l => l.traverse(m => { if (m.material) m.material.emissive.setRGB(0.1 * k, 0.3 * k, 0.04 * k); })); }
  const SUN = {
    eat() {
      const s = sunBall(0.62, 1.05, 0.1), S0 = s.position.clone();
      return [[0.35, k => s.scale.setScalar(0.001 + back(k)), () => { note('нарны гэрэл', 0.6, 0.88, 0.15, '#ffe27a'); }],
        [1.8, both(flow(20, 0xffdc4a, 0.011, () => S0.clone(), i => leafAt(i), { lift: 0 }), flow(12, 0x4aa8ff, 0.012, () => V(jit(0.12), 0.17, jit(0.12)), i => leafAt(i), { lift: 0.06 }), flow(12, 0xc4ccd4, 0.011, () => V(-0.75, 0.55 + jit(0.4), 0.2 + jit(0.2)), i => leafAt(i)), k => leafGlow(ease(k))), () => { note('ус', 0.26, 0.12, 0.28, '#7cc4ff'); note('нүүрсхүчлийн хий', -0.5, 0.8, 0.1, '#d3dae2'); }],
        [0.8, k => leafGlow(1 - 0.4 * k), () => { note('навчинд хоол бүтнэ', 0.05, 0.34, 0.4, '#b8f08a'); }]];
    },
    breathe() { return [[1.05, flow(14, 0x7fd4ff, 0.012, () => V(0.7, 0.5 + jit(0.4), 0.2 + jit(0.3)), i => leafAt(i)), () => { note('хүчилтөрөгч', 0.52, 0.72, 0.2, '#8fdcff'); }], [1.05, flow(14, 0xb9c0c9, 0.011, i => leafAt(i), () => V(-0.7, 0.5 + jit(0.4), 0.2 + jit(0.3))), () => { note('нүүрсхүчлийн хий', -0.48, 0.74, 0.2, '#d3dae2'); }]]; },
    excrete() { const up = (i, a, b) => { const p = leafAt(i); return V(p.x * a + jit(0.08), p.y + b, p.z * a); }; return [[1.9, both(flow(16, 0x7fd4ff, 0.012, i => leafAt(i), i => up(i, 1.9, 0.42), { lift: 0 }), flow(16, 0xf2f8ff, 0.009, i => leafAt(i + 1), i => up(i + 1, 1.4, 0.5), { lift: 0 })), () => { note('хүчилтөрөгч', 0.48, 0.74, 0.2, '#8fdcff'); note('усны уур', -0.44, 0.7, 0.2, '#ffffff'); }], [0.2, () => {}]]; },
    grow() { const p = obj.userData.plant; return [[0.3, () => {}, () => { p.scale.set(0.25, 0.12, 0.25); }], [1.7, k => { const e = ease(k); p.scale.set(0.25 + 0.75 * e, 0.12 + 0.88 * e, 0.25 + 0.75 * e); }], [0.1, () => {}]]; },
    repro() {
      const L = Array.from({ length: 7 }, (_, i) => { const m = temp(new THREE.Mesh(dotGeo, new THREE.MeshStandardMaterial({ color: i % 2 ? 0x2b2420 : 0x4a3c30, roughness: 0.5 }))); m.scale.setScalar(0.0001); m.userData.v = V(0.12 + jit(0.5), 0.25, 0.42 + Math.random() * 0.25); return m; }), y = V(0, 0.74, 0.08), T = 1.3, baby = temp(seed().userData.sprout); baby.position.set(0.34, 0, 0.32); baby.scale.setScalar(0.0001);
      return [[T, k => L.forEach((m, i) => { const t = k * T - i * 0.07; if (t < 0) return; m.scale.set(0.011, 0.019, 0.008); drop(m, y, m.userData.v, 0.012, t); }), () => { note('үр', 0.32, 0.72, 0.3, '#ffe3b8'); }], [1.0, k => baby.scale.setScalar(0.0001 + 0.75 * back(k)), () => { note('шинэ ургамал', 0.4, 0.4, 0.34, '#b8f08a'); }], [0.2, () => {}]];
    },
    move() {
      const u = obj.userData, s = sunBall(-0.8, 0.72, 0.3);
      return [[2.4, k => { const a = Math.PI * (1 - ease(k)); s.position.set(0.8 * Math.cos(a), 0.66 + 0.4 * Math.sin(a), 0.3); u.bud.rotation.set(-0.35 * Math.sin(a) - 0.1, Math.atan2(s.position.x, 0.55), 0); u.plant.rotation.z = -0.1 * Math.cos(a); }, () => { u.head.visible = false; u.bud.visible = true; note('залуу нахиа нарыг дагана', 0.05, 0.32, 0.44, '#ffe27a'); }], [0.2, () => {}]];
    },
  };
  SUN.sense = SUN.move;

  // ── үр ──
  const SEED = {
    eat() { const b = obj.userData.bean; return [[1.9, k => { const q = Math.sin(k * Math.PI); b.material.emissive.setRGB(0.75 * q, 0.42 * q, 0.08 * q); }, () => { note('дотор нь шим тэжээлийн нөөц', 0.05, 0.42, 0.12, '#ffd27a'); }]]; },
    breathe() { return [[1.0, flow(5, 0x7fd4ff, 0.008, () => V(0.34, 0.3 + jit(0.1), 0.2), () => V(0.05, 0.13, 0.03)), () => { note('маш бага хүчилтөрөгч', 0.22, 0.46, 0.1, '#8fdcff'); }], [1.0, flow(5, 0xb9c0c9, 0.007, () => V(-0.05, 0.14, 0.03), () => V(-0.34, 0.32 + jit(0.1), 0.2))]]; },
    excrete() { return [[1.7, flow(8, 0xb9c0c9, 0.008, () => V(jit(0.12), 0.15, 0.03), () => V(jit(0.4), 0.5, 0.08), { lift: 0 }), () => { note('бага зэрэг нүүрсхүчлийн хий', 0, 0.62, 0.1, '#d3dae2'); }]]; },
    grow() {
      const s = obj.userData.sprout, d = Array.from({ length: 4 }, () => temp(dot(0x5ab4ff, 0.0001)));
      return [[0.7, k => d.forEach((m, i) => { const t = clamp(k * 1.6 - i * 0.18); m.scale.set(0.012, 0.018, 0.012); m.position.set((i - 1.5) * 0.06, 0.75 - 0.62 * t * t, 0.05); m.visible = t > 0 && t < 1; }), () => { s.scale.setScalar(0.001); note('ус', 0.24, 0.6, 0.1, '#7cc4ff'); }], [1.5, k => s.scale.setScalar(Math.max(0.001, back(k)))], [0.1, () => {}]];
    },
    repro() {
      const s = obj.userData.sprout, b = obj.userData.bean, L = [[0.36, 0.2], [-0.32, 0.26], [0.08, 0.4]].map(([x, z], i) => { const m = temp(new THREE.Mesh(b.geometry, b.material)); m.position.set(x, 0.035, z); m.rotation.y = i * 1.3; m.scale.setScalar(0.0001); return m; });
      return [[1.0, k => s.scale.setScalar(Math.max(s.scale.x, back(k), 0.001))], [1.1, k => L.forEach((m, i) => { const t = clamp(k * 1.7 - i * 0.25); m.scale.setScalar(0.0001 + 0.5 * back(t)); m.position.y = 0.035 + 0.14 * Math.sin(t * Math.PI); }), () => { sfx.pop(); note('шинэ үр', 0.34, 0.24, 0.3, '#ffd27a'); }], [0.2, () => {}]];
    },
    move() { const s = obj.userData.sprout; return [[1.9, k => { const e = Math.max(0.001, ease(k)); s.scale.set(e, Math.max(0.001, back(k)), e); }, () => { note('нахиа — дээш', 0.28, 0.55, 0.1, '#b8f08a'); note('үндэс — доош', -0.3, 0.26, 0.24, '#f7f0e2'); }], [0.1, () => {}]]; },
  };
  SEED.sense = SEED.grow;

  // ── лаа ──
  // Утаа: зөөлөн саарал үүлс дээшилж, тэлж, замхарна
  function smoke() {
    const L = Array.from({ length: 14 }, (_, i) => { const m = temp(new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap(), color: 0xaab2bb, transparent: true, opacity: 0, depthWrite: false }))); m.userData.w = i * 1.7; m.material.rotation = i; return m; });
    return k => L.forEach((m, i) => { const t = clamp((k - 0.5 * (i / 14)) / 0.5), r = 0.05 + 0.2 * t; m.position.set((0.02 + 0.09 * t) * Math.sin(m.userData.w + t * 3), 0.56 + 0.46 * t, 0.05 * t * Math.cos(m.userData.w)); m.scale.set(r, r, 1); m.material.opacity = 0.55 * Math.sin(Math.PI * Math.min(0.999, t)); });
  }
  const CANDLE = {
    eat() { const u = obj.userData; return [[1.9, k => { const q = Math.sin(k * Math.PI), e = ease(k); u.wax.scale.y = 1 - 0.1 * e; u.flame.position.y = 0.395 - 0.036 * e; u.flame.scale.set(1 + 0.15 * q, 1 + 0.4 * q, 1 + 0.15 * q); }, () => { note('лав шатаж багасна', 0.42, 0.24, 0.1, '#ffd27a'); }], [0.3, k => { u.wax.scale.y = 0.9 + 0.1 * k; u.flame.position.y = 0.359 + 0.036 * k; }]]; },
    breathe() { return [[1.7, flow(16, 0x7fd4ff, 0.011, i => V(0.5 * Math.cos(i * 2.4), 0.4 + jit(0.3), 0.5 * Math.sin(i * 2.4)), () => V(0, 0.45, 0)), () => { note('хүчилтөрөгч хэрэглэнэ', 0.05, 0.8, 0.1, '#8fdcff'); }]]; },
    excrete() { return [[1.9, smoke(), () => { note('утаа', 0.26, 0.85, 0.1, '#d3dae2'); }]]; },
    grow() { const f = obj.userData.flame; return [[1.8, k => { const q = Math.sin(k * Math.PI); f.scale.set(1 + 0.5 * q, 1 + 0.95 * q, 1 + 0.5 * q); }]]; },
    move() { const f = obj.userData.flame; return [[1.7, k => { f.rotation.z = 0.42 * Math.sin(k * Math.PI) * Math.sin(k * 17); f.scale.set(1, 1 + 0.2 * Math.sin(k * 31), 1); }]]; },
  };
  const OTHER = {
    eat() { const c = temp(carrot()), y0 = { stone: 0.36, robot: 0.76, crystal: 0.3 }[key] || 0.45; c.scale.setScalar(1.1); return [[0.5, k => { c.position.set(0, 1.2 - (1.2 - y0) * k * k, 0.05); }], [0.8, k => { c.position.set(0.5 * k, y0 + 0.55 * k - (y0 + 0.52) * k * k, 0.05 + 0.32 * k); c.rotation.set(0, 1.2 * k, -3.2 * k); }, () => { sfx.tick(); }], [0.3, () => {}]]; },
    grow() { return [[1.6, k => { obj.scale.setScalar(0.55 + 0.45 * ease(k)); }, () => { note('талст томорно', 0.05, 0.6, 0.1, '#ffffff'); }], [0.2, () => {}]]; },
    move() { const u = obj.userData; return [[2.0, k => { const w = k * Math.PI * 10; obj.position.set(0, 0.012 * Math.abs(Math.sin(w)), 0.24 * Math.sin(k * Math.PI)); obj.rotation.z = 0.07 * Math.sin(w); u.key.rotation.z = k * 16; }, () => { note('батарей, механизм', 0.05, 0.94, 0.1, '#ffffff'); }]]; },
    sense() { const f = hand(), x1 = { stone: 0.27, robot: 0.17, crystal: 0.16, candle: 0.09 }[key] || 0.25, y1 = { stone: 0.2, robot: 0.3, crystal: 0.16, candle: 0.2 }[key] || 0.3; return [[0.6, k => f.position.lerpVectors(V(1.2, y1 + 0.05, 0.1), V(x1, y1, 0.06), ease(k))], [0.8, k => { f.position.x = x1 + 0.03 * Math.abs(Math.sin(k * Math.PI * 2)); }, () => { sfx.click(); }], [0.5, k => { f.position.x = x1 + 1.0 * ease(k); }]]; },
  };
  const SHOW = { rabbit: RABBIT, fish: FISH, sun: SUN, seed: SEED, candle: CANDLE };

  // Үзэгдлийн үед камер ойртож, болж буй газар руугаа жаахан шилжинэ; дараа нь буцна. Хүүхэд өөрөө эргүүлсэн өнцөг хэвээр.
  const NEAR = { 'rabbit.eat': [0.72, -0.14, 0.05], 'rabbit.excrete': [0.64, -0.16, -0.14], 'rabbit.repro': [0.86, 0, -0.08], 'rabbit.move': [0.9, 0, 0], 'rabbit.grow': [0.95, 0, 0.02], 'rabbit.sense': [0.92, 0, 0.03], 'sun.eat': [0.92, 0, 0.04], 'sun.repro': [0.92, 0.05, 0] };
  const cam = { f: 1, x: 0, y: 0 }; let want = [1, 0, 0];
  function follow(dt) {
    const q = Math.min(1, dt * (reduced ? 60 : 3.2)), f = cam.f + (want[0] - cam.f) * q, x = cam.x + (want[1] - cam.x) * q, y = cam.y + (want[2] - cam.y) * q, T = S.controls.target, P = S.camera.position;
    if (Math.abs(f - cam.f) + Math.abs(x - cam.x) + Math.abs(y - cam.y) < 1e-5) return;
    P.sub(T).multiplyScalar(f / cam.f); T.x += x - cam.x; T.y += y - cam.y; P.add(T); Object.assign(cam, { f, x, y });
  }

  function test(sk) {
    if (!key || busy) return;
    busy = true; drawSigns();
    want = NEAR[`${key}.${sk}`] || [key === 'fish' ? 0.6 : key === 'seed' ? 0.68 : 0.84, 0, key === 'fish' ? -0.04 : key === 'seed' ? -0.12 : 0];
    clearFx(); anims = []; pose();
    const o = OBJ[key], [r, text] = o.res[sk], s = SIGNS.find(x => x.k === sk);
    const make = (SHOW[key] && SHOW[key][sk]) || (r === 0 && sk !== 'eat' && sk !== 'sense' ? scan : OTHER[sk]) || scan, list = make();
    // Тайз харагдахгүй үед (утсанд товч дарахад хуудас гүйнэ) хөдөлгөөн зогсдог — дүнг хугацаанд нь заавал гаргана.
    let finished = false;
    const done = cut => {
      if (finished) return;
      finished = true; clearTimeout(fallback);
      if (cut) anims = [];
      pose();
      if (key === 'seed' && ['grow', 'move', 'sense', 'repro'].includes(sk)) obj.userData.sprout.scale.setScalar(1);
      res[key][sk] = r; arcMat.emissive.set(GLOW[r]);
      if (r === 1) sfx.ok(); else if (r === 2) sfx.beep(0.5); else sfx.tick();
      say(`${s.icon} ${s.name}: ${MARK[r]} ${text}`);
      busy = false; want = [1, 0, 0]; drawSigns(); drawAsk(); drawTable(); refreshBig();
    };
    const fallback = setTimeout(() => done(true), 1000 * list.reduce((a, x) => a + x[0], 0) + 1200);
    arcMat.emissive.set(0x3a7cff); sfx.whoosh(); say(`${s.name} — ажиглаарай`);
    const next = i => { if (finished) return; if (i >= list.length) { done(false); return; } const [sec, f, init] = list[i]; if (init) init(); tween(sec, f, () => next(i + 1)); };
    next(0);
  }

  panel.append(objGrid, h('p', { class: 'muted small' }, 'Шинж шалгах:'), signRow, ask, tableBox);
  drawObjs(); drawSigns(); drawAsk(); drawTable(); refreshBig();
  say('Биет сонгоод 7 шинжийг нь шалгаарай: амьд уу, амьгүй юу?');

  S.onPick(() => (obj ? [obj, arc] : [arc]), () => {
    if (!key) { say('Эхлээд доороос биет сонгоорой.'); return; }
    const c = counts(key);
    say(`${OBJ[key].name}: ${c.n ? `${c.n} шинж шалгасан (✓${c.yes} ◐${c.like} ✗${c.no}).` : 'шинжийг нь шалгаж эхлээрэй.'}`);
  });

  S.onTick(dt => {
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i]; a.t = Math.min(a.d, a.t + dt);
      if (a.step) a.step(a.t / a.d);
      if (a.t >= a.d) { anims.splice(i, 1); if (a.end) a.end(); }
    }
    const now = performance.now() / 1000;
    follow(dt);
    if (!busy && !reduced) { spin += dt * 0.35; turn.rotation.y += (0.1 + 0.4 * Math.sin(spin) - turn.rotation.y) * Math.min(1, dt * 0.9); }   // үзэгдлийн дараа зөөлөн буцна
    if (obj && obj.userData.live && !reduced) obj.userData.live(now);
    if (grass.visible && !reduced) grass.userData.wind.value = now;
    if (obj && obj.userData.flame && !busy) { const f = obj.userData.flame, t = performance.now() / 1000; f.scale.set(1, 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 7), 1); }
  });

  return () => { clearFx(); S.dispose(); release(); };
}

export default {
  id: 'b-1-1',
  chapter: 'Бүлэг 1. Амьд биеийн онцлог шинж, ангилал',
  title: 'Амьд биеийн үндсэн шинж',
  intro: 'Залуу минь, үр амьд уу? Гал томордог, хөдөлдөг — тэгэхээр амьд уу? Өнөөдөр амьд бие ямар шинжтэйг мөрдөгч шиг шалгаж үзье!',
  goals: [
    'Амьд биеийн 7 үндсэн шинжийг нэрлэх: хооллох, амьсгалах, ялгаруулах, өсөх, үржих, хөдлөх, мэдрэх',
    'Шинжүүдээр нь амьд ба амьгүй биетийг ялгах',
    'Амьгүй боловч зарим шинжтэй адилхан биетийг (гал, робот, талст) тайлбарлах',
  ],
  lab: {
    alt: 'Тавцан дээрх туулай, ургамал, загас, үр, чулуу, лаа, робот, давсны талстыг 7 шинжээр шалгаж амьд, амьгүй гэж ангилах 3D загвар',
    hint: 'Биет бүрийн долоон шинжээс дор хаяж нэгийг нь шалгаад «Амьд уу, амьгүй юу?» гэж хариулаарай. ✓ бол тийм, ✗ бол үгүй, ◐ бол зөвхөн адилхан харагдаж байна гэсэн үг. Найман биетийг бүгдийг нь зөв ангилбал од авна.',
    mount,
  },
  concepts: [
    { icon: '🧬', title: 'Амьд бие гэж юу вэ?', text: 'Амьд бие (организм) — **эсээс** тогтсон, амьдралын бүх шинжийг агуулдаг бие: хүн, амьтан, ургамал, мөөг, бичил биетэн.' },
    { icon: '🍽', title: 'Хооллох ба амьсгалах', text: 'Амьд бие **хооллож** энерги, шим тэжээл авна. Ургамал нарны гэрлээр хоолоо өөрөө бүтээдэг. **Махчин ургамал** ч нарны гэрлээр хоолоо бүтээдэг. Азот багатай хөрсөнд ургадаг тул дутагдсан азотоо шавжаас авдаг. **Амьсгалах** үед хоолноос энерги гаргаж авна.' },
    { icon: '💧', title: 'Ялгаруулах', text: 'Биед үүссэн хэрэггүй, хортой бодисоо гадагшлуулахыг **ялгаруулах** гэнэ: хөлс, шээс, ургамлын навчнаас гарах усны уур.' },
    { icon: '📏', title: 'Өсөх ба үржих', text: 'Амьд бие **өсөж хөгжинө**: үр → ургамал, бүжин → туулай. **Үржиж** өөртэйгөө адил үр төл гаргана.' },
    { icon: '👆', title: 'Хөдлөх ба мэдрэх', text: 'Амьтан байрнаасаа хөдөлнө, ургамал навч, цэцгээ гэрэл рүү эргүүлнэ. Амьд бие орчноо **мэдэрч**, цочролд хариу үйлдэл үзүүлнэ.' },
    { icon: '🔥', title: 'Амьгүй ч адилхан', text: 'Гал томордог, робот хөдөлдөг, давсны талст «өсдөг». Гэхдээ тэд **эсгүй**, бүх шинжийг агуулдаггүй тул **амьгүй**.' },
  ],
  facts: [
    { label: 'Сонирхолтой', text: 'Зарим үр олон жил «нойрсоод» ч амьд хэвээр байдаг — ус, дулаан олдмогц соёолно. **2000 орчим жилийн** настай далдуу модны үр соёолсон тохиолдол бий.', note: 'Үр амьгүй мэт харагддаг ч амьд.' },
    { label: 'Хэмжээ', text: 'Хамгийн жижиг амьд бие — нүдэнд үл үзэгдэх **бактери**. Хамгийн том амьтан — **цэнхэр халим** (30 м орчим урт).', note: 'Жижиг, том ялгаагүй — бүгд эсээс тогтдог.' },
    { label: 'Монголд', text: 'Говийн **тэмээ** ус уухгүйгээр олон хоног явж чаддаг — орчиндоо дасан зохицсон амьд бие.', note: 'Дасан зохилдлогын тухай 4-р бүлэгт үзнэ.' },
  ],
  examples: [
    { title: 'Мөөг амьд уу?', steps: [
      '**Өгөгдсөн:** мөөг ялзарсан навчнаас шим тэжээлээ шингээж авдаг, амьсгалдаг, өсдөг, спороор үрждэг.',
      '**Олох:** мөөг амьд уу, амьгүй юу?',
      '**Санаа:** амьд бие эсээс тогтож, амьдралын шинжүүдийг агуулна.',
      '**Бодох:** мөөг хооллодог, амьсгалдаг, өсдөг, үрждэг, эсээс тогтдог — амьд биеийн шинжүүд бий.',
      '**Хариу:** мөөг амьд бие.',
    ] },
    { title: 'Нахиа хэр ургах вэ?', steps: [
      '**Өгөгдсөн:** шошны нахиа 1-р өдөр 2 см байв. Өдөр бүр 3 см ургадаг.',
      '**Олох:** 5-р өдөр хэдэн см болох вэ?',
      '**Санаа:** өдөр бүр 3 см нэмэгдэнэ — өсөх шинж.',
      '**Бодох:** 1-р өдөр 2 см → 2-р 5 → 3-р 8 → 4-р 11 → 5-р 14 см. Эсвэл 2 + 4 × 3 = 14.',
      '**Хариу:** 14 см.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Амьд уу, амьгүй юу?', gen: R => {
        const it = R.pick([['Мод', 'Амьд'], ['Мөөг', 'Амьд'], ['Шоргоолж', 'Амьд'], ['Загас', 'Амьд'], ['Бактери', 'Амьд'], ['Хонь', 'Амьд'], ['Өвс', 'Амьд'], ['Шошны үр', 'Амьд'],
          ['Чулуу', 'Амьгүй'], ['Ус', 'Амьгүй'], ['Гал', 'Амьгүй'], ['Машин', 'Амьгүй'], ['Мөс', 'Амьгүй'], ['Үүл', 'Амьгүй'], ['Тоглоомон робот', 'Амьгүй'], ['Давсны талст', 'Амьгүй']]);
        return { type: 'choice', q: `**${it[0]}** амьд уу, амьгүй юу?`, choices: ['Амьд', 'Амьгүй'], answer: it[1],
          hints: ['Хооллодог, амьсгалдаг, өсдөг, үрждэг үү?', 'Эсээс тогтож, бүх шинжийг агуулдаг бол — амьд.'], solution: [`${it[0]} — ${it[1].toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Шинж биш нь аль вэ?', gen: R => {
        const not = R.pick(['Өнгөтэй байх', 'Хатуу байх', 'Гялалзах', 'Хүнд байх']);
        const yes = R.shuffle(['Хооллох', 'Амьсгалах', 'Ялгаруулах', 'Өсөх', 'Үржих', 'Хөдлөх', 'Мэдрэх']).slice(0, 3);
        return { type: 'choice', q: 'Аль нь амьд биеийн үндсэн шинж **биш** вэ?', choices: [not, ...yes], answer: not,
          hints: ['7 шинжийг сана: хооллох, амьсгалах, ялгаруулах, өсөх, үржих, хөдлөх, мэдрэх.', 'Чулуу ч бас ийм байж болох шинжийг ол.'], solution: [`«${not}» нь амьгүй биетэд ч байдаг — амьд биеийн шинж биш.`] };
      } },
      { key: 'e3', title: 'Аль шинж вэ?', gen: R => {
        const it = R.pick([['Туулай бүжин төрүүлэв.', 'Үржих'], ['Жижиг гөлөг том нохой болов.', 'Өсөх'], ['Загас заламгайгаараа хүчилтөрөгч авна.', 'Амьсгалах'],
          ['Хонь өвс иднэ.', 'Хооллох'], ['Халуун зууханд хүрэхэд гараа шууд татав.', 'Мэдрэх'], ['Хүн хөлсөө гадагшлуулна.', 'Ялгаруулах'], ['Морь давхиж байна.', 'Хөдлөх']]);
        const clash = { 'Мэдрэх': 'Хөдлөх', 'Хөдлөх': 'Мэдрэх' }[it[1]];
        const wrongs = R.shuffle(['Хооллох', 'Амьсгалах', 'Ялгаруулах', 'Өсөх', 'Үржих', 'Хөдлөх', 'Мэдрэх'].filter(x => x !== it[1] && x !== clash)).slice(0, 3);
        return { type: 'choice', q: `«${it[0]}» Энэ амьд биеийн аль шинж вэ?`, choices: [it[1], ...wrongs], answer: it[1],
          hints: ['Юу болж байгааг бод: хоол, агаар, хаягдал, өсөлт, төл, хөдөлгөөн, хариу үйлдэл.', `Хариу: 7 шинжийн нэг.`], solution: [`Энэ бол **${it[1].toLowerCase()}** шинж.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Хэдэн шинж дутуу вэ?', gen: R => {
        const all = ['хооллох', 'амьсгалах', 'ялгаруулах', 'өсөх', 'үржих', 'хөдлөх', 'мэдрэх'], k = R.int(2, 5), seen = R.shuffle(all.slice()).slice(0, k);
        return { type: 'num', unit: 'шинж', answer: 7 - k, q: `Нэг биетийг шалгахад зөвхөн ${seen.join(', ')} шинж ажиглагдав. Амьд биеийн 7 шинжээс хэд нь **ажиглагдсангүй** вэ?`,
          hints: ['Амьд бие 7 үндсэн шинжтэй.', `7 − ${k} = ?`], solution: [`7 − ${k} = ${7 - k} шинж ажиглагдсангүй.`, 'Амьд бие бүх 7 шинжийг агуулдаг. Зарим нь ажиглагдахгүй бол дахин, удаан ажигла — үр шиг «нойрсож» байж болно.'] };
      } },
      { key: 'm2', title: 'Амьгүй ч адилхан', gen: R => {
        const it = R.pick([
          { q: 'Гал томордог, хүчилтөрөгч хэрэглэдэг, утаа гаргадаг. Тэгэхээр гал амьд уу?', a: 'Үгүй — эсгүй, үрждэггүй, мэдэрдэггүй', w: ['Тийм — томордог учраас', 'Тийм — хүчилтөрөгч хэрэглэдэг учраас', 'Тийм — хөдөлдөг учраас'] },
          { q: 'Тоглоомон робот хөдөлж, нүд нь гэрэлтдэг. Амьд уу?', a: 'Үгүй — хооллодоггүй, өсдөггүй, үрждэггүй', w: ['Тийм — хөдөлдөг учраас', 'Тийм — гэрэлтдэг учраас', 'Тийм — батарейтай учраас'] },
          { q: 'Давсны талст уусмалд томордог. Амьд уу?', a: 'Үгүй — эсгүй, хооллодоггүй, амьсгалдаггүй', w: ['Тийм — томордог учраас', 'Тийм — хатуу учраас', 'Тийм — гялалздаг учраас'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Амьд бие БҮХ 7 шинжийг агуулна.', 'Нэг хоёр шинжтэй адилхан нь хангалтгүй.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
      { key: 'm3', title: 'Ургамал ч амьд', gen: R => {
        const it = R.pick([
          { q: 'Махчин ургамал хэрхэн хооллодог вэ?', a: 'Нарны гэрлийг ашиглан хоолоо өөрөө бүтээдэг', why: 'Махчин ургамал ч нарны гэрлийг ашиглан хоолоо бүтээнэ. Азот багатай хөрсөнд ургадаг тул дутагдсан азотоо барьсан шавжаасаа авна.', w: ['Зөвхөн шавжаар хооллодог', 'Огт хооллодоггүй', 'Хөрснөөс бэлэн хоол иддэг'] },
          { q: 'Ургамал хэрхэн хөдөлдөг вэ?', a: 'Навч, цэцэг нь гэрэл рүү аажмаар эргэдэг', w: ['Үндсээрээ алхдаг', 'Огт хөдөлдөггүй', 'Салхиар л хөдөлдөг'] },
          { q: 'Наранцэцэг хэрхэн үрждэг вэ?', a: 'Үрээр', w: ['Өндгөөр', 'Төл төрүүлж', 'Үрждэггүй'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Ургамал ч амьд — бүх шинжтэй, гэхдээ өөрийн арга замаар.', 'Ногоон навч нарны гэрлийг ашигладаг.'], solution: [it.why || `Зөв хариу: ${it.a}.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Нахиа хэр ургах вэ?', gen: R => {
        const a = R.int(1, 6), rate = R.int(2, 4), d = R.int(4, 8);
        return { type: 'num', unit: 'см', answer: a + (d - 1) * rate, q: `Шошны нахиа 1-р өдөр ${a} см байв. Өдөр бүр ${rate} см ургадаг бол ${d}-р өдөр хэдэн см болох вэ?`,
          hints: [`1-р өдрөөс ${d}-р өдөр хүртэл ${d - 1} өдөр өнгөрнө.`, `${a} + ${d - 1} × ${rate} = ?`], solution: [`${a} + ${d - 1} × ${rate} = ${a + (d - 1) * rate} см.`] };
      } },
      { key: 'h2', title: 'Хэдэн бүжин бэ?', gen: R => {
        const n = R.int(4, 8), t = R.int(2, 5);
        return { type: 'num', unit: 'бүжин', answer: n * t, q: `Нэг туулай нэг удаад ${n} бүжин төрүүлдэг гэж үзье. Жилд ${t} удаа төрүүлбэл нэг жилд хэдэн бүжин төрөх вэ?`,
          hints: ['Нэг удаагийн тоог удаагийн тоогоор үржүүл.', `${n} × ${t} = ?`], solution: [`${n} × ${t} = ${n * t} бүжин.`, 'Үржих шинжийн ачаар амьд бие олширдог.'] };
      } },
      { key: 'h3', title: 'Юу дутуу вэ?', gen: R => {
        const it = R.pick([
          { q: 'Гал, робот, давсны талст гурвуулаа амьд биш. Гурвалд нь юу дутуу вэ?', a: 'Эс — тэд эсээс тогтдоггүй', w: ['Өнгө', 'Хөдөлгөөн', 'Хэмжээ'] },
          { q: 'Бүх амьд бие юунаас тогтдог вэ?', a: 'Эсээс', w: ['Чулуунаас', 'Металлаас', 'Зөвхөн уснаас'] },
          { q: 'Үр «нойрсож» байгаа ч яагаад амьд вэ?', a: 'Ус, дулаанд соёолж, өсөж, үрждэг', w: ['Хатуу учраас', 'Бор өнгөтэй учраас', 'Жижиг учраас'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Амьд биеийн хамгийн жижиг бүтэц юу вэ?', 'Амьд бие эсээс тогтож, бүх шинжийг агуулна.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Аль нь **амьд** вэ?', choices: ['Шошны үр', 'Чулуу', 'Тоглоомон робот', 'Давсны талст'], answer: 'Шошны үр', explain: 'Үр амьгүй мэт харагдах ч ус, дулаанд соёолж ургамал болдог.' },
    { type: 'choice', q: 'Аль нь амьд биеийн шинж **биш** вэ?', choices: ['Гялалзах', 'Хооллох', 'Үржих', 'Мэдрэх'], answer: 'Гялалзах', explain: 'Гялалзах нь чулуу, металлд ч байдаг — амьд биеийн шинж биш.' },
    { type: 'choice', q: 'Гал томордог, хөдөлдөг. Гэхдээ яагаад амьд биш вэ?', choices: ['Эсгүй, үрждэггүй, мэдэрдэггүй', 'Халуун учраас', 'Шар өнгөтэй учраас', 'Жижиг учраас'], answer: 'Эсгүй, үрждэггүй, мэдэрдэггүй', explain: 'Амьд бие эсээс тогтож, бүх шинжийг агуулна; гал хэд хэдэн шинжтэй адилхан мэт л харагддаг.' },
    { type: 'choice', q: 'Залуу наранцэцэг нарыг дагаж эргэдэг нь аль шинж вэ?', choices: ['Мэдрэх', 'Үржих', 'Ялгаруулах', 'Хооллох'], answer: 'Мэдрэх', explain: 'Залуу наранцэцэг гэрлийг мэдэрч, нарыг дагаж эргэнэ. Бие гүйцэж цэцэглэсэн наранцэцэг ихэвчлэн зүүн тийш харж тогтоно.' },
    { type: 'num', q: 'Ургамал 4 см байв. Өдөр бүр 2 см ургавал 5 хоногийн дараа хэдэн см болох вэ?', answer: 14, unit: 'см', explain: '4 + 5 × 2 = 14 см.' },
  ],
  summary: [
    'Амьд бие **эсээс** тогтож, амьдралын бүх үндсэн шинжийг агуулна.',
    'Үндсэн 7 шинж: **хооллох, амьсгалах, ялгаруулах, өсөх, үржих, хөдлөх, мэдрэх**.',
    'Ургамал нарны гэрлээр хоолоо өөрөө бүтээж, гэрэл рүү эргэдэг — бас амьд.',
    'Гал, робот, талст зарим шинжтэй **адилхан мэт** ч эсгүй, бүх шинжийг агуулдаггүй — **амьгүй**.',
    'Үр «нойрсож» байгаа ч амьд — ус, дулаанд соёолно.',
  ],
  links: [],
  glossary: [
    ['Амьд бие (организм)', 'Эсээс тогтсон, амьдралын бүх шинжийг агуулдаг бие.'],
    ['Эс', 'Амьд биеийн хамгийн жижиг бүтэц — амьдралын нэгж.'],
    ['Хооллох', 'Энерги, шим тэжээл авах.'],
    ['Амьсгалах', 'Хоолноос энерги гаргаж авахын тулд хүчилтөрөгч хэрэглэх.'],
    ['Ялгаруулах', 'Биеийн хэрэггүй, хортой бодисыг гадагшлуулах.'],
    ['Үржих', 'Өөртэйгөө адил үр төл гаргах.'],
    ['Цочрол', 'Амьд биед нөлөөлөх гадны өөрчлөлт (гэрэл, дулаан, хүрэлт).'],
    ['Соёолох', 'Үр нахиалж ургаж эхлэх.'],
  ],
};
