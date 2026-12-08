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

// 3D тайз: камер, гэрэл, хуруугаар эргүүлэх, хэмжээ дагах, харагдахгүй үед зогсох.
export function makeStage(el, opt = {}) {
  const { pos = [0, 3, 8], target = [0, 1, 0], minDist = 3, maxDist = 14, bg = 0x0b1333, fov = 40 } = opt;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  el.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  scene.fog = new THREE.Fog(bg, 16, 34);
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
  scene.add(new THREE.HemisphereLight(0xd6e4ff, 0x1b2148, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 2.3);
  sun.position.set(3, 8, 6);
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

  let raf = 0, last = 0, tick = null;
  const loop = t => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) { last = t; return; }
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (tick) tick(dt);
    controls.update();
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    THREE, renderer, scene, camera, controls,
    onTick(f) { tick = f; },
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
