/* ---------- список сохранений и редактор знамени ---------- */
function agoText(ts){const m=Math.max(0,(Date.now()-ts)/60000);if(!ts)return '';if(m<2)return 'только что';if(m<60)return Math.round(m)+' мин назад';if(m<1440)return Math.round(m/60)+' ч назад';const d=Math.round(m/1440);return d===1?'вчера':d+' дн. назад';}
let svArm=0;
function savesShow(note){
  if(live)saveGame();svArm=0;$('svNote').textContent=note||'Игра сохраняется сама. Мест: '+slots.length+' из '+SLOT_MAX+'.';savesList();$('saves').hidden=false;
}
function savesList(){
  const el=$('svL');el.textContent='';
  if(!slots.length){const p=document.createElement('p');p.textContent='Пока ни одной деревни. Начните новую игру.';el.appendChild(p);}
  slotsByTime().forEach(m=>{
    const r=document.createElement('div');r.className='svr'+(m.id===slotCur&&live?' on':'');
    const go=document.createElement('button');go.type='button';go.className='ab svg';go.dataset.go=m.id;
    const im=document.createElement('img');im.alt='';im.src=flagUrl(flagOf(m));const t=document.createElement('span'),b=document.createElement('b'),s=document.createElement('small');
    b.textContent=m.n||'Деревня';s.textContent='День '+m.day+' · '+diffName(m.diff)+(BIOMES[m.bio]?' · '+BIOMES[m.bio].on:'')+(m.dm?' · демоны':'')+(m.won?' · победа':'')+(m.id===slotCur&&live?' · идёт сейчас':m.ts?' · '+agoText(m.ts):'');
    t.append(b,s);go.append(im,t);const d=document.createElement('button');d.type='button';d.className='ab svd'+(svArm===m.id?' arm':'');d.dataset.del=m.id;d.textContent=svArm===m.id?'Стереть?':'✕';d.setAttribute('aria-label','Удалить '+(m.n||'сохранение'));
    const q=document.createElement('button');q.type='button';q.className='ab svd';q.dataset.sh=m.id;q.textContent='⤴';q.setAttribute('aria-label','Поделиться деревней '+(m.n||''));r.append(go,q,d);el.appendChild(r);
  });
  const old=PAST.filter(p=>p.code);if(old.length){const h=document.createElement('div');h.className='asec';h.textContent='Павшие деревни';el.appendChild(h);
    old.forEach(p=>{const b=airRow(p.flag,p.n,'Продержалась '+nights(p.day)+(BIOMES[p.bio]?' · '+BIOMES[p.bio].on:'')+' · возродить на том же месте',()=>{
      if(slots.length>=SLOT_MAX){$('svNote').textContent='Все '+SLOT_MAX+' мест заняты. Сначала удалите ненужную деревню.';AUD.play('deny');return;}
      if(live)saveGame();const o=p;if(!reviveVillage(o)){$('svNote').textContent='Эту деревню восстановить не удалось.';return;}
      $('saves').hidden=true;live=false;slotNew();enterGame();saveGame();toast('«'+G.vname+'» снова зажигает огни. Кое-что уцелело, но всё в трещинах: почините, пока светло.','good',6500);AUD.play('bellToll');});el.appendChild(b);});}
}
$('svL').addEventListener('click',e=>{
  const sh=e.target.closest('[data-sh]');if(sh){try{shareShow(JSON.parse(localStorage.getItem(slotKey(+sh.dataset.sh))));}catch(x){}return;}
  const g=e.target.closest('[data-go]'),d=e.target.closest('[data-del]');
  if(d){const id=+d.dataset.del;if(svArm!==id){svArm=id;AUD.play('deny');savesList();return;}
    svArm=0;if(id===slotCur&&live){live=false;running=false;}slotDrop(id);AUD.play('demolish');savesShow();showMenu();return;}
  if(g){const id=+g.dataset.go;AUD.play('select');
    if(live&&id===slotCur){$('saves').hidden=true;G.paused=false;$('bPause').textContent='II';enterGame();return;}
    if(live)saveGame();live=false;slotCur=id;if(loadGame()){$('saves').hidden=true;enterGame();}else{slotCur=slotLast();savesShow('Это сохранение повреждено, открыть его не удалось.');}}
});
$('svX').addEventListener('click',()=>{$('saves').hidden=true;});
$('svNew').addEventListener('click',()=>{$('saves').hidden=true;$('bNew').click();});
$('bSaves').addEventListener('click',()=>{AUD.play('select');savesShow();});
/* ---------- редактор ---------- */
let FE=null,feCb=null,feRaf=0;
function flagEdit(flag,name,cb,back){
  FE=Object.assign({},flag);feCb=cb;$('flName').value=name||'';$('flBack').hidden=!back;$('flBack')._f=back;feBuild();$('flag').hidden=false;AUD.play('mode');cancelAnimationFrame(feRaf);feWave();
}
function feThumb(o){return flagUrl(o,84);}
function feBuild(){
  const sw=(k)=>FCOL.map((c,i)=>'<button type="button" class="fsw'+(FE[k]===i?' on':'')+'" data-k="'+k+'" data-v="'+i+'" style="background:'+c+'" aria-label="'+FCOLN[i]+'"></button>').join('');
  const th=(k,l,f)=>l.map(v=>'<button type="button" class="fth'+(FE[k]===v?' on':'')+'" data-k="'+k+'" data-v="'+v+'" aria-label="'+f(v)+'"><img alt="" src="'+feThumb(Object.assign({},FE,{[k]:v}))+'"></button>').join('');
  $('flR').innerHTML='<div class="asec">Рисунок поля</div><div class="fts">'+th('f',Object.keys(FIELDS),v=>FIELDS[v][0])+'</div>'+
    '<div class="asec">Цвет поля</div><div class="fss">'+sw('a')+'</div><div class="asec">Второй цвет</div><div class="fss">'+sw('b')+'</div>'+
    '<div class="asec">Герб</div><div class="fts">'+th('e',Object.keys(EMBL),v=>EMBL[v][0])+'</div><div class="asec">Цвет герба</div><div class="fss">'+sw('c')+'</div>'+
    '<div class="asec">Край полотнища</div><div class="fts">'+th('s',Object.keys(FEDGE),v=>FEDGE[v])+'</div>';
}
$('flR').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;FE[k]='abc'.indexOf(k)>=0?+b.dataset.v:b.dataset.v;AUD.play('select');feBuild();});
$('flRnd').addEventListener('click',()=>{FE=flagRandom();if(!$('flName').value.trim())$('flName').value=pickR(VNAMES);AUD.play('select');feBuild();});
/* предпросмотр: рисуем знамя один раз и сдвигаем столбики по волне */
let feSrc=null,feK='';
function feWave(){
  if($('flag').hidden){feRaf=0;return;}const c=$('flC'),g=c.getContext('2d'),W=c.width,H=c.height,k=flagSig(FE),w=W-44,h=Math.round(w*.72);
  if(k!==feK){feK=k;feSrc=document.createElement('canvas');feSrc.width=w;feSrc.height=h;drawFlag(feSrc.getContext('2d'),FE,w,h,true);}
  g.clearRect(0,0,W,H);g.fillStyle='#6b4330';g.fillRect(10,10,9,H-14);g.fillStyle='#f2bd3f';g.beginPath();g.arc(14.5,10,9,0,7);g.fill();
  const t=performance.now()*.003;for(let x=0;x<w;x+=3){const u=x/w,p=t*1.5-u*6.2,d=Math.sin(p)*12*Math.sqrt(u);g.drawImage(feSrc,x,0,3,h,20+x,24+d,3.4,h);const s=Math.cos(p)*.26*Math.sqrt(u);if(Math.abs(s)>.02){g.globalCompositeOperation='source-atop';g.fillStyle=s>0?'rgba(255,255,255,'+s*.7+')':'rgba(0,0,0,'+-s+')';g.fillRect(20+x,24+d,3.4,h);g.globalCompositeOperation='source-over';}}
  feRaf=requestAnimationFrame(feWave);
}
$('flGo').addEventListener('click',()=>{const n=$('flName').value.replace(/\s+/g,' ').trim().slice(0,18)||pickR(VNAMES),cb=feCb;$('flag').hidden=true;feCb=null;AUD.play('hero');if(cb)cb(Object.assign({},FE),n);});
$('flBack').addEventListener('click',()=>{$('flag').hidden=true;feCb=null;const f=$('flBack')._f;if(typeof f==='function')f();});
