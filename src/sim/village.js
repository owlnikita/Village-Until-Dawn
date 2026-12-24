const NAVS=new WeakMap();
function moveStraight(o,tx,ty,sp,dt){
  const dx=tx-o.x,dy=ty-o.y,d=hyp(dx,dy);
  if(d<=sp*dt+0.5){o.x=tx;o.y=ty;return true;}
  o.x+=dx/d*sp*dt;o.y+=dy/d*sp*dt;o.ph+=dt*9;return false;
}
function moveTo(o,tx,ty,sp,dt){
  if(flyH(o)){o.navWall=0;return moveStraight(o,tx,ty,sp,dt);}   /* по воздуху — напрямик */
  navRebuild();
  const mob=!!o.def;o.navWall=0;
  let st=NAVS.get(o);if(!st){st={gk:-1,path:null,i:0,t:0,v:-1};NAVS.set(o,st);}
  const gc=tcol(tx),gr=trow(ty),gk=gr*COLS+gc;
  st.t-=dt;
  if(gk!==st.gk||st.t<=0||st.v!==navVer){
    st.gk=gk;st.v=navVer;st.t=0.6+Math.random()*0.4;
    if(losClear(o.x,o.y,tx,ty,mob,gk))st.path=null;
    else{const p=navPath(tcol(o.x),trow(o.y),gc,gr,mob);st.path=(p&&p.length)?p:null;st.i=0;}
  }
  if(!st.path)return moveStraight(o,tx,ty,sp,dt);
  const P=st.path;
  while(st.i<P.length){
    const id=P[st.i],c=id%COLS,r=(id/COLS)|0,last=(st.i===P.length-1&&id===gk);
    const wx=last?tx:c*S+S/2,wy=last?ty:r*S+S/2;
    if(mob&&navWall[id]&&id!==gk){   /* на пути стена: упираемся и бьём */
      const w=getB(navWall[id]);
      if(w&&rectDist(w,o.x,o.y)<=4){o.navWall=w.id;return false;}
    }
    if(hyp(wx-o.x,wy-o.y)<=sp*dt+0.5){o.x=wx;o.y=wy;st.i++;if(last)return true;continue;}
    const dx=wx-o.x,dy=wy-o.y,d=hyp(dx,dy);
    o.x+=dx/d*sp*dt;o.y+=dy/d*sp*dt;o.ph+=dt*9;return false;
  }
  st.t=0;return false;
}
/* монстр упёрся в стену: она становится его целью */
function mobWall(m){
  if(!m.navWall||m.und)return;
  const w=getB(m.navWall);m.navWall=0;
  if(w&&w.type==='wall'&&!(m.target&&m.target.k==='b'&&m.target.id===w.id)){m.target={k:'b',id:w.id};m.tcd=1.2;}
}
function rectDist(b,px,py){
  const n=bs(b),x0=b.c*S+3,x1=(b.c+n)*S-3,y0=b.r*S+4,y1=(b.r+n)*S-4;
  return hyp(Math.max(x0-px,0,px-x1),Math.max(y0-py,0,py-y1));
}
function occHide(b){let n=0;G.villagers.forEach(v=>{if(v.shelter===b.id&&v.state==='hide')n++;});return n;}
function occAll(b){let n=0;G.villagers.forEach(v=>{if(v.shelter===b.id&&(v.state==='flee'||v.state==='hide'))n++;});return n;}
function pickShelter(v){
  let best=null,bd=1e9;
  G.buildings.forEach(b=>{
    if(b.type!=='house'&&b.type!=='bell')return;
    if(occAll(b)>=shelterCap(b))return;
    const d=dist(v.x,v.y,ex(b),ey(b));
    if(d<bd){bd=d;best=b;}
  });
  if(!best){for(let i=0;i<G.buildings.length;i++)if(G.buildings[i].type==='bell')best=G.buildings[i];}
  return best;
}
function toShelter(v){
  v.shelter=0;v.state='flee';
  const b=pickShelter(v);
  v.shelter=b?b.id:0;
}
function jobSlots(b){return (b.type==='farm'&&farmFactor(b)<0.05)?0:TYPES[b.type].slots;}   /* зимой у ферм нет мест */
function assignJobs(){
  if(hideTime())return;
  /* зима: работники ферм освобождаются; когда фермы снова работают, возвращаются на свою ферму */
  const farmOpen=farmFactor()>=0.05;
  G.villagers.forEach(v=>{
    if(!farmOpen){const jb=v.job?getB(v.job):null;if(jb&&jb.type==='farm'&&farmFactor(jb)<0.05){v.winterFrom=jb.id;v.job=0;v.prevJob=0;v.state='idle';v.wait=0;}}
    else if(v.winterFrom){const fb=getB(v.winterFrom);v.winterFrom=0;if(fb&&v.state!=='tower'&&G.villagers.filter(w=>w.job===fb.id).length<TYPES.farm.slots){v.job=fb.id;v.prevJob=fb.id;v.state='walk';}}
  });
  const idle=G.villagers.filter(v=>v.state==='idle'&&!v.job);
  const list=G.buildings.filter(b=>jobSlots(b)>0);
  /* сначала каждый возвращается на своё прежнее место (prevJob), если оно цело и есть свободный слот */
  idle.slice().forEach(v=>{
    if(!v.prevJob)return;
    const b=getB(v.prevJob);
    if(!b||TYPES[b.type].slots<=0){v.prevJob=0;return;}
    if(G.villagers.filter(w=>w.job===b.id).length>=jobSlots(b))return;
    v.job=b.id;v.state='walk';idle.splice(idle.indexOf(v),1);
  });
  const r=G.res;
  const score=b=>{
    if(isTw(b))return b.type==='tower'?-1000:-999;
    if(b.type==='farm')return r.food<50?-500:r.food;
    if(b.type==='wood')return r.wood;
    if(b.type==='stone')return r.stone*1.4;
    return 40+r.coin*2;
  };
  list.sort((a,b)=>score(a)-score(b));
  list.forEach(b=>{
    let free=jobSlots(b)-G.villagers.filter(v=>v.job===b.id).length;
    while(free>0){
      let pick=null,bd=1e9;
      idle.forEach(v=>{const d=dist(v.x,v.y,ex(b),ey(b));if(d<bd){bd=d;pick=v;}});
      if(!pick&&(isTw(b)||(b.type==='farm'&&r.food<25))){
        let cand=null,cs=-1e9;
        G.villagers.forEach(v=>{
          if(!v.job||(v.state!=='work'&&v.state!=='walk'))return;
          const jb=getB(v.job);if(!jb||isTw(jb)||jb.type==='farm')return;
          const sc=score(jb);if(sc>cs){cs=sc;cand=v;}
        });
        pick=cand;
      }
      if(!pick)break;
      const i=idle.indexOf(pick);if(i>=0)idle.splice(i,1);
      pick.job=b.id;pick.prevJob=b.id;pick.state='walk';free--;
    }
  });
}
function killVillager(v,msg){
  const i=G.villagers.indexOf(v);if(i<0)return;
  G.villagers.splice(i,1);fxDeath('v',v);if(G.ai)G.ai.lostV++;
  dust(v.x,v.y-8,'#d8d2c0',8);
  if(msg)toast(msg,'bad',2600);
}
function removeB(b,destroyed){
  if(!destroyed&&b.queue)b.queue.forEach(q=>{Object.keys(q.cost).forEach(r=>{G.res[r]+=q.cost[r];});});
  G.heroes=G.heroes.filter(h=>h.home!==b.id);
  if(G.legion)G.legion=G.legion.filter(u=>u.den!==b.id);
  if(!destroyed&&b.dq)b.dq.forEach(q=>{Object.keys(q.cost).forEach(r=>{G.res[r]+=q.cost[r];});});
  if(destroyed){
    G.villagers.slice().forEach(v=>{if(v.job===b.id&&v.state==='tower')killVillager(v,'Стрелок погиб вместе с укреплением');});
  }
  const i=G.buildings.indexOf(b);if(i>=0)G.buildings.splice(i,1);
  navDirty();
  if(G.sel===b.id)G.sel=null;
  dust(ex(b),bcy(b),'#9a8a6a',14);
}
function destroyB(b){
  const wasBell=b.type==='bell';
  if(G.ai&&!wasBell&&b.type!=='wall'&&b.type!=='trap')G.ai.lostB++;
  sfxAt('collapse',ex(b),bcy(b));removeB(b,true);
  if(G.dark){if(wasBell){darkEnd(true);return;}darkRazed(b);}
  if(wasBell){gameOver();return;}
  toast('Разрушено: '+TYPES[b.type].name,'bad',2200);
}
function hitBuilding(b,d){
  if(ADM.god||inDome(b))return;if(G.dark&&G.dark.rage>0)d*=1.4;
  d*=(1-0.05*upLv('armor'))*dmgIn()*(1+.15*boon('blood'));
  b.hp-=d;b.flash=0.12;sfxAt('bhit',ex(b),bcy(b));
  popText(ex(b),b.r*S,'-'+Math.round(d),'#ff8a7a');
  bellHurt(b);lastStand(b);if(b.hp<=0&&!phoenix(b))destroyB(b);
}
function hitVillager(v,d){
  if(ADM.god)return;
  d*=dmgIn();v.hp-=d;popText(v.x,v.y-22,'-'+Math.round(d),'#ff8a7a');
  if(v.hp<=0)killVillager(v,'Житель погиб');
}
function spawnMob(type,at){
  /* монстры выходят из тьмы по кольцу вокруг самой дальней постройки */
  const def=MOBS[type],bx=BELL.c*S+S/2,by=BELL.r*S+S/2;let far=0;
  G.buildings.forEach(b=>{far=Math.max(far,dist(bx,by,ex(b),bcy(b)));});
  const R0=Math.max(270,far+150);let x=bx,y=by;
  for(let i=0;i<80;i++){ /* ищем точку в тумане, при неудаче отодвигаем кольцо */
    const a=Math.random()*Math.PI*2,R=R0+(i>>3)*30+rnd(0,40);
    x=clamp(bx+Math.cos(a)*R,-10,W+10);y=clamp(by+Math.sin(a)*R,-10,H+12);
    if(inFog(x,y)&&(def.air||waterT[trow(y)][tcol(x)]!==1))break;
  }
  if(at){x=clamp(at.x+rnd(-16,16),-10,W+10);y=clamp(at.y+rnd(-16,16),-10,H+12);}
  const hp=def.oneshot?1:Math.round(def.hp*(1+0.12*(G.day-1)*diffD().hpGrow)*diffD().hpMul*curMod('mobHp'));
  const mob={type:type,def:def,x:x,y:y,hp:hp,maxHp:hp,r:def.r,dm:(1+0.06*(G.day-1)*diffD().dmgGrow)*diffD().dmgMul*curMod('mobDmg'),cd:rnd(0,def.rate),flash:0,tcd:Math.random()*0.5,target:null,ph:Math.random()*6,dead:false};G.mobs.push(mob);
    if(NEWS[type]&&!G.seen[type]){G.seen[type]=true;toast((G.demon&&NEWS_D[type])||NEWS[type],'warn',5200);}
  return mob;
}
function pickType(){return locSwap(pickType0(),null);}
function pickType0(){
  const sp=SEASONS[G.season].spawn||{};
  for(const k in sp)if(!(k==='golem'&&G.day<3)&&Math.random()<sp[k])return k;
  return pickBase();
}
function spawnWave(type){
  const m=spawnMob(type);
  if(type==='bat'){for(let i=0;i<2;i++)spawnMob('bat',{x:m.x,y:m.y});return 3;}   /* стая */
  if(type!=='skel')return mobCost(type);
  const n=2+Math.floor(Math.random()*((G.demon&&G.t>=NSTART)?2:5)); /* группа 2-6, ночью у демонов 2-3 */
  for(let i=1;i<n;i++)spawnMob('skel',{x:m.x,y:m.y});
  return Math.ceil(n/2);
}
function pickBase(){
  const d=G.day,r=Math.random();
  if(d>=3&&Math.random()<Math.min(0.16,0.06+0.02*(d-3)))return 'skel';
  if(d>=4&&Math.random()<Math.min(0.14,0.05+0.02*(d-4)))return 'slime';
  if(d>=5&&Math.random()<Math.min(0.14,0.05+0.02*(d-5)))return 'para';
  if(d>=3&&Math.random()<Math.min(0.10,0.03+0.015*(d-3)))return 'bat';
  if(d>=6&&Math.random()<Math.min(0.12,0.04+0.02*(d-6)))return 'shield';
  if(d>=7&&Math.random()<Math.min(0.10,0.03+0.015*(d-7)))return 'garg';
  if(d>=8&&Math.random()<0.05)return 'necro';
  if(d<2)return 'rot';
  if(d<3)return r<0.65?'rot':'gnaw';
  if(d<6)return r<0.5?'rot':(r<0.78?'gnaw':'shade');
  return r<0.38?'rot':(r<0.68?'gnaw':'shade');
}
function explode(m){
  const R=m.def.rad,d=m.def.dmg*m.dm*diffD().boom;
  G.booms.push({x:m.x,y:m.y-6,r:R,life:0.35});
  dust(m.x,m.y-8,'#8be04e',18);sfxAt('boom',m.x,m.y);
  G.buildings.slice().forEach(b=>{if(rectDist(b,m.x,m.y)<=R)hitBuilding(b,d);});
  G.villagers.slice().forEach(v=>{if(v.state!=='hide'&&v.state!=='tower'&&dist(v.x,v.y-6,m.x,m.y)<=R)hitVillager(v,d*0.6);});
  G.heroes.forEach(h=>{if(!h.in&&!flyH(h)&&dist(h.x,h.y-6,m.x,m.y)<=R)hitHero(h,d*0.6);});
  G.legion.slice().forEach(u=>{if(!flyH(u)&&u.state!=='hide'&&dist(u.x,u.y-6,m.x,m.y)<=R)hitLegion(u,d*0.6);});
}
function killMob(m,reward,boom){
  if(m.dead)return;
  m.dead=true;sagaKill(m,reward);fxDeath('m',m);sfxAt('mobdie',m.x,m.y);
  if(m.guard){const gc=getCamp(m.camp);if(gc){const gi=gc.g.indexOf(m.ge);if(gi>=0)gc.g.splice(gi,1);}}
  if(m.att){const o=getB(m.att);if(o&&!G.mobs.some(x=>x!==m&&!x.dead&&x.att===m.att))o.stun=0;}
  dust(m.x,m.y-10,m.type==='shade'?'#3d3160':'#7a6b58',10,flyH(m));
  if(m.nid&&m.def.raise)G.mobs.forEach(s=>{if(!s.dead&&s.by===m.nid)killMob(s,false);});   /* без некроманта его скелеты рассыпаются */
  if(reward&&!G.dark){if(G.demon){G.devDay++;G.devTotal++;popText(m.x,m.y-38,'поглощён','#c9a0ff');}G.kills++;achEvent('kill');if(!m.by){const cn=sagaCoin(m);G.res.coin+=cn;popText(m.x,m.y-24,'+'+cn,'#f2c94c',flyH(m));}}
  if(m.def.boom&&(reward||boom))explode(m);
}
/* src: вид урона (arrow, magic, spike, frost); щиты и каменная шкура часть его гасят */
function hitMob(m,d,src){
  if(m.dead)return;
  const rs=src&&m.def.res&&m.def.res[src]||1;d*=rs;
  d=locTake(m,d);if(!d)return;d=sagaHit(m,d);m.hp-=d;m.flash=0.1;if(m.hp>0)sfxAt('hit',m.x,m.y);
  popText(m.x+rnd(-4,4),m.y-26,String(Math.max(1,Math.round(d))),rs<0.7?'#93a7b8':'#ffffff',flyH(m));
  if(m.hp<=0)killMob(m,true);
}
function validTarget(t){
  if(!t)return false;
  if(t.k==='b')return !!getB(t.id);
  if(t.k==='h')return !!getH(t.id);
  if(t.k==='l'){const u=getL(t.id);return !!u&&u.state!=='hide';}
  const v=getV(t.id);return !!v&&v.state!=='hide'&&v.state!=='tower';
}
function lookoutFor(m){let best=null,bd=1e9;G.buildings.forEach(b=>{if(b.type!=='lookout')return;const d=rectDist(b,m.x,m.y);if(d<bd){bd=d;best=b;}});return best;}
function acquire(m){
  const def=m.def;
  if(def.para){
    let pb=null,pd=1e9;
    G.buildings.forEach(b=>{
      if(b.type==='bell'||b.type==='wall'||b.type==='house'||b.type==='trap'||b.stun>0)return;
      const d=rectDist(b,m.x,m.y);if(d<pd){pd=d;pb=b;}
    });
    m.target=pb?{k:'b',id:pb.id}:null;return;
  }
  let bestV=null,bdV=1e9;
  G.villagers.forEach(v=>{
    if(v.state==='hide'||v.state==='tower')return;
    const d=dist(m.x,m.y,v.x,v.y-8);if(d<bdV){bdV=d;bestV=v;}
  });
  let bestH=null,bdH=1e9;
  G.heroes.forEach(h=>{if(h.in||h.down||!canHit(def,h))return;const d=dist(m.x,m.y,h.x,h.y-8);if(d<bdH){bdH=d;bestH=h;}});
  let bestL=null,bdL=1e9;
  G.legion.forEach(u=>{if(u.dead||u.state==='hide'||!canHit(def,u))return;const d=dist(m.x,m.y,u.x,u.y-8);if(d<bdL){bdL=d;bestL=u;}});
  let wt=null;
  const vr=def.prefV?200:(def.boss?0:65),gb=G.dark&&G.dark.tgt?darkGoal(m):((m.goal||def.hunt)&&!def.boss)?aiGoalB(m,m.goal||def.hunt):null,near=def.hunt?55:85;
  if(bestH&&bdH<(def.boss?120:near))m.target={k:'h',id:bestH.id};
  else if(bestL&&bdL<(def.boss?120:near))m.target={k:'l',id:bestL.id};
  else if(bestV&&bdV<(gb?30:vr))m.target={k:'v',id:bestV.id};
  else if(gb)m.target={k:'b',id:gb.id};   /* приказ командира важнее */
  else if((def.range||def.boom)&&!def.boss&&(wt=lookoutFor(m)))m.target={k:'b',id:wt.id};   /* стрелки и слаймы идут к вышке */
  else{   /* ближайшее здание ищем, только если нет более важной цели (раньше считали всегда) */
    let bestB=null,bdB=1e9;
    for(let i=0;i<G.buildings.length;i++){const b=G.buildings[i];if(b.type==='trap'||((def.air||def.dig)&&b.type==='wall'))continue;const d=rectDist(b,m.x,m.y);if(d<bdB){bdB=d;bestB=b;}}
    m.target=bestB?{k:'b',id:bestB.id}:null;
  }
}
function actPara(m,dt){
  if(m.att){
    const b=getB(m.att);
    if(!b){m.att=null;m.jy=0;m.target=null;m.tcd=0;return;}
    m.x=ex(b);m.y=(ey(b)-4);m.jy=16;m.attT-=dt;
    if(m.attT<=0)killMob(m,false);
    return;
  }
  if(m.jump){
    const j=m.jump,b=getB(j.id);
    if(!b){m.jump=null;m.jy=0;return;}
    j.t+=dt;const k=Math.min(1,j.t/0.45);
    m.x=j.fx+(ex(b)-j.fx)*k;m.y=j.fy+((ey(b)-4)-j.fy)*k;m.jy=Math.sin(k*Math.PI)*24;
    if(k>=1){
      m.jump=null;m.att=b.id;m.attT=10;m.jy=16;b.stun=10;
      popText(ex(b),b.r*S-6,'Остановлено','#9be04a');dust(ex(b),bcy(b),'#9be04a',8);
    }
    return;
  }
  const tg=m.target;if(!tg||tg.k!=='b')return;
  const b=getB(tg.id);if(!b)return;
  if(rectDist(b,m.x,m.y)>46){moveTo(m,clamp(m.x,b.c*S,(b.c+bs(b))*S),clamp(m.y,b.r*S,(b.r+bs(b))*S),mobSp(m),dt);mobWall(m);}
  else m.jump={id:b.id,t:0,fx:m.x,fy:m.y};
}
/* некромант держится позади и раз в несколько секунд поднимает двух скелетов, не больше четырёх сразу */
function raiseDead(m,dt){
  m.rz=(m.rz===undefined?4:m.rz)-dt;if(m.rz>0)return;
  if(!m.nid)m.nid=G.uid++;
  let n=0;G.mobs.forEach(s=>{if(!s.dead&&s.by===m.nid)n++;});
  if(n>=4||inFog(m.x,m.y)||(!G.demon&&(G.t>=BURN-4||G.t<NSTART))){m.rz=2;return;}
  m.rz=m.def.raise;m.cd=Math.max(m.cd,1);
  for(let i=0;i<2;i++){const s=spawnMob('skel',m);s.by=m.nid;s.goal=m.goal;}
  dust(m.x,m.y,'#7cf0a0',16);popText(m.x,m.y-30,'Восстаньте!','#7cf0a0');sfxAt('orb',m.x,m.y);
}
function actMob(m,dt){
  if(m.def.para){actPara(m,dt);return;}
  if(m.def.raise)raiseDead(m,dt);if(m.def.dig)locStep(m,dt);
  const tg=m.target,def=m.def;if(!tg)return;
  let tx,ty,reach,obj;
  if(tg.k==='b'){
    obj=getB(tg.id);if(!obj)return;
    tx=clamp(m.x,obj.c*S+3,obj.c*S+S-3);ty=clamp(m.y,obj.r*S+4,obj.r*S+S-4);
    reach=def.range?def.range:m.r*0.6+3;
  }else if(tg.k==='h'){
    obj=getH(tg.id);if(!obj)return;tx=obj.x;ty=obj.y;reach=def.range?def.range:m.r+8;
  }else if(tg.k==='l'){
    obj=getL(tg.id);if(!obj)return;tx=obj.x;ty=obj.y;reach=def.range?def.range:m.r+8;
  }else{
    obj=getV(tg.id);if(!obj)return;
    tx=obj.x;ty=obj.y;reach=def.range?def.range:m.r+6;
  }
  const d=dist(m.x,m.y,tx,ty);
  if(d>reach){moveTo(m,tx,ty,mobSp(m),dt);mobWall(m);}
  else if(def.boom){killMob(m,false,true);}
  else if(m.cd<=0){
    m.cd=def.rate;
    if(def.range){fxShot({x1:m.x,y1:m.y,h1:16,x2:tg.k==='b'?ex(obj):obj.x,y2:tg.k==='b'?bcy(obj):obj.y,h2:14,life:0.18,col:def.fire?(G.demon?'#ffd76a':'#ff7a2a'):def.raise?'#7cf0a0':'#ef5ff5',a1:def.air,a2:flyH(obj)});}
    if(def.splash){const k=def.dmg*m.dm*0.5;G.buildings.slice().forEach(b=>{if(b!==obj&&b.type!=='trap'&&rectDist(b,tx,ty)<=def.splash)hitBuilding(b,k);});dust(tx,ty,'#ff8a2a',14);}
    if(tg.k==='b'){hitBuilding(obj,def.dmg*m.dm);if(getB(obj.id))locHit(m,obj);}else if(tg.k==='h')hitHero(obj,def.dmg*m.dm);else if(tg.k==='l')hitLegion(obj,def.dmg*m.dm);else hitVillager(obj,def.dmg*m.dm);
  }
}
function updateVillagers(dt){
  const evening=hideTime(),vs=curMod('villSpeed');
  G.villagers.slice().forEach(v=>{
    let b=v.job?getB(v.job):null;
    if(G.demon&&evening&&v.state==='exposed'){v.hp-=3*dt;if(Math.random()<0.1)dust(v.x,v.y-10,'#9a9aa8',2);if(v.hp<=0){killVillager(v,'Демон сгорел на солнце');return;}}   /* без места в доме днём — горит */
    if(v.job&&!b){v.job=null;if(v.state==='walk'||v.state==='work'||v.state==='tower')v.state='idle';}
    if(evening){
      if(v.state==='idle'||v.state==='walk'||v.state==='work'){
        if(!(b&&isTw(b))){v.job=null;toShelter(v);}
      }
    }else if(v.state==='hide'||v.state==='flee'||v.state==='exposed'){
      v.state='idle';v.shelter=0;v.wait=rnd(0,1);
    }
    if(v.state==='idle'){
      v.wait-=dt;
      if(v.wait<=0){v.tx=BELL.c*S+S/2+rnd(-55,55);v.ty=BELL.r*S+S+rnd(-10,50);v.wait=rnd(2,5);}
      moveTo(v,v.tx,v.ty,20*vs,dt);
    }else if(v.state==='walk'){
      if(b&&moveTo(v,ex(b),ey(b),34*vs,dt)){v.state=isTw(b)?'tower':'work';}
    }else if(v.state==='work'){
      if(b){
        const def=TYPES[b.type];
        if(def.prod&&!(b.stun>0)){
          const m=1+0.6*(b.lvl-1),f=((G.demon||G.res.food>0)?1:0.5)*(v.plg>0?.4:1);
          Object.keys(def.prod).forEach(k=>{G.res[k==='rare'?rareAt(b.c,b.r)||'stone':k]+=def.prod[k]*m*f*dt*curMod(k+'Prod',b)*coldMul(b)*citMul(b)*(b.type==='farm'?farmFactor(b):1);});
        }
      }
    }else if(v.state==='flee'){
      const sb=getB(v.shelter);
      if(!sb){toShelter(v);}
      else if(moveTo(v,ex(sb),ey(sb),38*vs,dt)){v.state=(occHide(sb)<shelterCap(sb))?'hide':'exposed';}
    }else if(v.state==='hide'){
      if(!getB(v.shelter)){toShelter(v);}
    }
  });
}
const MOBSORT=[],mobCmpX=(a,b)=>a.x-b.x;
function updateMobs(dt){
  const mobs=G.mobs,n0=mobs.length;
  for(let i=0;i<n0;i++){
    const m=mobs[i];
    m.cd-=dt;m.flash-=dt;m.tcd-=dt;if(m.slow>0)m.slow-=dt;
    if(m.guard){guardAI(m,dt);if(m.hp<=0)killMob(m,false);continue;}   /* стража лагеря живёт по своим правилам */
    if(!G.demon&&(G.t>=BURN||G.t<NSTART)){m.hp-=(12+(m.def.boss?40:0))*dt;if(Math.random()<0.2)m.flash=0.05;}
    if(m.hp<=0){killMob(m,false);continue;}
    /* цель переоцениваем раз в 0,4–0,6 с, а её живость проверяем раз в 0,12–0,2 с (раньше каждый шаг у каждого монстра) */
    m.vcd=(m.vcd||0)-dt;
    if(m.tcd<=0||(m.target&&m.vcd<=0&&(m.vcd=0.12+Math.random()*0.08,!validTarget(m.target)))){acquire(m);m.tcd=0.4+Math.random()*0.2;}   /* без цели ждём tcd: у только что созданных он случайный, поиск целей размазан по времени */
    if(!sagaMob(m,dt))actMob(m,dt);
  }
  /* расталкивание: сортировка по x и сравнение только с соседями ближе 9 px, почти линейно вместо перебора всех пар */
  const A=MOBSORT;A.length=0;
  for(let i=0;i<mobs.length;i++)if(!mobs[i].dead)A.push(mobs[i]);
  A.sort(mobCmpX);
  for(let i=0;i<A.length;i++){
    const a=A[i],fa=a.def.air,R=fa?16:9;
    for(let j=i+1;j<A.length;j++){
      const b=A[j];if(b.x-a.x>=R)break;if(!b.def.air!==!fa)continue;
      const d=dist(a.x,a.y,b.x,b.y);
      if(d<R&&d>0.01){const p=(R-d)*0.25;const nx=(a.x-b.x)/d,ny=(a.y-b.y)/d;
        if(fa){a.x+=nx*p;a.y+=ny*p;b.x-=nx*p;b.y-=ny*p;continue;}
        if(moveOK(a.x,a.y,a.x+nx*p,a.y+ny*p,true)){a.x+=nx*p;a.y+=ny*p;}
        if(moveOK(b.x,b.y,b.x-nx*p,b.y-ny*p,true)){b.x-=nx*p;b.y-=ny*p;}}
    }
  }
  {let j=0;for(let i=0;i<mobs.length;i++)if(!mobs[i].dead)mobs[j++]=mobs[i];mobs.length=j;}
}
function updateTowers(dt){
  for(let i=0;i<G.buildings.length;i++){
    const b=G.buildings[i],t=b.type;
    if(t==='tower'||t==='ballista'){
      b.cd-=dt;if(t==='tower')b.flash-=dt;
      if(!(b.stun>0||b.cd>0)&&G.villagers.some(v=>v.job===b.id&&v.state==='tower'))shootFrom(b);
    }else if(t==='obelisk'){b.cd-=dt;if(!(b.stun>0||b.cd>0))obeliskHit(b);}
    else if(t==='frost'){b.cd-=dt;if(!(b.stun>0||b.cd>0))frostPulse(b);}
    else if(t==='trap'){b.cd-=dt;if(b.cd<=0&&trapBite(b))i--;}
    else if(t==='bell'){b.cd-=dt;if(!(b.cd>0))bellGuard(b);}
  }
}
/* жители, укрытые у колокола, сами отбиваются камнями: первая ночь без башни не конец игры */
const BELL_SELF=75;
function bellGuard(b){
  const n=occHide(b);b.cd=0.5;if(!n)return;
  let best=null,bd=BELL_SELF;
  G.mobs.forEach(m=>{if(m.dead||m.guard)return;const d=dist(ex(b),bcy(b),m.x,m.y);if(d<bd){bd=d;best=m;}});
  if(!best)return;
  b.cd=1.2;fxShot({x1:ex(b),y1:bcy(b),h1:16,x2:best.x,y2:best.y,h2:10,life:0.12,col:'#ffe9a0',a2:flyH(best)});hitMob(best,1.5*n+1);
}
function lvlDmg(b){return TYPES[b.type].dmg*(1+0.5*(b.lvl-1));}
function shootFrom(b){
  const def=TYPES[b.type],bal=b.type==='ballista',range=towerRange(b),cx=ex(b),cy=bcy(b);
  let best=null,bd=1e9;
  /* башня бьёт ближайшего, баллиста сначала летунов, потом самых крепких */
  G.mobs.forEach(m=>{if(m.dead)return;const d=dist(cx,cy,m.x,m.y-8);if(d>range)return;const s=bal?d*0.2-m.hp-(m.def.air?1000:0):d;if(s<bd){bd=s;best=m;}});
  let bestA=null;   /* нападающие звери: стреляем только по тем, кто сейчас кусает */
  if(!best&&G.fauna)G.fauna.animals.forEach(a=>{if(a.away||!(a.hostile>0))return;const d=dist(cx,cy,a.x,a.y-8);if(d<=range&&d<bd){bd=d;bestA=a;}});
  const o=best||bestA;if(!o)return;
  b.cd=def.rate/(1+0.25*upLv('rapid'))/songMul(b);b.ax=o.x-cx;b.ay=o.y-cy;
  const fire=best&&upLv('fire')>0,air=best?flyH(best):0;
  fxShot({x1:cx,y1:cy,h1:58,x2:o.x,y2:o.y,h2:10,life:0.12,col:fire?'#ff8a2a':'#ffe9a0',a2:air,big:bal});
  if(bestA){hitAnimal(bestA,lvlDmg(b));return;}
  const dm=lvlDmg(b)*(1+.1*upLv('edge'))*forgeMul(b)*ironMul()*(1+.15*boon('sharp'))*(fire?1.25:1)*(bal&&air?1.5:1)*dmgOut();hitMob(best,dm,bal?'bolt':'arrow');chainShot(b,best,dm);
  if(fire){best.burn=3;dust(best.x,best.y-10,'#ff8a2a',4,air);}
}
/* ледяной шпиль: волна холода по всем врагам вокруг */
function frostPulse(b){
  const R=towerRange(b),cx=ex(b),cy=bcy(b);let n=0;
  G.mobs.slice().forEach(m=>{if(m.dead||dist(cx,cy,m.x,m.y)>R)return;n++;m.slow=2;hitMob(m,lvlDmg(b)*(1+.4*boon('cold'))*dmgOut(),'frost');});
  if(!n){b.cd=0.25;return;}
  b.cd=TYPES.frost.rate;fxPulse(cx,cy,R,'#8fdcff');sfxAt('orb',cx,cy,0.7);
}
/* шипы: кусают всех, кто идёт по клетке; каждый укус их немного тупит. true — шипы сломались */
function trapBite(b){
  const x0=b.c*S-3,y0=b.r*S-3;let n=0;
  G.mobs.slice().forEach(m=>{if(m.dead||m.def.air||m.und||m.att||m.guard||m.x<x0||m.y<y0||m.x>x0+S+6||m.y>y0+S+6)return;n++;m.slow=Math.max(m.slow||0,0.9);hitMob(m,lvlDmg(b)*(1+.5*boon('thorn'))*dmgOut(),'spike');});
  if(!n){b.cd=0.12;return false;}
  b.cd=TYPES.trap.rate;b.hp-=(1.5+n*1.5)/(1+boon('thorn'));
  if(b.hp<=0){popText(ex(b),b.r*S,'Сломаны','#ff8a7a');removeB(b,true);return true;}
  return false;
}
