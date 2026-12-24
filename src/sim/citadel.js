/* ====================== ЦИТАДЕЛЬ ======================
   С 14-го дня в тумане вырастает вражеская крепость. Раз в четыре дня она поднимается на уровень (до 5), по земле от неё расползается скверна:
   враги на ней лечатся, а постройки работают хуже. Каждую ночь из ворот выходит отряд, со 2-го уровня она роняет на деревню тёмные звёзды.
   Разрушить её можно налётами воздушного корабля (раз в день), башнями, до которых она дотянулась, и касаниями, когда вокруг нет тумана.
   G.cit: {c,r,lv,hp,max,R,d0,up,st: 1 стоит, 2 рушится, t, raid, sq, star, sc}. G.citN — сколько уже пало, G.citD — день последней победы. */
const CIT_FROM=14,CIT_GAP=12,CIT_UP=4,CIT_BOMB=[0,13,20,30,44],CIT_FALL=7;
const citName=()=>G.demon?'Цитадель Рассвета':'Цитадель Тьмы',citHpMax=(l,n)=>Math.round((60+35*(l-1))*Math.pow(1.25,n||0));
const citX=c=>(c.c+.5)*S,citY=c=>(c.r+.5)*S;
function citAt(c,r){const q=G&&G.cit;return !!(q&&Math.abs(c-q.c)<=2&&Math.abs(r-q.r)<=2);}
function citOn(){return !!(G.cit&&G.cit.st===1&&!G.dark);}
function citFight(){return G.demon?G.t>=DAY_S&&G.t<DAY_E:G.t>=NSTART&&G.t<BURN;}
function citPlace(){
  let best=null,bs=-1e9;
  for(let r=3;r<ROWS-3;r++)for(let c=3;c<COLS-3;c++){
    const d=hyp(c-BELL.c,r-BELL.r);if(d<11.5||d>27||!inFog(c*S+20,r*S+20))continue;let sc=-Math.abs(d-(COLS>40?17:15))*1.1+Math.random()*7,ok=true;
    for(let y=r-2;y<=r+2&&ok;y++)for(let x=c-2;x<=c+2;x++){if(waterT[y][x]===1){if(Math.abs(x-c)<2&&Math.abs(y-r)<2)ok=false;sc-=2;}if(buildingAt(x,y)||ruinAt(x,y)||(rockOf(x,y)&&rockOf(x,y).gem))ok=false;if(ramp[y][x])sc-=1;}
    if(!ok||G.buildings.some(b=>hyp(b.c-c,b.r-r)<7)||G.camps.some(k=>!k.dead&&dist(k.x,k.y,c*S,r*S)<240))continue;if(sc>bs){bs=sc;best=[c,r];}}
  return best;
}
/* рассвет: появление, рост, скверна. Возвращает строку для утреннего сообщения */
function citDawn(){
  const c=G.cit,d=G.day;
  if(!c){
    if(ADM.peace||d<CIT_FROM||d-(G.citD||-99)<CIT_GAP||isBossDay(d)||G.transformDay===d||G.fateP)return '';
    const p=citPlace();if(!p)return '';const n=G.citN|0,l=n?2:1,m=citHpMax(l,n);
    for(let y=p[1]-2;y<=p[1]+2;y++)for(let x=p[0]-2;x<=p[0]+2;x++)if(decor[y][x])cutDecor(x,y);
    G.cit={c:p[0],r:p[1],lv:l,hp:m,max:m,R:3,d0:d,up:d,st:1,t:0,raid:0,sq:0,star:null,sc:0};navDirty();AUD.play('boom',{rate:.35});CV.shake=Math.max(CV.shake,1);
    return ' Земля раскололась: в тумане выросла '+citName()+'! Скверна поползёт к деревне. Готовьте воздушный налёт на рынке.';
  }
  if(c.st!==1)return '';
  c.R=Math.min(Math.max(3,hyp(c.c-BELL.c,c.r-BELL.r)-3.5),c.R+.65+.14*c.lv);c.hp=Math.min(c.max,c.hp+c.max*.05);
  if(d-c.up>=CIT_UP&&c.lv<5){c.up=d;c.lv++;const m=citHpMax(c.lv,G.citN|0);c.hp+=m-c.max;c.max=m;c.t=0;AUD.play('boom',{rate:.45});return ' '+citName()+' выросла до '+c.lv+'-го уровня.'+(c.lv===2?' Теперь она роняет на деревню тёмные звёзды: сбивайте их касаниями.':'');}
  return '';
}
function citIn(x,y){const c=G.cit;return !!(c&&c.st===1&&dist(x,y,citX(c),citY(c))<c.R*S&&!auraAt('lantern',x,y));}
function citMul(b){return citIn(ex(b),bcy(b))?.6:1;}   /* добыча на осквернённой земле */
function citQuota(){return (citOn()?.9:1)*(G.citD&&G.day-G.citD<3?.7:1);}
/* ---------- урон ---------- */
function citHit(d,big){
  const c=G.cit;if(!c||c.st!==1)return;c.hp-=d;c.fl=.15;if(big){popText(citX(c),citY(c)-90,'-'+Math.round(d),'#ffe08a');}
  if(c.hp>0)return;c.hp=0;c.st=2;c.t=0;c.star=null;AUD.play('collapse');AUD.play('boom',{rate:.4});CV.shake=2;
  toast(citName()+' рушится!','good',4000);G.mobs.slice().forEach(m=>{if(!m.dead&&!m.guard&&dist(m.x,m.y,citX(c),citY(c))<c.R*S)killMob(m,true);});
}
function citFallen(){
  const c=G.cit;G.cit=null;G.citN=(G.citN|0)+1;G.citD=G.day;navDirty();const coin=120+15*G.day,mt=100+10*G.day;G.res.coin+=coin;G.res.wood+=mt;G.res.stone+=mt;RARES.forEach(k=>{G.res[k]=(G.res[k]||0)+8;});G.boonNext=1;
  AUD.play('bellToll');AUD.play('bless');fxPulse(citX(c),citY(c),520,'#ffe9a0');G.buildings.forEach(b=>{b.hp=Math.min(b.maxHp,b.hp+b.maxHp*.3);});
  toast(citName()+' пала! Скверна исчезла, постройки окрепли. Добыча: +'+coin+' монет, +'+mt+' дерева и камня, по 8 каждого особого ресурса. На рассвете вас ждёт дар, а три ночи врагов будет меньше.','good',9000);
}
/* ---------- налёт ---------- */
function citCost(){return {wood:30+2*G.day,stone:30+3*G.day,coin:15};}
const CIT_OBS=6;   /* обсидиан в бомбах: удар в полтора раза сильнее */
function citRaid(plus){
  const c=G.cit,k=citCost();if(plus)k.obsid=CIT_OBS;if(!citOn()||!airOpen()||c.raid===G.day||!canAfford(k))return false;if(!ADM.free)pay(k);c.raid=G.day;
  const d=airDock0(),a=Math.atan2(c.r+.5-d[1],c.c+.5-d[0]);airLaunch({k:'c',n:citName(),flag:flagOf(),T:airT(22),lv:shipLv(),a:a,obs:plus?1:0});G.air.a=a;return true;
}
function airDock0(){const b=G.buildings.find(q=>q.type==='market')||BELLB_();return b?[b.c+bs(b)/2,b.r+bs(b)/2]:[BELL.c+.5,BELL.r+.5];}
function citBombs(a){const c=G.cit;if(!c||c.st!==1)return;for(let i=0;i<5+2*a.lv;i++)dust(citX(c)+rnd(-60,60),citY(c)+rnd(-50,50),i%2?'#ff8a2a':'#6a5a4a',12,rnd(0,2.5));fxPulse(citX(c),citY(c),130,'#ffb070');AUD.play('boom');if(onView(c.c,c.r,4))CV.shake=Math.max(CV.shake,1);citHit(CIT_BOMB[a.lv||1]*(a.obs?1.5:1),1);}
/* ---------- шаг ---------- */
function updateCit(dt){
  const c=G.cit;if(!c)return;c.t+=dt;if(c.fl>0)c.fl-=dt;const x=citX(c),y=citY(c);
  if(c.st===2){if(Math.random()<dt*9){dust(x+rnd(-80,80),y+rnd(-60,60),Math.random()<.5?'#6a5a4a':'#c58bff',12,rnd(0,3));CV.shake=Math.max(CV.shake,onView(c.c,c.r,6)?.6:.2);}if(c.t>=CIT_FALL)citFallen();return;}
  G.mobs.forEach(m=>{if(!m.dead&&!m.guard&&m.hp<m.maxHp&&citIn(m.x,m.y))m.hp=Math.min(m.maxHp,m.hp+m.maxHp*.012*dt);});
  G.buildings.forEach(b=>{if(isTw(b)&&!(b.stun>0)&&rectDist(b,x,y)<towerRange(b)+70&&G.villagers.some(v=>v.job===b.id&&v.state==='tower')){b.citT=(b.citT||0)-dt;if(b.citT<=0){b.citT=1.4;fxShot({x1:ex(b),y1:bcy(b),h1:58,x2:x+rnd(-30,30),y2:y+rnd(-20,30),h2:70,life:.2,col:'#ffe9a0',big:b.type==='ballista'});citHit(b.type==='ballista'?1:.45);}}});
  if(c.st!==1)return;const on=citFight()&&G.transformDay!==G.day&&!ADM.peace;
  if(on&&c.sq!==G.day&&G.t>(G.demon?DAY_S:NSTART)+6){c.sq=G.day;const L=['rot','gnaw','shade','shield','golem','necro'],n=1+c.lv;for(let i=0;i<n;i++)spawnMob(aiSeason(L[Math.min(L.length-1,Math.floor(Math.random()*(1.5+c.lv)))]),{x:x+rnd(-70,70),y:y+90+rnd(0,30)});sfxAt('nightfall',x,y);}
  /* тёмная звезда: шесть секунд на то, чтобы сбить её тремя касаниями */
  const s=c.star;
  if(s){s.t+=dt;if(AP.on)s.hp-=dt*.47;if(s.hp<=0){dust(s.x,s.y,'#c58bff',22,2);c.star=null;}
    else if(s.t>=s.T){c.star=null;fxPulse(s.x,s.y,80,'#c58bff');dust(s.x,s.y,'#6a4a8a',26);AUD.play('boom');if(onView(s.x*U,s.y*U,0))CV.shake=Math.max(CV.shake,.8);G.buildings.slice().forEach(b=>{const d=rectDist(b,s.x,s.y);if(d<62&&b.type!=='trap')hitBuilding(b,b.maxHp*(b.type==='bell'?.06:d<8?.55:.22));});}}
  else if(on&&c.lv>1&&G.t<BURN-8){c.sc=(c.sc||9)-dt;if(c.sc<=0){c.sc=26-3*c.lv+rnd(0,6);const l=G.buildings.filter(b=>b.type!=='wall'&&b.type!=='trap'&&!inDome(b)),b=l[Math.floor(Math.random()*l.length)];if(b){c.star={x:ex(b),y:bcy(b),t:0,T:6,hp:3};sfxAt('orb',ex(b),bcy(b));if(!G.seen.dstar){G.seen.dstar=true;toast('Тёмная звезда! Она падает в светящийся круг. Сбейте её тремя касаниями.','bad',5600);}}}}
  if(AP.on&&!G.air&&c.raid!==G.day){c.ap=(c.ap||0)-dt;if(c.ap<=0){c.ap=6;if(shipLv()<4){const s=shipCost(shipLv()+1);if(canAfford(s)&&apKeep(s,{wood:120,stone:100,coin:80})){shipUp();return;}}const k=citCost();if(canAfford(k)&&apKeep(k,{wood:90,stone:80,coin:60}))citRaid(G.res.obsid>=16);}}
}
const starPos=s=>{const c=G.cit,k=clamp(s.t/s.T,0,1),e=k*k;return [citX(c)*U+(s.x-citX(c))*U*Math.min(1,k*1.25),7.5*(1-e)+.5,citY(c)*U+(s.y-citY(c))*U*Math.min(1,k*1.25)];};
/* касания: звезда, затем сама крепость */
function citTapStar(cx,cy){
  const s=G.cit&&G.cit.star;if(!s)return false;const p=starPos(s),q=project(p[0],p[1],p[2]),g=project(s.x*U,.2,s.y*U);if(Math.min(Math.hypot(q.x-cx,q.y-cy),Math.hypot(g.x-cx,g.y-cy))>52)return false;
  s.hp-=1;AUD.play('hit');popText(s.x,s.y-60,s.hp>.01?'Ещё '+Math.ceil(s.hp):'Сбита!','#e2c8ff');dust(s.x,s.y,'#c58bff',6,2);return true;
}
function citTap(cx,cy){
  const c=G.cit;if(!c||c.st!==1)return false;const a=project(c.c+.5,.4,c.r+.5),b=project(c.c+.5,2.4+c.lv*.9,c.r+.5),w=Math.max(34,Math.abs(project(c.c+2.6,.4,c.r+.5).x-a.x));if(Math.abs(cx-a.x)>w||cy>a.y+w*.6||cy<b.y)return false;
  if(ADM.reveal||!inFog(citX(c),citY(c))){citHit(.5);AUD.play('hit');dust(citX(c)+rnd(-40,40),citY(c)+rnd(-20,30),'#8a7a9a',5,rnd(.3,2));return true;}
  AUD.play('select');toast(citName()+', уровень '+c.lv+', прочность '+Math.ceil(c.hp)+' из '+c.max+'. Отправьте налёт из окна «Воздушный караван» на рынке.','warn',5000);return true;
}
