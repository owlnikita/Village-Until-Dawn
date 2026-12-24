/* ====================== ВРАГИ СВОЕЙ ЗЕМЛИ ======================
   У каждой земли, кроме луга, есть свой обычный враг: с 5-го дня он понемногу заменяет в отрядах гнильцов, шипогрызов и теней (locSwap).
   Ещё четыре исполина пользуются тем же ходом, что и колосс с паучихой (COLS_, bossStep). Их приёмы и смерть описаны здесь. */
Object.assign(MOBS,{
  hound:{n:'Угольный пёс',hp:16,sp:52,dmg:4,rate:.9,r:8,coin:3,prefV:true,res:{frost:1.8}},
  spore:{n:'Споровик',hp:25,sp:22,dmg:5,rate:1.2,r:8,coin:3},
  facet:{n:'Осколыш',hp:22,sp:25,dmg:6,rate:1.3,r:8,coin:4,face:3},
  scarab:{n:'Скарабей',hp:22,sp:30,dmg:5,rate:1.1,r:8,coin:3,dig:true},
  drown:{n:'Болотник',hp:24,sp:20,dmg:6,rate:1.3,r:9,coin:3,again:true},
  frostb:{n:'Вьюжник',hp:17,sp:22,dmg:4,rate:2.6,r:8,coin:4,range:100,res:{frost:.2}},
  reaper:{n:'Жнец полей',hp:690,sp:27,dmg:26,rate:1.5,r:18,coin:55,boss:true,col:1,res:{arrow:.85}},
  pyre:{n:'Огненный великан',hp:780,sp:23,dmg:28,rate:2,r:22,coin:55,boss:true,col:1,res:{frost:1.6,arrow:.85}},
  myco:{n:'Грибной король',hp:820,sp:21,dmg:24,rate:1.9,r:22,coin:55,boss:true,col:1},
  prism:{n:'Хрустальный страж',hp:600,sp:23,dmg:30,rate:1.9,r:20,coin:55,boss:true,col:1}
});
Object.assign(FLOCK,{reaper:12,pyre:13,myco:12,prism:12});
Object.assign(NEWS,{hound:'Угольные псы! От их укусов загораются постройки. Огонь гаснет сам, дождь тушит его сразу. Холод бьёт по ним почти вдвое сильнее.',
  spore:'Споровик лопается облаком: лечит своих и усыпляет башни рядом. Убивайте его подальше от стен.',facet:'Осколыш покрыт гранями: первые три удара отскакивают. Сбивайте их касаниями.',
  scarab:'Скарабей идёт под песком: проходит под стенами и шипами, и там его почти не ранить. Наружу он вылезает у самой постройки.',drown:'Болотник поднимается второй раз. Если добить его огнём, он уже не встанет.',
  frostb:'Вьюжник бросает снежки, и постройки покрываются льдом. Лёд можно разбить касанием.',
  reaper:'Жнец полей! Взмахнув косой, он переносится к самой беззащитной постройке. Пять касаний во время замаха его остановят.',pyre:'Огненный великан! Всё, что рядом с ним, загорается. Холод ранит его сильнее, а в дождь он горит слабее.',
  myco:'Грибной король! Если дать ему передышку, он залечивает раны. Бейте без остановки и сбивайте призыв.',prism:'Хрустальный страж! Щит гасит почти весь урон. Шесть касаний разобьют грани, но через время щит вернётся.'});
Object.assign(CASTS,{blink:'взмах косы',spores:'облако спор',beam:'луч граней'});
Object.assign(COLS_,{
  reaper:{from:13,bio:[0],h:'Жнец на службе людей',bk:['blink'],p:'Жнец полей'},
  pyre:{from:15,bio:[4],h:'Ручной великан',bk:['fire'],p:'Огненный великан'},
  myco:{from:12,bio:[5],h:'Прирученный король грибов',bk:['spores','slam'],p:'Грибной король'},
  prism:{from:14,bio:[6],h:'Страж храма',bk:['beam'],p:'Хрустальный страж'}
});
/* ---------- кого подменяют местные ---------- */
const LOCAL={1:{rot:'scarab',gnaw:'scarab'},2:{rot:'drown'},3:{shade:'frostb',rot:'frostb'},4:{gnaw:'hound',rot:'hound'},5:{rot:'spore',skel:'spore'},6:{rot:'facet',shade:'facet'}};
const LOC_FROM=5;
function locSwap(t,pt){
  if(G.day<LOC_FROM)return t;const p=Math.min(.34,.14+.02*(G.day-LOC_FROM));if(Math.random()>p)return t;
  const here=pt?bioAt(clamp(tcol(pt.x),0,COLS-1),clamp(trow(pt.y),0,ROWS-1)):WORLD.home,l=LOCAL[here]||LOCAL[WORLD.home];return l&&l[t]||t;
}
/* ---------- огонь на постройках ---------- */
function ignite(b,s){if(b.type==='bell'||b.type==='trap'||ADM.god||inDome(b))return;if(!(b.fireT>0))popText(ex(b),b.r*S-8,'Горит!','#ff9a4a');b.fireT=Math.max(b.fireT||0,s*(G.rain>.4?.3:1));}
function updateFoes(dt){
  G.buildings.slice().forEach(b=>{if(!(b.fireT>0))return;b.fireT-=dt*(G.rain>.4?4:1);b.hp-=b.maxHp*.016*(1-.05*upLv('armor'))*dt;if(b.hp<=0&&!phoenix(b))destroyB(b);});
  if(G.over||(G.dark&&G.dark.over))return;
  const L=G.rise;if(L&&L.length){for(const q of L){q.t-=dt;if(q.t<=0&&(G.dark||G.demon||(G.t<BURN&&G.t>=NSTART))){const m=spawnMob('drown',{x:q.x,y:q.y});m.x=q.x;m.y=q.y;m.again=1;m.by=-1;m.goal=q.goal;m.hp=m.maxHp=Math.max(1,Math.round(q.hp));m.dm=q.dm;dust(q.x,q.y,'#7fae6a',14);sfxAt('orb',q.x,q.y);}}G.rise=L.filter(q=>q.t>0);}
}
/* ---------- ход и удары ---------- */
function locStep(m,dt){
  if(m.def.dig){const t=m.target&&m.target.k==='b'?getB(m.target.id):null;m.und=!!t&&rectDist(t,m.x,m.y)>30&&!(m.fear>0);if(m.und)m.navWall=0;}
}
function locHit(m,b){   /* удар по постройке */
  if(m.type==='hound')ignite(b,5);
  else if(m.type==='pyre')ignite(b,7);
  else if(m.type==='frostb'&&b.type!=='bell'&&!(b.stun>0)&&!b.warm&&!inDome(b)&&Math.random()<.45){b.stun=3.2;b.iced=true;popText(ex(b),b.r*S-8,'Лёд','#bfe8ff');}
}
/* сколько дойдёт до врага: грани, песок, щит */
function locTake(m,d){
  if(m.und)return d*.2;
  if(m.def.face){if(m.fc===undefined)m.fc=m.def.face;if(m.fc>0){m.fc--;m.flash=.1;dust(m.x,m.y-10,'#d9c9ff',4);popText(m.x,m.y-28,m.fc?'Грань':'Грани сбиты','#d9c9ff');return 0;}}
  if(m.shd>0)return d*.22;
  if(m.type==='myco')m.hurtT=2.6;
  return d;
}
function locTap(m){if(!(m.shd>0))return;m.shd--;popText(m.x+rnd(-8,8),m.y-56,m.shd?'Щит '+m.shd:'Щит разбит!','#e6dcff');dust(m.x,m.y-20,'#d9c9ff',8);if(!m.shd){m.shT=12;m.dizzy=1.6;AUD.play('coins');}}
function locKill(m){
  if(m.type==='spore'){fxPulse(m.x,m.y,74,'#7ffbe0');dust(m.x,m.y-6,'#8ff0da',20);G.mobs.forEach(o=>{if(!o.dead&&o!==m&&dist(o.x,o.y,m.x,m.y)<74&&o.hp<o.maxHp)o.hp=Math.min(o.maxHp,o.hp+o.maxHp*(o.def.boss?.05:.3));});
    G.buildings.forEach(b=>{if((isTw(b)||b.type==='frost')&&!(b.stun>0)&&!inDome(b)&&rectDist(b,m.x,m.y)<66){b.stun=3;b.spr=1;popText(ex(b),b.r*S-8,'Сон','#8ff0da');}});}
  else if(m.type==='drown'&&!m.again&&!(m.burn>0)){(G.rise=G.rise||[]).push({x:m.x,y:m.y,t:2.6,hp:m.maxHp*.45,dm:m.dm,goal:m.goal});}
}
/* ---------- исполины ---------- */
function bigStep(m,dt){   /* из colMob */
  if(m.type==='pyre'){m.auT=(m.auT||0)-dt;if(m.auT<=0){m.auT=.6;if(G.rain<.6)G.buildings.forEach(b=>{if(rectDist(b,m.x,m.y)<58)ignite(b,3);});}}
  else if(m.type==='myco'){m.hurtT=(m.hurtT||0)-dt;if(m.hurtT<=0&&m.hp<m.maxHp){m.hp=Math.min(m.maxHp,m.hp+m.maxHp*.022*dt);if(Math.random()<dt*5)dust(m.x+rnd(-14,14),m.y-rnd(4,40),'#8ff0da',1);}}
  else if(m.type==='prism'){if(m.shd===undefined)m.shd=6;if(!m.shd){m.shT-=dt;if(m.shT<=0){m.shd=6;popText(m.x,m.y-56,'Щит вернулся','#e6dcff');sfxAt('orb',m.x,m.y);}}}
}
function castBig(m,k){
  if(k==='blink'){
    const tw=G.buildings.filter(b=>isTw(b)),l=G.buildings.filter(b=>b.type!=='wall'&&b.type!=='trap'&&b.type!=='bell'&&!isTw(b)&&!inDome(b)).map(b=>{let d=400;tw.forEach(t=>{d=Math.min(d,dist(ex(t),bcy(t),ex(b),bcy(b)));});return [d+rnd(0,60)-dist(m.x,m.y,ex(b),bcy(b))*.15,b];}).sort((a,b)=>b[0]-a[0]);if(!l.length)return true;
    const b=l[Math.floor(Math.random()*Math.min(3,l.length))][1];dust(m.x,m.y-10,'#c9b6ff',22);m.x=clamp(ex(b)+(Math.random()<.5?-1:1)*(bs(b)*20+12),10,W-10);m.y=clamp(bcy(b)+10,10,H-10);dust(m.x,m.y-10,'#c9b6ff',22);fxPulse(m.x,m.y,60,'#c9b6ff');sfxAt('morph',m.x,m.y);m.target={k:'b',id:b.id};m.tcd=2;hitBuilding(b,b.maxHp*.42);return true;}
  if(k==='spores'){for(let i=0;i<2+(G.day>22?1:0);i++){const s=spawnMob('spore',{x:m.x+rnd(-26,26),y:m.y+rnd(-14,20)});s.by=-1;colDark(s);}fxPulse(m.x,m.y,110,'#7ffbe0');dust(m.x,m.y-14,'#8ff0da',26);m.hp=Math.min(m.maxHp,m.hp+m.maxHp*.06);return true;}
  if(k==='beam'){const l=G.buildings.filter(b=>b.type!=='trap'&&b.type!=='wall'&&!inDome(b)).map(b=>[rectDist(b,m.x,m.y)-(isTw(b)?70:0),b]).filter(q=>q[0]<190).sort((a,b)=>a[0]-b[0]).slice(0,3);
    l.forEach(q=>{const b=q[1];fxShot({x1:m.x,y1:m.y,h1:62,x2:ex(b),y2:bcy(b),h2:18,life:.45,col:'#e2d2ff',big:1});dust(ex(b),bcy(b),'#d9c9ff',10);hitBuilding(b,b.maxHp*(b.type==='bell'?.08:.24));});if(l.length)sfxAt('orb',m.x,m.y);return true;}
  return false;
}
function bigKill(m){
  if(m.type==='pyre'){fxPulse(m.x,m.y,120,'#ff8a3a');dust(m.x,m.y,'#ff8a2a',34);sfxAt('boom',m.x,m.y);G.buildings.forEach(b=>{if(rectDist(b,m.x,m.y)<105)ignite(b,6);});if(onView(m.x*U,m.y*U,0))CV.shake=Math.max(CV.shake,.6);}
  else if(m.type==='myco'){for(let i=0;i<3;i++){const s=spawnMob('spore',{x:m.x+(i-1)*24,y:m.y});s.by=-1;colDark(s);}dust(m.x,m.y,'#c78ae0',24);}
  else if(m.type==='prism'){for(let i=0;i<3;i++){const s=spawnMob('facet',{x:m.x+(i-1)*24,y:m.y+rnd(-6,6)});s.by=-1;colDark(s);}dust(m.x,m.y,'#d9c9ff',30);sfxAt('collapse',m.x,m.y);}
  else if(m.type==='reaper'){dust(m.x,m.y-10,'#c9b6ff',30);}
}
