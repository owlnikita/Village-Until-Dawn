/* ---------- Академия: улучшения для всей деревни ----------
   Стоимость уровня L (с нуля): базовая цена × k^L, то есть геометрическая прогрессия. */
const UPG={
  fire:{name:'Огненные стрелы',max:1,base:{stone:60,coin:45},k:1,
    desc:l=>l?'Куплено: стрелы башен горят, урон ×1,25 и горение 3 с':'Башни поджигают врагов: урон ×1,25 и горение 3 с'},
  armor:{name:'Укрепление построек',max:10,base:{stone:35,coin:20},k:1.4,
    desc:l=>'Урон по зданиям −'+5*l+'%'+(l<10?', дальше −'+5*(l+1)+'%':'')},
  stonewall:{name:'Как за каменной стеной',max:1,base:{stone:80,coin:40},k:1,
    desc:l=>l?'Куплено: частокол заменён каменной стеной, прочность ×1,6':'Частокол становится каменной стеной: прочность ×1,6, новый вид'},
  sight:{name:'Зоркий глаз',max:2,base:{wood:45,coin:30},k:1.8,
    desc:l=>'Радиус без тумана у зданий +'+20*l+'%'+(l<2?', дальше +'+20*(l+1)+'%':'')},
  fishing:{name:'Рыбацкое дело',max:1,base:{wood:100,stone:80,coin:120},k:1,
    desc:l=>l?'Изучено: рыбацкие дома можно строить у реки':'Откроет рыбацкий дом у реки: еда в 1,3 раза больше фермы, в дождь в 1,4, зимой тепло не нужно'},
  rapid:{name:'Ратата-та-та-та',max:4,base:{wood:50,stone:40,coin:35},k:1.6,
    desc:l=>'Скорострельность башен и баллист +'+25*l+'%'+(l<4?', дальше +'+25*(l+1)+'%':'')},
  lilyburn:{name:'Сжечь лилию',max:1,base:{lily:1},k:1,
    desc:l=>l?'Готово: лилия сгорела. Дни дольше, защитники сильнее':'Путь света. Священный огонь сжигает цветок: день навсегда на 20 с длиннее, башни и герои бьют на 15% сильнее. После этого снадобье вечной жизни сварить нельзя'},
  elixir:{name:'Снадобье вечной жизни',max:1,base:{lily:1},k:1,
    desc:l=>l?'Готово: снадобье сварено':'Путь тьмы (после него лилию сжечь нельзя). Варится целые сутки, день и ночь. Нужна синяя паучья лилия. Пока оно варится, ближайшая ночь (если начать ночью, то следующая) станет втрое сильнее'},
  vacc:{name:'Вакцина от скверны',max:2,base:{food:50,coin:60},k:1.5,mix:'glow',
    desc:l=>l>1?'Готово: скверна больше не вернётся':l?'Больные вылечены, скверна приходит вдвое реже. Сыворотка из светогриба избавит от неё навсегда':'Вылечит всех больных сразу, и скверна станет приходить вдвое реже'},
  edge:{name:'Обсидиановые острия',max:3,base:{obsid:18,coin:40},k:1.6,mix:'amber',
    desc:l=>'Урон башен и баллист +'+10*l+'%'+(l<3?', дальше +'+10*(l+1)+'%':'')},
  lens:{name:'Хрустальные линзы',max:3,base:{cryst:18,coin:40},k:1.6,mix:'glow',
    desc:l=>'Дальность башен, баллист и шпилей +'+6*l+'%'+(l<3?', дальше +'+6*(l+1)+'%':'')},
  mend:{name:'Светогрибной отвар',max:3,base:{glow:18,stone:50},k:1.6,mix:'cryst',
    desc:l=>(l?'Ночью постройки сами чинятся: '+(18*l)+'% прочности в минуту':'Ночью постройки сами понемногу чинятся')+(l&&l<3?', дальше '+18*(l+1)+'%':'')},
  ward:{name:'Янтарные обереги',max:3,base:{amber:18,wood:60},k:1.6,mix:'obsid',
    desc:l=>'Герои, волки и летуны получают урона −'+12*l+'%'+(l<3?', дальше −'+12*(l+1)+'%':'')},
  tools:{name:'Топор и кирка',max:1,base:{wood:50,stone:30,coin:25},k:1,
    desc:l=>l?'Куплено: касайтесь деревьев и камней, чтобы рубить их ради дерева и камня и освобождать место':'Жители получат инструменты: деревья и камни можно рубить касанием, это даёт дерево и камень и освобождает клетку'}
};
function upLv(k){return (G&&G.up&&G.up[k])|0;}
function noUp(b){return b.type==='barracks'||b.type==='academy'||b.type==='statue'||b.type==='lookout'||b.type==='hearth'||b.type==='den'||b.type==='roost';}
function rsCost(k){const u=UPG[k],m=Math.pow(u.k,effLv(k)),c={};Object.keys(u.base).forEach(r=>{c[r]=Math.round(u.base[r]*m);});if(u.mix&&effLv(k)>0)c[u.mix]=6*effLv(k);if(G.demon&&c.food){c.coin=(c.coin||0)+c.food;delete c.food;}return c;}   /* mix: со второго уровня нужен ресурс чужой земли — за ним и летает караван */
const UPR={edge:'obsid',lens:'cryst',mend:'glow',ward:'amber'};
/* время исследования уровня (игровые секунды): растёт с уровнем */
const WALL_LVL=0;
function wallStone(){return upLv('stonewall')>0;}
function syncWallName(){const n=wallStone()?'Стена':'Частокол';TYPES.wall.name=n;const bt=btns.wall;if(bt){const sp=bt.querySelector('.bn');if(sp)sp.textContent=n;refreshIcons();}}
const UTIME={vacc:l=>70+30*l,edge:l=>50+20*l,lens:l=>50+20*l,mend:l=>50+20*l,ward:l=>50+20*l,rapid:l=>Math.round(30*Math.pow(1.4,l)),fire:l=>60,stonewall:l=>50,tools:l=>35,fishing:l=>75,armor:l=>Math.round(25*Math.pow(1.25,l)),sight:l=>Math.round(40*Math.pow(1.5,l)),elixir:l=>Math.round(T),lilyburn:l=>12};
const QMAX=3;
function pendingOf(k){let n=0;G.buildings.forEach(b=>{if(b.queue)b.queue.forEach(q=>{if(q.k===k)n++;});});return n;}
function pendingIn(k){for(let i=0;i<G.buildings.length;i++){const b=G.buildings[i];if(b.queue&&b.queue.some(q=>q.k===k))return b;}return null;}
function effLv(k){return G.up[k]+pendingOf(k);}
function upShown(k){
  /* два взаимоисключающих пути для лилии: тьма (снадобье) и свет (сжечь) */
  if(k==='elixir')return (G.lilyFound||(G.up.elixir|0)>0||pendingOf('elixir')>0)&&!G.blessed&&pendingOf('lilyburn')===0;
  if(k==='vacc')return !!G.plgSeen||G.up.vacc>0||pendingOf('vacc')>0;
  if(UPR[k])return G.res[UPR[k]]>0||G.up[k]>0||pendingOf(k)>0||WORLD.list.indexOf(RARE_BIO[UPR[k]])>=0;
  if(k==='lilyburn')return (G.lilyFound||(G.up.lilyburn|0)>0||pendingOf('lilyburn')>0)&&!((G.up.elixir|0)>0||pendingOf('elixir')>0||G.demon);
  return true;
}
function selAcademy(){const b=G&&G.sel?getB(G.sel):null;return b&&b.type==='academy'?b:null;}
function queueUpg(k,bb){
  const b=bb||selAcademy();if(!b||G.over)return;
  const u=UPG[k],l=effLv(k);if(l>=u.max)return;
  const o=pendingIn(k);
  if(o&&o!==b){AUD.play('deny');toast('Это уже изучается в другой академии','warn',1800);return;}
  b.queue=b.queue||[];
  if(k==='elixir'&&b.queue.length){AUD.play('deny');toast('Сначала завершите другие исследования в этой академии','warn',2200);return;}
  if((k==='lilyburn'&&((G.up.elixir|0)>0||pendingOf('elixir')>0||G.demon))||(k==='elixir'&&(G.blessed||pendingOf('lilyburn')>0))){AUD.play('deny');toast('Вы уже выбрали другой путь для лилии','warn',2200);return;}
  if(b.queue.length>=QMAX){AUD.play('deny');toast('Очередь заполнена','warn',1600);return;}
  const c=rsCost(k);
  if(!canAfford(c)){AUD.play('deny');toast('Не хватает: '+missingList(c),'warn',1800);return;}
  pay(c);const t=UTIME[k](l);
  const it={k:k,t:t,T:t,cost:c};
  if(k==='elixir'){it.boost=(G.t>=NSTART)?G.day+1:G.day;G.boostDay=it.boost;}   /* начали ночью: усиливается следующая ночь */
  b.queue.push(it);
  AUD.play(k==='elixir'?'upgrade':'select');
  if(k==='elixir')toast('Снадобье вечной жизни варится целые сутки. '+(it.boost>G.day?'Следующая':'Ближайшая')+' ночь будет втрое сильнее!','bad',5200);
  else if(k==='lilyburn')toast('Лилия возложена на священный огонь…','good',2400);
  updUpgPanel();refreshUi(true);
}
function cancelUpg(i){
  const b=selAcademy(),q=b&&b.queue&&b.queue[i];if(!q)return;
  Object.keys(q.cost).forEach(r=>{G.res[r]+=q.cost[r];});   /* отмена возвращает всю цену */
  if(q.k==='elixir'&&G.boostDay===q.boost&&G.quotaDay!==q.boost)G.boostDay=0;   /* усиление снимается, если та ночь ещё не началась */
  b.queue.splice(i,1);AUD.play('tick');updUpgPanel();refreshUi(true);
}
function updateResearch(dt){
  G.buildings.forEach(b=>{
    if(b.type!=='academy'||!b.queue||!b.queue.length||b.stun>0)return;
    const q=b.queue[0];q.t-=dt;
    if(q.t>0)return;
    b.queue.shift();G.up[q.k]=Math.min(UPG[q.k].max,G.up[q.k]+1);
    if(q.k==='stonewall'){
      G.buildings.forEach(w=>{if(w.type==='wall'){const r=w.hp/w.maxHp;w.maxHp=calcMaxHp(w);w.hp=w.maxHp*r;}});
      syncWallName();toast('Частокол стал каменной стеной','good',3600);
    }
    AUD.play('upgrade');dust(ex(b),bcy(b),'#8ec5ff',14);
    syncLocks();
    if(q.k==='vacc')plagueOver('');
    if(q.k==='elixir'){G.transformDay=(G.t>=NSTART)?G.day+1:G.day;toast('Снадобье готово! '+(G.transformDay>G.day?'Следующей':'Этой')+' ночью все жители станут демонами. Нападений не будет.','good',6000);}
    else if(q.k==='lilyburn'){G.blessed=true;AUD.play('bless');applyNight();startCine('burn',ex(b),bcy(b));dust(ex(b),bcy(b),'#ffd24a',28);dust(ex(b),bcy(b),'#fff2a8',14);fogGridSync();if(!G.campsGen)genCamps();
      const burnMsg='Лилия сгорела в священном огне. День теперь на 20 с длиннее, а башни и герои бьют на 15% сильнее. В тумане проснулись логова тьмы: посылайте отряды днём.';
      if(G.cine&&G.cine.kind==='burn')G.cine.after=[burnMsg,'good',8000];   /* уведомление показывается после ролика */
      else toast(burnMsg,'good',8000);}
    else toast('Исследовано: '+UPG[q.k].name+(UPG[q.k].max>1?', уровень '+G.up[q.k]:''),'good',3200);
    if(G.sel===b.id)refreshUi(true);
    achEvent('research');
  });
}
function updUpgPanel(){
  const el=$('upg');if(!el||el.hidden||!G)return;
  const sb=selAcademy();
  if(!sb){el.hidden=true;return;}
  const q=sb.queue||[],keys=Object.keys(UPG).filter(upShown);
  const sig=sb.id+'|'+q.map(x=>x.k).join(',')+'|'+keys.map(k=>{const o=pendingIn(k);return G.up[k]+'/'+pendingOf(k)+'/'+(o?o.id:0)+'/'+(canAfford(rsCost(k))?1:0);}).join(',');
  if(el._sig!==sig){
    el._sig=sig;let h='';
    keys.forEach(k=>{
      const u=UPG[k],l=G.up[k],pe=effLv(k),o=pendingIn(k),mx=pe>=u.max,other=o&&o!==sb,full=q.length>=QMAX;
      let btn;
      if(mx)btn='<button class="ab" type="button" disabled><span>'+(l>=u.max?((k==='elixir'||k==='lilyburn')?'Готово':'Макс.'):(k==='elixir'?'Варится':(k==='lilyburn'?'Горит':'В очереди')))+'</span></button>';
      else if(other)btn='<button class="ab" type="button" disabled><span>В другой академии</span></button>';
      else if(k==='elixir'&&q.length)btn='<button class="ab" type="button" disabled><span>Академия занята</span></button>';
      else if(full)btn='<button class="ab" type="button" disabled><span>Очередь полна</span></button>';
      else btn='<button class="ab" type="button" data-u="'+k+'"><span>'+(k==='elixir'?'Сварить':(k==='lilyburn'?'Сжечь':'Изучить'))+'</span><span class="bc">'+costHtml(rsCost(k))+'</span></button>';
      h+='<div class="urow"><img class="uic" alt="" src="'+UICON[k]+'"><div class="utx"><b>'+u.name+'</b><small>'+(u.max>1?'Уровень '+l+' из '+u.max+(pe>l?' (в очереди +'+(pe-l)+')':'')+'. ':'')+u.desc(l)+(mx?'':'. Время: '+UTIME[k](pe)+' с')+'</small></div>'+btn+'</div>';
    });
    h+='<div class="qh">Очередь этой академии ('+q.length+'/'+QMAX+')</div>';
    if(!q.length)h+='<div class="qi"><span class="nm" style="color:var(--mute)">Свободна. Выберите исследование.</span></div>';
    const seen={};
    q.forEach((x,i)=>{
      seen[x.k]=(seen[x.k]||0);const lv=G.up[x.k]+seen[x.k]+1;seen[x.k]++;
      h+='<div class="qi"><div class="nm"><b>'+UPG[x.k].name+(UPG[x.k].max>1?' ур. '+lv:'')+'</b>'
        +(i===0?'<div class="qb"><i id="qbar"></i></div>':'<small style="color:var(--mute)">ждёт: '+x.T+' с</small>')+'</div>'
        +(i===0?'<span id="qtxt" style="color:var(--mute)"></span>':'')+'<button class="ab" type="button" data-c="'+i+'" aria-label="Отменить">✕</button></div>';
    });
    $('upgRows').innerHTML=h;
  }
  const bar=$('qbar'),tx=$('qtxt');
  if(bar&&q[0]){bar.style.width=(100*clamp(1-q[0].t/q[0].T,0,1)).toFixed(1)+'%';if(tx)tx.textContent=Math.ceil(q[0].t)+' с';}
}
$('upgRows').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.u)queueUpg(b.dataset.u);else if(b.dataset.c!==undefined)cancelUpg(+b.dataset.c);
});
$('bUpg').addEventListener('click',()=>{$('upg').hidden=false;AUD.play('select');updUpgPanel();});
$('upgX').addEventListener('click',()=>{$('upg').hidden=true;});
/* горение от огненных стрел */
function updateBurn(dt){
  G.mobs.slice().forEach(m=>{
    if(m.dead||!(m.burn>0))return;
    m.burn-=dt;m.bt=(m.bt||0)-dt;
    if(Math.random()<dt*8)dust(m.x+rnd(-4,4),m.y-12,'#ff8a2a',1);
    if(m.bt<=0){m.bt=0.5;m.hp-=2;m.flash=0.06;if(m.hp<=0)killMob(m,true);}
  });
}
