// Тоон шулуун дээрх аяллууд
import { THREE as T, makeStage, button, h } from './kit.js';

export const num = n => String(n).replace('-', '−');
export const term = n => n < 0 ? '(' + num(n) + ')' : num(n);
export const task = (key,title,gen) => ({key,title,gen});
export function problem(q,answer,hints,solution,choices) {
  return choices ? {type:'choice',q,answer,hints,solution,choices} : {type:'num',q,answer,hints,solution};
}

function landscape(scene,colors) {
  const box = new T.BoxGeometry(), ball = new T.SphereGeometry(1,16,12);
  const mats = new Map();
  function part(parent,shape,color,x,y,z,w,height,depth,lit=false) {
    const key = color + ':' + lit;
    if (!mats.has(key)) mats.set(key,lit ? new T.MeshBasicMaterial({color}) :
      new T.MeshStandardMaterial({color,roughness:.42,metalness:.09}));
    const mesh = new T.Mesh(shape,mats.get(key));
    mesh.scale.set(w,height,depth);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  // Цаст оргил, одод, сар
  const cone = new T.ConeGeometry(1,1,6);
  for (const [x,height] of [[-6,2.4],[-3.8,3.6],[-1.4,1.8],[1.8,2.5],[4.3,2],[6,3.4]]) {
    part(scene,cone,colors[0],x,height/2-2,-3,2.9,height,2);
    part(scene,cone,0xb9e5ff,x,height*.86-1.99,-3,.83,height*.28,.58);
  }
  part(scene,ball,0xffdd98,4,1.65,-3,.48,.48,.48,true);
  const dots = [];
  for(let i=1;i<=65;i++) dots.push(7*Math.sin(i*72),.3+2.2*Math.sin(i*31)**2,-3.1);
  scene.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dots,3)),
    new T.PointsMaterial({color:0xdcf3ff,size:.048})));
  part(scene,box,0x26365b,0,-.39,0,12.95,.36,1.28);
  part(scene,box,colors[1],0,-.44,.645,12.85,.05,.025,true);
  // Роботын гэрэл, дуулга, нүүр, хоёр гутал
  const bot = new T.Group(), feet = [];
  scene.add(bot);
  part(bot,ball,0xff9c25,0,.59,0,.43,.42,.37);
  part(bot,box,0x233459,0,.64,-.31,.79,.65,.38);
  part(bot,ball,0xfffbdd,0,1.16,0,.64,.53,.52);
  part(bot,ball,0x142041,0,1.17,.25,.57,.41,.36);
  part(bot,box,0xffca63,0,1.73,0,.055,.33,.055);
  const light=part(bot,ball,0xffcd43,0,1.94,0,.14,.14,.14,true);
  for(const d of [-1,1]) {
    part(bot,ball,0x82ffff,d*.21,1.2,.59,.07,.13,.05,true);
    part(bot,ball,0xffaf31,d*.6,1.15,0,.12,.23,.21);
    part(bot,ball,0xfff1db,d*.48,.59,.06,.14,.25,.15).rotation.z=d*.42;
    feet.push(part(bot,ball,0x344879,d*.24,.14,.1,.21,.15,.32));
  }
  return {part,box,bot,light,feet};
}

function jumpArc(scene,x,a,b,height,color) {
  const points=Array.from({length:19},(_,k)=>{
    const t=k/18;
    return new T.Vector3(x(a+(b-a)*t),.06+4*height*t*(1-t),.22);
  });
  const curve=new T.CatmullRomCurve3(points);
  const arc=new T.Mesh(new T.TubeGeometry(curve,20,.036,5,false),new T.MeshBasicMaterial({color}));
  scene.add(arc);
  return arc;
}

export function journey({min,max,step=1,colors,rounds,rhythm}) {
  return function mount({stage,overlay,panel,sfx,completeLab}) {
    const S=makeStage(stage,{pos:[0,3.7,12],target:[0,.6,0],bg:colors[2]});
    const {scene,camera,controls,renderer}=S;
    controls.enabled=false;
    const canvas=renderer.domElement;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const {bot,feet,part,box,light}=landscape(scene,colors);
    const count=(max-min)/step, x=n=>12*(n-min)/(max-min)-6;
    const tiles=[],labels=[];
    const header=h('div',{class:'math-top'}), log=h('div',{class:'math-log','aria-live':'polite'});
    const tag=h('span',{class:'math-tag'});
    overlay.append(header,log,tag);
    // Үсрэлтийн нум бүр ижил урттай. Буцаж явахад мөр нь богиносно.
    const arcs=[];
    const bells=rhythm?.({scene,part,sfx,reduced,arc:(...args)=>jumpArc(scene,x,...args)});
    if(step>1) {
      for(let i=0;i<count;i++) {
        arcs.push(jumpArc(scene,x,min+i*step,min+(i+1)*step,.85,0xffe09c));
      }
    }
    for(let i=0;i<=count;i++) {
      const n=min+i*step;
      const tile=part(scene,box,n<0?0x398fc7:n>0?0xf68b58:0xffdb6c,x(n),-.14,0,11.3/count,.28,1.4);
      tile.material=tile.material.clone();
      tiles.push(tile);
      const label=h('b',{class:'math-tick',style:'left:'+(8+84*i/count)+'%'},num(n));
      overlay.append(label);
      labels.push(label);
    }
    // Хуваарийн захыг өргөний 8 ба 92 хувьд тогтооно.
    function fit() {
      camera.zoom=.84*camera.aspect*Math.hypot(12,3.1)*Math.tan(camera.fov*Math.PI/360)/6;
      camera.updateProjectionMatrix();
    }
    fit();
    const question=h('div',{class:'classify-q'}), row=h('div',{class:'classify-row'}),
      feedback=h('div',{'aria-live':'polite',class:'math-feedback'});
    panel.append(h('div',{class:'classify'},question,row),feedback);
    const pattern=h('div',{class:'math-pattern'});
    if(step>1) panel.append(h('div',null,h('b',null,'−3-аар үржүүлье'),pattern));
    let index=0, round, at, solved, awarded=false, drag=null, movement=null, aspect=camera.aspect;
    function highlight() {
      const from=round.origin ?? round.start;
      tag.hidden=!round.tag;
      tag.textContent=round.place && solved ? num(at) : round.tag||'';
      arcs.forEach((arc,i)=>{
        const n=min+i*step;
        arc.visible=n>=Math.min(0,at)&&n<Math.max(0,at);
      });
      if(step>1) {
        // Үржүүлэгч 1-ийг тайлбарт өгч, 0-ийг дараагийн алхамд асууна.
        const known=[4,3,2,0,-1,-2,-2][index]+(solved||index===6?0:1);
        pattern.replaceChildren(...[4,3,2,1,0,-1,-2].map(k=>{
          const shown=k>=known;
          return h('span',{class:at===-3*k&&shown?'current':''},'×'+term(k),h('b',null,shown?num(-3*k):'？'));
        }));
      }
      tiles.forEach((tile,i)=>{
        const n=min+i*step, track=n>=Math.min(at,from)&&n<=Math.max(at,from);
        tile.material.emissive.set(n===at?0xffad16:round.beacons?.includes(n)?0x45ffd3:track?0x285878:0);
        labels[i].style.color=n===at?'#ffdd73':round.beacons?.includes(n)?'#70ffdf':'#fff';
      });
      header.textContent=(index+1)+'/'+rounds.length+'  ·  '+round.label;
      log.textContent=bells ? bells.show(at) : 'Байрлал '+num(at)+'   ·   '+(round.jump ?
        'Үсрэлт '+Math.abs((at-round.start)/step) : round.place ?
        'Тэгээс '+Math.abs(at)+' нэгж' : 'Шилжилт '+(at>round.start?'+':'')+num(at-round.start));
    }
    function pose(n,lift=0,stride=0) {
      bot.position.set(x(n),lift,0);
      if(round.tag) tag.style.left=(50+7*x(n))+'%';
      feet[0].position.z=.1+stride;
      feet[1].position.z=.1-stride;
      bot.rotation.z=-stride*.48;
    }
    function move(n,instant=false) {
      const from=at;
      at=n;
      movement=instant||reduced||n===from ? null : {from,time:0,steps:bells?1:Math.abs(n-from)/step};
      if(!movement) pose(n);
      highlight();
      if(bells&&!instant) bells.ring(at);
    }
    S.onTick(dt=>{
      if(aspect!==camera.aspect) { aspect=camera.aspect; fit(); }
      bells?.tick(dt);
      if(!movement) return;
      const m=movement;
      m.time+=dt;
      const t=Math.min(m.steps,m.time/(step>1||bells ? .38 : .21));
      if(t===m.steps) { pose(at); movement=null; return; }
      const arc=t%1;
      pose(m.from+(at-m.from)*t/m.steps,4*arc*(1-arc)*(step>1||bells ? .85 : .16),.19*Math.sin(t*Math.PI));
    });
    function reply(value) {
      if(solved) return;
      if(value!==round.answer) {
        feedback.textContent=round.tip;
        sfx.bad();
        return;
      }
      solved=true;
      if(round.to!=null) move(round.to);
      else highlight();
      light.material.color.set(0x55ffae);
      sfx.ok();
      feedback.textContent='✓ '+round.why;
      const last=index===rounds.length-1;
      if(last&&!awarded) { awarded=true; completeLab(); }
      row.replaceChildren(button(last?'Дахин тоглох ↻':'Цааш →',()=>{
        index=last?0:index+1;
        start();
      },'btn primary math-next'));
    }
    function shift(d) {
      if(solved) return;
      if(round.beats) {
        const beat=round.beats.find(n=>n>at);
        if(beat==null) return;
        move(beat);
        if(beat===round.answer) reply(beat);
        return;
      }
      const n=at+d*step;
      if(n<min||n>max) { feedback.textContent='Замын захад ирлээ. Нөгөө тийшээ яваарай.'; return; }
      feedback.textContent='';
      move(n);
      if(round.jump && n===round.answer) reply(n);
    }
    function start() {
      round=rounds[index]; solved=false; drag=null;
      light.material.color.set(0xffcd43);
      at=round.start; move(at,true);
      question.textContent=round.ask;
      feedback.textContent='';
      if(round.options) row.replaceChildren(...round.options.map(v=>button(num(v),()=>reply(v),'choice')));
      else if(round.beats) row.replaceChildren(button('Дараагийн цохилт →',()=>shift(1),'btn primary math-jump'));
      else if(round.jump) row.replaceChildren(button('← 3 нэгж үсрэх',()=>shift(-1),'btn primary math-jump'));
      else row.replaceChildren(button('← 1',()=>shift(-1),'choice'),button('Шалгах',()=>reply(at),'btn primary math-check'),
        button('1 →',()=>shift(1),'choice'));
    }
    // Хурууны байрлалыг хамгийн ойрын бүхэл тоонд шилжүүлнэ.
    function point(e) {
      const rect=canvas.getBoundingClientRect();
      const t=((e.clientX-rect.left)/rect.width-.08)/.84;
      const n=min+step*Math.round(count*Math.max(0,Math.min(1,t)));
      if(n!==at||movement) move(n,true);
    }
    canvas.addEventListener('pointerdown',e=>{
      if(solved||drag!==null||e.button!==0||round.options) return;
      drag=e.pointerId;
      canvas.setPointerCapture(drag);
      if(round.place) point(e);
    });
    canvas.addEventListener('pointermove',e=>{
      if(drag===e.pointerId&&round.place&&!solved) point(e);
    });
    canvas.addEventListener('pointercancel',()=>{drag=null;});
    canvas.addEventListener('pointerup',e=>{
      if(e.pointerId!==drag||solved) return;
      drag=null;
      if(round.place) { point(e); reply(at); }
      else if(round.jump) shift(-1);
      else {
        const r=canvas.getBoundingClientRect();
        shift(e.clientX<r.left+r.width*(.5+.07*x(at))?-1:1);
      }
    });
    start();
    return ()=>S.dispose();
  };
}
