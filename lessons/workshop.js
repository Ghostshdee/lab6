// Тоглоом бүр өөрийн дүрс, алхмыг өгнө.
import { THREE as T, makeStage, h, button, canvasTexture } from './kit.js';
import { parts } from './fractions.js';

export function workshop(rounds,build) {
  return function mount({lessonId='',stage,panel,overlay,sfx,completeLab}) {
    const S=makeStage(stage,{pos:[0,3,12],target:[0,0,0],bg:0x172549});
    const {camera,scene,renderer}=S;
    S.controls.enabled=false;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Тайзны дээд хэсэг цэсний ард ороход алхмын дугаар асуулттайгаа үлдэнэ.
    const withQuestion=/^m-[234]-/.test(lessonId);
    const top=h('div',{class:withQuestion?'math-step small':'math-top'}), log=h('div',{class:'math-log','aria-live':'polite'});
    const ask=h('div',{class:'classify-q','aria-live':'polite','aria-atomic':'true'}), row=h('div',{class:'classify-row'});
    const feedback=h('div',{class:'math-feedback','aria-live':'polite'});
    if(!withQuestion) overlay.append(top);
    overlay.append(log);
    panel.append(h('div',{class:'classify'},withQuestion?top:null,ask,row),feedback);
    const shape=new T.BoxGeometry(), materials=new Map();
    function box(color,x,y,z,w,height,depth) {
      if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.38,metalness:.15}));
      const mesh=new T.Mesh(shape,materials.get(color));
      mesh.scale.set(w,height,depth);
      mesh.position.set(x,y,z);
      scene.add(mesh);
      return mesh;
    }
    let index=0,locked=false,awarded=false,pointer=null,aspect;
    function check(ok,why) {
      if(locked) return;
      feedback.replaceChildren(...parts((ok?'✓ ':'')+why));
      if(!ok) { sfx.bad(); return; }
      locked=true;
      sfx.ok();
      const last=index===rounds.length-1;
      if(last&&!awarded) { awarded=true; completeLab(); }
      const next=button(last?'Дахин тоглох ↻':'Цааш →',()=>{
        index=last?0:index+1;
        start();
        row.querySelector('.primary')?.focus();
      },'btn primary math-next');
      row.replaceChildren(next);
      next.focus();
    }
    const game=build({box,scene,row,log,feedback,sfx,check,reduced});
    function start() {
      locked=false;
      pointer=null;
      feedback.textContent='';
      const r=rounds[index];
      if(r.alt) stage.setAttribute('aria-label',r.alt);
      top.textContent=(index+1)+'/'+rounds.length+'  ·  '+r.label;
      ask.replaceChildren(...parts(r.ask));
      game.start(r);
    }
    const canvas=renderer.domElement;
    function point(e) {
      if(locked||pointer!==e.pointerId) return;
      const rect=canvas.getBoundingClientRect();
      game.touch(Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),(e.clientY-rect.top)/rect.height,e.type);
    }
    canvas.addEventListener('pointerdown',e=>{
      if(locked||pointer!==null||e.button!==0) return;
      pointer=e.pointerId;
      canvas.setPointerCapture(pointer);
      point(e);
    });
    canvas.addEventListener('pointermove',point);
    canvas.addEventListener('pointerup',e=>{
      point(e);
      if(pointer===e.pointerId) pointer=null;
    });
    canvas.addEventListener('pointercancel',()=>{pointer=null;});
    function tick(dt) {
      if(aspect!==camera.aspect) {
        aspect=camera.aspect;
        camera.zoom=aspect*Math.hypot(12,3)*Math.tan(camera.fov*Math.PI/360)/7;
        camera.updateProjectionMatrix();
      }
      game.tick(dt);
    }
    start();
    tick(0);
    S.onTick(tick);
    return ()=>S.dispose();
  };
}

// Самбарын нүүрэн дээрх тоо. Нэг хавтангийн зургийг дахин ашиглана.
export function tile(box,x,y,z,w,h) {
  const body=box(0x324b88,x,y,z,w,h,.45);
  body.material=body.material.clone();
  const map=canvasTexture(192,128,()=>{});
  const face=new T.Mesh(new T.PlaneGeometry(.96,.93),new T.MeshBasicMaterial({map,transparent:true}));
  face.position.z=.51;
  body.add(face);
  let last;
  function paint(value,color,bright=false) {
    body.material.color.set(color);
    body.material.emissive.set(bright?0x653600:0);
    const key=value+':'+bright;
    if(last===key) return;
    last=key;
    const g=map.image.getContext('2d');
    g.clearRect(0,0,192,128);
    g.fillStyle=bright?'#111c34':'#ffffff';
    g.font='900 102px system-ui';
    g.textAlign='center';
    g.fillText(String(value),96,100,178);
    map.needsUpdate=true;
  }
  return {body,paint};
}

// Товч болон хүрэлтээр нэг утгыг сонгоно. Зөвхөн шалгасны дараа алхам дуусна.
export function dial(rounds,build) {
  return workshop(rounds,ctx=>{
    const {row,log,feedback,sfx,check,reduced}=ctx;
    const game=build(ctx);
    let r,n,left,right,time,trial;
    function set(value,initial=false) {
      const v=Math.max(r.min,Math.min(r.max,value));
      if(!initial&&v===n) return;
      n=v;
      left.disabled=n===r.min;
      right.disabled=n===r.max;
      feedback.textContent='';
      time=initial||reduced?1:0;
      if(!initial) sfx.pop();
      log.replaceChildren(...parts(game.draw(r,n)));
      game.animate?.(time);
    }
    function submit() {
      const ok=n===r.answer;
      if(ok) { time=1; game.animate?.(1); game.win?.(r,n); }
      check(ok,ok?r.why:game.retry(r,n));
    }
    return {
      start(round) {
        r=round;
        left=button('←',()=>set(n-1),'choice');
        right=button('→',()=>set(n+1),'choice');
        left.setAttribute('aria-label','Өмнөх сонголт');
        right.setAttribute('aria-label','Дараах сонголт');
        row.replaceChildren(left,button('Шалгах',submit,'btn primary math-check'),right);
        set(r.start,true);
        game.start?.(r);
      },
      touch(x,y,phase) {
        // Тайзны дээд хэсгийг товшвол туршина. Доод хуваарийг чирвэл хариу сонгоно.
        if(game.tryIt) {
          if(phase==='pointerdown') trial=y>=0&&y<.6;
          if(y>=0&&y<.6) {
            if(trial&&phase==='pointerup') game.tryIt();
            return;
          }
          trial=false;
        }
        set(game.pick?game.pick(r,x,y):r.min+Math.round(x*(r.max-r.min)));
      },
      tick(dt) {
        game.tick?.(dt);
        if(time>=1) return;
        time=Math.min(1,time+dt*3);
        game.animate?.(time);
      }
    };
  });
}
