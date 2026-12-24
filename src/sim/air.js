/* ====================== ВОЗДУШНЫЙ КАРАВАН ======================
   Каждая деревня живёт в своём мире. С рынка можно отправить корабль в другую свою деревню (в другое сохранение): он летит туда,
   сгружает груз прямо в её запись, забирает то, что просили, и возвращается. Первый полёт прокладывает путь, дальше корабль летает быстрее.
   Он же ходит к руинам павших деревень (PAST) и привозит уцелевшее.
   G.air: {k:'v'|'r', id, seed | ts, n, flag, st: 0 туда, 1 обратно, t, T, out, want, got, bio}. G.links[seed] — проложенные пути. */
const AIR_COST={wood:15,coin:10},RUIN_COST={wood:25,food:20,coin:15},AIR_T0=75,AIR_T1=45,AIR_TR=90,AIR_FROM=5;
const AIR_RES=['wood','stone','food','coin'].concat(RARES);
const airW=k=>RARES.indexOf(k)>=0?3:1;   /* особый ресурс занимает втрое больше места */
function airLoad(o){let n=0;for(const k in o)n+=o[k]*airW(k);return n;}
/* уровни корабля: cap — мест за рейс, s — размер, T — множитель времени в пути, cost.any — особый ресурс, которого больше всего на складе */
const SHIPS=[null,{n:'Корзина',cap:50,s:.92,T:1.15,d:'Маленький шар с плетёной корзиной'},
  {n:'Торговая ладья',cap:110,s:1.12,T:1,cost:{wood:120,stone:50,coin:60},d:'Крепкая лодка под полосатым шаром'},
  {n:'Воздушный галеон',cap:200,s:1.30,T:.85,cost:{wood:300,stone:120,coin:180,any:10},d:'Два шара, паруса и просторный трюм'},
  {n:'Небесный ковчег',cap:340,s:1.55,T:.7,cost:{wood:700,stone:450,coin:450,any:25},d:'Летучий дом: три шара, палубы и фонари'}];
const shipLv=()=>clamp(G.ship|0||1,1,4),shipD=()=>SHIPS[shipLv()];
function shipCost(l){const c=Object.assign({},SHIPS[l].cost);if(c.any){const k=RARES.slice().sort((a,b)=>(G.res[b]||0)-(G.res[a]||0))[0];c[k]=c.any;delete c.any;}return c;}
function shipUp(){const l=shipLv()+1;if(l>4||G.air)return false;const c=shipCost(l);if(!canAfford(c))return false;pay(c);G.ship=l;AUD.play('upgrade');saveGame();return true;}
function airCap(day){return Math.min(shipD().cap,40+8*Math.min(G.day,day));}   /* маленькой деревне много не выгрузить */
const airT=t=>Math.round(t*shipD().T);
function airSave(id){try{const o=JSON.parse(localStorage.getItem(slotKey(id))||'null');return o&&o.res&&Array.isArray(o.buildings)?o:null;}catch(e){return null;}}
function airCost(k){const c=Object.assign({},k==='r'?RUIN_COST:AIR_COST);if(G.demon)delete c.food;return c;}
function airOpen(){return !G.over&&!G.dark&&!G.air&&apCnt('market')>0&&!hideTime()&&!isBossTime();}
function isBossTime(){return G.mobs.some(m=>!m.dead&&!m.guard);}   /* пока враги рядом, корабль не поднять */
function airLaunch(a){G.air=Object.assign({st:0,t:0,got:null,a:Math.random()*6.283},a);AUD.play('caravan');saveGame();refreshUi(true);}
/* корабль в деревню: out — что везём, want — что просим */
function airSend(id,out,want){
  const o=airSave(id);if(!o||!airOpen()||id===slotCur)return false;const cap=airCap(o.day),c=airCost('v'),sum=Object.assign({},c);for(const k in out)sum[k]=(sum[k]||0)+out[k];
  if(airLoad(out)>cap||airLoad(want)>cap||!canAfford(sum))return false;if(!ADM.free)pay(sum);
  airLaunch({k:'v',id:id,seed:o.seed,n:o.vname||'Деревня',flag:flagOf(o),T:airT(G.links[o.seed]?AIR_T1:AIR_T0),lv:shipLv(),first:G.links[o.seed]?0:1,out:out,want:want});return true;
}
function airArrive(a){
  a.st=1;a.t=0;const o=airSave(a.id);
  if(!o||o.seed!==a.seed){a.got=a.out;a.lost=1;saveGame();return;}
  const got={},cap=airCap(o.day);let room=cap;
  for(const k in a.want){const n=Math.min(a.want[k],Math.floor(o.res[k]||0),Math.floor(room/airW(k)));if(n>0){got[k]=n;room-=n*airW(k);}}
  AIR_RES.forEach(k=>{o.res[k]=(o.res[k]||0)+(a.out[k]||0)-(got[k]||0);});
  o.links=o.links||{};o.links[G.seed]=1;o.mail=(Array.isArray(o.mail)?o.mail:[]).concat([{n:G.vname,out:a.out,got:got}]).slice(-4);
  try{localStorage.setItem(slotKey(a.id),JSON.stringify(o));a.got=got;G.links[a.seed]=1;}catch(e){a.got=a.out;a.lost=1;}
  saveGame();
}
const airList=o=>AIR_RES.filter(k=>o&&o[k]>0).map(k=>'+'+o[k]+' '+RES_RU[k]).join(', ');
function airHome(a){
  G.air=null;const g=a.got||{};for(const k in g)G.res[k]=(G.res[k]||0)+g[k];AUD.play('caravan');if(airLoad(g))AUD.play('coins');
  if(a.k==='c'){toast(G.cit&&G.cit.st===1?'Корабль вернулся из налёта. Прочность цитадели: '+Math.ceil(G.cit.hp)+' из '+G.cit.max+'.':'Корабль вернулся из налёта.','good',4200);saveGame();return;}
  if(a.k==='r'){ruinHome(a);saveGame();return;}
  toast(a.lost?'Корабль не нашёл «'+a.n+'» и вернул груз.':(a.first?'Путь к «'+a.n+'» проложен: теперь корабль летает быстрее. ':'Корабль вернулся из «'+a.n+'». ')+(airLoad(g)?'Привёз: '+airList(g)+'.':''),a.lost?'warn':'good',6000);saveGame();
}
function updateAir(dt){const a=G.air;if(!a)return;a.t+=dt;if(a.t<a.T)return;if(a.st===0){if(a.k==='c'){citBombs(a);a.st=1;a.t=0;a.got={};saveGame();}else if(a.k==='v')airArrive(a);else{a.got=ruinLoot(a);a.st=1;a.t=0;saveGame();}}else airHome(a);}
/* письма: пока хозяин играл другой деревней, сюда прилетал корабль */
function airMail(){
  const l=Array.isArray(G.mail)?G.mail:[];G.mail=[];if(!l.length)return;const out={},got={};l.forEach(m=>{AIR_RES.forEach(k=>{if(m.out&&m.out[k])out[k]=(out[k]||0)+m.out[k];if(m.got&&m.got[k])got[k]=(got[k]||0)+m.got[k];});});
  toast('Пока вас не было, прилетал корабль из «'+l[l.length-1].n+'». '+(airLoad(out)?'Привёз: '+airList(out)+'. ':'')+(airLoad(got)?'Увёз: '+airList(got).replace(/\+/g,'')+'.':''),'good',7000);
}
/* ---------- руины: павшая деревня осталась в своём мире, туда можно слетать ---------- */
function ruinList(){const l=PAST.filter(p=>!G.exped[p.ts]);if(!G.exped[1])l.push(Object.assign({ts:1},FIRST));return l;}
function ruinSend(ts){
  const p=ruinList().find(q=>q.ts===ts),c=airCost('r');if(!p||!airOpen()||G.day<AIR_FROM||!canAfford(c))return false;if(!ADM.free)pay(c);
  airLaunch({k:'r',ts:ts,n:p.n,flag:p.flag,day:p.day,first:p.first||0,bio:p.bio===undefined?-1:p.bio,T:airT(AIR_TR),lv:shipLv()});return true;
}
function ruinLoot(a){
  if(a.first){const g={wood:60,stone:40};RARES.forEach(k=>{g[k]=6;});return g;}
  const q=1+.3*((a.lv||1)-1),k=Math.min(30,a.day),g={wood:Math.round((25+5*k)*q),stone:Math.round((18+4*k)*q),coin:Math.round((10+2*k)*q)},r=BIOMES[a.bio]&&BIOMES[a.bio].rare;if(r)g[r]=Math.round((6+k/2)*q);return g;
}
function ruinHome(a){
  G.exped[a.first?1:a.ts]=1;let n=0;if(!a.first){const want=(a.day>=10?2:1)+((a.lv||1)>2?1:0);for(let i=0;i<want&&G.villagers.length<popCap();i++){const b=G.buildings.find(q=>q.type==='market')||BELLB_();spawnVillager(ex(b),ey(b)+8);n++;}}
  const m=G.ruins.filter(q=>q.s===2).length<2&&memorialPlace(a);
  toast((a.first?'У безымянного колокола корабль нашёл странные дары. ':'Корабль вернулся с руин «'+a.n+'». ')+'Привёз: '+airList(a.got)+'.'+(n?' С ним прилетел'+(n>2?'и трое уцелевших.':n>1?'и двое уцелевших.':' один уцелевший.'):'')+(m?' Рядом с деревней сложен памятный огонь: по ночам павшие встанут в строй.':''),'good',8000);
  if(m)fxPulse(m.x,m.y,170,'#9fd8ff');
}
/* ---------- корабль с гостинцами: прилетает сам из деревни, к которой проложен путь ---------- */
function visitDawn(){
  if(G.day<4||G.day-(G.visD||0)<6||isBossDay(G.day)||G.fateP||Math.random()>.4)return;const l=slots.filter(m=>m.id!==slotCur&&m.day>=4&&m.sd!==undefined&&G.links[m.sd]&&flagOk(m.flag));if(!l.length)return;
  const m=l[Math.floor(Math.random()*l.length)];G.visD=G.day;G.visP={n:m.n,flag:m.flag,day:m.day,at:G.demon?NSTART+rnd(2,10):rnd(14,40)};
}
const VIS_IN=9,VIS_STAY=8;
function updateVisit(dt){
  const p=G.visP;if(p&&!G.visit&&!G.air&&G.t>=p.at){G.visP=null;if(G.t>p.at+40)return;G.visit={n:p.n,flag:p.flag,day:p.day,lv:p.day<8?1:p.day<16?2:p.day<26?3:4,t:0,a:Math.random()*6.283};AUD.play('caravan');}
  const v=G.visit;if(!v)return;const t0=v.t;v.t+=dt;
  if(t0<VIS_IN&&v.t>=VIS_IN){const k=Math.min(30,v.day),g={wood:20+4*k,stone:14+3*k,coin:8+2*k};if(!G.demon)g.food=16+3*k;for(const q in g)G.res[q]+=g[q];toast('Корабль из «'+v.n+'» привёз гостинцы: '+airList(g)+'.','good',6200);AUD.play('coins');}
  if(v.t>VIS_IN*2+VIS_STAY)G.visit=null;
}
/* ---------- возродить павшую деревню: то же место, то, что уцелело, и новый первый день ---------- */
function reviveVillage(p){
  const o=p.code&&codeRead(p.code);if(!o)return false;const keep=[],far=q=>Math.hypot(q.c-o.buildings[0].c,q.r-o.buildings[0].r),no={barracks:1,roost:1,academy:1,den:1,ballista:1,frost:1,statue:1};let nb=0,nw=0;
  o.buildings.slice(1).filter(q=>q&&!no[q.type]).sort((a,b)=>far(a)-far(b)).forEach(q=>{const w=q.type==='wall'||q.type==='trap';if(w?nw++<8:nb++<8)keep.push({type:q.type,c:q.c,r:q.r,lvl:1});});
  codeApply(Object.assign({},o,{day:1,seasonShift:0,demon:false,blessed:false,up:{},boons:{},books:{},heroes:[],pop:3,res:{wood:55,stone:25,food:45,coin:10},buildings:[Object.assign({},o.buildings[0],{lvl:1})].concat(keep)}));
  G.buildings.forEach(b=>{if(b.type!=='bell')b.hp=Math.round(b.maxHp*rnd(.3,.6));});diffStart();PAST=PAST.filter(q=>q!==p);pastStore();return true;
}
const AIR0=()=>({air:null,ship:1,links:{},exped:{},mail:[]});
