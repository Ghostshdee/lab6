// Бутархайн ташуу зураасыг зөвхөн дэлгэцэд хэвтээ зураасаар харуулна.
// Хуулсан бичвэр болон хариу шалгах утгад хүртвэр, хуваарь тусдаа үлдэнэ.
export function parts(text) {
  if(!String(text).includes('⁄')) return [text];
  return text.split(/((?:\d+|□)⁄\d+)/).map((s,i)=>{
    if(i%2===0) return s;
    const span=document.createElement('span');
    span.className='fraction';
    const [a,b]=s.split('⁄');
    for(const value of [a,'⁄',b]) {
      const line=document.createElement('span');
      line.textContent=value;
      span.append(line);
    }
    return span;
  });
}

export const frac=(a,b)=>a+'⁄'+b;
export function gcd(a,b) {
  while(b) [a,b]=[b,a%b];
  return a;
}
export function mixed(a,b) {
  const g=gcd(a,b),whole=Math.floor(a/b);
  if(a%b===0) return String(whole);
  return (whole?whole+'\u00a0':'')+frac((a%b)/g,b/g);
}

// Бүх сонголтыг хурааж, шаардлагатай бол бүхэл хэсгийг ялгана.
export function options(R,a,b) {
  const wrong=[mixed(a+1,b),mixed(a,b+1),mixed(a,b+2)];
  if(a>1) wrong.push(mixed(a-1,b));
  if(b>1) wrong.push(mixed(a,b-1));
  const pair=R.shuffle([...new Set(wrong)]).slice(0,2);
  return R.shuffle([mixed(a,b),...pair]);
}
