// Хими · 111-р хуудас. Өмнөх хичээлийн SUBS нь модуль дотроо хаалттай.
// Нэр, дараалал, утгыг хоёр хичээлд ижил байгааг шалгах скрипт бий.
import { THREE, makeStage, h, button, bench, canvasTexture } from './kit.js';

const SUBS = [
  ['Нимбэгний шүүс', 2.2, 0xffe782], ['Цэвэр ус', 7, 0xbceaff], ['Савантай ус', 10, 0xbfddff],
  ['Хоолны цуу', 2.9, 0xffedc6], ['Содын уусмал', 8.3, 0xe9f4ff], ['Кола', 2.5, 0x683821],
  ['Хоолны давсны уусмал', 7, 0xc2edff], ['Айраг', 3.9, 0xfffbeb], ['Шохойн ус', 12.4, 0xdeeeff],
];
const names = ['Лакмусын цаас', 'Фенолфталейн', 'Улаан байцааны шүүс'];
const colors = {
  'Улаан': '#ff394b', 'Нил ягаан': '#a875fc', 'Хөх': '#4385ff', 'Өнгөгүй': null,
  'Бүдэг ягаан': '#ffbfdc', 'Ягаан': '#ff369b', 'Улаан ягаан': '#df418a',
  'Хөх ногоон': '#13cdc3', 'Шар ногоон': '#c6e646',
};
// Зөвхөн дээрх есөн сорьцод, дөнгөж шалгасан үеийн ойролцоо өнгө.
function shade(i, p) {
  if (i === 0) return p < 4.7 ? 'Улаан' : p > 8.2 ? 'Хөх' : 'Нил ягаан';
  if (i === 1) return p < 8.2 ? 'Өнгөгүй' : p < 10 ? 'Бүдэг ягаан' : 'Ягаан';
  return p < 3 ? 'Улаан' : p < 5 ? 'Улаан ягаан' : p === 7 ? 'Нил ягаан'
    : p < 9 ? 'Хөх' : p < 12 ? 'Хөх ногоон' : 'Шар ногоон';
}
const ph = p => String(p).replace('.', ',');
const VIEWS = {
  wide: { pos: [0, 3.45, 3.1], target: [0, 0.36, 0] },
  narrow: { pos: [0, 3.75, 3.25], target: [0, 0.46, 0] },
};

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const S = makeStage(stage, { ...VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'], minDist: 2, maxDist: 9 });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desk = bench(3.5, 3.45);
  desk.position.y = -0.04;
  S.scene.add(desk);
  function mesh(parent, geo, color, pos, props = {}) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, ...props }));
    m.position.set(...pos);
    parent.add(m);
    return m;
  }
  const cups = SUBS.map(([, , tint], k) => {
    const g = new THREE.Group();
    g.position.set(k % 3 - 1, 0, Math.floor(k / 3) - 1);
    S.scene.add(g);
    mesh(g, new THREE.CylinderGeometry(.31,.27,.48,32,1,true), 0xb5dfff, [0,.24,0],
      { transparent:true, opacity:.22, side:THREE.DoubleSide, depthWrite:false });
    mesh(g, new THREE.TorusGeometry(.31,.013,6,32), 0xbfeaff, [0,.48,0]).rotation.x = Math.PI/2;
    const liquid = mesh(g, new THREE.CylinderGeometry(.285,.26,.29,32), tint, [0,.16,0]);
    const strip = mesh(g, new THREE.BoxGeometry(.15,.46,.028), 0xfff4d9, [.1,.6,0]);
    const tip = mesh(g, new THREE.BoxGeometry(.15,.19,.03), colors['Нил ягаан'], [.1,.29,0]);
    const map = canvasTexture(80,80,ctx => {
      ctx.fillStyle = '#14224b'; ctx.beginPath(); ctx.arc(40,40,39,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = 'white'; ctx.font = 'bold 56px Arial'; ctx.textAlign = 'center'; ctx.fillText(k+1,40,59);
    });
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest:false }));
    tag.scale.set(.24,.24,1); tag.position.set(-.26,.3,.26); tag.renderOrder = 5; g.add(tag);
    return { g, liquid, strip, tip };
  });
  const ring = mesh(S.scene, new THREE.TorusGeometry(.35,.02,6,36), 0xffda45, [0,.03,0]);
  ring.rotation.x = Math.PI/2;
  const pipette = new THREE.Group();
  S.scene.add(pipette);
  mesh(pipette, new THREE.CylinderGeometry(.065,.025,.38,16), 0xe1edff, [0,.19,0]);
  const bulb = mesh(pipette, new THREE.SphereGeometry(.082,16,12), 0x7556ee, [0,.44,0]);
  const drop = mesh(S.scene, new THREE.SphereGeometry(.058,14,10), 0x9662dd, [0,0,0]);
  drop.scale.y = 1.35;

  const seen = names.map(() => new Set());
  let index = 0, active = -1, elapsed = 1, passed = false;
  const chip = h('div', { class:'stage-chip' });
  overlay.append(chip);
  const tabs = h('div', { class:'mat-grid', style:'grid-template-columns:1fr 1.15fr 1fr;overflow-wrap:anywhere' });
  const grid = h('div', { class:'mat-grid', style:'overflow-wrap:anywhere' });
  const note = h('div', { class:'classify', 'aria-live':'polite' });
  const ask = h('div', { class:'classify', style:'display:grid;gap:6px' });
  const results = h('div', { class:'disc', style:'min-width:0;overflow-wrap:anywhere' });
  panel.append(tabs,grid,note,ask,results);
  function paint() {
    const t = Math.min(1,elapsed/.55);
    pipette.visible = index !== 0 && active >= 0;
    drop.visible = pipette.visible && t < .55;
    ring.visible = active >= 0;
    if (active >= 0) {
      const {x,z} = cups[active].g.position;
      ring.position.set(x,.03,z);
      pipette.position.set(x,.79,z);
      drop.position.set(x,.78-.48*Math.min(1,t/.55)**2,z);
      bulb.material.color.set(index === 1 ? 0x66bdff : 0xa468fd);
      drop.material.color.copy(bulb.material.color);
    }
    cups.forEach(({liquid,strip,tip},k) => {
      const [,p,tint] = SUBS[k], tested = seen[index].has(k);
      const f = k === active ? t : 1;
      const color = colors[shade(index,p)];
      liquid.material.color.set(tested && index && color && f >= .55 ? color : tint);
      strip.visible = tip.visible = tested && index === 0;
      const dy = f < .6 ? .42 - f*.9 : -.12 + (f-.6)*.7;
      strip.position.y = .6 + dy; tip.position.y = .29 + dy;
      tip.material.color.set(f < .5 ? colors['Нил ягаан'] : color || 0xffffff);
    });
  }
  S.onTick(dt => { if (elapsed < .55) { elapsed += dt; paint(); } });
  function test(k) {
    active = k;
    seen[index].add(k);
    elapsed = reduced ? 1 : 0;
    sfx.click(); draw();
  }
  S.onPick(() => cups.map(c => c.g), hit => test(cups.findIndex(c => c.g === hit.object.parent)));
  function conclude() {
    if (passed) return;
    const feedback = h('p', { class:'bad-line', 'aria-live':'polite' });
    ask.replaceChildren(h('p', {class:'classify-q'}, 'Цуу, цэвэр ус хоёрт фенолфталейн өнгөгүй үлдлээ. Юу гэж дүгнэх вэ?'),
      ...['Хоёулаа саармаг.', 'Зөвхөн энэ өнгөөр хоёрыг ялгах боломжгүй.', 'Хоёулаа хүчиллэг.'].map((a,i) =>
        button(a, () => {
          if (i !== 1) { sfx.bad(); feedback.textContent = 'Цууны ба усны pH-ийг харьцуул. Лакмусын өнгө ижил байна уу?'; return; }
          passed = true; sfx.ok();
          ask.replaceChildren(h('p',{class:'good-line'},'✓ Цуу хүчиллэг, ус саармаг. Лакмусын цаас энэ хоёрыг улаан, нил ягаан өнгөөр ялгаж харууллаа.'));
          completeLab();
        }, 'choice')), feedback);
  }
  function draw() {
    paint();
    const n = seen.reduce((v,s) => v+s.size,0);
    chip.textContent = active < 0 ? (index ? 'Аяга товшиж дусаа' : 'Аяга товшиж цаасаа дүр') : (active+1)+' · '+shade(index,SUBS[active][1]);
    tabs.replaceChildren(...names.map((name,i) => h('button',{ type:'button', class:'mat'+(i===index?' on':''),
      'aria-pressed':String(i===index), onclick:() => { index=i; active=-1; sfx.click(); draw(); } },name+' '+seen[i].size+'/9')));
    grid.replaceChildren(...SUBS.map(([name],k) => button((k+1)+'. '+name+(seen[index].has(k)?' ✓':''), () => test(k),
      'mat'+(active===k?' on':'')+(seen[index].has(k)?' done':''))));
    note.textContent = n+'/27 · '+(active < 0 ? 'Индикатор бүрийг тусдаа шинэ сорьцод туршина.' :
      SUBS[active][0]+' · pH '+ph(SUBS[active][1])+' · '+names[index]+' — '+shade(index,SUBS[active][1]).toLowerCase()+'.')+
      (seen[index].size===9 && n<27 ? ' Дараагийн индикатороо сонго.' : '');
    ask.style.display = n < 27 ? 'none' : 'grid';
    if (n === 27) conclude();
    results.replaceChildren(h('table',{style:'table-layout:fixed;font-size:.78rem'},
      h('thead',null,h('tr',null,...['Сорьц','Лакмус','Фенолфталейн','Байцаа'].map(t => h('th',{style:'padding:4px'},t)))),
      h('tbody',null,...SUBS.map(([name,p],k) => h('tr',{class:k===active?'on':null},
        h('td',{style:'padding:4px'},(k+1)+'. '+name,h('br'), 'pH '+ph(p)),
        ...seen.map((set,i) => {
          const word = shade(i,p);
          return h('td',{style:'padding:4px'},set.has(k) ? [h('i',{style:'display:block;background:'+(colors[word]||'transparent')}),word] : '—');
        }))))), h('p',{class:'disc-note'},'Өнгө нь индикаторынх. Жинхэнэ сорьцын өөрийн өнгө (жишээ нь коланы бор) индикаторын өнгийг харахад саад болж болно.'));
  }
  draw();
  return () => S.dispose();
}

const kinds = ['Хүчиллэг','Саармаг','Суурилаг'];
const kind = p => kinds[p < 7 ? 0 : p === 7 ? 1 : 2];
const rule = ['Эдгээр сорьцод лакмус хүчиллэг орчинд улаан, саармаг орчинд нил ягаан, суурилаг орчинд хөх болсон.',
  'Фенолфталейн pH 8,2 орчмоос ягаан туяатай болж эхэлнэ.',
  'Байцааны шүүс энэ туршилтад улаанаас нил ягаан, хөх, хөх ногоон, шар ногоон руу шилжинэ.'];
const sample = ([name,p]) => name+' (pH '+ph(p)+')';
function task(key,title,gen) { return {key,title,gen}; }
function problem(q,choices,answer,hint,why) {
  return { type:'choice',q,choices,answer,hints:['Хүснэгтийн тохирох мөр, баганыг олоорой.',hint],solution:[why,'Хариу — '+answer+'.'] };
}
const practice = {
  easy: names.map((name,i) => task('e'+(i+1),name,R => {
    const s = R.pick(SUBS);
    return problem(sample(s)+' сорьцод **'+name.toLowerCase()+'** ямар өнгөтэй харагдсан бэ?',
      [...new Set(SUBS.map(x => shade(i,x[1])))],shade(i,s[1]),rule[i],kind(s[1])+' сорьц. '+rule[i]);
  })),
  mid: names.map((name,i) => task('m'+(i+1),name+' — сорьцыг ол',R => {
    const s = R.pick(SUBS), word = shade(i,s[1]);
    const others = R.shuffle(SUBS.filter(x => shade(i,x[1]) !== word)).slice(0,2);
    return problem('Аль сорьцод **'+name.toLowerCase()+'** '+word.toLowerCase()+' байсан бэ?',
      [s,...others].map(sample),sample(s),rule[i],[s,...others].map(x => x[0]+' — '+shade(i,x[1])).join('. ')+'.');
  })),
  hard: names.map((name,i) => task('h'+(i+1),name+' — өнгийг харьцуул',R => {
    const a = R.pick(SUBS), b = R.pick(SUBS.filter(x => x !== a));
    const x = shade(i,a[1]), y = shade(i,b[1]);
    const choices = ['Ялгаж чадна','Ялгаж чадахгүй'];
    return problem(sample(a)+' ба '+sample(b)+'. **'+name.toLowerCase()+'** хэрэглэвэл индикаторын өнгөөр нь энэ хоёр сорьцыг ялгаж чадах уу?',
      choices,choices[Number(x===y)],rule[i],a[0]+' — '+x+'. '+b[0]+' — '+y+'.');
  })),
};

export default {
  id:'h-3-2', chapter:'Бүлэг 3. Материалын өөрчлөлт', title:'Индикатор',
  intro:'Өмнөх хичээлээр pH-ийг нь хэмжсэн есөн сорьцоо санаж байна уу? Энэ удаа тоог нь халхаллаа гэж бодъё. Зөвхөн өнгөөр нь цууг уснаас ялгаж чадах болов уу?',
  goals:['Гурван индикаторын өнгийг ажиглах','Өнгийг pH-тай харьцуулах','Нэг өнгөнөөс ямар дүгнэлт хийж болохыг тайлбарлах'],
  lab:{mount,alt:'Дугаарласан есөн аяганд лакмусын цаас дүрж, шингэн индикатор дусаах ширээ',
    hint:'**Индикатор** сонгоод есөн аягаа нэг нэгээр нь товшоорой. Өөр индикатор сонгоход шинэ сорьцууд гарна. **27 нүдийг** бөглөөд цуу, усны тухай асуултад хариулбал од авна.'},
  concepts:[
    {icon:'🎨',title:'Индикатор',text:'Уусмалын pH өөрчлөгдөхөд өнгөө хувиргадаг бодисыг **индикатор** гэнэ. Индикатор бүр өөр өөр заагт өнгөө сольдог.'},
    {icon:'📏',title:'Өмнөх хэмжилт',text:'25 °C-д **pH 7** бол саармаг. 7-оос бага бол хүчиллэг, их бол суурилаг. Яг хэд болохыг мэдэхэд мэдрэгч хэрэгтэй.'},
    {icon:'📄',title:'Лакмусын цаас',text:'Нил ягаан цаасны үзүүрийг ажиглаарай. '+rule[0]+' Өнгө нь pH 4,7–8,2 орчимд аажмаар шилждэг.'},
    {icon:'💧',title:'Фенолфталейн',text:rule[1]+' pH 10 орчимд өнгө тодорно. Содын уусмалд бүдэг туяа бараг анзаарагдахгүй байж болно. Хүчиллэг болон саармаг сорьцод өнгөгүй үлдэнэ.'},
    {icon:'🥬',title:'Байгалийн индикатор',text:'Улаан байцааны өнгийг **антоциан** гэдэг бодисууд үүсгэдэг. Шүүсний өнгө уусмалаас хамаарч хувирна. Хүснэгтэд ойролцоо өнгийг үзүүлэв.'},
  ],
  facts:[
    {label:'Өнгөгүй гэдэг нь юу гэсэн үг вэ?',text:'Коланд фенолфталейн өнгөгүй үлдлээ ч кола бор хэвээрээ. Бид **индикаторын** өнгийг тэмдэглэдэг.'},
    {label:'Яагаад шинэ сорьц авдаг вэ?',text:'Өмнөх индикаторын өнгө дараагийн өнгөтэй холилдож болно. Иймээс тус бүрд шинэ сорьц авна. Сорьцыг амсаж шалгахгүй.'},
    {label:'Хэзээ ажигласан бэ?',text:'Хүснэгтэд дөнгөж дусаасан үеийг харуулав. Маш суурилаг орчинд фенолфталейны ягаан өнгө аажмаар бүдгэрч болно.'},
  ],
  examples:[
    {title:'Хоёр улаан үзүүр',steps:['Нимбэгний шүүс ба цуунд лакмус улаан болжээ.','Хоёулаа хүчиллэг. pH нь ижил гэсэн үг үү?','Хэмжилтээр **2,2 ба 2,9** гарсан. Ижил өнгө өөр өөр утгыг илэрхийлж болно.']},
    {title:'Бүдэг туяа',steps:['Содын уусмалын pH нь **8,3**.','Энэ нь фенолфталейны өнгө солигдож эхлэх заагтай ойр.','Бүдэг ягаан туяаг олж харахад хэцүү бол мэдрэгчийн утгатай тулгаарай.']},
  ],
  practice,
  quiz:[
    {type:'choice',q:'Аль нь байгалийн индикатор вэ?',choices:['Улаан байцааны шүүс','Цэвэр ус','Хоолны давсны уусмал'],answer:names[2],explain:'Байцааны өнгөт бодис pH-аас хамаарч өнгөө өөрчилдөг.'},
    {type:'choice',q:'Цуунд нил ягаан лакмус ямар өнгөтэй болох вэ?',choices:['Улаан','Хөх','Шар'],answer:'Улаан',explain:'Цуу хүчиллэг тул лакмус улайна.'},
    {type:'choice',q:'Аль хоёр сорьцод фенолфталейн өнгөгүй үлдэх вэ?',choices:['Цуу ба цэвэр ус','Цуу ба савантай ус','Цэвэр ус ба шохойн ус'],answer:'Цуу ба цэвэр ус',explain:'Цуу болон усны pH хоёулаа 8,2-оос бага.'},
    {type:'choice',q:'Савантай усны pH 10 бол ямар орчин бэ?',choices:kinds,answer:'Суурилаг',explain:'10 нь 7-оос их.'},
    {type:'choice',q:'Хоёр сорьцод лакмус улаан болжээ. pH нь заавал ижил үү?',choices:['Тийм','Үгүй'],answer:'Үгүй',explain:'Нимбэгний шүүс, цууны хэмжилтийг санаарай.'},
  ],
  summary:['Өнгө өөрчлөгдөх зааг индикатор бүрд өөр.','Фенолфталейн өнгөгүй байхад дан ганц өнгөөр саармаг гэж дүгнэж болохгүй.','Шинэ сорьц авч өөр индикатороор шалгаж болно.'],
  glossary:[['Сорьц','Шалгахаар авсан багахан хэсэг.'],['Индикатор','Энд уусмалын pH-аас хамааран өнгөө хувиргадаг бодис.'],['Антоциан','Улаан байцаа зэрэг ургамлын өнгөт бодис.']],
};
