import {THREE as T,h,button,canvasTexture} from './kit.js';
import {V,mesh,ball,tube,glow,std,glassy,rng} from './parts.js';
import {sculpt,limb,smin} from './sculpt.js';
import {workshop} from './workshop.js';

const {PI:pi,sin,cos,abs,min,max}=Math;
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const num=(x,d=1)=>x.toFixed(d).replace('.',',');
const signed=x=>x<0?'−'+(-x):x?'+'+x:'0';
const names=['Нүдийг задал','Тодруул','Шил сонго','Сохор толбоо ол'];
const objects=['Уул · хол','Мод · 5 м','Ном · 25 см'];
const children=['Самбараа бүдэг хардаг','Холыг сайн хардаг','Нүд нь хурдан ядардаг'];
const warning='Нар руу хэзээ ч шууд харж болохгүй, нарны шил зүүсэн ч гэсэн.';
const doctor='Энэ бол загвар, эмчийн үзлэг биш. Самбар бүдэг харагдвал, толгой өвдвөл аав, ээждээ хэлээд нүдний эмчид үзүүлээрэй.';
export const parts=[
 ['Эвэрлэг бүрхэвч','Гэрлийг хамгийн түрүүнд хугалдаг тунгалаг хэсэг.','Гэрлийг хамгийн түрүүнд юу хугалдаг вэ?'],
 ['Солонгон бүрхэвч','Нүдний өнгөт хэсэг. Хүүхэн харааны хэмжээг өөрчилнө.','Хүүхэн харааны хэмжээг юу өөрчилдөг вэ?'],
 ['Хүүхэн хараа','Солонгон бүрхэвчийн голд гэрэл орох нүх бий.','Гэрэл нүдний аль нүхээр ордог вэ?'],
 ['Болор','Ойрыг харахад зузаарч, холыг харахад нимгэрнэ.','Номоо ойртуулахад юу зузаардаг вэ?'],
 ['Шилэнцэр бие','Болор, торлог хоёрын хоорондох тунгалаг цэлцэгнүүр.','Болор, торлог хоёрын завсрыг юу дүүргэдэг вэ?'],
 ['Торлог бүрхэвч','Гэрэл мэдэрдэг эсүүд энд дохио үүсгэнэ.','Гэрэл мэдэрдэг эсүүд аль хэсэгт байдаг вэ?'],
 ['Харааны мэдрэл','Торлогоос тархи руу дохио дамжуулна.','Нүднээс тархи руу юу дохио дамжуулдаг вэ?']
];
export const lengths=[17.915,17.6,17.294,17,16.716,16.44,16.176];
export const ratio=(a,b)=>(b/a)**2;
// Цэг ≈ завсрынхаа 3,5–4 дахин зайд алга болно. Том дэлгэцэд завсрыг 480 px-ээр хязгаарлаж, гарын зайд олддог болгоно.
export const marks=(left,w=0)=>{const half=w>600?min(41,24000/w):41;return left?[50+half,50-half]:[50-half,50+half];};
export const power=i=>Math.round((1000/17+[0,.2,4][i])*5)/5;
export function optics(P,i=0,L=17,pupil=4){
 const d=1000/(P-[0,.2,4][i]),blur=pupil*abs(d-L)/d;
 const clear=abs(P-(L===17?power(i):1000/L))<=.200001;
 return {P,L,d,blur,clear,where:clear?'яг торлог дээр':d<L?'торлогийн урд':'торлогийн ард'};
}

// Зүсэлтийн хавтгайг камер луу харуулж, биетийн орой бүрээр хүрээг олно.
export function fit(camera,root,w,height){
 camera.clearViewOffset();camera.aspect=w/height;camera.zoom=1;
 camera.updateProjectionMatrix();camera.updateMatrixWorld();root.updateMatrixWorld(true);
 const bounds=new T.Box3(),p=V(),m=new T.Matrix4();
 root.traverseVisible(o=>{
  if(!o.isMesh)return;
  const a=o.geometry.attributes.position;
  m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);
  for(let i=0;i<a.count;i++)bounds.expandByPoint(p.fromBufferAttribute(a,i).applyMatrix4(m));
 });
 const size=bounds.getSize(p),k=1.76/max(size.x,size.y),c=bounds.getCenter(p);
 camera.zoom=k;camera.setViewOffset(w,height,c.x*k*w/2,-c.y*k*height/2,w,height);
}

export function eye(scene,camera){
 scene.fog=null;
 const root=new T.Group(),model=new T.Group(),groups=parts.map(()=>new T.Group());
 root.rotation.x=-Math.atan(.25);root.add(model);model.add(...groups);scene.add(root);
 function add(i,geo,mat,x=0){
  const o=mesh(geo,mat,x);groups[i].add(o);return o;
 }
 const both={side:T.DoubleSide,roughness:.24};
 const shell=(i,r,m,end=2.53)=>add(i,new T.SphereGeometry(r,52,52,pi,pi,0,end).rotateZ(-pi/2),m);
 const white=std(0xf5faff,both),amber=std(0xff8739,{...both,emissive:0x753310});
 shell(5,1,white);
 shell(5,.933,amber);
 const rim=(r,R,m)=>add(5,new T.RingGeometry(r,R,96,1,-2.53,5.06),m);
 rim(.957,1,white);rim(.928,.957,glow(0xffc768));
 const cord=sculpt((x,y,z)=>smin(limb(x,y,z,.91,-.19,0,1.34,-.32,-.05,.129,.108),
  limb(x,y,z,1.32,-.32,-.05,1.64,-.26,-.12,.108,.115),.08),
  [.7,-.55,-.32],[1.84,.05,.21],.031,(p,n,c)=>{c.set(0xffb1a1).lerp(new T.Color(0xffdc70),.52+.45*cos(63*p.y+15*p.x));});
 add(6,cord,std(0xffffff,{vertexColors:true}));
 const sap=glow(0xffc46d),vessel=glow(0xc45437);
 function vein(angle,offset=0){
  const path=list(16,j=>{
   const t=j/15,a=-.21+t*angle+.04*sin(t*9),b=.13+t*(.72+offset)+.07*sin(12*t);
   return [.913*cos(a)*cos(b),.913*sin(a)*cos(b),-.913*sin(b)];
  });
  groups[5].add(tube(path,.012,vessel,22,6),tube(path.slice(0,6),.016,sap,12,6));
 }
 for(const a of [-1.8,-1,.58,1.24,2.1])vein(a,.3*cos(4*a));
 groups[5].add(ball(.082,sap,.874,-.19,-.12));
 const water=glassy(0x71ecff,.29);
 shell(4,.884,water,2.09);
 const cut=new T.Shape();
 cut.absarc(0,0,.883,-2.09,2.09,false);cut.closePath();
 add(4,new T.ShapeGeometry(cut,48),glassy(0x76dafa,.23));
 const lens=ball(1,glassy(0x9ffaff,.63),-.602);
 lens.scale.set(.159,.422,.422);groups[3].add(lens);
 groups[3].add(mesh(new T.TorusGeometry(.416,.014,8,60),glow(0xb2ffff),-.602).rotateY(pi/2));
 const tex=canvasTexture(512,512,c=>{
  const random=rng(42);
  c.fillStyle='#502813';c.fillRect(0,0,512,512);c.translate(256,256);
  for(let i=0;i<1600;i++){
   c.rotate(pi/800);c.strokeStyle=['#f6ad42ab','#57230a','#e7bd8180','#2e140c'][i%4];
   c.lineWidth=1+random()*3;c.beginPath();c.moveTo(random()*135,0);
   c.quadraticCurveTo(173,random()*19-10,227+random()*24,0);c.stroke();
  }
 });
 const iris=add(1,new T.RingGeometry(.15,.563,96),std(0xffffff,{map:tex,...both}),-.822);
 iris.rotateY(-pi/2);
 const pupil=add(2,new T.CircleGeometry(1,80),glow(0x080d20,{side:T.DoubleSide}),-.82).rotateY(-pi/2);
 groups[1].add(mesh(new T.TorusGeometry(.56,.019,10,72),std(0x372134),-.812).rotateY(pi/2));
 const cap=add(0,new T.SphereGeometry(.58,60,30,0,2*pi,0,pi/2),glassy(0xd2faff,.18),-.827);
 cap.rotateZ(pi/2);cap.scale.y=.48;
 const glint=ball(1,glow(0xffffff,{transparent:true,opacity:.87}),-1.07,.225,.15);
 glint.scale.set(.014,.077,.045);groups[0].add(glint);
 groups[0].add(tube(list(15,j=>[-1.015,.43*cos(.15+j*.08),.43*sin(.15+j*.08)]),.013,glow(0xedffff)));
 groups.forEach((g,i)=>g.traverse(o=>{o.userData.part=i;}));
 const ray=new T.Raycaster();
 let key,diameter;
 return {root,model,
  draw(w,height,angle,gap,D,selected){
   if(D!==diameter){
    const attr=iris.geometry.attributes.position,r=D/24;
    for(let j=0;j<=96;j++)attr.setXYZ(j,r*cos(j*pi/48),r*sin(j*pi/48),0);
    attr.needsUpdate=true;pupil.scale.setScalar(r);diameter=D;
   }
   const k=[w,height,angle,gap,selected].join();
   if(k===key&&camera.zoom===root.userData.zoom)return;
   key=k;model.rotation.y=angle;
   groups.forEach((g,i)=>{
    g.position.x=[-2.15,-1.52,-1.52,-.94,-.36,.9,1.36][i]*gap;
    g.traverse(o=>{
     const m=o.material;if(!m)return;
     m.userData.base??=m.color.clone();m.color.copy(m.userData.base);
     if(i===selected)m.color.lerp(new T.Color(0x53ffbb),.54);
    });
   });
   fit(camera,root,w,height);root.userData.zoom=camera.zoom;
  },
  point(i){
   const anchor=[[-1.10,0,0],[-.822,.43,0],[-.82,0,0],[-.60,-.24,.2],[.14,-.12,0],[.69,.62,0],[1.36,-.31,-.05]][i];
   return V(...anchor).applyMatrix4(groups[i].matrixWorld).project(camera);
  },
  pick(x,y){
   ray.setFromCamera({x:2*x-1,y:1-2*y},camera);
   const hits=ray.intersectObject(model).map(h=>h.object.userData.part);
   // Тунгалаг эвэрлэгийн цаадах солонгон бүрхэвч, нүхийг шууд сонгоно.
   return hits[0]===0&&[1,2].includes(hits[1])?hits[1]:hits[0];
  }
 };
}


// Юм хүртэлх зайг шахаж, болороос цааших зайг ижил хэмжээсээр зурна.
const red='#ff574d',blue='#218aff';
const path=(d,fill,stroke='none',w=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const line=(pts,c,w)=>path('M'+pts.join(' L'),'none',c,w);
const svg=(box,s)=>'<svg width="100%" height="100%" viewBox="'+box+'" aria-hidden="true">'+s+'</svg>';
function picture(i){
 return [
  path('M2 108L53 5L106 108Z','#699aeb')+path('M53 5L76 50L52 38L37 58L27 57Z','white')+path('M53 39L106 108H73Z','#425abb'),
  path('M48 110V52H60V110Z','#c88848')+path('M54 4L83 48H71L95 78H14L36 48H24Z','#28c997')+path('M54 4V78H95L71 48H83Z','#159774'),
  path('M17 5H93V106H17Q6 99 12 90V17Z','#ff7555','#762f49',4)+path('M24 5V93H89V103H18Q8 99 19 93Z','#fff6cb')+path('M36 23H81V44H36Z','#ffda61')+path('M65 91V111L72 105L79 111V91Z','#1b9bdd'),
  '<rect x="1" y="5" width="108" height="100" rx="6" fill="#104945" stroke="#eeae6e" stroke-width="4"/><text x="55" y="69" font-size="40" textLength="96" lengthAdjust="spacingAndGlyphs" text-anchor="middle" font-weight="bold" fill="white">А Б В</text>'
 ][i];
}
// Миллиметрийн зөрүү утсанд үл мэдэгдэх тул 2,2 дахин томруулж зурна (17 мм нь хэвээр).
export const shown=m=>284+(17+(m-17)*2.2)*9.6;
export function rays(f,sign,edge,G=0){
 const top=sign*56,u=edge*27,v=-sign*31;
 const focus=shown(f.d),retina=shown(f.L);
 const z=retina>focus?retina:focus;
 const at=x=>u+(v-u)*(x-284)/(focus-284);
 const entry=top*.09+u*1.17;
 const glass=top+(entry-top)*134/177+edge*G*2.1;
 return {focus,retina,v,points:[[55,top],[189,glass],[232,entry],[284,u],[z,at(z)]]};
}
function section(i,f,G){
 const r=rays(f,1,1),x=r.retina,w=13+(f.P-G-58.8)*1.3;
 const eye='M247 -62C310 -161 '+(x+4)+' -103 '+(x+4)+' 0S310 161 247 62Q201 0 247 -62Z';
 let s='<defs><radialGradient id="gel"><stop stop-color="#ceeaff"/><stop offset="1" stop-color="#6ebace"/></radialGradient></defs>';
 s+=path(eye,'url(#gel)','#f1f6ff',14);
 s+=path('M329 -104C'+(x-24)+' -104 '+x+' -65 '+x+' -31V31C'+x+' 65 '+(x-24)+' 104 329 104','none','#ed8234',9);
 s+=path('M248 -62Q201 0 248 62Q232 0 248 -62','#79ddf8','#e1ffff',4);
 for(const d of [-1,1]){
  s+=line([[257,d*68],[258,d*34]],'#613919',14)+line([[252,d*68],[253,d*34]],'#cd8234',4);
  s+=path('M304 '+d*97+'Q370 '+d*88+' 410 '+d*61,'none','#f6ffff88',4);
 }
 s+='<ellipse cx="284" rx="'+w+'" ry="53" fill="#85ffff" stroke="#3088a2" stroke-width="3"/>';
 s+=path('M282 -43Q'+(284-w*1.45)+' -5 282 42','none','#f6ffff',4);
 if(G){
  const a=G>0?3:13,b=G>0?17+G*2:4+G*2;
  s+=path(`M${189-a} -64Q${189-b} 0 ${189-a} 64h${2*a}Q${189+b} 0 ${189+a} -64Z`,'#a8faff','#3fbadc',3);
 }
 s+='<g transform="translate(0 -55)" style="filter:blur('+(i===3&&!f.clear?min(7,2+f.blur*24):0)+'px)">'+picture(i)+'</g>';
 for(const d of [-1,1]){
  const c=d<0?red:blue;   // SVG-д y доош өсдөг: d<0 нь орой
  for(const e of [-1,1]){
   const a=rays(f,d,e,G);
   s+=line(a.points,c+'49',9)+line(a.points,c,3);
  }
  s+=dot(55,56*d,5,c)+dot(r.focus,-31*d,6,c);
 }
 return svg('-12 -121 500 242',s);
}
function opticsUI(el,i,f,G=0){
 const blur=f.clear?0:min(5,.8+f.blur*14);
 const preview=(label,flip)=>h('div',null,label,h('div',{class:'eye-mini',style:'transform:rotate('+flip+'deg);filter:blur('+blur+'px)'}));
 const a=preview('Торлог дээр',180),b=preview('Тархинд',0);
 for(const p of [a,b])p.lastChild.innerHTML=svg('-5 -4 120 120',picture(i));
 const board=h('div',{class:'eye-board'});
 board.innerHTML=section(i,f,G);
 const detail=h('div',null,'Томруулбал',h('div',{class:'eye-detail'}));
 const x=66+max(-45,min(45,(f.d-f.L)*53));
 const beam=d=>line([[0,34+d*34],[x,34],[132,34-d*34*(132-x)/x]],red,3);
 detail.lastChild.innerHTML=svg('0 0 132 68',line([[66,0],[66,68]],'#ffad42',7)+beam(1)+beam(-1)+dot(x,34,5,'white'));
 el.replaceChildren(h('div',{class:'eye-pair'},a,detail,b),board);
}

const light=[8,4,2],signs=['Хотгор (−)','Шил хэрэггүй','Гүдгэр (+)','Бараан шил'];
const route=[0,2,3,4,5];
function puzzle(R,level){
 const type=R.int(0,3),pick=a=>a[R.int(0,a.length-1)];
 const g={type};
 let q,choices,why,answer,art;
 if(type===0){
  const i=g.i=R.int(0,6);
  q=parts[i][2];answer=parts[i][0];why=answer+'. '+parts[i][1];
  const start=R.int(1,4);
  choices=[answer,...list(3,j=>parts[(i+start+j)%7][0])];
  art=show=>{
   const p=[[55,60],[75,32],[75,60],[100,60],[153,60],[207,38],[248,75]][i];
   return '<ellipse cx="143" cy="60" rx="86" ry="53" fill="#a5e2f6" stroke="white" stroke-width="6"/>'+
    path('M172 10Q273 60 172 110','none','#ff963c',10)+line([[223,68],[269,83]],'#ffd473',13)+
    path('M75 26V48M75 72V94','none','#6e400c',10)+'<ellipse cx="100" cy="60" rx="11" ry="32" fill="white"/>'+
    (show?dot(...p,11,'#163057')+dot(...p,7,'#49ffbf'):'');
  };
 }else if(type===1){
  const G=g.G=R.int(-level-1,level+1),f=optics(58.82,0,lengths[G+3]);
  q='Холоос ирэх туяа '+f.where+' уулзана. Ямар шил сонгох вэ?';
  choices=signs.slice();answer=choices[1+Math.sign(G)];
  why=G<0?'Хотгор шил туяаг сарниулж, уулзах цэгийг цаашлуулна.':G?'Гүдгэр шил туяаг цуглуулж, уулзах цэгийг наашлуулна.':'Туяа торлог дээр уулзаж байгаа тул шил хэрэггүй.';
  art=show=>{
   const x=215+(show?0:Math.sign(G)*33);
   return line([[215,8],[215,112]],'#ffb850',8)+[-1,1].map(d=>
    line([[18,60+d*30],[68,60+d*30],[100,60+d*(30-(show?Math.sign(G)*8:0))],[x,60],[274,60-d*30*(274-x)/(x-100)]],'#7beaff',3)).join('')+dot(x,60,6,'white');
  };
 }else if(type===2){
  const pair=pick([[2,4],[4,8],[2,6],[2,8]].slice(0,level+2));
  const [a,b]=level&&R.int(0,1)?pair.reverse():pair;
  Object.assign(g,{a,b});
  const k=max(a,b)/min(a,b),word=a<b?'ихэснэ':'багасна';
  q='Ижил гэрэлд хүүхэн харааны голч '+a+' мм байснаа '+b+' мм болов. Орох гэрэл яаж өөрчлөгдөх вэ?';
  choices=[k,k*k].flatMap(n=>['ихэснэ','багасна'].map(t=>n+' дахин '+t));
  answer=k*k+' дахин '+word;why='Голч '+k+' дахин '+word+'. Талбай '+k+' × '+k+' = '+k*k+' дахин '+word+'.';
  art=show=>[a,b].map((n,i)=>{
   const x=80+160*i;
   const m=n/min(a,b);
   return dot(x,60,57,'#bd7843')+dot(x,60,6*n,'#070c1d')+
    (show?list(m*m,j=>dot(x+(j%m-(m-1)/2)*12,60+(Math.floor(j/m)-(m-1)/2)*12,4,'#ffe387')).join(''):'');
  }).join('');
 }else{
  const n=g.n=R.int(0,2),p=route.slice(n,n+3).map(j=>parts[j][0]);
  q='Нүдэнд орсон гэрэл эдгээр хэсгээр ямар дарааллаар дамжих вэ?';
  choices=['012','102','210','021'].map(s=>[...s].map(j=>p[j]).join(' → '));
  answer=choices[0];why='Гэрэл эхлээд эвэрлэг бүрхэвчээр нэвтэрч, хүүхэн хараагаар болорт хүрнэ. Шилэнцэр биеэр дамжаад торлогт тусна.';
  art=show=>line([[30,60],[290,60],[273,47]],'#ffe487',4)+p.map((t,i)=>dot(60+i*99,60,31,'#196982')+'<text x="'+(60+i*99)+'" y="67" font-size="22" text-anchor="middle" fill="white">'+(show?t[0]:'?')+'</text>').join('');
 }
 function diagram(){
  const el=h('div',{class:'wire-graph'});
  let tries=0;
  function draw(v){
   el.innerHTML=svg('0 0 320 120',art(!!v));
   if(v)el.append(h('div',{'aria-live':'polite'},why+(v!==answer&&++tries<3?' Зургаа хараад дахин сонгоорой.':'')));
  }
  el.reveal=draw;draw();return el;
 }
 return {type:'choice',q,choices,answer,diagram,g,hints:[['Нүдний зүсэлтийг санаарай.','Туяаг цуглуулах уу, сарниулах уу?','Голчийг талбайтай холбоорой.','Торлогт гэрэл хамгийн сүүлд хүрнэ.'][type],why],solution:[why,answer]};
}
const games=l=>list(3,i=>({key:'emh'[l]+(i+1),title:'Нүдний эмч',gen:R=>puzzle(R,l)}));

function mount(ctx){
 const {panel,completeLab}=ctx;
 let release;
 const dispose=workshop([{ask:'',label:''}],({stage,scene,overlay,camera,reduced,sfx})=>{
  const wrap=stage.parentElement,view=eye(scene,camera);
  wrap.classList.add('wire-view');
  wrap.classList.add('eye-view');
  wrap.before(h('style',null,`
   .lab:has(.eye-view) :is(.identity-card,.btn){min-height:44px;font-size:14px;overflow-wrap:normal}
   .lab:has(.eye-view) .identity-card{padding:4px 13px 4px 3px;font-size:13px;white-space:nowrap}
   .lab:has(.eye-view) .identity-pick{margin:5px 0}
   .lab:has(.eye-view) .wire-row button{line-height:1.15;padding:4px 2px}
   .lab:has(.eye-view) button{scroll-margin-top:123px}
   .lab:has(.eye-view) button:focus-visible{outline:3px solid #243abe;outline-offset:1px}
   .eye-view{width:100%;scroll-margin-top:122px}
   .eye-view .stage-ui{font:bold 13px/1.35 system-ui;color:white}
   .eye-pair{position:absolute;top:2%;width:100%;height:27%;display:grid;grid-template-columns:repeat(3,1fr);text-align:center;white-space:nowrap}
   .eye-pair>div{min-height:0;min-width:0}
   .eye-mini,.eye-detail{height:calc(100% - 20px);margin:2px auto}
   .eye-mini{min-width:0}
   .eye-detail{width:90%;background:#0e1c34;border-radius:12px;overflow:hidden}
   .eye-board{position:absolute;inset:30% 2% 1%}
   .eye-view[data-mode="3"]{aspect-ratio:2.5;min-height:148px;max-height:300px}
   .eye-view[data-mode="3"] .stage-ui{background:white}
   .eye-tag{position:absolute;left:6px;top:6px;white-space:nowrap;background:#101c37f5;border-radius:10px;padding:3px 9px}
   .eye-pin{position:absolute;inset:0}
   .eye-view:focus-within,.lab:has(.eye-view) input:focus-visible{outline:3px solid #243abe}
   .eye-view:is([data-mode="1"],[data-mode="2"],[data-mode="3"]) canvas{opacity:0}
   .eye-view[data-mode="0"] canvas{cursor:grab}
   .lab:has(.eye-view) .wire-value{white-space:pre-line}
   .lab:has(.eye-view) .wire-row{align-items:center;gap:4px}
   .lab:has(.eye-view) .wire-row button{white-space:nowrap;font-size:13px}
   .lab:has(.eye-view) input{min-width:0;flex:1;height:44px;accent-color:var(--accent);margin:0}
   .eye-view[data-mode="3"]{width:calc(100% + 32px);max-width:none;margin-left:-16px}
   @media(min-width:1000px){
    .l-grid:has(.eye-view[data-mode="3"]){grid-template-areas:"lab lab" "practice ideas" "practice ex" "quiz ex" "mist sum"}
    .lab:has(.eye-view[data-mode="3"]) .identity-cards{grid-template-columns:repeat(4,minmax(0,1fr))}
    .lab:has(.eye-view[data-mode="3"]) .wire-panel{width:min(100%,600px);margin:auto}
   }
   @media(max-width:719px){
    .lab:has(.eye-view) .card-head span{display:none}
    .lab:has(.eye-view) .lab-aav{margin:4px 0;font-size:14px}
    .lab:has(.eye-view) .aav-img{width:48px;height:48px}
    .lab:has(.eye-view) .bubble{padding:6px 9px}
   }
   @media(max-width:719px) and (max-height:700px){
    .eye-view{min-height:225px;max-height:235px}
   }
   @media(orientation:landscape) and (max-height:540px) and (min-width:620px){
    .lab:has(.eye-view){display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,1fr);column-gap:10px;align-items:start}
    .lab:has(.eye-view)>:is(.card-head,.lab-aav,.identity-pick){grid-column:1/-1}
    .lab:has(.eye-view) .identity-cards{grid-template-columns:repeat(4,minmax(0,1fr))}
    .lab:has(.eye-view[data-mode="3"]){display:block}
    .eye-view{min-height:220px;height:min(340px,calc(100svh - 134px));margin:0}
    .eye-view:not([data-mode="3"]){max-width:max(330px,calc(150svh - 201px));justify-self:center}
    .eye-view[data-mode="3"]{height:150px}
    .lab:has(.eye-view) .wire-panel{gap:2px!important}
    .lab:has(.eye-view) .wire-ask{font-size:14px!important}
   }`));
  overlay.replaceChildren();overlay.setAttribute('aria-live','off');
  const cards=h('div',{class:'identity-cards wire-cards'}),progress=h('span'),live=h('div',{class:'wire-live',role:'status'});
  wrap.before(h('div',{class:'identity-pick'},h('h3',null,'Туршилт',progress),cards,live));
  panel.classList.add('wire-panel');
  panel.style.gap='5px';
  const key='lab-b-9-1-work',done='lab-b-9-1-done',passed=new Set();
  const modes=[{mode:0,n:0,id:-1,gap:0,light:1,angle:55},
   {mode:1,n:0,id:0,p:10},
   {mode:2,n:0,id:0,a:-roll(),b:roll(),glass:0,chosen:0},
   {mode:3,n:0,left:0}];
  function roll(){return 1+Math.floor(Math.random()*3);}
  try{
   const saved=JSON.parse(localStorage.getItem(key));
   const ranges=[{n:7,id:[-1,6],gap:100,light:2,angle:[-314,314]},
    {n:3,id:2,p:50},{n:7,id:2,a:[-3,-1],b:[1,3],glass:[-3,3],chosen:1},{n:2,left:1}];
   ranges.forEach((r,i)=>{
    for(const [k,limit] of Object.entries(r)){
     const v=saved?.[i]?.[k],[a,b]=Array.isArray(limit)?limit:[0,limit];
     if(Number.isInteger(v)&&v>=a&&v<=b)modes[i][k]=v;
    }
   });
   for(const i of JSON.parse(localStorage.getItem(done)||'[]'))if([0,1,2,3].includes(i))passed.add(i);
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
  const extra=h('small');
  const note=h('div',{style:'font-size:14px;line-height:1.4'});
  let s,buttons,update,repeat,delay,down,turn,select,marker,seen=0,elapsed=2,D=light[modes[0].light];
  function stop(){repeat=null;}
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
    const begin=()=>{repeat=run;delay=.36;run();};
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

  const range=(label,a,b,step,value,fn)=>h('input',{type:'range','aria-label':label,min:a,max:b,step,value,
   oninput:e=>{fn(+e.target.value);refresh();}});
  const options=(arr,id,fn,test)=>arr.map((t,i)=>btn(t,'eye-'+id,()=>fn(i),()=>test(i)));
  function anatomy(){
   const order=[0,2,1,3,5,6,4],tag=h('div',{class:'eye-tag'}),pin=h('div',{class:'eye-pin'});
   overlay.append(pin,tag);
   let last;
   marker=(w,height)=>{
    if(s.id<0)return;
    const k=[s.id,w,height,s.angle,s.gap].join();if(k===last)return;
    last=k;
    const p=view.point(s.id),x=(1+p.x)*w/2,y=(1-p.y)*height/2;
    const pts=[[37,25],[37,39],[x,y]];
    pin.innerHTML=svg('0 0 '+w+' '+height,line(pts,'#132541',4)+line(pts,'#fff9a0',2)+dot(x,y,5,'#132541')+dot(x,y,3,'#fff9a0'));
   };
   let feedback='';
   select=i=>{
    s.id=i;feedback='';
    if(s.n===7)return;
    if(order[s.n]===i){
     feedback='✓ ';s.n++;
     if(s.n===7)pass();else sfx.ok();
    }else{feedback='Дахин сонгоорой. ';sfx.bad();}
   };
   const keys=options(['Эвэрлэг','Солонгон','Хүүхэн хараа','Болор','Шилэнцэр','Торлог','Мэдрэл'],'part',select,i=>s.id===i);
   keys.forEach((b,i)=>b.setAttribute('aria-label',parts[i][0]));
   const slider=range('Задлах',0,100,1,s.gap,v=>s.gap=v);
   const explode=btn('Задлах','eye-open',()=>{
    s.gap=s.gap?0:100;s.angle=45;slider.value=s.gap;
   });
   const lamps=options(['Харанхуй','Өрөө','Нар'],'lamp',i=>s.light=i,i=>s.light===i);
   const label=h('strong',{style:'font-size:13px'},'Гэрэл');
   panel.append(row(explode,slider),row(label,...lamps),read,row(...keys.slice(0,3)),row(...keys.slice(3)),note);
   keys[2].style.flex='1.3';keys[4].style.flex='1.4';explode.style.flex='0 0 86px';
   extra.textContent='Нүдний загварыг чирж эсвэл баруун, зүүн сумаар эргүүлээрэй. Хэсгийг нь эсвэл нэрийг нь товшоорой.';
   update=()=>{
    const d=light[s.light],p=parts[s.id];
    explode.textContent=s.gap?'Угсрах':'Задлах';
    tag.textContent=p?p[0]:'Чирж эргүүлээрэй';
    ask.textContent=s.n===7?'✓ Долоон хэсгийг оллоо! «Тодруул» картыг сонгоорой.':(s.n+1)+'/7 · '+parts[order[s.n]][2];
    read.textContent='Хүүхэн хараа · '+d+' мм\n'+'Нүхний талбай 2 мм үеийнхээс × '+ratio(2,d);
    note.textContent=p?feedback+p[0]+'. '+p[1]:'Гэрлээ солиод нүхний хэмжээг ажиглаарай. Ижил гэрэлтүүлэгт нүх томрох тусам орох гэрэл нэмэгдэнэ.';
   };
  }
  const message=f=>'Туяа '+f.where+' уулзана. '+(f.clear?'✓ Тод':'Бүдэг');
  function focus(){
   const slide=range('Нүдний хугалах хүч',58.8,68.8,.2,58.8+s.p/5,v=>set(Math.round((v-58.8)*5)));
   const targets=options(objects,'object',i=>{s.id=i;},i=>i===s.id);
   const model=()=>optics((294+s.p)/5,s.id);
   function set(n){
    s.p=min(50,max(0,n));slide.value=(294+s.p)/5;
    if(model().clear&&s.id===s.n){
     stop();s.n++;if(s.n===3)pass();else sfx.ok();
    }
   }
   const adjust=d=>btn(d>0?'Зузаалах':'Нимгэлэх','eye-adjust',()=>set(s.p+d),false,true);
   panel.append(row(...targets),read,row(h('strong',null,'Болор'),slide),row(adjust(-1),adjust(1)),note);
   extra.textContent='Загварын тоо · Юмны оройгоос улаан туяа, ёроолоос нь хөх туяа гарна. Торлог, уулзах цэгийн зөрүүг 2,2 дахин томруулж зурсан. Торлог дээрх дүрс доошоо харна.';
   update=()=>{
    const f=model();
    opticsUI(overlay,s.id,f);
    targets.forEach((b,i)=>b.textContent=(i<s.n?'✓ ':'')+objects[i]);
    ask.textContent=s.n===3?'✓ Гурвууланг нь тодрууллаа! «Шил сонго» картыг сонгоорой.':
     s.n!==s.id?'«'+objects[s.n]+'» товчийг дараарай.':
     f.clear?'Дүрс тод байна. «Зузаалах» эсвэл «Нимгэлэх» товчийг нэг удаа дарж үзээрэй.':
     '«'+objects[s.id]+'» дүрсийг тодруулаарай. «Зузаалах», «Нимгэлэх» товчийг удаан дарж болно.';
    read.textContent='Нүд · '+num(f.P)+' диоптр\n'+message(f);
    note.textContent='Болороос торлог хүртэл 17 мм. Туяа болороос '+num(f.d,2)+' мм зайд уулзана. '+
     (f.clear?'«Торлог дээр», «Тархинд» хоёр дүрсийг харьцуулаарай.':f.d<17?'Болорыг нимгэлээрэй.':'Болорыг зузаалаарай.');
   };
  }
  function glasses(){
   const cards=options(['Урт','Хэвийн','Богино'],'child',i=>{s.id=i;s.glass=s.chosen=0;},i=>i===s.id);
   const face=h('div',{style:'flex:0 0 50px;height:50px'});
   const values=list(7,i=>i-3),L=()=>lengths[[s.a,0,s.b][s.id]+3];
   const model=()=>optics(58.82+s.glass,0,L());
   const keys=options(values.map(signed),'glass',j=>{
    s.glass=values[j];s.chosen=1;
    if(model().clear){
     s.n|=1<<s.id;if(s.n===7)pass();else sfx.ok();
    }else sfx.bad();
   },j=>s.chosen===1&&values[j]===s.glass);
   keys.forEach((b,i)=>b.setAttribute('aria-label',signed(values[i])+' диоптр'));
   const again=btn('Шинэ даалгавар','eye-new',()=>{
    s.n=s.id=s.glass=s.chosen=0;s.a=-roll();s.b=roll();
   });
   panel.replaceChildren(row(face,ask),row(h('strong',{style:'font-size:13px'},'Нүдний алим'),...cards),read,row(...keys.slice(0,4)),row(...keys.slice(4)),note,row(again));
   extra.textContent=doctor;
   update=()=>{
    const f=model(),next=cards.findIndex((_,i)=>!(s.n&1<<i));
    opticsUI(overlay,3,f,s.glass);
    const hair=['M6 29Q-1 3 32 2Q61 2 58 30L45 14Q38 23 6 29','M5 35Q-2 1 32 1T59 36L49 18L39 24L32 16L11 22Z','M4 31Q2 10 17 10Q27 -5 46 7Q62 9 60 36L51 22L37 17L29 23L14 18Z'];
    face.innerHTML=svg('0 0 64 64',dot(32,32,31,['#d5eaf9','#f9d999','#92e1cc'][s.id])+dot(32,33,25,'#ffc796')+path(hair[s.id],'#392433')+
     [21,43].map(x=>dot(x,33,3,'#221628')+(s.glass?'<circle fill="none" stroke="#344973" stroke-width="3" cx="'+x+'" cy="33" r="10"/>':'')).join('')+
     path(f.clear?'M24 46Q32 54 40 46':'M25 49Q32 44 39 49','none','#94432b',3));
    ask.textContent=children[s.id]+'. '+(next<0&&f.clear?'✓ Гурван хүүхдэд тохирохыг нь оллоо!':
     f.clear&&s.chosen?'«'+['Урт','Хэвийн','Богино'][next]+'» товчийг дараарай.':'Шил сонгоорой. Шил хэрэггүй бол 0 дээр дараарай.');
    read.textContent='Шил · '+signed(s.glass)+' диоптр\n'+message(f);
    note.textContent='Загварын тоо · Болороос торлог хүртэл '+num(f.L,3)+' мм. '+
     (s.glass<0?'Хотгор шил туяаг сарниулна. ':s.glass>0?'Гүдгэр шил туяаг цуглуулна. ':'')+
     (!f.clear?(f.d<f.L?'Одоогийнхоос бага тоо сонгоорой.':'Одоогийнхоос их тоо сонгоорой.'):'Самбарын үсэг тод харагдана.');
    cards.forEach((b,i)=>b.textContent=(s.n&1<<i?'✓ ':'')+['Урт','Хэвийн','Богино'][i]);
   };
  }
  function blind(){
   let retry=false;seen=0;
   const side=options(['Баруун нүдээр','Зүүн нүдээр'],'side',i=>{s.left=i;s.n=0;retry=false;},i=>i===s.left);
   const found=btn('Цэг алга болсон!','eye-found',()=>{
    if(s.n===1)pass();s.n=(s.n+1)%3;retry=false;
   },true);
   const again=btn('Олдсонгүй, дахин','eye-retry',()=>{retry=true;if(s.n===2)s.n=0;});
   const mini=h('div',{style:'flex:0 0 76px'});
   mini.innerHTML=svg('0 0 110 86',dot(43,43,41,'#9cd6ee')+line([[75,60],[105,72]],'#e9a435',14)+
    path('M44 5Q90 14 79 54M72 68L54 79','none','#c25a1b',6)+dot(77,60,6,'#61316f'));
   panel.append(row(...side),row(found,again),read,row(mini,note));
   note.textContent='Харааны мэдрэл гардаг хэсэгт гэрэл мэдэрдэг эс байхгүй. Энэ бол сохор толбо.';
   extra.textContent='Утсаа хөндлөн баривал тэмдгүүдийн завсар холдоно. Харах зай хүн бүрд өөр байж болно.';
   update=()=>{
    seen=stage.clientWidth;
    const [a,b]=marks(s.left,seen);
    overlay.innerHTML='<svg width="100%" height="100%" aria-hidden="true">'+
     (s.n?list(9,j=>'<line x1="0" x2="100%" y1="'+(30+5*j)+'%" y2="'+(30+5*j)+'%" stroke="#3876b8" stroke-width="3"/>').join(''):'')+
     '<svg x="'+a+'%" y="50%" overflow="visible">'+dot(0,0,19,'white')+path('M-13 0H13M0 -13V13','none','black',5)+'</svg>'+
     '<circle cx="'+b+'%" cy="50%" r="9" fill="black"/></svg>';
    ask.textContent=s.n===2?'Цэг алга болсон газарт юу харагдав?':
     (s.left?'Баруун':'Зүүн')+' нүдээ гараараа таглаарай. '+(s.left?'Зүүн':'Баруун')+' нүдээрээ + руу хараарай.';
    read.textContent=retry?'+ руу харсан хэвээр зайгаа аажуухан өөрчлөөрэй. Дэлгэцээс холдоод үзээрэй.':
     ['Дэлгэцээс '+(seen>600?60:30)+' см орчмын зайд байгаад, цэг алга болтол аажуухан ойртоорой.','Зураасан дээрх цэгийг дахин алга болгоорой.','Зураас үргэлжилсэн мэт санагдав уу? Тархи дутуу хэсгийг нөхөж зурдаг.'][s.n];
    found.textContent=s.n===2?'Дахин эхлэх':'Цэг алга болсон!';
   };
  }
  const canvas=stage.querySelector('canvas');
  canvas.addEventListener('keydown',e=>{
   if(!s.mode&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();rotate(s.angle+(e.key==='ArrowLeft'?-12:12));save();
   }
  });
  function rotate(a){s.angle=((Math.round(a)+314)%628+628)%628-314;}
  function choose(i){
   stop();down=null;elapsed=2;buttons=[];s=modes[i];
   view.root.visible=!i;wrap.setAttribute('data-mode',i);
   canvas.tabIndex=i?-1:0;canvas.style.clipPath='';
   canvas.setAttribute('aria-label','Зүүн, баруун сумаар загварыг эргүүлээрэй');
   overlay.replaceChildren();panel.replaceChildren(ask);
   [anatomy,focus,glasses,blind][i]();
   panel.append(extra,h('small',null,'Дөрвөн туршилтыг дуусгаад од аваарай.'));
   status();refresh();
  }
  return {start(){
   choose(0);
   if(!reduced){elapsed=0;D=8;}
  },touch(x,y,type){
   if(s.mode)return;
   if(type==='pointerdown'){down=[x,y];turn=s.angle;return;}
   if(!down)return;
   if(abs(x-down[0])>.015)rotate(turn+420*(x-down[0]));
   if(type==='pointerup'){
    if(Math.hypot(x-down[0],y-down[1])<.02){
     const i=view.pick(x,y);if(i!=null)select(i);
    }
    down=null;refresh();
   }
  },tick(dt){
   if(repeat&&(delay-=dt)<=0){delay=.103;repeat();}
   if(s.mode===3&&stage.clientWidth!==seen)refresh();
   if(s.mode)return;
   if(elapsed<2){
    elapsed=min(2,elapsed+dt);
    const lid=max(0,1-abs(elapsed-.56)/.19);
    canvas.style.clipPath=lid?'ellipse(78% '+(75*(1-lid*lid))+'% at 50% 50%)':'';
   }
   const d=light[s.light];
   D=reduced?d:D+(d-D)*min(1,dt*(d>D?1.9:5));
   if(abs(d-D)<.01)D=d;
   const w=stage.clientWidth||1,height=stage.clientHeight||1;
   view.draw(w,height,s.angle/100,s.gap/100,D,s.id);
   marker(w,height);
  }};
 })(ctx);
 return ()=>{release();dispose();};
}

const choice=(q,choices,i,explain)=>({type:'choice',q,choices,answer:choices[i],explain});
export default {
 id:'b-9-1',title:'Нүд яаж хардаг вэ?',chapter:'Нэмэлт лаб',
 intro:'Чиний яг одоо уншиж байгаа энэ үг нүдний чинь торлог дээр доошоо харж буудаг гэвэл итгэх үү?',
 goals:['Гэрэл нүдний аль хэсгээр дамждагийг олох','Болор, шил хоёр туяаг яаж хугалдгийг турших','Өөрийнхөө сохор толбыг олох'],
 lab:{mount,controls:'Картаа сонгоод туршаарай',hint:'⚠ **Нар руу шууд харж болохгүй.**',alt:'Нүдний зүсэлт. Гэрлийн замыг дагаж, болор болон шилийг тохируулаарай.'},
 concepts:[
  {icon:'👁️',title:'Нүдэнд гэрэл яаж ордог вэ?',text:'Нүдний өмнөх тунгалаг цонх нь **эвэрлэг бүрхэвч**. Нүдний гэрэл хугалах хүчний ойролцоогоор 2/3 нь эвэрлэг бүрхэвчид, 1/3 нь болорт ногдоно. Насанд хүрсэн хүний нүдний алим ойролцоогоор 24 мм голчтой.'},
  {icon:'🟤',title:'Хүүхэн хараа яагаад томордог вэ?',text:'Хүүхэн хараа бол **нүх**. Гэрэл ихсэхэд солонгон бүрхэвч нүхийг хурдан жижгэрүүлнэ. Харанхуйд нүх аажмаар томорно. Загварт хүүхэн харааны голч 2–8 мм.'},
  {icon:'🌲',title:'Модны оройн дүрс хаана буух вэ?',text:'Модны оройгоос ирсэн улаан туяа торлогийн доод хэсэгт, ёроолоос ирсэн хөх туяа дээд хэсэгт хүрнэ. **Дүрс доошоо харна.** Харааны мэдрэл дохиог тархинд хүргэнэ. Тархи дохиог тайлдаг тул бид модыг зөв хардаг.'},
  {icon:'📖',title:'Харцаа уулнаас ном руу шилжүүлбэл яах вэ?',text:'Ойрын номоос ирэх туяа холын уулынхаас илүү сарнисан байдаг. Болор **зузаарч**, туяаг илүү хүчтэй хугална. Уул руу харахад болор нимгэрнэ. Энэ үед эвэрлэг бүрхэвчийн хэлбэр өөрчлөгдөхгүй.'},
  {icon:'👓',title:'Яагаад хоёр өөр шил хэрэгтэй вэ?',text:'Нүдний алим урт бол холоос ирэх туяа торлогийн урд уулзана. Хотгор шил (−) туяаг сарниулна. Нүдний алим богино бол ойрыг харахад нүд хурдан ядарч болно. Гүдгэр шил (+) туяаг цуглуулна.'},
  {icon:'🧠',title:'Цэг хаачив?',text:'Харааны мэдрэл гардаг хэсэгт гэрэл мэдэрдэг эс байхгүй. Цэгийн дүрс яг тэнд буувал цэг харагдахгүй. Тархи эргэн тойрных нь дүрсээр дутууг нөхдөг тул зураас тасраагүй мэт харагдана.'}
 ],
 facts:[
  {label:'Шөнийн хараа',text:'Торлогт 120 сая орчим **савх хэлбэртэй эс** бий. Бүдэг гэрэлд тэд ажилладаг ч өнгө ялгахгүй. Харин 6 сая орчим **лонх хэлбэртэй эс** өнгө, нарийн зүйлийг ялгахад тусална.',note:warning+' Лазерыг нүд рүү хэзээ ч бүү чиглүүл.'},
  {label:'Нүдээ амраая',text:'Бид минутад 15 орчим удаа анивчдаг. Дэлгэц ширтэхэд энэ тоо цөөрдөг. 20 минут тутамд 6 м-ээс хол зүйл рүү 20 секунд хараарай. Өдөрт 2 цаг гадаа байх нь холыг бүдэг харах эрсдэлийг бууруулдаг.',note:doctor},
  {label:'Гэртээ хий',text:'Бүдэг өрөөнд 1 минут суугаад гэрлээ асаагаарай. Толинд хүүхэн хараагаа ажиглаарай. Дараа нь хоёр гартаа нэг нэг харандаа бариад, үзүүрийг нь нийлүүлж үзээрэй. Хоёр нүдээрээ, дараа нь нэг нүдээрээ хараад туршаарай.',note:'Аль үед үзүүрийг нь нийлүүлэхэд амархан байв? Харандаагаа нүүрнээсээ хол бариарай.'}
 ],
 examples:[
  {title:'Нүх томорвол',steps:['Хүүхэн харааны голч 2 мм байснаа 8 мм боллоо. Голч 8 ÷ 2 = 4 дахин томров.','Талбай нь 4 × 4 = 16 дахин томорно. Гэрэлтүүлэг ижил бол **16 дахин** их гэрэл орно.']},
  {title:'Загварын тоо',steps:['Болороос торлог хүртэлх зайг 17 мм гэж авъя. Холын уулыг тод харахад нүдний хугалах хүч 58,8 диоптр байна.','5 м зайтай модыг харахад 59,0 диоптр, 25 см зайтай номыг харахад 62,8 диоптр хэрэгтэй.','Туяаны уулзах цэг торлогоос зөрөхөд нэг цэгийн оронд толбо үүснэ. Толбо томрох тусам дүрс бүдгэрнэ.']},
  {title:'Сохор толбоо хайя',steps:['Эгц урагш харж байхад чамархай тал руу 15° орчимд байгаа юмны дүрс сохор толбон дээр бууна.','Нүднээс дэлгэц хүртэлх зай хоёр тэмдгийн завсраас 3,5–4 дахин их болоход цэг алга болдог. Энэ бол ойролцоо тоо, хүн бүрд өөр байж болно.']}
 ],
 practice:{easy:games(0),mid:games(1),hard:games(2)},
 quiz:[
  choice('Модны оройн дүрс торлогийн хаана буух вэ?',['Дээд хэсэгт','Доод хэсэгт','Сохор толбонд'],1,'Туяанууд нүдэн дотор огтлолцож, дүрс доошоо харна.'),
  choice('Холоос харцаа ном руу шилжүүлэхэд болор яах вэ?',['Зузаарна','Нимгэрнэ','Хэвээр байна'],0,'Зузаан болор туяаг илүү хүчтэй хугална.'),
  choice('Хүүхэн харааны голч 4 мм байснаа 2 мм болов. Ижил гэрэлтүүлэгт орох гэрэл яах вэ?',['2 дахин багасна','4 дахин багасна','4 дахин ихэснэ'],1,'Голч хоёр дахин, талбай дөрөв дахин багасна.'),
  choice('Холоос ирсэн туяа торлогийн урд уулзвал аль шил туслах вэ?',['Гүдгэр шил','Өнгөт шил','Хотгор шил'],2,'Хотгор шил туяаг сарниулж, уулзах цэгийг торлог руу ойртуулна.'),
  choice('Сохор толбо яагаад гэрэл мэдэрдэггүй вэ?',['Гэрэл хүрдэггүй','Гэрэл мэдэрдэг эс байхгүй','Болор халхалдаг'],1,'Тэндээс харааны мэдрэл гардаг.')
 ],
 summary:['Торлог дээр дүрс доошоо харна. Тархи дохиог тайлдаг тул бид юмсыг зөв харна.','Ойрыг харахад болор зузаарна.','Нүд бүрд сохор толбо бий. Тархи дутуу хэсгийг нөхдөг.'],
 glossary:[...parts.filter((_,i)=>i!==4).map(p=>p.slice(0,2)),['Сохор толбо','Торлог дээр харааны мэдрэл гардаг, гэрэл мэдэрдэггүй хэсэг.'],['Диоптр','Гэрэл хугалах хүчний нэгж.']],
 links:[{title:'Гэрлийн үзэгдэл',url:'#/f-3-1'},{title:'Хүний биеийн эрхтэн тогтолцоо, тэдгээрийн үндсэн үүрэг',url:'#/b-2-2'},{title:'Хүний бие 3D',url:'bie.html'}]
};
