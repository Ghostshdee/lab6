// Аавын 3D лаб — 6-р ангийн физик, биологи, хими, математикийн хичээл.
// Ахиц зөвхөн энэ төхөөрөмжид (localStorage); утас ↔ компьютер хооронд холбоосоор шилжинэ.
import { SUBJECTS, CATALOG, findLesson } from './lessons/catalog.js';
import { elements, city, stats, saveCity } from './lessons/elementuud.js';
import { parts } from './lessons/fractions.js';
import { sfx, scraper, setSfx, setMusic, setTrack, prefs } from './sound.js';
import { filmsFor } from './films.js';

const KEY = 'lab6-ahits-v1';
const NEED = 3;                                  // түвшин бүрд од авах зөв бодлогын тоо
const LEVELS = ['easy', 'mid', 'hard'];
const LV_NAME = { easy: 'Амархан', mid: 'Дунд', hard: 'Хүнд' };
const LV_STARS = { easy: 1, mid: 2, hard: 3 };
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const AAV_POSE = { hello: 'sain-uu', think: 'bodoj', yay: 'mundag', again: 'dahiad', point: 'zaaj' };
const PRAISE = ['Мундаг, залуу минь!', 'Яг зөв! Аав нь бахархаж байна.', 'Зөв! Чи чадна гэдгийг мэдэж байсан.', 'Гоё байна! Дараагийнх руу.', 'Зөв бодлоо!'];
const app = document.getElementById('app');
let disposeLab = null;
let refreshers = [];

/* ── DOM туслах ── */
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : String(k));
  return e;
}
// **тод** бичвэрийг <strong> болгоно (зөвхөн өөрсдийн бичсэн агуулгад).
function rich(text) {
  const f = document.createDocumentFragment();
  String(text).split(/(\*\*[^*]+\*\*)/).forEach(part => {
    if (!part) return;
    if (part.startsWith('**') && part.endsWith('**')) f.append(el('strong', null, ...parts(part.slice(2, -2))));
    else f.append(...parts(part));
  });
  return f;
}
// replaceChildren нь null-ийг «null» бичвэр болгодог тул хоосныг шүүнэ.
const fill = (node, ...kids) => node.replaceChildren(...kids.flat().filter(k => k != null && k !== false));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const R = { int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick: a => a[Math.floor(Math.random() * a.length)], shuffle };
const fmt = (x, d = 0) => Number(x).toFixed(d).replace('.', ',');
const isNum = v => /^\s*-?\d+([.,]\d+)?\s*$/.test(String(v));
const numOk = (v, a, tol) => Math.abs(parseFloat(String(v).replace(',', '.')) - a) <= (tol ?? 1e-6);
const scrollTo = node => node && node.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });

/* ── Онлайн Аав — туслах дүр ── */
function aav(pose, text, cls = '') {
  const img = el('img', { class: 'aav-img', src: `assets/aav/${AAV_POSE[pose]}.webp`, alt: '', width: 96, height: 96, decoding: 'async' });
  img.addEventListener('error', () => img.replaceWith(el('span', { class: 'aav-img aav-emoji', 'aria-hidden': 'true' }, '👷')), { once: true });
  return el('div', { class: `aav ${cls}` }, img,
    el('div', { class: 'bubble' }, el('b', { class: 'aav-name' }, 'Онлайн Аав'), el('span', { class: 'aav-text' }, rich(text))));
}

/* ── баярын өнгөт цаас (од авахад) ── */
function confetti() {
  if (REDUCED) return;
  const c = el('canvas', { class: 'confetti', 'aria-hidden': 'true' });
  document.body.append(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const COL = ['#ff8a1f', '#2f6bff', '#6d4cff', '#17bfe0', '#ffd166', '#f0517e'];
  const P = Array.from({ length: 80 }, () => ({ x: W / 2 + (Math.random() - 0.5) * 80, y: H * 0.35, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 9 - 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, col: COL[Math.floor(Math.random() * COL.length)] }));
  let t0 = 0;
  const step = t => {
    if (!t0) t0 = t;
    const k = (t - t0) / 1000;
    g.clearRect(0, 0, W, H);
    for (const p of P) { p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - k / 1.6); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); g.restore(); }
    if (k < 1.6) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

/* ── Зураггүй сэдэвт хичээлийн дүрсийг харуулна ── */
function topicImg(id, cls) {
  // Зураг бэлэн болоогүй сэдвээр хоосон хүсэлт явуулахгүй.
  const meta = findLesson(id);
  const subject = SUBJECTS.find(s => s.id === meta?.subject);
  const fallback = () => el('span', { class: cls + ' topic-symbol', 'aria-hidden': 'true' }, subject.icon);
  if (meta?.hasArt === false || subject?.hasArt === false) return fallback();
  const img = el('img', { class: cls, loading: cls === 'lc-img' ? 'lazy' : 'eager', src: `assets/topics/${id}.webp`, alt: '', decoding: 'async' });
  img.addEventListener('error', () => subject ? img.replaceWith(fallback()) : img.remove(), { once: true });
  return img;
}

/* ── Онлайн Аав — зөвлөгөө ── */
const GEN_TIPS = [
  'Алдаа бол сурахын нэг хэсэг. **Зөвлөгөө** товчийг дарахаас бүү ай!',
  'Өдөр бүр бага багаар давтаж хэвшээрэй.',
  'Тестэд 5-аас 4 зөв хариулбал од авна.',
  '3D лабораторид объект дээр дарвал тайлбар гарна.',
  'Утас, компьютер хоёрын ахицыг дээд талын **⇄** товчоор нэгтгэнэ.',
  'Ая, дууг дээд талын **🔊 🎵** товчоор унтрааж болно.',
];
let tipsNow = GEN_TIPS;
function helper() {
  const tip = el('div', { role: 'status', 'aria-live': 'polite' });
  const close = el('button', { class: 'btn ghost', type: 'button', 'aria-label': 'Зөвлөгөөг хаах' }, 'Хаах');
  const bub = el('div', { class: 'helper-bubble', id: 'helper-bubble', hidden: true }, tip, close);
  const img = el('img', { src: 'assets/aav/bodoj.webp', alt: '', width: 64, height: 64 });
  img.addEventListener('error', () => img.replaceWith(el('span', { class: 'aav-emoji' }, '👷')), { once: true });
  const btn = el('button', { class: 'helper-btn icon', type: 'button', 'aria-label': 'Онлайн Ааваас зөвлөгөө авах', 'aria-controls': bub.id, 'aria-expanded': 'false' }, img, el('span', { class: 'helper-q', 'aria-hidden': 'true' }, '?'));
  let i = -1, previous;
  function hide() {
    bub.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }
  btn.addEventListener('click', () => {
    if (previous !== tipsNow) { previous = tipsNow; i = -1; }
    i = (i + 1) % tipsNow.length;
    bub.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    tip.replaceChildren(el('b', null, 'Онлайн Аав'), el('span', null, rich(tipsNow[i])));
    bub.scrollTop = 0;
    sfx.pop();
  });
  close.addEventListener('click', () => { hide(); btn.focus(); });
  const box = el('div', { class: 'helper no-print' }, btn, bub);
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !bub.hidden) { hide(); btn.focus(); }
  });
  document.body.append(box);
  return hide;
}

/* ── ахиц ── */
function loadState() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.lessons) return s; } catch (e) { /* хадгалах санг хаасан байж болно */ }
  return { v: 1, lessons: {} };
}
let state = loadState();
let unsaved = null;   // хадгалах сан хаалттай, дүүрсэн үед харагдах мөр
function persist() {
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { ok = false; }
  if (ok && unsaved) { unsaved.remove(); unsaved = null; }
  else if (!ok && !unsaved) {
    const say = el('span', { role: 'status' });
    unsaved = el('div', { class: 'unsaved no-print' }, say, el('button', { class: 'btn sm', type: 'button', onclick: openTransfer, 'aria-label': 'Ахиц шилжүүлэх' }, '⇄ Шилжүүлэх'));
    document.body.append(unsaved);
    setTimeout(() => { say.textContent = 'Ахиц энэ төхөөрөмжид хадгалагдахгүй байна.'; }, 60);   // дараа нь бичвэл дэлгэц уншигч зарлана
  }
  document.body.classList.toggle('has-unsaved', !ok);
  return ok;
}
function rec(id) {
  if (!state.lessons[id]) state.lessons[id] = { lab: false, lv: { easy: 0, mid: 0, hard: 0 }, quiz: null, wrong: {}, fixed: {}, last: 0 };
  const r = state.lessons[id];
  if (!r.fixed) r.fixed = {};
  return r;
}
function mark(id) {
  rec(id).last = Date.now(); persist(); refreshers.forEach(f => f());
  const sc = document.querySelector('.star-count b'); if (sc) sc.textContent = String(totalStars());
}
function starsOf(id) {
  const x = state.lessons[id];
  if (!x) return 0;
  let n = x.lab ? 1 : 0;
  for (const k of LEVELS) if ((x.lv[k] || 0) >= NEED) n++;
  if ((x.quiz ?? -1) >= 4) n++;
  return n;
}
const totalStars = () => CATALOG.reduce((n, l) => n + starsOf(l.id), 0);
function starRow(n, big) {
  return el('span', { class: 'stars' + (big ? ' big' : ''), role: 'img', 'aria-label': `5-аас ${n} од` },
    '★'.repeat(n), el('span', { class: 'off' }, '★'.repeat(5 - n)));
}
function toast(t) {
  const n = el('div', { class: 'toast', role: 'status' }, t);
  document.body.append(n);
  requestAnimationFrame(() => n.classList.add('show'));
  setTimeout(() => { n.classList.remove('show'); setTimeout(() => n.remove(), 400); }, 2600);
}

/* ── утас ↔ компьютер ── */
const encode = () => btoa(JSON.stringify({ ...state, city })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function decode(code) {
  const s = String(code).trim().replace(/^.*#ahits=/, '').replace(/-/g, '+').replace(/_/g, '/');
  const obj = JSON.parse(atob(s + '==='.slice((s.length + 3) % 4)));
  if (!obj || obj.v !== 1 || typeof obj.lessons !== 'object') throw new Error('bad');
  return obj;
}
function merge(from) {
  if (from.city) saveCity(from.city);
  for (const [id, x] of Object.entries(from.lessons || {})) {
    if (!findLesson(id) || !x || typeof x !== 'object') continue;
    const r = rec(id);
    r.lab = r.lab || !!x.lab;
    for (const k of LEVELS) r.lv[k] = Math.max(r.lv[k] || 0, Math.min(99, +(x.lv && x.lv[k]) || 0));
    if (x.quiz != null) r.quiz = Math.max(r.quiz ?? 0, Math.min(5, +x.quiz || 0));
    for (const [k, n] of Object.entries(x.wrong || {})) if (/^[a-z]\d{1,2}$/.test(k)) r.wrong[k] = Math.max(r.wrong[k] || 0, Math.min(99, +n || 0));
    for (const k of Object.keys(x.fixed || {})) if (/^[a-z]\d{1,2}$/.test(k)) r.fixed[k] = true;
    r.last = Math.max(r.last || 0, +x.last || 0);
  }
  persist();
}
function openTransfer() {
  const link = `${location.origin}${location.pathname}#ahits=${encode()}`;
  const out = el('textarea', { class: 'code', readonly: true, rows: 3, 'aria-label': 'Ахицын холбоос' });
  out.value = link;
  const msg = el('p', { class: 'fb', 'aria-live': 'polite' });
  let merged = false;
  const inp = el('textarea', { class: 'code', rows: 3, placeholder: 'Нөгөө төхөөрөмжийн холбоосыг энд буулгана', 'aria-label': 'Холбоос буулгах' });
  const dlg = el('dialog', { class: 'dlg' },
    el('h2', null, '⇄ Ахиц шилжүүлэх'),
    el('p', null, 'Утас, компьютер хоёрын ахицыг нэгтгэнэ. Энэ холбоосыг хуулж нөгөө төхөөрөмж дээрээ нээ (жишээ нь Messenger-ээр өөртөө илгээ).'),
    out,
    el('div', { class: 'row' }, el('button', { class: 'btn primary', type: 'button', onclick: async () => {
      try { await navigator.clipboard.writeText(link); msg.textContent = '✓ Хуулагдлаа.'; } catch (e) { out.select(); msg.textContent = 'Холбоосыг тэмдэглээд хуулна уу.'; }
    } }, 'Холбоос хуулах')),
    el('h3', null, 'Нөгөө төхөөрөмжөөс оруулах'), inp,
    el('div', { class: 'row' },
      el('button', { class: 'btn primary', type: 'button', onclick: () => {
        try { merge(decode(inp.value)); merged = true; msg.textContent = '✓ Ахиц нэгтгэгдлээ.'; refreshers.forEach(f => f()); } catch (e) { msg.textContent = 'Холбоос танигдсангүй. Бүтнээр нь хуулсан эсэхээ шалгаарай.'; }
      } }, 'Оруулах'),
      el('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, 'Хаах')),
    msg);
  dlg.addEventListener('close', () => { dlg.remove(); if (merged) route(); });   // юу ч оруулаагүй бол бодож байсан тест, бодлого хэвээр
  document.body.append(dlg);
  dlg.showModal();
}
function importFromLink(code) {
  let data = null;
  try { data = decode(code); } catch (e) { /* буруу холбоос */ }
  history.replaceState(null, '', location.pathname + '#/');
  if (!data) { route(); toast('Ахицын холбоос танигдсангүй.'); return; }
  const n = Object.keys(data.lessons).reduce((s, id) => {
    const x = data.lessons[id]; if (!x) return s;
    let k = x.lab ? 1 : 0; for (const lv of LEVELS) if ((x.lv && x.lv[lv] || 0) >= NEED) k++; if ((x.quiz ?? -1) >= 4) k++; return s + k;
  }, 0);
  const dlg = el('dialog', { class: 'dlg' },
    el('h2', null, '⇄ Ахиц нэгтгэх үү?'),
    el('p', null, `Энэ холбоосонд ${n} од бүхий ахиц байна. Энэ төхөөрөмжийн ахицтай нэгтгэх үү? (Хамгийн сайн дүн үлдэнэ. Хотын давталтыг сүүлийн хариултаар товлоно.)`),
    el('div', { class: 'row' },
      el('button', { class: 'btn primary', type: 'button', onclick: () => { merge(data); dlg.close(); toast('✓ Ахиц нэгтгэгдлээ.'); } }, 'Нэгтгэх'),
      el('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, 'Үгүй')));
  dlg.addEventListener('close', () => { dlg.remove(); route(); });
  route();
  document.body.append(dlg);
  dlg.showModal();
}

/* ── нийтлэг хэсэг ── */
function soundButtons() {
  const p = prefs();
  const s = el('button', { class: 'btn ghost sm icon', type: 'button', 'aria-pressed': String(p.sfx), 'aria-label': 'Дууны эффект', title: 'Дууны эффект' }, p.sfx ? '🔊' : '🔇');
  s.addEventListener('click', () => { const on = !prefs().sfx; setSfx(on); s.textContent = on ? '🔊' : '🔇'; s.setAttribute('aria-pressed', String(on)); if (on) sfx.pop(); });
  const m = el('button', { class: 'btn ghost sm icon' + (p.music ? ' on' : ''), type: 'button', 'aria-pressed': String(p.music), 'aria-label': 'Хөгжим', title: 'Хөгжим' }, '🎵');
  m.addEventListener('click', () => { const on = !prefs().music; setMusic(on); m.classList.toggle('on', on); m.setAttribute('aria-pressed', String(on)); });
  return [s, m];
}
function topbar() {
  return el('header', { class: 'topbar' },
    el('a', { class: 'brand', href: '#/', 'aria-label': 'Аавын 3D лабын нүүр' }, el('span', { class: 'logo', 'aria-hidden': 'true' }, '🔬'), el('span', { class: 'brand-t' }, 'Аавын 3D лаб')),
    el('span', { class: 'star-count', title: 'Нийт од' }, '★ ', el('b', null, String(totalStars()))),
    el('nav', { class: 'top-actions', 'aria-label': 'Үндсэн цэс' },
      ...soundButtons(),
      el('button', { class: 'btn ghost sm', type: 'button', onclick: openTransfer, 'aria-label': 'Ахиц шилжүүлэх' }, '⇄', el('span', { class: 'wide-only' }, ' Ахиц шилжүүлэх')),
      el('a', { class: 'btn ghost sm', href: '#/ehtseg-eh', 'aria-label': 'Эцэг эхэд' }, '👪', el('span', { class: 'wide-only' }, ' Эцэг эхэд'))));
}
function setScreen(title) {
  hideHelper();
  if (disposeLab) { try { disposeLab(); } catch (e) { /* аль хэдийн цэвэрлэгдсэн */ } disposeLab = null; }
  refreshers = [];
  document.title = title ? `${title} — Аавын 3D лаб` : 'Аавын 3D лаб — физик, биологи, хими, математик';
}

/* ── нүүр ── */
let homeAt = null;   // хичээлээс буцахад дарсан картыг нь дэлгэцийн яг байсан байранд нь аваачна
document.addEventListener('click', e => { const a = app.classList.contains('home-view') && e.target.closest('a[href^="#/"]'); if (a) homeAt = { card: a.classList.contains('lesson-card') && a.getAttribute('href'), top: a.getBoundingClientRect().top, y: window.scrollY }; }, true);
function cityCard() {
  const {lit, due} = stats();
  return el('a', { class: 'atlas-card city-card', href: '#/h-9-1' },
    el('img', { src: 'assets/hot.webp', alt: '', width: '860', height: '458', loading: 'lazy', decoding: 'async' }),
    el('span', { class: 'at-body' }, el('span', { class: 'at-tag' }, 'Шинэ'), el('span', { class: 'at-title' }, 'Элементийн хот'),
      el('span', { class: 'at-sub' }, `Гэрэлтсэн байшин ${lit}/118`),
      el('span', { class: 'at-sub' }, `Өнөөдөр давтах: ${due.length}`),
      el('span', { class: 'at-go' }, 'Хот руу нисэх')));
}
// Тоглоомын карт: «Гэр барих» (ger.html, өөрсдийнх), «3D шатар» (shatar.html, шатрын онлайн хуудсыг лаб дотор нээнэ)
const GAMES = [
  { href: 'ger.html', img: 'ger/card.webp', icon: '🏕️', name: 'Гэр барих', long: 'Шалнаас гал голомт хүртэл 10 хэсгийг зөв дарааллаар нь тавь. Өвөөтэй хамт, эсвэл хугацаа хэмжиж барь.', short: '10 алхмаар гэрээ босго', go: 'Гэрээ барих', find: /(^| )(гэр(ээ|ийн|т|тэй)?( |$)|монгол гэр|тооно|унь( |$)|туурга|эсгий|голомт)/ },
  { href: 'shatar.html', img: 'assets/shatar.webp', icon: '♞', name: '3D шатар', long: 'Компьютертэй, хажуугийн хүнтэйгээ, эсвэл найзтайгаа онлайнаар тогло. Мадын бодлоготой.', short: 'Компьютертэй эсвэл найзтайгаа', go: 'Шатар нээх', find: /(^| )(шатар|шатр|хөлөг|мад( |$))/ },
];
function gerNote() { try { const d = JSON.parse(localStorage.getItem('lab6-ger-v1')); if (!(d.n > 0)) return ''; const k = Math.max(0, Math.min(3, d.stars | 0)), t = Math.round(d.best || 0); return '★'.repeat(k) + '☆'.repeat(3 - k) + (t ? ` · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : ''); } catch { return ''; } }
function gameCard(g) {
  const note = g.href === 'ger.html' ? gerNote() : '';
  return el('a', { class: 'atlas-card game-card', href: g.href }, el('img', { src: g.img, alt: '', width: '860', height: '458', loading: 'lazy', decoding: 'async' }),
    el('span', { class: 'at-body' }, el('span', { class: 'at-tag' }, 'Тоглоом'), el('span', { class: 'at-title' }, g.name), el('span', { class: 'at-sub at-long' }, g.long), el('span', { class: 'at-sub at-short' }, g.short), note ? el('span', { class: 'at-sub at-stars' }, note) : null, el('span', { class: 'at-go' }, g.go)));
}
const pageSuffix = l => l.page == null ? '' : ' · х. ' + l.page;
function renderHome() {
  const from = app.classList.contains('has-side');
  setScreen(); setTrack('lab'); tipsNow = GEN_TIPS;
  app.className = 'app home-view';
  const today = CATALOG.find(l => l.today && l.ready);
  const total = totalStars(), max = CATALOG.length * 5, ready = CATALOG.filter(l => l.ready).length;
  app.replaceChildren(topbar(), el('main', { class: 'home' },
    el('section', { class: 'hero' },
      el('div', { class: 'hero-text' },
        el('p', { class: 'eyebrow' }, '6-р анги · Физик, биологи, хими, математик'),
        el('h1', null, 'Аавын 3D лаб'),
        el('p', { class: 'slogan' }, 'Харж ойлгоод, өөрөө бодоод, шалга!'),
        today ? el('a', { class: `btn primary hero-start ${today.theme}`, href: `#/${today.id}` },
          el('span', null, 'Эхлэх ', el('span', { 'aria-hidden': 'true' }, '→')),
          el('small', null, `Өнөөдөр: ${today.title}`)) : null,
        el('p', { class: 'lead' }, 'Сурах бичгийн сэдэв бүрд 3D лаборатори, алхам алхмаар жишээ, 3 түвшний бодлого, богино тест.'),
        el('div', { class: 'hero-stats' },
          el('div', { class: 'stat' }, el('b', null, String(total)), el('span', null, ` / ${max} од`)),
          el('div', { class: 'stat' }, el('b', null, String(ready)), el('span', null, ` / ${CATALOG.length} сэдэв бэлэн`))),
        finder(today)),
      // Сэдвийн нэр өөрчлөгддөг тул дагавар залгахгүй (жишээ нь «шинж»-ээс / «хөдөлгөөн»-өөс зөрнө).
      heroArt(), aav('hello', today ? `За сайн уу, залуу минь! Өнөөдрийн сэдэв: **«${today.title}»**. Хамт эхэлье!` : 'За сайн уу, залуу минь! Сэдвээ сонгоорой.', 'hero-aav')),
    today ? el('a', { class: `today-card ${today.theme}`, href: `#/${today.id}` },
      topicImg(today.id, 'today-img'),
      el('span', { class: 'today-tag' }, 'Өнөөдөр'),
      el('span', { class: 'today-title' }, today.title),
      el('span', { class: 'today-sub' }, `${today.subjectName} · ${today.chapter.split('.')[0]}${pageSuffix(today)}`),
      starRow(starsOf(today.id)), el('span', { class: 'today-go' }, 'Эхлэх →')) : null,
    el('div', { class: 'feature-row' }, el('a', { class: 'atlas-card', href: 'bie.html' },
      el('img', { src: 'bie/card.webp', alt: '', width: '1200', height: '560', loading: 'lazy', decoding: 'async' }),
      el('span', { class: 'at-body' }, el('span', { class: 'at-tag' }, 'Шинэ'), el('span', { class: 'at-title' }, 'Хүний бие 3D'),
        el('span', { class: 'at-sub at-long' }, 'Яс, булчин, судас, мэдрэл, дотор эрхтэн. Дарж нэрийг нь мэдээд, «Хаана байна?» тоглоом тоглоорой.'),
        el('span', { class: 'at-sub at-short' }, 'Яс, булчин, судас, мэдрэл, дотор эрхтэн'), el('span', { class: 'at-go' }, 'Биеийг нээх'))),
    cityCard()), el('div', { class: 'game-row' }, ...GAMES.map(gameCard)), ...SUBJECTS.map(subjectBlock),
    el('p', { class: 'foot muted' }, 'Сэдвүүд 6-р ангийн сурах бичгийн гарчгаар. Тайлбар, бодлогыг тусгайлан зохиосон.')));
  const card = from && homeAt && homeAt.card && app.querySelector(`.lesson-card[href="${homeAt.card}"]`);
  if (from) window.scrollTo(0, card ? window.scrollY + card.getBoundingClientRect().top - homeAt.top : homeAt ? homeAt.y : 0);
}
// Хайлт ба хичээл рүү үсрэх товчнууд. Тоо бичвэл сурах бичгийн хуудсаар нь олно.
// ө/ү-гүй гарнаас бичсэн ч олдохоор о, у болгож жишнэ.
const plain = t => t.toLowerCase().replace(/ө/g, 'о').replace(/ү/g, 'у').replace(/ё/g, 'е').replace(/[^а-яa-z0-9]+/g, ' ').trim();
// Биеийн эрхтэн хайвал «Хүний бие 3D» атлас шууд тухайн системээрээ нээгдэнэ
const BODY = [['bone', /(^|\s)(яс|араг|нугалам|хавирга)/], ['muscle', /булчин/], ['heart', /зүрх/], ['blood', /судас|артери/], ['nerve', /тархи|мэдрэл/], ['lung', /уушги|амьсгал/], ['gut', /ходоод|гэдэс|элэг/], ['kidney', /бөөр|дэлүү/], ['skin', /арьс|хүний бие|эрхтэн|анатоми/]];
const bodyFor = t => (BODY.find(([, re]) => re.test(t.toLowerCase())) || [])[0];
const FIND = CATALOG.filter(l => l.ready).map(l => ({ l, t: plain(l.title), all: plain(`${l.title} ${l.idea} ${l.chapter} ${l.subjectName}`) }));
// Номын хаана хүртэл хичээл бэлэн вэ: байгалийн ухаан 128, математик 162 (сүүлийн сэдвийн endPage: «Давтах», «Өөрийгөө сориорой» орсон)
const MATH_END = Math.max(...FIND.filter(f => f.l.subject === 'matematik' && f.l.page).map(f => f.l.endPage ?? f.l.page + 3));
function findLessons(text) {
  const q = plain(text);
  if (!q) return [];
  if (/^(х |хуудас )?\d+$/.test(q)) {   // хоёр сурах бичиг: байгалийн ухаан, математик тус тусдаа дугаартай
    const n = Number(q.match(/\d+/)[0]), book = m => FIND.map(f => f.l).filter(l => (l.subject === 'matematik') === m && l.page <= n).sort((a, b) => b.page - a.page)[0];
    return [n <= 128 ? book(false) : null, n <= MATH_END ? book(true) : null].filter(Boolean);
  }
  const by = (w, start) => FIND.map(f => ({ l: f.l, s: f.t.startsWith(w) ? 3 : ` ${f.t}`.includes(start + w) ? 2 : ` ${f.all}`.includes(start + w) ? 1 : 0 })).filter(x => x.s).sort((a, b) => b.s - a.s).map(x => x.l);
  for (let w = q; w.length; w = w.length > 4 ? w.slice(0, -1) : '') { const r = by(w, w === q ? '' : ' '); if (r.length) return r.slice(0, 6); }   // нөхцөл залгасан үгийг богиносгож үзнэ
  return [];
}
let lastFind = '';
function finder(today) {
  const go = l => el('a', { class: `find-card ${l.theme}`, href: `#/${l.id}` }, el('span', { class: 'fc-dot', 'aria-hidden': 'true' }, SUBJECTS.find(s => s.id === l.subject).icon),
    el('span', { class: 'fc-t' }, el('b', null, l.title), el('small', null, `${l.subjectName}${pageSuffix(l)} · ${starsOf(l.id)}★`)));
  const out = el('div', { class: 'find-out', role: 'status' });
  const show = v => {
    lastFind = v; const r = findLessons(v);
    const body = bodyFor(v), atlas = body && el('a', { class: 'find-card find-atlas', href: `bie.html#${body}` }, el('span', { class: 'fc-dot', 'aria-hidden': 'true' }, '🫀'), el('span', { class: 'fc-t' }, el('b', null, 'Хүний бие 3D'), el('small', null, '3D атлас · эргүүлж, дарж үзэх')));
    const game = GAMES.find(g => g.find.test(v.toLowerCase().trim().replace(/\s+/g, ' '))), play = game && el('a', { class: 'find-card find-atlas', href: game.href }, el('span', { class: 'fc-dot', 'aria-hidden': 'true' }, game.icon), el('span', { class: 'fc-t' }, el('b', null, game.name), el('small', null, 'Тоглоом')));
    const q = plain(v), element = elements.find(x => plain(x.n) === q || x.s.toLowerCase() === q);
    const hit = element && el('a', { class: 'find-card theme-himi find-city', href: '#/h-9-1/' + element.z },
      el('span', { class: 'fc-dot' }, element.s), el('span', { class: 'fc-t' }, el('b', null, 'Элементийн хот'), el('small', null, element.n)));
    fill(out, play, hit, ...r.filter(l => !hit || l.id !== 'h-9-1').map(go), atlas, v.trim() && !r.length && !atlas && !hit && !play ? el('p', { class: 'find-none' }, 'Олдсонгүй. Өөр үг эсвэл номын хуудасны дугаар бичээрэй.') : null);
  };
  const input = el('input', { class: 'find-in', type: 'search', placeholder: 'Хайх: загас, х. 84', 'aria-label': 'Сэдэв хайх', autocomplete: 'off', enterkeyhint: 'search', maxlength: '40' });
  input.value = lastFind; input.addEventListener('input', () => show(input.value));
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = out.querySelector('a'); if (a) a.click(); } });
  const back = CATALOG.filter(l => l.ready && state.lessons[l.id] && state.lessons[l.id].last && starsOf(l.id) < 5).sort((a, b) => state.lessons[b.id].last - state.lessons[a.id].last)[0];
  const jump = SUBJECTS.map(s => {
    const ls = CATALOG.filter(l => l.subject === s.id), n = ls.reduce((a, l) => a + starsOf(l.id), 0), max = ls.length * 5;
    return el('button', { class: `jump ${s.theme}`, type: 'button', style: `--p:${((n / max) * 100).toFixed(1)}`, 'aria-label': `${s.name}: ${max} одноос ${n}. Сэдвүүд рүү очих`, onclick: () => { openSubject[s.id](); scrollTo(document.getElementById(`s-${s.id}`)); } },
      el('span', { class: 'jump-ring', 'aria-hidden': 'true' }, el('span', null, s.icon)), el('b', null, s.name), el('small', null, `${n}/${max}★`));
  });
  if (lastFind) show(lastFind);
  return el('div', { class: 'finder' },
    back && back !== today ? el('a', { class: `find-back ${back.theme}`, href: `#/${back.id}` }, el('span', { 'aria-hidden': 'true' }, '↩'), el('span', null, 'Үргэлжлүүлэх: ', el('b', null, back.title))) : null,
    el('label', { class: 'find-box' }, el('span', { 'aria-hidden': 'true' }, '🔎'), input), out, el('div', { class: 'jumps' }, ...jump));
}
function heroArt() {
  const img = topicImg('hero', 'hero-img');
  img.addEventListener('load', () => img.closest('.hero') && img.closest('.hero').classList.add('has-art'), { once: true });
  return img;
}
// Эвхэгддэг жагсаалт: хичээлийн нэр → бүлэг → сэдвүүд. Дотор талыг анх дэлгэхэд л үүсгэнэ (хураалттай үед зураг татахгүй).
// Аль нь дэлгээтэй байсныг төхөөрөмж дээр санаж, хичээлээс буцахад хэвээр нь үзүүлнэ.
const FOLD_KEY = 'lab6-delgemel-v1';
let folds = {};
try { folds = JSON.parse(localStorage.getItem(FOLD_KEY)) || {}; } catch (e) { /* хадгалах санг хаасан байж болно */ }
function fold(key, def, tag, cls, kids, make) {
  const inner = el('div', { class: 'fold-in' }), body = el('div', { class: 'fold', id: `f-${key}` }, inner);
  const btn = el('button', { class: `${cls} fold-btn`, type: 'button', 'aria-controls': `f-${key}` }, ...kids, el('span', { class: 'fold-v', 'aria-hidden': 'true' }));
  const set = (on, save = true) => {
    if (on && !inner.childNodes.length) inner.append(...make());
    btn.setAttribute('aria-expanded', String(on)); body.classList.toggle('open', on); inner.inert = !on;
    if (save) { folds[key] = on; try { localStorage.setItem(FOLD_KEY, JSON.stringify(folds)); } catch (e) { /* хувийн цонх гэх мэт */ } }
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  set(folds[key] ?? def, false);
  return { nodes: [el(tag, { class: 'fold-h' }, btn), body], set };
}
const ABOUT = { fizik: 'Энерги, хүч, гэрэл', biologi: 'Амьд бие, эс, өсөлт, орчин', himi: 'Бодис, материал, хүчил, ус', matematik: 'Тоо, бутархай, процент, тэгшитгэл' };
const openSubject = {};
function subjectBlock(s) {
  const all = s.chapters.flatMap(c => c.lessons), last = all.filter(l => state.lessons[l.id]?.last).sort((a, b) => state.lessons[b.id].last - state.lessons[a.id].last)[0];
  const f = fold(s.id, false, 'h2', 'subject-head', [
    el('span', { class: 'subject-icon', 'aria-hidden': 'true' }, s.icon),
    el('span', { class: 'subject-name' }, s.name, el('small', null, ABOUT[s.id])), el('span', { class: 'subject-count' }, `${all.length} сэдэв`),
  ], () => s.chapters.map((c, i) => {
    // Цөөн сэдэвтэй хичээлийн бүлгүүд шууд дэлгээтэй; математик шиг олон сэдэвтэйд сүүлд үзсэн бүлэг л дэлгээтэй.
    const def = all.length <= 12 || (!!last && c.lessons.includes(last)), n = c.lessons.reduce((a, l) => a + starsOf(l.id), 0);
    // Математикийн «Нэмэлт лаб» өмнө нь долоо дахь хэсэг байсан. Хадгалсан төлөвийг нь хэвээр үлдээнэ.
    let key = `${s.id}-${i + 1}`;
    if (s.id === 'matematik' && i >= 6) key = c.lessons[0].id === 'm-9-1' ? 'matematik-7' : 'matematik-' + c.lessons[0].id;
    return el('div', { class: 'chapter' }, ...fold(key, def, 'h3', 'chapter-head', [el('span', { class: 'chapter-name' }, c.title), el('small', null, `${c.lessons.length} сэдэв${n ? ` · ${n}★` : ''}`)],
      () => [el('div', { class: 'lesson-grid' }, ...c.lessons.map(lessonCard))]).nodes);
  }));
  openSubject[s.id] = () => f.set(true);
  return el('section', { class: `subject ${s.theme}`, id: `s-${s.id}` }, ...f.nodes);
}
function lessonCard(l) {
  return el('a', { class: 'lesson-card' + (l.ready ? '' : ' soon'), href: `#/${l.id}` },
    topicImg(l.id, 'lc-img'),
    el('span', { class: 'lc-body' },
      el('span', { class: 'lc-top' }, l.page != null && el('span', { class: 'lc-page' }, `х. ${l.page}`), l.ready ? starRow(starsOf(l.id)) : el('span', { class: 'chip' }, 'Удахгүй')),
      el('span', { class: 'lc-title' }, l.title),
      el('span', { class: 'lc-idea' }, l.idea)));
}

/* ── хажуугийн цэс (компьютер) ── */
function sidebar(meta) {
  const s = SUBJECTS.find(x => x.id === meta.subject);
  return el('aside', { class: 'side', 'aria-label': `${s.name} — сэдвүүд` },
    el('a', { class: 'side-home', href: '#/' }, '‹ Бүх сэдэв'),
    el('p', { class: 'side-sub' }, `${s.icon} ${s.name}`),
    ...s.chapters.map(c => el('div', { class: 'side-ch' },
      el('p', { class: 'side-ch-t' }, c.title),
      ...c.lessons.map(l => el('a', { class: 'side-l' + (l.id === meta.id ? ' on' : '') + (l.ready ? '' : ' soon'), href: `#/${l.id}`, 'aria-current': l.id === meta.id ? 'page' : null },
        el('span', null, l.title), el('span', { class: 'side-st' }, l.ready ? `${starsOf(l.id)}★` : '·'))))));
}

/* ── хичээл ── */
async function renderLesson(id, z) {
  const routeHash = location.hash;
  const meta = findLesson(id);
  if (!meta) { renderHome(); return; }
  setScreen(meta.title); setTrack(meta.subject); tipsNow = GEN_TIPS;
  app.className = `app has-side ${meta.theme}${id === 'h-9-1' ? ' city-lesson' : ''}`;
  if (!meta.ready) { app.replaceChildren(topbar(), sidebar(meta), soonView(meta)); window.scrollTo(0, 0); return; }
  app.replaceChildren(topbar(), sidebar(meta), el('main', { class: 'lesson-main' }, el('p', { class: 'boot' }, 'Хичээл ачаалж байна…')));
  let L;
  try { L = (await import(`./lessons/${id}.js`)).default; }
  catch (e) {
    if (location.hash !== routeHash) return;
    console.error(e);
    app.querySelector('.lesson-main').replaceChildren(el('p', { class: 'boot' }, 'Хичээл ачаалахад алдаа гарлаа. Хуудсаа дахин ачаална уу.'));
    return;
  }
  if (location.hash !== routeHash) return;   // хэрэглэгч өөр тийш шилжсэн
  rec(id); mark(id);
  const math = meta.subject === 'matematik';
  tipsNow = [...L.concepts.map(c => `**${c.title}**\n${c.text}`), ...GEN_TIPS];
  if (math) tipsNow = [L.lab.hint, ...tipsNow.filter(t => !t.startsWith('3D лабораторид'))];
  const main = el('main', { class: 'lesson-main' }, lessonHead(meta, L), lessonNav(math || id === 'h-9-1'),
    el('div', { class: 'l-grid' }, labSection(L), ideasSection(L), examplesSection(L), practiceSection(L), quizSection(L), mistakesSection(L), summarySection(L)));
  app.replaceChildren(topbar(), sidebar(meta), main);
  const sideStars = app.querySelector('.side-l.on .side-st');
  refreshers.push(() => { sideStars.textContent = `${starsOf(id)}★`; });
  window.scrollTo(0, 0);
  mountLab(L, z);
  if (z) document.querySelector('.city-modes')?.scrollIntoView({block: 'start'});
}
function soonView(meta) {
  const ready = CATALOG.filter(l => l.ready);
  return el('main', { class: 'lesson-main soon-main' },
    el('header', { class: 'l-head' },
      topicImg(meta.id, 'head-img'),
      el('div', { class: 'l-crumbs' }, el('a', { href: '#/' }, '‹ Бүх сэдэв'), el('span', null, `${meta.subjectName} · ${meta.chapter.split('.')[0]}`)),
      el('h1', null, meta.title),
      meta.page != null && el('p', { class: 'l-page' }, `Сурах бичиг, х. ${meta.page}`)),
    el('section', { class: 'card' },
      aav('think', `Залуу минь, энэ хичээлийг удахгүй нэмнэ. Төлөвлөж буй 3D лаборатори: **${meta.idea.replace(/\.$/, '')}**.`),
      el('p', { class: 'muted' }, 'Одоо бэлэн хичээл:'),
      el('div', { class: 'lesson-grid' }, ...ready.map(lessonCard))));
}
function lessonHead(meta, L) {
  const stars = el('span');
  const upd = () => stars.replaceChildren(starRow(starsOf(meta.id), true));
  upd(); refreshers.push(upd);
  return el('header', { class: 'l-head' },
    topicImg(meta.id, 'head-img'),
    el('div', { class: 'l-crumbs' }, el('a', { href: '#/' }, '‹ Бүх сэдэв'), el('span', null, `${meta.subjectName} · ${L.chapter.split('.')[0]}`)),
    el('h1', null, L.title),
    el('div', { class: 'l-meta' }, stars, meta.page != null && el('span', { class: 'l-page' }, `Сурах бичиг, х. ${meta.page}`)),
    el('div', { class: 'l-head-row' },
      el('div', { class: 'goals' }, el('p', { class: 'goals-t' }, 'Энэ хичээлээр сурах зүйл:'), el('ol', null, ...L.goals.map(g => el('li', null, g)))),
      aav('hello', L.intro, 'head-aav')),
    el('p', { class: 'star-help' }, meta.subject === 'matematik'
      ? `5 од цуглуулаарай! Лабораторийн даалгавраа дуусгаад 1 од авна. Түвшин бүрд ${NEED} бодлого зөв бодоод нийт 3 од аваарай. Тестийн 5 асуултаас дор хаяж 4-т зөв хариулбал бас 1 од авна.`
      : 'Од: 3D лаборатори · Амархан · Дунд · Хүнд · Тест (5-аас 4+)'));
}
function lessonNav(compact) {
  const short = ['Лаб', 'Онол', 'Жишээ', 'Бодъё', 'Тест', 'Тойм'];
  const items = [['sec-lab', '🧪 3D лаборатори'], ['sec-ideas', '💡 Ойлголт'], ['sec-ex', '📝 Жишээ'], ['sec-practice', '✏️ Өөрөө бод'], ['sec-quiz', '✅ Тест'], ['sec-sum', '📋 Тойм']];
  return el('nav', { class: 'l-nav', 'aria-label': 'Хичээлийн хэсгүүд' },
    ...items.map(([id, t], i) => el('button', { class: 'chip-btn', type: 'button', onclick: () => scrollTo(document.getElementById(id)) },
      compact ? [el('span', { class: 'nav-long' }, t), el('span', { class: 'nav-short' }, short[i])] : t)));
}

function labSection(L) {
  return el('section', { class: 'card lab', id: 'sec-lab' },
    el('div', { class: 'card-head' }, el('h2', null, '🧪 3D лаборатори'), el('span', { class: 'muted small' }, L.lab.controls || 'Чирж эргүүлнэ · 2 хуруугаар томруулна · объект дээр дарна')),
    // Заавар тайзны дээр, удирдлага шууд доор — утсан дээр товч дарахад тайз харагдсаар байна.
    aav('point', L.lab.hint, 'lab-aav'),
    el('div', { class: 'stage-wrap' }, el('div', { class: 'stage', role: 'img', 'aria-label': L.lab.alt }), el('div', { class: 'stage-ui', 'aria-live': 'polite' })),
    el('div', { class: 'lab-panel' }));
}
function mountLab(L, z) {
  const sec = document.getElementById('sec-lab');
  if (!sec) return;
  const stage = sec.querySelector('.stage'), overlay = sec.querySelector('.stage-ui'), panel = sec.querySelector('.lab-panel');
  const completeLab = () => {
    const r = rec(L.id);
    if (r.lab) return;
    r.lab = true;
    mark(L.id);
    toast('★ 3D лабораторийн од авлаа!');
    sfx.star();
    confetti();
  };
  try { disposeLab = L.lab.mount({ lessonId: L.id, z, stage, overlay, panel, completeLab, fmt, R, sfx, scraper }); }
  catch (e) {
    console.error(e);
    stage.removeAttribute('role');
    stage.removeAttribute('aria-label');
    overlay.replaceChildren();
    panel.replaceChildren();
    stage.replaceChildren(el('p', { class: 'nogl', role: 'status' }, '3D дэлгэц энэ төхөөрөмж дээр ажиллахгүй байна. Бусад хэсгийг ашиглаж болно.'));
  }
}

/* ── «Аавын 30 секунд»: хичээлтэй холбоотой богино бичлэг. Нийтлэгдсэн өдрөөсөө эхлэн гарна; iframe-гүй, хөнгөн ── */
function filmsStrip(id) {
  const F = filmsFor(id);
  if (!F.length) return null;
  return el('div', { class: 'films no-print' },
    el('h3', null, '🎬 Аавын 30 секунд'),
    el('div', { class: 'films-row' }, ...F.map(f => el('a', { class: 'film', href: `https://www.youtube.com/shorts/${f.id}`, target: '_blank', rel: 'noopener', 'aria-label': `${f.t} YouTube дээр үзэх` },
      el('span', { class: 'film-pic' }, el('img', { src: `assets/films/${f.img}.webp`, alt: '', width: 180, height: 320, loading: 'lazy', decoding: 'async' }), el('span', { class: 'film-play', 'aria-hidden': 'true' }, '▶')),
      el('span', { class: 'film-t' }, f.t)))),
    el('p', { class: 'muted small' }, 'Товшвол YouTube дээр шинэ цонхонд нээгдэнэ.'));
}

function ideasSection(L) {
  return el('section', { class: 'card ideas', id: 'sec-ideas' },
    el('h2', null, '💡 Гол ойлголт'),
    el('div', { class: 'concepts' }, ...L.concepts.map(c => el('article', { class: 'concept' },
      el('span', { class: 'c-ico', 'aria-hidden': 'true' }, c.icon),
      el('div', null, el('h3', null, c.title), el('p', null, rich(c.text)))))),
    ...L.facts.map(f => el('div', { class: 'fact' }, el('p', { class: 'fact-t' }, f.label), el('p', { class: 'fact-x' }, rich(f.text)), f.note ? el('p', { class: 'fact-n' }, rich(f.note)) : null)), filmsStrip(L.id));
}

function examplesSection(L) {
  return el('section', { class: 'card examples', id: 'sec-ex' }, el('h2', null, '📝 Жишээ бодлого'), ...L.examples.map(exampleBlock));
}
function exampleBlock(ex, i) {
  let shown = 1;
  const list = el('ol', { class: 'steps', 'aria-live': 'polite' });
  const more = el('button', { class: 'btn ghost sm', type: 'button', onclick: () => { shown++; draw(); } }, 'Дараагийн алхам ▸');
  const all = el('button', { class: 'link-btn', type: 'button', onclick: () => { shown = ex.steps.length; draw(); } }, 'Бүгдийг харах');
  function draw() {
    list.append(...ex.steps.slice(list.childElementCount, shown).map(s => el('li', null, rich(s))));
    const done = shown >= ex.steps.length;
    more.hidden = done; all.hidden = done;
  }
  draw();
  return el('div', { class: 'example' }, el('h3', null, `${i + 1}. ${ex.title}`), list, el('div', { class: 'row' }, more, all));
}

function practiceSection(L) {
  let level = 'easy';
  const pos = { easy: 0, mid: 0, hard: 0 };
  const tabs = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Түвшин' });
  const panels = {};
  for (const k of LEVELS) {
    panels[k] = el('div', { class: 'p-body', id: 'practice-' + k, role: 'tabpanel', 'aria-labelledby': 'tab-' + k, tabindex: 0 });
    tabs.append(el('button', { role: 'tab', type: 'button', id: 'tab-' + k, 'aria-controls': panels[k].id,
      onkeydown: e => moveTab(e, k), onclick: () => {
        if (level === k) panels[k].querySelector('.q').focus();
        else select(k);
      } }));
  }
  function select(k, item, focusQuestion = true) {
    if (level !== k) panels[level].replaceChildren();
    level = k;
    drawTabs();
    next(item, focusQuestion);
  }
  function moveTab(e, k) {
    const i = LEVELS.indexOf(k), last = LEVELS.length - 1;
    let target;
    if (e.key === 'ArrowRight') target = i === last ? 0 : i + 1;
    else if (e.key === 'ArrowLeft') target = i === 0 ? last : i - 1;
    else if (e.key === 'Home') target = 0;
    else if (e.key === 'End') target = last;
    else return;
    e.preventDefault();
    if (LEVELS[target] !== level) select(LEVELS[target], null, false);
    tabs.children[target].focus();
  }
  function drawTabs() {
    const r = rec(L.id);
    LEVELS.forEach((k, i) => {
      const n = Math.min(r.lv[k] || 0, NEED), done = n >= NEED;
      const tab = tabs.children[i];
      panels[k].hidden = k !== level;
      tab.className = 'tab' + (k === level ? ' on' : '') + (done ? ' done' : '');
      tab.tabIndex = k === level ? 0 : -1;
      tab.setAttribute('aria-selected', String(k === level));
      tab.replaceChildren(
        el('span', { class: 'tab-st', 'aria-hidden': 'true' }, L.id.startsWith('m-') ? (done ? '★' : '☆') : '★'.repeat(LV_STARS[k])), ` ${LV_NAME[k]} `, el('span', { class: 'tab-n' }, done ? '✓' : `${n}/${NEED}`));
    });
  }
  function next(item, focusQuestion = true) {
    const body = panels[level];
    const list = L.practice[level];
    const it = item || list[pos[level]++ % list.length];
    body.replaceChildren(problemCard(L, it, level, drawTabs, () => next()));
    if (focusQuestion && body.isConnected) body.querySelector('.q').focus({ preventScroll: !!item });
  }
  refreshers.push(drawTabs);
  drawTabs(); next();
  const sec = el('section', { class: 'card practice', id: 'sec-practice' },
    el('h2', null, '✏️ Өөрөө бод'),
    el('p', { class: 'muted' }, L.id.startsWith('m-')
      ? `Түвшин бүрд ${NEED} бодлого зөв бодвол 1 од авна. Сонголттой бодлогод эхний оролдлогоор, тоон хариутай бодлогод гурван оролдлогын дотор зөв хариулаарай. Гацвал «Зөвлөгөө» товчийг дараарай.`
      : `Түвшин бүрд ${NEED} бодлого зөв бодвол од авна. Буруу бол Онлайн Аав зөвлөгөө өгнө.`),
    tabs, ...Object.values(panels));
  sec.openItem = (lv, item) => { select(lv, item); scrollTo(sec); };
  sec.openLevel = lv => { select(lv, null, false); panels[lv].querySelector('.q').focus({ preventScroll: true }); scrollTo(sec); };
  return sec;
}

// Зарим утасны тоон гарт хасах тэмдэг байдаггүй.
function signButton(L, input) {
  if (!L.id.startsWith('m-')) return null;
  return el('button', { type: 'button', class: 'btn ghost', 'aria-label': 'Тэмдэг солих', onclick: () => {
    if (input.disabled) return;
    const value = input.value.trim();
    input.value = /^[-−]/.test(value) ? value.slice(1) : '-' + value.replace(/^\+/, '');
    input.focus();
  } }, '±');
}
// Аравтын бутархайн сүүлийн цифр тоонд хөрвүүлэхэд алдагдахаас сэргийлнэ.
function answerMatches(id, v, p) {
  if (/^m-(?!1-)\d+-/.test(id) && p.tol == null) {
    const [whole, fraction = ''] = v.replace(',', '.').split('.');
    const digits = fraction.replace(/0+$/, '');
    const normalized = whole.replace(/^(-?)0+(?=\d)/, '$1') + (digits ? '.' + digits : '');
    return (normalized === '-0' ? '0' : normalized) === String(p.answer);
  }
  if (id.startsWith('m-1-') && p.tol == null)
    return /^-?\d+(?:[.,]0+)?$/.test(v) && Number(v.replace(',', '.')) === p.answer;
  return numOk(v, p.answer, p.tol);
}
const signed = v => v.trim().replace(/^−/, '-').replace(/^\+(?=\d)/, '');

function problemCard(L, it, level, onChange, onNext) {
  const p = it.gen(R);
  const diagram = p.diagram?.();
  let tries = 0, done = false, hints = 0;
  const fb = el('div', { class: 'fb', 'aria-live': 'polite' });
  const coach = el('div', { class: 'coach', 'aria-live': 'polite' });
  const solBox = el('div', { class: 'solution', 'aria-live': 'polite' });
  const hintBtn = el('button', { class: 'btn ghost', type: 'button', onclick: () => showHint(hints + 1, true) }, '💡 Зөвлөгөө');
  const actions = el('div', { class: 'p-actions' }, hintBtn, el('button', { class: 'link-btn', type: 'button', onclick: onNext }, 'Өөр бодлого ↻'));
  let answer;
  if (p.type === 'num') {
    const input = el('input', { class: 'ans', type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Хариу', placeholder: 'Хариу' });
    input.addEventListener('keydown', e => { if (e.key === 'Enter') check(input.value); });
    answer = el('div', { class: 'ans-row' }, input, signButton(L, input), p.unit ? el('span', { class: 'unit' }, p.unit) : null,
      el('button', { class: 'btn primary', type: 'button', onclick: () => check(input.value) }, 'Шалгах'));
  } else {
    answer = el('div', { class: 'choices' }, ...shuffle(p.choices.slice()).map(c =>
      el('button', { class: 'choice', type: 'button', onclick: e => check(c, e.currentTarget) }, ...parts(c))));
  }
  function showHint(n, asked) {
    hints = Math.min(n, p.hints.length);
    const lines = p.hints.slice(0, hints).map((t, i) => `💡 ${i + 1}: ${t}`).join('\n');
    coach.replaceChildren(aav(asked ? 'think' : 'again', L.id.startsWith('m-') ? lines : `${asked ? 'Залуу минь, ' : 'Дахиад нэг оролдоод үз. '}${lines}`, 'coach-aav'));
    if (hints >= p.hints.length) hintBtn.disabled = true;
  }
  function showSolution() {
    solBox.replaceChildren(el('p', { class: 'sol-t' }, 'Бодолт:'), el('ol', null, ...p.solution.map(s => el('li', null, rich(s)))));
  }
  function finish() {
    done = true;
    actions.replaceChildren(el('button', { class: 'btn primary', type: 'button', onclick: onNext }, 'Дараагийн бодлого →'));
    answer.querySelectorAll('button, input').forEach(b => { if (!b.classList.contains('ok')) b.disabled = true; });
  }
  function check(v, btn) {
    if (done) return;
    if (p.type === 'num' && L.id.startsWith('m-')) v = signed(v);
    if (p.type === 'num' && !isNum(v)) { fb.replaceChildren(el('span', { class: 'warn' }, 'Тоо бичээрэй.')); return; }
    const ok = p.type === 'num' ? answerMatches(L.id, v, p) : v === p.answer;
    diagram?.reveal(v);
    const r = rec(L.id);
    if (ok) {
      if (btn) btn.classList.add('ok');
      // Сонголттой бодлогод эхний оролдлогоор, тоон бодлогод бодолт гарахаас өмнө зөв бол тоологдоно.
      const counts = p.type === 'num' ? tries < 3 : tries === 0;
      if (r.wrong[it.key]) r.fixed[it.key] = true;
      if (counts) r.lv[level] = (r.lv[level] || 0) + 1;
      const gained = counts && r.lv[level] === NEED;
      sfx.ok(); if (gained) { setTimeout(sfx.star, 260); confetti(); }
      mark(L.id);
      fill(fb, el('span', { class: 'good' }, counts ? '✓ Зөв!' : '✓ Зөв! (Од авахын тулд дараагийнхыг эхний оролдлогоор олоорой.)'),
        gained ? el('span', { class: 'gain' }, ` ★ ${LV_NAME[level]} түвшний од!`) : null);
      coach.replaceChildren(aav('yay', gained ? `${R.pick(PRAISE)} ${LV_NAME[level]} түвшинг давлаа!` : R.pick(PRAISE), 'coach-aav'));
      if (btn && tries && !solBox.childElementCount) showSolution();
      finish(); onChange();
    } else {
      tries++;
      sfx.bad();
      if (btn) { btn.classList.add('bad'); btn.disabled = true; }
      r.wrong[it.key] = (r.wrong[it.key] || 0) + 1;
      delete r.fixed[it.key];
      mark(L.id);
      if (tries >= 3) {
        fb.replaceChildren(el('span', { class: 'no' }, '✗ Энэ удаа бодолтыг хамт харъя.'));
        coach.replaceChildren(aav('point', L.id.startsWith('m-') ? 'Бодолтыг алхам алхмаар уншаад дараагийн бодлогыг өөрөө бодоорой.' : 'Залуу минь, алдаа бол сурахын нэг хэсэг. Бодолтыг алхам алхмаар хар, дараагийнхыг өөрөө бодоорой.', 'coach-aav'));
        showSolution(); finish();
      } else if (btn && tries === p.choices.length - 1) {
        fb.replaceChildren(el('span', { class: 'no' }, '✗ Бодолтыг уншаад зөв хариуг сонгоорой.'));
        coach.replaceChildren();
        hintBtn.disabled = true;
        showSolution();
      } else {
        fb.replaceChildren(el('span', { class: 'no' }, tries === 1 ? '✗ Буруу байна.' : '✗ Дахиад нэг удаа!'));
        showHint(tries, false);
      }
      if (p.diagnose) fb.append(el('div', null, p.diagnose(Number(v.replace(',', '.')))));
      onChange();
    }
  }
  return el('div', { class: 'problem' },
    el('p', { class: 'p-tag' }, L.id.startsWith('m-') ? `${LV_NAME[level]} · ${it.title}` : `${'★'.repeat(LV_STARS[level])} ${LV_NAME[level]}`),
    el('p', { class: 'q', tabindex: -1 }, rich(p.q)), diagram, answer, fb, coach, solBox, actions);
}

function quizSection(L) {
  const sec = el('section', { class: 'card quiz', id: 'sec-quiz' });
  const ALL = L.quiz.map((_, k) => k);
  let list = ALL, i = 0, score = 0, wrong = [];   // list: асуух асуултын дугаарууд (бүтэн тест, эсвэл зөвхөн алдсан нь)
  const start = only => { list = only || ALL; i = 0; score = 0; wrong = []; ask(); };
  function intro() {
    const best = rec(L.id).quiz;
    fill(sec, el('h2', null, '✅ Шалгах тест'),
      el('p', { class: 'muted' }, `${L.quiz.length} асуулт. 5-аас 4 ба түүнээс дээш зөв бол од авна.`),
      best != null ? el('p', null, `Өмнөх хамгийн сайн дүн: ${best}/${L.quiz.length}`) : null,
      el('button', { class: 'btn primary', type: 'button', onclick: () => start() }, best != null ? 'Дахин өгөх' : 'Тест эхлэх'));
  }
  function ask() {
    if (i >= list.length) { finish(); return; }
    const at = list[i], q = L.quiz[at];
    const fb = el('div', { class: 'fb', 'aria-live': 'polite' });
    const nextBtn = el('button', { class: 'btn primary', type: 'button', hidden: true, onclick: () => { if (answered) { i++; ask(); } } }, i + 1 < list.length ? 'Дараагийн асуулт →' : 'Дүн харах →');
    let answered = false;
    const body = el('div', { class: 'problem' });
    function answer(v, btn) {
      if (answered) return;
      if (q.type === 'num' && L.id.startsWith('m-')) v = signed(v);
      if (q.type === 'num' && !isNum(v)) { fb.replaceChildren(el('span', { class: 'warn' }, 'Тоо бичээрэй.')); return; }
      answered = true;
      const ok = q.type === 'num' ? answerMatches(L.id, v, q) : v === q.answer;
      if (ok) score++; else wrong.push(at);
      if (ok) sfx.ok(); else sfx.bad();
      if (btn) btn.classList.add(ok ? 'ok' : 'bad');
      body.querySelectorAll('.choice').forEach(b => { b.disabled = true; if (b.textContent === q.answer) b.classList.add('ok'); });
      body.querySelectorAll('input').forEach(b => { b.disabled = true; });
      fb.replaceChildren(el('span', { class: ok ? 'good' : 'no' }, ok ? '✓ Зөв!' : `✗ Зөв хариу: ${q.type === 'num' ? `${q.answer} ${q.unit || ''}`.trim() : q.answer}`),
        el('p', { class: 'explain' }, rich(q.explain)));
      nextBtn.hidden = false;
      nextBtn.focus();
    }
    let ansEl;
    if (q.type === 'num') {
      const inp = el('input', { class: 'ans', type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Хариу', placeholder: 'Хариу' });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') answer(inp.value); });
      ansEl = el('div', { class: 'ans-row' }, inp, signButton(L, inp), q.unit ? el('span', { class: 'unit' }, q.unit) : null,
        el('button', { class: 'btn primary', type: 'button', onclick: () => answer(inp.value) }, 'Хариулах'));
    } else {
      ansEl = el('div', { class: 'choices' }, ...shuffle(q.choices.slice()).map(c => el('button', { class: 'choice', type: 'button', onclick: e => answer(c, e.currentTarget) }, ...parts(c))));
    }
    body.append(
      el('div', { class: 'quiz-dots', 'aria-label': `Асуулт ${i + 1}/${list.length}` }, ...list.map((k, j) => el('span', { class: 'dot' + (j < i ? (wrong.includes(k) ? ' bad' : ' ok') : j === i ? ' on' : '') }))),
      el('p', { class: 'q', tabindex: -1 }, `${i + 1}. `, rich(q.q)), ansEl, fb, nextBtn);
    sec.replaceChildren(el('h2', null, '✅ Шалгах тест'), body);
    body.querySelector('.q').focus();
  }
  function finish() {
    const r = rec(L.id), full = list === ALL, n = list.length, before = starsOf(L.id);
    if (full) r.quiz = Math.max(r.quiz ?? 0, score);
    wrong.forEach(k => { const key = `q${k}`; r.wrong[key] = (r.wrong[key] || 0) + 1; delete r.fixed[key]; });
    list.forEach(k => { if (!wrong.includes(k) && r.wrong[`q${k}`]) r.fixed[`q${k}`] = true; });
    mark(L.id);
    const good = full ? score >= 4 : score === n, gain = starsOf(L.id) - before;
    if (good) { sfx.fanfare(); confetti(); }
    const msg = !full ? (good ? 'Бүх алдаагаа заслаа! Ингэж л сурдаг юм.' : 'Тайлбарыг нь дахиад нэг удаа уншаад оролдоорой. Чи чадна!')
      : score === n ? 'Төгс! Бүгдэд нь зөв хариуллаа 🎉 Аав нь чамаар бахархаж байна!' : good ? (gain ? 'Мундаг! Тестийн од авлаа ★' : 'Мундаг! Тестийн од чинь хэвээрээ ★') : 'Залуу минь, бага зэрэг давтаад дахин оролдоорой. Чи чадна!';
    const [go, act] = nextStep(r);
    fill(sec, el('h2', null, '✅ Шалгах тест'),
      el('div', { class: 'score', role: 'heading', 'aria-level': 3, tabindex: -1, 'aria-label': `Тестийн дүн. ${n} асуултаас ${score} зөв.${gain > 0 ? ` ${gain} од нэмэгдлээ.` : ''} ${msg.replace(/[★🎉]/gu, '')}` },
        el('b', null, `${score}/${n}`), gain > 0 ? el('span', { class: 'score-gain' }, `+${gain} ★`) : null),
      aav(good ? 'yay' : 'again', msg),
      el('div', { class: 'row quiz-next' },
        typeof act === 'string' ? el('a', { class: 'btn primary', href: act }, go) : el('button', { class: 'btn primary', type: 'button', onclick: act }, go),
        go === AGAIN ? null : el('button', { class: 'btn ghost', type: 'button', onclick: () => start() }, 'Дахин өгөх')));
    sec.querySelector('.score').focus();
  }
  // Тестийн дараах ганц гол алхам: алдаа → дутуу түвшин → 3D лаб → дараагийн сэдэв
  const AGAIN = 'Тестээ дахин өгөх';
  function nextStep(r) {
    const bad = wrong.slice();
    if (bad.length) return [bad.length === 1 ? 'Алдсан асуултаа давтъя' : `Алдсан ${bad.length} асуултаа давтъя`, () => start(bad)];
    if ((r.quiz ?? 0) < 4) return [AGAIN, () => start()];
    const lv = LEVELS.find(k => (r.lv[k] || 0) < NEED);
    if (lv) return [`${LV_NAME[lv]} түвшний бодлого`, () => document.getElementById('sec-practice').openLevel(lv)];
    if (!r.lab && document.querySelector('#sec-lab canvas')) return ['3D лабораторийн даалгавар', () => scrollTo(document.getElementById('sec-lab'))];
    const me = CATALOG.findIndex(l => l.id === L.id), next = CATALOG.slice(me + 1).find(l => l.ready && l.subject === CATALOG[me].subject);
    return next ? [`Дараагийн сэдэв: ${next.title}`, `#/${next.id}`] : ['Бүх сэдэв', '#/'];
  }
  intro();
  return sec;
}

function findItem(L, k) {
  for (const lv of LEVELS) { const it = L.practice[lv].find(x => x.key === k); if (it) return { title: it.title, level: lv, it }; }
  const qi = /^q\d+$/.test(k) ? L.quiz[+k.slice(1)] : null;
  return qi ? { title: `Тест: ${qi.q.replace(/\*\*/g, '')}`, quiz: true } : null;
}
function mistakesSection(L) {
  const sec = el('section', { class: 'card mistakes', id: 'sec-mist' });
  function draw() {
    const r = rec(L.id);
    const items = Object.entries(r.wrong).filter(([, n]) => n > 0).map(([k, n]) => ({ k, n, item: findItem(L, k), fixed: !!r.fixed[k] }))
      .filter(x => x.item).sort((a, b) => (a.fixed - b.fixed) || (b.n - a.n));
    sec.replaceChildren(el('h2', null, '📒 Алдааны дэвтэр'),
      items.length
        ? el('ul', { class: 'mist-list' }, ...items.map(x => el('li', { class: x.fixed ? 'fixed' : null },
            el('span', { class: 'mist-t' }, x.fixed ? '✓ ' : '', ...parts(x.item.title)),
            el('span', { class: 'mist-n' }, `${x.n} удаа`),
            x.item.quiz
              ? el('button', { class: 'btn ghost sm', type: 'button', onclick: () => scrollTo(document.getElementById('sec-quiz')) }, 'Тест')
              : el('button', { class: 'btn ghost sm', type: 'button', onclick: () => document.getElementById('sec-practice').openItem(x.item.level, x.item.it) }, 'Ижил төрлийн бодлого бодох'))))
        : aav('yay', 'Одоогоор алдаа алга. Буруу бодсон бодлогын төрөл, алдсан тестийн асуулт энд харагдана. Ижил төрлийн бодлого бодож давтаарай.'));
  }
  refreshers.push(draw);
  draw();
  return sec;
}

const isOwn = u => u.startsWith('#/') || u.startsWith('bie.html');   // лабын өөрийн хуудас
function summarySection(L) {
  return el('section', { class: 'card summary', id: 'sec-sum' },
    el('div', { class: 'card-head' }, el('h2', null, '📋 Тойм'), el('button', { class: 'btn ghost sm no-print', type: 'button', onclick: () => window.print() }, '🖨 Хэвлэх')),
    el('ul', { class: 'sum-list' }, ...L.summary.map(s => el('li', null, rich(s)))),
    el('h3', null, 'Нэр томьёо'),
    el('dl', { class: 'gloss' }, ...L.glossary.flatMap(([t, d]) => [el('dt', null, t), el('dd', null, d)])),
    L.links && L.links.length ? el('div', { class: 'links no-print' }, el('h3', null, '🔗 Цааш судлах'),
      el('ul', null, ...L.links.map(k => el('li', null, el('a', isOwn(k.url) ? { href: k.url } : { href: k.url, target: '_blank', rel: 'noopener' }, k.title), k.note ? ` — ${k.note}` : ''))),
      L.links.some(k => !isOwn(k.url)) ? el('p', { class: 'muted small' }, 'Симуляц: PhET Interactive Simulations, University of Colorado Boulder (', el('a', { href: 'https://phet.colorado.edu/en/licensing', target: '_blank', rel: 'noopener' }, 'CC BY-NC'), '). Гадаад сайт шинэ цонхонд нээгдэнэ.') : null) : null);
}

/* ── эцэг эхэд ── */
const dateStr = t => { const d = new Date(t); return `${d.getMonth() + 1}-р сарын ${d.getDate()}`; };
function renderParent() {
  setScreen('Эцэг эхэд'); setTrack('lab'); tipsNow = GEN_TIPS;
  app.className = 'app';
  const rows = CATALOG.map(l => {
    const r = state.lessons[l.id];
    const open = r ? Object.entries(r.wrong).filter(([k, n]) => n > 0 && !(r.fixed || {})[k]).length : 0;
    return el('tr', null,
      el('td', null, el('span', { class: 'p-sub' }, l.subjectName), el('br'), l.title),
      el('td', null, l.ready ? starRow(starsOf(l.id)) : el('span', { class: 'muted' }, 'удахгүй')),
      el('td', null, r && r.quiz != null ? `${r.quiz}/5` : '—'),
      el('td', null, open ? String(open) : '—'),
      el('td', null, r && r.last ? dateStr(r.last) : '—'));
  });
  app.replaceChildren(topbar(), el('main', { class: 'parent' },
    el('h1', null, '👪 Эцэг эхэд'),
    el('p', { class: 'muted' }, 'Ахиц зөвхөн энэ төхөөрөмж дээр хадгалагдана. Хүүхэд утас, компьютер хоёуланг ашигладаг бол «⇄ Ахиц шилжүүлэх»-ээр нэгтгэнэ.'),
    el('div', { class: 'table-wrap' }, el('table', null,
      el('thead', null, el('tr', null, ...['Сэдэв', 'Од', 'Тест', 'Засаагүй алдаа', 'Сүүлд'].map(t => el('th', null, t)))),
      el('tbody', null, ...rows))),
    el('p', { class: 'muted small' }, `Од: 3D лаборатори, Амархан, Дунд, Хүнд түвшин (тус бүрд ${NEED} зөв бодлого), тест (5-аас 4+). Нийт: ${totalStars()} / ${CATALOG.length * 5}.`)));
}

/* ── чиглүүлэгч ── */
function route() {
  const hsh = location.hash;
  if (hsh.startsWith('#ahits=')) { importFromLink(hsh.slice(7)); return; }
  if (hsh === '#/ehtseg-eh') { renderParent(); return; }
  const hit = hsh.match(/^#\/h-9-1\/(\d{1,3})$/);
  if (hit && elements[+hit[1] - 1]) { renderLesson('h-9-1', +hit[1]); return; }
  const m = hsh.match(/^#\/([fbhm]-\d+-\d+)$/);
  if (m) { renderLesson(m[1]); return; }
  renderHome();
}
const hideHelper = helper();
window.addEventListener('hashchange', route);
// Товч, карт дарахад жижиг «тик» (зөв/буруу шалгах товчинд өөрийн дуу бий).
document.addEventListener('click', e => {
  const b = e.target.closest('button, a.lesson-card, a.find-card, a.find-back, a.today-card, a.side-l, a.btn');
  if (!b || b.disabled || b.classList.contains('choice') || b.classList.contains('icon')) return;
  if (b.closest('.ans-row')) return;
  sfx.click();
}, true);
route();
