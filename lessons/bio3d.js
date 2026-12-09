// Биологийн хичээлүүдийн 3D загварууд — энгийн хэлбэрээр угсарсан хүүхэлдэйн хэв маяг.
// Бүгд (0,0,0) дээр зогсож, ~0.8 өндөртэй, +z (камер) руу харна. userData-д хөдөлгөөнт хэсэг (толгой, цэцэг, загас, нахиа, дөл).
// 12-09: нарийвчлал нэмэв — гөлгөр бөмбөрцөг, нүдний гялбаа, дотор чих, сахал, наранцэцгийн үрийн алтан спираль,
// давхар дэлбээ, навчны судал, загасны сэрвээ ба аквариумын хайрга, зургаан талт талст, мөөгний хавтас г.м.
// Хэмжээ, байрлал, userData өмнөхтэйгөө ижил — хичээлүүдийн код өөрчлөгдөхгүй.
import { THREE, canvasTexture } from './kit.js';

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

export function rabbit() {
  const g = new THREE.Group();
  const fur = tex('fur', '#ece7df', '#cfc6b8', '#fbf9f5', { roughness: 0.95 });
  const belly = tex('fur', '#f8f5f0', '#e6dfd4', '#ffffff', { roughness: 0.95 });
  const pink = std(0xff9fb2, { roughness: 0.7 }), nose = std(0xff7f9a, { roughness: 0.35 });
  g.add(ball(0.25, fur, 0, 0.25, -0.04, 1, 0.92, 1.15));                                        // их бие (суугаа)
  g.add(ball(0.16, belly, 0, 0.23, 0.12, 0.9, 0.9, 0.72));                                       // цайвар цээж
  for (const s of [-1, 1]) {
    g.add(ball(0.13, fur, s * 0.16, 0.14, -0.1, 0.55, 0.85, 1.05));                              // арын гуя
    g.add(ball(0.06, fur, s * 0.15, 0.03, 0.04, 0.85, 0.45, 1.9));                               // арын том хөл
    g.add(mesh(new THREE.CapsuleGeometry(0.046, 0.05, 6, 14), fur, s * 0.08, 0.085, 0.19));      // урд хөл (богино, бүдүүн — цээжнээс ургана)
    g.add(ball(0.05, belly, s * 0.08, 0.026, 0.23, 1, 0.55, 1.3));                               // сарвуу
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.28, -0.33); g.add(tail);                // сэвсгэр сүүл
  for (const [x, y, z, r] of [[0, 0, 0, 0.06], [0.035, 0.02, -0.01, 0.045], [-0.035, 0.015, -0.01, 0.045], [0, 0.045, -0.005, 0.045], [0.02, -0.035, -0.005, 0.042], [-0.02, -0.03, 0, 0.042], [0, 0, -0.04, 0.045]]) tail.add(ball(r, belly, x, y, z));
  const head = new THREE.Group(); head.position.set(0, 0.5, 0.2); g.add(head);
  head.add(ball(0.165, fur, 0, 0, 0, 1.08, 0.98, 1));
  for (const s of [-1, 1]) {
    // чих: хавтгай, дотор нь ягаан; баруун чихний үзүүр гадагш нугарсан (урдаас харагдана)
    const ear = new THREE.Group(); ear.position.set(s * 0.07, 0.15, -0.04); ear.rotation.z = -s * 0.18; head.add(ear);
    const low = mesh(new THREE.CapsuleGeometry(0.045, 0.14, 8, 16), fur, 0, 0.09, 0); low.scale.set(1.15, 1, 0.55); ear.add(low);
    ear.add(ball(0.03, pink, 0, 0.09, 0.022, 1.1, 3.0, 0.3));
    const tip = new THREE.Group(); tip.position.set(0, 0.18, 0); if (s > 0) tip.rotation.set(0.25, 0, -0.85); ear.add(tip);
    const up = mesh(new THREE.CapsuleGeometry(0.043, 0.09, 8, 16), fur, 0, 0.06, 0); up.scale.set(1.12, 1, 0.55); tip.add(up);
    tip.add(ball(0.028, pink, 0, 0.055, 0.021, 1.1, 2.2, 0.3));
    // нүд: бор солонгон бүрхэвч, хар хүүхэн хараа, гялбаа
    const ex = s * 0.072, ey = 0.045, ez = 0.135;
    head.add(ball(0.031, std(0x3a2316, { roughness: 0.3 }), ex, ey, ez));
    head.add(ball(0.019, black(), ex, ey, ez + 0.016));
    head.add(ball(0.009, shine(), ex + 0.01, ey + 0.012, ez + 0.027));
    head.add(ball(0.034, std(0xffc2cf, { roughness: 0.9 }), s * 0.1, -0.03, 0.12, 1, 0.65, 0.5));   // хацар
    head.add(ball(0.042, belly, s * 0.03, -0.04, 0.148, 1, 0.82, 0.8));                          // хоншоорын хөвсгөр
    for (const k of [-1, 0, 1]) {                                                                 // сахал
      const w = mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.16, 4), std(0xffffff, { roughness: 0.4 }), s * 0.11, -0.035 + k * 0.012, 0.15);
      w.rotation.z = Math.PI / 2 + s * k * 0.15; head.add(w);
    }
  }
  head.add(ball(0.022, nose, 0, -0.008, 0.18, 1.25, 0.85, 0.8));                                 // хамар
  const mouthMat = std(0x7a4a4a);
  head.add(mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.028, 5), mouthMat, 0, -0.035, 0.184));   // ам («Y»)
  for (const s of [-1, 1]) { const m2 = mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.022, 5), mouthMat, s * 0.009, -0.054, 0.18); m2.rotation.z = s * 0.9; head.add(m2); }
  g.userData.head = head;
  return g;
}

export function sunflower() {
  const g = new THREE.Group(), pot = std(0xc8673a, { roughness: 0.75 });
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.2, 32), pot, 0, 0.1, 0));
  const rim = mesh(new THREE.TorusGeometry(0.162, 0.02, 10, 40), pot, 0, 0.2, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), std(0x4a2f1c, { roughness: 1 }), 0, 0.2, 0));
  const green = std(0x3fae5a), vein = std(0x2e8a45);
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.5, 12), green, 0, 0.45, 0));
  for (const [s, y] of [[-1, 0.36], [1, 0.5]]) {
    const leaf = new THREE.Group(); leaf.position.set(s * 0.1, y, 0); leaf.rotation.z = s * 0.35; g.add(leaf);
    leaf.add(ball(0.1, green, 0, 0, 0, 1.6, 0.18, 0.8));
    const mid = mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.3, 6), vein, 0, 0.018, 0); mid.rotation.z = Math.PI / 2; leaf.add(mid);
  }
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.02); g.add(head);
  // үрнүүд алтан өнцгөөр (137,5°) спираль үүсгэнэ — жинхэнэ наранцэцэг шиг
  const seeds = canvasTexture(256, 256, (c, w, hh) => {
    c.fillStyle = '#3a2410'; c.fillRect(0, 0, w, hh);
    for (let i = 0; i < 520; i++) {
      const a = i * 2.39996, r = Math.sqrt(i / 520) * (w / 2 - 6);
      c.fillStyle = i % 3 ? '#6b4423' : '#2a180a';
      c.beginPath(); c.arc(w / 2 + Math.cos(a) * r, hh / 2 + Math.sin(a) * r, 3.4, 0, Math.PI * 2); c.fill();
    }
  });
  seeds.wrapS = seeds.wrapT = THREE.ClampToEdgeWrapping;
  const discSide = std(0x5a3a1a, { roughness: 0.9 });
  const disc = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 40), [discSide, std(0xffffff, { map: seeds, roughness: 0.95 }), discSide]);
  disc.rotation.x = Math.PI / 2; head.add(disc);
  const petal = std(0xffc83d, { roughness: 0.6 }), petal2 = std(0xffa91e, { roughness: 0.6 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, p = ball(1, petal, Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.005, 0.035, 0.085, 0.012); p.rotation.z = a - Math.PI / 2; head.add(p);
    const b = a + Math.PI / 14, q = ball(1, petal2, Math.cos(b) * 0.13, Math.sin(b) * 0.13, 0.004, 0.03, 0.07, 0.01); q.rotation.z = b - Math.PI / 2; head.add(q);
  }
  head.rotation.x = -0.15;
  g.userData.head = head;
  return g;
}

export function fish(bowl = true) {
  const g = new THREE.Group(), f = new THREE.Group();
  const orange = tex('scale', '#ff8a1f', '#d9650c', '#ffad55', { roughness: 0.35 }, [4, 2]), white = std(0xfff3e6, { roughness: 0.4 });
  f.add(ball(0.1, orange, 0, 0, 0, 1.4, 0.8, 0.55));
  f.add(ball(0.06, white, 0.02, -0.036, 0, 1.6, 0.45, 0.5));                     // цайвар гэдэс
  f.add(ball(1, white, -0.035, 0, 0, 0.012, 0.079, 0.056));                       // цагаан судал
  const tail = mesh(new THREE.ConeGeometry(0.075, 0.12, 24), orange, -0.17, 0, 0); tail.rotation.z = Math.PI / 2; tail.scale.z = 0.3; f.add(tail);
  f.add(ball(0.04, orange, 0, 0.08, 0, 1.2, 0.6, 0.2));                          // нурууны сэрвээ
  for (const s of [-1, 1]) {
    const pf = ball(0.03, orange, 0.03, -0.03, s * 0.052, 1.3, 0.4, 0.25); pf.rotation.y = s * 0.5; f.add(pf);   // хажуугийн сэрвээ
    eye(f, 0.016, 0.09, 0.025, s * 0.045, [0.35, 0.35, s * 0.75]);
  }
  if (bowl) {
    f.position.set(0, 0.32, 0); f.rotation.y = -0.5;
    g.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.04, 32), std(0x2a3150), 0, 0.02, 0));
    const pebbles = [0xd9c9a8, 0x9aa3ad, 0xc77d4f, 0xe8e2d4];
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.03 + (i % 4) * 0.035; g.add(ball(0.022, std(pebbles[i % 4], { roughness: 0.8 }), Math.cos(a) * r, 0.055, Math.sin(a) * r, 1, 0.6, 1)); }
    const weed = std(0x2e9a52, { roughness: 0.6 });
    for (const [x, z, h] of [[-0.12, -0.06, 0.22], [-0.09, -0.1, 0.16], [0.11, -0.08, 0.19]]) g.add(ball(0.02, weed, x, 0.06 + h / 2, z, 0.8, h / 0.04, 0.5));
    for (const [x, y, z, r] of [[0.06, 0.45, 0.02, 0.012], [0.08, 0.5, 0.0, 0.009], [0.05, 0.54, 0.03, 0.007]]) g.add(ball(r, std(0xeaf6ff, { transparent: true, opacity: 0.6, roughness: 0.05 }), x, y, z));
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.235, 40), std(0x8fd0ff, { transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.48; g.add(water);
    g.add(ball(0.3, std(0x66b8ff, { transparent: true, opacity: 0.28, depthWrite: false }), 0, 0.31, 0, 1, 0.92, 1));
    g.add(ball(0.33, std(0xe8f6ff, { transparent: true, opacity: 0.16, roughness: 0.04, depthWrite: false }), 0, 0.33, 0));
  } else { f.scale.setScalar(1.8); f.position.set(0, 0.3, 0); f.rotation.y = -Math.PI / 2; }
  g.add(f); g.userData.fish = f;
  return g;
}

export function seed() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 40), std(0xf2f4f7, { roughness: 1 }), 0, 0.02, 0));
  const bean = ball(0.09, std(0x8a5a33, { roughness: 0.4 }), 0, 0.1, 0, 1.45, 0.8, 1); bean.rotation.z = 0.3; g.add(bean);
  g.add(ball(0.018, std(0xf7efe2), 0.03, 0.15, 0.06));
  const sprout = new THREE.Group(), green = std(0x5cc46a);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, 0.14, 0), new THREE.Vector3(0.06, 0.28, 0.02), new THREE.Vector3(0.03, 0.42, 0)]);
  sprout.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.014, 8), green));
  for (const s of [-1, 1]) { const l = ball(0.06, green, 0.03 + s * 0.05, 0.44, 0, 1, 0.3, 0.6); l.rotation.z = -s * 0.5; sprout.add(l); }
  const root = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, 0.08, 0), new THREE.Vector3(-0.14, 0.05, 0.04), new THREE.Vector3(-0.22, 0.045, 0.02)]);
  sprout.add(new THREE.Mesh(new THREE.TubeGeometry(root, 12, 0.008, 6), std(0xf5f0e6)));
  sprout.scale.setScalar(0.001); g.add(sprout);
  g.userData.sprout = sprout;
  return g;
}

export function stone() {
  const lump = (r, k1, k2, flat) => {
    const geo = new THREE.DodecahedronGeometry(r, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + 0.08 * Math.sin(p.getX(i) * k1 + p.getZ(i) * k2); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * flat, p.getZ(i) * k); }
    geo.computeVertexNormals();
    return geo;
  };
  const g = new THREE.Group(), mat = std(0x8a8f99, { roughness: 0.95, flatShading: true });
  g.add(mesh(lump(0.22, 13, 7, 0.7), mat, 0, 0.15, 0));
  g.add(mesh(lump(0.07, 17, 5, 0.6), std(0x9aa0a8, { roughness: 0.95, flatShading: true }), 0.26, 0.04, 0.1));   // жижиг хайрга
  g.add(mesh(lump(0.05, 11, 9, 0.6), std(0x7d838c, { roughness: 0.95, flatShading: true }), -0.24, 0.03, 0.12));
  return g;
}

export function candle() {
  const g = new THREE.Group(), wax = std(0xfff4dc, { roughness: 0.65 });
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 32), std(0xb8c2cc, { metalness: 0.7, roughness: 0.25 }), 0, 0.015, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.36, 28), wax, 0, 0.21, 0));
  g.add(ball(0.02, wax, 0.072, 0.34, 0.025, 0.6, 1.7, 0.6));                     // лааны дусал
  g.add(ball(0.016, wax, -0.06, 0.3, 0.045, 0.6, 2, 0.6));
  g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 6), black(), 0, 0.41, 0));
  const flame = new THREE.Group(); flame.position.set(0, 0.47, 0);
  flame.add(ball(0.045, new THREE.MeshBasicMaterial({ color: 0xffa733, transparent: true, opacity: 0.85 }), 0, 0, 0, 1, 1.9, 1));
  flame.add(ball(0.022, new THREE.MeshBasicMaterial({ color: 0xfff3b0 }), 0, -0.02, 0, 1, 1.6, 1));
  const light = new THREE.PointLight(0xffa040, 0.9, 1.6, 1.5); flame.add(light);
  g.add(flame); g.userData.flame = flame;
  return g;
}

export function robot() {
  const g = new THREE.Group(), blue = std(0x5a7bd8, { metalness: 0.5, roughness: 0.3 }), grey = std(0xb8c2cc, { metalness: 0.7, roughness: 0.25 });
  g.add(mesh(new THREE.BoxGeometry(0.26, 0.26, 0.18), blue, 0, 0.3, 0));
  g.add(mesh(new THREE.BoxGeometry(0.2, 0.16, 0.16), grey, 0, 0.53, 0));
  g.add(mesh(new THREE.PlaneGeometry(0.16, 0.1), std(0x10183a, { roughness: 0.2 }), 0, 0.53, 0.081));   // нүүрний дэлгэц
  g.add(mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), grey, 0, 0.44, 0));                               // хүзүү
  for (const [x, c] of [[-0.05, 0xff5a5a], [0, 0x5dff9b], [0.05, 0xffe14d]]) g.add(ball(0.016, std(c, { emissive: c, emissiveIntensity: 0.5 }), x, 0.34, 0.092));   // цээжний товч
  for (const s of [-1, 1]) {
    g.add(ball(0.025, new THREE.MeshBasicMaterial({ color: 0xffe14d }), s * 0.05, 0.55, 0.085));
    g.add(mesh(new THREE.BoxGeometry(0.07, 0.15, 0.08), grey, s * 0.07, 0.085, 0));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.18, 0.06), blue, s * 0.17, 0.3, 0));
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

export function crystal() {
  // зургаан талт талст: призм + шовх орой (кварц шиг), хоорондоо өнцөг үүсгэн ургасан
  const g = new THREE.Group(), mat = std(0xece6ff, { transparent: true, opacity: 0.86, roughness: 0.06, metalness: 0.1 });
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 32), std(0x2a3150), 0, 0.015, 0));
  g.add(mesh(new THREE.DodecahedronGeometry(0.1, 0), std(0x6b6f7a, { roughness: 0.9, flatShading: true }), 0, 0.05, 0));   // суурь чулуу
  for (const [r, hgt, x, z, rx, rz] of [[0.06, 0.24, 0, 0, 0, 0.05], [0.045, 0.17, 0.08, 0.03, 0.25, -0.45], [0.04, 0.15, -0.08, -0.02, -0.2, 0.5], [0.035, 0.12, 0.02, 0.09, 0.6, -0.1], [0.03, 0.1, -0.03, -0.09, -0.6, 0.2]]) {
    const p = new THREE.Group(); p.position.set(x, 0.06, z); p.rotation.set(rx, 0.3, rz);
    p.add(mesh(new THREE.CylinderGeometry(r, r, hgt, 6), mat, 0, hgt / 2, 0));
    p.add(mesh(new THREE.ConeGeometry(r, r * 1.7, 6), mat, 0, hgt + r * 0.85, 0));
    g.add(p);
  }
  return g;
}

export function mushroom() {
  const g = new THREE.Group(), cream = std(0xf6efdf, { roughness: 0.8 });
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 24), cream, 0, 0.15, 0));
  const skirt = mesh(new THREE.TorusGeometry(0.066, 0.014, 8, 28), cream, 0, 0.22, 0); skirt.rotation.x = Math.PI / 2; g.add(skirt);   // цагираг
  const cap = mesh(new THREE.SphereGeometry(0.22, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd93b3b, { roughness: 0.4 }), 0, 0.28, 0);
  cap.scale.y = 0.75; g.add(cap);
  const gillTex = canvasTexture(256, 256, (c, w, hh) => {
    c.fillStyle = '#efe2c8'; c.fillRect(0, 0, w, hh);
    c.strokeStyle = 'rgba(120,90,60,.45)'; c.lineWidth = 1.5;
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 18, hh / 2 + Math.sin(a) * 18); c.lineTo(w / 2 + Math.cos(a) * w / 2, hh / 2 + Math.sin(a) * hh / 2); c.stroke(); }
  });
  gillTex.wrapS = gillTex.wrapT = THREE.ClampToEdgeWrapping;
  const gills = mesh(new THREE.CircleGeometry(0.215, 48), std(0xffffff, { map: gillTex, roughness: 0.9 }), 0, 0.279, 0); gills.rotation.x = Math.PI / 2; g.add(gills);   // хавтас (доод тал)
  for (const [a, b] of [[0.3, 0.5], [1.5, 0.9], [2.6, 0.6], [3.7, 1.0], [4.9, 0.55], [5.8, 1.1], [0.9, 1.25], [2.1, 1.2], [4.2, 1.25]]) {
    g.add(ball(0.025, std(0xffffff, { roughness: 0.7 }), Math.cos(a) * 0.2 * Math.sin(b), 0.28 + 0.165 * Math.cos(b), Math.sin(a) * 0.2 * Math.sin(b), 1, 0.5, 1));
  }
  return g;
}

export function ladybug() {
  const g = new THREE.Group(), red = std(0xd93b3b, { roughness: 0.22 });
  const body = mesh(new THREE.SphereGeometry(0.2, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 0.04, 0); body.scale.set(1, 0.8, 1.2); g.add(body);
  g.add(mesh(new THREE.BoxGeometry(0.006, 0.16, 0.44), black(), 0, 0.12, 0));
  // толбо нурууны гадаргуу дээр (бөмбөгөр: төв 0.04, радиус 0.2 × (1, 0.8, 1.2))
  for (const [x, z] of [[-0.09, 0.08], [0.09, 0.08], [-0.1, -0.08], [0.1, -0.08], [0, -0.17]]) {
    const y = 0.04 + 0.16 * Math.sqrt(Math.max(0, 1 - (x / 0.2) ** 2 - (z / 0.24) ** 2));
    g.add(ball(0.035, black(), x, y, z, 1, 0.4, 1));
  }
  g.add(ball(0.085, black(), 0, 0.06, 0.25, 1, 0.8, 0.8));
  for (const s of [-1, 1]) {
    g.add(ball(0.018, std(0xffffff), s * 0.04, 0.09, 0.31));
    g.add(tubeAlong([[s * 0.025, 0.1, 0.3], [s * 0.05, 0.16, 0.36], [s * 0.08, 0.18, 0.38]], 0.004, black()));   // сахал
    g.add(ball(0.009, black(), s * 0.08, 0.18, 0.38));
    for (const z of [-0.1, 0, 0.1]) { const leg = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), black(), s * 0.2, 0.02, z); leg.rotation.z = s * 1.1; g.add(leg); }
  }
  g.scale.setScalar(1.5);
  return g;
}

export function bird() {
  const g = new THREE.Group(), brown = tex('feather', '#9a6a44', '#6e4a30', '#b07c52', { roughness: 0.8 }), cream = tex('fur', '#eedfc8', '#d9c6a8', '#f8efe0', { roughness: 0.9 }), dark = std(0x6e4a30, { roughness: 0.8 });
  const wingM = tex('feather', '#7a5236', '#553823', '#8c6242', { roughness: 0.8 }, [2, 2]);
  g.add(ball(0.17, brown, 0, 0.3, 0, 1, 0.9, 1.25));
  g.add(ball(0.13, cream, 0, 0.26, 0.08, 0.9, 0.75, 0.9));
  const head = new THREE.Group(); head.position.set(0, 0.47, 0.13); g.add(head);
  head.add(ball(0.11, brown, 0, 0, 0));
  head.add(ball(0.05, std(0xc9572e, { roughness: 0.8 }), 0, -0.05, 0.07, 1.2, 0.8, 0.8));   // улаан хоолой
  const beak = mesh(new THREE.ConeGeometry(0.03, 0.08, 16), std(0xffb347, { roughness: 0.4 }), 0, -0.01, 0.12); beak.rotation.x = Math.PI / 2; head.add(beak);
  for (const s of [-1, 1]) {
    eye(head, 0.018, s * 0.06, 0.03, 0.08, [s * 0.3, 0.35, 0.7]);
    const wing = ball(0.12, wingM, s * 0.15, 0.32, -0.03, 0.35, 0.65, 1.2); g.add(wing);
    g.add(ball(0.06, dark, s * 0.155, 0.28, -0.15, 0.3, 0.45, 0.9));   // далавчны үзүүр
    const leg = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), std(0xffb347), s * 0.05, 0.07, 0.02); g.add(leg);
    for (const a of [-0.5, 0, 0.5]) { const toe = mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 5), std(0xffb347), s * 0.05 + Math.sin(a) * 0.02, 0.005, 0.04 + Math.cos(a) * 0.015); toe.rotation.set(Math.PI / 2, 0, a); g.add(toe); }
  }
  for (const a of [-0.25, 0, 0.25]) { const tail = mesh(new THREE.BoxGeometry(0.05, 0.015, 0.2), brown, Math.sin(a) * 0.05, 0.27, -0.25); tail.rotation.set(-0.4, a, 0); g.add(tail); }
  g.userData.head = head;
  return g;
}

export function frog() {
  const g = new THREE.Group(), green = tex('speck', '#4caf50', '#2f7d34', '#7ccf6a', { roughness: 0.3 }), light = std(0xc8e6a0, { roughness: 0.5 }), spot = std(0x2f7d34, { roughness: 0.4 });
  g.add(ball(0.2, green, 0, 0.16, 0, 1.2, 0.75, 1.1));
  g.add(ball(0.15, light, 0, 0.12, 0.08, 1, 0.55, 0.9));
  for (const [x, z] of [[-0.08, -0.05], [0.1, -0.02], [0.02, -0.12], [-0.13, 0.04]]) g.add(ball(0.03, spot, x, 0.28, z, 1, 0.3, 1));   // толбо
  const mouth = mesh(new THREE.TorusGeometry(0.1, 0.006, 6, 24, Math.PI * 0.7), std(0x1f5a24), 0, 0.2, 0.18); mouth.rotation.z = Math.PI * 1.15; g.add(mouth);   // ам
  for (const s of [-1, 1]) {
    g.add(ball(0.07, green, s * 0.1, 0.3, 0.12));
    g.add(ball(0.05, std(0xffffff, { roughness: 0.3 }), s * 0.1, 0.33, 0.17));
    eye(g, 0.025, s * 0.1, 0.34, 0.215);
    g.add(ball(0.008, std(0x1f5a24), s * 0.03, 0.27, 0.22));                     // хамрын нүх
    g.add(ball(0.09, green, s * 0.2, 0.08, -0.08, 0.7, 0.45, 1.3));
    g.add(ball(0.04, green, s * 0.14, 0.04, 0.2, 0.8, 0.5, 1.4));
    for (const a of [-0.5, 0, 0.5]) g.add(ball(0.014, light, s * 0.14 + Math.sin(a) * 0.035, 0.015, 0.25 + Math.cos(a) * 0.015));   // хурууны дэвсгэр
  }
  return g;
}

export function lizard() {
  const g = new THREE.Group(), skin = tex('scale', '#7c9a3c', '#5a7a2a', '#93b04e', { roughness: 0.55 }, [6, 3]), belly = std(0xc9d98a, { roughness: 0.7 });
  g.add(ball(0.12, skin, 0, 0.09, 0, 0.9, 0.55, 2.2));
  g.add(ball(0.1, belly, 0, 0.065, 0, 0.75, 0.35, 2));
  g.add(ball(0.08, skin, 0, 0.1, 0.3, 1, 0.7, 1.4));
  const tail = mesh(new THREE.ConeGeometry(0.06, 0.5, 18), skin, 0, 0.07, -0.48); tail.rotation.x = -Math.PI / 2; g.add(tail);
  for (const s of [-1, 1]) {
    eye(g, 0.02, s * 0.05, 0.14, 0.38, [s * 0.4, 0.35, 0.6]);
    for (const z of [0.14, -0.16]) {
      const leg = mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.14, 8), skin, s * 0.13, 0.04, z); leg.rotation.z = s * 1.0; g.add(leg);
      for (const a of [-0.6, 0, 0.6]) { const toe = mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.045, 5), skin, s * 0.19 + Math.sin(a) * 0.02 * s, 0.006, z + Math.cos(a) * 0.02); toe.rotation.set(Math.PI / 2, 0, a); g.add(toe); }
    }
  }
  for (let i = 0; i < 6; i++) g.add(ball(0.018, std(0x5a7a2a), 0, 0.15, 0.18 - i * 0.07, 1, 0.6, 1));
  return g;
}
