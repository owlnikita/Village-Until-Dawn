/* ---------- админ-панель ---------- */
(function(){
  const el=$('adm'),body=$('admBody'),msg=$('admMsg');
  const NUM=[['wood','Дерево (старт)',0,99999,1],['stone','Камень (старт)',0,99999,1],['food','Еда (старт)',0,99999,1],['coin','Монеты (старт)',0,99999,1],['vill','Жителей (старт)',0,30,1],['day','Стартовый день',1,99,1],
    ['hp','HP врагов ×',0.1,10,0.1],['dmg','Урон врагов ×',0.1,10,0.1],['spd','Скорость врагов ×',0.3,3,0.1],['cnt','Число врагов ×',0,10,0.1]];
  const TG=[['god','Бессмертие построек и жителей'],['free','Бесплатное строительство'],['reveal','Без тумана (видно всех врагов)'],['peace','Без ночных врагов'],['ai','Командир монстров (ИИ)']];
  const row=(k,l,a)=>'<label class="arow">'+l+'<input type="number" data-k="'+k+'" min="'+a[0]+'" max="'+a[1]+'" step="'+a[2]+'"></label>';
  body.innerHTML='<div data-sec="s">'+
    '<div class="asec">Параметры</div>'+NUM.map(n=>row(n[0],n[1],[n[2],n[3],n[4]])).join('')+
    TG.map(t=>'<label class="arow">'+t[1]+'<input type="checkbox" data-k="'+t[0]+'"></label>').join('')+
    '<label class="arow">Дождь<select data-k="rain"><option value="auto">авто</option><option value="on">всегда</option><option value="off">никогда</option></select></label>'+
    '<label class="arow">Гроза<select data-k="storm"><option value="auto">авто</option><option value="on">всегда</option><option value="off">никогда</option></select></label>'+
    '<div class="asec">Графика и облик</div><div class="agrid"><button class="ab" data-act="perf" type="button"></button></div><div class="agrid"><button class="ab" data-act="skin" type="button"></button><button class="ab" data-act="pskin" type="button"></button></div>'+
    '<div class="amsg" style="color:var(--mute)">Ресурсы, жители и день — для новой игры. Остальное действует сразу и запоминается.</div>'+
    '<div class="agrid"><button class="ab" data-act="startNew" type="button">Новая игра с этим</button><button class="ab" data-act="reset" type="button">Сбросить настройки</button></div></div>'+
  '<div data-sec="l" hidden>'+
    '<div class="asec">Графика и облик</div><div class="agrid"><button class="ab" data-act="perf" type="button"></button></div><div class="agrid"><button class="ab" data-act="skin" type="button"></button><button class="ab" data-act="pskin" type="button"></button></div>'+
    '<div class="asec">Ресурсы</div><div class="agrid g3"><button class="ab" data-act="res" type="button">+500 сырья</button><button class="ab" data-act="coin" type="button">+1000 монет</button><button class="ab" data-act="max" type="button">Всё 9999</button></div>'+
    '<div class="asec">Время</div><div class="agrid g4"><button class="ab" data-act="dusk" type="button">Закат</button><button class="ab" data-act="night" type="button">Ночь</button><button class="ab" data-act="dawn" type="button">Рассвет</button><button class="ab" data-act="day" data-n="1" type="button">+1 день</button></div>'+
    '<div class="agrid g3"><button class="ab" data-act="day" data-n="7" type="button">+7 дней</button><button class="ab" data-act="season" data-n="summer" type="button">Лето</button><button class="ab" data-act="season" data-n="autumn" type="button">Осень</button><button class="ab" data-act="season" data-n="winter" type="button">Зима</button></div>'+
    '<div class="agrid g3"><button class="ab" data-act="birds" data-n="" type="button">Птицы</button><button class="ab" data-act="birds" data-n="crow" type="button">Вороны</button><button class="ab" data-act="birds" data-n="goose" type="button">Гуси</button></div>'+
    '<div class="agrid g3"><button class="ab" data-act="vortex" type="button">Вихрь (осень)</button></div>'+
    '<div class="asec">Автопилот</div><div class="agrid"><button class="ab'+(AP.on?' on':'')+'" data-act="auto" type="button" style="display:flex;align-items:center;justify-content:center;gap:8px"><img src="'+APICON+'" alt="" style="width:24px;height:24px"><span id="apLbl">'+(AP.on?'Выключить ИИ':'Включить ИИ')+'</span></button></div>'+
    '<div class="apch">'+Object.keys(APP).map(k=>'<button class="ab'+(k===AP.p?' on':'')+'" data-act="apChar" data-n="'+k+'" type="button">'+APP[k].n+'</button>').join('')+'</div><div class="amsg" id="apDesc" style="color:var(--mute)">'+apP().d+'.</div>'+
    '<div class="asec">Скорость игры</div><div class="agrid g4">'+[1,2,4,8].map(n=>'<button class="ab" data-act="speed" data-n="'+n+'" type="button">×'+n+'</button>').join('')+'</div>'+
    '<div class="asec">Враги</div><label class="arow">Тип<select id="admMob">'+Object.keys(MOBS).map(k=>'<option value="'+k+'">'+MOBS[k].n+'</option>').join('')+'</select></label>'+
    '<div class="agrid g3"><button class="ab" data-act="spawn" data-n="1" type="button">Создать ×1</button><button class="ab" data-act="spawn" data-n="5" type="button">Создать ×5</button><button class="ab" data-act="kill" type="button">Убить всех</button></div>'+'<div class="agrid"><button class="ab" data-act="plan" type="button">План командира</button></div>'+
    '<div class="asec">Чудеса</div><label class="arow">Какое<select id="admWon">'+Object.keys(WONDERS).map(k=>'<option value="'+k+'">'+WONDERS[k].n+'</option>').join('')+'</select></label><div class="agrid"><button class="ab" data-act="wonder" type="button">Вызвать чудо</button></div>'+
    '<div class="asec">Повороты судьбы</div><div class="agrid">'+'<button class="ab" data-act="plague" type="button">Скверна</button>'+Object.keys(FATES).filter(k=>!FATES[k].hid).map(k=>'<button class="ab" data-act="fate" data-n="'+k+'" type="button">'+FATES[k].n+'</button>').join('')+'</div>'+
    '<div class="asec">Паучья лилия</div><div class="agrid g3"><button class="ab" data-act="lilyNear" type="button">Рядом</button><button class="ab" data-act="lilyFar" type="button">В тумане</button><button class="ab" data-act="lilyGive" type="button">+1 лилия</button></div>'+
    '<div class="agrid g3"><button class="ab" data-act="lilyBless" type="button">Сжечь (тест)</button></div>'+
    '<div class="agrid g3"><button class="ab" data-act="caravan" type="button">Вызвать караван</button><button class="ab" data-act="books" type="button">Все книги</button></div>'+
    '<div class="asec">Демоны</div><div class="agrid g3"><button class="ab" data-act="brewDone" type="button">Снадобье готово</button><button class="ab" data-act="transform" type="button">Трансформация</button><button class="ab" data-act="undemon" type="button">Вернуть людей</button></div>'+
    '<div class="agrid g3"><button class="ab" data-act="campsNew" type="button">Лагеря заново</button><button class="ab" data-act="campNear" type="button">Лагерь рядом</button><button class="ab" data-act="campsKill" type="button">Снести лагеря</button></div>'+
    '<div class="agrid g3"><button class="ab" data-act="denFill" type="button">Заполнить логово</button><button class="ab" data-act="bossDead" type="button">Главный демон пал/жив</button></div>'+
    '<div class="asec">Деревня</div><div class="agrid g3"><button class="ab" data-act="vill" type="button">+5 жителей</button><button class="ab" data-act="heal" type="button">Вылечить всё</button><button class="ab" data-act="cure" type="button">Снять паралич</button></div>'+
  '</div>';
  function fill(){
    body.querySelectorAll('[data-k]').forEach(i=>{const v=ADM[i.dataset.k];if(i.type==='checkbox')i.checked=!!v;else i.value=v;});
  }
  function tab(t){
    body.querySelectorAll('[data-sec]').forEach(d=>{d.hidden=d.dataset.sec!==t;});
    el.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
  }
  function open(t){fill();perfBtns();tab(t);msg.textContent='';el.hidden=false;}
  perfBtns();
  const say=t=>{msg.textContent=t;};
  const inGame=()=>{if(!G||G.over){say('Сначала начните игру');return false;}return true;};
  const A={
    res(){['wood','stone','food'].forEach(k=>G.res[k]+=500);say('+500 дерева, камня, еды');},
    coin(){G.res.coin+=1000;say('+1000 монет');},
    plague(){const n=plagueStart(3);say('Скверна: заболело '+n);},
    max(){['wood','stone','food','coin'].forEach(k=>G.res[k]=9999);say('Ресурсы: 9999');},
    dusk(){G.t=DUSK;G.quotaDay=0;say('Закат');},
    night(){G.t=NSTART;G.quotaDay=0;say('Ночь начинается');},
    dawn(){G.t=T-0.05;say('Рассвет');},
    day(b){G.day+=+b.dataset.n;checkSeason(false);say('День '+G.day);},
    vortex(){
      if(G.season!=='autumn'){toast('Вихрь бывает только осенью.','',2200);return;}
      if(G.event){toast('Уже идёт событие.','',2000);return;}
      G.event={id:'whirl',t:0};EVENTS.whirl.start(G.event);
    },
    birds(b){spawnBirds(b.dataset.n||undefined);say('Стая вылетела');},
    season(b){
      const id=b.dataset.n;
      for(let sh=0;sh<400;sh++)if(seasonAt(G.day+sh)===id){G.seasonShift=sh;break;}
      checkSeason(false);say('Сезон: '+SEASONS[id].name);
    },
    speed(b){G.speed=+b.dataset.n;$('bSpeed').textContent='×'+G.speed;say('Скорость ×'+G.speed);},
    spawn(b){
      const t=$('admMob').value,n=+b.dataset.n;
      for(let i=0;i<n;i++){if(t==='skel')spawnWave(t);else spawnMob(t);}
      say('Создано: '+MOBS[t].n+' ×'+n+' (из тумана)');
    },
    plan(){const A=G.ai,p=A&&A.plan;say(p?'Ночь '+p.day+': «'+p.name+'», с '+AI_SIDES[p.main]+', волн '+p.i+'/'+p.groups.length+', давление ×'+A.pressure.toFixed(2):'План появится с началом ночи. Давление ×'+(A?A.pressure.toFixed(2):'1.00'));},
    auto(){apToggle();},
    apChar(b){apPersona(b.dataset.n);AUD.play('select');say('Характер автопилота: '+apP().n);},
    brewDone(){G.up.elixir=1;G.lilyFound=true;G.transformDay=(G.t>=NSTART)?G.day+1:G.day;say('Снадобье готово: обряд в ночь '+G.transformDay);},
    transform(){if(G.demon){say('Уже демоны');return;}startCine('transform');say('Обряд запущен');},
    bossDead(){G.bossDead=!G.bossDead;say(G.bossDead?'Главный демон пал: логова больше не возрождаются':'Главный демон жив: логова возрождаются');},
    campsNew(){if(!G.demon&&!G.blessed){say('Сначала выберите путь: трансформация или сожжение лилии');return;}say('Лагерей создано: '+genCamps());refreshUi(true);},
    campNear(){
      if(!G.demon&&!G.blessed){say('Сначала выберите путь: трансформация или сожжение лилии');return;}
      const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;let best=null;
      for(let i=0;i<400&&!best;i++){const c=2+Math.floor(Math.random()*(COLS-4)),r=2+Math.floor(Math.random()*(ROWS-4)),x=c*S+S/2,y=r*S+S/2,d=dist(x,y,bx,by);if(campSpotFree(c,r,true)&&d>230&&d<330)best={x:x,y:y,c:c,r:r};}
      if(!best){say('Нет места рядом');return;}
      G.campsGen=true;G.camps.push(makeCamp(best,1,!G.demon));say('Лагерь поставлен недалеко от деревни');refreshUi(true);
    },
    campsKill(){G.camps.slice().forEach(c=>destroyCamp(c));say('Лагеря снесены');},
    denFill(){
      const d=G.sel?getB(G.sel):null,b=(d&&d.type==='den')?d:G.buildings.find(x=>x.type==='den');
      if(!b){say('Постройте логово');return;}
      const ts=Object.keys(LEGION);while(legionCount(b)<LEGION_CAP)spawnLegion(b,ts[Math.floor(Math.random()*ts.length)]);
      say('Логово заполнено');refreshUi(true);
    },
    undemon(){G.demon=false;G.transformDay=0;applyNight();syncLocks();say('Люди вернулись (фермы не восстанавливаются)');},
    lilyNear(){say(spawnLily('near')?'Лилия появилась рядом с колоколом':'Не нашлось свободной клетки');},
    lilyFar(){say(spawnLily()?'Лилия появилась в тумане (включите «Без тумана», чтобы увидеть)':'Не нашлось свободной клетки');},
    lilyBless(){G.lilyFound=true;G.up.lilyburn=1;G.blessed=true;applyNight();say('Лилия сожжена: день длиннее, защитники сильнее');},
    lilyGive(){G.res.lily=(G.res.lily||0)+1;G.lilyFound=true;say('+1 паучья лилия');},
    books(){if(!G.books)G.books={};Object.keys(BOOKS).forEach(k=>{G.books[k]=true;});syncLocks();refreshUi(true);say('Все книги прочитаны');},
    fate(b){G.fate=null;G.ask=null;if(fateStart(b.dataset.n))el.hidden=true;},
    wonder(){const k=$('admWon').value;G.wonder=null;if(WONDERS[k].when==='night'&&nightAlpha(G.t)<.5)G.t=NSTART+1;wonderStart(k);el.hidden=true;},
    caravan(){if(G.caravan){say('Караван уже на карте');return;}say(spawnCaravan(true)?'Караван выехал':'Не нашлось места или дороги для каравана');},
    kill(){const n=G.mobs.length;G.mobs.forEach(m=>killMob(m,false));say('Убито врагов: '+n);},
    vill(){for(let i=0;i<5;i++)spawnVillager(BELL.c*S+S/2+rnd(-40,40),BELL.r*S+S+rnd(10,50));say('+5 жителей');},
    heal(){G.buildings.forEach(b=>{b.hp=b.maxHp;});G.villagers.forEach(v=>{v.hp=20;});say('Всё вылечено');},
    cure(){G.mobs.forEach(m=>{if(m.att)killMob(m,false);});G.buildings.forEach(b=>{b.stun=0;});say('Паралич снят');}
  };
  el.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.id==='admX'){el.hidden=true;return;}
    if(t.dataset.tab){tab(t.dataset.tab);return;}
    const a=t.dataset.act;if(!a)return;
    if(a==='pskin'){ADM.pskin=ADM.pskin==='demon'?'human':'demon';admSave();perfBtns();say(ADM.pskin==='demon'?'Скины игрока: демоны':'Скины игрока: люди');return;}
    if(a==='skin'){ADM.skin=ADM.skin==='human'?'mob':'human';admSave();perfBtns();say(ADM.skin==='human'?'Скины монстров: люди':'Скины монстров: монстры');return;}
    if(a==='perf'){perfSet(!PERF.on);perfBtns();say(PERF.on?'Окно производительности включено':'Окно производительности скрыто');return;}   /* работает и в меню, и в игре */
    if(a==='reset'){Object.assign(ADM,ADM_DEF);admSave();perfSet(false);perfBtns();fill();say('Настройки сброшены');return;}
    if(a==='startNew'){
      if(slots.length>=SLOT_MAX){say('Все места для сохранений заняты');return;}if(live)saveGame();
      el.hidden=true;newGame((G&&G.diff)||'hard');G.flag=flagRandom();G.vname=pickR(VNAMES);slotNew();enterGame();return;
    }
    if(!inGame())return;
    A[a](t);updateHud();refreshUi(true);
  });
  el.addEventListener('change',e=>{
    const i=e.target;if(!i.dataset||!i.dataset.k)return;
    const k=i.dataset.k;
    if(i.type==='checkbox')ADM[k]=i.checked;
    else if(i.type==='number'){const v=parseFloat(i.value);ADM[k]=isNaN(v)?ADM_DEF[k]:clamp(v,+i.min,+i.max);i.value=ADM[k];}
    else ADM[k]=i.value;
    admSave();say('Сохранено');
  });
  $('bAdm').addEventListener('click',()=>{el.hidden?open('l'):(el.hidden=true);});
  $('bAdmMenu').addEventListener('click',()=>open(live?'l':'s'));
})();
/* ---------- меню звука ---------- */
(function(){
  const el=$('snd'),rows=$('sndRows'),mute=$('sndMute');
  let h='';
  [['master','Общая']].concat(AUD.cats).forEach(c=>{
    const v=Math.round(AUD.cfg[c[0]]*100);
    h+='<label class="arow srow"><span>'+c[1]+'</span><input type="range" min="0" max="100" step="5" value="'+v+'" data-s="'+c[0]+'" aria-label="'+c[1]+'"><b>'+v+'</b></label>';
  });
  rows.innerHTML=h;mute.checked=AUD.cfg.mute;
  rows.addEventListener('input',e=>{
    const i=e.target;if(!i.dataset||!i.dataset.s)return;
    AUD.set(i.dataset.s,i.value/100);i.nextElementSibling.textContent=i.value;
  });
  rows.addEventListener('change',e=>{
    const i=e.target;if(!i.dataset||!i.dataset.s)return;
    const k=i.dataset.s;AUD.play(k==='build'?'build':'select');
  });
  mute.addEventListener('change',()=>{AUD.set('mute',mute.checked);if(!mute.checked)AUD.play('select');});
  const st=$('sndSt');
  function showSt(){const v=AUD.state();st.textContent=v==='ok'?'Звук работает':(v==='blocked'?'Браузер блокирует звук: нажмите «Проверить»':'Ждёт первого касания');}
  $('sndTest').addEventListener('click',()=>{AUD.unlock();AUD.play('select');setTimeout(showSt,250);});
  const tog=()=>{el.hidden=!el.hidden;if(!el.hidden){AUD.unlock();showSt();setTimeout(showSt,300);}};
  $('bSnd').addEventListener('click',tog);$('bSndMenu').addEventListener('click',tog);
  $('sndX').addEventListener('click',()=>{el.hidden=true;});
  ['pointerdown','pointerup','mousedown','click','touchend','keydown'].forEach(ev=>window.addEventListener(ev,AUD.unlock,{passive:true,capture:true}));
  $('intro').addEventListener('click',e=>{if(e.target.closest('button')&&e.target.closest('button').id!=='bSndMenu')AUD.play('tick');});
})();
/* ---------- управление с клавиатуры (ПК) ---------- */
function cancelSel(){if(!G)return;if(G.msel)mselClose();else if(G.mode)G.mode=null;else{G.sel=null;G.selCamp=0;G.selWolf=0;}refreshUi(true);}
