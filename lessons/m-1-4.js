import {THREE as T, button, canvasTexture} from './kit.js';
import {task,problem} from './math3d.js';
import {workshop} from './workshop.js';

const digits=n=>String(n).split('').map(Number);
const sum=n=>digits(n).reduce((a,b)=>a+b,0);
const tail=(n,d)=>String(n).slice(d===4?-2:-3);
const yesNo=['Тийм','Үгүй'];
const answer=(n,d)=>fits(n,d)?'Тийм':'Үгүй';
const fits=(n,d)=>d===6?n%2===0&&sum(n)%3===0:Number(tail(n,d))%d===0;
const rule=d=>d===6?'Тоо тэгш үү? Цифрүүдийн нийлбэр нь 3-т хуваагдах уу?':
  'Сүүлийн '+(d===4?'хоёр':'гурван')+' цифрээр үүссэн тоог шалгаарай.';
function clue(n,d) {
  return d===6?(n%2?'Сондгой':'Тэгш')+' · '+digits(n).join(' + ')+' = '+sum(n):
    'Сүүлийн '+(d===4?'хоёр':'гурван')+' орон · '+tail(n,d);
}
function explain(n,d) {
  const a=d===6?sum(n):Number(tail(n,d)), b=d===6?3:d;
  return (d===6?(n%2?'Сондгой. ':'Тэгш. ')+'Цифрүүдийн нийлбэр ':'')+
    a+' = '+b+' × '+Math.floor(a/b)+(a%b?' + '+a%b:'')+'. '+n+' нь '+d+(d===4?'-т':'-д')+(fits(n,d)?' хуваагдана.':' хуваагдахгүй.');
}
const rounds=[[27316,4],[27316,8],[41325,6],[41326,6],[41328,6],[53008,8]].map(([n,d])=>({
  n,d,label:d===6?'Хоёр нөхцөл':d===4?'Сүүлийн хоёр орон':'Сүүлийн гурван орон',ask:n+' тоо '+d+(d===4?'-т':'-д')+' хуваагдах уу?'
}));
rounds.push({n:32130,d:8,label:'Нууц код · 3213□',ask:'3213□ тоог 8-д хуваагддаг болгохын тулд ямар цифр тавих вэ?',choices:[2,8,6]});
const mount=workshop(rounds,({box,row,log,sfx,check,reduced})=>{
  box(0x334b86,0,0,-.65,12,3.6,1);
  box(0x111d3c,0,0,-.14,11.5,3.12,.2);
  for(const y of [-1.66,1.66]) box(0x60eaff,0,y,-.11,9.4,.08,.12);
  const slots=Array.from({length:5},(_,i)=>{
    const tile=box(0x375494,(i-2)*2.12,0,.2,1.94,2.54,.66);
    tile.material=tile.material.clone();
    const map=canvasTexture(128,160,()=>{});
    const face=new T.Mesh(new T.PlaneGeometry(.92,.92),new T.MeshBasicMaterial({map,transparent:true}));
    face.position.z=.51;
    tile.add(face);
    return {tile,map};
  });
  let r,lit,time;
  function show(n,missing=false) {
    slots.forEach(({tile,map},i)=>{
      const active=lit&&(r.d===6||i>=(r.d===4?3:2));
      const g=map.image.getContext('2d');
      g.clearRect(0,0,128,160);
      g.fillStyle=active?'#102045':'#ffffff';
      g.font='900 120px system-ui';
      g.textAlign='center';
      g.fillText(missing&&i===4?'?':String(n)[i],64,123);
      map.needsUpdate=true;
      tile.material.color.set(active?(r.d===6&&i<4?0x59e6ff:0xffc443):0x375494);
      tile.material.emissive.set(active?(r.d===6&&i<4?0x125774:0x965400):0);
    });
    log.textContent=!lit?'Тоогоо машинд оруулаарай':missing?'Сүүлийн гурван орон · 13□':clue(n,r.d);
  }
  function scan() {
    if(lit) return;
    lit=true; time=0; sfx.switch();
    show(r.n,!!r.choices);
    row.replaceChildren(...(r.choices||yesNo).map(v=>button(v,()=>{
      const n=r.choices?r.n+v:r.n;
      if(r.choices) show(n);
      const ok=r.choices?fits(n,r.d):v===answer(n,r.d);
      check(ok,ok?explain(n,r.d):r.choices?tail(n,8)+' нь 8-д хуваагдахгүй. Өөр цифр туршаарай.':
        r.d===6?'Хоёр нөхцөл зэрэг биелэх ёстой. Тэгш үү? Нийлбэр нь 3-т хуваагдах уу?':rule(r.d)+' Үржүүлэхийн хүрдээ санаарай.');
    },'choice')));
    row.style.gridTemplateColumns=r.choices?'':'repeat(2,minmax(0,1fr))';
  }
  return {
    start(round) {
      r=round; lit=false; time=1;
      show(r.n,!!r.choices);
      row.replaceChildren(button('Машинд оруулах',scan,'btn primary math-scan math-jump'));
    },
    touch:scan,
    tick(dt) {
      time+=dt;
      slots.forEach(({tile},i)=>{
        const t=Math.min(1,Math.max(0,(time-i*.055)*3));
        tile.rotation.x=reduced?0:-.6*Math.sin(Math.PI*t);
      });
    }
  };
});

function test(R,d) {
  const n=R.int(50,1200)*d+R.pick([0,0,0,1,2,d/2]);
  return problem('**'+n+'** тоо '+d+(d===4?'-т':'-д')+' хуваагдах уу?',answer(n,d),
    [rule(d),clue(n,d)],[clue(n,d),explain(n,d)],yesNo);
}
function code(R,d) {
  const prefix=R.int(100,999), n=prefix*10;
  const options=Array.from({length:10},(_,i)=>i);
  const good=options.filter(v=>fits(n+v,d));
  return problem(prefix+'□ тоо '+d+(d===4?'-т':'-д')+' хуваагдах ёстой. Нүдэнд тохирох хамгийн бага цифр хэд вэ?',good[0],
    [rule(d),'Тэгээс эхлэн тэгш цифрүүдийг туршаарай.'],[good.length===1?'Зөвхөн '+good[0]+' тохирно.':good.join(', ')+' цифрүүдээс хамгийн бага нь '+good[0]+'.',explain(n+good[0],d)]);
}
const practice={
  easy:[task('e1','Хоёр орон',R=>test(R,4)),task('e2','Хоёр нөхцөл',R=>test(R,6)),task('e3','Гурван орон',R=>test(R,8))],
  mid:[
    task('m1','Цифрүүдийн нийлбэр',R=>{
      const n=R.int(1000,9999)*2;
      return problem(n+' тэгш тоог 6-д хуваагдах эсэхийг шалгая. Цифрүүдийн нийлбэр хэд вэ?',sum(n),
        ['Цифр бүрийг нэг удаа нэмээрэй.','Ижил цифр давтагдвал тус бүрд нь тооцоорой.'],[clue(n,6),explain(n,6)]);
    }),
    task('m2','Сүүлийн цифр',R=>code(R,4)),
    task('m3','Дөрөв үү, найм уу?',R=>{
      const n=R.int(30,210)*4;
      const count=[4,8].filter(d=>fits(n,d)).length;
      return problem(n+' тоог 4 ба 8-д тус тус хуваалаа. Энэ хоёр үйлдлийн хэд нь үлдэгдэлгүй вэ?',count,
        ['Тус бүрийн шинжээр шалгаарай.','Хоёуланд нь хуваагдвал 2 гэж бичээрэй.'],
        [explain(n,4),explain(n,8),count===2?'Хоёулаа үлдэгдэлгүй. Хариу нь 2.':'Зөвхөн 4-т хуваахад үлдэгдэлгүй. Хариу нь 1.']);
    })
  ],
  hard:[
    task('h1','Нууц код',R=>code(R,6)),task('h2','Наймын хүрд',R=>code(R,8)),
    task('h3','Шагайн уут',R=>{
      const n=R.int(10,70)*8-R.int(1,7), add=8-n%8;
      return problem('Жишээ. '+n+' шагайг уут бүрд 8 байхаар хийе. Сүүлийн уутыг дүүргэхэд хэдэн шагай дутуу вэ?',add,
        ['Эхлээд хэдэн бүтэн уут болохыг олоорой.','Сүүлийн уутанд байгаа шагайг 8-аас хасаарай.'],
        [explain(n,8),'8 − '+n%8+' = '+add+'. Нэмбэл нийт '+(n+add)+' шагай болно.']);
    })
  ]
};
export default {
  id:'m-1-4',title:'4, 6 ба 8-д хуваагдах тооны шинж',chapter:'Бүлэг 1. Бүхэл тоон олонлог, зэрэг, язгуур',
  intro:'27316 гэдэг урт тоог хараад л 4-т хуваагдана гэж би хэлж чадна. Нууц нь сүүлийн хоёр цифрт бий. Харин 8-д хуваагдах болов уу?',
  goals:['4 ба 8-д хуваагдах шинжийг ялгах','6-д хуваагдах хоёр нөхцөлийг шалгах','Дутуу цифрийг нөхөх'],
  lab:{mount,controls:'Товших · Цифр нөхөх',alt:'Шалгах машинд таван цифр байна. Шалгах орнууд гэрэлтэнэ.',
    hint:'Тоонуудыг шалгаад сүүлчийн кодын дутуу цифрийг олоорой. **«Машинд оруулах»** товчийг дараад гэрэлтсэн цифрүүдийг ажиглаарай. 6-д хуваагдахын тулд тоо тэгш, цифрүүдийн нийлбэр нь 3-т хуваагддаг байх ёстой.'},
  concepts:[
    {icon:'🔎',title:'Үлдэгдэл бий юү?',text:'20 = 4 × 5 тул 20 нь 4-т **үлдэгдэлгүй хуваагдана**. Харин 22 = 4 × 5 + 2. Хоёр үлдсэн учраас 22 нь 4-т хуваагдахгүй.'},
    {icon:'✌️',title:'4-т хуваагдах уу?',text:'**Сүүлийн хоёр цифрээр** үүссэн тоо 4-т хуваагдвал уг тоо 4-т хуваагдана. Учир нь 100 = 4 × 25. Хэдэн зуу ч нэмсэн үлдэгдэл өөрчлөгдөхгүй.'},
    {icon:'🔔',title:'6-д хоёр нөхцөл бий',text:'Тоо **тэгш** бөгөөд **цифрүүдийн нийлбэр нь 3-т хуваагддаг** бол 6-д хуваагдана. 15 ба 16 хоёр тус бүр нэг л нөхцөлийг хангадаг. 18 бол хоёуланг нь хангана.'},
    {icon:'🔦',title:'8-д хуваагдах уу?',text:'1000 = 8 × 125 учраас **сүүлийн гурван цифрээр** үүссэн тоог шалгана. 7008-ын төгсгөл 008 буюу 8. Гурваас цөөн оронтой бол тоог бүтнээр нь шалгаарай.'}
  ],
  facts:[
    {label:'Жишээ · Буузны жигнүүр',text:'126 буузыг 6 жигнүүрт тэнцүү өрж болно. 126 тэгш, 1 + 2 + 6 = 9. Нэг жигнүүрт 21 бууз таарна.'},
    {label:'Жишээ · Сүүл нь ижил',text:'112 ба 212 хоёулаа 4-т хуваагдана. Харин 112 = 8 × 14, 212 = 8 × 26 + 4. Зуугийн цифр яагаад чухал байсныг анзаарав уу?'}
  ],
  examples:[
    {title:'Дөрвөн тэгтэй тоо',steps:['30000 нь 4 ба 8-д хуваагдах уу?','Сүүлийн хоёр орон 00, гурван орон 000. Хоёулаа тэг.','0 = 4 × 0 = 8 × 0. Иймээс **хоёуланд нь хуваагдана**.']},
    {title:'Хэдэн цифр тохирох вэ?',steps:['42□ тоог 6-д хуваагддаг болгоё.','Тэгш цифрүүдээс сонгоно. Эхний хоёрын нийлбэр 4 + 2 = 6.','Нийлбэр 3-т хуваагдахын тулд **0 эсвэл 6** таарна. 420 ба 426 боллоо.']}
  ],
  practice,
  quiz:[
    {type:'choice',q:'Аль нь 4-т хуваагдах вэ?',choices:['5314','5316','5318'],answer:'5316',explain:'16 = 4 × 4.'},
    {type:'choice',q:'Аль нь 6-д хуваагдах вэ?',choices:['123','124','126'],answer:'126',explain:'126 тэгш, цифрүүдийн нийлбэр 9.'},
    {type:'num',q:'58136 тоог 8-д хуваагдах эсэхийг шалгахдаа сүүлийн хэдэн цифрийг харах вэ?',answer:3,explain:'136 = 8 × 17.'},
    {type:'choice',q:'Аль нь 4-т хуваагддаг ч 8-д хуваагдахгүй вэ?',choices:['140','144','152'],answer:'140',explain:'140 = 4 × 35 = 8 × 17 + 4.'},
    {type:'num',q:'53□ тоо 6-д хуваагддаг бол □-ийн оронд ямар цифр байх вэ?',answer:4,explain:'5 + 3 + 4 = 12. Тохирох цорын ганц тэгш цифр нь 4.'}
  ],
  summary:['4-т хуваагдах эсэхийг сүүлийн хоёр орноор нь шалгана.','6-д хуваагдах тоо 2 ба 3-т хоёуланд нь хуваагдана.','8-д хуваагдах эсэхийг сүүлийн гурван орноор нь шалгана. 8-д хуваагдах тоо бүр 4-т хуваагдана.'],
  glossary:[['Хуваагдах шинж','Үлдэгдэлгүй хуваагдах эсэхийг таних дүрэм.'],['Тэгш тоо','Нэгжийн цифр нь 0, 2, 4, 6 эсвэл 8 байх бүхэл тоо.'],['Үлдэгдэл','Тэнцүү хуваасны дараа илүү гарсан хэсэг.']],
  links:[{title:'Хоёр өнгийн шоог багцлах',url:'#/m-1-5'}]
};
