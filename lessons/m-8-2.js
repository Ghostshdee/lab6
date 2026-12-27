import {THREE as T} from './kit.js';
import {station,plate,block,bar,pin,clear,rad,pair,clamp,practice,gold,blue,red,mint} from './motion.js';

const rounds=[
 ['Далавчны мөр','Цэнхэр цэгийн дүрийг босоо шар шулууны нөгөө талд тавиарай.'],
 ['Гурвалжин','Адил хажуут гурвалжны хоёр хэсэг яг давхцахаар нугалаарай.'],
 ['Квадрат','Яг давхцах дөрвөн өөр нугалаасыг олоорой.'],
 ['Параллелограмм','Дор хаяж хоёр чиглэлд нугалж үзээрэй. Энэ дүрс тэгш хэмийн тэнхлэгтэй юу?'],
 ['Хоёр тэнхлэг','A(3,−2) цэгийн дүрийг эхлээд Oy, дараа нь Ox тэнхлэгийн хувьд тус тус олоорой.']
];
const figures=[null,[[-2.4,-1.8],[2.4,-1.8],[0,3.6]],[[-2.45,-2.45],[2.45,-2.45],[2.45,2.45],[-2.45,2.45]],[[-3.8,-2],[1.6,-2],[3.8,2],[-1.6,2]]];
// Шулууны нэг талд орших хэсгийг огтлолын цэгүүдтэй нь үлдээнэ.
function cut(points,dist){
 const out=[];
 points.forEach((p,j)=>{
  const q=points[(j+1)%points.length],a=dist(p),b=dist(q);
  if(a>=-1e-7)out.push(p);
  if(a*b<0&&Math.min(Math.abs(a),Math.abs(b))>1e-7)out.push(p.map((v,k)=>v+(q[k]-v)*a/(a-b)));
 });
 return out;
}
function foldParts(pts,u,v){
 const dist=([x,y])=>u*y-v*x;
 const flap=cut(pts,dist),fixed=cut(pts,p=>-dist(p));
 const image=flap.map(p=>[p[0]+2*v*dist(p),p[1]-2*u*dist(p)]);
 const match=image.length===fixed.length&&image.every(([x,y])=>fixed.some(([a,b])=>Math.hypot(a-x,b-y)<1e-6));
 const common=fixed.reduce((shape,[x,y],j)=>{
  const [a,b]=fixed[(j+1)%fixed.length];
  return cut(shape,([s,t])=>(a-x)*(t-y)-(b-y)*(s-x));
 },image);
 return {flap,fixed,common,match};
}
const mount=station(rounds,0xad6039,({deck,grid,row,feedback,key,arrows,pad,cursor,say,play,result,sfx,label,removeLabels,ask})=>{
 let i,x,y,second,angle,seen,shape,axis,hand,marker,info,first=true;
 function stamp(ink=blue){
  ask.textContent='Цаасаа нугалаад дэлгэхэд ямар мөр үлдсэнийг ажиглаарай.';
  row.style.gridTemplateColumns='1fr 1fr';
  row.replaceChildren();
  removeLabels();
  clear(deck);
  const page=new T.Group(),wing=new T.Group();deck.add(page);page.add(wing);
  block(page,0xffedbc,2.65,0,.06,5.3,7.7,.06);
  block(wing,0xffedbc,-2.65,0,0,5.3,7.7,.06);
  wing.position.z=.16;
  const paint=p=>{
   plate(p,[[0,.46],[-1,1.85],[-3.2,2.8],[-4.3,2.55],[-3.8,.8],[-2.6,0],[-3.3,-1.25],[-2.6,-2.54],[-1.12,-2.2],[0,-.45]],ink,.04,.015,0);
   for(const [a,b,r] of [[-2.9,1.65,.56],[-2,-1.26,.52],[-1.36,.7,.27]])pin(p,gold,a,b,r,.09).scale.z=.05;
   bar(p,0x243350,[0,1],[-.55,1.93],.09,.09);
  };
  paint(wing);
  const copy=new T.Group();copy.scale.x=-1;copy.position.z=.1;page.add(copy);paint(copy);
  bar(page,0x253955,[0,-1.6],[0,1.4],.24,.29);
  cursor();copy.visible=false;
  function press(){
   say('Нугалаад дэлгэе · 180°');
   play(1.95,t=>{
   wing.rotation.y=Math.PI*Math.min(1,3*t,3*(1-t));copy.visible=t>=.5;
   },()=>{
   say('Хоёр далавч · Нэг нугалаас');
   row.replaceChildren(key('Цэг тавих',()=>{clear(deck);points();controls();},'begin'),
    key('Өөрөөр будах',()=>stamp(ink===blue?0xbd4da1:blue),'paint'));
   });
  }
  if(first){first=false;press();}
  else{
   say('Будсан далавч · 1');
   row.replaceChildren(key('Өнгө солих',()=>stamp(ink===blue?0xbd4da1:blue),'paint'),key('Нугал',press,'math-check'));
  }
 }
 function points(){
  ask.textContent=rounds[i][1];
  grid(deck,true);
  label('Ox',5.8,0);label('Oy',0,4.67);
  const [a,b]=i?[3,-2]:[-3,1];
  pin(deck,0x086aad,a,b,.24);marker=pin(deck,gold,0,0,.25);
  axis=block(deck,0xf99812,0,0,.08,.12,7.85,.065);
  info=new T.Group();deck.add(info);move(0,0);
 }
 function move(a,b){
  x=clamp(a,4);y=clamp(b,3);marker.position.set(x,y,.22);
  feedback.textContent='';cursor(x,y);
  say((i?(second?'Ox':'Oy'):'Босоо тэнхлэг')+' · A₁'+pair(x,y));
 }
 function test(){
  const [a,b]=i?[3,-2]:[-3,1];
  if(x!==(second?a:-a)||y!==(second?-b:b)){
   return result(false,(second?x!==a:y!==b)?'Хоёр цэгийг холбосон хэрчим шар шулуунтай тэгш өнцөг үүсгэх ёстой.':'Шар шулуунаас хоёр тийш ижил тооны нүд тоолоорой.');
  }
  cursor();bar(info,0x147993,[a,b],[x,y],.075);
  const p=second?[a,0]:[0,b];
  const square=second?[[.4,0],[.4,.4],[0,.4]]:[[0,.4],[.4,.4],[.4,0]];
  const [l,m,n]=square.map(([u,v])=>[u+p[0],v+p[1]]);
  bar(info,0x263962,l,m);bar(info,0x263962,m,n);
  marker.material.color.set(mint);
  if(i&&!second){
   second=true;sfx.ok();say('Oy · A₁'+pair(x,y)+' ✓');row.style.gridTemplateColumns='1fr';
   row.replaceChildren(key('Одоо Ox',()=>{
    clear(info);axis.rotation.z=Math.PI/2;marker.material.color.set(gold);move(0,0);controls();
   },'continue'));
  }else result(true,i?'Oy тэнхлэгийн хувьд (−3,−2), Ox тэнхлэгийн хувьд (3,2) боллоо.':'Шулуун хоёр цэгийг холбосон хэрчмийн яг дундуур дайрч, түүнтэй 90° өнцөг үүсгэлээ.');
 }
 function controls(){
  pad(arrows((a,b)=>move(x+a,y+b)),[...(!i?[key('Эрвээхэй',stamp,'stamp')]:[]),key('Шалгах',test,'math-check')]);
 }
 function turn(a){
  angle=(Math.round(a/15)*15%180+180)%180;
  const u=Math.cos(rad(angle)),v=Math.sin(rad(angle));
  clear(shape);
  const {fixed,flap,match,common}=foldParts(figures[i],u,v);
  const bottom=plate(shape,fixed,0xfbd883,.09,.04,0);
  hand=plate(shape,flap,blue,.16,.04,0);
  hand.name='flap';hand.userData={flap,match,angle};
  axis=bar(shape,gold,[-u*3.88,-v*3.88],[u*3.88,v*3.88],.11,.27);
  pin(shape,gold,u*3.6,v*3.6,.23,.33);
  cursor(3.6*u,3.6*v);
  say(angle+'°'+(seen.size?' · '+[...seen].join('°, ')+'°':''));
  let folded=false;
  function fold(){
   if(folded){turn(angle);return;}
   folded=true;
   cursor();
   play(.8,t=>hand.quaternion.setFromAxisAngle(new T.Vector3(u,v,0),Math.PI*t),()=>{
    bottom.material.color.set(match?mint:red);
    hand.material.color.set(match?mint:red);
    if(!match&&common.length>2)plate(shape,common,0x63edbd,.199,.01,0);
    if(match||i===3)seen.add(angle);
    if(i===1&&match)return result(true,'Оройгоос суурийн дунд цэг рүү татсан шулуун хоёр хажууг давхцууллаа.');
    if(i===2&&seen.size===4)return result(true,'Хоёр диагональ, эсрэг талуудын дунд цэгүүдийг холбосон хоёр шулуун байна.');
    cursor(3.6*u,3.6*v);
    row.querySelector('.math-check').textContent='Дэлгэх';
    if(i===3){
     say(angle+'° · Туршсан '+seen.size);
     feedback.textContent='Улаан хэсгүүд давхцаагүй үлдлээ.';
    }else if(match){
     sfx.pop();say('Олсон '+seen.size+'/4 · '+[...seen].join('°, ')+'°');
     feedback.textContent='Яг давхцлаа. Өөр чиглэл сонгоорой.';
    }else result(false,'Улаан хэсэгт цаасны ирмэгүүд зөрлөө.');
   });
  }
  const turnKey=d=>key((d>0?'+':'−')+'15°',()=>turn(angle+d),'turn');
  const keys=[turnKey(-15),turnKey(15),key('Нугал',fold,'math-check')];
  if(i!==3)row.replaceChildren(...keys);
  else pad(keys,[true,false].map(yes=>key(yes?'Тийм':'Үгүй',()=>{
   if(seen.size<2)return result(false,'Өөр чиглэлд бас нугалж шалгаарай.');
   result(!yes,yes?'Улаан хэсгийн оройнууд давхцахгүй байна.':'Энэ параллелограммын хөрш талууд тэнцүү биш, өнцгүүд нь ч тэгш биш тул тэгш хэмийн тэнхлэггүй.');
  },'answer')));
 }
 return {
  start(r){
   i=r.i;second=false;seen=new Set();
   if(!i||i===4){if(first)stamp();else{points();controls();}return;}
   shape=new T.Group();deck.add(shape);turn(i===2?15:0);
  },
  touch(u,v){
   if(row.querySelector('.continue')||row.querySelector('.paint'))return;
   if(!i||i===4)move(u,v);
   else if(Math.hypot(u,v)>.55)turn(Math.atan2(v,u)*180/Math.PI);
  }
 };
});
const rows=[
 ['Толь',a=>['Цэг толиноос '+a+' см зайд байна. Дүр нь толиноос хэдэн сантиметр зайд байх вэ?',a,'Толины хоёр талыг харьцуулаарай.','Тэнхлэгээс хэмжсэн зай тэнцүү.']],
 ['Хоёр цэг',a=>['A цэг тэнхлэгээс '+a+' нэгж зайтай. AA₁ хэрчим хэдэн нэгж вэ?',2*a,'Тэнхлэг хэрчмийг хагаслана.',a+' + '+a+' нэгж.']],
 ['Тэнхлэг хүртэл',a=>['Цэгээс дүр хүртэл '+2*a+' см. Цэгээс тэнхлэг хүртэл хэдэн сантиметр вэ?',a,'Нугалаас аль хэсэгт таарах вэ?','Зайг хоёр тэнцүү хэсэгт хуваана.']],
 ['Босоо тэнхлэг',(a,b)=>[pair(-a,b)+' цэгийн Oy тэнхлэгийн хувьд үүсэх дүрийн x хэд вэ?',a,'Тэнхлэгийн аль талд очих вэ?','Зүүн талаас баруун талд ижил зайд очно.']],
 ['Хэвтээ тэнхлэг',(a,b)=>[pair(a,b)+' цэгийн Ox тэнхлэгийн хувьд үүсэх дүрийн y хэд вэ?',-b,'Дүр нь тэнхлэгийн доор байна.','Хоёр дахь тооны тэмдгийг солино.']],
 ['Тэнхлэг дээр',(a,b)=>['A'+pair(0,-b)+' цэгийг Oy тэнхлэгийн хувьд тэгш хэмээр хувиргав. A цэгээс дүр A₁ хүртэл хэдэн нэгж вэ?',0,'Эхний тоог хараарай.','A цэг тэнхлэг дээр тул байрлал нь хэвээр.']],
 ['Шилжсэн тэнхлэг',(a,b)=>['x = '+a+' шулууны баруун талд '+b+' нэгж зайтай цэг бий. Уг шулууны хувьд дүрийн x хэд вэ?',a-b,'Шулуунаас зүүн тийш тоолоорой.',a+' − '+b+' = '+String(a-b).replace('-','−')+'.']],
 ['Шулууныг ол',(a,b)=>['A'+pair(a,b)+', A₁'+pair(a+2*b,b)+' цэгүүд босоо шулууны хувьд тэгш хэмтэй. Шулуун дээрх x хэд вэ?',a+b,'Хоёр цэгийн дундыг олоорой.','Эхний координатуудын нийлбэрийг хоёрт хуваана.']],
 ['Дараалан нугал',(a,b)=>[pair(-a,b)+' цэгийг эхлээд Oy, гарсан дүрийг Ox тэнхлэгийн хувьд хувиргав. Эцсийн дүр аль вэ?',pair(a,-b),'Нэг удаад нэг тооны тэмдэг солигдоно.','Эхлээд баруун тийш, дараа нь доош шилжинэ.',[pair(-a,-b),pair(a,-b),pair(a,b)]]]
];
export default {
 id:'m-8-2',title:'Тэнхлэгийн тэгш хэм',chapter:'Бүлэг 8. Байршил, хөдөлгөөн',
 intro:'Эрвээхэйн нэг далавчийг будаад цаасаа нугалъя. Дэлгэхэд нөгөө далавч нь хаана буусан байх бол?',
 goals:['Цэгийн дүрийг байгуулах','Тэгш хэмийн тэнхлэгийг олох','Координатаар дүрийг тодорхойлох'],
 lab:{mount,controls:'Цэг тавих · Нугалах',alt:'Нугалаастай цаас, далавчны дардас, эргүүлж болох шар тэнхлэг.',hint:'Цагаргийг чирэх эсвэл товчоор тохируулаарай. Шар шулууны өнцгийг хэвтээ чиглэлээс хэмжинэ. Нугалсны дараа шинэ өнцөг сонговол цаас дэлгэгдэнэ. Таван алхамд **1 од** авна.'},
 concepts:[
 {icon:'🦋',title:'Тэгш хэмийн тэнхлэг',text:'Шулууны дагуу нугалахад дүрсийн хоёр хэсэг яг давхцвал тэр шулуун нь тэгш хэмийн тэнхлэг болно.'},
 {icon:'📐',title:'Ижил зай, тэгш өнцөг',text:'A цэг тэнхлэг дээр байхгүй бол түүний дүр A₁ нөгөө талд байна. Тэнхлэг AA₁ хэрчмийн дунд цэгийг дайрна. Мөн энэ хэрчимд перпендикуляр байна.'},
 {icon:'📌',title:'Хэвээр үлдэх цэг',text:'Тэнхлэг дээрх цэгийн дүр өөртэй нь давхцана. Хэрчмийн урт, өнцгийн хэмжээ хадгалагдана.'}],
 facts:[{label:'Жишээ · Квадрат',text:'Квадратыг булангаас булан руу, бас эсрэг талуудын дундуур нугалж үзээрэй.'},{label:'Толь',text:'Босоо толинд баруун гарын дүр зүүн гар шиг харагдана.'}],
 examples:[{title:'Oy тэнхлэг',steps:['A(−4,3) цэгээс баруун тийш 4 нэгж явж тэнхлэгт хүрнэ.','Цааш 4 нэгж явбал A₁(4,3).','y хэвээр, x эсрэг тоогоор солигдов.']},
 {title:'Ox тэнхлэг',steps:['Мөн A(−4,3) цэгээс эгц доош 3 нэгж бууна.','Тэнхлэгээс цааш 3 нэгж буувал (−4,−3).','x хэвээр, y эсрэг тоогоор солигдов.']}],
 practice:practice(rows),quiz:[
 {type:'num',q:'AA₁ хэрчим тэгш хэмийн тэнхлэгтэй хэдэн градусын өнцөг үүсгэх вэ? A цэг тэнхлэг дээр байхгүй.',answer:90,explain:'Тэнхлэг хэрчимд перпендикуляр.'},
 {type:'num',q:'Квадрат хэдэн тэгш хэмийн тэнхлэгтэй вэ?',answer:4,explain:'Диагональ хоёр, талуудын дундуур дайрсан шулуун хоёр.'},
 {type:'choice',q:'(2,−4) цэгийн Oy тэнхлэгийн хувьд үүсэх дүр аль вэ?',choices:['(2,4)','(−2,4)','(−2,−4)'],answer:'(−2,−4)',explain:'y өөрчлөгдөхгүй.'},
 {type:'num',q:'Цэгээс дүр хүртэл 18 см бол цэг тэнхлэгээс хэдэн сантиметр зайтай вэ?',answer:9,explain:'18 ÷ 2 = 9.'},
 {type:'choice',q:'Ox тэнхлэгийн хувьд аль цэг байрандаа үлдэх вэ?',choices:['(0,6)','(6,0)','(6,6)'],answer:'(6,0)',explain:'Ox тэнхлэг дээр y = 0.'}],
 summary:['Нугалахад хоёр хэсэг давхцана.','Тэнхлэгээс хоёр тийш ижил зай авна.','Oy тэнхлэгийн хувьд x, Ox тэнхлэгийн хувьд y эсрэг тоогоор солигдоно.'],
 glossary:[['Тэгш хэмийн тэнхлэг','Нугалахад дүрсийн хоёр хэсгийг давхцуулах шулуун.'],['Тэнхлэгийн тэгш хэмтэй дүрс','Шулууны хувьд тэгш хэмээр хувиргахад өөртэйгөө давхцах дүрс.']],
 links:[{title:'Параллел зөөлт',url:'#/m-8-1'},{title:'Дөрвөн өнцөгт',url:'#/m-7-10'}]
};
