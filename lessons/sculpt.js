// Баримлын багаж: зөөлөн нийлдэг хэлбэрүүдийн томьёог (зайн функц) нэг гөлгөр гадаргуу болгоно, дээр нь үс ургуулна.
// Бөмбөлөг наасан мэт заадас гарахгүй. Файл татахгүй — хичээл нээгдэхэд хөтөч өөрөө тооцоолно (нэг удаа, дараа нь санана).
import { THREE } from './kit.js';

// ── хэлбэрүүд: цэгээс гадаргуу хүртэлх зай (дотор нь сөрөг) ──
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };   // зөөлөн нийлүүлэх
export const smax = (a, b, k) => -smin(-a, -b, k);                                                                               // зөөлөн ухах
export function ell(x, y, z, cx, cy, cz, rx, ry, rz) {                                                                          // зууван
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz, k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / rx, py / ry, pz / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
export function limb(x, y, z, ax, ay, az, bx, by, bz, r1, r2) {                                                                 // мөч: хоёр цэгийн хооронд нарийсах
  const dx = bx - ax, dy = by - ay, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy, z - az - t * dz) - (r1 + (r2 - r1) * t);
}

// ── гадаргуу гаргах (surface nets) ──
// f(x, y, z) — зай; lo, hi — хайрцаг; step — нягт; paint(p, n, c) — өнгийг c-д тавьж, үсний уртыг буцаана.
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
export function sculpt(f, lo, hi, step, paint) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / step) + 1), [nx, ny, nz] = n, at = (i, j, k) => i + nx * (j + ny * k);
  const val = new Float32Array(nx * ny * nz), cell = new Int32Array(nx * ny * nz).fill(-1);
  // гадаргуугаас хол шоог нэг л удаа тооцоод бөглөнө — 5–8 дахин хурдан (утсанд чухал)
  const B = 4, far = B * step * 0.87 * 1.35 + 0.01;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
    const mid = f(lo[0] + (I + B / 2 - 0.5) * step, lo[1] + (J + B / 2 - 0.5) * step, lo[2] + (K + B / 2 - 0.5) * step), skip = Math.abs(mid) > far;
    for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) val[at(i, j, k)] = skip ? mid : f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  }
  const pos = [], idx = [], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { v[c] = val[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]; if (v[c] < 0) neg++; }
    if (!neg || neg === 8) continue;
    let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of EDGES) {
      if (v[a] < 0 === v[b] < 0) continue;
      const t = v[a] / (v[a] - v[b]);
      x += (a & 1) + t * ((b & 1) - (a & 1)); y += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); m++;
    }
    cell[at(i, j, k)] = pos.length / 3;
    pos.push(lo[0] + (i + x / m) * step, lo[1] + (j + y / m) * step, lo[2] + (k + z / m) * step);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[at(i, j, k)] < 0;
    if (s !== val[at(i + 1, j, k)] < 0) quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !s);
    if (s !== val[at(i, j + 1, k)] < 0) quad(cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], cell[at(i, j, k)], cell[at(i, j, k - 1)], !s);
    if (s !== val[at(i, j, k + 1)] < 0) quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !s);
  }
  // цэг бүрийг гадаргуу дээр нь яг суулгаж, налууг томьёоноос авна — өнцөг харагдахгүй
  const N = pos.length / 3, nor = new Float32Array(pos.length), col = new Float32Array(pos.length), len = new Float32Array(N), e = step * 0.35, p = new THREE.Vector3(), q = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    {
      const d = f(p.x, p.y, p.z);
      q.set(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize();
      p.addScaledVector(q, -Math.max(-step, Math.min(step, d)));
    }
    c.setRGB(1, 1, 1);
    len[i] = paint ? paint(p, q, c) || 0 : 0;
    p.toArray(pos, i * 3); q.toArray(nor, i * 3); c.toArray(col, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aLen', new THREE.BufferAttribute(len, 1));
  g.setIndex(idx);
  return g;
}
// Нэг загварыг олон удаа дуудахад (жишээ нь олон бүжин) дахин тооцохгүй
const memo = new Map();
export const once = (key, make) => { if (!memo.has(key)) { const v = make(); if (v.isBufferGeometry) v.userData.keep = true; memo.set(key, v); } return memo.get(key); };
// Биет солиход зөвхөн түр хэлбэрийг чөлөөлнө (санасан загвар видео санах ойд үлдэнэ); хичээлээс гарахад release() бүгдийг чөлөөлнө.
export const free = root => root.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); });
export const release = () => memo.forEach(v => { if (v.dispose) v.dispose(); });

// ── үс ──
// Гадаргууг гадагш нь N давхарлаж, давхарга бүрд үсний цэгүүдийг үлдээнэ (shell fur). Үзүүр рүүгээ нарийсна, ёзоор нь бараан.
// lay — үс хэвтэх чиглэл; freq — үсний нягт. Хөнгөн горимд (сүүдэр унтарсан) давхаргыг цөөлнө.
const SHELLS = 18, SHELLS_LITE = 7;
export function furry(geo, { lay = [0, -0.5, -0.35], freq = 150, rough = 0.95 } = {}) {
  const g = new THREE.Group(), skin = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }));
  skin.material.color.setScalar(0.62);          // үсний ёзоор — сүүдэртэй
  g.add(skin);
  const inst = geo.userData.coat || new THREE.InstancedBufferGeometry();
  if (!geo.userData.coat) { geo.userData.coat = inst; inst.userData.keep = true; geo.addEventListener('dispose', () => inst.dispose()); }
  inst.index = geo.index;
  for (const k of ['position', 'normal', 'color', 'aLen']) inst.setAttribute(k, geo.attributes[k]);
  const hs = new Float32Array(SHELLS); for (let i = 0; i < SHELLS; i++) hs[i] = (i + 1) / SHELLS;
  // давхаргын дараалал: цөөлөхөд ч ёзоороос үзүүр хүртэл жигд тархана
  const order = [...hs.keys()].sort((a, b) => ((a * 7) % SHELLS) - ((b * 7) % SHELLS));
  inst.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(order.map(i => hs[i])), 1));
  inst.instanceCount = SHELLS;
  // alphaToCoverage: ирмэг зөөлөн; өнгийг бичиж, зургийн тунгалгийг хөндөхгүй (эс бөгөөс үс цайрна)
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  mat.onBeforeCompile = s => {
    s.uniforms.uLay = { value: new THREE.Vector3(...lay) }; s.uniforms.uFreq = { value: freq };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLen, aH; uniform vec3 uLay; varying float vH, vLen; varying vec3 vB;')
      .replace('#include <begin_vertex>', `vec3 transformed = position;
        vH = aH; vB = position; vLen = aLen;
        vec3 dir = normalize(normal + (uLay - normal * dot(uLay, normal)) * (0.35 + 0.9 * aH));
        transformed += dir * aLen * aH;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vH, vLen; varying vec3 vB; uniform float uFreq;
        vec3 h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vB * uFreq; q += 1.3 * sin(q.yzx * 0.41 + 1.7) + 0.7 * sin(q.zxy * 0.97);   // торыг эвдэнэ — тойрог судал гарахгүй
        vec3 cl = floor(q), rn = h3(cl);
        float tall = 0.45 + 0.55 * rn.x, thick = 0.62 * (1.0 - vH / tall);
        float d = length(fract(q) - 0.5 - (rn - 0.5) * 0.35);
        float cover = vLen < 0.0005 ? 0.0 : smoothstep(0.0, 1.0, (thick - d) / max(fwidth(d), 0.04) + 0.5);
        if (cover < 0.04) discard;
        diffuseColor.a = cover;
        diffuseColor.rgb *= mix(0.6, 1.16, vH) * (0.8 + 0.4 * rn.y);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(0.13, 0.115, 0.1);');   // үс гэрлийг бага зэрэг нэвтрүүлдэг — сүүдэр хөхрөхгүй
  };
  const coat = new THREE.Mesh(inst, mat);
  coat.receiveShadow = true; coat.userData.noShadow = true; coat.raycast = () => {};
  coat.onBeforeRender = r => { inst.instanceCount = r.shadowMap.enabled ? SHELLS : SHELLS_LITE; };
  g.add(coat);
  return g;
}
