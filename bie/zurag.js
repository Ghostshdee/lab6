// Хүний биеийн атлас: өгөгдөл задлах, материал, тайз, дарж таних (three.js r170).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { nameOf } from './nersh.js';

const VER = '1', FLOOR = 0.078;   // мм → м, хөлийн ул = 0

// ── gzip задлах: шинэ хөтөч өөрөө, хуучин iOS дээр доорх жижиг задлагч ──
async function gunzip(u8) {
  if (u8[0] !== 0x1f || u8[1] !== 0x8b) return u8;   // сервер өөрөө задалсан
  if (typeof DecompressionStream === 'function') return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return inflate(u8);
}
export function inflate(s) {
  let p = 10, bit = 0, hold = 0, o = 0; const flg = s[3];
  if (flg & 4) p += 2 + s[p] + s[p + 1] * 256; if (flg & 8) while (s[p++]); if (flg & 16) while (s[p++]); if (flg & 2) p += 2;
  const L = s.length, out = new Uint8Array((s[L - 4] | s[L - 3] << 8 | s[L - 2] << 16 | s[L - 1] << 24) >>> 0);
  const bits = n => { while (bit < n) { hold |= s[p++] << bit; bit += 8; } const v = hold & ((1 << n) - 1); hold >>>= n; bit -= n; return v; };
  const tree = l => { const c = new Uint16Array(16), f = new Uint16Array(16), y = new Uint16Array(l.length); for (const x of l) c[x]++; c[0] = 0; for (let i = 1; i < 16; i++) f[i] = f[i - 1] + c[i - 1]; l.forEach((x, i) => { if (x) y[f[x]++] = i; }); return { c, y }; };
  const dec = t => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.c[l]; if (code - c < first) return t.y[idx + code - first]; idx += c; first = (first + c) << 1; code <<= 1; } throw new Error('deflate'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let last = 0; !last;) {
    last = bits(1); const type = bits(2); let lt, dt;
    if (type === 0) { hold = bit = 0; const n = s[p] | s[p + 1] << 8; p += 4; out.set(s.subarray(p, p + n), o); o += n; p += n; continue; }
    if (type === 1) { const l = new Uint8Array(288); l.fill(8, 0, 144); l.fill(9, 144, 256); l.fill(7, 256, 280); l.fill(8, 280); lt = tree(l); dt = tree(new Uint8Array(30).fill(5)); }
    else {
      const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = new Uint8Array(19), l = new Uint8Array(hl + hd); for (let i = 0; i < hc; i++) cl[OR[i]] = bits(3);
      const ct = tree(cl); for (let i = 0; i < hl + hd;) { const y = dec(ct); if (y < 16) l[i++] = y; else { const v = y === 16 ? l[i - 1] : 0; let n = y === 16 ? 3 + bits(2) : y === 17 ? 3 + bits(3) : 11 + bits(7); while (n--) l[i++] = v; } }
      lt = tree(l.subarray(0, hl)); dt = tree(l.subarray(hl));
    }
    for (;;) { const y = dec(lt); if (y < 256) out[o++] = y; else if (y === 256) break; else { let n = LB[y - 257] + bits(LX[y - 257]); const d = dec(dt), k = DB[d] + bits(d < 4 ? 0 : (d >> 1) - 1); while (n--) { out[o] = out[o - k]; o++; } } }
  }
  return out;
}

// ── .bin → геометр ──
export function decode(u8) {
  const hl = u8[0] | u8[1] << 8 | u8[2] << 16 | u8[3] << 24, H = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + hl)));
  let o = 4 + hl; const n = H.n, m = H.t * 3, pos = new Float32Array(n * 3), ao = new Uint8Array(n), pid = new Float32Array(n), idx = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  for (let a = 0; a < 3; a++) {   // өгөгдөл: x зүүн, y ар, z дээш (мм) → тайз: x зүүн, y дээш, z урагш (м)
    const at = [0, 2, 1][a], sg = a === 1 ? -0.001 : 0.001, off = a === 2 ? FLOOR : 0; let c = 0;
    for (let i = 0; i < n; i++) { const u = u8[o + i] | u8[o + n + i] << 8 | u8[o + 2 * n + i] << 16; c += (u >>> 1) ^ -(u & 1); pos[i * 3 + at] = (H.min[a] + c * H.q) * sg + off; }
    o += 3 * n;
  }
  for (let i = 0, c = 0; i < n; i++) { const u = u8[o + i]; c += (u >>> 1) ^ -(u & 1); ao[i] = Math.min(255, c << 2); }
  o += n;
  let vb = 0, tb = 0; const parts = [];
  H.parts.forEach(([name, nv, nt], id) => {
    let hi = -1; for (let i = tb; i < tb + nt * 3; i++) { let u = u8[o + i] | u8[o + m + i] << 8; if (H.nb > 2) u |= u8[o + 2 * m + i] << 16; const v = hi + 1 - u; if (v > hi) hi = v; idx[i] = v + vb; }
    pid.fill(id, vb, vb + nv); parts.push({ name, vb, nv, tb, nt }); vb += nv; tb += nt * 3;
  });
  const nor = new Float32Array(n * 3);
  for (let i = 0; i < m; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) { nor[q] += x; nor[q + 1] += y; nor[q + 2] += z; }
  }
  for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
  return { pos, nor, ao, pid, idx, parts };
}
// Хэсэг бүрийн төв, хэмжээ, гол тэнхлэг (булчингийн ширхэг энэ дагуу)
function measure(pos, p) {
  const a = p.vb * 3, b = a + p.nv * 3, lo = [9, 9, 9], hi = [-9, -9, -9], c = [0, 0, 0], M = [0, 0, 0, 0, 0, 0];
  for (let i = a; i < b; i += 3) for (let k = 0; k < 3; k++) { const v = pos[i + k]; c[k] += v; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  for (let k = 0; k < 3; k++) c[k] /= p.nv;
  for (let i = a; i < b; i += 3) { const x = pos[i] - c[0], y = pos[i + 1] - c[1], z = pos[i + 2] - c[2]; M[0] += x * x; M[1] += x * y; M[2] += x * z; M[3] += y * y; M[4] += y * z; M[5] += z * z; }
  let v = [0.31, 0.9, 0.17];
  for (let i = 0; i < 24; i++) { const w = [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[1] * v[0] + M[3] * v[1] + M[4] * v[2], M[2] * v[0] + M[4] * v[1] + M[5] * v[2]], l = Math.hypot(...w) || 1; v = w.map(q => q / l); }
  let t0 = 9, t1 = -9; for (let i = a; i < b; i += 3) { const t = (pos[i] - c[0]) * v[0] + (pos[i + 1] - c[1]) * v[1] + (pos[i + 2] - c[2]) * v[2]; if (t < t0) t0 = t; if (t > t1) t1 = t; }
  const mid = (t0 + t1) / 2; return { lo, hi, c: c.map((q, k) => q + v[k] * mid), ax: v, hl: Math.max(0.002, (t1 - t0) / 2) };
}

// ── өнгө: [r, g, b, төрөл] (шугаман) ──
// Төрөл: 0 эрхтэн, 1 яс, 2 булчин, 3 цус гадагш, 4 цус дотогш, 5 мэдрэл, 6 арьс, 7 даавуу/үс, 8 шөрмөс, 9 гялгар
const RED = [0.62, 0.025, 0.02], BLUE = [0.035, 0.10, 0.48];
function colorOf(k, g, en) {
  const b = g.base, C = (r, gg, bb, t = 0) => [r, gg, bb, t];
  switch (k) {
    case 'bone': return C(0.79, 0.67, 0.48, 1);
    case 'tooth': return C(0.86, 0.82, 0.72, 9);
    case 'cart': return /тууз|холбоос|хальс/i.test(b) ? C(0.72, 0.66, 0.54, 8) : C(0.36, 0.55, 0.66, 1);
    case 'muscle': return /шөрмөс|цагаан шугам/i.test(b) ? C(0.72, 0.62, 0.47, 8) : C(0.40, 0.045, 0.032, 2);
    case 'artery': return b === 'Уушгины артери' ? [...BLUE, 3] : [...RED, 3];
    case 'vein': return b === 'Уушгины вен' ? [...RED, 4] : b === 'Уушгины гол судас' ? [...BLUE, 3] : [...BLUE, 4];
    case 'nerve': case 'nerves': return b === 'Нугас' ? C(0.78, 0.62, 0.42, 5) : C(0.86, 0.55, 0.07, 5);
    case 'brain':
      if (/ховдол|суваг/.test(b)) return C(0.22, 0.42, 0.62, 9);
      if (/цагаан|холбогч/.test(b)) return C(0.50, 0.38, 0.32);
      if (/Бага тархи$/.test(b)) return C(0.60, 0.32, 0.27);
      return /дэлбэн|бүс/.test(b) ? C(0.66, 0.38, 0.34) : C(0.62, 0.42, 0.30);
    case 'eyeg': return C(0.70, 0.82, 0.90, 9);
    case 'eye':
      if (/iris/i.test(en)) return C(0.105, 0.045, 0.018, 9);
      if (/sclera/i.test(en)) return C(0.80, 0.80, 0.78, 9);
      if (/lens|corona|vitreous/i.test(en)) return C(0.015, 0.018, 0.024, 9);
      return /lacrimal/i.test(en) ? C(0.66, 0.40, 0.34) : C(0.68, 0.56, 0.46);
    case 'heart':
      if (/хавхлага|Хөхлөг/.test(b)) return C(0.74, 0.55, 0.42);
      if (/cavity of right|coronary sinus/i.test(en)) return [...BLUE, 9];
      return /cavity|coronary artery/i.test(en) ? [...RED, 9] : C(0.42, 0.055, 0.045);
    case 'lung': return C(0.70, 0.33, 0.31);
    case 'bronch': return C(0.62, 0.74, 0.78, 1);
    case 'larynx': return C(0.46, 0.62, 0.68, 1);
    case 'gut':
      if (b === 'Ходоод') return C(0.62, 0.23, 0.17);
      if (b === 'Бүдүүн гэдэс' || /тууз|Шулуун/.test(b)) return C(0.60, 0.30, 0.19);
      if (b === 'Мухар олгой') return C(0.70, 0.36, 0.14);
      if (b === 'Хэл') return C(0.58, 0.15, 0.14);
      if (b === 'Чацархай') return C(0.76, 0.56, 0.24);
      if (/Шүлс/.test(b)) return C(0.74, 0.50, 0.30);
      return b === 'Улаан хоолой' ? C(0.60, 0.20, 0.17) : C(0.68, 0.27, 0.21);
    case 'liver':
      if (/^Цөсний/.test(b)) return C(0.10, 0.27, 0.05, 9);
      return b === 'Нойр булчирхай' ? C(0.72, 0.44, 0.16) : C(0.24, 0.035, 0.022, 9);
    case 'kidney': return b === 'Бөөр' ? C(0.33, 0.05, 0.04, 9) : b === 'Давсаг' ? C(0.68, 0.42, 0.22) : C(0.74, 0.54, 0.26);
    case 'gland': return b === 'Дэлүү' ? C(0.25, 0.035, 0.07, 9) : b === 'Сэрээ булчирхай' ? C(0.70, 0.40, 0.30) : C(0.76, 0.46, 0.08);
    case 'skin':
      if (b === 'Шорт') return C(0.02, 0.09, 0.32, 7);
      if (b === 'Үс' || b === 'Хөмсөг') return C(0.022, 0.015, 0.012, 7);
      if (b === 'Уруул') return C(0.50, 0.17, 0.14, 6);
      return b === 'Буйл' ? C(0.62, 0.24, 0.22) : C(0.66, 0.38, 0.25, 6);
    default: return C(0.6, 0.6, 0.6);
  }
}

const VS = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uState, uGeo; uniform float uBeat, uBreath; uniform vec4 uOrg;
in float aPart, aAo;
flat out vec4 vS, vA, vCol; flat out vec3 vC; flat out float vId;
out vec3 vP, vN, vV; out float vAo;
void main() {
  int id = int(aPart + .5); vId = aPart; vAo = aAo;
  vS = texelFetch(uState, ivec2(id, 0), 0); vA = texelFetch(uGeo, ivec2(id, 0), 0); vec4 g1 = texelFetch(uGeo, ivec2(id, 1), 0); vC = g1.xyz; vCol = texelFetch(uGeo, ivec2(id, 2), 0);
  vec3 p = position; p += (p - uOrg.xyz) * (uBeat * .05 + uBreath * vec3(.035, .012, .045)) * uOrg.w * g1.w;   // g1.w: энэ хэсэг зүрх/уушгитай хамт хөдлөх эсэх
  vec4 mv = modelViewMatrix * vec4(p, 1.); vP = position; vN = normalMatrix * normal; vV = -mv.xyz;
  gl_Position = vS.r < .5 ? vec4(2., 2., 2., 1.) : projectionMatrix * mv;
}`;
const FS = /* glsl */`
precision highp float; precision highp int;
uniform float uT, uCut, uDir, uScan, uPick, uFile, uDim, uFlow, uGlass, uClear; uniform vec3 uHeart, uBrain;
flat in vec4 vS, vA, vCol; flat in vec3 vC; flat in float vId;
in vec3 vP, vN, vV; in float vAo;
out vec4 o;
float h1(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float ns(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  float s = 9.;
  if (uScan > .5) { s = (vP.y + (ns(vP * 26.) - .5) * .05 - uCut) * uDir; if (s < 0.) discard; }
  if (uPick > .5) { float i = floor(vId + .5); o = vec4(uFile / 255., mod(i, 256.) / 255., floor(i / 256.) / 255., 1.); return; }
  vec3 N = normalize(vN), V = normalize(vV); if (!gl_FrontFacing) N = -N;
  float px = length(fwidth(vP)), rnd = h1(vec3(vId * 1.7, 3.1, uFile)), ao = vAo, k = vCol.a, gloss = .35, shin = 38.; vec3 c = vCol.rgb;
  if ((k > 1.5 && k < 2.5) || (k > 7.5 && k < 8.5)) {   // булчин, шөрмөс: гол тэнхлэгийн дагуух ширхэг
    vec3 q = vP - vC, e1 = normalize(abs(vA.y) < .9 ? cross(vA.xyz, vec3(0, 1, 0)) : cross(vA.xyz, vec3(1, 0, 0))), e2 = cross(vA.xyz, e1); float t = dot(q, vA.xyz);
    vec3 w = vec3(dot(q, e1), dot(q, e2), t * .05); float a1 = smoothstep(.0022, .0005, px), a2 = smoothstep(.006, .0015, px);
    float f = (ns(w * 620.) - .5) * a1 + (ns(w * 210. + 7.) - .5) * a2;
    if (k < 5.) { c *= .86 + .28 * rnd; c = mix(c, vec3(.60, .47, .34), smoothstep(.74, .99, abs(t) / vA.w + (ns(w * 160.) - .5) * .22) * .8 * step(.05, vA.w)); }
    c *= 1. + f * .62; gloss = .42; shin = 30.;
  } else if (k < .5 || k > 8.5) { c *= .92 + .16 * ns(vP * 90.) + .1 * (rnd - .5); gloss = k > 8.5 ? .85 : .6; shin = k > 8.5 ? 70. : 44.; }
  else if (k < 1.5) { c *= .92 + .2 * ns(vP * 60.) * smoothstep(.01, .002, px) + .1 * (rnd - .5); gloss = .22; shin = 22.; }
  else if (k > 5.5 && k < 6.5) { c *= .95 + .08 * ns(vP * 40.); gloss = .16; shin = 16.; }
  else if (k > 6.5 && k < 7.5) { gloss = .06; c *= .9 + .2 * ns(vP * 700.) * smoothstep(.002, .0005, px); if (vP.y > .985 && vP.y < 1.02 && c.b > c.r * 2.) c *= .55; }
  else { gloss = .55; shin = 40.; }
  // гэрэл: камертай хамт явдаг гурван эх үүсвэр
  vec3 L1 = normalize(vec3(-.42, .62, .66)), L2 = normalize(vec3(.85, .12, .35)), H = normalize(L1 + V); float nv = clamp(dot(N, V), 0., 1.);
  float w1 = k > 5.5 && k < 6.5 ? .45 : .22, d1 = clamp((dot(N, L1) + w1) / (1. + w1), 0., 1.), d2 = clamp(dot(N, L2), 0., 1.), fr = pow(1. - nv, 3.);
  vec3 occ = mix(k < 1.5 && k > .5 ? vec3(.30, .16, .08) : vec3(.16, .07, .06), vec3(1.), smoothstep(.02, .95, ao));
  vec3 col = c * occ * (vec3(.15, .17, .23) * (.6 + .4 * N.y) + vec3(1.02, .95, .86) * d1 * (.45 + .55 * d1) + vec3(.16, .24, .44) * d2);
  col += gloss * (pow(max(dot(N, H), 0.), shin) * .34 + pow(max(dot(N, normalize(L2 + V)), 0.), shin) * .16 * vec3(.6, .8, 1.)) * smoothstep(.1, .8, ao);
  col += fr * vec3(.09, .15, .30) * (.25 + .75 * ao);
  // амьд хөдөлгөөн: цус зүрхнээс гадагш, буцаж дотогш; мэдрэлийн дохио тархинаас
  if (uFlow > .01 && k > 2.5 && k < 4.5) { float r = distance(vP, uHeart), w = pow(.5 + .5 * sin(6.2832 * (r * 3.4 - (k < 3.5 ? 1. : -1.) * uT * 1.05)), 14.); col += w * uFlow * (c * 2.1 + vec3(.10, .05, .07)); }
  if (uFlow > .01 && k > 4.5 && k < 5.5) { float r = distance(vP, uBrain), w = pow(.5 + .5 * sin(6.2832 * (r * 2.2 - uT * 1.5 + rnd * .3)), 40.); col += w * uFlow * vec3(1.3, 1.15, .7); }
  // сонгосон хэсэг гэрэлтэнэ, бусад нь бүдгэрнэ
  float hi = vS.g; col = mix(col, vec3(dot(col, vec3(.3, .55, .15))) * vec3(.34, .40, .55), uDim * (1. - hi) * .78);
  vec3 hc = vS.b > .5 ? vec3(.25, 1.1, .45) : vec3(1.25, .86, .22); col += hi * uDim * (hc * (.10 + .06 * sin(uT * 5.)) + hc * pow(1. - nv, 1.6) * .85);
  float al = 1.;
  if (uGlass > .01) al = mix(1., clamp(uClear + (.35 + uClear * 2.) * pow(1. - nv, 1.5) + hi * uDim * .35 + pow(max(dot(N, H), 0.), 60.) * .6, 0., 1.), uGlass);
  if (uScan > .5) col += exp(-s * 55.) * vec3(.30, 1.25, 1.6);
  col = col * (2.51 * col + .03) / (col * (2.43 * col + .59) + .14); o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), al);
}`;
const GFS = /* glsl */`
precision highp float;
uniform float uK, uShorts; in vec3 vN, vV, vP; flat in float vId; out vec4 o;
void main() {
  if (abs(vId - uShorts) > .5 && vP.y > .672 && vP.y < 1.014 && abs(vP.x) < .188) discard;   // шортын доор орсон арьсны ирмэг
  float f = 1. - clamp(abs(dot(normalize(vN), normalize(vV))), 0., 1.), a = (pow(f, 2.6) * .85 + .035) * uK; o = vec4(vec3(.42, .64, 1.) * a, 1.); }`;
const FLATV = 'varying vec2 u; void main() { u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

export function makeAtlas(el, { onProgress, onError, reduced = false } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { if (onError) onError('webgl'); return null; }
  let dpr = Math.min(2, window.devicePixelRatio || 1); renderer.setPixelRatio(dpr); el.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.02, 30), controls = new OrbitControls(camera, renderer.domElement);
  scene.background = backdrop(); camera.position.set(0.55, 1.15, 4.1); controls.target.set(0, 0.88, 0);
  Object.assign(controls, { enableDamping: !reduced, dampingFactor: 0.08, minDistance: 0.12, maxDistance: 5.2, autoRotate: !reduced, autoRotateSpeed: 0.7, rotateSpeed: 0.85, zoomSpeed: 1.1, panSpeed: 0.8 }); controls.update();
  // Суурь: гэрэлтсэн дугуй тавцан
  const ring = new THREE.Mesh(new THREE.CircleGeometry(0.62, 72), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: FLATV,
    fragmentShader: 'varying vec2 u; void main() { float r = length(u), a = smoothstep(.02, .0, abs(r - .93)) * .5 + smoothstep(.012, .0, abs(r - .7)) * .22 + (1. - smoothstep(.0, .9, r)) * .30; gl_FragColor = vec4(mix(vec3(.25, .5, 1.), vec3(.02, .03, .08), (1. - smoothstep(.0, .55, r)) * .9), a); }' }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = -0.004; scene.add(ring);
  // Скан шугам
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.7), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: FLATV,
    fragmentShader: 'varying vec2 u; uniform float k; void main() { float r = length(u), a = (1. - smoothstep(.2, 1., r)) * .20 + smoothstep(.06, .0, abs(r - .9)) * .25; gl_FragColor = vec4(vec3(.25, .85, 1.) * a * k, 1.); }' }));
  scan.rotation.x = -Math.PI / 2; scan.visible = false; scene.add(scan);

  const F = {}, order = [], HEART = new THREE.Vector3(0.021, 1.305, 0.123), BRAIN = new THREE.Vector3(0, 1.60, 0.07);
  let ghost = null, ghostK = 0, ghostTo = 0, dimTo = 0;
  const shared = { uT: { value: 0 }, uFlow: { value: reduced ? 0 : 1 }, uDim: { value: 0 }, uHeart: { value: HEART }, uBrain: { value: BRAIN }, uPick: { value: 0 } };

  function build(k, D) {
    const n = D.parts.length, st = new Uint8Array(n * 4).fill(255), geo = new Float32Array(n * 3 * 4), groups = new Map();
    D.parts.forEach((p, i) => {
      const m = measure(D.pos, p), g = nameOf(k, p.name, [(m.lo[0] + m.hi[0]) * 500, (m.c[1] - FLOOR) * 1000]), c = colorOf(k, g, p.name); Object.assign(p, m, { g });
      geo.set([...m.ax, m.hl], i * 4); geo.set([...m.c, /^(heart|lung|bronch)$/.test(k) || /^Зүрхний/.test(g.base) ? 1 : 0], (n + i) * 4); geo.set(c, (2 * n + i) * 4); st[i * 4 + 1] = 0; st[i * 4 + 2] = 0;
      let q = groups.get(g.n); if (!q) groups.set(g.n, q = { k, n: g.n, i: g.i, base: g.base, side: g.side, ids: [], lo: [9, 9, 9], hi: [-9, -9, -9], en: p.name });
      q.ids.push(i); for (let a = 0; a < 3; a++) { q.lo[a] = Math.min(q.lo[a], m.lo[a]); q.hi[a] = Math.max(q.hi[a], m.hi[a]); }
    });
    const tex = (d, h, t) => { const x = new THREE.DataTexture(d, n, h, THREE.RGBAFormat, t); x.magFilter = x.minFilter = THREE.NearestFilter; x.needsUpdate = true; return x; };
    const state = tex(st, 1, THREE.UnsignedByteType), gt = tex(geo, 3, THREE.FloatType), G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(D.pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(D.nor, 3)); G.setAttribute('aAo', new THREE.BufferAttribute(D.ao, 1, true)); G.setAttribute('aPart', new THREE.BufferAttribute(D.pid, 1)); G.setIndex(new THREE.BufferAttribute(D.idx, 1));
    G.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.1);
    const id = order.length + 1, live = /^(heart|artery|vein)$/.test(k) ? new THREE.Vector4(HEART.x, HEART.y, HEART.z, 1) : k === 'lung' || k === 'bronch' ? new THREE.Vector4(0, 1.306, 0.08, 1) : new THREE.Vector4(0, 0, 0, 0), glass = k === 'lung' || k === 'eyeg';
    const mt = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, side: glass ? THREE.FrontSide : THREE.DoubleSide, transparent: glass, depthWrite: !glass,
      uniforms: { ...shared, uState: { value: state }, uGeo: { value: gt }, uFile: { value: id }, uCut: { value: 2 }, uDir: { value: 1 }, uScan: { value: 0 }, uGlass: { value: glass ? 1 : 0 }, uClear: { value: k === 'eyeg' ? 0.04 : 0.2 }, uBeat: { value: 0 }, uBreath: { value: 0 }, uOrg: { value: live } } });
    const mesh = new THREE.Mesh(G, mt); mesh.visible = false; mesh.renderOrder = glass ? 3 : 1; mesh.frustumCulled = false; scene.add(mesh);
    const o = F[k] = { k, id, mesh, mt, st, state, parts: D.parts, groups, on: false, tris: D.idx.length / 3 }; order.push(o);
    if (k === 'skin') {   // сүнсэн бие: арьсны тойм гэрэл болж харагдана
      const gs = new Uint8Array(st); D.parts.forEach((p, i) => { if (/gingiva|eyebrow|lip/i.test(p.name)) gs[i * 4] = 0; });
      ghost = new THREE.Mesh(G, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: GFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uState: { value: tex(gs, 1, THREE.UnsignedByteType) }, uGeo: { value: gt }, uK: { value: 0 }, uShorts: { value: D.parts.findIndex(p => p.name === 'Shorts') }, uBeat: { value: 0 }, uBreath: { value: 0 }, uOrg: { value: new THREE.Vector4() } } }));
      ghost.visible = false; ghost.renderOrder = 5; ghost.frustumCulled = false; scene.add(ghost);
    }
    return o;
  }
  // ── файл татах: файл бүр хэрэгтэй үедээ нэг л удаа, бүтэлгүйтвэл дараагийн удаад шинээр ──
  const waits = {}, part = {}; let got = 0, asked = 0, live = 0;   // part: ил татаж буй файлын хэдэн хувь нь ирснийг
  const tell = () => { if (onProgress) onProgress(asked ? (got + Object.values(part).reduce((a, b) => a + b, 0)) / asked : 1); };
  async function grab(k) {
    const c = new AbortController(); let t = 0;
    const alive = () => { clearTimeout(t); t = setTimeout(() => c.abort(), 25000); };   // 25 секунд нэг ч байт ирэхгүй бол орхино
    try {
      alive(); const r = await fetch(`bie/${k}.bin?v=${VER}`, { signal: c.signal }); if (!r.ok) throw new Error(`${k} ${r.status}`);
      if (!r.body || !r.body.getReader) { clearTimeout(t); return new Uint8Array(await r.arrayBuffer()); }
      const all = +r.headers.get('content-length') || 0, rd = r.body.getReader(), bits = []; let n = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); bits.push(value); n += value.length; if (k in part && all) { part[k] = Math.min(1, n / all); tell(); } }
      const u = new Uint8Array(n); let o = 0; for (const b of bits) { u.set(b, o); o += b.length; } return u;
    } finally { clearTimeout(t); }
  }
  function load(k, quiet) {   // quiet: урьдчилж татаж байгаа нь дээрх зурвас дээр харагдахгүй
    if (waits[k]) return waits[k];
    if (!quiet) { if (got >= asked) got = asked = 0; asked++; part[k] = 0; tell(); }
    live++; const end = ok => { live--; if (k in part) { delete part[k]; if (ok) got++; else asked--; tell(); } };
    return (waits[k] = grab(k).then(gunzip).then(u => { const o = build(k, decode(u)); end(true); return o; }).catch(e => { delete waits[k]; end(false); throw e; }));
  }
  const loadAll = async list => { for (let i = 0; i < list.length; i += 2) await Promise.all(list.slice(i, i + 2).map(k => load(k, true).catch(() => null))); };

  // ── давхаргуудыг асаах, унтраах: толгойноос хөл хүртэл скан ──
  let sweep = null;
  const settle = o => { o.mesh.visible = o.on; o.mt.uniforms.uScan.value = 0; };
  function finish() { if (!sweep) return; sweep.ch.forEach(settle); sweep = null; scan.visible = false; }
  function show(keys, instant, only) {
    const want = new Set(keys), ch = []; finish(); mask = only || null; paint();
    for (const o of order) { const on = want.has(o.k); if (on !== o.on) { o.on = on; ch.push(o); } }
    ghostTo = want.has('skin') ? 0 : 1; if (!ch.length) return;
    if (dpr > 1) probe = { n: 0, t: 0 };   // шинэ давхарга хүнд байж болзошгүй тул хурдыг дахин хэмжинэ
    if (instant || reduced) { ch.forEach(settle); ghostK = ghostTo; return; }
    for (const o of ch) { o.mesh.visible = true; o.mt.uniforms.uDir.value = o.on ? 1 : -1; o.mt.uniforms.uScan.value = 1; o.mt.uniforms.uCut.value = 1.85; }
    sweep = { ch, t: 0 }; scan.visible = true;
  }

  // ── төлөв: сонгох, ганцаарчлах, нуух ──
  let sel = [], iso = null, mask = null; const hidden = new Set();
  function paint() {
    for (const o of order) {
      const s = o.st, only = mask && mask[o.k];
      for (const g of o.groups.values()) { const inSel = sel.includes(g), v = hidden.has(`${o.k}|${g.n}`) || (iso && !iso.includes(g)) ? 0 : 255; for (const i of g.ids) { s[i * 4] = only && !only(o.parts[i]) ? 0 : v; s[i * 4 + 1] = inSel ? 255 : 0; s[i * 4 + 2] = inSel && sel.good ? 255 : 0; } }
      o.state.needsUpdate = true;
    }
    dimTo = sel.length ? 1 : 0;
  }
  const select = (gs, good) => { sel = gs ? [].concat(gs) : []; sel.good = !!good; paint(); };

  // ── камер ──
  let fly = null; const box = new THREE.Box3();
  function view(center, dist, dir, ms = 900) {
    const d = dir ? new THREE.Vector3(...dir).normalize() : camera.position.clone().sub(controls.target).normalize(), t = new THREE.Vector3(...center);
    controls.autoRotate = false;
    fly = { a: { t: controls.target.clone(), s: new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)) }, b: { t, s: new THREE.Spherical().setFromVector3(d.multiplyScalar(dist)) }, t: 0, ms: reduced ? 1 : ms };
    let dt = fly.b.s.theta - fly.a.s.theta; while (dt > Math.PI) dt -= 2 * Math.PI; while (dt < -Math.PI) dt += 2 * Math.PI; fly.b.s.theta = fly.a.s.theta + dt;
  }
  const fit = (h, w) => { const t = Math.tan(camera.fov * Math.PI / 360); return Math.max(h / 2 / t, w / 2 / t / camera.aspect); };
  function focus(gs, ms) {
    gs = [].concat(gs); box.makeEmpty(); for (const g of gs) { box.expandByPoint(new THREE.Vector3(...g.lo)); box.expandByPoint(new THREE.Vector3(...g.hi)); }
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), cam = camera.position.clone().sub(controls.target).setY(0).normalize(); let dir = null;
    if (gs.length === 1) { const out = new THREE.Vector3(c.x * 5, 0, c.z - 0.06 > -0.012 ? 1 : -1).normalize(); if (out.dot(cam) < 0.35) dir = [out.x, 0.1, out.z]; }   // ард байгаа хэсгийг араас нь харна
    view(c.toArray(), Math.min(4.6, Math.max(0.34, fit(s.y * 1.9, Math.hypot(s.x, s.z) * 1.9) + Math.max(s.x, s.z) / 2)), dir, ms);
  }

  // ── дарж таних: хурууны орчим 21×21 цэгийг тусад нь зурж, хамгийн ойрыг авна ──
  const PK = 21, target = (w, h) => new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), rt = target(PK, PK), px = new Uint8Array(PK * PK * 4), dom = renderer.domElement;
  // Өнгөний оронд хэсгийн дугаарыг зурна: [файл, дугаарын доод байт, дээд байт]
  function idPass(t, buf) {
    const extra = [ghost, ring, scan].filter(Boolean), vis = extra.map(o => o.visible), bg = scene.background, tm = order.map(o => o.mt.transparent);
    extra.forEach(o => { o.visible = false; }); scene.background = null; shared.uPick.value = 1; order.forEach(o => { o.mt.transparent = false; });
    renderer.setRenderTarget(t); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(t, 0, 0, t.width, t.height, buf); renderer.setRenderTarget(null);
    shared.uPick.value = 0; scene.background = bg; order.forEach((o, i) => { o.mt.transparent = tm[i]; }); extra.forEach((o, i) => { o.visible = vis[i]; });
  }
  const groupAt = (f, id) => { const o = order[f - 1], p = o && o.parts[id]; return p ? { g: o.groups.get(p.g.n), part: p } : null; };
  function pick(cx, cy) {
    const r = dom.getBoundingClientRect(); camera.setViewOffset(r.width, r.height, cx - r.left - PK / 2, cy - r.top - PK / 2, PK, PK); idPass(rt, px); camera.clearViewOffset();
    let best = null, bd = 1e9;
    for (let j = 0; j < PK; j++) for (let i = 0; i < PK; i++) { const q = (j * PK + i) * 4; if (!px[q]) continue; const d = (i - 10) ** 2 + (j - 10) ** 2; if (d < bd) { bd = d; best = [px[q], px[q + 1] + px[q + 2] * 256]; } }
    return best && groupAt(...best);
  }
  // Дэлгэц дээр яг одоо харагдаж буй бүлгүүд: Map(бүлэг → { n: цэгийн тоо, x, y: дарж болох цэг })
  function seen() {
    const r = dom.getBoundingClientRect(), w = Math.max(1, Math.round(r.width / 2)), h = Math.max(1, Math.round(r.height / 2)), t = target(w, h), b = new Uint8Array(w * h * 4), m = new Map(), at = (i, j) => { const q = (j * w + i) * 4; return b[q] ? b[q] * 65536 + b[q + 1] + b[q + 2] * 256 : 0; }; idPass(t, b); t.dispose();
    for (let j = 3; j < h - 3; j++) for (let i = 3; i < w - 3; i++) {
      const v = at(i, j); if (!v) continue; const e = groupAt(Math.floor(v / 65536), v % 65536); if (!e) continue; let s = m.get(e.g); if (!s) m.set(e.g, s = { n: 0, k: -1, x: 0, y: 0 }); s.n++;
      if (s.k < 8) { let k = 0; for (const [a, c] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]) if (at(i + a, j + c) === v) k++; if (k > s.k) Object.assign(s, { k, x: r.left + (i + 0.5) * r.width / w, y: r.bottom - (j + 0.5) * r.height / h }); }
    }
    return m;
  }
  let down = null, tapCb = null, touchCb = null; dom.style.touchAction = 'none';
  dom.addEventListener('pointerdown', e => { controls.autoRotate = false; fly = null; down = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; if (touchCb) { touchCb(); touchCb = null; } });
  dom.addEventListener('pointerup', e => { if (!down || !e.isPrimary || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 9 || performance.now() - down[2] > 600) return; down = null; if (tapCb) tapCb(pick(e.clientX, e.clientY), e.clientX, e.clientY); });
  dom.addEventListener('wheel', () => { controls.autoRotate = false; fly = null; }, { passive: true });

  const resize = () => { const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(el); resize();
  const beatAt = t => { const q = t % 0.86; return Math.exp(-((q - 0.12) ** 2) / 0.0022) + 0.55 * Math.exp(-((q - 0.33) ** 2) / 0.0035); };
  let last = 0, T = 0, probe = { n: 0, t: 0 }, beatCb = null, bn = -1, raf = 0;
  const loop = now => {
    raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; }
    if (probe && last && now - last > 400) probe.n = 0;   // цонх солиод буцаж ирсэн: энэ завсрыг удаан гэж бүү тооц
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; T += dt; shared.uT.value = T;
    if (probe && !live && !sweep) {   // удаан төхөөрөмжид нарийвчлалыг бууруулна
      probe.n++; if (probe.n === 10) probe.t = now;
      else if (probe.n > 10 && now - probe.t > 1500) { const fps = (probe.n - 10) * 1000 / (now - probe.t); if (fps < 27 && dpr > 1) { dpr = Math.max(1, dpr * 0.7); renderer.setPixelRatio(dpr); resize(); probe = { n: 0, t: 0 }; } else probe = null; }
    }
    if (sweep) {
      sweep.t += dt / 1.25; const e = Math.min(1, sweep.t), y = 1.82 - (e < 0.5 ? 2 * e * e : 1 - 2 * (1 - e) ** 2) * 1.94;
      for (const o of sweep.ch) o.mt.uniforms.uCut.value = y; scan.position.y = y; scan.material.uniforms.k.value = Math.min(1, e * 8, (1 - e) * 8); if (e >= 1) finish();
    }
    if (ghost) { ghostK += (ghostTo - ghostK) * Math.min(1, dt * 3.5); ghost.visible = ghostK > 0.02; ghost.material.uniforms.uK.value = ghostK; }
    shared.uDim.value += (dimTo - shared.uDim.value) * Math.min(1, dt * 8);
    if (!reduced) {
      const b = beatAt(T), br = Math.sin(T * 1.55); for (const o of order) { if (o.k === 'heart' || o.k === 'artery' || o.k === 'vein') o.mt.uniforms.uBeat.value = b; else if (o.k === 'lung' || o.k === 'bronch') o.mt.uniforms.uBreath.value = br; }
      const q = Math.floor(T / 0.86); if (q !== bn) { bn = q; if (beatCb && F.heart && F.heart.mesh.visible) beatCb(); }
    }
    if (fly) {
      fly.t = Math.min(1, fly.t + dt * 1000 / fly.ms); const e = 1 - (1 - fly.t) ** 3, L = THREE.MathUtils.lerp, s = new THREE.Spherical(L(fly.a.s.radius, fly.b.s.radius, e), L(fly.a.s.phi, fly.b.s.phi, e), L(fly.a.s.theta, fly.b.s.theta, e));
      controls.target.lerpVectors(fly.a.t, fly.b.t, e); camera.position.setFromSpherical(s).add(controls.target); if (fly.t >= 1) fly = null;
    }
    controls.update(); renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  const api = {
    THREE, renderer, scene, camera, controls, F, order, load, loadAll, hold: 0, show, select, focus, view, fit, pick, seen, paint,
    onTap(f) { tapCb = f; }, tapCenter() { const r = dom.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (tapCb) tapCb(pick(x, y), x, y); }, onTouch(f) { touchCb = f; }, onBeat(f) { beatCb = f; },
    isolate(gs) { iso = gs ? [].concat(gs) : null; paint(); }, get isolated() { return iso; },
    hide(g) { hidden.add(`${g.k}|${g.n}`); paint(); }, unhide() { hidden.clear(); paint(); }, get hiddenCount() { return hidden.size; },
    get selection() { return sel; }, get busy() { return !!(sweep || fly || api.hold); }, get dpr() { return dpr; },
    stats: () => ({ files: order.length, tris: order.reduce((s, o) => s + o.tris, 0), calls: renderer.info.render.calls, drawn: renderer.info.render.triangles }),
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); },
  };
  return api;
}
function backdrop() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = g.createRadialGradient(256, 200, 20, 256, 256, 400);
  r.addColorStop(0, '#24386f'); r.addColorStop(0.45, '#131f49'); r.addColorStop(1, '#070c22'); g.fillStyle = r; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
