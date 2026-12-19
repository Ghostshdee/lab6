// Хими · Бүлэг 3 · Хүчиллэг, суурилаг шинж (сурах бичиг, х. 110).
// 3D лаборатори: 9 аяган дахь бодисын pH-ийг үзэг хэлбэрийн pH мэдрэгчээр (тестер) хэмжиж,
// хүчиллэг / саармаг / суурилаг гэж ангилна. Хэмжсэн бодис бүр урд талын 0–14 шатлал дээр тэмдэглэгдэнэ.
// Кола — чихэрлэг ч хүчиллэг «урхи». Бодисыг амсаж шалгахгүй — багажаар хэмжинэ.
import { THREE, makeStage, h, button, canvasTexture, bench } from './kit.js';

const KIND = { acid: 'Хүчиллэг', neutral: 'Саармаг', base: 'Суурилаг' };
const SUBS = {
  lemon:   { name: 'Нимбэгний шүүс', short: '🍋 Нимбэг', ph: 2.2, kind: 'acid', liquid: 0xf5e27a, op: 0.8, dot: '#f2dc4a', note: 'Нимбэгэнд нимбэгний хүчил бий — тиймээс исгэлэн.' },
  water:   { name: 'Цэвэр ус', short: '💧 Ус', ph: 7.0, kind: 'neutral', liquid: 0x9fd8ff, op: 0.35, dot: '#9fd8ff', note: 'Цэвэр ус хүчиллэг ч, суурилаг ч биш.' },
  soap:    { name: 'Савантай ус', short: '🧼 Саван', ph: 10.0, kind: 'base', liquid: 0xc9e4ff, op: 0.7, dot: '#b9dcff', note: 'Саван суурилаг — гарт гулгамтгай санагддаг нь үүнээс.' },
  vinegar: { name: 'Хоолны цуу', short: '🍶 Цуу', ph: 2.9, kind: 'acid', liquid: 0xf3eed6, op: 0.5, dot: '#ece2b8', note: 'Цуунд цууны хүчил бий.' },
  soda:    { name: 'Содын уусмал', short: '🥄 Сод', ph: 8.3, kind: 'base', liquid: 0xeef3fb, op: 0.6, dot: '#dfe8f5', note: 'Хүнсний сод — сул суурь. Гурилан хоолыг хөөлгөхөд хэрэглэдэг.' },
  cola:    { name: 'Кола', short: '🥤 Кола', ph: 2.5, kind: 'acid', liquid: 0x3b1a0c, op: 0.92, dot: '#5a2d16', note: 'Чихэрлэг атлаа хүчиллэг! Элсэн чихэр исгэлэн амтыг нь дардаг.' },
  salt:    { name: 'Хоолны давсны уусмал', short: '🧂 Давс', ph: 7.0, kind: 'neutral', liquid: 0xe2f1fb, op: 0.4, dot: '#d6e9f7', note: 'Хоолны давсны уусмал саармаг — давслаг амт нь хүчил гэсэн үг биш.' },
  airag:   { name: 'Айраг', short: '🥛 Айраг', ph: 3.9, kind: 'acid', liquid: 0xf3f0e4, op: 0.95, dot: '#f1ede0', note: 'Гүүний сүүг исгэхэд сүүн хүчил үүсдэг тул айраг исгэлэн.' },
  lime:    { name: 'Шохойн ус', short: '⚪ Шохой', ph: 12.4, kind: 'base', liquid: 0xf2f2ec, op: 0.85, dot: '#ecece4', note: 'Шохойн ус хүчтэй суурь — арьс, нүдэнд аюултай!' },
};
const ORDER = Object.keys(SUBS);
const PH_COL = ['#d7261e', '#e8402a', '#f0602c', '#f5862e', '#f8a830', '#f9cf35', '#d9dd3b', '#59b947', '#2da56d', '#1f9a9a', '#2178c4', '#2f57b8', '#4b3fa6', '#5f2f96', '#6e2585'];
// pH-ийн шатлал ширээний урд талд камер руу налсан самбар: тайзны дээд булангуудыг мэдэгдэл эзэлдэг тул доод хэсэгт байрлуулна
const SCALE_W = 3.0, SCALE_Y = 0.2, SCALE_Z = 1.38, TILT = 0.88, PIN_Y = 0.5, PIN_Z = 1.2;
const phX = v => -SCALE_W / 2 + (v + 0.5) * (SCALE_W / 15);
const REST = new THREE.Vector3(1.62, 0, 0.15), HIGH = 0.78, DIP = 0.1;
const VIEWS = {
  wide: { pos: [0.25, 2.5, 3.35], target: [0.15, 0.3, 0.3] },
  narrow: { pos: [0.3, 3.1, 4.0], target: [0.2, 0.62, 0.35] },
};
const cmp = v => (v < 7 ? '7-оос бага' : v > 7 ? '7-оос их' : 'яг 7');

function scaleMap() {
  return canvasTexture(1024, 176, (g, w, hh) => {
    const cw = w / 15;
    PH_COL.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * cw, 0, cw + 1, 112); });
    g.font = 'bold 46px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 15; i++) { g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(String(i), (i + 0.5) * cw, 58); g.fillStyle = '#fff'; g.fillText(String(i), (i + 0.5) * cw, 58); }
    g.fillStyle = '#10163a'; g.fillRect(0, 112, w, hh - 112);
    g.font = 'bold 38px Nunito, Arial, sans-serif';
    g.fillStyle = '#ff8a7a'; g.fillText('← Хүчиллэг', w * 0.2, 146);
    g.fillStyle = '#7be08a'; g.fillText('Саармаг', w * 0.5, 146);
    g.fillStyle = '#b9a8ff'; g.fillText('Суурилаг →', w * 0.8, 146);
  });
}
function label(size = 0.46) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 64;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(size, size / 3, 1); sp.renderOrder = 10;
  sp.write = (txt, color = '#ffffff') => {
    const g = c.getContext('2d'); g.clearRect(0, 0, 192, 64);
    g.font = 'bold 36px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 8; g.strokeStyle = 'rgba(7,11,31,.9)'; g.strokeText(txt, 96, 34);
    g.fillStyle = color; g.fillText(txt, 96, 34); tex.needsUpdate = true;
  };
  return sp;
}

function mount({ stage, overlay, panel, completeLab, fmt, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'];
  const S = makeStage(stage, { pos: VIEW.pos, target: VIEW.target, minDist: 2, maxDist: 10, bg: 0x0b1333, fov: 42 });
  const { scene } = S;
  scene.fog = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
  const table = bench(5.2, 3.4);
  table.position.set(0.2, -0.04, 0); scene.add(table);

  // ── 9 аяга ──
  const glassMat = std(0xdff3ff, { transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  // аяганы хэмжээсийн зураас (урд талд нь): урт — 100, 200 мл; богино — 50, 150 мл
  const markTex = canvasTexture(256, 128, (gc, w, hh) => {
    gc.clearRect(0, 0, w, hh); gc.fillStyle = 'rgba(255,255,255,0.85)';
    [0.2, 0.4, 0.6, 0.8].forEach((f, i) => { const half = i % 2 ? 16 : 9; gc.fillRect(w / 2 - half, hh * f, half * 2, 3); });
  });
  markTex.wrapS = markTex.wrapT = THREE.ClampToEdgeWrapping;
  const markMat = new THREE.MeshBasicMaterial({ map: markTex, transparent: true, depthWrite: false });
  const cups = {};
  ORDER.forEach((k, i) => {
    const s = SUBS[k], g = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.36, 28, 1, true), glassMat); glass.position.y = 0.18;
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.16, 28), glassMat); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.004;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.008, 6, 28), glassMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.36;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.15, 0.24, 28), std(s.liquid, { transparent: true, opacity: s.op, roughness: 0.2 })); liq.position.y = 0.125;
    const marks = new THREE.Mesh(new THREE.CylinderGeometry(0.1715, 0.1615, 0.3, 28, 1, true), markMat); marks.position.y = 0.17; marks.rotation.y = Math.PI;
    marks.raycast = () => {};
    g.add(liq, glass, bottom, rim, marks);
    if (k === 'soap') for (let j = 0; j < 8; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.03 + (j % 3) * 0.012, 10, 8), std(0xffffff, { roughness: 0.3 })); const a = j * 0.8; b.position.set(Math.cos(a) * (0.03 + (j % 2) * 0.07), 0.255, Math.sin(a) * (0.03 + (j % 2) * 0.07)); g.add(b); }
    if (k === 'cola') for (let j = 0; j < 6; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0xd9b38c, { transparent: true, opacity: 0.7 })); b.position.set(Math.cos(j * 1.7) * 0.09, 0.08 + j * 0.03, Math.sin(j * 1.7) * 0.09); g.add(b); }
    if (k === 'lemon') { const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 20), std(0xf7d532)); sl.rotation.z = 1.2; sl.position.set(0.15, 0.36, 0); g.add(sl); }
    g.position.set(((i % 3) - 1) * 0.8, 0, (Math.floor(i / 3) - 1) * 0.62 + 0.15);
    g.userData.k = k; scene.add(g);
    const tag = label(0.5); tag.position.set(g.position.x, 0.52, g.position.z); tag.write(s.short); scene.add(tag);
    cups[k] = g;
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 40), new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.006; ring.visible = false; scene.add(ring);

  // ── pH-ийн шатлал (урд талд налуу) ──
  const SH = SCALE_W * 176 / 1024;
  const board = new THREE.Group(); board.userData.k = 'board';
  board.position.set(0, SCALE_Y, SCALE_Z); board.rotation.x = -TILT; scene.add(board);
  board.add(new THREE.Mesh(new THREE.PlaneGeometry(SCALE_W, SH), new THREE.MeshBasicMaterial({ map: scaleMap() })));
  const back = new THREE.Mesh(new THREE.BoxGeometry(SCALE_W + 0.08, SH + 0.08, 0.03), std(0x2b3350)); back.position.z = -0.02; board.add(back);
  // хэмжсэн бодис бүрийн эмодзи шатлалын дээр (ойролцоо pH-тэй бол дээш нь давхарлана)
  const emoji = (txt, size = 0.2) => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d'); g.font = '50px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 32, 36);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); sp.scale.set(size, size, 1);
    return sp;
  };
  const pins = {};
  let cur = null, pulse = 0;

  // ── pH мэдрэгч (үзэг хэлбэртэй тестер) ──
  const pen = new THREE.Group(); pen.userData.k = 'pen';
  const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 20), std(0xf0f3fa, { roughness: 0.35 })); penBody.position.y = 0.36;
  const penCap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.07, 20), std(0x3a5bff)); penCap.position.y = 0.6;
  const penTip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.14, 14), std(0x9aa3ad, { metalness: 0.4 })); penTip.position.y = 0.08;
  const penBulb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 10), std(0xdff3ff, { transparent: true, opacity: 0.6 })); penBulb.position.y = 0.012;
  const dc = document.createElement('canvas'); dc.width = 128; dc.height = 256;
  const dTex = new THREE.CanvasTexture(dc); dTex.colorSpace = THREE.SRGBColorSpace;
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.14), new THREE.MeshBasicMaterial({ map: dTex })); disp.position.set(0, 0.42, 0.051);
  pen.add(penBody, penCap, penTip, penBulb, disp);
  pen.position.copy(REST); scene.add(pen);
  const writeDisp = txt => {
    const g = dc.getContext('2d');
    g.fillStyle = '#16251a'; g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#9dffb0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 40px Nunito, Arial, sans-serif'; g.fillText('pH', 64, 70);
    g.font = 'bold 52px Nunito, Arial, sans-serif'; g.fillText(txt, 64, 160);
    dTex.needsUpdate = true;
  };
  writeDisp('--');

  // ── төлөв ──
  let key = null, move = null;
  const measured = {}, sorted = {};

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small', null, 'pH'), h('b', null, '—'));
  overlay.append(chip, big);
  const matGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Бодис' });
  const measureBtn = button('🧪 pH хэмжих', () => { measure(); }, 'btn');
  const ask = h('div', { class: 'classify' });
  const tableBox = h('div', { class: 'disc' });
  const say = t => { chip.textContent = t; };

  function drawMats() {
    matGrid.replaceChildren(...ORDER.map(k => h('button', { class: 'mat' + (k === key ? ' on' : '') + (sorted[k] ? ' done' : ''), type: 'button', 'aria-pressed': String(k === key),
      onclick: () => { select(k); } }, h('i', { style: `background:${SUBS[k].dot}` }), SUBS[k].name, sorted[k] ? ' ✓' : '')));
  }
  function drawAsk(msg) {
    if (!key) { ask.replaceChildren(h('p', { class: 'muted small' }, 'Аяга сонгоод «🧪 pH хэмжих» дар.')); return; }
    const s = SUBS[key];
    if (measured[key] == null) { ask.replaceChildren(h('p', { class: 'muted small' }, `«${s.name}» — эхлээд «🧪 pH хэмжих» дарж pH-ийг нь мэд.`)); return; }
    const v = fmt(s.ph, 1);
    ask.replaceChildren(...[
      h('p', { class: 'classify-q' }, `«${s.name}» — pH ${v}. Ямар уусмал вэ?`),
      h('div', { class: 'classify-row' }, ...Object.entries(KIND).map(([k, t]) => h('button', { class: 'choice' + (sorted[key] && s.kind === k ? ' ok' : ''), type: 'button', disabled: sorted[key] ? true : null,
        onclick: () => {
          if (k === s.kind) {
            sorted[key] = true; sfx.ok(); drawMats(); drawTable(); drawAsk(`✓ Зөв! ${s.name} — ${t.toLowerCase()}. ${s.note}`);
            if (ORDER.every(id => sorted[id])) {
              say('🎉 9/9! Шатлал дүүрлээ. Зүүн талд хүчил, голд саармаг, баруун талд суурь байна.');
              completeLab();
            }
          }
          else { sfx.bad(); drawAsk(`✗ Дахин бод: pH ${v} — ${cmp(s.ph)}. pH 7-оос бага бол хүчиллэг, яг 7 бол саармаг, 7-оос их бол суурилаг.`); }
        } }, t))),
      msg ? h('p', { class: msg.startsWith('✓') ? 'good-line' : 'bad-line' }, msg) : null].filter(Boolean));
  }
  function drawTable() {
    const n = ORDER.filter(k => sorted[k]).length;
    tableBox.replaceChildren(
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Бодис'), h('th', null, 'pH'), h('th', null, `Ангилал (${n}/${ORDER.length})`))),
        h('tbody', null, ...ORDER.map(k => h('tr', { class: k === key ? 'on' : null },
          h('td', null, h('i', { style: `background:${SUBS[k].dot}` }), SUBS[k].name),
          h('td', null, measured[k] != null ? fmt(SUBS[k].ph, 1) : '?'),
          h('td', null, sorted[k] ? `✓ ${KIND[SUBS[k].kind]}` : '?'))))),
      h('p', { class: 'disc-note' }, n === ORDER.length
        ? '🎉 Бүгдийг зөв ангиллаа! Хүчиллэг: нимбэг, цуу, кола, айраг (pH < 7). Саармаг: ус, хоолны давсны уусмал (7). Суурилаг: сод, саван, шохойн ус (pH > 7).'
        : 'Бодис бүрийн pH-ийг хэмжээд ангил. Хэмжсэн бодис шатлал дээр хаана байрлахыг ажигла!'));
  }
  // Мэдрэгчийг гурван хэсэгтэй замаар зөөнө: дээш өргөх → хөндлөн → доош буулгах
  function moveTo(to, done) {
    const from = pen.position.clone();
    if (reduced) { pen.position.copy(to); if (done) done(); return; }
    move = { t: 0, from, to: to.clone(), done };
  }
  function select(k) {
    if (key === k) return;
    key = k;
    const c = cups[k];
    ring.position.set(c.position.x, 0.006, c.position.z); ring.visible = true;
    sfx.click();
    writeDisp('--');
    moveTo(REST);
    big.lastChild.textContent = measured[k] != null ? fmt(SUBS[k].ph, 1) : '—';
    say(measured[k] != null ? `${SUBS[k].short}: pH ${fmt(SUBS[k].ph, 1)} (өмнө хэмжсэн).` : `${SUBS[k].short} сонгогдлоо. «🧪 pH хэмжих» дар.`);
    drawMats(); drawAsk(); drawTable();
  }
  function measure() {
    if (!key) { say('Эхлээд аль нэг аягыг сонго.'); return; }
    const k = key, s = SUBS[k], v = fmt(s.ph, 1), c = cups[k];
    measured[k] = s.ph;
    big.lastChild.textContent = v;
    say(k === 'cola' ? `🥤 Кола: pH ${v}! Чихэрлэг атлаа хүчиллэг байна — одоо ангил.` : `${s.short}: pH ${v} — ${cmp(s.ph)}. Одоо ангил!`);
    if (!pins[k]) {
      const lane = Object.keys(pins).filter(x => Math.abs(SUBS[x].ph - s.ph) < 0.6).length;
      const p = emoji(s.short.split(' ')[0]); p.position.set(phX(s.ph), PIN_Y + lane * 0.19, PIN_Z); scene.add(p); pins[k] = p;
    }
    if (cur) cur.scale.set(0.2, 0.2, 1);
    cur = pins[k]; pulse = 1;
    writeDisp('...');
    moveTo(new THREE.Vector3(c.position.x, DIP, c.position.z), () => { writeDisp(v); sfx.ok(); });
    drawMats(); drawAsk(); drawTable();
  }

  panel.append(matGrid, h('div', { class: 'row' }, measureBtn), ask, tableBox);
  say('Аяга сонгоод «🧪 pH хэмжих» дар. pH < 7 — хүчиллэг, 7 — саармаг, > 7 — суурилаг.');
  drawMats(); drawAsk(); drawTable();

  S.onPick(() => [...Object.values(cups), pen, board], hitObj => {
    let o = hitObj.object;
    while (o && !o.userData.k && o.parent) o = o.parent;
    const k = o && o.userData.k;
    if (k === 'pen') say('pH мэдрэгч (тестер) уусмал хэр хүчиллэг, суурилаг болохыг 0–14 тоогоор хэмжинэ.');
    else if (k === 'board') say('pH-ийн шатлал: 0 — хамгийн хүчтэй хүчил, 7 — саармаг, 14 — хамгийн хүчтэй суурь.');
    else if (SUBS[k]) select(k);
  });

  S.onTick(dt => {
    if (move) {
      move.t = Math.min(1, move.t + dt / 1.1);
      const t = move.t, f = move.from, to = move.to, e = x => x * x * (3 - 2 * x);
      if (t < 0.3) pen.position.set(f.x, f.y + (HIGH - f.y) * e(t / 0.3), f.z);
      else if (t < 0.7) { const u = e((t - 0.3) / 0.4); pen.position.set(f.x + (to.x - f.x) * u, HIGH, f.z + (to.z - f.z) * u); }
      else pen.position.set(to.x, HIGH + (to.y - HIGH) * e((t - 0.7) / 0.3), to.z);
      if (move.t >= 1) { const d = move.done; move = null; if (d) d(); }
    }
    if (cur && pulse > 0) { pulse = Math.max(0, pulse - dt * 0.8); const k = 0.2 * (1 + 0.45 * Math.sin(pulse * Math.PI)); cur.scale.set(k, k, 1); }
  });

  return () => S.dispose();
}

// ── Бодлогын туслахууд ──
const ITEMS = [
  { n: 'Нимбэгний шүүс', p: 2 }, { n: 'Цуу', p: 3 }, { n: 'Тараг', p: 4 }, { n: 'Хар кофе', p: 5 }, { n: 'Цэвэр ус', p: 7 },
  { n: 'Содын уусмал', p: 8 }, { n: 'Шүдний оо', p: 9 }, { n: 'Савантай ус', p: 10 }, { n: 'Нашатырь (цэвэрлэгч)', p: 11 }, { n: 'Шохойн ус', p: 12 },
];
const kindOf = p => (p < 7 ? 'Хүчиллэг' : p > 7 ? 'Суурилаг' : 'Саармаг');
const BANDS = ['0–3: хүчтэй хүчиллэг', '4–6: сул хүчиллэг', '7: саармаг', '8–10: сул суурилаг', '11–14: хүчтэй суурилаг'];
const bandOf = p => (p <= 3 ? BANDS[0] : p < 7 ? BANDS[1] : p === 7 ? BANDS[2] : p <= 10 ? BANDS[3] : BANDS[4]);

export default {
  id: 'h-3-1',
  chapter: 'Бүлэг 3. Материалын өөрчлөлт',
  title: 'Хүчиллэг, суурилаг шинж',
  intro: 'Залуу минь, нимбэг яагаад исгэлэн, саван яагаад гулгамтгай вэ? Айраг, кола хоёр юугаараа адилхан бэ? Өнөөдөр pH мэдрэгчээр 9 бодисыг хэмжиж, хүчил ба суурийн нууцыг тайлъя!',
  goals: [
    'Хүчил ба суурийн шинжийг ялгаж, өдөр тутмын жишээгээр таних',
    'pH-ийн шатлалыг (0–14) ашиглан бодисыг хүчиллэг, саармаг, суурилаг гэж ангилах',
    'Хүчил, суурьтай аюулгүй ажиллах дүрмийг мэдэх',
  ],
  lab: {
    alt: '9 аяган дахь бодисын pH-ийг үзэг хэлбэрийн pH мэдрэгчээр хэмжиж, 0–14 шатлал дээр байрлуулж ангилах 3D лаборатори',
    hint: 'Аяга сонгоод **🧪 pH хэмжих** дар — мэдрэгч уусмалд дүрэгдэнэ. Тоог нь хараад **хүчиллэг, саармаг, суурилаг** гэж ангил. Бүх 9 бодисыг ангилбал урд талын шатлал дүүрнэ!',
    mount,
  },
  concepts: [
    { icon: '🍋', title: 'Хүчил', text: 'Нимбэг, цуу, тараг, айраг **исгэлэн** амттай — тэдгээрт **хүчил** бий. Нимбэгний шүүс, хүнсний цууг хоолонд бага хэмжээгээр хэрэглэхэд аюулгүй. Их хэмжээгээр байнга хэрэглэвэл шүдний паалангийн гадаргууг гэмтээж болно. Нүдэнд орвол хорсоно. Лабораторийн хүчтэй хүчил **идэмхий** тул арьс түлж болно.' },
    { icon: '🧼', title: 'Суурь', text: 'Саван, сод, шохойн ус — **суурь** (шүлт). Суурь гарт **гулгамтгай** санагддаг. Хүчтэй суурь ч хүчил шиг идэмхий — амсаж, гараар хүрч шалгахгүй!' },
    { icon: '💧', title: 'Саармаг бодис', text: 'Цэвэр ус, хоолны давсны уусмал хүчиллэг ч биш, суурилаг ч биш — **саармаг**.' },
    { icon: '📏', title: 'pH-ийн шатлал', text: 'Уусмал хэр хүчиллэг, суурилаг болохыг **pH** гэдэг **0–14** тоогоор хэмжинэ: **pH < 7 — хүчиллэг**, **pH = 7 — саармаг**, **pH > 7 — суурилаг**. 7-оос хол байх тусам хүчтэй. Лабораторийн тоо ойролцоо — сорьц бүрт бага зэрэг өөр байдаг.' },
    { icon: '🧪', title: 'Хэрхэн шалгах вэ?', text: '**pH мэдрэгч** (тестер) тоогоор хэмжинэ. Мөн **индикатор** — хүчил, суурьт өнгөө өөрчилдөг бодисоор шалгана. Индикаторыг дараагийн хичээлээр туршина.' },
    { icon: '⚠️', title: 'Аюулгүй ажиллагаа', text: 'Лабораторид **юуг ч амсаж, үнэрлэж, гараар хүрч болохгүй**. Хүчил, суурь арьсанд хүрвэл их хэмжээний урсгал усаар угааж, том хүнд хэл. Хамгаалалтын шил, бээлий өмс.' },
  ],
  facts: [
    { label: 'Бидний биед', text: 'Ходоодны шүүс маш хүчиллэг (**pH 1,5–2**) — хоолыг задалж, нянг устгадаг. Харин **цус** бага зэрэг суурилаг (**pH 7,4**).', note: 'Ходоодны хана тусгай салстаар хамгаалагдсан тул өөрийгөө идэхгүй.' },
    { label: 'Кола ба шүд', text: 'Кола зэрэг хийжүүлсэн ундаа **pH 2,5** орчим — нимбэгний шүүс шиг хүчиллэг. Олон уувал шүдний паалан аажмаар **идэгддэг**.', note: 'Ундааны дараа амаа усаар зайлах нь тустай.' },
    { label: 'Монгол ахуйд', text: '**Айраг, тараг, хоормог** исгэхэд сүүний сахар **сүүн хүчил** болдог — тиймээс исгэлэн. **Хүнсний сод** суурилаг тул гурилан хоолыг хөөлгөхөд хэрэглэдэг.' },
  ],
  examples: [
    { title: 'pH-ээр ангилах', steps: [
      '**Өгөгдсөн:** А уусмал pH 3, Б — pH 7, В — pH 11.',
      '**Олох:** аль нь хүчиллэг, саармаг, суурилаг вэ?',
      '**Санаа:** 7-оос бага — хүчиллэг, 7 — саармаг, 7-оос их — суурилаг.',
      '**Бодох:** 3 < 7 → А хүчиллэг; 7 → Б саармаг; 11 > 7 → В суурилаг.',
      '**Хариу:** А — хүчиллэг, Б — саармаг, В — суурилаг.',
    ] },
    { title: 'Аль нь илүү хүчиллэг вэ?', steps: [
      '**Өгөгдсөн:** нимбэгний шүүс pH 2, тараг pH 4.',
      '**Олох:** аль нь илүү хүчиллэг, хэд дахин?',
      '**Санаа:** pH бага байх тусам хүчиллэг. pH 1-ээр буурах бүрт хүчиллэг **10 дахин** нэмэгдэнэ.',
      '**Бодох:** 2 < 4 → нимбэг илүү хүчиллэг. Зөрүү 2 → 10 × 10 = 100 дахин.',
      '**Хариу:** нимбэгний шүүс тарагнаас 100 дахин хүчиллэг.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'pH-ээр ангилах', gen: R => {
        const p = R.int(1, 13), ans = kindOf(p);
        return { type: 'choice', q: `Уусмалын pH **${p}** бол ямар уусмал вэ?`, choices: ['Хүчиллэг', 'Саармаг', 'Суурилаг'], answer: ans,
          hints: ['pH 7 — саармаг.', '7-оос бага бол хүчиллэг, их бол суурилаг.'], solution: [`pH ${p} — ${cmp(p)}.`, `Хариу: ${ans.toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Хүчил үү, суурь уу?', gen: R => {
        const it = R.pick([
          { n: 'Нимбэгний шүүс', a: 'Хүчиллэг' }, { n: 'Цуу', a: 'Хүчиллэг' }, { n: 'Тараг', a: 'Хүчиллэг' }, { n: 'Айраг', a: 'Хүчиллэг' },
          { n: 'Савантай ус', a: 'Суурилаг' }, { n: 'Содын уусмал', a: 'Суурилаг' }, { n: 'Шохойн ус', a: 'Суурилаг' },
          { n: 'Цэвэр ус', a: 'Саармаг' }, { n: 'Хоолны давсны уусмал', a: 'Саармаг' }, { n: 'Элсэн чихрийн уусмал', a: 'Саармаг' },
        ]);
        return { type: 'choice', q: `**${it.n}** хүчиллэг үү, саармаг уу, суурилаг уу?`, choices: ['Хүчиллэг', 'Саармаг', 'Суурилаг'], answer: it.a,
          hints: ['Исгэлэн бол ихэвчлэн хүчиллэг; саван шиг гулгамтгай бол суурилаг.', 'Цэвэр ус, хоолны давс, элсэн чихрийн уусмал саармаг.'],
          solution: [`${it.n} — ${it.a.toLowerCase()}.`] };
      } },
      { key: 'e3', title: 'Шинж ба дүрэм', gen: R => {
        const it = R.pick([
          { q: 'Аль нь **хүчлийн** шинж вэ?', a: 'Исгэлэн амттай', w: ['Гарт гулгамтгай', 'pH 7-оос их', 'Саванд байдаг'] },
          { q: 'Аль нь **суурийн** шинж вэ?', a: 'Гарт гулгамтгай санагддаг', w: ['Исгэлэн амттай', 'pH 7-оос бага', 'Нимбэгэнд байдаг'] },
          { q: 'Саармаг уусмалын pH хэд вэ?', a: '7', w: ['0', '3', '14'] },
          { q: 'Лабораторид шингэнийг юугаар шалгах вэ?', a: 'pH мэдрэгч эсвэл индикатороор', w: ['Амсаж үзэж', 'Гараараа хүрч', 'Ойртож үнэрлэж'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Хүчил — исгэлэн, суурь — гулгамтгай, саармаг — pH 7.', 'Лабораторид юуг ч амсаж, хүрч болохгүй.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'pH-ийг харьцуулъя', gen: R => {
        const set = R.shuffle([...ITEMS]).slice(0, 3), lowest = R.pick([true, false]);
        const ordered = [...set].sort((a, b) => a.p - b.p);
        const best = ordered[lowest ? 0 : ordered.length - 1];
        const lab = x => `${x.n} (pH ${x.p})`;
        const allAcid = set.every(x => x.p < 7);
        const extreme = lowest ? 'хамгийн бага' : 'хамгийн их';
        const meaning = allAcid ? (lowest ? 'хамгийн хүчиллэг' : 'хамгийн сул хүчиллэг') : '';
        return { type: 'choice', q: `Аль уусмалын **pH нь ${extreme}**${meaning ? ` (${meaning})` : ''} вэ?`, choices: set.map(lab), answer: lab(best),
          hints: ['Гурван тоог багаас нь их рүү эрэмбэлээрэй.', allAcid ? 'Гурвуулаа хүчиллэг. pH нь 7-д ойртох тусам хүчиллэг нь суларна.' : 'pH нь 7-оос бага бол хүчиллэг, 7 бол саармаг, 7-оос их бол суурилаг.'],
          solution: [ordered.map(x => x.p).join(' < '), `${lab(best)} — pH нь ${extreme}. Энэ уусмал ${meaning || kindOf(best.p).toLowerCase()}.`] };
      } },
      { key: 'm2', title: 'Саармагаас хэр хол', gen: R => {
        const it = R.pick(ITEMS.filter(x => x.p !== 7));
        return { type: 'num', answer: Math.abs(it.p - 7), q: `${it.n}: pH ${it.p}. Саармаг (pH 7)-аас хэдээр зөрөх вэ?`,
          hints: ['Том тооноос бага тоог хас.', `|${it.p} − 7| = ?`], solution: [`|${it.p} − 7| = ${Math.abs(it.p - 7)}.`, `${it.p < 7 ? 'Хүчиллэг' : 'Суурилаг'} тал руу ${Math.abs(it.p - 7)} нэгж.`] };
      } },
      { key: 'm3', title: 'Усаар шингэлэх', gen: R => {
        const it = R.pick([{ n: 'Цууны', k: 'хүчиллэг' }, { n: 'Нимбэгний шүүсний', k: 'хүчиллэг' }, { n: 'Содын', k: 'суурилаг' }, { n: 'Савантай усны', k: 'суурилаг' }]);
        const ans = 'pH 7 рүү ойртоно';
        return { type: 'choice', q: `${it.n} уусмалд маш их цэвэр ус нэмбэл pH юу болох вэ?`, choices: [ans, 'pH 0 болно', 'pH 14 болно', 'Огт өөрчлөгдөхгүй'], answer: ans,
          hints: ['Цэвэр ус саармаг — pH 7.', 'Ус нэмэх тусам уусмал сулардаг.'],
          solution: [`${cap(it.k)} уусмал шингэрэх тусам сулардаг.`, 'pH нь 7 рүү ойртоно — гэхдээ хэзээ ч эсрэг тал руу гарахгүй.'] };
      } },
    ],
    hard: [
      { key: 'h1', title: '10 дахин дүрэм', gen: R => {
        const a = R.int(1, 5), d = R.int(1, 3), b = a + d;
        return { type: 'num', answer: 10 ** d, q: `pH **${a}** уусмал pH **${b}** уусмалаас хэд дахин хүчиллэг вэ?`,
          hints: ['pH 1-ээр буурах бүрт хүчиллэг 10 дахин нэмэгдэнэ.', `Зөрүү ${d} → 10-ыг ${d} удаа үржүүл.`],
          solution: [`${b} − ${a} = ${d}.`, `${Array(d).fill('10').join(' × ')} = ${10 ** d} дахин.`] };
      } },
      { key: 'h2', title: 'Аюулгүй ажиллагаа', gen: R => {
        const it = R.pick([
          { q: 'Гарт хүчтэй хүчил асгарвал юу хийх вэ?', a: 'Их хэмжээний урсгал усаар угааж, том хүнд хэлнэ', w: ['Даавуугаар арчаад үргэлжлүүлнэ', 'Дээр нь суурь асгаж саармагжуулна', 'Юу ч хийхгүй'] },
          { q: 'Аяганд юу байгааг мэдэхгүй бол яах вэ?', a: 'Хэзээ ч амсахгүй, багшаас асууна', w: ['Бага зэрэг амсаж үзнэ', 'Хамраараа ойртож үнэрлэнэ', 'Хуруугаараа хүрч үзнэ'] },
          { q: 'Хүчил, суурьтай ажиллахдаа юу өмсөх вэ?', a: 'Хамгаалалтын шил ба бээлий', w: ['Нарны шил', 'Ноосон бээлий', 'Юу ч хэрэггүй'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Хүчтэй хүчил, суурь идэмхий — арьс түлдэг.', 'Эхлээд өөрийгөө хамгаал, дараа нь том хүнд хэл.'], solution: [`Зөв: ${it.a}.`] };
      } },
      { key: 'h3', title: 'Шатлал дээр хаана вэ?', gen: R => {
        const it = R.pick(ITEMS), ans = bandOf(it.p);
        return { type: 'choice', q: `${it.n} (pH ${it.p}) pH-ийн шатлалын аль хэсэгт байрлах вэ?`, choices: [ans, ...R.shuffle(BANDS.filter(x => x !== ans)).slice(0, 3)], answer: ans,
          hints: ['0–3 хүчтэй хүчиллэг, 4–6 сул хүчиллэг, 7 саармаг.', '8–10 сул суурилаг, 11–14 хүчтэй суурилаг.'], solution: [`pH ${it.p} → «${ans}».`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Уусмалын pH 3 бол ямар уусмал вэ?', choices: ['Хүчиллэг', 'Саармаг', 'Суурилаг'], answer: 'Хүчиллэг', explain: 'pH 7-оос бага бол хүчиллэг.' },
    { type: 'choice', q: 'Аль нь **суурилаг** бодис вэ?', choices: ['Савантай ус', 'Нимбэгний шүүс', 'Цуу', 'Цэвэр ус'], answer: 'Савантай ус', explain: 'Саван, сод, шохойн ус суурилаг — pH 7-оос их.' },
    { type: 'num', q: 'Саармаг уусмалын pH хэд вэ?', answer: 7, explain: 'pH 7 — саармаг: цэвэр ус, хоолны давсны уусмал.' },
    { type: 'choice', q: 'Кола чихэрлэг атлаа ямар уусмал вэ?', choices: ['Хүчиллэг', 'Саармаг', 'Суурилаг'], answer: 'Хүчиллэг', explain: 'Колагийн pH 2,5 орчим — хүчиллэг. Элсэн чихэр исгэлэн амтыг нь дардаг.' },
    { type: 'choice', q: 'Лабораторид үл мэдэгдэх шингэнийг юугаар шалгах вэ?', choices: ['pH мэдрэгч эсвэл индикатороор', 'Амсаж үзэж', 'Хуруугаараа хүрч', 'Ойртож үнэрлэж'], answer: 'pH мэдрэгч эсвэл индикатороор', explain: 'Лабораторид юуг ч амсаж, хүрч болохгүй — багаж ашиглана.' },
  ],
  summary: [
    'Хүчил **исгэлэн** (нимбэг, цуу, айраг), суурь **гулгамтгай** (саван, сод, шохойн ус); саармаг — цэвэр ус, хоолны давсны уусмал.',
    'pH-ийн шатлал **0–14**: **< 7 хүчиллэг, 7 саармаг, > 7 суурилаг**.',
    '7-оос хол байх тусам хүчтэй; pH 1-ээр буурахад хүчиллэг **10 дахин** нэмэгдэнэ.',
    'Амт хуурч болно: кола чихэрлэг ч **хүчиллэг** (pH 2,5).',
    'Хүчтэй хүчил, суурь **идэмхий** — лабораторид юуг ч амсаж, хүрч болохгүй; шил, бээлий өмс.',
  ],
  links: [
    { title: 'PhET: pH шатлал — үндэс', url: 'https://phet.colorado.edu/sims/html/ph-scale-basics/latest/ph-scale-basics_mn.html', note: 'кофе, саван, ундаа зэргийн pH-ийг хэмжиж, усаар шингэлнэ' },
    { title: 'PhET: Хүчил, суурийн уусмал', url: 'https://phet.colorado.edu/sims/html/acid-base-solutions/latest/acid-base-solutions_mn.html', note: 'хүчтэй ба сул хүчил, суурийг харьцуулна' },
  ],
  glossary: [
    ['Хүчил', 'Исгэлэн амттай, pH нь 7-оос бага бодис (нимбэгний, цууны хүчил).'],
    ['Суурь (шүлт)', 'Гулгамтгай, pH нь 7-оос их бодис (саван, сод, шохойн ус).'],
    ['Саармаг', 'Хүчиллэг ч, суурилаг ч биш — pH 7.'],
    ['pH', 'Уусмал хэр хүчиллэг эсвэл суурилаг болохыг заах 0–14 тоо.'],
    ['pH мэдрэгч', 'Уусмалын pH-ийг тоогоор хэмждэг багаж (тестер).'],
    ['Индикатор', 'Хүчил, суурьт өнгөө өөрчилдөг бодис.'],
    ['Идэмхий', 'Арьс, эд зүйлийг түлж гэмтээдэг (хүчтэй хүчил, суурь).'],
    ['Шингэлэх', 'Уусмалд ус нэмж сулруулах; pH нь 7 рүү ойртоно.'],
  ],
};

function cap(s) { return s[0].toUpperCase() + s.slice(1); }
