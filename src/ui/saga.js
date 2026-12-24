/* ---------- летопись: строка целей, полоса босса, выбор дара, победа ---------- */
function sagaIcon(s){const q=s.split(':');return q[0]==='b'?BICON[q[1]]:q[0]==='u'?UICON[q[1]]:HOWI[q[1]];}
function boonCard(k,own){const b=BOONS[k],r=boon(k)+(own?0:1);return '<img alt="" src="'+sagaIcon(b.i)+'"><span><b>'+b.n+(b.max>1?' <em>'+(own?r+'/'+b.max:'ур. '+r)+'</em>':'')+'</b><small>'+b.d+'</small></span>';}
function boonShow(){
  if(!G||!G.pick){$('boon').hidden=true;return;}
  $('boonL').innerHTML=G.pick.map(k=>'<button type="button" class="ab boon'+(BOONS[k].risk?' risk':BOONS[k].rare?' rare':'')+'" data-k="'+k+'">'+boonCard(k)+'</button>').join('');
  const c=boonCost();$('boonR').innerHTML='<span>Другие дары</span><span class="bc">'+costHtml({coin:c})+'</span>';$('boonR').disabled=G.res.coin<c;
  $('boon').hidden=false;AUD.play('hero');
}
function boonCost(){return (20+4*G.day)*(1+(G.reroll|0));}
let boonAt=0;
$('boonL').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||!G.pick)return;const k=b.dataset.k;boonTake(k);$('boon').hidden=true;AUD.play('coins');toast('Получен дар «'+BOONS[k].n+'».','good',2600);saveSoon();});
$('boonR').addEventListener('click',()=>{const c=boonCost();if(!G.pick||G.res.coin<c)return;G.res.coin-=c;G.reroll=(G.reroll|0)+1;G.pick=null;boonOffer(false);});
function sagaWin(){
  if(!running)return;$('wDay').textContent=G.day-1;$('wKills').textContent=G.kills;$('wBoon').textContent=Object.keys(G.boons).reduce((a,k)=>a+G.boons[k],0);$('wTask').textContent=G.taskN|0;
  $('wFlag').src=flagUrl(flagOf(),180);G.paused=true;$('win').hidden=false;AUD.play('hero');achEvent('win');saveSoon();
}
$('winGo').addEventListener('click',()=>{$('win').hidden=true;G.paused=false;boonOffer(true);});
/* строка под часами: главное на сегодня. Касание открывает летопись */
const sgG=$('saga'),sgB=$('sgB'),sgS=$('sgS'),bsEl=$('boss');
function hudSaga(){
  let a,b;const t=G.task,o=G.omen&&G.omen.day===G.day?OMENS[G.omen.id]:null,l=5-G.day%5;a=t?(t.done?'✓ Поручение выполнено':taskText(t)):chapter();b=o?'Сегодня: '+o.n:l===5?'Сегодня: '+bossName(G.day):l===1?'Завтра: '+bossName(G.day+1):'';
  if(G.plague)b='Больных: '+plagueSick().length+(upLv('vacc')<1?'. Нужна вакцина':'');else if(G.quar===G.day)b='Карантин до рассвета';else if(sickNow())b='Лихорадка: работа вполсилы';else if(G.fate&&G.fate.id==='quake')b=!G.fate.told?'Землетрясение!':G.fate.ore.length?'Руда в трещинах: показать':'Магнитуда '+magText(G.fate.m);else if(G.fate&&G.fate.hit)b=G.fate.look?'Разбейте упавшую звезду!':'Упала звезда: показать';else if(G.iron>=G.day&&!b)b='Звёздное железо: урон +25%';
  if(turOn()&&(!b||G.day%2===0&&!G.plague&&!G.fate))b='Она '+TDIR[G.tur.dir].go+': '+(G.tur.until-G.day)+' дн.';
  if(G.cit&&!b)b=G.cit.st===2?citName()+' рушится!':citName()+': '+Math.ceil(G.cit.hp)+'/'+G.cit.max;
  if(AP.on&&!b)b='Играет ИИ: '+apP().n.toLowerCase();
  const wo=G.wonder;if(wo){a=WONDERS[wo.id].n;b=wo.look||!wo.p?'Редкое чудо':'Коснитесь, чтобы посмотреть';}
  {const f=$('sgF'),k=flagSig(flagOf());if(f._k!==k){f._k=k;f.src=flagUrl(flagOf(),84);}}
  if(sgB._v!==a){sgB._v=a;sgB.textContent=a;sgG.classList.toggle('ok',!!(t&&t.done));}if(sgS._v!==b){sgS._v=b;sgS.textContent=b;sgS.hidden=!b;}
  const m=G.mobs.find(x=>x.nm&&(x.bk||x.def.col)&&!x.dead&&(ADM.reveal||!inFog(x.x,x.y)));bsEl.hidden=!m;sgG.hidden=!!m;
  if(m){const s=m.cast>0?'Замах: '+CASTS[m.castK]+'! Бейте!':m.dizzy>0?m.nm+' оглушён':m.nm;if(bsEl._v!==s){bsEl._v=s;$('bsN').textContent=s;bsEl.classList.toggle('cast',m.cast>0);}$('bsB').style.width=(100*Math.max(0,m.hp)/m.maxHp).toFixed(1)+'%';}
}
/* пока идёт чудо, касание строки показывает его; второе касание открывает летопись */
function wonderLook(){
  const w=G.wonder;if(!w||w.look||!w.p)return false;w.look=1;const z=clamp(homeZ(),cam.minZ,cam.maxZ),x=w.p[0]*S,y=(w.p[2]-w.p[1]*.75)*S;
  camAnim={z:z,x:x-vw/2/z,y:y+uiShift(z)-vh/2/z,a:cam.a,t:0};AUD.play('select');return true;
}
sgG.addEventListener('click',()=>{
  if(wonderLook())return;
  if(G.plague){const v=plagueSick().sort((a,b)=>a.plg-b.plg).find(v=>v.state!=='hide'&&v.state!=='tower');if(v){const z=clamp(homeZ()*1.35,cam.minZ,cam.maxZ);camAnim={z:z,x:v.x-vw/2/z,y:v.y+uiShift(z)-vh/2/z,a:cam.a,t:0};AUD.play('select');return;}}
  const ok=G.fate;if(ok&&ok.id==='quake'&&ok.ore.length&&!ok.look){ok.look=1;const o=ok.ore[0],z=clamp(homeZ(),cam.minZ,cam.maxZ);camAnim={z:z,x:o.x-vw/2/z,y:o.y+uiShift(z)-vh/2/z,a:cam.a,t:0};AUD.play('select');return;}
  const mt=G.fate;if(mt&&mt.id==='meteor'&&mt.hit&&!mt.look){mt.look=1;const z=clamp(homeZ(),cam.minZ,cam.maxZ);camAnim={z:z,x:mt.x-vw/2/z,y:mt.y+uiShift(z)-vh/2/z,a:cam.a,t:0};AUD.play('select');return;}
  const h=[],o=G.omen&&G.omen.day===G.day?OMENS[G.omen.id]:null,nb=G.day+(5-G.day%5)%5,row=(a,b)=>'<div class="lrow"><b>'+a+'</b><small>'+b+'</small></div>';
  h.push(row(chapter(),G.won?'Повелитель ночи повержен. Сколько ещё продержитесь?':'Цель: победить последнего босса. Это '+(G.demon?BFIN.h:BFIN.n)+', он придёт на '+Math.max(30,nb)+'-й день. Сейчас день '+G.day+'.'));
  if(o)h.push(row('Знамение: '+o.n,o.d));
  h.push(row((nb===G.day?'Сегодня: ':'День '+nb+': ')+bossName(nb),'Приёмы: '+bossDef(nb).a.map(k=>CASTS[k]).join(', ')+'. Пять касаний во время замаха сбивают приём.'));
  if(G.task)h.push(row('Поручение: '+taskText(G.task),G.task.done?'Выполнено.':'Награда: монеты, дерево и камень. До дара за поручения: '+(4-(G.taskN|0)%4)+'.'));
  const b=Object.keys(G.boons).filter(k=>BOONS[k]&&boon(k));h.push('<div class="asec">Ваши дары</div>'+(b.length?b.map(k=>'<div class="boon own">'+boonCard(k,1)+'</div>').join(''):'<small>Пока нет. Первый выбор на рассвете 4-го дня, потом каждые три дня.</small>'));
  {const l=(G.ruins||[]).filter(q=>q.s);if(l.length)h.push('<div class="asec">Память</div>'+l.map(q=>'<div class="boon own"><img alt="" src="'+flagUrl(flagOk(q.flag)?q.flag:FLAG_DEF,84)+'"><span><b class="rn"></b><small>'+(q.first?'Та, с которой всё началось':'Продержалась '+nights(q.day))+(q.s>1?' · огонь горит':' · огня нет')+'</small></span></div>').join(''));}
  if(G.tur&&G.tur.w>1){const d=turOn();h.splice(2,0,'<div class="lrow"><b>Черепаха</b><small>'+(d?'Она '+d.go+', осталось дней: '+(G.tur.until-G.day)+'. '+d.s+'.':'Отдыхает. Угостите её днём, и она четыре дня будет идти, куда попросите.')+(G.tur.tr>=2?' Раз за ночь топает, когда у колокола много врагов.':' После второго похода начнёт защищать деревню.')+'</small></div><button class="ab" type="button" id="lgTur">'+(d?'Посмотреть на неё':'Позвать черепаху')+'</button>');}
  const wk=Object.keys(WONDERS),ws=wk.filter(k=>WSEEN[k]);h.push('<div class="asec">Дневник чудес: '+ws.length+' из '+wk.length+'</div><small>'+(ws.length?'Записи остаются и в новых играх.':'Изредка здесь случается необычное. Всё, что увидите, попадёт сюда.')+'</small>'+ws.map(k=>row(WONDERS[k].n,WONDERS[k].d)).join(''));
  $('logN').textContent=G.vname||'Летопись';h.unshift('<div class="lflag"><img alt="" src="'+flagUrl(flagOf(),180)+'"><button class="ab" type="button" id="lgFlag">Изменить знамя</button><button class="ab" type="button" id="lgShare">Поделиться</button></div>');
  $('sagaL').innerHTML=h.join('');{const l=(G.ruins||[]).filter(q=>q.s);$('sagaL').querySelectorAll('.rn').forEach((e,i)=>{e.textContent=l[i].n;});}$('log').hidden=false;AUD.play('select');
});
$('sagaL').addEventListener('click',e=>{if(e.target.closest('#lgShare')){$('log').hidden=true;const p=G.paused;G.paused=true;shareShow(G);G.paused=p;return;}if(e.target.closest('#lgTur')){$('log').hidden=true;turLook();if(!turOn())setTimeout(turAsk,1300);return;}if(!e.target.closest('#lgFlag'))return;$('log').hidden=true;const p=G.paused;G.paused=true;flagEdit(flagOf(),G.vname||pickR(VNAMES),(f,n)=>{G.flag=f;G.vname=n;G.paused=p;saveSoon();updateHud();toast('Над деревней поднято новое знамя.','good',2600);},()=>{G.paused=p;});});
$('logX').addEventListener('click',()=>{$('log').hidden=true;});
/* ---------- повороты судьбы: окно выбора ---------- */
function fateShow(){
  if(!G||!G.ask||!FATES[G.ask]){if(G)G.ask=null;$('fate').hidden=true;return;}
  const o=FATES[G.ask];$('fateN').textContent=o.n;$('fateT').textContent=o.text();
  $('fateL').innerHTML=o.opts().map((q,i)=>'<button type="button" class="ab fopt" data-i="'+i+'"'+(q.c&&!canAfford(q.c)?' disabled':'')+'><span><b>'+q.t+'</b><small>'+q.s+'</small></span>'+(q.c?'<span class="bc">'+costHtml(q.c)+'</span>':'')+'</button>').join('');
  $('fateL').querySelectorAll('.c').forEach(c=>c.classList.toggle('no',!ADM.free&&G.res[c.dataset.r]<Number(c.dataset.n)));$('fate').hidden=false;
}
$('fateL').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b||b.disabled)return;if(fateTake(+b.dataset.i)){$('fate').hidden=true;AUD.play('select');refreshUi(true);saveSoon();}});
/* ---------- набат: кнопка в карточке колокола и быстрая кнопка на экране, когда враги рядом ---------- */
function ringUi(){const w=G.ringT>0?Math.ceil(G.ringT):0,n=ringNear(),b=$('bRing');b.disabled=!!w||!n;const s=w?'готов через '+w+' с':n?'врагов рядом: '+n:'врагов рядом нет';if(b._v!==s){b._v=s;$('bRingC').textContent=s;}}
function hudRing(){
  const z=$('zRing'),on=bellLv()>=2&&ringNear()>0;if(z.hidden===on)z.hidden=!on;if(!on)return;const w=G.ringT>0?Math.ceil(G.ringT):0,u=BICON['bell'+bellLv()],i=z.firstElementChild;
  if(i._u!==u){i._u=u;i.src=u;}z.classList.toggle('wait',w>0);const t=z.lastElementChild,s=w?String(w):'';if(t.textContent!==s)t.textContent=s;
}
$('bRing').addEventListener('click',()=>{ringBell();refreshUi(true);});
$('zRing').addEventListener('click',()=>{if(ringReady())ringBell();else AUD.play('deny');hudRing();});
