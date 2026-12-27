import {THREE as T} from './kit.js';
export function group(p,x=0,y=0,z=0){
 const m=new T.Group();p.add(m);m.position.set(x,y,z);return m;
}
// Тайзны хавтгайд буулгасан орой бүрийг хүрээнд багтаана.
// Эвхэхэд төв нь шилждэг тул шинэ байрлал бүрд дахин тааруулна.
export function frame(deck,camera){
 const holder=group(deck),body=group(holder);
 body.name='model';
 const point=new T.Vector3(),bounds=new T.Box3();
 function fit(){
  holder.scale.setScalar(1);holder.position.set(0,0,0);holder.updateMatrix();
  body.updateWorldMatrix(true,true);
  const inverse=holder.matrixWorld.clone().invert(),points=[];
  bounds.makeEmpty();
  body.traverseVisible(m=>{
   if(!m.isMesh)return;
   const mat=inverse.clone().multiply(m.matrixWorld),a=m.geometry.attributes.position;
   for(let j=0;j<a.count;j++){
    point.fromBufferAttribute(a,j).applyMatrix4(mat);
    points.push(point.clone());bounds.expandByPoint(point);
   }
  });
  const d=camera.position.length()/deck.parent.scale.x;
  // Харааны өнцөгт ойр цэг илүү томорно. Хоёр захад үлдэх
  // зайгаар зөвшөөрөгдөх хамгийн их масштабыг олно.
  const viewport=Math.max(12,9*camera.aspect)/.86;
  function span(axis,limit){
   let lo=Infinity,hi=-Infinity;
   for(const p of points){
    const offset=(p.z-bounds.min.z)*limit/d;
    lo=Math.min(lo,p[axis]-offset);hi=Math.max(hi,p[axis]+offset);
   }
   return [(lo+hi)/2,2*limit*(1-.15/d)/(hi-lo)];
  }
  const [x,sx]=span('x',Math.min(6.54,viewport*.397));
  const [y,sy]=span('y',Math.min(4.84,viewport*.397/camera.aspect));
  const scale=Math.min(sx,sy);
  holder.scale.setScalar(scale);
  holder.position.set(-x*scale,-y*scale,.15-bounds.min.z*scale);
 }
 return {body,fit};
}
