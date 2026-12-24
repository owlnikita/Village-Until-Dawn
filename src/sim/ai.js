/* ---------- Командир монстров (ИИ) ----------
   Каждую ночь командир: 1) оценивает деревню (aiScan: где слабая оборона и ценные постройки),
   2) выбирает тактику (AI_PLANS) с учётом обороны и прошлой ночи, 3) раскладывает бюджет ночи (G.quota)
   на волны: тип, направление, время, цель, 4) подстраивает силу ударов (pressure) под результат прошлой ночи.
   Новая тактика: запись в AI_PLANS и вес в aiPlan(). Память (aiMemory): недавние тактики и стороны почти не повторяются. Новая цель для монстров: запись в AI_GOAL.
   Выключатель: админ-панель, «Командир монстров (ИИ)»; при выключении работает прежний случайный спавн. */
const AI_SIDES=['востока','юго-востока','юга','юго-запада','запада','северо-запада','севера','северо-востока'];
const AI_GOAL={econ:['farm','market','wood','stone'],defense:['tower','ballista','frost','barracks','roost','kennel'],brain:['academy','barracks'],bell:['bell'],wall:['wall']};
/* спец: [доля бюджета, тип, сектор, момент ночи 0..1, цель]
   Сектор: 'm' — главный удар, 'f' — фланг, 'x' — обманная сторона (её и объявляют), число — сдвиг от главного (4 — с тыла). */
const AI_PLANS={
  swarm:{name:'Лавина',spec:[[.35,'rot','m',0],[.30,'gnaw','m',.25],[.20,'shade','m',.5],[.15,'rot','f',.7]]},
  flank:{name:'Обход с фланга',spec:[[.25,'rot','m',0],[.30,'gnaw','f',.3],[.20,'skel','f',.45],[.25,'shade','f',.6]]},
  siege:{name:'Осада башен',spec:[[.30,'shade','m',.1,'defense'],[.25,'slime','m',.3,'defense'],[.25,'rot','m',.4],[.20,'para','f',.5]]},
  raid:{name:'Набег на хозяйство',spec:[[.45,'gnaw','m',.1,'econ'],[.30,'rot','m',.3],[.25,'skel','f',.5,'econ']]},
  air:{name:'Налёт с неба',spec:[[.30,'bat','m',0],[.30,'garg','m',.3,'defense'],[.20,'bat','f',.5,'econ'],[.20,'rot','f',.6]]},
  phalanx:{name:'Стена щитов',spec:[[.40,'shield','m',.05],[.30,'shade','m',.12,'defense'],[.15,'gnaw','f',.4],[.15,'rot','m',.6]]},
  grave:{name:'Поднятые мертвецы',spec:[[.25,'necro','m',.1],[.30,'skel','m',.2],[.20,'skel','f',.45],[.25,'rot','m',.55]]},
  sabo:{name:'Диверсия',spec:[[.30,'para','m',0],[.30,'slime','f',.2,'brain'],[.40,'rot','m',.4]]},
  pincer:{name:'Клещи',hint:'сразу с двух сторон',spec:[[.30,'rot','m',.05],[.30,'gnaw','f',.05],[.20,'shade','m',.4],[.20,'shade','f',.4]]},
  ring:{name:'Кольцо',hint:'понемногу отовсюду',spec:[[.13,'rot',0,.05],[.13,'gnaw',4,.05],[.13,'rot',2,.25],[.13,'gnaw',6,.25],[.12,'rot',1,.45],[.12,'gnaw',5,.45],[.12,'shade',3,.65],[.12,'skel',7,.65]]},
  feint:{name:'Лавина',real:'Ложный удар',spec:[[.20,'rot','x',0],[.10,'gnaw','x',.1],[.30,'gnaw','m',.35,'econ'],[.25,'shade','m',.45,'defense'],[.15,'rot','m',.55]]},
  surf:{name:'Прибой',hint:'волна за волной',spec:[[.17,'rot','m',0],[.17,'gnaw','f',.18],[.17,'rot','m',.36],[.17,'shade','f',.54],[.16,'gnaw','m',.7],[.16,'rot','f',.85]]},
  hunt:{name:'Охота за людьми',spec:[[.40,'gnaw','m',.05],[.25,'bat','f',.2],[.20,'gnaw','f',.45],[.15,'rot','m',.6]]},
  rush:{name:'Рывок',hint:'все разом в начале ночи',spec:[[.50,'gnaw','m',0],[.30,'rot','m',.04],[.20,'gnaw','f',.08]]},
  late:{name:'Последний час',hint:'главные силы придут под утро',spec:[[.15,'gnaw','f',.05],[.15,'rot','m',.25],[.40,'rot','m',.66],[.30,'shade','m',.7,'defense']]},
  breach:{name:'Пролом',spec:[[.35,'slime','m',.05,'wall'],[.15,'golem','m',.15,'wall'],[.30,'gnaw','m',.35],[.20,'shade','m',.45]]}
};
/* чем командир может подменить отряд, чтобы одна и та же тактика не выглядела одинаково */
const AI_SWAP={rot:['gnaw','rot'],gnaw:['rot','bat','gnaw'],shade:['skel','shade'],skel:['shade','rot'],para:['slime','bat'],bat:['gnaw'],garg:['bat'],shield:['golem','shield'],slime:['para']};
function aiActive(){return !!(ADM.ai&&G.ai&&G.ai.plan&&G.ai.plan.day===G.day);}
function aiSector(x,y){const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;let a=Math.atan2(y-by,x-bx);if(a<0)a+=Math.PI*2;return Math.round(a/(Math.PI/4))%8;}
/* разведка: по 8 секторам считаем ценность построек и силу обороны */
function aiScan(){
  const sec=[];for(let k=0;k<8;k++)sec.push({k:k,def:0,val:0});
  const V={tower:3,barracks:3,academy:4,market:3,farm:2,wood:2,stone:2,house:2,wall:0.3,trap:0.1,statue:0.2,ballista:3,frost:3,roost:3,kennel:2};
  const sc={aa:0,walls:0,houses:0,towers:0,archers:0,econ:0,academy:false,sec:sec};
  G.buildings.forEach(b=>{
    if(b.type==='bell')return;
    const k=aiSector(ex(b),bcy(b));
    sec[k].val+=(V[b.type]===undefined?1:V[b.type]);
    if(isTw(b)){
      sc.towers++;
      if(G.villagers.some(v=>v.job===b.id&&v.state==='tower')){sc.archers++;const d=3+b.lvl;sc.aa+=b.type==='ballista'?2:0.6;sec[k].def+=d;sec[(k+1)%8].def+=d*0.5;sec[(k+7)%8].def+=d*0.5;}
    }else if(b.type==='frost'){sec[k].def+=2.5+b.lvl;sc.aa+=0.6;}
    else if(b.type==='trap'){sec[k].def+=0.5;sc.walls++;}
    else if(b.type==='wall'){sec[k].def+=0.4;sc.walls++;}
    else if(b.type==='house')sc.houses++;
    else if(b.type==='farm'||b.type==='market')sc.econ++;
    else if(b.type==='academy')sc.academy=true;
  });
  G.heroes.forEach(h=>{const hb=getB(h.home);if(hb)sec[aiSector(ex(hb),bcy(hb))].def+=3;if(HERO[h.kind].air||HERO[h.kind].ranged)sc.aa++;});
  return sc;
}
/* какие монстры уже доступны по дню; недоступные заменяются ближайшим доступным */
function aiAvail(t){
  const d=G.day,ok={rot:1,gnaw:d>=2,shade:d>=3,skel:d>=3,slime:d>=4,para:d>=5,golem:1,bat:d>=3,shield:d>=6,garg:d>=7,necro:d>=8};
  const fb={shade:'gnaw',gnaw:'rot',skel:'rot',slime:'shade',para:'slime',bat:'gnaw',garg:'bat',shield:'rot',necro:'shade'};
  let k=0;while(!ok[t]&&k++<6)t=fb[t]||'rot';
  return t;
}
function aiBuild(spec,budget,main,flank,fake){
  const cost=g=>Math.ceil(g.n*mobCost(g.type));
  /* случайность в составе: доли ±35%, время ±0,07, иногда другой отряд той же роли */
  spec=spec.map(s=>{s=s.slice();s[0]*=rnd(.65,1.35);s[3]=clamp(s[3]+(s[3]>0?rnd(-.07,.07):0),0,.92);
    const sw=AI_SWAP[s[1]];if(sw&&Math.random()<.22)s[1]=sw[Math.floor(Math.random()*sw.length)];return s;});
  const tw=spec.reduce((a,s)=>a+s[0],0);spec.forEach(s=>{s[0]/=tw;});
  const side=q=>q==='f'?flank:q==='x'?fake:typeof q==='number'?(main+q)%8:main;
  const gs=spec.map(s=>{
    const t=aiAvail(s[1]);let n=Math.max(1,Math.round(s[0]*budget/mobCost(t)));
    if(t==='skel')n=clamp(Math.round(s[0]*budget*2),2,6);
    return {type:t,n:n,sec:side(s[2]),at:s[3],goal:s[4]||''};
  });
  let tot=gs.reduce((a,g)=>a+cost(g),0);
  while(tot>budget&&gs.length>1){   /* бюджет мал: сначала урезаем волны, потом выбрасываем последнюю */
    let cut=false;
    for(let i=gs.length-1;i>=0&&tot>budget;i--){const g=gs[i];if(g.type!=='skel'&&g.n>1){g.n--;tot-=mobCost(g.type);cut=true;}}
    if(!cut){tot-=cost(gs.pop());}
  }
  const lim={necro:3,garg:6,shield:12};   /* тяжёлых не больше стольких за волну, излишек идёт гнильцами */
  gs.forEach(g=>{const m=lim[g.type];if(m&&g.n>m){tot-=(g.n-m)*mobCost(g.type);g.n=m;}});
  if(!gs.some(g=>mobCost(g.type)===1)&&tot<budget)gs.push({type:'rot',n:0,sec:main,at:.5,goal:''});
  for(let i=0;tot<budget&&i<900;i++){const g=gs[i%gs.length];if(mobCost(g.type)===1){g.n++;tot++;}}
  const cap=diffD().slime;   /* лимит взрывных слаймов в волне: излишек идёт гнильцами с небольшой задержкой */
  for(let i=gs.length-1;i>=0;i--){const g=gs[i];if(g.type==='slime'&&g.n>cap){const extra=g.n-cap;g.n=cap;gs.push({type:'rot',n:extra,sec:g.sec,at:Math.min(0.9,g.at+0.05),goal:''});}}
  gs.sort((a,b)=>a.at-b.at);
  return gs;
}
/* случайный выбор с весами: {ключ: вес} */
function aiPick(w){let tot=0;for(const k in w)tot+=w[k];let r=Math.random()*tot,id='';for(const k in w){id=k;r-=w[k];if(r<=0)break;}return id;}
/* память командира: недавние тактики и стороны теряют вес, удачные возвращаются чаще, провальные реже */
function aiMemory(w,ws){
  const h=G.ai.hist||[],n=h.length,F=[.05,.3,.6],Q=[.25,.55];
  for(let i=0;i<3&&i<n;i++){const p=h[n-1-i];if(w[p.id])w[p.id]*=F[i];if(i<2&&p.sec!==undefined&&ws[p.sec])ws[p.sec]*=Q[i];}
  const st={};h.forEach(p=>{const q=st[p.id]||(st[p.id]={n:0,l:0});q.n++;q.l+=p.loss;});
  for(const k in st)if(w[k])w[k]*=st[k].l/st[k].n>=2?1.6:st[k].l===0?.7:1;
}
function aiPlan(budget){
  const sc=aiScan(),d=G.day,w={swarm:2,flank:1.8};   /* опасные тактики приходят по одной, чтобы деревня успела встать на ноги */
  if(d>=2){w.surf=1.5;if(sc.econ>=2)w.raid=1+sc.econ*0.35;}
  if(d>=3){w.pincer=d<6?1:1.6;w.ring=d<5?.6:1.4;if(sc.archers>0)w.siege=1+Math.min(3,sc.archers*.8);}
  if(d>=5){w.hunt=1+Math.min(1,sc.houses*.12);w.rush=1.2;w.late=1.2;}
  if(d>=4){w.feint=1.6;w.air=(d<7?0.8:1.6)*(sc.aa<d*0.4?1.7:sc.aa>d?.6:1);if(sc.walls>=6)w.breach=1.2+Math.min(1.8,sc.walls*.05);}
  if(d>=5&&(sc.towers>0||sc.academy))w.sabo=1.8;
  if(d>=6&&sc.archers>0)w.phalanx=(d<9?0.5:1)*(1+Math.min(3,sc.archers*.4+G.heroes.length*.2));
  if(d>=8)w.grave=1.8;
  const ws={};sc.sec.forEach(s=>{ws[s.k]=Math.pow((s.val+0.5)/(s.def+1)*rnd(0.8,1.2),1.25);});
  aiMemory(w,ws);
  const id=aiPick(w),pl=AI_PLANS[id],main=+aiPick(ws);
  /* фланг и обманная сторона: не ближе двух секторов к главной */
  const far=o=>{const q={};for(const k in ws){const a=Math.abs(k-main);if(Math.min(a,8-a)>=2&&+k!==o)q[k]=ws[k]+.05;}return +aiPick(q);};
  const flank=far(-1),fake=far(flank);
  return {id:id,name:pl.name,day:d,main:main,flank:flank,say:id==='feint'?fake:main,i:0,groups:aiBuild(pl.spec,budget,main,flank,fake)};
}
function aiStartNight(w0,w1){
  const A=G.ai;if(!A)return;
  if(!ADM.ai||G.quota<=0){A.plan=null;return;}
  G.quota=Math.max(1,Math.round(G.quota*A.pressure*aiEase()));
  const p=aiPlan(G.quota);p.w0=w0;p.w1=w1;A.plan=p;
  if(omen('duel')){const hp=MOBS.brute.hp;p.name='Поединок';p.id='swarm';p.groups=[{type:'rot',n:Math.max(2,Math.round(G.quota*.5)),sec:p.main,at:0,goal:''},{type:'brute',n:1,sec:p.main,at:.12,goal:'',champ:Math.max(1,G.quota/.3*22*.55/hp)}];}
  const hint=AI_PLANS[p.id].hint;
  toast((G.demon&&G.t<DUSK?'День ':'Ночь ')+G.day+': '+(G.demon?'командир людей':'командир тьмы')+' выбрал «'+p.name+'». '+(p.id==='ring'?'Удар '+hint+'!':'Удар с '+AI_SIDES[p.say]+(hint?', '+hint:'')+'!'),'bad',4600);
}
/* точка выхода в тумане на заданном направлении (как кольцо в spawnMob, но с выбором стороны) */
function aiPoint(k,n0){
  n0=n0||0;
  const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;let far=0;
  G.buildings.forEach(b=>{far=Math.max(far,dist(bx,by,ex(b),bcy(b)));});
  const R0=Math.max(270,far+150),a=k*Math.PI/4+rnd(-0.22,0.22);let x=bx,y=by;
  for(let i=0;i<40;i++){
    const R=R0+i*12;
    x=clamp(bx+Math.cos(a)*R,-10,W+10);y=clamp(by+Math.sin(a)*R,-10,H+12);
    if(inFog(x,y))break;
  }
  if(n0<7&&!inFog(x,y))return aiPoint(k+(n0%2?-1:1)*(n0+1),n0+1);   /* деревня у края карты: с этой стороны тьме взяться неоткуда */
  return {x:x,y:y};
}
function aiSeason(t,pt){
  const sp=SEASONS[G.season].spawn||{};
  if(t==='rot'||t==='gnaw'){for(const k in sp)if(!(k==='golem'&&G.day<3)&&Math.random()<sp[k])return k;}
  return locSwap(t,pt);
}
function aiRelease(g){
  const pt=aiPoint(g.sec);
  sagaRelease(g,pt);
  G.spawned+=Math.ceil(g.n*mobCost(g.type));
}
function aiSpawn(){
  const pl=G.ai.plan,gs=pl.groups,w0=pl.w0===undefined?NSTART:pl.w0,w1=pl.w1===undefined?NSPAWN_END:pl.w1,f=clamp((G.t-w0)/(w1-w0),0,1);
  while(pl.i<gs.length){
    const g=gs[pl.i];
    const early=G.mobs.filter(x=>!x.guard).length<=2&&f>=g.at*0.5;   /* волну добили: командир шлёт следующую раньше срока */
    if(f<g.at&&!early)break;
    if(early&&f<g.at&&!pl.turn&&pl.id!=='ring'&&G.day>=3&&Math.random()<.35){   /* волну отбили слишком легко: остальные силы идут с другой стороны */
      pl.turn=1;const o=g.sec,q=(o+(Math.random()<.5?2:6)+Math.floor(Math.random()*2))%8;
      for(let j=pl.i;j<gs.length;j++)if(gs[j].sec===o)gs[j].sec=q;
      toast('Командир меняет план: отряды идут с '+AI_SIDES[q]+'!','bad',3800);
    }else if(pl.id==='feint'&&!pl.told&&g.sec===pl.main){pl.told=1;pl.name=AI_PLANS.feint.real;toast('Это был обман! Главный удар с '+AI_SIDES[pl.main]+'!','bad',4200);}
    aiRelease(g);pl.i++;
  }
}
/* цель монстра по приказу: ближайшее здание нужного вида, иначе обычное поведение */
function aiGoalB(m,goal){
  const ty=AI_GOAL[goal];if(!ty)return null;
  let best=null,bd=1e9;
  G.buildings.forEach(b=>{if(ty.indexOf(b.type)<0)return;const d=rectDist(b,m.x,m.y);if(d<bd){bd=d;best=b;}});
  return best;
}
/* Первая неделя (дни 1–7): командир «присматривается». Удары мягче на любой сложности (множитель растёт с 0,52 до 0,82),
   а давление подстраивается каждую ночь по потерям: справляетесь хуже, значит менее агрессивен.
   Дальше адаптация раз в 7 дней: по средним потерям за неделю давление меняется и держится до следующего пересмотра. */
const AI_WEEK=7,AI_W1_MIN=0.5;
function aiEase(){const d=G.day;return d>AI_WEEK?1:0.52+0.3*(d-1)/(AI_WEEK-1);}
function aiDawn(){
  const A=G.ai;if(!A||!A.plan)return;
  const D=diffD(),day=A.plan.day,loss=A.lostB+A.lostV*0.5;
  A.hist.push({day:day,id:A.plan.id,sec:A.plan.main,loss:loss});if(A.hist.length>8)A.hist.shift();
  if(!A.wk)A.wk=[];A.wk.push(loss);
  if(day<=AI_WEEK){   /* первая неделя: мягкая подстройка каждую ночь */
    if(loss<0.5)A.pressure=Math.min(Math.min(1,D.pMax),A.pressure*1.06);
    else if(loss>=1.5)A.pressure=Math.max(AI_W1_MIN,A.pressure*(loss>=3?0.85:0.93));
  }
  if(day%AI_WEEK===0){   /* раз в 7 дней: пересмотр по итогам недели */
    const avg=A.wk.reduce((s,x)=>s+x,0)/A.wk.length;
    let k=avg<0.5?1.15:avg<1.5?1.05:avg>=3?0.8:0.92;
    A.pressure=clamp(A.pressure*k,D.pMin,D.pMax);A.wk=[];
  }
  A.lostB=0;A.lostV=0;
}
