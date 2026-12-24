let trackW=0;const TRACKW=()=>trackW||(trackW=document.querySelector('.track').clientWidth);
function updateHud(){
  if(G.dark){hudDark();if(UITH.wc)hudFort();return;}
  updUpgPanel();
  ['wood','stone','food','coin'].forEach(k=>{
    const el=$('r-'+k),v=Math.floor(k==='food'&&G.demon?G.devDay:G.res[k]);
    if(el._v!==v){el._v=v;el.textContent=v;}
  });
  {const lv=Math.floor(G.res.lily||0),lc=$('chip-lily'),sh=lv>0;
    if(lc._s!==sh){lc._s=sh;lc.style.display=sh?'':'none';$('res').classList.toggle('lily',sh);}
    const le=$('r-lily');if(le._v!==lv){le._v=lv;le.textContent=lv;}}
  {const h=RARES.filter(k=>G.res[k]>=1).map(k=>'<span><i class="ico s" style="background-image:url(&quot;'+ICON[k]+'&quot;)"></i>'+Math.floor(G.res[k])+'</span>').join('');setHtml($('sgR'),h);}
  const pv=G.villagers.length+'/'+popCap(),pe=$('r-pop');
  if(pe._v!==pv){pe._v=pv;pe.textContent=pv;}
  $('chip-pop').classList.toggle('full',G.villagers.length>=popCap());
  $('chip-food').classList.toggle('warn',!G.demon&&G.res.food<=0);
  {const dm=!!G.demon,fc=$('chip-food');if(fc._dm!==dm){fc._dm=dm;fc.title=dm?'Поглощено людей за день':'Еда';fc.querySelector('.ico').style.backgroundImage='url("'+ICON[dm?'soul':'food']+'")';}}
  $('mark').style.transform='translateX('+(G.t/T*TRACKW()).toFixed(1)+'px)';
  const ph=G.phase;let lbl,info;
  if(ph==='day'){lbl='День '+G.day;info='закат: '+Math.ceil(DUSK-G.t)+' с';}
  else if(ph==='dusk'){lbl='Закат '+G.day+(G.boostDay===G.day?' ×3':'')+(G.transformDay===G.day&&!G.demon?' · обряд':'');info='ночь: '+Math.ceil(NSTART-G.t)+' с';}
  else if(ph==='night'){lbl='Ночь '+G.day+(G.boostDay===G.day?' ×3':'')+(G.transformDay===G.day&&!G.demon?' · обряд':'');info='рассвет: '+Math.ceil(T-G.t)+' с';}
  else{lbl='Рассвет';info='монстры горят';}
  const dl=$('dayLbl'),di=$('dayInfo');
  if(dl._v!==lbl){dl._v=lbl;dl.textContent=lbl;}
  if(di._v!==info){di._v=info;di.textContent=info;}
  const fr=!!(G.event&&G.event.id==='frost'),wh=!!(G.event&&G.event.id==='whirl');$('wthr').hidden=!fr&&!wh&&G.rain<0.3;$('wthr').textContent=fr?'мороз':(wh?'вихрь':((G.event&&G.event.id==='storm')?'гроза':'дождь'));
  const sn=SEASONS[G.season],se=$('ssn'),sk=G.season;
  if(se._v!==sk){se._v=sk;se.textContent=sn.name;se.className='ssn '+sn.cls;}
  se.hidden=UITH.wc&&vw<500&&ph!=='day';syncSkinUi();
  const tk=Math.round(T)+(G.demon?1000:0)+(G.blessed?500:0);
  if(updateHud._tk!==tk){updateHud._tk=tk;const pc=x=>(x/T*100).toFixed(2);document.querySelector('.track').style.background='linear-gradient(90deg,#ffc65a 0 '+pc(DUSK)+'%,#e0703f 0 '+pc(NSTART)+'%,#35477f 0 '+pc(BURN)+'%,#d99a6a 0 100%)';}
  hudSaga();hudRing();if(UITH.wc)hudFort();
  refreshUi(false);
}

