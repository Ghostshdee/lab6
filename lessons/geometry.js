// Хавтгай дээрх хэмжилтийг камерын чиглэлд эгц харуулна.
import {THREE as T,h,button} from './kit.js';
import {V,mesh,box,cyl,ball,std,glow} from './parts.js';
import {workshop} from './workshop.js';
import {task,problem} from './math3d.js';

export const deg=Math.PI/180, blue=0x64e5ff, gold=0xffbd45, ink=0x17294c;
export const polar=(a,r)=>[r*Math.cos(a*deg),r*Math.sin(a*deg)];
export const angle=(x,y)=>Math.atan2(Math.max(0,y),x)/deg;
export const kind=a=>a===180?'Дэлгэмэл':a>90?'Мохоо':a===90?'Тэгш':'Хурц';

export function exercises(rows){
  const group=i=>rows.slice(3*i,3*i+3).map(([title,make],j)=>
    task('emh'[i]+(j+1),title,R=>{
      const [q,a,tip,step,end,options]=make(R);
      return problem(q,a,[tip,step],[step,end],options);
    }));
  return {easy:group(0),mid:group(1),hard:group(2)};
}

export function lab(w,height,rounds,build){
  return workshop(rounds,({scene,camera,overlay,stage,row,log,check,reduced,feedback,sfx})=>{
    const root=new T.Group();
    root.quaternion.copy(camera.quaternion);
    scene.add(root);
    const add=m=>{root.add(m);return m;};
    const outline=new T.Shape(),x=w/2,y=height/2,d=.55;
    outline.moveTo(-x+d,-y);
    outline.lineTo(x-d,-y).quadraticCurveTo(x,-y,x,-y+d);
    outline.lineTo(x,y-d).quadraticCurveTo(x,y,x-d,y);
    outline.lineTo(-x+d,y).quadraticCurveTo(-x,y,-x,y-d);
    outline.lineTo(-x,-y+d).quadraticCurveTo(-x,-y,-x+d,-y);
    const plane=new T.ShapeGeometry(outline);
    const plate=add(mesh(plane,glow(0x6183a9),0,0,-.42));
    add(mesh(plane,glow(0x1b3055),0,0,-.4)).scale.set(1-.1/w,1-.1/height,1);
    plate.name='board';
    const bar=(length,width,color,x=0,y=0,z=0)=>add(box(length,width,.13,std(color),x,y,z));
    // Тайзыг бүхэлд нь чирч болно. Бариулын хүрээг дэлгэцийн хэмжээгээр тогтмол байлгана.
    const ring=h('span',{class:'geo-grip','aria-hidden':'true'});
    overlay.append(ring);
    let grip;
    const pin=(color=gold,r=.26)=>{
      const m=add(ball(r,std(color,{metalness:.34,roughness:.2,emissive:color,emissiveIntensity:.23})));
      m.add(mesh(new T.TorusGeometry(r*1.25,.045,6,32),glow(color)));
      if(color===gold)grip=m;
      return m;
    };
    const disc=(r,c,z)=>{const m=add(cyl(r,r,.13,std(c),0,0,z,80));m.rotation.x=Math.PI/2;return m;};
    const sector=(radius,color,z=-.18)=>{
      const g=new T.CircleGeometry(radius,90);
      const m=add(mesh(g,glow(color),0,0,z));
      const p=g.attributes.position;
      return (a,b,x=0,y=0)=>{
        m.position.set(x,y,z);
        m.rotation.z=a*deg;
        for(let i=0;i<=90;i++)p.setXYZ(i+1,...polar((b-a)*i/90,radius),0);
        p.needsUpdate=true;
        return m;
      };
    };
    function label(){
      const e=h('span',{class:'geo-label'});
      overlay.append(e);
      return (text,x,y)=>{
        e.hidden=!text;
        e.textContent=text;
        const p=project(x,y);
        e.style.left=(50+50*p.x)+'%';
        e.style.top=(50-50*p.y)+'%';
      };
    }
    const project=(x,y,z=0)=>V(x,y,z).applyQuaternion(root.quaternion).project(camera);
    let zoom,aspect,sx,sy,r,n,elapsed=0,first=true,solved=false,drawn=false,minus,plus;
    function fit(){
      aspect=camera.aspect;
      camera.zoom=1;
      camera.updateMatrixWorld();
      camera.updateProjectionMatrix();
      const corners=[-1,1].flatMap(i=>[-1,1].map(j=>project(w*i/2,height*j/2,.35)));
      zoom=camera.zoom=.86/Math.max(...corners.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))));
      camera.updateProjectionMatrix();
      const p=project(1,1);
      sx=p.x;sy=p.y;
      stage.setAttribute('data-fill',Math.max(sx*w,sy*height)/2);
    }
    fit();
    // Хөдөлж буй хавтангийн оройг шинэчилж, торыг дахин ашиглана.
    const facet=(color,count=3,z=-.2)=>{
      const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(count*6),3);
      const idx=[];
      for(let i=0;i<count;i++){
        const j=(i+1)%count;
        if(i>1)idx.push(0,i-1,i,count,count+i,count+i-1);
        idx.push(i,i+count,j,j,i+count,j+count);
      }
      g.setAttribute('position',p);g.setIndex(idx);
      const m=add(mesh(g,std(color,{side:T.DoubleSide,roughness:.88}),0,0,z));
      m.frustumCulled=false;
      return points=>{
        m.visible=!!points;
        if(points){
          points.forEach(([x,y,h=0],i)=>{p.setXYZ(i,x,y,h);p.setXYZ(i+count,x,y,h-.085);});
          p.needsUpdate=true;
          g.computeVertexNormals();
        }
        return m;
      };
    };
    const rod=(c,r=.09,z=0)=>{
      const m=add(cyl(r,r,1,std(c),0,0,z,16));
      return (a,b)=>{
        m.visible=!!b;
        if(b){
          const dx=b[0]-a[0],dy=b[1]-a[1];
          m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,z);
          m.rotation.z=Math.atan2(-dx,dy);
          m.scale.y=Math.hypot(dx,dy);
        }
        return m;
      };
    };
    const game=build({add,bar,pin,disc,sector,label,facet,rod});
    let win=1;
    function draw(){
      minus.disabled=n===r.min;
      plus.disabled=n===r.max;
      const msg=game.draw(r,n,drawn,solved,win);
      ring.hidden=!!r.fixed||solved;
      const p=project(...grip.position.toArray());
      ring.style.left=(50+50*p.x)+'%';
      ring.style.top=(50-50*p.y)+'%';
      log.textContent=msg;
      stage.setAttribute('aria-label',r.ask+' '+msg);
    }
    function set(value,manual=true){
      if(manual){elapsed=1;feedback.textContent='';drawn=false;}
      n=r.fixed?r.start:Math.max(r.min,Math.min(r.max,Math.round(value)));
      draw();
    }
    function submit(choice){
      elapsed=1;
      drawn=true;
      const hit=n===r.target;
      const ok=hit&&(!r.options||choice===r.correct);
      solved=ok;
      win=ok&&r.animate&&!reduced?0:1;
      draw();
      check(ok,ok?r.why:hit?r.clue:r.tip);
    }
    return {
      start(round){
        r=round;drawn=false;solved=false;win=1;
        function step(d){
          const b=button(d<0?'−':'+',()=>{set(n+d);sfx.pop();},'choice');
          b.setAttribute('aria-label',d<0?'Нэгээр багасгах':'Нэгээр нэмэх');
          return b;
        }
        minus=step(-1);plus=step(1);
        const main=r.options?h('b',{class:'geo-value'},r.unit):button(r.action||'Шалгах',()=>submit(),'btn primary math-check');
        const opts=(r.options||[]).map(t=>button(t,()=>submit(t),'choice geo-pick'));
        if(r.fixed)row.replaceChildren(...opts);
        else row.replaceChildren(minus,main,plus,...opts);
        elapsed=first&&!reduced?0:1;
        first=false;
        set(elapsed?r.start:r.from,false);
      },
      touch(u,v){
        if(r.fixed)return;
        const value=game.read(r,(2*u-1)/sx,(1-2*v)/sy);
        if(Number.isFinite(value))set(value);
      },
      tick(dt){
        if(aspect!==camera.aspect||zoom!==camera.zoom){fit();draw();}
        if(win<1){win=Math.min(1,win+dt/1.05);draw();}
        if(elapsed===1)return;
        elapsed=Math.min(1,elapsed+dt/1.15);
        const t=.5-.5*Math.cos(Math.PI*elapsed);
        set(r.from+(r.start-r.from)*t,false);
      }
    };
  });
}
