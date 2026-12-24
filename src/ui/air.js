/* ---------- окно воздушного каравана: куда лететь, что везти и что просить ---------- */
let AU=null;   /* {id, o, out, want} — открыт груз для деревни */
const secT=s=>{s=Math.max(0,Math.ceil(s));return s>=60?Math.floor(s/60)+' мин '+(s%60?s%60+' с':''):s+' с';};
const icoS=k=>'<i class="ico s" style="background-image:url(&quot;'+ICON[k]+'&quot;)"></i>';
function airShow(){if(!G||G.dark||G.over)return;AU=null;G.trade=true;$('air').hidden=false;airRender();AUD.play('mode');}
function airClose(){$('air').hidden=true;if(G)G.trade=false;AU=null;refreshUi(true);}
function airRow(flag,name,sub,act){const r=document.createElement('button'),im=document.createElement('img'),t=document.createElement('span'),b=document.createElement('b'),s=document.createElement('small');r.type='button';r.className='ab svg';im.alt='';im.src=flagUrl(flag,84);b.textContent=name;s.textContent=sub;t.append(b,s);r.append(im,t);if(act)r.addEventListener('click',act);else r.disabled=true;return r;}
function airRender(){
  const el=$('airB');el.textContent='';const head=t=>{const d=document.createElement('div');d.className='asec';d.textContent=t;el.appendChild(d);},para=t=>{const p=document.createElement('p');p.textContent=t;el.appendChild(p);};
  const a=G.air;$('airGo').hidden=!AU;$('airBk').hidden=!AU;
  if(a){const left=a.st?a.T-a.t:2*a.T-a.t;el.appendChild(airRow(a.flag,a.k==='c'?'Налёт: '+a.n:a.k==='r'?'Руины «'+a.n+'»':'«'+a.n+'»',(a.st?'Возвращается':'В пути туда')+', вернётся через '+secT(left)));para('Корабль у деревни один. Он летит и ночью, туман и враги ему не страшны.');return;}
  if(AU){airCargo(el);return;}
  {const l=shipLv(),d=SHIPS[l],n=SHIPS[l+1],r=document.createElement('div');r.className='shipr';r.innerHTML='<img alt="" src="'+shipIcon(l)+'"><span><b>'+d.n+' · ур. '+l+'</b><small>'+d.d+'. Мест: '+d.cap+(n?'. Дальше «'+n.n+'»: мест '+n.cap+', быстрее':'. Больше не бывает')+'</small></span>'+(n?'<button class="ab" type="button" id="shipUp"'+(canAfford(shipCost(l+1))?'':' disabled')+'><span>Построить</span><span class="bc">'+costHtml(shipCost(l+1))+'</span></button>':'');el.appendChild(r);
    const u=$('shipUp');if(u)u.addEventListener('click',()=>{if(shipUp()){airRender();$('airMsg').textContent='Готово: '+shipD().n.toLowerCase()+'. Мест: '+shipD().cap+'.';}else AUD.play('deny');});}
  const shut=hideTime()?'Корабль отправляют '+(G.demon?'ночью':'днём')+'.':isBossTime()?'Рядом враги: корабль сейчас не поднять.':'';if(shut)para(shut);
  if(citOn()){const c=G.cit,k=citCost(),done=c.raid===G.day,r=document.createElement('div');r.className='shipr';head(citName()+' · уровень '+c.lv);
    r.innerHTML='<img alt="" src="'+citIcon()+'"><span><b>Прочность '+Math.ceil(c.hp)+' из '+c.max+'</b><small>'+shipD().n+' снимет за налёт '+CIT_BOMB[shipLv()]+'. Налёт можно делать раз в день. Чем больше корабль, тем сильнее удар.</small></span><button class="ab" type="button" id="citSee"><span>Показать</span></button><button class="ab" type="button" id="citGo"'+(done||shut||!canAfford(k)?' disabled':'')+'><span>'+(done?'Сегодня уже летали':'Налёт')+'</span>'+(done?'':'<span class="bc">'+costHtml(k)+'</span>')+'</button>'+(!done&&G.res.obsid>=1?'<button class="ab" type="button" id="citGo2"'+(shut||!canAfford(Object.assign({obsid:CIT_OBS},k))?' disabled':'')+'><span>Обсидиановые бомбы: удар ×1,5</span><span class="bc">'+costHtml(Object.assign({},k,{obsid:CIT_OBS}))+'</span></button>':'');el.appendChild(r);
    $('citSee').addEventListener('click',()=>{airClose();citLook();});const go=p=>{if(citRaid(p)){airClose();citLook();}else AUD.play('deny');};$('citGo').addEventListener('click',()=>go(0));if($('citGo2'))$('citGo2').addEventListener('click',()=>go(1));}
  head('Свои деревни');const l=slotsByTime().filter(m=>m.id!==slotCur);if(!l.length)para('Пока у вас одна деревня. Начните в меню вторую, и между ними можно будет торговать.');
  l.forEach(m=>{const o=airSave(m.id);if(!o)return;const ln=G.links[o.seed];el.appendChild(airRow(flagOf(o),o.vname||'Деревня','День '+o.day+(o.bio>=0&&BIOMES[o.bio]?' · '+BIOMES[o.bio].on:'')+' · '+(ln?'путь проложен, ':'первый полёт, ')+secT(2*airT(ln?AIR_T1:AIR_T0))+' туда и обратно',shut?null:()=>{AU={id:m.id,o:o,out:{},want:{}};AUD.play('select');airRender();}));});
  head('Руины павших деревень');if(G.day<AIR_FROM){para('Экспедиции к руинам начинаются с '+AIR_FROM+'-го дня.');return;}
  const rl=ruinList(),c=airCost('r');if(!rl.length)para('Все руины уже обысканы.');
  rl.forEach(p=>{const r=p.bio>=0&&BIOMES[p.bio]&&BIOMES[p.bio].rare;el.appendChild(airRow(p.flag,p.first?'Безымянный огонь':'«'+p.n+'»',(p.first?'Кто-то подаёт знаки из-за края карты':'Продержалась '+nights(p.day)+(r?' · там есть '+RES_NOM[r]:''))+' · '+secT(2*airT(AIR_TR)),shut?null:()=>{if(!canAfford(c)){AUD.play('deny');$('airMsg').textContent='Не хватает: '+missingList(c)+'.';return;}if(ruinSend(p.ts)){airClose();toast('Корабль ушёл к руинам. Вернётся через '+secT(2*airT(AIR_TR))+'.','good',4200);}}));});
  $('airMsg').innerHTML='Полёт в деревню '+costHtml(airCost('v'))+' К руинам '+costHtml(c);
}
function airStep(k,cap){return RARES.indexOf(k)>=0?cap>150?4:2:cap>220?40:cap>80?20:10;}
const SHIC={};
function shipIcon(l){const t=flagRgb(flagOf().a),k=l+':'+flagOf().a;return SHIC[k]||(SHIC[k]=iconRender([['airship'+(l===2?'':l),0,0,0,2.2,1,t]],{el:.18,az:.0}));}
function airCargo(el){
  const o=AU.o,cap=airCap(o.day);el.appendChild(airRow(flagOf(o),o.vname||'Деревня','День '+o.day+'. За рейс: до '+cap+' мест в каждую сторону, особые ресурсы занимают по три'));
  const list=(t,key,have)=>{const h=document.createElement('div');h.className='asec';h.textContent=t+': '+airLoad(AU[key])+' из '+cap;el.appendChild(h);const g=document.createElement('div');g.className='airg';
    g.innerHTML=AIR_RES.filter(k=>(have[k]||0)>=1&&!(k==='food'&&(G.demon||o.demon))).map(k=>'<div class="airr"><button class="ab" type="button" data-a="-1" data-w="'+key+'" data-k="'+k+'" aria-label="Меньше">−</button><span>'+icoS(k)+'<b>'+(AU[key][k]||0)+'</b><small>из '+Math.floor(have[k])+'</small></span><button class="ab" type="button" data-a="1" data-w="'+key+'" data-k="'+k+'" aria-label="Больше">+</button></div>').join('')||'<p>Пусто.</p>';el.appendChild(g);};
  list('Везём туда','out',G.res);list('Привезти сюда','want',o.res);const c=airCost('v');setHtml($('airGoC'),costHtml(c));$('airMsg').textContent='Оттуда заберут столько, сколько окажется на складе. Деревни свои, платить не нужно.';
}
$('airB').addEventListener('click',e=>{
  const b=e.target.closest('[data-w]');if(!b||!AU)return;const k=b.dataset.k,w=AU[b.dataset.w],cap=airCap(AU.o.day),st=airStep(k,cap),have=b.dataset.w==='out'?G.res[k]-(airCost('v')[k]||0):AU.o.res[k];let n=w[k]||0;
  if(+b.dataset.a>0)n+=Math.max(0,Math.min(st,Math.floor(have)-n,Math.floor((cap-airLoad(w))/airW(k))));else n=Math.max(0,n-st);if(n===(w[k]||0)){AUD.play('deny');return;}
  if(n>0)w[k]=n;else delete w[k];AUD.play('tick');airRender();
});
$('airGo').addEventListener('click',()=>{
  if(!AU)return;if(airSend(AU.id,AU.out,AU.want)){const a=G.air;airClose();toast('Корабль поднялся в воздух и летит к «'+a.n+'». Вернётся через '+secT(2*a.T)+'.','good',4600);}
  else{AUD.play('deny');$('airMsg').textContent='Не получается: '+(canAfford(airCost('v'))?'корабль сейчас не отправить.':'не хватает '+missingList(airCost('v'))+'.');}
});
$('airBk').addEventListener('click',()=>{AU=null;AUD.play('select');airRender();});$('airX').addEventListener('click',airClose);$('bAir').addEventListener('click',airShow);

let citIc='';
function citIcon(){return citIc||(citIc=iconRender([['citbase',0,0,0,.3,1.05,STEEL],['citkeep',0,.45,0,0,1.18,STEEL],['citkeep',0,1.69,0,.5,1.01,STEEL],['citcrown',0,2.75,0,.2,.95,STEEL],['citeye',0,3.7,0,.4,.9,STEEL]],{el:.25,az:.4}));}
function citLook(){const c=G.cit;if(!c)return;const z=clamp(homeZ()*.72,cam.minZ,cam.maxZ),x=citX(c),y=citY(c)-S*2.2;camAnim={z:z,x:x-vw/2/z,y:y+uiShift(z)-vh/2/z,a:cam.a,t:0};}
