import { THREE as T, makeStage, h, canvasTexture } from './kit.js';
import { elements as all, families, city, saveCity, stats, grade, day } from './elementuud.js';

const colors = { nm:'#42e6bc', ng:'#76bfff', al:'#c88aff', ae:'#ff97cd', ml:'#d0ef64', ha:'#ffdd58',
  pt:'#80e5ff', tm:'#ff9966', la:'#ff758c', ac:'#9f9aff', un:'#c3cad8' };
const byZ = z => all[z-1];
export const order = [...new Set([...all.slice(0,20),
  ...'Fe Cu Zn Ag Sn I Au Hg Pb Ni Cr Mn Ti Co Br Kr Sr W Pt U Ba Cd Xe Cs Mo'.split(' ').map(s => all.find(x=>x.s===s)), ...all])];
export function address(x) {
  return x.g ? [x.g, x.p] : [x.z - (x.p === 6 ? 54 : 86), x.p + 2];
}
const place = x => x.g ? `${x.p}-р үе · ${x.g}-р бүлэг` : `${x.p}-р үе · доод ${x.p-5}-р эгнээний ${address(x)[0]-2}-р байр`;
function mix(a) {
  for (let i=a.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
// Ижил зүйлд хэрэглэгддэг элемент (зоос: никель ба зэс) сонголтод зэрэг орвол хоёр зөв хариулт гарна. Тиймээс хасна.
const rival={1:[8],2:[1,10],7:[8,18],8:[7],10:[2,18,36],11:[17],14:[32],15:[16],17:[35],18:[2,10,36,54,74],20:[12,15,38],21:[22,23],22:[24,40],23:[24,25,26],24:[26],25:[26],27:[29],28:[26,29,30,46,78],
  29:[13,47,79],30:[26],32:[14],33:[51],35:[53],37:[55],38:[12,20],39:[65,68,70],45:[46,78],49:[50],50:[47,82],52:[34,48,49],54:[18,36,53],55:[37],56:[53],58:[57,59,60],60:[59,62],62:[60],66:[59,60,65],
  68:[69,70],70:[39,65,68],73:[41,74,79],74:[42,73,75,76],75:[72,73,74],76:[77],78:[46,47,79],79:[47],85:[87],89:[88],92:[90,94],98:[97],108:[110],110:[108],114:[115],115:[114]};
export function question(x, kind) {
  const near = all.filter(y=>y.z!==x.z && (kind!==2 || y.o!==x.o && !rival[x.z]?.includes(y.z))).sort((a,b)=>Math.abs(a.z-x.z)-Math.abs(b.z-x.z));
  const family = near.filter(y=>x.g ? y.g===x.g : x.f===y.f);
  const pool = [...new Set([...mix(family.slice(0,4)).slice(0,1), ...mix(near.slice(0,6))])];
  const clue = all.some(y=>y.z!==x.z && y.o===x.o) ? ` (№${x.z})` : '';
  const q = [`«${x.s}» ямар элементийн тэмдэг вэ?`, `«${x.n}» элементийг яаж тэмдэглэдэг вэ?`,
    x.z===2 ? 'Баярын бөмбөлгийг хөөргөхөд аль хийг ашигладаг вэ?' : `«${x.o}»${clue} гэхээр аль элементийг санах вэ?`,
    'Хар байшинд аль элемент амьдардаг вэ?'][kind];
  const label = y => kind===1 ? y.s : y.n;
  return {type:'choice', q, answer:label(x), choices:mix([x,...pool.slice(0,3)]).map(label)};
}

// Нэг зурагт 118 дүрс, 118 тэмдэг. Хоосон буюу танигдаагүй дүрсний оронд үсгийг нь тавина.
const icons=[];
function atlas() {
  return canvasTexture(1024,1024,g=>{
    g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='white';
    g.font='44px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    all.forEach((x,i)=>g.fillText(x.e,i%16*64+32,Math.floor(i/16)*64+33,58));
    g.fillText('\u{10ffff}',992,481,58);
    const pixels=g.getImageData(0,0,1024,512).data;
    g.clearRect(960,448,64,64);
    all.forEach((x,i)=>{
      const u=i%16*64, v=Math.floor(i/16)*64;
      let found=false;
      for(let j=0;j<4096 && !found;j++) {
        const offset=4*((j>>6)*1024+j%64)+3;
        const alpha=pixels[4*(v*1024+u)+offset];
        found=alpha>0 && alpha!==pixels[4*(448*1024+960)+offset];
      }
      icons[x.z]=found?x.e:x.s;
      if(!found) {
        g.clearRect(u,v,64,64);
        g.fillStyle='white'; g.font='bold 36px sans-serif'; g.fillText(x.s,u+32,v+32,60);
      }
      g.fillStyle='#0a1231'; g.font='900 40px sans-serif'; g.fillText(x.s,u+32,v+546,60);
    });
  });
}

// Шөнийн хот. Цонх, гудамжны гэрэл, машиныг шейдерээр зурна: зураг ачаалахгүй, 118 байшин нэг дуудалтаар гарна.
const HASH='float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}';
const TINT='\n#ifdef USE_INSTANCING_COLOR\nvC=instanceColor;\n#else\nvC=vec3(.5);\n#endif\n';
const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
const tall=z=>.52+1.12*Math.pow(z/118,.8);   // дугаар ихсэх тусам байшин өндөр

export function build(view, reduced, pick) {
  const {scene, camera, controls}=view;
  scene.fog=null;
  controls.enabled=false;
  const spin={value:0}, col=new T.Color(), obj=new T.Object3D(), batches=[];
  const flat=color=>new T.MeshBasicMaterial({color}), box=new T.BoxGeometry();
  const glow=(vert,frag)=>new T.ShaderMaterial({uniforms:{t:spin},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:vert,fragmentShader:frag+END});
  function batch(n,mat=flat(0xffffff),geo=box) {
    const mesh=new T.InstancedMesh(geo,mat,n);
    mesh.frustumCulled=false;
    mesh.boundingSphere=new T.Sphere(new T.Vector3(),20);   // байшин өсөж намсдаг тул сонголтын хүрээг тогтмол авна
    scene.add(mesh); batches.push(mesh);
    return mesh;
  }
  const add=(geo,mat)=>{ const m=new T.Mesh(geo,mat); scene.add(m); return m; };
  const per=(mesh,name,n,k)=>{ const a=new T.InstancedBufferAttribute(new Float32Array(n*k),k); mesh.geometry.setAttribute(name,a); return a; };

  // Байшин: доороо гудамжны гэрэлтэй, оройдоо гэр бүлийнхээ өнгөтэй хүрээтэй. Цонх нь сурах тусам шар асна.
  const homes=batch(118,new T.ShaderMaterial({vertexShader:`attribute vec2 state; varying vec3 vP,vN,vC,vS; varying vec2 vL;
    void main(){ vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vP=position*vS; vN=normal; vL=state;${TINT}gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 vP,vN,vC,vS; varying vec2 vL; ${HASH}
    void main(){ float y=vP.y+vS.y*.5; vec3 c;
      if(vL.x<0.) c=vec3(.004,.005,.012);
      else if(vN.y>.5){ vec2 q=abs(vP.xz)/(vS.xz*.5); c=mix(vC*.16,vC*1.1,smoothstep(.78,.9,max(q.x,q.y))); }
      else { bool side=abs(vN.x)>.5; float u=side?vP.z:vP.x, W=side?vS.z:vS.x;
        vec2 g=vec2((u/W+.5)*4.,(y-.08)/.165), id=floor(g), f=fract(g);
        float pane=step(.2,f.x)*step(f.x,.8)*step(.22,f.y)*step(f.y,.8)*step(.08,y)*step(y,vS.y-.11);
        float r=hash(id+vL.y*17.3+vN.xz*3.1), on=step(r,mix(.24,.92,vL.x));
        vec3 warm=vec3(1.35,.98,.42), cool=vec3(.42,.66,1.25);
        vec3 lamp=mix(vec3(.05,.075,.2),mix(cool,warm,max(vL.x,step(.6,hash(id*1.7+vL.y)))),on);
        vec3 wall=mix(vec3(.022,.03,.085),vC,.06+.42*exp(-y*4.5));
        c=mix(wall,lamp,pane*mix(1.,.45,smoothstep(.6,1.4,fwidth(g.y))))*(side?.6:1.);
        c=mix(c,vC*1.15,smoothstep(vS.y-.07,vS.y-.045,y)); }
      gl_FragColor=vec4(c,1.);${END}`}),box.clone());
  const state=per(homes,'state',118,2);
  const roofs=batch(118), blocks=batch(118);
  // Газарт туссан гэрэл
  const glows=batch(118,glow(`varying vec2 vU; varying vec3 vC; void main(){ vU=uv;${TINT}gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    `varying vec2 vU; varying vec3 vC; void main(){ float a=pow(max(0.,1.-length(vU-.5)*2.),2.2); gl_FragColor=vec4(vC*a,a);`),new T.PlaneGeometry());
  // Хотын захын жижиг гэрлүүд хүртэл үргэлжлэх газар
  const land=add(new T.PlaneGeometry(110,90),new T.ShaderMaterial({vertexShader:'varying vec2 p; void main(){p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p; ${HASH}
    void main(){ float d=length(max(abs(p+vec2(0.,.35))-vec2(9.9,8.6),0.));
      vec2 g=p*1.5, id=floor(g), f=fract(g)-.5; float r=hash(id);
      float s=smoothstep(.17,.04,length(f-(vec2(hash(id+3.),hash(id+7.))-.5)*.6))*step(.66,r);
      vec3 c=vec3(.0045,.007,.026)+exp(-d*.5)*vec3(.008,.012,.045);
      c+=s*mix(vec3(.3,.5,1.2),vec3(1.2,.75,.3),step(.84,r))*.5*smoothstep(.5,1.6,d);
      gl_FragColor=vec4(mix(vec3(.003,.0045,.016),c,smoothstep(26.,3.,d)),1.);${END}`}));
  land.rotation.x=-Math.PI/2; land.position.y=-.12;
  // Хүснэгтийн дээд хоосон зайд хотын неон хаяг
  const title=add(new T.PlaneGeometry(9,4.5),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:canvasTexture(1024,512,g=>{
    g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#d9f6ff'; g.shadowColor='#1fa2ff'; g.shadowBlur=46;
    for(const [s,n,y] of [['ЭЛЕМЕНТИЙН',136,150],['ХОТ',206,336],['ЭЛЕМЕНТИЙН',136,150],['ХОТ',206,336]]) { g.font=`900 ${n}px Nunito,sans-serif`; g.fillText(s,512,y,940); }
  })}));
  title.position.set(-2.1,1.3,-5.55); title.rotation.x=-.93;
  const signs=new T.MeshBasicMaterial({map:atlas(),transparent:true,depthWrite:false,side:T.DoubleSide});
  signs.forceSinglePass=true;
  // Нэг дуудалтаар бүх самбарыг зурна. Дүрс л босоо тэнхлэгээр эргэж, хөвнө.
  signs.onBeforeCompile = shader=>{
    shader.uniforms.spin=spin;
    shader.vertexShader='attribute float tile; uniform float spin;\n'+shader.vertexShader
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        vMapUv = (vec2(mod(tile,16.),15.-floor(tile/16.)) + uv*.96+.02)/16.;`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        if(tile<128.) {float a=.55*sin(spin*.9+tile*.7)*step(.001,spin);
          transformed.x*=cos(a); transformed.z+=position.x*sin(a); transformed.y+=.07*sin(spin*1.7+tile);}`);
  };
  const planes=batch(236,signs,new T.PlaneGeometry());
  planes.geometry.setAttribute('tile',new T.InstancedBufferAttribute(Float32Array.from({length:236},(_,i)=>i<118?i:i+10),1));
  planes.renderOrder=3;
  function put(mesh,i,x,y,z,w,h,d,rx=0) {
    obj.position.set(x,y,z); obj.rotation.x=rx;
    obj.scale.set(w,h,d); obj.updateMatrix(); mesh.setMatrixAt(i,obj.matrix);
  }
  const tint=(mesh,i,c,k=1)=>mesh.setColorAt(i,col.set(c).multiplyScalar(k));
  const rowZ=r=>(r-5)*1.74+(r>7 ? .55 : 0);
  const coords=all.map(x=>{
    const [c,r]=address(x);
    return [(c-9.5)*1.05,rowZ(r)];
  });
  coords.forEach(([x,z],i)=>{ put(blocks,i,x,-.05,z,.98,.05,1.02); put(glows,i,x,-.02,z+.1,2.1,2.3,1,-Math.PI/2); });
  const roads=batch(9,flat('#141d45'));
  for(let i=0;i<9;i++) put(roads,i,0,-.075,rowZ(i+1)+.87,19.6,.02,.42);
  // Гудамжаар урсах машинууд: баруун тийш цагаан, зүүн тийш улаан
  const N=108, cars=batch(N,glow(`attribute vec4 way; uniform float t; varying vec2 vU; varying vec3 vC; void main(){ float dir=sign(way.z); vU=vec2(dir>0.?uv.x:1.-uv.x,uv.y);
      vec3 q=vec3(position.x*way.w,-.05,way.y-position.y*.12);
      q.x+=mod(way.x+way.z*t+9.8,19.6)-9.8; vC=(dir>0.?vec3(1.3,1.2,.95):vec3(1.5,.22,.16))*smoothstep(9.8,8.6,abs(q.x));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.); }`,
    'varying vec2 vU; varying vec3 vC; void main(){ float a=smoothstep(0.,.75,vU.x)*smoothstep(1.,.92,vU.x)*smoothstep(0.,.4,vU.y)*smoothstep(1.,.6,vU.y); gl_FragColor=vec4(vC*a,a);'),new T.PlaneGeometry());
  const way=per(cars,'way',N,4);
  for(let i=0;i<N;i++) { const dir=i%2?1:-1; way.setXYZW(i,-9.8+19.6*((i*7919)%N/N),rowZ(i%9+1)+.87+dir*.09,dir*(.7+(i*37%10)*.07),.5+(i*53%7)*.07); }
  // Сонгосон байшинг тэнгэрээс гэрэлтүүлнэ
  const beam=add(new T.CylinderGeometry(.75,.6,5,40,1,true),glow('varying float y,k; void main(){y=uv.y; vec4 m=modelViewMatrix*vec4(position,1.); k=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz))); gl_Position=projectionMatrix*m;}',
    'varying float y,k; void main(){ float a=pow(1.-y,1.4)*k*k*.6; gl_FragColor=vec4(vec3(1.,.86,.42)*a,a);'));
  beam.material.side=T.DoubleSide;
  const halo=add(new T.RingGeometry(.62,.7,56),new T.MeshBasicMaterial({color:'#ffe58a',transparent:true,depthWrite:false}));
  halo.rotation.x=-Math.PI/2; halo.renderOrder=2;

  let focus, dark, hero=-1, moving=true, t=0, distance=0, pitch=.93, tilt=.8, aspect=0, far=30, mid=.32;
  // Хот бүхэлдээ тайзаа дүүргэх зайг тооцно (дүрсний орой, доод эгнээний ирмэг хүртэл).
  const probe=new T.PerspectiveCamera(), v=new T.Vector3();
  const edge=[[9.5,2,-7.1],[9.5,2.3,3.6],[9.5,0,4.1],[7.5,0,8.2]];
  function fit() {
    aspect=camera.aspect; probe.fov=camera.fov; probe.aspect=aspect; probe.updateProjectionMatrix();
    for(far=22;far<80;far+=.5) {
      let lo=9, hi=-9, wide=0;
      probe.position.set(0,.55+far*Math.sin(.93),mid+far*Math.cos(.93)); probe.lookAt(0,.55,mid); probe.updateMatrixWorld();
      for(const e of edge) { v.set(...e).project(probe); lo=Math.min(lo,v.y); hi=Math.max(hi,v.y); wide=Math.max(wide,Math.abs(v.x)); }
      const off=(lo+hi)/2+.03;
      if(Math.abs(off)>.01) mid-=off*4;
      if(wide<.97 && hi<.93 && lo>-.97) break;
    }
  }
  // Байшин now-оос aim хүртэл зөөлөн өснө: эхлээд дугаарын дарааллаар газраас ургаж, ойртоход урд эгнээ намсана.
  const now=new Float32Array(118), aim=new Float32Array(118), on=new Float32Array(118);   // on: асах ёстой цонх
  function place() {
    const s=Math.sin(tilt), c=Math.cos(tilt);
    all.forEach((e,i)=>{
      const [x,z]=coords[i], k=now[i], h=tall(e.z)*k+.01, up=Math.min(1,k*4.5), top=h+.34*up;
      const big=Math.max(0,Math.min(1,k*1.6-.6))*(i===hero && focus ? 1.4 : 1), w=dark && i===hero ? 0 : 1;
      put(homes,i,x,h/2,z,.82,h,.8);
      put(roofs,i,x,top,z+.12,.95*up,.64*up,.07,-tilt);
      put(planes,i,x,top+.3+.32*big,z-.1,.62*big*w,.62*big,1,-tilt);
      put(planes,i+118,x,top+s*.05,z+.12+c*.05,.86*up*w,.76*up,1,-tilt);
    });
    for(const m of [homes,roofs,planes]) m.instanceMatrix.needsUpdate=true;
  }
  function paint(active, close, hide=false) {
    const near=close && active, front=near ? address(active)[1] : 99;
    hero=active ? active.z-1 : -1; dark=hide; moving=true;
    focus=near ? [...coords[hero],tall(active.z)*1.15] : null;
    halo.visible=beam.visible=!!active;
    if(active) {
      const [x,z]=coords[hero];
      halo.position.set(x,-.02,z); beam.position.set(x,2.5,z);
    }
    all.forEach((e,i)=>{
      const me=i===hero, black=hide && me, lit=!black && city.cards[e.z]?.[2]?1:0;
      const color=black?'#01020a':colors[e.f], row=address(e)[1];
      const k=black || me && near ? 1 : near && !hide ? row<front ? .11 : .36 : lit ? 1.1 : .55;
      aim[i]=me && near ? 1.15 : row>front ? .22 : 1;
      on[i]=lit; state.setXY(i,black?-1:Math.min(lit,Math.max(0,state.getX(i))),i*.37%1);
      tint(homes,i,color,k); tint(roofs,i,color,k); tint(planes,i,'white',Math.min(1,k*1.2)); tint(planes,i+118,'white');
      tint(blocks,i,black?'#000001':lit?'#d08b22':'#0d1533',lit?k:1); tint(glows,i,black?'#000000':lit?'#ffb84a':color,lit?k*1.7:k);
    });
    state.needsUpdate=true;
    for(const m of batches) if(m.instanceColor) m.instanceColor.needsUpdate=true;
  }
  view.onPick(()=>[homes,roofs,blocks,planes],hit=>pick(all[hit.instanceId%118]));
  view.onTick(dt=>{
    if(aspect!==camera.aspect) fit();
    const k=reduced||!distance?1:1-Math.exp(-dt*5), target=controls.target;
    const want=focus ? Math.max(7.6,9/camera.aspect) : far, lean=focus ? .42 : .8;
    distance+=(want-distance)*k;
    pitch+=((focus?.52:.93)-pitch)*k;
    target.x+=((focus?focus[0]:0)-target.x)*k;
    target.z+=((focus?focus[1]:mid)-target.z)*k;
    target.y+=((focus?focus[2]*.75+.35:.55)-target.y)*k;
    camera.position.set(target.x,target.y+distance*Math.sin(pitch),target.z+distance*Math.cos(pitch));
    title.material.opacity+=((focus?0:1)-title.material.opacity)*k;
    if(moving) {
      moving=Math.abs(lean-tilt)>.004;
      tilt=moving ? tilt+(lean-tilt)*k : lean;
      const r=reduced?1:1-Math.exp(-dt*7);
      for(let i=0;i<118;i++) {
        const d=aim[i]-now[i], w=state.getX(i);
        if(w>=0 && w<on[i]) { state.setX(i,reduced?1:Math.min(1,w+dt*.8)); state.needsUpdate=moving=true; }   // цонхнууд нэг нэгээрээ асна
        if(!reduced && t*85<i) moving=true;
        else if(Math.abs(d)>.004) { now[i]+=d*r; moving=true; }
        else now[i]=aim[i];
      }
      place();
    }
    if(!reduced) {
      t+=dt;
      if(!view.lite || t-spin.value>.08) spin.value=t;
      halo.scale.setScalar(1+.05*Math.sin(t*4));
    }
  });
  return {paint, dispose(){batches.forEach(m=>m.dispose()); view.dispose();}};
}

function mount({stage,overlay,panel,z,completeLab,sfx}) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const view=makeStage(stage,{pos:[0,30,22],maxDist:85,minDist:4,fov:27,bg:0x05081a});
  const wrap=stage.parentElement;
  const btn=(text,onclick,cls='',label=text)=>h('button',{class:'btn '+cls,type:'button',onclick,'aria-label':label},text);
  const row=(cls,...kids)=>h('div',{class:'city-'+cls},...kids);
  const modes=row('modes'), status=row('progress'), content=h('div',{'aria-live':'polite',class:'city-content'});
  wrap.before(modes);
  panel.append(content,status);
  wrap.classList.add('city-view');
  const badge=h('span',{class:'city-badge'}), zoom=btn('Хот бүхэлдээ',()=>{
    close=!close; show();
  },'city-zoom');
  overlay.append(badge,zoom);
  let current=byZ(z||1), close=!!z, mode=0, start=-1, index=0, deck=[], turn=0, score=0, answered=false;
  const map=build(view,reduced,x=>{
    if(!mode && (start<0 || x!==current)) travel(x,true);
  });
  const jump=h('select',{class:'city-jump','aria-label':'Элемент сонгох',onchange:()=>travel(byZ(+jump.value),true)},
    h('option',{value:'',disabled:true},'Байшин сонгох…'),
    Object.entries(families).map(([key,name])=>h('optgroup',{label:name},
      all.filter(x=>x.f===key).map(x=>h('option',{value:x.z},`№${x.z} · ${x.s} · ${x.n}`)))));
  const thresholds=[20,40,80,118];
  function progress() {
    const {lit,due}=stats();
    status.replaceChildren(h('strong',null,`Гэрэлтсэн байшин ${lit}/118`),
      row('stars',thresholds.map(n=>h('span',{class:lit>=n?'won':''},(lit>=n?'★ ':'☆ ')+n))));
    modes.children[2].textContent='Давтах · '+due.length;
    modes.children[2].setAttribute('aria-label','Өнөөдөр давтах: '+due.length);
    Array.from(modes.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
  }
  function show() {
    const mystery=mode && !answered;
    const black=mystery && turn%4===3;
    const unseen=mystery&&!black;
    map.paint(unseen?null:current,!unseen&&close,black);
    zoom.hidden=!!unseen;
    const label=close?'Бүх хот':'Ойртуулах';
    zoom.textContent=label; zoom.setAttribute('aria-label',label);
    badge.textContent=mystery ? `${mode===2?'Давталт':'Тоглоом'} · ${index+1}/${deck.length}` :
      start>=0 ? `Өнөөдрийн 5 · ${index+1}/${deck.length}` : close ? '№'+current.z+' · '+current.s : '118 байшин';
    stage.setAttribute('aria-label',black?'Хар байшин, '+place(current):'Үелэх хүснэгт шиг хот');
    progress();
  }
  function info(x) {
    const level=city.cards[x.z]?.[0]||0;
    return row('info',
      row('id',h('b',{style:'background:'+colors[x.f]},x.s),h('div',null,h('strong',null,`№${x.z} · ${x.n}`),
        h('small',null,place(x))),h('span',null,icons[x.z])),
      h('small',null,families[x.f]+' · Түвшин '+level+'/5'),
      h('p',null,h('strong',null,'Юунд байдаг, юутай холбоотой вэ? '),x.o),
      h('p',null,h('strong',null,'Санах түлхүүр · '),x.t));
  }
  function travel(x=current, focus=false, daily=false) {
    mode=0; close=focus; current=x;
    if(!daily) start=-1;
    else {
      city.cursor=Math.max(city.cursor,start+index+1);
      saveCity();
    }
    const prev=btn('◀',()=>step(-1),'ghost','Өмнөх элемент');
    const next=btn('▶',()=>step(1),'ghost','Дараах элемент');
    prev.disabled=daily && !index;
    next.disabled=daily && index===deck.length-1;
    const action=!daily ? btn('Өнөөдрийн 5',five,'primary') :
      next.disabled ? btn('Шалгах →',()=>play(1,mix(deck.slice())),'primary') :
      btn('Цааш нисэх',()=>step(1),'primary');
    const at=Array.from(content.children[0]?.children||[]).indexOf(document.activeElement);
    content.replaceChildren(row('nav',prev,action,next),info(x));
    if(at>=0) ([prev,action,next][at].disabled?action:[prev,action,next][at]).focus({preventScroll:true});   // гараар удирдахад фокус байрандаа
    if(!daily) { jump.value=''; content.append(jump); }
    show();
  }
  function step(d) {
    if(mode) return;
    if(start<0) travel(byZ((current.z-1+d+118)%118+1),true);
    else if(deck[index+d]) travel(deck[index+=d],true,true);
  }
  function five() {
    start=Math.floor(city.cursor/5)*5;
    index=Math.max(0,Math.min(4,city.cursor-start-1));
    deck=Array.from({length:5},(_,i)=>order[(start+i)%order.length]);
    travel(deck[index],true,true);
  }
  function play(kind, list) {
    mode=kind; start=-1; index=score=0;
    deck=list || (kind===2 ? stats().due : mix(order.filter(x=>!city.cards[x.z]?.[2]).slice(0,10)));
    if(!deck.length && mode===1) deck=mix(all.slice()).slice(0,10);
    if(kind===2 && deck.length) turn=city.cards[deck[0].z][0];
    if(!deck.length) finish();
    else ask();
  }
  function finish() {
    const due=stats().due;
    const dates=Object.values(city.cards).map(r=>r[1]-day());
    const msg=deck.length ? `Зөв хариулт · ${score}/${deck.length}` : 'Өнөөдөр давтах элемент алга.';
    const note=due.length ? `Одоо ${due.length} элементийг давтаарай.` :
      dates.length ? `Дараагийн давталт ${Math.min(...dates)} хоногийн дараа.` : 'Тоглож эхлэхэд давтах өдөр товлогдоно.';
    answered=true; close=false;
    show(); map.paint(null,false); zoom.hidden=true;
    content.replaceChildren(h('strong',null,msg),h('p',null,note),
      btn(due.length?'Давтах':'Дахин тоглох',()=>play(due.length?2:1),'primary'));
  }
  function ask() {
    if(index===deck.length) { finish(); return; }
    current=deck[index]; answered=false;
    const kind=turn%4, q=question(current,kind);
    close=kind===3;
    const options=row('choices'), result=row('result');
    const prompt=h('strong',{tabindex:-1},kind===2 && icons[current.z]===current.e ? current.e+' '+q.q : q.q);
    show();
    for(const c of q.choices) {
      const choice=btn(c,()=>{
        if(answered) return;
        answered=true; close=true;
        const ok=c===q.answer, before=stats().lit;
        const [,due]=grade(city,current.z,ok);
        saveCity();
        if(ok) { score++; sfx.ok(); } else sfx.bad();
        show();
        for(const b of options.children) {
          b.disabled=true;
          if(b.textContent===q.answer) b.classList.add('ok');
        }
        if(!ok) choice.classList.add('bad');
        const lit=stats().lit;
        const star=lit>before && thresholds.includes(lit);
        if(star) sfx.star();
        if(ok && score===5) completeLab();
        const next=btn(index+1===deck.length?'Дүн харах':'Дараах асуулт →',()=>{
          index++; turn++; ask();
        },'primary');
        result.replaceChildren(h('strong',null,ok?'✓ Зөв!':'Зөв хариу · '+q.answer),
          star?h('b',null,`★ ${lit} байшин гэрэлтлээ!`):'',
          h('small',null,due-day()===1?'Маргааш давтана.':`${due-day()} хоногийн дараа давтана.`),next,info(current));
        next.focus({preventScroll:true});
      },'city-choice');
      options.append(choice);
    }
    content.replaceChildren(prompt,...(kind===3?[h('small',null,place(current))]:[]),options,result);
    if(index || kind===3) {
      prompt.focus({preventScroll:true});
      if(kind===3) wrap.scrollIntoView({block:'start'});
    }
  }
  modes.append(btn('Аялал',()=>travel()),btn('Тоглоом',()=>play(1)),btn('Давтах',()=>play(2)));
  let down;
  for(const area of [stage,content]) {
    area.addEventListener('pointerdown',e=>{down=e;});
    area.addEventListener('pointercancel',()=>{down=null;});
    area.addEventListener('pointerup',e=>{
      if(!down || down.pointerId!==e.pointerId) return;
      const dx=e.clientX-down.clientX, dy=e.clientY-down.clientY;
      down=null;
      if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)*1.5) step(dx<0?1:-1);
    });
  }
  stage.tabIndex=0;
  stage.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft') { e.preventDefault(); step(e.key==='ArrowRight'?1:-1); }
  });
  travel(current,close);
  return ()=>map.dispose();
}

const practice={};
for(const [i,k] of ['easy','mid','hard'].entries()) {
  const group=i===0?order.slice(0,20):i===1?order.slice(20,45):all;
  practice[k]=['Тэмдгээс нэрийг олох','Нэрээс тэмдгийг олох',i===2?'Байраар нь таних':'Жишээгээр таних'].map((title,j)=>({
    title,key:k[0]+(j+1),gen(R) {
      const x=R.pick(group), q=question(x,j);
      if(i===2 && j===2) q.q=place(x)+' · Аль элемент вэ?';
      return {...q,hints:[`Дугаар нь ${x.z}. Ангилал нь «${families[x.f]}».`,x.t],
        solution:[`${x.n} · ${x.s} · №${x.z}`,place(x),`Санах жишээ · ${x.o}`]};
    }
  }));
}
const quiz=[
  ['Төмрийн тэмдэг аль нь вэ?','Fe','F','Fr','Fl','Төмрийг латин нэрийнх нь эхний хоёр үсгээр тэмдэглэдэг.'],
  ['Аль нь гелийн байшин бэ?','1-р үеийн баруун зах','1-р үеийн зүүн зах','2-р үеийн зүүн зах','3-р үеийн баруун зах','Гели бол 2 дугаартай элемент. Эхний үед устөрөгч, гели хоёр бий.'],
  ['Утасны зайг хараад аль элементийг санах вэ?','Лити','Гели','Неон','Аргон','Цэнэглэдэг олон зайд лити ордог.'],
  ['Натрийн яг дээр аль элемент байдаг вэ?','Лити','Кали','Магни','Хлор','Лити, натри, кали гурав 1-р бүлэгт дээрээсээ доош ийм дарааллаар байрлана.'],
  ['Атомын дугаар 8 бол цөмд хэдэн протон байх вэ?','8','4','16','6','Атомын дугаар нь протоны тоотой тэнцүү.']
].map(([q,answer,b,c,d,explain])=>({type:'choice',q,answer,choices:[answer,b,c,d],explain}));

export default {
  id:'h-9-1', title:'Элементийн хот: 118 элемент', chapter:'Нэмэлт лаб',
  goals:['Элементийн нэр, тэмдгийг хослуулах.','Үе, бүлгээр нь байшинг олох.'],
  intro:'Хотын эхний байшин дээр усны дусал бий. Нөгөө захад нь бөмбөлөг хөөрч байна. Хоёуланг нь олъё!',
  lab:{mount,alt:'Үелэх хүснэгтийн хэлбэртэй хот',controls:'Байшинг товшоорой. Зүүн, баруун тийш шударч болно.',
    hint:'«Өнөөдрийн 5»-аар аялаад өөрийгөө шалгаарай. Зөв хариулбал цонх асна. Нэг тоглолтод 5 зөв хариулж лабораторийн од аваарай.'},
  concepts:[
    {icon:'🔢',title:'Байшингийн дугаар',text:'Атомын цөм дэх протоны тоог **атомын дугаар** гэдэг. Төмрийн цөмд 26 протон бий. Дугаар ихсэх тусам байшин өндөр.'},
    {icon:'🗺️',title:'Элементийн хаяг',text:'Хөндлөн эгнээг **үе**, босоо баганыг **бүлэг** гэдэг. Өнгө нь ижил төрлийн элементүүдийг заана.'}
  ],
  facts:[{label:'Доорх хоёр эгнээ',text:'6, 7-р үеийн зарим элементийг хүснэгтэд багтаахын тулд доор нь тусад нь зурдаг.'}],
  examples:[{title:'Зэсийн байшинг яаж олох вэ?',steps:[
    'Зэсийн тэмдэг **Cu**, дугаар нь **29**.','Дээрээс 4 дэх эгнээг ол. Зүүнээс 11 дэх баганад цахилгааны утас харагдана.']}],
  practice,quiz,
  summary:['Тэмдэг нэг эсвэл хоёр үсэгтэй. Эхний үсгийг том, дараагийнхыг жижиг бичнэ.','Санах жишээ нь заримдаа тухайн элементийн нэрийн түүхийг хэлж өгдөг.'],
  glossary:[['Элемент','Цөм дэх протоны тоо нь ижил атомуудын төрөл.'],['Үе','Хүснэгтийн хөндлөн эгнээ.'],['Бүлэг','Хүснэгтийн босоо багана.']],
  links:[{title:'Металл, металл биш шинжтэй материал',url:'#/h-2-2'}]
};
