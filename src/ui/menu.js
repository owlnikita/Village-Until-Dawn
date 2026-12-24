/* ---------- меню и сохранения ---------- */
const SAVE_KEY='derevnya-save-v1',SAVE_FIELDS=['rv','res','t','day','tt','uid','speed','arrive','quotaDay','quota','spawned','spTimer','boss','bossDone','kills','phase','assignCd','season','seasonShift','snow','sv','mods','rain','rainOn','rainT','event','evCd','golemToast','seen','buildings','villagers','heroes','seed','up','nights','foodBonus','ai','diff','env','eternal','fauna','lily','lilyRolled','lilyFound','boostDay','dqDay','blessed','bossDead','tfPending','camps','campsGen','campsKilled','demon','transformDay','devDay','devTotal','caravan','caravanT','caravanN','books','boons','omen','omenH','task','taskN','pick','boonNext','won','calmDay','goldDay','phx','wonP','wonD','fate','fateP','fateD','fateH','ask','sick','iron','drag','plague','quar','ringT','domeT','domeD'];
let live=false,newArm=false,forgetting=false;
function readSave(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;
    const o=JSON.parse(raw);
    if(!o||!Array.isArray(o.buildings)||!o.buildings.some(b=>b.type==='bell')||!Array.isArray(o.villagers)||!Array.isArray(o.mobs))return null;
    return o;
  }catch(e){return null;}
}
/* поля с подчёркиванием принадлежат рендеру, в сохранение не идут */
const noView=(k,v)=>k[0]==='_'?undefined:v;
function saveGame(){
  if(!G||!running||G.over||forgetting)return;
  try{
    const o={};SAVE_FIELDS.forEach(k=>{o[k]=G[k];});
    o.legion=G.legion.map(u=>{const c=Object.assign({},u);delete c.def;return c;});
    o.mobs=G.mobs.filter(m=>!m.guard).map(m=>{const c=Object.assign({},m);delete c.def;return c;});   /* стража лагерей хранится в самих лагерях */
    localStorage.setItem(SAVE_KEY,JSON.stringify(o,noView));
  }catch(e){}
}
const saveSoon=window.requestIdleCallback?()=>requestIdleCallback(saveGame,{timeout:1500}):()=>setTimeout(saveGame,0);
function loadGame(){
  const o=readSave();if(!o)return false;
  newGame(undefined,false);Object.assign(G,o);G.sv=Object.assign({summer:0,autumn:0,winter:0},G.sv||{});G.eternal=!!o.eternal;G.selCamp=0;G.selWolf=0;G.cine=null;G.trade=false;G.caravan=(o.caravan&&typeof o.caravan.x==='number'&&typeof o.caravan.y==='number'&&Array.isArray(o.caravan.offers))?o.caravan:null;if(typeof G.caravanT!=='number')G.caravanT=rnd(70,120);G.caravanN=G.caravanN|0;if(!G.books||typeof G.books!=='object')G.books={};G.villagers.forEach(v=>{delete v.tfw;delete v.tfAt;});G.heroes.forEach(h=>{delete h.tfw;delete h.tfAt;});G.camps=Array.isArray(G.camps)?G.camps:[];G.camps.forEach(c=>{c.gm=false;});G.res.lily=G.res.lily||0;if(!G.lily||typeof G.lily.x!=='number')G.lily=null;
  G.legion=(Array.isArray(o.legion)?o.legion:[]).filter(u=>MOBS[u.type]).map(u=>{u.def=MOBS[u.type];return u;});
  G.mobs=o.mobs.filter(m=>MOBS[m.type]&&!m.guard).map(m=>{m.def=MOBS[m.type];return m;});
  G.parts=[];G.pops=[];G.shots=[];G.sel=null;G.mode=null;G.paused=false;G.over=false;apSet(false,true);
  G.heroes=Array.isArray(o.heroes)?o.heroes:[];G.event=(o.event&&EVENTS[o.event.id])?o.event:null;G.evCd=(o.evCd!==undefined)?o.evCd:rnd(20,45);G.up=Object.assign({fire:0,armor:0,sight:0,stonewall:0,tools:0,rapid:0,fishing:0,elixir:0,lilyburn:0},o.up||{});G.nights=o.nights|0;syncWallName();G.seed=(o.seed!==undefined)?o.seed:20260930;G.rv=o.rv===2||o.rv===3?o.rv:1;genMap(G.seed,G.rv);   /* сохранения без rv — со старой вертикальной рекой */
  if(o.fauna&&Array.isArray(o.fauna.groups)&&Array.isArray(o.fauna.animals)){G.fauna=o.fauna;G.fauna.groups=G.fauna.groups.filter(g=>FAUNA[g.sp]);G.fauna.animals=G.fauna.animals.filter(a=>FAUNA[a.sp]);faEnsureSpecies();}
  else spawnFauna();   /* старое сохранение без зверей: создаём по зерну карты */
  (G.env.cut||[]).forEach(i=>cutDecor(i%COLS,Math.floor(i/COLS),true));
  ROCKS.slice().forEach(rk=>{if(G.buildings.some(b=>{const n=bs(b);return b.c<rk.c+rk.w&&b.c+n>rk.c&&b.r<rk.r+rk.h&&b.r+n>rk.r;}))cutDecor(rk.c,rk.r,true);});   /* старое сохранение: камень не должен лежать под зданием */
  applyNight();
  $('bPause').textContent='II';$('bSpeed').textContent='×'+G.speed;
  syncLocks();
  return true;
}
function showMenu(){
  newArm=false;$('bNew').textContent='Новая игра';
  const sv=readSave(),bc=$('bContinue');
  bc.disabled=!(live||sv);
  $('saveInfo').textContent=live?'Игра идёт: день '+G.day+', '+diffName(G.diff):(sv?'Сохранение: день '+sv.day+', '+diffName(sv.diff):'Сохранения нет');
  closeTrade(true);hideToast();$('over').hidden=true;$('intro').hidden=false;
  syncLocks();achMenuLabel();
}
/* через полминуты игры просим service worker докачать музыку для игры без сети; в режиме экономии трафика не трогаем */
let musicAsked=false;
function askMusic(){if(musicAsked)return;musicAsked=true;setTimeout(()=>{try{const c=navigator.serviceWorker&&navigator.serviceWorker.controller;if(c&&AUD.cfg.music&&!AUD.cfg.mute&&!(navigator.connection&&navigator.connection.saveData))c.postMessage('music');}catch(e){}},30000);}
function enterGame(){if(!live&&!camAnim&&Math.abs(cam.a)>.01)homeView();$('intro').hidden=true;running=true;live=true;boonShow();fateShow();askMusic();hideToast();syncLocks();refreshUi(true);updateHud();}   /* замки зданий зависят от исследований: пересчитываем при каждом входе в игру */
$('bContinue').addEventListener('click',()=>{
  if(live){G.paused=false;$('bPause').textContent='II';enterGame();return;}
  if(loadGame())enterGame();else showMenu();
});
$('bNew').addEventListener('click',()=>{
  if((live||readSave())&&!newArm){newArm=true;$('bNew').textContent='Стереть сохранение? Нажмите ещё раз';return;}
  askDiff((d,et)=>{
    try{localStorage.removeItem(SAVE_KEY);}catch(e){}
    newGame(d,et?true:undefined);enterGame();
    toast((G.eternal?'Вечная зима. ':'')+'Сложность: '+diffName(d)+'. Постройте дом, а до заката башню. Лучнику нужен житель.','',4500);
  });
});
/* выбор сложности перед новой игрой */
let pickCb=null,wantEternal=false;
function syncEt(){$('dEt').textContent=wantEternal?'Карта: вечная зима ❄':'Карта: обычная (шанс вечной зимы 1 к 20)';$('dEt').classList.toggle('on',wantEternal);}
function askDiff(cb){
  pickCb=cb;wantEternal=false;syncEt();
  document.querySelectorAll('#diff [data-d]').forEach(b=>{const r=b.querySelector('.rec');if(r){const v=getBest(b.dataset.d);r.textContent=v?'Рекорд: '+v+' ноч.':'Рекорда пока нет';}});
  $('diff').hidden=false;AUD.play('mode');
}
$('diff').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='dEt'){wantEternal=!wantEternal;syncEt();AUD.play('select');return;}
  if(b.id==='dNo'){$('diff').hidden=true;pickCb=null;newArm=false;$('bNew').textContent='Новая игра';return;}
  if(b.dataset.d){const cb=pickCb,et=wantEternal;$('diff').hidden=true;pickCb=null;if(cb)cb(b.dataset.d,et);}
});
$('bMenu').addEventListener('click',()=>{if(!running||G.over)return;saveGame();running=false;showMenu();});
$('bAgain').addEventListener('click',()=>{askDiff((d,et)=>{$('over').hidden=true;newGame(d,et?true:undefined);enterGame();});});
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
