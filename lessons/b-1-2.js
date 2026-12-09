// Биологи · Бүлэг 1 · Амьд биеийн онцлог шинж, ангилал (сурах бичиг, х. 52).
// 3D лаборатори «Ангилах түлхүүр»: 8 амьд биеийг «Тийм / Үгүй» асуултаар алхам алхмаар бүлэгт нь хуваарилна
// (ургамал, мөөг, сээр нуруугүйтэн, шувуу, хөхтөн, загас, хоёр нутагтан, мөлхөгч).
import { THREE, makeStage, h } from './kit.js';
import { rabbit, sunflower, fish, mushroom, ladybug, bird, frog, lizard } from './bio3d.js';

const KEY = {
  q1: { q: 'Ногоон навчаараа нарны гэрлээр хоолоо өөрөө бүтээдэг үү?', short: 'Нарны гэрлээр хоол бүтээдэг', yes: 'plant', no: 'q2' },
  q2: { q: 'Хоолоо идэж, байрнаасаа хөдөлдөг үү?', short: 'Иддэг, хөдөлдөг', yes: 'q3', no: 'fungi' },
  q3: { q: 'Сээр нуруутай юу (дотроо нурууны ястай)?', short: 'Нуруутай', yes: 'q4', no: 'invert' },
  q4: { q: 'Биеэ өдөөр бүрхсэн үү?', short: 'Өдтэй', yes: 'bird', no: 'q5' },
  q5: { q: 'Үстэй, төлөө хөхөөрөө хооллодог уу?', short: 'Үстэй, хөхүүлдэг', yes: 'mammal', no: 'q6' },
  q6: { q: 'Усанд амьдарч, заламгайгаар амьсгалдаг уу?', short: 'Заламгайтай', yes: 'fish', no: 'q7' },
  q7: { q: 'Арьс нь нойтон, гөлгөр, түрсээ усанд шахдаг уу?', short: 'Нойтон арьстай', yes: 'amph', no: 'rept' },
};
const GROUP = {
  plant: { name: 'Ургамал', note: 'нарны гэрлээр хоолоо өөрөө бүтээдэг', color: '#2fa35a' },
  fungi: { name: 'Мөөг', note: 'хоолоо шингээж авдаг, спороор үрждэг', color: '#b0563a' },
  invert: { name: 'Сээр нуруугүйтэн', note: 'дотроо нурууны ясгүй', color: '#8a5cd8' },
  bird: { name: 'Шувуу', note: 'өдтэй, далавчтай, өндөглөдөг', color: '#2f7bd8' },
  mammal: { name: 'Хөхтөн', note: 'үстэй, төлөө хөхөөрөө хооллодог', color: '#d8902f' },
  fish: { name: 'Загас', note: 'хайрстай, заламгайгаар амьсгалдаг', color: '#1f9bc4' },
  amph: { name: 'Хоёр нутагтан', note: 'усанд ба хуурай газар амьдардаг, арьс нь нойтон', color: '#3aa88a' },
  rept: { name: 'Мөлхөгч', note: 'хуурай хайрстай арьстай, хуурай газар өндөглөдөг', color: '#7a8a2f' },
};
const WHY = {
  q1: { yes: '{n} ногоон навчтай — нарны гэрлээр хоолоо өөрөө бүтээдэг.', no: '{n} нарны гэрлээр хоол бүтээдэггүй.' },
  q2: { yes: '{n} хоолоо идэж, байрнаасаа хөдөлдөг — амьтан.', no: '{n} хөдөлдөггүй, хоолоо шингээж авдаг.' },
  q3: { yes: '{n} дотроо нурууны ястай — сээр нуруутан.', no: '{n} нурууны ясгүй — сээр нуруугүйтэн.' },
  q4: { yes: '{n} өдтэй.', no: '{n} өдгүй.' },
  q5: { yes: '{n} үстэй, төлөө хөхөөрөө хооллодог.', no: '{n} үсгүй, төлөө хөхүүлдэггүй.' },
  q6: { yes: '{n} усанд амьдарч, заламгайгаар амьсгалдаг.', no: '{n} уушгиар амьсгалдаг.' },
  q7: { yes: '{n} нойтон, гөлгөр арьстай, түрсээ усанд шахдаг.', no: '{n} хуурай хайрстай арьстай, хуурай газар өндөглөдөг.' },
};
const ORG = {
  sun: { name: 'Наранцэцэг', build: sunflower, g: 'plant', dot: '#ffc83d' },
  mush: { name: 'Мөөг', build: mushroom, g: 'fungi', dot: '#d93b3b' },
  bug: { name: 'Цох', build: ladybug, g: 'invert', dot: '#b02a2a' },
  bird: { name: 'Бор шувуу', build: bird, g: 'bird', dot: '#9a6a44' },
  rab: { name: 'Туулай', build: rabbit, g: 'mammal', dot: '#ece7df' },
  fish: { name: 'Загас', build: () => { const g = fish(false); g.userData.fish.rotation.y = -0.35; return g; }, g: 'fish', dot: '#ff8a1f' },
  frog: { name: 'Мэлхий', build: frog, g: 'amph', dot: '#4caf50', trap: { q1: 'Мэлхий ногоон өнгөтэй ч навчгүй — хоолоо нарны гэрлээр бүтээдэггүй, шавж барьж иддэг.' } },
  liz: { name: 'Гүрвэл', build: lizard, g: 'rept', dot: '#7c9a3c', trap: { q1: 'Гүрвэл ногоовтор өнгөтэй ч навчгүй — шавж барьж иддэг амьтан.' } },
};
const ORDER = Object.keys(ORG);
const inSub = (node, g) => (KEY[node] ? inSub(KEY[node].yes, g) || inSub(KEY[node].no, g) : node === g);
const correct = (node, g) => (inSub(KEY[node].yes, g) ? 'yes' : 'no');

function tag(txt, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 112;
  const g = c.getContext('2d');
  g.font = 'bold 54px Nunito, Arial, sans-serif';
  const w = Math.min(500, g.measureText(txt).width + 64);
  // roundRect хуучин утсанд (iOS 15) алга — дугуй булантай тэгш өнцөгтийг гараар зурна
  const x0 = (512 - w) / 2, r = 48;
  g.fillStyle = color; g.beginPath(); g.moveTo(x0 + r, 8); g.arcTo(x0 + w, 8, x0 + w, 104, r); g.arcTo(x0 + w, 104, x0, 104, r); g.arcTo(x0, 104, x0, 8, r); g.arcTo(x0, 8, x0 + w, 8, r); g.closePath(); g.fill();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 58);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(1.15, 0.25, 1); sp.renderOrder = 10;
  return sp;
}

function mount({ stage, overlay, panel, touched, sfx }) {
  const S = makeStage(stage, { pos: [0.9, 1.3, 2.5], target: [0.05, 0.45, 0], minDist: 1.3, maxDist: 6, bg: 0x0b1a24, fov: 40 });
  const { scene } = S;
  scene.fog = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.06, 48), new THREE.MeshStandardMaterial({ color: 0x15343a, roughness: 0.9 }));
  floor.position.y = -0.03; scene.add(floor);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.08, 40), new THREE.MeshStandardMaterial({ color: 0x2a6f5a, roughness: 0.5 }));
  pedestal.position.y = 0.04; scene.add(pedestal);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x9fe8c8, emissive: 0x1a5c44, emissiveIntensity: 0.6, roughness: 0.3 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.018, 10, 64), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.085; scene.add(ring);
  const turn = new THREE.Group(); turn.position.y = 0.08; scene.add(turn);

  // ── төлөв ──
  let key = null, obj = null, node = 'q1', path = [], label = null, spin = 0, pop = 0, celebrated = false;
  const done = {}, steps = {};

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small', null, 'Ангилсан'), h('b'));
  overlay.append(chip, big);
  const say = t => { chip.textContent = t; };
  const orgGrid = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Амьд бие' });
  const ask = h('div', { class: 'classify' });
  const trail = h('p', { class: 'muted small' });
  const tableBox = h('div', { class: 'disc' });

  function drawOrgs() {
    orgGrid.replaceChildren(...ORDER.map(k => h('button', { class: 'mat' + (k === key ? ' on' : '') + (done[k] ? ' done' : ''), type: 'button', 'aria-pressed': String(k === key),
      onclick: () => { touched(); select(k); } }, h('i', { style: `background:${ORG[k].dot}` }), ORG[k].name, done[k] ? ' ✓' : '')));
  }
  function drawTrail() {
    trail.textContent = path.length ? 'Зам: ' + path.map(([q, a]) => `${KEY[q].short} — ${a === 'yes' ? 'тийм' : 'үгүй'}`).join(' → ') : '';
  }
  function drawAsk(msg) {
    if (!key) { ask.replaceChildren(h('p', { class: 'muted small' }, 'Амьд бие сонгоод түлхүүр асуултад «Тийм» эсвэл «Үгүй» гэж хариулаарай.')); return; }
    const o = ORG[key];
    if (done[key]) {
      const G = GROUP[o.g];
      ask.replaceChildren(...[h('p', { class: 'classify-q' }, `«${o.name}» — ${G.name}`), h('p', { class: 'good-line' }, `✓ ${G.name}: ${G.note}. ${steps[key]} асуултаар оллоо.`), msg ? h('p', { class: 'muted small' }, msg) : null].filter(Boolean));
      return;
    }
    ask.replaceChildren(...[
      h('p', { class: 'classify-q' }, `${path.length + 1}. ${KEY[node].q}`),
      h('div', { class: 'classify-row' }, ...[['Тийм', 'yes'], ['Үгүй', 'no']].map(([t, v]) => h('button', { class: 'choice', type: 'button', onclick: () => { touched(); answer(v); } }, t))),
      msg ? h('p', { class: msg.startsWith('✓') ? 'good-line' : 'bad-line' }, msg) : null].filter(Boolean));   // null «null» бичвэр болдог
  }
  function drawTable() {
    const n = ORDER.filter(k => done[k]).length;
    big.lastChild.textContent = `${n}/${ORDER.length}`;
    if (n === ORDER.length && !celebrated) { celebrated = true; setTimeout(() => sfx.star(), 250); }
    tableBox.replaceChildren(
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Амьд бие'), h('th', null, 'Асуулт'), h('th', null, `Бүлэг (${n}/${ORDER.length})`))),
        h('tbody', null, ...ORDER.map(k => h('tr', { class: k === key ? 'on' : null },
          h('td', null, h('i', { style: `background:${ORG[k].dot}` }), ORG[k].name),
          h('td', null, done[k] ? String(steps[k]) : '?'),
          h('td', null, done[k] ? `✓ ${GROUP[ORG[k].g].name}` : '?'))))),
      h('p', { class: 'disc-note' }, n === ORDER.length
        ? '🎉 Бүгдийг ангиллаа! Ангилахдаа гадаад төрх биш, онцлог шинжийг (хоол, нуруу, өд, үс, заламгай, арьс) хардаг.'
        : 'Асуулт бүр амьд биеийг хоёр бүлэгт хуваана. Зарим нь 1 асуултаар, зарим нь 7 асуултаар бүлэгтээ хүрнэ.'));
  }
  function showLabel() {
    if (label) { scene.remove(label); label.material.map.dispose(); label.material.dispose(); label = null; }
    if (!key || !done[key]) return;
    const G = GROUP[ORG[key].g];
    // тавцангийн урд нэрийн хавтан шиг — дээд мэдэгдлийн ард нуугдахгүй
    label = tag(G.name, G.color); label.userData.y = 0.14;
    label.position.set(0, label.userData.y, 0.62); scene.add(label);
    ringMat.emissive.set(G.color);
  }

  function select(k) {
    if (obj) { turn.remove(obj); obj.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    key = k; obj = ORG[k].build(); turn.add(obj); node = 'q1'; path = []; pop = 1;
    ringMat.emissive.set(0x1a5c44);
    sfx.pop();
    say(done[k] ? `${ORG[k].name} — аль хэдийн ангилсан: ${GROUP[ORG[k].g].name}.` : `${ORG[k].name}: түлхүүр асуултад хариулж бүлгийг нь ол.`);
    drawOrgs(); drawTrail(); drawAsk(); drawTable(); showLabel();
  }
  function answer(v) {
    if (!key || done[key]) return;
    const o = ORG[key], c = correct(node, o.g), why = (WHY[node][c] || '').replace('{n}', o.name);
    if (v !== c) {
      sfx.bad();
      drawAsk(`✗ Дахин бод: ${(o.trap && o.trap[node]) || why}`);
      return;
    }
    path.push([node, v]);
    const next = KEY[node][v];
    if (KEY[next]) {
      sfx.click(); node = next; say(`✓ ${why}`); drawTrail(); drawAsk();
    } else {
      done[key] = true; steps[key] = path.length; sfx.ok(); pop = 1;
      say(`🎯 ${o.name} — ${GROUP[next].name}!`);
      drawOrgs(); drawTrail(); drawAsk(); drawTable(); showLabel();
    }
  }

  panel.append(orgGrid, ask, trail, tableBox);
  drawOrgs(); drawAsk(); drawTable();
  say('Амьд бие сонгоод «Тийм / Үгүй» асуултаар бүлгийг нь олоорой.');

  S.controls.addEventListener('start', touched);
  S.onPick(() => (obj ? [obj, pedestal] : [pedestal]), () => {
    touched();
    if (!key) say('Эхлээд доороос амьд бие сонгоорой.');
    else say(done[key] ? `${ORG[key].name}: ${GROUP[ORG[key].g].name} — ${GROUP[ORG[key].g].note}.` : `${ORG[key].name}: ${KEY[node].q}`);
  });
  S.onTick(dt => {
    if (!reduced) { spin += dt * 0.4; turn.rotation.y = 0.5 * Math.sin(spin); }
    if (pop > 0) { pop = Math.max(0, pop - dt * 2.2); turn.scale.setScalar(1 + 0.12 * Math.sin(pop * Math.PI)); }
    if (label && !reduced) label.position.y = label.userData.y + 0.03 * Math.sin(spin * 3);
  });

  return () => { if (label) { label.material.map.dispose(); label.material.dispose(); } S.dispose(); };
}

export default {
  id: 'b-1-2',
  chapter: 'Бүлэг 1. Амьд биеийн онцлог шинж, ангилал',
  title: 'Амьд биеийн онцлог шинж, ангилал',
  intro: 'Залуу минь, дэлхий дээр сая сая төрлийн амьд бие бий. Тэднийг хэрхэн ялгаж бүлэглэдэг вэ? Өнөөдөр эрдэмтэн шиг «түлхүүр асуулт»-аар ангилж сурцгаая!',
  goals: [
    'Амьд биеийг ургамал, амьтан, мөөг, бичил биетэн гэж ангилах',
    'Амьтныг сээр нуруутан ба сээр нуруугүйтэн гэж ялгаж, сээр нуруутны 5 ангийг нэрлэх',
    '«Тийм / Үгүй» асуултаар ангилах түлхүүр ашиглах',
  ],
  lab: {
    alt: 'Наранцэцэг, мөөг, цох, бор шувуу, туулай, загас, мэлхий, гүрвэлийг «Тийм / Үгүй» асуултаар бүлэгт нь хуваарилах 3D загвар',
    hint: 'Амьд бие сонгоод түлхүүр асуултад **Тийм** эсвэл **Үгүй** гэж хариулаарай — асуулт бүр бүлгийг нарийсгана. 8-уулаа бүлэгтээ хүрэхэд од авна. Анхаар: ногоон өнгөтэй бүхэн ургамал биш!',
    mount,
  },
  concepts: [
    { icon: '🗂', title: 'Ангилал гэж юу вэ?', text: 'Амьд биеийг ижил төстэй **онцлог шинжээр** нь бүлэглэхийг **ангилал** гэнэ. Ангилснаар олон сая төрлийн амьд биеийг судлахад хялбар болдог.' },
    { icon: '🌿', title: 'Ургамал', text: '**Ногоон** навчтай, **нарны гэрлээр хоолоо өөрөө бүтээдэг**, байрнаасаа шилждэггүй. Жишээ: өвс, мод, цэцэг.' },
    { icon: '🐰', title: 'Амьтан', text: 'Хоолоо **иддэг**, ихэнх нь **байрнаасаа хөдөлдөг**, мэдрэхүйтэй. Жишээ: туулай, шувуу, загас, цох.' },
    { icon: '🍄', title: 'Мөөг', text: 'Ногоон биш, хоолоо ялзарсан зүйлээс **шингээж** авдаг, **спороор** үрждэг. Жишээ: цагаан мөөг, хөгц.' },
    { icon: '🦠', title: 'Бичил биетэн', text: 'Нүдэнд үл үзэгдэх маш **жижиг** амьд бие — зөвхөн **микроскопоор** харагдана. Жишээ: бактери. Зарим нь ашигтай (тараг исгэдэг), зарим нь өвчин үүсгэдэг.' },
    { icon: '🦴', title: 'Сээр нуруутан', text: 'Дотроо **нурууны ястай** амьтныг **сээр нуруутан** гэнэ: **загас, хоёр нутагтан, мөлхөгч, шувуу, хөхтөн**. Нуруугүйг нь **сээр нуруугүйтэн** гэнэ (шавж, шороон хорхой, эмгэн хумс).' },
  ],
  facts: [
    { label: 'Тоо', text: 'Эрдэмтэд одоогоор **2 сая** орчим төрлийн амьд биеийг нэрлэж бүртгэсэн. Тэдний **тал орчим нь шавж**!', note: 'Шинэ төрөл жил бүр нээгдсээр байна.' },
    { label: 'Монголд', text: 'Монголд **хавтгай** (зэрлэг тэмээ), **мазаалай** (говийн баавгай), **тахь** зэрэг ховор хөхтөн амьтад бий.', note: 'Тэднийг хамгаалах нь бидний үүрэг.' },
    { label: 'Сонирхолтой', text: 'Сарьсан багваахай нисдэг ч **шувуу биш** — үстэй, төлөө хөхөөрөө хооллодог тул **хөхтөн**. Халим далайд амьдардаг ч загас биш — **хөхтөн**.', note: 'Ангилахдаа гадаад төрх биш, онцлог шинжийг хардаг.' },
  ],
  examples: [
    { title: 'Мэлхийг ангилах', steps: [
      '**Өгөгдсөн:** мэлхий шавж барьж иддэг, үсэрч хөдөлдөг, нуруутай, өд, үсгүй, том болоод уушгиар амьсгалдаг, арьс нь нойтон, түрсээ усанд шахдаг.',
      '**Олох:** мэлхий аль бүлэгт хамаарах вэ?',
      '**Санаа:** түлхүүр асуултад нэг нэгээр нь хариулна.',
      '**Бодох:** нарны гэрлээр хоол бүтээдэг үү — үгүй → иддэг, хөдөлдөг үү — тийм → нуруутай юу — тийм → өдтэй юу — үгүй → үстэй юу — үгүй → заламгайтай юу — үгүй → нойтон арьстай юу — тийм.',
      '**Хариу:** хоёр нутагтан.',
    ] },
    { title: 'Халим загас уу?', steps: [
      '**Өгөгдсөн:** халим далайд амьдардаг, сэлдэг, уушгиар амьсгалдаг, төлөө хөхөөрөө хооллодог.',
      '**Олох:** халим загас уу, хөхтөн үү?',
      '**Санаа:** амьдрах орчин биш, онцлог шинжээр ангилна.',
      '**Бодох:** төлөө хөхөөрөө хооллодог — хөхтний шинж. Заламгайгүй, уушгиар амьсгалдаг — загас биш.',
      '**Хариу:** халим — хөхтөн.',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Аль бүлэг вэ?', gen: R => {
        const it = R.pick([['Нарс мод', 'Ургамал'], ['Өвс', 'Ургамал'], ['Сарнай цэцэг', 'Ургамал'], ['Цагаан мөөг', 'Мөөг'], ['Чоно', 'Амьтан'], ['Шоргоолж', 'Амьтан'], ['Бүргэд', 'Амьтан'], ['Бактери', 'Бичил биетэн'], ['Тарагны бактери', 'Бичил биетэн']]);
        return { type: 'choice', q: `**${it[0]}** аль бүлэгт хамаарах вэ?`, choices: ['Ургамал', 'Амьтан', 'Мөөг', 'Бичил биетэн'], answer: it[1],
          hints: ['Нарны гэрлээр хоол бүтээдэг үү? Иддэг, хөдөлдөг үү? Шингээдэг үү? Микроскопоор л харагдах уу?', 'Онцлог шинжээр нь бүлэгт оруул.'], solution: [`${it[0]} — ${it[1].toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Нуруутай юу?', gen: R => {
        const it = R.pick([['Тэмээ', 'Сээр нуруутан'], ['Бүргэд', 'Сээр нуруутан'], ['Мэлхий', 'Сээр нуруутан'], ['Гүрвэл', 'Сээр нуруутан'], ['Цурхай загас', 'Сээр нуруутан'], ['Чоно', 'Сээр нуруутан'],
          ['Шоргоолж', 'Сээр нуруугүйтэн'], ['Цох', 'Сээр нуруугүйтэн'], ['Эрвээхэй', 'Сээр нуруугүйтэн'], ['Шороон хорхой', 'Сээр нуруугүйтэн'], ['Аалз', 'Сээр нуруугүйтэн'], ['Эмгэн хумс', 'Сээр нуруугүйтэн']]);
        return { type: 'choice', q: `**${it[0]}** сээр нуруутан уу, сээр нуруугүйтэн үү?`, choices: ['Сээр нуруутан', 'Сээр нуруугүйтэн'], answer: it[1],
          hints: ['Дотроо нурууны ястай юу?', 'Шавж, шороон хорхой, аалз, эмгэн хумс — нуруугүй.'], solution: [`${it[0]} — ${it[1].toLowerCase()}.`] };
      } },
      { key: 'e3', title: 'Сээр нуруутны анги', gen: R => {
        const it = R.pick([['Бүргэд', 'Шувуу'], ['Тагтаа', 'Шувуу'], ['Тэмээ', 'Хөхтөн'], ['Чоно', 'Хөхтөн'], ['Мэлхий', 'Хоёр нутагтан'], ['Гүрвэл', 'Мөлхөгч'], ['Могой', 'Мөлхөгч'], ['Цурхай', 'Загас'], ['Алгана', 'Загас']]);
        const others = R.shuffle(['Шувуу', 'Хөхтөн', 'Хоёр нутагтан', 'Мөлхөгч', 'Загас'].filter(x => x !== it[1])).slice(0, 3);
        return { type: 'choice', q: `**${it[0]}** сээр нуруутны аль ангид хамаарах вэ?`, choices: [it[1], ...others], answer: it[1],
          hints: ['Өдтэй юу? Үстэй, хөхүүлдэг үү? Заламгайтай юу? Нойтон арьстай юу?', 'Сээр нуруутны 5 анги: загас, хоёр нутагтан, мөлхөгч, шувуу, хөхтөн.'], solution: [`${it[0]} — ${it[1].toLowerCase()}.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Шинжээр нь таних', gen: R => {
        const it = R.pick([['Өдтэй, далавчтай, өндөглөдөг', 'Шувуу'], ['Үстэй, төлөө хөхөөрөө хооллодог', 'Хөхтөн'], ['Хайрстай, заламгайгаар амьсгалдаг', 'Загас'],
          ['Нойтон гөлгөр арьстай, түрсээ усанд шахдаг', 'Хоёр нутагтан'], ['Хуурай хайрстай арьстай, хуурай газар өндөглөдөг', 'Мөлхөгч']]);
        const others = R.shuffle(['Шувуу', 'Хөхтөн', 'Хоёр нутагтан', 'Мөлхөгч', 'Загас'].filter(x => x !== it[1])).slice(0, 3);
        return { type: 'choice', q: `${it[0]} амьтан аль ангийнх вэ?`, choices: [it[1], ...others], answer: it[1],
          hints: ['Анги бүрийн онцлог шинжийг сана.', 'Өд — шувуу, үс ба хөх — хөхтөн, заламгай — загас.'], solution: [`Хариу: ${it[1]}.`] };
      } },
      { key: 'm2', title: 'Хэд нь сээр нуруутан бэ?', gen: R => {
        const ver = ['тэмээ', 'бүргэд', 'мэлхий', 'гүрвэл', 'загас', 'чоно', 'тагтаа', 'туулай'], inv = ['шоргоолж', 'цох', 'эрвээхэй', 'шороон хорхой', 'аалз', 'эмгэн хумс', 'зөгий'];
        const k = R.int(1, 5), list = R.shuffle([...R.shuffle(ver.slice()).slice(0, k), ...R.shuffle(inv.slice()).slice(0, 6 - k)]);
        return { type: 'num', unit: 'амьтан', answer: k, q: `Дараах амьтдаас хэд нь сээр нуруутан бэ: ${list.join(', ')}?`,
          hints: ['Дотроо нурууны ястайг нь тоол.', 'Шавж, шороон хорхой, аалз, эмгэн хумс — нуруугүй.'], solution: [`Сээр нуруутан: ${list.filter(x => ver.includes(x)).join(', ')} — ${k}.`] };
      } },
      { key: 'm3', title: 'Гадаад төрх төөрөгдүүлнэ', gen: R => {
        const it = R.pick([
          { q: 'Сарьсан багваахай нисдэг. Шувуу юу?', a: 'Үгүй — үстэй, төлөө хөхүүлдэг тул хөхтөн', w: ['Тийм — нисдэг учраас', 'Тийм — далавчтай учраас', 'Үгүй — загас'] },
          { q: 'Халим далайд амьдардаг. Загас уу?', a: 'Үгүй — уушгиар амьсгалж, төлөө хөхүүлдэг тул хөхтөн', w: ['Тийм — усанд амьдардаг учраас', 'Тийм — сэлдэг учраас', 'Үгүй — хоёр нутагтан'] },
          { q: 'Мэлхий ногоон өнгөтэй. Ургамал уу?', a: 'Үгүй — хоолоо иддэг, хөдөлдөг тул амьтан', w: ['Тийм — ногоон учраас', 'Тийм — усанд ойр амьдардаг учраас', 'Үгүй — мөөг'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Гадаад төрх биш, онцлог шинжийг хар.', 'Хоол, амьсгал, үр төлөө хэрхэн хооллодог вэ?'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Түлхүүрийн зам', gen: R => {
        const it = R.pick([['Наранцэцэг', 1], ['Мөөг', 2], ['Цох', 3], ['Бор шувуу', 4], ['Туулай', 5], ['Загас', 6], ['Мэлхий', 7], ['Гүрвэл', 7]]);
        return { type: 'num', unit: 'асуулт', answer: it[1], q: `Энэ хичээлийн ангилах түлхүүрээр ангилахад «${it[0]}» хэдэн асуултын дараа бүлэгтээ хүрэх вэ?`,
          hints: ['Асуултын дараалал: хоол бүтээдэг → иддэг, хөдөлдөг → нуруутай → өдтэй → үстэй → заламгайтай → нойтон арьстай.', 'Эхнээс нь дарааллаар нь хариулж яваад бүлэг гарах хүртэлх асуултаа тоол.'],
          solution: [`«${it[0]}» ${it[1]} асуултаар бүлэгтээ хүрнэ.`] };
      } },
      { key: 'h2', title: 'Хэдэн хувь вэ?', gen: R => {
        const total = R.pick([10, 20, 25, 50]), part = R.int(1, total - 1);   // 100-г эдгээрт хуваахад бүхэл — хувь үргэлж бүхэл
        return { type: 'num', unit: '%', answer: (part * 100) / total, q: `Ангид ${total} амьд биеийн зураг байв. Үүний ${part} нь ургамал. Ургамал хэдэн хувь вэ?`,
          hints: ['Хувь = хэсэг ÷ бүхэл × 100.', `${part} ÷ ${total} × 100 = ?`], solution: [`${part} ÷ ${total} × 100 = ${(part * 100) / total}%.`] };
      } },
      { key: 'h3', title: 'Шинэ амьтан', gen: R => {
        const it = R.pick([
          { q: 'Шинэ амьтан олдлоо: нуруутай, өдгүй, үстэй, төлөө хөхүүлдэг. Аль бүлэг вэ?', a: 'Хөхтөн' },
          { q: 'Нуруугүй, 6 хөлтэй, бие нь 3 хэсэгтэй жижиг амьтан. Аль бүлэг вэ?', a: 'Сээр нуруугүйтэн' },
          { q: 'Нуруутай, өд, үсгүй, заламгайгаар амьсгалдаг. Аль бүлэг вэ?', a: 'Загас' },
          { q: 'Нуруутай, өдтэй, далавчтай, өндөглөдөг. Аль бүлэг вэ?', a: 'Шувуу' },
        ]);
        const others = R.shuffle(['Хөхтөн', 'Сээр нуруугүйтэн', 'Загас', 'Шувуу', 'Мөлхөгч', 'Хоёр нутагтан'].filter(x => x !== it.a)).slice(0, 3);
        return { type: 'choice', q: it.q, choices: [it.a, ...others], answer: it.a,
          hints: ['Түлхүүр асуултыг дарааллаар нь хэрэглэ.', 'Нуруу, өд, үс, заламгай — гол шинжүүд.'], solution: [`Хариу: ${it.a}.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Аль нь **ургамал** вэ?', choices: ['Нарс мод', 'Цагаан мөөг', 'Цох', 'Бактери'], answer: 'Нарс мод', explain: 'Нарс мод ногоон навчаараа нарны гэрлээр хоолоо бүтээдэг.' },
    { type: 'choice', q: 'Мөөг хэрхэн хооллодог вэ?', choices: ['Ялзарсан зүйлээс шим тэжээлээ шингээж авдаг', 'Нарны гэрлээр хоолоо бүтээдэг', 'Шавж барьж иддэг', 'Огт хооллодоггүй'], answer: 'Ялзарсан зүйлээс шим тэжээлээ шингээж авдаг', explain: 'Мөөг ногоон биш — шим тэжээлээ шингээж авдаг.' },
    { type: 'choice', q: 'Аль нь **сээр нуруугүйтэн** вэ?', choices: ['Шоргоолж', 'Тэмээ', 'Бүргэд', 'Мэлхий'], answer: 'Шоргоолж', explain: 'Шоргоолж шавж — дотроо нурууны ясгүй.' },
    { type: 'choice', q: 'Сарьсан багваахай аль ангийнх вэ?', choices: ['Хөхтөн', 'Шувуу', 'Мөлхөгч', 'Хоёр нутагтан'], answer: 'Хөхтөн', explain: 'Нисдэг ч үстэй, төлөө хөхөөрөө хооллодог — хөхтөн.' },
    { type: 'num', q: 'Дараах амьтдаас хэд нь сээр нуруутан бэ: тэмээ, шоргоолж, бүргэд, цох, загас?', answer: 3, unit: 'амьтан', explain: 'Тэмээ, бүргэд, загас — 3 сээр нуруутан; шоргоолж, цох — нуруугүй.' },
  ],
  summary: [
    'Амьд биеийг онцлог шинжээр нь **ангилна**: ургамал, амьтан, мөөг, бичил биетэн.',
    '**Ургамал** — нарны гэрлээр хоолоо өөрөө бүтээдэг; **амьтан** — хоолоо иддэг, хөдөлдөг; **мөөг** — шингээж хооллодог, спороор үрждэг.',
    '**Бичил биетэн** — зөвхөн микроскопоор харагдах жижиг амьд бие (бактери).',
    'Амьтан: **сээр нуруутан** (загас, хоёр нутагтан, мөлхөгч, шувуу, хөхтөн) ба **сээр нуруугүйтэн** (шавж, шороон хорхой, эмгэн хумс).',
    '«Тийм / Үгүй» асуултаар алхам алхмаар ангилахыг **ангилах түлхүүр** гэнэ.',
  ],
  links: [],
  glossary: [
    ['Ангилал', 'Амьд биеийг ижил төстэй онцлог шинжээр нь бүлэглэх.'],
    ['Ангилах түлхүүр', '«Тийм / Үгүй» асуултаар алхам алхмаар бүлгийг нь олох арга.'],
    ['Спор', 'Мөөг, хөвд үржихэд хэрэглэдэг маш жижиг эс.'],
    ['Бичил биетэн', 'Зөвхөн микроскопоор харагдах жижиг амьд бие.'],
    ['Сээр нуруутан', 'Дотроо нурууны ястай амьтан.'],
    ['Сээр нуруугүйтэн', 'Нурууны ясгүй амьтан (шавж, шороон хорхой, эмгэн хумс).'],
    ['Хөхтөн', 'Үстэй, төлөө хөхөөрөө хооллодог амьтан.'],
    ['Хоёр нутагтан', 'Усанд ба хуурай газар амьдардаг, нойтон арьстай амьтан (мэлхий).'],
    ['Мөлхөгч', 'Хуурай хайрстай арьстай, хуурай газар өндөглөдөг амьтан (гүрвэл, могой).'],
  ],
};
