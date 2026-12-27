import { THREE as T, h, button, slider } from './kit.js';
import { V, mesh, std } from './parts.js';
import { problem, task, num } from './math3d.js';
import { workshop } from './workshop.js';

const orange='#ff8a3d', mint='#35c9a5', violet='#8b6cff';
const hue=s=>s.includes('a')?s.includes('b')?violet:orange:mint;
const names=['Нийлбэрийн квадрат','Ялгаврын квадрат','Квадратуудын ялгавар','Нийлбэрийн куб','Ялгаврын куб','Кубуудын нийлбэр','Кубуудын ялгавар'];
const left=['(a + b)²','(a − b)²','a² − b²','(a + b)³','(a − b)³','a³ + b³','a³ − b³'];
const terms=[['a²','2ab','b²'],['a²','−2ab','b²'],['a − b','a + b'],
  ['a³','3a²b','3ab²','b³'],['a³','−3a²b','3ab²','−b³'],['a²','−ab','b²'],['a²','ab','b²']];
const notes=[
  'Нил ягаан хоёр зурвасын нэгийг эргүүлбэл нөгөөтэйгөө яг таарна. Тус бүрийн талбай ab учраас хамтдаа 2ab.',
  'Хоёр ab зурвас нэг буланд огтлолцоно. Тэр b² буланг хоёр удаа хасчихлаа. Тиймээс нэг удаа буцааж нэмье.',
  'Ногоон буланг авъя. Дээд зурвасыг 90° эргүүлээд баруун талд залгахад урт нь a + b, өргөн нь a − b болно.',
  'Шооны гурван тал дагуу a²b хэмжээтэй гурван хавтан, гурван ирмэг дагуу ab² хэмжээтэй гурван савх бий. a³, b³ хоёр шоог ч бас тоолоорой.',
  'Гурван хавтанг хасахад ирмэгийн гурван савхыг давхар хасна. Савхыг буцааж нэмэхэд булангийн b³ шоо бас буцаж ирнэ. Түүнийг нэг удаа хасъя.',
  'a²b, ab² хэсэг бүрийг нэг нэмээд, нэг хасвал нийт эзлэхүүн өөрчлөгдөхгүй. Гурван баганын өндөр адилхан a + b болно. Улаан хүрээтэй дунд баганыг хасна.',
  'Жижиг шоог авсны дараа үлдсэн гурван хэсгийг ижил өндөртэй тавья. Өндөр нь a − b. Суурийн талбайнууд нь a², ab, b².'
];
export const limited=i=>[1,2,4,6].includes(i);
// Хэсгүүд нь хавтан, савх, жижиг шоо болж хамгийн тод ялгарах эхний утгууд
const begin=[[3,2],[5,2],[5,2],[3,1],[4,1],[3,2],[4,2]];
const join=ts=>ts.map((t,j)=>t.startsWith('−')?' − '+t.slice(1):(j?' + ':'')+t).join('');
const factor=i=>i===5?'a + b':'a − b';
function rhs(i,ts=terms[i],f=factor(i)) {
  return i===2?'('+ts[0]+')('+ts[1]+')':(i>=5?'('+f+')('+join(ts)+')':join(ts));
}
const formula=i=>left[i]+' = '+rhs(i);
const sum=ns=>ns.reduce((x,y)=>x+y,0);
export function values(i,a,b) {
  const s=i===1||i===4?-1:1;
  if(i===2) return [a*a,-b*b];
  if(i<2) return [a*a,2*s*a*b,b*b];
  if(i<5) return [a**3,3*s*a*a*b,3*a*b*b,s*b**3];
  const f=i===5?a+b:a-b;
  return [f*a*a,(i===5?-1:1)*f*a*b,f*b*b];
}
function proof(i,a,b) {
  const ns=values(i,a,b), n=sum(ns);
  const right=i===2?(a-b)+' · '+(a+b):i>=5?(i===5?a+b:a-b)+' · ('+join([a*a,(i===5?-1:1)*a*b,b*b].map(num))+')':join(ns.map(num));
  return 'a = '+a+', b = '+b+': '+n+' = '+right;
}

// Хэмжээ ба зүүн доод арын оройг нэгжээр өгнө. Хавтан нэг нэгж зузаан.
const half=Math.PI/2;
const quat=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
export function pieces(i,a,b) {
  const out=[], d=a-b;
  function add(group,label,size,at,sign=1,turn=quat()) {
    const p={group,label,size,at,sign,turn,color:hue(label),origin:V(...at).addScaledVector(V(...size),.5)};
    out.push(p);
    return p;
  }
  if(i===2||i===6) {
    if(i===2) {
      add(0,'a·(a−b)',[a,d,1],[0,0,0]);
      add(1,'b·(a−b)',[d,b,1],[0,d,0],1,quat(0,0,-half));
      add(2,'−b²',[b,b,1],[d,d,0],0);
    } else {
      add(0,'a²',[a,d,a],[0,0,0]);
      add(1,'ab',[d,b,a],[0,d,0],1,quat(0,0,half));
      add(2,'b²',[b,b,d],[d,d,0],1,quat(half));
      add(3,'−b³',[b,b,b],[d,d,d],0);
    }
  } else if(i===5) {
    // Ижил хосыг эсрэг тэмдэгтэйгээр оруулна. Багана бүрийн өндөр a + b.
    const x=a+Math.max(a,b)*.34;
    add(0,'a³',[a,a,a],[0,0,0]);
    const corner=[a>=b?0:x,0,0];
    add(0,'a²b',[a,b,a],corner).extra=true;
    add(1,'−a²b',[a,b,a],corner,-1,quat(0,0,half)).extra=true;
    add(1,'−ab²',[b,a,b],corner,-1,quat(half)).extra=true;
    add(2,'ab²',[b,a,b],corner).extra=true;
    add(2,'b³',[b,b,b],[x,0,0]);
  } else {
    // Гүн рүү b хэсгийг ард нь тавина: a³, a²b, ab², b³ дөрвүүлээ урдаас харагдана.
    const n=i<2?2:3, minus=limited(i), side=minus?a:a+b;
    const place=(small,u)=>small.map((s,j)=>j===2&&n===3?(s?0:side-u):s?side-b:0);
    for(let mask=0;mask<2**n;mask++) {
      const small=[1,2,4].map(m=>!!(mask&m)), k=small.filter(Boolean).length;
      const dims=(u,v)=>small.map((s,j)=>j===n?1:s?v:u);
      const sign=minus&&k%2?-1:1;
      const label=(sign<0?'−':'')+(n===2?['a²','ab','b²']:['a³','a²b','ab²','b³'])[k];
      if(minus) {
        // Эвлүүлсэн үед давхар хасалтыг биетээр давхардуулалгүй, огтлолын заагаар салгана.
        const shellLabel=n===2?['(a−b)²','−b(a−b)','−b²']:['(a−b)³','−b(a−b)²','−b²(a−b)','−b³'];
        const p=add(k,shellLabel[k],dims(d,b),place(small,d),k?0:1);
        p.shell=true;
        if(!k) p.color=orange;
      }
      const p=add(k,label,dims(a,b),place(small,a),sign);
      if(minus) p.extra=true;
    }
  }
  return out.sort((x,y)=>x.group-y.group);
}

const axes=['x','y','z'];
function vertices(size) {
  return Array.from({length:8},(_,m)=>V(...size.map((s,j)=>s*((m>>j&1)-.5))));
}
// Нүүр тус бүрийг 5 × 5 тороор хувааж, захын оройг бөөрөнхий ирмэг дээр буулгана.
function block(p) {
  const r=.085, g=new T.BoxGeometry(...p.size,5,5,5), {position,normal}=g.attributes;
  const inner=V(...p.size).multiplyScalar(.5).addScalar(-r);
  for(let j=0;j<position.count;j++) {
    const v=V().fromBufferAttribute(position,j);
    for(const key of axes) {
      const k=Math.round(Math.abs(v[key])/(inner[key]+r)*5);
      v[key]=Math.sign(v[key])*(inner[key]+(k===5?r:k===3?r*.43:0));
    }
    const base=v.clone().clamp(inner.clone().negate(),inner), n=v.sub(base).normalize();
    base.addScaledVector(n,r);
    position.setXYZ(j,...base); normal.setXYZ(j,...n);
  }
  const neg=p.sign!==1;
  const obj=mesh(g,std(p.color,{roughness:.29,metalness:.06,transparent:neg,opacity:neg?.32:1,depthWrite:!neg}));
  obj.castShadow=obj.receiveShadow=!neg;
  const grid=[], red=[];
  for(let j=0;j<3;j++) {
    const k=(j+1)%3,l=(j+2)%3, [w,u,v]=[p.size[j],p.size[k],p.size[l]];
    for(const side of [-1,1]) {
      const line=(arr,x,y,z,to)=>{const point=[];point[j]=x;point[k]=y;point[l]=z;arr.push(...point);point[l]=to;arr.push(...point);};
      for(let t=1;t<w;t++) line(grid,t-w/2,side*(u/2+.004),r-v/2,v/2-r);
      for(let t=1;t<u;t++) line(grid,side*(w/2+.004),t-u/2,r-v/2,v/2-r);
      if(neg) for(const s of [-1,1]) line(red,side*w/2,s*u/2,-v/2,v/2);
    }
  }
  function lines(points,color,opacity) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const line=new T.LineSegments(geo,new T.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false}));
    line.renderOrder=points===red?3:2;
    obj.add(line);
  }
  if(grid.length) lines(grid,0x201333,neg?.22:.48);
  if(red.length) lines(red,0xff454f,1);
  obj.userData.piece=p;
  return obj;
}

// Эвлүүлсэн загварыг эргүүлж, задарсан хэсгүүдийг гишүүнээр нь нэг баганад өрнө.
const bounds=vs=>new T.Box3().setFromPoints(vs);
export function layout(list,i,yaw=0) {
  const flat=i<3;
  const start=quat(flat?.24:.49,(flat?-.27:-.57)+yaw);
  const end=quat(flat?.2:i===6?.71:.38,flat?-.18:-.42);
  const center=bounds(list.filter(p=>!p.extra).flatMap(p=>vertices(p.size).map(v=>v.add(p.origin)))).getCenter(V());
  for(const p of list) {
    p.from=p.origin.clone().sub(center).applyQuaternion(start);
    p.q0=start;
    p.q1=end.clone().multiply(p.turn);
    p.corners=vertices(p.size);
    p.span=bounds(p.corners.map(v=>v.clone().applyQuaternion(p.q1))).getSize(V());
  }
  const parts=list.filter(p=>!p.shell);
  const unit=Math.max(...parts.map(p=>Math.max(p.span.x,p.span.y))), gap=unit*.14;
  const groups=Array.from(new Set(parts.map(p=>i===2&&p.group<2?0:p.group)));
  let x=0;
  for(const g of groups) {
    const members=parts.filter(p=>p.group===g||i===2&&!g&&p.group===1);
    if(i===2&&g===0) {
      const [a,b]=members;
      a.to=V(-b.size[1]/2,0,0).applyQuaternion(end);
      b.to=V(a.size[0]/2,0,0).applyQuaternion(end);
    } else if(i===5) {
      const [a,b]=members;
      const height=p=>Math.abs(V(...p.size).applyQuaternion(p.turn).y);
      a.to=V(0,-height(b)/2,0).applyQuaternion(end);
      b.to=V(0,height(a)/2,0).applyQuaternion(end);
    } else {
      let y=(sum(members.map(p=>p.span.y))+gap*(members.length-1))/2;
      for(const p of members) {
        p.to=V(0,y-p.span.y/2,0);
        y-=p.span.y+gap;
      }
    }
    const w=Math.max(unit*.46,...members.map(p=>p.span.x+2*Math.abs(p.to.x)));
    for(const p of members) p.to.x+=x+w/2;
    x+=w+gap*(i===2?2:1);
  }
  for(const p of parts) p.to.x-=(x-gap*(i===2?2:1))/2;
  for(const p of list.filter(p=>p.shell)) {
    p.to=p.from;
    p.q1=start;
  }
  return list;
}

// Камерын хавтгайд найман оройг буулгаж, багтах хамгийн ойрын зайг олно.
const tilt=quat(-Math.atan2(3,12));
export function fit(root,camera,w,hgt) {
  const vs=[];
  for(const m of root.children) if(m.visible) {
    m.updateMatrix();
    for(const c of m.userData.piece.corners) vs.push(c.clone().applyMatrix4(m.matrix));
  }
  const aspect=w/hgt, tan=Math.tan(9*Math.PI/180);
  const extent=bounds(vs), span=extent.getSize(V()).length();
  const loZ=extent.max.z;
  let low=loZ,high=loZ+span*10/Math.min(1,aspect),d,x0,x1,y0,y1;
  for(let step=0;step<16;step++) {
    d=(low+high)/2;
    x0=y0=Infinity; x1=y1=-Infinity;
    for(const v of vs) {
      const k=1/((d-v.z)*tan), x=v.x*k/aspect, y=v.y*k;
      x0=Math.min(x,x0); x1=Math.max(x,x1); y0=Math.min(y,y0); y1=Math.max(y,y1);
    }
    if(Math.max(x1-x0,y1-y0)>1.68) low=d;
    else high=d;
  }
  // Тайзны удирдлагын зөвшөөрөх зайнд бүх уртыг ижил харьцаагаар хувиргана.
  const scale=12/(d+span*.25);
  root.scale.setScalar(scale);
  root.quaternion.copy(tilt);
  root.updateMatrixWorld(true);
  camera.position.set(0,0,d*scale).applyQuaternion(tilt);
  camera.lookAt(0,0,0);
  camera.fov=18; camera.zoom=1;
  camera.setViewOffset(w,hgt,(x0+x1)*w/4,-(y0+y1)*hgt/4,w,hgt);
  camera.updateMatrixWorld();
}
const clamp=(v,l,r)=>Math.min(r,Math.max(l,v));
const ease=t=>t*t*(3-2*t);
export function place(root,i,t) {
  for(const m of root.children) {
    const p=m.userData.piece;
    m.visible=p.shell?t<.16:!p.extra||t>0;
    if(!m.visible) continue;
    const delay=i===4?p.group*.09:0, f=ease(clamp((t-delay)/(1-delay),0,1));
    m.position.lerpVectors(p.from,p.to,f);
    m.position.y+=Math.sin(f*Math.PI)*p.span.y*.21;
    m.quaternion.slerpQuaternions(p.q0,p.q1,f);
    if(p.extra||p.shell) {
      const alpha=p.shell?1-t/.16:clamp((t-delay)*6.25,0,1);
      const transparent=p.sign!==1||alpha<1;
      if(m.material.transparent!==transparent) {
        m.material.transparent=transparent;
        m.material.depthWrite=!transparent;
        m.material.needsUpdate=true;
      }
      m.material.opacity=alpha*(p.sign!==1?.32:1);
      for(const l of m.children) l.visible=alpha>.4;
    }
  }
}
export function rebuild(root,list) {
  for(const m of root.children) m.traverse(o=>{o.geometry.dispose();o.material.dispose();});
  root.clear();
  for(const p of list) root.add(block(p));
}

// Камер руу харсан, өөр хэсэгт таглагдаагүй хамгийн том нүүрэн дээрх цэг. Бүх нүүр нь далд бол null.
export function face(m,objects,camera) {
  const p=m.userData.piece, turn=m.getWorldQuaternion(new T.Quaternion());
  let best=.01, at=null;
  for(let j=0;j<3;j++) for(const side of [-1,1]) {
    const n=V(), c=V(), k=axes[(j+1)%3], l=axes[(j+2)%3];
    let open=0;
    n[axes[j]]=side;
    for(const u of [-.25,.25]) for(const v of [-.25,.25]) {
      const q=n.clone().multiplyScalar(p.size[j]/2);
      q[k]=u*p.size[(j+1)%3]; q[l]=v*p.size[(j+2)%3];
      const out=p.origin.clone().add(q).addScaledVector(n,.2);
      if(objects.some(o=>axes.every((x,i)=>Math.abs(out[x]-o.userData.piece.origin[x])<o.userData.piece.size[i]/2))) continue;
      c.add(q); open++;
    }
    if(!open) continue;
    c.divideScalar(open);
    const area=open*n.applyQuaternion(turn).dot(camera.position.clone().sub(m.localToWorld(c.clone())).normalize())*p.size[(j+1)%3]*p.size[(j+2)%3];
    if(area>best) {best=area;at=c;}
  }
  return at;
}

// Эхлээд ирмэгийн хэмжээс, дараа нь хамгийн ойрын сул зайд хэсгийн нэрийг тавина.
export function markers(root,camera,w,height,i,a,b,open) {
  const result=[], objects=root.children.filter(m=>m.visible);
  function point(m,v=V()) {
    const p=v.applyMatrix4(m.matrixWorld).project(camera);
    return [(p.x+1)*w/2,(1-p.y)*height/2];
  }
  function tag(text,[cx,cy],color,group,line) {
    const width=16+text.length*9;
    let best=Infinity,x,y;
    for(let dy=0;dy<height;dy+=12) {
      if(dy*dy>best) break;
      for(const dir of dy?[-1,1]:[1]) {
        const ty=clamp(cy+dir*dy,13,height-13);
        for(let dx=0;dx<w;dx+=10) {
          if(dx*dx>best) break;
          for(const dirX of dx?[-1,1]:[1]) {
            const tx=clamp(cx+dirX*dx,width/2+2,w-width/2-2);
            const dist=(tx-cx)**2+(ty-cy)**2;
            if(dist<best&&!result.some(r=>Math.abs(tx-r.x)<(width+r.width)/2+3&&Math.abs(ty-r.y)<25)) {
              x=tx;y=ty;best=dist;
            }
          }
        }
      }
    }
    result.push({text,x,y,width,color,group,line,leader:best>225&&!line?[cx,cy,x,y]:null});
  }
  function measure(m,start,end,name,n) {
    const l=point(m,start),r=point(m,end),dx=r[0]-l[0],dy=r[1]-l[1],len=Math.max(.01,Math.hypot(dx,dy));
    const k=(14+14*Math.abs(dy)/len)/len, u=-dy*k,v=dx*k;
    tag(name+'='+n,[(r[0]+l[0])/2+u,(r[1]+l[1])/2+v],'#fff',null,[...l,...r]);
  }
  const first=objects[0], last=objects[objects.length-1];
  const edge=(m,n,name)=>{
    const [x,y,z]=m.userData.piece.size.map(k=>k/2);
    measure(m,V(-x,-y,z),V(n-x,-y,z),name,n);
  };
  const [x,y,z]=first.userData.piece.size.map(k=>k/2);
  if(open&&i===2) {
    // Залгасан тэгш өнцөгтийн тал: доод ирмэг a + b, зүүн ирмэг a − b.
    measure(first,V(-x,-y,z),V(x+b,-y,z),'a+b',a+b);
    measure(first,V(-x,y,z),V(-x,-y,z),'a−b',a-b);
    edge(last,b,'b');
  } else if(open||i===2||i>4) {
    edge(first,a,'a');
    edge(last,b,'b');
  } else if(limited(i)) {
    // a нь доод ирмэг дагуу бүтэн, b нь баруун ирмэгийн хасагдсан хэсэг.
    measure(first,V(-x,-y,z),V(a-x,-y,z),'a',a);
    measure(first,V(a-x,y,z),V(a-x,y+b,z),'b',b);
  } else {
    measure(first,V(-x,-y,z),V(x,-y,z),'a',a);
    measure(first,V(x,-y,z),V(x+b,-y,z),'b',b);
  }
  for(const m of objects) {
    const p=m.userData.piece, at=open?V():face(m,objects,camera);
    // Эвлүүлсэн үед хасагдсан хэсгийг улаан хүрээгээр нь танина, далд хэсэгт шошго тавихгүй.
    if(!at||!open&&p.shell&&!p.sign) continue;
    const spot=point(m,at);
    if(open) {
      // Шошгоноос жижиг хэсгийн нэрийг дээр нь гаргана.
      const xy=p.corners.map(c=>point(m,c.clone())), size=k=>Math.max(...xy.map(q=>q[k]))-Math.min(...xy.map(q=>q[k]));
      if(size(0)<24+p.label.length*9||size(1)<44) spot[1]=Math.min(...xy.map(q=>q[1]))-12;
    }
    tag(p.label,spot,p.color,p.group);
  }
  return result;
}

function labels(overlay,items,lit) {
  const lines=[],chips=[];
  function line([x,y,u,v],dim) {
    lines.push(h('i',{class:'identity-line'+(dim?' measure':''),style:'left:'+x+'px;top:'+y+'px;width:'+Math.hypot(u-x,v-y)+'px;transform:rotate('+Math.atan2(v-y,u-x)+'rad)'}));
  }
  for(const p of items) {
    if(p.line) line(p.line,true);
    if(p.leader) line(p.leader,false);
    chips.push(h('span',{class:'identity-label'+(lit(p.group)?' lit':''),style:'left:'+p.x+'px;top:'+p.y+'px;--paint:'+p.color},p.text));
  }
  overlay.replaceChildren(...lines,...chips);
}

function diagnose(i,a,b,answer) {
  const ns=values(i,a,b), delta=sum(ns)-answer;
  const labels=i===2?['a²','−b²']:terms[i].map(t=>i<5?t:'('+factor(i)+')·('+t+')');
  const matches=labels.filter((_,k)=>ns[k]===delta);
  if(matches.length) return 'Орхисон байж болох гишүүн — '+matches.join(' эсвэл ')+'. '+(delta<0?'Хариунаасаа '+-delta+' хасаад':'Хариундаа '+delta+' нэмээд')+' үзээрэй.';
  const j=ns.findIndex(v=>2*v===delta);
  if(j>=0) return labels[j]+' гишүүний тэмдгийг шалгаарай. Утга нь '+num(ns[j])+'.';
  for(let k=0;k<ns.length;k++) {
    const count=Number(labels[k].replace('−','')[0]);
    if(count>1&&Number.isInteger(delta*count/ns[k])&&delta/ns[k]>0&&delta/ns[k]<1)
      return labels[k]+' гишүүнд '+count+' ижил хэсэг бий. '+(delta*count/ns[k])+' хэсгийг '+(labels[k].startsWith('−')?'хасаагүй':'нэмээгүй')+' байна.';
  }
  return 'Зөрүү нь '+num(delta)+'. Гишүүн бүрийг тулгаарай. '+labels.map((s,k)=>s+' = '+num(ns[k])).join(', ')+'.';
}
function drill(i,a,b) {
  const ns=values(i,a,b), answer=sum(ns);
  const q=['('+a+' + '+b+')²','('+a+' − '+b+')²',a+'² − '+b+'²','('+a+' + '+b+')³',
    '('+a+' − '+b+')³',a+'³ + '+b+'³',a+'³ − '+b+'³'][i];
  return {...problem(q+' хэд вэ?',answer,[formula(i),notes[i]],[proof(i,a,b),q+' = '+answer+'.']),
    diagnose:v=>diagnose(i,a,b,v)};
}
const exercises=[0,1,2,3,4,0,5,6,2].map((i,k)=>task('emh'[Math.floor(k/3)]+(k%3+1),
  k===5?'Аравтаар задалъя':k===8?'Хурдан үржүүлье':names[i],R=>{
    const a=k===5||k===8?R.int(2,10)*10:R.int(3,i<3?16:9),b=R.int(1,limited(i)?a-1:6);
    const p=drill(i,a,b);
    if(k===5) p.q=(a+b)+'² хэд вэ? '+a+' + '+b+' гэж задлаад бодоорой.';
    if(k===8) p.q=(a+b)+' · '+(a-b)+' хэд вэ? Дундах тоо нь '+a+'.';
    return p;
  }));
const tricks=[
  ['103²','100² + 2·100·3 + 3²','10 000 + 600 + 9','10 609'],
  ['98²','100² − 2·100·2 + 2²','10 000 − 400 + 4','9 604'],
  ['51 · 49','50² − 1²','2 500 − 1','2 499'],
  ['21³','20³ + 3·20²·1 + 3·20·1² + 1³','8 000 + 1 200 + 60 + 1','9 261']
];
function sprint(panel,R,sfx) {
  let end=0, timer, p, wins=0;
  const ask=h('strong',{id:'identity-ask'}), time=h('output',{'aria-live':'off'}), msg=h('div',{'aria-live':'polite'});
  const input=h('input',{class:'ans',inputmode:'numeric',autocomplete:'off','aria-label':'Тоглоомын хариу','aria-describedby':'identity-ask',placeholder:'Хариу',maxlength:8});
  const go=button('Эхлэх',()=>end?finish():start(),'btn primary');
  input.hidden=true;
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&end) finish();});
  function tick() {
    const left=Math.ceil((end-performance.now())/1000);
    if(left<=0) finish();
    else time.textContent=left+' с';
  }
  function start() {
    const i=R.int(0,3), a=R.pick(i===3?[10,20]:[10,20,30,50,100]), b=R.int(1,i===3?2:4);
    p=drill(i,a,b);
    const title=[(a+b)+'²',(a-b)+'²',(a+b)+' · '+(a-b),(a+b)+'³'][i];
    ask.textContent=title+' = ?';
    input.hidden=false;input.value='';input.focus();
    msg.textContent='';go.textContent='Шалгах';
    end=performance.now()+10000;
    tick();timer=setInterval(tick,120);
  }
  function finish() {
    const expired=performance.now()>=end, v=input.value.replace(/\s/g,'');
    if(!expired&&!/^\d+$/.test(v)) {msg.textContent='Бүхэл тоо бичээрэй.';return;}
    clearInterval(timer);end=0;
    const ok=!expired&&+v===p.answer;
    if(ok) {wins++;sfx.ok();} else sfx.bad();
    const why=ok?'✓ Түрүүллээ!':expired?'Хугацаа дууслаа.':p.diagnose(+v);
    msg.textContent=why+' '+p.solution.join(' ')+' Нийт ялалт — '+wins+'.';
    if(document.activeElement===input) go.focus({preventScroll:true});
    input.hidden=true;time.textContent='';go.textContent='Дахин бодъё';
  }
  panel.append(h('div',{class:'identity-game'},h('h3',null,'Тооны заль'),
    h('div',{class:'identity-tricks'},tricks.map(([q,s,t,n])=>h('details',null,h('summary',null,q+' = ?'),s+' = '+t+' = '+n))),
    h('p',null,'10 секундэд тооны машинаас түрүүлж бодоорой.'),
    h('div',{class:'identity-clock'},ask,time),h('div',{class:'ans-row'},input,go),msg));
  return ()=>clearInterval(timer);
}

const seenKey='lab6-formulas-v1';
function mount(ctx) {
  const {panel,completeLab,R}=ctx;
  let stop;
  const dispose=workshop([{ask:'',label:''}],({scene,camera,overlay,stage,sfx,reduced})=>{
    const root=new T.Group();
    scene.fog=null;
    scene.add(root);
    const shadow=mesh(new T.PlaneGeometry(20,20),new T.ShadowMaterial({opacity:.13}));
    shadow.receiveShadow=true;
    shadow.quaternion.copy(tilt);
    shadow.position.set(0,0,-2.4).applyQuaternion(tilt);
    scene.add(shadow);
    const lamp=new T.DirectionalLight(0xffffff,1.5);   // урд нүүр бараан харагдахгүй
    lamp.position.set(-3,2,10);
    scene.add(lamp);
    const wrap=stage.parentElement;
    wrap.classList.add('identity-view');
    overlay.setAttribute('aria-live','off');
    overlay.setAttribute('aria-hidden','true');
    overlay.replaceChildren();
    const cards=h('div',{class:'identity-cards'}), title=h('span'), progress=h('span');
    wrap.before(h('div',{class:'identity-pick'},h('h3',null,title,progress),cards));
    panel.classList.add('identity-panel');
    const equation=h('div',{class:'identity-eq'}), below=h('div',{class:'identity-proof'}), note=h('div',{class:'identity-note','aria-live':'polite'});
    const columns=h('div',{class:'identity-columns','aria-hidden':'true'});
    let i=0,a=3,b=2,t=0,from=0,goal=0,elapsed=0,auto=!reduced,clock=0,dirty=true,
      active=-1,yaw=0,w=0,height=0,drag,list,awarded=false,tags=[];
    const seen=new Set();
    try {for(const k of JSON.parse(localStorage.getItem(seenKey)||'[]')) if(left[k]&&Number.isInteger(k)) seen.add(k);} catch {}
    const btns=left.map((s,k)=>{
      const el=button(s,()=>choose(k),'identity-card');
      el.append(h('small',null,names[k]),h('b',{'aria-hidden':'true'}));
      cards.append(el); return el;
    });
    function mark() {
      seen.add(i);
      try {localStorage.setItem(seenKey,JSON.stringify([...seen]));} catch {}
      btns.forEach((el,k)=>{
        el.setAttribute('aria-pressed',String(k===i));
        el.lastChild.textContent=seen.has(k)?'✓':'';
      });
      title.textContent=names[i];
      progress.textContent='Үзсэн '+seen.size+' / 7';
    }
    function choose(k) {
      auto=false;goal=t=0;yaw=0;i=k;
      [a,b]=begin[i];
      refresh();mark();
    }
    function move(v) {
      auto=false;
      from=t;goal=v;elapsed=0;
      if(reduced) t=v;
      dirty=true;
    }
    const split=button('Задал',()=>move(1)),fold=button('Эвлүүл',()=>move(0));
    const inputs=['a','b'].map((label,j)=>slider({label,min:1,max:6,value:j?b:a,step:1,onInput:v=>{
      auto=false;
      if(j) b=v;else a=v;
      if(limited(i)&&a<=b) {
        if(j) {b=Math.min(5,b);a=b+1;} else {a=Math.max(2,a);b=a-1;}
      }
      refresh();
    }}));
    panel.replaceChildren(columns,equation,below,h('div',{class:'identity-actions'},split,fold),
      h('div',{class:'identity-sliders'},...inputs),note);
    stop=sprint(panel,R,sfx);
    function select(k,color) {
      active=k===active?-1:k;
      auto=false;
      if(active>=0&&!t&&(i===1||i===4||i===5||active>9)) move(1);
      paint(color);
      dirty=true;
    }
    // a² − b² дээр үржигдэхүүн (10, 11) нь тэгш өнцөгтийн өргөн, урт: хоёр хэсэг хамт тодорно.
    const lit=g=>g!==null&&(g===active||active>9&&g<2);
    function paint(color) {
      for(const m of root.children) {
        const p=m.userData.piece;
        m.material.emissive.set(p.color);
        m.material.emissiveIntensity=lit(p.group)?.75:.14;
      }
      const base=left[i], right=terms[i];
      const token=(s,k,c=hue(s))=>{
        const el=button(s,()=>select(k,c),'identity-term');
        el.style.setProperty('--paint',k===active&&color?color:c);el.setAttribute('aria-pressed',String(k===active||k>9&&(active===0||active===1)));
        return el;
      };
      const leftSide=i===2||i===6?[base.slice(0,2),' − ',token(base.slice(-2),right.length)]:[base];
      const body=[];
      right.forEach((s,k)=>{
        if(i===2) body.push(token('('+s+')',10+k));
        else {
          if(k) body.push(s.startsWith('−')?' − ':' + ');
          body.push(token(s.replace('−',''),k));
        }
      });
      const at=Array.from(equation.children).indexOf(document.activeElement);
      equation.replaceChildren(...leftSide,' = ',...(i>=5?['('+factor(i)+')(', ...body,')']:body));
      if(at>=0) equation.children[at]?.focus({preventScroll:true});
      note.textContent=notes[i];
      if(active>9) note.replaceChildren(h('b',null,active===10?'Тэгш өнцөгтийн өргөн · a − b = '+(a-b):'Тэгш өнцөгтийн урт · a + b = '+(a+b)),h('div',null,notes[i]));
      else if(active>=0) {
        const members=list.filter(p=>p.group===active&&!p.shell);
        const m=members[0];
        const text=members.map(p=>p.size.slice(0,i<3?2:3).join(' × ')).join(' + ');
        const n=sum(members.map(p=>p.size.reduce((x,y)=>x*y,1)));
        const detail=i===2&&active<2?['a · (a − b)','b · (a − b)'][active]+' = ':
          i===6&&active<3?'(a − b) · '+terms[i][active]+' = ':(m.sign===1?'Нэмэх':'Хасах')+' хэсэг · ';
        note.replaceChildren(h('b',null,detail+text+' = '+n),h('div',null,notes[i]));
      }
    }
    function refresh() {
      active=-1;
      inputs[0].set(a);inputs[1].set(b);
      inputs[0].querySelector('input').min=limited(i)?2:1;
      inputs[1].querySelector('input').max=limited(i)?5:6;
      list=layout(pieces(i,a,b),i,yaw);
      rebuild(root,list);
      below.textContent=proof(i,a,b);
      stage.setAttribute('aria-label',formula(i)+'. '+below.textContent);
      paint();dirty=true;
    }
    function render() {
      place(root,i,t);
      fit(root,camera,w,height);
      const open=t===1;
      tags=t===0||open?markers(root,camera,w,height,i,a,b,open):[];
      labels(overlay,tags,lit);
      columns.replaceChildren();
      if(open) {
        const names=i===2?['a·(a−b)','b·(a−b)','−b²']:i===6?[...terms[i],'−b³']:terms[i];
        const xs=names.map((s,k)=>{
          const ms=root.children.filter(m=>m.visible&&m.userData.piece.group===k);
          return sum(ms.map(m=>m.getWorldPosition(V()).project(camera).x+1))*w/(2*ms.length);
        });
        for(let j=0;j<xs.length;j++) xs[j]=clamp(xs[j],j?xs[j-1]+(i===2?78:48):35,w-35-(xs.length-j-1)*(i===2?78:48));
        names.forEach((s,k)=>columns.append(h('b',{style:'left:'+xs[k]+'px;--paint:'+hue(s)},s)));
      } else {
        const size=[(a+b)+'²',(a-b)+'²',a+'² − '+b+'²',(a+b)+'³',(a-b)+'³',a+'³ + '+b+'³',a+'³ − '+b+'³'][i];
        columns.textContent=(i<3?'Талбай':'Эзлэхүүн')+' · '+size+' = '+sum(values(i,a,b));
      }
      split.className='btn '+(goal?'ghost':'primary');
      fold.className='btn '+(goal?'primary':'ghost');
      wrap.setAttribute('data-open',String(open));
      if(open&&!auto&&!awarded&&seen.size===7) {awarded=true;completeLab();}
      dirty=false;
    }
    return {
      start(){refresh();mark();},
      tick(dt) {
        if(auto) {
          clock+=dt;
          if(clock>.55&&goal===0) {from=0;goal=1;elapsed=0;}
          if(clock>2.45) move(0);
        }
        if(t!==goal) {
          elapsed+=dt;
          const f=Math.min(1,elapsed/.8);
          t=f===1?goal:from+(goal-from)*f;
          dirty=true;
        }
        if(w!==stage.clientWidth||height!==stage.clientHeight) {w=stage.clientWidth;height=stage.clientHeight;dirty=true;}
        if(dirty&&w&&height) render();
      },
      touch(x,y,type) {
        if(type==='pointerdown') drag={x,y,yaw};
        if(!drag) return;
        if(Math.hypot((x-drag.x)*w,(y-drag.y)*height)>6) drag.moved=true;
        if(drag.moved&&!t) {
          auto=false;yaw=drag.yaw+(x-drag.x)*5;
          layout(list,i,yaw);dirty=true;
        }
        if(type!=='pointerup') return;
        if(!drag.moved) {
          const tag=tags.find(p=>p.group!==null&&Math.abs(p.x-x*w)<p.width/2&&Math.abs(p.y-y*height)<12);
          const ray=new T.Raycaster();
          ray.setFromCamera({x:2*x-1,y:1-2*y},camera);
          const hits=ray.intersectObjects(root.children.filter(m=>m.visible),false);
          const group=tag?.group??hits[0]?.object.userData.piece.group;
          if(group!=null) select(group,tag?.color??hits[0].object.userData.piece.color);
        }
        drag=null;
      }
    };
  })(ctx);
  return ()=>{stop();dispose();};
}

export default {
  id:'m-9-1',title:'7 томьёо — шоогоор баталъя',chapter:'Нэмэлт лаб',
  intro:'Энэ сэдвийг дээд ангид үзнэ. Гэхдээ шоо эвлүүлж чаддаг бол одоо ч ойлгоно!',
  goals:['Талбайг нүдээр, эзлэхүүнийг нэгж шоогоор тоолох','Хураангуй үржүүлэхийн долоон томьёог тайлбарлах','Тохирох томьёогоо сонгож цээжээр бодох'],
  lab:{mount,controls:'Чирж эргүүлнэ · Хэсгийг товшино',
    alt:'Нэгж нүдтэй хавтан, шооны задаргаа',
    hint:'**Задал** товчийг дараад ижил нэртэй хэсгүүдийг тоолоорой. Улаан хүрээтэй хэсгийг хасна. Долоон картыг үзээд сүүлчийн загвараа задалбал **нэг од** авна.'},
  concepts:[
    {icon:'🟧',title:'Талбай',text:'Нэгж зузаантай хавтанг эгц урдаас нь харъя. Нэг мөрөнд a нүд, нийт b мөр байвал нүүрний талбай нь **ab**. Энд ab гэдэг нь a · b гэсэн үг.'},
    {icon:'🧊',title:'Эзлэхүүн',text:'a² нүдтэй суурин дээр b давхар шоо өрвөл **a²b** ширхэг болно. Ирмэг бүр нь a урттай шоо a³ нэгж шоотой.'},
    {icon:'🟪',title:'Давхар тоолсон уу?',text:'Хоёр зурвас огтлолцвол нэг булан хоёуланд нь орно. Зурвас бүрийг хассаны дараа тэр буланг нэг удаа буцааж нэмнэ.'}
  ],
  facts:[{label:'Долоон томьёо',text:left.map((_,i)=>formula(i)).join('\n')},
    {label:'Яагаад заримдаа a > b байх ёстой вэ?',text:'Ирмэгийн урт эерэг байх ёстой. Тиймээс a − b урттай ирмэг зурахад a > b байна. Харин томьёо нь a, b ямар ч тоо байсан үнэн.'}],
  examples:tricks.map(([q,s,t,n])=>({title:q+' хэд вэ?',steps:[q+' = '+s,s+' = '+t,t+' = **'+n+'**']})),
  practice:{easy:exercises.slice(0,3),mid:exercises.slice(3,6),hard:exercises.slice(6)},
  quiz:[
    {type:'choice',q:'(a + b)² илэрхийлэлд хоёр зурвасын талбайн нийлбэр аль нь вэ?',choices:['ab','2ab','b²'],answer:'2ab',explain:'ab + ab = 2ab. Нэг нь босоо, нөгөө нь хэвтээ.'},
    {type:'choice',q:'(a − b)² гэж бодоход давхар хассан буланг яах вэ?',choices:['b² нэмнэ','b² хасна','ab нэмнэ'],answer:'b² нэмнэ',explain:'Буланг хоёр удаа хассан тул нэг удаа нэмнэ.'},
    {type:'choice',q:'(a + b)³ дотор a²b хэмжээтэй хэдэн хавтан бий вэ?',choices:['2','3','6'],answer:'3',explain:'Гурван чиглэлд тус бүр нэг хавтан бий.'},
    {type:'choice',q:'a³ + b³ нийлбэрийг a + b үржигдэхүүнтэй бичихэд нөгөө үржигдэхүүн нь аль вэ?',choices:['a² − ab + b²','a² + ab + b²','a² + b²'],answer:'a² − ab + b²',explain:'Хаалтыг задлахад a²b − a²b = 0, ab² − ab² = 0 болж, a³ + b³ үлдэнэ.'},
    {type:'choice',q:'Ирмэг нь 4 нэгж урттай шооноос 2 нэгжийн ирмэгтэй шоог авбал хэдэн нэгж шоо үлдэх вэ?',choices:['8','56','60'],answer:'56',explain:'4³ − 2³ = (4 − 2)(16 + 8 + 4) = 56.'}
  ],
  summary:['Хоёр зурвасын талбай нийлээд **2ab**.','(a + b)³ шоог задлахад хоёр шоо, гурван хавтан, гурван савх гарна.','a³ + b³ томьёоны хоёр дахь хаалтад −ab, харин a³ − b³ томьёонд +ab орно.'],
  glossary:[['Квадрат зэрэг','Тоог өөрөөр нь үржүүлсэн үржвэр.'],['Куб зэрэг','Нэг тоог гурван удаа үржигдэхүүн болгосон үржвэр.'],['Адилтгал','Үсгийн оронд ямар ч тоо тавьсан үнэн хэвээр байх тэнцэтгэл.']],
  links:[{title:'Квадрат зэрэг ба квадрат язгуур',url:'#/m-1-8'},{title:'Гишүүнчлэн үржүүлэх',url:'#/m-5-3'}]
};
