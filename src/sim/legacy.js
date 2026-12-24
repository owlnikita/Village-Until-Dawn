/* ====================== ПАВШИЕ ДЕРЕВНИ ======================
   У каждой деревни свой мир, поэтому павшая остаётся там, где стояла (PAST: имя, знамя, день, земля и код того, что уцелело).
   К её руинам летает воздушный караван (air.js), а из меню её можно возродить на прежнем месте. Из экспедиции привозят камни колокола:
   из них складывают памятный огонь (G.ruins, s:2), и по ночам павшие встают в строй, а когда колокол вот-вот падёт, приходят все.
   В старых сохранениях руины стоят прямо на карте: s 0 в тумане, 1 найдены, 2 огонь горит. G.souls — защитники этой ночи. */
const PAST_KEY='derevnya-past',PAST_MAX=14;
let PAST=[];try{const l=JSON.parse(localStorage.getItem(PAST_KEY)||'[]');if(Array.isArray(l))PAST=l.filter(p=>p&&p.day>0&&flagOk(p.flag));}catch(e){}
function pastAdd(){
  if(G.day<3)return;let code='';try{const l=G.buildings.some(b=>b.type==='bell')?G.buildings:[{id:-1,type:'bell',lvl:1,c:BELL.c,r:BELL.r}].concat(G.buildings);code=codeMake(Object.assign({},G,{buildings:l,villagers:[],heroes:[]}),AP.p);}catch(e){}
  PAST.unshift({n:G.vname||'Деревня',flag:flagOf(),day:G.day-1,kills:G.kills,bell:bellLv(),won:G.won?1:0,ts:Date.now(),bio:WORLD.home,code:code});PAST=PAST.slice(0,PAST_MAX);pastStore();
}
function pastStore(){try{localStorage.setItem(PAST_KEY,JSON.stringify(PAST));}catch(e){}}
const FIRST={n:'Первая Деревня',flag:{s:'wave',f:'rim',a:10,b:11,e:'bell',c:2},day:99,first:1};
function ruinAt(c,r){const L=G&&G.ruins;if(!L)return null;for(let i=0;i<L.length;i++){const q=L[i];if(c>=q.c&&c<q.c+2&&r>=q.r&&r<q.r+2)return q;}return null;}
/* место памятного огня недалеко от колокола */
function memorialPlace(p){
  let best=null,bq=1e9;
  for(let i=0;i<260;i++){const a=rnd(0,6.283),R=rnd(4.5,10),c=Math.round(BELL.c+Math.cos(a)*R),r=Math.round(BELL.r+Math.sin(a)*R);if(c<2||r<2||c>COLS-5||r>ROWS-5)continue;
    let q=Math.random()*4+R*.5,h=isHill(c,r);for(let y=-1;y<3&&q<900;y++)for(let x=-1;x<3;x++){const C=c+x,Y=r+y,inn=x>=0&&x<2&&y>=0&&y<2;if(waterT[Y][C])q+=inn?999:6;if(ramp[Y][C]||rclear[Y][C])q+=inn?999:3;if(buildingAt(C,Y))q+=inn?999:2;if(ruinAt(C,Y))q+=999;if(inn&&isHill(C,Y)!==h)q+=999;if(decor[Y][C])q+=inn?3:1;}
    if(campBan(c,r,2))q+=999;if(q<bq){bq=q;best=[c,r];}}
  if(!best||bq>900)return null;for(let y=0;y<2;y++)for(let x=0;x<2;x++)if(decor[best[1]+y][best[0]+x])cutDecor(best[0]+x,best[1]+y);
  const m={c:best[0],r:best[1],x:(best[0]+1)*S,y:(best[1]+1)*S,n:p.n,flag:p.flag,day:p.day,first:p.first||0,s:2,lt:G.tt};G.ruins.push(m);navDirty();return m;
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
  if(on&&G.soulDay!==G.day&&G.t>(G.demon?DAY_S+4:NSTART+3)){G.soulDay=G.day;(G.ruins||[]).forEach(q=>{if(q.s===2)for(let i=0;i<3;i++)soulAdd(q,0,i);});(G.anc||[]).forEach(q=>soulAdd(q,0,0));if(L.length&&!G.seen.souls&&!(G.anc||[]).length){G.seen.souls=true;toast('У старого огня поднялись тени. Они идут к вашей деревне… и встают в строй.','good',6200);AUD.play('morph',{v:.6});}}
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
function updateLegacy(dt){
  G.lgT=(G.lgT||0)-dt;if(G.lgT<=0){G.lgT=.5;(G.ruins||[]).forEach(q=>{if(!q.s&&!inFog(q.x,q.y)){q.s=1;toast(q.first?'В тумане показались старые развалины. Коснитесь их.':'В тумане показались развалины. Знамя кажется знакомым… Коснитесь их.','warn',5200);AUD.play('bellToll',{v:.45});}});}
  updateSouls(dt);updateVisit(dt);updateAir(dt);
}
const LEG0=()=>({ruins:null,ruinI:0,souls:[],soulDay:0,hostT:0,stood:0,visD:0,visP:null,visit:null});
