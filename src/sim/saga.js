/* ====================== ЛЕТОПИСЬ: ЧТО ДЕРЖИТ ИНТЕРЕС ======================
   Отряды с капитаном вместо толпы, знамения (особые ночи), боссы с приёмами, дары рассвета (выбор 1 из 3),
   поручения жителей и цель: победить Повелителя ночи на 30-й день. Новый дар: запись в BOONS; знамение: запись в OMENS. */
const boon=k=>(G&&G.boons&&G.boons[k])|0;
const BOONS={
  keen:{n:'Зоркие стрелки',i:'b:tower',max:3,d:'Башни и баллисты бьют на 8% дальше'},
  sharp:{n:'Калёные наконечники',i:'b:ballista',max:4,d:'Урон башен и баллист +15%'},
  chain:{n:'Цепная молния',i:'u:rapid',max:2,d:'Каждый четвёртый выстрел башни перескакивает на соседних врагов',ok:()=>hasB('tower')},
  cold:{n:'Дыхание зимы',i:'b:frost',max:2,d:'Ледяные шпили ранят на 40% сильнее',ok:()=>hasB('frost')},
  thorn:{n:'Ядовитые шипы',i:'b:trap',max:2,d:'Шипы ранят на 50% сильнее и тупятся вдвое медленнее',ok:()=>hasB('trap')},
  hero:{n:'Закалка героев',i:'b:barracks',max:3,d:'Герои и ручные волки бьют на 25% сильнее и крепче на столько же',ok:()=>G.heroes.length>0},
  sky:{n:'Гнев неба',i:'u:fire',max:3,d:'Ваше касание ранит врагов вдвое сильнее и задевает соседних'},
  bell:{n:'Поющий колокол',i:'b:bell',max:2,d:'Каждые 6 с звон колокола ранит и замедляет врагов рядом с ним'},
  mason:{n:'Дух камня',i:'u:armor',max:3,d:'Постройки сами понемногу чинятся, даже ночью'},
  hands:{n:'Крепкие руки',i:'b:wood',max:3,d:'Дерева и камня добывают на 20% больше'},
  larder:{n:'Полные закрома',i:'b:farm',max:2,d:'Еды на 25% больше',ok:()=>!G.demon},
  trade:{n:'Звонкая монета',i:'b:market',max:3,d:'Рынки приносят на 30% больше монет'},
  folk:{n:'Дружная деревня',i:'b:house',max:3,d:'+3 места у колокола, жители приходят быстрее'},
  swift:{n:'Быстрые ноги',i:'u:tools',max:2,d:'Жители ходят на 25% быстрее'},
  bounty:{n:'Охотники за головами',i:'b:statue',max:1,d:'За капитанов втрое больше монет'},
  phoenix:{n:'Перо феникса',i:'w:day',max:1,rare:1,d:'Один раз спасёт колокол от гибели и отбросит врагов'},
  greed:{n:'Сделка с тьмой',i:'w:night',max:2,risk:1,d:'Монет с врагов вдвое больше, но их самих на 15% больше'},
  blood:{n:'Клятва крови',i:'u:elixir',max:2,risk:1,d:'Весь ваш урон +30%, но постройки получают на 15% больше урона'}
};
function hasB(t){return G.buildings.some(b=>b.type===t);}
/* ---------- множители ---------- */
function sagaMod(k){
  if(!G||!G.boons)return 1;const o=G.omen&&G.omen.day===G.day?G.omen.id:'';
  switch(k){
    case 'towerRange':return (1+.08*boon('keen'))*(o==='fog'&&!isDayFree()?.82:1);
    case 'woodProd':case 'stoneProd':return (1+.2*boon('hands'))*workMul(.5);
    case 'foodProd':return (1+.25*boon('larder'))*workMul(.6);
    case 'coinProd':return (1+.3*boon('trade'))*workMul(.5);
    case 'arrival':return sickNow()||G.quar===G.day?0:(G.plague?.4:1)+.25*boon('folk');
    case 'villSpeed':return (1+.25*boon('swift'))*(sickNow()?.8:1);
    case 'mobSpeed':return o==='fog'?.78:1;
    case 'mobHp':return o==='blood'?1.6:1;
  }
  return 1;
}
function isDayFree(){return !G.demon&&G.t<NSTART;}   /* знамения действуют, пока враги наступают */
function heroMul(){return 1+.25*boon('hero');}
function bloodMul(){return 1+.3*boon('blood');}
function tapDmg(){return 8*(1+.05*(G.day-1))*(1+boon('sky'));}
/* ---------- знамения ---------- */
const OMENS={
  blood:{n:'Кровавая луна',d:'Врагов вдвое меньше, но каждый намного крепче. Монет вдвое больше.',q:.5,from:5,w:2},
  fog:{n:'Густой туман',d:'Стрелки бьют ближе, зато враги идут медленнее.',q:1,from:4,w:1.5},
  stars:{n:'Звездопад',d:'Ночью падают звёзды. Коснитесь звезды, пока она не погасла.',q:1,from:4,w:2},
  gold:{n:'Золотая добыча',d:'Вокруг деревни пробежит золотой шипогрыз. Поймайте его, пока не удрал!',q:.85,from:4,w:2},
  undead:{n:'Беспокойные могилы',d:'Часть убитых врагов поднимется скелетами.',q:.8,from:7,w:1.5},
  calm:{n:'Тихая ночь',d:'Враги копят силы: сегодня нападения не будет, но завтра их придёт больше.',q:0,from:8,w:1},
  duel:{n:'Поединок',d:'Придёт только чемпион с парой слуг. Бейте его, когда он замахивается!',q:.3,from:6,w:2,ai:1}
};
function omen(id){return !!(G.omen&&G.omen.id===id&&G.omen.day===G.day);}
function sagaQuota(){const o=G.omen&&G.omen.day===G.day?OMENS[G.omen.id].q:1;return o*(G.calmDay===G.day-1?1.25:1)*(1+.15*boon('greed'))*((turOn()||{}).q||1)*citQuota()*(colOn()?.8:1)*(isBossDay(G.day)?.8:1);}
function isBossDay(d){return d%5===0;}
function omenRoll(){
  const d=G.day,h=G.omenH||(G.omenH=[]);G.omen=null;
  if(d<4||isBossDay(d)||G.transformDay===d||G.boostDay===d||ADM.peace||G.calmDay===d-1||(h.length&&h[h.length-1].day===d-1&&Math.random()<.6)||Math.random()<.3)return;
  const w={};for(const k in OMENS){const o=OMENS[k];if(d<o.from||(o.ai&&!ADM.ai))continue;const last=h.map(x=>x.id).lastIndexOf(k);w[k]=o.w*(last<0?1.5:last>=h.length-2?.05:.7);}
  const id=aiPick(w);if(!id)return;G.omen={id:id,day:d};h.push(G.omen);if(h.length>6)h.shift();if(id==='calm')G.calmDay=d;
}
/* ---------- отряды: вместо толпы несколько крепких бойцов ---------- */
const SQ_OK={rot:1,gnaw:1,shade:1,bat:1,shield:1,golem:1,garg:1},CAPS={
  horn:{n:'Трубач',d:'ведёт отряд быстрее',c:[1,.82,.35]},banner:{n:'Знаменосец',d:'прикрывает отряд',c:[.45,.70,1]},
  shaman:{n:'Шаман',d:'лечит отряд',c:[.45,1,.55]},fury:{n:'Берсерк',d:'злит отряд',c:[1,.35,.28]}};
function squadK(d){return d<5?1:Math.min(4,1.4+.13*(d-5));}
function sagaRelease(g,pt){
  const k=SQ_OK[g.type]?squadK(G.day):1,n=Math.max(1,Math.round(g.n/k)),r=g.n/n,id=++G.uid,ms=[],late=1+.045*Math.max(0,Math.min(30,G.day-14));   /* поздняя игра: растёт сила бойцов, а не их число */
  for(let i=0;i<n;i++){const m=spawnMob(aiSeason(g.type,pt),pt);if(g.goal)m.goal=g.goal;if(r>1.05&&!m.def.oneshot){m.hp=m.maxHp=Math.round(m.maxHp*Math.pow(r,.95));m.dm*=Math.pow(r,.85);m.cm=r;m.big=1+Math.min(.3,(r-1)*.11);}if(late>1&&!m.def.oneshot){m.hp=m.maxHp=Math.round(m.maxHp*late);m.dm*=1+(late-1)*.6;}ms.push(m);}
  if(g.champ){const m=ms[0];m.hp=m.maxHp=Math.round(m.maxHp*g.champ);m.nm=G.demon?'Поединщик':'Чемпион тьмы';m.bk=['slam'];m.cm=2.2;return;}
  const pl=G.ai.plan,lim=G.day<3?0:G.day<7?1:G.day<15?2:3;
  if(ms.length>=3&&(pl.caps|0)<lim&&SQ_OK[g.type]&&ms[0].type!=='golem'){
    pl.caps=(pl.caps|0)+1;const c=ms[0],tr=aiPick({horn:1,banner:G.day>5?1:.4,shaman:G.day>4?1:.3,fury:1});
    ms.forEach(m=>{m.sq=id;if(tr==='fury')m.dm*=1.35;});c.cap=tr;c.hp=c.maxHp=Math.round(c.maxHp*2.3);c.big=(c.big||1)*1.28;
    if(!G.seen.cap){G.seen.cap=true;toast('Отряд ведёт капитан, он светится. Убейте его первым, и остальные дрогнут!','warn',5600);}
  }
}
let SQ={},sagaT=0;
function sagaScan(){SQ={};G.mobs.forEach(m=>{if(m.cap&&!m.dead)SQ[m.sq]=m;});}
function capOf(m){const c=m.sq&&SQ[m.sq];return c&&!c.dead?c:null;}
function sagaSp(m){if(m.gold)return 1;let k=m.cap?.92:1;const c=capOf(m);if(c&&c.cap==='horn')k*=1.35;return k;}
/* сколько урона дойдёт до врага */
function sagaHit(m,d){if(m.fear>0)d*=1.5;const c=capOf(m);if(c&&c!==m&&c.cap==='banner')d*=.65;if(m.cast>0)d*=1.25;return d*bloodMul();}
function sagaKill(m,reward){
  if(m.def.col)colKill(m);locKill(m);
  if(G.dark){darkKill(m);return;}
  if(m.cap){
    delete SQ[m.sq];let n=0;G.mobs.forEach(o=>{if(o!==m&&!o.dead&&o.sq===m.sq){n++;o.fear=4.5;o.sq=0;if(m.cap==='fury')o.dm/=1.35;}});
    if(n)popText(m.x,m.y-46,'Отряд дрогнул!','#ffe08a',flyH(m));if(reward){taskEv('cap');if(running)AUD.play('coins');}
  }
  if(m.bk&&!m.champ&&m.boss&&reward){G.boonNext=1;toast(m.nm+' повержен! На рассвете вас ждёт особый дар.','good',5200);if(m.fin){G.won=1;}}
  if(m.drag&&reward){const c=60+15*G.day;G.res.coin+=c;G.boonNext=1;toast(m.nm+' повержен! Его сокровища ваши: +'+c+' монет. На рассвете вас ждёт дар.','good',5600);}
  if(m.gold&&reward){const c=60+12*G.day;G.res.coin+=c;toast('Золотая добыча поймана: +'+c+' монет!','good',3800);}
  if(reward&&omen('undead')&&!m.by&&!m.def.oneshot&&!m.def.boss&&!m.def.air&&Math.random()<.35){const s=spawnMob('skel',m);s.by=-1;dust(m.x,m.y,'#7cf0a0',8);}
  if(reward)taskEv('kill');
}
function sagaCoin(m){return Math.round(m.def.coin*(m.cm||1)*(m.cap?(boon('bounty')?6:2):1)*(1+boon('greed'))*(omen('blood')?2:1)*((turOn()||{}).loot||1));}
/* ---------- боссы ---------- */
const BOSSES=[
  {t:'brute',n:'Гнилобрюх',h:'Сэр Молот',a:['slam']},
  {t:'wyv',n:'Пепельная виверна',h:'Небесный грифон',a:['swarm']},
  {t:'brute',n:'Матка роя',h:'Капитан стражи',a:['swarm','slam']},
  {t:'wyv',n:'Ледяной змей',h:'Белый грифон',a:['freeze']},
  {t:'brute',n:'Король могил',h:'Инквизитор',a:['raise','slam']}
];
const BFIN={t:'brute',n:'Повелитель ночи',h:'Король-Солнце',a:['slam','raise','freeze','swarm']};
const CASTS={fire:'огненное дыхание',slam:'удар по земле',swarm:'зов стаи',freeze:'ледяное дыхание',raise:'восстание мёртвых'};
function bossFinal(d){return d>=30&&!G.won;}
function bossDef(d){return bossFinal(d)?BFIN:BOSSES[(Math.floor(d/5)-1)%BOSSES.length];}
function bossName(d){const b=bossDef(d);return G.demon?b.h:b.n;}
function spawnBoss(at){
  const b=bossDef(G.day),f=bossFinal(G.day),m=spawnMob(b.t,at),k=f?2.4:1.15+.05*Math.floor(G.day/5);
  m.hp=m.maxHp=Math.round(m.maxHp*k);m.boss=1;m.bk=b.a;m.nm=G.demon?b.h:b.n;m.big=f?1.4:1.12;m.cm=f?6:1.6;if(f)m.fin=1;
  toast(m.nm+(f?' вышел на последнюю битву!':' здесь!')+' Когда босс замахивается, бейте по нему пальцем: 5 касаний сбивают приём.','bad',5600);AUD.play('nightfall');return m;
}
function sagaTap(m){
  locTap(m);
  if(m.cast>0){m.ct=(m.ct||0)+1;if(m.ct>=5){m.cast=0;m.castK='';m.dizzy=3;m.ccd=9;popText(m.x,m.y-50,'Сбито!','#ffe08a',flyH(m));AUD.play('coins');}else popText(m.x+rnd(-8,8),m.y-48,m.ct+'/5','#ffe08a',flyH(m));}
}
/* true — босс занят приёмом и не ходит */
function bossStep(m,dt){
  if(m.dizzy>0){m.dizzy-=dt;return true;}
  if(m.cast>0){m.cast-=dt;if(m.cast<=0){castDone(m,m.castK);m.castK='';m.ccd=rnd(9,12)*(m.hp<m.maxHp/2?.7:1);}return true;}
  m.ccd=(m.ccd===undefined?5:m.ccd)-dt;if(m.ccd>0||inFog(m.x,m.y)||(!G.demon&&(G.t>=BURN-3||G.t<NSTART)))return false;
  if(!G.buildings.some(b=>rectDist(b,m.x,m.y)<150)){m.ccd=1;return false;}
  m.ci=(m.ci|0)+1;m.castK=m.bk[m.ci%m.bk.length];m.cast=2.8;m.ct=0;popText(m.x,m.y-54,CASTS[m.castK]+'!','#ff9a7a',flyH(m));sfxAt('orb',m.x,m.y);return true;
}
function castDone(m,k){
  if(k==='web'){castWeb(m);return;}
  if(castBig(m,k))return;
  if(k==='slam'){dust(m.x,m.y,'#b59a72',26);fxPulse(m.x,m.y,95,'#ffb070');sfxAt('boom',m.x,m.y);const d=m.def.dmg*m.dm*1.3;
    G.buildings.slice().forEach(b=>{if(b.type!=='trap'&&rectDist(b,m.x,m.y)<=95)hitBuilding(b,d*(b.type==='bell'?.6:1));});G.heroes.forEach(h=>{if(!h.dead&&!h.in&&!flyH(h)&&dist(h.x,h.y,m.x,m.y)<95)hitHero(h,d*.6);});}
  else if(k==='swarm'){const n=2+Math.floor(G.day/10);for(let i=0;i<n;i++){const s=spawnMob(m.def.air?'bat':'gnaw',m);s.by=-1;}dust(m.x,m.y,'#9be04a',16);}
  else if(k==='fire'){fxPulse(m.x,m.y,130,'#ff8a3a');sfxAt('boom',m.x,m.y);G.buildings.filter(b=>b.type!=='trap').map(b=>[rectDist(b,m.x,m.y),b]).filter(q=>q[0]<150).sort((a,b)=>a[0]-b[0]).slice(0,4).forEach(q=>{const b=q[1];dust(ex(b),bcy(b),'#ff8a2a',12);hitBuilding(b,b.maxHp*(b.type==='bell'?.1:.24));});}
  else if(k==='raise'){for(let i=0;i<4;i++){const s=spawnMob('skel',m);s.by=-1;}dust(m.x,m.y,'#7cf0a0',20);}
  else if(k==='freeze'){fxPulse(m.x,m.y,130,'#9fe0ff');G.buildings.filter(b=>b.type!=='bell'&&b.type!=='wall'&&b.type!=='trap'&&!(b.stun>0)).map(b=>[rectDist(b,m.x,m.y),b]).filter(q=>q[0]<150).sort((a,b)=>a[0]-b[0]).slice(0,3).forEach(q=>{q[1].stun=9;q[1].iced=true;});}
}
/* ---------- ход монстра: страх, боссы, золотая добыча. true — обычный ход пропускаем ---------- */
function sagaMob(m,dt){
  if(m.def.col&&colMob(m,dt))return true;
  if(m.gold){
    m.gt-=dt;if(m.gt<=0){m.dead=true;dust(m.x,m.y,'#ffd84a',14);toast('Золотой шипогрыз удрал…','warn',2600);return true;}
    if(!m.wp||dist(m.x,m.y,m.wp[0],m.wp[1])<18||(m.wt-=dt)<=0){m.wa+=rnd(.35,.7);m.wt=4;const R=m.R*rnd(.8,1.1);m.wp=[clamp(BELL.c*S+S/2+Math.cos(m.wa)*R,20,W-20),clamp(BELL.r*S+S/2+Math.sin(m.wa)*R,20,H-20)];}
    moveTo(m,m.wp[0],m.wp[1],58*(m.slow>0?.6:1),dt);return true;
  }
  if(m.bk&&bossStep(m,dt))return true;
  if(m.fear>0){m.fear-=dt;const a=Math.atan2(m.y-(BELL.r*S+S/2),m.x-(BELL.c*S+S/2));moveTo(m,clamp(m.x+Math.cos(a)*60,0,W),clamp(m.y+Math.sin(a)*60,0,H),mobSp(m)*1.1,dt);m.target=null;return true;}
  return false;
}
function sagaUpdate(dt){
  sagaT-=dt;if(sagaT<=0){sagaT=.25;sagaScan();
    for(const k in SQ){const c=SQ[k];if(c.cap==='shaman')G.mobs.forEach(m=>{if(!m.dead&&m!==c&&m.sq===c.sq&&m.hp<m.maxHp)m.hp=Math.min(m.maxHp,m.hp+m.maxHp*.045*.25);});}
    if(boon('mason'))G.buildings.forEach(b=>{if(b.hp<b.maxHp)b.hp=Math.min(b.maxHp,b.hp+b.maxHp*.0025*boon('mason')*.25);});
  }
  if(boon('bell')){G.bellT=(G.bellT||0)-dt;if(G.bellT<=0){const b=BELLB_(),R=110,x=b&&ex(b),y=b&&bcy(b);G.bellT=.5;
    if(b){const l=G.mobs.filter(m=>!m.dead&&!m.guard&&dist(m.x,m.y,x,y)<R);if(l.length){G.bellT=6;fxPulse(x,y,R,'#ffd76a');l.forEach(m=>{m.slow=2;hitMob(m,(6+1.2*G.day)*boon('bell'));});}}}}
  const st=G.stars||(G.stars=[]),on=G.t>=(G.demon?DAY_S:NSTART)&&G.t<(G.demon?DAY_E:BURN-3);
  for(let i=st.length-1;i>=0;i--){st[i].t-=dt;if(st[i].t<=0)st.splice(i,1);}
  if(on&&omen('stars')){G.starT=(G.starT===undefined?2:G.starT)-dt;if(G.starT<=0){G.starT=rnd(3.5,6);
    for(let i=0;i<30;i++){const a=rnd(0,6.28),R=rnd(60,230),x=BELL.c*S+Math.cos(a)*R,y=BELL.r*S+Math.sin(a)*R;if(x<20||y<20||x>W-20||y>H-20||inFog(x,y)||buildingAt(tcol(x),trow(y)))continue;st.push({x:x,y:y,t:9});sfxAt('orb',x,y,.6);break;}}}
  if(on&&omen('gold')&&G.goldDay!==G.day&&G.t>(G.demon?DAY_S:NSTART)+6){G.goldDay=G.day;let far=120;G.buildings.forEach(b=>{far=Math.max(far,dist(BELL.c*S,BELL.r*S,ex(b),bcy(b)));});
    const m=spawnMob('gnaw',aiPoint(Math.floor(Math.random()*8)));m.gold=1;m.gt=30;m.hp=m.maxHp=Math.round(m.maxHp*2.6);m.big=1.35;m.nm='Золотой шипогрыз';m.R=Math.min(far+20,230);m.wa=Math.atan2(m.y-BELL.r*S,m.x-BELL.c*S);}
}
function pickStar(cx,cy){
  const s=G.stars&&G.stars.length?pickUnit(G.stars,cx,cy,36,.3,()=>true):null;if(!s)return false;
  takeStar(s);return true;
}
function takeStar(s){
  G.stars.splice(G.stars.indexOf(s),1);const k=['wood','stone','coin','coin'][Math.floor(Math.random()*4)],n=8+2*G.day;G.res[k]+=n;popText(s.x,s.y-14,'+'+n+' '+{wood:'дерева',stone:'камня',coin:'монет'}[k],'#ffe9a0');dust(s.x,s.y,'#ffe9a0',14);AUD.play('coins');taskEv('star');
}
/* ---------- поручения ---------- */
const TASKS={
  cap:{t:'Убейте капитана отряда',n:()=>1,ok:()=>G.day>=4&&ADM.ai&&!omen('calm')&&!omen('duel')},
  tap:{t:'Добейте врагов касанием',n:()=>Math.min(8,3+Math.floor(G.day/4)),ok:()=>!omen('calm')},
  safe:{t:'Ночь без разрушенных построек',n:()=>1,ok:()=>G.day>=3&&!omen('calm')},
  upg:{t:'Улучшите постройки',n:()=>2,ok:()=>G.buildings.some(b=>b.type!=='bell'&&!noUp(b)&&b.lvl<3)},
  build:{t:'Постройте: ',n:()=>1,ok:()=>taskTypes().length>0},
  chop:{t:'Срубите деревья или камни',n:()=>4,ok:()=>upLv('tools')>0}
};
function taskTypes(){return ['tower','market','trap','barracks','academy','lookout','kennel','ballista','frost','roost','fisher'].filter(k=>TYPES[k]&&!lockedType(k)&&!hasB(k));}
function taskRoll(){
  const w={};for(const k in TASKS)if(TASKS[k].ok()&&!(G.task&&G.task.id===k))w[k]=1;const id=aiPick(w);if(!id){G.task=null;return;}
  G.task={id:id,k:0,n:TASKS[id].n(),day:G.day};if(id==='build'){const l=taskTypes();G.task.b=l[Math.floor(Math.random()*l.length)];}
}
function taskText(t){return t.id==='build'?'Постройте: '+TYPES[t.b].name.toLowerCase():TASKS[t.id].t+(t.n>1?' '+Math.min(t.k,t.n)+'/'+t.n:'');}
function taskEv(e,v){const t=G&&G.task;if(!t||t.done||t.id!==e||(t.b&&t.b!==v))return;if(++t.k>=t.n)taskDone();}
function taskDone(){
  const t=G.task;t.done=1;G.taskN=(G.taskN|0)+1;const c=12+4*G.day,m=10+3*G.day;G.res.coin+=c;G.res.wood+=m;G.res.stone+=m;const four=G.taskN%4===0;if(four)G.boonNext=1;
  toast('Поручение выполнено: +'+c+' монет, +'+m+' дерева и камня.'+(four?' Жители готовят вам дар!':''),'good',3800);AUD.play('coins');
}
/* ---------- рассвет ---------- */
const CHAP=[[1,'Глава I. Первые огни'],[11,'Глава II. Долгие тени'],[21,'Глава III. Сердце тьмы']];
function chapter(){if(G.won)return 'Бесконечная ночь';let s='';CHAP.forEach(c=>{if(G.day>=c[0])s=c[1];});return s;}
function sagaBeforeDawn(){const t=G.task;if(t&&!t.done&&t.id==='safe'&&!(G.ai&&G.ai.lostB>0))taskEv('safe');}
function sagaDawn(){
  G.stars=[];G.starT=undefined;omenRoll();const cl=colRoll()+citDawn();taskRoll();fateDawn();wonderDawn();visitDawn();
  let s='';if(BELLB_())BELLB_().rang=2.6;if(G.omen)s=' Знамение: «'+OMENS[G.omen.id].n+'». '+OMENS[G.omen.id].d;else if(isBossDay(G.day))s=' Сегодня придёт '+bossName(G.day)+'!';
  s+=cl;
  if(!G.won&&(G.day===11||G.day===21))s=' '+chapter()+'.'+s;
  if(G.won===1){G.won=2;setTimeout(sagaWin,900);}
  else if(G.boonNext||(G.day>1&&G.day%3===1))boonOffer(!!G.boonNext);
  G.boonNext=0;return s;
}
/* ---------- выбор дара ---------- */
function boonOffer(rare){
  if(G.pick)return;const w={};for(const k in BOONS){const b=BOONS[k];if(boon(k)>=b.max||(b.ok&&!b.ok())||(b.rare&&!rare&&G.day<10))continue;w[k]=(b.risk?.6:1)*(boon(k)?1.35:1)*(b.rare&&rare?2.5:1);}
  const l=[];while(l.length<3){const k=aiPick(w);if(!k)break;l.push(k);delete w[k];}
  if(!l.length){G.res.coin+=100;return;}
  if(AP.on){boonTake(apBoon(l));return;}
  G.pick=l;boonShow();
}
function boonTake(k){G.boons[k]=boon(k)+1;G.pick=null;if(G.reroll)G.reroll=0;if(k==='keen')refreshUi(true);}
/* перо феникса */
function phoenix(b){
  if(b.type!=='bell'||!boon('phoenix')||G.phx)return false;G.phx=1;b.hp=b.maxHp*.6;const x=ex(b),y=bcy(b);fxPulse(x,y,240,'#ffb84a');AUD.play('hero');
  G.mobs.slice().forEach(m=>{if(!m.dead&&!m.guard&&dist(m.x,m.y,x,y)<240){m.fear=5;hitMob(m,30+4*G.day);}});toast('Перо феникса вспыхнуло: колокол спасён!','good',5000);return true;
}
function chainShot(b,m,d){
  if(!boon('chain')||(b.sc=(b.sc|0)+1)%4)return;let n=1+boon('chain'),x=m.x,y=m.y;
  G.mobs.slice().filter(o=>o!==m&&!o.dead&&dist(o.x,o.y,m.x,m.y)<80).slice(0,n).forEach(o=>{fxShot({x1:x,y1:y,h1:12,x2:o.x,y2:o.y,h2:12,life:.16,col:'#8fd0ff',a2:flyH(o)});hitMob(o,d*.6,'magic');});
}
const SAGA0=()=>({boons:{},omen:null,omenH:[],task:null,taskN:0,pick:null,boonNext:0,won:0,calmDay:0,goldDay:0,phx:0,stars:[],reroll:0,bellT:0,wonder:null,wonP:null,wonD:0});
