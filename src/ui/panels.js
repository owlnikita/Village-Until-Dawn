let lastIn='';
function setHtml(el,html){if(el._h!==html){el._h=html;el.innerHTML=html;}}
function biomeNote(b){
  const k=bioAt(b.c,b.r),m=biomeMul(b),n=BIOMES[k].name.toLowerCase();
  if(b.type==='farm'){if(k===1)return oasis[b.r][b.c]?' · '+n+', у воды: полный урожай и зимой':' · '+n+': урожай 55%, зато и зимой';if(k===4)return ' · тёплый пепел: урожай '+Math.round(ASH_FARM*100)+'%, зато и зимой';if(k===5)return ' · '+n+': +20%, и зимой половина урожая';}
  return m!==1?' · '+n+': '+(m>1?'+':'−')+Math.round(Math.abs(m-1)*100)+'%':'';
}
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
  {const wg=G.selWolf&&!G.sel&&!G.mode&&!G.msel?wolfGroup(G.selWolf):null;if(G.selWolf&&(!wg||!wolfPack(wg).some(wolfSeen)))G.selWolf=0;
    const iw=$('inWolf'),on=!!G.selWolf;if(iw.hidden===on)iw.hidden=!on;
    if(on){$('inDef').hidden=true;$('inSel').hidden=true;$('inMul').hidden=true;wolfPanel(wg);return;}}
  const inDef=$('inDef'),inSel=$('inSel'),im=$('inMul');
  if(G.msel&&(G.mode||G.over||!G.buildings.some(b=>b.type===G.msel.type)))G.msel=null;
  im.hidden=!G.msel;if(G.msel){inDef.hidden=true;inSel.hidden=true;mselRefresh();return;}
  if(!sb){
    inSel.hidden=true;inDef.hidden=false;
    let html;
    if(G.mode){const d=TYPES[G.mode];html='<b>Строим: '+d.name+'.</b> '+d.desc+'. '+(bioTip(G.mode)?bioTip(G.mode)+' ':'')+'Коснитесь свободной клетки. Та же кнопка ещё раз отменяет выбор.';}
    else if(G.phase==='day'||G.phase==='dawn')html='<b>День.</b> Выберите постройку внизу, затем клетку на поле. Коснитесь здания, чтобы улучшить или починить его.';
    else html='<b>Ночь.</b> Бейте монстров касанием по ним. Жители прячутся в домах, лучник стоит в башне.';
    setHtml(inDef,html);
    return;
  }
  inDef.hidden=true;inSel.hidden=false;
  const d=TYPES[sb.type];
  $('sName').textContent=d.name;{const p=$('sPort'),u=(sb.type==='bell'&&BICON['bell'+sb.lvl])||BICON[sb.type]||'';if(p._u!==u){p._u=u;p.src=u;}}
  $('sLvl').textContent=(noUp(sb))?'':'ур. '+sb.lvl;
  $('sHp').textContent=Math.ceil(sb.hp)+' / '+sb.maxHp;
  const p=clamp(sb.hp/sb.maxHp,0,1),bar2=$('sHpBar');
  bar2.style.width=(p*100)+'%';bar2.style.background=p>0.5?'#7cc35e':(p>0.25?'#f0a93a':'#e2554b');
  let info='';
  if(d.prod){
    const k=Object.keys(d.prod)[0],w=countWorkers(sb),m=1+0.6*(sb.lvl-1);
    info=(k==='rare'?RARE_B[rareAt(sb.c,sb.r)]+'. ':'')+'Рабочие '+w+'/'+d.slots+' · '+RES_NOM[k==='rare'?rareAt(sb.c,sb.r)||k:k]+' +'+(d.prod[k]*m*w*curMod(k+'Prod',sb)*coldMul(sb)*(sb.type==='farm'?farmFactor(sb):1)).toFixed(2)+'/с'+(coldMul(sb)<0.99?' · холодно, нужен очаг рядом':'')+(sb.type==='fisher'?' · зимой тепло не нужно':'')+biomeNote(sb)+(citMul(sb)<1?' · скверна: −40%':'');
    if(sb.type==='farm'&&farmFactor(sb)<0.99&&![1,4,5].includes(biomeAt(sb.c,sb.r)))info=farmFactor()<0.05?'Зимой ферма не работает: еду даёт только рыбалка. Работники ушли на другие места.':'Зима: ферма работает на '+Math.round(farmFactor()*100)+'%.';
  }else if(sb.type==='house')info='Места для жителей: '+shelterCap(sb);
  else if(isTw(sb)){
    const a=G.villagers.some(v=>v.job===sb.id&&v.state==='tower');
    info='Стрелок: '+(a?'есть':'нет')+' · урон '+Math.round(lvlDmg(sb))+(sb.type==='ballista'?' (по летунам ×1,5)':'')+' · дальность '+Math.round(towerRange(sb))+(isHill(sb.c,sb.r)?' (высота)':'')+(watched(sb.c,sb.r)?' (вышка рядом)':'');
  }else if(sb.type==='frost')info='Урон '+(+lvlDmg(sb).toFixed(1)+'').replace('.',',')+' всем вокруг каждые '+(d.rate+'').replace('.',',')+' с · дальность '+Math.round(towerRange(sb))+' · враги идут вдвое медленнее';
  else if(sb.type==='trap')info='Урон '+Math.round(lvlDmg(sb))+' каждому, кто идёт по шипам. С каждым укусом тупятся: чините днём.';else if(sb.type==='totem')info='Герои, летуны и волки в круге лечатся и бьют на '+Math.round((.10+.05*sb.lvl)*100)+'% сильнее.';else if(sb.type==='forge')info='Башни и баллисты в круге бьют на '+Math.round((.14+.06*sb.lvl)*100)+'% сильнее.';else if(sb.type==='lantern')info='Враги в круге идут на '+Math.round((.14+.05*sb.lvl)*100)+'% медленнее, больные выздоравливают, скверна отступает.';else if(sb.type==='obelisk')info='Молния: урон '+Math.round(lvlDmg(sb))+' по '+(2+sb.lvl)+' целям · дальность '+Math.round(towerRange(sb));else if(sb.type==='wall')info='Принимает удары вместо построек';
  else if(sb.type==='hearth')info=G.snow<=0.05?'Греет зимой в радиусе 4 клеток. Летом не горит и не тратит дерево.':(sb.lit===false?'Погас: нет дерева. ':'Горит, греет в радиусе 4 клеток. ')+'Расход: '+Math.round(hearthBurn()*60)+' дерева в минуту.';
  else if(sb.type==='lookout')info='Обзор в тумане ×1,5 от башни · стрелки рядом бьют на 15% дальше · приоритетная цель для слаймов и стрелков';
  else if(sb.type==='statue')info='Трофей за грозу монстров. Ничего не делает';
  else if(sb.type==='academy'){const q=sb.queue||[];info=q.length?(q[0].k==='elixir'?'Варит: ':'Изучает: ')+UPG[q[0].k].name+(q.length>1?', в очереди ещё '+(q.length-1):''):'Свободна. Улучшения действуют на всю деревню.';}
  else if(sb.type==='den'){const dn=legionCount(sb),dq=sb.dq||[];info='Монстров '+dn+'/'+LEGION_CAP+(hideTime()&&legionHidden(sb)?' (внутри: '+legionHidden(sb)+', днём сидят в логове)':'')+(dq.length?' · в очереди '+dq.length+', растёт: '+MOBS[dq[0].t].n+' ('+Math.max(0,Math.ceil(LEGION[dq[0].t].time-dq[0].p))+' с)':'')+(dn+dq.length>=LEGION_CAP?' · логово полно':'. Выберите монстра ниже.');}
  else if(sb.type==='kennel'){
    const hs=G.heroes.filter(h=>h.home===sb.id);
    info='Волки '+hs.length+'/'+heroCap(sb)+(hs.length?': '+hs.map(h=>(h.name||'Волк')+' '+(h.down?'ранен, встанет на рассвете':Math.ceil(h.hp)+'/'+h.maxHp+' (урон '+Math.round(HERO.wolf.dmg*(1+.05*(h.xp||0)))+')')).join(', ')+'. Не погибают, пока стоит псарня. Утром приносят еду и находки, с каждой ночью крепнут.':'. Приманите стаю, коснитесь волка и бросайте ему мясо, пока не заполнятся сердца.');
  }
  else if(sb.type==='barracks'||sb.type==='roost'){
    const hs=G.heroes.filter(h=>h.home===sb.id);
    info=(sb.type==='roost'?'Летуны ':'Герои ')+hs.length+'/'+heroCap(sb)+(hs.length?': '+hs.map(h=>HERO[h.kind].name+' '+Math.ceil(h.hp)+'/'+h.maxHp).join(', ')+(sb.type==='barracks'&&hs.every(h=>h.in)?'. Ждут внутри и выйдут, когда рядом появятся враги':''):'. Создайте '+(sb.type==='roost'?'летуна':'героя')+' ниже.')+(heroKinds(sb.type).some(k=>!hasBook(HERO[k].book))?' Новых откроют книги каравана.':'');
  }else{const p=BELLP[sb.lvl],q=BELLP[sb.lvl+1];info=(sb.lvl>1?p.n+': '+p.d+'. ':'')+'Укрытие на '+shelterCap(sb)+'. Если колокол разрушен, игра окончена.'+(G.bellRep?' Починка сегодня дороже в '+bellRepK().toFixed(1).replace('.',',')+' раза, на рассвете цена вернётся.':'')+(q?' Дальше «'+q.n+'»: '+q.d+'. Ещё +2 жителя.':'');}
  if(sb.stun>0)info=sb.iced?'Покрыта льдом: коснитесь, чтобы разбить, или ещё '+Math.ceil(sb.stun)+' с':sb.spr?'Усыплена спорами: ещё '+Math.ceil(sb.stun)+' с':sb.web?'Опутана паутиной: ещё '+Math.ceil(sb.stun)+' с':'Остановлена паразитом: ещё '+Math.ceil(sb.stun)+' с';
  $('sInfo').textContent=info;
  updateHeroActs(sb);
  {const k=sb.type==='kennel';$('wolfActs').hidden=!k;if(k){const c=wolfLureCost();$('wLure').disabled=!canAfford(c)||hideTime();setHtml($('wLureC'),costHtml(c));}}
  $('bellActs').hidden=sb.type!=='bell'||sb.lvl<2;if(sb.type==='bell')ringUi();
  updateDenActs(sb);
  $('airActs').hidden=sb.type!=='market';if(sb.type==='market')$('bAirC').textContent=G.air?(G.air.st?'возвращается':'в пути'):'в другие свои деревни';
  updateJobActs(sb);
  $('upgActs').hidden=sb.type!=='academy';
  const up=$('aUp'),rep=$('aRep'),del=$('aDel');
  if(noUp(sb)||sb.lvl>=maxLvl(sb)){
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
function jobLabel(k){if(k==='fisher')return 'Рыба';if(k==='rare')return 'Промысел';const r=Object.keys(TYPES[k].prod)[0],n=RES_NOM[r]||TYPES[k].name;return n.charAt(0).toUpperCase()+n.slice(1);}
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
$('wLure').addEventListener('click',()=>lureWolves(G.sel?getB(G.sel):null));
$('wFeed').addEventListener('click',()=>feedWolf(wolfGroup(G.selWolf)));
$('wX').addEventListener('click',()=>{G.selWolf=0;refreshUi(true);});
Object.keys(HERO).filter(k=>!HERO[k].tame).forEach(k=>{
  const b=document.createElement('button');b.className='ab';b.type='button';b.dataset.h=k;
  b.innerHTML='<img class="mi" alt="" data-hero="'+k+'"><span class="mn">'+HERO[k].name+'</span><span class="bc"></span>';
  b.addEventListener('click',()=>makeHero(k));$('heroActs').appendChild(b);
});
function updateHeroActs(sb){
  const on=sb.type==='barracks'||sb.type==='roost',box=$('heroActs');box.hidden=!on;if(!on)return;
  const full=heroCount(sb)>=heroCap(sb);
  box.querySelectorAll('[data-h]').forEach(b=>{const d=HERO[b.dataset.h];b.hidden=(d.home||'barracks')!==sb.type||!hasBook(d.book);b.disabled=full||!canAfford(d.cost);setHtml(b.lastElementChild,full?'мест нет':costHtml(d.cost));});
}
function lvlUp(b){b.lvl++;taskEv('upg');b.maxHp=calcMaxHp(b);b.hp=b.maxHp;dust(ex(b),bcy(b),'#f2c94c',8);popText(ex(b),b.r*S,'ур. '+b.lvl,'#f2c94c');}
function upgradeB(b){
  if(!b||b.lvl>=maxLvl(b)||noUp(b))return;
  const c=upCost(b);
  if(!canAfford(c)){AUD.play('deny');toast('Не хватает: '+missingList(c),'warn',1800);return;}
  pay(c);lvlUp(b);AUD.play('upgrade');if(b.type==='bell'){b.rang=2.6;AUD.play('bellToll');fxPulse(ex(b),bcy(b),260,'#ffd76a');const p=BELLP[b.lvl];toast('Колокол вырос до уровня '+b.lvl+'. «'+p.n+'»: '+p.d+'.','good',6000);}
  refreshUi(true);
}
/* ---------- режим улучшения: выбираем сразу несколько построек ----------
   «Улучшить» в карточке открывает его, если таких построек больше одной. G.msel: {type, from, ids}. */
const mselCan=b=>b.type!=='bell'&&b.lvl<3&&!noUp(b);
function mselOpen(b){
  if(!b||noUp(b))return;if(b.type==='bell'){upgradeB(b);return;}
  if(G.buildings.filter(o=>o.type===b.type&&mselCan(o)).length<2){upgradeB(b);return;}
  G.msel={type:b.type,from:b.id,ids:{[b.id]:1}};AUD.play('mode');refreshUi(true);
}
function mselClose(){if(!G.msel)return;const f=getB(G.msel.from);G.msel=null;G.sel=f?f.id:null;}
function mselList(){return G.buildings.filter(b=>G.msel.ids[b.id]);}
/* весь забор: секции, что касаются друг друга (и по диагонали), в том числе через башню */
function fenceOf(b){
  const at=new Map(),seen=new Set([b.id]),q=[b],out=[];
  G.buildings.forEach(o=>{if(o.type==='wall'||isTw(o))at.set(o.c+','+o.r,o);});
  while(q.length){const o=q.pop();if(o.type==='wall')out.push(o);for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){const n=at.get((o.c+x)+','+(o.r+y));if(n&&!seen.has(n.id)){seen.add(n.id);q.push(n);}}}
  return out;
}
function mselSet(l){const o={};l.forEach(b=>{o[b.id]=1;});G.msel.ids=o;AUD.play('select');refreshUi(true);}
function mselTap(b){
  if(!b){return;}
  if(noUp(b)||b.type==='bell'){AUD.play('deny');toast(TYPES[b.type].name+' не улучшается','warn',1500);return;}
  if(G.msel.ids[b.id])delete G.msel.ids[b.id];else if(b.lvl>=3&&b.hp>=b.maxHp){AUD.play('deny');toast('Уже максимальный уровень','warn',1500);return;}else G.msel.ids[b.id]=1;
  AUD.play('select');refreshUi(true);
}
/* сколько построек из списка хватает оплатить: сначала самые низкие уровни. f — цена одной постройки */
function mselPlan(l,f){
  const need={},pay_={},go=[],left=Object.assign({},G.res);
  l.forEach(b=>{const c=f(b),k=Object.keys(c);k.forEach(r=>{need[r]=(need[r]||0)+c[r];});if(ADM.free||k.every(r=>left[r]>=c[r])){k.forEach(r=>{left[r]-=c[r];pay_[r]=(pay_[r]||0)+c[r];});go.push(b);}});
  return {n:l.length,go:go,cost:go.length?pay_:need};
}
function mselUps(){return mselPlan(mselList().filter(mselCan).sort((a,b)=>a.lvl-b.lvl),upCost);}
function mselReps(){return mselPlan(mselList().filter(b=>repairCost(b)).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp),repairCost);}
function mselRefresh(){
  const l=mselList(),w=G.msel.type==='wall',u=mselUps(),r=mselReps(),lv=[1,2,3].map(k=>l.filter(b=>b.lvl===k).length);
  $('uCnt').textContent='выбрано '+l.length;
  $('uInfo').textContent=!l.length?'Касайтесь построек на карте или выберите все сразу.':(u.n?lv.map((n,i)=>n?n+' × ур. '+(i+1):'').filter(Boolean).join(' · ')+'. Каждая поднимется на один уровень.':'Всё выбранное уже максимального уровня.')+(u.n&&u.go.length&&u.go.length<u.n?' Ресурсов хватит на '+u.go.length+' из '+u.n+'.':'');
  const f=getB(G.msel.from),ff=w&&f&&f.type==='wall';$('uFence').hidden=!ff;if(ff)$('uFenceN').textContent=fenceOf(f).length+' секц.';
  const all=G.buildings.filter(b=>b.type===G.msel.type);$('uAllT').textContent='Все «'+TYPES[G.msel.type].name+'»';$('uAllN').textContent=all.length+' шт.';
  const lab=(p,a)=>a+(p.go.length&&p.go.length<p.n?' '+p.go.length+' из '+p.n:p.n>1?' '+p.n:'');
  $('uGo').disabled=!u.go.length;$('uGoT').textContent=lab(u,'Улучшить');setHtml($('uGoC'),u.n?costHtml(u.cost):'');
  $('uRep').hidden=!r.n;$('uRep').disabled=!r.go.length;$('uRepT').textContent=lab(r,'Починить');setHtml($('uRepC'),r.n?costHtml(r.cost):'');
  document.querySelectorAll('#inMul .c').forEach(c=>c.classList.toggle('no',!ADM.free&&G.res[c.dataset.r]<Number(c.dataset.n)));
}
$('uFence').addEventListener('click',()=>{const f=getB(G.msel.from);if(f)mselSet(fenceOf(f));});
$('uAll').addEventListener('click',()=>mselSet(G.buildings.filter(b=>b.type===G.msel.type)));
$('uNone').addEventListener('click',()=>mselSet([]));
$('uX').addEventListener('click',()=>{mselClose();refreshUi(true);});
$('uGo').addEventListener('click',()=>{
  const p=mselUps();if(!p.go.length)return;
  p.go.forEach(b=>{pay(upCost(b));lvlUp(b);});AUD.play('upgrade');
  if(p.go.length===p.n)mselClose();else p.go.forEach(b=>{delete G.msel.ids[b.id];});   /* не хватило на всех: остальные остаются выбранными */
  refreshUi(true);
});
$('uRep').addEventListener('click',()=>{const p=mselReps();if(!p.go.length)return;p.go.forEach(b=>{pay(repairCost(b));bellRepaired(b);b.hp=b.maxHp;dust(ex(b),bcy(b),'#7cc35e',5);});AUD.play('repair');refreshUi(true);});
$('aUp').addEventListener('click',()=>mselOpen(G.sel?getB(G.sel):null));
function repairB(b){
  if(!b)return;
  const c=repairCost(b);if(!c)return;
  if(!canAfford(c)){AUD.play('deny');toast('Не хватает: '+missingList(c),'warn',1800);return;}
  AUD.play('repair');pay(c);bellRepaired(b);b.hp=b.maxHp;dust(ex(b),bcy(b),'#7cc35e',8);refreshUi(true);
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
