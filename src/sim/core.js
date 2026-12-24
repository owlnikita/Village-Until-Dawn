'use strict';
const S=40,PAD=0,MAXC=64,MAXR=80;   /* MAXC, MAXR: под столько клеток выделена память; сама карта бывает двух размеров */
let COLS=60,ROWS=78,W=COLS*S,H=ROWS*S,VH=H+PAD;
const mapDim=rv=>rv>=5?[60,78]:[40,52];   /* размер — свойство карты: у прежних деревень (rv до 4) он остаётся старым */
function mapSize(rv){const d=mapDim(rv);COLS=d[0];ROWS=d[1];W=COLS*S;H=ROWS*S;VH=H+PAD;if(typeof cam!=='undefined')cam.minZ=Math.max(.3,Math.min(vw/W,vh/H));}
const T0=160,DUSK0=120,NSTART0=126,NSP0=150,BURN0=155,EV0=156,STEP=1/30;   /* логика 30 Гц, рендер сглаживает положение между шагами */
const DUSK_D=60,NSTART_D=66,DAY_S=5,DEMON_SUMMER_CUT=14,BLESS_DAY=20,NIGHT_H=10,BLESS_DMG=1.15;   /* путь света: сожжённая лилия удлиняет день на 20 с, башни и герои бьют на 15% сильнее */
/* летом ночь у демонов на 14 с короче, зимой длиннее как у людей (обратная система) */   /* у демонов светлая часть суток всего 60 с (у людей 120), остальное — их долгая ночь */
let T=T0,DUSK=DUSK0,NSTART=NSTART0,DAY_E=DUSK_D-6,NSPAWN_END=NSP0,BURN=BURN0,EVEN_END=EV0; /* конец ночи сдвигается сезонным модификатором nightExt */
const $=id=>document.getElementById(id);
let vw=0,vh=0,RDPR=1,camReady=false;
const cam={x:0,y:0,z:1,a:0,minZ:0.3,maxZ:4};
/* прямоугольник карты, видимый в кадре (с учётом поворота камеры) */
function viewR(){const z=cam.z||1,c=Math.abs(Math.cos(cam.a)),s=Math.abs(Math.sin(cam.a)),x=cam.x+vw/2/z,y=cam.y+vh/2/z,hx=(vw*c+vh*s)/2/z,hy=(vh*c+vw*s)/2/z;return {x0:x-hx,x1:x+hx,y0:y-hy-PAD,y1:y+hy-PAD,w:hx*2,h:hy*2};}
let camAnim=null,wheelZ=null;   /* плавный подъезд камеры к каравану и обратно */
function rnd(a,b){return a+Math.random()*(b-a);}
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function hyp(a,b){return Math.sqrt(a*a+b*b);}
function dist(ax,ay,bx,by){const dx=ax-bx,dy=ay-by;return Math.sqrt(dx*dx+dy*dy);}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/* ---------- данные ---------- */
const TYPES={
  bell:{name:'Колокол',hp:300,slots:0,cost:{}},
  house:{name:'Дом',desc:'Жильё: +2 жителя, укрытие ночью',cost:{wood:20},hp:60,slots:0},
  wood:{name:'Лесопилка',desc:'Рабочие добывают дерево',cost:{wood:15},hp:50,slots:2,prod:{wood:0.3}},
  stone:{name:'Каменоломня',desc:'Рабочие добывают камень',cost:{wood:20},hp:55,slots:2,prod:{stone:0.22}},
  farm:{name:'Ферма',desc:'Рабочие выращивают еду',cost:{wood:15},hp:40,slots:2,prod:{food:0.3}},
  market:{name:'Рынок',desc:'Рабочие приносят монеты',cost:{wood:25,stone:10},hp:50,slots:2,prod:{coin:0.14}},
  rare:{name:'Промысел',desc:'Добывает особый ресурс: янтарь в тайге, обсидиан в пепельных землях, светогриб в грибном лесу, хрусталь в долине. Из них в академии делают редкие улучшения',cost:{wood:45,stone:35},hp:60,slots:2,prod:{rare:0.05}},
  totem:{name:'Янтарный тотем',desc:'Герои, летуны и волки рядом с ним лечатся и бьют сильнее. Рабочие не нужны',cost:{wood:60,amber:10},hp:90,slots:0},
  forge:{name:'Кузня',desc:'Обсидиановые наконечники: башни и баллисты рядом бьют на 20% сильнее. Рабочие не нужны',cost:{stone:70,obsid:10},hp:120,slots:0},
  lantern:{name:'Грибной фонарь',desc:'Замедляет врагов вокруг, разгоняет туман, лечит больных и бережёт землю от скверны. Рабочие не нужны',cost:{wood:45,glow:9},hp:80,slots:0},
  obelisk:{name:'Обелиск',desc:'Сам бьёт молнией по нескольким врагам сразу, даже в небе. Стрелок не нужен',cost:{stone:60,cryst:12},hp:100,slots:0,range:125,dmg:17,rate:2.3},
  tower:{name:'Башня',desc:'Лучник стреляет по монстрам',cost:{wood:15,stone:25},hp:90,slots:1,range:115,dmg:9,rate:1,shooter:true},
  ballista:{name:'Баллиста',desc:'Бьёт дальше башни, сначала по летунам и самым крепким врагам. Щиты и камень не спасают. Нужен стрелок',cost:{wood:50,stone:30,coin:20},hp:85,slots:1,range:160,dmg:26,rate:2.4,shooter:true,book:'bolt'},
  frost:{name:'Ледяной шпиль',desc:'Волны холода замедляют и ранят всех врагов вокруг, даже в воздухе. Людей не требует',cost:{stone:50,coin:35},hp:90,slots:0,range:95,dmg:3,rate:1.7,book:'rune'},
  trap:{name:'Шипы',desc:'Ранят и тормозят наземных врагов, которые по ним идут. Постепенно ломаются. Летунам не мешают',cost:{wood:8,stone:5},hp:60,slots:0,dmg:8,rate:0.8},
  barracks:{name:'Казарма',desc:'Создаёт героев (до 2). Они ждут внутри и выходят на врагов: людские ночью, демонические днём',cost:{wood:30,stone:25},hp:85,slots:0},
  roost:{name:'Гнездовье',desc:'Дом летающих защитников, до 3. Ночью они кружат вокруг и бьют врагов на земле и в небе',cost:{wood:45,stone:20,coin:15},hp:85,slots:0,book:'hawk'},
  academy:{name:'Академия',desc:'Покупка улучшений для всей деревни. Занимает 2×2 клетки',cost:{wood:60,stone:60,coin:30},hp:140,slots:0,size:2},
  wall:{name:'Частокол',desc:'Отвлекает монстров, дёшево',cost:{stone:6},hp:45,slots:0},
  statue:{name:'Статуя монстра',desc:'Трофей за грозу монстров. Ничего не делает, просто украшает деревню',cost:{stone:50,coin:25},hp:80,slots:0},
  kennel:{name:'Псарня',desc:'Приманивает волков. Подкормите дикую стаю, и волк станет ручным: ночью он уворачивается, рвёт быстрых врагов и воем обращает толпу в бегство, утром приносит еду и находки. Пока псарня цела, он не погибнет. Мест 2, 3 и 4 по уровням',cost:{wood:25,stone:10},hp:75,slots:0},
  lookout:{name:'Вышка',desc:'Видит в тумане в 1,5 раза дальше башни, а стрелки рядом с ней бьют на 15% дальше. Взрывные слаймы и стрелки метят в неё первой',cost:{wood:30,stone:20},hp:70,slots:0},
  fisher:{name:'Рыбацкий дом',desc:'Рыбаки ловят еду: в 1,3 раза больше фермы, в дождь в 1,4. Зимой тепло не нужно. Ставят рядом с рекой',cost:{wood:35,stone:15},hp:45,slots:2,prod:{food:0.39},needWater:true,reqUp:'fishing'},
  hearth:{name:'Очаг',desc:'Зимой греет здания вокруг: вне тепла добыча слабее, а лёд липнет чаще. Жжёт дерево',cost:{wood:25,stone:10},hp:60,slots:0},
  den:{name:'Логово',desc:'Только для демонов. Растит обычных монстров со временем, до 10 на логово. Их можно посылать на лагеря людей',cost:{wood:40,stone:40,coin:40},hp:110,slots:0}
};
const ORDER=['house','wood','stone','farm','market','rare','tower','trap','wall','barracks','academy','ballista','frost','obelisk','forge','totem','lantern','roost','kennel','statue','lookout','hearth','fisher','den'];
const RES_RU={wood:'дерева',stone:'камня',food:'еды',coin:'монет',lily:'паучьих лилий',amber:'янтаря',obsid:'обсидиана',glow:'светогриба',cryst:'хрусталя'};
const RES_NOM={wood:'дерево',stone:'камень',food:'еда',coin:'монеты',lily:'лилия',amber:'янтарь',obsid:'обсидиан',glow:'светогриб',cryst:'хрусталь',rare:'особый ресурс'};
const MOBS={
  rot:{n:'Гнилец',hp:22,sp:24,dmg:5,rate:1.2,r:8,coin:2},
  gnaw:{n:'Шипогрыз',hp:14,sp:46,dmg:4,rate:0.8,r:8,coin:2,prefV:true},
  shade:{n:'Тень',hp:12,sp:22,dmg:5,rate:2.2,r:8,coin:3,range:95},
  brute:{n:'Великан гнили',hp:170,sp:15,dmg:18,rate:1.6,r:14,coin:30,boss:true},
  golem:{n:'Снежный голем',hp:90,sp:16,dmg:11,rate:1.5,r:12,coin:12},
  slime:{n:'Взрывной слайм',hp:26,sp:30,dmg:26,rate:1,r:9,coin:6,boom:true,rad:52},
  para:{n:'Паразит',hp:14,sp:40,dmg:0,rate:1,r:7,coin:5,para:true},
  skel:{n:'Скелет',hp:1,sp:27,dmg:4,rate:1,r:7,coin:1,oneshot:true},
  /* air: высота полёта. Летуны не замечают стен, рек и шипов; ближний бой с земли до них не достаёт.
     res: во сколько раз слабее действует вид урона (arrow стрелы, magic магия, spike шипы) */
  bat:{n:'Нетопырь',hp:11,sp:50,dmg:3,rate:0.9,r:7,coin:2,prefV:true,air:0.95},
  shield:{n:'Щитоносец',hp:42,sp:19,dmg:6,rate:1.3,r:9,coin:6,res:{arrow:0.5,magic:0.75}},
  garg:{n:'Горгулья',hp:52,sp:27,dmg:12,rate:1.5,r:10,coin:11,air:1.05,hunt:'defense',res:{arrow:0.6,frost:0.5}},
  necro:{n:'Некромант',hp:34,sp:18,dmg:6,rate:2.4,r:8,coin:12,range:90,raise:9},
  wyv:{n:'Виверна',hp:160,sp:24,dmg:13,rate:1.9,r:15,coin:45,range:70,splash:42,air:1.45,boss:true,fire:true}
};
const NEWS={slime:'Взрывной слайм: лопается с уроном по площади. Бейте его подальше от построек.',para:'Паразит прыгает на постройку и останавливает её на 10 с. Убейте его, чтобы освободить.',skel:'Скелеты идут группами по 2–6 и падают с одного выстрела.',
  bat:'Нетопыри! Они перелетают через стены и реки. Паладин до них не достанет: сбивайте башнями, колдуном или касанием.',
  shield:'Щитоносец закрывается от стрел. Против него хороши паладин, шипы и баллиста.',
  garg:'Горгулья: летающий камень. Летит прямо к башням, стрелы её почти не берут. Помогут баллиста и магия.',
  necro:'Некромант поднимает скелетов. Убейте его, и они рассыплются.',
  wyv:'В небе виверна! Она жжёт постройки издалека. Стреляйте по ней всем, что есть.'};
const NEWS_D={bat:'Охотничьи соколы людей: перелетают через стены. Сбивайте их башнями и колдуном.',shield:'Латник закрывается от стрел. Против него хороши паладин, шипы и баллиста.',garg:'Боевой грифон людей летит прямо к башням. Помогут баллиста и магия.',necro:'Капеллан созывает ополченцев. Убейте его, и они разбегутся.',wyv:'Королевский грифон! Он бьёт издалека. Стреляйте по нему всем, что есть.'};   /* то же для пути тьмы, где нападают люди */
const FLOCK={skel:0.5,shield:2.5,garg:3,necro:3.5};   /* цена монстра в бюджете волны, обычный стоит 1 */
function mobCost(t){return FLOCK[t]||1;}
const BELL={c:20,r:26};
/* ---------- сложность ----------
   q: множитель числа монстров; hpGrow/dmgGrow: насколько быстро монстры крепнут по дням; hpMul/dmgMul: общий множитель;
   slime: максимум взрывных слаймов в одной волне (излишек заменяется гнильцами); boom: урон взрыва;
   pMin/pMax: границы «давления» командира; coin: награда за рассвет; food: расход еды; start: бонус к стартовым ресурсам.
   «Сложный» это прежний баланс, он же у старых сохранений без поля diff. */
const DIFF={
  easy:{name:'Лёгкий',q:.6,hpGrow:.5,dmgGrow:.5,hpMul:.85,dmgMul:.8,slime:2,boom:.6,pMin:.7,pMax:1,coin:1.5,food:.8,heat:.6,start:{wood:30,stone:15,food:20}},
  normal:{name:'Средний',q:.8,hpGrow:.8,dmgGrow:.8,hpMul:.95,dmgMul:.9,slime:4,boom:.8,pMin:.8,pMax:1.2,coin:1.2,food:.9,heat:.8,start:{wood:10,stone:5,food:10}},
  hard:{name:'Сложный',q:1,hpGrow:1,dmgGrow:1,hpMul:1,dmgMul:1,slime:99,boom:1,pMin:.85,pMax:1.4,coin:1,food:1,heat:1,start:{}}
};
function diffD(){return DIFF[(G&&G.diff)||'hard']||DIFF.hard;}
function diffStart(){const D=diffD();Object.keys(D.start).forEach(k=>{G.res[k]+=D.start[k];});}
function diffName(d){return (DIFF[d]||DIFF.hard).name;}
/* ---------- сезоны ----------
   Чтобы добавить сезон: запись в SEASONS, имя в SEASON_ORDER, палитра в GROUND.
   mods: множители, которые плавно подмешиваются в игру (сейчас все = 1, дебафов нет).
   Хуки уже стоят: добыча, еда, приход жителей, скорость жителей и монстров, здоровье/урон монстров, дальность башни. */
const BASE_MODS={nightExt:0,woodProd:1,stoneProd:1,foodProd:1,coinProd:1,foodUse:1,arrival:1,villSpeed:1,mobSpeed:1,mobHp:1,mobDmg:1,towerRange:1};
const SEASONS={
  summer:{name:'лето',cls:'s',days:3,snow:false,msg:'Зима отступает: снег тает, возвращается лето.',mods:Object.assign({},BASE_MODS),spawn:{}},
  autumn:{name:'осень',cls:'a',days:3,snow:false,dry:true,msg:'Наступила осень: листва желтеет и опадает, пора запасаться на зиму.',mods:Object.assign({},BASE_MODS),spawn:{}},   /* вторая половина прежнего лета: 3 дня лета + 3 дня осени */
  winter:{name:'зима',cls:'w',days:4,grow:1,snow:true,msg:'Наступила зима: фермы стоят, еду даёт только рыбалка, дерево уходит на отопление. Стройте очаги.',
    mods:Object.assign({},BASE_MODS,{nightExt:40,foodUse:1.1}), /* зимние дебафы */
    spawn:{golem:0.2} /* шанс заменить обычного монстра на такого */}
};
const SEASON_ORDER=['summer','autumn','winter'],SEASON_FADE=45,SNOW_RATE=0.12;
let YEAR_DAYS=0;
SEASON_ORDER.forEach(id=>{YEAR_DAYS+=SEASONS[id].days;});
/* длина сезонов растёт: SEASONS[id].grow дней за каждый прошедший год (зима: 4, 5, 6… дней) */
function seasonInfo(d){
  let i=Math.max(0,d-1);
  for(let y=0;y<300;y++)for(let k=0;k<SEASON_ORDER.length;k++){
    const id=SEASON_ORDER[k],n=SEASONS[id].days+(SEASONS[id].grow||0)*y;
    if(i<n)return {id:id,left:n-i,year:y};i-=n;
  }
  return {id:SEASON_ORDER[0],left:1,year:0};
}
function seasonAt(d){const q=G&&G.tur?turSeason(d):'';if(q)return q;return seasonInfo(d).id;}
function daysLeftInSeason(d){return seasonInfo(d).left;}
const ADM_KEY='derevnya-admin',ADM_DEF={wood:45,stone:20,food:30,coin:0,vill:3,day:1,hp:1,dmg:1,spd:1,cnt:1,god:false,free:false,reveal:false,peace:false,ai:true,perf:false,atlas:true,skin:'mob',pskin:'human',rain:'auto',storm:'auto'};
const ADM=Object.assign({},ADM_DEF);
try{Object.assign(ADM,JSON.parse(localStorage.getItem(ADM_KEY)||'{}'));}catch(e){}
function admSave(){try{localStorage.setItem(ADM_KEY,JSON.stringify(ADM));}catch(e){}}
const DES_FARM=0.55,SWAMP_SP=0.75;   /* по болоту пешие враги идут на 25% медленнее */
function biomeMul(b){const k=bioAt(b.c,b.r);if((k===0||k===3)&&G.rv<4)return 1;return BIOMES[k].mul[b.type]||1;}   /* луг и тайга дают прибавку только в новых мирах */
function curMod(k,b){ /* дождь: еда ×1.05; множители врагов из админ-панели */
  let v=(G.mods[k]===undefined?1:G.mods[k])*sagaMod(k)*turMod(k);if(b)v*=biomeMul(b);
  if(k==='foodProd'&&!(b&&inTaiga(b.c,b.r)))v*=1+(b&&b.type==='fisher'?(1.4/1.3-1):0.05)*G.rain;   /* рыбакам дождь даёт 1,3 → 1,4 от фермы */else if(k==='mobHp')v*=ADM.hp;else if(k==='mobDmg')v*=ADM.dmg;else if(k==='mobSpeed')v*=ADM.spd;
  return v;
}
function checkSeason(silent){
  const n=seasonAt(G.day+G.seasonShift);
  if(n===G.season)return false;
  G.season=n;
  if(!silent)toast(SEASONS[n].msg+(G.demon?(n==='winter'?' Демонам это на руку: ночи длиннее.':' У демонов ночи чуть короче.'):''),'warn',4200);
  if(n==='winter')achEvent('season');
  return true;
}
function updateSeason(dt){
  const se=SEASONS[G.season];
  SEASON_ORDER.forEach(id=>{
    const tg=id===G.season?1:0,cur=G.sv[id],st=dt/SEASON_FADE;
    G.sv[id]=cur<tg?Math.min(tg,cur+st):Math.max(tg,cur-st);
  });
  const st=SNOW_RATE*dt,tg=se.snow?1:0;
  G.snow=G.snow<tg?Math.min(tg,G.snow+st):Math.max(tg,G.snow-st);
  const k=1-Math.exp(-dt/12);
  Object.keys(se.mods).forEach(m=>{G.mods[m]+=(se.mods[m]-G.mods[m])*k;});
  applyNight();
}
function applyNight(){let e=G?curMod('nightExt'):0;
  if(G&&G.tur)e+=turNight();
  if(!(G&&G.demon))e+=NIGHT_H;   /* обычная ночь людей длиннее на 10 с: 44 с вместо 34 */
  if(G&&G.demon)e-=DEMON_SUMMER_CUT*(1-clamp(e/40,0,1));   /* лето (e=0): −14 с, зима (e=40): без сокращения и +40 с */
 const bl=(G&&G.blessed&&!G.demon)?BLESS_DAY:0;   /* путь света: день длиннее, ночь прежней длины */
  T=T0+e+bl;NSPAWN_END=NSP0+e+bl;BURN=BURN0+e+bl;EVEN_END=EV0+e+bl;
  if(G&&G.demon){DUSK=DUSK_D;NSTART=NSTART_D;}else{DUSK=DUSK0+bl;NSTART=NSTART0+bl;}}
function isTw(b){return !!TYPES[b.type].shooter;}   /* постройка со стрелком: башня или баллиста */
const LOOK_R=140,LOOK_K=1.15;   /* вышка рядом наводит стрелков: дальность +15% */
function watched(c,r){for(let i=0;i<G.buildings.length;i++){const b=G.buildings[i];if(b.type==='lookout'&&dist(c,r,b.c,b.r)*S<=LOOK_R)return true;}return false;}
function rangeAt(type,c,r,lvl){return (G.dark&&G.dark.veil>0?.5:1)*TYPES[type].range*(1+0.1*(lvl-1))*(1+.06*upLv('lens'))*(type==='frost'?1:curMod('towerRange')*(isHill(c,r)?HILL_RANGE:1)*(watched(c,r)?LOOK_K:1));}
function towerRange(b){return rangeAt(b.type,b.c,b.r,b.lvl);}
/* высота полёта существа (0 — ходит по земле) и может ли a достать до b */
function flyH(o){const d=o.def||HERO[o.kind];return (d&&d.air)||0;}
function canHit(d,o){return !flyH(o)||!!(d.range||d.ranged||d.air);}
function mobSp(m){return m.def.sp*(G.dark&&G.dark.rage>0?1.45:1)*sagaSp(m)*curMod('mobSpeed')*(m.slow>0?0.55:1)*(!m.def.air&&biomePx(m.x,m.y)===2?SWAMP_SP:1)*lanSp(m);}
/* ветер и метель: g — сила порыва 0..1 (плавно), w — итоговый ветер 0.12..1; порывы идут циклами, «Мороз» держит метель сильнее */
const WIND={g:0,tg:0,cd:rnd(8,18),w:0.12};
function updateWind(dt){
  const on=G&&(G.snow>0.05||hasTaiga);
  if(!on)WIND.tg=0;
  else{
    WIND.cd-=dt;
    const frost=G.event&&G.event.id==='frost';
    if(WIND.cd<=0){if(WIND.tg>0){WIND.tg=frost?0.45:0;WIND.cd=rnd(frost?9:18,frost?18:40);}else{WIND.tg=rnd(0.65,1);WIND.cd=rnd(7,13);}}
    if(frost&&WIND.tg<0.45)WIND.tg=0.45;
  }
  WIND.g+=(WIND.tg-WIND.g)*(1-Math.exp(-dt/1.8));
  WIND.w=0.12+0.88*WIND.g;
}
/* ---------- светлячки: летом и осенью в сумерках и ночью ----------
   Стайки держатся вокруг «якорей» на суше (не на воде и не в тайге), мерцают тёплым светом, на дожде и зимой исчезают. Чисто визуальный эффект. */
const FF_N=48,FF_A=9,FFS={k:0},FFA=[],FF=[];
for(let i=0;i<FF_A;i++)FFA.push({x:0,y:0,ok:false});
for(let i=0;i<FF_N;i++)FF.push({a:i%FF_A,x:0,y:0,vx:0,vy:0,ph:rnd(0,6.28),sp:rnd(1.2,3),w:Math.random()<0.65,init:false});
function ffLand(x,y){const c=Math.floor(x/S),r=Math.floor(y/S);return c>0&&r>0&&c<COLS-1&&r<ROWS-1&&!waterT[r][c]&&!taiga[r][c]&&(ADM.reveal||!inFog(x,y));}   /* только на открытой территории, не в тумане войны */
function updateFireflies(dt){
  const na=Math.min(1,nightAlpha(G.t)/0.5),tg=(1-Math.min(1,G.snow*2))*na*(1-0.7*(G.rain||0));
  FFS.k+=(tg-FFS.k)*Math.min(1,dt*1.5);
  if(FFS.k<0.01)return;
  const R=viewR(),x0=R.x0-120,x1=R.x1+120,y0=R.y0-120,y1=R.y1+120;
  for(let i=0;i<FF_A;i++){   /* якорь, ушедший из кадра, переносится на новую сушу внутри кадра */
    const a=FFA[i];if(a.ok&&a.x>=x0&&a.x<=x1&&a.y>=y0&&a.y<=y1&&(ADM.reveal||!inFog(a.x,a.y)))continue;
    a.ok=false;
    for(let t=0;t<14;t++){const x=R.x0+R.w*rnd(0.05,0.95),y=R.y0+R.h*rnd(0.05,0.95);if(ffLand(x,y)){a.x=x;a.y=y;a.ok=true;break;}}
  }
  for(let i=0;i<FF_N;i++){
    const f=FF[i],a=FFA[f.a];if(!a.ok)continue;
    if(!f.init||Math.abs(f.x-a.x)>260||Math.abs(f.y-a.y)>260){f.x=a.x+rnd(-30,30);f.y=a.y+rnd(-24,24);f.vx=f.vy=0;f.init=true;}
    f.ph+=dt*0.9;
    f.vx+=((a.x-f.x)*0.35+Math.sin(f.ph*1.7+i)*26)*dt;f.vy+=((a.y-f.y)*0.35+Math.cos(f.ph*1.3+i*2)*26)*dt;
    f.vx*=1-Math.min(1,dt*1.2);f.vy*=1-Math.min(1,dt*1.2);
    f.x+=f.vx*dt;f.y+=f.vy*dt;
  }
}
/* ---------- северное сияние: мировой объект вроде осеннего вихря, но только для красоты (ни на что не влияет) ----------
   Зимней ночью над картой медленно дрейфует «занавес» света: волнистая линия с вертикальными лучами разной высоты и мерцающие блики на снегу.
   Живёт 60–100 с, плавно появляется и гаснет, привязан к карте (при сдвиге камеры уезжает вместе с ней). */
const AUR={on:false,x:0,y:0,ang:0,vx:0,vy:0,L:380,k:0,tm:0,life:0,cd:rnd(3,8)},AUR_COL=[[70,255,160],[60,215,235],[175,115,255]],aurSpr=[];
function updateAurora(dt){
  const sw=G.sv.winter||0,na=Math.min(1,nightAlpha(G.t)/0.6),can=(sw>0.3||(turOn()&&G.tur.dir==='north'))&&na>0.4;
  AUR.tm+=dt;
  if(AUR.on){
    AUR.life-=dt;AUR.x+=AUR.vx*dt;AUR.y+=AUR.vy*dt;AUR.ang+=dt*0.015;
    const tg=(can&&AUR.life>0)?1:0;AUR.k=AUR.k<tg?Math.min(tg,AUR.k+dt/4):Math.max(tg,AUR.k-dt/4);
    if(AUR.k<=0.01&&tg===0){AUR.on=false;AUR.cd=rnd(10,25);}
  }else if(can){
    AUR.cd-=dt;
    if(AUR.cd<=0){
      const R=viewR();
      AUR.x=clamp(R.x0+R.w*rnd(0.25,0.75),S,COLS*S-S);AUR.y=clamp(R.y0+R.h*rnd(0.15,0.5),S,ROWS*S-S);
      AUR.vx=rnd(-7,7);AUR.vy=rnd(-4,4);AUR.ang=rnd(-0.5,0.5);AUR.L=rnd(300,440);AUR.life=rnd(60,100);AUR.k=0;AUR.on=true;
    }
  }
}
/* ---------- птицы: чистый эмбиент, на игру не влияют и без звука ----------
   Стая вылетает из-за края видимой области в случайное время (раз в 14–40 с), днём и в сухую погоду, и пролетает над деревней.
   BIRDS[вид]: w — вес по сезонам (0 = в этот сезон не бывает), fl — размер стаи, v — скорость (пикс/с), alt — высота, fs — частота взмахов,
   amp/lift — размах и наклон крыла (орёл парит), bob — «волнистый» полёт, bl/bh — полудлина и полувысота тела, wl — длина крыла.
   Вороны есть всегда и самые частые, осенью летают большими стаями. */
const BIRDS={
  crow:{w:{summer:3,autumn:5,winter:4},fl:[1,3],v:60,alt:[34,60],fs:12,amp:0.9,lift:0.1,bob:1,bl:4,bh:2,tail:4,neck:0,wl:9,body:'#15171d',belly:'#20242c',wing:'#0f1116',wing2:'#262b35',head:'#15171d',beak:'#4a4a52'},
  sparrow:{w:{summer:3,autumn:2,winter:1},fl:[4,8],v:95,alt:[26,50],fs:30,amp:0.8,lift:0,bob:3,bl:3,bh:1,tail:3,neck:0,wl:5,body:'#8a6a44',belly:'#d8cdb8',wing:'#6a4c2c',wing2:'#80603a',head:'#7a5a38',beak:'#3a3a3a'},
  swallow:{w:{summer:2.5,autumn:0.5,winter:0},fl:[2,4],v:115,alt:[24,60],fs:22,amp:0.7,lift:0,bob:4,bl:3,bh:1,tail:5,fork:true,neck:0,wl:8,body:'#1f3a6e',belly:'#efe6d8',wing:'#16284d',wing2:'#27447c',head:'#1f3a6e',beak:'#2a2a2a'},
  goose:{w:{summer:0.4,autumn:2.5,winter:0.3},fl:[5,9],v:52,alt:[70,100],fs:8,amp:0.8,lift:0.1,bob:0,bl:5,bh:2,tail:3,neck:6,wl:12,body:'#9a9488',belly:'#d9d4c8',wing:'#7c776c',wing2:'#aaa597',head:'#2a2a2a',beak:'#d08a2a',tip:'#2a2a2a',vee:true},
  gull:{w:{summer:1.5,autumn:1,winter:0.5},fl:[1,3],v:62,alt:[44,80],fs:7,amp:0.7,lift:0.25,bob:1,bl:4,bh:2,tail:3,neck:0,wl:11,body:'#f2f2ee',belly:'#ffffff',wing:'#c3c9cf',wing2:'#e4e8ec',head:'#f2f2ee',beak:'#e8b23a',tip:'#2a2d33'},
  eagle:{w:{summer:0.6,autumn:0.6,winter:0.6},fl:[1,1],v:32,alt:[85,115],fs:1.3,amp:0.18,lift:0.42,bob:0,bl:6,bh:2,tail:5,neck:0,wl:16,body:'#5a3c22',belly:'#7a5a38',wing:'#3c2815',wing2:'#6a4a2c',head:'#d8ccb0',beak:'#e8b23a',tip:'#2a1a0c'},
  bullfinch:{w:{summer:0,autumn:0,winter:2.5},fl:[3,5],v:88,alt:[26,50],fs:26,amp:0.8,lift:0,bob:3,bl:3,bh:1,tail:3,neck:0,wl:5,body:'#7d8590',belly:'#d0453a',wing:'#2a2d33',wing2:'#3c4048',head:'#1a1c20',beak:'#2a2a2a'}
};
const BIRD_IDS=Object.keys(BIRDS),birds=[];
let birdT=rnd(5,12);
function spawnBirds(force){
  if(!G)return;
  let id=force&&BIRDS[force]?force:null;
  if(!id){
    const ws=BIRD_IDS.map(k=>BIRDS[k].w[G.season]||0),tot=ws.reduce((a,b)=>a+b,0);
    if(tot<=0)return;
    let r=Math.random()*tot;id=BIRD_IDS[0];
    for(let i=0;i<ws.length;i++){r-=ws[i];if(r<=0){id=BIRD_IDS[i];break;}}
  }
  const sp=BIRDS[id],R=viewR(),vx0=R.x0,vy0=R.y0,vx1=R.x1,vy1=R.y1;
  let n=Math.round(rnd(sp.fl[0],sp.fl[1]));
  if(id==='crow'&&G.season==='autumn')n+=Math.round(rnd(0,2));   /* осенью вороньи стаи больше */
  /* направление: чаще вдоль экрана, реже сверху вниз; траектория всегда пересекает видимую область */
  const horiz=Math.random()<0.75,sgn=Math.random()<0.5?1:-1,ang=rnd(-0.35,0.35);
  let ux,uy,sx,sy;
  if(horiz){ux=sgn*Math.cos(ang);uy=Math.sin(ang);sx=sgn>0?vx0-70:vx1+70;sy=rnd(vy0+(vy1-vy0)*0.15,vy0+(vy1-vy0)*0.85)-uy*(vx1-vx0)*0.5;}
  else{ux=Math.sin(ang);uy=sgn*Math.cos(ang);sy=sgn>0?vy0-70:vy1+70;sx=rnd(vx0+(vx1-vx0)*0.15,vx0+(vx1-vx0)*0.85)-ux*(vy1-vy0)*0.5;}
  const alt=rnd(sp.alt[0],sp.alt[1]),px=-uy,py=ux;   /* px,py: перпендикуляр к курсу */
  for(let i=0;i<n;i++){
    let ox,oy;
    if(sp.vee){const rank=Math.ceil(i/2),side=i%2?1:-1;ox=-ux*rank*13+px*side*rank*9;oy=-uy*rank*13+py*side*rank*9;}   /* гуси летят клином */
    else{const a=rnd(-1,1)*(id==='sparrow'||id==='bullfinch'?26:38),bk=rnd(0,id==='crow'?50:30);ox=-ux*bk+px*a;oy=-uy*bk+py*a;}
    const v=sp.v*(sp.vee?1:rnd(0.95,1.05));
    birds.push({id:id,sp:sp,x:sx+ox,y:sy+oy,vx:ux*v,vy:uy*v,dir:ux>=0?1:-1,alt:alt+(sp.vee?0:rnd(-8,8)),ph:rnd(0,6.28),fs:sp.fs*rnd(0.9,1.1),bob:rnd(0,6.28),age:0});
  }
}
function updateBirds(dt){
  if(!G||!dt)return;
  const R=viewR(),vx0=R.x0-140,vx1=R.x1+140,vy0=R.y0-140,vy1=R.y1+140+120;
  for(let i=birds.length-1;i>=0;i--){
    const b=birds[i];b.age+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.ph+=b.fs*dt;b.bob+=dt*5;
    if(b.age>120||(b.age>3&&(b.x<vx0||b.x>vx1||b.y<vy0||b.y>vy1)))birds.splice(i,1);
  }
  birdT-=dt;
  if(birdT<=0){
    birdT=rnd(14,40);
    if(running&&!G.over&&!G.cine&&nightAlpha(G.t)<0.15&&G.rain<0.3&&birds.length<14)spawnBirds();
  }
}
/* 0: на экране нет тайги, 1: часть, 2: весь экран в тайге */
/* доля экрана, занятая тайгой (0..1): для плавного звука ветра */
function taigaFrac(){return hasTaiga?satFrac(taigaSAT):0;}
function desertFrac(){return hasDesert?satFrac(biomeSAT[1]):0;}
function bioFrac(k){return k===3?taigaFrac():biomeSAT[k]?satFrac(biomeSAT[k]):0;}
function swampFrac(){return biomeSAT[2]?satFrac(biomeSAT[2]):0;}
function satFrac(t){
  if(!t)return 0;
  const R=viewR(),c0=clamp(Math.floor(R.x0/S),0,COLS-1),c1=clamp(Math.floor(R.x1/S),0,COLS-1),r0=clamp(Math.floor(R.y0/S),0,ROWS-1),r1=clamp(Math.floor(R.y1/S),0,ROWS-1);
  const n=t[r1+1][c1+1]-t[r0][c1+1]-t[r1+1][c0]+t[r0][c0];
  return n/((c1-c0+1)*(r1-r0+1));
}
