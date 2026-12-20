import {task,problem} from './math3d.js';
import {dial} from './workshop.js';
import {frac as f,mixed,options,parts} from './fractions.js';

// Нэг тавиурт нэг бүтэн ааруул багтана. Жижиг хэсгүүдийг доод хайрцгуудад шилжүүлнэ.
const rounds=[
  [4,2,1,'Хоёр хуваая'],
  [6,3,1,'Гуравны нэгээр'],
  [3,4,1,'Дутуу тавиур'],
  [4,5,2,'Хосоор нь'],
  [10,6,2,'Гуравны нэгийг бүтээе'],
  [12,4,3,'Сүүлчийн захиалга']
].map(([pieces,d,pack,label])=>{
  const total=mixed(pieces,d),unit=mixed(pack,d),answer=pieces/pack;
  return {pieces,d,pack,label,answer,min:0,max:8,start:0,total,unit,
    ask:'Жишээ. '+total+' ааруулыг хайрцаглая. Хайрцаг бүрд нэг ааруулын '+unit+' хэсгийг хийвэл хэдэн хайрцаг дүүрэх вэ?',
    why:'Нэг хайрцагт '+pack+' жижиг хэсэг орлоо. '+pieces+' ÷ '+pack+' = '+answer+'. Шалгая. '+answer+' × '+unit+' = '+total+'.'};
});
const mount=dial(rounds,({box,log})=>{
  const trays=Array.from({length:3},()=>box(0xa45b32,0,1.35,-.4,1,1.66,.44));
  const wells=Array.from({length:12},()=>box(0x653626,0,1.36,-.13,1,1.23,.13));
  const slots=Array.from({length:8},(_,i)=>{
    const x=(i-3.5)*1.46;
    const base=box(i%2?0x8564ea:0x0999a8,x,-.86,-.31,1.34,1.48,.5);
    const lip=box(0x345883,x,-1.57,.06,1.34,.22,.87);
    const band=box(0xffbd35,x,-.88,.52,.18,1.43,.08);
    const knot=box(0xffe366,x,-.84,.6,.4,.4,.14);
    knot.rotation.z=Math.PI/4;
    return {base,lip,band,knot};
  });
  const curds=Array.from({length:12},()=>box(0xffedbb,0,0,0,1,1.18,.48));
  const short=box(0xff515d,0,0,0,1,1,1);
  short.visible=false;
  const empty=box(0x273d68,0,0,0,1,1,1);
  empty.visible=false;
  const normal=slots.map(s=>s.base.material);
  const pointer=box(0xffcf45,0,-1.97,.05,.32,.32,.32);
  pointer.rotation.z=Math.PI/4;
  let moves=[];
  return {
    pick:(_,x)=>Math.round((x-.5)*14/1.46+4.5),
    draw({pieces,d,pack},n) {
      const count=Math.ceil(pieces/d),width=Math.min(4.5,11/count);
      trays.forEach((tray,i)=>{
        tray.visible=i<count;
        tray.position.x=(i-(count-1)/2)*width;
        tray.scale.x=width-.12;
      });
      pointer.visible=n>0;
      pointer.position.x=(n-4.5)*1.46;
      slots.forEach(({base,lip,band,knot},i)=>{
        band.visible=knot.visible=false;
        base.material=i>=n?empty.material:(i+1)*pack>pieces?short.material:normal[i];
        lip.position.z=i<n ? .06 : -.21;
      });
      moves=[];
      const span=(width-.31)/d;
      wells.forEach((well,i)=>{
        well.visible=i<count*d;
        if(!well.visible) return;
        well.position.x=trays[Math.floor(i/d)].position.x+(i%d-(d-1)/2)*span;
        well.scale.x=span-.05;
      });
      curds.forEach((p,i)=>{
        p.visible=i<pieces;
        if(!p.visible) return;
        const packed=i<n*pack;
        const w=packed?1.16/pack:span;
        const x=packed?slots[Math.floor(i/pack)].base.position.x+(i%pack-(pack-1)/2)*w:wells[i].position.x;
        const y=packed?-.81:1.36;
        moves.push({p,x,y,w,from:p.position.clone(),size:p.scale.x});
      });
      const left=pieces-n*pack;
      return n+' хайрцаг · '+(left<0?'Дутуу ': 'Үлдсэн ')+Math.abs(left)+' хэсэг';
    },
    animate(t) {
      const u=t*t*(3-2*t);
      for(const {p,x,y,w,from,size} of moves) {
        const lift=Math.abs(y-from.y)>.1?2*t*(1-t):0;
        p.position.set(from.x+(x-from.x)*u,from.y+(y-from.y)*u,.16+lift);
        p.scale.x=size+(w-.065-size)*u;
      }
    },
    retry({pack,pieces},n) {
      return (n*pack<pieces?'Тавиур дээр ааруул үлдлээ. ':'Улаан хайрцагт ааруул дутлаа. ')+
        'Нэг хайрцагт '+pack+' жижиг хэсэг орно. Нийт '+pieces+' жижиг хэсэг бий.';
    },
    win({total,unit},n) {
      slots.slice(0,n).forEach(s=>s.band.visible=s.knot.visible=true);
      log.replaceChildren(...parts(total+' ÷ '+unit+' = '+n));
    }
  };
});

function divide(R,a,b,c,d) {
  const expr=mixed(a,b)+' ÷ '+mixed(c,d),n=a*d,k=b*c;
  const raw=f(n,k),answer=mixed(n,k);
  return problem(expr+' = ?',answer,
    ['Бүхэл тоог 1 гэсэн хуваарьтай бичиж болно. Холимог бутархайг засагдах бутархай болгоорой.',
      'Зөвхөн хуваагчийн хүртвэр, хуваарийн байрыг солиод үржүүлээрэй.'],
    ['Хуваагдагч нь '+f(a,b)+', хуваагч нь '+f(c,d)+'.',f(c,d)+' × '+f(d,c)+' = 1 тул хуваагчийн урвуу нь '+f(d,c)+'.',
      f(a,b)+' × '+f(d,c)+' = '+raw+(raw===answer?'':' = '+answer)+'.'],options(R,n,k));
}

const practice={
  easy:[
    task('e1','Ааруул багцалъя',R=>{
      const a=R.int(2,7),b=R.int(2,6);
      return problem('Жишээ. Ижил хэмжээтэй '+a+' ааруулыг багцлав. Нэг багцад нэг ааруулын '+f(1,b)+' хэсэг орсон бол хэдэн багц болсон бэ?',a*b,
        ['Нэг бүтэн ааруулаас хэдэн багц гарах вэ?','Бүх ааруулын тоогоор үржүүлээрэй.'],
        ['Нэг ааруулаас '+b+' багц гарна.',a+' ÷ '+f(1,b)+' = '+a+' × '+b+' = '+a*b+' багц.']);
    }),
    task('e2','Бутархайг бүхэл тоонд хуваая',R=>divide(R,R.int(1,6),7,R.int(2,8),1)),
    task('e3','Бүхэл тоог бутархайд хуваая',R=>divide(R,R.int(1,6),1,R.int(2,4),5))
  ],
  mid:[
    task('m1','Хоёр бутархай',R=>divide(R,R.int(1,4),5,R.int(2,6),7)),
    task('m2','Холимог бутархай',R=>divide(R,4*R.int(1,5)+R.pick([1,3]),4,R.int(1,2),3)),
    task('m3','Хэд хоног хүрэх вэ?',R=>{
      const d=R.pick([3,5,7]),k=R.int(2,6),a=2*k;
      return problem('Жишээ. '+a+' л сүүнээс өдөр бүр '+f(2,d)+' л сүүгээр цай чанана. Сүү хэд хоногийн дараа дуусах вэ?',k*d,
        ['Нийт хэмжээг нэг өдрийн хэрэглээнд хуваагаарай.','Хуваагчийн урвуугаар үржүүлээрэй.'],
        [a+' ÷ '+f(2,d)+' = '+a+' × '+f(d,2)+' = '+k*d+' хоног.','Шалгая. '+k*d+' × '+f(2,d)+' = '+a+' л.']);
    })
  ],
  hard:[
    task('h1','Хоёр холимог бутархай',R=>divide(R,3*R.int(1,4)+R.int(1,2),3,4*R.int(1,4)+R.pick([1,3]),4)),
    task('h2','Эсгийн өргөн',R=>{
      const b=R.int(3,4),a=R.int(1,b===3?2:4);
      return problem('Жишээ. Тэгш өнцөгт эсгийн талбай '+f(a,7)+' м², урт нь '+f(b,5)+' м. Өргөн нь хэдэн метр вэ?',mixed(a*5,7*b),
        ['Талбайг олохдоо уртыг өргөнөөр үржүүлдэг.','Талбайг уртад нь хуваагаарай.'],
        [f(a,7)+' ÷ '+f(b,5)+' = '+f(a,7)+' × '+f(5,b)+' = '+mixed(a*5,7*b)+' м.',
          'Шалгая. '+f(b,5)+' × '+mixed(a*5,7*b)+' = '+f(a,7)+' м².'],options(R,a*5,7*b));
    }),
    task('h3','Нэг цагт',R=>{
      const a=R.int(2,4),b=R.int(1,6);
      return problem('Жишээ. Сувагт '+f(a,5)+' цагт '+f(b,7)+' м³ ус жигд урсаж оров. Нэг цагт хэдэн куб метр ус орох вэ?',mixed(b*5,7*a),
        ['Усны хэмжээг хугацаанд хуваагаарай.','Хугацааг заасан бутархайн урвууг олоорой.'],
        [f(b,7)+' ÷ '+f(a,5)+' = '+f(b,7)+' × '+f(5,a)+' = '+mixed(b*5,7*a)+' м³.',
          'Шалгая. '+mixed(b*5,7*a)+' × '+f(a,5)+' = '+f(b,7)+' м³.'],options(R,b*5,7*a));
    })
  ]
};

export default {
  id:'m-2-10',title:'Энгийн бутархайг хуваах',chapter:'Бүлэг 2. Энгийн ба аравтын бутархай, процент',
  intro:'Хоёр ааруулыг хуваагаад дөрвөн хайрцаг дүүргэж болох уу? Нэг хайрцагт хэр их ааруул хийхээс шалтгаална. Хоёулаа багцлаад үзье!',
  goals:['Нэг хэмжээ нөгөөдөө хэдэн удаа багтахыг олох','Хуваагчийн урвуу тоогоор үржүүлэх','Ногдвороо үржүүлж шалгах'],
  lab:{mount,controls:'Чирэх · Товших',alt:'Дээд тавиур бүрд нэг бүтэн ааруул багтана. Доор нь найман хайрцаг бий. Ааруул дутвал хайрцаг улаан болно.',
    hint:'Дээд тавиурын хонхор бүрд нэг жижиг хэсэг багтана. Доод эгнээгээр **чирэх** юм уу хэд дэх хайрцаг хүртэл дүүргэхээ **товшиж** сонгоорой. Сумаар тоог нь өөрчилж болно. Ааруул үлдээгүй, улаан хайрцаг байхгүй бол «Шалгах» товчийг дараарай.'},
  concepts:[
    {icon:'🍎',title:'Нэг хүнд хэр их ногдох вэ?',text:'Жишээ. Ижил хэмжээтэй 7 алимыг 4 хүнд тэнцүү хуваая. Хүн бүр нэг алим авбал 3 үлдэнэ. Тэдгээрийг дөрөв хуваахад хүн бүрд нэмж 3⁄4 алим ногдоно. **7 ÷ 4 = 7⁄4 = 1 3⁄4**.'},
    {icon:'📦',title:'Хэдэн удаа багтах вэ?',text:'Нэг бүхэлд дөрөвний нэг 4 удаа багтана. Гурван бүхэлд **3 ÷ 1⁄4 = 3 × 4 = 12** удаа багтана. Эерэг тоог 1-ээс бага эерэг тоонд хуваахад хариу нь ихэсдэг.'},
    {icon:'🔄',title:'Аль бутархайг урвуулах вэ?',text:'2⁄3 × 3⁄2 = 1 учраас 2⁄3 ба 3⁄2 нь харилцан урвуу тоонууд. Хуваахдаа **хуваагдагчийг хэвээр үлдээж**, хуваагчийн урвуугаар үржүүлнэ. Тэгээр хувааж болохгүй.'},
    {icon:'🥛',title:'Хоёр аяганд тэнцүү хуваая',text:'Жишээ. 3⁄4 л таргийг хоёр аяганд тэнцүү хуваавал нэг аяганд **3⁄4 ÷ 2 = 3⁄4 × 1⁄2 = 3⁄8** л тараг орно.'}
  ],
  facts:[
    {label:'Жишээ · Шагайн уутны бүч',text:'2 м утаснаас тус бүр нь 1⁄5 м урттай 2 ÷ 1⁄5 = 10 бүч гарна.'},
    {label:'Жишээ · Цайны сүү',text:'Өдөр бүр 3⁄8 л сүү хэрэглэвэл 3 л сүү 3 ÷ 3⁄8 = 8 хоног хүрнэ.'}
  ],
  examples:[
    {title:'Ногдвор яагаад бутархай гардаг вэ?',steps:['3⁄4 ÷ 1⁄2 гэж бодъё. 1⁄2 = 2⁄4.','Дөрөвний гуравт дөрөвний хоёр нэг удаа багтаж, дөрөвний нэг үлдэнэ. Үлдсэн нь хуваагчийн талтай тэнцүү.','3⁄4 × 2⁄1 = 6⁄4 = **1 1⁄2**. Шалгая. 1 1⁄2 × 1⁄2 = 3⁄4.']},
    {title:'Хоёр холимог бутархайг хуваая',steps:['2 1⁄4 ÷ 1 1⁄2 гэж бодъё.','2 1⁄4 = 9⁄4, 1 1⁄2 = 3⁄2. Хуваагчийн урвуу нь 2⁄3.','9⁄4 × 2⁄3 = 18⁄12 = **1 1⁄2**.']}
  ],
  practice,
  quiz:[
    {type:'num',q:'4 ÷ 1⁄3 = ?',answer:12,explain:'4 × 3 = 12.'},
    {type:'choice',q:'5⁄7 ÷ 2⁄3 гэж бодохдоо аль тоог урвуулах вэ?',choices:['Хуваагдагчийг','Хуваагчийг','Хоёуланг нь'],answer:'Хуваагчийг',explain:'5⁄7 хэвээр үлдэнэ. Хуваагч 2⁄3 учраас 3⁄2-оор үржүүлнэ.'},
    {type:'num',q:'5⁄6 ÷ 3 үйлдлийг гүйцэтгээд хариуг хурааж бичвэл хуваарь хэд вэ?',answer:18,explain:'5⁄6 × 1⁄3 = 5⁄18.'},
    {type:'num',q:'2 1⁄2 ÷ 5⁄8 = ?',answer:4,explain:'5⁄2 × 8⁄5 = 4.'},
    {type:'num',q:'Жишээ. 3⁄4 м туузыг 1⁄8 м урттай хэсгүүдэд хуваав. Хэдэн хэсэг гарах вэ?',answer:6,explain:'3⁄4 ÷ 1⁄8 = 3⁄4 × 8 = 6.'}
  ],
  summary:['Холимог бутархайг засагдах бутархай болгоорой.','Хуваагчийн урвуу тоогоор үржүүлж, хариугаа хураагаарай.','Ногдвороо хуваагчаар үржүүлбэл хуваагдагч гарна.'],
  glossary:[['Хуваагдагч','Хуваах гэж байгаа тоо.'],['Хуваагч','Хэдэд хуваахыг заасан тоо.'],['Урвуу тоо','Өгсөн тоогоор үржүүлэхэд 1 гардаг тоо. Тэгийн урвуу тоо байхгүй.'],['Ногдвор','Хуваах үйлдлийн хариу.']],
  links:[{title:'Энгийн бутархайг үржүүлэх',url:'#/m-2-9'},{title:'Энгийн бутархайг хураах, жиших',url:'#/m-2-7'}]
};
