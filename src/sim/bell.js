/* ====================== УРОВНИ КОЛОКОЛА ======================
   Пять уровней, каждый со своей способностью и обликом (модели bell…bell5). Стоит дорого: это цель на всю игру.
   Числа способностей лежат здесь, картинка — в src/view/render.js, кнопка набата — в src/ui/saga.js. */
const BELL_MAX=5,BELL_COST=[null,{wood:120,stone:120,coin:60},{wood:320,stone:340,coin:190},{wood:700,stone:750,coin:450},{wood:1500,stone:1500,coin:1000}];
const BELLP=[null,
  {n:'Простой колокол',d:'укрывает жителей ночью'},
  {n:'Набат',d:'ударьте в колокол, и враги рядом побегут прочь. Раз в 60 с'},
  {n:'Серебряный звон',d:'стрелки рядом с колоколом стреляют на 20% быстрее, а рассвет чинит постройки вдвое лучше'},
  {n:'Золотой купол',d:'раз в сутки, когда колокол теряет половину прочности, купол на 8 с закрывает постройки вокруг от любого урона'},
  {n:'Сердце рассвета',d:'набат обжигает врагов светом и готов каждые 40 с'}];
const RING_R=180,DOME_R=175,SONG_R=210;
function maxLvl(b){return b.type==='bell'?BELL_MAX:3;}
function bellLv(){const b=G&&G.buildings&&BELLB_();return b?b.lvl:1;}
function ringCd(){return bellLv()>=5?40:60;}
function ringReady(){return !!G&&bellLv()>=2&&!(G.ringT>0)&&!G.over;}
function ringNear(){const b=BELLB_();if(!b)return 0;let n=0;G.mobs.forEach(m=>{if(!m.dead&&!m.guard&&dist(m.x,m.y,ex(b),bcy(b))<RING_R)n++;});return n;}
/* удар в набат: true, если получилось */
function ringBell(){
  if(!ringReady())return false;const b=BELLB_(),x=ex(b),y=bcy(b),l=bellLv(),n=ringNear();
  if(!n&&!(l>=4&&G.plague)){AUD.play('deny');toast('Рядом с колоколом нет врагов','warn',1600);return false;}
  G.ringT=ringCd();b.rang=2.6;AUD.play('bellToll');fxPulse(x,y,RING_R,'#ffd76a');if(l>=4&&G.plague)plagueOver('Золотой звон очистил всех больных.');
  G.mobs.slice().forEach(m=>{if(m.dead||m.guard||dist(m.x,m.y,x,y)>=RING_R)return;m.fear=Math.max(m.fear||0,m.def.boss?1.2:3+.3*(l-2));m.target=null;if(l>=5){hitMob(m,20+3*G.day,'magic');dust(m.x,m.y-8,'#ffe9a0',5,flyH(m));}});
  return true;
}
function updateBell(dt){
  if(G.ringT>0)G.ringT-=dt;if(G.domeT>0)G.domeT-=dt;const b=BELLB_();if(b&&b.rang>0)b.rang-=dt;
}
function inDome(b){if(!(G.domeT>0))return false;const o=BELLB_();return !!o&&(b===o||dist(ex(b),bcy(b),ex(o),bcy(o))<=DOME_R);}
/* после удара по колоколу: купол вспыхивает сам и не даёт добить колокол этим же ударом */
function bellHurt(b){
  if(b.type!=='bell'||b.lvl<4||b.hp>b.maxHp*.5||G.domeD===G.day)return;
  G.domeD=G.day;G.domeT=8;b.rang=2.6;b.hp=Math.max(b.hp,b.maxHp*.12);AUD.play('bless');toast('Золотой купол закрыл деревню на 8 секунд!','good',3200);
}
/* стрелки рядом с колоколом 3-го уровня и выше */
function songMul(b){if(bellLv()<3)return 1;const o=BELLB_();return dist(ex(b),bcy(b),ex(o),bcy(o))<=SONG_R?1.2:1;}
