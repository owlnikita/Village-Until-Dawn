/* ---------- состояние ---------- */
let G=null;
let running=false;
let bestScore=0;
try{bestScore=parseInt(localStorage.getItem('derevnya-best')||'0',10)||0;}catch(e){}
/* поиск по id за O(1): запоминаем индекс и проверяем его; при несовпадении (список изменился) один раз ищем линейно */
const IDX_B=Object.create(null),IDX_V=Object.create(null),IDX_H=Object.create(null),IDX_L=Object.create(null);
function getB(id){const a=G.buildings,c=IDX_B[id];if(c!==undefined){const o=a[c];if(o&&o.id===id)return o;}for(let i=0;i<a.length;i++)if(a[i].id===id){IDX_B[id]=i;return a[i];}return null;}
function getV(id){const a=G.villagers,c=IDX_V[id];if(c!==undefined){const o=a[c];if(o&&o.id===id)return o;}for(let i=0;i<a.length;i++)if(a[i].id===id){IDX_V[id]=i;return a[i];}return null;}
function bs(b){return TYPES[b.type].size||1;}
function bcy(b){return (b.r+bs(b)/2)*S;}
/* сетка занятости: перестраивается, только когда меняется список построек (тот же признак, что у навигации) */
let occGrid=null,occArr=null,occLen=-1,occVer=-1;
function buildingAt(c,r){
  if(c<0||c>=COLS||r<0||r>=ROWS)return null;
  if(!occGrid||occArr!==G.buildings||occLen!==G.buildings.length||occVer!==navVer){
    occArr=G.buildings;occLen=occArr.length;occVer=navVer;occGrid=new Array(MAXC*MAXR);
    for(let i=0;i<occLen;i++){const b=occArr[i],n=TYPES[b.type].size||1;for(let y=b.r;y<b.r+n;y++)for(let x=b.c;x<b.c+n;x++)if(x>=0&&x<COLS&&y>=0&&y<ROWS&&!occGrid[y*COLS+x])occGrid[y*COLS+x]=b;}
  }
  return occGrid[r*COLS+c]||null;
}
function isFree(c,r){return c>=0&&c<COLS&&r>=0&&r<ROWS&&decor[r][c]===0&&!ruinAt(c,r)&&!citAt(c,r)&&!rclear[r][c]&&!waterT[r][c]&&!buildingAt(c,r);}   /* пандус и клетка перед ним не застраиваются */
function ex(b){return (b.c+bs(b)/2)*S;}
function ey(b){return (b.r+bs(b))*S+1;}
function nearWater(c,r,n){for(let y=r-1;y<=r+n;y++)for(let x=c-1;x<=c+n;x++)if(y>=0&&y<ROWS&&x>=0&&x<COLS&&waterT[y][x]&&biome[y][x]!==4)return true;return false;}   /* в лаве рыбы нет */
const CAMP_BAN=300;   /* рядом с живым лагерем людей строить нельзя: иначе его стражу можно расстрелять башней или вышкой из тумана */
function campBan(c,r,n){
  if(!G.camps.length)return false;
  const x=(c+n/2)*S,y=(r+n/2)*S;
  for(let i=0;i<G.camps.length;i++){const k=G.camps[i];if(!k.dead&&dist(x,y,k.x,k.y)<CAMP_BAN)return true;}
  return false;
}
function canPlace(c,r,n,type){
  if(campBan(c,r,n))return false;
  if(type&&TYPES[type]&&TYPES[type].needWater&&!nearWater(c,r,n))return false;   /* рыбацкий дом: рядом должна быть река */
  if(type==='rare'&&!rareAt(c,r))return false;   /* промысел: только на земле с особым ресурсом */
  const h0=isHill(c,r);   /* большое здание: все клетки либо на холме, либо внизу, без «зависания» на склоне */
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(!isFree(c+i,r+j)||isHill(c+i,r+j)!==h0)return false;
  return true;
}
function calcMaxHp(b){const d=TYPES[b.type];return Math.round(d.hp*(1+(b.type==='wall'?0.6:0.4)*(b.lvl-1))*((b.type==='wall'&&wallStone())?1.6:1));}
function addB(type,c,r){
  const b={id:G.uid++,type:type,c:c,r:r,lvl:1,hp:0,maxHp:0,cd:0,flash:0};
  b.maxHp=calcMaxHp(b);b.hp=b.maxHp;G.buildings.push(b);navDirty();return b;
}
function shelterCap(b){return b.type==='bell'?4+2*(b.lvl-1)+3*boon('folk'):2+(b.lvl-1);}
function popCap(){let n=4+2*(bellLv()-1)+3*boon('folk');G.buildings.forEach(b=>{if(b.type==='house')n+=shelterCap(b);});return n;}
function countWorkers(b){let n=0;G.villagers.forEach(v=>{if(v.job===b.id&&(v.state==='work'||v.state==='walk'||v.state==='tower'))n++;});return n;}
function isEvening(t){return t>=DUSK&&t<EVEN_END;}
/* время, когда жители прячутся по домам: у людей ночью, у демонов днём (солнце) */
function hideTime(){return G.demon?!isEvening(G.t):isEvening(G.t);}
function phaseOf(t){if(t<DUSK)return 'day';if(t<NSTART)return 'dusk';if(t<BURN)return 'night';return 'dawn';}
function nightAlpha(t){
  const a=DUSK-5,b=NSTART+2,c=BURN-3;
  if(t<a)return 0;
  if(t<b)return (t-a)/(b-a)*0.6;
  if(t<c)return 0.6;
  if(t<T)return 0.6*(1-(t-c)/(T-c));
  return 0;
}
function canAfford(c){return ADM.free||Object.keys(c).every(k=>G.res[k]>=c[k]);}
function pay(c){if(ADM.free)return;Object.keys(c).forEach(k=>{G.res[k]-=c[k];});}
function missingList(c){return Object.keys(c).filter(k=>G.res[k]<c[k]).map(k=>RES_RU[k]).join(', ');}
function upCost(b){
  if(b.type==='bell')return Object.assign({},BELL_COST[b.lvl]);
  const base=TYPES[b.type].cost,o={};
  Object.keys(base).forEach(k=>{o[k]=Math.ceil(base[k]*b.lvl*1.3);});
  if(b.type!=='wall')o.coin=10*b.lvl;
  return o;
}
/* каждая починка колокола за ночь дороже прошлой в 1,7 раза, на рассвете цена сбрасывается */
const bellRepK=()=>Math.pow(1.7,(G.dark?G.dark.br:G.bellRep)|0);
function bellRepaired(b){if(b.type!=='bell')return;if(G.dark)G.dark.br=(G.dark.br|0)+1;else G.bellRep=(G.bellRep|0)+1;}
function repairCost(b){
  const miss=b.maxHp-b.hp;
  if(miss<1)return null;
  const k=(isTw(b)||b.type==='wall'||b.type==='frost'||b.type==='trap')?'stone':'wood';
  const o={};o[k]=Math.max(1,Math.ceil(miss/6*(b.type==='bell'?bellRepK():1)));return o;
}
function refundOf(b){const o={};const base=TYPES[b.type].cost;Object.keys(base).forEach(k=>{o[k]=Math.floor(base[k]*0.5);});return o;}
function newGame(diff){
  G={res:{wood:45,stone:20,food:30,coin:0,lily:0,amber:0,obsid:0,glow:0,cryst:0},t:0,day:1,tt:0,buildings:[],villagers:[],mobs:[],parts:[],pops:[],shots:[],
     uid:1,speed:1,paused:false,over:false,sel:null,mode:null,hover:null,arrive:0,quotaDay:0,quota:0,spawned:0,spTimer:0,
     boss:false,bossDone:false,kills:0,phase:'day',assignCd:0,hudT:0,
     booms:[],heroes:[],up:{fire:0,armor:0,sight:0,stonewall:0,tools:0,rapid:0,fishing:0,elixir:0,lilyburn:0,edge:0,lens:0,mend:0,ward:0,vacc:0},nights:0,foodBonus:0,env:{hp:{},cut:[]},hitFx:{},diff:diff||'hard',ai:{plan:null,pressure:1,lostB:0,lostV:0,hist:[]},seed:0,seen:{},rain:0,rainOn:false,rainT:rnd(80,160),season:'summer',seasonShift:0,snow:0,sv:{summer:1,autumn:0,winter:0},mods:Object.assign({},SEASONS.summer.mods),lily:null,lilyRolled:false,lilyFound:false,boostDay:0,dqDay:0,blessed:false,bossDead:false,tfPending:false,camps:[],legion:[],campsGen:false,campsKilled:0,selCamp:0,demon:false,transformDay:0,devDay:0,devTotal:0,caravan:null,caravanT:rnd(70,120),caravanN:0,trade:false,books:{},flag:null,vname:''};
  Object.assign(G,SAGA0(),FATE0(),LEG0(),{tur:TUR0(),dark:null,cit:null,citN:0,citD:0,anc:[],col:null,colD:0,colL:'',worms:[],holes:[],rise:[]},AIR0());$('boon').hidden=$('win').hidden=$('log').hidden=$('fate').hidden=true;
  G.seed=(worldForce&&worldForce.seed)||(Math.random()*4294967296)>>>0;G.rv=5;genMap(G.seed,5);spawnFauna();syncWallName();applyNight();addB('bell',BELL.c,BELL.r);addB('wood',BELL.c-2,BELL.r);addB('farm',BELL.c+2,BELL.r);
  for(let i=0;i<3;i++)spawnVillager(BELL.c*S+S/2+rnd(-30,30),BELL.r*S+S+rnd(10,40));
  adminStart();diffStart();{const g=HOME_GIFT[WORLD.home];if(g)for(const k in g)G.res[k]+=g[k];}G.ruins=[];G.bio=WORLD.home;
  $('bPause').textContent='II';$('bSpeed').textContent='×1';
  hideToast();
  $('trade').hidden=true;tradeCam0=null;camAnim=null;
}
function adminStart(){ /* стартовые параметры из админ-панели */
  ['wood','stone','food','coin'].forEach(k=>{G.res[k]=ADM[k];});
  while(G.villagers.length<ADM.vill)spawnVillager(BELL.c*S+S/2+rnd(-30,30),BELL.r*S+S+rnd(10,40));
  while(G.villagers.length>ADM.vill)G.villagers.pop();
  if(ADM.day>1){
    G.day=ADM.day;checkSeason(true);
    G.mods=Object.assign({},SEASONS[G.season].mods);
    G.sv={summer:0,autumn:0,winter:0};G.sv[G.season]=1;G.snow=SEASONS[G.season].snow?1:0;
    applyNight();
  }
}
function spawnVillager(x,y){
  const v={id:G.uid++,x:x,y:y,tx:x,ty:y,state:'idle',job:null,shelter:0,hp:20,ph:Math.random()*6,wait:rnd(0,2)};
  G.villagers.push(v);return v;
}
const TYPE_IDX={};
Object.keys(TYPES).forEach((k,i)=>{TYPE_IDX[k]=i;});
/* ---------- демонические скины игрока ----------
   Вдохновлено «Клинком, рассекающим демонов»: демоны бледные, человекоподобные, с рогами, тёмными метками и щелевыми глазами.
   У жителей пять вариантов внешности (по id), колдун — пепельный огненный демон, паладин — многоглазый бронированный демон с когтями.
   Включаются сами после трансформации (G.demon) или кнопкой «Скины игрока» в админ-панели (ADM.pskin='demon'). */
function demonSkin(){return ADM.pskin==='demon'||!!(G&&G.demon);}
