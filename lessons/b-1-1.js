// Биологи · Бүлэг 1 · Амьд биеийн үндсэн шинж (сурах бичиг, х. 49).
// 3D лаборатори «Амьд уу, амьгүй юу?»: 8 биетийг 7 шинжээр шалгаж (✓ тийм, ◐ адилхан мэт ч биш, ✗ үгүй), амьд / амьгүй гэж ангилна.
// Гал, робот, давсны талст зарим шинжтэй адилхан харагдах ч эсгүй, бүх шинжийг агуулдаггүй; үр амьгүй мэт ч амьд.
import { THREE, makeStage, h, pedestal as podium } from './kit.js';
import { rabbit, sunflower, fish, seed, stone, candle, robot, crystal } from './bio3d.js';

const SIGNS = [
  { k: 'eat', icon: '🍽', name: 'Хооллох' }, { k: 'breathe', icon: '💨', name: 'Амьсгалах' }, { k: 'excrete', icon: '💧', name: 'Ялгаруулах' },
  { k: 'grow', icon: '📏', name: 'Өсөх' }, { k: 'repro', icon: '🐣', name: 'Үржих' }, { k: 'move', icon: '🏃', name: 'Хөдлөх' }, { k: 'sense', icon: '👆', name: 'Мэдрэх' },
];
const MARK = ['✗', '✓', '◐'];
const OBJ = {
  rabbit: { name: 'Туулай', alive: true, build: rabbit, dot: '#ece7df', res: {
    eat: [1, 'Өвс, лууван иднэ.'], breathe: [1, 'Уушгиараа агаар амьсгална.'], excrete: [1, 'Биеийн хаягдлаа гадагшлуулна.'],
    grow: [1, 'Жижиг бөжгөөс том туулай болж өснө.'], repro: [1, 'Бөжгөө төрүүлж үржинэ.'], move: [1, 'Харайж, гүйнэ.'], sense: [1, 'Хүрэхэд цочиж үсэрнэ.'] } },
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
const GLOW = [0xff6b6b, 0x4ee38a, 0xffc83d];        // ✗, ✓, ◐ — сканнерын гэрэл

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const S = makeStage(stage, { pos: [0.95, 1.3, 2.55], target: [0.1, 0.42, 0], minDist: 1.3, maxDist: 6, bg: 0x0b1a24, fov: 40 });
  const { scene } = S;
  scene.fog = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const floor = podium(2.2);
  floor.position.y = -0.03; scene.add(floor);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.08, 40), new THREE.MeshStandardMaterial({ color: 0x2a6f5a, roughness: 0.5 }));
  pedestal.position.y = 0.04; scene.add(pedestal);
  const arcMat = new THREE.MeshStandardMaterial({ color: 0x9fe8c8, emissive: 0x1a5c44, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.4 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.022, 12, 72, Math.PI), arcMat); arc.position.y = 0.08; scene.add(arc);
  const turn = new THREE.Group(); turn.position.y = 0.08; scene.add(turn);

  // ── төлөв ──
  let key = null, obj = null, busy = false, spin = 0;
  const res = {}, sorted = {};
  ORDER.forEach(k => { res[k] = {}; });
  let anims = [], fx = [];
  const tween = (sec, step, end) => anims.push({ t: 0, d: reduced ? Math.min(sec, 0.25) : sec, step, end });
  const temp = m => { scene.add(m); fx.push(m); return m; };
  const clearFx = () => { for (const m of fx) { scene.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } fx = []; };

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
    if (obj) { turn.remove(obj); obj.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    key = k; obj = OBJ[k].build(); turn.add(obj);
    arcMat.emissive.set(0x1a5c44);
    sfx.pop();
    say(`${OBJ[k].name} тавцан дээр ирлээ. Доорх 7 шинжийг нэг нэгээр нь шалгаарай.`);
    drawObjs(); drawSigns(); drawAsk(); drawTable(); refreshBig();
  }

  // ── шинж бүрийн хөдөлгөөн ──
  const ball = (r, color, op = 1) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshStandardMaterial({ color, transparent: op < 1, opacity: op, roughness: 0.4 }));
  function test(sk) {
    if (!key || busy) return;
    busy = true; drawSigns();
    // Тайз харагдахгүй үед (утсанд товч дарахад хуудас гүйнэ) хөдөлгөөн зогсдог — дүнг 3 секундын дараа заавал гаргана.
    let finished = false, finishSun;
    const o = OBJ[key], [r, text] = o.res[sk], s = SIGNS.find(x => x.k === sk), done = () => {
      if (finished) return;
      finished = true; clearTimeout(fallback);
      if (finishSun) finishSun();
      res[key][sk] = r; arcMat.emissive.set(GLOW[r]);
      if (r === 1) sfx.ok(); else if (r === 2) sfx.beep(0.5); else sfx.tick();
      say(`${s.icon} ${s.name}: ${MARK[r]} ${text}`);
      busy = false; drawSigns(); drawAsk(); drawTable(); refreshBig();
    };
    const fallback = setTimeout(done, 3000);
    arcMat.emissive.set(0x3a7cff); sfx.whoosh();
    const ud = obj.userData;
    if (key === 'sun' && (sk === 'move' || sk === 'sense')) {
      // Дэлбээлсэн цэцгийг түр нууж, нарыг дагаж буй залуу нахиаг харуулна.
      const bud = temp(ball(0.09, 0x7ba833)), sun = temp(ball(0.08, 0xffcd42));
      ud.head.visible = false;
      finishSun = () => { bud.visible = sun.visible = false; ud.head.visible = true; };
      tween(1.6, k => {
        sun.position.set(k * 1.4 - 0.7, 1 + 0.28 * Math.sin(k * Math.PI), 0);
        bud.position.set((k - 0.5) * 0.12, 0.76, 0);
      }, done);
    } else if (sk === 'eat') {
      const food = temp(key === 'rabbit' ? new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0xff8a1f })) : ball(0.04, 0x5cc46a));
      if (key === 'rabbit') food.rotation.x = Math.PI;   // лууван үзүүрээрээ доош
      food.position.set(0.05, 1.2, 0.15);
      tween(0.6, k => { food.position.y = 1.2 - 0.62 * k; }, () => {
        if (r === 1) tween(0.35, k => { food.scale.setScalar(1 - k); obj.scale.setScalar(1 + 0.06 * Math.sin(k * Math.PI)); }, done);
        else tween(0.45, k => { food.position.x = 0.05 + 0.5 * k; food.position.y = 0.58 - 0.48 * k * k; if (r === 2 && ud.flame) ud.flame.scale.setScalar(1 + 0.6 * Math.sin(k * Math.PI)); }, done);
      });
    } else if (sk === 'breathe' || sk === 'excrete') {
      if (r === 0) { tween(0.7, () => {}, done); return; }
      const smoke = r === 2, up = sk === 'breathe' || smoke, list = [];
      for (let i = 0; i < 6; i++) {
        const b = temp(ball(smoke ? 0.045 : sk === 'breathe' ? 0.03 : 0.025, smoke ? 0x9aa3ad : sk === 'breathe' ? 0xbfe9ff : 0x5aa7ff, smoke ? 0.55 : 0.75));
        b.position.set((Math.random() - 0.5) * 0.2, up ? 0.55 : 0.2, 0.1 + (Math.random() - 0.5) * 0.15); b.userData.d = i * 0.12; list.push(b);
      }
      tween(1.3, k => { for (const b of list) { const t = Math.max(0, k * 1.3 - b.userData.d); if (up) b.position.y += 0.012; else { b.position.x += (b.position.x > 0 ? 1 : -1) * 0.006; b.position.y = Math.max(0.1, b.position.y - 0.004); } b.material.opacity = Math.max(0, (smoke ? 0.55 : 0.75) * (1 - t)); } if (sk === 'breathe' && r === 1) obj.scale.setScalar(1 + 0.04 * Math.sin(k * Math.PI * 4)); }, done);
    } else if (sk === 'grow') {
      if (key === 'seed' && ud.sprout) tween(1.2, k => { ud.sprout.scale.setScalar(Math.max(0.001, k)); }, done);
      else if (r === 1) tween(1.1, k => { obj.scale.setScalar(1 + 0.3 * Math.sin(k * Math.PI)); }, done);
      else if (r === 2) tween(1.1, k => { if (ud.flame) ud.flame.scale.setScalar(1 + 0.8 * Math.sin(k * Math.PI)); else obj.scale.setScalar(1 + 0.2 * Math.sin(k * Math.PI)); }, done);
      else tween(0.8, () => {}, done);
    } else if (sk === 'repro') {
      if (r !== 1) { tween(0.8, () => {}, done); return; }
      const baby = temp(OBJ[key].build()); baby.position.set(0.62, 0.0, 0.25); baby.scale.setScalar(0.001);
      if (key === 'seed' && baby.userData.sprout) baby.userData.sprout.scale.setScalar(1);
      tween(1.0, k => { baby.scale.setScalar(0.42 * k); }, () => { done(); setTimeout(() => { if (fx.includes(baby)) tween(0.4, k => { baby.scale.setScalar(0.42 * (1 - k) + 0.001); }); }, 1400); });
    } else if (sk === 'move') {
      if (r === 0) { tween(0.8, () => {}, done); return; }
      if (key === 'rabbit') tween(1.0, k => { obj.position.y = 0.25 * Math.abs(Math.sin(k * Math.PI * 2)); }, () => { obj.position.y = 0; done(); });
      else if (key === 'fish') tween(1.2, k => { ud.fish.position.x = 0.13 * Math.sin(k * Math.PI * 2); ud.fish.rotation.y = -0.5 + 0.6 * Math.cos(k * Math.PI * 2); }, done);
      else if (key === 'seed') tween(1.0, k => { ud.sprout.scale.setScalar(Math.max(ud.sprout.scale.x, k)); }, done);
      else if (key === 'robot') tween(1.4, k => { obj.position.z = 0.22 * Math.sin(k * Math.PI); obj.rotation.z = 0.05 * Math.sin(k * Math.PI * 8); if (ud.key) ud.key.rotation.z = k * 12; }, () => { obj.rotation.z = 0; done(); });
      else if (ud.flame) tween(1.2, k => { ud.flame.scale.set(1 + 0.2 * Math.sin(k * 40), 1 + 0.4 * Math.sin(k * 23), 1); ud.flame.position.x = 0.02 * Math.sin(k * 30); }, () => { ud.flame.scale.set(1, 1, 1); ud.flame.position.x = 0; done(); });
      else tween(0.8, () => {}, done);
    } else if (sk === 'sense') {
      const finger = temp(new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 6, 12), new THREE.MeshStandardMaterial({ color: 0xffc9a8, roughness: 0.7 })));
      finger.rotation.z = Math.PI / 2; finger.position.set(0.9, 0.4, 0.15);
      tween(0.5, k => { finger.position.x = 0.9 - 0.52 * k; }, () => {
        if (r === 1) {
          if (key === 'rabbit') tween(0.5, k => { obj.position.x = -0.25 * Math.sin(k * Math.PI / 2); obj.position.y = 0.2 * Math.sin(k * Math.PI); }, () => tween(0.4, k => { obj.position.x = -0.25 * (1 - k); }, done));
          else if (key === 'fish') tween(0.6, k => { ud.fish.position.x = -0.15 * Math.sin(k * Math.PI); }, done);
          else tween(0.8, k => { if (ud.sprout) ud.sprout.scale.setScalar(Math.max(ud.sprout.scale.x, 0.4 + 0.6 * k)); }, done);
        } else tween(0.7, () => {}, done);
        sfx.click();
      });
    }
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
    if (!busy && !reduced) { spin += dt * 0.35; turn.rotation.y = 0.35 * Math.sin(spin); }
    if (obj && obj.userData.flame && !busy) { const f = obj.userData.flame, t = performance.now() / 1000; f.scale.set(1, 1 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 7), 1); }
  });

  return () => { clearFx(); S.dispose(); };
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
    { icon: '📏', title: 'Өсөх ба үржих', text: 'Амьд бие **өсөж хөгжинө**: үр → ургамал, бөжиг → туулай. **Үржиж** өөртэйгөө адил үр төл гаргана.' },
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
        const it = R.pick([['Туулай бөжгөө төрүүлэв.', 'Үржих'], ['Жижиг гөлөг том нохой болов.', 'Өсөх'], ['Загас заламгайгаараа хүчилтөрөгч авна.', 'Амьсгалах'],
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
      { key: 'h2', title: 'Бөжгийн тоо', gen: R => {
        const n = R.int(4, 8), t = R.int(2, 5);
        return { type: 'num', unit: 'бөжиг', answer: n * t, q: `Нэг туулай нэг удаад ${n} бөжиг гаргадаг гэж үзье. Жилд ${t} удаа төрүүлбэл нэг жилд хэдэн бөжигтэй болох вэ?`,
          hints: ['Нэг удаагийн тоог удаагийн тоогоор үржүүл.', `${n} × ${t} = ?`], solution: [`${n} × ${t} = ${n * t} бөжиг.`, 'Үржих шинжийн ачаар амьд бие олширдог.'] };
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
