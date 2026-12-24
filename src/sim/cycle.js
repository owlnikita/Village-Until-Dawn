function dawn(){
  sagaBeforeDawn();aiDawn();faunaDawn();wolfDawn();G.day++;G.nights=(G.nights||0)+1;
  if(G.boostDay&&G.boostDay<G.day)G.boostDay=0;
  if(G.transformDay&&G.transformDay<G.day)G.transformDay=0;
  G.devDay=0;
  if(G.day>14&&!G.lilyRolled){G.lilyRolled=true;if(Math.random()<0.3)spawnLily();}   /* после 2 недель: один бросок 30% на синюю паучью лилию */
  const bonus=Math.round((8+2*G.day)*diffD().coin);G.res.coin+=bonus;
  G.buildings.forEach(b=>{b.hp=Math.min(b.maxHp,b.hp+b.maxHp*(bellLv()>=3?0.6:0.3));});
  G.phase='day';G.quotaDay=0;G.dqDay=0;G.heroes.forEach(h=>{h.hp=h.maxHp;});
  const sc=checkSeason(true);
  const wv=(G.day-1)%7===0,sg=sagaDawn();
  toast('Рассвет. Ночь пережита: +'+bonus+' монет, постройки подлатаны.'+(sc?' '+SEASONS[G.season].msg:'')+(sg||(wv?' Из тумана придёт на 15% больше врагов.':'')),'good',(sc||wv||sg)?6400:4200);
  achEvent('dawn');
}
/* трансформация: все люди становятся демонами, фермы рушатся, еда заменяется поглощёнными людьми */
function transformAll(){
  G.demon=true;G.tfPending=false;G.devDay=0;applyNight();
  fogGridSync();if(G.camps.length&&G.camps[0].dark){G.camps=[];G.campsGen=false;}if(!G.campsGen)genCamps();
  G.buildings.filter(b=>b.type==='farm').forEach(b=>{dust(ex(b),bcy(b),'#6a4a8a',22);removeB(b,false);});
  G.villagers.forEach(v=>dust(v.x,v.y-10,'#b58cff',14));
  G.heroes.forEach(h=>dust(h.x,h.y-10,'#b58cff',14));
  G.mode=null;AUD.play('hero');syncLocks();
  toast('Трансформация: все жители стали демонами. Днём они прячутся от солнца, фермы разрушены. Люди будут нападать и днём. В тумане появились лагеря людей: отправьте на них отряд ночью.','bad',8000);
  refreshUi(true);
}
const DEMON_OUT=1.2,DEMON_IN=1;   /* множители урона: наносимого демонами и получаемого ими */
function dmgOut(){return G?(G.demon?DEMON_OUT:(G.blessed?BLESS_DMG:1)):1;}
function dmgIn(){return G&&G.demon?DEMON_IN:1;}
function baseQuota(){return ((G.demon||G.blessed)?campFactor():1)*Math.min(46,3+2.2*G.day)*Math.pow(1.15,Math.floor((G.day-1)/7))*ADM.cnt*diffD().q*(ADM.peace?0:1)*sagaQuota();}
function spawnStep(dt,w0,w1){
  const ai=aiActive();
  if(G.boss&&!G.bossDone&&G.spawned>=G.quota/2){spawnBoss(ai?aiPoint(G.ai.plan.main):undefined);G.bossDone=true;}
  if(ai)aiSpawn();
  else if(G.spawned<G.quota){
    G.spTimer-=dt;
    if(G.spTimer<=0){G.spawned+=spawnWave(pickType());G.spTimer=(w1-w0)/G.quota*rnd(0.6,1.3);}
  }
}
/* люди-демонов-нет: у людей одна ночная волна; у демонов — дневной штурм (полная сила) и ночные вылазки (~20%, маленькие группы) */
function nightLogic(dt){
  const t=G.t;
  if(G.demon&&t>=DAY_S&&t<DAY_E){
    if(G.dqDay!==G.day){
      G.dqDay=G.day;G.quota=Math.round(baseQuota());G.spawned=0;G.spTimer=1.5;
      G.boss=(G.day%5===0)&&!ADM.peace;G.bossDone=false;G.golemToast=false;aiStartNight(DAY_S,DAY_E);
      if(G.quota>0&&!aiActive())toast('День '+G.day+': люди идут на штурм при свете солнца!','bad',4200);
    }
    spawnStep(dt,DAY_S,DAY_E);
  }
  if(t>=NSTART&&t<NSPAWN_END&&G.quotaDay!==G.day){
    G.quotaDay=G.day;
    const big=baseQuota()*(G.boostDay===G.day?3:1)*(G.transformDay===G.day?0:1);
    G.quota=G.demon?(big>0?Math.max(1,Math.round(big*0.2)):0):Math.round(big);
    G.spawned=0;G.spTimer=1.5;
    G.boss=!G.demon&&(G.day%5===0)&&!ADM.peace&&G.transformDay!==G.day;G.bossDone=false;G.golemToast=false;aiStartNight(NSTART,NSPAWN_END);
    if(G.transformDay===G.day&&!G.demon)startCine('transform');else if(running)AUD.play('nightfall');   /* рог: ночь началась */   /* обряд идёт как кино, превращение происходит в его середине */
    if(G.foodBonus>0){G.foodBonus--;G.res.food+=100;toast('Зимний дар волка: +100 еды (ещё ночей: '+G.foodBonus+')','good',3400);}
  }
  if(t>=NSTART&&t<NSPAWN_END&&G.quotaDay===G.day)spawnStep(dt,NSTART,NSPAWN_END);
}
function BELLB_(){return G.buildings.find(b=>b.type==='bell');}
function economy(dt){
  const pop=G.villagers.length;
  if(!G.demon){G.res.food-=0.035*pop*dt*curMod('foodUse')*diffD().food;
  if(G.res.food<0)G.res.food=0;}   /* демоны хлеб не едят */
  if(G.snow>0.02){G.res.wood-=WINTER_HEAT*pop*dt*G.snow*diffD().heat;if(G.res.wood<0)G.res.wood=0;}   /* отопление жилья зимой */
  if(!hideTime()&&pop<popCap()&&(G.demon||G.res.food>=8)){
    G.arrive+=dt*curMod('arrival');
    if(G.arrive>=14){
      G.arrive=0;if(!G.demon)G.res.food-=8;
      const side=Math.random()<0.5;
      spawnVillager(BELL.c*S+S/2+rnd(-160,160),BELL.r*S+S/2+260);
      popText(ex(BELLB_()),bcy(BELLB_()),'+1 житель','#7cf0a0');
      void side;
    }
  }
}
function update(dt){
  fogGridSync();fogDynSync();
  if(G.dark){updateDark(dt);return;}
  G.tt+=dt;G.t+=dt;
  updateSeason(dt);updateWeather(dt);updateEvents(dt);updateHearths(dt);
  if(G.t>=T){G.t-=T;dawn();}
  const ph=phaseOf(G.t);
  if(ph!==G.phase){
    G.phase=ph;
    if(ph==='dusk'&&G.transformDay===G.day&&!G.demon)toast('Темнеет. Этой ночью свершится обряд: все жители станут демонами. Нападений не будет.','warn',5200);
    else if(ph==='dusk'&&G.boostDay===G.day)toast('Темнеет. Снадобье пробудило тьму: эта ночь будет втрое страшнее!','warn',4200);
    /* закат, ночь и рассвет видны по часам и слышны; о ночном ударе сообщает командир, об итогах — утро */
    else if(ph==='night'&&G.transformDay!==G.day&&!G.demon&&!aiActive()&&G.quota>0)toast('Ночь '+G.day+': из темноты идут монстры!','bad',3600);
  }
  if((G.demon||G.blessed)&&!G.campsGen)genCamps();
  if(G.tfPending&&!G.cine&&!G.demon)startCine('transform');   /* сохранились посреди обряда: запускаем заново */
  G.buildings.forEach(b=>{if(b.stun>0){b.stun-=dt;if(b.stun<=0){b.stun=0;b.web=b.spr=0;if(b.iced){b.iced=false;dust(ex(b),bcy(b),'#e8f6ff',10);}}}});   /* лёд тает, паралич проходит */
  if(upLv('mend')&&(G.demon?hideTime():isEvening(G.t)))G.buildings.forEach(b=>{if(b.hp<b.maxHp&&b.type!=='trap')b.hp=Math.min(b.maxHp,b.hp+b.maxHp*.003*upLv('mend')*dt);});
  ensureGuards();
  nightLogic(dt);
  economy(dt);
  updateCaravan(dt);
  G.assignCd-=dt;
  if(G.assignCd<=0){assignJobs();G.assignCd=0.5;}
  updateVillagers(dt);
  updateExpeditions(dt);
  updateDens(dt);
  updateLegion(dt);
  updateMobs(dt);updateWorms(dt);updateFoes(dt);if(G.over)return;updateCit(dt);if(G.over)return;updateCol();sagaUpdate(dt);updateWonder(dt);updateBell(dt);updateFate(dt);updatePlague(dt);updateLegacy(dt);updateTurtle(dt);
  updateFauna(dt);
  updateTowers(dt);
  updateBurn(dt);
  updateResearch(dt);
  apUpdate(dt);
  updateHeroes(dt);
  updateFX(dt);
}
/* ---------- конец игры ---------- */
function getBest(d){
  try{return parseInt(localStorage.getItem('derevnya-best-'+d)||(d==='hard'?localStorage.getItem('derevnya-best'):'')||'0',10)||0;}catch(e){return 0;}
}
function gameOver(){
  G.over=true;live=false;
  pastAdd();slotDrop(slotCur);$('oFlag').src=flagUrl(flagOf(),180);$('oName').textContent=G.vname||'Деревня';
  const score=G.day-1,dk=G.diff||'hard',pb=getBest(dk);
  if(score>pb){try{localStorage.setItem('derevnya-best-'+dk,String(score));}catch(e){}}
  $('oNights').textContent=score;$('oBest').textContent=Math.max(score,pb);$('oKills').textContent=G.kills;$('oDiff').textContent=diffName(dk);
  $('over').hidden=false;AUD.play('lost');
}
