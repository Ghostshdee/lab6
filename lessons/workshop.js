// Машин, багц хоёрын нийтлэг тайз. Тоглоом бүр өөрийн товч, дүрсийг өгнө.
import { THREE as T, makeStage, h, button } from './kit.js';

export function workshop(rounds,build) {
  return function mount({stage,panel,overlay,sfx,completeLab}) {
    const S=makeStage(stage,{pos:[0,3,12],target:[0,0,0],bg:0x172549});
    const {camera,scene,renderer}=S;
    S.controls.enabled=false;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top=h('div',{class:'math-top'}), log=h('div',{class:'math-log'});
    const ask=h('div',{class:'classify-q'}), row=h('div',{class:'classify-row'});
    const feedback=h('div',{class:'math-feedback','aria-live':'polite'});
    overlay.append(top,log);
    panel.append(h('div',{class:'classify'},ask,row),feedback);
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
      feedback.textContent=(ok?'✓ ':'')+why;
      if(!ok) { sfx.bad(); return; }
      locked=true;
      sfx.ok();
      const last=index===rounds.length-1;
      if(last&&!awarded) { awarded=true; completeLab(); }
      row.replaceChildren(button(last?'Дахин тоглох ↻':'Цааш →',()=>{
        index=last?0:index+1;
        start();
      },'btn primary math-next'));
    }
    const game=build({box,scene,row,log,feedback,sfx,check,reduced});
    function start() {
      locked=false;
      pointer=null;
      feedback.textContent='';
      const r=rounds[index];
      top.textContent=(index+1)+'/'+rounds.length+'  ·  '+r.label;
      ask.textContent=r.ask;
      game.start(r);
    }
    const canvas=renderer.domElement;
    function point(e) {
      if(locked||pointer!==e.pointerId) return;
      const rect=canvas.getBoundingClientRect();
      game.touch(Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)));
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
