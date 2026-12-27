import {THREE as T,canvasTexture,h} from './kit.js';
import {station,part,block,pin,plate,practice,rad,blue,gold} from './motion.js';

export const minutes=(h,m=0)=>((h*60+m)%1440+1440)%1440;
const elapsed=(a,b)=>minutes(0,b-a);
const two=n=>String(n).padStart(2,'0');
const time=n=>two(Math.floor(n/60))+':'+two(n%60);
const trips=[
 ['Зүүгээ тааруулъя','Минутын зүүг чирээд 14:25 болгож тааруулаарай.',14,10,14,25],
 ['Өглөө юу, орой юу?','Оройн 7 цаг 40 минутыг 24 цагийн системээр үзүүлээрэй.',7,40,19,40],
 ['Хөндийгөөс нуур хүртэл','Хөндийгөөс нуур хүртэл хэр удах вэ? Цагийг урагшлуулаарай.',17,40,20,10],
 ['Шөнө дундын аялал','Нуураас хөдөлж маргааш нь уулын өртөөнд хүрнэ. Хэдэн цаг, хэдэн минут явах вэ?',22,5,1,45],
 ['Уулын өртөө','Тэрэг уулын өртөөнд хэдэн минут зогсох вэ?',1,45,2,0]
];
function timetable(step){
 const at=(i,j)=>time(minutes(trips[i][j],trips[i][j+1]));
 const table=h('table',{'aria-label':'Жишээ хуваарь'},h('caption',{},'Жишээ хуваарь'));
 Object.assign(table.style,{width:'100%',textAlign:'center',fontSize:'.9rem',marginTop:'6px'});
 const rows=[['Өртөө','Ирэх','Явах'],['Хөндий','—',at(2,2)],['Нуур',at(2,4),at(3,2)],['Уул',at(4,2),at(4,4)]];
 rows.forEach((cells,i)=>{
  const tr=h('tr');
  cells.forEach((s,j)=>{
   const cell=h(i&&j?'td':'th',{},s);
   if((j===2&&i===step-1)||(j===1&&i===Math.min(3,step))){
    Object.assign(cell.style,{background:'#173956',color:'#ffdf85',borderRadius:'6px'});
   }
   tr.append(cell);
  });
  table.append(tr);
 });
 return table;
}
const ink=0x13243d;
function dial(p){
 const map=canvasTexture(960,960,g=>{
  g.translate(480,480);
  for(const [r,c] of [[480,'#153656'],[372,'#fff6dc']]){
   g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.fill();
  }
  g.textAlign='center';g.textBaseline='middle';g.font='bold 77px system-ui';
  for(let k=0;k<60;k++){
   const a=rad(k*6);
   g.save();g.rotate(a);g.fillStyle='#163151';g.fillRect(-4,-276,k%5?6:11,k%5?12:28);g.restore();
   if(k%5)continue;
   for(const [r,n,c] of [[322,k/5||12,'#163151'],[424,k?k/5+12:'00','#ffe193']]){
    g.fillStyle=c;g.fillText(n,r*Math.sin(a),-r*Math.cos(a),94);
   }
  }
 });
 part(p,new T.CylinderGeometry(3.91,3.91,.24,72),gold,0,0,.14).rotation.x=Math.PI/2;
 const face=new T.Mesh(new T.CircleGeometry(3.79,96),new T.MeshBasicMaterial({map}));
 face.position.z=.27;p.add(face);
 const hands=['hour','minute'].map((name,i)=>{
  const arm=new T.Group();p.add(arm);arm.name=name;
  const w=i?.082:.145;
  plate(arm,[[-w,-.31],[w,-.31],[w,i?1.8:1.02],[0,i?2.08:1.32],[-w,i?1.8:1.02]],i?0xcf3810:ink,.32+.13*i,.08,.012);
  return arm;
 });
 pin(p,gold,0,0,.18,.59);
 return hands;
}
function railway(p){
 for(let j=-10;j<=10;j++)block(p,0x875647,j*.52,-3.98,.08,.23,.6,.12);
 for(const y of [-4.1,-3.86])block(p,0xb5d3de,0,y,.18,10.9,.08,.1);
 const car=new T.Group();p.add(car);car.name='train';car.position.set(-4,-3.8,.31);car.scale.set(.83,.55,1);
 for(const x of [-.92,-.39,.33,.86])pin(car,ink,x,0,.17,.14);
 block(car,blue,0,.3,0,2.2,.39,.27);
 block(car,gold,-.64,.72,0,.86,.58,.27);
 block(car,ink,-.63,.74,.16,.54,.36,.07);
 block(car,ink,-.64,1.06,0,1.03,.12,.38);
 block(car,gold,.35,.58,0,.27,.35,.22);
 pin(car,0xffefd3,1,.39,.16,.13);
 return car;
}
const mount=station(trips,0x294961,({deck,key,row,label,say,play,cursor,result,feedback,ask})=>{
 const cx=-1.76,cy=.48;
 let i,start,end,value,hour,minute,car,screen,sky,mode,previous;
 function set(n,moving=false){
  value=i<2?minutes(0,n):Math.min(1439,Math.max(0,n));
  const now=i<2?value:minutes(0,start+value);
  hour.rotation.z=-rad(now*.5);minute.rotation.z=-rad(now*6);
  const a=mode?-hour.rotation.z:-minute.rotation.z;
  cursor(cx+1.22*Math.sin(a),cy+1.22*Math.cos(a));
  screen.textContent=time(now);
  sky.textContent=now>=360&&now<1080?'☀ Өдөр':'☾ Шөнө';
  if(i===2||i===3)car.position.x=-4+8*Math.min(1,value/elapsed(start,end));
  else if(i===4)car.position.x=3.7;
  say(time(now)+' · '+(i<2?(mode?'Цагийн зүү':'Минутын зүү'):Math.floor(value/60)+' цаг '+value%60+' минут')+(moving?' …':''));
  feedback.textContent='';
 }
 function check(){
  const goal=i<2?end:elapsed(start,end);
  if(value!==goal)return result(false,i<2?
   (value%720===end%720?'Зүү зөв ч хоногийн нөгөө хагасыг сонгожээ.':value%60!==end%60?'Урт зүү хоёр тооны хооронд таван минут явна.':'Богино зүү бүтэн тойроход 12 цаг өнгөрнө.'):
   (value>goal?'Самбарын доод цагаас хэтэрчээ.':i===3?'Шөнө дунд хүртэлх хугацаан дээр дараагийн өдрийн хугацааг нэмээрэй.':'Самбарын доод цаг хүртэл урагшлуулаарай.'));
  screen.style.color='#83ffce';
  result(true,['Урт зүү 5 дээр ирэхэд 25 минут боллоо. Богино зүү 2 ба 3-ын хооронд байна.','Оройн 7 цаг дээр 12 цаг нэмэхэд 19 цаг болно. Минут хэвээр.','17:40-өөс 19:40 хүртэл 2 цаг, тэндээс 20:10 хүртэл 30 минут явлаа.','Шөнө дунд хүртэл 1 цаг 55 минут. Дараа нь 1 цаг 45 минут. Нийт 3 цаг 40 минут.','Нэг өртөөний явах цагаас ирэх цагийг хасахад 15 минут гарлаа.'][i]);
 }
 return {
  start(r){
   i=r.i;mode=false;
   const [,,a,b,c,d]=trips[i];start=minutes(a,b);end=minutes(c,d);
   const clock=new T.Group();deck.add(clock);clock.position.set(cx,cy,0);
   [hour,minute]=dial(clock);car=railway(deck);
   block(deck,ink,3.95,.3,.08,3.44,6.94,.12);
   sky=label('',3.95,3.08,'#ffd67b');
   screen=label('',3.95,1.68,'#7fecff');screen.style.fontSize='clamp(17px,2vw,24px)';
   if(i<2){
    // Цагны хоёр цагирагийн тайлбар: дотор талынх 12, гадна талынх 24 цагийн.
    label('Дотор 12',3.95,-.2);label('Гадна 24',3.95,-1.48,'#ffda84');
   }else{
    ask.append(timetable(i));
    label('Жишээ',3.95,.5,'#ffd67b');
    label(time(start),3.95,-.46);label('↓',3.95,-1.42);label(time(end),3.95,-2.38);
   }
   const shift=n=>{const from=value;play(.35,t=>set(from+Math.round(n*t),t<1));};
   const submit=key('Шалгах',check,'math-check');
   const controls=[60,5,1,-60,-5,-1].map((n,j)=>key(['+1 цаг','+5 мин','+1 мин','−1 цаг','−5 мин','−1 мин'][j],()=>shift(n),'step'));
   if(i<2)controls.push(key('Зүү солих',()=>{mode=!mode;set(value);},'switch'),key('+12 цаг',()=>set(value+720),'half'));
   else submit.style.gridColumn='1 / -1';
   row.replaceChildren(...controls,submit);
   set(i<2?start:0);
   if(!i)play(.85,t=>set(start-10+Math.round(10*t),t<1));
  },
  touch(x,y,phase){
   const dx=x-cx,dy=y-cy;
   if(phase==='pointerdown')previous=null;
   if(Math.hypot(dx,dy)<.42||phase==='pointercancel')return;
   const units=mode?12:60;
   const mark=Math.round(Math.atan2(dx,dy)*units/(2*Math.PI));
   const now=i<2?value:start+value;
   if(previous==null)previous=mode?Math.round(now/60):now;
   const delta=minutes(0,mark-previous+units/2)%units-units/2;
   previous=mark;set(value+delta*(mode?60:1));
  }
 };
});
const rows=[
 ['Цагийг минутаар',a=>[a+' цаг нийт хэдэн минут вэ?',a*60,'Нэг цагт хэдэн минут байдаг вэ?',a+' удаа 60 минут авна.']],
 ['Үдээс хойш',(a,b)=>['Үдээс хойш '+a+' цаг '+b*5+' минут болжээ. 24 цагийн системээр цагийн тоог хэд гэж бичих вэ?',a+12,'Үдээс хойших цагийг бодоорой.','Цаг дээр 12-ыг нэмнэ.']],
 ['Богино зүү',a=>[time(minutes(a+12,0))+' болжээ. Богино зүү аль тоог заах вэ?',a,'Зүү хоёр дахь тойрогтоо явж байна.','Цагаас 12-ыг хасна.']],
 ['Зогсолт',(a,b)=>['Тэрэг '+time(minutes(a,50))+' цагт ирж, '+time(minutes(a+1,b*5))+' цагт явлаа. Хэдэн минут зогсов?',10+b*5,'Дараагийн бүтэн цаг хүртэл тоолоорой.','Эхний 10 минут дээр '+b*5+' минут нэмнэ.']],
 ['Замд',(a,b,c)=>['Нислэг '+time(minutes(a,5*b))+' цагаас '+time(minutes(a+c,5*b+15))+' цаг хүртэл үргэлжлэв. Нийт хэдэн минут вэ?',c*60+15,'Эхлээд бүтэн цагуудыг тоолоорой.',c+' цагийг минут болгоод 15-ыг нэмнэ.']],
 ['Хоног солигдоход',(a,b)=>[time(minutes(23,a*5))+' цагаас маргаашийн '+time(minutes(0,b*5))+' хүртэл хэдэн минут вэ?',elapsed(minutes(23,a*5),b*5),'Шөнө дунд хүртэл хэдэн минут вэ?','60 − '+a*5+' + '+b*5+' гэж бодно.']],
 ['Хэзээ хүрэх вэ?',(a,b,c)=>{
  const t=minutes(22,a*5),n=60*b+5*c,at=minutes(0,t+n);
  return [time(t)+' цагт хөдөлж '+n+' минут явбал хэдэн цагт хүрэх вэ?',time(at),'Бүтэн цагийг ялгаарай.','Хоног солигдвол 00:00 цагаас үргэлжлүүлнэ.',[time(minutes(1,at)),time(at),time(minutes(0,at-10))]];
 }],
 ['Хоёр зогсолт',(a,b,c)=>['Нийт '+a+' цагийн аяллын үеэр '+b+' минут, '+c+' минут зогсов. Хөдөлсөн хугацаа хэдэн минут вэ?',60*a-b-c,'Зогссон хугацааг нийлүүлээрэй.','Нийт минутаас хоёр зогсолтыг хасна.']],
 ['Дараагийн өдөр',(a,b)=>['Өнөөдрийн '+time(minutes(a,30))+' цагаас маргаашийн '+time(minutes(a+b,30))+' хүртэл хэдэн цаг вэ?',24+b,'Маргаашийн мөн цаг хүртэл нэг хоног.', '24 цаг дээр '+b+' цаг нэмнэ.']]
];
export default {
 id:'m-9-11',chapter:'Бүлэг 9. Хэмжих нэгж',title:'12 ба 24 цагийн систем, цагийн хуваарь',
 intro:'Тасалбар дээр 19:40 гэжээ. Буудлын цагийн богино зүү аль хоёр тооны хооронд байх бол? Хоёулаа зүүг нь тааруулж үзье.',
 goals:['Зүүт цагийг унших','Цагийг хоёр системээр бичих','Хуваариас аяллын болон зогсолтын хугацааг олох'],
 lab:{mount,controls:'Зүү чирэх · Цаг нэмэх',alt:'Зүүт цаг, тоон дэлгэц, зам дээрх галт тэрэг.',hint:'Цагаргийг чирж зүүг эргүүлээрэй. Эхний хоёр алхамд «Зүү солих» товчоор богино зүүг сонгоно. Самбарын дээд цаг нь эхлэх, доод цаг нь дуусах мөч. Таван алхамд **1 од** авна.'},
 concepts:[
 {icon:'🕑',title:'Зүүт цаг',text:'Урт зүү минут, богино зүү цаг заана. Урт зүү нэг бүтэн тойроход богино зүү дараагийн тоонд хүрнэ.'},
 {icon:'🌓',title:'Хоногийн хоёр хагас',text:'12 цагийн системд өглөө, оройг үгээр ялгана. 24 цагийн системд шөнө дунд 00:00, үд дунд 12:00 болно. Үдээс хойших 1–11 цаг дээр 12 цаг нэмнэ.'},
 {icon:'🚆',title:'Хоёр өөр хугацаа',text:'Явсан хугацааг олохдоо хоёр өртөөний цагийг харна. Зогсолтыг олохдоо нэг өртөөнд ирсэн, тэндээс явсан цагийг харна.'}],
 facts:[{label:'Жишээ · Өглөө ба орой',text:'06:15 ба 18:15 цагт хоёр зүү яг ижил байрлана.'},{label:'Шөнө дунд',text:'23:59 цагаас нэг минутын дараа шинэ хоног эхэлнэ.'}],
 examples:[{title:'Жишээ · Шөнийн нислэг',steps:['23:35 цагт хөөрч маргааш 01:10 цагт буув.','Шөнө дунд хүртэл 25 минут, түүнээс хойш 70 минут нисэв.','Нийт 95 минут буюу 1 цаг 35 минут.']},{title:'Жишээ · Өртөө',steps:['16:48 цагт ирээд 17:06 цагт хөдөлжээ.','Бүтэн цаг хүртэл 12 минут, дараа нь 6 минут.','Зогсолт 18 минут үргэлжлэв.']}],
 practice:practice(rows),quiz:[
 {type:'choice',q:'Оройн 8 цаг 10 минутыг яаж бичих вэ?',choices:['08:10','18:10','20:10'],answer:'20:10',explain:'8 + 12 = 20. Минут өөрчлөгдөхгүй.'},
 {type:'num',q:'2 цаг 35 минут нийт хэдэн минут вэ?',answer:155,explain:'120 + 35 = 155.'},
 {type:'choice',q:'24 цагийн системд шөнө дундыг яаж бичих вэ?',choices:['12:00','00:00','00:30'],answer:'00:00',explain:'00:00 цагт хоног эхэлнэ.'},
 {type:'num',q:'23:45 цагаас дараагийн өдрийн 00:20 хүртэл хэдэн минут вэ?',answer:35,explain:'15 + 20 = 35.'},
 {type:'num',q:'12:54 цагт ирээд 13:07 цагт явбал хэдэн минут зогсох вэ?',answer:13,explain:'6 + 7 = 13.'}],
 summary:['Хоногт 24 цаг, цагт 60 минут, минутад 60 секунд бий.','Хоног солигдвол хугацааг шөнө дундаар нь хоёр хэсэг болгож бодож болно.'],
 glossary:[['Цагийн хуваарь','Хэзээ ирэх, хэзээ явах зэрэг цагийг дарааллаар нь харуулсан хүснэгт.'],['Үргэлжлэх хугацаа','Эхлэх мөчөөс дуусах мөч хүртэлх хугацаа.']],
 links:[{title:'Урт, хүнд, багтаамжийг хэмжих нэгж',url:'#/m-9-12'},{title:'Аналоги болон дижитал хэмжих багаж',url:'#/m-9-13'}]
};
