// Физик · Бүлэг 2 · 3. Үрэлт ба хөдөлгөөн (сурах бичиг, х. 28).
// 3D лаборатори: 4 гадаргуу дээр хайрцгийг динамометрээр татах / түлхэж гулсуулах.
// Тоонууд 6-р ангид тохирсон загвар: g ≈ 10 Н/кг, үрэлт = коэффициент × жин.
import { THREE, makeStage, h, slider, button, canvasTexture, slate } from './kit.js';

const G = 10;
const X0 = -3.3, XEND = 3.75;    // хайрцгийн эхлэх ба хамгийн хол байрлал, м
const PUSH_V = 2;                // түлхэлтийн эхний хурд, м/с
const SURF = {
  ice:    { name: 'Мөс',        us: 0.10, uk: 0.03, dot: '#bfe9ff', rough: 0.1 },
  wood:   { name: 'Мод',        us: 0.50, uk: 0.30, dot: '#c08550', rough: 0.7 },
  carpet: { name: 'Хивс',       us: 0.70, uk: 0.50, dot: '#c0394b', rough: 1 },
  sand:   { name: 'Элсэн цаас', us: 0.90, uk: 0.70, dot: '#d8bf86', rough: 1 },
};
const ORDER = ['ice', 'wood', 'carpet', 'sand'];

function prng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Гадаргуу бүрийн хээ (зураг татахгүй, кодоор зурна)
function surfaceMap(kind) {
  const r = prng(kind.length * 977 + 13);
  return canvasTexture(512, 128, (g, w, hh) => {
    if (kind === 'ice') {
      g.fillStyle = '#cfeeff'; g.fillRect(0, 0, w, hh);
      for (let i = 0; i < 46; i++) {
        g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; g.lineWidth = 1 + r() * 2;
        const x = r() * w, y = r() * hh;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + r() * 90, y + (r() - 0.5) * 22); g.stroke();
      }
    } else if (kind === 'wood') {
      g.fillStyle = '#b97a45'; g.fillRect(0, 0, w, hh);
      for (let i = 0; i < 90; i++) {
        g.strokeStyle = `rgba(90,50,20,${0.12 + r() * 0.25})`; g.lineWidth = 1;
        const y = r() * hh;
        g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 8, w * 0.6, y + (r() - 0.5) * 8, w, y); g.stroke();
      }
      g.fillStyle = 'rgba(60,30,10,.45)';
      for (let y = 0; y < hh; y += 32) g.fillRect(0, y, w, 2);
      for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, hh);
    } else if (kind === 'carpet') {
      g.fillStyle = '#a8303f'; g.fillRect(0, 0, w, hh);
      for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.14)'; g.fillRect(r() * w, r() * hh, 2, 2); }
      g.strokeStyle = 'rgba(255,210,120,.55)'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, hh - 12);
    } else {
      g.fillStyle = '#d6bb80'; g.fillRect(0, 0, w, hh);
      for (let i = 0; i < 7000; i++) {
        const c = r();
        g.fillStyle = c < 0.4 ? 'rgba(80,60,30,.5)' : c < 0.7 ? 'rgba(255,240,200,.5)' : 'rgba(40,30,20,.35)';
        g.fillRect(r() * w, r() * hh, 1 + r() * 2, 1 + r() * 2);
      }
    }
  });
}

function crateMap() {
  return canvasTexture(256, 256, (g, w, hh) => {
    g.fillStyle = '#c99a5b'; g.fillRect(0, 0, w, hh);
    g.fillStyle = 'rgba(90,55,20,.35)';
    for (let y = 0; y < hh; y += 64) g.fillRect(0, y, w, 3);
    g.strokeStyle = '#7a4c1e'; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, hh - 18);
    g.beginPath(); g.moveTo(14, 14); g.lineTo(w - 14, hh - 14); g.stroke();
  });
}

function mount({ stage, overlay, panel, completeLab, fmt, sfx, scraper }) {
  const scr = scraper();   // гулсах чимээ
  // гадаргуу бүрийн чимээ: давтамж, Q, хүч (мөс исгэрнэ, элсэн цаас хоржигноно)
  const SND = { ice: [5200, 0.5, 0.35], wood: [900, 1.2, 0.9], carpet: [420, 0.7, 0.6], sand: [2600, 0.4, 1] };
  let wasMoving = false, lastV = 0;
  const S = makeStage(stage, { pos: [X0 * 0.75 + 0.3, 2.3, 4.6], target: [X0 * 0.75, 0.35, 0], minDist: 2.5, maxDist: 11 });
  const { scene } = S;

  // ── зам (гадаргуу) ──
  const maps = Object.fromEntries(ORDER.map(k => [k, surfaceMap(k)]));
  ORDER.forEach(k => maps[k].repeat.set(2.1, 1));
  const topMat = new THREE.MeshStandardMaterial({ map: maps.wood, roughness: 0.7, metalness: 0 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x2a3366, roughness: 0.9 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.14, 1.6), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
  slab.position.set(0.2, -0.07, 0);
  scene.add(slab);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), slate(40, '#141c3d'));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.15;
  scene.add(ground);
  const grid = new THREE.GridHelper(40, 40, 0x24306a, 0x1a2350);
  grid.position.y = -0.149;
  scene.add(grid);
  // метр тутмын зураас (эхлэлийн шугам шар)
  for (let k = 0; k <= 7; k++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(k === 0 ? 0.04 : 0.025, 0.012, k === 0 ? 1.6 : 0.16),
      new THREE.MeshBasicMaterial({ color: k === 0 ? 0xffd166 : 0xffffff }));
    t.position.set(X0 + k, 0.006, k === 0 ? 0 : 0.72);
    scene.add(t);
  }

  // ── хайрцаг + ачаа ──
  const box = new THREE.Group();
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.6), new THREE.MeshStandardMaterial({ map: crateMap(), roughness: 0.8 }));
  crate.position.y = 0.25;
  box.add(crate);
  const disks = [];
  const diskMat = new THREE.MeshStandardMaterial({ color: 0x3a4152, roughness: 0.4, metalness: 0.7 });
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 28), diskMat);
    d.position.y = 0.5 + 0.045 + i * 0.088;
    box.add(d); disks.push(d);
  }
  // динамометр: олс, их бие, пүрш, бариул
  const meter = new THREE.Group();
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 8), new THREE.MeshStandardMaterial({ color: 0xe8e2d0 }));
  rope.rotation.z = Math.PI / 2; rope.position.set(0.51, 0.25, 0);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0xdfe6f5, transparent: true, opacity: 0.55, roughness: 0.2 }));
  body.rotation.z = Math.PI / 2; body.position.set(0.92, 0.25, 0);
  const coilPts = [];
  for (let i = 0; i <= 200; i++) { const t = i / 200, a = t * Math.PI * 2 * 9; coilPts.push(new THREE.Vector3(t * 0.42, Math.cos(a) * 0.045, Math.sin(a) * 0.045)); }
  const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 300, 0.008, 6), new THREE.MeshStandardMaterial({ color: 0xffb347, metalness: 0.6, roughness: 0.3 }));
  coil.position.set(0.71, 0.25, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 24), new THREE.MeshStandardMaterial({ color: 0xffb347, metalness: 0.6, roughness: 0.3 }));
  ring.rotation.y = Math.PI / 2;
  meter.add(rope, body, coil, ring);
  box.add(meter);
  scene.add(box);

  // ── сумнууд ──
  const pullArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0xff8a1f, 0.22, 0.14);
  const fricArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xff4d5a, 0.22, 0.14);
  scene.add(pullArrow, fricArrow);

  // ── төлөв ──
  let mode = 'pull', surf = 'wood', m = 2, F = 0;
  let x = X0, v = 0, moving = false, f = 0, atEnd = false, pushX = X0, pushed = false;
  const found = {};   // татах: `${гадаргуу}-${масс}` → хөдөлгөхөд хэрэгтэй хүч
  const slid = {};    // түлхэх: гадаргуу ба масс → гулссан зай
  const trials = new Set();   // Таамагласны дараа хэмжсэн гадаргуу, массын хосууд.
  let guess = '', conclusion = '';
  let holdUntil = 0, holdMsg = '';   // түр харуулах мэдэгдэл
  const flash = (msg, ms = 2600) => { holdMsg = msg; holdUntil = performance.now() + ms; };

  function setSurface(k) {
    surf = k;
    topMat.map = maps[k]; topMat.roughness = k === 'ice' ? 0.06 : SURF[k].rough; topMat.metalness = k === 'ice' ? 0.1 : 0;
    topMat.needsUpdate = true;
    reset();
  }
  function reset() {
    x = X0; v = 0; moving = false; f = 0; atEnd = false; pushX = X0; pushed = false;
    if (mode === 'pull') { F = 0; forceS.set(0); }
    disks.forEach((d, i) => { d.visible = i < m - 1; });
    meter.visible = mode === 'pull';
    holdUntil = 0;
    paint(true);
    drawTable();
  }

  function stepPull(dt) {
    const fs = SURF[surf].us * m * G, fk = SURF[surf].uk * m * G;
    if (!moving) {
      if (F >= fs - 1e-9 && F > 0 && !atEnd) {
        moving = true;
        const key = `${surf}-${m}`;
        // Гулсуурыг хурдан чирсэн ч жинхэнэ босгыг бичнэ.
        found[key] = Math.round(fs);
        if (guess) trials.add(key);
        drawTable();
        flash(`🚀 Хөдөлж эхэллээ! ${SURF[surf].name} дээр ${m} кг хайрцгийг ${Math.round(fs)} Н хүч хөдөлгөдөг.`);
        sfx.pop();
      } else { f = F; v = 0; return; }
    }
    f = fk;
    v += ((F - fk) / m) * dt;
    if (v <= 0) { v = 0; if (F < fs) { moving = false; f = F; return; } }
    x += v * dt;
    if (x >= XEND) { x = XEND; v = 0; moving = false; atEnd = true; f = Math.min(F, fs); }
  }
  function stepPush(dt) {
    if (!moving) { f = 0; return; }
    const fk = SURF[surf].uk * m * G;
    f = fk;
    v -= (fk / m) * dt;
    if (v <= 0) { v = 0; moving = false; f = 0; slid[`${surf}-${m}`] = x - pushX; drawTable(); return; }
    x += v * dt;
    if (x >= XEND) { x = XEND; v = 0; moving = false; atEnd = true; f = 0; slid[`${surf}-${m}`] = x - pushX; drawTable(); }
  }

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small'), h('b'));
  overlay.append(chip, big);

  const modeTabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Туршилтын горим' });
  const surfRow = h('div', { class: 'surf-row', role: 'group', 'aria-label': 'Гадаргуу' });
  const massS = slider({ label: 'Хайрцгийн масс', min: 1, max: 5, step: 1, value: m, unit: 'кг', onInput: val => { m = val; reset(); } });
  const forceS = slider({ label: 'Татах хүч', min: 0, max: 50, step: 1, value: 0, unit: 'Н', onInput: val => { F = val; holdUntil = 0; sfx.tick(); } });
  const pushBtn = button('👋 Түлхэх', () => { if (moving) return; if (pushed || atEnd) { x = X0; atEnd = false; } pushX = x; v = PUSH_V; moving = true; pushed = true; sfx.whoosh(); }, 'btn primary');
  const resetBtn = button('↺ Эхнээс', reset, 'btn ghost');
  const stats = h('div', { class: 'stats' });
  const tableBox = h('div', { class: 'disc' });

  const challenge = h('div', { class: 'classify', 'aria-live': 'polite' });
  function drawChallenge() {
    challenge.hidden = mode !== 'pull';
    if (challenge.hidden) return;
    if (conclusion) {
      challenge.replaceChildren(h('p', { class: 'good-line' }, conclusion));
      return;
    }
    const choices = choose => h('div', { class: 'classify-row' },
      ...['Мөсөн дээр', 'Модон дээр', 'Адилхан'].map(t => button(t, () => choose(t), 'choice')));
    if (!guess) {
      challenge.replaceChildren(
        h('p', { class: 'classify-q' }, 'Таамаглаарай. Аль гадаргуу дээр хайрцгийг хөдөлгөхөд илүү их хүч хэрэгтэй бол?'),
        choices(t => { guess = t; drawChallenge(); }));
      return;
    }
    const ice = `ice-${m}`, wood = `wood-${m}`;
    const pending = [ice, wood].filter(k => !trials.has(k));
    if (pending.length) {
      const where = pending.length === 2 ? 'мөс, модон дээр тус тус' : pending[0] === ice ? 'мөсөн дээр' : 'модон дээр';
      challenge.replaceChildren(h('p', { class: 'classify-q' }, `Чи «${guess}» гэж таамаглалаа. ${m} кг хайрцгийг ${where} хөдөлтөл нь татаарай.`));
      return;
    }
    const data = `${m} кг хайрцаг мөсөн дээр ${found[ice]} Н, модон дээр ${found[wood]} Н хүчээр хөдөлж эхэллээ.`;
    const feedback = h('p', { class: 'bad-line' });
    challenge.replaceChildren(
      h('p', { class: 'classify-q' }, `${data} Аль гадаргуу дээр илүү их хүч хэрэгтэй байв?`),
      choices(t => {
        if (t !== 'Модон дээр') {
          feedback.textContent = 'Хэмжсэн хоёр тоогоо харьцуулаад ихийг нь сонгоорой.';
          sfx.bad();
          return;
        }
        conclusion = `✓ ${data} Модон дээр үрэлт их тул илүү хүч хэрэгтэй.`;
        drawChallenge();
        completeLab();
      }), feedback);
  }

  function drawTabs() {
    modeTabs.replaceChildren(...[['pull', 'Татах', 'динамометрээр'], ['push', 'Түлхэх', 'гулсуулах']].map(([k, t, sub]) =>
      h('button', { class: 'seg' + (mode === k ? ' on' : ''), role: 'tab', 'aria-selected': String(mode === k), type: 'button', onclick: () => { mode = k; drawTabs(); layout(); reset(); } }, t, h('small', null, sub))));
  }
  function drawSurf() {
    surfRow.replaceChildren(...ORDER.map(k => h('button', { class: 'surf' + (surf === k ? ' on' : ''), type: 'button', 'aria-pressed': String(surf === k), onclick: () => { setSurface(k); drawSurf(); } },
      h('i', { style: `background:${SURF[k].dot}` }), SURF[k].name)));
  }
  function layout() {
    forceS.hidden = mode !== 'pull';
    pushBtn.style.display = mode === 'push' ? '' : 'none';
  }
  function drawTable() {
    const pull = mode === 'pull';
    const rows = ORDER.map(k => {
      const val = pull ? found[`${k}-${m}`] : slid[`${k}-${m}`];
      return h('tr', { class: surf === k ? 'on' : null }, h('td', null, h('i', { style: `background:${SURF[k].dot}` }), SURF[k].name),
        h('td', null, val == null ? '?' : pull ? `${val} Н` : `${fmt(val, 1)} м`));
    });
    const done = ORDER.every(k => (pull ? found[`${k}-${m}`] : slid[`${k}-${m}`]) != null);
    drawChallenge();
    tableBox.replaceChildren(
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Гадаргуу'), h('th', null, pull ? `Хөдөлгөхөд хэрэгтэй хүч (${m} кг)` : `Гулссан зай (${m} кг)`))), h('tbody', null, ...rows)),
      h('p', { class: 'disc-note' }, done
        ? (pull ? '🎉 Олчихлоо! Барзгар гадаргуу дээр хөдөлгөхөд илүү их хүч хэрэгтэй байна.' : '🎉 Олчихлоо! Мөсөн дээр хамгийн хол, элсэн цаасан дээр хамгийн ойр гулслаа.')
        : (pull ? 'Хүчийг 1 Н-оор нэмж, хайрцаг хөдөлж эхлэх мөчийг ол. Дараа нь гадаргуугаа солиорой.' : 'Гадаргуу бүр дээр түлхээд хэр хол гулсахыг харьцуул.')));
  }

  let lastChip = '', lastStats = '';
  function paint(force) {
    // хайрцаг, сумнууд
    box.position.x = x;
    const scaleK = 1 + F / 45;
    coil.scale.x = scaleK;
    ring.position.set(0.71 + 0.42 * scaleK + 0.07, 0.25, 0);
    body.position.x = 0.71 + (0.42 * scaleK) / 2;
    body.scale.y = scaleK;
    const ext = 0.71 + 0.42 * scaleK + 0.16;
    pullArrow.visible = mode === 'pull' && F > 0;
    if (pullArrow.visible) { pullArrow.position.set(x + ext, 0.25, 0); pullArrow.setLength(Math.min(2.6, 0.25 + F * 0.045), 0.2, 0.14); }
    fricArrow.visible = f > 0.05;
    if (fricArrow.visible) { fricArrow.position.set(x - 0.36, 0.07, 0.31); fricArrow.setLength(Math.min(2.6, 0.25 + f * 0.045), 0.2, 0.14); }

    // бичвэр
    const fk = SURF[surf].uk * m * G;
    let msg;
    if (mode === 'pull') {
      if (atEnd) msg = 'Замын төгсгөлд хүрлээ. «↺ Эхнээс» дараарай.';
      else if (!moving && F === 0) msg = 'Хайрцаг зогсож байна. Татах хүчээ аажмаар нэмээрэй.';
      else if (!moving) msg = `Хөдлөхгүй байна: үрэлт ${F} Н нь татах хүчтэй тэнцэж байна.`;
      else if (Math.abs(F - fk) < 1e-9) msg = 'Жигд хөдөлж байна. Татах хүч үрэлтийн хүчтэй тэнцүү байна.';
      else if (F > fk) msg = 'Татах хүч үрэлтээс их тул хурдалж байна.';
      else msg = 'Удааширч байна. Үрэлтийн хүч татах хүчээс их байна.';
    } else {
      if (moving) msg = `Гулсаж байна… үрэлт хурдыг багасгаж байна (${fmt(v, 1)} м/с).`;
      else if (pushed) msg = `Зогслоо: ${fmt(x - pushX, 1)} м гулслаа. Өөр гадаргууг туршаарай.`;
      else msg = `«Түлхэх» дарахад хайрцаг ${PUSH_V} м/с хурдтай гулсаж эхэлнэ.`;
    }
    if (performance.now() < holdUntil) msg = holdMsg;
    if (force || msg !== lastChip) { chip.textContent = msg; lastChip = msg; }
    big.firstChild.textContent = mode === 'pull' ? 'Динамометр' : 'Гулссан зай';
    big.lastChild.textContent = mode === 'pull' ? `${F} Н` : `${fmt(Math.max(0, x - pushX), 1)} м`;
    const st = `${mode}|${F}|${f.toFixed(1)}|${v.toFixed(1)}|${moving}|${m}|${surf}`;
    if (force || st !== lastStats) {
      lastStats = st;
      const fr = f > 0.05 ? (Math.abs(f - Math.round(f)) < 0.05 ? `${Math.round(f)} Н` : `${fmt(f, 1)} Н`) : '0 Н';
      stats.replaceChildren(
        statBox(mode === 'pull' ? 'Татах хүч' : 'Хурд', mode === 'pull' ? `${F} Н` : `${fmt(v, 1)} м/с`, 'pull'),
        statBox('Үрэлтийн хүч', fr, 'fric'),
        statBox('Жин', `≈ ${m * G} Н`, ''));
    }
  }
  const statBox = (l, val, cls) => h('div', { class: 'stat-box ' + cls }, h('span', null, l), h('b', null, val));

  drawTabs(); drawSurf(); layout();
  panel.append(modeTabs, challenge, surfRow, h('div', { class: 'ctl-grid' }, massS, forceS), h('div', { class: 'row' }, pushBtn, resetBtn), stats, tableBox);
  setSurface('wood');

  S.onPick(() => [crate, slab], hit => {
    flash(hit.object === crate
      ? `Хайрцаг: ${m} кг, жин нь ойролцоогоор ${m * G} Н. Хүнд байх тусам үрэлт их.`
      : `${SURF[surf].name}: ${SURF[surf].us < 0.3 ? 'гөлгөр — үрэлт бага.' : 'барзгар — үрэлт их.'}`);
  });

  S.onTick(dt => {
    const n = 8, hdt = dt / n;
    for (let i = 0; i < n; i++) (mode === 'pull' ? stepPull : stepPush)(hdt);
    S.follow(x * 0.75, dt);
    paint();
    // чимээ: хурд ба гадаргуунаас хамаарна; зогсоход «түг»
    const [fq, qq, k] = SND[surf];
    if (moving && v > 0.02) scr.set(Math.min(0.22, (0.05 + v * 0.07) * k), fq, qq); else scr.set(0, fq, qq);
    if (wasMoving && !moving) { if (lastV > 0.6) sfx.thud(); else sfx.tick(); }   // мөргөвөл «түг», аажим зогсвол «тик»
    wasMoving = moving; lastV = v;
  });

  return () => { scr.stop(); S.dispose(); };
}

export default {
  id: 'f-2-3',
  chapter: 'Бүлэг 2. Хүч ба харилцан үйлчлэл',
  title: 'Үрэлт ба хөдөлгөөн',
  intro: 'Залуу минь, өнөөдөр яагаад мөсөн дээр хальтирдаг, хүнд хайрцаг яагаад шууд хөдөлдөггүйг хамт олж мэдье!',
  goals: [
    'Үрэлтийн хүч гэж юу болох, ямар чиглэлтэйг тайлбарлах',
    'Үрэлт гадаргуу ба жингээс хэрхэн хамаардгийг туршилтаар олох',
    'Динамометрээр үрэлтийн хүчийг хэмжиж, өдөр тутмын жишээнд хэрэглэх',
  ],
  lab: {
    alt: 'Өөр өөр гадаргуу дээр динамометрээр татах, түлхэх хайрцгийн 3D загвар',
    hint: '**Татах** горимд эхлээд таамаглаарай. Хайрцгийн массыг өөрчлөлгүй мөсөн дээр, дараа нь модон дээр татаарай. Хүчээ 1 Н-оор нэмж үзээрэй. Таамаг зөрсөн ч хэмжилтээсээ зөв дүгнэлт хийвэл од авна!',
    mount,
  },
  concepts: [
    { icon: '🤝', title: 'Үрэлт гэж юу вэ?', text: 'Нэг гадаргуу нөгөө дээгүүрээ гулсахад (эсвэл гулсах гэж байхад) саад болох хүчийг **үрэлтийн хүч** гэнэ. Нэгж нь **ньютон (Н)**.' },
    { icon: '↔️', title: 'Гулсалтын эсрэг чиглэнэ', text: 'Үрэлт **гулсалтын эсрэг** чиглэнэ. Хайрцгийг шалан дээгүүр баруун тийш чирвэл хайрцагт үйлчлэх үрэлт зүүн тийш чиглэнэ.' },
    { icon: '🪨', title: 'Барзгар ба хүнд', text: 'Гадаргуу **барзгар** байх тусам, биет **хүнд** байх тусам үрэлт их. Мөсөн дээр бага, элсэн цаасан дээр их.' },
    { icon: '🧱', title: 'Хөдлөхөөс өмнө', text: 'Хайрцгийг сул түлхэхэд хөдлөхгүй: үрэлт таны хүчтэй яг **тэнцүү** хэмжээгээр эсэргүүцнэ. Хүч хангалттай их болоход л хөдөлнө.' },
    { icon: '⚖️', title: 'Ашигтай ба хортой', text: '**Ашигтай:** алхах, тоормослох, харандаагаар бичих. **Хортой:** машины эд анги элэгдэх, халах. Тос, дугуй үрэлтийг багасгана; элс, барзгар ул ихэсгэнэ.' },
  ],
  facts: [
    { label: 'Санаж ав', text: 'Биет **хөдлөхгүй** эсвэл **жигд** хөдөлж байвал: **татах хүч = үрэлтийн хүч**.', note: 'Тиймээс динамометрээр жигд татаж үрэлтийг хэмждэг.' },
    { label: 'Сонирхолтой', text: '**Өнхрөх** үрэлт гулсах үрэлтээс хамаагүй бага — тиймээс хүнд ачааг дугуйтай тэргээр зөөдөг.', note: 'Өвөл мөстэй замд элс цацдаг нь үрэлтийг ихэсгэж, хүн, машин хальтрахаас сэргийлдэг.' },
    { label: 'Алхахад', text: 'Алхахдаа хөлөөрөө газрыг **арагш** түлхдэг, харин газрын үрэлт чамайг **урагш** түлхдэг.', note: 'Гулгамтгай мөсөн дээр энэ түлхэлт бага тул хөл хальтирдаг.' },
  ],
  examples: [
    { title: 'Динамометрээр үрэлт хэмжих', steps: [
      '**Өгөгдсөн:** хайрцгийг динамометрээр жигд татахад 8 Н заав.',
      '**Олох:** үрэлтийн хүч.',
      '**Санаа:** жигд хөдөлж байвал татах хүч = үрэлтийн хүч.',
      '**Бодох:** үрэлт = 8 Н.',
      '**Хариу:** 8 Н, татах хүчний эсрэг (зүүн) тийш чиглэнэ.',
    ] },
    { title: 'Хөдлөхгүй хайрцаг', steps: [
      '**Өгөгдсөн:** хайрцгийг 5 Н хүчээр түлхсэн ч хөдлөхгүй байна.',
      '**Олох:** үрэлтийн хүч.',
      '**Санаа:** биет хөдлөхгүй бол түлхэх хүч ба үрэлт тэнцүү.',
      '**Бодох:** үрэлт = 5 Н.',
      '**Хариу:** 5 Н. Түлхэх хүчээ ихэсгэвэл тодорхой хэмжээнд хүрэхэд хайрцаг хөдөлнө.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Аль гадаргуу дээр амархан гулсах вэ', gen: R => {
        const hardQ = R.int(0, 1) === 1;
        const ans = hardQ ? 'Элсэн цаас' : 'Мөс';
        return { type: 'choice',
          q: hardQ ? 'Аль гадаргуу дээр хайрцгийг хөдөлгөх нь **хамгийн хэцүү** вэ?' : 'Аль гадаргуу дээр хайрцаг **хамгийн амархан** гулсах вэ?',
          choices: ['Мөс', 'Мод', 'Хивс', 'Элсэн цаас'], answer: ans,
          hints: ['Гадаргуу гөлгөр байх тусам үрэлт бага.', hardQ ? 'Хамгийн барзгар гадаргуу аль нь вэ?' : 'Хамгийн гөлгөр гадаргуу аль нь вэ?'],
          solution: ['Үрэлт гадаргуугийн барзгараас хамаарна.', hardQ ? 'Элсэн цаас хамгийн барзгар — үрэлт хамгийн их.' : 'Мөс хамгийн гөлгөр — үрэлт хамгийн бага.', `Хариу: ${ans}.`] };
      } },
      { key: 'e2', title: 'Үрэлтийн хүчний чиглэл', gen: R => {
        const right = R.int(0, 1) === 1;
        const ans = right ? 'Зүүн тийш' : 'Баруун тийш';
        return { type: 'choice',
          q: `Хайрцгийг **${right ? 'баруун' : 'зүүн'} тийш** татаж байна. Үрэлтийн хүч аль тийш чиглэх вэ?`,
          choices: ['Зүүн тийш', 'Баруун тийш', 'Дээш', 'Доош'], answer: ans,
          hints: ['Үрэлт хөдөлгөөнд саад болдог.', 'Саад болохын тулд хөдөлгөөний эсрэг тал руу чиглэнэ.'],
          solution: [`Хайрцаг ${right ? 'баруун' : 'зүүн'} тийш хөдлөх гэж байна.`, 'Үрэлтийн хүч хөдөлгөөний эсрэг чиглэнэ.', `Хариу: ${ans}.`] };
      } },
      { key: 'e3', title: 'Үрэлтийг багасгах, ихэсгэх арга', gen: R => (R.int(0, 1) === 1
        ? { type: 'choice', q: 'Аль нь үрэлтийг **багасгадаг** вэ?', choices: ['Тос түрхэх', 'Мөстэй замд элс цацах', 'Гутлын ул барзгар байх', 'Дугуйнд гинж ороох'], answer: 'Тос түрхэх',
            hints: ['Гадаргууг гөлгөр болгодог аргыг ол.', 'Хаалганы нугас дуугарахад юу түрхдэг вэ?'],
            solution: ['Элс, барзгар ул, гинж нь үрэлтийг ихэсгэнэ.', 'Тос гадаргууг гөлгөр болгож үрэлтийг багасгана.', 'Хариу: Тос түрхэх.'] }
        : { type: 'choice', q: 'Аль нь үрэлтийг **ихэсгэдэг** вэ?', choices: ['Мөстэй замд элс цацах', 'Тос түрхэх', 'Дугуй тавих', 'Гадаргууг өнгөлөх'], answer: 'Мөстэй замд элс цацах',
            hints: ['Хальтрахаас сэргийлдэг аргыг ол.', 'Өвөл мөстэй замд юу цацдаг вэ?'],
            solution: ['Тос, дугуй, өнгөлгөө нь үрэлтийг багасгана.', 'Элс гадаргууг барзгар болгож үрэлтийг ихэсгэнэ.', 'Хариу: Мөстэй замд элс цацах.'] }) },
    ],
    mid: [
      { key: 'm1', title: 'Динамометрээр үрэлт хэмжих', gen: R => {
        const F = R.int(2, 20);
        return { type: 'num', unit: 'Н', answer: F,
          q: `Хайрцгийг динамометрээр **жигд** татахад ${F} Н заажээ. Үрэлтийн хүч хэд вэ?`,
          hints: ['Жигд гэдэг нь хурд нь өөрчлөгдөхгүй гэсэн үг.', 'Жигд хөдөлж байвал татах хүч ба үрэлтийн хүч тэнцүү.'],
          solution: ['Хайрцаг жигд хөдөлж байна.', 'Тэгэхээр татах хүч = үрэлтийн хүч.', `Үрэлт = ${F} Н.`] };
      } },
      { key: 'm2', title: 'Хөдлөхгүй байгаа биетийн үрэлт', gen: R => {
        const F = R.int(3, 25), obj = R.pick(['шүүгээг', 'ширээг', 'хайрцгийг', 'диваныг']);
        return { type: 'num', unit: 'Н', answer: F,
          q: `Хүү ${obj} ${F} Н хүчээр түлхсэн ч хөдлөхгүй байна. Үрэлтийн хүч хэд вэ?`,
          hints: ['Хөдлөхгүй байгаа бол хүчнүүд тэнцвэртэй байна.', 'Үрэлт түлхэх хүчтэй яг тэнцүү хэмжээгээр эсэргүүцэж байна.'],
          solution: ['Биет хөдлөхгүй байна — хүчнүүд тэнцүү.', `Үрэлт = түлхэх хүч = ${F} Н.`] };
      } },
      { key: 'm3', title: 'Жин ба үрэлт', gen: R => {
        const a = R.int(1, 3), b = a + R.int(2, 4);
        return { type: 'choice',
          q: `Ижил модон шалан дээр ${a} кг ба ${b} кг масстай, ижил хэмжээтэй хоёр хайрцаг байна. Алийг нь хөдөлгөхөд **илүү их** хүч хэрэгтэй вэ?`,
          choices: [`${b} кг хайрцаг`, `${a} кг хайрцаг`, 'Адилхан'], answer: `${b} кг хайрцаг`,
          hints: ['Хүнд биет шалыг илүү хүчтэй дардаг.', 'Илүү хүчтэй дарахад үрэлт ихэсдэг.'],
          solution: ['Үрэлт биетийн жингээс хамаарна.', `${b} кг нь хүнд → үрэлт их → илүү их хүч хэрэгтэй.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Жин хэд дахин өсөхөд', gen: R => {
        const F = R.int(3, 15), k = R.pick([2, 3]);
        return { type: 'num', unit: 'Н', answer: F * k,
          q: `Хайрцгийг ${F} Н хүчээр жигд татаж байлаа. Дээр нь ачаа тавьж жинг нь **${k} дахин** нэмбэл жигд татахад хэдэн ньютон хүч хэрэгтэй вэ? (Гадаргуу ижил.)`,
          hints: ['Ижил гадаргуу дээр жин хэд дахин өсвөл үрэлт мөн төдий дахин өснө.', `«Эхний хүч × ${k}» гэж бод.`],
          solution: [`Эхэндээ үрэлт = ${F} Н (жигд татаж байсан).`, `Жин ${k} дахин өсөхөд үрэлт ${k} дахин өснө.`, `${F} × ${k} = ${F * k} Н.`] };
      } },
      { key: 'h2', title: 'Татах хүч ба үрэлтийн зөрүү', gen: R => {
        const f = R.int(4, 12), F = f + R.int(2, 8);
        return { type: 'num', unit: 'Н', answer: F - f,
          q: `Хайрцгийг ${F} Н хүчээр татаж байна. Үрэлтийн хүч ${f} Н. Татах хүч үрэлтээс **хэдэн ньютоноор** их вэ?`,
          hints: ['Их хүчнээс бага хүчийг хас.', `${F} − ${f} = ?`],
          solution: [`${F} − ${f} = ${F - f} Н.`, 'Татах хүч үрэлтээс их тул хайрцаг хурдасна.'] };
      } },
      { key: 'h3', title: 'Өдөр тутмын үрэлт', gen: R => {
        const it = R.pick([
          { q: 'Яагаад өвөл мөстэй замд элс цацдаг вэ?', a: 'Үрэлтийг ихэсгэж, хальтрахаас сэргийлэхийн тулд', w: ['Мөсийг хурдан хайлуулахын тулд', 'Замыг гоё харагдуулахын тулд', 'Үрэлтийг багасгахын тулд'] },
          { q: 'Яагаад хүнд хайрцгийг дугуйтай тэргээр зөөхөд амархан байдаг вэ?', a: 'Өнхрөх үрэлт гулсах үрэлтээс бага', w: ['Дугуй хайрцгийг хөнгөн болгодог', 'Тэрэг таталцлыг арилгадаг', 'Үрэлт огт байхгүй болдог'] },
          { q: 'Яагаад унадаг дугуйн гинжинд тос түрхдэг вэ?', a: 'Үрэлтийг багасгаж, эд анги элэгдэхээс хамгаалахын тулд', w: ['Гинжийг хүнд болгохын тулд', 'Үрэлтийг ихэсгэхийн тулд', 'Гинжийг өнгөтэй болгохын тулд'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Энэ үйлдэл үрэлтийг ихэсгэх үү, багасгах уу?', 'Тэгснээр ямар ашиг гарах вэ гэж бод.'],
          solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Хайрцаг шалан дээгүүр **баруун тийш** гулсаж байна. Хайрцагт үйлчлэх үрэлт аль зүг рүү чиглэх вэ?', choices: ['Зүүн тийш', 'Баруун тийш', 'Дээш', 'Доош'], answer: 'Зүүн тийш', explain: 'Үрэлт гулсахад саад болдог тул эсрэг зүг рүү чиглэнэ.' },
    { type: 'choice', q: 'Хүчийг ямар нэгжээр хэмждэг вэ?', choices: ['Ньютон (Н)', 'Килограмм (кг)', 'Метр (м)', 'Жоуль (Ж)'], answer: 'Ньютон (Н)', explain: 'Хүчийг ньютоноор хэмжинэ; хэмжих багаж нь динамометр.' },
    { type: 'choice', q: 'Аль үед үрэлт хамгийн бага вэ?', choices: ['Мөсөн дээр гулгахад', 'Хивсэн дээр хайрцаг чирэхэд', 'Элсэн цаасаар модыг үрэхэд', 'Асфальтан дээр гутлаар алхахад'], answer: 'Мөсөн дээр гулгахад', explain: 'Мөс гөлгөр тул үрэлт маш бага.' },
    { type: 'num', q: 'Хайрцгийг жигд татахад динамометр 7 Н заав. Үрэлтийн хүч хэд вэ?', answer: 7, unit: 'Н', explain: 'Жигд хөдөлгөөнд татах хүч үрэлтийн хүчтэй тэнцүү: 7 Н.' },
    { type: 'choice', q: 'Аль нь **ашигтай** үрэлтийн жишээ вэ?', choices: ['Гутлын ул газраас хальтрахгүй байх', 'Машины эд анги элэгдэх', 'Хаалганы нугас дуугарах', 'Дугуйн гинж халах'], answer: 'Гутлын ул газраас хальтрахгүй байх', explain: 'Үрэлтгүй бол гутал хальтирч, бид алхаж ч чадахгүй.' },
  ],
  summary: [
    '**Үрэлтийн хүч** — нэг гадаргуу нөгөө дээгүүрээ гулсахад саад болох хүч, нэгж нь ньютон (Н).',
    'Үрэлт **гулсалтын эсрэг** чиглэнэ. Алхахад хөлийг арагш гулсуулахгүй, биднийг урагш түлхдэг.',
    'Гадаргуу **барзгар**, биет **хүнд** байх тусам үрэлт их.',
    'Биет хөдлөхгүй эсвэл жигд хөдөлж байвал **татах хүч = үрэлтийн хүч**.',
    'Үрэлт ашигтай (алхах, тоормослох) ч, хортой (элэгдэл, халалт) ч байдаг: тос, дугуй багасгана; элс, барзгар ул ихэсгэнэ.',
  ],
  links: [
    { title: 'PhET: Үрэлт', url: 'https://phet.colorado.edu/sims/html/friction/latest/friction_mn.html', note: 'үрэлтээр биет хэрхэн халдгийг бөөмсөөр харна' },
    { title: 'PhET: Хүч ба хөдөлгөөн — үндэс', url: 'https://phet.colorado.edu/sims/html/forces-and-motion-basics/latest/forces-and-motion-basics_mn.html', note: 'түлхэх хүч, үрэлтийг өөрөө тохируулна' },
  ],
  glossary: [
    ['Хүч', 'Биетийг түлхэх эсвэл татах үйлчлэл. Нэгж — ньютон (Н).'],
    ['Үрэлтийн хүч', 'Нэг гадаргуу нөгөө дээгүүрээ гулсахад саад болох хүч.'],
    ['Динамометр', 'Пүрштэй, хүч хэмжих багаж.'],
    ['Жигд хөдөлгөөн', 'Хурд нь өөрчлөгдөхгүй хөдөлгөөн.'],
    ['Гулсах үрэлт', 'Биет гадаргуу дээгүүр гулсахад үүсэх үрэлт.'],
    ['Өнхрөх үрэлт', 'Дугуй, бөмбөг өнхрөхөд үүсэх үрэлт; гулсах үрэлтээс бага.'],
  ],
};
