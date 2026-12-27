import {THREE as T} from './kit.js';
import {station,plate,bar,pin,clear,rad,pair,clamp,practice,gold,blue,mint} from './motion.js';
const rounds=[
 ['Олсны хоёр үзүүр','Олсыг O цэгээс цааш шулуун сунгаарай. A цэгийн дүр хаана байх вэ?'],
 ['Гурвалжны дүр','Цэнхэр гурвалжныг O цэгийг тойруулан хагас эргүүлээрэй.'],
 ['Тээг хаана байх вэ?','Параллелограммын тэгш хэмийн төвд тээг тавиарай. Дараа нь хоёр хувиргалтыг харьцуулаарай.'],
 ['Координатын эх','A(−3,2) цэгийн дүрийг координатын эхийн хувьд олоорой.'],
 ['Хагас эргэлт','Дүрс бүрийг 180° эргүүлж үзээрэй. Шар мөртэйгөө яг давхцаж байна уу?']
];
const tri=[[-3,0],[-1,1],[-2,3]];
const quad=[[-4,-2],[1,-2],[4,2],[-1,2]];
const letters=[
 [[-2.5,-1.5],[2.5,-1.5],[0,3]],
 [[-2,2.7],[2,2.7],[2,1.9],[-.85,-1.9],[2,-1.9],[2,-2.7],[-2,-2.7],[-2,-1.9],[.85,1.9],[-2,1.9]],
 [[-2,-2.7],[-2,2.7],[-1.2,2.7],[1.2,-1],[1.2,2.7],[2,2.7],[2,-2.7],[1.2,-2.7],[-1.2,1],[-1.2,-2.7]],
 [[-2,-2.7],[-2,2.7],[-1.2,2.7],[-1.2,.4],[1.2,.4],[1.2,2.7],[2,2.7],[2,-2.7],[1.2,-2.7],[1.2,-.4],[-1.2,-.4],[-1.2,-2.7]]
];
const names=['Гурвалжин','Z','N','H'];
const mount=station(rounds,0x263c5c,({deck,row,grid,feedback,key,cursor,say,play,result,arrows,pad,sfx,label,ask})=>{
 let i,x,y,pointer,rope,wheel,angle,which,trial,comparison;
 const hub=()=>pin(deck,gold,0,0,.23,.57);
 function move(u,v){
  x=clamp(u,4);y=i?clamp(v,3):0;
  pointer.position.set(x,y,.5);cursor(x,y);
  if(!i){
   rope.scale.x=Math.abs(x)||.001;rope.position.x=x/2;
   say('AO = 4 · OA₁ = '+Math.abs(x)+' · A₁'+pair(x,y));
  }else say((i===2?'Тээг ':'A₁')+pair(x,y));
  feedback.textContent='';
 }
 function place(){
  if(i===2){
   if(x||y)return result(false,'Хоёр диагоналийн огтлолцлыг олоорой.');
   cursor();comparison=true;clear(deck);grid();
   model(quad);bar(deck,gold,[0,-3.7],[0,3.7],.05,.08);
   const tried=new Set();
   const compare=k=>{
    wheel.rotation.set(0,0,0);
    play(.85,t=>{
     wheel.rotation[k]=Math.PI*t;
     wheel.position.z=.35+(k==='y'?4.1*Math.sin(Math.PI*t):0);
    },()=>{
     tried.add(k);
     say(k==='y'?'Oy · Зөрлөө':'O · Давхцлаа');
    });
   };
   const answer=k=>{
    if(tried.size<2)return result(false,'Эхлээд хоёр үйлдлийг хоёуланг нь туршаарай.');
    if(k==='y')return result(false,'Босоо шулуунаар хөмрөхөд налуу талуудын чиглэл солигдоно.');
    wheel.rotation.set(0,0,Math.PI);say('O · 180°');
    result(true,'Диагоналиудын огтлолцлыг тойрон хагас эргэхэд эсрэг оройнууд байраа солилоо.');
   };
   ask.textContent='Дээд хоёр товчоор үйлдэл бүрийг туршаарай. Аль үйлдлээр дүрс шар мөртэйгөө давхцав?';
   say('Төв O(0,0) · Тэнхлэг Oy');
   row.style.gridTemplateColumns='1fr 1fr';
   row.replaceChildren(key('Oy тэнхлэгээр хөмрөх',()=>compare('y'),'compare'),key('O цэгийг тойрох',()=>compare('z'),'compare'),
    key('Хөмрөхөд',()=>answer('y'),'answer'),key('Эргэхэд',()=>answer('z'),'answer'));return;
  }
  const ok=i?x===3&&y===-2:x===4;
  if(!ok)return result(false,i?'Эх хүртэл хэдэн нүд баруун тийш, хэдэн нүд доош явснаа давтаарай.':x<0?'Дүр нь O цэгийн нөгөө талд байна.':'Олсны хоёр хэсгийн урт тэнцүү байх ёстой.');
  if(i)bar(deck,mint,[-3,2],[3,-2],.075,.1);
  pointer.material.color.set(mint);
  result(true,i?'(−3,2) → (3,−2). Хоёр координатыг хоёуланг нь эсрэг тоогоор солилоо.':'A, O, A₁ нэг шулуун дээр байна. AO = OA₁ = 4.');
 }
 function model(pts){
  plate(deck,pts,gold,.06,.04);
  wheel=new T.Group();deck.add(wheel);wheel.name='rotor';wheel.userData.pts=pts;
  wheel.position.z=.35;plate(wheel,pts,blue,-.07,.14);
  if(i===1){
   pts.forEach((p,j)=>{
    const c=[gold,mint,0xff817e][j];
    pin(wheel,c,...p,.15,.12);
    bar(deck,c,p,p.map(v=>-v),.042,.17);
   });
  }
  hub();
 }
 function rotate(a){
  angle=Math.max(0,Math.min(360,Math.round(a/15)*15));
  const t=rad(angle);wheel.rotation.z=t;
  cursor(3.62*Math.cos(t),3.62*Math.sin(t));
  say((i===4?(which+1)+'/4 · '+names[which]:'Гурвалжин')+' · '+angle+'°');
  feedback.textContent='';
 }
 function judge(yes){
  if(angle!==180)return result(false,'Хагас эргэлт хийхэд 180° болно.');
  if(i===1)return result(true,'Гурван орой тус бүр төвийн нөгөө талд ижил зайд очлоо.');
  const pts=letters[which],ok=pts.every(([x,y])=>pts.some(([a,b])=>a===-x&&b===-y));
  if(yes!==ok)return result(false,ok?'Эргүүлсний дараа шар ирмэг ил гарсан эсэхийг хараарай.':'Гурвалжны үзүүр доош харсан тул шар мөр ил үлдлээ.');
  if(++which===4)return result(true,'Z, N, H дүрс хагас эргэхэд өөртэйгөө давхцлаа. Гурвалжин давхцсангүй.');
  sfx.pop();spin();
 }
 function spin(){
  clear(deck);
  const ring=0x88a5bf;
  for(let j=0;j<24;j++){
   const point=r=>[r*Math.cos(rad(j*15)),r*Math.sin(rad(j*15))];
   bar(deck,ring,point(3.72),point(j%6?3.86:4.04),.06,.06);
  }
  model(i===1?tri:letters[which]);rotate(0);
  row.replaceChildren(key('−15°',()=>rotate(angle-15),'turn'),key('+15°',()=>rotate(angle+15),'turn'),
   key('Хагас эргүүл',()=>{
    const from=angle;
    play(.87,t=>{wheel.rotation.z=rad(from+(180-from)*t);cursor();},()=>rotate(180));
   },'spin'),...(i===1?[key('Шалгах',judge,'math-check')]:[true,false].map(v=>key(v?'Тийм':'Үгүй',()=>judge(v),'answer'))));
 }
 return {
  start(r){
   i=r.i;which=0;comparison=false;
   if(i===1||i===4)return spin();
   grid();
   label('Ox',5.8,0);label('Oy',0,4.67);
   if(!i){label('O',0,-1.62);label('A',-4,-1.62);}
   if(!i){
    bar(deck,blue,[-4,0],[0,0],.12);pin(deck,blue,-4,0,.22);
    rope=bar(deck,gold,[0,0],[1,0],.12,.2);
    trial=new T.Group();deck.add(trial);
    for(let j=0;j<4;j++){
     const vane=plate(trial,[[0,0],[.48,1.44],[1.68,1.44],[.9,.44]],j%2?blue:mint,.04,.04,0);
     vane.rotation.z=j*Math.PI/2;
    }
    trial.position.z=.22;
   }else if(i===2){
    plate(deck,quad,blue,.04,.1);
    for(let j=0;j<2;j++)bar(deck,0xfaf0c2,quad[j],quad[j+2],.075,.22);
   }else pin(deck,blue,-3,2,.22);
   if(i!==2)hub();
   pointer=pin(deck,gold,0,0,.23);
   move(i===2?-2:2,i===2?-1:0);
   const moves=arrows((u,v)=>move(x+u,y+v)),submit=key('Шалгах',place,'math-check');
   if(i)pad(moves,[submit]);else row.replaceChildren(moves[0],moves[1],submit);
   if(!i)play(1.35,t=>{trial.rotation.z=Math.PI*t;trial.scale.setScalar(1-.79*t);});
  },
  touch(u,v){
   if(comparison)return;
   if(i===1||i===4){
    if(Math.hypot(u,v)>.45)rotate((Math.atan2(v,u)*180/Math.PI+360)%360);
   }else move(u,v);
  }
 };
});
const rows=[
 ['Тээг',a=>['AO = '+a+' см. A₁ нь A цэгийн O төвтэй тэгш хэмийн дүр. OA₁ хэдэн сантиметр вэ?',a,'O цэг хэрчмийг хагаслана.','Тээгээс хоёр үзүүр хүртэл ижил зайтай.']],
 ['Хоёр үзүүр',a=>['A цэгээс O төв хүртэл '+a+' нэгж. A цэгээс дүр хүртэл хэдэн нэгж вэ?',2*a,'Төвөөс цааш мөн төдий явна.',a+' нэгжийг хоёр удаа авна.']],
 ['Диагональ',a=>['Параллелограммын диагональ '+2*a+' см. Энэ диагоналийн нэг үзүүрээс тэгш хэмийн төв хүртэл хэдэн сантиметр вэ?',a,'Диагоналиуд хаана огтлолцдог вэ?','Диагоналийн уртыг хоёрт хуваана.']],
 ['Эсрэг цэг',(a,b)=>[pair(-a,b)+' цэгийн координатын эхийн хувьд үүсэх дүр аль вэ?',pair(a,-b),'Хоёр тэнхлэгийг хоёуланг нь гатална.','Хоёр координатын тэмдгийг солино.',[pair(a,b),pair(-a,-b),pair(a,-b)]]],
 ['Тэнхлэг дээр',a=>[pair(0,-a)+' цэгийг эхийг тойруулж хагас эргүүлэв. Дүрийн y хэд вэ?',a,'Цэг босоо тэнхлэг дээр байна.','Доороос дээш ижил зайд очно.']],
 ['Анхны цэг',(a,b)=>['Координатын эхийг тойруулж хагас эргүүлэхэд дүр нь '+pair(a,b)+' болов. Анхны x хэд вэ?',-a,'Дахин хагас эргүүлээрэй.','Эхний координатын эсрэг тоог авна.']],
 ['Шинэ төв',(a,b)=>['A'+pair(-a,0)+' цэгийг O'+pair(b,0)+' төвтэй тэгш хэмээр хувиргав. Дүрийн x хэд вэ?',a+2*b,'A цэгээс O хүртэл хэдэн нэгж вэ?','Төвөөс баруун тийш '+(a+b)+' нэгж явна.']],
 ['Төвийг ол',(a,b)=>['A'+pair(-a,b)+' ба A₁'+pair(a+2*b,-b)+' цэгүүд тэгш хэмтэй. Төвийн x хэд вэ?',b,'Холбосон хэрчмийн дунд цэгийг олоорой.','Хоёр x координатын нийлбэрийг хоёрт хуваана.']],
 ['Дараалсан үйлдэл',(a,b,c)=>['A'+pair(a,b)+' цэгийг эхийг тойруулж хагас эргүүлээд дээш '+c+' нэгж зөөв. Эцсийн y хэд вэ?',c-b,'Эхлээд y ямар болох вэ?','Эсрэг тоон дээр '+c+' нэгж нэмнэ.']]
];
export default {
 id:'m-8-3',title:'Төвийн тэгш хэм',chapter:'Бүлэг 8. Байршил, хөдөлгөөн',
 intro:'Сэнсний нэг үзүүрт цэг тавиад хагас эргүүлье. Цэг хаашаа очив? Голын тээг яагаад хөдөлсөнгүй вэ?',
 goals:['Цэгийн дүрийг төвөөр нь олох','Төвийн ба тэнхлэгийн тэгш хэмийг ялгах','Дүрсийг хагас эргүүлж шалгах'],
 lab:{mount,controls:'Тээг тавих · Эргүүлэх',alt:'Тээг, олс, эргэдэг хавтан болон анхны шар мөр.',hint:'Цагаргийг чирэх эсвэл товч дарж тохируулаарай. Голын тээг нь O цэг. Шар мөрийг цэнхэр дүрстэй харьцуулаарай. Таван алхамд **1 од** авна.'},
 concepts:[
 {icon:'🧵',title:'Хэрчмийн дунд цэг',text:'O цэг AA₁ хэрчмийг хагасалбал A, A₁ цэгүүд O цэгийн хувьд тэгш хэмтэй. AO = OA₁.'},
 {icon:'🔄',title:'Хагас эргэлт',text:'Дүрсийн орой бүрийг нэг төвийг тойруулан 180° эргүүлбэл төвийн тэгш хэмийн дүр үүснэ.'},
 {icon:'📌',title:'Шулуун уу, цэг үү?',text:'Тэнхлэгийн тэгш хэмд шулуунаар нугална. Төвийн тэгш хэмд цэгийг тойруулж хагас эргүүлнэ.'}],
 facts:[{label:'Жишээ · Сэнс',text:'Ижил дөрвөн далбааг тэнцүү өнцгөөр байрлуулбал хагас эргэхэд эсрэг далбаанууд байраа солино.'},{label:'Параллелограмм',text:'Диагональ бүр нөгөөгөө хагасална. Тиймээс огтлолцол нь тэгш хэмийн төв болно.'}],
 examples:[{title:'Координатын эх',steps:['B(4,−1) цэгээс зүүн тийш 4, дээш 1 нэгж явж эхэд хүрнэ.','Цааш мөн адил явбал B₁(−4,1).','Ерөнхийдөө (x,y) → (−x,−y).']},
 {title:'Төв нь эхээс өөр бол',steps:['A(−2,1), O(1,1) байг.','A цэгээс баруун тийш 3 нэгж явж O цэгт хүрнэ.','Дахин 3 нэгж явахад A₁(4,1) дээр очно.']}],
 practice:practice(rows),quiz:[
 {type:'num',q:'Хагас эргэлт хэдэн градус вэ?',answer:180,explain:'360° ÷ 2 = 180°.'},
 {type:'choice',q:'Координатын эхийн хувьд (−2,5) цэгийн дүр аль вэ?',choices:['(2,5)','(−2,−5)','(2,−5)'],answer:'(2,−5)',explain:'Хоёр тооны тэмдэг хоёулаа солигдоно.'},
 {type:'num',q:'AO = 7 см. O нь тэгш хэмийн төв бол AA₁ хэдэн сантиметр вэ?',answer:14,explain:'7 + 7 = 14.'},
 {type:'choice',q:'Аль дүрс төвийн тэгш хэмгүй вэ?',choices:['Гурвалжин','Квадрат','Параллелограмм'],answer:'Гурвалжин',explain:'Хагас эргэхэд гурвалжны бүх орой давхцахгүй.'},
 {type:'num',q:'A(1,0) цэгийг O(4,0) төвтэй тэгш хэмээр хувиргав. Дүрийн x хэд вэ?',answer:7,explain:'4 + (4 − 1) = 7.'}],
 summary:['A, O, A₁ нэг шулуун дээр байна.','AO = OA₁.','Эхийг тойруулан хагас эргүүлэхэд (x,y) → (−x,−y).'],
 glossary:[['Тэгш хэмийн төв','Цэг ба түүний дүрийг холбосон хэрчмийн дунд цэг.'],['Төвийн тэгш хэмтэй дүрс','Төвөө тойрон 180° эргэхэд өөртэйгөө давхцдаг дүрс.']],
 links:[{title:'Тэнхлэгийн тэгш хэм',url:'#/m-8-2'},{title:'Дөрвөн өнцөгт',url:'#/m-7-10'}]
};
