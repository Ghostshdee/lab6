// Хими · 120-р хуудас. Зөвхөн энэ загварын ижил хэмжээтэй дуслууд.
import { THREE, makeStage, h, button, bench, canvasTexture } from './kit.js';

const END = 8, MAX = 12;
const VIEWS = {
  wide:{pos:[.12,2.05,4.8],target:[0,1.13,0]},
  narrow:{pos:[.1,2.05,5.15],target:[0,1.16,0]},
};
const hues = ['#ffda32','#48d98b','#459aff'];
const words = ['Шар','Ногоон','Хөх'];
const states = ['Хүчиллэг','Саармаг','Суурилаг'];
const side = (n,end=END) => n<end ? 0 : n===end ? 1 : 2;
// 25 °C. Эхэнд 40 дуслын эзлэхүүнтэй 0,001 моль/л хүчтэй хүчил.
// Суурь 0,005 моль/л. Индикаторын нөлөөг үл тооцож, нийт эзлэхүүнээр хуваана.
function value(n) {
  if (n === END) return 7;
  const c = .005*Math.abs(END-n)/(40+n);
  return n<END ? -Math.log10(c) : 14+Math.log10(c);
}
const reading = n => value(n).toFixed(2).replace('.',',');

function mount({ stage, overlay, panel, completeLab, sfx }) {
  const S = makeStage(stage, {...VIEWS[window.innerWidth < 700 ? 'narrow' : 'wide'],minDist:2,maxDist:10});
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desk = bench(3.9,2.6);
  desk.position.y = -.04;
  S.scene.add(desk);
  const basic = (color,props={}) => new THREE.MeshBasicMaterial({color,...props});
  const solid = color => new THREE.MeshStandardMaterial({color,roughness:.36});
  function part(geo,mat,x,y,z) {
    const m = new THREE.Mesh(geo,mat);
    m.position.set(x,y,z); S.scene.add(m); return m;
  }
  const cx = -.36;
  const glass = part(new THREE.CylinderGeometry(.7,.7,1.46,48,1,true),
    basic(0xa5deff,{transparent:true,opacity:.17,side:THREE.DoubleSide,depthWrite:false}),cx,.74,0);
  part(new THREE.TorusGeometry(.7,.025,8,48),solid(0xb0e2ff),cx,1.47,0).rotation.x=Math.PI/2;
  const liquid = part(new THREE.CylinderGeometry(.68,.68,1,48),basic(0xffdf5e),cx,.45,0);
  const ripple = part(new THREE.TorusGeometry(.36,.015,6,36),basic(0xffffff),cx,1,0);
  ripple.rotation.x=Math.PI/2;
  for(let i=1;i<=8;i++) part(new THREE.BoxGeometry(i%2?.14:.26,.018,.03),basic(0xffffff),cx,.16*i,.7);
  const tube = part(new THREE.CylinderGeometry(.103,.04,.64,24),solid(0xd6edff),cx,2.16,0);
  const bulb = part(new THREE.SphereGeometry(.16,20,16),solid(0x3b70f3),cx,2.56,0);
  bulb.scale.y=1.4;
  const drop = part(new THREE.SphereGeometry(.093,18,12),basic(hues[2]),cx,1.8,0);
  drop.scale.y=1.35;
  // Өнгөний зааг, тоон хуваарь ба хэмжилтийг нэг дор харуулна.
  const map = canvasTexture(160,640,g=>{
    g.fillStyle='#1c2e55'; g.fillRect(0,0,160,640);
    g.font='bold 36px Arial'; g.textAlign='center'; g.textBaseline='middle';
    for(let i=0;i<=14;i++) {
      const y=600-40*i;
      g.fillStyle=hues[side(i,7)]; g.fillRect(16,y-19,43,38);
      g.fillStyle='white'; g.fillRect(65,y-2,14,4);
      if(i%2===0||i===7) g.fillText(i,114,y);
    }
  });
  part(new THREE.PlaneGeometry(.59,2.36),basic(0xffffff,{map}),1.05,1.23,0);
  const arrow=part(new THREE.ConeGeometry(.1,.22,12),basic(0xffffff),.69,1,0);
  arrow.rotation.z=-Math.PI/2;
  const chip = h('div',{class:'stage-chip'});
  const meter = h('b');
  overlay.append(chip,h('div',{class:'stage-big'},h('small',null,'pH'),meter));
  const more = button('💧 Нэг дусал',add,'btn primary');
  const info = h('div',{class:'classify','aria-live':'polite'});
  const question = h('div',{class:'classify'});
  const log = h('div',{class:'disc'});
  const reset = button('Эхнээс',start,'btn ghost');
  panel.append(h('div',{class:'row'},more,reset),info,question,log);
  let n=0, time=1, solved=false;
  function animate() {
    const t=Math.min(1,time/.48);
    const height=.82*(40+n)/40;
    const falling=t<.62;
    const k=falling ? n-1 : n;
    liquid.scale.y=height; liquid.position.y=.02+height/2;
    liquid.material.color.set(k===0 ? 0xbee9fa : hues[side(k)]);
    arrow.position.y=1.23+(value(k)-7)*2.36/16;
    drop.visible=falling;
    drop.position.y=1.8-(1.8-height)*Math.min(1,t/.62)**2;
    ripple.visible=!falling && t<1;
    ripple.position.y=height+.045;
    ripple.scale.setScalar(Math.max(.01,(t-.62)*4));
  }
  S.onTick(dt=>{if(time<.48){time+=dt;animate();}});
  S.onPick(()=>[glass,liquid,tube,bulb],add);
  function start() {
    n=0; solved=false; time=1;
    question.replaceChildren(); draw();
  }
  function add() {
    if(n>=MAX) return;
    n++; time=reduced?1:0;
    if(n===END) sfx.ok(); else sfx.click();
    draw();
    if(n===END+1) conclude();
  }
  function conclude() {
    const feedback=h('p',{class:'bad-line','aria-live':'polite'});
    const choices=['Суурь илүүдсэн','Хүчил илүүдсэн','Саармаг хэвээр үлдсэн'];
    question.replaceChildren(h('p',{class:'classify-q'},'Найм дахь дусалд ногоон байснаа дараагийн дусалд яагаад хөх болов?'),
      h('div',{class:'choices'},...[1,2,0].map(i=>button(choices[i],()=>{
        if(i!==0) { sfx.bad(); feedback.textContent='9 дуслын дараах pH-ийг 7-той харьцуулаарай.'; return; }
        if(solved) return;
        solved=true; sfx.ok();
        question.replaceChildren(h('p',{class:'good-line'},'✓ Яг 8 дусалд pH 7 болсон. Ес дэх дуслаар суурь илүүдэж, pH 7-оос давлаа.'));
        completeLab();
      },'choice'))),feedback);
  }
  function draw() {
    animate();
    const color=k=>k ? words[side(k)] : 'Өнгөгүй';
    const tip=n===0?'Хөх дусалд суурь ба индикатор бий. Эхний дуслыг нэмээрэй.':
      n<END?'Хүчил илүүдэлтэй хэвээр. Нэг нэгээр нь нэмж, pH хэрхэн өөрчлөгдөхийг хараарай.':
      n===END?'Саармаг цэгт хүрлээ! Дахиад нэг дусал нэмбэл юу болох бол?':
      n<MAX?'Одоо 8 ба 9 дэх дуслын хэмжилтийг харьцуулаарай.':'Дусаагуур хоосорлоо. Хүсвэл эхнээс нь туршаарай.';
    chip.textContent=n+' дусал · '+color(n);
    meter.textContent=reading(n);
    info.textContent=states[side(n)]+' орчин. '+tip;
    more.disabled=n===MAX;
    question.hidden=n<=END;
    log.replaceChildren(h('table',{style:'font-size:.82rem;overflow-wrap:anywhere'},h('thead',null,h('tr',null,...['Дусал','pH','Өнгө','Орчин'].map(x=>h('th',null,x)))),
      h('tbody',null,...Array.from({length:n+1},(_,i)=>{
        const k=n-i;
        return h('tr',{class:k===END?'on':null},h('td',null,k),h('td',null,reading(k)),
          h('td',null,h('i',{style:'background:'+(k?hues[side(k)]:'transparent')}),color(k)),h('td',null,states[side(k)]));
      }))));
  }
  start();
  return ()=>S.dispose();
}

const topics = ['Орчныг таних','Өнгийг олох','Үлдсэн бодис'];
const surplus = ['Хүчил','Аль нь ч үгүй','Суурь'];
const answers = [states,words,surplus];
const prompts = ['Орчин ямар вэ?','Индикатор ямар өнгөтэй вэ?','Хүчил, суурийн аль нь илүүдсэн бэ?'];
const guide = 'Манай загварт хүчил илүү бол шар, тэнцвэл ногоон, суурь илүү бол хөх.';
const compare = (n,end) => n+(n<end?' < ':n>end?' > ':' = ')+end;
function series(level,items,make) {
  return items.map((title,i)=>({title,key:level+(i+1),gen:R=>make(R,i)}));
}
function choice(q,i,k,why) {
  return {type:'choice',q,choices:answers[i],answer:answers[i][k],hints:['Эхлээд саармаг цэгийг олоорой.',guide],
    solution:[why,states[k]+' орчин. '+guide,'Хариу — '+answers[i][k]+'.']};
}
const practice = {
  easy:series('e',topics,(R,i)=>{
    const p=R.pick([3,4,7,10,11]);
    return choice('Индикатортой уусмалын **pH '+p+'** байв. '+prompts[i],i,side(p,7),'pH-ийг 7-той харьцуулбал '+compare(p,7)+'.');
  }),
  mid:series('m',topics,(R,i)=>{
    const n=R.int(1,12);
    return choice('Лабд **8 дусалд** саармаг болсон. Эхнээс нь **'+n+' дусал** нэмсэн үеийг бодъё. '+prompts[i],
      i,side(n),'Нэмсэн ба хэрэгтэй дуслын тоог харьцуулъя. '+compare(n,8)+'.');
  }),
  hard:series('h',['Хэд дутсан бэ?','Хэд илүүдсэн бэ?','Хоёр удаа нэмбэл'],(R,i)=>{
    const end=R.int(6,15), a=R.int(1,end-2), b=R.int(1,end-a-1);
    const data='Өөр туршилтад **'+end+' дусалд** саармаг болно. ';
    const used=i===0?a:i===1?end+a:a+b;
    const q=i===2?'Эхлээд '+a+', дараа нь '+b+' дусал нэмэв. Дахиад хэд хэрэгтэй вэ?':
      used+' дусал нэмэв. Хэдэн дусал '+(i?'илүүдсэн':'дутсан')+' бэ?';
    const diff=Math.abs(used-end);
    return {type:'num',q:data+q,answer:diff,unit:'дусал',
      hints:['Нийт нэмсэн дуслаа тоол.','Хэрэгтэй дуслын тоог нэмсэн дуслын тоотой харьцуулж, зөрүүг ол.'],
      solution:['Нийт '+(i===2?a+' + '+b+' = ':'')+used+' дусал нэмсэн.',
        Math.max(end,used)+' − '+Math.min(end,used)+' = '+diff+' дусал '+(i===1?'илүүдсэн.':'дутсан.')]};
  }),
};

export default {
  id:'h-3-3',chapter:'Бүлэг 3. Материалын өөрчлөлт',title:'Саармагжих үзэгдэл, түүний хэрэглээ',
  intro:'Нэг л дусал нэмэхэд өнгө эрс өөрчлөгдөж болох уу? Дусаагуураа аваад шар өнгө хэзээ ногоон болохыг хамт ажиглая.',
  goals:['Хүчилд суурь нэмэхэд pH хэрхэн өөрчлөгдөхийг ажиглах','Саармаг болсон ба суурь илүүдсэн үеийг ялгах','Саармагжих үзэгдлийг ахуйтай холбох'],
  lab:{mount,alt:'Хүчилтэй аяга, индикатортой суурь бүхий дусаагуур, pH харуулах хуваарь',
    hint:'**Нэг дусал** товч эсвэл дусаагуурыг товшоорой. Ногоон болмогц pH-ийг уншаад **дахиад нэг** дусал нэмээрэй. Өнгө яагаад солигдсоныг тайлбарлаж од аваарай. Хүчил, суурийг зөвхөн дэлгэц дээр холино — гэртээ бүү оролдоорой.'},
  concepts:[
    {icon:'⚖️',title:'Саармагжих урвал',text:'Хүчил, суурь хоорондоо урвалд ороход хүчиллэг ба суурилаг шинж нь сулардаг. Манай туршилтад давсны хүчил натрийн гидроксидтой урвалд орж **хоолны давс, ус** үүсгэнэ.'},
    {icon:'💧',title:'Яагаад дуслаар нэмдэг вэ?',text:'Нэг дор ихийг нэмбэл ногоон болох үеийг алдаж магадгүй. Эхэнд хүчил илүү. Дусал бүрээр хүчил багасаж, pH өснө.'},
    {icon:'🟢',title:'Өнгийг тоотой тулга',text:'Дусаагуурт **бромтимолын хөх** гэдэг индикатор бий. pH нь 6 буюу түүнээс бага бол шар, 7 орчимд ногоон, 7,6 буюу түүнээс их бол хөх болно. Ногоон өнгө дангаараа яг 7 гэдгийг батлахгүй.'},
    {icon:'📈',title:'Саармаг цэг',text:'25 °C-д саармаг уусмалын **pH 7**. Манай загварт найм дахь дуслаар хүчил, суурь хоёрын аль нь ч илүүдэхгүй. Дараагийн дуслаар суурь илүүднэ.'},
    {icon:'🧪',title:'Заавал найман дусал уу?',text:'Ямар бодисоос хэр их авсан, уусмал хэр өтгөн байсан, дусал хэр томоос хамаарна. Өөр хүчил, суурь яг таарч урвалд орсон ч pH нь 7-оос өөр байж болно. Зөвхөн дэлгэц дээр туршаарай.'},
  ],
  facts:[
    {label:'Тариалангийн хөрс',text:'Хөрс хэт хүчиллэг байвал тариаланч хөрсөө шинжлүүлээд тохирох хэмжээгээр нунтаг шохойн чулуу нэмдэг. Ингэхэд хүчиллэг нь багасна.',note:'Ургамал бүрд тохирох pH өөр.'},
    {label:'Шүдний оо',text:'Шүлс аманд үүссэн хүчлийг саармагжуулахад тусалдаг. Хүнсний сод агуулсан зарим шүдний оо ч ийм үйлчилгээтэй.'},
    {label:'Шоргоолж, хамхуул',text:'Зарим шоргоолж хүчил ялгаруулдаг. Хамхуулын хатгуур үсэнд олон төрлийн бодис бий. Тиймээс хорсолтыг зөвхөн хүчлээр тайлбарлаж болохгүй.',note:'Шоргоолж хазаж, хамхуул хатгавал том хүнд хэлээрэй. Хүчтэй хавдах, амьсгал давчдах бол эмчид хандаарай.'},
  ],
  examples:[
    {title:'Ногоон дээр зогсъё',steps:['Найм дахь дусалд pH 7 болжээ.','Таван дусал нэмсэн бол дахиад хэдэн дусал хэрэгтэй вэ?','8 − 5 = **3 дусал**. Дусал бүрийн дараа өнгөө ажиглана.']},
    {title:'Хэтрүүлсэн үү?',steps:['Арван дусал нэмэхэд уусмал хөх болжээ.','10 − 8 = **2 дусал** илүүдсэн.','Суурь илүүдсэн учир pH нь 7-оос их байна.']},
  ],
  practice,
  quiz:[
    {type:'choice',q:'Хүчилд суурь дусаахад эхлээд юу өөрчлөгдсөн бэ?',choices:['pH өссөн','pH буурсан','pH хэвээр байсан'],answer:'pH өссөн',explain:'Хүчлийн хэмжээ багасахад pH өссөн.'},
    {type:'num',q:'25 °C-д саармаг уусмалын pH хэд вэ?',answer:7,explain:'Энэ температурт pH 7 бол саармаг.'},
    {type:'choice',q:'Манай лабд суурь илүүдэхэд ямар өнгө ажиглагдсан бэ?',choices:words,answer:'Хөх',explain:'Дахин нэг дусал нэмэхэд pH 7,6-аас давсан.'},
    {type:'num',q:'Зургаан дусалд саармаг болдог туршилтад есөн дусал нэмбэл хэд илүүдэх вэ?',answer:3,explain:'9 − 6 = 3 дусал.'},
    {type:'choice',q:'Хэт хүчиллэг хөрсөнд шохойн чулуу нэмэхэд юу болох вэ?',choices:['Хүчиллэг багасна','Хүчиллэг нэмэгдэнэ','Заавал pH 7 болно'],answer:'Хүчиллэг багасна',explain:'Шохойн чулуу хөрсний хүчлийг саармагжуулна.'},
  ],
  summary:['Энэ туршилтад хүчил ба суурь урвалд орж давс, ус үүсэв.','Шар → ногоон → хөх. pH 7-д саармаг, 7-оос их бол суурилаг.','Тохирох хэмжээг олохын тулд бага багаар нэмнэ.'],
  glossary:[['Саармагжих','Хүчил, суурь хоорондоо урвалд орох.'],['Илүүдэл','Урвалд оролгүй үлдсэн хэсэг.'],['Бромтимолын хөх','Саармаг орчимд ногоон харагддаг индикатор.']],
};
