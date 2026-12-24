// «Аав аа, яагаад?» богино бичлэгүүд (YouTube «Онлайн Аав»). tools/lab6-films.py үүсгэдэг — гараар бүү зас.
// Бичлэг нийтлэгдэх мөчөөсөө (at) эхлэн холбогдох хичээл дээрээ өөрөө гарч ирнэ.
export const FILMS = [
  { id: 'HtvihWEke-Q', at: '2027-01-09T19:00:00+08:00', t: 'Үл үзэгдэх хулгайч: угаарын хий', topics: ['b-2-2'], img: 'ugaaryn-khii' },
  { id: '9dPJlWkoTfQ', at: '2027-01-11T19:00:00+08:00', t: 'Аав яагаад хурхирдаг вэ?', topics: ['b-2-2'], img: 'aav-khurkhirdag' },
  { id: 'RgDBunLj8Ow', at: '2027-01-12T19:00:00+08:00', t: 'Цайнд хийсэн давс хаачдаг вэ?', topics: ['h-1-1'], img: 'davs-khaachdag' },
  { id: 'XzAY9-PzIQM', at: '2027-01-13T19:00:00+08:00', t: 'Гайковёрт дотор юу болдог вэ?', topics: ['f-2-2'], img: 'gaikovyort' },
  { id: 'hcWCAoe89ZU', at: '2027-01-14T19:00:00+08:00', t: 'Гэр салхинд яагаад унадаггүй вэ?', topics: ['f-2-1'], img: 'ger-salkhind' },
  { id: 'jZL4YEJC8qU', at: '2027-01-15T19:00:00+08:00', t: '50% + 50% хямдрал = үнэгүй юү?', topics: ['m-2-11'], img: 'khyamdral-50-50' },
  { id: 'VSIHvtz9A3w', at: '2027-01-16T19:00:00+08:00', t: 'Тэмээний бөхөнд ус байдаг уу?', topics: ['b-4-1'], img: 'temeenii-bokh' },
  { id: 'oyxExKWksSU', at: '2027-01-17T19:00:00+08:00', t: 'Сүү яаж тараг болдог вэ?', topics: ['b-2-5'], img: 'suu-tarag' },
  { id: 'HnkG73-6WoI', at: '2027-01-19T19:00:00+08:00', t: 'Буузыг юу халаадаг вэ?', topics: ['f-1-2'], img: 'buuz-khalaakh' },
];
export const filmsFor = (topic, now = Date.now()) => FILMS.filter(f => f.topics.includes(topic) && now >= Date.parse(f.at)).reverse();
