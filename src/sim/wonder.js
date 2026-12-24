/* ====================== ЧУДЕСА ======================
   Крайне редкие события, на которые просто приятно смотреть: бой, добычу и постройки они не трогают.
   Новое чудо: запись в WONDERS и рисунок с тем же именем в WDRAW (src/view/wonder.js).
   w: {id,t,dur,a,cx,cy — середина пути в пикселях карты, L — полупуть, p:[x,y,z] — куда нажимать, v:[] — анимации}. */
const WONDERS={
  whale:{n:'Небесный кит',s:'Над деревней проплывает небесный кит.',d:'Плывёт над облаками и поёт. На спине у него звёзды.',when:'day',dur:44,L:9,off:4,h:3.2,r:80,
    tap(w){AUD.play('howl',{rate:.36,v:1});w.jet=2.2;}},
  balloon:{n:'Воздушный шар',s:'Мимо летит путешественник на воздушном шаре. Помашите ему!',d:'Путешественник облетает весь свет и всегда машет в ответ.',when:'day',dur:40,L:8,off:4,h:2.2,r:64,
    tap(w){if(w.gift){popText(w.p[0]*S,w.p[2]*S,'Счастливо!','#ffe9a0',w.p[1]+1);return;}w.gift=1;G.res.coin+=10;popText(w.p[0]*S,w.p[2]*S,'+10 монет','#ffd84a',w.p[1]+1);AUD.play('coins');w.conf=1.2;}},
  slimes:{n:'Парад слизней',s:'Парад слизней! Идут строго по росту.',d:'Семь слизней, семь цветов, ни одного врага.',when:'day',dur:40,walk:1,L:7,r:60,
    tap(w){w.hop=1.2;AUD.play('pet');}},
  eclipse:{n:'Затмение',s:'Солнце гаснет среди дня. Это затмение.',d:'Посреди дня на минуту стало темно, и вышли звёзды.',when:'day',dur:30,L:0,r:0},
  fishrain:{n:'Рыбный дождь',s:'С неба падает рыба! Ловите, пока не ускакала.',d:'Никто не знает, откуда она берётся.',when:'day',dur:24,L:0,r:0},
  stag:{n:'Хрустальный олень',s:'По окраине идёт хрустальный олень. За ним распускаются цветы.',d:'Там, где он ступил, вырастают цветы.',when:'day',dur:46,walk:1,L:7,r:50,
    tap(w){w.burst=1;AUD.play('dawnChime');}},
  giant:{n:'Каменный великан',s:'Земля дрожит: мимо идёт каменный великан. Он мирный.',d:'Раз в сто лет переходит с одной горы на другую.',when:'day',dur:40,walk:1,far:2.5,L:9,r:90,
    tap(w){if(!(w.wave>0)){w.wave=1.6;popText(w.p[0]*S,w.p[2]*S,'Доброго дня, малыши!','#d8f0c0',4.6);}}},
  circles:{n:'Круги на траве',s:'Утром рядом с деревней нашли светящиеся круги на траве.',d:'Узор каждый раз новый. Кто его чертит?',when:'dawn',dur:60,walk:1,L:0,r:70,
    tap(w){w.hum=1.5;AUD.play('bless');}},
  ufo:{n:'Гости с неба',s:'В небе странные огни… Они кого-то поднимают!',d:'Одолжили оленя, посмотрели и вернули.',when:'night',dur:27,walk:1,L:0,r:70,
    tap(w){w.blink=1.5;AUD.play('orb');}},
  ghosts:{n:'Шествие призраков',s:'Мимо деревни идут призраки с фонарями. Они никого не тронут.',d:'Прежние жители обходят деревню и смотрят, всё ли в порядке.',when:'night',dur:36,walk:1,L:7,r:70,
    tap(w){popText(w.p[0]*S,w.p[2]*S,['Береги колокол…','Мы помним…','Хорошая деревня…'][(w.k=(w.k|0)+1)%3],'#bfe0ff',.8);AUD.play('morph',{v:.5});}},
  lamps:{n:'Ночь фонариков',s:'Жители запускают в небо фонарики.',d:'В каждом фонарике чьё-то желание.',when:'night',dur:36,L:0,r:0},
  sky:{n:'Ожившее созвездие',s:'Созвездие сошло с неба и гуляет над деревней.',d:'Звёзды сложились в зверя и ушли гулять.',when:'night',dur:34,L:8,off:4,h:3.6,r:90,
    tap(w){w.flare=1.5;AUD.play('dawnChime');}}
};
const WKEY='derevnya-wonders',WSEEN=(()=>{try{return JSON.parse(localStorage.getItem(WKEY)||'{}')||{};}catch(e){return {};}})();
function wonderCount(){return Object.keys(WONDERS).filter(k=>WSEEN[k]).length;}
/* раз на рассвете: не чаще раза в 5 дней, в среднем примерно раз в 10; не в дни боссов и знамений */
function wonderDawn(){
  G.wonP=null;const d=G.day,gap=d-(G.wonD||0);
  if(d<3||gap<5||G.fateP||G.omen||isBossDay(d)||G.transformDay===d||G.boostDay===d||G.lily)return;
  if(gap<16&&Math.random()>.22)return;
  const w={};for(const k in WONDERS)w[k]=WSEEN[k]?.2:1;const id=aiPick(w),q=WONDERS[id].when;
  G.wonP={id:id,at:q==='dawn'?4:q==='night'?NSTART+rnd(0,2):rnd(12,Math.max(14,DUSK-50))};
}
/* место: летающие проплывают над деревней, пешие идут по краю, где меньше построек, воды и деревьев */
function wonderPlace(w,o){
  const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;let R=3*S;G.buildings.forEach(b=>{if(b.type!=='wall'&&b.type!=='trap')R=Math.max(R,dist(bx,by,ex(b),bcy(b)));});R=Math.min(R,8*S);
  /* не лучшее место, а случайное из подходящих, и подальше от прошлых двух: иначе вокруг одной деревни оно всегда одно и то же */
  const l=[];
  for(let i=0;i<70;i++){
    const n=rnd(0,6.283),e=(o.walk?R+(1.4+(o.far||0)+rnd(0,2.6))*S:(o.off||0)*Math.sqrt(Math.random())*S),x=bx+Math.cos(n)*e,y=by+Math.sin(n)*e,a=o.walk?n+1.5708*(Math.random()<.5?1:-1):rnd(0,6.283);let q=0;
    if(o.walk)for(let j=-6;j<=6;j++){const u=j/6*Math.max(o.L,1.6)*S,X=x+Math.cos(a)*u,Y=y+Math.sin(a)*u,k=7-Math.abs(j)*.6;if(X<S||Y<S||X>W-S||Y>H-S){q+=k*3;continue;}const c=tcol(X),r=trow(Y);if(buildingAt(c,r))q+=k*2;if(decor[r][c])q+=o.far?.1:k*.3;if(blockedW(c,r))q+=k;}
    WPAST.forEach((p,i)=>{const d=dist(p[0],p[1],x,y)/S;if(d<5)q+=(o.walk?22:8)*(1-d/5)/(i+1);});l.push([q,x,y,a]);
  }
  l.sort((p,q)=>p[0]-q[0]);const g=l.filter((p,i)=>i<12||p[0]<l[0][0]+8),p=g[Math.floor(Math.random()*g.length)];
  w.cx=p[1];w.cy=p[2];w.a=p[3];WPAST.unshift([p[1],p[2]]);WPAST.length=Math.min(WPAST.length,3);
}
const WPAST=[];
function blockedW(c,r){return !!(waterT[r]&&waterT[r][c]);}
function wonderStart(id){
  const o=WONDERS[id];if(!o||G.wonder)return false;
  const w=G.wonder={id:id,t:0,dur:o.dur,L:o.L*S,p:null,v:[],seed:Math.floor(Math.random()*1e6)};wonderPlace(w,o);
  if(id==='fishrain'||id==='lamps'){w.list=[];const n=id==='lamps'?24:26;for(let i=0;i<n;i++){let x=0,y=0;if(id==='lamps'){const b=G.buildings[Math.floor(Math.random()*G.buildings.length)];x=ex(b)+rnd(-14,14);y=bcy(b)+rnd(-14,14);}else for(let j=0;j<20;j++){const a=rnd(0,6.283),R=rnd(50,260);x=clamp(BELL.c*S+Math.cos(a)*R,20,W-20);y=clamp(BELL.r*S+Math.sin(a)*R,20,H-20);if(!buildingAt(tcol(x),trow(y))&&!decor[trow(y)][tcol(x)])break;}w.list.push({x:x,y:y,at:i/n*(id==='lamps'?14:13)+rnd(0,.8),k:Math.random()});}}
  G.wonD=G.day;G.wonP=null;toast(o.s,'good',5600);
  AUD.play(id==='whale'?'howl':id==='giant'?'boom':id==='ufo'?'riteSwell':'dawnChime',id==='whale'?{rate:.36}:id==='giant'?{v:.5}:undefined);
  return true;
}
function wonderSeen(id){const f=!WSEEN[id];WSEEN[id]=(WSEEN[id]|0)+1;try{localStorage.setItem(WKEY,JSON.stringify(WSEEN));}catch(e){}if(f&&!AP.on)toast('В дневнике чудес новая запись: '+wonderCount()+' из '+Object.keys(WONDERS).length+'.','good',3200);achEvent('wonder');}
/* s — место на пути от −1 до 1, o — сдвиг вбок и вперёд в клетках */
function wonderAt(w,s,fw,sd){const l=w.L*s+(fw||0)*S,c=Math.cos(w.a),n=Math.sin(w.a),q=(sd||0)*S;return [w.cx+c*l-n*q,w.cy+n*l+c*q];}
function updateWonder(dt){
  const w=G.wonder;
  if(!w){const p=G.wonP;if(p&&G.t>=p.at&&!G.cine&&!G.event&&!G.fate){if(G.t>p.at+25)G.wonP=null;else wonderStart(p.id);}return;}
  w.t+=dt;for(const k of ['jet','conf','hop','burst','wave','hum','blink','flare'])if(w[k]>0)w[k]-=dt;
  if(!w.seen&&w.t>6){w.seen=1;wonderSeen(w.id);}
  if(w.t>=w.dur)G.wonder=null;
}
function pickWonder(cx,cy){
  const w=G.wonder;if(!w)return false;const o=WONDERS[w.id],q=canvas.getBoundingClientRect(),near=(x,y,z,r)=>{const p=project(x,y,z);return Math.hypot(p.x-cx+q.left,p.y-cy+q.top)<r;};
  if(w.id==='fishrain'){const f=w.list.find(f=>!f.got&&w.t>f.at&&w.t<f.at+8&&near(f.x*U,hPx(f.x,f.y)+Math.max(0,(1.1-(w.t-f.at))*6),f.y*U,30));if(!f)return false;f.got=1;if(!G.demon)G.res.food+=1;popText(f.x,f.y,G.demon?'Поймана!':'+1 еды','#9be04a');dust(f.x,f.y,'#8fd0ff',6);AUD.play('pet');return true;}
  if(!o.tap||!w.p||!near(w.p[0],w.p[1],w.p[2],o.r*clamp(cam.z,.6,1.6)))return false;
  if(w.lt&&w.t-w.lt<.5)return true;w.lt=w.t;o.tap(w);return true;
}
