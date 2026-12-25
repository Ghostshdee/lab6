// Физик · Бүлэг 1 · Энергийн хэлбэр ба хувирал (сурах бичиг, х. 13).
// 3D лаборатори: (1) 🔌 Хэрэгслүүд — чийдэн, радио, ган зуух, сэнс, нарны зай, морин хуур: ямар энерги орж, ямар энерги гарахыг олбол
//   хэрэгсэл асаж, өнгөт бөөмс шилэн хоолойгоор урсана. (2) 💡 Хаягдал — ижил гэрэлтэй улайсдаг ба LED чийдэнгийн цахилгаан, гэрэл, дулааныг харьцуулна.
import { THREE, makeStage, h, slider, button, bench, pedestal, canvasTexture } from './kit.js';
import { halo } from './bio3d.js';
import { std, glow, glassy, put, V, rng, mesh, box, cyl, ball, smooth, tube, quiet, label, puffs, stream, flyer, tabsUI, gridUI, askUI, tableUI, showEl } from './parts.js';

const FORMS = {
  e: { name: 'Цахилгаан', low: 'цахилгаан', css: '#38c8ff' }, l: { name: 'Гэрэл', low: 'гэрэл', css: '#ffe14d' }, q: { name: 'Дулаан', low: 'дулаан', css: '#ff5038' },
  m: { name: 'Хөдөлгөөн', low: 'хөдөлгөөн', css: '#ff9a1f' }, s: { name: 'Дуу', low: 'дуу', css: '#cf86ff' }, c: { name: 'Химийн', low: 'химийн', css: '#62d674' },
};
const DEV = [
  { k: 'bulb', name: 'Чийдэн', icon: '💡', in: 'e', out: ['l', 'q'], y: 1.02, ok: 'Цахилгаан утсыг улайтал халааж, гэрэл ба дулаан гаргадаг.', hin: 'Чийдэнг залгуурт залгадаг. Утсаар юу ирдэг вэ?', hout: 'Асаалттай чийдэнд гараа ойртуулбал юу мэдрэгдэх вэ? Өрөөнд юу өөрчлөгдөх вэ?' },
  { k: 'radio', name: 'Радио', icon: '📻', in: 'e', out: ['s'], y: 0.72, ok: 'Цахилгаан чанга яригчийн хальсыг чичрүүлж, дуу гаргадаг.', hin: 'Радио батарей эсвэл залгуураас юу авдаг вэ?', hout: 'Радио юунд хэрэгтэй вэ? Бид юуг нь ашигладаг вэ?' },
  { k: 'stove', name: 'Зуух', icon: '🔥', in: 'c', out: ['q', 'l'], y: 0.75, ok: 'Модны химийн энерги шатахдаа дулаан ба гэрэл болдог.', hin: 'Мод энергийг бодис дотроо нөөцөлсөн байдаг. Ямар энерги вэ?', hout: 'Галын дэргэд суухад юу мэдрэгддэг вэ? Харанхуйд гал ямар харагддаг вэ?' },
  { k: 'fan', name: 'Сэнс', icon: '🌀', in: 'e', out: ['m'], y: 0.98, ok: 'Цахилгаан мотор далбааг эргүүлж, агаарыг хөдөлгөдөг.', hin: 'Сэнсний ардаас утас гарсан байна. Тэр утсаар юу ирдэг вэ?', hout: 'Далбаа юу хийж байна вэ? Агаар яаж байна вэ?' },
  { k: 'solar', name: 'Нарны зай', icon: '☀️', in: 'l', out: ['e'], y: 0.8, ok: 'Нарны зай гэрлийг шууд цахилгаан болгодог.', hin: 'Нарны зай дээр юу тусаж байна вэ?', hout: 'Айлууд нарны зайгаар зурагт, утсаа яаж ажиллуулдаг вэ? Утсаар юу гарч байна?' },
  { k: 'khuur', name: 'Морин хуур', icon: '🎻', in: 'm', out: ['s'], y: 0.95, ok: 'Нумын хөдөлгөөн чавхдасыг чичрүүлж, хайрцаг нь дууг чангаруулдаг.', hin: 'Хуурч нумаар юу хийж байна вэ?', hout: 'Чавхдас чичрэхэд бид юу сонсдог вэ?' },
];
const W1 = 60, W2 = 8, LIGHT = 3;      // Вт: улайсдаг, LED; хоёуланг нь гэрэл болгодог хэсэг ижил
const VIEWS = {
  wide: { dev: [[0.4, 2.0, 5.3], [0, 0.98, 0]], waste: [[0, 2.0, 5.6], [0, 1.08, 0]] },
  narrow: { dev: [[0.4, 2.5, 7.4], [0, 1.4, 0]], waste: [[0, 2.5, 7.6], [0, 1.5, 0]] },
};
const col = k => new THREE.Color(FORMS[k].css);

// ── хэрэгслүүд: { g, tick(t, p) } — p: асаалтын хүч 0…1 ──
function bulbModel(led) {
  const g = new THREE.Group(), brass = std(0xc9a24a, { metalness: 0.9, roughness: 0.3 }), dark = std(0x2c3350, { roughness: 0.4, metalness: 0.3 });
  g.add(cyl(0.34, 0.38, 0.09, dark, 0, 0.045, 0), cyl(0.06, 0.08, 0.36, dark, 0, 0.26, 0), cyl(0.13, 0.11, 0.16, brass, 0, 0.5, 0)); for (let i = 0; i < 3; i++) { const r = mesh(new THREE.TorusGeometry(0.132, 0.011, 8, 40), brass, 0, 0.45 + i * 0.045, 0); r.rotation.x = Math.PI / 2; g.add(r); }
  const lamp = new THREE.Group(); lamp.position.y = 0.58; g.add(lamp);
  const core = glow(led ? 0xf3f8ff : 0xffa640), shell = glassy(0xfff6e0, led ? 0.55 : 0.2);
  lamp.add(smooth([[0.1, 0], [0.13, 0.08], [0.27, 0.27], [0.31, 0.42], [0.28, 0.57], [0.18, 0.68], [0.0, 0.72]], shell));
  if (led) { lamp.add(cyl(0.12, 0.14, 0.12, std(0xe8edf4, { metalness: 0.4 }), 0, 0.06, 0)); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; lamp.add(box(0.035, 0.24, 0.02, core, Math.cos(a) * 0.09, 0.3, Math.sin(a) * 0.09)); } }
  else { lamp.add(tube([[-0.05, 0, 0], [-0.08, 0.25, 0], [-0.1, 0.4, 0]], 0.006, brass), tube([[0.05, 0, 0], [0.08, 0.25, 0], [0.1, 0.4, 0]], 0.006, brass)); const p = []; for (let i = 0; i <= 30; i++) p.push([-0.1 + (i / 30) * 0.2, 0.4 + 0.022 * Math.sin(i * 1.26), 0.022 * Math.cos(i * 1.26)]); lamp.add(tube(p, 0.006, core, 120, 6)); }
  const h2 = new THREE.Sprite(halo.clone()); h2.position.y = 0.36; h2.raycast = () => {}; lamp.add(h2); const pl = new THREE.PointLight(led ? 0xeaf3ff : 0xffcf80, 0, 6, 1.6); pl.position.y = 0.4; lamp.add(pl);
  const off = new THREE.Color(led ? 0x9aa3b5 : 0x4a3a30), onC = new THREE.Color(led ? 0xffffff : 0xffd27a);
  return { g, tick(t, p) { core.color.copy(off).lerp(onC, p); h2.scale.setScalar(0.01 + 2.3 * p); h2.visible = p > 0.02; pl.intensity = 9 * p; } };
}
function radioModel() {
  const g = new THREE.Group(), wood = std(0x9a5a2c, { roughness: 0.45 }), cream = std(0xf1e3c4, { roughness: 0.6 }), dark = std(0x2a2422), brass = std(0xd0a850, { metalness: 0.85, roughness: 0.3 });
  const s = new THREE.Shape(), w = 0.62, hh = 0.33, r = 0.1; s.moveTo(-w + r, -hh); s.lineTo(w - r, -hh); s.absarc(w - r, -hh + r, r, -Math.PI / 2, 0); s.lineTo(w, hh - r); s.absarc(w - r, hh - r, r, 0, Math.PI / 2); s.lineTo(-w + r, hh); s.absarc(-w + r, hh - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -hh + r); s.absarc(-w + r, -hh + r, r, Math.PI, Math.PI * 1.5);
  const b = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 }), wood, 0, 0.42, -0.17); g.add(b, box(1.12, 0.56, 0.02, cream, 0, 0.42, 0.195));
  const cone = mesh(new THREE.CircleGeometry(0.21, 40), dark, -0.29, 0.42, 0.21); g.add(cone); for (let i = 1; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(0.04 * i + 0.01, 0.006, 6, 40), brass, -0.29, 0.42, 0.215));
  const dial = mesh(new THREE.PlaneGeometry(0.44, 0.17), new THREE.MeshBasicMaterial({ map: canvasTexture(256, 96, (c, W, H) => { c.fillStyle = '#2b3b34'; c.fillRect(0, 0, W, H); c.strokeStyle = '#ffe7a6'; c.fillStyle = '#ffe7a6'; c.font = 'bold 22px Arial'; c.textAlign = 'center'; for (let i = 0; i <= 20; i++) { const x = 18 + i * 11; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 50); c.lineTo(x, i % 5 ? 62 : 72); c.stroke(); if (i % 5 === 0) c.fillText(String(88 + i), x, 38); } }) }), 0.27, 0.53, 0.208); g.add(dial);
  const needle = box(0.008, 0.13, 0.006, glow(0xff5038), 0.2, 0.53, 0.215); g.add(needle); for (const x of [0.14, 0.4]) { const k = cyl(0.06, 0.06, 0.05, brass, x, 0.28, 0.22); k.rotation.x = Math.PI / 2; g.add(k); }
  const ant = cyl(0.008, 0.008, 0.75, std(0xd8dee8, { metalness: 1, roughness: 0.2 }), 0.62, 1.08, -0.06); ant.rotation.z = -0.32; g.add(ant);
  const rings = [0, 1, 2, 3].map(() => { const m = mesh(new THREE.TorusGeometry(0.2, 0.011, 8, 56), glow(FORMS.s.css, { transparent: true, opacity: 0, depthWrite: false }), -0.29, 0.42, 0.25); m.raycast = () => {}; m.userData.noShadow = true; g.add(m); return m; });
  return { g, tick(t, p) { cone.scale.setScalar(1 + 0.06 * p * Math.sin(t * 50)); needle.position.x = 0.2 + 0.05 * p * Math.sin(t * 0.7); rings.forEach((m, i) => { const u = (t * 0.7 + i / 4) % 1; m.scale.setScalar(1 + u * 2.2); m.position.z = 0.25 + u * 0.7; m.material.opacity = 0.75 * p * (1 - u); m.visible = p > 0.02; }); } };
}
const flameM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, p: { value: 0 } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 u; uniform float t, p; float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); }
    float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main(){ float x = (u.x - .5) * 2., y = u.y; float w = n(vec2(x * 2.5, y * 3. - t * 2.4)) * .6 + n(vec2(x * 6., y * 7. - t * 4.5)) * .3; float d = 1. - abs(x) * (1.15 + y * 1.4) - y * .95 + (w - .4) * (.5 + y); float a = smoothstep(.02, .45, d); vec3 c = mix(vec3(1., .18, .03), vec3(1., .72, .15), smoothstep(.15, .6, d)); c = mix(c, vec3(1., .96, .7), smoothstep(.55, .95, d)); gl_FragColor = vec4(c * a * p, a * p); }` });
function stoveModel() {   // гэрийн ган зуух: хаалга, яндан, түлээ
  const g = new THREE.Group(), iron = std(0x5b6270, { metalness: 0.7, roughness: 0.42 }), steel = std(0xaeb7c4, { metalness: 0.9, roughness: 0.3 }), wood = std(0x8a5a30, { roughness: 0.9 });
  g.add(box(1.0, 0.05, 0.62, steel, 0, 0.72, 0), box(0.96, 0.06, 0.58, iron, 0, 0.17, 0), box(0.04, 0.52, 0.56, iron, -0.46, 0.45, 0), box(0.04, 0.52, 0.56, iron, 0.46, 0.45, 0), box(0.92, 0.52, 0.03, iron, 0, 0.45, -0.27)); for (const x of [-0.4, 0.4]) for (const z of [-0.22, 0.22]) g.add(cyl(0.03, 0.022, 0.15, steel, x, 0.075, z));
  g.add(box(0.2, 0.52, 0.03, iron, -0.36, 0.45, 0.27), box(0.2, 0.52, 0.03, iron, 0.36, 0.45, 0.27), box(0.54, 0.09, 0.03, iron, 0, 0.665, 0.27), box(0.54, 0.05, 0.03, iron, 0, 0.215, 0.27));
  const pot = cyl(0.17, 0.17, 0.02, iron, -0.2, 0.755, 0.02), pipe = cyl(0.085, 0.085, 1.0, iron, 0.3, 1.24, -0.12); g.add(pot, pipe); for (const y of [0.78, 1.72]) { const r = mesh(new THREE.TorusGeometry(0.09, 0.014, 8, 36), steel, 0.3, y, -0.12); r.rotation.x = Math.PI / 2; g.add(r); }
  const logs = new THREE.Group(); for (const [x, a, z] of [[-0.12, 0.3, 0.05], [0.1, -0.35, 0.08], [0, 0.05, -0.05]]) { const l = cyl(0.045, 0.05, 0.46, wood, x, 0.27, z, 14); l.rotation.set(0.1, a, Math.PI / 2); logs.add(l); } g.add(logs);
  const fm = flameM(), fl = [0, 1].map(i => { const m = mesh(new THREE.PlaneGeometry(0.56, 0.5), fm, 0, 0.47, 0.06 - i * 0.1); m.raycast = () => {}; m.userData.noShadow = true; g.add(m); return m; }), pl = new THREE.PointLight(0xff8a30, 0, 5, 1.7); pl.position.set(0, 0.5, 0.45); g.add(pl);
  const smoke = puffs(9, 0xc3c9da); g.add(...smoke);
  const plate = pot.material = iron.clone(); plate.emissive = new THREE.Color(0xff3a10);
  return { g, tick(t, p) { fm.uniforms.t.value = t; fm.uniforms.p.value = p; fl.forEach(m => { m.visible = p > 0.02; }); pl.intensity = p * (5 + 1.2 * Math.sin(t * 13) + 0.8 * Math.sin(t * 7.3)); plate.emissiveIntensity = 0.55 * p; smoke.forEach((m, i) => { const u = (t * 0.24 + i / 9) % 1; m.position.set(0.3 + 0.14 * Math.sin(u * 4 + i), 1.76 + u * 0.85, -0.12); m.scale.setScalar(0.2 + u * 0.55); m.material.opacity = 0.55 * p * (1 - u) * Math.min(1, u * 6); }); } };
}
function fanModel() {
  const g = new THREE.Group(), white = std(0xeef2f7, { roughness: 0.35 }), blue = std(0x2f8fe8, { roughness: 0.3, transparent: true, opacity: 0.88, side: THREE.DoubleSide }), wire = std(0xc6cfdb, { metalness: 0.9, roughness: 0.25 });
  g.add(cyl(0.3, 0.34, 0.08, white, 0, 0.04, 0), cyl(0.04, 0.055, 0.62, white, 0, 0.38, -0.05)); const m = cyl(0.12, 0.14, 0.26, white, 0, 0.98, -0.14); m.rotation.x = Math.PI / 2; g.add(m);
  const rot = new THREE.Group(); rot.position.set(0, 0.98, 0.06); g.add(rot); const hub = cyl(0.075, 0.075, 0.08, white, 0, 0, 0); hub.rotation.x = Math.PI / 2; rot.add(hub);
  const s = new THREE.Shape(); s.moveTo(0.03, 0.05); s.bezierCurveTo(0.2, 0.12, 0.24, 0.34, 0.08, 0.42); s.bezierCurveTo(-0.06, 0.46, -0.13, 0.3, -0.03, 0.05); for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.ShapeGeometry(s, 16), blue), a = new THREE.Group(); b.rotation.y = 0.4; a.add(b); a.rotation.z = (i * Math.PI) / 2; rot.add(a); }
  for (const z of [0.18, -0.02]) for (const r of [0.5, 0.34, 0.18]) g.add(mesh(new THREE.TorusGeometry(r, r === 0.5 ? 0.012 : 0.005, 8, 64), wire, 0, 0.98, z)); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, b = box(0.44, 0.005, 0.005, wire, Math.cos(a) * 0.28, 0.98 + Math.sin(a) * 0.28, 0.18); b.rotation.z = a; g.add(b); }
  const air = [], R = rng(6); for (let i = 0; i < 16; i++) { const l = box(0.008, 0.008, 0.3, glow(0xd8f0ff, { transparent: true, opacity: 0 }), 0, 0, 0); quiet(l); g.add(l); air.push({ l, a: R() * 6.283, r: 0.12 + 0.34 * R(), u: R() }); }
  let v = 0; return { g, tick(t, p, dt) { v += (p * 16 - v) * Math.min(1, dt * 1.6); rot.rotation.z -= v * dt; air.forEach(q => { q.u = (q.u + dt * 0.9) % 1; q.l.position.set(Math.cos(q.a) * q.r, 0.98 + Math.sin(q.a) * q.r, 0.3 + q.u * 1.3); q.l.material.opacity = 0.65 * p * Math.sin(q.u * Math.PI); }); } };
}
function solarModel() {
  const g = new THREE.Group(), frame = std(0xdde4ee, { metalness: 0.9, roughness: 0.25 }), cells = canvasTexture(512, 320, (c, W, H) => { const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#1b3f96'); gr.addColorStop(0.5, '#122a6e'); gr.addColorStop(1, '#2450ad'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.strokeStyle = '#c9d8f4'; c.lineWidth = 4; for (let i = 0; i <= 6; i++) { c.beginPath(); c.moveTo((i * W) / 6, 0); c.lineTo((i * W) / 6, H); c.stroke(); } for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, (i * H) / 4); c.lineTo(W, (i * H) / 4); c.stroke(); } c.lineWidth = 1; c.globalAlpha = 0.5; for (let i = 0; i < 40; i++) { c.beginPath(); c.moveTo(0, i * 8); c.lineTo(W, i * 8); c.stroke(); } });
  const p1 = new THREE.Group(); p1.add(box(1.36, 0.05, 0.9, frame, 0, 0, 0)); const f = mesh(new THREE.PlaneGeometry(1.28, 0.82), std(0xffffff, { map: cells, roughness: 0.08, metalness: 0.25 }), 0, 0.027, 0); f.rotation.x = -Math.PI / 2; p1.add(f); p1.position.set(0, 0.62, 0); p1.rotation.x = 0.72; g.add(p1);
  g.add(cyl(0.035, 0.045, 0.6, frame, 0, 0.3, -0.05), cyl(0.28, 0.32, 0.06, frame, 0, 0.03, -0.05));
  const sun = new THREE.Group(), hs = new THREE.Sprite(halo.clone()); hs.scale.setScalar(1.6); hs.raycast = () => {}; sun.add(ball(0.17, glow(0xffe27a), 0, 0, 0), hs); g.add(put(sun, -0.85, 1.85, 0.75));
  const rm = glow(0xffe58a, { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), a = V(-0.85, 1.85, 0.75), rays = []; for (const x of [-0.42, 0, 0.42]) { const b = V(x, 0.64, 0.05), l = a.distanceTo(b), r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.16, l, 18, 1, true), rm); r.position.copy(a).lerp(b, 0.5); r.quaternion.setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize()); quiet(r); g.add(r); rays.push(r); }
  const led = ball(0.035, glow(0x334), 0.55, 0.14, 0.3); g.add(box(0.2, 0.12, 0.14, std(0x303a5c), 0.55, 0.06, 0.3), led);
  return { g, tick(t, p) { rm.opacity = 0.09 + 0.07 * p; led.material.color.set(p > 0.4 ? 0x6dff9a : 0x33405a); hs.scale.setScalar(1.4 + 0.4 * p); } };
}
function khuurModel() {   // морин хуур: трапец хайрцаг, морин толгой, хоёр чавхдас, нум
  const g = new THREE.Group(), body = new THREE.Group(); g.add(cyl(0.3, 0.34, 0.06, std(0x3a2718), 0, 0.03, 0), body); body.position.y = 0.06; body.rotation.x = -0.1;
  const wood = std(0x8c4a20, { roughness: 0.35 }), dark = std(0x4a2713, { roughness: 0.4 }), face = canvasTexture(256, 256, (c, W) => { c.fillStyle = '#2f7d52'; c.fillRect(0, 0, W, W); c.strokeStyle = '#f2cf6b'; c.lineWidth = 7; c.strokeRect(16, 16, W - 32, W - 32); c.lineWidth = 5; for (const [x, y, sx, sy] of [[34, 34, 1, 1], [W - 34, 34, -1, 1], [34, W - 34, 1, -1], [W - 34, W - 34, -1, -1]]) { c.beginPath(); c.moveTo(x, y + 44 * sy); c.lineTo(x, y); c.lineTo(x + 44 * sx, y); c.lineTo(x + 44 * sx, y + 26 * sy); c.lineTo(x + 20 * sx, y + 26 * sy); c.stroke(); } });
  const s = new THREE.Shape([[-0.3, 0], [0.3, 0], [0.22, 0.62], [-0.22, 0.62]].map(p => new THREE.Vector2(...p))); body.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), wood, 0, 0.02, -0.07));
  const fg = new THREE.ShapeGeometry(s), uv = fg.attributes.uv, ps = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / 0.6 + 0.5, ps.getY(i) / 0.62); fg.scale(0.95, 0.95, 1); body.add(mesh(fg, std(0xffffff, { map: face, roughness: 0.45 }), 0, 0.035, 0.087));
  for (const x of [-0.09, 0.09]) { const fh = tube([[x, 0.42, 0.09], [x * 1.25, 0.36, 0.09], [x * 0.85, 0.3, 0.09], [x, 0.24, 0.09]], 0.007, glow(0x1b1008), 16, 6); body.add(fh); }
  body.add(box(0.075, 0.86, 0.06, dark, 0, 1.03, 0), box(0.16, 0.035, 0.04, std(0xe9dcc0), 0, 0.17, 0.11));
  // морин толгой: хүзүү, эрүү, чих, дэл
  const hd = new THREE.Group(); hd.position.set(0, 1.46, 0); body.add(hd); const hm = std(0x9c5527, { roughness: 0.4 }), neck = ball(0.09, hm, 0, 0.05, 0.01); neck.scale.set(0.75, 1.6, 0.9); const skull = ball(0.085, hm, 0, 0.2, 0.05); skull.scale.set(0.72, 0.9, 1.05); const muz = ball(0.06, hm, 0, 0.14, 0.17); muz.scale.set(0.72, 0.75, 1.55); muz.rotation.x = 0.55; hd.add(neck, skull, muz);
  for (const x of [-0.032, 0.032]) { const e = mesh(new THREE.ConeGeometry(0.02, 0.075, 14), hm, x, 0.3, 0.02); e.rotation.x = -0.15; hd.add(e, ball(0.012, std(0x140c08, { roughness: 0.1 }), x * 1.75, 0.215, 0.105)); } for (let i = 0; i < 7; i++) { const m = ball(0.032, dark, 0, 0.27 - i * 0.05, -0.045 - 0.018 * Math.sin(i * 0.5)); m.scale.set(0.5, 1.1, 1); hd.add(m); }
  for (const [x, y] of [[-0.11, 1.36], [0.11, 1.3]]) { const k = cyl(0.016, 0.026, 0.17, dark, x, y, 0, 14); k.rotation.z = Math.PI / 2; body.add(k); }
  const strings = [-0.018, 0.018].map(x => { const m = box(0.006, 1.2, 0.006, glow(0xfff4d8), x, 0.77, 0.125); body.add(m); return m; });
  const bow = new THREE.Group(); g.add(put(bow, 0, 0.62, 0.23)); bow.add(tube([[-0.62, 0.02, 0], [-0.3, 0.075, 0], [0.3, 0.075, 0], [0.62, 0.02, 0]], 0.012, dark, 30, 8), box(1.2, 0.008, 0.02, std(0xfff7e4), 0, 0.012, 0), box(0.1, 0.05, 0.03, std(0xd8b05a, { metalness: 0.6 }), 0.58, 0.02, 0)); bow.rotation.z = 0.06;
  const waves = [0, 1, 2].map(() => { const m = mesh(new THREE.TorusGeometry(0.24, 0.01, 8, 56), glow(FORMS.s.css, { transparent: true, opacity: 0, depthWrite: false }), 0, 0.42, 0.3); quiet(m); g.add(m); return m; });
  return { g, tick(t, p) { bow.position.x = 0.36 * p * Math.sin(t * 1.9); strings.forEach((m, i) => { m.position.x = (i ? 0.018 : -0.018) + 0.0055 * p * Math.sin(t * 70 + i); }); waves.forEach((m, i) => { const u = (t * 0.6 + i / 3) % 1; m.scale.setScalar(1 + u * 2); m.position.z = 0.3 + u * 0.6; m.material.opacity = 0.65 * p * (1 - u); m.visible = p > 0.02; }); } };
}

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'], S = makeStage(stage, { pos: VIEW.dev[0], target: VIEW.dev[1], minDist: 2.6, maxDist: 10, bg: 0x1b2350, fov: 38 }), { scene } = S, reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches, fly = flyer(S, reduced);
  scene.fog = null; scene.add(put(bench(7, 4.2, { r: 0.3, base: '#2f3a80' }), 0, -0.2, -0.3));
  const G1 = new THREE.Group(), G2 = new THREE.Group(); scene.add(G1, G2);
  // ханын хээ: алхан хээтэй бүдэг самбар
  { const t = canvasTexture(512, 128, (c, W, H) => { c.fillStyle = '#33428f'; c.fillRect(0, 0, W, H); c.strokeStyle = '#6f82d8'; c.lineWidth = 7; for (let x = 0; x < W; x += 128) { c.beginPath(); c.moveTo(x, 100); c.lineTo(x, 28); c.lineTo(x + 84, 28); c.lineTo(x + 84, 76); c.lineTo(x + 42, 76); c.lineTo(x + 42, 54); c.moveTo(x, 100); c.lineTo(x + 128, 100); c.stroke(); } }); t.repeat.set(3, 1); const w = mesh(new THREE.PlaneGeometry(8.4, 0.7), std(0xffffff, { map: t, roughness: 0.9 }), 0, 2.55, -2.3), b = mesh(new THREE.PlaneGeometry(8.4, 3.2), std(0x3a4a9c, { roughness: 1 }), 0, 1.3, -2.32); w.raycast = b.raycast = () => {}; scene.add(b, w); }

  // ══ 1) ХЭРЭГСЛҮҮД ══
  G1.add(put(pedestal(1.0, { h: 0.12, base: '#2f3d86', glow: 0x7fb4ff }), 0, -0.06, 0));
  const MODEL = { bulb: bulbModel(false), radio: radioModel(), stove: stoveModel(), fan: fanModel(), solar: solarModel(), khuur: khuurModel() };
  for (const x of DEV) { const m = MODEL[x.k]; m.g.userData.k = x.k; m.g.scale.setScalar(1.18); G1.add(m.g); }
  const steel = std(0xd6dfeb, { metalness: 0.95, roughness: 0.2 }), pipeM = glassy(0xd6e8ff, 0.2);
  const IN = [[-2.75, 0.9, 0.05], [-1.9, 0.92, 0.05], [-1.25, 0.9, 0.05], [-0.72, 0.86, 0]], O1 = [[0.72, 0.94, 0], [1.25, 1.06, 0.05], [1.9, 1.3, 0.05], [2.75, 1.36, 0.05]], O2 = [[0.72, 0.8, 0], [1.25, 0.64, 0.05], [1.9, 0.42, 0.05], [2.75, 0.4, 0.05]];
  const pipe = pts => { const g = new THREE.Group(), cut = pts.slice(0), t = tube(cut, 0.115, pipeM, 48, 24); t.renderOrder = 4; g.add(t); for (const [p, q] of [[pts[0], pts[1]], [pts[3], pts[2]]]) { const r = mesh(new THREE.TorusGeometry(0.12, 0.022, 10, 36), steel, ...p); r.lookAt(V(...q)); g.add(r); } g.traverse(o => { o.raycast = () => {}; }); G1.add(g); return g; };
  const pin = pipe(IN), po1 = pipe(O1), po2 = pipe(O2), grey = new THREE.Color('#8b95b8'), cIn = grey.clone(), cO = [grey.clone(), grey.clone()];
  const fIn = stream(G1, IN, { n: 26, r: 0.036, speed: 0.42, paint: () => cIn, seed: 3 }), fO = [O1, O2].map((p, i) => stream(G1, p, { n: 26, r: 0.036, speed: 0.42, paint: () => cO[i], seed: 5 + i }));
  const lIn = label(320), lO = [label(320), label(320)]; lIn.position.set(-2.1, 1.28, 0.1); lO[0].position.set(2.1, 1.68, 0.1); lO[1].position.set(2.1, 0.78, 0.1); G1.add(lIn, ...lO);

  // ══ 2) ХАЯГДАЛ ══
  const two = [bulbModel(false), bulbModel(true)], bars = [], TH = 1.5;
  two.forEach((m, i) => {
    const x = i ? 1.05 : -1.75; m.g.position.set(x, 0, 0); G2.add(m.g);
    ['e', 'l', 'q'].forEach((k, j) => { const g = put(new THREE.Group(), x + 0.62 + j * 0.34, 0, 0.1), c = col(k); G2.add(g); g.add(cyl(0.14, 0.14, 0.06, steel, 0, 0.03, 0), cyl(0.14, 0.14, 0.04, steel, 0, TH + 0.08, 0)); const gl = mesh(new THREE.CylinderGeometry(0.12, 0.12, TH, 32, 1, true), pipeM, 0, TH / 2 + 0.06, 0); const liq = cyl(0.104, 0.104, 1, std(c, { emissive: c, emissiveIntensity: 0.5, roughness: 0.3 }), 0, 0, 0); liq.userData.noShadow = true; const lb = label(256); g.add(gl, liq, put(lb, 0, TH + 0.24, 0)); bars.push({ i, k, liq, lb, v: 0 }); });
    const n = label(320).write(i ? 'LED, 8 Вт' : 'Улайсдаг, 60 Вт', '#ffffff', 0.2); G2.add(put(n, x + 0.5, -0.02, 0.75));
  });

  // ── төлөв ──
  let mode = 'dev', cur = 'bulb', clock = 0, hours = 5, on = false, msg = '', msg2 = '', cheer = false, solved2 = false; const st = {}, P = {}; for (const x of DEV) { st[x.k] = { in: false, out: [] }; P[x.k] = 0; }
  const D = () => DEV.find(x => x.k === cur), full = x => st[x.k].in && st[x.k].out.length === x.out.length, nDone = () => DEV.filter(full).length;
  const chip = h('div', { class: 'stage-chip' }), big = h('div', { class: 'stage-big' }, h('small'), h('b')); overlay.append(chip, big);
  const say = t => { if (chip.textContent !== t) chip.textContent = t; }, setBig = (a, b) => { big.firstChild.textContent = a; big.lastChild.textContent = b; };
  const tabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Туршилтын горим' }), devG = h('div', { class: 'mat-grid', role: 'group', 'aria-label': 'Хэрэгсэл' }), ask = h('div', { class: 'classify' }), tbl = h('div', { class: 'disc' });
  const hS = slider({ label: 'Асаах хугацаа', min: 1, max: 10, step: 1, value: hours, unit: 'цаг', onInput: v => { hours = v; sfx.tick(); drawBars(); } }), onB = button('💡 Хоёуланг асаах', () => { on = !on; sfx.switch(); drawBars(); }, 'btn primary');

  function draw() {
    tabsUI(tabs, [['dev', '🔌 Хэрэгслүүд', 'юунаас юу болов'], ['waste', '💡 Хаягдал', 'улайсдаг ба LED']], mode, k => { mode = k; sfx.whoosh(); show(); });
    if (mode === 'dev') {
      gridUI(devG, DEV.map(x => ({ k: x.k, t: `${full(x) ? '✓ ' : ''}${x.icon} ${x.name}` })), cur, k => { cur = k; msg = ''; sfx.pop(); pick(); });
      const x = D(), s = st[cur], need = x.out.length - s.out.length, order = ['l', 'c', 'e', 's', 'm', 'q'];
      if (full(x)) askUI(ask, `${x.icon} ${x.name}: ${FORMS[x.in].low} → ${x.out.map(k => FORMS[k].low).join(' + ')}`, [], { msg: `✓ ${x.ok}` });
      else askUI(ask, !s.in ? `${x.name}: ямар энерги ОРЖ байна вэ?` : s.out.length ? 'Өөр ямар энерги гарч байна вэ?' : `${x.name}: ямар энерги ГАРЧ байна вэ?${need > 1 ? ' (хоёр байна)' : ''}`, order.filter(k => !s.out.includes(k)).map(k => [k, FORMS[k].name]), { msg, on: k => answer(k) });
      const n = nDone();
      tableUI(tbl, [`Хэрэгсэл (${n}/6)`, 'Орсон', 'Гарсан'], DEV.map(q => ({ on: q.k === cur, cells: [`${q.icon} ${q.name}`, st[q.k].in ? FORMS[q.in].low : '?', full(q) ? q.out.map(k => FORMS[k].low).join(' + ') : '?'] })), n === 6 ? '🎉 Гайхалтай! Хэрэгсэл энергийг үүсгэдэггүй, нэг хэлбэрээс нөгөөд хувиргадаг. Одоо «💡 Хаягдал» горимыг үз.' : 'Орох ба гарах энергийг зөв олбол хэрэгсэл асна.');
      setBig('Асаасан', `${n}/6`); if (n === 6 && !cheer) { cheer = true; completeLab(); }
    } else {
      askUI(ask, 'Хоёр чийдэнг 5 цаг асаав. LED чийдэн хэдэн Вт·ц хэмнэх вэ?', [['a', '40 Вт·ц'], ['b', '260 Вт·ц'], ['c', '300 Вт·ц']], { msg: msg2, ok: solved2 ? 'b' : '', on: k => { if (k === 'b') { solved2 = true; sfx.ok(); msg2 = '✓ Зөв! 60 × 5 = 300, 8 × 5 = 40, зөрүү нь 260 Вт·ц. Энэ бүхэн улайсдаг чийдэнд дулаан болж хаягддаг.'; } else { sfx.bad(); msg2 = k === 'a' ? '✗ Энэ бол LED-ийн өөрийнх нь хэрэглээ. Хоёрын зөрүүг ол.' : '✗ Энэ бол улайсдаг чийдэнгийн хэрэглээ. LED-ийн хэрэглээг хас.'; } draw(); } });
      const a = W1 * hours, b = W2 * hours, l = LIGHT * hours; tableUI(tbl, [`${hours} цагт`, 'Цахилгаан', 'Гэрэл', 'Дулаан'], [{ cells: ['Улайсдаг', `${a}`, `${l}`, `${a - l}`] }, { cells: ['LED', `${b}`, `${l}`, `${b - l}`] }], 'Тоо нь Вт·ц (ойролцоо). Гэрэл нь ижил, ялгаа нь зөвхөн дулаан болж хаягдах хэсэгт.');
    }
  }
  function answer(k) {
    const x = D(), s = st[cur];
    if (!s.in) { if (k === x.in) { s.in = true; msg = `✓ Зөв: ${FORMS[k].low} энерги орж байна.`; sfx.ok(); say(`${x.icon} ${FORMS[k].name} энерги орж ирлээ. Одоо юу гарахыг ол.`); } else { msg = `✗ ${x.hin}`; sfx.bad(); } }
    else if (x.out.includes(k)) { s.out.push(k); msg = full(x) ? '' : `✓ ${FORMS[k].name} гарч байна. Дахиад нэг хэлбэр бий.`; sfx.ok(); if (full(x)) { say(`${x.icon} ${x.name} аслаа! ${FORMS[x.in].name} → ${x.out.map(q => FORMS[q].low).join(' + ')}.`); sfx[{ bulb: 'switch', radio: 'beep', stove: 'whoosh', fan: 'whoosh', solar: 'star', khuur: 'star' }[cur]](); } }
    else { msg = k === 'q' && (cur === 'radio' || cur === 'fan') ? '✗ Тийм ээ, бага зэрэг халдаг. Гэхдээ энэ хэрэгслийг юуны төлөө ашигладаг вэ?' : `✗ ${x.hout}`; sfx.bad(); }
    paint(); draw();
  }
  function paint() {
    const x = D(), s = st[cur]; cIn.copy(s.in ? col(x.in) : grey); lIn.write(s.in ? FORMS[x.in].name : '?', s.in ? FORMS[x.in].css : '#c8d0ea', 0.26); po2.visible = lO[1].visible = x.out.length > 1;
    x.out.concat(x.out.length > 1 ? [] : [null]).forEach((k, i) => { const got = s.out[i]; cO[i].copy(got ? col(got) : grey); lO[i].write(got ? FORMS[got].name : '?', got ? FORMS[got].css : '#c8d0ea', 0.26); });
  }
  function pick() { const x = D(); for (const q of DEV) MODEL[q.k].g.visible = q.k === cur; say(full(x) ? `${x.icon} ${x.name}: ${x.ok}` : `${x.icon} ${x.name}. Зүүн талаас юу орж, баруун талд юу гарах вэ?`); paint(); draw(); }
  function drawBars() { onB.textContent = on ? '⏻ Унтраах' : '💡 Хоёуланг асаах'; if (on) setBig('Хэмнэлт', `${(W1 - W2) * hours}\u00a0Вт·ц`); else setBig('Хэмнэлт', '—'); for (const b of bars) { const w = b.i ? W2 : W1, v = !on ? 0 : (b.k === 'e' ? w : b.k === 'l' ? LIGHT : w - LIGHT) * hours; b.to = v; b.lb.write(String(v), FORMS[b.k].css, 0.19); } say(on ? `${hours} цагт: улайсдаг чийдэн ${W1 * hours} Вт·ц, LED ${W2 * hours} Вт·ц. Гэрэл нь ижил!` : 'Хоёр чийдэн яг ижил гэрэлтдэг. Асаагаад цахилгаан, дулааныг нь харьцуул.'); draw(); }
  function show() { const A = mode === 'dev'; G1.visible = A; G2.visible = !A; showEl(devG, A); showEl(hS, !A); showEl(onB, !A); fly.to(VIEW[A ? 'dev' : 'waste']); if (A) pick(); else drawBars(); }
  panel.append(tabs, devG, onB, hS, ask, tbl); show();

  S.onPick(() => (mode === 'dev' ? [MODEL[cur].g] : two.map(m => m.g)), () => { sfx.pop(); if (mode === 'dev') { const x = D(); say(full(x) ? `${x.icon} ${x.ok}` : st[cur].in ? x.hout : x.hin); } else { on = !on; sfx.switch(); drawBars(); } });
  S.onTick(dt => {
    clock += dt; fly.tick(dt); const t = reduced ? 0 : clock, k = (v, to, s) => v + (to - v) * Math.min(1, dt * s);
    if (mode === 'dev') { const x = D(), s = st[cur], f = full(x); P[cur] = k(P[cur], f ? 1 : 0, 3); MODEL[cur].tick(t + 0.01, P[cur], reduced ? 0 : dt); const v = reduced ? 0.15 : f ? 1 : 0.55; fIn.tick(dt, true, v); fO[0].tick(dt, s.in, v); fO[1].tick(dt, s.in && x.out.length > 1, v); }
    else { two.forEach((m, i) => { P['w' + i] = k(P['w' + i] || 0, on ? 1 : 0, 4); m.tick(t, P['w' + i], dt); }); for (const b of bars) { b.v = k(b.v, b.to || 0, 3); const y = Math.max(0.004, (b.v / (W1 * 10)) * TH); b.liq.scale.y = y; b.liq.position.y = 0.06 + y / 2; } }
  });
  return () => S.dispose();
}

// ── Бодлогын туслахууд ──
const E = 'Цахилгаан', L = 'Гэрэл', Q = 'Дулаан', M = 'Хөдөлгөөн', C = 'Химийн', A = 'Дуу', ALL = [E, L, Q, M, C, A];
const GEN = { [E]: 'цахилгаан', [L]: 'гэрлийн', [Q]: 'дулааны', [M]: 'хөдөлгөөний', [C]: 'химийн', [A]: 'дууны' };
const TOOLS = [['Индүү', E, Q], ['Чанга яригч', E, A], ['Цахилгаан сэнс', E, M], ['Лаа', C, L], ['Нарны зай', L, E], ['Микрофон', A, E], ['Салхин цахилгаан үүсгүүр', M, E], ['Цахилгаан данх', E, Q], ['Мод түлсэн зуух', C, Q], ['Хонх', M, A], ['Угаалгын машин', E, M]];
const some = (R, ans, pool, n = 3) => [ans, ...R.shuffle(pool.filter(x => x !== ans)).slice(0, n)];

export default {
  id: 'f-1-2',
  chapter: 'Бүлэг 1. Бидний эргэн тойрон дахь энерги',
  title: 'Энергийн хэлбэр ба хувирал',
  intro: 'Залуу минь, утсаа цэнэглэхэд залгуурын энерги утсанд орж, дэлгэцийн гэрэл, дуу, бага зэрэг дулаан болж гардаг. Энерги нэг хувцсаа тайлаад нөгөөг өмсөж байгаа юм шиг! Өнөөдөр зургаан хэрэгслийг асааж, юунаас юу болж хувирахыг барьж авъя.',
  goals: ['Энергийн хэлбэрүүдийг жишээгээр нэрлэх', 'Хэрэгсэл бүрд ямар энерги орж, ямар энерги гарахыг тодорхойлох', 'Хувирах үед ашиггүй дулаан болж алдагддаг хэсгийг тайлбарлах'],
  lab: {
    alt: 'Чийдэн, радио, зуух, сэнс, нарны зай, морин хуур руу шилэн хоолойгоор өнгөт энерги орж, нөгөө талаар өөр өнгөтэй энерги гарах 3D загвар',
    hint: '**🔌 Хэрэгслүүд:** хэрэгсэл бүрд ямар энерги орж, ямар энерги гарахыг ол. Зөв олбол хэрэгсэл асна. Зургууланг нь асаавал од авна. **💡 Хаягдал:** ижил гэрэлтэй хоёр чийдэнгийн цахилгааныг харьцуул!',
    mount,
  },
  concepts: [
    { icon: '🎭', title: 'Олон хэлбэр', text: 'Энерги олон **хэлбэртэй**: хөдөлгөөний, дулааны, гэрлийн, дууны, цахилгаан, химийн. Бүгдийг нь ижил нэгжээр, **жоулиар** хэмжинэ.' },
    { icon: '🔋', title: 'Химийн энерги', text: 'Мод, нүүрс, бензин, хоол, батарей дотор энерги **бодисдоо нөөцлөгдсөн** байдаг. Шатах, шингэх, урвалд ороход чөлөөлөгдөнө.' },
    { icon: '🔌', title: 'Цахилгаан энерги', text: 'Хамгийн **тохиромжтой** хэлбэр: утсаар хол дамжина, гэрэл, дулаан, дуу, хөдөлгөөн аль нь ч болж амархан хувирна.' },
    { icon: '🔄', title: 'Хувиргагч', text: 'Чийдэн, сэнс, радио энерги **үүсгэдэггүй**. Тэд орсон энергийг өөр хэлбэрт **хувиргадаг**. Орсон ба гарсан энергийн нийлбэр үргэлж тэнцүү.' },
    { icon: '♨️', title: 'Хаягдал дулаан', text: 'Бараг бүх хэрэгсэл бага ч гэсэн **халдаг**. Энэ нь бидэнд хэрэггүй хэсэг: энерги алга болоогүй, агаарт дулаан болж **тархсан**.' },
    { icon: '⛓️', title: 'Энергийн гинж', text: 'Хувирал дараалан явагдаж болно. Гар чийдэн: батарейн **химийн → цахилгаан → гэрэл**. Чи өөрөө: хоолны **химийн → хөдөлгөөн + дулаан**.' },
  ],
  facts: [
    { label: 'LED яагаад хэмнэлттэй вэ?', text: 'Улайсдаг чийдэн авсан цахилгааныхаа **95 орчим хувийг дулаан** болгодог. LED чийдэн ижил гэрлийг **7–8 дахин бага** цахилгаанаар өгдөг.', note: 'Тиймээс улайсдаг чийдэнд хүрвэл гар түлэгдэнэ, LED бага л дулаан байна.' },
    { label: 'Чи өөрөө хувиргагч', text: 'Идсэн хоолны химийн энергийн **дөрөвний нэг** орчим нь булчингийн хөдөлгөөн болж, үлдсэн нь **дулаан** болдог. Гүйхээр халдаг шалтгаан нь энэ.', note: 'Хүйтэнд чичрэх нь ч булчингаар дулаан гаргах арга.' },
    { label: 'Морин хуур', text: 'Нумын **хөдөлгөөн** чавхдасыг чичрүүлж, модон хайрцаг нь агаарыг хөдөлгөн **дуу** болгож чангаруулдаг. Хайрцаггүй бол бараг сонсогдохгүй.', note: 'Морин хуурын уламжлалт хөгжмийг ЮНЕСКО хүн төрөлхтний соёлын биет бус өвд бүртгэсэн.' },
  ],
  examples: [
    { title: 'Гар чийдэнгийн гинжийг бичье', steps: ['**Өгөгдсөн:** батарейтай гар чийдэн.', '**Олох:** энерги ямар дарааллаар хувирах вэ?', '**Санаа:** эхлэл (батарей), дунд (утас), төгсгөл (чийдэн)-ийг тус тусад нь бод.', '**Бодох:** батарей — химийн; утас — цахилгаан; чийдэн — гэрэл, бага зэрэг дулаан.', '**Хариу:** **химийн → цахилгаан → гэрэл + дулаан**.'] },
    { title: 'Хэдэн жоуль дулаан болсон бэ?', steps: ['**Өгөгдсөн:** сэнс 500 Ж цахилгаан авч, 350 Ж-ийг агаарын хөдөлгөөн болгов.', '**Олох:** дулаан болсон энерги.', '**Санаа:** орсон энерги = ашигтай + дулаан.', '**Бодох:** 500 − 350 = 150.', '**Хариу:** **150 Ж** дулаан болжээ.'] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Юу гарах вэ?', gen: R => { const [n, i, o] = R.pick(TOOLS); return { type: 'choice', q: `**${n}** ${GEN[i]} энергийг юу болгохын тулд хийгдсэн бэ?`, choices: some(R, o, ALL.filter(x => x !== i)), answer: o, hints: ['Энэ зүйлийг юунд ашигладаг вэ?', 'Гэрэлтдэг үү, дуугардаг уу, хөдөлдөг үү, халдаг уу?'], solution: [`${n}: ${i.toLowerCase()} → ${o.toLowerCase()}.`] }; } },
      { key: 'e2', title: 'Юу орох вэ?', gen: R => { const [n, i, o] = R.pick(TOOLS); return { type: 'choice', q: `**${n}** ${o.toLowerCase()} гаргахын тулд ямар энерги авдаг вэ?`, choices: some(R, i, ALL.filter(x => x !== o)), answer: i, hints: ['Залгуурт залгадаг уу, түлш шатаадаг уу, эсвэл хөдөлгөдөг үү?', 'Түлш, хоол, батарей бол химийн энергитэй.'], solution: [`${n}: ${i.toLowerCase()} → ${o.toLowerCase()}.`] }; } },
      { key: 'e3', title: 'Энергийн хэлбэрийг таних', gen: R => { const [n, a] = R.pick([['Нүүрсэн дотор нөөцлөгдсөн энерги', C], ['Залгуураас авдаг энерги', E], ['Нарны туяаны энерги', L], ['Давхиж буй морины энерги', M], ['Халуун цайны энерги', Q], ['Хоолонд байдаг энерги', C], ['Чанга яригчаас гарах энерги', A], ['Салхины энерги', M], ['Батарейд нөөцлөгдсөн энерги', C]]); return { type: 'choice', q: `**${n}** аль хэлбэр вэ?`, choices: some(R, a, ALL), answer: a, hints: ['Хөдөлж байна уу, гэрэлтэж байна уу, бодис дотор нөөцлөгдсөн үү?', 'Түлш, хоол, батарей: химийн.'], solution: [`${n}: ${a.toLowerCase()}.`] }; } },
    ],
    mid: [
      { key: 'm1', title: 'Хаягдал дулаан', gen: R => { const u = R.int(4, 30) * 10, w = R.int(2, 20) * 10; return { type: 'num', unit: 'Ж', answer: w, q: `Хэрэгсэл **${u + w} Ж** цахилгаан авч, **${u} Ж** ашигтай ажил хийв. Үлдсэн нь дулаан болсон. Хэдэн жоуль дулаан болсон бэ?`, hints: ['Орсон = ашигтай + дулаан.', `${u + w} − ${u} = ?`], solution: [`${u + w} − ${u} = ${w} Ж.`] }; } },
      { key: 'm2', title: 'Хэдэн Вт·ц вэ?', gen: R => { const [n, w] = R.pick([['LED чийдэн', 8], ['улайсдаг чийдэн', 60], ['сэнс', 40], ['зурагт', 90], ['зөөврийн компьютер', 50]]), t = R.int(2, 9); return { type: 'num', unit: 'Вт·ц', answer: w * t, q: `**${w} Вт**-ын ${n} **${t} цаг** ажиллав. Хэдэн Вт·ц цахилгаан хэрэглэсэн бэ?`, hints: ['Нэг цагт зарцуулах Вт·ц нь ваттын тоотой тэнцүү.', `${w} × ${t} = ?`], solution: [`${w} × ${t} = ${w * t} Вт·ц.`] }; } },
      { key: 'm3', title: 'Гинжийн дутуу холбоос', gen: R => { const [n, c] = R.pick([['Гар чийдэн', [C, E, L]], ['Нарны зайтай сэнс', [L, E, M]], ['Салхин үүсгүүртэй данх', [M, E, Q]], ['Батарейтай радио', [C, E, A]], ['Дулааны цахилгаан станц', [C, Q, M, E]]]), i = R.int(0, c.length - 1), a = c[i]; return { type: 'choice', q: `**${n}**: ${c.map((x, j) => (j === i ? '**?**' : x.toLowerCase())).join(' → ')}. Асуултын тэмдгийн оронд юу байх вэ?`, choices: some(R, a, ALL.filter(x => !c.includes(x) || x === a)), answer: a, hints: ['Өмнөх ба дараах хэлбэрийн хооронд юу болж байгааг төсөөл.', 'Утсаар дамждаг нь цахилгаан, түлш ба батарейд байдаг нь химийн.'], solution: [`${n}: ${c.join(' → ').toLowerCase()}.`] }; } },
    ],
    hard: [
      { key: 'h1', title: 'Чийдэнгээ сольё', gen: R => { const n = R.int(2, 8), t = R.int(3, 10); return { type: 'num', unit: 'Вт·ц', answer: 52 * n * t, q: `Айл **${n}** улайсдаг чийдэнгээ (60 Вт) LED-ээр (8 Вт) солив. Өдөрт **${t} цаг** асаадаг бол өдөрт хэдэн Вт·ц хэмнэх вэ?`, hints: ['Нэг чийдэн нэг цагт 60 − 8 = 52 Вт·ц хэмнэнэ.', `52 × ${n} × ${t} = ?`], solution: ['60 − 8 = 52.', `52 × ${n} × ${t} = ${52 * n * t} Вт·ц.`] }; } },
      { key: 'h2', title: 'Ашигт хэсэг хэдэн хувь вэ?', gen: R => { const p = R.pick([5, 10, 20, 25, 40, 50, 60, 75, 80, 90]), t = R.pick([100, 200, 400, 500, 1000]); return { type: 'num', unit: '%', answer: p, q: `Хэрэгсэл **${t} Ж** авч, **${(t * p) / 100} Ж**-ийг ашигтай энерги болгов. Ашигтай хэсэг нь орсон энергийн хэдэн хувь вэ?`, hints: ['Ашигтай энергийг орсон энергид хувааж, 100-аар үржүүл.', `${(t * p) / 100} ÷ ${t} × 100 = ?`], solution: [`${(t * p) / 100} ÷ ${t} × 100 = ${p} %.`] }; } },
      { key: 'h3', title: 'Хоёр шат дараалан', gen: R => { const a = R.int(8, 20) * 20, h1 = R.int(1, 4) * 20, h2 = R.int(1, 3) * 10; return { type: 'num', unit: 'Ж', answer: a - h1 - h2, q: `Батарей **${a} Ж** өгөв. Утас, хөдөлгүүрт **${h1} Ж**, дугуйн үрэлтэд **${h2} Ж** нь дулаан болов. Тоглоом машины хөдөлгөөнд хэдэн жоуль үлдсэн бэ?`, hints: ['Хоёр удаа алдагдсаныг хоёуланг нь хас.', `${a} − ${h1} − ${h2} = ?`], solution: [`${h1} + ${h2} = ${h1 + h2} Ж дулаан.`, `${a} − ${h1 + h2} = ${a - h1 - h2} Ж.`] }; } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Чийдэн цахилгааныг юу болгодог вэ?', choices: ['Гэрэл ба дулаан', 'Дуу ба хөдөлгөөн', 'Зөвхөн химийн', 'Юу ч болгодоггүй'], answer: 'Гэрэл ба дулаан', explain: 'Чийдэн гэрэлтэхээс гадна халдаг: цахилгаан хоёр хэлбэрт хувирна.' },
    { type: 'choice', q: 'Мод, нүүрс, хоолонд ямар энерги нөөцлөгдсөн байдаг вэ?', choices: ['Химийн', 'Дууны', 'Гэрлийн', 'Цахилгаан'], answer: 'Химийн', explain: 'Түлш, хоолны энерги бодис дотроо нөөцлөгдсөн химийн энерги.' },
    { type: 'choice', q: 'Нарны зай аль хувирлыг хийдэг вэ?', choices: ['Гэрэл → цахилгаан', 'Цахилгаан → гэрэл', 'Дулаан → дуу', 'Химийн → гэрэл'], answer: 'Гэрэл → цахилгаан', explain: 'Нарны зай гэрлийг шууд цахилгаан болгодог. Чийдэн яг эсрэгээр нь хийдэг.' },
    { type: 'num', q: 'Сэнс 200 Ж цахилгаан авч 160 Ж-ийг хөдөлгөөн болгов. Хэдэн жоуль дулаан болсон бэ?', answer: 40, unit: 'Ж', explain: '200 − 160 = 40 Ж.' },
    { type: 'choice', q: 'Хэрэгсэл халаад байвал тэр энерги хаашаа явсан бэ?', choices: ['Агаарт дулаан болж тархсан', 'Алга болсон', 'Залгуур руу буцсан', 'Гэрэл болсон'], answer: 'Агаарт дулаан болж тархсан', explain: 'Энерги алга болдоггүй: ашиггүй хэсэг нь дулаан болж орчинд тархдаг.' },
  ],
  summary: ['Энергийн хэлбэр: **хөдөлгөөний, дулааны, гэрлийн, дууны, цахилгаан, химийн**.', 'Хэрэгсэл энерги үүсгэдэггүй, нэг хэлбэрээс нөгөөд **хувиргадаг**.', '**Цахилгаан** бусад хэлбэрт хамгийн амархан хувирдаг.', 'Хувирах бүрд хэсэг нь ашиггүй **дулаан** болж тархдаг.', 'Орсон энерги = ашигтай энерги + **хаягдал дулаан**.'],
  links: [{ title: 'Хүний бие 3D: булчин', url: 'bie.html#muscle', note: 'хоолны энергийг хөдөлгөөн болгодог булчингуудаа эргүүлж, дарж үз' }, { title: 'PhET: Энергийн хэлбэр ба хувирал', url: 'https://phet.colorado.edu/sims/html/energy-forms-and-changes/latest/energy-forms-and-changes_mn.html', note: 'өөрөө эх үүсвэр, хувиргагч, хэрэглэгчийг холбож үзнэ' }],
  glossary: [['Химийн энерги', 'Бодис дотор нөөцлөгдсөн энерги: түлш, хоол, батарей.'], ['Цахилгаан энерги', 'Утсаар дамждаг, бусад хэлбэрт амархан хувирдаг энерги.'], ['Энергийн хувирал', 'Энерги нэг хэлбэрээс нөгөөд шилжих.'], ['Хувиргагч', 'Энергийн хэлбэрийг өөрчилдөг хэрэгсэл: чийдэн, мотор г.м.'], ['Ашигтай энерги', 'Хэрэгслээс бидэнд хэрэгтэй хэлбэрээр гарах энерги.'], ['Хаягдал дулаан', 'Хувирах үед ашиглагдалгүй орчинд тарах дулаан.'], ['Ватт (Вт)', 'Хэрэгсэл энергийг хэр хурдан зарцуулдгийг заах нэгж.'], ['Ватт-цаг (Вт·ц)', '1 Вт хэрэгсэл 1 цагт зарцуулах энерги.']],
};
