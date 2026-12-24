/* ====================== ОДИН МИР ======================
   Все деревни игрока живут в одном мире. Павшая остаётся в памяти (PAST_KEY), и в новых партиях в тумане стоят её развалины под её же
   знаменем. Зажжёшь там огонь — ночью её жители выходят защищать живых, а когда колокол вот-вот падёт, приходят все сразу.
   Из деревень, которые сейчас живы в других сохранениях, иногда приходят гости.
   G.ruins: [{x,y,n,flag,day,s}] — s: 0 в тумане, 1 найдена, 2 огонь горит. G.souls — защитники этой ночи, в сохранение не идут. */
const PAST_KEY='derevnya-past',PAST_MAX=14;
let PAST=[];try{const l=JSON.parse(localStorage.getItem(PAST_KEY)||'[]');if(Array.isArray(l))PAST=l.filter(p=>p&&p.day>0&&flagOk(p.flag));}catch(e){}
function pastAdd(){
  if(G.day<3)return;PAST.unshift({n:G.vname||'Деревня',flag:flagOf(),day:G.day-1,kills:G.kills,bell:bellLv(),won:G.won?1:0,ts:Date.now()});PAST=PAST.slice(0,PAST_MAX);
  try{localStorage.setItem(PAST_KEY,JSON.stringify(PAST));}catch(e){}
}
const FIRST={n:'Первая Деревня',flag:{s:'wave',f:'rim',a:10,b:11,e:'bell',c:2},day:99,first:1};
function ruinAt(c,r){const L=G&&G.ruins;if(!L)return null;for(let i=0;i<L.length;i++){const q=L[i];if(c>=q.c&&c<q.c+2&&r>=q.r&&r<q.r+2)return q;}return null;}
function ruinsMake(){
  G.ruins=[];const l=PAST.slice(0,8).sort(()=>Math.random()-.5).slice(0,2);if(l.length<2)l.push(FIRST);
  l.forEach(p=>{
    let best=null,bq=1e9;
    for(let i=0;i<260;i++){const a=rnd(0,6.283),R=rnd(9,12.5),c=Math.round(BELL.c+Math.cos(a)*R),r=Math.round(BELL.r+Math.sin(a)*R);if(c<2||r<2||c>COLS-5||r>ROWS-5)continue;
      let q=Math.random()*4,h=isHill(c,r);for(let y=-1;y<3&&q<900;y++)for(let x=-1;x<3;x++){const C=c+x,Y=r+y,inn=x>=0&&x<2&&y>=0&&y<2;if(waterT[Y][C])q+=inn?999:6;if(ramp[Y][C])q+=inn?999:3;if(buildingAt(C,Y))q+=999;if(inn&&isHill(C,Y)!==h)q+=999;if(decor[Y][C])q+=inn?3:1;}
      if(campBan(c,r,2))q+=999;G.ruins.forEach(o=>{if(Math.hypot(o.c-c,o.r-r)<11)q+=60;});if(q<bq){bq=q;best=[c,r];}}
    if(!best||bq>900)return;for(let y=0;y<2;y++)for(let x=0;x<2;x++)if(decor[best[1]+y][best[0]+x])cutDecor(best[0]+x,best[1]+y);
    G.ruins.push({c:best[0],r:best[1],x:(best[0]+1)*S,y:(best[1]+1)*S,n:p.n,flag:p.flag,day:p.day,first:p.first||0,won:p.won||0,s:0});
  });
}
const nights=n=>{const a=n%10,b=n%100;return n+(a===1&&b!==11?' ночь':a>1&&a<5&&(b<12||b>14)?' ночи':' ночей');};
FATES.ruin={n:'Развалины',hid:1,from:999,
  text(){const q=G.ruins[G.ruinI|0];return q.first?'Здесь стояла самая первая деревня. Никто не помнит, как она звалась и кто жил у этого колокола. Но кто-то сложил дрова так, словно ждал гостей.':
    '«'+q.n+'». '+(q.won?'Эта деревня дождалась рассвета и пала уже после него. ':'')+'Она продержалась '+nights(q.day)+'. Вы узнаёте знамя: вы сами его поднимали.';},
  opts(){const k=30+5*G.day;return [{t:'Зажечь огонь памяти',c:{wood:k,stone:Math.round(k*.7)},s:'Каждую ночь трое их жителей будут защищать деревню, а если колокол почти падёт, придут все',go(){ruinLight(G.ruins[G.ruinI|0]);}},{t:'Постоять молча',s:'Вернуться можно в любой день',go(){}}];}};
function ruinLight(q){
  if(!q||q.s===2)return;q.s=2;q.lt=G.tt;AUD.play('bellToll');AUD.play('bless');fxPulse(q.x,q.y,170,'#9fd8ff');dust(q.x,q.y,'#ffe0a0',26);
  toast(q.first?'Огонь разгорелся сам. Где-то далеко отозвался колокол.':'Огонь горит. «'+q.n+'» снова видно издалека.','good',5200);
}
function pickRuin(cx,cy){
  if(!G.ruins)return false;const q=pickUnit(G.ruins,cx,cy,46*clamp(cam.z,.7,1.6),.4,o=>o.s>0);if(!q)return false;
  if(q.s===2){AUD.play('bellToll');toast(q.first?'Первая деревня. Здесь всё началось.':'«'+q.n+'»: '+nights(q.day)+'. Огонь горит.','',3000);return true;}
  G.ruinI=G.ruins.indexOf(q);AUD.play('select');G.ask='ruin';fateShow();return true;
}
/* ---------- защитники ---------- */
function soulsOn(){return hideTime()&&G.transformDay!==G.day;}
function soulAdd(q,host,i){const a=i*2.4+q.c;G.souls.push({id:++G.uid,x:q.x+Math.cos(a)*24,y:q.y+Math.sin(a)*20,q:q,a:a,cd:rnd(0,1),i:i,host:host?1:0,age:0});}
function updateSouls(dt){
  const L=G.souls||(G.souls=[]),on=soulsOn(),bx=BELL.c*S+S/2,by=BELL.r*S+S/2;
  if(on&&G.soulDay!==G.day&&G.t>(G.demon?DAY_S+4:NSTART+3)){G.soulDay=G.day;(G.ruins||[]).forEach(q=>{if(q.s===2)for(let i=0;i<3;i++)soulAdd(q,0,i);});if(L.length&&!G.seen.souls){G.seen.souls=true;toast('У старого огня поднялись тени. Они идут к вашей деревне… и встают в строй.','good',6200);AUD.play('morph',{v:.6});}}
  if(G.hostT>0){G.hostT-=dt;if(G.hostT<=0)L.forEach(o=>{if(o.host)o.bye=1.5;});}
  for(let i=L.length-1;i>=0;i--){
    const o=L[i];o.age+=dt;o.cd-=dt;if(!on&&!o.bye)o.bye=2.5;if(o.bye){o.bye-=dt;if(o.bye<=0){L.splice(i,1);continue;}}
    let m=null,bd=o.host?520:300;G.mobs.forEach(q=>{if(q.dead||q.guard||(flyH(q)&&!o.host))return;const d=dist(o.x,o.y,q.x,q.y)+dist(q.x,q.y,bx,by)*.35;if(d<bd){bd=d;m=q;}});
    if(m){const d=dist(o.x,o.y,m.x,m.y);if(d>19)soulGo(o,m.x,m.y,o.host?120:72,dt);else if(o.cd<=0){o.cd=o.host?.7:1.15;hitMob(m,((o.host?9:5)+(o.host?1.1:.6)*G.day),'magic');dust(m.x,m.y-10,'#9fd8ff',4,flyH(m));}}
    else{const a=Math.atan2(o.q.y-by,o.q.x-bx)+(o.i-1)*.28,R=Math.min(190,dist(o.q.x,o.q.y,bx,by));soulGo(o,bx+Math.cos(a)*R,by+Math.sin(a)*R,46,dt);}
  }
}
function soulGo(o,x,y,v,dt){const d=dist(o.x,o.y,x,y);if(d<3)return;const k=Math.min(1,v*dt/d);o.x+=(x-o.x)*k;o.y+=(y-o.y)*k;}
/* последний рубеж: один раз за партию, когда колокол почти разбит */
function lastStand(b){
  if(b.type!=='bell'||G.stood||b.hp>b.maxHp*.28)return;const l=(G.ruins||[]).filter(q=>q.s===2);if(!l.length)return;
  G.stood=1;b.hp=Math.max(b.hp,b.maxHp*.34);b.rang=2.6;G.hostT=26;G.souls=G.souls||[];const n=5+Math.min(5,Math.floor(G.day/5));l.forEach(q=>{for(let i=0;i<n;i++)soulAdd(q,1,i);});
  if(!l.length)return;const L=G.souls;L.forEach(o=>{if(o.host){const a=Math.random()*6.283,R=rnd(120,200);o.x=BELL.c*S+S/2+Math.cos(a)*R;o.y=BELL.r*S+S/2+Math.sin(a)*R;}});
  AUD.play('bellToll');AUD.play('riteSwell');fxPulse(BELL.c*S+S/2,BELL.r*S+S/2,300,'#9fd8ff');toast('Колокол вот-вот падёт… И на его зов приходят те, кого вы не забыли.','good',7000);
}
/* ---------- гости из живых деревень игрока ---------- */
function visitDawn(){
  if(G.day<4||G.day-(G.visD||0)<6||isBossDay(G.day)||G.fateP||Math.random()>.4)return;const l=slots.filter(m=>m.id!==slotCur&&m.day>=4&&flagOk(m.flag));if(!l.length)return;
  const m=l[Math.floor(Math.random()*l.length)];G.visD=G.day;G.visP={n:m.n,flag:m.flag,day:m.day,dm:m.dm||0,at:G.demon?NSTART+rnd(2,10):rnd(14,40)};
}
function updateVisit(dt){
  const p=G.visP;if(p&&!G.visit&&G.t>=p.at){G.visP=null;if(G.t>p.at+40)return;let a=rnd(0,6.283),x,y;for(let i=0;i<30;i++){a=rnd(0,6.283);x=clamp(BELL.c*S+Math.cos(a)*420,S,W-S);y=clamp(BELL.r*S+Math.sin(a)*420,S,H-S);if(!waterT[trow(y)][tcol(x)])break;}
    G.visit={n:p.n,flag:p.flag,day:p.day,st:0,t:0,hx:x,hy:y,w:[0,1,2].map(i=>({x:x+i*12-12,y:y+(i%2)*10,def0:1}))};toast('К вам идут люди под знаменем деревни «'+p.n+'».','good',4600);AUD.play('caravan');}
  const v=G.visit;if(!v)return;v.t+=dt;const bx=BELL.c*S+S/2,by=BELL.r*S+S+16;
  if(v.st===0){let ok=0;v.w.forEach((o,i)=>{if(moveTo(o,bx+(i-1)*17,by+(i===1?8:0),44,dt))ok++;});if(ok===3||v.t>50){v.st=1;v.t=0;const k=Math.min(30,v.day),g={wood:20+4*k,stone:14+3*k,coin:8+2*k};if(!G.demon)g.food=16+3*k;Object.keys(g).forEach(q=>{G.res[q]+=g[q];});
      toast('«'+v.n+'» делится запасами: у них сейчас '+v.day+'-й день. +'+g.wood+' дерева, +'+g.stone+' камня, +'+g.coin+' монет'+(g.food?', +'+g.food+' еды':'')+'.','good',6200);AUD.play('coins');popText(bx,by-40,'От своих','#ffe9a0');}}
  else if(v.st===1){if(v.t>9||isEvening(G.t)){v.st=2;v.t=0;}}
  else{let ok=0;v.w.forEach((o,i)=>{if(moveTo(o,v.hx+i*12-12,v.hy,50,dt))ok++;});if(ok===3||v.t>45)G.visit=null;}
}
function updateLegacy(dt){
  G.lgT=(G.lgT||0)-dt;if(G.lgT<=0){G.lgT=.5;(G.ruins||[]).forEach(q=>{if(!q.s&&!inFog(q.x,q.y)){q.s=1;toast(q.first?'В тумане показались старые развалины. Коснитесь их.':'В тумане показались развалины. Знамя кажется знакомым… Коснитесь их.','warn',5200);AUD.play('bellToll',{v:.45});}});}
  updateSouls(dt);updateVisit(dt);
}
const LEG0=()=>({ruins:null,ruinI:0,souls:[],soulDay:0,hostT:0,stood:0,visD:0,visP:null,visit:null});
