// Биологийн хичээлүүдийн 3D загварууд — энгийн хэлбэрээр угсарсан хүүхэлдэйн хэв маяг.
// Бүгд (0,0,0) дээр зогсож, ~0.8 өндөртэй, +z (камер) руу харна. userData-д хөдөлгөөнт хэсэг (толгой, цэцэг, загас, нахиа, дөл).
// 12-09: нарийвчлал нэмэв — гөлгөр бөмбөрцөг, нүдний гялбаа, дотор чих, сахал, наранцэцгийн үрийн алтан спираль,
// давхар дэлбээ, навчны судал, загасны сэрвээ ба аквариумын хайрга, зургаан талт талст, мөөгний хавтас г.м.
// Хэмжээ, байрлал, userData өмнөхтэйгөө ижил — хичээлүүдийн код өөрчлөгдөхгүй.
import { THREE, canvasTexture } from './kit.js';
import { sculpt, furry, once, ell, limb, smin, smax } from './sculpt.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 32, 24), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const black = () => std(0x1d2242, { roughness: 0.25 });
const shine = () => new THREE.MeshBasicMaterial({ color: 0xffffff });
// Нүд: хар хүүхэн хараа + цагаан гялбаа (амьд харагдуулна). d — гялбааны чиглэл (нүдний радиусаар)
function eye(parent, r, x, y, z, d = [0.3, 0.35, 0.75]) {
  parent.add(ball(r, black(), x, y, z));
  parent.add(ball(r * 0.34, shine(), x + r * d[0], y + r * d[1], z + r * d[2]));
}
const tubeAlong = (pts, r, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 16, r, 6), mat);

// Хээтэй гадаргуу (файлгүй, тогтмол үртэй): fur — богино үс, feather — өдний давхарга, scale — хайрс, speck — толбо
function pattern(kind, base, dark, light, rep = [3, 2]) {
  const t = canvasTexture(256, 256, (c, w, hh) => {
    c.fillStyle = base; c.fillRect(0, 0, w, hh);
    let s = 11;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    if (kind === 'fur') {
      c.lineCap = 'round'; c.lineWidth = 1.3;
      for (let i = 0; i < 1900; i++) {
        const x = rnd() * w, y = rnd() * hh, a = Math.PI / 2 + (rnd() - 0.5) * 0.9, l = 4 + rnd() * 7;
        c.globalAlpha = 0.22 + rnd() * 0.35; c.strokeStyle = rnd() < 0.5 ? dark : light;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
      }
    } else if (kind === 'feather' || kind === 'scale') {
      const r = kind === 'feather' ? 14 : 9;
      c.lineWidth = kind === 'feather' ? 2 : 1.4;
      for (let row = 0, y = 0; y < hh + r; row++, y += r * 0.9) {
        for (let x = (row % 2) * r; x < w + r; x += r * 2) {
          c.globalAlpha = 0.5; c.fillStyle = rnd() < 0.5 ? light : base;
          c.beginPath(); c.arc(x, y, r, 0, Math.PI); c.fill();
          c.globalAlpha = 0.6; c.strokeStyle = dark;
          c.beginPath(); c.arc(x, y, r, 0, Math.PI); c.stroke();
        }
      }
    } else {
      for (let i = 0; i < 160; i++) {
        c.globalAlpha = 0.35 + rnd() * 0.4; c.fillStyle = rnd() < 0.7 ? dark : light;
        c.beginPath(); c.arc(rnd() * w, rnd() * hh, 1.5 + rnd() * 4, 0, Math.PI * 2); c.fill();
      }
    }
    c.globalAlpha = 1;
  });
  t.repeat.set(rep[0], rep[1]);
  return t;
}
const tex = (kind, base, dark, light, o = {}, rep) => std(0xffffff, { map: pattern(kind, base, dark, light, rep), ...o });

// Туулай — монгол бор туулай: баримлын гадаргуу + үс. Суугаа байрлал. userData: head, jaw, ears, tail, nose, eyes, live(t).
const RAB = { back: new THREE.Color('#9c7a50'), flank: new THREE.Color('#c39c6c'), cream: new THREE.Color('#f7efe0'), dark: new THREE.Color('#2a2019'), pink: new THREE.Color('#f0a9a0').multiplyScalar(1.5), warm: new THREE.Color('#ad7f4c') };
const sat = v => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const LID = -0.78;   // зовхины тайван байрлал
const rabBody = () => once('rab-body', () => sculpt((x, y, z) => {
  const ax = Math.abs(x);
  let d = smin(ell(x, y, z, 0, 0.225, -0.13, 0.168, 0.2, 0.2), ell(x, y, z, 0, 0.245, 0.055, 0.122, 0.17, 0.135), 0.13);            // бөгс, цээж
  d = smin(d, limb(x, y, z, 0, 0.33, 0.06, 0, 0.45, 0.115, 0.115, 0.085), 0.09);                                                    // хүзүү
  d = smin(d, ell(ax, y, z, 0.128, 0.15, -0.115, 0.066, 0.125, 0.14), 0.035);                                                       // гуя
  d = smin(d, limb(ax, y, z, 0.15, 0.032, -0.13, 0.142, 0.028, 0.085, 0.036, 0.031), 0.03);                                         // арын урт тавхай
  d = smin(d, limb(ax, y, z, 0.07, 0.2, 0.105, 0.058, 0.045, 0.165, 0.05, 0.028), 0.045);                                           // урд хөл
  d = smin(d, ell(ax, y, z, 0.057, 0.026, 0.187, 0.03, 0.024, 0.042), 0.022);                                                       // урд сарвуу
  return smax(d, -y + 0.004, 0.01);                                                                                                 // ул нь хавтгай
}, [-0.25, -0.02, -0.38], [0.25, 0.56, 0.27], 0.0135, (p, n, c) => {
  const ax = Math.abs(p.x), under = ss(0.15, -0.65, n.y) * ss(0.36, 0.2, p.y), chest = ss(0.06, 0.15, p.z) * ss(0.075, 0.02, ax) * ss(0.38, 0.28, p.y), foot = ss(0.075, 0.03, p.y);
  c.copy(RAB.flank).lerp(RAB.back, ss(0.05, 0.75, n.y) * ss(0.16, 0.34, p.y)).lerp(RAB.cream, Math.max(under, chest * 0.95, foot * 0.8));
  c.lerp(RAB.warm, ss(0.34, 0.42, p.y) * ss(0.02, -0.06, p.z) * 0.6);                                                               // шилний шаргал үс
  return 0.03 - 0.02 * foot + 0.012 * chest + 0.006 * ss(-0.1, -0.28, p.z);
}));
const rabHead = () => once('rab-head', () => sculpt((x, y, z) => {
  const ax = Math.abs(x);
  let d = ell(x, y, z, 0, 0.018, -0.012, 0.098, 0.094, 0.112);
  d = smin(d, limb(x, y, z, 0, 0.018, 0.05, 0, -0.012, 0.122, 0.074, 0.042), 0.05);                                                 // хонхор хамрын нуруу
  d = smin(d, ell(ax, y, z, 0.042, -0.036, 0.055, 0.055, 0.05, 0.062), 0.04);                                                       // хацар
  d = smin(d, ell(ax, y, z, 0.02, -0.03, 0.128, 0.026, 0.024, 0.03), 0.02);                                                         // хоншоор
  d = smax(d, -ell(ax, y, z, 0.1, 0.026, 0.056, 0.02, 0.027, 0.03), 0.02);                                                          // нүдний ухаас
  d = smax(d, -limb(x, y, z, 0, -0.03, 0.168, 0, -0.056, 0.15, 0.0035, 0.0035), 0.012);                                             // уруулын заадас
  return d;
}, [-0.15, -0.13, -0.17], [0.15, 0.15, 0.2], 0.0085, (p, n, c) => {
  const ax = Math.abs(p.x), eye = Math.hypot(ax - 0.092, p.y - 0.026, p.z - 0.056);
  c.copy(RAB.flank).lerp(RAB.back, ss(0.0, 0.7, n.y));
  c.lerp(RAB.cream, Math.max(ss(-0.02, -0.075, p.y) * 0.95, ss(0.05, 0.032, eye) * 0.6, ss(0.105, 0.15, p.z) * ss(0.004, -0.02, p.y) * 0.9));
  const nose = ss(0.026, 0.012, Math.hypot(ax * 0.8, p.y + 0.004, p.z - 0.168));
  return (0.017 + 0.012 * ss(0.03, -0.09, p.z) + 0.008 * ss(-0.03, -0.08, p.y)) * (1 - nose) * (0.45 + 0.55 * ss(0.17, 0.09, p.z)) * ss(0.03, 0.05, eye);
}));
const rabEar = () => once('rab-ear', () => sculpt((x, y, z) => {
  const bend = z + 0.35 * (y - 0.12) * (y - 0.12), w = 0.024 + 0.026 * Math.sin(Math.PI * Math.min(1, Math.max(0, y / 0.32)) ** 0.8);
  let d = ell(x, y, bend, 0, 0.155, 0, w * 0.98, 0.175, 0.02);
  d = smin(d, limb(x, y, z, 0, -0.02, 0, 0, 0.05, 0, 0.03, 0.024), 0.03);
  return smax(d, -ell(x, y, bend, 0, 0.165, 0.021, w * 0.68, 0.142, 0.017), 0.008);
}, [-0.07, -0.06, -0.06], [0.07, 0.35, 0.05], 0.0068, (p, n, c) => {
  const b = p.z + 0.35 * (p.y - 0.12) ** 2, inner = ss(0.2, 0.6, n.z) * ss(0.0, 0.05, p.y) * ss(0.3, 0.27, p.y) * ss(0.034, 0.024, Math.abs(p.x)) * ss(0.018, 0.012, b);
  c.copy(RAB.back).lerp(RAB.dark, ss(0.245, 0.29, p.y)).lerp(RAB.pink, inner);
  return inner > 0.85 ? 0 : 0.0095 * (1 - inner);
}));
const rabTail = () => once('rab-tail', () => sculpt((x, y, z) => ell(x, y, z, 0, 0, 0, 0.042, 0.046, 0.04), [-0.07, -0.07, -0.07], [0.07, 0.07, 0.07], 0.01, (p, n, c) => {
  c.copy(RAB.cream).lerp(RAB.dark, ss(0.35, 0.8, n.y) * 0.75);
  return 0.034;
}));

export function rabbit() {
  const g = new THREE.Group();
  const body = furry(rabBody(), { lay: [0, -0.7, -0.75], freq: 165 }); g.add(body);
  const tail = new THREE.Group(); tail.position.set(0, 0.205, -0.335); tail.add(furry(rabTail(), { lay: [0, 0.2, -0.2], freq: 150 })); g.add(tail);
  const head = new THREE.Group(); head.position.set(0, 0.505, 0.15); g.add(head);
  head.add(furry(rabHead(), { lay: [0, -0.15, -1.0], freq: 210 }));
  // чих: угаасаа эргэнэ
  const ears = [-1, 1].map(s => {
    const e = new THREE.Group(); e.position.set(s * 0.045, 0.085, -0.055); e.rotation.set(-0.28, s * 0.35, -s * 0.2);
    e.add(furry(rabEar(), { lay: [0, 1, 0], freq: 260 })); head.add(e); e.userData.rest = e.rotation.clone(); return e;
  });
  // нүд: хажуу тийшээ харсан том бор, чийглэг гялбаатай; зовхи нь анивчина
  const iris = std(0x2b160b, { roughness: 0.04, metalness: 0.1 }), lidM = std(0xa98761, { roughness: 0.95 }), eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.083, 0.027, 0.056); e.rotation.y = s * 0.95; head.add(e);
    e.add(ball(0.0265, iris, 0, 0, 0, 1, 1.02, 0.82));
    e.add(ball(0.0062, shine(), -s * 0.006, 0.0105, 0.0195)); e.add(ball(0.0028, shine(), s * 0.009, -0.006, 0.0195));
    const lid = mesh(new THREE.SphereGeometry(0.0285, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM); lid.rotation.x = LID;
    const lidBox = new THREE.Group(); lidBox.scale.z = 0.84; lidBox.add(lid); e.add(lidBox);
    eyes.push(lid);
  }
  const nose = new THREE.Group(); nose.position.set(0, -0.004, 0.166); head.add(nose);
  nose.add(ball(0.0125, std(0xd98583, { roughness: 0.4 }), 0, 0, 0, 1.25, 0.72, 0.7));
  for (const s of [-1, 1]) nose.add(ball(0.0032, std(0x6b3532), s * 0.0075, -0.001, 0.0075, 1, 0.7, 0.5));
  // доод эрүү + хоёр том шүд — идэхэд нээгдэнэ
  const jaw = new THREE.Group(); jaw.position.set(0, -0.05, 0.07); head.add(jaw);
  jaw.add(ball(0.027, std(0xd8c7ab, { roughness: 1 }), 0, -0.004, 0.036, 0.95, 0.62, 1.25));
  jaw.add(ball(0.014, std(0xb0524f, { roughness: 0.5 }), 0, 0.008, 0.049, 1, 0.45, 1.2));
  for (const s of [-1, 1]) head.add(mesh(new THREE.BoxGeometry(0.0072, 0.014, 0.004), std(0xfffaf0, { roughness: 0.25 }), s * 0.0042, -0.046, 0.146));
  const wm = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
    const a = (k - 2) * 0.17, L = 0.13 - Math.abs(k - 2) * 0.012;
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * 0.034, -0.026 + k * 0.003, 0.135), new THREE.Vector3(s * (0.034 + L * 0.5), -0.018 + a * 0.06, 0.15), new THREE.Vector3(s * (0.034 + L), -0.03 + a * 0.2, 0.125 - Math.abs(a) * 0.05));
    head.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(10)), wm));
  }
  Object.assign(g.userData, { head, jaw, ears, tail, nose, eyes, body, mouth: new THREE.Vector3(0, -0.045, 0.165) });
  // Амьд байдал: амьсгал, хамар хөдлөх, чих сэртхийх, анивчих. t — секунд
  g.userData.live = t => {
    if (g.userData.busy) { nose.position.y = -0.004 + 0.002 * Math.sin(t * 21); for (const l of eyes) l.rotation.x = LID; return; }   // үзэгдлийн үед толгой, чих чөлөөтэй
    const br = Math.sin(t * 5.2); body.scale.set(1 + 0.01 * br, 1 + 0.006 * br, 1 + 0.006 * br);
    nose.position.y = -0.004 + 0.0022 * Math.sin(t * 21) * (Math.sin(t * 0.9) > -0.3 ? 1 : 0);
    const f = Math.max(0, Math.sin(t * 0.83 + 1)) ** 24, f2 = Math.max(0, Math.sin(t * 0.61)) ** 30;
    ears[0].rotation.y = ears[0].userData.rest.y - 0.55 * f; ears[1].rotation.y = ears[1].userData.rest.y + 0.55 * f2; ears[1].rotation.x = ears[1].userData.rest.x - 0.12 * f2;
    const bl = Math.max(0, Math.sin(t * 1.27)) ** 90; for (const l of eyes) l.rotation.x = LID + 0.95 * bl;
  };
  return g;
}

// ── туслахууд ──
const col = h => new THREE.Color(h), mixc = (c, to, k) => c.lerp(to, sat(k));
// Зөөлөн санамсаргүй толбо (тогтмол): 0…1
const hsh = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hsh(i, j, k), hsh(i + 1, j, k), u), L(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), u), v), L(L(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), u), L(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), u), v), w);
}
// Нугарсан хуудас: навч, дэлбээ, сэрвээ. fn(u −1…1, v 0…1) → [x, y, z]
function sheet(nu, nv, fn, paint) {
  const pos = [], uv = [], cs = [], idx = [], c = new THREE.Color();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = (i / nu) * 2 - 1, v = j / nv; pos.push(...fn(u, v)); uv.push(i / nu, v);
    c.setRGB(1, 1, 1); if (paint) paint(u, v, c); cs.push(c.r, c.g, c.b);
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + 1, d = a + nu + 1; idx.push(a, b, d, b, d + 1, d); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// Хайрс, чийглэг арьс: баримлын гадаргуу дээр эсэн хээ (Вороной) + жижиг товгор
function hide(geo, { cells = 60, edge = 0.35, bump = 0.6, rough = 0.5, stretch = [1, 1, 1] } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uC: { value: new THREE.Vector3(...stretch).multiplyScalar(cells) }, uE: { value: edge }, uB: { value: bump } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; uniform vec3 uC; uniform float uE, uB;
      vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      float cellD(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., b = 9.;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(x, y, z); float d = length(o + 0.2 + 0.6 * h3(i + o) - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
        return b - a; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat cd = cellD(vB * uC), ce = smoothstep(0.0, 0.32, cd);\ndiffuseColor.rgb *= mix(1.0 - uE, 1.06, ce);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(ce), hy = dFdy(ce); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
        normal = normalize(abs(det) * normal - uB * 0.0022 * sign(det) * (hx * r1 + hy * r2));`);
  };
  return new THREE.Mesh(geo, m);
}
// Нүд: солонгон бүрхэвчтэй бөмбөлөг, +z руу харна. slit — хэвтээ хүүхэн хараа (мэлхий)
function eyeball(r, iris, { pupil = 0.5, slit = false, white = null } = {}) {
  const e = new THREE.Group();
  const t = canvasTexture(128, 64, (c, w, hh) => {
    const g = c.createLinearGradient(0, 0, 0, hh), a = col(iris), dk = a.clone().multiplyScalar(0.45);
    g.addColorStop(0, `#${dk.getHexString()}`); g.addColorStop(0.45, `#${a.getHexString()}`); g.addColorStop(0.8, `#${a.clone().lerp(col('#ffffff'), 0.25).getHexString()}`); g.addColorStop(0.9, '#1a120c'); g.addColorStop(1, white || '#1a120c');
    c.fillStyle = g; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${i % 2 ? '255,240,200' : '20,10,0'},.16)`; c.fillRect(hsh(i, 1, 1) * w, 0, 1.5, hh * 0.85); }
    if (!slit) { c.fillStyle = '#080608'; c.fillRect(0, 0, w, hh * pupil); }
  });
  t.wrapT = THREE.ClampToEdgeWrapping; t.flipY = false;
  const geo = new THREE.SphereGeometry(r, 32, 20), uv = geo.attributes.uv, p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const th = Math.acos(Math.min(1, Math.max(-1, p.getZ(i) / r))); uv.setXY(i, Math.atan2(p.getY(i), p.getX(i)) / (Math.PI * 2) + 0.5, Math.min(1, th / 1.15)); }
  e.add(new THREE.Mesh(geo, std(0xffffff, { map: t, roughness: 0.05 })));
  if (slit) e.add(ball(r * 0.5, std(0x070507, { roughness: 0.05 }), 0, 0, r * 0.62, 1.25, 0.5, 0.82));
  e.add(ball(r * 0.2, shine(), -r * 0.26, r * 0.42, r * 0.85)); e.add(ball(r * 0.09, shine(), r * 0.32, -r * 0.2, r * 0.9));
  return e;
}
const petalFn = (L, W, curl, cup) => (u, v) => { const w = W * Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.07) ** 0.72) ** 0.85; return [u * w, v * L, curl * v * v + cup * u * u * w]; };
const leafMat = o => std(0xffffff, { vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, ...o });
// Судалтай навч
function leaf(L, W, droop, tint = '#3f9f4c') {
  const a = col(tint), b = col('#8fce6a'), g = sheet(14, 18, (u, v) => {
    const w = W * Math.sin(Math.PI * v ** 0.6) ** 0.85;
    return [u * w, v * L, -droop * v * v + 0.2 * Math.abs(u) * w + 0.05 * L * Math.sin(v * 7 + (u > 0 ? 0.9 : 0)) * u * u];
  }, (u, v, c) => { c.copy(a).multiplyScalar(0.85 + 0.25 * v); const rib = Math.max(ss(0.07, 0.02, Math.abs(u)), 0.55 * ss(0.8, 0.98, Math.cos(v * 26 - Math.abs(u) * 5))); mixc(c, b, rib * 0.7); });
  return new THREE.Mesh(g, leafMat());
}

// Зүлэг: r радиустай дугуй талбайд n ширхэг өвс, салхинд найгана. userData.wind.value — секунд
export function lawn(r, n = 900, hole = 0.2) {
  const blade = sheet(2, 4, (u, v) => [u * 0.008 * (1 - v ** 1.6), v, 0.28 * v * v]), wind = { value: 0 };
  const m = std(0xffffff, { roughness: 0.75, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.uT = wind; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += 0.16 * position.y * position.y * sin(uT * 1.7 + instanceMatrix[3].x * 9.0 + instanceMatrix[3].z * 7.0);').replace('#include <color_vertex>', '#include <color_vertex>\nvColor *= 0.45 + 0.75 * position.y;'); };
  const im = new THREE.InstancedMesh(blade, m, n), d = new THREE.Object3D(), c = new THREE.Color(), pal = ['#5da33f', '#7cbf4d', '#4a8d3a', '#9ccc5c'].map(col);
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt(hsh(i, 1, 0)) * r, a = hsh(i, 2, 0) * Math.PI * 2, tall = (0.03 + 0.045 * hsh(i, 3, 0)) * (q < hole ? 0.45 : 1) * (q > r * 0.86 ? 0.8 : 1);
    d.position.set(q * Math.sin(a), 0, q * Math.cos(a)); d.rotation.set(0, hsh(i, 4, 0) * 6.28, 0); d.scale.set(1.3, tall, tall); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    im.setColorAt(i, c.copy(pal[i % 4]).multiplyScalar(0.8 + 0.4 * hsh(i, 5, 0)));
  }
  im.userData.wind = wind; im.userData.noShadow = true; im.receiveShadow = true; im.raycast = () => {};
  return im;
}

// Лууван: үзүүр нь −z руу харна, навч нь +z талд. userData.top — навч
export function carrot() {
  const g = new THREE.Group(), L = 0.2, pts = [];
  for (let i = 0; i <= 26; i++) { const v = i / 26; pts.push(new THREE.Vector2(Math.max(0.0001, 0.029 * Math.sin(Math.PI * Math.min(1, v * 0.5 + 0.03)) ** 0.7 * (v > 0.93 ? 1 - ((v - 0.93) / 0.07) ** 2 * 0.75 : 1) * (1 + 0.05 * Math.sin(v * 55))), v * L)); }
  const body = mesh(new THREE.LatheGeometry(pts, 26), std(0xf5822a, { roughness: 0.5 })); g.add(body);
  const top = new THREE.Group(); top.position.y = L * 0.98; g.add(top);
  for (let i = 0; i < 7; i++) { const l = leaf(0.11 + 0.03 * hsh(i, 1, 9), 0.014, 0.05, i % 2 ? '#4fae4a' : '#3b8f3d'); l.rotation.set(0.32 * (i ? 1 : 0), (i / 6) * 6.28, 0, 'YXZ'); top.add(l); }
  g.rotation.x = Math.PI / 2;
  const w = new THREE.Group(); w.add(g); w.userData.top = top; w.userData.body = body;
  return w;
}

// Зөөлөн гэрэлтэлт (нар, дөл)
const haloMap = canvasTexture(128, 128, (c, w) => { const q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,190,80,.6)'); q.addColorStop(0.35, 'rgba(255,150,45,.18)'); q.addColorStop(1, 'rgba(255,120,20,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); });
export const halo = new THREE.SpriteMaterial({ map: haloMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

// Заасан гар (Онлайн Аавын улбар шар ханцуйтай): хурууны үзүүр нь эх цэг дээр, гар нь +x тийш
export function pointer() {
  const g = new THREE.Group(), geo = once('hand', () => sculpt((x, y, z) => {
    let d = smin(limb(x, y, z, 0.016, 0, 0, 0.075, 0.006, 0, 0.0145, 0.0165), limb(x, y, z, 0.075, 0.006, 0, 0.15, -0.002, 0, 0.0165, 0.021), 0.01);
    d = smin(d, ell(x, y, z, 0.195, -0.022, 0, 0.058, 0.044, 0.04), 0.03);
    for (let i = 0; i < 3; i++) d = smin(d, limb(x, y, z, 0.142 + i * 0.006, -0.03 - i * 0.004, 0.012 - i * 0.022, 0.185, -0.052, 0.014 - i * 0.022, 0.018, 0.017), 0.012);   // нугалсан хуруу
    d = smin(d, limb(x, y, z, 0.2, -0.005, 0.034, 0.135, -0.018, 0.038, 0.02, 0.015), 0.014);                                                                               // эрхий
    return smin(d, limb(x, y, z, 0.22, -0.015, 0, 0.32, -0.01, 0, 0.033, 0.034), 0.03);
  }, [-0.01, -0.09, -0.07], [0.34, 0.05, 0.07], 0.0068, (p, n, c) => { c.set('#e9b48e').lerp(col('#d98d72'), ss(0.03, 0.005, p.x) * 0.6); return 0; }));
  g.add(new THREE.Mesh(geo, std(0xffffff, { vertexColors: true, roughness: 0.62 })));
  g.add(ball(0.0105, std(0xf6d6c4, { roughness: 0.3 }), 0.014, 0.0105, 0, 1.25, 0.45, 0.95));   // хумс
  const sl = mesh(new THREE.CylinderGeometry(0.047, 0.056, 0.3, 28, 1, true), std(0xf07a1c, { roughness: 0.85, side: THREE.DoubleSide }), 0.45, -0.01, 0); sl.rotation.z = Math.PI / 2; g.add(sl);
  for (const [x, c] of [[0.33, 0xd96510], [0.352, 0xe9eef2]]) { const t = mesh(new THREE.TorusGeometry(0.0485, 0.004, 8, 32), std(c, { roughness: 0.5 }), x, -0.01, 0); t.rotation.y = Math.PI / 2; g.add(t); }
  return g;
}

export function sunflower() {
  const g = new THREE.Group(), pot = std(0xc26a3f, { roughness: 0.85 });
  const prof = [[0, 0], [0.115, 0], [0.12, 0.012], [0.15, 0.165], [0.172, 0.168], [0.176, 0.176], [0.176, 0.208], [0.168, 0.215], [0.15, 0.213], [0.146, 0.19], [0, 0.19]].map(p => new THREE.Vector2(...p));
  g.add(mesh(new THREE.LatheGeometry(prof, 48), pot));
  const soil = mesh(new THREE.CircleGeometry(0.147, 40), std(0x3d2717, { roughness: 1 }), 0, 0.196, 0); soil.rotation.x = -Math.PI / 2; g.add(soil);
  for (let i = 0; i < 40; i++) { const a = hsh(i, 1, 2) * 6.28, r = Math.sqrt(hsh(i, 2, 2)) * 0.135; g.add(ball(0.006 + 0.008 * hsh(i, 3, 2), std(i % 3 ? 0x4b301c : 0x2b1a0e, { roughness: 1 }), Math.cos(a) * r, 0.197, Math.sin(a) * r, 1, 0.6, 1)); }
  const plant = new THREE.Group(); plant.position.y = 0.195; g.add(plant);
  const stemC = new THREE.CatmullRomCurve3([[0, 0, 0], [0.012, 0.17, 0.004], [-0.008, 0.36, -0.004], [0, 0.5, 0], [0, 0.535, 0.018]].map(p => new THREE.Vector3(...p)));
  plant.add(new THREE.Mesh(new THREE.TubeGeometry(stemC, 30, 0.0135, 12), std(0x5c9a3f, { roughness: 0.75 })));
  const leaves = [];
  for (const [y, a, L, dr] of [[0.09, 1.9, 0.2, 0.07], [0.15, -1.45, 0.22, 0.09], [0.25, 0.95, 0.19, 0.06], [0.31, -2.4, 0.17, 0.05]]) {
    const h = new THREE.Group(); h.position.y = y; h.rotation.y = a; plant.add(h);
    const l = leaf(L, L * 0.36, dr); l.position.z = 0.03; l.rotation.x = 1.02; h.add(l);
    const st = mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.045, 8), std(0x5c9a3f), 0, 0.006, 0.02); st.rotation.x = 1.1; h.add(st); leaves.push(h);
  }
  const head = new THREE.Group(); head.position.set(0, 0.545, 0.03); head.rotation.x = -0.12; plant.add(head);
  const back = mesh(new THREE.SphereGeometry(0.082, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x5c9a3f, { roughness: 0.8 })); back.rotation.x = -Math.PI / 2; back.scale.set(1, 0.4, 1); head.add(back);
  // дэлбээ: 3 давхар, урт шовх, үзүүр нь бага зэрэг гэдийсэн
  const d = new THREE.Object3D(), c = new THREE.Color(), inst = (geo, mat, n, put) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { put(i); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c); } head.add(m); return m; };
  const pg = sheet(6, 14, petalFn(0.135, 0.021, 0.018, 0.5), (u, v, q) => { q.set('#e8890c').lerp(col('#ffd83a'), ss(0, 0.45, v)).multiplyScalar(1 - 0.14 * ss(0.5, 0, Math.abs(Math.sin(u * 9)))); });
  for (const [n, r0, z, tilt, sc, off] of [[17, 0.07, -0.006, -0.05, 1.08, 0], [17, 0.068, 0.004, 0.13, 1, 0.5], [13, 0.066, 0.012, 0.34, 0.82, 0.25]]) inst(pg, leafMat({ roughness: 0.6 }), n, i => {
    const a = ((i + off + (hsh(i, n, 4) - 0.5) * 0.28) / n) * Math.PI * 2, s = sc * (0.92 + 0.16 * hsh(i, n, 5));
    d.position.set(Math.cos(a) * r0, Math.sin(a) * r0, z); d.rotation.set(0, 0, a - Math.PI / 2); d.rotateX(tilt + (hsh(i, n, 6) - 0.5) * 0.16); d.scale.setScalar(s); c.setScalar(0.92 + 0.12 * hsh(i, n, 7));
  });
  inst(sheet(4, 8, petalFn(0.085, 0.016, -0.012, 0.4), (u, v, q) => q.set('#4f8f3a')), leafMat(), 14, i => { const a = (i / 14) * Math.PI * 2; d.position.set(Math.cos(a) * 0.06, Math.sin(a) * 0.06, -0.015); d.rotation.set(0, 0, a - Math.PI / 2); d.rotateX(-0.25); d.scale.setScalar(1); c.setScalar(1); });
  // гол: алтан өнцгөөр (137,5°) спиральдсан жинхэнэ товгор үрнүүд
  const N = 420; inst(new THREE.SphereGeometry(1, 7, 6), std(0xffffff, { roughness: 0.8 }), N, i => {
    const q = Math.sqrt((i + 0.5) / N), a = i * 2.399963, r = q * 0.078, s = 0.0031 + 0.0016 * q;
    d.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.012 + 0.018 * (1 - (q - 0.35) ** 2 * 1.6)); d.rotation.set(0, 0, a); d.scale.set(s, s * 0.9, s * 1.7);
    c.set(q < 0.38 ? '#7d8a35' : q > 0.8 ? '#d08a1e' : '#4a2a12').multiplyScalar(0.75 + 0.5 * hsh(i, 8, 8));
  });
  // залуу нахиа — нар дагаж эргэдэг нь зөвхөн залуу наранцэцэг (хичээл харуулахдаа асаана)
  const bud = new THREE.Group(); bud.position.copy(head.position); bud.visible = false; plant.add(bud);
  bud.add(ball(0.05, std(0x6fae45, { roughness: 0.7 }), 0, 0, 0, 1, 1, 0.8));
  const bg = sheet(4, 8, petalFn(0.085, 0.017, 0.03, 0.4), (u, v, q) => q.set('#5a9c3e').lerp(col('#8cc75a'), v));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) { const p = new THREE.Mesh(r ? pg : bg, leafMat()), a = ((i + r * 0.5) / 11) * 6.28; p.position.set(Math.cos(a) * 0.036, Math.sin(a) * 0.036, r ? 0.02 : 0); p.rotation.set(0, 0, a - Math.PI / 2); p.rotateX(r ? 1.05 : 0.6); p.scale.setScalar(r ? 0.5 : 0.9); bud.add(p); }
  Object.assign(g.userData, { head, bud, plant, leaves });
  g.userData.live = t => { plant.rotation.z = 0.018 * Math.sin(t * 1.1); leaves.forEach((l, i) => { l.rotation.z = 0.05 * Math.sin(t * 1.3 + i * 1.7); }); };
  return g;
}

const fishF = (x, y, z) => {
  let d = ell(x, y, z, 0.015, 0, 0, 0.115, 0.078, 0.05);
  d = smin(d, limb(x, y, z, -0.06, 0.002, 0, -0.15, 0.006, 0, 0.04, 0.02), 0.05);
  d = smin(d, ell(x, y, z, 0.085, -0.008, 0, 0.052, 0.045, 0.04), 0.04);
  d = smin(d, ell(x, y, z, 0.01, -0.03, 0, 0.075, 0.055, 0.044), 0.04);
  return smax(d, -ell(x, y, z, 0.142, -0.012, 0, 0.012, 0.006, 0.02), 0.006);
};
const fishBody = () => once('fish', () => sculpt(fishF, [-0.19, -0.11, -0.075], [0.16, 0.1, 0.075], 0.0068, (p, n, c) => {
  c.set('#ff7a12').lerp(col('#ffa83c'), ss(0.02, -0.02, p.y)).lerp(col('#fff2dc'), ss(-0.012, -0.055, p.y) * 0.95).lerp(col('#e2480a'), ss(0.03, 0.075, p.y));
  c.lerp(col('#fff6ea'), ss(0.52, 0.6, noise(p.x * 13 + 3, p.y * 9, 2.5)) * ss(0.06, 0.03, p.x) * 0.9);
  const gill = Math.abs(Math.hypot(p.x - 0.025, (p.y + 0.005) * 0.8) - 0.042);
  if (p.x > 0.035) c.lerp(col('#b23a05'), ss(0.007, 0.001, gill) * 0.7);
  return 0;
}));
const finTex = () => once('fin-tex', () => { const t = canvasTexture(256, 64, (c, w, hh) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, hh); for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? 'rgba(200,70,0,.35)' : 'rgba(255,255,255,.5)'; c.fillRect((i / 26) * w, 0, w / 60, hh); } }); return t; });
// Сэрвээ: a0…a1 өнцгөөр дэлгэгдэнэ; notch — сүүлний ан; wave(t) давалгаална
function fin(a0, a1, r0, r1, notch, k = 1) {
  const f = (u, v) => { const a = a0 + ((u + 1) / 2) * (a1 - a0), R = r0 + (r1 - r0) * v * (1 - notch * (1 - Math.abs(u) ** 1.4)); return [Math.cos(a) * R, Math.sin(a) * R, 0]; };
  const g = sheet(18, 8, f, (u, v, c) => c.set('#ff6a0c').lerp(col('#ffd7a0'), v * 0.85));
  const m = new THREE.Mesh(g, std(0xffffff, { vertexColors: true, map: finTex(), side: THREE.DoubleSide, transparent: true, opacity: 0.93, roughness: 0.35, emissive: 0xff6a10, emissiveIntensity: 0.22 }));
  const base = g.attributes.position.array.slice();
  m.userData.wave = (t, amp) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], r = Math.hypot(x, y); p.setZ(i, amp * k * r * 0.17 * Math.sin(t - r * 16)); } p.needsUpdate = true; g.computeVertexNormals(); };
  return m;
}
export function fish(bowl = true) {
  const g = new THREE.Group(), f = new THREE.Group();
  f.add(hide(fishBody(), { cells: 70, stretch: [0.85, 1, 0.3], edge: 0.14, bump: 0.22, rough: 0.26 }));
  const tail = fin(Math.PI - 0.95, Math.PI + 0.95, 0.012, 0.15, 0.42); tail.position.set(-0.14, 0.006, 0); f.add(tail);
  const dorsal = fin(0.7, 2.7, 0.02, 0.066, 0.0, 0.5); dorsal.position.set(-0.012, 0.052, 0); f.add(dorsal);
  const anal = fin(-2.6, -1.7, 0.02, 0.08, 0.1, 0.5); anal.position.set(-0.05, -0.045, 0); f.add(anal);
  const pect = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(0.04, -0.03, s * 0.04); const p = fin(-2.9, -1.7, 0.004, 0.075, 0.05, 0.4); p.rotation.x = -s * 0.75; w.add(p); f.add(w); return w; });
  for (const s of [-1, 1]) { const e = eyeball(0.0165, '#e9b84a', { pupil: 0.62 }); e.position.set(0.092, 0.012, s * 0.0335); e.rotation.set(0, s > 0 ? 0.25 : Math.PI - 0.25, 0); f.add(e); }
  g.userData.tailWave = 1;
  const bubbles = [];
  if (bowl) {
    f.scale.setScalar(1.08); f.position.set(0.01, 0.275, 0.02); f.rotation.y = -0.42;
    // хайрга, замаг, чулуу
    const d = new THREE.Object3D(), c = new THREE.Color(), N = 170, gr = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), std(0xffffff, { roughness: 0.85 }), N), pal = ['#e6d3ac', '#c9b48a', '#a89a84', '#f2e8d4', '#c98a5e'];
    for (let i = 0; i < N; i++) { const a = i * 2.39996, r = Math.sqrt(i / N) * 0.15, s = 0.012 + 0.008 * hsh(i, 1, 3); d.position.set(Math.cos(a) * r, 0.066 + 0.01 * hsh(i, 2, 3) + r * r * 1.3, Math.sin(a) * r); d.scale.set(s, s * 0.7, s); d.rotation.y = i; d.updateMatrix(); gr.setMatrixAt(i, d.matrix); gr.setColorAt(i, c.set(pal[i % 5]).multiplyScalar(0.8 + 0.3 * hsh(i, 3, 3))); }
    g.add(gr);
    for (const [x, z, L, a] of [[-0.11, -0.05, 0.26, 0.3], [-0.075, -0.09, 0.2, -0.4], [-0.13, 0.01, 0.17, 1.2], [0.11, -0.08, 0.23, 2], [0.085, -0.11, 0.17, 0.8]]) for (let k = 0; k < 4; k++) { const w = leaf(L * (0.7 + 0.3 * hsh(k, x * 99, 1)), 0.011, 0.05, '#2f9a55'); w.position.set(x * 0.9, 0.08, z * 0.9); w.rotation.set(0.2, a + k * 1.57, 0, 'YXZ'); g.add(w); }
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.262, 48), std(0xbfe6ff, { transparent: true, opacity: 0.32, roughness: 0.03, depthWrite: false, side: THREE.DoubleSide })); water.rotation.x = -Math.PI / 2; water.position.y = 0.43; water.renderOrder = 3; g.add(water);
    // шилэн аквариум: зөвхөн ирмэгээрээ гялалзана (Френель), голдоо тунгалаг
    const R = 0.29, gp = []; for (let i = 0; i <= 40; i++) { const a = -Math.PI * 0.41 + (i / 40) * Math.PI * 0.73; gp.push(new THREE.Vector2(Math.cos(a) * R, 0.31 + Math.sin(a) * R * 0.94)); }
    const last = gp[gp.length - 1]; for (let i = 1; i <= 6; i++) gp.push(new THREE.Vector2(last.x + 0.012 * Math.sin((i / 6) * 2.6), last.y + 0.02 * (i / 6)));
    const rimM = (hex, k, side) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, uniforms: { c: { value: col(hex) }, k: { value: k } },
      vertexShader: 'varying vec3 n, e; void main(){ n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); e = -p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'varying vec3 n, e; uniform vec3 c; uniform float k; void main(){ float f = pow(1. - abs(dot(normalize(n), normalize(e))), 2.4); vec3 h = normalize(normalize(vec3(.35, .75, .55)) + normalize(e)); float s = pow(max(dot(normalize(n), h), 0.), 90.); gl_FragColor = vec4(mix(c, vec3(1.), s), clamp(k + f * .75 + s * .9, 0., 1.)); }' });
    const glass = new THREE.Mesh(new THREE.LatheGeometry(gp, 64), rimM('#d9f1ff', 0.03, THREE.DoubleSide)); glass.renderOrder = 5; g.add(glass);
    const wp = [new THREE.Vector2(0, 0.045)]; for (let i = 0; i <= 26; i++) { const a = -Math.PI * 0.4 + (i / 26) * Math.PI * 0.53; wp.push(new THREE.Vector2(Math.cos(a) * R * 0.965, 0.31 + Math.sin(a) * R * 0.9)); }
    const vol = new THREE.Mesh(new THREE.LatheGeometry(wp.map(p => new THREE.Vector2(p.x, Math.min(0.43, p.y))), 64), rimM('#5fb6f2', 0.1, THREE.FrontSide)); vol.renderOrder = 4; g.add(vol);
    g.add(mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.035, 40), std(0x2c3350, { roughness: 0.5 }), 0, 0.0175, 0));
    for (let i = 0; i < 5; i++) { const b = ball(0.006 + 0.004 * hsh(i, 1, 7), std(0xf2fbff, { transparent: true, opacity: 0.7, roughness: 0.05 }), 0, 0, 0); b.userData.o = i / 5; g.add(b); bubbles.push(b); }
  } else { f.scale.setScalar(1.8); f.position.set(0, 0.32, 0); f.rotation.y = -Math.PI / 2; }
  g.add(f);
  Object.assign(g.userData, { fish: f, pect, home: { p: f.position.clone(), y: f.rotation.y, s: f.scale.x } });
  g.userData.live = t => {
    const k = g.userData.tailWave; tail.userData.wave(t * 6 * Math.min(2, k), 0.8 * k); dorsal.userData.wave(t * 4, 0.6); anal.userData.wave(t * 5, 0.6);
    pect.forEach((p, i) => { p.rotation.x = (i ? 1 : -1) * 0.35 * Math.sin(t * 5); });
    for (const b of bubbles) { const q = (t * 0.28 + b.userData.o) % 1; b.position.set(0.13 + 0.008 * Math.sin(q * 20 + b.userData.o * 9), 0.08 + q * 0.345, -0.04); b.visible = q < 0.97; }
  };
  g.userData.live(0);
  return g;
}

export function seed() {
  const g = new THREE.Group();
  // нойтон хөвөн дээрх шош
  const cot = once('cotton', () => sculpt((x, y, z) => ell(x, y, z, 0, 0.012, 0, 0.23, 0.045, 0.2) - 0.012 * noise(x * 22, y * 22, z * 22), [-0.27, -0.02, -0.24], [0.27, 0.08, 0.24], 0.014, (p, n, c) => { c.set('#f4f8fb'); return 0.022; }));
  g.add(furry(cot, { lay: [0.3, 0.2, 0.1], freq: 90 }));
  g.add(mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.026, 48), std(0xdfe9f2, { roughness: 0.15, transparent: true, opacity: 0.75 }), 0, 0.013, 0));
  const bean = once('bean', () => sculpt((x, y, z) => smax(ell(x, y, z, 0, 0, 0, 0.125, 0.072, 0.062), -ell(x, y, z, 0, -0.088, 0, 0.05, 0.034, 0.09), 0.035), [-0.15, -0.1, -0.08], [0.15, 0.1, 0.08], 0.0085, (p, n, c) => {
    c.set('#7a3418').lerp(col('#3a140a'), ss(0.5, 0.66, noise(p.x * 34, p.y * 34, p.z * 34)) * 0.85).lerp(col('#f3e4cc'), ss(0.022, 0.012, Math.hypot(p.x, (p.y + 0.052) * 0.7, p.z * 1.6))); return 0; }));
  const b = new THREE.Mesh(bean, std(0xffffff, { vertexColors: true, roughness: 0.22 })); b.position.set(0, 0.115, 0); b.rotation.set(0.35, 0.3, 0.12); g.add(b);
  const sprout = new THREE.Group(); sprout.position.set(0.03, 0.13, 0.01);
  const stem = new THREE.CatmullRomCurve3([[0, 0, 0], [0.05, 0.07, 0.01], [0.045, 0.17, 0.0], [0.0, 0.25, -0.005], [-0.005, 0.32, 0]].map(p => new THREE.Vector3(...p)));
  sprout.add(new THREE.Mesh(new THREE.TubeGeometry(stem, 26, 0.0115, 10), std(0xa5cf6e, { roughness: 0.5 })));
  for (const s of [-1, 1]) { const l = leaf(0.15, 0.052, 0.05, '#4fae4a'); l.position.set(-0.005, 0.315, 0); l.rotation.set(0.95, s * 1.45, 0, 'YXZ'); sprout.add(l); }
  const root = new THREE.CatmullRomCurve3([[-0.02, -0.03, 0.02], [-0.09, -0.055, 0.06], [-0.16, -0.07, 0.09], [-0.23, -0.085, 0.08]].map(p => new THREE.Vector3(...p))), rm = std(0xf7f0e2, { roughness: 0.6 });
  sprout.add(new THREE.Mesh(new THREE.TubeGeometry(root, 18, 0.0065, 8), rm));
  for (let i = 0; i < 6; i++) { const p = root.getPoint(0.3 + i * 0.11), s = i % 2 ? 1 : -1; sprout.add(tubeAlong([[p.x, p.y, p.z], [p.x - 0.02, p.y - 0.004, p.z + s * 0.025], [p.x - 0.03, p.y - 0.008, p.z + s * 0.05]], 0.0022, rm)); }
  sprout.scale.setScalar(0.001); g.add(sprout);
  g.userData.sprout = sprout; g.userData.bean = b;
  return g;
}

export function stone() {
  const g = new THREE.Group(), rock = (key, r, sq, o, cuts = Array.from({ length: 9 }, (_, i) => { const a = hsh(i, o, 1) * 6.28, e = hsh(i, o, 2) * 1.9 - 0.6; return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), r * (0.6 + 0.24 * hsh(i, o, 3))]; })) => once(key, () => sculpt((x, y, z) => {
    let d = ell(x, y, z, 0, r * sq * 0.8, 0, r * 1.15, r * sq, r);
    for (const q of cuts) d = smax(d, x * q[0] + (y - r * sq * 0.8) * q[1] + z * q[2] - q[3], 0.012);   // тал зүсэгдсэн
    return d > 0.03 || d < -0.03 ? d : d + 0.07 * r * noise(x * 30, y * 30, z * 30) - 0.035 * r;
  }, [-r * 1.35, -0.02, -r * 1.25], [r * 1.35, r * sq * 2, r * 1.25], r * 0.055, (p, n, c) => {
    const q = noise(p.x * 26 + o, p.y * 26, p.z * 26), t = noise(p.x * 90, p.y * 90, p.z * 90);
    c.set('#8d8f93').lerp(col('#6b6e74'), q).multiplyScalar(0.82 + 0.4 * t).lerp(col('#c98f3a'), ss(0.66, 0.74, noise(p.x * 15 + 9, p.y * 15, p.z * 15 + o)) * ss(0, 0.4, n.y) * 0.75); return 0;   // шар хаг
  }));
  const m = std(0xffffff, { vertexColors: true, roughness: 0.95 });
  g.add(new THREE.Mesh(rock('rock1', 0.24, 0.75, 1), m));
  const b = new THREE.Mesh(rock('rock2', 0.075, 0.7, 5), m); b.position.set(0.31, 0, 0.12); g.add(b);
  const c = new THREE.Mesh(rock('rock3', 0.055, 0.7, 8), m); c.position.set(-0.29, 0, 0.16); g.add(c);
  return g;
}

export function candle() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.LatheGeometry([[0, 0], [0.15, 0], [0.19, 0.012], [0.2, 0.026], [0.193, 0.028], [0.15, 0.016], [0.095, 0.014], [0.095, 0.045], [0.088, 0.048], [0, 0.03]].map(p => new THREE.Vector2(...p)), 56), std(0xd9b25a, { metalness: 0.85, roughness: 0.28 })));
  const wax = once('wax', () => sculpt((x, y, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    let d = Math.max(r - 0.078, y - 0.36 - 0.012 * Math.sin(a * 2 + 0.6), 0.02 - y);
    d = smax(d, -ell(x, y, z, 0, 0.385, 0, 0.06, 0.035, 0.06), 0.014);
    for (const [q, y1, w] of [[0.7, 0.2, 0.014], [1.35, 0.27, 0.011], [2.9, 0.16, 0.015], [4.2, 0.24, 0.012], [5.3, 0.29, 0.01]]) { const cx = Math.cos(q) * 0.077, cz = Math.sin(q) * 0.077; d = smin(d, limb(x, y, z, cx, 0.35, cz, cx * 1.02, y1, cz * 1.02, w * 0.65, w), 0.018); }   // урссан лав
    return d;
  }, [-0.11, 0, -0.11], [0.11, 0.4, 0.11], 0.0085, (p, n, c) => { c.set('#f3e3c4').lerp(col('#ffc27a'), ss(0.24, 0.37, p.y) * 0.75); return 0; }));
  const wm = new THREE.Mesh(wax, std(0xffffff, { vertexColors: true, roughness: 0.42, emissive: 0xff8a30, emissiveIntensity: 0.1 })); g.add(wm);
  g.add(tubeAlong([[0, 0.34, 0], [0.002, 0.375, 0], [0.008, 0.4, 0.002]], 0.0045, std(0x1b1512, { roughness: 1 })));
  // дөл: ёроолдоо хөх, дунд нь шар, үзүүртээ улбар; дотор нь цайвар цөм
  const flame = new THREE.Group(); flame.position.set(0.004, 0.395, 0);
  const tear = (R, H) => { const p = []; for (let i = 0; i <= 24; i++) { const v = i / 24; p.push(new THREE.Vector2(Math.max(0.0002, R * Math.sin(Math.PI * v ** 0.62) * (1 - v * 0.35)), v * H)); } return new THREE.LatheGeometry(p, 24); };
  const fm = (a, b, c2, op) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: col(a) }, b: { value: col(b) }, c: { value: col(c2) }, o: { value: op } },
    vertexShader: 'varying float v; varying vec3 n, e; void main(){ v = uv.y; n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.); e = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float v; varying vec3 n, e; uniform vec3 a, b, c; uniform float o; void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 1.3); vec3 k = v < .25 ? mix(a, b, v * 4.) : mix(b, c, (v - .25) / .75); gl_FragColor = vec4(k, o * f * (1. - .35 * v)); }' });
  const outer = new THREE.Mesh(tear(0.042, 0.185), fm('#2b5cff', '#ffb52e', '#ff6a12', 0.95)), inner = new THREE.Mesh(tear(0.022, 0.11), fm('#6a8cff', '#fff6c8', '#ffd35a', 1)); inner.position.y = 0.014; flame.add(outer, inner);
  const hz = new THREE.Sprite(halo); hz.scale.setScalar(0.62); hz.position.y = 0.08; flame.add(hz);
  const light = new THREE.PointLight(0xffa040, 1.1, 2, 1.5); light.position.y = 0.08; flame.add(light);
  g.add(flame); Object.assign(g.userData, { flame, wax: wm });
  return g;
}

export function crystal() {
  // Хоолны давс (NaCl) — шоо талст: шоонууд бие биедээ шигдэж ургасан, гадаргуу нь шаталсан, дотроо бага зэрэг манантай
  const g = new THREE.Group();
  g.add(mesh(new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.235, 0.012], [0.245, 0.034], [0.236, 0.036], [0.2, 0.02], [0, 0.018]].map(p => new THREE.Vector2(...p)), 56), std(0x2c3350, { roughness: 0.35, metalness: 0.2 })));
  const face = canvasTexture(256, 256, (c, w) => {   // шаталсан тал: төв рүүгээ шигдсэн дөрвөлжин
    c.fillStyle = '#eef4ff'; c.fillRect(0, 0, w, w);
    for (let i = 0; i < 7; i++) { const m = i * 15 + 3; c.strokeStyle = `rgba(${i % 2 ? '255,255,255' : '120,150,205'},${0.55 - i * 0.05})`; c.lineWidth = 3; c.strokeRect(m, m, w - m * 2, w - m * 2); }
    const q = c.createLinearGradient(0, 0, w, w); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(150,185,240,.35)'); c.fillStyle = q; c.fillRect(0, 0, w, w);
  });
  const mat = std(0xffffff, { map: face, transparent: true, opacity: 0.84, roughness: 0.07, metalness: 0.05 }), edge = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  for (const [s, x, y, z, rx, ry, rz] of [[0.2, 0, 0.125, 0, 0, 0.5, 0], [0.13, 0.13, 0.09, 0.07, 0.1, 0.9, 0.18], [0.11, -0.13, 0.08, 0.05, -0.12, 0.2, -0.1], [0.1, 0.02, 0.25, -0.03, 0.15, 0.85, 0.12], [0.085, -0.05, 0.075, 0.15, 0, 1.1, 0.05], [0.07, 0.1, 0.06, -0.12, 0.2, 0.3, 0], [0.05, 0.2, 0.045, -0.02, 0, 0.7, 0], [0.045, -0.17, 0.04, -0.08, 0.1, 0.2, 0], [0.035, 0.07, 0.04, 0.19, 0, 0.4, 0]]) {
    const geo = new THREE.BoxGeometry(s, s, s), m = mesh(geo, mat, x, y, z); m.rotation.set(rx, ry, rz); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edge)); g.add(m);
  }
  for (let i = 0; i < 40; i++) { const a = hsh(i, 1, 5) * 6.28, r = 0.1 + 0.1 * hsh(i, 2, 5), s = 0.007 + 0.007 * hsh(i, 3, 5), m = mesh(new THREE.BoxGeometry(s, s, s), mat, Math.cos(a) * r, 0.026, Math.sin(a) * r); m.rotation.y = i; g.add(m); }   // үйрмэг
  return g;
}

// Бөөрөнхий ирмэгтэй хайрцаг
function rbox(w, h, d, r = Math.min(w, h, d) * 0.22) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r * 0.001, 0, Math.PI / 2); s.absarc(-x, y, r * 0.001, Math.PI / 2, Math.PI); s.absarc(-x, -y, r * 0.001, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r * 0.001, Math.PI * 1.5, Math.PI * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 5, curveSegments: 5 });
  g.translate(0, 0, r - d / 2); return g;
}
export function robot() {
  const g = new THREE.Group(), blue = std(0x5a7bd8, { metalness: 0.5, roughness: 0.3 }), grey = std(0xb8c2cc, { metalness: 0.7, roughness: 0.25 });
  g.add(mesh(rbox(0.26, 0.26, 0.18), blue, 0, 0.3, 0));
  g.add(mesh(rbox(0.2, 0.16, 0.16), grey, 0, 0.53, 0));
  g.add(mesh(new THREE.PlaneGeometry(0.16, 0.1), std(0x10183a, { roughness: 0.2 }), 0, 0.53, 0.081));   // нүүрний дэлгэц
  g.add(mesh(rbox(0.06, 0.04, 0.06), grey, 0, 0.44, 0));                               // хүзүү
  for (const [x, c] of [[-0.05, 0xff5a5a], [0, 0x5dff9b], [0.05, 0xffe14d]]) g.add(ball(0.016, std(c, { emissive: c, emissiveIntensity: 0.5 }), x, 0.34, 0.092));   // цээжний товч
  for (const s of [-1, 1]) {
    g.add(ball(0.025, new THREE.MeshBasicMaterial({ color: 0xffe14d }), s * 0.05, 0.55, 0.085));
    g.add(mesh(rbox(0.07, 0.15, 0.08), grey, s * 0.07, 0.085, 0));
    g.add(mesh(rbox(0.05, 0.18, 0.06), blue, s * 0.17, 0.3, 0));
    g.add(ball(0.03, grey, s * 0.17, 0.2, 0));                                                          // гар
  }
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6), grey, 0, 0.66, 0));
  g.add(ball(0.025, std(0xff4d5a, { emissive: 0xff4d5a, emissiveIntensity: 0.4 }), 0, 0.72, 0));
  const key = new THREE.Group(); key.position.set(0, 0.32, -0.12);
  const shaft = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8), grey, 0, 0, -0.03); shaft.rotation.x = Math.PI / 2; key.add(shaft);
  const ring = mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 20), grey, 0, 0, -0.08); key.add(ring);
  g.add(key); g.userData.key = key;
  return g;
}

export function mushroom() {
  const g = new THREE.Group();
  const stem = once('mush-stem', () => sculpt((x, y, z) => {
    const r = Math.hypot(x, z); let d = limb(x, y, z, 0, 0.03, 0, 0.012, 0.3, 0, 0.066, 0.046);
    d = smin(d, ell(x, y, z, 0, 0.035, 0, 0.09, 0.055, 0.09), 0.03);
    const skirt = Math.max(Math.abs(y - 0.235 + (r - 0.05) * 0.75) - 0.0085, r - 0.1 - 0.006 * Math.sin(Math.atan2(z, x) * 9));
    return smax(smin(d, skirt, 0.014), -y, 0.004);
  }, [-0.13, -0.02, -0.13], [0.13, 0.34, 0.13], 0.0075, (p, n, c) => { c.set('#f7efdf').lerp(col('#cdbb98'), 0.55 * noise(p.x * 60, p.y * 9, p.z * 60) * ss(0.2, 0.05, p.y)); return 0; }));
  g.add(new THREE.Mesh(stem, std(0xffffff, { vertexColors: true, roughness: 0.85 })));
  const cap = once('mush-cap', () => sculpt((x, y, z) => {
    let d = ell(x, y, z, 0.012, 0.3, 0, 0.225, 0.165, 0.225);
    d = smax(d, -(y - 0.285), 0.03); d = smax(d, -ell(x, y, z, 0.012, 0.262, 0, 0.19, 0.05, 0.19), 0.012);
    return d;
  }, [-0.24, 0.24, -0.24], [0.26, 0.49, 0.24], 0.0105, (p, n, c) => {
    c.set('#d4201c').lerp(col('#ff5a2a'), ss(0.2, 0.02, Math.hypot(p.x, p.z)) * 0.45).multiplyScalar(0.92 + 0.14 * noise(p.x * 20, p.y * 20, p.z * 20));
    const a = Math.atan2(p.z, p.x - 0.012); if (n.y < -0.12) c.set('#f6ead2').multiplyScalar(0.72 + 0.3 * Math.abs(Math.sin(a * 26))); return 0;
  }));
  g.add(new THREE.Mesh(cap, std(0xffffff, { vertexColors: true, roughness: 0.22 })));
  const wart = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), std(0xfff6e6, { roughness: 0.9 }), 34), d = new THREE.Object3D();
  for (let i = 0; i < 34; i++) { const q = Math.sqrt((i + 0.6) / 34) * 1.38, a = i * 2.4 + 0.3 * hsh(i, 1, 1), s = (0.022 - 0.008 * q) * (0.7 + 0.6 * hsh(i, 2, 1)); d.position.set(0.012 + 0.226 * Math.sin(q) * Math.cos(a), 0.3 + 0.165 * Math.cos(q), 0.226 * Math.sin(q) * Math.sin(a)); d.lookAt(d.position.x * 2.2, 0.3 + (d.position.y - 0.3) * 3, d.position.z * 2.2); d.scale.set(s, s * (0.8 + 0.4 * hsh(i, 3, 1)), s * 0.5); d.updateMatrix(); wart.setMatrixAt(i, d.matrix); }
  g.add(wart);
  return g;
}

export function ladybug() {
  const g = new THREE.Group(), blk = std(0x14141c, { roughness: 0.28 });
  // хатуу далавч: дээрээс нь харсан зураг — 7 толбо, голын зай
  const skin = once('lady', () => { const t = canvasTexture(1024, 1024, (c, w) => {
    const X = x => (x / 0.62 + 0.5) * w, Y = z => (0.5 - z / 0.76) * w, q = c.createRadialGradient(w * 0.5, w * 0.45, 40, w * 0.5, w * 0.5, w * 0.62); q.addColorStop(0, '#ff4a2a'); q.addColorStop(0.6, '#e0201a'); q.addColorStop(1, '#9c0f12'); c.fillStyle = q; c.fillRect(0, 0, w, w);
    c.fillStyle = '#14141c'; const dot = (x, z, rx, rz, a = 0) => { c.beginPath(); c.ellipse(X(x), Y(z), (rx / 0.62) * w, (rz / 0.76) * w, a, 0, 7); c.fill(); };
    dot(0, 0.24, 0.052, 0.05); for (const s of [-1, 1]) { dot(s * 0.125, 0.105, 0.046, 0.05); dot(s * 0.13, -0.07, 0.05, 0.053); dot(s * 0.075, -0.225, 0.034, 0.035); }
    c.fillStyle = '#fff2e4'; dot(-0.075, 0.27, 0.022, 0.02); dot(0.075, 0.27, 0.022, 0.02);
    c.strokeStyle = '#4c0608'; c.lineWidth = 7; c.beginPath(); c.moveTo(w / 2, Y(0.3)); c.lineTo(w / 2, Y(-0.38)); c.stroke();
  }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; });
  const shell = once('lady-geo', () => { const q = sculpt((x, y, z) => { let d = ell(x, y, z, 0, 0.055, -0.03, 0.265, 0.235, 0.325); d = smax(d, -(y - 0.075), 0.03); return smax(d, 0.007 - Math.hypot(x, Math.max(0, 0.285 - y - 0.62 * (z + 0.03) * (z + 0.03)) * 0.5), 0.01); }, [-0.3, 0.03, -0.4], [0.3, 0.32, 0.33], 0.0135);
    const p = q.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 0.62 + 0.5; uv[i * 2 + 1] = p.getZ(i) / 0.76 + 0.5; } q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return q; });
  const sm = std(0xffffff, { map: skin, roughness: 0.12 }); g.add(new THREE.Mesh(shell, sm));
  g.add(ball(1, std(0x1b1b22, { roughness: 0.6 }), 0, 0.075, -0.03, 0.235, 0.045, 0.3));                                     // хэвлий
  const front = once('lady-head', () => sculpt((x, y, z) => { const ax = Math.abs(x); let d = ell(x, y, z, 0, 0.115, 0.285, 0.165, 0.095, 0.095); d = smin(d, ell(x, y, z, 0, 0.09, 0.385, 0.088, 0.066, 0.062), 0.02); return d; }, [-0.2, 0, 0.16], [0.2, 0.24, 0.48], 0.009, (p, n, c) => {
    const ax = Math.abs(p.x); c.set('#17171f'); c.lerp(col('#fff3e2'), Math.max(ss(0.052, 0.04, Math.hypot(ax - 0.128, (p.y - 0.115) * 0.7, p.z - 0.315)), ss(0.024, 0.017, Math.hypot(ax - 0.04, p.y - 0.13, p.z - 0.425)))); return 0; }));
  g.add(new THREE.Mesh(front, std(0xffffff, { vertexColors: true, roughness: 0.2 })));
  for (const s of [-1, 1]) {
    const e = ball(0.022, std(0x0b0b10, { roughness: 0.04 }), s * 0.074, 0.098, 0.405, 0.8, 1, 1); g.add(e); g.add(ball(0.006, shine(), s * 0.084, 0.108, 0.421));
    g.add(tubeAlong([[s * 0.035, 0.12, 0.44], [s * 0.07, 0.165, 0.49], [s * 0.105, 0.165, 0.52]], 0.0055, blk)); g.add(ball(0.011, blk, s * 0.107, 0.165, 0.522, 1, 0.9, 1.4));
    for (const [z, dz] of [[0.17, 0.1], [0.0, 0.01], [-0.16, -0.1]]) {                                                       // гурван хос, үетэй хөл
      g.add(tubeAlong([[s * 0.12, 0.07, z], [s * 0.22, 0.095, z + dz * 0.5], [s * 0.29, 0.085, z + dz * 0.8]], 0.0125, blk));
      g.add(tubeAlong([[s * 0.29, 0.085, z + dz * 0.8], [s * 0.325, 0.04, z + dz * 1.1], [s * 0.345, 0.008, z + dz * 1.4]], 0.008, blk));
      g.add(tubeAlong([[s * 0.345, 0.008, z + dz * 1.4], [s * 0.37, 0.007, z + dz * 1.7], [s * 0.385, 0.004, z + dz * 1.8]], 0.005, blk));
    }
  }
  g.scale.setScalar(1.05);
  return g;
}

export function bird() {
  // Бор шувуу: хүрэн зулай, саарал хацар, хар эрүү, судалтай нуруу, далавчны цагаан зурвас
  const g = new THREE.Group(), C = { brown: col('#a4683a'), dark: col('#2c1c12'), buff: col('#d9c6a6'), grey: col('#b9b2a6'), cap: col('#8a4a26'), white: col('#f6eee0') };
  const body = once('bird', () => sculpt((x, y, z) => {
    const ax = Math.abs(x);
    let d = smin(limb(x, y, z, 0, 0.32, 0.055, 0, 0.255, -0.1, 0.105, 0.085), ell(x, y, z, 0, 0.255, 0.02, 0.118, 0.115, 0.13), 0.06);
    d = smin(d, ell(x, y, z, 0, 0.45, 0.09, 0.084, 0.08, 0.088), 0.075);
    d = smin(d, limb(x, y, z, 0, 0.235, -0.13, 0, 0.2, -0.22, 0.06, 0.03), 0.05);
    d = smin(d, ell(ax, y - 0.28 * (z + 0.05), z, 0.103, 0.285, -0.045, 0.03, 0.078, 0.15), 0.008);                          // далавч
    d = smin(d, limb(ax, y, z, 0.045, 0.19, 0.0, 0.045, 0.135, 0.015, 0.045, 0.022), 0.03);                                  // гуя
    return d;
  }, [-0.17, 0.1, -0.27], [0.17, 0.55, 0.2], 0.0105, (p, n, c) => {
    const ax = Math.abs(p.x), wing = ss(0.0, 0.012, 0.012 - ell(ax, p.y - 0.28 * (p.z + 0.05), p.z, 0.103, 0.285, -0.045, 0.032, 0.08, 0.152)), head = ss(0.39, 0.42, p.y), wy = p.y - 0.28 * (p.z + 0.05);
    c.copy(C.buff).lerp(C.white, ss(0.22, 0.15, p.y) * 0.6);
    const back = ss(0.05, 0.45, n.y) * (1 - head) * ss(0.24, 0.3, p.y), str = ss(0.35, 0.75, Math.sin(p.x * 95) * 0.5 + 0.5);
    c.lerp(C.brown, back).lerp(C.dark, back * str * 0.75);
    if (wing > 0) { c.lerp(C.brown, wing).lerp(C.dark, wing * ss(0.3, 0.8, Math.sin((wy + p.z * 0.35) * 150) * 0.5 + 0.5) * ss(0.02, -0.05, p.z) * 0.85).lerp(C.white, wing * ss(0.012, 0.005, Math.abs(p.z - 0.03 - (wy - 0.285) * 0.5)) * 0.95); }
    const cheek = Math.hypot(ax - 0.07, p.y - 0.435, p.z - 0.09);
    c.lerp(C.grey, head).lerp(C.white, head * ss(0.075, 0.05, cheek)).lerp(C.cap, head * ss(0.462, 0.482, p.y + 0.12 * (0.09 - p.z)));
    c.lerp(C.dark, ss(0.03, 0.018, Math.hypot(ax * 0.75, (p.y - 0.385) * 0.6, p.z - 0.165)) * 0.95).lerp(C.dark, head * ss(0.018, 0.008, Math.abs(p.y - 0.462)) * ss(0.02, 0.06, p.z) * ss(0.03, 0.05, ax));   // хар эрүү, нүдний зураас
    return 0.02 - 0.012 * wing - 0.009 * head;
  }));
  g.add(furry(body, { lay: [0, -0.55, -1.7], freq: 105 }));
  const quill = (L, W, tint) => new THREE.Mesh(sheet(6, 10, (u, v) => [u * W * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.12)) ** 0.5, -v * L, 0.1 * W * u * u], (u, v, c) => { c.copy(tint).lerp(C.buff, ss(0.72, 0.95, Math.abs(u)) * 0.8); if (Math.abs(u) < 0.06) c.copy(C.dark); }), leafMat({ roughness: 0.8 }));
  for (let i = -3; i <= 3; i++) { const q = quill(0.2 - Math.abs(i) * 0.006, 0.019, C.brown.clone().lerp(C.dark, 0.45)); q.position.set(i * 0.008, 0.215 + 0.003 * (3 - Math.abs(i)), -0.2); q.rotation.set(1.12, 0, i * 0.055, 'ZXY'); g.add(q); }   // сүүлний өд
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const q = quill(0.15 + i * 0.012, 0.018, C.brown.clone().lerp(C.dark, 0.25 + 0.08 * i)); q.position.set(s * (0.125 - i * 0.009), 0.27 - i * 0.012, -0.075 - i * 0.004); q.rotation.set(1.05 + i * 0.03, 0, s * (0.1 + i * 0.012), 'ZXY'); g.add(q); }   // далавчны үзүүр
  const head = new THREE.Group(); head.position.set(0, 0.45, 0.09); g.add(head);
  const beakM = std(0x4a4038, { roughness: 0.35 });
  const up = mesh(new THREE.ConeGeometry(0.024, 0.062, 20), beakM, 0, -0.012, 0.108); up.rotation.x = Math.PI / 2 + 0.12; up.scale.x = 0.85; head.add(up);
  const lo = mesh(new THREE.ConeGeometry(0.019, 0.05, 20), std(0x6b5d50, { roughness: 0.4 }), 0, -0.024, 0.1); lo.rotation.x = Math.PI / 2 - 0.06; head.add(lo);
  for (const s of [-1, 1]) { const e = eyeball(0.0145, '#3a2010', { pupil: 0.75 }); e.position.set(s * 0.066, 0.014, 0.05); e.rotation.y = s * 1.0; head.add(e); }
  const legM = std(0xc98f6a, { roughness: 0.6 });
  for (const s of [-1, 1]) {
    g.add(tubeAlong([[s * 0.045, 0.15, 0.012], [s * 0.05, 0.09, -0.012], [s * 0.052, 0.012, 0.02]], 0.0062, legM));
    for (const [a, L] of [[-0.45, 0.062], [0, 0.07], [0.45, 0.062], [Math.PI, 0.05]]) { const dx = Math.sin(a) * L, dz = Math.cos(a) * L; g.add(tubeAlong([[s * 0.052, 0.012, 0.02], [s * 0.052 + dx * 0.5, 0.015, 0.02 + dz * 0.5], [s * 0.052 + dx, 0.004, 0.02 + dz]], 0.0042, legM)); }
  }
  g.userData.head = head;
  return g;
}

export function frog() {
  const g = new THREE.Group();
  const body = once('frog', () => sculpt((x, y, z) => {
    const ax = Math.abs(x);
    let d = limb(x, y, z, 0, 0.205, 0.08, 0, 0.115, -0.14, 0.115, 0.1);
    d = smin(d, ell(x, y, z, 0, 0.225, 0.15, 0.125, 0.07, 0.11), 0.06);                                                       // өргөн толгой
    d = smin(d, ell(x, y, z, 0, 0.13, 0.06, 0.11, 0.1, 0.13), 0.05);
    d = smin(d, ell(ax, y, z, 0.078, 0.29, 0.135, 0.042, 0.04, 0.045), 0.03);                                                 // нүдний товгор
    d = smin(d, limb(ax, y, z, 0.1, 0.1, -0.12, 0.215, 0.115, 0.03, 0.06, 0.042), 0.03);                                      // гуя
    d = smin(d, limb(ax, y, z, 0.215, 0.1, 0.035, 0.165, 0.032, -0.13, 0.038, 0.022), 0.014);                                 // шилбэ
    d = smin(d, limb(ax, y, z, 0.165, 0.024, -0.13, 0.235, 0.016, 0.035, 0.022, 0.015), 0.014);                               // тавхай
    d = smin(d, limb(ax, y, z, 0.105, 0.17, 0.12, 0.155, 0.095, 0.14, 0.036, 0.026), 0.025);                                  // бугалга
    d = smin(d, limb(ax, y, z, 0.155, 0.095, 0.14, 0.12, 0.02, 0.205, 0.025, 0.018), 0.014);
    for (const [bx, bz] of [[0.205, 0.14], [0.25, 0.135], [0.29, 0.105]]) d = smin(d, limb(ax, y, z, 0.235, 0.014, 0.03, bx, 0.009, bz, 0.013, 0.007), 0.016);   // арын хуруу
    for (const [bx, bz] of [[0.085, 0.27], [0.125, 0.285], [0.17, 0.265]]) d = smin(d, limb(ax, y, z, 0.12, 0.016, 0.205, bx, 0.009, bz, 0.012, 0.008), 0.014);
    const mr = Math.hypot(x / 0.128, (z - 0.14) / 0.123); d = smax(d, 0.0045 - Math.hypot(y - 0.208 - 0.02 * ax / 0.12, (mr - 1.0) * 0.1), 0.01);   // амны зураас
    return smax(d, -y + 0.002, 0.006);
  }, [-0.32, -0.02, -0.26], [0.32, 0.35, 0.31], 0.0095, (p, n, c) => {
    const ax = Math.abs(p.x), q = noise(p.x * 16 + 5, p.y * 16, p.z * 16);
    c.set('#4f9e35').lerp(col('#86c94a'), ss(-0.1, 0.9, n.y) * 0.6).lerp(col('#23551f'), ss(0.6, 0.68, q) * 0.85 * ss(-0.2, 0.2, n.y));
    c.lerp(col('#f3efc6'), ss(0.05, -0.55, n.y) * ss(0.24, 0.17, p.y)).lerp(col('#f3efc6'), ss(0.205, 0.19, p.y) * ss(0.1, 0.18, p.z) * ss(0.12, 0.1, ax));
    c.lerp(col('#d9c65a'), ss(0.012, 0.004, Math.abs(ax - 0.085 - (p.z + 0.1) * 0.04)) * ss(0.35, 0.7, n.y) * ss(0.12, 0.08, p.z) * ss(0.13, 0.16, p.y));   // нурууны шар зурвас
    if (Math.hypot(ax - 0.028, p.y - 0.262, p.z - 0.248) < 0.009) c.set('#17301a');
    return 0;
  }));
  g.add(hide(body, { cells: 95, edge: 0.05, bump: 0.12, rough: 0.27 }));
  for (const s of [-1, 1]) { const e = eyeball(0.0335, '#e2a52a', { slit: true }); e.position.set(s * 0.093, 0.297, 0.152); e.rotation.set(-0.12, s * 0.72, 0); g.add(e); }
  g.userData.live = t => { const k = 1 + 0.012 * Math.sin(t * 7); g.scale.set(1, k, 1); };
  return g;
}

export function lizard() {
  const g = new THREE.Group();
  const T = [[0, 0.07, -0.13, 0.042], [0.02, 0.055, -0.25, 0.034], [0.065, 0.04, -0.36, 0.025], [0.075, 0.028, -0.47, 0.017], [0.03, 0.019, -0.56, 0.011], [-0.05, 0.013, -0.62, 0.0065], [-0.13, 0.01, -0.63, 0.0035]];
  const body = once('lizard', () => sculpt((x, y, z) => {
    const ax = Math.abs(x);
    let d = ell(x, y, z, 0, 0.078, 0.0, 0.072, 0.052, 0.165);
    d = smin(d, limb(x, y, z, 0, 0.085, 0.13, 0, 0.1, 0.235, 0.042, 0.036), 0.04);
    d = smin(d, ell(x, y, z, 0, 0.108, 0.27, 0.047, 0.036, 0.062), 0.025); d = smin(d, ell(x, y, z, 0, 0.1, 0.325, 0.026, 0.021, 0.035), 0.025);
    for (let i = 0; i < T.length - 1; i++) d = smin(d, limb(x, y, z, T[i][0], T[i][1], T[i][2], T[i + 1][0], T[i + 1][1], T[i + 1][2], T[i][3], T[i + 1][3]), 0.02);
    const leg = (ox, oz, kx, ky, kz, fx, fz) => { let q = smin(limb(ax, y, z, ox, 0.07, oz, kx, ky, kz, 0.024, 0.017), limb(ax, y, z, kx, ky, kz, fx, 0.014, fz, 0.016, 0.01), 0.01); return q; };
    d = smin(d, leg(0.045, 0.125, 0.125, 0.085, 0.1, 0.15, 0.175), 0.018); d = smin(d, leg(0.045, -0.1, 0.135, 0.09, -0.06, 0.155, -0.15), 0.018);
    d = smax(d, 0.0028 - Math.hypot(y - 0.098 - 0.06 * (0.33 - z), Math.max(0, 0.262 - z)), 0.006);                            // ам
    return d;
  }, [-0.2, -0.01, -0.66], [0.2, 0.16, 0.38], 0.0085, (p, n, c) => {
    const ax = Math.abs(p.x), q = noise(p.x * 26, p.y * 26, p.z * 26 + 4);
    c.set('#7f9440').lerp(col('#a9b65c'), ss(0, 0.9, n.y) * 0.5).lerp(col('#3a4a1c'), ss(0.56, 0.64, q) * 0.85);
    c.lerp(col('#e6e3a4'), ss(0.008, 0.003, Math.abs(ax - 0.036)) * ss(0.2, 0.6, n.y) * ss(0.24, 0.2, p.z) * ss(-0.3, -0.2, p.z) * 0.85).lerp(col('#ece6bd'), ss(0.0, -0.5, n.y)); return 0;
  }));
  g.add(hide(body, { cells: 90, edge: 0.26, bump: 0.35, rough: 0.5, stretch: [1, 1, 0.8] }));
  const tm = std(0x7f9440, { roughness: 0.6 });
  for (const s of [-1, 1]) {
    const e = eyeball(0.0135, '#d9902a', { pupil: 0.5 }); e.position.set(s * 0.039, 0.118, 0.285); e.rotation.set(-0.15, s * 1.05, 0); g.add(e);
    for (const [fx, fz] of [[0.15, 0.175], [0.155, -0.15]]) for (let k = 0; k < 5; k++) { const a = -0.85 + k * 0.42, L = 0.034 + 0.014 * Math.sin(k * 0.9); g.add(tubeAlong([[s * fx, 0.012, fz], [s * (fx + Math.sin(a) * L * 0.55), 0.013, fz + Math.cos(a) * L * 0.55], [s * (fx + Math.sin(a) * L), 0.003, fz + Math.cos(a) * L]], 0.0032, tm)); }
  }
  return g;
}
