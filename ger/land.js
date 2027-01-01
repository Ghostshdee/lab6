// Гэр барих 3D · тал нутаг: тэнгэр, газар, уулс, өвс, мал, шувуу, цас, тоос оч.
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, DirectionalLight, DynamicDrawUsage, Fog, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial,
  Points, Quaternion, ShaderMaterial, SphereGeometry, Vector3,
} from 'three';
import { TAU, V, T, bake, ball, box, canvas, cl, cyl, ease, mix, noise, painted, rng, std } from './base.js';

// Улирлын өнгө. g — ойрын газар, h — толгод, m — уул, s — тэнгэр (дээд, доод), t — өвс.
const SEASON = {
  winter: { g: ['#f3f7fc', '#d5e2f0'], h: '#e6eef7', m: ['#8ea3bd', '#f4f8fd'], s: ['#4f97dc', '#f6e3d2'], t: ['#c99a5a', '#eccb86'], n: 420 },
  spring: { g: ['#b5b26a', '#978a4e'], h: '#c3bb7c', m: ['#7f8d98', '#eef3f8'], s: ['#4c9ae0', '#e9f1f4'], t: ['#a3a75a', '#d6d98a'], n: 1100 },
  summer: { g: ['#86b650', '#5f9a3a'], h: '#98bf62', m: ['#6b8ba0', '#dfe9ef'], s: ['#2f86da', '#d6edf8'], t: ['#79b044', '#cfe884'], n: 1700 },
  autumn: { g: ['#cfae55', '#a9843a'], h: '#d6b964', m: ['#84808a', '#e8ebf0'], s: ['#3f8bd4', '#f7e6c8'], t: ['#c79f45', '#f2d88a'], n: 1500 },
};
export const hill = (x, z) => { const r = Math.hypot(x, z), k = ease(cl((r - 13) / 34)); return k * (noise(x * 0.028 + 5, z * 0.028 + 2) * 7 - 2.6) + 0.05 * noise(x * 0.5, z * 0.5) * cl((r - 4) / 5); };

export function land(scene, season, low) {
  const S = SEASON[season] || SEASON.summer, winter = season === 'winter', R0 = rng(21), lin = c => new Color(c);
  // ── Гэрэл ──
  const sunDir = V(-0.5, 0.62, 0.66).normalize(), sun = new DirectionalLight(0xfff0d6, 3.1); sun.position.copy(sunDir).multiplyScalar(30); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 8, far: 56 }); sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  const sky = new HemisphereLight(lin(winter ? '#dcebfb' : '#d3e9fb'), lin(winter ? '#d6deea' : '#b5a878'), 2.0), fill = new DirectionalLight(0xcfe2ff, 0.5); fill.position.set(12, 8, -9); scene.add(sun, sky, fill);
  scene.fog = new Fog(lin(S.s[1]), 42, 290);
  // ── Тэнгэр ──
  const uni = { top: { value: lin(S.s[0]) }, hor: { value: lin(S.s[1]) }, sun: { value: sunDir }, dusk: { value: 0 }, time: { value: 0 } };
  const dome = new Mesh(new SphereGeometry(300, 40, 24), new ShaderMaterial({ side: BackSide, depthWrite: false, fog: false, uniforms: uni, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun;uniform float dusk,time;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.52+n(p*2.03)*.26+n(p*4.1)*.14+n(p*8.3)*.08;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);
 vec3 dt=vec3(.018,.035,.125),dh=vec3(.62,.2,.115);
 vec3 T=mix(top,dt,dusk),H=mix(hor,mix(dh,vec3(.09,.07,.2),smoothstep(.55,1.,dusk)),dusk);
 vec3 c=mix(H,T,pow(smoothstep(0.,mix(.62,.5,dusk),y),.62));
 float s=max(dot(v,sun),0.);c+=vec3(1.,.86,.6)*(smoothstep(.9988,.9996,s)*1.6+pow(s,70.)*.35+pow(s,7.)*.16)*(1.-dusk);
 vec2 q=v.xz/(v.y+.2)*1.5+vec2(time*.012,0.);float f=fb(q),k=smoothstep(.46,.8,f)*smoothstep(.03,.24,v.y);
 vec3 cc=mix(vec3(1.),vec3(.5,.24,.3),dusk);c=mix(c,mix(cc*.86,cc,smoothstep(.5,.85,f)),k*mix(.85,.45,dusk));
 if(dusk>.3&&v.y>.05){vec2 g=vec2(atan(v.z,v.x)*40.,v.y*46.);vec2 id=floor(g);float a=h(id);if(a>.93){vec2 o=fract(g)-.5-.35*(vec2(h(id+3.),h(id+7.))-.5);float tw=.6+.4*sin(time*2.+a*90.);c+=vec3(1.,.95,.85)*smoothstep(.11,.0,length(o))*tw*(dusk-.3)*1.4*(1.-k);}}
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}` })); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  // ── Газар: төвөөсөө сийрэгжсэн тор ──
  const RG = 58, SG = 96, gp = new Float32Array((RG + 1) * (SG + 1) * 3), gc = new Float32Array(gp.length), uv = new Float32Array((RG + 1) * (SG + 1) * 2), idx = [], A = lin(S.g[0]), B = lin(S.g[1]), C = lin(S.h), mud = lin(winter ? '#dfe7ef' : season === 'autumn' ? '#b8955a' : '#a8975c'), q = new Color();
  for (let i = 0, o = 0; i <= RG; i++) { const r = 0.02 + 150 * (i / RG) ** 2.6 + i * 0.13; for (let j = 0; j <= SG; j++, o++) { const a = (j / SG) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, y = hill(x, z); gp.set([x, y, z], o * 3); uv.set([x * 0.16, z * 0.16], o * 2); q.copy(A).lerp(B, noise(x * 0.35 + 9, z * 0.35)).lerp(C, cl((r - 12) / 40) * 0.8); const w = 1 - cl((r - 3.4 - noise(x, z) * 1.6) / 1.5); q.lerp(mud, w * (winter ? 0.55 : 0.6)); gc.set([q.r, q.g, q.b], o * 3); if (i < RG && j < SG) idx.push(o, o + 1, o + SG + 1, o + 1, o + SG + 2, o + SG + 1); } }
  const gg = new BufferGeometry(); gg.setAttribute('position', new BufferAttribute(gp, 3)); gg.setAttribute('color', new BufferAttribute(gc, 3)); gg.setAttribute('uv', new BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
  const grain = canvas(256, 256, (c, W) => { const r = rng(5); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, W); for (let i = 0; i < 2600; i++) { c.globalAlpha = winter ? 0.05 + r() * 0.1 : 0.08 + r() * 0.2; c.fillStyle = r() > 0.42 ? (winter ? '#b9cbe0' : '#6f7a3a') : '#ffffff'; const x = r() * W, y = r() * W; c.fillRect(x, y, winter ? 1 + r() * 5 : 1 + r() * 1.6, winter ? 1 + r() * 1.5 : 2 + r() * 4); } c.globalAlpha = 1; }, [1, 1]);
  const ground = new Mesh(gg, std(0xffffff, { vertexColors: true, roughness: winter ? 0.7 : 0.96, map: grain })); ground.receiveShadow = true; scene.add(ground);
  // ── Уулс: гурван давхар ──
  for (const [r, hh, k, sd] of [[92, 7.5, 0.0, 1], [122, 14, 0.32, 5], [152, 23, 0.55, 9]]) {
    const N = 150, M = 6, p = [], c = [], id = [], base = lin(S.m[0]).lerp(lin(S.h), 0.45 - k * 0.6 > 0 ? 0.45 - k * 0.6 : 0), snow = lin(S.m[1]);
    for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, H = hh * (0.35 + 0.95 * Math.pow(1 - Math.abs(noise(Math.cos(a) * 3.2 + sd, Math.sin(a) * 3.2) * 2 - 1), 1.7)) * (0.7 + 0.5 * noise(Math.cos(a) * 9 + sd, Math.sin(a) * 9)); for (let j = 0; j <= M; j++) { const t = j / M, rr = r + 16 * t + 5 * noise(a * 22, t * 3 + sd), y = -3 + H * Math.pow(t, 0.85) + (j && j < M ? (noise(a * 30 + sd, t * 6) - 0.5) * H * 0.16 : 0); p.push(Math.cos(a) * rr, y, Math.sin(a) * rr); const sn = cl((y - hh * (winter ? 0.25 : 0.68) + 4 * (noise(a * 40, t * 9) - 0.5)) / (hh * 0.2)); q.copy(base).lerp(snow, sn * (season === 'summer' ? 0.55 : 0.9)); c.push(q.r, q.g, q.b); if (i < N && j < M) { const o = i * (M + 1) + j; id.push(o, o + 1, o + M + 1, o + 1, o + M + 2, o + M + 1); } } }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); g.setIndex(id); g.computeVertexNormals(); const m = new Mesh(g, std(0xffffff, { vertexColors: true, roughness: 1, side: DoubleSide })); m.material.fog = true; scene.add(m);
  }
  // ── Өвс: салхинд найгана ──
  const wind = { value: 0 }, sway = mat => { mat.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;transformed.x+=(sin(wind*1.9+ph)*.6+sin(wind*3.7+ph*2.)*.25)*.32*position.y*position.y;'); }; return mat; };
  const blade = []; { const a = lin(S.t[0]), b = lin(S.t[1]), p = [], c = [], n = []; for (let i = 0; i < 9; i++) { const u = (i / 9) * TAU + R0(), r = 0.03 + R0() * 0.07, h = 0.13 + R0() * 0.2, l = 0.04 + R0() * 0.12, w = 0.009 + R0() * 0.007, x = Math.cos(u) * r, z = Math.sin(u) * r, tx = -Math.sin(u) * w, tz = Math.cos(u) * w, mx = x + Math.cos(u) * l * 0.45, mz = z + Math.sin(u) * l * 0.45, ex = x + Math.cos(u) * l, ez = z + Math.sin(u) * l; for (const [v, k] of [[[x - tx, 0, z - tz], 0], [[x + tx, 0, z + tz], 0], [[mx + tx * 0.7, h * 0.6, mz + tz * 0.7], 0.6], [[x - tx, 0, z - tz], 0], [[mx + tx * 0.7, h * 0.6, mz + tz * 0.7], 0.6], [[mx - tx * 0.7, h * 0.6, mz - tz * 0.7], 0.6], [[mx - tx * 0.7, h * 0.6, mz - tz * 0.7], 0.6], [[mx + tx * 0.7, h * 0.6, mz + tz * 0.7], 0.6], [[ex, h, ez], 1]]) { p.push(...v); n.push(0, 1, 0); q.copy(a).lerp(b, k); c.push(q.r, q.g, q.b); } } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); blade.push(g); }
  const N = Math.round(S.n * (low ? 0.6 : 1)), grass = new InstancedMesh(blade[0], sway(std(0xffffff, { vertexColors: true, side: DoubleSide, roughness: 0.9 })), N), m4 = new Matrix4(), qq = new Quaternion(), up = V(0, 1, 0); let k = 0;
  while (k < N) { const a = R0() * TAU, r = 4.3 + 40 * R0() ** 1.7, x = Math.cos(a) * r, z = Math.sin(a) * r; if (noise(x * 0.3 + 3, z * 0.3) < 0.36) continue; const s = (0.7 + R0() * 0.8) * (1 + r * 0.02); m4.compose(V(x, hill(x, z) - 0.02, z), qq.setFromAxisAngle(up, R0() * TAU), V(s, s, s)); grass.setMatrixAt(k++, m4); } grass.receiveShadow = true; scene.add(grass);
  // чулуу
  { const L = []; for (let i = 0; i < 26; i++) { const a = R0() * TAU, r = 5.5 + R0() * 26, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.1 + R0() * 0.3; L.push([T(ball(1, 8), x, hill(x, z) + s * 0.2, z, R0(), R0() * 6, R0(), s * 1.3, s * 0.7, s), ['#9a968c', '#7f7c76', '#b0aa9c'][i % 3]]); } const st = new Mesh(bake(L), painted({ flatShading: true })); st.receiveShadow = true; scene.add(st); }
  // ── Бэлчээрийн мал: хонь, адуу ──
  const sheep = [[T(ball(0.36, 14), 0, 0.52, 0, 0, 0, 0, 0.92, 0.82, 1.35), '#f1ead9'], [T(ball(0.2, 10), 0, 0.72, -0.36), '#f7f1e3'], [T(ball(0.13, 10), 0, 0.5, 0.62, 0.5, 0, 0, 0.8, 0.85, 1.35), '#2b2320'], [T(ball(0.05, 6), -0.12, 0.6, 0.52, 0, 0, 0.6, 1.6, 0.5, 0.8), '#2b2320'], [T(ball(0.05, 6), 0.12, 0.6, 0.52, 0, 0, -0.6, 1.6, 0.5, 0.8), '#2b2320'], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [T(cyl(0.035, 0.03, 0.34, 6), a * 0.16, 0.17, b * 0.27), '#2b2320'])];
  const horse = c => [[T(ball(0.42, 14), 0, 1.08, 0, 0, 0, 0, 0.78, 0.86, 1.6), c], [T(cyl(0.13, 0.23, 0.75, 10), 0, 1.22, 0.78, 1.15), c], [T(ball(0.15, 10), 0, 0.98, 1.2, 0.75, 0, 0, 0.75, 0.8, 1.75), c], [T(box(0.06, 0.62, 0.2), 0, 1.4, 0.68, 1.1), '#241712'], [T(cyl(0.05, 0.02, 0.8, 7), 0, 0.88, -0.74, -0.25), '#241712'], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [T(cyl(0.075, 0.045, 0.86, 7), a * 0.2, 0.42, b * 0.46), c])];
  const herd = (list, n, r0, r1, a0, a1, sc) => { const g = bake(list), im = new InstancedMesh(g, painted(), n); for (let i = 0; i < n; i++) { const a = mix(a0, a1, R0()), r = mix(r0, r1, R0()), x = Math.cos(a) * r, z = Math.sin(a) * r, s = sc * (0.85 + R0() * 0.3); m4.compose(V(x, hill(x, z) - 0.02, z), qq.setFromAxisAngle(up, R0() * TAU), V(s, s, s)); im.setMatrixAt(i, m4); } scene.add(im); return im; };
  herd(sheep, 26, 21, 36, 3.55, 4.55, 1.05); herd(horse('#7a4526'), 5, 26, 40, 4.9, 5.6, 1.05); herd(horse('#3a2a22'), 3, 28, 42, 2.6, 3.3, 1.05); herd(horse('#c79a62'), 3, 26, 40, 5.2, 5.9, 1.05);
  // ── Шувуу ──
  const birds = Array.from({ length: 5 }, (_, i) => { const g = new Group(), w = [1, -1].map(s => { const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0.16, 0, 0, -0.16, s * 0.75, 0.05, -0.05]), 3)); b.computeVertexNormals(); const m = new Mesh(b, new MeshStandardMaterial({ color: 0x2c2a30, side: DoubleSide, roughness: 1 })); g.add(m); return m; }); scene.add(g); return { g, w, i }; });
  // ── Цас ──
  const px = Math.min(2, window.devicePixelRatio || 1); let snow = null;
  if (winter) { const n = low ? 320 : 620, p = new Float32Array(n * 3), f = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([R0() * 26, R0() * 13, R0() * 26], i * 3); f[i] = R0(); } const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('f', new BufferAttribute(f, 1)); snow = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: wind, px: { value: px } }, vertexShader: 'attribute float f;uniform float time,px;varying float a;void main(){vec3 p=position;p.y=mod(p.y-time*(.55+f*.5),13.);p.x=mod(p.x+sin(time*.5+f*40.)*.8+time*.25,26.)-13.;p.z=mod(p.z+cos(time*.4+f*30.)*.6,26.)-13.;vec4 m=modelViewMatrix*vec4(p,1.);a=smoothstep(0.,1.2,p.y)*smoothstep(1.5,5.,-m.z);gl_PointSize=(26.+f*30.)*px/-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.12,r)*.85*a);}' })); snow.frustumCulled = false; scene.add(snow); }
  // ── Тоос, утаа, оч: нэг сан ──
  const MAXP = 360, pp = new Float32Array(MAXP * 3), pc = new Float32Array(MAXP * 4), ps = new Float32Array(MAXP), live = [], pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(pp, 3).setUsage(DynamicDrawUsage)); pg.setAttribute('c', new BufferAttribute(pc, 4).setUsage(DynamicDrawUsage)); pg.setAttribute('s', new BufferAttribute(ps, 1).setUsage(DynamicDrawUsage));
  const scale = { value: px }, mkP = () => new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: scale }, vertexShader: 'attribute vec4 c;attribute float s;uniform float px;varying vec4 k;void main(){k=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=s*px*420./-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec4 k;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(k.rgb,k.a*smoothstep(.5,.0,r));\n#include <colorspace_fragment>\n}' });
  const puffs = new Points(pg, mkP()); puffs.frustumCulled = false; puffs.renderOrder = 8; scene.add(puffs);
  // Гэрэлтэх хүрээ: тооно, зуухны эргэн тойронд
  const halos = []; const halo = (p, size, c) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([p.x, p.y, p.z]), 3)); const u = { px: { value: px }, a: { value: 0 }, s: { value: size }, c: { value: lin(c) } }, m = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: u, vertexShader: 'uniform float px,s;void main(){vec4 m=modelViewMatrix*vec4(position,1.);m.z+=.6;gl_PointSize=min(900.,s*px*620./-m.z);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;uniform float a;void main(){float r=length(gl_PointCoord-.5)*2.;float f=pow(max(0.,1.-r),2.2);gl_FragColor=vec4(c*f*a,1.);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m); halos.push(m); return v => { u.a.value = v; m.visible = v > 0.004; }; };
  const col = new Color(), emit = (p, v, o) => { if (live.length >= MAXP) live.shift(); live.push({ p: p.clone(), v, l: 0, d: o.d, s0: o.s0, s1: o.s1, g: o.g || 0, k: o.k || 0, c: lin(o.c), a: o.a }); };
  const API = {
    sun, sky, dome, wind, halo, view(h) { scale.value = h / 0.65 / 420; },
    dust(p, n = 16, w = 1) { for (let i = 0; i < n; i++) { const a = R0() * TAU, s = (0.5 + R0() * 1.2) * w; emit(V(p.x + Math.cos(a) * 0.2 * w, p.y + 0.05, p.z + Math.sin(a) * 0.2 * w), V(Math.cos(a) * s, 0.25 + R0() * 0.5, Math.sin(a) * s), { d: 0.7 + R0() * 0.5, s0: 0.12, s1: 0.42, k: 2.6, c: winter ? '#ffffff' : '#d9c79a', a: winter ? 0.6 : 0.34 }); } },
    spark(p, n = 18, c = ['#ffd84a', '#ff8a3c', '#ffffff']) { for (let i = 0; i < n; i++) { const a = R0() * TAU, s = 0.6 + R0() * 1.7; emit(p, V(Math.cos(a) * s, 0.9 + R0() * 1.9, Math.sin(a) * s), { d: 0.7 + R0() * 0.5, s0: 0.075, s1: 0.02, g: 4.2, c: c[i % c.length], a: 1 }); } },
    smoke(p, k = 1, c = '#e9e6e4') { emit(V(p.x + (R0() - 0.5) * 0.06, p.y, p.z + (R0() - 0.5) * 0.06), V(0.22 + R0() * 0.12, 0.62 + R0() * 0.2, 0.05), { d: 3 + R0(), s0: 0.16 * k, s1: 1.0 * k, c, a: 0.34 }); },
    dusk(t) { uni.dusk.value = t; sun.intensity = mix(3.1, 0.85, t); sun.color.set('#fff0d6').lerp(col.set('#9db0ff'), t); sky.intensity = mix(2.0, 1.15, t); sky.color.set(winter ? '#dcebfb' : '#d3e9fb').lerp(col.set('#7c88d6'), t); fill.intensity = mix(0.5, 0.35, t); scene.fog.color.set(S.s[1]).lerp(col.set('#4a3a58'), ease(t)); },
    tick(dt, t, still) {
      if (!still) wind.value += dt; uni.time.value = wind.value;
      birds.forEach(b => { const a = wind.value * 0.09 + b.i * 0.13, r = 24 + b.i * 1.6; b.g.position.set(Math.cos(a) * r, 15 + b.i * 0.7 + Math.sin(wind.value * 0.5 + b.i), Math.sin(a) * r - 14); b.g.rotation.y = -a; const f = Math.sin(wind.value * 5 + b.i * 1.7) * 0.45 + 0.1; b.w[0].rotation.z = f; b.w[1].rotation.z = -f; });
      for (let i = live.length - 1; i >= 0; i--) { const q = live[i]; q.l += dt / q.d; if (q.l >= 1) { live.splice(i, 1); continue; } q.v.y -= q.g * dt; if (q.k) q.v.multiplyScalar(Math.exp(-q.k * dt)); q.p.addScaledVector(q.v, dt); }
      for (let i = 0; i < MAXP; i++) { const q = live[i]; if (!q) { ps[i] = 0; pc[i * 4 + 3] = 0; continue; } pp.set([q.p.x, q.p.y, q.p.z], i * 3); pc.set([q.c.r, q.c.g, q.c.b, q.a * Math.min(1, q.l * 8) * (1 - q.l)], i * 4); ps[i] = mix(q.s0, q.s1, q.l); }
      pg.attributes.position.needsUpdate = pg.attributes.c.needsUpdate = pg.attributes.s.needsUpdate = true;
    },
  };
  return API;
}
