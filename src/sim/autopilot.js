/* ---------- автопилот: ИИ играет за игрока ----------
   Раз в секунду с небольшим принимает одно решение (apThink), а между ними «работает руками»: бьёт врагов, колет лёд, собирает
   находки (apHands). Всё делается теми же функциями, что у игрока, поэтому правила игры соблюдаются.
   Характер (APP) задаёт, на что он тратит силы: число башен, казарм, стен и шипов, порядок исследований, выбор даров и ответы на
   события. Зимой живут все одинаково: заранее рыбалка, очаги, запас дров. Новый характер — новая запись в APP. */
const APP={
  wise:{n:'Рассудительный',d:'Развивает всё понемногу и заранее готовится к зиме',tw:1,bal:1,fr:1,bar:1,roost:1,wall:.6,trap:1,mar:1,ac:3,pop:1,tap:.55,bell:1,
    res:['rapid','fire','armor','tools','rapid','stonewall','armor','sight'],boon:['sharp','chain','phoenix','bell','keen','hands','hero','folk'],dragon:'pay'},
  guard:{n:'Воевода',d:'Казармы, герои и летуны. Дань дракону не платит никогда',tw:1,bal:1,fr:.6,bar:2,roost:2,wall:.35,trap:.8,mar:1.2,ac:4,pop:1,tap:.45,bell:.8,
    res:['rapid','fire','rapid','armor','rapid','tools'],boon:['hero','sharp','sky','bounty','blood','phoenix','chain','trade'],dragon:'fight'},
  mason:{n:'Каменщик',d:'Окружает деревню стенами, в проходах ставит шипы, растит колокол',tw:.9,bal:.8,fr:1.2,bar:.6,roost:.6,wall:1.5,trap:2,mar:.9,ac:3,pop:.95,tap:.6,bell:1.5,
    res:['stonewall','armor','rapid','armor','fire','tools','rapid'],boon:['thorn','mason','bell','cold','phoenix','sharp','hands','keen'],dragon:'pay'},
  sage:{n:'Учёный',d:'Рано строит академию и изучает всё, что можно. Любит баллисты и лёд',tw:.9,bal:1.7,fr:1.8,bar:.7,roost:1,wall:.4,trap:.8,mar:1.4,ac:2,pop:1,tap:.6,bell:1.1,
    res:['tools','rapid','fire','rapid','sight','armor','rapid','stonewall','armor','rapid'],boon:['chain','cold','keen','sharp','trade','bell','phoenix','hands'],dragon:'pay'},
  wild:{n:'Сорвиголова',d:'Быстро растёт, рискует, лупит врагов сам и берёт опасные дары',tw:.95,bal:1,fr:.7,bar:1.4,roost:1.2,wall:.15,trap:1,mar:1.1,ac:4,pop:1.25,tap:.34,bell:.6,
    res:['fire','rapid','rapid','tools','armor','rapid'],boon:['sky','blood','greed','chain','sharp','hero','bounty','swift'],dragon:'fight'}
};
const APKEY='derevnya-ap',AP={on:false,t:0,ht:0,p:'wise',say:''};
try{const p=localStorage.getItem(APKEY);if(APP[p])AP.p=p;}catch(e){}
const apP=()=>APP[AP.p]||APP.wise;
function apPersona(k){if(!APP[k])return;AP.p=k;try{localStorage.setItem(APKEY,k);}catch(e){}apSync();}
function apSync(){
  const b=document.querySelector('[data-act="auto"]');if(b)b.classList.toggle('on',AP.on);
  const lb=$('apLbl');if(lb)lb.textContent=AP.on?'Выключить ИИ':'Включить ИИ';
  document.querySelectorAll('[data-act="apChar"]').forEach(x=>x.classList.toggle('on',x.dataset.n===AP.p));const d=$('apDesc');if(d)d.textContent=apP().d+'.';
}
function apSet(v,quiet){
  AP.on=!!v;AP.t=1;AP.ht=0;apSync();
  if(!quiet&&G){
    AUD.play(AP.on?'resume':'pause');
    toast(AP.on?'Автопилот включён, характер: '+apP().n.toLowerCase()+'. Отключается там же, в админ-панели.':'Автопилот выключен','good',3200);
  }
}
function apToggle(){if(!running||!G||G.over)return;apSet(!AP.on);}
function apCnt(t){let n=0;G.buildings.forEach(b=>{if(b.type===t)n++;});return n;}
function apKeep(c,k){return Object.keys(c).every(r=>G.res[r]-c[r]>=((k&&k[r])||0));}
const AP_ECO={house:1,wood:1,stone:1,farm:1,market:1,academy:1,fisher:1,barracks:1,roost:1,hearth:1,kennel:1,bell:1};
/* радиус жилой части в клетках: от него считаем кольца башен, стен и шипов */
function apRad(){let R=3;const L=[];G.buildings.forEach(b=>{if(AP_ECO[b.type]&&b.type!=='fisher')L.push(Math.hypot(b.c-BELL.c,b.r-BELL.r));});L.sort((a,b)=>a-b);if(L.length)R=L[Math.floor(L.length*.92)];return clamp(R,3,8);}
/* сколько дней до зимы: 0 — уже зима */
function apWinter(){for(let i=0;i<12;i++)if(seasonAt(G.day+G.seasonShift+i)==='winter')return i;return 12;}
/* откуда чаще приходят: сектора прошлых ночей помнит командир врагов, автопилот смотрит на разрушенное и на сами отряды */
function apHeat(k){const h=G.apSec||(G.apSec=[0,0,0,0,0,0,0,0]);return h[k&7];}
/* ---------- место для постройки ---------- */
function apSpot(type){
  const n=TYPES[type].size||1,tw=type==='tower'||type==='ballista'||type==='frost',R=apRad(),fish=type==='fisher',want=type==='tower'?R+.6:type==='ballista'?R-.8:R,rMax=fish?17:tw?R+3:type==='lookout'?15:type==='rare'?13:9,rMin=tw?2.5:fish?1.5:1.6;
  const same=G.buildings.filter(b=>tw?isTw(b)||b.type==='frost':b.type===type);let best=null,bs=-1e9;
  const eco=type==='hearth'?G.buildings.filter(b=>TYPES[b.type].prod&&b.type!=='fisher'&&b.type!=='farm'&&!b.warm&&dist(b.c,b.r,BELL.c,BELL.r)*S>BELL_R&&!same.some(h=>dist(h.c,h.r,b.c,b.r)*S<HEAT_R)):null;
  let wx=0,wy=0;if(type==='lookout'){let bd=1e9;for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(waterT[r][c]===1&&biome[r][c]!==4){const d=Math.hypot(c-BELL.c,r-BELL.r);if(d<bd){bd=d;wx=c;wy=r;}}if(bd>40)return null;}
  for(let r=Math.max(1,Math.floor(BELL.r-rMax));r<=Math.min(ROWS-1-n,BELL.r+rMax);r++)for(let c=Math.max(1,Math.floor(BELL.c-rMax));c<=Math.min(COLS-1-n,BELL.c+rMax);c++){
    const dx=c+n/2-BELL.c-.5,dy=r+n/2-BELL.r-.5,d=Math.sqrt(dx*dx+dy*dy);
    if(d<rMin||d>rMax||!canPlace(c,r,n,type)||fogCells(c,r,n))continue;
    let sc;
    if(tw){let md=99;same.forEach(t=>{md=Math.min(md,Math.hypot(t.c-c,t.r-r)*(t.type===type?1:1.5));});sc=Math.min(md,6)*2.6-Math.abs(d-want)*2+apHeat(aiSector(c*S+20,r*S+20))*.7+(isHill(c,r)?1.2:0);}
    else if(type==='lookout')sc=-Math.hypot(c-wx,r-wy)-(same.some(b=>Math.hypot(b.c-c,b.r-r)<3)?20:0);
    else if(eco){let q=0;eco.forEach(b=>{if(dist(c,r,b.c,b.r)*S<HEAT_R-8)q++;});sc=q*3-d*.4;}
    else{sc=-d*1.4;const bk=bioAt(c,r),bm=BIOMES[bk];if(bm.mul[type]&&(G.rv>3||bk%3))sc+=(bm.mul[type]-1)*8;if(type==='farm'&&(bk===1&&!oasis[r][c]||bk===4))sc-=bk===4?3:5;if(bk===3&&G.rv<4)sc-=6;if(fish)sc=-d;}
    let nb=0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(a=>{const b=buildingAt(c+a[0],r+a[1]);if(b)nb++;});
    sc-=nb*(tw?.5:.25);sc+=Math.random()*.8;
    if(sc>bs){bs=sc;best=[c,r];}
  }
  return best;
}
function apBuild(type,at){
  const sp=at||apSpot(type);if(!sp)return false;
  const before=G.buildings.length,m=G.mode;G.mode=type;tryBuild(sp[0],sp[1]);G.mode=m;return G.buildings.length>before;
}
/* ---------- стены и шипы ----------
   Стена идёт кольцом за башнями, в ней четыре прохода по две клетки. Враги обходят стену и сворачивают в проходы, а там шипы. */
function apRing(){
  const R=Math.max(G.apR||0,0),need=apRad()+3;if(!R||need>R+1.6)G.apR=Math.round(clamp(need,6,11));return G.apR;
}
function apFence(type){
  const R=apRing(),L=[];
  for(let r=Math.floor(BELL.r-R-1);r<=BELL.r+R+1;r++)for(let c=Math.floor(BELL.c-R-1);c<=BELL.c+R+1;c++){
    if(c<1||r<1||c>COLS-2||r>ROWS-2)continue;const x=c-BELL.c,y=r-BELL.r,d=Math.hypot(x,y),gate=Math.min(Math.abs(x),Math.abs(y))<=1&&Math.abs(Math.abs(x)-Math.abs(y))>2;   /* проходы по сторонам света */
    if(type==='wall'?(Math.abs(d-R)>=.52||gate):!(gate&&Math.abs(d-R)<1.4))continue;
    if(!canPlace(c,r,1,type)||fogCells(c,r,1))continue;
    let nb=0;if(type==='wall')for(const a of [[1,0],[-1,0],[0,1],[0,-1]]){const b=buildingAt(c+a[0],r+a[1]);if(b&&b.type==='wall')nb++;}
    L.push([apHeat(aiSector(c*S+20,r*S+20))*(type==='wall'?1.2:1.6)+nb*2.2-Math.abs(d-R)+Math.random()*.6,c,r]);
  }
  if(!L.length)return null;L.sort((a,b)=>b[0]-a[0]);return [L[0][1],L[0][2]];
}
/* ---------- руки: то, что игрок делает касаниями ---------- */
function apHands(){
  const P=apP();let m=null,bs=-1e9;const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;
  G.mobs.forEach(o=>{if(o.dead||o.guard||(!ADM.reveal&&inFog(o.x,o.y)))return;const d=dist(o.x,o.y,bx,by);let s=-d*.02-o.hp*.012+(o.cast>0?60:0)+(o.cap?6:0)+(o.gold?9:0)+(o.def.boom&&d>90?5:0)+(o.att?3:0);if(s>bs){bs=s;m=o;}});
  if(ringReady()&&G.mobs.some(o=>o.type==='worm'&&!o.dead&&o.w&&o.w.st==='up'&&dist(o.x,o.y,bx,by)<RING_R))ringBell();
  if(m){const d=tapDmg();sagaTap(m);if(boon('sky'))G.mobs.slice().forEach(o=>{if(o!==m&&!o.dead&&!o.guard&&dist(o.x,o.y,m.x,m.y)<34)hitMob(o,d*.5);});hitMob(m,d);if(m.dead)taskEv('tap');G.apSec=G.apSec||[0,0,0,0,0,0,0,0];G.apSec[aiSector(m.x,m.y)]=Math.min(6,G.apSec[aiSector(m.x,m.y)]+.05);if(ringReady()&&ringNear()>=4)ringBell();return;}
  if(G.fauna){const a=G.fauna.animals.find(o=>o.hostile>0&&(o.sp==='wolf'||o.sp==='croc')&&!o.away&&!inFog(o.x,o.y)&&dist(o.x,o.y,bx,by)<420);if(a){hitAnimal(a,tapDmg());return;}}
  if(G.plague){const v=plagueSick().filter(v=>v.state!=='hide'&&v.state!=='tower').sort((a,b)=>a.plg-b.plg)[0];if(v&&G.res[G.demon?'coin':'food']>=plagueCost()){plagueHeal(v);return;}}
  const ice=G.buildings.find(b=>b.iced&&b.stun>0);if(ice){breakIce(ice);return;}
  if(G.fate&&G.fate.id==='meteor'&&G.fate.hit){meteorHit(G.fate);return;}
  if(G.fate&&G.fate.id==='quake'&&G.fate.ore.length){oreHit(G.fate,G.fate.ore[0]);return;}
  if(G.stars&&G.stars.length){takeStar(G.stars[0]);return;}
  /* топор и кирка: рубим то, чего не хватает, начиная с ближнего */
  if(upLv('tools')>0&&!isEvening(G.t)){const need=G.res.wood<G.res.stone?'wood':'stone';if(G.res[need]<160||G.snow>.3){let c0=null,bd=1e9;for(let r=BELL.r-9;r<=BELL.r+9;r++)for(let c=BELL.c-9;c<=BELL.c+9;c++){if(r<0||c<0||r>=ROWS||c>=COLS||!decor[r][c]||buildingAt(c,r))continue;const f=CHOP[decor[r][c]];if(!f||f.res!==need||inFog(c*S+20,r*S+20))continue;const d=Math.hypot(c-BELL.c,r-BELL.r)+(G.env.hp[r*COLS+c]?-3:0);if(d<bd){bd=d;c0=[c,r];}}if(c0)chop(c0[0],c0[1],{x:c0[0]*S+20,y:c0[1]*S+34});}}
}
/* ---------- ответы на вопросы игры ---------- */
function apBoon(l){const L=apP().boon,q=k=>{const i=L.indexOf(k);return (i<0?20:i)+(BOONS[k].risk&&i<0?20:0)+Math.random()*3;};return l.slice().sort((a,b)=>q(a)-q(b))[0];}
function apFate(id,l){
  const can=i=>l[i]&&(!l[i].c||canAfford(l[i].c)),rich=i=>can(i)&&(!l[i].c||apKeep(l[i].c,{food:20,coin:10}));
  if(id==='dragon'){const strong=apCnt('tower')+apCnt('ballista')*1.5>=8;if(apP().dragon==='fight'&&strong)return 2;return can(0)?0:can(1)?1:2;}
  if(id==='plague')return can(0)?0:G.res.food>plagueCost()*8?2:1;
  if(id==='knights')return rich(0)?0:1;
  const i=l.findIndex((o,j)=>can(j));return i<0?l.length-1:i;
}
/* ---------- решения ---------- */
function apThink(){
  const p=apP(),R=G.res,P=G.villagers.length,cap=popCap(),D=G.day,night=isEvening(G.t),n=apCnt,towers=n('tower'),dw=G.demon?12:apWinter(),cold=dw===0,snowy=dw<=2;
  /* книги у каравана */
  const cv=G.caravan;
  if(cv&&cv.state==='stay'){const i=cv.offers.findIndex(o=>o.kind==='book'&&o.left>0&&!hasBook(o.book)&&R.coin>=o.take.coin+15);if(i>=0){cvDeal(i);return;}}
  const hold=cv&&cv.state!=='out'&&towers>=3&&cv.offers.some(o=>o.kind==='book'&&o.left>0&&!hasBook(o.book))?90:0;
  /* ремонт: сначала то, без чего ночь не пережить */
  let worst=null,wr=1;G.buildings.forEach(b=>{if(b.type==='trap'&&b.hp>b.maxHp*.35)return;const r=b.hp/b.maxHp*(b.type==='wall'?1.35:b.type==='bell'?.8:1);if(r<wr){wr=r;worst=b;}});
  if(worst){const c=repairCost(worst),crit=worst.type==='bell'?.5/(1+.4*(G.bellRep|0)):isTw(worst)?.55:.35;if(c&&canAfford(c)&&(wr<crit||(wr<.72&&!(worst.type==='bell'&&hideTime())&&apKeep(c,{wood:35,stone:30})))){repairB(worst);return;}}
  /* рыбалка: без неё зимой нечего есть. Копим на академию и «Рыбацкое дело» заранее */
  const fishUp=upLv('fishing')>0,fishing=!G.demon&&!fishUp,plan={wood:0,stone:0,coin:0},pend=pendingOf('fishing')>0;
  if(G.plague&&effLv('vacc')<1||G.up.vacc===1&&effLv('vacc')<2&&G.res.glow>=20){const c=rsCost('vacc'),a=canAfford(c)&&G.buildings.find(b=>b.type==='academy'&&(b.queue||[]).length<QMAX);if(a){queueUpg('vacc',a);return;}}
  const fishTime=fishing&&!pend&&(D>=3||cold)&&P>=7&&towers>=1;
  if(fishTime&&n('academy')){const a=G.buildings.find(b=>b.type==='academy'&&(b.queue||[]).length<QMAX),c=rsCost('fishing');if(a&&canAfford(c)){queueUpg('fishing',a);return;}Object.assign(plan,c);}
  if(G.tur&&G.tur.w===2&&!turOn()&&!isEvening(G.t)&&canAfford(turCost())&&apKeep(turCost(),{food:60,coin:80})){turAuto();return;}
  {const q=(G.ruins||[]).find(q=>q.s===1),c=q&&{wood:30+5*D,stone:Math.round((30+5*D)*.7)};if(q&&D>=5&&canAfford(c)&&apKeep(c,{wood:160,stone:120})){pay(c);ruinLight(q);return;}}
  /* рабочие руки: зимой сначала люди у рыбаков, потом у дров; монеты и камень подождут */
  if(!hideTime()&&P>3){const jobs=t=>G.buildings.filter(b=>b.type===t&&jobFree(b)>0),from=l=>l.find(t=>G.buildings.some(b=>b.type===t&&jobWorkers(b).length));
    const f=!G.demon&&(R.food<40||cold&&R.food<120)?jobs('fisher')[0]||(farmFactor()>.3?jobs('farm')[0]:null):null,src=f&&from(['market','stone',R.wood>60?'wood':'market']);
    if(f&&src){moveWorker(f,src);return;}
    const w=cold&&R.wood<25?jobs('wood')[0]:null,s2=w&&from(['market','stone']);if(w&&s2){moveWorker(w,s2);return;}}
  /* дрова на зиму: отопление и очаги съедают их всю зиму */
  const stock={wood:cold?Math.min(70,P*2.2):snowy?Math.min(110,P*3):0,stone:0,coin:hold};
  const keep=(w,s,c)=>({wood:Math.max(w,plan.wood*.9,stock.wood),stone:Math.max(s,plan.stone*.9),coin:Math.max(c||0,plan.coin,hold)});
  /* герои */
  for(const b of G.buildings){if(b.type!=='barracks'&&b.type!=='roost'||heroCount(b)>=heroCap(b))continue;
    const has=k=>G.heroes.some(h=>h.home===b.id&&h.kind===k),kind=b.type==='roost'?(!has('hawk')?'hawk':['drake','griff','hawk'].find(k=>hasBook(HERO[k].book))):!has('paladin')?'paladin':'mage',c=HERO[kind].cost;
    if(canAfford(c)&&apKeep(c,{wood:10,stone:10,coin:Math.max(hold,plan.coin*(dw<=4?1:.6))})){makeHero(kind,b);return;}}
  /* исследования по списку характера: повтор в списке означает следующий уровень */
  if(towers>=2)for(const a of G.buildings){if(a.type!=='academy'||(a.queue||[]).length>=2)continue;const seen={};
      for(const k of p.res.concat(['armor','rapid','armor','sight','armor','fire','stonewall','tools','armor'])){seen[k]=(seen[k]||0)+1;const u=UPG[k];if(effLv(k)>=Math.min(u.max,seen[k]))continue;const o=pendingIn(k);if(o&&o!==a)continue;const c=rsCost(k);if(canAfford(c)&&apKeep(c,keep(25,25,0))){queueUpg(k,a);return;}break;}}
  if(towers>=3)for(const k in UPR){if(effLv(k)>=UPG[k].max)continue;const c=rsCost(k),a=canAfford(c)&&G.buildings.find(b=>b.type==='academy'&&(b.queue||[]).length<2);if(a&&!pendingIn(k)&&apKeep(c,{wood:30,stone:30})){queueUpg(k,a);return;}}
  /* улучшения и колокол */
  if(D>=4&&P>=10){
    const bl=BELLB_(),bc=bl&&bl.lvl<BELL_MAX?upCost(bl):null;if(bc&&towers>=4+bl.lvl*2&&p.bell>0){if(canAfford(bc)&&apKeep(bc,keep(40,30,0))){upgradeB(bl);return;}if(D>8+bl.lvl*4/p.bell&&towers>=8+bl.lvl*2)Object.keys(bc).forEach(k=>{plan[k]=Math.max(plan[k],bc[k]*.8);});}
    const rank={tower:0,ballista:0,frost:.4,house:.9,fisher:cold||snowy?.3:1.2,wood:1,stone:1.1,market:1.2,farm:cold||snowy?3:1.3,trap:1.4,wall:p.wall>1?1.2:2.2,kennel:2},cand=G.buildings.filter(b=>b.type!=='bell'&&b.lvl<3&&!noUp(b)).sort((a,b)=>(rank[a.type]||2)+a.lvl*.8-(rank[b.type]||2)-b.lvl*.8);
    for(let i=0;i<Math.min(6,cand.length);i++){const c=upCost(cand[i]);if(canAfford(c)&&apKeep(c,keep(50,50,0))){upgradeB(cand[i]);return;}}
  }
  /* ---------- стройка: чего не хватает прямо сейчас ---------- */
  const list=[],add=(t,v)=>{if(!lockedType(t))list.push([t,v]);},free=cap-P;let slots=0;G.buildings.forEach(b=>{slots+=jobSlots(b);});
  const idle=P-slots,arch=towers+n('ballista'),popMax=Math.round(Math.min(46,7+5*D)*p.pop);
  const eat=.035*P*diffD().food*(cold?1.1:1),fishers=n('fisher'),farmOn=cold?farmFactor():1,make=(fishers*.78+n('farm')*.6*farmOn)*.72;
  /* дерево и камень */
  const wantW=R.wood>420?0:Math.max(D<2?1:2,Math.ceil(P/5.2))+(cold?1:0)+(plan.wood>R.wood+40&&P>=8?1:0)+(R.wood<25&&P>=8?1:0),wantS=P<5?0:Math.max(1,Math.ceil(P/8.5))+(plan.stone>R.stone+30?1:0)+(R.wood>260&&R.stone<140?Math.min(6,Math.floor(R.wood/200)):0);
  /* дома: деревня растёт, пока есть еда на новичков */
  if(cap<popMax&&(R.food>=14||make>eat*1.05)&&!(cold&&R.wood<20&&n('wood')<wantW*.7&&P>=8)){if(free<=0)add('house',98);else if(free<=1)add('house',D<2?97:88);else if(free<=2)add('house',62);}
  const room=idle>-2;if(n('wood')<wantW&&(room||n('wood')<2||cold))add('wood',n('wood')<1?120:n('wood')<2&&P>=4?99:n('wood')<wantW*.6?97:74+(R.wood<25?12:0));
  if(n('stone')<wantS&&(room||n('stone')<1))add('stone',n('stone')<1?93:R.stone<10&&R.wood>45?96:66+(R.stone<25?14:0));
  /* еда: летом фермы, к зиме рыбаки */
  if(!G.demon){
    const hungry=make<eat*1.15||(R.food<18&&make<eat*1.6)||(R.food<9&&free>0&&!cold&&n('farm')<Math.ceil(P/4)&&P<26);
    /* воды рядом не видно: заранее ставим вышки в её сторону */
    if((fishUp||pend||fishTime&&D>=4)&&!fishers&&n('lookout')<4&&!apSpot('fisher'))add('lookout',fishUp?99:89);
    if(fishUp){const wf=Math.ceil(P/13)+(cold&&R.food<30?1:0);if(fishers<wf&&hungry||fishers<1||(snowy&&fishers<wf)){if(apSpot('fisher'))add('fisher',fishers<1?118:snowy?92:72);}}
    if(farmOn>.05&&hungry&&!(dw<=1&&fishUp)&&(!cold||fishers<1))add('farm',n('farm')<1||(R.food<9&&free>0&&D>1)?97:R.food<18?90:70);
  }
  if(D>=6&&P>=12&&towers>=4&&n('rare')<(D>14?2:1)&&apSpot('rare'))add('rare',61);
  if(D>=8&&towers>=4){for(const q of [['obelisk',1+D/9],['forge',1+D/16],['lantern',1+D/14],['totem',G.heroes.length>2?1:0]])if(n(q[0])<Math.floor(q[1])&&canAfford(TYPES[q[0]].cost))add(q[0],70);}
  /* монеты нужны на рыбалку и науку уже к четвёртому дню */
  const wantM=P<8?0:Math.max(1,Math.round(P/14*p.mar))+(R.wood>500&&R.coin<250?Math.min(4,Math.floor(R.wood/500)):0);if(n('market')<wantM&&(room||n('market')<1))add('market',n('market')<1?84:58);
  if(P>=7&&towers>=(cold?1:2)&&D>=Math.min(3,p.ac)-(cold?1:0)&&n('academy')<1)add('academy',D>=3||cold?94:80);else if(D>=11&&n('academy')<2&&p.res.length>7)add('academy',50);
  /* оборона */
  const maxA=Math.max(1,Math.floor(P*.42)),wantT=Math.max(1,Math.round(Math.min(26,.9+D*1.25)*p.tw)),dusk=!G.demon&&G.t>DUSK-45&&G.t<BURN;
  if(towers<Math.min(wantT,maxA)&&P>=3)add('tower',towers<1?(G.t>40||D>1?116:60):towers<2&&D>=2?100:towers<Math.ceil(D*.8)?90:68+(dusk?14:0));
  if(towers>=3&&n('ballista')<Math.min(8,(1+D/4)*p.bal)&&arch<maxA)add('ballista',72);
  if(towers>=2&&n('frost')<Math.min(8,(1+D/4)*p.fr))add('frost',71);
  if(towers>=3&&n('roost')<Math.round((D>=13?2:1)*p.roost))add('roost',67);
  if(D>=3&&towers>=3&&n('barracks')<Math.max(1,Math.round((D>=15?3:D>=8?2:1)*p.bar)))add('barracks',D>=6?74:64);
  const trapN=n('trap'),wallN=n('wall');
  if(D>=2&&towers>=1&&trapN<Math.min(16,Math.round((1+D*.9)*p.trap)))add('trap',trapN<2?82:trapN<D*.6?70:52);
  if(D>=(p.wall>1?2:4)&&towers>=3&&wallN<Math.min(60,Math.round((D-1)*4.5*p.wall)))add('wall',p.wall>1?73:54);
  /* зима: очаги до первых морозов, вышка не нужна */
  if(!G.demon&&dw<=1){const c=apSpot('hearth'),pr=G.buildings.filter(b=>TYPES[b.type].prod&&b.type!=='fisher'&&b.type!=='farm').length,hc=n('hearth');if(c&&hc<Math.max(1,Math.ceil(pr/5)))add('hearth',hc<1?95:cold?86:76);}
  list.sort((a,b)=>b[1]-a[1]);
  /* на важное копим: то, чего не хватает важному, на остальное не тратим */
  const block={};
  for(const q of list){
    const t=q[0],c=TYPES[t].cost,ks=Object.keys(c);if(ks.some(k=>block[k]))continue;
    if(!canAfford(c)){ks.forEach(k=>{if(R[k]<c[k])block[k]=true;});continue;}
    if(q[1]<90&&ks.some(k=>R[k]-c[k]<(plan[k]||0)*(q[1]<75||fishTime&&dw<=4?1:.45)&&plan[k]))continue;   /* копим на рыбалку или колокол */
    if(q[1]<70&&c.wood&&R.wood-c.wood<stock.wood)continue;
    const at=t==='wall'||t==='trap'?apFence(t):null;if((t==='wall'||t==='trap')&&!at)continue;
    if(apBuild(t,at)){AP.say=t;return;}
  }
}
function apUpdate(dt){
  if(!AP.on)return;
  if(G.over){apSet(false,true);return;}
  AP.ht-=dt;if(AP.ht<=0){AP.ht=apP().tap;try{apHands();}catch(e){console.warn('autopilot',e);}}
  AP.t-=dt;if(AP.t>0)return;
  AP.t=1.1;
  try{apThink();}catch(e){console.warn('autopilot',e);}
}
