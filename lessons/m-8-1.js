import {THREE as T} from './kit.js';
import {num} from './math3d.js';
import {station,block,bar,plate,pin,clamp,pair,practice,blue,gold,mint} from './motion.js';

const rounds=[
 ['Ачаа өргөе','Хавтанг баруун тийш 5, дээш 3 нэгж зөөгөөрэй.'],
 ['Мөр уншъя','Шар цэгээс ногоон хүрээний цэг хүртэлх чиглэлийг торон дээр тоолж олоорой.'],
 ['Хасах тэмдэг','(−6,−3) чиглэлд зөөгөөрэй.'],
 ['Оройг олоорой','Шар орой A(−2,2). (5,−4) чиглэлд зөөхөд очих A₁ цэгийг заагаарай.'],
 ['Буцах зам','Кран (7,−2) чиглэлд явж энд иржээ. Буцах чиглэлийг тохируулаарай.']
];
const jobs=[[-3,-2,5,3],[-3,2,6,-4],[3,1,-6,-3],[-2,2,5,-4],[4,-1,-7,2]];
const shape=[[-1,-1],[1,-1],[1,0],[0,0],[0,1],[-1,1]];
const mount=station(rounds,0x355675,({deck,grid,row,say,label,cursor,key,arrows,play,result,sfx,feedback})=>{
 let i,a,b,dx,dy,x,y,lift,beam,load,route,signs,meters,rails;
 const move=(u,v)=>{
  x=clamp(u,4);y=clamp(v,2);feedback.textContent='';
  cursor(x,y);
  const h=x-a,k=y-b;
  route[0].position.x=(x+a)/2;route[0].scale.x=Math.max(.01,Math.abs(h)-.25);
  route[1].position.y=(y+b)/2;route[1].scale.y=Math.max(.01,Math.abs(k)-.25);
  signs[0].position.x=x;signs[0].rotation.z=h<0?Math.PI:0;
  signs[1].position.y=y;signs[1].rotation.z=k<0?-Math.PI/2:Math.PI/2;
  route[0].visible=signs[0].visible=!!h;
  route[1].visible=signs[1].visible=!!k;
  meters[0].textContent=(h<0?'← ':'→ ')+Math.abs(h);
  meters[1].textContent=(k<0?'↓ ':'↑ ')+Math.abs(k);
  say(i===3?'A₁'+pair(x,y):'Чиглэл '+pair(h,k)+' · A'+pair(a,b));
 };
 function put(x,y,t){
  lift.position.set(x,y,.33+t*.42);beam.position.y=y;load.position.set(x,y,.07+t*.4);
  rails.forEach((m,j)=>{
   const side=j?1:-1,end=side*5.2,start=x+side*.56;
   m.position.x=(end+start)/2;m.scale.x=Math.abs(end-start)/3.48;
  });
 }
 function send(){
  const ok=x===a+dx&&y===b+dy;
  cursor();
  play(1.25,t=>put(a+(x-a)*Math.min(1,2*t),b+(y-b)*Math.max(0,2*t-1),Math.sin(Math.PI*t)),()=>{
   if(ok){
    beam.visible=lift.visible=false;
    sfx.metal();load.material.emissive.set(0x06835b);
    say('A'+pair(a,b)+' → A₁'+pair(x,y)+' · '+pair(dx,dy));
    result(true,['Бүх орой ижил чиглэлд ижил зайд шилжлээ.','Эхлээд баруун тийш 6, дараа нь доош 4 нэгж явлаа.','Хоёр тоо хоёулаа сөрөг тул зүүн тийш, дараа нь доош явлаа.','−2 + 5 = 3. Харин 2 − 4 = −2.','Явсан замаа буцахад хоёр тооны тэмдэг хоёулаа солигдлоо.'][i]);
   }else{
    const tip=x!==a+dx?'Хэвтээ зайг шар цэгээс эхэлж дахин тоолоорой.':'Дээш явахад хоёр дахь тоо өсөж, доош явахад багасна.';
    result(false,tip);play(.55,t=>put(x+(a-x)*t,y+(b-y)*t,Math.sin(Math.PI*t)),()=>cursor(x,y));
   }
  });
 }
 return {
  start(r){
   i=r.i;[a,b,dx,dy]=jobs[i];grid();
   for(const u of [-5.2,5.2]){
    block(deck,0x14253e,u,0,.05,.23,6.45,.09);
    block(deck,0x91b0c3,u,0,.11,.09,6.45,.05);
   }
   const outline=(u,v,c)=>{
    const pts=shape.map(([m,n])=>[m+u,n+v]);
    pts.forEach((p,j)=>bar(deck,c,p,pts[(j+1)%6],.09,.055));pin(deck,c,u,v,.13,.08);
   };
   outline(a,b,blue);
   if(i===1)outline(a+dx,b+dy,mint);
   load=plate(deck,shape,blue);load.name='cargo';load.userData.pts=shape;
   pin(load,gold,0,0,.185,.21);
   for(const [u,v] of [[-.7,.7],[.7,-.7],[-.7,-.7]])pin(load,0xc2eeff,u,v,.085,.15);
   beam=new T.Group();lift=new T.Group();deck.add(beam,lift);
   for(const side of [-1,1]){
    block(beam,gold,side*2.96,0,.55,3.48,.135,.125);
    block(beam,0x7997ac,5.2*side,0,.28,.34,.64,.22);
   }
   // Тэргэнцрийн хоёр талд дам нурууны уртыг тус тус өөрчилнө.
   rails=beam.children.filter((_,j)=>j%2===0);
   for(const side of [-1,1])bar(lift,gold,[side*1.25,0],[0,.84],.075,.18);
   block(lift,gold,0,.84,.18,.56,.32,.25);block(lift,0x263348,0,.84,.33,.28,.24,.04);
   route=[block(deck,gold,0,3.55,.1,1,.08,.08),block(deck,mint,5.63,0,.1,.08,1,.08)];
   signs=[gold,mint].map(c=>plate(deck,[[0,0],[-.36,.2],[-.36,-.2]],c,.1,.04,0));
   signs[0].position.y=3.55;signs[1].position.x=5.63;
   meters=[label('',0,4.48,'#ffcf68'),label('',5.25,4.48,'#8bffdb')];
   row.style.gridTemplateColumns='1fr 1fr 1.7fr 1fr 1fr';
   const buttons=arrows((u,v)=>move(x+u,y+v));
   row.replaceChildren(...buttons.slice(0,2),key('Зөөх',send,'math-check'),...buttons.slice(2));
   move(a,b);put(a,b,0);
   if(!i)play(1,t=>put(a-1+t,b,Math.sin(t*Math.PI)));
  },touch:move
 };
});

const rows=[
 ['Баруун тийш',(a,b)=>['Цэгийн x координат '+a+'. Баруун тийш '+b+' нэгж зөөв. Шинэ x хэд вэ?',a+b,'Баруун тийш явахад x өснө.',a+' дээр '+b+' нэгж нэмнэ.']],
 ['Доош',(a,b)=>['Цэгийн y координат '+a+'. Доош '+b+' нэгж зөөв. Шинэ y хэд вэ?',a-b,'Босоо байрлал хэрхэн өөрчлөгдөх вэ?',a+' тооноос '+b+' нэгж хасна.']],
 ['Чиглэл',(a,b)=>['Зүүн тийш '+a+', дээш '+b+' нэгж явах чиглэлийг сонгоорой.',pair(-a,b),'Хэвтээ шилжилтийг түрүүлж бичнэ.','Зүүн тийш явахад эхний тоо сөрөг.',[pair(a,b),pair(-a,b),pair(-a,-b)]]],
 ['Шинэ орой',(a,b,c)=>['A'+pair(-a,b)+' цэгийг '+pair(c,-b)+' чиглэлд зөөв. Дүрийн x координат хэд вэ?',c-a,'Хос бүрийн эхний тоог аваарай.',num(-a)+' + '+c+' = '+num(c-a)+'.']],
 ['Хэдээр зөөв?',(a,b)=>['B'+pair(2,a)+' цэг '+pair(2,-b)+' цэгт очив. Чиглэлийн хоёр дахь тоо хэд вэ?',-b-a,'Шинэ утгаас анхны утгыг хасаарай.',num(-b)+' − '+a+' = '+num(-b-a)+'.']],
 ['Буцаая',(a,b)=>[pair(a,-b)+' чиглэлд явлаа. Буцах чиглэл аль вэ?',pair(-a,b),'Очсон замаа буцааж төсөөлөөрэй.','Одоо зүүн тийш, дээш явна.',[pair(a,b),pair(-a,-b),pair(-a,b)]]],
 ['Анхны байр',(a,b)=>['Зүүн тийш '+a+' нэгж зөөхөд x = '+b+' болов. Анхны x хэд вэ?',b+a,'Урвуу чиглэлд яваарай.',b+' дээр '+a+' нэгж нэмнэ.']],
 ['Хоёр удаа',(a,b,c)=>['y = '+a+' байв. Эхлээд '+b+' нэгж доош, дараа нь '+c+' нэгж дээш зөөв. Эцсийн y хэд вэ?',a-b+c,'Доош явсан зайг хасаарай.',a+' − '+b+' + '+c+' = '+num(a-b+c)+'.']],
 ['Хөрш орой',(a,b,c)=>['A цэгийн x координат '+a+' байснаа '+num(-b)+' болов. Ижил зөөлтөөр x = '+c+' байсан B цэгийн x хэд болох вэ?',c-a-b,'Эхлээд A хэр хол явсныг олоорой.','Хоёр орой хоёулаа зүүн тийш '+(a+b)+' нэгж явна.']]
];
export default {
 id:'m-8-1',title:'Параллел зөөлт',chapter:'Бүлэг 8. Байршил, хөдөлгөөн',
 intro:'Агуулахын шал нүдтэй дэвтэр шиг харагдаж байна. Краны жолоочид хавтангийн ганцхан булан хаашаа очихыг хэлбэл бусад булан нь яах бол?',
 goals:['Чиглэлийг хос тоогоор бичих','Оройн дүрийг олох','Буцах чиглэлийг тодорхойлох'],
 lab:{mount,controls:'Кран жолоодох',alt:'Торон шалан дээрх өнцөгтэй хавтан, гүүрэн кран.',hint:'Цагаргийг чирэх эсвэл сум дарж очих газраа заагаарай. Нэг нүд нэг нэгж. «Зөөх» товчоор кранаа хөдөлгөөрэй. Таван алхамд **1 од** авна.'},
 concepts:[
 {icon:'🏗️',title:'Параллел зөөлт',text:'Дүрсийн бүх цэгийг нэг чиглэлд ижил зайгаар шилжүүлнэ. Хавтан эргэхгүй.'},
 {icon:'↗️',title:'Чиглэл',text:'Эхний тоо Ox дагуух шилжилтийг заана. Баруун тийш бол эерэг, зүүн тийш бол сөрөг. Хоёр дахь нь Oy дагуух шилжилт. Дээш бол эерэг, доош бол сөрөг.'},
 {icon:'📍',title:'Дүр',text:'Хувиргалтаар үүссэн цэг, хэрчим, дүрсийг дүр гэнэ. A цэгийн дүрийг A₁ гэж тэмдэглэж болно.'}],
 facts:[{label:'Жишээ · Лифт',text:'Эгц дээш 4 нэгж явбал чиглэл нь (0,4). Хэвтээ байрлал өөрчлөгдөхгүй.'},{label:'Шалгах арга',text:'Хавтангийн хоёр өөр оройг сонгоорой. Орой бүрээс дүр хүртэлх чиглэл ижил байх ёстой.'}],
 examples:[{title:'(−4,3) чиглэлд зөөе',steps:['Эхний цэг A(1,−2).','x = 1 − 4 = −3, y = −2 + 3 = 1.','Дүр нь A₁(−3,1).']},
 {title:'Буцах зам',steps:['(−3,1) цэгээс (1,−2) цэгт буцъя.','Баруун тийш 4, доош 3 нэгж явна.','Буцах чиглэл (4,−3).']}],
 practice:practice(rows),quiz:[
 {type:'num',q:'x = −4 байв. Баруун тийш 7 нэгж зөөвөл x хэд болох вэ?',answer:3,explain:'−4 + 7 = 3.'},
 {type:'choice',q:'(0,−6) чиглэлд хаашаа явах вэ?',choices:['Дээш','Доош','Зүүн тийш'],answer:'Доош',explain:'Хоёр дахь тоо сөрөг, эхнийх нь тэг.'},
 {type:'num',q:'(1,5) цэгийг (2,−8) чиглэлд зөөв. Дүрийн y хэд вэ?',answer:-3,explain:'5 − 8 = −3.'},
 {type:'choice',q:'(−5,2) чиглэлд явсан бол яаж буцах вэ?',choices:['(5,−2)','(−5,−2)','(5,2)'],answer:'(5,−2)',explain:'Баруун тийш 5, доош 2 нэгж явна.'},
 {type:'num',q:'6 см урт хэрчмийг (3,4) чиглэлд зөөв. Дүрийн урт хэдэн сантиметр вэ?',answer:6,explain:'Хоёр үзүүр ижил шилжих тул урт хэвээр.'}],
 summary:['Эхлээд хэвтээ, дараа нь босоо шилжилтийг бичнэ.','Координат бүр дээр харгалзах шилжилтийг нэмнэ.','Зөөлтөөр хэлбэр, хэмжээ хадгалагдана.'],
 glossary:[['Чиглэл','Хэвтээ ба босоо шилжилтийг дарааллаар бичсэн хос тоо.'],['Дүр','Хувиргалтын үр дүн.'],['Параллел зөөлт','Бүх цэгийг ижил чиглэлд ижил зайд шилжүүлэх хувиргалт.']],
 links:[{title:'Координатын хавтгай',url:'#/m-6-4'},{title:'Тэнхлэгийн тэгш хэм',url:'#/m-8-2'}]
};
