import {bar,plate,blue,gold,mint,rad,block} from './motion.js';
export const ink=[blue,gold,mint];
export const xAt=j=>-2.6+3.1*j;
export function axes(deck,label,steps,names){
 const y=v=>-2.45+5.6*(v-steps[0])/(steps.at(-1)-steps[0]);
 for(const v of steps){
  bar(deck,0x7192ad,[-4,y(v)],[5.25,y(v)],.045,.07);
  label(String(v),-4.86,y(v));
 }
 bar(deck,0xd5e6ff,[-4,-2.45],[-4,3.35],.08,.08);
 names.forEach((s,j)=>label(s,xAt(j),-3.56));
 return y;
}
export function column(deck,x,hue,top,w=1.5){
 const h=top+2.45;
 const m=block(deck,hue,x,h/2-2.45,.23,w,h,.26);
 m.name='column';return m;
}
export function pie(deck,angles){
 let a=0;
 return angles.map((v,j)=>{
  const pts=[[0,0]];
  for(let k=0;k<=48;k++){
   const t=rad(a+.55+(v-1.1)*k/48);
   pts.push([3.48*Math.sin(t),3.48*Math.cos(t)]);
  }
  a+=v;
  const m=plate(deck,pts,ink[j],.06,.28,.014);
  m.name='slice';m.userData.angle=v;return m;
 });
}
