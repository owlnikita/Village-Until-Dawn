/* ---------- лагеря людей и поход ----------
   После трансформации в тумане появляются лагеря людей (G.camps). Лагерь: гарнизон (c.g, живые мобы с флагом guard), прочность,
   палатки и частокол. Отряд (свободные жители + герои) отправляется ТОЛЬКО ночью, идёт к лагерю, бьёт гарнизон, затем сам лагерь.
   С рассветом отряд отзывается; жители, не успевшие вернуться, горят на солнце. Уничтоженные лагери ослабляют дневные и ночные набеги. */
const CAMP_NM=['','Застава','Острог','Крепость'];
const CAMP_G={1:['rot','rot','rot','shade','shade','gnaw'],2:['rot','rot','rot','rot','shade','shade','shade','gnaw','gnaw'],3:['brute','golem','rot','rot','rot','rot','rot','shade','shade','shade','gnaw','gnaw','skel']};
const CAMP_HP={1:180,2:320,3:520};
let campPick={v:0,h:0,m:0},lateVis=()=>true;
function getCamp(id){for(let i=0;i<G.camps.length;i++)if(G.camps[i].id===id)return G.camps[i];return null;}
function campFactor(){const n=G.camps.length;if(!n)return 1;let a=0;G.camps.forEach(c=>{if(!c.dead)a++;});return a/n;}
/* ---------- логова тьмы (путь света) ----------
   Зеркало лагерей людей: после сожжения лилии в тумане просыпаются логова демонов и монстров. Отряд людей (жители и герои)
   выступает ТОЛЬКО днём, ночью их отзывают, а не успевшие вернуться гибнут во тьме. Разгромленное логово не пропадает:
   пока жив главный демон (G.bossDead=false), оно возрождается через ~2-3 минуты на новом месте. */
const LAIR_NM=['','Логово','Гнездо','Цитадель тьмы'];
const LAIR_G={
  1:[{t:'rot'},{t:'rot'},{t:'gnaw'},{t:'shade'},{t:'rot',d:1},{t:'gnaw',d:1}],
  2:[{t:'rot'},{t:'rot'},{t:'rot'},{t:'gnaw'},{t:'gnaw'},{t:'shade'},{t:'shade'},{t:'rot',d:1},{t:'gnaw',d:1},{t:'shade',d:1}],
  3:[{t:'brute'},{t:'golem'},{t:'rot'},{t:'rot'},{t:'rot'},{t:'gnaw'},{t:'gnaw'},{t:'shade'},{t:'shade'},{t:'rot',d:1},{t:'rot',d:1},{t:'gnaw',d:1},{t:'shade',d:1},{t:'shade',d:1}]
};
const LAIR_HP={1:200,2:340,3:560};
function makeGuardEntry(tp,demon){
  const def=MOBS[tp],k=demon?1.3:1,hp=def.oneshot?1:Math.max(1,Math.round(def.hp*k*(1+0.12*(G.day-1)*diffD().hpGrow)*diffD().hpMul));
  const e={id:G.uid++,type:tp,hp:hp,maxHp:hp,dm:(demon?1.35:1.2)*(1+0.06*(G.day-1)*diffD().dmgGrow)*diffD().dmgMul};
  if(demon)e.d=1;   /* демоны рисуются демонами, но дерутся как соответствующий монстр */
  return e;
}
function makeCamp(o,tier,dark){
  const hpm=Math.round((dark?LAIR_HP:CAMP_HP)[tier]*(1+0.05*(G.day-1)));
  const c={id:G.uid++,x:o.x,y:o.y,c:o.c,r:o.r,tier:tier,hp:hpm,maxHp:hpm,dead:false,flash:0,gm:false,dark:!!dark,name:(dark?LAIR_NM:CAMP_NM)[tier]+' '+AI_SIDES[aiSector(o.x,o.y)],g:[]};
  const src=dark?LAIR_G[tier]:CAMP_G[tier].map(t=>({t:t}));
  src.forEach(sp=>c.g.push(makeGuardEntry(sp.t,!!sp.d)));
  c.maxG=c.g.length;c.calm=true;c.alert=false;c.calmT=0;
  return c;
}
function findCampSpot(minD0,avoid){
  const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;
  for(let a=0;a<500;a++){
    const md=Math.max(260,minD0-Math.floor(a/80)*50),strict=a<300;
    const c=3+Math.floor(Math.random()*(COLS-6)),r=3+Math.floor(Math.random()*(ROWS-6));
    if(!campSpotFree(c,r,strict))continue;
    const x=c*S+S/2,y=r*S+S/2;
    if(dist(x,y,bx,by)<md||dist(x,y,bx,by)>md+420||!inFog(x,y))continue;   /* на большой карте не дальше дневного перехода */
    if(avoid.some(o=>dist(x,y,o.x,o.y)<260))continue;
    return {x:x,y:y,c:c,r:r};
  }
  return null;
}
/* возрождение логова: тот же слот и номер, новое место и свежий гарнизон по текущему дню */
function respawnLair(c){
  const others=G.camps.filter(k=>k!==c&&!k.dead);
  const o=findCampSpot(380+c.tier*60,others)||{x:c.x,y:c.y,c:c.c,r:c.r};
  const nc=makeCamp(o,c.tier,true);nc.id=c.id;
  Object.keys(c).forEach(k=>{delete c[k];});Object.assign(c,nc);
  toast('Во тьме снова вспыхнуло «'+c.name+'». Пока жив главный демон, логова будут возрождаться.','warn',5200);
}
function campSpotFree(c,r,strict){
  if(!strict)return isFree(c,r);
  for(let dc=-1;dc<=1;dc++)for(let dr=-1;dr<=1;dr++)if(!isFree(c+dc,r+dr))return false;
  return true;
}
function genCamps(){
  G.campsGen=true;G.camps=[];G.mobs=G.mobs.filter(m=>!m.guard);
  const bx=BELL.c*S+S/2,by=BELL.r*S+S/2,out=[];
  for(let i=0;i<4;i++){
    let best=null;
    for(let a=0;a<500&&!best;a++){
      const md=Math.max(260,380+i*70-Math.floor(a/80)*50),strict=a<300;
      const c=3+Math.floor(Math.random()*(COLS-6)),r=3+Math.floor(Math.random()*(ROWS-6));
      if(!campSpotFree(c,r,strict))continue;
      const x=c*S+S/2,y=r*S+S/2;
      if(dist(x,y,bx,by)<md||dist(x,y,bx,by)>md+420||!inFog(x,y))continue;   /* на большой карте не дальше дневного перехода */
      if(out.some(o=>dist(x,y,o.x,o.y)<260))continue;
      best={x:x,y:y,c:c,r:r};
    }
    if(best)out.push(best);
  }
  out.sort((a,b)=>dist(a.x,a.y,bx,by)-dist(b.x,b.y,bx,by));
  out.forEach((o,i)=>G.camps.push(makeCamp(o,i<2?1:(i<3?2:3),!G.demon)));
  return G.camps.length;
}
function spawnGuardMob(c,e,a){
  const def=MOBS[e.type],rad=24+Math.floor(Math.random()*3)*9,hx=c.x+Math.cos(a)*rad,hy=c.y+14+Math.sin(a)*rad*0.55;
  G.mobs.push({type:e.type,def:def,x:hx,y:hy,hp:e.hp,maxHp:e.maxHp,r:def.r,dm:e.dm,cd:rnd(0,def.rate),flash:0,tcd:0,target:null,ph:Math.random()*6,dead:false,guard:true,camp:c.id,ge:e,hx:hx,hy:hy,demon:!!e.d,vid:e.id});
}
/* пока рядом нет отряда, лагерь лечится и раз в 40 с пополняет гарнизон (командиров и големов не возвращает) */
function reinforceCamp(c){
  const src=c.dark?LAIR_G[c.tier]:CAMP_G[c.tier].map(t=>({t:t}));
  const pool=src.filter(sp=>sp.t!=='brute'&&sp.t!=='golem'&&sp.t!=='skel');
  const sp=pool[Math.floor(Math.random()*pool.length)],e=makeGuardEntry(sp.t,!!sp.d);
  c.g.push(e);spawnGuardMob(c,e,Math.random()*Math.PI*2);
}
function ensureGuards(){
  G.camps.forEach(c=>{
    if(c.dead||c.gm)return;c.gm=true;
    c.g.forEach((e,i)=>spawnGuardMob(c,e,i/c.g.length*Math.PI*2));
  });
}
function guardAI(m,dt){
  const c=getCamp(m.camp);if(!c||c.dead){killMob(m,false);return;}
  const def=m.def,aggro=c.alert?260:Math.max(130,(def.range||0)+40);
  if(c.calm&&m.hp<m.maxHp)m.hp=Math.min(m.maxHp,m.hp+5*dt);
  let tg=null,td=1e9,kind='';
  G.villagers.forEach(v=>{if(v.state==='raid'&&v.exp===c.id){const d=dist(m.x,m.y,v.x,v.y);if(d<td){td=d;tg=v;kind='v';}}});
  G.heroes.forEach(h=>{if(h.exp===c.id&&!h.dead&&canHit(def,h)){const d=dist(m.x,m.y,h.x,h.y);if(d<td){td=d;tg=h;kind='h';}}});
  G.legion.forEach(u=>{if(u.state==='raid'&&u.exp===c.id&&!u.dead&&canHit(def,u)){const d=dist(m.x,m.y,u.x,u.y);if(d<td){td=d;tg=u;kind='l';}}});
  if(tg&&td<aggro&&dist(tg.x,tg.y,c.x,c.y)<250){
    const reach=def.range?def.range:m.r+7;
    if(td>reach)moveTo(m,tg.x,tg.y,def.sp,dt);
    else if(m.cd<=0){
      m.cd=def.rate;
      if(def.range)fxShot({x1:m.x,y1:m.y,h1:16,x2:tg.x,y2:tg.y,h2:10,life:0.18,col:'#ffe9a0'});
      if(kind==='h')hitHero(tg,def.dmg*m.dm);else if(kind==='l')hitLegion(tg,def.dmg*m.dm);else hitVillager(tg,def.dmg*m.dm);
    }
  }else if(dist(m.x,m.y,m.hx,m.hy)>6)moveTo(m,m.hx,m.hy,def.sp*0.7,dt);
  m.ge.hp=m.hp;
}
function hitCamp(c,d){
  if(c.dead)return;
  c.hp-=d;c.flash=0.1;sfxAt('bhit',c.x,c.y);popText(c.x+rnd(-8,8),c.y-40,String(Math.round(d)),'#ffffff');
  if(c.hp<=0)destroyCamp(c);
}
function destroyCamp(c){
  if(c.dead)return;
  c.dead=true;G.campsKilled=(G.campsKilled||0)+1;
  G.mobs.forEach(m=>{if(m.guard&&m.camp===c.id)killMob(m,false);});
  const coin=30+25*c.tier,dv=2+2*c.tier;
  G.res.coin+=coin;
  if(c.dark){const fd=12+8*c.tier;G.res.food+=fd;if(!G.bossDead)c.rt=100+c.tier*30+rnd(0,30);
    dust(c.x,c.y-12,'#7a6b58',24);dust(c.x,c.y-12,'#b58cff',24);AUD.play('hero');
    toast('Логово «'+c.name+'» разгромлено: +'+coin+' монет, +'+fd+' еды.'+(G.bossDead?' Главный демон пал, логова больше не возрождаются.':' Но пока жив главный демон, тьма возродит его через ~'+Math.round(c.rt)+' с.'),'good',6500);
    if(G.selCamp===c.id)G.selCamp=0;refreshUi(true);return;
  }
  G.devDay+=dv;G.devTotal+=dv;
  dust(c.x,c.y-12,'#7a6b58',30);dust(c.x,c.y-12,'#ff8a2a',18);AUD.play('hero');
  const left=G.camps.filter(x=>!x.dead).length;
  toast(left?('Лагерь «'+c.name+'» разгромлен: +'+coin+' монет, поглощено людей: '+dv+'. Осталось лагерей: '+left):'Последний лагерь пал. Поселение людей уничтожено!','good',left?5200:9000);
  if(G.selCamp===c.id)G.selCamp=0;
  refreshUi(true);
}
/* общий шаг бойца в походе: ближайший страж лагеря, иначе сам лагерь */
function raidStep(u,c,dt,sp,dmg,rate,reach,def){
  let best=null,bd=1e9;
  G.mobs.forEach(m=>{if(m.guard&&m.camp===c.id&&!m.dead){const d=dist(u.x,u.y,m.x,m.y);if(d<bd){bd=d;best=m;}}});
  let tx,ty,td,tgtM=null;
  if(best&&bd<150){tx=best.x;ty=best.y;td=bd;tgtM=best;}
  else{tx=c.x;ty=c.y+12;td=dist(u.x,u.y,tx,ty);}
  const rch=tgtM?reach:Math.max(reach,28);
  u.moving=false;
  if(td>rch){
    u.sk=(u.sk||0)+dt;
    if(u.sk>=1){   /* если боец стоит на месте дольше 3 с, подталкиваем его к цели */
      if(dist(u.x,u.y,u.lx===undefined?u.x:u.lx,u.ly===undefined?u.y:u.ly)<4)u.stk=(u.stk||0)+1;else u.stk=0;
      u.lx=u.x;u.ly=u.y;u.sk=0;
      if(u.stk>=3){
        u.stk=0;const dd=td||1,nx=u.x+(tx-u.x)/dd*22+rnd(-6,6),ny=u.y+(ty-u.y)/dd*22+rnd(-6,6);
        if(nx>0&&ny>0&&nx<W&&ny<H&&waterT[trow(ny)][tcol(nx)]!==1){u.x=nx;u.y=ny;}
      }
    }
    moveTo(u,tx,ty,sp,dt);u.moving=true;
  }
  else if(u.cd<=0){
    u.cd=rate;
    if(def&&def.ranged){
      fxShot({x1:u.x+7,y1:u.y,h1:24,x2:tx,y2:ty,h2:10,life:0.16,col:'#ff7a2a',a1:flyH(u)});dust(tx,ty-10,'#ff9a3a',8);
      G.mobs.forEach(m=>{if(m.guard&&m.camp===c.id&&!m.dead&&dist(m.x,m.y,tx,ty)<=def.splash)hitMob(m,m===tgtM?dmg:dmg*0.6);});
      if(!tgtM)hitCamp(c,dmg);
    }else{
      fxShot({x1:u.x+6,y1:u.y,h1:14,x2:tx,y2:ty,h2:10,life:0.1,col:'#e8dcff'});
      if(tgtM)hitMob(tgtM,dmg);else hitCamp(c,dmg);
    }
  }
}
function raidHero(h,dt,def){
  const c=getCamp(h.exp);
  if(!c||c.dead||hideTime()){h.exp=0;return;}   /* с рассветом или после падения лагеря герои возвращаются к казарме */
  raidStep(h,c,dt,def.sp,def.dmg*dmgOut(),def.rate,def.reach,def);
}
function updateExpeditions(dt){
  if(!G.camps.length)return;
  G.camps.forEach(c=>{
    if(c.dead){if(c.dark&&!G.bossDead&&c.rt!==undefined){c.rt-=dt;if(c.rt<=0)respawnLair(c);}return;}
    if(c.flash>0)c.flash-=dt;
    let near=false,alert=false;
    const chk=(x,y)=>{const d=dist(x,y,c.x,c.y);if(d<260)near=true;if(d<175)alert=true;};
    G.villagers.forEach(v=>{if(v.state==='raid'&&v.exp===c.id)chk(v.x,v.y);});
    G.heroes.forEach(h=>{if(h.exp===c.id&&!h.dead)chk(h.x,h.y);});
    G.legion.forEach(u=>{if(u.state==='raid'&&u.exp===c.id&&!u.dead)chk(u.x,u.y);});
    c.alert=alert;c.calm=!near;
    if(c.calm){
      c.calmT=(c.calmT||0)+dt;
      if(c.hp<c.maxHp)c.hp=Math.min(c.maxHp,c.hp+1.5*dt);
      if(c.calmT>=40&&c.g.length<(c.maxG||c.g.length)){c.calmT=0;if(c.gm)reinforceCamp(c);}
    }else c.calmT=0;
  });
  const sun=hideTime(),vs=curMod('villSpeed');
  G.villagers.slice().forEach(v=>{
    if(v.state==='raid'){
      const c=getCamp(v.exp);
      if(!c||c.dead||sun){v.state='ret';v.exp=0;return;}
      v.cd=(v.cd||0)-dt;
      raidStep(v,c,dt,34*vs,3*dmgOut(),1,13,null);
    }else if(v.state==='ret'){
      if(sun){v.hp-=2*dt;if(Math.random()<0.15)dust(v.x,v.y-10,'#9a9aa8',2);if(v.hp<=0){killVillager(v,G.demon?'Демон сгорел на солнце, не успев вернуться':'Житель погиб во тьме, не успев вернуться');return;}}
      const bx=BELL.c*S+S/2,by=BELL.r*S+S+10;
      if(moveTo(v,bx,by,38*vs,dt)||dist(v.x,v.y,bx,by)<70){v.state='idle';v.wait=0;}
    }
  });
}
function freeVillagers(){return G.villagers.filter(v=>v.state==='idle'&&!v.job&&!v.exp);}
function freeHeroes(){return G.heroes.filter(h=>!h.dead&&!h.exp&&h.kind!=='healer');}
function raidersOf(c){return {v:G.villagers.filter(v=>v.state==='raid'&&v.exp===c.id),h:G.heroes.filter(h=>h.exp===c.id&&!h.dead),m:G.legion.filter(u=>u.state==='raid'&&u.exp===c.id&&!u.dead)};}
function freeLegion(){return G.legion.filter(u=>u.state==='home'&&!u.exp&&!u.dead);}
function launchRaid(c){
  if((!G.demon&&!G.blessed)||hideTime()||c.dead){AUD.play('deny');return;}
  const fv=freeVillagers(),fh=freeHeroes(),fm=freeLegion(),nv=Math.min(campPick.v,fv.length),nh=Math.min(campPick.h,fh.length),nm=Math.min(campPick.m||0,fm.length);
  if(nv+nh+nm===0){AUD.play('deny');return;}
  for(let i=0;i<nv;i++){const v=fv[i];v.exp=c.id;v.state='raid';v.job=null;v.cd=0;}
  for(let i=0;i<nh;i++){fh[i].exp=c.id;}
  for(let i=0;i<nm;i++){const u=fm[i];u.exp=c.id;u.state='raid';}
  campPick={v:0,h:0,m:0};AUD.play('hero');
  refreshUi(true);
}
function recallRaid(c){
  const r=raidersOf(c);
  r.v.forEach(v=>{v.state='ret';v.exp=0;});r.h.forEach(h=>{h.exp=0;});r.m.forEach(u=>{u.state='ret';u.exp=0;});
  if(r.v.length+r.h.length+r.m.length){AUD.play('select');}
  refreshUi(true);
}
function tapCamp(p){
  if(!G.camps.length)return false;
  for(let i=0;i<G.camps.length;i++){
    const c=G.camps[i];if(c.dead)continue;
    if(dist(p.x,p.y,c.x,c.y-14)<=38){G.selCamp=c.id;G.sel=null;G.mode=null;campPick={v:0,h:0,m:0};AUD.play('select');refreshUi(true);return true;}
  }
  return false;
}
function campPanelRefresh(c){
  const night=!hideTime(),fv=freeVillagers().length,fh=freeHeroes().length,fm=freeLegion().length,r=raidersOf(c),out=r.v.length+r.h.length+r.m.length;
  campPick.v=Math.min(campPick.v,fv);campPick.h=Math.min(campPick.h,fh);campPick.m=Math.min(campPick.m||0,fm);
  const set=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t;};
  set('cName',c.name);set('cHp',Math.ceil(c.hp)+'/'+c.maxHp);$('cHpBar').style.width=(100*clamp(c.hp/c.maxHp,0,1))+'%';
  setHtml($('cInfo'),'Гарнизон <b>'+c.g.length+'</b> · в походе: жит. '+r.v.length+', гер. '+r.h.length+', мон. '+r.m.length+' · награда ~'+(30+25*c.tier)+' монет'+(night?'.':'. <b>Нападать можно только '+(G.demon?'ночью':'днём')+'.</b>')+'<small>Без отряда рядом лагерь лечится и зовёт подкрепление.</small>');
  set('cVT','Жителей: '+campPick.v+' / '+fv);set('cHT','Героев: '+campPick.h+' / '+fh);set('cMT','Монстров: '+campPick.m+' / '+fm);
  $('cMm').disabled=campPick.m<=0;$('cMp').disabled=campPick.m>=fm;
  $('cVm').disabled=campPick.v<=0;$('cVp').disabled=campPick.v>=fv;$('cHm').disabled=campPick.h<=0;$('cHp2').disabled=campPick.h>=fh;
  $('cGo').disabled=!night||campPick.v+campPick.h+campPick.m===0;set('cGoT',night?'В поход':(G.demon?'Только ночью':'Только днём'));
  {const mr=$('cMm').parentElement,mv=G.demon?'':'none';if(mr.style.display!==mv)mr.style.display=mv;}   /* у людей монстров-бойцов нет */
  $('cBack').disabled=out===0;
}
$('cVm').addEventListener('click',()=>{campPick.v=Math.max(0,campPick.v-1);refreshUi(true);});
$('cVp').addEventListener('click',()=>{campPick.v=Math.min(freeVillagers().length,campPick.v+1);refreshUi(true);});
$('cHm').addEventListener('click',()=>{campPick.h=Math.max(0,campPick.h-1);refreshUi(true);});
$('cHp2').addEventListener('click',()=>{campPick.h=Math.min(freeHeroes().length,campPick.h+1);refreshUi(true);});
$('cMm').addEventListener('click',()=>{campPick.m=Math.max(0,campPick.m-1);refreshUi(true);});
$('cMp').addEventListener('click',()=>{campPick.m=Math.min(freeLegion().length,campPick.m+1);refreshUi(true);});
$('cGo').addEventListener('click',()=>{const c=G.selCamp?getCamp(G.selCamp):null;if(c)launchRaid(c);});
$('cBack').addEventListener('click',()=>{const c=G.selCamp?getCamp(G.selCamp):null;if(c)recallRaid(c);});
$('cX').addEventListener('click',()=>{G.selCamp=0;refreshUi(true);});
