/* ---------- автопилот: ИИ играет за игрока ----------
   Раз в ~1,5 игровой секунды принимает одно решение: ремонт, герои, исследования, улучшения, стройка.
   Использует те же функции, что и игрок (tryBuild, repairB, upgradeB, makeHero, queueUpg), поэтому все правила игры соблюдаются.
   Игрок может в любой момент вмешиваться руками или выключить режим (кнопка в админ-панели). */
const AP={on:false,t:0};
function apSet(v,quiet){
  AP.on=!!v;AP.t=2;
  const b=document.querySelector('[data-act="auto"]');if(b)b.classList.toggle('on',AP.on);
  const lb=$('apLbl');if(lb)lb.textContent=AP.on?'Выключить ИИ':'Включить ИИ';
  if(!quiet&&G){
    AUD.play(AP.on?'resume':'pause');
    toast(AP.on?'Автопилот включён: деревней управляет ИИ. Отключается там же, в админ-панели.':'Автопилот выключен','good',3200);
  }
}
function apToggle(){if(!running||!G||G.over)return;apSet(!AP.on);}
function apCnt(t){let n=0;G.buildings.forEach(b=>{if(b.type===t)n++;});return n;}
function apKeep(c,k){return Object.keys(c).every(r=>G.res[r]-c[r]>=((k&&k[r])||0));}
/* подбор места: башни кольцом вокруг колокола и подальше друг от друга, остальное компактно рядом с колоколом */
function apSpot(type){
  const n=TYPES[type].size||1,tw=type==='tower'||type==='ballista'||type==='frost'||type==='trap',rMax=tw?10:9,rMin=tw?4:2;
  const towers=G.buildings.filter(b=>b.type===type);
  let best=null,bs=-1e9;
  for(let r=Math.max(1,BELL.r-rMax);r<=Math.min(ROWS-1-n,BELL.r+rMax);r++)for(let c=Math.max(1,BELL.c-rMax);c<=Math.min(COLS-1-n,BELL.c+rMax);c++){
    const dx=c+n/2-BELL.c-0.5,dy=r+n/2-BELL.r-0.5,d=Math.sqrt(dx*dx+dy*dy);
    if(d<rMin||d>rMax||!canPlace(c,r,n,type)||fogCells(c,r,n))continue;
    let sc;
    if(tw){let md=99;towers.forEach(t=>{md=Math.min(md,Math.abs(t.c-c)+Math.abs(t.r-r));});sc=Math.min(md,7)*3-Math.abs(d-(type==='trap'?8.5:type==='frost'?6:type==='ballista'?5:6.5))*1.2;}
    else sc=-d*1.4;
    let nb=0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(a=>{if(buildingAt(c+a[0],r+a[1]))nb++;});
    sc-=nb*0.4;sc+=Math.random()*1.5;
    if(sc>bs){bs=sc;best=[c,r];}
  }
  return best;
}
function apBuild(type){
  const sp=apSpot(type);if(!sp)return false;
  const before=G.buildings.length,m=G.mode;
  G.mode=type;tryBuild(sp[0],sp[1]);G.mode=m;
  return G.buildings.length>before;
}
const AP_RESEARCH=['rapid','armor','fire','tools','sight','stonewall'];
function apThink(){
  const P=G.villagers.length,cap=popCap(),D=G.day,night=isEvening(G.t);
  const towers=apCnt('tower');
  /* книги у каравана: всё, что по карману */
  const cv=G.caravan;
  if(cv&&cv.state==='stay'){const i=cv.offers.findIndex(o=>o.kind==='book'&&o.left>0&&!hasBook(o.book)&&G.res.coin>=o.take.coin+15);if(i>=0){cvDeal(i);return;}}
  const hold=cv&&cv.state!=='out'&&towers>=2&&cv.offers.some(o=>o.kind==='book'&&o.left>0&&!hasBook(o.book))?90:0;   /* купец с книгой рядом: копим монеты */
  /* 1. ремонт самого побитого здания */
  let worst=null,wr=1;
  G.buildings.forEach(b=>{const r=b.hp/b.maxHp;if(r<wr){wr=r;worst=b;}});
  /* чинит только заметные повреждения и не тратит последнее дерево: иначе мелкий ремонт съедает всю экономику */
  if(worst){
    const c=repairCost(worst),crit=(worst.type==='bell'||isTw(worst))?0.55:0.35;
    if(c&&canAfford(c)&&(wr<crit||(wr<0.7&&apKeep(c,{wood:30,stone:30})))){repairB(worst);return;}
  }
  /* 2. герои: сначала паладин, потом колдун */
  const bar=G.buildings.filter(b=>b.type==='barracks'||b.type==='roost');
  for(let i=0;i<bar.length;i++){
    const b=bar[i];if(heroCount(b)>=heroCap(b))continue;
    const hasPal=G.heroes.some(h=>h.home===b.id&&h.kind==='paladin'),hw=G.heroes.some(h=>h.home===b.id&&h.kind==='hawk'),kind=b.type==='roost'?(!hw?'hawk':['drake','griff','hawk'].find(k=>hasBook(HERO[k].book))):hasPal?'mage':'paladin',c=HERO[kind].cost;
    if(canAfford(c)&&apKeep(c,{wood:10,stone:10,coin:hold})){makeHero(kind,b);return;}
  }
  /* 3. исследования в академиях (когда уже есть минимальная защита) */
  if(towers>=2){
    const ac=G.buildings.filter(b=>b.type==='academy');
    for(let i=0;i<ac.length;i++){
      const a=ac[i];if((a.queue||[]).length>=2)continue;
      for(let j=0;j<AP_RESEARCH.length;j++){
        const k=AP_RESEARCH[j],u=UPG[k];if(!u||effLv(k)>=u.max)continue;
        const o=pendingIn(k);if(o&&o!==a)continue;
        const c=rsCost(k);
        if(canAfford(c)&&apKeep(c,{wood:25,stone:25,coin:hold})){queueUpg(k,a);return;}
      }
    }
  }
  /* 4. улучшение зданий уровнем, пока есть запас */
  if(D>=3){
    const cand=G.buildings.filter(b=>b.type!=='bell'&&b.lvl<3&&!noUp(b)).sort((a,b)=>(isTw(a)?0:1)-(isTw(b)?0:1)||a.lvl-b.lvl);
    for(let i=0;i<cand.length;i++){const c=upCost(cand[i]);if(c&&canAfford(c)&&apKeep(c,{wood:50,stone:50,coin:hold})){upgradeB(cand[i]);return;}}
  }
  if(G.plague){const v=plagueSick().filter(v=>v.state!=='hide'&&v.state!=='tower').sort((a,b)=>a.plg-b.plg)[0];if(v&&G.res[G.demon?'coin':'food']>=plagueCost())plagueHeal(v);}
  if(G.fate&&G.fate.id==='meteor'&&G.fate.hit)meteorHit(G.fate);
  if(G.fate&&G.fate.id==='quake'&&G.fate.ore.length)oreHit(G.fate,G.fate.ore[0]);
  {const b=BELLB_();if(ringReady()&&ringNear()>=4)ringBell();if(b&&towers>=4&&b.lvl<BELL_MAX){const c=upCost(b);if(canAfford(c)&&apKeep(c,{wood:60,stone:60,coin:hold})){upgradeB(b);return;}}}
  /* 5. стройка: список нужд с приоритетами; сначала дерево и еда, потом жильё, камень и башни */
  const cnt={},list=[];
  ['house','wood','stone','farm','market','barracks','academy'].forEach(t=>{cnt[t]=apCnt(t);});
  let slots=0;G.buildings.forEach(b=>{slots+=TYPES[b.type].slots||0;});
  const food=G.res.food,rw=G.res.wood,rs=G.res.stone,unemp=P-slots;
  const wantFarm=food<40||D>=2?Math.max(1,Math.ceil(P/12))+(food<20?1:0):0;   /* запаса еды в начале хватает: сначала дерево и камень */
  const wantWood=Math.max(2,Math.ceil(P/5))+(rw<30?1:0);
  const wantStone=Math.max(1,Math.ceil(P/10))+(rs<30?1:0);
  const wantMarket=D>=3?Math.max(1,Math.ceil(P/15)):0;
  if(cnt.wood<wantWood)list.push(['wood',cnt.wood<1?110:(cnt.wood<2?106:70+(rw<30?20:0))]);
  if(!G.demon&&cnt.farm<wantFarm)list.push(['farm',cnt.farm<1?98:72+(food<20?25:0)]);
  if(cnt.stone<wantStone)list.push(['stone',cnt.stone<1?100:60+(rs<30?20:0)]);
  const free=cap-P;
  if(cnt.house<20&&unemp<=0){if(free<=0)list.push(['house',92]);else if(free<=1)list.push(['house',70]);else if(free<=3)list.push(['house',45]);}
  const wantTower=Math.min(30,2+Math.floor(D*1.2)),maxArch=Math.max(2,Math.floor(P*0.5));
  if(towers<Math.min(wantTower,maxArch)&&cnt.wood>=1)list.push(['tower',towers<2?94:66+(night?15:0)]);
  if(!lockedType('ballista')&&towers>=3&&apCnt('ballista')<Math.min(6,1+Math.floor(D/4))&&towers+apCnt('ballista')<maxArch)list.push(['ballista',64]);
  if(!lockedType('frost')&&towers>=2&&apCnt('frost')<Math.min(6,1+Math.floor(D/4)))list.push(['frost',63]);
  if(!lockedType('roost')&&towers>=2&&apCnt('roost')<(D>=14?2:1))list.push(['roost',61]);
  if(D>=4&&towers>=4&&apCnt('trap')<Math.min(10,D))list.push(['trap',28]);
  if(cnt.market<wantMarket)list.push(['market',30]);
  if(D>=3&&cnt.barracks<(D>=16?3:(D>=8?2:1))&&towers>=2)list.push(['barracks',D>=8?62:45]);
  if(D>=2&&!lockedType('academy')&&cnt.academy<(D>=12?2:1)&&towers>=2)list.push(['academy',42]);
  if(G.snow>0.3){const ec=G.buildings.filter(b=>TYPES[b.type].prod).length,hc=apCnt('hearth');if(hc<1+Math.floor(ec/6))list.push(['hearth',hc<1?88:55]);}   /* зимой нужны очаги */
  list.sort((a,b)=>b[1]-a[1]);
  /* на важное копим: ресурсы, которых не хватает для более важной постройки, тратить на остальное нельзя;
     но то, что их не использует, строить можно (иначе нехватка камня вечно блокировала бы дома) */
  const blocked={};
  for(let i=0;i<list.length;i++){
    const t=list[i][0],c=TYPES[t].cost,keys=Object.keys(c);
    if(keys.some(k=>blocked[k]))continue;
    if(!canAfford(c)){keys.forEach(k=>{if(G.res[k]<c[k])blocked[k]=true;});continue;}
    if(apBuild(t))return;
  }
}
function apUpdate(dt){
  if(!AP.on)return;
  if(G.over){apSet(false,true);return;}
  AP.t-=dt;if(AP.t>0)return;
  AP.t=1.5;
  try{apThink();}catch(e){console.warn('autopilot',e);}
}
