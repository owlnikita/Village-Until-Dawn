/* ====================== ПОВОРОТЫ СУДЬБЫ ======================
   Редкие события, которые всерьёз меняют ближайшие дни. good — хорошее, плохие дают выбор, чем платить.
   Новое событие: запись в FATES. start(f) — начало, ask — через сколько секунд спросить игрока,
   opts() — варианты [{t,c — цена,s — пояснение,go}], step(f,dt) — ход, пока G.fate жив. */
const FATES={
  meteor:{n:'Упавшая звезда',good:1,from:5,dur:0,
    start(f){const p=fateSpot(3,7);f.x=p[0];f.y=p[1];f.hp=f.max=12;toast('Огненный шар в небе! Он падает прямо за околицу!','warn',4200);AUD.play('riteSwell');},
    step(f,dt){f.t+=dt;if(!f.hit&&f.t>=3){f.hit=1;AUD.play('boom');dust(f.x,f.y,'#ff8a2a',30);dust(f.x,f.y,'#6a5a4a',26);fxPulse(f.x,f.y,120,'#ffb070');CV.shake=1;
      toast('Рядом упала звезда. Разбейте её касаниями до рассвета: внутри металл и монеты!','good',6000);}}},
  knights:{n:'Странствующие рыцари',good:1,from:6,ask:.5,
    text:()=>G.demon?'Трое бродячих демонов ищут, за кого сражаться. Они останутся на три дня.':'Трое странствующих рыцарей просят ночлега. Взамен они три ночи будут защищать деревню.',
    opts(){const c=G.demon?{coin:25+4*G.day}:{food:25+3*G.day};return [{t:'Принять',c:c,s:'Два паладина и колдун встанут у колокола',go(){fateGuests();}},{t:'Отказать',s:'Они пойдут дальше',go(){toast('Рыцари поклонились и ушли.','',2600);}}];}},
  fever:{n:'Болотная лихорадка',from:5,ask:.5,
    text:()=>'Жители слегли с жаром. Если ничего не делать, два дня они будут работать вполсилы, а новые люди обойдут деревню стороной.',
    opts(){const own=G.heroes.some(h=>h.kind==='healer');return [own?{t:'Поручить своему лекарю',s:'Он справится бесплатно',go(){fateCure();}}:{t:'Купить лекарства',c:G.demon?{coin:30+9*G.day}:{coin:20+7*G.day,food:15+2*G.day},s:'Все выздоровеют сразу',go(){fateCure();}},
      {t:'Перетерпеть',s:'Добыча вдвое меньше, шаг медленнее, до рассвета через день',go(){G.sick=G.day+2;toast('Деревня болеет. Станет легче через два рассвета.','bad',4200);}}];}},
  quake:{n:'Землетрясение',from:6,start(f){quakeStart(f);},step(f,dt){quakeStep(f,dt);}},
  plague:{n:'Чума',from:9,ask:.5,
    text:()=>'В деревню пришла чума. Она переходит от одного жителя к другому, и заболевшие скоро умрут. Решайте быстро.',
    opts(){const own=G.heroes.some(h=>h.kind==='healer'),k=own?.5:1,c=G.demon?{coin:Math.round((60+14*G.day)*k)}:{coin:Math.round((45+11*G.day)*k),food:Math.round((25+3*G.day)*k)};
      return [bellLv()>=4?{t:'Очистить звоном',s:'Золотой колокол прогонит чуму бесплатно',go(){const b=BELLB_();b.rang=2.6;AUD.play('bellToll');fxPulse(ex(b),bcy(b),260,'#ffd76a');plagueOver('Звон колокола прогнал чуму. Все живы!');}}
        :{t:'Созвать лекарей',c:c,s:own?'Все живы. Ваш лекарь помогает: вдвое дешевле':'Чума уйдёт сразу, все живы',go(){plagueOver('Лекари справились: чума ушла, все живы.');}},
        {t:'Карантин',s:'Никто не умрёт, но до рассвета работа почти встанет, а новые люди не придут',go(){G.quar=G.day;toast('Карантин до рассвета: жители сидят по домам.','warn',4200);}},
        {t:'Лечить самим',s:'Касайтесь больных, по '+plagueCost()+(G.demon?' монеты':' еды')+' на каждого. Кого не успеете, тот умрёт',go(){plagueStart();}}];}},
  dragon:{n:'Дракон требует дань',from:8,ask:5,
    start(){toast('Над деревней кружит дракон!','bad',4200);AUD.play('howl',{rate:.5});},step(f,dt){f.t+=dt;if(f.done&&f.t>f.done+4)G.fate=null;},
    text:()=>'Дракон кружит над колоколом и требует дань. Не заплатите — '+(G.demon?'завтра днём':'этой ночью')+' он вернётся жечь дома. За убитого дракона вас ждут его сокровища и дар на рассвете.',
    opts(){const k=30+10*G.day;return [{t:'Отдать монеты',c:{coin:Math.round(k*1.2)},s:'Улетит и не вернётся',go(){fateLeave();}},{t:'Отдать запасы',c:{wood:Math.round(k*1.3),stone:Math.round(k*1.3)},s:'Улетит и не вернётся',go(){fateLeave();}},
      {t:'Прогнать',s:'Дракон придёт в бою как второй босс. Готовьте башни и баллисты',go(){G.drag=1;if(G.fate)G.fate.done=G.fate.t;toast('Дракон взревел и улетел. Он вернётся с врагами!','bad',4600);}}];}}
};
function fateLeave(){if(G.fate)G.fate.done=G.fate.t;toast('Дракон забрал дань и улетел.','warn',3200);}
function fateCure(){G.sick=0;toast('Лихорадка отступила, все здоровы.','good',3000);dust(BELL.c*S+S/2,BELL.r*S+S/2,'#7cf0a0',18);}
/* гости живут у колокола и уходят сами: h.till — день ухода */
function fateGuests(){
  const b=BELLB_(),k=1+.05*Math.max(0,G.day-5);['paladin','mage','paladin'].forEach((t,i)=>{const h=addHero(b,t);h.till=G.day+3;h.maxHp=h.hp=Math.round(h.maxHp*k);h.slot=i;h.ang=i*2.09;const a=i*2.09;h.x=clamp(b.c*S+Math.cos(a)*150,S,W-S);h.y=clamp(b.r*S+Math.sin(a)*150,S,H-S);h._px=h.x;h._py=h.y;});
  AUD.play('hero');toast('Гости встали на стражу у колокола. Они уйдут через три рассвета.','good',4200);
}
/* ---------- чума: v.plg — сколько секунд осталось больному, v.imm — переболел. Под крышей болезнь замирает ---------- */
const PLG_T=48,plagueCost=()=>3+Math.floor(G.day/6);
const plagueSick=()=>G.villagers.filter(v=>v.plg>0);
function plagueStart(){
  const n=G.villagers.length,l=G.villagers.filter(v=>v.state!=='raid'&&v.state!=='ret'&&v.state!=='tower').sort(()=>Math.random()-.5).slice(0,Math.max(2,Math.round(n*.25)));
  G.plague={t:0,dead:0,cap:Math.max(1,Math.floor(n*.3)),all:l.length,max:Math.ceil(n*.6)};l.forEach(v=>{v.plg=PLG_T*rnd(.8,1.1);});
  toast('Больные светятся зелёным. Коснитесь каждого, пока не поздно!','warn',5600);
}
function plagueOver(msg){
  const p=G.plague;G.plague=null;G.villagers.forEach(v=>{delete v.plg;delete v.imm;});
  if(p&&!p.dead){const c=30+5*G.day;G.res.coin+=c;msg='Чума побеждена, никто не умер! Жители собрали вам '+c+' монет.';}
  if(msg)toast(msg,p&&p.dead?'warn':'good',4600);
}
function updatePlague(dt){
  const p=G.plague;if(!p)return;p.t+=dt;let sick=0;const tick=Math.floor(p.t)!==Math.floor(p.t-dt),out=v=>v.state!=='hide'&&v.state!=='tower'&&v.state!=='raid'&&v.state!=='ret';
  G.villagers.slice().forEach(v=>{
    if(!(v.plg>0))return;if(v.state==='tower'){delete v.plg;v.imm=1;return;}sick++;   /* на башне до него не дотянуться: там он переболеет сам */
    if(!out(v))return;v.plg-=dt;
    if(tick&&p.all<p.max)G.villagers.forEach(o=>{if(p.all<p.max&&o!==v&&!(o.plg>0)&&!o.imm&&out(o)&&dist(o.x,o.y,v.x,v.y)<42&&Math.random()<.045){o.plg=PLG_T;p.all++;popText(o.x,o.y-24,'Заразился','#9be04a');}});
    if(v.plg<=0){if(p.dead<p.cap&&G.villagers.length>3&&!ADM.god){p.dead++;killVillager(v,'Чума унесла жителя.');}else{delete v.plg;v.imm=1;}}
  });
  if(!sick)plagueOver('Чума ушла. Погибло жителей: '+p.dead+'.');
}
function plagueHeal(v){
  const r=G.demon?'coin':'food',c=plagueCost();if(!ADM.free&&G.res[r]<c){AUD.play('deny');toast('Не хватает: '+RES_RU[r],'warn',1600);return;}
  if(!ADM.free)G.res[r]-=c;delete v.plg;v.imm=1;popText(v.x,v.y-24,'Здоров!','#b6ffb0');dust(v.x,v.y-8,'#7cf0a0',10);AUD.play('pet');
}
function pickSick(cx,cy){if(!G.plague)return false;const v=pickUnit(G.villagers,cx,cy,34,.3,o=>o.plg>0&&o.state!=='hide'&&o.state!=='tower');if(!v)return false;plagueHeal(v);return true;}
function fateSpot(a,b){   /* свободное место за крайними домами */
  const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;let best=null,bq=1e9;
  for(let i=0;i<120;i++){const n=rnd(0,6.283),R=rnd(a,b)*S,c=Math.floor((bx+Math.cos(n)*R)/S),r=Math.floor((by+Math.sin(n)*R)/S);if(c<1||r<1||c>COLS-2||r>ROWS-2)continue;
    let q=Math.random()*3;if(buildingAt(c,r)||waterT[r][c])q+=50;if(decor[r][c])q+=8;if(inFog(c*S+S/2,r*S+S/2))q+=20;[[1,0],[-1,0],[0,1],[0,-1]].forEach(o=>{if(buildingAt(c+o[0],r+o[1]))q+=2;});if(q<bq){bq=q;best=[c*S+S/2,r*S+S/2];}}
  return best||[bx+3*S,by];
}
function ironMul(){return G.iron>=G.day?1.25:1;}
function sickNow(){return G.sick>G.day;}
function workMul(k){return G.quar===G.day?.2:sickNow()?k:1;}
/* раз на рассвете: не чаще раза в 4 дня, хорошие и плохие чередуются */
function fateDawn(){
  if(G.fate&&G.fate.id==='quake')G.fate=null;
  if(G.fate&&G.fate.id==='meteor'){G.fate=null;toast('Упавшая звезда остыла и рассыпалась.','',2400);}
  if(G.sick&&G.sick<=G.day){G.sick=0;toast('Лихорадка прошла: жители снова работают в полную силу.','good',3400);}
  const gone=G.heroes.filter(h=>h.till&&h.till<=G.day);if(gone.length){G.heroes=G.heroes.filter(h=>gone.indexOf(h)<0);gone.forEach(h=>dust(h.x,h.y-8,'#f2c94c',8));toast('Странствующие рыцари простились и ушли.','',3000);}
  if(G.plague)plagueOver(G.plague.dead?'К рассвету чума выгорела. Погибло жителей: '+G.plague.dead+'.':'');G.quar=0;
  G.fateP=null;const d=G.day,gap=d-(G.fateD||0),h=G.fateH||(G.fateH=[]);
  if(d<5||gap<4||isBossDay(d)||G.transformDay===d||G.boostDay===d||ADM.peace||G.calmDay===d||G.drag||sickNow())return;
  if(gap<8&&Math.random()>.45)return;
  const w={},two=h.length>1&&!FATES[h[h.length-1]].good===!FATES[h[h.length-2]].good?!!FATES[h[h.length-1]].good:null;
  for(const k in FATES){const o=FATES[k];if(d<o.from||h[h.length-1]===k||(two!==null&&!!o.good===two))continue;w[k]=(h.indexOf(k)<0?1.5:1)*(o.good?1.5:1);}
  const id=aiPick(w);if(id)G.fateP={id:id,at:G.demon?NSTART+rnd(3,12):rnd(12,36)};
}
function fateStart(id){
  const o=FATES[id];if(!o||G.fate||G.ask)return false;
  G.fate={id:id,t:0};G.fateP=null;G.fateD=G.day;(G.fateH=G.fateH||[]).push(id);if(G.fateH.length>6)G.fateH.shift();if(o.start)o.start(G.fate);return true;
}
function updateFate(dt){
  const f=G.fate;
  if(!f){const p=G.fateP;if(p&&G.t>=p.at&&!G.cine&&!G.event&&!G.wonder){if(G.t>p.at+30)G.fateP=null;else fateStart(p.id);}}
  else{const o=FATES[f.id];if(!o)G.fate=null;else{if(o.step)o.step(f,dt);else f.t+=dt;if(o.ask&&!f.asked&&f.t>=o.ask){f.asked=1;fateAsk(f.id);}else if(f.asked&&!o.step)G.fate=null;}}
  /* отвергнутый дракон приходит вместе с врагами */
  if(G.drag&&(G.demon?G.t>=DAY_S+8&&G.t<DAY_E-14:G.t>=NSTART+5&&G.t<BURN-16)&&!(G.demon&&G.fateD===G.day)){
    G.drag=0;const m=spawnMob('wyv',aiActive()&&G.ai.plan?aiPoint(G.ai.plan.main):undefined);m.hp=m.maxHp=Math.round(m.maxHp*1.35);m.bk=['fire','swarm'];m.nm=G.demon?'Золотой грифон':'Дракон Жадный';m.big=1.3;m.drag=1;m.cm=2;AUD.play('howl',{rate:.5});toast(m.nm+' вернулся! Сбейте его.','bad',4200);}
}
function fateAsk(id){
  if(AP.on){const l=FATES[id].opts(),i=l.findIndex(o=>!o.c||canAfford(o.c));if(l[i].c)pay(l[i].c);l[i].go();return;}
  G.ask=id;G.mode=null;fateShow();
}
function fateTake(i){
  if(!G.ask)return false;const o=FATES[G.ask].opts()[i];if(!o||(o.c&&!canAfford(o.c)))return false;
  if(o.c)pay(o.c);G.ask=null;o.go();return true;
}
/* удар по упавшей звезде */
function pickMeteor(cx,cy){
  const f=G.fate;if(!f||f.id!=='meteor'||!f.hit)return false;const q=canvas.getBoundingClientRect(),p=project(f.x*U,hPx(f.x,f.y)+.4,f.y*U);
  if(Math.hypot(p.x-cx+q.left,p.y-cy+q.top)>42*clamp(cam.z,.7,1.5))return false;
  meteorHit(f);return true;
}
function meteorHit(f){
  f.hp--;f.shk=.2;const s=5+G.day,c=2+Math.round(G.day*.7);G.res.stone+=s;G.res.coin+=c;popText(f.x+rnd(-10,10),f.y-22,'+'+s+' камня, +'+c+' монет','#ffd9a0');dust(f.x,f.y-8,'#ffb45a',9);AUD.play('mine');
  if(f.hp<=0){G.fate=null;G.iron=G.day+2;dust(f.x,f.y,'#ffe9a0',28);fxPulse(f.x,f.y,110,'#ffd76a');AUD.play('hero');toast('Внутри было звёздное железо! Три дня башни и баллисты бьют на 25% сильнее.','good',5200);}
}
const FATE0=()=>({fate:null,fateP:null,fateD:0,fateH:[],ask:null,sick:0,iron:0,drag:0,plague:null,quar:0,ringT:0,domeT:0,domeD:0});
