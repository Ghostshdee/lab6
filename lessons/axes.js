import {THREE as T,canvasTexture} from './kit.js';
import {num} from './math3d.js';

// Тоонуудыг торны захад тавьж, цэг ба шулуунд халхлагдахаас хамгаална.
function grid(g,w,h) {
  g.fillStyle='#102646';
  g.fillRect(0,0,w,h);
  g.translate(w/2,h/2);
  function line(x,y,a,b,color,width) {
    g.beginPath();
    g.moveTo(100*x,-100*y);
    g.lineTo(100*a,-100*b);
    g.strokeStyle=color;
    g.lineWidth=width*100;
    g.stroke();
  }
  g.textAlign='center';
  g.textBaseline='middle';
  g.font='bold 54px system-ui';
  for(let i=-4;i<=4;i++){
    line(i,-3,i,3,'#43628a',.036);
    g.fillStyle='#a0ebff';
    g.fillText(num(i),100*i,353);
    if(Math.abs(i)>3)continue;
    line(-4,i,4,i,'#43628a',.036);
    g.fillStyle='#ffcea1';
    g.fillText(num(i),-468,-100*i);
  }
  const blue='#76ddff',orange='#ffab66';
  line(-4.28,0,4.5,0,blue,.068);
  line(0,-3.15,0,3.55,orange,.068);
  for(const d of [-1,1]){
    line(4.5,0,4.23,d*.17,blue,.075);
    line(0,3.55,d*.17,3.28,orange,.075);
  }
  g.fillStyle=blue;
  g.fillText('x',488,0);
  g.fillStyle=orange;
  g.fillText('y',45,-356);
  g.fillStyle='#fff';
  g.beginPath();
  g.arc(0,0,12,0,2*Math.PI);
  g.fill();
}

export function axes({scene,camera,log}) {
  const root=new T.Object3D();
  root.rotation.x=-Math.atan(3/12);
  scene.add(root);
  const slab=new T.BoxGeometry(),gem=new T.OctahedronGeometry(.5);
  function solid(color,w,h,z,depth=.08,shape=slab) {
    const m=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.32,metalness:.12}));
    m.scale.set(w,h,depth);
    m.position.z=z;
    root.add(m);
    return m;
  }
  solid(0x4384ad,10.96,8.16,-.15,.24);
  const face=new T.Mesh(new T.PlaneGeometry(10.8,8),
    new T.MeshBasicMaterial({map:canvasTexture(1080,800,grid)}));
  root.add(face);
  log.style.bottom='1%';
  function jewel(color){
    return solid(color,.54,.62,.21,.44,gem);
  }
  function bar(m,x,y,a,b) {
    m.position.x=(x+a)/2;
    m.position.y=(y+b)/2;
    m.rotation.z=Math.atan2(b-y,a-x);
    m.scale.x=Math.max(.001,Math.hypot(a-x,b-y));
    m.visible=a!==x||b!==y;
  }
  // Самбарын нүүр камер руу яг харна. Хоёр тэнхлэгийн нэгж ижил урттай.
  let aspect,unit;
  function fit(){
    if(aspect===camera.aspect)return;
    aspect=camera.aspect;
    unit=Math.min(.1,.96*aspect/11);
    const scale=14*unit/aspect,offset=14*.08/aspect;
    root.scale.setScalar(scale);
    root.position.set(0,offset,0).applyQuaternion(root.quaternion);
  }
  function point(u,v){
    fit();
    return [(u-.5)*aspect/unit,(.42-v)/unit];
  }
  fit();
  return {solid,jewel,bar,fit,point};
}
