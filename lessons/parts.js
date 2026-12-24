// Хичээлүүдийн 3D лабын нийтлэг жижиг хэсгүүд (12-24): материал, шошго, хоолой, хөрс, тэнгэр, товчны бүлэг.
import { THREE, h, canvasTexture } from './kit.js';

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
export const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
export const glassy = (color, op, o = {}) => std(color, { transparent: true, opacity: op, roughness: 0.04, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide, ...o });
export const put = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
export const V = (...a) => new THREE.Vector3(...a);
export const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const mesh = (geo, mat, x, y, z) => put(new THREE.Mesh(geo, mat), x, y, z);
export const box = (w, hh, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, hh, d), mat, x, y, z);
export const cyl = (r1, r2, H, mat, x, y, z, n = 36) => mesh(new THREE.CylinderGeometry(r1, r2, H, n), mat, x, y, z);
export const ball = (r, mat, x, y, z) => mesh(new THREE.SphereGeometry(r, 36, 26), mat, x, y, z);
export const lathe = (pts, mat, n = 56) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), mat);
// Гөлгөр муруй хажуутай эргэлтийн бие (чийдэн, колбо): цэгүүдийн дундуур сплайн татна
export const smooth = (pts, mat, n = 56, k = 40) => new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(k).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), n), mat);
export const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => (p.isVector3 ? p : V(...p))));
export const tube = (pts, r, mat, n = 40, k = 12) => new THREE.Mesh(new THREE.TubeGeometry(curve(pts), n, r, k), mat);
export const quiet = o => { o.traverse(x => { x.raycast = () => {}; x.userData.noShadow = true; }); return o; };   // дарагдахгүй, сүүдэргүй чимэг

// Бичвэртэй шошго — үргэлж камер руу харна
export function label(w = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = 64;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.renderOrder = 12; sp.raycast = () => {};
  sp.write = (txt, color = '#ffffff', size = 0.26) => {
    const g = c.getContext('2d'); g.clearRect(0, 0, w, 64); g.font = 'bold 40px Nunito, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(7,11,31,.92)'; g.strokeText(txt, w / 2, 34); g.fillStyle = color; g.fillText(txt, w / 2, 34); tex.needsUpdate = true; sp.scale.set((size * w) / 64, size, 1);
    return sp;
  };
  return sp;
}
// Зөөлөн үүлэнцэр (уур, утаа): sprites(n) — тусдаа тунгалгаа өөрчилдөг ширхгүүд
export function puffs(n, color = 0xffffff) {
  const t = canvasTexture(64, 64, g => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.45, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  return Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, opacity: 0, depthWrite: false })); s.raycast = () => {}; return s; });
}
// Зам дагаж урсах гэрэлтэй бөөмс. paint(u) — замын хувьд (0…1) өнгө
export function stream(scene, pts, { n = 40, r = 0.03, speed = 0.25, paint, seed = 7, depth = true } = {}) {
  const NP = 64, P = curve(pts).getSpacedPoints(NP - 1), R = rng(seed), d = new THREE.Object3D(), im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 9), glow(0xffffff, { transparent: true, opacity: 0.95, depthTest: depth }), n);
  im.frustumCulled = false; im.raycast = () => {}; im.renderOrder = 6; im.userData.noShadow = true; scene.add(im);
  const it = Array.from({ length: n }, (_, i) => ({ u: (i / n + R() * 0.02) % 1, s: speed * (0.9 + 0.2 * R()), a: R() * 6.28 })); let vis = 0;
  return { im, tick(dt, on, k = 1) {
    vis += ((on ? 1 : 0) - vis) * Math.min(1, dt * 4); im.visible = vis > 0.02; if (!im.visible) return;
    it.forEach((q, i) => { q.u = (q.u + q.s * k * dt) % 1; const f = q.u * (NP - 1), j = Math.min(NP - 2, Math.floor(f)); d.position.lerpVectors(P[j], P[j + 1], f - j); d.position.x += Math.cos(q.a) * r * 0.7; d.position.y += Math.sin(q.a) * r * 0.7; d.scale.setScalar(vis * Math.min(1, q.u * 16, (1 - q.u) * 16)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); if (paint) im.setColorAt(i, paint(q.u)); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  } };
}
// Нуга, толгод, үүл
export function meadow(scene, { grass = ['#3d8a4a', '#4c9a50', '#347a42', '#5fae58', '#2f6f3e'], hills = true, r = 15, y = -0.16 } = {}) {
  const t = canvasTexture(256, 256, (g, w) => { g.fillStyle = grass[0]; g.fillRect(0, 0, w, w); const q = rng(12); for (let i = 0; i < 5000; i++) { g.fillStyle = grass[1 + (i % 4)]; g.globalAlpha = 0.55; g.fillRect(q() * w, q() * w, 1.6, 4.5); } }); t.repeat.set(12, 12);
  const m = mesh(new THREE.CircleGeometry(r, 64), std(0xffffff, { map: t, roughness: 1 }), 0, y, 0); m.rotation.x = -Math.PI / 2; m.raycast = () => {}; scene.add(m);
  if (hills) for (const [x, z, a, b, c] of [[-6.5, -10, 5.4, 2.0, 0x3f8f63], [6, -10.5, 6.2, 2.5, 0x37805c], [0, -13, 8.6, 3.3, 0x5a93a8], [-12, -5, 5, 1.8, 0x46986a], [12, -4, 5, 1.7, 0x46986a]]) { const q = quiet(mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), std(c, { roughness: 1 }), x, y - 0.05, z)); q.scale.set(a, b, a * 0.6); scene.add(q); }
  const clouds = [[-3.8, 4.1, -7, 0.85], [4.2, 4.7, -8, 1.05], [-7, 3.4, -6.5, 0.6]].map(([x, cy, z, s]) => { const g = new THREE.Group(), cm = std(0xffffff, { roughness: 1, emissive: 0x9fc4e6, emissiveIntensity: 0.35 }); for (const [a, b, q] of [[-0.8, 0, 0.45], [-0.25, 0.2, 0.62], [0.4, 0.1, 0.55], [0.95, -0.03, 0.36]]) { const e = ball(q, cm, a, b, 0); e.scale.y = 0.72; g.add(e); } g.scale.setScalar(s); scene.add(quiet(put(g, x, cy, z))); g.userData.x = x; return g; });
  return t => clouds.forEach((c, i) => { c.position.x = c.userData.x + 0.35 * Math.sin(t * 0.08 + i); });
}
// Камерыг зөөлөн шилжүүлэгч
export function flyer(S, reduced) {
  let a = null;
  return { to([p, t]) { a = { t: reduced ? 1 : 0, p0: S.camera.position.clone(), t0: S.controls.target.clone(), p1: V(...p), t1: V(...t) }; },
    tick(dt) { if (!a) return; a.t = Math.min(1, a.t + dt / 0.9); const e = a.t < 0.5 ? 2 * a.t * a.t : 1 - (-2 * a.t + 2) ** 2 / 2; S.camera.position.lerpVectors(a.p0, a.p1, e); S.controls.target.lerpVectors(a.t0, a.t1, e); if (a.t >= 1) a = null; } };
}
// ── самбарын хэсгүүд ──
export const tabsUI = (el, items, cur, on) => el.replaceChildren(...items.map(([k, t, sub]) => h('button', { class: 'seg' + (cur === k ? ' on' : ''), role: 'tab', 'aria-selected': String(cur === k), type: 'button', onclick: () => { if (cur !== k) on(k); } }, t, h('small', null, sub))));
export const gridUI = (el, items, cur, on) => el.replaceChildren(...items.map(o => h('button', { class: 'mat' + (cur === o.k ? ' on' : ''), type: 'button', 'aria-pressed': String(cur === o.k), onclick: () => { if (cur !== o.k) on(o.k); } }, o.css ? h('i', { style: `background:${o.css}` }) : null, o.t)));
// q — асуулт, opts [[түлхүүр, бичвэр]], ok — зөв хариулсан түлхүүр (түгжинэ), msg — ✓ / ✗-ээр эхэлсэн мөр
export function askUI(el, q, opts, { msg = '', ok = '', on } = {}) {
  el.style.display = '';
  el.replaceChildren(...[h('p', { class: 'classify-q' }, q), h('div', { class: 'classify-row' }, ...opts.map(([k, t]) => h('button', { class: 'choice' + (ok && ok === k ? ' ok' : ''), type: 'button', disabled: ok ? true : null, onclick: () => on(k) }, t))), msg ? h('p', { class: msg[0] === '✓' ? 'good-line' : 'bad-line' }, msg) : null].filter(Boolean));
}
export const tableUI = (el, head, rows, note) => el.replaceChildren(h('table', null, h('thead', null, h('tr', null, ...head.map(t => h('th', null, t)))), h('tbody', null, ...rows.map(r => h('tr', { class: r.on ? 'on' : null }, ...r.cells.map(c => h('td', null, c)))))), h('p', { class: 'disc-note' }, note));
export const showEl = (e, on, d = '') => { e.style.display = on ? d : 'none'; };
