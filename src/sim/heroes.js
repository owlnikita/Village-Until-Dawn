/* ---------- герои казармы ---------- */
const HERO={
  paladin:{name:'Паладин',cost:{stone:25,coin:20},sp:55,dmg:16,rate:0.9,reach:18,hp:220,armor:0.3},
  mage:{name:'Огненный колдун',cost:{wood:20,coin:30},sp:46,dmg:12,rate:1.3,reach:105,ranged:true,splash:30},
  healer:{name:'Лекарь',cost:{wood:25,coin:30},sp:50,dmg:0,rate:1.2,reach:70,hp:90,heal:4,book:'med'},   /* нужна книга «Медицина для чайников»; себя не лечит */
  /* летающие защитники живут в гнездовье: не замечают стен и рек, наземные враги без стрел до них не достают */
  hawk:{name:'Сокол',home:'roost',cost:{wood:10,coin:18},sp:115,dmg:7,rate:0.7,reach:18,hp:60,air:1.25,book:'hawk',leash:250,vsAir:1.8},
  griff:{name:'Грифон',home:'roost',cost:{wood:30,coin:45},sp:82,dmg:17,rate:1,reach:22,hp:190,armor:0.2,air:1.05,book:'griff',leash:220},
  drake:{name:'Дракончик',home:'roost',cost:{stone:20,coin:60},sp:66,dmg:12,rate:1.5,reach:90,hp:120,ranged:true,splash:34,air:1.2,book:'drake',leash:200},
  /* ручной волк живёт в псарне: не покупается, его приручают (wolves.js) */
  wolf:{name:'Ручной волк',home:'kennel',tame:true,sp:92,dmg:15,rate:0.65,reach:17,hp:190,armor:.15,leash:250}
};
function heroCap(b){return b.type==='kennel'?1+b.lvl:b.type==='roost'?3:2;}
function heroHX(h){return h.slot===2?0:(h.slot?22:-22);}
function hasBook(k){return !k||!!(G&&G.books&&G.books[k]);}
const HERO_HP=100,PATROL_R=85,LEASH=170;
function getH(id){const a=G.heroes,c=IDX_H[id];if(c!==undefined){const o=a[c];if(o&&o.id===id&&!o.dead)return o;}for(let i=0;i<a.length;i++)if(a[i].id===id&&!a[i].dead){IDX_H[id]=i;return a[i];}return null;}
function heroCount(b){return G.heroes.filter(h=>h.home===b.id).length;}
function addHero(b,kind){
  const used=G.heroes.filter(h=>h.home===b.id).map(h=>h.slot),slot=[0,1,2,3].find(i=>used.indexOf(i)<0)||0;
  const h={id:G.uid++,kind:kind,home:b.id,slot:slot,x:ex(b),y:b.r*S+S+4,hp:HERO[kind].hp||HERO_HP,maxHp:HERO[kind].hp||HERO_HP,cd:0,flash:0,ph:0,moving:false,ang:slot*Math.PI*2/heroCap(b),dir:slot?-1:1,dead:false};
  if(b.heroLost>0)b.heroLost--;   /* новый герой снимает метку погибшего */
  G.heroes.push(h);dust(h.x,h.y-8,'#f2c94c',10);return h;
}
function hitHero(h,d){
  if(ADM.god||h.dead||h.down)return;if(h.kind==='wolf'&&Math.random()<.3){popText(h.x,h.y-30,'Увернулся','#cfe0ff');return;}d/=heroMul();d*=1-.12*upLv('ward');
  d*=(1-(HERO[h.kind].armor||0))*dmgIn();   /* броня паладина */
  h.hp-=d;h.flash=0.12;popText(h.x,h.y-34,'-'+Math.round(d),'#ff8a7a',flyH(h));
  if(h.hp<=0&&h.kind==='wolf'&&getB(h.home)&&!h.exp){wolfDown(h);return;}
  if(h.hp<=0){h.dead=true;fxDeath('h',h);{const hb=getB(h.home);if(hb)hb.heroLost=(hb.heroLost|0)+1;}dust(h.x,h.y-10,'#f2c94c',14);toast(h.kind==='wolf'?(h.name||'Волк')+' погиб, защищая деревню.':HERO[h.kind].name+' пал. '+(HERO[h.kind].home?'Новый ждёт в гнездовье.':'Создайте нового в казарме.'),'bad',2600);}
}
/* воины казармы сидят внутри, пока рядом нет врагов: их не нужно ни рисовать, ни двигать. b.al — сколько секунд ещё тревога */
function barracksAlert(b,dt,engage){
  b.alT=(b.alT||0)-dt;if(b.al>0)b.al-=dt;if(b.alT>0)return;b.alT=.3;if(!engage)return;const x=ex(b),y=bcy(b),R=LEASH+110;
  for(let i=0;i<G.mobs.length;i++){const m=G.mobs[i];if(!m.dead&&!m.guard&&dist(m.x,m.y,x,y)<R){b.al=3;return;}}
}
/* true — герой внутри или идёт к двери */
function heroInside(h,b,bx,by,def,dt){
  if(b.al>0){if(h.in){h.in=0;h.x=bx+(h.slot?10:-10);h.y=by+S/2+4;h._px=h.x;h._py=h.y;dust(h.x,h.y,'#d8c8a0',4);}return false;}
  if(h.in){h.x=bx;h.y=by;return true;}
  const tx=bx+(h.slot?6:-6),ty=by+S/2+3;h.moving=true;moveTo(h,tx,ty,def.sp*.8,dt);if(dist(h.x,h.y,tx,ty)<5){h.in=1;h.moving=false;}
  return true;
}
function updateHeroes(dt){
  const night=hideTime(),engage=night||G.demon;   /* патруль: у людей ночью, у демонов днём; врагов герои атакуют в любое время */
  G.buildings.forEach(b=>{if(b.type==='barracks')barracksAlert(b,dt,engage);});
  G.heroes.forEach(h=>{
    const b=getB(h.home);if(!b){h.dead=true;if(h.kind==='wolf')toast('Псарни больше нет: '+(h.name||'волк')+' ушёл в лес','warn',2600);return;}
    const def=HERO[h.kind],bx=ex(b),by=bcy(b);
    if(def.hp&&h.maxHp<def.hp){h.hp+=def.hp-h.maxHp;h.maxHp=def.hp;}   /* старые герои из сохранений тоже получают новое здоровье */
    h.cd-=dt;h.flash-=dt;h.moving=false;
    if(h.down){h.in=1;h.x=bx;h.y=by+8;return;}
    if(h.kind==='wolf'&&wolfLick(h,bx,by,def,dt))return;
    if(h.exp){h.in=0;raidHero(h,dt,def);return;}   /* герой в походе */
    if(b.type==='barracks'&&heroInside(h,b,bx,by,def,dt))return;
    if(def.heal){healerAI(h,def,bx,by,dt);return;}
    let best=null,bd=1e9;
    if(engage)G.mobs.forEach(m=>{
      if(m.dead||!canHit(def,m)||dist(bx,by,m.x,m.y)>(def.leash||LEASH))return;
      const d=dist(h.x,h.y,m.x,m.y)*(def.vsAir&&flyH(m)?0.45:1);if(d<bd){bd=d;best=m;}
    });
    if(best){
      bd=dist(h.x,h.y,best.x,best.y);
      if(bd>def.reach){moveTo(h,best.x,best.y,def.sp,dt);h.moving=true;}
      else if(def.ranged&&bd<def.reach*0.4){moveTo(h,h.x+(h.x-best.x),h.y+(h.y-best.y),def.sp,dt);h.moving=true;}
      if(bd<=def.reach&&h.cd<=0){
        h.cd=def.rate;
        if(def.ranged){
          fxShot({x1:h.x+7,y1:h.y,h1:24,x2:best.x,y2:best.y,h2:10,life:0.16,col:'#ff7a2a',a1:def.air,a2:flyH(best)});
          dust(best.x,best.y-10,'#ff9a3a',8,flyH(best));
          G.mobs.slice().forEach(m=>{if(!m.dead&&dist(m.x,m.y,best.x,best.y)<=def.splash)hitMob(m,(m===best?def.dmg:def.dmg*0.6)*heroMul()*totemMul(h)*dmgOut(),'magic');});
        }else{
          fxShot({x1:h.x+6,y1:h.y,h1:14,x2:best.x,y2:best.y,h2:10,life:0.1,col:'#fff2b0',a2:flyH(best)});
          hitMob(best,def.dmg*(def.vsAir&&flyH(best)?def.vsAir:1)*(h.kind==='wolf'?wolfMul(h)*wolfBite(h,best):1)*heroMul()*totemMul(h)*dmgOut());
        }
      }
    }else if(def.air){   /* летуны всегда в воздухе: ночью широкий круг, днём тесный над гнездом */
      const R=night?PATROL_R*1.25:34;h.ang+=dt*(night?0.7:0.8);
      moveTo(h,bx+Math.cos(h.ang)*R,by+Math.sin(h.ang)*R*0.85,def.sp*(night?0.75:0.45),dt);h.moving=true;
    }else if(h.kind==='wolf'&&!night){wolfRest(h,bx,by,def,dt);
    }else if(night){
      h.ang+=dt*0.55*h.dir;
      moveTo(h,bx+Math.cos(h.ang)*PATROL_R,by+10+Math.sin(h.ang)*PATROL_R*0.8,def.sp*0.7,dt);h.moving=true;
    }else{
      moveTo(h,bx+heroHX(h),by+S/2+8,def.sp*0.6,dt);h.moving=!(Math.abs(h.x-(bx+heroHX(h)))<1);
    }
  });
  G.heroes=G.heroes.filter(h=>!h.dead);
}
/* лекарь: идёт к самому раненому герою и понемногу лечит его; себя не лечит. Полное здоровье всем героям возвращает рассвет */
function healerAI(h,def,bx,by,dt){
  let hurt=null,hr=2,near=null,nd=1e9;
  G.heroes.forEach(o=>{
    if(o===h||o.dead||o.exp||o.in||o.kind==='healer')return;
    if(dist(bx,by,o.x,o.y)>LEASH+80)return;
    const r=o.hp/o.maxHp;if(r<0.995&&r<hr){hr=r;hurt=o;}
    const d=dist(h.x,h.y,o.x,o.y);if(d<nd){nd=d;near=o;}
  });
  const tg=hurt||near;
  if(tg){
    const d=dist(h.x,h.y,tg.x,tg.y);
    if(d>(hurt?def.reach*0.6:46)){moveTo(h,tg.x,tg.y,def.sp,dt);h.moving=true;}
    if(hurt&&d<=def.reach&&h.cd<=0){
      h.cd=def.rate;hurt.hp=Math.min(hurt.maxHp,hurt.hp+def.heal);
      fxShot({x1:h.x+7,y1:h.y,h1:26,x2:hurt.x,y2:hurt.y,h2:16,life:0.2,col:'#7cf0a0'});
      dust(hurt.x,hurt.y-14,'#7cf0a0',5);popText(hurt.x,hurt.y-38,'+'+def.heal,'#7cf0a0');
    }
  }else if(hideTime()){
    h.ang+=dt*0.4*h.dir;
    moveTo(h,bx+Math.cos(h.ang)*50,by+10+Math.sin(h.ang)*40,def.sp*0.6,dt);h.moving=true;
  }else{
    const tx=bx+(h.slot?22:-22);moveTo(h,tx,by+S/2+8,def.sp*0.6,dt);h.moving=Math.abs(h.x-tx)>=1;
  }
}
function makeHero(kind,bb){
  const b=bb||(G.sel?getB(G.sel):null);const d=HERO[kind];if(!b||b.type!==(d.home||'barracks')||d.tame)return;
  if(heroCount(b)>=heroCap(b)){toast(d.home?'В гнездовье уже 3 летуна':'В казарме уже 2 героя','warn',1800);return;}
  if(!hasBook(d.book)){AUD.play('deny');toast('Нужна книга «'+BOOKS[d.book].name+'»: её продаёт караван','warn',2400);return;}
  if(!canAfford(d.cost)){AUD.play('deny');toast('Не хватает: '+missingList(d.cost),'warn',1800);return;}
  AUD.play('hero');pay(d.cost);addHero(b,kind);refreshUi(true);
}
