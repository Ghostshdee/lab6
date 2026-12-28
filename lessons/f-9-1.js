import {THREE as T,h,button,canvasTexture} from './kit.js';
import {V,mesh,box,ball,cyl,tube,std,glow,glassy,put} from './parts.js';
import {workshop} from './workshop.js';

const num=n=>String(+n.toFixed(5)).replace('.',',');
const names=['Гэрлээ асаа','Цуваа юу, зэрэгцээ юү?','Дамжуулах уу?','Аавын хэмжүүр'];
const shelf=['Зай','Утас','Унтраалга','Чийдэн'];
const safety='Гэрийн розеткаар хэзээ ч туршилт хийхгүй. 220 вольт хүний аминд хүрнэ. Туршилтыг зөвхөн хурууны зайгаар (1,5 В), том хүнтэй хамт хий.';
export const samples=['Төмөр хадаас','Зоос','Хөнгөн цагаан цаас','Харандааны бал','Давстай ус','Модон саваа','Хуванцар шугам','Баллуур','Шилэн бөмбөлөг','Хуурай даавуу'];
// Дамжуулдаг, дамжуулдаггүйг холино: эхний тав нь бүгд дамжуулдаг бол таах утгагүй болно
const order=[0,5,3,4,7,1,8,6,2,9];
export const fits=(step,item,slot)=>item===[1,0][step]&&slot===step&&step<2;
export function circuit(n,k,parallel=false,out=false,extra=0) {
 const u=n*1.5,r=parallel?10/(k-Number(out)):out?Infinity:k*10+extra;
 const i=u/r,branch=parallel?u/10:i;
 return {u,r,i,p:Array.from({length:k},(_,j)=>out&&!j?0:branch**2*10)};
}
export function model(s) {
 const {mode,step,done,flip,parallel,out,sample,tested,n,k}=s;
 if(mode===3)return circuit(n,k);
 if(mode===2)return circuit(1,1,false,false,!tested||sample>=5?Infinity:sample>=3?18:0);
 if(mode===1)return circuit(1,2,parallel,out);
 return circuit(step===4?flip*2:step===3?flip:done?1:0,1);
}

// Зайны хоёр туйлын хоорондох энгийн зам бүр нэг салаа.
// Ижил чийдэнгийн эсэргүүцлийг нэгжээр авч, нийтлэг хэсгийг тусад нь тооцно.
const letters='АБВ',list=a=>a.map(i=>letters[i]).join(', ')||'Аль нь ч асахгүй';
export function paths(g,mask=0) {
 const edges=[],walks=[];
 let node=1;
 const edge=(a,b,l)=>edges.push([a,b,l]);
 const start=g.main==null?0:++node;
 if(start)edge(0,start,g.main);
 for(const row of g.rows){
  let a=start;
  for(const j of row.sw){
   const b=++node;
   if((g.closed^mask)&1<<j)edge(a,b);
   a=b;
  }
  row.ids.forEach((l,i)=>{
   const b=i===row.ids.length-1?1:++node;
   edge(a,b,l);a=b;
  });
 }
 function visit(a,seen,ls){
  if(a===1){walks.push(ls);return;}
  for(const [x,y,l] of edges){
   const b=x===a?y:y===a?x:-1;
   if(b>=0&&!seen.includes(b))visit(b,[...seen,b],l==null?ls:[...ls,l]);
  }
 }
 visit(0,[0],[]);
 const currents=Array(g.count).fill(0),weight=walks.map(w=>1/(w.length-Number(!!start)));
 const drop=1/(1+Number(!!start)*weight.reduce((a,b)=>a+b,0));
 walks.forEach((w,i)=>w.forEach(j=>currents[j]+=drop*weight[i]));
 return currents.map(i=>i*i);
}
const presses=['Дарах шаардлагагүй','Зөвхөн 1-р','Зөвхөн 2-р','Хоёуланг нь'];
const indexes=(n,f=i=>i)=>Array.from({length:n},(_,i)=>f(i));
function puzzle(R,type,variant){
 const count=type===1?variant+1:type===2?3:R.int(2,3);
 const pool=indexes(count);
 const take=()=>pool.splice(R.int(0,pool.length-1),1)[0];
 const mixed=count===3&&(type===2?variant===2:R.int(0,2)===0);
 const main=mixed?take():null;
 const branches=mixed?2:type===2?variant+1:R.int(1,count);
 const rows=indexes(branches,()=>({ids:[take()],sw:[]}));
 const pick=()=>rows[R.int(0,rows.length-1)];
 while(pool.length)pick().ids.push(take());
 const switches=type===1?2:R.int(0,2);
 for(let i=0;i<switches;i++)pick().sw.push(i);
 const g={count,main,rows,closed:R.int(0,(1<<switches)-1)};
 if(type===2&&!paths(g).some(Boolean))for(const i of pick().sw)g.closed|=1<<i;
 const target=pick().ids[0];
 const mask=type===1?[0,1,2,3].find(m=>paths(g,m)[target]):0;
 const power=paths(g,mask),peak=Math.max(...power);
 const live=indexes(count).filter(j=>type===2?Math.abs(power[j]-peak)<1e-8:power[j]>0);
 const answer=type===1?presses[mask]:list(live);
 const options=indexes(1<<count,m=>list(indexes(count).filter(i=>m&1<<i))).filter(x=>x!==answer);
 const choices=type===1?presses.slice():[answer,...indexes(3,()=>options.splice(R.int(0,options.length-1),1)[0])];
 const q=['Аль чийдэн асах вэ?',letters[target]+' чийдэнг асаахын тулд аль унтраалгыг дарах вэ? Хамгийн цөөн удаа дарах хувилбарыг олоорой.','Аль чийдэн хамгийн тод асах вэ? Хэд хэдэн чийдэн адил тод асвал бүгдийг нь багтаасан хариуг сонгоорой.'][type];
 const why=type===1?'Унтраалгыг дарахад нээлттэй бол хаагдана, хаалттай бол нээгдэнэ. '+letters[target]+' чийдэнгээр дайрах замыг дагаарай.':
 type===2?(mixed?'Салаалахын өмнөх чийдэнгээр салаануудын нийлбэр гүйдэл гүйнэ.':'Нэг салаанд цуваа чийдэн цөөн байх тусам тус бүр нь тод асна.'):'Зайны хоёр туйлыг холбосон бүтэн зам дээрх чийдэн асна.';
 return {type:'choice',q:'Хэлхээний оньсого · '+q,choices,answer,g,target,diagram:()=>diagram(g,type,target,answer),
  hints:['Зайны нэг туйлаас нөгөө туйл хүртэл хуруугаараа замыг дагаарай.',why],
  solution:[why,'Зөв хариу — '+answer]};
}

function diagram(g,type,target,answer){
 const el=h('div',{class:'wire-graph'}),note=h('div',{'aria-live':'polite'});
 const height=74*g.rows.length+62;
 let tries=0;
 function draw(v){
  const show=v!=null,mask=show&&type===1?presses.indexOf(v):0;
  const p=paths(g,mask),max=Math.max(...p);
  const ink='#bdd9ff',amber='#ffbe52',red='#ff7269';
  let svg='',alt=[];
  function line(x,y,a,b,c=ink){svg+='<path stroke="'+c+'" stroke-width="4" d="M'+x+' '+y+' L'+a+' '+b+'"/>';}
  function tag(x,y,t,c='white'){svg+='<text x="'+x+'" y="'+y+'" font-size="20" font-weight="bold" fill="'+c+'" text-anchor="middle">'+t+'</text>';}
  function bulb(x,y,i){
   const on=show&&p[i],c=on?amber:ink;
   svg+='<circle cx="'+x+'" cy="'+y+'" r="16" stroke="'+c+'" stroke-width="3" fill="#12213f"/>';
   if(on)svg+='<circle cx="'+x+'" cy="'+y+'" r="14" fill="'+amber+'" opacity="'+Math.sqrt(p[i]/max)+'"/>';
   for(const d of [-10,10])line(x-10,y-d,x+10,y+d,on?'#512c1f':c);
   tag(x,y+39,letters[i],c);
  }
  const start=g.main==null?18:81,end=height-33,bottom=34+74*(g.rows.length-1);
  for(const x of [start,322])line(x,34,x,x===81?bottom:end);
  if(start===81){
   line(18,34,81,34);line(18,34,18,end);bulb(49,34,g.main);
   alt.push('Нийтлэг чийдэн '+letters[g.main]);
  }
  g.rows.forEach(({ids,sw},j)=>{
   const y=34+74*j,d=(322-start)/(ids.length+sw.length),c=show&&p[ids[0]]?amber:ink;
   let a=start;
   const desc=[];
   sw.forEach((k,i)=>{
    const x=start+d*(i+.5),on=(g.closed^mask)&1<<k,color=show&&!on?red:c;
    line(a,y,x-17,y,c);line(x-17,y,x+17,y-(on?0:20),color);
    for(const u of [x-17,x+17])svg+='<circle cx="'+u+'" cy="'+y+'" r="5" fill="'+color+'"/>';
    tag(x,y+38,k+1,color);a=x+17;
    desc.push((k+1)+'-р унтраалга '+(on?'хаалттай':'нээлттэй'));
   });
   line(a,y,322,y,c);
   ids.forEach((l,i)=>bulb(start+d*(i+sw.length+.5),y,l));
   alt.push([...desc,'чийдэн '+list(ids)].join(', '));
  });
  line(18,end,160,end);line(180,end,322,end);line(160,end-10,160,end+10);line(180,end-19,180,end+19);
  tag(142,end+22,'−');tag(198,end+22,'+');
  el.innerHTML='<svg role="img" aria-label="'+alt.join('. ')+'" viewBox="0 0 340 '+height+'">'+svg+'</svg>';
  if(show){
   const live=p.flatMap((x,i)=>x?[i]:[]);
   const state=live.length?'Ассан чийдэн — '+list(live)+'.':'Бүх зам тасарсан.';
   const why=type===1?(p[target]?v===answer?letters[target]+' чийдэнгээр дайрсан зам бүтэн байна.':'Зам бүтэн боловч илүү унтраалга дарсан байна.':'Улаанаар тэмдэглэсэн завсрыг олоорой.'):
    type===2?'Чадал нь их байх тусам тод асна. '+p.map((x,i)=>letters[i]+'\u00a0'+num(x*.225)+'\u00a0Вт').join(' · '):'Бүтэн замыг шараар, тасарсан хэсгийг улаанаар тэмдэглэв.';
   const retry=v!==answer&&++tries<3;
   note.textContent=state+' '+why+(retry?type===1?' Анхны зургийг хараад дахин сонгоорой.':' Өөр хариулт сонгоорой.':'');
   el.append(note);
   if(retry&&type===1)el.append(button('Анхны зургийг харах',()=>draw(),'btn ghost'));
  }
 }
 draw();el.reveal=draw;return el;
}
const games=type=>indexes(3,i=>({key:'emh'[type]+(i+1),title:['Асах чийдэн','Унтраалга','Гэрлийн тодрол'][type]+' · '+(i+1),gen:R=>puzzle(R,type,i)}));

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
function lamp(root,x,y,empty,parallel){
 const g=group(root,x,y,.38);
 if(parallel)g.scale.y=.78;
 const brass=metal(0xffac46);
 g.add(box(1.58,.54,.5,std(0x243653),0,0,0),cyl(.64,.74,.18,std(0xfff0d8),0,.18,.12),
  cyl(.44,.49,.26,brass,0,.38,.12));
 if(empty){g.add(cyl(.39,.39,.03,std(0x17152a),0,.52,.12));return;}
 for(let j=0;j<3;j++)g.add(cyl(.41,.44,.091,metal(0xdad3c6),0,.54+j*.098,.12));
 const bulb=ball(.84,glassy(0xc2eaff,.22),0,1.36,.12);
 const glint=ball(.12,glow(0xd7f3ff,{transparent:true,opacity:.8}),-.46,1.72,.72);
 glint.scale.set(.64,2,1);glint.rotation.z=-.62;
 const coil=glow(0x592d1c);
 g.add(bulb,glint,tube(indexes(49,i=>[-.37+i*.0154,1.36+.095*Math.cos(i*Math.PI/4),.16+.076*Math.sin(i*Math.PI/4)]),.042,coil,72,6));
 for(const d of [-1,1])g.add(tube([[d*.18,.72,.12],[d*.25,1,.12],[d*.37,1.45,.16]],.029,metal(0x775438),10));
 const map=canvasTexture(128,128,c=>{
  const grad=c.createRadialGradient(64,64,0,64,64,64);
  for(const [t,color] of [[0,'#fff9d9'],[.25,'#ffdc77bd'],[.53,'#ffb93359'],[1,'#ff9e1900']])grad.addColorStop(t,color);
  c.fillStyle=grad;c.fillRect(0,0,128,128);
 });
 const halo=put(new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false})),0,1.36,1.01);
 const light=put(new T.PointLight(0xffbc52,0,9),0,1.2,1.25);
 g.add(halo,light);
 return t=>{
  light.intensity=8*t;
  halo.material.opacity=Math.min(1,t*.78);
  halo.scale.setScalar(2.6+1.86*t);
  coil.color.set(0x683220).lerp(new T.Color(0xfffbd2),Math.min(1,1.7*t));
  bulb.material.emissive.set(0xffad26).multiplyScalar(t*2.8);
 };
}
function specimen(root,j){
 // Цайвар тавцан: модон саваа, даавуу модон самбартай нийлж алга болохгүй
 root.add(box(1.46,2.34,.09,std(0xf4efe3),-4,-.42,.05));
 const g=group(root,-4,-.42,.48);
 const silver=metal(0xe2eaff);
 if(!j)g.add(cyl(.11,.08,2,silver),cyl(.34,.34,.12,silver,0,.94),cyl(0,.08,.23,silver,0,-1.1).rotateZ(Math.PI));
 if(j===1){
  for(const [r,z] of [[1,0],[.83,.075],[.68,.15]])g.add(cyl(r,r,.14,metal(r===.83?0xab641a:0xffc540),0,0,z).rotateX(Math.PI/2));
  g.add(box(.14,.88,.15,silver,0,0,.23));
 }
 if(j===2)for(let i=0;i<7;i++)g.add(box(.22,2,.05,silver,(i-3)*.17,0,.08).rotateY(i%2?.57:-.57));
 if(j===3||j===5)g.add(cyl(.19,.19,2,std(j===3?0x282733:0xb8743a)));
 if(j===4){
  g.add(box(1.22,2,.5,glassy(0xc4faff,.36)),box(1.1,1.55,.42,std(0x228bc7),0,-.18));
  for(let i=0;i<8;i++)g.add(ball(.046,glow(0xaaeeff),.37*Math.sin(i*5),i*.17-.8,.25));
  for(const d of [-1,1])g.add(box(.16,.73,.12,silver,0,d*.72,.27));
 }
 if(j===6){
  g.add(box(.74,2,.13,std(0xffc635)));
  for(let i=0;i<13;i++)g.add(box(i%3?.18:.33,.027,.05,std(0x40271a),-.24,i*.14-.84,.077));
 }
 if(j===7)g.add(box(.97,2,.32,std(0xff858e)),box(1,1,.36,std(0x184dac),0,-.1));
 if(j===8)g.add(ball(1,glassy(0x9cecff,.52)),ball(.16,glow(0xe9ffff),-.36,.43,.84));
 if(j===9)for(let i=0;i<6;i++)g.add(box(.25,2,.22,std(i%2?0xd0525f:0xf7dfe0),i*.21-.52,0,.05).rotateY(.42));
}
function bench(scene){
 scene.fog=null;
 const wall=std(0x243462,{emissive:0x0a1430});
 scene.add(box(40,30,.25,wall,0,0,-1.3),box(10,7.6,.42,wood(),0,0,-.21));
 const sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow);
 for(const a of [-1,1]){
  const trim=metal(0x594144);
  scene.add(box(10,.13,.09,trim,0,a*3.7,0),box(.13,7.4,.09,trim,a*4.9,0,0));
  for(const b of [-1,1]){
   scene.add(cyl(.14,.14,.08,metal(0xbcc7de),a*4.63,b*3.45,.06).rotateX(Math.PI/2),
    box(.19,.036,.02,std(0x152438),a*4.63,b*3.45,.109).rotateZ(.74));
  }
 }
 const root=group(scene);
 let bulbs=[],tracks=[],lever,dots,key;
 function rebuild(s){
  root.traverse(o=>{
   o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();
   if(o.isInstancedMesh)o.dispose();
  });
  root.clear();bulbs=[];tracks=[];lever=null;
  const build=s.mode===0,test=s.mode===2,parallel=s.mode===1&&s.parallel;
  const gap=test||build&&s.step===0&&!s.done,absent=build&&s.step===1&&!s.done;
  const n=build&&s.step===4?2:s.mode===3?s.n:1;
  const len=[0,3.52,2.99,2.53,2.24][n],b=len*n/2;
  const copper=metal(0xff9b52),black=std(0x141729),red=std(0xef4318);
  root.add(box(b*2+.26,1.38,.18,std(0x212641),0,-2.5,.1));
  if(!absent)for(let i=0;i<n;i++){
   const reverse=build&&(s.step===3&&s.flip<0||s.step===4&&(i===0?s.flip<0:s.flip<=0));
   battery(root,-b+len*(i+.5),len,reverse);
  }
  function post(x,y){
   root.add(cyl(.19,.19,.37,copper,x,y,.29).rotateX(Math.PI/2),box(.21,.055,.03,black,x,y,.48));
  }
  for(const x of [-b,b])post(x,-2.5);
  const top=parallel?1.3:.96;
  function wire(points,mat,ratio=1){
   const pts=points.map(([x,y])=>V(x,y,.34));
   const path=new T.CatmullRomCurve3(pts);
   root.add(mesh(new T.TubeGeometry(path,32,.132,9),mat));
   const length=path.getLength();
   tracks.push({path,length,ratio});
  }
  const bend=Math.max(4,b+.22);
  const left=[[-b,-2.5],[-bend,-2.38],[-4,-1.42]];
  const right=[[4,-1.42],[bend,-2.38],[b,-2.5]];
  if(gap){
   wire(left,black);wire([[-4,.58],[-4,top],[-3.28,top]],black);
   for(const y of [-1.42,.58])post(-4,y);
   if(test&&s.tested)specimen(root,s.sample);
  }else if(parallel){
   wire([...left,[-4,-.83]],black,2);wire([[4,-.83],...right],red,2);
   wire([[-4,-.83],[-4,top-.37],[-3.28,top]],black);
   wire([[3.28,top],[4,top-.37],[4,-.83]],red);
   post(-4,-.83);post(4,-.83);
  }else wire([...left,[-4,top-.46],[-3.28,top]],black);
  if(build){
   wire([[3.28,top],[4,top],[4,.58]],red);wire(right,red);
   for(const y of [-1.42,.58])post(4,y);
   lever=group(root,4,-1.42,.54);
   lever.add(box(.24,2,.14,copper,0,1),box(.51,.71,.26,std(0xff531c),0,1.7));
  }else if(!parallel)wire([[3.28,top],[4,top-.46],...right],red);
  function row(y,xs,edge){
   let x=-edge;
   for(const u of xs){
    wire([[x,y],[u-.7,y]],u<=0?black:red);
    const j=bulbs.length;
    bulbs.push(lamp(root,u,y,s.mode===1&&s.out&&!j,parallel));
    x=u+.7;
   }
   wire([[x,y],[edge,y]],red);
  }
  row(top,parallel?[0]:[[0],[-1.86,1.86],[-2.44,0,2.44]][model(s).p.length-1],3.28);
  if(parallel){
   for(const t of tracks)t.top=t.ratio===1;
   row(-.83,[0],4);
  }
  const density=56/tracks.reduce((m,t)=>m+t.length,0);
  for(const t of tracks)t.count=Math.max(1,Math.round(density*t.length));
  const total=tracks.reduce((m,t)=>m+t.count,0);
  dots=new T.InstancedMesh(new T.SphereGeometry(.088,10,7),glow(0x5ce4ff),total);
  dots.frustumCulled=false;
  root.add(dots);
 }
 const m=new T.Matrix4(),v=V();
 let old=[],from=[],goal=[],elapsed=1,angle=0,turn=1,initial=0;
 return (s,dt,reduced)=>{
  const f=model(s),sw=s.mode===0&&s.step===2&&!s.done;
  const next=[s.mode,s.step,s.step<2&&s.done,s.flip,s.parallel,s.out,s.tested?s.sample:-1,s.n,s.k].join();
  const fresh=next!==key;
  if(fresh){
   const prev=tracks;
   rebuild(s);key=next;initial=angle=sw ? .83 : 0;
   tracks.forEach((track,j)=>track.offset=prev[j]?.offset||0);
  }
  if(goal.join()!==f.p.join()){
   goal=f.p;from=old;elapsed=0;initial=angle;turn=0;
  }
  turn=reduced?1:Math.min(1,turn+dt/.25);
  angle=sw ? .83 : initial*(1-turn*turn);
  if(lever)lever.rotation.z=angle;
  const closing=lever&&!sw&&turn<1&&initial>0;
  elapsed=reduced?1:Math.min(1,elapsed+(closing?0:dt)/.6);
  const t=elapsed*elapsed*(3-2*elapsed);
  old=goal.map((p,j)=>(from[j]||0)*(1-t)+t*Math.sqrt(p/.225));
  bulbs.forEach((light,j)=>light?.(old[j]));
  const heat=Math.max(...old);
  if(sun){sun.color.set(0x84b7ff).lerp(new T.Color(0xffd299),Math.min(1,heat));sun.intensity=1.55+heat*.8;}
  wall.emissive.set(0x071129).lerp(new T.Color(0xb45c20),Math.min(1,heat*.8));
  const parallel=s.mode===1&&s.parallel;
  if(!fresh&&(reduced||!f.i||closing))return;
  let index=0;
  for(const track of tracks){
   const {path,count,length,ratio,top}=track;
   const current=parallel&&ratio===1?(s.out&&top?0:.15):f.i;
   if(!reduced)track.offset=(track.offset+dt*current*6/length+1)%1;
   for(let j=0;j<count;j++){
    path.getPointAt((j/count+track.offset)%1,v);
    dots.setMatrixAt(index++,m.makeTranslation(v.x,v.y,v.z+.145));
   }
  }
  dots.instanceMatrix.needsUpdate=true;
 };
}
function gauge(i){
 const wrap=h('div',{class:'wire-meter'});
 let ticks='';
 for(let j=0;j<=12;j++){
  const a=(j-6)*.21;
  const x=r=>120+r*Math.sin(a),y=r=>100-r*Math.cos(a);
  ticks+='<path d="M'+x(61)+' '+y(61)+' L'+x(j%2?65:71)+' '+y(j%2?65:71)+'" stroke="#a4ccff" stroke-width="2"/>';
  if(!(j%2))ticks+='<text x="'+x(86)+'" y="'+(y(86)+5)+'" text-anchor="middle" font-size="14" fill="white">'+num(j/20)+'</text>';
 }
 wrap.innerHTML='<svg viewBox="0 0 240 112" role="img" aria-label="Амперметр '+num(i)+' ампер">'+ticks+
 '<path stroke="#ff9143" stroke-width="4" stroke-linecap="round" d="M120 100V44" transform="rotate('+((i/.3-1)*72)+' 120 100)"/><circle cx="120" cy="100" r="6" fill="#ffcb63"/></svg>';
 return wrap;
}
function mount(ctx){
 const {panel,completeLab}=ctx;
 return workshop([{ask:'',label:''}],({stage,scene,overlay,camera,reduced,sfx})=>{
  const wrap=stage.parentElement,paint=bench(scene);
  wrap.classList.add('wire-view');
  overlay.replaceChildren();
  overlay.setAttribute('aria-live','off');
  const cards=h('div',{class:'identity-cards wire-cards'}),progress=h('span'),live=h('div',{class:'wire-live',role:'status'});
  wrap.before(h('div',{class:'identity-pick'},h('h3',null,'Туршилт',progress),cards,live));
  panel.classList.add('wire-panel');
  const s={mode:0,step:0,done:false,flip:0,parallel:false,out:false,sample:0,tested:false,n:1,k:1};
  const tested=new Set(),pairs=new Set(),passed=new Set();
  const save='lab-f-9-1-done';
  try{for(const j of JSON.parse(localStorage.getItem(save)||'[]'))if(names[j])passed.add(j);}catch{}
  let demo=true,time=0,item=-1,guess=null,msg='',w,height,zoom,earned=false,dirty=true;
  const targets=[];
  const pick=names.map((name,j)=>{
   const b=button(name,()=>choose(j),'identity-card');
   b.append(h('b',{'aria-hidden':'true'}));cards.append(b);return b;
  });
  const row=(...kids)=>h('div',{class:'wire-row'},...kids);
  const btn=(name,cls,fn,on=false)=>button(name,()=>{demo=false;msg='';fn();render();},'btn '+(on?'primary ':'ghost ')+cls);
  const opt=(name,cls,fn,on)=>{
   const b=btn(name,cls,fn,on);b.setAttribute('aria-pressed',String(on));return b;
  };
  function choose(j){
   demo=false;msg='';guess=null;item=-1;
   Object.assign(s,{mode:j,step:0,done:false,flip:0,tested:false,out:false,parallel:false});
   sfx.switch();render();
  }
  function passedMode(){
   passed.add(s.mode);
   try{localStorage.setItem(save,JSON.stringify([...passed]));}catch{}
   if(passed.size===4&&!earned){earned=true;completeLab();}
  }
  function success(t){sfx.ok();msg='✓ '+t;}
  function retry(t){sfx.bad();msg=t;}
  function advance(){
   s.step=(s.step+1)%5;s.done=false;s.flip=s.step===3?-1:0;item=-1;
  }
  function place(){
   if(item<0)return retry('Эхлээд тавиураас эд ангиа сонгоорой.');
   if(!fits(s.step,item,s.step)){
    const clue=s.step?'Доод суурьт хоёр туйлтай зай хэрэгтэй. «Зай» товчийг дараарай.':'Зүүн талын хоёр үзүүр салангид байна. «Утас» товчийг дараарай.';
    return retry(item===1?'Зайны оронд утас тавьбал тэжээлгүй болно. «Зай» товчийг дараарай.':clue);
   }
   s.done=true;
   success(s.step?reduced?'Зайгаа тавимагц гэрэл аслаа.':'Зайгаа тавихад цэнхэр цэгүүд яаж хөдөлсөн бэ?':'Гэрэл аслаа! Цэнхэр цэгүүд электронуудыг дүрсэлнэ.');
  }
  function action(x,y,label,fn,alt=label){
   const hot=btn(label,'wire-hot',fn);
   hot.setAttribute('aria-label',alt);
   hot.at=V(x,y,.54);targets.push(hot);overlay.append(hot);
  }
  function build(ask){
   const step=s.step;
   ask.textContent=(step+1)+'/5 · '+(s.done?['Утсаа залгалаа.','Зайгаа суулгалаа.','Унтраалга хаагдлаа.','Чиглэл өөрчлөгдлөө.','Хоёр зай одоо нэг зүгт харж байна.'][step]:
    ['Тавиураас эд анги сонгоод зүүн талын «＋» суурийг товшоорой.','Тавиураас эд анги сонгоод доод «＋» суурийг товшоорой.',reduced?'Унтраалгыг хаагаарай. Гэрэл асах уу?':'Унтраалгыг хаагаарай. Бүх цэг зэрэг хөдлөх үү?','Зай урвуу байхад ч чийдэн асаж байна. Зайг эргүүлээд электронуудын чиглэлийг ажиглаарай.','Хоёр зайны нэмэх туйл өөд өөдөөсөө харжээ. Аль нэг зайг эргүүлээрэй.'][step]);
   if(s.done){
    if(step===4)panel.append(button(names[1],()=>choose(1),'btn primary wire-compare'));
    panel.append(btn(step===4?'Дахин угсрах':'Цааш →','math-next',advance,step!==4));
   }else if(step<2){
    const parts=shelf.map((name,j)=>opt(name,'wire-part',()=>{item=j;msg='Самбарын «＋» суурийг товшоорой.';},item===j));
    panel.append(row(...parts.slice(0,2)),row(...parts.slice(2)));
    action(step?0:-4,step?-2.5:-.42,'＋',place,'Хоосон суурь');
   }else if(step===2){
    const close=()=>{s.done=true;success('Хоёр үзүүр нийлмэгц гэрэл аслаа.');};
    action(1.26,-.65,'Хаах',close);
    panel.append(btn('Унтраалгыг хаах','wire-close',close,true));
   }else{
    const flip=direction=>{
     s.flip=direction;s.done=true;
     if(step===4)passedMode();
     success(step===3?'Электронууд эсрэг зүгт хөдөллөө. Гэрлийн тодрол өөрчлөгдсөнгүй.':'Хүчдэл 3 В болов. Нэг зайтай үеийнхээс чадал дөрөв дахин их боллоо.');
    };
    const right=step===3?'Зайг эргүүлэх':'Баруун зайг эргүүлэх',left='Зүүн зайг эргүүлэх';
    if(step===4)action(-1.5,-.69,'↻',()=>flip(-1),left);
    action(step===3?0:1.5,-.69,'↻',()=>flip(1),right);
    const turn=btn(right,'wire-turn',()=>flip(1),true);
    panel.append(step===4?row(btn(left,'wire-left',()=>flip(-1),true),turn):turn);
   }
  }
  function predict(labels,ask,act){
   panel.append(row(...labels.map((label,j)=>opt(label,'wire-guess',()=>{guess=j;},guess===j))));
   if(guess!=null)panel.append(btn(ask,'wire-test',act,true));
  }
  function compare(ask){
   panel.append(row(...['Цуваа','Зэрэгцээ'].map((t,j)=>opt(t,'wire-type',()=>{
    s.parallel=!!j;s.out=false;guess=null;
   },s.parallel===!!j))));
   const who=s.parallel?'Дээд':'Зүүн';
   ask.textContent=(s.parallel?'Зэрэгцээ':'Цуваа')+' · '+(s.out?'Нөгөө чийдэнг ажиглаарай.':who+' чийдэнг авбал нөгөө нь яах бол? Таагаад «Мушгиж авах» товчийг дараарай.');
   if(s.out)panel.append(btn('Буцааж хийх','wire-back',()=>{s.out=false;guess=null;},true));
   else predict(['Унтарна','Ассан хэвээр'],'Мушгиж авах',()=>{
    s.out=true;pairs.add(s.parallel);
    const hint=s.parallel?'Нөгөө чийдэн өөрийн гэсэн замтай.':'Хоёул нэг замтай учраас хамт унтарлаа.';
    const next=pairs.size===2?' «Дамжуулах уу?» картыг сонгоорой.':s.parallel?' «Цуваа» товчийг дараарай.':' «Зэрэгцээ» товчийг дараарай.';
    if(!!guess===s.parallel)success(hint+next);else retry(hint+next);
    if(pairs.size===2)passedMode();
   });
  }
  function conduct(ask){
   const j=s.sample;
   ask.textContent=samples[j]+' · '+(s.tested?'Туршсан зүйл '+tested.size+'/10':'Цахилгаан дамжуулах болов уу? Таагаад «Турших» товчийг дараарай.');
   if(s.tested)panel.append(btn('Дараагийн зүйл →','wire-more',()=>{
    s.sample=order[(order.indexOf(j)+1)%10];guess=null;s.tested=false;
   },true));
   else predict(['Дамжуулна','Дамжуулахгүй'],'Турших',()=>{
    s.tested=true;tested.add(j);
    const explanation=j<3?'Металлаар гүйдэл гүйж, гэрэл аслаа.':j===3?'Дамжуулдаг ч эсэргүүцэл их тул бүдэг аслаа.':j===4?'Дамжуулдаг ч гүйдэл нь маш бага. Жинхэнэ туршилтад чийдэн бараг асахгүй, энд дүрсэлж үзүүлэв.':'Энэ туршилтад гүйдэл бараг гүйсэнгүй.';
    const next=tested.size===10?' «Аавын хэмжүүр» картыг сонгоорой.':' «Дараагийн зүйл» товчийг дараарай.';
    if(!!guess===(j>=5))success(explanation+next);else retry(explanation+next);
    if(tested.size===10)passedMode();
   });
   const items=order.map(i=>opt((tested.has(i)?i<5?'✓ ':'✗ ':'')+samples[i],'wire-sample',()=>{
    s.sample=i;s.tested=false;guess=null;
   },j===i));
   panel.append(h('div',{class:'wire-grid'},...items));
  }
  function meter(ask,f){
   ask.textContent='Дээд эгнээнээс 2 зай, доод эгнээнээс 1 чийдэн сонгоод заалтыг шалгаарай.';
   panel.append(gauge(f.i));
   for(const [key,size,unit] of [['n',4,'зай'],['k',3,'чийдэн']]){
    panel.append(row(...indexes(size,i=>opt((i+1)+' '+unit,'wire-'+key,()=>{s[key]=i+1;},s[key]===i+1))));
   }
   panel.append(btn('Заалтыг шалгах','wire-read',()=>{
    if(s.n===2&&s.k===1){success('3 В / 10 Ом = 0,3 А. Одоо чийдэн нэмээд зүүг ажиглаарай.');passedMode();}
    else retry(s.n!==2?'Нэг зай 1,5 В. 3 В болгохын тулд «2 зай» товчийг дараарай.':'Нийт эсэргүүцэл 10 Ом байх ёстой. «1 чийдэн» товчийг дараарай.');
   },true));
  }
  function render(){
   const act=document.activeElement,inside=act&&(panel.contains?.(act)||overlay.contains?.(act));
   const cls=inside&&act.className.split(' ').find(c=>/^(wire|math)-/.test(c));
   const nth=cls?[...panel.querySelectorAll('.'+cls)].indexOf(act):-1;
   dirty=true;targets.length=0;overlay.replaceChildren();
   pick.forEach((b,j)=>{
    b.setAttribute('aria-pressed',String(j===s.mode));
    b.lastChild.textContent=passed.has(j)?'✓':'';
   });
   progress.textContent='Дуусгасан '+passed.size+'/4';
   live.textContent=msg;
   const ask=h('strong',{class:'wire-ask'}),f=model(s);
   const read=s.mode===1?(s.parallel?'Дээд ':'Зүүн ')+num(f.p[0])+' Вт · '+(s.parallel?'Доод ':'Баруун ')+num(f.p[1])+' Вт':
    s.mode===3?'I = U / R = '+num(f.u)+' В / '+f.r+' Ом = '+num(f.i)+' А':'';
   panel.replaceChildren(ask);
   if(read)panel.append(h('div',{class:'wire-value'},read));
   if(demo){
    ask.textContent=reduced?'Гэрэл асаж байна. Зайны нэг туйлаас нөгөө туйл хүртэл замыг нь дагаарай.':'Цэнхэр цэгүүдийг ажиглаарай. Чийдэнгийн хоёр талд хурд нь ижил үү?';
    panel.append(btn('Угсарч эхлэх','wire-start',()=>{},true));
   }else [build,compare,conduct,meter][s.mode](ask,f);
   if(reduced&&s.mode===0&&s.step===3)panel.append(h('div',{class:'wire-value'},'Дээд утсан дахь электронууд '+(s.flip<0?'← зүүн тийш':'→ баруун тийш')));
   if(msg){
    const note=h('div',{class:'identity-note'},msg);
    if(s.mode===2)panel.lastChild.before(note);else panel.append(note);
   }
   panel.append(h('small',null,'Од авахын тулд таван шатыг давж, хоёр холболтыг харьцуулж, арван зүйл туршаад, хэмжүүрийн заалтыг шалгаарай.'));
   stage.setAttribute('aria-label',names[s.mode]+'. '+ask.textContent+' '+read);
   // Самбар шинээр зурагдахад гараар (Tab) явж байсан хүн байраа алдахгүй
   if(inside)(nth>=0&&panel.querySelectorAll('.'+cls)[nth]||panel.querySelector('.primary')||panel.querySelector('button'))?.focus({preventScroll:true});
  }
  return {
   start:render,touch(){},
   tick(dt){
    if(demo&&!reduced){
     time+=dt;
     if(time>2.25){demo=false;render();}
    }
    if(dirty||w!==stage.clientWidth||height!==stage.clientHeight||zoom!==camera.zoom){
     w=stage.clientWidth;height=stage.clientHeight;
     if(w&&height){
      fit(camera,w,height);zoom=camera.zoom;
      for(const hot of targets){
       const p=hot.at.clone().project(camera);
       hot.style.left=(1+p.x)*w/2+'px';hot.style.top=(1-p.y)*height/2+'px';
      }
      dirty=false;
     }
    }
    paint(demo?{...s,done:reduced||time>.38}:s,dt,reduced);
   }
  };
 })(ctx);
}
const choice=(q,choices,i,explain)=>({type:'choice',q,choices,answer:choices[i],explain});
export default {
 id:'f-9-1',title:'Цахилгаан хэлхээ: гэрлээ асаа',chapter:'Нэмэлт лаб',
 intro:'Үүнийг чи дээд ангидаа үзнэ. Гэхдээ одооноос туршиж болно! Өрөө харанхуй байна. Аавын багажнаас юу сонговол гэрэл асах бол?',
 goals:['Чийдэн асааж, электронуудын хөдөлгөөнийг ажиглах','Хоёр янзаар холбож, үр дүнг харьцуулах','Материал туршиж, гүйдлийн хүчийг хэмжих'],
 lab:{mount,controls:'Картаа сонгоод туршаарай',hint:'⚠ **'+safety+'**',alt:'Модон самбар дээрх зай, утас, унтраалга, чийдэн.'},
 concepts:[
  {icon:'💡',title:'Хаана тасрав?',text:'Зайны нэг туйлаас чийдэнгээр дайраад нөгөө туйлд хүрэх зам бүтэн бол гэрэл асна. Унтраалгыг нээхэд энэ зам тасарна.'},
  {icon:'🔵',title:'Электрон дуусах уу?',text:'Металл утсанд электронууд зайны хасах туйлаас нэмэх туйл руу хөдөлнө. Харин гүйдлийн чиглэлийг нэмэхээс хасах руу гэж тооцохоор тохиролцсон. Чийдэнгийн өмнө ба хойно ижил хугацаанд ижил тооны электрон өнгөрнө. Чийдэн цахилгаан энергийг гэрэл, дулаан болгон хувиргана.'},
  {icon:'🔗',title:'Нэг зам уу, хоёр зам уу?',text:'Цуваа холболтод нэг чийдэнг авбал нөгөө нь ч унтарна. Зэрэгцээ холболтод нөгөө салааны зам бүтэн үлдэнэ.'},
  {icon:'🪙',title:'Зоос ба баллуур',text:'Зоосоор гүйдэл амархан гүйнэ. Баллуур гүйдэл бараг дамжуулдаггүй. Харандааны бал дахь бал чулуу металл биш ч цахилгаан дамжуулдаг.'},
  {icon:'🔋',title:'Зүү юу заадаг вэ?',text:'Амперметр гүйдлийн хүчийг ампераар хэмжинэ. Хүчдэлийг эсэргүүцэлд хуваавал гүйдлийн хүч гарна. **I = U / R**.'},
  {icon:'✨',title:'Гэрлийн тодрол',text:'Ижил чийдэнгийн чадал ихсэх тусам гэрэл тодорно. **P = I²R** тул гүйдлийн хүч хоёр дахин багасвал чадал дөрөв дахин багасна.'}
 ],
 facts:[
  {label:'Тооцооны загвар',text:'Нэг зай 1,5 В. Чийдэн бүрийн эсэргүүцлийг 10 Ом гэж тогтмол авлаа. Зайны дотоод эсэргүүцлийг тооцоогүй. Цэнхэр цэгүүдийн хурд гүйдлийн хүчийг харуулна.',note:'Давстай усанд ионууд цэнэг зөөдөг. Гүйдэл нь маш бага тул жинхэнэ чийдэн давстай усаар ихэвчлэн асахгүй. Дамжуулдгийг нь харуулах гэж энд бүдэг гэрлээр үзүүлэв. Бал чулуугаар туршихад гэрэл хэр бүдэг байх нь балны урт, зузаанаас хамаарна.'},
  {label:'Нэг зай хэр удаан хүрэлцэх вэ?',text:'Хоёр ижил чийдэнг зэрэгцээ холбоход тус бүр нь дангаараа асдагтай адил тод асна. Нийт гүйдлийн хүч хоёр дахин их тул энэ загварт зай хоёр дахин хурдан дуусна.'},
  {label:'Гэртээ хий',text:safety+' Зайны хоёр туйлыг утсаар шууд бүү холбоорой: богино холболт үүсэж, зай хална. Гар утасны литийн батарей бүү хэрэглээрэй. Нэг хурууны зай, 1,5 В-ын жижиг улайсдаг чийдэн, хоёр утас бэлдээрэй. Нэг утсаар зайны нэг туйлыг чийдэнгийн ёроолын товгортой холбоорой. Нөгөө утсаар үлдсэн туйлыг чийдэнгийн хажуугийн төмөр эрээстэй холбоод, гэрэл асмагц салгаарай.',note:'Хоёр зайны ижил туйлыг өөд өөдөөс нь харуулах туршилтыг зөвхөн дэлгэц дээр хийгээрэй.'}
 ],
 examples:[
  {title:'Хоёр зай, нэг чийдэн',steps:['Нэг чигт цуваа холбосон хоёр зайны хүчдэл 1,5 В + 1,5 В = 3 В.','Гүйдлийн хүч 3 В / 10 Ом = **0,3 А**.']},
  {title:'Нэг зай, хоёр чийдэн',steps:['Дан чийдэнгээр 0,15 А гүйдэл гүйнэ. Чадал нь 0,15² × 10 = 0,225 Вт.','Цуваа холбовол 1,5 В / 20 Ом = 0,075 А. Тус бүрийн чадал 0,075² × 10 = **0,05625 Вт**.','Зэрэгцээ холбовол чийдэн бүрд 1,5 В хүчдэл ногдоно. Тус бүрийн чадал **0,225 Вт**.']}
 ],
 practice:{easy:games(0),mid:games(1),hard:games(2)},
 quiz:[
  choice('Унтраалгыг нээж ганц замыг таслав. Цэгүүд яах вэ?',['Бүгд зогсоно','Зөвхөн чийдэнгийн ард зогсоно','Улам хурдсана'],0,'Хэлхээ тасрахад утас дагуух электронуудын нэг чигт урсах хөдөлгөөн зогсоно.'),
  choice('Чийдэнгийн өмнө ба хойно нэг секундэд өнгөрөх электроны тоог харьцуулаарай.',['Өмнө нь олон','Хойно нь олон','Ижил'],2,'Чийдэнгээр өнгөрөхдөө электронууд дуусдаггүй.'),
  choice('Нэг чийдэнг авахад нөгөө нь ассан хэвээр үлдэв. Яаж холбосон бэ?',['Цуваа','Зэрэгцээ','Огт холбоогүй'],1,'Зэрэгцээ холбосон чийдэн бүр өөрийн замтай.'),
  choice('Аль нь цахилгаан дамжуулах вэ?',['Хуурай даавуу','Хуванцар шугам','Харандааны бал'],2,'Бал чулуугаар гүйдэл гүйнэ.'),
  choice('3 В хүчдэлтэй хэлхээний нийт эсэргүүцэл 10 Ом бол гүйдлийн хүч хэд вэ?',['30 А','0,3 А','3 А'],1,'3 В / 10 Ом = 0,3 А.')
 ],
 summary:['Зайтай хэлхээний зам бүтэн бол гүйдэл гүйнэ.','Чийдэнгээр өнгөрөхөд электрон цөөрөхгүй.','Цуваа холболт нэг замтай. Зэрэгцээ холболт салаа замтай.'],
 glossary:[['Хэлхээ','Цахилгаан гүйдэл гүйхээр холбосон эд ангиуд.'],['Гүйдэл','Цэнэгтэй бөөмсийн чиглэсэн хөдөлгөөн.'],['Хүчдэл','Нэгж цэнэгт ногдох энергийн зөрүү. Вольтоор хэмжинэ.'],['Эсэргүүцэл','Гүйдэл гүйхэд хэр зэрэг саад учруулахыг харуулах хэмжигдэхүүн. Омоор хэмжинэ.'],['Дамжуулагч','Цахилгаан сайн дамжуулдаг материал.'],['Тусгаарлагч','Цахилгаан бараг дамжуулдаггүй материал.'],['Цуваа','Эд ангийг нэг замд дараалуулж холбох арга.'],['Зэрэгцээ','Эд анги бүрийг ижил хоёр цэгийн хооронд тусдаа салаагаар холбох арга.']],
 links:[{title:'Энергийн хэлбэр ба хувирал',url:'#/f-1-2'},{title:'Металл, металл биш шинжтэй материал',url:'#/h-2-2'}]
};
