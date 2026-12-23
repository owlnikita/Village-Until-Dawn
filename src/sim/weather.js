function updateWeather(dt){
  const snow=SEASONS[G.season].snow||SEASONS[G.season].dry;   /* зима и осень: дождя нет (в осени dry:true) */
  if(ADM.rain==='on'&&!snow){G.rainOn=true;G.rainT=30;}else if(ADM.rain==='off'){G.rainOn=false;G.rainT=30;}
  if(snow&&G.rainOn){G.rainOn=false;G.rainT=rnd(120,240);}
  G.rainT-=dt;
  if(G.rainT<=0){
    if(G.rainOn){G.rainOn=false;G.rainT=rnd(120,240);}
    else if(!snow){G.rainOn=true;G.rainT=rnd(22,40);}
    else G.rainT=rnd(10,20);
  }
  const tg=G.rainOn?1:0,st=dt/5;
  G.rain=G.rain<tg?Math.min(tg,G.rain+st):Math.max(tg,G.rain-st);
}
/* ---------- события мира (основа) ----------
   EVENTS[id]={name, can(), start(ev), update(ev,dt), end(ev)}; активное событие лежит в G.event={id,t}.
   Новое событие = новая запись в EVENTS, расписание и сохранение уже работают. */
let bolts=[],flash=0,stormK=0,frostK=0;
const EVENTS={
  storm:{
    name:'Гроза',
    can:()=>G.rainOn&&G.rain>0.8&&!SEASONS[G.season].snow&&!SEASONS[G.season].dry,
    start:ev=>{ev.t=rnd(30,50);ev.strike=rnd(2,4);},
    update:(ev,dt)=>{
      if(!G.rainOn||ev.t<=0)return false;
      ev.strike-=dt;
      if(ev.strike<=0){ev.strike=rnd(4,9);lightning();}
      return true;
    },
    end:()=>{toast('Гроза утихла.','',2200);}
  },
  /* мороз: в любой зиме. Время от времени случайное здание покрывается льдом и перестаёт работать (как при паразите):
     лёд разбивается касанием или отваливается сам через 10 с. */
  /* осенний вихрь: только осенью. Воронка из листьев медленно бредёт по карте ~30 с. Здания внутри неё раз в ~2 с теряют 3% прочности
     (не смертельно: до 1 HP), а все живые существа (жители, герои, монстры, звери) закручиваются вокруг и в ядре вылетают в стороны. */
  whirl:{
    name:'Вихрь',
    cool:[70,140],
    can:()=>G.season==='autumn',
    start:ev=>{
      ev.t=rnd(24,34);ev.R=64;ev.hit=1.5;ev.ang=rnd(0,6.283);ev.sp=rnd(22,32);
      const W=COLS*S,H=ROWS*S,vx0=cam.x,vx1=cam.x+vw/cam.z,vy0=cam.y-PAD,vy1=cam.y+vh/cam.z-PAD;
      let x=BELL.c*S+S/2,y=BELL.r*S+S/2;
      for(let i=0;i<30;i++){   /* стартуем в видимой, уже открытой области, не в тайге */
        const qx=rnd(Math.max(S*2,vx0),Math.min(W-S*2,vx1)),qy=rnd(Math.max(S*2,vy0),Math.min(H-S*2,vy1));
        if(isNaN(qx)||isNaN(qy)||taigaPx(qx,qy)||inFog(qx,qy))continue;x=qx;y=qy;break;
      }
      ev.x=x;ev.y=y;
      toast('Осенний вихрь! Листья несут ветер: он слегка вредит постройкам и разбрасывает всех на пути.','',4200);
    },
    update:(ev,dt)=>{
      if(ev.t<=0||G.season!=='autumn')return false;
      const W=COLS*S,H=ROWS*S;
      ev.ang+=Math.sin(ev.t*0.6)*0.5*dt;
      let nx=ev.x+Math.cos(ev.ang)*ev.sp*dt,ny=ev.y+Math.sin(ev.ang)*ev.sp*dt;
      if(nx<S*2||nx>W-S*2||ny<S*2||ny>H-S*2||taigaPx(nx,ny)){ev.ang+=Math.PI*rnd(0.7,1.3);nx=ev.x;ny=ev.y;}   /* у края карты и тайги разворачивается */
      ev.x=clamp(nx,S,W-S);ev.y=clamp(ny,S,H-S);
      whirlPush(ev,dt);
      ev.hit-=dt;
      if(ev.hit<=0){ev.hit=2.2;whirlDamage(ev);}
      return true;
    },
    end:()=>{toast('Вихрь рассеялся.','',2200);}
  },
  frost:{
    name:'Мороз',
    can:()=>!!SEASONS[G.season].snow,   /* любая зима, обычная и вечная */
    start:ev=>{ev.t=rnd(30,50);ev.ice=rnd(3,6);},
    update:(ev,dt)=>{
      if(ev.t<=0||!SEASONS[G.season].snow)return false;
      ev.ice-=dt;
      if(ev.ice<=0){ev.ice=rnd(5,9);if(Math.random()<0.35)iceRandom();}
      return true;
    },
    end:()=>{}
  }
};
const ICE_TIME=10;
function iceRandom(){
  const c=G.buildings.filter(b=>!(b.stun>0)&&b.warm===false&&(TYPES[b.type].prod||b.type==='tower'||b.type==='academy'));   /* у очага лёд не липнет */
  if(!c.length)return;
  const b=c[Math.floor(Math.random()*c.length)];
  b.stun=ICE_TIME;b.iced=true;
  dust(ex(b),bcy(b),'#bfe4ff',14);popText(ex(b),b.r*S-6,'Лёд','#bfe4ff');
}
function breakIce(b){
  b.stun=0;b.iced=false;
  dust(ex(b),bcy(b),'#e8f6ff',16);dust(ex(b),bcy(b),'#8fc8f0',8);popText(ex(b),b.r*S-6,'Лёд разбит','#e8f6ff');
  AUD.play('tick');
}
function lightning(){
  const W=COLS*S,H=ROWS*S;
  /* карта большая: большинство ударов целим в видимую область экрана, чтобы гроза была заметна */
  const vx0=cam.x,vx1=cam.x+vw/cam.z,vy0=cam.y-PAD,vy1=cam.y+vh/cam.z-PAD;
  const inV=(a,b)=>a>=vx0&&a<=vx1&&b>=vy0&&b<=vy1;
  const rp=()=>Math.random()<0.75?[rnd(Math.max(S,vx0),Math.min(W-S,vx1)),rnd(Math.max(S,vy0),Math.min(H-S,vy1))]:[rnd(S,W-S),rnd(S,H-S)];
  let q=rp(),x=q[0],y=q[1];
  for(let i=0;i<12&&(taigaPx(x,y)||isNaN(x)||isNaN(y));i++){q=rp();x=q[0];y=q[1];}
  if(isNaN(x)||isNaN(y)){x=rnd(S,W-S);y=rnd(S,H-S);}
  const pickV=a=>{const v=a.filter(o=>inV(o.x!==undefined?o.x:ex(o),o.y!==undefined?o.y:ey(o)));const l=(v.length&&Math.random()<0.8)?v:a;return l[Math.floor(Math.random()*l.length)];};   /* в тайге идёт снег, гроз там нет */
  /* цели: монстры, башни (громоотводы), любые постройки; в тайге гроз нет */
  const r=Math.random(),own=G.buildings.filter(b=>!inTaiga(b.c,b.r)),towers=own.filter(b=>b.type==='tower'),mobs=G.mobs.filter(m=>!m.dead&&!taigaPx(m.x,m.y));
  if(r<0.3&&mobs.length){const m=pickV(mobs);x=m.x;y=m.y;}
  else if(r<0.5&&towers.length){const b=pickV(towers);x=ex(b);y=ey(b);}
  else if(r<0.7&&own.length){const b=pickV(own);x=ex(b);y=ey(b);}
  const pts=[[x+rnd(-25,25),y-340]],n=7;
  for(let i=1;i<n;i++)pts.push([x+rnd(-14,14)*(1-i/n),y-340+(340*i/n)]);
  pts.push([x,y]);
  bolts.push({pts:pts,life:0.28});flash=1;
  {const dd=dist(x,y,cam.x+vw/cam.z/2,cam.y+vh/cam.z/2-PAD)/S;AUD.play('thunder',{delay:Math.min(2.2,0.1+dd*0.06),v:clamp(1.1-dd*0.03,0.3,1)});}
  dust(x,y,'#fff6a8',14);popText(x,y-30,'⚡','#fff6a8');
  const R=38;
  G.mobs.slice().forEach(m=>{if(!m.dead&&dist(m.x,m.y,x,y)<=R)hitMob(m,45);});
  /* попадание в здание: ближайшее к удару теряет 25% максимальной прочности, без уведомления */
  let hb=null,hd=R;
  G.buildings.forEach(b=>{const d=dist(ex(b),ey(b),x,y);if(d<=hd){hd=d;hb=b;}});
  if(hb)hitBuilding(hb,hb.maxHp*0.25);
  G.villagers.slice().forEach(v=>{if(dist(v.x,v.y,x,y)<=R*0.6)hitVillager(v,12);});
  G.heroes.forEach(h=>{if(dist(h.x,h.y,x,y)<=R*0.6)hitHero(h,12);});
}
/* ---------- тепло ----------
   Зимой здания вне тепла работают хуже (добыча ×(1−0,4·снег)) и могут покрыться льдом; зажжённый очаг (HEAT_R) и колокол (BELL_R) греют.
   Очаг жжёт дерево, пока идёт снег; дерева нет: очаг гаснет. Тепло пересчитывается раз в 0,25 с и лежит в b.warm. */
const HEAT_R=150,BELL_R=95,HEARTH_BURN=0.14,WINTER_HEAT=0.012,FARM_ETERNAL=0.4;
/* зима: фермы не работают (в вечной зиме работают на 40%, иначе игра не пройти без рыбалки с первого дня),
   всё население топит жильё: WINTER_HEAT дерева в секунду на жителя, очаги жгут HEARTH_BURN; на сложности умножается на heat */
function farmFactor(){return Math.max(0,1-G.snow*(G.eternal?1-FARM_ETERNAL:1));}
function hearthBurn(){return HEARTH_BURN*diffD().heat;}
function coldMul(b){return (G.snow>0.01&&b.warm===false&&b.type!=='fisher')?1-0.4*G.snow:1;}
function updateHearths(dt){
  if(G.snow>0.05)G.buildings.forEach(h=>{
    if(h.type!=='hearth')return;
    const need=hearthBurn()*dt;
    if(G.res.wood>=need){G.res.wood-=need;h.lit=true;}
    else{if(h.lit!==false)popText(ex(h),h.r*S-6,'Очаг погас','#ffb36b');h.lit=false;}
  });
  G.warmT=(G.warmT||0)-dt;if(G.warmT>0)return;G.warmT=0.25;
  const src=G.buildings.filter(h=>(h.type==='hearth'&&h.lit!==false)||h.type==='bell');
  G.buildings.forEach(b=>{
    const x=ex(b),y=bcy(b);
    b.warm=b.type==='fisher'||src.some(h=>dist(x,y,ex(h),bcy(h))<=(h.type==='bell'?BELL_R:HEAT_R));
  });
}
function updateEvents(dt){
  if(G.evCd===undefined)G.evCd=rnd(20,45);
  if(ADM.storm==='on'&&!SEASONS[G.season].snow&&!SEASONS[G.season].dry&&!G.rainOn){G.rainOn=true;G.rainT=40;}
  if(G.event){
    const def=EVENTS[G.event.id];
    G.event.t-=dt;
    if(!def||!def.update(G.event,dt)){if(def)def.end(G.event);G.event=null;G.evCd=(def&&def.cool)?rnd(def.cool[0],def.cool[1]):rnd(40,100);}
    return;
  }
  if(ADM.storm==='off')return;
  G.evCd-=dt;
  if(G.evCd>0)return;
  const ids=Object.keys(EVENTS).filter(id=>EVENTS[id].can()),force=ADM.storm==='on';
  if(ids.length){
    const id=ids[Math.floor(Math.random()*ids.length)];
    G.event={id:id,t:0};EVENTS[id].start(G.event);
  }else G.evCd=rnd(5,10);
}
/* ---------- осенний вихрь: толчок существ, урон зданиям, отрисовка ---------- */
const whirl={x:-999,y:-999,R:64,k:0,tm:0},tosses=[],WL_COL=['#e0902c','#c8502a','#e6c13a','#a8541e','#d9a23a'],lastToss=new WeakMap();
function tossFree(x,y,from){
  const c=Math.floor(x/S),r=Math.floor(y/S);
  if(c<0||c>=COLS||r<0||r>=ROWS||waterT[r][c]===1||buildingAt(c,r))return false;   /* не в глубокую воду и не в здание */
  const c0=Math.floor(from.x/S),r0=Math.floor(from.y/S);
  if(c0>=0&&c0<COLS&&r0>=0&&r0<ROWS&&hill[r][c]!==hill[r0][c0]&&!ramp[r][c]&&!ramp[r0][c0])return false;   /* не взлетаем на холм и не падаем с него */
  return true;
}
function tossMove(o,dx,dy){
  const nx=o.x+dx,ny=o.y+dy;
  if(tossFree(nx,ny,o)){o.x=nx;o.y=ny;return;}
  if(tossFree(nx,o.y,o))o.x=nx;else if(tossFree(o.x,ny,o))o.y=ny;   /* скользим вдоль препятствия */
}
function whirlCreatures(){
  const a=[];
  G.villagers.forEach(v=>a.push(v));G.heroes.forEach(h=>a.push(h));
  G.mobs.forEach(m=>{if(!m.dead&&!(m.def&&m.def.boss))a.push(m);});   /* боссы слишком тяжёлые */
  if(G.fauna)G.fauna.animals.forEach(an=>{if(!an.away)a.push(an);});
  return a;
}
function whirlPush(ev,dt){
  const R=ev.R,now=whirl.tm;   /* монотонные часы: G.t обнуляется каждый день */
  whirlCreatures().forEach(o=>{
    if(o.hp<=0||o.dead)return;
    const dx=o.x-ev.x,dy=o.y-ev.y,d=Math.max(1,Math.hypot(dx,dy));
    if(d>=R)return;
    const s=1-d/R,ox=dx/d,oy=dy/d,tx=-oy,ty=ox;
    tossMove(o,(ox*0.55+tx)*s*70*dt,(oy*0.55+ty)*s*70*dt);   /* закручивает вокруг центра и слегка выносит наружу */
    if(d<R*0.38){   /* в ядре: бросок в случайную сторону, не чаще раза в 3 с на существо */
      const lt=lastToss.get(o)||-99;
      if(now-lt>3&&Math.random()<dt*1.6){
        lastToss.set(o,now);
        const a=Math.atan2(oy,ox)+rnd(-1.1,1.1),v=rnd(150,210);
        tosses.push({o:o,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0.7,T:0.7});
        dust(o.x,o.y,WL_COL[Math.floor(Math.random()*5)],6);
      }
    }
  });
}
function whirlDamage(ev){
  if(ADM.god)return;
  G.buildings.forEach(b=>{
    if(b.hp<=1||rectDist(b,ev.x,ev.y)>ev.R*0.7)return;
    const d=Math.min(b.maxHp*0.03*(1-0.05*upLv('armor')),b.hp-1);   /* слегка и не смертельно: прочность не падает ниже 1 */
    if(d<=0)return;
    b.hp-=d;b.flash=0.12;popText(ex(b),b.r*S,'-'+Math.max(1,Math.round(d)),'#e0902c');
    dust(ex(b),bcy(b),'#e6c13a',5);
  });
}
function updateWhirlFx(dt){
  const w=(G&&G.event&&G.event.id==='whirl')?G.event:null;
  if(w){whirl.x=w.x;whirl.y=w.y;whirl.R=w.R;}
  const tg=w?1:0;whirl.k=whirl.k<tg?Math.min(tg,whirl.k+dt/2.5):Math.max(tg,whirl.k-dt/2.5);
  whirl.tm+=dt;
  for(let i=tosses.length-1;i>=0;i--){   /* летящие существа тормозят к концу броска */
    const t=tosses[i],q=t.t/t.T;
    if(t.o.dead||t.o.hp<=0){tosses.splice(i,1);continue;}
    tossMove(t.o,t.vx*q*dt,t.vy*q*dt);
    t.t-=dt;if(t.t<=0)tosses.splice(i,1);
  }
}
function updateEventFx(dt){
  updateWhirlFx(dt);
  bolts.forEach(b=>b.life-=dt);bolts=bolts.filter(b=>b.life>0);
  flash=Math.max(0,flash-dt*3.2);
  const tg=(G&&G.event&&G.event.id==='storm')?1:0;
  stormK=stormK<tg?Math.min(tg,stormK+dt/3):Math.max(tg,stormK-dt/3);
  const fg=(G&&G.event&&G.event.id==='frost')?1:0;
  frostK=frostK<fg?Math.min(fg,frostK+dt/3):Math.max(fg,frostK-dt/3);
}
document.querySelectorAll('.ico[data-i]').forEach(el=>{el.style.backgroundImage='url("'+ICON[el.dataset.i]+'")';});
function costHtml(cost){
  let s='';
  Object.keys(cost).forEach(k=>{s+='<span class="c" data-r="'+k+'" data-n="'+cost[k]+'"><i class="ico s" style="background-image:url(&quot;'+ICON[k]+'&quot;)"></i>'+cost[k]+'</span>';});
  return s;
}
