import {THREE as T,button,h,canvasTexture} from './kit.js';
import {mesh,std,glow,V} from './parts.js';
import {workshop} from './workshop.js';
import {task,problem} from './math3d.js';

const names=['Куб','Тэгш өнцөгт параллелепипед','Гурвалжин призм','Квадрат суурьтай пирамид','Цилиндр','Конус','Бөмбөрцөг'];
const labels=['Талс','Ирмэг','Орой'];
const notes=[
 'Ёотон шиг шоо дөрвөн хажуу талс, хоёр суурьтай.',
 'Хайрцгийн урт, өргөн, өндрийн дагуу тус бүр дөрвөн ирмэг бий.',
 'Майхны хоёр гурвалжин үзүүр тус бүр гурван оройтой.',
 'Нэг квадрат суурь, дөрвөн гурвалжин хажуу талстай.',
 'Торх шиг цилиндр хоёр дугуй суурь, нэг муруй хажуу талстай.',
 'Овоохойн орой шиг конус нэг оройтой. Дугуй суурь, муруй хажуу талсыг нь бас ажиглаарай.',
 'Бөмбөг шиг бөмбөрцөг орой, ирмэг, талсгүй. Гадаргууг нь сунгахгүй, урахгүйгээр хавтгайд дэлгэх аргагүй.'
];
const rounds=names.map((label,i)=>({label,i,kind:[0,1,2,0,0,2,0][i],
 ask:['Кубийн бүх талсыг тоолоод дэлгээсийг нь нээгээрэй.','Хайрцгийн бүх ирмэгийг тоолоорой.','Майхны хоёр үзүүрийн бүх оройг тоолоорой.','Суурийг оролцуулан бүх талсыг тоолоорой.','Дугуй суурь болон хажуу талсыг тоолоорой.','Конусын оройг олоорой.','Бөмбөрцөг хэдэн талстай вэ?'][i]}));
const pi=Math.PI,axis=V(0,1,0);
const line=(a,b)=>b.clone().sub(a);
function hinge(p,a,b,angle){
 return line(a,p).applyAxisAngle(line(a,b).normalize(),angle).add(a);
}
// Суурийн ирмэг бүрээр хажуу талсыг эргүүлнэ. Таг эхний талсаа дагана.
function poly(i){
 const x=[1,1.5,1.25,1.2][i],y=i===1?.78:x,z=[1,.9,1.4,1.3][i];
 const base=(i===2?[[-x,-.87],[x,-.87],[0,1.29]]:[[-x,-y],[x,-y],[x,y],[-x,y]]).map(([a,b])=>V(a,b,-z));
 const pyramid=i===3,n=base.length;
 const points=base.concat(pyramid?[V(0,0,z)]:base.map(v=>v.clone().setZ(z)));
 const edges=[],faces=[base.map((_,j)=>j)];
 for(let j=0;j<n;j++){
  const k=(j+1)%n;
  edges.push([j,k],[j,pyramid?n:j+n]);
  if(!pyramid)edges.push([j+n,k+n]);
  faces.push(pyramid?[j,k,n]:[j,k,k+n,j+n]);
 }
 if(!pyramid)faces.push(faces[0].map(j=>j+n));
 const tilt=pyramid?pi-Math.atan2(2*z,x):pi/2;
 return {points,edges,faces,panels:t=>faces.map((f,j)=>f.map(k=>{
  if(!j)return points[k];
  const cap=j>n,a=cap?0:j-1;
  const p=cap?hinge(points[k],points[n],points[n+1],t*pi/2):points[k];
  return hinge(p,base[a],base[(a+1)%n],tilt*t);
 }))};
}

// Хажуу талсын голын байгуулагчийг тогтоон, нумын уртыг хэвээр хадгална.
const steps=64;
function curved(cone,t){
 const r=1.12,height=2.45,l=Math.hypot(height,r),u=1-t;
 const top=[],bottom=[];
 const s=cone?r/l+(1-r/l)*u:u;
 const slant=cone?Math.acos(Math.min(1,r/(s*l))):0;
 for(let j=0;j<=steps;j++){
  const a=(2*j/steps-1)*pi;
  const x=s?r*Math.sin(a*s)/s:r*a,z=s?r*(Math.cos(a*s)-1)/s:0;
  if(cone){
   top.push(V(0,height/2,0));
   bottom.push(V(x,-l*Math.sin(slant),r/s+z).applyAxisAngle(V(1,0,0),Math.acos(r/l)-slant).add(V(0,height/2,0)));
  }else{
   top.push(V(x,height/2,r+z));bottom.push(V(x,-height/2,r+z));
  }
 }
 const disk=(c,sign)=>Array.from({length:steps},(_,j)=>{
  const a=2*pi*j/steps;
  return V(r*Math.sin(a),0,r*(Math.cos(a)-1)).applyAxisAngle(V(1,0,0),sign*t*(pi/2+(cone?Math.atan2(r,height):0))).add(c);
 });
 const panels=[bottom.flatMap((p,j)=>[p,top[j]]),disk(bottom[steps/2],-1)];
 if(!cone)panels.push(disk(top[steps/2],1));
 return panels;
}
const mount=workshop(rounds,({scene,camera,row,stage,overlay,log,feedback,check,sfx,reduced})=>{
 const root=new T.Group(),body=new T.Group();
 root.quaternion.copy(camera.quaternion);root.add(body);scene.add(root);
 body.name='solid';
 for(const edge of ['left','right']){
  const strip=h('span',{'aria-hidden':'true'});
  Object.assign(strip.style,{position:'absolute',top:'0',bottom:'0',[edge]:'0',width:'10%',touchAction:'pan-y',pointerEvents:'auto'});
  overlay.append(strip);
 }
 const map=canvasTexture(128,128,g=>{
  const fade=g.createRadialGradient(64,64,0,64,64,64);
  fade.addColorStop(0,'#04091ce0');fade.addColorStop(1,'#04091c00');g.fillStyle=fade;g.fillRect(0,0,128,128);
 });
 const shade=mesh(new T.PlaneGeometry(1,1),glow(0xffffff,{map,transparent:true,depthWrite:false}));
 root.add(shade);
 const ray=new T.Raycaster(),initial=new T.Quaternion().setFromEuler(new T.Euler(.38,-.56,.04));
 let r,model,panels,items,mode,fold,target,seen,spin=reduced?1:0,aspect,zoom,press,prev,drag,net,keys,from;
 const add=(g,c,kind,index)=>{
  const m=mesh(g,std(c,{roughness:.29,metalness:.24,side:T.DoubleSide,emissive:c,emissiveIntensity:.065}));
  m.name=kind+'-'+index;m.userData={kind,index,c};body.add(m);return m;
 };
 function build(){
  for(const o of [...body.children]){
   body.remove(o);o.geometry.dispose();o.material.dispose();
  }
  items=[[],[],[]];
  const i=r.i;
  model=i<4?poly(i):null;
  if(i===6){
   const ball=add(new T.SphereGeometry(1.36,48,32),0x25bcd5,'sphere',0);
   const tex=canvasTexture(512,256,g=>{
    g.fillStyle='#ffffff';g.fillRect(0,0,512,256);
    g.fillStyle='#124873';for(let j=0;j<4;j++)g.fillRect(j*128,0,6,256);
    g.fillRect(0,125,512,6);
   });
   ball.material.map=tex;panels=[];return;
  }
  panels=model?model.panels(0):curved(i===5,0);
  panels.forEach((pts,j)=>{
   const g=new T.BufferGeometry(),idx=[],strip=!model&&!j;
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(pts.length*3),3));
   for(let k=2;k<pts.length;k++){
    if(strip)idx.push(k-2,k%2?k:k-1,k%2?k-1:k);
    else idx.push(0,k-1,k);
   }
   g.setIndex(idx);
   const face=add(g,[0x26c1d0,0x378ae6,0x49d3da,0x307cd6,0x33b7ce,0x529cff][j],0,j);
   items[0].push(face);
   const border=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xd9faff}));
   border.name='rim';body.add(border);face.userData.border=border;
  });
  model?.edges.forEach(([j,k],index)=>{
   const a=model.points[j],b=model.points[k],d=line(a,b);
   const m=add(new T.CylinderGeometry(.036,.036,d.length(),12),0xadf5ff,1,index);
   m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(axis,d.normalize());items[1].push(m);
  });
  (model?.points||(i===5?[V(0,1.225,0)]:[])).forEach((p,j)=>{
   const m=add(new T.SphereGeometry(.085,14,10),0xc4faff,2,j);m.position.copy(p);items[2].push(m);
  });
 }
 function reshape(){
  body.userData.fold=fold;
  if(r.i===6)return;
  const t=fold*fold*(3-2*fold);
  panels=model?model.panels(t):curved(r.i===5,t);
  items[0].forEach((face,j)=>{
   const pts=panels[j],g=face.geometry,p=g.attributes.position;
   pts.forEach((v,k)=>p.setXYZ(k,v.x,v.y,v.z));
   p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
   const rim=face.userData.border;
   rim.visible=!model||!!fold;
   const path=model||j?pts:pts.filter((_,k)=>k%2===0).concat(pts.filter((_,k)=>k%2).reverse());
   rim.geometry.setFromPoints(path);rim.geometry.computeBoundingSphere();
  });
  for(const m of items[1].concat(items[2]))m.visible=!fold;
 }
 // Проекцын хүрээгээр томруулж, тэгш хэмгүй дэлгээсийн төвийг тааруулна.
 function fit(){
  aspect=camera.aspect;
  camera.zoom=1;camera.updateMatrixWorld();camera.updateProjectionMatrix();
  root.updateMatrixWorld(true);
  const box=new T.Box2(),p=V();
  for(const m of body.children){
   if(!m.isMesh||!m.visible)continue;
   const a=m.geometry.attributes.position;
   for(let j=0;j<a.count;j++){
    p.fromBufferAttribute(a,j).applyMatrix4(m.matrixWorld).project(camera);
    box.expandByPoint(p);
   }
  }
  const size=box.getSize(new T.Vector2()),c=box.getCenter(new T.Vector2());
  zoom=camera.zoom=1.64/Math.max(size.x,size.y);
  camera.updateProjectionMatrix();
  const e=camera.projectionMatrix.elements;
  e[8]=c.x*zoom;e[9]=c.y*zoom;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  const unit=(camera.position.length()+3.2)*Math.tan(camera.fov*pi/360);
  shade.position.set(c.x*unit*aspect,(box.min.y-.024/zoom)*unit,-3.2);
  shade.scale.set(size.x*unit*aspect,.16*unit/zoom,1);
  stage.setAttribute('data-fill',Math.max(size.x,size.y)*zoom/2);
 }
 function paint(){
  items.forEach((list,k)=>list.forEach((m,j)=>{
   const lit=seen[k].has(j),c=lit?0xffb32f:m.userData.c;
   m.material.color.set(c);m.material.emissive.set(c);m.material.emissiveIntensity=lit?.6:.07;
   if(k===2)m.scale.setScalar(mode===2?1.55:1);
  }));
  const msg=r.i===6?'Бөмбөрцөг':labels.map((s,k)=>s+' '+seen[k].size).join(' · ');
  log.textContent=(r.i===6?'':target?'Дэлгээс · ':'Тоолсон · ')+msg;
  stage.setAttribute('aria-label',r.label+'. '+msg);
  keys.forEach((b,k)=>{b.disabled=!items[k].length;b.setAttribute('aria-pressed',String(mode===k));b.textContent=(mode===k?'✓ ':'')+labels[k];});
  if(net)net.textContent=target?'Эвхэх':'Дэлгэх';
  fit();
 }
 function mark(m){
  feedback.textContent='';
  if(!m)return;
  const j=m.userData.index;
  if(seen[mode].has(j)){feedback.textContent='Үүнийг тоолсон байна. Өөр хэсгийг олоорой.';return;}
  seen[mode].add(j);sfx.pop();paint();
 }
 function pick(x,y){
  const point=new T.Vector2(x*2-1,1-y*2);
  ray.setFromCamera(point,camera);
  if(!mode){mark(ray.intersectObjects(items[0],false)[0]?.object);return;}
  if(fold){feedback.textContent='Эхлээд дэлгээсээ эвхээрэй.';return;}
  const rect=stage.getBoundingClientRect();
  let best,dist=22;
  const project=p=>p.applyMatrix4(body.matrixWorld).project(camera);
  for(const m of items[mode]){
   const a=project(m.position.clone()),b=a.clone();
   if(mode===1){
    const [j,k]=model.edges[m.userData.index];
    a.copy(project(model.points[j].clone()));b.copy(project(model.points[k].clone()));
   }
   const d=line(a,b),v=V(point.x-a.x,point.y-a.y,0);
   const t=T.MathUtils.clamp((v.x*d.x+v.y*d.y)/(d.x*d.x+d.y*d.y||1),0,1);
   const q=a.lerp(b,t),gap=Math.hypot((point.x-q.x)*rect.width,(point.y-q.y)*rect.height)/2;
   if(gap>dist)continue;
   ray.setFromCamera(q,camera);
   const hit=ray.intersectObjects(items[0],false)[0];
   if(hit&&hit.point.project(camera).z<q.z-.00008)continue;
   best=m;dist=gap;
  }
  mark(best);
 }
 function unfold(){
  spin=1;target=1-target;
  from=body.quaternion.clone();
  if(target)mode=0;
  if(reduced){fold=target;body.quaternion.copy(target?new T.Quaternion():initial);reshape();}
  paint();
 }
 function next(){
  spin=1;
  const m=items[mode].find((_,j)=>!seen[mode].has(j));
  if(!m){feedback.textContent='Бүгдийг тооллоо.';return;}
  if(!fold&&model){
   const center=mode?m.position.clone():panels[m.userData.index].reduce((p,q)=>p.add(q),V());
   body.quaternion.setFromUnitVectors(center.normalize(),V(0,0,1));
  }else if(!fold){
   const dir=mode?axis:m.userData.index===0?V(0,0,1):axis.clone().multiplyScalar(m.userData.index===1?-1:1);
   body.quaternion.setFromUnitVectors(dir,V(0,0,1));
  }
  mark(m);
 }
 return {
  start(round){
   r=round;mode=r.kind;fold=target=0;seen=labels.map(()=>new Set());
   if(r.i)spin=1;
   body.quaternion.copy(initial);build();reshape();
   const btn=(s,f,k)=>button(s,f,'choice geo-pick '+k);
   keys=labels.map((s,k)=>btn(s,()=>{
    if(k&&(target||fold)){feedback.textContent='Эхлээд биетээ эвхээрэй.';return;}
    mode=k;spin=1;feedback.textContent='';paint();
   },'part'));
   net=btn('Дэлгэх',unfold,'net');
   const submit=button('Шалгах',()=>{
    if(seen[r.kind].size!==items[r.kind].length)return check(false,labels[r.kind]+' бүрийг нэг удаа тоолоорой. Биетээ эргүүлж үзээрэй.');
    if(!r.i&&!target)return check(false,'Талсуудыг тооллоо. Одоо дэлгээсийг нээгээрэй.');
    check(true,notes[r.i]);
   },'btn primary math-check');
   if(r.i===6)row.replaceChildren(...[1,0,2].map(n=>btn(String(n),()=>check(!n,n?'Бөмбөрцгийн гадаргуу бүхэлдээ муруй. Талс байхгүй.':notes[6]),'answer')));
   else row.replaceChildren(...keys,net,btn('Нэгийг тоолох',next,'count'),submit);
   paint();
  },
  touch(x,y,phase){
   spin=1;
   if(phase==='pointerdown'){press=prev=[x,y];drag=false;return;}
   if(!press)return;
   drag||=Math.hypot(x-press[0],y-press[1])>.018;
   if(drag){
    const rot=new T.Quaternion().setFromEuler(new T.Euler((y-prev[1])*6,(x-prev[0])*6,0));
    body.quaternion.premultiply(rot).normalize();prev=[x,y];fit();
   }
   if(phase==='pointerup'){if(!drag)pick(x,y);press=null;}
  },
  tick(dt){
   if(spin<1){
    spin=Math.min(1,spin+dt/8);
    body.quaternion.copy(initial).multiply(new T.Quaternion().setFromAxisAngle(axis,spin*2*pi));
   }else if(fold!==target){
    fold=target?Math.min(1,fold+dt):Math.max(0,fold-dt);
    if(target)body.quaternion.copy(from).slerp(new T.Quaternion(),fold);
    else body.quaternion.copy(from).slerp(initial,1-fold);
    reshape();
   }else if(aspect===camera.aspect&&zoom===camera.zoom)return;
   fit();
  }
 };
});

const rows=[
 ['Куб',n=>[n+' тусдаа куб нийт хэдэн талстай вэ?',6*n,'Нэг кубийн талсыг тоолоорой.','Хоёр суурь, дөрвөн хажуу талс.']],
 ['Орой',n=>[n+' тусдаа конус нийт хэдэн оройтой вэ?',n,'Дугуй суурийг ажиглаарай.','Конус бүр нэг оройтой.']],
 ['Призм',n=>[n+' өнцөгт суурьтай призм хэдэн оройтой вэ?',2*n,'Хоёр суурийг нь хараарай.','Суурь бүр '+n+' оройтой.']],
 ['Пирамид',n=>[n+' өнцөгт суурьтай пирамид хэдэн талстай вэ?',n+1,'Суурийг орхиж болохгүй.','Нэг суурь дээр '+n+' гурвалжин нэмнэ.']],
 ['Ирмэг',n=>[n+' өнцөгт суурьтай призм хэдэн ирмэгтэй вэ?',3*n,'Хоёр суурийн ирмэгийг тоолоорой.','Суурийн '+2*n+' ирмэг дээр '+n+' хажуу ирмэг нэмнэ.']],
 ['Ирмэгийн тоо',n=>[n+' өнцөгт суурьтай пирамид хэдэн ирмэгтэй вэ?',2*n,'Оргилд нийлсэн ирмэгийг тоолоорой.','Суурийн '+n+' ирмэг дээр '+n+' хажуу ирмэг нэмнэ.']],
 ['Утас',n=>['Кубийн ирмэг бүр '+n+' см. Бүх ирмэгийг хийхэд хэдэн сантиметр утас орох вэ?',12*n,'Суурь бүр дөрвөн ирмэгтэй.','Нийт 4 + 4 + 4 = 12 ирмэг.']],
 ['Жижиг куб',n=>['Том кубийн урт, өргөн, өндрийн дагуу тус бүр '+n+' жижиг куб багтана. Нийт хэдэн жижиг куб хэрэгтэй вэ?',n**3,'Нэг үеийг эхлээд тоолоорой.','Нэг үед '+n*n+' куб, нийт '+n+' үе.']],
 ['Будсан куб',n=>['Кубийн гадна талыг будаад ирмэг бүрийг '+n+' тэнцүү хэсэгт хуваан жижиг куб болгон зүсэв. Яг гурван талс нь будагдсан хэдэн куб байх вэ?',8,'Будсан гурван талс хаана уулзах вэ?','Зөвхөн булан бүрд нэг ийм куб байна.']]
];
const group=i=>rows.slice(i*3,i*3+3).map(([title,f],j)=>task('emh'[i]+(j+1),title,R=>{
 const [q,a,h,s]=f(R.int(3,8));
 return problem(q,a,[h,s],[s,'Хариу нь '+a+'.']);
}));
export default {
 id:'m-7-12',title:'Биетүүд',chapter:'Бүлэг 7. Дүрс, өнцөг, биет',
 intro:'Гэрийн хана торх шиг, дээвэр нь оройгоо тайрсан конус шиг харагдана. Хавтгай цаасаар эдгээр хэлбэрийг яаж бүтээх бол?',
 goals:['Долоон биетийг ялгах','Талс, ирмэг, оройг тоолох','Дэлгээсийг эвхэж биет бүтээх'],
 lab:{mount,controls:'Эргүүлэх · Дэлгэх',alt:'Биетийг хоёр чиглэлд эргүүлж, тоолсон хэсгээ шараар гэрэлтүүлнэ.',hint:'Дунд хэсгээс чирж эргүүлээрэй. Хоёр захаар нь хуудсаа гүйлгэнэ. Тоолох зүйлээ сонгоод биет дээр товшоорой. «Нэгийг тоолох» товч бас тусална. Долоон даалгаврыг дуусгавал **1 од** авна.'},
 concepts:[
 {icon:'🧊',title:'Куб ба хайрцаг',text:'Тэгш өнцөгт параллелепипедийн зургаан талс нь тэгш өнцөгт. Бүгд квадрат бол куб буюу шоо.'},
 {icon:'⛺',title:'Призм ба пирамид',text:'Призмийн хоёр суурь нь тэнцүү олон өнцөгт бөгөөд параллел хавтгайд оршино. Пирамид нэг суурьтай. Хажуу талсууд нь нэг оройд нийлсэн гурвалжнууд.'},
 {icon:'🛢️',title:'Цилиндр ба конус',text:'Цилиндрийн хажуу талсыг дэлгэвэл тэгш өнцөгт, конусынхыг дэлгэвэл дугуйн сектор болно. Энэ хоёр биетийн дугуй хүрээг ирмэгт тооцохгүй.'},
 {icon:'⚽',title:'Бөмбөрцөг',text:'Гадаргуугийнх нь бүх цэг төвөөсөө ижил зайд оршино. Тэр зайг радиус гэнэ. Бөмбөрцөг орой, ирмэг, талсгүй.'}],
 facts:[{label:'Жишээ · Ёотон',text:'Куб хэлбэртэй ёотонгийн нэг буланд гурван талс уулзана.'},{label:'Шалгах арга',text:'Энд байгаа олон талст бүрд оройн тооноос ирмэгийн тоог хасаад талсын тоог нэмбэл 2 гарна. Үүнийг Эйлерийн томьёо гэдэг.'}],
 examples:[{title:'Гурвалжин призм',steps:['Хоёр сууринд нийт 6 орой, 6 ирмэг бий.','Хоёр суурийг холбосон 3 ирмэгийг нэмбэл 9 ирмэгтэй.','Хоёр суурь, гурван хажуу талстай. Шалгая. 6 − 9 + 5 = 2.']},
 {title:'Конус хийе',steps:['Цаасан дугуйгаас хагасыг нь хайчилж аваарай.','Төвөөс хоёр тийш татсан радиусуудыг нийлүүлж наагаарай.','Амсарт нь таарсан дугуй хайчилж суурь болгоорой.']}],
 practice:{easy:group(0),mid:group(1),hard:group(2)},quiz:[
 {type:'num',q:'Куб хэдэн оройтой вэ?',answer:8,explain:'Хоёр суурь тус бүр дөрвөн оройтой.'},
 {type:'num',q:'Гурвалжин призм хэдэн ирмэгтэй вэ?',answer:9,explain:'3 + 3 + 3 = 9.'},
 {type:'choice',q:'Хажуу талсыг нь дэлгэхэд дугуйн сектор гардаг биет аль нь вэ?',choices:['Конус','Цилиндр','Куб'],answer:'Конус',explain:'Секторын төв нь конусын орой болно.'},
 {type:'num',q:'Квадрат суурьтай пирамид хэдэн талстай вэ?',answer:5,explain:'Дөрвөн гурвалжин, нэг квадрат.'},
 {type:'choice',q:'Аль биет орой, ирмэг, талсгүй вэ?',choices:['Цилиндр','Бөмбөрцөг','Конус'],answer:'Бөмбөрцөг',explain:'Цилиндр суурьтай, конус оройтой.'}],
 summary:['Куб 6 талс, 12 ирмэг, 8 оройтой.','Призм хоёр суурьтай.','Пирамид нэг суурьтай.'],
 glossary:[['Олон талст','Олон өнцөгтүүдээр хүрээлэгдсэн биет.'],['Талс','Олон талстыг хүрээлсэн олон өнцөгт бүр.'],['Ирмэг','Хөрш хоёр талсын ерөнхий хэрчим.'],['Орой','Ирмэгүүдийн уулзах цэг.'],['Дэлгээс','Биетийн гадаргууг хавтгай дээр задлан дэлгэсэн дүрс.']],
 links:[{title:'Дөрвөн өнцөгт',url:'#/m-7-10'},{title:'Тойрог ба дугуй',url:'#/m-7-11'}]
};
