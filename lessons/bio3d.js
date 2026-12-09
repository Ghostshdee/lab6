// Биологийн хичээлүүдийн 3D загварууд — энгийн хэлбэрээр угсарсан хүүхэлдэйн хэв маяг.
// Бүгд (0,0,0) дээр зогсож, ~0.8 өндөртэй, +z (камер) руу харна. userData-д хөдөлгөөнт хэсэг (толгой, цэцэг, загас, нахиа, дөл).
import { THREE } from './kit.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 24, 16), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const black = () => std(0x1d2242, { roughness: 0.3 });

export function rabbit() {
  const g = new THREE.Group(), fur = std(0xece7df, { roughness: 0.9 }), pink = std(0xff9fb2);
  g.add(ball(0.26, fur, 0, 0.26, -0.02, 1, 0.9, 1.15));
  const head = new THREE.Group(); head.position.set(0, 0.5, 0.2); g.add(head);
  head.add(ball(0.17, fur, 0, 0, 0));
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.CapsuleGeometry(0.045, 0.24, 6, 12), fur, s * 0.07, 0.27, -0.04); ear.rotation.z = -s * 0.18; head.add(ear);
    head.add(ball(0.026, black(), s * 0.075, 0.05, 0.14));
    g.add(ball(0.07, fur, s * 0.11, 0.04, 0.2, 1, 0.55, 1.4));
  }
  head.add(ball(0.024, pink, 0, -0.01, 0.17));
  g.add(ball(0.075, std(0xffffff, { roughness: 1 }), 0, 0.3, -0.33));
  g.userData.head = head;
  return g;
}

export function sunflower() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.2, 24), std(0xc8673a), 0, 0.1, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24), std(0x4a2f1c, { roughness: 1 }), 0, 0.2, 0));
  const green = std(0x3fae5a);
  g.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.5, 10), green, 0, 0.45, 0));
  for (const [s, y] of [[-1, 0.36], [1, 0.5]]) { const leaf = ball(0.1, green, s * 0.1, y, 0, 1.6, 0.18, 0.8); leaf.rotation.z = s * 0.35; g.add(leaf); }
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.02); g.add(head);
  const disc = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.035, 28), std(0x5a3a1a, { roughness: 0.9 })); disc.rotation.x = Math.PI / 2; head.add(disc);
  const petal = std(0xffc83d);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, p = ball(1, petal, Math.cos(a) * 0.15, Math.sin(a) * 0.15, -0.005, 0.035, 0.085, 0.012); p.rotation.z = a - Math.PI / 2; head.add(p); }
  head.rotation.x = -0.15;
  g.userData.head = head;
  return g;
}

export function fish(bowl = true) {
  const g = new THREE.Group(), f = new THREE.Group();
  const orange = std(0xff8a1f, { roughness: 0.4 });
  f.add(ball(0.1, orange, 0, 0, 0, 1.4, 0.8, 0.55));
  const tail = mesh(new THREE.ConeGeometry(0.075, 0.12, 16), orange, -0.17, 0, 0); tail.rotation.z = Math.PI / 2; f.add(tail);
  const fin = ball(0.04, orange, 0, 0.08, 0, 1.2, 0.6, 0.2); f.add(fin);
  for (const s of [-1, 1]) f.add(ball(0.016, black(), 0.09, 0.025, s * 0.045));
  if (bowl) {
    f.position.set(0, 0.32, 0); f.rotation.y = -0.5;
    g.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.04, 28), std(0x2a3150), 0, 0.02, 0));
    g.add(ball(0.3, std(0x66b8ff, { transparent: true, opacity: 0.32, depthWrite: false }), 0, 0.31, 0, 1, 0.92, 1));
    g.add(ball(0.33, std(0xe8f6ff, { transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false }), 0, 0.33, 0));
  } else { f.scale.setScalar(1.8); f.position.set(0, 0.3, 0); f.rotation.y = -Math.PI / 2; }
  g.add(f); g.userData.fish = f;
  return g;
}

export function seed() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 32), std(0xf2f4f7, { roughness: 1 }), 0, 0.02, 0));
  const bean = ball(0.09, std(0x8a5a33, { roughness: 0.45 }), 0, 0.1, 0, 1.45, 0.8, 1); bean.rotation.z = 0.3; g.add(bean);
  g.add(ball(0.018, std(0xf7efe2), 0.03, 0.15, 0.06));
  const sprout = new THREE.Group(), green = std(0x5cc46a);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, 0.14, 0), new THREE.Vector3(0.06, 0.28, 0.02), new THREE.Vector3(0.03, 0.42, 0)]);
  sprout.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.014, 8), green));
  for (const s of [-1, 1]) { const l = ball(0.06, green, 0.03 + s * 0.05, 0.44, 0, 1, 0.3, 0.6); l.rotation.z = -s * 0.5; sprout.add(l); }
  const root = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, 0.08, 0), new THREE.Vector3(-0.14, 0.05, 0.04), new THREE.Vector3(-0.22, 0.045, 0.02)]);
  sprout.add(new THREE.Mesh(new THREE.TubeGeometry(root, 12, 0.008, 6), std(0xf5f0e6)));
  sprout.scale.setScalar(0.001); g.add(sprout);
  g.userData.sprout = sprout;
  return g;
}

export function stone() {
  const geo = new THREE.DodecahedronGeometry(0.22, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + 0.08 * Math.sin(p.getX(i) * 13 + p.getZ(i) * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const g = new THREE.Group(); g.add(mesh(geo, std(0x8a8f99, { roughness: 0.95, flatShading: true }), 0, 0.15, 0));
  return g;
}

export function candle() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 28), std(0xb8c2cc, { metalness: 0.6, roughness: 0.3 }), 0, 0.015, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.36, 24), std(0xfff4dc, { roughness: 0.7 }), 0, 0.21, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 6), black(), 0, 0.41, 0));
  const flame = new THREE.Group(); flame.position.set(0, 0.47, 0);
  flame.add(ball(0.045, new THREE.MeshBasicMaterial({ color: 0xffa733, transparent: true, opacity: 0.85 }), 0, 0, 0, 1, 1.9, 1));
  flame.add(ball(0.022, new THREE.MeshBasicMaterial({ color: 0xfff3b0 }), 0, -0.02, 0, 1, 1.6, 1));
  const light = new THREE.PointLight(0xffa040, 0.9, 1.6, 1.5); flame.add(light);
  g.add(flame); g.userData.flame = flame;
  return g;
}

export function robot() {
  const g = new THREE.Group(), blue = std(0x5a7bd8, { metalness: 0.5, roughness: 0.35 }), grey = std(0xb8c2cc, { metalness: 0.6, roughness: 0.3 });
  g.add(mesh(new THREE.BoxGeometry(0.26, 0.26, 0.18), blue, 0, 0.3, 0));
  g.add(mesh(new THREE.BoxGeometry(0.2, 0.16, 0.16), grey, 0, 0.53, 0));
  for (const s of [-1, 1]) {
    g.add(ball(0.025, new THREE.MeshBasicMaterial({ color: 0xffe14d }), s * 0.05, 0.55, 0.085));
    g.add(mesh(new THREE.BoxGeometry(0.07, 0.15, 0.08), grey, s * 0.07, 0.085, 0));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.18, 0.06), blue, s * 0.17, 0.3, 0));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6), grey, 0, 0.66, 0));
  g.add(ball(0.025, std(0xff4d5a), 0, 0.72, 0));
  const key = new THREE.Group(); key.position.set(0, 0.32, -0.12);
  const shaft = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8), grey, 0, 0, -0.03); shaft.rotation.x = Math.PI / 2; key.add(shaft);
  const ring = mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 20), grey, 0, 0, -0.08); key.add(ring);
  g.add(key); g.userData.key = key;
  return g;
}

export function crystal() {
  const g = new THREE.Group(), mat = std(0xf4f7ff, { transparent: true, opacity: 0.88, roughness: 0.12 });
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 24), std(0x2a3150), 0, 0.015, 0));
  for (const [s, x, y, z, ry, rz] of [[0.2, 0, 0.13, 0, 0.3, 0.1], [0.13, 0.13, 0.1, 0.05, 0.8, -0.2], [0.11, -0.12, 0.09, -0.04, 0.2, 0.3], [0.09, 0.05, 0.26, -0.03, 0.6, 0.5], [0.08, -0.05, 0.07, 0.12, 1.1, 0]]) {
    const c = mesh(new THREE.BoxGeometry(s, s, s), mat, x, y, z); c.rotation.set(0.2, ry, rz); g.add(c);
  }
  return g;
}

export function mushroom() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 18), std(0xf6efdf, { roughness: 0.8 }), 0, 0.15, 0));
  const cap = mesh(new THREE.SphereGeometry(0.22, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd93b3b, { roughness: 0.5 }), 0, 0.28, 0);
  cap.scale.y = 0.75; g.add(cap);
  for (const [a, b] of [[0.3, 0.5], [1.5, 0.9], [2.6, 0.6], [3.7, 1.0], [4.9, 0.55], [5.8, 1.1], [0.9, 1.25]]) {
    g.add(ball(0.025, std(0xffffff), Math.cos(a) * 0.2 * Math.sin(b), 0.28 + 0.165 * Math.cos(b), Math.sin(a) * 0.2 * Math.sin(b), 1, 0.5, 1));
  }
  return g;
}

export function ladybug() {
  const g = new THREE.Group(), red = std(0xd93b3b, { roughness: 0.35 });
  const body = mesh(new THREE.SphereGeometry(0.2, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 0.04, 0); body.scale.set(1, 0.8, 1.2); g.add(body);
  g.add(mesh(new THREE.BoxGeometry(0.006, 0.16, 0.44), black(), 0, 0.12, 0));
  // толбо нурууны гадаргуу дээр (бөмбөгөр: төв 0.04, радиус 0.2 × (1, 0.8, 1.2))
  for (const [x, z] of [[-0.09, 0.08], [0.09, 0.08], [-0.1, -0.08], [0.1, -0.08], [0, -0.17]]) {
    const y = 0.04 + 0.16 * Math.sqrt(Math.max(0, 1 - (x / 0.2) ** 2 - (z / 0.24) ** 2));
    g.add(ball(0.035, black(), x, y, z, 1, 0.4, 1));
  }
  g.add(ball(0.085, black(), 0, 0.06, 0.25, 1, 0.8, 0.8));
  for (const s of [-1, 1]) {
    g.add(ball(0.018, std(0xffffff), s * 0.04, 0.09, 0.31));
    for (const z of [-0.1, 0, 0.1]) { const leg = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), black(), s * 0.2, 0.02, z); leg.rotation.z = s * 1.1; g.add(leg); }
  }
  g.scale.setScalar(1.5);
  return g;
}

export function bird() {
  const g = new THREE.Group(), brown = std(0x9a6a44, { roughness: 0.8 }), cream = std(0xeedfc8, { roughness: 0.9 });
  g.add(ball(0.17, brown, 0, 0.3, 0, 1, 0.9, 1.25));
  g.add(ball(0.13, cream, 0, 0.26, 0.08, 0.9, 0.75, 0.9));
  const head = new THREE.Group(); head.position.set(0, 0.47, 0.13); g.add(head);
  head.add(ball(0.11, brown, 0, 0, 0));
  const beak = mesh(new THREE.ConeGeometry(0.03, 0.08, 12), std(0xffb347), 0, -0.01, 0.12); beak.rotation.x = Math.PI / 2; head.add(beak);
  for (const s of [-1, 1]) {
    head.add(ball(0.018, black(), s * 0.06, 0.03, 0.08));
    const wing = ball(0.12, std(0x7a5236, { roughness: 0.8 }), s * 0.15, 0.32, -0.03, 0.35, 0.65, 1.2); g.add(wing);
    const leg = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), std(0xffb347), s * 0.05, 0.07, 0.02); g.add(leg);
  }
  const tail = mesh(new THREE.BoxGeometry(0.12, 0.02, 0.18), brown, 0, 0.27, -0.25); tail.rotation.x = -0.4; g.add(tail);
  g.userData.head = head;
  return g;
}

export function frog() {
  const g = new THREE.Group(), green = std(0x4caf50, { roughness: 0.35 }), light = std(0xc8e6a0);
  g.add(ball(0.2, green, 0, 0.16, 0, 1.2, 0.75, 1.1));
  g.add(ball(0.15, light, 0, 0.12, 0.08, 1, 0.55, 0.9));
  for (const s of [-1, 1]) {
    g.add(ball(0.07, green, s * 0.1, 0.3, 0.12));
    g.add(ball(0.05, std(0xffffff), s * 0.1, 0.33, 0.17));
    g.add(ball(0.025, black(), s * 0.1, 0.34, 0.215));
    g.add(ball(0.09, green, s * 0.2, 0.08, -0.08, 0.7, 0.45, 1.3));
    g.add(ball(0.04, green, s * 0.14, 0.04, 0.2, 0.8, 0.5, 1.4));
  }
  return g;
}

export function lizard() {
  const g = new THREE.Group(), skin = std(0x7c9a3c, { roughness: 0.6 });
  g.add(ball(0.12, skin, 0, 0.09, 0, 0.9, 0.55, 2.2));
  g.add(ball(0.08, skin, 0, 0.1, 0.3, 1, 0.7, 1.4));
  const tail = mesh(new THREE.ConeGeometry(0.06, 0.5, 14), skin, 0, 0.07, -0.48); tail.rotation.x = -Math.PI / 2; g.add(tail);
  for (const s of [-1, 1]) {
    g.add(ball(0.02, black(), s * 0.05, 0.14, 0.38));
    for (const z of [0.14, -0.16]) { const leg = mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.14, 8), skin, s * 0.13, 0.04, z); leg.rotation.z = s * 1.0; g.add(leg); }
  }
  for (let i = 0; i < 6; i++) g.add(ball(0.018, std(0x5a7a2a), 0, 0.15, 0.18 - i * 0.07, 1, 0.6, 1));
  return g;
}
