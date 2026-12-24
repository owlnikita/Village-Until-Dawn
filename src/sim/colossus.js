/* ====================== ИСПОЛИНЫ ======================
   Каменный колосс, гигантская паучиха и червь. В обычной игре приходят с 11-го дня раз в несколько ночей (о госте узнаём утром),
   за тьму призываются дорого. Колосс и паучиха пользуются приёмами боссов (bossStep: пять касаний сбивают замах).
   Червь живёт сам: под землёй его нет в G.mobs, и достать его нельзя. m.w: {st, t, n — сколько раз вынырнул, x,y — откуда ползёт, tx,ty — куда}. */
Object.assign(MOBS,{
  titan:{n:'Каменный колосс',hp:660,sp:18,dmg:32,rate:2.4,r:24,coin:55,boss:true,splash:44,col:1,res:{arrow:.75}},
  arach:{n:'Гигантская паучиха',hp:430,sp:28,dmg:19,rate:1.1,r:22,coin:50,boss:true,col:1},
  worm:{n:'Червь',hp:620,sp:70,dmg:38,rate:9,r:20,coin:55,boss:true,col:1},
  spid:{n:'Паучонок',hp:8,sp:44,dmg:3,rate:.8,r:6,coin:0,prefV:true}
});
Object.assign(FLOCK,{titan:13,arach:11,worm:12,spid:.4});
Object.assign(NEWS,{titan:'Каменный колосс! Бьёт по площади, а погибнув, рассыплется на големов. Пять касаний во время замаха сбивают удар.',arach:'Гигантская паучиха! Паутина глушит башни. Сбивайте замах касаниями и добивайте паучат.',worm:'Червь! Он бьёт из-под земли три раза, а потом утащит постройки за собой. Убейте его, пока он снаружи, или прогоните набатом.'});
Object.assign(CASTS,{web:'паутина'});
const COLS_={titan:{from:12,bio:[0,3,6],h:'Осадный колосс',bk:['slam'],p:'Каменный колосс'},arach:{from:11,bio:[2,5],h:'Боевая паучиха',bk:['web'],p:'Гигантская паучиха'},worm:{from:13,bio:[1,4],h:'Ручной червь',p:'Червь'}};
const WORM_R=62,WORM_UP=2.6,WORM_EAT=60;
/* первый шаг жизни исполина */
function colInit(m){m.ci0=1;const c=COLS_[m.type];m.nm=G.demon?c.h:c.p;if(c.bk){m.bk=c.bk;m.ccd=3.5;}}
/* true — обычный ход монстра не нужен */
function colMob(m,dt){
  if(!m.ci0)colInit(m);
  if(m.type==='worm'){if(!m.w)wormDig(m,1);return true;}
  bigStep(m,dt);m.stp=(m.stp||0)-dt;if((m.type==='titan'||m.type==='pyre')&&m.stp<=0&&!(m.cast>0)&&!(m.dizzy>0)){m.stp=1.15;sfxAt('boom',m.x,m.y,.22);dust(m.x+rnd(-8,8),m.y,'#b59a72',5);if(onView(m.x*U,m.y*U,0))CV.shake=Math.max(CV.shake,.10);}
  if(m.type==='arach'){const k=m.hp/m.maxHp<.34?2:m.hp/m.maxHp<.67?1:0;if(k>(m.br|0)){m.br=k;brood(m,3);}}
  return false;
}
function brood(m,n){for(let i=0;i<n;i++){const s=spawnMob('spid',m);s.by=-1;colDark(s);}dust(m.x,m.y,'#c9a0e8',12);sfxAt('orb',m.x,m.y);}
function colDark(s){if(G.dark){s.hp=s.maxHp=Math.round(s.maxHp*DKT.hp*(1+DKT.day*G.day));s.dm*=DKT.dm;}}
function castWeb(m){const l=G.buildings.filter(b=>(isTw(b)||b.type==='frost')&&!(b.stun>0)&&!inDome(b)).map(b=>[rectDist(b,m.x,m.y),b]).filter(q=>q[0]<210).sort((a,b)=>a[0]-b[0]).slice(0,3);
  l.forEach(q=>{const b=q[1];b.stun=7;b.web=1;fxShot({x1:m.x,y1:m.y,h1:26,x2:ex(b),y2:bcy(b),h2:30,life:.3,col:'#f4f0ff'});popText(ex(b),b.r*S-8,'Паутина','#e8e0ff');});if(l.length)sfxAt('arrow',m.x,m.y);}
function colKill(m){
  bigKill(m);
  if(m.type==='titan'){for(let i=0;i<3;i++){const g=spawnMob('golem',{x:m.x+(i-1)*22,y:m.y+rnd(-8,8)});g.by=-1;g.hp=g.maxHp=Math.round(g.maxHp*.55);colDark(g);}popText(m.x,m.y-50,'Рассыпался!','#ffd9a0');sfxAt('collapse',m.x,m.y);if(onView(m.x*U,m.y*U,0))CV.shake=Math.max(CV.shake,.6);}
  else if(m.type==='arach')brood(m,3);
  else if(m.type==='worm'){dust(m.x,m.y,'#b98a5a',26);sfxAt('collapse',m.x,m.y);}
}
/* ---------- червь ---------- */
function wormTarget(m){
  const D=G.dark,b0=D&&D.tgt?getB(D.tgt):null,l=G.buildings.filter(b=>b.type!=='trap'&&b.type!=='wall'&&b.type!=='bell');if(b0&&(m.w?m.w.n:0)<3)return b0;
  if(!l.length)return BELLB_();const n=m.w?m.w.n:0,s=l.map(b=>[dist(m.x,m.y,ex(b),bcy(b))*(n?1:.8)-l.reduce((a,o)=>a+(o!==b&&dist(ex(o),bcy(o),ex(b),bcy(b))<70?14:0),0)+rnd(0,90),b]).sort((p,q)=>p[0]-q[0]);
  return s[Math.min(s.length-1,n===0?0:Math.floor(Math.random()*4))][1];
}
function wormDig(m,first){
  const w=m.w||(m.w={n:0});if(!G.worms)G.worms=[];if(G.worms.indexOf(m)<0)G.worms.push(m);   /* из G.mobs его уберёт updateWorms: здесь список ещё могут обходить */
  const b=wormTarget(m);if(!b){m.gone=1;const i=G.mobs.indexOf(m);if(i>=0)G.mobs[i].dead=true;return;}w.st='under';w.t=0;w.x=m.x;w.y=m.y;const a=Math.random()*6.283;w.tx=clamp(ex(b)+Math.cos(a)*17,20,W-20);w.ty=clamp(bcy(b)+Math.sin(a)*15,20,H-20);w.T=Math.max(first?2.2:1.9,Math.min(6,dist(m.x,m.y,w.tx,w.ty)/(m.def.sp*(G.dark&&G.dark.rage>0?1.45:1))));
}
function wormStrike(m){
  const d=m.def.dmg*m.dm;dust(m.x,m.y,'#b98a5a',34);fxPulse(m.x,m.y,WORM_R,'#ffb070');sfxAt('boom',m.x,m.y);if(onView(m.x*U,m.y*U,1))CV.shake=Math.max(CV.shake,.75);
  G.buildings.slice().forEach(b=>{const r=rectDist(b,m.x,m.y);if(b.type!=='trap'&&r<=WORM_R)hitBuilding(b,d*(b.type==='bell'?.6:1)*(1-r/(WORM_R*2)));});
  G.heroes.forEach(h=>{if(!h.dead&&!h.in&&!flyH(h)&&dist(h.x,h.y,m.x,m.y)<WORM_R)hitHero(h,d*.7);});G.villagers.slice().forEach(v=>{if(v.state!=='hide'&&v.state!=='tower'&&dist(v.x,v.y,m.x,m.y)<WORM_R*.7)hitVillager(v,d*.5);});
}
function wormSwallow(m){
  (G.holes=G.holes||[]).push({x:m.x,y:m.y,t:0});dust(m.x,m.y,'#8a6a48',40);sfxAt('collapse',m.x,m.y);if(onView(m.x*U,m.y*U,1))CV.shake=Math.max(CV.shake,1);if(ADM.god)return;
  const l=G.buildings.filter(b=>!inDome(b)&&rectDist(b,m.x,m.y)<=WORM_EAT).sort((a,b)=>(dkMain(b)?0:100)+rectDist(b,m.x,m.y)-(dkMain(a)?0:100)-rectDist(a,m.x,m.y)).sort((a,b)=>rectDist(a,m.x,m.y)+(dkMain(a)?0:60)-rectDist(b,m.x,m.y)-(dkMain(b)?0:60));let n=0;
  for(const b of l){if(b.type==='bell'){hitBuilding(b,b.maxHp*.2);continue;}if(n>=3)break;n++;dust(ex(b),bcy(b),'#9a8a6a',16);destroyB(b);if(G.over||(G.dark&&G.dark.over))return;}
  if(n&&!G.dark)toast('Червь утащил под землю '+(n===1?'постройку':n+' постройки')+' и ушёл.','bad',4200);
}
function updateWorms(dt){
  if(G.holes){G.holes.forEach(h=>{h.t+=dt;});G.holes=G.holes.filter(h=>h.t<26);}
  const L=G.worms;if(!L||!L.length)return;
  for(const m of L){
    const w=m.w;if(m.dead||m.gone)continue;w.t+=dt;
    if(w.st==='under'){
      const mi=G.mobs.indexOf(m);if(mi>=0)G.mobs.splice(mi,1);
      if(!G.demon&&!G.dark&&(G.t>=BURN||G.t<NSTART)){m.gone=1;continue;}   /* рассвет: уходит в глубину */
      const k=Math.min(1,w.t/w.T);m.x=w.x+(w.tx-w.x)*k;m.y=w.y+(w.ty-w.y)*k;w.q=(w.q||0)-dt;if(w.q<=0){w.q=.16;dust(m.x+rnd(-7,7),m.y+rnd(-5,5),'#a9855c',3);}
      if(k>=1){w.st='rise';w.t=0;w.n++;m.fear=0;m.target=null;G.mobs.push(m);w.hit=0;}
    }else if(w.st==='rise'){m.x=w.tx;m.y=w.ty;if(!w.hit&&w.t>.32){w.hit=1;wormStrike(m);if(G.over||(G.dark&&G.dark.over))return;}if(w.t>=.75){w.st='up';w.t=0;}}
    else if(w.st==='up'){m.x=w.tx;m.y=w.ty;if(m.fear>0){m.fear=0;popText(m.x,m.y-60,'Спугнули!','#ffe08a');if(w.n<3){w.st='dive';w.t=0;}else{m.gone=1;const i=G.mobs.indexOf(m);if(i>=0)G.mobs.splice(i,1);dust(m.x,m.y,'#a9855c',20);}continue;}
      if(w.t>=WORM_UP){w.st=w.n>=3?'gulp':'dive';w.t=0;}}
    else if(w.st==='dive'){if(w.t>=.8)wormDig(m);}
    else if(w.st==='gulp'){if(!w.eat&&w.t>=1.45){w.eat=1;wormSwallow(m);if(G.over||(G.dark&&G.dark.over))return;}if(w.t>=1.9){m.gone=1;const i=G.mobs.indexOf(m);if(i>=0)G.mobs.splice(i,1);}}
  }
  G.worms=L.filter(m=>!m.dead&&!m.gone);
}
/* ---------- приход в обычной игре ---------- */
function colRoll(){
  const d=G.day;G.col=null;if(d<11||ADM.peace||isBossDay(d)||omen('calm')||omen('duel')||G.transformDay===d||d-(G.colD||0)<3||(d-(G.colD||0)<6&&Math.random()>.5))return '';
  const w={};for(const k in COLS_)if(d>=COLS_[k].from){const q=colShare(k);if(q>0)w[k]=q*(G.colL===k?.4:1);}const k=aiPick(w);if(!k)return '';G.col={type:k,day:d,done:0};G.colD=d;G.colL=k;return ' Земля гудит: '+(G.demon?'сегодня':'ночью')+' '+BIOMES[colLand(k)].from+' придёт '+(G.demon?COLS_[k].h:COLS_[k].p).toLowerCase()+'!';
}
/* каждый исполин живёт в своих землях: чем больше их вокруг деревни, тем чаще он приходит; нет таких земель — нет и его */
function colShare(k){let q=0;COLS_[k].bio.forEach(b=>{q+=(WORLD.near[b]||0)+(WORLD.list.indexOf(b)>=0?.10:0);});return q;}
function colLand(k){return COLS_[k].bio.slice().sort((a,b)=>(WORLD.near[b]||0)+(WORLD.list.indexOf(b)>=0?.1:0)-(WORLD.near[a]||0)-(WORLD.list.indexOf(a)>=0?.1:0))[0];}
function colPoint(k){   /* точка в тумане на его земле, поближе к деревне, но не у самых стен */
  const l=[],bx=BELL.c,by=BELL.r;let far=0;G.buildings.forEach(b=>{far=Math.max(far,Math.hypot(b.c-bx,b.r-by));});
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){if(COLS_[k].bio.indexOf(bioAt(c,r))<0||waterT[r][c]===1)continue;const d=Math.hypot(c-bx,r-by);if(d<Math.max(6.5,far+2.8)||!inFog(c*S+20,r*S+20))continue;l.push([d+Math.random()*7,c,r]);}
  if(!l.length)return aiPoint(Math.floor(Math.random()*8));l.sort((p,q)=>p[0]-q[0]);const q=l[Math.floor(Math.random()*Math.min(12,l.length))];return {x:q[1]*S+20,y:q[2]*S+20};}
function colOn(){return !!(G.col&&G.col.day===G.day);}
function updateCol(){
  const c=G.col;if(!c||c.done||c.day!==G.day)return;const on=G.demon?G.t>=DAY_S+12&&G.t<DAY_E-10:G.t>=NSTART+7&&G.t<BURN-12;if(!on)return;c.done=1;
  const n=G.day>=32?2:1;for(let i=0;i<n;i++)spawnMob(c.type,colPoint(c.type));AUD.play('boom',{rate:.4});AUD.play('nightfall');
}
