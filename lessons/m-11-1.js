import {station,block,bar,blue,gold,mint,practice,pin} from './motion.js';
import {THREE as T} from './kit.js';
const rounds=[
 ['Тав дахь зураас','Тав дахь зураас өмнөх дөрвөө дарна. Самбарт нийт хэдийг тэмдэглэсэн бэ?'],
 ['Гүүрэн дээр','Машин бүрийн өнгийг доод товчоор бүртгээрэй. Дээд товчоор тухайн машиныг дахин харж болно.'],
 ['Давтамж','Цэнхэр машины мөрийг уншаарай. Энэ өнгө хэдэн удаа таарсан бэ?'],
 ['Шоо хаяя','Дээд товчоор шоог зургаан удаа хаяарай. Хаях бүрдээ буусан нүдний тоог доод товчоор тохирох мөрөнд бүртгээрэй.'],
 ['Ачааг ангилъя','Бүхэл килограммаар хэмжсэн ачаа бүрийг тохирох завсарт нь бүртгээрэй. Завсрын эхний, сүүлийн тоо тухайн завсартаа орно.']
];
const traffic=[0,1,0,0,1,0,0,1,0],rolls=[2,5,4,1,6,3],loads=[24,19,20,29,30,25];
const mount=station(rounds,0x164258,({deck,say,result,pad,key,row,play,label,sfx,reduced,stage})=>{
 let i,n,marks;
 function record(k){
  const j=marks[k]++,x=-1.6+Math.floor(j/5)*2.7,y=i===0?0:i===4?2-k*2:-.8-k*1.9;
  const a=x+j%5*.5;
  const m=j%5===4?bar(deck,gold,[x-.3,y-.53],[x+1.82,y+.53],.16,.27):
   bar(deck,0xffffff,[a,y-.48],[a,y+.48],.13,.2);
  m.name='tally';m.userData.row=k;
  return m;
 }
 function sheet(names){
  names.forEach((s,k)=>{
   const y=i===4?2-k*2:-.8-k*1.9;
   block(deck,0x0c263e,0,y,.06,10.7,1.64,.1);
   block(deck,[blue,gold,mint][k],-5,y,.16,.22,1.35,.08);
   label(s,-3.4,y);
  });
 }
 function road(){
  block(deck,0x303a50,0,2,.1,10.7,3.3,.14);
  for(let j=-5;j<=5;j++)block(deck,0xeff5ff,j,1,.2,.55,.085,.05);
  const car=new T.Group();deck.add(car);car.name='car';
  const paint=block(car,blue,0,2.23,.63,2.38,1.04,.55);
  block(car,0x15395b,-.08,2.23,1,1.45,.92,.34);
  const roof=block(car,blue,-.13,2.23,1.2,.89,.92,.12);
  for(const s of [-1,1]){
   for(const x of [-.76,.76])block(car,0x081323,x,2.23+s*.56,.47,.46,.17,.32);
   block(car,0xfff4a1,1.16,2.23+s*.32,.92,.13,.21,.1);
   block(deck,0x91b2c2,-.4+s*.67,2,1.58,.12,3.32,.27);
  }
  for(let k=-4;k<=4;k++)block(deck,0xc68546,-.4,2+k*.36,1.42,1.45,.31,.12);
  let paused=false,time=0,last,frame;
  const pause=key('Түр зогсоох',()=>{
   paused=!paused;pause.textContent=paused?'Үргэлжлүүлэх':'Түр зогсоох';
   if(paused)cancelAnimationFrame(frame);
   else{last=null;if(time>=1)time=0;drive();}
  },'pause');
  function drive(now){
   if(paused||n===traffic.length||!stage.isConnected)return;
   if(last!=null)time=Math.min(1,time+(now-last)/(1350+n%3*430));
   last=now;car.position.x=-3.9+7.3*time;
   if(time<1)frame=requestAnimationFrame(drive);
  }
  function show(){
   if(frame)cancelAnimationFrame(frame);
   for(const m of [paint,roof])m.material.color.set(traffic[n]?gold:blue);
   say('Машин · '+(n+1)+' / '+traffic.length);
   paused=false;last=null;time=0;car.position.x=3.4;
   if(!reduced){pause.textContent='Түр зогсоох';drive();}
  }
  const again=key('Дахин харах',()=>{
   if(!reduced)return show();
   car.position.x=car.position.x>0?-3.9:3.4;
   say((car.position.x<0?'Гүүрний өмнө':'Гүүрний дараа')+' · '+(n+1)+' / '+traffic.length);
  },'replay');
  pad(reduced?[again]:[pause,again],['Цэнхэр','Шар'].map((s,k)=>key(s,()=>{
   if(k!==traffic[n])return result(false,'Машины дээврийн өнгийг мөрийн эхэн дэх өнгөтэй тулгаарай.');
   record(k);sfx.pop();
   if(++n<traffic.length)show();
   else{car.position.x=3.4;say('Бүртгэл · 9 машин');result(true,'Машин бүрд нэг зураас нэмлээ. Тав дахь зураас дөрвийг дарж, нэг багц боллоо.');}
  },'answer')));
  show();
 }
 return {start(r){
  i=r.i;n=0;marks=[0,0,0];
  if(!i||i===2){
   const total=i?traffic.filter(x=>!x).length:8;
   let missing;
   if(i){
    sheet(['Цэнхэр','Шар']);traffic.forEach(record);
    label('Өнгө',-3.4,1.35);label('Бүртгэл',0,1.35);label('Давтамж',3.75,1.35);
    missing=label('?',3.75,-.8);label(String(marks[1]),3.75,-2.7);
    say('Бүртгэлийн хүснэгт · 9 машин');
   }
   else{
    label('Бүртгэл',0,2.4);
    const lines=Array.from({length:total},()=>record(0));
    const big=new T.Group();deck.add(big);big.scale.set(1.8,1.8,1);
    lines.forEach(m=>{m.position.x-=.1;big.add(m);});
    say('Нэг зураас · Нэг машин');
    play(1.25,t=>lines.forEach((m,j)=>m.visible=j<Math.ceil(t*total)));
   }
   row.replaceChildren(...[7,8,6].map(v=>key(String(v),()=>{
    if(v===total&&missing)missing.textContent=String(v);
    result(v===total,v===total?(i?'Нэг тавт, нэг зураас байна. Цэнхэр машины давтамж 6.':'5 + 3 = 8. Ингэж тэмдэглэхийг тавтаар бүртгэх арга гэдэг.'):'Багц бүрийг таваар тоолоод задгай зураасыг нэмээрэй.');
   },'answer')));
   return;
  }
  if(i===1){sheet(['Цэнхэр','Шар']);road();return;}
  const dice=i===3,list=dice?rolls:loads,names=dice?['1–3','4–6']:['10–19','20–29','30–39'];
  sheet(names);
  let ready=!dice,die;
  const info=()=>say((dice?'Шоо':'Ачаа')+' · '+(n+1)+' / 6 · '+(dice?ready?list[n]+' нүд':'Хаяарай':list[n]+' кг'));
  const buttons=names.map((s,k)=>key(s,()=>{
   if(!ready)return result(false,'Эхлээд шоог хаяарай.');
   if(k!==(dice?Number(list[n]>3):Math.floor(list[n]/10)-1))return result(false,'Утга нь сонгосон завсрын гадна байна.');
   record(k);sfx.pop();ready=!dice;
   if(++n<6)info();
   else{say('Давтамж · '+marks.slice(0,names.length).join(' · '));result(true,dice?'Хоёр мөрийн давтамжийн нийлбэр хаялтын тоотой тэнцүү.':'Завсрууд давхцахгүй тул ачаа бүр нэг мөрөнд орлоо.');}
  },'answer'));
  if(dice){
   die=new T.Group();deck.add(die);die.position.set(0,1.94,1.72);
   block(die,0xffefd0,0,0,0,2.25,2.25,2.25);
   const faces=[[0,0],[0,1],[-1,0],[1,0],[0,-1],[0,2]].map(([a,b],index)=>{
    const face=new T.Group(),v=index+1;
    face.rotation.set(a*Math.PI/2,b*Math.PI/2,0);
    face.name='face';die.add(face);
    for(const [k,[x,y]] of [[0,0],[-1,1],[1,-1],[1,1],[-1,-1],[-1,0],[1,0]].entries()){
     if(k?k<=v-v%2:v%2)pin(face,0x182443,x*.66,y*.66,.17,1.14);
    }
    return face;
   });
   pad([key('Шоо хаях',()=>{
    if(ready)return result(false,'Өмнөх хаялтаа эхлээд бүртгээрэй.');
    const from=die.quaternion.clone(),to=faces[list[n]-1].quaternion.clone().invert();
    ready=true;
    play(.67,t=>{
     die.quaternion.slerpQuaternions(from,to,t);
     die.rotateX(t*Math.PI*2);
     die.position.z=1.72+.68*Math.sin(Math.PI*t);
    },info);
   },'roll')],buttons);
  }else row.replaceChildren(...buttons);
  info();
 }};
});
const rows=[
 ['Багц',(a,b)=>[a+' бүтэн тавт, '+b%5+' задгай зураас нийт хэдийг заах вэ?',5*a+b%5,'Багц бүр тавтай.','Багцуудыг тав таваар тоолоод үлдсэнийг нэмнэ.']],
 ['Үлдэгдэл',(a,b)=>[5*a+b%5+' удаа тэмдэглэв. Хэдэн зураас багцад ороогүй вэ?',b%5,'Тавтаар багцлаарай.','Тавд хуваасан үлдэгдлийг авна.']],
 ['Давтамж',(a,b)=>['Шар '+a+', цагаан '+b+' машин өнгөрөв. Нийт хэд вэ?',a+b,'Хоёр өнгийг хамтад нь тоолоорой.','Давтамжуудыг нэмнэ.']],
 ['Бүтэн багц',(a,b)=>[5*a+b%5+' зураасаар хэдэн бүтэн тавт үүсэх вэ?',a,'Задгай зураасыг орхиорой.','Тавд хуваагаад бүхэл хэсгийг авна.']],
 ['Хоосон нүд',(a,b,c)=>['Нийт '+(a+b+c)+' дугуйнаас '+a+' нь улаан, '+b+' нь шар. Үлдсэн нь ногоон бол хэд нь ногоон бэ?',c,'Хоёр өнгийн тоог нэмээрэй.','Нийлбэрийг нийтээс хасна.']],
 ['Зөрөө',(a,b)=>['Өглөө '+(a+b)+', орой '+b+' автобус явжээ. Өглөө хэдээр олон бэ?',a,'Хоёр давтамжийг харьцуулаарай.','Ихээс багыг хасна.']],
 ['Завсар',(a,b,c)=>['Ачаануудын жин '+[a+10,20+b,18+c,25+a,19].join(', ')+' кг. 20–29 кг завсарт хэдэн ачаа орох вэ?',1+Number(c>=2)+Number(a<=4),'Хоёр захыг оруулна.','20 хүрсэн, 30 хүрээгүй жинг тоолно.']],
 ['Дутуу бүртгэл',(a,b)=>['Шоог '+(5*a+b)+' удаа хаяв. Бүртгэлд '+a+' бүтэн тавт л байв. Хэдэн хаялтыг бүртгээгүй вэ?',b,'Тавтуудыг задлаарай.','Нийтээс тэмдэглэсэн тоог хасна.']],
 ['Хоёр мөр',(a,b,c)=>['А мөрөнд '+a+' тавт, Б мөрөнд '+b+' тавт ба '+c%5+' задгай зураас бий. Нийт хэд вэ?',5*(a+b)+c%5,'Эхлээд тавтуудыг нэгтгээрэй.','Бүх тавтыг тоолоод задгай зураасыг нэмнэ.']]
];
export default {
 id:'m-11-1',chapter:'Бүлэг 11. Өгөгдөл цуглуулах, дүрслэх',title:'Өгөгдөл цуглуулах, бүртгэх',
 intro:'Гүүрэн дээр хамт зогсоё. Машин өнгөрөх бүрд тоогоо цээжлэх гэвэл будилж мэднэ. Өнгө бүрд нэг мөр гаргаад үзье.',
 goals:['Ажигласнаа тавтаар бүртгэх','Давтамжийг олох','Утгуудыг завсраар бүлэглэх'],
 lab:{mount,controls:'Ажиглах · Бүртгэх',alt:'Гүүрэн доогуур өнгөрөх машин, шооны хаялт, ачааны жинг мөр мөрөөр бүртгэнэ.',hint:'Өнгө эсвэл завсрыг сонгоход нэг зураас нэмэгдэнэ. Тайван ажиглаарай. Таван алхмын дараа **1 од** авна.'},
 concepts:[
 {icon:'🚙',title:'Өгөгдөл',text:'Юуг ажиглахаа эхлээд шийдээрэй. Машины өнгө, зорчигчийн тоо хоёр өөр асуултад хариулна.'},
 {icon:'📝',title:'Бүртгэлийн хүснэгт',text:'Эхний баганад өнгийг бичнэ. Дараагийн баганад зураасаар тэмдэглэнэ. Сүүлийн баганад давтамжийг бичнэ.'},
 {icon:'📦',title:'Завсар',text:'Бүхэл тоон утгуудыг 10–19, 20–29 гэж бүлэглэж болно. 19 эхний мөрөнд, 20 дараагийн мөрөнд орно.'}],
 facts:[{label:'Жишээ · Хоосон мөр',text:'Ногоон машин өнгөрөөгүй бол давтамж нь 0.'},{label:'Жишээ · Шалгах арга',text:'12 удаа шоо хаявал зургаан талын давтамжийн нийлбэр 12 байна.'}],
 examples:[{title:'Зогсоол',steps:['Улаан машины мөрөнд хоёр тавт, нэг зураас бий.','5 + 5 + 1 = 11.','Улаан машины давтамж 11.']},{title:'Уутны жин',steps:['Жин нь 18, 21, 19, 20, 22 кг.','10–19 кг завсарт хоёр уут орно.','20–29 кг завсарт гурван уут орно.']}],
 practice:practice(rows),quiz:[
 {type:'num',q:'Нэг тавт, дөрвөн задгай зураас хэдийг заах вэ?',answer:9,explain:'5 + 4 = 9.'},
 {type:'num',q:'17 зурааснаас хэдэн бүтэн тавт гарах вэ?',answer:3,explain:'Гурван тавт үүсэж, хоёр зураас үлдэнэ.'},
 {type:'num',q:'Шоо хаяхад 2, 3, 2, 2, 5 буув. Хоёр нүдний давтамж хэд вэ?',answer:3,explain:'Хоёр нүд гурван удаа буусан.'},
 {type:'choice',q:'30 кг аль завсарт орох вэ?',choices:['20–29 кг','30–39 кг','40–49 кг'],answer:'30–39 кг',explain:'30 бол 30–39 завсрын эхний тоо.'},
 {type:'num',q:'Нийт 16 машинаас 7 нь цэнхэр, үлдсэн нь шар. Шар машины давтамж хэд вэ?',answer:9,explain:'16 − 7 = 9.'}],
 summary:['Тав дахь зураасаар өмнөх дөрвийг багцална.','Давтамжуудын нийлбэрээр бүртгэлээ шалгаарай.'],
 glossary:[['Өгөгдөл','Ажиглаж, тоолж эсвэл хэмжиж цуглуулсан мэдээлэл.'],['Давтамж','Тухайн утга хэдэн удаа тохиолдсоныг заах тоо.'],['Тавтаар бүртгэх арга','Дөрвөн босоо зураасыг тав дахь зураасаар хөндлөн дарж тэмдэглэх арга. Ийм таван зураасны багцыг тавт гэнэ.']],
 links:[{title:'Өгөгдлийг график, диаграммаар дүрслэх',url:'#/m-11-2'},{title:'Дунджууд ба далайц',url:'#/m-12-1'}]
};
