import {THREE as T,h,button,canvasTexture} from './kit.js';
import {workshop} from './workshop.js';
import {num,task,problem} from './math3d.js';

export const pair=(x,y)=>'('+num(x)+','+num(y)+')';
export const clamp=(x,m)=>Math.max(-m,Math.min(m,Math.round(x)));
export const gold=0xffb32f,blue=0x29bedc,mint=0x45f4ae,red=0xff4857;
export const rad=a=>a*Math.PI/180;
export function practice(rows){
 const group=i=>rows.slice(i*3,i*3+3).map(([title,f],j)=>task('emh'[i]+(j+1),title,R=>{
  const [q,a,hint,step,choices]=f(R.int(2,9),R.int(1,8),R.int(1,6));
  return problem(q,a,[hint,step],[step,'Хариу нь '+(typeof a==='number'?num(a):a)+'.'],choices);
 }));
 return {easy:group(0),mid:group(1),hard:group(2)};
}
export function part(parent,geo,color,x=0,y=0,z=0,opts={}){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.38,metalness:.22,...opts}));
 m.position.set(x,y,z);parent.add(m);return m;
}
export const block=(p,c,x,y,z,w,h,d)=>part(p,new T.BoxGeometry(w,h,d),c,x,y,z);
export function pin(parent,c,x,y,r=.18,z=.24){
 const m=part(parent,new T.SphereGeometry(r,20,12),c,x,y,z,{emissive:c,emissiveIntensity:.22});
 m.scale.z=.6;return m;
}
export function bar(parent,c,a,b,w=.06,z=.14){
 const [x,y]=a,[u,v]=b;
 const m=block(parent,c,(x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),w,.04);
 m.rotation.z=Math.atan2(v-y,u-x);return m;
}
export function plate(p,pts,c,z=.1,d=.12,bevel=.035){
 const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
 return part(p,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2}),c,0,0,z);
}
export function clear(g){
 g.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
 g.clear();
}
export function station(rounds,tone,build){
 return workshop(rounds.map(([label,ask],i)=>({label,ask,i})),ctx=>{
  const {scene,camera,row,overlay,log,stage,feedback,check,reduced}=ctx;
  const root=new T.Group(),deck=new T.Group();
  scene.add(root);root.quaternion.copy(camera.quaternion);root.scale.setScalar(.56);
  const base=block(root,tone,0,0,-.23,12,9,.4);
  base.name='bench';
  for(const x of [-5.7,5.7])for(const y of [-4.2,4.2]){
   pin(root,0xcbd7e5,x,y,.115,0);bar(root,0x344260,[x-.07,y],[x+.07,y],.026,.069);
  }
  root.add(deck);
  function grid(p=deck,light=false){
   const map=canvasTexture(1100,800,g=>{
    g.fillStyle=light?'#fff2cf':'#213e61';g.fillRect(0,0,1100,800);
    g.translate(550,400);
    g.fillStyle=light?'#c3bbac':'#476386';
    for(let n=-5;n<=5;n++){
     g.fillRect(n*100-2,-400,4,800);g.fillRect(-550,n*100-2,1100,4);
    }
    g.fillStyle=light?'#385072':'#abdaef';
    for(let i=0;i<2;i++){
     const r=i?386:535;
     g.fillRect(-r,-4,r*2,8);
     g.beginPath();g.moveTo(r,0);g.lineTo(r-32,-15);g.lineTo(r-32,15);g.fill();
     g.rotate(-Math.PI/2);
    }
   });
   return part(p,new T.PlaneGeometry(11,8),0xffffff,0,0,0,{map,roughness:.92,metalness:0});
  }
  const grip=h('span',{class:'geo-grip','aria-hidden':'true'});
  Object.assign(grip.style,{pointerEvents:'auto',touchAction:'none'});
  overlay.append(grip);
  // Цагариг дээрээс чирнэ. Бусад хэсэгт товших, хуудсаа гүйлгэх боломжтой.
  stage.style.touchAction='pan-y';
  stage.querySelector('canvas')?.style.setProperty('touch-action','pan-y','important');
  let scale,zoom,anim,locked,handle,drag;
  const labels=[];
  function locate(el,x,y){
   el.style.left=(50+100*x*scale)+'%';el.style.top=(50-100*y*scale*camera.aspect)+'%';
  }
  function label(text,x,y,color='#fff'){
   const e=h('span',{class:'geo-label'},text);e.style.color=color;
   overlay.append(e);labels.push({e,x,y});locate(e,x,y);return e;
  }
  function cursor(x,y){
   handle=x==null?null:[x,y];grip.hidden=!handle;
   if(handle)locate(grip,x,y);
  }
  function fit(){
   camera.zoom=1;camera.updateProjectionMatrix();camera.updateMatrixWorld();root.updateMatrixWorld(true);
   const corner=root.localToWorld(new T.Vector3(6,4.5,0)).project(camera);
   camera.zoom=zoom=.86/Math.max(corner.x,corner.y);camera.updateProjectionMatrix();
   scale=corner.x*zoom/12;
   stage.setAttribute('data-fill',Math.max(corner.x,corner.y)*zoom);
   for(const {e,x,y} of labels)locate(e,x,y);
   if(handle)locate(grip,...handle);
  }
  function say(s){
   if(log.textContent!==s)log.textContent=s;
   stage.setAttribute('aria-label',ctx.ask.textContent+' '+s);
  }
  function result(ok,s){
   if(ok){locked=true;cursor();base.material.emissive.set(0x095740);}
   check(ok,s);
  }
  function play(seconds,frame,end=()=>{}){
   const keys=Array.from(row.children);
   keys.forEach(e=>e.disabled=true);
   if(!reduced)log.textContent+=' …';
   let time=0;
   anim=dt=>{
    time+=dt;
    const t=reduced?1:Math.min(1,time/seconds);
    frame(t*t*(3-2*t));
    if(t===1){
     anim=null;keys.forEach(e=>e.disabled=false);
     if(log.textContent.endsWith(' …'))log.textContent=log.textContent.slice(0,-2);
     end();
    }
   };
   anim(0);
  }
  function key(s,f,cls=''){
   return button(s,()=>{if(!anim&&!locked){feedback.textContent='';f();}},
    (cls==='math-check'?'btn primary ':'choice geo-pick ')+cls);
  }
  function arrows(move){
   return ['←','→','↑','↓'].map((s,j)=>{
    const b=key(s,()=>move(...[[-1,0],[1,0],[0,1],[0,-1]][j]),'move');
    b.setAttribute('aria-label',['Зүүн тийш','Баруун тийш','Дээш','Доош'][j]);return b;
   });
  }
  function pad(keys,actions){
   // Дээд, доод эгнээ хоёулаа бүтэн өргөнийг дүүргэнэ.
   const a=keys.length,b=actions.length,n=a%b?a*b:a;
   row.style.gridTemplateColumns='repeat('+n+',minmax(0,1fr))';
   keys.forEach(e=>e.style.gridColumn='span '+n/a);
   actions.forEach(e=>e.style.gridColumn='span '+n/b);
   row.replaceChildren(...keys,...actions);
  }
  fit();
  function removeLabels(){labels.length=0;overlay.replaceChildren(grip);}
  const game=build({...ctx,deck,grid,label,cursor,say,result,play,key,arrows,pad,removeLabels});
  function touch(u,v,phase){
   if(locked||anim)return;
   game.touch?.((u-.5)/scale,(.5-v)/scale/camera.aspect,phase);
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])grip.addEventListener(type,e=>{
   if(type==='pointerdown'){drag=e.pointerId;grip.setPointerCapture(drag);}
   if(drag!==e.pointerId)return;
   const b=stage.getBoundingClientRect();
   touch((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height,type);
   if(type==='pointerup'||type==='pointercancel')drag=null;
  });
  return {
   start(r){
    clear(deck);cursor();locked=false;drag=null;base.material.emissive.set(0);
    removeLabels();
    row.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';
    game.start(r);
   },
   touch,tick(dt){if(camera.zoom!==zoom)fit();anim?.(dt);}
  };
 });
}
