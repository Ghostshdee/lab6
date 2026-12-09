// Хичээлүүдийн 3D тайз ба удирдлагын жижиг туслахууд (three.js r170).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export { THREE };

// Энгийн DOM үүсгэгч: h('div', { class: 'x', onclick: fn }, 'бичвэр', хүүхэд)
export function h(tag, attrs, ...kids) {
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

// Студийн тусгалын орчин (файлгүй): дээрээс гэгээтэй градиент бөмбөрцөг + зөөлөн гэрлийн 4 хавтан.
// Металл, шил, хуванцар бодит тусгалтай харагдана. Тайз бүрт нэг удаа PMREM-ээр бэлдэнэ.
const ENV_I = 0.5;
function studio(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene();
  const geo = new THREE.SphereGeometry(20, 32, 16), p = geo.attributes.position, col = [];
  const top = new THREE.Color(0xc9d3ea), mid = new THREE.Color(0x30354a), bot = new THREE.Color(0x0e1020), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 20;
    if (y > 0) c.copy(mid).lerp(top, y); else c.copy(bot).lerp(mid, y + 1);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const panel = (w, hgt, x, y, z, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  panel(14, 14, 0, 18, 0, 3.2);     // дээд том зөөлөн гэрэл
  panel(8, 6, 12, 7, 10, 5);        // үндсэн гэрэл (баруун урд)
  panel(6, 6, -13, 5, 6, 1.6);      // дүүргэгч (зүүн)
  panel(10, 3, 0, 6, -15, 2.2);     // арын ирмэгийн гэрэл
  const tex = pm.fromScene(env, 0.035).texture;
  pm.dispose();
  env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return tex;
}
// Дэвсгэр: голдоо гэгээтэй, захаараа бараан — гүнтэй харагдана
function backdrop(bg) {
  const base = new THREE.Color(bg), hi = base.clone().lerp(new THREE.Color(0x6f86c8), 0.2), lo = base.clone().multiplyScalar(0.6);
  const t = canvasTexture(512, 512, (g, w, hgt) => {
    const grd = g.createRadialGradient(w * 0.5, hgt * 0.38, w * 0.04, w * 0.5, hgt * 0.5, w * 0.78);
    grd.addColorStop(0, `#${hi.getHexString()}`); grd.addColorStop(1, `#${lo.getHexString()}`);
    g.fillStyle = grd; g.fillRect(0, 0, w, hgt);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// 3D тайз: камер, гэрэл, хуруугаар эргүүлэх, хэмжээ дагах, харагдахгүй үед зогсох.
export function makeStage(el, opt = {}) {
  const { pos = [0, 3, 8], target = [0, 1, 0], minDist = 3, maxDist = 14, bg = 0x0b1333, fov = 40 } = opt;
  const coarse = window.matchMedia('(pointer: coarse)').matches;   // утас, таблет — сүүдрийн зураг жижиг
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  // Өнгийг хадгалж, хэт гэгээтэйг зөөлрүүлнэ (Khronos PBR Neutral); зөөлөн сүүдэр
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  el.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = backdrop(bg);
  scene.fog = new THREE.Fog(bg, 16, 34);
  scene.environment = studio(renderer);
  scene.environmentIntensity = ENV_I;
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.set(...pos);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...target);
  // «Хөдөлгөөн багасгах» тохиргоотой үед камер зөөлөн гулсахгүй, шууд зогсоно.
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.enableDamping = !reduced;
  controls.enablePan = false;
  controls.minDistance = minDist;
  controls.maxDistance = maxDist;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.update();
  const hemi = new THREE.HemisphereLight(0xd6e4ff, 0x1b2148, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(3, 8, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x8fb0ff, 0.9);
  rim.position.set(-6, 3, -4);
  scene.add(rim);

  const resize = () => {
    const w = Math.max(1, el.clientWidth), hgt = Math.max(1, el.clientHeight);
    renderer.setSize(w, hgt, false);
    camera.aspect = w / hgt;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  resize();
  let visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(el);

  // Шинэ биетийг «хувцаслана»: тунгалаг бус стандарт материалтай биет сүүдэр тусгаж, хүлээн авна;
  // туяа, шошго, шугам (Basic/Sprite/Line) өнгөө яг хадгална (тонын тохиргоонд орохгүй).
  const dressed = new WeakSet();
  const dress = () => scene.traverse(o => {
    if (dressed.has(o)) return;
    dressed.add(o);
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    if (o.isMesh && !o.userData.noShadow && ms.length && ms.every(m => m.isMeshStandardMaterial && !m.transparent && m.opacity === 1)) {
      o.castShadow = true; o.receiveShadow = true;
    }
    for (const m of ms) if ((m.isMeshBasicMaterial || m.isSpriteMaterial || m.isLineBasicMaterial) && m.toneMapped) { m.toneMapped = false; m.needsUpdate = true; }
  });

  // Чанарын автомат тохиргоо. Хичээлүүдийн хөдөлгөөн кадр бүрт ≤ 0,05 с алхдаг тул кадр цөөрвөл хөдөлгөөн удааширна.
  // Тайз харагдаж эхэлснээс 6 кадрын дараа 0,8 с-ийн кадрын хурдыг хэмжинэ; 30 кадр/с-ээс бага бол хөнгөн горимд шилжинэ:
  // сүүдэр, студийн тусгал, градиент дэвсгэргүй (өмнөх хувилбартай адил ачаалал), тодролоор нөхнө.
  // ?hq — үргэлж гоё, ?lq — үргэлж хөнгөн (шалгалт, харьцуулалтад).
  const q = new URLSearchParams(location.search);
  let probe = q.has('hq') ? null : { n: 0, t0: 0 }, lite = false;
  function goLite() {
    lite = true;
    renderer.shadowMap.enabled = false;
    scene.environment.dispose(); scene.environment = null;
    if (scene.background && scene.background.isTexture) scene.background.dispose();
    scene.background = new THREE.Color(bg);
    hemi.intensity = 1.4;
    renderer.toneMappingExposure = 1.15;
    if (coarse) { renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); resize(); }
    scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
  }
  if (q.has('lq')) goLite();

  let raf = 0, last = 0, tick = null, frame = 0;
  const loop = t => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) { last = t; return; }
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (probe && !lite) {   // эхний 6 кадр (шейдер хөрвүүлэх) алгасаад 0,8 с хэмжинэ
      probe.n++;
      if (probe.n === 6) probe.t0 = t;
      else if (probe.n > 6 && t - probe.t0 >= 800) { if (((probe.n - 6) * 1000) / (t - probe.t0) < 30) goLite(); probe = null; }
    }
    if (frame++ % 20 === 0) dress();
    if (tick) tick(dt);
    controls.update();
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    THREE, renderer, scene, camera, controls,
    onTick(f) { tick = f; },
    // Орчны (студийн) гэрлийг k дахин: харанхуй өрөө, өнгөт гэрлийн туршилтад 0 хүртэл бууруулна
    ambient(k) { scene.environmentIntensity = ENV_I * k; },
    get lite() { return lite; },
    // Объект дээр товшиход (чирэхгүйгээр) cb(hit) дуудна.
    onPick(getObjects, cb) {
      const ray = new THREE.Raycaster(), v = new THREE.Vector2(), dom = renderer.domElement;
      let down = null;
      dom.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
      dom.addEventListener('pointerup', e => {
        if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
        const r = dom.getBoundingClientRect();
        v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(v, camera);
        const hit = ray.intersectObjects(getObjects(), true)[0];
        if (hit) cb(hit);
      });
    },
    // Камер ба төвийг хамт x тэнхлэгээр зөөнө (биетийг дагах).
    follow(x, dt, k = 2) {
      const dx = (x - controls.target.x) * (reduced ? 1 : Math.min(1, dt * k));
      controls.target.x += dx;
      camera.position.x += dx;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const m = o.material;
        if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x.map) x.map.dispose(); x.dispose(); });
      });
      if (scene.environment) scene.environment.dispose();
      if (scene.background && scene.background.isTexture) scene.background.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

// Гулсуур: { label, min, max, step, value, unit, fmtv, onInput }
export function slider({ label, min, max, step, value, unit = '', fmtv = String, onInput }) {
  const out = h('output', { class: 'ctl-v' }, `${fmtv(value)} ${unit}`.trim());
  const inp = h('input', { type: 'range', min, max, step, value, 'aria-label': label });
  inp.addEventListener('input', () => {
    const v = Number(inp.value);
    out.textContent = `${fmtv(v)} ${unit}`.trim();
    onInput(v);
  });
  const wrap = h('label', { class: 'ctl' }, h('span', { class: 'ctl-l' }, label), inp, out);
  wrap.set = v => { inp.value = v; out.textContent = `${fmtv(v)} ${unit}`.trim(); };
  return wrap;
}

export function button(label, onClick, cls = 'btn') {
  return h('button', { class: cls, type: 'button', onclick: onClick }, label);
}

// Лабораторийн гадаргуу: бараан шифер, бүдэг цэгэн хээ, 1 нэгж тутамд нарийн зураас (хэмжээ мэдрэгдэнэ).
// Хээ нь тогтмол үрээр үүснэ — дахин ачаалахад ижил.
export function slate(repeat = 1, base = '#1d2645') {
  const t = canvasTexture(256, 256, (g, w, hgt) => {
    g.fillStyle = base; g.fillRect(0, 0, w, hgt);
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${0.012 + rnd() * 0.03})` : `rgba(0,0,0,${0.03 + rnd() * 0.06})`;
      g.fillRect(rnd() * w, rnd() * hgt, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    g.strokeStyle = 'rgba(140,160,230,0.10)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, hgt - 2);
  });
  t.repeat.set(repeat, repeat);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.78, metalness: 0.04 });
}

// Лабораторийн ширээ: бөөрөнхий булантай, налуу ирмэгтэй хавтан + ирмэгийн нарийн гэрэлтэй хүрээ.
// Хуучин BoxGeometry(w, h, d)-тэй адил төвтэй (дээд тал нь +h/2) тул байрлалын мөрүүд өөрчлөгдөхгүй.
export function bench(w, d, { h = 0.08, r = 0.12, base } = {}) {
  const s = new THREE.Shape(), x0 = -w / 2, z0 = -d / 2;
  s.moveTo(x0 + r, z0); s.lineTo(x0 + w - r, z0); s.quadraticCurveTo(x0 + w, z0, x0 + w, z0 + r);
  s.lineTo(x0 + w, z0 + d - r); s.quadraticCurveTo(x0 + w, z0 + d, x0 + w - r, z0 + d);
  s.lineTo(x0 + r, z0 + d); s.quadraticCurveTo(x0, z0 + d, x0, z0 + d - r);
  s.lineTo(x0, z0 + r); s.quadraticCurveTo(x0, z0, x0 + r, z0);
  const bev = 0.018;
  const geo = new THREE.ExtrudeGeometry(s, { depth: h - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2);            // дүрсийн хавтгай → хэвтээ, зузаан нь y
  geo.translate(0, bev - h / 2, 0);     // босоо төв нь 0
  const m = new THREE.Mesh(geo, slate(1, base));
  const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(s.getPoints(6).map(p => new THREE.Vector3(p.x, h / 2 + 0.002, -p.y))),
    new THREE.LineBasicMaterial({ color: 0x5a6db0, transparent: true, opacity: 0.55 }));
  edge.raycast = () => {};
  m.add(edge);
  return m;
}

// Биологийн үзүүлэнгийн тавцан: налуу ирмэг, гэгээн төвтэй дээд тал, гэрэлтэх нарийн хүрээ.
// Хуучин CylinderGeometry(r, r, h)-тэй адил төвтэй.
export function pedestal(r, { h = 0.06, base = '#15343a', glow = 0x4fe0b0 } = {}) {
  const g = new THREE.Group();
  const side = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0, -h / 2), new THREE.Vector2(r - 0.04, -h / 2), new THREE.Vector2(r, -h / 2 + 0.03),
    new THREE.Vector2(r, h / 2 - 0.015), new THREE.Vector2(r - 0.02, h / 2)], 96),
  new THREE.MeshStandardMaterial({ color: new THREE.Color(base).multiplyScalar(0.8), roughness: 0.6, metalness: 0.1 }));
  const c = new THREE.Color(base), hi = c.clone().lerp(new THREE.Color(0xffffff), 0.12);
  const topTex = canvasTexture(512, 512, (gc, w, hgt) => {
    const grd = gc.createRadialGradient(w / 2, hgt / 2, 4, w / 2, hgt / 2, w / 2);
    grd.addColorStop(0, `#${hi.getHexString()}`); grd.addColorStop(1, `#${c.getHexString()}`);
    gc.fillStyle = grd; gc.fillRect(0, 0, w, hgt);
    gc.strokeStyle = 'rgba(255,255,255,0.045)'; gc.lineWidth = 2;
    for (let k = 1; k < 8; k++) { gc.beginPath(); gc.arc(w / 2, hgt / 2, (k / 8) * (w / 2), 0, Math.PI * 2); gc.stroke(); }
  });
  topTex.wrapS = topTex.wrapT = THREE.ClampToEdgeWrapping;
  const top = new THREE.Mesh(new THREE.CircleGeometry(r - 0.02, 96), new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.82, metalness: 0.02 }));
  top.rotation.x = -Math.PI / 2; top.position.y = h / 2 + 0.0005;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r - 0.012, 0.006, 8, 128), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.55 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = h / 2 + 0.002; rim.raycast = () => {};
  g.add(side, top, rim);
  return g;
}

// Бичвэртэй жижиг зураг (CanvasTexture) — гадаргуугийн хээ үүсгэхэд.
export function canvasTexture(w, hgt, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = hgt;
  draw(c.getContext('2d'), w, hgt);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
