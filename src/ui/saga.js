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
  G.paused=true;$('win').hidden=false;AUD.play('hero');achEvent('win');saveSoon();
}
$('winGo').addEventListener('click',()=>{$('win').hidden=true;G.paused=false;boonOffer(true);});
/* строка под часами: главное на сегодня. Касание открывает летопись */
const sgG=$('saga'),sgB=$('sgB'),sgS=$('sgS'),bsEl=$('boss');
function hudSaga(){
  let a,b;const t=G.task,o=G.omen&&G.omen.day===G.day?OMENS[G.omen.id]:null,l=5-G.day%5;a=t?(t.done?'✓ Поручение выполнено':taskText(t)):chapter();b=o?'Сегодня: '+o.n:l===5?'Сегодня: '+bossName(G.day):l===1?'Завтра: '+bossName(G.day+1):'';
  const wo=G.wonder;if(wo){a=WONDERS[wo.id].n;b=wo.look||!wo.p?'Редкое чудо':'Коснитесь, чтобы посмотреть';}
  if(sgB._v!==a){sgB._v=a;sgB.textContent=a;sgG.classList.toggle('ok',!!(t&&t.done));}if(sgS._v!==b){sgS._v=b;sgS.textContent=b;sgS.hidden=!b;}
  const m=G.mobs.find(x=>x.nm&&x.bk&&!x.dead&&(ADM.reveal||!inFog(x.x,x.y)));bsEl.hidden=!m;sgG.hidden=!!m;
  if(m){const s=m.cast>0?'Замах: '+CASTS[m.castK]+'! Бейте!':m.dizzy>0?m.nm+' оглушён':m.nm;if(bsEl._v!==s){bsEl._v=s;$('bsN').textContent=s;bsEl.classList.toggle('cast',m.cast>0);}$('bsB').style.width=(100*Math.max(0,m.hp)/m.maxHp).toFixed(1)+'%';}
}
/* пока идёт чудо, касание строки показывает его; второе касание открывает летопись */
function wonderLook(){
  const w=G.wonder;if(!w||w.look||!w.p)return false;w.look=1;const z=clamp(homeZ(),cam.minZ,cam.maxZ),x=w.p[0]*S,y=(w.p[2]-w.p[1]*.75)*S;
  camAnim={z:z,x:x-vw/2/z,y:y+uiShift(z)-vh/2/z,a:cam.a,t:0};AUD.play('select');return true;
}
sgG.addEventListener('click',()=>{
  if(wonderLook())return;
  const h=[],o=G.omen&&G.omen.day===G.day?OMENS[G.omen.id]:null,nb=G.day+(5-G.day%5)%5,row=(a,b)=>'<div class="lrow"><b>'+a+'</b><small>'+b+'</small></div>';
  h.push(row(chapter(),G.won?'Повелитель ночи повержен. Сколько ещё продержитесь?':'Цель: победить последнего босса. Это '+(G.demon?BFIN.h:BFIN.n)+', он придёт на '+Math.max(30,nb)+'-й день. Сейчас день '+G.day+'.'));
  if(o)h.push(row('Знамение: '+o.n,o.d));
  h.push(row((nb===G.day?'Сегодня: ':'День '+nb+': ')+bossName(nb),'Приёмы: '+bossDef(nb).a.map(k=>CASTS[k]).join(', ')+'. Пять касаний во время замаха сбивают приём.'));
  if(G.task)h.push(row('Поручение: '+taskText(G.task),G.task.done?'Выполнено.':'Награда: монеты, дерево и камень. До дара за поручения: '+(4-(G.taskN|0)%4)+'.'));
  const b=Object.keys(G.boons).filter(k=>BOONS[k]&&boon(k));h.push('<div class="asec">Ваши дары</div>'+(b.length?b.map(k=>'<div class="boon own">'+boonCard(k,1)+'</div>').join(''):'<small>Пока нет. Первый выбор на рассвете 4-го дня, потом каждые три дня.</small>'));
  const wk=Object.keys(WONDERS),ws=wk.filter(k=>WSEEN[k]);h.push('<div class="asec">Дневник чудес: '+ws.length+' из '+wk.length+'</div><small>'+(ws.length?'Записи остаются и в новых играх.':'Изредка здесь случается необычное. Всё, что увидите, попадёт сюда.')+'</small>'+ws.map(k=>row(WONDERS[k].n,WONDERS[k].d)).join(''));
  $('sagaL').innerHTML=h.join('');$('log').hidden=false;AUD.play('select');
});
$('logX').addEventListener('click',()=>{$('log').hidden=true;});
