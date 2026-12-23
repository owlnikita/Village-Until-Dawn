/* ---------- Командир монстров (ИИ) ----------
   Каждую ночь командир: 1) оценивает деревню (aiScan: где слабая оборона и ценные постройки),
   2) выбирает тактику (AI_PLANS) с учётом обороны и прошлой ночи, 3) раскладывает бюджет ночи (G.quota)
   на волны: тип, направление, время, цель, 4) подстраивает силу ударов (pressure) под результат прошлой ночи.
   Новая тактика: запись в AI_PLANS и вес в aiPlan(). Новая цель для монстров: запись в AI_GOAL.
   Выключатель: админ-панель, «Командир монстров (ИИ)»; при выключении работает прежний случайный спавн. */
const AI_SIDES=['востока','юго-востока','юга','юго-запада','запада','северо-запада','севера','северо-востока'];
const AI_GOAL={econ:['farm','market','wood','stone'],defense:['tower','ballista','frost','barracks','roost'],brain:['academy','barracks'],bell:['bell']};
/* спец: [доля бюджета, тип, сектор ('m' слабый, 'f' фланг), момент ночи 0..1, цель] */
const AI_PLANS={
  swarm:{name:'Лавина',spec:[[.35,'rot','m',0],[.30,'gnaw','m',.25],[.20,'shade','m',.5],[.15,'rot','f',.7]]},
  flank:{name:'Обход с фланга',spec:[[.25,'rot','m',0],[.30,'gnaw','f',.3],[.20,'skel','f',.45],[.25,'shade','f',.6]]},
  siege:{name:'Осада башен',spec:[[.30,'shade','m',.1,'defense'],[.25,'slime','m',.3,'defense'],[.25,'rot','m',.4],[.20,'para','f',.5]]},
  raid:{name:'Набег на хозяйство',spec:[[.45,'gnaw','m',.1,'econ'],[.30,'rot','m',.3],[.25,'skel','f',.5,'econ']]},
  air:{name:'Налёт с неба',spec:[[.30,'bat','m',0],[.30,'garg','m',.3,'defense'],[.20,'bat','f',.5,'econ'],[.20,'rot','f',.6]]},
  phalanx:{name:'Стена щитов',spec:[[.40,'shield','m',.05],[.30,'shade','m',.12,'defense'],[.15,'gnaw','f',.4],[.15,'rot','m',.6]]},
  grave:{name:'Поднятые мертвецы',spec:[[.25,'necro','m',.1],[.30,'skel','m',.2],[.20,'skel','f',.45],[.25,'rot','m',.55]]},
  sabo:{name:'Диверсия',spec:[[.30,'para','m',0],[.30,'slime','f',.2,'brain'],[.40,'rot','m',.4]]}
};
function aiActive(){return !!(ADM.ai&&G.ai&&G.ai.plan&&G.ai.plan.day===G.day);}
function aiSector(x,y){const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;let a=Math.atan2(y-by,x-bx);if(a<0)a+=Math.PI*2;return Math.round(a/(Math.PI/4))%8;}
/* разведка: по 8 секторам считаем ценность построек и силу обороны */
function aiScan(){
  const sec=[];for(let k=0;k<8;k++)sec.push({k:k,def:0,val:0});
  const V={tower:3,barracks:3,academy:4,market:3,farm:2,wood:2,stone:2,house:2,wall:0.3,trap:0.1,statue:0.2,ballista:3,frost:3,roost:3};
  const sc={aa:0,towers:0,archers:0,econ:0,academy:false,sec:sec};
  G.buildings.forEach(b=>{
    if(b.type==='bell')return;
    const k=aiSector(ex(b),bcy(b));
    sec[k].val+=(V[b.type]===undefined?1:V[b.type]);
    if(isTw(b)){
      sc.towers++;
      if(G.villagers.some(v=>v.job===b.id&&v.state==='tower')){sc.archers++;const d=3+b.lvl;sc.aa+=b.type==='ballista'?2:0.6;sec[k].def+=d;sec[(k+1)%8].def+=d*0.5;sec[(k+7)%8].def+=d*0.5;}
    }else if(b.type==='frost'){sec[k].def+=2.5+b.lvl;sc.aa+=0.6;}
    else if(b.type==='trap')sec[k].def+=0.5;
    else if(b.type==='wall')sec[k].def+=0.4;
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
function aiBuild(spec,budget,main,flank){
  const cost=g=>Math.ceil(g.n*mobCost(g.type));
  const gs=spec.map(s=>{
    const t=aiAvail(s[1]);let n=Math.max(1,Math.round(s[0]*budget/mobCost(t)));
    if(t==='skel')n=clamp(Math.round(s[0]*budget*2),2,6);
    return {type:t,n:n,sec:s[2]==='f'?flank:main,at:s[3],goal:s[4]||''};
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
function aiPlan(budget){
  const sc=aiScan(),d=G.day,last=G.ai.plan?G.ai.plan.id:'';
  const ord=sc.sec.map(s=>({k:s.k,w:(s.val+0.5)/(s.def+1)*rnd(0.85,1.15)})).sort((a,b)=>b.w-a.w);
  const main=ord[0].k;let flank=ord[1].k;
  for(let i=1;i<ord.length;i++){const dd=Math.abs(ord[i].k-main);if(Math.min(dd,8-dd)>=2){flank=ord[i].k;break;}}
  const w={swarm:3,flank:2};
  if(d>=2&&sc.econ>=2)w.raid=1+sc.econ*0.4;
  if(d>=3&&sc.archers>0)w.siege=1+sc.archers*1.2;
  if(d>=5&&(sc.towers>0||sc.academy))w.sabo=2;
  if(d>=4)w.air=(d<7?0.8:1.6)+(sc.aa<d*0.4?0.8:0);
  if(d>=6&&sc.archers>0)w.phalanx=(d<9?0.5:1)*(1+Math.min(6,sc.archers)*0.5);
  if(d>=8)w.grave=2;
  if(w[last])w[last]*=0.3;   /* не повторяемся две ночи подряд */
  let tot=0,id='swarm';Object.keys(w).forEach(k=>{tot+=w[k];});
  let r=Math.random()*tot;
  for(const k in w){r-=w[k];if(r<=0){id=k;break;}}
  const pl=AI_PLANS[id];
  return {id:id,name:pl.name,day:G.day,main:main,flank:flank,i:0,groups:aiBuild(pl.spec,budget,main,flank)};
}
function aiStartNight(w0,w1){
  const A=G.ai;if(!A)return;
  if(!ADM.ai||G.quota<=0){A.plan=null;return;}
  G.quota=Math.max(1,Math.round(G.quota*A.pressure*aiEase()));
  const p=aiPlan(G.quota);p.w0=w0;p.w1=w1;A.plan=p;
  toast((G.demon&&G.t<DUSK?'День ':'Ночь ')+G.day+': '+(G.demon?'командир людей':'командир тьмы')+' выбрал «'+p.name+'». Удар с '+AI_SIDES[p.main]+'!','bad',4600);
}
/* точка выхода в тумане на заданном направлении (как кольцо в spawnMob, но с выбором стороны) */
function aiPoint(k){
  const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;let far=0;
  G.buildings.forEach(b=>{far=Math.max(far,dist(bx,by,ex(b),bcy(b)));});
  const R0=Math.max(270,far+150),a=k*Math.PI/4+rnd(-0.22,0.22);let x=bx,y=by;
  for(let i=0;i<40;i++){
    const R=R0+i*12;
    x=clamp(bx+Math.cos(a)*R,-10,W+10);y=clamp(by+Math.sin(a)*R,-10,H+12);
    if(inFog(x,y))break;
  }
  return {x:x,y:y};
}
function aiSeason(t){
  const sp=SEASONS[G.season].spawn||{};
  if(t==='rot'||t==='gnaw'){for(const k in sp)if(Math.random()<sp[k])return k;}
  return t;
}
function aiRelease(g){
  const pt=aiPoint(g.sec);
  for(let i=0;i<g.n;i++){const m=spawnMob(aiSeason(g.type),pt);if(g.goal)m.goal=g.goal;}
  G.spawned+=Math.ceil(g.n*mobCost(g.type));
}
function aiSpawn(){
  const pl=G.ai.plan,gs=pl.groups,w0=pl.w0===undefined?NSTART:pl.w0,w1=pl.w1===undefined?NSPAWN_END:pl.w1,f=clamp((G.t-w0)/(w1-w0),0,1);
  while(pl.i<gs.length){
    const g=gs[pl.i];
    const early=G.mobs.filter(x=>!x.guard).length<=2&&f>=g.at*0.5;   /* волну добили: командир шлёт следующую раньше срока */
    if(f<g.at&&!early)break;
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
/* Первая неделя (дни 1–7): командир «присматривается». Удары мягче на любой сложности (множитель растёт с 0,6 до 0,85),
   а давление подстраивается каждую ночь по потерям: справляетесь хуже, значит менее агрессивен.
   Дальше адаптация раз в 7 дней: по средним потерям за неделю давление меняется и держится до следующего пересмотра. */
const AI_WEEK=7,AI_W1_MIN=0.5;
function aiEase(){const d=G.day;return d>AI_WEEK?1:0.6+0.25*(d-1)/(AI_WEEK-1);}
function aiDawn(){
  const A=G.ai;if(!A||!A.plan)return;
  const D=diffD(),day=A.plan.day,loss=A.lostB+A.lostV*0.5;
  A.hist.push({day:day,id:A.plan.id,loss:loss});if(A.hist.length>6)A.hist.shift();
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
