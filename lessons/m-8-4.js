import {THREE as T} from './kit.js';
import {station,plate,pin,bar,block,rad,pair,clamp,practice,blue,gold,mint} from './motion.js';
const rounds=[
 ['Эхний хавтан','Хавтанг чирж нүхэн дээр тавиад суулгаарай.'],
 ['Буланг тааруулъя','Хавтанг ширээн дээр эргүүлж нүхэнд тааруулаарай.'],
 ['Нөгөө нүүр','Хавтанг хөмөрч тааруулаарай. Дараа нь ижил өнгийн оройнуудыг тулгаарай.'],
 ['Том, жижиг','Жижиг хавтанг нүхэн дээр аваачаарай. Яг таарах уу?'],
 ['Талбайг шалгая','Хоёр тэгш өнцөгтийн талбай адилхан. Давхарлаж үзээд дүгнээрэй.']
];
const bracket=[[-1.85,-1.7],[1.85,-1.7],[1.85,.3],[.3,.3],[.3,1.7],[-1.85,1.7]];
const triangle=[[-1.5,-1],[1.5,-1],[-1.5,1.5]];
const rect=(x,y)=>[[-x,-y],[x,-y],[x,y],[-x,y]];
const colors=[gold,0xff7096,mint];
function accents(p,pts,z){
 pts.forEach(([x,y],j)=>{
  const [a,b]=pts[(j+1)%3],[u,v]=pts[(j+2)%3],c=colors[j];
  bar(p,c,[x,y],[a,b],.086,z);
  pin(p,c,x,y,.145,z+.04);
  let start=Math.atan2(b-y,a-x),end=Math.atan2(v-y,u-x);
  if(end<start)end+=2*Math.PI;
  if(end-start>Math.PI)[start,end]=[end,start+2*Math.PI];
  const arc=t=>[x+.49*Math.cos(t),y+.49*Math.sin(t)];
  for(let k=0;k<8;k++)bar(p,c,arc(start+(end-start)*k/8),arc(start+(end-start)*(k+1)/8),.065,z);
 });
}
const mount=station(rounds,0x36465e,({deck,row,feedback,cursor,say,key,arrows,pad,result,play,sfx,label,ask})=>{
 let i,x,y,angle,flip,plateBody,slot,pts,goal,naming;
 const move=(u,v)=>{
  x=clamp(u,3);y=clamp(v,2);
  plateBody.position.set(x,y,.41);
  slot.material.emissive.set(0);
  cursor(x,y);feedback.textContent='';
  say('Байрлал '+pair(x,y)+' · '+angle+'°'+(flip?' · Ар тал':' · Нүүр'));
 };
 function orient(turn){
  const a=angle,b=Number(flip);
  if(turn)angle=(angle+90)%360;else flip=!flip;
  play(.65,t=>{
   plateBody.rotation.set(0,Math.PI*(turn?b:flip?t:1-t),rad(turn?a+90*t:a),'ZXY');
   plateBody.position.z=.41+(turn?.2:1.85)*Math.sin(Math.PI*t);
  },()=>move(x,y));
 }
 function correspond(){
  naming=true;
  ask.textContent='ABC гурвалжинтай тэнцүү гурвалжныг харгалзах оройн дарааллаар нэрлээрэй.';
  play(.65,t=>{
   plateBody.position.set(3-6*t,0,.18+.22*t);
   plateBody.rotation.y=Math.PI*(1-t);
   plateBody.position.z+=1.85*Math.sin(Math.PI*t);
  },()=>{
   const ink=['#ffd25c','#ff91b6','#77ffcf'];
   for(let j=0;j<3;j++){
    const [u,v]=[[-1.5,-1.94],[1.5,-1.94],[-1.5,2.43]][j];
    label('ABC'[j],-3+u,v,ink[j]);label('QRP'[j],3-u,v,ink[j]);
   }
   say('ABC ↔ ?');
   row.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
   row.replaceChildren(...['PQR','QRP','RPQ'].map(s=>key(s,()=>{
    if(s==='QRP')say('AB = QR · ∠ABC = ∠QRP');
    result(s==='QRP',s==='QRP'?'A ба Q, B ба R, C ба P давхцсан. Тиймээс ABC ба QRP гурвалжин тэнцүү.':'A оройтой ижил өнгийн оройг түрүүлж бичээрэй.');
   },'answer')));
  });
 }
 function seat(reject){
  if(x!==3||y!==0)return result(false,'Хавтангийн голын цагаргийг нүхний голын тэмдэгт хүргээрэй.');
  const same=pts.every(([u,v])=>{
   const p=new T.Vector3(u,v,0).applyQuaternion(plateBody.quaternion);
   return goal.some(([a,b])=>Math.hypot(a-p.x,b-p.y)<1e-6);
  });
  if(!same){
   slot.material.emissive.set(0x730826);
   if(i<3)return result(false,i===1?'Урт ирмэгүүдийн чиглэл зөрж байна.':'Хавтанг хөмөрч, тэгш өнцгүүдийг давхцуулаарай.');
   if(!reject)return result(false,i===3?'Захад зай үлдлээ. Хэмжээг нь харьцуулаарай.':'Нэг захаар нь илүү гарч, нөгөө захаар зай үлдэж байна.');
   say(i===3?'Хэлбэр ижил · Хэмжээ өөр':'4 × 1,5 = 3 × 2 = 6');
   return result(true,i===3?'Хөдөлгөөнөөр жижиг хавтанг томруулж болохгүй.':'Хоёулаа 6 нэгж квадрат талбайтай ч урт, өргөн нь өөр тул тэнцүү дүрс биш.');
  }
  cursor();
  play(.35,t=>plateBody.position.z=.41-.23*t,()=>{
   sfx.metal();plateBody.children[0].material.emissive.set(0x087552);
   if(i===2)return correspond();
   result(true,i?'Эргүүлэхэд байрлал өөрчлөгдсөн ч талуудын урт, өнцгийн хэмжээ хэвээр.':'Зөвхөн зөөхөд бүх ирмэг нь давхцлаа.');
  });
 }
 return {
  start(r){
   i=r.i;angle=0;flip=naming=false;
   pts=i===2?triangle:i===4?rect(2,.75):i===3?bracket.map(p=>p.map(v=>v*.65)):bracket;
   goal=i===4?rect(1.5,1):i===3?bracket:pts.map(([u,v])=>i===1?[-v,u]:i===2?[-u,v]:[u,v]);
   for(const k of [-1,1]){
    block(deck,0x17233b,0,k*3.84,.015,10.4,.52,.06);
    for(let j=-9;j<=9;j++)bar(deck,j%2?gold:0x6c7e91,[j*.53-.16,k*3.63],[j*.53+.16,k*4.05],.21,.08);
   }
   slot=plate(deck,goal,0x081327,.01,.027,.016);slot.position.x=3;slot.name='slot';slot.userData.pts=goal;
   goal.forEach((p,j)=>bar(slot,0x85ddea,p,goal[(j+1)%goal.length],.07,.062));
   pin(slot,gold,0,0,.13,.09);
   plateBody=new T.Group();deck.add(plateBody);plateBody.name='sheet';plateBody.userData.pts=pts;
   const piece=plate(plateBody,pts,blue,-.086,.172,.025);
   piece.material.metalness=.57;piece.material.roughness=.28;
   if(i===2){
    accents(plateBody,pts,.14);accents(plateBody,pts,-.14);accents(slot,goal,.102);
   }else{
    for(const [u,v] of pts)pin(plateBody,0xc6ecff,u*.86,v*.86,.07,.115);
   }
   const actions=[];
   if(i===1)actions.push(key('Эргүүлэх',()=>orient(true),'turn'));
   if(i===2)actions.push(key('Хөмрөх',()=>orient(false),'flip'));
   actions.push(key(i<3?'Суулгах':'Таарна',()=>seat(false),'math-check'));
   if(i>=3)actions.push(key('Таарахгүй',()=>seat(true),'reject'));
   pad(arrows((u,v)=>move(x+u,y+v)),actions);
   move(-3,0);
   if(!i)play(.9,t=>{plateBody.position.z=.41+1.2*(1-t);plateBody.rotation.x=(1-t)*.72;});
  },
  touch(u,v){if(!naming)move(u,v);}
 };
});
const rows=[
 ['Тал',a=>['ABC ба KLM гурвалжин тэнцүү. AB = '+a+' см бол KL хэдэн сантиметр вэ?',a,'Эхний хоёр оройг харьцуулаарай.','A ба K, B ба L харгалзана.']],
 ['Өнцөг',a=>['ABC ба PQR гурвалжин тэнцүү. ∠ABC = '+a*10+'° бол ∠PQR хэдэн градус вэ?',a*10,'Өнцгийн дунд бичсэн үсгийг олоорой.','B ба Q орой харгалзана.']],
 ['Эргэлт',(a,b)=>['Хавтанг '+a*30+'° эргүүлэв. Анхны урт '+b+' см бол дүрийн урт хэдэн сантиметр вэ?',b,'Эргэлт уртад нөлөөлөх үү?','Хөдөлгөөнөөр урт хадгалагдана.']],
 ['Периметр',(a,b)=>['Тэгш өнцөгтийн талууд '+a+' см, '+b+' см. Түүнтэй тэнцүү дүрсийн периметр хэдэн сантиметр вэ?',2*(a+b),'Эсрэг талууд хосоороо тэнцүү.','Урт, өргөний нийлбэрийг хоёр дахин авна.']],
 ['Квадрат',a=>['Квадратын периметр '+4*a+' см. Түүнтэй тэнцүү квадратын тал хэдэн сантиметр вэ?',a,'Квадрат хэдэн талтай вэ?','Периметрийг дөрөвт хуваана.']],
 ['Нэрлэх',(a,b)=>{
  const order=['RST','STR','TRS','RTS','TSR','SRT'][b%6];
  const side=['AB','AC','BC'][a%3];
  const answer=[...side].map(v=>order['ABC'.indexOf(v)]).sort().join('');
  return ['ABC ба '+order+' гурвалжин тэнцүү. '+side+' талд аль тал харгалзах вэ?',answer,'Үсгийн дарааллыг хараарай.',side[0]+' ба '+order['ABC'.indexOf(side[0])]+', '+side[1]+' ба '+order['ABC'.indexOf(side[1])]+' харгалзана.',['RS','RT','ST']];
 }],
 ['Үлдсэн өнцөг',(a,b)=>['ABC ба KLM гурвалжин тэнцүү. ∠A = '+a*10+'°, ∠B = '+b*10+'°. ∠M хэдэн градус вэ?',180-10*(a+b),'M оройтой аль орой харгалзах вэ?','180° өнцгөөс эхний хоёр өнцгийн нийлбэрийг хасна.']],
 ['Дутуу тал',(a,b)=>['ABC ба PQR гурвалжин тэнцүү. AB = BC = '+(a+b)+' см. PQR гурвалжны периметр '+(3*a+2*b)+' см. AC хэдэн сантиметр вэ?',a,'Эхний хоёр талын уртыг нэмээрэй.','Периметрээс тэнцүү хоёр талын уртыг хасна.']],
 ['Ижил талбай',(a,b)=>['Тэгш өнцөгтийн талууд '+2*a+' ба '+b+' нэгж. Нөгөө тэгш өнцөгтийн талууд '+a+' ба '+2*b+' нэгж. Энэ хоёр тэнцүү дүрс мөн үү?',a===b?'Тийм':'Үгүй','Талбайгаас гадна урт, өргөнийг нь шалгаарай.','Талуудыг багаас нь их рүү эрэмбэлж хос хосоор нь тулгана.',['Тийм','Үгүй']]]
];
export default {
 id:'m-8-4',title:'Тэнцүү дүрс',chapter:'Бүлэг 8. Байршил, хөдөлгөөн',
 intro:'Лазераар зүссэн хавтангууд холилджээ. Нүхийг завсаргүй таглах хавтанг олоход зөвхөн талбайг нь мэдэхэд хүрэлцэх болов уу?',
 goals:['Дүрсийг давхцуулж шалгах','Харгалзах тал, өнцгийг олох','Харгалзах оройгоор нэрлэх'],
 lab:{mount,controls:'Зөөх · Эргүүлэх · Хөмрөх',alt:'Цэнхэр төмөр хавтан, баруун талд нь лазераар зүссэн нүх.',hint:'Цагаргийг чирч эсвэл сумаар зөөж нүхний шар цэгт хүргээрэй. Тухайн алхамд хэрэгтэй товчнууд доор гарна. Таван алхамд **1 од** авна.'},
 concepts:[
 {icon:'🧩',title:'Тэнцүү дүрс',text:'Хоёр олон өнцөгтийн харгалзах талуудын урт, харгалзах өнцгүүдийн хэмжээ тэнцүү бол эдгээр нь тэнцүү дүрс юм. Давхцуулахад бүх ирмэг яг нийлнэ.'},
 {icon:'🔄',title:'Хөдөлгөөн',text:'Параллел зөөлт, тэнхлэгийн ба төвийн тэгш хэм, эргүүлэлтийг хөдөлгөөн гэнэ. Хөдөлгөөнөөр дүрс өөртэйгөө тэнцүү дүрд шилжинэ.'},
 {icon:'🔺',title:'Оройн дараалал',text:'ABC ба KLM гурвалжин тэнцүү гэж бичвэл A ба K, B ба L, C ба M харгалзана. Иймд AC = KM, ∠ABC = ∠KLM.'}],
 facts:[{label:'Жишээ · Хоёр таг',text:'2 × 6 ба 3 × 4 хэмжээтэй хоёр тагийн талбай тус бүр 12 нэгж квадрат. Гэвч богино талууд нь өөр урттай.'},{label:'Хөмрөхөд',text:'Хавтангийн нүүр солигдсон ч нэг булангаас нөгөө булан хүртэлх зай өөрчлөгдөхгүй.'}],
 examples:[{title:'Нэрийг зөв уншъя',steps:['ABC ба MNP гурвалжин тэнцүү.','B ба N, C ба P харгалзана.','BC = 7 см бол NP = 7 см.']},
 {title:'Харгалзах өнцөг',steps:['Мөн энэ хоёр гурвалжинд ∠A = 40°, ∠B = 65° байг.','∠C = 180° − 40° − 65° = 75°.','C ба P харгалзах тул ∠P = 75°.']}],
 practice:practice(rows),quiz:[
 {type:'choice',q:'ABC ба PQR гурвалжин тэнцүү. AC талд аль тал харгалзах вэ?',choices:['PQ','PR','QR'],answer:'PR',explain:'A ба P, C ба R харгалзана.'},
 {type:'num',q:'80° өнцгийг тэнхлэгийн тэгш хэмээр хувиргав. Дүр нь хэдэн градус вэ?',answer:80,explain:'Өнцгийн хэмжээ хадгалагдана.'},
 {type:'choice',q:'Талбай нь тэнцүү хоёр дүрс заавал давхцах уу?',choices:['Тийм','Үгүй'],answer:'Үгүй',explain:'1 × 6 ба 2 × 3 тэгш өнцөгтүүд давхцахгүй.'},
 {type:'choice',q:'Аль нь хөдөлгөөн бэ?',choices:['Хоёр дахин томруулах','Эргүүлэх','Сунгах'],answer:'Эргүүлэх',explain:'Эргүүлэхэд бүх зай хэвээр үлдэнэ.'},
 {type:'num',q:'Квадратын тал 5 см. Түүнтэй тэнцүү дүрсийн периметр хэдэн сантиметр вэ?',answer:20,explain:'4 × 5 = 20.'}],
 summary:['Тэнцүү дүрсүүдийг яг давхцуулж болно.','Харгалзах оройг ижил дарааллаар бичнэ.','Хөдөлгөөнөөр урт, өнцгийн хэмжээ хэвээр үлдэнэ.'],
 glossary:[['Харгалзах тал','Хоёр дүрсийг давхцуулахад нийлдэг талууд.'],['Харгалзах өнцөг','Давхцах оройнууд дахь тохирох өнцгүүд.'],['Тэнцүү дүрс','Яг давхцуулж болох ижил хэлбэр, хэмжээтэй дүрсүүд.']],
 links:[{title:'Төвийн тэгш хэм',url:'#/m-8-3'},{title:'Параллел зөөлт',url:'#/m-8-1'}]
};
