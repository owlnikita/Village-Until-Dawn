/* ====================== ИГРА ЗА ТЬМУ ======================
   Одна долгая ночь: игрок призывает монстров за сумрак, чужую деревню держит автопилот с её характером.
   G.dark — ход осады; обычная жизнь (экономика, события, сохранение) в это время стоит. Цели: DARKMAPS, свои деревни и коды. */
const DKT={e:2.5,hp:1.85,dm:1.55,tap:.45,bell:2.4,day:.038};   /* сила тьмы: сумрак, здоровье и урон существ, доля урона от «рук» защитника */
const DK_LEN=150,DK_NEAR=150;   /* длина ночи, с; ближе к постройкам призывать нельзя, px */
const DKC={   /* n — сколько выходит за раз, c — цена в сумраке, h — имя, если нападаем на демонов: тогда идут люди */
  rot:{n:3,c:10,h:'Ополченцы',t:'Гнильцы',d:'Дёшево и много'},gnaw:{n:3,c:12,h:'Всадники',t:'Шипогрызы',d:'Быстрые, ищут жителей'},skel:{n:6,c:11,h:'Крестьяне',t:'Скелеты',d:'Падают от удара, но их толпа'},
  shade:{n:2,c:14,h:'Лучницы',t:'Тени',d:'Стреляют издалека'},bat:{n:3,c:13,h:'Соколы',t:'Нетопыри',d:'Летят через стены'},shield:{n:2,c:18,h:'Латники',t:'Щитоносцы',d:'Стрелы им нипочём'},
  slime:{n:1,c:14,h:'Подрывник',t:'Слайм',d:'Взрывается у построек'},para:{n:2,c:13,h:'Лазутчики',t:'Паразиты',d:'Глушат башни'},garg:{n:1,c:24,h:'Грифон',t:'Горгулья',d:'Летит прямо на башни'},
  golem:{n:1,c:26,h:'Осадный голем',t:'Голем',d:'Живая стена'},necro:{n:1,c:27,h:'Знахарь',t:'Некромант',d:'Поднимает скелетов'},brute:{n:1,c:66,h:'Рыцарь-великан',t:'Великан',d:'Ломает всё подряд'},wyv:{n:1,c:74,h:'Боевой грифон',t:'Виверна',d:'Жжёт постройки с неба'},
  arach:{n:1,c:140,h:'Боевая паучиха',t:'Паучиха',d:'Паутиной глушит по три башни, рожает паучат'},titan:{n:1,c:180,h:'Осадный колосс',t:'Колосс',d:'Крушит всё вокруг, потом рассыпается на големов'},worm:{n:1,c:165,h:'Ручной червь',t:'Червь',d:'Трижды бьёт из-под земли, потом утаскивает постройки'},
  /* loc: выходят только там, где есть их земля */
  hound:{n:3,c:16,loc:4,h:'Поджигатели',t:'Псы',d:'Быстрые, поджигают постройки'},spore:{n:2,c:15,loc:5,h:'Травницы',t:'Споровики',d:'Погибая, лечат своих и усыпляют башни'},facet:{n:2,c:17,loc:6,h:'Храмовники',t:'Осколыши',d:'Первые три удара отскакивают'},
  scarab:{n:2,c:16,loc:1,h:'Сапёры',t:'Скарабеи',d:'Проходят под стенами'},drown:{n:2,c:17,loc:2,h:'Упрямцы',t:'Болотники',d:'Встают второй раз'},frostb:{n:2,c:18,loc:3,h:'Ледяные маги',t:'Вьюжники',d:'Издалека покрывают постройки льдом'},
  reaper:{n:1,c:172,loc:0,h:'Жнец',t:'Жнец',d:'Переносится к самым беззащитным постройкам'},pyre:{n:1,c:192,loc:4,h:'Великан огня',t:'Огн. великан',d:'Поджигает всё вокруг себя'},myco:{n:1,c:186,loc:5,h:'Король грибов',t:'Гриб. король',d:'Залечивает раны и рождает споровиков'},prism:{n:1,c:186,loc:6,h:'Страж храма',t:'Страж',d:'Щит из граней, лучи по трём постройкам'}};
const dkHas=k=>DKC[k].loc===undefined||WORLD.list.indexOf(DKC[k].loc)>=0;
/* своя земля: здешние существа выходят на четверть дешевле */
const DKN={0:['brute','rot','titan','reaper'],1:['skel','gnaw','worm','scarab'],2:['slime','para','arach','drown'],3:['golem','bat','titan','frostb'],4:['garg','wyv','worm','hound','pyre'],5:['necro','para','arach','spore','myco'],6:['shade','golem','titan','facet','prism']};
const dkNat=k=>DKN[WORLD.home].indexOf(k)>=0,dkCost=k=>Math.round(DKC[k].c*(dkNat(k)?.75:1));
const DKS={
  goal:{n:'Цель',c:0,cd:0,aim:1,d:'Коснитесь постройки: туда пойдут все'},rage:{n:'Ярость',c:30,cd:26,d:'8 с все быстрее и злее'},veil:{n:'Пелена',c:28,cd:28,d:'10 с стрелки почти не видят'},
  crack:{n:'Разлом',c:42,cd:24,aim:1,d:'Земля трескается под касанием'},raise:{n:'Павшие',c:22,cd:22,d:'Поднимает до 8 павших скелетами'}};
const DKKEY='derevnya-dark';let DKREC={};try{DKREC=JSON.parse(localStorage.getItem(DKKEY)||'{}')||{};}catch(e){}
const dkId=c=>{let h=0;for(let i=0;i<c.length;i++)h=(h*31+c.charCodeAt(i))>>>0;return h.toString(36);};
const dkMain=b=>b.type!=='wall'&&b.type!=='trap';
/* начать осаду; o — разобранный код */
function darkStart(o,code,pers){
  if(live)saveGame();live=false;codeApply(o);G.ruins=[];G.fauna&&(G.fauna.animals=[],G.fauna.groups=[]);AP.on=false;
  const d=o.day;G.dark={t:0,e:Math.round((46+4.2*d)*DKT.e),reg:(1.15+.09*d+.0042*d*d)*DKT.e,max:Math.round((120+7*d)*DKT.e),sel:'rot',sp:'',cd:{},tgt:0,rage:0,veil:0,graves:[],n0:0,code:code,pers:pers||o.pers,made:0,rep:0,over:0,ptT:0,apS:AP.p};
  AP.p=G.dark.pers;G.t=G.demon?DAY_S+14:NSTART+12;G.phase=phaseOf(G.t);G.quotaDay=G.dqDay=G.day;G.quota=0;G.seen=new Proxy({},{get:()=>true,set:()=>true});G.task=null;G.boss=false;
  G.dark.n0=G.buildings.filter(dkMain).length;{const b=BELLB_();b.maxHp=Math.round(b.maxHp*DKT.bell);b.hp=b.maxHp;}
  /* стрелки сразу на башнях, остальные разбегаются по домам */
  const tw=G.buildings.filter(isTw).sort((a,b)=>b.lvl-a.lvl);G.villagers.forEach((v,i)=>{const b=tw[i];if(b){v.job=v.prevJob=b.id;v.state='tower';v.x=ex(b);v.y=bcy(b);}});
  running=true;$('intro').hidden=true;document.body.classList.add('dark');G.paused=false;$('bPause').textContent='II';G.speed=1;$('bSpeed').textContent='×1';fogGridSync();darkUi();hideToast();{const z=clamp(Math.min(vw/(20*S),vh/(26*S)),cam.minZ,1),x=BELL.c*S+S/2,y=BELL.r*S+S/2;cam.a=0;cam.z=homeZ();cam.x=x-vw/2/cam.z;cam.y=y-vh/2/cam.z;clampCam();camAnim={z:z,x:x-vw/2/z,y:y+uiShift(z)-vh/2/z,a:0,t:0};}AUD.play('nightfall');
  toast('Деревня стоит '+BIOMES[WORLD.home].on+': здешние существа дешевле, их цена зелёная. Касайтесь земли за красной чертой и разрушьте колокол до рассвета!','bad',7000);
}
function darkPct(){const n=G.buildings.filter(dkMain).length;return Math.round(100*(1-n/Math.max(1,G.dark.n0)));}
function darkFree(x,y){if(x<4||y<4||x>W-4||y>H-4)return false;for(let i=0;i<G.buildings.length;i++)if(rectDist(G.buildings[i],x,y)<DK_NEAR)return false;return true;}
function darkSpawn(type,x,y){
  const D=G.dark,c=DKC[type];if(!c||!dkHas(type)||D.e<dkCost(type))return 'e';if(!darkFree(x,y)||(!MOBS[type].air&&waterT[trow(y)][tcol(x)]===1))return 'z';
  D.e-=dkCost(type);for(let i=0;i<c.n;i++){const m=spawnMob(type,{x:x,y:y});m.tcd=rnd(0,.3);if(!m.def.oneshot)m.hp=m.maxHp=Math.round(m.maxHp*DKT.hp*(1+DKT.day*G.day));m.dm*=DKT.dm*(1+DKT.day*.6*G.day);}D.made+=c.n;dust(x,y,G.demon?'#ffe0a0':'#a070ff',12);fxPulse(x,y,46,G.demon?'#ffe0a0':'#a070ff');AUD.play('morph',{v:.4});return '';
}
function darkSpell(k,x,y){
  const D=G.dark,s=DKS[k];if(D.cd[k]>0||D.e<s.c)return false;
  if(k==='goal'){const p=pickCellW(x,y),b=p&&buildingAt(p.c,p.r);if(!b||b.type==='trap')return false;D.tgt=D.tgt===b.id?0:b.id;G.mobs.forEach(m=>{m.tcd=0;m.target=null;});AUD.play('select');popText(ex(b),b.r*S-14,D.tgt?'Цель':'Отмена','#ff9a7a');return true;}
  if(k==='rage'){D.rage=8;AUD.play('howl',{rate:.7});G.mobs.forEach(m=>dust(m.x,m.y-8,'#ff5a4a',4,flyH(m)));}
  else if(k==='veil'){D.veil=10;AUD.play('morphBurst');G.buildings.forEach(b=>{if(isTw(b))dust(ex(b),bcy(b),'#6a5a9a',8);});}
  else if(k==='crack'){AUD.play('boom',{rate:.5});CV.shake=1;fxPulse(x,y,90,'#ffb070');dust(x,y,'#b59a72',30);(D.cracks=D.cracks||[]).push({x:x,y:y,t:0,s:Math.random()*9});G.buildings.slice().forEach(b=>{const d=rectDist(b,x,y);if(d<78)hitBuilding(b,b.maxHp*(b.type==='bell'?.10:.42)*(1-d/160));});}
  else{const l=D.graves.splice(0,8);if(!l.length){AUD.play('deny');toast('Павших пока нет','warn',1400);return false;}l.forEach(g=>{const m=spawnMob('skel',{x:g[0],y:g[1]});m.by=-1;dust(g[0],g[1],'#7cf0a0',8);});AUD.play('morph');}
  D.e-=s.c;D.cd[k]=s.cd;return true;
}
function pickCellW(x,y){const c=tcol(x),r=trow(y);return c>=0&&r>=0&&c<COLS&&r<ROWS?{c:c,r:r}:null;}
function darkGoal(m){const b=G.dark&&G.dark.tgt?getB(G.dark.tgt):null;return b||null;}
function darkKill(m){const D=G.dark;if(!D||m.def.oneshot||m.def.air||m.by||m.type==='worm'||m.type==='drown')return;D.graves.unshift([m.x,m.y]);if(D.graves.length>14)D.graves.pop();}
function darkRazed(b){const D=G.dark;if(!D)return;if(D.tgt===b.id)D.tgt=0;if(dkMain(b))D.e=Math.min(D.max,D.e+4+G.day*.25);}
function updateDark(dt){
  const D=G.dark;if(D.over){D.over+=dt;updateFX(dt);if(D.over>2.4&&!D.shown){D.shown=1;darkResult();}return;}
  D.t+=dt;G.tt+=dt;D.e=Math.min(D.max,D.e+D.reg*dt);for(const k in D.cd)if(D.cd[k]>0)D.cd[k]-=dt;if(D.rage>0)D.rage-=dt;if(D.veil>0)D.veil-=dt;if(D.cracks){D.cracks.forEach(c=>{c.t+=dt;});D.cracks=D.cracks.filter(c=>c.t<14);}
  G.buildings.forEach(b=>{if(b.stun>0){b.stun-=dt;if(b.stun<=0)b.iced=false;}});
  updateVillagers(dt);updateMobs(dt);if(D.over)return;updateWorms(dt);if(D.over)return;updateFoes(dt);if(D.over)return;updateRelics(dt);sagaUpdate(dt);updateBell(dt);updateTowers(dt);updateBurn(dt);updateHeroes(dt);updateFX(dt);
  /* защитник: те же руки и ремонт, что у автопилота */
  D.hand=(D.hand||0)-dt;if(D.hand<=0){D.hand=APP[D.pers].tap*1.15;try{darkHands();}catch(e){console.warn('dark',e);}}
  D.rep-=dt;if(D.rep<=0){D.rep=D.pers==='mason'?1.6:2.6;let w=null,q=1;G.buildings.forEach(b=>{if(b.type==='trap')return;const r=b.hp/b.maxHp*(b.type==='bell'?.7:isTw(b)?.9:b.type==='wall'?1.5:1.1);if(r<q){q=r;w=b;}});if(w&&q<.6){const c=repairCost(w);if(c&&canAfford(c)){pay(c);bellRepaired(w);w.hp=Math.min(w.maxHp,w.hp+w.maxHp*.45);dust(ex(w),bcy(w),'#7cc35e',6);sfxAt('repair',ex(w),bcy(w),.6);}}}
  if(D.t>=DK_LEN)darkEnd(false);
}
function darkHands(){
  let m=null,bs=-1e9;const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;G.mobs.forEach(o=>{if(o.dead)return;const d=dist(o.x,o.y,bx,by);if(d>430)return;const s=-d*.02-o.hp*.012+(o.def.boom?4:0)+(o.att?3:0);if(s>bs){bs=s;m=o;}});if(!m)return;
  if(m.shd>0||m.cast>0&&Math.random()<.5)sagaTap(m);const d=tapDmg()*DKT.tap;if(boon('sky'))G.mobs.slice().forEach(o=>{if(o!==m&&!o.dead&&dist(o.x,o.y,m.x,m.y)<34)hitMob(o,d*.5);});hitMob(m,d);if(ringReady()&&ringNear()>=5)ringBell();
}
function darkStars(win){const D=G.dark,p=darkPct();return win?(p>=60?3:2):p>=45?1:0;}
function darkEnd(win){
  const D=G.dark;if(!D||D.over)return;D.over=.001;D.win=win?1:0;D.pct=win?Math.max(1,darkPct()):darkPct();D.stars=darkStars(win);D.left=Math.max(0,DK_LEN-D.t);
  if(win){CV.shake=1.4;AUD.play('lost');}else{AUD.play('dawnChime');G.mobs.forEach(m=>dust(m.x,m.y-8,'#ffd9a0',8,flyH(m)));G.mobs=[];G.worms=[];G.rise=[];}
  const id=dkId(D.code);if((DKREC[id]|0)<D.stars){DKREC[id]=D.stars;try{localStorage.setItem(DKKEY,JSON.stringify(DKREC));}catch(e){}}achEvent('dark');
}
function darkQuit(){if(G&&G.dark)AP.p=G.dark.apS;document.body.classList.remove('dark');$('dkEnd').hidden=true;running=false;live=false;newGame();showMenu();}
