// Биологи · 56-р хуудас. Өнгө, хэмжээ, замыг ойлгомжтой болгохын тулд тоймлов.
import { THREE, makeStage, h, button, pedestal } from './kit.js';
import { seed } from './bio3d.js';

const VIEWS = {
  wide:{pos:[0,2.43,6.68],target:[0,1.92,0]},
  narrow:{pos:[0,2.48,6.78],target:[0,1.96,0]},
};
const systems = [
  { title:'Хоол боловсруулах', icon:'🥣', color:0xffad40, organ:'Нарийн гэдэс', job:'Шим бодисын ихэнхийг шингээнэ',
    text:'Аманд зажилсан хоол улаан хоолойгоор ходоодонд очиж холилдоно. Нарийн гэдсэнд хоол задарч, шим бодисын ихэнх нь гэдэсний ханаар шимэгдэнэ. Бүдүүн гэдэс үлдэгдлээс ус шингээнэ.' },
  { title:'Амьсгалын', icon:'🫁', color:0x35d6f2, organ:'Уушги', job:'Агаар, цусны хооронд хий солилцуулна',
    text:'Хамраар орсон агаар залгиур, төвөнх, мөгөөрсөн хоолой, гуурсан хоолойгоор дамжина. Уушгины цулцанд хүчилтөрөгч агаараас цусанд, нүүрсхүчлийн хий цуснаас агаарт шилжинэ.' },
  { title:'Цусны эргэлтийн', icon:'💜', color:0xb29bff, organ:'Зүрх', job:'Цусыг судсаар шахна',
    text:'Зүрх агшихад цус судсаар урсана. Цус хүчилтөрөгч, шим бодисыг эсүүдэд хүргэж, нүүрсхүчлийн хийг уушгинд буцаан авчирна.' },
  { title:'Мэдрэлийн', icon:'🧠', color:0xffdc55, organ:'Тархи', job:'Мэдээлэл боловсруулж, үйлдлийг зохицуулна',
    text:'Тархи, нугас, мэдрэл хамтран ажиллана. Мэдрэл дохио дамжуулдаг. Бөмбөгийг хараад тосож авахад тархи мэдээллийг боловсруулж, булчинд дохио очно.' },
  { title:'Яс-булчингийн', icon:'💪', color:0xff9970, organ:'Ясны булчин', job:'Агшиж, ясыг хөдөлгөнө',
    text:'Яс биеийн тулгуур болж, дотор эрхтнийг хамгаална. Яснууд үеэр холбогдоно. Булчин агшиж ясыг татахад гар тохойгоороо нугарна.' },
  { title:'Ялгаруулах', icon:'💧', color:0x63edb0, organ:'Бөөр', job:'Цусыг шүүж, шээс үүсгэнэ',
    text:'Бөөр хаягдал бодис, илүүдэл усыг цуснаас ялгаж шээс үүсгэнэ. Шээс бөөрнөөс шээлэйгээр дамжин давсагт түр хадгалагдаад шээсний сүвээр гадагшилна.' },
];
const routes = [
  [
    ['Ам','Шошийг зажилж жижиглэнэ.'],
    ['Залгиур','Залгисан хоол улаан хоолой руу орно.'],
    ['Улаан хоолой','Хана нь агшиж хоолыг ходоод руу түлхэнэ.'],
    ['Ходоод','Хоол ходоодны шүүстэй холилдоно.'],
    ['Нарийн гэдэс','Шим бодисын ихэнх нь энд шимэгдэнэ.'],
    ['Бүдүүн гэдэс','Үлдэгдлээс ус шимэгдэнэ. Үүссэн өтгөн шулуун гэдсээр дамжин гадагшилна.'],
  ],
  [
    ['Хамар','Амьсгаа авахад агаар хамраар орж бүлээснэ.'],
    ['Залгиур','Агаар хамрын хөндийгөөс залгиурт орно.'],
    ['Төвөнх','Агаар төвөнхөөр дамжина.'],
    ['Мөгөөрсөн хоолой','Агаар цээж рүү урсана.'],
    ['Гуурсан хоолой','Хоёр уушги руу салаалж, цааш улам нарийсна.'],
    ['Уушгины цулцан','Энд хүчилтөрөгч цусанд орно. Нүүрсхүчлийн хий эсрэг чиглэлд шилжинэ.'],
  ],
];

function model(scene) {
  const base=pedestal(.91);
  base.position.y=-.03; scene.add(base);
  const body=new THREE.Group();
  scene.add(body);
  const skin=new THREE.MeshStandardMaterial({color:0x9cd6ff,transparent:true,opacity:.23,depthWrite:false,roughness:.45});
  const material=c=>typeof c==='number'?new THREE.MeshStandardMaterial({color:c,roughness:.48,emissive:c,emissiveIntensity:.19}):c;
  const vector=p=>new THREE.Vector3(...p);
  function oval(parent,c,p,scale,tilt=0) {
    const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),material(c));
    m.scale.set(...scale); m.position.set(...p); m.rotation.z=tilt;
    parent.add(m); return m;
  }
  function line(parent,c,pts,r) {
    const curve=new THREE.CatmullRomCurve3(pts.map(vector));
    const m=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(10,pts.length*4),r,8),material(c));
    parent.add(m); return m;
  }
  const face=0xffce9f;
  oval(body,skin,[0,3.25,0],[.44,.49,.41]);
  oval(body,skin,[0,2.78,0],[.18,.35,.18]);
  oval(body,skin,[0,2.14,0],[.56,.7,.32]);
  oval(body,skin,[0,1.63,0],[.48,.45,.32]);
  for(const s of [-1,1]) {
    oval(body,face,[s*.42,3.2,0],[.067,.11,.06]);
    oval(body,0x202448,[s*.145,3.27,.38],[.043,.059,.035]);
    oval(body,0xffffff,[s*.145+.01,3.295,.408],[.014,.017,.014]);
    oval(body,skin,[s*.22,.76,0],[.19,.7,.2],s*.04);
    oval(body,0x6686ed,[s*.25,.11,.075],[.21,.119,.32]);
    oval(body,skin,[s*.74,2.12,0],[.16,.6,.165],s*.52);
    oval(body,face,[s*1.055,1.59,0],[.125,.155,.115],s*.5);
  }
  line(body,0x623846,[[-.09,3.095,.4],[0,3.065,.41],[.09,3.095,.4]],.015);
  const layers=systems.map(()=>{
    const g=new THREE.Group(); scene.add(g); return g;
  });
  const [food,air,pump,nerve,bones,filter]=layers;
  const [gold,blue,lilac,yellow,orange,mint]=systems.map(x=>x.color);
  const mouth=[0,3.07,.4], throat=[0,2.99,.02];
  const stomach=[.17,2.04,.11];
  const gut=[[.13,1.89,.12],[-.18,1.87,.13],[-.19,1.76,.15],[.16,1.74,.15],[.17,1.63,.16],[-.17,1.6,.16],[-.29,1.55,.11]];
  const colon=[gut.at(-1),[-.32,1.95,.12],[0,1.98,.23],[.32,1.94,.12],[.31,1.51,.12],[0,1.39,.08],[0,1.24,0]];
  const esophagus=[mouth,throat,[0,2.49,0],[.05,2.21,.04],stomach];
  line(food,gold,esophagus,.052);
  oval(food,0xff8253,stomach,[.15,.205,.124],-.58);
  line(food,0xffce61,[stomach,...gut],.048);
  line(food,0xe88036,colon,.062);
  // Тавагтай шош нь аяллын эхлэл. Шар цэг зажилсан хоолны замыг заана.
  const beans=seed(); beans.position.set(-1.25,2.8,0); beans.scale.setScalar(1.4); food.add(beans);
  const nose=[0,3.19,.42], fork=[0,2.46,.13];
  const wind=[nose,throat,[0,2.83,.1],[0,2.64,.13],fork];
  line(air,blue,wind,.061);
  for(const s of [-1,1]) {
    oval(air,materialGlass(blue),[s*.245,2.36,.035],[.208,.328,.17],s*.21);
    line(air,blue,[fork,[s*.18,2.36,.14],[s*.28,2.24,.15]],.044);
    line(air,0xa4f5ff,[[s*.18,2.36,.14],[s*.26,2.4,.15],[s*.33,2.46,.14]],.022);
    for(const [x,y] of [[.28,2.24],[.23,2.2],[.33,2.19]]) oval(air,0xafffff,[s*x,y,.16],[.05,.053,.046]);
    // Судас, мэдрэлийг тус тусын өнгөөр тоймлон үзүүлнэ.
    line(pump,lilac,[[.075,2.41,.15],[s*.12,2.66,0],[s*.1,3.32,0]],.037);
    line(pump,0x76afff,[[.08,2.44,.11],[s*.47,2.58,.05],[s*.78,2.06,0],[s*1.04,1.6,0]],.036);
    line(pump,lilac,[[.08,2.4,.11],[s*.08,1.84,.07],[s*.21,1.3,0],[s*.24,.2,0]],.04);
    line(nerve,yellow,[[0,2.56,-.1],[s*.5,2.57,0],[s*.83,1.99,0],[s*1.04,1.57,0]],.028);
    line(nerve,yellow,[[0,1.69,-.12],[s*.2,1.27,0],[s*.24,.2,0]],.029);
    for(let j=0;j<3;j++) line(nerve,yellow,[[0,2.4-.22*j,-.1],[s*.22,2.33-.22*j,0],[s*.38,2.19-.22*j,.05]],.018);
    for(const [a,b,c] of [
      [[s*.48,2.55,0],[s*.76,2.1,0],[s*1.03,1.63,0]],
      [[s*.21,1.39,0],[s*.22,.8,0],[s*.24,.2,0]],
    ]) {
      line(bones,0xfff0cc,[a,b,c],.055);
      for(const p of [a,b,c]) oval(bones,0xfff0cc,p,[.082,.082,.082]);
    }
    oval(bones,orange,[s*.63,2.33,.083],[.095,.218,.085],s*.53);
    oval(bones,orange,[s*.23,1.1,.088],[.11,.26,.09]);
    line(bones,0xfff0cc,[[0,2.6,0],[s*.48,2.55,0]],.045);
    for(let j=0;j<3;j++) line(bones,0xfff0cc,[[0,2.5-j*.16,-.08],[s*.36,2.47-j*.16,0],[s*.1,2.37-j*.16,.21]],.031);
    oval(filter,mint,[s*.234,1.98,-.045],[.135,.195,.105],s*.3);
    line(filter,0xacfcd9,[[s*.2,1.97,.01],[s*.15,1.72,.03],[s*.077,1.47,.09]],.024);
  }
  const heart=new THREE.Group(); heart.position.set(.08,2.39,.17); pump.add(heart);
  oval(heart,0xcd78ff,[0,0,0],[.185,.232,.16],.49);
  oval(heart,0xe198ff,[-.1,.08,.055],[.118,.126,.11]);
  for(let j=0;j<6;j++) oval(nerve,0xffce58,[(j%3-1)*.18,3.46,Math.floor(j/3)*.22-.12],[.15,.153,.16]);
  line(nerve,yellow,[[0,3.41,0],[0,2.58,-.1],[0,1.68,-.12]],.048);
  line(bones,0xfff0cc,[[0,2.77,-.08],[0,1.49,-.08]],.068);
  oval(bones,0xfff0cc,[0,1.49,0],[.38,.157,.2]);
  oval(filter,0x4bcaff,[0,1.45,.08],[.15,.145,.115]);
  line(filter,mint,[[0,1.4,.08],[0,1.24,.08]],.026);
  function materialGlass(color) {
    return new THREE.MeshStandardMaterial({color,transparent:true,opacity:.54,depthWrite:false});
  }
  const paths=[
    [[[-1.25,3,.12],[-.72,3.17,.46],mouth],[mouth,throat],esophagus.slice(1,4),esophagus.slice(3),[stomach,...gut],colon],
    [[[0,3.19,1.1],nose],[nose,throat],wind.slice(1,3),wind.slice(2,5),[fork,[.18,2.36,.14]],[[.18,2.36,.14],[.28,2.24,.15]]],
  ].map(steps=>steps.map(points=>new THREE.CatmullRomCurve3(points.map(vector))));
  const marker=oval(scene,new THREE.MeshBasicMaterial({color:0xffed39,depthTest:false,transparent:true}),[0,0,0],[.093,.093,.093]);
  marker.renderOrder=10;
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.126,.014,8,28),new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));
  halo.renderOrder=11; scene.add(halo);
  return { layers,paths,marker,halo,heart };
}

function mount({stage,overlay,panel,completeLab,sfx}) {
  const S=makeStage(stage,{...VIEWS[window.innerWidth<700?'narrow':'wide'],minDist:2,maxDist:10,bg:0x0c2340});
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const {layers,paths,marker,halo,heart}=model(S.scene);
  const done=new Set();
  const steps=[-1,-1];
  let active=0, curve=null, progress=1, beat=0;
  const chip=h('div',{class:'stage-chip',style:'max-width:32%;overflow-wrap:anywhere'});
  overlay.append(chip);
  const tabs=h('div',{class:'mat-grid',style:'grid-template-columns:repeat(2,minmax(0,1fr));overflow-wrap:anywhere'});
  const action=button('Дараагийн алхам',advance,'btn primary');
  const detail=h('div',{class:'classify','aria-live':'polite'});
  const ask=h('div',{class:'classify'});
  const score=h('p',{class:'disc-note'});
  // Жинхэнэ загвар: сонгосон тогтолцоогоороо «Хүний бие 3D» атлас нээгдэнэ
  const atlas=h('a',{class:'btn ghost',href:'bie.html'},'🫀 Жинхэнэ 3D биеэр үзэх');
  panel.append(tabs,action,detail,ask,score,atlas);
  function point(t) {
    if (!curve) return;
    curve.getPointAt(t,marker.position);
    halo.position.copy(marker.position); halo.quaternion.copy(S.camera.quaternion);
  }
  S.onTick(dt=>{
    if(curve) { progress=Math.min(1,progress+dt*1.6); point(progress); }
    if(!reduced && active===2) { beat+=dt; heart.scale.setScalar(1+.075*Math.sin(beat*7)); }
  });
  function advance() {
    if(!routes[active]) return;
    steps[active]=(steps[active]+1)%routes[active].length;
    sfx.click(); draw(true);
  }
  function choose(i) {
    active=i; sfx.click(); draw(false);
  }
  S.onPick(()=>[layers[active]],()=>{
    if(routes[active]) advance();
    else { chip.textContent=systems[active].organ; detail.textContent=systems[active].organ+' — '+systems[active].job.toLowerCase()+'. '+systems[active].text; }
  });
  function draw(moving) {
    const item=systems[active], route=routes[active], step=steps[active];
    layers.forEach((g,i)=>{g.visible=i===active;});
    atlas.setAttribute('href','bie.html#'+['gut','lung','blood','nerve','muscle','kidney'][active]);
    tabs.replaceChildren(...systems.map((s,i)=>h('button',{type:'button',class:'mat'+(i===active?' on':'')+(done.has(i)?' done':''),
      'aria-pressed':String(i===active),onclick:()=>choose(i)},s.title+(done.has(i)?' ✓':''))));
    score.textContent=done.size+'/6 · '+(done.size===6?'Бүх тогтолцооны үүргийг оллоо!':'Тэмдэг тавиагүй тогтолцоог сонгоод үргэлжлүүлээрэй.');
    action.style.display=route?'':'none';
    const last=route && step===route.length-1;
    const ready=!route || last || done.has(active);
    curve=route && step>=0 ? paths[active][step] : null;
    marker.visible=halo.visible=!!curve;
    progress=moving && !reduced?0:1; point(progress);
    marker.material.color.set(active===0?0xffe13e:0x67fdff);
    if(route) {
      const title=active===0?'Хоол':'Агаар';
      chip.textContent=step<0?title:(step+1)+' · '+route[step][0];
      action.textContent=last?'Замыг дахин үзэх':title+' → '+route[step+1][0]+' ('+(step+2)+'/6)';
      detail.textContent=step<0?(active===0?'Тавагтай шошноос эхэлье. Шар цэгийг дагаарай.':'Хамраараа амьсгаа авъя. Цэнхэр цэгийг дагаарай.'):
        route.slice(0,step+1).map(x=>x[0]).join(' → ')+'. '+route[step][1];
    } else {
      chip.textContent=item.organ;
      detail.textContent=item.text;
    }
    ask.hidden=!ready;
    if(!ready) return;
    if(done.has(active)) {
      ask.replaceChildren(h('p',{class:'good-line'},'✓ '+item.organ+' — '+item.job.toLowerCase()+'.'));
      return;
    }
    const feedback=h('p',{class:'bad-line','aria-live':'polite'});
    const order=[active,(active+1)%6,(active+4)%6];
    const pos=active%3;
    order.unshift(...order.splice(3-pos));
    ask.replaceChildren(h('p',{class:'classify-q'},item.organ+' ямар үүрэгтэй вэ?'),
      h('div',{class:'choices'},...order.map(i=>button(systems[i].job,()=>{
        if(i!==active) {
          sfx.bad(); feedback.textContent='Энэ бол өөр эрхтний үүрэг. '+item.text; return;
        }
        done.add(active); sfx.ok(); draw(false);
        if(done.size===6) completeLab();
      },'choice'))),feedback);
  }
  draw(false);
  return ()=>S.dispose();
}

const by = (key,title,gen)=>({key,title,gen});
function problem(q,choices,answer,hint,explanation) {
  return {type:'choice',q,choices,answer,hints:['Тэр эрхтэн биеийн хаана байгааг санаарай.',hint],solution:[explanation,'Хариу — '+answer+'.']};
}
function match(key,title,from,to,prompt) {
  return by(key,title,R=>{
    const item=R.pick(systems), options=R.shuffle(systems.filter(s=>s!==item)).slice(0,2);
    return problem('**'+item[from]+'** — '+prompt,[item,...options].map(s=>s[to]),item[to],item.text,item.organ+' — '+item.job.toLowerCase()+'.');
  });
}
function travel(key,r,missing) {
  const route=routes[r], name=r===0?'Хоол':'Агаар';
  return by(key,name+' — '+(missing?'орхисон хэсэг':'дараагийн хэсэг'),R=>{
    const i=R.int(1,route.length-2);
    const a=route[i-1][0], b=route[i][0], c=route[i+1][0];
    const q=missing?a+' → ? → '+c:a+' → ?';
    const wrong=R.shuffle(route.map(x=>x[0]).filter(x=>x!==b&&!q.includes(x))).slice(0,2);
    return problem(name+' дамжих замыг гүйцээгээрэй. **'+q+'**',[b,...wrong],b,route[i][1],a+' → '+b+' → '+c+'.');
  });
}
const practice={
  easy:[
    match('e1','Эрхтний үүрэг','organ','job','ямар үүрэгтэй вэ?'),
    match('e2','Эрхтнийг олох','job','organ','ямар эрхтэн бэ?'),
    match('e3','Харьяалах тогтолцоо','organ','title','аль тогтолцоонд багтах вэ?'),
  ],
  mid:[travel('m1',0,false),travel('m2',1,false),match('m3','Хамт ажилладаг эрхтэн','title','organ','энэ тогтолцооны эрхтнийг олоорой.')],
  hard:[travel('h1',0,true),travel('h2',1,true),match('h3','Үүргээр нь таних','job','title','энэ үүрэгтэй эрхтэн аль тогтолцоонд багтах вэ?')],
};

export default {
  id:'b-2-2',chapter:'Бүлэг 2. Амьд биеийн бүтэц, амьдралын үйл ажиллагаа',
  title:'Хүний биеийн эрхтэн тогтолцоо, тэдгээрийн үндсэн үүрэг',
  intro:'Чи шош зажилж байхдаа хамраараа амьсгалж чадна. Хоол, агаар хоёр хаагуур явдаг бол? Өмнөх хичээлийн эс → эд → эрхтэн → тогтолцоо гэсэн дарааллыг санаарай.',
  goals:['Зургаан тогтолцооны гол эрхтнийг таних','Хоол ба агаарын замыг дарааллаар нь тайлбарлах','Эрхтнүүд хэрхэн хамтарч ажилладгийг жишээгээр хэлэх'],
  lab:{mount,alt:'Хүний биеийн зургаан тогтолцоог ээлжлэн харуулж, хоол ба агаарын замыг өнгөт цэгээр заах загвар',
    hint:'**Тогтолцоогоо** сонго. Хоол, агаарын замыг товч эсвэл загвар дээр товшиж алхам бүрээр нь дага. Зургаан эрхтний **үүргийг зөв олбол** од авна. Зурагт гол хэсгүүдийг томруулж, өөр өөр өнгөөр үзүүлсэн.'},
  concepts:systems.map(s=>({icon:s.icon,title:s.title+' тогтолцоо',text:s.text})),
  facts:[
    {label:'Хоёр зам хаана уулздаг вэ?',text:'Хоол, агаар хоёулаа **залгиураар** дамжина. Цааш хоол улаан хоолой руу, агаар төвөнх рүү явна.'},
    {label:'Бүх биеэр агаар явдаг уу?',text:'Амьсгалсан агаар уушгины цулцанд хүрнэ. Тэндээс **хүчилтөрөгч** цусанд орж, цусны эргэлтээр булчин зэрэг эрхтэнд очно.'},
    {label:'Бөөр ба давсаг',text:'Бөөр шээсийг **үүсгэнэ**, давсаг түүнийг **түр хадгална**. Нэг тогтолцооны хоёр эрхтэн өөр өөр үүрэгтэй.'},
  ],
  examples:[
    {title:'Алхахад юу хэрэгтэй вэ?',steps:['Тархи, нугас, мэдрэл хөлийн хөдөлгөөнийг зохицуулна.','Булчин агшихад яс үеэрээ хөдөлнө.','Булчинд хэрэгтэй хүчилтөрөгчийг уушгиар авч, цусаар хүргэнэ.','Ингэж мэдрэлийн, яс-булчингийн, амьсгалын, цусны эргэлтийн тогтолцоо хамтарна.']},
    {title:'Хоолны мөрөөр',steps:['Шошийг зажилж залгив. Залгиурын дараа хоол хаашаа явах вэ?','Улаан хоолойгоор дамжин ходоодонд очно.','Шим бодисын ихэнх нь **нарийн гэдсэнд** шимэгдэнэ.']},
  ],
  practice,
  quiz:[
    {type:'choice',q:'Ходоодны дараа хоол хаашаа шилжих вэ?',choices:['Нарийн гэдэс','Уушги','Давсаг'],answer:'Нарийн гэдэс',explain:'Хоол ходоодноос нарийн гэдсэнд орж задарна.'},
    {type:'choice',q:'Агаараас хүчилтөрөгч хаана цусанд орох вэ?',choices:['Уушгины цулцанд','Хамарт','Зүрхэнд'],answer:'Уушгины цулцанд',explain:'Цулцан ба түүнийг хүрээлсэн жижиг судасны хооронд хий солилцоно.'},
    {type:'choice',q:'Цусыг судсаар ямар эрхтэн шахдаг вэ?',choices:['Зүрх','Бөөр','Тархи'],answer:'Зүрх',explain:'Зүрх агшихад цус судсаар урсана.'},
    {type:'choice',q:'Бөмбөг барихад аль хос үйлдэл зөв бэ?',choices:['Мэдрэл дохио дамжуулж, булчин агшина','Яс агшиж, мэдрэл ясыг татна','Булчин дохиог бодож, тархи ясыг татна'],answer:'Мэдрэл дохио дамжуулж, булчин агшина',explain:'Мэдрэлийн дохиогоор булчин агшиж ясыг хөдөлгөнө.'},
    {type:'choice',q:'Шээсийг үүсгэдэг ба түр хадгалдаг эрхтнийг дарааллаар нь сонго.',choices:['Бөөр → давсаг','Давсаг → бөөр','Ходоод → бөөр'],answer:'Бөөр → давсаг',explain:'Шээс бөөрнөөс шээлэйгээр давсагт очно.'},
  ],
  links:[{title:'Хүний бие 3D',url:'bie.html',note:'яс, булчин, судас, мэдрэл, дотор эрхтнийг эргүүлж, дарж үзэх атлас'}],
  summary:['Хэд хэдэн эрхтэн хамтарч нэг тогтолцооны үүргийг гүйцэтгэнэ.',
    ...routes.map((r,i)=>(i===0?'Хоолны':'Агаарын')+' зам — '+r.map(x=>x[0]).join(' → ')+'.'),
    'Цус хүчилтөрөгч, шим бодис зөөнө. Мэдрэлийн дохиогоор булчин агшиж ясыг хөдөлгөнө. Бөөр цусыг шүүнэ.'],
  glossary:[['Эрхтэн тогтолцоо','Хамтран ажилладаг эрхтнүүдийн нэгдэл.'],['Цулцан','Уушгинд хий солилцдог бичил хүүдий.'],['Шээлэй','Бөөрнөөс давсаг руу шээс дамжуулах гуурс.'],['Нугас','Сээр нурууны суваг дотор орших мэдрэлийн тогтолцооны хэсэг.']],
};
