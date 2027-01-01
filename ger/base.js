// Гэр барих 3D (12.1) · суурь багаж: тоо, геометр нэгтгэх, зурсан хээ.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Euler, LatheGeometry, Matrix4, Mesh,
  MeshStandardMaterial, Quaternion, RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector2, Vector3,
} from 'three';

export const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t;
export const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3;
export const back = (t, k = 1.5) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2;
export const rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Гэрийн хэмжээ (метр): ханын хүрээ, шалны дээд тал, ханын толгой, тоононы хүрээ ба өндөр, хаалганы хагас өнцөг.
export const R = 2.9, FL = 0.1, HW = 1.6, RT = 0.76, HT = 2.62, DOOR = Math.PI / 2, DA = 0.195, FROM = DOOR + DA, SPAN = TAU - DA * 2;
export const P = (a, r, y) => V(Math.cos(a) * r, y, Math.sin(a) * r);
export const noise = (() => { const h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }; const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); }; return (x, y) => n(x, y) * 0.55 + n(x * 2.1 + 7, y * 2.1) * 0.28 + n(x * 4.3, y * 4.3 + 3) * 0.17; })();

// Геометрийг байрлуулна: төв, эргэлт, хэмжээ.
export function T(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return g.applyMatrix4(new Matrix4().compose(V(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), V(sx, sy, sz)));
}
export const box = (w, h, d) => new BoxGeometry(w, h, d), cyl = (r1, r2, h, n = 18, open = false) => new CylinderGeometry(r1, r2, h, n, 1, open), ball = (r, n = 18) => new SphereGeometry(r, n, Math.max(6, Math.round(n * 0.7)));
export const lathe = (pts, n = 28) => new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), n), ring = (r, t, n = 40, m = 8, arc = TAU) => new TorusGeometry(r, t, m, n, arc);
export const tube = (pts, r, n = 20, m = 7) => new TubeGeometry(new CatmullRomCurve3(pts.map(p => (Array.isArray(p) ? V(...p) : p))), n, r, m);

// Олон хэсгийг оройн өнгөтэй ганц геометр болгоно: [геометр, өнгө] жагсаалт. Зурах дуудлага цөөрнө.
export function bake(list) {
  const flat = list.map(([g, c]) => [g.index ? g.toNonIndexed() : g, new Color(c)]);
  const n = flat.reduce((s, [g]) => s + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const [g, c] of flat) {
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    for (let i = 0; i < g.attributes.position.count; i++) col.set([c.r, c.g, c.b], (o + i) * 3);
    o += g.attributes.position.count; g.dispose();
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('normal', new BufferAttribute(nor, 3)); g.setAttribute('color', new BufferAttribute(col, 3)); return g;
}
export const std = (color, o = {}) => new MeshStandardMaterial({ color, roughness: 0.78, ...o });
export const painted = (o = {}) => std(0xffffff, { vertexColors: true, ...o });
export function solid(list, mat, cast = true) { const m = new Mesh(bake(list), mat || painted()); m.castShadow = cast; m.receiveShadow = true; return m; }

export function canvas(w, h, draw, repeat) {
  const k = document.createElement('canvas'); k.width = w; k.height = h; draw(k.getContext('2d'), w, h);
  const t = new CanvasTexture(k); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); } return t;
}
// ── Зурсан хээ, материал ──
export const wood = (base = '#d59a55', dark = '#a5682f', light = '#eab873', planks = 0, seed = 4) => canvas(512, 512, (c, W, H) => {
  const r = rng(seed); c.fillStyle = base; c.fillRect(0, 0, W, H);
  if (planks) for (let i = 0; i < planks; i++) { c.globalAlpha = 0.28; c.fillStyle = r() > 0.5 ? light : dark; c.fillRect(0, (i * H) / planks, W, H / planks); }
  for (let i = 0; i < 150; i++) { c.globalAlpha = 0.1 + r() * 0.25; c.strokeStyle = r() > 0.45 ? dark : light; c.lineWidth = 0.6 + r() * 2.2; const y = r() * H, a = 4 + r() * 8; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y + a * (r() - 0.5), W * 0.7, y + a * (r() - 0.5), W, y); c.stroke(); }
  if (planks) { c.globalAlpha = 0.85; c.fillStyle = '#6d3f18'; for (let i = 0; i < planks; i++) { c.fillRect(0, (i * H) / planks, W, 3); const x = r() * W; c.fillRect(x, (i * H) / planks, 3, H / planks); c.fillRect((x + 9) % W, ((i + 0.5) * H) / planks - 2, 4, 4); } }
  c.globalAlpha = 1;
}, [1, 1]);
export function meander(c, x, y, w, h, col, n, lw = h * 0.14) { // алхан хээ
  const u = w / n; c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'miter'; c.beginPath();
  for (let i = 0; i < n; i++) { const a = x + i * u; c.moveTo(a, y + h); c.lineTo(a, y); c.lineTo(a + u * 0.74, y); c.lineTo(a + u * 0.74, y + h * 0.7); c.lineTo(a + u * 0.36, y + h * 0.7); c.lineTo(a + u * 0.36, y + h * 0.36); c.moveTo(a, y + h); c.lineTo(a + u, y + h); } c.stroke();
}
export const felt = () => canvas(512, 512, (c, W, H) => { const r = rng(9); c.fillStyle = '#c4baa6'; c.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { c.globalAlpha = 0.05 + r() * 0.16; c.strokeStyle = r() > 0.5 ? '#ece5d6' : '#84796a'; c.lineWidth = 0.6 + r() * 1.3; const x = r() * W, y = r() * H, a = r() * TAU, l = 4 + r() * 13; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.9) * l * 1.3, y + Math.sin(a + 0.9) * l * 1.3); c.stroke(); } c.globalAlpha = 1; }, [1, 1]);
export const cloth = () => canvas(512, 512, (c, W, H) => { const r = rng(12); c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, W, H); c.globalAlpha = 0.03; c.strokeStyle = '#8f98a8'; for (let i = 0; i < W; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); } for (let i = 0; i < 26; i++) { c.globalAlpha = 0.05 + r() * 0.05; c.fillStyle = r() > 0.5 ? '#c9d3e2' : '#ffffff'; const x = r() * W; c.fillRect(x, 0, 6 + r() * 26, H); } c.globalAlpha = 0.5; c.fillStyle = '#d4d8df'; c.fillRect(0, 0, 3, H); c.globalAlpha = 1; }, [1, 1]);
export const rope = () => canvas(64, 32, (c, W, H) => { c.fillStyle = '#a87642'; c.fillRect(0, 0, W, H); for (let i = -2; i < 6; i++) { c.strokeStyle = i % 2 ? '#6f4620' : '#d2a066'; c.lineWidth = 7; c.beginPath(); c.moveTo(i * 16, H); c.lineTo(i * 16 + 22, 0); c.stroke(); } }, [60, 1]);
export const band = () => canvas(256, 64, (c, W, H) => { c.fillStyle = '#c4231c'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2b43a'; c.fillRect(0, 0, W, 5); c.fillRect(0, H - 5, W, 5); meander(c, 4, 14, W - 4, H - 28, '#ffd873', 4, 5); }, [22, 1]);
export function knot(c, x, y, s, col) { // өлзий хээ
  c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.strokeStyle = col; c.lineWidth = s * 0.1; c.lineJoin = 'round'; const q = s * 0.36; for (const k of [-1, 0, 1]) { c.strokeRect(-q, k * q * 0.66 - q * 0.2, q * 2, q * 0.4); c.strokeRect(k * q * 0.66 - q * 0.2, -q, q * 0.4, q * 2); } c.restore();
}
export const doorArt = () => canvas(384, 576, (c, W, H) => {
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#f0742a'); g.addColorStop(0.5, '#e0561c'); g.addColorStop(1, '#c84314'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#1f8a86'; c.fillRect(24, 24, W - 48, H - 48); meander(c, 34, 32, W - 72, 26, '#ffd466', 8, 5); meander(c, 34, H - 60, W - 72, 26, '#ffd466', 8, 5);
  c.save(); c.translate(W - 32, 72); c.rotate(Math.PI / 2); meander(c, 0, 0, H - 148, 26, '#ffd466', 12, 5); c.restore(); c.save(); c.translate(32, H - 74); c.rotate(-Math.PI / 2); meander(c, 0, 0, H - 148, 26, '#ffd466', 12, 5); c.restore();
  c.fillStyle = '#e8641f'; c.fillRect(74, 74, W - 148, H - 148); c.strokeStyle = '#ffd466'; c.lineWidth = 5; c.strokeRect(74, 74, W - 148, H - 148); c.strokeStyle = '#a8380f'; c.lineWidth = 3; c.strokeRect(84, 84, W - 168, H - 168);
  for (const y of [H * 0.31, H * 0.69]) { c.fillStyle = '#c8321c'; c.beginPath(); c.moveTo(W / 2, y - 86); c.lineTo(W / 2 + 78, y); c.lineTo(W / 2, y + 86); c.lineTo(W / 2 - 78, y); c.fill(); c.strokeStyle = '#ffd466'; c.lineWidth = 5; c.stroke(); knot(c, W / 2, y, 96, '#ffdf80'); }
});
export const uniArt = () => canvas(16, 512, (c, W, H) => { c.fillStyle = '#e0641f'; c.fillRect(0, 0, W, H); const r = rng(3); for (let i = 0; i < 40; i++) { c.globalAlpha = 0.16; c.fillStyle = r() > 0.5 ? '#a63c0c' : '#ff9a4a'; c.fillRect(r() * W, 0, 2, H); } c.globalAlpha = 1; for (const [y, h, k] of [[18, 26, '#1f7f9a'], [48, 6, '#ffd466'], [58, 14, '#2f9a55'], [76, 6, '#ffd466'], [88, 20, '#c4231c'], [112, 5, '#ffd466'], [420, 5, '#ffd466'], [430, 18, '#1f7f9a'], [452, 5, '#ffd466']]) { c.fillStyle = k; c.fillRect(0, y, W, h); } });
export const ringArt = () => canvas(1024, 96, (c, W, H) => { c.fillStyle = '#d8451c'; c.fillRect(0, 0, W, H); c.fillStyle = '#1f7f9a'; c.fillRect(0, 0, W, 16); c.fillRect(0, H - 16, W, 16); c.fillStyle = '#ffd466'; c.fillRect(0, 16, W, 5); c.fillRect(0, H - 21, W, 5); meander(c, 6, 32, W - 6, H - 64, '#ffd873', 24, 5); }, [1, 1]);
