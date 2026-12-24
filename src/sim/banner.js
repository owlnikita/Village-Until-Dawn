/* ====================== ЗНАМЯ ДЕРЕВНИ ======================
   Описание знамени — маленький объект {s,f,a,b,e,c}: край полотнища, рисунок поля, два цвета поля, герб и его цвет.
   Лежит в G.flag и сохраняется с партией. Здесь только данные и рисование на холсте; в 3D его ставит src/view/flag.js,
   редактор — src/ui/saves.js. Новый герб: путь в EMBL (поле 100×100); новое поле: функция в FIELDS. */
const FCOL=['#c0392f','#e07a28','#f2bd3f','#5f9e46','#2f7f78','#3f86c4','#28408a','#7a4aa8','#d8709a','#7a4a30','#23262e','#8d98a3','#f3ecd8','#8e1f45'];
const FCOLN=['алый','рыжий','золотой','зелёный','бирюзовый','голубой','синий','лиловый','розовый','бурый','чёрный','серый','белый','бордовый'];
const FEDGE={flat:'Прямой',tail:'Ласточка',point:'Острый',wave:'Зубцы'};
const FIELDS={
  solid:['Ровное',()=>{}],
  pale:['Пополам',(g,w,h)=>g.fillRect(w/2,0,w/2,h)],
  fess:['Ярусы',(g,w,h)=>g.fillRect(0,h/2,w,h/2)],
  bars:['Полосы',(g,w,h)=>{for(let i=1;i<5;i+=2)g.fillRect(0,h*i/5,w,h/5);}],
  band:['Пояс',(g,w,h)=>g.fillRect(0,h*.3,w,h*.4)],
  quart:['Четверти',(g,w,h)=>{g.fillRect(w/2,0,w/2,h/2);g.fillRect(0,h/2,w/2,h/2);}],
  bend:['Перевязь',(g,w,h)=>{g.beginPath();g.moveTo(0,0);g.lineTo(w*.34,0);g.lineTo(w,h*.72);g.lineTo(w,h);g.lineTo(w*.66,h);g.lineTo(0,h*.28);g.fill();}],
  half:['Наискось',(g,w,h)=>{g.beginPath();g.moveTo(w,0);g.lineTo(w,h);g.lineTo(0,h);g.fill();}],
  cross:['Крест',(g,w,h)=>{const t=h*.2;g.fillRect(w/2-t/2,0,t,h);g.fillRect(0,h/2-t/2,w,t);}],
  salt:['Косой крест',(g,w,h)=>{const t=h*.13;g.beginPath();g.moveTo(0,0);g.lineTo(t*1.4,0);g.lineTo(w,h-t);g.lineTo(w,h);g.lineTo(w-t*1.4,h);g.lineTo(0,t);g.fill();g.beginPath();g.moveTo(w,0);g.lineTo(w,t);g.lineTo(t*1.4,h);g.lineTo(0,h);g.lineTo(0,h-t);g.lineTo(w-t*1.4,0);g.fill();}],
  chev:['Клин',(g,w,h)=>{g.beginPath();g.moveTo(0,0);g.lineTo(w*.5,h/2);g.lineTo(0,h);g.fill();}],
  rim:['Кайма',(g,w,h)=>{const t=h*.13;g.fillRect(0,0,w,t);g.fillRect(0,h-t,w,t);g.fillRect(0,0,t,h);g.fillRect(w-t,0,t,h);}]
};
const starP=(n,r,q)=>{let s='';for(let i=0;i<n*2;i++){const a=i/n*3.14159-1.5708,k=i%2?q:r;s+=(i?'L':'M')+(50+Math.cos(a)*k).toFixed(1)+' '+(50+Math.sin(a)*k).toFixed(1);}return s+'z';};
const EMBL={
  none:['Без герба',''],
  bell:['Колокол','M50 8c5 0 8 3 8 8 14 4 21 15 21 31v20l9 11H12l9-11V47c0-16 7-27 21-31 0-5 3-8 8-8zM39 82h22a11 11 0 01-22 0z'],
  sword:['Меч','M50 4l8 13v44h15v9H58v14a8 8 0 11-16 0V70H27v-9h15V17z'],
  axe:['Топор','M34 6h11v8c16-8 34-6 44 8 3 15 2 27-6 38-12-10-24-13-38-11v45H34z'],
  crown:['Корона','M10 30l20 18 20-32 20 32 20-18-9 46H19zM19 81h62v9H19z'],
  sun:['Солнце',starP(12,46,30)+'M50 28a22 22 0 100 44 22 22 0 100-44zM50 34a16 16 0 110 32 16 16 0 110-32z'],
  moon:['Луна','M68 12A40 40 0 1068 88 32 32 0 0168 12z'],
  star:['Звезда',starP(5,47,19)],
  tower:['Башня','M26 92V44h-7V14h13v11h11V14h14v11h11V14h13v30h-7v48H60V70a10 10 0 00-20 0v22z'],
  tree:['Ель','M50 4l25 31H64l19 24H64l19 21H57v14H43V80H17l19-21H17l19-24H25z'],
  flame:['Пламя','M53 4c4 19 26 30 26 56a29 29 0 01-58 0c0-15 9-22 13-33 4 7 7 9 9 16 7-11 10-22 10-39z'],
  wolf:['Волк','M16 6l22 20h24L84 6l5 44-15 14-24 32-24-32L11 50zM32 46l14 8-13 4zM68 46l-14 8 13 4z'],
  lily:['Лилия','M50 4c11 13 15 24 11 38 5-9 16-15 24-8 9 9 2 23-11 24l-15 2h11v9H59c0 10 4 18 11 25H30c7-7 11-15 11-25H30v-9h11l-15-2C13 57 6 43 15 34c8-7 19-1 24 8C35 28 39 17 50 4z'],
  fish:['Рыба','M4 50c17-28 50-31 67-7l25-18v50L71 57C54 81 21 78 4 50zM23 44a5 5 0 1010 0 5 5 0 10-10 0z'],
  heart:['Сердце','M50 90L13 52a21 21 0 0137-24 21 21 0 0137 24z']
};
/* край полотнища: справа, слева древко */
function flagEdge(g,s,w,h){
  g.beginPath();g.moveTo(0,0);
  if(s==='tail'){g.lineTo(w,0);g.lineTo(w*.76,h/2);g.lineTo(w,h);}
  else if(s==='point'){g.lineTo(w*.72,0);g.lineTo(w,h/2);g.lineTo(w*.72,h);}
  else if(s==='wave'){for(let i=0;i<5;i++){const y=h*i/5;g.lineTo(w*.88,y);g.lineTo(w,y+h/10);}g.lineTo(w*.88,h);}
  else{g.lineTo(w,0);g.lineTo(w,h);}
  g.lineTo(0,h);g.closePath();
}
const EP={};
function drawFlag(g,o,w,h,raw){
  g.save();flagEdge(g,o.s,w,h);g.clip();
  g.fillStyle=FCOL[o.a];g.fillRect(0,0,w,h);g.fillStyle=FCOL[o.b];(FIELDS[o.f]||FIELDS.solid)[1](g,w,h);
  if(o.e!=='none'&&EMBL[o.e]){const p=EP[o.e]||(EP[o.e]=new Path2D(EMBL[o.e][1])),k=h*.68/100,cx=w*(o.s==='flat'?.5:.44);g.save();g.translate(cx-50*k,h/2-50*k);g.scale(k,k);g.lineJoin='round';g.lineWidth=7;g.strokeStyle=o.c===10?'rgba(255,248,226,.55)':'rgba(16,14,18,.5)';g.stroke(p);g.fillStyle=FCOL[o.c];g.fill(p,'evenodd');g.restore();}
  if(!raw){const s=g.createLinearGradient(0,0,w,0);s.addColorStop(0,'rgba(0,0,0,.28)');s.addColorStop(.12,'rgba(255,255,255,.10)');s.addColorStop(.42,'rgba(0,0,0,.12)');s.addColorStop(.66,'rgba(255,255,255,.12)');s.addColorStop(1,'rgba(0,0,0,.16)');g.fillStyle=s;g.fillRect(0,0,w,h);}
  g.restore();
}
const pickR=a=>a[Math.floor(Math.random()*a.length)];
/* случайное, но всегда читаемое: цвета поля и герба различаются по яркости */
const FLUM=FCOL.map(c=>{const v=parseInt(c.slice(1),16);return (.3*(v>>16)+.59*(v>>8&255)+.11*(v&255))/255;});
function flagRandom(){
  const f=pickR(Object.keys(FIELDS)),a=Math.floor(Math.random()*FCOL.length);let b,c,n=0;do{b=Math.floor(Math.random()*FCOL.length);}while((b===a||Math.abs(FLUM[a]-FLUM[b])<.10)&&n++<30);
  n=0;do{c=Math.floor(Math.random()*FCOL.length);n++;}while(n<60&&(Math.abs(FLUM[c]-FLUM[a])<.24||(f!=='solid'&&f!=='rim'&&Math.abs(FLUM[c]-FLUM[b])<.18)));
  return {s:pickR(Object.keys(FEDGE)),f:f,a:a,b:b,e:pickR(Object.keys(EMBL).slice(1)),c:c};
}
function flagOk(o){return !!o&&!!FEDGE[o.s]&&!!FIELDS[o.f]&&!!EMBL[o.e]&&[o.a,o.b,o.c].every(i=>FCOL[i]!==undefined);}
const FLAG_DEF={s:'tail',f:'chev',a:6,b:2,e:'bell',c:12};   /* партии, начатые до появления знамён */
function flagOf(o){o=o||G;return o&&flagOk(o.flag)?o.flag:FLAG_DEF;}
const flagSig=o=>[o.s,o.f,o.a,o.b,o.e,o.c].join();
const FURL={};
function flagUrl(o,w){w=w||120;const k=flagSig(o)+w;if(FURL[k])return FURL[k];const c=document.createElement('canvas');c.width=w;c.height=Math.round(w*.72);drawFlag(c.getContext('2d'),o,c.width,c.height);const ks=Object.keys(FURL);if(ks.length>60)ks.slice(0,30).forEach(q=>delete FURL[q]);return FURL[k]=c.toDataURL();}
const VNAMES=['Ясная Поляна','Заречье','Дубрава','Тихий Брод','Совиный Холм','Медовка','Каменка','Рассветное','Лисья Нора','Старый Мост','Вороново','Берёзки','Синий Яр','Волчий Лог','Подсолнухи','Туманное'];
