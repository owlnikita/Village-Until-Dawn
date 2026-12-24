/* ---------- лента построек ---------- */
const bar=$('bar'),btns={},canHover=matchMedia('(hover:hover)').matches;void canHover;
ORDER.forEach(k=>{
  const d=TYPES[k],b=document.createElement('button');b.className='bb';b.type='button';b.dataset.k=k;b.setAttribute('aria-label',d.name);
  b.innerHTML='<img class="bi" alt=""><span class="bn">'+d.name+'</span><span class="bc">'+costHtml(d.cost)+'</span>';
  b.addEventListener('click',()=>{
    if(!running||G.over)return;
    if(G.trade)closeTrade();
    if(lockedType(k)){AUD.play('deny');toast((d.reqUp||d.book||k==='den'||k==='farm')?'Закрыто. '+lockHint(k):'Закрыто: получите достижение «'+ACH[d.req].name+'»','warn',2400);return;}
    G.sel=null;G.msel=null;G.hover=null;G.mode=(G.mode===k)?null:k;AUD.play('mode');refreshUi(true);
  });
  bar.appendChild(b);btns[k]=b;
});
/* нижняя часть экрана: лента, подсказка стройки или карточка выбранного */
function inspSelCheck(){}
function inspAnimate(){
  const s=G&&(G.sel||G.selCamp||G.selWolf||G.msel)?'sel':(G&&G.mode?'mode':'');
  if(document.body.dataset.ui!==s){document.body.dataset.ui=s;$('insp').scrollTop=0;}
}
$('sX').addEventListener('click',cancelSel);$('mX').addEventListener('click',cancelSel);
/* демоны: другие значки и модели */
function syncSkinUi(){
  const d=demonSkin();if(syncSkinUi._d===d)return;syncSkinUi._d=d;
  document.body.classList.toggle('demon',d);refreshIcons();syncWallName();
  const pi=document.querySelector('#chip-pop .ico');if(pi)pi.style.backgroundImage='url("'+ICON[d?'popd':'pop']+'")';
}
syncSkinUi._d=false;
$('bPause').addEventListener('click',()=>{document.body.classList.toggle('paused',!!G.paused);});

/* ---------- «Как играть?» ---------- */
const HOW=[
  ['m:brute','Игра за тьму','Кнопка «Игра за тьму» в меню: теперь вы ведёте монстров на чужую деревню. Выбирайте существ внизу и касайтесь земли за красной чертой. Сумрак копится сам и прибавляется за разрушенные дома. Напасть можно на деревни похода, на свои и на деревню друга по коду.'],
  ['b:lookout','Код деревни','В сохранениях или в летописи нажмите «Поделиться»: получится ссылка. По ней друг поселится в копии вашей деревни или попробует её разрушить. Сама деревня при этом не пострадает.'],
  ['touch','Знамя и сохранения','У каждой деревни своё имя и знамя: оно реет у колокола и казарм, его несут в поход. Изменить его можно в летописи. Деревень может быть до восьми, они сохраняются сами: откройте «Сохранения» в меню.'],
  ['b:bell','Летопись','Строка под часами показывает поручение и чего ждать сегодня. Коснитесь её, чтобы увидеть цели. Каждые три дня и после босса на рассвете вы выбираете один дар из трёх. Главная цель: победить Повелителя ночи на 30-й день.'],
  ['day','Чудеса','Изредка в деревне случается необычное: проплывёт небесный кит, пройдёт парад слизней, погаснет солнце. Врагов чудеса не приводят. Коснитесь строки под часами, чтобы посмотреть, а потом само чудо: многие отвечают. Увиденное остаётся в дневнике чудес.'],
  ['night','Капитаны и боссы','Отряд ведёт светящийся капитан: убейте его первым, и остальные дрогнут. Каждый пятый день приходит босс. Когда он замахивается, ударьте его пальцем пять раз, и приём сорвётся.'],
  ['day','День','Жители добывают дерево, камень и еду. Стройте и улучшайте здания.'],
  ['night','Ночь','С заката до рассвета из темноты идут монстры. Они ломают постройки и нападают на жителей.'],
  ['b:tower','Оборона','Башня стреляет, если в ней стоит лучник. Монстров можно бить касанием. Шипы на пути врагов ранят и тормозят их. Баллисту, ледяной шпиль и гнездовье открывают книги каравана.'],
  ['m:bat','Враги в небе','Нетопыри, горгульи и виверна летят через стены, реки и шипы. Паладин до них не достаёт. Их сбивают башни, баллисты, колдун, ледяной шпиль и ваши летуны.'],
  ['b:bell','Колокол','Если колокол в центре разрушен, игра окончена. Его можно улучшать до 5-го уровня: это дорого, но каждый уровень даёт новую способность. Со второго работает набат: коснитесь кнопки с колоколом, и враги рядом побегут.'],
  ['b:academy','Автопилот','В админ-панели можно включить ИИ, и он будет играть за вас. У него пять характеров: рассудительный, воевода, каменщик, учёный и сорвиголова. Каждый строит деревню по-своему, а вмешаться можно в любой момент.'],
  ['b:market','Повороты судьбы','Иногда случается то, что меняет ближайшие дни: падает звезда, приходят рыцари, начинается лихорадка или чума, дракон требует дань, дрожит земля. Чем больше магнитуда землетрясения, тем сильнее пострадают дома, но в трещинах может открыться руда. В большинстве случаев выбор за вами.'],
  ['fog','Туман','Враги выходят только из тумана. Постройки расширяют обзор. Каждые 7 дней ночные волны на 15% больше.'],
  ['hill','Холмы и дождь','На холмах башня бьёт дальше, а обзор шире. Дождь ускоряет сбор еды на 5%. Карта новая в каждой игре.'],
  ['autumn','Осень','Лето и осень делят тёплую часть года пополам: по 3 дня. Листва желтеет и краснеет, идёт листопад. Это последняя возможность запастись едой и деревом перед зимой.'],
  ['winter','Зима','Фермы зимой не работают: еду дают только рыбаки, так что копите запасы. Дерево уходит на отопление. Вне тепла добыча падает на 40%, а здания могут покрыться льдом. Очаг греет, но жжёт дерево. Каждая зима дольше. Иногда зима вечная: там фермы дают 40%.'],
  ['m:camel','Пустыня','Камня здесь на 30% больше, а холодов и льда не бывает. Ферма даёт 55% урожая, зато круглый год; у воды урожай полный даже зимой. С кактусов топором собирают еду.'],
  ['m:croc','Болото','Дерева и рыбы на 25% больше, камня на 30% меньше. Пешие враги вязнут и идут на 25% медленнее. У прудов можно рыбачить. Берегитесь крокодилов: они кусают тех, кто подошёл близко.'],
  ['fish','Реки и рыбаки','Реки нельзя перейти, кроме мелких бродов. Изучите «Рыбацкое дело» в Академии и стройте рыбацкие дома у воды: еды в 1,3 раза больше, чем с фермы, в дождь в 1,4, зимой тепло не нужно.'],
  ['m:wolf','Звери','В лесах живут олени и волки. Волков одни стаи миролюбивы, другие нейтральны, третьи нападают на жителей. Башня стреляет только по тем, кто кусает. В тумане звери не видны.'],
  ['h:wolf','Ручные волки','Постройте псарню и приманите стаю. Коснитесь дикого волка и бросайте ему мясо: когда сердца заполнятся, он поселится в псарне. Ночью волк защищает деревню, утром приносит еду, а с каждой ночью становится сильнее. Погладьте его касанием.'],
  ['h:paladin','Герои','Казарма создаёт до 2 героев: паладина и огненного колдуна. Они ждут внутри и выходят, когда рядом появляются враги.'],
  ['h:griff','Летающие защитники','Прочтите «Соколиное дело» и постройте гнездовье: в нём живут до 3 летунов. Сокол охотится за врагами в небе, грифон крепок в ближнем бою, дракончик жжёт издалека. Враги без стрел и крыльев их не достанут.'],
  ['m:shade','Командир тьмы','Ночью монстрами управляет командир: ищет слабое место, помнит прошлые ночи и меняет тактику: бьёт клещами, кольцом, волнами, устраивает ложные удары. Первую неделю он мягче. Щитоносцы закрываются от стрел, некроманты поднимают скелетов, а каждую десятую ночь прилетает виверна.'],
  ['axe','Топор и кирка','Это улучшение в Академии. Оно позволяет рубить деревья и камни касанием и освобождать место под стройку.'],
  ['b:market','Караван','Пока у вас есть хотя бы один рынок, днём к деревне время от времени приезжает торговец с повозкой. Коснитесь повозки: время замрёт, и можно купить или продать дерево, камень и еду за монеты. Караван стоит недолго и уезжает до заката. Ещё у торговца бывают книги: каждая навсегда открывает новое умение.'],
  ['touch','Управление','Тяните карту пальцем, масштаб меняйте щипком. Поверните два пальца, чтобы повернуть карту; компас вернёт север наверх. Коснитесь здания, чтобы открыть его карточку. «Улучшить» включает выбор: отметьте несколько построек или весь забор и поднимите уровень всем сразу. Кнопка с прицелом справа возвращает к колоколу.']
];
const hwTrack=$('hwTrack'),hwDots=$('hwDots');
HOW.forEach(s=>{
  const d=document.createElement('div');d.className='hw-s';const q=s[0].split(':'),im=document.createElement('img');im.alt='';im.className='hw-pi';
  if(q[1]){im.classList.add('m3');im.dataset[{b:'b',m:'mon',h:'hero'}[q[0]]]=q[1];}else im.src=HOWI[q[0]];
  const t=document.createElement('h2'),p=document.createElement('p');t.textContent=s[1];p.textContent=s[2];
  d.append(im,t,p);hwTrack.appendChild(d);hwDots.appendChild(document.createElement('i'));
});
function hwIdx(){return clamp(Math.round(hwTrack.scrollLeft/Math.max(1,hwTrack.clientWidth)),0,HOW.length-1);}
function hwSync(){const i=hwIdx();Array.prototype.forEach.call(hwDots.children,(d,k)=>d.classList.toggle('on',k===i));$('hwPrev').disabled=i===0;$('hwNext').textContent=i===HOW.length-1?'Понятно':'Далее';}
function hwGo(i){hwTrack.scrollTo({left:i*hwTrack.clientWidth,behavior:'smooth'});}
function hwClose(){$('how').hidden=true;}
hwTrack.addEventListener('scroll',()=>requestAnimationFrame(hwSync),{passive:true});
$('bHow').addEventListener('click',()=>{$('how').hidden=false;hwTrack.scrollLeft=0;hwSync();AUD.play('select');});
$('hwX').addEventListener('click',hwClose);$('hwPrev').addEventListener('click',()=>hwGo(hwIdx()-1));
$('hwNext').addEventListener('click',()=>{const i=hwIdx();if(i>=HOW.length-1)hwClose();else hwGo(i+1);});

/* ---------- замер кадра ---------- */
const PERF={on:false,n:0,ms:0,max:0,t:0,last:0};
function perfSet(v){PERF.on=!!v;ADM.perf=PERF.on;admSave();$('perf').hidden=!PERF.on;PERF.n=0;PERF.t=0;}
function perfFrame(ts,ms){
  if(!PERF.on)return;if(!PERF.t){PERF.t=ts;PERF.n=0;PERF.ms=0;PERF.max=0;}
  PERF.n++;PERF.ms+=ms;PERF.max=Math.max(PERF.max,ms);
  if(ts-PERF.t>500){let inst=0;for(const m of DL)inst+=m.count;$('perf').textContent=Math.round(PERF.n*1000/(ts-PERF.t))+' к/с · JS '+(PERF.ms/PERF.n).toFixed(1)+' мс (макс '+PERF.max.toFixed(1)+')\nвызовов '+STAT.dc+' · тыс. треуг. '+Math.round(STAT.tri/1000)+'\nмоделей '+inst+' · качество '+['низкое','среднее','высокое'][Q.lvl]+' · '+canvas.width+'×'+canvas.height;PERF.t=ts;PERF.n=0;PERF.ms=0;PERF.max=0;}
}
function perfBtns(){
  const L={perf:PERF.on?'Скрыть замеры':'Показать замеры',skin:'Монстры: '+(ADM.skin==='human'?'люди':'монстры'),pskin:'Игрок: '+(ADM.pskin==='demon'?'демоны':'люди')};
  Object.keys(L).forEach(k=>document.querySelectorAll('[data-act="'+k+'"]').forEach(b=>{b.textContent=L[k];}));
}
if(ADM.perf)perfSet(true);
/* ---------- качество графики ---------- */
function gfxSync(){const v=GFX.auto?'a':String(Q.lvl);document.querySelectorAll('#gfx [data-g]').forEach(b=>b.classList.toggle('on',b.dataset.g===v));}
$('gfx').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;const g=b.dataset.g;GFX.auto=g==='a';try{localStorage.setItem('derevnya-gfxmode',g);if(g==='a')localStorage.removeItem('derevnya-gfx');}catch(x){}setQuality(g==='a'?2:+g);gfxSync();AUD.play('select');});
(function(){let m='a',l=null;try{m=localStorage.getItem('derevnya-gfxmode')||'a';l=localStorage.getItem('derevnya-gfx');}catch(e){}GFX.auto=m==='a';GFX.start=m!=='a'?+m:(l!==null?+l:2);})();
