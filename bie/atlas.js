// Хүний бие 3D — хуудас: системийн товч, карт, хайлт, «Хаана байна?» тоглоом.
import { makeAtlas } from './zurag.js';
import { SYS, FIND, OWN, isHit } from './nersh.js';
import { NER } from './ner.js';
import { sfx, setSfx, setMusic, setTrack, prefs } from '../sound.js';

const el = (tag, at, ...kids) => {
  const e = document.createElement(tag);
  if (at) for (const [k, v] of Object.entries(at)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : String(k));
  return e;
};
const S = Object.fromEntries(SYS.map(s => [s.k, s])), byFile = Object.fromEntries(Object.entries(OWN).map(([f, k]) => [f, S[k]]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, app = document.getElementById('app'), BEST = 'lab6-bie-best';

// Хичээлээс орж ирсэн бол тэр хичээл рүү нь, шууд нээсэн бол лабын нүүр рүү буцна
const goBack = e => { let own = false; try { own = new URL(document.referrer).origin === location.origin; } catch (x) { /* шууд нээсэн */ } if (own && history.length > 1) { e.preventDefault(); history.back(); } };

// ── бүтэц ──
const stage = el('main', { class: 'stage' }), card = el('section', { class: 'card', 'aria-live': 'polite' }), dock = el('nav', { class: 'dock', 'aria-label': 'Биеийн системүүд' });
const bar = el('div', { class: 'bar' }, el('i')), undo = el('button', { class: 'pill undo', type: 'button', hidden: true, onclick: () => { A.unhide(); sync(); sfx.click(); } });
const ico = (label, sign, fn, pressed) => el('button', { class: 'ib', type: 'button', 'aria-label': label, title: label, 'aria-pressed': pressed == null ? null : String(pressed), onclick: fn }, sign);
const p0 = prefs();
const btnS = ico('Дуу', p0.sfx ? '🔊' : '🔇', () => { const on = !prefs().sfx; setSfx(on); btnS.textContent = on ? '🔊' : '🔇'; btnS.setAttribute('aria-pressed', String(on)); if (on) sfx.pop(); }, p0.sfx);
const btnM = ico('Хөгжим', '🎵', () => { const on = !prefs().music; setMusic(on); btnM.setAttribute('aria-pressed', String(on)); }, p0.music);
const btnG = el('button', { class: 'ib play', type: 'button', 'aria-label': '«Хаана байна?» тоглоом', onclick: () => (game ? endGame() : startGame()) }, '🎯', el('span', null, 'Хаана байна?'));
app.replaceChildren(
  el('header', { class: 'top' }, el('a', { class: 'ib', href: './#/', 'aria-label': 'Буцах', title: 'Буцах', onclick: goBack }, '←'), el('h1', null, 'Хүний бие'), btnG, ico('Хэсэг хайх', '🔍', openFind), btnS, btnM, ico('Энэ загварын тухай', 'ⓘ', openAbout)),
  stage, card, dock);
stage.append(bar, undo);

let barT = 0;
const A = makeAtlas(stage, { reduced, onProgress: p => { clearTimeout(barT); bar.style.opacity = 1; bar.firstChild.style.width = `${Math.round(p * 100)}%`; if (p >= 1) barT = setTimeout(() => { bar.style.opacity = 0; }, 400); }, onError: () => { card.replaceChildren(el('h2', null, '3D нээгдсэнгүй'), el('p', null, 'Энэ хөтөч 3D (WebGL) харуулж чадахгүй байна. Өөр хөтөч, эсвэл өөр утсаар нээгээд үзээрэй.')); } });
setTrack('biologi');

let cur = new Set(['skin']), shown = new Set(), turn = 0, layer = false, game = null, tag = null, beats = 0;   // shown: дэлгэцэд үнэхээр гарсан нь
const chips = {};
for (const s of SYS) dock.append(chips[s.k] = el('button', { class: 'sys', type: 'button', style: `--c:${s.c}`, 'aria-pressed': 'false', title: s.n, onclick: () => tapSys(s.k) }, el('span', { class: 'e', 'aria-hidden': 'true' }, s.e), el('span', { class: 't' }, el('span', { class: 'ts' }, s.s)), el('span', { class: 'l' }, s.t)));
const btnL = el('button', { class: 'sys layer', type: 'button', 'aria-pressed': 'false', onclick: () => { layer = !layer; btnL.setAttribute('aria-pressed', String(layer)); sfx.click(); if (!layer && cur.size > 1) setSys([[...cur].pop()]); else info(); } }, el('span', { class: 'e', 'aria-hidden': 'true' }, '➕'), el('span', { class: 't' }, 'Давхарлах'), el('span', { class: 'l' }, 'Хэдэн системийг зэрэг харах'));
dock.append(btnL);

const files = ks => [...new Set([...ks].flatMap(k => S[k].f))], have = k => S[k].f.every(f => A.F[f]);
// Файлыг бүтнээр нь үзүүлэх систем асаалттай биш бол зөвхөн холбогдох хэсэг нь (жишээ: зүрхэнд гол судаснууд)
const maskOf = ks => { const m = {}; for (const k of ks) for (const [f, t] of Object.entries(S[k].only || {})) if (![...ks].some(j => S[j].f.includes(f) && !(S[j].only || {})[f])) { const a = m[f]; m[f] = a ? p => a(p) || t(p) : t; } return m; };
const press = () => { for (const s of SYS) chips[s.k].setAttribute('aria-pressed', String(cur.has(s.k))); };
const fetchAll = (fs, quiet) => Promise.all(fs.map(f => A.load(f, quiet).then(() => true, () => false))).then(r => r.every(Boolean));
const spins = {}, spin = (k, d) => { spins[k] = (spins[k] || 0) + d; chips[k].classList.toggle('wait', spins[k] > 0); };
// Зөвхөн сонгосон системийн файлыг татна. Гарч чадвал true; татагдсангүй бол дэлгэцэд байсан нь хэвээр үлдэнэ.
async function setSys(ks, { quiet, instant } = {}) {
  const me = ++turn; cur = new Set(ks); clearTag(); A.select(null); A.isolate(null); beats = 0; press();
  const need = files(cur), miss = need.filter(f => !A.F[f]);
  if (miss.length) {
    const w = [...cur].filter(k => !have(k)); for (const k of w) spin(k, 1);
    if (game) waitQ(); else info(true);
    A.hold++; const ok = await fetchAll(miss); A.hold--; for (const k of w) spin(k, -1);
    if (me !== turn) return false;   // хүүхэд энэ хооронд өөр системийг сонгосон
    if (!ok) { cur = new Set(shown); press(); if (!game) lost(() => setSys(ks, { quiet, instant }).then(ok => { const [k, more] = cur; if (ok && !more && S[k].v) go(S[k].v); })); return false; }
  }
  A.show(need, instant, maskOf(cur)); shown = new Set(cur); if (!quiet) sfx.whoosh(); if (!game) info(); sync();
  if (!A.ready) { A.ready = true; extras(); }
  return true;
}
// Эхний давхарга гарсны дараа чимээгүй: биеийн гэрэлт тойм (арьс). Сүлжээ сайн нь тодорхой бол яс ч бас.
async function extras() {
  await A.load('skin', true).catch(() => null);
  const net = navigator.connection; if (net && net.effectiveType === '4g' && !net.saveData) fetchAll(S.bone.f, true);
}
const lost = again => put('#ff8f8f', false, el('h2', null, 'Ачаалж чадсангүй'), el('p', null, 'Интернэтээ шалгаарай.'), el('div', { class: 'acts' }, act('Дахин ачаалах', again, true)));
function tapSys(k) {
  if (game) return;
  if (layer) { const n = new Set(cur); if (n.has(k)) { if (n.size > 1) n.delete(k); } else n.add(k); setSys(n); return; }
  if (cur.has(k) && cur.size === 1) { if (!shown.has(k)) return; A.select(null); clearTag(); info(); go('all'); return; }
  setSys([k]).then(ok => { if (ok && S[k].v) go(S[k].v); });
}
function sync() { undo.hidden = !A.hiddenCount; undo.textContent = `↺ Нуусан ${A.hiddenCount} хэсгийг буцаах`; }

// ── харах өнцөг: [нэр, төв, өндөр, өргөн] ──
const VIEWS = { all: ['Бүтэн', [0, 0.87, 0], 1.84, 0.86], head: ['Толгой', [0, 1.59, 0.04], 0.36, 0.32], chest: ['Цээж', [0, 1.29, 0.02], 0.5, 0.52], heart: ['', [0.024, 1.335, 0.11], 0.27, 0.2], belly: ['Хэвлий', [0, 1.05, 0.03], 0.44, 0.44], hand: ['Гар', [-0.265, 0.85, 0.07], 0.42, 0.26], leg: ['Хөл', [0, 0.42, 0], 0.94, 0.44] };
const views = el('div', { class: 'views' }); stage.append(views);
for (const [k, v] of Object.entries(VIEWS)) if (v[0]) views.append(el('button', { class: 'pill', type: 'button', onclick: () => { sfx.click(); go(k, true); } }, v[0]));
views.append(el('button', { class: 'pill', type: 'button', 'aria-label': 'Нөгөө талаас нь харах', onclick: () => { sfx.click(); const d = A.camera.position.clone().sub(A.controls.target); A.view(A.controls.target.toArray(), d.length(), [-d.x, d.y, -d.z]); } }, '↻ Ар тал'));
function go(k, front) { if (!A) return; const [, c, h, w] = VIEWS[k], d = A.camera.position.clone().sub(A.controls.target); A.view(c, A.fit(h, w), front ? [0.10, 0.06, 1] : [d.x, Math.min(d.y, d.length() * 0.3), d.z]); }

// ── карт ──
const put = (c, hasX, ...kids) => { card.style.setProperty('--c', c); card.classList.toggle('has-x', !!hasX); card.replaceChildren(...kids.filter(Boolean)); card.scrollTop = 0; };
const act = (label, fn, main) => el('button', { class: 'act' + (main ? ' main' : ''), type: 'button', onclick: () => { sfx.click(); fn(); } }, label);
function info(wait) {
  const ks = [...cur], s = S[ks[ks.length - 1]] || SYS[0];
  if (cur.size > 1) put('#ffd45c', false, el('h2', null, ks.map(k => `${S[k].e} ${S[k].s}`).join('  +  '), wait && el('small', null, 'Ачаалж байна…')), el('p', null, 'Системүүд хоорондоо яаж холбогдсоныг ажиглаарай. Хэсэг дээр дарвал нэр нь гарна.'));
  else put(s.c, false, el('h2', null, `${s.e} ${s.n}`, wait && el('small', null, 'Ачаалж байна…')), el('p', null, layer ? `${s.d} Нэмэх системээ дараарай.` : s.d), s.k === 'skin' && !layer && !wait && el('div', { class: 'acts' }, act('🎯 «Хаана байна?» тоглох', startGame, true)));
}
function clearTag() { if (tag) { tag.remove(); tag = null; } }
function label(x, y, text, cls) { clearTag(); const r = stage.getBoundingClientRect(); tag = el('div', { class: `tag ${cls || ''}` }, text); stage.append(tag); const w = tag.offsetWidth / 2 + 6; tag.style.left = `${Math.max(w, Math.min(r.width - w, x - r.left))}px`; tag.style.top = `${Math.max(44, y - r.top)}px`; const t = tag; setTimeout(() => { if (t === tag) clearTag(); }, 2200); }
function partCard(g) {
  const s = byFile[g.k], iso = A.isolated;
  put(s.c, true, el('button', { class: 'x', type: 'button', 'aria-label': 'Хаах', onclick: () => { A.select(null); A.isolate(null); info(); sfx.click(); } }, '✕'), el('h2', null, el('small', null, `${s.e} ${s.n}`), g.n), g.i && el('p', null, g.i),
    el('div', { class: 'acts' }, act('Ойртуулах', () => A.focus(g)), iso ? act('Бүгдийг харах', () => { A.isolate(null); partCard(g); }) : act('Зөвхөн үүнийг', () => { A.isolate(g); A.focus(g); partCard(g); }), act('Нуух', () => { A.hide(g); A.select(null); A.isolate(null); info(); sync(); })),
    g.ids.length === 1 && /^[A-Za-z]/.test(g.en) && el('p', { class: 'en' }, `Англиар: ${g.en.toLowerCase()}`));
}
if (A) {
  const cv = A.renderer.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', 'Хүний биеийн 3D загвар. Сумтай товчоор эргүүлж, нэмэх, хасах товчоор ойртуулж, Enter дарж голын хэсгийг сонгоно.');
  cv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); A.tapCenter(); return; } const z = { '+': 0.8, '=': 0.8, '-': 1.25 }[e.key]; if (z) { e.preventDefault(); A.view(A.controls.target.toArray(), Math.max(0.2, Math.min(5, A.camera.position.distanceTo(A.controls.target) * z)), null, 260); return; } const k = { ArrowLeft: [-0.22, 0], ArrowRight: [0.22, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key]; if (!k) return; e.preventDefault(); const T = A.THREE, s = new T.Spherical().setFromVector3(A.camera.position.clone().sub(A.controls.target)); s.theta += k[0]; s.phi = Math.max(0.2, Math.min(2.9, s.phi + k[1])); A.view(A.controls.target.toArray(), s.radius, new T.Vector3().setFromSpherical(s).toArray(), 260); });
  A.onTap((hit, lx, ly) => {
    if (game) { answer(hit, lx, ly); return; }
    if (!hit) { if (A.selection.length) { A.select(null); clearTag(); info(); } return; }
    sfx.pop(); A.select(hit.g); label(lx, ly, hit.g.n); partCard(hit.g);
  });
  A.onBeat(() => { if (cur.has('heart') && cur.size === 1 && !game && beats++ < 12) sfx.thud(); });
}
addEventListener('keydown', e => { if (e.key === 'Escape') { if (sheet) closeSheet(); else if (!game) { A.select(null); A.isolate(null); info(); } } });

// ── хайлт, тухай ──
let sheet = null, back = null;
function closeSheet() { if (sheet) { sheet.remove(); sheet = null; app.inert = false; if (back) back.focus(); } }
function openSheet(name, ...kids) { closeSheet(); back = document.activeElement; const inn = el('div', { class: 'sheet-in', role: 'dialog', 'aria-modal': 'true', 'aria-label': name }, ...kids); sheet = el('div', { class: 'sheet', onclick: e => { if (e.target === sheet) closeSheet(); } }, inn); sheet.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...inn.querySelectorAll('button, input, a')], a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }); document.body.append(sheet); app.inert = true; return inn; }
// Нэрс нь бүх файлыг хамарна (ner.js): татагдаагүй давхаргын хэсгийг ч олно, сонгоход нь татна
const catalog = () => Object.entries(NER).flatMap(([k, v]) => v.split('|').map(base => ({ k, base }))).sort((a, b) => a.base.localeCompare(b.base, 'mn'));
function openFind() {
  if (game || !A) return; sfx.click();
  const list = catalog(), res = el('ul', { class: 'res' }), inp = el('input', { class: 'find', type: 'search', placeholder: 'Хайх: дунд чөмөг, ходоод…', 'aria-label': 'Хэсгийн нэр', autocomplete: 'off', enterkeyhint: 'search', maxlength: '40' });
  const draw = () => {
    const q = inp.value.trim().toLowerCase(), top = new Set(FIND.map(f => f[1])), hit = q ? list.filter(x => x.base.toLowerCase().includes(q)).sort((a, b) => a.base.toLowerCase().indexOf(q) - b.base.toLowerCase().indexOf(q)) : list.filter(x => top.has(x.base));
    res.replaceChildren(...(hit.length ? hit.slice(0, 60).map(x => el('li', null, el('button', { type: 'button', onclick: () => { closeSheet(); jump(x); } }, el('span', { 'aria-hidden': 'true' }, byFile[x.k].e), x.base, el('small', null, byFile[x.k].n)))) : [el('li', null, el('p', { class: 'about' }, 'Ийм нэртэй хэсэг олдсонгүй. Өөр үгээр хайгаад үзээрэй.'))]));
  };
  inp.addEventListener('input', draw); openSheet('Хэсэг хайх', el('div', { class: 'sheet-top' }, inp, ico('Хаах', '✕', closeSheet)), res); draw(); inp.focus();
}
async function jump(x) {
  const s = byFile[x.k].k; if ((!shown.has(s) || cur.size > 1 || !cur.has(s)) && !await setSys([s])) return;
  const gs = [...A.F[x.k].groups.values()].filter(g => g.i && g.base === x.base); if (!gs.length) return;
  A.select(gs); A.focus(gs.length > 1 && gs[0].side ? gs[0] : gs); sfx.pop(); partCard(gs[0]);
}
function openAbout() {
  sfx.click();
  openSheet('Энэ загварын тухай', el('div', { class: 'sheet-top' }, el('h2', null, 'Энэ загварын тухай'), ico('Хаах', '✕', closeSheet)), el('div', { class: 'about' },
    el('p', null, 'Хуруугаараа чирж эргүүл, хоёр хуруугаар томруул. Хэсэг дээр дарахад нэр, үүрэг нь гарна. «Давхарлах» товчоор хэдэн системийг зэрэг харж болно.'),
    el('p', null, 'Судасны улаан нь хүчилтөрөгчөөр баялаг, хөх нь хүчилтөрөгч багатай цус. Амьд хүний цус бүхэлдээ улаан: хөх өнгө бол зөвхөн ялгах тэмдэг.'),
    el('p', null, 'Загвар нь насанд хүрсэн эрэгтэй хүний бие. Хялбаршуулж, өнгө, монгол нэр нэмсэн. Уушги, нугас, гар, хөлийн мэдрэл, шортыг бид нэмж зурсан. Хичээлд зориулсан тул оношилгоонд ашиглахгүй.'),
    el('p', null, 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. ', el('a', { href: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html', target: '_blank', rel: 'noopener' }, 'Эх сурвалж'), ' · ', el('a', { href: 'https://creativecommons.org/licenses/by/4.0/', target: '_blank', rel: 'noopener' }, 'Зөвшөөрөл')))).querySelector('button').focus();
}

// ── тоглоом: «Хаана байна?» ──
const N = 8, shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const best = () => { try { return +localStorage.getItem(BEST) || 0; } catch (e) { return 0; } };
const targets = q => S[q[0]].f.filter(f => OWN[f] === q[0]).flatMap(f => (A.F[f] ? [...A.F[f].groups.values()] : [])).filter(g => isHit(q, g.base));
function startGame() {
  if (!A) return; const by = {}; for (const f of shuffle([...FIND])) (by[f[0]] = by[f[0]] || []).push(f);
  const qs = []; while (qs.length < N) for (const k of shuffle(Object.keys(by))) if (by[k].length && qs.length < N) qs.push(by[k].pop());
  const rank = q => (have(q[0]) ? 0 : 100) + SYS.findIndex(s => s.k === q[0]);
  qs.sort((a, b) => rank(a) - rank(b));   // татагдсан нь эхэлж, нэг системийн асуултууд дараалж, скан цөөрнө
  if (layer) { layer = false; btnL.setAttribute('aria-pressed', 'false'); }
  A.unhide(); sync(); game = { qs, i: -1, res: [] }; dock.inert = true; dock.style.opacity = 0.45; btnG.replaceChildren('✕', el('span', null, 'Дуусгах')); btnG.setAttribute('aria-label', 'Тоглоомыг дуусгах'); nextQ();
}
const dots = () => el('div', { class: 'dots', 'aria-hidden': 'true' }, game.qs.map((q, i) => el('i', { class: i < game.res.length ? (game.res[i] ? 'ok' : 'no') : i === game.i ? 'now' : '' })));
async function nextQ() {
  game.i++; game.tries = 0; game.done = true; if (game.i >= N) { finale(); return; }   // done: асуулт гартал дарсныг хариулт гэж тооцохгүй
  const me = game; let q = me.qs[me.i];
  while (!shown.has(q[0]) || shown.size > 1 || !cur.has(q[0])) {
    const ok = (have(q[0]) || !me.weak) && await setSys([q[0]]); if (game !== me) return; if (ok) break;
    // Файл нь ирсэнгүй: татагдсан системээс өөр асуулт солино, цаашид ч дутуу файлыг хүлээлгэхгүй. Тийм асуулт алга бол тоглоомыг зогсооно.
    me.weak = true; const used = new Set(me.qs.map(x => x[1])), can = shuffle(FIND.filter(f => !used.has(f[1]) && have(f[0])));
    if (!can.length) { endGame(); lost(startGame); return; }
    can.sort((a, b) => shown.has(b[0]) - shown.has(a[0])); q = me.qs[me.i] = can[0];
  }
  A.select(null); clearTag(); go('all', true); me.done = false; ask();
  const nx = me.qs[me.i + 1]; if (nx) fetchAll(S[nx[0]].f, true);   // хүүхэд хайж байх зуур дараагийнхыг нь бэлдэнэ
}
const waitQ = () => put('#ffd45c', false, dots(), el('h2', { class: 'q' }, 'Ачаалж байна…'), el('p', null, 'Дараагийн асуултыг бэлдэж байна.'));
function ask(note) { const q = game.qs[game.i]; put(S[q[0]].c, false, dots(), el('h2', { class: 'q' }, `${q[1]} хаана байна?`), el('p', null, note || 'Биеийг эргүүлж, зөв хэсэг дээр нь дараарай.'), el('div', { class: 'acts' }, act('Сэжүүр', () => { const t = targets(q); if (t.length) { const g = t[0], c = g.lo.map((v, i) => (v + g.hi[i]) / 2); A.view(c, Math.max(0.9, A.fit((g.hi[1] - g.lo[1]) * 3, 0.5)), [c[0] * 3, 0.1, c[2] > -0.012 + 0.06 ? 1 : -1]); } }))); }
function answer(hit, x, y) {
  if (game.done || !hit) return; const q = game.qs[game.i], t = targets(q), ok = t.includes(hit.g);
  if (ok) { game.done = true; game.res.push(game.tries === 0 ? 1 : 0.5); sfx.ok(); if (!game.tries) setTimeout(sfx.star, 220); A.select(hit.g, true); label(x, y, 'Зөв!', 'ok'); after(hit.g, game.tries ? 'Оллоо!' : 'Зөв!'); return; }
  game.tries++; sfx.bad(); A.select(hit.g); label(x, y, hit.g.n, 'bad');
  if (game.tries >= 3) { game.done = true; game.res.push(0); A.select(t, true); A.focus(t.length > 1 && t[0].side ? t[0] : t); after(t[0], 'Энд байна'); } else ask(`Энэ бол ${hit.g.base[0].toLowerCase() + hit.g.base.slice(1)}. Дахин оролдоорой!`);
}
function after(g, head) { put(game.res[game.res.length - 1] ? '#4be08a' : '#ff8f8f', false, dots(), el('h2', null, `${head} · ${g.base}`), el('p', null, g.i), el('div', { class: 'acts' }, act(game.i + 1 < N ? 'Дараагийнх' : 'Дүнгээ харах', nextQ, true))); }
function finale() {
  const ok = game.res.filter(r => r === 1).length, half = game.res.filter(r => r === 0.5).length, b = Math.max(best(), ok); try { localStorage.setItem(BEST, String(b)); } catch (e) { /* хувийн цонх */ }
  if (ok >= 6) sfx.fanfare(); else sfx.star(); A.select(null); go('all', true);
  put('#ffd45c', false, dots(), el('h2', { class: 'q' }, `${N}-аас ${ok} зөв!`), el('p', null, `${half ? `Дахин оролдоод олсон нь: ${half}. ` : ''}${ok >= 7 ? 'Гайхалтай, бараг эмч!' : ok >= 4 ? 'Сайн байна. Дахин тоглоод рекордоо эвдээрэй.' : 'Системүүдээр аялаад, дахин тоглоорой.'} Рекорд: ${b}.`), el('div', { class: 'acts' }, act('Дахин тоглох', startGame, true), act('Биеийг судлах', endGame)));
  game.done = true;
}
function endGame() { game = null; dock.inert = false; dock.style.opacity = ''; btnG.replaceChildren('🎯', el('span', null, 'Хаана байна?')); btnG.setAttribute('aria-label', '«Хаана байна?» тоглоом'); A.select(null); clearTag(); info(); go('all', true); }

// ── эхлэл ──  bie.html#bone гэх мэт холбоосоор шууд тухайн систем нээгдэнэ
const fromHash = () => { const k = location.hash.slice(1).split('/')[0]; return S[k] ? k : null; };
addEventListener('hashchange', () => { const k = fromHash(); if (k && !game) setSys([k]); });
if (A) {
  window.__atlas = A; A.all = () => A.loadAll(files(SYS.map(s => s.k)));   // бүгдийг татах (тест, зураг авах багажид)
  const k = fromHash() || 'skin'; go(k === 'skin' ? 'all' : S[k].v, true); A.controls.autoRotate = !reduced;
  setSys([k], { quiet: true, instant: true });
}
