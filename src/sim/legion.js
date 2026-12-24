/* ---------- легион: монстры игрока, выращенные в логове ----------
   Логово растит монстров со временем (до LEGION_CAP на логово). Дома они защищают окрестности логова, днём прячутся внутри
   (солнце жжёт), ночью их можно послать на лагерь вместе с жителями и героями. Рисуются в «монстровом» виде с фиолетовой меткой. */
const LEGION_CAP=10;
const LEGION={
  skel:{cost:{coin:5},time:8},
  rot:{cost:{coin:14},time:24},
  gnaw:{cost:{coin:16},time:20},
  shade:{cost:{coin:22,stone:6},time:30},
  para:{cost:{coin:26},time:32},
  slime:{cost:{coin:24,stone:8},time:34},
  golem:{cost:{coin:45,stone:16},time:55},
  bat:{cost:{coin:16},time:18},
  garg:{cost:{coin:42,stone:18},time:48}
};
function getL(id){const a=G.legion,c=IDX_L[id];if(c!==undefined){const o=a[c];if(o&&o.id===id&&!o.dead)return o;}for(let i=0;i<a.length;i++)if(a[i].id===id&&!a[i].dead){IDX_L[id]=i;return a[i];}return null;}
function legionCount(b){let n=0;for(let i=0;i<G.legion.length;i++)if(G.legion[i].den===b.id&&!G.legion[i].dead)n++;return n;}
function queueMonster(b,t){
  if(!G.demon||!b||b.type!=='den'||!LEGION[t])return;
  const d=LEGION[t];b.dq=b.dq||[];
  if(legionCount(b)+b.dq.length>=LEGION_CAP||!canAfford(d.cost)){AUD.play('deny');return;}
  pay(d.cost);b.dq.push({t:t,p:0,cost:Object.assign({},d.cost)});
  AUD.play('select');refreshUi(true);
}
function cancelMonster(b){
  if(!b||!b.dq||!b.dq.length)return;
  const q=b.dq.pop();Object.keys(q.cost).forEach(r=>{G.res[r]+=q.cost[r];});
  AUD.play('select');refreshUi(true);
}
function spawnLegion(den,type){
  /* заказанные днём монстры сразу остаются внутри логова и выйдут только с закатом */
  const def=MOBS[type],hp=def.oneshot?1:Math.max(1,Math.round(def.hp*0.8*(1+0.12*(G.day-1)*diffD().hpGrow)*diffD().hpMul));
  const u={id:G.uid++,type:type,def:def,x:ex(den)+rnd(-14,14),y:ey(den)+rnd(8,22),hp:hp,maxHp:hp,r:def.r,dm:(1+0.06*(G.day-1)*diffD().dmgGrow)*diffD().dmgMul,den:den.id,state:hideTime()?'hide':'home',exp:0,cd:rnd(0,def.rate),flash:0,ph:Math.random()*6,jy:0,wait:0,dead:false};
  G.legion.push(u);return u;
}
function updateDens(dt){
  G.buildings.forEach(b=>{
    if(b.type!=='den'||!b.dq||!b.dq.length||b.stun>0)return;
    const q=b.dq[0];q.p+=dt;
    if(q.p>=LEGION[q.t].time){
      b.dq.shift();const u=spawnLegion(b,q.t);
      dust(ex(b),ey(b)+8,'#b58cff',10);popText(ex(b),ey(b)-24,MOBS[q.t].n,'#d8c0ff');
      if(G.sel===b.id)refreshUi(true);
    }
  });
}
function hitLegion(u,d){
  if(ADM.god||u.dead)return;
  d*=dmgIn();sfxAt('hit',u.x,u.y,.8);u.hp-=d;u.flash=0.12;popText(u.x,u.y-30,'-'+Math.round(d),'#ff8a7a',flyH(u));
  if(u.hp<=0)killLegion(u);
}
function killLegion(u,burn,silent){
  if(u.dead)return;
  u.dead=true;fxDeath('l',u);dust(u.x,u.y-10,'#b58cff',10);
  if(!silent)popText(u.x,u.y-34,burn||'пал','#d8c0ff');
}
function legionBoom(u,c){
  const def=u.def,R=def.rad,d=def.dmg*u.dm*dmgOut();
  G.booms.push({x:u.x,y:u.y-6,r:R,life:0.35});dust(u.x,u.y-8,'#b58cff',18);
  G.mobs.slice().forEach(m=>{if(!m.dead&&!flyH(m)&&dist(m.x,m.y,u.x,u.y)<=R)hitMob(m,d);});
  if(c&&dist(c.x,c.y,u.x,u.y)<=R+30)hitCamp(c,d*1.5);
  killLegion(u,null,true);
}
function legionRaid(u,c,dt){
  const def=u.def;
  if(def.boom){
    let best=null,bd=1e9;
    G.mobs.forEach(m=>{if(m.guard&&m.camp===c.id&&!m.dead){const d=dist(u.x,u.y,m.x,m.y);if(d<bd){bd=d;best=m;}}});
    const tx=(best&&bd<150)?best.x:c.x,ty=(best&&bd<150)?best.y:c.y+12,td=dist(u.x,u.y,tx,ty);
    if(td>14)moveTo(u,tx,ty,def.sp,dt);else legionBoom(u,c);
    return;
  }
  const dmg=Math.max(def.dmg,def.para?5:0)*u.dm*dmgOut();
  raidStep(u,c,dt,def.sp,dmg,def.rate,def.range?def.range:u.r+7,null);
}
function updateLegion(dt){
  if(!G.legion.length)return;
  const sun=hideTime();
  G.legion.forEach(u=>{
    if(u.dead)return;
    u.cd-=dt;if(u.flash>0)u.flash-=dt;
    const den=getB(u.den);if(!den){u.dead=true;return;}
    const def=u.def,hx=ex(den),hy=ey(den)+14;
    if(u.state==='raid'){
      const c=getCamp(u.exp);
      if(!c||c.dead||sun){u.state='ret';u.exp=0;return;}
      legionRaid(u,c,dt);return;
    }
    if(u.state==='ret'){
      if(sun){u.hp-=6*dt;if(Math.random()<0.2)dust(u.x,u.y-10,'#9a9aa8',2);if(u.hp<=0){killLegion(u,'сгорел');return;}}
      if(moveTo(u,hx,hy,def.sp,dt)||dist(u.x,u.y,hx,hy)<26){u.state=sun?'hide':'home';u.wait=0;}
      return;
    }
    if(u.state==='hide'){if(!sun){u.state='home';u.x=hx+rnd(-14,14);u.y=hy+rnd(0,12);}return;}
    if(sun){u.state='hide';return;}
    let best=null,bd=1e9;
    G.mobs.forEach(m=>{if(m.dead||m.guard||!canHit(def,m)||dist(hx,hy,m.x,m.y)>LEASH)return;const d=dist(u.x,u.y,m.x,m.y);if(d<bd){bd=d;best=m;}});
    if(best){
      const reach=def.range?def.range:u.r+7;
      if(def.boom){if(bd>14)moveTo(u,best.x,best.y,def.sp,dt);else legionBoom(u,null);}
      else if(bd>reach)moveTo(u,best.x,best.y,def.sp,dt);
      else if(u.cd<=0){
        u.cd=def.rate;
        if(def.range)fxShot({x1:u.x,y1:u.y,h1:16,x2:best.x,y2:best.y,h2:10,life:0.18,col:'#d8a0ff',a1:def.air,a2:flyH(best)});
        hitMob(best,Math.max(def.dmg,def.para?5:0)*u.dm*dmgOut());
      }
    }else{
      u.wait-=dt;if(u.wait<=0){u.tx=hx+rnd(-34,34);u.ty=hy+rnd(0,24);u.wait=rnd(2,5);}
      moveTo(u,u.tx,u.ty,def.sp*0.5,dt);
    }
  });
  G.legion=G.legion.filter(u=>!u.dead);
}
function legionHidden(b){let n=0;for(let i=0;i<G.legion.length;i++){const u=G.legion[i];if(u.den===b.id&&!u.dead&&u.state==='hide')n++;}return n;}
function updateDenActs(sb){
  const box=$('denActs');box.hidden=sb.type!=='den';if(box.hidden)return;
  const n=legionCount(sb)+(sb.dq?sb.dq.length:0);
  box.querySelectorAll('button[data-m]').forEach(bt=>{const d=LEGION[bt.dataset.m];bt.disabled=n>=LEGION_CAP||!canAfford(d.cost);});
  $('denCancel').disabled=!(sb.dq&&sb.dq.length);
}
(function(){
  const box=$('denActs');
  Object.keys(LEGION).forEach(t=>{
    const d=LEGION[t],bt=document.createElement('button');
    bt.className='ab';bt.type='button';bt.dataset.m=t;
    bt.innerHTML='<img class="mi" alt="" data-mon="'+t+'"><span class="mn">'+MOBS[t].n+'</span><span class="mt">'+d.time+' с</span><span class="bc">'+costHtml(d.cost)+'</span>';
    bt.addEventListener('click',()=>{const b=G.sel?getB(G.sel):null;if(b)queueMonster(b,t);});
    box.appendChild(bt);
  });
  const cb=document.createElement('button');cb.className='ab';cb.type='button';cb.id='denCancel';cb.innerHTML='<span>Отменить последнего</span>';
  cb.addEventListener('click',()=>{const b=G.sel?getB(G.sel):null;if(b)cancelMonster(b);});
  box.appendChild(cb);
})();
