/* ---------- достижения: фундамент ----------
   ACH[id]={name,desc, icon?:{rows:[16 строк],p:{символ:цвет}}, on?:['событие'], test?:G=>bool, secret?:bool,
            reward?:{res:{coin:30},text:'...'}, onUnlock?:G=>{}}
   События игры вызывают achEvent('имя'): проверяются все ещё не полученные достижения с этим событием.
   Постройке можно задать TYPES[тип].req='id достижения': пока оно не получено, постройка закрыта.
   Прогресс общий для всех игр (localStorage). */
const ACH_KEY='derevnya-ach';
const ACH={
  dark_first:{
    name:'Тёмная сторона',desc:'Разрушьте колокол в игре за тьму',on:['dark'],test:()=>Object.keys(DKREC).some(k=>DKREC[k]>=2),reward:{text:'тьма довольна вами'}
  },
  dark_all:{
    name:'Повелитель тьмы',desc:'Пройдите весь поход тьмы на три звезды',on:['dark'],test:()=>DARKMAPS.length>0&&DARKMAPS.every(c=>(DKREC[dkId(c)]|0)>=3),reward:{text:'вас боятся даже боссы'}
  },
  wonder_first:{
    name:'Своими глазами',desc:'Увидьте одно из редких чудес',on:['wonder'],test:()=>wonderCount()>=1,
    reward:{text:'открыт «Дневник чудес» в летописи'}
  },
  wonder_all:{
    name:'Летописец чудес',desc:'Увидьте все редкие чудеса',on:['wonder'],test:()=>wonderCount()>=Object.keys(WONDERS).length,
    reward:{text:'дневник чудес заполнен'}
  },
  night_lord:{
    name:'Рассвет наступил',desc:'Победите главного врага на 30-й день',on:['win'],test:g=>g.won>0,
    reward:{res:{coin:500},text:'+500 монет'}
  },
  first_dawn:{
    name:'Первый рассвет',desc:'Переживите первую ночь',on:['dawn'],test:g=>g.nights>=1,
    reward:{res:{coin:30},text:'+30 монет, открыта постройка «Академия»'}
  },
  wolf_friend:{
    name:'Друг стаи',desc:'Приручите волка',on:['tame'],test:g=>g.heroes.some(h=>h.kind==='wolf'),
    reward:{res:{food:20},text:'+20 еды'}
  },
  winter_is_coming:{
    name:'Winter is coming',desc:'Доживите до наступления первой зимы',on:['season'],test:g=>g.season==='winter',
    reward:{text:'+100 еды в начале каждой из следующих трёх ночей'},
    onUnlock:g=>{g.foodBonus=(g.foodBonus|0)+3;}
  },
  monster_storm:{
    name:'Гроза монстров',desc:'Убейте 100 монстров за одну игру',on:['kill'],test:g=>g.kills>=100,
    reward:{text:'открыта постройка «Статуя монстра»'}
  }
};
ACH.knowledge_power={
  name:'Знания – сила',desc:'Изучите все улучшения в Академии',on:['research'],
  test:g=>Object.keys(UPG).filter(k=>k!=='elixir'&&k!=='lilyburn').every(k=>(g.up[k]|0)>=UPG[k].max),
  reward:{res:{coin:300},text:'+300 монет'}
};
ACH.insight={
  name:'Озарение',desc:'Улучшите «Зоркий глаз» до максимума',on:['research'],
  test:g=>(g.up.sight|0)>=UPG.sight.max,
  reward:{text:'открыта постройка «Вышка»'}
};
TYPES.academy.req='first_dawn';
TYPES.statue.req='monster_storm';
TYPES.lookout.req='insight';
let achSave={};
try{achSave=JSON.parse(localStorage.getItem(ACH_KEY)||'{}')||{};}catch(e){}
function achHas(id){return !!achSave[id];}
function achCount(){return Object.keys(ACH).filter(achHas).length;}
function lockedType(k){if(k==='farm'&&G&&G.demon)return true;if(k==='den')return !(G&&G.demon);const t=TYPES[k];if(t&&t.reqUp)return upLv(t.reqUp)<1&&!ADM.free;if(t&&t.book)return !hasBook(t.book)&&!ADM.free;const r=t&&t.req;return !!r&&!achHas(r)&&!ADM.free;}
function lockHint(k){const t=TYPES[k];if(k==='den')return 'Логово доступно после трансформации в демонов';if(k==='farm')return 'Демоны не едят хлеб: фермы больше не нужны';if(t.book)return 'Нужна книга «'+BOOKS[t.book].name+'»: её продаёт караван';return t.reqUp?'Изучите «'+UPG[t.reqUp].name+'» в Академии':'Откроется: «'+ACH[t.req].name+'»';}
function syncLocks(){
  ORDER.forEach(k=>{const b=btns[k];if(!b)return;const lk=lockedType(k);b.classList.toggle('lock',lk);b.title=lk?lockHint(k):'';});
}
function achUnlock(id){
  const a=ACH[id];if(!a||achHas(id))return false;
  achSave[id]={t:Date.now()};
  try{localStorage.setItem(ACH_KEY,JSON.stringify(achSave));}catch(e){}
  if(a.reward&&a.reward.res&&G)Object.keys(a.reward.res).forEach(k=>{G.res[k]+=a.reward.res[k];});
  if(a.onUnlock){try{a.onUnlock(G);}catch(e){console.warn('ach',id,e);}}
  syncLocks();achBanner(a);
  return true;
}
function achEvent(ev){
  if(!G)return;
  Object.keys(ACH).forEach(id=>{const a=ACH[id];if(achHas(id))return;if(a.on&&a.on.indexOf(ev)<0)return;if(a.test&&a.test(G))achUnlock(id);});
}
const achQ=[];
let achBusy=false;
function achBanner(a){achQ.push(a);if(!achBusy)achNext();}
function achNext(){
  const a=achQ.shift(),el=$('achBn');
  if(!a){achBusy=false;return;}
  achBusy=true;
  el.innerHTML=achIconHtml(a)+'<div><small>Достижение получено</small><b>'+a.name+'</b>'+(a.reward&&a.reward.text?'<i>'+a.reward.text+'</i>':'')+'</div>';
  el.classList.add('show');AUD.play('achievement');
  setTimeout(()=>{el.classList.remove('show');setTimeout(achNext,450);},4200);
}
function achRender(){
  const ids=Object.keys(ACH);let h='';
  ids.forEach(id=>{
    const a=ACH[id],has=achHas(id),hid=a.secret&&!has;
    h+='<div class="ach'+(has?'':' lock')+'">'+(hid?'<div class="ai">?</div>':achIconHtml(a))+'<div class="at"><b>'+(hid?'???':a.name)+'</b><small>'+(hid?'Секретное достижение':a.desc)+'</small>'
      +(has?'<small>Получено: '+new Date(achSave[id].t).toLocaleDateString('ru-RU')+'</small>':'')
      +(a.reward&&a.reward.text&&!hid?'<small class="rw">Награда: '+a.reward.text+'</small>':'')+'</div></div>';
  });
  $('achList').innerHTML=h;
  $('achCnt').textContent='Открыто '+achCount()+' из '+ids.length;
}
function achMenuLabel(){$('bAchMenu').textContent='Достижения ('+achCount()+'/'+Object.keys(ACH).length+')';}
$('bAchMenu').addEventListener('click',()=>{achRender();$('ach').hidden=false;AUD.play('select');});
$('achX').addEventListener('click',()=>{$('ach').hidden=true;});
