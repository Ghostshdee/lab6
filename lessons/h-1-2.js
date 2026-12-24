// Хими · Бүлэг 1 · Бодисын төлөвийн шилжилт (сурах бичиг, х. 97).
// 3D лаборатори: (1) 🔥 Халаах, хөргөх — битүү саван дахь мөсийг халааж ус, уур болгоод буцааж хөлдөөнө. Бөөмс нэг нэгээрээ эгнээнээсээ салж, усны гадаргаас
//   нисэж гарна; термометр ба график 0 °C, 100 °C дээр «тавцан» үүсгэнэ. (2) 🔎 Амьдралаас — зайрмаг, хүйтэн аяга, хатаж буй хувцас, мөсөн унжлага, цонхны хяруу, өвлийн угаалга.
import { THREE, makeStage, h, button, bench, pedestal, canvasTexture } from './kit.js';
import { std, glow, glassy, put, V, rng, mesh, box, cyl, ball, lathe, smooth, tube, quiet, puffs, flyer, tabsUI, gridUI, askUI, tableUI, showEl } from './parts.js';

const D0 = 0.19, R0 = D0 / 2, GX = 0.21, GY = 0.185, N = 91, RJ = 0.86, TOP = 2.1, VL = 0.86;
const SITES = []; for (let k = 0; k < 7; k++) { const n = k % 2 ? 3 : 4; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) SITES.push([(i - (n - 1) / 2) * GX, R0 + k * GY, (j - (n - 1) / 2) * GX]); }
const MID = R0 + 3 * GY, FAR = s => Math.max(Math.abs(s[0]) / 0.32, Math.abs(s[2]) / 0.32, Math.abs(s[1] - MID) / 0.56) + 0.001 * s[0] + 0.0007 * s[2];
SITES.sort((a, b) => FAR(a) - FAR(b));      // эхэнд нь голынх: хайлахдаа гаднаасаа, хөлдөхдөө голоосоо
// Дулааны зам: [эхлэх °C, дуусах °C, үргэлжлэх сек]
const SEG = [[-20, 0, 4], [0, 0, 7], [0, 100, 8], [100, 100, 10], [100, 120, 2]], QMAX = SEG.reduce((a, s) => a + s[2], 0);
function stateAt(q) { let i = 0; while (i < 4 && q > SEG[i][2]) { q -= SEG[i][2]; i++; } const f = Math.min(1, q / SEG[i][2]); return { seg: i, f, T: SEG[i][0] + (SEG[i][1] - SEG[i][0]) * f, solid: i === 0 ? 1 : i === 1 ? 1 - f : 0, gas: i < 3 ? 0 : i === 3 ? f : 1 }; }
const CHG = [
  { k: 'melt', name: 'Хайлах', way: 'Хатуу → шингэн', at: '0 °C' }, { k: 'boil', name: 'Уурших (буцлах)', way: 'Шингэн → хий', at: '100 °C' },
  { k: 'cond', name: 'Шингэрэх', way: 'Хий → шингэн', at: '100 °C' }, { k: 'freeze', name: 'Хөлдөх', way: 'Шингэн → хатуу', at: '0 °C' },
];
const NAMES = { melt: 'Хайлах', freeze: 'Хөлдөх', boil: 'Уурших', cond: 'Шингэрэх', sub: 'Сублимаци', des: 'Хяруутах' };
const LIFE = [
  { k: 'ice', name: 'Зайрмаг', icon: '🍦', a: 'melt', q: 'Наранд зайрмаг дусалж байна. Юу болж байна вэ?', ok: 'Хатуу зайрмаг дулаан авч шингэн болж байна.', no: 'Хатуу зайрмаг ямар төлөвтэй болж дусалж байна вэ?' },
  { k: 'glass', name: 'Хүйтэн аяга', icon: '🥤', a: 'cond', q: 'Хүйтэн ундааны аяганы ГАДНА талд дусал үүсжээ. Хаанаас ирсэн бэ?', ok: 'Агаар дахь усны уур хүйтэн шилэнд хүрээд ус болсон.', no: 'Аяга цоороогүй. Агаарт нүдэнд харагдахгүй юу байдаг вэ?' },
  { k: 'shirt', name: 'Зуны угаалга', icon: '👕', a: 'boil', q: 'Нойтон цамц оосор дээр хатаж байна. Ус хаашаа явсан бэ?', ok: 'Ус буцлаагүй ч гадаргаасаа аажим ууршиж, агаарт тархсан.', no: 'Ус дусахгүй ч алга болж байна: агаар руу ямар хэлбэрээр орсон бэ?' },
  { k: 'icicle', name: 'Мөсөн унжлага', icon: '🧊', a: 'freeze', q: 'Дээврээс дусах ус унжлага болж урт болсоор байна. Юу болж байна вэ?', ok: 'Дусал бүр унаж амжилгүй хүйтэнд хатуу болж нэмэгддэг.', no: 'Шингэн дусал ямар төлөвтэй болж тогтож байна вэ?' },
  { k: 'frost', name: 'Цонхны хяруу', icon: '❄️', a: 'des', q: 'Хүйтэн цонхон дээр хяруун хээ гарчээ. Дундаа ус болоогүй. Юу болсон бэ?', ok: 'Усны уур шингэн болохгүйгээр шууд мөсөн талст болсон.', no: 'Эхлэл нь агаар дахь уур, төгсгөл нь мөсөн талст. Дунд нь ус байгаагүй.' },
  { k: 'cold', name: 'Өвлийн угаалга', icon: '🥶', a: 'sub', q: '−25 °C-д гадаа хөлдсөн цамц хэд хоногийн дараа хатжээ. Мөс нь хайлаагүй. Юу болсон бэ?', ok: 'Мөс ус болохгүйгээр шууд уур болж ууршсан.', no: 'Эхлэл нь мөс, төгсгөл нь уур. Дунд нь ус байгаагүй.' },
];
const VIEWS = {
  wide: { heat: [[0.7, 1.7, 6.3], [0.1, 0.72, 0]], life: [[0.5, 1.75, 4.5], [0, 0.98, 0]] },
  narrow: { heat: [[0.7, 2.2, 8.5], [0.1, 1.15, 0]], life: [[0.5, 2.2, 5.8], [0, 1.35, 0]] },
};

// ── Бөөмсийн загвар ──
function particles() {
  const r = rng(777), ga = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r()), p = SITES.map(s => [...s]), v = p.map(() => [0, 0, 0]), f = p.map(() => [0, 0, 0]), ph = p.map(() => [r() * 6, r() * 6, r() * 6]), kind = p.map(() => 's');
  const S = { p, kind, t: 0, level: 0, oy: 0, span: [R0, R0 + 6 * GY] }, SIG2 = (D0 / 1.12246) ** 2, EPS = 0.0926, CUT = 6.25 * SIG2;
  const wall = (i, b) => { const a = p[i], w = v[i], m = RJ - R0 - 0.012, q = Math.hypot(a[0], a[2]); if (q > m) { const x = a[0] / q, z = a[2] / q, d = w[0] * x + w[2] * z; a[0] = x * m; a[2] = z * m; if (d > 0) { w[0] -= (1 + b) * d * x; w[2] -= (1 + b) * d * z; } } if (a[1] < R0) { a[1] = R0; if (w[1] < 0) w[1] *= -b; } if (a[1] > TOP - R0) { a[1] = TOP - R0; if (w[1] > 0) w[1] *= -b; } };
  // ns — хатуу бөөмийн тоо (эхний ns байр), ng — хийн бөөмийн тоо
  S.set = (ns, ng) => {
    for (let i = 0; i < N; i++) { if (i < ns && kind[i] === 'l') kind[i] = 's'; else if (i >= ns && kind[i] === 's') { kind[i] = 'l'; v[i] = [0, 0, 0]; } }
    let g = kind.filter(k => k === 'g').length;
    while (g < ng) { let b = -1; for (let i = 0; i < N; i++) if (kind[i] === 'l' && (b < 0 || p[i][1] > p[b][1])) b = i; if (b < 0) break; kind[b] = 'g'; const a = r() * 6.283; v[b] = [0.6 * Math.cos(a), 0.9 + 0.5 * r(), 0.6 * Math.sin(a)]; g++; }
    while (g > ng) { let b = -1; for (let i = 0; i < N; i++) if (kind[i] === 'g' && (b < 0 || p[i][1] < p[b][1])) b = i; kind[b] = 'l'; v[b] = [0, -0.4, 0]; g--; }
  };
  S.step = (dt, T) => {
    S.t += dt; const ns = kind.filter(k => k === 's').length, nl = kind.filter(k => k === 'l').length; S.level = ((nl * VL) / N + ns * 0.0085) / (Math.PI * RJ * RJ);
    if (ns) { let a = 9, b = 0; for (let i = 0; i < ns; i++) { a = Math.min(a, SITES[i][1]); b = Math.max(b, SITES[i][1]); } const H = b - a + D0, want = Math.max(0, S.level - 0.9 * H) - (a - R0); S.oy += (want - S.oy) * Math.min(1, dt * 1.5); S.span = [a + S.oy, b + S.oy]; }   // мөс усан дээр хөвнө
    const A = 0.004 + 0.011 * Math.max(0, Math.min(1, (T + 20) / 20)), k = Math.min(1, dt * 5);
    for (let i = 0; i < N; i++) if (kind[i] === 's') for (let c = 0; c < 3; c++) p[i][c] += (SITES[i][c] + (c === 1 ? S.oy : 0) + A * Math.sin(S.t * (15 + c * 2.3 + (i % 5)) + ph[i][c]) - p[i][c]) * k;
    if (nl) {
      const m = Math.max(1, Math.ceil(dt / 0.0034)), q = dt / m, gam = 0.9, kt = 0.05 + 0.045 * Math.max(0, Math.min(1, T / 100)), kick = Math.sqrt(2 * gam * kt * q);
      for (let s = 0; s < m; s++) {
        for (const a of f) { a[0] = 0; a[1] = -1; a[2] = 0; }
        for (let i = 0; i < N; i++) { if (kind[i] === 'g') continue; for (let j = i + 1; j < N; j++) { if (kind[j] === 'g' || (kind[i] === 's' && kind[j] === 's')) continue; const x = p[i][0] - p[j][0], y = p[i][1] - p[j][1], z = p[i][2] - p[j][2]; let d2 = x * x + y * y + z * z; if (d2 > CUT) continue; d2 = Math.max(d2, 0.72 * SIG2); const s6 = (SIG2 / d2) ** 3, w = (24 * EPS * (2 * s6 * s6 - s6)) / d2; f[i][0] += w * x; f[i][1] += w * y; f[i][2] += w * z; f[j][0] -= w * x; f[j][1] -= w * y; f[j][2] -= w * z; } }
        for (let i = 0; i < N; i++) if (kind[i] === 'l') { for (let c = 0; c < 3; c++) { v[i][c] = Math.max(-2.2, Math.min(2.2, v[i][c] * (1 - gam * q) + f[i][c] * q + kick * ga())); p[i][c] += v[i][c] * q; } wall(i, 0.4); }
      }
    }
    const g = []; for (let i = 0; i < N; i++) if (kind[i] === 'g') g.push(i);
    const u0 = 1.1 + 0.25 * Math.max(0, (T - 100) / 20);
    for (const i of g) { for (let c = 0; c < 3; c++) p[i][c] += v[i][c] * dt; if (p[i][1] < S.level + R0 && v[i][1] < 0) { p[i][1] = Math.max(p[i][1], S.level + R0); v[i][1] *= -1; } wall(i, 1); const l = Math.hypot(...v[i]) || 1, w = 1 + (u0 / l - 1) * Math.min(1, dt * 2); for (let c = 0; c < 3; c++) v[i][c] *= w; }
    for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) { const i = g[a], j = g[b], x = p[i][0] - p[j][0], y = p[i][1] - p[j][1], z = p[i][2] - p[j][2], l = Math.hypot(x, y, z); if (l >= D0 || l < 1e-6) continue; const e = [x / l, y / l, z / l], u = (v[i][0] - v[j][0]) * e[0] + (v[i][1] - v[j][1]) * e[1] + (v[i][2] - v[j][2]) * e[2]; for (let c = 0; c < 3; c++) { const o = ((D0 - l) / 2) * e[c]; p[i][c] += o; p[j][c] -= o; if (u < 0) { v[i][c] -= u * e[c]; v[j][c] += u * e[c]; } } }
  };
  return S;
}
const flameMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 }, p: { value: 0 } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 c = modelViewMatrix * vec4(0., position.y, 0., 1.); c.x += position.x; gl_Position = projectionMatrix * c; }',
  fragmentShader: `varying vec2 u; uniform float t, p; float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main(){ float x = (u.x - .5) * 2., y = u.y; x += (n(vec2(x * 1.5, y * 2.2 - t * 2.4)) - .5) * .75 * y; float w = .72 * pow(sin(3.1416 * pow(clamp(y * .95 + .04, 0., 1.), .58)), 1.15) + .001, d = 1. - abs(x) / w; float a = smoothstep(0., .45, d); vec3 c = mix(vec3(1., .42, .04), vec3(1., .86, .35), smoothstep(.15, .8, d)); c = mix(vec3(.12, .3, 1.), c, smoothstep(.02, .3, y)); gl_FragColor = vec4(c * a * p, a * p * .92); }` });

// ── Амьдралын жишээнүүд ──
function life() {
  const M = {}, L = [], r = rng(31), d = new THREE.Object3D(), snow = std(0xf4f8ff, { roughness: 0.95 });
  const vapour = (g, n, at0) => { const a = puffs(n * 2, 0xeaf3ff).map(m => { g.add(m); return { m, u: r(), a: r() * 6.28, q: r(), z: r() }; }); L.push(t => a.forEach(q => { const u = (t * 0.22 + q.u) % 1; q.m.position.set(...at0(q, u)); q.m.scale.setScalar(0.16 + 0.42 * u); q.m.material.opacity = 0.42 * Math.sin(u * Math.PI); })); };
  { const g = new THREE.Group(), waf = canvasTexture(128, 128, (c, w) => { c.fillStyle = '#e0a254'; c.fillRect(0, 0, w, w); c.strokeStyle = '#a8662a'; c.lineWidth = 7; for (let i = -4; i < 9; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 128, 128); c.moveTo(i * 32 + 128, 0); c.lineTo(i * 32, 128); c.stroke(); } }); waf.repeat.set(4, 2);
    const cone = lathe([[0.015, 0], [0.33, 0.95], [0.35, 0.95], [0.35, 1.0], [0.3, 1.0]], std(0xffffff, { map: waf, roughness: 0.8, side: THREE.DoubleSide })), pink = std(0xff8fb0, { roughness: 0.35 }), cream = std(0xfff0cf, { roughness: 0.35 });
    g.add(cyl(0.2, 0.26, 0.05, std(0xc9d2e4, { metalness: 0.8, roughness: 0.3 }), 0, 0.03, 0)); const ring = mesh(new THREE.TorusGeometry(0.17, 0.014, 10, 40), std(0xc9d2e4, { metalness: 0.9, roughness: 0.25 }), 0, 0.52, 0); ring.rotation.x = Math.PI / 2; g.add(ring, cyl(0.012, 0.012, 0.5, std(0xc9d2e4, { metalness: 0.9 }), 0.17, 0.28, 0)); g.add(cone);
    const b1 = ball(0.36, pink, 0, 1.14, 0), b2 = ball(0.29, cream, 0.02, 1.5, 0); b1.scale.y = 0.88; g.add(b1, b2, ball(0.07, std(0xd3122f, { roughness: 0.15 }), 0.02, 1.82, 0)); const drips = [0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.05 + 0.2, s = cyl(0.036, 0.05, 1, pink, 0, 0, 0, 14), e = ball(0.052, pink, 0, 0, 0); g.add(s, e); return { a, s, e, o: r() }; }), dr = [0, 1].map(() => { const m = ball(0.035, pink, 0, 0, 0); g.add(m); return m; });
    const pud = cyl(0.3, 0.33, 0.015, pink, 0.02, 0.012, 0.3); g.add(pud);
    L.push(t => { drips.forEach(q => { const l = 0.1 + 0.2 * (0.5 + 0.5 * Math.sin(t * 0.5 + q.o * 6)), R = 0.345; q.s.scale.y = l; q.s.position.set(Math.cos(q.a) * R, 1.06 - l / 2, Math.sin(q.a) * R); q.e.position.set(Math.cos(q.a) * R, 1.06 - l, Math.sin(q.a) * R); }); dr.forEach((m, i) => { const u = (t * 0.6 + i * 0.5) % 1; m.position.set(0.05 + i * 0.05, 0.8 - 0.79 * u * u, 0.34); m.scale.set(1, 1.35, 1); }); pud.scale.setScalar(0.75 + 0.12 * Math.sin(t * 0.4)); }); M.ice = g; }
  { const g = new THREE.Group(); g.add(lathe([[0, 0.055], [0.335, 0.055], [0.39, 0.92], [0, 0.92]], std(0xff8f1f, { transparent: true, opacity: 0.72, roughness: 0.05, depthWrite: false, emissive: 0xc85000, emissiveIntensity: 0.35 })), lathe([[0, 0], [0.37, 0], [0.43, 1.2], [0.405, 1.2], [0.35, 0.05], [0, 0.05]], glassy(0xe6f4ff, 0.2)));
    for (const [x, y, z, a] of [[-0.12, 0.86, 0.08, 0.4], [0.13, 0.9, -0.05, 0.9], [0, 0.74, 0.14, 0.2], [-0.02, 0.92, -0.17, 1.3]]) { const c = box(0.19, 0.19, 0.19, glassy(0xf2fbff, 0.5), x, y, z); c.rotation.set(a, a * 2, a * 0.6); g.add(c); } const st = cyl(0.03, 0.03, 1.45, std(0x35c4a4), 0.1, 0.82, -0.05, 18); st.rotation.z = -0.22; g.add(st);
    const n = 260, im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), std(0xdaf1ff, { roughness: 0.02, metalness: 0.15, transparent: true, opacity: 0.85 }), n), q = Array.from({ length: n }, () => [r() * 6.283, r(), 0.007 + 0.014 * r() * r(), r()]); g.add(im); const run = [0, 1, 2].map(i => { const m = ball(0.024, std(0xdaf1ff, { roughness: 0.02 }), 0, 0, 0); g.add(m); return { m, a: 1.1 + i * 0.55 }; });
    L.push(t => { q.forEach((a, i) => { const y = 0.06 + 0.95 * a[1], R = 0.372 + 0.0525 * y, s = a[2] * Math.min(1, ((t * 0.1 + a[3]) % 1) * 2.2); d.position.set(Math.cos(a[0]) * R, y, Math.sin(a[0]) * R); d.scale.set(s, s * 1.15, s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true; run.forEach((o, i) => { const u = (t * 0.16 + i / 3) % 1, y = 0.95 - 0.92 * u * u, R = 0.375 + 0.0525 * y; o.m.position.set(Math.cos(o.a) * R, y, Math.sin(o.a) * R); o.m.scale.set(0.9, 1.5, 0.6); }); }); g.add(cyl(0.46, 0.46, 0.02, std(0x8a5a30, { roughness: 0.8 }), 0, -0.005, 0)); M.glass = g; }
  const shirtG = (color, cold) => { const g = new THREE.Group(), post = std(0x8a5a30, { roughness: 0.85 }); for (const x of [-0.95, 0.95]) g.add(cyl(0.035, 0.045, 1.75, post, x, 0.87, 0)); g.add(tube([[-0.95, 1.66, 0], [0, 1.58, 0], [0.95, 1.66, 0]], 0.008, std(0xf1ead8)));
    const s = new THREE.Shape(); [[-0.2, 0], [-0.62, -0.12], [-0.72, -0.42], [-0.52, -0.5], [-0.4, -0.3], [-0.38, -0.92], [0.38, -0.92], [0.4, -0.3], [0.52, -0.5], [0.72, -0.42], [0.62, -0.12], [0.2, 0]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); s.quadraticCurveTo(0, -0.17, -0.2, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 }), m = mesh(geo, std(color, { roughness: cold ? 0.25 : 0.85, side: THREE.DoubleSide }), 0, 1.6, -0.025); g.add(m); for (const x of [-0.17, 0.17]) g.add(box(0.03, 0.1, 0.07, std(0xffc93c), x, 1.61, 0)); g.add(box(0.012, 0.6, 0.012, std(0xffffff), 0, 1.02, 0.045)); for (let i = 0; i < 4; i++) { const b = cyl(0.02, 0.02, 0.012, std(0xffffff), 0.04, 1.32 - i * 0.16, 0.045, 14); b.rotation.x = Math.PI / 2; g.add(b); }
    if (cold) { const im = glassy(0xdff4ff, 0.7, { depthWrite: true }); for (let i = 0; i < 9; i++) { const c = mesh(new THREE.ConeGeometry(0.02 + 0.012 * r(), 0.1 + 0.13 * r(), 12), im, -0.36 + i * 0.09, 0.62, 0); c.rotation.x = Math.PI; c.position.y = 0.67 - c.geometry.parameters.height / 2; g.add(c); } const gr = cyl(1.12, 1.15, 0.06, snow, 0, 0.0, 0, 60); g.add(gr); const n = 60, fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.014, 0), glow(0xffffff), n), q = Array.from({ length: n }, () => [r() * 2.4 - 1.2, r(), r() * 1.6 - 0.8, r()]); fl.raycast = () => {}; g.add(fl); L.push(t => { q.forEach((a, i) => { const u = (t * 0.09 + a[1]) % 1; d.position.set(a[0] + 0.1 * Math.sin(t + i), 2.2 * (1 - u), a[2]); d.scale.setScalar(0.6 + a[3]); d.updateMatrix(); fl.setMatrixAt(i, d.matrix); }); fl.instanceMatrix.needsUpdate = true; }); }
    else { const gr = cyl(1.12, 1.15, 0.05, std(0x4f9f55, { roughness: 1 }), 0, 0.0, 0, 60); g.add(gr); const b = geo.attributes.position.array.slice(); L.push(t => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, b[i * 3 + 2] + 0.09 * -b[i * 3 + 1] * Math.sin(t * 2.2 + b[i * 3] * 3)); p.needsUpdate = true; }); }
    vapour(g, cold ? 8 : 12, (q, u) => [-0.4 + 0.8 * q.q, 0.9 + 0.5 * q.z + u * 0.7, 0.1 + 0.1 * Math.sin(q.a)]); return g; };
  M.shirt = shirtG(0x2f8fe8, false); M.cold = shirtG(0xe0566a, true);
  { const g = new THREE.Group(), roof = std(0x9a3f34, { roughness: 0.8 }), im = glassy(0xd2efff, 0.72, { depthWrite: true }); const rf = box(2.0, 0.09, 0.8, roof, 0, 1.78, -0.25); rf.rotation.x = 0.32; g.add(rf); const sn = box(2.02, 0.12, 0.8, snow, 0, 1.87, -0.28); sn.rotation.x = 0.32; g.add(sn, box(1.8, 1.55, 0.08, std(0xc08a54, { roughness: 0.9 }), 0, 0.85, -0.42)); for (let i = 1; i < 6; i++) g.add(box(1.8, 0.012, 0.09, std(0x7d5530), 0, 0.08 + i * 0.26, -0.42)); g.add(cyl(1.12, 1.15, 0.06, snow, 0, 0, 0, 60));
    const ic = [-0.78, -0.55, -0.28, 0.02, 0.3, 0.52, 0.8].map((x, i) => { const l = [0.5, 0.8, 0.45, 0.95, 0.6, 0.85, 0.4][i], m = mesh(new THREE.ConeGeometry(0.06 + 0.012 * (i % 3), l, 16), im, x, 1.66 - l / 2, 0.13); m.rotation.x = Math.PI; g.add(m); return { m, l, x }; }), dr = ic.map(q => { const m = ball(0.022, std(0xaee2ff, { roughness: 0.02 }), q.x, 1, 0.13); g.add(m); return m; });
    L.push(t => ic.forEach((q, i) => { const k = 0.8 + 0.2 * ((t * 0.05 + i * 0.13) % 1), u = (t * 0.45 + i * 0.27) % 1; q.m.scale.y = k; q.m.position.y = 1.66 - (q.l * k) / 2; dr[i].position.y = 1.62 - q.l * k * Math.min(1, u * 1.02); dr[i].position.z = 0.13 + 0.06 * (1 - u); dr[i].scale.setScalar(u > 0.92 ? (1 - u) * 12 : 1); })); M.icicle = g; }
  { const g = new THREE.Group(), fr = std(0xf3ead8, { roughness: 0.6 }), W = 512, cv = document.createElement('canvas'); cv.width = cv.height = W; const c = cv.getContext('2d'), q = rng(91);
    const fern = (x, y, a, l, k) => { if (l < 5) return; const n = Math.max(3, Math.floor(l / 9)); let px = x, py = y; for (let i = 0; i < n; i++) { const nx = px + Math.cos(a) * 9, ny = py + Math.sin(a) * 9; c.globalAlpha = 0.55 + 0.4 * q(); c.lineWidth = k * (1 - (i / n) * 0.7); c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); if (k > 0.9) for (const s of [-1, 1]) fern(nx, ny, a + s * (0.75 + 0.2 * q()), l * 0.42 * (1 - i / n) + 4, k * 0.6); px = nx; py = ny; a += (q() - 0.5) * 0.18; } };
    c.strokeStyle = '#f2fbff'; for (let i = 0; i < 17; i++) { const e = q() * 4, s = Math.floor(e), u = (e - s) * W, [x, y, a] = [[u, W, -1.57], [0, u, 0], [W, u, 3.14], [u, 0, 1.57]][s]; fern(x, y, a + (q() - 0.5) * 0.8, 120 + 120 * q(), 3.2); } const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const night = canvasTexture(256, 256, (z, w) => { const gr = z.createLinearGradient(0, 0, 0, w); gr.addColorStop(0, '#16265e'); gr.addColorStop(1, '#4d6fb4'); z.fillStyle = gr; z.fillRect(0, 0, w, w); z.fillStyle = '#eef5ff'; for (let i = 0; i < 40; i++) z.fillRect(q() * w, q() * w * 0.6, 2, 2); z.beginPath(); z.moveTo(0, 200); z.quadraticCurveTo(70, 160, 130, 196); z.quadraticCurveTo(200, 230, 256, 190); z.lineTo(256, 256); z.lineTo(0, 256); z.fill(); });
    g.add(mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: night }), 0, 1.0, -0.06)); const frost = [], fm = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }); const f1 = mesh(new THREE.PlaneGeometry(1.5, 1.5), fm, 0, 1.0, 0.0); g.add(f1); frost.push(f1);
    for (const x of [-0.78, 0, 0.78]) g.add(box(x ? 0.1 : 0.06, 1.66, 0.12, fr, x, 1.0, 0)); for (const y of [0.22, 1.0, 1.78]) g.add(box(1.66, y === 1 ? 0.06 : 0.1, 0.12, fr, 0, y, 0)); g.add(box(1.9, 0.07, 0.36, fr, 0, 0.14, 0.12)); const pot = lathe([[0, 0], [0.11, 0], [0.14, 0.17], [0.12, 0.17], [0, 0.15]], std(0xc26a3f)); g.add(put(pot, 0.55, 0.175, 0.14)); for (let i = 0; i < 7; i++) { const a = i * 0.9, l = ball(0.05, std(0x4fae58), 0.55 + Math.cos(a) * 0.07, 0.42 + 0.03 * (i % 3), 0.14 + Math.sin(a) * 0.05); l.scale.set(0.5, 1.7, 0.35); l.rotation.z = -Math.cos(a) * 0.6; g.add(l); }
    L.push(t => { fm.opacity = 0.35 + 0.65 * Math.min(1, ((t * 0.09) % 1.25)); }); M.frost = g; }
  return { M, L };
}

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'], S = makeStage(stage, { pos: VIEW.heat[0], target: VIEW.heat[1], minDist: 2.6, maxDist: 11, bg: 0x17264f, fov: 38 }), { scene } = S, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches, fly = flyer(S, reduced);
  scene.fog = null; const G1 = new THREE.Group(), G2 = new THREE.Group(); scene.add(G1, G2); const FL = -1.16, table = bench(6.6, 4.2, { r: 0.3, base: '#1f2f66' }); scene.add(table);
  // ══ 1) ХАЛААХ ══
  const steel = std(0xbfc9d8, { metalness: 0.9, roughness: 0.28 }), dark = std(0x2b3350, { roughness: 0.45, metalness: 0.4 }), P = particles();
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52, l = cyl(0.022, 0.026, 1.16, steel, Math.cos(a) * 0.88, FL / 2, Math.sin(a) * 0.88, 14); l.rotation.set(Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); G1.add(l); } { const r = mesh(new THREE.TorusGeometry(0.86, 0.026, 12, 72), steel, 0, -0.03, 0); r.rotation.x = Math.PI / 2; G1.add(r); for (let i = -4; i <= 4; i++) { const w = 2 * Math.sqrt(0.74 - (i * 0.18) ** 2); G1.add(box(w, 0.008, 0.012, steel, 0, -0.03, i * 0.18), box(0.012, 0.008, w, steel, i * 0.18, -0.03, 0)); } }
  const jar = lathe([[0, 0], [RJ, 0], [RJ, TOP + 0.02], [RJ + 0.03, TOP + 0.02], [RJ + 0.03, -0.02], [0, -0.02]], glassy(0xd8ecff, 0.14), 80); jar.renderOrder = 3; G1.add(jar, cyl(RJ + 0.05, RJ + 0.05, 0.07, dark, 0, TOP + 0.05, 0, 64), cyl(0.1, 0.12, 0.12, std(0xff7a4a, { roughness: 0.35 }), 0, TOP + 0.14, 0));
  const lamp = new THREE.Group(); G1.add(put(lamp, 0, FL, 0)); lamp.add(smooth([[0, 0], [0.2, 0.0], [0.28, 0.1], [0.22, 0.26], [0.09, 0.33], [0.085, 0.4]], glassy(0xbfe4ff, 0.35)), smooth([[0, 0.02], [0.18, 0.02], [0.255, 0.1], [0.22, 0.19], [0, 0.19]], std(0x5aa8ff, { transparent: true, opacity: 0.6 })), cyl(0.09, 0.1, 0.07, std(0xd2a64a, { metalness: 0.9, roughness: 0.3 }), 0, 0.42, 0), cyl(0.026, 0.026, 0.07, std(0xf4ecd8), 0, 0.48, 0, 14));
  const fm = flameMat(), flame = mesh(new THREE.PlaneGeometry(0.34, 0.62), fm, 0, 0.8, 0); flame.frustumCulled = false; quiet(flame); lamp.add(flame); const fire = new THREE.PointLight(0xffa24a, 0, 5, 1.7); fire.position.set(0, 0.85, 0.4); lamp.add(fire);
  const ice = new THREE.Group(); G1.add(ice); { const w = std(0xe9f7ff, { roughness: 0.12, transparent: true, opacity: 0.88 }), q = rng(4); for (let i = 0; i < 26; i++) { const a = q() * 6.283, r = 0.18 + 0.62 * Math.sqrt(q()), b = box(0.13 + 0.12 * q(), 0.13 + 0.1 * q(), 0.13 + 0.12 * q(), w, Math.cos(a) * r, FL + 0.32 + 0.16 * q(), Math.sin(a) * r); b.rotation.set(q() * 3, q() * 3, q() * 3); ice.add(b); } ice.add(put(lathe([[0, 0], [0.75, 0], [0.92, 0.36], [0.89, 0.37], [0.73, 0.03], [0, 0.03]], std(0x4b78c9, { roughness: 0.3, metalness: 0.3 })), 0, FL, 0)); }
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(R0 * 1.05, 24, 16), std(0xffffff, { roughness: 0.16 }), N), d = new THREE.Object3D(), C = new THREE.Color(), KC = { s: new THREE.Color(0xa6e6ff), l: new THREE.Color(0x2f8dff), g: new THREE.Color(0xd2c4ff) }, now = P.p.map(() => KC.s.clone()); balls.frustumCulled = false; G1.add(balls);
  const water = cyl(1, 1, 1, glassy(0x3f9bff, 0.2), 0, 0, 0, 64), surf = mesh(new THREE.CircleGeometry(1, 64), glassy(0xa8d6ff, 0.3), 0, 0, 0), block = box(1, 1, 1, glassy(0xe2f7ff, 0.16), 0, 0, 0); surf.rotation.x = -Math.PI / 2; for (const m of [water, surf, block]) { quiet(m); m.renderOrder = 2; G1.add(m); }
  const bub = Array.from({ length: 16 }, (_, i) => { const m = ball(0.03 + 0.03 * ((i * 7) % 5) / 5, glassy(0xf2fbff, 0.55), 0, 0, 0); quiet(m); G1.add(m); return { m, a: i * 2.4, r: 0.7 * Math.sqrt(((i * 5) % 16) / 16), u: i / 16 }; });
  // термометр
  const th = new THREE.Group(), TH = 1.9, yT = T => 0.28 + ((T + 20) / 140) * TH; G1.add(put(th, 1.72, FL + 0.55, 0.1)); th.add(box(0.5, 2.5, 0.05, std(0xf7f3e8, { roughness: 0.7 }), 0, 1.2, -0.08), mesh(new THREE.CylinderGeometry(0.055, 0.055, TH + 0.2, 28), glassy(0xffffff, 0.3), 0, 0.28 + TH / 2 + 0.06, 0), ball(0.11, std(0xe22b3c, { roughness: 0.15 }), 0, 0.19, 0)); const merc = cyl(0.034, 0.034, 1, std(0xe22b3c, { emissive: 0xe22b3c, emissiveIntensity: 0.3, roughness: 0.2 }), 0, 0, 0); th.add(merc, cyl(0.02, 0.03, 0.6, steel, 0, -0.3, -0.08), cyl(0.24, 0.28, 0.05, dark, 0, -0.53, -0.05));
  for (let T = -20; T <= 120; T += 10) th.add(box(T % 20 ? 0.05 : 0.09, 0.008, 0.01, dark, 0.12, yT(T), -0.05)); for (const [T, c] of [[0, '#1b62c9'], [100, '#c92a2a'], [-20, '#333a55'], [50, '#333a55']]) { const p = mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTexture(128, 64, (g, w, H) => { g.font = 'bold 46px Arial'; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(T), w / 2, H / 2 + 2); }) }), -0.15, yT(T), -0.05); th.add(p); }

  // ══ 2) АМЬДРАЛААС ══
  G2.add(put(pedestal(1.25, { h: 0.14, base: '#2a4a86', glow: 0x8fd0ff }), 0, -0.07, 0)); const { M: LM, L: LT } = life(); for (const x of LIFE) { LM[x.k].userData.k = x.k; G2.add(LM[x.k]); }

  // ── төлөв ──
  let mode = 'heat', Q = 0.0, pw = 0, fast = false, clock = 0, cur = 'ice', msg = '', msg2 = '', why = false, cheer = false, seg = 0, far = 'low', hot = 0, chill = 0, big2 = ''; const seen = {}, solved = {}, trail = [];
  const chip = h('div', { class: 'stage-chip' }), big = h('div', { class: 'stage-big' }, h('small'), h('b')); overlay.append(chip, big); const say = t => { if (chip.textContent !== t) chip.textContent = t; };
  const tabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Туршилтын горим' }), row = h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }), fB = button('⏩ 2 дахин хурдан', () => { fast = !fast; sfx.click(); fB.setAttribute('aria-pressed', String(fast)); fB.textContent = fast ? '▶ Энгийн хурд' : '⏩ 2 дахин хурдан'; });
  const hB = button('🔥 Халаах', () => power(1), 'btn primary'), sB = button('⏸ Зогсоох', () => power(0)), cB = button('❄️ Хөргөх', () => power(-1)); row.append(hB, sB, cB, fB);
  const gr = h('canvas', { width: 640, height: 220, role: 'img', 'aria-label': 'Температурын график', style: 'width:100%;height:auto;border-radius:12px;display:block' }), g = gr.getContext('2d'), ask = h('div', { class: 'classify' }), tbl = h('div', { class: 'disc' }), lg = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Амьдралын жишээ' });
  const SAY = [['🧊 Мөс дулаарч байна. Бөөмс байрандаа улам хүчтэй чичирнэ.', '🧊 Мөс улам хүйтэрч, бөөмсийн чичиргээ суларч байна.'], ['Хайлж байна! Термометр 0 °C дээр зогсоод дулаан эгнээг эвдэхэд зарцуулагдаж байна.', 'Хөлдөж байна! Бөөмс эгнээндээ буцаж, температур 0 °C дээр зогслоо.'], ['💧 Ус халж байна. Бөөмс улам хурдан гулсана.', '💧 Ус хөрч байна. Бөөмс удааширч байна.'], ['Буцалж байна! Бөөмс уснаас салж нисэнэ, температур 100 °C дээр зогслоо.', 'Шингэрч байна! Уурын бөөмс буцаж ус болж байна, температур 100 °C.'], ['💨 Бүгд уур боллоо. Одоо хөргөөд буцааж үз.', '💨 Уур хөрч байна.']];
  function power(p) { if (p > 0 && Q >= QMAX) p = 0; if (p < 0 && Q <= 0) p = 0; pw = p; sfx[p > 0 ? 'whoosh' : p < 0 ? 'glass' : 'click'](); hB.setAttribute('aria-pressed', String(p > 0)); cB.setAttribute('aria-pressed', String(p < 0)); tell(); }
  const tell = () => say(pw ? SAY[seg][pw > 0 ? 0 : 1] : Q <= 0 ? '🧊 −20 °C мөс. «Халаах» дарж термометр, графикийг ажигла.' : Q >= QMAX ? '💨 Бүгд уур боллоо. Одоо «Хөргөх» дар.' : 'Халаалт зогссон: бөөмс энэ төлөвтөө үлдэнэ.');
  function draw() {
    tabsUI(tabs, [['heat', '🔥 Халаах, хөргөх', 'мөс, ус, уур'], ['life', '🔎 Амьдралаас', 'аль шилжилт вэ?']], mode, k => { mode = k; sfx.whoosh(); show(); });
    if (mode === 'heat') {
      const n = CHG.filter(c => seen[c.k]).length; tableUI(tbl, [`Шилжилт (${n}/4)`, 'Юунаас юу', 'Температур'], CHG.map(c => ({ cells: [seen[c.k] ? c.name : '?', c.way, seen[c.k] ? c.at : '?'] })), why ? '🎉 Гайхалтай! Хайлах ба хөлдөх нь нэг температурт (0 °C), буцлах ба шингэрэх нь нэг температурт (100 °C) явагддаг. Одоо «🔎 Амьдралаас» горимыг үз.' : 'Мөсийг бүрэн уур болтол халаа, дараа нь буцааж мөс болтол хөргө.');
      if (n < 4) showEl(ask, false); else askUI(ask, 'Мөс хайлж байхад галаа унтраагаагүй. Термометр яагаад 0 °C дээр зогссон бэ?', [['a', 'Дулаан агаарт алдагдсан'], ['b', 'Дулаан бөөмсийн эгнээг эвдэхэд орсон'], ['c', 'Мөс дулаан авдаггүй']], { msg, ok: why ? 'b' : '', on: k => { if (k === 'b') { why = true; sfx.ok(); msg = '✓ Зөв! Хайлах үед дулаан бүхэлдээ бөөмсийг байрнаас нь салгахад зарцуулагддаг тул температур өсдөггүй.'; draw(); if (!cheer) { cheer = true; completeLab(); } } else { sfx.bad(); msg = k === 'a' ? '✗ Дулаан мөсөнд орсоор байсан: бөөмс нь юу хийж байсныг сана.' : '✗ Мөс дулаан аваагүй бол хайлах байсан уу?'; draw(); } } });
    } else {
      const x = LIFE.find(q => q.k === cur), n = LIFE.filter(q => solved[q.k]).length; gridUI(lg, LIFE.map(q => ({ k: q.k, t: `${solved[q.k] ? '✓ ' : ''}${q.icon} ${q.name}` })), cur, k => { cur = k; msg2 = ''; sfx.pop(); pick(); });
      askUI(ask, x.q, Object.entries(NAMES), { msg: msg2 || (solved[cur] ? `✓ ${x.ok}` : ''), ok: solved[cur] ? x.a : '', on: k => { if (k === x.a) { solved[cur] = true; sfx.ok(); msg2 = `✓ ${NAMES[k]}! ${x.ok}`; if (LIFE.every(q => solved[q.k])) sfx.star(); } else { sfx.bad(); msg2 = `✗ ${x.no}`; } draw(); } });
      tableUI(tbl, ['Шилжилт', 'Утга', `Жишээ (${n}/6)`], [['melt', 'хатуу → шингэн'], ['freeze', 'шингэн → хатуу'], ['boil', 'шингэн → хий'], ['cond', 'хий → шингэн'], ['sub', 'хатуу → хий'], ['des', 'хий → хатуу']].map(([k, w]) => { const e = LIFE.find(q => q.a === k); return { cells: [NAMES[k], w, solved[e.k] ? e.name : '?'] }; }), n === 6 ? '🎉 Зургаан шилжилт бүгд олдлоо!' : 'Эхлэл ба төгсгөлийн төлвийг эхлээд ол, дараа нь нэрийг нь сонго.'); big.firstChild.textContent = 'Олсон'; big.lastChild.textContent = `${n}/6`;
    }
  }
  function pick() { for (const x of LIFE) LM[x.k].visible = x.k === cur; const x = LIFE.find(q => q.k === cur); say(`${x.icon} ${x.name}. Ямар төлвөөс ямар төлөв болж байна вэ?`); draw(); }
  function graph() {   // температур–дулааны график: бүдэг шугам нь бүтэн зам, тод нь туулсан хэсэг
    const X = q => 58 + (q / QMAX) * 566, Y = T => 190 - ((T + 20) / 140) * 168; g.fillStyle = '#101a3f'; g.fillRect(0, 0, 640, 220); g.font = 'bold 17px Nunito, Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; for (const T of [0, 100]) { g.strokeStyle = 'rgba(160,190,255,.25)'; g.lineWidth = 1.5; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(58, Y(T)); g.lineTo(630, Y(T)); g.stroke(); g.setLineDash([]); g.fillStyle = '#c4d4ff'; g.fillText(`${T} °C`, 52, Y(T)); }
    const line = (to, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); let q = 0; g.moveTo(X(0), Y(-20)); for (const [, b, s] of SEG) { const e = Math.min(to, q + s); if (e <= q) break; g.lineTo(X(e), Y(stateAt(e).T)); q += s; } g.stroke(); }; line(QMAX, 'rgba(150,175,240,.35)', 3); const best = Math.max(Q, ...trail, 0); line(best, '#ffb347', 5); g.textAlign = 'center'; g.fillStyle = '#dfe8ff'; g.font = 'bold 15px Nunito, Arial, sans-serif'; g.fillText('мөс', X(2.6), Y(-20) - 2); g.fillText('хайлах', X(7.5), Y(0) - 14); g.fillText('ус', X(16.4), Y(50) + 6); g.fillText('буцлах', X(24), Y(100) - 14); g.fillText('уур', X(30.2), Y(120) + 40);
    const s = stateAt(Q); g.fillStyle = pw < 0 ? '#6fc3ff' : '#ff5a4a'; g.beginPath(); g.arc(X(Q), Y(s.T), 8, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke();
  }
  function show() { const A = mode === 'heat'; G1.visible = A; G2.visible = !A; table.position.set(0, A ? FL - 0.04 : -0.2, -0.2); showEl(row, A, 'flex'); showEl(gr, A, 'block'); showEl(lg, !A); fly.to(VIEW[A ? 'heat' : 'life']); if (A) { big.firstChild.textContent = 'Температур'; big2 = ''; tell(); draw(); graph(); } else { pw = 0; pick(); } }
  panel.append(tabs, row, gr, lg, ask, tbl); show();
  S.onPick(() => (mode === 'heat' ? [lamp, ice.visible ? ice : lamp, balls, th] : [LM[cur]]), hit => { sfx.pop(); if (mode === 'life') { say(LIFE.find(q => q.k === cur).no); return; } let o = hit.object; while (o && o !== lamp && o !== ice && o !== th && o !== balls && o.parent) o = o.parent; if (o === lamp) power(pw > 0 ? 0 : 1); else if (o === th) say(`Термометр ${Math.round(stateAt(Q).T)} °C зааж байна.`); else tell(); });

  let gt = 0;
  S.onTick(dt => {
    clock += dt; fly.tick(dt); const ease = (v, to, k) => v + (to - v) * Math.min(1, dt * k);
    if (mode === 'life') { if (!reduced) for (const f of LT) f(clock); else if (clock < 0.4) for (const f of LT) f(4); return; }
    if (pw) { Q = Math.max(0, Math.min(QMAX, Q + pw * dt * (fast ? 2 : 1))); if (pw > 0) trail[0] = Math.max(trail[0] || 0, Q); }
    const s = stateAt(Q); if (s.seg !== seg) { const up = s.seg > seg, done = up ? { 1: 'melt', 3: 'boil' }[seg] : { 3: 'cond', 1: 'freeze' }[seg]; seg = s.seg; if (done && !seen[done]) { seen[done] = true; sfx.ok(); draw(); } tell(); }
    if ((pw > 0 && Q >= QMAX) || (pw < 0 && Q <= 0)) { if (pw < 0) for (const c of ['freeze']) if (!seen[c] && seen.cond) { seen[c] = true; draw(); } pw = 0; tell(); }
    P.set(Math.round(s.solid * N), Math.round(s.gas * N)); P.step(dt, s.T);
    for (let i = 0; i < N; i++) { d.position.set(...P.p[i]); d.updateMatrix(); balls.setMatrixAt(i, d.matrix); now[i].lerp(KC[P.kind[i]], Math.min(1, dt * 5)); balls.setColorAt(i, C.copy(now[i]).multiplyScalar(0.88 + 0.16 * (((i * 37) % 17) / 17))); } balls.instanceMatrix.needsUpdate = true; balls.instanceColor.needsUpdate = true;
    const lv = P.level, wet = P.kind.includes('l'); water.visible = surf.visible = wet; water.scale.set(RJ * 0.99, Math.max(0.001, lv), RJ * 0.99); water.position.y = lv / 2; surf.scale.set(RJ * 0.99, RJ * 0.99, 1); surf.position.y = lv;
    const ns = P.kind.filter(k => k === 's').length; block.visible = ns > 3; if (block.visible) { let m = 0; for (let i = 0; i < ns; i++) m = Math.max(m, Math.abs(SITES[i][0]), Math.abs(SITES[i][2])); const w = 2 * m + D0 + 0.03, H = P.span[1] - P.span[0] + D0 + 0.03; block.scale.set(w, H, w); block.position.y = (P.span[0] + P.span[1]) / 2; }
    hot = ease(hot, pw > 0 ? 1 : 0, 5); chill = ease(chill, pw < 0 ? 1 : 0, 4); fm.uniforms.t.value = clock; fm.uniforms.p.value = hot; flame.visible = hot > 0.02; fire.intensity = hot * (5 + 0.8 * Math.sin(clock * 11)); lamp.visible = chill < 0.5; ice.visible = chill >= 0.5; ice.position.y = -0.35 * (1 - chill);
    const boil = s.seg === 3 && pw > 0 ? 1 : 0; bub.forEach(b => { b.u = (b.u + dt * 0.9) % 1; b.m.visible = boil > 0 && wet && lv > 0.08; b.m.position.set(Math.cos(b.a) * b.r + 0.02 * Math.sin(clock * 9 + b.a), lv * b.u, Math.sin(b.a) * b.r); });
    const y = yT(s.T); merc.scale.y = y - 0.2; merc.position.y = 0.2 + (y - 0.2) / 2; const v = `${Math.round(s.T)}\u00a0°C`.replace('-', '−'); if (v !== big2) big.lastChild.textContent = big2 = v; if ((gt += dt) > 0.08) { gt = 0; graph(); }
  });
  return () => S.dispose();
}

// ── Бодлогын туслахууд ──
const ST = ['Хатуу', 'Шингэн', 'Хий'], TR = ['Хайлах', 'Хөлдөх', 'Уурших', 'Шингэрэх'], mn = v => String(v).replace('-', '−');
const EV = [['Гол өвөл мөстөв', 1], ['Лаа асахад тос нь урсав', 0], ['Шалбааг наранд алга болов', 2], ['Данхны таг дээр дусал үүсэв', 3], ['Шоколад халаасанд зөөлөрч урсав', 0], ['Өглөө өвсөн дээр шүүдэр буув', 3], ['Угаасан шал хатав', 2], ['Хайлсан төмрийг хэвд цутгаж хатууруулав', 1], ['Нүдний шил дулаан өрөөнд ороход манантав', 3], ['Хөлдөөгчид тавьсан ус мөс болов', 1]];
const SUB = [['Спирт', -114, 78], ['Мөнгөн ус', -39, 357], ['Азот', -210, -196], ['Хүхэр', 115, 445], ['Цагаан тугалга', 232, 2602], ['Төмөр', 1538, 2862]];
const some = (R, ans, pool, n = 3) => [ans, ...R.shuffle(pool.filter(x => x !== ans)).slice(0, n)];

export default {
  id: 'h-1-2',
  chapter: 'Бүлэг 1. Бодисын төлөв, төлөвийн шилжилт',
  title: 'Бодисын төлөвийн шилжилт',
  intro: 'Залуу минь, данхтай ус буцлаад байвал яваандаа алга болно. Харин өвлийн цонхон дээр гэнэт цас шиг хээ гарчихна. Ус хаашаа яваад, хаанаас ирээд байна вэ? Өнөөдөр мөсийг халааж ус, уур болгоод, дараа нь бүгдийг буцаая!',
  goals: ['Хайлах, хөлдөх, уурших, шингэрэх шилжилтийг нэрлэж тайлбарлах', 'Шилжилтийн үед температур өөрчлөгддөггүйг графикаас унших', 'Өдөр тутмын үзэгдлээс төлөвийн шилжилтийг таних'],
  lab: {
    alt: 'Битүү саван дахь мөсийг дэнгээр халаахад бөөмс нь салж ус, уур болох ба термометр, график 0 ба 100 градус дээр зогсохыг харуулах 3D загвар',
    hint: '**🔥 Халаах, хөргөх:** мөсийг бүрэн уур болтол халаа, дараа нь буцааж мөс болтол хөргө. Термометр хаана зогсохыг ажиглаад асуултад хариулбал од авна. **🔎 Амьдралаас:** зургаан үзэгдэлд ямар шилжилт болж байгааг ол!',
    mount,
  },
  concepts: [
    { icon: '🧊', title: 'Хайлах ба хөлдөх', text: '**Хайлах**: хатуу → шингэн. **Хөлдөх (царцах)**: шингэн → хатуу. Ус хоёуланг нь **0 °C**-д хийдэг: дулаан авбал хайлна, дулаанаа өгвөл хөлдөнө.' },
    { icon: '💨', title: 'Уурших ба шингэрэх', text: '**Уурших**: шингэн → хий. **Шингэрэх (конденсаци)**: хий → шингэн. Ус **100 °C**-д бүх хэмжээгээрээ ууршихыг **буцлах** гэнэ.' },
    { icon: '⏸️', title: 'Температурын тавцан', text: 'Хайлж, буцалж байх үед халаасаар байвч температур **өсдөггүй**. Дулаан бөөмсийг хурдасгахад биш, бие биеэс нь **салгахад** зарцуулагдана.' },
    { icon: '🌤️', title: 'Буцлаагүй ч ууршина', text: 'Уурших нь **ямар ч температурт** гадаргаас явагддаг: шалбааг, угаалга хатдаг. **Дулаан, салхитай, хуурай** байвал хурдан ууршина.' },
    { icon: '❄️', title: 'Шууд шилжих', text: '**Сублимаци**: хатуу → хий, дундаа шингэн болохгүй. Урвуу нь **хяруутах (десублимаци)**: уур шууд мөсөн талст болж цонхны хээ гарна.' },
    { icon: '⚖️', title: 'Масс өөрчлөгдөхгүй', text: 'Шилжилтийн үед бөөмийн **тоо ба масс хэвээрээ**. 100 г мөс хайлбал яг **100 г** ус болно. Өөрчлөгддөг нь зай, хөдөлгөөн.' },
  ],
  facts: [
    { label: 'Уулын оройд цай', text: 'Өндөрт агаарын даралт бага тул ус **100 °C хүрэлгүй** буцалдаг. Алтай Таван Богдын Хүйтэн оргил дээр ойролцоогоор **85 °C**, Эверест дээр **70 °C** орчимд буцална.', note: 'Тиймээс өндөр ууланд мах, будаа удаан болдог.' },
    { label: 'Хөлс яагаад хөргөдөг вэ?', text: 'Хөлс ууршихдаа арьснаас чинь **дулаан авч** явдаг. Салхитай үед илүү хурдан ууршиж, илүү сэрүүн санагдана.', note: 'Гараа спиртээр арчихад хүйт оргидгийн шалтгаан мөн энэ.' },
    { label: 'Хуурай мөс', text: 'Нүүрсхүчлийн хийг **−78 °C** хүртэл хөргөхөд шууд хатуурдаг. Тасалгаанд хайлахгүйгээр **шууд хий** болдог тул «хуурай мөс» гэдэг. Тайзны манан, зайрмагны хөргөлтөд ашигладаг.', note: 'Гараар бүү барь: арьсыг хөлдөөж түлдэг.' },
  ],
  examples: [
    { title: 'Графикаас хугацааг унших', steps: ['**Өгөгдсөн:** 0 °C ус минут тутамд 8 °C-аар халж байна.', '**Олох:** буцалж эхлэх хүртэлх хугацаа.', '**Санаа:** ус 100 °C-д буцална. Өсөх градусыг минутын өсөлтөд хуваана.', '**Бодох:** (100 − 0) ÷ 8 = 12,5.', '**Хариу:** **12,5 минут**. Түүнээс хойш температур өсөхгүй.'] },
    { title: 'Мөнгөн ус өвөл хөлдөх үү?', steps: ['**Өгөгдсөн:** мөнгөн ус −39 °C-д хөлддөг. Гадаа −42 °C.', '**Олох:** мөнгөн устай термометр ажиллах уу?', '**Санаа:** агаарын температур хөлдөх цэгээс доогуур эсэхийг жиш.', '**Бодох:** −42 < −39: хөлдөх цэгээс доогуур.', '**Хариу:** мөнгөн ус **хатуурна**, термометр ажиллахгүй. Тиймээс Монголд спирттэйг хэрэглэдэг.'] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Аль шилжилт вэ?', gen: R => { const [q, a] = R.pick(EV); return { type: 'choice', q: `**${q}.** Энэ аль шилжилт вэ?`, choices: TR, answer: TR[a], hints: ['Эхэнд ямар төлөвтэй байсан, эцэст нь ямар болсон бэ?', 'Хатуу → шингэн: хайлах. Шингэн → хатуу: хөлдөх. Шингэн → хий: уурших. Хий → шингэн: шингэрэх.'], solution: [`${['Хатуу → шингэн', 'Шингэн → хатуу', 'Шингэн → хий', 'Хий → шингэн'][a]}.`, `Хариу: ${TR[a].toLowerCase()}.`] }; } },
      { key: 'e2', title: 'Нэрийг нь ол', gen: R => { const i = R.int(0, 5), W = [['хатуу', 'шингэн'], ['шингэн', 'хатуу'], ['шингэн', 'хий'], ['хий', 'шингэн'], ['хатуу', 'хий'], ['хий', 'хатуу']][i], AL = [...TR, 'Сублимаци', 'Хяруутах']; return { type: 'choice', q: `Бодис **${W[0]}** төлвөөс **${W[1]}** төлөвт шилжихийг юу гэдэг вэ?`, choices: some(R, AL[i], AL), answer: AL[i], hints: ['Дулаан авч байна уу, өгч байна уу?', 'Дундын төлвийг алгассан бол сублимаци эсвэл хяруутах.'], solution: [`${W[0]} → ${W[1]}: ${AL[i].toLowerCase()}.`] }; } },
      { key: 'e3', title: 'Ус ямар төлөвт байна вэ?', gen: R => { const T = R.pick([-35, -20, -12, -5, 4, 15, 37, 60, 85, 96, 105, 120, 150]), a = T < 0 ? 0 : T < 100 ? 1 : 2; return { type: 'choice', q: `Энгийн даралтад **${mn(T)} °C** температуртай ус аль төлөвт байх вэ?`, choices: ST, answer: ST[a], hints: ['Ус 0 °C-д хайлж, 100 °C-д буцална.', '0-ээс доош: хатуу. 0 ба 100-гийн хооронд: шингэн. 100-аас дээш: хий.'], solution: [`${mn(T)} °C ${['0 °C-оос доогуур', '0 ба 100 °C-ийн хооронд', '100 °C-оос дээгүүр'][a]}.`, `Хариу: ${ST[a].toLowerCase()}.`] }; } },
    ],
    mid: [
      { key: 'm1', title: 'Өөр бодис', gen: R => { const [n, a, b] = R.pick(SUB), w = R.int(0, 2), T = w === 0 ? a - R.int(5, 40) : w === 1 ? Math.round((a + b) / 2) : b + R.int(5, 90); return { type: 'choice', q: `**${n}** ${mn(a)} °C-д хайлж, ${mn(b)} °C-д буцалдаг. **${mn(T)} °C**-д аль төлөвт байх вэ?`, choices: ST, answer: ST[w], hints: ['Температурыг хайлах, буцлах хоёр цэгтэй жиш.', 'Хайлах цэгээс доогуур: хатуу. Хооронд нь: шингэн. Буцлах цэгээс дээгүүр: хий.'], solution: [`${mn(T)} °C нь ${['хайлах цэгээс доогуур', 'хоёр цэгийн хооронд', 'буцлах цэгээс дээгүүр'][w]}.`, `Хариу: ${ST[w].toLowerCase()}.`] }; } },
      { key: 'm2', title: 'Хэдэн градусаар халсан бэ?', gen: R => { const a = R.int(2, 30), b = R.int(5, 60); return { type: 'num', unit: '°C', answer: a + b, q: `**−${a} °C** мөсийг хайлуулаад, усыг нь **${b} °C** хүртэл халаав. Температур нийт хэдэн градусаар нэмэгдсэн бэ?`, hints: [`−${a}-аас 0 хүртэл ${a} градус.`, `Дараа нь 0-ээс ${b} хүртэл. Хайлах үед температур өсөхгүй.`], solution: [`${a} + ${b} = ${a + b} °C.`] }; } },
      { key: 'm3', title: 'Хэзээ буцлах вэ?', gen: R => { const v = R.pick([2, 4, 5, 8, 10]), t = R.int(3, 9), a = 100 - v * t; return { type: 'num', unit: 'мин', answer: t, q: `**${a} °C** ус минут тутамд **${v} °C**-аар халж байна. Хэдэн минутын дараа буцалж эхлэх вэ?`, hints: [`100 − ${a} = ${100 - a} градус дутуу.`, `${100 - a} ÷ ${v} = ?`], solution: [`100 − ${a} = ${100 - a}.`, `${100 - a} ÷ ${v} = ${t} минут.`] }; } },
    ],
    hard: [
      { key: 'h1', title: 'Тавцантай график', gen: R => { const a = R.int(1, 4), m = R.int(3, 8), v = R.pick([5, 6, 8, 10]), x = R.int(2, 7); return { type: 'num', unit: '°C', answer: v * x, q: `**−${a * 10} °C** мөс минутад 10 °C-аар халж 0 °C хүрэв. Дараа нь **${m} минут** хайлж, ус нь минутад **${v} °C**-аар халав. Эхнээс нь тоолоход **${a + m + x} минутад** температур хэд байх вэ?`, hints: [`Мөс ${a} минут халж, ${m} минут хайлна: нийт ${a + m} минут.`, `Үлдсэн ${x} минутад ус ${v} °C-аар халсаар байна.`], solution: [`${a} + ${m} = ${a + m} минутад бүрэн хайлна (0 °C).`, `${a + m + x} − ${a + m} = ${x} минут.`, `${v} × ${x} = ${v * x} °C.`] }; } },
      { key: 'h2', title: 'Шингэн байх хүрээ', gen: R => { const [n, a, b] = R.pick(SUB.filter(x => x[0] !== 'Азот')); return { type: 'num', unit: '°C', answer: b - a, q: `**${n}** ${mn(a)} °C-д хайлж, ${mn(b)} °C-д буцалдаг. Хэдэн градусын хүрээнд шингэн байх вэ?`, hints: ['Буцлах цэгээс хайлах цэгийг хас.', a < 0 ? `${b} − (${mn(a)}) = ${b} + ${-a}` : `${b} − ${a} = ?`], solution: [a < 0 ? `${b} + ${-a} = ${b - a} °C.` : `${b} − ${a} = ${b - a} °C.`] }; } },
      { key: 'h3', title: 'Масс хэд болсон бэ?', gen: R => { const m = R.int(20, 90) * 10, e = R.int(2, 15) * 10; return { type: 'num', unit: 'г', answer: m - e, q: `**${m} г** мөсийг хайлуулж, усны нь **${e} г**-ийг ууршуулав. Үлдсэн усыг буцааж хөлдөөвөл хэдэн грамм мөс гарах вэ?`, hints: ['Хайлах, хөлдөхөд масс өөрчлөгдөхгүй.', 'Зөвхөн ууршсан хэсгийг хас.'], solution: [`${m} − ${e} = ${m - e} г ус үлдэнэ.`, `Хөлдөхөд ${m - e} г мөс болно.`] }; } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Мөс хайлж байх үед термометр юу заах вэ?', choices: ['0 °C дээр зогсоно', 'Аажим өснө', 'Аажим буурна', '100 °C болно'], answer: '0 °C дээр зогсоно', explain: 'Дулаан бөөмсийн эгнээг эвдэхэд зарцуулагдаж, бүрэн хайлтал температур өсөхгүй.' },
    { type: 'choice', q: 'Хүйтэн аяганы гадна талын дусал хаанаас ирсэн бэ?', choices: ['Агаар дахь усны уур шингэрсэн', 'Аяга нэвчсэн', 'Ундаа асгарсан', 'Шил хайлсан'], answer: 'Агаар дахь усны уур шингэрсэн', explain: 'Агаар дахь уур хүйтэн гадаргад дулаанаа өгч ус болдог. Үүнийг шингэрэх гэнэ.' },
    { type: 'choice', q: 'Угаасан хувцас 20 °C-д яагаад хатдаг вэ?', choices: ['Ус гадаргаасаа ууршдаг', 'Ус буцалдаг', 'Ус хөлддөг', 'Даавуу усыг устгадаг'], answer: 'Ус гадаргаасаа ууршдаг', explain: 'Уурших нь ямар ч температурт явагддаг, заавал буцлах шаардлагагүй.' },
    { type: 'num', q: '250 г мөс бүрэн хайлбал хэдэн грамм ус болох вэ?', answer: 250, unit: 'г', explain: 'Бөөмийн тоо өөрчлөгдөхгүй тул масс хэвээрээ: 250 г.' },
    { type: 'choice', q: 'Цонхны хяруу хэрхэн үүсдэг вэ?', choices: ['Уур шууд мөсөн талст болдог', 'Цас цонхонд наалддаг', 'Шил хөлддөг', 'Ус буцалдаг'], answer: 'Уур шууд мөсөн талст болдог', explain: 'Усны уур шингэн болохгүйгээр шууд хатуу болж, хээ үүсгэнэ.' },
  ],
  summary: ['**Хайлах** ба **хөлдөх**: хатуу ⇄ шингэн, ус 0 °C-д.', '**Уурших** ба **шингэрэх**: шингэн ⇄ хий, ус 100 °C-д буцална.', 'Шилжилтийн үед температур **өөрчлөгддөггүй**: дулаан бөөмсийг салгахад зарцуулагдана.', '**Сублимаци, хяруутах**: хатуу ба хийн хооронд шууд шилжинэ.', 'Бөөмийн тоо, **масс хэвээрээ** үлдэнэ.'],
  links: [{ title: 'PhET: Бодисын төлөв', url: 'https://phet.colorado.edu/sims/html/states-of-matter/latest/states-of-matter_mn.html', note: 'халааж, хөргөж, шилжилтийн температурыг олно' }],
  glossary: [['Хайлах', 'Хатуу бодис дулаан авч шингэн болох.'], ['Хөлдөх (царцах)', 'Шингэн дулаанаа өгч хатуу болох.'], ['Уурших', 'Шингэн хий болох. Ямар ч температурт гадаргаас явагдана.'], ['Буцлах', 'Шингэн бүх хэмжээгээрээ бөмбөлөг үүсгэн уурших.'], ['Шингэрэх (конденсаци)', 'Хий дулаанаа өгч шингэн болох.'], ['Сублимаци', 'Хатуу бодис шингэн болохгүйгээр шууд хий болох.'], ['Хяруутах (десублимаци)', 'Хий шингэн болохгүйгээр шууд хатуу болох.'], ['Хайлах цэг', 'Бодис хайлдаг температур. Мөсөнд 0 °C.'], ['Буцлах цэг', 'Бодис буцалдаг температур. Усанд 100 °C (энгийн даралтад).']],
};
