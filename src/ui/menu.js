/* ---------- меню и сохранения ---------- */
const SAVE_KEY='derevnya-save-v1',SAVE_FIELDS=['plgD','plgSeen','bellRep','cit','citN','citD','ship','anc','bio','air','links','exped','mail','flag','vname','rv','res','t','day','tt','uid','speed','arrive','quotaDay','quota','spawned','spTimer','boss','bossDone','kills','phase','assignCd','season','seasonShift','snow','sv','mods','rain','rainOn','rainT','event','evCd','golemToast','seen','buildings','villagers','heroes','seed','up','nights','foodBonus','ai','diff','env','fauna','lily','lilyRolled','lilyFound','boostDay','dqDay','blessed','bossDead','tfPending','camps','campsGen','campsKilled','demon','transformDay','devDay','devTotal','caravan','caravanT','caravanN','books','boons','omen','omenH','task','taskN','pick','boonNext','won','calmDay','goldDay','phx','apR','apSec','ruins','ruinI','soulDay','stood','visD','visP','tur','col','colD','colL','wonP','wonD','fate','fateP','fateD','fateH','ask','sick','iron','drag','plague','quar','ringT','domeT','domeD'];
let live=false,forgetting=false;
/* ---------- слоты: у каждой деревни своя запись SAVE_KEY.номер, а короткий список с днём и знаменем лежит в SLOT_KEY ---------- */
const SLOT_KEY='derevnya-slots',SLOT_MAX=8;let slots=[],slotCur=0,saveWarn=false;
const slotKey=id=>SAVE_KEY+'.'+id;
function slotsStore(){try{localStorage.setItem(SLOT_KEY,JSON.stringify(slots));}catch(e){}}
function slotsByTime(){return slots.slice().sort((a,b)=>(b.ts||0)-(a.ts||0));}
function slotLast(){const l=slotsByTime();return l.length?l[0].id:0;}
function slotDrop(id){try{localStorage.removeItem(slotKey(id));}catch(e){}slots=slots.filter(m=>m.id!==id);slotsStore();if(slotCur===id)slotCur=slotLast();}
function slotNew(){let id=1;while(slots.some(m=>m.id===id))id++;slots.push({id:id,n:'',day:1,ts:Date.now()});slotCur=id;return id;}
function slotMeta(o){return {n:o.vname||'Деревня',day:o.day,diff:o.diff,flag:flagOf(o),dm:o.demon?1:0,won:o.won?1:0,bio:o.rv>=4&&o.bio!==undefined?o.bio:-1,sd:o.seed};}
(function(){
  try{const l=JSON.parse(localStorage.getItem(SLOT_KEY)||'[]');if(Array.isArray(l))slots=l.filter(m=>m&&m.id>0&&localStorage.getItem(slotKey(m.id)));}catch(e){}
  /* единственное сохранение прежних версий становится первой деревней в списке */
  try{const raw=localStorage.getItem(SAVE_KEY);if(raw){const o=JSON.parse(raw);if(o&&Array.isArray(o.buildings)){slotNew();const m=slots[slots.length-1];Object.assign(m,slotMeta(o),{n:'Старая деревня',ts:Date.now()});localStorage.removeItem(SAVE_KEY);localStorage.setItem(slotKey(m.id),raw);slotsStore();}}}catch(e){}
  slotCur=slotLast();
})();
function readSave(){
  try{
    const raw=slotCur&&localStorage.getItem(slotKey(slotCur));if(!raw)return null;
    const o=JSON.parse(raw);
    if(!o||!Array.isArray(o.buildings)||!o.buildings.some(b=>b.type==='bell')||!Array.isArray(o.villagers)||!Array.isArray(o.mobs))return null;
    return o;
  }catch(e){return null;}
}
/* поля с подчёркиванием принадлежат рендеру, в сохранение не идут */
const noView=(k,v)=>k[0]==='_'?undefined:v;
function saveGame(){
  if(!G||!running||G.over||G.dark||forgetting||!slotCur)return;
  try{
    const o={};SAVE_FIELDS.forEach(k=>{o[k]=G[k];});
    o.legion=G.legion.map(u=>{const c=Object.assign({},u);delete c.def;return c;});
    if(G.col&&G.col.done&&G.worms.some(m=>!m.dead&&!m.gone))o.col=Object.assign({},G.col,{done:0});   /* червь не хранится: после загрузки придёт заново */
    o.mobs=G.mobs.filter(m=>!m.guard&&m.type!=='worm').map(m=>{const c=Object.assign({},m);delete c.def;return c;});   /* стража лагерей хранится в самих лагерях */
    localStorage.setItem(slotKey(slotCur),JSON.stringify(o,noView));
    const m=slots.find(q=>q.id===slotCur);if(m){Object.assign(m,slotMeta(G),{ts:Date.now()});slotsStore();}
  }catch(e){if(!saveWarn&&e&&/quota/i.test(e.name+e.message)){saveWarn=true;toast('Память браузера заполнена: игра не сохраняется. Удалите ненужную деревню в меню.','bad',6000);}}
}
const saveSoon=window.requestIdleCallback?()=>requestIdleCallback(saveGame,{timeout:1500}):()=>setTimeout(saveGame,0);
function loadGame(){
  const o=readSave();if(!o)return false;
  newGame();Object.assign(G,o);delete G.eternal;RARES.forEach(k=>{G.res[k]=G.res[k]||0;});G.sv=Object.assign({summer:0,autumn:0,winter:0},G.sv||{});G.selCamp=0;G.selWolf=0;G.cine=null;G.trade=false;G.caravan=(o.caravan&&typeof o.caravan.x==='number'&&typeof o.caravan.y==='number'&&Array.isArray(o.caravan.offers))?o.caravan:null;if(typeof G.caravanT!=='number')G.caravanT=rnd(70,120);G.caravanN=G.caravanN|0;if(!G.books||typeof G.books!=='object')G.books={};G.villagers.forEach(v=>{delete v.tfw;delete v.tfAt;});G.heroes.forEach(h=>{delete h.tfw;delete h.tfAt;});G.camps=Array.isArray(G.camps)?G.camps:[];G.camps.forEach(c=>{c.gm=false;});G.res.lily=G.res.lily||0;if(!G.lily||typeof G.lily.x!=='number')G.lily=null;
  G.legion=(Array.isArray(o.legion)?o.legion:[]).filter(u=>MOBS[u.type]).map(u=>{u.def=MOBS[u.type];return u;});
  G.mobs=o.mobs.filter(m=>MOBS[m.type]&&!m.guard).map(m=>{m.def=MOBS[m.type];return m;});G.rise=[];
  G.parts=[];G.pops=[];G.shots=[];G.sel=null;G.mode=null;G.paused=false;G.over=false;apSet(false,true);
  G.heroes=Array.isArray(o.heroes)?o.heroes:[];G.event=(o.event&&EVENTS[o.event.id])?o.event:null;G.evCd=(o.evCd!==undefined)?o.evCd:rnd(20,45);G.up=Object.assign({fire:0,armor:0,sight:0,stonewall:0,tools:0,rapid:0,fishing:0,elixir:0,lilyburn:0,edge:0,lens:0,mend:0,ward:0,vacc:0},o.up||{});G.nights=o.nights|0;syncWallName();G.seed=(o.seed!==undefined)?o.seed:20260930;G.rv=o.rv>=2&&o.rv<=5?o.rv:1;genMap(G.seed,G.rv);   /* сохранения без rv — со старой вертикальной рекой */
  if(o.fauna&&Array.isArray(o.fauna.groups)&&Array.isArray(o.fauna.animals)){G.fauna=o.fauna;G.fauna.groups=G.fauna.groups.filter(g=>FAUNA[g.sp]);G.fauna.animals=G.fauna.animals.filter(a=>FAUNA[a.sp]);faEnsureSpecies();}
  else spawnFauna();   /* старое сохранение без зверей: создаём по зерну карты */
  (G.env.cut||[]).forEach(i=>cutDecor(i%COLS,Math.floor(i/COLS),true));
  ROCKS.slice().forEach(rk=>{if(G.buildings.some(b=>{const n=bs(b);return b.c<rk.c+rk.w&&b.c+n>rk.c&&b.r<rk.r+rk.h&&b.r+n>rk.r;}))cutDecor(rk.c,rk.r,true);});   /* старое сохранение: камень не должен лежать под зданием */
  if(!G.vname){const m=slots.find(q=>q.id===slotCur);G.vname=m&&m.n||'Старая деревня';}
  if(!Array.isArray(o.ruins))G.ruins=[];G.fateH=(Array.isArray(G.fateH)?G.fateH:[]).filter(k=>FATES[k]);if(G.fateP&&!FATES[G.fateP.id])G.fateP=null;if(G.fate&&!FATES[G.fate.id])G.fate=null;if(G.ask&&!FATES[G.ask])G.ask=null;G.howl=0;if(G.plague&&G.plague.dn===undefined)G.plague={t:0,dead:0,dd:G.day,dn:0,hl:0};if(!Array.isArray(G.anc))G.anc=[];if(o.ship===undefined)G.ship=o.links&&Object.keys(o.links).length||o.air?2:1;   /* до уровней корабль был один, размером с ладью */if(G.cit&&(typeof G.cit.c!=='number'||!(G.cit.max>0)))G.cit=null;if(G.cit)G.cit.star=null;['links','exped'].forEach(k=>{if(!G[k]||typeof G[k]!=='object')G[k]={};});if(G.air&&!flagOk(G.air.flag))G.air=null;G.bio=WORLD.home;setTimeout(airMail,1200);if(o.eternal)setTimeout(()=>toast('Вечная зима отступила: времена года снова сменяют друг друга.','good',5200),900);if(!G.tur||typeof G.tur!=='object')G.tur=TUR0();if(G.tur.w===1)G.tur.w=0;G.souls=[];G.visit=null;G.hostT=0;
  applyNight();
  $('bPause').textContent='II';$('bSpeed').textContent='×'+G.speed;
  syncLocks();
  return true;
}
function showMenu(){
  const sv=slots.find(m=>m.id===slotCur),bc=$('bContinue'),fl=$('mFlag');
  bc.disabled=!(live||sv);fl.hidden=bc.disabled;if(!bc.disabled)fl.src=flagUrl(flagOf(live?G:sv),180);
  $('bSaves').textContent='Сохранения ('+slots.length+')';
  $('saveInfo').textContent=live?(G.vname||'Деревня')+': день '+G.day+', '+diffName(G.diff):(sv?(sv.n||'Деревня')+': день '+sv.day+', '+diffName(sv.diff):'Сохранений нет');
  closeTrade(true);$('air').hidden=true;hideToast();$('over').hidden=true;$('intro').hidden=false;
  syncLocks();achMenuLabel();
}
/* через полминуты игры просим service worker докачать музыку для игры без сети; в режиме экономии трафика не трогаем */
let musicAsked=false;
function askMusic(){if(musicAsked)return;musicAsked=true;setTimeout(()=>{try{const c=navigator.serviceWorker&&navigator.serviceWorker.controller;if(c&&AUD.cfg.music&&!AUD.cfg.mute&&!(navigator.connection&&navigator.connection.saveData))c.postMessage('music');}catch(e){}},30000);}
function enterGame(){if(!live){camAnim=null;running=false;homeView();}   /* деревня может стоять где угодно: входим сразу к её колоколу */
  $('intro').hidden=true;running=true;live=true;boonShow();fateShow();askMusic();hideToast();syncLocks();refreshUi(true);updateHud();}   /* замки зданий зависят от исследований: пересчитываем при каждом входе в игру */
$('bContinue').addEventListener('click',()=>{
  if(live){G.paused=false;$('bPause').textContent='II';enterGame();return;}
  if(loadGame())enterGame();else showMenu();
});
/* новая деревня: сложность, затем знамя и имя; прежние сохранения не трогаем */
function newVillage(flag,name,back){
  if(slots.length>=SLOT_MAX){savesShow('Все '+SLOT_MAX+' мест заняты. Удалите деревню, которая больше не нужна.');return;}
  askDiff(d=>{
    flagEdit(flag||flagRandom(),name||pickR(VNAMES),(fl,n)=>{
      if(live)saveGame();$('over').hidden=true;live=false;newGame(d);G.flag=fl;G.vname=n;slotNew();enterGame();saveGame();
      toast('«'+n+'». '+worldText()+' Постройте дом, а до заката башню.','',7000);
    },()=>newVillage(flag,name,back));
  });
}
$('bNew').addEventListener('click',()=>newVillage());
/* выбор сложности перед новой игрой */
let pickCb=null;
function askDiff(cb){
  pickCb=cb;
  document.querySelectorAll('#diff [data-d]').forEach(b=>{const r=b.querySelector('.rec');if(r){const v=getBest(b.dataset.d);r.textContent=v?'Рекорд: '+v+' ноч.':'Рекорда пока нет';}});
  $('diff').hidden=false;AUD.play('mode');
}
$('diff').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='dNo'){$('diff').hidden=true;pickCb=null;return;}
  if(b.dataset.d){const cb=pickCb;$('diff').hidden=true;pickCb=null;if(cb)cb(b.dataset.d);}
});
$('bMenu').addEventListener('click',()=>{if(!running||G.over)return;if(G.dark){darkQuit();return;}saveGame();running=false;showMenu();});
$('bAgain').addEventListener('click',()=>newVillage(G.flag,G.vname));
$('bToMenu').addEventListener('click',showMenu);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();});
window.addEventListener('pagehide',saveGame);
/* ---------- «Забыть меня»: полный сброс данных пользователя ---------- */
(function(){
  const el=$('forget');
  $('bForget').addEventListener('click',()=>{el.hidden=false;AUD.play('select');});
  $('fNo').addEventListener('click',()=>{el.hidden=true;});
  $('fYes').addEventListener('click',()=>{
    forgetting=true;running=false;live=false;   /* блокирует автосохранение при выгрузке страницы */
    try{
      Object.keys(localStorage).filter(k=>k.indexOf('derevnya-')===0).forEach(k=>localStorage.removeItem(k));
      sessionStorage.clear();
    }catch(e){}
    location.reload();
  });
})();
