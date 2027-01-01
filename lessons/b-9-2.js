import {THREE as T,h,button} from './kit.js';
import {V,mesh,ball,tube,glow,std,glassy,curve,put,puffs} from './parts.js';
import {sculpt,ell,smin,smax} from './sculpt.js';
import {workshop} from './workshop.js';

const {PI:pi,abs,min,max,round,cos,sin,log10}=Math,rad=pi/180;
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const num=(x,d=2)=>x.toFixed(d).replace('.',',');
const big=x=>String(x).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const names=['Дууг дага','Нам уу, өндөр үү?','Дуу хаанаас ирэв?','Чихээ хамгаал'];
export const parts=[
 ['Чихний дэлбэн','Дууны долгионыг тосож цуглуулна.','Чихний аль хэсэг дууг тосож цуглуулдаг вэ?'],
 ['Чихний суваг','Дууг дэлбэнгээс хэнгэргийн хальсанд хүргэнэ.','Дэлбэнгээс хэнгэргийн хальс хүртэл дуу хаагуур явдаг вэ?'],
 ['Хэнгэргийн хальс','Агаарын чичиргээг даган чичирч, алхыг хөдөлгөнө.','Чихний сувгийн төгсгөлд юу чичирч алхыг хөдөлгөдөг вэ?'],
 ['Гурван яс','Алх, дөш, дөрөө хөшүүрэг шиг ажиллаж, даралтыг өсгөнө.','Дунд чихэнд юу хөшүүрэг шиг ажилладаг вэ?'],
 ['Дун','Шингэн нь долгиолоход сормууслаг эсүүд цахилгаан дохио үүсгэнэ.','Чихний аль хэсэгт сормууслаг эсүүд дууг дохио болгодог вэ?'],
 ['Хагас дугуй суваг','Толгойн эргэлтийг мэдэрч, тэнцвэрээ олоход тусална.','Дотор чихний аль хэсэг толгойн эргэлтийг мэдэрдэг вэ?'],
 ['Сонсголын мэдрэл','Дунгаас тархи руу цахилгаан дохио дамжуулна.','Дунгаас тархи руу дохиог юу хүргэдэг вэ?']
];
export const animals=[
 ['Хүн',20,20000],['Нохой',67,45000],['Муур',55,79000],['Хулгана',1000,70000],
 ['Сарьсан багваахай',1000,200000],['Заан',16,12000],['Далайн гахай',150,160000]
];
export const hears=(i,f)=>animals[i][1]<=f&&f<=animals[i][2];
export const freq=x=>165.4*(10**(2.1*x)-.88);
export const place=f=>log10(f/165.4+.88)/2.1;
export const lit=f=>hears(0,f)?place(f):null;
export const hz=t=>min(200000,10**(1+t/100));
export const found=(n,f)=>hears([1,5,6][n],f)&&!hears(n===2?2:0,f);
export const angles=list(24,i=>15*i-165).filter(a=>abs(a)!==90);
export const delay=(a,turn=0)=>200*sin((a-turn)*rad)/340;
export const right=(a,b)=>abs((a-b+540)%360-180)<=15;
export const hours=L=>8*2**((85-L)/3);
export function exposure(i,level,step,muffs){
 const L=i?(i===1?106-20*muffs:103)-step*6:level;
 const time=hours(L);
 return {L,time,ok:time>=(i===2?2:1)};
}

// Хөдөлгөөнөөс хамаарахгүйгээр зүсэлтийн хүрээг дэлгэцэд буулгана.
function fit(camera,root,w,H){
 camera.clearViewOffset();camera.aspect=w/H;camera.zoom=1;
 camera.updateProjectionMatrix();camera.updateMatrixWorld();root.updateMatrixWorld(true);
 const b=new T.Box3(),p=V(),m=new T.Matrix4();
 root.traverse(o=>{
  if(!o.isMesh)return;
  m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);
  const a=o.geometry.attributes.position;
  for(let j=0;j<a.count;j++)b.expandByPoint(p.fromBufferAttribute(a,j).applyMatrix4(m));
 });
 const size=b.getSize(p),k=min(1.76/size.x,1.64/size.y),c=b.getCenter(p);
 camera.zoom=k;camera.setViewOffset(w,H,c.x*k*w/2,-c.y*k*H/2-12,w,H);
}
export function ear(scene,camera){
 scene.fog=null;
 const root=new T.Group(),model=new T.Group(),light=new T.Group();
 root.rotation.x=-Math.atan(.25);root.add(model,light);scene.add(root);
 const group=(g,...a)=>{const o=put(new T.Group(),...a);g.add(o);return o;};
 const groups=parts.map(()=>group(model)),[outer,canal,drum,bones,shell,loops,nerve]=groups;
 const pinna=group(outer,-3.06);
 const skin=sculpt((x,y,z)=>{
  x+=.13*y;
  let f=ell(x,y,z,0,.23,0,1.07,1.65,.51);
  f=smin(f,ell(x,y,z,.03,-1.32,.03,.64,.66,.46),.28);
  f=smax(f,-ell(x,y,z,0,.31,.52,.82,1.28,.41),.14);
  f=smax(f,-ell(x,y,z,.28,-.26,.32,.5,.61,.54),.12);
  return smin(f,ell(x,y,z,.75,-.06,.33,.22,.32,.2),.13);
 },[-1.42,-2.12,-.65],[1.4,2.04,.71],.06,(p,n,c)=>{
  c.set(0xffb182).lerp(new T.Color(0xa73e39),max(0,.7-p.z*1.7)*max(0,n.z));
 });
 pinna.add(mesh(skin,std(0xffffff,{vertexColors:true})));
 const fold=(pts,r)=>{const m=std(0xffb187);pinna.add(tube(pts,r,m),ball(r,m,...pts[0]),ball(r,m,...pts.at(-1)));};
 fold([[.45,.48,.34],[.71,.74,.31],[.54,1.35,.31],[-.11,1.7,.3],[-.85,1.47,.29],[-1.06,.67,.33],[-.89,-.36,.29],[-.54,-1.04,.25],[-.3,-1.3,.14]],.163);
 fold([[-.64,1.2,.15],[-.54,1.04,.26],[-.33,.52,.32],[-.48,-.14,.37],[-.28,-.79,.38],[.16,-.92,.36]],.116);
 fold([[-.36,.34,.29],[-.02,.62,.28],[.33,.65,.28]],.092);
 pinna.add(ball(.22,std(0x803745),.34,-.31,-.16));
 // Сувгийн урд ханыг авч, дотор талын өнгө, зүссэн ирмэгийг үлдээнэ.
 for(const [r,c] of [[.545,0xe98162],[.425,0xc15856]]){
  const geo=new T.CylinderGeometry(r*.87,r,1.68,36,1,true,pi/2,pi);
  canal.add(mesh(geo,std(c,{side:T.DoubleSide}),-1.68,-.29,.16).rotateZ(-pi/2));
 }
 for(const d of [-1,1])canal.add(tube([[-2.52,-.29+d*.483,.16],[-.84,-.29+d*.42,.16]],.067,std(0xffb391)));
 const film=group(drum,-.84,-.29,.17);
 film.rotation.y=-1.04;
 const pearl=ball(.51,glassy(0xcceaff,.71),0,0,0);pearl.scale.z=.14;
 film.add(pearl,mesh(new T.TorusGeometry(.5,.052,10,44),std(0xffe8cf)));
 for(let i=0;i<12;i++)film.add(tube([[0,0,.075],[.47*cos(i*pi/6),.47*sin(i*pi/6),.03]],.008,glow(0xf2fff9),2,4));
 const ivory=std(0xffedc0,{roughness:.27}),hammer=group(bones,-.36,.55,.22),anvil=group(bones,.02,.56,.19),stirrup=group(bones,.42,0,.18);
 hammer.add(ball(.205,ivory),tube([[0,0,0],[-.24,-.38,.08],[-.39,-.94,.1]],.085,ivory),ball(.085,ivory,-.39,-.94,.1));
 anvil.add(ball(.2,ivory),tube([[.38,.1,0],[0,0,0],[.23,-.51,0],[.4,-.56,0]],.094,ivory),ball(.094,ivory,.38,.1,0),ball(.094,ivory,.4,-.56,0));
 for(const d of [-1,1])stirrup.add(tube([[0,0,0],[.23,d*.16,0],[.43,d*.18,0]],.047,ivory));
 const foot=ball(.22,ivory,.45);foot.scale.set(.27,1,.65);stirrup.add(foot);
 const lake=std(0x58d9ce,{roughness:.25,emissive:0x063c53});
 for(let j=0;j<3;j++){
  loops.add(tube(list(26,i=>{
   const a=2*pi*i/25,u=1-cos(a);
   return [1.13+.51*sin(a)+[.06,.53,.44][j]*u,.16+[.92,.76,.24][j]*u,-.2+.4*sin(a+j)];
  }),.093,lake,52));
 }
 loops.add(ball(.32,lake,1.14,.11,-.15));
 const spiral=list(121,i=>{
  const a=pi-.36+i*pi/24,r=1.11-i*.0085;
  return [1.99+r*cos(a),-.54+r*sin(a),.14+i*.003];
 });
 shell.add(tube(spiral,.197,glassy(0x82ebff,.42),200),tube(spiral,.155,std(0x178ac8,{emissive:0x005b93}),200));
 shell.add(tube(spiral.map(([x,y,z])=>[x,y+.068,z+.14]),.022,glow(0x96fff6),200,6));
 const cord=[[2,-.54,.3],[2.62,-.42,-.24],[3.36,-.13,-.12],[4.06,-.25,.03]];
 nerve.add(tube(cord,.21,std(0xe99124)));
 for(let j=0;j<6;j++)nerve.add(tube(cord.map(([x,y,z])=>[x,y+.18*sin(j*pi/3),z+.18*cos(j*pi/3)]),.061,std(j%2?0xffbc22:0xffe26e)));
 groups.forEach((g,i)=>g.traverse(o=>{o.userData.part=i;}));
 const waves=list(3,()=>{
  const o=mesh(new T.TorusGeometry(1,.054,8,32,2.5).rotateZ(-1.25),glow(0x70dfff));
  light.add(o);return o;
 });
 const path=[curve([[-4.08,.05,.6],[-2.62,-.28,.56],[-.86,-.29,.35]]),
  curve([[-.78,-.37,.43],[-.36,.55,.45],[.02,.56,.45],[.4,0,.32],[.93,0,.31]]),curve(spiral),curve(cord)];
 const lamps=puffs(8,0xffffff);
 const sparks=lamps.map(l=>{
  const o=mesh(new T.SphereGeometry(1,10,8),glow(0xffffff,{depthTest:false,transparent:true}));
  o.renderOrder=15;l.renderOrder=14;l.material.depthTest=false;light.add(l,o);return o;
 });
 const ray=new T.Raycaster(),mint=new T.Color(0x62ffc3);
 let key,zoom,active;
 function animate(t,loud,still){
  const amp=loud?1:.57,j=phase(t),v=still?0:amp*sin(t*39);
  light.visible=t>=0;
  film.position.x=-.84+(j===2?v*.11:0);
  hammer.rotation.z=j===3?v*.21:0;anvil.rotation.z=-hammer.rotation.z*.8;
  stirrup.position.x=.42+hammer.rotation.z*.35;
  if(t<0)return;
  const k=max(0,j-2),u=still?([.29,.72,1,.55,.6,.72][j]):j===2?1:(t-[0,2,3,4.24][k])/[1.42,1,1.24,.76][k];
  sparks.forEach((o,i)=>{
   const p=u-i*.022,l=lamps[i];
   o.visible=l.visible=p>=0&&p<=1;
   if(!o.visible)return;
   path[k].getPointAt(p,o.position);
   if(k===3)o.position.y+=.08*sin(30*p);
   const r=(1-i*.104)*amp*(k===2?.112:.15);
   l.position.copy(o.position);l.scale.setScalar(r*6);o.scale.setScalar(r);
   l.material.color.set([0x159aff,0xffac09,0x02ffda,0xff8700][k]);
   o.material.color.set(i?l.material.color:0xffffff);
  });
  waves.forEach((o,i)=>{
   const p=u-i*.09;o.visible=j<2&&p>=0&&p<1;
   if(o.visible){
    path[0].getPointAt(p,o.position);
    const r=amp*(.33+max(0,.45-p)*2.6);
    o.scale.set(.36,r,1);o.position.x-=.33;o.position.z+=.16;
   }
  });
 }
 return {root,model,light,animate,
  draw(w,H,a,gap,id){
   if(active!==id){
    active=id;
    model.traverse(o=>{
     const m=o.material;if(!m)return;
     m.userData.base??=m.color.clone();m.color.copy(m.userData.base);
     if(o.userData.part===id)m.color.lerp(mint,.55);
    });
   }
   const k=[w,H,a,gap].join();
   if(k===key&&camera.zoom===zoom)return;
   key=k;model.rotation.y=light.rotation.y=a;
   groups.forEach((g,i)=>g.position.set([-2.8,-1.6,-.6,.25,1.45,1.4,2.72][i]*gap,[0,0,-.42,.42,-.46,.52,0][i]*gap,0));
   fit(camera,root,w,H);zoom=camera.zoom;
  },
  point(i){
   const p=[[-3.55,.46,.24],[-1.7,-.34,0],[-.86,-.3,.3],[-.07,.5,.3],[2,-.55,.5],[1.2,1.91,0],[3.65,-.16,0]][i];
   return V(...p).applyMatrix4(groups[i].matrixWorld).project(camera);
  },
  pick(x,y){
   ray.setFromCamera({x:2*x-1,y:1-2*y},camera);
   return ray.intersectObject(model)[0]?.object.userData.part;
  }
 };
}
const phase=t=>t<0?-1:t<.7?0:t<1.42?1:t<2?2:t<3?3:t<4.24?4:5;
const captions=['Дэлбэн дууг цуглуулна.','Дуу сувгаар явна.','Хальс чичирнэ.','Алх, дөш, дөрөө хөдөлнө.','Дунгийн шингэн долгиолно.','Мэдрэл дохиог тархинд хүргэнэ.'];
const svg=(box,s)=>`<svg width="100%" height="100%" viewBox="${box}" aria-hidden="true">${s}</svg>`;
const path=(d,c,w=0)=>`<path d="${d}" fill="${w?'none':c}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const turn=(angle,s)=>`<g transform="rotate(${angle})">${s}</g>`;
const gold='#ffdb76',aqua='#57ffe0',blue='#64ceff',ink='#142448';
const rows=(n,f)=>list(n,f).join('');
const scale=f=>100*log10(f/10)/log10(20000);

// Хүний дунгийн байрлал ба амьтдын сонсголын хуваарь өөр.
function spectrum(f){
 const p=lit(f),x=scale(f),color=p==null?'#cfdfec':aqua;
 const duct=path('M9 33Q-4 29 9 25L287 5Q318 29 287 53Z','#246597')+
  rows(47,i=>{
   const a=12+i*6,y=3+.36*i,on=p!=null&&abs(i/46-p)<.045;
   return path(`M${a} ${29-y}v${2*y}`,on?gold:'#76ccec',on?4:2);
  })+(p==null?'':dot(12+276*p,29,12,'#fff6b267')+dot(12+276*p,29,5,'white'));
 const bars=animals.map(([name,a,b],i)=>{
  const on=hears(i,f);
  return `<div class="ear-bar" style="color:${on?aqua:'#d4def4'}"><span>${name}</span><div><i style="left:${scale(a)}%;width:${scale(b)-scale(a)}%;background:${on?aqua:'#536989'}"></i><b style="left:${x}%"></b></div>${on?'✓':'–'}</div>`;
 }).join('');
 return `<div class="ear-band"><div style="display:flex;justify-content:space-between;color:${color}"><span>Төв · нам</span><span>Өргөн үзүүр · өндөр</span></div><div>${svg('0 0 306 58',duct)}</div>${bars}</div>`;
}
function compass(s){
 const skin='#ffc29a',hair='#583243';
 const face=dot(0,0,49,skin)+path('M-10 -45Q0 -73 10 -45',skin)+
  path('M-47 -10Q-42 -56 -14 -36Q6 -29 28 -40C68 -16 47 54 0 53Q-50 52 -47 -10',hair)+
  path('M-36 6Q-31 -26 -13 -22T22 -24M-32 22Q-24 1 -8 -5','#955342',6);
 const ring=dot(0,0,132,'#3e557c')+dot(0,0,129,ink)+
  rows(24,j=>turn(j*15,path('M0 -128V-'+(j%3?122:116),j%3?'#849cc7':'white',j%3?2:4)));
 const ears=[-1,1].map(d=>`<g transform="scale(${d} 1)"><g class="ear-wave">${rows(3,i=>path('M0 -18Q-10 0 0 18',blue,3))}</g><circle class="ear-lit" cx="53" r="16" fill="${skin}"/>${path('M49 -7Q63 -12 58 5T49 4','#ae6049',4)}</g>`).join('');
 const arrow=turn(s.guess,path('M0 -69V-103',gold,6)+path('M0 -115L-11 -98H11Z',gold));
 let target='';
 if(s.win){
  const icon=[
   path('M-10 6Q-7 2 -7 -4A7 7 0 0 1 7 -4Q7 2 10 6Z',ink)+dot(0,9,2,ink),
   path('M-12 -1L-6 1Q-5 10 3 6L8 -4L13 -5L8 -7Q5 -13 1 -3L-8 -8Z',ink)+dot(5,-6,1,'white'),
   path('M-12 5V-2L-7 -3L-4 -8H5L9 -2L12 0V5Z',ink)+dot(-7,7,3,ink)+dot(7,7,3,ink)
  ][s.n-1];
  target=turn(s.a,`<g transform="translate(0 -120)">${dot(0,0,16,aqua)+turn(-s.a,icon)}</g>`);
 }
 return svg('-150 -150 300 300',ring+turn(s.phi,ears+face)+arrow+target);
}
// Гаднаас ирэх хоёр долгионыг тус тусад нь удаашруулна.
export function arrival(a,phi){
 const d=round(delay(a,phi)*100),l=100+Math.floor(d/2);
 return [l/100,(l-d)/100];
}
function spread(nodes,waves,t,times){
 nodes.forEach((el,i)=>{
  const u=t/times[i];
  el.setAttribute('fill',u>=1?aqua:'#ffc29a');
  waves[i].setAttribute('opacity',u>0&&u<1.22?1:0);
  for(let j=0;j<3;j++){
   const v=u-j*.1,o=waves[i].children[j];
   o.setAttribute('opacity',v>=0&&v<1?1:0);
   o.setAttribute('transform',`translate(${122-v*47} 0) scale(1 ${.33+v})`);
  }
 });
}
function cells(L,ok,bent){
 const c=ok?aqua:'#ff986c';
 const tufts=rows(9,i=>{
  const x=28+i*21,y=132+7*cos(i*.74),hurt=bent&&i%3===1;
  return `<g transform="translate(${x} ${y})">`+
   path('M-9 0Q-13 34 0 38Q12 35 9 0Z',hurt?'#95789d':'#239db0')+
   dot(0,22,6,hurt?'#685270':'#8cf9ed')+path('M0 38 Q-8 55 15 65',gold,2)+
   `<g class="ear-hair" transform="rotate(${hurt?80:0})">`+
   rows(4,j=>path(`M${j*4-6} 0q-4 -15 0 -${36+j*7}`,hurt?'#c8afc8':c,3))+'</g>'+dot(0,0,9,hurt?'#a086a6':'#6ad9d2')+'</g>';
 });
 const meter=rows(26,j=>path(`M253 ${186-6*j}h22`,60+2*j<=L?(j<13?aqua:j<17?gold:'#ff8465'):'#445778',4));
 return svg('0 9 300 204',`<defs><linearGradient id="pond" x2="0" y2="1"><stop stop-color="#164571"/><stop offset="1" stop-color="#127489"/></linearGradient></defs>`+
  path('M14 43Q64 19 132 38T237 35V195H14Z','url(#pond)')+
  path('M16 44Q64 20 132 39T235 36','#52dbea',3)+
  rows(10,i=>dot(27+21*i,52+8*sin(i*7),2+i%4,'#a9effd77'))+tufts+meter+
  path(`M284 ${186-3*(L-60)}h-6`,'white',4));
}

const style=`
.lab:has(.ear-view) .lab-aav .aav-text{font-size:14px}
@media(max-width:560px){
 .lesson-main:has(.ear-view) .l-head h1{font-size:clamp(20px,9vw - 12.4px,25.6px);letter-spacing:-.3px}
}
.lab:has(.ear-view) .wire-panel [hidden]{display:none}
.lab:has(.ear-view) :is(.identity-card,.btn){min-height:44px;white-space:nowrap;font-size:13px;scroll-margin:124px 0 82px}
.lab:has(.ear-view) .identity-card{padding:4px 13px 4px 3px;letter-spacing:-.25px}
.lab:has(.ear-view) .identity-pick{margin:5px 0}
.lab:has(.ear-view) .wire-row{gap:4px;align-items:center;flex-wrap:nowrap}
.lab:has(.ear-view) .btn{padding:4px 2px;line-height:1.15}
.lab:has(.ear-view) input{min-width:0;flex:1;height:44px;accent-color:var(--accent);margin:0}
.lab:has(.ear-view) :focus-visible,.ear-view:focus-within{outline:3px solid #243abe;outline-offset:1px}
.lab:has(.ear-view) .wire-value{white-space:pre-line;font:700 14px/1.4 system-ui;padding:5px}
.ear-view{width:100%;scroll-margin-top:122px}
.ear-view .stage-ui{font:bold 13px/1.35 system-ui;color:white;background:radial-gradient(ellipse at 50% 42%,#244775,#101b38)}
.ear-view[data-mode="0"] .stage-ui{background:none}
.ear-view:is([data-mode="0"],[data-mode="2"]) canvas{cursor:grab}
.ear-tag{position:absolute;top:5px;left:6px;padding:3px 6px;white-space:nowrap;border-radius:9px;background:#101c37ef}
.ear-band{position:absolute;inset:5% 6%;display:grid;grid-template-rows:18px minmax(0,2fr) repeat(7,minmax(18px,1fr));align-items:center}
.ear-band>div:nth-child(2){min-height:0;height:100%}
.ear-bar{display:grid;gap:5px;grid-template-columns:134px 1fr 12px;align-items:center;white-space:nowrap;letter-spacing:-.3px}
.ear-bar div{position:relative;background:#172340;height:9px;border-radius:6px}
.ear-bar i,.ear-bar b{position:absolute;border-radius:5px;height:100%}
.ear-bar b{background:#ffdb76;width:3px;top:-4px;height:17px}
.ear-view[data-mode="2"]{max-height:440px}
.ear-view[data-mode="3"] .ear-tag{left:auto;right:6px}
@media(max-width:719px){
 .lab:has(.ear-view) .card-head span{display:none}
 .lab:has(.ear-view) .lab-aav .aav-text{font-size:13px}
 .lab:has(.ear-view) .lab-aav{margin:4px 0;gap:4px;font-size:13px}
 .lab:has(.ear-view) .aav-img{width:44px;height:44px}
 .lab:has(.ear-view) .bubble{padding:5px}
}
@media(max-width:489px){
 .lab:has(.ear-view) .lab-aav{display:block;position:relative;margin:5px -10px}
 .lab:has(.ear-view) .aav-img{width:30px;height:30px;position:absolute;left:4px;top:-6px;z-index:1}
 .lab:has(.ear-view) .aav-name{padding-left:36px}
 .lab:has(.ear-view) .aav-text{display:block;white-space:nowrap;width:125%;transform-origin:left;transform:scaleX(.8)}
 .lab:has(.ear-view) .bubble{overflow:hidden}
}
@media(max-width:719px) and (max-height:700px){
 .ear-view{min-height:225px;max-height:235px}
}
@media(orientation:landscape) and (max-height:540px) and (min-width:620px){
 .lab:has(.ear-view){display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,1fr);column-gap:10px;align-items:start}
 .lab:has(.ear-view)>:is(.card-head,.lab-aav,.identity-pick){grid-column:1/-1}
 .lab:has(.ear-view) .identity-cards{grid-template-columns:repeat(4,minmax(0,1fr))}
 .lab:has(.ear-view) .identity-card{padding-left:1px;letter-spacing:-.4px}
 .ear-view{min-height:220px;height:min(340px,calc(100svh - 134px));margin:0;justify-self:center}
 .lab:has(.ear-view) .wire-panel{gap:2px!important}
 .lab:has(.ear-view) .wire-ask{font-size:14px!important}
}
`;
const key='lab-b-9-2-work',done='lab-b-9-2-done';
function mount(ctx){
 const {panel,completeLab,sfx}=ctx;
 const dispose=workshop([{ask:'',label:''}],({stage,scene,overlay,camera,reduced})=>{
  const wrap=stage.parentElement,view=ear(scene,camera),canvas=stage.querySelector('canvas');
  wrap.classList.add('wire-view');wrap.classList.add('ear-view');
  const cards=h('div',{class:'identity-cards wire-cards'}),progress=h('span'),live=h('div',{class:'wire-live',role:'status'});
  wrap.before(h('style',null,style));
  wrap.before(h('div',{class:'identity-pick'},h('h3',null,'Туршилт',progress),cards,live));
  overlay.setAttribute('aria-live','off');overlay.setAttribute('aria-hidden','true');
  panel.classList.add('wire-panel');panel.style.gap='5px';
  const modes=[{n:0,id:-1,gap:0,loud:0,angle:0},{n:0,t:160},
   {n:0,a:45,phi:0,guess:0,heard:0,win:0,random:0},
   {n:0,i:0,L:100,saw:0,box:0,muffs:0,bent:0}];
  const limits=[{n:7,id:[-1,6],angle:[-180,180],gap:100,loud:1},{n:3,t:431},
   {n:3,a:new Set(angles),guess:new Set(list(24,i=>15*i-165)),phi:new Set([0,30]),heard:3,win:1,random:1},
   {n:7,i:2,L:[60,110],saw:3,box:3,muffs:1,bent:7}];
  const passed=new Set();
  try{
   const saved=JSON.parse(localStorage.getItem(key));
   limits.forEach((o,i)=>{
    for(const [k,b] of Object.entries(o)){
     const v=saved?.[i]?.[k];
     if(Number.isInteger(v)&&(b instanceof Set?b.has(v):Array.isArray(b)?v>=b[0]&&v<=b[1]:v>=0&&v<=b))modes[i][k]=v;
    }
   });
   for(const i of JSON.parse(localStorage.getItem(done)||'[]'))if([0,1,2,3].includes(i))passed.add(i);
  }catch{}
  const pick=names.map((name,i)=>{
   const b=button(name,()=>{
    choose(i);
    if(!wrap.getBoundingClientRect||window.innerWidth>=1000)return;
    const bottom=panel.querySelectorAll('button:last-of-type');
    const gap=wrap.getBoundingClientRect().top-122;
    if(gap>0)window.scrollBy(0,max(0,min(gap,bottom[bottom.length-1].getBoundingClientRect().bottom-window.innerHeight+82)));
   },'identity-card');
   b.append(h('b',{'aria-hidden':'true'}));cards.append(b);return b;
  });
  const row=(...kids)=>h('div',{class:'wire-row'},...kids);
  const ask=h('strong',{class:'wire-ask',style:'font-size:15px;line-height:1.32'});
  const read=h('div',{class:'wire-value'}),note=h('div',{style:'font-size:14px;line-height:1.4'}),extra=h('small');
  let mode,s,update,tick,touch,adjust,buttons,msg,alt;
  function status(){
   pick.forEach((b,i)=>{
    b.setAttribute('aria-pressed',String(mode===i));b.lastChild.textContent=passed.has(i)?'✓':'';
    b.setAttribute('aria-label',names[i]+(passed.has(i)?', дуусгасан':''));
   });
   progress.textContent='Дуусгасан '+passed.size+'/4';
  }
  function success(last){
   sfx.ok();
   if(!last||passed.has(mode))return;
   passed.add(mode);status();
   try{localStorage.setItem(done,JSON.stringify([...passed]));}catch{}
   if(passed.size===4)completeLab();
  }
  function describe(){
   const t=[names[mode]+'.',ask.textContent,read.textContent,note.textContent,alt,extra.textContent].join(' ');
   stage.setAttribute('aria-label',t);
   if(live.textContent!==t)live.textContent=t;
  }
  function refresh(){
   update();
   for(const [b,test] of buttons){
    const on=test();
    b.className='btn '+(on?'primary ':'ghost ')+b.key;
    b.setAttribute('aria-pressed',String(on));
   }
   describe();
   try{localStorage.setItem(key,JSON.stringify(modes));}catch{}
  }
  function btn(t,id,fn,on,label){
   const b=button(t,()=>{msg='';fn();refresh();},'btn '+(on===true?'primary ':'ghost ')+id);
   b.key=id;
   if(label)b.setAttribute('aria-label',label);
   if(typeof on==='function')buttons.push([b,on]);
   return b;
  }
  const range=(label,a,b,value,fn)=>h('input',{type:'range','aria-label':label,min:a,max:b,step:1,value,
   oninput:e=>{msg='';fn(+e.target.value);refresh();}});
  function choose(i){
   sfx.hush?.();mode=i;s=modes[i];msg=alt='';buttons=[];tick=touch=adjust=null;
   view.root.visible=!i;wrap.setAttribute('data-mode',i);
   canvas.tabIndex=i===0||i===2?0:-1;
   canvas.setAttribute('aria-label','Зүүн, баруун сумаар '+(i?'чиглэлээ сонгоорой':'чихийг эргүүлээрэй'));
   overlay.replaceChildren();panel.replaceChildren(ask);
   [anatomy,pitch,direction,protect][i]();
   panel.append(extra,h('small',null,'Дөрвөн туршилтыг дуусгаад од аваарай.'));
   status();refresh();
  }
  canvas.addEventListener('keydown',e=>{
   if(adjust&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();adjust(e.key==='ArrowLeft'?-1:1);refresh();
   }
  });
  let first=true;
  const wrapAngle=a=>(a%360+539)%360-179;
  function anatomy(){
   const order=[0,1,2,3,4,6,5],tag=h('div',{class:'ear-tag'}),pin=h('div',{style:'position:absolute;inset:0'});
   overlay.append(pin,tag);
   let time=first&&!reduced&&s.id<0&&!s.gap&&!s.angle?0:-1,end=2,last,down;
   first=false;
   function cancel(){time=-1;msg='';}
   const slider=range('Задлах',0,100,s.gap,v=>{cancel();s.gap=v;});
   const open=btn('Задлах','ear-open',()=>{cancel();s.gap=s.gap?0:100;s.angle=0;});
   open.style.flex='0 0 86px';
   const send=btn('Дуу явуул','ear-send',()=>{time=0;end=5;s.id=-1;s.angle=s.gap=0;},true);
   function select(i){
    cancel();s.id=i;
    if(s.n===7)return;
    if(order[s.n]===i){msg='✓ ';success(++s.n===7);}
    else{msg='Дахин сонгоорой. ';sfx.bad();}
   }
   const keys=['Дэлбэн','Суваг','Хальс','Гурван яс','Дун','Хагас дугуй','Мэдрэл'].map((t,i)=>btn(t,'ear-part',()=>select(i),()=>s.id===i,parts[i][0]));
   keys[3].style.flex='1.12';keys[5].style.flex='1.35';
   const loud=['Намуухан','Чанга'].map((t,i)=>btn(t,'ear-loud',()=>s.loud=i,()=>s.loud===i));
   panel.append(row(open,slider),row(...loud,send),read,row(...keys.slice(0,4)),row(...keys.slice(4)),note);
   extra.textContent='Чихийг чирж эсвэл сумаар эргүүлээрэй. Хэсгийг нь эсвэл нэрийг нь товшоорой. «Чанга» товчоор зөвхөн зураг дээрх чичиргээний далайц ихэснэ.';
   update=()=>{
    const p=parts[s.id],j=phase(time);
    slider.value=s.gap;open.textContent=s.gap?'Угсрах':'Задлах';
    tag.textContent=p?p[0]:j>=0?parts[j===5?6:j][0]:'Чирж эргүүлээрэй';
    ask.textContent=s.n===7?'✓ Долоон хэсгийг оллоо! «Нам уу, өндөр үү?» картыг сонгоорой.':(s.n+1)+'/7 · '+parts[order[s.n]][2];
    read.textContent=(s.loud?'Чанга':'Намуухан')+' · '+(j<0?'Дууны зам':'Удаашруулсан')+'\n'+(captions[j]||'Агаар → яс → шингэн → дохио');
    note.textContent=p?msg+p[0]+'. '+p[1]:'«Дуу явуул» товчийг дараад гэрлийг дагаарай.';
   };
   adjust=d=>{cancel();s.angle=wrapAngle(s.angle+d*10);};
   touch=(x,y,type)=>{
    if(type==='pointerdown'){down=[x,y,s.angle];return;}
    if(!down)return;
    if(abs(x-down[0])>.015){cancel();s.angle=wrapAngle(down[2]+round(260*(x-down[0])));}
    if(type==='pointerup'){
     if(Math.hypot(x-down[0],y-down[1])<.02){
      const i=view.pick(x,y);if(i!=null)select(i);
     }
     down=null;refresh();
    }
   };
   tick=dt=>{
    const w=stage.clientWidth||1,H=stage.clientHeight||1;
    const old=phase(time);
    if(time>=0&&(time+=dt)>=end)time=-1;
    if(phase(time)!==old){update();describe();}
    view.draw(w,H,s.angle*rad,s.gap/100,s.id);
    view.animate(time,s.loud,reduced);
    const k=[s.id,w,H,s.angle,s.gap].join();
    if(last===k)return;
    last=k;
    if(s.id<0){pin.innerHTML='';return;}
    const p=view.point(s.id),x=(p.x+1)*w/2,y=(1-p.y)*H/2;
    const d=`M34 24V32L${x} ${y}`;
    pin.innerHTML=svg('0 0 '+w+' '+H,path(d,ink,4)+path(d,gold,2)+dot(x,y,6,ink)+dot(x,y,4,gold));
   };
  }
  function pitch(){
   const tasks=['Нохой сонсдог, хүн сонсдоггүй','Заан сонсдог, хүн сонсдоггүй','Далайн гахай сонсдог, муур сонсдоггүй'];
   const set=v=>{sfx.hush?.();s.t=max(0,min(431,v));};
   const slide=range('Давтамж',0,431,s.t,set);
   const step=d=>{
    const b=btn(d>0?'+':'−','ear-step',()=>set(s.t+d),false,'Давтамж '+(d>0?'нэмэх':'бууруулах'));
    b.style.flex='0 0 44px';return b;
   };
   const presets=[10,100,1000,10000,100000].map((v,i)=>btn(big(v),'ear-hz',()=>set(i*100),()=>s.t===i*100,big(v)+' герц'));
   presets[4].style.flex='1.18';
   const listen=btn('Сонс','ear-listen ans-row',()=>{msg=sfx.listen(hz(s.t))||'Дуу 0,8 секунд үргэлжилнэ.';});
   const check=btn('Шалгах','ear-check',()=>{
    if(s.n===3){s.n=0;return;}
    if(found(s.n,hz(s.t))){success(++s.n===3);msg='✓ Зөв оллоо!';}
    else{msg='Хоёр мөрийг харьцуулаад давтамжаа '+(hz(s.t)<=[20000,16,79000][s.n]?'нэмээрэй.':'бууруулаарай.');sfx.bad();}
   },true);
   panel.append(read,row(step(-1),slide,step(1)),row(...presets),row(listen,check),note);
   extra.textContent='Загварын тоо · 10–200 000 Гц. «Сонс» товч 80–12 000 Гц-т ажиллана. Дуу сонсогдохгүй байсан ч битгий чангал.';
   update=()=>{
    const f=hz(s.t),p=lit(f),label=(f<100?num(f):big(round(f)))+' Гц';
    slide.value=s.t;slide.setAttribute('aria-valuetext',label);
    check.textContent=s.n===3?'Дахин эхлэх':'Шалгах';
    ask.textContent=s.n===3?'✓ Гурван дууг оллоо! «Дуу хаанаас ирэв?» картыг сонгоорой.':(s.n+1)+'/3 · '+tasks[s.n]+' дууг олоорой.';
    read.textContent=label+'\n'+(p==null?'Хүн сонсохгүй':'Дунгийн төвөөс '+num(35*p,1)+' мм');
    const heard=animals.filter((_,i)=>hears(i,f)).map(a=>a[0]);
    alt=heard.length?'Сонсож чадна: '+heard.join(', '):'Аль нь ч сонсохгүй.';
    note.textContent=msg||'Гулсуур эсвэл тоон товчоор давтамжаа сонгоорой. Сонсож чаддаг амьтанд ✓ асна. Таамгаа «Шалгах» товчоор шалгаарай.';
    overlay.innerHTML=spectrum(f);
   };
  }
  function direction(){
   const sounds=['Хонх','Шувуу','Машин'];
   let time=-1,arrived,ears,waves;
   const bit=()=>s.phi?2:1;
   const play=btn('Дуугарга','ear-play ans-row',()=>{
    s.heard|=bit();time=reduced?2:0;
    const i=s.win?s.n-1:s.n;
    msg=sfx.listen([1040,1660,190][i],sin((s.a-s.phi)*rad),i);
   },true);
   const head=btn('Толгойгоо эргүүл','ear-turn',()=>{
    s.phi=30-s.phi;time=s.heard&bit()?2:-1;
   },()=>!!s.phi);
   head.style.flex='1.55';
   adjust=d=>{if(!s.win)s.guess=wrapAngle(s.guess+15*d);};
   const arrows=['↶ 15°','15° ↷'].map((t,i)=>btn(t,'ear-arrow',()=>adjust(i?1:-1),false,(i?'Баруун':'Зүүн')+' тийш 15 градус'));
   const check=btn('Шалгах','ear-check',()=>{
    if(s.win){
     if(s.n===3){s.n=0;s.random=1;}
     s.a=s.random?angles.filter(a=>a!==s.a)[Math.floor(Math.random()*(angles.length-1))]:[45,-135,150][s.n];
     s.win=s.heard=s.guess=s.phi=0;time=-1;return;
    }
    if(!(s.heard&bit())){msg='Эхлээд «Дуугарга» товчийг дараарай.';return;}
    if(right(s.a,s.guess)){s.win=1;success(++s.n===3);}
    else{
     msg=s.heard===3?'Сумаа эргүүлээд зөрүүг тааруулаарай.':'«Толгойгоо эргүүл» товчийг дараад дахин дуугаргаарай.';
     sfx.bad();
    }
   },true);
   panel.append(read,row(play,head),row(...arrows,check),note);
   extra.textContent='Чихэвчтэй бол дууг нь ч сонсоорой. Дээд цэг 0°. Баруун тийш өнцөг нэмэгдэнэ. 15° хүртэл зөрж болно. 1 мс нь секундын мянганы нэг. Дуу толгойн төвд 1 мс-ийн дараа хүрнэ гэж тооцлоо.';
   tick=dt=>{
    if(time<0||time>=2)return;
    time=min(2,time+dt);spread(ears,waves,time,arrived);
   };
   touch=(x,y,type)=>{
    if(s.win||type==='pointerdown')return;
    const dx=(x-.5)*stage.clientWidth,dy=(.5-y)*stage.clientHeight;
    if(Math.hypot(dx,dy)<18)return;
    const a=wrapAngle(15*round(Math.atan2(dx,dy)/rad/15));
    if(a!==s.guess){s.guess=a;msg='';refresh();}
   };
   const hint=a=>{
    const d=delay(a,s.phi);
    return abs(d)<.001?'хоёр чихэнд зэрэг хүрнэ':(d>0?'баруун':'зүүн')+' чихэнд '+num(abs(d))+' мс-ээр түрүүлж хүрнэ';
   };
   update=()=>{
    const heard=s.heard&bit(),i=s.win?s.n-1:s.n;
    arrived=arrival(s.a,s.phi);
    const [l,r]=arrived;
    ask.textContent=s.win?'✓ '+sounds[i]+' · '+s.a+'° · '+s.n+'/3 зөв!':
     (s.n+1)+'/3 · '+sounds[i]+' хаанаас дуугарав? '+(heard?'Сумаа чиглүүлээд шалгаарай.':'«Дуугарга» товчийг дараарай.');
    read.textContent=heard?'Зүүн '+num(l)+'; баруун '+num(r)+' мс'+'\n'+'Зөрүү '+num(abs(l-r))+' мс':'Зүүн — · Баруун —'+'\n'+'Зөрүү — мс';
    check.textContent=s.win?s.n===3?'Дахин':'Дараах нь':'Шалгах';
    note.textContent=msg||(s.win?s.n===3?'«Чихээ хамгаал» картыг сонгоорой.':'Ногоон тэмдэг дууны чиглэлийг заана.':
     'Дуу сумны зүгээс ирвэл '+hint(s.guess)+'. '+(heard?s.heard===3?'Хоёр байрлалд зөрүү нь таарч байна уу?':'Урд, хойдыг ялгахын тулд толгойгоо эргүүлээрэй.':'Хоёр чихний аль нь түрүүлж асах бол?'));
    alt='Толгой '+s.phi+'°. Сум '+s.guess+'°.';
    overlay.innerHTML=compass(s)+`<span class="ear-tag">Сум ${s.guess}°</span><span class="ear-tag" style="top:auto;bottom:5px">Толгой ${s.phi}°</span>`;
    ears=overlay.querySelectorAll('.ear-lit');waves=overlay.querySelectorAll('.ear-wave');
    spread(ears,waves,heard?time<0?2:time:0,arrived);
   };
   time=s.heard&bit()?2:-1;
  }
  function protect(){
   const tasks=['Чихэвчээр 1 цаг сонсоно. Эхэндээ 100 дБ.','Хөрөөний дэргэд 1 цаг байна. 1 метрт 106 дБ.','Чанга яригчийн дэргэд 2 цаг байна. 2 метрт 103 дБ.'];
   let tufts,wind=0,model,hurt;
   const labels=['Чихэвч','Хөрөө','Чанга яригч'];
   const cases=labels.map((t,i)=>btn(t,'ear-case',()=>{s.i=i;},()=>s.i===i));
   cases[2].style.flex='1.4';
   const volume=range('Чихэвчний дууг намсгах',60,110,s.L,v=>s.L=v);
   const down=btn('−3 дБ','ear-down',()=>s.L=max(60,s.L-3));
   down.style.flex='0 0 72px';
   const level=row(down,volume);
   const distance=list(4,j=>btn('','ear-distance',()=>s[s.i===1?'saw':'box']=j,()=>j===(s.i===1?s.saw:s.box)));
   const metres=row(...distance);
   const muffs=btn('Дуу намсгагч чихэвч · −20 дБ','ear-muffs',()=>s.muffs=1-s.muffs,()=>!!s.muffs);
   const check=btn('Шалгах','ear-check',()=>{
    if(model.ok){
     s.n|=1<<s.i;success(s.n===7);
     const j=labels.findIndex((_,i)=>!(s.n&1<<i));
     msg=j<0?'✓ Гурван нөхцөлд чихээ хамгааллаа!':'✓ Одоо «'+labels[j]+'» товчийг дараарай.';
    }else{
     s.bent|=1<<s.i;sfx.bad();
     msg='Зарим эс эргэж босохгүй. '+['Дууг нь намсгаарай.','Холдоорой эсвэл дуу намсгагч чихэвч зүүгээрэй.','Чанга яригчаас холдоорой.'][s.i];
    }
   },true);
   panel.append(row(...cases),read,level,metres,muffs,check,note);
   extra.textContent='Ажлын байрны дуу чимээний загвар. Хүүхдийн чихэнд аюулгүй гэсэн үг биш. Чихэвчний дууг 60 хувиас хэтрүүлж болохгүй.';
   function sway(){
    tufts.forEach((o,j)=>{
     const a=hurt&&j%3===1?80:(model.ok?4:34)+(reduced?0:sin(wind*5-j*.7)*(model.ok?6:19));
     o.setAttribute('transform','rotate('+a+')');
    });
   }
   tick=dt=>{if(!reduced){wind+=dt;sway();}};
   update=()=>{
    const i=s.i;
    level.hidden=!!i;metres.hidden=!i;muffs.hidden=i!==1;
    volume.value=s.L;volume.setAttribute('aria-valuetext',s.L+' децибел');
    distance.forEach((b,j)=>{b.textContent=(i===2?2:1)*2**j+' м';b.setAttribute('aria-label','Зай '+b.textContent);});
    cases.forEach((b,j)=>b.textContent=(s.n&1<<j?'✓ ':'')+labels[j]);
    model=exposure(i,s.L,i===1?s.saw:s.box,s.muffs);
    const {L,time,ok}=model;
    hurt=s.bent&1<<i;
    ask.textContent=tasks[i];
    read.textContent=L+' дБ · '+(ok?'Хязгаарт багтлаа':'Хэтэрлээ')+'\n'+'Хязгаар · '+duration(time);
    note.textContent=msg||(i?'Ил задгай газар зай хоёр дахин ихсэхэд дуу 6 дБ суларна.':'Гулсуураар дууг нь намсгаад шалгаарай.');
    alt=hurt?'Зарим эс гэмтсэн.':ok?'Сормууслаг эсүүд зөөлөн найгана.':'Сормууслаг эсүүд бөхийнө.';
    overlay.innerHTML=cells(L,ok,hurt)+`<span class="ear-tag" style="left:6px;right:auto">Хязгаар · ${duration(time)}</span><span class="ear-tag">${L} дБ</span>`;
    tufts=overlay.querySelectorAll('.ear-hair');sway();
   };
  }
  return {start:()=>choose(0),touch:(...a)=>touch?.(...a),tick:dt=>tick?.(dt)};
 })(ctx);
 return ()=>{sfx.hush?.();dispose();};
}
function duration(t){
 return t>24?'24 цагаас их':t>=1?(Number.isInteger(t)?t:num(t,1))+' цаг':(Number.isInteger(t*60)?t*60:num(t*60))+' минут';
}

const route=[...parts.slice(0,3).map(p=>p[0]),'Алх','Дөш','Дөрөө','Дун',parts[6][0],'Тархи'];
const from=['Чихний дэлбэнгийн','Чихний сувгийн','Хэнгэргийн хальсны','Алхны','Дөшний','Дөрөөний','Дунгийн','Сонсголын мэдрэлийн'];
const words=(x,y,t,c='white')=>`<text x="${x}" y="${y}" font-size="17" fill="${c}" text-anchor="middle">${t}</text>`;
function sketch(i,show){
 const p=[[50,44],[97,65],[132,65],[146,39],[166,36],[180,53],[221,75],[267,59],[286,39],[209,25]][i];
 return path('M48 89C43 60 7 12 56 12Q91 12 72 74Q69 111 48 89','#f4ae87')+
  path('M60 30Q26 25 57 62H128','#a64946',12)+path('M129 46L135 82','#e1f3ff',7)+
  path('M140 62L148 32H164L174 51H192',gold,7)+
  path('M193 53C152 -7 221 5 203 47C241 -5 262 40 210 51',aqua,6)+
  path('M240 70L278 54',gold,9)+dot(286,39,22,'#c585bc')+
  path('M192 52C171 116 265 107 237 59Q213 38 207 69T225 72',blue,10)+
  (show?dot(...p,12,ink)+dot(...p,7,aqua):'');
}
function puzzle(R,level){
 const type=R.int(0,4),g={type};
 const pick=a=>a[R.int(0,a.length-1)];
 let answer,q,why,options,art;
 if(type<2){
  const i=g.i=R.int(0,type?min(7,5+level):6);
  if(type){
   q=from[i]+' яг дараа дууны замд аль хэсэг ордог вэ?';
   options=route;answer=route[i+1];why=route.slice(max(0,i-1),i+3).join(' → ')+'.';
  }else{
   q=parts[i][2];options=parts.map(p=>p[0]);answer=options[i];why=answer+'. '+parts[i][1];
  }
  art=show=>sketch(type?i+1:[0,1,2,4,6,9,7][i],show);
 }else if(type===2){
  const f=g.f=pick([[18,40,50000,90000,180000],[17,30,64,67000,75000,120000],[16,20,55,67,70000,79000,160000,200000]][level]);
  q=big(f)+' Гц давтамжтай дууг эдгээрээс аль нь сонсох вэ?';
  const yes=animals.filter((a,i)=>hears(i,f));
  options=animals.filter(a=>!yes.includes(a)).map(a=>a[0]);
  const [name,a,b]=pick(yes);answer=name;
  why=name+' · '+big(a)+'–'+big(b)+' Гц. Шар зураас энэ завсарт байна.';
  art=show=>{
   const x=f=>20+scale(f)*2.8;
   return path('M20 57H300','#485f87',10)+(show?path('M'+x(a)+' 57H'+x(b),aqua,10):'')+
    path('M'+x(f)+' 37v40',gold,4)+words(160,27,big(f)+' Гц',gold)+words(27,99,'10')+words(269,99,'200 000');
  };
 }else if(type===3){
  const n=g.n=R.int(1,4+level*2);
  q='Аянга гялсхийснээс хойш '+(n*3)+' секундийн дараа дуу нь ирэв. Аянга ойролцоогоор хэдэн км зайд буусан бэ?';
  options=list(8,j=>j+1+' км');answer=options[n-1];
  why='Дуу 3 секундэд 1 км орчим явна. '+n*3+' ÷ 3 = '+n+'.';
  art=show=>path('M34 4L10 50H24L15 91L47 34H30Z',gold)+
   path('M55 58H296',blue,3)+words(175,30,n*3+' секунд')+
   (show?rows(n,j=>dot(55+240*(j+.5)/n,58,8,aqua))+words(171,99,'Нэг цэг ≈ 1 км'):'');
 }else{
  const L=g.L=85+3*R.int(0,3+level);
  q=L+' дБ дуу чимээнд байх хугацааны дээд хязгаар загвараар хэд вэ?';
  options=list(6,j=>duration(hours(85+3*j)));answer=duration(hours(L));
  why='85 дБ үед 8 цаг. Дуу 3 дБ-ээр чангарвал хугацаа хоёр дахин багасна. '+L+' дБ үед '+answer+'.';
  art=show=>rows(6,j=>{
   const x=32+51*j,n=85+3*j,c=L===n?gold:aqua;
   return path(`M${x} 77v-${show?68/2**j:10}`,c,12)+words(x,105,n,c);
  });
 }
 const other=options.filter(v=>v!==answer),choices=[answer];
 while(choices.length<4)choices.push(...other.splice(R.int(0,other.length-1),1));
 function diagram(){
  const el=h('div',{class:'wire-graph'});
  let tries=0;
  function draw(v){
   el.innerHTML=svg('0 0 320 112',art(!!v));
   if(v)el.append(h('div',{'aria-live':'polite'},why+(v!==answer&&++tries<3?' Зургаа хараад дахин сонгоорой.':'')));
  }
  draw();el.reveal=draw;return el;
 }
 return {type:'choice',q,choices,answer,g,diagram,solution:[why,answer],
  hints:[['Чихний зүсэлтийг санаарай.','Дууны замыг дагаарай.','Сонсголын хүрээг харьцуулаарай.','Секундээ гуравт хуваагаарай.','85 дБ-ээс эхлээрэй.'][type],why]};
}
const games=l=>list(3,i=>({key:'emh'[l]+(i+1),title:'Дуу мөрдөгч',gen:R=>puzzle(R,l)}));
const choice=(q,choices,i,explain)=>({type:'choice',q,choices,answer:choices[i],explain});

const tiny='Дөрөө бол хүний биеийн хамгийн жижиг яс. Урт нь 3 мм орчим.';
const care='Чихээ ухаж болохгүй, хөвөнтэй савхаар ч гэсэн. 60-60 дүрэм: чихэвчийг 60 хувиас чанга, 60 минутаас удаан сонсож болохгүй.';
const ends='Дунгийн өргөн үзүүр өндөр дууг, төв хэсэг нь нам дууг мэдэрнэ.';
const damage='Шувуу, мэлхийн сормууслаг эс дахин ургадаг. Хүнийх дахин ургадаггүй.';
export default {
 id:'b-9-2',title:'Чих яаж сонсдог вэ?',chapter:'Нэмэлт лаб',
 intro:'Унтаж байхад ч чих чинь ажилласаар байдаг. Нүдээ аниад 10 секунд чимээгүй суугаарай. Хэдэн өөр дуу сонсов?',
 goals:['Дууг дэлбэнгээс тархи хүртэл дагах','Өндөр дууг чанга дуунаас ялгах','Хоёр чихээрээ дууны чиглэлийг олох','Сонсголоо хамгаалах'],
 lab:{mount,controls:'Картаа сонгоод туршаарай',hint:'Эхлээд дуугаа намсгаад, дараа нь бага багаар нэмээрэй.',alt:'Чихний зүсэлт. Долгионыг дагаж, дуу хаанаас ирснийг олоорой.'},
 concepts:[
  {icon:'👂',title:'Чих юу тосож авдаг вэ?',text:'Дуу бол **чичиргээ**. Дэлбэн дууны долгионыг тосож, сувгаар хэнгэргийн хальсанд хүргэнэ. Хальс чичирч, алхыг хөдөлгөнө.'},
  {icon:'🔨',title:'Хамгийн жижиг яс',text:tiny+' **Алх → дөш → дөрөө** гэсэн дарааллаар чичиргээ дамжина. Дөрөөний ул дунгийн шингэнийг түлхэнэ.'},
  {icon:'🐚',title:'Дун дотор юу бий?',text:'Дун 2,5 орчим эргэлттэй. Дэлгэвэл 35 мм орчим урт. Дотор нь 15 000 орчим **сормууслаг эс** бий. Шингэн долгиолж, эсийн сормуус нугарахад цахилгаан дохио үүснэ. Сонсголын мэдрэл дохиог тархинд хүргэнэ. Тархи тэр дохиог таньж, хэний дууг сонссоноо мэднэ.'},
  {icon:'🎼',title:'Нам уу, өндөр үү?',text:'Агаар ойр ойрхон чичрэх тусам дуу өндөр болно. Чичиргээний далайц ихсэхэд дуу чангарна. '+ends+' Маш өндөр дууг сонсох чадвар 8 орчим наснаас аажмаар буурч болно.'},
  {icon:'🔔',title:'Аль чих түрүүлэв?',text:'Зүүн талаас ирсэн дуу зүүн чихэнд түрүүлж хүрнэ. Тархи **хоёр чихэнд ирэх хугацааны зөрүүгээр** чиглэлийг баримжаална. Яг урдаас, яг хойноос ирсэн дуу хоёр чихэнд зэрэг хүрдэг. Толгойгоо эргүүлбэл ялгаа нь гарна.'},
  {icon:'🎧',title:'Яагаад намсгах вэ?',text:'70 дБ хүртэлх дууг удаан сонссон ч сонсгол гэмтэх нь ховор. 85 дБ болон түүнээс чанга дууг удаан сонсвол сормууслаг эс гэмтэж болно. **'+damage+'**'}
 ],
 facts:[
  {label:'Аль нь сонсох вэ?',text:animals.map(([n,a,b])=>n+' '+big(a)+'–'+big(b)+' Гц.').join(' '),note:'Ойролцоо утгууд. Сарьсан багваахайн сонсгол зүйлээсээ хамаарна. Далайн гахайн сонсголыг усан дор хэмжсэн.'},
  {label:'Толгой яагаад эргэдэг вэ?',text:'Хагас дугуй суваг тэнцвэрээ олоход тусална. Эргээд гэнэт зогсоход доторх шингэн нь хөдөлсөөр байдаг. Тиймээс эргэсээр байгаа мэт санагдана.',note:'Энэ суваг дуу сонсохгүй.'},
  {label:'Чих яагаад бөглөрдөг вэ?',text:'Онгоцонд эсвэл уулын замд хэнгэргийн хальсны хоёр талын даралт зөрж болно. Залгих, эвшээхэд дунд чихний гуурс нээгдэж, даралт тэнцэнэ.',note:care+' Чих өвдвөл, шуугивал аав, ээждээ хэлээд чихний эмчид үзүүл.'},
  {label:'Хэр чанга вэ?',text:'Яриа 60–70 дБ, кино театр 74–104 дБ, мотоцикл 80–110 дБ. Тоглолтын дуу, хамгийн чанга дээр нь тавьсан чихэвчний дуу 94–110 дБ хүрнэ. Дуут дохио 110–129 дБ, салют 140–160 дБ.',note:'Ойролцоо утгууд. Чанга дуунаас холдож, чихээ амраагаарай.'},
  {label:'Гэртээ хий',text:'Аяганы аман дээр гялгар уут татаж, резинээр чанга бэхлээрэй. Дээр нь хэдэн ширхэг будаа тавиад хажууд нь «А» гэж чанга дуулаарай. Будаа үсэрч байна уу? Уут хэнгэргийн хальс шиг чичирнэ.',note:'Хоёр цаасан аяганы ёроолыг том хүнтэй хамт цоолж, урт утсаар холбоорой. Утсаа татаж чангалбал нэг аяганд шивнэхэд нөгөөгөөс нь сонсогдоно. Дараа нь хоолойгоо зөөлөн бариад «ммм» гэж дуулаарай. Юу мэдрэгдэв?'}
 ],
 examples:[
  {title:'Аянга хэр хол буув?',steps:['Дуу агаарт секундэд 340 м орчим явна. Гэрэл нь бидэнд бараг агшин зуур хүрнэ.','Гялсхийснээс 3 секундийн дараа дуу нь ирвэл 340 × 3 = 1 020 м. Энэ нь **1 км орчим**.']},
  {title:'Даралт яаж өсөв?',steps:['Хэнгэргийн хальсны талбай дөрөөний улныхаас 17 дахин том. Ижил хүч бага талбайд үйлчлэхэд даралт өснө. «Даралт ба гидравлик» хичээлийн цанатай аавын мөрийг санаарай.','Яснууд хөшүүрэг болж хүчийг 1,3 дахин өсгөнө. 17 × 1,3 = 22,1. Даралт **20 орчим дахин** өснө.']},
  {title:'Секундын мянганы нэг',steps:['Загварт хоёр чихний хооронд 0,2 м зай авлаа. Яг хажуугаас дуу ирэхэд зөрүү хамгийн их байна.','0,2 м ÷ 340 м/с ≈ 0,00059 секунд. Энэ нь ердөө **0,59 мс**.']},
  {title:'Хугацааг хоёр хуваая',steps:['Ажлын байрны загварт 85 дБ үед 8 цаг. Дуу **3 дБ-ээр** чангарвал хугацаа хоёр дахин багасна.','88 дБ үед 4 цаг, 91 дБ үед 2 цаг, 94 дБ үед 1 цаг. 97 дБ үед 30 минут, 100 дБ үед 15 минут.'],note:care}
 ],
 practice:{easy:games(0),mid:games(1),hard:games(2)},
 quiz:[
  choice('Хэнгэргийн хальс чичрэхэд аль яс түрүүлж хөдөлдөг вэ?',['Дөш','Алх','Дөрөө'],1,'Хальсанд алхны иш бэхлэгдсэн.'),
  choice('Дунгийн аль хэсэг өндөр дууг мэдэрдэг вэ?',['Төв хэсэг','Өргөн үзүүр','Бүх хэсэг адилхан'],1,ends),
  choice('Дуу зүүн чихэнд түрүүлж хүрвэл аль талаас ирсэн бэ?',['Зүүн','Баруун','Яг урдаас'],0,'Дуу ойр байгаа чихэнд эхэлж хүрнэ.'),
  choice('Дуу 3 дБ-ээр чангарвал загварын хугацаа яах вэ?',['Хоёр дахин уртасна','Хэвээр байна','Хоёр дахин багасна'],2,'85 дБ үед 8 цаг бол 88 дБ үед 4 цаг.'),
  choice('Хүний дунгийн үхсэн сормууслаг эс дахин ургах уу?',['Маргааш ургана','Дахин ургахгүй','Сарын дараа ургана'],1,damage)
 ],
 summary:['Агаарын чичиргээ хальс, ясаар дамжин дунгийн шингэнийг хөдөлгөнө. Сормууслаг эсүүд дохио үүсгэнэ.','Тархи хоёр чихэнд дуу хүрэх хугацааны өчүүхэн зөрүүг ялгадаг.',damage],
 glossary:[...parts.filter((_,i)=>i!==1&&i!==3).map(p=>p.slice(0,2)),['Дөрөө',tiny],['Сормууслаг эс','Дунгийн шингэний хөдөлгөөнийг мэдэрч дохио үүсгэдэг эс.'],['Герц','Давтамжийн нэгж. Секундэд нэг удаа чичирвэл 1 Гц.'],['Децибел','Дууны түвшнийг хэмжих нэгж. Товчилбол дБ.']],
 links:[{title:'Нүд яаж хардаг вэ?',url:'#/b-9-1'},{title:'Даралт ба гидравлик',url:'#/f-9-3'},{title:'Хүний биеийн эрхтэн тогтолцоо, тэдгээрийн үндсэн үүрэг',url:'#/b-2-2'},{title:'Хүний бие 3D',url:'bie.html'}]
};
