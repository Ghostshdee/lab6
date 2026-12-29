import {THREE as T,h,button,canvasTexture} from './kit.js';
import {V,mesh,box,cyl,tube,std,glow,glassy,put,label} from './parts.js';
import {workshop} from './workshop.js';

const names=['Мөрөө уншъя','Хоёр тариур','Домкрат','Аавын экскаватор'];
const warn=['','Гэрийн туршилтад зөвхөн зүүгүй, шинэ тариур хэрэглэ.','Өргөсөн ачааны доор хэзээ ч бүү ор. Домкрат суларч болзошгүй тул том хүн заавал тулгуур тавьдаг.','Гидравлик хоолойн жижиг цоорхойгоос шүршсэн тос арьс цоолдог. Гоожсон газарт гараараа хэзээ ч бүү хүр.'];
const {PI:pi,sin,cos,min,max}=Math,dirs=[-1,1];
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const num=(x,d=2)=>String(+x.toFixed(d)).replace('.',',');
const big=x=>String(x).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
export const tracks=['Аав','Аав цанатай','Тэмээ','Морь','Экскаватор'].map((name,i)=>{
 const force=[80,80,500,400,110000][i]*10,area=[320,1600,1200,400,80000][i],p=force/area;
 return {name,force,area,p,depth:p*.18};
});
const area=d=>pi*d*d/4;
export function press(a,b,kg,air=false,x=8){
 const A=area(a),B=area(b),load=10*kg,need=load/B;
 const loss=air?20-200/(10+need):0;
 const volume=max(0,x*A-loss),pressure=air&&x*A<loss?200/(20-x*A)-10:need;
 return {x,y:volume/B,input:A*pressure,output:B*pressure,pressure,loss,ratio:B/A};
}

function machine(g){
 const yellow=std(0xffbc12),iron=metal(0x46536a),black=std(0x142236),silver=metal(0xe3f3ff);
 for(const d of dirs){
  const track=group(g,0,.41,d*.63);
  track.add(box(1.96,.81,.38,black));
  for(const x of [-.98,.98])track.add(cyl(.4,.4,.38,black,x).rotateX(pi/2));
  for(let j=-2;j<=2;j++){
   pin(track,.49*j,0,.2,.244,iron);pin(track,.49*j,0,.26,.123,silver);
  }
  for(let j=-5;j<=5;j++)track.add(box(.145,.07,.44,iron,j*.19,-.375));
 }
 g.add(cyl(.85,.85,.26,iron,0,.91));
 const body=group(g),cab=group(body,-.52,1.31,-.22);
 body.add(box(2.48,.47,1.42,yellow,-.16,1.25),box(.85,.58,1.28,yellow,-1.01,1.66),
  box(.56,.52,.55,iron,.17,1.56),box(.14,.72,.16,black,-1.17,2.16));
 cab.add(box(1,1.13,1,black,.23,.69),box(1.18,.15,1.13,yellow,.23,1.3),box(.06,.74,.89,std(0x4a98c3),.74,.8));
 for(const d of dirs){
  cab.add(box(.78,.75,.04,std(0x57bcdf),.23,.8,d*.51),box(.08,.8,.1,black,.04,.8,d*.53));
  for(let i=0;i<3;i++)body.add(box(.4,.055,.04,black,-1.15,1.57+i*.12,d*.65));
 }
 const boom=group(body),arm=group(body),bucket=group(body);
 plate(boom,yellow,[[-.17,-.16],[1.41,-.23],[2.51,-.1],[2.52,.17],[.56,.31],[-.14,.2]]);
 plate(arm,yellow,[[-.44,-.12],[2.34,-.1],[2.35,.1],[.27,.28],[-.43,.22]]);
 plate(bucket,iron,[[-.14,.04],[.32,.04],[.37,-.42],[.19,-.65],[-.32,-.67],[-.13,-.43]],0,.68);
 const dirt=oval(bucket,std(0xb15924),-.18,-.41,0,.245,.222,.34);
 for(const z of [-.28,0,.28])bucket.add(box(.18,.076,.1,silver,-.32,-.64,z));
 for(const o of [boom,arm,bucket])for(const d of dirs)pin(o,0,0,d*.37,.125,silver);
 const actuators=[1.03,1.33,1.41].map((len,i)=>{
  const barrel=group(body);
  barrel.add(cyl(.115,.115,len,yellow,0,len/2),cyl(.12,.12,.12,black,0,len-.06));
  const shaft=cyl(.078,.078,1,silver);
  barrel.add(shaft);
  const end=group(barrel);
  for(const part of [barrel,end])part.add(cyl(.086,.086,.56,iron,0,0,-.17).rotateX(pi/2));
  const hoses=dirs.map(d=>{
   const mat=glow(0x263448);
   const x=d*.202;
   barrel.add(tube([[0,0,.08],[x,.07,.1],[x,d>0?.35:len-.14,.1],[0,d>0?.24:len-.1,.08]],.046,mat,16,7));
   for(const part of [barrel,end]){
    pin(part,0,0,.1*d,.13,iron);pin(part,0,0,.155*d,.06,silver);
   }
   return mat;
  });
  return ([p,q],flow)=>{
   const dist=p.distanceTo(q);
   put(barrel,p.x,p.y,.37);
   barrel.rotation.z=Math.atan2(q.y-p.y,q.x-p.x)-pi/2;
   shaft.scale.y=dist-len;shaft.position.y=(dist+len)/2;end.position.y=dist;
   hoses.forEach((m,j)=>m.color.set(flow?dirs[j]===flow?0xff341c:0x18adff:0x1c334c));
   barrel.userData.axis=i;
  };
 });
 return (axes,active,sign,full=false)=>{
  const {a,b,c,O,E,W,pins,yaw}=pose(axes);
  body.rotation.y=yaw;
  [boom,arm,bucket].forEach((o,i)=>{o.position.copy([O,E,W][i]);o.rotation.z=[a,b,c][i];});
  dirt.visible=full;
  actuators.forEach((fn,i)=>fn(pins[i],active===i?(i===1?-sign:sign):0));
 };
}
export function digSite(g){
 const floor=group(g,0,-2.03,.78),soil=std(0xab5525);
 floor.scale.z=.4;
 const rig=machine(floor);
 const truckBed=truck(floor,-3.15,0,0,.64);
 const heaps=list(3,i=>oval(truckBed,soil,1.57-.8*i,1.41,0,.65,.46,.52));
 floor.add(cyl(.12,1.14,.96,soil,2.55,.48,0,11));
 for(let i=0;i<8;i++)oval(floor,soil,1.77+i*.219,.14,.32,.23,.21+.18*sin(i*.46),.41);
 const grains=list(9,()=>mesh(new T.IcosahedronGeometry(.088),soil));
 floor.add(...grains);
 return (s,axes,active,sign,drop)=>{
  rig(axes,active,sign,s.full);
  heaps.forEach((o,i)=>o.visible=i<s.count);
  const tip=drop<1&&pose(axes).W;
  grains.forEach((o,i)=>{
   const t=drop-i*.042;
   o.visible=t>=0&&t<.63;
   if(o.visible)put(o,-tip.x+cos(i*7)*.26,tip.y-.47-t*t*4,.15);
  });
 };
}
export function jack(n,t=0){
 const down=t>0&&t<.5,up=t>.5&&t<1;
 return {down,up,travel:4*min(t,1-t),height:(n+min(1,t*2))*2/9,hand:20000/9/12};
}

// Тэнхлэг бүрийн хоёр талд бэхэлсэн чихний байрлалыг тухайн мөчний өнцгөөр олно.
const point=(p,a,x,y=0)=>V(p.x+x*cos(a)-y*sin(a),p.y+x*sin(a)+y*cos(a),0);
export function pose([lift,reach,curl,turn]){
 const a=.63+.18*lift,b=a-2.18+.135*reach,c=b+1.55-.35*curl;
 const O=V(.18,1.65),E=point(O,a,2.42),W=point(E,b,2.27);
 const pins=[[V(.88,1.1),point(O,a,1.61,-.18)],
  [point(O,a,.48,.23),point(E,b,-.36,.09)],
  [point(E,b,.38,.24),point(W,c,.34,-.12)]];
 return {a,b,c,O,E,W,pins,yaw:-pi*turn/8};
}
export const startRig=()=>({axes:[0,0,0,0],full:false,count:0});
const limits=[4,4,4,8];
export function move(s,i,d){
 const q=s.axes,v=q[i]+d;
 if(v<0||v>limits[i]||s.count===3)return;
 const next=q.slice();next[i]=v;
 const {W}=pose(next);
 if(next[3]>=7&&W.y<2.24)return;
 s.axes=next;
 if(i!==2)return;
 if(d>0&&v===3&&q[3]===0&&W.y<1.23&&W.x<3.2)s.full=true;
 if(d<0&&v===1&&s.full){
  s.full=false;
  if(q[3]===8&&W.x>=1.7&&W.x<=3.47){s.count++;return 'load';}
  return 'spill';
 }
}
export function demo(s){
 const plan=[],q=s.axes.slice();
 function to(i,v){
  while(q[i]!==v){const d=Math.sign(v-q[i]);plan.push([i,d]);q[i]+=d;}
 }
 to(0,4);to(1,0);
 if(!s.full){to(3,0);to(2,0);to(0,0);to(2,4);to(0,4);}
 to(3,8);to(2,0);
 return plan;
}
export function fit(camera,w,height){
 camera.aspect=w/height;camera.zoom=1;
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 let span=0;
 for(const x of [-5,5])for(const y of [-3.8,3.8])for(const z of [-.42,0]){
  const p=V(x,y,z).project(camera);
  span=max(span,Math.abs(p.x),Math.abs(p.y));
 }
 camera.zoom=.89/span;camera.updateProjectionMatrix();
}
function group(g,x,y,z){
 const o=put(new T.Group(),x,y,z);g.add(o);return o;
}
const metal=c=>std(c,{roughness:.27,metalness:.46});
const oval=(g,m,x,y,z,w,r,d)=>{
 const o=mesh(new T.SphereGeometry(1,18,12),m,x,y,z);
 o.scale.set(w,r,d);g.add(o);return o;
};
function plate(g,m,pts,z=0,depth=.35){
 const path=new T.Shape(pts.map(p=>new T.Vector2(...p)));
 const o=mesh(new T.ExtrudeGeometry(path,{depth,bevelSize:.025,bevelThickness:.025,bevelSegments:2}),m,0,0,z-depth/2);
 g.add(o);return o;
}
function pin(g,x,y,z,r,m){
 const o=cyl(r,r,.09,m,x,y,z,20).rotateX(pi/2);g.add(o);return o;
}
function truck(g,x,y,z,k){
 const t=group(g,x,y,z),dark=std(0x17233a),steel=metal(0xd6edff),red=std(0xef492b);
 t.scale.setScalar(k);
 t.add(box(4.3,.24,1.12,dark,0,.53),box(.52,.62,1.1,red,-1.95,.88),
  box(.16,.2,1.12,glow(0xffeb92),-2.17,.94),box(1.26,.14,1.24,red,-1.44,1.91),
  box(1.35,.39,1.2,red,-1.42,1.18),box(1.19,.83,1.07,dark,-1.42,1.51));
 for(const d of dirs){
  t.add(box(.92,.48,.035,std(0x76d9ff),-1.39,1.6,d*.55),
   box(2.88,.72,.12,std(0x2284db),.78,1.11,d*.57),
   box(2.94,.1,.14,steel,.78,1.5,d*.57));
  for(let i=0;i<5;i++)t.add(box(.09,.66,.11,std(0x64bdf8),-.48+i*.63,1.1,d*.62));
  for(const u of [-1.49,.55,1.55]){
   t.add(cyl(.45,.45,.28,dark,u,.45,d*.56).rotateX(pi/2));
   pin(t,u,.45,d*.72,.25,steel);pin(t,u,.45,d*.78,.1,dark);
  }
 }
 t.add(box(2.88,.13,1.16,dark,.78,.76));
 return t;
}

function desert(g,i){
 const sand=std(0xffcd78),brown=std(0x8a4624),night=std(0x233351),gold=std(0xffb927);
 g.add(box(9.65,4.85,.08,sand,0,-1.16,.09),box(9.65,2.33,.08,glow(0x8adcf4),0,2.43,.09));
 pin(g,-3.52,2.54,.19,.62,glow(0xfff499));
 for(let j=-2;j<=2;j++)oval(g,j%2?sand:std(0xe69446),j*1.72,1.16,.17,1.31,.57+.24*cos(j*5),.055);
 const actor=group(g),legs=[],ski=i===1,camel=i===2,cat=i===4;
 const seal=tracks[i],shade=new T.Color(0xeaa559).lerp(new T.Color(0x612816),seal.p/14);
 const marks=list(cat||ski?18:8,j=>{
  const m=group(g,-4+j*(cat||ski?.345:.78),-1.16+(j%2?.37:-.37),.2);
  const paint=std(shade);
  if(cat||ski){
   m.add(box(ski?.69:.54,ski?.14:.44,.04,paint));
   if(cat)m.add(box(.1,.48,.02,brown,.1,0,.04));
  }else{
   const w=camel?.41:.24;
   oval(m,brown,0,0,0,w+.055,.213,.035);
   oval(m,paint,-.035,-.036,.025,w,.17,.043);
   if(!i)m.add(box(.16,.22,.04,paint,-.28));
   if(camel)m.add(box(.26,.043,.02,brown,.28,0,.07));
  }
  return m;
 });
 g.add(box(8.64,.056,.06,brown,0,-2.13,.19),box(.09,3.02,.1,night,4.16,-1.64,.22));
 for(let j=0;j<=15;j++)g.add(box(j%5?.24:.43,.045,.06,night,3.98,-.27-j*.18,.27));
 const bar=box(.89,.09,.12,glow(0xd62b1c),3.94,0,.31);
 g.add(bar);
 const section=group(g,-.64,-2.17,.26);
 section.add(box(7.3,1.15,.05,std(0xb77237),0,-.58));
 const notches=list(3,j=>{
  const face=group(section,(j-1)*2.24,0,.07);
  plate(face,brown,[[-.86,0],[-.63,-.87],[-.42,-1],[.42,-1],[.7,-.84],[.86,0]],0,.04);
  plate(face,sand,[[-.76,.05],[-.53,-.75],[.48,-.75],[.7,.05]],.067,.04);
  return face;
 });
 const gauge=box(.105,1,.06,glow(0xe03b1e),3.56,0,.31);
 g.add(gauge);
 let rig;
 if(cat){
  actor.scale.setScalar(.81);rig=machine(actor);
 }else{
  const coat=std(camel?0xc77326:i===3?0x74331c:0xff6928),skin=std(0xffc492);
  if(i<2){
   oval(actor,coat,0,1.67,0,.49,.7,.39);
   oval(actor,skin,.07,2.56,0,.41,.46,.42);
   oval(actor,gold,0,2.85,0,.51,.29,.48);
   actor.add(box(1.06,.09,.94,gold,.06,2.78),box(.84,.13,.73,gold,0,1.54));
   pin(actor,.27,2.59,.36,.068,night);
  }else{
   oval(actor,coat,0,1.36,0,1.23,.54,.5);
   if(camel)for(const d of dirs)oval(actor,coat,d*.46,1.77,0,.39,.68,.4);
   else oval(actor,night,.89,1.95,-.08,.29,.85,.28).rotation.z=-.41;
   oval(actor,coat,1.03,1.91,0,.33,.98,.34).rotation.z=-.44;
   oval(actor,coat,1.64,2.5,0,.57,.33,.37).rotation.z=-.37;
   pin(actor,1.59,2.6,.35,.081,night);
   oval(actor,coat,1.32,2.86,0,.1,.22,.1);
   oval(actor,camel?coat:night,-1.29,1,0,.16,.69,.17).rotation.z=-.33;
  }
  for(const d of dirs){
   for(const x of i<2?[0]:[-.78,.78]){
    const leg=group(actor,x,1.22,.23*d);
    legs.push([leg,d*(x<0?-1:1)]);
    leg.add(cyl(i<2?.23:.165,i<2?.155:.096,1.07,i<2?night:coat,0,-.49),
     box(camel?.61:i<2?.54:.31,.22,.32,night,.09,-1.09));
    if(ski)leg.add(box(3.21,.1,.31,std(0xff3925),0,-1.24));
   }
   if(i<2){
    const arm=group(actor,0,2.05,.39*d);legs.push([arm,-d]);
    arm.add(cyl(.145,.13,.85,coat,0,-.4));oval(arm,skin,0,-.85,0,.15,.17,.15);
   }
  }
 }
 return function walk(t,show){
  const f=show?t:0,v=seal.depth*f;
  put(actor,-2.07+(cat?2.71:i>1?3.18:3.61)*t,-.32-v*.11,.95);
  for(const [o,d] of legs)o.rotation.z=d*(.13+sin(t*pi*6)*(ski?.12:.45));
  if(rig)rig([2+sin(t*2*pi),1,3,0]);
  marks.forEach((o,j)=>o.visible=show&&(j+1)/marks.length<=f);
  bar.position.y=-.27-v;
  section.visible=show;gauge.visible=show;
  gauge.scale.y=v;gauge.position.y=-.27-v/2;
  notches.forEach((o,j)=>{o.visible=t>j/3;o.scale.y=seal.depth*.4;});
 };
}

function syringes(g,s){
 const {a,b,air,kg}=s,fluid=air?glassy(0xd6faff,.19):std(0x009fe9,{emissive:0x003850});
 const dark=std(0x142643),steel=metal(0xdaf1ff),glass=glassy(0xc8faff,.2);
 const path=[[-2.14,-2.32,.69],[-2.14,-2.87,.69],[-1.75,-3.08,.69],[1.75,-3.08,.69],[2.14,-2.87,.69],[2.14,-2.32,.69]];
 g.add(box(8.83,6.81,.06,dark,0,0,.05),tube(path,.116,glass),tube(path,.072,fluid));
 const range=max(8,8*(a/b)**2),scale=2.14/range;
 const pumps=[a,b].map((d,i)=>{
  const r=d*.343,x=i?2.14:-2.14,z=r+.26;
  const body=group(g,x,-2.34,z),head=group(body);
  body.add(cyl(r,r,2.61,glass,0,1.305),cyl(r,r,.089,steel),
   box(2*r+.46,.095,.59,steel,0,2.61),tube([[0,0,0],[0,-.17,.69-z]],.118,steel));
  const water=cyl(r-.04,r-.04,1,fluid);
  body.add(water);
  head.add(cyl(r-.025,r-.025,.21,dark),cyl(.136,.136,2.65,steel,0,1.38),
   cyl(max(r,.55),max(r,.55),.13,std(i?0xffc324:0xff642c),0,2.74));
  for(let j=0;j<=8;j++)body.add(box(r*(j%2?.53:.98),.043,.036,glow(0xe4f7ff),-r*.32,.21+.2675*j,r+.01));
  body.add(box(.048,2.45,.045,glow(0xb6e5ff),r*.8,1.3,r*.64));
  const tag=label(202).write(d+' см','#fff7bb',.86);
  g.add(put(tag,x,-3.2,.8));
  if(i&&kg){
   head.add(cyl(.37,.54,.56,metal(0x6d859f),0,3.09),cyl(.16,.16,.16,steel,0,3.42));
   pin(head,0,3.52,0,.21,steel);
  }
  return dist=>{
   const level=.21+dist*scale;
   head.position.y=level;water.scale.y=level;water.position.y=level/2;
  };
 });
 return f=>{pumps[0](8-f.x);pumps[1](f.y);};
}
function liftJack(g){
 const dark=std(0x162945),steel=metal(0xd4e6ff),amber=std(0xff9b13),blue=glow(0x28aef5);
 const base=group(g,0,-3.15,.15);
 const van=truck(base,1.82,3.08,.71,.91);
 const lever=group(base,-.55,4.05,.65);
 lever.add(box(3.61,.14,.16,steel,-1.74),box(1.13,.26,.3,std(0xef3f23),-3.09));
 pin(lever,0,0,.09,.16,dark);
 const seat=group(base,2,2.39,.38),piston=group(base,-1.45,2.08,.46);
 seat.add(box(1.11,1.36,.16,steel,0,.55),box(1.78,.15,.32,amber,0,1.23));
 piston.add(box(.6,.24,.25,steel),box(.16,1.97,.12,steel,0,.985));
 const tank=box(1.08,1.9,.08,blue,-3.68,1.4,.25);
 const title=label(224).write('2 т','#ffe39f',1.05);
 van.add(put(title,.74,1.15,.75));
 base.add(box(.16,1.91,.17,dark,-.55,3.11,.38));
 const lights=[-3.39,-1.28].map((x,i)=>{
  const lamp=glow(0x304667);
  base.add(box(1.98,1.1,.17,lamp,x,5.67,.23),
   put(label(188).write(i?'Шахах':'Сорох','white',.8),x,5.67,.36));
  return lamp;
 });
 base.add(box(8.82,.26,.4,dark),box(1.41,2.5,.33,dark,-3.68,1.27),
  box(1.02,2.28,.32,dark,-1.45,1.2),box(2.14,2.37,.32,dark,2,1.21),
  box(6.1,.82,.33,dark,-.83,.61),tank,box(5.97,.21,.06,blue,-.77,.61,.24));
 const oil=box(1.59,1,.12,blue,2,0,.24),small=box(.64,1,.12,blue,-1.45,0,.25);
 base.add(oil,small);
 const valves=[-2.73,-.12].map(x=>{
  const ball=oval(base,steel,x,.61,.46,.212,.212,.212);
  base.add(box(.92,.58,.06,blue,x+.31,.61,.283));
  for(const d of dirs)base.add(box(.12,.26,.09,amber,x-.18,.61+.23*d,.47));
  const arrow=mesh(new T.ConeGeometry(.155,.31,3),glow(0xffeb6c),x+.72,.61,.54).rotateZ(-pi/2);
  base.add(arrow);
  return on=>{ball.position.x=x+(on?.39:0);arrow.visible=on;};
 });
 for(let i=0;i<=10;i++)base.add(box(i%5?.27:.49,.041,.06,dark,3.62,2.62+i*.128,.29));
 const mark=box(.56,.09,.07,glow(0xff4521),3.56,2.62,.4);
 base.add(mark);
 return f=>{
  const y=f.height*.128,t=f.travel*.172;
  lights[0].color.set(f.up?0x057459:0x253855);
  lights[1].color.set(f.down?0xba3416:0x253855);
  seat.position.y=2.39+y;van.position.y=3.08+y;mark.position.y=2.62+y;
  lever.rotation.z=Math.atan(t/.9);
  piston.position.y=2.08-t;
  small.scale.y=1.57-t;small.position.y=.51+small.scale.y/2;
  oil.scale.y=1.84+y;oil.position.y=.51+oil.scale.y/2;
  tank.scale.y=1-y*.39;tank.position.y=.45+.95*tank.scale.y;
  valves[0](f.up);valves[1](f.down);
 };
}

function bench(scene){
 scene.fog=null;
 const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
 if(sun)sun.color.set(0xffddaa);
 const map=canvasTexture(640,480,(c,w,h)=>{
  c.fillStyle='#bb7744';c.fillRect(0,0,w,h);
  for(let j=0;j<360;j++){
   c.strokeStyle=j%4?'#732d1729':'#ffcf9066';
   c.beginPath();
   for(let x=0;x<=w;x+=8)c.lineTo(x,1.34*j+3*sin(x*.02+j*.16));
   c.stroke();
  }
  for(let j=1;j<6;j++){
   c.fillStyle='#441e1866';c.fillRect(0,j*80,w,2);
   c.fillStyle='#ffbf7788';c.fillRect(0,j*80+2,w,1);
  }
 });
 scene.add(box(40,30,.25,std(0x243462),0,0,-1.3),box(10,7.6,.42,std(0xffffff,{map}),0,0,-.21));
 const trim=metal(0x594144),bolt=metal(0xbcc7de);
 for(const a of dirs){
  scene.add(box(10,.13,.09,trim,0,a*3.7),box(.13,7.4,.09,trim,a*4.9));
  for(const b of dirs)pin(scene,a*4.66,b*3.48,.15,.12,bolt);
 }
 const g=group(scene);
 let key,paint;
 return (s,...args)=>{
  const k=[s.mode,s.who,s.a,s.b,s.air,s.kg].join();
  if(k!==key){
   g.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
   g.clear();key=k;
   if(s.mode===3){
    g.add(box(9.5,5.61,.06,std(0x284871),0,.66,.06),box(9.5,1.36,.08,std(0xcf8950),0,-2.82,.05));
    for(const d of dirs)g.add(put(label(218).write(d<0?'Тэвш':'Овоолго','#fff6ca',1.04),d*2.74,-2.86,.36));
   }
   paint=[()=>desert(g,max(0,s.who)),()=>syringes(g,s),()=>liftJack(g),()=>digSite(g)][s.mode]();
   g.traverse(o=>{if(o.material?.isMeshStandardMaterial&&!o.material.transparent)o.castShadow=o.receiveShadow=true;});
  }
  if(s.mode===3)paint(s,...args);else paint(...args);
 };
}

function puzzle(R,level){
 const type=R.int(0,3),walk=type===2,choose=type===3;
 const a=level===2&&R.int(0,1)?2:1,b=a===2?4:R.int(2,level+2);
 const k=b/a,r=k*k,u=type===1?(level?R.int(1,Math.floor(80/r))/10:R.int(1,2)):R.int(1,level?9:5)*(level===2?.5:1);
 const x=R.int(0,4),y=(x+R.int(1,4))%5,A=tracks[x],B=tracks[y];
 const g={type,a,b,x,y,u};
 let q,choices,answer,why;
 const format=(n,unit)=>num(n,1)+' '+unit;
 if(walk){
  q='Аль нь элсэнд илүү гүн мөр гаргах вэ?';
  choices=[A.name,B.name,'Ижил гүнтэй','Хоёул мөр гаргахгүй'];
  answer=(A.p>B.p?A:B).name;
  why='Хүчийг талбайд хуваагаарай. '+[A,B].map(o=>o.name+' ≈ '+num(o.p,1)+' Н/см²').join(' · ')+'.';
 }else if(choose){
  q='Зүүн бүлүүрийг '+num(u)+' Н хүчээр дарна. '+num(u*r)+' Н ачааг өргөхөд баруун бүлүүрийн голч хамгийн багадаа хэд байх вэ?';
  choices=list(4,j=>format(j+1,'см'));answer=choices[b-1];
  why='Хүчийг '+num(u*r)+' ÷ '+num(u)+' = '+r+' дахин өсгөнө. '+k+' × '+k+' = '+r+' тул голчийг '+k+' дахин өсгөөрэй.';
 }else{
  const path=type===1,v=path?u*r:u,unit=path?'см':'Н';
  q=path?'Зүүн бүлүүр '+num(v)+' см явбал баруун бүлүүр хэр хол явах вэ?':'Зүүн бүлүүрийг '+num(v)+' Н хүчээр дарвал баруун бүлүүр ямар хүчээр түлхэх вэ?';
  choices=(path?[u,v/k,v*r,v]:[v*r,v*k,v,v*(r+1)]).map(n=>format(n,unit));
  answer=choices[0];
  why='Талбайн харьцаа '+k+' × '+k+' = '+r+'. '+(path?'Баруун бүлүүрийн замыг олохдоо '+num(v)+' ÷ '+r+' гэж бодоорой.':'Хүчийг '+r+' дахин өсгөөрэй.');
 }
 function diagram(){
  const el=h('div',{class:'wire-graph'});
  let tries=0;
  function draw(v){
   const show=!!v;
   let svg='',alt=[];
   const tag=(x,y,t)=>svg+='<text x="'+x+'" y="'+y+'" fill="white" font-size="18" text-anchor="middle">'+t+'</text>';
   const dot=(x,y,r)=>svg+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#ffbe52"/>';
   if(walk){
    [A,B].forEach((o,i)=>{
     const x=80+i*160;
     tag(x,24,o.name);tag(x,52,big(o.force)+' Н');tag(x,80,big(o.area)+' см²');
     alt.push(o.name+' '+o.force+' Н, '+o.area+' см²');
     if(show)svg+='<rect x="'+(x-42)+'" y="91" width="84" height="'+o.p*4+'" fill="#ffbe52"/>';
    });
   }else{
    svg+='<path stroke="#3ed8ff" stroke-width="6" fill="none" d="M80 86V101H240V86"/>';
    [a,b].forEach((d,i)=>{
     const x=80+i*160,hide=i&&choose&&!show,w=hide?49:22*d,t=hide?'? см':d+' см';
     tag(x,21,t);alt.push(t);
     svg+='<rect x="'+(x-w/2)+'" y="44" width="'+w+'" height="44" rx="4" fill="#1486bc" stroke="#c3eaff" stroke-width="3"/><path d="M'+x+' 34v23m-'+w/2+' 0h'+w+'" stroke="#ffd594" stroke-width="7"/>';
     if(show){
      const n=i?k:1;
      for(let j=0;j<n*n;j++)dot(x+12*(j%n-(n-1)/2),137+12*(Math.floor(j/n)-(n-1)/2),5);
     }
    });
   }
   el.innerHTML='<svg role="img" aria-label="'+alt.join(' · ')+'" viewBox="0 0 320 '+(show?166:110)+'">'+svg+'</svg>';
   if(show)el.append(h('div',{'aria-live':'polite'},(walk?'Шар зурвас мөрийн гүнийг заана. ':'Нэг цэг нь зүүн бүлүүрийн талбайтай тэнцэнэ. ')+why+(v!==answer&&++tries<3?' Зургаа хараад дахин сонгоорой.':'')));
  }
  draw();el.reveal=draw;return el;
 }
 return {type:'choice',q,g,choices,answer,diagram,
  hints:[walk?'Их даралт гүн мөр гаргана.':'Хоёр тариур устай. Голчийн харьцааг өөрөөр нь үржүүлээрэй.',why],
  solution:[why,'Зөв хариу — '+answer]};
}
function games(l){
 return list(3,i=>({key:'emh'[l]+(i+1),title:'Хэд дахин хүчтэй вэ?',gen:R=>puzzle(R,l)}));
}

function mount(ctx){
 const {panel,completeLab}=ctx;
 let release;
 const dispose=workshop([{ask:'',label:''}],({stage,scene,overlay,camera,reduced,sfx})=>{
  const wrap=stage.parentElement,paint=bench(scene);
  wrap.classList.add('wire-view');
  wrap.classList.add('hyd-view');
  wrap.before(h('style',null,`
   .lab:has(.hyd-view) :is(.identity-card,.btn){min-height:44px;font-size:14px;overflow-wrap:normal}
   .lab:has(.hyd-view) .identity-card{padding:4px 12px}
   .lab:has(.hyd-view) .identity-pick{margin:5px 0}
   .lab:has(.hyd-view) .wire-row button{line-height:1.15;padding:4px 2px}
   .lab:has(.hyd-view) .hyd-axis{font-size:13px;overflow-wrap:anywhere}
   .lab:has(.hyd-view) .hyd-axis:first-child{flex:.76}
   .lab:has(.hyd-view) .hyd-axis:nth-child(3){flex:1.36}
   .lab:has(.hyd-view) button{scroll-margin-top:123px}
   .lab:has(.hyd-view) button:focus-visible{outline:3px solid #243abe;outline-offset:1px}
   .hyd-view{width:100%;scroll-margin-top:122px}
   @media(max-width:719px){
    .lab:has(.hyd-view) .card-head span{display:none}
    .lab:has(.hyd-view) .lab-aav{margin:4px 0;font-size:14px}
    .lab:has(.hyd-view) .aav-img{width:48px;height:48px}
    .lab:has(.hyd-view) .bubble{padding:6px 9px}
   }
   @media(max-width:719px) and (max-height:700px){
    .hyd-view{min-height:225px;max-height:235px}
   }
   @media(orientation:landscape) and (max-height:540px) and (min-width:620px){
    .lab:has(.hyd-view){display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,1fr);column-gap:10px;align-items:start}
    .lab:has(.hyd-view)>:is(.card-head,.lab-aav,.identity-pick){grid-column:1/-1}
    .lab:has(.hyd-view) .identity-cards{grid-template-columns:repeat(4,minmax(0,1fr))}
    .hyd-view{min-height:220px;height:min(340px,calc(100svh - 134px));margin:0}
   }`));
  overlay.replaceChildren();overlay.setAttribute('aria-live','off');
  const cards=h('div',{class:'identity-cards wire-cards'}),progress=h('span'),live=h('div',{class:'wire-live',role:'status'});
  wrap.before(h('div',{class:'identity-pick'},h('h3',null,'Туршилт',progress),cards,live));
  panel.classList.add('wire-panel');
  panel.style.gap='5px';
  const key='lab-f-9-3-work',done='lab-f-9-3-done',passed=new Set();
  const modes=[{mode:0,who:-1,seen:0,guess:-1},{mode:1,a:1,b:2,kg:3,air:0,x:0,tried:0},{mode:2,n:0},{mode:3,...startRig()}];
  const valid=(v,n,l=0)=>Number.isInteger(v)&&v>=l&&v<=n;
  try{
   for(const j of JSON.parse(localStorage.getItem(done)||'[]'))if(valid(j,3))passed.add(j);
   const data=JSON.parse(localStorage.getItem(key));
   const [w,p,j,r]=data;
   if(valid(w.who,4,-1)&&valid(w.guess,4,-1)&&valid(w.seen,31))Object.assign(modes[0],{who:w.who,guess:w.guess,seen:w.seen});
   if(valid(p.a,2,1)&&valid(p.b,4,1)&&valid(p.kg,12)&&valid(p.air,1)&&[0,8].includes(p.x)&&valid(p.tried,3))Object.assign(modes[1],{a:p.a,b:p.b,kg:p.kg,air:p.air,x:p.x,tried:p.tried});
   if(valid(j.n,45))modes[2].n=j.n;
   if(valid(r.count,3)&&Array.isArray(r.axes)&&r.axes.length===4&&r.axes.every((v,i)=>valid(v,limits[i])))Object.assign(modes[3],{axes:r.axes,count:r.count,full:!!r.full});
  }catch{}
  const pick=names.map((name,i)=>{
   const b=button(name,()=>{
    sfx.switch();choose(i);
    if(!wrap.getBoundingClientRect||window.innerWidth>=1000)return;
    const edge=panel.querySelectorAll('button'),last=edge[edge.length-1];
    const bottom=last.getBoundingClientRect().bottom;
    const gap=wrap.getBoundingClientRect().top-122;
    if(bottom>window.innerHeight&&gap>0)window.scrollBy(0,min(gap,bottom-window.innerHeight+12));
   },'identity-card');
   b.append(h('b',{'aria-hidden':'true'}));cards.append(b);return b;
  });
  const row=(...kids)=>h('div',{class:'wire-row'},...kids);
  const ask=h('strong',{class:'wire-ask',style:'font-size:15px;line-height:1.32'});
  const read=h('div',{class:'wire-value',style:'font-size:14px;line-height:1.42;padding:5px'});
  const note=h('div',{style:'font-size:14px;line-height:1.4'});
  let s,w,height,zoom,buttons,update,time,travel,count,axes,active,sign,light,drop;
  let repeat,delay,plan=[],wait=0,hotKey;
  function stop(){repeat=null;hotKey=null;}
  function shortcut(e){
   if(s.mode!==3||e.altKey||e.ctrlKey||e.metaKey||!/^([1-8])$/.test(e.key))return;
   if(e.type==='keyup'){if(hotKey===e.key)stop();return;}
   e.preventDefault();
   if(e.repeat)return;
   hotKey=e.key;plan=[];delay=.36;
   const k=+e.key-1;
   repeat=()=>{drive(k%4,k<4?1:-1);refresh();};
   repeat();
  }
  for(const el of [panel,cards]){
   el.addEventListener('keydown',shortcut);el.addEventListener('keyup',shortcut);
   el.addEventListener('focusout',()=>{if(hotKey)stop();});
  }
  window.addEventListener('blur',stop);
  release=()=>window.removeEventListener('blur',stop);
  function status(){
   pick.forEach((b,j)=>{
    b.setAttribute('aria-pressed',String(s.mode===j));b.lastChild.textContent=passed.has(j)?'✓':'';
   });
   progress.textContent='Дуусгасан '+passed.size+'/4';
  }
  function save(){
   try{localStorage.setItem(key,JSON.stringify(modes));}catch{}
  }
  function pass(){
   if(passed.has(s.mode))return;
   passed.add(s.mode);sfx.ok();status();
   try{localStorage.setItem(done,JSON.stringify([...passed]));}catch{}
   if(passed.size===4)completeLab();
  }
  function refresh(){
   update();
   for(const [b,test] of buttons){
    const on=test();
    b.className='btn '+(on?'primary ':'ghost ')+b.key;
    b.setAttribute('aria-pressed',String(on));
   }
   const t=[names[s.mode]+'.',ask.textContent,read.textContent,note.textContent].join(' ');
   stage.setAttribute('aria-label',t);
   if(t!==live.textContent)live.textContent=t;
   save();
  }
  function btn(text,id,fn,on,hold=false){
   const run=()=>{fn();refresh();};
   const b=button(text,e=>{if(!hold||!e?.detail)run();},'btn '+(on===true?'primary ':'ghost ')+id);
   b.key=id;
   if(typeof on==='function')buttons.push([b,on]);
   if(hold){
    b.style.touchAction='none';b.style.userSelect='none';
    const begin=()=>{hotKey=null;repeat=run;delay=.36;run();};
    b.addEventListener('pointerdown',e=>{
     if(e.button!==0||!e.isPrimary)return;
     b.setPointerCapture(e.pointerId);begin();
    });
    b.addEventListener('contextmenu',e=>e.preventDefault());
    b.addEventListener('keydown',e=>{
     if(e.key===' '||e.key==='Enter'){
      e.preventDefault();if(!e.repeat)begin();
     }
    });
    for(const k of ['pointerup','pointercancel','lostpointercapture','keyup','blur'])b.addEventListener(k,()=>{if(repeat===run)stop();});
   }
   return b;
  }
  function walkUI(){
   const keys=tracks.map(({name},i)=>btn(name,'hyd-walk',()=>{
    if(s.guess===-1){s.guess=i;if(i!==4)sfx.bad();}
    s.who=i;s.seen|=1<<i;time=reduced?2:0;
    if(s.seen===31)pass();
   },()=>s.who===i));
   keys[4].style.flex='1.45';
   panel.append(row(keys[0],keys[1]),row(...keys.slice(2)),read,note,
    h('small',null,'Зогсож байгаа үеийн ойролцоо тоо. Даралт хэд дахин их бол мөр мөн төдий дахин гүн болно.'));
   update=()=>{
    const o=tracks[s.who],j=tracks.findIndex((_,i)=>!(s.seen&1<<i));
    ask.textContent=!o?'Аль нь хамгийн гүн мөр гаргах вэ? Таагаад нэрийг нь дараарай.':
     j<0?'✓ Хамгийн гүн мөрийг экскаватор гаргалаа. «Хоёр тариур» картыг сонгоорой.':
     (s.seen===1<<s.guess&&s.guess!==4?'Үүнээс ч гүн мөр бий. ':'')+'Одоо «'+tracks[j].name+'» товчийг дараарай.';
    read.hidden=!o;
    if(!o)return;
    const d=s.who===2?1:2;
    read.replaceChildren(big(o.force)+' Н ÷ '+big(o.area)+' см² '+(s.who===2?'≈ ':'= ')+num(o.p,d)+' Н/см² ',h('small',{style:'color:#cdf1ff;display:block'},'= '+num(o.p*10,1)+' кПа'));
    keys.forEach((b,i)=>b.textContent=(s.seen&1<<i?'✓ ':'')+tracks[i].name);
    note.textContent=(s.seen&24)===24?'110 тоннын экскаваторын даралт мориныхоос ердөө 1,4 дахин их. Хоёр гинж нь нийлээд 8 м² талбайд тулдаг.':
     ['Хоёр гутлын нийт талбай 320 см².','Цана тулах талбайг 5 дахин томрууллаа.','Тэмээний дөрвөн тавхай нийлээд 1 200 см².','Морины дөрвөн туурай нийлээд 400 см².','Хоёр гинж нийлээд 80 000 см².'][s.who];
   };
  }
  function pressUI(){
   const select=(k,items,title)=>row(...items.map((t,j)=>{
    const n=k==='air'?j:j+1;
    const b=btn(t,'hyd-'+k,()=>{s[k]=n;s.x=travel=0;},()=>s[k]===n);
    if(title)b.setAttribute('aria-label',title+' '+n+' см');return b;
   }));
   const line=(title,node)=>{node.style.alignItems='center';node.append(h('strong',{style:'order:-1;width:88px;font-size:14px;white-space:nowrap'},title));return node;};
   const load=h('strong',{style:'min-width:66px;text-align:center'});
   const kg=d=>btn(d>0?'+1 кг':'−1 кг','hyd-kg',()=>{s.kg=max(0,min(12,s.kg+d));s.x=travel=0;},false,true);
   const push=btn('Дарах','hyd-press',()=>{
    s.x=8;travel=reduced?8:0;
    if(s.a===1&&s.b===2&&s.kg===3)s.tried|=1<<s.air;
    if(s.tried===3)pass();
   },true);
   panel.append(read,row(select('air',['Ус','Агаар']),push),
    line('Зүүн · см',select('a',['1','2'],'Зүүн бүлүүрийн голч')),
    line('Баруун · см',select('b',['1','2','3','4'],'Баруун бүлүүрийн голч')),
    line('Гирь',row(kg(-1),load,kg(1))),note);
   panel.children[2].children[0].style.flex='2';
   update=()=>{
    const {a,b,kg,air,x,tried}=s,f=press(a,b,kg,air,x);
    load.textContent=kg+' кг';
    const which=tried===1?'Агаар':'Ус';
    ask.textContent=tried===3?'✓ Одоо голчоо солиод «Дарах» товчийг дараарай.':
     'Голч: зүүн 1 см, баруун 2 см. Гирь 3 кг. «'+which+'» сонгоод «Дарах» товчийг дараарай.';
    meters(f);
    note.textContent=!x?'Бүлүүрийн голчийг сонгоорой. '+(kg?'Баруун бүлүүр дээрх гирь '+num(10*kg)+' Н хүчээр дарна.':'Баруун бүлүүр ачаагүй.'):
     f.y===0?'Бүлүүр ёроолдоо тулсан ч ачаа хөдөлсөнгүй. Зөвхөн агаар шахагдлаа. «Ус» сонгоод «Дарах» товчийг дараарай.':
     air?kg?'Эхлээд агаар шахагдаж, дараа нь ачаа хөдөллөө.':'Ачаагүй тул агаар бараг шахагдахгүй. «+1 кг» товчийг гурван удаа дараарай.':
     f.ratio<1?'Хүч '+num(1/f.ratio)+' дахин багасаж, зам '+num(1/f.ratio)+' дахин уртаслаа. Том голчийг баруун талд сонговол эсрэгээрээ болно.':
     'Хүч × '+num(f.ratio)+' · Зам ÷ '+num(f.ratio)+'. '+(f.ratio===4?'Голч хоёр дахин томроход хүч дөрөв дахин өсөж, зам дөрөв дахин богиносно.':'Ус бараг шахагддаггүй.');
    if(a>b)note.textContent+=' Тариурын нэг зураас 4 см.';
   };
  }
  function meters(f){
   read.replaceChildren('Дарсан '+num(f.x?f.input:0)+' Н · '+(f.y?'Өргөсөн ':'Түлхсэн ')+num(f.x?f.output:0)+' Н',h('div',null,'Зүүн ↓ '+num(f.x)+' см · Баруун ↑ '+num(f.y)+' см'));
  }
  function jackUI(){
   const phase=h('div',{style:'font-size:14px'});
   panel.append(read,row(btn('Шахах','hyd-pump',()=>{
    preview=0;
    if(s.n<45)s.n++;
    if(s.n===45)pass();
   },true,true),btn('Буулгах','hyd-down',()=>{s.n=preview=0;})),phase,
    row(btn('Шахах үе','hyd-phase',()=>preview=1,()=>preview===1),
     btn('Сорох үе','hyd-phase',()=>preview=2,()=>preview===2)),note);
   update=()=>{
    ask.textContent=s.n===45?'✓ 10 см өргөлөө! «Буулгах» товчийг дараарай.':'2 т ачааны машиныг 10 см өргөөрэй. «Шахах» товчийг дарж бариарай.';
    read.textContent=s.n+' удаа · '+num(jack(s.n).height)+' см · Гарын хүч ≈ 185 Н';
    note.textContent=preview?'Зураг дээр хавхлагын бөмбөлөг хаашаа шилжсэнийг хараарай. «Шахах» товчоор үргэлжлүүлээрэй.':'Гар 24 см явахад жижиг бүлүүр 2 см явна. «Шахах үе», «Сорох үе» товчоор хавхлагыг ажиглаарай.';
    phase.textContent=['Зүүн хавхлагаар тос соруулж, баруун хавхлагаар шахна.','Шахах ↓ · Баруун хавхлага нээлттэй','Сорох ↑ · Зүүн хавхлага нээлттэй'][preview];
   };
   return phase;
  }
  function drive(i,d){
   const before=s.axes,was=s.full;
   const result=move(s,i,d);
   if(before===s.axes)return;
   active=i;sign=d;light=reduced?Infinity:.45;
   if(!was&&s.full)sfx.ok();
   if(result==='load'){
    drop=reduced?1:0;
    if(s.count===3)pass();else sfx.ok();
   }
   note.textContent=result==='spill'?'Шороо асгарлаа. Шанагаа дүүргээд тэвшин дээр очиж онгойлгоорой.':'Улаан хоолойгоор тос орж, хөхөөр буцна.';
  }
  function rigUI(){
   const labels=['Сум ↑','Гар сунгах','Хумьж авах','Зүүн ↶','Сум ↓','Гар татах','Онгойлгох','Баруун ↷'];
   const keys=labels.map((name,i)=>btn(name,'hyd-axis',()=>{
    plan=[];drive(i%4,i<4?1:-1);
   },false,true));
   const show=btn('Аав үзүүлнэ','hyd-show',()=>{
    if(s.count===3)return;
    plan=demo(s);wait=0;
    if(reduced)while(plan.length)drive(...plan.shift());
   },true);
   panel.append(read,row(...keys.slice(0,4)),row(...keys.slice(4)),row(show,btn('Дахин эхлэх','hyd-reset',()=>{
    plan=[];Object.assign(s,startRig());axes=s.axes.slice();drop=1;light=0;note.textContent='';
   })),note);
   update=()=>{
    const [lift,reach,curl,yaw]=s.axes;
    const next=s.full?lift<4?0:yaw<8?3:6:
     yaw?7:reach?5:lift?4:curl>=3?6:2;
    const help=['Сумаа өргөөрэй.','','Шанагаа дүүргээрэй.','Тэвш рүү эргээрэй.','Сумаа овоолго руу буулгаарай.','Гараа татаарай.','Шанагаа онгойлгоорой.','Овоолго руу эргээрэй.'];
    ask.textContent=s.count===3?'✓ Гурван шанага шороо ачлаа!':
     plan.length?'Аавын хөдөлгөөнийг ажиглаарай. Товч дарвал чи өөрөө жолоодно.':
     help[next]+' «'+labels[next]+'» товчийг дарж бариарай.';
    show.disabled=s.count===3;
    read.textContent='Ачсан '+s.count+'/3 · Шанага '+(s.full?'дүүрэн':'хоосон');
    if(!note.textContent)note.textContent='Овоолгоос гурван шанага шороо машинд ачаарай. Улаан хоолойгоор тос орж, хөхөөр буцна.';
    keys.forEach((b,i)=>b.className='btn hyd-axis '+(!plan.length&&s.count<3&&i===next?'primary':'ghost'));
   };
  }
  let phase,preview;
  function choose(j){
   stop();s=modes[j];buttons=[];plan=[];time=2;travel=s.x;count=s.n;
   light=preview=0;drop=1;axes=s.axes?.slice();
   note.textContent='';read.hidden=false;
   panel.replaceChildren(ask);
   phase=[walkUI,pressUI,jackUI,rigUI][j]();
   if(j===3)panel.append(h('small',null,'Компьютерийн товчлуураар ч жолоодож болно: аль нэг товчийг сонгоод дээд эгнээнд 1–4, доод эгнээнд 5–8 тоог дарж бариарай.'));
   if(j>=2)panel.append(h('small',null,'⚠ '+warn[j]));
   panel.append(h('small',null,'Дөрвөн туршилтыг дуусгаад од аваарай.'));
   status();refresh();
  }
  return {start(){choose(0);if(!reduced&&s.who<0)time=0;},touch(){},tick(dt){
   if(w!==stage.clientWidth||height!==stage.clientHeight||camera.zoom!==zoom){
    w=stage.clientWidth;height=stage.clientHeight;
    if(w&&height){fit(camera,w,height);zoom=camera.zoom;}
   }
   if(repeat&&(delay-=dt)<=0){
    delay=s.mode===2?.31:.19;repeat();
   }
   if(s.mode===0){
    time=min(2,time+dt);
    paint(s,time/2,true);
   }else if(s.mode===1){
    const old=travel;
    travel=min(s.x,travel+dt*8);
    const f=press(s.a,s.b,s.kg,s.air,travel);
    if(old!==travel)meters(f);
    paint(s,f);
   }else if(s.mode===2){
    const back=count>s.n;
    count=reduced?s.n:back?max(0,count-dt*36):min(s.n,count+dt*max(3.25,(s.n-count)*4));
    if(preview){
     paint(s,{...jack(0,preview===1?.33:.8),height:jack(s.n).height});
     return;
    }
    const f=back?jack(count):jack(Math.floor(count),count%1);
    paint(s,f);
    if(!reduced){
     const text=back?'Тос сав руу буцаж байна.':f.down?'Шахах ↓ · Баруун хавхлага нээлттэй':f.up?'Сорох ↑ · Зүүн хавхлага нээлттэй':'Хоёр хавхлага хаалттай.';
     if(phase.textContent!==text)phase.textContent=text;
    }
   }else{
    if(plan.length&&(wait-=dt)<=0){
     drive(...plan.shift());wait+=.2;refresh();
    }
    axes=axes.map((v,i)=>v+Math.sign(s.axes[i]-v)*min(Math.abs(s.axes[i]-v),reduced?8:dt*6));
    light-=dt;drop+=dt*1.65;
    paint(s,axes,light>0?active:-1,sign,drop);
   }
  }};
 })(ctx);
 return ()=>{release();dispose();};
}

const choice=(q,choices,i,explain)=>({type:'choice',q,choices,answer:choices[i],explain});
export default {
 id:'f-9-3',title:'Даралт ба гидравлик',chapter:'Нэмэлт лаб',
 intro:'Аавын экскаватор яагаад ийм хүчтэй вэ? Нэг шанага дүүрэн шороог яаж өргөдгийг хоёр тариураар туршиж мэдье. Эхлээд элсэн дээрх мөрийг ажиглаарай.',
 goals:['Мөрийн гүнийг даралттай холбож тайлбарлах','Бүлүүрийн голчийг өөрчилж хүч ба замыг харьцуулах','Домкратаар машин өргөж, экскаватороор шороо ачих'],
 lab:{mount,controls:'Картаа сонгоод туршаарай',hint:'⚠ **'+warn[1]+'**',alt:'Элсэн дээрх мөр, хоолойгоор холбосон тариур, домкратын зүсэлт, гинжтэй экскаватор.'},
 concepts:[
  {icon:'🎿',title:'Цана яагаад бага шигддэг вэ?',text:'Аав цана өмсөхөд жин нь хэвээрээ. Харин тулсан талбай нь тав дахин томорч, нэг см² тутамд ногдох хүч тав дахин багасна. **Даралт = хүч ÷ талбай**. 1 Н/см² = 10 кПа.'},
  {icon:'💧',title:'Хоолой нугарвал яах вэ?',text:'Ус өнгөрөх зай үлдсэн л бол хоолой нугарсан ч даралт цааш дамжина. Битүү савны шингэнд өгсөн даралт бүх зүгт адил дамжина. Үүнийг Паскалийн хууль гэдэг.'},
  {icon:'🟠',title:'Голч хоёр дахин, хүч хэд дахин?',text:'Голчийг хоёр дахин өсгөвөл бүлүүрийн талбай 2 × 2 = 4 дахин томорно. Ижил даралт дөрөв дахин том талбайд үйлчлэхэд хүч **дөрөв дахин** ихэснэ.'},
  {icon:'↕️',title:'Хүчээр хожоод юугаар алдав?',text:'Зүүнээс гарсан ус баруунд яг тэр хэмжээгээр орно. Талбай дөрөв дахин том бол бүлүүр дөрөв дахин богино зам явна. Үрэлтгүй үед хоёр талд хийсэн ажил тэнцүү. Ажил = хүч × зам.'},
  {icon:'🔧',title:'Хөшүүргээ өргөхөд машин яагаад буудаггүй вэ?',text:'Дарахад баруун хавхлага нээгдэж, тос том бүлүүрийн доор орно. Хөшүүргээ өргөхөд баруун хавхлага хаагдах тул тос буцахгүй. Зүүн хавхлага нээгдэж, савнаас тос соруулна.'},
  {icon:'🚜',title:'Шанагыг юу хөдөлгөдөг вэ?',text:'Хөдөлгүүр шахуургыг ажиллуулна. Даралттай тос цилиндрийн бүлүүрийг түлхэнэ. Тос орох, буцах замыг солиход бүлүүр эсрэг зүгт хөдөлнө. Сум, гар, шанага тус бүр өөрийн цилиндртэй.'}
 ],
 facts:[
  {label:'Элсэн дээр',text:'Энэ загварт 1 кг тутамд 10 Н гэж авлаа. Аав 80 кг, нэг гутал 160 см², нэг цана 800 см². Тэмээ 500 кг, нэг тавхай 300 см². Морь 400 кг, нэг туурай 100 см². Экскаватор 110 т, хоёр гинж нийлээд 8 м².',note:'Бодит мөрийн гүн элсний чийг, нягтаас бас хамаарна.'},
  {label:'Тосны даралт',text:'Жишээ нь экскаваторын тосны даралт 300 бар (3 000 Н/см²) хүрнэ. Энэ нь машины дугуйн даралтаас (ойролцоогоор 2,3 бар) 130 орчим дахин их.',note:warn[3]},
  {label:'Гэртээ хий',text:warn[1]+' Том хүнтэй хамт 10 ба 50 мл-ийн хоёр тариурыг аквариумын нарийн хоолойгоор холбоорой. Эхлээд дотор нь агаартай байхад жижиг бүлүүрийг зөөлөн дарж үзээрэй. Дараа нь хоолны будагтай усаар дүүргэж, агаарыг нь гаргаад дахин дараарай.',note:'Нөгөө бүлүүр аль үед нь шууд хөдөлсөн бэ? Хоолойг нугалж таглаж болохгүй. Ус цацагдаж болох тул нүүр рүүгээ бүү чиглүүл, хүчлэн бүү дар.'}
 ],
 examples:[
  {title:'3 кг гирь өргөе',steps:['Бүлүүрийн талбайг олохдоо голчийг өөрөөр нь үржүүлээд π-ээр (≈ 3,14) үржүүлж, 4-т хуваана. 1, 2, 3, 4 см голчтой бол талбай нь ойролцоогоор 0,785; 3,14; 7,07; 12,57 см².','1 см ба 2 см голч сонгоё. 3 кг гирийг өргөхөд 30 Н хүч хэрэгтэй. Жижиг бүлүүрийг 30 ÷ 4 = **7,5 Н** хүчээр дарна.','8 см дарахад гирь 8 ÷ 4 = **2 см** дээшилнэ. 7,5 × 8 = 30 × 2.']},
  {title:'Агаар яагаад гирийг өргөсөнгүй вэ?',steps:['Анхны даралт 10 Н/см², агаарын эзлэхүүн 20 см³ байг. Гирийг хөдөлгөхийн тулд даралтыг 30 ÷ 3,14 ≈ 9,55 Н/см²-аар нэмнэ.','Температур тогтмол бол даралт ба эзлэхүүний үржвэр өөрчлөгдөхгүй. Агаарыг 10 × 20 ÷ 19,55 ≈ 10,2 см³ болтол шахах хэрэгтэй.','Эзлэхүүнийг 9,8 см³-ээр багасгах ёстой. Харин жижиг бүлүүр 8 см явахдаа ердөө 0,785 × 8 ≈ 6,3 см³-ээр л багасгана.']},
  {title:'2 тонныг нэг гараар өргөе',steps:['Бүлүүрийн голч 1 ба 3 см. Жижиг бүлүүрт 20 000 ÷ 9 ≈ 2 222 Н хэрэгтэй.','Хөшүүрэг хүчийг 12 дахин өсгөнө. Гарт 2 222 ÷ 12 ≈ **185 Н** ногдоно. Энэ нь ойролцоогоор 19 кг ачаа өргөх хүч юм.','Гар 24 см, жижиг бүлүүр 2 см явна. Машин 2 ÷ 9 ≈ 0,22 см дээшилнэ. 45 удаа шахвал 10 см өргөгдөнө.'],note:warn[2]}
 ],
 practice:{easy:games(0),mid:games(1),hard:games(2)},
 quiz:[
  choice('Цана өмсөхөд даралт яагаад багасах вэ?',['Жин багасна','Тулсан талбай томорно','Элс хатуурна'],1,'Ижил хүч илүү том талбайд хуваарилагдана.'),
  choice('Устай тариурын баруун бүлүүрийн голч зүүнийхээс 2 дахин том. Хүч хэд дахин өсөх вэ?',['2 дахин','4 дахин','8 дахин'],1,'Талбай 2 × 2 = 4 дахин том.'),
  choice('Хүч 4 дахин өсөв. Зүүн бүлүүрийг 8 см дарвал баруун бүлүүр хэр хол явах вэ?',['32 см','4 см','2 см'],2,'Зам 8 ÷ 4 = 2 см.'),
  choice('Тариурт аль нь илүү амархан шахагдах вэ?',['Агаар','Ус','Адилхан'],0,'Агаарын эзлэхүүн амархан багасна.'),
  choice('Домкратын хөшүүргийг өргөхөд юу болох вэ?',['Хоёр хавхлага нээгдэнэ','Зүүн хавхлага нээгдэнэ','Тос сав руу буцна'],1,'Шахуурга савнаас тос соруулна. Баруун хавхлага хаалттай.')
 ],
 summary:['Даралт нь нэгж талбайд ногдох хүч юм.','Голчийг хоёр дахин өсгөхөд талбай дөрөв дахин томорно.','Хүчээр хожсон хэрээрээ замаар алдана.'],
 glossary:[['Даралт','Нэгж талбайд эгц үйлчлэх хүч.'],['Талбай','Гадаргын хэмжээг илэрхийлнэ.'],['Хүч','Биеийг түлхэх, татах үйлчлэл. Ньютоноор хэмжинэ.'],['Гидравлик','Шингэнээр хүч, хөдөлгөөн дамжуулах арга.'],['Бүлүүр','Цилиндр дотор нааш цааш гулсах эд анги.'],['Цилиндр','Бүлүүр гулсдаг хөндий их бие.'],['Хавхлага','Шингэний замыг нээж, хаадаг эд анги.'],['Домкрат','Хүнд ачааг бага багаар өргөх багаж.'],['Паскалийн хууль','Битүү савны шингэнд өгсөн даралт бүх зүгт адил дамжина.']],
 links:[{title:'Хүчийг хэмжих арга',url:'#/f-2-2'},{title:'Соронз ба мотор',url:'#/f-9-2'}]
};
