let lastIn='';
function setHtml(el,html){if(el._h!==html){el._h=html;el.innerHTML=html;}}
function refreshUi(force){
  const from=$('insp').offsetHeight;
  refreshUiCore(force);
  inspAnimate(from);
}
function refreshUiCore(force){
  inspSelCheck();
  ORDER.forEach(k=>{
    const b=btns[k],d=TYPES[k];
    b.classList.toggle('on',G.mode===k);
    b.classList.toggle('off',!canAfford(d.cost));
    if(k==='den')b.style.display=G.demon?'':'none';   /* логово видно только демонам */
    const cs=b.querySelectorAll('.c');
    cs.forEach(c=>{c.classList.toggle('no',G.res[c.dataset.r]<Number(c.dataset.n));});
  });
  const sb=G.sel?getB(G.sel):null;
  if(G.sel&&!sb)G.sel=null;
  {const sc=G.selCamp?getCamp(G.selCamp):null;if(G.selCamp&&!sc)G.selCamp=0;
    const ic=$('inCamp');if(ic.hidden!==!sc)ic.hidden=!sc;
    if(sc){$('inDef').hidden=true;$('inSel').hidden=true;campPanelRefresh(sc);return;}}
  const inDef=$('inDef'),inSel=$('inSel');
  if(!sb){
    inSel.hidden=true;inDef.hidden=false;
    let html;
    if(G.mode){const d=TYPES[G.mode];html='<b>Строим: '+d.name+'.</b> '+d.desc+'. Коснитесь свободной клетки. Та же кнопка ещё раз отменяет выбор.';}
    else if(G.phase==='day'||G.phase==='dawn')html='<b>День.</b> Выберите постройку внизу, затем клетку на поле. Коснитесь здания, чтобы улучшить или починить его.';
    else html='<b>Ночь.</b> Бейте монстров касанием по ним. Жители прячутся в домах, лучник стоит в башне.';
    setHtml(inDef,html);
    return;
  }
  inDef.hidden=true;inSel.hidden=false;
  const d=TYPES[sb.type];
  $('sName').textContent=d.name;
  $('sLvl').textContent=(noUp(sb))?'':'ур. '+sb.lvl;
  $('sHp').textContent=Math.ceil(sb.hp)+' / '+sb.maxHp;
  const p=clamp(sb.hp/sb.maxHp,0,1),bar2=$('sHpBar');
  bar2.style.width=(p*100)+'%';bar2.style.background=p>0.5?'#7cc35e':(p>0.25?'#f0a93a':'#e2554b');
  let info='';
  if(d.prod){
    const k=Object.keys(d.prod)[0],w=countWorkers(sb),m=1+0.6*(sb.lvl-1);
    info='Рабочие '+w+'/'+d.slots+' · '+RES_NOM[k]+' +'+(d.prod[k]*m*w*curMod(k+'Prod',sb)*coldMul(sb)).toFixed(2)+'/с'+(coldMul(sb)<0.99?' · холодно, нужен очаг рядом':'')+(sb.type==='fisher'?' · зимой тепло не нужно':'');
    if(sb.type==='farm'&&farmFactor()<0.99)info=farmFactor()<0.05?'Зимой ферма не работает: еду даёт только рыбалка. Работники ушли на другие места.':'Зима: ферма работает на '+Math.round(farmFactor()*100)+'%.';
  }else if(sb.type==='house')info='Места для жителей: '+shelterCap(sb);
  else if(isTw(sb)){
    const a=G.villagers.some(v=>v.job===sb.id&&v.state==='tower');
    info='Стрелок: '+(a?'есть':'нет')+' · урон '+Math.round(lvlDmg(sb))+(sb.type==='ballista'?' (по летунам ×1,5)':'')+' · дальность '+Math.round(towerRange(sb))+(isHill(sb.c,sb.r)?' (высота)':'')+(watched(sb.c,sb.r)?' (вышка рядом)':'');
  }else if(sb.type==='frost')info='Урон '+(+lvlDmg(sb).toFixed(1)+'').replace('.',',')+' всем вокруг каждые '+(d.rate+'').replace('.',',')+' с · дальность '+Math.round(towerRange(sb))+' · враги идут вдвое медленнее';
  else if(sb.type==='trap')info='Урон '+Math.round(lvlDmg(sb))+' каждому, кто идёт по шипам. С каждым укусом тупятся: чините днём.';else if(sb.type==='wall')info='Принимает удары вместо построек';
  else if(sb.type==='hearth')info=G.snow<=0.05?'Греет зимой в радиусе 4 клеток. Летом не горит и не тратит дерево.':(sb.lit===false?'Погас: нет дерева. ':'Горит, греет в радиусе 4 клеток. ')+'Расход: '+Math.round(hearthBurn()*60)+' дерева в минуту.';
  else if(sb.type==='lookout')info='Обзор в тумане ×1,5 от башни · стрелки рядом бьют на 15% дальше · приоритетная цель для слаймов и стрелков';
  else if(sb.type==='statue')info='Трофей за грозу монстров. Ничего не делает';
  else if(sb.type==='academy'){const q=sb.queue||[];info=q.length?(q[0].k==='elixir'?'Варит: ':'Изучает: ')+UPG[q[0].k].name+(q.length>1?', в очереди ещё '+(q.length-1):''):'Свободна. Улучшения действуют на всю деревню.';}
  else if(sb.type==='den'){const dn=legionCount(sb),dq=sb.dq||[];info='Монстров '+dn+'/'+LEGION_CAP+(hideTime()&&legionHidden(sb)?' (внутри: '+legionHidden(sb)+', днём сидят в логове)':'')+(dq.length?' · в очереди '+dq.length+', растёт: '+MOBS[dq[0].t].n+' ('+Math.max(0,Math.ceil(LEGION[dq[0].t].time-dq[0].p))+' с)':'')+(dn+dq.length>=LEGION_CAP?' · логово полно':'. Выберите монстра ниже.');}
  else if(sb.type==='barracks'||sb.type==='roost'){
    const hs=G.heroes.filter(h=>h.home===sb.id);
    info=(sb.type==='roost'?'Летуны ':'Герои ')+hs.length+'/'+heroCap(sb)+(hs.length?': '+hs.map(h=>HERO[h.kind].name+' '+Math.ceil(h.hp)+'/'+h.maxHp).join(', '):'. Создайте '+(sb.type==='roost'?'летуна':'героя')+' ниже.')+(heroKinds(sb.type).some(k=>!hasBook(HERO[k].book))?' Новых откроют книги каравана.':'');
  }else info='Укрытие на 4 жителей: ночью они отбиваются камнями. Если колокол разрушен, игра окончена.';
  if(sb.stun>0)info=sb.iced?'Покрыта льдом: коснитесь, чтобы разбить, или ещё '+Math.ceil(sb.stun)+' с':'Остановлена паразитом: ещё '+Math.ceil(sb.stun)+' с';
  $('sInfo').textContent=info;
  updateHeroActs(sb);
  updateDenActs(sb);
  updateJobActs(sb);
  $('upgActs').hidden=sb.type!=='academy';
  const up=$('aUp'),rep=$('aRep'),del=$('aDel');
  if(noUp(sb)||sb.lvl>=3){
    up.disabled=true;$('aUpT').textContent=(noUp(sb))?'Без улучшений':'Макс. уровень';setHtml($('aUpC'),'');
  }else{
    const c=upCost(sb);up.disabled=!canAfford(c);$('aUpT').textContent='До ур. '+(sb.lvl+1);
    let h='';Object.keys(c).forEach(k=>{h+='<span class="c'+(G.res[k]<c[k]?' no':'')+'"><i class="ico s" style="background-image:url(&quot;'+ICON[k]+'&quot;)"></i>'+c[k]+'</span>';});
    setHtml($('aUpC'),h);
  }
  const rc=repairCost(sb);
  if(!rc){rep.disabled=true;setHtml($('aRepC'),'');}
  else{
    rep.disabled=!canAfford(rc);
    let h='';Object.keys(rc).forEach(k=>{h+='<span class="c'+(G.res[k]<rc[k]?' no':'')+'"><i class="ico s" style="background-image:url(&quot;'+ICON[k]+'&quot;)"></i>'+rc[k]+'</span>';});
    setHtml($('aRepC'),h);
  }
  if(sb.type==='bell'){del.disabled=true;setHtml($('aDelC'),'');}
  else{
    del.disabled=false;
    const rf=refundOf(sb);let h='';
    Object.keys(rf).forEach(k=>{if(rf[k]>0)h+='<span class="c"><i class="ico s" style="background-image:url(&quot;'+ICON[k]+'&quot;)"></i>+'+rf[k]+'</span>';});
    setHtml($('aDelC'),h);
  }
}
/* ---------- перенаправление рабочих между видами добычи ----------
   Выбираете добывающее здание, куда нужны люди, и нажимаете «← <вид добычи>»: один рабочий из ближайшего
   здания этого вида переходит сюда. Кнопки строятся сами из TYPES: любое здание с prod и slots>0
   (новый вид добычи) получает свою кнопку без правок UI. Днём; ночью жители в укрытиях. */
function jobTypes(){return Object.keys(TYPES).filter(k=>TYPES[k].prod&&TYPES[k].slots>0);}
function jobLabel(k){if(k==='fisher')return 'Рыба';const r=Object.keys(TYPES[k].prod)[0],n=RES_NOM[r]||TYPES[k].name;return n.charAt(0).toUpperCase()+n.slice(1);}
function jobFree(b){return jobSlots(b)-G.villagers.filter(w=>w.job===b.id).length;}
function jobWorkers(b){return G.villagers.filter(v=>v.job===b.id&&(v.state==='work'||v.state==='walk'));}
/* лучший источник: здание вида type (не sb) с рабочими; ближайшее, при равенстве то, где людей больше */
function jobSource(sb,type){
  let best=null,bs=1e9;
  G.buildings.forEach(b=>{
    if(b.type!==type||b.id===sb.id)return;
    const w=jobWorkers(b);if(!w.length)return;
    const s=dist(ex(sb),ey(sb),ex(b),ey(b))-w.length*20;
    if(s<bs){bs=s;best=b;}
  });
  if(!best)return null;
  const w=jobWorkers(best);
  return w.find(v=>v.state==='work')||w[0];
}
let jobSig='';
function updateJobActs(sb){
  const box=$('jobActs'),types=jobTypes(),on=types.indexOf(sb.type)>=0;
  box.hidden=!on;if(!on)return;
  const sig=types.join(',');
  if(sig!==jobSig){   /* набор видов добычи изменился: пересобираем кнопки */
    jobSig=sig;box.textContent='';
    const cap=document.createElement('div');cap.className='qh';cap.style.cssText='flex:1 1 100%;margin:0';cap.textContent='Взять рабочего из:';box.appendChild(cap);
    types.forEach(t=>{
      const btn=document.createElement('button');btn.className='ab';btn.type='button';btn.dataset.jt=t;btn.style.flex='1 1 30%';
      const a=document.createElement('span'),c=document.createElement('span');c.className='bc';
      a.textContent='← '+jobLabel(t);btn.appendChild(a);btn.appendChild(c);box.appendChild(btn);
    });
  }
  const night=hideTime()||(!G.demon&&G.phase==='night'),room=jobFree(sb)>0;
  box.querySelectorAll('[data-jt]').forEach(btn=>{
    const t=btn.dataset.jt,same=t===sb.type;
    btn.style.display=same?'none':'';
    if(same)return;
    let n=0;G.buildings.forEach(b=>{if(b.type===t&&b.id!==sb.id)n+=jobWorkers(b).length;});
    btn.disabled=night||!room||n<=0;
    btn.lastElementChild.textContent=n>0?'рабочих '+n:'нет рабочих';
  });
}
function moveWorker(sb,type){
  if(!sb||hideTime()||(!G.demon&&G.phase==='night'))return;
  if(jobFree(sb)<=0){AUD.play('deny');toast('В этом здании нет свободных мест','warn',1800);return;}
  const v=jobSource(sb,type);
  if(!v){AUD.play('deny');toast('Нет рабочих: '+jobLabel(type).toLowerCase(),'warn',1800);return;}
  v.job=sb.id;v.prevJob=sb.id;v.state='walk';
  AUD.play('select');
  refreshUi(true);
}
$('jobActs').addEventListener('click',e=>{const b=e.target.closest('[data-jt]');if(b&&!b.disabled)moveWorker(G.sel?getB(G.sel):null,b.dataset.jt);});
/* ---------- кнопки героев: сами строятся из HERO; закрытые книгой не показываем ---------- */
function heroKinds(type){return Object.keys(HERO).filter(k=>(HERO[k].home||'barracks')===type);}
Object.keys(HERO).forEach(k=>{
  const b=document.createElement('button');b.className='ab';b.type='button';b.dataset.h=k;
  b.innerHTML='<img class="mi" alt="" data-hero="'+k+'"><span class="mn">'+HERO[k].name+'</span><span class="bc"></span>';
  b.addEventListener('click',()=>makeHero(k));$('heroActs').appendChild(b);
});
function updateHeroActs(sb){
  const on=sb.type==='barracks'||sb.type==='roost',box=$('heroActs');box.hidden=!on;if(!on)return;
  const full=heroCount(sb)>=heroCap(sb);
  box.querySelectorAll('[data-h]').forEach(b=>{const d=HERO[b.dataset.h];b.hidden=(d.home||'barracks')!==sb.type||!hasBook(d.book);b.disabled=full||!canAfford(d.cost);setHtml(b.lastElementChild,full?'мест нет':costHtml(d.cost));});
}
function upgradeB(b){
  if(!b||b.lvl>=3||noUp(b))return;
  const c=upCost(b);
  if(!canAfford(c)){AUD.play('deny');toast('Не хватает: '+missingList(c),'warn',1800);return;}
  pay(c);b.lvl++;b.maxHp=calcMaxHp(b);b.hp=b.maxHp;
  dust(ex(b),bcy(b),'#f2c94c',10);
  AUD.play('upgrade');popText(ex(b),b.r*S,'ур. '+b.lvl,'#f2c94c');
  refreshUi(true);
}
$('aUp').addEventListener('click',()=>upgradeB(G.sel?getB(G.sel):null));
function repairB(b){
  if(!b)return;
  const c=repairCost(b);if(!c)return;
  if(!canAfford(c)){AUD.play('deny');toast('Не хватает: '+missingList(c),'warn',1800);return;}
  AUD.play('repair');pay(c);b.hp=b.maxHp;dust(ex(b),bcy(b),'#7cc35e',8);refreshUi(true);
}
$('aRep').addEventListener('click',()=>repairB(G.sel?getB(G.sel):null));
$('aDel').addEventListener('click',()=>{
  const b=G.sel?getB(G.sel):null;if(!b||b.type==='bell')return;
  const rf=refundOf(b);Object.keys(rf).forEach(k=>{G.res[k]+=rf[k];});
  AUD.play('demolish');removeB(b,false);refreshUi(true);
});
$('bPause').addEventListener('click',()=>{
  if(!running||G.over)return;
  G.paused=!G.paused;AUD.play(G.paused?'pause':'resume');$('bPause').textContent=G.paused?'▶':'II';
  if(!G.paused)hideToast();
});
$('bSpeed').addEventListener('click',()=>{
  if(!running||G.over)return;
  G.speed=(G.speed===1)?2:1;AUD.play('tick');$('bSpeed').textContent='×'+G.speed;
});
