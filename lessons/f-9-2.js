import {THREE as T,h,button,canvasTexture} from './kit.js';
import {V,mesh,box,ball,cyl,tube,std,glow,put,label} from './parts.js';
import {workshop} from './workshop.js';

const pi=Math.PI,abs=Math.abs,dirs=[-1,1],num=n=>String(n).replace('.',',');
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const names=['Соронзон орныг хар','Хадаасыг соронз болго','Мотор угсар','Аавын мотор'];
const parts=['Соронз','Ороомог','Голын тэнхлэг','Сэлгүүр','Зай'];
const safety='Жижиг дугуй соронзыг бага дүүгийнхээ хүрэх газарт хэзээ ч бүү орхи. Залгивал амь насанд аюултай, тэр даруй эмнэлэгт хандана. Гэрийн розеткаар хэзээ ч туршилт хийхгүй. Утас, зай хална: 5 секундээс удаан бүү залга, том хүнтэй хамт хий.';
export function field(x,y,bars){
 let u=0,v=0;
 for(const b of bars)for(const d of dirs){
  const dx=x-b.x-d*1.32,dy=y-b.y,r=Math.hypot(dx,dy);
  if(!r)continue;
  const k=b.p*d/r**3;
  u+=k*dx;v+=k*dy;
 }
 return [u,v];
}
export function clips(n,c,wood){
 const i=1.5*c/3;
 return {i,count:wood?0:Math.min(30,Math.floor(.008*(n*i)**2))};
}
export function motor(c,l){
 const k=.02,R=1,u=1.5*c,i=Math.min(u/R,.01*l/k),w=(u-i*R)/k;
 return {i,w,rpm:w*30/pi,stall:w===0};
}
export const state=mask=>mask===31?'run':mask===23?'swing':'off';
export const direction=(cell,pole,wind=1)=>cell*pole*wind;
// Өнцгийг тогтвортой байрлалаас хэмжинэ. Сэлгүүртэй үед хагас эргэлт тутамд гүйдэл солигдоно.
export function torque(theta,split,B,I,L,width,turns){
 const force=B*I*L,sine=Math.sin(theta);
 return turns*force*width*(split?abs(sine):sine);
}
export function step(r,dt,split,sign){
 // Угсралтын үзүүлэнгийн нэгж загвар. Инерц ба унтралтыг хөдөлгөөн ялгарч харагдахаар сонгов.
 const n=Math.max(1,Math.ceil(dt*240)),h=dt/20/n;
 for(let j=0;j<n;j++){
  const moment=torque(pi/2-r.a,split,1,sign,1,1,5);
  r.v+=(3360*moment-(split?72:92)*r.v)*h;
  r.a+=r.v*h;
 }
 if(!split&&abs(r.v)<.24&&abs(r.a-sign*pi/2)<.005){r.v=0;r.a=sign*pi/2;}
}

// Самбарын ар, нүүрний найман буланг дэлгэцэд буулгана.
export function fit(camera,w,height){
 camera.aspect=w/height;camera.zoom=1;
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 let span=0;
 for(const x of [-5,5])for(const y of [-3.8,3.8])for(const z of [-.42,0]){
  const p=V(x,y,z).project(camera);
  span=Math.max(span,Math.abs(p.x),Math.abs(p.y));
 }
 camera.zoom=.89/span;camera.updateProjectionMatrix();
}
const metal=c=>std(c,{roughness:.29,metalness:.52});
const group=(parent,x=0,y=0,z=0)=>{
 const o=put(new T.Group(),x,y,z);parent.add(o);return o;
};
function wood(){
 const map=canvasTexture(1024,768,(c,w,height)=>{
  c.fillStyle='#bd7b47';c.fillRect(0,0,w,height);
  for(let i=0;i<480;i++){
   c.strokeStyle=i%3?'#61230920':'#ffd58c55';c.lineWidth=i%4+.5;
   c.beginPath();
   for(let x=0;x<=w;x+=8)c.lineTo(x,i*1.62+4*Math.sin(.014*x+i*.12)+2*Math.cos(.031*x+i*.04));
   c.stroke();
  }
  for(let y=0;y<height;y+=128){
   c.fillStyle='#3f1c1277';c.fillRect(0,y,w,3);c.fillStyle='#ffd49699';c.fillRect(0,y+3,w,2);
  }
 });
 return std(0xffffff,{map});
}
function battery(root,x,len,reverse){
 const g=group(root,x,-2.5,.61);
 g.rotation.z=reverse?Math.PI:0;
 const copper=metal(0xff9755),r=Math.min(.57,len*.21);
 function roll(a,b,m,d=r){
  const o=cyl(d,d,b-a,m,(a+b)/2,0,0);o.rotation.z=-Math.PI/2;g.add(o);
 }
 const l=len/2;
 roll(-l+.08,.16*l,std(0x116ad4));roll(.16*l,l-.18,std(0xff681c));
 roll(.12*l,.19*l,glow(0xffce70),r+.012);
 roll(-l,-l+.09,metal(0xb1c4db));roll(l-.18,l-.11,copper);roll(l-.11,l,copper,r*.5);
 for(const sign of [-1,1]){
  const u=.52*l*sign;
  g.add(box(.47,.105,.04,glow(0xffffff),u,0,r+.01));
  if(sign>0)g.add(box(.105,.47,.04,glow(0xffffff),u,0,r+.011));
 }
}

function block(parent,w,height,depth,x,y,z,p){
 const path=new T.Shape(),a=w/2,b=height/2;
 path.moveTo(-a,-b);path.lineTo(a,-b);path.lineTo(a,b);path.lineTo(-a,b);path.closePath();
 const geo=new T.ExtrudeGeometry(path,{depth,bevelSize:.085,bevelThickness:.085,bevelSegments:4});
 parent.add(mesh(geo,std(p>0?0xe32b29:0x1258cb,{roughness:.3}),x,y,z),
  label(64).write(p>0?'N':'S','white',1.06));
 put(parent.children.at(-1),x,y,z+depth+.1);
}
function instances(g,geo,m,n){
 const o=new T.InstancedMesh(geo,m,n);
 o.frustumCulled=false;g.add(o);return o;
}
function compass(g,s,wide){
 const cols=wide?11:9,rows=wide?9:7,n=rows*cols,k=wide ? .81 : 1;
 const bases=instances(g,new T.CylinderGeometry(.394*k,.426*k,.084,24).rotateX(pi/2),std(0x182943),n);
 const pins=instances(g,new T.SphereGeometry(.065*k,8,6),metal(0xffc35f),n);
 const needles=dirs.map(d=>instances(g,new T.ConeGeometry(.108*k,.36*k,4).rotateZ(-pi/2*d).translate(d*.17*k,0,0),glow(d>0?0xff4435:0xe6f6ff),n));
 const bars=s.bars.map(b=>{
  const o=group(g);
  for(const d of dirs)block(o,1.42,1.01,.34,d*.8,0,.33,b.p*d);
  return o;
 });
 const m=new T.Matrix4();
 let map,ctx,last;
 if(s.lines){
  map=canvasTexture(1000,760,c=>ctx=c);
  g.add(mesh(new T.PlaneGeometry(10,7.6),glow(0xffffff,{map,transparent:true,depthWrite:false}),0,0,.055));
 }
 return dt=>{
  let moving=false;
  s.bars.forEach((b,i)=>{
   if(b.to!=null){
    b.x+=(b.to-b.x)*Math.min(1,dt*12);
    if(abs(b.to-b.x)<.01){b.x=b.to;b.to=null;}
    moving=true;
   }
   put(bars[i],b.x,b.y,0);
  });
  const key=s.bars.map(b=>[b.x,b.y]).join();
  if(last===key&&!moving)return;
  last=key;
  for(let i=0;i<n;i++){
   const x=8.34*((i%cols)/(cols-1)-.5),y=5.94*(Math.floor(i/cols)/(rows-1)-.5);
   const [u,v]=field(x,y,s.bars);
   bases.setMatrixAt(i,m.makeTranslation(x,y,.105));
   pins.setMatrixAt(i,m.makeTranslation(x,y,.204));
   m.makeRotationZ(Math.atan2(v,u)).setPosition(x,y,.18);
   for(const o of needles)o.setMatrixAt(i,m);
  }
  for(const o of [bases,pins,...needles])o.instanceMatrix.needsUpdate=true;
  if(!ctx)return;
  ctx.clearRect(0,0,1000,760);ctx.beginPath();
  for(const b of s.bars)for(const d of dirs)for(let j=0;j<5;j++){
   const a=.97+j*.327;
   let x=b.x+b.p*(1.32+.18*Math.cos(a)),y=b.y+d*.18*Math.sin(a);
   ctx.moveTo(500+x*100,380-y*100);
   for(let i=0;i<220;i++){
    const [u,v]=field(x,y,s.bars),r=Math.hypot(u,v);
    if(!r||abs(x)>4.74||abs(y)>3.54||s.bars.some(t=>Math.hypot(x-t.x+t.p*1.32,y-t.y)<.14))break;
    x+=.069*u/r;y+=.069*v/r;ctx.lineTo(500+x*100,380-y*100);
   }
  }
  ctx.lineWidth=5;ctx.strokeStyle='#fff6a9';ctx.shadowBlur=13;ctx.shadowColor='#fffd92';ctx.stroke();map.needsUpdate=true;
 };
}
function magnet(g,s,initial){
 const {n,c,stick,rev}=s,steel=metal(0xe3efff),copper=metal(0xff8842);
 g.add(box(9.15,2.75,.13,std(0x182944),0,-1.95,.1));
 const core=group(g,0,1.53,.77);
 core.add(cyl(.27,.27,6.9,stick?std(0xe3ac62):steel).rotateZ(pi/2));
 if(!stick)core.add(cyl(.61,.61,.22,steel,-3.44).rotateZ(pi/2),cyl(0,.27,.65,steel,3.77).rotateZ(-pi/2));
 const coil=list(n*16+1,j=>{
  const a=j*pi/8;
  return [-2.35+4.7*j/(16*n),.48*Math.cos(a),-.48*Math.sin(a)];
 });
 core.add(tube(coil,Math.min(.089,2.05/n),copper,n*16,7));
 for(let j=10;j<n;j+=10)core.add(box(.045,.21,.05,glow(0xffe690),-2.35+j*4.7/n,-.63,.25));
 const poles=dirs.map(d=>{
  const tag=label(64).write(d*rev>0?'N':'S',d*rev>0?'#ff8774':'#95e4ff',1.03);
  core.add(put(tag,d*3.77,.62,.19));return tag;
 });
 for(let i=0;i<c;i++)battery(g,0,2.24,rev<0);
 const cells=g.children.slice(-c);
 cells.forEach((o,i)=>put(o,(i-(c-1)/2)*2.24,3.03,.53));
 const contact=group(g,1.12*c,3.03,.54);
 for(const d of dirs){
  const wire=std(d*rev>0?0xd52b20:0x1a2133);
  const x=1.12*c+(d>0 ? .65 : 0);
  g.add(tube([[d*x,3.03,.54],[d*4.29,2.92,.48],[d*4.14,2.37,.62],[d*2.35,2.01,.77]],.082,wire));
  if(d>0)contact.add(box(.67,.135,.15,copper,.32,0,0));
 }
 const shape=tube([[-.17,.22,0],[-.17,-.25,0],[0,-.41,0],[.17,-.25,0],[.17,.27,0],[.03,.42,0],[-.094,.28,0],[-.094,-.17,0],[0,-.27,0],[.084,-.18,0],[.084,.2,0]],.036,steel,35,6);
 const im=instances(g,shape.geometry,steel,30),m=new T.Matrix4();
 let t=initial;
 const count=clips(n,c,stick).count;
 return dt=>{
  contact.rotation.z=s.on?0:.87;
  for(const o of poles)o.visible=s.on&&!stick;
  const u=t;t=Math.max(0,Math.min(1,t+(s.on?1:-1)*dt*2.4));
  if(u===t&&im.userData.init)return;
  im.userData.init=true;
  for(let i=0;i<30;i++){
   const f=i<count?t:0;
   const x=(i%15-7)*.58,y=-1.33-Math.floor(i/15)*1.23;
   const tx=i%15-7;
   m.makeRotationZ(Math.sin(i*47)*.26).setPosition(x*(1-f)+f*tx*.47,y+(2.06+.38*(i>=15))*(s.on?f*f:1-(1-f)**2),.29+f*.6);
   im.setMatrixAt(i,m);
  }
  im.instanceMatrix.needsUpdate=true;
 };
}

function engine(g,s,r){
 const load=s.mode===3,mask=load?31:s.mask,sign=load?1:direction(s.cell,s.pole);
 const f=load?motor(s.cells,s.load):null;
 const steel=metal(0xd9eaff),brass=metal(0xff9b44),dark=std(0x18243e);
 const bed=group(g,load?-.66:0,1.49,1.87);
 bed.rotation.x=.56;
 if(load)bed.scale.setScalar(.85);
 const rotor=group(bed),arrows=[];
 if((mask&2)&&!load)rotor.add(ball(.142,glow(0xffeb52),1.44,0,.87));
 const span=load?s.cells*1.83:3.6;
 g.add(box(9.12,4.68,.16,dark,0,.91,.12),box(span+.38,1.29,.15,dark,0,-2.75,.1));
 const plate=metal(0x476593);
 g.add(cyl(.46,.54,.62,plate,bed.position.x,2,.5).rotateX(pi/2-.56),
  cyl(.225,.225,.09,dark,bed.position.x,1.86,.83).rotateX(pi/2-.56));
 for(const d of dirs){
  const post=bed.position.x+d*(load?2.57:3.04);
  g.add(box(load?1.59:1.96,2.48,.29,plate,post,1.38,.31),
   box(.93,1.75,.84,dark,post,1.41,.82),
   box(.18,1.04,.44,steel,d*(span/2+.075),-2.75,.33));
  for(const j of dirs)g.add(cyl(.102,.102,.08,brass,post+j*.6,.37,.51).rotateX(pi/2));
  if(!(mask&1))g.add(box(.87,.08,.06,brass,post,1.4,1.28),box(.08,.87,.06,brass,post,1.4,1.28));
  if(mask&1){
   const p=d*(load?1:s.pole);
   block(bed,1.02,2.24,.92,d*2.64,0,-.5,-p);
   block(bed,.55,2.24,.92,d*3.61,0,-.5,p);
  }
  if(mask&2){
   for(let i=0;i<5;i++){
    const w=1.17+i*.121;
    rotor.add(tube([[0,0,d*.84],[d*(w-.13),0,d*.84],[d*w,0,d*.73],[d*w,0,-d*.73],[d*(w-.13),0,-d*.84],[0,0,-d*.84]],.061,brass,30,7));
   }
   const arrow=group(bed);
   arrow.add(cyl(.067,.067,.83,glow(0x66ffee),0,.56),cyl(0,.21,.41,glow(0x66ffee),0,1.07));
   arrows.push(arrow);
  }
  if(mask===23&&s.on){
   // Сэлгүүрийг орлох уян утас нь ороомогтой хамт бага зэрэг мушгирна.
   rotor.add(tube([[-d*.99,0,.84],[-d*.5,.3*d,.98],[0,.33*d,1.06],[.14*d,0,1.32]],.07,brass));
   bed.add(box(.52,.12,.14,brass,d*.4,0,1.33));
  }
  if(mask&8){
   const arc=new T.CylinderGeometry(.59,.59,.57,36,1,false,d<0?pi+.11:.11,pi-.22);
   rotor.add(mesh(arc,metal(d<0?0xd66329:0xffbd67),0,0,1.31).rotateX(pi/2));
   rotor.add(tube([[-d*1.2,0,.84],[-d*.65,.27*d,.97],[0,.31*d,1.01],[d*.53,0,1.15]],.063,brass));
  }
  bed.add(box(.61,.32,.39,steel,d*.92,0,1.35));
  const b=load?s.cells:1,len=load?1.83:3.6;
  if(mask&16)g.add(tube([[d*len*b/2,-2.75,.54],[d*4.21,-2.25,.42],[d*3.96,-1.13,.53],[bed.position.x+d*1.56,-.78,1.19],[bed.position.x+d*(load ? .9 : 1.12),load ? .88 : .77,load?2.84:3.01]],.084,std(d*(load?1:s.cell)>0?0xf44429:0x11182a)));
  if(d>0&&(mask&16))for(let i=0;i<b;i++){
   battery(g,len*(i-(b-1)/2),len,!load&&s.cell<0);
   g.children.at(-1).position.y=-2.75;
  }
 }
 if(mask&4){
  rotor.add(cyl(.136,.136,3.98,steel,0,0,.81).rotateX(pi/2));
  const fan=group(rotor,0,0,2.78);fan.scale.setScalar(.69);
  for(let i=0;i<3;i++){
   const blade=group(fan);blade.rotation.z=i*2*pi/3;
   const o=ball(1,metal(i?0x45c5c0:0xffcf54),.065,.466);
   o.scale.set(.202,.49,.061);o.rotation.set(.17,.39,-.22);
   blade.add(o);
  }
  fan.add(ball(.21,steel));
 }
 if(load&&s.load){
  g.add(tube([[-.66,1.49,1.87],[3.62,2.49,.69],[3.87,2.34,.63],[3.87,1.52,.63]],.046,brass));
  g.add(cyl(.34,.34,.34,steel,3.56,2.21,.66).rotateX(pi/2));
  for(let i=0;i<s.load;i++)g.add(cyl(.35,.47,.53,metal(0x92b8e4),3.87,1.32-i*.59,.65));
 }
 return (dt,reduced)=>{
  const run=state(mask)==='run'&&s.on,swing=state(mask)==='swing'&&s.on;
  if(swing&&reduced)r.a=sign*pi/2;
  if(!reduced&&!s.hold&&(run||swing)){
   if(load)r.a+=dt*f.w/20;
   else step(r,dt*(s.slow ? .16 : 1),run,sign);
  }
  rotor.rotation.z=r.a;
  const x=Math.cos(r.a);
  arrows.forEach((o,i)=>{
   const d=dirs[i];
   o.visible=!load&&(run||swing);
   put(o,1.44*d*x,1.44*d*Math.sin(r.a),.94);o.scale.y=.84;
   o.rotation.z=d*sign*(run?Math.sign(x):1)>0?0:pi;
  });
 };
}
function bench(scene){
 scene.fog=null;
 const wall=std(0x243462,{emissive:0x0a1430});
 scene.add(box(40,30,.25,wall,0,0,-1.3),box(10,7.6,.42,wood(),0,0,-.21));
 const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
 if(sun)sun.color.set(0xffddaa);
 scene.children[scene.children.length-1].receiveShadow=true;
 for(const a of [-1,1]){
  const trim=metal(0x594144);
  scene.add(box(10,.13,.09,trim,0,a*3.7,0),box(.13,7.4,.09,trim,a*4.9,0,0));
  for(const b of [-1,1]){
   scene.add(cyl(.14,.14,.08,metal(0xbcc7de),a*4.63,b*3.45,.06).rotateX(Math.PI/2),
    box(.19,.036,.02,std(0x152438),a*4.63,b*3.45,.109).rotateZ(.74));
  }
 }
 const root=group(scene);

 let key,paint,owner;
 return (s,r,dt,reduced,wide)=>{
  const k=[s.mode,s.lines,s.bars?.map(b=>b.p),wide,s.n,s.c,s.stick,s.rev,s.mask,s.mask===23&&s.on,s.cell,s.pole,s.cells,s.load].join();
  if(k!==key||owner!==s){
   owner=s;
   root.traverse(o=>{
    o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();
    if(o.isInstancedMesh)o.dispose();
   });
   root.clear();key=k;
   paint=s.mode===0?compass(root,s,wide):s.mode===1?magnet(root,s,s.on?1:0):engine(root,s,r);
   root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.material.transparent)o.castShadow=true;});
  }
  paint(reduced?1:dt,reduced);
 };
}
function dial(value,max,unit){
 const el=h('div',{class:'wire-meter',style:'flex:1;min-width:0;padding:4px;font-size:14px'});
 let marks='';
 for(let i=-5;i<=5;i++)marks+='<path d="M60 8v'+(i%5?5:9)+'" transform="rotate('+i*14+' 60 57)" stroke="#c6dcff" stroke-width="2"/>';
 el.innerHTML='<svg viewBox="0 0 120 64" aria-hidden="true">'+marks+'<path d="M60 57V16" transform="rotate('+(value/max*140-70)+' 60 57)" stroke="#ff8853" stroke-width="4"/><circle cx="60" cy="57" r="5" fill="#ffc250"/></svg>'+num(value)+' '+unit;
 return el;
}

const choices=['Цагийн зүүний дагуу','Цагийн зүүний эсрэг','Эргэхгүй','Савлаад зогсоно'];
function sketch({cell,pole,wind,fault},title,show){
 const poles=(pole>0?'N':'S')+' '+((pole>0)!==(fault===2)?'S':'N');
 const alt=[title,poles,cell>0?'Нэмэх туйл баруун талд':'Нэмэх туйл зүүн талд',
  'Ороосон чиглэл: '+choices[+(wind<0)].toLowerCase(),fault===1?'Хэлхээ тасархай':fault===3?'Сэлгүүргүй':'Сэлгүүртэй, хэлхээ бүтэн'].join('. ');
 const gold='#ffc752',ink='#b9dcff';
 const line=(d,on=false,c=ink)=>'<path d="'+d+'" stroke="'+(show&&on?gold:c)+'" stroke-width="3" fill="none"/>';
 const text=(x,y,t)=>'<text x="'+x+'" y="'+y+'" fill="white" text-anchor="middle" font-size="17" font-weight="bold">'+t+'</text>';
 let v=text(70,19,title);
 for(const d of dirs){
  const p=d===1&&fault===2?pole:-d*pole,x=70+d*52;
  v+='<rect x="'+(x-15)+'" y="35" width="30" height="52" rx="5" fill="'+(p>0?'#d6343b':'#1664c4')+'"/>'+text(x,67,p>0?'N':'S');
  if(show&&p!==-d)v+=line('M'+(x-14)+' 92h28',true);
 }
 v+=line('M62 107H16V152H40M100 152H124V'+(fault===1?132:107)+'M124 107H78',fault===1);
 if(fault===1)v+=line('M124 132l-13 -20',true);
 v+=line(wind>0?'M64 100L78 85H97V39H43V85H62L76 100':'M64 100V85H43V39H97V85H76V100',wind<0,'#ec8745');
 v+=text(70,67,wind>0?'↻':'↺');
 if(show&&wind<0)v+=line('M56 72h28',true);
 if(fault===3)v+=line('M62 107L64 99M78 107L76 99',true);
 else v+=line('M68 98a10 10 0 0 0 0 19zM72 98a10 10 0 0 1 0 19z',false,'#ffa463');
 v+='<rect x="40" y="138" width="60" height="28" rx="7" fill="#285791"/>'+text(70,158,cell>0?'−　+':'+　−');
 if(show&&cell<0)v+=line('M41 170h58',true);
 return '<svg style="width:50%;max-width:190px" viewBox="0 0 140 176" role="img" aria-label="'+alt+'">'+v+'</svg>';
}
let seen=0;
function puzzle(R,level){
 const pick=()=>R.int(0,1)?1:-1;
 const g={cell:pick(),pole:pick(),wind:pick(),fault:R.int(0,11)};
 if(g.fault>3)g.fault=0;
 const {cell,pole,wind,fault}=g;
 const answer=choices[fault?fault===3?3:2:direction(cell,pole,wind)>0?1:0];
 const diff=[cell<0?'зай':'',pole<0?'соронз':'',wind<0?'ороосон чиглэл':''].filter(Boolean);
 const why=[diff.length?'Жишгээс өөр зүйл — '+diff.join(', ')+'. Эргэх зүг '+diff.length+' удаа солигдоно.':'Бүх эд анги жишигтэй ижил тул эргэх зүг ч ижил.','Баруун талын хэлхээ тасарсан тул гүйдэл гүйхгүй.','Ижил туйлууд өөд өөдөөсөө харсан тул энэ загварт хоёр соронзны орон яг дунд нь бие биеэ саармагжуулна.','Сэлгүүргүй тул гүйдлийн чиглэл солигдохгүй.'][fault];
 function diagram(){
  const el=h('div',{class:'wire-graph'});
  let tries=0,ref=++seen<=3;
  function draw(v){
   const show=!!v;
   el.innerHTML='<div style="display:flex">'+(ref||show?sketch({cell:1,pole:1,wind:1},'Жишиг ↺',false):'')+sketch(g,'Таагаарай',show)+'</div>';
   el.append(h('div',null,'Доторх сум нь утсыг ороосон чиглэлийг заана.'));
   if(!show&&!ref)el.append(button('Жишиг харах',()=>{ref=true;draw();},'btn primary'));
   if(!show&&level<2)el.append(h('div',null,level?'Жишигтэй харьцуулж, хэдэн зүйл солигдсоныг тоолоорой.':'Жишиг мотор цагийн зүүний эсрэг эргэнэ. Зай, соронз, ороосон чиглэлийн аль нэг нь солигдох бүрд эргэх зүг өөрчлөгдөнө.'));
   if(show)el.append(h('div',{'aria-live':'polite'},why+(v!==answer&&++tries<3?' Жишигтэй харьцуулаад дахин сонгоорой.':'')));
  }
  draw();el.reveal=draw;return el;
 }
 return {type:'choice',q:'Аль зүг эргэх вэ? Сэнсний талаас хараарай.',g,choices:choices.slice(),answer,diagram,
  hints:['Эхлээд хэлхээ бүтэн эсэх, туйл ба сэлгүүрийг шалгаарай.','Зай, соронз, ороосон чиглэлийн аль нэгийг солих бүрд эргэх зүг солигдоно.'],
  solution:[why,'Зөв хариу — '+answer]};
}
const games=l=>list(3,i=>({key:'emh'[l]+(i+1),title:'Аль зүг эргэх вэ?',gen:R=>puzzle(R,l)}));

function mount(ctx){
 const {panel,completeLab}=ctx;
 return workshop([{ask:'',label:''}],({stage,scene,overlay,camera,reduced,sfx})=>{
  const wrap=stage.parentElement,paint=bench(scene);
  wrap.classList.add('wire-view');
  overlay.replaceChildren();overlay.setAttribute('aria-live','off');
  const cards=h('div',{class:'identity-cards wire-cards'}),progress=h('span'),live=h('div',{class:'wire-live',role:'status'});
  wrap.before(h('div',{class:'identity-pick'},h('h3',null,'Туршилт',progress),cards,live));
  panel.classList.add('wire-panel');
  seen=0;
  const start=()=>({mode:2,mask:0,cell:1,pole:1,item:-1,turns:0,on:false,hold:false,slow:false,why:false});
  const modes=[{mode:0,bars:[{x:0,y:0,p:-1}],task:0,lines:false},
   {mode:1,n:20,c:2,rev:1,stick:false,tried:0,on:false,guess:null},
   start(),{mode:3,cells:2,load:0,on:true}];
  const demo={...start(),mask:31,on:true},r={a:0,v:0},save='lab-f-9-2-done',passed=new Set();
  try{for(const j of JSON.parse(localStorage.getItem(save)||'[]'))if(Number.isInteger(j)&&names[j])passed.add(j);}catch{}
  let s=demo,msg='',time=0,w,height,zoom,earned=passed.size===4,hot=[],meter;
  const memory='lab-f-9-2-work';
  try{
   const data=JSON.parse(localStorage.getItem(memory));
   if(Array.isArray(data)&&data.length===4){
    const [a,b,c,d]=data;
    const validBar=t=>abs(t.x)<=3.02&&abs(t.y)<=2.57&&dirs.includes(t.p);
    if([0,1,2,3].includes(a.task)&&a.bars.length===(a.task<2?1:2)&&a.bars.every(validBar)){
     modes[0].task=a.task;modes[0].lines=!!a.lines;
     modes[0].bars=a.bars.map(t=>({x:+t.x,y:+t.y,p:t.p}));
    }
    if([10,20,30,40,50].includes(b.n)&&[1,2,3].includes(b.c)&&dirs.includes(b.rev)){
     Object.assign(modes[1],{n:b.n,c:b.c,stick:!!b.stick,rev:b.rev,tried:b.tried&3,on:!!b.on});
    }
    if(dirs.includes(c.cell)&&dirs.includes(c.pole)){
     Object.assign(modes[2],{mask:c.mask&31,cell:c.cell,pole:c.pole,turns:c.turns&3,on:!!c.on,why:!!c.why,slow:!!c.slow&&!reduced});
    }
    if([1,2,3,4].includes(d.cells)&&[0,1,2,3].includes(d.load)){
     Object.assign(modes[3],{cells:d.cells,load:d.load,on:!!d.on});
    }
   }
  }catch{}
  function remember(){
   if(s===demo)return;
   const bars=modes[0].bars.map(({x,y,p,to})=>({x:to??x,y,p}));
   try{localStorage.setItem(memory,JSON.stringify([{...modes[0],bars},...modes.slice(1)]));}catch{}
  }
  const pick=names.map((name,j)=>{
   const b=button(name,()=>choose(j),'identity-card');
   b.append(h('b',{'aria-hidden':'true'}));cards.append(b);return b;
  });
  function reset(){r.a=r.v=0;}
  function choose(j){
   s.angle=r.a;s.speed=r.v;
   s=modes[j];r.a=s.angle||0;r.v=s.speed||0;msg='';sfx.switch();render();
  }
  function pass(){
   passed.add(s.mode);
   try{localStorage.setItem(save,JSON.stringify([...passed]));}catch{}
   if(passed.size===4&&!earned){earned=true;completeLab();}
  }
  function say(ok,t){if(ok)sfx.ok();else sfx.bad();msg=(ok?'✓ ':'')+t;}
  const row=(...kids)=>h('div',{class:'wire-row'},...kids);
  const info=t=>panel.append(h('div',{class:'wire-value'},t));
  function btn(name,key,fn,on=false){
   const b=button(name,()=>{msg='';fn();render();},'btn '+(on?'primary ':'ghost ')+'mag-'+key);
   b.key=key;return b;
  }
  function options(key,items,active,act){
   return row(...items.map((t,i)=>{
    const b=btn(String(t),key,()=>act(i),active===i);
    const unit={n:' ороодос',guess:' хавчаар'}[key];if(unit)b.setAttribute('aria-label',t+unit);
    b.setAttribute('aria-pressed',String(active===i));return b;
   }));
  }
  function position(){
   for(const b of hot){
    const p=V(b.loc.x,b.loc.y,b.loc.z||.64).project(camera);
    b.style.left=(1+p.x)*w/2+'px';b.style.top=(1-p.y)*height/2+'px';
    if(b.drag){
     const width=(V(b.loc.x+1.51,b.loc.y,.64).project(camera).x-p.x)*w;
     b.style.width=Math.max(44,width)+'px';b.style.height=Math.max(44,width*.38)+'px';
    }
   }
  }
  function near(){
   const [a,b]=s.bars;
   if(!b||b.x-a.x>4.17||abs(a.y-b.y)>.93)return;
   const pull=a.p===b.p,mid=(a.x+b.x)/2;
   a.y=b.y=(a.y+b.y)/2;
   a.to=pull?mid-1.6:-2.96;b.to=pull?mid+1.6:2.96;
   if(s.task===1&&pull){s.task=2;say(true,'Эсрэг туйлууд таталцлаа. Одоо «Эргүүлэх» товчийг дараарай.');}
   else if(s.task===2&&!pull){s.task=3;pass();say(true,'Ижил туйлууд түлхэлцлээ. «Хадаасыг соронз болго» картыг сонгоорой.');}
   else if(s.task<3)say(false,'Туйлуудыг солихын тулд «Эргүүлэх» товчийг дараарай. Дараа нь «Ойртуулах» товчийг дараарай.');
   else msg=pull?'Таталцлаа.':'Түлхэлцлээ.';
  }
  function move(i,x,y){
   const [a,b]=s.bars,t=s.bars[i];
   for(const bar of s.bars)bar.to=null;
   t.x=Math.max(i?a.x+3.2:-3.02,Math.min(!i&&b?b.x-3.2:3.02,x));
   t.y=Math.max(-2.57,Math.min(2.57,y));
  }
  function drag(b,i){
   const o=button('',()=>{},'mag-drag');
   o.setAttribute('aria-label',(i+1)+'-р соронз. Сумтай товчлуураар зөөнө.');
   o.style.cssText='font-size:14px;padding:0;position:absolute;transform:translate(-50%,-50%);height:44px;touch-action:none;background:transparent;border:0;pointer-events:auto;cursor:grab';
   o.drag=true;o.loc=b;hot.push(o);overlay.append(o);
   let grab;
   o.addEventListener('pointerdown',e=>{
    o.setPointerCapture(e.pointerId);
    grab=[e.clientX,e.clientY,b.x,b.y];
   });
   o.addEventListener('pointermove',e=>{
    if(!grab)return;
    const scale=parseFloat(o.style.width)/3.02;
    move(i,grab[2]+(e.clientX-grab[0])/scale,grab[3]-(e.clientY-grab[1])/scale);
   });
   for(const type of ['pointerup','pointercancel'])o.addEventListener(type,()=>{
    if(grab){grab=null;msg='';near();render();}
   });
   o.addEventListener('keydown',e=>{
    const d=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
    if(d<0)return;
    e.preventDefault();
    const jump=s.bars.length===2&&abs(s.bars[0].x-s.bars[1].x)<4.18?1.14:.4;
    move(i,b.x+[-jump,jump,0,0][d],b.y+[0,0,jump,-jump][d]);
    msg='';near();render();hot[i].focus();
   });
  }
  function fieldUI(ask){
   const [a,b]=s.bars;
   s.bars.forEach(drag);
   ask.textContent=['1/3 · Соронзыг чирээрэй. Луужингийн улаан үзүүр аль туйл руу зааж байна вэ?',
    '2/3 · '+(b?'«Ойртуулах» товчоор соронзнуудыг таталцуулаарай.':'Хоёр дахь соронзыг нэмээрэй.'),
    '3/3 · «Эргүүлэх» товчоор туйлыг солиод ойртуулаарай.','«Шугам харах» товчийг дараад, соронзыг чирж орны шугамыг ажиглаарай.'][s.task];
   if(s.task===2&&a.p!==b.p)ask.textContent='3/3 · «Ойртуулах» товчийг дараарай.';
   if(!s.task)panel.append(options('answer',['Хойд (N)','Өмнөд (S)'],-1,j=>{
    if(j){s.task=1;say(true,'Улаан үзүүр хойд туйлаас гадагш, өмнөд туйл руу заана.');}
    else say(false,'Улаан туйлын дэргэдэх зүү гадагш зааж байна. Хөх туйлын дэргэдэх зүүг хараад «Өмнөд (S)» товчийг дараарай.');
   }));
   else if(!b)panel.append(btn('Хоёр дахь соронзыг нэмэх','add',()=>{
    a.x=-2.92;a.y=0;s.bars.push({x:2.92,y:0,p:-1});
   },true));
   else panel.append(row(btn('Ойртуулах','near',()=>{
    a.x=-1.98;b.x=1.98;a.y=b.y=0;near();
   },s.task===1),btn('Эргүүлэх','flip',()=>{
    b.p*=-1;near();
   },s.task===2)));
   panel.append(btn(s.lines?'Шугам нуух':'Шугам харах','lines',()=>s.lines=!s.lines,s.lines),
    h('small',null,'Соронз дээр дарж чирээрэй. Гараас зөөх бол соронзоо сонгоод сумтай товчлуурыг дараарай.'));
  }
  function nailUI(ask){
   const {n,c,stick,on}=s,{i,count}=clips(n,c,stick);
   const target=s.tried&1?40:20;
   const guide=s.tried===3?'Одоо ороодсын тоо, зай эсвэл голыг сольж туршаарай.':
    'Төмөр хадаас, 2 зай, '+target+' ороодос сонгоорой.';
   ask.textContent=on?'Хэдэн хавчаар наалдав? «Салгах» товчийг дараарай.':guide+' Хэдэн хавчаар наалдахыг таагаад «Залгах» товчийг дараарай.';
   info(n+' ороодос · '+c+' зай · '+num(on?i:0)+' А'+(on?' · '+count+' хавчаар':''));
   if(!on){
    panel.append(h('strong',null,'Ороодсын тоо'));
    for(const [key,items,v] of [['n',[10,20,30,40,50],n],['c',[1,2,3],c]]){
     panel.append(options(key,items.map(x=>x+(key==='c'?' зай':'')),items.indexOf(v),j=>{s[key]=items[j];s.guess=null;}));
    }
    panel.append(options('core',['Төмөр хадаас','Модон саваа'],+stick,j=>{s.stick=!!j;s.guess=null;}));
    const pool=[0,1,3,5,12,20,30];
    if(!pool.includes(count))pool.splice(3,0,count);
    const guesses=[...new Set([count,...list(4,j=>pool[(n/10+c+j)%pool.length])])].sort((a,b)=>a-b);
    panel.append(h('strong',null,'Миний таамаг · хавчаарын тоо'),options('guess',guesses,guesses.indexOf(s.guess),j=>s.guess=guesses[j]));
   }
   panel.append(btn(on?'Салгах':'Залгах','power',()=>{
    if(on){s.on=false;s.guess=null;return;}
    if(s.guess==null)return say(false,'Эхлээд «Миний таамаг» хэсгээс тоо сонгоод «Залгах» товчийг дараарай.');
    s.on=true;
    if(!stick&&c===2)s.tried|=n===20?1:n===40?2:0;
    if(s.tried===3)pass();
    say(s.guess===count,'Чиний таамаг '+s.guess+'. '+(stick?'Модон саваатай үед хавчаар өргөсөнгүй.':count?count+' хавчаар наалдлаа.':'Нэг ч хавчаар наалдсангүй.')+' «Салгах» товчийг дараарай.');
   },true));
   if(on)panel.append(btn('Зайг эргүүлэх','reverse',()=>{
    s.rev*=-1;msg='Гүйдлийн чиглэл солигдлоо. Хавчаарын тоо хэвээрээ.';
   }));
   if(s.tried)panel.append(h('div',{class:'identity-note'},s.tried===3?'2 зайтай үед 20 → 40 ороодос, 3 → 12 хавчаар. Ороодсын тоог хоёр дахин олшруулахад дөрөв дахин олон хавчаар наалдлаа!':(s.tried===1?'20 ороодос · 3':'40 ороодос · 12')+' хавчаар'));
   panel.append(h('small',null,'Шар зураас бүр арван ороодсыг зааглана. Эдгээр нь загварын тоо. Жинхэнэ хадаасаар өөр гарч болно.'));
  }

  function buildUI(ask){
   const {mask,item,on}=s,full=mask===31,without=mask===23;
   const place=()=>{
    if(item<0)return say(false,'Тавиураас эд ангиа сонгоод «＋» суурийг товшоорой.');
    if(s.why&&!reduced)s.slow=true;
    s.mask|=1<<item;s.item=-1;s.on=s.mask===31;reset();
    if(s.on)say(true,'Мотор эргэлээ! Одоо «Зайг эргүүлэх» товчийг дараарай.');
    else sfx.switch();
   };
   if(!full){
    ask.textContent=item>=0?parts[item]+' · Самбарын «＋» суурийг товшоорой.':
     without?'Сэлгүүргүй үед юу болох бол? «Залгах» товчийг дараарай.':'Тавиураас эд ангиа дурын дарааллаар сонгоод «＋» суурийг товшоорой.';
    const shelf=parts.map((p,i)=>{
     const done=!!(mask&1<<i);
     const b=btn((done?'✓ ':'')+p,'part',()=>s.item=i,item===i);
     b.disabled=done;return b;
    });
    panel.append(row(...shelf.slice(0,2)),row(...shelf.slice(2,4)),shelf[4]);
    if(item>=0){
     const [x,y]=[[-2.93,1],[1.16,1.18],[0,-1.4],[0,.12],[0,-2.75]][item];
     const b=btn('＋','base',place);b.classList.add('wire-hot');
     b.setAttribute('aria-label',parts[item]+' тавих суурь');b.loc={x,y};
     hot.push(b);overlay.append(b);
    }
    if(without){
     if(!on)panel.append(btn('Залгах','try',()=>{s.on=true;s.slow=false;reset();},true));
     else{
      ask.textContent='Ороомог савлаж байгаад зогслоо. Яагаад зогсов?';
      panel.append(btn('Яагаад зогсов?','why',()=>s.why=true,true));
      if(s.why)panel.append(h('div',{class:'identity-note'},'Ороомог тэнцвэрийн байрлалаасаа өнгөрөхөд хүч түүнийг буцааж эргүүлнэ. «Сэлгүүр» товчийг дараад «＋» суурийг товшоорой.'));
     }
    }
   }else{
    const sign=direction(s.cell,s.pole);
    ask.textContent=!(s.turns&1)?'«Зайг эргүүлэх» товчийг дараад сэнсний эргэх зүгийг ажиглаарай.':!(s.turns&2)?'Одоо «Соронзыг эргүүлэх» товчийг дараарай.':'Зай, соронз хоёрыг тус бүр нэг удаа эргүүлэхэд анхны чиглэл сэргэнэ.';
    info(on?(sign>0?'↺ ':'↻ ')+choices[+(sign>0)]:'Салгаастай');
    const turn=(key,bit)=>{
     s[key]*=-1;s.turns|=bit;s.on=true;s.hold=false;reset();
     if(s.turns===3){pass();say(true,'Чиглэлийг хоёр аргаар сольж чадлаа. «Аавын мотор» картыг сонгоорой.');}
    };
    panel.append(row(btn('Зайг эргүүлэх','cell',()=>turn('cell',1)),btn('Соронзыг эргүүлэх','pole',()=>turn('pole',2))),
     row(btn(on?'Салгах':'Залгах','run',()=>{s.on=!on;s.hold=false;}),btn('Хагас эргүүлэх','half',()=>{
      s.on=true;s.hold=true;r.a+=sign*pi;
     })));
    meter=h('div',{class:'wire-value'});panel.append(meter);
    if(s.hold&&!reduced)panel.append(btn('Үргэлжлүүлэх','resume',()=>s.hold=false,true));
    if(!reduced)panel.append(btn(s.slow?'Хурдаа сэргээх':'Улам удаашруулах','slow',()=>{s.slow=!s.slow;s.on=true;s.hold=false;},s.slow));
    panel.append(h('small',null,'Цэнхэр сум хүчийг заана. «Хагас эргүүлэх» товчоор зургийг зогсоож, шар цэгтэй талын гүйдлийг харьцуулаарай. Сэлгүүрийн хоёр хагас цагираг багсанд ээлжлэн хүрч, хагас эргэлт бүрд гүйдлийн чиглэлийг солино.'),
     btn('Сэлгүүрийг авах','remove',()=>{s.mask=23;s.on=false;s.why=false;s.hold=false;reset();}));
   }
   panel.append(btn('Дахин угсрах','again',()=>{modes[2]=s=start();reset();}));
  }
  function loadUI(ask){
   const {cells,load,on}=s,f=motor(cells,load),stall=on&&f.stall;
   ask.textContent=stall?'Мотор гацлаа. Гүйдэл хамгийн их болж, мотор халж байна. «Салгах» товчийг дараарай.':
    passed.has(3)?'Ачааг өөрчлөөд хоёр зүүг харьцуулаарай.':'1 зай, 2 гирь сонгоод «Заалтыг шалгах» товчийг дараарай.';
   if(stall){ask.style.cssText='background:#a31820;color:white;padding:10px;border-radius:10px';ask.setAttribute('role','alert');}
   panel.append(row(dial(on?Math.round(f.rpm):0,3000,'эрг/мин'),dial(on?f.i:0,1.5,'А')),
    btn(on?'Салгах':'Залгах','switch',()=>s.on=!on,true),
    options('cells',[1,2,3,4].map(x=>x+' зай'),cells-1,j=>s.cells=j+1),
    options('load',[0,1,2,3].map(x=>x+' гирь'),load,j=>s.load=j),
    btn('Заалтыг шалгах','read',()=>{
     if(!on)return say(false,f.stall?'Ачааг багасгахын тулд «2 гирь» товчийг дараарай.':'Мотор салгаатай байна. «Залгах» товчийг дараарай.');
     if(stall)return say(false,'«Салгах» товчийг дарж ачааг багасгаарай.');
     if(cells!==1||load!==2)return say(false,cells!==1?'Хүчдэлийг 1,5 В болгохын тулд «1 зай» товчийг дараарай.':'Ачааг тохируулахын тулд «2 гирь» товчийг дараарай.');
     say(true,'239 эрг/мин · 1 А. Ачаа нэмэгдэхэд гүйдэл ихсэж, мотор удааширна.');pass();
    }));
  }
  function render(){
   const act=document.activeElement,inside=act&&(panel.contains?.(act)||overlay.contains?.(act));
   const key=act?.key,sel='.mag-'+key,nth=inside&&key?[...panel.querySelectorAll(sel)].indexOf(act):-1;
   remember();hot=[];meter=null;overlay.replaceChildren();
   pick.forEach((b,j)=>{
    b.setAttribute('aria-pressed',String(s!==demo&&s.mode===j));b.lastChild.textContent=passed.has(j)?'✓':'';
   });
   progress.textContent='Дуусгасан '+passed.size+'/4';
   live.textContent=msg;
   const ask=h('strong',{class:'wire-ask'});
   panel.replaceChildren(ask);
   if(s===demo){
    ask.textContent='Сэнсний шар далбааг ажиглаарай. Түүнийг юу эргүүлдэг бол?';
    panel.append(btn('Эхлэх','start',()=>{s=modes[0];reset();},true));
   }else [fieldUI,nailUI,buildUI,loadUI][s.mode](ask);
   if(s.mode>=2)panel.append(h('small',null,reduced?'Хөдөлгөөн багасгасан · Хөдөлгөөнгүй зураг':s.slow?'Удаашруулсан · Сэлгүүрийг ажиглаарай.':'Удаашруулсан · Бодит хурдны 1/20'));
   if(msg)panel.append(h('div',{class:'identity-note'},msg));
   panel.append(h('small',null,'Дөрвөн туршилтыг дуусгаад од аваарай.'));
   stage.setAttribute('aria-label',names[s.mode]+'. '+ask.textContent);
   if(w)position();
   if(inside){
    const old=nth>=0&&panel.querySelectorAll(sel)[nth];
    const target=key==='part'?hot[0]:old&&!old.disabled?old:null;
    (target||panel.querySelector('.primary:not(:disabled)')||panel.querySelector('button:not(:disabled)'))?.focus({preventScroll:key!=='part'&&key!=='base'});
   }
  }
  return {start:render,touch(){},tick(dt){
   if(s===demo&&!reduced&&(time+=dt)>=2)choose(0);
   if(w!==stage.clientWidth||height!==stage.clientHeight||camera.zoom!==zoom){
    w=stage.clientWidth;height=stage.clientHeight;
    if(w&&height){fit(camera,w,height);zoom=camera.zoom;position();}
   }
   paint(s,r,dt,reduced,w>=460);
   if(hot.some(o=>o.drag))position();
   if(meter){
    const t=!s.on?'Гүйдэлгүй':'Шар цэгтэй талын гүйдэл '+(s.cell*Math.cos(r.a)>0?'⊙ нааш':'⊗ цааш');
    if(t!==meter.textContent)meter.textContent=t;
   }
  }};
 })(ctx);
}

const choice=(q,choices,i,explain)=>({type:'choice',q,choices,answer:choices[i],explain});
export default {
 id:'f-9-2',title:'Соронз ба мотор',chapter:'Нэмэлт лаб',
 intro:'Энэ сэдвийг чи дээд ангидаа үзнэ. Аавын цехэд орой болжээ. Өмнөх хичээлд бид зайгаар чийдэн асаасан. Өнөөдөр тэр зайгаар хадаасыг соронз болгож, сэнс эргүүлж чадах болов уу?',
 goals:['Луужингаар соронзон орны чиглэлийг олох','Утас ороосон хадаасаар хавчаар өргөх','Мотор угсарч, эргэх зүг ба хурдыг өөрчлөх'],
 lab:{mount,controls:'Картаа сонгоод туршаарай',hint:'⚠ **Жижиг соронзыг бага дүүгийнхээ хүрэх газарт бүү орхи: залгивал амь насанд аюултай.** Гэртээ туршихаасаа өмнө «Гэртээ хий» хэсгийг уншаарай.',alt:'Модон ширээн дээрх луужин, соронз, зэс ороомог, зай, сэнстэй мотор.'},
 concepts:[
  {icon:'🧲',title:'Хагас соронз хэдэн туйлтай вэ?',text:'Соронз бүр хойд (N), өмнөд (S) хоёр туйлтай. Соронзыг хуваавал хоёр туйлтай хоёр жижиг соронз гарна. Ижил туйлууд түлхэлцэж, эсрэг туйлууд таталцана.'},
  {icon:'🧭',title:'Зүүнүүд яагаад зэрэг эргэв?',text:'Соронзны эргэн тойронд соронзон орон бий. Соронзны гадна талд орон хойд туйлаас өмнөд туйл руу чиглэнэ. Луужингийн зүүний улаан үзүүр тэр зүгт эргэнэ.'},
  {icon:'📎',title:'Хадаас хэзээ соронз болох вэ?',text:'Утсаар гүйдэл гүйхэд эргэн тойронд нь соронзон орон үүснэ. Утсыг орооход ороодос бүрийн орон нэмэгдэнэ. Төмөр гол энэ орныг улам хүчтэй болгоно. Зайг салгахад хадааснаас хавчаарууд унана.'},
  {icon:'↕️',title:'Хоёр хүч яаж эргүүлдэг вэ?',text:'Соронзон орон гүйдэлтэй ороомгийн нэг талыг дээш, нөгөө талыг нь доош түлхэнэ. Хоёр хүч голын хоёр талд үйлчилдэг тул ороомог эргэнэ. Хүчний эргүүлэх үйлчлэлийг моментоор хэмждэг.'},
  {icon:'🔄',title:'Хагас эргээд яах вэ?',text:'Ороомгийн хоёр тал байраа солиход сэлгүүр гүйдлийн чиглэлийг солино. Хүчнүүд ч чиглэлээ сольж, ороомгийг урьдын зүгт эргүүлсээр байна. Сэлгүүргүй бол ороомог савлаад зогсоно.'},
  {icon:'⚙️',title:'Мотор яагаад халдаг вэ?',text:'Эргэж байгаа мотор дотроо зайны хүчдэлийн эсрэг хүчдэл үүсгэдэг. Ачаа ихсэж мотор удааширвал энэ хүчдэл багасаж, гүйдэл ихэснэ. Гацвал даруй салгаарай.'}
 ],
 facts:[
  {label:'Зэс утсыг соронз татах уу?',text:'Энгийн соронз төмөр, ердийн ган, никелийг татна. Зэс, хөнгөн цагаан, алт, мөнгийг илт татахгүй. Харин зэс утсаар гүйдэл гүйхэд соронзон орон утсанд хүчээр үйлчилнэ.'},
  {label:'Гэрт хэдэн мотор бий вэ?',text:'Угаалгын машины хүрд, сэнсийг мотор эргүүлдэг. Хөргөгчийн шахуургыг ч мотор ажиллуулдаг. Зарим гар утсыг жижиг мотор чичиргэдэг. Цахилгаан машины дугуйг ч мотор хөдөлгөнө.'},
  {label:'Гэртээ хий',text:safety+' Нэг том төмөр хадаас, 1 м бүрээстэй нимгэн зэс утас, 1,5 В-ын нэг хуруу зай, цаасны ган хавчаар бэлдээрэй. Утсаа хадаасан дээр нэг зүгт 30–40 удаа ороогоорой. Том хүн утасны хоёр үзүүрийн бүрээсийг бага зэрэг хуулж, үзүүрүүдийг зайны хоёр туйлд түр хүргэнэ. Хадаасыг хавчаарт ойртуулаад зайг даруй салгаарай.',note:'Халж эхэлбэл шууд салгаж, хөртөл нь бүү хүрээрэй. Цэнэглэдэг зай, литийн зай бүү хэрэглээрэй.'}
 ],
 examples:[
  {title:'Яагаад дөрөв дахин олон хавчаар вэ?',steps:['Энэ загварт эсэргүүцэл 3 Ом. Хоёр зайтай үед гүйдэл 3 В / 3 Ом = 1 А.','Татах хүч нь ороодсын тоо ба гүйдлийн хүчний үржвэрийн квадратаас хамаарна. 20 ороодостой бол 0,008 × 20² = 3,2. Бүхлээр нь авбал 3 хавчаар.','40 ороодостой бол 0,008 × 40² = 12,8. Нийт **12 хавчаар**. Бүхлээр тоолдог, бас тавиурт 30 хавчаар л бий тул хавчаарын тоо үргэлж яг дөрөв дахин өсөхгүй.']},
  {title:'Сэнсний хурд',steps:['Хоёр зайтай, ачаагүй моторын өнцгийн хурд энэ загварт 150 рад/с.','Нэг эргэлт 2π радиан. Минутад 150 × 60 / (2π) ≈ **1432 эргэлт** хийнэ. Үрэлт болон ачаагүй үеийн гүйдлийг тооцоогүй.']}
 ],
 practice:{easy:games(0),mid:games(1),hard:games(2)},
 quiz:[
  choice('Хоёр хойд туйлыг ойртуулав. Яах вэ?',['Таталцана','Түлхэлцэнэ','Наалдана'],1,'Хоёр хойд туйл ижил тул түлхэлцэнэ.'),
  choice('Соронзны гадна талд луужингийн улаан үзүүр аль зүгт заах вэ?',['Хойд туйлаас өмнөд рүү','Өмнөд туйлаас хойд руу','Үргэлж дээш'],0,'Зүүний хойд үзүүр орны дагуу эргэнэ.'),
  choice('Цахилгаан соронзны зайг эргүүлбэл яах вэ?',['Хавчаар унана','Туйл солигдоно','Татах хүч хоёр дахин ихэснэ'],1,'Гүйдлийн чиглэл солигдоно. Гүйдлийн хүч хэвээр тул хавчаар унахгүй.'),
  choice('Сэлгүүр хагас эргэлт бүрд юуг сольдог вэ?',['Зайны тоог','Соронзны байрыг','Гүйдлийн чиглэлийг'],2,'Ингэснээр хоёр хүч моторыг нэг зүгт эргүүлнэ.'),
  choice('Мотор гацвал эхлээд яах вэ?',['Зай нэмнэ','Хүлээнэ','Шууд салгана'],2,'Гацсан үед гүйдэл хамгийн их болж мотор хална.')
 ],
 summary:['Соронзны гадна талд орон хойд туйлаас өмнөд рүү чиглэнэ.','Ороомгоор гүйдэл гүйхэд төмөр гол соронз болно.','Мотор цахилгаан энергийг хөдөлгөөний энерги болгон хувиргана.'],
 glossary:[['Соронз','Төмрийг татдаг, соронзон орон үүсгэдэг биет.'],['Туйл','Соронзны үйлчлэл хамгийн хүчтэй хэсэг.'],['Соронзон орон','Соронз болон гүйдэлтэй утсанд хүчээр үйлчилдэг орон.'],['Луужин','Чөлөөтэй эргэдэг соронзон зүүтэй багаж.'],['Ороомог','Олон удаа ороосон утас.'],['Цахилгаан соронз','Гүйдлээр соронзон орон үүсгэдэг төхөөрөмж.'],['Мотор','Цахилгаанаар ажилладаг хөдөлгүүр.'],['Сэлгүүр','Ороомгийн гүйдлийн чиглэлийг сольдог хоёр хагас цагираг.'],['Момент','Хүчний эргүүлэх үйлчлэлийг илэрхийлэх хэмжигдэхүүн.']],
 links:[{title:'Цахилгаан хэлхээ: гэрлээ асаа',url:'#/f-9-1'},{title:'Харилцан үйлчлэлийг дүрслэх арга',url:'#/f-2-1'}]
};
