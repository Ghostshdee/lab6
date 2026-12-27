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
    const withQuestion=/^m-(?!1-|9-1$)\d+-/.test(lessonId);   // «7 томьёо»-г эс тооцвол 2-р бүлгээс хойш бүгд
    const top=h('div',{class:withQuestion?'math-step small':'math-top'}), log=h('div',{class:'math-log','aria-live':'polite'});
    const ask=h('div',{class:'classify-q','aria-live':'polite','aria-atomic':'true'}), row=h('div',{class:'classify-row'});
    const feedback=h('div',{class:'math-feedback','aria-live':'polite'});
    if(!withQuestion) overlay.append(top);
    if(/^m-([78]-|9-\d\d|1\d-)/.test(lessonId)) {   // 7-р бүлгээс хойш тэмдэглэл нь тайзны доорх самбарт
      log.className+=' geo-log';
      panel.append(log);
    } else overlay.append(log);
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
    const game=build({box,scene,camera,row,log,feedback,sfx,check,reduced,ask,stage,overlay});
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
          const upper=y>=0&&y<(game.split??.6);
          if(phase==='pointerdown') trial=upper;
          if(upper) {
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

// Тоон товчлуур, хоёр төлөвтэй үзүүлэн.
export function algebra(rounds,actions,build,min=0) {
  return dial(rounds.map(r=>({...r,min,max:min+9,start:min})),ctx=>{
    const {box,row,log,reduced,sfx}=ctx;
    const keys=Array.from({length:10},(_,i)=>tile(box,(i-4.5)*1.23,-1.86,0,1.15,1.18));
    const game=build(ctx);
    let round,value,t,target,toggle,solved;
    function render() { game.show(round,t,value,solved); }
    function change(end) {
      target=end;
      if(reduced) t=end;
      toggle.textContent=actions[end];
      if(round.reducedAsk) ctx.ask.textContent=end?round.reducedAsk:round.ask;
      if(round.reducedAlt) {
        const alt=end?round.reducedAlt:round.alt;
        ctx.stage.setAttribute('aria-label',alt);
        if(game.description) game.description.textContent=alt;
      }
      render();
    }
    return {
      split:.565,
      start(r) {
        round=r;
        solved=false;
        t=0;
        toggle=button(actions[0],()=>{
          change(1-target);
          // Цэсний ард орсон хэсгийг үзүүлнэ. Бүтэн харагдаж байвал гүйлгэхгүй.
          log.closest?.('.stage-wrap')?.scrollIntoView({block:'nearest'});
          sfx.pop();
        },'btn ghost math-jump');
        row.append(toggle);
        change(0);
      },
      tryIt(){toggle.click();},
      tick(dt) {
        game.tick?.(dt);
        if(t===target) return;
        t=target?Math.min(1,t+dt*3):Math.max(0,t-dt*3);
        render();
      },
      pick:(_,u)=>min+Math.round(4.5+(u-.5)*14/1.21),
      draw(r,n) {
        value=n;
        keys.forEach((k,i)=>{
          const v=i+min;
          k.paint(String(v).replace('-','−'),v===n?0xffbd40:0x215482,v===n);
        });
        if(r===round) render();
        return r.prompt+' · '+String(n).replace('-','−');
      },
      retry:r=>r.tip,
      win(r) {
        solved=true;
        change(1);
        log.textContent=r.result;
      }
    };
  });
}
