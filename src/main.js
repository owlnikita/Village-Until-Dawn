/* ====================== ЗАПУСК И ЦИКЛ ====================== */
let last=0,acc=0,saveT=4,menuT=0,menuA=0;
const cineUi=$('cineUi'),cineT=cineUi.querySelector('b'),cineB=cineUi.querySelectorAll('i');
function syncCine(){
  const c=G.cine,on=!!(c&&c.kind==='transform'&&running);if(cineUi.hidden===on){cineUi.hidden=!on;document.body.classList.toggle('cine',on);}
  if(!on)return;const t=c.t,k=Math.min(clamp(t/.8,0,1),clamp((c.dur-t)/.8,0,1)),two=t>4.2,a=two?Math.min(clamp((t-4.6)/.8,0,1),clamp((c.dur-1.2-t)/.8,0,1)):Math.min(clamp((t-.8)/.8,0,1),clamp((3.6-t)/.6,0,1));
  cineB.forEach(e=>{e.style.transform='scaleY('+k.toFixed(3)+')';});cineT.style.opacity=a.toFixed(2);const s=two?'Тьма приняла вас':'Ночь обряда';if(cineT.textContent!==s)cineT.textContent=s;
}
function frame(ts){
  requestAnimationFrame(frame);if(__TEST__&&window.HOLD)return;
  let dt=(ts-last)/1000;const raw=ts-last;last=ts;if(!(dt>0))dt=0;if(dt>.1)dt=.1;
  const t0=performance.now();let sdt=0;
  if(running&&G.cine&&!G.paused)updateCine(dt);
  const go=running&&!G.paused&&!G.over&&!(G.cine&&G.cine.freeze)&&!G.trade&&!G.pick&&!G.ask;
  if(go){
    acc+=dt*G.speed;sdt=dt*G.speed;let ns=0;
    while(acc>=STEP){if(acc<STEP*2)snapUnits();update(STEP);acc-=STEP;if(G.over)break;if(++ns>=12){acc=0;break;}}
    ALPHA=clamp(acc/STEP,0,1);
  }
  if(running){if(camAnim)stepCamAnim(dt);stepFling(dt);syncCompass();}
  ambLevels();updateWind(sdt);updateAurora(sdt);updateFireflies(sdt);updateBirds(sdt);updateEventFx(sdt);
  saveT-=dt;if(saveT<=0){saveT=10;saveSoon();}   /* запись раз в 10 с и в паузе между кадрами; при сворачивании игра сохраняется сразу */
  G.hudT-=dt;if(G.hudT<=0){G.hudT=.12;if(running)updateHud();}
  const mn=!running&&!G.over;if(document.body.classList.contains('menu')!==mn){document.body.classList.toggle('menu',mn);trackW=0;}
  syncCine();
  if(!running){   /* в меню камера медленно плывёт над деревней, кадров вдвое меньше */
    menuT+=dt;if(menuT<.033)return;menuA+=menuT;FDT=menuT;menuT=0;NOW+=FDT;
    if(!G.over&&!live){const z=homeZ()*1.25;cam.z=z;cam.a=Math.sin(menuA*.045)*.6;cam.x=BELL.c*S+S/2+Math.sin(menuA*.07)*70-vw/2/z;cam.y=BELL.r*S+S/2+Math.cos(menuA*.05)*40-vh/2/z;clampCam();}
  }else{FDT=go||(G.cine&&!G.paused)?dt*(G.speed>2?2:G.speed):0;NOW+=G.paused||G.trade||G.pick||G.ask?0:dt;}
  if(!G.paused&&!G.trade&&!G.pick&&!G.ask){stepFx(FDT);ambientFx(FDT);}
  render();
  const ms=performance.now()-t0;perfFrame(ts,ms);watchQuality(raw);
}
function b64bytes(s){const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o;}
function boot(){
  const bt=$('boot');
  if(!VIEW_OK){bt.textContent='Нужен браузер с поддержкой WebGL 2. Обновите браузер или систему телефона.';return;}
  try{
    initView(inflateSync(b64bytes(MODEL_DATA)));
    newGame();resizeView();if(GFX.start!==2)setQuality(GFX.start);gfxSync();refreshIcons();
    document.querySelectorAll('img[data-b]').forEach(im=>{im.src=BICON[im.dataset.b];});
    updateHud();refreshUi(true);showMenu();document.body.classList.add('menu');render();setTimeout(hashCode,350);
  }catch(e){bt.textContent='Не удалось запустить графику: '+e.message;console.error(e);return;}
  bt.classList.add('off');setTimeout(()=>bt.remove(),400);
  new ResizeObserver(()=>{trackW=0;resizeView();}).observe($('stage'));
  requestAnimationFrame(frame);
}
setTimeout(boot,30);
if(__TEST__)window.T_={toast,queueUpg,plagueSeed,cutDecor,auraAt,forgeMul,updateRelics,plagueDawn,plagueHeal,repairCost,repairB,wolfDown,hitHero,wolfDawn,mdl:()=>MODELS,mapDim,get COLS(){return COLS;},get ROWS(){return ROWS;},citDawn,citRaid,citHit,citTapStar,citTap,citLook,citIn,citPlace,starPos,updateCit,SHIPS,shipUp,shipCost,dkHas,ignite,COLS_,LOCAL,darkIcon,shipIcon,ANCIENT,get ROCKS(){return ROCKS;},chop,newGame,BIOMES,airSend,ruinSend,airSave,airCap,ruinList,reviveVillage,colShare,colLand,colPoint,dkCost,upLv,rsCost,setWorld:f=>{worldForce=f;},WORLD,bioAt,rareAt,worldPlan,worldText,RARES,colRoll,wormDig,DKT,isWaterPx:(x,y)=>waterT[trow(y)][tcol(x)]===1,codeMake,codeRead,codeApply,darkStart,darkSpawn,darkSpell,darkFree,darkPct,darkQuit,DKC,DKS,DARKMAPS,get DKREC(){return DKREC;},darkTap,turSnap:()=>{lastTurG=null;},turGo,turAsk,turLook,pickTurtle,updateTurtle,TDIR,turOn,seasonNow:()=>G.season,WK,DR,ruinLight,pickRuin,lastStand,visitDawn,pastAdd,get PAST(){return PAST;},apPersona,APP,apWinter,apFence,apSpot,quakeAmp,pickOre,oreHit,QK,flagRandom,flagOf,flagUrl,drawFlag,FLAGS,FIELDS,EMBL,get slots(){return slots;},get slotCur(){return slotCur;},plagueSick,pickSick,workMul,updatePlague,FATES,popCap,fateStart,fateDawn,fateTake,pickMeteor,ringBell,updateBell,lvlUp,upgradeB,BELL_COST,hitBuilding,SPINS,WONDERS,wonderStart,wonderDawn,pickWonder,WSEEN,uiTheme,BOONS,OMENS,TASKS,boonOffer,boonTake,boonShow,spawnBoss,sagaTap,sagaWin,sagaDawn,taskRoll,birdGate,phoenix,aiPoint,baseQuota,sagaRelease,mmDraw,watchQuality,qApply,RSI:()=>[rsI,Q.lvl,qCap,RDPR],applyNight,nightTimes:()=>({T,DUSK,NSTART,NSPAWN_END,BURN,ночь:T-NSTART}),lureWolves,feedWolf,wolfGroup,wolfPack,wolfFed,aiStartNight,AI_SIDES,fogCells,tryBuild,whirl,inFog,AUD,heroSkin,rotateAt,NOCAST,get DL(){return DL;},SMAP_:()=>SMAP,px(x,y){const q=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,q);return [...q];},sm:()=>shadowMatrix(),get cam(){return cam;},frame1(dt){window.HOLD=0;last=0;const r=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;frame(dt);window.requestAnimationFrame=r;window.HOLD=1;},finish(){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));},get G(){return G;},CV,ADM,STAT,Q,PARTS,MODELS,project,update,setQuality,startCine,spawnMob,render,iconRender,saveGame,get running(){return running;},addB,homeView,SEASONS,seasonAt,checkSeason,clampCam,isFree,canPlace,spawnVillager,refreshUi,updateHud,BELL,S,heightAt,waterT,spawnCaravan,transformAll,groundPx,vw:()=>vw,EVENTS,rayGround,buildingAt,pickCell,genCamps,apSet,forceStep(n){for(let i=0;i<n;i++)update(STEP);},addHero,hitMob,cvDeal,cvOffers,BOOKS,MOBS,TYPES,HERO,aiPlan,AI_PLANS,spawnLegion,G_:()=>G,mselOpen,fenceOf,biome,taiga,oasis,hill,decor,genMap,farmFactor,curMod,biomeAt,loadGame,iconOf,get CLIPS(){return CLIPS;},setNA:t=>{G.t=t;}};
