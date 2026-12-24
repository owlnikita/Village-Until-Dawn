/* ---------- поделиться деревней, открыть чужую, выбрать цель для тьмы; полоса призыва и итог осады ---------- */
let shCode='',imO=null,imC='',dkPers='',dkLast=null;
const persN=k=>(APP[k]||APP.wise).n;
function copyText(t,btn){
  const ok=()=>{AUD.play('select');const o=btn.textContent;btn.textContent='Скопировано';setTimeout(()=>{btn.textContent=o;},1500);},old=()=>{const a=$('shT');a.value=t;a.focus();a.select();try{document.execCommand('copy')?ok():0;}catch(e){}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,old);else old();
}
let shO=null,shP='';
function shareShow(o,note){   /* o — партия или её запись */
  if(o!==shO){shO=o;shP=AP.p;}const p=shP;$('shCh').innerHTML=Object.keys(APP).map(k=>'<button class="ab'+(p===k?' on':'')+'" type="button" data-p="'+k+'">'+APP[k].n+'</button>').join('');
  shCode=codeMake(o,p);const n=o.vname||'Деревня';$('shF').src=flagUrl(flagOf(o),120);$('shN').textContent=n;$('shI').textContent='День '+o.day+', '+diffName(o.diff).toLowerCase()+'. Защищает: '+persN(p).toLowerCase()+'.';
  $('shT').value=codeLink(shCode);$('shNote').textContent=note||'Друг откроет ссылку и сможет поселиться в копии вашей деревни или напасть на неё за тьму. С вашей деревней ничего не случится.';$('shGo').hidden=!navigator.share;$('share').hidden=false;AUD.play('mode');
}
$('shCh').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;shP=b.dataset.p;shareShow(shO);});
$('shX').addEventListener('click',()=>{$('share').hidden=true;});
$('shCopy').addEventListener('click',()=>copyText(codeLink(shCode),$('shCopy')));
$('shGo').addEventListener('click',()=>{navigator.share({title:'Деревня до рассвета',text:'Сможешь разрушить мою деревню «'+$('shN').textContent+'»?',url:codeLink(shCode)}).catch(()=>{});});
/* ---------- чужой код ---------- */
function importShow(txt){imO=null;$('imT').value=txt||'';$('imMsg').textContent='';imCheck();$('imp').hidden=false;AUD.play('mode');}
function imCheck(){
  const t=$('imT').value.trim(),o=t?codeRead(t):null;imO=o;imC=o?(/VUD[A-Za-z0-9_-]+/.exec(t.replace(/\s+/g,''))||[''])[0]:'';$('imP').hidden=!o;$('imOpen').disabled=$('imAtk').disabled=!o;
  $('imMsg').textContent=!t?'Вставьте ссылку или код, который вам прислали.':o?'':'Не получается прочитать код. Скопируйте его целиком, от начала до конца.';
  if(o){$('imF').src=flagUrl(o.flag,120);$('imN').textContent=o.vname;$('imI').textContent='День '+o.day+', '+diffName(o.diff).toLowerCase()+(o.demon?', демоны':'')+'. Построек: '+o.buildings.filter(Boolean).length+'. Защищает: '+persN(o.pers).toLowerCase()+'.'+(o.rv>3?' Стоит '+BIOMES[o.home].on+'.':'');}
}
$('imT').addEventListener('input',imCheck);
$('imX').addEventListener('click',()=>{$('imp').hidden=true;});
$('imPaste').addEventListener('click',()=>{if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(t=>{$('imT').value=t;imCheck();},()=>{$('imMsg').textContent='Браузер не дал доступ к буферу. Удерживайте палец в поле и выберите «Вставить».';});else $('imMsg').textContent='Удерживайте палец в поле и выберите «Вставить».';});
$('imOpen').addEventListener('click',()=>{
  if(!imO)return;if(slots.length>=SLOT_MAX){$('imMsg').textContent='Все '+SLOT_MAX+' мест заняты. Сначала удалите ненужную деревню.';return;}
  if(live)saveGame();$('imp').hidden=$('saves').hidden=true;live=false;codeApply(imO);slotNew();enterGame();saveGame();toast('Деревня «'+G.vname+'» теперь живёт и у вас. Это копия, хозяина она не заденет.','good',5200);
});
$('imAtk').addEventListener('click',()=>{if(!imO)return;$('imp').hidden=$('saves').hidden=$('dkM').hidden=true;dkGo(imO,imC,'');});
$('svImp').addEventListener('click',()=>importShow());
/* ---------- выбор цели ---------- */
const starsT=n=>'★★★'.slice(0,n)+'☆☆☆'.slice(0,3-n);
function dkGo(o,code,pers){dkLast=[o,code,pers];darkStart(o,code,pers);}
/* где стоит чужая деревня: от этого зависит, кто выйдет дешевле и с каких сторон можно подойти */
function dkWhere(o){if(!(o.rv>3))return '';const w=worldPlan(o.seed,o.rv),dm=mapDim(o.rv),e=[];if(w.r<14)e.push('север');if(w.r>dm[1]-15)e.push('юг');if(w.c<12)e.push('запад');if(w.c>dm[0]-13)e.push('восток');return ' · '+BIOMES[w.home].on+(e.length?', '+e.join(' и ')+(e.length>1?' закрыты':' закрыт')+' краем мира':'');}
function dkShow(){
  const el=$('dkL');el.textContent='';const row=(o,code,sub,lock)=>{const b=document.createElement('button');b.type='button';b.className='ab svg'+(lock?' lock':'');b.disabled=!!lock;const im=document.createElement('img');im.alt='';im.src=flagUrl(o.flag,84);const t=document.createElement('span'),n=document.createElement('b'),s=document.createElement('small'),r=document.createElement('i');n.textContent=o.vname;s.textContent=sub;r.className='dks';r.textContent=lock?'закрыто':starsT(DKREC[dkId(code)]|0);t.append(n,s);b.append(im,t,r);b.addEventListener('click',()=>{$('dkM').hidden=true;dkGo(o,code,dkPers);});return b;},head=t=>{const d=document.createElement('div');d.className='asec';d.textContent=t;el.appendChild(d);};
  let open=true;if(DARKMAPS.length)head('Поход тьмы');DARKMAPS.forEach(c=>{const o=codeRead(c);if(!o)return;el.appendChild(row(o,c,'День '+o.day+' · защищает '+persN(dkPers||o.pers).toLowerCase()+dkWhere(o),!open));open=(DKREC[dkId(c)]|0)>=1;});
  if(slots.length){head('Свои деревни');slotsByTime().forEach(m=>{let o=null,c='';try{const q=JSON.parse(localStorage.getItem(slotKey(m.id)));c=codeMake(q,AP.p);o=codeRead(c);}catch(e){}if(o)el.appendChild(row(o,c,'День '+o.day+' · копия'+dkWhere(o)));});}
  $('dkCh').innerHTML='<button class="ab'+(dkPers?'':' on')+'" type="button" data-p="">Свой у каждой</button>'+Object.keys(APP).map(k=>'<button class="ab'+(dkPers===k?' on':'')+'" type="button" data-p="'+k+'">'+APP[k].n+'</button>').join('');
}
$('bDark').addEventListener('click',()=>{if(live)saveGame();AUD.play('mode');dkShow();$('dkM').hidden=false;});
$('dkCh').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;dkPers=b.dataset.p;AUD.play('select');dkShow();});
$('dkX').addEventListener('click',()=>{$('dkM').hidden=true;});$('dkCode').addEventListener('click',()=>importShow());
/* ---------- полоса призыва ---------- */
const DKIC={};
function darkIcon(k){if(k==='worm')return DKIC.worm||(DKIC.worm=iconRender([['rig_worm',0,0,0,.35,1,STEEL,{fa:CLIPS['worm.idle'][0]+4,fb:CLIPS['worm.idle'][0]+4}]],{el:.2,az:.2,fit:.9,bb:[-.9,0,-.7,.9,3.6,.7]}));const h=G.demon?1:0,q=k+h;if(DKIC[q])return DKIC[q];const v=(h&&HUMV[k])||MOBV[k],f=CLIPS['hum.idle'][0],r=v.r&&CLIPS[v.r+'.idle'];return DKIC[q]=iconRender([[v.r?'rig_'+(v.k||v.r):v.m,0,0,0,.35,v.r?1:.4,v.t||STEEL,{fa:v.r?(r||[0])[0]:f,fb:v.r?(r||[0])[0]:f}]],{el:.25,az:.1,fit:v.r&&/bat|garg|wyv|hawk|griff/.test(v.r)?.62:v.r==='arach'?.80:k==='myco'?.92:.96,bb:v.r?null:[-.38,0,-.2,.38,.95,.3]});}
function darkUi(){
  $('dkBar').innerHTML=Object.keys(DKC).filter(dkHas).sort((a,b)=>DKC[a].c>100?DKC[b].c>100?DKC[a].c-DKC[b].c:1:DKC[b].c>100?-1:0).map(k=>{const c=DKC[k];return '<button class="bb'+(dkNat(k)?' nat':'')+'" type="button" data-c="'+k+'" aria-label="'+(G.demon?c.h:c.t)+'. '+c.d+'"><img class="bi" alt="" src="'+darkIcon(k)+'"><span class="bn">'+(G.demon?c.h:c.t)+'</span><span class="bc"><span class="c"><i class="dkd"></i>'+dkCost(k)+'</span></span></button>';}).join('');
  $('dkSp').innerHTML=Object.keys(DKS).map(k=>'<button class="ab" type="button" data-s="'+k+'"><span>'+DKS[k].n+'</span><small></small></button>').join('');$('dkN').textContent=G.vname;$('dkF').src=flagUrl(flagOf(),84);$('dkBar').scrollLeft=0;hudDark();setTimeout(dkArrows,60);
}
/* видно, что полосу можно листать: стрелки по краям и выглядывающая карточка */
function dkArrows(){const b=$('dkBar'),m=b.scrollWidth-b.clientWidth;$('dkAl').hidden=b.scrollLeft<6;$('dkAr').hidden=b.scrollLeft>m-6;}
$('dkBar').addEventListener('scroll',dkArrows,{passive:true});for(const [id,k] of [['dkAl',-1],['dkAr',1]])$(id).addEventListener('click',()=>{const b=$('dkBar');b.scrollBy({left:k*b.clientWidth*.8,behavior:'smooth'});AUD.play('select');setTimeout(dkArrows,420);});
$('dkBar').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b||!G.dark)return;const D=G.dark,k=b.dataset.c;D.sp='';D.sel=k;AUD.play('mode');hudDark();if(!D['h_'+k]){D['h_'+k]=1;toast((G.demon?DKC[k].h:DKC[k].t)+': '+DKC[k].d.toLowerCase()+'.','',1800);}});
$('dkSp').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b||!G.dark)return;const D=G.dark,k=b.dataset.s,s=DKS[k];if(D.cd[k]>0||D.e<s.c){AUD.play('deny');return;}if(s.aim){D.sp=D.sp===k?'':k;AUD.play('mode');if(D.sp)toast(s.d+'.','',2200);}else darkSpell(k);hudDark();});
function hudDark(){
  const D=G.dark;if(!D)return;const set=(e,v)=>{if(e._v!==v){e._v=v;e.textContent=v;}},left=Math.max(0,Math.ceil(DK_LEN-D.t)),b=BELLB_();
  set($('dkE'),Math.floor(D.e));$('dkEb').style.width=(100*D.e/D.max).toFixed(1)+'%';set($('dkT'),Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));$('dkT').classList.toggle('low',left<30);set($('dkP'),darkPct()+'%');$('dkB').style.width=(b?100*b.hp/b.maxHp:0).toFixed(1)+'%';
  $('dkBar').querySelectorAll('[data-c]').forEach(x=>{const k=x.dataset.c;x.classList.toggle('on',!D.sp&&D.sel===k);x.classList.toggle('off',D.e<dkCost(k));});
  $('dkSp').querySelectorAll('[data-s]').forEach(x=>{const k=x.dataset.s,s=DKS[k],cd=D.cd[k]>0?Math.ceil(D.cd[k]):0;x.classList.toggle('on',D.sp===k);x.disabled=!!cd||D.e<s.c;set(x.lastElementChild,cd?cd+' с':s.c?String(s.c):D.tgt?'есть':'нет');});
}
/* касание карты */
function darkTap(cx,cy){
  const D=G.dark;if(!D||D.over||G.paused)return;const w=toWorld(cx,cy);
  if(D.sp){const k=D.sp;let x=w.x,y=w.y;if(k==='goal'){const p=pickCell(cx,cy);x=(p.c+.5)*S;y=(p.r+.5)*S;}if(darkSpell(k,x,y))D.sp='';else AUD.play('deny');hudDark();return;}
  const r=darkSpawn(D.sel,w.x,w.y);if(r){AUD.play('deny');toast(r==='e'?'Не хватает сумрака':'Здесь нельзя: слишком близко к деревне или вода','warn',1300);}hudDark();
}
function darkResult(){
  const D=G.dark;$('dkRt').textContent=D.win?'Колокол пал':'Деревня дождалась рассвета';$('dkRs').textContent=starsT(D.stars);$('dkRf').src=flagUrl(flagOf(),150);$('dkRn').textContent=G.vname;$('dkRp').textContent=D.pct+'%';$('dkRm').textContent=D.made;$('dkRl').textContent=D.win?Math.round(D.left)+' с':'0 с';$('dkRd').textContent=persN(D.pers);
  $('dkRh').textContent=D.win?(D.stars<3?'Третья звезда: до падения колокола разрушьте не меньше 60% деревни.':'Чистая победа тьмы.'):D.stars?'Почти половина деревни в руинах. Попробуйте указать цель: колокол.':'Нападайте с одной стороны и берегите сумрак для Ярости и Разлома.';$('dkEnd').hidden=false;
}
$('dkRe').addEventListener('click',()=>{$('dkEnd').hidden=true;const l=dkLast;AP.p=G.dark.apS;dkGo(l[0],l[1],l[2]);});
$('dkRo').addEventListener('click',()=>{darkQuit();dkShow();$('dkM').hidden=false;});$('dkRq').addEventListener('click',darkQuit);
$('dkRsnd').addEventListener('click',()=>{const D=G.dark,t='Я нападал на деревню «'+G.vname+'» за тьму: '+starsT(D.stars)+', разрушено '+D.pct+'%. Попробуй и ты: '+codeLink(D.code);if(navigator.share)navigator.share({text:t}).catch(()=>{});else copyText(t,$('dkRsnd'));});
/* ссылка с кодом открывает окно сразу */
function hashCode(){const m=/#v=(VUD[A-Za-z0-9_-]+)/.exec(location.hash);if(!m)return;try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}importShow(m[1]);}
window.addEventListener('hashchange',hashCode);
