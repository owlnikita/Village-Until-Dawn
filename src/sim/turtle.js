/* ====================== ТА, НА ЧЬЕЙ СПИНЕ ======================
   Вся карта — панцирь исполинской черепахи. До 12-го дня она спит: земля изредка вздыхает, а за краем карты из тумана торчат
   щитки панциря. Потом она просыпается, и игрок выбирает, куда ей идти: каждая сторона света на четыре дня меняет погоду, ночи и врагов.
   G.tur: {w — проснулась, dir, until — день, когда путь кончится, tr — доверие, st — прошлый топот}. Рисунок: src/view/turtle.js. */
const TUR_DAY=12,TUR_LEN=4,TUR0=()=>({w:0,wt:0,dir:'',until:0,tr:0,st:0,ask:0,hint:0,sigh:20});
const TDIR={
  south:{n:'На юг, к теплу',go:'идёт на юг',s:'Четыре дня лета, даже если пора зиме. Еды на 25% больше, но врагов ночью на 15% больше',sea:'summer',q:1.15,food:1.25},
  north:{n:'На север, к звёздам',go:'идёт на север',s:'Четыре дня зимы: фермы встанут. Зато врагов на 35% меньше, а камня на 40% больше',sea:'winter',q:.65,stone:1.4},
  east:{n:'Навстречу рассвету',go:'идёт навстречу рассвету',s:'Ночи на 12 с короче, но рынки приносят вдвое меньше монет',night:-12,coin:.5},
  west:{n:'Вслед за закатом',go:'идёт вслед за закатом',s:'Ночи на 10 с длиннее, зато за каждого врага на 60% больше монет',night:10,loot:1.6}
};
const turOn=()=>G&&G.tur&&G.tur.w>=2&&G.tur.dir&&G.day<G.tur.until?TDIR[G.tur.dir]:null;
function turMod(k){const d=turOn();if(!d)return 1;return k==='foodProd'?d.food||1:k==='stoneProd'?d.stone||1:k==='coinProd'?d.coin||1:1;}
function turNight(){const d=turOn();return d&&d.night||0;}
/* сезон, пока она в пути: d — день по календарю */
function turSeason(d){const t=turOn();if(!t||!t.sea)return '';const x=d-(G.seasonShift||0);return x>=G.day&&x<G.tur.until?t.sea:'';}
function turCost(){const k=30+4*G.day;return G.demon?{coin:Math.round(k*.8)}:{food:k};}
const turName=()=>'Она';
FATES.turtle={n:'Та, на чьей спине мы живём',hid:1,from:999,
  text(){const t=G.tur,d=G.demon?'звонкими монетами':'едой';return (t.tr?'Она поворачивает голову и ждёт. ':'Это была не земля. Всё это время деревня стояла на панцире черепахи, такой старой, что на ней вырос лес. Теперь она проснулась и смотрит на вас. ')+
    'Угостите её '+d+', и она четыре дня будет идти, куда попросите.'+(t.tr===1?' Ещё один поход вместе, и она начнёт защищать деревню сама.':'');},
  opts(){const c=turCost();return Object.keys(TDIR).map(k=>({t:TDIR[k].n,c:c,s:TDIR[k].s,go(){turGo(k);}})).concat([{t:'Пусть отдохнёт',s:'Позвать её можно в любой день: коснитесь головы у северного края или откройте летопись',go(){turHome();}}]);}};
function turHome(){if(running&&!AP.on)homeView();}
function turGo(k){
  const t=G.tur;t.dir=k;t.until=G.day+TUR_LEN;t.tr++;checkSeason(true);applyNight();AUD.play('howl',{rate:.24});AUD.play('bless');
  toast('Она сделала первый шаг и '+TDIR[k].go+'. '+TDIR[k].s+'.'+(t.tr===2?' И она запомнила вас: теперь, когда врагов будет много, она топнет.':''),'good',8200);t.look=1.2;setTimeout(turHome,2600);
}
function turAsk(){
  const t=G.tur;if(!t||t.w<2||G.ask||G.pick||G.over)return false;
  if(turOn()){const n=t.until-G.day;toast('Она '+TDIR[t.dir].go+'. Осталось дней: '+n+'.','',3200);AUD.play('howl',{rate:.3,v:.6});t.blink=.6;return true;}
  if(!G.demon&&isEvening(G.t)){toast('Ночью она спит. Приходите днём.','',2600);t.blink=.8;return true;}
  G.mode=null;G.ask='turtle';fateShow();return true;
}
const TUR_Z=-5.4,turX=()=>COLS/2*S;   /* голова за северным краем */
function turLook(){if(!running)return;const z=clamp(Math.min(vw/(11*S),vh/(15*S)),cam.minZ,1.1);camAnim={z:z,x:turX()-vw/2/z,y:(vh<520?-5.6:-5.2)*S+uiShift(z)-vh/2/z,a:0,t:0};}
function pickTurtle(cx,cy){
  const t=G.tur;if(!t||t.w<2)return false;const q=canvas.getBoundingClientRect();for(const h of [1.2,3.4,5]){const p=project(turX()*U,h,TUR_Z+1.4);if(p.w>0&&Math.hypot(p.x-cx+q.left,p.y-cy+q.top)<78*clamp(cam.z,.5,1.4)){turAsk();return true;}}return false;
}
function updateTurtle(dt){
  const t=G.tur||(G.tur=TUR0());if(t.blink>0)t.blink-=dt;if(t.look>0)t.look-=dt;if(t.stomp>0)t.stomp-=dt;
  if(t.w===0){
    /* спит: вздохи с шестого дня, всё чаще */
    if(G.day>=6){t.sigh-=dt;if(t.sigh<=0){t.sigh=rnd(70,130)/(1+(G.day-6)*.12);t.br=6;AUD.play('howl',{rate:.17,v:.35});if(t.hint<3&&!AP.on){t.hint++;toast(['Земля медленно поднялась и опустилась. Показалось?','Снова этот звук снизу, будто кто-то вздохнул во сне.','В тумане за краем земли что-то шевельнулось.'][t.hint-1],'',4200);}}}
    if(t.br>0)t.br-=dt;
    const day=G.demon?G.t>NSTART+3&&G.t<T-40:G.t>16&&G.t<DUSK-45;
    if(G.day>=TUR_DAY&&day&&!G.fate&&!G.wonder&&!G.ask&&!G.pick&&!G.cine&&!G.event&&!G.plague){t.w=1;t.wt=0;t.br=0;G.fateP=null;G.wonP=null;AUD.play('boom',{rate:.35});AUD.play('riteSwell');toast('Земля просыпается…','warn',4200);for(let i=0;i<3;i++)spawnBirds();if(!AP.on&&!G.mode)turLook();}
    return;
  }
  if(t.w===1){t.wt+=dt;if(t.wt>2&&!t.r1){t.r1=1;AUD.play('howl',{rate:.2});}if(t.wt>4.6&&!t.r2){t.r2=1;AUD.play('bellToll');}if(t.wt>=7){t.w=2;t.br=0;if(AP.on){if(canAfford(turCost()))turAuto();}else{G.mode=null;G.ask='turtle';fateShow();}}return;}
  if(t.dir&&G.day>=t.until){const back=TDIR[t.dir];t.dir='';applyNight();if(back.sea)checkSeason(false);toast('Она остановилась отдохнуть. Можно угостить её и выбрать новый путь.','good',5200);}
  if(turOn()&&!isEvening(G.t)){t.step=(t.step||0)+dt;if(t.step>3.1){t.step=0;sfxAt('boom',turX(),0,.22);}}
  /* топот: раз за ночь, когда у колокола собралось много врагов */
  if(t.tr>=2&&t.st!==G.day){t.sc=(t.sc||0)-dt;if(t.sc<=0){t.sc=.6;const bx=BELL.c*S+S/2,by=BELL.r*S+S/2,l=G.mobs.filter(m=>!m.dead&&!m.guard&&dist(m.x,m.y,bx,by)<330);if(l.length>=8){t.st=G.day;t.stomp=3;AUD.play('boom',{rate:.4});AUD.play('howl',{rate:.22});
      l.forEach(m=>{if(!flyH(m)){m.slow=5;m.fear=m.def.boss?0:2.2;}hitMob(m,(10+2.2*G.day)*(flyH(m)?.4:1));});fxPulse(bx,by,330,'#9fe08a');toast('Она топнула! Враги попадали с ног.','good',3000);}}}
}
function turAuto(){   /* за автопилот: перед зимой на юг, крепким деревням — на закат за добычей */
  if(!canAfford(turCost()))return;const w=G.demon?12:apWinter(),k=w<=1&&!G.demon?'south':AP.p==='mason'?'north':AP.p==='wild'||AP.p==='guard'?'west':'east';pay(turCost());turGo(k==='north'&&!G.demon&&upLv('fishing')<1?'east':k);
}
