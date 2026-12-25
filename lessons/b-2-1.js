// Биологи · Бүлэг 2 · Амьд биеийн бүтцийн түвшин (сурах бичиг, х. 55).
// 3D лаборатори: «Томруулах» гулсуураар хүн ба наранцэцгийг 5 түвшинд томруулна:
// организм → эрхтэн тогтолцоо → эрхтэн → эд → эс. Шар цагираг дараагийн томруулах газрыг заана (дарж ч болно).
// Эсийн түвшинд хэсэг бүр дээр дарахад тайлбар гарна. Эцэст нь түвшнүүдийг жижгээс том руу дарааллаар нь өрнө.
import { THREE, makeStage, h, slider, canvasTexture, pedestal as podium } from './kit.js';
import { sunflower } from './bio3d.js';

const LV = ['Организм', 'Эрхтэн тогтолцоо', 'Эрхтэн', 'Эд', 'Эс'];            // гулсуурын 1…5 — томруулах тусам жижиг
const ORD = ['Эс', 'Эд', 'Эрхтэн', 'Эрхтэн тогтолцоо', 'Организм'];           // жижгээс том
const SHOW = [2, 0, 4, 1, 3];                                                   // дараалах товчнуудын холилдсон байрлал
const ICON = { hun: ['🧍', '🔗', '🫀', '🧱', '🔬'], urgamal: ['🌻', '🔗', '🍃', '🧱', '🔬'] };
const PATHS = {
  hun: { tab: '🧍 Хүн', sub: 'зүрх рүү', items: [
    { name: 'Хүн', text: 'Бүтэн амьд бие — организм. Шар цагираг — зүрх рүү томруул!' },
    { name: 'Цусны эргэлтийн тогтолцоо', text: 'Зүрх ба судас хамтдаа цус эргэлдүүлнэ. Улаан — артери, хөх — вен.' },
    { name: 'Зүрх', text: 'Зүрх бол эрхтэн: хэд хэдэн эдээс тогтож, цус шахна.' },
    { name: 'Зүрхний булчингийн эд', text: 'Ижил булчингийн эсүүд нийлж эд болно — хамтдаа агшина.' },
    { name: 'Булчингийн эс', text: 'Хамгийн жижиг нэгж! Бөөм, бүрхүүл дээр дараад үз.' },
  ] },
  urgamal: { tab: '🌻 Ургамал', sub: 'навч руу', items: [
    { name: 'Наранцэцэг', text: 'Бүтэн ургамал — организм. Шар цагираг — навч руу томруул!' },
    { name: 'Найлзуур ба үндэс', text: 'Иш, навч, цэцэг — найлзуур; хөрсөн доорх үндэс — үндэсний тогтолцоо.' },
    { name: 'Навч', text: 'Навч бол эрхтэн: нарны гэрлээр хоол бэлтгэнэ, судал нь ус зөөнө.' },
    { name: 'Навчны эд', text: 'Хлоропласт ихтэй ижил эсүүд нийлж навчны эд болно.' },
    { name: 'Ургамлын эс', text: 'Хана, хлоропласт, вакуоль дээр дараад үз!' },
  ] },
};
const VIEWS = {
  wide: { pos: [0.75, 1.2, 2.75], target: [0, 0.78, 0] },
  narrow: { pos: [0.8, 1.85, 3.75], target: [0, 1.32, 0] },   // утсанд мэдэгдлийн доор, тайзны доод хагаст багтана
};

// Бичвэрийн өргөнд тохирох шошго
function label(txt, hgt = 0.09, color = '#ffffff') {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = 'bold 40px Nunito, Arial, sans-serif';
  g.font = font; c.width = Math.ceil(g.measureText(txt).width) + 28; c.height = 60;
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 9; g.strokeStyle = 'rgba(7,20,28,.92)'; g.strokeText(txt, c.width / 2, 32);
  g.fillStyle = color; g.fillText(txt, c.width / 2, 32);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(hgt * c.width / c.height, hgt, 1); sp.renderOrder = 10; sp.raycast = () => {};
  return sp;
}

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const VIEW = VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'];
  const S = makeStage(stage, { pos: VIEW.pos, target: VIEW.target, minDist: 1.4, maxDist: 6, bg: 0x0b1a24, fov: 40 });
  const { scene } = S;
  scene.fog = null;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
  const see = (color, op, o = {}) => std(color, { transparent: true, opacity: op, depthWrite: false, ...o });
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 24, 16), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
  const tube = (pts, r, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, r, 8, false), mat);
  const info = (m, t) => { m.userData.info = t; return m; };
  const tag = (g, txt, x, y, z) => { const l = label(txt); l.position.set(x, y, z); g.add(l); };

  const floor = podium(1.3, { h: 0.05, base: '#123044' });
  floor.position.y = -0.025; scene.add(floor);

  // ── загварын туслахууд ──
  const red = std(0xd63a3a, { roughness: 0.45 }), artMat = std(0xe53935, { roughness: 0.4 }), veinMat = std(0x3a6bff, { roughness: 0.4 });
  const green = std(0x3fae5a), purple = std(0x7b4bd6, { roughness: 0.4 });
  function person(op) {
    const g = new THREE.Group(), tr = op < 1;
    const mat = c => (tr ? see(c, op) : std(c));
    const skin = mat(0xf2c29b), shirt = mat(0x6fa8ff), pants = mat(0x34467e), shoe = mat(0x2a2f45);
    g.add(mesh(new THREE.CapsuleGeometry(0.2, 0.3, 8, 20), shirt, 0, 0.92, 0));          // цамц
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.16, 24), pants, 0, 0.6, 0));        // өмдний бүсэлхий
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), skin, 0, 1.2, 0));
    g.add(ball(0.15, skin, 0, 1.36, 0));
    if (!tr) {
      g.add(mesh(new THREE.SphereGeometry(0.156, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), std(0x2b1d14, { roughness: 0.8 }), 0, 1.37, -0.012));   // үс
      const smile = mesh(new THREE.TorusGeometry(0.045, 0.008, 6, 20, Math.PI), std(0x9b4a3a), 0, 1.31, 0.132);
      smile.rotation.set(-0.3, 0, Math.PI); g.add(smile);                                  // инээмсэглэл
      for (const s of [-1, 1]) {
        g.add(ball(0.018, std(0x1d2242, { roughness: 0.25 }), s * 0.05, 1.39, 0.14));
        g.add(ball(0.006, new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 0.05 + 0.006, 1.396, 0.156));   // нүдний гялбаа
        g.add(ball(0.024, skin, s * 0.15, 1.35, 0, 0.5, 1, 0.8));                         // чих
      }
    }
    for (const s of [-1, 1]) {
      const arm = mesh(new THREE.CapsuleGeometry(0.055, 0.44, 6, 12), shirt, s * 0.29, 0.86, 0); arm.rotation.z = s * 0.12; g.add(arm);
      g.add(ball(0.06, skin, s * 0.32, 0.56, 0));
      g.add(mesh(new THREE.CapsuleGeometry(0.075, 0.45, 6, 12), pants, s * 0.1, 0.32, 0));
      g.add(ball(0.08, shoe, s * 0.1, 0.035, 0.04, 1, 0.55, 1.5));                        // гутал
    }
    return g;
  }
  function heart(sc) {
    const g = new THREE.Group();
    g.add(ball(0.28, red, -0.13, 0.12, 0, 1, 0.95, 0.85), ball(0.28, red, 0.13, 0.12, 0, 1, 0.95, 0.85));
    const cone = mesh(new THREE.ConeGeometry(0.37, 0.6, 28), red, 0, -0.22, 0); cone.rotation.z = Math.PI; cone.scale.z = 0.8; g.add(cone);
    g.rotation.z = -0.3; g.scale.setScalar(sc); g.userData.beat = sc;
    return g;
  }
  const stripes = (base, line, rep) => {
    const t = canvasTexture(32, 128, (g, w, hh) => { g.fillStyle = base; g.fillRect(0, 0, w, hh); g.fillStyle = line; for (let y = 0; y < hh; y += 16) g.fillRect(0, y, w, 6); });
    t.repeat.set(1, rep); return t;
  };
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xc8ffd2, transparent: true, opacity: 0.75 });
  const box = (w, hh, d, x, y, z, mat, em = edgeMat) => {
    const m = mesh(new THREE.BoxGeometry(w, hh, d), mat, x, y, z);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), em); e.raycast = () => {}; m.add(e);
    return m;
  };

  // ══ ХҮН ══
  const H = [];
  { // 1 организм
    const g = new THREE.Group(); g.add(person(1));
    const hr = heart(0.12); hr.position.set(0.07, 0.98, 0.19); g.add(info(hr, 'Зүрх цээжний зүүн талд байдаг — нударганы чинээ хэмжээтэй.'));
    g.userData.ring = [0.07, 0.98, 0.24, 0.11]; H.push(g);
  }
  { // 2 цусны эргэлтийн тогтолцоо
    const g = new THREE.Group(); g.add(person(0.2));
    const hr = heart(0.17); hr.position.set(0.07, 0.98, 0.06); g.add(info(hr, 'Зүрх — цусны эргэлтийн тогтолцооны «насос».'));
    const P = [0.07, 0.98, 0.06];
    const routes = [
      [P, [0.03, 1.15, 0.05], [0, 1.3, 0.04], [0, 1.45, 0.03]],
      [P, [0.18, 1.1, 0.04], [0.29, 1.0, 0.02], [0.33, 0.72, 0.02], [0.33, 0.58, 0.03]],
      [P, [-0.08, 1.1, 0.04], [-0.29, 1.0, 0.02], [-0.33, 0.72, 0.02], [-0.33, 0.58, 0.03]],
      [P, [0.02, 0.8, 0.06], [0.02, 0.56, 0.05], [0.1, 0.42, 0.04], [0.1, 0.12, 0.04], [0.1, 0.03, 0.05]],
      [P, [0.02, 0.8, 0.06], [0.02, 0.56, 0.05], [-0.1, 0.42, 0.04], [-0.1, 0.12, 0.04], [-0.1, 0.03, 0.05]],
    ];
    for (const r of routes) {
      g.add(info(tube(r, 0.016, artMat), 'Артери — зүрхнээс цусыг биеийн бүх хэсэгт хүргэнэ.'));
      g.add(info(tube(r.map(([x, y, z], i) => [i ? x - 0.035 : x, y, z - 0.03]), 0.014, veinMat), 'Вен — цусыг зүрх рүү буцааж авчирна.'));
    }
    g.userData.ring = [0.07, 0.98, 0.16, 0.12]; H.push(g);
  }
  { // 3 эрхтэн — зүрх
    const g = new THREE.Group();
    const hr = heart(1); hr.position.set(0, 0.82, 0);
    hr.add(tube([[0.05, 0.36, 0], [0.06, 0.62, 0], [-0.06, 0.76, 0], [-0.24, 0.72, -0.02], [-0.27, 0.5, -0.05]], 0.075, artMat));
    hr.add(tube([[-0.06, 0.3, 0.12], [-0.12, 0.55, 0.16], [-0.3, 0.62, 0.12]], 0.06, veinMat));
    hr.add(tube([[0.2, 0.3, 0.04], [0.22, 0.58, 0.04], [0.23, 0.78, 0.04]], 0.06, veinMat));
    hr.traverse(o => { if (o.isMesh) o.userData.info = 'Зүрх — эрхтэн. Булчингийн, холбогч, мэдрэлийн эдээс тогтож, минутад 70 орчим удаа цохилно.'; });
    g.add(hr); g.userData.ring = [0.2, 0.62, 0.3, 0.11]; H.push(g);
  }
  { // 4 эд — зүрхний булчингийн эд
    const g = new THREE.Group(), mat = std(0xe7707a, { map: stripes('#e7707a', '#b8404e', 6) });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const f = mesh(new THREE.CapsuleGeometry(0.075, 1.15, 6, 14), mat, (i % 2 ? 0.08 : -0.08), 0.42 + i * 0.16, -0.16 + j * 0.16);
      f.rotation.z = Math.PI / 2; g.add(info(f, 'Булчингийн эс — урт, судалтай; бүгд зэрэг агшиж эдийг хөдөлгөнө.'));
      g.add(ball(0.035, purple, -0.36 + ((i * 3 + j) % 5) * 0.17, 0.42 + i * 0.16, -0.16 + j * 0.16 + 0.07, 1.6, 0.8, 0.8));
    }
    g.userData.ring = [0.0, 0.74, 0.24, 0.15]; H.push(g);
  }
  { // 5 эс — булчингийн эс
    const g = new THREE.Group();
    const memb = mesh(new THREE.CapsuleGeometry(0.3, 1.0, 8, 24), see(0xf3a0a8, 0.28), 0, 0.82, 0); memb.rotation.z = Math.PI / 2;
    const cyto = mesh(new THREE.CapsuleGeometry(0.26, 0.96, 8, 24), std(0xe7707a, { map: stripes('#ee8a92', '#c2505c', 10), transparent: true, opacity: 0.55, depthWrite: false }), 0, 0.82, 0); cyto.rotation.z = Math.PI / 2;
    const nuc = ball(0.13, purple, 0.05, 0.84, 0.08, 1.3, 1, 1);
    g.add(info(memb, 'Эсийн бүрхүүл — эсийг хүрээлж хамгаалаад, юу орж гарахыг шийднэ.'), info(cyto, 'Цитоплазм — эсийн доторх хагас шингэн хэсэг; булчингийн эсэд агших утаслаг зурвасууд байна.'), info(nuc, 'Бөөм — эсийн «удирдах төв»: эсийн бүх ажлыг удирдана.'));
    for (const [x, y, z] of [[-0.45, 0.9, 0.12], [-0.3, 0.7, -0.1], [0.35, 0.95, -0.08], [0.5, 0.72, 0.1], [-0.6, 0.78, -0.05]]) {
      const m = mesh(new THREE.CapsuleGeometry(0.035, 0.09, 4, 8), std(0xff9a3c), x, y, z); m.rotation.z = 1.3; g.add(info(m, 'Митохондри — эсийн «цахилгаан станц»: хоолноос энерги гаргана.'));
    }
    tag(g, 'Бөөм', 0.05, 1.1, 0.12); tag(g, 'Эсийн бүрхүүл', -0.5, 1.2, 0); tag(g, 'Цитоплазм', 0.5, 0.44, 0.2);
    H.push(g);
  }

  // ══ УРГАМАЛ ══
  const P = [];
  { // 1 организм
    const g = new THREE.Group(), f = sunflower(); f.scale.setScalar(1.9); f.traverse(o => { if (o.isMesh) o.userData.info = 'Наранцэцэг — олон эст ургамал: үндэс, иш, навч, цэцэгтэй.'; });
    g.add(f); g.userData.ring = [0.21, 0.95, 0.1, 0.17]; P.push(g);
  }
  { // 2 эрхтэн тогтолцоо — найлзуур ба үндэс
    const g = new THREE.Group();
    g.add(info(mesh(new THREE.BoxGeometry(1.5, 0.42, 0.7), see(0x7a4a28, 0.35), 0, 0.21, 0), 'Хөрс — үндэс ус, эрдэс бодисыг эндээс шимнэ.'));
    const rootMat = std(0xe8d2a8);
    for (const r of [[[0, 0.42, 0], [0, 0.25, 0.02], [0.02, 0.06, 0]], [[0, 0.36, 0], [0.2, 0.26, 0.05], [0.4, 0.1, 0.04]], [[0, 0.34, 0], [-0.2, 0.24, -0.03], [-0.38, 0.08, 0.02]],
      [[0, 0.3, 0], [0.12, 0.15, -0.1], [0.2, 0.04, -0.14]], [[0, 0.28, 0], [-0.1, 0.12, 0.12], [-0.16, 0.03, 0.2]]]) g.add(info(tube(r, 0.02, rootMat), 'Үндэс — хөрснөөс ус, эрдэс шимж, ургамлыг бэхэлнэ.'));
    g.add(info(mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.95, 12), green, 0, 0.88, 0), 'Иш — ус, хоолыг дамжуулж, навч цэцгийг даана.'));
    for (const [s, y] of [[-1, 0.8], [1, 1.02]]) { const lf = ball(0.13, green, s * 0.17, y, 0, 1.7, 0.16, 0.8); lf.rotation.z = s * 0.35; g.add(info(lf, 'Навч — нарны гэрлээр хоол бэлтгэнэ.')); }
    const head = new THREE.Group(); head.position.set(0, 1.4, 0.03);
    const disc = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 28), std(0x5a3a1a, { roughness: 0.9 })); disc.rotation.x = Math.PI / 2; head.add(disc);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, p = ball(1, std(0xffc83d), Math.cos(a) * 0.19, Math.sin(a) * 0.19, -0.005, 0.045, 0.1, 0.014); p.rotation.z = a - Math.PI / 2; head.add(p); }
    head.traverse(o => { if (o.isMesh) o.userData.info = 'Цэцэг — үр бий болгож, ургамлыг үржүүлнэ.'; });
    g.add(head);
    tag(g, 'Найлзуурын тогтолцоо', 0.62, 1.22, 0); tag(g, 'Үндэсний тогтолцоо', 0.55, 0.3, 0.42);
    g.userData.ring = [0.2, 1.02, 0.1, 0.17]; P.push(g);
  }
  { // 3 эрхтэн — навч
    const g = new THREE.Group(), lg = new THREE.Group();
    const ls = new THREE.Shape(); ls.moveTo(0, -0.55); ls.quadraticCurveTo(0.42, -0.2, 0.02, 0.6); ls.quadraticCurveTo(-0.42, -0.2, 0, -0.55);
    lg.add(info(mesh(new THREE.ShapeGeometry(ls, 24), std(0x2f9e4f, { side: THREE.DoubleSide })), 'Навч — эрхтэн: бүрхүүл, дамжуулах (судал), хоол бэлтгэх эдээс тогтоно.'));
    const vMat = new THREE.LineBasicMaterial({ color: 0xb6f5c4 });
    const vein = pts => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(([x, y]) => new THREE.Vector3(x, y, 0.004))), vMat); l.raycast = () => {}; lg.add(l); };
    vein([[0, -0.55], [0.01, 0.58]]);
    for (let k = 0; k < 5; k++) { const y = -0.35 + k * 0.18, w = 0.22 - Math.abs(k - 1.5) * 0.03; vein([[0.004, y], [w, y + 0.13]]); vein([[0.004, y], [-w, y + 0.13]]); }
    lg.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.3, 8), green, 0, -0.7, 0));
    lg.position.set(0, 0.85, 0); lg.rotation.set(-0.25, 0, 0.15); lg.scale.setScalar(1.1); g.add(lg);
    g.userData.ring = [0.14, 0.92, 0.12, 0.12]; P.push(g);
  }
  { // 4 эд — навчны эд
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) g.add(info(box(0.2, 0.07, 0.2, -0.5 + i * 0.2, 1.08, -0.2 + j * 0.2, see(0xe4fff0, 0.35)), 'Бүрхүүл эд — навчийг хамгаалдаг тунгалаг нимгэн эсүүд.'));
    const wallMat = see(0x9be7a8, 0.28), pts = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
      const x = -0.5 + i * 0.2, z = -0.2 + j * 0.2;
      g.add(info(box(0.18, 0.46, 0.18, x, 0.8, z, wallMat), 'Хашлага эд — хлоропласт ихтэй босоо урт эсүүд; нарны гэрлийг хамгийн их шингээнэ.'));
      for (let k = 0; k < 5; k++) pts.push([x + (k % 2 ? 0.055 : -0.055), 0.62 + k * 0.09, z + (k % 3 === 1 ? 0.055 : -0.05)]);
      g.add(info(ball(0.085, see(0xbff0c4, 0.4), x, 0.47, z), 'Хөвөн эд — сийрэг эсүүд; завсраар нь агаар нэвтэрнэ.'));
    }
    const chl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 10, 8), std(0x2fbf4f), pts.length), M = new THREE.Matrix4();
    pts.forEach(([x, y, z], i) => { M.makeScale(1.4, 0.9, 1).setPosition(x, y, z); chl.setMatrixAt(i, M); });
    g.add(info(chl, 'Хлоропласт — ногоон биет: нарны гэрлээр хоол бэлтгэнэ.'));
    tag(g, 'Бүрхүүл эд', -0.75, 1.2, 0.3); tag(g, 'Хашлага эд', 0.82, 0.86, 0.25); tag(g, 'Хөвөн эд', 0.78, 0.45, 0.25);
    g.userData.ring = [-0.1, 0.8, 0.31, 0.17]; P.push(g);
  }
  { // 5 эс — ургамлын эс
    const g = new THREE.Group();
    g.add(info(box(0.9, 1.1, 0.6, 0, 0.82, 0, see(0x8fe39f, 0.2), new THREE.LineBasicMaterial({ color: 0x6fe38a })), 'Эсийн хана — ургамлын эсийн хатуу гадна бүрхүүл; хэлбэрийг нь барьж хамгаална.'));
    g.add(info(mesh(new THREE.BoxGeometry(0.84, 1.04, 0.54), see(0xd8ffe0, 0.1), 0, 0.82, 0), 'Эсийн бүрхүүл — хананы дотор талын нимгэн бүрхүүл; юу орж гарахыг шийднэ.'));
    g.add(info(ball(1, see(0x6fb8ff, 0.42, { roughness: 0.1 }), -0.05, 0.8, 0, 0.27, 0.38, 0.17), 'Вакуоль — эсийн шүүсээр дүүрэн том хөндий; эсийг чийрэг байлгана.'));
    for (const [x, y, z] of [[0.32, 1.2, 0.15], [0.33, 0.9, -0.12], [0.3, 0.55, 0.18], [-0.33, 1.15, -0.1], [-0.32, 0.8, 0.16], [-0.3, 0.45, -0.12], [0.1, 1.28, 0.18], [-0.15, 1.27, -0.15], [0.12, 0.36, -0.15], [-0.1, 0.37, 0.18]])
      g.add(info(ball(0.05, std(0x2fbf4f), x, y, z, 1.5, 0.8, 0.9), 'Хлоропласт — нарны гэрлээр хоол (сахар) бэлтгэдэг ногоон биет. Навч, иш зэрэг ногоон хэсгийн эсэд байдаг; газар доорх үндэсний эсэд байхгүй.'));
    g.add(info(ball(0.1, purple, 0.25, 1.1, 0.12), 'Бөөм — эсийн ажлыг удирдана.'));
    tag(g, 'Эсийн хана', 0, 1.5, 0); tag(g, 'Хлоропласт', 0.68, 1.2, 0.15); tag(g, 'Вакуоль', -0.05, 0.8, 0.36); tag(g, 'Бөөм', 0.32, 1.3, 0.2);
    P.push(g);
  }
  const LEVELS = { hun: H, urgamal: P };
  for (const g of [...H, ...P]) { g.visible = false; scene.add(g); }

  // дараагийн томруулах газрыг заах шар цагираг (дарвал томруулна)
  const ring = new THREE.Group();
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 10, 48), new THREE.MeshBasicMaterial({ color: 0xffd84d })));
  const hitDisc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 24), new THREE.MeshBasicMaterial({ visible: false }));
  hitDisc.userData.zoom = true; ring.add(hitDisc); scene.add(ring);
  ring.children[0].raycast = () => {};

  // ── төлөв ──
  let path = 'hun', level = 1, grow = null, t = 0;
  const seen = { hun: { 1: true }, urgamal: {} }, seq = [];
  let orderMsg = '';

  // ── самбар ──
  const chip = h('div', { class: 'stage-chip' });
  const big = h('div', { class: 'stage-big' }, h('small', null, 'Түвшин'), h('b', { style: 'font-size:.95rem' }));
  overlay.append(chip, big);
  const tabs = h('div', { class: 'seg-tabs', role: 'tablist', 'aria-label': 'Юуг томруулах' });
  const zoomS = slider({ label: 'Томруулах', min: 1, max: 5, step: 1, value: 1, fmtv: v => `${v}. ${LV[v - 1]}`, onInput: v => { setLevel(v); } });
  const order = h('div', { class: 'classify' });
  const tableBox = h('div', { class: 'disc' });
  const say = s => { chip.textContent = s; };

  function drawTabs() {
    tabs.replaceChildren(...Object.entries(PATHS).map(([k, p]) => h('button', { class: 'seg' + (path === k ? ' on' : ''), role: 'tab', 'aria-selected': String(path === k), type: 'button',
      onclick: () => { if (path === k) return; path = k; drawTabs(); zoomS.set(1); setLevel(1, true); } }, p.tab, h('small', null, p.sub))));
  }
  function drawOrder() {
    const done = seq.length === ORD.length;
    order.replaceChildren(...[
      h('p', { class: 'classify-q' }, '🧩 Түвшнүүдийг жижгээс том руу дарааллаар нь дар:'),
      h('div', { class: 'classify-row' }, ...SHOW.map(i => ORD[i]).map(t => h('button', { class: 'choice' + (seq.includes(t) ? ' ok' : ''), type: 'button', disabled: seq.includes(t) ? true : null,
        onclick: () => {
          if (Object.keys(seen.hun).length < 5 || Object.keys(seen.urgamal).length < 5) {
            orderMsg = 'Эхлээд хүн, ургамлын таван түвшнийг бүгдийг нь ажиглаарай.';
          } else if (t === ORD[seq.length]) {
            seq.push(t); sfx.pop();
            orderMsg = seq.length === ORD.length ? `✓ Зөв! ${ORD.join(' → ')}.` : `${seq.join(' → ')} → …`;
            if (seq.length === ORD.length) sfx.ok();
          } else {
            sfx.bad();
            orderMsg = `✗ «${t}» биш. ${seq.length ? `«${seq[seq.length - 1]}» гэсний дараа арай том түвшин аль вэ?` : 'Хамгийн жижиг түвшнээс эхэл.'}`;
          }
          drawOrder(); drawTable();
        } }, t))),
      orderMsg ? h('p', { class: orderMsg.startsWith('✓') ? 'good-line' : orderMsg.startsWith('✗') ? 'bad-line' : 'muted small' }, orderMsg) : null,
    ].filter(Boolean));
    if (done) order.querySelectorAll('button').forEach(b => { b.disabled = true; });
  }
  function drawTable() {
    const nH = Object.keys(seen.hun).length, nP = Object.keys(seen.urgamal).length, ord = seq.length === ORD.length;
    const goals = [[`🧍 Хүний 5 түвшин (${nH}/5)`, nH === 5], [`🌻 Ургамлын 5 түвшин (${nP}/5)`, nP === 5], ['🧩 Жижгээс том руу өрөх', ord]];
    const n = goals.filter(g => g[1]).length;
    if (n === 3) completeLab();
    tableBox.replaceChildren(
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Зорилт'), h('th', null, `Болсон (${n}/3)`))),
        h('tbody', null, ...goals.map(([txt, ok]) => h('tr', null, h('td', null, txt), h('td', null, ok ? '✓' : ''))))),
      h('p', { class: 'disc-note' }, n === 3
        ? '🎉 Гайхалтай! Эс → эд → эрхтэн → эрхтэн тогтолцоо → организм. Бүх амьд бие эсээс эхэлдэг!'
        : 'Гулсуураар эс хүртэл томруул, дараа нь ургамлыг үз. Эцэст нь түвшнүүдийг дарааллаар нь өр.'));
  }
  function placeRing() {
    const r = LEVELS[path][level - 1].userData.ring;
    ring.visible = !!r;
    if (r) { ring.position.set(r[0], r[1], r[2]); ring.userData.r = r[3]; ring.scale.setScalar(r[3]); }
  }
  function setLevel(v, quiet) {
    level = v;
    LEVELS.hun.concat(LEVELS.urgamal).forEach(g => { g.visible = false; });
    const g = LEVELS[path][v - 1];
    g.visible = true;
    grow = reduced ? null : { g, t: 0 };
    if (!reduced) g.scale.setScalar(0.55);
    placeRing();
    seen[path][v] = true;
    const it = PATHS[path].items[v - 1];
    big.lastChild.textContent = LV[v - 1];
    say(`${ICON[path][v - 1]} ${LV[v - 1]}: ${it.name}. ${it.text}`);
    if (!quiet) sfx.whoosh();
    drawTable();
  }

  panel.append(tabs, zoomS, order, tableBox);
  drawTabs(); drawOrder(); setLevel(1, true);

  // нуугдсан цагираг ч «онох» тул зөвхөн харагдаж байх үед нь өгнө
  S.onPick(() => [...(ring.visible ? [hitDisc] : []), ...LEVELS[path][level - 1].children], hitObj => {
    let o = hitObj.object;
    if (o.userData.zoom) { if (level < 5) { zoomS.set(level + 1); setLevel(level + 1); } return; }
    while (o && !o.userData.info && o.parent) o = o.parent;
    if (o && o.userData.info) { sfx.pop(); say(o.userData.info); }
  });

  S.onTick(dt => {
    t += dt;
    if (grow) {
      grow.t = Math.min(1, grow.t + dt / 0.55);
      const e = 1 - Math.pow(1 - grow.t, 3);
      grow.g.scale.setScalar(0.55 + 0.45 * e);
      if (grow.t >= 1) grow = null;
    }
    const b = 1 + 0.06 * Math.max(0, Math.sin(t * 7));   // зүрхний цохилт
    for (const g of [H[0], H[1], H[2]]) g.traverse(o => { if (o.userData.beat) o.scale.setScalar(o.userData.beat * b); });
    if (ring.visible) ring.scale.setScalar(ring.userData.r * (1 + 0.12 * Math.sin(t * 4)));
  });

  return () => S.dispose();
}

export default {
  id: 'b-2-1',
  chapter: 'Бүлэг 2. Амьд биеийн бүтэц, амьдралын үйл ажиллагаа',
  title: 'Амьд биеийн бүтцийн түвшин',
  intro: 'Залуу минь, чиний бие ямар «тоосгоноос» бүтсэн бэ? Өнөөдөр томруулдаг шил шиг хүн ба наранцэцгийг томруулсаар хамгийн жижиг нэгж — эс хүртэл аялъя!',
  goals: [
    'Амьд биеийн бүтцийн түвшнүүдийг (эс, эд, эрхтэн, эрхтэн тогтолцоо, организм) дарааллаар нь нэрлэх',
    'Түвшин бүрийг хүн ба ургамлын жишээгээр тайлбарлах',
    'Ургамлын ба амьтны эсийн гол хэсгүүдийг ялгах',
  ],
  lab: {
    alt: 'Хүн ба наранцэцгийг организм, эрхтэн тогтолцоо, эрхтэн, эд, эс гэсэн 5 түвшинд томруулж харах 3D загвар',
    hint: '**Томруулах** гулсуурыг чирж хүнээс эс хүртэл томруул — **шар цагираг** дараагийн томруулах газрыг заана (дарж ч болно). Эсийн хэсэг бүр дээр дараад үз. Дараа нь **🌻 Ургамал**-ыг үзээд, эцэст нь түвшнүүдийг жижгээс том руу өр!',
    mount,
  },
  concepts: [
    { icon: '🔬', title: 'Эс', text: 'Бүх амьд бие **эсээс** тогтоно. Эс бол амьдралын **хамгийн жижиг нэгж** — ихэнх нь зөвхөн микроскопоор харагдана. Эс **бүрхүүлтэй**, **цитоплазмтай**. Ургамал, амьтны ихэнх эс **бөөмтэй**. Бөөмийг бас **цөм** гэдэг. Харин бактери болон хүний боловсорсон улаан эс **бөөмгүй**.' },
    { icon: '🧱', title: 'Эд', text: 'Ижил хэлбэр, нэг үүрэгтэй эсүүдийн бүлгийг **эд** гэнэ. Хүнд: булчингийн, мэдрэлийн, бүрхүүл, холбогч эд. Ургамалд: бүрхүүл, дамжуулах, үндсэн эд.' },
    { icon: '🫀', title: 'Эрхтэн', text: 'Хэд хэдэн эд нийлж тодорхой үүрэг гүйцэтгэвэл **эрхтэн** болно: зүрх, ходоод, уушги, тархи; ургамалд — **үндэс, иш, навч, цэцэг**.' },
    { icon: '🔗', title: 'Эрхтэн тогтолцоо', text: 'Нэг ажлыг хамтдаа гүйцэтгэдэг эрхтнүүд **эрхтэн тогтолцоо** үүсгэнэ: зүрх ба судас — **цусны эргэлтийн**, ходоод, гэдэс — **хоол боловсруулах** тогтолцоо.' },
    { icon: '🧍', title: 'Организм', text: 'Бүх тогтолцоо хамтран ажилласнаар бүтэн амьд бие — **организм** (бие махбод) амьдарна: **эс → эд → эрхтэн → эрхтэн тогтолцоо → организм**.' },
    { icon: '🦠', title: 'Нэг эст ба олон эст', text: 'Амёб, бактери, мөөгөнцөр **ганц эсээс** тогтоно. Амёб бөөмтэй, харин бактери бөөмгүй. Хүн, мод **олон эст** — эсүүд нь ажлаа хуваан гүйцэтгэдэг.' },
  ],
  facts: [
    { label: 'Хэдэн эс вэ?', text: 'Насанд хүрсэн хүний бие ойролцоогоор **37 их наяд** (37 000 000 000 000) эстэй гэж эрдэмтэд тооцдог. Өдөр бүр сая сая эс шинэчлэгддэг.', note: 'Тэдгээрийг секундэд нэгийг тоолбол 1 сая гаруй жил болно!' },
    { label: 'Том ба урт эс', text: 'Хамгийн том эсийн нэг — **тэмээн хяруулын өндөгний шар**. Хүний биеийн хамгийн урт эс — **мэдрэлийн эс**: нурууны хөндийгөөс хөлийн хуруу хүртэл 1 метр орчим.' },
    { label: 'Эсийг хэн нээсэн бэ?', text: '1665 онд **Роберт Гук** үйсний нимгэн зүсмэлийг микроскопоор хараад жижиг «өрөөнүүд» олж, тэднийг **эс** (cell) гэж нэрлэсэн.', note: 'Микроскопын тухай дараагийн хичээлүүдээр дэлгэрэнгүй үзнэ.' },
  ],
  examples: [
    { title: 'Түвшнийг тодорхойлох', steps: [
      '**Өгөгдсөн:** ходоод, булчингийн эс, хоол боловсруулах тогтолцоо, ясны эд.',
      '**Олох:** тус бүр аль түвшин вэ?',
      '**Санаа:** эс → эд (ижил эсүүд) → эрхтэн (хэд хэдэн эд) → тогтолцоо (хэд хэдэн эрхтэн).',
      '**Бодох:** булчингийн эс — эс; ясны эд — эд; ходоод — эрхтэн; хоол боловсруулах — эрхтэн тогтолцоо.',
      '**Хариу:** эс → эд → эрхтэн → эрхтэн тогтолцоо.',
    ] },
    { title: 'Эсийн хуваагдал', steps: [
      '**Өгөгдсөн:** нэг эс хуваагдахад 2 болдог. 1 эс 4 удаа дараалан хуваагдав.',
      '**Олох:** хэдэн эс болох вэ?',
      '**Санаа:** удаа бүрд эсийн тоо 2 дахин нэмэгдэнэ.',
      '**Бодох:** 1 → 2 → 4 → 8 → 16.',
      '**Хариу:** 16 эс. Эсүүд ингэж хуваагдсаар бид өсдөг!',
    ] },
  ],
  practice: {
    easy: [
      { key: 'e1', title: 'Түвшний дараалал', gen: R => {
        const i = R.int(0, 4), chain = ORD.map((x, k) => (k === i ? '?' : x.toLowerCase())).join(' → ');
        return { type: 'choice', q: `Хоосон түвшинг нөх: ${chain}`, choices: [...ORD], answer: ORD[i],
          hints: ['Жижгээс том руу: эс, эд, эрхтэн, эрхтэн тогтолцоо, организм.', 'Ижил эсүүд → эд; хэд хэдэн эд → эрхтэн.'], solution: [`Бүтэн дараалал: ${ORD.join(' → ').toLowerCase()}.`, `Хариу: ${ORD[i].toLowerCase()}.`] };
      } },
      { key: 'e2', title: 'Аль түвшин бэ?', gen: R => {
        const it = R.pick([
          { x: 'Зүрх', a: 'Эрхтэн' }, { x: 'Ходоод', a: 'Эрхтэн' }, { x: 'Навч', a: 'Эрхтэн' }, { x: 'Үндэс', a: 'Эрхтэн' },
          { x: 'Булчингийн эс', a: 'Эс' }, { x: 'Мэдрэлийн эс', a: 'Эс' }, { x: 'Булчингийн эд', a: 'Эд' }, { x: 'Ясны эд', a: 'Эд' },
          { x: 'Хоол боловсруулах тогтолцоо', a: 'Эрхтэн тогтолцоо' }, { x: 'Цусны эргэлтийн тогтолцоо', a: 'Эрхтэн тогтолцоо' },
          { x: 'Туулай', a: 'Организм' }, { x: 'Наранцэцэг', a: 'Организм' },
        ]);
        return { type: 'choice', q: `**${it.x}** аль түвшинд хамаарах вэ?`, choices: [...ORD], answer: it.a,
          hints: ['Нэрэндээ «эс», «эд», «тогтолцоо» гэсэн үг байна уу?', 'Хэд хэдэн эдээс тогтсон хэсэг — эрхтэн; бүтэн амьд бие — организм.'], solution: [`${it.x} — ${it.a.toLowerCase()}.`] };
      } },
      { key: 'e3', title: 'Эсийн хэсэг', gen: R => {
        const it = R.pick([
          { q: 'Эсийн ажлыг удирддаг хэсэг аль вэ?', a: 'Бөөм', w: ['Вакуоль', 'Эсийн хана', 'Цитоплазм'] },
          { q: 'Ургамлын эсийг ногоон болгодог биет аль вэ?', a: 'Хлоропласт', w: ['Бөөм', 'Вакуоль', 'Эсийн бүрхүүл'] },
          { q: 'Ургамлын эсийн хатуу гадна бүрхүүлийг юу гэдэг вэ?', a: 'Эсийн хана', w: ['Эсийн бүрхүүл', 'Бөөм', 'Цитоплазм'] },
          { q: 'Эсийн доторх хагас шингэн хэсгийг юу гэдэг вэ?', a: 'Цитоплазм', w: ['Вакуоль', 'Бөөм', 'Хлоропласт'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Бөөм — удирдана, цитоплазм — дотор шингэн, хана — хатуу гадна бүрхүүл.', 'Хлоропласт — навч, ишийг ногоон болгодог биет.'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
    mid: [
      { key: 'm1', title: 'Аль нь том вэ?', gen: R => {
        const idx = R.shuffle([0, 1, 2, 3, 4]).slice(0, 3), big = R.pick([true, false]);
        const ans = ORD[big ? Math.max(...idx) : Math.min(...idx)];
        return { type: 'choice', q: `Эдгээрээс аль нь **хамгийн ${big ? 'том' : 'жижиг'}** түвшин вэ?`, choices: idx.map(i => ORD[i]), answer: ans,
          hints: ['Эс < эд < эрхтэн < эрхтэн тогтолцоо < организм.', 'Дараалалд хаана байгааг нь бод.'], solution: [`Дараалал: ${ORD.join(' < ').toLowerCase()}.`, `Хариу: ${ans.toLowerCase()}.`] };
      } },
      { key: 'm2', title: 'Нэг эст үү, олон эст үү?', gen: R => {
        const it = R.pick([{ x: 'Амёб', a: 'Нэг эст' }, { x: 'Бактери', a: 'Нэг эст' }, { x: 'Мөөгөнцөр', a: 'Нэг эст' }, { x: 'Хүн', a: 'Олон эст' }, { x: 'Нарс мод', a: 'Олон эст' }, { x: 'Туулай', a: 'Олон эст' }, { x: 'Наранцэцэг', a: 'Олон эст' }]);
        return { type: 'choice', q: `**${it.x}** нэг эст үү, олон эст үү?`, choices: ['Нэг эст', 'Олон эст'], answer: it.a,
          hints: ['Нэг эст амьд бие маш жижиг — ихэвчлэн микроскопоор л харагдана.', 'Эрхтэнтэй бол олон эст.'], solution: [`${it.x} — ${it.a.toLowerCase()}.`] };
      } },
      { key: 'm3', title: 'Эсийн хуваагдал', gen: R => {
        const n = R.int(2, 6);
        return { type: 'num', unit: 'эс', answer: 2 ** n, q: `Нэг эс хуваагдахад 2 болдог. 1 эс **${n}** удаа дараалан хуваагдвал хэдэн эс болох вэ?`,
          hints: ['Удаа бүрд эсийн тоо 2 дахин нэмэгдэнэ.', `1 → 2 → 4 → … (${n} алхам)`], solution: [Array.from({ length: n + 1 }, (_, k) => 2 ** k).join(' → ') + '.', `Хариу: ${2 ** n} эс.`] };
      } },
    ],
    hard: [
      { key: 'h1', title: 'Микроскопоор', gen: R => {
        const k = R.pick([100, 200, 400, 500]);
        return { type: 'num', unit: 'мм', answer: 0.02 * k, tol: 0.01, q: `Эсийн урт **0,02 мм**. Микроскоп **${k}** дахин томруулбал эс хэдэн мм харагдах вэ?`,
          hints: ['Томруулсан хэмжээ = жинхэнэ хэмжээ × томруулалт.', `0,02 × ${k} = ?`], solution: [`0,02 × ${k} = ${String(0.02 * k).replace('.', ',')} мм.`] };
      } },
      { key: 'h2', title: 'Хэдэн эс багтах вэ?', gen: R => {
        const it = R.pick([{ s: '0,1', n: 10 }, { s: '0,05', n: 20 }, { s: '0,025', n: 40 }, { s: '0,02', n: 50 }, { s: '0,01', n: 100 }]);
        return { type: 'num', unit: 'эс', answer: it.n, q: `1 мм урт шугам дээр **${it.s} мм** урттай эсүүд хэдэн ширхэг эгнэж багтах вэ?`,
          hints: ['Нийт урт ÷ нэг эсийн урт.', `1 ÷ ${it.s} = ?`], solution: [`1 ÷ ${it.s} = ${it.n}.`, `Хариу: ${it.n} эс.`] };
      } },
      { key: 'h3', title: 'Тогтолцоо ба эрхтэн', gen: R => {
        const it = R.pick([
          { q: 'Хоол боловсруулах тогтолцоонд аль эрхтэн ордог вэ?', a: 'Ходоод', w: ['Уушги', 'Зүрх', 'Тархи'] },
          { q: 'Амьсгалын тогтолцооны гол эрхтэн аль вэ?', a: 'Уушги', w: ['Ходоод', 'Бөөр', 'Зүрх'] },
          { q: 'Цусны эргэлтийн тогтолцооны гол эрхтэн аль вэ?', a: 'Зүрх', w: ['Уушги', 'Элэг', 'Ходоод'] },
          { q: 'Мэдрэлийн тогтолцооны гол эрхтэн аль вэ?', a: 'Тархи', w: ['Зүрх', 'Ходоод', 'Уушги'] },
          { q: 'Ургамлын аль эрхтэн хөрснөөс ус шимдэг вэ?', a: 'Үндэс', w: ['Навч', 'Цэцэг', 'Үр'] },
        ]);
        return { type: 'choice', q: it.q, choices: [it.a, ...it.w], answer: it.a,
          hints: ['Тогтолцооны нэр нь ямар ажил хийдгийг хэлж байна.', 'Тэр ажлыг аль эрхтэн хийдэг вэ?'], solution: [`Зөв хариу: ${it.a}.`] };
      } },
    ],
  },
  quiz: [
    { type: 'choice', q: 'Амьд биеийн хамгийн жижиг бүтцийн нэгж юу вэ?', choices: ['Эс', 'Эд', 'Эрхтэн', 'Организм'], answer: 'Эс', explain: 'Бүх амьд бие эсээс тогтоно — эс бол амьдралын хамгийн жижиг нэгж.' },
    { type: 'choice', q: 'Ижил төрлийн эсүүд нийлж юу үүсгэдэг вэ?', choices: ['Эд', 'Эрхтэн', 'Эрхтэн тогтолцоо', 'Организм'], answer: 'Эд', explain: 'Ижил эсүүд нэг үүрэг гүйцэтгэхээр нийлж эд болно.' },
    { type: 'choice', q: 'Зүрх аль түвшинд хамаарах вэ?', choices: ['Эрхтэн', 'Эс', 'Эд', 'Организм'], answer: 'Эрхтэн', explain: 'Зүрх хэд хэдэн эдээс тогтсон эрхтэн.' },
    { type: 'choice', q: 'Аль нь зөв дараалал вэ?', choices: ['Эс → эд → эрхтэн → тогтолцоо → организм', 'Эд → эс → эрхтэн → тогтолцоо → организм', 'Эс → эрхтэн → эд → тогтолцоо → организм', 'Организм → эс → эд → эрхтэн → тогтолцоо'], answer: 'Эс → эд → эрхтэн → тогтолцоо → организм', explain: 'Жижгээс том руу: эс, эд, эрхтэн, эрхтэн тогтолцоо, организм.' },
    { type: 'choice', q: 'Ургамлын эсэд байдаг, амьтны эсэд байдаггүй хэсэг аль вэ?', choices: ['Хлоропласт', 'Бөөм', 'Эсийн бүрхүүл', 'Цитоплазм'], answer: 'Хлоропласт', explain: 'Хлоропласт ургамлын ногоон хэсгийн эсэд байдаг, амьтны эсэд байдаггүй. Ургамал, амьтны ихэнх эсэд бөөм, бүрхүүл, цитоплазм бий.' },
  ],
  summary: [
    'Бүх амьд бие **эсээс** тогтоно; эс — амьдралын хамгийн жижиг нэгж.',
    'Ижил эсүүд → **эд**; хэд хэдэн эд → **эрхтэн**; хамтран ажилладаг эрхтнүүд → **эрхтэн тогтолцоо**.',
    'Бүх тогтолцоо нийлж **организм** болно: эс → эд → эрхтэн → эрхтэн тогтолцоо → организм.',
    'Ургамлын эс **эсийн хана, том вакуольтой**, ногоон хэсгийнх нь эс **хлоропласттай**; амьтны эсэд эдгээр байхгүй. Эсийн хана мөөг, бактерид ч бий.',
    '**Нэг эст** (амёб, бактери) ба **олон эст** (хүн, мод) амьд бие байдаг.',
  ],
  links: [{ title: 'Хүний бие 3D: зүрх', url: 'bie.html#heart', note: 'жинхэнэ зүрх, судсыг эргүүлж үзээд, бусад эрхтэн тогтолцоог нэг нэгээр нь нээ' }],
  glossary: [
    ['Эс', 'Амьд биеийн хамгийн жижиг бүтэц, үйл ажиллагааны нэгж.'],
    ['Эд', 'Ижил хэлбэр, нэг үүрэгтэй эсүүдийн бүлэг.'],
    ['Эрхтэн', 'Хэд хэдэн эдээс тогтож, тодорхой үүрэг гүйцэтгэдэг биеийн хэсэг.'],
    ['Эрхтэн тогтолцоо', 'Нэг ажлыг хамтдаа гүйцэтгэдэг эрхтнүүдийн бүлэг.'],
    ['Организм', 'Бүтэн амьд бие (бие махбод).'],
    ['Бөөм', 'Эсийн үйл ажиллагааг удирддаг хэсэг.'],
    ['Цитоплазм', 'Эсийн доторх хагас шингэн хэсэг.'],
    ['Эсийн хана', 'Эсийн хатуу гадна бүрхүүл. Ургамал, мөөг, бактерийн эсэд бий, амьтны эсэд байхгүй.'],
    ['Хлоропласт', 'Ургамлын ногоон хэсгийн эсэд байдаг ногоон биет — нарны гэрлээр хоол бэлтгэдэг.'],
    ['Вакуоль', 'Ургамлын эсийн шүүсээр дүүрэн том хөндий.'],
  ],
};
